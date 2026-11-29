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
  Share,
  PlusSquare,
  ChevronDown,
  ListChecks,
  Check,
  BarChart3,
  Smartphone,
  CheckCircle2,
  LayoutGrid,
  LogOut,
  Flame,
  Settings,
  CalendarClock,
  Crown,
  Library,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';
import { getDailyTaskProgress } from '../utils/dailyTask';
import { playBackSound, playMagicPingSound } from '../utils/sound';
import { SeonghyeonAvatar } from './SeonghyeonChatbox';
import VsatLogo from './VsatLogo';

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
    subtitle: 'Theo dõi thời gian học, từ vựng & điểm thi thử',
    icon: BarChart3,
  },
  {
    key: 'mock',
    shortTitle: 'Thi thử',
    label: 'Tự luyện (Thi thử 60p)',
    subtitle: 'Đề tổng hợp 25 câu • 60 phút • Thang 150 điểm',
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
  activeSubject = null,
  isHubView = false,
  isSubjectHubView = false,
  onOpenHub,
  onOpenSubjectHub,
  partsList = null,
  activePart,
  onSelectPart,
  mockStatus,
  mockSecondsLeft,
  canResetCurrentPart = false,
  onResetCurrentPart,
  chatOpen = false,
  onToggleChat,
  dailyTask = null,
  isDailyCompleting = false,
  dailyPopoverOpen = false,
  onToggleDailyPopover,
  onCloseDailyPopover,
  onToggleDailyItem,
  wrongCount = 0,
  seonghyeonEnabled = true,
  displayName = 'Bạn',
  isVsatInfoOpen = false,
  hubSettingsView = null,
  onOpenVsatInfo,
  onOpenHubSettings,
  isAdmin = false,
  darkMode = false,
  onSetDarkMode,
  soundEnabled = true,
  onToggleSound,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerRendered, setDrawerRendered] = useState(false);
  const drawerCloseTimerRef = useRef(null);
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
  const dailyPopoverContainerRef = useRef(null);

  const hasDailyTask = activeSubject?.hasDailyTask !== false;
  const navParts = (partsList || PARTS).filter((part) => hasDailyTask || part.key !== 'daily');
  const hideSidebar = isHubView || isSubjectHubView;
  const isLowTime = mockStatus === 'running' && mockSecondsLeft < 300;
  const isExamLocked = !hideSidebar && activePart === 'mock' && mockStatus === 'running';
  const activeTheme = PART_THEMES[activePart] || PART_THEMES.part1;
  const activeMeta = navParts.find((p) => p.key === activePart) || navParts[0] || PARTS[0];
  const dailyProgress = getDailyTaskProgress(dailyTask);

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

  const openDrawer = (e) => {
    e?.stopPropagation?.();
    if (isExamLocked) return;
    if (drawerCloseTimerRef.current) {
      window.clearTimeout(drawerCloseTimerRef.current);
      drawerCloseTimerRef.current = null;
    }
    setDrawerRendered(true);
    setDrawerOpen(true);
  };

  const closeDrawer = (e) => {
    e?.stopPropagation?.();
    setDrawerOpen(false);
    if (drawerCloseTimerRef.current) {
      window.clearTimeout(drawerCloseTimerRef.current);
    }
    drawerCloseTimerRef.current = window.setTimeout(() => {
      setDrawerRendered(false);
      drawerCloseTimerRef.current = null;
    }, 210);
  };

  useEffect(() => {
    return () => {
      if (drawerCloseTimerRef.current) {
        window.clearTimeout(drawerCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isExamLocked) {
      if (drawerOpen) setDrawerOpen(false);
      if (drawerRendered) setDrawerRendered(false);
      if (showIosInstallGuide) setShowIosInstallGuide(false);
      if (dailyPopoverOpen) onCloseDailyPopover?.();
    }
  }, [
    isExamLocked,
    drawerOpen,
    drawerRendered,
    showIosInstallGuide,
    dailyPopoverOpen,
    onCloseDailyPopover,
  ]);

  const showSeonghyeonButton =
    seonghyeonEnabled && !isHubView && (isSubjectHubView || activePart !== 'settings');

  useEffect(() => {
    if (!dailyPopoverOpen) return undefined;

    const handlePointerDown = (e) => {
      if (
        dailyPopoverContainerRef.current &&
        !dailyPopoverContainerRef.current.contains(e.target)
      ) {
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

  useEffect(() => {
    if (!drawerOpen && !showIosInstallGuide) {
      setConfirmReset(false);
      return undefined;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
        setShowIosInstallGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, showIosInstallGuide]);

  const handleInstallAppClick = async () => {
    closeDrawer();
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

  const renderNavItems = (closeOnSelect = false, staggerInDrawer = false) =>
    navParts.map((part, idx) => {
      const Icon = part.icon;
      const theme = PART_THEMES[part.key] || PART_THEMES.part1;
      const isActive = activePart === part.key;
      const isMock = part.key === 'mock';
      const isDaily = part.key === 'daily';
      const isWrong = part.key === 'wrong';

      const badgeText = isMock
        ? mockStatus === 'running'
          ? formatTimeMMSS(mockSecondsLeft)
          : '60p'
        : isDaily
          ? `${dailyProgress.percent}%`
          : isWrong && wrongCount > 0
            ? `${wrongCount}`
            : null;

      return (
        <button
          key={part.key}
          type="button"
          onClick={() => {
            onSelectPart(part.key);
            if (closeOnSelect) closeDrawer();
          }}
          style={staggerInDrawer && drawerOpen ? { animationDelay: `${idx * 35}ms` } : undefined}
          className={`group relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-2xl px-3 py-2.5 text-left transition-transform duration-150 ease-out hover:translate-x-1 active:translate-y-[2px] active:border-b-2 cursor-pointer ${
            staggerInDrawer && drawerOpen ? 'animate-drawer-item' : ''
          } ${isActive ? theme.navActive : theme.navIdle}`}
        >
          <span
            aria-hidden="true"
            className={`absolute left-1 top-2 bottom-2 w-1 rounded-full transition-all duration-200 ease-out ${
              isActive
                ? 'scale-y-100 opacity-100 bg-white/90'
                : 'scale-y-0 opacity-0 bg-current group-hover:scale-y-50 group-hover:opacity-35'
            }`}
          />
          <div className="flex min-w-0 items-center gap-2.5 pl-1">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ease-out group-hover:scale-110 ${
                isActive ? theme.navIconActive : theme.navIconIdle
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <span className="truncate text-[13px] font-extrabold">{part.label}</span>
          </div>
          {badgeText !== null && (
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                isActive ? theme.navBadgeActive : theme.navBadgeIdle
              }`}
            >
              {badgeText}
            </span>
          )}
        </button>
      );
    });

  const renderHubMenuItems = (staggerInDrawer = false) => {
    const hubItems = [
      {
        key: 'hub-home',
        label: 'Trang chủ chọn môn',
        subtitle: '8 môn học V-SAT',
        icon: LayoutGrid,
        isActive: isHubView && !isVsatInfoOpen && !hubSettingsView,
        activeCls: 'border-2 border-b-4 border-[#1899D6] bg-[#1CB0F6] text-white',
        idleCls:
          'border-2 border-b-4 border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#1CB0F6] hover:bg-[#EAF7FF]',
        iconActiveCls: 'bg-white/20 text-white',
        iconIdleCls: 'bg-[#DDF4FF] text-[#1899D6]',
        onClick: () => {
          onOpenHub?.();
          closeDrawer();
        },
      },
      {
        key: 'hub-vsat-info',
        label: 'Chi tiết kỳ thi V-SAT',
        subtitle: 'Lộ trình 7 đợt & cụm thi',
        icon: CalendarClock,
        isActive: isHubView && isVsatInfoOpen,
        activeCls: 'border-2 border-b-4 border-[#E58600] bg-[#FF9600] text-white',
        idleCls:
          'border-2 border-b-4 border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#FF9600] hover:bg-[#FFF8EB]',
        iconActiveCls: 'bg-white/20 text-white',
        iconIdleCls: 'bg-[#FFF0CC] text-[#CC7700]',
        onClick: () => {
          onOpenVsatInfo?.();
          closeDrawer();
        },
      },
      {
        key: 'hub-exam-bank',
        label: 'Kho đề V-SAT',
        subtitle: 'Xem đề & xuất PDF A4',
        icon: Library,
        isActive: isHubView && hubSettingsView === 'exam-bank',
        activeCls: 'border-2 border-b-4 border-[#46A302] bg-[#58CC02] text-white',
        idleCls:
          'border-2 border-b-4 border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#58CC02] hover:bg-[#F1FBE8]',
        iconActiveCls: 'bg-white/20 text-white',
        iconIdleCls: 'bg-[#D7FFB8] text-[#46A302]',
        onClick: () => {
          onOpenHubSettings?.('exam-bank');
          closeDrawer();
        },
      },
      {
        key: 'hub-settings',
        label: 'Cài đặt hệ thống',
        subtitle: 'Tài khoản, trợ lý & giao diện',
        icon: Settings,
        isActive: isHubView && (hubSettingsView === 'main' || hubSettingsView === 'account'),
        activeCls: 'border-2 border-b-4 border-[#009688] bg-[#00B8A9] text-white',
        idleCls:
          'border-2 border-b-4 border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#00B8A9] hover:bg-[#E8FAF8]',
        iconActiveCls: 'bg-white/20 text-white',
        iconIdleCls: 'bg-[#D7F7F4] text-[#00897B]',
        onClick: () => {
          onOpenHubSettings?.('main');
          closeDrawer();
        },
      },
      ...(isAdmin
        ? [
            {
              key: 'hub-admin',
              label: 'Admin Panel',
              subtitle: 'Bảo trì & lịch thi thực tế',
              icon: Crown,
              isActive: isHubView && hubSettingsView === 'admin',
              activeCls: 'border-2 border-b-4 border-[#8854D0] bg-[#A55EEA] text-white',
              idleCls:
                'border-2 border-b-4 border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#A55EEA] hover:bg-[#F7F0FF]',
              iconActiveCls: 'bg-white/20 text-white',
              iconIdleCls: 'bg-[#F0DEFF] text-[#7D43C7]',
              onClick: () => {
                onOpenHubSettings?.('admin');
                closeDrawer();
              },
            },
          ]
        : []),
    ];

    return hubItems.map((item, idx) => {
      const Icon = item.icon;
      return (
        <button
          key={item.key}
          type="button"
          data-sound="nav"
          onClick={item.onClick}
          style={staggerInDrawer && drawerOpen ? { animationDelay: `${idx * 35}ms` } : undefined}
          className={`group relative flex w-full items-center gap-2.5 overflow-hidden rounded-2xl px-3 py-2.5 text-left transition-transform duration-150 ease-out hover:translate-x-1 active:translate-y-[2px] active:border-b-2 cursor-pointer ${
            staggerInDrawer && drawerOpen ? 'animate-drawer-item' : ''
          } ${item.isActive ? item.activeCls : item.idleCls}`}
        >
          <span
            aria-hidden="true"
            className={`absolute left-1 top-2 bottom-2 w-1 rounded-full transition-all duration-200 ease-out ${
              item.isActive
                ? 'scale-y-100 opacity-100 bg-white/90'
                : 'scale-y-0 opacity-0 bg-current group-hover:scale-y-50 group-hover:opacity-35'
            }`}
          />
          <span
            className={`ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ease-out group-hover:scale-110 ${
              item.isActive ? item.iconActiveCls : item.iconIdleCls
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-extrabold leading-tight">{item.label}</div>
            <div
              className={`mt-0.5 truncate text-[11px] font-bold leading-tight ${
                item.isActive ? 'text-white/85' : 'text-[#777777] dark:text-slate-400'
              }`}
            >
              {item.subtitle}
            </div>
          </div>
        </button>
      );
    });
  };

  const renderQuickToggles = (staggerIndex = 5) => (
    <div
      style={drawerOpen ? { animationDelay: `${staggerIndex * 35}ms` } : undefined}
      className={`grid grid-cols-2 gap-2 ${drawerOpen ? 'animate-drawer-item' : ''}`}
    >
      <button
        type="button"
        data-sound="none"
        onClick={() => onSetDarkMode?.(!darkMode)}
        aria-pressed={darkMode}
        title={darkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
        className={`flex h-9 items-center justify-center gap-1.5 rounded-xl btn-3d px-2 text-xs font-extrabold active:translate-y-[2px] active:border-b-2 active:duration-75 cursor-pointer ${
          darkMode ? 'btn-3d-purple' : 'btn-3d-white text-[#CC7700]'
        }`}
      >
        {darkMode ? (
          <Moon key="drawer-dark" className="animate-icon-spin-pop h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
        ) : (
          <Sun key="drawer-light" className="animate-icon-spin-pop h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
        )}
        <span className="truncate">{darkMode ? 'Tối' : 'Sáng'}</span>
      </button>

      <button
        type="button"
        data-sound="none"
        onClick={() => onToggleSound?.()}
        aria-pressed={soundEnabled}
        title={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
        className={`flex h-9 items-center justify-center gap-1.5 rounded-xl btn-3d px-2 text-xs font-extrabold active:translate-y-[2px] active:border-b-2 active:duration-75 cursor-pointer ${
          soundEnabled ? 'btn-3d-green' : 'btn-3d-white text-[#777777]'
        }`}
      >
        {soundEnabled ? (
          <Volume2 key="drawer-sound-on" className="animate-icon-bounce-pop h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
        ) : (
          <VolumeX key="drawer-sound-off" className="animate-icon-bounce-pop h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
        )}
        <span className="truncate">{soundEnabled ? 'Âm: Bật' : 'Âm: Tắt'}</span>
      </button>
    </div>
  );

  const renderFooterActions = ({ includeInstallApp = false } = {}) => (
    <>
      {includeInstallApp && !isStandalone && (
        <button
          type="button"
          onClick={handleInstallAppClick}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl btn-3d btn-3d-blue px-3 text-xs cursor-pointer"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 p-1">
            <Smartphone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
          </span>
          <span>Cài thành App</span>
        </button>
      )}

      {confirmReset ? (
        <div className="flex items-center justify-between gap-1.5 rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-2.5 py-2">
          <span className="text-[11px] font-extrabold text-[#EA2B2B]">
            Xóa tiến độ {activeMeta.shortTitle}?
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-sound="lock"
              onClick={() => {
                setConfirmReset(false);
                onResetCurrentPart?.();
                closeDrawer();
              }}
              className="rounded-lg btn-3d btn-3d-coral px-2.5 py-1 text-[11px] cursor-pointer"
            >
              Xóa
            </button>
            <button
              type="button"
              data-sound="back"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg btn-3d btn-3d-white px-2.5 py-1 text-[11px] cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canResetCurrentPart}
            onClick={() => setConfirmReset(true)}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl btn-3d btn-3d-white px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#777777]" />
            <span className="truncate">Reset lịch sử phần này</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectPart('settings');
              closeDrawer();
            }}
            aria-label="Cài đặt"
            title="Cài đặt"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl btn-3d cursor-pointer ${
              activePart === 'settings'
                ? 'btn-3d-blue text-white'
                : 'btn-3d-white text-[#555555] hover:text-[#1899D6]'
            }`}
          >
            <Settings className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      <header
        className={`sticky top-0 z-40 safe-area-top w-full border-b-2 bg-white/85 backdrop-blur-md shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)] ${
          !isHubView && activeSubject?.accent?.headerBorder
            ? activeSubject.accent.headerBorder
            : 'border-b-[#E2E8F0]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`h-[3px] w-full bg-gradient-to-r ${
            !isHubView && activeSubject?.accent?.headerGlow
              ? activeSubject.accent.headerGlow
              : 'from-[#1CB0F6] via-[#10B981] to-[#A55EEA]'
          }`}
        />
        <div className="flex h-14 w-full items-center justify-between gap-2 px-2.5 sm:h-16 sm:gap-3 sm:px-4 lg:px-6 xl:px-8">
          {/* Left: Hamburger Menu + Brand + Seonghyeon Avatar + Quick Subject Switcher */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5 lg:gap-3">
            {!isExamLocked ? (
              <button
                type="button"
                data-sound="nav"
                onClick={openDrawer}
                aria-label="Mở menu điều hướng"
                aria-expanded={drawerOpen}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white sm:h-9 sm:w-9 cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            ) : (
              <span
                title="Menu đã khóa trong giờ thi thử"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B] sm:h-9 sm:w-9"
              >
                <Lock className="h-3.5 w-3.5" />
              </span>
            )}

            <button
              type="button"
              onClick={() => !isExamLocked && onOpenHub?.()}
              disabled={isExamLocked}
              title={isExamLocked ? 'Đang khóa trong giờ thi' : 'Về Menu tổng chọn môn'}
              className={`min-w-0 truncate text-sm font-extrabold tracking-tight text-[#3C3C3C] sm:text-lg lg:text-xl ${
                isExamLocked
                  ? 'cursor-default'
                  : `${!isHubView && activeSubject?.accent?.brandHover ? activeSubject.accent.brandHover : 'hover:text-[#1899D6]'} cursor-pointer transition-colors`
              }`}
            >
              {isHubView || (!isSubjectHubView && activePart === 'settings')
                ? 'V-SAT Practice'
                : activeSubject?.brandTitle || 'V-SAT Practice'}
            </button>

            {showSeonghyeonButton && (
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
                aria-label="Mở hoặc đóng chat cùng anh Seonghyeon"
                aria-pressed={chatOpen && !isExamLocked}
                title={
                  isExamLocked
                    ? 'Trợ giảng đã khóa trong giờ thi thử'
                    : chatOpen
                      ? 'Đóng chatbox anh Seonghyeon'
                      : 'Hỏi anh Seonghyeon'
                }
                className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 p-[1px] transition-transform duration-150 sm:h-9 sm:w-9 ${
                  isExamLocked
                    ? 'border-[#E5E5E5] bg-[#F7F7F7] opacity-40 grayscale cursor-not-allowed'
                    : chatOpen
                      ? 'border-[#1CB0F6] bg-white ring-2 ring-[#84D8FF] scale-105 active:scale-95 cursor-pointer'
                      : 'border-[#84D8FF] bg-white hover:border-[#1CB0F6] hover:scale-110 active:scale-95 cursor-pointer'
                }`}
              >
                <SeonghyeonAvatar sizeClass="h-full w-full" textClass="text-[10px]" />
                {!isExamLocked && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#58CC02]"
                  />
                )}
              </button>
            )}

            <span
              className={`${
                isHubView ? 'hidden sm:inline' : 'hidden lg:inline'
              } shrink-0 whitespace-nowrap text-xs font-semibold italic text-[#FF4B4B] xl:text-sm`}
            >
              - JiKhoa With Love -
            </span>
          </div>

          {/* Right: Daily Task Checklist Button (only when subject has Daily Task) + Live Timer / Location Pill */}
          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            {/* Daily Task Mini Checklist Button & Popover */}
            {!isHubView && hasDailyTask && (
            <div ref={dailyPopoverContainerRef} className="relative shrink-0">
              <button
                type="button"
                data-sound="magic"
                disabled={isExamLocked}
                onClick={() => !isExamLocked && onToggleDailyPopover?.()}
                aria-label="Mở hoặc đóng danh sách Daily Task"
                aria-expanded={dailyPopoverOpen && !isExamLocked}
                title={
                  isExamLocked
                    ? 'Daily Task tạm khóa trong giờ thi thử'
                    : 'Daily Task hôm nay'
                }
                className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-b-4 transition-all sm:h-9 sm:w-9 ${
                  isExamLocked
                    ? 'border-[#E5E5E5] bg-[#F7F7F7] text-[#AFAFAF] opacity-40 cursor-not-allowed'
                    : dailyTask
                      ? `border-[#E58600] bg-[#FF9600] text-white hover:bg-[#F08D00] active:translate-y-[2px] active:border-b-2 cursor-pointer ${
                          dailyPopoverOpen ? 'ring-2 ring-[#FFD89C]' : ''
                        }`
                      : `border-[#FF9600] border-b-[#E58600] bg-[#FFF4E0] text-[#FF9600] hover:bg-[#FFE9C2] active:translate-y-[2px] active:border-b-2 cursor-pointer ${
                          dailyPopoverOpen ? 'ring-2 ring-[#FFD89C]' : ''
                        }`
                }`}
              >
                <ListChecks className="h-4 w-4 stroke-[2.5] sm:h-[18px] sm:w-[18px]" />
                {!isExamLocked && dailyTask && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-1.5 -top-1.5 rounded-full border-2 border-white bg-[#58CC02] px-1 py-0.5 text-[9px] font-black leading-none text-white shadow-sm"
                  >
                    {dailyProgress.checkedCount}/{dailyProgress.totalCount}
                  </span>
                )}
              </button>

              {dailyPopoverOpen && !isExamLocked && (
                <div
                  role="dialog"
                  aria-label="Mini Checklist Daily Task"
                  className="animate-modal-pop-in fixed left-2.5 right-2.5 top-[calc(3.75rem+env(safe-area-inset-top))] z-40 rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white p-3.5 shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                >
                  {!dailyTask ? (
                    <div className="py-2 text-center">
                      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
                        <ListChecks className="h-5 w-5" />
                      </div>
                      <p className="text-xs font-extrabold text-[#777777]">
                        Chưa có Daily Task nào được ghim
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onCloseDailyPopover?.();
                          onSelectPart('daily');
                        }}
                        className="mt-3 inline-flex items-center justify-center rounded-xl btn-3d btn-3d-orange px-3.5 py-1.5 text-xs cursor-pointer"
                      >
                        Chọn Daily Task
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
                            <ListChecks className="h-4 w-4" strokeWidth={2.5} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-black text-[#3C3C3C]">
                              Daily Task • {dailyTask.title}
                            </p>
                            <p className="text-[11px] font-bold text-[#777777]">
                              {dailyProgress.checkedCount}/{dailyProgress.totalCount} mục hoàn thành
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg border border-[#FFC800] bg-[#FFF4E0] px-2 py-0.5 text-[11px] font-black text-[#FF9600]">
                          {dailyProgress.percent}/100%
                        </span>
                      </div>

                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E5E5E5] p-[1px]">
                        <div
                          className="daily-progress-flow h-full rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${dailyProgress.percent}%` }}
                        />
                      </div>

                      {isDailyCompleting && (
                        <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#89E219] bg-[#D7FFB8] px-3 py-1.5 text-xs font-black text-[#46A302]">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#46A302]" strokeWidth={2.5} />
                          <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
                        </div>
                      )}

                      <div className="custom-scrollbar mt-2.5 max-h-[60vh] space-y-2 overflow-y-auto pr-0.5">
                        {dailyTask.items.map((item) => {
                          const isChecked = dailyTask.checkedIds.includes(item.id);
                          return (
                            <label
                              key={item.id}
                              className={`flex items-start gap-2.5 rounded-xl border-2 px-2.5 py-2 transition cursor-pointer ${
                                isChecked
                                  ? 'border-[#F0F0F0] bg-[#FAFAFA]'
                                  : 'border-[#E5E5E5] bg-white hover:border-[#FFCF80] hover:bg-[#FFFDF8]'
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
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition ${
                                  isChecked
                                    ? 'border-[#E58600] bg-[#FF9600] text-white'
                                    : 'border-[#D4D4D4] bg-white text-transparent'
                                }`}
                              >
                                <Check className="h-3 w-3 stroke-[3]" />
                              </span>

                              <div
                                className={`min-w-0 flex-1 space-y-0.5 transition ${
                                  isChecked ? 'line-through text-gray-400' : 'text-[#3C3C3C]'
                                }`}
                              >
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs leading-snug">
                                  <strong className="font-black">{item.term}</strong>
                                  {item.pos && (
                                    <span
                                      className={`rounded px-1 py-0 text-[10px] font-extrabold ${
                                        isChecked
                                          ? 'bg-gray-100 text-gray-400'
                                          : 'bg-[#FFF4E0] text-[#CC7700]'
                                      }`}
                                    >
                                      {item.pos}
                                    </span>
                                  )}
                                  {item.ipa && (
                                    <span
                                      className={`font-mono text-[11px] ${
                                        isChecked ? 'text-gray-400' : 'text-[#777777]'
                                      }`}
                                    >
                                      {item.ipa}
                                    </span>
                                  )}
                                </div>

                                <p
                                  className={`text-xs font-bold leading-snug ${
                                    isChecked ? 'text-gray-400' : 'text-[#3C3C3C]'
                                  }`}
                                >
                                  {item.meaning}
                                </p>

                                {item.usage && (
                                  <p
                                    className={`text-[11px] font-medium leading-relaxed ${
                                      isChecked ? 'text-gray-400' : 'text-[#777777]'
                                    }`}
                                  >
                                    {item.usage}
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
            )}

            {!isHubView && mockStatus === 'running' && (
              <button
                type="button"
                onClick={() => onSelectPart('mock')}
                title="Đồng hồ đếm ngược bài thi thử"
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 px-2.5 text-[11px] font-extrabold transition sm:px-3 sm:text-xs ${
                  isExamLocked ? 'cursor-default' : 'cursor-pointer'
                } ${
                  isLowTime
                    ? 'border-[#EA2B2B] bg-[#FF4B4B] text-white animate-pulse'
                    : 'border-[#FFC800] bg-[#FFF4CC] text-[#B45309] hover:bg-[#FFE999]'
                }`}
              >
                {isLowTime ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Timer className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{formatTimeMMSS(mockSecondsLeft)}</span>
              </button>
            )}

            {!isHubView && (hasDailyTask || mockStatus === 'running') && (
              <span aria-hidden="true" className="hidden h-5 w-px bg-slate-200/80 sm:block" />
            )}

            <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
              {!hideSidebar && (
                <button
                  type="button"
                  data-sound="back"
                  onClick={() => onOpenSubjectHub?.()}
                  aria-label="Về menu mục"
                  title="Về menu mục"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-[#555555] hover:text-[#1899D6] sm:h-9 sm:w-9 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
                </button>
              )}

              <button
                type="button"
                disabled={isExamLocked}
                onClick={() => !isExamLocked && onOpenHub?.()}
                aria-label="Menu tổng"
                title={isExamLocked ? 'Menu tổng tạm khóa trong giờ thi thử' : 'Về Menu tổng'}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl btn-3d sm:h-9 sm:w-9 ${
                  isExamLocked
                    ? 'border-2 border-[#E5E5E5] bg-[#F7F7F7] text-[#AFAFAF] opacity-40 cursor-not-allowed'
                    : isHubView
                      ? 'btn-3d-blue text-white cursor-pointer'
                      : `${activeSubject?.accent?.hubBtnIdle || 'btn-3d-white text-[#1899D6]'} cursor-pointer`
                }`}
              >
                <LayoutGrid className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Slide-over Navigation Drawer (Hub Menu, Mobile, and Desktop) */}
      {drawerRendered && !isExamLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng V-SAT"
          className={`fixed inset-0 z-50 flex ${
            drawerOpen ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (drawerOpen) closeDrawer(e);
            }}
            className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm ${
              drawerOpen
                ? 'pointer-events-auto animate-drawer-backdrop-in'
                : 'pointer-events-none animate-drawer-backdrop-out'
            }`}
          />

          <aside
            className={`relative z-10 flex h-full w-[290px] max-w-[84vw] flex-col safe-area-top safe-area-bottom border-r-2 border-[#E5E5E5] bg-white shadow-2xl ${
              drawerOpen ? 'animate-drawer-panel-in' : 'animate-drawer-panel-out'
            }`}
          >
            <div className="flex h-12 items-center justify-between gap-2 border-b-2 border-[#E5E5E5] px-3.5">
              <div className="flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-sm font-black text-[#3C3C3C]">
                  {isHubView ? 'V-SAT Practice' : activeSubject?.brandTitle || 'V-SAT Practice'}
                </span>
                <span className="shrink-0 text-[11px] font-extrabold text-[#1CB0F6]">
                  {hideSidebar ? 'Menu tổng' : 'Menu'}
                </span>
              </div>
              <button
                type="button"
                data-sound="back"
                onClick={closeDrawer}
                aria-label="Đóng menu"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#E5E5E5] text-[#777777] transition hover:bg-[#F7F7F7] hover:text-[#3C3C3C] active:translate-y-[1px] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Danh sách điều hướng" className="custom-scrollbar flex-1 space-y-2 overflow-y-auto p-3">
              {hideSidebar ? renderHubMenuItems(true) : renderNavItems(true, true)}
            </nav>

            <div className="mt-auto space-y-2 border-t-2 border-[#E5E5E5] bg-[#F7F7F7] p-3">
              {renderQuickToggles(hideSidebar ? (isAdmin ? 5 : 4) : navParts.length)}
              {!hideSidebar && renderFooterActions({ includeInstallApp: true })}
              {hideSidebar && !isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallAppClick}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl btn-3d btn-3d-blue px-3 text-xs cursor-pointer"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 p-1">
                    <Smartphone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
                  </span>
                  <span>Cài thành App</span>
                </button>
              )}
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
            className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />

          <div className="animate-modal-pop-in relative z-10 w-full max-w-sm rounded-2xl border-2 border-[#E5E5E5] bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <VsatLogo variant="icon" size="sm" className="shrink-0" ariaLabel="V-SAT Eng" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Cài V-SAT Eng thành App</h2>
                  <p className="text-[11px] text-slate-500">
                    Mở tràn viền, không thanh địa chỉ Safari
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-sound="back"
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
                data-sound="back"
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
