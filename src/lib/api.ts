import { DEFAULT_API_URL, type TireRecord } from '../types/tire';

const API_URL_STORAGE_KEY = 'ab_liner_tire_api_url';

export function getStoredApiUrl(): string {
  try {
    const saved = localStorage.getItem(API_URL_STORAGE_KEY);
    if (saved && saved.trim().length > 0) {
      return saved.trim();
    }
  } catch {
    // Ignore storage access error
  }
  return DEFAULT_API_URL;
}

export function setStoredApiUrl(url: string): string {
  const cleaned = url.trim() || DEFAULT_API_URL;
  try {
    localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
  } catch {
    // Ignore storage access error
  }
  return cleaned;
}

export function resetStoredApiUrl(): string {
  try {
    localStorage.setItem(API_URL_STORAGE_KEY, DEFAULT_API_URL);
  } catch {
    // Ignore storage access error
  }
  return DEFAULT_API_URL;
}

function normalizeRecord(raw: Record<string, unknown>): TireRecord {
  const rawDate = String(raw.date ?? '').trim();
  const formattedDate = rawDate.includes('T') ? rawDate.slice(0, 10) : rawDate;

  return {
    id: String(raw.id ?? '').trim(),
    date: formattedDate,
    busId: String(raw.busId ?? '').trim().toUpperCase(),
    serialNo: String(raw.serialNo ?? '').trim().toUpperCase(),
    tireSize: String(raw.tireSize ?? '').trim(),
    installed: String(raw.installed ?? '').trim() || 'Stock / Removed',
    notes: String(raw.notes ?? '').trim(),
  };
}

export async function fetchRecordsFromSheet(apiUrl: string): Promise<TireRecord[]> {
  const separator = apiUrl.includes('?') ? '&' : '?';
  const endpoint = `${apiUrl}${separator}api=1`;

  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (payload?.status !== 'ok' || !Array.isArray(payload.records)) {
    throw new Error(payload?.message || 'Unexpected API response format.');
  }

  return payload.records
    .map((item: Record<string, unknown>) => normalizeRecord(item))
    .filter((rec: TireRecord) => rec.id.length > 0);
}

export async function saveRecordToSheet(
  apiUrl: string,
  record: TireRecord
): Promise<void> {
  const body = JSON.stringify({
    action: 'save',
    data: {
      id: record.id,
      date: record.date,
      busId: record.busId.trim().toUpperCase(),
      serialNo: record.serialNo.trim().toUpperCase(),
      tireSize: record.tireSize.trim(),
      installed: record.installed.trim(),
      notes: record.notes.trim(),
    },
  });

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body,
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Save failed with HTTP ${response.status}`);
  }

  const text = await response.text();
  if (text) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.status && parsed.status !== 'ok') {
        throw new Error(parsed.message || 'Apps Script returned an error on save.');
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('Apps Script')) {
        throw err;
      }
    }
  }
}

export async function deleteRecordFromSheet(
  apiUrl: string,
  id: string
): Promise<void> {
  const body = JSON.stringify({
    action: 'delete',
    id,
  });

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body,
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Delete failed with HTTP ${response.status}`);
  }

  const text = await response.text();
  if (text) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.status && parsed.status !== 'ok') {
        throw new Error(parsed.message || 'Apps Script returned an error on delete.');
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('Apps Script')) {
        throw err;
      }
    }
  }
}
