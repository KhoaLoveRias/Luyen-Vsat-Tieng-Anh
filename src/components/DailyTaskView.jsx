import { useEffect, useState } from 'react';
import { BookOpen, Check, CheckCircle2, Layers, ListChecks, RotateCcw } from 'lucide-react';
import { getDailyTaskProgress } from '../utils/dailyTask';

export default function DailyTaskView({
  dailyTask,
  dailyStats,
  isCompleting = false,
  onPinTask,
  onToggleItem,
  onCancelTask,
}) {
  const [pendingType, setPendingType] = useState(null);
  const progress = getDailyTaskProgress(dailyTask);
  const hasPinnedTask = Boolean(dailyTask);
  const isVocabTask = dailyTask?.type === 'vocab';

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
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] w-full max-w-4xl flex-col gap-6">
      {/* Top Daily Task Progress Card */}
      <section className="rounded-2xl border-2 border-[#E5E5E5] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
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
                  `Đang thực hiện: ${dailyTask.title} (${progress.checkedCount}/${progress.totalCount} mục)`
                ) : (
                  'Chưa ghim nhiệm vụ nào — chọn 1 trong 2 mục bên dưới để bắt đầu'
                )}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-xl border-2 px-3 py-1 text-xs font-black sm:text-sm ${
              hasPinnedTask
                ? 'border-[#FFC800] bg-[#FFF4E0] text-[#FF9600]'
                : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#9CA3AF]'
            }`}
          >
            {progress.percent}/100%
          </span>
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

      {!hasPinnedTask ? (
        /* Unpinned State: Enlarged 2 Square Tactile 3D Cards */
        <div className="flex flex-1 flex-col justify-center py-2 sm:py-4">
          <div className="my-auto grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:gap-8">
            <button
              type="button"
              onClick={() => setPendingType('vocab')}
              className="relative flex aspect-square min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-b-8 border-[#E5E5E5] bg-white p-8 text-center transition-all hover:border-[#FF9600] active:translate-y-[3px] active:border-b-4 sm:min-h-[300px] lg:min-h-[350px]"
            >
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600] lg:h-24 lg:w-24">
                <BookOpen className="h-10 w-10 lg:h-12 lg:w-12" strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-extrabold text-[#3C3C3C] lg:text-3xl">Từ Vựng</span>
              <span className="mt-2 text-sm font-bold text-[#777777] lg:text-base">
                10 từ vựng ngẫu nhiên
              </span>
              {dailyStats && (
                <span className="mt-3 rounded-full border border-[#FFE0A6] bg-[#FFF9EB] px-3.5 py-1 text-xs font-extrabold text-[#CC7700] lg:text-sm">
                  {dailyStats.vocabLearned > 0
                    ? `Đã học ${dailyStats.vocabLearned}/${dailyStats.vocabTotal} từ`
                    : `Kho ${dailyStats.vocabTotal} từ V-SAT`}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPendingType('phrasal')}
              className="relative flex aspect-square min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-b-8 border-[#E5E5E5] bg-white p-8 text-center transition-all hover:border-[#FF9600] active:translate-y-[3px] active:border-b-4 sm:min-h-[300px] lg:min-h-[350px]"
            >
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] lg:h-24 lg:w-24">
                <Layers className="h-10 w-10 lg:h-12 lg:w-12" strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-extrabold text-[#3C3C3C] lg:text-3xl">
                Phrasal Verb
              </span>
              <span className="mt-2 text-sm font-bold text-[#777777] lg:text-base">
                5 cụm động từ ngẫu nhiên
              </span>
              {dailyStats && (
                <span className="mt-3 rounded-full border border-[#B8E6FE] bg-[#F2FAFF] px-3.5 py-1 text-xs font-extrabold text-[#1899D6] lg:text-sm">
                  {dailyStats.phrasalLearned > 0
                    ? `Đã học ${dailyStats.phrasalLearned}/${dailyStats.phrasalTotal} cụm`
                    : `Kho ${dailyStats.phrasalTotal} cụm V-SAT`}
                </span>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Pinned State: Full Enlarged Gamified 3D Checklist Board */
        <section className="w-full rounded-3xl border-2 border-[#E5E5E5] border-b-8 bg-white p-5 sm:p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#F0F0F0] pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 ${
                  isVocabTask
                    ? 'border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]'
                    : 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                }`}
              >
                {isVocabTask ? (
                  <BookOpen className="h-5 w-5" strokeWidth={2.5} />
                ) : (
                  <Layers className="h-5 w-5" strokeWidth={2.5} />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-black text-[#3C3C3C] sm:text-xl">
                  {isVocabTask ? 'Danh sách Từ Vựng hôm nay' : 'Danh sách Phrasal Verb hôm nay'}
                </h2>
                <p className="text-xs font-bold text-[#777777] sm:text-sm">
                  Đã hoàn thành{' '}
                  <span className="font-black text-[#FF9600]">
                    {progress.checkedCount}/{progress.totalCount}
                  </span>{' '}
                  mục • Bấm vào thẻ để đánh dấu đã học
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isCompleting}
              onClick={() => onCancelTask?.()}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3 text-xs text-[#777777] hover:text-[#3C3C3C] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>Đổi task / Hủy</span>
            </button>
          </div>

          {isCompleting && (
            <div className="mt-5 flex items-center justify-center gap-2.5 rounded-2xl border-2 border-[#89E219] bg-[#D7FFB8] px-4 py-3 text-sm font-black text-[#46A302] sm:text-base">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#58CC02]" strokeWidth={2.5} />
              <span>Tuyệt vời! Bạn đã hoàn thành 100/100% Daily Task!</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {dailyTask.items.map((item) => {
              const isChecked = dailyTask.checkedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-3.5 rounded-2xl border-2 border-b-4 p-4 transition-all cursor-pointer ${
                    isChecked
                      ? 'border-[#89E219] bg-[#F1FBE8]'
                      : 'border-[#E5E5E5] bg-white hover:border-[#FFCF80] hover:bg-[#FFFDF8]'
                  } ${isCompleting ? 'pointer-events-none opacity-85' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={isCompleting}
                    onChange={() => onToggleItem?.(item.id)}
                    className="sr-only"
                  />

                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-b-4 transition-all ${
                      isChecked
                        ? 'border-[#46A302] bg-[#58CC02] text-white'
                        : 'border-[#D4D4D4] bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span
                        className={`text-base font-black leading-snug sm:text-lg ${
                          isChecked ? 'line-through text-gray-400' : 'text-[#3C3C3C]'
                        }`}
                      >
                        {item.term}
                      </span>
                      {item.pos && (
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                            isChecked
                              ? 'bg-white/80 text-gray-400'
                              : isVocabTask
                                ? 'bg-[#FFF4E0] text-[#CC7700]'
                                : 'bg-[#DDF4FF] text-[#1899D6]'
                          }`}
                        >
                          {item.pos}
                        </span>
                      )}
                      {item.ipa && (
                        <span
                          className={`font-mono text-xs ${
                            isChecked ? 'text-gray-400' : 'text-[#777777]'
                          }`}
                        >
                          {item.ipa}
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-sm font-bold leading-snug ${
                        isChecked ? 'text-gray-400' : 'text-[#3C3C3C]'
                      }`}
                    >
                      {item.meaning}
                    </p>

                    {item.usage && (
                      <p
                        className={`text-xs font-semibold leading-relaxed ${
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
        </section>
      )}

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
              <ListChecks className="h-6 w-6" strokeWidth={2.5} />
            </div>

            <h2
              id="daily-task-confirm-title"
              className="text-base font-black leading-snug text-[#3C3C3C]"
            >
              {confirmText}
            </h2>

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
