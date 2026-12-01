import { useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  Loader2,
  PenLine,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  computeWordCountAnalysis,
  countParagraphs,
  countVietnameseWords,
} from '../utils/essayGrader';

function normalizeRubricData(rawRubric) {
  if (!rawRubric) return null;

  if (typeof rawRubric === 'object' && Array.isArray(rawRubric.criteria)) {
    const criteria = rawRubric.criteria
      .filter((c) => c && c.name && Number(c.maxPoints) > 0)
      .map((c, idx) => ({
        id: c.id || `c${idx + 1}`,
        key: c.key || `c${idx + 1}`,
        name: String(c.name).trim(),
        maxPoints: Number(c.maxPoints),
        description: String(c.description || c.name).trim(),
        requirements: Array.isArray(c.requirements) ? c.requirements.filter(Boolean) : [],
        requiredPoints: Array.isArray(c.requiredPoints) ? c.requiredPoints.filter(Boolean) : [],
        scoringBands: Array.isArray(c.scoringBands) ? c.scoringBands.filter(Boolean) : [],
      }));

    if (criteria.length === 0) return null;
    const sum = Math.round(criteria.reduce((s, c) => s + c.maxPoints, 0) * 100) / 100;
    const maxScore =
      Number.isFinite(Number(rawRubric.maxScore)) && Number(rawRubric.maxScore) > 0
        ? Number(rawRubric.maxScore)
        : sum;

    return {
      maxScore,
      maxWords: Number(rawRubric.maxWords) || 200,
      essayType: typeof rawRubric.essayType === 'string' ? rawRubric.essayType.trim() : '',
      focusRequirement:
        typeof rawRubric.focusRequirement === 'string' ? rawRubric.focusRequirement.trim() : '',
      counterArgumentPolicy:
        typeof rawRubric.counterArgumentPolicy === 'string'
          ? rawRubric.counterArgumentPolicy.trim()
          : '',
      counterArgumentRequired:
        typeof rawRubric.counterArgumentRequired === 'boolean'
          ? rawRubric.counterArgumentRequired
          : null,
      wordLimitNote:
        typeof rawRubric.wordLimitNote === 'string' ? rawRubric.wordLimitNote.trim() : '',
      criteria,
      sampleOutlineVi: Array.isArray(rawRubric.sampleOutlineVi)
        ? rawRubric.sampleOutlineVi.filter(Boolean)
        : [],
      evidenceExamplesVi: Array.isArray(rawRubric.evidenceExamplesVi)
        ? rawRubric.evidenceExamplesVi.filter(Boolean)
        : [],
      penaltiesVi: Array.isArray(rawRubric.penaltiesVi)
        ? rawRubric.penaltiesVi.filter(Boolean)
        : [],
      keyNotesVi: typeof rawRubric.keyNotesVi === 'string' ? rawRubric.keyNotesVi.trim() : '',
    };
  }

  if (typeof rawRubric === 'string' && rawRubric.trim()) {
    const lines = rawRubric
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const criteria = [];
    for (const line of lines) {
      const m = line.match(/^(?:\d+[.)]|[-•*])\s*(.+?)\s*(?:\((\d+(?:[.,]\d+)?)\s*(?:đ|điểm)\))?$/i);
      if (m) {
        const ptsMatch = line.match(/(\d+(?:[.,]\d+)?)\s*(?:đ|điểm)\b/i);
        if (ptsMatch) {
          criteria.push({
            id: `c${criteria.length + 1}`,
            key: `c${criteria.length + 1}`,
            name: m[1].replace(/\(\s*\d+(?:[.,]\d+)?\s*(?:đ|điểm)\s*\)/gi, '').trim(),
            maxPoints: Number(ptsMatch[1].replace(',', '.')),
            description: m[1].trim(),
            requirements: [],
            requiredPoints: [],
            scoringBands: [],
          });
        }
      }
    }
    if (criteria.length > 0) {
      const sum = Math.round(criteria.reduce((s, c) => s + c.maxPoints, 0) * 100) / 100;
      return {
        maxScore: sum,
        maxWords: 200,
        essayType: '',
        focusRequirement: '',
        counterArgumentPolicy: '',
        counterArgumentRequired: null,
        wordLimitNote: '',
        criteria,
        sampleOutlineVi: [],
        evidenceExamplesVi: [],
        penaltiesVi: [],
        keyNotesVi: '',
      };
    }
  }

  return null;
}

function formatCounterArgumentStatus(status) {
  switch (status) {
    case 'required_present':
      return { label: 'Đã có phản đề (đạt yêu cầu bắt buộc)', cls: 'border-[#89E219] bg-[#F1FBE8] text-[#2B6600] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300' };
    case 'required_missing':
      return { label: 'Thiếu phản đề (đề bắt buộc)', cls: 'border-[#FF4B4B] bg-[#FFDFE0] text-[#B91C1C] dark:border-rose-500/50 dark:bg-rose-950/50 dark:text-rose-300' };
    case 'optional_present':
      return { label: 'Có phản đề (điểm cộng linh hoạt)', cls: 'border-[#89E219] bg-[#F1FBE8] text-[#2B6600] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300' };
    case 'not_required_absent':
      return { label: 'Không bắt buộc phản đề (không trừ điểm)', cls: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300' };
    default:
      return null;
  }
}

export default function LiteratureEssayView({
  item,
  answers = {},
  isRevealed = false,
  gradeResult = null,
  isGrading = false,
  onChange,
  onGradeEssay = null,
  embedded = false,
  embeddedInMock = false,
  examLargeDesktop = false,
  anchorId = null,
  scoreBadge = null,
  questionNumber = 21,
}) {
  const normalizedRubric = useMemo(() => normalizeRubricData(item?.rubric), [item?.rubric]);

  const essayText = typeof answers?.text === 'string' ? answers.text : '';
  const wordCount = countVietnameseWords(essayText);
  const paragraphCount = countParagraphs(essayText);
  const wcAnalysis = computeWordCountAnalysis(wordCount);
  const maxWords = item?.maxWords || 200;

  const counterColorCls =
    wcAnalysis.status === 'optimal'
      ? 'border-[#89E219] bg-[#D7FFB8] text-[#2B6600] dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-300'
      : wcAnalysis.status === 'over'
        ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#B91C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-300'
        : wcAnalysis.status === 'under'
          ? 'border-[#FFC800] bg-[#FFF4CC] text-[#9A5B00] dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-300'
          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';

  const textareaBorderCls =
    wcAnalysis.status === 'over'
      ? 'border-[#FF4B4B] focus:border-[#EA2B2B] focus:ring-2 focus:ring-[#FFDFE0] dark:border-rose-500 dark:focus:ring-rose-950/50'
      : wcAnalysis.status === 'optimal'
        ? 'border-[#58CC02] focus:border-[#46A302] focus:ring-2 focus:ring-[#D7FFB8] dark:border-emerald-500 dark:focus:ring-emerald-950/50'
        : 'border-[#CE82FF] focus:border-[#A55EEA] focus:ring-2 focus:ring-[#F0DEFF] dark:border-purple-500/60 dark:focus:ring-purple-950/50';

  const handleTextChange = (e) => {
    if (isRevealed || isGrading) return;
    onChange?.({
      ...(answers || {}),
      text: e.target.value,
    });
  };

  const counterStatusBadge = gradeResult?.counterArgumentStatus
    ? formatCounterArgumentStatus(gradeResult.counterArgumentStatus)
    : null;

  const inner = (
    <div id={anchorId || undefined} className={`space-y-4 scroll-mt-36 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
      {/* Prompt Card */}
      <div className="passage-paper rounded-2xl p-4 sm:p-5 lg:rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E7E2D5] pb-3 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="icon-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[#CE82FF] bg-[#F0DEFF] text-[#7D43C7] dark:border-purple-500/60 dark:bg-purple-950/70 dark:text-purple-300">
              <PenLine className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div>
              <h2
                className={`text-sm font-black text-[#2D2A26] dark:text-slate-100 sm:text-base ${
                  examLargeDesktop ? 'lg:text-lg' : ''
                }`}
              >
                {item?.title || `Câu ${questionNumber} — Tự luận Nghị luận xã hội`}
              </h2>
              <p className="text-xs font-semibold text-[#78716C] dark:text-slate-400">
                Viết 01 đoạn văn hoàn chỉnh • Vùng chuẩn 150–200 chữ • Tối đa {maxWords} chữ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {scoreBadge}
            <span className="badge-3d rounded-full border-2 border-[#CE82FF] bg-[#F0DEFF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#7D43C7] dark:border-purple-500/50 dark:bg-purple-950/70 dark:text-purple-300">
              NLXH • ≤ {maxWords} chữ • 30đ
            </span>
          </div>
        </div>

        <div
          className={`mt-3 rounded-xl border-2 border-[#E7E2D5] bg-white/85 p-3.5 text-sm font-bold leading-relaxed text-[#2D2A26] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 ${
            examLargeDesktop ? 'lg:p-4 lg:text-base' : ''
          }`}
        >
          <span className="mr-1.5 font-black text-[#7D43C7] dark:text-purple-300">
            Câu {questionNumber}.
          </span>
          {item?.prompt}
        </div>
      </div>

      {/* Writing Area & Live Word Counter */}
      <div className="rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-white p-3.5 sm:p-4 dark:border-slate-700 dark:bg-slate-900/80">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-black tabular-nums transition-colors ${counterColorCls}`}
            >
              <span>Số chữ: {wordCount}/{maxWords}</span>
            </span>

            <span className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {paragraphCount <= 1 ? '01 đoạn văn' : `${paragraphCount} đoạn`}
            </span>
          </div>

          <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400">
            Vùng chuẩn: <strong className="text-[#46A302] dark:text-emerald-400">150–200 chữ</strong>
          </span>
        </div>

        <textarea
          rows={9}
          disabled={isRevealed || isGrading}
          value={essayText}
          onChange={handleTextChange}
          placeholder="Viết đoạn văn nghị luận xã hội tại đây (viết liền 01 đoạn văn duy nhất, độ dài chuẩn 150–200 chữ)..."
          aria-label="Khung viết đoạn văn Nghị luận xã hội"
          className={`w-full resize-y rounded-2xl border-2 bg-[#FCFDFD] p-3.5 text-sm font-medium leading-relaxed text-[#2D2A26] transition focus:outline-none disabled:cursor-default disabled:opacity-85 dark:bg-slate-950/70 dark:text-slate-100 sm:p-4 sm:text-[15px] ${textareaBorderCls}`}
        />

        <div className="mt-2.5 space-y-1.5">
          {wcAnalysis.status === 'over' && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#FF4B4B] bg-[#FFDFE0] px-3 py-2 text-xs font-extrabold text-[#B91C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#EA2B2B]" />
              <span>Vượt giới hạn 200 chữ — bắt đầu bị trừ điểm dung lượng (Hiện tại: {wordCount} chữ).</span>
            </div>
          )}

          {wcAnalysis.status === 'under' && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FFC800] bg-[#FFF8E1] px-3 py-1.5 text-xs font-bold text-[#9A5B00] dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF9600]" />
              <span>{wcAnalysis.message}</span>
            </div>
          )}

          {wcAnalysis.status === 'optimal' && (
            <div className="flex items-center gap-2 rounded-xl border border-[#89E219] bg-[#F1FBE8] px-3 py-1.5 text-xs font-bold text-[#2B6600] dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#46A302]" />
              <span>{wcAnalysis.message}</span>
            </div>
          )}

          {paragraphCount > 1 && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FFC800] bg-[#FFFBEB] px-3 py-1.5 text-xs font-bold text-[#9A5B00] dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF9600]" />
              <span>
                Lưu ý hình thức: Bạn đang xuống dòng tách thành {paragraphCount} đoạn. Yêu cầu chuẩn V-SAT là viết thành <strong>01 đoạn văn duy nhất</strong>.
              </span>
            </div>
          )}
        </div>

        {!embeddedInMock && !isRevealed && onGradeEssay && (
          <div className="mt-3.5 flex justify-end">
            <button
              type="button"
              data-sound="nav"
              disabled={isGrading}
              onClick={onGradeEssay}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl btn-3d btn-3d-purple px-5 text-xs font-extrabold cursor-pointer disabled:cursor-wait disabled:opacity-65 sm:text-sm"
            >
              {isGrading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang chấm bài theo Rubric...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Nộp bài &amp; Chấm điểm</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* AI Grading Result Scorecard (100% AI Grader + Read-Only Rubric Reference) */}
      {isRevealed && gradeResult && (
        <section className="animate-result-pop space-y-4 rounded-2xl border-2 border-b-4 border-[#CE82FF] bg-[#F9F4FF] p-4 sm:p-5 dark:border-purple-500/50 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E9D5FF] pb-3 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <div className="icon-3d flex h-10 w-10 items-center justify-center rounded-xl border-[#CE82FF] bg-white text-[#7D43C7] dark:border-purple-500/50 dark:bg-purple-950/70 dark:text-purple-300">
                <Award className="h-5 w-5" strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#4C1D95] dark:text-purple-200 sm:text-base">
                  Kết quả chấm Tự luận V-SAT (AI chấm theo Rubric)
                </h3>
                <p className="text-[11px] font-bold text-[#6B21A8] dark:text-purple-300/80">
                  {gradeResult.mode === 'tier1'
                    ? 'Tầng 1: Tiền kiểm tra tự động'
                    : gradeResult.mode === 'ai'
                      ? `Tầng 2: AI Rubric Grader (${gradeResult.provider || 'AI'}${gradeResult.model ? ` • ${gradeResult.model}` : ''})`
                      : 'Tầng 2: Bộ chấm Offline Fallback chuẩn Rubric'}{' '}
                  • {gradeResult.wordCount ?? wordCount} chữ • {gradeResult.paragraphCount ?? paragraphCount} đoạn
                </p>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#CE82FF] bg-white px-4 py-2 text-right dark:border-purple-500/60 dark:bg-slate-800">
              <p className="text-[10px] font-extrabold uppercase text-[#7D43C7] dark:text-purple-300">
                Điểm Tự luận
              </p>
              <p className="text-xl font-black tabular-nums text-[#3C3C3C] dark:text-white sm:text-2xl">
                {gradeResult.totalScore}
                <span className="text-xs font-extrabold text-[#94A3B8]"> / {gradeResult.maxScore || 30}đ</span>
              </p>
            </div>
          </div>

          {gradeResult.tier1Blocked && (
            <div className="flex items-start gap-2 rounded-xl border-2 border-[#FF4B4B] bg-[#FFDFE0] p-3 text-xs font-extrabold text-[#9E1C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EA2B2B]" />
              <span>{gradeResult.tier1Reason}</span>
            </div>
          )}

          {gradeResult.offTypeDetected && (
            <div className="flex items-start gap-2 rounded-xl border-2 border-[#FF4B4B] bg-[#FFDFE0] p-3 text-xs font-extrabold text-[#9E1C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EA2B2B]" />
              <div>
                <p>Phát hiện lỗi LỆCH DẠNG ĐỀ (khống chế Xác định vấn đề ≤ 1.5/4.5đ và Triển khai vấn đề ≤ 7.5/15đ)</p>
                {gradeResult.offTypeReason && (
                  <p className="mt-0.5 font-semibold opacity-90">{gradeResult.offTypeReason}</p>
                )}
              </div>
            </div>
          )}

          {(normalizedRubric?.essayType || normalizedRubric?.counterArgumentPolicy || counterStatusBadge) && (
            <div className="flex flex-wrap items-center gap-2">
              {normalizedRubric?.essayType && (
                <span className="rounded-xl border border-[#CE82FF] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#6B21A8] dark:border-purple-500/50 dark:bg-slate-800 dark:text-purple-200">
                  Dạng đề: {normalizedRubric.essayType}
                </span>
              )}
              {(normalizedRubric?.counterArgumentPolicy || typeof normalizedRubric?.counterArgumentRequired === 'boolean') && (
                <span className="rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Phản đề: {normalizedRubric.counterArgumentPolicy || (normalizedRubric.counterArgumentRequired ? 'Bắt buộc' : 'Không bắt buộc')}
                </span>
              )}
              {counterStatusBadge && (
                <span className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${counterStatusBadge.cls}`}>
                  {counterStatusBadge.label}
                </span>
              )}
            </div>
          )}

          {Array.isArray(gradeResult.penaltiesApplied) && gradeResult.penaltiesApplied.length > 0 && (
            <div className="rounded-xl border-2 border-[#FF9600] bg-[#FFF4E5] p-3 dark:border-amber-500/50 dark:bg-amber-950/40">
              <h4 className="mb-1 flex items-center gap-1.5 text-xs font-black text-[#B45309] dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 text-[#FF9600]" />
                Quy tắc trừ điểm / khống chế đã áp dụng
              </h4>
              <ul className="space-y-0.5 text-xs font-semibold text-[#92400E] dark:text-amber-200">
                {gradeResult.penaltiesApplied.map((p, idx) => (
                  <li key={idx}>• {p}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            {(gradeResult.criteria || []).map((c) => {
              const pct = c.maxScore > 0 ? Math.min(100, Math.round((c.score / c.maxScore) * 100)) : 0;
              const isOffType = c.level && /lệch dạng/i.test(c.level);
              return (
                <div
                  key={c.key}
                  className="rounded-xl border-2 border-[#E9D5FF] bg-white p-3 dark:border-slate-700 dark:bg-slate-800/80"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#3C3C3C] dark:text-slate-100">
                        {c.name} <span className="text-[11px] font-bold text-[#7D43C7]">({c.weightPct}%)</span>
                      </p>
                      {c.level && (
                        <span
                          className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                            isOffType
                              ? 'bg-[#FFDFE0] text-[#B91C1C] dark:bg-rose-950/70 dark:text-rose-300'
                              : pct >= 75
                                ? 'bg-[#D7FFB8] text-[#2B6600] dark:bg-emerald-950/70 dark:text-emerald-300'
                                : pct >= 50
                                  ? 'bg-[#FFF4CC] text-[#9A5B00] dark:bg-amber-950/70 dark:text-amber-300'
                                  : 'bg-[#FFDFE0] text-[#B91C1C] dark:bg-rose-950/70 dark:text-rose-300'
                          }`}
                        >
                          {c.level}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#F0DEFF] px-2 py-0.5 text-xs font-black tabular-nums text-[#6B21A8] dark:bg-purple-950/80 dark:text-purple-300">
                      {c.score}/{c.maxScore}đ
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        pct >= 75 ? 'bg-[#58CC02]' : pct >= 50 ? 'bg-[#FF9600]' : 'bg-[#FF4B4B]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs font-semibold leading-relaxed text-[#4B4B4B] dark:text-slate-300">
                    {c.comment}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {Array.isArray(gradeResult.strengths) && gradeResult.strengths.length > 0 && (
              <div className="rounded-xl border-2 border-[#89E219] bg-[#F1FBE8] p-3 dark:border-emerald-500/40 dark:bg-emerald-950/40">
                <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#2B6600] dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 text-[#46A302]" />
                  Điểm mạnh
                </h4>
                <ul className="space-y-1 text-xs font-semibold text-[#365314] dark:text-emerald-200">
                  {gradeResult.strengths.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(gradeResult.improvements) && gradeResult.improvements.length > 0 && (
              <div className="rounded-xl border-2 border-[#FFC800] bg-[#FFF8E1] p-3 dark:border-amber-500/40 dark:bg-amber-950/40">
                <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#9A5B00] dark:text-amber-300">
                  <Sparkles className="h-4 w-4 text-[#FF9600]" />
                  Góp ý cải thiện
                </h4>
                <ul className="space-y-1 text-xs font-semibold text-[#78350F] dark:text-amber-200">
                  {gradeResult.improvements.map((imp, idx) => (
                    <li key={idx}>• {imp}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Read-only Exam-Specific Rubric Reference */}
          {normalizedRubric && (
            <div className="space-y-3 rounded-2xl border-2 border-[#CE82FF] bg-white p-3.5 sm:p-4 dark:border-purple-500/50 dark:bg-slate-800/90">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#F0DEFF] pb-2.5 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-[#7D43C7] dark:text-purple-300" />
                  <div>
                    <h4 className="text-xs font-black text-[#4C1D95] dark:text-purple-200 sm:text-sm">
                      Rubric chi tiết riêng của đề (AI đã dùng để chấm bài)
                    </h4>
                    <p className="text-[11px] font-semibold text-[#777777] dark:text-slate-400">
                      Tham khảo barem chuẩn, dàn ý và dẫn chứng tiêu biểu của đề bài này
                    </p>
                  </div>
                </div>
                <span className="rounded-xl border-2 border-[#CE82FF] bg-[#F9F4FF] px-3 py-1 text-xs font-black tabular-nums text-[#6B21A8] dark:border-purple-500/50 dark:bg-purple-950/60 dark:text-purple-200">
                  Thang điểm: {normalizedRubric.maxScore}đ
                </span>
              </div>

              {normalizedRubric.focusRequirement && (
                <div className="rounded-xl border border-[#E9D5FF] bg-[#FAF5FF] p-2.5 text-xs font-semibold text-[#4C1D95] dark:border-slate-700 dark:bg-slate-900 dark:text-purple-200">
                  <strong>Trọng tâm bắt buộc (chống lệch dạng):</strong> {normalizedRubric.focusRequirement}
                </div>
              )}

              <div className="space-y-2">
                {normalizedRubric.criteria.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-slate-700 dark:bg-slate-900/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-black text-[#3C3C3C] dark:text-slate-100">
                        {c.name}
                      </span>
                      <span className="rounded-md bg-[#F0DEFF] px-1.5 py-0.5 text-[10px] font-extrabold text-[#7D43C7] dark:bg-purple-950/70 dark:text-purple-300">
                        {c.maxPoints}đ
                      </span>
                    </div>
                    {Array.isArray(c.requiredPoints) && c.requiredPoints.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 text-[11px] font-semibold text-[#555555] dark:text-slate-300">
                        {c.requiredPoints.map((rp, rIdx) => (
                          <li key={rIdx}>
                            • {rp.name ? <strong>{rp.name}{rp.maxPoints ? ` (${rp.maxPoints}đ)` : ''}: </strong> : ''}
                            {rp.detail}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      c.description && c.description !== c.name && (
                        <p className="mt-0.5 text-[11px] font-semibold leading-relaxed text-[#555555] dark:text-slate-300">
                          {c.description}
                        </p>
                      )
                    )}
                  </div>
                ))}
              </div>

              {normalizedRubric.sampleOutlineVi.length > 0 && (
                <div className="rounded-xl border-2 border-[#E9D5FF] bg-[#FAF5FF] p-3 dark:border-slate-700 dark:bg-slate-900">
                  <h5 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#4C1D95] dark:text-purple-300">
                    <BookOpenCheck className="h-4 w-4" />
                    Dàn ý tham khảo (Tiếng Việt)
                  </h5>
                  <ul className="space-y-1 text-xs font-semibold leading-relaxed text-[#4B4B4B] dark:text-slate-300">
                    {normalizedRubric.sampleOutlineVi.map((line, idx) => (
                      <li key={idx}>• {line}</li>
                    ))}
                  </ul>
                </div>
              )}

              {normalizedRubric.evidenceExamplesVi.length > 0 && (
                <div className="rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] p-3 dark:border-sky-800/50 dark:bg-sky-950/30">
                  <h5 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#0369A1] dark:text-sky-300">
                    <Sparkles className="h-4 w-4" />
                    Gợi ý dẫn chứng tiêu biểu
                  </h5>
                  <ul className="space-y-1 text-xs font-semibold leading-relaxed text-[#0C4A6E] dark:text-sky-200">
                    {normalizedRubric.evidenceExamplesVi.map((ev, idx) => (
                      <li key={idx}>• {ev}</li>
                    ))}
                  </ul>
                </div>
              )}

              {normalizedRubric.penaltiesVi.length > 0 ? (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-[11px] font-semibold text-[#991B1B] dark:border-rose-800/50 dark:bg-rose-950/30 dark:text-rose-200">
                  <p className="mb-1 font-black">Quy tắc trừ điểm bắt buộc:</p>
                  <ul className="space-y-0.5">
                    {normalizedRubric.penaltiesVi.map((p, idx) => (
                      <li key={idx}>• {p}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                normalizedRubric.keyNotesVi && (
                  <p className="text-[11px] font-bold italic text-[#6B21A8] dark:text-purple-300">
                    Lưu ý chấm bài: {normalizedRubric.keyNotesVi}
                  </p>
                )
              )}
            </div>
          )}

          {/* Fallback outline if rubric didn't carry sampleOutlineVi */}
          {gradeResult.sampleOutline && (!normalizedRubric || normalizedRubric.sampleOutlineVi.length === 0) && (
            <div className="rounded-xl border-2 border-[#E9D5FF] bg-white p-3 dark:border-slate-700 dark:bg-slate-800/80">
              <h4 className="flex items-center gap-1.5 text-xs font-black text-[#4C1D95] dark:text-purple-300">
                <BookOpenCheck className="h-4 w-4" />
                Gợi ý triển khai chuẩn
              </h4>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#4B4B4B] whitespace-pre-line dark:text-slate-300">
                {gradeResult.sampleOutline}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );

  if (embedded) return inner;

  return (
    <div
      className={`overflow-visible rounded-2xl border-2 border-[#E5E5E5] bg-white p-3.5 sm:p-4 dark:border-slate-700 dark:bg-slate-900 ${
        examLargeDesktop ? 'lg:rounded-3xl lg:border-b-4 lg:p-6 xl:p-7' : ''
      }`}
    >
      {inner}
    </div>
  );
}
