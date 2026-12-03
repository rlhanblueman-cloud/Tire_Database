import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteRecordFromSheet,
  fetchRecordsFromSheet,
  getStoredApiUrl,
  resetStoredApiUrl,
  saveRecordToSheet,
  setStoredApiUrl,
} from '../lib/api';
import {
  clearSyncQueue,
  enqueueSyncAction,
  getAllRecords,
  getMeta,
  getSyncQueue,
  putRecord,
  removeRecord,
  removeSyncAction,
  replaceAllRecords,
  setMeta,
  updateSyncAction,
} from '../lib/idb';
import type { SyncAction, TireRecord } from '../types/tire';
import { useOnlineStatus } from './useOnlineStatus';

export interface ToastMessage {
  id: number;
  type: 'success' | 'warning' | 'error' | 'info';
  text: string;
}

export function useTireStore() {
  const isOnline = useOnlineStatus();
  const [records, setRecords] = useState<TireRecord[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncAction[]>([]);
  const [apiUrl, setApiUrlState] = useState<string>(() => getStoredApiUrl());
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const syncingRef = useRef(false);
  const prevOnlineRef = useRef<boolean>(isOnline);

  const showToast = useCallback(
    (type: ToastMessage['type'], text: string) => {
      setToast({ id: Date.now(), type, text });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshLocalState = useCallback(async () => {
    const [cachedRecords, cachedQueue, syncedAt] = await Promise.all([
      getAllRecords(),
      getSyncQueue(),
      getMeta('lastSyncedAt'),
    ]);
    setRecords(cachedRecords);
    setSyncQueue(cachedQueue);
    setLastSyncedAt(syncedAt);
    return { cachedRecords, cachedQueue };
  }, []);

  const syncWithSheet = useCallback(
    async (overrideUrl?: string, silent = false) => {
      if (syncingRef.current) return;
      const targetUrl = overrideUrl || apiUrl;

      if (!navigator.onLine) {
        if (!silent) {
          showToast('warning', 'Device is offline. Changes remain queued locally.');
        }
        return;
      }

      syncingRef.current = true;
      setIsSyncing(true);
      setSyncError(null);

      try {
        // 1. Flush pending offline queue sequentially
        const queue = await getSyncQueue();
        let failedCount = 0;
        let lastFailureMsg = '';

        for (const item of queue) {
          try {
            if (item.action === 'save' && item.data) {
              await saveRecordToSheet(targetUrl, item.data);
            } else if (item.action === 'delete' && item.id) {
              await deleteRecordFromSheet(targetUrl, item.id);
            }
            await removeSyncAction(item.queueId);
          } catch (err) {
            failedCount++;
            lastFailureMsg =
              err instanceof Error ? err.message : 'Sync request failed';
            await updateSyncAction({
              ...item,
              retries: item.retries + 1,
              lastError: lastFailureMsg,
            });
          }
        }

        const remainingQueue = await getSyncQueue();
        setSyncQueue(remainingQueue);

        // 2. Pull fresh authoritative sheet records only if queue is clean
        if (remainingQueue.length === 0) {
          const remoteRecords = await fetchRecordsFromSheet(targetUrl);
          await replaceAllRecords(remoteRecords);
          const nowIso = new Date().toISOString();
          await setMeta('lastSyncedAt', nowIso);
          setLastSyncedAt(nowIso);
          const sorted = [...remoteRecords].sort((a, b) =>
            (b.date || '').localeCompare(a.date || '')
          );
          setRecords(sorted);
          if (!silent) {
            showToast(
              'success',
              `Synced ${sorted.length} tire record${sorted.length === 1 ? '' : 's'} with Google Sheets.`
            );
          }
        } else {
          setSyncError(
            `${failedCount} queued change${failedCount === 1 ? '' : 's'} failed to sync: ${lastFailureMsg}`
          );
          if (!silent) {
            showToast(
              'error',
              `Sync incomplete: ${remainingQueue.length} item(s) still pending.`
            );
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to connect to Google Sheets API.';
        setSyncError(message);
        if (!silent) {
          showToast('error', message);
        }
      } finally {
        syncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [apiUrl, showToast]
  );

  // Initial mount: load IndexedDB immediately, then sync if online
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refreshLocalState();
      } catch (err) {
        console.error('Failed to read IndexedDB:', err);
      } finally {
        if (mounted) {
          setIsInitialLoading(false);
        }
      }
      if (mounted && navigator.onLine) {
        await syncWithSheet(undefined, true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [refreshLocalState, syncWithSheet]);

  // Auto-sync when connectivity is restored
  useEffect(() => {
    const wasOffline = !prevOnlineRef.current;
    prevOnlineRef.current = isOnline;
    if (wasOffline && isOnline) {
      syncWithSheet(undefined, false);
    }
  }, [isOnline, syncWithSheet]);

  const saveTire = useCallback(
    async (record: TireRecord, isEditing: boolean) => {
      const normalized: TireRecord = {
        ...record,
        id: record.id.trim(),
        date: record.date.trim(),
        busId: record.busId.trim().toUpperCase(),
        serialNo: record.serialNo.trim().toUpperCase(),
        tireSize: record.tireSize.trim(),
        installed: record.installed.trim(),
        notes: record.notes.trim(),
      };

      // Optimistic offline-first IndexedDB update
      await putRecord(normalized);
      const updated = await getAllRecords();
      setRecords(updated);

      if (!navigator.onLine) {
        await enqueueSyncAction({ action: 'save', data: normalized });
        setSyncQueue(await getSyncQueue());
        showToast(
          'warning',
          `Saved ${normalized.serialNo} locally. Queued for sync when online.`
        );
        return { synced: false };
      }

      try {
        await saveRecordToSheet(apiUrl, normalized);
        const nowIso = new Date().toISOString();
        await setMeta('lastSyncedAt', nowIso);
        setLastSyncedAt(nowIso);
        showToast(
          'success',
          `${isEditing ? 'Updated' : 'Registered'} ${normalized.serialNo} on Bus ${normalized.busId || 'Stock'}.`
        );
        return { synced: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        await enqueueSyncAction({
          action: 'save',
          data: normalized,
        });
        const q = await getSyncQueue();
        setSyncQueue(q);
        setSyncError(`Saved locally; remote sync queued (${msg}).`);
        showToast(
          'warning',
          `Saved locally. Remote sync failed and was queued (${msg}).`
        );
        return { synced: false };
      }
    },
    [apiUrl, showToast]
  );

  const deleteTire = useCallback(
    async (record: TireRecord) => {
      await removeRecord(record.id);
      setRecords(await getAllRecords());

      if (!navigator.onLine) {
        await enqueueSyncAction({ action: 'delete', id: record.id });
        setSyncQueue(await getSyncQueue());
        showToast(
          'warning',
          `Deleted ${record.serialNo} locally. Queued for sync.`
        );
        return;
      }

      try {
        await deleteRecordFromSheet(apiUrl, record.id);
        const nowIso = new Date().toISOString();
        await setMeta('lastSyncedAt', nowIso);
        setLastSyncedAt(nowIso);
        showToast('success', `Deleted tire ${record.serialNo}.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        await enqueueSyncAction({ action: 'delete', id: record.id });
        setSyncQueue(await getSyncQueue());
        setSyncError(`Deleted locally; remote delete queued (${msg}).`);
        showToast(
          'warning',
          `Deleted locally. Remote delete queued (${msg}).`
        );
      }
    },
    [apiUrl, showToast]
  );

  const updateApiUrl = useCallback(
    (newUrl: string) => {
      const saved = setStoredApiUrl(newUrl);
      setApiUrlState(saved);
      showToast('info', 'API endpoint updated.');
      return saved;
    },
    [showToast]
  );

  const resetApiUrl = useCallback(() => {
    const def = resetStoredApiUrl();
    setApiUrlState(def);
    showToast('info', 'API endpoint reset to default.');
    return def;
  }, [showToast]);

  const discardQueueItem = useCallback(async (queueId: string) => {
    await removeSyncAction(queueId);
    setSyncQueue(await getSyncQueue());
  }, []);

  const clearAllQueued = useCallback(async () => {
    await clearSyncQueue();
    setSyncQueue([]);
    showToast('info', 'Cleared pending sync queue.');
  }, [showToast]);

  return {
    records,
    syncQueue,
    apiUrl,
    lastSyncedAt,
    isOnline,
    isInitialLoading,
    isSyncing,
    syncError,
    toast,
    dismissToast: () => setToast(null),
    syncWithSheet,
    saveTire,
    deleteTire,
    updateApiUrl,
    resetApiUrl,
    discardQueueItem,
    clearAllQueued,
  };
}
