import { useRef } from 'react';
import { BookOpenCheck, Check, PenLine, X } from 'lucide-react';
import LiteratureEssayView from './LiteratureEssayView';
import PassageNotes from './PassageNotes';
import { PassageIntro, PassageNotesSection, PassageSource } from './PassageMetaBlocks';
import { getExplanationVi } from '../utils/examStore';

function ShortAnswerPart4View({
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
  const blanks = Array.isArray(item?.blanks) ? item.blanks : [];
  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));
  const part4Placeholder = subjectConfig?.partMeta?.part4?.placeholder || 'Nhập đáp án...';

  const handleInputChange = (blankId, value) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      [blankId]: value,
    });
  };

  const inner = (
    <div className={`space-y-4 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      <div className="space-y-3">
        {blanks.map((b, idx) => {
          const displayNum = anchorPrefix ? (b.number ?? startNumber + idx) : idx + 1;
          const val = answers?.[b.id] ?? '';
          const res = resultMap.get(b.id);
          const stdAns = b.correctAnswer ?? b.answer ?? '';
          const pts =
            questionScores && questionScores[displayNum] !== undefined
              ? questionScores[displayNum]
              : null;

          let cardCls = 'border-[#E2E8F0] bg-white';
          let inputCls =
            'border-[#CE82FF] bg-white text-[#3C3C3C] focus:border-[#1CB0F6] focus:ring-2 focus:ring-[#DDF4FF]';
          if (isRevealed && res) {
            cardCls = res.isCorrect
              ? 'border-[#89E219] bg-[#F1FBE8]'
              : 'border-[#FF9E9E] bg-[#FFF5F5]';
            inputCls = res.isCorrect
              ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2B6600]'
              : 'border-[#FF4B4B] bg-[#FFDFE0] text-[#9E1C1C]';
          }

          return (
            <div
              key={b.id}
              id={anchorPrefix ? `${anchorPrefix}${displayNum}` : undefined}
              className={`rounded-2xl border-2 border-b-4 p-3.5 transition-colors scroll-mt-28 md:scroll-mt-36 ${
                examLargeDesktop ? 'lg:p-5' : ''
              } ${cardCls}`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#CE82FF] bg-[#F0DEFF] text-xs font-black text-[#7D43C7]">
                    {displayNum}
                  </span>
                  <span className="text-xs font-black text-[#7D43C7] sm:text-sm">
                    Câu {displayNum} — Trả lời ngắn
                  </span>
                </div>
                {isRevealed && pts !== null && (
                  <span
                    className={`rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold ${
                      pts > 0
                        ? 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]'
                        : 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
                    }`}
                  >
                    +{pts}/6đ
                  </span>
                )}
              </div>

              {b.prompt && (
                <p
                  className={`mb-3 whitespace-pre-line text-[13.5px] font-bold leading-relaxed text-[#3C3C3C] sm:text-sm ${
                    examLargeDesktop ? 'lg:text-base' : ''
                  }`}
                >
                  {b.prompt}
                </p>
              )}

              {b.notes && <PassageNotes notes={b.notes} className="mb-3" />}

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={isRevealed}
                  aria-label={`Đáp án câu ${displayNum}`}
                  placeholder={part4Placeholder}
                  value={val}
                  onChange={(e) => handleInputChange(b.id, e.target.value)}
                  className={`h-10 w-full max-w-xs rounded-xl border-2 px-3.5 text-sm font-extrabold transition focus:outline-none ${inputCls}`}
                />

                {isRevealed && res && (
                  <div className="text-xs font-extrabold">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-[#46A302]">
                        <Check className="h-4 w-4" /> Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#EA2B2B]">
                        <X className="h-4 w-4" />
                        {res.userAnswer ? `Bạn nhập “${res.userAnswer}”` : 'Chưa nhập'} — Đáp án đúng:{' '}
                        <strong className="rounded-lg border border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-[#46A302]">
                          {stdAns}
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isRevealed && (
        <section className="rounded-2xl border-2 border-[#CE82FF] bg-[#F9F4FF] p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 border-b-2 border-[#F0DEFF] pb-2">
            <BookOpenCheck className="h-4 w-4 text-[#7D43C7]" />
            <h3 className="text-xs font-black text-[#4C1D95] sm:text-sm">
              Đáp án chuẩn &amp; Giải thích chi tiết (Tiếng Việt)
            </h3>
          </div>
          <div className="space-y-2">
            {blanks.map((b, idx) => {
              const displayNum = anchorPrefix ? (b.number ?? startNumber + idx) : idx + 1;
              const res = resultMap.get(b.id);
              const stdAns = b.correctAnswer ?? b.answer ?? '';
              const expVi = getExplanationVi(b);
              return (
                <div
                  key={b.id}
                  className={`rounded-xl border-2 p-2.5 text-xs sm:text-[13px] ${
                    res?.isCorrect
                      ? 'border-[#89E219] bg-[#F1FBE8]'
                      : 'border-[#FF9E9E] bg-[#FFF5F5]'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="font-extrabold text-[#3C3C3C]">Câu {displayNum}:</span>
                    <span className="rounded-lg bg-[#D7FFB8] px-2 py-0.5 text-[11px] font-extrabold text-[#46A302]">
                      {stdAns}
                    </span>
                  </div>
                  <p className="whitespace-pre-line font-semibold leading-relaxed text-[#4B4B4B]">
                    {expVi}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );

  if (embedded) return inner;

  return (
    <div
      className={`overflow-visible rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4 ${
        examLargeDesktop ? 'lg:rounded-3xl lg:border-b-4 lg:p-6 xl:p-7' : ''
      }`}
    >
      {inner}
    </div>
  );
}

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
          <div className="passage-paper rounded-2xl p-3.5 sm:p-4 lg:rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E7E2D5] pb-2.5">
              <div className="flex items-center gap-2">
                <PenLine className="h-4 w-4 shrink-0 text-[#A55EEA]" />
                <div>
                  <h2
                    className={`text-base font-black text-[#2D2A26] sm:text-[17px] ${
                      examLargeDesktop ? 'lg:text-lg xl:text-xl' : ''
                    }`}
                  >
                    {item.title}
                  </h2>
                  <p className={`text-xs font-semibold text-[#78716C] ${examLargeDesktop ? 'lg:text-sm' : ''}`}>
                    {item.instruction ? (
                      item.instruction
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
              <span className="badge-3d rounded-full border-2 border-[#CE82FF] bg-[#F0DEFF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#7D43C7]">
                {part4Badge}
              </span>
            </div>

            <PassageIntro intro={item.intro} className="mt-3" />

            <div
              className={`font-reading whitespace-pre-line pt-3 text-[14.5px] font-medium leading-[2.45] text-[#2D2A26] sm:text-[15px] ${
                examLargeDesktop
                  ? 'lg:pt-4 lg:text-base xl:text-[17px] lg:leading-[2.55]'
                  : ''
              }`}
            >
              {tokens.map((token, idx) => {
                const match = token.match(/^\{\{(\d+)\}\}$/);
                if (!match) {
                  return <span key={idx}>{token}</span>;
                }

                const blankId = Number(match[1]);
                const displayNum = startNumber + blankId - 1;
                const blank = blankMap.get(blankId);
                const stdBlankAns = blank?.correctAnswer ?? blank?.answer ?? '';
                const val = answers?.[blankId] ?? '';
                const trimmed = val.trim();
                const hasSpace = /\s/.test(trimmed);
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

                let chipCls = 'border-[#CE82FF] bg-white text-[#7D43C7] hover:border-[#A55EEA]';
                if (isRevealed && res) {
                  chipCls = res.isCorrect
                    ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2B6600]'
                    : 'border-[#FF4B4B] bg-[#FFDFE0] text-[#9E1C1C]';
                } else if (hasSpace) {
                  chipCls = 'border-[#FF9600] bg-[#FFF0CC] text-[#7A4400]';
                } else if (trimmed) {
                  chipCls = 'border-[#1CB0F6] bg-[#EAF7FF] text-[#0F4C75]';
                }

                return (
                  <span
                    key={idx}
                    id={anchorPrefix ? `${anchorPrefix}${displayNum}` : undefined}
                    className="mx-0.5 inline-flex flex-wrap items-center gap-1 align-baseline scroll-mt-28 md:scroll-mt-36"
                  >
                    <span className="inline-flex flex-wrap items-center gap-1 lg:hidden">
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
                        onKeyDown={(e) => handleKeyDown(e, blankId, inputRefs)}
                        className={`h-8 w-28 rounded-xl border-2 px-2 py-0.5 text-center text-base font-extrabold leading-normal transition focus:outline-none sm:w-32 ${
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
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#58CC02] text-white"
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 rounded-lg border-2 border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-xs font-extrabold text-[#46A302]">
                            <X className="h-3 w-3 text-[#EA2B2B]" />
                            {stdBlankAns}
                          </span>
                        ))}
                    </span>

                    <button
                      type="button"
                      data-sound="tick"
                      onClick={() => desktopInputRefs.current[blankId]?.focus()}
                      title={`Đi tới ô (${displayNum}) ở cột bên phải`}
                      className={`hidden lg:inline-flex items-center gap-1 rounded-lg border-2 px-2 py-0.5 text-xs font-black leading-normal transition cursor-pointer ${
                        examLargeDesktop ? 'lg:px-3 lg:py-1 lg:text-sm' : ''
                      } ${chipCls}`}
                    >
                      <span>({displayNum})</span>
                      <span className="min-w-[3.2rem] text-center">
                        {trimmed || '______'}
                      </span>
                      {isRevealed && res && !res.isCorrect && (
                        <span className="ml-1 rounded bg-[#D7FFB8] px-1.5 py-0 text-[11px] font-black text-[#46A302]">
                          → {stdBlankAns}
                        </span>
                      )}
                    </button>
                  </span>
                );
              })}
            </div>
            <PassageSource source={item.source} />
            <PassageNotesSection notes={item.notes} />
          </div>

          {!isRevealed &&
            !allowsMultiWord &&
            blanks.some((b) => /\s/.test((answers?.[b.id] || '').trim())) && (
              <p className="text-xs font-extrabold text-[#CC7700]">
                Lưu ý: Chỉ điền <strong>duy nhất 1 từ</strong> (không có khoảng trắng) vào mỗi ô trống.
              </p>
            )}
        </div>

        <div className={`hidden space-y-2.5 lg:block lg:col-span-6 ${examLargeDesktop ? 'lg:space-y-4' : ''}`}>
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#AFAFAF]">
            Câu trả lời ({startNumber})–({startNumber + blanks.length - 1}) •{' '}
            {allowsMultiWord ? 'Điền từ / cụm từ' : '1 từ mỗi ô'}
          </h3>

          {blanks.map((b) => {
            const displayNum = startNumber + b.id - 1;
            const stdAns = b.correctAnswer ?? b.answer ?? '';
            const val = answers?.[b.id] ?? '';
            const hasSpace = !allowsMultiWord && /\s/.test(val.trim());
            const res = resultMap.get(b.id);

            let cardCls = 'border-[#E2E8F0] bg-white';
            let cardAnim = '';
            let inputCls =
              'border-[#CE82FF] bg-white text-[#3C3C3C] focus:border-[#1CB0F6] focus:ring-2 focus:ring-[#DDF4FF]';
            if (isRevealed && res) {
              cardCls = res.isCorrect
                ? 'border-[#89E219] bg-[#F1FBE8]'
                : 'border-[#FF9E9E] bg-[#FFF5F5]';
              cardAnim = res.isCorrect ? 'animate-answer-pop' : 'animate-answer-shake';
              inputCls = res.isCorrect
                ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2B6600]'
                : 'border-[#FF4B4B] bg-[#FFDFE0] text-[#9E1C1C]';
            } else if (hasSpace) {
              inputCls =
                'border-[#FF9600] bg-[#FFF0CC] text-[#7A4400] focus:border-[#FF9600] focus:ring-2 focus:ring-[#FFF0CC]';
            }

            return (
              <div
                key={b.id}
                className={`rounded-2xl border-2 border-b-4 p-3.5 transition-colors ${
                  examLargeDesktop ? 'lg:p-5' : ''
                } ${cardCls} ${cardAnim}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#CE82FF] bg-[#F0DEFF] text-xs font-black text-[#7D43C7] ${
                        examLargeDesktop ? 'lg:h-9 lg:w-9 lg:text-sm' : ''
                      }`}
                    >
                      {displayNum}
                    </span>
                    <span
                      className={`text-xs font-extrabold text-[#3C3C3C] ${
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
                    className={`h-9 w-48 rounded-xl border-2 px-3 text-center text-sm font-extrabold transition-[transform,border-color,background-color,box-shadow] duration-150 focus:-translate-y-0.5 focus:outline-none ${
                      examLargeDesktop ? 'lg:h-12 lg:w-56 xl:w-64 lg:rounded-2xl lg:px-4 lg:text-base' : ''
                    } ${inputCls}`}
                  />
                </div>

                {!isRevealed && hasSpace && (
                  <p className="mt-2 text-[11px] font-extrabold text-[#CC7700]">
                    Chỉ điền duy nhất 1 từ (không chứa khoảng trắng).
                  </p>
                )}

                {isRevealed && res && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-[#46A302]">
                        <Check className="h-4 w-4" /> Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#EA2B2B]">
                        <X className="h-4 w-4" />
                        {res.userAnswer ? `Bạn điền “${res.userAnswer}”` : 'Chưa điền'} — Đáp án đúng:{' '}
                        <strong className="rounded-lg border border-[#89E219] bg-[#D7FFB8] px-1.5 py-0.5 text-[#46A302]">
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
        <section className="rounded-2xl border-2 border-[#CE82FF] bg-[#F9F4FF] p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 border-b-2 border-[#F0DEFF] pb-2">
            <BookOpenCheck className="h-4 w-4 text-[#7D43C7]" />
            <h3 className="text-xs font-black text-[#4C1D95] sm:text-sm">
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
                        {stdAns}
                      </span>
                      {extraAccept.length > 0 && (
                        <span className="text-[11px] font-semibold text-[#777777]">
                          (Chấp nhận: {extraAccept.join(', ')})
                        </span>
                      )}
                      {b.focus && (
                        <span className="rounded-full bg-[#F0DEFF] px-2 py-0.5 text-[11px] font-extrabold text-[#7D43C7]">
                          {b.focus}
                        </span>
                      )}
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
                  <p className="whitespace-pre-line font-semibold leading-relaxed text-[#4B4B4B]">
                    {expVi}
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
      className={`overflow-visible rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4 ${
        examLargeDesktop ? 'lg:rounded-3xl lg:border-b-4 lg:p-6 xl:p-7' : ''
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
          className={`rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold ${
            scoreVal >= 22.5
              ? 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]'
              : scoreVal >= 15
                ? 'border-[#FFC800] bg-[#FFF0CC] text-[#B86800]'
                : 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
          }`}
        >
          +{scoreVal}/30đ
        </span>
      ) : null;

    return (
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
    );
  }

  if (item?.type === 'short-answer') {
    return <ShortAnswerPart4View {...props} />;
  }

  return <ClozePart4View {...props} />;
}
