import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_POSITIONS,
  getServiceDuration,
  isMountedPosition,
  normalizeInstalledPosition,
  type TireRecord,
} from '../types/tire';

interface RecordsViewProps {
  records: TireRecord[];
  isInitialLoading: boolean;
  onEditRecord: (record: TireRecord) => void;
  onDeleteRecord: (record: TireRecord) => Promise<void>;
  onRegisterNew: () => void;
}

export const RecordsView: React.FC<RecordsViewProps> = ({
  records,
  isInitialLoading,
  onEditRecord,
  onDeleteRecord,
  onRegisterNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState<string>('ALL');
  const [sizeFilter, setSizeFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'bus'>('newest');
  const [confirmDelete, setConfirmDelete] = useState<TireRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const uniquePositions = useMemo(() => {
    const set = new Set<string>(ALL_POSITIONS);
    for (const r of records) {
      const normalized = normalizeInstalledPosition(r.installed);
      if (normalized) set.add(normalized);
    }
    return Array.from(set);
  }, [records]);

  const uniqueSizes = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.tireSize.trim()) set.add(r.tireSize.trim());
    }
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((rec) => {
      const normalizedPos = normalizeInstalledPosition(rec.installed);
      if (
        positionFilter !== 'ALL' &&
        normalizedPos.toLowerCase() !== positionFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        sizeFilter !== 'ALL' &&
        rec.tireSize.trim().toLowerCase() !== sizeFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        rec.busId.toLowerCase().includes(q) ||
        rec.serialNo.toLowerCase().includes(q) ||
        rec.tireSize.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q) ||
        rec.installed.toLowerCase().includes(q) ||
        normalizedPos.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortOrder === 'oldest') {
        return (a.date || '').localeCompare(b.date || '');
      }
      if (sortOrder === 'bus') {
        const busCmp = a.busId.localeCompare(b.busId, undefined, { numeric: true });
        if (busCmp !== 0) return busCmp;
        return (b.date || '').localeCompare(a.date || '');
      }
      return (b.date || '').localeCompare(a.date || '');
    });

    return list;
  }, [records, searchQuery, positionFilter, sizeFilter, sortOrder]);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteRecord(confirmDelete);
      setConfirmDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Date',
      'Bus ID',
      'Serial No',
      'Tire Size',
      'Installed Position',
      'Days Running',
      'Notes',
    ];
    const escape = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredRecords.map((r) => [
      escape(r.id),
      escape(r.date),
      escape(r.busId),
      escape(r.serialNo),
      escape(r.tireSize),
      escape(normalizeInstalledPosition(r.installed)),
      String(getServiceDuration(r.date).days),
      escape(r.notes),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ab-liner-tires-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a1a1a]/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Bus ID, Serial No., Tire Size, or Notes..."
              aria-label="Search tire records"
              className="min-h-[44px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] pl-9 pr-9 text-sm font-semibold text-[#1a1a1a] placeholder:font-normal placeholder:text-[#555] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#1a1a1a]/70 hover:bg-black/10"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              value={positionFilter}
              onChange={(e) => setPositionFilter(e.target.value)}
              aria-label="Filter by installed position"
              className="min-h-[44px] rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3 py-2 text-xs font-semibold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none"
            >
              <option value="ALL">All Positions</option>
              {uniquePositions.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>

            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              aria-label="Filter by tire size"
              className="min-h-[44px] rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3 py-2 text-xs font-semibold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none"
            >
              <option value="ALL">All Sizes</option>
              {uniqueSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as 'newest' | 'oldest' | 'bus')
              }
              aria-label="Sort tire records"
              className="min-h-[44px] rounded-lg border border-[#23436E] bg-[#0A192F] px-3 py-2 text-xs font-medium text-[#CCD6F6] focus:border-[#64FFDA] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="bus">By Bus ID</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E3A5F] pt-3 text-xs text-[#8892B0]">
          <span className="tabular-nums">
            Showing <strong className="text-[#E6F1FF]">{filteredRecords.length}</strong> of{' '}
            <strong className="text-[#E6F1FF]">{records.length}</strong> records
          </span>
          <div className="flex items-center gap-2">
            {(searchQuery || positionFilter !== 'ALL' || sizeFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPositionFilter('ALL');
                  setSizeFilter('ALL');
                }}
                className="min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium text-[#F59E0B] hover:bg-[#F59E0B]/10 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRecords.length === 0}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#23436E] bg-[#0A192F] px-3 py-1.5 text-xs font-medium text-[#64FFDA] transition-colors hover:border-[#64FFDA]/60 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Empty / Loading States */}
      {isInitialLoading ? (
        <div className="space-y-3 rounded-xl border border-[#1E3A5F] bg-[#112240] p-4">
          <div className="h-12 animate-pulse rounded-lg bg-[#0A192F]/60" />
          <div className="h-12 animate-pulse rounded-lg bg-[#0A192F]/60" />
          <div className="h-12 animate-pulse rounded-lg bg-[#0A192F]/60" />
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#2B4B7C] bg-[#112240] px-6 py-12 text-center">
          <p className="font-display text-lg font-semibold text-[#E6F1FF]">
            {records.length === 0
              ? 'No tire records stored yet'
              : 'No matching tire records found'}
          </p>
          <p className="mt-1 text-sm text-[#8892B0]">
            {records.length === 0
              ? 'Add a new tire record or pull existing fleet data in Sync & Setup.'
              : 'Try adjusting your search keywords or position/size filters.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={onRegisterNew}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#64FFDA] px-5 py-2.5 text-sm font-semibold text-[#0A192F] hover:bg-[#4CD8B8] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Register Tire
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Multi-Column Table */}
          <div className="hidden overflow-hidden rounded-xl border border-[#1E3A5F] bg-[#112240] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1E3A5F] bg-[#0D1E38] text-xs font-semibold text-[#8892B0]">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Bus ID</th>
                    <th className="px-4 py-3">Serial No.</th>
                    <th className="px-4 py-3">Tire Size</th>
                    <th className="px-4 py-3">Position</th>
                    <th className="px-4 py-3">In Service</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3A5F]/70">
                  {filteredRecords.map((rec) => {
                    const duration = getServiceDuration(rec.date);
                    const mounted = isMountedPosition(rec.installed);
                    const displayPosition = normalizeInstalledPosition(rec.installed);
                    return (
                      <tr
                        key={rec.id}
                        className="transition-colors hover:bg-[#172C50]"
                      >
                        <td className="px-4 py-3 font-mono text-xs text-[#CCD6F6] tabular-nums whitespace-nowrap">
                          {rec.date || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm font-bold text-[#E6F1FF] tabular-nums whitespace-nowrap">
                          {rec.busId || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-[#64FFDA] tabular-nums whitespace-nowrap">
                          {rec.serialNo}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#F59E0B] tabular-nums whitespace-nowrap">
                          {rec.tireSize}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            title={
                              displayPosition !== rec.installed.trim()
                                ? `Legacy position: ${rec.installed}`
                                : undefined
                            }
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                              mounted
                                ? 'border-[#64FFDA]/30 bg-[#64FFDA]/10 text-[#64FFDA]'
                                : 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]'
                            }`}
                          >
                            {displayPosition}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#A8B2D1] tabular-nums whitespace-nowrap">
                          {duration.label}
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3 text-xs text-[#CCD6F6]">
                          {rec.notes || '—'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditRecord(rec)}
                              aria-label={`Edit ${rec.serialNo}`}
                              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#23436E] bg-[#0A192F] px-2.5 text-xs font-medium text-[#64FFDA] transition-colors hover:border-[#64FFDA] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(rec)}
                              aria-label={`Delete ${rec.serialNo}`}
                              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#23436E] bg-[#0A192F] px-2.5 text-xs font-medium text-red-400 transition-colors hover:border-red-400/60 hover:bg-red-950/40 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {filteredRecords.map((rec) => {
              const duration = getServiceDuration(rec.date);
              const mounted = isMountedPosition(rec.installed);
              const displayPosition = normalizeInstalledPosition(rec.installed);
              return (
                <article
                  key={rec.id}
                  className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-base font-bold text-[#64FFDA] tabular-nums truncate">
                        {rec.serialNo}
                      </p>
                      <p className="mt-0.5 text-xs text-[#8892B0] tabular-nums">
                        Bus <strong className="font-mono text-[#E6F1FF]">{rec.busId || 'STOCK'}</strong> ·{' '}
                        <span className="font-mono text-[#F59E0B]">{rec.tireSize}</span>
                      </p>
                    </div>
                    <span
                      title={
                        displayPosition !== rec.installed.trim()
                          ? `Legacy position: ${rec.installed}`
                          : undefined
                      }
                      className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                        mounted
                          ? 'border-[#64FFDA]/30 bg-[#64FFDA]/10 text-[#64FFDA]'
                          : 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]'
                      }`}
                    >
                      {displayPosition}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CCD6F6] tabular-nums">
                    <span>Logged: {rec.date || '—'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{duration.label}</span>
                  </div>

                  {rec.notes && (
                    <p className="mt-2 rounded-lg bg-[#0A192F]/70 px-3 py-2 text-xs text-[#CCD6F6]">
                      {rec.notes}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#1E3A5F] pt-3">
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#23436E] bg-[#0A192F] text-xs font-semibold text-[#64FFDA] hover:border-[#64FFDA] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(rec)}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#23436E] bg-[#0A192F] text-xs font-semibold text-red-400 hover:border-red-400/60 hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-[#1E3A5F] bg-[#112240] p-6 shadow-2xl">
            <h3
              id="delete-modal-title"
              className="font-display text-lg font-semibold text-[#E6F1FF]"
            >
              Delete Tire Record?
            </h3>
            <p className="mt-2 text-sm text-[#CCD6F6]">
              You are about to remove serial{' '}
              <strong className="font-mono text-[#64FFDA]">
                {confirmDelete.serialNo}
              </strong>{' '}
              (Bus <strong className="font-mono">{confirmDelete.busId}</strong> ·{' '}
              {normalizeInstalledPosition(confirmDelete.installed)}). This will also sync deletion to Google Sheets.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={isDeleting}
                className="min-h-[44px] rounded-lg border border-[#2B4B7C] bg-[#0A192F] px-4 py-2 text-sm font-medium text-[#CCD6F6] hover:border-[#64FFDA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="min-h-[44px] rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60 cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
