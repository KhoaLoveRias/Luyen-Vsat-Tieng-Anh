import { FlaskConical } from 'lucide-react';

export default function ExamConstantsBanner({ note, className = '' }) {
  if (!note || !String(note).trim()) return null;

  return (
    <div
      role="note"
      aria-label="Dữ kiện nguyên tử khối và hằng số"
      className={`flex items-start gap-2.5 rounded-2xl border border-amber-200/90 bg-amber-50/85 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-amber-950 shadow-2xs dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-100 sm:text-xs ${className}`}
    >
      <FlaskConical
        className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
        strokeWidth={2.3}
      />
      <p className="min-w-0 font-semibold">{note}</p>
    </div>
  );
}
