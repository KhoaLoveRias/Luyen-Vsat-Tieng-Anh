import { BookOpen, BookOpenCheck, Check, X } from 'lucide-react';
import {
  cleanPart2Paragraphs,
  getExplanationVi,
  getOrderedPart2Entries,
  getStatementAnswer,
} from '../utils/examStore';
import { PassageIntro, PassageNotesSection } from './PassageMetaBlocks';
import MathText from './MathText';
import QuestionMedia, { hasQuestionMedia } from './QuestionMedia';

const MCQ_TYPE_LABELS = {
  vocabulary: 'Từ vựng',
  reference: 'Từ quy chiếu',
  insertion: 'Điền câu [I]–[IV]',
  detail: 'Đoạn đọc',
  'not-mentioned': 'Không đề cập',
  'paragraph-summary': 'Tóm tắt đoạn',
  inference: 'Suy luận',
  'passage-summary': 'Tóm tắt toàn bài',
  rhetoric: 'Biện pháp tu từ',
  tone: 'Giọng điệu văn bản',
  theme: 'Chủ đề & tư tưởng',
  structure: 'Bố cục & liên kết',
};

function renderParagraphWithMarkers(text) {
  const parts = text.split(/(\[(?:I|II|III|IV)\])/g);
  return parts.map((segment, idx) => {
    if (/^\[(?:I|II|III|IV)\]$/.test(segment)) {
      return (
        <span
          key={idx}
          className="mx-1 inline-flex items-center rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 align-baseline dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
        >
          {segment}
        </span>
      );
    }
    return (
      <span key={idx}>
        <MathText text={segment} />
      </span>
    );
  });
}

export default function Part2View({
  item,
  answers,
  isRevealed,
  gradeResult,
  onChange,
  anchorPrefix = null,
  questionScores = null,
  embedded = false,
  examLargeDesktop = false,
  subjectConfig = null,
}) {
  const tfLabels = subjectConfig?.tfLabels || {
    T: 'True',
    F: 'False',
    TUpper: 'TRUE',
    FUpper: 'FALSE',
  };
  const instructionText =
    item?.instruction ||
    subjectConfig?.partMeta?.part2?.instruction ||
    'Read the passage carefully and answer the True/False and Multiple Choice questions on the right.';
  const tfAns = answers?.tf || {};
  const mcqAns = answers?.mcq || {};

  const handleTfSelect = (groupId, stId, val) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      tf: {
        ...tfAns,
        [groupId]: {
          ...(tfAns[groupId] || {}),
          [stId]: val,
        },
      },
    });
  };

  const handleMcqSelect = (qId, letter) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      mcq: {
        ...mcqAns,
        [qId]: letter,
      },
    });
  };

  const mcqResultMap = new Map((gradeResult?.mcqResults || []).map((r) => [r.id, r]));
  const isSoloMode = embedded && !anchorPrefix;
  const orderedEntries = getOrderedPart2Entries(item);
  const tfCount = Array.isArray(item?.tfGroups) ? item.tfGroups.length : 0;
  const displayParagraphs = cleanPart2Paragraphs(item?.paragraphs, item?.content);
  const hasPassage = displayParagraphs.length > 0 || hasQuestionMedia(item);

  const renderScoreChip = (qNum) => {
    if (!isRevealed || !questionScores || questionScores[qNum] === undefined) return null;
    const pts = questionScores[qNum];
    const cls =
      pts === 6
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
        : pts > 0
          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
          : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70';
    return (
      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>
        +{pts}/6đ
      </span>
    );
  };

  const stickyPassageCls = isSoloMode
    ? 'lg:sticky lg:top-20 self-start lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto lg:pr-1 lg:pb-10 scroll-smooth custom-scrollbar'
    : 'lg:sticky lg:top-20 self-start lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1 lg:pb-8 scroll-smooth custom-scrollbar';

  const content = (
    <div className={`space-y-4 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      {/* Split-Screen 2 Columns on PC/Laptop (1 Column on Mobile/iPhone) */}
      <div
        className={`grid grid-cols-1 gap-4 items-start lg:grid-cols-12 lg:items-start lg:gap-6 ${
          examLargeDesktop ? 'lg:gap-7' : ''
        }`}
      >
        {/* Left Column: Academic Passage (Sticky on Desktop, hidden when no shared passage) */}
        {hasPassage && (
        <div className={`min-w-0 space-y-3 lg:col-span-6 ${stickyPassageCls}`}>
          <p
            className={`rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 text-xs font-medium leading-relaxed text-slate-700 dark:border-emerald-800/50 dark:bg-emerald-950/25 dark:text-slate-300 ${
              examLargeDesktop ? 'lg:px-4 lg:py-3 lg:text-sm' : ''
            }`}
          >
            <MathText text={instructionText} />
          </p>

          <article
            className={`passage-paper rounded-2xl p-3.5 sm:p-4 ${
              examLargeDesktop ? 'lg:p-6' : ''
            }`}
          >
            {item.title && (
              <div className="mb-3 flex items-start gap-2.5">
                <BookOpen className="mt-1 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <h2
                  className={`text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-[17px] ${
                    examLargeDesktop ? 'lg:text-lg xl:text-xl' : ''
                  }`}
                >
                  <MathText text={item.title} />
                </h2>
              </div>
            )}

            <PassageIntro intro={item.intro} />

            {displayParagraphs.length > 0 && (
              <div
                className={`font-reading space-y-2.5 text-[14.5px] font-medium leading-[1.8] text-slate-800 dark:text-slate-200 sm:text-[15px] ${
                  examLargeDesktop ? 'lg:space-y-4 lg:text-base xl:text-[17px] lg:leading-[1.85]' : ''
                }`}
              >
                {displayParagraphs.map((para, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border border-slate-200/80 bg-white/85 p-3 dark:border-slate-700/80 dark:bg-slate-900/50 ${
                      examLargeDesktop ? 'lg:rounded-2xl lg:p-5' : ''
                    }`}
                  >
                    {subjectConfig?.id !== 'literature' && (displayParagraphs.length > 1 || tfCount > 0) && (
                      <span className="mr-1.5 inline-block rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-sans text-[10px] font-bold uppercase text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Đoạn {idx + 1}
                      </span>
                    )}
                    <span className="whitespace-pre-line">{renderParagraphWithMarkers(para)}</span>
                  </div>
                ))}
              </div>
            )}

            <QuestionMedia item={item} />

            <PassageNotesSection notes={item.notes} />
          </article>
        </div>
        )}

        {/* Right Column: Ordered T/F Groups & Multiple Choice Questions */}
        <div
          className={`min-w-0 space-y-3.5 ${
            isSoloMode ? 'pb-24 sm:pb-28' : 'pb-10 sm:pb-12'
          } ${hasPassage ? 'lg:col-span-6' : 'lg:col-span-12'} ${examLargeDesktop ? 'lg:space-y-5' : ''}`}
        >
          {orderedEntries.map((entry, entryIdx) => {
            const displayNum = isSoloMode ? entryIdx + 1 : (entry.item.number ?? entryIdx + 1);

            if (entry.kind === 'tf') {
              const group = entry.item;
              const gAnswers = tfAns[group.id] || {};
              const gResults = new Map(
                ((gradeResult?.tfResults && gradeResult.tfResults[group.id]) || []).map((r) => [
                  r.id,
                  r,
                ])
              );

              return (
                <div
                  key={`tf-${group.id}`}
                  id={anchorPrefix ? `${anchorPrefix}${group.number}` : undefined}
                  className={`rounded-2xl border border-slate-200 bg-white p-3.5 scroll-mt-28 md:scroll-mt-36 dark:border-slate-700 dark:bg-slate-900 ${
                    examLargeDesktop ? 'lg:p-5 xl:p-6' : ''
                  }`}
                >
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3
                        className={`text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm ${
                          examLargeDesktop ? 'lg:text-base xl:text-[17px]' : ''
                        }`}
                      >
                        Câu {displayNum} — True / False
                      </h3>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Đoạn {group.paragraph}
                      </span>
                    </div>
                    {renderScoreChip(group.number)}
                  </div>

                  <div className={`space-y-2 ${examLargeDesktop ? 'lg:space-y-3.5' : ''}`}>
                    {group.statements.map((st) => {
                      const selected = gAnswers[st.id] ?? null;
                      const res = gResults.get(st.id);

                      let rowCls = 'border-slate-200 bg-slate-50/70 dark:border-slate-700/80 dark:bg-slate-800/50';
                      let rowAnim = '';
                      if (isRevealed && res) {
                        rowCls = res.isCorrect
                          ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/30'
                          : 'border-rose-300 bg-rose-50/70 dark:border-rose-700/70 dark:bg-rose-950/30';
                        rowAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
                      }

                      return (
                        <div
                          key={st.id}
                          className={`rounded-xl border p-2.5 transition-colors sm:p-3 ${
                            examLargeDesktop ? 'lg:rounded-2xl lg:p-4' : ''
                          } ${rowCls} ${rowAnim}`}
                        >
                          <div
                            className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
                              examLargeDesktop
                                ? 'lg:flex-col lg:items-stretch lg:gap-3.5 2xl:flex-row 2xl:items-center 2xl:justify-between'
                                : ''
                            }`}
                          >
                            <p
                              className={`whitespace-pre-line text-[13.5px] font-semibold leading-snug text-slate-800 dark:text-slate-100 sm:text-sm ${
                                examLargeDesktop ? 'lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                              }`}
                            >
                              <span className="mr-1.5 font-bold text-emerald-600 dark:text-emerald-400">{st.id}.</span>
                              <MathText text={st.text} />
                            </p>
                            <div
                              className={`flex shrink-0 gap-2 self-end sm:self-center ${
                                examLargeDesktop ? 'lg:gap-3 lg:self-end 2xl:self-center' : ''
                              }`}
                            >
                              {['T', 'F'].map((val) => {
                                const isChosen = selected === val;
                                let btnCls =
                                  'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-blue-300 hover:bg-blue-50/60 active:scale-[0.97] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-600';
                                if (!isRevealed && isChosen) {
                                  btnCls =
                                    'border border-blue-600 bg-blue-600 text-white shadow-xs active:scale-[0.97]';
                                } else if (isRevealed && res) {
                                  if (val === res.correctAnswer && isChosen) {
                                    btnCls =
                                      'border border-emerald-600 bg-emerald-600 text-white';
                                  } else if (isChosen && !res.isCorrect) {
                                    btnCls =
                                      'border border-rose-600 bg-rose-600 text-white';
                                  } else if (val === res.correctAnswer && !res.isCorrect) {
                                    btnCls =
                                      'border border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300';
                                  } else {
                                    btnCls = 'border border-slate-200 bg-slate-50/70 text-slate-400 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-500';
                                  }
                                }
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    data-sound="tick"
                                    disabled={isRevealed}
                                    onClick={() => handleTfSelect(group.id, st.id, val)}
                                    className={`inline-flex h-9 min-w-[62px] items-center justify-center rounded-xl px-3 text-xs font-semibold transition-all ${
                                      examLargeDesktop
                                        ? 'lg:h-auto lg:min-w-[88px] lg:px-5 lg:py-2.5 lg:text-base'
                                        : ''
                                    } ${isRevealed ? 'cursor-default' : 'cursor-pointer'} ${btnCls}`}
                                  >
                                    {val === 'T' ? tfLabels.T : tfLabels.F}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {isRevealed && res && !res.isCorrect && (
                            <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                              <X className="h-4 w-4" />
                              {res.userAnswer ? 'Sai' : 'Chưa chọn'} — Đáp án đúng:{' '}
                              <span className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                {res.correctAnswer === 'T' ? tfLabels.TUpper : tfLabels.FUpper}
                              </span>
                            </div>
                          )}
                          {isRevealed && res?.isCorrect && (
                            <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              <Check className="h-4 w-4" /> Chính xác
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            const q = entry.item;
            const selected = mcqAns[q.id] ?? null;
            const res = mcqResultMap.get(q.id);

            let cardCls = 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900';
            let cardAnim = '';
            if (isRevealed && res) {
              cardCls = res.isCorrect
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/30'
                : 'border-rose-300 bg-rose-50/70 dark:border-rose-700/70 dark:bg-rose-950/30';
              cardAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
            }

            return (
              <div
                key={`mcq-${q.id}`}
                id={anchorPrefix ? `${anchorPrefix}${q.number}` : undefined}
                className={`rounded-2xl border p-3.5 transition-colors scroll-mt-28 md:scroll-mt-36 ${
                  examLargeDesktop ? 'lg:p-6 xl:p-7' : ''
                } ${cardCls} ${cardAnim}`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-xs font-bold text-emerald-600 dark:text-emerald-400 ${
                        examLargeDesktop ? 'lg:text-sm' : ''
                      }`}
                    >
                      Câu {displayNum}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {MCQ_TYPE_LABELS[q.type] || q.type}
                    </span>
                  </div>
                  {renderScoreChip(q.number)}
                </div>

                <p
                  className={`mb-2.5 whitespace-pre-line text-[13.5px] font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-sm ${
                    examLargeDesktop ? 'lg:mb-4 lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                  }`}
                >
                  <MathText text={q.question} />
                </p>

                {(q.content || q.passage || q.quote) && (
                  <div className="mb-3 rounded-xl border border-[#E7E2D5] bg-[#FCFaf4] p-3 text-[13px] leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 sm:text-sm">
                    {q.title && (
                      <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-[15px]">
                        <MathText text={q.title} />
                      </h4>
                    )}
                    <PassageIntro intro={q.intro} className="mb-2" />
                    <div className="font-reading whitespace-pre-line font-medium">
                      <MathText text={q.content || q.passage || q.quote} />
                    </div>
                    <QuestionMedia item={q} />
                    <PassageNotesSection notes={q.notes} />
                  </div>
                )}

                {!(q.content || q.passage || q.quote) && <QuestionMedia item={q} className="mb-3" />}

                {!(q.content || q.passage || q.quote) && q.notes && (
                  <PassageNotesSection notes={q.notes} className="mb-3 border-t-0 pt-0" />
                )}

                <div className={`space-y-2 ${examLargeDesktop ? 'lg:space-y-3' : ''}`}>
                  {['A', 'B', 'C', 'D'].map((letter) => {
                    const isChosen = selected === letter;
                    let optCls =
                      'border border-slate-200 bg-white text-slate-800 shadow-2xs hover:border-blue-300 hover:bg-blue-50/50 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-blue-600';
                    let badgeCls = 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300';

                    if (!isRevealed && isChosen) {
                      optCls =
                        'border border-blue-500 bg-blue-50 text-blue-900 active:scale-[0.99] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-100';
                      badgeCls = 'bg-blue-600 text-white';
                    } else if (isRevealed && res) {
                      if (letter === res.correctAnswer && isChosen) {
                        optCls = 'border border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-100';
                        badgeCls = 'bg-emerald-600 text-white';
                      } else if (isChosen && !res.isCorrect) {
                        optCls = 'border border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-100';
                        badgeCls = 'bg-rose-600 text-white';
                      } else if (letter === res.correctAnswer && !res.isCorrect) {
                        optCls =
                          'border border-emerald-400 bg-emerald-50/80 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-200';
                        badgeCls = 'bg-emerald-600 text-white';
                      } else {
                        optCls = 'border border-slate-200 bg-slate-50/60 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={letter}
                        type="button"
                        data-sound="tick"
                        disabled={isRevealed}
                        onClick={() => handleMcqSelect(q.id, letter)}
                        className={`flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left text-[13.5px] font-medium transition-all sm:text-sm ${
                          examLargeDesktop
                            ? 'lg:items-center lg:gap-3.5 lg:rounded-xl lg:px-4 lg:py-3 lg:text-base xl:text-[17px]'
                            : ''
                        } ${isRevealed ? 'cursor-default' : 'cursor-pointer'} ${optCls}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            examLargeDesktop ? 'lg:mt-0 lg:h-8 lg:w-8 lg:rounded-lg lg:text-sm' : ''
                          } ${badgeCls}`}
                        >
                          {letter}
                        </span>
                        <span className="min-w-0 flex-1 whitespace-pre-line break-words leading-snug">
                          <MathText text={q.options[letter]} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {isRevealed && res && (
                  <div className="mt-2.5 text-xs font-semibold">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <Check className="h-4 w-4" /> Chính xác (Đáp án {res.correctAnswer})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <X className="h-4 w-4" />
                        {res.userAnswer ? `Bạn chọn ${res.userAnswer}` : 'Chưa chọn'} — Đáp án đúng:{' '}
                        <strong className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {res.correctAnswer}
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

      {/* Detailed Vietnamese Explanations */}
      {isRevealed && (
        <section
          className={`space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 dark:border-emerald-800/60 dark:bg-slate-900/80 ${
            examLargeDesktop ? 'lg:p-6' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 border-b border-emerald-200/70 pb-2 dark:border-slate-700">
            <BookOpenCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3
              className={`text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm ${
                examLargeDesktop ? 'lg:text-base' : ''
              }`}
            >
              Giải thích chi tiết – Part 2 (Tiếng Việt)
            </h3>
          </div>

          {orderedEntries.map((entry, entryIdx) => {
            const displayNum = isSoloMode ? entryIdx + 1 : (entry.item.number ?? entryIdx + 1);

            if (entry.kind === 'tf') {
              const group = entry.item;
              const gResults = new Map(
                ((gradeResult?.tfResults && gradeResult.tfResults[group.id]) || []).map((r) => [
                  r.id,
                  r,
                ])
              );
              return (
                <div key={`exp-tf-${group.id}`} className="space-y-1.5">
                  <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Câu {displayNum} (Đoạn {group.paragraph})
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {group.statements.map((st) => {
                      const res = gResults.get(st.id);
                      const stdAns = getStatementAnswer(st);
                      const expVi = getExplanationVi(st);
                      return (
                        <div
                          key={st.id}
                          className={`rounded-xl border p-2.5 text-xs sm:text-[13px] ${
                            examLargeDesktop ? 'lg:p-3.5 lg:text-sm' : ''
                          } ${
                            res?.isCorrect
                              ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                              : 'border-rose-200 bg-rose-50/80 dark:border-rose-800/60 dark:bg-rose-950/30'
                          }`}
                        >
                          <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-slate-900 dark:text-slate-100">Ý {st.id}:</span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                                stdAns === 'T'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                              }`}
                            >
                              {stdAns === 'T' ? tfLabels.TUpper : tfLabels.FUpper}
                            </span>
                            <span className="font-medium italic text-slate-600 dark:text-slate-300">
                              <MathText text={st.text} />
                            </span>
                          </div>
                          <p className="whitespace-pre-line font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                            <MathText text={expVi} />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            const q = entry.item;
            const res = mcqResultMap.get(q.id);
            const stdMcqAns = q.correctAnswer ?? q.answer;
            const expVi = getExplanationVi(q);
            return (
              <div
                key={`exp-mcq-${q.id}`}
                className={`rounded-xl border p-2.5 text-xs sm:text-[13px] ${
                  res?.isCorrect
                    ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                    : 'border-rose-200 bg-rose-50/80 dark:border-rose-800/60 dark:bg-rose-950/30'
                }`}
              >
                <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100">Câu {displayNum}:</span>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    Đáp án {stdMcqAns}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {MCQ_TYPE_LABELS[q.type] || q.type}
                  </span>
                </div>
                <p className="whitespace-pre-line font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                  <MathText text={expVi} />
                </p>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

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
