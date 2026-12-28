import React from 'react';
import { Save, Check, Loader2, HardDrive } from 'lucide-react';

interface HeaderProps {
  onGoHome: () => void;
  activeProjectName?: string;
  onSaveAll: () => void;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  savedImagesCount: number;
  onOpenDataManager: () => void;
}

function formatSavedTime(iso: string | null): string {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const Header: React.FC<HeaderProps> = ({
  onGoHome,
  activeProjectName,
  onSaveAll,
  isSaving,
  hasUnsavedChanges,
  lastSavedAt,
  savedImagesCount,
  onOpenDataManager,
}) => {
  const savedTimeLabel = formatSavedTime(lastSavedAt);

  return (
    <header className="bg-white/92 backdrop-blur-md border-b border-blue-100/90 sticky top-0 z-40">
      <div className="h-[3px] w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500" />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 sm:gap-5">
        {/* Left: Brand Wordmark + Active Project Context */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-heading font-bold flex items-center justify-center tracking-tight shadow-sm shadow-blue-600/25 group-hover:from-blue-700 group-hover:to-indigo-700 transition-all">
              CA
            </span>
            <span className="text-[15px] font-heading font-semibold tracking-tight text-slate-900 group-hover:text-blue-700 transition-colors">
              Commissioning
            </span>
          </button>

          {activeProjectName && (
            <div className="hidden md:flex items-center gap-2 min-w-0 text-xs text-slate-400">
              <span aria-hidden="true">/</span>
              <span className="font-medium text-blue-700 truncate max-w-[260px] lg:max-w-[380px]">
                {activeProjectName}
              </span>
            </div>
          )}
        </div>

        {/* Right: Explicit Save Command & Backup/Sync Trigger */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-[11px] text-slate-500 mr-1 whitespace-nowrap tabular-nums">
            {hasUnsavedChanges ? (
              <span className="text-amber-700 font-medium">มีข้อมูลใหม่รอการบันทึก</span>
            ) : savedTimeLabel ? (
              <span>
                บันทึกล่าสุด {savedTimeLabel}
                {savedImagesCount > 0 ? ` · ${savedImagesCount} รูป` : ''}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onSaveAll}
            disabled={isSaving}
            title="บันทึกข้อมูลและรูปภาพทั้งหมดลงฐานข้อมูลเครื่อง (Ctrl+S)"
            className={`px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer disabled:opacity-60 ${
              hasUnsavedChanges
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm shadow-blue-600/25'
                : 'bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200/90'
            }`}
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : hasUnsavedChanges ? (
              <Save className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Check className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</span>
            {hasUnsavedChanges && !isSaving && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDataManager}
            title="สำรองข้อมูล กู้คืนไฟล์ และซิงค์ Firebase Cloud"
            className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50/80 border border-slate-200/90 hover:border-blue-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">สำรอง / ซิงค์</span>
          </button>
        </div>
      </div>
    </header>
  );
};
