import { BookOpen, BookOpenCheck, Check, X } from 'lucide-react';
import HintBox from './HintBox';
import { PART_THEMES } from '../utils/theme';

const MCQ_TYPE_LABELS = {
  vocabulary: 'Từ vựng (Đồng / Trái nghĩa)',
  reference: 'Từ quy chiếu',
  insertion: 'Điền câu vào vị trí [I]–[IV]',
  detail: 'Thông tin chi tiết',
  'not-mentioned': 'Thông tin KHÔNG đề cập',
  'paragraph-summary': 'Tóm tắt đoạn văn',
  inference: 'Suy luận (Inference)',
  'passage-summary': 'Tóm tắt toàn bài',
};

function renderParagraphWithMarkers(text) {
  const parts = text.split(/(\[(?:I|II|III|IV)\])/g);
  return parts.map((segment, idx) => {
    if (/^\[(?:I|II|III|IV)\]$/.test(segment)) {
      return (
        <span
          key={idx}
          className="mx-1 inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-xs font-bold text-emerald-700 align-baseline"
        >
          {segment}
        </span>
      );
    }
    return <span key={idx}>{segment}</span>;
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
  isMockMode = false,
  showHints = true,
}) {
  const theme = PART_THEMES.part2;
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

  const renderScoreChip = (qNum) => {
    if (!isRevealed || !questionScores || questionScores[qNum] === undefined) return null;
    const pts = questionScores[qNum];
    const cls =
      pts === 6
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : pts > 0
          ? 'bg-amber-100 text-amber-800 border-amber-200'
          : 'bg-rose-100 text-rose-800 border-rose-200';
    return (
      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${cls}`}>
        +{pts} / 6 điểm
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left: Academic Passage (Sticky scrollable on desktop) */}
        <article
          className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:sticky lg:col-span-6 lg:overflow-y-auto custom-scrollbar ${
            isMockMode
              ? 'lg:top-44 lg:max-h-[calc(100vh-12.5rem)]'
              : 'lg:top-36 lg:max-h-[calc(100vh-10.5rem)]'
          }`}
        >
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpen className="h-5 w-5 text-emerald-600" />
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
                Bài đọc học thuật
              </span>
              <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
            </div>
          </div>

          <div className="space-y-4 text-[15px] leading-relaxed text-slate-800">
            {item.paragraphs.map((para, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <span className="mb-1 inline-block rounded bg-emerald-100/80 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  Đoạn {idx + 1}
                </span>
                <p className="mt-1">{renderParagraphWithMarkers(para)}</p>
              </div>
            ))}
          </div>
        </article>

        {/* Right: 2 T/F Groups + 6 MCQ */}
        <div className="space-y-5 lg:col-span-6">
          {/* True/False Groups (Questions 8 & 9) */}
          {item.tfGroups.map((group) => {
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
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs scroll-mt-44"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                      Câu {group.number} — True / False
                    </h3>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Dựa vào Đoạn {group.paragraph}
                    </span>
                  </div>
                  {renderScoreChip(group.number)}
                </div>

                <div className="space-y-2.5">
                  {group.statements.map((st) => {
                    const selected = gAnswers[st.id] ?? null;
                    const res = gResults.get(st.id);

                    let rowCls = 'border-slate-200 bg-white';
                    if (isRevealed && res) {
                      rowCls = res.isCorrect
                        ? 'border-emerald-300 bg-emerald-50/70'
                        : 'border-rose-300 bg-rose-50/70';
                    }

                    return (
                      <div key={st.id} className={`rounded-xl border p-3.5 ${rowCls}`}>
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm font-medium text-slate-800">
                            <span className="mr-1.5 font-bold text-emerald-700">{st.id}.</span>
                            {st.text}
                          </p>
                          <div className="flex shrink-0 gap-1.5">
                            {['T', 'F'].map((val) => {
                              const isChosen = selected === val;
                              let btnCls = `border-slate-200 bg-white text-slate-700 ${theme.hoverBtn}`;
                              if (!isRevealed && isChosen) {
                                btnCls = theme.selectedBtn;
                              } else if (isRevealed && res) {
                                if (val === res.correctAnswer && isChosen) {
                                  btnCls = 'border-emerald-600 bg-emerald-600 text-white';
                                } else if (isChosen && !res.isCorrect) {
                                  btnCls = 'border-rose-600 bg-rose-600 text-white';
                                } else if (val === res.correctAnswer && !res.isCorrect) {
                                  btnCls =
                                    'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400';
                                } else {
                                  btnCls = 'border-slate-200 bg-white/70 text-slate-400';
                                }
                              }
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  disabled={isRevealed}
                                  onClick={() => handleTfSelect(group.id, st.id, val)}
                                  className={`min-w-[60px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                                    isRevealed ? 'cursor-default' : 'cursor-pointer'
                                  } ${btnCls}`}
                                >
                                  {val === 'T' ? 'True' : 'False'}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {showHints && !isRevealed && (
                          <HintBox
                            key={`${item.id}-${group.id}-${st.id}`}
                            hint={st.hint}
                            className="mt-2.5"
                          />
                        )}

                        {isRevealed && res && !res.isCorrect && (
                          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-rose-700">
                            <X className="h-3.5 w-3.5" />
                            {res.userAnswer ? 'Sai' : 'Chưa chọn'} — Đáp án đúng:{' '}
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                              {res.correctAnswer === 'T' ? 'TRUE' : 'FALSE'}
                            </span>
                          </div>
                        )}
                        {isRevealed && res?.isCorrect && (
                          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Check className="h-3.5 w-3.5" /> Chính xác
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* 6 Multiple Choice Questions (Questions 10–15) */}
          <div className="space-y-4">
            {item.mcq.map((q) => {
              const selected = mcqAns[q.id] ?? null;
              const res = mcqResultMap.get(q.id);

              let cardCls = 'border-slate-200 bg-white';
              if (isRevealed && res) {
                cardCls = res.isCorrect
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-rose-300 bg-rose-50/40';
              }

              return (
                <div
                  key={q.id}
                  id={anchorPrefix ? `${anchorPrefix}${q.number}` : undefined}
                  className={`rounded-2xl border p-5 shadow-xs scroll-mt-44 ${cardCls}`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                        Câu {q.number}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {MCQ_TYPE_LABELS[q.type] || q.type}
                      </span>
                    </div>
                    {renderScoreChip(q.number)}
                  </div>

                  <p className="mb-3.5 text-sm font-semibold leading-relaxed text-slate-900 sm:text-[15px]">
                    {q.question}
                  </p>

                  <div className="space-y-2">
                    {['A', 'B', 'C', 'D'].map((letter) => {
                      const isChosen = selected === letter;
                      let optCls = `border-slate-200 bg-white text-slate-800 ${theme.hoverBtn}`;
                      let badgeCls = 'bg-slate-100 text-slate-700';

                      if (!isRevealed && isChosen) {
                        optCls = theme.selectedCard;
                        badgeCls = theme.selectedBadge;
                      } else if (isRevealed && res) {
                        if (letter === res.correctAnswer && isChosen) {
                          optCls =
                            'border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500';
                          badgeCls = 'bg-emerald-600 text-white';
                        } else if (isChosen && !res.isCorrect) {
                          optCls =
                            'border-rose-400 bg-rose-50 text-rose-950 ring-1 ring-rose-400';
                          badgeCls = 'bg-rose-600 text-white';
                        } else if (letter === res.correctAnswer && !res.isCorrect) {
                          optCls = 'border-emerald-400 bg-emerald-50/70 text-emerald-950';
                          badgeCls = 'bg-emerald-600 text-white';
                        } else {
                          optCls = 'border-slate-200 bg-white/60 text-slate-500';
                        }
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={isRevealed}
                          onClick={() => handleMcqSelect(q.id, letter)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition ${
                            isRevealed ? 'cursor-default' : 'cursor-pointer'
                          } ${optCls}`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${badgeCls}`}
                          >
                            {letter}
                          </span>
                          <span className="leading-relaxed">{q.options[letter]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {showHints && !isRevealed && (
                    <HintBox key={`${item.id}-${q.id}`} hint={q.hint} className="mt-3" />
                  )}

                  {isRevealed && res && (
                    <div className="mt-3 text-xs font-semibold">
                      {res.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check className="h-3.5 w-3.5" /> Chính xác (Đáp án {res.correctAnswer})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700">
                          <X className="h-3.5 w-3.5" />
                          {res.userAnswer ? `Bạn chọn ${res.userAnswer}` : 'Chưa chọn'} — Đáp án đúng:{' '}
                          <strong className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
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
        <section className="space-y-5 rounded-2xl border border-emerald-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpenCheck className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              Bảng giải thích chi tiết – Part 2 (Tiếng Việt)
            </h3>
          </div>

          {item.tfGroups.map((group) => {
            const gResults = new Map(
              ((gradeResult?.tfResults && gradeResult.tfResults[group.id]) || []).map((r) => [
                r.id,
                r,
              ])
            );
            return (
              <div key={group.id} className="space-y-2.5">
                <h4 className="text-sm font-bold text-emerald-700">
                  Câu {group.number} (Đoạn {group.paragraph})
                </h4>
                <div className="grid gap-2.5 md:grid-cols-2">
                  {group.statements.map((st) => {
                    const res = gResults.get(st.id);
                    return (
                      <div
                        key={st.id}
                        className={`rounded-xl border p-3.5 text-sm ${
                          res?.isCorrect
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-rose-200 bg-rose-50/40'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <span className="font-bold text-slate-900">Ý {st.id}:</span>
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-bold ${
                              st.answer === 'T'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {st.answer === 'T' ? 'TRUE' : 'FALSE'}
                          </span>
                        </div>
                        <p className="leading-relaxed text-slate-700">{st.explanation}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-emerald-700">
              Câu 10–15 (Trắc nghiệm đọc hiểu)
            </h4>
            <div className="space-y-2.5">
              {item.mcq.map((q) => {
                const res = mcqResultMap.get(q.id);
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-3.5 text-sm ${
                      res?.isCorrect
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-rose-200 bg-rose-50/40'
                    }`}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">Câu {q.number}:</span>
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                        Đáp án {q.answer}
                      </span>
                      <span className="text-xs text-slate-500">
                        {MCQ_TYPE_LABELS[q.type] || q.type}
                      </span>
                    </div>
                    <p className="leading-relaxed text-slate-700">{q.explanation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
