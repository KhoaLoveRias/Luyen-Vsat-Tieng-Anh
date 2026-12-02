import { useEffect } from 'react';
import { ChevronDown, PlusSquare, Share, X } from 'lucide-react';
import VsatLogo from './VsatLogo';

export default function IosInstallGuideModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn cài ứng dụng ra màn hình chính"
      className="fixed inset-0 z-[60] flex items-end justify-center px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:items-center sm:pb-4"
    >
      <div
        onClick={() => onClose?.()}
        className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/45 backdrop-blur-sm"
      />

      <div className="animate-modal-pop-in relative z-10 w-full max-w-sm rounded-2xl border-2 border-[#E5E5E5] bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <VsatLogo variant="icon" size="sm" className="shrink-0" ariaLabel="V-SAT Practice" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Cài V-SAT thành App
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Mở tràn viền, không thanh địa chỉ Safari
              </p>
            </div>
          </div>
          <button
            type="button"
            data-sound="back"
            onClick={() => onClose?.()}
            aria-label="Đóng hướng dẫn"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-100 bg-sky-50/60 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/50">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-[11px] font-bold text-white">
              1
            </span>
            <p>
              <strong>Bước 1:</strong> Bấm vào biểu tượng{' '}
              <span className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-sky-700">
                <Share className="h-3 w-3" /> Chia sẻ
              </span>{' '}
              (ô vuông có mũi tên chỉ lên) ở thanh công cụ phía dưới Safari.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/50">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
              2
            </span>
            <p>
              <strong>Bước 2:</strong> Vuốt xuống chọn{' '}
              <span className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 font-semibold text-indigo-700 ring-1 ring-indigo-200 dark:bg-slate-800 dark:text-indigo-300 dark:ring-indigo-700">
                <PlusSquare className="h-3 w-3" /> Thêm vào MH chính
              </span>{' '}
              (Add to Home Screen) rồi bấm <strong>Thêm</strong>.
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Nút Chia sẻ nằm ngay cạnh dưới Safari
          </span>
          <button
            type="button"
            data-sound="back"
            onClick={() => onClose?.()}
            className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 sm:hidden"
        >
          <div className="flex h-6 w-6 animate-bounce items-center justify-center rounded-full border border-sky-200 bg-white text-sky-600 shadow-md dark:border-sky-700 dark:bg-slate-800 dark:text-sky-400">
            <ChevronDown className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
