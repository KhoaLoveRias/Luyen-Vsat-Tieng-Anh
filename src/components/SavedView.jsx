import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkX,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Hash,
  Loader2,
  Play,
  Search,
  X,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';
import MathText from './MathText';
import {
  findExerciseByCode,
  getExercisePreview,
  normalizeExerciseCode,
} from '../utils/exerciseLookup';

const FILTER_OPTIONS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'part1', label: 'Part 1 (tf)' },
  { key: 'part2', label: 'Part 2 (rd)' },
  { key: 'part3', label: 'Part 3 (af)' },
  { key: 'part4', label: 'Part 4 (wrt)' },
];

const PART_SHORT_NAMES = {
  part1: 'Part 1 • Thông báo',
  part2: 'Part 2 • Đọc hiểu',
  part3: 'Part 3 • Nối câu',
  part4: 'Part 4 • Điền từ',
};

async function copyCodeToClipboard(code) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(code);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = code;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export default function SavedView({
  db,
  onOpenExercise,
  onRemoveSaved,
  subjectId = 'english',
  subjectConfig = null,
  activeBank = null,
  isLoadingExams = false,
}) {
  const [filterPart, setFilterPart] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);

  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const savedTheme = PART_THEMES.saved;
  const completedSet = useMemo(() => new Set(db?.completedCodes || []), [db?.completedCodes]);

  const filterOptions = useMemo(() => {
    const pm = subjectConfig?.partMeta;
    if (!pm) return FILTER_OPTIONS;
    return [
      { key: 'all', label: 'Tất cả' },
      { key: 'part1', label: pm.part1?.filterLabel || 'Part 1' },
      { key: 'part2', label: pm.part2?.filterLabel || 'Part 2' },
      { key: 'part3', label: pm.part3?.filterLabel || 'Part 3' },
      { key: 'part4', label: pm.part4?.filterLabel || 'Part 4' },
    ];
  }, [subjectConfig]);

  const partShortNames = useMemo(() => {
    const pm = subjectConfig?.partMeta;
    if (!pm) return PART_SHORT_NAMES;
    return {
      part1: pm.part1?.shortBadge || PART_SHORT_NAMES.part1,
      part2: pm.part2?.shortBadge || PART_SHORT_NAMES.part2,
      part3: pm.part3?.shortBadge || PART_SHORT_NAMES.part3,
      part4: pm.part4?.shortBadge || PART_SHORT_NAMES.part4,
    };
  }, [subjectConfig]);

  const savedEntries = useMemo(() => {
    const codes = Array.isArray(db?.savedCodes) ? db.savedCodes : [];
    const savedItems = db?.savedItems && typeof db.savedItems === 'object' ? db.savedItems : {};
    return codes
      .map((code) => {
        const entry = findExerciseByCode(code, subjectId);
        if (entry) {
          const preview = getExercisePreview(entry.partKey, entry.item);
          return {
            ...entry,
            preview,
            isCompleted: completedSet.has(entry.code),
          };
        }
        const normCode = normalizeExerciseCode(code);
        const snapshot =
          savedItems[code] ||
          Object.values(savedItems).find((s) => normalizeExerciseCode(s?.code) === normCode);
        if (!snapshot?.item) return null;
        const partKey = snapshot.partKey || 'part1';
        const preview = getExercisePreview(partKey, snapshot.item);
        return {
          subjectId: snapshot.subjectId || subjectId,
          code: snapshot.code || code,
          partKey,
          item: snapshot.item,
          preview,
          isCompleted: completedSet.has(snapshot.code || code),
        };
      })
      .filter(Boolean);
  }, [db?.savedCodes, db?.savedItems, completedSet, subjectId, activeBank]);

  const filteredEntries = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    const normalizedCodeQuery = normalizeExerciseCode(rawQuery);

    return savedEntries.filter((entry) => {
      if (filterPart !== 'all' && entry.partKey !== filterPart) return false;
      if (!rawQuery) return true;

      const haystack = `${entry.code} ${entry.preview.title} ${entry.preview.excerpt} ${
        entry.item?.source || ''
      }`.toLowerCase();

      return (
        haystack.includes(rawQuery) ||
        (normalizedCodeQuery && normalizeExerciseCode(entry.code).includes(normalizedCodeQuery))
      );
    });
  }, [savedEntries, filterPart, searchQuery]);

  const handleCopy = async (code) => {
    await copyCodeToClipboard(code);
    setCopiedCode(code);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedCode(null), 2200);
  };

  return (
    <div className="space-y-3.5">
      {/* Header & Filters */}
      <div
        className={`card-3d rounded-2xl p-3.5 sm:p-4 ${savedTheme.headerStripe}`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${savedTheme.pillBadge}`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Bài tập đã lưu
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã (tf1, rd5...) hoặc tiêu đề"
              className={`h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-7 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${savedTheme.focusRing}`}
            />
            {searchQuery && (
              <button
                type="button"
                data-sound="back"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {filterOptions.map((opt) => {
            const active = filterPart === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                data-sound="tick"
                onClick={() => setFilterPart(opt.key)}
                className={`inline-flex h-8 items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved List or Empty States */}
      {isLoadingExams && (db?.savedCodes?.length || 0) > 0 && savedEntries.length === 0 ? (
        <div className="card-3d flex flex-col items-center justify-center rounded-2xl p-8 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" strokeWidth={2.2} />
          <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
            Đang tải danh sách bài tập đã lưu...
          </p>
        </div>
      ) : savedEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-400">
            <Bookmark className="h-5 w-5" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
            Chưa có bài tập nào được lưu
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
            Khi làm bài ở <strong>Part 1–4</strong>, bấm nút{' '}
            <span className="font-semibold text-amber-600 dark:text-amber-400">Lưu</span> ở góc trên khung đề để lưu
            lại ôn tập nhanh.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="card-3d rounded-2xl p-6 text-center">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
            Không có bài đã lưu nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            data-sound="back"
            onClick={() => {
              setFilterPart('all');
              setSearchQuery('');
            }}
            className="mt-3 inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Xem tất cả
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredEntries.map((entry) => {
            const pTheme = PART_THEMES[entry.partKey] || PART_THEMES.part1;
            const isCopied = copiedCode === entry.code;

            return (
              <article
                key={entry.code}
                className="card-3d-interactive flex flex-col justify-between rounded-2xl p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-sound="magic"
                        onClick={() => handleCopy(entry.code)}
                        title={`Copy mã ${entry.code}`}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 font-mono text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                          isCopied
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <Hash className="h-3 w-3 opacity-60" />
                        <span>{entry.code}</span>
                        {isCopied ? (
                          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3 text-slate-400" />
                        )}
                      </button>

                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${pTheme.pillBadge}`}
                      >
                        {partShortNames[entry.partKey]}
                      </span>
                    </div>

                    {entry.isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Đã làm
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                        <Clock className="h-3 w-3" />
                        Chưa làm
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                    <MathText text={entry.preview.title} />
                  </h3>

                  {entry.preview.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                      <MathText text={entry.preview.excerpt} />
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenExercise(entry.code)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs cursor-pointer ${pTheme.primaryBtn}`}
                  >
                    <Play className="h-3 w-3" />
                    Làm bài này
                  </button>

                  <button
                    type="button"
                    data-sound="back"
                    onClick={() => onRemoveSaved(entry.code)}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    <BookmarkX className="h-3.5 w-3.5" />
                    Bỏ lưu
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {copiedCode && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-700 bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg md:bottom-6"
        >
          <Check className="h-3.5 w-3.5 text-white" />
          <span>Đã copy mã {copiedCode}</span>
        </div>
      )}
    </div>
  );
}
