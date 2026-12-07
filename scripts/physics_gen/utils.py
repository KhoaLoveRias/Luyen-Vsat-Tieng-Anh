"""Core numerical, LaTeX formatting, distractor, and Schema v2.0 builder utilities."""

from __future__ import annotations

import math
import random
from typing import Any, Callable, Dict, Iterable, List, Optional, Sequence, Tuple

# ---------------------------------------------------------------------------
# Standard GDPT 2018 Physics Constants
# ---------------------------------------------------------------------------
R_SI = 8.31           # J/(mol.K)
R_ATM = 0.082         # atm.L/(mol.K)
K_B = 1.38e-23        # J/K
N_A = 6.02e23         # mol^-1
UC2_MEV = 931.5       # MeV/u
E_CHARGE = 1.6e-19    # C
M_PROTON_U = 1.007276
M_NEUTRON_U = 1.008665
C_WATER = 4200.0      # J/(kg.K)
P_ATM_PA = 1.013e5    # Pa
LN2 = math.log(2.0)
K_COULOMB = 9.0e9     # N.m^2/C^2
M_ELECTRON = 9.1e-31  # kg
C_LIGHT = 3.0e8       # m/s
EPSILON_0 = 8.854e-12 # F/m
G_STD = 9.8           # m/s^2

MCQ_LETTERS = ("A", "B", "C", "D")
MATCH_LETTERS = ("A", "B", "C", "D", "E", "F")
TF_LABELS = ("a", "b", "c", "d")


def make_rng(seed: int) -> random.Random:
    """Create a deterministic Random instance from an integer seed."""
    return random.Random(seed)


def _clean_zero(val: float) -> float:
    return 0.0 if abs(val) < 1e-12 else float(val)


def fmt_num(
    val: float,
    decimals: int = 2,
    strip_zeros: bool = True,
    decimal_sep: str = "{,}",
) -> str:
    """Format a finite number cleanly for KaTeX (`{,}`), Vietnamese prose (`,`), or ASCII (`.`)."""
    if not math.isfinite(val):
        raise ValueError(f"Non-finite value cannot be formatted: {val}")
    v = round(_clean_zero(val), decimals)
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


def fmt_tex(val: float, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format number for KaTeX inline/display math using Vietnamese comma `{,}`."""
    return fmt_num(val, decimals=decimals, strip_zeros=strip_zeros, decimal_sep="{,}")


def fmt_vn(val: float, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format number for plain Vietnamese prose / SVG labels using `,`."""
    return fmt_num(val, decimals=decimals, strip_zeros=strip_zeros, decimal_sep=",")


def fmt_ans(val: float, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format canonical short-answer string using ASCII dot `.` compatible with shortAnswerGrader."""
    return fmt_num(val, decimals=decimals, strip_zeros=strip_zeros, decimal_sep=".")


def fmt_int_tex(val: int) -> str:
    """Format integer cleanly for KaTeX (uses thin space for >= 10000)."""
    iv = int(round(val))
    sign = "-" if iv < 0 else ""
    abs_s = str(abs(iv))
    if len(abs_s) >= 5:
        groups = []
        while abs_s:
            groups.append(abs_s[-3:])
            abs_s = abs_s[:-3]
        return sign + r"\,".join(reversed(groups))
    return f"{sign}{abs_s}"


def fmt_sci_tex(val: float, decimals: int = 2, strip_zeros: bool = True) -> str:
    """Format a number in scientific notation for KaTeX, e.g. `3{,}2\\times 10^{-3}`."""
    if not math.isfinite(val):
        raise ValueError(f"Non-finite value for scientific notation: {val}")
    if val == 0:
        return "0"
    sign = "-" if val < 0 else ""
    av = abs(val)
    exp = int(math.floor(math.log10(av)))
    mant = av / (10.0 ** exp)
    mant_rounded = round(mant, decimals)
    if mant_rounded >= 10.0:
        mant_rounded /= 10.0
        exp += 1
    mant_str = fmt_tex(mant_rounded, decimals=decimals, strip_zeros=strip_zeros)
    if exp == 0:
        return f"{sign}{mant_str}"
    return f"{sign}{mant_str}\\times 10^{{{exp}}}"


def round_for_short_answer(
    val: float, decimals: int = 2
) -> Tuple[str, Optional[float], Optional[List[str]]]:
    """Return (correctAnswer, tolerance, acceptedAnswers) tuned for shortAnswerGrader.js."""
    if not math.isfinite(val):
        raise ValueError(f"Non-finite short answer: {val}")
    rounded = round(_clean_zero(val), decimals)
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
    correct_val: float,
    candidate_wrongs: Sequence[float],
    formatter: Callable[[float], str],
    allow_negative: bool = False,
    min_abs_diff: float = 1e-6,
    fallback_multipliers: Sequence[float] = (0.5, 2.0, 1.5, 0.75, 1.25, 0.8, 1.2, 0.25, 3.0, 1.1, 0.9),
) -> Tuple[Dict[str, str], str]:
    """Build 4 strictly unique MCQ options (A-D) from computed correct value + physics distractors."""
    if not math.isfinite(correct_val):
        raise ValueError(f"Non-finite correct_val: {correct_val}")

    correct_str = formatter(correct_val)
    chosen_vals: List[float] = [float(correct_val)]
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
        chosen_vals.append(float(v))
        chosen_strs.append(s)
        return True

    for w in candidate_wrongs:
        if len(chosen_strs) >= 4:
            break
        _try_add(w)

    # Deterministic fallback if any candidate collided with correct value or another distractor
    for m in fallback_multipliers:
        if len(chosen_strs) >= 4:
            break
        base = correct_val if abs(correct_val) > 1e-9 else 1.0
        _try_add(base * m)

    step = max(abs(correct_val) * 0.15, 1.0)
    k = 1
    while len(chosen_strs) < 4 and k <= 20:
        _try_add(correct_val + k * step)
        if len(chosen_strs) < 4:
            _try_add(correct_val - k * step)
        k += 1

    if len(chosen_strs) != 4 or len(set(chosen_strs)) != 4:
        raise RuntimeError(f"Could not generate 4 unique MCQ options for {correct_val}: {chosen_strs}")

    # Sort or shuffle cleanly; shuffling avoids answer-position bias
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
    """Build 4 strictly unique text MCQ options (A-D) and return (options, correct_letter)."""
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
# Schema v2.0 Builders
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
) -> List[Dict[str, Any]]:
    """Select `count` statements from a 6-8 statement pool with balanced TRUE/FALSE mix."""
    if len(pool) < count:
        raise ValueError(f"Statement pool too small ({len(pool)} < {count})")

    trues = [s for s in pool if s["correctAnswer"] == "TRUE"]
    falses = [s for s in pool if s["correctAnswer"] == "FALSE"]

    if len(trues) >= 2 and len(falses) >= 2 and count == 4:
        # Pick 2T/2F (50%), 3T/1F (25%), or 1T/3F (25%) when pool supports it
        possible_splits: List[Tuple[int, int]] = [(2, 2), (2, 2)]
        if len(trues) >= 3 and len(falses) >= 1:
            possible_splits.append((3, 1))
        if len(trues) >= 1 and len(falses) >= 3:
            possible_splits.append((1, 3))
        n_t, n_f = rng.choice(possible_splits)
        selected = rng.sample(trues, n_t) + rng.sample(falses, n_f)
    elif trues and falses:
        selected = [rng.choice(trues), rng.choice(falses)]
        rem = [s for s in pool if s not in selected]
        selected.extend(rng.sample(rem, count - len(selected)))
    else:
        selected = rng.sample(list(pool), count)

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
    item["statements"] = select_statements_from_pool(rng, statement_pool, count=4)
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
    """Assemble a Schema v2.0 Part 3 4x6 Matching question.

    pairs: 4 tuples of (prompt_text, option_text, explanation_vi)
    distractors: 2 tuples of (option_text, reason_text)
    """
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
    correct_val: float,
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
    """Assemble a complete Schema v2.0 Physics exam JSON object."""
    num_str = f"{exam_number:03d}"
    exam_id = f"vat-ly-{num_str}"
    total_q = (
        len(part1)
        + sum(len(c.get("mcq", [])) + len(c.get("tfGroups", [])) for c in part2)
        + len(part3)
        + sum(len(g.get("blanks", [])) for g in part4)
    )
    return {
        "schemaVersion": "2.0",
        "id": exam_id,
        "subjectId": "physics",
        "subjectSlug": "vat-ly",
        "examNumber": exam_number,
        "code": f"Đề {num_str}",
        "title": title or f"Đề thi luyện tập V-SAT Vật lí {num_str}",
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
