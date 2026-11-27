import { useState } from 'react';
import { Shuffle, RotateCcw, CheckCircle2, Sparkles, BookMarked } from 'lucide-react';
import { PART_THEMES } from '../utils/theme';

export default function ExerciseToolbar({
  partKey,
  partMeta,
  item,
  doneCount,
  totalCount,
  isCompletedCurrent,
  allCompletedInPart,
  onRollNew,
  onResetHistory,
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const theme = PART_THEMES[partKey] || PART_THEMES.part1;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const isNewSource = item?.source === 'Biên soạn mới';

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    onResetHistory();
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 ${theme.headerStripe}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${theme.pillBadge}`}
            >
              {partMeta?.shortTitle}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                isNewSource
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {isNewSource ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <BookMarked className="h-3.5 w-3.5" />
              )}
              {item?.source}
            </span>

            {isCompletedCurrent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã lưu vào lịch sử
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 sm:text-sm">{partMeta?.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2">
            <div className="text-xs">
              <span className="text-slate-500">Đã làm </span>
              <strong className="font-bold text-slate-900">
                {doneCount}/{totalCount}
              </strong>
              <span className="text-slate-500"> bài</span>
            </div>
            <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${theme.progressBar}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onRollNew();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition active:scale-[0.99] sm:text-sm cursor-pointer ${theme.primaryBtn}`}
          >
            <Shuffle className="h-4 w-4" />
            Đổi bài
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5">
              <span className="text-xs font-medium text-rose-700">Xóa tiến độ phần này?</span>
              <button
                type="button"
                onClick={handleResetClick}
                className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleResetClick}
              disabled={doneCount === 0}
              title="Đặt lại lịch sử bài đã làm của phần này"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset lịch sử
            </button>
          )}
        </div>
      </div>

      {allCompletedInPart && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800">
          <span>
            Chúc mừng! Bạn đã hoàn thành toàn bộ <strong>{totalCount} bài</strong> trong phần này.
            Hệ thống đang chọn lại ngẫu nhiên từ kho đề để bạn ôn tập thêm.
          </span>
        </div>
      )}
    </div>
  );
}
