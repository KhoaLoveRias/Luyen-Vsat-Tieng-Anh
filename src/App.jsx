import { useCallback, useEffect, useMemo, useState } from 'react';
import vsatBank from './data/vsatBank.json';
import Header, { PARTS } from './components/Header';
import ExerciseToolbar from './components/ExerciseToolbar';
import ActionFooter from './components/ActionFooter';
import Part1View from './components/Part1View';
import Part2View from './components/Part2View';
import Part3View from './components/Part3View';
import Part4View from './components/Part4View';
import MockExamView from './components/MockExamView';
import {
  loadCompleted,
  markItemCompleted,
  resetPartCompleted,
  rollNextItem,
} from './utils/storage';
import {
  countAnswered,
  gradePart1,
  gradePart2,
  gradePart3,
  gradePart4,
} from './utils/grading';
import {
  MOCK_DURATION_SECONDS,
  createEmptyMockAnswers,
  generateMockExam,
  gradeMockExam,
} from './utils/mockExam';

const SOLO_PART_KEYS = ['part1', 'part2', 'part3', 'part4'];

function createInitialPartState(completedMap) {
  const state = {};
  for (const key of SOLO_PART_KEYS) {
    const { item, allCompleted } = rollNextItem(
      vsatBank[key],
      completedMap[key],
      null
    );
    state[key] = {
      item,
      allCompleted,
      answers: {},
      isRevealed: false,
      gradeResult: null,
    };
  }
  return state;
}

export default function App() {
  const [activePart, setActivePart] = useState('part1');
  const [completedMap, setCompletedMap] = useState(() => loadCompleted());
  const [partStates, setPartStates] = useState(() => createInitialPartState(loadCompleted()));

  // Mock Exam state (lifted so 55-min timer keeps running cleanly across tab switches)
  const [mockStatus, setMockStatus] = useState('idle'); // 'idle' | 'running' | 'submitted'
  const [mockExam, setMockExam] = useState(null);
  const [mockAttempt, setMockAttempt] = useState(0);
  const [mockAnswers, setMockAnswers] = useState(() => createEmptyMockAnswers());
  const [mockSecondsLeft, setMockSecondsLeft] = useState(MOCK_DURATION_SECONDS);
  const [mockResult, setMockResult] = useState(null);
  const [mockAutoSubmitted, setMockAutoSubmitted] = useState(false);

  const counts = vsatBank.meta.counts;
  const activeMeta = useMemo(
    () => PARTS.find((p) => p.key === activePart),
    [activePart]
  );

  const isMockTab = activePart === 'mock';
  const currentState = !isMockTab ? partStates[activePart] : null;
  const currentItem = currentState?.item;

  const doneCount = !isMockTab ? completedMap[activePart]?.length || 0 : 0;
  const totalCount = !isMockTab
    ? counts[activePart] || vsatBank[activePart]?.length || 0
    : 0;
  const isCompletedCurrent = Boolean(
    !isMockTab && currentItem && completedMap[activePart]?.includes(currentItem.id)
  );

  const { answered: answeredCount, total: totalSubQuestions } = useMemo(
    () => (!isMockTab ? countAnswered(activePart, currentItem, currentState?.answers) : { answered: 0, total: 0 }),
    [isMockTab, activePart, currentItem, currentState?.answers]
  );

  const handleSubmitMock = useCallback(
    (isAuto = false) => {
      if (!mockExam) return;
      const graded = gradeMockExam(mockExam, mockAnswers);
      setMockResult(graded);
      setMockAutoSubmitted(Boolean(isAuto));
      setMockStatus('submitted');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [mockExam, mockAnswers]
  );

  // 1-second countdown interval while mock exam is running
  useEffect(() => {
    if (mockStatus !== 'running') return undefined;
    const timer = window.setInterval(() => {
      setMockSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mockStatus]);

  // Auto-submit when countdown hits 00:00
  useEffect(() => {
    if (mockStatus === 'running' && mockSecondsLeft === 0) {
      handleSubmitMock(true);
    }
  }, [mockStatus, mockSecondsLeft, handleSubmitMock]);

  const handleStartNewMock = () => {
    const newExam = generateMockExam(vsatBank);
    setMockExam(newExam);
    setMockAttempt((a) => a + 1);
    setMockAnswers(createEmptyMockAnswers());
    setMockSecondsLeft(MOCK_DURATION_SECONDS);
    setMockResult(null);
    setMockAutoSubmitted(false);
    setMockStatus('running');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetrySameMock = () => {
    if (!mockExam) return;
    setMockAttempt((a) => a + 1);
    setMockAnswers(createEmptyMockAnswers());
    setMockSecondsLeft(MOCK_DURATION_SECONDS);
    setMockResult(null);
    setMockAutoSubmitted(false);
    setMockStatus('running');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnswerChange = (nextAnswers) => {
    if (isMockTab) return;
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        answers: nextAnswers,
      },
    }));
  };

  const handleReveal = () => {
    if (!currentItem || isMockTab) return;

    let result = null;
    if (activePart === 'part1') result = gradePart1(currentItem, currentState.answers);
    else if (activePart === 'part2') result = gradePart2(currentItem, currentState.answers);
    else if (activePart === 'part3') result = gradePart3(currentItem, currentState.answers);
    else if (activePart === 'part4') result = gradePart4(currentItem, currentState.answers);

    setCompletedMap((prev) => markItemCompleted(prev, activePart, currentItem.id));
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        isRevealed: true,
        gradeResult: result,
      },
    }));
  };

  const handleRetry = () => {
    if (isMockTab) return;
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
  };

  const handleRollNew = () => {
    if (isMockTab) return;
    const { item: nextItem, allCompleted } = rollNextItem(
      vsatBank[activePart],
      completedMap[activePart],
      currentItem?.id ?? null
    );

    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        item: nextItem,
        allCompleted,
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetHistory = () => {
    if (isMockTab) return;
    const nextCompleted = resetPartCompleted(completedMap, activePart);
    setCompletedMap(nextCompleted);

    const { item: nextItem, allCompleted } = rollNextItem(
      vsatBank[activePart],
      nextCompleted[activePart],
      currentItem?.id ?? null
    );

    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        item: nextItem,
        allCompleted,
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activePart={activePart}
        onSelectPart={(key) => {
          setActivePart(key);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        counts={counts}
        completedMap={completedMap}
        mockStatus={mockStatus}
        mockSecondsLeft={mockSecondsLeft}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {isMockTab ? (
          <MockExamView
            status={mockStatus}
            exam={mockExam}
            attempt={mockAttempt}
            answers={mockAnswers}
            secondsLeft={mockSecondsLeft}
            result={mockResult}
            autoSubmitted={mockAutoSubmitted}
            onStart={handleStartNewMock}
            onRetrySame={handleRetrySameMock}
            onNewExam={handleStartNewMock}
            onChangeAnswers={setMockAnswers}
            onSubmit={handleSubmitMock}
          />
        ) : (
          <>
            <ExerciseToolbar
              partKey={activePart}
              partMeta={activeMeta}
              item={currentItem}
              doneCount={doneCount}
              totalCount={totalCount}
              isCompletedCurrent={isCompletedCurrent}
              allCompletedInPart={doneCount >= totalCount && totalCount > 0}
              onRollNew={handleRollNew}
              onResetHistory={handleResetHistory}
            />

            {currentItem && activePart === 'part1' && (
              <Part1View
                item={currentItem}
                answers={currentState.answers}
                isRevealed={currentState.isRevealed}
                gradeResult={currentState.gradeResult}
                onChange={handleAnswerChange}
              />
            )}

            {currentItem && activePart === 'part2' && (
              <Part2View
                item={currentItem}
                answers={currentState.answers}
                isRevealed={currentState.isRevealed}
                gradeResult={currentState.gradeResult}
                onChange={handleAnswerChange}
              />
            )}

            {currentItem && activePart === 'part3' && (
              <Part3View
                item={currentItem}
                answers={currentState.answers}
                isRevealed={currentState.isRevealed}
                gradeResult={currentState.gradeResult}
                onChange={handleAnswerChange}
              />
            )}

            {currentItem && activePart === 'part4' && (
              <Part4View
                item={currentItem}
                answers={currentState.answers}
                isRevealed={currentState.isRevealed}
                gradeResult={currentState.gradeResult}
                onChange={handleAnswerChange}
              />
            )}

            <ActionFooter
              partKey={activePart}
              answeredCount={answeredCount}
              totalCount={totalSubQuestions}
              isRevealed={Boolean(currentState?.isRevealed)}
              gradeResult={currentState?.gradeResult}
              onReveal={handleReveal}
              onRetry={handleRetry}
              onRollNew={handleRollNew}
            />
          </>
        )}
      </main>
    </div>
  );
}
