import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lightbulb,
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

  const { statuses, answeredQuestions } = getMockQuestionAnswerStatus(exam, answers);
  const isLowTime = status === 'running' && secondsLeft < 300;
  const elapsedSeconds = MOCK_DURATION_SECONDS - secondsLeft;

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
      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${cls}`}>
        +{formatScore(pts)} / 6 điểm
      </span>
    );
  };

  // Waiting Screen before starting exam
  if (status === 'idle' || !exam) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="overflow-hidden rounded-3xl border border-rose-200/90 bg-white shadow-sm">
          <div className="border-b border-rose-100 bg-gradient-to-r from-rose-50 via-orange-50/60 to-white p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-bold text-rose-700">
              <Timer className="h-4 w-4" />
              Phòng thi thử chuẩn Ma trận V-SAT
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Đề Thi Tổng Hợp 25 Câu — 55 Phút — Thang 150 Điểm
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Khi bấm bắt đầu, hệ thống sẽ rút ngẫu nhiên một đề thi hoàn chỉnh 25 câu theo đúng cấu
              trúc kỳ thi V-SAT và kích hoạt đồng hồ đếm ngược <strong>55:00</strong>.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-sky-200/80 bg-sky-50/50 p-4">
                <p className="text-xs font-bold uppercase text-sky-700">Part 1 • Câu 1–7</p>
                <p className="mt-1 text-sm font-bold text-slate-900">7 bài Thông báo T/F</p>
                <p className="mt-1 text-xs text-slate-600">Tối đa 42 điểm (1/2/3/6 điểm mỗi câu)</p>
              </div>
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
                <p className="text-xs font-bold uppercase text-emerald-700">Part 2 • Câu 8–15</p>
                <p className="mt-1 text-sm font-bold text-slate-900">1 bài Đọc hiểu (8 câu)</p>
                <p className="mt-1 text-xs text-slate-600">Tối đa 48 điểm (2 câu T/F + 6 câu MCQ)</p>
              </div>
              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4">
                <p className="text-xs font-bold uppercase text-amber-800">Part 3 • Câu 16–20</p>
                <p className="mt-1 text-sm font-bold text-slate-900">5 bảng Nối câu 4×6</p>
                <p className="mt-1 text-xs text-slate-600">Tối đa 30 điểm (1.5 điểm mỗi cặp đúng)</p>
              </div>
              <div className="rounded-2xl border border-violet-200/80 bg-violet-50/50 p-4">
                <p className="text-xs font-bold uppercase text-violet-700">Part 4 • Câu 21–25</p>
                <p className="mt-1 text-sm font-bold text-slate-900">1 bài Điền từ (5 ô)</p>
                <p className="mt-1 text-xs text-slate-600">Tối đa 30 điểm (6 điểm mỗi ô đúng)</p>
              </div>
            </div>

            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5 text-xs text-slate-600 sm:text-sm">
                <p className="font-bold text-slate-900">Thể lệ phòng thi thực tế:</p>
                <p>
                  • Đồng hồ đếm ngược <strong>55:00</strong>, cảnh báo đỏ khi dưới 5 phút và tự
                  động nộp bài khi hết giờ.
                </p>
                <p>
                  • Chế độ tập trung: ẩn hoàn toàn nút <strong>Gợi ý</strong> và khóa thanh 4 tab
                  luyện lẻ cho tới khi nộp bài.
                </p>
              </div>

              <button
                type="button"
                onClick={onStart}
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-rose-600 px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-rose-200 transition hover:bg-rose-700 active:scale-[0.99] sm:text-base cursor-pointer"
              >
                <Rocket className="h-5 w-5" />
                🚀 Bắt đầu Thi
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isSubmitted = status === 'submitted';

  return (
    <div className="space-y-6">
      {/* Sticky Exam Control Bar */}
      <div
        className={`sticky z-20 rounded-2xl border border-rose-200/90 bg-white/95 p-3.5 shadow-md shadow-slate-200/50 backdrop-blur-md sm:p-4 ${
          isSubmitted ? 'top-[108px] sm:top-[116px]' : 'top-[66px] sm:top-[70px]'
        }`}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Timer + Progress */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!isSubmitted ? (
              <div
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold ${
                  isLowTime
                    ? 'border-red-500 bg-red-600 text-white animate-pulse'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {isLowTime ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
                <span>Còn lại: {formatTimeMMSS(secondsLeft)}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <span>Đã nộp bài • {formatScore(result?.totalScore ?? 0)} / 150 điểm</span>
              </div>
            )}

            <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              Hoàn thành: <strong>{answeredQuestions}/25</strong> câu
            </span>
          </div>

          {/* Submit button ONLY while running (no "Đề thi thử mới" mid-exam) */}
          {!isSubmitted && (
            <div className="flex flex-wrap items-center gap-2">
              {confirmSubmit ? (
                <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5">
                  <span className="text-xs font-semibold text-rose-800">
                    Còn {25 - answeredQuestions} câu chưa xong, vẫn nộp?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmSubmit(false);
                      onSubmit(false);
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Nộp ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(false)}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Làm tiếp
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 sm:text-sm cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  Nộp bài &amp; Chấm điểm
                </button>
              )}
            </div>
          )}
        </div>

        {/* Quick Question Navigator (1–25) */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Câu 1–25:
          </span>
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
                className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold transition cursor-pointer ${btnCls}`}
              >
                {qNum}
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-submission Summary & Personalized Advice Dashboard */}
      {isSubmitted && result && (
        <section className="space-y-5 rounded-3xl border border-rose-200/90 bg-white p-5 shadow-sm sm:p-7">
          {autoSubmitted && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 sm:text-sm">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              Đã hết 55 phút làm bài — Hệ thống đã tự động thu bài và chấm điểm.
            </div>
          )}

          <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                <Award className="h-4 w-4" />
                Kết quả thi thử V-SAT
              </div>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                Bảng Tổng Kết &amp; Nhận Xét Chi Tiết
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Thời gian làm bài: <strong>{formatDurationVietnamese(elapsedSeconds)}</strong>
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                  Tổng điểm thô
                </p>
                <p className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                  {formatScore(result.totalScore)}
                  <span className="text-lg font-semibold text-slate-400"> / 150</span>
                </p>
              </div>
              <div className="rounded-xl bg-rose-600 px-3 py-1.5 text-sm font-bold text-white">
                {result.overallPct}%
              </div>
            </div>
          </div>

          {/* 4-Part Breakdown Cards */}
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
              <ClipboardCheck className="h-5 w-5 text-rose-600" />
              Đánh giá chi tiết từng phần (4 Phần)
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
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
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{part.title}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          Đạt{' '}
                          <strong className="text-sm text-slate-900">
                            {formatScore(part.score)}/{part.maxScore}
                          </strong>{' '}
                          điểm ({part.pct}%)
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-3 py-0.5 text-xs font-bold ${badgeCls}`}
                      >
                        {part.label}
                      </span>
                    </div>
                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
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

          {/* Personalized Improvement Advice Box */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-amber-950 sm:text-base">
              <Lightbulb className="h-5 w-5 text-amber-600" />
              Lời khuyên cải thiện điểm số
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed text-amber-950">
              {result.adviceList.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Sparkles className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Post-submit Actions: Retry Same Exam + Generate New Exam + Review Below */}
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => jumpToQuestion(1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:text-sm cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" />
              Xem lại chi tiết 25 câu bên dưới
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onRetrySame}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100 sm:flex-initial sm:text-sm cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                🔄 Thi lại chính đề này
              </button>

              <button
                type="button"
                onClick={onNewExam}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 sm:flex-initial sm:text-sm cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                ✨ Đề thi mới
              </button>
            </div>
          </div>
        </section>
      )}

      {/* PART 1: Questions 1–7 (No hints) */}
      <section className="space-y-5">
        <div className="rounded-2xl border border-sky-200 bg-sky-50/80 px-5 py-3.5">
          <h3 className="text-base font-bold text-sky-950">
            PART 1 – Câu 1–7: Đọc thông báo / tin nhắn (True / False)
          </h3>
          <p className="text-xs text-sky-800">
            Thang điểm V-SAT: đúng 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ (tối đa 42 điểm).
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
      <section className="space-y-5">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-3.5">
          <h3 className="text-base font-bold text-emerald-950">
            PART 2 – Câu 8–15: Đọc hiểu học thuật (T/F &amp; Trắc nghiệm A/B/C/D)
          </h3>
          <p className="text-xs text-emerald-800">
            Câu 8–9 chấm theo thang 1/2/3/6 điểm; Câu 10–15 mỗi câu đúng 6 điểm (tối đa 48 điểm).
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
          isMockMode
          showHints={false}
        />
      </section>

      {/* PART 3: Questions 16–20 (No hints) */}
      <section className="space-y-5">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5">
          <h3 className="text-base font-bold text-amber-950">
            PART 3 – Câu 16–20: Nối cột Matching 4×6 (5 chuyên đề ngữ pháp – giao tiếp)
          </h3>
          <p className="text-xs text-amber-900">
            Mỗi cặp ghép đúng được 1.5 điểm, tối đa 6 điểm/câu (tổng 30 điểm).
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
      <section className="space-y-5">
        <div className="rounded-2xl border border-violet-200 bg-violet-50/80 px-5 py-3.5">
          <h3 className="text-base font-bold text-violet-950">
            PART 4 – Câu 21–25: Điền từ đoạn văn Open Cloze (ONE word)
          </h3>
          <p className="text-xs text-violet-800">
            Mỗi chỗ trống điền đúng được 6 điểm (tổng 30 điểm).
          </p>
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
