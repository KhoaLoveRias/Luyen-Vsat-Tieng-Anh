import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkX,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Hash,
  Play,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';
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
  totalBankCount,
  onOpenExercise,
  onRemoveSaved,
  onExportDatabase,
  onImportDatabaseFile,
}) {
  const [filterPart, setFilterPart] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);

  const fileInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const savedTheme = PART_THEMES.saved;
  const completedSet = useMemo(() => new Set(db?.completedCodes || []), [db?.completedCodes]);

  const savedEntries = useMemo(() => {
    const codes = Array.isArray(db?.savedCodes) ? db.savedCodes : [];
    return codes
      .map((code) => {
        const entry = findExerciseByCode(code);
        if (!entry) return null;
        const preview = getExercisePreview(entry.partKey, entry.item);
        return {
          ...entry,
          preview,
          isCompleted: completedSet.has(entry.code),
        };
      })
      .filter(Boolean);
  }, [db?.savedCodes, completedSet]);

  const countsByFilter = useMemo(() => {
    const counts = { all: savedEntries.length, part1: 0, part2: 0, part3: 0, part4: 0 };
    savedEntries.forEach((entry) => {
      if (counts[entry.partKey] !== undefined) {
        counts[entry.partKey] += 1;
      }
    });
    return counts;
  }, [savedEntries]);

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
        (normalizedCodeQuery && entry.code.toLowerCase().includes(normalizedCodeQuery))
      );
    });
  }, [savedEntries, filterPart, searchQuery]);

  const handleCopy = async (code) => {
    await copyCodeToClipboard(code);
    setCopiedCode(code);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedCode(null), 2200);
  };

  const handleFileSelected = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    onImportDatabaseFile?.(file);
  };

  return (
    <div className="space-y-3">
      {/* Header & Filters */}
      <div
        className={`rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4 ${savedTheme.headerStripe}`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${savedTheme.pillBadge}`}
            >
              <Bookmark className="h-3 w-3" />
              Bài tập đã lưu
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              Tiến độ chung: <strong>{completedSet.size}/{totalBankCount}</strong>
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã (tf1, rd5...) hoặc tiêu đề"
              className={`h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-7 text-base text-slate-800 outline-none transition sm:text-sm ${savedTheme.focusRing}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filterPart === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilterPart(opt.key)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? savedTheme.selectedBtn
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {countsByFilter[opt.key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved List or Empty States */}
      {savedEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
            <Bookmark className="h-5 w-5" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Chưa có bài tập nào được lưu
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
            Khi làm bài ở <strong>Part 1–4</strong>, bấm nút{' '}
            <span className="font-semibold text-amber-700">🔖 Lưu</span> ở góc trên khung đề để lưu
            lại ôn tập nhanh.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <p className="text-xs font-medium text-slate-700 sm:text-sm">
            Không có bài đã lưu nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterPart('all');
              setSearchQuery('');
            }}
            className="mt-2.5 inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Xem tất cả ({savedEntries.length} bài)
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
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(entry.code)}
                        title={`Copy mã ${entry.code}`}
                        className={`inline-flex h-6 items-center gap-1 rounded-md border px-2 font-mono text-xs font-bold transition cursor-pointer ${
                          isCopied
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <Hash className="h-3 w-3 opacity-60" />
                        <span>{entry.code}</span>
                        {isCopied ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3 text-slate-400" />
                        )}
                      </button>

                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${pTheme.pillBadge}`}
                      >
                        {PART_SHORT_NAMES[entry.partKey]}
                      </span>
                    </div>

                    {entry.isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Đã làm
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        <Clock className="h-3 w-3" />
                        Chưa làm
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-slate-900">
                    {entry.preview.title}
                  </h3>

                  {entry.preview.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {entry.preview.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenExercise(entry.code)}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition cursor-pointer ${pTheme.primaryBtn}`}
                  >
                    <Play className="h-3 w-3" />
                    Làm bài này
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveSaved(entry.code)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    <BookmarkX className="h-3 w-3" />
                    Bỏ lưu
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Backup & Restore Footer Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900 sm:text-sm">
              Sao lưu &amp; Khôi phục dữ liệu (.json)
            </h3>
            <p className="text-[11px] text-slate-500">
              Lưu toàn bộ tiến độ đã làm và bài đánh dấu để chuyển sang thiết bị khác.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportDatabase}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-100 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Sao lưu tiến độ</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Khôi phục dữ liệu</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {copiedCode && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 right-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>Đã copy mã {copiedCode}</span>
        </div>
      )}
    </div>
  );
}
