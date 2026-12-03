import React, { useEffect, useMemo, useState } from 'react';
import {
  Bus,
  Disc,
  Package,
  Plus,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import {
  isMountedPosition,
  isSpareOrStock,
  normalizeInstalledPosition,
  type TireRecord,
} from '../types/tire';
import { BusTireMap } from './BusTireMap';

interface DashboardViewProps {
  records: TireRecord[];
  isInitialLoading: boolean;
  onRegisterNew: (prefill?: { busId?: string; installed?: string }) => void;
  onEditRecord: (record: TireRecord) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  records,
  isInitialLoading,
  onRegisterNew,
  onEditRecord,
}) => {
  const [busSearch, setBusSearch] = useState('');
  const [selectedBusId, setSelectedBusId] = useState<string>('');

  const metrics = useMemo(() => {
    const total = records.length;
    const active = records.filter((r) => isMountedPosition(r.installed)).length;
    const spareStock = records.filter((r) => isSpareOrStock(r.installed)).length;
    const busSet = new Set(
      records
        .map((r) => r.busId.trim().toUpperCase())
        .filter((b) => b.length > 0 && b !== 'STOCK' && b !== 'WAREHOUSE')
    );
    return {
      total,
      active,
      spareStock,
      busCount: busSet.size,
      buses: Array.from(busSet).sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ),
    };
  }, [records]);

  const filteredBuses = useMemo(() => {
    const q = busSearch.trim().toUpperCase();
    if (!q) return metrics.buses;
    return metrics.buses.filter((b) => b.includes(q));
  }, [metrics.buses, busSearch]);

  useEffect(() => {
    if (!selectedBusId && metrics.buses.length > 0) {
      setSelectedBusId(metrics.buses[0]);
    } else if (
      selectedBusId &&
      metrics.buses.length > 0 &&
      !metrics.buses.includes(selectedBusId)
    ) {
      setSelectedBusId(metrics.buses[0]);
    }
  }, [metrics.buses, selectedBusId]);

  const activeBusId = useMemo(() => {
    const q = busSearch.trim().toUpperCase();
    if (q && filteredBuses.includes(q)) return q;
    if (selectedBusId && metrics.buses.includes(selectedBusId)) {
      return selectedBusId;
    }
    return filteredBuses[0] || '';
  }, [busSearch, filteredBuses, metrics.buses, selectedBusId]);

  const busRecords = useMemo(() => {
    if (!activeBusId) return [];
    return records.filter(
      (r) => r.busId.trim().toUpperCase() === activeBusId
    );
  }, [records, activeBusId]);

  const busCountsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const r of records) {
      const b = r.busId.trim().toUpperCase();
      if (!b) continue;
      if (!map.has(b)) {
        map.set(b, new Set<string>());
      }
      if (isMountedPosition(r.installed)) {
        map.get(b)!.add(normalizeInstalledPosition(r.installed));
      }
    }
    const counts = new Map<string, number>();
    for (const [b, set] of map.entries()) {
      counts.set(b, set.size);
    }
    return counts;
  }, [records]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <section aria-label="Fleet tire summary metrics">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <div className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#8892B0]">
              <span>Total Tracked Tires</span>
              <Disc className="h-4 w-4 text-[#64FFDA] shrink-0" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-[#E6F1FF] tabular-nums sm:text-3xl">
              {isInitialLoading ? '—' : metrics.total}
            </p>
            <p className="mt-1 text-xs text-[#8892B0]">All cached records</p>
          </div>

          <div className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#8892B0]">
              <span>Active Installed Tires</span>
              <Wrench className="h-4 w-4 text-[#64FFDA] shrink-0" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-[#64FFDA] tabular-nums sm:text-3xl">
              {isInitialLoading ? '—' : metrics.active}
            </p>
            <p className="mt-1 text-xs text-[#8892B0]">Mounted on bus axles</p>
          </div>

          <div className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#8892B0]">
              <span>Spare / Stock Tires</span>
              <Package className="h-4 w-4 text-[#F59E0B] shrink-0" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-[#F59E0B] tabular-nums sm:text-3xl">
              {isInitialLoading ? '—' : metrics.spareStock}
            </p>
            <p className="mt-1 text-xs text-[#8892B0]">Spares &amp; unmounted</p>
          </div>

          <div className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#8892B0]">
              <span>Tracked Buses</span>
              <Bus className="h-4 w-4 text-[#64FFDA] shrink-0" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-[#E6F1FF] tabular-nums sm:text-3xl">
              {isInitialLoading ? '—' : metrics.busCount}
            </p>
            <p className="mt-1 text-xs text-[#8892B0]">Active fleet units</p>
          </div>
        </div>
      </section>

      {/* Bus Tire Lookup & Axle Map */}
      <section className="rounded-xl border border-[#1E3A5F] bg-[#112240] p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#E6F1FF]">
              Bus Tire Map &amp; Lookup
            </h2>
            <p className="mt-0.5 text-sm text-[#8892B0]">
              Select or search a Bus ID to inspect mounted positions and days in service.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a1a1a]/70" />
            <input
              type="text"
              value={busSearch}
              onChange={(e) => setBusSearch(e.target.value.toUpperCase())}
              placeholder="Search Bus ID (e.g. 2088)"
              aria-label="Search Bus ID"
              className="min-h-[44px] w-full rounded-lg border border-[#F59E0B]/40 bg-[#FFF9C4] pl-9 pr-9 font-mono text-sm font-semibold text-[#1a1a1a] placeholder:font-sans placeholder:font-normal placeholder:text-[#555] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
            />
            {busSearch && (
              <button
                type="button"
                onClick={() => setBusSearch('')}
                aria-label="Clear bus search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#1a1a1a]/70 hover:bg-black/10"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* 1-tap Bus ID quick filter chips */}
        {metrics.buses.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {filteredBuses.map((bus) => {
              const isSelected = bus === activeBusId;
              const mountedCnt = busCountsMap.get(bus) || 0;
              return (
                <button
                  key={bus}
                  type="button"
                  onClick={() => setSelectedBusId(bus)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-[#64FFDA] bg-[#64FFDA] text-[#0A192F]'
                      : 'border-[#23436E] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/60 hover:text-[#64FFDA]'
                  }`}
                >
                  <span>Bus {bus}</span>
                  <span
                    className={`tabular-nums ${
                      isSelected ? 'text-[#0A192F]/80' : 'text-[#8892B0]'
                    }`}
                  >
                    {mountedCnt}/4
                  </span>
                </button>
              );
            })}
            {filteredBuses.length === 0 && (
              <p className="text-sm text-[#F59E0B]">
                No bus matches &ldquo;{busSearch}&rdquo;.
              </p>
            )}
          </div>
        )}

        {/* Bus Schematic or Empty State */}
        <div className="mt-6 border-t border-[#1E3A5F] pt-5">
          {isInitialLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="h-28 animate-pulse rounded-xl bg-[#0A192F]/60" />
              <div className="h-28 animate-pulse rounded-xl bg-[#0A192F]/60" />
              <div className="h-28 animate-pulse rounded-xl bg-[#0A192F]/60" />
              <div className="h-28 animate-pulse rounded-xl bg-[#0A192F]/60" />
            </div>
          ) : activeBusId ? (
            <BusTireMap
              busId={activeBusId}
              busRecords={busRecords}
              onEditRecord={onEditRecord}
              onAssignPosition={(busId, installed) =>
                onRegisterNew({ busId, installed })
              }
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2B4B7C] bg-[#0A192F]/40 px-6 py-12 text-center">
              <Bus className="h-10 w-10 text-[#64FFDA]" />
              <h3 className="mt-3 font-display text-lg font-semibold text-[#E6F1FF]">
                No Bus Tires Logged Yet
              </h3>
              <p className="mt-1 max-w-md text-sm text-[#8892B0]">
                Register your first tire installation or pull synced records from Google Sheets to inspect bus axle positions.
              </p>
              <button
                type="button"
                onClick={() => onRegisterNew()}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#64FFDA] px-5 py-2.5 text-sm font-semibold text-[#0A192F] transition-colors hover:bg-[#4CD8B8] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Register First Tire
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
