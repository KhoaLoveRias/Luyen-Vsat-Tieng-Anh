import { useEffect, useRef, useState } from 'react';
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
import VsatLogo from './VsatLogo';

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
  const [formShaking, setFormShaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);
  const shakeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const triggerError = (msg) => {
    setError(msg);
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    setFormShaking(false);
    window.requestAnimationFrame(() => {
      setFormShaking(true);
      shakeTimerRef.current = window.setTimeout(() => {
        setFormShaking(false);
        shakeTimerRef.current = null;
      }, 320);
    });
  };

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
      triggerError(err?.message || 'Không thể xử lý ảnh đại diện. Vui lòng thử lại.');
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
      triggerError('Bạn cần dán mã cấu hình Firebase vào file src/firebase.js trước khi đăng nhập.');
      return;
    }

    const usernameErr = validateUsername(username);
    if (usernameErr) {
      playLockThudSound();
      triggerError(usernameErr);
      return;
    }

    if (!password || password.length < 6) {
      playLockThudSound();
      triggerError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    const mappedEmail = usernameToEmail(cleanUsername);

    if (tab === 'register') {
      const cleanDisplayName = displayName.trim();
      if (cleanDisplayName.length < 2 || cleanDisplayName.length > 30) {
        playLockThudSound();
        triggerError('Tên hiển thị cần từ 2 đến 30 ký tự.');
        return;
      }

      setSubmitting(true);
      try {
        onPendingProfile?.({
          displayName: cleanDisplayName,
          username: cleanUsername,
          avatar: avatarId,
        });
        const cred = await createUserWithEmailAndPassword(auth, mappedEmail, password);
        playSuccessChimeSound();
        await updateProfile(cred.user, { displayName: cleanDisplayName }).catch(() => {});
      } catch (err) {
        onPendingProfile?.(null);
        playLockThudSound();
        triggerError(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      onPendingProfile?.({
        username: cleanUsername,
      });
      await signInWithEmailAndPassword(auth, mappedEmail, password);
      playSuccessChimeSound();
    } catch (err) {
      onPendingProfile?.(null);
      playLockThudSound();
      triggerError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-3.5 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:py-10">
      {/* Subtle Dot Grid Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.36) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Soft Diffused Sky Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/12 blur-3xl dark:bg-sky-500/10 md:h-[540px] md:w-[720px]"
      />

      <div className="relative z-10 w-full max-w-md animate-auth-card">
        <div className="relative overflow-hidden rounded-3xl border-2 border-b-4 border-slate-200/90 border-b-slate-300 bg-[#FFFFFF] p-5 shadow-sm dark:border-slate-800 dark:border-b-slate-950 dark:bg-slate-900 sm:p-7">
          {/* Brand Header */}
          <div className="text-center">
            <h1 className="sr-only">
              Nền tảng ôn luyện kỳ thi đánh giá đầu vào đại học V-SAT
            </h1>
            <div className="flex justify-center">
              <div className="animate-logo-bob">
                <VsatLogo variant="header" size="lg" ariaLabel="V-SAT Practice" />
              </div>
            </div>
            <p className="mt-2.5 text-xs font-bold leading-relaxed text-slate-500 dark:text-slate-400">
              Nền tảng ôn luyện kỳ thi đánh giá đầu vào đại học{' '}
              <span className="whitespace-nowrap">V-SAT</span>
            </p>
          </div>

              {/* Firebase Placeholder Notice */}
              {!isFirebaseConfigured && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border-2 border-sky-200 bg-sky-50 p-3 text-xs font-bold text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400"
                    strokeWidth={2.5}
                  />
                  <p className="leading-relaxed">
                    Chưa cấu hình Firebase. Hãy dán{' '}
                    <code className="rounded bg-slate-200/70 px-1 font-mono text-[11px] dark:bg-slate-800">
                      firebaseConfig
                    </code>{' '}
                    vào{' '}
                    <code className="rounded bg-slate-200/70 px-1 font-mono text-[11px] dark:bg-slate-800">
                      src/firebase.js
                    </code>{' '}
                    để bật đăng nhập &amp; đồng bộ đám mây.
                  </p>
                </div>
              )}

              {/* Unified Sky-Blue 2-Tab Switcher */}
              <div
                role="tablist"
                aria-label="Chế độ tài khoản"
                className="relative mt-5 grid grid-cols-2 gap-2 rounded-2xl border-2 border-slate-200/90 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950/70"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-xl border-2 border-b-4 border-sky-600 border-b-sky-700 bg-sky-500 shadow-xs transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-sky-500 dark:border-b-sky-700 ${
                    tab === 'register' ? 'translate-x-full' : 'translate-x-0'
                  }`}
                />
                <button
                  type="button"
                  role="tab"
                  data-sound="tick"
                  aria-selected={tab === 'login'}
                  onClick={() => switchTab('login')}
                  className={`relative z-10 flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-black transition-colors duration-150 cursor-pointer sm:text-sm ${
                    tab === 'login'
                      ? 'text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <LogIn className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>Đăng nhập</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  data-sound="tick"
                  aria-selected={tab === 'register'}
                  onClick={() => switchTab('register')}
                  className={`relative z-10 flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-black transition-colors duration-150 cursor-pointer sm:text-sm ${
                    tab === 'register'
                      ? 'text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <UserPlus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>Tạo tài khoản</span>
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className={`mt-5 space-y-3.5 ${formShaking ? 'animate-locked-shake' : ''}`}>
                {tab === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-display-name"
                      className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300"
                    >
                      Tên hiển thị
                    </label>
                    <div className="relative">
                      <Sparkles
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-500 dark:text-sky-400"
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
                        className="h-11 w-full rounded-xl border-2 border-slate-200/90 bg-slate-50 pl-10 pr-3.5 text-base font-bold text-slate-900 placeholder:text-xs placeholder:font-semibold placeholder:text-slate-400 transition-[transform,border-color,background-color,box-shadow] duration-150 focus:-translate-y-0.5 focus:border-sky-500 focus:bg-[#FFFFFF] focus:shadow-sm focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-900 sm:text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-username"
                    className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300"
                  >
                    Tên đăng nhập (Username)
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-500 dark:text-sky-400"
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
                      className="h-11 w-full rounded-xl border-2 border-slate-200/90 bg-slate-50 pl-10 pr-3.5 text-base font-bold text-slate-900 placeholder:text-xs placeholder:font-semibold placeholder:text-slate-400 transition-colors focus:border-sky-500 focus:bg-[#FFFFFF] focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-900 sm:text-sm"
                    />
                  </div>
                  {tab === 'register' && (
                    <p className="mt-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                      Viết liền không dấu, từ 3–30 ký tự (chữ, số, . _ -).
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-500 dark:text-sky-400"
                      strokeWidth={2.5}
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={tab === 'register' ? 'Ít nhất 6 ký tự' : 'Nhập mật khẩu'}
                      autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                      className="h-11 w-full rounded-xl border-2 border-slate-200/90 bg-slate-50 pl-10 pr-11 text-base font-bold text-slate-900 placeholder:text-xs placeholder:font-semibold placeholder:text-slate-400 transition-[transform,border-color,background-color,box-shadow] duration-150 focus:-translate-y-0.5 focus:border-sky-500 focus:bg-[#FFFFFF] focus:shadow-sm focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-900 sm:text-sm"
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
                      className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {tab === 'register' && (
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600 dark:text-slate-300">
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
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border-2 border-b-4 border-sky-200 border-b-sky-300 bg-sky-50 px-2.5 text-[11px] font-extrabold text-sky-600 transition-all hover:bg-sky-100 active:translate-y-[1px] active:border-b-2 disabled:opacity-50 dark:border-sky-800 dark:border-b-sky-950 dark:bg-sky-950/60 dark:text-sky-400 dark:hover:bg-sky-900/60 cursor-pointer"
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
                      <div className="mb-2.5 flex items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-50 p-2.5 ring-2 ring-sky-400/30 dark:border-sky-400 dark:border-b-sky-600 dark:bg-sky-950/50">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative shrink-0">
                            <UserAvatar avatarId={avatarId} size="md" title="Ảnh đại diện của bạn" />
                            <span
                              aria-hidden="true"
                              className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFFFFF] bg-sky-500 text-white shadow-xs dark:border-slate-900"
                            >
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-black text-slate-900 dark:text-slate-100">
                              Ảnh đại diện tùy chỉnh
                            </p>
                            <p className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                              Đã nén &amp; sẵn sàng sử dụng
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-sound="magic"
                          disabled={uploadingAvatar || submitting}
                          onClick={() => fileInputRef.current?.click()}
                          className="shrink-0 rounded-xl border-2 border-b-4 border-sky-200 border-b-sky-300 bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-extrabold text-sky-600 transition-all hover:bg-sky-50 active:translate-y-[1px] active:border-b-2 dark:border-sky-800 dark:border-b-sky-950 dark:bg-slate-900 dark:text-sky-400 cursor-pointer"
                        >
                          Đổi ảnh
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5">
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
                                ? 'border-sky-500 border-b-4 bg-sky-50 ring-2 ring-sky-400/35 dark:border-sky-400 dark:border-b-sky-600 dark:bg-sky-950/60'
                                : 'border-slate-200/90 border-b-4 bg-slate-50/80 hover:border-sky-300 hover:bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-sky-700 dark:hover:bg-slate-900'
                            }`}
                          >
                            <UserAvatar avatarId={item.id} size="md" />
                            <span className="w-full truncate text-center text-[10px] font-extrabold text-slate-600 dark:text-slate-300">
                              {item.label}
                            </span>
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFFFFF] bg-sky-500 text-white shadow-xs dark:border-slate-900"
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
                    className="flex items-start gap-2 rounded-2xl border-2 border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-600 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  data-sound="nav"
                  disabled={submitting}
                  className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-sky-600 border-b-sky-700 bg-sky-500 text-sm font-black text-white shadow-xs transition-all hover:bg-sky-400 active:translate-y-[2px] active:border-b-2 disabled:cursor-wait disabled:opacity-70 dark:border-sky-500 dark:border-b-sky-700 dark:hover:bg-sky-400 cursor-pointer"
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
  );
}
