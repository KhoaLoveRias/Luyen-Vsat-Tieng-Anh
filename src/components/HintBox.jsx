import { useState } from 'react';

export default function HintBox({ hint, label = 'Gợi ý', className = '' }) {
  const [open, setOpen] = useState(false);

  if (!hint) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition cursor-pointer ${
          open
            ? 'border-amber-300 bg-amber-100 text-amber-900'
            : 'border-amber-200/90 bg-amber-50/80 text-amber-800 hover:bg-amber-100/80'
        }`}
      >
        <span>💡 {open ? `Ẩn ${label.toLowerCase()}` : label}</span>
      </button>

      {open && (
        <div className="mt-1.5 rounded-lg border border-amber-200/80 bg-amber-50/90 px-2.5 py-1.5 text-xs leading-relaxed text-amber-950">
          <span className="font-semibold text-amber-900">Gợi ý: </span>
          {hint}
        </div>
      )}
    </div>
  );
}
