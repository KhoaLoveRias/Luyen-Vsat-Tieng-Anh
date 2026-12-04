import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';

const ONBOARDING_FRAMES = [
  {
    id: 1,
    image: '/onboarding/frame-1.png',
    title: 'Chào mừng đến với V-SAT Practice',
    description:
      'Ứng dụng ôn thi V-SAT toàn diện với giao diện trực quan, luyện tập theo từng phần, thi thử tính giờ và đồng bộ tiến độ đám mây.',
  },
  {
    id: 2,
    image: '/onboarding/frame-2.png',
    title: 'Kho hơn 800+ đề cho 8 môn học',
    description:
      'Đầy đủ 8 môn Toán, Ngữ văn, Tiếng Anh, Vật lí, Hóa học, Sinh học, Lịch sử và Địa lí — dễ dàng xem đề, luyện tập và tải file PDF gốc.',
  },
  {
    id: 3,
    image: '/onboarding/frame-3.png',
    title: 'Tra cứu thông tin & điểm chuẩn đại học',
    description:
      'Tìm nhanh danh sách các trường đại học xét tuyển điểm thi V-SAT theo khu vực Nam, Bắc, Trung cùng thông tin tuyển sinh chi tiết.',
  },
  {
    id: 4,
    image: '/onboarding/frame-4.png',
    title: 'Lịch thi V-SAT sắp tới & luyện lại câu sai',
    description:
      'Theo dõi sát lộ trình 7 đợt thi V-SAT trong năm, đồng thời hệ thống tự lưu câu làm sai để bạn ôn tập lại hiệu quả hơn.',
  },
];

export default function OnboardingTour({ onClose }) {
  const [step, setStep] = useState(0);
  const [loadedImages, setLoadedImages] = useState({});
  const [failedImages, setFailedImages] = useState({});
  const touchStartRef = useRef(null);

  const totalSteps = ONBOARDING_FRAMES.length;
  const currentFrame = ONBOARDING_FRAMES[step];
  const isFirstStep = step === 0;
  const isLastStep = step === totalSteps - 1;

  const handleClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  const handlePrev = useCallback(() => {
    setStep((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  const handleNext = useCallback(() => {
    setStep((prev) => (prev < totalSteps - 1 ? prev + 1 : prev));
  }, [totalSteps]);

  // Lock document & body scroll while tour is mounted
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  // Keyboard navigation: ArrowLeft, ArrowRight, Escape
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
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
  }, [handleClose, handleNext, handlePrev]);

  const handleTouchStart = (event) => {
    const touch = event.touches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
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

  const isCurrentLoaded = Boolean(loadedImages[currentFrame.image]);
  const isCurrentFailed = Boolean(failedImages[currentFrame.image]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn sử dụng ứng dụng ôn thi V-SAT"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-study-canvas select-none dark:bg-slate-950"
    >
      {/* Top Bar: Step counter + Skip button */}
      <header className="flex shrink-0 items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-1 sm:px-8 sm:pt-5 sm:pb-2">
        <span className="inline-flex items-center rounded-xl border-2 border-[#E2E8F0] bg-white px-3 py-1 text-xs font-black tabular-nums text-[#475569] shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          {step + 1} / {totalSteps}
        </span>

        {!isLastStep ? (
          <button
            type="button"
            data-sound="back"
            onClick={handleClose}
            className="inline-flex h-9 items-center justify-center rounded-xl border-2 border-[#E2E8F0] bg-white px-3.5 text-xs font-extrabold text-[#64748B] transition-colors hover:border-[#CBD5E1] hover:text-[#3C3C3C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer sm:text-sm"
          >
            Bỏ qua
          </button>
        ) : (
          <span aria-hidden="true" className="h-9" />
        )}
      </header>

      {/* Main Content: Authentic Screenshot Frame (top) + Centered Text (below) */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-between gap-3 px-4 py-1 sm:gap-4 sm:px-8 sm:py-2">
        {/* Image Frame (scales flexibly inside remaining height) */}
        <div className="flex min-h-0 w-full max-w-4xl flex-1 items-center justify-center">
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F1F5F9] p-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:rounded-3xl sm:p-2">
            {(!isCurrentLoaded || isCurrentFailed) && (
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 sm:rounded-2xl"
              />
            )}

            {!isCurrentFailed && (
              <img
                key={currentFrame.image}
                src={currentFrame.image}
                alt={currentFrame.title}
                draggable={false}
                onLoad={() =>
                  setLoadedImages((prev) =>
                    prev[currentFrame.image] ? prev : { ...prev, [currentFrame.image]: true }
                  )
                }
                onError={() =>
                  setFailedImages((prev) =>
                    prev[currentFrame.image] ? prev : { ...prev, [currentFrame.image]: true }
                  )
                }
                className={`relative z-10 h-full w-full rounded-xl object-contain transition-opacity duration-200 sm:rounded-2xl ${
                  isCurrentLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
          </div>
        </div>

        {/* Title & Concise Description */}
        <div className="shrink-0 space-y-1.5 px-2 text-center sm:space-y-2">
          <h2 className="text-lg font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:text-2xl">
            {currentFrame.title}
          </h2>
          <p className="mx-auto max-w-xl text-xs font-semibold leading-relaxed text-[#64748B] dark:text-slate-400 sm:text-sm lg:text-base">
            {currentFrame.description}
          </p>
        </div>
      </div>

      {/* Footer Controls: Pagination Dots + Back / Next / Start Now */}
      <footer className="shrink-0 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-3 sm:pb-6">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-3 sm:gap-4">
          {/* Pagination Dots */}
          <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Các bước hướng dẫn">
            {ONBOARDING_FRAMES.map((frame, index) => {
              const isActive = index === step;
              return (
                <button
                  key={frame.id}
                  type="button"
                  data-sound="tick"
                  onClick={() => setStep(index)}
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
                onClick={handlePrev}
                className="btn-3d btn-3d-white inline-flex h-11 min-w-[112px] items-center justify-center gap-1.5 rounded-2xl px-4 text-sm font-extrabold text-[#475569] cursor-pointer sm:h-12 sm:min-w-[132px]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>Quay lại</span>
              </button>
            ) : (
              <span aria-hidden="true" className="min-w-[112px] sm:min-w-[132px]" />
            )}

            {!isLastStep ? (
              <button
                type="button"
                data-sound="nav"
                onClick={handleNext}
                className="btn-3d btn-3d-blue inline-flex h-11 min-w-[136px] items-center justify-center gap-1.5 rounded-2xl px-5 text-sm font-extrabold cursor-pointer sm:h-12 sm:min-w-[152px]"
              >
                <span>Tiếp theo</span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              </button>
            ) : (
              <button
                type="button"
                data-sound="magic"
                onClick={handleClose}
                className="btn-3d btn-3d-green inline-flex h-11 min-w-[160px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-black cursor-pointer sm:h-12 sm:min-w-[180px]"
              >
                <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>Bắt đầu ngay</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
