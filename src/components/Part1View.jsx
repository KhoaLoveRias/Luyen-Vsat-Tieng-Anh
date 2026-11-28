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
import HintBox from './HintBox';
import { PART_THEMES } from '../utils/theme';

const KIND_STYLES = {
  notice: {
    label: 'Thông báo',
    icon: Bell,
    headerBg: 'bg-sky-50/80 border-sky-200/70 text-sky-950',
    badge: 'bg-sky-100 text-sky-800',
  },
  advertisement: {
    label: 'Quảng cáo',
    icon: Megaphone,
    headerBg: 'bg-blue-50/80 border-blue-200/70 text-blue-950',
    badge: 'bg-blue-100 text-blue-800',
  },
  schedule: {
    label: 'Lịch trình',
    icon: CalendarClock,
    headerBg: 'bg-cyan-50/80 border-cyan-200/70 text-cyan-950',
    badge: 'bg-cyan-100 text-cyan-800',
  },
  rental: {
    label: 'Cho thuê',
    icon: Home,
    headerBg: 'bg-sky-50/80 border-sky-200/70 text-sky-950',
    badge: 'bg-sky-100 text-sky-800',
  },
  email: {
    label: 'Email / Tin nhắn',
    icon: Mail,
    headerBg: 'bg-indigo-50/80 border-indigo-200/70 text-indigo-950',
    badge: 'bg-indigo-100 text-indigo-800',
  },
  announcement: {
    label: 'Thông báo chung',
    icon: FileWarning,
    headerBg: 'bg-blue-50/80 border-blue-200/70 text-blue-950',
    badge: 'bg-blue-100 text-blue-800',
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
  showHints = true,
  embedded = false,
}) {
  const theme = PART_THEMES.part1;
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

  const innerContent = (
    <div className="space-y-3">
      {questionNumber !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/80 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-sky-600 px-2 py-0.5 text-xs font-bold text-white">
              Câu {questionNumber}
            </span>
            <span className="text-xs font-semibold text-sky-950 sm:text-sm">
              {item.title}
            </span>
          </div>
          {scoreBadge}
        </div>
      )}

      {/* Notice / Email / Ad Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${kindMeta.headerBg}`}>
          <h2 className="text-sm font-bold tracking-tight sm:text-[15px]">{item.title}</h2>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${kindMeta.badge}`}
          >
            <KindIcon className="h-3 w-3" />
            {kindMeta.label}
          </span>
        </div>

        <div className="whitespace-pre-line bg-slate-50/60 p-3 text-sm leading-relaxed text-slate-800 sm:px-3.5 sm:py-3">
          {item.text}
        </div>
      </div>

      {/* 4 Statements T / F */}
      <div className="space-y-2">
        {item.statements.map((st) => {
          const selected = answers?.[st.id] ?? null;
          const res = resultMap.get(st.id);

          let rowStyle = 'border-slate-200/90 bg-white';
          if (isRevealed && res) {
            rowStyle = res.isCorrect
              ? 'border-emerald-300 bg-emerald-50/60'
              : 'border-rose-300 bg-rose-50/60';
          }

          return (
            <div
              key={st.id}
              className={`rounded-xl border p-2.5 transition-colors sm:p-3 ${rowStyle}`}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1 text-[13.5px] font-medium leading-snug text-slate-800 sm:text-sm">
                  <span
                    className={`mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${theme.numberBadge}`}
                  >
                    {st.id}
                  </span>
                  {st.text}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  {['T', 'F'].map((val) => {
                    const isChosen = selected === val;
                    const label = val === 'T' ? 'True' : 'False';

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
                        onClick={() => handleSelect(st.id, val)}
                        className={`inline-flex h-7 min-w-[54px] items-center justify-center rounded-md border px-2.5 text-xs font-semibold transition ${
                          isRevealed ? 'cursor-default' : 'cursor-pointer'
                        } ${btnCls}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {showHints && !isRevealed && (
                <HintBox key={`${item.id}-${st.id}`} hint={st.hint} className="mt-1.5" />
              )}

              {isRevealed && res && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  {res.isCorrect ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Check className="h-3.5 w-3.5" /> Chính xác
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                      <X className="h-3.5 w-3.5" />
                      {res.userAnswer ? 'Chưa đúng' : 'Chưa chọn'} — Đáp án:{' '}
                      <strong className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                        {res.correctAnswer === 'T' ? 'TRUE' : 'FALSE'}
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Vietnamese Explanation Section (Only after grading) */}
      {isRevealed && (
        <section className="rounded-xl border border-sky-200/80 bg-sky-50/30 p-3">
          <div className="mb-2.5 flex items-center gap-1.5 border-b border-sky-100 pb-2">
            <BookOpenCheck className="h-4 w-4 text-sky-600" />
            <h3 className="text-xs font-bold text-slate-900 sm:text-sm">
              Giải thích chi tiết{questionNumber ? ` – Câu ${questionNumber}` : ''} (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2">
            {item.statements.map((st) => {
              const res = resultMap.get(st.id);
              return (
                <div
                  key={st.id}
                  className={`rounded-lg border p-2.5 text-xs sm:text-[13px] ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-rose-200 bg-rose-50/50'
                  }`}
                >
                  <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-slate-900">Ý {st.id}:</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                        st.answer === 'T'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {st.answer === 'T' ? 'TRUE' : 'FALSE'}
                    </span>
                    <span className="italic text-slate-500">{st.text}</span>
                  </div>
                  <p className="leading-relaxed text-slate-700">{st.explanation}</p>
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
      <div id={anchorId || undefined} className="scroll-mt-36">
        {innerContent}
      </div>
    );
  }

  return (
    <div
      id={anchorId || undefined}
      className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs scroll-mt-36 sm:p-4"
    >
      {innerContent}
    </div>
  );
}
