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
import UserAvatar from './UserAvatar';

const PART_LIST = [
  { key: 'part1', defaultTitle: 'Part 1' },
  { key: 'part2', defaultTitle: 'Part 2' },
  { key: 'part3', defaultTitle: 'Part 3' },
  { key: 'part4', defaultTitle: 'Part 4' },
];

function formatMockDate(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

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
      stripeColor: '#58CC02',
      iconBg: 'bg-[#E8FBD6] border-[#89E219]',
      iconColor: 'text-[#46A302]',
      valueColor: 'text-[#46A302]',
      pillText: primaryDailyOpt.statPill,
      pillBg: 'bg-[#E8FBD6] text-[#46A302] border-[#89E219]',
    },
    {
      id: 'phrasal',
      label: secondaryDailyOpt.statLabel,
      value: `${pvLearnedCount} ${secondaryDailyOpt.statUnit}`,
      icon: Layers,
      stripeColor: '#1CB0F6',
      iconBg: 'bg-[#DDF4FF] border-[#84D8FF]',
      iconColor: 'text-[#1899D6]',
      valueColor: 'text-[#1899D6]',
      pillText: secondaryDailyOpt.statPill,
      pillBg: 'bg-[#DDF4FF] text-[#1899D6] border-[#84D8FF]',
    },
    {
      id: 'mock-count',
      label: 'Lượt tự luyện đề',
      value: `${mockCount} lượt`,
      icon: Trophy,
      stripeColor: '#FF9600',
      iconBg: 'bg-[#FFF4E0] border-[#FFCF80]',
      iconColor: 'text-[#FF9600]',
      valueColor: 'text-[#E58600]',
      pillText: `Tự luyện ${getSubjectMockDurationMinutes(subjectConfig)}p`,
      pillBg: 'bg-[#FFF4E0] text-[#CC7700] border-[#FFCF80]',
    },
    {
      id: 'daily-time',
      label: 'Thời gian học hôm nay',
      value: formatStudyTimeDigital(dailyStudySeconds),
      icon: Clock,
      stripeColor: '#FF4B4B',
      iconBg: 'bg-[#FFDFE0] border-[#FF9E9E]',
      iconColor: 'text-[#FF4B4B]',
      valueColor: 'text-[#EA2B2B]',
      pillText: 'Hôm nay',
      pillBg: 'bg-[#FFDFE0] text-[#EA2B2B] border-[#FF9E9E]',
      isTabular: true,
    },
    {
      id: 'total-time',
      label: 'Thời gian học',
      value: formatStudyTimeDigital(totalStudySeconds),
      icon: Timer,
      stripeColor: '#00CD9C',
      iconBg: 'bg-[#D6FAF0] border-[#6BE5C7]',
      iconColor: 'text-[#00A880]',
      valueColor: 'text-[#009973]',
      pillText: 'Tích lũy',
      pillBg: 'bg-[#D6FAF0] text-[#009973] border-[#6BE5C7]',
      isTabular: true,
    },
    {
      id: 'exercises',
      label: 'Số bài tập đã làm',
      value: `${completedExercisesCount} bài`,
      icon: CheckCircle2,
      stripeColor: '#CE82FF',
      iconBg: 'bg-[#F3E5FF] border-[#DFB5FF]',
      iconColor: 'text-[#9B4DCA]',
      valueColor: 'text-[#8838B8]',
      pillText: '4 phần luyện',
      pillBg: 'bg-[#F3E5FF] text-[#8838B8] border-[#DFB5FF]',
    },
    {
      id: 'mock-avg',
      label: 'Điểm trung bình',
      value: mockAverageLabel,
      subValue: avgPct !== null ? `Độ chính xác trung bình: ${avgPct}%` : null,
      icon: Award,
      stripeColor: '#FFC800',
      iconBg: 'bg-[#FFF6CC] border-[#FFE066]',
      iconColor: 'text-[#D99B00]',
      valueColor: mockCount > 0 ? 'text-[#C68900]' : 'text-[#777777]',
      pillText: 'Thang 150',
      pillBg: 'bg-[#FFF6CC] text-[#B87D00] border-[#FFE066]',
      isTextValue: mockCount === 0,
    },
  ];

  const cards = showDailyTaskStats
    ? allCards
    : allCards.filter((card) => card.id !== 'vocab' && card.id !== 'phrasal');

  // Per-Part Accuracy & Weakest Part Analysis (NO progress bars, NO total counts)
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

  const recentMocks = [...(Array.isArray(mockHistory) ? mockHistory : [])]
    .map((entry, idx) => ({ ...entry, attemptNum: idx + 1 }))
    .reverse()
    .slice(0, 10);

  return (
    <div className="space-y-4">
      <section className="card-3d rounded-2xl border-t-4 border-t-[#00CD9C] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar avatarId={avatarId} size="md" title={displayName} />
            <div className="min-w-0">
              <h1 className="truncate text-base font-black text-[#3C3C3C] sm:text-lg">
                Bảng thành tích của {displayName}
              </h1>
              <p className="text-xs font-bold text-[#777777]">Môn: {subjectName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="badge-3d inline-flex items-center gap-1.5 rounded-full border-2 border-[#6BE5C7] bg-[#D6FAF0] px-3 py-1 text-[11px] font-black text-[#009973]">
              <span className="h-2 w-2 rounded-full bg-[#00CD9C] animate-pulse" />
              Đang ghi nhận trực tiếp
            </span>
            {onLogout && (
              <button
                type="button"
                data-sound="back"
                onClick={onLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl btn-3d btn-3d-white text-[#777777] hover:text-[#EA2B2B] cursor-pointer sm:h-9 sm:w-9"
              >
                <LogOut className="h-4 w-4" strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.id}
              style={{ borderTopColor: card.stripeColor }}
              className="card-3d flex flex-col justify-between rounded-2xl border-t-4 p-5 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${card.iconBg} ${card.iconColor}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.5} />
                </div>

                <span
                  className={`badge-3d rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${card.pillBg}`}
                >
                  {card.pillText}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#777777]">
                  {card.label}
                </p>
                <p
                  className={`mt-1 font-black tracking-tight ${card.valueColor} ${
                    card.isTextValue ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                  } ${card.isTabular ? 'tabular-nums' : ''}`}
                >
                  {card.value}
                </p>
                {card.subValue && (
                  <p className="mt-0.5 text-xs font-extrabold text-[#B87D00]">{card.subValue}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Per-Part Accuracy & Weakness Analysis */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#F0F0F0] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]">
              <Target className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <div>
              <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                Độ chính xác theo từng Part • {subjectName}
              </h2>
              <p className="text-[11px] font-bold text-[#777777]">
                So sánh tỷ lệ làm đúng ở từng phần để tập trung ôn điểm yếu
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {partRows.map((row) => {
            const isWeakest = weakestPart?.key === row.key && row.pct < 80;
            let badgeText = 'Chưa có dữ liệu';
            let badgeCls = 'border-[#E5E5E5] bg-[#F7F7F7] text-[#999999]';
            let valueCls = 'text-[#9CA3AF]';

            if (row.pct !== null) {
              if (row.pct >= 75) {
                badgeText = 'Tốt';
                badgeCls = 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]';
                valueCls = 'text-[#46A302]';
              } else if (row.pct >= 50) {
                badgeText = 'Khá';
                badgeCls = 'border-[#FFC800] bg-[#FFF0CC] text-[#B86800]';
                valueCls = 'text-[#CC7700]';
              } else {
                badgeText = 'Cần ôn';
                badgeCls = 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]';
                valueCls = 'text-[#EA2B2B]';
              }
            }

            return (
              <div
                key={row.key}
                className={`rounded-2xl border-2 border-b-4 p-3.5 transition ${
                  isWeakest
                    ? 'border-[#FF9E9E] bg-[#FFF5F5]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-xs font-black text-[#3C3C3C]">
                    {row.shortTitle}
                  </span>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${badgeCls}`}>
                    {badgeText}
                  </span>
                </div>
                <p className={`mt-2 text-2xl font-black tabular-nums ${valueCls}`}>
                  {row.pct !== null ? `${row.pct}%` : '--'}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-bold text-[#777777]">{row.label}</p>
              </div>
            );
          })}
        </div>

        {weakestPart && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#FFCF80] bg-[#FFF9EB] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#7A4400]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF9600]" strokeWidth={2.5} />
              <span>
                Gợi ý ưu tiên ôn: <strong className="font-black">{weakestPart.label}</strong> đang
                có độ chính xác thấp nhất ({weakestPart.pct}%).
              </span>
            </div>
            {onSelectPart && (
              <button
                type="button"
                onClick={() => onSelectPart(weakestPart.key)}
                className="inline-flex h-8 items-center gap-1 rounded-xl btn-3d btn-3d-orange px-3 text-xs cursor-pointer"
              >
                <span>Ôn {weakestPart.shortTitle} ngay</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Exam History on V-SAT 150 Scale */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
              <Trophy className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Lịch sử Tự luyện đề (Thang 150 điểm)
              </h2>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Hiển thị điểm chuẩn V-SAT trên thang 150 điểm và tỷ lệ phần trăm chính xác
              </p>
            </div>
          </div>
        </div>

        {recentMocks.length === 0 ? (
          <p className="py-5 text-center text-xs font-medium text-slate-500">
            Chưa có lượt tự luyện đề nào cho môn {subjectName}.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {recentMocks.map((entry, idx) => {
              const max = entry.maxScore || 150;
              const pct = Math.round(((Number(entry.score) || 0) / max) * 100);
              return (
                <div
                  key={`${entry.submittedAt}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-2 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                      #{entry.attemptNum}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Lần tự luyện #{entry.attemptNum}
                        {entry.autoSubmitted && (
                          <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                            Hết giờ
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {formatMockDate(entry.submittedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {entry.score}/{max} điểm
                    </span>
                    <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 tabular-nums dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
