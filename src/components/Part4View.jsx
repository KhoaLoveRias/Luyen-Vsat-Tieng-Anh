import { useRef } from 'react';
import { BookOpenCheck, Check, PenLine, X } from 'lucide-react';
import HintBox from './HintBox';
import { PART_THEMES } from '../utils/theme';

export default function Part4View({
  item,
  answers,
  isRevealed,
  gradeResult,
  onChange,
  startNumber = 1,
  anchorPrefix = null,
  questionScores = null,
  showHints = true,
}) {
  const theme = PART_THEMES.part4;
  const inputRefs = useRef({});
  const blankMap = new Map(item.blanks.map((b) => [b.id, b]));
  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));

  const handleInputChange = (blankId, value) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      [blankId]: value,
    });
  };

  const handleKeyDown = (e, blankId) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextInput = inputRefs.current[blankId + 1];
      if (nextInput) nextInput.focus();
    }
  };

  const tokens = item.text.split(/(\{\{\d+\}\})/g);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <PenLine className="h-5 w-5 text-violet-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {item.title}
              </h2>
              <p className="text-xs text-slate-500">
                Điền duy nhất <strong>1 từ (ONE word)</strong> phù hợp vào mỗi ô trống (
                {startNumber})–({startNumber + item.blanks.length - 1}).
              </p>
            </div>
          </div>
          <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
            Open Cloze • 5 chỗ trống
          </span>
        </div>

        {/* Passage with inline input fields */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-[15px] leading-[2.45] text-slate-800 sm:p-6 sm:text-base">
          {tokens.map((token, idx) => {
            const match = token.match(/^\{\{(\d+)\}\}$/);
            if (!match) {
              return <span key={idx}>{token}</span>;
            }

            const blankId = Number(match[1]);
            const displayNum = startNumber + blankId - 1;
            const blank = blankMap.get(blankId);
            const val = answers?.[blankId] ?? '';
            const hasSpace = /\s/.test(val.trim());
            const res = resultMap.get(blankId);

            let inputCls = `border-violet-300 bg-white text-slate-900 ${theme.focusRing}`;
            if (isRevealed && res) {
              inputCls = res.isCorrect
                ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold'
                : 'border-rose-500 bg-rose-50 text-rose-900 font-semibold';
            } else if (hasSpace) {
              inputCls =
                'border-amber-400 bg-amber-50 text-amber-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-200';
            }

            return (
              <span
                key={idx}
                id={anchorPrefix ? `${anchorPrefix}${displayNum}` : undefined}
                className="mx-1 inline-flex flex-wrap items-center gap-1 align-baseline scroll-mt-44"
              >
                <span className="text-xs font-bold text-violet-700">({displayNum})</span>
                <input
                  ref={(el) => {
                    inputRefs.current[blankId] = el;
                  }}
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={isRevealed}
                  aria-label={`Chỗ trống số ${displayNum}`}
                  placeholder="..."
                  value={val}
                  onChange={(e) => handleInputChange(blankId, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, blankId)}
                  className={`w-28 rounded-lg border px-2.5 py-0.5 text-center text-base leading-normal transition focus:outline-none sm:w-32 ${inputCls}`}
                />

                {isRevealed &&
                  res &&
                  (res.isCorrect ? (
                    <span
                      title="Chính xác"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      <X className="h-3 w-3 text-rose-600" />
                      {blank?.answer}
                    </span>
                  ))}
              </span>
            );
          })}
        </div>

        {!isRevealed &&
          item.blanks.some((b) => /\s/.test((answers?.[b.id] || '').trim())) && (
            <p className="mt-3 text-xs font-medium text-amber-700">
              Lưu ý: Phần thi này chỉ cho phép điền <strong>duy nhất 1 từ</strong> (không chứa dấu
              cách) vào mỗi ô trống.
            </p>
          )}

        {/* Per-blank Hint Buttons */}
        {showHints && !isRevealed && (
          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <p className="mb-2 text-xs font-semibold text-slate-600">
              Cần trợ giúp? Bấm để xem gợi ý ngắn cho từng chỗ trống:
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {item.blanks.map((b) => {
                const displayNum = startNumber + b.id - 1;
                return (
                  <HintBox
                    key={`${item.id}-${b.id}`}
                    hint={b.hint}
                    label={`Gợi ý (${displayNum})`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Detailed Vietnamese Explanations */}
      {isRevealed && (
        <section className="rounded-2xl border border-violet-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpenCheck className="h-5 w-5 text-violet-600" />
            <h3 className="text-base font-bold text-slate-900">
              Đáp án chuẩn & Giải thích chi tiết (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-3">
            {item.blanks.map((b) => {
              const displayNum = startNumber + b.id - 1;
              const res = resultMap.get(b.id);
              const extraAccept = b.accept.filter(
                (a) => a.toLowerCase() !== b.answer.toLowerCase()
              );
              const pts =
                questionScores && questionScores[displayNum] !== undefined
                  ? questionScores[displayNum]
                  : null;

              return (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">Ô ({displayNum}):</span>
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                        {b.answer}
                      </span>
                      {extraAccept.length > 0 && (
                        <span className="text-xs text-slate-500">
                          (Cũng chấp nhận: {extraAccept.join(', ')})
                        </span>
                      )}
                      <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">
                        {b.focus}
                      </span>
                      {res && !res.isCorrect && (
                        <span className="text-xs font-medium text-rose-700">
                          • Bạn điền: {res.userAnswer ? `“${res.userAnswer}”` : '(bỏ trống)'}
                        </span>
                      )}
                    </div>

                    {pts !== null && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          pts > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        +{pts} / 6 điểm
                      </span>
                    )}
                  </div>
                  <p className="leading-relaxed text-slate-700">{b.explanation}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
