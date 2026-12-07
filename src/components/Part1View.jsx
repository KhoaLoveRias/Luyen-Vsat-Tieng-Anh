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
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  advertisement: {
    label: 'Quảng cáo',
    icon: Megaphone,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  schedule: {
    label: 'Lịch trình',
    icon: CalendarClock,
    headerBg: 'bg-[#E8FAF8] border-[#99F6E4] text-[#005B52]',
    badge: 'bg-white text-[#00897B] border border-[#64DFD3]',
  },
  rental: {
    label: 'Cho thuê',
    icon: Home,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  email: {
    label: 'Email / Tin nhắn',
    icon: Mail,
    headerBg: 'bg-[#F0DEFF]/60 border-[#CE82FF] text-[#4C1D95]',
    badge: 'bg-white text-[#7D43C7] border border-[#CE82FF]',
  },
  announcement: {
    label: 'Thông báo chung',
    icon: FileWarning,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  poem: {
    label: 'Thơ ca',
    icon: Megaphone,
    headerBg: 'bg-[#F0DEFF]/60 border-[#CE82FF] text-[#4C1D95]',
    badge: 'bg-white text-[#7D43C7] border border-[#CE82FF]',
  },
  prose: {
    label: 'Văn xuôi',
    icon: Mail,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  essay: {
    label: 'Nghị luận',
    icon: FileWarning,
    headerBg: 'bg-[#FFF0CC]/70 border-[#FFC800] text-[#7A4400]',
    badge: 'bg-white text-[#B86800] border border-[#FFC800]',
  },
  folklore: {
    label: 'Ca dao / Dân gian',
    icon: Home,
    headerBg: 'bg-[#E8FAF8] border-[#99F6E4] text-[#005B52]',
    badge: 'bg-white text-[#00897B] border border-[#64DFD3]',
  },
  informational: {
    label: 'Văn bản thông tin',
    icon: Bell,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  question: {
    label: 'Câu hỏi Đúng/Sai',
    icon: Bell,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  problem: {
    label: 'Bài toán / Dữ kiện',
    icon: FileWarning,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
  },
  statement: {
    label: 'Nhận định Đúng/Sai',
    icon: Bell,
    headerBg: 'bg-[#EAF7FF] border-[#BAE6FD] text-[#0F4C75]',
    badge: 'bg-white text-[#1899D6] border border-[#84D8FF]',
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
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF]/70 px-3 py-2 ${
                examLargeDesktop ? 'lg:rounded-2xl lg:px-5 lg:py-3' : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-lg border-b-2 border-[#1899D6] bg-[#1CB0F6] px-2.5 py-0.5 text-xs font-extrabold text-white ${
                    examLargeDesktop ? 'lg:px-3.5 lg:py-1 lg:text-sm' : ''
                  }`}
                >
                  Câu {questionNumber}
                </span>
                <span
                  className={`badge-3d inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${kindMeta.badge}`}
                >
                  <KindIcon className="h-3 w-3" />
                  {kindMeta.label}
                </span>
              </div>
              {scoreBadge}
            </div>
          )}

          <p
            className={`rounded-xl border border-[#BAE6FD] bg-[#F2FAFF] px-3 py-2 text-xs font-bold leading-relaxed text-[#0F4C75] ${
              examLargeDesktop ? 'lg:px-4 lg:py-2.5 lg:text-[13px]' : ''
            }`}
          >
            <MathText text={instructionText} />
          </p>

          <div
            className={`passage-paper overflow-clip rounded-2xl p-3.5 sm:p-4 ${
              examLargeDesktop ? 'lg:rounded-3xl lg:p-6' : ''
            }`}
          >
            {(embedded && questionNumber === null) && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg border-b-2 border-[#1899D6] bg-[#1CB0F6] px-2 py-0.5 text-[11px] font-extrabold text-white">
                  Câu 1
                </span>
                <span
                  className={`badge-3d inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${kindMeta.badge}`}
                >
                  <KindIcon className="h-3 w-3" />
                  {kindMeta.label}
                </span>
              </div>
            )}

            {item.title && (
              <h2
                className={`mb-3 text-base font-black tracking-tight text-[#2D2A26] sm:text-[17px] ${
                  examLargeDesktop ? 'lg:text-lg xl:text-xl' : ''
                }`}
              >
                <MathText text={item.title} />
              </h2>
            )}

            <PassageIntro intro={item.intro} />

            <div
              className={`font-reading whitespace-pre-line text-[14.5px] font-medium leading-[1.8] text-[#2D2A26] ${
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

            let rowStyle = 'border-[#E2E8F0] bg-white';
            let feedbackAnim = '';
            if (isRevealed && res) {
              rowStyle = res.isCorrect
                ? 'border-[#89E219] bg-[#F1FBE8]'
                : 'border-[#FF9E9E] bg-[#FFF5F5]';
              feedbackAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
            }

            return (
              <div
                key={st.id}
                className={`rounded-2xl border-2 border-b-4 p-3 transition-colors sm:p-3.5 ${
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
                    className={`min-w-0 flex-1 break-words text-[13.5px] font-bold leading-snug text-[#3C3C3C] sm:text-sm ${
                      examLargeDesktop ? 'lg:text-base xl:text-[17px] lg:leading-relaxed' : ''
                    }`}
                  >
                    <span
                      className={`mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold ${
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
                        'border-2 border-b-4 border-[#E2E8F0] bg-white text-[#555555] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:-translate-y-0.5 hover:border-[#84D8FF] hover:bg-[#EAF7FF] active:translate-y-0.5 active:border-b-2';
                      if (!isRevealed && isChosen) {
                        btnCls =
                          'border-2 border-b-4 border-[#1899D6] bg-[#1CB0F6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2';
                      } else if (isRevealed && res) {
                        if (val === res.correctAnswer && isChosen) {
                          btnCls = 'border-2 border-b-4 border-[#46A302] bg-[#58CC02] text-white';
                        } else if (isChosen && !res.isCorrect) {
                          btnCls = 'border-2 border-b-4 border-[#EA2B2B] bg-[#FF4B4B] text-white';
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
                          onClick={() => handleSelect(st.id, val)}
                          className={`inline-flex h-8 min-w-[60px] items-center justify-center rounded-xl px-2.5 text-xs font-extrabold transition active:duration-75 ${
                            examLargeDesktop
                              ? 'lg:h-auto lg:min-w-[88px] lg:rounded-2xl lg:px-5 lg:py-3 lg:text-base'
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
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-[#46A302]">
                        <Check className="h-4 w-4" /> Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#EA2B2B]">
                        <X className="h-4 w-4" />
                        {res.userAnswer ? 'Chưa đúng' : 'Chưa chọn'} — Đáp án:{' '}
                        <strong className="rounded-lg border border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-[#46A302]">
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
          className={`rounded-2xl border-2 border-[#84D8FF] bg-[#F2FAFF] p-3.5 ${
            examLargeDesktop ? 'lg:rounded-3xl lg:p-5' : ''
          }`}
        >
          <div className="mb-2.5 flex items-center gap-1.5 border-b-2 border-[#DDF4FF] pb-2">
            <BookOpenCheck className="h-4 w-4 text-[#1899D6]" />
            <h3
              className={`text-xs font-black text-[#0F4C75] sm:text-sm ${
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
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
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
      className={`overflow-visible rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 scroll-mt-28 md:scroll-mt-36 sm:p-4 ${
        examLargeDesktop ? 'lg:rounded-3xl lg:border-b-4 lg:p-6 xl:p-7' : ''
      }`}
    >
      {innerContent}
    </div>
  );
}
