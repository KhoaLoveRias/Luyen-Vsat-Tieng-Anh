#!/usr/bin/env python3
"""Strict Schema v2.0, GDPT 2018, LaTeX & SVG validator for V-SAT Math exams.

Usage:
    python3 scripts/math_gen/validator.py
"""

from __future__ import annotations

import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

VALID_TF_ANSWERS = {"TRUE", "FALSE"}
VALID_MCQ_ANSWERS = ("A", "B", "C", "D")
VALID_MATCHING_ANSWERS = ("A", "B", "C", "D", "E", "F")
MAX_SVG_BYTES = 15 * 1024  # 15 KB

CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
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

# GDPT 2018 Curriculum Filter: strictly ban removed GDPT 2006 topics (Complex Numbers, etc.)
FORBIDDEN_GDPT_2006_RE = re.compile(
    r"(?:số\s+phức|mô[\s\-]?đun(?:\s+của\s+số\s+phức)?|phần\s+ảo|phần\s+thực\s+của\s+số\s+phức"
    r"|số\s+thuần\s+ảo|số\s+phức\s+liên\s+hợp|mặt\s+phẳng\s+phức|i\^2\s*=\s*-1|\\bar\{z\})",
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


def _check_math_delimiters(report: ValidationReport, text: str, location: str, field_name: str) -> None:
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
            i = close + 1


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
    if PIPE_ANSWER_LEAK_RE.search(s):
        report.add_error("PIPE_ANSWER_LEAK", location, f"{field_name} rò rỉ bảng đáp án dạng pipe.")
    if TABLE_HEADER_LEAK_RE.search(s):
        report.add_error("TABLE_HEADER_LEAK", location, f"{field_name} chứa tiêu đề bảng rác.")
    if NAN_INF_NONE_RE.search(s):
        report.add_error("NAN_INF_NONE_LEAK", location, f"{field_name} chứa NaN, Infinity hoặc None.")
    m_old = FORBIDDEN_GDPT_2006_RE.search(s)
    if m_old:
        report.add_error(
            "GDPT_2006_FORBIDDEN_TOPIC",
            location,
            f"{field_name} chứa kiến thức giảm tải GDPT 2006 ('{m_old.group(0)}').",
        )
    if check_multi_tf and MULTI_BULLET_TF_LEAK_RE.search(s):
        report.add_error("MULTI_EXPLANATION_DUMP", location, f"{field_name} bị dồn nhiều ý.")
    if check_multi_match and MULTI_BULLET_MATCH_LEAK_RE.search(s):
        report.add_error("MULTI_MATCH_DUMP", location, f"{field_name} bị dồn nhiều cặp ghép.")
    _check_math_delimiters(report, s, location, field_name)


def _resolve_image_path(image_url: str, public_root: Optional[Path]) -> Optional[Path]:
    if public_root is None:
        return None
    rel = image_url.lstrip("/")
    cand = public_root / rel
    if cand.exists():
        return cand
    return public_root / Path(rel).name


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
    resolved = _resolve_image_path(img_path, public_root)
    if resolved is None or not resolved.exists():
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
                        "TABLE_COLUMN_MISMATCH",
                        f"{t_loc} • Dòng {r_idx}",
                        f"Số cột dòng ({len(row) if isinstance(row, list) else -1}) != số cột tiêu đề ({len(headers)}).",
                    )
                else:
                    for cell in row:
                        _check_text_cleanliness(report, cell, f"{t_loc} • Dòng {r_idx}", "tables.rows")


def validate_exam_dict(
    exam: Dict[str, Any],
    public_root: Optional[Path] = None,
) -> ValidationReport:
    """Validate a complete Schema v2.0 V-SAT Math exam dictionary (90 min, 25 Qs, 4 parts)."""
    rep = ValidationReport()

    if exam.get("schemaVersion") != "2.0":
        rep.add_error("INVALID_SCHEMA_VERSION", "root", f"schemaVersion phải là '2.0', nhận '{exam.get('schemaVersion')}'.")
    if not str(exam.get("id") or "").strip():
        rep.add_error("MISSING_EXAM_METADATA", "root", "Thiếu trường id.")
    if exam.get("subjectId") != "math" or exam.get("subjectSlug") != "toan":
        rep.add_error("INVALID_EXAM_SUBJECT", "root", "subjectId phải là 'math' và subjectSlug là 'toan'.")
    if exam.get("durationSeconds") != 5400:
        rep.add_error("INVALID_DURATION", "root", f"durationSeconds môn Toán phải là 5400 (90 phút), nhận {exam.get('durationSeconds')}.")
    if exam.get("totalQuestions") != 25:
        rep.add_error("INVALID_TOTAL_QUESTIONS", "root", f"totalQuestions phải là 25, nhận {exam.get('totalQuestions')}.")
    if not str(exam.get("code") or "").strip() or not str(exam.get("title") or "").strip():
        rep.add_error("MISSING_EXAM_METADATA", "root", "Thiếu code hoặc title.")

    parts = exam.get("parts")
    if not isinstance(parts, dict):
        rep.add_error("MISSING_PARTS", "root", "Thiếu trường parts.")
        return rep

    seen_ids: Set[str] = set()

    # Part 1: 9 T/F questions (4 statements each)
    part1 = parts.get("part1") or []
    if not isinstance(part1, list) or len(part1) != 9:
        rep.add_error("INVALID_PART1_COUNT", "Part 1", f"Part 1 phải có đúng 9 câu (hiện có {len(part1) if isinstance(part1, list) else 0}).")
    for idx_q, item in enumerate(part1, start=1):
        loc = f"Part 1 Câu {item.get('number', idx_q)}"
        qid = str(item.get("id") or "").strip()
        if not qid or qid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", loc, f"ID câu hỏi không hợp lệ hoặc bị trùng: '{qid}'.")
        seen_ids.add(qid)
        _validate_media_and_tables(rep, item, loc, public_root)
        content = str(item.get("content") or "").strip()
        if not content:
            rep.add_error("EMPTY_PART1_TEXT", loc, "Thiếu nội dung content.")
        else:
            _check_text_cleanliness(rep, content, loc, "content")

        stmts = item.get("statements")
        if not isinstance(stmts, list) or len(stmts) != 4:
            rep.add_error("INVALID_STATEMENT_COUNT", loc, "Part 1 phải có đúng 4 mệnh đề.")
            continue
        seen_st: Set[str] = set()
        tf_counts: Counter = Counter()
        for s_idx, st in enumerate(stmts, start=1):
            s_loc = f"{loc} • Ý {s_idx}"
            st_text = str(st.get("text") or "").strip()
            if not st_text:
                rep.add_error("EMPTY_STATEMENT_TEXT", s_loc, "Thiếu nội dung mệnh đề.")
            else:
                _check_text_cleanliness(rep, st_text, s_loc, "statement.text")
                if st_text in seen_st:
                    rep.add_error("DUPLICATE_STATEMENT", s_loc, "Trùng mệnh đề trong cùng câu Part 1.")
                seen_st.add(st_text)
            ans = st.get("correctAnswer")
            if ans not in VALID_TF_ANSWERS:
                rep.add_error("INVALID_TF_ANSWER", s_loc, f"Đáp án '{ans}' không thuộc TRUE/FALSE.")
            else:
                tf_counts[ans] += 1
            exp = str(st.get("explanationVi") or "").strip()
            if not exp:
                rep.add_error("MISSING_EXPLANATION_VI", s_loc, "Thiếu explanationVi.")
            else:
                if GENERIC_FALLBACK_RE.search(exp):
                    rep.add_error("GENERIC_EXPLANATION_FALLBACK", s_loc, "explanationVi dùng mẫu fallback.")
                _check_text_cleanliness(rep, exp, s_loc, "explanationVi", check_multi_tf=(s_idx == 1))
                m = EXPLICIT_TF_RE.match(exp)
                if m:
                    tok = m.group(1).lower()
                    exp_ans = "TRUE" if tok in ("true", "đúng") else "FALSE"
                    if ans in VALID_TF_ANSWERS and exp_ans != ans:
                        rep.add_error("ANSWER_EXPLANATION_MISMATCH", s_loc, f"Đáp án {ans} lệch explanationVi ({exp_ans}).")
        if tf_counts["TRUE"] == 4 or tf_counts["FALSE"] == 4:
            rep.add_error(
                "UNBALANCED_PART1_TF_ALL_SAME",
                loc,
                f"Câu Part 1 không được có cả 4 mệnh đề cùng đáp án ({dict(tf_counts)}).",
            )

    # Part 2: 2 clusters × 3 MCQs
    part2 = parts.get("part2") or []
    if not isinstance(part2, list) or len(part2) != 2:
        rep.add_error("INVALID_PART2_CLUSTER_COUNT", "Part 2", f"Part 2 phải có đúng 2 cụm (hiện có {len(part2) if isinstance(part2, list) else 0}).")
    for c_idx, cluster in enumerate(part2, start=1):
        c_loc = f"Part 2 Cụm {c_idx}"
        cid = str(cluster.get("id") or "").strip()
        if not cid or cid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", c_loc, f"ID cụm bị trùng hoặc rỗng: '{cid}'.")
        seen_ids.add(cid)
        _validate_media_and_tables(rep, cluster, c_loc, public_root)
        paras = cluster.get("paragraphs") or []
        if not isinstance(paras, list) or len(paras) == 0:
            rep.add_error("EMPTY_PART2_PARAGRAPHS", c_loc, "Cụm Part 2 thiếu paragraphs.")
        else:
            for p_idx, p in enumerate(paras, start=1):
                _check_text_cleanliness(rep, p, f"{c_loc} • Đoạn {p_idx}", "paragraph")

        mcqs = cluster.get("mcq") or []
        if not isinstance(mcqs, list) or len(mcqs) != 3:
            rep.add_error("INVALID_PART2_MCQ_COUNT", c_loc, f"Mỗi cụm Part 2 phải có đúng 3 câu MCQ (hiện có {len(mcqs) if isinstance(mcqs, list) else 0}).")
            continue
        for q_idx, q in enumerate(mcqs, start=1):
            q_loc = f"{c_loc} • Câu {q.get('number', q_idx)}"
            qid = str(q.get("id") or "").strip()
            if not qid or qid in seen_ids:
                rep.add_error("DUPLICATE_QUESTION_ID", q_loc, f"ID câu MCQ bị trùng hoặc rỗng: '{qid}'.")
            seen_ids.add(qid)
            q_text = str(q.get("question") or "").strip()
            if not q_text:
                rep.add_error("EMPTY_MCQ_QUESTION", q_loc, "Thiếu nội dung câu hỏi.")
            else:
                _check_text_cleanliness(rep, q_text, q_loc, "question")
            opts = q.get("options") or {}
            seen_opts: Set[str] = set()
            for k in VALID_MCQ_ANSWERS:
                val = str(opts.get(k) or "").strip()
                if not val:
                    rep.add_error("EMPTY_MCQ_OPTION", f"{q_loc} • {k}", f"Thiếu phương án {k}.")
                else:
                    _check_text_cleanliness(rep, val, f"{q_loc} • {k}", f"option.{k}")
                    if val in seen_opts:
                        rep.add_error("DUPLICATE_MCQ_OPTION", f"{q_loc} • {k}", f"Trùng nội dung phương án: {val!r}")
                    seen_opts.add(val)
            ans = q.get("correctAnswer")
            if ans not in VALID_MCQ_ANSWERS:
                rep.add_error("INVALID_MCQ_ANSWER", q_loc, f"Đáp án '{ans}' không thuộc A-D.")
            exp = str(q.get("explanationVi") or "").strip()
            if not exp:
                rep.add_error("MISSING_EXPLANATION_VI", q_loc, "Thiếu explanationVi.")
            else:
                _check_text_cleanliness(rep, exp, q_loc, "explanationVi")
                m = EXPLICIT_MCQ_RE.match(exp)
                if m and ans in VALID_MCQ_ANSWERS and m.group(1).upper() != ans:
                    rep.add_error("ANSWER_EXPLANATION_MISMATCH", q_loc, f"Đáp án {ans} lệch explanationVi ({m.group(1)}).")

    # Part 3: 5 matching items (4×6, unique 1-1 mapping)
    part3 = parts.get("part3") or []
    if not isinstance(part3, list) or len(part3) != 5:
        rep.add_error("INVALID_PART3_COUNT", "Part 3", f"Part 3 phải có đúng 5 câu ghép nối (hiện có {len(part3) if isinstance(part3, list) else 0}).")
    for idx_m, item in enumerate(part3, start=1):
        loc = f"Part 3 Câu {item.get('number', 15 + idx_m)}"
        qid = str(item.get("id") or "").strip()
        if not qid or qid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", loc, f"ID câu Part 3 bị trùng hoặc rỗng: '{qid}'.")
        seen_ids.add(qid)
        _validate_media_and_tables(rep, item, loc, public_root)
        instr = str(item.get("instruction") or "").strip()
        if not instr:
            rep.add_error("EMPTY_MATCHING_INSTRUCTION", loc, "Thiếu instruction Part 3.")
        else:
            _check_text_cleanliness(rep, instr, loc, "instruction")

        prompts = item.get("prompts") or []
        if not isinstance(prompts, list) or len(prompts) != 4:
            rep.add_error("INVALID_MATCHING_PROMPT_COUNT", loc, "Part 3 phải có đúng 4 prompts.")
            continue
        opts = item.get("options") or {}
        seen_opt_vals: Set[str] = set()
        seen_opt_norm: Set[str] = set()
        for k in VALID_MATCHING_ANSWERS:
            val = str(opts.get(k) or "").strip()
            if not val:
                rep.add_error("EMPTY_MATCHING_OPTION", f"{loc} • {k}", f"Thiếu lựa chọn cột phải {k}.")
            else:
                _check_text_cleanliness(rep, val, f"{loc} • {k}", f"options.{k}")
                norm_val = re.sub(r"\s+", "", val)
                if val in seen_opt_vals or norm_val in seen_opt_norm:
                    rep.add_error("DUPLICATE_MATCHING_OPTION", f"{loc} • {k}", f"Trùng phương án cột phải: {val!r}")
                seen_opt_vals.add(val)
                seen_opt_norm.add(norm_val)

        used_ans: Set[str] = set()
        seen_p: Set[str] = set()
        for p_idx, p in enumerate(prompts, start=1):
            p_loc = f"{loc} • Cặp {p_idx}"
            pt = str(p.get("text") or "").strip()
            if not pt:
                rep.add_error("EMPTY_MATCHING_PROMPT", p_loc, "Thiếu vế trái.")
            else:
                _check_text_cleanliness(rep, pt, p_loc, "prompt.text")
                if pt in seen_p:
                    rep.add_error("DUPLICATE_MATCHING_PROMPT", p_loc, f"Trùng vế trái: {pt!r}")
                seen_p.add(pt)
            ans = p.get("correctAnswer")
            if ans not in VALID_MATCHING_ANSWERS:
                rep.add_error("INVALID_MATCHING_ANSWER", p_loc, f"Đáp án '{ans}' không thuộc A-F.")
            elif ans in used_ans:
                rep.add_error("DUPLICATE_MATCHING_ANSWER", p_loc, f"Trùng đáp án ghép 1-1 '{ans}'.")
            else:
                used_ans.add(ans)
            exp = str(p.get("explanationVi") or "").strip()
            if not exp:
                rep.add_error("MISSING_EXPLANATION_VI", p_loc, "Thiếu explanationVi.")
            else:
                _check_text_cleanliness(rep, exp, p_loc, "explanationVi", check_multi_match=(p_idx == 1))

    # Part 4: 1 short-answer container with 5 blanks
    part4 = parts.get("part4") or []
    if not isinstance(part4, list) or len(part4) != 1 or part4[0].get("type") != "short-answer":
        rep.add_error("INVALID_PART4_STRUCTURE", "Part 4", "Part 4 phải gồm 1 nhóm type='short-answer'.")
    else:
        grp = part4[0]
        gid = str(grp.get("id") or "").strip()
        if not gid or gid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", "Part 4", f"ID Part 4 bị trùng hoặc rỗng: '{gid}'.")
        seen_ids.add(gid)
        blanks = grp.get("blanks") or []
        if not isinstance(blanks, list) or len(blanks) != 5:
            rep.add_error("INVALID_PART4_BLANK_COUNT", "Part 4", f"Part 4 phải có đúng 5 câu trả lời ngắn (hiện có {len(blanks) if isinstance(blanks, list) else 0}).")
        seen_bids: Set[str] = set()
        for b_idx, b in enumerate(blanks, start=1):
            b_loc = f"Part 4 Câu {b.get('number', 20 + b_idx)}"
            bid = str(b.get("id", ""))
            if bid in seen_bids:
                rep.add_error("DUPLICATE_SUBITEM_ID", b_loc, f"Trùng blank id '{bid}'.")
            seen_bids.add(bid)
            _validate_media_and_tables(rep, b, b_loc, public_root)
            prompt = str(b.get("prompt") or "").strip()
            if not prompt:
                rep.add_error("EMPTY_SHORT_ANSWER_PROMPT", b_loc, "Thiếu prompt câu trả lời ngắn.")
            else:
                _check_text_cleanliness(rep, prompt, b_loc, "prompt")
            ans_raw = b.get("correctAnswer")
            if ans_raw is None or not str(ans_raw).strip():
                rep.add_error("MISSING_SHORT_ANSWER", b_loc, "Thiếu correctAnswer.")
            else:
                ans_s = str(ans_raw).strip()
                if not SHORT_ANSWER_NUM_RE.match(ans_s):
                    rep.add_error("NON_NUMERIC_SHORT_ANSWER", b_loc, f"correctAnswer '{ans_s}' không phải số ASCII chuẩn.")
                elif not math.isfinite(float(ans_s)):
                    rep.add_error("NON_FINITE_SHORT_ANSWER", b_loc, f"correctAnswer '{ans_s}' không hữu hạn.")
            if b.get("tolerance") is not None:
                try:
                    tol = float(b["tolerance"])
                    if not math.isfinite(tol) or tol < 0:
                        rep.add_error("INVALID_SHORT_ANSWER_TOLERANCE", b_loc, "tolerance phải >= 0 và hữu hạn.")
                except (TypeError, ValueError):
                    rep.add_error("INVALID_SHORT_ANSWER_TOLERANCE", b_loc, "tolerance không phải số.")
            exp = str(b.get("explanationVi") or "").strip()
            if not exp:
                rep.add_error("MISSING_EXPLANATION_VI", b_loc, "Thiếu explanationVi.")
            else:
                _check_text_cleanliness(rep, exp, b_loc, "explanationVi")

    return rep


def collect_exam_svgs(exam: Dict[str, Any]) -> Set[str]:
    """Return set of SVG filenames referenced anywhere in an exam dict."""
    svgs: Set[str] = set()

    def _visit(obj: Any) -> None:
        if isinstance(obj, dict):
            img = obj.get("image")
            if isinstance(img, str) and img.strip().lower().endswith(".svg"):
                svgs.add(Path(img.strip()).name)
            for v in obj.values():
                _visit(v)
        elif isinstance(obj, list):
            for el in obj:
                _visit(el)

    _visit(exam.get("parts", {}))
    return svgs


def validate_exam_corpus(
    exams: Sequence[Tuple[str, Dict[str, Any]]],
    assets_dir: Optional[Path] = None,
) -> Tuple[ValidationReport, Dict[str, Any]]:
    """Run corpus-wide anti-duplication, orphan-SVG, and answer-balance checks across all exams."""
    rep = ValidationReport()
    seen_p1: Dict[Tuple[Any, ...], str] = {}
    seen_p2_cluster: Dict[Tuple[Any, ...], str] = {}
    seen_p3: Dict[Tuple[Any, ...], str] = {}
    seen_p4: Dict[Tuple[Any, ...], str] = {}
    referenced_svgs: Set[str] = set()

    tf_total: Counter = Counter()
    tf_patterns: Counter = Counter()
    mcq_total: Counter = Counter()
    p1_titles: Counter = Counter()
    p2_titles: Counter = Counter()
    p3_categories: Counter = Counter()

    for fname, exam in exams:
        referenced_svgs.update(collect_exam_svgs(exam))
        parts = exam.get("parts") or {}

        for item in parts.get("part1") or []:
            qnum = item.get("number")
            content = str(item.get("content") or "").strip()
            stmts = item.get("statements") or []
            p1_titles[f"Q{qnum}:{item.get('title', '')}"] += 1
            n_t = sum(1 for s in stmts if s.get("correctAnswer") == "TRUE")
            n_f = sum(1 for s in stmts if s.get("correctAnswer") == "FALSE")
            tf_total["TRUE"] += n_t
            tf_total["FALSE"] += n_f
            tf_patterns[f"{n_t}T-{n_f}F"] += 1

            tbl_sig = json.dumps(item.get("tables") or [], ensure_ascii=False, sort_keys=True)
            fp = (qnum, content, tbl_sig)
            if fp in seen_p1:
                rep.add_error(
                    "DUPLICATE_PART1_QUESTION",
                    f"{fname} • Câu {qnum}",
                    f"Trùng nguyên văn đề bài Part 1 với {seen_p1[fp]}.",
                )
            else:
                seen_p1[fp] = f"{fname} • Câu {qnum}"

        for c_idx, cluster in enumerate(parts.get("part2") or [], start=1):
            p2_titles[f"C{c_idx}:{cluster.get('title', '')}"] += 1
            paras = tuple(str(p).strip() for p in (cluster.get("paragraphs") or []))
            tbl_sig = json.dumps(cluster.get("tables") or [], ensure_ascii=False, sort_keys=True)
            fp2 = (c_idx, paras, tbl_sig)
            if fp2 in seen_p2_cluster:
                rep.add_error(
                    "DUPLICATE_PART2_CLUSTER",
                    f"{fname} • Cụm {c_idx}",
                    f"Trùng nguyên văn cụm Part 2 với {seen_p2_cluster[fp2]}.",
                )
            else:
                seen_p2_cluster[fp2] = f"{fname} • Cụm {c_idx}"
            for q in cluster.get("mcq") or []:
                ans = q.get("correctAnswer")
                if ans in VALID_MCQ_ANSWERS:
                    mcq_total[ans] += 1

        for item in parts.get("part3") or []:
            qnum = item.get("number")
            instr = str(item.get("instruction") or "").strip()
            p_texts = tuple(sorted(str(p.get("text") or "").strip() for p in (item.get("prompts") or [])))
            opt_texts = tuple(sorted(str(v).strip() for v in (item.get("options") or {}).values()))
            fp3 = (qnum, instr, p_texts, opt_texts)
            if fp3 in seen_p3:
                rep.add_error(
                    "DUPLICATE_PART3_QUESTION",
                    f"{fname} • Câu {qnum}",
                    f"Trùng nguyên văn câu ghép nối Part 3 với {seen_p3[fp3]}.",
                )
            else:
                seen_p3[fp3] = f"{fname} • Câu {qnum}"
            p3_categories[f"Q{qnum}"] += 1

        for grp in parts.get("part4") or []:
            for b in grp.get("blanks") or []:
                qnum = b.get("number")
                prompt = str(b.get("prompt") or "").strip()
                tbl_sig = json.dumps(b.get("tables") or [], ensure_ascii=False, sort_keys=True)
                fp4 = (qnum, prompt, tbl_sig)
                if fp4 in seen_p4:
                    rep.add_error(
                        "DUPLICATE_PART4_QUESTION",
                        f"{fname} • Câu {qnum}",
                        f"Trùng nguyên văn câu trả lời ngắn Part 4 với {seen_p4[fp4]}.",
                    )
                else:
                    seen_p4[fp4] = f"{fname} • Câu {qnum}"

    # Check orphan & missing SVGs
    orphan_svgs: List[str] = []
    missing_svgs: List[str] = []
    disk_svg_count = 0
    if assets_dir is not None and assets_dir.exists():
        disk_svgs = {p.name for p in assets_dir.glob("*.svg")}
        disk_svg_count = len(disk_svgs)
        orphan_svgs = sorted(disk_svgs - referenced_svgs)
        missing_svgs = sorted(referenced_svgs - disk_svgs)
        for o in orphan_svgs:
            rep.add_error("ORPHAN_SVG_ASSET", str(assets_dir / o), f"File SVG mồ côi không được đề nào tham chiếu: {o}")
        for m in missing_svgs:
            rep.add_error("MISSING_SVG_ASSET", str(assets_dir / m), f"Thiếu file SVG được tham chiếu trong đề: {m}")

    # Distribution sanity checks for multi-exam corpora (>= 10 exams)
    n_exams = len(exams)
    total_tf = tf_total["TRUE"] + tf_total["FALSE"]
    true_pct = (100.0 * tf_total["TRUE"] / total_tf) if total_tf else 0.0
    if n_exams >= 10 and not (40.0 <= true_pct <= 60.0):
        rep.add_error(
            "IMBALANCED_GLOBAL_TF_RATIO",
            "corpus",
            f"Tỉ lệ TRUE toàn bộ đề là {true_pct:.1f}% (nằm ngoài ngưỡng 40%–60%).",
        )

    total_mcq = sum(mcq_total.values())
    if n_exams >= 10 and total_mcq > 0:
        for letter in VALID_MCQ_ANSWERS:
            pct = 100.0 * mcq_total[letter] / total_mcq
            if not (15.0 <= pct <= 35.0):
                rep.add_error(
                    "IMBALANCED_PART2_MCQ_DIST",
                    "corpus",
                    f"Tỉ lệ đáp án {letter} ở Part 2 là {pct:.1f}% ({mcq_total[letter]}/{total_mcq}), ngoài ngưỡng 15%–35%.",
                )

    stats = {
        "exam_count": n_exams,
        "total_questions": n_exams * 25,
        "svg_referenced": len(referenced_svgs),
        "svg_on_disk": disk_svg_count,
        "orphan_svgs": orphan_svgs,
        "missing_svgs": missing_svgs,
        "tf_total": dict(tf_total),
        "tf_true_pct": true_pct,
        "tf_patterns": dict(tf_patterns),
        "mcq_dist": {k: mcq_total[k] for k in VALID_MCQ_ANSWERS},
        "p1_unique_titles": len(p1_titles),
        "p2_unique_titles": len(p2_titles),
    }
    return rep, stats


def main() -> int:
    repo_root = Path(__file__).resolve().parents[2]
    toan_dir = repo_root / "public" / "exams" / "toan"
    assets_dir = toan_dir / "assets"
    public_root = repo_root / "public"

    json_files = sorted(toan_dir.glob("DE_VSAT_TOAN_*.json"))
    if not json_files:
        print(f"[math-validator] FAIL: Không tìm thấy file DE_VSAT_TOAN_*.json trong {toan_dir}")
        return 1

    total_errors = 0
    total_warnings = 0
    seen_exam_ids: Set[str] = set()
    loaded_exams: List[Tuple[str, Dict[str, Any]]] = []

    for path in json_files:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"[math-validator] FAIL {path.name}: JSON parse error: {exc}")
            total_errors += 1
            continue

        loaded_exams.append((path.name, data))
        rep = validate_exam_dict(data, public_root=public_root)
        eid = str(data.get("id") or "")
        if eid in seen_exam_ids:
            rep.add_error("DUPLICATE_EXAM_ID", path.name, f"Trùng ID đề '{eid}'.")
        seen_exam_ids.add(eid)

        if not rep.valid or rep.warnings:
            print(
                f"[math-validator] FAIL {path.name} "
                f"({len(rep.errors)} errors, {len(rep.warnings)} warnings)"
            )
            for err in rep.errors:
                print(f"  [ERROR][{err.rule}] {err.location}: {err.message}")
            for warn in rep.warnings:
                print(f"  [WARN][{warn.rule}] {warn.location}: {warn.message}")

        total_errors += len(rep.errors)
        total_warnings += len(rep.warnings)

    corpus_rep, stats = validate_exam_corpus(loaded_exams, assets_dir=assets_dir)
    for err in corpus_rep.errors:
        print(f"  [CORPUS ERROR][{err.rule}] {err.location}: {err.message}")
    for warn in corpus_rep.warnings:
        print(f"  [CORPUS WARN][{warn.rule}] {warn.location}: {warn.message}")
    total_errors += len(corpus_rep.errors)
    total_warnings += len(corpus_rep.warnings)

    total_bytes = sum(p.stat().st_size for p in toan_dir.rglob("*") if p.is_file())
    print(
        f"[math-validator] Summary: {len(json_files)} exam(s) ({stats['total_questions']} Qs), "
        f"{total_errors} error(s), {total_warnings} warning(s)."
    )
    print(
        f"[math-validator] Assets : {stats['svg_on_disk']} SVG(s) on disk, "
        f"{stats['svg_referenced']} referenced, {len(stats['orphan_svgs'])} orphan, "
        f"{len(stats['missing_svgs'])} missing | Folder size: {total_bytes / (1024 * 1024):.2f} MB"
    )
    print(
        f"[math-validator] Balance: Part I TRUE={stats['tf_true_pct']:.1f}% {stats['tf_patterns']} | "
        f"Part II MCQ={stats['mcq_dist']} | "
        f"Unique titles P1={stats['p1_unique_titles']}, P2={stats['p2_unique_titles']}"
    )
    return 0 if (total_errors == 0 and total_warnings == 0) else 1


if __name__ == "__main__":
    sys.exit(main())
