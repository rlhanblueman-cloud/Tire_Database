import React from 'react';
import { Calendar, Edit3, Plus, ShieldAlert } from 'lucide-react';
import {
  getServiceDuration,
  MOUNTED_POSITIONS,
  normalizeInstalledPosition,
  type TireRecord,
} from '../types/tire';

interface BusTireMapProps {
  busId: string;
  busRecords: TireRecord[];
  onEditRecord: (record: TireRecord) => void;
  onAssignPosition: (busId: string, position: string) => void;
}

interface SlotCardProps {
  position: string;
  shortLabel: string;
  record?: TireRecord;
  busId: string;
  onEditRecord: (record: TireRecord) => void;
  onAssignPosition: (busId: string, position: string) => void;
}

const TireSlotCard: React.FC<SlotCardProps> = ({
  position,
  shortLabel,
  record,
  busId,
  onEditRecord,
  onAssignPosition,
}) => {
  if (!record) {
    return (
      <button
        type="button"
        onClick={() => onAssignPosition(busId, position)}
        className="group flex min-h-[108px] w-full flex-col justify-between rounded-xl border border-dashed border-[#2B4B7C] bg-[#0A192F]/60 p-3 text-left transition-colors hover:border-[#64FFDA]/60 hover:bg-[#0F2342] cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#8892B0]">{shortLabel}</span>
          <Plus className="h-4 w-4 text-[#64FFDA] opacity-75 transition-transform group-hover:scale-110" />
        </div>
        <div>
          <p className="text-sm font-medium text-[#8892B0]">No tire logged</p>
          <p className="mt-0.5 text-xs text-[#64FFDA]">Tap to assign</p>
        </div>
      </button>
    );
  }

  const duration = getServiceDuration(record.date);

  return (
    <button
      type="button"
      onClick={() => onEditRecord(record)}
      className="group flex min-h-[108px] w-full flex-col justify-between rounded-xl border border-[#23436E] bg-[#0F2342] p-3 text-left transition-colors hover:border-[#64FFDA] hover:bg-[#152E54] cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#64FFDA]">{shortLabel}</span>
        <Edit3 className="h-3.5 w-3.5 text-[#8892B0] transition-colors group-hover:text-[#64FFDA]" />
      </div>

      <div className="mt-1.5">
        <p className="font-mono text-sm font-bold tracking-wide text-[#E6F1FF] tabular-nums truncate">
          {record.serialNo || 'NO SERIAL'}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A8B2D1]">
          <span className="font-mono text-[#F59E0B]">{record.tireSize || 'Size N/A'}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{duration.label}</span>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#1E3A5F] pt-1.5 text-[11px] text-[#8892B0]">
        <span className="flex items-center gap-1 tabular-nums">
          <Calendar className="h-3 w-3 shrink-0" />
          {record.date || 'No date'}
        </span>
        {record.notes && (
          <span className="truncate max-w-[140px] text-[#CCD6F6]">
            {record.notes}
          </span>
        )}
      </div>
    </button>
  );
};

export const BusTireMap: React.FC<BusTireMapProps> = ({
  busId,
  busRecords,
  onEditRecord,
  onAssignPosition,
}) => {
  // Group records by normalized 6-position categories (preserving legacy Rear Inner/Outer under Rear Left / Rear Right)
  const positionRecordsMap = new Map<string, TireRecord[]>();
  const spareRecords: TireRecord[] = [];
  const stockRemovedRecords: TireRecord[] = [];

  for (const rec of busRecords) {
    const normalized = normalizeInstalledPosition(rec.installed);
    if (MOUNTED_POSITIONS.some((p) => p === normalized)) {
      const existing = positionRecordsMap.get(normalized) ?? [];
      existing.push(rec);
      positionRecordsMap.set(normalized, existing);
    } else if (normalized === 'Spare') {
      spareRecords.push(rec);
    } else {
      stockRemovedRecords.push(rec);
    }
  }

  const occupiedPositionsCount = positionRecordsMap.size;

  const renderPositionColumn = (position: string, shortLabel: string) => {
    const list = positionRecordsMap.get(position) ?? [];
    if (list.length === 0) {
      return (
        <TireSlotCard
          position={position}
          shortLabel={shortLabel}
          busId={busId}
          onEditRecord={onEditRecord}
          onAssignPosition={onAssignPosition}
        />
      );
    }

    return (
      <div className="space-y-2.5">
        {list.map((rec) => (
          <TireSlotCard
            key={rec.id}
            position={position}
            shortLabel={shortLabel}
            record={rec}
            busId={busId}
            onEditRecord={onEditRecord}
            onAssignPosition={onAssignPosition}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E3A5F] pb-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#E6F1FF]">
            Bus {busId} Axle Layout
          </h3>
          <p className="text-xs text-[#8892B0]">
            {occupiedPositionsCount} of 4 axle positions occupied
            {spareRecords.length > 0 ? ` · ${spareRecords.length} spare` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAssignPosition(busId, 'Front Left')}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#64FFDA] px-3.5 py-2 text-xs font-semibold text-[#0A192F] transition-colors hover:bg-[#4CD8B8] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Tire to Bus {busId}
        </button>
      </div>

      {/* Front Axle */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-[#8892B0]">
          <span>Front Axle</span>
          <span className="tabular-nums">Front Left · Front Right</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {renderPositionColumn('Front Left', 'Front Left')}
          {renderPositionColumn('Front Right', 'Front Right')}
        </div>
      </div>

      {/* Chassis visual divider */}
      <div className="flex items-center gap-3 px-2 py-0.5 text-[11px] font-medium text-[#8892B0]">
        <div className="h-px flex-1 bg-[#1E3A5F]" />
        <span>Bus Chassis · Rear Axle Below</span>
        <div className="h-px flex-1 bg-[#1E3A5F]" />
      </div>

      {/* Rear Axle */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-[#8892B0]">
          <span>Rear Axle</span>
          <span className="tabular-nums">Rear Left · Rear Right</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {renderPositionColumn('Rear Left', 'Rear Left')}
          {renderPositionColumn('Rear Right', 'Rear Right')}
        </div>
      </div>

      {/* Spare Tire Section */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs font-medium text-[#8892B0]">
          <span>Spare</span>
          <span className="tabular-nums">{spareRecords.length} Logged</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {spareRecords.length > 0 ? (
            spareRecords.map((sp) => (
              <TireSlotCard
                key={sp.id}
                position="Spare"
                shortLabel="Spare"
                record={sp}
                busId={busId}
                onEditRecord={onEditRecord}
                onAssignPosition={onAssignPosition}
              />
            ))
          ) : (
            <TireSlotCard
              position="Spare"
              shortLabel="Spare"
              busId={busId}
              onEditRecord={onEditRecord}
              onAssignPosition={onAssignPosition}
            />
          )}
        </div>
      </div>

      {/* Stock / Removed logs linked to this bus */}
      {stockRemovedRecords.length > 0 && (
        <div className="space-y-2 border-t border-[#1E3A5F] pt-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              Stock / Removed Logs Associated with Bus {busId} ({stockRemovedRecords.length})
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {stockRemovedRecords.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onEditRecord(rec)}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#1E3A5F] bg-[#0A192F]/70 px-3 py-2.5 text-left text-xs transition-colors hover:border-[#F59E0B]/60 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-mono font-semibold text-[#E6F1FF] truncate">
                    {rec.serialNo} · {rec.tireSize}
                  </p>
                  <p className="mt-0.5 text-[#8892B0] truncate">
                    {normalizeInstalledPosition(rec.installed)} · {rec.date}
                    {rec.notes ? ` · ${rec.notes}` : ''}
                  </p>
                </div>
                <Edit3 className="h-3.5 w-3.5 shrink-0 text-[#8892B0]" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
