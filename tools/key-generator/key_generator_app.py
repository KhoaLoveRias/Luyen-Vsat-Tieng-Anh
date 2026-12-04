#!/usr/bin/env python3
"""
V-SAT Practice — License Key Generator (Local Web UI + CLI)
Tạo mã License Key 16 ký tự (8 chữ cái in hoa + 8 chữ số xáo trộn ngẫu nhiên)
và đẩy trực tiếp lên Firebase Firestore (collection `license_keys/{KEY_CODE}`).
"""

from __future__ import annotations

import argparse
import json
import secrets
import sys
import threading
import webbrowser
from datetime import datetime, timezone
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
    },
    "3m": {
        "plan": "3m",
        "planLabel": "3 tháng",
        "durationDays": 90,
        "isLifetime": False,
        "display": "3 tháng (90 ngày)",
    },
    "1y": {
        "plan": "1y",
        "planLabel": "1 năm",
        "durationDays": 365,
        "isLifetime": False,
        "display": "1 năm (365 ngày)",
    },
    "lifetime": {
        "plan": "lifetime",
        "planLabel": "Vĩnh viễn",
        "durationDays": None,
        "isLifetime": True,
        "display": "Vĩnh viễn",
    },
}

DEFAULT_SERVICE_ACCOUNT = Path(__file__).resolve().parent / "serviceAccountKey.json"
COLLECTION_NAME = "license_keys"
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8765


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
            return dt.astimezone().strftime("%d/%m/%Y %H:%M"), dt.timestamp()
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
                    },
                )
            )

        rows.sort(key=lambda item: item[0], reverse=True)
        return [item[1] for item in rows]

    def create_keys(self, plan_id: str, count: int, note: str = "") -> list[dict[str, Any]]:
        if self._db is None:
            self.connect()
        assert self._db is not None

        if plan_id not in PLANS:
            raise ValueError(f"Gói không hợp lệ: {plan_id}")
        if count < 1 or count > 200:
            raise ValueError("Số lượng key mỗi đợt phải từ 1 đến 200.")

        from firebase_admin import firestore

        plan_meta = PLANS[plan_id]
        clean_note = str(note or "").strip()
        created: list[dict[str, Any]] = []
        seen_in_batch: set[str] = set()
        now_str = datetime.now().strftime("%d/%m/%Y %H:%M")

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
                }
                doc_ref.set(payload)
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
                    }
                )
                break
            else:
                raise RuntimeError("Không thể sinh mã không trùng sau nhiều lần thử.")

        return created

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
      --primary: #1D4ED8;
      --primary-hover: #1E40AF;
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

      <button id="createBtn" type="button" class="btn btn-primary">
        Tạo Key &amp; Đẩy lên Firebase
      </button>
    </section>

    <!-- Khối 2: Kết quả Key vừa tạo -->
    <section id="resultCard" class="result-card" aria-live="polite">
      <div class="card-header" style="margin-bottom: 12px;">
        <div>
          <h2 class="card-title" style="color: #1E3A8A;">Key vừa tạo thành công</h2>
          <span class="card-sub">Đã lưu lên Firestore — bấm Copy để gửi cho người dùng</span>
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
              <th>Ngày tạo</th>
              <th>Ghi chú</th>
              <th style="text-align: right;">Thao tác</th>
            </tr>
          </thead>
          <tbody id="keysTableBody">
            <tr><td colspan="5" class="empty-state">Đang tải dữ liệu từ Firestore...</td></tr>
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
    const createBtn = document.getElementById('createBtn');
    const resultCard = document.getElementById('resultCard');
    const resultList = document.getElementById('resultList');
    const copyAllBtn = document.getElementById('copyAllBtn');
    const keyCountLabel = document.getElementById('keyCountLabel');
    const keysTableBody = document.getElementById('keysTableBody');
    const refreshBtn = document.getElementById('refreshBtn');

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
    });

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

    function renderCreatedKeys(keys) {
      lastCreatedKeys = keys || [];
      if (!lastCreatedKeys.length) {
        resultCard.classList.remove('show');
        return;
      }
      resultCard.classList.add('show');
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

        left.appendChild(codeEl);
        left.appendChild(badge);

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
            '<tr><td colspan="5" class="empty-state">Chưa có key nào đang chờ kích hoạt trên Firestore.</td></tr>';
          return;
        }

        keysTableBody.innerHTML = '';
        keys.forEach((item) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td class="mono-cell">${escapeHtml(item.code)}</td>
            <td><span class="pill ${item.isLifetime ? 'lifetime' : ''}">${escapeHtml(item.planLabel)}</span></td>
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
        keysTableBody.innerHTML = `<tr><td colspan="5" class="empty-state">${escapeHtml(err.message)}</td></tr>`;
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

    createBtn.addEventListener('click', async () => {
      const qty = Math.max(1, Math.min(20, parseInt(quantityInput.value, 10) || 1));
      quantityInput.value = String(qty);
      const note = noteInput.value.trim();

      createBtn.disabled = true;
      createBtn.textContent = 'Đang tạo & đẩy lên Firebase...';
      showError('');

      try {
        const res = await fetch('/api/keys', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan: selectedPlan, quantity: qty, note }),
        });
        const data = await res.json();
        if (!data.ok) {
          throw new Error(data.error || 'Không thể tạo key.');
        }
        renderCreatedKeys(data.keys || []);
        await loadKeys();
      } catch (err) {
        showError(err.message);
      } finally {
        createBtn.disabled = false;
        createBtn.textContent = 'Tạo Key & Đẩy lên Firebase';
      }
    });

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

            try:
                created = client.create_keys(plan_id, quantity, note)
                self._send_json(HTTPStatus.OK, {"ok": True, "keys": created})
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

    cred_path = args.service_account or str(DEFAULT_SERVICE_ACCOUNT)
    client = FirebaseKeyClient(cred_path)
    try:
        client.connect(cred_path)
        items = client.create_keys(args.plan, args.count, args.note or "")
    except Exception as exc:  # noqa: BLE001
        print(f"[Lỗi] {exc}", file=sys.stderr)
        return 1

    print(f"Đã đẩy thành công {len(items)} key lên Firestore ({COLLECTION_NAME}):")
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
