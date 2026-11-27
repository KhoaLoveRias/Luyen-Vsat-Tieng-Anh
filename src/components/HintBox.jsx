import { useState } from 'react';
import { Lightbulb } from 'lucide-react';

export default function HintBox({ hint, label = 'Gợi ý', className = '' }) {
  const [open, setOpen] = useState(false);

  if (!hint) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
          open
            ? 'border-amber-300 bg-amber-100 text-amber-900'
            : 'border-amber-200/90 bg-amber-50/80 text-amber-800 hover:bg-amber-100/80'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
        <span>💡 {open ? `Ẩn ${label.toLowerCase()}` : label}</span>
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-amber-200/90 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 shadow-2xs sm:text-sm">
          <span className="font-semibold text-amber-900">Gợi ý: </span>
          {hint}
        </div>
      )}
    </div>
  );
}
