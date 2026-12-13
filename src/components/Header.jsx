import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  BookMarked,
  BookOpen,
  GitCompareArrows,
  PenLine,
  Bookmark,
  Timer,
  Lock,
  AlertCircle,
  ChevronDown,
  ListChecks,
  Check,
  BarChart3,
  Download,
  CheckCircle2,
  LayoutGrid,
  Flame,
  Settings,
  Library,
  Home,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { getSubjectMockDurationMinutes } from '../config/subjects';
import { PART_THEMES } from '../utils/theme';
import { getDailyTaskProgress } from '../utils/dailyTask';
import { playBackSound, playMagicPingSound } from '../utils/sound';
import AssistantAvatar from './AssistantAvatar';
import UserAvatar from './UserAvatar';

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
    label: 'Đã lưu',
    subtitle: 'Quản lý và ôn tập lại các bài tập đã đánh dấu',
    icon: Bookmark,
  },
  {
    key: 'wrong',
    shortTitle: 'Câu sai',
    label: 'Luyện lại câu sai',
    subtitle: 'Ôn lại các bài từng làm sai đến khi đúng 100%',
    icon: Flame,
  },
  {
    key: 'daily',
    shortTitle: 'Daily Task',
    label: 'Daily Task',
    subtitle: 'Ghim 10 từ vựng hoặc 5 cụm động từ ngẫu nhiên mỗi ngày',
    icon: ListChecks,
  },
  {
    key: 'stats',
    shortTitle: 'Thông Số',
    label: 'Thông Số',
    subtitle: 'Theo dõi thời gian học, từ vựng & điểm tự luyện',
    icon: BarChart3,
  },
  {
    key: 'mock',
    shortTitle: 'Tự luyện',
    label: 'Tự luyện',
    subtitle: 'Tự luyện đề tổng hợp chuẩn V-SAT • Thang 150 điểm',
    icon: Timer,
  },
];

const SOLO_PART_KEYS = ['part1', 'part2', 'part3', 'part4'];

export function formatTimeMMSS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function Header({
  activeSubject = null,
  isHubView = false,
  isSubjectHubView = false,
  isPracticeMode = false,
  onOpenHub,
  onOpenSubjectHub,
  onGoBack,
  partsList = null,
  activePart,
  onSelectPart,
  mockStatus,
  mockSecondsLeft,
  chatOpen = false,
  onToggleChat,
  dailyTask = null,
  isDailyCompleting = false,
  dailyPopoverOpen = false,
  onToggleDailyPopover,
  onCloseDailyPopover,
  onToggleDailyItem,
  assistantEnabled = true,
  displayName = 'Bạn',
  avatarId = 'cat',
  isVsatInfoOpen = false,
  isHistoryOpen = false,
  hubSettingsView = null,
  onOpenHubSettings,
  onOpenAccountView,
  isStandalone = false,
  onInstallApp,
  versionLabel = 'V1.00',
  onOpenUpdateNotice = null,
}) {
  const [partDropdownOpen, setPartDropdownOpen] = useState(false);
  const desktopDailyRef = useRef(null);
  const mobileDailyRef = useRef(null);
  const partDropdownRef = useRef(null);

  const hasDailyTask = activeSubject?.hasDailyTask !== false;
  const navParts = (partsList || PARTS).filter((part) => hasDailyTask || part.key !== 'daily');
  const soloParts = SOLO_PART_KEYS.map(
    (key) => navParts.find((p) => p.key === key) || PARTS.find((p) => p.key === key)
  ).filter(Boolean);

  const isLowTime = mockStatus === 'running' && mockSecondsLeft < 300;
  const isExamLocked =
    !isHubView && !isSubjectHubView && activePart === 'mock' && mockStatus === 'running';
  const dailyProgress = getDailyTaskProgress(dailyTask);
  const mockMinutes = getSubjectMockDurationMinutes(activeSubject);

  // Close Part dropdown on navigation changes
  useEffect(() => {
    setPartDropdownOpen(false);
  }, [isHubView, isSubjectHubView, activePart, activeSubject?.id]);

  useEffect(() => {
    if (isExamLocked) {
      if (partDropdownOpen) setPartDropdownOpen(false);
      if (dailyPopoverOpen) onCloseDailyPopover?.();
    }
  }, [isExamLocked, partDropdownOpen, dailyPopoverOpen, onCloseDailyPopover]);

  const showAssistantButton =
    assistantEnabled && !isHubView && (isSubjectHubView || activePart !== 'settings');

  // Daily Task outside click + Escape
  useEffect(() => {
    if (!dailyPopoverOpen) return undefined;

    const handlePointerDown = (e) => {
      const inDesktop = desktopDailyRef.current?.contains(e.target);
      const inMobile = mobileDailyRef.current?.contains(e.target);
      if (!inDesktop && !inMobile) {
        onCloseDailyPopover?.();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseDailyPopover?.();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dailyPopoverOpen, onCloseDailyPopover]);

  // Desktop Part dropdown outside click + Escape
  useEffect(() => {
    if (!partDropdownOpen) return undefined;

    const handlePointerDown = (e) => {
      if (partDropdownRef.current && !partDropdownRef.current.contains(e.target)) {
        setPartDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPartDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [partDropdownOpen]);

  const renderAssistantBtn = () => {
    if (!showAssistantButton) return null;
    return (
      <button
        type="button"
        data-sound="none"
        disabled={isExamLocked}
        onClick={() => {
          if (isExamLocked) return;
          if (chatOpen) {
            playBackSound();
          } else {
            playMagicPingSound();
          }
          onToggleChat?.();
        }}
        aria-label="Mở hoặc đóng Trợ lý ảo"
        aria-pressed={chatOpen && !isExamLocked}
        title={
          isExamLocked
            ? 'Trợ lý ảo tạm khóa trong giờ tự luyện'
            : chatOpen
              ? 'Đóng Trợ lý ảo'
              : 'Hỏi Trợ lý ảo'
        }
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border p-[1px] transition-all duration-150 ${
          isExamLocked
            ? 'border-slate-200 bg-slate-100 opacity-40 grayscale cursor-not-allowed dark:border-slate-700 dark:bg-slate-800'
            : chatOpen
              ? 'border-blue-600 bg-white ring-2 ring-blue-200 scale-105 active:scale-95 cursor-pointer dark:bg-slate-800 dark:ring-blue-900'
              : 'border-blue-200 bg-white hover:border-blue-500 hover:scale-105 active:scale-95 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-500'
        }`}
      >
        <AssistantAvatar sizeClass="h-full w-full" iconClass="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        {!isExamLocked && (
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
          />
        )}
      </button>
    );
  };

  const renderDailyPopoverBtn = (containerRef) => {
    if (isHubView || !hasDailyTask) return null;
    return (
      <div ref={containerRef} className="relative shrink-0">
        <button
          type="button"
          data-sound="magic"
          disabled={isExamLocked}
          onClick={() => !isExamLocked && onToggleDailyPopover?.()}
          aria-label="Mở hoặc đóng danh sách Daily Task"
          aria-expanded={dailyPopoverOpen && !isExamLocked}
          title={
            isExamLocked ? 'Daily Task tạm khóa trong giờ tự luyện' : 'Daily Task hôm nay'
          }
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
            isExamLocked
              ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-45 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800'
              : dailyTask
                ? `border-amber-600 bg-amber-600 text-white shadow-xs hover:bg-amber-700 active:scale-[0.96] cursor-pointer ${
                    dailyPopoverOpen ? 'ring-2 ring-amber-200 dark:ring-amber-900' : ''
                  }`
                : `border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 active:scale-[0.96] cursor-pointer dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 ${
                    dailyPopoverOpen ? 'ring-2 ring-amber-200 dark:ring-amber-900' : ''
                  }`
          }`}
        >
          <ListChecks className="h-4 w-4 stroke-[2.3] sm:h-[18px] sm:w-[18px]" />
          {!isExamLocked && dailyTask && dailyTask.items?.length > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1.5 -top-1.5 rounded-full border border-white bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white shadow-xs dark:border-slate-900"
            >
              {dailyProgress.checkedCount}/{dailyProgress.totalCount}
            </span>
          )}
        </button>

        {dailyPopoverOpen && !isExamLocked && (
          <div
            role="dialog"
            aria-label="Mini Checklist Daily Task"
            className="animate-modal-pop-in fixed left-2.5 right-2.5 top-[calc(3.75rem+env(safe-area-inset-top))] z-40 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
          >
            {!dailyTask || !dailyTask.items?.length ? (
              <div className="py-2 text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
                  <ListChecks className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Hiện chưa có nhiệm vụ hằng ngày cho môn này
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onCloseDailyPopover?.();
                    onSelectPart('daily');
                  }}
                  className="mt-3 inline-flex h-9 items-center justify-center rounded-xl bg-amber-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-amber-700 active:scale-[0.98] cursor-pointer"
                >
                  Mở Daily Task
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
                      <ListChecks className="h-4 w-4" strokeWidth={2.2} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                        Daily Task • {dailyTask.title}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {dailyProgress.checkedCount}/{dailyProgress.totalCount} mục hoàn thành
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                    {dailyProgress.percent}%
                  </span>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="daily-progress-flow h-full rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${dailyProgress.percent}%` }}
                  />
                </div>

                {isDailyCompleting && (
                  <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
                    <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
                  </div>
                )}

                <div className="custom-scrollbar mt-2.5 max-h-[60vh] space-y-2 overflow-y-auto pr-0.5">
                  {dailyTask.items.map((item) => {
                    const isChecked = dailyTask.checkedIds.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={`flex items-start gap-2.5 rounded-xl border px-2.5 py-2 transition cursor-pointer ${
                          isChecked
                            ? 'border-slate-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/40'
                            : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-amber-700'
                        } ${isDailyCompleting ? 'pointer-events-none opacity-80' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isDailyCompleting}
                          onChange={() => onToggleDailyItem?.(item.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            isChecked
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900'
                          }`}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>

                        <div
                          className={`min-w-0 flex-1 space-y-0.5 transition ${
                            isChecked ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs leading-snug">
                            <strong className="font-bold">{item.term}</strong>
                            {(item.badge || item.pos) && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  isChecked
                                    ? 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {item.badge || item.pos}
                              </span>
                            )}
                            {(item.phonetic || item.ipa) && (
                              <span
                                className={`font-mono text-[11px] ${
                                  isChecked ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {item.phonetic || item.ipa}
                              </span>
                            )}
                          </div>

                          <p
                            className={`text-xs font-semibold leading-snug ${
                              isChecked ? 'text-slate-400' : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {item.meaning}
                          </p>

                          {item.usage && (
                            <p
                              className={`text-[11px] font-medium leading-relaxed ${
                                isChecked ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.usage}
                            </p>
                          )}

                          {item.example && (
                            <p
                              className={`text-[11px] italic leading-relaxed ${
                                isChecked ? 'text-slate-400' : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              VD: {item.example}
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderDesktopSubjectNavbar = () => {
    const isInfoActive = isSubjectHubView;
    const isPartActive = !isSubjectHubView && SOLO_PART_KEYS.includes(activePart);
    const isExamBankActive = !isSubjectHubView && activePart === 'exam-bank';
    const hasEvidenceBank =
      activeSubject?.id === 'literature' && Boolean(activeSubject?.hasEvidenceBank);
    const isEvidenceActive = !isSubjectHubView && activePart === 'evidence';
    const isMockActive = !isSubjectHubView && activePart === 'mock';
    const isSettingsActive = !isSubjectHubView && activePart === 'settings';

    return (
      <div className="hidden h-14 w-full items-center justify-between gap-3 px-4 sm:h-16 md:flex lg:px-6 xl:px-8">
        {/* Left: Home + Quay lại (khi ở màn hình con) + Subject Badge */}
        <div className="flex min-w-0 items-center gap-2 shrink-0">
          <button
            type="button"
            data-sound="nav"
            disabled={isExamLocked}
            onClick={() => !isExamLocked && onOpenHub?.()}
            title={isExamLocked ? 'Tạm khóa trong giờ tự luyện' : 'Về màn hình Chọn môn'}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all ${
              isExamLocked
                ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800'
                : 'border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Home className="h-4 w-4 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
            <span>Home</span>
          </button>

          {!isSubjectHubView && (
            <>
              {isExamLocked && (
                <span
                  title="Đang khóa trong giờ tự luyện"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-400"
                >
                  <Lock className="h-3.5 w-3.5" />
                </span>
              )}
              <button
                type="button"
                data-sound="back"
                onClick={() => onGoBack?.()}
                title="Quay lại màn hình trước"
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 ${
                  isExamLocked
                    ? 'text-slate-600 hover:text-rose-600 dark:text-slate-300'
                    : 'text-slate-700 hover:border-slate-300 dark:text-slate-200'
                }`}
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                <span>Quay lại</span>
              </button>
            </>
          )}

          {isSubjectHubView && (
            <button
              type="button"
              data-sound="nav"
              disabled={isExamLocked}
              onClick={() => !isExamLocked && onOpenSubjectHub?.()}
              title={
                isExamLocked
                  ? 'Đang khóa trong giờ thi'
                  : `Về Khu vực Thông tin • ${activeSubject?.name || ''}`
              }
              className={`min-w-0 truncate rounded-xl px-2 py-1 text-sm font-bold tracking-tight text-slate-900 transition-colors dark:text-slate-100 lg:text-base ${
                isExamLocked
                  ? 'cursor-default'
                  : `${activeSubject?.accent?.brandHover || 'hover:text-blue-600'} cursor-pointer`
              }`}
            >
              {activeSubject?.brandTitle || activeSubject?.name || 'V-SAT'}
            </button>
          )}
        </div>

        {/* Center: Chỉ hiển thị ở màn hình chính Khu vực Thông tin (Dashboard) */}
        {isSubjectHubView && (
          <nav aria-label="Điều hướng môn học" className="flex items-center gap-1.5 lg:gap-2">
            <button
              type="button"
              data-sound="nav"
              onClick={() => onOpenSubjectHub?.()}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                isInfoActive
                  ? 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                  : 'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span>Thông tin</span>
            </button>

            {/* Luyện Part Dropdown */}
            <div ref={partDropdownRef} className="relative">
              <button
                type="button"
                data-sound="nav"
                onClick={() => setPartDropdownOpen((prev) => !prev)}
                aria-expanded={partDropdownOpen}
                aria-haspopup="menu"
                className={`inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                  isPartActive || partDropdownOpen
                    ? 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                    : 'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>Luyện Part</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    partDropdownOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2.2}
                />
              </button>

              {partDropdownOpen && (
                <div
                  role="menu"
                  aria-label="Danh sách Part"
                  className="animate-modal-pop-in absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="space-y-1">
                    {soloParts.map((part) => {
                      const Icon = part.icon || FileText;
                      const theme = PART_THEMES[part.key] || PART_THEMES.part1;
                      const selected = !isSubjectHubView && activePart === part.key;
                      return (
                        <button
                          key={part.key}
                          type="button"
                          role="menuitem"
                          data-sound="nav"
                          onClick={() => {
                            setPartDropdownOpen(false);
                            onSelectPart?.(part.key);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.navIconIdle}`}
                          >
                            <Icon className="h-4 w-4" strokeWidth={2.2} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                              {part.label}
                            </div>
                            {part.subtitle && (
                              <div className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                {part.subtitle}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              data-sound="nav"
              onClick={() => onSelectPart?.('exam-bank')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                isExamBankActive
                  ? 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                  : 'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Library className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span>Kho đề</span>
            </button>

            {hasEvidenceBank && (
              <button
                type="button"
                data-sound="nav"
                onClick={() => onSelectPart?.('evidence')}
                title="Tổng hợp dẫn chứng"
                aria-label="Tổng hợp dẫn chứng"
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                  isEvidenceActive
                    ? 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                    : 'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-blue-200 hover:bg-blue-50/60 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <BookMarked className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                <span className="lg:hidden">Dẫn chứng</span>
                <span className="hidden lg:inline">Tổng hợp dẫn chứng</span>
              </button>
            )}

            <button
              type="button"
              data-sound="nav"
              onClick={() => onSelectPart?.('mock')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer ${
                isMockActive ? 'ring-2 ring-blue-200 dark:ring-blue-900' : ''
              }`}
            >
              <Timer className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span>Tự luyện</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums">
                {mockMinutes}p
              </span>
            </button>
          </nav>
        )}

        {/* Right: Timer + Assistant + Daily Task + Settings + Avatar */}
        <div className="flex shrink-0 items-center gap-2">
          {mockStatus === 'running' && (
            <button
              type="button"
              onClick={() => onSelectPart('mock')}
              title="Đồng hồ đếm ngược bài tự luyện"
              className={`inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-xs font-bold transition ${
                isExamLocked ? 'cursor-default' : 'cursor-pointer'
              } ${
                isLowTime
                  ? 'border-rose-600 bg-rose-600 text-white animate-pulse'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {isLowTime ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Timer className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="tabular-nums">{formatTimeMMSS(mockSecondsLeft)}</span>
            </button>
          )}

          {renderAssistantBtn()}
          {renderDailyPopoverBtn(desktopDailyRef)}

          <button
            type="button"
            data-sound="nav"
            disabled={isExamLocked}
            onClick={() => !isExamLocked && onSelectPart?.('settings')}
            aria-label="Cài đặt"
            title={isExamLocked ? 'Tạm khóa trong giờ tự luyện' : 'Cài đặt'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-all ${
              isExamLocked
                ? 'border border-slate-200 bg-slate-100 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800'
                : isSettingsActive
                  ? 'bg-blue-600 text-white shadow-xs active:scale-[0.98] cursor-pointer'
                  : 'border border-slate-200 bg-white text-slate-600 shadow-2xs hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span className="hidden lg:inline">Cài đặt</span>
          </button>

          <button
            type="button"
            data-sound="nav"
            disabled={isExamLocked}
            onClick={() =>
              !isExamLocked && (onOpenAccountView || (() => onSelectPart?.('settings')))()
            }
            title={isExamLocked ? 'Tạm khóa trong giờ tự luyện' : `${displayName} • Tài khoản`}
            aria-label="Tài khoản"
            className={`rounded-full transition-transform ${
              isExamLocked
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:scale-105 active:scale-95 cursor-pointer'
            }`}
          >
            <UserAvatar avatarId={avatarId} size="sm" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 safe-area-top w-full border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div aria-hidden="true" className="h-[2px] w-full bg-blue-600" />

      {/* Desktop Subject Top Navbar (>= 768px when inside a subject) */}
      {!isHubView && renderDesktopSubjectNavbar()}

      {/* Compact Header: Main Hub (all widths) & Mobile Subject (< 768px) */}
      <div
        className={`${
          !isHubView ? 'flex md:hidden' : 'flex'
        } h-14 w-full items-center justify-between gap-2 px-2.5 sm:h-16 sm:gap-3 sm:px-4 lg:px-6 xl:px-8`}
      >
        {/* Left */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5 lg:gap-3">
          {isHubView ? (
            (hubSettingsView || isVsatInfoOpen || isHistoryOpen) && (
              <button
                type="button"
                data-sound="back"
                onClick={() => onOpenHub?.()}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Quay lại</span>
              </button>
            )
          ) : isExamLocked ? (
            <>
              <span
                title="Menu tạm khóa trong giờ tự luyện"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-400"
              >
                <Lock className="h-3.5 w-3.5" />
              </span>
              <button
                type="button"
                data-sound="back"
                onClick={() => onGoBack?.()}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:text-rose-600 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Quay lại</span>
              </button>
            </>
          ) : !isSubjectHubView ? (
            <button
              type="button"
              data-sound="back"
              onClick={() => onGoBack?.()}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Quay lại</span>
            </button>
          ) : null}

          {((isHubView && !hubSettingsView && !isVsatInfoOpen && !isHistoryOpen) || (!isHubView && isSubjectHubView)) && (
            <div className="inline-flex min-w-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isExamLocked) return;
                  if (isHubView) {
                    onOpenHub?.();
                  } else {
                    onOpenSubjectHub?.();
                  }
                }}
                disabled={isExamLocked}
                title={
                  isExamLocked
                    ? 'Đang khóa trong giờ thi'
                    : isHubView
                      ? 'Trang chủ chọn môn'
                      : 'Về Khu vực Thông tin'
                }
                className={`min-w-0 truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg lg:text-xl ${
                  isExamLocked
                    ? 'cursor-default'
                    : `${!isHubView && activeSubject?.accent?.brandHover ? activeSubject.accent.brandHover : 'hover:text-blue-600'} cursor-pointer transition-colors`
                }`}
              >
                {isHubView
                  ? 'V-SAT Practice'
                  : activeSubject?.brandTitle || activeSubject?.name || 'V-SAT'}
              </button>

              {isHubView && (
                <button
                  type="button"
                  data-sound="tick"
                  onClick={() => onOpenUpdateNotice?.()}
                  title={`Phiên bản ${versionLabel} — Xem ghi chú cập nhật`}
                  aria-label={`Phiên bản ${versionLabel} — Xem ghi chú cập nhật`}
                  className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium leading-tight tabular-nums text-slate-600 transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500/50 dark:hover:bg-sky-950/60 dark:hover:text-sky-300 sm:px-2.5 sm:text-xs cursor-pointer"
                >
                  {versionLabel}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isHubView && !hubSettingsView && !isVsatInfoOpen && !isHistoryOpen && !isStandalone && (
            <button
              type="button"
              data-sound="magic"
              onClick={() => onInstallApp?.()}
              title="Cài thành App"
              aria-label="Cài thành App"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-2.5 text-[11px] font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] sm:px-3 sm:text-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.2} />
              <span className="sm:hidden">Cài App</span>
              <span className="hidden sm:inline">Cài thành App</span>
            </button>
          )}

          {isHubView && (
            <button
              type="button"
              data-sound="nav"
              onClick={() => onOpenHubSettings?.('main')}
              aria-label="Cài đặt"
              title="Cài đặt"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-[0.96] cursor-pointer ${
                hubSettingsView
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 shadow-2xs hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <Settings className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
            </button>
          )}

          {renderAssistantBtn()}
          {renderDailyPopoverBtn(mobileDailyRef)}

          {!isHubView && mockStatus === 'running' && (
            <button
              type="button"
              onClick={() => onSelectPart('mock')}
              title="Đồng hồ đếm ngược bài tự luyện"
              className={`inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                isExamLocked ? 'cursor-default' : 'cursor-pointer'
              } ${
                isLowTime
                  ? 'border-rose-600 bg-rose-600 text-white animate-pulse'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {isLowTime ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Timer className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="tabular-nums">{formatTimeMMSS(mockSecondsLeft)}</span>
            </button>
          )}

          {(isHubView || isPracticeMode) && (
            <button
              type="button"
              disabled={isExamLocked}
              onClick={() => !isExamLocked && onOpenHub?.()}
              aria-label="Menu tổng"
              title={isExamLocked ? 'Menu tổng tạm khóa trong giờ tự luyện' : 'Về màn hình Chọn môn'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all ${
                isExamLocked
                  ? 'border border-slate-200 bg-slate-100 text-slate-400 opacity-40 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800'
                  : isHubView && !hubSettingsView && !isVsatInfoOpen && !isHistoryOpen
                    ? 'bg-blue-600 text-white shadow-xs active:scale-[0.96] cursor-pointer'
                    : 'border border-slate-200 bg-white text-blue-600 shadow-2xs hover:bg-slate-50 active:scale-[0.96] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700'
              }`}
            >
              {isHubView ? (
                <LayoutGrid className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
              ) : (
                <Home className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
