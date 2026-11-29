import { Bot, Moon, Settings, Sun, Volume2, VolumeX } from 'lucide-react';

function Toggle3D({ checked, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-10 w-[72px] shrink-0 items-center rounded-2xl border-2 border-b-4 p-1 transition-all active:translate-y-[2px] active:border-b-2 cursor-pointer ${
        checked
          ? 'border-[#46A302] bg-[#58CC02]'
          : 'border-[#D4D4D4] bg-[#E5E5E5] dark:border-slate-600 dark:bg-slate-700'
      }`}
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-xl border-2 border-b-2 bg-white text-[10px] font-black shadow-sm transition-transform duration-200 ${
          checked
            ? 'translate-x-8 border-[#E2E8F0] text-[#46A302]'
            : 'translate-x-0 border-[#CBD5E1] text-[#777777]'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

export default function SettingsView({
  soundEnabled = true,
  onToggleSound,
  seonghyeonEnabled = true,
  onToggleSeonghyeon,
  darkMode = false,
  onSetDarkMode,
  subjectConfig = null,
}) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 py-1 sm:space-y-5 sm:py-2">
      {/* Header Card */}
      <section className="card-3d relative overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:border-b-8 sm:p-6">
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
            subjectConfig?.accent?.headerGlow || 'from-[#1CB0F6] via-[#10B981] to-[#A55EEA]'
          }`}
        />
        <div className="flex items-center gap-3.5 pt-0.5">
          <div className="icon-3d flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] sm:h-14 sm:w-14">
            <Settings className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-black tracking-tight text-[#3C3C3C] sm:text-xl lg:text-2xl">
              Cài đặt
            </h1>
            <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#777777] sm:text-sm">
              Tùy chỉnh trải nghiệm học tập • Tự động lưu và đồng bộ đám mây
            </p>
          </div>
        </div>
      </section>

      {/* 1. Âm thanh hiệu ứng */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <div
              className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                soundEnabled
                  ? 'border-[#89E219] bg-[#D7FFB8] text-[#46A302]'
                  : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#777777]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-5 w-5" strokeWidth={2.5} />
              ) : (
                <VolumeX className="h-5 w-5" strokeWidth={2.5} />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                Âm thanh hiệu ứng
              </h2>
              <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                Phát âm thanh phản hồi khi trả lời đúng, sai hoặc hoàn thành nhiệm vụ.
              </p>
            </div>
          </div>

          <Toggle3D
            checked={soundEnabled}
            onToggle={onToggleSound}
            label="Bật hoặc tắt âm thanh hiệu ứng"
          />
        </div>
      </section>

      {/* 2. Trợ lý ảo Seonghyeon */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <div
              className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                seonghyeonEnabled
                  ? 'border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                  : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#777777]'
              }`}
            >
              <Bot className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                Trợ lý ảo Seonghyeon
              </h2>
              <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                Hiển thị trợ lý AI giải bài tập trên thanh điều hướng và khung luyện tập.
              </p>
            </div>
          </div>

          <Toggle3D
            checked={seonghyeonEnabled}
            onToggle={onToggleSeonghyeon}
            label="Bật hoặc tắt trợ lý ảo Seonghyeon"
          />
        </div>
      </section>

      {/* 3. Giao diện Sáng / Tối */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div
            className={`icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              darkMode
                ? 'border-[#CE82FF] bg-[#F0DEFF] text-[#7D43C7]'
                : 'border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]'
            }`}
          >
            {darkMode ? (
              <Moon className="h-5 w-5" strokeWidth={2.5} />
            ) : (
              <Sun className="h-5 w-5" strokeWidth={2.5} />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
              Giao diện hiển thị
            </h2>
            <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
              Chọn chế độ Sáng mặc định hoặc chế độ Tối dịu mắt khi học ban đêm.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onSetDarkMode?.(false)}
            aria-pressed={!darkMode}
            className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-3 text-xs font-extrabold transition-all active:translate-y-[2px] active:border-b-2 sm:text-sm cursor-pointer ${
              !darkMode
                ? 'border-[#E58600] bg-[#FF9600] text-white'
                : 'border-[#E5E5E5] bg-white text-[#555555] hover:border-[#FFC800]'
            }`}
          >
            <Sun className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>Sáng</span>
          </button>

          <button
            type="button"
            onClick={() => onSetDarkMode?.(true)}
            aria-pressed={darkMode}
            className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-3 text-xs font-extrabold transition-all active:translate-y-[2px] active:border-b-2 sm:text-sm cursor-pointer ${
              darkMode
                ? 'border-[#8854D0] bg-[#A55EEA] text-white'
                : 'border-[#E5E5E5] bg-white text-[#555555] hover:border-[#CE82FF]'
            }`}
          >
            <Moon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>Tối</span>
          </button>
        </div>
      </section>
    </div>
  );
}
