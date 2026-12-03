import React, { useState } from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DashboardView } from './components/DashboardView';
import { RecordsView } from './components/RecordsView';
import { SyncSetupView } from './components/SyncSetupView';
import { TireFormView } from './components/TireFormView';
import { useTireStore } from './hooks/useTireStore';
import type { AppTab, TireRecord } from './types/tire';

const NAV_ITEMS: { id: AppTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'register', label: 'Register Tire', mobileLabel: 'Register Tire', icon: PlusCircle },
  { id: 'records', label: 'Tire Records', mobileLabel: 'Tire Records', icon: ClipboardList },
  { id: 'sync', label: 'Sync & Setup', mobileLabel: 'Sync & Setup', icon: RefreshCw },
];

export default function App() {
  const {
    records,
    syncQueue,
    apiUrl,
    lastSyncedAt,
    isOnline,
    isInitialLoading,
    isSyncing,
    syncError,
    toast,
    dismissToast,
    syncWithSheet,
    saveTire,
    deleteTire,
    updateApiUrl,
    resetApiUrl,
    discardQueueItem,
    clearAllQueued,
  } = useTireStore();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [editingRecord, setEditingRecord] = useState<TireRecord | null>(null);
  const [formPrefill, setFormPrefill] = useState<{
    busId?: string;
    installed?: string;
  } | null>(null);

  const handleOpenRegister = (prefill?: { busId?: string; installed?: string }) => {
    setEditingRecord(null);
    setFormPrefill(prefill ?? null);
    setActiveTab('register');
  };

  const handleEditRecord = (record: TireRecord) => {
    setFormPrefill(null);
    setEditingRecord(record);
    setActiveTab('register');
  };

  const handleCancelEdit = () => {
    setEditingRecord(null);
    setFormPrefill(null);
  };

  return (
    <div className="min-h-screen bg-[#0A192F] text-[#E6F1FF] flex flex-col md:flex-row">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 md:left-0 border-r border-[#1E3A5F] bg-[#0B1D36]">
        <div className="flex h-16 items-center gap-3 border-b border-[#1E3A5F] px-5">
          <img
            src="/icon.svg"
            alt="A&B LINER INC. Tire emblem"
            className="h-8 w-8 rounded-lg shrink-0"
          />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-[#E6F1FF] truncate">
              A&amp;B LINER INC.
            </p>
            <p className="text-[11px] text-[#64FFDA] truncate">
              Tire Monitoring
            </p>
          </div>
        </div>

        <nav
          aria-label="Primary desktop navigation"
          className="flex-1 space-y-1.5 px-3 py-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'register') {
                    setEditingRecord(null);
                    setFormPrefill(null);
                  }
                  setActiveTab(item.id);
                }}
                className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#112240] text-[#64FFDA] border border-[#23436E]'
                    : 'text-[#A8B2D1] hover:bg-[#112240]/60 hover:text-[#E6F1FF] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'sync' && syncQueue.length > 0 && (
                  <span className="rounded-md bg-[#F59E0B] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0A192F] tabular-nums">
                    {syncQueue.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#1E3A5F] p-4">
          <PWAInstallButton />
          <div className="text-xs text-[#8892B0] tabular-nums">
            <p>{records.length} tires cached locally</p>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col md:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#1E3A5F] bg-[#0A192F]/95 px-4 backdrop-blur-md sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="A&B LINER INC. logo"
              className="h-7 w-7 rounded-md shrink-0 md:hidden"
            />
            <h1 className="font-display text-sm font-bold text-[#E6F1FF] truncate sm:text-base">
              A&amp;B LINER INC. - Tire Monitoring
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Online / Offline Badge */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                isOnline
                  ? 'border-[#64FFDA]/35 bg-[#64FFDA]/10 text-[#64FFDA]'
                  : 'border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#F59E0B]'
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </div>

            {/* Pending Sync Counter Badge */}
            <button
              type="button"
              onClick={() => setActiveTab('sync')}
              title="View Pending Sync Queue"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                syncQueue.length > 0
                  ? 'border-[#F59E0B]/60 bg-[#F59E0B]/20 text-[#FCD34D] hover:bg-[#F59E0B]/30'
                  : 'border-[#23436E] bg-[#112240] text-[#A8B2D1] hover:border-[#64FFDA]/40'
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${isSyncing ? 'animate-spin text-[#64FFDA]' : ''}`}
              />
              <span className="hidden sm:inline">Pending Sync:</span>
              <span>{syncQueue.length}</span>
            </button>

            {/* Compact Desktop Install Trigger */}
            <div className="hidden sm:block md:hidden">
              <PWAInstallButton compact />
            </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 sm:px-6 md:py-6 md:pb-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              records={records}
              isInitialLoading={isInitialLoading}
              onRegisterNew={handleOpenRegister}
              onEditRecord={handleEditRecord}
            />
          )}

          {activeTab === 'register' && (
            <TireFormView
              records={records}
              editingRecord={editingRecord}
              prefill={formPrefill}
              onSave={saveTire}
              onCancelEdit={handleCancelEdit}
              onSavedNavigate={() => setActiveTab('records')}
            />
          )}

          {activeTab === 'records' && (
            <RecordsView
              records={records}
              isInitialLoading={isInitialLoading}
              onEditRecord={handleEditRecord}
              onDeleteRecord={deleteTire}
              onRegisterNew={() => handleOpenRegister()}
            />
          )}

          {activeTab === 'sync' && (
            <SyncSetupView
              apiUrl={apiUrl}
              isOnline={isOnline}
              isSyncing={isSyncing}
              syncError={syncError}
              lastSyncedAt={lastSyncedAt}
              recordCount={records.length}
              syncQueue={syncQueue}
              onSyncNow={(override) => syncWithSheet(override, false)}
              onUpdateApiUrl={updateApiUrl}
              onResetApiUrl={resetApiUrl}
              onDiscardQueueItem={discardQueueItem}
              onClearAllQueued={clearAllQueued}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1E3A5F] bg-[#0B1D36]/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center pb-safe">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'register') {
                    setEditingRecord(null);
                    setFormPrefill(null);
                  }
                  setActiveTab(item.id);
                }}
                className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer ${
                  isActive ? 'text-[#64FFDA]' : 'text-[#8892B0] hover:text-[#CCD6F6]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.id === 'sync' && syncQueue.length > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F59E0B] px-1 font-mono text-[10px] font-bold text-[#0A192F] tabular-nums">
                      {syncQueue.length}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-[#23436E] bg-[#112240] px-4 py-3 text-xs font-medium text-[#E6F1FF] shadow-2xl md:bottom-6"
        >
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              toast.type === 'success'
                ? 'bg-[#64FFDA]'
                : toast.type === 'warning'
                  ? 'bg-[#F59E0B]'
                  : toast.type === 'error'
                    ? 'bg-red-500'
                    : 'bg-sky-400'
            }`}
          />
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#8892B0] hover:bg-[#1D3458] hover:text-[#E6F1FF]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
