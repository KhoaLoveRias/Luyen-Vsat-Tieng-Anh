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
  seonghyeonEnabled = true,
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
    <div className="rounded-t-[14px] border-b-2 border-[#E2E8F0] bg-[#F8FAFC]/90 px-3 py-2.5 sm:px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Code Pill (click to copy) + Form Label + Completed icon */}
        <div className="flex min-w-0 items-center gap-2">
          {exerciseCode && (
            <button
              type="button"
              data-sound="magic"
              onClick={handleCopyCode}
              title={`Bấm để copy mã ${exerciseCode}`}
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border-2 border-b-[3px] px-2.5 font-mono text-xs font-extrabold transition active:translate-y-[1px] active:border-b-2 cursor-pointer ${
                copiedCode === exerciseCode
                  ? 'border-[#46A302] bg-[#D7FFB8] text-[#46A302]'
                  : 'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#1CB0F6]'
              }`}
            >
              <Hash className="h-3 w-3 opacity-60" />
              <span>{exerciseCode}</span>
              {copiedCode === exerciseCode ? (
                <Check className="h-3 w-3 text-[#46A302]" />
              ) : (
                <Copy className="h-3 w-3 text-[#AFAFAF]" />
              )}
            </button>
          )}

          <span className="truncate text-xs font-extrabold text-[#555555]">
            {partMeta?.label || partMeta?.shortTitle}
          </span>

          {isCompletedCurrent && (
            <span
              title="Bài này đã hoàn thành"
              className="badge-3d inline-flex shrink-0 items-center gap-0.5 rounded-full border-2 border-[#89E219] bg-[#D7FFB8] px-2 py-0.5 text-[11px] font-extrabold text-[#46A302]"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span className="hidden sm:inline">Đã làm</span>
            </span>
          )}
        </div>

        {/* Right: Tactile 3D Action Buttons */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {seonghyeonEnabled && exerciseCode && (
            <button
              type="button"
              data-sound="magic"
              onClick={() => onAskSeonghyeon?.(exerciseCode)}
              title={`Hỏi Seonghyeon giải chi tiết mã ${exerciseCode}`}
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-xl btn-3d btn-3d-blue px-2.5 text-xs cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Hỏi Seonghyeon</span>
            </button>
          )}

          {exerciseCode && (
            <button
              type="button"
              data-sound="magic"
              onClick={() => onToggleSave?.(exerciseCode)}
              title={isSaved ? 'Bỏ khỏi danh sách Đã lưu' : 'Lưu bài tập này'}
              className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs btn-3d cursor-pointer ${
                isSaved ? 'btn-3d-orange' : 'btn-3d-white'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  isSaved ? 'fill-white text-white' : 'text-[#AFAFAF]'
                }`}
              />
              <span>{isSaved ? 'Đã lưu' : 'Lưu'}</span>
            </button>
          )}

          <button
            type="button"
            data-sound="tick"
            disabled={allCompletedInPart}
            onClick={onRollNew}
            title={
              allCompletedInPart
                ? 'Bạn đã hoàn thành tất cả bài trong phần này'
                : 'Chọn ngẫu nhiên bài chưa làm'
            }
            className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs transition disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${theme.primaryBtn}`}
          >
            <RotateCw className="h-3 w-3" />
            <span>Đổi bài</span>
          </button>
        </div>
      </div>

      {allCompletedInPart && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#89E219] bg-[#D7FFB8]/65 px-3 py-2 text-xs font-extrabold text-[#2B6600]">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#46A302]" strokeWidth={2.5} />
            <span>
              Bạn đã hoàn thành tất cả bài tập của phần này! Bấm &apos;Reset lịch sử&apos; nếu muốn
              luyện lại từ đầu.
            </span>
          </span>
          <button
            type="button"
            data-sound="back"
            onClick={onResetHistory}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl btn-3d btn-3d-green px-3 text-xs cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset lịch sử
          </button>
        </div>
      )}

      {!allCompletedInPart && isLastRemaining && (
        <p className="mt-1.5 text-[11px] font-extrabold text-[#1899D6]">
          Đây là bài cuối cùng bạn chưa làm trong phần này.
        </p>
      )}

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
