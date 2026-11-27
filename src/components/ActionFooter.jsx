import { CheckCircle2, Eye, RotateCw, Shuffle } from 'lucide-react';
import { PART_THEMES } from '../utils/theme';

export default function ActionFooter({
  partKey,
  answeredCount,
  totalCount,
  isRevealed,
  gradeResult,
  onReveal,
  onRetry,
  onRollNew,
}) {
  const theme = PART_THEMES[partKey] || PART_THEMES.part1;
  const scorePct =
    gradeResult && gradeResult.total > 0
      ? Math.round((gradeResult.correct / gradeResult.total) * 100)
      : 0;

  return (
    <div className="sticky bottom-3 z-20 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-lg shadow-slate-200/60 backdrop-blur-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {!isRevealed ? (
          <>
            <div className="text-sm text-slate-600">
              Đã chọn/điền{' '}
              <span className={`font-bold ${theme.accentText}`}>
                {answeredCount}/{totalCount}
              </span>{' '}
              ý{' '}
              {answeredCount < totalCount && (
                <span className="text-xs text-slate-400">
                  (Bạn có thể bấm &ldquo;Hiện kết quả&rdquo; bất cứ lúc nào)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onReveal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.99] cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              Hiện kết quả
            </button>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold ${
                  scorePct >= 75
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : scorePct >= 50
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                Kết quả: {gradeResult?.correct}/{gradeResult?.total} ý đúng ({scorePct}%)
              </span>
              <span className="text-xs text-slate-500">
                Xem giải thích chi tiết bằng tiếng Việt bên dưới.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
                Làm lại bài này
              </button>
              <button
                type="button"
                onClick={onRollNew}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${theme.primaryBtn}`}
              >
                <Shuffle className="h-4 w-4" />
                Đổi bài mới
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
