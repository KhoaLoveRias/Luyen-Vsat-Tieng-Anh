import { AlertTriangle, BookOpenCheck, Check, GitCompareArrows, X } from 'lucide-react';
import { PART_THEMES } from '../utils/theme';
import { getExplanationVi } from '../utils/examStore';
import { PassageIntro, PassageNotesSection } from './PassageMetaBlocks';
import MathText from './MathText';
import QuestionMedia, { hasQuestionMedia } from './QuestionMedia';

const CATEGORY_META = {
  social: {
    label: 'Giao tiếp xã hội',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  'cause-effect': {
    label: 'Nguyên nhân – Kết quả',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  'inversion-conditional': {
    label: 'Đảo ngữ & Điều kiện',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  'relative-clause': {
    label: 'Mệnh đề quan hệ',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  cleft: {
    label: 'Câu chẻ & Nhấn mạnh',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  'author-work': {
    label: 'Tác giả – Tác phẩm',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  rhetoric: {
    label: 'Biện pháp tu từ',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  style: {
    label: 'Phong cách ngôn ngữ',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  genre: {
    label: 'Thể loại văn học',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  discourse: {
    label: 'Phương thức biểu đạt',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  'reading-match': {
    label: 'Đọc hiểu – Ghép nối',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
};

const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function Part3View({
  item,
  answers,
  isRevealed,
  gradeResult,
  onChange,
  questionNumber = null,
  anchorId = null,
  scoreBadge = null,
  embedded = false,
  examLargeDesktop = false,
}) {
  const theme = PART_THEMES.part3;
  const cat = CATEGORY_META[item.category] || {
    label: item.category,
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  };

  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));

  const chosenCounts = {};
  for (const p of item.prompts) {
    const val = answers?.[p.id];
    if (val) {
      chosenCounts[val] = (chosenCounts[val] || 0) + 1;
    }
  }

  const usedAnswersSet = new Set(item.prompts.map((p) => p.correctAnswer ?? p.answer));

  const handleToggleOption = (promptId, letter) => {
    if (isRevealed) return;
    const current = answers?.[promptId] || '';
    onChange({
      ...answers,
      [promptId]: current === letter ? '' : letter,
    });
  };

  const stickyPassageCls =
    'lg:sticky lg:top-20 self-start lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1 scroll-smooth custom-scrollbar';

  const passageBody = String(item?.content ?? item?.passage ?? '').trim();
  const hasPassage = Boolean(passageBody);
  const itemHasMedia = hasQuestionMedia(item);

  const headerStrip = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 dark:border-slate-700">
      <div className="flex flex-wrap items-center gap-1.5">
        {(questionNumber !== null || embedded) && (
          <span
            className={`rounded-lg bg-amber-600 px-2.5 py-0.5 text-xs font-bold text-white ${
              examLargeDesktop ? 'lg:px-3.5 lg:py-1 lg:text-sm' : ''
            }`}
          >
            Câu {questionNumber ?? 1}
          </span>
        )}
        <GitCompareArrows className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <h2
          className={`text-sm font-bold text-slate-900 dark:text-slate-100 ${
            examLargeDesktop ? 'lg:text-base xl:text-[17px]' : ''
          }`}
        >
          Nối cột 4×6
        </h2>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.badge}`}
        >
          {cat.label}
        </span>
      </div>
      {scoreBadge}
    </div>
  );

  const instructionBox = (
    <p
      className={`whitespace-pre-line rounded-xl border border-amber-200/80 bg-amber-50/55 px-3 py-2 text-xs font-medium leading-relaxed text-slate-700 dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-slate-300 sm:text-[13px] ${
        examLargeDesktop ? 'lg:px-4 lg:py-3 lg:text-sm' : ''
      }`}
    >
      <MathText text={item.instruction} />
    </p>
  );

  const optionsPoolBlock = (
    <div>
      <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Lựa chọn A–F (dư 2 câu nhiễu)
      </h3>
      <div
        className={`grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 ${
          examLargeDesktop ? 'lg:gap-3' : ''
        }`}
      >
        {OPTION_KEYS.map((key) => {
          const isSelectedSomewhere = Boolean(chosenCounts[key]);
          const isDistractor = isRevealed && !usedAnswersSet.has(key);

          return (
            <div
              key={key}
              className={`font-reading flex items-start gap-2 rounded-xl border p-2.5 text-xs font-medium transition-all duration-200 sm:text-[13px] ${
                examLargeDesktop
                  ? 'lg:gap-3 lg:rounded-xl lg:p-4 lg:text-base xl:text-[17px] lg:leading-relaxed'
                  : ''
              } ${
                isDistractor
                  ? 'border-amber-300 bg-amber-50/80 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                  : isSelectedSomewhere && !isRevealed
                    ? 'border-blue-500 bg-blue-50/70 text-blue-900 ring-1 ring-blue-300 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-100'
                    : 'border-slate-200/80 bg-white/85 text-slate-800 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-sans text-[11px] font-bold ${
                  examLargeDesktop ? 'lg:h-7 lg:w-7 lg:rounded-lg lg:text-sm' : ''
                } ${
                  isDistractor
                    ? 'bg-amber-500 text-white'
                    : isSelectedSomewhere && !isRevealed
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {key}
              </span>
              <div className="min-w-0 flex-1 whitespace-pre-line break-words leading-relaxed">
                <span>
                  <MathText text={item.options[key]} />
                </span>
                {isDistractor && (
                  <span className="ml-1.5 inline-block rounded-md bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    Nhiễu
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const promptsBlock = (
    <>
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        Vế mở đầu 1–4 (bấm chọn chữ cái A–F)
      </h3>

      {item.prompts.map((p) => {
        const selected = answers?.[p.id] || '';
        const isDuplicate = !isRevealed && selected && chosenCounts[selected] > 1;
        const res = resultMap.get(p.id);

        let rowCls = 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900';
        let rowAnim = '';
        if (isRevealed && res) {
          rowCls = res.isCorrect
            ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/30'
            : 'border-rose-300 bg-rose-50/70 dark:border-rose-700/70 dark:bg-rose-950/30';
          rowAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
        }

        return (
          <div
            key={p.id}
            className={`rounded-2xl border p-3 transition-colors ${
              examLargeDesktop ? 'lg:p-4 xl:p-5' : ''
            } ${rowCls} ${rowAnim}`}
          >
            <div
              className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
                examLargeDesktop ? 'lg:flex-col lg:items-stretch lg:gap-3.5' : ''
              }`}
            >
              <p
                className={`min-w-0 flex-1 whitespace-pre-line break-words text-[13.5px] font-semibold leading-snug text-slate-800 dark:text-slate-100 sm:text-sm ${
                  examLargeDesktop ? 'lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                }`}
              >
                <span
                  className={`mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                    examLargeDesktop ? 'lg:mr-2 lg:h-7 lg:w-7 lg:text-xs' : ''
                  } ${theme.numberBadge}`}
                >
                  {p.id}
                </span>
                <MathText text={p.text} />
              </p>

              <div
                role="group"
                aria-label={`Chọn đáp án A–F cho ý ${p.id}`}
                className={`flex shrink-0 flex-wrap items-center gap-1.5 self-end sm:self-center ${
                  examLargeDesktop ? 'lg:gap-2 xl:gap-2.5 lg:self-end' : ''
                }`}
              >
                {OPTION_KEYS.map((letter) => {
                  const isChosen = selected === letter;
                  let btnCls =
                    'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-blue-300 hover:bg-blue-50/60 active:scale-[0.96] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-600';

                  if (!isRevealed && isChosen) {
                    btnCls =
                      'border border-blue-600 bg-blue-600 text-white shadow-xs active:scale-[0.96]';
                  } else if (isRevealed && res) {
                    if (letter === res.correctAnswer && isChosen) {
                      btnCls = 'border border-emerald-600 bg-emerald-600 text-white';
                    } else if (isChosen && !res.isCorrect) {
                      btnCls = 'border border-rose-600 bg-rose-600 text-white';
                    } else if (letter === res.correctAnswer && !res.isCorrect) {
                      btnCls =
                        'border border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300';
                    } else {
                      btnCls = 'border border-slate-200 bg-slate-50/70 text-slate-400 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={letter}
                      type="button"
                      data-sound="tick"
                      disabled={isRevealed}
                      onClick={() => handleToggleOption(p.id, letter)}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                        !isRevealed && isChosen ? 'animate-match-pop' : ''
                      } ${
                        examLargeDesktop
                          ? 'lg:h-10 lg:w-10 xl:h-11 xl:w-11 lg:rounded-xl lg:text-base'
                          : ''
                      } ${isRevealed ? 'cursor-default' : 'cursor-pointer'} ${btnCls}`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </div>

            {selected && !isRevealed && (
              <p className="mt-2 rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-medium text-blue-900 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-200">
                <strong className="font-bold text-blue-600 dark:text-blue-400">{selected}.</strong>{' '}
                <MathText text={item.options[selected]} />
              </p>
            )}

            {isDuplicate && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Đang chọn trùng {selected} cho nhiều vế.
              </p>
            )}

            {isRevealed && res && (
              <div className="mt-2 text-xs font-semibold">
                {res.isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Check className="h-4 w-4" /> Chính xác ({res.correctAnswer})
                  </span>
                ) : (
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                      <X className="h-4 w-4" />
                      {res.userAnswer ? `Bạn chọn ${res.userAnswer}` : 'Chưa chọn'} — Đáp án đúng:{' '}
                      <strong className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {res.correctAnswer}
                      </strong>
                    </span>
                    <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 font-medium text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <strong className="font-bold">{res.correctAnswer}.</strong>{' '}
                      <MathText text={item.options[res.correctAnswer]} />
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </>
  );

  const content = (
    <div className={`space-y-4 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      {/* Split-Screen 2 Columns on PC/Laptop (1 Column on Mobile/iPhone) */}
      <div
        className={`grid grid-cols-1 gap-4 items-start lg:grid-cols-12 lg:items-start lg:gap-6 ${
          examLargeDesktop ? 'lg:gap-7' : ''
        }`}
      >
        {hasPassage ? (
          <>
            {/* Left Column (with Passage): Sticky Passage + Notes + Source */}
            <div className={`space-y-3 lg:col-span-5 ${stickyPassageCls}`}>
              <div className="passage-paper rounded-2xl p-3.5 sm:p-4">
                {headerStrip}

                {item.passageTitle && (
                  <h3 className="mt-3 mb-3 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-[17px]">
                    <MathText text={item.passageTitle} />
                  </h3>
                )}

                <PassageIntro intro={item.intro} className={item.passageTitle ? '' : 'mt-3'} />

                <div
                  className={`font-reading whitespace-pre-line rounded-xl border border-slate-200/80 bg-white/90 p-3 text-[14px] font-medium leading-[1.8] text-slate-800 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 sm:text-[14.5px] lg:p-4 lg:text-[15.5px] ${
                    !item.passageTitle && !item.intro ? 'mt-3' : ''
                  }`}
                >
                  <MathText text={passageBody} />
                </div>

                {itemHasMedia && <QuestionMedia item={item} />}

                <PassageNotesSection notes={item.notes} />
              </div>
            </div>

            {/* Right Column (with Passage): Instruction + A–F Pool + 1–4 Prompts */}
            <div className={`space-y-3 pb-12 lg:col-span-7 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
              {instructionBox}
              <div className="passage-paper rounded-2xl p-3.5 sm:p-4">
                {optionsPoolBlock}
              </div>
              <div className={`space-y-2.5 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
                {promptsBlock}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Left Column (Compact, no passage): Header Strip + Instruction + Options A–F */}
            <div className={`space-y-3 lg:col-span-6 ${stickyPassageCls}`}>
              <div className="passage-paper space-y-3 rounded-2xl p-3.5 sm:p-4">
                {headerStrip}
                <PassageIntro intro={item.intro} />
                {instructionBox}
                {itemHasMedia && <QuestionMedia item={item} />}
                {optionsPoolBlock}
                <PassageNotesSection notes={item.notes} />
              </div>
            </div>

            {/* Right Column (Compact): Prompts 1–4 */}
            <div className={`space-y-2.5 pb-10 lg:col-span-6 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
              {promptsBlock}
            </div>
          </>
        )}
      </div>

      {/* Vietnamese Explanations */}
      {isRevealed && (
        <section className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/45 p-3.5 dark:border-amber-800/60 dark:bg-slate-900/80">
          <div className="flex items-center gap-1.5 border-b border-amber-200/70 pb-2 dark:border-slate-700">
            <BookOpenCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
              Giải thích chi tiết{questionNumber ? ` – Câu ${questionNumber}` : ''} (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2">
            {item.prompts.map((p) => {
              const res = resultMap.get(p.id);
              const stdAns = p.correctAnswer ?? p.answer;
              const expVi = getExplanationVi(p);
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-2.5 text-xs sm:text-[13px] ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                      : 'border-rose-200 bg-rose-50/80 dark:border-rose-800/60 dark:bg-rose-950/30'
                  }`}
                >
                  <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-slate-900 dark:text-slate-100">Cặp {p.id}:</span>
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                      {p.id} → {stdAns}
                    </span>
                    <span className="font-medium italic text-slate-600 dark:text-slate-300">
                      <MathText text={p.text} />
                    </span>
                  </div>
                  <p className="whitespace-pre-line font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                    <MathText text={expVi} />
                  </p>
                </div>
              );
            })}
          </div>

          {item.distractors && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 sm:text-[13px]">
            <p className="mb-0.5 font-bold">2 phương án nhiễu (dư):</p>
            <p className="font-medium leading-relaxed">
              <MathText text={item.distractors} />
            </p>
          </div>
          )}
        </section>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div id={anchorId || undefined} className="scroll-mt-28 md:scroll-mt-36">
        {content}
      </div>
    );
  }

  return (
    <div
      id={anchorId || undefined}
      className={`overflow-visible rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs scroll-mt-28 md:scroll-mt-36 dark:border-slate-800 dark:bg-slate-900 sm:p-4 ${
        examLargeDesktop ? 'lg:p-6 xl:p-7' : ''
      }`}
    >
      {content}
    </div>
  );
}
