import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lightbulb,
  Loader2,
  Rocket,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Timer,
} from 'lucide-react';
import Part1View from './Part1View';
import Part2View from './Part2View';
import Part3View from './Part3View';
import Part4View from './Part4View';
import { formatTimeMMSS } from './Header';
import {
  MOCK_DURATION_SECONDS,
  formatScore,
  getMockQuestionAnswerStatus,
} from '../utils/mockExam';
import { exportMockExamToPdf } from '../utils/exportMockPdf';

const QUESTION_NUMBERS = Array.from({ length: 25 }, (_, i) => i + 1);

function formatDurationVietnamese(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

export default function MockExamView({
  status,
  exam,
  attempt = 0,
  answers,
  secondsLeft,
  result,
  autoSubmitted,
  onStart,
  onRetrySame,
  onNewExam,
  onChangeAnswers,
  onSubmit,
}) {
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const { statuses, answeredQuestions } = getMockQuestionAnswerStatus(exam, answers);
  const isLowTime = status === 'running' && secondsLeft < 300;
  const elapsedSeconds = MOCK_DURATION_SECONDS - secondsLeft;

  const handleExportPdf = async () => {
    if (isExportingPdf || !exam || !result) return;
    setPdfError('');
    setIsExportingPdf(true);
    try {
      await exportMockExamToPdf({ exam, answers, result, elapsedSeconds });
    } catch {
      setPdfError('Không thể tạo file PDF lúc này. Bạn thử lại giúp mình nhé!');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const jumpToQuestion = (qNum) => {
    const el = document.getElementById(`mock-q-${qNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderScoreBadge = (qNum) => {
    if (status !== 'submitted' || !result) return null;
    const pts = result.questionScores[qNum] ?? 0;
    const cls =
      pts === 6
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : pts > 0
          ? 'bg-amber-100 text-amber-800 border-amber-200'
          : 'bg-rose-100 text-rose-800 border-rose-200';
    return (
      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${cls}`}>
        +{formatScore(pts)}/6đ
      </span>
    );
  };

  // Waiting Screen before starting exam
  if (status === 'idle' || !exam) {
    return (
      <div className="overflow-hidden rounded-2xl border border-rose-200/90 bg-white shadow-xs">
        <div className="border-b border-rose-100 bg-gradient-to-r from-rose-50 via-orange-50/50 to-white p-4 sm:p-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
            <Timer className="h-3.5 w-3.5" />
            Phòng thi thử chuẩn Ma trận V-SAT
          </div>
          <h2 className="mt-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Đề Thi Tổng Hợp 25 Câu • 55 Phút • 150 Điểm
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Hệ thống sẽ rút ngẫu nhiên một đề 25 câu chuẩn cấu trúc V-SAT và bật đồng hồ đếm ngược{' '}
            <strong>55:00</strong>.
          </p>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-3">
              <p className="text-[11px] font-bold uppercase text-sky-700">Part 1 • Câu 1–7</p>
              <p className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm">7 bài Thông báo</p>
              <p className="text-[11px] text-slate-600">Tối đa 42 điểm</p>
            </div>
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
              <p className="text-[11px] font-bold uppercase text-emerald-700">Part 2 • Câu 8–15</p>
              <p className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm">Đọc hiểu 8 câu</p>
              <p className="text-[11px] text-slate-600">Tối đa 48 điểm</p>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3">
              <p className="text-[11px] font-bold uppercase text-amber-800">Part 3 • Câu 16–20</p>
              <p className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm">5 bảng Nối câu</p>
              <p className="text-[11px] text-slate-600">Tối đa 30 điểm</p>
            </div>
            <div className="rounded-xl border border-violet-200/80 bg-violet-50/50 p-3">
              <p className="text-[11px] font-bold uppercase text-violet-700">Part 4 • Câu 21–25</p>
              <p className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm">Điền từ 5 ô</p>
              <p className="text-[11px] text-slate-600">Tối đa 30 điểm</p>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 sm:flex-row sm:items-center">
            <div className="space-y-1 text-xs text-slate-600">
              <p className="font-bold text-slate-900">Chế độ phòng thi tập trung:</p>
              <p>• Ẩn nút Gợi ý &amp; khóa Menu chuyển tab trong suốt 55 phút làm bài.</p>
              <p>• Cảnh báo đỏ dưới 5 phút và tự động thu bài khi hết giờ.</p>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-rose-200 transition hover:bg-rose-700 active:scale-[0.98] cursor-pointer"
            >
              <Rocket className="h-4 w-4" />
              <span>🚀 Bắt đầu Thi</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isSubmitted = status === 'submitted';

  return (
    <div className="space-y-4">
      {/* Compact Sticky Exam Control Bar */}
      <div className="sticky top-[52px] z-20 rounded-xl border border-rose-200/90 bg-white/95 p-2.5 shadow-sm backdrop-blur-md sm:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!isSubmitted ? (
              <div
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold ${
                  isLowTime
                    ? 'border-red-500 bg-red-600 text-white animate-pulse'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {isLowTime ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                <span>{formatTimeMMSS(secondsLeft)}</span>
              </div>
            ) : (
              <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{formatScore(result?.totalScore ?? 0)} / 150 điểm</span>
              </div>
            )}

            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
              <strong>{answeredQuestions}/25</strong> câu
            </span>
          </div>

          {!isSubmitted && (
            <div className="flex flex-wrap items-center gap-1.5">
              {confirmSubmit ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1">
                  <span className="text-[11px] font-semibold text-rose-800">
                    Còn {25 - answeredQuestions} câu, vẫn nộp?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmSubmit(false);
                      onSubmit(false);
                    }}
                    className="h-7 rounded-md bg-rose-600 px-2.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Nộp ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(false)}
                    className="h-7 rounded-md bg-white px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (answeredQuestions < 25) {
                      setConfirmSubmit(true);
                    } else {
                      onSubmit(false);
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 sm:text-[13px] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Nộp bài</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Compact Quick Question Navigator (1–25) */}
        <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
          {QUESTION_NUMBERS.map((qNum) => {
            let btnCls = 'border-slate-200 bg-slate-50 text-slate-600 hover:border-rose-300';
            if (!isSubmitted) {
              if (statuses[qNum] === 'done') {
                btnCls = 'border-rose-600 bg-rose-600 text-white';
              } else if (statuses[qNum] === 'partial') {
                btnCls = 'border-amber-300 bg-amber-100 text-amber-900';
              }
            } else if (result) {
              const pts = result.questionScores[qNum] ?? 0;
              if (pts === 6) {
                btnCls = 'border-emerald-600 bg-emerald-600 text-white';
              } else if (pts > 0) {
                btnCls = 'border-amber-400 bg-amber-100 text-amber-900';
              } else {
                btnCls = 'border-rose-400 bg-rose-100 text-rose-800';
              }
            }

            return (
              <button
                key={qNum}
                type="button"
                onClick={() => jumpToQuestion(qNum)}
                title={`Đi tới Câu ${qNum}`}
                className={`flex h-6 w-6 items-center justify-center rounded-md border text-[11px] font-bold transition cursor-pointer ${btnCls}`}
              >
                {qNum}
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-submission Summary Dashboard */}
      {isSubmitted && result && (
        <section className="space-y-4 rounded-2xl border border-rose-200/90 bg-white p-4 shadow-xs sm:p-5">
          {autoSubmitted && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              Đã hết 55 phút làm bài — Hệ thống đã tự động thu bài và chấm điểm.
            </div>
          )}

          <div className="space-y-3 border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                <Award className="h-3.5 w-3.5" />
                <span>Kết quả thi thử V-SAT</span>
              </div>

              <button
                type="button"
                disabled={isExportingPdf}
                onClick={handleExportPdf}
                title="Tải đề thi thử 25 câu và đáp án chi tiết dạng PDF"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-wait disabled:opacity-60 cursor-pointer"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-600" />
                    <span>Đang tạo PDF...</span>
                  </>
                ) : (
                  <span>📄 Xuất PDF</span>
                )}
              </button>
            </div>

            {pdfError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {pdfError}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                  Bảng Tổng Kết &amp; Đánh Giá
                </h2>
                <p className="text-xs text-slate-500">
                  Thời gian làm bài: <strong>{formatDurationVietnamese(elapsedSeconds)}</strong>
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-rose-700">
                    Tổng điểm
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900">
                    {formatScore(result.totalScore)}
                    <span className="text-sm font-semibold text-slate-400"> / 150</span>
                  </p>
                </div>
                <div className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                  {result.overallPct}%
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900 sm:text-sm">
              <ClipboardCheck className="h-4 w-4 text-rose-600" />
              Chi tiết 4 Phần
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {result.partBreakdown.map((part) => {
                const badgeCls =
                  part.tier === 'good'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : part.tier === 'fair'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-rose-100 text-rose-800 border-rose-200';
                const barCls =
                  part.tier === 'good'
                    ? 'bg-emerald-500'
                    : part.tier === 'fair'
                      ? 'bg-amber-500'
                      : 'bg-rose-500';

                return (
                  <div
                    key={part.key}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900 sm:text-sm">{part.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          <strong>
                            {formatScore(part.score)}/{part.maxScore}
                          </strong>{' '}
                          điểm ({part.pct}%)
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${badgeCls}`}
                      >
                        {part.label}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barCls}`}
                        style={{ width: `${part.pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
            <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-950 sm:text-sm">
              <Lightbulb className="h-4 w-4 text-amber-600" />
              Gợi ý cải thiện
            </h3>
            <ul className="space-y-1 text-xs leading-relaxed text-amber-950 sm:text-[13px]">
              {result.adviceList.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => jumpToQuestion(1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              Xem lại bài làm
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRetrySame}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-800 transition hover:bg-rose-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                🔄 Thi lại đề này
              </button>

              <button
                type="button"
                onClick={onNewExam}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-rose-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                ✨ Đề thi mới
              </button>
            </div>
          </div>
        </section>
      )}

      {/* PART 1: Questions 1–7 (No hints) */}
      <section className="space-y-3">
        <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5">
          <h3 className="text-xs font-bold text-sky-950 sm:text-sm">
            PART 1 – Câu 1–7: Đọc thông báo / tin nhắn (True / False)
          </h3>
          <p className="text-[11px] text-sky-800">
            Thang điểm: 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ (tối đa 42đ).
          </p>
        </div>

        {exam.part1Items.map((item, idx) => (
          <Part1View
            key={`${exam.id}-${attempt}-p1-${idx}`}
            item={item}
            answers={answers.part1[idx] || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part1Grades?.[idx] ?? null}
            onChange={(nextAns) =>
              onChangeAnswers({
                ...answers,
                part1: { ...answers.part1, [idx]: nextAns },
              })
            }
            questionNumber={idx + 1}
            anchorId={`mock-q-${idx + 1}`}
            scoreBadge={renderScoreBadge(idx + 1)}
            showHints={false}
          />
        ))}
      </section>

      {/* PART 2: Questions 8–15 (No hints) */}
      <section className="space-y-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5">
          <h3 className="text-xs font-bold text-emerald-950 sm:text-sm">
            PART 2 – Câu 8–15: Đọc hiểu học thuật (T/F &amp; Trắc nghiệm A/B/C/D)
          </h3>
          <p className="text-[11px] text-emerald-800">
            Câu 8–9 theo thang 1/2/3/6đ; Câu 10–15 mỗi câu 6đ (tối đa 48đ).
          </p>
        </div>

        <Part2View
          key={`${exam.id}-${attempt}-p2`}
          item={exam.part2Item}
          answers={answers.part2}
          isRevealed={isSubmitted}
          gradeResult={result?.part2Grade ?? null}
          onChange={(nextAns) =>
            onChangeAnswers({
              ...answers,
              part2: nextAns,
            })
          }
          anchorPrefix="mock-q-"
          questionScores={result?.questionScores ?? null}
          showHints={false}
        />
      </section>

      {/* PART 3: Questions 16–20 (No hints) */}
      <section className="space-y-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5">
          <h3 className="text-xs font-bold text-amber-950 sm:text-sm">
            PART 3 – Câu 16–20: Nối cột Matching 4×6
          </h3>
          <p className="text-[11px] text-amber-900">
            Mỗi cặp ghép đúng = 1.5đ, tối đa 6đ/câu (tổng 30đ).
          </p>
        </div>

        {exam.part3Items.map((item, idx) => (
          <Part3View
            key={`${exam.id}-${attempt}-p3-${idx}`}
            item={item}
            answers={answers.part3[idx] || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part3Grades?.[idx] ?? null}
            onChange={(nextAns) =>
              onChangeAnswers({
                ...answers,
                part3: { ...answers.part3, [idx]: nextAns },
              })
            }
            questionNumber={16 + idx}
            anchorId={`mock-q-${16 + idx}`}
            scoreBadge={renderScoreBadge(16 + idx)}
            showHints={false}
          />
        ))}
      </section>

      {/* PART 4: Questions 21–25 (No hints) */}
      <section className="space-y-3">
        <div className="rounded-xl border border-violet-200 bg-violet-50/80 px-3.5 py-2.5">
          <h3 className="text-xs font-bold text-violet-950 sm:text-sm">
            PART 4 – Câu 21–25: Điền từ đoạn văn Open Cloze (ONE word)
          </h3>
          <p className="text-[11px] text-violet-800">Mỗi ô đúng = 6đ (tổng 30đ).</p>
        </div>

        <Part4View
          key={`${exam.id}-${attempt}-p4`}
          item={exam.part4Item}
          answers={answers.part4}
          isRevealed={isSubmitted}
          gradeResult={result?.part4Grade ?? null}
          onChange={(nextAns) =>
            onChangeAnswers({
              ...answers,
              part4: nextAns,
            })
          }
          startNumber={21}
          anchorPrefix="mock-q-"
          questionScores={result?.questionScores ?? null}
          showHints={false}
        />
      </section>
    </div>
  );
}
