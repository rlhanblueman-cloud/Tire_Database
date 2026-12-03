import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import {
  DEFAULT_TIRE_SIZES,
  FORM_POSITIONS,
  generateTireId,
  getTodayISO,
  isMountedPosition,
  normalizeInstalledPosition,
  type TireRecord,
} from '../types/tire';

interface TireFormViewProps {
  records: TireRecord[];
  editingRecord: TireRecord | null;
  prefill?: { busId?: string; installed?: string } | null;
  onSave: (record: TireRecord, isEditing: boolean) => Promise<{ synced: boolean }>;
  onCancelEdit: () => void;
  onSavedNavigate: () => void;
}

export const TireFormView: React.FC<TireFormViewProps> = ({
  records,
  editingRecord,
  prefill,
  onSave,
  onCancelEdit,
  onSavedNavigate,
}) => {
  const [date, setDate] = useState<string>(getTodayISO());
  const [busId, setBusId] = useState<string>('');
  const [serialNo, setSerialNo] = useState<string>('');
  const [tireSize, setTireSize] = useState<string>('11R22.5');
  const [installed, setInstalled] = useState<string>('Front Left');
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingRecord) {
      setDate(editingRecord.date || getTodayISO());
      setBusId(editingRecord.busId || '');
      setSerialNo(editingRecord.serialNo || '');
      setTireSize(editingRecord.tireSize || '11R22.5');
      setInstalled(
        editingRecord.installed
          ? normalizeInstalledPosition(editingRecord.installed)
          : 'Front Left'
      );
      setNotes(editingRecord.notes || '');
      setFormError(null);
    } else {
      setDate(getTodayISO());
      setBusId(prefill?.busId ? prefill.busId.toUpperCase() : '');
      setSerialNo('');
      setTireSize('11R22.5');
      setInstalled(
        prefill?.installed
          ? normalizeInstalledPosition(prefill.installed)
          : 'Front Left'
      );
      setNotes('');
      setFormError(null);
    }
  }, [editingRecord, prefill]);

  const existingBusIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      const b = r.busId.trim().toUpperCase();
      if (b) set.add(b);
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [records]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>(DEFAULT_TIRE_SIZES);
    for (const r of records) {
      const s = r.tireSize.trim();
      if (s) set.add(s);
    }
    return Array.from(set);
  }, [records]);

  // Duplicate serial check: warn if serialNo is already active on another bus or record
  const duplicateActiveMatches = useMemo(() => {
    const normalizedSerial = serialNo.trim().toUpperCase();
    if (!normalizedSerial || normalizedSerial.length < 3) return [];

    return records.filter((r) => {
      if (editingRecord && r.id === editingRecord.id) return false;
      if (r.serialNo.trim().toUpperCase() !== normalizedSerial) return false;
      return (
        isMountedPosition(r.installed) ||
        normalizeInstalledPosition(r.installed) === 'Spare'
      );
    });
  }, [serialNo, records, editingRecord]);

  const handleReset = () => {
    if (editingRecord) {
      onCancelEdit();
      return;
    }
    setDate(getTodayISO());
    setBusId('');
    setSerialNo('');
    setTireSize('11R22.5');
    setInstalled('Front Left');
    setNotes('');
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanBus = busId.trim().toUpperCase();
    const cleanSerial = serialNo.trim().toUpperCase();
    const cleanSize = tireSize.trim();
    const cleanInstalled = installed.trim();

    if (!date) {
      setFormError('Please select a valid installation or log date.');
      return;
    }
    if (!cleanBus && isMountedPosition(cleanInstalled)) {
      setFormError('Bus ID is required when installing a tire onto a bus axle.');
      return;
    }
    if (!cleanSerial) {
      setFormError('Tire Serial No. is required.');
      return;
    }
    if (!cleanSize) {
      setFormError('Tire Size is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const record: TireRecord = {
        id: editingRecord ? editingRecord.id : generateTireId(),
        date,
        busId: cleanBus || 'STOCK',
        serialNo: cleanSerial,
        tireSize: cleanSize,
        installed: cleanInstalled,
        notes: notes.trim(),
      };

      await onSave(record, Boolean(editingRecord));
      if (editingRecord) {
        onCancelEdit();
      } else {
        setSerialNo('');
        setNotes('');
      }
      onSavedNavigate();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save tire record.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E3A5F] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#E6F1FF]">
              {editingRecord ? 'Edit Tire Record' : 'Register Tire Installation'}
            </h2>
            <p className="mt-0.5 text-sm text-[#8892B0]">
              {editingRecord
                ? `Updating ${editingRecord.id} · ${editingRecord.serialNo}`
                : 'Log a mounted bus tire, spare, or stock unit. Saves offline automatically.'}
            </p>
          </div>
          {editingRecord && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2B4B7C] bg-[#0A192F] px-3.5 py-2 text-xs font-medium text-[#CCD6F6] hover:border-[#64FFDA] hover:text-[#64FFDA] cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-500/50 bg-red-950/50 px-4 py-3 text-sm text-red-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{formError}</span>
            </div>
          )}

          {/* Row 1: Date + Bus ID */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="tire-date"
                className="mb-1.5 block text-sm font-medium text-[#CCD6F6]"
              >
                Date Installed / Logged
              </label>
              <input
                id="tire-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="min-h-[46px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
              />
            </div>

            <div>
              <label
                htmlFor="tire-bus-id"
                className="mb-1.5 block text-sm font-medium text-[#CCD6F6]"
              >
                Bus ID
              </label>
              <input
                id="tire-bus-id"
                type="text"
                value={busId}
                onChange={(e) => setBusId(e.target.value.toUpperCase())}
                placeholder="e.g. 2088 or 84088"
                autoCapitalize="characters"
                className="min-h-[46px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-[#1a1a1a] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-[#555] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
              />
              {existingBusIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {existingBusIds.slice(0, 12).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBusId(b)}
                      className={`min-h-[34px] rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        busId.trim().toUpperCase() === b
                          ? 'border-[#64FFDA] bg-[#64FFDA] text-[#0A192F]'
                          : 'border-[#23436E] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/60'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Serial No + Duplicate Warning */}
          <div>
            <label
              htmlFor="tire-serial"
              className="mb-1.5 block text-sm font-medium text-[#CCD6F6]"
            >
              Tire Serial No.
            </label>
            <input
              id="tire-serial"
              type="text"
              value={serialNo}
              onChange={(e) => setSerialNo(e.target.value.toUpperCase())}
              placeholder="Enter tire serial number (auto-uppercase)"
              autoCapitalize="characters"
              required
              className="min-h-[46px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2.5 font-mono text-base font-bold uppercase tracking-wider text-[#1a1a1a] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#555] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
            />

            {duplicateActiveMatches.length > 0 && (
              <div
                role="status"
                className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#FCD34D]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <div>
                  <p className="font-semibold text-[#F59E0B]">
                    Duplicate Active Serial Warning
                  </p>
                  <p className="mt-0.5 text-[#E6F1FF]">
                    Serial <span className="font-mono font-bold">{serialNo.trim().toUpperCase()}</span> is already active on:{' '}
                    {duplicateActiveMatches
                      .map(
                        (m) =>
                          `Bus ${m.busId} (${m.installed}, logged ${m.date})`
                      )
                      .join('; ')}
                    . Verify if this tire is being transferred or removed.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Row 3: Tire Size */}
          <div>
            <label
              htmlFor="tire-size"
              className="mb-1.5 block text-sm font-medium text-[#CCD6F6]"
            >
              Tire Size
            </label>
            <input
              id="tire-size"
              type="text"
              value={tireSize}
              onChange={(e) => setTireSize(e.target.value)}
              placeholder="e.g. 11R22.5, 295/80R22.5"
              required
              className="min-h-[46px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2.5 font-mono text-sm font-semibold text-[#1a1a1a] placeholder:font-sans placeholder:font-normal placeholder:text-[#555] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setTireSize(size)}
                  className={`min-h-[36px] rounded-md border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer ${
                    tireSize.trim() === size
                      ? 'border-[#64FFDA] bg-[#64FFDA] text-[#0A192F] font-semibold'
                      : 'border-[#23436E] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/60'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Row 4: Installed Position (Quick-select Grid + Dropdown Sync) */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="tire-position-select"
                className="text-sm font-medium text-[#CCD6F6]"
              >
                Installed Position
              </label>
              <span className="text-xs text-[#8892B0]">
                Tap a position or use dropdown
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FORM_POSITIONS.map((pos) => {
                const active = installed === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setInstalled(pos)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#64FFDA] bg-[#64FFDA] text-[#0A192F]'
                        : 'border-[#23436E] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/60 hover:text-[#64FFDA]'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{pos}</span>
                  </button>
                );
              })}
            </div>

            <select
              id="tire-position-select"
              value={installed}
              onChange={(e) => setInstalled(e.target.value)}
              className="mt-2.5 min-h-[44px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2 text-sm font-semibold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
            >
              {FORM_POSITIONS.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
          </div>

          {/* Row 5: Notes / Remarks */}
          <div>
            <label
              htmlFor="tire-notes"
              className="mb-1.5 block text-sm font-medium text-[#CCD6F6]"
            >
              Notes / Remarks
            </label>
            <textarea
              id="tire-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bridgestone New, Recap #2, Transferred from Bus 2088"
              className="w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] px-3.5 py-2.5 text-sm font-medium text-[#1a1a1a] placeholder:text-[#555] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
            />
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-[#1E3A5F] pt-4 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#2B4B7C] bg-[#0A192F] px-5 py-2.5 text-sm font-medium text-[#CCD6F6] transition-colors hover:border-[#64FFDA]/60 hover:text-[#E6F1FF] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              {editingRecord ? 'Discard Changes' : 'Reset Form'}
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#64FFDA] px-6 py-2.5 text-sm font-bold text-[#0A192F] transition-colors hover:bg-[#4CD8B8] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {isSubmitting
                ? 'Saving...'
                : editingRecord
                  ? 'Update Tire Record'
                  : 'Save Tire Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
