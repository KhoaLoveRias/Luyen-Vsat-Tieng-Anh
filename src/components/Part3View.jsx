import { AlertTriangle, BookOpenCheck, Check, GitCompareArrows, X } from 'lucide-react';
import HintBox from './HintBox';
import { PART_THEMES } from '../utils/theme';

const CATEGORY_META = {
  social: {
    label: 'Giao tiếp xã hội',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'cause-effect': {
    label: 'Nguyên nhân – Kết quả',
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  'inversion-conditional': {
    label: 'Đảo ngữ & Điều kiện',
    badge: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  'relative-clause': {
    label: 'Mệnh đề quan hệ',
    badge: 'bg-yellow-50 text-amber-900 border-amber-200',
  },
  cleft: {
    label: 'Câu chẻ & Nhấn mạnh',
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
  embedded = false,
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

  const handleToggleOption = (promptId, letter) => {
    if (isRevealed) return;
    const current = answers?.[promptId] || '';
    onChange({
      ...answers,
      [promptId]: current === letter ? '' : letter,
    });
  };

  const content = (
    <div className="space-y-3">
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {questionNumber !== null && (
            <span className="rounded-md bg-amber-600 px-2 py-0.5 text-xs font-bold text-white">
              Câu {questionNumber}
            </span>
          )}
          <GitCompareArrows className="h-4 w-4 text-amber-600" />
          <h2 className="text-sm font-bold text-slate-900">Nối cột 4×6</h2>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cat.badge}`}>
            {cat.label}
          </span>
        </div>
        {scoreBadge}
      </div>

      <p className="text-xs leading-relaxed text-slate-600 sm:text-[13px]">{item.instruction}</p>

      {/* Options A–F Reference Grid on top */}
      <div>
        <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Lựa chọn A–F (dư 2 câu nhiễu)
        </h3>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {OPTION_KEYS.map((key) => {
            const isSelectedSomewhere = Boolean(chosenCounts[key]);
            const isDistractor = isRevealed && !usedAnswersSet.has(key);

            return (
              <div
                key={key}
                className={`flex items-start gap-2 rounded-lg border p-2 text-xs transition sm:text-[13px] ${
                  isDistractor
                    ? 'border-amber-200 bg-amber-50/70 text-slate-600'
                    : isSelectedSomewhere && !isRevealed
                      ? 'border-amber-300 bg-amber-50/50 text-slate-900'
                      : 'border-slate-200/90 bg-slate-50/40 text-slate-800'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                    isDistractor
                      ? 'bg-amber-200 text-amber-900'
                      : isSelectedSomewhere && !isRevealed
                        ? 'bg-amber-600 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {key}
                </span>
                <div className="min-w-0 flex-1 leading-snug">
                  <span>{item.options[key]}</span>
                  {isDistractor && (
                    <span className="ml-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Nhiễu
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prompts 1–4 with Compact Tactile Letter Pills [A][B][C][D][E][F] */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Vế mở đầu 1–4 (bấm chọn chữ cái A–F)
        </h3>

        {item.prompts.map((p) => {
          const selected = answers?.[p.id] || '';
          const isDuplicate = !isRevealed && selected && chosenCounts[selected] > 1;
          const res = resultMap.get(p.id);

          let rowCls = 'border-slate-200/90 bg-white';
          if (isRevealed && res) {
            rowCls = res.isCorrect
              ? 'border-emerald-300 bg-emerald-50/60'
              : 'border-rose-300 bg-rose-50/60';
          }

          return (
            <div key={p.id} className={`rounded-xl border p-2.5 transition-colors sm:p-3 ${rowCls}`}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex-1 text-[13.5px] font-medium leading-snug text-slate-800 sm:text-sm">
                  <span
                    className={`mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${theme.numberBadge}`}
                  >
                    {p.id}
                  </span>
                  {p.text}
                </p>

                <div
                  role="group"
                  aria-label={`Chọn đáp án A–F cho ý ${p.id}`}
                  className="flex shrink-0 flex-wrap items-center gap-1 self-end sm:self-center"
                >
                  {OPTION_KEYS.map((letter) => {
                    const isChosen = selected === letter;
                    let btnCls = `border-slate-200 bg-white text-slate-700 ${theme.hoverBtn}`;

                    if (!isRevealed && isChosen) {
                      btnCls = theme.selectedBadge + ' border-amber-600 shadow-2xs';
                    } else if (isRevealed && res) {
                      if (letter === res.correctAnswer && isChosen) {
                        btnCls = 'border-emerald-600 bg-emerald-600 text-white';
                      } else if (isChosen && !res.isCorrect) {
                        btnCls = 'border-rose-600 bg-rose-600 text-white';
                      } else if (letter === res.correctAnswer && !res.isCorrect) {
                        btnCls =
                          'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400';
                      } else {
                        btnCls = 'border-slate-200 bg-white/70 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={letter}
                        type="button"
                        disabled={isRevealed}
                        onClick={() => handleToggleOption(p.id, letter)}
                        className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs font-bold transition ${
                          isRevealed ? 'cursor-default' : 'cursor-pointer'
                        } ${btnCls}`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selected && !isRevealed && (
                <p className="mt-1.5 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
                  <strong className={theme.accentText}>{selected}.</strong> {item.options[selected]}
                </p>
              )}

              {isDuplicate && (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Đang chọn trùng {selected} cho nhiều vế.
                </p>
              )}

              {showHints && !isRevealed && (
                <HintBox key={`${item.id}-${p.id}`} hint={p.hint} className="mt-1.5" />
              )}

              {isRevealed && res && (
                <div className="mt-1.5 text-xs">
                  {res.isCorrect ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Check className="h-3.5 w-3.5" /> Chính xác ({res.correctAnswer})
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                        <X className="h-3.5 w-3.5" />
                        {res.userAnswer ? `Bạn chọn ${res.userAnswer}` : 'Chưa chọn'} — Đáp án đúng:{' '}
                        <strong className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                          {res.correctAnswer}
                        </strong>
                      </span>
                      <p className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-emerald-900">
                        <strong>{res.correctAnswer}.</strong> {item.options[res.correctAnswer]}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Vietnamese Explanations */}
      {isRevealed && (
        <section className="space-y-2.5 rounded-xl border border-amber-200/80 bg-amber-50/25 p-3">
          <div className="flex items-center gap-1.5 border-b border-amber-100 pb-2">
            <BookOpenCheck className="h-4 w-4 text-amber-600" />
            <h3 className="text-xs font-bold text-slate-900 sm:text-sm">
              Giải thích chi tiết{questionNumber ? ` – Câu ${questionNumber}` : ''} (Tiếng Việt)
            </h3>
          </div>

          <div className="space-y-2">
            {item.prompts.map((p) => {
              const res = resultMap.get(p.id);
              return (
                <div
                  key={p.id}
                  className={`rounded-lg border p-2.5 text-xs sm:text-[13px] ${
                    res?.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-rose-200 bg-rose-50/50'
                  }`}
                >
                  <div className="mb-0.5 flex items-center gap-1.5">
                    <span className="font-bold text-slate-900">Cặp {p.id}:</span>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900">
                      {p.id} → {p.answer}
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-700">{p.explanation}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-2.5 text-xs text-amber-950 sm:text-[13px]">
            <p className="mb-0.5 font-bold">2 phương án nhiễu (dư):</p>
            <p className="leading-relaxed">{item.distractors}</p>
          </div>
        </section>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div id={anchorId || undefined} className="scroll-mt-36">
        {content}
      </div>
    );
  }

  return (
    <div
      id={anchorId || undefined}
      className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs scroll-mt-36 sm:p-4"
    >
      {content}
    </div>
  );
}
