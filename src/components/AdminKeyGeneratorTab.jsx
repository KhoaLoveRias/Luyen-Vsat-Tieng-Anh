import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import { formatVnd, getVietnamDateParts } from '../utils/adminAnalytics';
import {
  ADMIN_KEY_PLANS,
  ADMIN_KEY_PLAN_LIST,
  PRICE_PRESETS,
  copyTextToClipboard,
  generateLicenseKey,
  normalizeLicenseKeyDoc,
  parsePositiveVnd,
} from '../utils/adminKeyTools';

export default function AdminKeyGeneratorTab() {
  const [selectedPlan, setSelectedPlan] = useState('1m');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [priceInput, setPriceInput] = useState('');

  const [issuingMode, setIssuingMode] = useState(null); // 'commercial' | 'tester' | null
  const [formError, setFormError] = useState('');
  const [lastResult, setLastResult] = useState(null);

  const [inventoryKeys, setInventoryKeys] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(isFirebaseConfigured);
  const [inventoryError, setInventoryError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [copiedId, setCopiedId] = useState('');
  const [confirmDeleteCode, setConfirmDeleteCode] = useState('');
  const [deletingCode, setDeletingCode] = useState('');

  const copyTimerRef = useRef(null);
  const priceInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setInventoryLoading(false);
      return undefined;
    }

    setInventoryLoading(true);
    const unsub = onSnapshot(
      collection(firestoreDb, 'license_keys'),
      (snap) => {
        const rows = snap.docs
          .map((d) => normalizeLicenseKeyDoc(d.id, d.data() || {}))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setInventoryKeys(rows);
        setInventoryError('');
        setInventoryLoading(false);
      },
      (err) => {
        setInventoryError(
          err?.code === 'permission-denied'
            ? 'Không có quyền đọc kho key (kiểm tra Firestore Rules cho collection license_keys).'
            : err?.message || 'Không thể tải danh sách key chưa sử dụng.'
        );
        setInventoryLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const handleCopy = useCallback(async (text, keyId) => {
    const ok = await copyTextToClipboard(text);
    if (!ok) return;
    setCopiedId(keyId);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(''), 1500);
  }, []);

  const handleRefreshInventory = useCallback(async () => {
    if (!isFirebaseConfigured || isRefreshing) return;
    setIsRefreshing(true);
    try {
      const snap = await getDocs(collection(firestoreDb, 'license_keys'));
      const rows = snap.docs
        .map((d) => normalizeLicenseKeyDoc(d.id, d.data() || {}))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      setInventoryKeys(rows);
      setInventoryError('');
    } catch (err) {
      setInventoryError(
        err?.code === 'permission-denied'
          ? 'Không có quyền đọc kho key (kiểm tra Firestore Rules cho collection license_keys).'
          : err?.message || 'Không thể làm mới kho key.'
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing]);

  const clampedQty = useMemo(() => {
    const parsed = Number.parseInt(quantity, 10);
    if (!Number.isFinite(parsed)) return 1;
    return Math.max(1, Math.min(20, parsed));
  }, [quantity]);

  const parsedPrice = useMemo(() => parsePositiveVnd(priceInput), [priceInput]);

  const pricePreviewState = useMemo(() => {
    if (parsedPrice === null) {
      return {
        tone: 'neutral',
        text: 'Nhập số tiền dương (VNĐ) để bấm "Xuất key". Nút "Xuất key tester" không tính doanh thu.',
      };
    }
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      return {
        tone: 'error',
        text: 'Số tiền không hợp lệ — vui lòng nhập số nguyên dương (VD: 199000 hoặc 199.000).',
      };
    }
    if (clampedQty > 1) {
      const total = parsedPrice * clampedQty;
      return {
        tone: 'valid',
        text: `Đơn giá: ${formatVnd(parsedPrice)} × ${clampedQty} key = +${formatVnd(total)} sẽ cộng vào doanh thu khi bấm "Xuất key"`,
      };
    }
    return {
      tone: 'valid',
      text: `Hiển thị: ${formatVnd(parsedPrice)} • Sẽ cộng +${formatVnd(parsedPrice)} vào doanh thu khi bấm "Xuất key"`,
    };
  }, [parsedPrice, clampedQty]);

  const handleSelectPreset = (price) => {
    setPriceInput(Number(price).toLocaleString('vi-VN'));
    setFormError('');
  };

  const handleIssueKeys = async (isTester) => {
    if (!isFirebaseConfigured || issuingMode) return;

    const qty = Math.max(1, Math.min(20, Number.parseInt(quantity, 10) || 1));
    setQuantity(String(qty));
    const cleanNote = note.trim();

    let unitPrice = 0;
    if (!isTester) {
      const parsed = parsePositiveVnd(priceInput);
      if (parsed === null || Number.isNaN(parsed) || parsed <= 0) {
        setFormError('Vui lòng nhập giá trị tiền hợp lệ để xuất key tính doanh thu');
        priceInputRef.current?.focus();
        return;
      }
      unitPrice = parsed;
    }

    const planMeta = ADMIN_KEY_PLANS[selectedPlan] || ADMIN_KEY_PLANS['1m'];
    setFormError('');
    setIssuingMode(isTester ? 'tester' : 'commercial');

    try {
      const dateParts = getVietnamDateParts(Date.now());
      const created = [];
      const pendingWrites = [];
      const seenInBatch = new Set();

      for (let i = 0; i < qty; i += 1) {
        let generatedCode = '';
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const candidate = generateLicenseKey();
          if (seenInBatch.has(candidate)) continue;
          const docRef = doc(firestoreDb, 'license_keys', candidate);
          const existingSnap = await getDoc(docRef);
          if (existingSnap.exists()) continue;

          generatedCode = candidate;
          seenInBatch.add(candidate);
          pendingWrites.push({
            docRef,
            payload: {
              code: candidate,
              plan: planMeta.plan,
              planLabel: planMeta.planLabel,
              durationDays: planMeta.durationDays,
              isLifetime: planMeta.isLifetime,
              createdAt: serverTimestamp(),
              note: cleanNote,
              isTester: Boolean(isTester),
              price: unitPrice,
              source: 'admin-panel',
            },
          });
          created.push({
            code: candidate,
            plan: planMeta.plan,
            planLabel: planMeta.planLabel,
            durationDays: planMeta.durationDays,
            isLifetime: planMeta.isLifetime,
            createdAtLabel: dateParts.displayDateTime,
            note: cleanNote,
            isTester: Boolean(isTester),
            price: unitPrice,
          });
          break;
        }
        if (!generatedCode) {
          throw new Error('Không thể sinh mã không trùng sau nhiều lần thử.');
        }
      }

      const batch = writeBatch(firestoreDb);
      for (const item of pendingWrites) {
        batch.set(item.docRef, item.payload);
      }

      let revenueAdded = 0;
      if (!isTester) {
        const codes = created.map((item) => item.code);
        revenueAdded = unitPrice * qty;
        const revRef = doc(collection(firestoreDb, 'revenue_transactions'));
        batch.set(revRef, {
          amount: revenueAdded,
          keyCode: codes.length === 1 ? codes[0] : codes,
          keyCodes: codes,
          quantity: qty,
          unitPrice,
          plan: planMeta.plan,
          planLabel: planMeta.planLabel,
          source: 'admin-panel',
          note: cleanNote,
          createdAt: serverTimestamp(),
          dateKey: dateParts.dateKey,
          monthKey: dateParts.monthKey,
        });
      }

      await batch.commit();

      setLastResult({
        keys: created,
        isTester: Boolean(isTester),
        unitPrice,
        revenueAdded,
      });
    } catch (err) {
      setFormError(err?.message || 'Không thể tạo key trên Firestore.');
    } finally {
      setIssuingMode(null);
    }
  };

  const handleConfirmDelete = async (code) => {
    if (!isFirebaseConfigured || deletingCode) return;
    setDeletingCode(code);
    setInventoryError('');
    try {
      await deleteDoc(doc(firestoreDb, 'license_keys', code));
      setConfirmDeleteCode('');
    } catch (err) {
      setInventoryError(err?.message || `Không thể xóa key ${code}.`);
    } finally {
      setDeletingCode('');
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 sm:p-5 sm:text-sm">
        Firebase chưa được cấu hình, không thể tạo hoặc quản lý License Key.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Khối 1: Tạo License Key mới */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
              <KeyRound className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              1. Tạo License Key mới
            </h2>
          </div>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            license_keys
          </span>
        </div>

        {/* Plan Selector */}
        <div
          role="radiogroup"
          aria-label="Chọn gói bản quyền"
          className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {ADMIN_KEY_PLAN_LIST.map((plan) => {
            const active = selectedPlan === plan.plan;
            return (
              <button
                key={plan.plan}
                type="button"
                role="radio"
                aria-checked={active}
                data-sound="tick"
                onClick={() => setSelectedPlan(plan.plan)}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-blue-50/80 ring-1 ring-[#2563EB] dark:border-blue-500 dark:bg-blue-950/40 dark:ring-blue-500'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800/70'
                }`}
              >
                <span
                  className={`block text-sm font-bold ${
                    active
                      ? 'text-[#2563EB] dark:text-blue-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {plan.planLabel}
                </span>
                <span className="mt-0.5 block text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {plan.displayMeta}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quantity & Note */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr]">
          <div>
            <label
              htmlFor="admin-key-quantity"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Số lượng (1 – 20)
            </label>
            <input
              id="admin-key-quantity"
              type="number"
              min={1}
              max={20}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold tabular-nums text-slate-900 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-key-note"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Ghi chú (tùy chọn)
            </label>
            <input
              id="admin-key-note"
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Tên người mua, mã đơn hàng..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 sm:text-sm"
            />
          </div>
        </div>

        {/* Price Section */}
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="admin-key-price"
              className="text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              Giá trị tiền (VNĐ)
            </label>
            <div className="flex flex-wrap gap-1.5" aria-label="Gợi ý giá theo gói">
              {PRICE_PRESETS.map((preset) => {
                const isSuggested = preset.plan === selectedPlan;
                return (
                  <button
                    key={preset.plan}
                    type="button"
                    data-sound="tick"
                    onClick={() => handleSelectPreset(preset.price)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition cursor-pointer ${
                      isSuggested
                        ? 'border-blue-300 bg-blue-50 text-[#2563EB] dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            ref={priceInputRef}
            id="admin-key-price"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={priceInput}
            onChange={(e) => {
              setPriceInput(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="VD: 199000 hoặc 199.000"
            className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold tabular-nums text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 sm:text-sm"
          />

          <p
            className={`mt-2 text-xs tabular-nums ${
              pricePreviewState.tone === 'valid'
                ? 'font-semibold text-[#2563EB] dark:text-blue-400'
                : pricePreviewState.tone === 'error'
                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {pricePreviewState.text}
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 sm:text-[13px]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>{formError}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={Boolean(issuingMode)}
            onClick={() => handleIssueKeys(false)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {issuingMode === 'commercial' && (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
            )}
            <span>
              {issuingMode === 'commercial' ? 'Đang xuất key & cộng doanh thu...' : 'Xuất key'}
            </span>
          </button>

          <button
            type="button"
            disabled={Boolean(issuingMode)}
            onClick={() => handleIssueKeys(true)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {issuingMode === 'tester' && (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
            )}
            <span>{issuingMode === 'tester' ? 'Đang xuất key tester...' : 'Xuất key tester'}</span>
          </button>
        </div>
      </section>

      {/* Khối Kết quả key vừa xuất */}
      {lastResult && lastResult.keys?.length > 0 && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-800/80 dark:bg-blue-950/30 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3
                className={`text-sm font-bold sm:text-base ${
                  lastResult.isTester
                    ? 'text-slate-800 dark:text-slate-100'
                    : 'text-blue-900 dark:text-blue-200'
                }`}
              >
                {lastResult.isTester
                  ? 'Đã xuất key tester (không tính doanh thu)'
                  : `Đã xuất key thành công & cộng +${formatVnd(lastResult.revenueAdded)} vào doanh thu`}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {lastResult.isTester
                  ? 'Key hoạt động bình thường nhưng không cộng vào doanh thu hệ thống'
                  : 'Đã lưu key và ghi nhận giao dịch doanh thu lên Firestore'}
              </p>
            </div>

            {lastResult.keys.length >= 2 && (
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    lastResult.keys.map((k) => k.code).join('\n'),
                    'result:all'
                  )
                }
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition cursor-pointer ${
                  copiedId === 'result:all'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-blue-200 bg-white text-[#2563EB] hover:bg-blue-50 dark:border-blue-700 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-slate-800'
                }`}
              >
                {copiedId === 'result:all' ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                    <span>Đã copy</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Copy tất cả</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {lastResult.keys.map((item) => {
              const keyCopyId = `result:${item.code}`;
              const isCopied = copiedId === keyCopyId;
              return (
                <div
                  key={item.code}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-3.5 py-3 dark:border-blue-800/70 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="select-all font-mono text-base font-bold tracking-wider text-slate-900 dark:text-slate-100 sm:text-lg">
                      {item.code}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        item.isLifetime
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}
                    >
                      {item.planLabel}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        lastResult.isTester
                          ? 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      }`}
                    >
                      {lastResult.isTester
                        ? 'Tester • 0 đ'
                        : `+${formatVnd(item.price || lastResult.unitPrice || 0)}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(item.code, keyCopyId)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition cursor-pointer ${
                      isCopied
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-blue-200 bg-white text-[#2563EB] hover:bg-blue-50 dark:border-blue-700 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isCopied ? (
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
              );
            })}
          </div>
        </section>
      )}

      {/* Khối 2: Kho Key chưa sử dụng trên Firebase */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              Kho Key chưa sử dụng trên Firebase
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {inventoryLoading
                ? 'Đang tải danh sách...'
                : `${inventoryKeys.length} key đang chờ kích hoạt`}
            </p>
          </div>

          <button
            type="button"
            data-sound="tick"
            disabled={isRefreshing}
            onClick={handleRefreshInventory}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/80 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#2563EB]' : ''}`}
              strokeWidth={2.2}
            />
            <span>{isRefreshing ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>

        {inventoryError && (
          <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>{inventoryError}</span>
          </div>
        )}

        {inventoryLoading ? (
          <div className="space-y-2.5 py-2">
            <div className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : inventoryKeys.length === 0 ? (
          <div className="py-8 text-center text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
            Chưa có key nào đang chờ kích hoạt trên Firestore.
          </div>
        ) : (
          <>
            {/* Desktop Table (>= 768px) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="py-2.5 pr-3">Mã Key</th>
                    <th className="px-3 py-2.5">Gói</th>
                    <th className="px-3 py-2.5">Loại / Giá</th>
                    <th className="px-3 py-2.5">Ngày tạo</th>
                    <th className="px-3 py-2.5">Ghi chú</th>
                    <th className="py-2.5 pl-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {inventoryKeys.map((item) => {
                    const rowCopyId = `inv:${item.code}`;
                    const isCopied = copiedId === rowCopyId;
                    const isConfirming = confirmDeleteCode === item.code;
                    const isDeleting = deletingCode === item.code;
                    return (
                      <tr
                        key={item.code}
                        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="whitespace-nowrap py-2.5 pr-3 select-all font-mono text-xs font-semibold tracking-wider text-slate-900 dark:text-slate-100">
                          {item.code}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              item.isLifetime
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {item.planLabel}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {item.isTester === true ? (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              Tester
                            </span>
                          ) : typeof item.price === 'number' && item.price > 0 ? (
                            <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                              {formatVnd(item.price)}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {item.createdAtLabel}
                        </td>
                        <td
                          className="max-w-[180px] truncate px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400"
                          title={item.note}
                        >
                          {item.note || '—'}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pl-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(item.code, rowCopyId)}
                              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer ${
                                isCopied
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-blue-200 bg-white text-[#2563EB] hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3" strokeWidth={2.4} />
                                  <span>Đã copy</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" strokeWidth={2.2} />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {isConfirming ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleConfirmDelete(item.code)}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                                >
                                  {isDeleting ? (
                                    <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2.2} />
                                  ) : (
                                    <CheckCircle2 className="h-3 w-3" strokeWidth={2.2} />
                                  )}
                                  <span>Xác nhận</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteCode('')}
                                  className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCode(item.code)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" strokeWidth={2.2} />
                                <span>Xóa</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards (< 768px) */}
            <div className="space-y-2.5 md:hidden">
              {inventoryKeys.map((item) => {
                const rowCopyId = `inv-m:${item.code}`;
                const isCopied = copiedId === rowCopyId;
                const isConfirming = confirmDeleteCode === item.code;
                const isDeleting = deletingCode === item.code;
                return (
                  <div
                    key={item.code}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="select-all font-mono text-sm font-bold tracking-wider text-slate-900 dark:text-slate-100">
                        {item.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            item.isLifetime
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {item.planLabel}
                        </span>
                        {item.isTester === true ? (
                          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                            Tester
                          </span>
                        ) : typeof item.price === 'number' && item.price > 0 ? (
                          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#2563EB] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                            {formatVnd(item.price)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums">{item.createdAtLabel}</span>
                      {item.note && (
                        <span className="truncate max-w-full font-medium text-slate-600 dark:text-slate-300">
                          {item.note}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.code, rowCopyId)}
                        className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition cursor-pointer ${
                          isCopied
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-blue-200 bg-white text-[#2563EB] dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300'
                        }`}
                      >
                        {isCopied ? (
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

                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleConfirmDelete(item.code)}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                          >
                            {isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteCode('')}
                            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                          >
                            Hủy
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCode(item.code)}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
