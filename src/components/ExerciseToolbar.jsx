import { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  RotateCcw,
  CheckCircle2,
  Bookmark,
  Copy,
  Check,
  Hash,
  MessageCircle,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';

async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function ExerciseToolbar({
  partKey,
  partMeta,
  item,
  isCompletedCurrent,
  allCompletedInPart,
  isLastRemaining,
  isSaved,
  onToggleSave,
  onRollNew,
  onResetHistory,
  onAskSeonghyeon,
}) {
  const [copiedCode, setCopiedCode] = useState(null);
  const copyTimerRef = useRef(null);

  const theme = PART_THEMES[partKey] || PART_THEMES.part1;
  const exerciseCode = item?.code || '';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyCode = async () => {
    if (!exerciseCode) return;
    await copyTextToClipboard(exerciseCode);
    setCopiedCode(exerciseCode);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedCode(null);
    }, 2200);
  };

  return (
    <div className="border-b border-slate-100 bg-slate-50/70 px-3 py-2 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Code Pill (click to copy) + Form Label + Completed icon */}
        <div className="flex min-w-0 items-center gap-2">
          {exerciseCode && (
            <button
              type="button"
              onClick={handleCopyCode}
              title={`Bấm để copy mã ${exerciseCode}`}
              className={`inline-flex h-[28px] shrink-0 items-center gap-1 rounded-md border px-2 font-mono text-xs font-bold transition cursor-pointer ${
                copiedCode === exerciseCode
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Hash className="h-3 w-3 opacity-60" />
              <span>{exerciseCode}</span>
              {copiedCode === exerciseCode ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3 text-slate-400" />
              )}
            </button>
          )}

          <span className="truncate text-xs font-medium text-slate-600">
            {partMeta?.label || partMeta?.shortTitle}
          </span>

          {isCompletedCurrent && (
            <span
              title="Bài này đã hoàn thành"
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span className="hidden sm:inline">Đã làm</span>
            </span>
          )}
        </div>

        {/* Right: Compact Ergonomic Action Buttons (~30px height) */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {exerciseCode && (
            <button
              type="button"
              onClick={() => onAskSeonghyeon?.(exerciseCode)}
              title={`Hỏi Seonghyeon giải chi tiết mã ${exerciseCode}`}
              className="inline-flex h-[30px] items-center gap-1 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50/80 px-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Hỏi Seonghyeon</span>
            </button>
          )}

          {exerciseCode && (
            <button
              type="button"
              onClick={() => onToggleSave?.(exerciseCode)}
              title={isSaved ? 'Bỏ khỏi danh sách Đã lưu' : 'Lưu bài tập này'}
              className={`inline-flex h-[30px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer ${
                isSaved
                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50/50 hover:text-amber-800'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  isSaved ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
                }`}
              />
              <span>{isSaved ? 'Đã lưu' : 'Lưu'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={allCompletedInPart}
            onClick={onRollNew}
            title={
              allCompletedInPart
                ? 'Bạn đã hoàn thành tất cả bài trong phần này'
                : 'Chọn ngẫu nhiên bài chưa làm'
            }
            className={`inline-flex h-[30px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${theme.primaryBtn}`}
          >
            <RotateCw className="h-3 w-3" />
            <span>Đổi bài</span>
          </button>
        </div>
      </div>

      {allCompletedInPart && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-medium text-emerald-800">
          <span>
            🎉 Bạn đã hoàn thành tất cả bài tập của phần này! Bấm &apos;Reset lịch sử&apos; nếu muốn
            luyện lại từ đầu.
          </span>
          <button
            type="button"
            onClick={onResetHistory}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset lịch sử
          </button>
        </div>
      )}

      {!allCompletedInPart && isLastRemaining && (
        <p className="mt-1.5 text-[11px] font-medium text-sky-700">
          Đây là bài cuối cùng bạn chưa làm trong phần này.
        </p>
      )}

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
