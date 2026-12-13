import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookOpen,
  Calculator,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Dna,
  FlaskConical,
  Globe2,
  History,
  Landmark,
  Languages,
  Lock,
  LogOut,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import {
  DEFAULT_VSAT_ROUNDS,
  getUpcomingVsatSchedule,
} from '../utils/vsatSchedule';
import MobileRadialSubjectPicker from './MobileRadialSubjectPicker';
import StreakDiamondBadge from './StreakDiamondBadge';
import UserAvatar from './UserAvatar';

const SUBJECT_ICON_MAP = {
  Languages,
  ScrollText,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Landmark,
  Globe2,
};

const SUBJECT_CARD_STYLES = {
  math: {
    iconBox:
      'bg-blue-50 text-blue-600 border-blue-100/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900/60',
    cardHover: 'hover:border-blue-300/90 dark:hover:border-blue-500/60',
  },
  literature: {
    iconBox:
      'bg-rose-50 text-rose-600 border-rose-100/80 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-900/60',
    cardHover: 'hover:border-rose-300/90 dark:hover:border-rose-500/60',
  },
  english: {
    iconBox:
      'bg-sky-50 text-sky-600 border-sky-100/80 dark:bg-sky-950/50 dark:text-sky-400 dark:border-sky-900/60',
    cardHover: 'hover:border-sky-300/90 dark:hover:border-sky-500/60',
  },
  physics: {
    iconBox:
      'bg-indigo-50 text-indigo-600 border-indigo-100/80 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-900/60',
    cardHover: 'hover:border-indigo-300/90 dark:hover:border-indigo-500/60',
  },
  chemistry: {
    iconBox:
      'bg-orange-50 text-orange-600 border-orange-100/80 dark:bg-orange-950/50 dark:text-orange-400 dark:border-orange-900/60',
    cardHover: 'hover:border-orange-300/90 dark:hover:border-orange-500/60',
  },
  biology: {
    iconBox:
      'bg-emerald-50 text-emerald-600 border-emerald-100/80 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-900/60',
    cardHover: 'hover:border-emerald-300/90 dark:hover:border-emerald-500/60',
  },
  history: {
    iconBox:
      'bg-amber-50 text-amber-600 border-amber-100/80 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900/60',
    cardHover: 'hover:border-amber-300/90 dark:hover:border-amber-500/60',
  },
  geography: {
    iconBox:
      'bg-teal-50 text-teal-600 border-teal-100/80 dark:bg-teal-950/50 dark:text-teal-400 dark:border-teal-900/60',
    cardHover: 'hover:border-teal-300/90 dark:hover:border-teal-500/60',
  },
};

const DEFAULT_SUBJECT_CARD_STYLE = {
  iconBox:
    'bg-blue-50 text-blue-600 border-blue-100/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900/60',
  cardHover: 'hover:border-blue-300/90 dark:hover:border-blue-500/60',
};

export default function MainHubView({
  subjects = [],
  examDataBySubject = {},
  examManifest = null,
  vsatRounds = DEFAULT_VSAT_ROUNDS,
  proctoredHistoryCount = 0,
  onSelectSubject,
  onOpenProctoredMock,
  onOpenHistory,
  onLockedSubjectAttempt,
  onOpenVsatInfo,
  displayName = 'Bạn',
  avatarId = 'cat',
  streakData = null,
  onLogout,
}) {
  const [now, setNow] = useState(() => new Date());
  const [isSelfStudyOpen, setIsSelfStudyOpen] = useState(false);
  const [isMobileRadialOpen, setIsMobileRadialOpen] = useState(false);
  const [shakingSubjectId, setShakingSubjectId] = useState(null);
  const shakeTimerRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => {
      window.clearInterval(timer);
      if (shakeTimerRef.current) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const handleLockedCardClick = (subjectId) => {
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    setShakingSubjectId(null);
    window.requestAnimationFrame(() => {
      setShakingSubjectId(subjectId);
      shakeTimerRef.current = window.setTimeout(() => {
        setShakingSubjectId(null);
        shakeTimerRef.current = null;
      }, 320);
    });
  };

  const schedule = useMemo(
    () => getUpcomingVsatSchedule(vsatRounds, now),
    [vsatRounds, now]
  );

  const readySubjectsCount = useMemo(
    () =>
      subjects.filter((s) => {
        if (s.locked) return false;
        const loadedExams = examDataBySubject?.[s.id]?.exams;
        if (Array.isArray(loadedExams)) return loadedExams.length > 0;
        const manifestCount = examManifest?.subjects?.[s.id]?.examCount;
        return Number.isFinite(Number(manifestCount)) && Number(manifestCount) > 0;
      }).length,
    [subjects, examDataBySubject, examManifest]
  );

  const { activeRound, isAllFinished, isExamOngoing, daysRemaining } = schedule;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 py-1 sm:space-y-6 sm:py-3 lg:py-6">
      {/* Primary Focus: Asymmetric 2-column header (Greeting + V-SAT Exam Schedule & University Lookup) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.35fr_1fr] lg:gap-4">
        <section className="card-3d flex flex-col justify-between rounded-2xl px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3.5">
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                <UserAvatar avatarId={avatarId} size="lg" />
                <StreakDiamondBadge streakData={streakData} now={now} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg lg:text-xl">
                  Xin chào, <span className="text-blue-600 dark:text-blue-400">{displayName}</span>
                </h1>
                <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:mt-1 sm:text-sm">
                  Ôn thi V-SAT chuẩn cấu trúc — chọn Tự luyện theo môn hoặc Thi thử V-SAT thực chiến.
                </p>
              </div>
            </div>

            {onLogout && (
              <button
                type="button"
                data-sound="back"
                onClick={onLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.96] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer sm:h-10 sm:w-10"
              >
                <LogOut className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
              </button>
            )}
          </div>
        </section>

        {/* Thanh đếm ngược kỳ thi V-SAT & Tra cứu điểm chuẩn */}
        <section
          aria-label="Đếm ngược kỳ thi V-SAT"
          className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-white to-blue-50/50 px-4 py-3.5 shadow-xs dark:border-blue-800/60 dark:from-slate-900 dark:to-blue-950/30 sm:px-5 sm:py-4"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/70 dark:text-blue-400 sm:h-11 sm:w-11">
              <CalendarClock className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              {isAllFinished ? (
                <p className="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-sm">
                  Đã hoàn thành lộ trình 8 đợt thi V-SAT 2027
                </p>
              ) : isExamOngoing ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/70 dark:text-blue-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                    Đang thi
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                    {activeRound.label}
                  </span>
                  <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">
                    ({activeRound.examRangeLabel})
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/70 dark:text-blue-300 sm:text-sm">
                    {daysRemaining} ngày
                  </span>
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 sm:text-sm">
                    nữa đến {activeRound.label}
                  </span>
                </div>
              )}
              <p className="mt-1 text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-400 sm:text-xs">
                {!isAllFinished && !isExamOngoing
                  ? `Ngày thi: ${activeRound.examRangeLabel}`
                  : 'Lịch 8 đợt thi V-SAT 2027 & tra cứu trường ĐH'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-sound="nav"
            onClick={() => onOpenVsatInfo?.()}
            className="group inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:bg-blue-800 active:scale-[0.98] whitespace-nowrap sm:h-10 sm:px-3.5 sm:text-sm cursor-pointer"
          >
            <span>Tra cứu</span>
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
              strokeWidth={2.4}
            />
          </button>
        </section>
      </div>

      {/* Mode Selection */}
      <section aria-label="Chọn chế độ luyện thi" className="space-y-3.5">
        {/* MOBILE ONLY (< 768px): 2 Square Action Cards side by side */}
        <div className="grid grid-cols-2 gap-3 md:hidden">
          {/* Square 1 — Tự luyện (opens Radial Circular Subject Picker) */}
          <button
            type="button"
            data-sound="nav"
            onClick={() => setIsMobileRadialOpen(true)}
            className="flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-xs transition-transform active:scale-[0.97] dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
              <BookOpen className="h-6 w-6" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Tự luyện
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                8 môn học
              </p>
            </div>
          </button>

          {/* Square 2 — Thi thử */}
          <button
            type="button"
            data-sound="magic"
            onClick={() => onOpenProctoredMock?.()}
            className="flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/60 p-4 text-center shadow-xs transition-transform active:scale-[0.97] dark:border-blue-800/70 dark:from-slate-900 dark:to-blue-950/30 cursor-pointer"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-xs">
              <ShieldCheck className="h-6 w-6" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Thi thử
              </h2>
              <p className="mt-0.5 text-xs font-medium text-blue-700/80 dark:text-blue-300/80">
                Phòng thi thật
              </p>
            </div>
          </button>
        </div>

        {/* DESKTOP ONLY (>= 768px): 2 Balanced Horizontal Action Blocks + Expandable 8-Subject Drawer */}
        <div className="hidden md:block space-y-3.5">
          <div className="grid grid-cols-2 gap-3.5 lg:gap-4">
          {/* Block 1: Tự luyện theo môn (Collapsible Trigger for 8 Subjects) */}
          <button
            type="button"
            data-sound="nav"
            aria-expanded={isSelfStudyOpen}
            aria-controls="vsat-self-study-subjects-drawer"
            onClick={() => setIsSelfStudyOpen((prev) => !prev)}
            className={`group flex w-full flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-xs transition-all duration-200 dark:bg-slate-900 sm:p-5 cursor-pointer ${
              isSelfStudyOpen
                ? 'border-blue-300 ring-2 ring-blue-100/80 dark:border-blue-700 dark:ring-blue-950/60'
                : 'border-slate-200 hover:border-blue-300/90 hover:shadow-sm dark:border-slate-800 dark:hover:border-blue-700'
            }`}
          >
            <div className="flex w-full items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/70 dark:text-blue-400 sm:h-12 sm:w-12">
                  <BookOpen className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Luyện tập tự do
                  </span>
                  <h2 className="mt-1.5 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
                    Tự luyện theo môn
                  </h2>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                    8 môn V-SAT · Luyện tập tự do theo từng đề
                  </p>
                </div>
              </div>

              <span
                aria-hidden="true"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isSelfStudyOpen
                    ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400'
                    : 'border-slate-200 bg-slate-50 text-slate-500 group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ease-out ${
                    isSelfStudyOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                  strokeWidth={2.4}
                />
              </span>
            </div>

            <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                {readySubjectsCount}/{subjects.length} môn đã có kho đề
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 sm:text-sm">
                <span>{isSelfStudyOpen ? 'Thu gọn danh sách' : 'Chọn môn tự luyện'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ease-out ${
                    isSelfStudyOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                  strokeWidth={2.4}
                />
              </span>
            </div>
          </button>

          {/* Block 2: Thi thử V-SAT (Multi-Subject Proctored Mock Exam) */}
          <button
            type="button"
            data-sound="magic"
            onClick={() => onOpenProctoredMock?.()}
            className="group flex w-full flex-col justify-between rounded-2xl border border-blue-200/90 bg-gradient-to-br from-white to-blue-50/40 p-4 text-left shadow-xs transition-all duration-200 hover:border-blue-400 hover:shadow-sm dark:border-blue-800/70 dark:from-slate-900 dark:to-blue-950/30 dark:hover:border-blue-600 sm:p-5 cursor-pointer"
          >
            <div className="flex w-full items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-600 bg-blue-600 text-white shadow-xs dark:border-blue-500 dark:bg-blue-600 sm:h-12 sm:w-12">
                  <ShieldCheck className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                    Mô phỏng phòng thi thật
                  </span>
                  <h2 className="mt-1.5 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
                    Thi thử V-SAT
                  </h2>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                    Chọn nhiều môn · Toàn màn hình · Đề ghép độc nhất
                  </p>
                </div>
              </div>

              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white dark:border-blue-800 dark:bg-slate-900 dark:text-blue-400 dark:group-hover:bg-blue-600 dark:group-hover:text-white"
              >
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2.4}
                />
              </span>
            </div>

            <div className="mt-4 flex w-full items-center justify-between border-t border-blue-100/80 pt-3 dark:border-blue-900/50">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Thang 150 điểm · Phân tích chuyên sâu
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 group-hover:text-blue-700 dark:text-blue-400 dark:group-hover:text-blue-300 sm:text-sm">
                <span>Thiết lập phòng thi</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2.4}
                />
              </span>
            </div>
          </button>
        </div>

        {/* Smooth Expandable 8-Subject Grid (grid-template-rows 0fr -> 1fr, ~220ms ease-out) */}
        <div
          id="vsat-self-study-subjects-drawer"
          aria-hidden={!isSelfStudyOpen}
          className={`grid transition-[grid-template-rows,opacity,transform] duration-[220ms] ease-out ${
            isSelfStudyOpen
              ? 'grid-rows-[1fr] opacity-100 translate-y-0'
              : 'grid-rows-[0fr] opacity-0 -translate-y-1 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Danh sách 8 môn Tự luyện V-SAT
                </h3>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  {readySubjectsCount}/{subjects.length} môn có đề
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {subjects.map((subject) => {
                  const Icon = SUBJECT_ICON_MAP[subject.iconName] || Languages;
                  const isLocked = Boolean(subject.locked);
                  const isShaking = isLocked && shakingSubjectId === subject.id;
                  const subjectStyle =
                    SUBJECT_CARD_STYLES[subject.id] || DEFAULT_SUBJECT_CARD_STYLE;

                  return (
                    <button
                      key={subject.id}
                      type="button"
                      tabIndex={isSelfStudyOpen ? 0 : -1}
                      data-sound={isLocked ? 'lock' : 'nav'}
                      aria-disabled={isLocked ? 'true' : undefined}
                      title={isLocked ? 'Môn học đang khóa' : `Vào tự luyện ${subject.name}`}
                      onClick={
                        isLocked
                          ? () => handleLockedCardClick(subject.id)
                          : () => onSelectSubject?.(subject.id)
                      }
                      className={
                        isLocked
                          ? `${isShaking ? 'animate-locked-shake' : ''} card-3d relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left opacity-70 cursor-not-allowed select-none sm:p-4`
                          : `group card-3d-interactive relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left cursor-pointer sm:p-4 ${subjectStyle.cardHover}`
                      }
                    >
                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:h-11 sm:w-11 ${
                              isLocked
                                ? 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                                : subjectStyle.iconBox
                            }`}
                          >
                            <Icon className="h-5 w-5" strokeWidth={2.2} />
                          </div>

                          {isLocked && (
                            <span
                              aria-label="Môn học đang khóa"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                            >
                              <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
                            </span>
                          )}
                        </div>

                        <h4
                          className={`mt-3 truncate text-base font-bold tracking-tight sm:text-lg ${
                            isLocked
                              ? 'text-slate-500 dark:text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {subject.name}
                        </h4>
                      </div>

                      <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                        {isLocked ? (
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 sm:text-sm">
                            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                            <span>Đang cập nhật</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition-colors group-hover:text-blue-700 dark:text-blue-400 dark:group-hover:text-blue-300 sm:text-sm">
                            <span>Vào tự luyện</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
                              strokeWidth={2.4}
                            />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* History Entry Card (Desktop & Mobile): Chỉ hiển thị Lịch sử Thi thử */}
      {onOpenHistory && (
        <section aria-label="Lịch sử Thi thử">
          <div className="card-3d flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400">
                <History className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                  Lịch sử Thi thử
                </h2>
                <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Xem lại kết quả, phân tích và đáp án các phiên thi thử đã làm
                </p>
              </div>
            </div>

            <button
              type="button"
              data-sound="nav"
              onClick={() => onOpenHistory()}
              className="group inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-blue-200/80 bg-blue-50 px-4 text-xs font-semibold text-blue-700 transition-all hover:bg-blue-100 active:scale-[0.98] dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 sm:w-auto sm:shrink-0 sm:text-sm cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>Lịch sử Thi thử</span>
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold tabular-nums text-blue-700 dark:bg-slate-900/80 dark:text-blue-300">
                {proctoredHistoryCount}
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.3}
              />
            </button>
          </div>
        </section>
      )}

      {/* Mobile-only Radial Circular Subject Picker Modal */}
      <MobileRadialSubjectPicker
        isOpen={isMobileRadialOpen}
        subjects={subjects}
        examDataBySubject={examDataBySubject}
        examManifest={examManifest}
        onClose={() => setIsMobileRadialOpen(false)}
        onSelectSubject={(id) => onSelectSubject?.(id)}
        onLockedSubjectClick={(subj) => onLockedSubjectAttempt?.(subj)}
      />
    </div>
  );
}
