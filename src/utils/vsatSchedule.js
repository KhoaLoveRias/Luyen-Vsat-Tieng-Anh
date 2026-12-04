export const DEFAULT_VSAT_ROUNDS = [
  {
    round: 1,
    month: 12,
    year: 2026,
    examStart: '2026-12-25',
    examEnd: '2026-12-27',
    regStart: '2026-12-05',
    regEnd: '2026-12-17',
  },
  {
    round: 2,
    month: 1,
    year: 2027,
    examStart: '2027-01-15',
    examEnd: '2027-01-17',
    regStart: '2026-12-15',
    regEnd: '2027-01-04',
  },
  {
    round: 3,
    month: 2,
    year: 2027,
    examStart: '2027-02-26',
    examEnd: '2027-02-28',
    regStart: '2027-01-18',
    regEnd: '2027-02-14',
  },
  {
    round: 4,
    month: 3,
    year: 2027,
    examStart: '2027-03-18',
    examEnd: '2027-03-21',
    regStart: '2027-02-15',
    regEnd: '2027-03-06',
  },
  {
    round: 5,
    month: 4,
    year: 2027,
    examStart: '2027-04-07',
    examEnd: '2027-04-11',
    regStart: '2027-03-08',
    regEnd: '2027-03-24',
  },
  {
    round: 6,
    month: 5,
    year: 2027,
    examStart: '2027-05-12',
    examEnd: '2027-05-16',
    regStart: '2027-03-25',
    regEnd: '2027-04-28',
  },
  {
    round: 7,
    month: 6,
    year: 2027,
    examStart: '2027-06-15',
    examEnd: '2027-06-20',
    regStart: '2027-05-10',
    regEnd: '2027-06-02',
  },
  {
    round: 8,
    month: 6,
    year: 2027,
    examStart: '2027-06-30',
    examEnd: '2027-07-04',
    regStart: '2027-06-06',
    regEnd: '2027-06-20',
  },
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function padTwo(value) {
  return String(Math.max(0, Math.floor(Number(value) || 0))).padStart(2, '0');
}

export function formatMonthYear(month, year) {
  return `Tháng ${padTwo(month)}/${year}`;
}

export function formatShortMonthYear(month, year) {
  return `T${padTwo(month)} / ${year}`;
}

function parseIsoDateParts(isoDate) {
  if (typeof isoDate !== 'string' || !ISO_DATE_RE.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  return { year: y, month: m, day: d };
}

function isoDateToUtcMs(isoDate) {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return null;
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

export function formatIsoDateFull(isoDate) {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return '—';
  return `${padTwo(parts.day)}/${padTwo(parts.month)}/${parts.year}`;
}

export function formatIsoDateRange(startIso, endIso) {
  const start = parseIsoDateParts(startIso);
  const end = parseIsoDateParts(endIso);
  if (!start || !end) return '—';
  if (start.year === end.year) {
    return `${padTwo(start.day)}/${padTwo(start.month)} – ${padTwo(end.day)}/${padTwo(end.month)}/${end.year}`;
  }
  return `${padTwo(start.day)}/${padTwo(start.month)}/${start.year} – ${padTwo(end.day)}/${padTwo(end.month)}/${end.year}`;
}

export function getVietnamTodayKey(now = new Date()) {
  const d = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to local date below
  }
  return `${d.getFullYear()}-${padTwo(d.getMonth() + 1)}-${padTwo(d.getDate())}`;
}

export function normalizeVsatRounds(rounds) {
  const source = Array.isArray(rounds) ? rounds : [];
  return DEFAULT_VSAT_ROUNDS.map((fallback, idx) => {
    const roundNumber = idx + 1;
    const matched =
      source.find((item) => item && Number(item.round) === roundNumber) || source[idx];

    const parsedMonth = Number(matched?.month);
    const parsedYear = Number(matched?.year);

    const month =
      Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
        ? parsedMonth
        : fallback.month;
    const year =
      Number.isInteger(parsedYear) && parsedYear >= 2020 && parsedYear <= 2099
        ? parsedYear
        : fallback.year;

    const examStart =
      typeof matched?.examStart === 'string' && ISO_DATE_RE.test(matched.examStart)
        ? matched.examStart
        : fallback.examStart;
    const examEnd =
      typeof matched?.examEnd === 'string' && ISO_DATE_RE.test(matched.examEnd)
        ? matched.examEnd
        : fallback.examEnd;
    const regStart =
      typeof matched?.regStart === 'string' && ISO_DATE_RE.test(matched.regStart)
        ? matched.regStart
        : fallback.regStart;
    const regEnd =
      typeof matched?.regEnd === 'string' && ISO_DATE_RE.test(matched.regEnd)
        ? matched.regEnd
        : fallback.regEnd;

    return {
      round: roundNumber,
      month,
      year,
      examStart,
      examEnd,
      regStart,
      regEnd,
    };
  });
}

function getRoundStatus(item, todayKey) {
  if (todayKey > item.examEnd) {
    return { code: 'ended', label: 'Đã kết thúc' };
  }
  if (todayKey >= item.examStart && todayKey <= item.examEnd) {
    return { code: 'exam_ongoing', label: 'Đang thi' };
  }
  if (todayKey >= item.regStart && todayKey <= item.regEnd) {
    return { code: 'reg_open', label: 'Đang mở đăng ký' };
  }
  if (todayKey > item.regEnd && todayKey < item.examStart) {
    return { code: 'exam_upcoming', label: 'Sắp thi' };
  }
  return { code: 'reg_upcoming', label: 'Sắp mở đăng ký' };
}

export function getUpcomingVsatSchedule(rounds = DEFAULT_VSAT_ROUNDS, now = new Date()) {
  const currentDate = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const todayKey = getVietnamTodayKey(currentDate);
  const todayUtcMs = isoDateToUtcMs(todayKey);
  const todayParts = parseIsoDateParts(todayKey);
  const nowMonthKey = todayParts
    ? todayParts.year * 12 + (todayParts.month - 1)
    : currentDate.getFullYear() * 12 + currentDate.getMonth();

  const normalized = normalizeVsatRounds(rounds);
  const enriched = normalized.map((item) => {
    const monthKey = item.year * 12 + (item.month - 1);
    const examStartMs = isoDateToUtcMs(item.examStart);
    const daysUntilExam =
      examStartMs !== null && todayUtcMs !== null
        ? Math.max(0, Math.round((examStartMs - todayUtcMs) / MS_PER_DAY))
        : 0;
    const roundStatusObj = getRoundStatus(item, todayKey);

    return {
      ...item,
      roundCode: padTwo(item.round),
      label: `Đợt ${padTwo(item.round)}`,
      monthYearLabel: formatMonthYear(item.month, item.year),
      shortMonthYear: formatShortMonthYear(item.month, item.year),
      examStartLabel: formatIsoDateFull(item.examStart),
      examRangeLabel: formatIsoDateRange(item.examStart, item.examEnd),
      regRangeLabel: formatIsoDateRange(item.regStart, item.regEnd),
      monthKey,
      monthsRemaining: Math.max(0, monthKey - nowMonthKey),
      daysUntilExam,
      roundStatus: roundStatusObj.code,
      roundStatusLabel: roundStatusObj.label,
    };
  });

  const unfinished = enriched
    .filter((item) => item.roundStatus !== 'ended')
    .sort((a, b) => a.examStart.localeCompare(b.examStart) || a.round - b.round);

  const isAllFinished = unfinished.length === 0;
  const activeRoundBase = isAllFinished
    ? enriched[enriched.length - 1]
    : unfinished[0];

  const daysRemaining = isAllFinished ? 0 : activeRoundBase.daysUntilExam;
  const monthsRemaining = isAllFinished
    ? 0
    : Math.max(0, activeRoundBase.monthKey - nowMonthKey);
  const isCurrentMonth = !isAllFinished && monthsRemaining === 0;
  const isExamOngoing = !isAllFinished && activeRoundBase.roundStatus === 'exam_ongoing';

  const roundsWithStatus = enriched.map((item) => ({
    ...item,
    isHighlighted: !isAllFinished && item.round === activeRoundBase.round,
    status:
      item.roundStatus === 'ended'
        ? 'past'
        : item.round === activeRoundBase.round
          ? isExamOngoing
            ? 'ongoing'
            : 'upcoming'
          : 'future',
  }));

  const activeRound =
    roundsWithStatus.find((item) => item.round === activeRoundBase.round) ||
    roundsWithStatus[0];

  const remainingRounds = roundsWithStatus.filter((item) => item.roundStatus !== 'ended');

  return {
    todayKey,
    activeRound,
    totalRounds: roundsWithStatus.length,
    daysRemaining,
    monthsRemaining,
    isCurrentMonth,
    isExamOngoing,
    isAllFinished,
    roundsWithStatus,
    remainingRounds,
  };
}
