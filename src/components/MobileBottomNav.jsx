import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  FileText,
  GitCompareArrows,
  Home,
  Layers,
  Library,
  PenLine,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import { getSubjectMockDurationMinutes } from '../config/subjects';
import { PART_THEMES } from '../utils/theme';

const PART_FALLBACK_ICONS = {
  part1: FileText,
  part2: BookOpen,
  part3: GitCompareArrows,
  part4: PenLine,
};

const SOLO_PART_KEYS = ['part1', 'part2', 'part3', 'part4'];

export default function MobileBottomNav({
  visible = false,
  activeSubject = null,
  partsList = [],
  activePart = 'part1',
  isSubjectHubView = false,
  onSelectPart,
  onOpenHub,
}) {
  const [partSheetOpen, setPartSheetOpen] = useState(false);

  useEffect(() => {
    setPartSheetOpen(false);
  }, [visible, activeSubject?.id, activePart, isSubjectHubView]);

  useEffect(() => {
    if (!partSheetOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPartSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [partSheetOpen]);

  if (!visible || typeof document === 'undefined') return null;

  const mockMinutes = getSubjectMockDurationMinutes(activeSubject);
  const soloParts = SOLO_PART_KEYS.map(
    (key, idx) =>
      (partsList || []).find((p) => p.key === key) || {
        key,
        shortTitle: `Phần ${idx + 1}`,
        label: `Phần ${idx + 1}`,
      }
  );

  const isExamBankActive = !isSubjectHubView && activePart === 'exam-bank';
  const isMockActive = !isSubjectHubView && activePart === 'mock';
  const isSettingsActive = !isSubjectHubView && activePart === 'settings';

  return createPortal(
    <>
      {/* Fixed Compact Bottom Navigation Bar (< 768px) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
        <nav
          aria-label="Điều hướng nhanh trên di động"
          className="grid h-16 grid-cols-5 items-end px-1.5 pt-1 pb-1.5"
        >
          {/* 1. Luyện Part */}
          <button
            type="button"
            data-sound="nav"
            onClick={() => setPartSheetOpen((prev) => !prev)}
            aria-expanded={partSheetOpen}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition-all active:scale-[0.96] cursor-pointer ${
              partSheetOpen
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span
              className={`flex h-7 w-10 items-center justify-center rounded-xl transition-colors ${
                partSheetOpen ? 'bg-blue-50 dark:bg-blue-950/70' : ''
              }`}
            >
              <Layers className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-semibold leading-none tracking-tight">
              Luyện Part
            </span>
          </button>

          {/* 2. Kho đề */}
          <button
            type="button"
            data-sound="nav"
            onClick={() => {
              setPartSheetOpen(false);
              onSelectPart?.('exam-bank');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition-all active:scale-[0.96] cursor-pointer ${
              isExamBankActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span
              className={`flex h-7 w-10 items-center justify-center rounded-xl transition-colors ${
                isExamBankActive ? 'bg-blue-50 dark:bg-blue-950/70' : ''
              }`}
            >
              <Library className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-semibold leading-none tracking-tight">
              Kho đề
            </span>
          </button>

          {/* 3. Home (Center — Prominent Circular Floating Button) */}
          <div className="flex flex-col items-center justify-end">
            <button
              type="button"
              data-sound="nav"
              onClick={() => {
                setPartSheetOpen(false);
                onOpenHub?.();
              }}
              aria-label="Về màn hình Chọn môn"
              className={`group flex flex-col items-center justify-end gap-1 rounded-xl py-1 transition-colors cursor-pointer ${
                isSubjectHubView
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-white shadow-[0_6px_16px_-3px_rgba(37,99,235,0.35)] transition-all duration-150 group-hover:bg-blue-700 group-active:scale-95 dark:ring-slate-900 dark:shadow-[0_6px_16px_-3px_rgba(15,23,42,0.65)]">
                <Home className="h-[22px] w-[22px]" strokeWidth={2.3} />
              </span>
              <span className="text-[10px] font-semibold leading-none tracking-tight">
                Home
              </span>
            </button>
          </div>

          {/* 4. Tự luyện + dynamic badge */}
          <button
            type="button"
            data-sound="nav"
            onClick={() => {
              setPartSheetOpen(false);
              onSelectPart?.('mock');
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition-all active:scale-[0.96] cursor-pointer ${
              isMockActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span
              className={`relative flex h-7 w-10 items-center justify-center rounded-xl transition-colors ${
                isMockActive ? 'bg-blue-50 dark:bg-blue-950/70' : ''
              }`}
            >
              <Timer className="h-[18px] w-[18px]" strokeWidth={2.2} />
              <span className="absolute -top-1 -right-2 rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold tabular-nums leading-none text-white">
                {mockMinutes}p
              </span>
            </span>
            <span className="text-[10px] font-semibold leading-none tracking-tight">
              Tự luyện
            </span>
          </button>

          {/* 5. Cài đặt */}
          <button
            type="button"
            data-sound="nav"
            onClick={() => {
              setPartSheetOpen(false);
              onSelectPart?.('settings');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition-all active:scale-[0.96] cursor-pointer ${
              isSettingsActive
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span
              className={`flex h-7 w-10 items-center justify-center rounded-xl transition-colors ${
                isSettingsActive ? 'bg-blue-50 dark:bg-blue-950/70' : ''
              }`}
            >
              <Settings className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-semibold leading-none tracking-tight">
              Cài đặt
            </span>
          </button>
        </nav>
      </div>

      {/* Part Picker Bottom Sheet */}
      {partSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chọn phần luyện tập"
          className="fixed inset-0 z-50 md:hidden"
        >
          <div
            onClick={() => setPartSheetOpen(false)}
            className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />

          <div className="animate-bottom-sheet-in fixed inset-x-0 bottom-0 z-10 rounded-t-2xl border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />

            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Chọn phần luyện tập
                </h2>
                <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeSubject?.brandTitle || activeSubject?.name || 'V-SAT'}
                </p>
              </div>
              <button
                type="button"
                data-sound="back"
                onClick={() => setPartSheetOpen(false)}
                aria-label="Đóng danh sách Part"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-all hover:bg-slate-100 active:scale-[0.96] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {soloParts.map((part) => {
                const Icon = part.icon || PART_FALLBACK_ICONS[part.key] || FileText;
                const theme = PART_THEMES[part.key] || PART_THEMES.part1;
                return (
                  <button
                    key={part.key}
                    type="button"
                    data-sound="nav"
                    onClick={() => {
                      setPartSheetOpen(false);
                      onSelectPart?.(part.key);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-2xs transition-all hover:border-blue-300 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/70 dark:hover:border-blue-700 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.navIconIdle}`}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                      </span>
                      <span className="min-w-0 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {part.label}
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
