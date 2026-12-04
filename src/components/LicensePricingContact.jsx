import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { LICENSE_CONTACT, LICENSE_PRICING_PLANS } from '../constants/licensePlans';

function FacebookIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        d="M15.12 12.78l.45-2.94h-2.82V7.93c0-.8.39-1.59 1.66-1.59h1.28V3.84s-1.16-.2-2.28-.2c-2.33 0-3.85 1.41-3.85 3.97v2.23H6.98v2.94h2.58v7.11c.52.08 1.05.12 1.59.12s1.08-.04 1.6-.12v-7.11h2.37z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function ZaloIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#0068FF" />
      <path
        d="M12.1 5.2C8.05 5.2 4.8 8.02 4.8 11.5c0 1.98 1.05 3.74 2.7 4.9-.12.92-.52 1.84-1.08 2.48-.12.14-.02.36.17.34 1.32-.12 2.6-.6 3.5-1.26.64.16 1.32.24 2.01.24 4.05 0 7.3-2.82 7.3-6.3s-3.25-6.7-7.3-6.7z"
        fill="#FFFFFF"
      />
      <text
        x="12"
        y="13.4"
        textAnchor="middle"
        fill="#0068FF"
        fontSize="5.4"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        Zalo
      </text>
    </svg>
  );
}

function copyTextFallback(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  return copied;
}

export default function LicensePricingContact({ compact = false, className = '' }) {
  const [showZaloInfo, setShowZaloInfo] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyZalo = async () => {
    const phone = LICENSE_CONTACT.zaloPhone;
    let success = false;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(phone);
        success = true;
      } catch {
        success = copyTextFallback(phone);
      }
    } else {
      success = copyTextFallback(phone);
    }

    if (success) {
      setCopied(true);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1500);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {/* 3 Pricing Cards */}
      <div className={`grid grid-cols-3 gap-2 ${compact ? 'pt-2.5' : 'pt-3'}`}>
        {LICENSE_PRICING_PLANS.map((plan) => {
          const isFeatured = Boolean(plan.featured);
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col items-center justify-between rounded-xl text-center transition-colors ${
                compact ? 'px-2 py-2.5' : 'px-2.5 py-3'
              } ${
                isFeatured
                  ? 'border-2 border-blue-600 bg-blue-50/50 shadow-xs dark:border-blue-500 dark:bg-blue-950/35'
                  : 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              {plan.badge && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-blue-600 px-2 py-0.5 text-[9.5px] font-semibold tracking-tight text-white shadow-xs dark:bg-blue-500">
                  {plan.badge}
                </span>
              )}

              <span
                className={`text-xs font-bold ${
                  isFeatured
                    ? 'text-blue-800 dark:text-blue-300'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {plan.label}
              </span>

              <div className="mt-1.5 flex min-h-[18px] items-center justify-center gap-1">
                {plan.originalPrice ? (
                  <>
                    <span className="text-[11px] font-semibold tabular-nums text-slate-400 line-through dark:text-slate-500">
                      {plan.originalPrice}
                    </span>
                    {plan.discountTag && (
                      <span className="rounded bg-emerald-50 px-1 py-0.5 text-[9.5px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                        {plan.discountTag}
                      </span>
                    )}
                  </>
                ) : (
                  <span aria-hidden="true" className="text-[11px] opacity-0">
                    —
                  </span>
                )}
              </div>

              <div
                className={`mt-0.5 font-black tracking-tight tabular-nums ${
                  compact ? 'text-xl' : 'text-2xl'
                } ${
                  isFeatured
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {plan.price}
              </div>
            </div>
          );
        })}
      </div>

      {/* Contact Section */}
      <div className={compact ? 'mt-3.5' : 'mt-4'}>
        <p className="text-center text-xs font-bold text-slate-600 dark:text-slate-300">
          {LICENSE_CONTACT.heading}
        </p>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <a
            href={LICENSE_CONTACT.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-sound="tick"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500/60 dark:hover:text-blue-300"
          >
            <FacebookIcon className="h-4.5 w-4.5 shrink-0" />
            <span>{LICENSE_CONTACT.facebookLabel}</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-60" strokeWidth={2.2} />
          </a>

          <button
            type="button"
            data-sound="tick"
            aria-expanded={showZaloInfo}
            onClick={() => setShowZaloInfo((prev) => !prev)}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold shadow-xs transition-colors cursor-pointer ${
              showZaloInfo
                ? 'border-blue-700 bg-blue-50/70 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500/60 dark:hover:text-blue-300'
            }`}
          >
            <ZaloIcon className="h-4.5 w-4.5 shrink-0" />
            <span>{LICENSE_CONTACT.zaloLabel}</span>
          </button>
        </div>

        {showZaloInfo && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/40 px-3 py-2 dark:border-blue-800/70 dark:bg-blue-950/30">
            <div className="min-w-0 flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Zalo:
              </span>
              <span className="select-text font-mono text-sm font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                {LICENSE_CONTACT.zaloPhone}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                data-sound="tick"
                onClick={handleCopyZalo}
                className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors cursor-pointer ${
                  copied
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 shrink-0" strokeWidth={2.6} />
                    <span>Đã copy</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <a
                href={LICENSE_CONTACT.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-sound="tick"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-blue-200 bg-white px-2 text-[11px] font-bold text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
              >
                <span>Mở</span>
                <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={2.2} />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
