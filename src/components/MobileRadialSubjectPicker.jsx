import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom,
  Calculator,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  Lock,
  ScrollText,
  X,
} from 'lucide-react';

const SUBJECT_ICON_MAP = {
  Languages,
  ScrollText,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Landmark,
  Globe2,
};

// Canonical 8-subject clockwise order starting at 12 o'clock
const RADIAL_ORDER = [
  'math',
  'literature',
  'english',
  'physics',
  'chemistry',
  'biology',
  'history',
  'geography',
];

const SHORT_LABELS = {
  math: 'Toán',
  literature: 'Văn',
  english: 'Anh',
  physics: 'Lý',
  chemistry: 'Hóa',
  biology: 'Sinh',
  history: 'Sử',
  geography: 'Địa',
};

const SUBJECT_CIRCLE_STYLES = {
  math: 'bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-950/70 dark:text-blue-400 dark:border-blue-800',
  literature:
    'bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-950/70 dark:text-rose-400 dark:border-rose-800',
  english:
    'bg-sky-50 text-sky-600 border-sky-200/80 dark:bg-sky-950/70 dark:text-sky-400 dark:border-sky-800',
  physics:
    'bg-indigo-50 text-indigo-600 border-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-400 dark:border-indigo-800',
  chemistry:
    'bg-orange-50 text-orange-600 border-orange-200/80 dark:bg-orange-950/70 dark:text-orange-400 dark:border-orange-800',
  biology:
    'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-400 dark:border-emerald-800',
  history:
    'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-400 dark:border-amber-800',
  geography:
    'bg-teal-50 text-teal-600 border-teal-200/80 dark:bg-teal-950/70 dark:text-teal-400 dark:border-teal-800',
};

const ORBIT_RADIUS_PCT = 35.5;
const CLOSE_ANIMATION_MS = 180;
const PICK_FEEDBACK_MS = 120;

export default function MobileRadialSubjectPicker({
  isOpen = false,
  subjects = [],
  examDataBySubject = {},
  examManifest = null,
  onClose,
  onSelectSubject,
  onLockedSubjectClick,
}) {
  const [rendered, setRendered] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [pickedSubjectId, setPickedSubjectId] = useState(null);
  const [shakingId, setShakingId] = useState(null);

  const closeTimerRef = useRef(null);
  const pickTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (pickTimerRef.current) {
      window.clearTimeout(pickTimerRef.current);
      pickTimerRef.current = null;
    }
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      clearTimers();
      setRendered(true);
      setIsClosing(false);
      setPickedSubjectId(null);
      setShakingId(null);
    } else if (rendered) {
      setIsClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setIsClosing(false);
        setPickedSubjectId(null);
        closeTimerRef.current = null;
      }, CLOSE_ANIMATION_MS);
    }
  }, [isOpen, rendered, clearTimers]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Lock body scroll while visible
  useEffect(() => {
    if (!rendered || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [rendered]);

  // Auto-close if resized to desktop (>= 768px) or Escape pressed
  useEffect(() => {
    if (!rendered || typeof window === 'undefined') return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    const mq = window.matchMedia?.('(min-width: 768px)');
    const handleMediaChange = (e) => {
      if (e.matches) {
        onClose?.();
      }
    };

    if (mq?.matches) {
      onClose?.();
    }

    window.addEventListener('keydown', handleKeyDown);
    if (mq?.addEventListener) {
      mq.addEventListener('change', handleMediaChange);
    } else if (mq?.addListener) {
      mq.addListener(handleMediaChange);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (mq?.removeEventListener) {
        mq.removeEventListener('change', handleMediaChange);
      } else if (mq?.removeListener) {
        mq.removeListener(handleMediaChange);
      }
    };
  }, [rendered, onClose]);

  const orderedSubjects = useMemo(() => {
    const map = new Map((subjects || []).map((s) => [s.id, s]));
    const inOrder = RADIAL_ORDER.map((id) => map.get(id)).filter(Boolean);
    const extras = (subjects || []).filter((s) => !RADIAL_ORDER.includes(s.id));
    return [...inOrder, ...extras].slice(0, 8);
  }, [subjects]);

  const hasLoadedCatalog =
    Boolean(examManifest?.subjects) || Object.keys(examDataBySubject || {}).length > 0;

  const isSubjectLocked = (subject) => {
    if (!subject) return true;
    if (subject.locked) return true;
    const loadedExams = examDataBySubject?.[subject.id]?.exams;
    if (Array.isArray(loadedExams)) {
      return loadedExams.length === 0;
    }
    const manifestEntry = examManifest?.subjects?.[subject.id];
    if (manifestEntry) {
      return Number(manifestEntry.examCount || 0) === 0;
    }
    if (!hasLoadedCatalog) {
      return subject.id === 'biology' || subject.id === 'history' || subject.id === 'geography';
    }
    return true;
  };

  const handleSubjectTap = (subject) => {
    if (isClosing || pickedSubjectId) return;

    if (isSubjectLocked(subject)) {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      setShakingId(null);
      window.requestAnimationFrame(() => {
        setShakingId(subject.id);
        shakeTimerRef.current = window.setTimeout(() => {
          setShakingId(null);
          shakeTimerRef.current = null;
        }, 320);
      });
      onLockedSubjectClick?.(subject);
      return;
    }

    // Brief 120ms tactile pick feedback, then smooth close & navigate
    setPickedSubjectId(subject.id);
    pickTimerRef.current = window.setTimeout(() => {
      setIsClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setIsClosing(false);
        setPickedSubjectId(null);
        onClose?.();
        onSelectSubject?.(subject.id);
      }, CLOSE_ANIMATION_MS);
    }, PICK_FEEDBACK_MS);
  };

  if (!rendered || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn môn Tự luyện V-SAT"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:hidden"
    >
      {/* Dimmed Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => !pickedSubjectId && onClose?.()}
        className={`fixed inset-0 bg-slate-900/45 backdrop-blur-sm ${
          isClosing ? 'animate-radial-backdrop-out' : 'animate-radial-backdrop-in'
        }`}
      />

      {/* Circular Radial Wheel */}
      <div
        className={`relative z-10 h-[min(88vw,340px)] w-[min(88vw,340px)] rounded-full border border-slate-200/90 bg-white/95 shadow-2xl dark:border-slate-700 dark:bg-slate-900/95 ${
          isClosing ? 'animate-radial-wheel-out' : 'animate-radial-wheel-in'
        }`}
      >
        {/* Subtle decorative inner orbit ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[14.5%] rounded-full border border-dashed border-slate-200/80 dark:border-slate-700/80"
        />

        {/* Center Hub Close Button */}
        <button
          type="button"
          data-sound="back"
          onClick={() => !pickedSubjectId && onClose?.()}
          aria-label="Đóng bảng chọn môn"
          className="absolute top-1/2 left-1/2 z-20 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 text-slate-600 shadow-xs transition-transform active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
        >
          <X className="h-4 w-4 text-slate-500 dark:text-slate-400" strokeWidth={2.4} />
          <span className="text-[11px] font-semibold tracking-tight text-slate-700 dark:text-slate-200">
            Chọn môn
          </span>
        </button>

        {/* 8 Subjects evenly placed every 45 degrees clockwise from 12 o'clock */}
        {orderedSubjects.map((subject, idx) => {
          const Icon = SUBJECT_ICON_MAP[subject.iconName] || Languages;
          const locked = isSubjectLocked(subject);
          const isPicked = pickedSubjectId === subject.id;
          const isShaking = shakingId === subject.id;
          const shortLabel = SHORT_LABELS[subject.id] || subject.shortName || subject.name;
          const circleCls =
            SUBJECT_CIRCLE_STYLES[subject.id] ||
            'bg-blue-50 text-blue-600 border-blue-200/80';

          const angleDeg = -90 + idx * 45;
          const angleRad = (angleDeg * Math.PI) / 180;
          const cosA = Math.cos(angleRad);
          const sinA = Math.sin(angleRad);
          const leftPct = 50 + ORBIT_RADIUS_PCT * cosA;
          const topPct = 50 + ORBIT_RADIUS_PCT * sinA;

          const fromX = `calc(min(88vw, 340px) * ${(-ORBIT_RADIUS_PCT / 100 * cosA).toFixed(4)})`;
          const fromY = `calc(min(88vw, 340px) * ${(-ORBIT_RADIUS_PCT / 100 * sinA).toFixed(4)})`;

          return (
            <div
              key={subject.id}
              style={{
                left: `${leftPct.toFixed(3)}%`,
                top: `${topPct.toFixed(3)}%`,
                '--radial-from-x': fromX,
                '--radial-from-y': fromY,
                animationDelay: `${idx * 28}ms`,
              }}
              className="animate-radial-item-bloom absolute z-10"
            >
              <button
                type="button"
                data-sound={locked ? 'lock' : 'nav'}
                aria-disabled={locked ? 'true' : undefined}
                aria-label={locked ? `${subject.name} (Sắp mở khóa)` : `Tự luyện ${subject.name}`}
                onClick={() => handleSubjectTap(subject)}
                className={`group flex flex-col items-center justify-center gap-1 select-none focus:outline-none ${
                  locked ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
                } ${isPicked ? 'animate-radial-item-pick' : ''} ${
                  isShaking ? 'animate-locked-shake' : ''
                }`}
              >
                <span
                  className={`relative flex h-12 w-12 items-center justify-center rounded-full border shadow-xs transition-transform duration-150 ${
                    locked
                      ? 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                      : `${circleCls} group-active:scale-92`
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                  {locked && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -bottom-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-slate-600 text-white shadow-2xs dark:border-slate-900 dark:bg-slate-500"
                    >
                      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
                    </span>
                  )}
                </span>

                <span
                  className={`whitespace-nowrap text-[11px] font-semibold leading-none ${
                    locked
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {shortLabel}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>,
    document.body
  );
}
