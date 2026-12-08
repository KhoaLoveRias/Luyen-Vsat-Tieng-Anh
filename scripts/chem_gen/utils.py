"""Core chemistry constants, exact Fraction arithmetic, mhchem/LaTeX formatters, and Schema v2.0 builders."""

from __future__ import annotations

import math
import random
from fractions import Fraction
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

MCQ_LETTERS = ("A", "B", "C", "D")
MATCH_LETTERS = ("A", "B", "C", "D", "E", "F")
TF_LABELS = ("a", "b", "c", "d")

NumberLike = Union[int, float, Fraction]

# Standard Atomic Masses (matching exam header note)
ATOMIC_MASS: Dict[str, Fraction] = {
    "H": Fraction(1, 1),
    "Li": Fraction(7, 1),
    "C": Fraction(12, 1),
    "N": Fraction(14, 1),
    "O": Fraction(16, 1),
    "F": Fraction(19, 1),
    "Na": Fraction(23, 1),
    "Mg": Fraction(24, 1),
    "Al": Fraction(27, 1),
    "Si": Fraction(28, 1),
    "P": Fraction(31, 1),
    "S": Fraction(32, 1),
    "Cl": Fraction(71, 2),  # 35.5
    "K": Fraction(39, 1),
    "Ca": Fraction(40, 1),
    "Cr": Fraction(52, 1),
    "Mn": Fraction(55, 1),
    "Fe": Fraction(56, 1),
    "Ni": Fraction(59, 1),
    "Cu": Fraction(64, 1),
    "Zn": Fraction(65, 1),
    "Br": Fraction(80, 1),
    "Ag": Fraction(108, 1),
    "Ba": Fraction(137, 1),
    "Pb": Fraction(207, 1),
}

# Standard molar volume at đkc (25°C, 1 bar) according to GDPT 2018
V_M: Fraction = Fraction(2479, 100)  # 24.79 L/mol
FARADAY: int = 96500  # C/mol

# Standard reduction potentials E° (V) at 298 K (GDPT 2018 textbook values)
E0_TABLE: Dict[str, Fraction] = {
    "Li+/Li": Fraction(-3040, 1000),
    "K+/K": Fraction(-2924, 1000),
    "Na+/Na": Fraction(-2713, 1000),
    "Mg2+/Mg": Fraction(-2356, 1000),
    "Al3+/Al": Fraction(-1676, 1000),
    "Zn2+/Zn": Fraction(-763, 1000),
    "Fe2+/Fe": Fraction(-440, 1000),
    "Ni2+/Ni": Fraction(-257, 1000),
    "Sn2+/Sn": Fraction(-138, 1000),
    "Pb2+/Pb": Fraction(-126, 1000),
    "2H+/H2": Fraction(0, 1),
    "Cu2+/Cu": Fraction(340, 1000),
    "Fe3+/Fe2+": Fraction(771, 1000),
    "Ag+/Ag": Fraction(799, 1000),
    "Au3+/Au": Fraction(1520, 1000),
}


def make_rng(seed: int) -> random.Random:
    """Create a deterministic Random instance from an integer seed."""
    return random.Random(seed)


def _clean_zero(val: float) -> float:
    return 0.0 if abs(val) < 1e-12 else float(val)


def to_fraction(val: NumberLike) -> Fraction:
    if isinstance(val, Fraction):
        return val
    if isinstance(val, int):
        return Fraction(val, 1)
    return Fraction(str(val))


def molar_mass(formula_counts: Dict[str, int]) -> Fraction:
    """Compute exact molar mass from element counts dictionary, e.g. {'C': 4, 'H': 8, 'O': 2}."""
    total = Fraction(0, 1)
    for elem, count in formula_counts.items():
        if elem not in ATOMIC_MASS:
            raise KeyError(f"Unknown element symbol: {elem}")
        total += ATOMIC_MASS[elem] * int(count)
    return total


# ---------------------------------------------------------------------------
# Number, Vietnamese & mhchem/LaTeX Formatters
# ---------------------------------------------------------------------------
def fmt_num(
    val: NumberLike,
    decimals: int = 2,
    strip_zeros: bool = True,
    decimal_sep: str = "{,}",
) -> str:
    fval = float(val)
    if not math.isfinite(fval):
        raise ValueError(f"Non-finite value cannot be formatted: {val}")
    v = round(_clean_zero(fval), decimals)
    v = _clean_zero(v)
    if decimals <= 0:
        s = str(int(round(v)))
    else:
        s = f"{v:.{decimals}f}"
        if strip_zeros and "." in s:
            s = s.rstrip("0").rstrip(".")
    if decimal_sep != ".":
        s = s.replace(".", decimal_sep)
    return s


def fmt_tex(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format number for KaTeX inline/display math using Vietnamese comma `{,}`."""
    return fmt_num(val, decimals=decimals, strip_zeros=strip_zeros, decimal_sep="{,}")


def fmt_vn(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format number for Vietnamese prose or SVG text using `,`."""
    return fmt_num(val, decimals=decimals, strip_zeros=strip_zeros, decimal_sep=",")


def fmt_ans(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format canonical short-answer string using ASCII dot `.` compatible with shortAnswerGrader."""
    return fmt_num(val, decimals=decimals, strip_zeros=strip_zeros, decimal_sep=".")


def fmt_signed_tex(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format signed number for KaTeX (e.g. `+0{,}34` or `-0{,}763`)."""
    fval = float(val)
    s = fmt_tex(abs(fval), decimals=decimals, strip_zeros=strip_zeros)
    if fval > 1e-12:
        return f"+{s}"
    if fval < -1e-12:
        return f"-{s}"
    return "0"


def ce(expr: str) -> str:
    """Wrap chemical expression in inline KaTeX mhchem `$\\ce{...}$`."""
    return f"$\\ce{{{expr}}}$"


def ce_block(expr: str) -> str:
    """Wrap chemical reaction in display KaTeX mhchem `$$\\ce{...}$$`."""
    return f"$$\\ce{{{expr}}}$$"


def round_for_short_answer(
    val: NumberLike, decimals: int = 2
) -> Tuple[str, Optional[float], Optional[List[str]]]:
    """Return `(canonical_str, tolerance, accepted_answers)` compatible with shortAnswerGrader.js."""
    fval = float(val)
    if not math.isfinite(fval):
        raise ValueError(f"Non-finite short answer value: {val}")
    rounded = round(_clean_zero(fval), decimals)
    rounded = _clean_zero(rounded)

    if decimals == 0 or abs(rounded - round(rounded)) < 1e-9:
        canon = str(int(round(rounded)))
        return canon, None, None

    canon = fmt_ans(rounded, decimals=decimals, strip_zeros=True)
    fixed = fmt_ans(rounded, decimals=decimals, strip_zeros=False)
    tol = 0.01 if decimals >= 2 else 0.1
    accepted = [canon]
    if fixed != canon:
        accepted.append(fixed)
    return canon, tol, accepted if len(accepted) > 1 else None


# ---------------------------------------------------------------------------
# Distractor & Shuffle Helpers
# ---------------------------------------------------------------------------
def make_numeric_distractors(
    correct_val: NumberLike,
    candidates: Sequence[NumberLike],
    formatter,
    rng: random.Random,
    count: int = 3,
) -> List[str]:
    """Select `count` distinct formatted distractor strings guaranteed distinct from correct value."""
    correct_str = formatter(correct_val)
    seen = {correct_str}
    result: List[str] = []
    pool = list(candidates)
    rng.shuffle(pool)
    for cand in pool:
        try:
            s = formatter(cand)
        except Exception:
            continue
        if s not in seen:
            seen.add(s)
            result.append(s)
            if len(result) == count:
                return result
    # Deterministic fallback offsets if candidate pool was too small
    f_corr = float(correct_val)
    step = max(abs(f_corr) * 0.15, 1.0)
    mult = 1
    while len(result) < count:
        for sign in (1, -1):
            cand = f_corr + sign * mult * step
            if f_corr > 0 and cand <= 0:
                continue
            s = formatter(cand)
            if s not in seen:
                seen.add(s)
                result.append(s)
                if len(result) == count:
                    return result
        mult += 1
    return result


# ---------------------------------------------------------------------------
# Schema v2.0 Builders (100% compatible with syncExams.mjs & validateExams.mjs)
# ---------------------------------------------------------------------------
def build_part1_item(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    title: str,
    content: str,
    statements: Sequence[Tuple[str, bool, str]],
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    images: Optional[List[Dict[str, str]]] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
    shuffle_statements: bool = True,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 1 True/False item (4 statements)."""
    if len(statements) != 4:
        raise ValueError(f"Part 1 item {code} must have 4 statements, got {len(statements)}")

    stmt_list = list(statements)
    if shuffle_statements:
        rng.shuffle(stmt_list)

    built_stmts: List[Dict[str, Any]] = []
    for idx, (text, is_true, exp_vi) in enumerate(stmt_list, start=1):
        built_stmts.append(
            {
                "id": idx,
                "index": idx,
                "label": TF_LABELS[idx - 1],
                "text": text.strip(),
                "correctAnswer": "TRUE" if is_true else "FALSE",
                "explanationVi": exp_vi.strip(),
            }
        )

    item: Dict[str, Any] = {
        "code": code,
        "id": item_id,
        "examId": exam_id,
        "kind": "problem",
        "number": number,
        "title": title.strip(),
        "content": content.strip(),
    }
    if image:
        item["image"] = image
    if image_caption:
        item["imageCaption"] = image_caption.strip()
    if images:
        item["images"] = images
    if tables:
        item["tables"] = tables
    item["statements"] = built_stmts
    return item


def build_part2_mcq(
    rng: random.Random,
    mcq_id: str,
    number: int,
    question: str,
    correct_option: str,
    distractors: Sequence[str],
    explanation_vi: str,
    q_type: str = "detail",
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 2 MCQ item with shuffled unique A/B/C/D options."""
    if len(distractors) != 3:
        raise ValueError(f"MCQ {mcq_id} needs exactly 3 distractors, got {len(distractors)}")

    entries: List[Tuple[str, bool]] = [(correct_option.strip(), True)]
    for d in distractors:
        entries.append((d.strip(), False))

    unique_texts = {e[0] for e in entries}
    if len(unique_texts) != 4:
        raise ValueError(f"MCQ {mcq_id} has duplicate options: {[e[0] for e in entries]}")

    rng.shuffle(entries)
    options: Dict[str, str] = {}
    correct_letter = "A"
    for letter, (opt_text, is_correct) in zip(MCQ_LETTERS, entries):
        options[letter] = opt_text
        if is_correct:
            correct_letter = letter

    mcq: Dict[str, Any] = {
        "id": mcq_id,
        "number": number,
        "type": q_type,
        "question": question.strip(),
    }
    if image:
        mcq["image"] = image
    if image_caption:
        mcq["imageCaption"] = image_caption.strip()
    if tables:
        mcq["tables"] = tables
    mcq["options"] = options
    mcq["correctAnswer"] = correct_letter
    mcq["explanationVi"] = explanation_vi.strip()
    return mcq


def build_part2_cluster(
    code: str,
    cluster_id: str,
    exam_id: str,
    title: str,
    instruction: str,
    paragraphs: Sequence[str],
    mcq: List[Dict[str, Any]],
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    images: Optional[List[Dict[str, str]]] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 2 cluster with 3 MCQs."""
    cluster: Dict[str, Any] = {
        "code": code,
        "id": cluster_id,
        "examId": exam_id,
        "title": title.strip(),
        "instruction": instruction.strip(),
        "paragraphs": [p.strip() for p in paragraphs if p.strip()],
    }
    if image:
        cluster["image"] = image
    if image_caption:
        cluster["imageCaption"] = image_caption.strip()
    if images:
        cluster["images"] = images
    if tables:
        cluster["tables"] = tables
    cluster["tfGroups"] = []
    cluster["mcq"] = mcq
    return cluster


def build_part3_item(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    instruction: str,
    pairs: Sequence[Tuple[str, str, str]],
    distractors: Sequence[Tuple[str, str]],
    content: Optional[str] = None,
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 3 4x6 Matching question."""
    if len(pairs) != 4:
        raise ValueError(f"Part 3 {code} needs exactly 4 pairs, got {len(pairs)}")
    if len(distractors) != 2:
        raise ValueError(f"Part 3 {code} needs exactly 2 distractors, got {len(distractors)}")

    right_entries: List[Tuple[str, Optional[int], str]] = []
    for idx, (_, opt_text, _) in enumerate(pairs):
        right_entries.append((opt_text.strip(), idx, ""))
    for d_text, d_reason in distractors:
        right_entries.append((d_text.strip(), None, d_reason.strip()))

    opt_texts = [e[0] for e in right_entries]
    if len(set(opt_texts)) != 6:
        raise ValueError(f"Part 3 {code} right-column options must be 6 unique strings: {opt_texts}")

    rng.shuffle(right_entries)
    options: Dict[str, str] = {}
    pair_to_letter: Dict[int, str] = {}
    distractor_parts: List[str] = []

    for letter, (opt_text, pair_idx, reason) in zip(MATCH_LETTERS, right_entries):
        options[letter] = opt_text
        if pair_idx is not None:
            pair_to_letter[pair_idx] = letter
        else:
            distractor_parts.append(f"{letter} ({reason})" if reason else letter)

    prompts: List[Dict[str, Any]] = []
    for i, (p_text, _, exp_vi) in enumerate(pairs, start=1):
        prompts.append(
            {
                "id": i,
                "index": i,
                "text": p_text.strip(),
                "correctAnswer": pair_to_letter[i - 1],
                "explanationVi": exp_vi.strip(),
            }
        )

    distractors_note = f"{' và '.join(distractor_parts)} là 2 phương án nhiễu."

    item: Dict[str, Any] = {
        "code": code,
        "id": item_id,
        "examId": exam_id,
        "number": number,
        "category": "reading-match",
        "instruction": instruction.strip(),
    }
    if content:
        item["content"] = content.strip()
    if image:
        item["image"] = image
    if image_caption:
        item["imageCaption"] = image_caption.strip()
    if tables:
        item["tables"] = tables
    item["prompts"] = prompts
    item["options"] = options
    item["distractors"] = distractors_note
    return item


def build_part4_blank(
    index: int,
    number: int,
    prompt: str,
    correct_val: NumberLike,
    unit: str,
    explanation_vi: str,
    decimals: int = 2,
    tolerance: Optional[float] = None,
    accepted_answers: Optional[List[str]] = None,
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble one short-answer blank for Part 4."""
    canon, auto_tol, auto_acc = round_for_short_answer(correct_val, decimals=decimals)
    final_tol = auto_tol if tolerance is None else float(tolerance)
    final_acc = accepted_answers if accepted_answers is not None else auto_acc

    blank: Dict[str, Any] = {
        "id": index,
        "index": index,
        "number": number,
        "prompt": prompt.strip(),
        "correctAnswer": canon,
    }
    if final_acc:
        blank["acceptedAnswers"] = final_acc
    if final_tol is not None and final_tol > 0:
        blank["tolerance"] = final_tol
    if unit:
        blank["unit"] = unit
    if image:
        blank["image"] = image
    if image_caption:
        blank["imageCaption"] = image_caption.strip()
    if tables:
        blank["tables"] = tables
    blank["explanationVi"] = explanation_vi.strip()
    return blank


def build_part4_group(
    code: str,
    group_id: str,
    exam_id: str,
    blanks: List[Dict[str, Any]],
    title: str = "Phần IV: Trả lời ngắn (Câu 21–25)",
    instruction: str = (
        "Tính toán và nhập kết quả số vào từng ô "
        "(chấp nhận dấu chấm `.` hoặc dấu phẩy `,`, làm tròn theo yêu cầu đề bài)."
    ),
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 4 short-answer container."""
    return {
        "code": code,
        "id": group_id,
        "examId": exam_id,
        "type": "short-answer",
        "title": title,
        "instruction": instruction,
        "blanks": blanks,
    }


def make_table(title: str, headers: Sequence[str], rows: Sequence[Sequence[Any]]) -> Dict[str, Any]:
    """Create a Schema v2.0 data table object."""
    return {
        "title": title.strip(),
        "headers": [str(h) for h in headers],
        "rows": [[str(cell) for cell in row] for row in rows],
    }


def build_exam_shell(
    exam_number: int,
    part1: List[Dict[str, Any]],
    part2: List[Dict[str, Any]],
    part3: List[Dict[str, Any]],
    part4: List[Dict[str, Any]],
    title: Optional[str] = None,
) -> Dict[str, Any]:
    """Assemble a complete Schema v2.0 V-SAT Chemistry exam JSON object (60 min, 25 Qs, 150 pts)."""
    num_str = f"{exam_number:03d}"
    exam_id = f"hoa-hoc-{num_str}"
    total_q = (
        len(part1)
        + sum(len(c.get("mcq", [])) + len(c.get("tfGroups", [])) for c in part2)
        + len(part3)
        + sum(len(g.get("blanks", [])) for g in part4)
    )
    return {
        "schemaVersion": "2.0",
        "id": exam_id,
        "subjectId": "chemistry",
        "subjectSlug": "hoa-hoc",
        "examNumber": exam_number,
        "code": f"Đề {num_str}",
        "title": title or f"Đề thi luyện tập V-SAT Hóa học {num_str}",
        "duration": "60 phút • 150 điểm",
        "durationSeconds": 3600,
        "totalQuestions": total_q,
        "parts": {
            "part1": part1,
            "part2": part2,
            "part3": part3,
            "part4": part4,
        },
    }
