import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Search,
  Shuffle,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import literatureEvidence from '../data/literatureEvidence.json';
import {
  EVIDENCE_TAGS,
  createShuffledIndices,
  filterEvidenceItems,
  findMatchingTags,
  prepareEvidenceIndex,
} from '../utils/evidenceSearch';
import { isTypingElement } from '../utils/keyboardPractice';

const PAGE_SIZE = 24;
const DESKTOP_COLLAPSED_TAG_COUNT = 9;

const TYPE_OPTIONS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'nlxh', label: 'Nghị luận xã hội' },
  { key: 'nlvh', label: 'Nghị luận văn học' },
];

export default function LiteratureEvidenceView({ shortcutsBlocked = false }) {
  const [activeTab, setActiveTab] = useState('random'); // 'random' | 'browse'

  // Random Study Mode state
  const [randomTypeFilter, setRandomTypeFilter] = useState('all');
  const [deck, setDeck] = useState(() => createShuffledIndices(literatureEvidence.length));
  const [cursor, setCursor] = useState(0);
  const [history, setHistory] = useState([]);

  // Browse / Search Mode state
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState(null);
  const [browseTypeFilter, setBrowseTypeFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const activeTagRef = useRef(null);

  // Copy feedback
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  const indexedItems = useMemo(() => prepareEvidenceIndex(literatureEvidence), []);

  const randomPool = useMemo(() => {
    if (randomTypeFilter === 'all') return indexedItems;
    return indexedItems.filter((item) => item.type === randomTypeFilter);
  }, [indexedItems, randomTypeFilter]);

  // Reset shuffled deck when randomPool length/scope changes
  useEffect(() => {
    setDeck(createShuffledIndices(randomPool.length));
    setCursor(0);
    setHistory([]);
  }, [randomPool.length, randomTypeFilter]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const currentRandomIdx =
    randomPool.length > 0 && deck.length === randomPool.length ? deck[cursor] : 0;
  const currentRandomItem = randomPool[currentRandomIdx] || null;

  const handleNextRandom = useCallback(() => {
    if (randomPool.length === 0) return;
    setHistory((prev) => [...prev.slice(-39), currentRandomIdx]);

    if (cursor + 1 < deck.length) {
      setCursor((prev) => prev + 1);
    } else {
      setDeck(createShuffledIndices(randomPool.length, currentRandomIdx));
      setCursor(0);
    }
  }, [randomPool.length, currentRandomIdx, cursor, deck.length]);

  const handlePrevRandom = useCallback(() => {
    if (history.length === 0) return;
    const prevIdx = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    const foundPos = deck.indexOf(prevIdx);
    if (foundPos !== -1) {
      setCursor(foundPos);
    } else {
      setDeck((prev) => {
        const next = [...prev];
        next[0] = prevIdx;
        return next;
      });
      setCursor(0);
    }
  }, [history, deck]);

  // Keyboard shortcuts for Random tab (Space / ArrowRight -> next, ArrowLeft -> prev)
  useEffect(() => {
    if (activeTab !== 'random' || shortcutsBlocked) return undefined;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingElement(document.activeElement)) return;

      if (event.key === 'ArrowRight' || event.code === 'Space') {
        event.preventDefault();
        handleNextRandom();
      } else if (event.key === 'ArrowLeft') {
        if (history.length > 0) {
          event.preventDefault();
          handlePrevRandom();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, shortcutsBlocked, handleNextRandom, handlePrevRandom, history.length]);

  const handleCopyEvidence = useCallback((item) => {
    if (!item || typeof navigator === 'undefined' || !navigator.clipboard) return;
    const text = `${item.title}\n${item.content}`;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(item.id);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => {});
  }, []);

  const handleJumpToTag = useCallback((tag) => {
    setSelectedTag(tag);
    setQuery('');
    setBrowseTypeFilter('all');
    setVisibleCount(PAGE_SIZE);
    setActiveTab('browse');
  }, []);

  // Browse / Search derived lists
  const tagCounts = useMemo(() => {
    const counts = Object.fromEntries(EVIDENCE_TAGS.map((t) => [t, 0]));
    for (const item of indexedItems) {
      if (browseTypeFilter !== 'all' && item.type !== browseTypeFilter) continue;
      if (Array.isArray(item.tags)) {
        for (const tag of item.tags) {
          if (counts[tag] !== undefined) counts[tag] += 1;
        }
      }
    }
    return counts;
  }, [indexedItems, browseTypeFilter]);

  const matchedTagsFromQuery = useMemo(() => findMatchingTags(query), [query]);

  const filteredItems = useMemo(
    () =>
      filterEvidenceItems(indexedItems, {
        query,
        selectedTag,
        typeFilter: browseTypeFilter,
      }),
    [indexedItems, query, selectedTag, browseTypeFilter]
  );

  // Reset pagination when search filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, selectedTag, browseTypeFilter]);

  // Smoothly keep the selected tag visible in the horizontal mobile strip when collapsed
  useEffect(() => {
    if (activeTab !== 'browse' || tagsExpanded || !selectedTag) return;
    activeTagRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  }, [activeTab, tagsExpanded, selectedTag]);

  const selectedTagIndex = selectedTag ? EVIDENCE_TAGS.indexOf(selectedTag) : -1;
  const hiddenDesktopTagCount = Math.max(
    0,
    EVIDENCE_TAGS.length -
      DESKTOP_COLLAPSED_TAG_COUNT -
      (selectedTagIndex >= DESKTOP_COLLAPSED_TAG_COUNT ? 1 : 0)
  );

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const hasActiveBrowseFilter = Boolean(
    query.trim() || selectedTag !== null || browseTypeFilter !== 'all'
  );

  const handleResetBrowseFilters = useCallback(() => {
    setQuery('');
    setSelectedTag(null);
    setBrowseTypeFilter('all');
    setVisibleCount(PAGE_SIZE);
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 py-1 sm:space-y-5 sm:py-2">
      {/* Header + 2 Mini-tabs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400">
              <BookMarked className="h-5 w-5" strokeWidth={2.3} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
                Tổng hợp dẫn chứng Ngữ văn
              </h1>
              <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-500 sm:text-sm dark:text-slate-400">
                {literatureEvidence.length} dẫn chứng chọn lọc • {EVIDENCE_TAGS.length} chủ đề trọng tâm
              </p>
            </div>
          </div>

          {/* Segmented 2-Mini-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Chế độ học dẫn chứng"
            className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 sm:w-auto sm:inline-grid dark:border-slate-700 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'random'}
              data-sound="nav"
              onClick={() => setActiveTab('random')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                activeTab === 'random'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
              <span>Học dẫn chứng bất kì</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'browse'}
              data-sound="nav"
              onClick={() => setActiveTab('browse')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                activeTab === 'browse'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
              <span>Lựa chọn dẫn chứng</span>
            </button>
          </div>
        </div>
      </section>

      {/* Mini-tab 1: Học dẫn chứng bất kì */}
      {activeTab === 'random' && (
        <section className="space-y-3.5">
          {/* Scope Filter & Progress Counter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {TYPE_OPTIONS.map((opt) => {
                const isSelected = randomTypeFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    data-sound="nav"
                    onClick={() => setRandomTypeFilter(opt.key)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              Lượt xem{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                {randomPool.length > 0 ? cursor + 1 : 0}/{randomPool.length}
              </strong>
            </span>
          </div>

          {/* Single Random Evidence Card */}
          {currentRandomItem && (
            <article
              key={currentRandomItem.id}
              className="animate-view-enter rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Top Tag Bar (above content, per requirement) */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentRandomItem.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      data-sound="nav"
                      onClick={() => handleJumpToTag(tag)}
                      title={`Xem tất cả dẫn chứng thuộc chủ đề "${tag}"`}
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-100 cursor-pointer dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60"
                    >
                      <Tag className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                      <span>{tag}</span>
                    </button>
                  ))}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                      currentRandomItem.type === 'nlvh'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {currentRandomItem.type === 'nlvh' ? 'NLVH' : 'NLXH'}
                  </span>
                  <span className="font-mono text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                    {currentRandomItem.id}
                  </span>
                </div>
              </div>

              {/* Title & Content */}
              <h2 className="mt-4 text-lg font-bold leading-snug tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
                {currentRandomItem.title}
              </h2>

              <blockquote className="font-reading mt-3.5 border-l-3 border-[#2563EB] pl-4 text-[15px] leading-relaxed text-slate-700 sm:text-base dark:text-slate-200">
                {currentRandomItem.content}
              </blockquote>

              {/* Action Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-sound="back"
                    disabled={history.length === 0}
                    onClick={handlePrevRandom}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.3} />
                    <span>Trước đó</span>
                  </button>

                  <button
                    type="button"
                    data-sound="magic"
                    onClick={() => handleCopyEvidence(currentRandomItem)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      copiedId === currentRandomItem.id
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {copiedId === currentRandomItem.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                        <span>Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={2.2} />
                        <span>Sao chép</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  data-sound="nav"
                  onClick={handleNextRandom}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] active:bg-[#1E40AF] cursor-pointer sm:text-sm"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2.3} />
                  <span>Dẫn chứng khác</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
                </button>
              </div>
            </article>
          )}

          <p className="px-1 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
            Mẹo: Bấm vào tag chủ đề để xem tất cả dẫn chứng cùng chủ đề, hoặc nhấn{' '}
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Space
            </kbd>{' '}
            để đổi dẫn chứng nhanh.
          </p>
        </section>
      )}

      {/* Mini-tab 2: Lựa chọn dẫn chứng */}
      {activeTab === 'browse' && (
        <section className="space-y-4">
          {/* Search + Tag Picker Panel */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            {/* Search Box */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={2.2}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm nhân vật, tác phẩm, nội dung hoặc gõ tên chủ đề (vd: nghị lực, mạng xã hội, bình đẳng, hội nhập)..."
                aria-label="Tìm kiếm dẫn chứng"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-800"
              />
              {query && (
                <button
                  type="button"
                  data-sound="back"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa"
                  className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" strokeWidth={2.3} />
                </button>
              )}
            </div>

            {/* Quick-jump hint when search query matches a topic name */}
            {query.trim() && matchedTagsFromQuery.length > 0 && !selectedTag && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Chủ đề khớp:
                </span>
                {matchedTagsFromQuery.slice(0, 4).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    data-sound="nav"
                    onClick={() => setSelectedTag(tag)}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 cursor-pointer dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Tag className="h-3 w-3" />
                    <span>{tag}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Type Filter + Match Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {TYPE_OPTIONS.map((opt) => {
                  const isSelected = browseTypeFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      data-sound="nav"
                      onClick={() => setBrowseTypeFilter(opt.key)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:border-blue-600 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  Hiển thị{' '}
                  <strong className="font-semibold text-slate-800 dark:text-slate-100">
                    {filteredItems.length}
                  </strong>
                  /{literatureEvidence.length} dẫn chứng
                </span>
                {hasActiveBrowseFilter && (
                  <button
                    type="button"
                    data-sound="back"
                    onClick={handleResetBrowseFilters}
                    className="font-semibold text-[#2563EB] hover:underline cursor-pointer dark:text-blue-400"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            </div>

            {/* 24 Topic Tag Chips */}
            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Lọc theo chủ đề ({EVIDENCE_TAGS.length})
                </span>
                <div className="flex items-center gap-3">
                  {selectedTag && (
                    <button
                      type="button"
                      data-sound="back"
                      onClick={() => setSelectedTag(null)}
                      className="text-xs font-medium text-slate-500 hover:text-[#2563EB] cursor-pointer dark:text-slate-400 dark:hover:text-blue-400"
                    >
                      Bỏ chọn chủ đề
                    </button>
                  )}
                  <button
                    type="button"
                    data-sound="nav"
                    aria-expanded={tagsExpanded}
                    onClick={() => setTagsExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-[#2563EB] cursor-pointer dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300"
                  >
                    <span>{tagsExpanded ? 'Thu gọn' : 'Xem tất cả'}</span>
                    {tagsExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" strokeWidth={2.3} />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.3} />
                    )}
                  </button>
                </div>
              </div>
              <div
                className={
                  tagsExpanded
                    ? 'flex flex-wrap gap-1.5'
                    : 'no-scrollbar -mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0'
                }
              >
                <button
                  type="button"
                  data-sound="nav"
                  onClick={() => setSelectedTag(null)}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedTag === null
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/70 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-300'
                  }`}
                >
                  <span>Tất cả</span>
                  <span className="tabular-nums opacity-80">
                    ({browseTypeFilter === 'all'
                      ? literatureEvidence.length
                      : indexedItems.filter((i) => i.type === browseTypeFilter).length})
                  </span>
                </button>

                {EVIDENCE_TAGS.map((tag, idx) => {
                  const active = selectedTag === tag;
                  const hiddenOnCollapsedDesktop =
                    !tagsExpanded && !active && idx >= DESKTOP_COLLAPSED_TAG_COUNT;
                  return (
                    <button
                      key={tag}
                      ref={active ? activeTagRef : undefined}
                      type="button"
                      data-sound="nav"
                      onClick={() => setSelectedTag(active ? null : tag)}
                      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        hiddenOnCollapsedDesktop ? 'sm:hidden' : ''
                      } ${
                        active
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/70 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-300'
                      }`}
                    >
                      <span>{tag}</span>
                      <span className="tabular-nums opacity-75">({tagCounts[tag] || 0})</span>
                    </button>
                  );
                })}

                {!tagsExpanded && hiddenDesktopTagCount > 0 && (
                  <button
                    type="button"
                    data-sound="nav"
                    onClick={() => setTagsExpanded(true)}
                    className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-blue-300 bg-blue-50/70 px-3 py-1 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-100 cursor-pointer sm:inline-flex dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
                  >
                    <span>+{hiddenDesktopTagCount} chủ đề</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Results List / Empty State */}
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                <Search className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Không tìm thấy dẫn chứng phù hợp
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                Hãy thử tìm bằng từ khóa ngắn hơn, tên tác phẩm, hoặc mở rộng phạm vi chủ đề.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {selectedTag && query.trim() && (
                  <button
                    type="button"
                    data-sound="nav"
                    onClick={() => setSelectedTag(null)}
                    className="inline-flex h-9 items-center rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 cursor-pointer dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    Tìm trong tất cả chủ đề
                  </button>
                )}
                <button
                  type="button"
                  data-sound="back"
                  onClick={handleResetBrowseFilters}
                  className="inline-flex h-9 items-center rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                {visibleItems.map((item) => {
                  const isCopied = copiedId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 sm:p-5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {item.tags.map((tag) => {
                              const isTagActive = selectedTag === tag;
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  data-sound="nav"
                                  onClick={() => setSelectedTag(isTagActive ? null : tag)}
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                                    isTagActive
                                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                      : 'border-blue-100 bg-blue-50 text-[#2563EB] hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60'
                                  }`}
                                >
                                  {tag}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                item.type === 'nlvh'
                                  ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300'
                                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {item.type === 'nlvh' ? 'NLVH' : 'NLXH'}
                            </span>

                            <button
                              type="button"
                              data-sound="magic"
                              onClick={() => handleCopyEvidence(item)}
                              title="Sao chép dẫn chứng"
                              aria-label={`Sao chép ${item.title}`}
                              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                                isCopied
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3" strokeWidth={2.4} />
                                  <span>Đã chép</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" strokeWidth={2.2} />
                                  <span>Chép</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        <h2 className="mt-3 text-sm font-bold leading-snug text-slate-900 sm:text-base dark:text-slate-100">
                          {item.title}
                        </h2>

                        <p className="font-reading mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {item.content}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-medium tabular-nums text-slate-400 dark:border-slate-800 dark:text-slate-500">
                        <span className="font-mono">{item.id}</span>
                        <span>{item.content.trim().split(/\s+/).length} từ</span>
                      </div>
                    </article>
                  );
                })}
              </div>

              {visibleCount < filteredItems.length && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    data-sound="nav"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold tabular-nums text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-[#2563EB] cursor-pointer sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:bg-slate-800"
                  >
                    <span>
                      Xem thêm (còn {filteredItems.length - visibleCount} dẫn chứng)
                    </span>
                    <ChevronDown className="h-4 w-4" strokeWidth={2.3} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
