import MathText from './MathText';

export default function PassageNotes({ notes, className = '' }) {
  const list = Array.isArray(notes)
    ? notes.map((n) => String(n || '').trim()).filter(Boolean)
    : typeof notes === 'string' && notes.trim()
      ? [notes.trim()]
      : [];

  if (list.length === 0) return null;

  return (
    <div
      className={`rounded-xl border border-[#E7E2D5] bg-[#F7F3E9]/80 px-3 py-2 text-[11.5px] font-medium leading-relaxed text-[#57534E] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 ${className}`}
    >
      <p className="mb-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#78716C] dark:text-slate-400">
        Chú thích
      </p>
      <div className="space-y-1">
        {list.map((note, idx) => (
          <p key={idx} className="whitespace-pre-line">
            <MathText text={note} />
          </p>
        ))}
      </div>
    </div>
  );
}
