import { useMemo } from 'react';
import {
  ArrowRight,
  Atom,
  BarChart3,
  BookMarked,
  Bookmark,
  Calculator,
  CheckCircle2,
  Dna,
  FileCheck2,
  Flame,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  ListChecks,
  ScrollText,
  Target,
  Trophy,
} from 'lucide-react';
import { getSubjectMockDurationMinutes } from '../config/subjects';
import { pickRandomStudyQuote } from '../data/studyQuotes';
import { getDailyTaskProgress } from '../utils/dailyTask';
import {
  LITERATURE_EVIDENCE_COUNT,
  LITERATURE_EVIDENCE_TOPIC_COUNT,
} from '../utils/evidenceSearch';
import { formatStudyTimeDigital } from '../utils/stats';
import { useCountUp } from '../utils/useCountUp';
import UserAvatar from './UserAvatar';

const SUBJECT_ICON_MAP = {
  Languages,
  ScrollText,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Landmark,
  Globe2,
};

export default function SubjectHubView({
  subject,
  lifetimeDoneCount = 0,
  accuracy = { correct: 0, total: 0 },
  mockStats = { count: 0, averageScore: null, averageLabel: 'Chưa có dữ liệu', bestScore: null },
  dailyStudySeconds = 0,
  dailyTask = null,
  wrongCount = 0,
  savedCount = 0,
  mockHistory = [],
  onSelectPart,
  displayName = '',
  avatarId = 'cat',
}) {
  const SubjectIcon = SUBJECT_ICON_MAP[subject?.iconName] || Languages;
  const mockMinutes = getSubjectMockDurationMinutes(subject);
  const cleanName = String(displayName || '').trim();
  const greetingName = cleanName || 'bạn';

  const studyQuote = useMemo(() => pickRandomStudyQuote(), [subject?.id]);

  const hasAccuracy = accuracy?.total > 0;
  const accuracyTarget = hasAccuracy
    ? Math.min(100, Math.round((accuracy.correct / accuracy.total) * 100))
    : 0;
  const animatedAccuracy = useCountUp(accuracyTarget, { duration: 450, enabled: hasAccuracy });
  const animatedDoneCount = useCountUp(lifetimeDoneCount, { duration: 450 });
  const animatedMockCount = useCountUp(mockStats?.count || 0, { duration: 450 });
  const animatedStudySeconds = useCountUp(dailyStudySeconds, { duration: 450 });

  const accuracyDisplay = hasAccuracy ? `${animatedAccuracy}%` : '--';

  const bestScore =
    mockStats?.bestScore !== null && mockStats?.bestScore !== undefined
      ? mockStats.bestScore
      : null;
  const latestMockScore =
    Array.isArray(mockHistory) && mockHistory.length > 0
      ? mockHistory[mockHistory.length - 1]?.score ?? null
      : null;

  const dailyProgress = getDailyTaskProgress(dailyTask);
  const dailyMeta = subject?.dailyTaskMeta || {};

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 py-1 sm:space-y-5 sm:py-3 lg:space-y-6 lg:py-4">
      {/* 1. Khối Chào mừng (Hero Banner) + Lưới Thông số bản thân */}
      <section className="card-3d rounded-2xl p-4 sm:p-5 lg:p-6">
        <div className="flex items-start gap-3 sm:items-center sm:gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border sm:h-14 sm:w-14 ${
              subject?.accent?.iconBox ||
              'border-blue-100/80 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-400'
            }`}
          >
            <SubjectIcon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <UserAvatar avatarId={avatarId} size="sm" title={greetingName} />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:text-sm">
                Chào <span className="font-bold text-blue-600 dark:text-blue-400">{greetingName}</span>
              </span>
            </div>

            <h1 className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl lg:text-2xl">
              Bắt đầu học{' '}
              <span className={subject?.accent?.titleAccent || 'text-blue-600 dark:text-blue-400'}>
                {subject?.brandTitle || `V-SAT ${subject?.name || ''}`}
              </span>
            </h1>

            <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
              {studyQuote}
            </p>
          </div>
        </div>

        {/* 2. Lưới Thông số bản thân (2×2 Mobile, 4 cột Desktop) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700/80 dark:bg-slate-900/60">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
              <span className="truncate">Đã hoàn thành</span>
            </div>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-lg">
              {animatedDoneCount} bài
            </p>
            <p className="mt-0.5 truncate text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {accuracy?.total > 0 ? `${accuracy.total} câu đã chấm` : 'Sẵn sàng luyện tập'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700/80 dark:bg-slate-900/60">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <Target className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
              <span className="truncate">Tỉ lệ chính xác</span>
            </div>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-lg">
              {accuracyDisplay}
            </p>
            <p className="mt-0.5 truncate text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {hasAccuracy ? `${accuracy.correct}/${accuracy.total} ý đúng` : 'Chưa có dữ liệu'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700/80 dark:bg-slate-900/60">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={2.2} />
              <span className="truncate">Điểm tự luyện</span>
            </div>
            <p className="mt-1 truncate text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-lg">
              {bestScore !== null ? `${bestScore}/150` : 'Chưa thi'}
            </p>
            <p className="mt-0.5 truncate text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {latestMockScore !== null ? `Gần nhất: ${latestMockScore}/150` : `Đề ${mockMinutes} phút`}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700/80 dark:bg-slate-900/60">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={2.2} />
              <span className="truncate">Đề thi đã xong</span>
            </div>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-lg">
              {animatedMockCount} đề
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              Hôm nay: {formatStudyTimeDigital(animatedStudySeconds)}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Mức 1 — Thẻ Daily Task (nổi bật ấm dịu, thu hút chú ý ngay) */}
      {subject?.hasDailyTask && (
        <button
          type="button"
          onClick={() => onSelectPart?.('daily')}
          className="group w-full rounded-2xl border border-amber-300/85 bg-gradient-to-br from-amber-50/80 via-white to-amber-50/40 p-4 text-left shadow-xs transition-all hover:border-amber-400 hover:shadow-sm active:scale-[0.995] cursor-pointer sm:p-5 dark:border-amber-700/60 dark:from-amber-950/30 dark:via-slate-900 dark:to-amber-950/15 dark:hover:border-amber-600"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-100/80 text-amber-700 sm:h-12 sm:w-12 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
                <ListChecks className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-amber-200 bg-amber-100/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300">
                    Daily Task
                  </span>
                  {dailyTask && dailyTask.items?.length > 0 ? (
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      Hôm nay: {dailyTask.title} ({dailyProgress.checkedCount}/{dailyProgress.totalCount})
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {dailyMeta.subtitle || `Nhiệm vụ hằng ngày • ${subject?.name}`}
                    </span>
                  )}
                </div>

                <h2 className="mt-1 text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                  {dailyTask && dailyTask.items?.length > 0
                    ? `Hoàn thành ${dailyProgress.percent}% nhiệm vụ hôm nay`
                    : dailyMeta.promptTitle || 'Nhiệm vụ hằng ngày theo lộ trình'}
                </h2>

                {dailyTask && dailyTask.items?.length > 0 ? (
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="h-2 flex-1 max-w-md overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950">
                      <div
                        className="daily-progress-flow h-full rounded-full transition-all duration-300"
                        style={{ width: `${dailyProgress.percent}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs font-bold tabular-nums text-amber-700 dark:text-amber-300">
                      {dailyProgress.percent}%
                    </span>
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    Bấm để xem và nhận nhiệm vụ ngày hôm nay
                  </p>
                )}
              </div>
            </div>

            <div className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white shadow-xs transition-all group-hover:bg-amber-700 active:scale-[0.98] sm:self-center sm:text-sm">
              <span>{dailyTask && dailyTask.items?.length > 0 ? 'Tiếp tục' : 'Mở Daily Task'}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
                strokeWidth={2.3}
              />
            </div>
          </div>
        </button>
      )}

      {/* 3b. Mức 1 — Thẻ Tổng hợp dẫn chứng (chỉ hiện trong môn Ngữ văn) */}
      {subject?.id === 'literature' && Boolean(subject?.hasEvidenceBank) && (
        <button
          type="button"
          onClick={() => onSelectPart?.('evidence')}
          className="group w-full rounded-2xl border border-blue-200/90 bg-gradient-to-br from-white to-blue-50/50 p-4 text-left shadow-xs transition-all hover:border-blue-400/90 hover:shadow-sm active:scale-[0.995] cursor-pointer sm:p-5 dark:border-blue-800/60 dark:from-slate-900 dark:to-blue-950/30 dark:hover:border-blue-600"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 sm:h-12 sm:w-12 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400">
                <BookMarked className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider tabular-nums text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                    {LITERATURE_EVIDENCE_COUNT} dẫn chứng • {LITERATURE_EVIDENCE_TOPIC_COUNT} chủ đề
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    NLXH &amp; NLVH
                  </span>
                </div>

                <h2 className="mt-1 text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-100">
                  Tổng hợp dẫn chứng
                </h2>

                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Học ngẫu nhiên hoặc tra cứu nhanh theo chủ đề, nhân vật, tác phẩm
                </p>
              </div>
            </div>

            <div className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs transition-all group-hover:bg-blue-700 active:scale-[0.98] sm:self-center sm:text-sm">
              <span>Mở kho dẫn chứng</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-4 sm:w-4"
                strokeWidth={2.3}
              />
            </div>
          </div>
        </button>
      )}

      {/* 4. Cụm thẻ Ôn tập nhanh & Chi tiết */}
      <section className="space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:text-sm">
            Ôn tập nhanh &amp; Chi tiết
          </h2>
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 sm:text-xs">
            Chọn mục để mở nhanh
          </span>
        </div>

        {/* Asymmetric 2-tier utility layout: Tier 1 (Luyện lại câu sai) + Tier 2 (Đã lưu & Thông số chi tiết) */}
        <div className="space-y-3 sm:space-y-3.5">
          {/* Mức 1 — Luyện lại câu sai */}
          <button
            type="button"
            onClick={() => onSelectPart?.('wrong')}
            className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left shadow-xs transition-all hover:shadow-sm active:scale-[0.995] cursor-pointer sm:p-5 ${
              wrongCount > 0
                ? 'border-rose-200/90 bg-gradient-to-br from-white to-rose-50/55 hover:border-rose-300 dark:border-rose-800/60 dark:from-slate-900 dark:to-rose-950/25 dark:hover:border-rose-700'
                : 'border-slate-200 bg-white hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-700/70'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-400">
                <Flame className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                    Luyện lại câu sai
                  </h3>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      wrongCount > 0
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {wrongCount} câu
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ôn tập đúng những bài đã làm sai để khắc phục lỗ hổng kiến thức
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
              <span className="hidden sm:inline">Ôn ngay</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={2.3} />
            </span>
          </button>

          {/* Mức 2 — Thẻ trung tính sạch: Đã lưu & Thông số chi tiết */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {/* Đã lưu */}
            <button
              type="button"
              onClick={() => onSelectPart?.('saved')}
              className="group card-3d-interactive flex min-w-0 flex-col justify-between rounded-2xl p-4 text-left hover:border-blue-300/90 cursor-pointer sm:p-5 dark:hover:border-blue-700"
            >
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400">
                    <Bookmark className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {savedCount} câu
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                  Đã lưu
                </h3>
                <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                  Xem và làm lại các câu hỏi đã đánh dấu
                </p>
              </div>

              <div className="mt-3.5 flex items-center justify-end border-t border-slate-100 pt-2.5 text-xs font-semibold text-blue-600 dark:border-slate-800 dark:text-blue-400">
                <span className="inline-flex items-center gap-0.5">
                  <span>Mở ngay</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={2.3} />
                </span>
              </div>
            </button>

            {/* Thông số chi tiết */}
            <button
              type="button"
              onClick={() => onSelectPart?.('stats')}
              className="group card-3d-interactive flex min-w-0 flex-col justify-between rounded-2xl p-4 text-left hover:border-emerald-300/90 cursor-pointer sm:p-5 dark:hover:border-emerald-700"
            >
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <BarChart3 className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {mockStats?.count || 0} lượt thi
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                  Thông số chi tiết
                </h3>
                <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                  Thống kê từng Part, thời gian học &amp; lịch sử điểm tự luyện
                </p>
              </div>

              <div className="mt-3.5 flex items-center justify-end border-t border-slate-100 pt-2.5 text-xs font-semibold text-emerald-600 dark:border-slate-800 dark:text-emerald-400">
                <span className="inline-flex items-center gap-0.5">
                  <span>Xem chi tiết</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={2.3} />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
