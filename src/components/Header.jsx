import {
  FileText,
  BookOpen,
  GitCompareArrows,
  PenLine,
  Timer,
  GraduationCap,
  Award,
  AlertCircle,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';

export const PARTS = [
  {
    key: 'part1',
    shortTitle: 'Part 1',
    label: 'Part 1: Thông báo T/F',
    subtitle: 'Đọc thông báo ngắn & chọn True / False',
    icon: FileText,
  },
  {
    key: 'part2',
    shortTitle: 'Part 2',
    label: 'Part 2: Đọc hiểu',
    subtitle: 'Bài đọc học thuật (T/F & 6 câu A/B/C/D)',
    icon: BookOpen,
  },
  {
    key: 'part3',
    shortTitle: 'Part 3',
    label: 'Part 3: Nối câu',
    subtitle: 'Ghép 4 vế mở đầu với 6 lựa chọn A–F',
    icon: GitCompareArrows,
  },
  {
    key: 'part4',
    shortTitle: 'Part 4',
    label: 'Part 4: Điền từ',
    subtitle: 'Điền 1 từ (ONE word) vào mỗi chỗ trống',
    icon: PenLine,
  },
  {
    key: 'mock',
    shortTitle: 'Thi thử',
    label: '⏱️ Tự luyện (Thi thử)',
    subtitle: 'Đề tổng hợp 25 câu • 55 phút • Thang 150 điểm',
    icon: Timer,
  },
];

export function formatTimeMMSS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function Header({
  activePart,
  onSelectPart,
  counts,
  completedMap,
  mockStatus,
  mockSecondsLeft,
}) {
  const totalItems =
    (counts.part1 || 0) +
    (counts.part2 || 0) +
    (counts.part3 || 0) +
    (counts.part4 || 0);
  const totalDone =
    (completedMap.part1?.length || 0) +
    (completedMap.part2?.length || 0) +
    (completedMap.part3?.length || 0) +
    (completedMap.part4?.length || 0);

  const isLowTime = mockStatus === 'running' && mockSecondsLeft < 300;
  const isExamLocked = activePart === 'mock' && mockStatus === 'running';
  const activeTheme = PART_THEMES[activePart] || PART_THEMES.part1;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  V-SAT English Practice
                </h1>
                <span className="inline-flex items-center rounded-full border border-rose-200/80 bg-rose-50/80 px-2.5 py-0.5 text-[11px] font-medium italic text-rose-600">
                  - JiKhoa With Love -
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {isExamLocked
                  ? 'Chế độ phòng thi tập trung • Không gợi ý • 25 câu (55 phút)'
                  : 'Luyện thi Tiếng Anh chuẩn Ma trận V-SAT • Thang 150 điểm'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mockStatus === 'running' && (
              <button
                type="button"
                onClick={() => onSelectPart('mock')}
                title="Đồng hồ đếm ngược bài thi thử"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  isExamLocked ? 'cursor-default' : 'cursor-pointer'
                } ${
                  isLowTime
                    ? 'border-red-500 bg-red-600 text-white shadow-sm shadow-red-200 animate-pulse'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                {isLowTime ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  <Timer className="h-4 w-4" />
                )}
                <span>Thời gian còn lại: {formatTimeMMSS(mockSecondsLeft)}</span>
              </button>
            )}

            {isExamLocked ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
                ⏱️ Đang làm bài thi thử
              </span>
            ) : (
              <div
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${activeTheme.pillBadge}`}
              >
                <Award className={`h-4 w-4 ${activeTheme.accentIcon}`} />
                <span>
                  Kho đề: <strong>{totalDone}/{totalItems}</strong> bài
                </span>
              </div>
            )}
          </div>
        </div>

        {!isExamLocked && (
          <nav
            aria-label="Chọn phần thi V-SAT"
            className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
          >
          {PARTS.map((part) => {
            const Icon = part.icon;
            const theme = PART_THEMES[part.key] || PART_THEMES.part1;
            const isActive = activePart === part.key;
            const isMock = part.key === 'mock';
            const doneCount = completedMap[part.key]?.length || 0;
            const totalCount = counts[part.key] || 0;

            return (
              <button
                key={part.key}
                type="button"
                onClick={() => onSelectPart(part.key)}
                className={`group flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer sm:px-3 sm:py-2.5 ${
                  isMock ? 'col-span-2 sm:col-span-1' : ''
                } ${isActive ? theme.navActive : theme.navIdle}`}
              >
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <Icon
                    className={`hidden h-4 w-4 shrink-0 sm:block ${
                      isActive ? theme.navIconActive : theme.navIconIdle
                    }`}
                  />
                  <span className="truncate text-[11px] font-semibold sm:text-xs xl:text-[13px]">
                    {part.label}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold sm:px-2 sm:text-[11px] ${
                    isActive ? theme.navBadgeActive : theme.navBadgeIdle
                  }`}
                >
                  {isMock
                    ? mockStatus === 'running'
                      ? formatTimeMMSS(mockSecondsLeft)
                      : '55p'
                    : `${doneCount}/${totalCount}`}
                </span>
              </button>
            );
          })}
          </nav>
        )}
      </div>
    </header>
  );
}
