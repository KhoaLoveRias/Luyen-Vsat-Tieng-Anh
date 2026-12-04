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
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import LicensePricingContact from './LicensePricingContact';

function IntroIllustration() {
  return (
    <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
      {/* Soft single-hue academic halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-40 w-40 rounded-full bg-[#1D4ED8]/10 blur-2xl dark:bg-blue-500/15"
      />

      {/* Concentric minimal ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="absolute inset-0 h-full w-full text-slate-200 dark:text-slate-700/70"
        fill="none"
      >
        <circle cx="110" cy="110" r="88" stroke="currentColor" strokeWidth="1.25" strokeDasharray="5 7" />
        <circle cx="110" cy="110" r="64" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      </svg>

      {/* Main emblem card */}
      <div className="relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/80 dark:text-blue-400">
          <GraduationCap className="h-8 w-8" strokeWidth={1.9} />
        </div>
        <span className="mt-1.5 text-[10px] font-bold tracking-widest text-[#1D4ED8] uppercase dark:text-blue-400">
          V-SAT
        </span>
      </div>

      {/* Floating ambient badges */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-5 right-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#1D4ED8] shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
      >
        <Sparkles className="h-4 w-4" strokeWidth={2.2} />
      </div>

      <div
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-6 left-4 flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <Award className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.4} />
        <span>Thi thử bấm giờ</span>
      </div>

      <span
        aria-hidden="true"
        className="onboarding-float absolute bottom-12 right-7 h-2 w-2 rounded-full bg-[#1D4ED8]/70"
      />
    </div>
  );
}

function ExamBankIllustration() {
  return (
    <div className="relative flex h-56 w-64 items-center justify-center sm:h-64 sm:w-72">
      {/* Soft single-hue academic halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-40 w-44 rounded-full bg-[#1D4ED8]/10 blur-2xl dark:bg-blue-500/15"
      />

      {/* Layered stacked cards */}
      <div
        aria-hidden="true"
        className="absolute h-36 w-44 -rotate-6 rounded-2xl border border-slate-200 bg-slate-50 shadow-xs dark:border-slate-700 dark:bg-slate-800/70"
      />
      <div
        aria-hidden="true"
        className="absolute h-36 w-44 rotate-6 rounded-2xl border border-blue-200 bg-blue-50/70 shadow-xs dark:border-blue-800/60 dark:bg-slate-800/80"
      />

      {/* Foreground 4-subject grid card */}
      <div className="relative z-10 grid h-36 w-44 grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/70 dark:text-blue-400">
          <Languages className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <BookOpen className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
          <Calculator className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
          <Atom className="h-5 w-5" strokeWidth={2} />
        </div>
      </div>

      {/* Floating pills */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-4 right-2 z-20 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-bold tabular-nums text-[#1D4ED8] shadow-xs dark:border-blue-500/40 dark:bg-slate-900 dark:text-blue-400"
      >
        800+ Đề
      </div>

      <div
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-4 left-2 z-20 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold tabular-nums text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        8 Môn thi
      </div>
    </div>
  );
}

function UniversityLookupIllustration() {
  return (
    <div className="relative flex h-56 w-64 items-center justify-center sm:h-64 sm:w-72">
      {/* Soft single-hue academic halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-40 w-44 rounded-full bg-[#1D4ED8]/10 blur-2xl dark:bg-blue-500/15"
      />

      {/* Main university + bar chart card */}
      <div className="relative z-10 flex w-48 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/70 dark:text-blue-400">
            <Landmark className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Search className="h-4 w-4" strokeWidth={2.2} />
          </div>
        </div>

        {/* Minimal ascending bar chart */}
        <svg viewBox="0 0 156 54" className="h-14 w-full" fill="none" aria-hidden="true">
          <line x1="4" y1="50" x2="152" y2="50" stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="14" y="30" width="22" height="18" rx="5" className="fill-slate-200 dark:fill-slate-700" />
          <rect x="48" y="22" width="22" height="26" rx="5" className="fill-blue-200 dark:fill-blue-900" />
          <rect x="82" y="14" width="22" height="34" rx="5" className="fill-blue-400 dark:fill-blue-600" />
          <rect x="116" y="6" width="22" height="42" rx="5" className="fill-[#1D4ED8] dark:fill-blue-400" />
        </svg>
      </div>

      {/* Floating cutoff pill */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-4 right-1 z-20 rounded-full border border-blue-200 bg-white px-3 py-1 text-[11px] font-bold text-[#1D4ED8] shadow-xs dark:border-blue-500/40 dark:bg-slate-900 dark:text-blue-300"
      >
        Điểm chuẩn
      </div>

      <div
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-4 left-2 z-20 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold tabular-nums text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
      >
        16+ Trường ĐH
      </div>
    </div>
  );
}

function ScheduleReviewIllustration() {
  return (
    <div className="relative flex h-56 w-64 items-center justify-center sm:h-64 sm:w-72">
      {/* Soft single-hue academic halo */}
      <div
        aria-hidden="true"
        className="onboarding-halo absolute h-40 w-44 rounded-full bg-[#1D4ED8]/10 blur-2xl dark:bg-blue-500/15"
      />

      {/* Paired Calendar + Mistake Review Cards */}
      <div className="relative z-10 flex items-center gap-3">
        {/* Calendar Card */}
        <div className="flex h-32 w-28 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/70 dark:text-blue-400">
            <CalendarDays className="h-6 w-6" strokeWidth={2} />
          </div>
          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold tabular-nums text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            7 Đợt thi
          </span>
        </div>

        {/* Review Loop → Check Card */}
        <div className="flex h-32 w-28 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <RotateCcw className="h-5 w-5" strokeWidth={2.2} />
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.8} />
            </span>
          </div>
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
            Ôn câu sai
          </span>
        </div>
      </div>

      {/* Floating ambient dot & badge */}
      <div
        aria-hidden="true"
        className="onboarding-float absolute top-4 right-5 flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-600 shadow-xs dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-400"
      >
        <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
      </div>

      <span
        aria-hidden="true"
        className="onboarding-float-alt absolute bottom-6 left-7 h-2 w-2 rounded-full bg-[#1D4ED8]/70"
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
  {
    id: 5,
    type: 'pricing',
    title: 'Bảng giá gói ôn thi V-SAT',
    description:
      'Mở khóa toàn bộ kho đề, chấm tự luận & tra cứu điểm chuẩn',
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
  const isPricingFrame = currentFrame.type === 'pricing';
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
        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-bold tabular-nums text-slate-600 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          {step + 1} / {totalSteps}
        </span>

        {!isLastStep ? (
          <button
            type="button"
            data-sound="back"
            disabled={isExiting}
            onClick={() => triggerExit('skip')}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
          >
            Bỏ qua
          </button>
        ) : (
          <span aria-hidden="true" className="h-9" />
        )}
      </header>

      {/* Main Content: Vector Illustration (Frames 1-4) or Pricing & Contact (Frame 5) */}
      {isPricingFrame ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-5 py-2">
          <div
            key={`pricing-head-${step}`}
            className={`shrink-0 space-y-1.5 text-center ${enterClass}`}
          >
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>Gói bản quyền V-SAT</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {currentFrame.title}
            </h2>
            <p className="mx-auto max-w-xs text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400">
              {currentFrame.description}
            </p>
          </div>

          <div
            key={`pricing-body-${step}`}
            className={`w-full max-w-sm shrink-0 ${enterClass} onboarding-stagger`}
          >
            <LicensePricingContact compact />
          </div>
        </div>
      ) : (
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
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {currentFrame.title}
            </h2>
            <p className="mx-auto max-w-xs text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-400">
              {currentFrame.description}
            </p>
          </div>
        </div>
      )}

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
                  className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'w-7 bg-blue-600 dark:bg-blue-400'
                      : 'w-2 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700 dark:hover:bg-slate-500'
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
                className={`btn-3d btn-3d-blue group inline-flex h-12 min-w-[168px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-semibold shadow-sm transition-all duration-200 cursor-pointer ${
                  exitType === 'start' ? 'scale-95 brightness-110 shadow-md' : ''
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
