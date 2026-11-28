import { CheckCircle2, Eye, RotateCw, Shuffle } from 'lucide-react';
import { PART_THEMES } from '../utils/theme';

export default function ActionFooter({
  partKey,
  answeredCount,
  totalCount,
  isRevealed,
  gradeResult,
  allCompletedInPart = false,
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
    <div className="sticky bottom-2 z-20 rounded-xl border border-slate-200/90 bg-white/95 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-md shadow-slate-200/50 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!isRevealed ? (
          <>
            <div className="text-xs text-slate-600">
              Đã làm{' '}
              <span className={`font-bold ${theme.accentText}`}>
                {answeredCount}/{totalCount}
              </span>{' '}
              ý
            </div>
            <button
              type="button"
              onClick={onReveal}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98] sm:text-[13px] cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Hiện kết quả</span>
            </button>
          </>
        ) : (
          <>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                scorePct >= 75
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : scorePct >= 50
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {gradeResult?.correct}/{gradeResult?.total} đúng ({scorePct}%)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Làm lại</span>
              </button>
              <button
                type="button"
                disabled={allCompletedInPart}
                onClick={onRollNew}
                className={`inline-flex h-9 items-center gap-1 rounded-lg px-3.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${theme.primaryBtn}`}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Bài tiếp theo</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
