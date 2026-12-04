import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  PenLine,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  computeWordCountAnalysis,
  countParagraphs,
  countVietnameseWords,
} from '../utils/essayGrader';
import { PassageIntro, PassageNotesSection } from './PassageMetaBlocks';

const PENALTY_CATEGORY_PATTERNS = [
  /lệch dạng/i,
  /lạc đề/i,
  /(?:vượt|quá).{0,20}200\s*chữ/i,
  /(?:quá ngắn|chưa đạt dung lượng|<\s*(?:60|100|130)\s*chữ)/i,
  /tách.*đoạn/i,
  /thiếu phản đề/i,
  /dẫn chứng/i,
];

function dedupePenalties(penalties) {
  if (!Array.isArray(penalties)) return [];
  const exactSeen = new Set();
  const list = [];
  for (const raw of penalties) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (exactSeen.has(key)) continue;
    exactSeen.add(key);

    const catIdx = PENALTY_CATEGORY_PATTERNS.findIndex((re) => re.test(clean));
    if (catIdx !== -1) {
      const existingIdx = list.findIndex((item) => PENALTY_CATEGORY_PATTERNS[catIdx].test(item));
      if (existingIdx !== -1) {
        if (clean.length > list[existingIdx].length) {
          list[existingIdx] = clean;
        }
        continue;
      }
    }
    list.push(clean);
  }
  return list;
}

export default function LiteratureEssayView({
  item,
  answers = {},
  isRevealed = false,
  gradeResult = null,
  isGrading = false,
  gradingStatus = '',
  isRetryingAi = false,
  onChange,
  onGradeEssay = null,
  onRetryAiGrade = null,
  embedded = false,
  embeddedInMock = false,
  examLargeDesktop = false,
  anchorId = null,
  scoreBadge = null,
  questionNumber = 21,
}) {

  const essayText = typeof answers?.text === 'string' ? answers.text : '';
  const wordCount = countVietnameseWords(essayText);
  const paragraphCount = countParagraphs(essayText);
  const wcAnalysis = computeWordCountAnalysis(wordCount);
  const maxWords = item?.maxWords || 200;
  const gradingLabel =
    gradingStatus === 'retrying'
      ? 'Đang tự động thử kết nối lại với giám khảo AI...'
      : 'Giám khảo AI đang đọc và chấm bài...';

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

  const inner = (
    <div id={anchorId || undefined} className={`space-y-4 scroll-mt-28 md:scroll-mt-36 ${examLargeDesktop ? 'lg:space-y-5' : ''}`}>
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

        {item?.instruction && (
          <p className="mt-3 rounded-xl border border-[#E7E2D5] bg-[#F7F3E9]/75 px-3 py-2 text-xs font-bold leading-relaxed text-[#57534E] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            {item.instruction}
          </p>
        )}

        <PassageIntro intro={item?.intro} className="mt-3 mb-0" />

        {(item?.content || item?.leadInQuote || item?.passage) && (
          <div className="mt-3 rounded-xl border-2 border-[#E7E2D5] bg-[#FCFaf4] p-3.5 text-sm font-medium leading-relaxed text-[#2D2A26] dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200">
            <p className="font-reading whitespace-pre-line">{item.content || item.leadInQuote || item.passage}</p>
          </div>
        )}

        <div
          className={`mt-3 rounded-xl border-2 border-[#E7E2D5] bg-white/85 p-3.5 text-sm font-bold leading-relaxed text-[#2D2A26] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 ${
            examLargeDesktop ? 'lg:p-4 lg:text-base' : ''
          }`}
        >
          <span className="mr-1.5 font-black text-[#7D43C7] dark:text-purple-300">
            Câu {questionNumber}.
          </span>
          <span className="whitespace-pre-line">{item?.prompt}</span>
        </div>

        <PassageNotesSection notes={item?.notes} />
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

        {isGrading && !isRevealed && (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border-2 border-[#CE82FF] bg-[#F9F4FF] px-3.5 py-2.5 text-xs font-extrabold text-[#6B21A8] dark:border-purple-500/50 dark:bg-purple-950/50 dark:text-purple-200">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#7D43C7]" />
            <span>{gradingLabel}</span>
          </div>
        )}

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
                  <span>{gradingLabel}</span>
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

      {/* AI Grading Result Scorecard (100% AI Grader, Rubric kept hidden under the hood) */}
      {isRevealed && gradeResult && (
        <section className="animate-result-pop space-y-4 rounded-2xl border-2 border-b-4 border-[#CE82FF] bg-[#F9F4FF] p-4 sm:p-5 dark:border-purple-500/50 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#E9D5FF] pb-3 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <div className="icon-3d flex h-10 w-10 items-center justify-center rounded-xl border-[#CE82FF] bg-white text-[#7D43C7] dark:border-purple-500/50 dark:bg-purple-950/70 dark:text-purple-300">
                <Award className="h-5 w-5" strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#4C1D95] dark:text-purple-200 sm:text-base">
                  Kết quả chấm Tự luận V-SAT
                </h3>
                <p className="text-[11px] font-bold text-[#6B21A8] dark:text-purple-300/80">
                  {gradeResult.mode === 'tier1'
                    ? 'Tầng 1: Tiền kiểm tra tự động'
                    : gradeResult.gradingSource === 'ai' || gradeResult.mode === 'ai'
                      ? 'Giám khảo AI chấm bài'
                      : 'Bộ chấm dự phòng offline'}{' '}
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

          {(gradeResult.mode === 'offline-fallback' || gradeResult.gradingSource === 'fallback') && (
            <div className="space-y-2.5 rounded-xl border-2 border-[#FFC800] bg-[#FFF8E1] p-3.5 text-xs font-bold text-[#9A5B00] dark:border-amber-500/50 dark:bg-amber-950/50 dark:text-amber-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9600]" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-[#7A4400] dark:text-amber-100">
                      Đang dùng bộ chấm dự phòng offline
                    </span>
                    {gradeResult.fallbackReasonCode && (
                      <span className="rounded-md border border-[#FFC800] bg-white px-1.5 py-0.5 font-mono text-[10px] font-black text-[#B45309] dark:border-amber-500/50 dark:bg-slate-900 dark:text-amber-300">
                        {gradeResult.fallbackReasonCode}
                      </span>
                    )}
                  </div>
                  <p className="font-semibold leading-relaxed">
                    Nguyên nhân: {gradeResult.fallbackReasonVi || gradeResult.fallbackNotice}
                  </p>
                </div>
              </div>

              {onRetryAiGrade && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    data-sound="nav"
                    disabled={isRetryingAi || isGrading}
                    onClick={onRetryAiGrade}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-purple px-3.5 text-xs font-extrabold cursor-pointer disabled:cursor-wait disabled:opacity-65"
                  >
                    {isRetryingAi ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>
                          {gradingStatus === 'retrying'
                            ? 'Đang tự động thử kết nối lại với giám khảo AI...'
                            : 'Đang chấm lại bằng AI...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Thử chấm lại bằng AI</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {gradeResult.tier1Blocked && (
            <div className="flex items-start gap-2 rounded-xl border-2 border-[#FF4B4B] bg-[#FFDFE0] p-3 text-xs font-extrabold text-[#9E1C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EA2B2B]" />
              <span>{gradeResult.tier1Reason}</span>
            </div>
          )}

          {gradeResult.offTopicDetected && (
            <div className="flex items-start gap-2 rounded-xl border-2 border-[#FF4B4B] bg-[#FFDFE0] p-3 text-xs font-extrabold text-[#9E1C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EA2B2B]" />
              <div>
                <p>Cảnh báo nghiêm trọng: Bài viết có dấu hiệu lạc đề</p>
                {gradeResult.offTopicReason && (
                  <p className="mt-0.5 font-semibold opacity-90">{gradeResult.offTopicReason}</p>
                )}
              </div>
            </div>
          )}

          {gradeResult.offTypeDetected && (
            <div className="flex items-start gap-2 rounded-xl border-2 border-[#FF4B4B] bg-[#FFDFE0] p-3 text-xs font-extrabold text-[#9E1C1C] dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EA2B2B]" />
              <div>
                <p>Bài viết có dấu hiệu lệch dạng đề</p>
                {gradeResult.offTypeReason && (
                  <p className="mt-0.5 font-semibold opacity-90">{gradeResult.offTypeReason}</p>
                )}
              </div>
            </div>
          )}

          {(() => {
            const uniquePenalties = dedupePenalties(gradeResult.penaltiesApplied);
            if (uniquePenalties.length === 0 || gradeResult.tier1Blocked) return null;
            return (
              <div className="rounded-xl border-2 border-[#FF4B4B] bg-[#FFF5F5] p-3 dark:border-rose-500/60 dark:bg-rose-950/50">
                <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#B91C1C] dark:text-rose-300">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#EA2B2B]" />
                  Lỗi trừ điểm cứng đã áp dụng
                </h4>
                <ul className="space-y-1 text-xs font-bold text-[#9E1C1C] dark:text-rose-200">
                  {uniquePenalties.map((p, idx) => (
                    <li key={idx}>• {p}</li>
                  ))}
                </ul>
              </div>
            );
          })()}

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

          {((Array.isArray(gradeResult.weakPoints) && gradeResult.weakPoints.length > 0) ||
            gradeResult.rewriteSuggestion) && (
            <div className="rounded-xl border-2 border-[#CE82FF] bg-white p-3.5 dark:border-purple-500/50 dark:bg-slate-800/90">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-black text-[#6B21A8] dark:text-purple-300">
                <PenLine className="h-4 w-4 text-[#7D43C7]" />
                Điểm yếu trích xuất &amp; Gợi ý viết lại sắc nét hơn
              </h4>

              {Array.isArray(gradeResult.weakPoints) && gradeResult.weakPoints.length > 0 ? (
                <div className="space-y-2.5">
                  {gradeResult.weakPoints.map((wp, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#E9D5FF] bg-[#FAF5FF] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900/70"
                    >
                      {wp.quote && (
                        <p className="italic text-[#64748B] dark:text-slate-400">
                          “{wp.quote}”
                        </p>
                      )}
                      {wp.issue && (
                        <p className="mt-1 font-bold text-[#B91C1C] dark:text-rose-300">
                          Lỗi: {wp.issue}
                        </p>
                      )}
                      {wp.rewriteSuggestion && (
                        <p className="mt-1 font-semibold text-[#2B6600] dark:text-emerald-300">
                          Gợi ý viết lại: {wp.rewriteSuggestion}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs font-semibold text-[#2B6600] dark:text-emerald-300">
                  Gợi ý viết lại: {gradeResult.rewriteSuggestion}
                </p>
              )}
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
