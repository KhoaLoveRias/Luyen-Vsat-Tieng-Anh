"""Core exact-arithmetic, LaTeX formatting, distractor, and Schema v2.0 utilities for V-SAT Math."""

from __future__ import annotations

import math
import random
from fractions import Fraction
from typing import Any, Callable, Dict, Iterable, List, Optional, Sequence, Tuple, Union

MCQ_LETTERS = ("A", "B", "C", "D")
MATCH_LETTERS = ("A", "B", "C", "D", "E", "F")
TF_LABELS = ("a", "b", "c", "d")

NumberLike = Union[int, float, Fraction]


def make_rng(seed: int) -> random.Random:
    """Create a deterministic Random instance from an integer seed."""
    return random.Random(seed)


def _clean_zero(val: float) -> float:
    return 0.0 if abs(val) < 1e-12 else float(val)


def to_fraction(val: NumberLike) -> Fraction:
    """Convert int/Fraction/float into an exact Fraction."""
    if isinstance(val, Fraction):
        return val
    if isinstance(val, int):
        return Fraction(val, 1)
    return Fraction(str(val))


# ---------------------------------------------------------------------------
# Number & Vietnamese LaTeX Formatters
# ---------------------------------------------------------------------------
def fmt_num(
    val: float,
    decimals: int = 2,
    strip_zeros: bool = True,
    decimal_sep: str = "{,}",
) -> str:
    """Format a finite number cleanly for KaTeX (`{,}`), Vietnamese prose (`,`), or ASCII (`.`)."""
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
    return fmt_num(float(val), decimals=decimals, strip_zeros=strip_zeros, decimal_sep="{,}")


def fmt_num_vn(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format number for plain Vietnamese prose / SVG labels using `,`."""
    return fmt_num(float(val), decimals=decimals, strip_zeros=strip_zeros, decimal_sep=",")


def fmt_vn(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Alias for fmt_num_vn."""
    return fmt_num_vn(val, decimals=decimals, strip_zeros=strip_zeros)


def fmt_ans(val: NumberLike, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format canonical short-answer string using ASCII dot `.` compatible with shortAnswerGrader."""
    return fmt_num(float(val), decimals=decimals, strip_zeros=strip_zeros, decimal_sep=".")


def fmt_frac(val: Union[Fraction, int, Tuple[int, int]], inline_sign: bool = False) -> str:
    """Format an exact integer or Fraction into clean KaTeX (e.g. `-\\frac{3}{2}` or `5`)."""
    if isinstance(val, tuple):
        f = Fraction(val[0], val[1])
    elif isinstance(val, Fraction):
        f = val
    else:
        f = Fraction(int(val), 1)

    if f.denominator == 1:
        if inline_sign and f.numerator > 0:
            return f"+{f.numerator}"
        return str(f.numerator)

    sign = "-" if f.numerator < 0 else ("+" if inline_sign else "")
    return f"{sign}\\frac{{{abs(f.numerator)}}}{{{f.denominator}}}"


def fmt_sqrt_exact(radicand: int, coeff_num: int = 1, coeff_den: int = 1) -> str:
    """Simplify coeff * sqrt(radicand) into clean LaTeX, e.g. `\\frac{3\\sqrt{2}}{2}`."""
    if radicand < 0:
        raise ValueError("Radicand must be non-negative")
    if radicand == 0 or coeff_num == 0:
        return "0"
    out_factor = 1
    rem = radicand
    d = 2
    while d * d <= rem:
        while rem % (d * d) == 0:
            out_factor *= d
            rem //= d * d
        d += 1
    frac = Fraction(coeff_num * out_factor, coeff_den)
    sign = "-" if frac < 0 else ""
    num = abs(frac.numerator)
    den = frac.denominator
    if rem == 1:
        return fmt_frac(frac)
    if num == 1:
        top = f"\\sqrt{{{rem}}}"
    else:
        top = f"{num}\\sqrt{{{rem}}}"
    if den == 1:
        return f"{sign}{top}"
    return f"{sign}\\frac{{{top}}}{{{den}}}"


def fmt_poly(coeffs: Sequence[NumberLike], var: str = "x") -> str:
    """Format polynomial from descending coefficients [a_n, a_{n-1}, ..., a_0] in clean LaTeX."""
    deg = len(coeffs) - 1
    terms: List[str] = []
    for idx, raw_c in enumerate(coeffs):
        c = to_fraction(raw_c)
        power = deg - idx
        if c == 0:
            continue
        is_first = len(terms) == 0
        sign = ""
        if c < 0:
            sign = "-" if is_first else " - "
        elif not is_first:
            sign = " + "
        ac = abs(c)
        if power == 0:
            body = fmt_frac(ac)
        else:
            var_part = var if power == 1 else f"{var}^{{{power}}}"
            if ac == 1:
                body = var_part
            else:
                body = f"{fmt_frac(ac)}{var_part}"
        terms.append(f"{sign}{body}")
    return "".join(terms) if terms else "0"


def fmt_linear_combo(terms_with_vars: Sequence[Tuple[NumberLike, str]], const: NumberLike = 0) -> str:
    """Format a linear combination like `2x - 3y + z - 5` cleanly."""
    parts: List[str] = []
    for raw_c, var_name in terms_with_vars:
        c = to_fraction(raw_c)
        if c == 0:
            continue
        is_first = len(parts) == 0
        sign = ("-" if is_first else " - ") if c < 0 else ("" if is_first else " + ")
        ac = abs(c)
        body = var_name if ac == 1 else f"{fmt_frac(ac)}{var_name}"
        parts.append(f"{sign}{body}")
    c0 = to_fraction(const)
    if c0 != 0 or not parts:
        is_first = len(parts) == 0
        sign = ("-" if is_first else " - ") if c0 < 0 else ("" if is_first else " + ")
        parts.append(f"{sign}{fmt_frac(abs(c0))}")
    return "".join(parts)


def fmt_coord(*coords: NumberLike) -> str:
    """Format 2D or 3D point/vector coordinates using Vietnamese semicolon, e.g. `(1; -2; \\frac{1}{2})`."""
    items = [fmt_frac(to_fraction(c)) for c in coords]
    return f"({'; '.join(items)})"


def fmt_plane(a: int, b: int, c: int, d: int) -> str:
    """Format plane equation `ax + by + cz + d = 0` simplified by GCD with positive leading term."""
    g = math.gcd(math.gcd(abs(a), abs(b)), math.gcd(abs(c), abs(d)))
    if g > 1:
        a, b, c, d = a // g, b // g, c // g, d // g
    for coeff in (a, b, c):
        if coeff != 0:
            if coeff < 0:
                a, b, c, d = -a, -b, -c, -d
            break
    lhs = fmt_linear_combo([(a, "x"), (b, "y"), (c, "z")], const=d)
    return f"{lhs} = 0"


def fmt_line_param(
    point: Tuple[NumberLike, NumberLike, NumberLike],
    direction: Tuple[NumberLike, NumberLike, NumberLike],
    param: str = "t",
) -> str:
    """Format 3D parametric line using `\\begin{cases}...\\end{cases}`."""
    rows: List[str] = []
    for var_name, p_raw, v_raw in zip(("x", "y", "z"), point, direction):
        p = to_fraction(p_raw)
        v = to_fraction(v_raw)
        if p == 0 and v == 0:
            rhs = "0"
        elif p == 0:
            if v == 1:
                rhs = param
            elif v == -1:
                rhs = f"-{param}"
            else:
                rhs = f"{fmt_frac(v)}{param}"
        elif v == 0:
            rhs = fmt_frac(p)
        else:
            p_str = fmt_frac(p)
            sign = " + " if v > 0 else " - "
            av = abs(v)
            v_str = param if av == 1 else f"{fmt_frac(av)}{param}"
            rhs = f"{p_str}{sign}{v_str}"
        rows.append(f"{var_name} = {rhs}")
    return "\\begin{cases} " + " \\\\ ".join(rows) + " \\end{cases}"


def fmt_line_canonical(
    point: Tuple[int, int, int],
    direction: Tuple[int, int, int],
) -> str:
    """Format 3D canonical line `(x - x0)/a = (y - y0)/b = (z - z0)/c` (requires a,b,c != 0)."""
    parts: List[str] = []
    for var_name, p, v in zip(("x", "y", "z"), point, direction):
        if v == 0:
            raise ValueError("Canonical line requires non-zero direction components")
        if p == 0:
            num = var_name
        elif p > 0:
            num = f"{var_name} - {p}"
        else:
            num = f"{var_name} + {abs(p)}"
        parts.append(f"\\frac{{{num}}}{{{v}}}")
    return " = ".join(parts)


def fmt_sphere(center: Tuple[int, int, int], r_sq: int) -> str:
    """Format sphere equation `(x - a)^2 + (y - b)^2 + (z - c)^2 = R^2`."""
    terms: List[str] = []
    for var_name, c in zip(("x", "y", "z"), center):
        if c == 0:
            terms.append(f"{var_name}^2")
        elif c > 0:
            terms.append(f"({var_name} - {c})^2")
        else:
            terms.append(f"({var_name} + {abs(c)})^2")
    return " + ".join(terms) + f" = {r_sq}"


def round_for_short_answer(
    val: NumberLike, decimals: int = 2
) -> Tuple[str, Optional[float], Optional[List[str]]]:
    """Return (correctAnswer, tolerance, acceptedAnswers) tuned for shortAnswerGrader.js."""
    fval = float(val)
    if not math.isfinite(fval):
        raise ValueError(f"Non-finite short answer: {val}")
    rounded = round(_clean_zero(fval), decimals)
    rounded = _clean_zero(rounded)
    if decimals == 0 or abs(rounded - round(rounded)) < 1e-9:
        canon = str(int(round(rounded)))
        return canon, 0.0, None
    canon = fmt_ans(rounded, decimals=decimals, strip_zeros=True)
    fixed = fmt_ans(rounded, decimals=decimals, strip_zeros=False)
    tol = round(10.0 ** (-decimals), decimals + 1)
    accepted = [canon, fixed] if fixed != canon else None
    return canon, tol, accepted


# ---------------------------------------------------------------------------
# Distractor & MCQ Generators
# ---------------------------------------------------------------------------
def make_numeric_mcq_options(
    rng: random.Random,
    correct_val: NumberLike,
    candidate_wrongs: Sequence[NumberLike],
    formatter: Callable[[float], str],
    allow_negative: bool = True,
    min_abs_diff: float = 1e-6,
    fallback_offsets: Sequence[float] = (1.0, -1.0, 2.0, -2.0, 0.5, -0.5, 3.0, -3.0),
) -> Tuple[Dict[str, str], str]:
    """Build 4 strictly unique MCQ options (A-D) from computed correct value + distractors."""
    c_float = float(correct_val)
    if not math.isfinite(c_float):
        raise ValueError(f"Non-finite correct_val: {correct_val}")

    correct_str = formatter(c_float)
    chosen_vals: List[float] = [c_float]
    chosen_strs: List[str] = [correct_str]

    def _try_add(v: float) -> bool:
        if not math.isfinite(v):
            return False
        if not allow_negative and v < 0:
            return False
        for cv in chosen_vals:
            if abs(v - cv) <= min_abs_diff:
                return False
        s = formatter(v)
        if not s or s in chosen_strs:
            return False
        chosen_vals.append(v)
        chosen_strs.append(s)
        return True

    for w in candidate_wrongs:
        if len(chosen_strs) >= 4:
            break
        _try_add(float(w))

    for off in fallback_offsets:
        if len(chosen_strs) >= 4:
            break
        _try_add(c_float + off)

    step = max(abs(c_float) * 0.2, 1.0)
    k = 1
    while len(chosen_strs) < 4 and k <= 25:
        _try_add(c_float + k * step)
        if len(chosen_strs) < 4:
            _try_add(c_float - k * step)
        k += 1

    if len(chosen_strs) != 4 or len(set(chosen_strs)) != 4:
        raise RuntimeError(f"Could not generate 4 unique MCQ options for {correct_val}: {chosen_strs}")

    tagged = [(s, idx == 0) for idx, s in enumerate(chosen_strs)]
    rng.shuffle(tagged)
    options: Dict[str, str] = {}
    correct_letter = "A"
    for letter, (text, is_corr) in zip(MCQ_LETTERS, tagged):
        options[letter] = text
        if is_corr:
            correct_letter = letter
    return options, correct_letter


def make_text_mcq_options(
    rng: random.Random,
    correct_text: str,
    wrong_texts: Sequence[str],
) -> Tuple[Dict[str, str], str]:
    """Build 4 strictly unique text/LaTeX MCQ options (A-D) and return (options, correct_letter)."""
    c = correct_text.strip()
    wrongs: List[str] = []
    for w in wrong_texts:
        ws = w.strip()
        if ws and ws != c and ws not in wrongs:
            wrongs.append(ws)
        if len(wrongs) == 3:
            break
    if len(wrongs) != 3:
        raise ValueError(f"Need 3 unique wrong options distinct from correct option: {c!r}")
    tagged = [(c, True)] + [(w, False) for w in wrongs]
    rng.shuffle(tagged)
    options: Dict[str, str] = {}
    correct_letter = "A"
    for letter, (text, is_corr) in zip(MCQ_LETTERS, tagged):
        options[letter] = text
        if is_corr:
            correct_letter = letter
    return options, correct_letter


# ---------------------------------------------------------------------------
# Schema v2.0 Builders (100% compatible with vat-ly & web app parsers)
# ---------------------------------------------------------------------------
def make_statement(text: str, is_true: bool, explanation_vi: str) -> Dict[str, Any]:
    """Create a raw statement dict for a Part 1 statement pool."""
    return {
        "text": text.strip(),
        "correctAnswer": "TRUE" if is_true else "FALSE",
        "explanationVi": explanation_vi.strip(),
    }


def select_statements_from_pool(
    rng: random.Random,
    pool: Sequence[Dict[str, Any]],
    count: int = 4,
    preserve_order: bool = False,
) -> List[Dict[str, Any]]:
    """Select `count` statements with balanced TRUE/FALSE mix."""
    if len(pool) < count:
        raise ValueError(f"Statement pool too small ({len(pool)} < {count})")

    if len(pool) == count:
        selected = list(pool)
    else:
        trues = [s for s in pool if s["correctAnswer"] == "TRUE"]
        falses = [s for s in pool if s["correctAnswer"] == "FALSE"]
        if len(trues) >= 2 and len(falses) >= 2 and count == 4:
            splits: List[Tuple[int, int]] = [(2, 2), (2, 2)]
            if len(trues) >= 3 and len(falses) >= 1:
                splits.append((3, 1))
            if len(trues) >= 1 and len(falses) >= 3:
                splits.append((1, 3))
            n_t, n_f = rng.choice(splits)
            selected = rng.sample(trues, n_t) + rng.sample(falses, n_f)
        else:
            selected = rng.sample(list(pool), count)

    if not preserve_order:
        rng.shuffle(selected)

    formatted: List[Dict[str, Any]] = []
    for idx, st in enumerate(selected, start=1):
        formatted.append(
            {
                "id": idx,
                "index": idx,
                "label": TF_LABELS[idx - 1],
                "text": st["text"],
                "correctAnswer": st["correctAnswer"],
                "explanationVi": st["explanationVi"],
            }
        )
    return formatted


def build_part1_item(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    title: str,
    content: str,
    statement_pool: Sequence[Dict[str, Any]],
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
    preserve_order: bool = False,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 1 True/False problem."""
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
    if tables:
        item["tables"] = tables
    item["statements"] = select_statements_from_pool(
        rng, statement_pool, count=4, preserve_order=preserve_order
    )
    return item


def build_part2_mcq(
    q_id: str,
    number: int,
    q_type: str,
    question: str,
    options: Dict[str, str],
    correct_answer: str,
    explanation_vi: str,
) -> Dict[str, Any]:
    """Assemble one MCQ item inside a Part 2 cluster."""
    return {
        "id": q_id,
        "number": number,
        "type": q_type,
        "question": question.strip(),
        "options": options,
        "correctAnswer": correct_answer,
        "explanationVi": explanation_vi.strip(),
    }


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
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 2 context cluster."""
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
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 3 4x6 Matching question."""
    if len(pairs) != 4:
        raise ValueError(f"Part 3 needs exactly 4 pairs, got {len(pairs)}")
    if len(distractors) != 2:
        raise ValueError(f"Part 3 needs exactly 2 distractors, got {len(distractors)}")

    right_entries: List[Tuple[str, Optional[int], str]] = []
    for idx, (_, opt_text, _) in enumerate(pairs):
        right_entries.append((opt_text.strip(), idx, ""))
    for d_text, d_reason in distractors:
        right_entries.append((d_text.strip(), None, d_reason.strip()))

    opt_texts = [e[0] for e in right_entries]
    if len(set(opt_texts)) != 6:
        raise ValueError(f"Part 3 right-column options must be 6 unique strings: {opt_texts}")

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
    """Assemble a complete Schema v2.0 V-SAT Math exam JSON object (90 min, 25 Qs, 150 pts)."""
    num_str = f"{exam_number:03d}"
    exam_id = f"toan-{num_str}"
    total_q = (
        len(part1)
        + sum(len(c.get("mcq", [])) + len(c.get("tfGroups", [])) for c in part2)
        + len(part3)
        + sum(len(g.get("blanks", [])) for g in part4)
    )
    return {
        "schemaVersion": "2.0",
        "id": exam_id,
        "subjectId": "math",
        "subjectSlug": "toan",
        "examNumber": exam_number,
        "code": f"Đề {num_str}",
        "title": title or f"Đề thi luyện tập V-SAT Toán học {num_str}",
        "duration": "90 phút • 150 điểm",
        "durationSeconds": 5400,
        "totalQuestions": total_q,
        "parts": {
            "part1": part1,
            "part2": part2,
            "part3": part3,
            "part4": part4,
        },
    }
