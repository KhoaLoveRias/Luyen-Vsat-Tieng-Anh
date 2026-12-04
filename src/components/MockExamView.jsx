import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  Lightbulb,
  Loader2,
  LogOut,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { playLockThudSound } from '../utils/sound';
import { sanitizeEssayFeedbackText } from '../utils/essayGrader';
import Part1View from './Part1View';
import Part2View from './Part2View';
import Part3View from './Part3View';
import Part4View from './Part4View';
import { formatTimeMMSS } from './Header';
import {
  MOCK_DURATION_SECONDS,
  convertVsatToScale30,
  formatScore,
  getMockQuestionAnswerStatus,
} from '../utils/mockExam';
import { exportMockExamToPdf } from '../utils/exportMockPdf';
import { useCountUp } from '../utils/useCountUp';

const DEFAULT_QUESTION_NUMBERS = Array.from({ length: 25 }, (_, i) => i + 1);

function formatDurationVietnamese(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

export default function MockExamView({
  isExamStarted = false,
  status = 'idle',
  exam = null,
  attempt = 0,
  answers = {},
  secondsLeft = MOCK_DURATION_SECONDS,
  result = null,
  autoSubmitted = false,
  isSubmittingMock = false,
  essayGradingStatus = '',
  isRetryingEssay = false,
  availableExams = [],
  selectedExamId = '',
  onSelectExamId = null,
  onStart,
  onRetrySame,
  onNewExam,
  onExit,
  onBack = null,
  onChangeAnswers,
  onSubmit,
  onRetryAiEssay = null,
  subjectConfig = null,
  displayName = 'Bạn',
}) {
  const partMeta = subjectConfig?.partMeta;
  const subjectName = subjectConfig?.name || 'V-SAT';
  const isLiterature = subjectConfig?.id === 'literature' || exam?.subjectId === 'literature';
  const totalQuestions = exam?.totalQuestions || subjectConfig?.mockQuestionCount || (isLiterature ? 21 : 25);
  const totalDurationSeconds = exam?.durationSeconds || subjectConfig?.mockDurationSeconds || MOCK_DURATION_SECONDS;
  const durationMinutes = Math.round(totalDurationSeconds / 60);
  const questionNumbers = Array.from({ length: totalQuestions }, (_, i) => i + 1);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(1);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showScale30Inline, setShowScale30Inline] = useState(false);
  const [isMobileBarOpen, setIsMobileBarOpen] = useState(false);

  useEffect(() => {
    setConfirmExit(false);
    setConfirmSubmit(false);
    setIsMobileBarOpen(false);
    if (status !== 'submitted') {
      setShowConvertModal(false);
      setShowScale30Inline(false);
    }
  }, [status, exam?.id, attempt]);

  useEffect(() => {
    setActiveQuestion(1);
    setPdfError('');
  }, [exam?.id, attempt]);

  useEffect(() => {
    if (!isMobileBarOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileBarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileBarOpen]);

  useEffect(() => {
    if (!showConvertModal) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowConvertModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showConvertModal]);

  const safeSecondsLeft = Number.isFinite(secondsLeft) ? secondsLeft : totalDurationSeconds;
  const { statuses, answeredQuestions } = getMockQuestionAnswerStatus(exam, answers);
  const isLowTime = status === 'running' && safeSecondsLeft < 300;
  const elapsedSeconds = Math.max(0, totalDurationSeconds - safeSecondsLeft);

  const isSubmitted = status === 'submitted';
  const convertedScore =
    isSubmitted && result ? convertVsatToScale30(result.totalScore) : null;
  const animatedTotalScore = useCountUp(isSubmitted && result ? result.totalScore : 0, {
    duration: 600,
    decimals: result && !Number.isInteger(result.totalScore) ? 1 : 0,
    enabled: Boolean(isSubmitted && result),
  });

  const hasBankData = Array.isArray(availableExams) && availableExams.length > 0;

  const part1Items = exam?.part1Items || [];
  const part2Clusters = exam?.part2Clusters || [];
  const part3Items = exam?.part3Items || [];
  const hasExamItems = Boolean(
    exam &&
      (part1Items.length > 0 ||
        exam.part2Item ||
        part2Clusters.length > 0 ||
        part3Items.length > 0 ||
        exam.part4Item)
  );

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
    setActiveQuestion(qNum);
    setIsMobileBarOpen(false);
    const el = document.getElementById(`mock-q-${qNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderScoreBadge = (qNum) => {
    if (status !== 'submitted' || !result) return null;
    const pts = result?.questionScores?.[qNum] ?? 0;
    const maxPts = isLiterature && qNum === 21 ? 30 : 6;
    const cls =
      pts >= maxPts * 0.8
        ? 'bg-[#D7FFB8] text-[#46A302] border-[#89E219]'
        : pts > 0
          ? 'bg-[#FFF0CC] text-[#B86800] border-[#FFC800]'
          : 'bg-[#FFDFE0] text-[#EA2B2B] border-[#FF9E9E]';
    return (
      <span className={`rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold ${cls}`}>
        +{formatScore(pts)}/{maxPts}đ
      </span>
    );
  };

  if (!hasBankData || (isExamStarted && status !== 'idle' && !hasExamItems)) {
    const handleFallbackBack = onBack || onExit;
    return (
      <div className="card-3d mx-auto max-w-xl rounded-3xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFC800] bg-[#FFF0CC] text-[#CC7700] icon-3d">
          <AlertCircle className="h-7 w-7" strokeWidth={2.5} />
        </div>
        <h2 className="text-base font-black text-[#3C3C3C] sm:text-lg">
          Hiện chưa có đề thi cho môn {subjectName}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs font-semibold leading-relaxed text-[#777777] sm:text-sm">
          Bộ đề mới sẽ sớm được cập nhật. Bạn hãy quay lại sau nhé!
        </p>
        {handleFallbackBack && (
          <button
            type="button"
            data-sound="back"
            onClick={handleFallbackBack}
            className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-white px-4 text-xs font-extrabold text-[#3C3C3C] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
            <span>Quay lại</span>
          </button>
        )}
      </div>
    );
  }

  // Waiting Screen before starting exam
  if (!isExamStarted || status === 'idle' || !exam) {
    return (
      <div className="card-3d mx-auto max-w-3xl overflow-hidden rounded-2xl">
        <div className="border-b-2 border-[#E5E5E5] bg-[#FFF5F5] p-4 sm:p-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FF9E9E] bg-white px-3 py-0.5 text-[11px] font-extrabold text-[#EA2B2B]">
            <Timer className="h-3.5 w-3.5" />
            Phòng thi thử chuẩn Ma trận V-SAT {subjectConfig ? `• ${subjectName}` : ''}
          </div>
          <h2 className="mt-2.5 text-lg font-black tracking-tight text-[#3C3C3C] sm:text-xl">
            {partMeta?.mock?.waitingHeadline ||
              `Đề Thi Tổng Hợp ${totalQuestions} Câu • ${durationMinutes} Phút • 150 Điểm`}
          </h2>
          <p className="mt-1 text-xs font-semibold leading-relaxed text-[#777777] sm:text-sm">
            {partMeta?.mock?.waitingDesc || (
              <>
                Hệ thống sẽ rút ngẫu nhiên một đề {totalQuestions} câu chuẩn cấu trúc V-SAT và bật đồng hồ đếm ngược{' '}
                <strong>{durationMinutes}:00</strong>.
              </>
            )}
          </p>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border-2 border-[#84D8FF] bg-[#EAF7FF] p-3">
              <p className="text-[11px] font-extrabold uppercase text-[#1899D6]">
                {partMeta?.part1?.waitingRange || 'Part 1 • Câu 1–7'}
              </p>
              <p className="mt-0.5 text-xs font-black text-[#3C3C3C] sm:text-sm">
                {partMeta?.part1?.waitingTitle || '7 bài Thông báo'}
              </p>
              <p className="text-[11px] font-bold text-[#777777]">
                {partMeta?.part1?.waitingPoints || 'Tối đa 42 điểm'}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#89E219] bg-[#F1FBE8] p-3">
              <p className="text-[11px] font-extrabold uppercase text-[#46A302]">
                {partMeta?.part2?.waitingRange || 'Part 2 • Câu 8–15'}
              </p>
              <p className="mt-0.5 text-xs font-black text-[#3C3C3C] sm:text-sm">
                {partMeta?.part2?.waitingTitle || 'Đọc hiểu 8 câu'}
              </p>
              <p className="text-[11px] font-bold text-[#777777]">
                {partMeta?.part2?.waitingPoints || 'Tối đa 48 điểm'}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#FFC800] bg-[#FFF8E1] p-3">
              <p className="text-[11px] font-extrabold uppercase text-[#CC7700]">
                {partMeta?.part3?.waitingRange || 'Part 3 • Câu 16–20'}
              </p>
              <p className="mt-0.5 text-xs font-black text-[#3C3C3C] sm:text-sm">
                {partMeta?.part3?.waitingTitle || '5 bảng Nối câu'}
              </p>
              <p className="text-[11px] font-bold text-[#777777]">
                {partMeta?.part3?.waitingPoints || 'Tối đa 30 điểm'}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#CE82FF] bg-[#F9F4FF] p-3">
              <p className="text-[11px] font-extrabold uppercase text-[#7D43C7]">
                {partMeta?.part4?.waitingRange || 'Part 4 • Câu 21–25'}
              </p>
              <p className="mt-0.5 text-xs font-black text-[#3C3C3C] sm:text-sm">
                {partMeta?.part4?.waitingTitle || 'Điền từ 5 ô'}
              </p>
              <p className="text-[11px] font-bold text-[#777777]">
                {partMeta?.part4?.waitingPoints || 'Tối đa 30 điểm'}
              </p>
            </div>
          </div>

          {availableExams.length > 0 && onSelectExamId && (
            <div className="rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-700 dark:bg-slate-800/80">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-black text-[#3C3C3C] dark:text-slate-100">
                    Chọn đề thi thử ({availableExams.length} đề sẵn sàng)
                  </p>
                  <p className="text-[11px] font-semibold text-[#777777] dark:text-slate-400">
                    Làm trọn vẹn đề thi gốc hoặc để hệ thống chọn ngẫu nhiên.
                  </p>
                </div>

                <select
                  value={selectedExamId}
                  onChange={(e) => onSelectExamId(e.target.value)}
                  aria-label={`Chọn đề thi thử ${subjectName}`}
                  className="h-9 rounded-xl border-2 border-[#CBD5E1] bg-white px-3 text-xs font-extrabold text-[#3C3C3C] focus:border-[#1CB0F6] focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">Ngẫu nhiên trong {availableExams.length} đề</option>
                  {availableExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.code} — {ex.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-3.5 sm:flex-row sm:items-center">
            <div className="space-y-1 text-xs font-semibold text-[#555555]">
              <p className="font-black text-[#3C3C3C]">Chế độ phòng thi tập trung:</p>
              <p>• Khóa Menu chuyển tab trong suốt {durationMinutes} phút làm bài.</p>
              <p>• Cảnh báo đỏ dưới 5 phút và tự động thu bài khi hết giờ.</p>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-green px-5 text-sm cursor-pointer"
            >
              <Rocket className="h-4 w-4" strokeWidth={2.5} />
              <span>Bắt đầu làm bài</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getQuestionBtnVisual = (qNum) => {
    const isActive = qNum === activeQuestion;
    let btnCls =
      'border-[#E5E5E5] bg-white text-[#777777] hover:border-[#84D8FF] hover:bg-[#EAF7FF]';
    let badgeType = null;

    if (!isSubmitted) {
      if (isActive) {
        btnCls = 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]';
      } else if (statuses[qNum] === 'done') {
        btnCls = 'border-[#1899D6] bg-[#1CB0F6] text-white';
      } else if (statuses[qNum] === 'partial') {
        btnCls = 'border-[#E58600] bg-[#FFF0CC] text-[#B86800]';
      }
    } else if (result) {
      const pts = result.questionScores[qNum] ?? 0;
      const maxPts = isLiterature && qNum === 21 ? 30 : 6;
      if (pts >= maxPts * 0.8) {
        btnCls = 'border-[#46A302] bg-[#58CC02] text-white';
        badgeType = 'check';
      } else if (pts > 0) {
        btnCls = 'border-[#E58600] bg-[#FF9600] text-white';
      } else {
        btnCls = 'border-[#EA2B2B] bg-[#FF4B4B] text-white';
        badgeType = 'cross';
      }
    }

    return { btnCls, badgeType };
  };

  const mobileControlBarContent = (
    <>
      {/* Top Metrics Strip: Điểm số, Tiến độ, Thời gian + Nút Nộp bài */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 grid-cols-3 gap-2">
          {/* Điểm số (Orange #FF9600) */}
          <div className="flex flex-col justify-center gap-0.5 rounded-xl border-2 border-[#E5E5E5] bg-white px-2 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-1 sm:px-2.5 sm:py-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#CC7700]">
              <Trophy className="h-3 w-3 shrink-0 text-[#FF9600]" />
              <span className="truncate">Điểm số</span>
            </span>
            <span className="text-[11px] font-black tabular-nums text-[#3C3C3C]">
              {isSubmitted ? `${formatScore(result?.totalScore ?? 0)}/150` : '0/150'}
            </span>
          </div>

          {/* Tiến độ (Green #58CC02) */}
          <div className="flex flex-col justify-center gap-1 rounded-xl border-2 border-[#E5E5E5] bg-white px-2.5 py-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-extrabold uppercase text-[#46A302]">Tiến độ</span>
              <span className="text-[11px] font-black text-[#3C3C3C]">
                {answeredQuestions}/{totalQuestions}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#E5E5E5] dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.round((answeredQuestions / totalQuestions) * 100))}%` }}
              />
            </div>
          </div>

          {/* Thời gian (Blue #1CB0F6 / Coral #FF4B4B when low) */}
          <div
            className={`flex items-center justify-between gap-1 rounded-xl border-2 px-2.5 py-2 ${
              isLowTime
                ? 'border-[#FF4B4B] bg-[#FFF5F5] animate-pulse'
                : 'border-[#E5E5E5] bg-white'
            }`}
          >
            <span
              className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold uppercase ${
                isLowTime ? 'text-[#EA2B2B]' : 'text-[#1899D6]'
              }`}
            >
              <Clock className="h-3 w-3" />
              Thời gian
            </span>
            <span
              className={`text-[11px] font-black ${
                isLowTime ? 'text-[#EA2B2B]' : 'text-[#3C3C3C]'
              }`}
            >
              {isSubmitted ? 'Đã nộp' : formatTimeMMSS(safeSecondsLeft)}
            </span>
          </div>
        </div>

        {!isSubmitted && (
          <div className="flex shrink-0 items-center justify-end gap-1.5">
            {confirmSubmit ? (
              <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-2.5 py-1.5">
                <span className="text-[11px] font-extrabold text-[#EA2B2B]">
                  Còn {totalQuestions - answeredQuestions} câu, nộp?
                </span>
                <button
                  type="button"
                  data-sound="none"
                  onClick={() => {
                    setConfirmSubmit(false);
                    setIsMobileBarOpen(false);
                    onSubmit(false);
                  }}
                  className="h-7 rounded-lg btn-3d btn-3d-coral px-2.5 text-xs cursor-pointer"
                >
                  Nộp ngay
                </button>
                <button
                  type="button"
                  data-sound="back"
                  onClick={() => setConfirmSubmit(false)}
                  className="h-7 rounded-lg btn-3d btn-3d-white px-2 text-xs cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-sound="none"
                disabled={isSubmittingMock}
                onClick={() => {
                  if (answeredQuestions < totalQuestions) {
                    playLockThudSound();
                    setConfirmSubmit(true);
                  } else {
                    setIsMobileBarOpen(false);
                    onSubmit(false);
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl btn-3d btn-3d-green px-4 text-xs sm:text-[13px] cursor-pointer disabled:cursor-wait disabled:opacity-65"
              >
                {isSubmittingMock ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang chấm...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Nộp bài</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Question Tactile 3D Strip (Mobile/Tablet) */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t-2 border-[#F0F0F0] pt-2.5">
        {questionNumbers.map((qNum) => {
          const { btnCls, badgeType } = getQuestionBtnVisual(qNum);

          return (
            <button
              key={qNum}
              type="button"
              data-sound="tick"
              onClick={() => jumpToQuestion(qNum)}
              title={`Đi tới Câu ${qNum}`}
              className={`relative flex h-8 w-8 items-center justify-center rounded-xl border-2 border-b-4 text-xs font-extrabold transition-all active:translate-y-[2px] active:border-b-2 cursor-pointer ${btnCls}`}
            >
              <span>{qNum}</span>
              {badgeType === 'check' && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#46A302] text-white"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
              {badgeType === 'cross' && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#EA2B2B] text-white"
                >
                  <X className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );

  return (
    <div className="space-y-4">
      {/* Mobile (< 768px) Backdrop when Collapsible Exam Control Bar is open */}
      {isMobileBarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsMobileBarOpen(false)}
          className="fixed inset-0 top-[calc(61px+env(safe-area-inset-top))] sm:top-[calc(69px+env(safe-area-inset-top))] z-20 bg-slate-900/25 backdrop-blur-[1.5px] md:hidden"
        />
      )}

      {/* Mobile (< 768px) Collapsible Slide-Down Exam Control Bar with Pill Arrow Handle */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(61px+env(safe-area-inset-top))] sm:top-[calc(69px+env(safe-area-inset-top))] z-30 md:hidden">
        <div
          className={`pointer-events-auto grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
            isMobileBarOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="max-h-[calc(100dvh-115px)] overflow-y-auto rounded-b-2xl border-x-2 border-b-2 border-[#E5E5E5] bg-white/95 p-3 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
              {mobileControlBarContent}
            </div>
          </div>
        </div>

        <div className="pointer-events-none flex justify-center">
          <button
            type="button"
            data-sound="tick"
            onClick={() => setIsMobileBarOpen((prev) => !prev)}
            aria-expanded={isMobileBarOpen}
            aria-label={isMobileBarOpen ? 'Thu gọn bảng điều khiển thi' : 'Mở bảng điều khiển thi'}
            className="pointer-events-auto inline-flex min-h-[28px] min-w-[52px] items-center justify-center rounded-b-2xl border-2 border-t-0 border-[#CBD5E1] bg-white/95 px-4 py-1 text-[#475569] shadow-md backdrop-blur-md transition-colors hover:bg-[#F8FAFC] active:bg-[#EAF7FF] dark:border-slate-600 dark:bg-slate-900/95 dark:text-slate-200 cursor-pointer"
          >
            <ChevronDown
              className={`h-4 w-4 stroke-[2.75] transition-transform duration-300 ease-in-out ${
                isMobileBarOpen ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Tablet (768px - 1023px) Sticky Top Exam Control Bar */}
      <div className="hidden md:block lg:hidden sticky top-[68px] z-20 rounded-2xl border-2 border-[#E5E5E5] bg-white/95 p-3 shadow-sm backdrop-blur-md">
        {mobileControlBarContent}
      </div>

      {/* Main 2-Area Grid on PC/Laptop: Left = Full Exam, Right = Sticky Control Card */}
      <div className="grid grid-cols-1 gap-6 pt-7 md:pt-0 items-start lg:grid-cols-12 lg:items-start lg:gap-7">
        <div className="space-y-4 lg:space-y-7 lg:col-span-9 xl:col-span-9">

      {isSubmittingMock && isLiterature && (
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#CE82FF] bg-[#F9F4FF] px-4 py-3 text-xs font-extrabold text-[#6B21A8] shadow-sm dark:border-purple-500/50 dark:bg-purple-950/50 dark:text-purple-200 sm:text-sm">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#7D43C7]" />
          <span>
            {essayGradingStatus === 'retrying'
              ? 'Đang tự động thử kết nối lại với giám khảo AI...'
              : 'Giám khảo AI đang đọc và chấm bài...'}
          </span>
        </div>
      )}

      {/* Post-submission Summary Dashboard */}
      {isSubmitted && result && (
        <section className="card-3d animate-result-pop space-y-4 rounded-2xl p-4 sm:p-5 lg:space-y-5 lg:rounded-3xl lg:p-6 xl:p-7">
          {autoSubmitted && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#FFC800] bg-[#FFF4CC] px-3 py-2 text-xs font-extrabold text-[#B45309]">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#E58600]" />
              Đã hết {durationMinutes} phút làm bài — Hệ thống đã tự động thu bài và chấm điểm.
            </div>
          )}

          {isLiterature &&
            result.part4Grade &&
            (result.part4Grade.mode === 'offline-fallback' ||
              result.part4Grade.gradingSource === 'fallback') && (
              <div className="flex flex-col gap-2.5 rounded-xl border-2 border-[#FFC800] bg-[#FFF8E1] p-3 text-xs font-bold text-[#9A5B00] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9600]" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-black text-[#7A4400]">
                        Câu 21 đang dùng bộ chấm dự phòng offline
                      </span>
                      {result.part4Grade.fallbackReasonCode && (
                        <span className="rounded-md border border-[#FFC800] bg-white px-1.5 py-0.5 font-mono text-[10px] font-black text-[#B45309]">
                          {result.part4Grade.fallbackReasonCode}
                        </span>
                      )}
                    </div>
                    <p className="font-semibold">
                      Nguyên nhân:{' '}
                      {sanitizeEssayFeedbackText(
                        result.part4Grade.fallbackReasonVi || result.part4Grade.fallbackNotice
                      )}
                    </p>
                  </div>
                </div>
                {onRetryAiEssay && (
                  <button
                    type="button"
                    data-sound="nav"
                    disabled={isRetryingEssay}
                    onClick={onRetryAiEssay}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-purple px-3.5 text-xs font-extrabold cursor-pointer disabled:cursor-wait disabled:opacity-65"
                  >
                    {isRetryingEssay ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>
                          {essayGradingStatus === 'retrying'
                            ? 'Đang kết nối lại AI...'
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
                )}
              </div>
            )}

          <div className="space-y-3 border-b-2 border-[#F0F0F0] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FF9E9E] bg-[#FFDFE0] px-3 py-0.5 text-[11px] font-extrabold text-[#EA2B2B]">
                <ClipboardCheck className="h-3.5 w-3.5 text-[#EA2B2B]" strokeWidth={2.5} />
                <span>Kết quả thi thử V-SAT</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-sound="magic"
                  onClick={() => setShowConvertModal(true)}
                  title="Quy đổi điểm V-SAT sang thang 30"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-orange px-3 py-1.5 text-xs cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
                  <span>Quy đổi thang 30</span>
                </button>

                <button
                  type="button"
                  data-sound="magic"
                  disabled={isExportingPdf}
                  onClick={handleExportPdf}
                  title={`Tải đề thi thử ${totalQuestions} câu và đáp án chi tiết dạng PDF`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-blue px-3 py-1.5 text-xs disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                >
                  {isExportingPdf ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                      <span>Đang tạo PDF...</span>
                    </>
                  ) : (
                    <>
                      <FileText className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
                      <span>Xuất PDF</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {pdfError && (
              <div className="rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-3 py-2 text-xs font-bold text-[#EA2B2B]">
                {pdfError}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-black text-[#3C3C3C] sm:text-xl">
                  Hoàn thành xuất sắc, {displayName}!
                </h2>
                <p className="text-xs font-bold text-[#777777]">
                  Bảng Tổng Kết &amp; Đánh Giá • Thời gian làm bài:{' '}
                  <strong className="text-[#3C3C3C]">
                    {formatDurationVietnamese(elapsedSeconds)}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#FFC800] bg-[#FFF8E1] px-4 py-2.5">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#CC7700]">
                    {showScale30Inline ? 'Điểm quy đổi thang 30' : 'Tổng điểm'}
                  </p>
                  <p className="text-2xl font-black text-[#3C3C3C]">
                    {showScale30Inline && convertedScore ? (
                      <>
                        {convertedScore.score30}
                        <span className="text-sm font-extrabold text-[#AFAFAF]"> / 30</span>
                      </>
                    ) : (
                      <>
                        {formatScore(animatedTotalScore)}
                        <span className="text-sm font-extrabold text-[#AFAFAF]"> / 150</span>
                      </>
                    )}
                  </p>
                  {convertedScore && (
                    <p className="mt-0.5 text-[11px] font-extrabold text-[#B86800]">
                      {showScale30Inline
                        ? `Thang 150: ${formatScore(result.totalScore)}/150 • ${convertedScore.rank}`
                        : `Thang 30: ${convertedScore.score30}/30 • ${convertedScore.rank}`}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {convertedScore && (
                    <button
                      type="button"
                      data-sound="magic"
                      onClick={() => setShowScale30Inline((prev) => !prev)}
                      title={showScale30Inline ? 'Xem lại thang 150' : 'Chuyển nhanh sang thang 30'}
                      className="inline-flex h-8 items-center gap-1 rounded-xl btn-3d btn-3d-white px-2.5 text-[11px] text-[#CC7700] cursor-pointer"
                    >
                      <ArrowLeftRight className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                      <span>{showScale30Inline ? 'Thang 150' : 'Thang 30'}</span>
                    </button>
                  )}
                  <div className="rounded-xl border-b-2 border-[#E58600] bg-[#FF9600] px-2.5 py-1 text-xs font-black text-white">
                    {result.overallPct}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-black text-[#3C3C3C] sm:text-sm">
              <ClipboardCheck className="h-4 w-4 text-[#1CB0F6]" />
              Chi tiết 4 Phần
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(result.partBreakdown || []).map((part) => {
                const badgeCls =
                  part.tier === 'good'
                    ? 'bg-[#D7FFB8] text-[#46A302] border-[#89E219]'
                    : part.tier === 'fair'
                      ? 'bg-[#FFF0CC] text-[#B86800] border-[#FFC800]'
                      : 'bg-[#FFDFE0] text-[#EA2B2B] border-[#FF9E9E]';

                return (
                  <div
                    key={part.key}
                    className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7]/80 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-black text-[#3C3C3C] sm:text-sm">{part.title}</p>
                        <p className="mt-0.5 text-xs font-bold text-[#777777]">
                          <strong className="text-[#3C3C3C]">
                            {formatScore(part.score)}/{part.maxScore}
                          </strong>{' '}
                          điểm ({part.pct}%)
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold ${badgeCls}`}
                      >
                        {part.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#FFC800] bg-[#FFF8E1] p-3.5">
            <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#7A4400] sm:text-sm">
              <Lightbulb className="h-4 w-4 text-[#FF9600]" />
              Gợi ý cải thiện
            </h3>
            <ul className="space-y-1.5 text-xs font-semibold leading-relaxed text-[#78350F] sm:text-[13px]">
              {(result.adviceList || []).map((tip, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF9600]" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 border-t-2 border-[#F0F0F0] pt-3">
            <button
              type="button"
              data-sound="tick"
              onClick={() => jumpToQuestion(1)}
              title="Xem lại bài làm"
              aria-label="Xem lại bài làm"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-b-4 btn-3d btn-3d-white active:translate-y-0.5 cursor-pointer"
            >
              <Eye className="h-4 w-4" strokeWidth={2.5} />
            </button>

            <button
              type="button"
              disabled={isRetryingEssay}
              onClick={onRetrySame}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl btn-3d btn-3d-orange px-2.5 text-xs sm:ml-auto sm:flex-none sm:px-3.5 cursor-pointer disabled:cursor-wait disabled:opacity-65"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>Thi lại đề này</span>
            </button>

            <button
              type="button"
              disabled={isRetryingEssay}
              onClick={onNewExam}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl btn-3d btn-3d-green px-2.5 text-xs sm:flex-none sm:px-4 cursor-pointer disabled:cursor-wait disabled:opacity-65"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>Đề thi mới</span>
            </button>

            {onExit && (
              <button
                type="button"
                disabled={isRetryingEssay}
                onClick={onExit}
                title="Thoát bài thi"
                aria-label="Thoát bài thi"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-b-4 btn-3d btn-3d-white active:translate-y-0.5 cursor-pointer disabled:cursor-wait disabled:opacity-65"
              >
                <LogOut className="h-4 w-4" strokeWidth={2.5} />
              </button>
            )}
          </div>
        </section>
      )}

      {/* PART 1: Questions 1–7 */}
      <section className={`space-y-3 overflow-visible lg:space-y-5 ${isSubmittingMock && !isSubmitted ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="rounded-2xl border-2 border-[#84D8FF] bg-[#EAF7FF] px-4 py-3 lg:rounded-3xl lg:px-6 lg:py-4">
          <h3 className="text-xs font-black text-[#0F4C75] sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part1?.mockTitle || 'PART 1 – Câu 1–7: Đọc thông báo / tin nhắn (True / False)'}
          </h3>
          <p className="text-[11px] font-bold text-[#1899D6] lg:text-sm">
            {partMeta?.part1?.mockSub || 'Thang điểm: 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ (tối đa 42đ).'}
          </p>
        </div>

        {part1Items.map((item, idx) => (
          <Part1View
            key={`${exam.id}-${attempt}-p1-${idx}`}
            item={item}
            answers={answers?.part1?.[idx] || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part1Grades?.[idx] ?? null}
            onChange={(nextAns) =>
              onChangeAnswers({
                ...(answers || {}),
                part1: { ...(answers?.part1 || {}), [idx]: nextAns },
              })
            }
            questionNumber={idx + 1}
            anchorId={`mock-q-${idx + 1}`}
            scoreBadge={renderScoreBadge(idx + 1)}
            examLargeDesktop
            subjectConfig={subjectConfig}
          />
        ))}
      </section>

      {/* PART 2: Questions 8–15 */}
      <section className={`space-y-3 overflow-visible lg:space-y-5 ${isSubmittingMock && !isSubmitted ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="rounded-2xl border-2 border-[#89E219] bg-[#F1FBE8] px-4 py-3 lg:rounded-3xl lg:px-6 lg:py-4">
          <h3 className="text-xs font-black text-[#2B6600] sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part2?.mockTitle ||
              'PART 2 – Câu 8–15: Đọc hiểu học thuật (T/F & Trắc nghiệm A/B/C/D)'}
          </h3>
          <p className="text-[11px] font-bold text-[#46A302] lg:text-sm">
            {partMeta?.part2?.mockSub ||
              'Câu 8–9 theo thang 1/2/3/6đ; Câu 10–15 mỗi câu 6đ (tối đa 48đ).'}
          </p>
        </div>

        {part2Clusters.length > 0 ? (
          <div className="space-y-4 lg:space-y-6">
            {part2Clusters.map((cluster, cIdx) => (
              <Part2View
                key={`${exam.id}-${attempt}-p2-c${cIdx}`}
                item={cluster}
                answers={answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} }}
                isRevealed={isSubmitted}
                gradeResult={result?.part2ClusterGrades?.[cIdx] ?? null}
                onChange={(nextAns) => {
                  const prevClusters = Array.isArray(answers?.part2Clusters)
                    ? answers.part2Clusters
                    : [{ mcq: {} }, { mcq: {} }];
                  const nextClusters = [...prevClusters];
                  nextClusters[cIdx] = nextAns;
                  onChangeAnswers({
                    ...(answers || {}),
                    part2Clusters: nextClusters,
                  });
                }}
                anchorPrefix="mock-q-"
                questionScores={result?.questionScores ?? null}
                examLargeDesktop
                subjectConfig={subjectConfig}
              />
            ))}
          </div>
        ) : (
          exam?.part2Item && (
            <Part2View
              key={`${exam.id}-${attempt}-p2`}
              item={exam.part2Item}
              answers={answers?.part2 || { tf: {}, mcq: {} }}
              isRevealed={isSubmitted}
              gradeResult={result?.part2Grade ?? null}
              onChange={(nextAns) =>
                onChangeAnswers({
                  ...(answers || {}),
                  part2: nextAns,
                })
              }
              anchorPrefix="mock-q-"
              questionScores={result?.questionScores ?? null}
              examLargeDesktop
              subjectConfig={subjectConfig}
            />
          )
        )}
      </section>

      {/* PART 3: Questions 16–20 */}
      <section className={`space-y-3 overflow-visible lg:space-y-5 ${isSubmittingMock && !isSubmitted ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="rounded-2xl border-2 border-[#FFC800] bg-[#FFF8E1] px-4 py-3 lg:rounded-3xl lg:px-6 lg:py-4">
          <h3 className="text-xs font-black text-[#7A4400] sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part3?.mockTitle || 'PART 3 – Câu 16–20: Nối cột Matching 4×6'}
          </h3>
          <p className="text-[11px] font-bold text-[#CC7700] lg:text-sm">
            {partMeta?.part3?.mockSub || 'Mỗi cặp ghép đúng = 1.5đ, tối đa 6đ/câu (tổng 30đ).'}
          </p>
        </div>

        {part3Items.map((item, idx) => (
          <Part3View
            key={`${exam.id}-${attempt}-p3-${idx}`}
            item={item}
            answers={answers?.part3?.[idx] || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part3Grades?.[idx] ?? null}
            onChange={(nextAns) =>
              onChangeAnswers({
                ...(answers || {}),
                part3: { ...(answers?.part3 || {}), [idx]: nextAns },
              })
            }
            questionNumber={16 + idx}
            anchorId={`mock-q-${16 + idx}`}
            scoreBadge={renderScoreBadge(16 + idx)}
            examLargeDesktop
          />
        ))}
      </section>

      {/* PART 4: Questions 21–25 */}
      <section className="space-y-3 overflow-visible lg:space-y-5">
        <div className="rounded-2xl border-2 border-[#CE82FF] bg-[#F9F4FF] px-4 py-3 lg:rounded-3xl lg:px-6 lg:py-4">
          <h3 className="text-xs font-black text-[#4C1D95] sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part4?.mockTitle ||
              'PART 4 – Câu 21–25: Điền từ đoạn văn Open Cloze (ONE word)'}
          </h3>
          <p className="text-[11px] font-bold text-[#7D43C7] lg:text-sm">
            {partMeta?.part4?.mockSub || 'Mỗi ô đúng = 6đ (tổng 30đ).'}
          </p>
        </div>

        {exam?.part4Item && (
          <Part4View
            key={`${exam.id}-${attempt}-p4`}
            item={exam.part4Item}
            answers={answers?.part4 || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part4Grade ?? null}
            isGrading={isSubmittingMock}
            gradingStatus={essayGradingStatus}
            isRetryingAi={isRetryingEssay}
            onChange={(nextAns) =>
              onChangeAnswers({
                ...(answers || {}),
                part4: nextAns,
              })
            }
            onRetryAiGrade={onRetryAiEssay}
            startNumber={21}
            anchorPrefix="mock-q-"
            questionScores={result?.questionScores ?? null}
            embeddedInMock
            examLargeDesktop
            subjectConfig={subjectConfig}
          />
        )}
      </section>
        </div>

        {/* Right Area (PC/Laptop lg+): Sticky Gamified 3D Stats + 5×5 Question Grid + Actions */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-3 lg:sticky lg:top-20 self-start">
          <div className="card-3d rounded-3xl p-4 sm:border-b-8 xl:p-5 space-y-4 xl:space-y-5">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#F0F0F0] pb-3">
              <span className="text-sm font-black text-[#3C3C3C]">
                {isSubmitted ? 'Tổng quan kết quả' : 'Bảng điều khiển thi'}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  isSubmitted
                    ? 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]'
                    : 'border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]'
                }`}
              >
                {isSubmitted ? 'Đã nộp bài' : 'Đang làm bài'}
              </span>
            </div>

            {/* Metrics Grid: Thời gian full-width + Điểm số & Tiến độ side-by-side */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`col-span-2 rounded-2xl border-2 p-3.5 ${
                  isLowTime
                    ? 'border-[#FF4B4B] bg-[#FFF5F5] animate-pulse'
                    : 'border-[#84D8FF] bg-[#F2FAFF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase ${
                      isLowTime ? 'text-[#EA2B2B]' : 'text-[#1899D6]'
                    }`}
                  >
                    <Clock className="h-4 w-4" strokeWidth={2.5} />
                    Thời gian
                  </span>
                  <span
                    className={`text-2xl font-black tabular-nums tracking-tight ${
                      isLowTime ? 'text-[#EA2B2B]' : 'text-[#3C3C3C]'
                    }`}
                  >
                    {isSubmitted ? 'Đã nộp' : formatTimeMMSS(safeSecondsLeft)}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border-2 border-[#FFCF80] bg-[#FFF9EB] p-2.5 xl:p-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-[#CC7700]">
                    <Trophy className="h-3.5 w-3.5 text-[#FF9600]" strokeWidth={2.5} />
                    Điểm số
                  </span>
                </div>
                <p className="mt-1 text-base xl:text-lg font-black text-[#3C3C3C] tabular-nums">
                  {isSubmitted ? `${formatScore(result?.totalScore ?? 0)}/150` : '0/150'}
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#89E219] bg-[#F1FBE8] p-2.5 xl:p-3">
                <span className="text-[11px] font-extrabold uppercase text-[#46A302]">Tiến độ</span>
                <p className="mt-1 text-base xl:text-lg font-black text-[#3C3C3C] tabular-nums">
                  {answeredQuestions}/{totalQuestions}
                </p>
              </div>
            </div>

            {/* Question Palette */}
            <div>
              <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#777777]">
                Bảng câu hỏi (1–{totalQuestions})
              </p>
              <div className="grid grid-cols-5 gap-1.5 xl:gap-2">
                {questionNumbers.map((qNum) => {
                  const { btnCls, badgeType } = getQuestionBtnVisual(qNum);

                  return (
                    <button
                      key={`desktop-q-${qNum}`}
                      type="button"
                      data-sound="tick"
                      onClick={() => jumpToQuestion(qNum)}
                      title={`Đi tới Câu ${qNum}`}
                      className={`relative flex aspect-square w-full items-center justify-center rounded-xl border-2 border-b-4 text-xs font-extrabold transition-all active:translate-y-[2px] active:border-b-2 cursor-pointer ${btnCls}`}
                    >
                      <span>{qNum}</span>
                      {badgeType === 'check' && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#46A302] text-white"
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                      {badgeType === 'cross' && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#EA2B2B] text-white"
                        >
                          <X className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Primary Action Area */}
            {!isSubmitted ? (
              <div className="space-y-2.5 border-t-2 border-[#F0F0F0] pt-4">
                {confirmSubmit ? (
                  <div className="space-y-2.5 rounded-2xl border-2 border-[#FF9E9E] bg-[#FFDFE0] p-3 text-center">
                    <p className="text-xs font-extrabold text-[#EA2B2B]">
                      Còn {totalQuestions - answeredQuestions} câu chưa làm. Nộp bài ngay?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => setConfirmSubmit(false)}
                        className="h-10 rounded-xl btn-3d btn-3d-white px-3 text-xs cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        data-sound="none"
                        onClick={() => {
                          setConfirmSubmit(false);
                          onSubmit(false);
                        }}
                        className="h-10 rounded-xl btn-3d btn-3d-coral px-3 text-xs cursor-pointer"
                      >
                        Nộp ngay
                      </button>
                    </div>
                  </div>
                ) : onExit && confirmExit ? (
                  <div className="space-y-2 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-2.5 text-center">
                    <p className="text-xs font-extrabold text-[#3C3C3C]">
                      Thoát phòng thi và hiện lại Sidebar?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => setConfirmExit(false)}
                        className="h-9 rounded-xl btn-3d btn-3d-white px-2.5 text-xs cursor-pointer"
                      >
                        Làm tiếp
                      </button>
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => {
                          setConfirmExit(false);
                          onExit();
                        }}
                        className="h-9 rounded-xl btn-3d btn-3d-coral px-2.5 text-xs cursor-pointer"
                      >
                        Thoát
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-sound="none"
                      disabled={isSubmittingMock}
                      onClick={() => {
                        setConfirmExit(false);
                        if (answeredQuestions < totalQuestions) {
                          playLockThudSound();
                          setConfirmSubmit(true);
                        } else {
                          onSubmit(false);
                        }
                      }}
                      className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-green text-base font-extrabold cursor-pointer disabled:cursor-wait disabled:opacity-65"
                    >
                      {isSubmittingMock ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Đang chấm bài...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" strokeWidth={2.5} />
                          <span>Nộp bài</span>
                        </>
                      )}
                    </button>

                    {onExit && (
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => {
                          setConfirmSubmit(false);
                          setConfirmExit(true);
                        }}
                        title="Thoát bài thi"
                        aria-label="Thoát bài thi"
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 btn-3d btn-3d-white active:translate-y-0.5 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 border-t-2 border-[#F0F0F0] pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-sound="magic"
                    onClick={() => setShowConvertModal(true)}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-orange px-2.5 text-xs cursor-pointer"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                    <span>Xem quy đổi</span>
                  </button>

                  <button
                    type="button"
                    data-sound="magic"
                    disabled={isExportingPdf}
                    onClick={handleExportPdf}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-blue px-2.5 text-xs disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                  >
                    {isExportingPdf ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                        <span>Đang xuất...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3.5 w-3.5" strokeWidth={2.5} />
                        <span>Xuất PDF</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRetryingEssay}
                    onClick={onNewExam}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-green text-sm font-extrabold cursor-pointer disabled:cursor-wait disabled:opacity-65"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={2.5} />
                    <span>Làm đề mới</span>
                  </button>

                  {onExit && (
                    <button
                      type="button"
                      data-sound="back"
                      disabled={isRetryingEssay}
                      onClick={onExit}
                      title="Thoát bài thi"
                      aria-label="Thoát bài thi"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 btn-3d btn-3d-white active:translate-y-0.5 cursor-pointer disabled:cursor-wait disabled:opacity-65"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {showConvertModal &&
        isSubmitted &&
        result &&
        convertedScore &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-drawer-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vsat-convert-modal-title"
            onClick={() => setShowConvertModal(false)}
          >
            <div
              className="animate-modal-pop-in relative w-full max-w-sm rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                data-sound="back"
                onClick={() => setShowConvertModal(false)}
                aria-label="Đóng bảng quy đổi điểm"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#E5E5E5] border-b-4 bg-white text-sm font-black text-[#777777] hover:bg-[#F7F7F7] hover:text-[#4B4B4B] active:translate-y-[2px] active:border-b-2 transition-all cursor-pointer"
              >
                ✕
              </button>

              <div className="text-center">
                <h3
                  id="vsat-convert-modal-title"
                  className="text-base font-black text-[#4B4B4B]"
                >
                  Quy đổi điểm thang 30
                </h3>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="rounded-xl border-2 border-[#E5E5E5] bg-[#F7F7F7] px-3 py-1 text-xs font-extrabold text-[#4B4B4B]">
                    Điểm V-SAT: {formatScore(result.totalScore)} / 150
                  </span>
                  <span className="rounded-xl border-2 border-[#FFCF80] bg-[#FFF4E0] px-3 py-1 text-xs font-extrabold text-[#CC7700]">
                    {convertedScore.rank}
                  </span>
                </div>

                <div className="mt-5 rounded-2xl border-2 border-[#FFCF80] bg-[#FFF9F0] px-4 py-6">
                  <div className="flex items-baseline justify-center gap-1.5">
                    <span className="text-5xl font-black tracking-tight text-[#FF9600]">
                      {convertedScore.score30}
                    </span>
                    <span className="text-lg font-extrabold text-[#AFAFAF]">
                      / 30
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-center text-xs text-gray-400">
                  Đây chỉ là điểm tham khảo
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
