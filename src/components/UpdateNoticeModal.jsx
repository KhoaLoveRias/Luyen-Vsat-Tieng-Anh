import { useEffect, useState } from 'react';
import { CalendarDays, Check, ChevronDown, Sparkles, X } from 'lucide-react';
import defaultChangelog from '../data/changelog.json';
import { playSwitchSnapSound } from '../utils/sound';
import {
  formatReleaseDateVi,
  formatVersionLabel,
  getLatestChangelogVersion,
  useUpdatePreferences,
} from '../utils/updatePreferences';
import { renderUpdateHighlightNodes } from '../utils/updateTextHighlight';

export default function UpdateNoticeModal({
  isOpen,
  onClose,
  changelog = defaultChangelog,
  userId = undefined,
}) {
  const { hideUpdatePopup, setHideUpdatePopup } = useUpdatePreferences(userId);
  const [showOlder, setShowOlder] = useState(false);

  const releases = Array.isArray(changelog?.releases) ? changelog.releases : [];
  const latestRelease = releases[0] || {
    version: changelog?.currentVersion || '1.00',
    date: '',
    highlights: [],
  };
  const olderReleases = releases.slice(1);

  useEffect(() => {
    if (!isOpen) {
      setShowOlder(false);
      return undefined;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const latestVersionLabel = formatVersionLabel(
    latestRelease.version || getLatestChangelogVersion(changelog)
  );
  const latestDateLabel = formatReleaseDateVi(latestRelease.date);
  const latestHighlights = Array.isArray(latestRelease.highlights)
    ? latestRelease.highlights
    : [];

  return (
    <div
      className="animate-drawer-backdrop-in fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={() => onClose?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-notice-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="animate-modal-pop-in relative z-10 flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg"
      >
        {/* Header */}
        <div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-5 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-blue-700 dark:border-sky-500/30 dark:bg-sky-950/60 dark:text-sky-300">
                  <Sparkles className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                  <span>{latestVersionLabel}</span>
                </span>
                {latestDateLabel && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    <CalendarDays className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                    <span>{latestDateLabel}</span>
                  </span>
                )}
              </div>

              <h2
                id="update-notice-modal-title"
                className="mt-2 text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg"
              >
                Bản cập nhật mới
              </h2>
            </div>

            <button
              type="button"
              data-sound="back"
              onClick={() => onClose?.()}
              aria-label="Đóng thông báo cập nhật"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="custom-scrollbar flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          <ul className="space-y-2.5">
            {latestHighlights.map((item, idx) => (
              <li
                key={`latest-${idx}`}
                className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2563EB] dark:bg-sky-400"
                />
                <span className="text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                  {renderUpdateHighlightNodes(item)}
                </span>
              </li>
            ))}
          </ul>

          {olderReleases.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                data-sound="tick"
                onClick={() => setShowOlder((prev) => !prev)}
                aria-expanded={showOlder}
                className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    showOlder ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2.4}
                />
                <span>
                  {showOlder
                    ? 'Thu gọn các phiên bản trước'
                    : `Xem các phiên bản trước (${olderReleases.length})`}
                </span>
              </button>

              {showOlder && (
                <div className="mt-2.5 space-y-3">
                  {olderReleases.map((rel) => {
                    const verLabel = formatVersionLabel(rel.version);
                    const dateLabel = formatReleaseDateVi(rel.date);
                    const items = Array.isArray(rel.highlights) ? rel.highlights : [];
                    return (
                      <div
                        key={verLabel}
                        className="rounded-xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30"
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
                        <ul className="mt-2 space-y-1.5">
                          {items.map((text, idx) => (
                            <li
                              key={`${verLabel}-${idx}`}
                              className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500"
                              />
                              <span>{renderUpdateHighlightNodes(text)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/90 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hideUpdatePopup}
              onChange={(event) => {
                const next = event.target.checked;
                playSwitchSnapSound(!next);
                setHideUpdatePopup(next);
              }}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                hideUpdatePopup
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-800'
              }`}
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span>Không hiện thông báo cập nhật nữa</span>
          </label>

          <button
            type="button"
            data-sound="tick"
            onClick={() => onClose?.()}
            className="btn-3d btn-3d-blue inline-flex h-9 shrink-0 items-center justify-center rounded-xl px-4 text-xs font-bold text-white cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
