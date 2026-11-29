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
    <div className="mx-auto w-full max-w-5xl space-y-4 py-1 sm:space-y-5 sm:py-3 lg:space-y-6 lg:py-6 2xl:py-8">
      <section
        style={{ animationDelay: '0ms' }}
        className="animate-hub-stagger card-3d rounded-2xl px-3.5 py-3.5 sm:rounded-3xl sm:px-5 sm:py-4 lg:px-6 lg:py-5"
      >
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <UserAvatar avatarId={avatarId} size="lg" className="animate-avatar-pop" />
            <div className="min-w-0">
              <h1 className="text-sm font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:text-lg lg:text-xl">
                Chào <span className="text-[#0284C7] dark:text-[#38BDF8]">{displayName}</span>! Hôm nay chinh phục môn nào?
              </h1>
              <p className="mt-0.5 text-[11px] font-bold leading-snug text-[#777777] dark:text-slate-400 sm:text-xs lg:text-sm">
                Tiến độ, bài đã lưu và thống kê được đồng bộ đám mây riêng cho từng môn học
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-[#777777] hover:text-[#EA2B2B] active:translate-y-[3px] active:border-b-2 active:duration-75 cursor-pointer sm:h-10 sm:w-10"
            >
              <LogOut className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
            </button>
          )}
        </div>
      </section>

      {/* Thanh đếm ngược kỳ thi V-SAT */}
      <section
        aria-label="Đếm ngược kỳ thi V-SAT"
        style={{ animationDelay: '45ms' }}
        className="animate-hub-stagger card-3d rounded-2xl border-2 border-b-4 px-3.5 py-3 sm:rounded-3xl sm:px-5 sm:py-3.5 lg:px-6"
      >
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <div className="icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700] sm:h-11 sm:w-11">
              <CalendarClock className="animate-calendar-nudge h-5 w-5" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold leading-snug text-[#3C3C3C] dark:text-slate-100 sm:text-sm lg:text-[15px]">
                {isAllFinished ? (
                  <>
                    Đã hoàn thành lộ trình 7 đợt thi{' '}
                    <span className="font-black text-[#FF9600]">V-SAT</span>
                  </>
                ) : monthsRemaining === 0 ? (
                  <>
                    Kì thi V-SAT{' '}
                    <span className="font-black text-[#0284C7] dark:text-[#38BDF8]">
                      {activeRound.label}
                    </span>{' '}
                    — Diễn ra trong{' '}
                    <span className="font-black text-[#FF9600] dark:text-[#FBBF24]">
                      {activeRound.monthYearLabel}
                    </span>
                  </>
                ) : (
                  <>
                    Còn{' '}
                    <span className="font-black text-[#FF4B4B] dark:text-[#FF8585]">
                      {monthsRemaining} tháng
                    </span>{' '}
                    trước khi bắt đầu kì thi V-SAT{' '}
                    <span className="font-black text-[#0284C7] dark:text-[#38BDF8]">
                      {activeRound.label}
                    </span>{' '}
                    <span className="font-bold text-[#555555] dark:text-slate-300">
                      ({activeRound.monthYearLabel})
                    </span>
                  </>
                )}
              </p>
              <p className="mt-0.5 hidden text-[11px] font-bold text-[#777777] dark:text-slate-400 sm:block">
                Bấm Chi Tiết để xem lộ trình 7 đợt, hướng dẫn đăng ký &amp; cụm thi
              </p>
            </div>
          </div>

          <button
            type="button"
            data-sound="nav"
            onClick={() => onOpenVsatInfo?.()}
            className="group btn-shimmer inline-flex h-9 shrink-0 items-center gap-1 rounded-xl btn-3d btn-3d-orange px-3 text-xs whitespace-nowrap active:translate-y-[3px] active:border-b-2 active:duration-75 sm:h-10 sm:rounded-2xl sm:px-4 sm:text-sm cursor-pointer"
          >
            <span>Chi Tiết</span>
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
              strokeWidth={2.5}
            />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {subjects.map((subject, idx) => {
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
              style={{ animationDelay: isShaking ? '0ms' : `${90 + idx * 45}ms` }}
              className={
                isLocked
                  ? `${isShaking ? 'animate-locked-shake' : 'animate-hub-stagger'} card-3d relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left opacity-75 cursor-not-allowed select-none sm:rounded-3xl sm:border-b-8 sm:p-4 lg:p-5`
                  : `animate-hub-stagger group card-3d-interactive relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left cursor-pointer transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 active:translate-y-[3px] active:border-b-2 active:duration-75 sm:rounded-3xl sm:border-b-8 sm:p-4 sm:active:translate-y-[3px] sm:active:border-b-4 lg:p-5 ${subject.accent.cardBorderHover || ''}`
              }
            >
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                  subject.accent?.headerGlow || 'from-[#1CB0F6] to-[#10B981]'
                } ${isLocked ? 'saturate-[0.45] opacity-75' : ''}`}
              />

              <div className="min-w-0 pt-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 lg:h-14 lg:w-14 ${
                      isLocked
                        ? 'saturate-[0.45] opacity-80'
                        : 'transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-3'
                    } ${subject.accent?.iconBox || ''}`}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7" strokeWidth={2.5} />
                  </div>

                  {isLocked ? (
                    <span
                      aria-label="Môn học đang khóa"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#CBD5E1] bg-[#F1F5F9] text-[#64748B] shadow-xs dark:border-[#475569] dark:bg-[#0F172A]/80 dark:text-[#94A3B8] sm:h-8 sm:w-8"
                    >
                      <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.5} />
                    </span>
                  ) : (
                    subject.badgeLabel && (
                      <span
                        className={`badge-3d hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold sm:inline-flex ${
                          subject.accent?.badge || ''
                        }`}
                      >
                        <Sparkles className="h-2.5 w-2.5 shrink-0" />
                        <span>{subject.badgeLabel}</span>
                      </span>
                    )
                  )}
                </div>

                <h2
                  className={`mt-3 truncate text-base font-black tracking-tight sm:mt-3.5 sm:text-lg lg:text-xl ${
                    isLocked
                      ? 'text-[#64748B] dark:text-slate-300'
                      : 'text-[#3C3C3C] dark:text-slate-100'
                  }`}
                >
                  {subject.name}
                </h2>
                {subject.subtitle && (
                  <p className="mt-1 line-clamp-2 hidden text-xs font-bold leading-snug text-[#777777] dark:text-slate-400 sm:block">
                    {subject.subtitle}
                  </p>
                )}
              </div>

              <div className="mt-3.5 border-t-2 border-[#F1F5F9] pt-3 dark:border-[#334155]/70 sm:mt-4 sm:pt-3.5">
                {isLocked ? (
                  <div className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-b-4 border-[#E2E8F0] bg-[#F1F5F9] px-2 text-xs font-extrabold text-[#64748B] dark:border-[#334155] dark:border-b-[#0F172A] dark:bg-[#0F172A]/70 dark:text-[#94A3B8] sm:h-10 sm:rounded-2xl sm:px-3 sm:text-sm">
                    <Lock className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.5} />
                    <span>Đang khóa</span>
                  </div>
                ) : (
                  <div
                    className={`flex h-9 w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs btn-3d transition-transform duration-75 group-active:translate-y-[2px] group-active:border-b-2 sm:h-10 sm:gap-1.5 sm:rounded-2xl sm:px-3 sm:text-sm ${
                      subject.accent?.buttonClass || 'btn-3d-blue'
                    }`}
                  >
                    <span>Vào ôn luyện</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 sm:h-4 sm:w-4"
                      strokeWidth={2.5}
                    />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
