export interface TireRecord {
  id: string;
  date: string; // YYYY-MM-DD
  busId: string; // uppercase e.g. "2088", "84088"
  serialNo: string; // uppercase tire serial number
  tireSize: string; // e.g. "11R22.5", "295/80R22.5", "10.00-20"
  installed: string; // position or stock status
  notes: string;
}

export interface SyncAction {
  queueId: string;
  action: 'save' | 'delete';
  data?: TireRecord;
  id?: string;
  timestamp: number;
  retries: number;
  lastError?: string;
}

export type AppTab = 'dashboard' | 'register' | 'records' | 'sync';

export const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycbwHmJwcmFLGPe0dvbfXLs5wxykUFRsjH07LbaYvf7dEq1Vg7jzokejluqjJa9kKGQfc/exec';

export const MOUNTED_POSITIONS = [
  'Front Left',
  'Front Right',
  'Rear Left',
  'Rear Right',
] as const;

export const FORM_POSITIONS = [
  'Front Left',
  'Front Right',
  'Rear Left',
  'Rear Right',
  'Spare',
  'Stock / Removed',
] as const;

export const ALL_POSITIONS = FORM_POSITIONS;

export const DEFAULT_TIRE_SIZES = [
  '11R22.5',
  '295/80R22.5',
  '10.00R20',
  '9.00R20',
] as const;

export function normalizeInstalledPosition(installed: string): string {
  const norm = installed.trim().toLowerCase();
  if (!norm) return 'Stock / Removed';
  if (norm === 'front left') return 'Front Left';
  if (norm === 'front right') return 'Front Right';
  if (
    norm === 'rear left' ||
    norm === 'rear left outer' ||
    norm === 'rear left inner'
  ) {
    return 'Rear Left';
  }
  if (
    norm === 'rear right' ||
    norm === 'rear right outer' ||
    norm === 'rear right inner'
  ) {
    return 'Rear Right';
  }
  if (norm === 'spare') return 'Spare';
  if (
    norm === 'stock / removed' ||
    norm === 'stock / unmounted' ||
    norm === 'stock' ||
    norm === 'removed'
  ) {
    return 'Stock / Removed';
  }
  return installed.trim();
}

export function isMountedPosition(installed: string): boolean {
  const normalized = normalizeInstalledPosition(installed);
  return MOUNTED_POSITIONS.some((pos) => pos === normalized);
}

export function isSpareOrStock(installed: string): boolean {
  return !isMountedPosition(installed);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateTireId(): string {
  const chars = 'ABCDEF0123456789';
  let suffix = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 8; i++) {
      suffix += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 8; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `TIRE-${suffix}`;
}

export function getServiceDuration(dateStr: string): {
  days: number;
  label: string;
} {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { days: 0, label: 'Unknown date' };
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const installedDate = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - installedDate.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days < 0) {
    return { days: 0, label: 'Scheduled' };
  }
  if (days === 0) {
    return { days: 0, label: 'Today (0d)' };
  }
  if (days < 30) {
    return { days, label: `${days}d running` };
  }
  const months = Math.floor(days / 30);
  const remDays = days % 30;
  if (months < 12) {
    return {
      days,
      label: remDays > 0 ? `${months}m ${remDays}d (${days}d)` : `${months}m (${days}d)`,
    };
  }
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  return {
    days,
    label: remMonths > 0 ? `${years}y ${remMonths}m (${days}d)` : `${years}y (${days}d)`,
  };
}
