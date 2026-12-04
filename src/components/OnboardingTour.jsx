import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Award,
  BookOpen,
  Calculator,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Landmark,
  Languages,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';

function IntroIllustration() {
  return (
    <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
      {/* Soft ambient halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-44 w-44 rounded-full bg-gradient-to-tr from-[#1CB0F6]/20 via-[#38BDF8]/15 to-[#A55EEA]/15 blur-2xl dark:from-sky-400/20 dark:via-sky-500/15 dark:to-purple-400/20"
      />

      {/* Concentric minimal ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="absolute inset-0 h-full w-full text-[#CBD5E1]/70 dark:text-slate-700/70"
        fill="none"
      >
        <circle cx="110" cy="110" r="88" stroke="currentColor" strokeWidth="1.25" strokeDasharray="5 7" />
        <circle cx="110" cy="110" r="64" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      </svg>

      {/* Main emblem card */}
      <div className="relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-[28px] border-2 border-b-4 border-[#BAE6FD] bg-white shadow-lg dark:border-sky-500/40 dark:bg-slate-900">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF7FF] text-[#0284C7] dark:bg-sky-950/80 dark:text-sky-400">
          <GraduationCap className="h-8 w-8" strokeWidth={1.9} />
        </div>
        <span className="mt-1.5 text-[10px] font-black tracking-widest text-[#0284C7] uppercase dark:text-sky-400">
          V-SAT
        </span>
      </div>

      {/* Floating ambient badges */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-5 right-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white/95 text-[#0284C7] shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-sky-400"
      >
        <Sparkles className="h-4 w-4" strokeWidth={2.2} />
      </div>

      <div
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-6 left-4 flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/95 px-3 py-1.5 text-[11px] font-extrabold text-[#334155] shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <Award className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.4} />
        <span>Thi thử chuẩn</span>
      </div>

      <span
        aria-hidden="true"
        className="onboarding-float absolute bottom-12 right-7 h-2.5 w-2.5 rounded-full bg-[#38BDF8]/80"
      />
    </div>
  );
}

function ExamBankIllustration() {
  return (
    <div className="relative flex h-56 w-64 items-center justify-center sm:h-64 sm:w-72">
      {/* Soft ambient halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-44 w-48 rounded-full bg-gradient-to-tr from-[#1CB0F6]/18 via-[#10B981]/14 to-[#6366F1]/14 blur-2xl dark:from-sky-400/20 dark:via-emerald-400/15 dark:to-indigo-400/15"
      />

      {/* Layered stacked cards */}
      <div
        aria-hidden="true"
        className="absolute h-36 w-44 -rotate-6 rounded-3xl border border-[#CBD5E1] bg-white/75 shadow-sm dark:border-slate-700 dark:bg-slate-800/70"
      />
      <div
        aria-hidden="true"
        className="absolute h-36 w-44 rotate-6 rounded-3xl border border-[#BAE6FD] bg-[#F0F9FF]/85 shadow-sm dark:border-sky-800/60 dark:bg-slate-800/80"
      />

      {/* Foreground 4-subject grid card */}
      <div className="relative z-10 grid h-36 w-44 grid-cols-2 gap-2.5 rounded-3xl border-2 border-b-4 border-[#E2E8F0] bg-white p-3.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-center rounded-2xl bg-[#EAF7FF] text-[#0284C7] dark:bg-sky-950/70 dark:text-sky-400">
          <Languages className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex items-center justify-center rounded-2xl bg-[#F3E8FF] text-[#7C3AED] dark:bg-purple-950/70 dark:text-purple-400">
          <BookOpen className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/70 dark:text-emerald-400">
          <Calculator className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex items-center justify-center rounded-2xl bg-[#FFF7ED] text-[#EA580C] dark:bg-orange-950/70 dark:text-orange-400">
          <Atom className="h-5 w-5" strokeWidth={2} />
        </div>
      </div>

      {/* Floating pills */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-4 right-2 z-20 rounded-full border-2 border-[#BAE6FD] bg-white px-3 py-1 text-xs font-black text-[#0284C7] shadow-md dark:border-sky-500/40 dark:bg-slate-900 dark:text-sky-400"
      >
        800+ Đề
      </div>

      <div
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-4 left-2 z-20 rounded-full border-2 border-[#A7F3D0] bg-white px-3 py-1 text-xs font-black text-[#059669] shadow-md dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-400"
      >
        8 Môn thi
      </div>
    </div>
  );
}

function UniversityLookupIllustration() {
  return (
    <div className="relative flex h-56 w-64 items-center justify-center sm:h-64 sm:w-72">
      {/* Soft ambient halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-44 w-48 rounded-full bg-gradient-to-tr from-[#8B5CF6]/18 via-[#38BDF8]/15 to-[#10B981]/12 blur-2xl dark:from-purple-400/20 dark:via-sky-400/15 dark:to-emerald-400/15"
      />

      {/* Main university + bar chart card */}
      <div className="relative z-10 flex w-48 flex-col gap-3 rounded-3xl border-2 border-b-4 border-[#E2E8F0] bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3E8FF] text-[#7C3AED] dark:bg-purple-950/70 dark:text-purple-400">
            <Landmark className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF7FF] text-[#0284C7] dark:bg-sky-950/70 dark:text-sky-400">
            <Search className="h-4 w-4" strokeWidth={2.2} />
          </div>
        </div>

        {/* Minimal ascending bar chart */}
        <svg viewBox="0 0 156 54" className="h-14 w-full" fill="none" aria-hidden="true">
          <line x1="4" y1="50" x2="152" y2="50" stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="14" y="30" width="22" height="18" rx="6" className="fill-[#CBD5E1] dark:fill-slate-700" />
          <rect x="48" y="22" width="22" height="26" rx="6" className="fill-[#93C5FD] dark:fill-sky-800" />
          <rect x="82" y="14" width="22" height="34" rx="6" className="fill-[#38BDF8] dark:fill-sky-500" />
          <rect x="116" y="6" width="22" height="42" rx="6" className="fill-[#8B5CF6] dark:fill-purple-400" />
        </svg>
      </div>

      {/* Floating cutoff pill */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-4 right-1 z-20 rounded-full border-2 border-[#DDD6FE] bg-white px-3 py-1 text-[11px] font-black text-[#7C3AED] shadow-md dark:border-purple-500/40 dark:bg-slate-900 dark:text-purple-300"
      >
        Điểm chuẩn
      </div>

      <div
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-4 left-2 z-20 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-[11px] font-extrabold text-[#475569] shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
      >
        16+ Trường ĐH
      </div>
    </div>
  );
}

function ScheduleReviewIllustration() {
  return (
    <div className="relative flex h-56 w-64 items-center justify-center sm:h-64 sm:w-72">
      {/* Soft ambient halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-44 w-48 rounded-full bg-gradient-to-tr from-[#10B981]/18 via-[#38BDF8]/15 to-[#F59E0B]/14 blur-2xl dark:from-emerald-400/20 dark:via-sky-400/15 dark:to-amber-400/15"
      />

      {/* Paired Calendar + Mistake Review Cards */}
      <div className="relative z-10 flex items-center gap-3">
        {/* Calendar Card */}
        <div className="flex h-32 w-28 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-b-4 border-[#BAE6FD] bg-white p-3 shadow-lg dark:border-sky-500/40 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF7FF] text-[#0284C7] dark:bg-sky-950/70 dark:text-sky-400">
            <CalendarDays className="h-6 w-6" strokeWidth={2} />
          </div>
          <span className="rounded-lg bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-black text-[#D97706] dark:bg-amber-950/70 dark:text-amber-300">
            7 Đợt thi
          </span>
        </div>

        {/* Review Loop → Check Card */}
        <div className="flex h-32 w-28 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-b-4 border-[#A7F3D0] bg-white p-3 shadow-lg dark:border-emerald-500/40 dark:bg-slate-900">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/70 dark:text-emerald-400">
            <RotateCcw className="h-5 w-5" strokeWidth={2.2} />
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-white shadow-xs">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.8} />
            </span>
          </div>
          <span className="rounded-lg bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-black text-[#059669] dark:bg-emerald-950/70 dark:text-emerald-300">
            Ôn câu sai
          </span>
        </div>
      </div>

      {/* Floating ambient dot & badge */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-4 right-5 flex h-8 w-8 items-center justify-center rounded-xl border border-[#A7F3D0] bg-white text-[#10B981] shadow-md dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-400"
      >
        <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
      </div>

      <span
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-6 left-7 h-2.5 w-2.5 rounded-full bg-[#38BDF8]/80"
      />
    </div>
  );
}

const ONBOARDING_FRAMES = [
  {
    id: 1,
    Illustration: IntroIllustration,
    title: 'Chào mừng đến với V-SAT Practice',
    description:
      'Luyện thi V-SAT trên giao diện tối giản, thi thử bấm giờ sát cấu trúc thật và đồng bộ tiến độ tự động.',
  },
  {
    id: 2,
    Illustration: ExamBankIllustration,
    title: 'Kho hơn 800+ đề cho 8 môn',
    description:
      'Đầy đủ 8 môn Toán, Ngữ văn, Tiếng Anh, Lý, Hóa, Sinh, Sử, Địa — luyện tập linh hoạt theo từng phần.',
  },
  {
    id: 3,
    Illustration: UniversityLookupIllustration,
    title: 'Tra cứu thông tin & điểm chuẩn đại học',
    description:
      'Cập nhật nhanh danh sách các trường đại học xét tuyển V-SAT cùng thông tin tuyển sinh và điểm chuẩn.',
  },
  {
    id: 4,
    Illustration: ScheduleReviewIllustration,
    title: 'Lịch thi V-SAT & luyện lại câu sai',
    description:
      'Theo dõi sát các đợt thi V-SAT sắp tới và tự động gom câu từng làm sai để ôn chắc trước ngày thi.',
  },
];

export default function OnboardingTour({ onClose }) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState('next'); // 'next' | 'prev'
  const [exitType, setExitType] = useState(null); // null | 'start' | 'skip'
  const touchStartRef = useRef(null);
  const exitTimerRef = useRef(null);

  const totalSteps = ONBOARDING_FRAMES.length;
  const currentFrame = ONBOARDING_FRAMES[step];
  const CurrentIllustration = currentFrame.Illustration;
  const isFirstStep = step === 0;
  const isLastStep = step === totalSteps - 1;
  const isExiting = exitType !== null;

  const triggerExit = useCallback(
    (type) => {
      if (exitTimerRef.current || exitType !== null) return;
      setExitType(type);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const durationMs = prefersReducedMotion ? 140 : type === 'start' ? 400 : 300;
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        onClose?.();
      }, durationMs);
    },
    [exitType, onClose]
  );

  const handlePrev = useCallback(() => {
    if (isExiting) return;
    setDirection('prev');
    setStep((prev) => (prev > 0 ? prev - 1 : prev));
  }, [isExiting]);

  const handleNext = useCallback(() => {
    if (isExiting) return;
    setDirection('next');
    setStep((prev) => (prev < totalSteps - 1 ? prev + 1 : prev));
  }, [isExiting, totalSteps]);

  const handleJumpToStep = useCallback(
    (targetIndex) => {
      if (isExiting || targetIndex === step) return;
      setDirection(targetIndex > step ? 'next' : 'prev');
      setStep(targetIndex);
    },
    [isExiting, step]
  );

  // Lock document & body scroll while tour is mounted + cleanup exit timer
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, []);

  // Keyboard navigation: ArrowLeft, ArrowRight, Escape
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (isExiting) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        triggerExit('skip');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, isExiting, triggerExit]);

  const handleTouchStart = (event) => {
    if (isExiting) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
    if (isExiting) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;

    const touch = event.changedTouches?.[0];
    if (!touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy)) return;

    if (dx < 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  const enterClass = direction === 'prev' ? 'onboarding-enter-prev' : 'onboarding-enter-next';
  const exitClass =
    exitType === 'start'
      ? 'onboarding-exit-start pointer-events-none'
      : exitType === 'skip'
        ? 'onboarding-exit-skip pointer-events-none'
        : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn sử dụng ứng dụng ôn thi V-SAT"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-study-canvas select-none dark:bg-slate-950 ${exitClass}`}
    >
      {/* Top Bar: Step counter + Skip button */}
      <header className="flex shrink-0 items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-2">
        <span className="inline-flex items-center rounded-xl border-2 border-[#E2E8F0] bg-white px-3 py-1 text-xs font-black tabular-nums text-[#475569] shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          {step + 1} / {totalSteps}
        </span>

        {!isLastStep ? (
          <button
            type="button"
            data-sound="back"
            disabled={isExiting}
            onClick={() => triggerExit('skip')}
            className="inline-flex h-9 items-center justify-center rounded-xl border-2 border-[#E2E8F0] bg-white px-3.5 text-xs font-extrabold text-[#64748B] transition-colors hover:border-[#CBD5E1] hover:text-[#3C3C3C] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
          >
            Bỏ qua
          </button>
        ) : (
          <span aria-hidden="true" className="h-9" />
        )}
      </header>

      {/* Main Content: Vector Illustration (top) + Staggered Centered Text (bottom) */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 py-2">
        <div
          key={`illus-${step}`}
          className={`flex min-h-0 flex-1 items-center justify-center ${enterClass}`}
        >
          <CurrentIllustration />
        </div>

        <div
          key={`text-${step}`}
          className={`shrink-0 space-y-2.5 text-center ${enterClass} onboarding-stagger`}
        >
          <h2 className="text-xl font-black tracking-tight text-[#1E293B] dark:text-slate-100">
            {currentFrame.title}
          </h2>
          <p className="mx-auto max-w-xs text-sm font-semibold leading-relaxed text-[#64748B] dark:text-slate-400">
            {currentFrame.description}
          </p>
        </div>
      </div>

      {/* Footer Controls: Pagination Dots + Back / Next / Start Now */}
      <footer className="shrink-0 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4">
          {/* Pagination Dots */}
          <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Các bước hướng dẫn">
            {ONBOARDING_FRAMES.map((frame, index) => {
              const isActive = index === step;
              return (
                <button
                  key={frame.id}
                  type="button"
                  data-sound="tick"
                  disabled={isExiting}
                  onClick={() => handleJumpToStep(index)}
                  aria-label={`Chuyển tới bước ${index + 1}`}
                  aria-current={isActive ? 'step' : undefined}
                  className={`h-2.5 rounded-full transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'w-7 bg-[#1CB0F6]'
                      : 'w-2.5 bg-[#CBD5E1] hover:bg-[#94A3B8] dark:bg-slate-700 dark:hover:bg-slate-500'
                  }`}
                />
              );
            })}
          </div>

          {/* Navigation Buttons */}
          <div className="flex w-full items-center justify-between gap-3">
            {!isFirstStep ? (
              <button
                type="button"
                data-sound="back"
                disabled={isExiting}
                onClick={handlePrev}
                className="btn-3d btn-3d-white inline-flex h-12 min-w-[116px] items-center justify-center gap-1.5 rounded-2xl px-4 text-sm font-extrabold text-[#475569] disabled:opacity-60 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>Quay lại</span>
              </button>
            ) : (
              <span aria-hidden="true" className="min-w-[116px]" />
            )}

            {!isLastStep ? (
              <button
                type="button"
                data-sound="nav"
                disabled={isExiting}
                onClick={handleNext}
                className="btn-3d btn-3d-blue inline-flex h-12 min-w-[140px] items-center justify-center gap-1.5 rounded-2xl px-5 text-sm font-extrabold disabled:opacity-60 cursor-pointer"
              >
                <span>Tiếp theo</span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              </button>
            ) : (
              <button
                type="button"
                data-sound="magic"
                disabled={isExiting}
                onClick={() => triggerExit('start')}
                className={`btn-3d btn-3d-green group inline-flex h-12 min-w-[168px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-black transition-all duration-200 cursor-pointer ${
                  exitType === 'start' ? 'scale-95 brightness-110 shadow-lg' : ''
                }`}
              >
                <span>Bắt đầu ngay</span>
                <ArrowRight
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    exitType === 'start' ? 'translate-x-1.5' : 'group-active:translate-x-0.5'
                  }`}
                  strokeWidth={2.7}
                />
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
