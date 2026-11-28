import { useRef } from 'react';
import { BookOpenCheck, Check, PenLine, X } from 'lucide-react';
import HintBox from './HintBox';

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
  embedded = false,
}) {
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

  const content = (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#F0F0F0] pb-2.5">
        <div className="flex items-center gap-2">
          <PenLine className="h-4 w-4 shrink-0 text-[#A55EEA]" />
          <div>
            <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">{item.title}</h2>
            <p className="text-xs font-semibold text-[#777777]">
              Điền duy nhất <strong>1 từ (ONE word)</strong> cho mỗi ô ({startNumber})–(
              {startNumber + item.blanks.length - 1}).
            </p>
          </div>
        </div>
        <span className="rounded-full border-2 border-[#CE82FF] bg-[#F0DEFF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#7D43C7]">
          Open Cloze • 5 ô
        </span>
      </div>

      {/* Passage with inline input fields (strictly 16px / text-base to block Safari iPhone zoom) */}
      <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7]/80 p-3.5 text-[14.5px] font-semibold leading-[2.35] text-[#3C3C3C] sm:p-4 sm:text-[15px]">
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

          let inputCls =
            'border-[#CE82FF] bg-white text-[#3C3C3C] focus:border-[#1CB0F6] focus:ring-2 focus:ring-[#DDF4FF]';
          if (isRevealed && res) {
            inputCls = res.isCorrect
              ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2B6600]'
              : 'border-[#FF4B4B] bg-[#FFDFE0] text-[#9E1C1C]';
          } else if (hasSpace) {
            inputCls =
              'border-[#FF9600] bg-[#FFF0CC] text-[#7A4400] focus:border-[#FF9600] focus:ring-2 focus:ring-[#FFF0CC]';
          }

          return (
            <span
              key={idx}
              id={anchorPrefix ? `${anchorPrefix}${displayNum}` : undefined}
              className="mx-0.5 inline-flex flex-wrap items-center gap-1 align-baseline scroll-mt-36"
            >
              <span className="text-xs font-black text-[#7D43C7]">({displayNum})</span>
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
                className={`h-8 w-28 rounded-xl border-2 px-2 py-0.5 text-center text-base font-extrabold leading-normal transition focus:outline-none sm:w-32 ${inputCls}`}
              />

              {isRevealed &&
                res &&
                (res.isCorrect ? (
                  <span
                    title="Chính xác"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#58CC02] text-white"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 rounded-lg border-2 border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-xs font-extrabold text-[#46A302]">
                    <X className="h-3 w-3 text-[#EA2B2B]" />
                    {blank?.answer}
                  </span>
                ))}
            </span>
          );
        })}
      </div>

      {!isRevealed &&
        item.blanks.some((b) => /\s/.test((answers?.[b.id] || '').trim())) && (
          <p className="text-xs font-extrabold text-[#CC7700]">
            Lưu ý: Chỉ điền <strong>duy nhất 1 từ</strong> (không có khoảng trắng) vào mỗi ô trống.
          </p>
        )}

      {/* Compact Per-blank Hint Pills */}
      {showHints && !isRevealed && (
        <div className="flex flex-wrap items-start gap-2">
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
      )}

      {/* Detailed Vietnamese Explanations */}
      {isRevealed && (
        <section className="rounded-2xl border-2 border-[#CE82FF] bg-[#F9F4FF] p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 border-b-2 border-[#F0DEFF] pb-2">
            <BookOpenCheck className="h-4 w-4 text-[#7D43C7]" />
            <h3 className="text-xs font-black text-[#4C1D95] sm:text-sm">
              Đáp án chuẩn &amp; Giải thích chi tiết (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2">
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
                  className={`rounded-xl border-2 p-2.5 text-xs sm:text-[13px] ${
                    res?.isCorrect
                      ? 'border-[#89E219] bg-[#F1FBE8]'
                      : 'border-[#FF9E9E] bg-[#FFF5F5]'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-[#3C3C3C]">Ô ({displayNum}):</span>
                      <span className="rounded-lg bg-[#D7FFB8] px-2 py-0.5 text-[11px] font-extrabold text-[#46A302]">
                        {b.answer}
                      </span>
                      {extraAccept.length > 0 && (
                        <span className="text-[11px] font-semibold text-[#777777]">
                          (Chấp nhận: {extraAccept.join(', ')})
                        </span>
                      )}
                      <span className="rounded-full bg-[#F0DEFF] px-2 py-0.5 text-[11px] font-extrabold text-[#7D43C7]">
                        {b.focus}
                      </span>
                      {res && !res.isCorrect && (
                        <span className="text-[11px] font-bold text-[#EA2B2B]">
                          • Bạn điền: {res.userAnswer ? `“${res.userAnswer}”` : '(bỏ trống)'}
                        </span>
                      )}
                    </div>

                    {pts !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                          pts > 0
                            ? 'bg-[#D7FFB8] text-[#46A302]'
                            : 'bg-[#FFDFE0] text-[#EA2B2B]'
                        }`}
                      >
                        +{pts}/6đ
                      </span>
                    )}
                  </div>
                  <p className="font-semibold leading-relaxed text-[#4B4B4B]">{b.explanation}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4">{content}</div>
  );
}
