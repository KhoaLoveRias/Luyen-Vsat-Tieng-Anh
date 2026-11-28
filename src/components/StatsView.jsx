import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Timer,
  Trophy,
} from 'lucide-react';
import {
  formatStudyTimeDigital,
  formatStudyTimeVietnamese,
} from '../utils/stats';

export default function StatsView({
  vocabLearnedCount = 0,
  vocabTotal = 120,
  pvLearnedCount = 0,
  pvTotal = 120,
  mockCount = 0,
  mockAverageLabel = 'Chưa có dữ liệu',
  mockBestScore = null,
  dailyStudySeconds = 0,
  totalStudySeconds = 0,
  completedExercisesCount = 0,
}) {
  const cards = [
    {
      id: 'vocab',
      label: 'Từ vựng đã học',
      value: `${vocabLearnedCount} từ`,
      caption: 'Tổng từ vựng tích lũy vĩnh viễn từ Daily Task',
      icon: BookOpen,
      stripeColor: '#58CC02',
      iconBg: 'bg-[#E8FBD6] border-[#89E219]',
      iconColor: 'text-[#46A302]',
      valueColor: 'text-[#46A302]',
      pillText: 'Từ vựng V-SAT',
      pillBg: 'bg-[#E8FBD6] text-[#46A302] border-[#89E219]',
    },
    {
      id: 'phrasal',
      label: 'Phrasal verb đã học',
      value: `${pvLearnedCount} cụm`,
      caption: 'Tổng cụm động từ tích lũy vĩnh viễn từ Daily Task',
      icon: Layers,
      stripeColor: '#1CB0F6',
      iconBg: 'bg-[#DDF4FF] border-[#84D8FF]',
      iconColor: 'text-[#1899D6]',
      valueColor: 'text-[#1899D6]',
      pillText: 'Cụm động từ',
      pillBg: 'bg-[#DDF4FF] text-[#1899D6] border-[#84D8FF]',
    },
    {
      id: 'mock-count',
      label: 'Lượt thi thử',
      value: `${mockCount} lượt`,
      caption: 'Tổng số đề thi thử 60 phút đã nộp',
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
      caption: `${formatStudyTimeVietnamese(dailyStudySeconds)} • Tự reset qua ngày mới`,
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
      caption: `${formatStudyTimeVietnamese(totalStudySeconds)} • Tổng tích lũy`,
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
      caption: 'Cộng dồn vĩnh viễn qua Part 1, 2, 3 & 4',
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
      caption:
        mockCount > 0 && mockBestScore !== null
          ? `Điểm cao nhất: ${mockBestScore} / 150`
          : 'Hoàn thành 1 lượt thi thử để xem điểm',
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

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border-2 border-[#E5E5E5] border-t-4 border-t-[#00CD9C] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#6BE5C7] bg-[#D6FAF0] text-[#00A880]">
              <BarChart3 className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-base font-black text-[#3C3C3C] sm:text-lg">
                Thông Số Học Tập
              </h1>
              <p className="mt-0.5 text-xs font-bold text-[#777777] sm:text-sm">
                Ghi nhận tự động theo thời gian thực và lưu trữ bền vững trên thiết bị của bạn
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#6BE5C7] bg-[#D6FAF0] px-3 py-1 text-[11px] font-black text-[#009973]">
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
              className="flex flex-col justify-between rounded-2xl border-2 border-[#E5E5E5] border-b-4 border-t-4 bg-white p-5 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 ${card.iconBg} ${card.iconColor}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.5} />
                </div>

                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${card.pillBg}`}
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
              </div>

              <p className="mt-3 border-t border-[#F0F0F0] pt-2.5 text-xs font-bold leading-snug text-[#777777]">
                {card.caption}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
