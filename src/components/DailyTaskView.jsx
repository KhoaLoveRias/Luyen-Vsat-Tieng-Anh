import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, CheckCircle2, ListChecks, Sparkles } from 'lucide-react';
import { getDailyTaskProgress } from '../utils/dailyTask';
import { isTypingElement } from '../utils/keyboardPractice';

export default function DailyTaskView({
  dailyTask,
  dailyBanksLoaded = true,
  isCompleting = false,
  subjectConfig = null,
  shortcutsBlocked = false,
  onToggleItem,
  displayName = 'Bạn',
}) {
  const [selectedId, setSelectedId] = useState(null);
  const items = useMemo(
    () => (Array.isArray(dailyTask?.items) ? dailyTask.items : []),
    [dailyTask]
  );
  const hasItems = items.length > 0;
  const progress = getDailyTaskProgress(dailyTask);
  const isDone = isCompleting || progress.isComplete;

  useEffect(() => {
    if (!hasItems) {
      setSelectedId(null);
      return;
    }
    setSelectedId((prev) => (prev && items.some((it) => it.id === prev) ? prev : items[0].id));
  }, [hasItems, items]);

  // Keyboard shortcuts for Daily Task checklist (1-9 to toggle item, Enter to toggle next unchecked)
  useEffect(() => {
    if (!hasItems || isCompleting || shortcutsBlocked) return undefined;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingElement(document.activeElement)) return;

      const key = String(event.key || '');
      if (key === 'Enter') {
        const nextUnchecked = items.find((item) => !dailyTask.checkedIds.includes(item.id));
        if (nextUnchecked) {
          event.preventDefault();
          setSelectedId(nextUnchecked.id);
          onToggleItem?.(nextUnchecked.id);
        }
        return;
      }

      if (/^[1-9]$/.test(key)) {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < items.length) {
          event.preventDefault();
          setSelectedId(items[idx].id);
          onToggleItem?.(items[idx].id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasItems, isCompleting, shortcutsBlocked, items, dailyTask, onToggleItem]);

  if (!dailyBanksLoaded) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <section className="card-3d flex min-h-[240px] flex-col items-center justify-center rounded-3xl p-8 text-center">
          <div className="icon-3d mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
            <ListChecks className="h-7 w-7 animate-pulse" strokeWidth={2.5} />
          </div>
          <p className="text-sm font-extrabold text-[#777777]">Đang tải nhiệm vụ hằng ngày...</p>
        </section>
      </div>
    );
  }

  if (!hasItems) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <section className="card-3d flex min-h-[280px] flex-col items-center justify-center rounded-3xl p-8 text-center sm:p-10">
          <div className="icon-3d mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
            <ListChecks className="h-8 w-8" strokeWidth={2.5} />
          </div>
          <h1 className="text-lg font-black text-[#3C3C3C] sm:text-xl">
            {subjectConfig?.dailyTaskMeta?.subtitle || `Nhiệm vụ hằng ngày • ${subjectConfig?.name || ''}`}
          </h1>
          <p className="mt-2 max-w-md text-sm font-bold leading-relaxed text-[#777777]">
            Hiện chưa có nhiệm vụ hằng ngày cho môn này — nội dung mới sẽ sớm được cập nhật.
          </p>
        </section>
      </div>
    );
  }

  const selectedItem = items.find((it) => it.id === selectedId) || items[0];
  const selectedIndex = items.findIndex((it) => it.id === selectedItem?.id);
  const selectedChecked = selectedItem ? dailyTask.checkedIds.includes(selectedItem.id) : false;
  const listHeading =
    subjectConfig?.dailyTaskMeta?.options?.[0]?.listHeading || 'Danh sách Daily Task hôm nay';
  const hasMultipleGroups = (dailyTask?.totalGroups || 1) > 1;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* Top Daily Task Progress Card */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
              <ListChecks className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-black text-[#3C3C3C] sm:text-lg">
                  Tiến độ Daily Task
                </h1>
                {hasMultipleGroups && (
                  <span className="rounded-lg border border-[#FFCF80] bg-[#FFF4E0] px-2 py-0.5 text-[11px] font-black text-[#CC7700]">
                    Đợt {(dailyTask.groupIndex || 0) + 1}/{dailyTask.totalGroups}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-bold text-[#777777] sm:text-sm">
                {isDone ? (
                  <span className="inline-flex items-center gap-1.5 text-[#46A302]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#58CC02]" strokeWidth={2.5} />
                    <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
                  </span>
                ) : (
                  `${dailyTask.title || 'Nhiệm vụ hôm nay'} (${progress.checkedCount}/${progress.totalCount} mục)`
                )}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-xl border-2 border-[#FFC800] bg-[#FFF4E0] px-3 py-1 text-xs font-black text-[#FF9600] sm:text-sm">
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
          <div
            className="daily-progress-flow h-full rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </section>

      {/* Main Checklist Board */}
      <section className="card-3d w-full rounded-3xl p-5 sm:border-b-8 sm:p-6 lg:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#F0F0F0] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
              <BookOpen className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black text-[#3C3C3C] sm:text-xl">{listHeading}</h2>
              <p className="text-xs font-bold text-[#777777] sm:text-sm">
                Đã hoàn thành{' '}
                <span className="font-black text-[#FF9600]">
                  {progress.checkedCount}/{progress.totalCount}
                </span>{' '}
                mục • Chọn thẻ để xem chi tiết hoặc tick để đánh dấu đã học
              </p>
            </div>
          </div>
        </div>

        {isDone && (
          <div className="mt-5 flex items-center justify-center gap-2.5 rounded-2xl border-2 border-[#89E219] bg-[#D7FFB8] px-4 py-3 text-sm font-black text-[#46A302] sm:text-base">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#58CC02]" strokeWidth={2.5} />
            <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item, idx) => {
            const isChecked = dailyTask.checkedIds.includes(item.id);
            const isSelected = selectedItem?.id === item.id;
            const badgeText = item.badge || item.pos || '';
            const phoneticText = item.phonetic || item.ipa || '';

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedId(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(item.id);
                  }
                }}
                className={`flex items-start gap-3.5 rounded-2xl border-2 border-b-4 p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? isChecked
                      ? 'border-[#58CC02] bg-[#E8FBD6] ring-2 ring-[#89E219]/40'
                      : 'border-[#FF9600] bg-[#FFF8EB] ring-2 ring-[#FFCF80]/60'
                    : isChecked
                      ? 'border-[#89E219] bg-[#F1FBE8]'
                      : 'border-[#E5E5E5] bg-white hover:border-[#FFCF80] hover:bg-[#FFFDF8]'
                }`}
              >
                <button
                  type="button"
                  aria-label={isChecked ? `Bỏ đánh dấu ${item.term}` : `Đánh dấu đã học ${item.term}`}
                  aria-pressed={isChecked}
                  disabled={isCompleting}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(item.id);
                    onToggleItem?.(item.id);
                  }}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-b-4 transition-all cursor-pointer disabled:cursor-not-allowed ${
                    isChecked
                      ? 'animate-answer-pop border-[#46A302] bg-[#58CC02] text-white'
                      : 'border-[#D4D4D4] bg-white text-transparent hover:border-[#FF9600]'
                  }`}
                >
                  <Check className="h-4 w-4" strokeWidth={3} />
                </button>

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
                    {badgeText && (
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                          isChecked
                            ? 'bg-white/80 text-gray-400'
                            : 'bg-[#FFF4E0] text-[#CC7700]'
                        }`}
                      >
                        {badgeText}
                      </span>
                    )}
                    {phoneticText && (
                      <span
                        className={`font-mono text-xs ${
                          isChecked ? 'text-gray-400' : 'text-[#777777]'
                        }`}
                      >
                        {phoneticText}
                      </span>
                    )}
                  </div>

                  {item.meaning && (
                    <p
                      className={`text-sm font-bold leading-snug whitespace-pre-line ${
                        isChecked ? 'text-gray-400' : 'text-[#3C3C3C]'
                      }`}
                    >
                      {item.meaning}
                    </p>
                  )}

                  {item.usage && (
                    <p
                      className={`text-xs font-semibold leading-relaxed whitespace-pre-line ${
                        isChecked ? 'text-gray-400' : 'text-[#777777]'
                      }`}
                    >
                      {item.usage}
                    </p>
                  )}

                  {item.example && (
                    <p
                      className={`text-xs italic leading-relaxed whitespace-pre-line ${
                        isChecked ? 'text-gray-400' : 'text-[#555555]'
                      }`}
                    >
                      VD: {item.example}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 hidden text-right text-[11px] font-bold text-[#9CA3AF] lg:block">
          Phím tắt: 1–{Math.min(9, items.length)} đánh dấu thẻ • Enter đánh dấu thẻ tiếp theo
        </p>
      </section>

      {/* Bottom Detail View Card */}
      {selectedItem && (
        <section className="card-3d rounded-3xl border-[#BAE6FD] bg-gradient-to-br from-white to-[#F8FAFC] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#F0F0F0] pb-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
                <Sparkles className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-wider text-[#9CA3AF]">
                  Chi tiết mục #{selectedIndex + 1}
                </p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-lg font-black text-[#3C3C3C] sm:text-xl">
                    {selectedItem.term}
                  </h3>
                  {(selectedItem.badge || selectedItem.pos) && (
                    <span className="rounded-lg bg-[#FFF4E0] px-2.5 py-0.5 text-xs font-extrabold text-[#CC7700]">
                      {selectedItem.badge || selectedItem.pos}
                    </span>
                  )}
                  {(selectedItem.phonetic || selectedItem.ipa) && (
                    <span className="font-mono text-xs font-semibold text-[#777777]">
                      {selectedItem.phonetic || selectedItem.ipa}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isCompleting}
              onClick={() => onToggleItem?.(selectedItem.id)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-black cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                selectedChecked
                  ? 'btn-3d btn-3d-green'
                  : 'btn-3d btn-3d-orange'
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
              <span>{selectedChecked ? 'Đã hoàn thành' : 'Đánh dấu đã học'}</span>
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {selectedItem.meaning && (
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-[#9CA3AF]">
                  Nghĩa / Nội dung cốt lõi
                </p>
                <p className="mt-0.5 text-sm font-bold leading-relaxed text-[#3C3C3C] whitespace-pre-line sm:text-base">
                  {selectedItem.meaning}
                </p>
              </div>
            )}

            {selectedItem.usage && (
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-[#9CA3AF]">
                  Cách dùng / Vận dụng
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-relaxed text-[#555555] whitespace-pre-line">
                  {selectedItem.usage}
                </p>
              </div>
            )}

            {selectedItem.example && (
              <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5">
                <p className="text-[11px] font-black uppercase tracking-wider text-[#9CA3AF]">
                  Ví dụ / Dẫn chứng minh họa
                </p>
                <p className="mt-1 text-sm italic leading-relaxed text-[#3C3C3C] whitespace-pre-line">
                  {selectedItem.example}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
