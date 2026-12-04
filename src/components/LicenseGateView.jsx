import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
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

export default function LicenseGateView({
  userProfile = null,
  licenseStatus = null,
  onRedeemKey,
  onLogout,
}) {
  const [rawInput, setRawInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isExpired = Boolean(licenseStatus?.isExpired);
  const cleanCode = normalizeLicenseKey(rawInput);

  const handleInputChange = (event) => {
    setError('');
    setSuccessMsg('');
    setRawInput(formatLicenseKeyGroups(event.target.value));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setSuccessMsg('');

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
        setSuccessMsg('Kích hoạt bản quyền thành công! Đang vào ứng dụng...');
        setRawInput('');
      }
    } catch (err) {
      setError(err?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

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
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" strokeWidth={2.2} />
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
                  id="license-key-input"
                  type="text"
                  value={rawInput}
                  onChange={handleInputChange}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={19}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-3.5 font-mono text-sm font-semibold tracking-wider text-slate-900 uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400"
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Mỗi mã chỉ sử dụng được một lần duy nhất và gắn cố định vào tài khoản hiện tại.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              data-sound="nav"
              disabled={submitting || cleanCode.length !== 16}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#1E40AF] bg-[#1D4ED8] text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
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
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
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
