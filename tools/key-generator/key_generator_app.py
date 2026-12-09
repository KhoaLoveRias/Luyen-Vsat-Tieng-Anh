#!/usr/bin/env python3
"""
V-SAT Practice — License Key Generator (Local Web UI + CLI)
Tạo mã License Key 16 ký tự (8 chữ cái in hoa + 8 chữ số xáo trộn ngẫu nhiên)
và đẩy trực tiếp lên Firebase Firestore (collection `license_keys/{KEY_CODE}`).
"""

from __future__ import annotations

import argparse
import json
import re
import secrets
import sys
import threading
import webbrowser
from datetime import datetime, timedelta, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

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
VN_TZ = timezone(timedelta(hours=7))
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8765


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
  </style>
</head>
<body>
  <main class="container">
    <header class="header">
      <div class="title-group">
        <h1>V-SAT License Key Generator</h1>
        <p>Tạo mã 16 ký tự (8 chữ in hoa + 8 chữ số) và đồng bộ trực tiếp với Firebase Firestore</p>
      </div>
      <div id="statusBadge" class="status-badge">
        <span class="status-dot"></span>
        <span id="statusText">Đang kiểm tra Firebase...</span>
      </div>
    </header>

    <div id="errorBanner" class="alert-box" role="alert"></div>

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

            self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})

        def do_POST(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            if parsed.path != "/api/keys":
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
                return

            try:
                content_len = int(self.headers.get("Content-Length", "0"))
                raw_body = self.rfile.read(content_len) if content_len > 0 else b"{}"
                payload = json.loads(raw_body.decode("utf-8"))
            except Exception:  # noqa: BLE001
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
