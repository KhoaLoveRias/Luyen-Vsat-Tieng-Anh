import {
  Bell,
  Megaphone,
  CalendarClock,
  Home,
  Mail,
  FileWarning,
  Check,
  X,
  BookOpenCheck,
} from 'lucide-react';
import { PART_THEMES } from '../utils/theme';
import { getExplanationVi, getPassageBodyText, getStatementAnswer } from '../utils/examStore';
import { PassageIntro, PassageNotesSection } from './PassageMetaBlocks';
import MathText from './MathText';
import QuestionMedia from './QuestionMedia';

const KIND_STYLES = {
  notice: {
    label: 'Thông báo',
    icon: Bell,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  advertisement: {
    label: 'Quảng cáo',
    icon: Megaphone,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  schedule: {
    label: 'Lịch trình',
    icon: CalendarClock,
    headerBg: 'bg-teal-50/70 border-teal-200 text-teal-900',
    badge: 'bg-white text-teal-700 border border-teal-200 dark:bg-slate-800 dark:text-teal-300 dark:border-teal-800/70',
  },
  rental: {
    label: 'Cho thuê',
    icon: Home,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  email: {
    label: 'Email / Tin nhắn',
    icon: Mail,
    headerBg: 'bg-indigo-50/70 border-indigo-200 text-indigo-900',
    badge: 'bg-white text-indigo-700 border border-indigo-200 dark:bg-slate-800 dark:text-indigo-300 dark:border-indigo-800/70',
  },
  announcement: {
    label: 'Thông báo chung',
    icon: FileWarning,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  poem: {
    label: 'Thơ ca',
    icon: Megaphone,
    headerBg: 'bg-indigo-50/70 border-indigo-200 text-indigo-900',
    badge: 'bg-white text-indigo-700 border border-indigo-200 dark:bg-slate-800 dark:text-indigo-300 dark:border-indigo-800/70',
  },
  prose: {
    label: 'Văn xuôi',
    icon: Mail,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  essay: {
    label: 'Nghị luận',
    icon: FileWarning,
    headerBg: 'bg-amber-50/70 border-amber-200 text-amber-900',
    badge: 'bg-white text-amber-700 border border-amber-200 dark:bg-slate-800 dark:text-amber-300 dark:border-amber-800/70',
  },
  folklore: {
    label: 'Ca dao / Dân gian',
    icon: Home,
    headerBg: 'bg-teal-50/70 border-teal-200 text-teal-900',
    badge: 'bg-white text-teal-700 border border-teal-200 dark:bg-slate-800 dark:text-teal-300 dark:border-teal-800/70',
  },
  informational: {
    label: 'Văn bản thông tin',
    icon: Bell,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  question: {
    label: 'Câu hỏi Đúng/Sai',
    icon: Bell,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  problem: {
    label: 'Bài toán / Dữ kiện',
    icon: FileWarning,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
  statement: {
    label: 'Nhận định Đúng/Sai',
    icon: Bell,
    headerBg: 'bg-blue-50/70 border-blue-200 text-blue-900',
    badge: 'bg-white text-blue-700 border border-blue-200 dark:bg-slate-800 dark:text-blue-300 dark:border-blue-800/70',
  },
};

export default function Part1View({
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
  subjectConfig = null,
}) {
  const theme = PART_THEMES.part1;
  const tfLabels = subjectConfig?.tfLabels || {
    T: 'True',
    F: 'False',
    TUpper: 'TRUE',
    FUpper: 'FALSE',
  };
  const instructionText =
    item?.instruction ||
    subjectConfig?.partMeta?.part1?.instruction ||
    'Read the notice/message/advertisement and decide if the statements (1–4) are TRUE or FALSE.';
  const passageBody = getPassageBodyText(item);
  const kindMeta = KIND_STYLES[item.kind] || KIND_STYLES.notice;
  const KindIcon = kindMeta.icon;
  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));

  const handleSelect = (stId, val) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      [stId]: val,
    });
  };

  const stickyPassageCls =
    'lg:sticky lg:top-20 self-start lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-1 custom-scrollbar';

  const innerContent = (
    <div className={`space-y-4 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      {/* Split-Screen 2 Columns on PC/Laptop (1 Column on Mobile/iPhone) */}
      <div
        className={`grid grid-cols-1 gap-4 items-start lg:grid-cols-12 lg:items-start lg:gap-6 ${
          examLargeDesktop ? 'lg:gap-7' : ''
        }`}
      >
        {/* Left Column: Question Badge + Instruction + Passage Card (Sticky on Desktop) */}
        <div className={`space-y-3 lg:col-span-6 ${stickyPassageCls}`}>
          {questionNumber !== null && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 dark:border-blue-800/60 dark:bg-blue-950/35 ${
                examLargeDesktop ? 'lg:rounded-2xl lg:px-5 lg:py-3' : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-lg bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white ${
                    examLargeDesktop ? 'lg:px-3.5 lg:py-1 lg:text-sm' : ''
                  }`}
                >
                  Câu {questionNumber}
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${kindMeta.badge}`}
                >
                  <KindIcon className="h-3 w-3" />
                  {kindMeta.label}
                </span>
              </div>
              {scoreBadge}
            </div>
          )}

          <p
            className={`rounded-xl border border-blue-200/80 bg-blue-50/50 px-3 py-2 text-xs font-medium leading-relaxed text-slate-700 dark:border-blue-800/50 dark:bg-blue-950/25 dark:text-slate-300 ${
              examLargeDesktop ? 'lg:px-4 lg:py-2.5 lg:text-[13px]' : ''
            }`}
          >
            <MathText text={instructionText} />
          </p>

          <div
            className={`passage-paper overflow-clip rounded-2xl p-3.5 sm:p-4 ${
              examLargeDesktop ? 'lg:rounded-2xl lg:p-6' : ''
            }`}
          >
            {(embedded && questionNumber === null) && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  Câu 1
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${kindMeta.badge}`}
                >
                  <KindIcon className="h-3 w-3" />
                  {kindMeta.label}
                </span>
              </div>
            )}

            {item.title && (
              <h2
                className={`mb-3 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-[17px] ${
                  examLargeDesktop ? 'lg:text-lg xl:text-xl' : ''
                }`}
              >
                <MathText text={item.title} />
              </h2>
            )}

            <PassageIntro intro={item.intro} />

            <div
              className={`font-reading whitespace-pre-line text-[14.5px] font-medium leading-[1.8] text-slate-800 dark:text-slate-200 ${
                examLargeDesktop
                  ? 'lg:text-base xl:text-[17px] lg:leading-[1.85]'
                  : 'lg:text-[15px]'
              }`}
            >
              <MathText text={passageBody} />
            </div>

            <QuestionMedia item={item} />

            <PassageNotesSection notes={item.notes} />
          </div>
        </div>

        {/* Right Column: 4 Statements T / F */}
        <div className={`space-y-2.5 pb-4 lg:col-span-6 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
          {item.statements.map((st) => {
            const selected = answers?.[st.id] ?? null;
            const res = resultMap.get(st.id);

            let rowStyle = 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/70';
            let feedbackAnim = '';
            if (isRevealed && res) {
              rowStyle = res.isCorrect
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/30'
                : 'border-rose-300 bg-rose-50/70 dark:border-rose-700/70 dark:bg-rose-950/30';
              feedbackAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
            }

            return (
              <div
                key={st.id}
                className={`rounded-2xl border p-3 transition-colors sm:p-3.5 ${
                  examLargeDesktop ? 'lg:p-5' : ''
                } ${rowStyle} ${feedbackAnim}`}
              >
                <div
                  className={`flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between ${
                    examLargeDesktop
                      ? 'lg:flex-col lg:items-stretch lg:gap-3.5 2xl:flex-row 2xl:items-center 2xl:justify-between'
                      : ''
                  }`}
                >
                  <div
                    className={`min-w-0 flex-1 break-words text-[13.5px] font-semibold leading-snug text-slate-800 dark:text-slate-100 sm:text-sm ${
                      examLargeDesktop ? 'lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                    }`}
                  >
                    <span
                      className={`mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        examLargeDesktop ? 'lg:mr-2 lg:h-7 lg:w-7 lg:text-xs' : ''
                      } ${theme.numberBadge}`}
                    >
                      {st.id}
                    </span>
                    <span className="whitespace-pre-line">
                      <MathText text={st.text} />
                    </span>
                  </div>

                  <div
                    className={`flex shrink-0 items-center gap-2 self-end sm:self-center ${
                      examLargeDesktop ? 'lg:gap-3 lg:self-end 2xl:self-center' : ''
                    }`}
                  >
                    {['T', 'F'].map((val) => {
                      const isChosen = selected === val;
                      const label = val === 'T' ? tfLabels.T : tfLabels.F;

                      let btnCls =
                        'border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-blue-300 hover:bg-blue-50/60 active:scale-[0.97] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-600';
                      if (!isRevealed && isChosen) {
                        btnCls =
                          'border border-blue-600 bg-blue-600 text-white shadow-xs active:scale-[0.97]';
                      } else if (isRevealed && res) {
                        if (val === res.correctAnswer && isChosen) {
                          btnCls = 'border border-emerald-600 bg-emerald-600 text-white';
                        } else if (isChosen && !res.isCorrect) {
                          btnCls = 'border border-rose-600 bg-rose-600 text-white';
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
                          onClick={() => handleSelect(st.id, val)}
                          className={`inline-flex h-9 min-w-[64px] items-center justify-center rounded-xl px-3 text-xs font-semibold transition-all ${
                            examLargeDesktop
                              ? 'lg:h-auto lg:min-w-[88px] lg:px-5 lg:py-2.5 lg:text-base'
                              : ''
                          } ${isRevealed ? 'cursor-default' : 'cursor-pointer'} ${btnCls}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isRevealed && res && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <Check className="h-4 w-4" /> Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <X className="h-4 w-4" />
                        {res.userAnswer ? 'Chưa đúng' : 'Chưa chọn'} — Đáp án:{' '}
                        <strong className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {res.correctAnswer === 'T' ? tfLabels.TUpper : tfLabels.FUpper}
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

      {/* Vietnamese Explanation Section */}
      {isRevealed && (
        <section
          className={`rounded-2xl border border-blue-200 bg-blue-50/50 p-3.5 dark:border-blue-800/60 dark:bg-slate-900/80 ${
            examLargeDesktop ? 'lg:p-5' : ''
          }`}
        >
          <div className="mb-2.5 flex items-center gap-1.5 border-b border-blue-200/70 pb-2 dark:border-slate-700">
            <BookOpenCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3
              className={`text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm ${
                examLargeDesktop ? 'lg:text-base' : ''
              }`}
            >
              Giải thích chi tiết{questionNumber ? ` – Câu ${questionNumber}` : ''} (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2">
            {item.statements.map((st) => {
              const res = resultMap.get(st.id);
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
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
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
        </section>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div id={anchorId || undefined} className="scroll-mt-28 md:scroll-mt-36">
        {innerContent}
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
      {innerContent}
    </div>
  );
}
