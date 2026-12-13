import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Flame, Loader2, RotateCw } from 'lucide-react';
import ExerciseToolbar from './ExerciseToolbar';
import ActionFooter from './ActionFooter';
import Part1View from './Part1View';
import Part2View from './Part2View';
import Part3View from './Part3View';
import Part4View from './Part4View';
import { findExerciseByCode, normalizeExerciseCode } from '../utils/exerciseLookup';
import {
  countAnswered,
  gradePart1,
  gradePart2,
  gradePart3,
  gradePart4,
} from '../utils/grading';
import { applyPracticeAnswerShortcut, isTypingElement } from '../utils/keyboardPractice';
import { PART_THEMES } from '../utils/theme';

function pickRandomWrongEntry(wrongIds, subjectId, excludeCode = null) {
  const entries = (wrongIds || [])
    .map((code) => findExerciseByCode(code, subjectId))
    .filter(Boolean);
  if (entries.length === 0) return null;
  const pool =
    entries.length > 1 && excludeCode
      ? entries.filter((e) => e.code !== excludeCode)
      : entries;
  const list = pool.length > 0 ? pool : entries;
  return list[Math.floor(Math.random() * list.length)];
}

export default function WrongReviewView({
  wrongIds = [],
  subject,
  db,
  activeBank = null,
  isLoadingExams = false,
  onToggleSave,
  onAskAssistant,
  onRevealWrong,
  onSelectPart,
  shortcutsBlocked = false,
  assistantEnabled = true,
}) {
  const subjectId = subject?.id || 'english';
  const [activeEntry, setActiveEntry] = useState(() =>
    pickRandomWrongEntry(wrongIds, subjectId)
  );
  const [answers, setAnswers] = useState({});
  const [isRevealed, setIsRevealed] = useState(false);
  const [gradeResult, setGradeResult] = useState(null);
  const [justMastered, setJustMastered] = useState(false);

  // Sync if wrongIds is populated from empty, catalog finishes loading, or subject changes
  useEffect(() => {
    setActiveEntry((prev) => {
      if (prev && prev.subjectId === subjectId && (wrongIds.includes(prev.code) || isRevealed)) {
        return prev;
      }
      return pickRandomWrongEntry(wrongIds, subjectId);
    });
  }, [wrongIds, subjectId, isRevealed, activeBank]);

  // Reset local answer state when subject changes
  useEffect(() => {
    setAnswers({});
    setIsRevealed(false);
    setGradeResult(null);
    setJustMastered(false);
    setActiveEntry(pickRandomWrongEntry(wrongIds, subjectId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  const currentItem = activeEntry?.item || null;
  const currentPartKey = activeEntry?.partKey || 'part1';

  const { answered: answeredCount, total: totalSubQuestions } = useMemo(
    () => (activeEntry ? countAnswered(currentPartKey, currentItem, answers) : { answered: 0, total: 0 }),
    [activeEntry, currentPartKey, currentItem, answers]
  );

  const handleReveal = useCallback(() => {
    if (!activeEntry || !currentItem || isRevealed) return;
    let result = null;
    if (currentPartKey === 'part1') result = gradePart1(currentItem, answers);
    else if (currentPartKey === 'part2') result = gradePart2(currentItem, answers);
    else if (currentPartKey === 'part3') result = gradePart3(currentItem, answers);
    else if (currentPartKey === 'part4') result = gradePart4(currentItem, answers);

    setIsRevealed(true);
    setGradeResult(result);
    const mastered = Boolean(result && result.total > 0 && result.correct === result.total);
    setJustMastered(mastered);
    onRevealWrong?.(activeEntry, result);
  }, [activeEntry, currentItem, currentPartKey, answers, isRevealed, onRevealWrong]);

  const handleRetry = useCallback(() => {
    setAnswers({});
    setIsRevealed(false);
    setGradeResult(null);
    setJustMastered(false);
  }, []);

  const handleRollNew = useCallback(() => {
    const next = pickRandomWrongEntry(wrongIds, subjectId, activeEntry?.code || null);
    setActiveEntry(next);
    setAnswers({});
    setIsRevealed(false);
    setGradeResult(null);
    setJustMastered(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [wrongIds, subjectId, activeEntry?.code]);

  // Keyboard shortcuts: 1-4 / A-D (and 5-6 / E-F for Part 3), Enter to reveal, ArrowRight to next
  useEffect(() => {
    if (!activeEntry || !currentItem || shortcutsBlocked) return undefined;

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingElement(document.activeElement)) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleRollNew();
        return;
      }

      if (e.key === 'Enter') {
        if (!isRevealed) {
          e.preventDefault();
          handleReveal();
        }
        return;
      }

      if (!isRevealed) {
        const nextAnswers = applyPracticeAnswerShortcut(
          currentPartKey,
          currentItem,
          answers,
          e.key
        );
        if (nextAnswers) {
          e.preventDefault();
          setAnswers(nextAnswers);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeEntry,
    currentItem,
    currentPartKey,
    answers,
    isRevealed,
    shortcutsBlocked,
    handleReveal,
    handleRollNew,
  ]);

  const partMeta = useMemo(() => {
    if (!activeEntry) return { label: 'Luyện lại câu sai', shortTitle: 'Câu sai' };
    return (
      subject?.partMeta?.[currentPartKey] || {
        label: activeEntry.partLabel,
        shortTitle: currentPartKey.toUpperCase(),
      }
    );
  }, [activeEntry, currentPartKey, subject]);

  const theme = PART_THEMES.wrong;
  const isCompletedCurrent = Boolean(
    activeEntry?.code &&
      Array.isArray(db?.completedCodes) &&
      db.completedCodes.includes(activeEntry.code)
  );
  const isSavedCurrent = Boolean(
    activeEntry?.code &&
      Array.isArray(db?.savedCodes) &&
      db.savedCodes.some(
        (c) => normalizeExerciseCode(c) === normalizeExerciseCode(activeEntry.code)
      )
  );

  if (isLoadingExams && (!activeEntry || !currentItem)) {
    return (
      <section className="card-3d flex flex-col items-center justify-center rounded-2xl border-t-2 border-t-rose-500/80 p-8 text-center sm:p-10">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-400">
          <Loader2 className="h-6 w-6 animate-spin" strokeWidth={2.2} />
        </div>
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Đang tải dữ liệu câu sai môn {subject?.name || ''}...
        </p>
      </section>
    );
  }

  if (!activeEntry || !currentItem) {
    return (
      <section className="card-3d rounded-2xl border-t-2 border-t-rose-500/80 p-6 text-center sm:p-10">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-400">
          <Award className="h-7 w-7" strokeWidth={2.2} />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
          Tuyệt vời! Bạn chưa có câu sai nào cần ôn
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
          Khi làm bài ở Part 1–4 hoặc Tự luyện đề có câu trả lời chưa đúng, hệ thống sẽ tự động lưu vào
          đây để bạn luyện lại đến khi thành thạo.
        </p>
        <button
          type="button"
          onClick={() => onSelectPart?.('part1')}
          className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer sm:text-sm"
        >
          <RotateCw className="h-4 w-4" />
          <span>Luyện Part 1 ngay</span>
        </button>
      </section>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>
            Chế độ Luyện lại câu sai • Còn{' '}
            <strong className="font-bold tabular-nums">{wrongIds.length} câu</strong> cần ôn
          </span>
        </div>
        <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
          Làm đúng 100% sẽ tự động gỡ khỏi danh sách
        </span>
      </div>

      {justMastered && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300 sm:text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>
            Chính xác 100%! Câu {activeEntry.code} đã được gỡ khỏi danh sách câu sai.
          </span>
        </div>
      )}

      <section className={`card-3d overflow-visible rounded-2xl ${theme.headerStripe}`}>
        <ExerciseToolbar
          partKey={currentPartKey}
          partMeta={partMeta}
          item={currentItem}
          isCompletedCurrent={isCompletedCurrent}
          disableRollNew={wrongIds.length === 0 && !justMastered}
          isSaved={isSavedCurrent}
          onToggleSave={onToggleSave}
          onRollNew={handleRollNew}
          onAskAssistant={onAskAssistant}
          assistantEnabled={assistantEnabled}
        />

        <div key={activeEntry.code} className="animate-view-enter p-3 sm:p-4">
          {currentPartKey === 'part1' && (
            <Part1View
              embedded
              item={currentItem}
              answers={answers}
              isRevealed={isRevealed}
              gradeResult={gradeResult}
              onChange={setAnswers}
              subjectConfig={subject}
            />
          )}
          {currentPartKey === 'part2' && (
            <Part2View
              embedded
              item={currentItem}
              answers={answers}
              isRevealed={isRevealed}
              gradeResult={gradeResult}
              onChange={setAnswers}
              subjectConfig={subject}
            />
          )}
          {currentPartKey === 'part3' && (
            <Part3View
              embedded
              item={currentItem}
              answers={answers}
              isRevealed={isRevealed}
              gradeResult={gradeResult}
              onChange={setAnswers}
            />
          )}
          {currentPartKey === 'part4' && (
            <Part4View
              embedded
              item={currentItem}
              answers={answers}
              isRevealed={isRevealed}
              gradeResult={gradeResult}
              onChange={setAnswers}
              subjectConfig={subject}
            />
          )}
        </div>
      </section>

      <ActionFooter
        partKey="wrong"
        answeredCount={answeredCount}
        totalCount={totalSubQuestions}
        isRevealed={isRevealed}
        gradeResult={gradeResult}
        disableRollNew={wrongIds.length === 0 && !justMastered}
        onReveal={handleReveal}
        onRetry={handleRetry}
        onRollNew={handleRollNew}
      />
    </>
  );
}
