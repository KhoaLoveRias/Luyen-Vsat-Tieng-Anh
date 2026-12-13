import { CheckCircle2, Eye, Loader2, RotateCw, Send, Shuffle } from 'lucide-react';
import { PART_THEMES } from '../utils/theme';

export default function ActionFooter({
  partKey,
  answeredCount,
  totalCount,
  isRevealed,
  gradeResult,
  isEssay = false,
  isGrading = false,
  gradingStatus = '',
  wordCount = 0,
  disableRollNew = false,
  onReveal,
  onRetry,
  onRollNew,
}) {
  const theme = PART_THEMES[partKey] || PART_THEMES.part1;
  const scorePct = isEssay && gradeResult
    ? Math.round(((gradeResult.totalScore || 0) / (gradeResult.maxScore || 30)) * 100)
    : gradeResult && gradeResult.total > 0
      ? Math.round((gradeResult.correct / gradeResult.total) * 100)
      : 0;

  return (
    <div className="sticky bottom-2 z-20 rounded-2xl border border-slate-200 bg-white/95 px-3.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      <div
        aria-hidden="true"
        className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${theme.progressBar}`}
          style={{
            width: `${totalCount > 0 ? Math.min(100, Math.round((answeredCount / totalCount) * 100)) : 0}%`,
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!isRevealed ? (
          <>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {isEssay ? (
                <>
                  Dung lượng hiện tại:{' '}
                  <span className={`font-bold tabular-nums ${theme.accentText}`}>{wordCount}/200 chữ</span>
                </>
              ) : (
                <>
                  Đã làm{' '}
                  <span className={`font-bold tabular-nums ${theme.accentText}`}>
                    {answeredCount}/{totalCount}
                  </span>{' '}
                  ý
                </>
              )}
            </div>
            <button
              type="button"
              data-sound={isEssay ? 'nav' : 'none'}
              disabled={isGrading}
              onClick={onReveal}
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white shadow-xs transition-all active:scale-[0.98] sm:text-sm cursor-pointer disabled:cursor-wait disabled:opacity-65 ${
                isEssay
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {isGrading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {isEssay
                      ? gradingStatus === 'retrying'
                        ? 'Đang tự động thử kết nối lại với giám khảo AI...'
                        : 'Giám khảo AI đang đọc và chấm bài...'
                      : 'Đang chấm bài...'}
                  </span>
                </>
              ) : isEssay ? (
                <>
                  <Send className="h-4 w-4" />
                  <span>Nộp bài &amp; Chấm điểm</span>
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  <span>Hiện kết quả</span>
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <span
              className={`animate-result-pop inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums ${
                scorePct >= 75
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : scorePct >= 50
                    ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isEssay
                ? `${gradeResult?.totalScore ?? 0}/${gradeResult?.maxScore ?? 30}đ (${scorePct}%)`
                : `${gradeResult?.correct}/${gradeResult?.total} đúng (${scorePct}%)`}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-sound="back"
                onClick={onRetry}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Làm lại</span>
              </button>
              <button
                type="button"
                data-sound="tick"
                disabled={disableRollNew}
                onClick={onRollNew}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${theme.primaryBtn}`}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Bài tiếp theo</span>
              </button>
            </div>
          </>
        )}
      </div>

      {partKey !== 'part4' && (
        <p className="mt-1.5 hidden text-right text-[11px] font-medium text-slate-400 dark:text-slate-500 lg:block">
          Phím tắt: 1–4 / A–D chọn đáp án • Enter hiện kết quả • → đổi bài
        </p>
      )}
      {partKey === 'part4' && (
        <p className="mt-1.5 hidden text-right text-[11px] font-medium text-slate-400 dark:text-slate-500 lg:block">
          Phím tắt (khi không nhập chữ): Enter hiện kết quả • → đổi bài
        </p>
      )}
    </div>
  );
}
