import {
  ArrowRight,
  Atom,
  BarChart3,
  Bookmark,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Dna,
  FileText,
  Flame,
  FlaskConical,
  GitCompareArrows,
  Globe2,
  Landmark,
  Languages,
  ListChecks,
  PenLine,
  ScrollText,
  Settings,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import { getDailyTaskProgress } from '../utils/dailyTask';
import { formatStudyTimeDigital } from '../utils/stats';
import { PART_THEMES } from '../utils/theme';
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

const PART_FALLBACK_ICON = {
  part1: FileText,
  part2: BookOpen,
  part3: GitCompareArrows,
  part4: PenLine,
  mock: Timer,
  saved: Bookmark,
  wrong: Flame,
};

const CARD_HOVER_BORDER = {
  part1: 'hover:border-[#1CB0F6]',
  part2: 'hover:border-[#58CC02]',
  part3: 'hover:border-[#FF9600]',
  part4: 'hover:border-[#A55EEA]',
  mock: 'hover:border-[#FF4B4B]',
  saved: 'hover:border-[#00B8A9]',
  wrong: 'hover:border-[#F43F5E]',
};

const CARD_ICON_RING = {
  part1: 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]',
  part2: 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]',
  part3: 'border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]',
  part4: 'border-[#CE82FF] bg-[#F0DEFF] text-[#8854D0]',
  mock: 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]',
  saved: 'border-[#64DFD3] bg-[#D7F7F4] text-[#00897B]',
  wrong: 'border-[#FDA4AF] bg-[#FFE4E6] text-[#E11D48]',
};

export default function SubjectHubView({
  subject,
  partsList = [],
  lifetimeDoneCount = 0,
  accuracy = { correct: 0, total: 0 },
  mockStats = { count: 0, averageScore: null, averageLabel: 'Chưa có dữ liệu', bestScore: null },
  dailyStudySeconds = 0,
  dailyTask = null,
  dailyStats = { vocabTotal: 0, vocabLearned: 0, phrasalTotal: 0, phrasalLearned: 0 },
  wrongCount = 0,
  onSelectPart,
  displayName = 'Bạn',
  avatarId = 'cat',
}) {
  const SubjectIcon = SUBJECT_ICON_MAP[subject?.iconName] || Languages;

  const partKeys = ['part1', 'part2', 'part3', 'part4'];
  const hasAccuracy = accuracy?.total > 0;
  const accuracyTarget = hasAccuracy
    ? Math.min(100, Math.round((accuracy.correct / accuracy.total) * 100))
    : 0;
  const animatedAccuracy = useCountUp(accuracyTarget, { duration: 450, enabled: hasAccuracy });
  const animatedDoneCount = useCountUp(lifetimeDoneCount, { duration: 450 });
  const hasAvgScore = mockStats?.averageScore !== null && mockStats?.averageScore !== undefined;
  const avgScoreTarget = hasAvgScore ? Number(mockStats.averageScore) : 0;
  const animatedAvgScore = useCountUp(avgScoreTarget, {
    duration: 450,
    decimals: hasAvgScore && !Number.isInteger(avgScoreTarget) ? 1 : 0,
    enabled: hasAvgScore,
  });
  const animatedStudySeconds = useCountUp(dailyStudySeconds, { duration: 450 });

  const accuracyDisplay = hasAccuracy ? `${animatedAccuracy}%` : '--';

  const partsByKey = Object.fromEntries((partsList || []).map((p) => [p.key, p]));
  const dailyProgress = getDailyTaskProgress(dailyTask);

  const soloCards = partKeys.map((key) => {
    const meta = partsByKey[key] || {};

    return {
      kind: 'part',
      key,
      Icon: meta.icon || PART_FALLBACK_ICON[key],
      shortTitle: meta.shortTitle || key.toUpperCase(),
      label: meta.label || key,
      subtitle: meta.subtitle || '',
    };
  });

  const mockMeta = partsByKey.mock || {};
  const savedMeta = partsByKey.saved || {};
  const dailyMeta = subject?.dailyTaskMeta || {};
  const dailyOpt1 = dailyMeta.options?.[0] || { title: 'Từ Vựng', statUnit: 'từ' };
  const dailyOpt2 = dailyMeta.options?.[1] || { title: 'Phrasal Verb', statUnit: 'cụm' };

  const gridCards = [
    ...soloCards,
    {
      kind: 'wrong',
      key: 'wrong',
      Icon: Flame,
      shortTitle: 'Câu sai',
      label: 'Luyện lại câu sai',
      subtitle: 'Ôn lại các bài từng làm sai đến khi đúng 100%',
    },
    {
      kind: 'mock',
      key: 'mock',
      Icon: mockMeta.icon || Timer,
      shortTitle: 'Thi thử',
      label: subject?.id === 'literature' ? 'Thi thử (90p)' : 'Thi thử (60p)',
      subtitle: subject?.partMeta?.mock?.subtitle || mockMeta.subtitle || 'Đề tổng hợp 25 câu • 150đ',
    },
    {
      kind: 'saved',
      key: 'saved',
      Icon: savedMeta.icon || Bookmark,
      shortTitle: 'Đã lưu',
      label: 'Đã lưu & Ôn tập',
      subtitle: savedMeta.subtitle || 'Xem lại các bài tập đã đánh dấu',
    },
  ];

  const avgScoreDisplay = hasAvgScore ? `${animatedAvgScore}/150` : 'Chưa thi';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 py-1 sm:space-y-5 sm:py-3 lg:space-y-6 lg:py-4">
      {/* 1. Header chào mừng & Thông số môn học */}
      <section className="card-3d relative overflow-hidden rounded-2xl p-3.5 sm:rounded-3xl sm:border-b-8 sm:p-5 lg:p-6">
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
            subject?.accent?.headerGlow || 'from-[#1CB0F6] via-[#06B6D4] to-[#10B981]'
          }`}
        />
        <div className="flex flex-col gap-3.5 pt-0.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div
              className={`icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${
                subject?.accent?.iconBox || 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
              }`}
            >
              <SubjectIcon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`badge-3d inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                    subject?.accent?.badge || 'border-[#84D8FF] bg-[#EAF7FF] text-[#1899D6]'
                  }`}
                >
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>{subject?.badgeLabel || '4 phần • 150 điểm'}</span>
                </span>
                <UserAvatar avatarId={avatarId} size="sm" title={displayName} />
              </div>
              <h1 className="mt-1.5 text-lg font-black tracking-tight text-[#3C3C3C] sm:text-xl lg:text-2xl">
                Cố lên {displayName}, sẵn sàng luyện{' '}
                <span className={subject?.accent?.titleAccent || ''}>{subject?.name}</span> nhé!
              </h1>
              <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#777777] sm:text-sm">
                {subject?.subtitle}
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto sm:min-w-[270px] sm:self-start">
            <button
              type="button"
              onClick={() => onSelectPart?.('stats')}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3 text-xs text-[#009973] cursor-pointer sm:h-10"
            >
              <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>Thông số</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPart?.('saved')}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3 text-xs text-[#00897B] cursor-pointer sm:h-10"
            >
              <Bookmark className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>Đã lưu</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPart?.('settings')}
              aria-label="Cài đặt"
              title="Cài đặt"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-[#555555] hover:text-[#1899D6] cursor-pointer sm:h-10 sm:w-10"
            >
              <Settings className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* 4-tile Compact Stats Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div
            style={{ animationDelay: '0ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
              <Target className="h-3.5 w-3.5 shrink-0 text-[#1CB0F6] drop-shadow-xs" strokeWidth={2.5} />
              <span className="truncate">Độ chính xác</span>
            </div>
            <p className="mt-1 text-base font-black tabular-nums text-[#3C3C3C] sm:text-lg">{accuracyDisplay}</p>
          </div>

          <div
            style={{ animationDelay: '40ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#58CC02] drop-shadow-xs" strokeWidth={2.5} />
              <span className="truncate">Đã làm</span>
            </div>
            <p className="mt-1 text-base font-black tabular-nums text-[#3C3C3C] sm:text-lg">
              {animatedDoneCount} bài
            </p>
          </div>

          <div
            style={{ animationDelay: '80ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-[#FF9600] drop-shadow-xs" strokeWidth={2.5} />
              <span className="truncate">Điểm TB thi thử</span>
            </div>
            <p className="mt-1 truncate text-base font-black tabular-nums text-[#3C3C3C] sm:text-lg">
              {avgScoreDisplay}
            </p>
          </div>

          <div
            style={{ animationDelay: '120ms' }}
            className="animate-hub-stagger rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#A55EEA] drop-shadow-xs" strokeWidth={2.5} />
              <span className="truncate">Học hôm nay</span>
            </div>
            <p className="mt-1 font-mono text-base font-black tabular-nums text-[#3C3C3C] sm:text-lg">
              {formatStudyTimeDigital(animatedStudySeconds)}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Daily Task (Chỉ hiện khi môn học có cấu hình Daily Task) */}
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
                    <span className="text-xs font-extrabold text-[#B86800]">
                      Hôm nay: {dailyTask.title} ({dailyProgress.checkedCount}/
                      {dailyProgress.totalCount})
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#777777]">
                      {dailyMeta.subtitle || `Nhiệm vụ hằng ngày • ${subject?.name}`}
                    </span>
                  )}
                </div>

                <h2 className="mt-1 text-sm font-black text-[#3C3C3C] sm:text-base">
                  {dailyTask && dailyTask.items?.length > 0
                    ? `Hoàn thành ${dailyProgress.percent}% nhiệm vụ hôm nay`
                    : dailyMeta.promptTitle || 'Nhiệm vụ hằng ngày theo lộ trình'}
                </h2>

                {dailyTask && dailyTask.items?.length > 0 ? (
                  <div className="mt-2 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-[#FFE8B3] p-[1px]">
                    <div
                      className="daily-progress-flow h-full rounded-full transition-all duration-300"
                      style={{ width: `${dailyProgress.percent}%` }}
                    />
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs font-bold text-[#777777]">
                    Hiện chưa có nhiệm vụ hằng ngày — nội dung mới sẽ sớm được cập nhật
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

      {/* 3. Lưới thẻ chọn mục luyện tập (2 cột Mobile, 3 cột Laptop/PC) */}
      <section className="space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-black uppercase tracking-wider text-[#777777] sm:text-sm">
            Chọn phần luyện tập
          </h2>
          <span className="text-[11px] font-bold text-[#999999] sm:text-xs">
            Bấm vào thẻ để bắt đầu ngay
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5">
          {gridCards.map((card, idx) => {
            const Icon = card.Icon;
            const theme = PART_THEMES[card.key] || PART_THEMES.part1;
            const hoverBorder = CARD_HOVER_BORDER[card.key] || 'hover:border-[#1CB0F6]';
            const iconBoxClass = CARD_ICON_RING[card.key] || 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]';

            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onSelectPart?.(card.key)}
                style={{ animationDelay: `${200 + idx * 45}ms` }}
                className={`animate-hub-stagger group card-3d-interactive flex min-w-0 flex-col justify-between rounded-2xl p-3.5 text-left cursor-pointer transition-[transform,border-color,border-bottom-width,box-shadow] duration-150 hover:-translate-y-1 active:translate-y-[3px] active:border-b-2 active:duration-75 sm:rounded-3xl sm:border-b-8 sm:p-5 sm:active:translate-y-[3px] sm:active:border-b-4 ${hoverBorder}`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`icon-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ease-out group-hover:scale-110 group-hover:rotate-3 sm:h-12 sm:w-12 sm:rounded-2xl ${iconBoxClass}`}
                    >
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                    </div>
                  </div>

                  <h3 className="mt-3 text-sm font-black tracking-tight text-[#3C3C3C] sm:mt-4 sm:text-base lg:text-lg">
                    {card.label}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] font-bold leading-snug text-[#777777] sm:text-xs">
                    {card.subtitle}
                  </p>
                </div>

                <div className="mt-3.5 border-t-2 border-[#F0F0F0] pt-2.5 sm:mt-4 sm:pt-3">
                  {card.kind === 'part' ? (
                    <div className="flex items-center justify-end text-[11px] font-extrabold sm:text-xs">
                      <span className={`inline-flex shrink-0 items-center gap-0.5 ${theme.accentText}`}>
                        <span>Luyện ngay</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1"
                          strokeWidth={2.5}
                        />
                      </span>
                    </div>
                  ) : card.kind === 'wrong' ? (
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold sm:text-xs">
                      <span className="truncate text-[#777777]">
                        {wrongCount > 0 ? (
                          <strong className="text-[#E11D48]">{wrongCount} câu cần ôn</strong>
                        ) : (
                          'Chưa có câu sai'
                        )}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[#E11D48]">
                        <span>Ôn ngay</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1"
                          strokeWidth={2.5}
                        />
                      </span>
                    </div>
                  ) : card.kind === 'mock' ? (
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold sm:text-xs">
                      <span className="truncate text-[#777777]">
                        Cao nhất:{' '}
                        <strong className="text-[#EA2B2B]">
                          {mockStats?.bestScore !== null && mockStats?.bestScore !== undefined
                            ? `${mockStats.bestScore}/150`
                            : '--'}
                        </strong>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[#EA2B2B]">
                        <span>Thi ngay</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1"
                          strokeWidth={2.5}
                        />
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end text-[11px] font-extrabold sm:text-xs">
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[#00897B]">
                        <span>Mở ngay</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1"
                          strokeWidth={2.5}
                        />
                      </span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
