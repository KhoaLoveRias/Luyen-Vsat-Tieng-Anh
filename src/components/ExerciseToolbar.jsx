import { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  CheckCircle2,
  Bookmark,
  Copy,
  Check,
  Hash,
  Bot,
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
  disableRollNew = false,
  isSaved,
  onToggleSave,
  onRollNew,
  onAskAssistant,
  assistantEnabled = true,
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
    <div className="rounded-t-[15px] border-b border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/60 sm:px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Code Pill (click to copy) + Form Label + Completed icon */}
        <div className="flex min-w-0 items-center gap-2">
          {exerciseCode && (
            <button
              type="button"
              data-sound="magic"
              onClick={handleCopyCode}
              title={`Bấm để copy mã ${exerciseCode}`}
              className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                copiedCode === exerciseCode
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Hash className="h-3 w-3 opacity-60" />
              <span>{exerciseCode}</span>
              {copiedCode === exerciseCode ? (
                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-slate-400" />
              )}
            </button>
          )}

          <span className="truncate text-xs font-bold text-slate-700 dark:text-slate-200">
            {partMeta?.label || partMeta?.shortTitle}
          </span>

          {isCompletedCurrent && (
            <span
              title="Bài này đã hoàn thành"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span className="hidden sm:inline">Đã làm</span>
            </span>
          )}
        </div>

        {/* Right: Clean Lobby Action Buttons */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {assistantEnabled && exerciseCode && (
            <button
              type="button"
              data-sound="magic"
              onClick={() => onAskAssistant?.(exerciseCode)}
              title={`Hỏi Trợ lý ảo giải chi tiết mã ${exerciseCode}`}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 transition-all hover:bg-blue-100 active:scale-[0.98] dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 cursor-pointer"
            >
              <Bot className="h-3.5 w-3.5 shrink-0" />
              <span>Hỏi Trợ lý ảo</span>
            </button>
          )}

          {exerciseCode && (
            <button
              type="button"
              data-sound="magic"
              onClick={() => onToggleSave?.(exerciseCode, item, partKey)}
              title={isSaved ? 'Bỏ khỏi danh sách Đã lưu' : 'Lưu bài tập này'}
              className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                isSaved
                  ? 'border-amber-600 bg-amber-600 text-white shadow-xs hover:bg-amber-700'
                  : 'border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  isSaved ? 'fill-white text-white' : 'text-slate-400'
                }`}
              />
              <span>{isSaved ? 'Đã lưu' : 'Lưu'}</span>
            </button>
          )}

          <button
            type="button"
            data-sound="tick"
            disabled={disableRollNew}
            onClick={onRollNew}
            title="Đổi sang bài ngẫu nhiên khác"
            className={`inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${theme.primaryBtn}`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Đổi bài</span>
          </button>
        </div>
      </div>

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
