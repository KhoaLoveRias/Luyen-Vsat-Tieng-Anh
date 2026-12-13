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
  sanitizeEssayFeedbackText,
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
    const clean = sanitizeEssayFeedbackText(raw);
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
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-300'
      : wcAnalysis.status === 'over'
        ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-300'
        : wcAnalysis.status === 'under'
          ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-300'
          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';

  const textareaBorderCls =
    wcAnalysis.status === 'over'
      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 dark:border-rose-500 dark:focus:ring-rose-950/50'
      : wcAnalysis.status === 'optimal'
        ? 'border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-emerald-500 dark:focus:ring-emerald-950/50'
        : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:focus:border-blue-500 dark:focus:ring-blue-950/50';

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
      <div className="passage-paper rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
              <PenLine className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <div>
              <h2
                className={`text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base ${
                  examLargeDesktop ? 'lg:text-lg' : ''
                }`}
              >
                {item?.title || `Câu ${questionNumber} — Tự luận Nghị luận xã hội`}
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Viết 01 đoạn văn hoàn chỉnh • Vùng chuẩn 150–200 chữ • Tối đa {maxWords} chữ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {scoreBadge}
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
              NLXH • ≤ {maxWords} chữ • 30đ
            </span>
          </div>
        </div>

        {item?.instruction && (
          <p className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 text-xs font-semibold leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            {item.instruction}
          </p>
        )}

        <PassageIntro intro={item?.intro} className="mt-3 mb-0" />

        {(item?.content || item?.leadInQuote || item?.passage) && (
          <div className="mt-3 rounded-xl border border-[#E7E2D5] bg-[#FCFaf4] p-3.5 text-sm font-medium leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200">
            <p className="font-reading whitespace-pre-line">{item.content || item.leadInQuote || item.passage}</p>
          </div>
        )}

        <div
          className={`mt-3 rounded-xl border border-slate-200/80 bg-white/85 p-3.5 text-sm font-semibold leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 ${
            examLargeDesktop ? 'lg:p-4 lg:text-base' : ''
          }`}
        >
          <span className="mr-1.5 font-bold text-indigo-600 dark:text-indigo-400">
            Câu {questionNumber}.
          </span>
          <span className="whitespace-pre-line">{item?.prompt}</span>
        </div>

        <PassageNotesSection notes={item?.notes} />
      </div>

      {/* Writing Area & Live Word Counter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4 dark:border-slate-700 dark:bg-slate-900/80">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold tabular-nums transition-colors ${counterColorCls}`}
            >
              <span>Số chữ: {wordCount}/{maxWords}</span>
            </span>

            <span className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {paragraphCount <= 1 ? '01 đoạn văn' : `${paragraphCount} đoạn`}
            </span>
          </div>

          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Vùng chuẩn: <strong className="font-semibold text-emerald-600 dark:text-emerald-400">150–200 chữ</strong>
          </span>
        </div>

        <textarea
          rows={9}
          disabled={isRevealed || isGrading}
          value={essayText}
          onChange={handleTextChange}
          placeholder="Viết đoạn văn nghị luận xã hội tại đây (viết liền 01 đoạn văn duy nhất, độ dài chuẩn 150–200 chữ)..."
          aria-label="Khung viết đoạn văn Nghị luận xã hội"
          className={`w-full resize-y rounded-xl border bg-slate-50/40 p-3.5 text-sm font-medium leading-relaxed text-slate-900 transition focus:bg-white focus:outline-none disabled:cursor-default disabled:opacity-85 dark:bg-slate-950/70 dark:text-slate-100 sm:p-4 sm:text-[15px] ${textareaBorderCls}`}
        />

        <div className="mt-2.5 space-y-1.5">
          {wcAnalysis.status === 'over' && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>Vượt giới hạn 200 chữ — bắt đầu bị trừ điểm dung lượng (Hiện tại: {wordCount} chữ).</span>
            </div>
          )}

          {wcAnalysis.status === 'under' && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{wcAnalysis.message}</span>
            </div>
          )}

          {wcAnalysis.status === 'optimal' && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{wcAnalysis.message}</span>
            </div>
          )}

          {paragraphCount > 1 && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Lưu ý hình thức: Bạn đang xuống dòng tách thành {paragraphCount} đoạn. Yêu cầu chuẩn V-SAT là viết thành <strong>01 đoạn văn duy nhất</strong>.
              </span>
            </div>
          )}
        </div>

        {isGrading && !isRevealed && (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs font-semibold text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-200">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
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
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer disabled:cursor-wait disabled:opacity-65 sm:text-sm"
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

      {/* AI Grading Result Scorecard */}
      {isRevealed && gradeResult && (
        <section className="animate-result-pop space-y-4 rounded-2xl border border-blue-200 bg-blue-50/35 p-4 shadow-xs sm:p-5 dark:border-blue-800/60 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-200/70 pb-3 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                <Award className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                  Kết quả chấm Tự luận V-SAT
                </h3>
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {gradeResult.mode === 'tier1'
                    ? 'Tầng 1: Tiền kiểm tra tự động'
                    : gradeResult.gradingSource === 'ai' || gradeResult.mode === 'ai'
                      ? 'Giám khảo AI chấm bài'
                      : 'Bộ chấm dự phòng offline'}{' '}
                  • {gradeResult.wordCount ?? wordCount} chữ • {gradeResult.paragraphCount ?? paragraphCount} đoạn
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-right dark:border-blue-800/70 dark:bg-slate-800">
              <p className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
                Điểm Tự luận
              </p>
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">
                {gradeResult.totalScore}
                <span className="text-xs font-semibold text-slate-400"> / {gradeResult.maxScore || 30}đ</span>
              </p>
            </div>
          </div>

          {(gradeResult.mode === 'offline-fallback' || gradeResult.gradingSource === 'fallback') && (
            <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-800 dark:border-amber-500/50 dark:bg-amber-950/50 dark:text-amber-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-amber-900 dark:text-amber-100">
                      Đang dùng bộ chấm dự phòng offline
                    </span>
                    {gradeResult.fallbackReasonCode && (
                      <span className="rounded-md border border-amber-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:border-amber-500/50 dark:bg-slate-900 dark:text-amber-300">
                        {gradeResult.fallbackReasonCode}
                      </span>
                    )}
                  </div>
                  <p className="font-medium leading-relaxed">
                    Nguyên nhân: {sanitizeEssayFeedbackText(gradeResult.fallbackReasonVi || gradeResult.fallbackNotice)}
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
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer disabled:cursor-wait disabled:opacity-65"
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
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{sanitizeEssayFeedbackText(gradeResult.tier1Reason)}</span>
            </div>
          )}

          {gradeResult.offTopicDetected && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <p>Cảnh báo nghiêm trọng: Bài viết có dấu hiệu lạc đề</p>
                {gradeResult.offTopicReason && (
                  <p className="mt-0.5 font-medium opacity-90">
                    {sanitizeEssayFeedbackText(gradeResult.offTopicReason)}
                  </p>
                )}
              </div>
            </div>
          )}

          {gradeResult.offTypeDetected && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-500/60 dark:bg-rose-950/60 dark:text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <p>Bài viết có dấu hiệu lệch dạng đề</p>
                {gradeResult.offTypeReason && (
                  <p className="mt-0.5 font-medium opacity-90">
                    {sanitizeEssayFeedbackText(gradeResult.offTypeReason)}
                  </p>
                )}
              </div>
            </div>
          )}

          {(() => {
            const uniquePenalties = dedupePenalties(gradeResult.penaltiesApplied);
            if (uniquePenalties.length === 0 || gradeResult.tier1Blocked) return null;
            return (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-500/60 dark:bg-rose-950/50">
                <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  Lỗi trừ điểm cứng đã áp dụng
                </h4>
                <ul className="space-y-1 text-xs font-medium text-rose-700 dark:text-rose-200">
                  {uniquePenalties.map((p, idx) => (
                    <li key={idx}>• {p}</li>
                  ))}
                </ul>
              </div>
            );
          })()}

          {(() => {
            const cleanStrengths = Array.isArray(gradeResult.strengths)
              ? gradeResult.strengths.map((s) => sanitizeEssayFeedbackText(s)).filter(Boolean)
              : [];
            const cleanImprovements = Array.isArray(gradeResult.improvements)
              ? gradeResult.improvements.map((imp) => sanitizeEssayFeedbackText(imp)).filter(Boolean)
              : [];
            if (cleanStrengths.length === 0 && cleanImprovements.length === 0) return null;
            const bothPresent = cleanStrengths.length > 0 && cleanImprovements.length > 0;
            return (
              <div className={`grid gap-3 ${bothPresent ? 'sm:grid-cols-2' : ''}`}>
                {cleanStrengths.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-500/40 dark:bg-emerald-950/40">
                    <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      Điểm mạnh
                    </h4>
                    <ul className="space-y-1 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                      {cleanStrengths.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {cleanImprovements.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-500/40 dark:bg-amber-950/40">
                    <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      Góp ý cải thiện
                    </h4>
                    <ul className="space-y-1 text-xs font-medium text-amber-900 dark:text-amber-200">
                      {cleanImprovements.map((imp, idx) => (
                        <li key={idx}>• {imp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })()}

          {(() => {
            const cleanWeakPoints = Array.isArray(gradeResult.weakPoints)
              ? gradeResult.weakPoints
                  .map((wp) => ({
                    quote: String(wp?.quote || '').trim(),
                    issue: sanitizeEssayFeedbackText(wp?.issue || ''),
                    rewriteSuggestion: sanitizeEssayFeedbackText(wp?.rewriteSuggestion || ''),
                  }))
                  .filter((wp) => wp.quote || wp.issue || wp.rewriteSuggestion)
              : [];
            const cleanRewrite = sanitizeEssayFeedbackText(gradeResult.rewriteSuggestion || '');
            if (cleanWeakPoints.length === 0 && !cleanRewrite) return null;

            return (
              <div className="rounded-xl border border-indigo-200 bg-white p-3.5 dark:border-indigo-800/60 dark:bg-slate-800/90">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <PenLine className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Điểm yếu trích xuất &amp; Gợi ý viết lại sắc nét hơn
                </h4>

                {cleanWeakPoints.length > 0 ? (
                  <div className="space-y-2.5">
                    {cleanWeakPoints.map((wp, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900/70"
                      >
                        {wp.quote && (
                          <p className="italic text-slate-500 dark:text-slate-400">
                            “{wp.quote}”
                          </p>
                        )}
                        {wp.issue && (
                          <p className="mt-1 font-semibold text-rose-700 dark:text-rose-300">
                            Lỗi: {wp.issue}
                          </p>
                        )}
                        {wp.rewriteSuggestion && (
                          <p className="mt-1 font-medium text-emerald-700 dark:text-emerald-300">
                            Gợi ý viết lại: {wp.rewriteSuggestion}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    Gợi ý viết lại: {cleanRewrite}
                  </p>
                )}
              </div>
            );
          })()}
        </section>
      )}
    </div>
  );

  if (embedded) return inner;

  return (
    <div
      className={`overflow-visible rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4 dark:border-slate-800 dark:bg-slate-900 ${
        examLargeDesktop ? 'lg:p-6 xl:p-7' : ''
      }`}
    >
      {inner}
    </div>
  );
}
