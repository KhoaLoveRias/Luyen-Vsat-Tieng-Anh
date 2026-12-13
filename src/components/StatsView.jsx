import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  LogOut,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import {
  formatStudyTimeDigital,
  getAccuracyPercent,
} from '../utils/stats';
import { getSubjectMockDurationMinutes } from '../config/subjects';
import ExamHistorySection from './ExamHistorySection';
import UserAvatar from './UserAvatar';

const PART_LIST = [
  { key: 'part1', defaultTitle: 'Part 1' },
  { key: 'part2', defaultTitle: 'Part 2' },
  { key: 'part3', defaultTitle: 'Part 3' },
  { key: 'part4', defaultTitle: 'Part 4' },
];

export default function StatsView({
  vocabLearnedCount = 0,
  pvLearnedCount = 0,
  mockCount = 0,
  mockAverageScore = null,
  mockAverageLabel = 'Chưa có dữ liệu',
  dailyStudySeconds = 0,
  totalStudySeconds = 0,
  completedExercisesCount = 0,
  showDailyTaskStats = true,
  subjectName = 'Tiếng Anh',
  subjectConfig = null,
  partAccuracy = null,
  mockHistory = [],
  onReviewSelfStudy = null,
  onSelectPart,
  displayName = 'Bạn',
  avatarId = 'cat',
  onLogout,
}) {
  const dailyOpts = subjectConfig?.dailyTaskMeta?.options || [];
  const primaryDailyOpt = dailyOpts[0] || {
    statLabel: 'Từ vựng đã học',
    statUnit: 'từ',
    statPill: 'Từ vựng V-SAT',
  };
  const secondaryDailyOpt = dailyOpts[1] || {
    statLabel: 'Phrasal verb đã học',
    statUnit: 'cụm',
    statPill: 'Cụm động từ',
  };

  const avgPct =
    mockCount > 0 && mockAverageScore !== null
      ? Math.round((Number(mockAverageScore) / 150) * 100)
      : null;

  const allCards = [
    {
      id: 'vocab',
      label: primaryDailyOpt.statLabel,
      value: `${vocabLearnedCount} ${primaryDailyOpt.statUnit}`,
      icon: BookOpen,
      iconBox:
        'border-emerald-100 bg-emerald-50 text-emerald-600 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400',
      valueColor: 'text-slate-900 dark:text-slate-100',
      pillText: primaryDailyOpt.statPill,
    },
    {
      id: 'phrasal',
      label: secondaryDailyOpt.statLabel,
      value: `${pvLearnedCount} ${secondaryDailyOpt.statUnit}`,
      icon: Layers,
      iconBox:
        'border-sky-100 bg-sky-50 text-sky-600 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-400',
      valueColor: 'text-slate-900 dark:text-slate-100',
      pillText: secondaryDailyOpt.statPill,
    },
    {
      id: 'mock-count',
      label: 'Lượt tự luyện đề',
      value: `${mockCount} lượt`,
      icon: Trophy,
      iconBox:
        'border-amber-100 bg-amber-50 text-amber-600 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400',
      valueColor: 'text-slate-900 dark:text-slate-100',
      pillText: `Tự luyện ${getSubjectMockDurationMinutes(subjectConfig)}p`,
    },
    {
      id: 'daily-time',
      label: 'Thời gian học hôm nay',
      value: formatStudyTimeDigital(dailyStudySeconds),
      icon: Clock,
      iconBox:
        'border-rose-100 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-400',
      valueColor: 'text-slate-900 dark:text-slate-100',
      pillText: 'Hôm nay',
      isTabular: true,
    },
    {
      id: 'total-time',
      label: 'Thời gian học',
      value: formatStudyTimeDigital(totalStudySeconds),
      icon: Timer,
      iconBox:
        'border-teal-100 bg-teal-50 text-teal-600 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-400',
      valueColor: 'text-slate-900 dark:text-slate-100',
      pillText: 'Tích lũy',
      isTabular: true,
    },
    {
      id: 'exercises',
      label: 'Số bài tập đã làm',
      value: `${completedExercisesCount} bài`,
      icon: CheckCircle2,
      iconBox:
        'border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-400',
      valueColor: 'text-slate-900 dark:text-slate-100',
      pillText: 'Luyện tập',
    },
    {
      id: 'mock-avg',
      label: 'Điểm trung bình',
      value: mockAverageLabel,
      subValue: avgPct !== null ? `Độ chính xác trung bình: ${avgPct}%` : null,
      icon: Award,
      iconBox:
        'border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-400',
      valueColor:
        mockCount > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400',
      pillText: 'Thang 150',
      isTextValue: mockCount === 0,
    },
  ];

  const cards = showDailyTaskStats
    ? allCards
    : allCards.filter((card) => card.id !== 'vocab' && card.id !== 'phrasal');

  // Per-Part Accuracy & Weakest Part Analysis
  const partRows = PART_LIST.map(({ key, defaultTitle }) => {
    const stat = partAccuracy?.[key] || { correct: 0, total: 0 };
    const pct = getAccuracyPercent(stat);
    const meta = subjectConfig?.partMeta?.[key];
    return {
      key,
      label: meta?.label || defaultTitle,
      shortTitle: meta?.shortTitle || defaultTitle,
      pct,
      hasData: stat.total > 0,
    };
  });

  const practicedParts = partRows.filter((p) => p.hasData && p.pct !== null);
  const weakestPart =
    practicedParts.length > 0
      ? practicedParts.reduce((min, cur) => (cur.pct < min.pct ? cur : min), practicedParts[0])
      : null;

  const activeSubjectId = subjectConfig?.id || null;
  const scopedSelfStudyHistory = (Array.isArray(mockHistory) ? mockHistory : [])
    .filter((entry) => !activeSubjectId || !entry.subjectId || entry.subjectId === activeSubjectId)
    .map((entry, idx) => ({
      ...entry,
      subjectId: entry.subjectId || activeSubjectId || 'english',
      attemptNum: idx + 1,
    }));

  return (
    <div className="space-y-4">
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar avatarId={avatarId} size="md" title={displayName} />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                Bảng thành tích của {displayName}
              </h1>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Môn: {subjectName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Đang ghi nhận trực tiếp
            </span>
            {onLogout && (
              <button
                type="button"
                data-sound="back"
                onClick={onLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.96] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 cursor-pointer"
              >
                <LogOut className="h-4 w-4" strokeWidth={2.2} />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.id}
              className="card-3d flex flex-col justify-between rounded-2xl p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.iconBox}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                </div>

                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {card.pillText}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p
                  className={`mt-1 font-bold tracking-tight ${card.valueColor} ${
                    card.isTextValue ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                  } ${card.isTabular ? 'tabular-nums' : ''}`}
                >
                  {card.value}
                </p>
                {card.subValue && (
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.subValue}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Per-Part Accuracy & Weakness Analysis */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400">
              <Target className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Độ chính xác theo từng Part • {subjectName}
              </h2>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                So sánh tỷ lệ làm đúng ở từng phần để tập trung ôn điểm yếu
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {partRows.map((row) => {
            const isWeakest = weakestPart?.key === row.key && row.pct < 80;
            let badgeText = 'Chưa có dữ liệu';
            let badgeCls =
              'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
            let valueCls = 'text-slate-400 dark:text-slate-500';

            if (row.pct !== null) {
              if (row.pct >= 75) {
                badgeText = 'Tốt';
                badgeCls =
                  'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300';
                valueCls = 'text-emerald-600 dark:text-emerald-400';
              } else if (row.pct >= 50) {
                badgeText = 'Khá';
                badgeCls =
                  'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300';
                valueCls = 'text-amber-600 dark:text-amber-400';
              } else {
                badgeText = 'Cần ôn';
                badgeCls =
                  'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300';
                valueCls = 'text-rose-600 dark:text-rose-400';
              }
            }

            return (
              <div
                key={row.key}
                className={`rounded-2xl border p-3.5 transition ${
                  isWeakest
                    ? 'border-rose-200 bg-rose-50/50 dark:border-rose-800/60 dark:bg-rose-950/25'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-700/80 dark:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                    {row.shortTitle}
                  </span>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}>
                    {badgeText}
                  </span>
                </div>
                <p className={`mt-2 text-2xl font-bold tabular-nums ${valueCls}`}>
                  {row.pct !== null ? `${row.pct}%` : '--'}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {row.label}
                </p>
              </div>
            );
          })}
        </div>

        {weakestPart && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-800/60 dark:bg-amber-950/30">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={2.2} />
              <span>
                Gợi ý ưu tiên ôn: <strong className="font-bold">{weakestPart.label}</strong> đang
                có độ chính xác thấp nhất ({weakestPart.pct}%).
              </span>
            </div>
            {onSelectPart && (
              <button
                type="button"
                onClick={() => onSelectPart(weakestPart.key)}
                className="inline-flex h-8 items-center gap-1 rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-amber-700 active:scale-[0.98] cursor-pointer"
              >
                <span>Ôn {weakestPart.shortTitle} ngay</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Subject-scoped Practice History only (Lịch sử Tự luyện) */}
      <ExamHistorySection
        mode="practice-only"
        selfStudyHistory={scopedSelfStudyHistory}
        scopedSubjectId={activeSubjectId}
        onReviewSelfStudy={onReviewSelfStudy}
      />
    </div>
  );
}
