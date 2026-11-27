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
    label: 'Thông báo (Notice)',
    icon: Bell,
    headerBg: 'bg-sky-50 border-sky-200/80 text-sky-950',
    badge: 'bg-sky-100 text-sky-800',
  },
  advertisement: {
    label: 'Quảng cáo (Advertisement)',
    icon: Megaphone,
    headerBg: 'bg-blue-50 border-blue-200/80 text-blue-950',
    badge: 'bg-blue-100 text-blue-800',
  },
  schedule: {
    label: 'Lịch trình / Lịch thi (Schedule)',
    icon: CalendarClock,
    headerBg: 'bg-cyan-50 border-cyan-200/80 text-cyan-950',
    badge: 'bg-cyan-100 text-cyan-800',
  },
  rental: {
    label: 'Cho thuê nhà / phòng (Rental)',
    icon: Home,
    headerBg: 'bg-sky-50 border-sky-200/80 text-sky-950',
    badge: 'bg-sky-100 text-sky-800',
  },
  email: {
    label: 'Email / Tin nhắn (Email)',
    icon: Mail,
    headerBg: 'bg-indigo-50 border-indigo-200/80 text-indigo-950',
    badge: 'bg-indigo-100 text-indigo-800',
  },
  announcement: {
    label: 'Thông báo chung (Announcement)',
    icon: FileWarning,
    headerBg: 'bg-blue-50 border-blue-200/80 text-blue-950',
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

  return (
    <div id={anchorId || undefined} className="space-y-4 scroll-mt-44">
      {questionNumber !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200/90 bg-sky-50/80 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-sky-600 px-2.5 py-0.5 text-xs font-bold text-white">
              Câu {questionNumber}
            </span>
            <span className="text-xs font-medium text-sky-900 sm:text-sm">
              {item.title}
            </span>
          </div>
          {scoreBadge}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Notice / Email / Ad Card */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className={`border-b px-5 py-3.5 ${kindMeta.headerBg}`}>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${kindMeta.badge}`}
                >
                  <KindIcon className="h-3.5 w-3.5" />
                  {kindMeta.label}
                </span>
              </div>
              <h2 className="mt-2.5 text-base font-bold tracking-tight sm:text-lg">
                {item.title}
              </h2>
            </div>

            <div className="p-5">
              <div className="whitespace-pre-line rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-sm leading-relaxed text-slate-800 sm:text-[15px]">
                {item.text}
              </div>
            </div>
          </div>
        </div>

        {/* Right: 4 Statements T / F */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                  Đánh giá nhận định (True / False)
                </h3>
                <p className="text-xs text-slate-500">
                  Đọc đoạn thông tin bên cạnh và chọn True (Đúng) hoặc False (Sai) cho từng ý 1–4.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {item.statements.map((st) => {
                const selected = answers?.[st.id] ?? null;
                const res = resultMap.get(st.id);

                let rowStyle = 'border-slate-200 bg-white';
                if (isRevealed && res) {
                  rowStyle = res.isCorrect
                    ? 'border-emerald-300 bg-emerald-50/70'
                    : 'border-rose-300 bg-rose-50/70';
                }

                return (
                  <div
                    key={st.id}
                    className={`rounded-xl border p-4 transition-colors ${rowStyle}`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex-1 text-sm font-medium leading-relaxed text-slate-800">
                        <span
                          className={`mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${theme.numberBadge}`}
                        >
                          {st.id}
                        </span>
                        {st.text}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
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
                              className={`min-w-[72px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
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
                      <HintBox key={`${item.id}-${st.id}`} hint={st.hint} className="mt-2.5" />
                    )}

                    {isRevealed && res && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                        {res.isCorrect ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <Check className="h-3.5 w-3.5" /> Chính xác
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <X className="h-3.5 w-3.5" />
                            {res.userAnswer ? 'Chưa đúng' : 'Chưa chọn'} — Đáp án chuẩn:{' '}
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
          </div>
        </div>
      </div>

      {/* Vietnamese Explanation Section (Only after grading) */}
      {isRevealed && (
        <section className="rounded-2xl border border-sky-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpenCheck className="h-5 w-5 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">
              Giải thích chi tiết{questionNumber ? ` – Câu ${questionNumber}` : ''} (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-3">
            {item.statements.map((st) => {
              const res = resultMap.get(st.id);
              return (
                <div
                  key={st.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">Ý {st.id}:</span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                        st.answer === 'T'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {st.answer === 'T' ? 'TRUE' : 'FALSE'}
                    </span>
                    <span className="text-xs italic text-slate-500">{st.text}</span>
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
}
