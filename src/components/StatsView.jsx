import { useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Target,
  Timer,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  convertVsatToScale10,
  formatStudyTimeDigital,
  getAccuracyPercent,
} from '../utils/stats';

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
  onExportFullBackup,
  onImportFullBackupFile,
}) {
  const backupInputRef = useRef(null);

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

  const avgScale10 =
    mockCount > 0 && mockAverageScore !== null ? convertVsatToScale10(mockAverageScore) : null;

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
      label: 'Lượt thi thử',
      value: `${mockCount} lượt`,
      icon: Trophy,
      stripeColor: '#FF9600',
      iconBg: 'bg-[#FFF4E0] border-[#FFCF80]',
      iconColor: 'text-[#FF9600]',
      valueColor: 'text-[#E58600]',
      pillText: 'Tự luyện 60p',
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
      label: 'Điểm thi trung bình',
      value: mockAverageLabel,
      subValue: avgScale10 ? `≈ ${avgScale10} / 10 (quy đổi)` : null,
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

  const handleImportChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onImportFullBackupFile?.(file);
  };

  return (
    <div className="space-y-4">
      <input
        ref={backupInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportChange}
        className="hidden"
      />

      <section className="card-3d rounded-2xl border-t-4 border-t-[#00CD9C] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#6BE5C7] bg-[#D6FAF0] text-[#00A880]">
              <BarChart3 className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <h1 className="text-base font-black text-[#3C3C3C] sm:text-lg">
              Thông Số Học Tập • {subjectName}
            </h1>
          </div>
          <span className="badge-3d inline-flex items-center gap-1.5 rounded-full border-2 border-[#6BE5C7] bg-[#D6FAF0] px-3 py-1 text-[11px] font-black text-[#009973]">
            <span className="h-2 w-2 rounded-full bg-[#00CD9C] animate-pulse" />
            Đang ghi nhận trực tiếp
          </span>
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

      {/* Mock Exam History with V-SAT 150 -> Scale 10 Conversion */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#F0F0F0] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#FFCF80] bg-[#FFF4E0] text-[#FF9600]">
              <Trophy className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <div>
              <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                Lịch sử Thi thử &amp; Quy đổi thang 10
              </h2>
              <p className="text-[11px] font-bold text-[#777777]">
                Hiển thị điểm gốc thang 150 kèm mức quy đổi tham khảo sang thang 10
              </p>
            </div>
          </div>
        </div>

        {recentMocks.length === 0 ? (
          <p className="py-5 text-center text-xs font-bold text-[#999999]">
            Chưa có lượt thi thử nào cho môn {subjectName}.
          </p>
        ) : (
          <>
            <div className="mt-3 space-y-2">
              {recentMocks.map((entry, idx) => {
                const max = entry.maxScore || 150;
                const scale10 = convertVsatToScale10(entry.score, max);
                return (
                  <div
                    key={`${entry.submittedAt}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#F0F0F0] bg-[#FAFAFA] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-lg border border-[#FFCF80] bg-[#FFF4E0] px-2 text-xs font-black text-[#CC7700]">
                        #{entry.attemptNum}
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#3C3C3C]">
                          Lần thi thử #{entry.attemptNum}
                          {entry.autoSubmitted && (
                            <span className="ml-1.5 rounded bg-[#FFDFE0] px-1.5 py-0.5 text-[10px] font-black text-[#EA2B2B]">
                              Hết giờ
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] font-semibold text-[#777777]">
                          {formatMockDate(entry.submittedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-[#3C3C3C] tabular-nums">
                        {entry.score}/{max}
                      </span>
                      <span className="rounded-lg border border-[#89E219] bg-[#D7FFB8] px-2.5 py-1 text-xs font-black text-[#46A302] tabular-nums">
                        ≈ {scale10} / 10
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11px] font-semibold text-[#999999]">
              * Quy đổi tham khảo theo tỷ lệ tuyến tính: (Điểm V-SAT / 150) × 10.
            </p>
          </>
        )}
      </section>

      {/* Full Backup & Restore (.json) */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
              Sao lưu &amp; Khôi phục dữ liệu (.json)
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#777777]">
              Xuất hoặc nhập toàn bộ dữ liệu các môn: bộ đếm tích lũy, câu đã lưu, câu sai, độ
              chính xác từng Part &amp; lịch sử thi thử.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onExportFullBackup?.()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl btn-3d btn-3d-blue px-3.5 text-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Xuất file sao lưu (.json)</span>
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3.5 text-xs cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>Khôi phục dữ liệu</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
