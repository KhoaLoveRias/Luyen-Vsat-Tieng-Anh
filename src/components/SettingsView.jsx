import { Suspense, lazy, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  KeyRound,
  Library,
  Loader2,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import changelogData from '../data/changelog.json';
import {
  formatDateTimeVi,
  formatLicenseKeyGroups,
  normalizeLicenseKey,
} from '../utils/license';
import { playSwitchSnapSound } from '../utils/sound';
import {
  formatReleaseDateVi,
  formatVersionLabel,
  getLatestChangelogVersion,
  useUpdatePreferences,
} from '../utils/updatePreferences';
import UserAvatar from './UserAvatar';

const AccountInfoView = lazy(() => import('./AccountInfoView'));
const AdminPanelView = lazy(() => import('./AdminPanelView'));
const ExamBankView = lazy(() => import('./ExamBankView'));

function SubViewLoadingFallback({ label = 'Đang tải...' }) {
  return (
    <div className="mx-auto flex w-full max-w-4xl items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2563EB]" />
      <span>{label}</span>
    </div>
  );
}

function ToggleSwitch({ checked, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      data-sound="none"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors active:scale-95 cursor-pointer ${
        checked
          ? 'border-blue-600 bg-blue-600'
          : 'border-slate-300 bg-slate-200 dark:border-slate-600 dark:bg-slate-700'
      }`}
    >
      <span
        className={`switch-thumb-spring block h-5 w-5 rounded-full bg-white shadow-xs ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function SettingsView({
  soundEnabled = true,
  onToggleSound,
  assistantEnabled = true,
  onToggleAssistant,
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
  licenseStatus = null,
  onRedeemLicense = null,
  onOpenUpdateNotice = null,
  userId = undefined,
}) {
  const [activeSubView, setActiveSubView] = useState(initialSubView || 'main'); // 'main' | 'account' | 'exam-bank' | 'admin'
  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'updates'
  const { hideUpdatePopup, setHideUpdatePopup } = useUpdatePreferences(userId);
  const [showRenewInput, setShowRenewInput] = useState(false);
  const [renewKeyInput, setRenewKeyInput] = useState('');
  const [renewSubmitting, setRenewSubmitting] = useState(false);
  const [renewFeedback, setRenewFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const handleRenewSubmit = async (event) => {
    event.preventDefault();
    if (renewSubmitting || !onRedeemLicense) return;
    const clean = normalizeLicenseKey(renewKeyInput);
    if (clean.length !== 16) {
      setRenewFeedback({ type: 'error', text: 'Vui lòng nhập đủ 16 ký tự mã kích hoạt.' });
      return;
    }
    setRenewSubmitting(true);
    setRenewFeedback(null);
    try {
      const res = await onRedeemLicense(clean);
      if (res?.ok) {
        setRenewKeyInput('');
        setShowRenewInput(false);
        setRenewFeedback({
          type: 'success',
          text: `Đã cập nhật gói ${res.license?.planLabel || 'bản quyền'} thành công.`,
        });
      } else {
        setRenewFeedback({
          type: 'error',
          text: res?.error || 'Mã kích hoạt không hợp lệ hoặc đã được sử dụng.',
        });
      }
    } finally {
      setRenewSubmitting(false);
    }
  };

  useEffect(() => {
    if (initialSubViewNonce > 0) {
      setActiveSubView(initialSubView || 'main');
    }
  }, [initialSubView, initialSubViewNonce]);

  if (activeSubView === 'account') {
    return (
      <Suspense fallback={<SubViewLoadingFallback label="Đang tải thông tin tài khoản..." />}>
        <AccountInfoView
          userProfile={userProfile}
          onSaveProfile={onSaveProfile}
          onExit={() => {
            setActiveSubView('main');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          subjectConfig={subjectConfig}
        />
      </Suspense>
    );
  }

  if (activeSubView === 'exam-bank') {
    return (
      <Suspense fallback={<SubViewLoadingFallback label="Đang tải kho đề..." />}>
        <ExamBankView
          onBack={() => {
            setActiveSubView('main');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          subjectConfig={subjectConfig}
        />
      </Suspense>
    );
  }

  if (activeSubView === 'admin' && isAdmin) {
    return (
      <Suspense fallback={<SubViewLoadingFallback label="Đang tải Admin Panel..." />}>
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
      </Suspense>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 py-1 sm:space-y-5 sm:py-2">
      {/* Header Card */}
      <section className="card-3d rounded-2xl p-4 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400 sm:h-14 sm:w-14">
            <Settings className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl lg:text-2xl">
              Cài đặt
            </h1>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Tùy chỉnh trải nghiệm học tập • Tự động lưu và đồng bộ đám mây
            </p>
          </div>
        </div>
      </section>

      {/* Settings Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Danh mục cài đặt"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/80 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:border-slate-800 dark:bg-slate-900/90 sm:inline-flex"
      >
        <button
          type="button"
          role="tab"
          data-sound="tick"
          aria-selected={activeTab === 'general'}
          onClick={() => setActiveTab('general')}
          className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
            activeTab === 'general'
              ? 'bg-white text-[#2563EB] shadow-xs dark:bg-slate-800 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Cài đặt chung</span>
        </button>

        <button
          type="button"
          role="tab"
          data-sound="tick"
          aria-selected={activeTab === 'updates'}
          onClick={() => setActiveTab('updates')}
          className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
            activeTab === 'updates'
              ? 'bg-white text-[#2563EB] shadow-xs dark:bg-slate-800 dark:text-blue-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <span>Thông báo cập nhật</span>
        </button>
      </div>

      {activeTab === 'updates' ? (
        <div className="space-y-4 sm:space-y-5">
          {/* 1. Công tắc ẩn thông báo cập nhật */}
          <section className="card-3d rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    hideUpdatePopup
                      ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400'
                      : 'border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400'
                  }`}
                >
                  {hideUpdatePopup ? (
                    <BellOff className="h-5 w-5" strokeWidth={2.2} />
                  ) : (
                    <Bell className="h-5 w-5" strokeWidth={2.2} />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                    Ẩn thông báo cập nhật
                  </h2>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-[13px]">
                    Không tự động bật pop-up thông báo tính năng mới mỗi khi ứng dụng nâng cấp phiên bản.
                  </p>
                </div>
              </div>

              <ToggleSwitch
                checked={hideUpdatePopup}
                onToggle={() => {
                  const next = !hideUpdatePopup;
                  playSwitchSnapSound(!next);
                  setHideUpdatePopup(next);
                }}
                label="Ẩn thông báo cập nhật"
              />
            </div>
          </section>

          {/* 2. Thông tin phiên bản hiện tại & Mở pop-up */}
          <section className="card-3d rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
                  <Sparkles className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      Phiên bản hiện tại:
                    </h2>
                    <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-blue-700 dark:border-sky-500/30 dark:bg-sky-950/60 dark:text-sky-300">
                      {formatVersionLabel(getLatestChangelogVersion(changelogData))}
                    </span>
                  </div>
                  {changelogData.releases?.[0]?.date && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-[13px]">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                      <span>
                        Cập nhật ngày {formatReleaseDateVi(changelogData.releases[0].date)}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                data-sound="tick"
                onClick={() => onOpenUpdateNotice?.()}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer sm:self-center"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Xem ghi chú cập nhật</span>
              </button>
            </div>

            {Array.isArray(changelogData.releases) && changelogData.releases.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Lịch sử phiên bản gần đây
                </p>
                <div className="space-y-2.5">
                  {changelogData.releases.map((rel) => {
                    const verLabel = formatVersionLabel(rel.version);
                    const dateLabel = formatReleaseDateVi(rel.date);
                    return (
                      <div
                        key={verLabel}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {verLabel}
                          </span>
                          {dateLabel && (
                            <span className="text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                              {dateLabel}
                            </span>
                          )}
                        </div>
                        <ul className="mt-2 space-y-1">
                          {(rel.highlights || []).map((text, idx) => (
                            <li
                              key={`${verLabel}-${idx}`}
                              className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB] dark:bg-sky-400"
                              />
                              <span>{text}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <>

      {/* 0. Thông tin tài khoản */}
      <button
        type="button"
        onClick={() => {
          setActiveSubView('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:p-5 cursor-pointer"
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
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-xs dark:border-slate-900"
                >
                  <User className="h-2.5 w-2.5" strokeWidth={2.8} />
                </span>
              </div>
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400">
                <User className="h-5 w-5" strokeWidth={2.2} />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                  Thông tin tài khoản
                </h2>
                {userProfile?.username && (
                  <span className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-300">
                    @{userProfile.username}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[13px]">
                {userProfile?.displayName
                  ? `${userProfile.displayName} • Chỉnh sửa tên hiển thị, mật khẩu & avatar`
                  : 'Chỉnh sửa tên hiển thị, xem mật khẩu và đổi avatar'}
              </p>
            </div>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
          </span>
        </div>
      </button>

      {/* 0.25. Thông tin Bản quyền & Thời gian còn lại */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#1D4ED8] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
              <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                  Bản quyền tài khoản
                </h2>
                {isAdmin ? (
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8] dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                    Quản trị viên
                  </span>
                ) : licenseStatus?.isLifetime ? (
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    Vĩnh viễn
                  </span>
                ) : licenseStatus?.isActive ? (
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    {licenseStatus.remainingLabel}
                  </span>
                ) : (
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    Chưa kích hoạt
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-xs font-medium leading-relaxed tabular-nums text-slate-600 dark:text-slate-400">
                {isAdmin
                  ? 'Tài khoản quản trị hệ thống — không giới hạn thời gian sử dụng.'
                  : licenseStatus?.isLifetime
                    ? `Gói ${licenseStatus.planLabel} • Không giới hạn thời gian sử dụng.`
                    : licenseStatus?.isActive && licenseStatus?.expiresAt
                      ? `Gói ${licenseStatus.planLabel} • Hết hạn lúc ${formatDateTimeVi(licenseStatus.expiresAt)}`
                      : 'Nhập mã License Key 16 ký tự để kích hoạt hoặc gia hạn.'}
              </p>
            </div>
          </div>

          {!isAdmin && !licenseStatus?.isLifetime && onRedeemLicense && (
            <button
              type="button"
              data-sound="tick"
              onClick={() => {
                setShowRenewInput((prev) => !prev);
                setRenewFeedback(null);
              }}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer sm:self-center"
            >
              <KeyRound className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>{showRenewInput ? 'Đóng' : 'Gia hạn key'}</span>
            </button>
          )}
        </div>

        {showRenewInput && !isAdmin && !licenseStatus?.isLifetime && onRedeemLicense && (
          <form onSubmit={handleRenewSubmit} className="mt-3.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={renewKeyInput}
                onChange={(e) => {
                  setRenewFeedback(null);
                  setRenewKeyInput(formatLicenseKeyGroups(e.target.value));
                }}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                maxLength={19}
                autoComplete="off"
                spellCheck={false}
                className="h-10 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 font-mono text-sm font-semibold tracking-wider text-slate-900 uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={renewSubmitting || normalizeLicenseKey(renewKeyInput).length !== 16}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1E40AF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {renewSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang kích hoạt...</span>
                  </>
                ) : (
                  <span>Kích hoạt</span>
                )}
              </button>
            </div>
          </form>
        )}

        {renewFeedback && (
          <div
            role={renewFeedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              renewFeedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            {renewFeedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            )}
            <span>{renewFeedback.text}</span>
          </div>
        )}
      </section>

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
        className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:p-5 cursor-pointer"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
              <Library className="h-5 w-5" strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Kho đề
              </h2>
              <p className="mt-0.5 truncate text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[13px]">
                Kho đề thi V-SAT 8 môn học • Xem đề &amp; xuất PDF khổ A4
              </p>
            </div>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
          </span>
        </div>
      </button>

      {/* 0.6. Xem lại hướng dẫn sử dụng (Mobile-only) */}
      {onOpenOnboarding && (
        <button
          type="button"
          data-sound="nav"
          onClick={() => onOpenOnboarding()}
          className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:p-5 cursor-pointer md:hidden"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-400">
                <Compass className="h-5 w-5" strokeWidth={2.2} />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                  Xem lại hướng dẫn sử dụng
                </h2>
                <p className="mt-0.5 truncate text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[13px]">
                  Giới thiệu 4 tính năng nổi bật của V-SAT Practice
                </p>
              </div>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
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
          className="card-3d-interactive w-full rounded-2xl p-4 text-left sm:p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Crown className="h-5 w-5" strokeWidth={2.2} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                    Admin Panel
                  </h2>
                  <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
                    ADMIN
                  </span>
                  {maintenanceConfig?.isMaintenance && (
                    <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                      Đang bảo trì
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[13px]">
                  Quản trị hệ thống • Bật/tắt chế độ bảo trì thời gian thực
                </p>
              </div>
            </div>

            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
            </span>
          </div>
        </button>
      )}

      {/* 1. Âm thanh hiệu ứng */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                soundEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-400'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {soundEnabled ? (
                <Volume2 key="sound-on" className="animate-icon-bounce-pop h-5 w-5" strokeWidth={2.2} />
              ) : (
                <VolumeX key="sound-off" className="animate-icon-bounce-pop h-5 w-5" strokeWidth={2.2} />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Âm thanh hiệu ứng
              </h2>
              <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-[13px]">
                Phát âm thanh phản hồi khi trả lời đúng, sai hoặc hoàn thành nhiệm vụ.
              </p>
            </div>
          </div>

          <ToggleSwitch
            checked={soundEnabled}
            onToggle={onToggleSound}
            label="Bật hoặc tắt âm thanh hiệu ứng"
          />
        </div>
      </section>

      {/* 2. Trợ lý ảo */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                assistantEnabled
                  ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400'
                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <Bot className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Trợ lý ảo
              </h2>
              <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-[13px]">
                Hiển thị trợ lý AI giải bài tập trên thanh điều hướng và khung luyện tập.
              </p>
            </div>
          </div>

          <ToggleSwitch
            checked={assistantEnabled}
            onToggle={onToggleAssistant}
            label="Bật hoặc tắt Trợ lý ảo"
          />
        </div>
      </section>

      {/* 3. Giao diện Sáng / Tối */}
      <section className="card-3d rounded-2xl p-4 sm:p-5">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              darkMode
                ? 'border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-400'
                : 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400'
            }`}
          >
            {darkMode ? (
              <Moon key="dark" className="animate-icon-spin-pop h-5 w-5" strokeWidth={2.2} />
            ) : (
              <Sun key="light" className="animate-icon-spin-pop h-5 w-5" strokeWidth={2.2} />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              Giao diện hiển thị
            </h2>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-[13px]">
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
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] sm:text-sm cursor-pointer ${
              !darkMode
                ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Sun className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>Sáng</span>
          </button>

          <button
            type="button"
            data-sound="none"
            onClick={() => onSetDarkMode?.(true)}
            aria-pressed={darkMode}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] sm:text-sm cursor-pointer ${
              darkMode
                ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Moon className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>Tối</span>
          </button>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
