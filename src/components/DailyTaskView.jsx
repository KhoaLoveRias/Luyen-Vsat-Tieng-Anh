import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Layers, ListChecks } from 'lucide-react';
import { getDailyTaskProgress } from '../utils/dailyTask';

export default function DailyTaskView({
  dailyTask,
  dailyStats,
  isCompleting = false,
  onPinTask,
  onOpenChecklist,
}) {
  const [pendingType, setPendingType] = useState(null);
  const progress = getDailyTaskProgress(dailyTask);
  const hasPinnedTask = Boolean(dailyTask);

  useEffect(() => {
    if (!pendingType) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPendingType(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingType]);

  const confirmText =
    pendingType === 'vocab'
      ? 'Bạn có muốn chọn Từ vựng để ghim vào daily task?'
      : 'Bạn có muốn chọn Phrasal verb để ghim vào daily task?';

  return (
    <div className="flex min-h-[calc(100vh-5.5rem)] flex-col gap-5">
      {/* Top Daily Task Progress Card */}
      <section className="rounded-2xl border-2 border-[#E5E5E5] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
              <ListChecks className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black text-[#3C3C3C] sm:text-lg">
                Tiến độ Daily Task
              </h1>
              <p className="mt-0.5 text-xs font-bold text-[#777777] sm:text-sm">
                {isCompleting ? (
                  <span className="inline-flex items-center gap-1.5 text-[#46A302]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#58CC02]" strokeWidth={2.5} />
                    <span>Tuyệt vời! Bạn đã hoàn thành 100% nhiệm vụ hôm nay!</span>
                  </span>
                ) : hasPinnedTask ? (
                  `Đang ghim: ${dailyTask.title} (${progress.checkedCount}/${progress.totalCount} mục)`
                ) : (
                  'Chưa ghim nhiệm vụ nào — chọn 1 trong 2 mục bên dưới để bắt đầu'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasPinnedTask && (
              <button
                type="button"
                onClick={onOpenChecklist}
                className="inline-flex items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-2.5 py-1 text-xs text-[#CC7700] cursor-pointer"
              >
                <ListChecks className="h-3.5 w-3.5 text-[#FF9600]" />
                <span>Mở checklist</span>
              </button>
            )}
            <span
              className={`rounded-xl border-2 px-3 py-1 text-xs font-black sm:text-sm ${
                hasPinnedTask
                  ? 'border-[#FFC800] bg-[#FFF4E0] text-[#FF9600]'
                  : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#9CA3AF]'
              }`}
            >
              {progress.percent}/100%
            </span>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tiến độ Daily Task"
          className="mt-3.5 h-4 w-full overflow-hidden rounded-full bg-[#E5E5E5] p-0.5"
        >
          {hasPinnedTask && (
            <div
              className="daily-progress-flow h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress.percent}%` }}
            />
          )}
        </div>
      </section>

      {/* Centered 2 Large Square Tactile 3D Cards */}
      <div className="flex flex-1 flex-col justify-center py-2 sm:py-6">
        <div className="mx-auto my-auto grid w-full max-w-xl grid-cols-1 gap-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setPendingType('vocab')}
            className={`relative aspect-square min-h-[200px] sm:min-h-[240px] rounded-3xl border-2 border-b-8 bg-white hover:border-[#FF9600] active:translate-y-[3px] active:border-b-4 transition-all flex flex-col items-center justify-center p-6 cursor-pointer text-center ${
              dailyTask?.type === 'vocab'
                ? 'border-[#FFCF80] ring-2 ring-[#FFF0CC]'
                : 'border-[#E5E5E5]'
            }`}
          >
            {dailyTask?.type === 'vocab' && (
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border border-[#FFC800] bg-[#FFF0CC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#CC7700]">
                <CheckCircle2 className="h-3 w-3" />
                Đang ghim
              </span>
            )}
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600] sm:h-20 sm:w-20">
              <BookOpen className="h-8 w-8 sm:h-10 sm:w-10" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-black text-[#3C3C3C] sm:text-2xl">Từ Vựng</span>
            <span className="mt-1.5 text-xs font-bold text-[#777777] sm:text-sm">
              10 từ vựng ngẫu nhiên
            </span>
            {dailyStats && (
              <span className="mt-2 rounded-full border border-[#FFE0A6] bg-[#FFF9EB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#CC7700]">
                {dailyStats.vocabLearned > 0
                  ? `Đã học ${dailyStats.vocabLearned}/${dailyStats.vocabTotal} từ`
                  : `Kho ${dailyStats.vocabTotal} từ V-SAT`}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPendingType('phrasal')}
            className={`relative aspect-square min-h-[200px] sm:min-h-[240px] rounded-3xl border-2 border-b-8 bg-white hover:border-[#FF9600] active:translate-y-[3px] active:border-b-4 transition-all flex flex-col items-center justify-center p-6 cursor-pointer text-center ${
              dailyTask?.type === 'phrasal'
                ? 'border-[#FFCF80] ring-2 ring-[#FFF0CC]'
                : 'border-[#E5E5E5]'
            }`}
          >
            {dailyTask?.type === 'phrasal' && (
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border border-[#FFC800] bg-[#FFF0CC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#CC7700]">
                <CheckCircle2 className="h-3 w-3" />
                Đang ghim
              </span>
            )}
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] sm:h-20 sm:w-20">
              <Layers className="h-8 w-8 sm:h-10 sm:w-10" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-black text-[#3C3C3C] sm:text-2xl">Phrasal Verb</span>
            <span className="mt-1.5 text-xs font-bold text-[#777777] sm:text-sm">
              5 cụm động từ ngẫu nhiên
            </span>
            {dailyStats && (
              <span className="mt-2 rounded-full border border-[#B8E6FE] bg-[#F2FAFF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1899D6]">
                {dailyStats.phrasalLearned > 0
                  ? `Đã học ${dailyStats.phrasalLearned}/${dailyStats.phrasalTotal} cụm`
                  : `Kho ${dailyStats.phrasalTotal} cụm V-SAT`}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Confirmation Popup Modal */}
      {pendingType && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="daily-task-confirm-title"
          onClick={() => setPendingType(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
              <ListChecks className="h-6 w-6" />
            </div>

            <h2
              id="daily-task-confirm-title"
              className="text-base font-black leading-snug text-[#3C3C3C]"
            >
              {confirmText}
            </h2>

            {hasPinnedTask && (
              <p className="mt-2 text-xs font-semibold text-[#777777]">
                Nhiệm vụ đang ghim hiện tại sẽ được thay thế bằng bộ mới.
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingType(null)}
                className="h-11 rounded-xl btn-3d btn-3d-white px-4 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onPinTask?.(pendingType);
                  setPendingType(null);
                }}
                className="h-11 rounded-xl btn-3d btn-3d-orange px-4 text-sm cursor-pointer"
              >
                Ghim task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
