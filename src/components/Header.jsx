import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  BookOpen,
  GitCompareArrows,
  PenLine,
  Bookmark,
  Timer,
  Menu,
  X,
  Lock,
  AlertCircle,
  RotateCcw,
  Download,
  Upload,
  Share,
  PlusSquare,
  ChevronDown,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';
import { SeonghyeonAvatar } from './SeonghyeonChatbox';

export const PARTS = [
  {
    key: 'part1',
    shortTitle: 'Part 1',
    label: 'Part 1: Thông báo',
    subtitle: 'Đọc thông báo ngắn & chọn True / False',
    icon: FileText,
  },
  {
    key: 'part2',
    shortTitle: 'Part 2',
    label: 'Part 2: Đọc hiểu',
    subtitle: 'Bài đọc học thuật (T/F & 6 câu A/B/C/D)',
    icon: BookOpen,
  },
  {
    key: 'part3',
    shortTitle: 'Part 3',
    label: 'Part 3: Nối câu',
    subtitle: 'Ghép 4 vế mở đầu với 6 lựa chọn A–F',
    icon: GitCompareArrows,
  },
  {
    key: 'part4',
    shortTitle: 'Part 4',
    label: 'Part 4: Điền từ',
    subtitle: 'Điền 1 từ (ONE word) vào mỗi chỗ trống',
    icon: PenLine,
  },
  {
    key: 'saved',
    shortTitle: 'Đã lưu',
    label: '🔖 Đã lưu',
    subtitle: 'Quản lý các bài tập đã lưu & sao lưu tiến độ học',
    icon: Bookmark,
  },
  {
    key: 'mock',
    shortTitle: 'Thi thử',
    label: '🎯 Tự luyện (Thi thử 55p)',
    subtitle: 'Đề tổng hợp 25 câu • 55 phút • Thang 150 điểm',
    icon: Timer,
  },
];

export function formatTimeMMSS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function Header({
  activePart,
  onSelectPart,
  counts,
  completedMap,
  savedCount = 0,
  mockStatus,
  mockSecondsLeft,
  canResetCurrentPart = false,
  onResetCurrentPart,
  onExportDatabase,
  onImportDatabaseFile,
  chatOpen = false,
  onToggleChat,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator?.standalone === true
    );
  });
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosInstallGuide, setShowIosInstallGuide] = useState(false);
  const importInputRef = useRef(null);

  const isLowTime = mockStatus === 'running' && mockSecondsLeft < 300;
  const isExamLocked = activePart === 'mock' && mockStatus === 'running';
  const activeTheme = PART_THEMES[activePart] || PART_THEMES.part1;
  const activeMeta = PARTS.find((p) => p.key === activePart) || PARTS[0];

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const checkStandalone = () => {
      const standalone = Boolean(
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
          window.navigator?.standalone === true
      );
      setIsStandalone(standalone);
      if (standalone) {
        setShowIosInstallGuide(false);
      }
    };

    checkStandalone();

    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', checkStandalone);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowIosInstallGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mq?.removeEventListener?.('change', checkStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (isExamLocked) {
      if (drawerOpen) setDrawerOpen(false);
      if (showIosInstallGuide) setShowIosInstallGuide(false);
    }
  }, [isExamLocked, drawerOpen, showIosInstallGuide]);

  useEffect(() => {
    if (!drawerOpen && !showIosInstallGuide) {
      setConfirmReset(false);
      return undefined;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setShowIosInstallGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, showIosInstallGuide]);

  const handleInstallAppClick = async () => {
    setDrawerOpen(false);
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsStandalone(true);
        }
      } catch {
        // Fallback to guide if prompt cannot be shown
      } finally {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowIosInstallGuide(true);
  };

  const activeDone = completedMap[activePart]?.length || 0;
  const activeTotal = counts[activePart] || 0;

  let statusPillLabel = `${activeMeta.shortTitle} • ${activeDone}/${activeTotal}`;
  if (activePart === 'saved') {
    statusPillLabel = `Đã lưu • ${savedCount}`;
  } else if (activePart === 'mock') {
    statusPillLabel = 'Thi thử • 55p';
  }

  const handleImportChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onImportDatabaseFile?.(file);
    setDrawerOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 safe-area-top border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between gap-2 px-2.5 sm:px-4">
          {/* Left: Hamburger Menu (hidden/locked during active exam) + Compact Brand */}
          <div className="flex min-w-0 items-center gap-2">
            {!isExamLocked ? (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Mở menu điều hướng"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-[0.97] cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            ) : (
              <span
                title="Menu đã khóa trong giờ thi thử"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600"
              >
                <Lock className="h-3.5 w-3.5" />
              </span>
            )}

            <div className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0 whitespace-nowrap text-sm font-bold tracking-tight text-slate-900">
                V-SAT English
              </span>
              <span className="truncate text-[10px] font-medium italic text-rose-500/90 sm:text-[11px]">
                - JiKhoa With Love -
              </span>
              <button
                type="button"
                disabled={isExamLocked}
                onClick={() => !isExamLocked && onToggleChat?.()}
                aria-label="Mở hoặc đóng chat cùng anh Seonghyeon"
                aria-pressed={chatOpen && !isExamLocked}
                title={
                  isExamLocked
                    ? 'Trợ giảng đã khóa trong giờ thi thử'
                    : chatOpen
                      ? 'Đóng chatbox anh Seonghyeon'
                      : 'Hỏi anh Seonghyeon'
                }
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border p-[1px] transition ${
                  isExamLocked
                    ? 'border-slate-200 bg-slate-100 opacity-40 grayscale cursor-not-allowed'
                    : chatOpen
                      ? 'border-indigo-500 bg-white ring-2 ring-indigo-300 cursor-pointer'
                      : 'border-indigo-200/90 bg-white hover:border-indigo-400 hover:ring-2 hover:ring-indigo-100 cursor-pointer'
                }`}
              >
                <SeonghyeonAvatar sizeClass="h-full w-full" textClass="text-[10px]" />
                {!isExamLocked && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500"
                  />
                )}
              </button>
            </div>
          </div>

          {/* Right: Live Timer (if mock running) OR Compact Location Pill */}
          <div className="flex shrink-0 items-center gap-1.5">
            {mockStatus === 'running' ? (
              <button
                type="button"
                onClick={() => onSelectPart('mock')}
                title="Đồng hồ đếm ngược bài thi thử"
                className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-bold transition ${
                  isExamLocked ? 'cursor-default' : 'cursor-pointer'
                } ${
                  isLowTime
                    ? 'border-red-500 bg-red-600 text-white animate-pulse'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                {isLowTime ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : (
                  <Timer className="h-3.5 w-3.5" />
                )}
                <span>{formatTimeMMSS(mockSecondsLeft)}</span>
              </button>
            ) : (
              <span
                className={`inline-flex h-7 items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold ${activeTheme.pillBadge}`}
              >
                {statusPillLabel}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Slide-over Navigation Drawer */}
      {drawerOpen && !isExamLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng V-SAT English"
          className="fixed inset-0 z-50 flex"
        >
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-full w-[285px] max-w-[84vw] flex-col safe-area-top safe-area-bottom border-r border-slate-200 bg-white shadow-2xl">
            <div className="flex h-12 items-center justify-between border-b border-slate-100 px-3.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold text-slate-900">V-SAT English</span>
                <span className="text-[10px] italic text-rose-500">Menu</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Danh sách phần thi" className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
              {PARTS.map((part) => {
                const Icon = part.icon;
                const theme = PART_THEMES[part.key] || PART_THEMES.part1;
                const isActive = activePart === part.key;
                const isMock = part.key === 'mock';
                const isSaved = part.key === 'saved';
                const doneCount = completedMap[part.key]?.length || 0;
                const totalCount = counts[part.key] || 0;

                const badgeText = isMock
                  ? mockStatus === 'running'
                    ? formatTimeMMSS(mockSecondsLeft)
                    : '55p'
                  : isSaved
                    ? `${savedCount}`
                    : `${doneCount}/${totalCount}`;

                return (
                  <button
                    key={part.key}
                    type="button"
                    onClick={() => {
                      onSelectPart(part.key);
                      setDrawerOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                      isActive ? theme.navActive : theme.navIdle
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          isActive ? theme.navIconActive : theme.navIconIdle
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-[13px] font-semibold">{part.label}</span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        isActive ? theme.navBadgeActive : theme.navBadgeIdle
                      }`}
                    >
                      {badgeText}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-1.5 border-t border-slate-100 bg-slate-50/70 p-2.5">
              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallAppClick}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/85 px-2.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 cursor-pointer"
                >
                  <span>📲 Cài thành App</span>
                </button>
              )}

              {confirmReset ? (
                <div className="flex items-center justify-between gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2">
                  <span className="text-[11px] font-semibold text-rose-800">
                    Xóa tiến độ {activeMeta.shortTitle}?
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetCurrentPart?.();
                        setDrawerOpen(false);
                      }}
                      className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      Xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-md bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canResetCurrentPart}
                  onClick={() => setConfirmReset(true)}
                  className="flex h-8 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                  <span>Reset lịch sử phần này</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onExportDatabase?.();
                    setDrawerOpen(false);
                  }}
                  className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50/80 px-2 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Sao lưu (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Khôi phục</span>
                </button>
              </div>

              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportChange}
                className="hidden"
              />
            </div>
          </aside>
        </div>
      )}

      {/* Minimalist 2-step iOS Safari Install Guide Popup */}
      {showIosInstallGuide && !isStandalone && !isExamLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn cài ứng dụng ra màn hình chính"
          className="fixed inset-0 z-50 flex items-end justify-center px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:items-center sm:pb-4"
        >
          <div
            onClick={() => setShowIosInstallGuide(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/apple-touch-icon.png"
                  alt="V-SAT Eng"
                  className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 object-cover"
                />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Cài V-SAT Eng thành App</h2>
                  <p className="text-[11px] text-slate-500">
                    Mở tràn viền, không thanh địa chỉ Safari ✨
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosInstallGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700">
              <div className="flex items-start gap-2.5 rounded-xl border border-sky-100 bg-sky-50/60 p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-[11px] font-bold text-white">
                  1
                </span>
                <p>
                  <strong>Bước 1:</strong> Bấm vào biểu tượng{' '}
                  <span className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 font-semibold text-sky-700 ring-1 ring-sky-200">
                    <Share className="h-3 w-3" /> Chia sẻ
                  </span>{' '}
                  (ô vuông có mũi tên chỉ lên) ở thanh công cụ phía dưới Safari.
                </p>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  2
                </span>
                <p>
                  <strong>Bước 2:</strong> Vuốt xuống chọn{' '}
                  <span className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 font-semibold text-indigo-700 ring-1 ring-indigo-200">
                    <PlusSquare className="h-3 w-3" /> Thêm vào MH chính
                  </span>{' '}
                  (Add to Home Screen) rồi bấm <strong>Thêm</strong>.
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Nút Chia sẻ nằm ngay cạnh dưới Safari
              </span>
              <button
                type="button"
                onClick={() => setShowIosInstallGuide(false)}
                className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>

            {/* Subtle bouncing pointer pointing down toward Safari Share bar on mobile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 sm:hidden"
            >
              <div className="flex h-6 w-6 animate-bounce items-center justify-center rounded-full border border-sky-200 bg-white text-sky-600 shadow-md">
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
