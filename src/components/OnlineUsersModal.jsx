import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Users, X } from 'lucide-react';
import { filterOnlineUsers } from '../utils/adminAnalytics';

export default function OnlineUsersModal({
  isOpen,
  onClose,
  onlineUsers = [],
  onRefresh,
  isRefreshing = false,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const showSearch = onlineUsers.length >= 8;

  useEffect(() => {
    if (!isOpen || !showSearch) {
      setSearchQuery('');
    }
  }, [isOpen, showSearch]);

  useEffect(() => {
    if (!isOpen) return undefined;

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

  const filteredUsers = useMemo(
    () => (showSearch ? filterOnlineUsers(onlineUsers, searchQuery) : onlineUsers),
    [onlineUsers, searchQuery, showSearch]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={() => onClose?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="online-users-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header 1 hàng gọn */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
            <h2
              id="online-users-modal-title"
              className="truncate text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base"
            >
              Đang hoạt động
            </h2>
            <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              {onlineUsers.length.toLocaleString('vi-VN')}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {typeof onRefresh === 'function' && (
              <button
                type="button"
                data-sound="tick"
                onClick={() => onRefresh()}
                disabled={isRefreshing}
                title="Làm mới danh sách"
                aria-label="Làm mới danh sách đang hoạt động"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700/80 dark:hover:text-slate-100 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#2563EB]' : ''}`}
                  strokeWidth={2.2}
                />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
            <button
              type="button"
              data-sound="back"
              onClick={() => onClose?.()}
              aria-label="Đóng"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700/80 dark:hover:text-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Ô tìm kiếm nhanh (chỉ hiện khi có >= 8 user online) */}
        {showSearch && (
          <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/60 sm:px-5">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400 dark:text-slate-500"
                strokeWidth={2.2}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm theo tên, username hoặc email..."
                aria-label="Tìm tài khoản đang hoạt động"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-base font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Danh sách user */}
        <div className="max-h-[60vh] overflow-y-auto">
          {onlineUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
                <Users className="h-5 w-5" strokeWidth={2} />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Hiện chưa có tài khoản nào đang hoạt động
              </p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Không tìm thấy tài khoản phù hợp.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredUsers.map((user, idx) => (
                <li
                  key={user.id || `${user.username || user.displayName}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 sm:px-5"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {user.displayName}
                        </span>
                        {user.isAdmin && (
                          <span className="inline-flex shrink-0 items-center rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300">
                            Admin
                          </span>
                        )}
                      </div>
                      {user.secondaryLabel && (
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {user.secondaryLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        user.isPaidPlan
                          ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {user.planLabel}
                    </span>
                    <span className="text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                      {user.lastActiveLabel}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
