export const DEFAULT_VSAT_ROUNDS = [
  { round: 1, month: 12, year: 2026 },
  { round: 2, month: 1, year: 2027 },
  { round: 3, month: 2, year: 2027 },
  { round: 4, month: 3, year: 2027 },
  { round: 5, month: 4, year: 2027 },
  { round: 6, month: 5, year: 2027 },
  { round: 7, month: 6, year: 2027 },
];

export function padTwo(value) {
  return String(Math.max(0, Math.floor(Number(value) || 0))).padStart(2, '0');
}

export function formatMonthYear(month, year) {
  return `Tháng ${padTwo(month)}/${year}`;
}

export function formatShortMonthYear(month, year) {
  return `T${padTwo(month)} / ${year}`;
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

    return {
      round: roundNumber,
      month,
      year,
    };
  });
}

export function getUpcomingVsatSchedule(rounds = DEFAULT_VSAT_ROUNDS, now = new Date()) {
  const currentDate = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const nowKey = currentDate.getFullYear() * 12 + currentDate.getMonth();

  const normalized = normalizeVsatRounds(rounds);
  const enriched = normalized.map((item) => {
    const monthKey = item.year * 12 + (item.month - 1);
    return {
      ...item,
      label: `Đợt ${item.round}`,
      monthYearLabel: formatMonthYear(item.month, item.year),
      shortMonthYear: formatShortMonthYear(item.month, item.year),
      monthKey,
      monthsRemaining: Math.max(0, monthKey - nowKey),
    };
  });

  const upcomingCandidates = enriched
    .filter((item) => item.monthKey >= nowKey)
    .sort((a, b) => a.monthKey - b.monthKey || a.round - b.round);

  const isAllFinished = upcomingCandidates.length === 0;
  const activeRoundBase = isAllFinished
    ? [...enriched].sort((a, b) => b.monthKey - a.monthKey || b.round - a.round)[0]
    : upcomingCandidates[0];

  const monthsRemaining = isAllFinished
    ? 0
    : Math.max(0, activeRoundBase.monthKey - nowKey);
  const isCurrentMonth = !isAllFinished && monthsRemaining === 0;

  const roundsWithStatus = enriched.map((item) => {
    let status = 'future';
    if (isAllFinished || item.monthKey < nowKey) {
      status = 'past';
    } else if (item.round === activeRoundBase.round) {
      status = isCurrentMonth ? 'ongoing' : 'upcoming';
    }
    return {
      ...item,
      status,
    };
  });

  const activeRound =
    roundsWithStatus.find((item) => item.round === activeRoundBase.round) ||
    roundsWithStatus[0];

  const remainingRounds = roundsWithStatus.filter((item) => item.status === 'future');

  return {
    activeRound,
    totalRounds: roundsWithStatus.length,
    monthsRemaining,
    isCurrentMonth,
    isAllFinished,
    roundsWithStatus,
    remainingRounds,
  };
}
