import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  UserCog,
} from 'lucide-react';
import { auth as firebaseAuth, db as firestoreDb, isFirebaseConfigured } from '../firebase';
import {
  PLAN_DEFAULT_DAYS,
  addDaysToDateStr,
  buildAdminUserUpdatePayload,
  copyTextToClipboard,
  generateReadablePassword,
  getTodayVnDateStr,
  searchAdminUsers,
  serializeAdminUserRecord,
} from '../utils/adminKeyTools';

const QUICK_EXTEND_DAYS = [7, 30, 90, 365];

async function callAdminUserApi(payload) {
  const currentUser = firebaseAuth?.currentUser;
  if (!currentUser) {
    return {
      ok: false,
      status: 401,
      code: 'NO_AUTH',
      error: 'Bạn cần đăng nhập tài khoản Quản trị viên để thực hiện thao tác này.',
    };
  }

  let token = '';
  try {
    token = await currentUser.getIdToken();
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'TOKEN_ERROR',
      error: 'Không thể lấy token xác thực từ Firebase Auth.',
    };
  }

  let res = await fetch('/api/admin-user', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    try {
      const refreshedToken = await currentUser.getIdToken(true);
      if (refreshedToken) {
        res = await fetch('/api/admin-user', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${refreshedToken}`,
          },
          body: JSON.stringify(payload),
        });
      }
    } catch {
      // Keep original 401 response
    }
  }

  const data = await res.json().catch(() => ({}));
  return {
    ok: Boolean(res.ok && data?.ok),
    status: res.status,
    ...data,
  };
}

export default function AdminUserManagerTab() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [matches, setMatches] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [reloadingUser, setReloadingUser] = useState(false);

  const [editDisplayName, setEditDisplayName] = useState('');
  const [editPlan, setEditPlan] = useState('free');
  const [editExpiresDate, setEditExpiresDate] = useState('');
  const [customAddDays, setCustomAddDays] = useState('');
  const [editCurrentStreak, setEditCurrentStreak] = useState('0');
  const [editBestStreak, setEditBestStreak] = useState('0');
  const [editLastActiveDate, setEditLastActiveDate] = useState('');

  const [savingUser, setSavingUser] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [saveNoticeMsg, setSaveNoticeMsg] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');
  const [lastResetCredsText, setLastResetCredsText] = useState('');
  const [backendConfigMissing, setBackendConfigMissing] = useState(false);

  const [copiedId, setCopiedId] = useState('');
  const copyTimerRef = useRef(null);
  const searchInputRef = useRef(null);
  const displayNameInputRef = useRef(null);
  const expiresDateInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!isFirebaseConfigured) return undefined;

    callAdminUserApi({ action: 'status' })
      .then((res) => {
        if (!active) return;
        if (res.status === 503 || res.code === 'ADMIN_SDK_NOT_CONFIGURED') {
          setBackendConfigMissing(true);
        } else if (res.ok) {
          setBackendConfigMissing(false);
        }
      })
      .catch(() => {
        // Ignore silent status check errors
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCopy = useCallback(async (text, keyId) => {
    const ok = await copyTextToClipboard(text);
    if (!ok) return;
    setCopiedId(keyId);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(''), 1500);
  }, []);

  const populateUserForm = useCallback((record) => {
    setSelectedUser(record);
    setSaveSuccessMsg('');
    setSaveNoticeMsg('');
    setResetSuccessMsg('');
    setConfirmingReset(false);

    setEditDisplayName(record.displayName || '');
    const lic = record.license || {};
    setEditPlan(lic.plan || 'free');
    setEditExpiresDate(lic.expiresAtDateInput || '');
    setCustomAddDays('');

    const st = record.streak || {};
    setEditCurrentStreak(String(st.currentStreak ?? 0));
    setEditBestStreak(String(st.bestStreak ?? 0));
    setEditLastActiveDate(st.lastActiveDate || '');

    setNewPassword('');
    setShowPassword(false);
  }, []);

  const fetchAndEnrichUser = useCallback(async (uid) => {
    const snap = await getDoc(doc(firestoreDb, 'users', uid));
    const fsData = snap.exists() ? snap.data() || {} : null;

    let authUser = null;
    try {
      const authRes = await callAdminUserApi({ action: 'getAuthUser', uid });
      if (authRes.status === 503 || authRes.code === 'ADMIN_SDK_NOT_CONFIGURED') {
        setBackendConfigMissing(true);
      } else if (authRes.ok && authRes.authUser) {
        authUser = authRes.authUser;
        setBackendConfigMissing(false);
      }
    } catch {
      // Non-fatal
    }

    if (!fsData && !authUser) {
      throw new Error('Không tìm thấy tài khoản khớp với ID/tên này.');
    }

    return serializeAdminUserRecord(uid, fsData, authUser);
  }, []);

  const handleSelectUserFromList = useCallback(
    async (candidate) => {
      populateUserForm(candidate);
      try {
        const enriched = await fetchAndEnrichUser(candidate.uid);
        populateUserForm(enriched);
      } catch {
        // Keep candidate data if enrichment fails
      }
    },
    [fetchAndEnrichUser, populateUserForm]
  );

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!isFirebaseConfigured || searching) return;

    const q = searchQuery.trim();
    if (!q) {
      setSearchError('Vui lòng nhập ID, username, tên hiển thị hoặc email để tra cứu.');
      searchInputRef.current?.focus();
      return;
    }

    setSearchError('');
    setSearching(true);
    try {
      const snap = await getDocs(collection(firestoreDb, 'users'));
      const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));
      const found = searchAdminUsers(docs, q);

      if (!found.length) {
        setMatches([]);
        setSelectedUser(null);
        setSearchError('Không tìm thấy tài khoản khớp với ID/tên này');
        return;
      }

      if (found.length === 1) {
        setMatches([]);
        await handleSelectUserFromList(found[0]);
      } else {
        setMatches(found);
        setSelectedUser(null);
      }
    } catch (err) {
      setSearchError(
        err?.code === 'permission-denied'
          ? 'Không có quyền đọc collection users (kiểm tra Firestore Rules).'
          : err?.message || 'Lỗi tra cứu tài khoản.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleReloadUser = async () => {
    if (!selectedUser?.uid || reloadingUser) return;
    setReloadingUser(true);
    setSearchError('');
    try {
      const fresh = await fetchAndEnrichUser(selectedUser.uid);
      populateUserForm(fresh);
    } catch (err) {
      setSearchError(err?.message || 'Không tải lại được thông tin tài khoản.');
    } finally {
      setReloadingUser(false);
    }
  };

  const isTimedPlan = editPlan === '1m' || editPlan === '3m' || editPlan === '1y';

  const handlePlanChange = (nextPlan) => {
    setEditPlan(nextPlan);
    const nextTimed = nextPlan === '1m' || nextPlan === '3m' || nextPlan === '1y';
    if (nextTimed && !editExpiresDate) {
      const defaultDays = PLAN_DEFAULT_DAYS[nextPlan] || 30;
      setEditExpiresDate(addDaysToDateStr(getTodayVnDateStr(), defaultDays));
    }
  };

  const applyAddDays = (rawDays) => {
    const numDays = Number.parseInt(rawDays, 10);
    if (!Number.isFinite(numDays) || numDays < 1 || numDays > 3650) {
      setSearchError('Số ngày cộng thêm phải từ 1 đến 3650.');
      return;
    }
    setSearchError('');
    const todayStr = getTodayVnDateStr();
    const baseStr = editExpiresDate && editExpiresDate >= todayStr ? editExpiresDate : todayStr;
    setEditExpiresDate(addDaysToDateStr(baseStr, numDays));
  };

  const expiryPreviewHint = useMemo(() => {
    if (!isTimedPlan || !editExpiresDate) return null;
    const todayStr = getTodayVnDateStr();
    const [ty, tm, td] = todayStr.split('-').map(Number);
    const [ey, em, ed] = editExpiresDate.split('-').map(Number);
    if (!ey || !em || !ed) return null;
    const diffDays = Math.round(
      (Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86_400_000
    );
    const displayDate = editExpiresDate.split('-').reverse().join('/');
    if (diffDays >= 0) {
      return {
        isPast: false,
        text: `Hạn mới: hết ngày ${displayDate} (~${diffDays + 1} ngày tính từ hôm nay)`,
      };
    }
    return {
      isPast: true,
      text: `Lưu ý: Ngày ${displayDate} đang ở quá khứ (tài khoản sẽ ở trạng thái hết hạn).`,
    };
  }, [isTimedPlan, editExpiresDate]);

  const handleSaveUserInfo = async () => {
    if (!selectedUser?.uid || savingUser) return;

    const cleanName = editDisplayName.trim();
    if (cleanName.length < 2 || cleanName.length > 50) {
      setSearchError('Tên hiển thị cần từ 2 đến 50 ký tự.');
      displayNameInputRef.current?.focus();
      return;
    }

    if (isTimedPlan && !editExpiresDate.trim()) {
      setSearchError('Vui lòng chọn ngày hết hạn cho gói thời hạn.');
      expiresDateInputRef.current?.focus();
      return;
    }

    const curStreak = Number.parseInt(editCurrentStreak, 10);
    const bestStreak = Number.parseInt(editBestStreak, 10);
    if (
      !Number.isInteger(curStreak) ||
      curStreak < 0 ||
      !Number.isInteger(bestStreak) ||
      bestStreak < 0
    ) {
      setSearchError('Số ngày Streak phải là số nguyên >= 0.');
      return;
    }

    setSearchError('');
    setSaveSuccessMsg('');
    setSaveNoticeMsg('');
    setSavingUser(true);

    try {
      const userRef = doc(firestoreDb, 'users', selectedUser.uid);
      const snap = await getDoc(userRef);
      const existingData = snap.exists() ? snap.data() || {} : selectedUser.rawData || {};

      const { updateFields, mergeFields } = buildAdminUserUpdatePayload(
        existingData,
        {
          displayName: cleanName,
          email: selectedUser.email,
          plan: editPlan,
          expiresDate: isTimedPlan ? editExpiresDate.trim() : '',
          currentStreak: curStreak,
          bestStreak,
          lastActiveDate: editLastActiveDate.trim(),
        },
        {
          createTimestamp: (d) => Timestamp.fromDate(d),
        }
      );

      if (snap.exists()) {
        await updateDoc(userRef, updateFields);
      } else {
        await setDoc(userRef, mergeFields, { merge: true });
      }

      let authSyncWarning = '';
      if (cleanName !== selectedUser.displayName) {
        try {
          const authSync = await callAdminUserApi({
            action: 'updateDisplayName',
            uid: selectedUser.uid,
            displayName: cleanName,
          });
          if (authSync.status === 503 || authSync.code === 'ADMIN_SDK_NOT_CONFIGURED') {
            setBackendConfigMissing(true);
            authSyncWarning =
              'Đã lưu tên vào Firestore (chưa đồng bộ Firebase Auth vì máy chủ chưa cấu hình Admin SDK).';
          } else if (authSync.ok) {
            setBackendConfigMissing(false);
          }
        } catch {
          // Non-fatal if backend is unreachable; Firestore update already succeeded
        }
      }

      const fresh = await fetchAndEnrichUser(selectedUser.uid);
      populateUserForm(fresh);
      setMatches((prev) =>
        prev.map((item) => (item.uid === fresh.uid ? fresh : item))
      );
      setSaveSuccessMsg(`Đã lưu thay đổi cho ${fresh.displayName} lên Firebase!`);
      if (authSyncWarning) setSaveNoticeMsg(authSyncWarning);
    } catch (err) {
      setSearchError(
        err?.code === 'permission-denied'
          ? 'Không có quyền cập nhật user trên Firestore. Hãy deploy firestore.rules mới nhất.'
          : err?.message || 'Không thể lưu thông tin tài khoản.'
      );
    } finally {
      setSavingUser(false);
    }
  };

  const handleRequestResetPassword = () => {
    if (!selectedUser?.uid || resettingPassword) return;
    if (!newPassword || newPassword.length < 6) {
      setSearchError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      passwordInputRef.current?.focus();
      return;
    }
    setSearchError('');
    setConfirmingReset(true);
  };

  const handleExecuteResetPassword = async () => {
    if (!selectedUser?.uid || resettingPassword) return;
    if (!newPassword || newPassword.length < 6) {
      setSearchError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      setConfirmingReset(false);
      return;
    }

    setSearchError('');
    setResetSuccessMsg('');
    setResettingPassword(true);

    try {
      const res = await callAdminUserApi({
        action: 'resetPassword',
        uid: selectedUser.uid,
        newPassword,
      });

      if (res.status === 503 || res.code === 'ADMIN_SDK_NOT_CONFIGURED') {
        setBackendConfigMissing(true);
        throw new Error(
          res.error ||
            'Chưa cấu hình biến môi trường Firebase Admin SDK trên Vercel nên chưa thể Reset Password từ Web.'
        );
      }

      if (!res.ok) {
        throw new Error(res.error || 'Không thể đặt lại mật khẩu.');
      }

      setBackendConfigMissing(false);
      setConfirmingReset(false);
      const accountId = res.username || res.email || selectedUser.uid;
      setLastResetCredsText(`Tài khoản V-SAT: ${accountId}\nMật khẩu mới: ${newPassword}`);
      setResetSuccessMsg(
        `Đã đặt lại mật khẩu mới cho "${accountId}" lúc ${res.updatedAt || 'vừa xong'}.`
      );
    } catch (err) {
      setConfirmingReset(false);
      setSearchError(err?.message || 'Không thể đặt lại mật khẩu.');
    } finally {
      setResettingPassword(false);
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 sm:p-5 sm:text-sm">
        Firebase chưa được cấu hình, không thể tra cứu hoặc chỉnh sửa tài khoản.
      </div>
    );
  }

  const lic = selectedUser?.license || {};
  const st = selectedUser?.streak || {};
  const act = selectedUser?.activity || {};
  const identityLabel = selectedUser
    ? selectedUser.username
      ? `${selectedUser.username} (${selectedUser.email || '—'})`
      : selectedUser.email || '—'
    : '—';

  return (
    <div className="space-y-5">
      {/* Khối 1: Tra cứu tài khoản */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
              <UserCog className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              Tra cứu tài khoản học viên
            </h2>
          </div>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            users
          </span>
        </div>

        <form onSubmit={handleSearch}>
          <label
            htmlFor="admin-user-search"
            className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
          >
            Nhập ID / Tên user (username, tên hiển thị, email hoặc UID)
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              ref={searchInputRef}
              id="admin-user-search"
              type="text"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="VD: jikhoa2026, Khoa, khoa@vsat.local hoặc UID..."
              className="h-10 w-full flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 sm:text-sm"
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
              ) : (
                <Search className="h-4 w-4" strokeWidth={2.2} />
              )}
              <span>{searching ? 'Đang tìm...' : 'Tra cứu'}</span>
            </button>
          </div>
        </form>

        {searchError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 sm:text-[13px]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>{searchError}</span>
          </div>
        )}

        {matches.length > 1 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tìm thấy {matches.length} tài khoản phù hợp — chọn 1 tài khoản để chỉnh sửa:
            </p>
            <div className="space-y-2">
              {matches.map((u) => {
                const isSelected = selectedUser?.uid === u.uid;
                const uLic = u.license || {};
                const uSt = u.streak || {};
                return (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => handleSelectUserFromList(u)}
                    className={`flex w-full flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-[#2563EB] bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/40'
                        : 'border-slate-200 bg-slate-50/70 hover:border-[#2563EB] hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-blue-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                        <span>{u.displayName}</span>
                        {u.isAdmin && (
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                        {u.username || u.email || u.uid} • UID: {u.uid}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          uLic.status === 'lifetime'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : uLic.status === 'active'
                              ? 'border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                              : uLic.status === 'expired'
                                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {uLic.planLabel || 'Chưa kích hoạt'}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                        Streak: {Number(uSt.currentStreak || 0)}
                      </span>
                      <span className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                        Chọn
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Khối 2: Chi tiết & Chỉnh sửa tài khoản */}
      {selectedUser && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Chi tiết tài khoản: {selectedUser.displayName || selectedUser.username || selectedUser.uid}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Chỉnh sửa trực tiếp thông tin &amp; đồng bộ ngay lên Firebase
              </p>
            </div>

            <button
              type="button"
              disabled={reloadingUser}
              onClick={handleReloadUser}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${reloadingUser ? 'animate-spin text-[#2563EB]' : ''}`}
                strokeWidth={2.2}
              />
              <span>Tải lại user</span>
            </button>
          </div>

          {/* Read-only Identity Grid */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                UID
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 break-all">
                <span>{selectedUser.uid}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedUser.uid, 'user:uid')}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-white px-2 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 cursor-pointer"
                >
                  {copiedId === 'user:uid' ? '✓ Đã copy' : 'Copy'}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Username / Email đăng nhập
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 break-all">
                <span>{identityLabel}</span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(selectedUser.username || selectedUser.email || '', 'user:identity')
                  }
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-white px-2 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 cursor-pointer"
                >
                  {copiedId === 'user:identity' ? '✓ Đã copy' : 'Copy'}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Ngày tạo tài khoản
              </div>
              <div className="text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {selectedUser.createdAt || '—'}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Trạng thái &amp; Hoạt động gần nhất
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    selectedUser.isOnline
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      selectedUser.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  {selectedUser.isOnline ? 'Đang online' : 'Offline'}
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {selectedUser.lastActiveAt && selectedUser.lastActiveAt !== '—'
                    ? `Hoạt động: ${selectedUser.lastActiveAt}`
                    : 'Chưa ghi nhận hoạt động'}
                </span>
              </div>
            </div>
          </div>

          {/* Phần 1: Tên, Plan & Streak */}
          <div className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              1. Tên hiển thị, Gói kích hoạt (Plan) &amp; Chuỗi Streak
            </h4>

            <div>
              <label
                htmlFor="admin-edit-display-name"
                className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                Tên hiển thị (đồng bộ Firestore &amp; Firebase Auth)
              </label>
              <input
                ref={displayNameInputRef}
                id="admin-edit-display-name"
                type="text"
                maxLength={50}
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                placeholder="Nhập tên hiển thị..."
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
              />
            </div>

            {/* Plan & Expiry */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Gói bản quyền &amp; Thời hạn
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    lic.status === 'lifetime'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : lic.status === 'active'
                        ? 'border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                        : lic.status === 'expired'
                          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {lic.statusLabel || 'Chưa kích hoạt'}
                </span>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {lic.hasLicense ? (
                  <>
                    <span>
                      Gói: <strong className="text-slate-700 dark:text-slate-200">{lic.planLabel}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Mã key: <code className="font-mono text-slate-700 dark:text-slate-200">{lic.code || '—'}</code>
                    </span>
                    <span>•</span>
                    <span>Kích hoạt: {lic.activatedAt || '—'}</span>
                    <span>•</span>
                    <span>
                      Hết hạn: <strong className="text-slate-700 dark:text-slate-200">{lic.expiresAt || '—'}</strong>
                    </span>
                  </>
                ) : (
                  <span>Tài khoản chưa kích hoạt gói bản quyền (Free).</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-edit-user-plan"
                    className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Loại gói (Plan)
                  </label>
                  <select
                    id="admin-edit-user-plan"
                    value={editPlan}
                    onChange={(e) => handlePlanChange(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
                  >
                    <option value="free">Chưa kích hoạt (Free / Thu hồi gói)</option>
                    <option value="1m">1 tháng (30 ngày)</option>
                    <option value="3m">3 tháng (90 ngày)</option>
                    <option value="1y">1 năm (365 ngày)</option>
                    <option value="lifetime">Vĩnh viễn (Lifetime)</option>
                  </select>
                </div>

                {isTimedPlan && (
                  <div>
                    <label
                      htmlFor="admin-edit-user-expires"
                      className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
                    >
                      Ngày hết hạn mới (UTC+7)
                    </label>
                    <input
                      ref={expiresDateInputRef}
                      id="admin-edit-user-expires"
                      type="date"
                      value={editExpiresDate}
                      onChange={(e) => setEditExpiresDate(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base tabular-nums text-slate-900 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
                    />
                  </div>
                )}
              </div>

              {isTimedPlan && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Gia hạn nhanh:
                    </span>
                    {QUICK_EXTEND_DAYS.map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => applyAddDays(days)}
                        className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-700 transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                      >
                        +{days} ngày
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={customAddDays}
                      onChange={(e) => setCustomAddDays(e.target.value)}
                      placeholder="Số ngày"
                      className="h-9 w-24 rounded-xl border border-slate-300 bg-white px-2.5 text-base tabular-nums text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        applyAddDays(customAddDays);
                        setCustomAddDays('');
                      }}
                      className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    >
                      Cộng ngày
                    </button>
                  </div>
                  {expiryPreviewHint && (
                    <p
                      className={`text-xs tabular-nums ${
                        expiryPreviewHint.isPast
                          ? 'font-medium text-amber-700 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {expiryPreviewHint.text}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Streak & Activity */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Số ngày hoạt động &amp; Chuỗi Streak
                </span>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  {st.effectiveStreak || 0} ngày hiệu lực (hiện tại: {st.currentStreak || 0})
                </span>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                <span>
                  Tổng ngày hoạt động:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {Number(act.totalActiveDays || 0)}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Bài đã làm:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {Number(act.totalCompletedExercises || 0)}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Đề thi thử:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {Number(act.totalMockExams || 0)}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Thời gian học:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {Number(act.totalStudyMinutes || 0)} phút
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="admin-edit-current-streak"
                    className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Streak hiện tại (ngày)
                  </label>
                  <input
                    id="admin-edit-current-streak"
                    type="number"
                    min={0}
                    step={1}
                    value={editCurrentStreak}
                    onChange={(e) => setEditCurrentStreak(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base tabular-nums text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-edit-best-streak"
                    className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Kỷ lục Streak (ngày)
                  </label>
                  <input
                    id="admin-edit-best-streak"
                    type="number"
                    min={0}
                    step={1}
                    value={editBestStreak}
                    onChange={(e) => setEditBestStreak(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base tabular-nums text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-edit-last-active-date"
                    className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Ngày hoạt động gần nhất
                  </label>
                  <input
                    id="admin-edit-last-active-date"
                    type="date"
                    value={editLastActiveDate}
                    onChange={(e) => setEditLastActiveDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base tabular-nums text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
                  />
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Nếu đặt Streak hiện tại &gt; 0 mà ngày gần nhất bị trống hoặc cũ hơn hôm qua, hệ thống tự cập nhật về hôm nay (UTC+7) để huy hiệu hiển thị ngay trên Web App.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingUser}
                onClick={handleSaveUserInfo}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60 sm:w-auto cursor-pointer"
              >
                {savingUser ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                ) : (
                  <Save className="h-4 w-4" strokeWidth={2.2} />
                )}
                <span>{savingUser ? 'Đang lưu...' : 'Lưu thay đổi thông tin'}</span>
              </button>
            </div>

            {saveSuccessMsg && (
              <div
                role="status"
                className="flex flex-col gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300 sm:text-[13px]"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                  <span>{saveSuccessMsg}</span>
                </div>
                {saveNoticeMsg && (
                  <span className="pl-6 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    {saveNoticeMsg}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Phần 2: Đặt lại mật khẩu */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-700 dark:text-slate-300" strokeWidth={2.2} />
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2. Đặt lại mật khẩu (Reset Password)
              </h4>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              Mật khẩu cũ được Firebase mã hóa một chiều (không thể xem lại). Nhập mật khẩu mới bên dưới để đặt lại ngay.
            </div>

            {backendConfigMissing && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
                <div className="space-y-1">
                  <p className="font-bold">
                    Chưa cấu hình Firebase Admin SDK trên máy chủ (/api/admin-user)
                  </p>
                  <p className="leading-relaxed">
                    Trên Vercel, hãy thêm biến môi trường{' '}
                    <code className="font-mono font-semibold">FIREBASE_SERVICE_ACCOUNT_JSON</code>{' '}
                    (hoặc bộ 3 <code className="font-mono font-semibold">FIREBASE_PROJECT_ID</code>,{' '}
                    <code className="font-mono font-semibold">FIREBASE_CLIENT_EMAIL</code>,{' '}
                    <code className="font-mono font-semibold">FIREBASE_PRIVATE_KEY</code>) rồi redeploy để bật Reset Password. Các thao tác sửa Tên, Plan và Streak ở trên vẫn hoạt động bình thường.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="admin-new-password"
                className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={passwordInputRef}
                  id="admin-new-password"
                  type={showPassword ? 'text' : 'password'}
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setConfirmingReset(false);
                  }}
                  placeholder="Nhập mật khẩu mới hoặc bấm Tạo MK ngẫu nhiên..."
                  className="h-10 min-w-[200px] flex-1 rounded-xl border border-slate-300 bg-white px-3 font-mono text-base text-slate-900 outline-none transition placeholder:font-sans placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Ẩn</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Hiện</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setNewPassword(generateReadablePassword(10));
                    setShowPassword(true);
                    setResetSuccessMsg('');
                    setConfirmingReset(false);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={2.2} />
                  <span>Tạo MK ngẫu nhiên</span>
                </button>

                <button
                  type="button"
                  disabled={!newPassword}
                  onClick={() => handleCopy(newPassword, 'user:new-pw')}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-50 cursor-pointer ${
                    copiedId === 'user:new-pw'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-blue-200 bg-white text-[#2563EB] hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300'
                  }`}
                >
                  {copiedId === 'user:new-pw' ? (
                    <>
                      <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                      <span>Đã copy</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {confirmingReset ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 dark:border-rose-800 dark:bg-rose-950/40">
                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    Xác nhận đặt lại mật khẩu cho &ldquo;
                    {selectedUser.username || selectedUser.email || selectedUser.uid}&rdquo;?
                  </span>
                  <button
                    type="button"
                    disabled={resettingPassword}
                    onClick={handleExecuteResetPassword}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                  >
                    {resettingPassword && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} />
                    )}
                    <span>{resettingPassword ? 'Đang đặt lại...' : 'Xác nhận'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={resettingPassword}
                    onClick={() => setConfirmingReset(false)}
                    className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={resettingPassword}
                  onClick={handleRequestResetPassword}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                >
                  <span>Đặt lại mật khẩu</span>
                </button>
              )}
            </div>

            {resetSuccessMsg && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300 sm:text-[13px]"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                  <span>{resetSuccessMsg}</span>
                </div>

                {lastResetCredsText && (
                  <button
                    type="button"
                    onClick={() => handleCopy(lastResetCredsText, 'user:creds')}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition cursor-pointer ${
                      copiedId === 'user:creds'
                        ? 'border-emerald-300 bg-white text-emerald-700 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300'
                        : 'border-blue-200 bg-white text-[#2563EB] hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300'
                    }`}
                  >
                    <Copy className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>
                      {copiedId === 'user:creds' ? 'Đã copy' : 'Copy thông tin gửi khách'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
