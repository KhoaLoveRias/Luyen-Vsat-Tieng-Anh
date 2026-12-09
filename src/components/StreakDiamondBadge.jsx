import { useEffect, useId, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Lock, Trophy, X } from 'lucide-react';
import {
  STREAK_TIERS,
  STREAK_UNLOCK_DAYS,
  getEffectiveStreakStatus,
} from '../utils/streak';

const TIER_BADGE_STYLES = {
  ice: 'border-sky-200 bg-sky-50/90 text-sky-800 hover:border-sky-300 hover:bg-sky-100/80 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200 dark:hover:border-sky-700',
  cobalt:
    'border-blue-200 bg-blue-50/90 text-blue-800 hover:border-blue-300 hover:bg-blue-100/80 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:border-blue-700',
  emerald:
    'border-teal-200 bg-teal-50/90 text-teal-800 hover:border-teal-300 hover:bg-teal-100/80 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:border-teal-700',
  gold: 'border-amber-200 bg-amber-50/90 text-amber-800 hover:border-amber-300 hover:bg-amber-100/80 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:border-amber-700',
  prismatic:
    'border-blue-300 bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50/70 text-slate-900 hover:border-blue-400 dark:border-blue-700/80 dark:from-slate-800 dark:via-blue-950/70 dark:to-slate-900 dark:text-slate-100',
};

const TIER_PILL_ACCENTS = {
  ice: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  cobalt:
    'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  emerald:
    'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
  gold: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  prismatic:
    'border-blue-200 bg-slate-50 text-blue-700 dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300',
};

export function DiamondVectorIcon({ variant = 'locked', size = 24, className = '' }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  if (variant === 'locked') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <polygon
          points="12,8 28,8 35,16 20,34 5,16"
          className="fill-slate-100/80 stroke-slate-300 dark:fill-slate-800/80 dark:stroke-slate-600"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <polyline
          points="5,16 35,16"
          className="stroke-slate-300 dark:stroke-slate-600"
          strokeWidth="1.25"
        />
        <polyline
          points="12,8 15,16 20,34 25,16 28,8"
          className="stroke-slate-300/90 dark:stroke-slate-600/90"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line
          x1="15"
          y1="16"
          x2="20"
          y2="8"
          className="stroke-slate-300/70 dark:stroke-slate-600/70"
          strokeWidth="1.1"
        />
        <line
          x1="25"
          y1="16"
          x2="20"
          y2="8"
          className="stroke-slate-300/70 dark:stroke-slate-600/70"
          strokeWidth="1.1"
        />
      </svg>
    );
  }

  if (variant === 'ice') {
    // Tier 1 (3-6 days): Ice Crystal — crisp hexagonal minimalist facets
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <defs>
          <linearGradient id={`ice-top-${uid}`} x1="8" y1="6" x2="32" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
          <linearGradient id={`ice-bot-${uid}`} x1="6" y1="16" x2="34" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        {/* Hexagonal outer silhouette */}
        <polygon points="20,5 33,13 33,24 20,35 7,24 7,13" fill={`url(#ice-bot-${uid})`} />
        {/* Upper crown facets */}
        <polygon points="20,5 33,13 20,17 7,13" fill={`url(#ice-top-${uid})`} />
        <polygon points="20,5 26,13 20,17 14,13" fill="#F0F9FF" fillOpacity="0.85" />
        {/* Side & lower crystal facets */}
        <polygon points="7,13 14,16 20,35 7,24" fill="#0EA5E9" fillOpacity="0.55" />
        <polygon points="33,13 26,16 20,35 33,24" fill="#0369A1" fillOpacity="0.45" />
        <polygon points="14,16 20,17 26,16 20,35" fill="#7DD3FC" fillOpacity="0.5" />
        <polygon
          points="20,5 33,13 33,24 20,35 7,24 7,13"
          stroke="#0284C7"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'cobalt') {
    // Tier 2 (7-13 days): Cobalt Cut — sharp brilliant-cut brand Cobalt facets
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <defs>
          <linearGradient id={`cob-main-${uid}`} x1="5" y1="7" x2="35" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>
        </defs>
        <polygon points="11,8 29,8 36,16 20,35 4,16" fill={`url(#cob-main-${uid})`} />
        {/* Crown table & bezel facets */}
        <polygon points="14,8 26,8 24,15 16,15" fill="#DBEAFE" />
        <polygon points="11,8 14,8 16,15 9,15" fill="#93C5FD" />
        <polygon points="26,8 29,8 31,15 24,15" fill="#60A5FA" />
        <polygon points="4,16 11,8 9,15" fill="#BFDBFE" fillOpacity="0.85" />
        <polygon points="36,16 29,8 31,15" fill="#3B82F6" />
        {/* Pavilion sharp cuts */}
        <polygon points="4,16 13,16 20,35" fill="#1D4ED8" />
        <polygon points="13,16 20,16 20,35" fill="#3B82F6" />
        <polygon points="20,16 27,16 20,35" fill="#2563EB" />
        <polygon points="27,16 36,16 20,35" fill="#1E3A8A" />
        {/* Fine bright girdle line */}
        <line x1="5" y1="16" x2="35" y2="16" stroke="#DBEAFE" strokeWidth="1" strokeOpacity="0.9" />
        <polygon
          points="11,8 29,8 36,16 20,35 4,16"
          stroke="#1D4ED8"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'emerald') {
    // Tier 3 (14-29 days): Emerald Facet — deep teal-emerald stepped cut + subtle static aura
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <defs>
          <radialGradient id={`em-aura-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="40%" stopColor="#5EEAD4" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`em-body-${uid}`} x1="6" y1="6" x2="34" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5EEAD4" />
            <stop offset="50%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#115E59" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19" fill={`url(#em-aura-${uid})`} />
        {/* Stepped octagonal emerald silhouette */}
        <polygon points="12,7 28,7 35,14 35,23 20,35 5,23 5,14" fill={`url(#em-body-${uid})`} />
        {/* Inner stepped emerald table */}
        <polygon points="14,10 26,10 30,14 30,21 20,29 10,21 10,14" fill="#14B8A6" fillOpacity="0.65" />
        <polygon points="15,11 25,11 27,15 20,22 13,15" fill="#99F6E4" fillOpacity="0.88" />
        <polygon points="16,12 24,12 25,15 20,19 15,15" fill="#F0FDFA" fillOpacity="0.85" />
        {/* Deep lower facets */}
        <polygon points="5,23 10,21 20,35" fill="#0F766E" />
        <polygon points="35,23 30,21 20,35" fill="#134E4A" />
        <polygon points="10,21 20,29 20,35" fill="#0D9488" />
        <polygon points="30,21 20,29 20,35" fill="#0F766E" />
        <polygon
          points="12,7 28,7 35,14 35,23 20,35 5,23 5,14"
          stroke="#0F766E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === 'gold') {
    // Tier 4 (30-59 days): Amber Gold — royal crown facets + delicate static 4-point glints
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <defs>
          <radialGradient id={`gold-aura-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="45%" stopColor="#FDE68A" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`gold-body-${uid}`} x1="5" y1="7" x2="35" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19" fill={`url(#gold-aura-${uid})`} />
        <polygon points="11,9 20,6 29,9 36,16 20,35 4,16" fill={`url(#gold-body-${uid})`} />
        {/* Crown facets */}
        <polygon points="14,10 20,7.5 26,10 24,16 16,16" fill="#FEF3C7" />
        <polygon points="11,9 14,10 16,16 9,16" fill="#FCD34D" />
        <polygon points="29,9 26,10 24,16 31,16" fill="#F59E0B" />
        <polygon points="4,16 11,9 9,16" fill="#FDE68A" />
        <polygon points="36,16 29,9 31,16" fill="#D97706" />
        {/* Pavilion facets */}
        <polygon points="4,16 13,16 20,35" fill="#B45309" />
        <polygon points="13,16 20,16 20,35" fill="#F59E0B" />
        <polygon points="20,16 27,16 20,35" fill="#D97706" />
        <polygon points="27,16 36,16 20,35" fill="#92400E" />
        <line x1="5" y1="16" x2="35" y2="16" stroke="#FFFBEB" strokeWidth="1" strokeOpacity="0.9" />
        <polygon
          points="11,9 20,6 29,9 36,16 20,35 4,16"
          stroke="#B45309"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Minimalist static 4-point star glints */}
        <path d="M33 5 L33.7 7.3 L36 8 L33.7 8.7 L33 11 L32.3 8.7 L30 8 L32.3 7.3 Z" fill="#F59E0B" />
        <path d="M7 27 L7.5 28.5 L9 29 L7.5 29.5 L7 31 L6.5 29.5 L5 29 L6.5 28.5 Z" fill="#D97706" />
      </svg>
    );
  }

  // Tier 5 (60+ days): Prismatic Sovereign — platinum, Cobalt Blue & pale gold polyhedral facets
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <radialGradient id={`pris-aura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="45%" stopColor="#93C5FD" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`pris-base-${uid}`} x1="4" y1="6" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill={`url(#pris-aura-${uid})`} />
      {/* Outer sovereign crown-cut silhouette */}
      <polygon points="10,8 20,5 30,8 36,16 20,36 4,16" fill={`url(#pris-base-${uid})`} />
      {/* Platinum & pale-gold crown facets */}
      <polygon points="14,9 20,6.5 26,9 24,15 16,15" fill="#FFFFFF" fillOpacity="0.95" />
      <polygon points="16,10 20,7.8 24,10 22,14 18,14" fill="#FEF3C7" fillOpacity="0.85" />
      <polygon points="10,8 14,9 16,15 9,16" fill="#E0F2FE" />
      <polygon points="30,8 26,9 24,15 31,16" fill="#60A5FA" />
      <polygon points="4,16 10,8 9,16" fill="#F8FAFC" />
      <polygon points="36,16 30,8 31,16" fill="#2563EB" />
      {/* Multi-angle lower pavilion facets */}
      <polygon points="4,16 12,16 20,36" fill="#3B82F6" />
      <polygon points="12,16 20,16 20,36" fill="#DBEAFE" fillOpacity="0.9" />
      <polygon points="20,16 28,16 20,36" fill="#2563EB" />
      <polygon points="28,16 36,16 20,36" fill="#1E3A8A" />
      {/* Inner core kite facet */}
      <polygon points="16,15 20,13 24,15 20,25" fill="#FDE68A" fillOpacity="0.55" />
      <line x1="5" y1="16" x2="35" y2="16" stroke="#FFFFFF" strokeWidth="1.05" strokeOpacity="0.95" />
      <polygon
        points="10,8 20,5 30,8 36,16 20,36 4,16"
        stroke="#1D4ED8"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Crisp 4-point platinum/gold glints */}
      <path d="M33.5 4.5 L34.2 6.8 L36.5 7.5 L34.2 8.2 L33.5 10.5 L32.8 8.2 L30.5 7.5 L32.8 6.8 Z" fill="#2563EB" />
      <path d="M6.5 27.5 L7 29 L8.5 29.5 L7 30 L6.5 31.5 L6 30 L4.5 29.5 L6 29 Z" fill="#D97706" />
    </svg>
  );
}

export default function StreakDiamondBadge({ streakData = null, now = new Date() }) {
  const [modalOpen, setModalOpen] = useState(false);

  const status = useMemo(
    () => getEffectiveStreakStatus(streakData, now),
    [streakData, now]
  );

  useEffect(() => {
    if (!modalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalOpen]);

  const activeVariant = status.isUnlocked ? status.tier.id : 'locked';
  const badgeBtnStyle = status.isUnlocked
    ? TIER_BADGE_STYLES[activeVariant] || TIER_BADGE_STYLES.ice
    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-600';

  const buttonTitle = status.isUnlocked
    ? `${status.tier.name} · ${status.effectiveStreak} ngày liên tiếp`
    : `Còn ${status.daysToUnlock} ngày nữa để mở khóa Kim cương Streak (mốc ${STREAK_UNLOCK_DAYS} ngày)`;

  return (
    <>
      <button
        type="button"
        data-sound="tick"
        onClick={() => setModalOpen(true)}
        title={buttonTitle}
        aria-label={buttonTitle}
        className={`relative inline-flex h-9 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer sm:h-10 ${
          activeVariant === 'prismatic' ? 'streak-prismatic-sheen' : ''
        } ${
          status.isUnlocked
            ? 'gap-1.5 px-2 sm:px-2.5'
            : status.effectiveStreak > 0
              ? 'gap-1 px-2 sm:px-2.5'
              : 'w-9 sm:w-10'
        } ${badgeBtnStyle}`}
      >
        <DiamondVectorIcon variant={activeVariant} size={20} className="sm:h-[22px] sm:w-[22px]" />

        {status.isUnlocked ? (
          <span className="text-xs font-bold tabular-nums leading-none sm:text-sm">
            {status.effectiveStreak}
          </span>
        ) : status.effectiveStreak > 0 ? (
          <span className="text-[11px] font-bold tabular-nums leading-none text-slate-500 dark:text-slate-400">
            {status.effectiveStreak}/{STREAK_UNLOCK_DAYS}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600"
          />
        )}

        {status.isUnlocked && status.isActiveToday && (
          <span
            aria-hidden="true"
            title="Đã giữ chuỗi hôm nay"
            className="h-1.5 w-1.5 rounded-full bg-emerald-500"
          />
        )}
      </button>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <div className="animate-modal-pop-in w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-5">
              <div>
                <h2
                  id="streak-modal-title"
                  className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base"
                >
                  Kim cương Streak học tập
                </h2>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Tính theo ngày lịch Việt Nam (UTC+7)
                </p>
              </div>
              <button
                type="button"
                data-sound="back"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            <div className="max-h-[82vh] overflow-y-auto p-4 space-y-4 sm:p-5">
              {/* Hero Summary */}
              <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <div
                  className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900 ${
                    activeVariant === 'prismatic' ? 'streak-prismatic-sheen' : ''
                  }`}
                >
                  <DiamondVectorIcon variant={activeVariant} size={58} />
                </div>

                <div className="min-w-0 flex-1">
                  {status.isUnlocked ? (
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        TIER_PILL_ACCENTS[status.tier.id] || TIER_PILL_ACCENTS.ice
                      }`}
                    >
                      Cấp {status.tier.level} · {status.tier.name}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      <Lock className="h-3 w-3" strokeWidth={2.2} />
                      <span>Chưa mở khóa (mốc {STREAK_UNLOCK_DAYS} ngày)</span>
                    </span>
                  )}

                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-2xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                      {status.effectiveStreak}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 sm:text-sm">
                      ngày liên tiếp
                    </span>
                  </div>

                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" strokeWidth={2.2} />
                    <span>
                      Kỷ lục cao nhất:{' '}
                      <strong className="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                        {status.bestStreak} ngày
                      </strong>
                    </span>
                  </p>
                </div>
              </div>

              {/* Today Status */}
              <div
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                  status.isActiveToday
                    ? 'border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-blue-200 bg-blue-50/70 text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300'
                }`}
              >
                {status.isActiveToday ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
                ) : (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                )}
                <div>
                  <p className="font-semibold">
                    {status.isActiveToday
                      ? 'Đã giữ chuỗi hôm nay'
                      : 'Hoàn thành 1 bài Tự luyện hoặc Thi thử để giữ chuỗi'}
                  </p>
                  {!status.isUnlocked && (
                    <p className="mt-0.5 text-[11px] opacity-90">
                      Còn <strong className="tabular-nums">{status.daysToUnlock}</strong> ngày nữa để mở khóa Kim cương Streak (mốc {STREAK_UNLOCK_DAYS} ngày).
                    </p>
                  )}
                </div>
              </div>

              {/* Progress to Next Tier */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {status.nextTier
                      ? `Tiến độ tới ${status.nextTier.name}`
                      : 'Đã mở khóa cấp bậc Kim cương tối đa'}
                  </span>
                  <span className="font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    {status.nextTier
                      ? `${status.effectiveStreak} / ${status.nextTier.minDays} ngày`
                      : `${status.effectiveStreak} ngày`}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
                    style={{ width: `${status.progressToNextPct}%` }}
                  />
                </div>
              </div>

              {/* 5 Evolution Tiers */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  5 mốc tiến hóa Kim cương
                </h3>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {STREAK_TIERS.map((tierItem) => {
                    const isTierUnlocked = status.effectiveStreak >= tierItem.minDays;
                    const isCurrentTier = status.tier?.id === tierItem.id;
                    return (
                      <div
                        key={tierItem.id}
                        className={`relative flex flex-col items-center rounded-xl border p-2 text-center transition-colors ${
                          isCurrentTier
                            ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/50'
                            : isTierUnlocked
                              ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/70'
                              : 'border-slate-200/80 bg-slate-50/70 opacity-55 dark:border-slate-800 dark:bg-slate-900/50'
                        }`}
                      >
                        <div className="relative flex h-9 w-9 items-center justify-center">
                          <DiamondVectorIcon variant={tierItem.id} size={30} />
                          {!isTierUnlocked && (
                            <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                              <Lock className="h-2.5 w-2.5" strokeWidth={2.4} />
                            </span>
                          )}
                        </div>
                        <span className="mt-1 text-[10px] font-bold tabular-nums text-slate-800 dark:text-slate-200 sm:text-[11px]">
                          {tierItem.minDays}n
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-[9px] font-medium text-slate-500 dark:text-slate-400 sm:text-[10px]">
                          {tierItem.shortLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                Mỗi ngày hoàn thành ít nhất 1 bài Tự luyện (mọi môn) hoặc 1 phiên Thi thử V-SAT hợp lệ sẽ cộng 1 ngày streak. Phiên thi thử bị hủy do vi phạm quy chế không được tính.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
