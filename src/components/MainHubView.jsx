import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Calculator,
  CalendarClock,
  ChevronRight,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  Lock,
  LogOut,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_VSAT_ROUNDS,
  getUpcomingVsatSchedule,
} from '../utils/vsatSchedule';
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

export default function MainHubView({
  subjects = [],
  vsatRounds = DEFAULT_VSAT_ROUNDS,
  onSelectSubject,
  onOpenVsatInfo,
  displayName = 'Bạn',
  avatarId = 'cat',
  onLogout,
}) {
  const [now, setNow] = useState(() => new Date());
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

  const { activeRound, isAllFinished, monthsRemaining } = schedule;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 py-1 sm:space-y-6 sm:py-3 lg:py-6">
      {/* Primary Focus: Asymmetric 2-column header (Greeting + V-SAT Exam Schedule & University Lookup) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.35fr_1fr] lg:gap-4">
        <section className="card-3d flex flex-col justify-between rounded-2xl px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <UserAvatar avatarId={avatarId} size="lg" />
              <div className="min-w-0">
                <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg lg:text-xl">
                  Xin chào, <span className="text-[#1D4ED8] dark:text-blue-400">{displayName}</span>
                </h1>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                  Ôn thi V-SAT chuẩn cấu trúc — chọn môn học để luyện từng phần hoặc làm đề thi thử bấm giờ.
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
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-slate-500 hover:text-red-600 cursor-pointer sm:h-10 sm:w-10"
              >
                <LogOut className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
              </button>
            )}
          </div>
        </section>

        {/* Thanh đếm ngược kỳ thi V-SAT & Tra cứu điểm chuẩn */}
        <section
          aria-label="Đếm ngược kỳ thi V-SAT"
          className="card-3d flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#1D4ED8] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400 sm:h-11 sm:w-11">
              <CalendarClock className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold leading-snug tabular-nums text-slate-900 dark:text-slate-100 sm:text-sm">
                {isAllFinished ? (
                  <>Đã hoàn thành lộ trình 7 đợt thi V-SAT</>
                ) : monthsRemaining === 0 ? (
                  <>
                    Kì thi V-SAT{' '}
                    <span className="text-[#1D4ED8] dark:text-blue-400">{activeRound.label}</span> —{' '}
                    <span className="text-amber-700 dark:text-amber-400">{activeRound.monthYearLabel}</span>
                  </>
                ) : (
                  <>
                    Còn{' '}
                    <span className="text-red-600 dark:text-red-400">{monthsRemaining} tháng</span>{' '}
                    tới V-SAT{' '}
                    <span className="text-[#1D4ED8] dark:text-blue-400">{activeRound.label}</span>{' '}
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      ({activeRound.monthYearLabel})
                    </span>
                  </>
                )}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Lịch 7 đợt thi, cụm thi &amp; tra cứu trường đại học
              </p>
            </div>
          </div>

          <button
            type="button"
            data-sound="nav"
            onClick={() => onOpenVsatInfo?.()}
            className="group inline-flex h-9 shrink-0 items-center gap-1 rounded-xl btn-3d btn-3d-blue px-3 text-xs whitespace-nowrap sm:h-10 sm:px-3.5 sm:text-sm cursor-pointer"
          >
            <span>Tra cứu</span>
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
              strokeWidth={2.4}
            />
          </button>
        </section>
      </div>

      {/* 8-Subject Practice Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Danh sách môn ôn thi V-SAT
          </h2>
          <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {subjects.filter((s) => !s.locked).length}/{subjects.length} môn đang mở
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {subjects.map((subject) => {
            const Icon = SUBJECT_ICON_MAP[subject.iconName] || Languages;
            const isLocked = Boolean(subject.locked);
            const isShaking = isLocked && shakingSubjectId === subject.id;

            return (
              <button
                key={subject.id}
                type="button"
                data-sound={isLocked ? 'lock' : 'nav'}
                aria-disabled={isLocked ? 'true' : undefined}
                title={isLocked ? 'Môn học đang khóa' : `Vào ôn luyện ${subject.name}`}
                onClick={
                  isLocked
                    ? () => handleLockedCardClick(subject.id)
                    : () => onSelectSubject?.(subject.id)
                }
                className={
                  isLocked
                    ? `${isShaking ? 'animate-locked-shake' : ''} card-3d relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left opacity-70 cursor-not-allowed select-none sm:p-4 lg:p-5`
                    : 'group card-3d-interactive relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left cursor-pointer hover:border-[#1D4ED8]/50 sm:p-4 lg:p-5'
                }
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:h-11 sm:w-11 ${
                        isLocked
                          ? 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                          : 'border-blue-100 bg-blue-50 text-[#1D4ED8] dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400'
                      }`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2.2} />
                    </div>

                    {isLocked ? (
                      <span
                        aria-label="Môn học đang khóa"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                      >
                        <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
                      </span>
                    ) : (
                      subject.badgeLabel && (
                        <span className="hidden items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 sm:inline-flex">
                          {subject.badgeLabel}
                        </span>
                      )
                    )}
                  </div>

                  <h3
                    className={`mt-3 truncate text-base font-bold tracking-tight sm:mt-3.5 sm:text-lg ${
                      isLocked
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {subject.name}
                  </h3>
                  {subject.subtitle && (
                    <p className="mt-1 line-clamp-2 hidden text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:block">
                      {subject.subtitle}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800 sm:mt-4">
                  {isLocked ? (
                    <div className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-100 px-2 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 sm:h-10 sm:px-3">
                      <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                      <span>Đang cập nhật</span>
                    </div>
                  ) : (
                    <div className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl btn-3d btn-3d-blue px-2 text-xs sm:h-10 sm:px-3 sm:text-sm">
                      <span>Vào ôn luyện</span>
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
      </section>
    </div>
  );
}
