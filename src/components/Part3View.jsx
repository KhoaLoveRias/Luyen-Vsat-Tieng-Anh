import { AlertTriangle, BookOpenCheck, Check, GitCompareArrows, X } from 'lucide-react';
import HintBox from './HintBox';
import { PART_THEMES } from '../utils/theme';

const CATEGORY_META = {
  social: {
    label: 'Giao tiếp xã hội (Social Exchanges)',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'cause-effect': {
    label: 'Nguyên nhân – Kết quả (Cause & Effect)',
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  'inversion-conditional': {
    label: 'Đảo ngữ & Câu điều kiện nâng cao',
    badge: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  'relative-clause': {
    label: 'Mệnh đề quan hệ (Relative Clauses)',
    badge: 'bg-yellow-50 text-amber-900 border-amber-200',
  },
  cleft: {
    label: 'Câu chẻ & Nhấn mạnh (Cleft & Manner)',
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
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
  showHints = true,
}) {
  const theme = PART_THEMES.part3;
  const cat = CATEGORY_META[item.category] || {
    label: item.category,
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  };

  const resultMap = new Map((gradeResult?.results || []).map((r) => [r.id, r]));

  const chosenCounts = {};
  for (const p of item.prompts) {
    const val = answers?.[p.id];
    if (val) {
      chosenCounts[val] = (chosenCounts[val] || 0) + 1;
    }
  }

  const usedAnswersSet = new Set(item.prompts.map((p) => p.answer));

  const handleSelectChange = (promptId, letter) => {
    if (isRevealed) return;
    onChange({
      ...answers,
      [promptId]: letter,
    });
  };

  return (
    <div id={anchorId || undefined} className="space-y-4 scroll-mt-44">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            {questionNumber !== null && (
              <span className="rounded-lg bg-amber-600 px-2.5 py-0.5 text-xs font-bold text-white">
                Câu {questionNumber}
              </span>
            )}
            <GitCompareArrows className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">
              Nối cột (4 vế mở đầu ↔ 6 lựa chọn A–F)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${cat.badge}`}>
              {cat.label}
            </span>
            {scoreBadge}
          </div>
        </div>

        <p className="mb-5 text-sm text-slate-600">{item.instruction}</p>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: 4 Prompts with Dropdowns */}
          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cột 1: Câu / Vế mở đầu (1–4)
            </h3>

            {item.prompts.map((p) => {
              const selected = answers?.[p.id] || '';
              const isDuplicate = !isRevealed && selected && chosenCounts[selected] > 1;
              const res = resultMap.get(p.id);

              let rowCls = 'border-slate-200 bg-slate-50/50';
              if (isRevealed && res) {
                rowCls = res.isCorrect
                  ? 'border-emerald-300 bg-emerald-50/70'
                  : 'border-rose-300 bg-rose-50/70';
              }

              return (
                <div key={p.id} className={`rounded-xl border p-4 transition-colors ${rowCls}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex-1 text-sm font-medium leading-relaxed text-slate-800">
                      <span
                        className={`mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${theme.numberBadge}`}
                      >
                        {p.id}
                      </span>
                      {p.text}
                    </p>

                    <select
                      aria-label={`Chọn đáp án cho ý ${p.id}`}
                      disabled={isRevealed}
                      value={selected}
                      onChange={(e) => handleSelectChange(p.id, e.target.value)}
                      className={`w-full shrink-0 rounded-xl border px-3 py-2 text-base sm:text-sm font-semibold transition focus:outline-none sm:w-40 ${
                        theme.focusRing
                      } ${
                        isRevealed ? 'cursor-default bg-white/80' : 'cursor-pointer bg-white'
                      } ${
                        isDuplicate
                          ? 'border-amber-500 text-amber-800'
                          : 'border-slate-300 text-slate-800'
                      }`}
                    >
                      <option value="">Chọn A–F</option>
                      {OPTION_KEYS.map((key) => (
                        <option key={key} value={key}>
                          Phương án {key}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selected && (
                    <p className="mt-2 rounded-lg border border-slate-200/70 bg-white/80 px-3 py-1.5 text-xs text-slate-600">
                      <strong className={theme.accentText}>{selected}.</strong>{' '}
                      {item.options[selected]}
                    </p>
                  )}

                  {isDuplicate && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Lưu ý: Bạn đang chọn trùng chữ cái {selected} cho nhiều vế.
                    </p>
                  )}

                  {showHints && !isRevealed && (
                    <HintBox key={`${item.id}-${p.id}`} hint={p.hint} className="mt-2.5" />
                  )}

                  {isRevealed && res && (
                    <div className="mt-2.5 text-xs">
                      {res.isCorrect ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <Check className="h-3.5 w-3.5" /> Chính xác ({res.correctAnswer})
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <X className="h-3.5 w-3.5" />
                            {res.userAnswer ? `Bạn chọn ${res.userAnswer}` : 'Chưa chọn'} — Đáp án
                            chuẩn:{' '}
                            <strong className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                              {res.correctAnswer}
                            </strong>
                          </span>
                          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                            <strong>{res.correctAnswer}.</strong>{' '}
                            {item.options[res.correctAnswer]}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right column: 6 Options A-F Reference List */}
          <div className="space-y-2.5 lg:col-span-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cột 2: Các lựa chọn (A–F, dư 2 câu nhiễu)
            </h3>

            <div className="space-y-2.5">
              {OPTION_KEYS.map((key) => {
                const isSelectedSomewhere = Boolean(chosenCounts[key]);
                const isDistractor = isRevealed && !usedAnswersSet.has(key);

                return (
                  <div
                    key={key}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm transition ${
                      isDistractor
                        ? 'border-amber-200 bg-amber-50/60 text-slate-600'
                        : isSelectedSomewhere && !isRevealed
                          ? 'border-amber-300 bg-amber-50/50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isDistractor
                          ? 'bg-amber-200 text-amber-900'
                          : isSelectedSomewhere && !isRevealed
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {key}
                    </span>
                    <div className="flex-1 leading-relaxed">
                      <span>{item.options[key]}</span>
                      {isDistractor && (
                        <span className="ml-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Phương án nhiễu
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Vietnamese Explanations */}
      {isRevealed && (
        <section className="space-y-4 rounded-2xl border border-amber-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpenCheck className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">
              Giải thích chi tiết{questionNumber ? ` – Câu ${questionNumber}` : ''} & Phân tích câu
              nhiễu (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2.5">
            {item.prompts.map((p) => {
              const res = resultMap.get(p.id);
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      Cặp {p.id} – {p.answer}:
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                      {p.id} → {p.answer}
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-700">{p.explanation}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-950">
            <p className="mb-1 font-bold">Giải thích 2 phương án nhiễu (dư):</p>
            <p className="leading-relaxed">{item.distractors}</p>
          </div>
        </section>
      )}
    </div>
  );
}
