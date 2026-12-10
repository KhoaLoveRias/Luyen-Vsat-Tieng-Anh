#!/usr/bin/env python3
"""
V-SAT Practice — License Key Generator (Local Web UI + CLI)
Tạo mã License Key 16 ký tự (8 chữ cái in hoa + 8 chữ số xáo trộn ngẫu nhiên)
và đẩy trực tiếp lên Firebase Firestore (collection `license_keys/{KEY_CODE}`).
"""

from __future__ import annotations

import argparse
import json
import math
import re
import secrets
import sys
import threading
import unicodedata
import webbrowser
from datetime import datetime, timedelta, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"  # Loại bỏ I, O tránh nhầm lẫn
DIGITS = "23456789"                   # Loại bỏ 0, 1 tránh nhầm lẫn

PLANS: dict[str, dict[str, Any]] = {
    "1m": {
        "plan": "1m",
        "planLabel": "1 tháng",
        "durationDays": 30,
        "isLifetime": False,
        "display": "1 tháng (30 ngày)",
        "defaultPrice": 32000,
    },
    "3m": {
        "plan": "3m",
        "planLabel": "3 tháng",
        "durationDays": 90,
        "isLifetime": False,
        "display": "3 tháng (90 ngày)",
        "defaultPrice": 69000,
    },
    "1y": {
        "plan": "1y",
        "planLabel": "1 năm",
        "durationDays": 365,
        "isLifetime": False,
        "display": "1 năm (365 ngày)",
        "defaultPrice": 99000,
    },
    "lifetime": {
        "plan": "lifetime",
        "planLabel": "Vĩnh viễn",
        "durationDays": None,
        "isLifetime": True,
        "display": "Vĩnh viễn",
        "defaultPrice": 199000,
    },
}

DEFAULT_SERVICE_ACCOUNT = Path(__file__).resolve().parent / "serviceAccountKey.json"
COLLECTION_NAME = "license_keys"
REVENUE_COLLECTION = "revenue_transactions"
USERS_COLLECTION = "users"
INTERNAL_EMAIL_DOMAIN = "vsat.local"
ONLINE_WINDOW_SECONDS = 5 * 60
PASSWORD_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"
PASSWORD_LOWER = "abcdefghijkmnopqrstuvwxyz"
PASSWORD_DIGITS = "23456789"
VN_TZ = timezone(timedelta(hours=7))
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8765


def fold_vietnamese(text: str) -> str:
    """Chuẩn hóa chuỗi tiếng Việt về chữ thường không dấu để tìm kiếm linh hoạt."""
    raw = str(text or "").strip().replace("đ", "d").replace("Đ", "d").lower()
    decomposed = unicodedata.normalize("NFD", raw)
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


def generate_readable_password(length: int = 10) -> str:
    """Sinh mật khẩu ngẫu nhiên dễ đọc (gồm chữ hoa, chữ thường, số, tránh ký tự dễ nhầm)."""
    target_len = max(8, int(length))
    chars = (
        [secrets.choice(PASSWORD_UPPER) for _ in range(2)]
        + [secrets.choice(PASSWORD_LOWER) for _ in range(5)]
        + [secrets.choice(PASSWORD_DIGITS) for _ in range(3)]
    )
    pool = PASSWORD_UPPER + PASSWORD_LOWER + PASSWORD_DIGITS
    while len(chars) < target_len:
        chars.append(secrets.choice(pool))
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def timestamp_to_epoch_ms(value: Any) -> int:
    """Chuyển Firestore Timestamp / datetime / ISO string / epoch sang epoch ms."""
    if value is None or isinstance(value, bool):
        return 0
    if isinstance(value, (int, float)):
        if not math.isfinite(value) or value <= 0:
            return 0
        # Nếu giá trị > 1e11 thì đã là milliseconds, ngược lại là seconds
        return int(value if value > 100_000_000_000 else value * 1000)
    if hasattr(value, "timestamp"):
        try:
            return max(0, int(value.timestamp() * 1000))
        except Exception:  # noqa: BLE001
            return 0
    if isinstance(value, str):
        text = value.strip()
        if not text:
            return 0
        try:
            iso = text[:-1] + "+00:00" if text.endswith("Z") else text
            dt = datetime.fromisoformat(iso)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return max(0, int(dt.timestamp() * 1000))
        except Exception:  # noqa: BLE001
            return 0
    return 0


def format_epoch_ms_vn(epoch_ms: int) -> str:
    """Định dạng epoch ms sang DD/MM/YYYY HH:MM theo UTC+7."""
    if not epoch_ms or epoch_ms <= 0:
        return ""
    dt = datetime.fromtimestamp(epoch_ms / 1000.0, tz=timezone.utc).astimezone(VN_TZ)
    return dt.strftime("%d/%m/%Y %H:%M")


def format_epoch_ms_date_input_vn(epoch_ms: int) -> str:
    """Định dạng epoch ms sang YYYY-MM-DD (UTC+7) dùng cho <input type='date'>."""
    if not epoch_ms or epoch_ms <= 0:
        return ""
    dt = datetime.fromtimestamp(epoch_ms / 1000.0, tz=timezone.utc).astimezone(VN_TZ)
    return dt.strftime("%Y-%m-%d")


def parse_vn_date_to_end_of_day_utc(date_str: str) -> datetime:
    """Chuyển chuỗi YYYY-MM-DD (theo giờ Việt Nam) sang cuối ngày UTC (23:59:59 UTC+7)."""
    text = str(date_str or "").strip()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", text):
        raise ValueError("Ngày hết hạn phải theo định dạng YYYY-MM-DD.")
    year, month, day = (int(part) for part in text.split("-"))
    vn_dt = datetime(year, month, day, 23, 59, 59, tzinfo=VN_TZ)
    return vn_dt.astimezone(timezone.utc)


def extract_activity_summary(fs_data: dict[str, Any] | None) -> dict[str, Any]:
    """Tổng hợp số ngày hoạt động, số bài đã làm và đề thi thử từ Firestore user doc."""
    data = fs_data if isinstance(fs_data, dict) else {}
    subjects = data.get("subjects")
    if not isinstance(subjects, dict):
        subjects = {}

    total_completed = 0
    total_mocks = 0
    total_study_seconds = 0
    active_date_keys: set[str] = set()

    for subj in subjects.values():
        if not isinstance(subj, dict):
            continue
        db_obj = subj.get("db") if isinstance(subj.get("db"), dict) else {}
        completed_codes = db_obj.get("completedCodes")
        completed_len = len(completed_codes) if isinstance(completed_codes, list) else 0
        lifetime_done = int(subj.get("lifetime_done") or 0) if str(subj.get("lifetime_done") or "0").isdigit() else 0
        total_completed += max(lifetime_done, completed_len)

        try:
            total_study_seconds += max(0, int(subj.get("total_study_seconds") or 0))
        except (TypeError, ValueError):
            pass

        mock_history = subj.get("mock_history")
        if isinstance(mock_history, list):
            total_mocks += len(mock_history)
            for entry in mock_history:
                if not isinstance(entry, dict):
                    continue
                ms = timestamp_to_epoch_ms(entry.get("completedAt") or entry.get("submittedAt"))
                if ms > 0:
                    active_date_keys.add(format_epoch_ms_date_input_vn(ms))

    proctored_history = data.get("proctored_mock_history")
    if isinstance(proctored_history, list):
        total_mocks += len(proctored_history)
        for session in proctored_history:
            if not isinstance(session, dict) or session.get("status") == "disqualified":
                continue
            ms = timestamp_to_epoch_ms(session.get("completedAt") or session.get("submittedAt"))
            if ms > 0:
                active_date_keys.add(format_epoch_ms_date_input_vn(ms))

    streak_obj = data.get("streak") if isinstance(data.get("streak"), dict) else {}
    last_active_date = streak_obj.get("lastActiveDate")
    if isinstance(last_active_date, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", last_active_date.strip()):
        active_date_keys.add(last_active_date.strip())

    return {
        "totalCompletedExercises": total_completed,
        "totalMockExams": total_mocks,
        "totalActiveDays": len(active_date_keys),
        "totalStudyMinutes": round(total_study_seconds / 60),
    }


def serialize_user_record(
    uid: str,
    auth_user: Any = None,
    fs_data: dict[str, Any] | None = None,
    now_dt: datetime | None = None,
) -> dict[str, Any]:
    """Chuẩn hóa thông tin tài khoản từ Firebase Auth + Firestore `users/{uid}`."""
    data = fs_data if isinstance(fs_data, dict) else {}
    profile = data.get("profile") if isinstance(data.get("profile"), dict) else {}

    auth_email = str(getattr(auth_user, "email", "") or "") if auth_user is not None else ""
    email = str(data.get("email") or auth_email or "").strip()
    email_prefix = email.split("@")[0].strip().lower() if "@" in email else ""

    username = str(
        profile.get("username")
        or data.get("username")
        or email_prefix
        or ""
    ).strip().lower()

    auth_display_name = (
        str(getattr(auth_user, "display_name", "") or "").strip()
        if auth_user is not None
        else ""
    )
    display_name = (
        str(
            profile.get("displayName")
            or profile.get("name")
            or data.get("displayName")
            or auth_display_name
            or username
            or "Bạn học V-SAT"
        ).strip()
    )

    is_admin = bool(
        data.get("isAdmin") is True
        or profile.get("isAdmin") is True
        or email.lower() == f"khoa@{INTERNAL_EMAIL_DOMAIN}"
    )

    current_dt = now_dt or datetime.now(timezone.utc)
    now_ms = int(current_dt.timestamp() * 1000)

    auth_meta = getattr(auth_user, "user_metadata", None) if auth_user is not None else None
    created_ms = timestamp_to_epoch_ms(data.get("createdAt"))
    if created_ms <= 0 and auth_meta is not None:
        created_ms = timestamp_to_epoch_ms(getattr(auth_meta, "creation_timestamp", None))

    last_sign_in_ms = (
        timestamp_to_epoch_ms(getattr(auth_meta, "last_sign_in_timestamp", None))
        if auth_meta is not None
        else 0
    )
    last_active_ms = timestamp_to_epoch_ms(data.get("lastActiveAt"))
    is_online = bool(
        data.get("isOnline") is not False
        and last_active_ms > 0
        and (now_ms - last_active_ms) <= ONLINE_WINDOW_SECONDS * 1000
    )

    # Chuẩn hóa thông tin gói bản quyền (ưu tiên object `license` giống Web App)
    raw_license = data.get("license")
    if isinstance(raw_license, dict):
        lic_dict = raw_license
    elif data.get("plan") or data.get("isLifetime") is True:
        lic_dict = {
            "plan": data.get("plan"),
            "planLabel": data.get("planLabel"),
            "code": data.get("code"),
            "durationDays": data.get("durationDays"),
            "isLifetime": data.get("isLifetime"),
            "activatedAt": data.get("activatedAt"),
            "expiresAt": data.get("expiresAt"),
        }
    else:
        lic_dict = None

    if not lic_dict:
        license_info = {
            "hasLicense": False,
            "plan": "free",
            "planLabel": "Chưa kích hoạt",
            "code": "",
            "durationDays": None,
            "isLifetime": False,
            "activatedAt": "",
            "expiresAt": "",
            "expiresAtDateInput": "",
            "expiresAtMs": 0,
            "remainingDays": 0,
            "status": "free",
            "statusLabel": "Chưa kích hoạt",
        }
    else:
        raw_plan = str(lic_dict.get("plan") or "").strip()
        is_lifetime = bool(lic_dict.get("isLifetime") is True or raw_plan == "lifetime")
        if is_lifetime:
            plan_id = "lifetime"
        elif raw_plan in PLANS:
            plan_id = raw_plan
        else:
            plan_id = "1m"
        plan_meta = PLANS.get(plan_id, PLANS["1m"])
        plan_label = str(lic_dict.get("planLabel") or plan_meta["planLabel"]).strip()
        activated_ms = timestamp_to_epoch_ms(lic_dict.get("activatedAt"))
        expires_ms = 0 if is_lifetime else timestamp_to_epoch_ms(lic_dict.get("expiresAt"))

        if is_lifetime:
            status = "lifetime"
            status_label = "Vĩnh viễn"
            remaining_days = None
        elif expires_ms > now_ms:
            status = "active"
            remaining_days = max(1, math.ceil((expires_ms - now_ms) / 86_400_000))
            status_label = f"Còn {remaining_days} ngày"
        else:
            status = "expired"
            remaining_days = 0
            status_label = "Đã hết hạn"

        license_info = {
            "hasLicense": True,
            "plan": plan_id,
            "planLabel": plan_label,
            "code": str(lic_dict.get("code") or ""),
            "durationDays": None if is_lifetime else lic_dict.get("durationDays"),
            "isLifetime": is_lifetime,
            "activatedAt": format_epoch_ms_vn(activated_ms),
            "expiresAt": "Vĩnh viễn" if is_lifetime else format_epoch_ms_vn(expires_ms),
            "expiresAtDateInput": "" if is_lifetime else format_epoch_ms_date_input_vn(expires_ms),
            "expiresAtMs": expires_ms,
            "remainingDays": remaining_days,
            "status": status,
            "statusLabel": status_label,
        }

    # Chuẩn hóa Streak (đồng bộ logic UTC+7 với src/utils/streak.js)
    raw_streak = data.get("streak") if isinstance(data.get("streak"), dict) else {}
    try:
        current_streak = max(0, int(raw_streak.get("currentStreak") or 0))
    except (TypeError, ValueError):
        current_streak = 0
    try:
        best_streak = max(current_streak, int(raw_streak.get("bestStreak") or 0))
    except (TypeError, ValueError):
        best_streak = current_streak

    raw_last_date = raw_streak.get("lastActiveDate")
    last_active_date = (
        raw_last_date.strip()
        if isinstance(raw_last_date, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw_last_date.strip())
        else ""
    )

    vn_now = current_dt.astimezone(VN_TZ)
    today_vn_key = vn_now.strftime("%Y-%m-%d")
    yesterday_vn_key = (vn_now - timedelta(days=1)).strftime("%Y-%m-%d")
    is_streak_alive = bool(
        last_active_date
        and (last_active_date == today_vn_key or last_active_date == yesterday_vn_key or last_active_date > today_vn_key)
    )
    effective_streak = current_streak if is_streak_alive else 0

    return {
        "uid": uid,
        "hasAuthAccount": auth_user is not None,
        "disabled": bool(getattr(auth_user, "disabled", False)) if auth_user is not None else False,
        "email": email,
        "username": username,
        "displayName": display_name,
        "isAdmin": is_admin,
        "createdAt": format_epoch_ms_vn(created_ms) or "—",
        "lastSignInAt": format_epoch_ms_vn(last_sign_in_ms) or "—",
        "lastActiveAt": format_epoch_ms_vn(last_active_ms) or "—",
        "isOnline": is_online,
        "license": license_info,
        "streak": {
            "currentStreak": current_streak,
            "bestStreak": best_streak,
            "effectiveStreak": effective_streak,
            "lastActiveDate": last_active_date,
            "unlockedAt": str(raw_streak.get("unlockedAt") or ""),
            "isAlive": is_streak_alive,
        },
        "activity": extract_activity_summary(data),
    }


def get_vn_date_keys(dt: datetime | None = None) -> tuple[str, str, str]:
    """Trả về (dateKey YYYY-MM-DD, monthKey YYYY-MM, display DD/MM/YYYY HH:MM) theo UTC+7."""
    current = dt or datetime.now(VN_TZ)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    vn_dt = current.astimezone(VN_TZ)
    return (
        vn_dt.strftime("%Y-%m-%d"),
        vn_dt.strftime("%Y-%m"),
        vn_dt.strftime("%d/%m/%Y %H:%M"),
    )


def parse_positive_vnd(raw: Any) -> int | None:
    """Phân tích số tiền VNĐ nguyên dương; trả về None nếu rỗng, <= 0 hoặc sai định dạng."""
    if raw is None or isinstance(raw, bool):
        return None
    if isinstance(raw, int):
        return raw if raw > 0 else None
    if isinstance(raw, float):
        if raw > 0 and raw.is_integer():
            return int(raw)
        return None
    if isinstance(raw, str):
        text = raw.strip()
        if not text:
            return None
        text = re.sub(r"(?i)(vnđ|vnd|đ)$", "", text).strip()
        text = re.sub(r"[\s_]+", "", text)
        if not text:
            return None
        if "." in text or "," in text:
            if not re.fullmatch(r"\d+(?:[.,]\d{3})+", text):
                return None
            digits = re.sub(r"[.,]", "", text)
        else:
            if not text.isdigit():
                return None
            digits = text
        val = int(digits)
        return val if val > 0 else None
    return None


def format_vnd(amount: int) -> str:
    """Định dạng tiền VNĐ dạng 199.000 đ."""
    return f"{max(0, int(amount)):,}".replace(",", ".") + " đ"


def generate_license_key() -> str:
    """Sinh 1 mã 16 ký tự gồm đúng 8 chữ in hoa + 8 chữ số, xáo trộn ngẫu nhiên an toàn."""
    chars = [secrets.choice(LETTERS) for _ in range(8)] + [
        secrets.choice(DIGITS) for _ in range(8)
    ]
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def format_key_groups(code: str) -> str:
    """Định dạng hiển thị XXXX-XXXX-XXXX-XXXX (không dùng làm Document ID)."""
    return "-".join(code[i : i + 4] for i in range(0, len(code), 4))


def validate_key_code(code: str) -> bool:
    if len(code) != 16:
        return False
    letter_count = sum(1 for ch in code if ch in LETTERS)
    digit_count = sum(1 for ch in code if ch in DIGITS)
    return letter_count == 8 and digit_count == 8


def _serialize_timestamp(value: Any) -> tuple[str, float]:
    """Chuyển Firestore Timestamp / datetime sang ISO string và epoch để sắp xếp."""
    if value is None:
        return "", 0.0
    if hasattr(value, "timestamp"):
        try:
            dt = value
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(VN_TZ).strftime("%d/%m/%Y %H:%M"), dt.timestamp()
        except Exception:  # noqa: BLE001
            return str(value), 0.0
    return str(value), 0.0


class FirebaseKeyClient:
    """Quản lý kết nối Firebase Admin SDK và thao tác CRUD trên collection `license_keys`."""

    def __init__(self, service_account_path: str | Path | None = None) -> None:
        self._lock = threading.Lock()
        self._app = None
        self._db = None
        self._project_id: str | None = None
        self._cred_path = str(
            Path(service_account_path).expanduser().resolve()
            if service_account_path
            else DEFAULT_SERVICE_ACCOUNT
        )
        self._last_error: str | None = None

    def connect(self, service_account_path: str | None = None) -> None:
        with self._lock:
            if service_account_path:
                self._cred_path = str(Path(service_account_path).expanduser().resolve())
            cred_file = Path(self._cred_path)
            if not cred_file.is_file():
                self._last_error = f"Không tìm thấy file Service Account JSON tại: {cred_file}"
                raise FileNotFoundError(self._last_error)

            if self._db is not None:
                return

            try:
                import firebase_admin
                from firebase_admin import credentials, firestore
            except ImportError as exc:
                self._last_error = (
                    "Chưa cài thư viện firebase-admin. Chạy: pip install -r requirements.txt"
                )
                raise RuntimeError(self._last_error) from exc

            try:
                with cred_file.open("r", encoding="utf-8") as fh:
                    cred_json = json.load(fh)
                self._project_id = cred_json.get("project_id")
            except Exception:  # noqa: BLE001
                self._project_id = None

            cred = credentials.Certificate(str(cred_file))
            self._app = firebase_admin.initialize_app(
                cred, name=f"vsat-keygen-{secrets.token_hex(4)}"
            )
            self._db = firestore.client(app=self._app)
            self._last_error = None

    def get_status(self) -> dict[str, Any]:
        if self._db is None:
            try:
                self.connect()
            except Exception as exc:  # noqa: BLE001
                return {
                    "connected": False,
                    "projectId": self._project_id,
                    "credPath": self._cred_path,
                    "error": str(exc),
                }
        return {
            "connected": True,
            "projectId": self._project_id,
            "credPath": self._cred_path,
            "error": None,
        }

    def list_keys(self) -> list[dict[str, Any]]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        rows: list[tuple[float, dict[str, Any]]] = []
        for snap in self._db.collection(COLLECTION_NAME).stream():
            data = snap.to_dict() or {}
            code = str(data.get("code") or snap.id).upper()
            plan_id = str(data.get("plan") or ("lifetime" if data.get("isLifetime") else "1m"))
            plan_meta = PLANS.get(plan_id, PLANS["1m"])
            created_str, created_ts = _serialize_timestamp(data.get("createdAt"))
            rows.append(
                (
                    created_ts,
                    {
                        "code": code,
                        "formattedCode": format_key_groups(code),
                        "plan": plan_id,
                        "planLabel": data.get("planLabel") or plan_meta["planLabel"],
                        "durationDays": data.get("durationDays"),
                        "isLifetime": bool(data.get("isLifetime") or plan_id == "lifetime"),
                        "createdAt": created_str,
                        "note": str(data.get("note") or ""),
                        "isTester": data.get("isTester"),
                        "price": data.get("price"),
                    },
                )
            )

        rows.sort(key=lambda item: item[0], reverse=True)
        return [item[1] for item in rows]

    def create_keys(
        self,
        plan_id: str,
        count: int,
        note: str = "",
        *,
        is_tester: bool = False,
        unit_price: Any = None,
    ) -> dict[str, Any]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        if plan_id not in PLANS:
            raise ValueError(f"Gói không hợp lệ: {plan_id}")
        if count < 1 or count > 200:
            raise ValueError("Số lượng key mỗi đợt phải từ 1 đến 200.")

        if is_tester:
            parsed_price = 0
        else:
            parsed_price = parse_positive_vnd(unit_price)
            if parsed_price is None:
                raise ValueError("Vui lòng nhập giá trị tiền hợp lệ để xuất key tính doanh thu")

        from firebase_admin import firestore

        plan_meta = PLANS[plan_id]
        clean_note = str(note or "").strip()
        created: list[dict[str, Any]] = []
        pending_writes: list[tuple[Any, dict[str, Any]]] = []
        seen_in_batch: set[str] = set()
        date_key, month_key, now_str = get_vn_date_keys()

        for _ in range(count):
            for _attempt in range(10):
                code = generate_license_key()
                if code in seen_in_batch:
                    continue
                doc_ref = self._db.collection(COLLECTION_NAME).document(code)
                if doc_ref.get().exists:
                    continue
                payload = {
                    "code": code,
                    "plan": plan_meta["plan"],
                    "planLabel": plan_meta["planLabel"],
                    "durationDays": plan_meta["durationDays"],
                    "isLifetime": plan_meta["isLifetime"],
                    "createdAt": firestore.SERVER_TIMESTAMP,
                    "note": clean_note,
                    "isTester": bool(is_tester),
                    "price": parsed_price,
                }
                pending_writes.append((doc_ref, payload))
                seen_in_batch.add(code)
                created.append(
                    {
                        "code": code,
                        "formattedCode": format_key_groups(code),
                        "plan": plan_meta["plan"],
                        "planLabel": plan_meta["planLabel"],
                        "durationDays": plan_meta["durationDays"],
                        "isLifetime": plan_meta["isLifetime"],
                        "createdAt": now_str,
                        "note": clean_note,
                        "isTester": bool(is_tester),
                        "price": parsed_price,
                    }
                )
                break
            else:
                raise RuntimeError("Không thể sinh mã không trùng sau nhiều lần thử.")

        batch = self._db.batch()
        for doc_ref, payload in pending_writes:
            batch.set(doc_ref, payload)

        revenue_added = 0
        revenue_tx_id: str | None = None
        if not is_tester:
            codes = [item["code"] for item in created]
            revenue_added = parsed_price * count
            rev_ref = self._db.collection(REVENUE_COLLECTION).document()
            revenue_tx_id = rev_ref.id
            batch.set(
                rev_ref,
                {
                    "amount": revenue_added,
                    "keyCode": codes[0] if len(codes) == 1 else codes,
                    "keyCodes": codes,
                    "quantity": count,
                    "unitPrice": parsed_price,
                    "plan": plan_meta["plan"],
                    "planLabel": plan_meta["planLabel"],
                    "source": "key-generator",
                    "note": clean_note,
                    "createdAt": firestore.SERVER_TIMESTAMP,
                    "dateKey": date_key,
                    "monthKey": month_key,
                },
            )

        batch.commit()

        return {
            "keys": created,
            "isTester": bool(is_tester),
            "unitPrice": parsed_price,
            "revenueAdded": revenue_added,
            "revenueTransactionId": revenue_tx_id,
        }

    def delete_key(self, code: str) -> bool:
        if self._db is None:
            self.connect()
        assert self._db is not None

        clean_code = "".join(ch for ch in str(code or "").upper() if ch.isalnum())
        if not clean_code or len(clean_code) != 16:
            raise ValueError("Mã key không hợp lệ.")
        doc_ref = self._db.collection(COLLECTION_NAME).document(clean_code)
        if not doc_ref.get().exists:
            return False
        doc_ref.delete()
        return True

    def _get_auth_user_or_none(self, uid: str) -> Any:
        from firebase_admin import auth

        try:
            return auth.get_user(uid, app=self._app)
        except auth.UserNotFoundError:
            return None

    def get_user_by_uid(self, uid: str) -> dict[str, Any]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        clean_uid = str(uid or "").strip()
        if not clean_uid:
            raise ValueError("UID tài khoản không hợp lệ.")

        auth_user = self._get_auth_user_or_none(clean_uid)
        snap = self._db.collection(USERS_COLLECTION).document(clean_uid).get()
        fs_data = snap.to_dict() if snap.exists else None

        if auth_user is None and fs_data is None:
            raise LookupError("Không tìm thấy tài khoản khớp với ID/tên này.")

        return serialize_user_record(clean_uid, auth_user, fs_data)

    def search_users(self, query: str) -> list[dict[str, Any]]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        from firebase_admin import auth

        raw_query = str(query or "").strip()
        if not raw_query:
            raise ValueError("Vui lòng nhập ID, username, tên hiển thị hoặc email để tra cứu.")

        q_lower = raw_query.lower()
        q_folded = fold_vietnamese(raw_query)

        # Ưu tiên 1: Khớp trực tiếp UID hoặc Email trên Firebase Auth
        direct_auth_user = None
        try:
            direct_auth_user = auth.get_user(raw_query, app=self._app)
        except Exception:  # noqa: BLE001
            direct_auth_user = None

        if direct_auth_user is not None:
            snap = self._db.collection(USERS_COLLECTION).document(direct_auth_user.uid).get()
            fs_data = snap.to_dict() if snap.exists else None
            return [serialize_user_record(direct_auth_user.uid, direct_auth_user, fs_data)]

        if "@" in q_lower:
            try:
                email_user = auth.get_user_by_email(q_lower, app=self._app)
                snap = self._db.collection(USERS_COLLECTION).document(email_user.uid).get()
                fs_data = snap.to_dict() if snap.exists else None
                return [serialize_user_record(email_user.uid, email_user, fs_data)]
            except auth.UserNotFoundError:
                pass
            except Exception:  # noqa: BLE001
                pass

        exact_internal_auth_user = None
        if "@" not in q_lower and re.fullmatch(r"[a-z0-9._-]{2,64}", q_lower):
            try:
                exact_internal_auth_user = auth.get_user_by_email(
                    f"{q_lower}@{INTERNAL_EMAIL_DOMAIN}", app=self._app
                )
            except auth.UserNotFoundError:
                exact_internal_auth_user = None
            except Exception:  # noqa: BLE001
                exact_internal_auth_user = None

        # Ưu tiên 2: Quét collection `users` để tìm kiếm linh hoạt theo username, displayName, profile.name, email
        candidates: dict[str, tuple[int, dict[str, Any] | None, Any]] = {}
        for snap in self._db.collection(USERS_COLLECTION).stream():
            uid = snap.id
            data = snap.to_dict() or {}
            profile = data.get("profile") if isinstance(data.get("profile"), dict) else {}

            email_val = str(data.get("email") or "").strip().lower()
            email_prefix = email_val.split("@")[0] if "@" in email_val else ""
            username_val = str(profile.get("username") or data.get("username") or email_prefix).strip().lower()
            display_candidates = [
                str(data.get("displayName") or "").strip(),
                str(profile.get("displayName") or "").strip(),
                str(profile.get("name") or "").strip(),
            ]

            best_score = 0
            if uid.lower() == q_lower:
                best_score = 100
            elif email_val and email_val == q_lower:
                best_score = 98
            elif username_val and username_val == q_lower:
                best_score = 96
            elif any(d.lower() == q_lower for d in display_candidates if d):
                best_score = 92
            elif q_folded and any(fold_vietnamese(d) == q_folded for d in display_candidates if d):
                best_score = 90
            elif (
                (username_val and username_val.startswith(q_lower))
                or (email_val and email_val.startswith(q_lower))
                or any(d.lower().startswith(q_lower) for d in display_candidates if d)
                or (q_folded and any(fold_vietnamese(d).startswith(q_folded) for d in display_candidates if d))
            ):
                best_score = 75
            elif (
                (q_lower in uid.lower())
                or (username_val and q_lower in username_val)
                or (email_val and q_lower in email_val)
                or any(q_lower in d.lower() for d in display_candidates if d)
                or (q_folded and any(q_folded in fold_vietnamese(d) for d in display_candidates if d))
            ):
                best_score = 55

            if best_score > 0:
                candidates[uid] = (best_score, data, None)

        if exact_internal_auth_user is not None:
            auth_uid = exact_internal_auth_user.uid
            if auth_uid in candidates:
                prev_score, prev_data, _ = candidates[auth_uid]
                candidates[auth_uid] = (max(prev_score, 99), prev_data, exact_internal_auth_user)
            else:
                snap = self._db.collection(USERS_COLLECTION).document(auth_uid).get()
                fs_data = snap.to_dict() if snap.exists else None
                candidates[auth_uid] = (99, fs_data, exact_internal_auth_user)

        if not candidates:
            return []

        ranked = sorted(
            candidates.items(),
            key=lambda entry: (
                -entry[1][0],
                fold_vietnamese(
                    str(
                        (entry[1][1] or {}).get("displayName")
                        or ((entry[1][1] or {}).get("profile") or {}).get("displayName")
                        or entry[0]
                    )
                ),
            ),
        )[:25]

        results: list[dict[str, Any]] = []
        for uid, (_score, fs_data, cached_auth) in ranked:
            auth_user = cached_auth if cached_auth is not None else self._get_auth_user_or_none(uid)
            results.append(serialize_user_record(uid, auth_user, fs_data))
        return results

    def update_user_info(self, uid: str, payload: dict[str, Any]) -> dict[str, Any]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        from firebase_admin import auth

        clean_uid = str(uid or "").strip()
        if not clean_uid:
            raise ValueError("UID tài khoản không hợp lệ.")

        auth_user = self._get_auth_user_or_none(clean_uid)
        doc_ref = self._db.collection(USERS_COLLECTION).document(clean_uid)
        snap = doc_ref.get()
        fs_data = snap.to_dict() if snap.exists else None

        if auth_user is None and fs_data is None:
            raise LookupError("Không tìm thấy tài khoản khớp với ID/tên này.")

        existing_data = fs_data if isinstance(fs_data, dict) else {}
        existing_profile = (
            existing_data.get("profile") if isinstance(existing_data.get("profile"), dict) else {}
        )
        existing_license = (
            existing_data.get("license") if isinstance(existing_data.get("license"), dict) else {}
        )
        existing_streak = (
            existing_data.get("streak") if isinstance(existing_data.get("streak"), dict) else {}
        )

        # 1. Validate Tên hiển thị
        raw_name = payload.get("displayName")
        clean_name = str(raw_name if raw_name is not None else existing_data.get("displayName") or "").strip()
        if len(clean_name) < 2 or len(clean_name) > 50:
            raise ValueError("Tên hiển thị cần từ 2 đến 50 ký tự.")

        # 2. Validate Plan & Thời hạn
        plan_id = str(payload.get("plan") or "free").strip()
        valid_plans = ("free", "1m", "3m", "1y", "lifetime")
        if plan_id not in valid_plans:
            raise ValueError(f"Gói bản quyền không hợp lệ: {plan_id}")

        now_utc = datetime.now(timezone.utc)
        now_iso = now_utc.isoformat().replace("+00:00", "Z")
        vn_now = now_utc.astimezone(VN_TZ)
        today_vn_key = vn_now.strftime("%Y-%m-%d")
        yesterday_vn_key = (vn_now - timedelta(days=1)).strftime("%Y-%m-%d")

        if plan_id == "free":
            next_license: dict[str, Any] | None = None
        elif plan_id == "lifetime":
            existing_activated_at = existing_license.get("activatedAt")
            next_license = {
                "code": str(existing_license.get("code") or "ADMIN_GRANTED"),
                "plan": "lifetime",
                "planLabel": PLANS["lifetime"]["planLabel"],
                "durationDays": None,
                "isLifetime": True,
                "activatedAt": existing_activated_at if existing_activated_at is not None else now_utc,
                "expiresAt": None,
            }
        else:
            plan_meta = PLANS[plan_id]
            raw_expires_date = str(payload.get("expiresDate") or "").strip()
            raw_add_days = payload.get("addDays")
            if raw_expires_date:
                expires_dt = parse_vn_date_to_end_of_day_utc(raw_expires_date)
            elif raw_add_days is not None and str(raw_add_days).strip() != "":
                try:
                    add_days_int = int(raw_add_days)
                except (TypeError, ValueError) as exc:
                    raise ValueError("Số ngày cộng thêm phải là số nguyên.") from exc
                if add_days_int < 0 or add_days_int > 3650:
                    raise ValueError("Số ngày cộng thêm phải từ 0 đến 3650.")
                existing_exp_ms = timestamp_to_epoch_ms(existing_license.get("expiresAt"))
                base_dt = (
                    datetime.fromtimestamp(existing_exp_ms / 1000.0, tz=timezone.utc)
                    if existing_exp_ms > int(now_utc.timestamp() * 1000)
                    else now_utc
                )
                expires_dt = base_dt + timedelta(days=add_days_int)
            else:
                expires_dt = now_utc + timedelta(days=int(plan_meta["durationDays"]))

            remaining_secs = (expires_dt - now_utc).total_seconds()
            computed_duration_days = (
                max(1, math.ceil(remaining_secs / 86400))
                if remaining_secs > 0
                else int(plan_meta["durationDays"])
            )
            existing_activated_at = existing_license.get("activatedAt")
            next_license = {
                "code": str(existing_license.get("code") or "ADMIN_GRANTED"),
                "plan": plan_meta["plan"],
                "planLabel": plan_meta["planLabel"],
                "durationDays": computed_duration_days,
                "isLifetime": False,
                "activatedAt": existing_activated_at if existing_activated_at is not None else now_utc,
                "expiresAt": expires_dt,
            }

        # 3. Validate Streak (currentStreak / bestStreak >= 0)
        try:
            current_streak = int(payload.get("currentStreak", existing_streak.get("currentStreak") or 0))
            best_streak = int(payload.get("bestStreak", existing_streak.get("bestStreak") or 0))
        except (TypeError, ValueError) as exc:
            raise ValueError("Số ngày Streak phải là số nguyên không âm (>= 0).") from exc

        if current_streak < 0 or best_streak < 0:
            raise ValueError("Số ngày Streak phải lớn hơn hoặc bằng 0.")
        best_streak = max(best_streak, current_streak)

        raw_last_active = payload.get("lastActiveDate")
        if raw_last_active is not None:
            last_active_str = str(raw_last_active).strip()
            if last_active_str and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", last_active_str):
                raise ValueError("Ngày hoạt động gần nhất phải theo định dạng YYYY-MM-DD.")
            last_active_date: str | None = last_active_str or None
        else:
            existing_last = existing_streak.get("lastActiveDate")
            last_active_date = (
                existing_last.strip()
                if isinstance(existing_last, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", existing_last.strip())
                else None
            )

        # Nếu admin gán currentStreak > 0 mà chưa có lastActiveDate hợp lệ trong hôm nay/hôm qua,
        # tự động cập nhật lastActiveDate = hôm nay (UTC+7) để Web App hiển thị đúng chuỗi streak đang hoạt động.
        if current_streak > 0 and (not last_active_date or last_active_date < yesterday_vn_key):
            last_active_date = today_vn_key

        existing_unlocked_at = existing_streak.get("unlockedAt")
        unlocked_at = (
            existing_unlocked_at
            if isinstance(existing_unlocked_at, str) and existing_unlocked_at.strip()
            else (now_iso if best_streak >= 3 else None)
        )
        next_streak = {
            "currentStreak": current_streak,
            "bestStreak": best_streak,
            "lastActiveDate": last_active_date,
            "unlockedAt": unlocked_at,
            "updatedAt": now_iso,
        }

        # 4. Đồng bộ Firebase Auth display_name (nếu tài khoản Auth tồn tại)
        if auth_user is not None:
            current_auth_name = str(getattr(auth_user, "display_name", "") or "").strip()
            if current_auth_name != clean_name:
                auth.update_user(clean_uid, display_name=clean_name, app=self._app)

        # 5. Cập nhật an toàn lên Firestore (KHÔNG ghi đè proctored_mock_history, preferences, subjects...)
        if snap.exists:
            update_payload: dict[str, Any] = {
                "displayName": clean_name,
                "profile.displayName": clean_name,
                "license": next_license,
                "streak": next_streak,
                "updatedAt": now_iso,
            }
            if next_license is None:
                update_payload["plan"] = None
                update_payload["planLabel"] = None
                update_payload["isLifetime"] = False
                update_payload["expiresAt"] = None
                update_payload["durationDays"] = None
            doc_ref.update(update_payload)
        else:
            auth_email = str(getattr(auth_user, "email", "") or "").strip()
            derived_username = (
                str(existing_profile.get("username") or (auth_email.split("@")[0] if "@" in auth_email else ""))
                .strip()
                .lower()
            )
            doc_ref.set(
                {
                    "email": auth_email,
                    "displayName": clean_name,
                    "profile": {
                        "displayName": clean_name,
                        "username": derived_username,
                    },
                    "license": next_license,
                    "streak": next_streak,
                    "createdAt": now_iso,
                    "updatedAt": now_iso,
                },
                merge=True,
            )

        return self.get_user_by_uid(clean_uid)

    def reset_user_password(self, uid: str, new_password: str) -> dict[str, Any]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        from firebase_admin import auth

        clean_uid = str(uid or "").strip()
        if not clean_uid:
            raise ValueError("UID tài khoản không hợp lệ.")
        if not isinstance(new_password, str) or len(new_password) < 6:
            raise ValueError("Mật khẩu mới phải có ít nhất 6 ký tự.")

        auth_user = self._get_auth_user_or_none(clean_uid)
        if auth_user is None:
            raise LookupError("Tài khoản này chưa tồn tại trên Firebase Authentication.")

        auth.update_user(clean_uid, password=new_password, app=self._app)

        snap = self._db.collection(USERS_COLLECTION).document(clean_uid).get()
        fs_data = snap.to_dict() if snap.exists else {}
        profile = fs_data.get("profile") if isinstance(fs_data.get("profile"), dict) else {}
        email = str(getattr(auth_user, "email", "") or fs_data.get("email") or "").strip()
        username = str(
            profile.get("username") or (email.split("@")[0] if "@" in email else "")
        ).strip().lower()
        _, _, now_str = get_vn_date_keys()

        # Tuyệt đối không lưu hay trả về plaintext mật khẩu trên server/Firestore
        return {
            "uid": clean_uid,
            "email": email,
            "username": username,
            "updatedAt": now_str,
        }


WEB_UI_HTML = r"""<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>V-SAT License Key Generator</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --bg: #F8FAFC;
      --surface: #FFFFFF;
      --border: #E2E8F0;
      --border-strong: #CBD5E1;
      --text: #0F172A;
      --muted: #64748B;
      --primary: #2563EB;
      --primary-hover: #1D4ED8;
      --primary-soft: #EFF6FF;
      --primary-border: #BFDBFE;
      --success: #15803D;
      --success-bg: #ECFDF5;
      --success-border: #A7F3D0;
      --danger: #DC2626;
      --danger-bg: #FEF2F2;
      --danger-border: #FECACA;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--sans);
      -webkit-font-smoothing: antialiased;
      line-height: 1.5;
    }
    .container {
      max-width: 820px;
      margin: 0 auto;
      padding: 24px 20px 48px;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 20px;
    }
    .title-group h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--text);
    }
    .title-group p {
      margin: 3px 0 0;
      font-size: 13px;
      color: var(--muted);
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
    }
    .status-badge.ok {
      border-color: var(--success-border);
      background: var(--success-bg);
      color: var(--success);
    }
    .status-badge.err {
      border-color: var(--danger-border);
      background: var(--danger-bg);
      color: var(--danger);
    }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
      flex-shrink: 0;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 16px;
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .card-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--text);
    }
    .card-sub {
      font-size: 12px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .alert-box {
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--danger-border);
      background: var(--danger-bg);
      color: var(--danger);
      font-size: 13px;
      margin-bottom: 16px;
      display: none;
    }
    .alert-box.show { display: block; }
    .plan-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    @media (max-width: 600px) {
      .plan-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .plan-btn {
      appearance: none;
      text-align: left;
      padding: 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface);
      cursor: pointer;
      transition: border-color 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
    }
    .plan-btn:hover {
      border-color: var(--border-strong);
      background: #F8FAFC;
    }
    .plan-btn.active {
      border-color: var(--primary);
      background: var(--primary-soft);
      box-shadow: 0 0 0 1px var(--primary);
    }
    .plan-name {
      display: block;
      font-size: 14px;
      font-weight: 700;
      color: var(--text);
    }
    .plan-btn.active .plan-name { color: var(--primary); }
    .plan-meta {
      display: block;
      margin-top: 2px;
      font-size: 12px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .form-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }
    @media (max-width: 520px) {
      .form-row { grid-template-columns: 1fr; }
    }
    .field label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .input {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      background: var(--surface);
      color: var(--text);
      font-family: var(--sans);
      font-size: 14px;
      outline: none;
      transition: border-color 140ms ease, box-shadow 140ms ease;
    }
    .input:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }
    .btn {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 40px;
      padding: 0 16px;
      border-radius: 8px;
      border: 1px solid transparent;
      font-family: var(--sans);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .btn-primary {
      width: 100%;
      height: 44px;
      font-size: 14px;
      background: var(--primary);
      color: #FFFFFF;
    }
    .btn-primary:hover:not(:disabled) { background: var(--primary-hover); }
    .btn-tester {
      width: 100%;
      height: 44px;
      font-size: 14px;
      background: var(--surface);
      border-color: var(--border-strong);
      color: #334155;
    }
    .btn-tester:hover:not(:disabled) {
      background: #F1F5F9;
      border-color: #94A3B8;
      color: var(--text);
    }
    .price-section {
      margin-bottom: 16px;
      padding: 14px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #F8FAFC;
    }
    .price-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }
    .price-header label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text);
      margin: 0;
    }
    .chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .price-chip {
      appearance: none;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--muted);
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 11px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      transition: all 140ms ease;
    }
    .price-chip:hover {
      border-color: var(--primary);
      color: var(--primary);
    }
    .price-chip.suggested {
      border-color: var(--primary-border);
      background: var(--primary-soft);
      color: var(--primary);
    }
    .price-preview {
      margin-top: 8px;
      font-size: 12px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .price-preview.valid {
      color: var(--primary);
      font-weight: 600;
    }
    .price-preview.error {
      color: var(--danger);
      font-weight: 600;
    }
    .action-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    @media (max-width: 520px) {
      .action-grid { grid-template-columns: 1fr; }
    }
    .btn-secondary {
      height: 32px;
      padding: 0 12px;
      font-size: 12px;
      background: var(--surface);
      border-color: var(--border-strong);
      color: var(--text);
    }
    .btn-secondary:hover:not(:disabled) { background: #F1F5F9; }
    .btn-copy {
      height: 32px;
      padding: 0 12px;
      font-size: 12px;
      background: var(--surface);
      border-color: var(--primary-border);
      color: var(--primary);
    }
    .btn-copy:hover:not(:disabled) { background: var(--primary-soft); }
    .btn-copy.copied {
      border-color: var(--success-border);
      background: var(--success-bg);
      color: var(--success);
    }
    .btn-danger {
      height: 32px;
      padding: 0 10px;
      font-size: 12px;
      background: var(--surface);
      border-color: var(--border);
      color: var(--muted);
    }
    .btn-danger:hover:not(:disabled) {
      border-color: var(--danger-border);
      background: var(--danger-bg);
      color: var(--danger);
    }
    .result-card {
      background: var(--primary-soft);
      border: 1px solid var(--primary-border);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 16px;
      display: none;
    }
    .result-card.show { display: block; }
    .result-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .result-item {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: var(--surface);
      border: 1px solid var(--primary-border);
      border-radius: 10px;
      padding: 12px 14px;
    }
    .key-code-lg {
      font-family: var(--mono);
      font-size: 19px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--text);
      user-select: all;
    }
    .key-meta-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      background: #F1F5F9;
      color: #334155;
      border: 1px solid var(--border);
      white-space: nowrap;
    }
    .pill.lifetime {
      background: var(--success-bg);
      border-color: var(--success-border);
      color: var(--success);
    }
    .pill.primary {
      background: var(--primary-soft);
      border-color: var(--primary-border);
      color: var(--primary);
    }
    .pill.tester {
      background: #F1F5F9;
      border-color: #CBD5E1;
      color: #475569;
    }
    .table-wrap {
      overflow-x: auto;
      margin: 0 -4px;
      padding: 0 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      padding: 8px 10px;
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
    }
    td {
      padding: 10px;
      border-bottom: 1px solid #F1F5F9;
      vertical-align: middle;
    }
    tr:last-child td { border-bottom: none; }
    .mono-cell {
      font-family: var(--mono);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--text);
      user-select: all;
      white-space: nowrap;
    }
    .date-cell {
      font-variant-numeric: tabular-nums;
      color: var(--muted);
      white-space: nowrap;
      font-size: 12px;
    }
    .note-cell {
      color: var(--muted);
      max-width: 180px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .actions-cell {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      white-space: nowrap;
    }
    .empty-state {
      text-align: center;
      padding: 28px 12px;
      color: var(--muted);
      font-size: 13px;
    }
    .nav-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding: 5px;
      margin-bottom: 16px;
      background: #E2E8F0;
      border-radius: 12px;
    }
    .nav-tab-btn {
      appearance: none;
      height: 38px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: #475569;
      font-family: var(--sans);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
    }
    .nav-tab-btn:hover { color: var(--text); }
    .nav-tab-btn.active {
      background: var(--surface);
      color: var(--primary);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
    }
    .search-row {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    @media (max-width: 520px) {
      .search-row { flex-direction: column; align-items: stretch; }
    }
    .search-row .btn-search {
      flex-shrink: 0;
      height: 40px;
      padding: 0 18px;
      background: var(--primary);
      color: #FFFFFF;
    }
    .search-row .btn-search:hover:not(:disabled) { background: var(--primary-hover); }
    .match-list {
      margin-top: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .match-item {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: #F8FAFC;
      cursor: pointer;
      transition: border-color 140ms ease, background-color 140ms ease;
    }
    .match-item:hover, .match-item.selected {
      border-color: var(--primary);
      background: var(--primary-soft);
    }
    .match-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--text);
    }
    .match-sub {
      font-size: 12px;
      color: var(--muted);
      font-family: var(--mono);
    }
    .identity-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      padding: 12px 14px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: #F8FAFC;
      margin-bottom: 16px;
    }
    @media (max-width: 600px) {
      .identity-grid { grid-template-columns: 1fr; }
    }
    .id-item-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin-bottom: 3px;
    }
    .id-item-val {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
      word-break: break-all;
    }
    .id-item-val.mono { font-family: var(--mono); font-size: 12px; }
    .sub-section {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 14px;
      background: #FFFFFF;
    }
    .sub-section-title {
      margin: 0 0 10px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    @media (max-width: 600px) {
      .grid-2, .grid-3 { grid-template-columns: 1fr; }
    }
    .meta-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
      font-size: 12px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .extend-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
    }
    .extend-row .input {
      width: 110px;
      height: 34px;
      font-size: 13px;
    }
    .security-note {
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid #FDE68A;
      background: #FFFBEB;
      color: #92400E;
      font-size: 12px;
      margin-bottom: 12px;
    }
    .pw-input-group {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .pw-input-group .input {
      flex: 1;
      min-width: 190px;
      font-family: var(--mono);
    }
    .success-banner {
      margin-top: 12px;
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid var(--success-border);
      background: var(--success-bg);
      color: var(--success);
      font-size: 13px;
      font-weight: 600;
      display: none;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    .success-banner.show { display: flex; }
    .btn-warning {
      height: 40px;
      padding: 0 18px;
      background: #DC2626;
      color: #FFFFFF;
      font-size: 13px;
    }
    .btn-warning:hover:not(:disabled) { background: #B91C1C; }
    .pill.expired {
      background: var(--danger-bg);
      border-color: var(--danger-border);
      color: var(--danger);
    }
    .pill.online {
      background: var(--success-bg);
      border-color: var(--success-border);
      color: var(--success);
    }
    .helper-hint {
      margin-top: 6px;
      font-size: 11.5px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <main class="container">
    <header class="header">
      <div class="title-group">
        <h1>V-SAT License Key Generator &amp; User Admin</h1>
        <p>Tạo key bản quyền, tra cứu tài khoản, chỉnh Plan/Streak và đặt lại mật khẩu Firebase</p>
      </div>
      <div id="statusBadge" class="status-badge">
        <span class="status-dot"></span>
        <span id="statusText">Đang kiểm tra Firebase...</span>
      </div>
    </header>

    <nav class="nav-tabs" role="tablist" aria-label="Chức năng chính">
      <button id="tabKeysBtn" type="button" role="tab" aria-selected="true" class="nav-tab-btn active">
        Tạo &amp; Quản lý Key
      </button>
      <button id="tabUsersBtn" type="button" role="tab" aria-selected="false" class="nav-tab-btn">
        Quản lý User &amp; Reset MK
      </button>
    </nav>

    <div id="errorBanner" class="alert-box" role="alert"></div>

    <div id="tabPanelKeys">

    <!-- Khối 1: Tạo Key mới -->
    <section class="card">
      <div class="card-header">
        <h2 class="card-title">1. Tạo License Key mới</h2>
        <span class="card-sub">Collection: <code>license_keys</code></span>
      </div>

      <div class="plan-grid" id="planGrid" role="radiogroup" aria-label="Chọn gói bản quyền">
        <button type="button" class="plan-btn active" data-plan="1m">
          <span class="plan-name">1 tháng</span>
          <span class="plan-meta">30 ngày</span>
        </button>
        <button type="button" class="plan-btn" data-plan="3m">
          <span class="plan-name">3 tháng</span>
          <span class="plan-meta">90 ngày</span>
        </button>
        <button type="button" class="plan-btn" data-plan="1y">
          <span class="plan-name">1 năm</span>
          <span class="plan-meta">365 ngày</span>
        </button>
        <button type="button" class="plan-btn" data-plan="lifetime">
          <span class="plan-name">Vĩnh viễn</span>
          <span class="plan-meta">Không giới hạn</span>
        </button>
      </div>

      <div class="form-row">
        <div class="field">
          <label for="quantityInput">Số lượng (1 – 20)</label>
          <input id="quantityInput" class="input" type="number" min="1" max="20" value="1" />
        </div>
        <div class="field">
          <label for="noteInput">Ghi chú (tùy chọn)</label>
          <input id="noteInput" class="input" type="text" maxlength="120" placeholder="VD: Tên người mua, mã đơn hàng..." />
        </div>
      </div>

      <div class="price-section">
        <div class="price-header">
          <label for="priceInput">Giá trị tiền (VNĐ)</label>
          <div class="chip-row" id="priceChips" aria-label="Gợi ý giá theo gói">
            <button type="button" class="price-chip suggested" data-plan-chip="1m" data-price="32000">32.000 đ</button>
            <button type="button" class="price-chip" data-plan-chip="3m" data-price="69000">69.000 đ</button>
            <button type="button" class="price-chip" data-plan-chip="1y" data-price="99000">99.000 đ</button>
            <button type="button" class="price-chip" data-plan-chip="lifetime" data-price="199000">199.000 đ</button>
          </div>
        </div>
        <input
          id="priceInput"
          class="input"
          type="text"
          inputmode="numeric"
          placeholder="VD: 199000 hoặc 199.000"
          autocomplete="off"
        />
        <div id="pricePreview" class="price-preview">
          Nhập số tiền dương (VNĐ) để bấm "Xuất key". Nút "Xuất key tester" không tính doanh thu.
        </div>
      </div>

      <div class="action-grid">
        <button id="issueCommercialBtn" type="button" class="btn btn-primary">
          Xuất key
        </button>
        <button id="issueTesterBtn" type="button" class="btn btn-tester">
          Xuất key tester
        </button>
      </div>
    </section>

    <!-- Khối 2: Kết quả Key vừa tạo -->
    <section id="resultCard" class="result-card" aria-live="polite">
      <div class="card-header" style="margin-bottom: 12px;">
        <div>
          <h2 id="resultTitle" class="card-title" style="color: #1E3A8A;">Key vừa tạo thành công</h2>
          <span id="resultSub" class="card-sub">Đã lưu lên Firestore — bấm Copy để gửi cho người dùng</span>
        </div>
        <button id="copyAllBtn" type="button" class="btn btn-copy" style="display: none;">
          Copy tất cả
        </button>
      </div>
      <div id="resultList" class="result-list"></div>
    </section>

    <!-- Khối 3: Kho Key chưa sử dụng -->
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Kho Key chưa sử dụng trên Firebase</h2>
          <span id="keyCountLabel" class="card-sub">Đang tải danh sách...</span>
        </div>
        <button id="refreshBtn" type="button" class="btn btn-secondary">Làm mới</button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mã Key</th>
              <th>Gói</th>
              <th>Loại / Giá</th>
              <th>Ngày tạo</th>
              <th>Ghi chú</th>
              <th style="text-align: right;">Thao tác</th>
            </tr>
          </thead>
          <tbody id="keysTableBody">
            <tr><td colspan="6" class="empty-state">Đang tải dữ liệu từ Firestore...</td></tr>
          </tbody>
        </table>
      </div>
    </section>
    </div>

    <div id="tabPanelUsers" style="display: none;">
      <!-- Khối U1: Tra cứu User -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Tra cứu tài khoản học viên</h2>
            <span class="card-sub">Firebase Auth &amp; Firestore <code>users</code></span>
          </div>
        </div>

        <form id="userSearchForm" class="field">
          <label for="userSearchInput">Nhập ID / Tên user (username, tên hiển thị, email hoặc UID)</label>
          <div class="search-row">
            <input
              id="userSearchInput"
              class="input"
              type="text"
              placeholder="VD: jikhoa2026, Khoa, khoa@vsat.local hoặc UID..."
              autocomplete="off"
            />
            <button id="userSearchBtn" type="submit" class="btn btn-search">Tra cứu</button>
          </div>
        </form>

        <div id="userSearchError" class="alert-box" style="margin-top: 12px; margin-bottom: 0;" role="alert"></div>
        <div id="userMatchList" class="match-list" style="display: none;"></div>
      </section>

      <!-- Khối U2: Chi tiết & Chỉnh sửa User -->
      <section id="userDetailCard" class="card" style="display: none;">
        <div class="card-header">
          <div>
            <h2 id="userDetailHeaderTitle" class="card-title">Chi tiết tài khoản</h2>
            <span id="userDetailHeaderSub" class="card-sub">Chỉnh sửa trực tiếp thông tin &amp; đồng bộ ngay lên Firebase</span>
          </div>
          <button id="reloadUserBtn" type="button" class="btn btn-secondary">Tải lại user</button>
        </div>

        <!-- Thông tin định danh Read-only -->
        <div class="identity-grid">
          <div>
            <div class="id-item-label">UID</div>
            <div class="id-item-val mono">
              <span id="detailUid">—</span>
              <button id="copyUidBtn" type="button" class="btn btn-copy" style="height: 26px; padding: 0 8px; font-size: 11px;">Copy</button>
            </div>
          </div>
          <div>
            <div class="id-item-label">Username / Email đăng nhập</div>
            <div class="id-item-val mono">
              <span id="detailIdentity">—</span>
              <button id="copyIdentityBtn" type="button" class="btn btn-copy" style="height: 26px; padding: 0 8px; font-size: 11px;">Copy</button>
            </div>
          </div>
          <div>
            <div class="id-item-label">Ngày tạo tài khoản</div>
            <div class="id-item-val" id="detailCreatedAt">—</div>
          </div>
          <div>
            <div class="id-item-label">Trạng thái &amp; Hoạt động gần nhất</div>
            <div class="id-item-val">
              <span id="detailOnlinePill" class="pill">Offline</span>
              <span id="detailLastActive" style="font-size: 12px; color: var(--muted);">—</span>
            </div>
          </div>
        </div>

        <!-- Chỉnh sửa Tên, Plan & Streak -->
        <div class="sub-section">
          <h3 class="sub-section-title">1. Tên hiển thị, Gói kích hoạt (Plan) &amp; Chuỗi Streak</h3>

          <div class="field" style="margin-bottom: 14px;">
            <label for="editDisplayName">Tên hiển thị (đồng bộ Firebase Auth &amp; Web App)</label>
            <input id="editDisplayName" class="input" type="text" maxlength="50" placeholder="Nhập tên hiển thị..." />
          </div>

          <div class="sub-section" style="background: #F8FAFC; margin-bottom: 14px;">
            <div class="sub-section-title" style="margin-bottom: 8px;">
              <span>Gói bản quyền &amp; Thời hạn</span>
              <span id="detailPlanStatusPill" class="pill">Chưa kích hoạt</span>
            </div>
            <div id="detailLicenseMeta" class="meta-strip">Chưa kích hoạt gói bản quyền</div>

            <div class="grid-2">
              <div class="field">
                <label for="editUserPlan">Loại gói (Plan)</label>
                <select id="editUserPlan" class="input">
                  <option value="free">Chưa kích hoạt (Free / Thu hồi gói)</option>
                  <option value="1m">1 tháng (30 ngày)</option>
                  <option value="3m">3 tháng (90 ngày)</option>
                  <option value="1y">1 năm (365 ngày)</option>
                  <option value="lifetime">Vĩnh viễn (Lifetime)</option>
                </select>
              </div>
              <div class="field" id="timedPlanDateField">
                <label for="editUserExpiresDate">Ngày hết hạn mới (UTC+7)</label>
                <input id="editUserExpiresDate" class="input" type="date" />
              </div>
            </div>

            <div id="timedPlanExtendBox" style="margin-top: 10px;">
              <div class="extend-row">
                <span style="font-size: 12px; font-weight: 600; color: var(--muted);">Gia hạn nhanh:</span>
                <button type="button" class="price-chip" data-add-days="7">+7 ngày</button>
                <button type="button" class="price-chip" data-add-days="30">+30 ngày</button>
                <button type="button" class="price-chip" data-add-days="90">+90 ngày</button>
                <button type="button" class="price-chip" data-add-days="365">+365 ngày</button>
                <input id="customAddDaysInput" class="input" type="number" min="1" max="3650" placeholder="Số ngày" />
                <button id="applyAddDaysBtn" type="button" class="btn btn-secondary" style="height: 34px;">Cộng ngày</button>
              </div>
              <div id="expiryPreviewHint" class="helper-hint"></div>
            </div>
          </div>

          <div class="sub-section" style="background: #F8FAFC; margin-bottom: 14px;">
            <div class="sub-section-title" style="margin-bottom: 8px;">
              <span>Số ngày hoạt động &amp; Chuỗi Streak</span>
              <span id="detailStreakSummaryPill" class="pill primary">0 ngày hiệu lực</span>
            </div>
            <div id="detailActivityMeta" class="meta-strip"></div>

            <div class="grid-3">
              <div class="field">
                <label for="editCurrentStreak">Streak hiện tại (ngày)</label>
                <input id="editCurrentStreak" class="input" type="number" min="0" step="1" value="0" />
              </div>
              <div class="field">
                <label for="editBestStreak">Kỷ lục Streak (ngày)</label>
                <input id="editBestStreak" class="input" type="number" min="0" step="1" value="0" />
              </div>
              <div class="field">
                <label for="editLastActiveDate">Ngày hoạt động gần nhất</label>
                <input id="editLastActiveDate" class="input" type="date" />
              </div>
            </div>
            <div class="helper-hint">
              Nếu đặt Streak hiện tại &gt; 0 mà ngày gần nhất bị trống hoặc cũ hơn hôm qua, hệ thống tự cập nhật về hôm nay (UTC+7) để huy hiệu hiển thị ngay trên Web App.
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end;">
            <button id="saveUserInfoBtn" type="button" class="btn btn-primary" style="width: auto; min-width: 210px;">
              Lưu thay đổi thông tin
            </button>
          </div>
          <div id="userSaveSuccess" class="success-banner" role="status">
            <span id="userSaveSuccessText">Đã lưu thông tin tài khoản.</span>
          </div>
        </div>

        <!-- Đặt lại mật khẩu (Reset Password) -->
        <div class="sub-section" style="margin-bottom: 0;">
          <h3 class="sub-section-title">2. Đặt lại mật khẩu (Reset Password)</h3>
          <div class="security-note">
            Mật khẩu cũ được Firebase mã hóa một chiều (không thể xem lại). Nhập mật khẩu mới bên dưới để đặt lại ngay.
          </div>

          <div class="field">
            <label for="newPasswordInput">Mật khẩu mới (tối thiểu 6 ký tự)</label>
            <div class="pw-input-group">
              <input
                id="newPasswordInput"
                class="input"
                type="password"
                minlength="6"
                placeholder="Nhập mật khẩu mới hoặc bấm Tạo MK ngẫu nhiên..."
                autocomplete="new-password"
              />
              <button id="togglePasswordBtn" type="button" class="btn btn-secondary" style="height: 40px;">Hiện</button>
              <button id="genPasswordBtn" type="button" class="btn btn-secondary" style="height: 40px;">Tạo MK ngẫu nhiên</button>
              <button id="copyNewPasswordBtn" type="button" class="btn btn-copy" style="height: 40px;">Copy</button>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 12px;">
            <button id="resetPasswordBtn" type="button" class="btn btn-warning">
              Đặt lại mật khẩu
            </button>
          </div>

          <div id="resetPasswordSuccess" class="success-banner" role="status">
            <span id="resetPasswordSuccessText">Đã đặt lại mật khẩu thành công!</span>
            <button id="copyCustomerCredsBtn" type="button" class="btn btn-copy">Copy thông tin gửi khách</button>
          </div>
        </div>
      </section>
    </div>
  </main>

  <script>
    let selectedPlan = '1m';
    let lastCreatedKeys = [];

    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    const errorBanner = document.getElementById('errorBanner');
    const planGrid = document.getElementById('planGrid');
    const quantityInput = document.getElementById('quantityInput');
    const noteInput = document.getElementById('noteInput');
    const priceInput = document.getElementById('priceInput');
    const priceChips = document.getElementById('priceChips');
    const pricePreview = document.getElementById('pricePreview');
    const issueCommercialBtn = document.getElementById('issueCommercialBtn');
    const issueTesterBtn = document.getElementById('issueTesterBtn');
    const resultCard = document.getElementById('resultCard');
    const resultTitle = document.getElementById('resultTitle');
    const resultSub = document.getElementById('resultSub');
    const resultList = document.getElementById('resultList');
    const copyAllBtn = document.getElementById('copyAllBtn');
    const keyCountLabel = document.getElementById('keyCountLabel');
    const keysTableBody = document.getElementById('keysTableBody');
    const refreshBtn = document.getElementById('refreshBtn');

    function formatVnd(amount) {
      return Number(amount || 0).toLocaleString('vi-VN') + ' đ';
    }

    function parsePriceInput(raw) {
      const cleaned = String(raw || '')
        .trim()
        .replace(/(?:vnđ|vnd|đ)$/i, '')
        .replace(/[\s_]+/g, '');
      if (!cleaned) return null;
      if (cleaned.includes('.') || cleaned.includes(',')) {
        if (!/^\d+(?:[.,]\d{3})+$/.test(cleaned)) return NaN;
        const n = Number(cleaned.replace(/[.,]/g, ''));
        return Number.isSafeInteger(n) && n > 0 ? n : NaN;
      }
      if (!/^\d+$/.test(cleaned)) return NaN;
      const n = Number(cleaned);
      return Number.isSafeInteger(n) && n > 0 ? n : NaN;
    }

    function updatePricePreview() {
      const qty = Math.max(1, Math.min(20, parseInt(quantityInput.value, 10) || 1));
      const parsed = parsePriceInput(priceInput.value);
      if (parsed === null) {
        pricePreview.className = 'price-preview';
        pricePreview.textContent =
          'Nhập số tiền dương (VNĐ) để bấm "Xuất key". Nút "Xuất key tester" không tính doanh thu.';
        return;
      }
      if (Number.isNaN(parsed) || parsed <= 0) {
        pricePreview.className = 'price-preview error';
        pricePreview.textContent =
          'Số tiền không hợp lệ — vui lòng nhập số nguyên dương (VD: 199000 hoặc 199.000).';
        return;
      }
      pricePreview.className = 'price-preview valid';
      if (qty > 1) {
        const total = parsed * qty;
        pricePreview.textContent = `Đơn giá: ${formatVnd(parsed)} × ${qty} key = +${formatVnd(total)} sẽ cộng vào doanh thu khi bấm "Xuất key"`;
      } else {
        pricePreview.textContent = `Hiển thị: ${formatVnd(parsed)} • Sẽ cộng +${formatVnd(parsed)} vào doanh thu khi bấm "Xuất key"`;
      }
    }

    function updateChipSuggestion() {
      priceChips.querySelectorAll('.price-chip').forEach((chip) => {
        chip.classList.toggle('suggested', chip.dataset.planChip === selectedPlan);
      });
    }

    function showError(msg) {
      if (!msg) {
        errorBanner.textContent = '';
        errorBanner.classList.remove('show');
        return;
      }
      errorBanner.textContent = msg;
      errorBanner.classList.add('show');
    }

    async function copyText(text, btn) {
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch (_) {
        ok = false;
      }
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          ok = document.execCommand('copy');
        } finally {
          document.body.removeChild(ta);
        }
      }
      if (ok && btn) {
        const original = btn.dataset.originalLabel || btn.textContent;
        btn.dataset.originalLabel = original;
        btn.textContent = '✓ Đã copy';
        btn.classList.add('copied');
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
          btn.textContent = original;
          btn.classList.remove('copied');
        }, 1500);
      }
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    planGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.plan-btn');
      if (!btn) return;
      selectedPlan = btn.dataset.plan;
      planGrid.querySelectorAll('.plan-btn').forEach((el) => {
        el.classList.toggle('active', el === btn);
      });
      updateChipSuggestion();
    });

    priceChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.price-chip');
      if (!chip) return;
      const val = Number(chip.dataset.price || 0);
      if (val > 0) {
        priceInput.value = val.toLocaleString('vi-VN');
        showError('');
        updatePricePreview();
      }
    });

    priceInput.addEventListener('input', updatePricePreview);
    quantityInput.addEventListener('input', updatePricePreview);

    async function loadStatus() {
      try {
        const res = await fetch('/api/status');
        const data = await res.json();
        if (data.connected) {
          statusBadge.className = 'status-badge ok';
          statusText.textContent = data.projectId
            ? `Đã kết nối Firebase (${data.projectId})`
            : 'Đã kết nối Firebase';
          showError('');
        } else {
          statusBadge.className = 'status-badge err';
          statusText.textContent = 'Chưa kết nối Firebase';
          showError(data.error || 'Thiếu file serviceAccountKey.json trong tools/key-generator/.');
        }
      } catch (err) {
        statusBadge.className = 'status-badge err';
        statusText.textContent = 'Mất kết nối server local';
        showError('Không thể kết nối tới server Python cục bộ.');
      }
    }

    function renderCreatedKeys(keys, meta = {}) {
      lastCreatedKeys = keys || [];
      if (!lastCreatedKeys.length) {
        resultCard.classList.remove('show');
        return;
      }
      resultCard.classList.add('show');
      if (meta.isTester) {
        resultTitle.textContent = 'Đã xuất key tester (không tính doanh thu)';
        resultTitle.style.color = '#334155';
        resultSub.textContent = 'Key hoạt động bình thường nhưng không cộng vào doanh thu hệ thống';
      } else {
        const added = Number(meta.revenueAdded || 0);
        resultTitle.textContent = `Đã xuất key thành công & cộng +${formatVnd(added)} vào doanh thu`;
        resultTitle.style.color = '#1E3A8A';
        resultSub.textContent = 'Đã lưu key và ghi nhận giao dịch doanh thu lên Firestore';
      }
      copyAllBtn.style.display = lastCreatedKeys.length >= 2 ? 'inline-flex' : 'none';
      resultList.innerHTML = '';

      lastCreatedKeys.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'result-item';

        const left = document.createElement('div');
        left.className = 'key-meta-row';

        const codeEl = document.createElement('span');
        codeEl.className = 'key-code-lg';
        codeEl.textContent = item.code;

        const badge = document.createElement('span');
        badge.className = `pill ${item.isLifetime ? 'lifetime' : 'primary'}`;
        badge.textContent = item.planLabel;

        const typeBadge = document.createElement('span');
        typeBadge.className = `pill ${meta.isTester ? 'tester' : 'lifetime'}`;
        typeBadge.textContent = meta.isTester
          ? 'Tester • 0 đ'
          : `+${formatVnd(item.price || meta.unitPrice || 0)}`;

        left.appendChild(codeEl);
        left.appendChild(badge);
        left.appendChild(typeBadge);

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'btn btn-copy';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', () => copyText(item.code, copyBtn));

        row.appendChild(left);
        row.appendChild(copyBtn);
        resultList.appendChild(row);
      });
    }

    copyAllBtn.addEventListener('click', () => {
      if (!lastCreatedKeys.length) return;
      const all = lastCreatedKeys.map((k) => k.code).join('\n');
      copyText(all, copyAllBtn);
    });

    async function loadKeys() {
      refreshBtn.disabled = true;
      try {
        const res = await fetch('/api/keys');
        const data = await res.json();
        if (!data.ok) {
          throw new Error(data.error || 'Không tải được danh sách key.');
        }
        const keys = data.keys || [];
        keyCountLabel.textContent = `${keys.length} key đang chờ kích hoạt`;

        if (!keys.length) {
          keysTableBody.innerHTML =
            '<tr><td colspan="6" class="empty-state">Chưa có key nào đang chờ kích hoạt trên Firestore.</td></tr>';
          return;
        }

        keysTableBody.innerHTML = '';
        keys.forEach((item) => {
          let typeBadgeHtml = '<span class="date-cell">—</span>';
          if (item.isTester === true) {
            typeBadgeHtml = '<span class="pill tester">Tester</span>';
          } else if (typeof item.price === 'number' && item.price > 0) {
            typeBadgeHtml = `<span class="pill primary">${escapeHtml(formatVnd(item.price))}</span>`;
          }
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td class="mono-cell">${escapeHtml(item.code)}</td>
            <td><span class="pill ${item.isLifetime ? 'lifetime' : ''}">${escapeHtml(item.planLabel)}</span></td>
            <td>${typeBadgeHtml}</td>
            <td class="date-cell">${escapeHtml(item.createdAt || '—')}</td>
            <td class="note-cell" title="${escapeHtml(item.note)}">${escapeHtml(item.note || '—')}</td>
            <td><div class="actions-cell"></div></td>
          `;
          const actions = tr.querySelector('.actions-cell');

          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.className = 'btn btn-copy';
          copyBtn.textContent = 'Copy';
          copyBtn.addEventListener('click', () => copyText(item.code, copyBtn));

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'btn btn-danger';
          delBtn.textContent = 'Xóa';
          delBtn.addEventListener('click', () => deleteKey(item.code, delBtn));

          actions.appendChild(copyBtn);
          actions.appendChild(delBtn);
          keysTableBody.appendChild(tr);
        });
      } catch (err) {
        keyCountLabel.textContent = 'Lỗi tải danh sách';
        keysTableBody.innerHTML = `<tr><td colspan="6" class="empty-state">${escapeHtml(err.message)}</td></tr>`;
      } finally {
        refreshBtn.disabled = false;
      }
    }

    async function deleteKey(code, btn) {
      if (!confirm(`Xóa vĩnh viễn mã ${code} khỏi Firebase Firestore?`)) return;
      btn.disabled = true;
      try {
        const res = await fetch(`/api/keys/${encodeURIComponent(code)}`, { method: 'DELETE' });
        const data = await res.json();
        if (!data.ok) {
          throw new Error(data.error || 'Không thể xóa key.');
        }
        showError('');
        await loadKeys();
      } catch (err) {
        showError(err.message);
        btn.disabled = false;
      }
    }

    async function submitCreateKeys(isTester) {
      const qty = Math.max(1, Math.min(20, parseInt(quantityInput.value, 10) || 1));
      quantityInput.value = String(qty);
      const note = noteInput.value.trim();

      let unitPrice = null;
      if (!isTester) {
        const parsed = parsePriceInput(priceInput.value);
        if (parsed === null || Number.isNaN(parsed) || parsed <= 0) {
          showError('Vui lòng nhập giá trị tiền hợp lệ để xuất key tính doanh thu');
          priceInput.focus();
          return;
        }
        unitPrice = parsed;
      }

      issueCommercialBtn.disabled = true;
      issueTesterBtn.disabled = true;
      if (isTester) {
        issueTesterBtn.textContent = 'Đang xuất key tester...';
      } else {
        issueCommercialBtn.textContent = 'Đang xuất key & cộng doanh thu...';
      }
      showError('');

      try {
        const res = await fetch('/api/keys', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan: selectedPlan,
            quantity: qty,
            note,
            isTester: Boolean(isTester),
            unitPrice: isTester ? 0 : unitPrice,
          }),
        });
        const data = await res.json();
        if (!data.ok) {
          throw new Error(data.error || 'Không thể tạo key.');
        }
        renderCreatedKeys(data.keys || [], {
          isTester: Boolean(data.isTester),
          unitPrice: data.unitPrice,
          revenueAdded: data.revenueAdded,
        });
        await loadKeys();
      } catch (err) {
        showError(err.message);
      } finally {
        issueCommercialBtn.disabled = false;
        issueTesterBtn.disabled = false;
        issueCommercialBtn.textContent = 'Xuất key';
        issueTesterBtn.textContent = 'Xuất key tester';
      }
    }

    issueCommercialBtn.addEventListener('click', () => submitCreateKeys(false));
    issueTesterBtn.addEventListener('click', () => submitCreateKeys(true));

    refreshBtn.addEventListener('click', () => {
      loadStatus();
      loadKeys();
    });

    // =========================================================================
    // Tab Switching & User Management + Reset Password
    // =========================================================================
    const tabKeysBtn = document.getElementById('tabKeysBtn');
    const tabUsersBtn = document.getElementById('tabUsersBtn');
    const tabPanelKeys = document.getElementById('tabPanelKeys');
    const tabPanelUsers = document.getElementById('tabPanelUsers');

    const userSearchForm = document.getElementById('userSearchForm');
    const userSearchInput = document.getElementById('userSearchInput');
    const userSearchBtn = document.getElementById('userSearchBtn');
    const userSearchError = document.getElementById('userSearchError');
    const userMatchList = document.getElementById('userMatchList');
    const userDetailCard = document.getElementById('userDetailCard');
    const userDetailHeaderTitle = document.getElementById('userDetailHeaderTitle');
    const reloadUserBtn = document.getElementById('reloadUserBtn');

    const detailUid = document.getElementById('detailUid');
    const copyUidBtn = document.getElementById('copyUidBtn');
    const detailIdentity = document.getElementById('detailIdentity');
    const copyIdentityBtn = document.getElementById('copyIdentityBtn');
    const detailCreatedAt = document.getElementById('detailCreatedAt');
    const detailOnlinePill = document.getElementById('detailOnlinePill');
    const detailLastActive = document.getElementById('detailLastActive');

    const editDisplayName = document.getElementById('editDisplayName');
    const detailPlanStatusPill = document.getElementById('detailPlanStatusPill');
    const detailLicenseMeta = document.getElementById('detailLicenseMeta');
    const editUserPlan = document.getElementById('editUserPlan');
    const timedPlanDateField = document.getElementById('timedPlanDateField');
    const editUserExpiresDate = document.getElementById('editUserExpiresDate');
    const timedPlanExtendBox = document.getElementById('timedPlanExtendBox');
    const customAddDaysInput = document.getElementById('customAddDaysInput');
    const applyAddDaysBtn = document.getElementById('applyAddDaysBtn');
    const expiryPreviewHint = document.getElementById('expiryPreviewHint');

    const detailStreakSummaryPill = document.getElementById('detailStreakSummaryPill');
    const detailActivityMeta = document.getElementById('detailActivityMeta');
    const editCurrentStreak = document.getElementById('editCurrentStreak');
    const editBestStreak = document.getElementById('editBestStreak');
    const editLastActiveDate = document.getElementById('editLastActiveDate');
    const saveUserInfoBtn = document.getElementById('saveUserInfoBtn');
    const userSaveSuccess = document.getElementById('userSaveSuccess');
    const userSaveSuccessText = document.getElementById('userSaveSuccessText');

    const newPasswordInput = document.getElementById('newPasswordInput');
    const togglePasswordBtn = document.getElementById('togglePasswordBtn');
    const genPasswordBtn = document.getElementById('genPasswordBtn');
    const copyNewPasswordBtn = document.getElementById('copyNewPasswordBtn');
    const resetPasswordBtn = document.getElementById('resetPasswordBtn');
    const resetPasswordSuccess = document.getElementById('resetPasswordSuccess');
    const resetPasswordSuccessText = document.getElementById('resetPasswordSuccessText');
    const copyCustomerCredsBtn = document.getElementById('copyCustomerCredsBtn');

    let currentUserRecord = null;
    let lastResetCredentialsText = '';
    const PLAN_DEFAULT_DAYS = { '1m': 30, '3m': 90, '1y': 365 };

    function switchMainTab(tabName) {
      const isUsers = tabName === 'users';
      tabKeysBtn.classList.toggle('active', !isUsers);
      tabUsersBtn.classList.toggle('active', isUsers);
      tabKeysBtn.setAttribute('aria-selected', String(!isUsers));
      tabUsersBtn.setAttribute('aria-selected', String(isUsers));
      tabPanelKeys.style.display = isUsers ? 'none' : 'block';
      tabPanelUsers.style.display = isUsers ? 'block' : 'none';
      if (isUsers) {
        setTimeout(() => userSearchInput.focus(), 40);
      }
    }

    tabKeysBtn.addEventListener('click', () => switchMainTab('keys'));
    tabUsersBtn.addEventListener('click', () => switchMainTab('users'));

    function showUserError(msg) {
      if (!msg) {
        userSearchError.textContent = '';
        userSearchError.classList.remove('show');
        return;
      }
      userSearchError.textContent = msg;
      userSearchError.classList.add('show');
    }

    function getTodayVnDateStr() {
      const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
      return vnNow.toISOString().slice(0, 10);
    }

    function addDaysToDateStr(baseDateStr, days) {
      const [y, m, d] = baseDateStr.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d + days));
      return dt.toISOString().slice(0, 10);
    }

    function updateTimedPlanUi(autoFillDefault = false) {
      const plan = editUserPlan.value;
      const isTimed = plan === '1m' || plan === '3m' || plan === '1y';
      timedPlanDateField.style.display = isTimed ? 'block' : 'none';
      timedPlanExtendBox.style.display = isTimed ? 'block' : 'none';

      if (isTimed && autoFillDefault && !editUserExpiresDate.value) {
        const defaultDays = PLAN_DEFAULT_DAYS[plan] || 30;
        editUserExpiresDate.value = addDaysToDateStr(getTodayVnDateStr(), defaultDays);
      }

      if (isTimed && editUserExpiresDate.value) {
        const todayStr = getTodayVnDateStr();
        const [ty, tm, td] = todayStr.split('-').map(Number);
        const [ey, em, ed] = editUserExpiresDate.value.split('-').map(Number);
        const diffDays = Math.round(
          (Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86400000
        );
        expiryPreviewHint.textContent =
          diffDays >= 0
            ? `Hạn mới: hết ngày ${editUserExpiresDate.value.split('-').reverse().join('/')} (~${diffDays + 1} ngày tính từ hôm nay)`
            : `Lưu ý: Ngày ${editUserExpiresDate.value.split('-').reverse().join('/')} đang ở quá khứ (tài khoản sẽ ở trạng thái hết hạn).`;
      } else {
        expiryPreviewHint.textContent = '';
      }
    }

    function applyAddDays(days) {
      const numDays = parseInt(days, 10);
      if (!Number.isFinite(numDays) || numDays < 1 || numDays > 3650) {
        showUserError('Số ngày cộng thêm phải từ 1 đến 3650.');
        return;
      }
      showUserError('');
      const todayStr = getTodayVnDateStr();
      const currentVal = editUserExpiresDate.value;
      const baseStr = currentVal && currentVal >= todayStr ? currentVal : todayStr;
      editUserExpiresDate.value = addDaysToDateStr(baseStr, numDays);
      updateTimedPlanUi(false);
    }

    editUserPlan.addEventListener('change', () => updateTimedPlanUi(true));
    editUserExpiresDate.addEventListener('input', () => updateTimedPlanUi(false));
    timedPlanExtendBox.querySelectorAll('[data-add-days]').forEach((chip) => {
      chip.addEventListener('click', () => applyAddDays(chip.dataset.addDays));
    });
    applyAddDaysBtn.addEventListener('click', () => {
      applyAddDays(customAddDaysInput.value);
      customAddDaysInput.value = '';
    });

    function generateReadablePasswordClient(len = 10) {
      const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      const lower = 'abcdefghijkmnopqrstuvwxyz';
      const digits = '23456789';
      const all = upper + lower + digits;
      const pick = (charset) => {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        return charset[arr[0] % charset.length];
      };
      const chars = [
        pick(upper), pick(upper),
        pick(lower), pick(lower), pick(lower), pick(lower), pick(lower),
        pick(digits), pick(digits), pick(digits),
      ];
      while (chars.length < len) chars.push(pick(all));
      for (let i = chars.length - 1; i > 0; i -= 1) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        const j = arr[0] % (i + 1);
        const tmp = chars[i];
        chars[i] = chars[j];
        chars[j] = tmp;
      }
      return chars.join('');
    }

    togglePasswordBtn.addEventListener('click', () => {
      const showing = newPasswordInput.type === 'text';
      newPasswordInput.type = showing ? 'password' : 'text';
      togglePasswordBtn.textContent = showing ? 'Hiện' : 'Ẩn';
    });

    genPasswordBtn.addEventListener('click', () => {
      newPasswordInput.value = generateReadablePasswordClient(10);
      newPasswordInput.type = 'text';
      togglePasswordBtn.textContent = 'Ẩn';
      resetPasswordSuccess.classList.remove('show');
    });

    copyNewPasswordBtn.addEventListener('click', () => {
      if (!newPasswordInput.value) return;
      copyText(newPasswordInput.value, copyNewPasswordBtn);
    });

    copyUidBtn.addEventListener('click', () => {
      if (currentUserRecord?.uid) copyText(currentUserRecord.uid, copyUidBtn);
    });

    copyIdentityBtn.addEventListener('click', () => {
      if (!currentUserRecord) return;
      const idText = currentUserRecord.username || currentUserRecord.email || '';
      if (idText) copyText(idText, copyIdentityBtn);
    });

    copyCustomerCredsBtn.addEventListener('click', () => {
      if (lastResetCredentialsText) copyText(lastResetCredentialsText, copyCustomerCredsBtn);
    });

    function renderUserDetail(user) {
      currentUserRecord = user;
      userDetailCard.style.display = 'block';
      userSaveSuccess.classList.remove('show');
      resetPasswordSuccess.classList.remove('show');

      userDetailHeaderTitle.textContent = `Chi tiết tài khoản: ${user.displayName || user.username || user.uid}`;
      detailUid.textContent = user.uid;
      detailIdentity.textContent = user.username
        ? `${user.username} (${user.email || '—'})`
        : (user.email || '—');
      detailCreatedAt.textContent = user.createdAt || '—';

      detailOnlinePill.className = `pill ${user.isOnline ? 'online' : ''}`;
      detailOnlinePill.textContent = user.isOnline ? 'Đang online' : 'Offline';
      detailLastActive.textContent = user.lastActiveAt && user.lastActiveAt !== '—'
        ? `Hoạt động: ${user.lastActiveAt}`
        : 'Chưa ghi nhận hoạt động';

      editDisplayName.value = user.displayName || '';

      const lic = user.license || {};
      let statusClass = '';
      if (lic.status === 'lifetime') statusClass = 'lifetime';
      else if (lic.status === 'active') statusClass = 'primary';
      else if (lic.status === 'expired') statusClass = 'expired';
      detailPlanStatusPill.className = `pill ${statusClass}`;
      detailPlanStatusPill.textContent = lic.statusLabel || 'Chưa kích hoạt';

      if (lic.hasLicense) {
        const parts = [
          `Gói: <strong>${escapeHtml(lic.planLabel)}</strong>`,
          `Mã key: <code>${escapeHtml(lic.code || '—')}</code>`,
          `Kích hoạt: ${escapeHtml(lic.activatedAt || '—')}`,
          `Hết hạn: <strong>${escapeHtml(lic.expiresAt || '—')}</strong>`,
        ];
        detailLicenseMeta.innerHTML = parts.join(' • ');
      } else {
        detailLicenseMeta.textContent = 'Tài khoản chưa kích hoạt gói bản quyền (Free).';
      }

      editUserPlan.value = lic.plan || 'free';
      editUserExpiresDate.value = lic.expiresAtDateInput || '';
      updateTimedPlanUi(false);

      const st = user.streak || {};
      const act = user.activity || {};
      detailStreakSummaryPill.textContent = `${st.effectiveStreak || 0} ngày hiệu lực (hiện tại: ${st.currentStreak || 0})`;
      detailActivityMeta.innerHTML = [
        `Tổng ngày hoạt động: <strong>${Number(act.totalActiveDays || 0)}</strong>`,
        `Bài đã làm: <strong>${Number(act.totalCompletedExercises || 0)}</strong>`,
        `Đề thi thử: <strong>${Number(act.totalMockExams || 0)}</strong>`,
        `Thời gian học: <strong>${Number(act.totalStudyMinutes || 0)} phút</strong>`,
      ].join(' • ');

      editCurrentStreak.value = String(st.currentStreak ?? 0);
      editBestStreak.value = String(st.bestStreak ?? 0);
      editLastActiveDate.value = st.lastActiveDate || '';
      newPasswordInput.value = '';
      newPasswordInput.type = 'password';
      togglePasswordBtn.textContent = 'Hiện';
    }

    function renderMatchList(users) {
      userMatchList.innerHTML = '';
      if (!users || users.length <= 1) {
        userMatchList.style.display = 'none';
        return;
      }
      userMatchList.style.display = 'flex';
      users.forEach((u) => {
        const row = document.createElement('div');
        row.className = 'match-item';
        const lic = u.license || {};
        const st = u.streak || {};
        row.innerHTML = `
          <div>
            <div class="match-title">${escapeHtml(u.displayName)} ${u.isAdmin ? '<span class="pill primary">Admin</span>' : ''}</div>
            <div class="match-sub">${escapeHtml(u.username || u.email || u.uid)} • UID: ${escapeHtml(u.uid)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="pill ${lic.status === 'lifetime' ? 'lifetime' : lic.status === 'active' ? 'primary' : lic.status === 'expired' ? 'expired' : ''}">${escapeHtml(lic.planLabel || 'Chưa kích hoạt')}</span>
            <span class="pill">Streak: ${Number(st.currentStreak || 0)}</span>
            <button type="button" class="btn btn-secondary">Chọn</button>
          </div>
        `;
        row.addEventListener('click', () => {
          userMatchList.querySelectorAll('.match-item').forEach((el) => el.classList.remove('selected'));
          row.classList.add('selected');
          renderUserDetail(u);
        });
        userMatchList.appendChild(row);
      });
    }

    async function searchUsers() {
      const q = userSearchInput.value.trim();
      if (!q) {
        showUserError('Vui lòng nhập ID, username, tên hiển thị hoặc email để tra cứu.');
        userSearchInput.focus();
        return;
      }
      showUserError('');
      userSearchBtn.disabled = true;
      userSearchBtn.textContent = 'Đang tìm...';
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!data.ok) {
          throw new Error(data.error || 'Lỗi tra cứu tài khoản.');
        }
        const users = data.users || [];
        if (!users.length) {
          userMatchList.style.display = 'none';
          userDetailCard.style.display = 'none';
          currentUserRecord = null;
          showUserError('Không tìm thấy tài khoản khớp với ID/tên này');
          return;
        }
        if (users.length === 1) {
          userMatchList.style.display = 'none';
          renderUserDetail(users[0]);
        } else {
          renderMatchList(users);
          userDetailCard.style.display = 'none';
          currentUserRecord = null;
        }
      } catch (err) {
        showUserError(err.message);
      } finally {
        userSearchBtn.disabled = false;
        userSearchBtn.textContent = 'Tra cứu';
      }
    }

    userSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      searchUsers();
    });

    reloadUserBtn.addEventListener('click', async () => {
      if (!currentUserRecord?.uid) return;
      reloadUserBtn.disabled = true;
      showUserError('');
      try {
        const res = await fetch(`/api/users/${encodeURIComponent(currentUserRecord.uid)}`);
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Không tải lại được tài khoản.');
        renderUserDetail(data.user);
      } catch (err) {
        showUserError(err.message);
      } finally {
        reloadUserBtn.disabled = false;
      }
    });

    saveUserInfoBtn.addEventListener('click', async () => {
      if (!currentUserRecord?.uid) return;
      const cleanName = editDisplayName.value.trim();
      if (cleanName.length < 2 || cleanName.length > 50) {
        showUserError('Tên hiển thị cần từ 2 đến 50 ký tự.');
        editDisplayName.focus();
        return;
      }
      const plan = editUserPlan.value;
      const expiresDate = editUserExpiresDate.value.trim();
      if ((plan === '1m' || plan === '3m' || plan === '1y') && !expiresDate) {
        showUserError('Vui lòng chọn ngày hết hạn cho gói thời hạn.');
        editUserExpiresDate.focus();
        return;
      }
      const curStreak = parseInt(editCurrentStreak.value, 10);
      const bestStreak = parseInt(editBestStreak.value, 10);
      if (!Number.isInteger(curStreak) || curStreak < 0 || !Number.isInteger(bestStreak) || bestStreak < 0) {
        showUserError('Số ngày Streak phải là số nguyên >= 0.');
        return;
      }

      showUserError('');
      userSaveSuccess.classList.remove('show');
      saveUserInfoBtn.disabled = true;
      saveUserInfoBtn.textContent = 'Đang lưu...';
      try {
        const res = await fetch(`/api/users/${encodeURIComponent(currentUserRecord.uid)}/update`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            displayName: cleanName,
            plan,
            expiresDate: (plan === '1m' || plan === '3m' || plan === '1y') ? expiresDate : '',
            currentStreak: curStreak,
            bestStreak,
            lastActiveDate: editLastActiveDate.value.trim(),
          }),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Không thể lưu thông tin tài khoản.');
        renderUserDetail(data.user);
        userSaveSuccessText.textContent = `Đã lưu thay đổi cho ${data.user.displayName} lên Firebase!`;
        userSaveSuccess.classList.add('show');
      } catch (err) {
        showUserError(err.message);
      } finally {
        saveUserInfoBtn.disabled = false;
        saveUserInfoBtn.textContent = 'Lưu thay đổi thông tin';
      }
    });

    resetPasswordBtn.addEventListener('click', async () => {
      if (!currentUserRecord?.uid) return;
      const pw = newPasswordInput.value;
      if (!pw || pw.length < 6) {
        showUserError('Mật khẩu mới phải có ít nhất 6 ký tự.');
        newPasswordInput.focus();
        return;
      }
      const label = currentUserRecord.username || currentUserRecord.email || currentUserRecord.uid;
      if (!confirm(`Xác nhận đặt lại mật khẩu mới cho tài khoản "${label}"?`)) {
        return;
      }

      showUserError('');
      resetPasswordSuccess.classList.remove('show');
      resetPasswordBtn.disabled = true;
      resetPasswordBtn.textContent = 'Đang đặt lại...';
      try {
        const res = await fetch(`/api/users/${encodeURIComponent(currentUserRecord.uid)}/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newPassword: pw }),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Không thể đặt lại mật khẩu.');
        const accountId = data.username || data.email || currentUserRecord.uid;
        lastResetCredentialsText = `Tài khoản V-SAT: ${accountId}\nMật khẩu mới: ${pw}`;
        resetPasswordSuccessText.textContent = `Đã đặt lại mật khẩu mới cho "${accountId}" lúc ${data.updatedAt}.`;
        resetPasswordSuccess.classList.add('show');
      } catch (err) {
        showUserError(err.message);
      } finally {
        resetPasswordBtn.disabled = false;
        resetPasswordBtn.textContent = 'Đặt lại mật khẩu';
      }
    });

    (async () => {
      await loadStatus();
      await loadKeys();
    })();
  </script>
</body>
</html>
"""


def make_handler(client: FirebaseKeyClient):
    class KeyGenHandler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            # Giữ Terminal gọn gàng, không spam log từng request
            return

        def _send_json(self, status: int, payload: dict[str, Any]) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _send_html(self, html: str) -> None:
            body = html.encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _read_json_body(self) -> dict[str, Any] | None:
            try:
                content_len = int(self.headers.get("Content-Length", "0"))
                raw_body = self.rfile.read(content_len) if content_len > 0 else b"{}"
                data = json.loads(raw_body.decode("utf-8"))
                return data if isinstance(data, dict) else None
            except Exception:  # noqa: BLE001
                return None

        def do_GET(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            if parsed.path in ("/", "/index.html"):
                self._send_html(WEB_UI_HTML)
                return

            if parsed.path == "/api/status":
                self._send_json(HTTPStatus.OK, client.get_status())
                return

            if parsed.path == "/api/keys":
                try:
                    keys = client.list_keys()
                    self._send_json(HTTPStatus.OK, {"ok": True, "keys": keys})
                except Exception as exc:  # noqa: BLE001
                    self._send_json(
                        HTTPStatus.INTERNAL_SERVER_ERROR,
                        {"ok": False, "error": str(exc), "keys": []},
                    )
                return

            if parsed.path == "/api/users/search":
                qs = parse_qs(parsed.query)
                query = (qs.get("q") or [""])[0]
                try:
                    users = client.search_users(query)
                    self._send_json(HTTPStatus.OK, {"ok": True, "users": users})
                except ValueError as exc:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc), "users": []})
                except Exception as exc:  # noqa: BLE001
                    self._send_json(
                        HTTPStatus.INTERNAL_SERVER_ERROR,
                        {"ok": False, "error": str(exc), "users": []},
                    )
                return

            if parsed.path.startswith("/api/users/"):
                uid = unquote(parsed.path[len("/api/users/") :]).strip()
                if uid and "/" not in uid:
                    try:
                        user = client.get_user_by_uid(uid)
                        self._send_json(HTTPStatus.OK, {"ok": True, "user": user})
                    except LookupError as exc:
                        self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": str(exc)})
                    except ValueError as exc:
                        self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
                    except Exception as exc:  # noqa: BLE001
                        self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)})
                    return

            self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})

        def do_POST(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)

            if parsed.path.startswith("/api/users/") and parsed.path.endswith("/update"):
                uid = unquote(parsed.path[len("/api/users/") : -len("/update")]).strip()
                payload = self._read_json_body()
                if payload is None:
                    self._send_json(
                        HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Dữ liệu JSON không hợp lệ."}
                    )
                    return
                try:
                    updated_user = client.update_user_info(uid, payload)
                    self._send_json(HTTPStatus.OK, {"ok": True, "user": updated_user})
                except LookupError as exc:
                    self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": str(exc)})
                except ValueError as exc:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
                except Exception as exc:  # noqa: BLE001
                    self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)})
                return

            if parsed.path.startswith("/api/users/") and parsed.path.endswith("/reset-password"):
                uid = unquote(parsed.path[len("/api/users/") : -len("/reset-password")]).strip()
                payload = self._read_json_body()
                if payload is None:
                    self._send_json(
                        HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Dữ liệu JSON không hợp lệ."}
                    )
                    return
                try:
                    result = client.reset_user_password(uid, str(payload.get("newPassword") or ""))
                    self._send_json(HTTPStatus.OK, {"ok": True, **result})
                except LookupError as exc:
                    self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": str(exc)})
                except ValueError as exc:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
                except Exception as exc:  # noqa: BLE001
                    self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)})
                return

            if parsed.path != "/api/keys":
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
                return

            payload = self._read_json_body()
            if payload is None:
                self._send_json(
                    HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Dữ liệu JSON không hợp lệ."}
                )
                return

            plan_id = str(payload.get("plan") or "1m")
            try:
                quantity = int(payload.get("quantity", 1))
            except (TypeError, ValueError):
                quantity = 1
            note = str(payload.get("note") or "")
            is_tester = bool(payload.get("isTester", False)) or payload.get("mode") == "tester"

            if plan_id not in PLANS:
                self._send_json(
                    HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"Gói không hợp lệ: {plan_id}"}
                )
                return
            if quantity < 1 or quantity > 20:
                self._send_json(
                    HTTPStatus.BAD_REQUEST,
                    {"ok": False, "error": "Số lượng key mỗi lần tạo phải từ 1 đến 20."},
                )
                return

            unit_price: int | None = None
            if not is_tester:
                unit_price = parse_positive_vnd(payload.get("unitPrice"))
                if unit_price is None:
                    self._send_json(
                        HTTPStatus.BAD_REQUEST,
                        {
                            "ok": False,
                            "error": "Vui lòng nhập giá trị tiền hợp lệ để xuất key tính doanh thu",
                        },
                    )
                    return

            try:
                result = client.create_keys(
                    plan_id,
                    quantity,
                    note,
                    is_tester=is_tester,
                    unit_price=unit_price,
                )
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "ok": True,
                        "keys": result["keys"],
                        "isTester": result["isTester"],
                        "unitPrice": result["unitPrice"],
                        "revenueAdded": result["revenueAdded"],
                        "revenueTransactionId": result["revenueTransactionId"],
                    },
                )
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            except Exception as exc:  # noqa: BLE001
                self._send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)}
                )

        def do_DELETE(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            prefix = "/api/keys/"
            if not parsed.path.startswith(prefix):
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
                return

            key_code = unquote(parsed.path[len(prefix) :]).strip()
            try:
                deleted = client.delete_key(key_code)
                if not deleted:
                    self._send_json(
                        HTTPStatus.NOT_FOUND,
                        {"ok": False, "error": f"Không tìm thấy key {key_code} trên Firestore."},
                    )
                    return
                self._send_json(HTTPStatus.OK, {"ok": True, "deleted": key_code})
            except Exception as exc:  # noqa: BLE001
                self._send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)}
                )

    return KeyGenHandler


def bind_available_server(
    client: FirebaseKeyClient, host: str = DEFAULT_HOST, start_port: int = DEFAULT_PORT
) -> tuple[ThreadingHTTPServer, int]:
    handler_cls = make_handler(client)
    for port in range(start_port, start_port + 50):
        try:
            server = ThreadingHTTPServer((host, port), handler_cls)
            return server, port
        except OSError:
            continue
    raise RuntimeError(f"Không tìm thấy cổng trống bắt đầu từ {start_port}.")


def run_cli(args: argparse.Namespace) -> int:
    if args.plan not in PLANS:
        print(
            f"[Lỗi] Gói không hợp lệ: {args.plan}. Chọn: {', '.join(PLANS.keys())}",
            file=sys.stderr,
        )
        return 1

    if args.dry_run:
        plan_meta = PLANS[args.plan]
        print(f"[Dry-run] Sinh {args.count} key gói {plan_meta['planLabel']} (chưa đẩy lên Firebase):")
        for idx in range(args.count):
            code = generate_license_key()
            assert validate_key_code(code), f"Key không hợp lệ: {code}"
            print(f"  {idx + 1:02d}. {code}   ({format_key_groups(code)})")
        return 0

    is_tester = bool(getattr(args, "tester", False)) or not str(getattr(args, "price", "") or "").strip()
    parsed_price = None if is_tester else parse_positive_vnd(args.price)
    if not is_tester and parsed_price is None:
        print(
            "[Lỗi] Vui lòng nhập giá trị tiền hợp lệ để xuất key tính doanh thu.",
            file=sys.stderr,
        )
        return 1

    cred_path = args.service_account or str(DEFAULT_SERVICE_ACCOUNT)
    client = FirebaseKeyClient(cred_path)
    try:
        client.connect(cred_path)
        result = client.create_keys(
            args.plan,
            args.count,
            args.note or "",
            is_tester=is_tester,
            unit_price=parsed_price,
        )
    except Exception as exc:  # noqa: BLE001
        print(f"[Lỗi] {exc}", file=sys.stderr)
        return 1

    items = result["keys"]
    if result["isTester"]:
        print(f"Đã xuất {len(items)} key tester lên Firestore ({COLLECTION_NAME}, không tính doanh thu):")
    else:
        print(
            f"Đã xuất {len(items)} key thương mại lên Firestore ({COLLECTION_NAME}) & cộng +{format_vnd(result['revenueAdded'])} vào doanh thu:"
        )
    for idx, item in enumerate(items, start=1):
        code = item["code"]
        print(f"  {idx:02d}. {code}   ({format_key_groups(code)})  [{item['planLabel']}]")
    return 0


def run_web_ui(args: argparse.Namespace) -> int:
    cred_path = args.service_account or str(DEFAULT_SERVICE_ACCOUNT)
    client = FirebaseKeyClient(cred_path)

    server, port = bind_available_server(client, DEFAULT_HOST, args.port)
    url = f"http://{DEFAULT_HOST}:{port}"

    print("=" * 56)
    print("  V-SAT License Key Generator — Local Web UI")
    print(f"  Địa chỉ: {url}")
    print("  Nhấn Ctrl + C để dừng server.")
    print("=" * 56)

    if not args.no_browser:
        threading.Timer(0.35, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng server V-SAT License Key Generator.")
    finally:
        server.server_close()
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="V-SAT Practice License Key Generator")
    parser.add_argument("--cli", action="store_true", help="Chạy ở chế độ dòng lệnh (không mở Web UI)")
    parser.add_argument("--plan", choices=list(PLANS.keys()), default="1m", help="Gói bản quyền")
    parser.add_argument("--count", type=int, default=1, help="Số lượng key cần tạo (CLI)")
    parser.add_argument("--note", type=str, default="", help="Ghi chú tùy chọn (CLI)")
    parser.add_argument("--price", type=str, default="", help="Giá trị tiền VNĐ cho mỗi key thương mại (CLI)")
    parser.add_argument("--tester", action="store_true", help="Xuất key tester (không cộng doanh thu)")
    parser.add_argument("--service-account", type=str, default="", help="Đường dẫn file Service Account JSON")
    parser.add_argument("--dry-run", action="store_true", help="Chỉ sinh key kiểm thử, không đẩy lên Firebase")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Cổng chạy Web UI (mặc định 8765)")
    parser.add_argument("--no-browser", action="store_true", help="Không tự mở trình duyệt khi khởi chạy Web UI")
    args = parser.parse_args()

    if args.cli or args.dry_run:
        return run_cli(args)

    return run_web_ui(args)


if __name__ == "__main__":
    raise SystemExit(main())
