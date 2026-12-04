import { useEffect, useState } from 'react';
import {
  Bot,
  ChevronRight,
  Compass,
  Crown,
  Library,
  Moon,
  Settings,
  Sun,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import AccountInfoView from './AccountInfoView';
import AdminPanelView from './AdminPanelView';
import ExamBankView from './ExamBankView';
import UserAvatar from './UserAvatar';

function Toggle3D({ checked, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      data-sound="none"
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
        className={`switch-thumb-spring flex h-7 w-7 items-center justify-center rounded-xl border-2 border-b-2 bg-white text-[10px] font-black shadow-sm ${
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
  userProfile = null,
  onSaveProfile,
  isAdmin = false,
  maintenanceConfig = null,
  onUpdateMaintenance,
  vsatRounds = null,
  onUpdateVsatRounds,
  initialSubView = 'main',
  initialSubViewNonce = 0,
  onOpenExamBank = null,
  onOpenOnboarding = null,
}) {
  const [activeSubView, setActiveSubView] = useState(initialSubView || 'main'); // 'main' | 'account' | 'exam-bank' | 'admin'

  useEffect(() => {
    if (initialSubViewNonce > 0) {
      setActiveSubView(initialSubView || 'main');
    }
  }, [initialSubView, initialSubViewNonce]);

  if (activeSubView === 'account') {
    return (
      <AccountInfoView
        userProfile={userProfile}
        onSaveProfile={onSaveProfile}
        onExit={() => {
          setActiveSubView('main');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        subjectConfig={subjectConfig}
      />
    );
  }

  if (activeSubView === 'exam-bank') {
    return (
      <ExamBankView
        onBack={() => {
          setActiveSubView('main');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        subjectConfig={subjectConfig}
      />
    );
  }

  if (activeSubView === 'admin' && isAdmin) {
    return (
      <AdminPanelView
        maintenanceConfig={maintenanceConfig}
        onUpdateMaintenance={onUpdateMaintenance}
        vsatRounds={vsatRounds}
        onUpdateVsatRounds={onUpdateVsatRounds}
        onBack={() => {
          setActiveSubView('main');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        subjectConfig={subjectConfig}
        userProfile={userProfile}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 py-1 sm:space-y-5 sm:py-2">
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

      {/* 0. Thông tin tài khoản */}
      <button
        type="button"
        onClick={() => {
          setActiveSubView('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:rounded-3xl sm:p-5 cursor-pointer"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            {userProfile?.avatar ? (
              <div className="relative shrink-0">
                <UserAvatar
                  avatarId={userProfile.avatar}
                  size="md"
                  title={userProfile?.displayName || 'Thông tin tài khoản'}
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#1CB0F6] text-white shadow-xs"
                >
                  <User className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              </div>
            ) : (
              <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]">
                <User className="h-5 w-5" strokeWidth={2.5} />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                  Thông tin tài khoản
                </h2>
                {userProfile?.username && (
                  <span className="rounded-lg border border-[#BAE6FD] bg-[#EAF7FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1899D6]">
                    @{userProfile.username}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                {userProfile?.displayName
                  ? `${userProfile.displayName} • Chỉnh sửa tên hiển thị, mật khẩu & avatar`
                  : 'Chỉnh sửa tên hiển thị, xem mật khẩu và đổi avatar'}
              </p>
            </div>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] text-[#555555]">
            <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
          </span>
        </div>
      </button>

      {/* 0.5. Kho đề */}
      <button
        type="button"
        data-sound="nav"
        onClick={() => {
          if (onOpenExamBank) {
            onOpenExamBank();
            return;
          }
          setActiveSubView('exam-bank');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:rounded-3xl sm:p-5 cursor-pointer"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]">
              <Library className="h-5 w-5" strokeWidth={2.5} />
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                Kho đề
              </h2>
              <p className="mt-0.5 truncate text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                Kho đề thi V-SAT 8 môn học • Xem đề &amp; xuất PDF khổ A4
              </p>
            </div>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] text-[#555555]">
            <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
          </span>
        </div>
      </button>

      {/* 0.6. Xem lại hướng dẫn sử dụng (Mobile-only) */}
      {onOpenOnboarding && (
        <button
          type="button"
          data-sound="nav"
          onClick={() => onOpenOnboarding()}
          className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:rounded-3xl sm:p-5 cursor-pointer md:hidden"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]">
                <Compass className="h-5 w-5" strokeWidth={2.5} />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                  Xem lại hướng dẫn sử dụng
                </h2>
                <p className="mt-0.5 truncate text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                  Giới thiệu 4 tính năng nổi bật của V-SAT Practice
                </p>
              </div>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] text-[#555555]">
              <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
            </span>
          </div>
        </button>
      )}

      {/* 0.75. Admin Panel (chỉ hiển thị với tài khoản quản trị) */}
      {isAdmin && (
        <button
          type="button"
          data-sound="nav"
          onClick={() => {
            setActiveSubView('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:rounded-3xl sm:p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#CE82FF] bg-[#F0DEFF] text-[#7D43C7]">
                <Crown className="h-5 w-5" strokeWidth={2.5} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                    Admin Panel
                  </h2>
                  <span className="rounded-lg border border-[#CE82FF] bg-[#F0DEFF] px-2 py-0.5 text-[10px] font-black uppercase text-[#7D43C7]">
                    ADMIN
                  </span>
                  {maintenanceConfig?.isMaintenance && (
                    <span className="rounded-lg border border-[#FF9E9E] bg-[#FFDFE0] px-2 py-0.5 text-[10px] font-black text-[#EA2B2B]">
                      Đang bảo trì
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs font-semibold leading-relaxed text-[#777777] sm:text-[13px]">
                  Quản trị hệ thống • Bật/tắt chế độ bảo trì thời gian thực
                </p>
              </div>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] text-[#555555]">
              <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
            </span>
          </div>
        </button>
      )}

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
                <Volume2 key="sound-on" className="animate-icon-bounce-pop h-5 w-5" strokeWidth={2.5} />
              ) : (
                <VolumeX key="sound-off" className="animate-icon-bounce-pop h-5 w-5" strokeWidth={2.5} />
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
              <Moon key="dark" className="animate-icon-spin-pop h-5 w-5" strokeWidth={2.5} />
            ) : (
              <Sun key="light" className="animate-icon-spin-pop h-5 w-5" strokeWidth={2.5} />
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
            data-sound="none"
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
            data-sound="none"
            onClick={() => onSetDarkMode?.(true)}
            aria-pressed={darkMode}
            className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-3 text-xs font-extrabold transition-all active:translate-y-[2px] active:border-b-2 sm:text-sm cursor-pointer ${
              darkMode
                ? 'border-[#8854D0] bg-[#A55EEA] text-white'
                : 'border-[#E5E5E5] bg-white text-[#555555] hover:border-[#CE82FF] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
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
