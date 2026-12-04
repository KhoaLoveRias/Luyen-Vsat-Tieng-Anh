import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Save,
  Sparkles,
  User,
} from 'lucide-react';
import { DEFAULT_AVATAR_ID, USER_AVATARS, isCustomAvatarUrl } from '../config/avatars';
import { compressAvatarImage } from '../utils/avatarImage';
import {
  playBackSound,
  playLockThudSound,
  playSuccessChimeSound,
  playSwitchSnapSound,
} from '../utils/sound';
import UserAvatar from './UserAvatar';

export default function AccountInfoView({
  userProfile = null,
  onSaveProfile,
  onExit,
  subjectConfig = null,
}) {
  const initialDisplayName = String(userProfile?.displayName || '').trim();
  const initialAvatar = userProfile?.avatar || DEFAULT_AVATAR_ID;
  const username = userProfile?.username || '';

  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setDisplayName(initialDisplayName);
    setAvatar(initialAvatar);
    setCurrentPassword('');
    setNewPassword('');
  }, [initialDisplayName, initialAvatar]);

  const isDirty =
    displayName.trim() !== initialDisplayName ||
    avatar !== initialAvatar ||
    newPassword.length > 0;

  useEffect(() => {
    if (!showUnsavedModal) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) {
        setShowUnsavedModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showUnsavedModal, saving]);

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setUploadingAvatar(true);
    try {
      const dataUrl = await compressAvatarImage(file, { maxSize: 200, quality: 0.8 });
      setAvatar(dataUrl);
    } catch (err) {
      playLockThudSound();
      setError(err?.message || 'Không thể xử lý ảnh đại diện. Vui lòng thử lại.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (saving) return false;
    setError('');

    const cleanName = displayName.trim();
    if (!cleanName) {
      playLockThudSound();
      setError('Tên hiển thị không được để trống.');
      setShowUnsavedModal(false);
      return false;
    }

    if (newPassword.length > 0 && newPassword.length < 6) {
      playLockThudSound();
      setError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      setShowUnsavedModal(false);
      return false;
    }

    setSaving(true);
    try {
      const result = await onSaveProfile?.({
        displayName: cleanName,
        avatar,
        currentPassword,
        newPassword,
      });
      if (result !== false && result?.ok !== false) {
        playSuccessChimeSound();
        setShowUnsavedModal(false);
        onExit?.();
        return true;
      }
      playLockThudSound();
      if (result?.error) {
        setError(result.error);
      }
      setShowUnsavedModal(false);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleExitClick = () => {
    if (saving) return;
    if (!isDirty) {
      playBackSound();
      onExit?.();
      return;
    }
    playLockThudSound();
    setShowUnsavedModal(true);
  };

  const handleDiscardAndExit = () => {
    if (saving) return;
    setShowUnsavedModal(false);
    setDisplayName(initialDisplayName);
    setAvatar(initialAvatar);
    setPassword(storedPassword);
    setError('');
    onExit?.();
  };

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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <div className="flex min-w-0 items-center gap-3.5">
            <UserAvatar avatarId={avatar} size="lg" title={displayName || 'Tài khoản'} />
            <div className="min-w-0">
              <h1 className="text-lg font-black tracking-tight text-[#3C3C3C] sm:text-xl lg:text-2xl">
                Thông tin tài khoản
              </h1>
              <p className="mt-0.5 text-xs font-bold leading-relaxed text-[#777777] sm:text-sm">
                Cập nhật tên hiển thị, kiểm tra bảo mật &amp; tùy chỉnh ảnh đại diện
              </p>
            </div>
          </div>

          <button
            type="button"
            data-sound="none"
            disabled={saving}
            onClick={handleExitClick}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl btn-3d btn-3d-white px-3.5 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>Thoát</span>
          </button>
        </div>
      </section>

      {/* Account Fields Card */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-6 space-y-4 sm:space-y-5">
        {/* Tên Hiển Thị */}
        <div>
          <label
            htmlFor="account-display-name"
            className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]"
          >
            Tên hiển thị
          </label>
          <div className="relative">
            <Sparkles
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              strokeWidth={2.5}
            />
            <input
              id="account-display-name"
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Nhập tên hiển thị của bạn"
              maxLength={30}
              className="h-11 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-3.5 text-base font-bold text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#9CA3AF] focus:border-[#1CB0F6] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>
          <p className="mt-1 text-[11px] font-semibold text-[#94A3B8]">
            Hiển thị trên màn hình chính, bảng thống kê và lời chào học tập (tối đa 30 ký tự).
          </p>
        </div>

        {/* Tên Đăng Nhập (Read-only / Disabled) */}
        <div>
          <label
            htmlFor="account-username"
            className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]"
          >
            Tên đăng nhập
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              strokeWidth={2.5}
            />
            <input
              id="account-username"
              type="text"
              value={username}
              disabled
              readOnly
              className="h-11 w-full cursor-not-allowed rounded-xl border-2 border-[#E2E8F0] bg-[#F7F7F7] pl-10 pr-3.5 text-base font-bold text-[#555555] opacity-60 focus:outline-none sm:text-sm"
            />
          </div>
          <p className="mt-1 text-[11px] font-semibold text-[#94A3B8]">
            Tên đăng nhập là định danh cố định và không thể thay đổi.
          </p>
        </div>

        {/* Đổi Mật Khẩu (Tuỳ chọn) + Eye Toggle */}
        <div>
          <label
            htmlFor="account-password"
            className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]"
          >
            Mật khẩu mới (tuỳ chọn)
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              strokeWidth={2.5}
            />
            <input
              id="account-password"
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Để trống nếu không muốn đổi mật khẩu"
              autoComplete="new-password"
              className="h-11 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-12 text-base font-bold text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#9CA3AF] focus:border-[#1CB0F6] focus:bg-white focus:outline-none sm:text-sm"
            />
            <button
              type="button"
              data-sound="none"
              onClick={() => {
                const next = !showPassword;
                setShowPassword(next);
                playSwitchSnapSound(next);
              }}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
              title={showPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg border border-transparent text-[#777777] transition hover:bg-slate-200/60 hover:text-[#3C3C3C] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-[#94A3B8]">
            Tối thiểu 6 ký tự nếu muốn đặt mật khẩu đăng nhập mới.
          </p>

          {newPassword.length > 0 && (
            <div className="mt-3">
              <label
                htmlFor="account-current-password"
                className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]"
              >
                Mật khẩu hiện tại (tuỳ chọn)
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  strokeWidth={2.5}
                />
                <input
                  id="account-current-password"
                  type={showPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Nhập mật khẩu hiện tại nếu hệ thống yêu cầu xác nhận"
                  autoComplete="current-password"
                  className="h-11 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-4 text-base font-bold text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#9CA3AF] focus:border-[#1CB0F6] focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Avatar Picker Card */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <UserAvatar avatarId={avatar} size="xl" title={displayName || 'Avatar hiện tại'} />
            <div className="min-w-0">
              <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                Ảnh đại diện (Avatar)
              </h2>
              <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#777777]">
                {isCustomAvatarUrl(avatar)
                  ? 'Đang sử dụng ảnh tải lên từ thiết bị của bạn.'
                  : 'Chọn một linh vật 3D hoặc tải ảnh cá nhân từ thiết bị.'}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileChange}
              className="hidden"
            />
            <button
              type="button"
              data-sound="magic"
              disabled={uploadingAvatar || saving}
              onClick={() => fileInputRef.current?.click()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-blue px-4 text-xs sm:w-auto sm:text-sm cursor-pointer disabled:opacity-60"
            >
              {uploadingAvatar ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang xử lý ảnh...</span>
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>Tải ảnh từ máy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <span className="mb-2.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]">
            Hoặc chọn Avatar 3D mặc định
          </span>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {USER_AVATARS.map((item) => {
              const isSelected = avatar === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-sound="switch-on"
                  onClick={() => {
                    setAvatar(item.id);
                    if (error) setError('');
                  }}
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={isSelected}
                  className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#58CC02] border-b-4 bg-[#F1FBE8] ring-2 ring-[#89E219]/40 -translate-y-0.5'
                      : 'border-[#E2E8F0] bg-white hover:border-[#84D8FF] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <UserAvatar avatarId={item.id} size="md" />
                  <span className="w-full truncate text-center text-[10px] font-extrabold text-[#555555] sm:text-[11px]">
                    {item.label}
                  </span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#58CC02] text-white shadow-sm"
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-4 py-3 text-xs font-bold text-[#EA2B2B] sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
          <span>{error}</span>
        </div>
      )}

      {/* Action Footer Card */}
      <section className="card-3d rounded-2xl p-4 sm:rounded-3xl sm:p-5">
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <button
            type="button"
            data-sound="none"
            disabled={saving}
            onClick={handleExitClick}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-white px-5 text-xs sm:w-auto sm:text-sm cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>Thoát</span>
          </button>

          <button
            type="button"
            data-sound="none"
            disabled={saving || uploadingAvatar}
            onClick={handleSave}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl btn-3d btn-3d-green px-6 text-xs sm:w-auto sm:text-sm cursor-pointer disabled:cursor-wait disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>Save (Lưu thay đổi)</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Unsaved Changes Warning Modal */}
      {showUnsavedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cảnh báo thay đổi chưa lưu"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => !saving && setShowUnsavedModal(false)}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />
          <div className="card-3d relative z-10 w-full max-w-sm rounded-3xl border-2 border-b-4 p-5 shadow-2xl sm:p-6">
            <div className="flex items-start gap-3.5">
              <span className="icon-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[#FFC800] bg-[#FFF0CC] text-[#CC7700]">
                <AlertTriangle className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-black text-[#3C3C3C]">
                  Bạn có thay đổi chưa lưu
                </h2>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-[#777777]">
                  Tên hiển thị, mật khẩu hoặc ảnh đại diện vừa chỉnh sửa sẽ bị mất nếu bạn rời đi mà chưa lưu.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                data-sound="back"
                disabled={saving}
                onClick={handleDiscardAndExit}
                className="flex h-11 items-center justify-center rounded-2xl btn-3d btn-3d-coral px-3 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                Rời đi
              </button>
              <button
                type="button"
                data-sound="none"
                disabled={saving}
                onClick={handleSave}
                className="flex h-11 items-center justify-center gap-1.5 rounded-2xl btn-3d btn-3d-green px-3 text-xs font-extrabold cursor-pointer disabled:opacity-70"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <span>Lưu và rời đi</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
