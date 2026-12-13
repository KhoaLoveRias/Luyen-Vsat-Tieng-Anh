import { Suspense, lazy, useRef } from 'react';
import { BookOpenCheck, Check, Loader2, PenLine, X } from 'lucide-react';
import ShortAnswerView from './ShortAnswerView';

const LiteratureEssayView = lazy(() => import('./LiteratureEssayView'));
import MathText from './MathText';
import QuestionMedia from './QuestionMedia';
import { PassageIntro, PassageNotesSection } from './PassageMetaBlocks';
import { getExplanationVi } from '../utils/examStore';

function ClozePart4View({
  item,
  answers,
  isRevealed,
  gradeResult,
  onChange,
  startNumber = 1,
  anchorPrefix = null,
  questionScores = null,
  embedded = false,
  examLargeDesktop = false,
  subjectConfig = null,
}) {
  const inputRefs = useRef({});
  const desktopInputRefs = useRef({});
  const blanks = Array.isArray(item?.blanks) ? item.blanks : [];
  const blankMap = new Map(blanks.map((b) => [b.id, b]));
  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));
  const allowsMultiWord = blanks.some((b) =>
    (b.accept || []).some((a) => /\s/.test(String(a).trim()))
  );
  const part4Meta = subjectConfig?.partMeta?.part4;
  const part4Badge = part4Meta?.badge || 'Open Cloze • 5 ô';
  const part4Placeholder = part4Meta?.placeholder || 'Nhập 1 từ...';

  const handleInputChange = (blankId, value) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      [blankId]: value,
    });
  };

  const handleKeyDown = (e, blankId, refMap = inputRefs) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextInput = refMap.current[blankId + 1];
      if (nextInput) nextInput.focus();
    }
  };

  const tokens = String(item.content ?? item.text ?? '').split(/(\{\{\d+\}\})/g);
  const stickyPassageCls =
    'lg:sticky lg:top-20 self-start lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1 custom-scrollbar';

  const content = (
    <div className={`space-y-4 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      <div
        className={`grid grid-cols-1 gap-4 items-start lg:grid-cols-12 lg:items-start lg:gap-6 ${
          examLargeDesktop ? 'lg:gap-7' : ''
        }`}
      >
        <div className={`space-y-3 lg:col-span-6 ${stickyPassageCls}`}>
          <div className="passage-paper rounded-2xl p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <PenLine className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h2
                    className={`text-base font-bold text-slate-900 dark:text-slate-100 sm:text-[17px] ${
                      examLargeDesktop ? 'lg:text-lg xl:text-xl' : ''
                    }`}
                  >
                    {item.title && <MathText text={item.title} />}
                  </h2>
                  <p className={`text-xs font-medium text-slate-500 dark:text-slate-400 ${examLargeDesktop ? 'lg:text-sm' : ''}`}>
                    {item.instruction ? (
                      <MathText text={item.instruction} />
                    ) : allowsMultiWord ? (
                      <>
                        Điền <strong>từ hoặc cụm từ phù hợp</strong> cho mỗi ô ({startNumber})–(
                        {startNumber + blanks.length - 1}).
                      </>
                    ) : (
                      <>
                        Điền duy nhất <strong>1 từ (ONE word)</strong> cho mỗi ô ({startNumber})–(
                        {startNumber + blanks.length - 1}).
                      </>
                    )}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
                {part4Badge}
              </span>
            </div>

            <PassageIntro intro={item.intro} className="mt-3" />

            <div
              className={`font-reading whitespace-pre-line pt-3 text-[14.5px] font-medium leading-[2.45] text-slate-800 dark:text-slate-200 sm:text-[15px] ${
                examLargeDesktop
                  ? 'lg:pt-4 lg:text-base xl:text-[17px] lg:leading-[2.55]'
                  : ''
              }`}
            >
              {tokens.map((token, idx) => {
                const match = token.match(/^\{\{(\d+)\}\}$/);
                if (!match) {
                  return (
                    <span key={idx}>
                      <MathText text={token} />
                    </span>
                  );
                }

                const blankId = Number(match[1]);
                const displayNum = startNumber + blankId - 1;
                const blank = blankMap.get(blankId);
                const stdBlankAns = blank?.correctAnswer ?? blank?.answer ?? '';
                const val = answers?.[blankId] ?? '';
                const trimmed = val.trim();
                const hasSpace = !allowsMultiWord && /\s/.test(trimmed);
                const res = resultMap.get(blankId);

                let inputCls =
                  'border-indigo-300 bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-indigo-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-950/60';
                if (isRevealed && res) {
                  inputCls = res.isCorrect
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-200';
                } else if (hasSpace) {
                  inputCls =
                    'border-amber-500 bg-amber-50 text-amber-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200';
                }

                let chipCls = 'border-indigo-200 bg-white text-indigo-700 hover:border-indigo-400 dark:border-indigo-800 dark:bg-slate-800 dark:text-indigo-300';
                if (isRevealed && res) {
                  chipCls = res.isCorrect
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-300';
                } else if (hasSpace) {
                  chipCls = 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300';
                } else if (trimmed) {
                  chipCls = 'border-blue-400 bg-blue-50 text-blue-800 dark:border-blue-600 dark:bg-blue-950/60 dark:text-blue-200';
                }

                return (
                  <span
                    key={idx}
                    id={anchorPrefix ? `${anchorPrefix}${displayNum}` : undefined}
                    className="mx-0.5 inline-flex flex-wrap items-center gap-1 align-baseline scroll-mt-28 md:scroll-mt-36"
                  >
                    <span className="inline-flex flex-wrap items-center gap-1 lg:hidden">
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">({displayNum})</span>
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
                        onKeyDown={(e) => handleKeyDown(e, blankId, inputRefs)}
                        className={`h-8 w-28 rounded-xl border px-2 py-0.5 text-center text-base font-bold leading-normal transition focus:outline-none sm:w-32 ${
                          isRevealed && res
                            ? res.isCorrect
                              ? 'animate-answer-pop'
                              : 'animate-answer-shake'
                            : ''
                        } ${inputCls}`}
                      />

                      {isRevealed &&
                        res &&
                        (res.isCorrect ? (
                          <span
                            title="Chính xác"
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white"
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-xs font-bold text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <X className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                            {stdBlankAns}
                          </span>
                        ))}
                    </span>

                    <button
                      type="button"
                      data-sound="tick"
                      onClick={() => desktopInputRefs.current[blankId]?.focus()}
                      title={`Đi tới ô (${displayNum}) ở cột bên phải`}
                      className={`hidden lg:inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold leading-normal transition cursor-pointer ${
                        examLargeDesktop ? 'lg:px-3 lg:py-1 lg:text-sm' : ''
                      } ${chipCls}`}
                    >
                      <span>({displayNum})</span>
                      <span className="min-w-[3.2rem] text-center">
                        {trimmed || '______'}
                      </span>
                      {isRevealed && res && !res.isCorrect && (
                        <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                          → {stdBlankAns}
                        </span>
                      )}
                    </button>
                  </span>
                );
              })}
            </div>
            <QuestionMedia item={item} />
            <PassageNotesSection notes={item.notes} />
          </div>

          {!isRevealed &&
            !allowsMultiWord &&
            blanks.some((b) => /\s/.test((answers?.[b.id] || '').trim())) && (
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Lưu ý: Chỉ điền <strong>duy nhất 1 từ</strong> (không có khoảng trắng) vào mỗi ô trống.
              </p>
            )}
        </div>

        <div className={`hidden space-y-2.5 lg:block lg:col-span-6 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Câu trả lời ({startNumber})–({startNumber + blanks.length - 1}) •{' '}
            {allowsMultiWord ? 'Điền từ / cụm từ' : '1 từ mỗi ô'}
          </h3>

          {blanks.map((b) => {
            const displayNum = startNumber + b.id - 1;
            const stdAns = b.correctAnswer ?? b.answer ?? '';
            const val = answers?.[b.id] ?? '';
            const hasSpace = !allowsMultiWord && /\s/.test(val.trim());
            const res = resultMap.get(b.id);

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
            } else if (hasSpace) {
              inputCls =
                'border-amber-500 bg-amber-50 text-amber-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200';
            }

            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  examLargeDesktop ? 'lg:p-5' : ''
                } ${cardCls} ${cardAnim}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-xs font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300 ${
                        examLargeDesktop ? 'lg:h-9 lg:w-9 lg:text-sm' : ''
                      }`}
                    >
                      {displayNum}
                    </span>
                    <span
                      className={`text-xs font-bold text-slate-800 dark:text-slate-100 ${
                        examLargeDesktop ? 'lg:text-base xl:text-[17px]' : ''
                      }`}
                    >
                      Ô trống ({displayNum})
                    </span>
                  </div>

                  <input
                    ref={(el) => {
                      desktopInputRefs.current[b.id] = el;
                    }}
                    type="text"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={isRevealed}
                    aria-label={`Đáp án ô trống số ${displayNum}`}
                    placeholder={part4Placeholder}
                    value={val}
                    onChange={(e) => handleInputChange(b.id, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, b.id, desktopInputRefs)}
                    className={`h-9 w-48 rounded-xl border px-3 text-center text-sm font-bold transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none ${
                      examLargeDesktop ? 'lg:h-11 lg:w-56 xl:w-64 lg:px-4 lg:text-base' : ''
                    } ${inputCls}`}
                  />
                </div>

                {!isRevealed && hasSpace && (
                  <p className="mt-2 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                    Chỉ điền duy nhất 1 từ (không chứa khoảng trắng).
                  </p>
                )}

                {isRevealed && res && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <Check className="h-4 w-4" /> Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <X className="h-4 w-4" />
                        {res.userAnswer ? `Bạn điền “${res.userAnswer}”` : 'Chưa điền'} — Đáp án đúng:{' '}
                        <strong className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {stdAns}
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isRevealed && (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/45 p-3.5 dark:border-indigo-800/60 dark:bg-slate-900/80">
          <div className="mb-2.5 flex items-center gap-1.5 border-b border-indigo-200/70 pb-2 dark:border-slate-700">
            <BookOpenCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
              Đáp án chuẩn &amp; Giải thích chi tiết (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2">
            {blanks.map((b) => {
              const displayNum = startNumber + b.id - 1;
              const stdAns = b.correctAnswer ?? b.answer ?? '';
              const expVi = getExplanationVi(b);
              const res = resultMap.get(b.id);
              const extraAccept = (b.accept || []).filter(
                (a) => String(a).toLowerCase() !== String(stdAns).toLowerCase()
              );
              const pts =
                questionScores && questionScores[displayNum] !== undefined
                  ? questionScores[displayNum]
                  : null;

              return (
                <div
                  key={b.id}
                  className={`rounded-xl border p-2.5 text-xs sm:text-[13px] ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                      : 'border-rose-200 bg-rose-50/80 dark:border-rose-800/60 dark:bg-rose-950/30'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-slate-100">Ô ({displayNum}):</span>
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                        {stdAns}
                      </span>
                      {extraAccept.length > 0 && (
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          (Chấp nhận: {extraAccept.join(', ')})
                        </span>
                      )}
                      {b.focus && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                          {b.focus}
                        </span>
                      )}
                      {res && !res.isCorrect && (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          • Bạn điền: {res.userAnswer ? `“${res.userAnswer}”` : '(bỏ trống)'}
                        </span>
                      )}
                    </div>

                    {pts !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          pts > 0
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                        }`}
                      >
                        +{pts}/6đ
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-line font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                    <MathText text={expVi} />
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div
      className={`overflow-visible rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4 ${
        examLargeDesktop ? 'lg:p-6 xl:p-7' : ''
      }`}
    >
      {content}
    </div>
  );
}

export default function Part4View(props) {
  const { item, embedded, embeddedInMock, examLargeDesktop, anchorPrefix, questionScores } = props;

  if (item?.type === 'essay') {
    const qNum = item.number ?? 21;
    const scoreVal = questionScores?.[qNum];
    const scoreBadge =
      props.isRevealed && scoreVal !== undefined ? (
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
            scoreVal >= 24
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
              : scoreVal >= 15
                ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
          }`}
        >
          +{scoreVal}/30đ
        </span>
      ) : null;

    return (
      <Suspense
        fallback={
          <div className="card-3d flex flex-col items-center justify-center rounded-2xl p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" strokeWidth={2.2} />
            <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400">Đang tải khung viết tự luận...</p>
          </div>
        }
      >
        <LiteratureEssayView
          item={item}
          answers={props.answers}
          isRevealed={props.isRevealed}
          gradeResult={props.gradeResult}
          isGrading={props.isGrading}
          gradingStatus={props.gradingStatus}
          isRetryingAi={props.isRetryingAi}
          onChange={props.onChange}
          onGradeEssay={props.onGradeEssay}
          onRetryAiGrade={props.onRetryAiGrade}
          embedded={embedded}
          embeddedInMock={embeddedInMock}
          examLargeDesktop={examLargeDesktop}
          anchorId={anchorPrefix ? `${anchorPrefix}${qNum}` : null}
          scoreBadge={scoreBadge}
          questionNumber={embeddedInMock ? qNum : 1}
        />
      </Suspense>
    );
  }

  if (item?.type === 'short-answer') {
    return <ShortAnswerView {...props} />;
  }

  return <ClozePart4View {...props} />;
}
