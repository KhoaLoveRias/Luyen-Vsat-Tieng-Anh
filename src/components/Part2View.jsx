import { BookOpen, BookOpenCheck, Check, X } from 'lucide-react';
import { cleanPart2Paragraphs, getExplanationVi, getStatementAnswer } from '../utils/examStore';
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
          className="mx-1 inline-flex items-center rounded-md border-2 border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-[11px] font-extrabold text-[#46A302] align-baseline"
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
  const tfCount = Array.isArray(item?.tfGroups) ? item.tfGroups.length : 0;
  const displayParagraphs = cleanPart2Paragraphs(item?.paragraphs, item?.content);
  const hasPassage = displayParagraphs.length > 0 || hasQuestionMedia(item);

  const renderScoreChip = (qNum) => {
    if (!isRevealed || !questionScores || questionScores[qNum] === undefined) return null;
    const pts = questionScores[qNum];
    const cls =
      pts === 6
        ? 'bg-[#D7FFB8] text-[#46A302] border-[#89E219]'
        : pts > 0
          ? 'bg-[#FFF0CC] text-[#B86800] border-[#FFC800]'
          : 'bg-[#FFDFE0] text-[#EA2B2B] border-[#FF9E9E]';
    return (
      <span className={`rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold ${cls}`}>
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
            className={`rounded-xl border border-[#89E219] bg-[#F5FCEE] px-3 py-2 text-xs font-bold leading-relaxed text-[#2B6600] ${
              examLargeDesktop ? 'lg:px-4 lg:py-3 lg:text-sm' : ''
            }`}
          >
            <MathText text={instructionText} />
          </p>

          <article
            className={`passage-paper rounded-2xl p-3.5 sm:p-4 ${
              examLargeDesktop ? 'lg:rounded-3xl lg:p-6' : ''
            }`}
          >
            {item.title && (
              <div className="mb-3 flex items-start gap-2.5">
                <BookOpen className="mt-1 h-4 w-4 shrink-0 text-[#58CC02]" />
                <h2
                  className={`text-base font-black tracking-tight text-[#2D2A26] sm:text-[17px] ${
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
                className={`font-reading space-y-2.5 text-[14.5px] font-medium leading-[1.8] text-[#2D2A26] sm:text-[15px] ${
                  examLargeDesktop ? 'lg:space-y-4 lg:text-base xl:text-[17px] lg:leading-[1.85]' : ''
                }`}
              >
                {displayParagraphs.map((para, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border-2 border-[#ECE7DC] bg-white/85 p-3 ${
                      examLargeDesktop ? 'lg:rounded-2xl lg:p-5' : ''
                    }`}
                  >
                    {subjectConfig?.id !== 'literature' && (displayParagraphs.length > 1 || tfCount > 0) && (
                      <span className="mr-1.5 inline-block rounded-lg border border-[#89E219] bg-[#D7FFB8] px-2 py-0.5 font-sans text-[10px] font-extrabold uppercase text-[#46A302]">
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

        {/* Right Column: T/F Groups + Multiple Choice Questions */}
        <div
          className={`min-w-0 space-y-3.5 ${
            isSoloMode ? 'pb-24 sm:pb-28' : 'pb-10 sm:pb-12'
          } ${hasPassage ? 'lg:col-span-6' : 'lg:col-span-12'} ${examLargeDesktop ? 'lg:space-y-5' : ''}`}
        >
          {/* True/False Groups */}
          {(item.tfGroups || []).map((group, gIdx) => {
            const displayGroupNum = isSoloMode ? gIdx + 1 : group.number;
            const gAnswers = tfAns[group.id] || {};
            const gResults = new Map(
              ((gradeResult?.tfResults && gradeResult.tfResults[group.id]) || []).map((r) => [
                r.id,
                r,
              ])
            );

            return (
              <div
                key={group.id}
                id={anchorPrefix ? `${anchorPrefix}${group.number}` : undefined}
                className={`rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 scroll-mt-28 md:scroll-mt-36 ${
                  examLargeDesktop ? 'lg:rounded-3xl lg:border-b-4 lg:p-5 xl:p-6' : ''
                }`}
              >
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#F0F0F0] pb-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3
                      className={`text-xs font-black text-[#3C3C3C] sm:text-sm ${
                        examLargeDesktop ? 'lg:text-base xl:text-[17px]' : ''
                      }`}
                    >
                      Câu {displayGroupNum} — True / False
                    </h3>
                    <span className="rounded-full border-2 border-[#89E219] bg-[#D7FFB8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#46A302]">
                      Đoạn {group.paragraph}
                    </span>
                  </div>
                  {renderScoreChip(group.number)}
                </div>

                <div className={`space-y-2 ${examLargeDesktop ? 'lg:space-y-3.5' : ''}`}>
                  {group.statements.map((st) => {
                    const selected = gAnswers[st.id] ?? null;
                    const res = gResults.get(st.id);

                    let rowCls = 'border-[#E2E8F0] bg-[#F8FAFC]/80';
                    let rowAnim = '';
                    if (isRevealed && res) {
                      rowCls = res.isCorrect
                        ? 'border-[#89E219] bg-[#F1FBE8]'
                        : 'border-[#FF9E9E] bg-[#FFF5F5]';
                      rowAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
                    }

                    return (
                      <div
                        key={st.id}
                        className={`rounded-xl border-2 border-b-4 p-2.5 transition-colors sm:p-3 ${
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
                            className={`whitespace-pre-line text-[13.5px] font-bold leading-snug text-[#3C3C3C] sm:text-sm ${
                              examLargeDesktop ? 'lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                            }`}
                          >
                            <span className="mr-1.5 font-black text-[#46A302]">{st.id}.</span>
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
                                'border-2 border-b-4 border-[#E2E8F0] bg-white text-[#555555] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:-translate-y-0.5 hover:border-[#84D8FF] hover:bg-[#EAF7FF] active:translate-y-0.5 active:border-b-2';
                              if (!isRevealed && isChosen) {
                                btnCls =
                                  'border-2 border-b-4 border-[#1899D6] bg-[#1CB0F6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2';
                              } else if (isRevealed && res) {
                                if (val === res.correctAnswer && isChosen) {
                                  btnCls =
                                    'border-2 border-b-4 border-[#46A302] bg-[#58CC02] text-white';
                                } else if (isChosen && !res.isCorrect) {
                                  btnCls =
                                    'border-2 border-b-4 border-[#EA2B2B] bg-[#FF4B4B] text-white';
                                } else if (val === res.correctAnswer && !res.isCorrect) {
                                  btnCls =
                                    'border-2 border-b-4 border-[#58CC02] bg-[#D7FFB8] text-[#46A302]';
                                } else {
                                  btnCls = 'border-2 border-[#E5E5E5] bg-white/70 text-[#AFAFAF]';
                                }
                              }
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  data-sound="tick"
                                  disabled={isRevealed}
                                  onClick={() => handleTfSelect(group.id, st.id, val)}
                                  className={`inline-flex h-8 min-w-[58px] items-center justify-center rounded-xl px-2.5 text-xs font-extrabold transition ${
                                    examLargeDesktop
                                      ? 'lg:h-auto lg:min-w-[88px] lg:rounded-2xl lg:px-5 lg:py-3 lg:text-base'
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
                          <div className="mt-2 flex items-center gap-1 text-xs font-extrabold text-[#EA2B2B]">
                            <X className="h-4 w-4" />
                            {res.userAnswer ? 'Sai' : 'Chưa chọn'} — Đáp án đúng:{' '}
                            <span className="rounded-lg border border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-[#46A302]">
                              {res.correctAnswer === 'T' ? tfLabels.TUpper : tfLabels.FUpper}
                            </span>
                          </div>
                        )}
                        {isRevealed && res?.isCorrect && (
                          <div className="mt-2 flex items-center gap-1 text-xs font-extrabold text-[#46A302]">
                            <Check className="h-4 w-4" /> Chính xác
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Multiple Choice Questions */}
          <div className={`space-y-3 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
            {item.mcq.map((q, mIdx) => {
              const displayMcqNum = isSoloMode ? tfCount + mIdx + 1 : q.number;
              const selected = mcqAns[q.id] ?? null;
              const res = mcqResultMap.get(q.id);

              let cardCls = 'border-[#E2E8F0] bg-white';
              let cardAnim = '';
              if (isRevealed && res) {
                cardCls = res.isCorrect
                  ? 'border-[#89E219] bg-[#F1FBE8]'
                  : 'border-[#FF9E9E] bg-[#FFF5F5]';
                cardAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
              }

              return (
                <div
                  key={q.id}
                  id={anchorPrefix ? `${anchorPrefix}${q.number}` : undefined}
                  className={`rounded-2xl border-2 border-b-4 p-3.5 transition-colors scroll-mt-28 md:scroll-mt-36 ${
                    examLargeDesktop ? 'lg:rounded-3xl lg:p-6 xl:p-7' : ''
                  } ${cardCls} ${cardAnim}`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-xs font-black text-[#46A302] ${
                          examLargeDesktop ? 'lg:text-sm' : ''
                        }`}
                      >
                        Câu {displayMcqNum}
                      </span>
                      <span className="rounded-full border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-0.5 text-[11px] font-bold text-[#777777]">
                        {MCQ_TYPE_LABELS[q.type] || q.type}
                      </span>
                    </div>
                    {renderScoreChip(q.number)}
                  </div>

                  <p
                    className={`mb-2.5 whitespace-pre-line text-[13.5px] font-extrabold leading-snug text-[#3C3C3C] sm:text-sm ${
                      examLargeDesktop ? 'lg:mb-4 lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                    }`}
                  >
                    <MathText text={q.question} />
                  </p>

                  {(q.content || q.passage || q.quote) && (
                    <div className="mb-3 rounded-xl border-2 border-[#E7E2D5] bg-[#FCFaf4] p-3 text-[13px] leading-relaxed text-[#2D2A26] sm:text-sm">
                      {q.title && (
                        <h4 className="mb-2 text-sm font-black text-[#2D2A26] sm:text-[15px]">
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
                        'border-2 border-b-4 border-[#E2E8F0] bg-white text-[#3C3C3C] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:-translate-y-0.5 hover:border-[#84D8FF] hover:bg-[#EAF7FF] active:translate-y-0.5 active:border-b-2';
                      let badgeCls = 'border border-[#E5E5E5] bg-[#F7F7F7] text-[#555555]';

                      if (!isRevealed && isChosen) {
                        optCls =
                          'border-2 border-b-4 border-[#1899D6] bg-[#DDF4FF] text-[#0F4C75] hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2';
                        badgeCls = 'bg-[#1CB0F6] text-white';
                      } else if (isRevealed && res) {
                        if (letter === res.correctAnswer && isChosen) {
                          optCls = 'border-2 border-b-4 border-[#46A302] bg-[#D7FFB8] text-[#2B6600]';
                          badgeCls = 'bg-[#58CC02] text-white';
                        } else if (isChosen && !res.isCorrect) {
                          optCls = 'border-2 border-b-4 border-[#EA2B2B] bg-[#FFDFE0] text-[#9E1C1C]';
                          badgeCls = 'bg-[#FF4B4B] text-white';
                        } else if (letter === res.correctAnswer && !res.isCorrect) {
                          optCls =
                            'border-2 border-b-4 border-[#58CC02] bg-[#D7FFB8]/80 text-[#2B6600]';
                          badgeCls = 'bg-[#58CC02] text-white';
                        } else {
                          optCls = 'border-2 border-[#E5E5E5] bg-white/60 text-[#AFAFAF]';
                        }
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          data-sound="tick"
                          disabled={isRevealed}
                          onClick={() => handleMcqSelect(q.id, letter)}
                          className={`flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left text-[13.5px] font-bold transition active:duration-75 sm:text-sm ${
                            examLargeDesktop
                              ? 'lg:items-center lg:gap-3.5 lg:rounded-2xl lg:px-5 lg:py-3.5 lg:text-base xl:text-[17px]'
                              : ''
                          } ${isRevealed ? 'cursor-default' : 'cursor-pointer'} ${optCls}`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                              examLargeDesktop ? 'lg:mt-0 lg:h-8 lg:w-8 lg:rounded-xl lg:text-sm' : ''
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
                    <div className="mt-2.5 text-xs font-extrabold">
                      {res.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-[#46A302]">
                          <Check className="h-4 w-4" /> Chính xác (Đáp án {res.correctAnswer})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#EA2B2B]">
                          <X className="h-4 w-4" />
                          {res.userAnswer ? `Bạn chọn ${res.userAnswer}` : 'Chưa chọn'} — Đáp án đúng:{' '}
                          <strong className="rounded-lg border border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-[#46A302]">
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
      </div>

      {/* Detailed Vietnamese Explanations */}
      {isRevealed && (
        <section
          className={`space-y-3 rounded-2xl border-2 border-[#89E219] bg-[#F5FCEE] p-3.5 ${
            examLargeDesktop ? 'lg:rounded-3xl lg:p-6' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 border-b-2 border-[#D7FFB8] pb-2">
            <BookOpenCheck className="h-4 w-4 text-[#46A302]" />
            <h3
              className={`text-xs font-black text-[#2B6600] sm:text-sm ${
                examLargeDesktop ? 'lg:text-base' : ''
              }`}
            >
              Giải thích chi tiết – Part 2 (Tiếng Việt)
            </h3>
          </div>

          {(item.tfGroups || []).map((group, gIdx) => {
            const displayGroupNum = isSoloMode ? gIdx + 1 : group.number;
            const gResults = new Map(
              ((gradeResult?.tfResults && gradeResult.tfResults[group.id]) || []).map((r) => [
                r.id,
                r,
              ])
            );
            return (
              <div key={group.id} className="space-y-1.5">
                <h4 className="text-xs font-extrabold text-[#46A302]">
                  Câu {displayGroupNum} (Đoạn {group.paragraph})
                </h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.statements.map((st) => {
                    const res = gResults.get(st.id);
                    const stdAns = getStatementAnswer(st);
                    const expVi = getExplanationVi(st);
                    return (
                      <div
                        key={st.id}
                        className={`rounded-xl border-2 p-2.5 text-xs sm:text-[13px] ${
                          examLargeDesktop ? 'lg:p-3.5 lg:text-sm' : ''
                        } ${
                          res?.isCorrect
                            ? 'border-[#89E219] bg-[#F1FBE8]'
                            : 'border-[#FF9E9E] bg-[#FFF5F5]'
                        }`}
                      >
                        <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#3C3C3C]">Ý {st.id}:</span>
                          <span
                            className={`rounded-lg px-1.5 py-0.5 text-[11px] font-extrabold ${
                              stdAns === 'T'
                                ? 'bg-[#D7FFB8] text-[#46A302]'
                                : 'bg-[#FFF0CC] text-[#B86800]'
                            }`}
                          >
                            {stdAns === 'T' ? tfLabels.TUpper : tfLabels.FUpper}
                          </span>
                          <span className="font-semibold italic text-[#777777]">
                            <MathText text={st.text} />
                          </span>
                        </div>
                        <p className="whitespace-pre-line font-semibold leading-relaxed text-[#4B4B4B]">
                          <MathText text={expVi} />
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="space-y-1.5">
            <h4 className="text-xs font-extrabold text-[#46A302]">
              {item.mcq?.length > 0
                ? isSoloMode
                  ? `Câu ${tfCount + 1}–${tfCount + item.mcq.length} (Trắc nghiệm đọc hiểu)`
                  : `Câu ${item.mcq[0].number}–${item.mcq[item.mcq.length - 1].number} (Trắc nghiệm đọc hiểu)`
                : 'Trắc nghiệm đọc hiểu'}
            </h4>
            <div className="space-y-2">
              {item.mcq.map((q, mIdx) => {
                const displayMcqNum = isSoloMode ? tfCount + mIdx + 1 : q.number;
                const res = mcqResultMap.get(q.id);
                const stdMcqAns = q.correctAnswer ?? q.answer;
                const expVi = getExplanationVi(q);
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border-2 p-2.5 text-xs sm:text-[13px] ${
                      res?.isCorrect
                        ? 'border-[#89E219] bg-[#F1FBE8]'
                        : 'border-[#FF9E9E] bg-[#FFF5F5]'
                    }`}
                  >
                    <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-[#3C3C3C]">Câu {displayMcqNum}:</span>
                      <span className="rounded-lg bg-[#D7FFB8] px-2 py-0.5 text-[11px] font-extrabold text-[#46A302]">
                        Đáp án {stdMcqAns}
                      </span>
                      <span className="text-[11px] font-bold text-[#777777]">
                        {MCQ_TYPE_LABELS[q.type] || q.type}
                      </span>
                    </div>
                    <p className="whitespace-pre-line font-semibold leading-relaxed text-[#4B4B4B]">
                      <MathText text={expVi} />
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div
      className={`overflow-visible rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4 ${
        examLargeDesktop ? 'lg:rounded-3xl lg:border-b-4 lg:p-6 xl:p-7' : ''
      }`}
    >
      {content}
    </div>
  );
}
