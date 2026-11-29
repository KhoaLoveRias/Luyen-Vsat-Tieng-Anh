import { useEffect, useState } from 'react';
import { BookOpen, Check, CheckCircle2, Layers, ListChecks, RotateCcw } from 'lucide-react';
import { getDailyTaskProgress } from '../utils/dailyTask';
import { isTypingElement } from '../utils/keyboardPractice';

const DEFAULT_OPTIONS = [
  {
    type: 'vocab',
    title: 'Từ Vựng',
    countLabel: '10 từ vựng ngẫu nhiên',
    listHeading: 'Danh sách Từ Vựng hôm nay',
    confirmText: 'Bạn có muốn chọn Từ vựng để ghim vào daily task?',
  },
  {
    type: 'phrasal',
    title: 'Phrasal Verb',
    countLabel: '5 cụm động từ ngẫu nhiên',
    listHeading: 'Danh sách Phrasal Verb hôm nay',
    confirmText: 'Bạn có muốn chọn Phrasal verb để ghim vào daily task?',
  },
];

export default function DailyTaskView({
  dailyTask,
  isCompleting = false,
  subjectConfig = null,
  shortcutsBlocked = false,
  onPinTask,
  onToggleItem,
  onCancelTask,
  displayName = 'Bạn',
}) {
  const [pendingType, setPendingType] = useState(null);
  const progress = getDailyTaskProgress(dailyTask);
  const hasPinnedTask = Boolean(dailyTask);
  const options = subjectConfig?.dailyTaskMeta?.options || DEFAULT_OPTIONS;
  const primaryOpt = options[0] || DEFAULT_OPTIONS[0];
  const secondaryOpt = options[1] || DEFAULT_OPTIONS[1];
  const isPrimaryTask = dailyTask?.type === primaryOpt.type;
  const activeOption = isPrimaryTask ? primaryOpt : secondaryOpt;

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

  // Keyboard shortcuts for Daily Task checklist (1-9 / A-D to toggle item, Enter to toggle next unchecked)
  useEffect(() => {
    if (!hasPinnedTask || isCompleting || pendingType || shortcutsBlocked) return undefined;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingElement(document.activeElement)) return;

      const items = dailyTask?.items || [];
      if (items.length === 0) return;

      const key = String(event.key || '');
      const lower = key.toLowerCase();

      if (key === 'Enter') {
        const nextUnchecked = items.find((item) => !dailyTask.checkedIds.includes(item.id));
        if (nextUnchecked) {
          event.preventDefault();
          onToggleItem?.(nextUnchecked.id);
        }
        return;
      }

      let idx = -1;
      if (/^[1-9]$/.test(key)) {
        idx = Number(key) - 1;
      } else if (lower === 'a' || lower === 'b' || lower === 'c' || lower === 'd') {
        idx = { a: 0, b: 1, c: 2, d: 3 }[lower];
      }

      if (idx >= 0 && idx < items.length) {
        event.preventDefault();
        onToggleItem?.(items[idx].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasPinnedTask, isCompleting, pendingType, shortcutsBlocked, dailyTask, onToggleItem]);

  const pendingOption = options.find((opt) => opt.type === pendingType);
  const confirmText =
    pendingOption?.confirmText ||
    `Bạn có muốn chọn ${pendingOption?.title || 'mục này'} để ghim vào daily task?`;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] w-full max-w-4xl flex-col gap-6 lg:min-h-0 lg:gap-0">
      {/* Top Daily Task Progress Card */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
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
                    <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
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
        <div className="flex flex-1 flex-col justify-center py-2 sm:py-4 lg:mt-6 lg:block lg:flex-none lg:justify-start lg:py-0">
          <div className="my-auto grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:my-0 lg:gap-8">
            <button
              type="button"
              onClick={() => setPendingType(primaryOpt.type)}
              className="card-3d-interactive relative flex aspect-square min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-3xl p-8 text-center hover:border-[#FF9600] sm:min-h-[300px] sm:border-b-8 sm:active:translate-y-[3px] sm:active:border-b-4 lg:min-h-[350px]"
            >
              <div className="icon-3d mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600] lg:h-24 lg:w-24">
                <BookOpen className="h-10 w-10 lg:h-12 lg:w-12" strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-extrabold text-[#3C3C3C] lg:text-3xl">
                {primaryOpt.title}
              </span>
              <span className="mt-2 text-sm font-bold text-[#777777] lg:text-base">
                {primaryOpt.countLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPendingType(secondaryOpt.type)}
              className="card-3d-interactive relative flex aspect-square min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-3xl p-8 text-center hover:border-[#FF9600] sm:min-h-[300px] sm:border-b-8 sm:active:translate-y-[3px] sm:active:border-b-4 lg:min-h-[350px]"
            >
              <div className="icon-3d mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] lg:h-24 lg:w-24">
                <Layers className="h-10 w-10 lg:h-12 lg:w-12" strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-extrabold text-[#3C3C3C] lg:text-3xl">
                {secondaryOpt.title}
              </span>
              <span className="mt-2 text-sm font-bold text-[#777777] lg:text-base">
                {secondaryOpt.countLabel}
              </span>
            </button>
          </div>
        </div>
      ) : (
        /* Pinned State: Full Enlarged Gamified 3D Checklist Board */
        <section className="card-3d w-full rounded-3xl p-5 sm:border-b-8 sm:p-6 lg:mt-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#F0F0F0] pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  isPrimaryTask
                    ? 'border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]'
                    : 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                }`}
              >
                {isPrimaryTask ? (
                  <BookOpen className="h-5 w-5" strokeWidth={2.5} />
                ) : (
                  <Layers className="h-5 w-5" strokeWidth={2.5} />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-black text-[#3C3C3C] sm:text-xl">
                  {activeOption.listHeading}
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
              data-sound="back"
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
              <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {dailyTask.items.map((item, idx) => {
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
                        ? 'animate-answer-pop border-[#46A302] bg-[#58CC02] text-white'
                        : 'border-[#D4D4D4] bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="hidden rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#9CA3AF] lg:inline-block">
                        {idx + 1}
                      </span>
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
                              : isPrimaryTask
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

          <p className="mt-4 hidden text-right text-[11px] font-bold text-[#9CA3AF] lg:block">
            Phím tắt: 1–{Math.min(9, dailyTask.items.length)} đánh dấu thẻ • Enter đánh dấu thẻ tiếp theo
          </p>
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
                data-sound="back"
                onClick={() => setPendingType(null)}
                className="h-11 rounded-xl btn-3d btn-3d-white px-4 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                data-sound="success"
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
