import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Info,
  Minus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  CUTOFF_YEARS,
  DEFAULT_SCALE_LABEL,
  filterAndSortUniversityMajors,
  getMajorTrend,
  getUniversityCombinations,
} from '../data/vsatUniversityCutoffs';
import {
  getMajorGroupInfo,
  getUniversityMajorGroups,
  groupMajorsByCategory,
} from '../utils/majorGroups';

const SORT_OPTIONS = [
  { key: 'default', label: 'Mặc định' },
  { key: 'score-desc', label: 'Cao → Thấp' },
  { key: 'score-asc', label: 'Thấp → Cao' },
];

function formatScoreValue(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  return val.toFixed(2).replace('.', ',');
}

function formatDeltaValue(delta) {
  if (typeof delta !== 'number' || !Number.isFinite(delta)) return '—';
  const formatted = Math.abs(delta).toFixed(2).replace('.', ',');
  if (delta > 0) return `+${formatted}`;
  if (delta < 0) return `-${formatted}`;
  return '0,00';
}

function TrendBadge({ trend }) {
  if (!trend || trend.direction === 'none') {
    return (
      <span
        title="Chưa đủ dữ liệu 2 năm để đối chiếu biến động"
        className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
      >
        —
      </span>
    );
  }

  if (trend.direction === 'up') {
    return (
      <span
        title={`Tăng ${formatDeltaValue(trend.delta)} điểm (${trend.latestYear} so với ${trend.prevYear})`}
        className="inline-flex items-center gap-0.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300"
      >
        <ArrowUp className="h-3 w-3 shrink-0" strokeWidth={2.4} />
        <span>{formatDeltaValue(trend.delta)}</span>
      </span>
    );
  }

  if (trend.direction === 'down') {
    return (
      <span
        title={`Giảm ${formatDeltaValue(trend.delta)} điểm (${trend.latestYear} so với ${trend.prevYear})`}
        className="inline-flex items-center gap-0.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300"
      >
        <ArrowDown className="h-3 w-3 shrink-0" strokeWidth={2.4} />
        <span>{formatDeltaValue(trend.delta)}</span>
      </span>
    );
  }

  return (
    <span
      title={`Giữ nguyên (${trend.latestYear} so với ${trend.prevYear})`}
      className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
    >
      <Minus className="h-3 w-3 shrink-0" strokeWidth={2.4} />
      <span>0,00</span>
    </span>
  );
}

function DesktopMajorRow({ major, years, latestYear, showGroupTag }) {
  const trend = getMajorTrend(major.scores, years);
  const groupInfo = showGroupTag ? getMajorGroupInfo(major) : null;

  return (
    <tr className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
      <td className="px-3 py-2 align-top font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
        {major.code}
      </td>
      <td className="px-3 py-2 align-top">
        <p className="text-[13px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
          {major.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {groupInfo && (
            <span
              title={groupInfo.label}
              className="inline-flex items-center rounded-md border border-blue-200/80 bg-blue-50/70 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300"
            >
              {groupInfo.shortLabel}
            </span>
          )}
          {(major.combinations || []).map((combo) => (
            <span
              key={combo}
              className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {combo}
            </span>
          ))}
        </div>
      </td>
      {years.map((year) => {
        const val = major.scores?.[year];
        const isLatest = year === latestYear;
        const isNull = val === null || val === undefined;
        return (
          <td
            key={year}
            title={
              isNull
                ? `Năm ${year} chưa công bố điểm chuẩn thang 30 tách riêng hoặc áp dụng thang điểm khác`
                : undefined
            }
            className={`px-3 py-2 text-right align-top text-[13px] tabular-nums ${
              isLatest
                ? 'bg-blue-50/50 font-bold text-blue-700 dark:bg-blue-950/30 dark:text-blue-300'
                : isNull
                  ? 'font-medium text-slate-400 dark:text-slate-500'
                  : 'font-semibold text-slate-700 dark:text-slate-200'
            }`}
          >
            {formatScoreValue(val)}
          </td>
        );
      })}
      <td className="px-3 py-2 text-right align-top">
        <TrendBadge trend={trend} />
      </td>
    </tr>
  );
}

function MobileMajorCard({ major, years, latestYear, showGroupTag }) {
  const trend = getMajorTrend(major.scores, years);
  const groupInfo = showGroupTag ? getMajorGroupInfo(major) : null;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            {major.code}
          </span>
          <h3 className="mt-0.5 text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
            {major.name}
          </h3>
        </div>
        <TrendBadge trend={trend} />
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        {groupInfo && (
          <span
            title={groupInfo.label}
            className="inline-flex items-center rounded-md border border-blue-200/80 bg-blue-50/70 px-1.5 py-0.5 text-[10.5px] font-semibold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300"
          >
            {groupInfo.shortLabel}
          </span>
        )}
        {(major.combinations || []).map((combo) => (
          <span
            key={combo}
            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {combo}
          </span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {years.map((year) => {
          const val = major.scores?.[year];
          const isLatest = year === latestYear;
          const isNull = val === null || val === undefined;
          return (
            <div
              key={year}
              className={`rounded-lg border px-2 py-1.5 text-center ${
                isLatest
                  ? 'border-blue-200 bg-blue-50/70 dark:border-blue-800/70 dark:bg-blue-950/40'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/60'
              }`}
            >
              <p
                className={`text-[10px] font-bold uppercase tabular-nums ${
                  isLatest
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {year}
              </p>
              <p
                className={`mt-0.5 text-sm tabular-nums ${
                  isLatest
                    ? 'font-bold text-blue-700 dark:text-blue-300'
                    : isNull
                      ? 'font-medium text-slate-400 dark:text-slate-500'
                      : 'font-bold text-slate-800 dark:text-slate-200'
                }`}
              >
                {formatScoreValue(val)}
              </p>
            </div>
          );
        })}
      </div>
    </article>
  );
}

export default function UniversityCutoffModal({ university, cutoffData, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('Tất cả');
  const [combination, setCombination] = useState('Tất cả');
  const [sortBy, setSortBy] = useState('default');
  const [collapsedGroups, setCollapsedGroups] = useState({});

  useEffect(() => {
    setQuery('');
    setSelectedGroup('Tất cả');
    setCombination('Tất cả');
    setSortBy('default');
    setCollapsedGroups({});
  }, [university?.code]);

  useEffect(() => {
    if (!university) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [university, onClose]);

  const years = useMemo(
    () => (Array.isArray(cutoffData?.years) && cutoffData.years.length > 0 ? cutoffData.years : CUTOFF_YEARS),
    [cutoffData?.years]
  );

  const majors = useMemo(() => cutoffData?.majors || [], [cutoffData?.majors]);

  const combinations = useMemo(() => getUniversityCombinations(majors), [majors]);

  const availableGroups = useMemo(() => getUniversityMajorGroups(majors), [majors]);

  const filteredMajors = useMemo(
    () =>
      filterAndSortUniversityMajors(majors, {
        query,
        group: selectedGroup,
        combination,
        sortBy,
        years,
      }),
    [majors, query, selectedGroup, combination, sortBy, years]
  );

  const isGroupedMode = selectedGroup === 'Tất cả' && sortBy === 'default';

  const groupedSections = useMemo(
    () => (isGroupedMode ? groupMajorsByCategory(filteredMajors) : []),
    [filteredMajors, isGroupedMode]
  );

  const latestYear = useMemo(() => {
    for (let i = years.length - 1; i >= 0; i -= 1) {
      const yr = years[i];
      if (majors.some((m) => typeof m?.scores?.[yr] === 'number' && Number.isFinite(m.scores[yr]))) {
        return yr;
      }
    }
    return years[years.length - 1];
  }, [majors, years]);

  if (!university) return null;

  const scaleLabel = cutoffData?.scaleLabel || DEFAULT_SCALE_LABEL;
  const hasActiveFilters =
    query.trim() !== '' ||
    selectedGroup !== 'Tất cả' ||
    combination !== 'Tất cả' ||
    sortBy !== 'default';

  const resetFilters = () => {
    setQuery('');
    setSelectedGroup('Tất cả');
    setCombination('Tất cả');
    setSortBy('default');
  };

  const toggleGroupCollapse = (groupId) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cutoff-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 py-2 backdrop-blur-[2px] sm:py-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className="animate-modal-pop-in mx-2 flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:mx-4 md:max-h-[92vh]">
        {/* Modal Header (1 compact row) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="inline-flex shrink-0 items-center justify-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-300">
              {university.code}
            </span>
            <h2
              id="cutoff-modal-title"
              title={university.name}
              className="min-w-0 truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base"
            >
              {university.name}
            </h2>
            <span
              title={scaleLabel}
              className="inline-flex shrink-0 items-center rounded-md border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-300"
            >
              Thang 30
            </span>
          </div>

          <button
            type="button"
            data-sound="back"
            onClick={onClose}
            aria-label="Đóng bảng điểm chuẩn"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.3} />
          </button>
        </div>

        {/* Compact Filter, Sort & Group Pills */}
        <div className="shrink-0 space-y-1.5 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  strokeWidth={2.2}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm tên ngành, mã ngành hoặc nhóm ngành..."
                  className={`h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 ${
                    query ? 'pr-7' : 'pr-2.5'
                  } text-base font-medium text-slate-900 placeholder:text-xs placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 md:h-8 md:text-xs`}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-950/50 md:h-8 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" />
                  <span>Xóa lọc</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 md:shrink-0 md:gap-2">
              <select
                aria-label="Lọc theo tổ hợp môn"
                value={combination}
                onChange={(e) => setCombination(e.target.value)}
                className="h-7 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-1.5 py-0 text-[11px] font-medium leading-normal text-slate-700 outline-none transition focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:h-8 md:flex-none md:max-w-[140px] md:px-2 md:text-xs"
              >
                <option value="Tất cả">Tất cả tổ hợp</option>
                {combinations.map((combo) => (
                  <option key={combo} value={combo}>
                    {combo}
                  </option>
                ))}
              </select>

              <div
                role="group"
                aria-label="Sắp xếp theo điểm chuẩn"
                className="inline-flex h-7 shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800 md:h-8"
              >
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      data-sound="tick"
                      onClick={() => setSortBy(opt.key)}
                      className={`inline-flex h-full items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer md:px-2 md:py-1 md:text-xs ${
                        active
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {opt.key === 'default' && <ArrowUpDown className="hidden h-3 w-3 md:inline-block" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 1-Line Major Group Category Pills */}
          {availableGroups.length > 0 && (
            <div
              role="group"
              aria-label="Lọc theo nhóm ngành"
              className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto"
            >
              <button
                type="button"
                data-sound="tick"
                onClick={() => setSelectedGroup('Tất cả')}
                className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                  selectedGroup === 'Tất cả'
                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300'
                }`}
              >
                {selectedGroup === 'Tất cả' && (query.trim() !== '' || combination !== 'Tất cả')
                  ? `Tất cả (${filteredMajors.length}/${majors.length})`
                  : `Tất cả (${majors.length})`}
              </button>
              {availableGroups.map((g) => {
                const active = selectedGroup === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    data-sound="tick"
                    onClick={() => setSelectedGroup(g.id)}
                    className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300'
                    }`}
                  >
                    {g.label} ({g.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="custom-scrollbar flex-1 overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950/60">
          {filteredMajors.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <Info className="h-8 w-8 text-slate-400" strokeWidth={2} />
              <p className="mt-2.5 text-sm font-bold text-slate-800 dark:text-slate-200">
                Không tìm thấy ngành phù hợp
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                Thử tìm bằng từ khóa khác (không dấu hoặc có dấu) hoặc đặt lại bộ lọc nhóm ngành / tổ hợp.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3.5 inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Xóa lọc</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table (>= 768px) */}
              <div className="hidden md:block">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th scope="col" className="w-[96px] px-3 py-2">
                        Mã ngành
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Tên ngành &amp; Tổ hợp
                      </th>
                      {years.map((year) => {
                        const isLatest = year === latestYear;
                        return (
                          <th
                            key={year}
                            scope="col"
                            className={`w-[80px] px-3 py-2 text-right tabular-nums ${
                              isLatest
                                ? 'bg-blue-50/70 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                : ''
                            }`}
                          >
                            {year}
                          </th>
                        );
                      })}
                      <th scope="col" className="w-[96px] px-3 py-2 text-right">
                        Biến động
                      </th>
                    </tr>
                  </thead>

                  {isGroupedMode ? (
                    groupedSections.map((section) => {
                      const isCollapsed = Boolean(collapsedGroups[section.id]);
                      return (
                        <tbody
                          key={section.id}
                          className="divide-y divide-slate-200/80 bg-white text-sm dark:divide-slate-800 dark:bg-slate-900"
                        >
                          <tr className="border-y border-slate-200/90 bg-slate-100/90 dark:border-slate-800 dark:bg-slate-800/75">
                            <td colSpan={years.length + 3} className="p-0">
                              <button
                                type="button"
                                data-sound="tick"
                                aria-expanded={!isCollapsed}
                                onClick={() => toggleGroupCollapse(section.id)}
                                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition-colors hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                                  {isCollapsed ? (
                                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" strokeWidth={2.2} />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                                  )}
                                  <span>{section.label}</span>
                                </span>
                                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                  {section.majors.length} ngành
                                </span>
                              </button>
                            </td>
                          </tr>
                          {!isCollapsed &&
                            section.majors.map((major) => (
                              <DesktopMajorRow
                                key={major.code}
                                major={major}
                                years={years}
                                latestYear={latestYear}
                                showGroupTag={false}
                              />
                            ))}
                        </tbody>
                      );
                    })
                  ) : (
                    <tbody className="divide-y divide-slate-200/80 bg-white text-sm dark:divide-slate-800 dark:bg-slate-900">
                      {filteredMajors.map((major) => (
                        <DesktopMajorRow
                          key={major.code}
                          major={major}
                          years={years}
                          latestYear={latestYear}
                          showGroupTag
                        />
                      ))}
                    </tbody>
                  )}
                </table>
              </div>

              {/* Mobile Cards (< 768px) */}
              <div className="space-y-2.5 p-3 md:hidden">
                {isGroupedMode ? (
                  groupedSections.map((section) => {
                    const isCollapsed = Boolean(collapsedGroups[section.id]);
                    return (
                      <section key={section.id} className="space-y-2">
                        <button
                          type="button"
                          data-sound="tick"
                          aria-expanded={!isCollapsed}
                          onClick={() => toggleGroupCollapse(section.id)}
                          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-100/90 px-3 py-1.5 text-left text-xs transition-colors hover:bg-slate-200/60 dark:border-slate-800 dark:bg-slate-800/80 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                            {isCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5 text-slate-500" strokeWidth={2.2} />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                            )}
                            <span>{section.label}</span>
                          </span>
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                            {section.majors.length} ngành
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="space-y-2">
                            {section.majors.map((major) => (
                              <MobileMajorCard
                                key={major.code}
                                major={major}
                                years={years}
                                latestYear={latestYear}
                                showGroupTag={false}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })
                ) : (
                  <div className="space-y-2">
                    {filteredMajors.map((major) => (
                      <MobileMajorCard
                        key={major.code}
                        major={major}
                        years={years}
                        latestYear={latestYear}
                        showGroupTag
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
