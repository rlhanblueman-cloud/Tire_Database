import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DEFAULT_API_URL, type SyncAction } from '../types/tire';
import { PWAInstallButton } from './PWAInstallButton';

interface SyncSetupViewProps {
  apiUrl: string;
  isOnline: boolean;
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  recordCount: number;
  syncQueue: SyncAction[];
  onSyncNow: (overrideUrl?: string) => Promise<void>;
  onUpdateApiUrl: (url: string) => string;
  onResetApiUrl: () => string;
  onDiscardQueueItem: (queueId: string) => Promise<void>;
  onClearAllQueued: () => Promise<void>;
}

export const SyncSetupView: React.FC<SyncSetupViewProps> = ({
  apiUrl,
  isOnline,
  isSyncing,
  syncError,
  lastSyncedAt,
  recordCount,
  syncQueue,
  onSyncNow,
  onUpdateApiUrl,
  onResetApiUrl,
  onDiscardQueueItem,
  onClearAllQueued,
}) => {
  const [urlInput, setUrlInput] = useState(apiUrl);

  useEffect(() => {
    setUrlInput(apiUrl);
  }, [apiUrl]);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = onUpdateApiUrl(urlInput);
    setUrlInput(saved);
  };

  const handleReset = () => {
    const def = onResetApiUrl();
    setUrlInput(def);
  };

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString()
    : 'Not synced yet';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Sync Status & Actions */}
      <section className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#E6F1FF]">
              Offline Cache &amp; Cloud Sync
            </h2>
            <p className="mt-0.5 text-sm text-[#8892B0]">
              Records are cached in IndexedDB and synced with Google Sheets automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSyncNow()}
            disabled={isSyncing || !isOnline}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#64FFDA] px-5 py-2.5 text-sm font-bold text-[#0A192F] transition-colors hover:bg-[#4CD8B8] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#1E3A5F] bg-[#0A192F]/70 p-3.5">
            <div className="flex items-center gap-2 text-xs text-[#8892B0]">
              {isOnline ? (
                <Wifi className="h-4 w-4 text-[#64FFDA]" />
              ) : (
                <WifiOff className="h-4 w-4 text-[#F59E0B]" />
              )}
              <span>Network Connection</span>
            </div>
            <p
              className={`mt-1.5 font-display text-base font-semibold ${
                isOnline ? 'text-[#64FFDA]' : 'text-[#F59E0B]'
              }`}
            >
              {isOnline ? 'Online · Ready to Sync' : 'Offline · Local Mode'}
            </p>
          </div>

          <div className="rounded-lg border border-[#1E3A5F] bg-[#0A192F]/70 p-3.5">
            <div className="flex items-center gap-2 text-xs text-[#8892B0]">
              <Database className="h-4 w-4 text-[#64FFDA]" />
              <span>IndexedDB Local Cache</span>
            </div>
            <p className="mt-1.5 font-display text-base font-semibold text-[#E6F1FF] tabular-nums">
              {recordCount} Cached Tire{recordCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="rounded-lg border border-[#1E3A5F] bg-[#0A192F]/70 p-3.5">
            <div className="flex items-center gap-2 text-xs text-[#8892B0]">
              <CheckCircle2 className="h-4 w-4 text-[#64FFDA]" />
              <span>Last Successful Sync</span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#CCD6F6] tabular-nums">
              {formattedLastSync}
            </p>
          </div>
        </div>

        {syncError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-500/50 bg-red-950/40 px-4 py-3 text-xs text-red-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{syncError}</span>
          </div>
        )}
      </section>

      {/* Pending Sync Queue */}
      <section className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#E6F1FF]">
              Pending Sync Queue ({syncQueue.length})
            </h3>
            <p className="text-xs text-[#8892B0]">
              Changes made offline wait here until connectivity returns.
            </p>
          </div>
          {syncQueue.length > 0 && (
            <button
              type="button"
              onClick={onClearAllQueued}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-950/50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Queue
            </button>
          )}
        </div>

        {syncQueue.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-[#23436E] bg-[#0A192F]/40 px-4 py-6 text-center text-sm text-[#8892B0]">
            All local changes are synced. No pending offline actions.
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {syncQueue.map((item) => (
              <div
                key={item.queueId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F59E0B]/40 bg-[#0A192F]/80 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#E6F1FF]">
                    <span className="uppercase text-[#F59E0B]">
                      {item.action}
                    </span>{' '}
                    ·{' '}
                    <span className="font-mono">
                      {item.data
                        ? `${item.data.serialNo} (Bus ${item.data.busId})`
                        : item.id}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#8892B0] tabular-nums">
                    Queued {new Date(item.timestamp).toLocaleString()}
                    {item.lastError ? ` · Error: ${item.lastError}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDiscardQueueItem(item.queueId)}
                  className="min-h-[38px] rounded-md border border-[#23436E] px-3 py-1.5 text-xs font-medium text-red-300 hover:border-red-400/50 cursor-pointer"
                >
                  Discard
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Google Apps Script Backend URL Settings */}
      <section className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-[#E6F1FF]">
          Google Sheets Apps Script Endpoint
        </h3>
        <p className="mt-0.5 text-xs text-[#8892B0]">
          Stored locally in browser settings. Automatically defaults to the A&amp;B LINER INC. deployment URL.
        </p>

        <form onSubmit={handleSaveUrl} className="mt-4 space-y-3">
          <label
            htmlFor="api-url-input"
            className="block text-xs font-medium text-[#CCD6F6]"
          >
            Backend Web App URL
          </label>
          <input
            id="api-url-input"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            required
            className="min-h-[46px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
          />

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#64FFDA] px-4 py-2 text-xs font-bold text-[#0A192F] hover:bg-[#4CD8B8] cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Save URL
            </button>
            <button
              type="button"
              onClick={() => onSyncNow(urlInput)}
              disabled={isSyncing || !isOnline}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#64FFDA]/50 bg-[#0A192F] px-4 py-2 text-xs font-semibold text-[#64FFDA] hover:bg-[#64FFDA]/10 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              Test &amp; Pull Records
            </button>
            {urlInput !== DEFAULT_API_URL && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#2B4B7C] bg-[#0A192F] px-4 py-2 text-xs font-medium text-[#CCD6F6] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset to Default
              </button>
            )}
          </div>
        </form>

        {/* PWA Install Block */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E3A5F] pt-5">
          <div>
            <p className="text-sm font-semibold text-[#E6F1FF]">
              Install App on Device
            </p>
            <p className="text-xs text-[#8892B0]">
              Add A&amp;B Tires to your Android home screen or Desktop for full offline shop access.
            </p>
          </div>
          <PWAInstallButton compact />
        </div>
      </section>
    </div>
  );
};
