import { useState } from 'react';
import { Lightbulb } from 'lucide-react';

export default function HintBox({ hint, label = 'Gợi ý', className = '' }) {
  const [open, setOpen] = useState(false);

  if (!hint) return null;

  return (
    <div className={className}>
      <button
        type="button"
        data-sound="magic"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-b-[3px] px-2.5 py-0.5 text-xs font-extrabold transition active:translate-y-[1px] active:border-b-2 cursor-pointer ${
          open
            ? 'border-[#E58600] bg-[#FFF0CC] text-[#9A5300]'
            : 'border-[#FFC800] bg-[#FFF8E1] text-[#B86800] hover:bg-[#FFF0CC]'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#E58600]" strokeWidth={2.5} />
        <span>{open ? `Ẩn ${label.toLowerCase()}` : label}</span>
      </button>

      {open && (
        <div className="mt-2 rounded-xl border-2 border-[#FFD966] bg-[#FFFBEB] px-3 py-2 text-xs font-semibold leading-relaxed text-[#78350F]">
          <span className="font-extrabold text-[#B45309]">Gợi ý: </span>
          {hint}
        </div>
      )}
    </div>
  );
}
