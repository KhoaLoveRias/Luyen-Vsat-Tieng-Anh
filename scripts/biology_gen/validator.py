#!/usr/bin/env python3
"""Strict Schema v2.0, GDPT 2018 Biology terminology, KaTeX/mhchem, and SVG XML validator.

Usage:
    python3 scripts/biology_gen/validator.py
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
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

# GDPT 2018 Biology Curriculum Filter:
# Bans pre-2018 terms (ADN, ARN, alen, nuclêôtit, ôpêron, axit, glucozơ, prôtêin, lipit, enzym, standalone gen)
# while allowing valid terms (gene, oxygen, hydrogen, nitrogen, glycogen, antigen, acid, glucose, protein, enzyme).
FORBIDDEN_GDPT_2006_BIO_RE = re.compile(
    r"(?:"
    r"\bADN\b"
    r"|\bARN\b"
    r"|\bmARN\b"
    r"|\btARN\b"
    r"|\brARN\b"
    r"|\balen\b"
    r"|\bnuclêôtit\b"
    r"|\bnucleotit\b"
    r"|\bôpêron\b"
    r"|\bopêron\b"
    r"|\baxit\b"
    r"|\bbazơ\b"
    r"|\bglucozơ\b"
    r"|\bgluxit\b"
    r"|\blipit\b"
    r"|\bprôtêin\b"
    r"|\benzym\b"
    r"|\bgen\b"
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
                f"{field_name} chứa dấu `$` bên trong \\ce{{...}}: {ce_inner}",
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


def find_gdpt_2006_bio_violations(text: str) -> List[str]:
    """Return list of forbidden pre-2018 Biology terms in `text`."""
    violations: List[str] = []
    for m in FORBIDDEN_GDPT_2006_BIO_RE.finditer(text):
        tok = m.group(0)
        if tok.lower() == "gen":
            # Disallow standalone 'gen'; allow only when part of compound handled by \b, e.g. 'gen' itself is caught
            violations.append(tok)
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
    violations = find_gdpt_2006_bio_violations(s)
    if violations:
        report.add_error(
            "GDPT_2018_BIO_VIOLATION",
            location,
            f"{field_name} chứa thuật ngữ cũ trước GDPT 2018 ({violations[0]!r}).",
        )
    if check_multi_tf and MULTI_BULLET_TF_LEAK_RE.search(s):
        report.add_error("MULTI_EXPLANATION_DUMP", location, f"{field_name} bị dồn nhiều ý.")
    if check_multi_match and MULTI_BULLET_MATCH_LEAK_RE.search(s):
        report.add_error("MULTI_MATCH_DUMP", location, f"{field_name} bị dồn nhiều cặp ghép.")
    _check_math_delimiters(report, s, location, field_name)


def validate_svg_file(
    svg_path: Path,
    report: Optional[ValidationReport] = None,
    location: str = "",
) -> ValidationReport:
    """Validate a single .svg file for existence, <15KB size, valid XML, white background, and cleanliness."""
    rep = report if report is not None else ValidationReport()
    loc = location or str(svg_path)
    if not svg_path.exists():
        rep.add_error("MISSING_SVG_ASSET", loc, f"Không tìm thấy tệp ảnh SVG '{svg_path}'.")
        return rep

    size_bytes = svg_path.stat().st_size
    if size_bytes == 0:
        rep.add_error("EMPTY_SVG_ASSET", loc, f"Tệp SVG '{svg_path.name}' rỗng (0 byte).")
        return rep
    if size_bytes >= MAX_SVG_BYTES:
        rep.add_error(
            "SVG_TOO_LARGE",
            loc,
            f"Tệp SVG '{svg_path.name}' nặng {size_bytes} bytes (>= {MAX_SVG_BYTES} bytes).",
        )

    try:
        raw = svg_path.read_text(encoding="utf-8")
    except Exception as exc:
        rep.add_error("SVG_READ_ERROR", loc, f"Không thể đọc tệp SVG '{svg_path.name}': {exc}")
        return rep

    if NAN_INF_NONE_RE.search(raw):
        rep.add_error("SVG_NAN_INF_NONE", loc, f"Tệp SVG '{svg_path.name}' chứa NaN/Infinity/None.")

    try:
        root = ET.fromstring(raw)
        if not root.tag.endswith("svg"):
            rep.add_error("INVALID_SVG_ROOT", loc, f"Tệp '{svg_path.name}' không có thẻ gốc <svg>.")
        if not root.attrib.get("viewBox"):
            rep.add_error("MISSING_SVG_VIEWBOX", loc, f"Tệp '{svg_path.name}' thiếu thuộc tính viewBox.")
        has_white_bg = False
        for child in root:
            if child.tag.endswith("rect"):
                fill = str(child.attrib.get("fill", "")).strip().lower()
                if fill in ("#ffffff", "#fff", "white"):
                    has_white_bg = True
                    break
        if not has_white_bg:
            rep.add_error("MISSING_WHITE_SVG_BG", loc, f"Tệp '{svg_path.name}' thiếu nền trắng (#FFFFFF).")
    except ET.ParseError as exc:
        rep.add_error("INVALID_SVG_XML", loc, f"Tệp '{svg_path.name}' lỗi cú pháp XML: {exc}")

    return rep


def _validate_svg_ref(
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
    validate_svg_file(resolved, report=report, location=location)


def _validate_media_and_tables(
    report: ValidationReport, obj: Dict[str, Any], location: str, public_root: Optional[Path]
) -> None:
    if obj.get("image") is not None:
        _validate_svg_ref(report, obj["image"], location, public_root)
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
                    _validate_svg_ref(report, im["url"], f"{location} • Ảnh {i_idx}", public_root)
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
    """Validate a complete V-SAT Biology Schema v2.0 exam dictionary."""
    report = ValidationReport()
    if not isinstance(exam, dict):
        report.add_error("INVALID_ROOT", "exam", "Dữ liệu đề thi phải là JSON object.")
        return report

    if exam.get("schemaVersion") != "2.0":
        report.add_error("INVALID_SCHEMA_VERSION", "meta", "schemaVersion phải là '2.0'.")
    if exam.get("subjectId") != "biology":
        report.add_error("INVALID_SUBJECT_ID", "meta", f"subjectId phải là 'biology', nhận '{exam.get('subjectId')}'.")
    if exam.get("subjectSlug") != "sinh-hoc":
        report.add_error("INVALID_SUBJECT_SLUG", "meta", f"subjectSlug phải là 'sinh-hoc', nhận '{exam.get('subjectSlug')}'.")
    if exam.get("durationSeconds") != 3600:
        report.add_error("INVALID_DURATION", "meta", f"durationSeconds môn Sinh học phải là 3600 (60 phút), nhận {exam.get('durationSeconds')}.")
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
                    report.add_error("NON_NUMERIC_SHORT_ANSWER", b_loc, f"correctAnswer '{canon}' không phải số thuần túy hợp lệ với shortAnswerGrader.")
                exp = str(b.get("explanationVi") or "").strip()
                if not exp:
                    report.add_error("MISSING_EXPLANATION", b_loc, "Thiếu explanationVi.")
                else:
                    _check_text_cleanliness(report, exp, b_loc, "explanationVi")

    return report


def _collect_referenced_svgs(obj: Any, out: Set[str]) -> None:
    if isinstance(obj, dict):
        img = obj.get("image")
        if isinstance(img, str) and img.strip().endswith(".svg"):
            out.add(Path(img.strip()).name)
        imgs = obj.get("images")
        if isinstance(imgs, list):
            for im in imgs:
                if isinstance(im, dict):
                    url = im.get("url")
                    if isinstance(url, str) and url.strip().endswith(".svg"):
                        out.add(Path(url.strip()).name)
        for v in obj.values():
            _collect_referenced_svgs(v, out)
    elif isinstance(obj, list):
        for item in obj:
            _collect_referenced_svgs(item, out)


def validate_exam_corpus(exams_dir: Path, public_root: Path) -> Tuple[int, int]:
    """Validate all Biology JSON files and SVG assets in `exams_dir`. Returns `(passed, failed)`."""
    files = sorted(exams_dir.glob("*.json"))
    passed = 0
    failed = 0
    referenced_svgs: Set[str] = set()
    total_questions = 0
    total_p4_blanks = 0

    for fpath in files:
        data = json.loads(fpath.read_text(encoding="utf-8"))
        _collect_referenced_svgs(data, referenced_svgs)
        total_questions += int(data.get("totalQuestions") or 0)
        p4 = data.get("parts", {}).get("part4", [])
        if p4 and isinstance(p4, list):
            total_p4_blanks += len(p4[0].get("blanks", []))
        rep = validate_exam_dict(data, public_root=public_root)
        if rep.valid and not rep.warnings:
            passed += 1
        else:
            failed += 1
            print(f"[FAIL] {fpath.name}: {len(rep.errors)} errors, {len(rep.warnings)} warnings")
            for err in rep.errors:
                print(f"  ERROR [{err.rule}] {err.location}: {err.message}")
            for warn in rep.warnings:
                print(f"  WARN  [{warn.rule}] {warn.location}: {warn.message}")

    assets_dir = exams_dir / "assets"
    disk_svgs = sorted(assets_dir.glob("*.svg")) if assets_dir.exists() else []
    orphan_svgs = [p.name for p in disk_svgs if p.name not in referenced_svgs]
    if orphan_svgs:
        failed += 1
        print(f"[FAIL] ORPHAN_SVG_ASSET: {len(orphan_svgs)} orphan SVG files in {assets_dir}: {orphan_svgs[:10]}")

    max_svg_bytes = max((p.stat().st_size for p in disk_svgs), default=0)
    print(
        f"[biology-validator] exams={len(files)} ({total_questions} Qs, {total_p4_blanks} Part IV blanks) | "
        f"svgs={len(disk_svgs)} (orphan={len(orphan_svgs)}, max={max_svg_bytes} B)"
    )
    return passed, failed


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = list(argv) if argv is not None else sys.argv[1:]
    repo_root = Path(__file__).resolve().parents[2]
    public_root = repo_root / "public"
    if args:
        failed_total = 0
        for arg in args:
            p = Path(arg)
            if p.suffix.lower() == ".svg":
                rep = validate_svg_file(p)
            else:
                data = json.loads(p.read_text(encoding="utf-8"))
                rep = validate_exam_dict(data, public_root=public_root)
            status = "PASS" if rep.valid else "FAIL"
            print(f"[{status}] {p} ({len(rep.errors)} errors, {len(rep.warnings)} warnings)")
            for err in rep.errors:
                print(f"  ERROR [{err.rule}] {err.location}: {err.message}")
            if not rep.valid:
                failed_total += 1
        return 1 if failed_total > 0 else 0

    bio_dir = public_root / "exams" / "sinh-hoc"
    passed, failed = validate_exam_corpus(bio_dir, public_root)
    print(f"[biology-validator] {passed} passed, {failed} failed in {bio_dir}")
    return 1 if failed > 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
