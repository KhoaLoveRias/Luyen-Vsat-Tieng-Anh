import { ArrowLeft, ShieldCheck } from 'lucide-react';
import ExamHistorySection from './ExamHistorySection';

export default function ExamHistoryView({
  proctoredHistory = [],
  onBack,
  onReviewProctored,
}) {
  const proctoredCount = (proctoredHistory || []).length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 py-1 sm:space-y-5 sm:py-3">
      {/* Top Bar */}
      <section className="card-3d flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          {onBack && (
            <button
              type="button"
              data-sound="back"
              onClick={onBack}
              aria-label="Quay lại trang chủ"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.3} />
            </button>
          )}
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl">
              Lịch sử Thi thử
            </h1>
            <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
              Xem lại kết quả, phân tích và đáp án các phiên Thi thử V-SAT đã làm.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold tabular-nums text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
            {proctoredCount} phiên thi thử
          </span>
        </div>
      </section>

      <ExamHistorySection
        mode="mock-only"
        proctoredHistory={proctoredHistory}
        onReviewProctored={onReviewProctored}
      />
    </div>
  );
}
