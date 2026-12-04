import {
  Timestamp,
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';

export const LICENSE_PLANS = {
  '1m': { id: '1m', label: '1 tháng', durationDays: 30, isLifetime: false },
  '3m': { id: '3m', label: '3 tháng', durationDays: 90, isLifetime: false },
  '1y': { id: '1y', label: '1 năm', durationDays: 365, isLifetime: false },
  lifetime: { id: 'lifetime', label: 'Vĩnh viễn', durationDays: null, isLifetime: true },
};

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function normalizeLicenseKey(rawValue) {
  return String(rawValue || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function formatLicenseKeyGroups(rawValue) {
  const clean = normalizeLicenseKey(rawValue).slice(0, 16);
  return clean.replace(/(.{4})(?=.)/g, '$1-');
}

export function isValidLicenseKeyFormat(code) {
  const clean = normalizeLicenseKey(code);
  return /^[A-Z0-9]{16}$/.test(clean);
}

export function parseFirestoreDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    const d = new Date(value.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'number' || typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function formatDateTimeVi(date) {
  if (!date) return '—';
  const d = parseFirestoreDate(date);
  if (!d) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function formatRemainingDuration(remainingMs) {
  if (remainingMs <= 0) return 'Đã hết hạn';
  const days = Math.floor(remainingMs / MS_PER_DAY);
  const hours = Math.floor((remainingMs % MS_PER_DAY) / MS_PER_HOUR);
  const minutes = Math.floor((remainingMs % MS_PER_HOUR) / MS_PER_MINUTE);

  if (days >= 1) {
    return hours > 0 ? `Còn ${days} ngày ${hours} giờ` : `Còn ${days} ngày`;
  }
  if (hours >= 1) {
    return minutes > 0 ? `Còn ${hours} giờ ${minutes} phút` : `Còn ${hours} giờ`;
  }
  if (minutes >= 1) {
    return `Còn ${minutes} phút`;
  }
  return 'Còn dưới 1 phút';
}

export function getLicenseStatus(license, now = new Date()) {
  if (!license || typeof license !== 'object') {
    return {
      hasLicense: false,
      isActive: false,
      isLifetime: false,
      isExpired: false,
      plan: null,
      planLabel: 'Chưa kích hoạt',
      code: '',
      activatedAt: null,
      expiresAt: null,
      remainingMs: 0,
      remainingLabel: 'Chưa kích hoạt',
    };
  }

  const isLifetime = license.isLifetime === true || license.plan === 'lifetime';
  const planMeta = LICENSE_PLANS[license.plan] || null;
  const planLabel = license.planLabel || planMeta?.label || (isLifetime ? 'Vĩnh viễn' : 'Bản quyền');
  const activatedAt = parseFirestoreDate(license.activatedAt);
  const expiresAt = isLifetime ? null : parseFirestoreDate(license.expiresAt);

  if (isLifetime) {
    return {
      hasLicense: true,
      isActive: true,
      isLifetime: true,
      isExpired: false,
      plan: license.plan || 'lifetime',
      planLabel,
      code: license.code || '',
      activatedAt,
      expiresAt: null,
      remainingMs: Number.POSITIVE_INFINITY,
      remainingLabel: 'Vĩnh viễn',
    };
  }

  const remainingMs = expiresAt ? expiresAt.getTime() - now.getTime() : 0;
  const isActive = Boolean(expiresAt && remainingMs > 0);

  return {
    hasLicense: true,
    isActive,
    isLifetime: false,
    isExpired: !isActive,
    plan: license.plan || null,
    planLabel,
    code: license.code || '',
    activatedAt,
    expiresAt,
    remainingMs: Math.max(0, remainingMs),
    remainingLabel: isActive ? formatRemainingDuration(remainingMs) : 'Đã hết hạn',
  };
}

/**
 * Kích hoạt License Key theo giao dịch nguyên tử (Firestore Transaction):
 * 1. Đọc document `license_keys/{KEY_CODE}`.
 * 2. Gắn thông tin bản quyền vào `users/{uid}.license` (cộng dồn nếu user đang còn hạn).
 * 3. Xóa vĩnh viễn `license_keys/{KEY_CODE}` khỏi Firestore để không thể tái sử dụng.
 */
export async function redeemLicenseKey(uid, rawKeyCode) {
  if (!isFirebaseConfigured) {
    return { ok: false, error: 'Firebase chưa được cấu hình.' };
  }
  if (!uid) {
    return { ok: false, error: 'Bạn cần đăng nhập để kích hoạt bản quyền.' };
  }

  const code = normalizeLicenseKey(rawKeyCode);
  if (!isValidLicenseKeyFormat(code)) {
    return {
      ok: false,
      error: 'Mã kích hoạt phải gồm đúng 16 ký tự chữ in hoa và số (không tính dấu gạch ngang).',
    };
  }

  const keyRef = doc(firestoreDb, 'license_keys', code);
  const userRef = doc(firestoreDb, 'users', uid);

  try {
    const activatedLicense = await runTransaction(firestoreDb, async (tx) => {
      const keySnap = await tx.get(keyRef);
      if (!keySnap.exists()) {
        throw new Error('KEY_NOT_FOUND');
      }

      const keyData = keySnap.data() || {};
      const planId = typeof keyData.plan === 'string' && LICENSE_PLANS[keyData.plan]
        ? keyData.plan
        : keyData.isLifetime
          ? 'lifetime'
          : '1m';
      const planMeta = LICENSE_PLANS[planId];
      const isLifetime = keyData.isLifetime === true || planId === 'lifetime';
      const durationDays = isLifetime
        ? null
        : Number(keyData.durationDays) > 0
          ? Number(keyData.durationDays)
          : planMeta.durationDays;
      const planLabel =
        typeof keyData.planLabel === 'string' && keyData.planLabel.trim()
          ? keyData.planLabel.trim()
          : planMeta.label;

      const userSnap = await tx.get(userRef);
      const existingLicense = userSnap.exists() ? userSnap.data()?.license || null : null;

      const now = new Date();
      let expiresAtTimestamp = null;

      if (!isLifetime) {
        const existingExpiry = parseFirestoreDate(existingLicense?.expiresAt);
        const baseTimeMs =
          existingExpiry && existingExpiry.getTime() > now.getTime()
            ? existingExpiry.getTime()
            : now.getTime();
        expiresAtTimestamp = Timestamp.fromDate(
          new Date(baseTimeMs + durationDays * MS_PER_DAY)
        );
      }

      const nextLicense = {
        code,
        plan: planId,
        planLabel,
        durationDays,
        isLifetime,
        activatedAt: Timestamp.fromDate(now),
        expiresAt: expiresAtTimestamp,
      };

      tx.set(
        userRef,
        {
          license: nextLicense,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Xóa vĩnh viễn key khỏi kho license_keys ngay trong cùng transaction
      tx.delete(keyRef);

      return nextLicense;
    });

    return { ok: true, license: activatedLicense };
  } catch (err) {
    if (err?.message === 'KEY_NOT_FOUND') {
      return {
        ok: false,
        error: 'Mã kích hoạt không tồn tại hoặc đã được sử dụng.',
      };
    }
    if (err?.code === 'permission-denied') {
      return {
        ok: false,
        error: 'Không có quyền xác thực mã kích hoạt. Vui lòng kiểm tra Firestore Rules.',
      };
    }
    console.error('[License] redeemLicenseKey failed:', err);
    return {
      ok: false,
      error: err?.message || 'Không thể kích hoạt mã bản quyền. Vui lòng thử lại.',
    };
  }
}
