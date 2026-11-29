import { useEffect, useState } from 'react';
import { LogOut, RefreshCw, Settings, Wrench } from 'lucide-react';
import { DEFAULT_MAINTENANCE_MESSAGE } from '../config/admin';

export default function MaintenanceOverlay({
  message = DEFAULT_MAINTENANCE_MESSAGE,
  onLogout,
}) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const displayMessage =
    typeof message === 'string' && message.trim() ? message : DEFAULT_MAINTENANCE_MESSAGE;

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="maintenance-title"
      aria-describedby="maintenance-message"
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-study-canvas/95 p-4 backdrop-blur-md sm:p-6"
    >
      <section className="card-3d relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-b-8 p-6 text-center shadow-2xl sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#FF9600] via-[#FFC800] to-[#FF4B4B]"
        />

        {/* Gamified 3D Wrench & Gear Icon Badge */}
        <div className="relative mx-auto mt-2 flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24">
          <div className="icon-3d flex h-20 w-20 items-center justify-center rounded-3xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700] sm:h-24 sm:w-24">
            <Wrench className="h-9 w-9 sm:h-11 sm:w-11" strokeWidth={2.5} />
          </div>
          <span
            aria-hidden="true"
            className="icon-3d absolute -bottom-1.5 -right-1.5 flex h-9 w-9 items-center justify-center rounded-2xl border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]"
          >
            <Settings className="h-4 w-4 animate-spin" style={{ animationDuration: '6s' }} strokeWidth={2.5} />
          </span>
        </div>

        <div className="mt-5 space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#EA2B2B]">
            <span className="h-2 w-2 rounded-full bg-[#EA2B2B] animate-pulse" />
            <span>Thông báo hệ thống</span>
          </span>

          <h1
            id="maintenance-title"
            className="text-2xl font-black tracking-tight text-[#3C3C3C] sm:text-3xl"
          >
            ĐANG BẢO TRÌ
          </h1>
        </div>

        <div
          id="maintenance-message"
          className="mt-4 rounded-2xl border-2 border-b-4 border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm font-bold leading-relaxed text-[#555555] sm:p-5 sm:text-base"
        >
          {displayMessage}
        </div>

        <div className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#84D8FF] bg-[#EAF7FF] px-4 py-2.5 text-xs font-extrabold text-[#1899D6]">
          <RefreshCw className="h-4 w-4 shrink-0 animate-spin" style={{ animationDuration: '3s' }} strokeWidth={2.5} />
          <span>Hệ thống sẽ tự động mở lại ngay khi bảo trì hoàn tất</span>
        </div>

        {onLogout && (
          <div className="mt-4 border-t-2 border-[#E2E8F0] pt-4">
            <button
              type="button"
              data-sound="tick"
              disabled={isLoggingOut}
              onClick={async () => {
                if (isLoggingOut) return;
                setIsLoggingOut(true);
                try {
                  await onLogout();
                } finally {
                  setIsLoggingOut(false);
                }
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl btn-3d btn-3d-white px-4 text-xs font-extrabold text-[#555555] hover:text-[#EA2B2B] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
              <span>{isLoggingOut ? 'Đang đăng xuất...' : 'Đăng xuất / Đổi tài khoản'}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
