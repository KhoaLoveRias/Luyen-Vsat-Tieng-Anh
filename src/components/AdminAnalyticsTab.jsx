import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, getDocs, onSnapshot } from 'firebase/firestore';
import {
  Activity,
  AlertCircle,
  Calendar,
  CalendarDays,
  Eye,
  History,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import {
  computeRevenueMetrics,
  computeUserMetrics,
  formatVnd,
  getVietnamDateParts,
  normalizeRevenueTransaction,
} from '../utils/adminAnalytics';
import {
  DAILY_VISITS_COLLECTION,
  getTodayVisitDateKey,
  parseDailyVisitCount,
} from '../utils/visitTracker';
import OnlineUsersModal from './OnlineUsersModal';

function KpiSkeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-3.5 w-28 rounded-md bg-slate-200 dark:bg-slate-800" />
        <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
      <div className="mt-3 h-7 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="mt-2.5 h-3 w-36 rounded bg-slate-100 dark:bg-slate-800" />
    </div>
  );
}

function formatSyncTime(epochMs) {
  if (!epochMs) return '';
  try {
    return new Date(epochMs).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function AdminAnalyticsTab() {
  const [userDocs, setUserDocs] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [todayVisits, setTodayVisits] = useState(0);
  const [usersLoading, setUsersLoading] = useState(isFirebaseConfigured);
  const [revenueLoading, setRevenueLoading] = useState(isFirebaseConfigured);
  const [visitsLoading, setVisitsLoading] = useState(isFirebaseConfigured);
  const [usersError, setUsersError] = useState('');
  const [revenueError, setRevenueError] = useState('');
  const [visitsError, setVisitsError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastSyncedAt, setLastSyncedAt] = useState(0);
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [hasLoadedVisits, setHasLoadedVisits] = useState(false);
  const [visitsListenerNonce, setVisitsListenerNonce] = useState(0);

  const todayParts = useMemo(() => getVietnamDateParts(nowMs), [nowMs]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUsersLoading(false);
      setRevenueLoading(false);
      return undefined;
    }

    setUsersLoading(true);
    setRevenueLoading(true);

    const unsubUsers = onSnapshot(
      collection(firestoreDb, 'users'),
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));
        setUserDocs(docs);
        setUsersError('');
        setUsersLoading(false);
        setNowMs(Date.now());
        setLastSyncedAt(Date.now());
      },
      (err) => {
        console.debug('[AdminAnalytics] users listener error:', err?.message);
        setUsersError(
          err?.code === 'permission-denied'
            ? 'Không có quyền đọc danh sách tài khoản (kiểm tra Firestore Rules cho collection users).'
            : err?.message || 'Không thể tải danh sách tài khoản.'
        );
        setUsersLoading(false);
      }
    );

    const unsubRevenue = onSnapshot(
      collection(firestoreDb, 'revenue_transactions'),
      (snap) => {
        const rows = snap.docs.map((d) => normalizeRevenueTransaction(d.id, d.data() || {}));
        setTransactions(rows);
        setRevenueError('');
        setRevenueLoading(false);
        setNowMs(Date.now());
        setLastSyncedAt(Date.now());
      },
      (err) => {
        console.debug('[AdminAnalytics] revenue listener error:', err?.message);
        setRevenueError(
          err?.code === 'permission-denied'
            ? 'Chưa có quyền đọc collection revenue_transactions. Hãy cập nhật Firestore Rules cho collection này.'
            : err?.message || 'Không thể tải dữ liệu doanh thu.'
        );
        setRevenueLoading(false);
      }
    );

    const clockTimer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);

    return () => {
      unsubUsers();
      unsubRevenue();
      window.clearInterval(clockTimer);
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setVisitsLoading(false);
      return undefined;
    }

    setVisitsLoading(true);
    const visitDocRef = doc(firestoreDb, DAILY_VISITS_COLLECTION, todayParts.dateKey);
    const unsubVisits = onSnapshot(
      visitDocRef,
      (snap) => {
        setTodayVisits(snap.exists() ? parseDailyVisitCount(snap.data()) : 0);
        setHasLoadedVisits(true);
        setVisitsError('');
        setVisitsLoading(false);
        setLastSyncedAt(Date.now());
      },
      (err) => {
        console.debug('[AdminAnalytics] visits listener error:', err?.message);
        setVisitsError(
          err?.code === 'permission-denied'
            ? 'Chưa có quyền đọc collection daily_visits. Hãy cập nhật Firestore Rules cho collection này.'
            : err?.message || 'Không thể tải lượt truy cập hôm nay.'
        );
        setVisitsLoading(false);
      }
    );

    return () => unsubVisits();
  }, [todayParts.dateKey, visitsListenerNonce]);

  const handleRefresh = useCallback(async () => {
    if (!isFirebaseConfigured || isRefreshing) return;
    setIsRefreshing(true);
    try {
      const hadVisitsError = Boolean(visitsError);
      const latestTodayKey = getTodayVisitDateKey(Date.now());
      const [usersResult, revenueResult, visitsResult] = await Promise.allSettled([
        getDocs(collection(firestoreDb, 'users')),
        getDocs(collection(firestoreDb, 'revenue_transactions')),
        getDoc(doc(firestoreDb, DAILY_VISITS_COLLECTION, latestTodayKey)),
      ]);

      if (usersResult.status === 'fulfilled') {
        setUserDocs(usersResult.value.docs.map((d) => ({ id: d.id, ...(d.data() || {}) })));
        setUsersError('');
      } else {
        const err = usersResult.reason;
        setUsersError(
          err?.code === 'permission-denied'
            ? 'Không có quyền đọc danh sách tài khoản (kiểm tra Firestore Rules cho collection users).'
            : err?.message || 'Không thể làm mới danh sách tài khoản.'
        );
      }
      setUsersLoading(false);

      if (revenueResult.status === 'fulfilled') {
        setTransactions(
          revenueResult.value.docs.map((d) => normalizeRevenueTransaction(d.id, d.data() || {}))
        );
        setRevenueError('');
      } else {
        const err = revenueResult.reason;
        setRevenueError(
          err?.code === 'permission-denied'
            ? 'Chưa có quyền đọc collection revenue_transactions. Hãy cập nhật Firestore Rules cho collection này.'
            : err?.message || 'Không thể làm mới dữ liệu doanh thu.'
        );
      }
      setRevenueLoading(false);

      if (visitsResult.status === 'fulfilled') {
        setTodayVisits(
          visitsResult.value.exists() ? parseDailyVisitCount(visitsResult.value.data()) : 0
        );
        setHasLoadedVisits(true);
        setVisitsError('');
        if (hadVisitsError) {
          setVisitsListenerNonce((n) => n + 1);
        }
      } else {
        const err = visitsResult.reason;
        setVisitsError(
          err?.code === 'permission-denied'
            ? 'Chưa có quyền đọc collection daily_visits. Hãy cập nhật Firestore Rules cho collection này.'
            : err?.message || 'Không thể làm mới lượt truy cập hôm nay.'
        );
      }
      setVisitsLoading(false);

      const ts = Date.now();
      setNowMs(ts);
      setLastSyncedAt(ts);
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, visitsError]);

  const userMetrics = useMemo(() => computeUserMetrics(userDocs, nowMs), [userDocs, nowMs]);
  const revenueMetrics = useMemo(
    () => computeRevenueMetrics(transactions, nowMs),
    [transactions, nowMs]
  );

  const syncLabel = formatSyncTime(lastSyncedAt);

  if (!isFirebaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 sm:p-5 sm:text-sm">
        Firebase chưa được cấu hình, không thể tải thông số hệ thống và doanh thu.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Live Status + Manual Refresh Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Đồng bộ thời gian thực</span>
          </span>
          {syncLabel && (
            <span className="tabular-nums text-slate-500 dark:text-slate-400">
              Cập nhật lúc {syncLabel} • Giờ VN (UTC+7)
            </span>
          )}
        </div>

        <button
          type="button"
          data-sound="tick"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/80 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#2563EB]' : ''}`}
            strokeWidth={2.2}
          />
          <span>{isRefreshing ? 'Đang tải...' : 'Làm mới'}</span>
        </button>
      </div>

      {(usersError || revenueError || visitsError) && (
        <div className="space-y-2">
          {usersError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 sm:text-[13px]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{usersError}</span>
            </div>
          )}
          {revenueError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 sm:text-[13px]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{revenueError}</span>
            </div>
          )}
          {visitsError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 sm:text-[13px]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{visitsError}</span>
            </div>
          )}
        </div>
      )}

      {/* Khu vực 1 — Thông số hệ thống */}
      <section aria-labelledby="admin-system-stats-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2
            id="admin-system-stats-heading"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            Thông số hệ thống
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {usersLoading ? (
            <>
              <KpiSkeleton />
              <KpiSkeleton />
            </>
          ) : (
            <>
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                      Tài khoản đã đăng ký
                    </span>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-400">
                      <Users className="h-4.5 w-4.5" strokeWidth={2.2} />
                    </div>
                  </div>
                  <div className="mt-2.5 flex min-h-9 items-center justify-between gap-2">
                    <p className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 sm:text-3xl">
                      {userMetrics.totalUsers.toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Tổng số tài khoản trên hệ thống
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                        Đang online
                      </span>
                      <span className="inline-flex h-2.5 w-2.5 items-center justify-center">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                      </span>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-400">
                      <Activity className="h-4.5 w-4.5" strokeWidth={2.2} />
                    </div>
                  </div>
                  <div className="mt-2.5 flex min-h-9 items-center justify-between gap-2">
                    <p className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 sm:text-3xl">
                      {userMetrics.onlineUsers.toLocaleString('vi-VN')}
                    </p>
                    <button
                      type="button"
                      data-sound="tick"
                      onClick={() => setShowOnlineModal(true)}
                      className="inline-flex shrink-0 items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-100 hover:text-blue-700 dark:bg-blue-500/15 dark:text-blue-400 dark:hover:bg-blue-500/25 cursor-pointer"
                    >
                      Chi tiết
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Hoạt động trong 5 phút gần nhất
                </p>
              </div>
            </>
          )}

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                  Lượt truy cập hôm nay
                </span>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50 text-blue-600 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400">
                  <Eye className="h-4.5 w-4.5" strokeWidth={2.2} />
                </div>
              </div>
              <div className="mt-2.5 flex min-h-9 items-center justify-between gap-2">
                {visitsLoading && !hasLoadedVisits ? (
                  <div className="h-7 w-16 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                ) : visitsError && !hasLoadedVisits ? (
                  <p className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-400 dark:text-slate-500 sm:text-3xl">
                    —
                  </p>
                ) : (
                  <p className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 sm:text-3xl">
                    {todayVisits.toLocaleString('vi-VN')}
                  </p>
                )}
              </div>
            </div>
            {visitsError ? (
              <p
                title={visitsError}
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                <span className="truncate">Không đọc được lượt truy cập</span>
              </p>
            ) : (
              <p className="mt-1.5 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                Hôm nay {todayParts.displayDate} (UTC+7)
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Khu vực 2 — Doanh thu (VNĐ) */}
      <section aria-labelledby="admin-revenue-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <h2
            id="admin-revenue-heading"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            Doanh thu (VNĐ)
          </h2>
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
            Không tính key tester
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {revenueLoading ? (
            <>
              <KpiSkeleton />
              <KpiSkeleton />
              <KpiSkeleton />
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs dark:border-blue-800/80 dark:bg-slate-900 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 sm:text-sm">
                    Tổng doanh thu
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
                    <Wallet className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </div>
                </div>
                <p className="mt-2.5 text-xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {formatVnd(revenueMetrics.totalRevenue)}
                </p>
                <p className="mt-1.5 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  {revenueMetrics.totalCount.toLocaleString('vi-VN')} lượt xuất key
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                    Doanh thu tháng
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Calendar className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </div>
                </div>
                <p className="mt-2.5 text-xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {formatVnd(revenueMetrics.monthRevenue)}
                </p>
                <p className="mt-1.5 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  {todayParts.displayMonth} • {revenueMetrics.monthCount} lượt
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                    Doanh thu ngày
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <CalendarDays className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </div>
                </div>
                <p className="mt-2.5 text-xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {formatVnd(revenueMetrics.dayRevenue)}
                </p>
                <p className="mt-1.5 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  Hôm nay {todayParts.displayDate} • {revenueMetrics.dayCount} lượt
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Khu vực 3 — Lịch sử xuất key tính doanh thu gần đây */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
              <History className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Lịch sử xuất key tính doanh thu gần đây
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                20 giao dịch thương mại gần nhất từ Admin Panel &amp; Tool Gen Key
              </p>
            </div>
          </div>
          {!revenueLoading && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {revenueMetrics.recentTransactions.length} giao dịch
            </span>
          )}
        </div>

        {revenueLoading ? (
          <div className="space-y-2.5 pt-4">
            <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : revenueMetrics.recentTransactions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
              Chưa có lượt xuất key tính doanh thu nào.
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Khi bấm &ldquo;Xuất key&rdquo; trong Admin Panel hoặc Tool Gen Key, giao dịch sẽ hiển thị ngay tại đây.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto pt-2 sm:block">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="py-2.5 pr-3">Thời gian</th>
                    <th className="px-3 py-2.5">Mã key</th>
                    <th className="px-3 py-2.5">Gói</th>
                    <th className="py-2.5 pl-3 text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {revenueMetrics.recentTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap py-2.5 pr-3 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                        {tx.formattedTime}
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-2.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200"
                        title={tx.keyCodes.join(', ')}
                      >
                        {tx.keyDisplay}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                          {tx.planLabel}
                          {tx.quantity > 1 ? ` ×${tx.quantity}` : ''}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-sm">
                        +{formatVnd(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked list */}
            <div className="divide-y divide-slate-100 pt-1 dark:divide-slate-800 sm:hidden">
              {revenueMetrics.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tx.keyDisplay}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                        {tx.planLabel}
                        {tx.quantity > 1 ? ` ×${tx.quantity}` : ''}
                      </span>
                    </div>
                    <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {tx.formattedTime}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{formatVnd(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <OnlineUsersModal
        isOpen={showOnlineModal}
        onClose={() => setShowOnlineModal(false)}
        onlineUsers={userMetrics.onlineList}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />
    </div>
  );
}
