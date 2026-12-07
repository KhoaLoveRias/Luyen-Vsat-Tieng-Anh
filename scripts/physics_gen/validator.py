"""Strict Schema v2.0 & Physics Quality Validator (mirrors scripts/validateExams.mjs + extra checks)."""

from __future__ import annotations

import math
import os
import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Set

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
NAN_INF_TOKEN_RE = re.compile(r"(?:^|[^A-Za-zÀ-ỹ])(?:NaN(?![0-9]|\}_)|Infinity|-Infinity)(?:$|[^A-Za-zÀ-ỹ])")
SHORT_ANSWER_NUM_RE = re.compile(r"^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$")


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
    """Verify balanced $ and $$ math delimiters without leading/trailing space errors."""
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
            # Inline math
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
    if NAN_INF_TOKEN_RE.search(s):
        report.add_error("NAN_OR_INF_LEAK", location, f"{field_name} chứa NaN hoặc Infinity.")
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
    # Also support direct basename lookup if public_root points directly to assets dir
    alt = public_root / Path(rel).name
    return alt


def _validate_svg_file(report: ValidationReport, img_path: str, location: str, public_root: Optional[Path]) -> None:
    if not isinstance(img_path, str) or not img_path.strip():
        report.add_error("INVALID_IMAGE_FORMAT", location, "Trường image phải là chuỗi không rỗng.")
        return
    if not img_path.lower().endswith(".svg"):
        report.add_warning("NON_SVG_IMAGE", location, f"Ảnh '{img_path}' không phải định dạng .svg.")
    if public_root is None:
        return
    resolved = _resolve_image_path(img_path, public_root)
    if resolved is None or not resolved.exists():
        report.add_error(
            "MISSING_SVG_ASSET",
            location,
            f"Không tìm thấy tệp ảnh '{img_path}' tại {resolved}.",
        )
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
    report: ValidationReport,
    obj: Dict[str, Any],
    location: str,
    public_root: Optional[Path],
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


def validate_part1_item(
    item: Dict[str, Any],
    report: Optional[ValidationReport] = None,
    public_root: Optional[Path] = None,
    seen_ids: Optional[Set[str]] = None,
) -> ValidationReport:
    rep = report or ValidationReport()
    loc = f"Part 1 Câu {item.get('number', '?')} ({item.get('code', 'no-code')})"

    if seen_ids is not None and item.get("id"):
        qid = str(item["id"]).strip()
        if qid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", loc, f"Trùng ID câu hỏi '{qid}'.")
        seen_ids.add(qid)

    _validate_media_and_tables(rep, item, loc, public_root)

    content = str(item.get("content") or "").strip()
    if not content:
        rep.add_error("EMPTY_PART1_TEXT", loc, "Thiếu nội dung content.")
    else:
        _check_text_cleanliness(rep, content, loc, "content")

    stmts = item.get("statements")
    if not isinstance(stmts, list) or len(stmts) != 4:
        rep.add_error("INVALID_STATEMENT_COUNT", loc, f"Part 1 phải có đúng 4 ý (hiện có {len(stmts) if isinstance(stmts, list) else 0}).")
        return rep

    seen_st_texts: Set[str] = set()
    for idx, st in enumerate(stmts, start=1):
        s_loc = f"{loc} • Ý {idx}"
        st_text = str(st.get("text") or "").strip()
        if not st_text:
            rep.add_error("EMPTY_STATEMENT_TEXT", s_loc, "Thiếu nội dung nhận định.")
        else:
            _check_text_cleanliness(rep, st_text, s_loc, "statement.text")
            if st_text in seen_st_texts:
                rep.add_error("DUPLICATE_STATEMENT", s_loc, "Trùng nội dung phát biểu trong cùng câu Part 1.")
            seen_st_texts.add(st_text)

        ans = st.get("correctAnswer")
        if ans not in VALID_TF_ANSWERS:
            rep.add_error("INVALID_TF_ANSWER", s_loc, f"Đáp án '{ans}' không thuộc TRUE/FALSE.")

        exp = str(st.get("explanationVi") or "").strip()
        if not exp:
            rep.add_error("MISSING_EXPLANATION_VI", s_loc, "Thiếu explanationVi.")
        else:
            if GENERIC_FALLBACK_RE.search(exp):
                rep.add_error("GENERIC_EXPLANATION_FALLBACK", s_loc, "explanationVi dùng mẫu fallback.")
            _check_text_cleanliness(rep, exp, s_loc, "explanationVi", check_multi_tf=(idx == 1))
            m = EXPLICIT_TF_RE.match(exp)
            if m:
                tok = m.group(1).lower()
                exp_ans = "TRUE" if tok in ("true", "đúng") else "FALSE"
                if ans in VALID_TF_ANSWERS and exp_ans != ans:
                    rep.add_error("ANSWER_EXPLANATION_MISMATCH", s_loc, f"Đáp án {ans} lệch với explanationVi ({exp_ans}).")
    return rep


def validate_part2_cluster(
    cluster: Dict[str, Any],
    report: Optional[ValidationReport] = None,
    public_root: Optional[Path] = None,
    seen_ids: Optional[Set[str]] = None,
) -> ValidationReport:
    rep = report or ValidationReport()
    loc = f"Part 2 ({cluster.get('code', cluster.get('id', '?'))})"

    if seen_ids is not None and cluster.get("id"):
        cid = str(cluster["id"]).strip()
        if cid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", loc, f"Trùng ID cụm '{cid}'.")
        seen_ids.add(cid)

    _validate_media_and_tables(rep, cluster, loc, public_root)

    paras = cluster.get("paragraphs")
    if not isinstance(paras, list) or len(paras) == 0:
        rep.add_error("EMPTY_PART2_PARAGRAPHS", loc, "Cụm Part 2 thiếu paragraphs.")
    else:
        for p_idx, p in enumerate(paras, start=1):
            if not str(p).strip():
                rep.add_error("EMPTY_PART2_PARAGRAPH", f"{loc} • Đoạn {p_idx}", "Đoạn văn rỗng.")
            else:
                _check_text_cleanliness(rep, p, f"{loc} • Đoạn {p_idx}", "paragraph")

    mcqs = cluster.get("mcq")
    if not isinstance(mcqs, list) or len(mcqs) != 3:
        rep.add_error("INVALID_PART2_MCQ_COUNT", loc, f"Mỗi cụm Part 2 phải có 3 câu MCQ (hiện có {len(mcqs) if isinstance(mcqs, list) else 0}).")
        return rep

    for q_idx, q in enumerate(mcqs, start=1):
        q_loc = f"{loc} • Câu {q.get('number', q_idx)}"
        if seen_ids is not None and q.get("id"):
            qid = str(q["id"]).strip()
            if qid in seen_ids:
                rep.add_error("DUPLICATE_QUESTION_ID", q_loc, f"Trùng ID câu hỏi '{qid}'.")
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
                    rep.add_error("DUPLICATE_MCQ_OPTION", f"{q_loc} • {k}", f"Trùng nội dung phương án MCQ: {val!r}")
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
                rep.add_error("ANSWER_EXPLANATION_MISMATCH", q_loc, f"Đáp án {ans} lệch với explanationVi ({m.group(1)}).")
    return rep


def validate_part3_item(
    item: Dict[str, Any],
    report: Optional[ValidationReport] = None,
    public_root: Optional[Path] = None,
    seen_ids: Optional[Set[str]] = None,
) -> ValidationReport:
    rep = report or ValidationReport()
    loc = f"Part 3 Câu {item.get('number', '?')} ({item.get('code', 'no-code')})"

    if seen_ids is not None and item.get("id"):
        qid = str(item["id"]).strip()
        if qid in seen_ids:
            rep.add_error("DUPLICATE_QUESTION_ID", loc, f"Trùng ID câu hỏi '{qid}'.")
        seen_ids.add(qid)

    _validate_media_and_tables(rep, item, loc, public_root)

    if not str(item.get("instruction") or "").strip():
        rep.add_error("EMPTY_MATCHING_INSTRUCTION", loc, "Thiếu instruction cho Part 3.")

    prompts = item.get("prompts")
    if not isinstance(prompts, list) or len(prompts) != 4:
        rep.add_error("INVALID_MATCHING_PROMPT_COUNT", loc, "Part 3 phải có đúng 4 prompts.")
        return rep

    opts = item.get("options") or {}
    seen_opt_vals: Set[str] = set()
    for k in VALID_MATCHING_ANSWERS:
        val = str(opts.get(k) or "").strip()
        if not val:
            rep.add_error("EMPTY_MATCHING_OPTION", f"{loc} • {k}", f"Thiếu lựa chọn cột phải {k}.")
        else:
            _check_text_cleanliness(rep, val, f"{loc} • {k}", f"options.{k}")
            if val in seen_opt_vals:
                rep.add_error("DUPLICATE_MATCHING_OPTION", f"{loc} • {k}", f"Trùng phương án cột phải: {val!r}")
            seen_opt_vals.add(val)

    used_answers: Set[str] = set()
    seen_prompts: Set[str] = set()
    for idx, p in enumerate(prompts, start=1):
        p_loc = f"{loc} • Cặp {idx}"
        pt = str(p.get("text") or "").strip()
        if not pt:
            rep.add_error("EMPTY_MATCHING_PROMPT", p_loc, "Thiếu vế trái.")
        else:
            _check_text_cleanliness(rep, pt, p_loc, "prompt.text")
            if pt in seen_prompts:
                rep.add_error("DUPLICATE_MATCHING_PROMPT", p_loc, f"Trùng vế trái: {pt!r}")
            seen_prompts.add(pt)

        ans = p.get("correctAnswer")
        if ans not in VALID_MATCHING_ANSWERS:
            rep.add_error("INVALID_MATCHING_ANSWER", p_loc, f"Đáp án '{ans}' không thuộc A-F.")
        elif ans in used_answers:
            rep.add_error("DUPLICATE_MATCHING_ANSWER", p_loc, f"Trùng đáp án ghép nối '{ans}'.")
        else:
            used_answers.add(ans)

        exp = str(p.get("explanationVi") or "").strip()
        if not exp:
            rep.add_error("MISSING_EXPLANATION_VI", p_loc, "Thiếu explanationVi.")
        else:
            _check_text_cleanliness(rep, exp, p_loc, "explanationVi", check_multi_match=(idx == 1))
    return rep


def validate_part4_blank(
    blank: Dict[str, Any],
    report: Optional[ValidationReport] = None,
    public_root: Optional[Path] = None,
) -> ValidationReport:
    rep = report or ValidationReport()
    loc = f"Part 4 Câu {blank.get('number', blank.get('index', '?'))}"
    _validate_media_and_tables(rep, blank, loc, public_root)

    prompt = str(blank.get("prompt") or "").strip()
    if not prompt:
        rep.add_error("EMPTY_SHORT_ANSWER_PROMPT", loc, "Thiếu prompt câu trả lời ngắn.")
    else:
        _check_text_cleanliness(rep, prompt, loc, "prompt")

    ans_raw = blank.get("correctAnswer")
    if ans_raw is None or not str(ans_raw).strip():
        rep.add_error("MISSING_SHORT_ANSWER", loc, "Thiếu correctAnswer.")
    else:
        ans_s = str(ans_raw).strip()
        if not SHORT_ANSWER_NUM_RE.match(ans_s):
            rep.add_error(
                "NON_NUMERIC_SHORT_ANSWER",
                loc,
                f"correctAnswer '{ans_s}' không phải số ASCII chuẩn tương thích shortAnswerGrader.",
            )
        else:
            num = float(ans_s)
            if not math.isfinite(num):
                rep.add_error("NON_FINITE_SHORT_ANSWER", loc, f"correctAnswer '{ans_s}' không hữu hạn.")

    if blank.get("tolerance") is not None:
        try:
            tol = float(blank["tolerance"])
            if not math.isfinite(tol) or tol < 0:
                rep.add_error("INVALID_SHORT_ANSWER_TOLERANCE", loc, "tolerance phải >= 0 và hữu hạn.")
        except (TypeError, ValueError):
            rep.add_error("INVALID_SHORT_ANSWER_TOLERANCE", loc, "tolerance không phải số.")

    if blank.get("unit") is not None and not isinstance(blank["unit"], str):
        rep.add_error("INVALID_SHORT_ANSWER_UNIT", loc, "unit phải là chuỗi.")

    if blank.get("acceptedAnswers") is not None:
        acc = blank["acceptedAnswers"]
        if not isinstance(acc, list) or not all(isinstance(x, (str, int, float)) and str(x).strip() for x in acc):
            rep.add_error("INVALID_ACCEPTED_ANSWERS", loc, "acceptedAnswers không hợp lệ.")

    exp = str(blank.get("explanationVi") or "").strip()
    if not exp:
        rep.add_error("MISSING_EXPLANATION_VI", loc, "Thiếu explanationVi.")
    else:
        _check_text_cleanliness(rep, exp, loc, "explanationVi")
    return rep


def validate_exam_dict(
    exam: Dict[str, Any],
    public_root: Optional[Path] = None,
) -> ValidationReport:
    """Validate a complete Schema v2.0 Physics exam dictionary."""
    rep = ValidationReport()

    if exam.get("schemaVersion") != "2.0":
        rep.add_error("INVALID_SCHEMA_VERSION", "root", f"schemaVersion phải là '2.0', nhận '{exam.get('schemaVersion')}'.")
    if not str(exam.get("id") or "").strip():
        rep.add_error("MISSING_EXAM_METADATA", "root", "Thiếu trường id.")
    if exam.get("subjectId") != "physics" or exam.get("subjectSlug") != "vat-ly":
        rep.add_error("INVALID_EXAM_SUBJECT", "root", "subjectId phải là 'physics' và subjectSlug là 'vat-ly'.")
    if not str(exam.get("code") or "").strip() or not str(exam.get("title") or "").strip():
        rep.add_error("MISSING_EXAM_METADATA", "root", "Thiếu code hoặc title.")

    parts = exam.get("parts")
    if not isinstance(parts, dict):
        rep.add_error("MISSING_PARTS", "root", "Thiếu trường parts.")
        return rep

    seen_ids: Set[str] = set()

    part1 = parts.get("part1") or []
    if not isinstance(part1, list) or len(part1) == 0:
        rep.add_error("MISSING_PART", "Part 1", "Thiếu dữ liệu Part 1.")
    else:
        for item in part1:
            validate_part1_item(item, rep, public_root, seen_ids)

    part2 = parts.get("part2") or []
    if not isinstance(part2, list) or len(part2) == 0:
        rep.add_error("MISSING_PART", "Part 2", "Thiếu dữ liệu Part 2.")
    else:
        for cluster in part2:
            validate_part2_cluster(cluster, rep, public_root, seen_ids)

    part3 = parts.get("part3") or []
    if not isinstance(part3, list) or len(part3) == 0:
        rep.add_error("MISSING_PART", "Part 3", "Thiếu dữ liệu Part 3.")
    else:
        for item in part3:
            validate_part3_item(item, rep, public_root, seen_ids)

    part4 = parts.get("part4") or []
    if not isinstance(part4, list) or len(part4) == 0:
        rep.add_error("MISSING_PART", "Part 4", "Thiếu dữ liệu Part 4.")
    else:
        if not any(g.get("type") == "short-answer" for g in part4 if isinstance(g, dict)):
            rep.add_error("MISSING_SHORT_ANSWER_PART4", "Part 4", "Thiếu nhóm short-answer trong Part 4.")
        for grp in part4:
            if grp.get("id"):
                gid = str(grp["id"]).strip()
                if gid in seen_ids:
                    rep.add_error("DUPLICATE_QUESTION_ID", "Part 4", f"Trùng ID '{gid}'.")
                seen_ids.add(gid)
            blanks = grp.get("blanks") or []
            if not blanks:
                rep.add_error("EMPTY_PART4_BLANKS", "Part 4", "Part 4 không có blank nào.")
            seen_blank_ids: Set[str] = set()
            for b in blanks:
                bid = str(b.get("id", ""))
                if bid in seen_blank_ids:
                    rep.add_error("DUPLICATE_SUBITEM_ID", "Part 4", f"Trùng blank id '{bid}'.")
                seen_blank_ids.add(bid)
                validate_part4_blank(b, rep, public_root)

    return rep
