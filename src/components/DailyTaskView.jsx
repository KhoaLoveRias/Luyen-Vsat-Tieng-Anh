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
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
        <section className="card-3d flex min-h-[240px] flex-col items-center justify-center rounded-2xl p-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
            <ListChecks className="h-6 w-6 animate-pulse" strokeWidth={2.2} />
          </div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Đang tải nhiệm vụ hằng ngày...
          </p>
        </section>
      </div>
    );
  }

  if (!hasItems) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
        <section className="card-3d flex min-h-[280px] flex-col items-center justify-center rounded-2xl p-8 text-center sm:p-10">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
            <ListChecks className="h-7 w-7" strokeWidth={2.2} />
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
            {subjectConfig?.dailyTaskMeta?.subtitle || `Nhiệm vụ hằng ngày • ${subjectConfig?.name || ''}`}
          </h1>
          <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-400">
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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 sm:gap-5">
      {/* Top Daily Task Progress Card */}
      <section className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/75 via-white to-amber-50/35 p-4 shadow-xs sm:p-5 dark:border-amber-800/60 dark:from-amber-950/30 dark:via-slate-900 dark:to-amber-950/15">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-100/80 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
              <ListChecks className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                  Tiến độ Daily Task
                </h1>
                {hasMultipleGroups && (
                  <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                    Đợt {(dailyTask.groupIndex || 0) + 1}/{dailyTask.totalGroups}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
                {isDone ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
                    <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
                  </span>
                ) : (
                  `${dailyTask.title || 'Nhiệm vụ hôm nay'} (${progress.checkedCount}/${progress.totalCount} mục)`
                )}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold tabular-nums text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 sm:text-sm">
            {progress.percent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tiến độ Daily Task"
          className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950"
        >
          <div
            className="daily-progress-flow h-full rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </section>

      {/* Main Checklist Board */}
      <section className="card-3d w-full rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
              <BookOpen className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">{listHeading}</h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                Đã hoàn thành{' '}
                <span className="font-bold text-amber-700 dark:text-amber-400">
                  {progress.checkedCount}/{progress.totalCount}
                </span>{' '}
                mục • Chọn thẻ để xem chi tiết hoặc tick để đánh dấu đã học
              </p>
            </div>
          </div>
        </div>

        {isDone && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300 sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
            <span>Tuyệt vời {displayName}, đã xong mục tiêu hôm nay!</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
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
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? isChecked
                      ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-200/70 dark:border-emerald-600 dark:bg-emerald-950/35 dark:ring-emerald-900/50'
                      : 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-200/70 dark:border-amber-600 dark:bg-amber-950/35 dark:ring-amber-900/50'
                    : isChecked
                      ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-800/60 dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-amber-700'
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
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all active:scale-95 cursor-pointer disabled:cursor-not-allowed ${
                    isChecked
                      ? 'animate-answer-pop border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-transparent hover:border-amber-500 dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400 lg:inline-block">
                      {idx + 1}
                    </span>
                    <span
                      className={`text-sm font-bold leading-snug sm:text-base ${
                        isChecked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.term}
                    </span>
                    {badgeText && (
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          isChecked
                            ? 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {badgeText}
                      </span>
                    )}
                    {phoneticText && (
                      <span
                        className={`font-mono text-xs ${
                          isChecked ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {phoneticText}
                      </span>
                    )}
                  </div>

                  {item.meaning && (
                    <p
                      className={`text-xs font-semibold leading-snug whitespace-pre-line sm:text-sm ${
                        isChecked ? 'text-slate-400' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {item.meaning}
                    </p>
                  )}

                  {item.usage && (
                    <p
                      className={`text-xs font-medium leading-relaxed whitespace-pre-line ${
                        isChecked ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.usage}
                    </p>
                  )}

                  {item.example && (
                    <p
                      className={`text-xs italic leading-relaxed whitespace-pre-line ${
                        isChecked ? 'text-slate-400' : 'text-slate-600 dark:text-slate-300'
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

        <p className="mt-4 hidden text-right text-[11px] font-medium text-slate-400 dark:text-slate-500 lg:block">
          Phím tắt: 1–{Math.min(9, items.length)} đánh dấu thẻ • Enter đánh dấu thẻ tiếp theo
        </p>
      </section>

      {/* Bottom Detail View Card */}
      {selectedItem && (
        <section className="card-3d rounded-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
                <Sparkles className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Chi tiết mục #{selectedIndex + 1}
                </p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                    {selectedItem.term}
                  </h3>
                  {(selectedItem.badge || selectedItem.pos) && (
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      {selectedItem.badge || selectedItem.pos}
                    </span>
                  )}
                  {(selectedItem.phonetic || selectedItem.ipa) && (
                    <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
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
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                selectedChecked
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>{selectedChecked ? 'Đã hoàn thành' : 'Đánh dấu đã học'}</span>
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {selectedItem.meaning && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Nghĩa / Nội dung cốt lõi
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line sm:text-base">
                  {selectedItem.meaning}
                </p>
              </div>
            )}

            {selectedItem.usage && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Cách dùng / Vận dụng
                </p>
                <p className="mt-0.5 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                  {selectedItem.usage}
                </p>
              </div>
            )}

            {selectedItem.example && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-900/60">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Ví dụ / Dẫn chứng minh họa
                </p>
                <p className="mt-1 text-sm italic leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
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
