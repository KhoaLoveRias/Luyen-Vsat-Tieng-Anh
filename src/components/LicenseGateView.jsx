import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Clock,
  KeyRound,
  Loader2,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  formatDateTimeVi,
  formatLicenseKeyGroups,
  normalizeLicenseKey,
} from '../utils/license';
import VsatLogo from './VsatLogo';
import LicensePricingContact from './LicensePricingContact';

function formatActivatedPlanBadge(license) {
  const rawLabel = typeof license?.planLabel === 'string' ? license.planLabel.trim() : '';
  if (!rawLabel) return 'Gói bản quyền';
  if (rawLabel.toLowerCase() === 'vĩnh viễn' || rawLabel.toLowerCase().startsWith('gói ')) {
    return rawLabel;
  }
  return `Gói ${rawLabel}`;
}

export default function LicenseGateView({
  userProfile = null,
  licenseStatus = null,
  onRedeemKey,
  onLogout,
}) {
  const [rawInput, setRawInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activatedLicense, setActivatedLicense] = useState(null);
  const inputRef = useRef(null);
  const reloadTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (reloadTimerRef.current) {
        window.clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = null;
      }
    };
  }, []);

  const isExpired = Boolean(licenseStatus?.isExpired);
  const cleanCode = normalizeLicenseKey(rawInput);

  const handleInputChange = (event) => {
    setError('');
    setRawInput(formatLicenseKeyGroups(event.target.value));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || activatedLicense) return;

    // Dismiss mobile virtual keyboard immediately before starting transaction
    inputRef.current?.blur();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setError('');

    if (cleanCode.length !== 16) {
      setError('Vui lòng nhập đủ 16 ký tự mã kích hoạt.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onRedeemKey?.(cleanCode);
      if (!result?.ok) {
        setError(result?.error || 'Mã kích hoạt không hợp lệ.');
      } else {
        setRawInput('');
        setActivatedLicense(result.license || { planLabel: 'Bản quyền' });

        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const transitionDelayMs = prefersReducedMotion ? 650 : 1300;

        reloadTimerRef.current = window.setTimeout(() => {
          reloadTimerRef.current = null;
          document.documentElement.style.overflow = '';
          document.body.style.overflow = '';
          window.scrollTo(0, 0);
          window.location.reload();
        }, transitionDelayMs);
      }
    } catch (err) {
      setError(err?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (activatedLicense) {
    const planBadgeLabel = formatActivatedPlanBadge(activatedLicense);

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="w-full max-w-md">
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:px-7 sm:py-9"
          >
            <div className="license-success-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 dark:border-emerald-800/70 dark:bg-emerald-950/50">
              <svg
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="h-9 w-9 text-emerald-600 dark:text-emerald-400"
              >
                <path
                  d="M9.5 18.5L15.2 24.2L26.8 12.2"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="license-check-draw"
                />
              </svg>
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
              <span>{planBadgeLabel}</span>
            </div>

            <h1 className="mt-3 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl">
              Kích hoạt bản quyền thành công
            </h1>

            <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
              Đang chuẩn bị không gian ôn thi...
            </p>

            <div className="mx-auto mt-5 h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="license-progress-fill h-full w-full rounded-full bg-emerald-600 dark:bg-emerald-400" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
          <div className="flex flex-col items-center text-center">
            <VsatLogo variant="header" size="md" ariaLabel="V-SAT Practice" />

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {isExpired ? (
                <>
                  <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" strokeWidth={2.2} />
                  <span>Bản quyền đã hết hạn</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                  <span>Yêu cầu kích hoạt tài khoản</span>
                </>
              )}
            </div>

            <h1 className="mt-3 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl">
              {isExpired ? 'Gia hạn bản quyền V-SAT Practice' : 'Nhập mã License Key'}
            </h1>

            <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              {isExpired && licenseStatus?.expiresAt ? (
                <>
                  Gói <strong className="text-slate-800 dark:text-slate-200">{licenseStatus.planLabel}</strong> của bạn đã hết hạn vào{' '}
                  <span className="tabular-nums font-semibold">{formatDateTimeVi(licenseStatus.expiresAt)}</span>. Nhập mã mới để tiếp tục ôn luyện.
                </>
              ) : (
                <>
                  Tài khoản{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {userProfile?.displayName || userProfile?.username || 'của bạn'}
                  </strong>{' '}
                  cần kích hoạt bằng mã License Key (16 ký tự) để sử dụng đầy đủ kho đề 8 môn và tra cứu điểm chuẩn.
                </>
              )}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="license-key-input"
                className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <span>Mã kích hoạt (16 ký tự)</span>
                <span className="tabular-nums text-[11px] text-slate-500">
                  {cleanCode.length}/16
                </span>
              </label>

              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={2.2}
                />
                <input
                  ref={inputRef}
                  id="license-key-input"
                  type="text"
                  value={rawInput}
                  onChange={handleInputChange}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={19}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-3.5 font-mono text-[16px] font-semibold tracking-wider text-slate-900 uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400"
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Mỗi mã chỉ sử dụng được một lần duy nhất và gắn cố định vào tài khoản hiện tại.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              data-sound="nav"
              disabled={submitting || cleanCode.length !== 16}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang xác thực mã...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
                  <span>Kích hoạt bản quyền</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-1 text-center text-xs font-bold text-slate-700 dark:text-slate-200">
              Bảng giá gói ôn thi V-SAT
            </p>
            <LicensePricingContact compact />
          </div>

          {onLogout && (
            <div className="mt-5 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
              <button
                type="button"
                data-sound="back"
                onClick={onLogout}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Đăng xuất / Đổi tài khoản</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
