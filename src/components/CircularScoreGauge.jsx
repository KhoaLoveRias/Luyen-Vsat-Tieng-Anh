import { useEffect, useState } from 'react';
import { useCountUp } from '../utils/useCountUp';

function formatVietnameseScore(value, hasDecimals) {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  if (!hasDecimals || Number.isInteger(num)) {
    return String(Math.round(num));
  }
  const fixed = num.toFixed(1).replace(/\.0$/, '');
  return fixed.replace('.', ',');
}

export default function CircularScoreGauge({
  score = 0,
  maxScore = 150,
  label = 'Tổng điểm',
  className = '',
}) {
  const safeMax = Math.max(1, Number(maxScore) || 150);
  const safeScore = Math.max(0, Math.min(safeMax, Number(score) || 0));
  const targetPct = Math.round((safeScore / safeMax) * 100);
  const exactRatio = Math.max(0, Math.min(1, safeScore / safeMax));
  const hasDecimals = !Number.isInteger(safeScore);

  const [progressRatio, setProgressRatio] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setProgressRatio(exactRatio);
      return undefined;
    }

    let raf1 = null;
    let raf2 = null;
    setProgressRatio(0);
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setProgressRatio(exactRatio);
      });
    });

    return () => {
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
    };
  }, [exactRatio]);

  const animatedScore = useCountUp(safeScore, {
    duration: 700,
    decimals: hasDecimals ? 1 : 0,
    enabled: true,
  });

  const displayScore = formatVietnameseScore(animatedScore, hasDecimals);
  const radius = 76;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <div
      className={`mx-auto flex flex-col items-center justify-center ${className}`}
      role="img"
      aria-label={`${label}: ${formatVietnameseScore(safeScore, hasDecimals)} trên ${safeMax} điểm (${targetPct}%)`}
    >
      <div className="relative flex h-44 w-44 items-center justify-center sm:h-[180px] sm:w-[180px]">
        <svg
          viewBox="0 0 180 180"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Track */}
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
            className="dark:stroke-slate-700/80"
          />

          {/* Progress Arc starting at 12 o'clock */}
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#2563EB"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 90 90)"
            style={{
              transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>

        {/* Centered Score Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span
            className={`font-bold leading-none tracking-tight tabular-nums text-slate-900 dark:text-slate-100 ${
              displayScore.length >= 5 ? 'text-3xl sm:text-[34px]' : 'text-4xl sm:text-[40px]'
            }`}
          >
            {displayScore}
          </span>
          <span className="mt-1.5 text-sm font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            / {safeMax}
          </span>
        </div>
      </div>

      {/* Bottom Label & Percentage */}
      <div className="mt-2.5 flex items-center justify-center gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 sm:text-sm">
          {label}
        </span>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
          {targetPct}%
        </span>
      </div>
    </div>
  );
}
