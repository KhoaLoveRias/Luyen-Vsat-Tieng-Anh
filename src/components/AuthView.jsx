import { useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  Camera,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { DEFAULT_AVATAR_ID, USER_AVATARS, isCustomAvatarUrl } from '../config/avatars';
import { compressAvatarImage } from '../utils/avatarImage';
import {
  playLockThudSound,
  playSuccessChimeSound,
  playSwitchSnapSound,
} from '../utils/sound';
import {
  auth,
  isFirebaseConfigured,
  usernameToEmail,
  validateUsername,
} from '../firebase';
import UserAvatar from './UserAvatar';

function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Tên đăng nhập hoặc mật khẩu chưa đúng. Bạn kiểm tra lại nhé!';
    case 'auth/email-already-in-use':
      return 'Tên đăng nhập này đã có người sử dụng. Bạn thử chọn tên khác nhé!';
    case 'auth/weak-password':
      return 'Mật khẩu cần có ít nhất 6 ký tự.';
    case 'auth/invalid-email':
      return 'Tên đăng nhập chứa ký tự không hợp lệ.';
    case 'auth/too-many-requests':
      return 'Bạn thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Không có kết nối mạng. Vui lòng kiểm tra Internet rồi thử lại.';
    case 'auth/operation-not-allowed':
      return 'Firebase chưa bật Email/Password Auth trong Authentication > Sign-in method.';
    default:
      return error?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  }
}

export default function AuthView({ onPendingProfile }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarId, setAvatarId] = useState(DEFAULT_AVATAR_ID);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setUploadingAvatar(true);
    try {
      const dataUrl = await compressAvatarImage(file, { maxSize: 200, quality: 0.8 });
      setAvatarId(dataUrl);
    } catch (err) {
      playLockThudSound();
      setError(err?.message || 'Không thể xử lý ảnh đại diện. Vui lòng thử lại.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const switchTab = (nextTab) => {
    if (submitting || nextTab === tab) return;
    setTab(nextTab);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!isFirebaseConfigured) {
      playLockThudSound();
      setError('Bạn cần dán mã cấu hình Firebase vào file src/firebase.js trước khi đăng nhập.');
      return;
    }

    const usernameErr = validateUsername(username);
    if (usernameErr) {
      playLockThudSound();
      setError(usernameErr);
      return;
    }

    if (!password || password.length < 6) {
      playLockThudSound();
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    const mappedEmail = usernameToEmail(cleanUsername);

    if (tab === 'register') {
      const cleanDisplayName = displayName.trim();
      if (cleanDisplayName.length < 2 || cleanDisplayName.length > 30) {
        playLockThudSound();
        setError('Tên hiển thị cần từ 2 đến 30 ký tự.');
        return;
      }

      setSubmitting(true);
      try {
        onPendingProfile?.({
          displayName: cleanDisplayName,
          username: cleanUsername,
          avatar: avatarId,
          password,
        });
        const cred = await createUserWithEmailAndPassword(auth, mappedEmail, password);
        playSuccessChimeSound();
        await updateProfile(cred.user, { displayName: cleanDisplayName }).catch(() => {});
      } catch (err) {
        onPendingProfile?.(null);
        playLockThudSound();
        setError(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      onPendingProfile?.({
        username: cleanUsername,
        password,
      });
      await signInWithEmailAndPassword(auth, mappedEmail, password);
      playSuccessChimeSound();
    } catch (err) {
      onPendingProfile?.(null);
      playLockThudSound();
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-study-canvas flex min-h-screen flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-10">
      <div className="w-full max-w-md animate-view-enter">
        <div className="card-3d relative overflow-hidden rounded-3xl border-2 border-b-4 sm:border-b-8">
          {/* Top Accent Stripe */}
          <div
            aria-hidden="true"
            className="h-2 w-full bg-gradient-to-r from-[#1CB0F6] via-[#10B981] to-[#A55EEA]"
          />

          <div className="p-5 sm:p-7">
            {/* Brand Header */}
            <div className="text-center">
              <h1 className="text-2xl font-black tracking-tight text-[#3C3C3C] sm:text-3xl">
                V-SAT Practice
              </h1>
              <p className="mt-0.5 text-xs font-bold italic text-[#FF4B4B]">
                - JiKhoa With Love -
              </p>
            </div>

            {/* Firebase Placeholder Notice */}
            {!isFirebaseConfigured && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border-2 border-[#FFC800] bg-[#FFF8E1] p-3 text-xs font-bold text-[#9A5B00]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9600]" strokeWidth={2.5} />
                <p className="leading-relaxed">
                  Chưa cấu hình Firebase. Hãy dán <code className="rounded bg-white/80 px-1 font-mono text-[11px]">firebaseConfig</code> vào{' '}
                  <code className="rounded bg-white/80 px-1 font-mono text-[11px]">src/firebase.js</code> để bật đăng nhập &amp; đồng bộ đám mây.
                </p>
              </div>
            )}

            {/* Smooth 2-Tab Switcher */}
            <div
              role="tablist"
              aria-label="Chế độ tài khoản"
              className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                onClick={() => switchTab('login')}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-black transition-all cursor-pointer sm:text-sm ${
                  tab === 'login'
                    ? 'border-2 border-[#1899D6] border-b-4 bg-[#1CB0F6] text-white shadow-sm'
                    : 'text-[#777777] hover:bg-white hover:text-[#3C3C3C]'
                }`}
              >
                <LogIn className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>Đăng nhập</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => switchTab('register')}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-black transition-all cursor-pointer sm:text-sm ${
                  tab === 'register'
                    ? 'border-2 border-[#46A302] border-b-4 bg-[#58CC02] text-white shadow-sm'
                    : 'text-[#777777] hover:bg-white hover:text-[#3C3C3C]'
                }`}
              >
                <UserPlus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>Tạo tài khoản</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {tab === 'register' && (
                <div>
                  <label
                    htmlFor="auth-display-name"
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
                      id="auth-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="VD: Khoa"
                      maxLength={30}
                      autoComplete="name"
                      className="h-11 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-3.5 text-base font-bold text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#9CA3AF] focus:border-[#58CC02] focus:bg-white focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-username"
                  className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]"
                >
                  Tên đăng nhập (Username)
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                    strokeWidth={2.5}
                  />
                  <input
                    id="auth-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: jikhoa2026"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="username"
                    className="h-11 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-3.5 text-base font-bold text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#9CA3AF] focus:border-[#1CB0F6] focus:bg-white focus:outline-none sm:text-sm"
                  />
                </div>
                {tab === 'register' && (
                  <p className="mt-1 text-[11px] font-semibold text-[#94A3B8]">
                    Viết liền không dấu, từ 3–30 ký tự (chữ, số, . _ -).
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#555555]"
                >
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                    strokeWidth={2.5}
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'Ít nhất 6 ký tự' : 'Nhập mật khẩu'}
                    autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                    className="h-11 w-full rounded-xl border-2 border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-11 text-base font-bold text-[#3C3C3C] placeholder:text-xs placeholder:font-semibold placeholder:text-[#9CA3AF] focus:border-[#1CB0F6] focus:bg-white focus:outline-none sm:text-sm"
                  />
                  <button
                    type="button"
                    data-sound="none"
                    onClick={() => {
                      const next = !showPassword;
                      setShowPassword(next);
                      playSwitchSnapSound(next);
                    }}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-slate-200/60 hover:text-[#3C3C3C] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {tab === 'register' && (
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[#555555]">
                      Chọn Avatar 3D của bạn
                    </span>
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
                      disabled={uploadingAvatar || submitting}
                      onClick={() => fileInputRef.current?.click()}
                      title="Tải ảnh từ thiết bị"
                      aria-label="Tải ảnh từ thiết bị"
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border-2 border-[#84D8FF] border-b-4 bg-[#EAF7FF] px-2.5 text-[11px] font-extrabold text-[#1899D6] transition-all hover:bg-[#DDF4FF] active:translate-y-[1px] active:border-b-2 disabled:opacity-50 cursor-pointer"
                    >
                      {uploadingAvatar ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" strokeWidth={2.5} />
                      )}
                      <span>Tải ảnh</span>
                    </button>
                  </div>

                  {isCustomAvatarUrl(avatarId) && (
                    <div className="mb-2.5 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#58CC02] border-b-4 bg-[#F1FBE8] p-2.5 ring-2 ring-[#89E219]/30">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative shrink-0">
                          <UserAvatar avatarId={avatarId} size="md" title="Ảnh đại diện của bạn" />
                          <span
                            aria-hidden="true"
                            className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#58CC02] text-white shadow-sm"
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-black text-[#3C3C3C]">
                            Ảnh đại diện tùy chỉnh
                          </p>
                          <p className="text-[11px] font-semibold text-[#46A302]">
                            Đã nén &amp; sẵn sàng sử dụng
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-sound="magic"
                        disabled={uploadingAvatar || submitting}
                        onClick={() => fileInputRef.current?.click()}
                        className="shrink-0 rounded-xl border-2 border-[#89E219] border-b-4 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#46A302] transition-all hover:bg-[#F5FCEE] active:translate-y-[1px] active:border-b-2 cursor-pointer"
                      >
                        Đổi ảnh
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-2.5">
                    {USER_AVATARS.map((item) => {
                      const isSelected = avatarId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-sound="switch-on"
                          onClick={() => setAvatarId(item.id)}
                          title={item.label}
                          aria-label={item.label}
                          aria-pressed={isSelected}
                          className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#58CC02] border-b-4 bg-[#F1FBE8] ring-2 ring-[#89E219]/40 -translate-y-0.5'
                              : 'border-[#E2E8F0] bg-white hover:border-[#84D8FF] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <UserAvatar avatarId={item.id} size="md" />
                          <span className="w-full truncate text-center text-[10px] font-extrabold text-[#555555]">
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
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border-2 border-[#FF9E9E] bg-[#FFDFE0] px-3.5 py-2.5 text-xs font-bold text-[#EA2B2B]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                data-sound="none"
                disabled={submitting}
                className={`mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl btn-3d text-sm cursor-pointer disabled:cursor-wait disabled:opacity-70 ${
                  tab === 'register' ? 'btn-3d-green' : 'btn-3d-blue'
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{tab === 'register' ? 'Đang tạo tài khoản...' : 'Đang đăng nhập...'}</span>
                  </>
                ) : tab === 'register' ? (
                  <>
                    <UserPlus className="h-4 w-4" strokeWidth={2.5} />
                    <span>Tạo tài khoản &amp; Bắt đầu</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" strokeWidth={2.5} />
                    <span>Đăng nhập ngay</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
