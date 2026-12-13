import { useRef } from 'react';
import { BookOpenCheck, Check, Calculator, X } from 'lucide-react';
import MathText from './MathText';
import PassageNotes from './PassageNotes';
import { PassageIntro, PassageNotesSection } from './PassageMetaBlocks';
import QuestionMedia, { hasQuestionMedia } from './QuestionMedia';
import { getExplanationVi } from '../utils/examStore';

export default function ShortAnswerView({
  item,
  answers,
  isRevealed,
  gradeResult,
  onChange,
  startNumber = 21,
  anchorPrefix = null,
  questionScores = null,
  embedded = false,
  examLargeDesktop = false,
  subjectConfig = null,
}) {
  const inputRefs = useRef({});
  const blanks = Array.isArray(item?.blanks) ? item.blanks : [];
  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));
  const part4Placeholder =
    subjectConfig?.partMeta?.part4?.placeholder || 'Nhập kết quả số...';

  const handleInputChange = (blankId, value) => {
    if (isRevealed) return;
    onChange({
      ...(answers || {}),
      [blankId]: value,
    });
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextBlank = blanks[idx + 1];
      if (nextBlank && inputRefs.current[nextBlank.id]) {
        inputRefs.current[nextBlank.id].focus();
      }
    }
  };

  const itemContextText = String(item?.content ?? item?.text ?? '').trim();
  const hasTopContext =
    Boolean(item?.title) ||
    Boolean(item?.instruction) ||
    Boolean(item?.intro) ||
    Boolean(itemContextText) ||
    hasQuestionMedia(item) ||
    Boolean(item?.notes);

  const inner = (
    <div className={`space-y-4 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      {hasTopContext && (
        <div className="passage-paper rounded-2xl p-3.5 sm:p-4">
          {(item?.title || item?.instruction) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 dark:border-slate-700">
              <div className="flex items-start gap-2">
                <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <div>
                  {item?.title && (
                    <h2
                      className={`text-base font-bold text-slate-900 dark:text-slate-100 sm:text-[17px] ${
                        examLargeDesktop ? 'lg:text-lg xl:text-xl' : ''
                      }`}
                    >
                      <MathText text={item.title} />
                    </h2>
                  )}
                  {item?.instruction && (
                    <p
                      className={`text-xs font-medium text-slate-500 dark:text-slate-400 ${
                        examLargeDesktop ? 'lg:text-sm' : ''
                      }`}
                    >
                      <MathText text={item.instruction} />
                    </p>
                  )}
                </div>
              </div>
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
                Trả lời ngắn • {blanks.length} câu
              </span>
            </div>
          )}

          <PassageIntro intro={item?.intro} className={item?.title || item?.instruction ? 'mt-3' : ''} />

          {itemContextText && (
            <div className="font-reading mt-3 whitespace-pre-line text-[14px] font-medium leading-[1.8] text-slate-800 dark:text-slate-200 sm:text-[15px]">
              <MathText text={itemContextText} />
            </div>
          )}

          <QuestionMedia item={item} />
          <PassageNotesSection notes={item?.notes} />
        </div>
      )}

      <div className={`space-y-3 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
        {blanks.map((b, idx) => {
          const displayNum = b.number ?? startNumber + idx;
          const val = answers?.[b.id] ?? '';
          const res = resultMap.get(b.id);
          const stdAns =
            b.correctAnswer !== undefined && b.correctAnswer !== null
              ? String(b.correctAnswer)
              : b.answer !== undefined && b.answer !== null
                ? String(b.answer)
                : '';
          const unitLabel = typeof b.unit === 'string' ? b.unit.trim() : '';
          const expVi = getExplanationVi(b);
          const pts =
            questionScores && questionScores[displayNum] !== undefined
              ? questionScores[displayNum]
              : null;

          let cardCls = 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900';
          let cardAnim = '';
          let inputCls =
            'border-indigo-300 bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-indigo-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-950/60';
          if (isRevealed && res) {
            cardCls = res.isCorrect
              ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/30'
              : 'border-rose-300 bg-rose-50/70 dark:border-rose-700/70 dark:bg-rose-950/30';
            cardAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
            inputCls = res.isCorrect
              ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-200';
          }

          return (
            <div
              key={b.id}
              id={anchorPrefix ? `${anchorPrefix}${displayNum}` : undefined}
              className={`rounded-2xl border p-3.5 transition-colors scroll-mt-28 md:scroll-mt-36 sm:p-4 ${
                examLargeDesktop ? 'lg:p-5 xl:p-6' : ''
              } ${cardCls} ${cardAnim}`}
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-xs font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {displayNum}
                  </span>
                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 sm:text-sm">
                    Câu {displayNum} — Trả lời ngắn
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {unitLabel && (
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Đơn vị: <MathText text={unitLabel} />
                    </span>
                  )}
                  {isRevealed && pts !== null && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        pts > 0
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      +{pts}/6đ
                    </span>
                  )}
                </div>
              </div>

              {b.prompt && (
                <div
                  className={`mb-3 whitespace-pre-line text-[13.5px] font-semibold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-sm ${
                    examLargeDesktop ? 'lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                  }`}
                >
                  <MathText text={b.prompt} />
                </div>
              )}

              <QuestionMedia item={b} />

              {b.notes && <PassageNotes notes={b.notes} className="mb-3" />}

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex w-full max-w-xs items-center gap-2">
                  <input
                    ref={(el) => {
                      inputRefs.current[b.id] = el;
                    }}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isRevealed}
                    aria-label={`Đáp án câu ${displayNum}${unitLabel ? ` (${unitLabel})` : ''}`}
                    placeholder={part4Placeholder}
                    value={val}
                    onChange={(e) => handleInputChange(b.id, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    className={`h-11 w-full rounded-xl border px-3.5 text-base font-bold tabular-nums transition focus:outline-none ${
                      examLargeDesktop ? 'lg:h-12 lg:px-4 lg:text-base' : ''
                    } ${inputCls}`}
                  />
                  {unitLabel && (
                    <span className="inline-flex h-11 shrink-0 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:h-12 lg:text-sm">
                      <MathText text={unitLabel} />
                    </span>
                  )}
                </div>

                {!isRevealed && (
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    Chấp nhận dấu chấm (.) hoặc dấu phẩy (,)
                  </span>
                )}

                {isRevealed && res && (
                  <div className="text-xs font-semibold sm:text-[13px]">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <Check className="h-4 w-4" /> Chính xác
                        {stdAns && (
                          <span className="ml-1 rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {stdAns}
                            {unitLabel ? ' ' : ''}
                            {unitLabel && <MathText text={unitLabel} />}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="inline-flex flex-wrap items-center gap-1 text-rose-600 dark:text-rose-400">
                        <X className="h-4 w-4 shrink-0" />
                        <span>
                          {res.userAnswer ? `Bạn nhập “${res.userAnswer}”` : 'Chưa nhập'} — Đáp án chuẩn:
                        </span>
                        <strong className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {stdAns}
                          {unitLabel ? ' ' : ''}
                          {unitLabel && <MathText text={unitLabel} />}
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {isRevealed && expVi && (
                <div className="mt-3 rounded-xl border border-indigo-200/80 bg-white/85 p-3 text-xs leading-relaxed text-slate-700 dark:border-indigo-800/60 dark:bg-slate-900/80 dark:text-slate-200 sm:text-[13px]">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                    <BookOpenCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Lời giải chi tiết</span>
                  </div>
                  <div className="whitespace-pre-line font-medium">
                    <MathText text={expVi} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (embedded) return inner;

  return (
    <div
      className={`overflow-visible rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4 ${
        examLargeDesktop ? 'lg:p-6 xl:p-7' : ''
      }`}
    >
      {inner}
    </div>
  );
}
