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
  onOpenExercise,
  onRemoveSaved,
  onExportDatabase,
  onImportDatabaseFile,
  subjectId = 'english',
  subjectConfig = null,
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
    return codes
      .map((code) => {
        const entry = findExerciseByCode(code, subjectId);
        if (!entry) return null;
        const preview = getExercisePreview(entry.partKey, entry.item);
        return {
          ...entry,
          preview,
          isCompleted: completedSet.has(entry.code),
        };
      })
      .filter(Boolean);
  }, [db?.savedCodes, completedSet, subjectId]);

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
    <div className="space-y-3.5">
      {/* Header & Filters */}
      <div
        className={`rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4 ${savedTheme.headerStripe}`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${savedTheme.pillBadge}`}
            >
              <Bookmark className="h-3 w-3" />
              Bài tập đã lưu
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#AFAFAF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã (tf1, rd5...) hoặc tiêu đề"
              className={`h-9 w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F7F7F7] pl-8 pr-7 text-base font-bold text-[#3C3C3C] outline-none transition sm:text-sm ${savedTheme.focusRing}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#777777] hover:bg-[#E5E5E5] cursor-pointer"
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
                onClick={() => setFilterPart(opt.key)}
                className={`inline-flex items-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 py-1 text-xs font-extrabold transition active:translate-y-[1px] active:border-b-2 cursor-pointer ${
                  active
                    ? 'border-[#1899D6] bg-[#1CB0F6] text-white'
                    : 'border-[#E5E5E5] bg-white text-[#555555] hover:border-[#84D8FF] hover:bg-[#EAF7FF]'
                }`}
              >
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved List or Empty States */}
      {savedEntries.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#D4D4D4] bg-white p-6 text-center">
          <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#64DFD3] bg-[#D7F7F4] text-[#00897B]">
            <Bookmark className="h-5 w-5" />
          </div>
          <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
            Chưa có bài tập nào được lưu
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs font-semibold leading-relaxed text-[#777777] sm:text-sm">
            Khi làm bài ở <strong>Part 1–4</strong>, bấm nút{' '}
            <span className="font-extrabold text-[#CC7700]">Lưu</span> ở góc trên khung đề để lưu
            lại ôn tập nhanh.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white p-6 text-center">
          <p className="text-xs font-bold text-[#555555] sm:text-sm">
            Không có bài đã lưu nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterPart('all');
              setSearchQuery('');
            }}
            className="mt-3 inline-flex h-9 items-center rounded-xl btn-3d btn-3d-white px-3.5 text-xs cursor-pointer"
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
                className="flex flex-col justify-between rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 transition hover:border-[#CCCCCC]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(entry.code)}
                        title={`Copy mã ${entry.code}`}
                        className={`inline-flex h-7 items-center gap-1 rounded-xl border-2 border-b-[3px] px-2 font-mono text-xs font-extrabold transition active:translate-y-[1px] active:border-b-2 cursor-pointer ${
                          isCopied
                            ? 'border-[#46A302] bg-[#D7FFB8] text-[#46A302]'
                            : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#3C3C3C] hover:border-[#1CB0F6]'
                        }`}
                      >
                        <Hash className="h-3 w-3 opacity-60" />
                        <span>{entry.code}</span>
                        {isCopied ? (
                          <Check className="h-3 w-3 text-[#46A302]" />
                        ) : (
                          <Copy className="h-3 w-3 text-[#AFAFAF]" />
                        )}
                      </button>

                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-extrabold ${pTheme.pillBadge}`}
                      >
                        {partShortNames[entry.partKey]}
                      </span>
                    </div>

                    {entry.isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#89E219] bg-[#D7FFB8] px-2 py-0.5 text-[11px] font-extrabold text-[#46A302]">
                        <CheckCircle2 className="h-3 w-3" />
                        Đã làm
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-[#F7F7F7] px-2 py-0.5 text-[11px] font-bold text-[#777777]">
                        <Clock className="h-3 w-3" />
                        Chưa làm
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-black text-[#3C3C3C]">
                    {entry.preview.title}
                  </h3>

                  {entry.preview.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs font-semibold leading-relaxed text-[#777777]">
                      {entry.preview.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t-2 border-[#F0F0F0] pt-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenExercise(entry.code)}
                    className={`inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs cursor-pointer ${pTheme.primaryBtn}`}
                  >
                    <Play className="h-3 w-3" />
                    Làm bài này
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveSaved(entry.code)}
                    className="inline-flex h-9 items-center gap-1 rounded-xl btn-3d btn-3d-white px-2.5 text-xs hover:text-[#EA2B2B] cursor-pointer"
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

      {/* Backup & Restore Footer Card */}
      <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xs font-black text-[#3C3C3C] sm:text-sm">
              Sao lưu &amp; Khôi phục dữ liệu (.json)
            </h3>
            <p className="text-[11px] font-semibold text-[#777777]">
              Lưu toàn bộ tiến độ đã làm và bài đánh dấu để chuyển sang thiết bị khác.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportDatabase}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl btn-3d btn-3d-blue px-3 text-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Sao lưu tiến độ</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3 text-xs cursor-pointer"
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
          className="fixed bottom-16 right-4 z-50 flex items-center gap-2 rounded-xl border-2 border-[#46A302] bg-[#58CC02] px-3.5 py-2 text-xs font-extrabold text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-white" />
          <span>Đã copy mã {copiedCode}</span>
        </div>
      )}
    </div>
  );
}
