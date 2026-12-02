import {
  ArrowRight,
  Atom,
  Award,
  BarChart3,
  Bookmark,
  Calculator,
  CheckCircle2,
  Clock,
  Dna,
  FileCheck2,
  Flame,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  ListChecks,
  ScrollText,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { getSubjectMockDurationMinutes } from '../config/subjects';
import { getDailyTaskProgress } from '../utils/dailyTask';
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
      <section className="card-3d relative overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:border-b-8 sm:p-5 lg:p-6">
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
            subject?.accent?.headerGlow || 'from-[#1CB0F6] via-[#06B6D4] to-[#10B981]'
          }`}
        />

        <div className="flex flex-col gap-3.5 pt-0.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
            <div
              className={`icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${
                subject?.accent?.iconBox || 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
              }`}
            >
              <SubjectIcon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <UserAvatar avatarId={avatarId} size="sm" title={greetingName} />
                <span className="text-xs font-extrabold text-[#555555] dark:text-slate-300 sm:text-sm">
                  Chào <span className="font-black text-[#0284C7] dark:text-[#38BDF8]">{greetingName}</span>!
                </span>
              </div>

              <h1 className="mt-1 text-lg font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:text-xl lg:text-2xl">
                Bắt đầu học{' '}
                <span className={subject?.accent?.titleAccent || ''}>
                  {subject?.brandTitle || `V-SAT ${subject?.name || ''}`}
                </span>
              </h1>

              {subject?.subtitle && (
                <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#777777] dark:text-slate-400 sm:text-sm">
                  {subject.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
            <span className="badge-3d inline-flex items-center gap-1.5 rounded-full border border-[#BAE6FD] bg-[#EAF7FF] px-2.5 py-1 text-[11px] font-extrabold text-[#0284C7] dark:border-sky-700/60 dark:bg-sky-950/60 dark:text-sky-300">
              <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>{mockMinutes} phút</span>
            </span>
            <span className="badge-3d inline-flex items-center gap-1.5 rounded-full border border-[#FCD34D] bg-[#FFF8EB] px-2.5 py-1 text-[11px] font-extrabold text-[#B45309] dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300">
              <Award className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>Thang 150 điểm</span>
            </span>
            <span
              className={`badge-3d inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                subject?.accent?.badge || 'border-[#84D8FF] bg-[#EAF7FF] text-[#1899D6]'
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>{subject?.badgeLabel || '4 phần • 150 điểm'}</span>
            </span>
          </div>
        </div>

        {/* 2. Lưới Thông số bản thân (2×2 Mobile, 4 cột Desktop) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
          <div
            style={{ animationDelay: '0ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777] dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#58CC02]" strokeWidth={2.5} />
              <span className="truncate">Đã hoàn thành</span>
            </div>
            <p className="mt-1 text-base font-black tabular-nums text-[#3C3C3C] dark:text-slate-100 sm:text-lg">
              {animatedDoneCount} bài
            </p>
            <p className="mt-0.5 truncate text-[10px] font-bold text-[#94A3B8]">
              {accuracy?.total > 0 ? `${accuracy.total} câu đã chấm` : 'Sẵn sàng luyện tập'}
            </p>
          </div>

          <div
            style={{ animationDelay: '40ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777] dark:text-slate-400">
              <Target className="h-3.5 w-3.5 shrink-0 text-[#1CB0F6]" strokeWidth={2.5} />
              <span className="truncate">Tỉ lệ chính xác</span>
            </div>
            <p className="mt-1 text-base font-black tabular-nums text-[#3C3C3C] dark:text-slate-100 sm:text-lg">
              {accuracyDisplay}
            </p>
            <p className="mt-0.5 truncate text-[10px] font-bold text-[#94A3B8]">
              {hasAccuracy ? `${accuracy.correct}/${accuracy.total} ý đúng` : 'Chưa có dữ liệu'}
            </p>
          </div>

          <div
            style={{ animationDelay: '80ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777] dark:text-slate-400">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-[#FF9600]" strokeWidth={2.5} />
              <span className="truncate">Điểm thi thử</span>
            </div>
            <p className="mt-1 truncate text-base font-black tabular-nums text-[#3C3C3C] dark:text-slate-100 sm:text-lg">
              {bestScore !== null ? `${bestScore}/150` : 'Chưa thi'}
            </p>
            <p className="mt-0.5 truncate text-[10px] font-bold text-[#94A3B8]">
              {latestMockScore !== null ? `Gần nhất: ${latestMockScore}/150` : `Đề ${mockMinutes} phút`}
            </p>
          </div>

          <div
            style={{ animationDelay: '120ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777] dark:text-slate-400">
              <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#A55EEA]" strokeWidth={2.5} />
              <span className="truncate">Đề thi đã xong</span>
            </div>
            <p className="mt-1 text-base font-black tabular-nums text-[#3C3C3C] dark:text-slate-100 sm:text-lg">
              {animatedMockCount} đề
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] font-bold text-[#94A3B8]">
              Hôm nay: {formatStudyTimeDigital(animatedStudySeconds)}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Thẻ Daily Task (chỉ hiện khi môn có Daily Task) */}
      {subject?.hasDailyTask && (
        <button
          type="button"
          onClick={() => onSelectPart?.('daily')}
          style={{ animationDelay: '160ms' }}
          className="animate-hub-stagger group card-3d-interactive w-full rounded-2xl border-[#FFC800] bg-gradient-to-r from-[#FFF9EB] via-[#FFFDF7] to-white p-3.5 text-left transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 hover:border-[#FF9600] active:translate-y-[3px] active:border-b-2 active:duration-75 cursor-pointer sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:translate-y-[3px] sm:active:border-b-4 dark:border-[#b45309] dark:from-[#292012] dark:via-[#1e293b] dark:to-[#1e293b]"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700] sm:h-12 sm:w-12">
                <ListChecks className="animate-daily-float h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge-3d rounded-full border border-[#FFC800] bg-[#FFF4E0] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#CC7700]">
                    Daily Task
                  </span>
                  {dailyTask && dailyTask.items?.length > 0 ? (
                    <span className="text-xs font-extrabold text-[#B86800] dark:text-amber-300">
                      Hôm nay: {dailyTask.title} ({dailyProgress.checkedCount}/{dailyProgress.totalCount})
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#777777] dark:text-slate-400">
                      {dailyMeta.subtitle || `Nhiệm vụ hằng ngày • ${subject?.name}`}
                    </span>
                  )}
                </div>

                <h2 className="mt-1 text-sm font-black text-[#3C3C3C] dark:text-slate-100 sm:text-base">
                  {dailyTask && dailyTask.items?.length > 0
                    ? `Hoàn thành ${dailyProgress.percent}% nhiệm vụ hôm nay`
                    : dailyMeta.promptTitle || 'Nhiệm vụ hằng ngày theo lộ trình'}
                </h2>

                {dailyTask && dailyTask.items?.length > 0 ? (
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="h-2.5 flex-1 max-w-md overflow-hidden rounded-full bg-[#FFE8B3] p-[1px] dark:bg-amber-950">
                      <div
                        className="daily-progress-flow h-full rounded-full transition-all duration-300"
                        style={{ width: `${dailyProgress.percent}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs font-black tabular-nums text-[#CC7700] dark:text-amber-300">
                      {dailyProgress.percent}%
                    </span>
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs font-bold text-[#777777] dark:text-slate-400">
                    Bấm để xem và nhận nhiệm vụ ngày hôm nay
                  </p>
                )}
              </div>
            </div>

            <div className="btn-shimmer inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl btn-3d btn-3d-orange px-3.5 text-xs sm:h-10 sm:self-center sm:rounded-2xl sm:px-4 sm:text-sm">
              <span>{dailyTask && dailyTask.items?.length > 0 ? 'Tiếp tục' : 'Mở Daily Task'}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 sm:h-4 sm:w-4"
                strokeWidth={2.5}
              />
            </div>
          </div>
        </button>
      )}

      {/* 4. Cụm thẻ Ôn tập nhanh & Chi tiết */}
      <section className="space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-black uppercase tracking-wider text-[#777777] dark:text-slate-400 sm:text-sm">
            Ôn tập nhanh &amp; Chi tiết
          </h2>
          <span className="text-[11px] font-bold text-[#94A3B8] sm:text-xs">
            Chọn mục để mở nhanh
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {/* Luyện lại câu sai */}
          <button
            type="button"
            onClick={() => onSelectPart?.('wrong')}
            style={{ animationDelay: '200ms' }}
            className="animate-hub-stagger group card-3d-interactive flex min-w-0 flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 hover:border-[#F43F5E] active:translate-y-[3px] active:border-b-2 active:duration-75 cursor-pointer sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:border-b-4"
          >
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[#FDA4AF] bg-[#FFE4E6] text-[#E11D48] transition-transform duration-200 ease-out group-hover:scale-110 sm:h-12 sm:w-12 sm:rounded-2xl">
                  <Flame className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-black tabular-nums ${
                    wrongCount > 0
                      ? 'bg-[#FF4B4B] text-white shadow-xs'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#777777] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {wrongCount} câu
                </span>
              </div>

              <h3 className="mt-3 text-sm font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:mt-4 sm:text-base lg:text-lg">
                Luyện lại câu sai
              </h3>
              <p className="mt-1 line-clamp-2 text-[11px] font-bold leading-snug text-[#777777] dark:text-slate-400 sm:text-xs">
                Ôn lại các bài từng làm sai đến khi đúng 100%
              </p>
            </div>

            <div className="mt-3.5 flex items-center justify-end border-t-2 border-[#F0F0F0] pt-2.5 text-[11px] font-extrabold text-[#E11D48] dark:border-slate-700/80 dark:text-rose-400 sm:mt-4 sm:pt-3 sm:text-xs">
              <span className="inline-flex items-center gap-0.5">
                <span>Ôn ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={2.5} />
              </span>
            </div>
          </button>

          {/* Đã lưu */}
          <button
            type="button"
            onClick={() => onSelectPart?.('saved')}
            style={{ animationDelay: '245ms' }}
            className="animate-hub-stagger group card-3d-interactive flex min-w-0 flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 hover:border-[#00B8A9] active:translate-y-[3px] active:border-b-2 active:duration-75 cursor-pointer sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:border-b-4"
          >
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[#64DFD3] bg-[#D7F7F4] text-[#00897B] transition-transform duration-200 ease-out group-hover:scale-110 sm:h-12 sm:w-12 sm:rounded-2xl">
                  <Bookmark className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                </div>
                <span className="shrink-0 rounded-full border border-[#64DFD3] bg-[#D7F7F4] px-2.5 py-0.5 text-[11px] font-black tabular-nums text-[#00897B] dark:border-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                  {savedCount} câu
                </span>
              </div>

              <h3 className="mt-3 text-sm font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:mt-4 sm:text-base lg:text-lg">
                Đã lưu
              </h3>
              <p className="mt-1 line-clamp-2 text-[11px] font-bold leading-snug text-[#777777] dark:text-slate-400 sm:text-xs">
                Xem và làm lại các câu hỏi đã đánh dấu
              </p>
            </div>

            <div className="mt-3.5 flex items-center justify-end border-t-2 border-[#F0F0F0] pt-2.5 text-[11px] font-extrabold text-[#00897B] dark:border-slate-700/80 dark:text-teal-300 sm:mt-4 sm:pt-3 sm:text-xs">
              <span className="inline-flex items-center gap-0.5">
                <span>Mở ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={2.5} />
              </span>
            </div>
          </button>

          {/* Thông số chi tiết */}
          <button
            type="button"
            onClick={() => onSelectPart?.('stats')}
            style={{ animationDelay: '290ms' }}
            className="animate-hub-stagger group card-3d-interactive col-span-2 flex min-w-0 flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 hover:border-[#00CD9C] active:translate-y-[3px] active:border-b-2 active:duration-75 cursor-pointer sm:col-span-1 sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:border-b-4"
          >
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[#6BE5C7] bg-[#D6FAF0] text-[#009973] transition-transform duration-200 ease-out group-hover:scale-110 sm:h-12 sm:w-12 sm:rounded-2xl">
                  <BarChart3 className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                </div>
                <span className="shrink-0 rounded-full border border-[#6BE5C7] bg-[#D6FAF0] px-2.5 py-0.5 text-[11px] font-black tabular-nums text-[#009973] dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                  {mockStats?.count || 0} lượt thi
                </span>
              </div>

              <h3 className="mt-3 text-sm font-black tracking-tight text-[#3C3C3C] dark:text-slate-100 sm:mt-4 sm:text-base lg:text-lg">
                Thông số chi tiết
              </h3>
              <p className="mt-1 line-clamp-2 text-[11px] font-bold leading-snug text-[#777777] dark:text-slate-400 sm:text-xs">
                Thống kê từng Part, thời gian học &amp; lịch sử điểm thi thử
              </p>
            </div>

            <div className="mt-3.5 flex items-center justify-end border-t-2 border-[#F0F0F0] pt-2.5 text-[11px] font-extrabold text-[#009973] dark:border-slate-700/80 dark:text-emerald-300 sm:mt-4 sm:pt-3 sm:text-xs">
              <span className="inline-flex items-center gap-0.5">
                <span>Xem chi tiết</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={2.5} />
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
