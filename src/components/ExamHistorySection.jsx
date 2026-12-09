import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Info,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { SUBJECTS, getSubjectById } from '../config/subjects';
import { formatScore } from '../utils/mockExam';

const SUBJECT_BADGE_STYLES = {
  math: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300',
  literature:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300',
  english:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300',
  physics:
    'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300',
  chemistry:
    'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800/70 dark:bg-orange-950/60 dark:text-orange-300',
  biology:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  history:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  geography:
    'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300',
};

function formatDateTimeVi(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatDurationShort(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s === 0) return '—';
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hours > 0) {
    return `${hours}g ${String(mins).padStart(2, '0')}p`;
  }
  if (mins > 0) {
    return `${mins}p ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs} giây`;
}

function canReviewSelfStudy(entry) {
  return Boolean(
    entry &&
      typeof entry.examId === 'string' &&
      entry.examId.trim().length > 0 &&
      entry.userAnswers &&
      typeof entry.userAnswers === 'object'
  );
}

function canReviewProctoredSession(session) {
  if (!session || session.status !== 'completed') return false;
  if (!Array.isArray(session.subjects) || session.subjects.length === 0) return false;
  return session.subjects.every(
    (s) =>
      s &&
      s.assemblyRecipe &&
      typeof s.assemblyRecipe === 'object' &&
      s.userAnswers &&
      typeof s.userAnswers === 'object'
  );
}

export default function ExamHistorySection({
  mode = 'all', // 'all' | 'mock-only' | 'practice-only'
  selfStudyHistory = [],
  proctoredHistory = [],
  defaultTab = 'proctored', // 'proctored' | 'self-study'
  scopedSubjectId = null, // When set (in StatsView), shows subject-specific self-study label
  showSubjectFilter = false,
  onReviewSelfStudy,
  onReviewProctored,
}) {
  const isPracticeOnly = mode === 'practice-only';
  const isMockOnly = mode === 'mock-only';
  const [activeTab, setActiveTab] = useState(
    defaultTab === 'self-study' ? 'self-study' : 'proctored'
  );
  const [subjectFilter, setSubjectFilter] = useState('all');

  useEffect(() => {
    setActiveTab(defaultTab === 'self-study' ? 'self-study' : 'proctored');
  }, [defaultTab]);

  const effectiveTab = isPracticeOnly ? 'self-study' : isMockOnly ? 'proctored' : activeTab;

  const sortedSelfStudy = useMemo(() => {
    const list = Array.isArray(selfStudyHistory) ? selfStudyHistory : [];
    const scopedList = scopedSubjectId
      ? list.filter((item) => !item?.subjectId || item.subjectId === scopedSubjectId)
      : list;
    const filtered =
      !scopedSubjectId && showSubjectFilter && subjectFilter !== 'all'
        ? scopedList.filter((item) => item.subjectId === subjectFilter)
        : scopedList;
    return [...filtered].sort((a, b) =>
      String(b.completedAt || b.submittedAt || '').localeCompare(
        String(a.completedAt || a.submittedAt || '')
      )
    );
  }, [selfStudyHistory, scopedSubjectId, showSubjectFilter, subjectFilter]);

  const sortedProctored = useMemo(() => {
    const list = Array.isArray(proctoredHistory) ? proctoredHistory : [];
    return [...list].sort((a, b) =>
      String(b.completedAt || '').localeCompare(String(a.completedAt || ''))
    );
  }, [proctoredHistory]);

  const subjectsPresentInSelfStudy = useMemo(() => {
    if (!showSubjectFilter) return [];
    const set = new Set((selfStudyHistory || []).map((e) => e.subjectId).filter(Boolean));
    return SUBJECTS.filter((s) => set.has(s.id));
  }, [selfStudyHistory, showSubjectFilter]);

  const scopedSubject = scopedSubjectId ? getSubjectById(scopedSubjectId) : null;

  return (
    <section className="card-3d rounded-2xl p-4 sm:p-5">
      {/* Header + Parallel Tabs */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
            <History className="h-4 w-4" strokeWidth={2.3} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              {isPracticeOnly
                ? 'Lịch sử Tự luyện'
                : isMockOnly
                  ? 'Lịch sử Thi thử'
                  : 'Lịch sử làm bài & Xem lại đáp án'}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {isPracticeOnly
                ? scopedSubject
                  ? `Mở lại chi tiết bài tự luyện môn ${scopedSubject.name} để xem đáp án đã chọn và đáp án chuẩn`
                  : 'Mở lại chi tiết bài tự luyện đã làm để xem đáp án đã chọn và đáp án chuẩn'
                : isMockOnly
                  ? 'Xem lại kết quả, phân tích và đáp án các phiên thi thử V-SAT đã làm'
                  : 'Mở lại chi tiết đáp án đã chọn, đáp án chuẩn và báo cáo kết quả bất cứ lúc nào'}
            </p>
          </div>
        </div>

        {isPracticeOnly ? (
          <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:self-auto">
            <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span>{sortedSelfStudy.length} bài tự luyện</span>
          </span>
        ) : isMockOnly ? (
          <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold tabular-nums text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span>{sortedProctored.length} phiên thi thử</span>
          </span>
        ) : (
          /* 2 Parallel Tabs: Lịch sử Tự luyện | Lịch sử Thi thử */
          <div
            role="tablist"
            aria-label="Chọn loại lịch sử làm bài"
            className="inline-grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800/80"
          >
            <button
              type="button"
              role="tab"
              data-sound="tick"
              aria-selected={effectiveTab === 'self-study'}
              onClick={() => setActiveTab('self-study')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                effectiveTab === 'self-study'
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span>Lịch sử Tự luyện</span>
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {selfStudyHistory.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              data-sound="tick"
              aria-selected={effectiveTab === 'proctored'}
              onClick={() => setActiveTab('proctored')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                effectiveTab === 'proctored'
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span>Lịch sử Thi thử</span>
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {proctoredHistory.length}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Lịch sử Thi thử */}
      {!isPracticeOnly && effectiveTab === 'proctored' && (
        <div className="mt-3.5">
          {sortedProctored.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center dark:border-slate-800 dark:bg-slate-800/30">
              <ShieldCheck className="mx-auto h-7 w-7 text-slate-400" strokeWidth={1.8} />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chưa có phiên Thi thử V-SAT nào được ghi nhận
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Hoàn thành một phiên Thi thử để xem lại đầy đủ bài làm và báo cáo phân tích tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedProctored.map((session) => {
                const isDisqualified = session.status === 'disqualified';
                const reviewable = canReviewProctoredSession(session);
                const maxScore = session.maxScore || session.subjectIds.length * 150;
                const pct =
                  !isDisqualified && maxScore > 0
                    ? Math.round(((Number(session.totalScore) || 0) / maxScore) * 100)
                    : 0;

                return (
                  <article
                    key={session.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-2">
                        {/* Status + Date + Time */}
                        <div className="flex flex-wrap items-center gap-2">
                          {isDisqualified ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
                              <ShieldAlert className="h-3 w-3" strokeWidth={2.3} />
                              Đã hủy do vi phạm
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" strokeWidth={2.3} />
                              Hoàn thành
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                            <Calendar className="h-3 w-3" />
                            {formatDateTimeVi(session.completedAt)}
                          </span>

                          {session.totalTimeSpent > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                              <Clock className="h-3 w-3" />
                              {formatDurationShort(session.totalTimeSpent)}
                            </span>
                          )}
                        </div>

                        {/* Ordered Subject Badges */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(session.subjectIds || []).map((sid, sIdx) => {
                            const subj = getSubjectById(sid);
                            const badgeCls =
                              SUBJECT_BADGE_STYLES[sid] ||
                              'border-slate-200 bg-slate-50 text-slate-700';
                            const subjRecord = (session.subjects || [])[sIdx];
                            return (
                              <span
                                key={`${session.id}-${sid}-${sIdx}`}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}
                              >
                                <span className="opacity-70 tabular-nums">{sIdx + 1}.</span>
                                <span>{subj?.name || sid}</span>
                                {!isDisqualified && subjRecord && (
                                  <span className="font-bold tabular-nums opacity-90">
                                    · {formatScore(subjRecord.score)}/150
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>

                        {!isDisqualified && !reviewable && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <Info className="h-3.5 w-3.5 shrink-0" />
                            <span>Bản ghi cũ chỉ lưu điểm số, chưa có chi tiết đáp án</span>
                          </p>
                        )}
                      </div>

                      {/* Score + Review CTA */}
                      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 pt-2.5 dark:border-slate-800 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {isDisqualified ? '0' : formatScore(session.totalScore)}
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              /{maxScore}đ
                            </span>
                          </span>
                          {!isDisqualified && (
                            <span className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                              {pct}%
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          data-sound="nav"
                          disabled={!reviewable}
                          onClick={() => reviewable && onReviewProctored?.(session)}
                          className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                            reviewable
                              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500'
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                          <span>{isDisqualified ? 'Đã hủy' : 'Xem lại bài làm'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Lịch sử Tự luyện */}
      {!isMockOnly && effectiveTab === 'self-study' && (
        <div className="mt-3.5 space-y-3">
          {/* Subject Filter Pills (when viewing globally across all subjects) */}
          {showSubjectFilter && subjectsPresentInSelfStudy.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-sound="tick"
                onClick={() => setSubjectFilter('all')}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  subjectFilter === 'all'
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Tất cả ({selfStudyHistory.length})
              </button>
              {subjectsPresentInSelfStudy.map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  data-sound="tick"
                  onClick={() => setSubjectFilter(subj.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    subjectFilter === subj.id
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {subj.name}
                </button>
              ))}
            </div>
          )}

          {sortedSelfStudy.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center dark:border-slate-800 dark:bg-slate-800/30">
              <Trophy className="mx-auto h-7 w-7 text-slate-400" strokeWidth={1.8} />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {scopedSubject
                  ? `Chưa có lượt tự luyện đề nào cho môn ${scopedSubject.name}`
                  : 'Chưa có bài Tự luyện đề nào được ghi nhận'}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Nộp một bài Tự luyện theo môn để lưu lại kết quả và mở xem lại đáp án chi tiết.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedSelfStudy.map((entry, idx) => {
                const max = entry.maxScore || 150;
                const pct = Math.round(((Number(entry.score) || 0) / max) * 100);
                const reviewable = canReviewSelfStudy(entry);
                const subj = getSubjectById(entry.subjectId || scopedSubjectId);
                const badgeCls =
                  SUBJECT_BADGE_STYLES[subj?.id] ||
                  'border-blue-200 bg-blue-50 text-blue-700';

                return (
                  <article
                    key={`${entry.id || entry.submittedAt}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {!scopedSubjectId && subj && (
                            <span
                              className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}
                            >
                              {subj.name}
                            </span>
                          )}
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                            {entry.examTitle ||
                              (entry.examCode
                                ? `Đề tự luyện ${entry.examCode}`
                                : `Lần tự luyện #${entry.attemptNum || sortedSelfStudy.length - idx}`)}
                          </p>
                          {entry.examCode && entry.examTitle && !entry.examTitle.includes(entry.examCode) && (
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {entry.examCode}
                            </span>
                          )}
                          {entry.autoSubmitted && (
                            <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                              Hết giờ
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3 w-3" />
                            {formatDateTimeVi(entry.completedAt || entry.submittedAt)}
                          </span>
                          {Number.isFinite(entry.timeSpent) && entry.timeSpent > 0 && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3 w-3" />
                              {formatDurationShort(entry.timeSpent)}
                            </span>
                          )}
                        </div>

                        {!reviewable && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <Info className="h-3.5 w-3.5 shrink-0" />
                            <span>Bản ghi cũ chỉ lưu điểm số, chưa có chi tiết đáp án</span>
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 pt-2.5 dark:border-slate-800 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatScore(entry.score)}
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              /{max}đ
                            </span>
                          </span>
                          <span className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                            {pct}%
                          </span>
                        </div>

                        <button
                          type="button"
                          data-sound="nav"
                          disabled={!reviewable}
                          onClick={() => reviewable && onReviewSelfStudy?.(entry)}
                          className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                            reviewable
                              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500'
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                          <span>Xem lại bài làm</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
