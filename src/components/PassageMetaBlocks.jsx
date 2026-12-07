import PassageNotes from './PassageNotes';
import MathText from './MathText';

export function PassageIntro({ intro, className = '' }) {
  const clean = typeof intro === 'string' ? intro.trim() : '';
  if (!clean) return null;

  return (
    <p
      className={`mb-3 rounded-xl border border-[#E7E2D5] bg-[#F7F3E9]/65 px-3 py-2 text-[13px] font-medium italic leading-relaxed text-[#57534E] dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 ${className}`}
    >
      <MathText text={clean} />
    </p>
  );
}

export function PassageSource() {
  return null;
}

export function PassageNotesSection({ notes, className = '' }) {
  const hasNotes = Array.isArray(notes)
    ? notes.some((n) => String(n || '').trim().length > 0)
    : typeof notes === 'string' && notes.trim().length > 0;
  if (!hasNotes) return null;

  return (
    <div className={`mt-3 border-t border-[#E7E2D5] pt-3 dark:border-slate-700 ${className}`}>
      <PassageNotes notes={notes} />
    </div>
  );
}
