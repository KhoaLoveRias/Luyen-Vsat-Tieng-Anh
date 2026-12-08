#!/usr/bin/env python3
"""Strict Schema v2.0, GDPT 2018 Chemistry, mhchem/LaTeX, SVG & Topic-Dispersion validator.

Usage:
    python3 scripts/chem_gen/validator.py
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

VALID_TF_ANSWERS = {"TRUE", "FALSE"}
VALID_MCQ_ANSWERS = ("A", "B", "C", "D")
VALID_MATCHING_ANSWERS = ("A", "B", "C", "D", "E", "F")
MAX_SVG_BYTES = 15 * 1024  # 15 KB

CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
UNINTERPOLATED_FSTR_RE = re.compile(r"\{(?:ce|fmt_tex|fmt_vn|fmt_signed_tex|fmt_num)\(")
PIPE_ANSWER_LEAK_RE = re.compile(
    r"(?:\|\s*[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b)"
    r"|(?:[a-dA-D1-4]\s*[).:\-–]\s*(?:True|False|T|F|Đúng|Sai|Đ|S)\b\s*\|)"
    r"|(?:\|\s*[1-4]\s*(?:[-–:]|→)\s*[A-F]\b)",
    re.IGNORECASE,
)
TABLE_HEADER_LEAK_RE = re.compile(
    r"(?:^|\n)\s*(?:Messages\s*/\s*Notices\s*/\s*Advertisements?|Statements(?:\s+(?:T\s+F|Đúng\s+Sai))?|Sentence\s+beginnings|Possible\s+endings)\s*(?:\n|$)",
    re.IGNORECASE,
)
MULTI_BULLET_TF_LEAK_RE = re.compile(
    r"(?:^|\n|\s)[•\-*]?\s*Ý\s*[234]\s*(?:[-–—:(]|\s+(?:TRUE|FALSE|ĐÚNG|SAI))",
    re.IGNORECASE,
)
MULTI_BULLET_MATCH_LEAK_RE = re.compile(
    r"(?:^|\n)\s*[•\-*]?\s*[234]\s*(?:[-–—→>]|\s)+\s*[A-F]\s*:",
    re.IGNORECASE,
)
GENERIC_FALLBACK_RE = re.compile(
    r"^(?:Đáp án chuẩn:\s*(?:TRUE|FALSE|ĐÚNG|SAI)|Đáp án đúng là\s+[A-D]|Ghép\s+[1-4]\s*[–-]\s*[A-F]|Nhận định\s+[1-4]\s+của\s+Câu)\b",
    re.IGNORECASE,
)
EXPLICIT_TF_RE = re.compile(
    r"^\s*(?:[-•*]\s*)?(?:Ý\s*[1-4]\s*[—–\-:]\s*)?(?:\*\*)?(TRUE|FALSE|ĐÚNG|SAI)\b(?:\s*\([TFĐS]\))?",
    re.IGNORECASE,
)
EXPLICIT_MCQ_RE = re.compile(
    r"^\s*(?:Đáp án(?:\s*đúng)?|Answer)\s*[:\-–—]?\s*([A-D])\b",
    re.IGNORECASE,
)
NAN_INF_NONE_RE = re.compile(
    r"(?:^|[^A-Za-zÀ-ỹ])(?:NaN|Infinity|-Infinity|None)(?:$|[^A-Za-zÀ-ỹ])"
)
SHORT_ANSWER_NUM_RE = re.compile(r"^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$")

# GDPT 2018 Chemistry Curriculum Filter:
# Strictly bans pre-2018 terms/constants while NOT false-flagging valid Vietnamese GDPT 2018 terms
# ("oxi hóa", "nhôm", "sắt", "đồng", "kẽm", "bạc").
FORBIDDEN_GDPT_2006_CHEM_RE = re.compile(
    r"(?:"
    r"\b22[,.]4\b"
    r"|\bđktc\b"
    r"|\baxit\b"
    r"|\bancol\b"
    r"|\bandehit\b"
    r"|\bxeton\b"
    r"|\bglixerol\b"
    r"|\bpolime\b"
    r"|\banilin\b"
    r"|\bglucozơ\b"
    r"|\bfructozơ\b"
    r"|\bsaccarozơ\b"
    r"|\bsaccharozơ\b"
    r"|\bmantozơ\b"
    r"|\bxenlulozơ\b"
    r"|\betyl\b"
    r"|\bmetyl\b"
    r"|\bnatri\b"
    r"|\bkali\b"
    r"|\bcanxi\b"
    r"|\bmagie\b"
    r"|\bhiđro\b"
    r"|\beste\b"
    r"|\blipit\b"
    r"|\bpeptit\b"
    r"|\bamin\b"
    r"|\bankan\b"
    r"|\banken\b"
    r"|\bankin\b"
    r"|\bbazơ\b"
    r"|\boxit\b"
    r"|\boxi\b"
    r"|\bnitơ\b"
    r"|\bcacbon\b"
    r")",
    re.IGNORECASE,
)


@dataclass
class ValidationIssue:
    rule: str
    location: str
    message: str


@dataclass
class ValidationReport:
    valid: bool = True
    errors: List[ValidationIssue] = field(default_factory=list)
    warnings: List[ValidationIssue] = field(default_factory=list)

    def add_error(self, rule: str, location: str, message: str) -> None:
        self.valid = False
        self.errors.append(ValidationIssue(rule=rule, location=location, message=message))

    def add_warning(self, rule: str, location: str, message: str) -> None:
        self.warnings.append(ValidationIssue(rule=rule, location=location, message=message))


def _check_ce_braces(report: ValidationReport, math_inner: str, location: str, field_name: str) -> None:
    """Verify every \\ce{...} inside math_inner has balanced curly braces."""
    idx = 0
    while True:
        pos = math_inner.find("\\ce{", idx)
        if pos == -1:
            break
        depth = 0
        j = pos + 3
        closed = False
        while j < len(math_inner):
            ch = math_inner[j]
            if ch == "\\" and j + 1 < len(math_inner):
                j += 2
                continue
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    closed = True
                    idx = j + 1
                    break
            j += 1
        if not closed:
            report.add_error(
                "UNBALANCED_MHCHEM_CE",
                location,
                f"{field_name} có lệnh \\ce{{...}} không đóng ngoặc nhọn hợp lệ: {math_inner}",
            )
            return
        ce_inner = math_inner[pos + 4 : j]
        if "$" in ce_inner:
            report.add_error(
                "DOLLAR_INSIDE_MHCHEM_CE",
                location,
                f"{field_name} chứa dấu `$` bên trong \\ce{{...}} (lỗi KaTeX mhchem): {ce_inner}",
            )


def _check_math_delimiters(report: ValidationReport, text: str, location: str, field_name: str) -> None:
    if "\\ce{" in text and "$" not in text:
        report.add_error(
            "RAW_MHCHEM_OUTSIDE_MATH",
            location,
            f"{field_name} chứa \\ce{{...}} nhưng không đặt trong dấu `$`.",
        )
        return
    if "$" not in text:
        return
    i = 0
    n = len(text)
    while i < n:
        if text[i] == "\\" and i + 1 < n and text[i + 1] == "$":
            i += 2
            continue
        if text[i] != "$":
            i += 1
            continue
        if i + 1 < n and text[i + 1] == "$":
            close = text.find("$$", i + 2)
            if close == -1:
                report.add_error(
                    "UNBALANCED_LATEX_DISPLAY",
                    location,
                    f"{field_name} có dấu `$$` mở nhưng không đóng.",
                )
                return
            inner = text[i + 2 : close]
            _check_ce_braces(report, inner, location, field_name)
            i = close + 2
        else:
            j = i + 1
            close = -1
            while j < n:
                if text[j] == "\\" and j + 1 < n:
                    j += 2
                    continue
                if text[j] == "\n":
                    break
                if text[j] == "$":
                    close = j
                    break
                j += 1
            if close == -1:
                report.add_error(
                    "UNBALANCED_LATEX_INLINE",
                    location,
                    f"{field_name} có dấu `$` mở nhưng không đóng trên cùng dòng.",
                )
                return
            inner = text[i + 1 : close]
            if not inner or inner[0].isspace() or inner[-1].isspace():
                report.add_error(
                    "MALFORMED_LATEX_INLINE",
                    location,
                    f"{field_name} chứa biểu thức inline `$...$` rỗng hoặc dư khoảng trắng ở biên.",
                )
            _check_ce_braces(report, inner, location, field_name)
            i = close + 1


def find_gdpt_2006_violations(text: str) -> List[str]:
    """Return list of forbidden pre-2018 Chemistry terms in `text`, allowing valid 'oxi hóa'."""
    violations: List[str] = []
    for m in FORBIDDEN_GDPT_2006_CHEM_RE.finditer(text):
        tok = m.group(0)
        if tok.lower() == "oxi":
            tail = text[m.end() : m.end() + 6].lower()
            if tail.startswith(" hóa") or tail.startswith(" hoa"):
                continue
        violations.append(tok)
    return violations


def _check_text_cleanliness(
    report: ValidationReport,
    value: Any,
    location: str,
    field_name: str,
    check_multi_tf: bool = False,
    check_multi_match: bool = False,
) -> None:
    if value is None:
        return
    s = str(value)
    if not s.strip():
        return
    if CONTROL_CHAR_RE.search(s):
        report.add_error("CONTROL_CHAR_LEAK", location, f"{field_name} chứa ký tự điều khiển.")
    if UNINTERPOLATED_FSTR_RE.search(s):
        report.add_error("UNINTERPOLATED_FSTRING", location, f"{field_name} chứa biểu thức f-string chưa nội suy.")
    if PIPE_ANSWER_LEAK_RE.search(s):
        report.add_error("PIPE_ANSWER_LEAK", location, f"{field_name} rò rỉ bảng đáp án dạng pipe.")
    if TABLE_HEADER_LEAK_RE.search(s):
        report.add_error("TABLE_HEADER_LEAK", location, f"{field_name} chứa tiêu đề bảng rác.")
    if NAN_INF_NONE_RE.search(s):
        report.add_error("NAN_INF_NONE_LEAK", location, f"{field_name} chứa NaN, Infinity hoặc None.")
    violations = find_gdpt_2006_violations(s)
    if violations:
        report.add_error(
            "GDPT_2018_CHEM_VIOLATION",
            location,
            f"{field_name} chứa danh pháp/kiến thức cũ trước GDPT 2018 ({violations[0]!r}).",
        )
    if check_multi_tf and MULTI_BULLET_TF_LEAK_RE.search(s):
        report.add_error("MULTI_EXPLANATION_DUMP", location, f"{field_name} bị dồn nhiều ý.")
    if check_multi_match and MULTI_BULLET_MATCH_LEAK_RE.search(s):
        report.add_error("MULTI_MATCH_DUMP", location, f"{field_name} bị dồn nhiều cặp ghép.")
    _check_math_delimiters(report, s, location, field_name)


def _validate_svg_file(
    report: ValidationReport, img_path: str, location: str, public_root: Optional[Path]
) -> None:
    if not isinstance(img_path, str) or not img_path.strip():
        report.add_error("INVALID_IMAGE_FORMAT", location, "Trường image phải là chuỗi không rỗng.")
        return
    if not img_path.lower().endswith(".svg"):
        report.add_warning("NON_SVG_IMAGE", location, f"Ảnh '{img_path}' không phải định dạng .svg.")
    if public_root is None:
        return
    resolved = public_root / img_path.lstrip("/")
    if not resolved.exists():
        report.add_error("MISSING_SVG_ASSET", location, f"Không tìm thấy tệp ảnh '{img_path}' tại {resolved}.")
        return
    size_bytes = resolved.stat().st_size
    if size_bytes == 0:
        report.add_error("EMPTY_SVG_ASSET", location, f"Tệp SVG '{img_path}' rỗng (0 byte).")
        return
    if size_bytes > MAX_SVG_BYTES:
        report.add_error(
            "SVG_TOO_LARGE",
            location,
            f"Tệp SVG '{img_path}' nặng {size_bytes} bytes (> {MAX_SVG_BYTES} bytes).",
        )
    try:
        raw = resolved.read_text(encoding="utf-8")
        root = ET.fromstring(raw)
        if not root.tag.endswith("svg"):
            report.add_error("INVALID_SVG_ROOT", location, f"Tệp '{img_path}' không có thẻ gốc <svg>.")
    except ET.ParseError as exc:
        report.add_error("INVALID_SVG_XML", location, f"Tệp '{img_path}' lỗi cú pháp XML: {exc}")


def _validate_media_and_tables(
    report: ValidationReport, obj: Dict[str, Any], location: str, public_root: Optional[Path]
) -> None:
    if obj.get("image") is not None:
        _validate_svg_file(report, obj["image"], location, public_root)
    if obj.get("imageCaption") is not None:
        if not isinstance(obj["imageCaption"], str):
            report.add_error("INVALID_IMAGE_CAPTION", location, "imageCaption phải là chuỗi.")
        else:
            _check_text_cleanliness(report, obj["imageCaption"], location, "imageCaption")
    if obj.get("images") is not None:
        imgs = obj["images"]
        if not isinstance(imgs, list):
            report.add_error("INVALID_IMAGES_FORMAT", location, "images phải là mảng.")
        else:
            for i_idx, im in enumerate(imgs, start=1):
                if not isinstance(im, dict) or not isinstance(im.get("url"), str):
                    report.add_error("INVALID_IMAGES_FORMAT", f"{location} • Ảnh {i_idx}", "Mỗi phần tử images phải có url.")
                else:
                    _validate_svg_file(report, im["url"], f"{location} • Ảnh {i_idx}", public_root)
                    if im.get("caption"):
                        _check_text_cleanliness(report, im["caption"], f"{location} • Ảnh {i_idx}", "images.caption")
    if obj.get("tables") is not None:
        tables = obj["tables"]
        if not isinstance(tables, list):
            report.add_error("INVALID_TABLES_FORMAT", location, "tables phải là mảng.")
            return
        for t_idx, tbl in enumerate(tables, start=1):
            t_loc = f"{location} • Bảng {t_idx}"
            if not isinstance(tbl, dict):
                report.add_error("INVALID_TABLES_FORMAT", t_loc, "Phần tử bảng phải là dict.")
                continue
            headers = tbl.get("headers")
            rows = tbl.get("rows")
            if not isinstance(headers, list) or len(headers) == 0:
                report.add_error("INVALID_TABLES_FORMAT", t_loc, "headers phải là mảng không rỗng.")
                continue
            if not isinstance(rows, list) or len(rows) == 0:
                report.add_error("INVALID_TABLES_FORMAT", t_loc, "rows phải là mảng không rỗng.")
                continue
            if tbl.get("title") is not None:
                _check_text_cleanliness(report, tbl["title"], t_loc, "tables.title")
            for h in headers:
                _check_text_cleanliness(report, h, t_loc, "tables.headers")
            for r_idx, row in enumerate(rows, start=1):
                if not isinstance(row, list) or len(row) != len(headers):
                    report.add_error(
                        "INVALID_TABLES_FORMAT",
                        f"{t_loc} • Dòng {r_idx}",
                        "Số cột trong row phải khớp headers.",
                    )
                else:
                    for cell in row:
                        _check_text_cleanliness(report, cell, f"{t_loc} • Dòng {r_idx}", "tables.rows")


def validate_exam_dict(exam: Dict[str, Any], public_root: Optional[Path] = None) -> ValidationReport:
    report = ValidationReport()
    if not isinstance(exam, dict):
        report.add_error("INVALID_ROOT", "exam", "Dữ liệu đề thi phải là JSON object.")
        return report

    if exam.get("schemaVersion") != "2.0":
        report.add_error("INVALID_SCHEMA_VERSION", "meta", "schemaVersion phải là '2.0'.")
    if exam.get("subjectId") != "chemistry":
        report.add_error("INVALID_SUBJECT_ID", "meta", f"subjectId phải là 'chemistry', nhận '{exam.get('subjectId')}'.")
    if exam.get("subjectSlug") != "hoa-hoc":
        report.add_error("INVALID_SUBJECT_SLUG", "meta", f"subjectSlug phải là 'hoa-hoc', nhận '{exam.get('subjectSlug')}'.")
    if exam.get("durationSeconds") != 3600:
        report.add_error("INVALID_DURATION", "meta", f"durationSeconds môn Hóa học phải là 3600 (60 phút), nhận {exam.get('durationSeconds')}.")
    if exam.get("totalQuestions") != 25:
        report.add_error("INVALID_TOTAL_QUESTIONS", "meta", f"totalQuestions phải là 25, nhận {exam.get('totalQuestions')}.")

    parts = exam.get("parts")
    if not isinstance(parts, dict):
        report.add_error("MISSING_PARTS", "parts", "Thiếu trường parts.")
        return report

    seen_ids: Set[str] = set()

    def check_unique_id(val: Any, loc: str) -> None:
        if not val or not str(val).strip():
            report.add_error("MISSING_ID", loc, "Thiếu id.")
            return
        key = str(val).strip()
        if key in seen_ids:
            report.add_error("DUPLICATE_ID", loc, f"Trùng id '{key}'.")
        seen_ids.add(key)

    # Part 1: 9 T/F questions x 4 statements
    p1 = parts.get("part1", [])
    if not isinstance(p1, list) or len(p1) != 9:
        report.add_error("INVALID_PART1_COUNT", "Part 1", f"Part 1 phải có đúng 9 câu, nhận {len(p1) if isinstance(p1, list) else 'invalid'}.")
    else:
        for idx, item in enumerate(p1, start=1):
            loc = f"Part 1 Câu {idx}"
            check_unique_id(item.get("id"), loc)
            if item.get("number") != idx:
                report.add_error("INVALID_Q_NUMBER", loc, f"number phải là {idx}, nhận {item.get('number')}.")
            _validate_media_and_tables(report, item, loc, public_root)
            _check_text_cleanliness(report, item.get("title"), loc, "title")
            content = str(item.get("content") or "").strip()
            if not content:
                report.add_error("EMPTY_CONTENT", loc, "Thiếu content.")
            else:
                _check_text_cleanliness(report, content, loc, "content")

            stmts = item.get("statements", [])
            if not isinstance(stmts, list) or len(stmts) != 4:
                report.add_error("INVALID_STATEMENT_COUNT", loc, f"Phải có đúng 4 nhận định, nhận {len(stmts) if isinstance(stmts, list) else 'invalid'}.")
                continue
            n_true = 0
            for s_idx, st in enumerate(stmts, start=1):
                s_loc = f"{loc} • Ý {s_idx}"
                _check_text_cleanliness(report, st.get("text"), s_loc, "text")
                ans = st.get("correctAnswer")
                if ans not in VALID_TF_ANSWERS:
                    report.add_error("INVALID_TF_ANSWER", s_loc, f"correctAnswer không hợp lệ: {ans}")
                elif ans == "TRUE":
                    n_true += 1
                exp = str(st.get("explanationVi") or "").strip()
                if not exp:
                    report.add_error("MISSING_EXPLANATION", s_loc, "Thiếu explanationVi.")
                else:
                    if GENERIC_FALLBACK_RE.search(exp):
                        report.add_error("GENERIC_EXPLANATION", s_loc, "explanationVi dùng chuỗi fallback mặc định.")
                    _check_text_cleanliness(report, exp, s_loc, "explanationVi", check_multi_tf=(s_idx == 1))
                    m_tf = EXPLICIT_TF_RE.match(exp)
                    if m_tf:
                        tok = m_tf.group(1).lower()
                        exp_ans = "TRUE" if tok in ("true", "đúng") else "FALSE"
                        if ans and exp_ans != ans:
                            report.add_error("ANSWER_EXPLANATION_MISMATCH", s_loc, f"correctAnswer={ans} nhưng explanationVi ghi {exp_ans}.")
            if n_true in (0, 4):
                report.add_error(
                    "EXTREME_TF_PATTERN",
                    loc,
                    f"Câu Part 1 không được toàn Đúng (4Đ-0S) hoặc toàn Sai (0Đ-4S), hiện có {n_true}Đ-{4 - n_true}S.",
                )

    # Part 2: 2 clusters x 3 MCQs
    p2 = parts.get("part2", [])
    if not isinstance(p2, list) or len(p2) != 2:
        report.add_error("INVALID_PART2_CLUSTER_COUNT", "Part 2", f"Part 2 phải có đúng 2 cụm, nhận {len(p2) if isinstance(p2, list) else 'invalid'}.")
    else:
        expected_q = 10
        for c_idx, cluster in enumerate(p2, start=1):
            c_loc = f"Part 2 Cụm {c_idx}"
            check_unique_id(cluster.get("id"), c_loc)
            _validate_media_and_tables(report, cluster, c_loc, public_root)
            _check_text_cleanliness(report, cluster.get("title"), c_loc, "title")
            _check_text_cleanliness(report, cluster.get("instruction"), c_loc, "instruction")
            for p_idx, para in enumerate(cluster.get("paragraphs", []), start=1):
                _check_text_cleanliness(report, para, f"{c_loc} • Đoạn {p_idx}", "paragraphs")
            mcqs = cluster.get("mcq", [])
            if not isinstance(mcqs, list) or len(mcqs) != 3:
                report.add_error("INVALID_PART2_MCQ_COUNT", c_loc, f"Mỗi cụm Part 2 phải có 3 câu MCQ, nhận {len(mcqs) if isinstance(mcqs, list) else 'invalid'}.")
                continue
            for q in mcqs:
                q_loc = f"{c_loc} Câu {expected_q}"
                check_unique_id(q.get("id"), q_loc)
                if q.get("number") != expected_q:
                    report.add_error("INVALID_Q_NUMBER", q_loc, f"number phải là {expected_q}, nhận {q.get('number')}.")
                expected_q += 1
                _validate_media_and_tables(report, q, q_loc, public_root)
                _check_text_cleanliness(report, q.get("question"), q_loc, "question")
                opts = q.get("options", {})
                opt_vals = []
                for k in VALID_MCQ_ANSWERS:
                    val = str(opts.get(k) or "").strip()
                    if not val:
                        report.add_error("EMPTY_MCQ_OPTION", f"{q_loc} • {k}", f"Thiếu phương án {k}.")
                    else:
                        _check_text_cleanliness(report, val, f"{q_loc} • {k}", f"options.{k}")
                        opt_vals.append(val)
                if len(set(opt_vals)) != 4:
                    report.add_error("DUPLICATE_MCQ_OPTIONS", q_loc, f"Trùng lặp phương án ở {q_loc}: {opt_vals}")
                ans = q.get("correctAnswer")
                if ans not in VALID_MCQ_ANSWERS:
                    report.add_error("INVALID_MCQ_ANSWER", q_loc, f"correctAnswer không hợp lệ: {ans}")
                exp = str(q.get("explanationVi") or "").strip()
                if not exp:
                    report.add_error("MISSING_EXPLANATION", q_loc, "Thiếu explanationVi.")
                else:
                    _check_text_cleanliness(report, exp, q_loc, "explanationVi")
                    m_mcq = EXPLICIT_MCQ_RE.match(exp)
                    if m_mcq and ans and m_mcq.group(1).upper() != ans:
                        report.add_error("ANSWER_EXPLANATION_MISMATCH", q_loc, f"correctAnswer={ans} nhưng explanationVi ghi {m_mcq.group(1)}.")

    # Part 3: 5 Matching 4x6 questions (Q16-Q20)
    p3 = parts.get("part3", [])
    if not isinstance(p3, list) or len(p3) != 5:
        report.add_error("INVALID_PART3_COUNT", "Part 3", f"Part 3 phải có đúng 5 câu, nhận {len(p3) if isinstance(p3, list) else 'invalid'}.")
    else:
        for idx, item in enumerate(p3, start=16):
            loc = f"Part 3 Câu {idx}"
            check_unique_id(item.get("id"), loc)
            if item.get("number") != idx:
                report.add_error("INVALID_Q_NUMBER", loc, f"number phải là {idx}, nhận {item.get('number')}.")
            _validate_media_and_tables(report, item, loc, public_root)
            _check_text_cleanliness(report, item.get("instruction"), loc, "instruction")
            _check_text_cleanliness(report, item.get("distractors"), loc, "distractors")
            prompts = item.get("prompts", [])
            if not isinstance(prompts, list) or len(prompts) != 4:
                report.add_error("INVALID_MATCHING_PROMPTS", loc, "Phải có đúng 4 ý cột trái.")
            else:
                used = set()
                for p_idx, pr in enumerate(prompts, start=1):
                    p_loc = f"{loc} • Cặp {p_idx}"
                    _check_text_cleanliness(report, pr.get("text"), p_loc, "text")
                    ans = pr.get("correctAnswer")
                    if ans not in VALID_MATCHING_ANSWERS:
                        report.add_error("INVALID_MATCHING_ANSWER", p_loc, f"Đáp án ghép không hợp lệ: {ans}")
                    elif ans in used:
                        report.add_error("DUPLICATE_MATCHING_ANSWER", p_loc, f"Trùng đáp án ghép '{ans}'.")
                    else:
                        used.add(ans)
                    exp = str(pr.get("explanationVi") or "").strip()
                    if not exp:
                        report.add_error("MISSING_EXPLANATION", p_loc, "Thiếu explanationVi.")
                    else:
                        _check_text_cleanliness(report, exp, p_loc, "explanationVi", check_multi_match=(p_idx == 1))
            opts = item.get("options", {})
            opt_vals = []
            for k in VALID_MATCHING_ANSWERS:
                val = str(opts.get(k) or "").strip()
                if not val:
                    report.add_error("EMPTY_MATCHING_OPTION", f"{loc} • {k}", f"Thiếu phương án cột phải {k}.")
                else:
                    _check_text_cleanliness(report, val, f"{loc} • {k}", f"options.{k}")
                    opt_vals.append(val)
            if len(set(opt_vals)) != 6:
                report.add_error("DUPLICATE_MATCHING_OPTIONS", loc, f"Trùng phương án cột phải ở {loc}: {opt_vals}")

    # Part 4: 1 short-answer group with 5 blanks (Q21-Q25)
    p4 = parts.get("part4", [])
    if not isinstance(p4, list) or len(p4) != 1 or p4[0].get("type") != "short-answer":
        report.add_error("INVALID_PART4", "Part 4", "Part 4 phải có đúng 1 nhóm type='short-answer'.")
    else:
        grp = p4[0]
        check_unique_id(grp.get("id"), "Part 4")
        blanks = grp.get("blanks", [])
        if not isinstance(blanks, list) or len(blanks) != 5:
            report.add_error("INVALID_PART4_BLANKS", "Part 4", f"Part 4 phải có đúng 5 câu trả lời ngắn, nhận {len(blanks) if isinstance(blanks, list) else 'invalid'}.")
        else:
            for idx, b in enumerate(blanks, start=21):
                b_loc = f"Part 4 Câu {idx}"
                if b.get("number") != idx:
                    report.add_error("INVALID_Q_NUMBER", b_loc, f"number phải là {idx}, nhận {b.get('number')}.")
                _validate_media_and_tables(report, b, b_loc, public_root)
                _check_text_cleanliness(report, b.get("prompt"), b_loc, "prompt")
                canon = str(b.get("correctAnswer") or "").strip()
                if not SHORT_ANSWER_NUM_RE.match(canon):
                    report.add_error("NON_NUMERIC_SHORT_ANSWER", b_loc, f"correctAnswer '{canon}' không hợp lệ với shortAnswerGrader.")
                exp = str(b.get("explanationVi") or "").strip()
                if not exp:
                    report.add_error("MISSING_EXPLANATION", b_loc, "Thiếu explanationVi.")
                else:
                    _check_text_cleanliness(report, exp, b_loc, "explanationVi")

    return report


# ---------------------------------------------------------------------------
# Semantic Topic Classifiers (for Position Dispersion Audit)
# ---------------------------------------------------------------------------
def classify_part1_topic(item: Dict[str, Any]) -> str:
    title = str(item.get("title", "")).lower()
    t = f"{title} {item.get('content', '')}".lower()
    if "polymer" in title or "tơ sợi" in title or "cao su" in title:
        return "polymer"
    if "solvay" in title or "độ tan" in title:
        return "solvay_solubility"
    if "pin điện hóa" in title or "galvani" in title:
        return "galvanic_cell"
    if "điện phân" in title:
        return "electrolysis"
    if "phức chất" in title or "nguyên tố chuyển tiếp" in title:
        return "transition_complex"
    if "xà phòng hóa" in title or "ester đơn chức" in title:
        return "ester_lipid"
    if "glucose" in title or "tráng bạc" in title or "polysaccharide" in title or "cellulose" in title:
        return "carbohydrate"
    if "aniline" in title or "arylamine" in title:
        return "amine"
    if "peptide" in title or "protein" in title or "enzyme" in title or "amino acid" in title:
        return "amino_peptide_protein"
    if "cân bằng hóa học" in title or "thang đo ph" in title:
        return "chem_equilibrium_ph"
    if "enthalpy" in title:
        return "thermochemistry_kinetics"
    if "kim loại kiềm" in title or "nước cứng" in title or "hợp chất sodium" in title:
        return "alkali_alkaline"
    if "so sánh phản ứng của" in title or "h₂so₄ đặc" in title or "h2so4" in t:
        return "metal_experiment"
    if "ăn mòn điện hóa" in title or "tính chất vật lí" in title or "nguyên tắc tách kim loại" in title:
        return "metal_general"
    return "unknown"


def classify_part2_cluster(cluster: Dict[str, Any]) -> Tuple[str, str]:
    """Return (group_label 'A'|'B', cluster_topic_id)."""
    t = f"{cluster.get('title', '')}".lower()
    if "phổ ir" in t or "phổ ms" in t:
        return "A", "ir_ms_organic"
    if "ăn mòn điện hóa" in t or "phản ứng thế" in t:
        return "A", "electrochem_corrosion_exp"
    if "xà phòng hóa" in t:
        return "A", "ester_lipid_saponification"
    if "haber" in t or "tiếp xúc" in t:
        return "A", "industrial_equilibrium"
    if "lò nung vôi" in t:
        return "B", "lime_kiln"
    if "bể bơi" in t:
        return "B", "pool_brine_electrolysis"
    if "bauxite" in t or "luyện gang" in t:
        return "B", "al_steel_metallurgy"
    if "phân bón" in t or "nước cứng" in t:
        return "B", "hard_water_npk"
    return "?", "unknown"


def classify_part3_topic(item: Dict[str, Any]) -> str:
    t = f"{item.get('instruction', '')}".lower()
    if "van der waals" in t or "liên kết hydrogen" in t:
        return "p3_intermolecular"
    if "tách biệt" in t or "van 't hoff" in t:
        return "p3_separation_kinetics"
    if "ester hóa" in t:
        return "p3_esterification"
    if "xà phòng hóa" in t:
        return "p3_fat_saponification"
    if "lên men" in t or "tinh bột" in t:
        return "p3_fermentation_carb"
    if "aniline" in t or "amino acid" in t:
        return "p3_amine_amino"
    if "polymer" in t or "tơ sợi" in t:
        return "p3_polymer_fiber"
    if "điện phân nóng chảy" in t:
        return "p3_al2o3_electrolysis"
    if "nhiệt nhôm" in t or "hợp kim" in t:
        return "p3_thermite_alloy"
    if "nước cứng" in t:
        return "p3_hard_water"
    if "phèn chua" in t or "tính chất vật lí" in t:
        return "p3_alum_metal_props"
    return "unknown"


def classify_part4_topic(blank: Dict[str, Any]) -> str:
    t = f"{blank.get('prompt', '')}".lower()
    if "chuẩn độ" in t:
        return "p4_titration"
    if "pin galvani" in t:
        return "p4_galvanic_emf"
    if "điện phân" in t or "faraday" in t:
        return "p4_faraday"
    if "nhiệt hóa học" in t or "enthalpy" in t or "năng lượng liên kết" in t or "than chì (graphite)" in t:
        return "p4_thermochemistry"
    if "chia hỗn hợp x gồm" in t:
        return "p4_alloy_metal"
    if "hằng số cân bằng" in t or "bón thúc" in t:
        return "p4_equil_fertilizer"
    if "nước muối sinh lí" in t or "lên men" in t:
        return "p4_solution_ferment"
    if "bánh xà phòng" in t or "phản ứng ester hóa" in t:
        return "p4_ester_lipid_calc"
    if "có bao nhiêu" in t or "thuyết liên kết hóa trị" in t or "đồng phân cấu tạo" in t:
        return "p4_counting_vb"
    return "unknown"


def _collect_referenced_svgs(exam: Dict[str, Any]) -> Set[str]:
    refs: Set[str] = set()

    def scan(obj: Any) -> None:
        if isinstance(obj, dict):
            img = obj.get("image")
            if isinstance(img, str) and img.endswith(".svg"):
                refs.add(Path(img).name)
            imgs = obj.get("images")
            if isinstance(imgs, list):
                for im in imgs:
                    if isinstance(im, dict) and isinstance(im.get("url"), str) and im["url"].endswith(".svg"):
                        refs.add(Path(im["url"]).name)
            for v in obj.values():
                scan(v)
        elif isinstance(obj, list):
            for it in obj:
                scan(it)

    scan(exam)
    return refs


def validate_exam_corpus(
    exams: Sequence[Tuple[str, Dict[str, Any]]],
    assets_dir: Optional[Path] = None,
) -> Tuple[ValidationReport, Dict[str, Any]]:
    report = ValidationReport()
    referenced_svgs: Set[str] = set()
    tf_counts: Counter = Counter()
    tf_patterns: Counter = Counter()
    mcq_dist: Counter = Counter()

    seen_exam_ids: Set[str] = set()
    seen_p1: Dict[Tuple[Any, ...], str] = {}
    seen_p2: Dict[Tuple[Any, ...], str] = {}
    seen_p3: Dict[Tuple[Any, ...], str] = {}
    seen_p4: Dict[Tuple[Any, ...], str] = {}

    # Position dispersion trackers
    p1_pos_topics: Dict[int, Counter] = defaultdict(Counter)
    p2_slot1_groups: Counter = Counter()
    p2_topic_counts: Counter = Counter()
    p3_pos_topics: Dict[int, Counter] = defaultdict(Counter)
    p4_pos_topics: Dict[int, Counter] = defaultdict(Counter)

    for fname, exam in exams:
        eid = str(exam.get("id", ""))
        if eid in seen_exam_ids:
            report.add_error("DUPLICATE_EXAM_ID", fname, f"Trùng ID đề '{eid}'.")
        seen_exam_ids.add(eid)
        referenced_svgs |= _collect_referenced_svgs(exam)

        # Part 1
        exam_p1_topics: Set[str] = set()
        for item in exam.get("parts", {}).get("part1", []):
            qnum = int(item.get("number", 0))
            topic = classify_part1_topic(item)
            if topic == "unknown":
                report.add_error("UNKNOWN_PART1_TOPIC", f"{fname} • Câu {qnum}", f"Không phân loại được chuyên đề Part 1: {item.get('title')}")
            if topic in exam_p1_topics:
                report.add_error("DUPLICATE_PART1_TOPIC_IN_EXAM", f"{fname} • Câu {qnum}", f"Lặp chuyên đề '{topic}' trong cùng 1 đề.")
            exam_p1_topics.add(topic)
            p1_pos_topics[qnum][topic] += 1

            t_num = sum(1 for st in item.get("statements", []) if st.get("correctAnswer") == "TRUE")
            f_num = len(item.get("statements", [])) - t_num
            tf_counts["TRUE"] += t_num
            tf_counts["FALSE"] += f_num
            tf_patterns[f"{t_num}Đ-{f_num}S"] += 1

            fp1 = (
                str(item.get("content", "")).strip(),
                tuple(sorted(str(st.get("text", "")).strip() for st in item.get("statements", []))),
            )
            if fp1 in seen_p1:
                report.add_error("DUPLICATE_PART1_QUESTION", f"{fname} • Câu {qnum}", f"Trùng nguyên văn câu Part 1 với {seen_p1[fp1]}.")
            else:
                seen_p1[fp1] = f"{fname} • Câu {qnum}"

        # Part 2
        p2_clusters = exam.get("parts", {}).get("part2", [])
        exam_p2_groups: Set[str] = set()
        for c_idx, c in enumerate(p2_clusters, start=1):
            grp_lbl, c_topic = classify_part2_cluster(c)
            if c_topic == "unknown":
                report.add_error("UNKNOWN_PART2_TOPIC", f"{fname} • Cụm {c_idx}", f"Không phân loại được cụm Part 2: {c.get('title')}")
            exam_p2_groups.add(grp_lbl)
            p2_topic_counts[c_topic] += 1
            if c_idx == 1:
                p2_slot1_groups[grp_lbl] += 1

            fp2 = (
                tuple(str(p).strip() for p in c.get("paragraphs", [])),
                tuple(sorted(str(q.get("question", "")).strip() for q in c.get("mcq", []))),
            )
            if fp2 in seen_p2:
                report.add_error("DUPLICATE_PART2_CLUSTER", f"{fname} • Cụm {c_idx}", f"Trùng nguyên văn cụm Part 2 với {seen_p2[fp2]}.")
            else:
                seen_p2[fp2] = f"{fname} • Cụm {c_idx}"

            for q in c.get("mcq", []):
                mcq_dist[q.get("correctAnswer", "?")] += 1
        if len(p2_clusters) == 2 and exam_p2_groups != {"A", "B"}:
            report.add_error("IMBALANCED_PART2_PAIR", fname, f"Part 2 phải gồm 1 cụm Nhóm A và 1 cụm Nhóm B, nhận {exam_p2_groups}.")

        # Part 3
        exam_p3_topics: Set[str] = set()
        for item in exam.get("parts", {}).get("part3", []):
            qnum = int(item.get("number", 0))
            topic = classify_part3_topic(item)
            if topic == "unknown":
                report.add_error("UNKNOWN_PART3_TOPIC", f"{fname} • Câu {qnum}", f"Không phân loại được chuyên đề Part 3: {item.get('instruction')}")
            if topic in exam_p3_topics:
                report.add_error("DUPLICATE_PART3_TOPIC_IN_EXAM", f"{fname} • Câu {qnum}", f"Lặp chuyên đề '{topic}' trong cùng 1 đề.")
            exam_p3_topics.add(topic)
            p3_pos_topics[qnum][topic] += 1

            fp3 = (
                str(item.get("instruction", "")).strip(),
                tuple(sorted(str(p.get("text", "")).strip() for p in item.get("prompts", []))),
            )
            if fp3 in seen_p3:
                report.add_error("DUPLICATE_PART3_QUESTION", f"{fname} • Câu {qnum}", f"Trùng nguyên văn câu Part 3 với {seen_p3[fp3]}.")
            else:
                seen_p3[fp3] = f"{fname} • Câu {qnum}"

        # Part 4
        exam_p4_topics: Set[str] = set()
        for grp in exam.get("parts", {}).get("part4", []):
            for b in grp.get("blanks", []):
                qnum = int(b.get("number", 0))
                topic = classify_part4_topic(b)
                if topic == "unknown":
                    report.add_error("UNKNOWN_PART4_TOPIC", f"{fname} • Câu {qnum}", f"Không phân loại được dạng toán Part 4: {b.get('prompt', '')[:80]}")
                if topic in exam_p4_topics:
                    report.add_error("DUPLICATE_PART4_TOPIC_IN_EXAM", f"{fname} • Câu {qnum}", f"Lặp dạng toán '{topic}' trong cùng 1 đề.")
                exam_p4_topics.add(topic)
                p4_pos_topics[qnum][topic] += 1

                tbl_sig = json.dumps(b.get("tables") or [], ensure_ascii=False, sort_keys=True)
                fp4 = (str(b.get("prompt", "")).strip(), tbl_sig)
                if fp4 in seen_p4:
                    report.add_error("DUPLICATE_PART4_QUESTION", f"{fname} • Câu {qnum}", f"Trùng nguyên văn câu Part 4 với {seen_p4[fp4]}.")
                else:
                    seen_p4[fp4] = f"{fname} • Câu {qnum}"

    # Orphan / Missing SVGs
    orphan_svgs: List[str] = []
    missing_svgs: List[str] = []
    disk_svg_count = 0
    if assets_dir is not None and assets_dir.exists():
        disk_svgs = {p.name for p in assets_dir.glob("*.svg")}
        disk_svg_count = len(disk_svgs)
        orphan_svgs = sorted(disk_svgs - referenced_svgs)
        missing_svgs = sorted(referenced_svgs - disk_svgs)
        for o in orphan_svgs:
            report.add_error("ORPHAN_SVG", str(assets_dir / o), f"File SVG '{o}' không được đề nào tham chiếu.")
        for m in missing_svgs:
            report.add_error("MISSING_SVG", str(assets_dir / m), f"File SVG '{m}' được tham chiếu nhưng không tồn tại.")

    n_exams = len(exams)
    total_tf = tf_counts["TRUE"] + tf_counts["FALSE"]
    tf_true_pct = (tf_counts["TRUE"] / total_tf * 100.0) if total_tf else 0.0

    # Balance & Position-Dispersion checks for multi-exam corpora (>= 10 exams)
    def max_pos_share(pos_map: Dict[int, Counter]) -> Tuple[float, str]:
        worst_pct = 0.0
        worst_desc = ""
        for qnum, cnt in sorted(pos_map.items()):
            if not cnt:
                continue
            top_topic, top_n = cnt.most_common(1)[0]
            pct = (top_n / n_exams) * 100.0 if n_exams else 0.0
            if pct > worst_pct:
                worst_pct = pct
                worst_desc = f"Q{qnum}:{top_topic}={top_n}/{n_exams} ({pct:.1f}%)"
        return worst_pct, worst_desc

    p1_max_pct, p1_worst = max_pos_share(p1_pos_topics)
    p3_max_pct, p3_worst = max_pos_share(p3_pos_topics)
    p4_max_pct, p4_worst = max_pos_share(p4_pos_topics)
    p2_a_slot1_pct = (p2_slot1_groups["A"] / n_exams * 100.0) if n_exams else 0.0

    if n_exams >= 10:
        if not (46.0 <= tf_true_pct <= 54.0):
            report.add_error(
                "IMBALANCED_PART1_TF_RATIO",
                "corpus",
                f"Tỉ lệ mệnh đề TRUE Phần I là {tf_true_pct:.1f}% (yêu cầu 46% – 54%).",
            )
        if tf_patterns.get("4Đ-0S", 0) > 0 or tf_patterns.get("0Đ-4S", 0) > 0:
            report.add_error(
                "EXTREME_TF_PATTERN_CORPUS",
                "corpus",
                f"Phát hiện câu 4Đ-0S hoặc 0Đ-4S trong Phần I: {dict(tf_patterns)}.",
            )
        total_mcq = sum(mcq_dist.values())
        if total_mcq > 0:
            for letter in VALID_MCQ_ANSWERS:
                pct = 100.0 * mcq_dist[letter] / total_mcq
                if not (15.0 <= pct <= 35.0):
                    report.add_error(
                        "IMBALANCED_PART2_MCQ_DIST",
                        "corpus",
                        f"Tỉ lệ đáp án {letter} Phần II là {pct:.1f}% ({mcq_dist[letter]}/{total_mcq}), ngoài ngưỡng 15%–35%.",
                    )
        if p1_max_pct > 35.0:
            report.add_error(
                "RIGID_PART1_POSITION",
                "corpus",
                f"Chuyên đề Phần I chưa phân tán đủ đều: {p1_worst} (> 35%).",
            )
        if p3_max_pct > 35.0:
            report.add_error(
                "RIGID_PART3_POSITION",
                "corpus",
                f"Chuyên đề Phần III chưa phân tán đủ đều: {p3_worst} (> 35%).",
            )
        if p4_max_pct > 35.0:
            report.add_error(
                "RIGID_PART4_POSITION",
                "corpus",
                f"Dạng toán Phần IV chưa phân tán đủ đều: {p4_worst} (> 35%).",
            )
        if not (35.0 <= p2_a_slot1_pct <= 65.0):
            report.add_error(
                "RIGID_PART2_CLUSTER_ORDER",
                "corpus",
                f"Tỉ lệ hoán đổi Nhóm A ở Cụm 1 (Q10–12) là {p2_a_slot1_pct:.1f}% (yêu cầu gần 50/50, trong khoảng 35%–65%).",
            )

    stats = {
        "exam_count": n_exams,
        "total_questions": n_exams * 25,
        "svg_referenced": len(referenced_svgs),
        "svg_on_disk": disk_svg_count,
        "tf_true_pct": tf_true_pct,
        "tf_patterns": dict(sorted(tf_patterns.items())),
        "mcq_dist": {k: mcq_dist[k] for k in VALID_MCQ_ANSWERS},
        "orphan_svgs": orphan_svgs,
        "missing_svgs": missing_svgs,
        "p1_max_pos_pct": p1_max_pct,
        "p1_worst_pos": p1_worst,
        "p2_slot1_groups": dict(sorted(p2_slot1_groups.items())),
        "p2_a_slot1_pct": p2_a_slot1_pct,
        "p2_topic_counts": dict(sorted(p2_topic_counts.items())),
        "p3_max_pos_pct": p3_max_pct,
        "p3_worst_pos": p3_worst,
        "p4_max_pos_pct": p4_max_pct,
        "p4_worst_pos": p4_worst,
    }
    return report, stats


def main() -> int:
    repo_root = Path(__file__).resolve().parents[2]
    chem_dir = repo_root / "public" / "exams" / "hoa-hoc"
    assets_dir = chem_dir / "assets"
    public_root = repo_root / "public"

    json_files = sorted(chem_dir.glob("DE_VSAT_HOA_HOC_*.json"))
    if not json_files:
        print(f"[chem-validator] Không tìm thấy file đề Hóa học nào trong {chem_dir}")
        return 1

    loaded: List[Tuple[str, Dict[str, Any]]] = []
    total_errors = 0
    total_warnings = 0

    for fp in json_files:
        data = json.loads(fp.read_text(encoding="utf-8"))
        rep = validate_exam_dict(data, public_root=public_root)
        if not rep.valid or rep.warnings:
            print(f"[chem-validator] FAIL {fp.name} ({len(rep.errors)} errors, {len(rep.warnings)} warnings)")
            for err in rep.errors:
                print(f"  [ERROR][{err.rule}] {err.location}: {err.message}")
            for warn in rep.warnings:
                print(f"  [WARN][{warn.rule}] {warn.location}: {warn.message}")
        total_errors += len(rep.errors)
        total_warnings += len(rep.warnings)
        loaded.append((fp.name, data))

    corpus_rep, stats = validate_exam_corpus(loaded, assets_dir=assets_dir)
    for err in corpus_rep.errors:
        print(f"  [CORPUS ERROR][{err.rule}] {err.location}: {err.message}")
    for warn in corpus_rep.warnings:
        print(f"  [CORPUS WARN][{warn.rule}] {warn.location}: {warn.message}")
    total_errors += len(corpus_rep.errors)
    total_warnings += len(corpus_rep.warnings)

    total_bytes = sum(p.stat().st_size for p in chem_dir.rglob("*") if p.is_file())
    print(
        f"[chem-validator] Summary   : {len(loaded)} exam(s) ({stats['total_questions']} Qs), "
        f"{total_errors} errors, {total_warnings} warnings"
    )
    print(
        f"[chem-validator] Assets    : {stats['svg_on_disk']} SVG(s) on disk, "
        f"{stats['svg_referenced']} referenced, {len(stats['orphan_svgs'])} orphan, "
        f"{len(stats['missing_svgs'])} missing | Folder: {total_bytes / (1024 * 1024):.2f} MB"
    )
    print(
        f"[chem-validator] Balance   : Part I TRUE={stats['tf_true_pct']:.1f}% {stats['tf_patterns']} | "
        f"Part II MCQ={stats['mcq_dist']}"
    )
    print(
        f"[chem-validator] Dispersion: P1 max={stats['p1_worst_pos']} | "
        f"P2 Q10-12={stats['p2_slot1_groups']} ({stats['p2_a_slot1_pct']:.1f}% A) | "
        f"P3 max={stats['p3_worst_pos']} | P4 max={stats['p4_worst_pos']}"
    )
    return 0 if (total_errors == 0 and total_warnings == 0) else 1


if __name__ == "__main__":
    sys.exit(main())
