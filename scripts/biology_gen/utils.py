"""Core biology calculation utilities, distractor/statement-pool builders, and Schema v2.0 assemblers."""

from __future__ import annotations

import math
import random
from fractions import Fraction
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple, Union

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
    """Convert int, float, or Fraction to an exact Fraction."""
    if isinstance(val, Fraction):
        return val
    if isinstance(val, int):
        return Fraction(val, 1)
    return Fraction(str(val))


# ---------------------------------------------------------------------------
# Number, Vietnamese & LaTeX Formatters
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


def fmt_fraction_tex(frac: Fraction) -> str:
    """Format an exact Fraction as KaTeX `\\frac{a}{b}` or integer string."""
    f = Fraction(frac)
    if f.denominator == 1:
        return str(f.numerator)
    if f.numerator < 0:
        return f"-\\frac{{{abs(f.numerator)}}}{{{f.denominator}}}"
    return f"\\frac{{{f.numerator}}}{{{f.denominator}}}"


def fmt_percent_tex(val: NumberLike, decimals: int = 2) -> str:
    """Format a proportion or percentage value cleanly for KaTeX (expects 0..100 when >= 1 or converts)."""
    return f"{fmt_tex(val, decimals=decimals)}\\%"


def ce(expr: str) -> str:
    """Wrap chemical/biochemical expression in inline KaTeX mhchem `$\\ce{...}$`."""
    return f"$\\ce{{{expr}}}$"


def ce_block(expr: str) -> str:
    """Wrap chemical/biochemical expression in display KaTeX mhchem `$$\\ce{...}$$`."""
    return f"$$\\ce{{{expr}}}$$"


# ---------------------------------------------------------------------------
# Part IV Pure-Numeric Short-Answer Normalization (shortAnswerGrader.js)
# ---------------------------------------------------------------------------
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


def format_sequence_short_answer(
    digits: Union[str, Sequence[int]],
) -> Tuple[str, Optional[float], Optional[List[str]]]:
    """Normalize a digit-sequence Part IV answer (e.g. '134', '4312') as pure ASCII digits."""
    if isinstance(digits, str):
        raw = digits.strip()
    else:
        raw = "".join(str(int(d)) for d in digits)
    if not raw or not raw.isdigit() or not raw.isascii():
        raise ValueError(f"Sequence short answer must contain only ASCII digits, got: {digits!r}")
    return raw, None, None


def normalize_short_answer(
    val: Union[NumberLike, Sequence[int], str],
    decimals: int = 2,
    is_sequence: bool = False,
) -> Tuple[str, Optional[float], Optional[List[str]]]:
    """Normalize any Part IV answer into pure numeric or digit-sequence format for shortAnswerGrader."""
    if is_sequence:
        return format_sequence_short_answer(val)  # type: ignore[arg-type]
    if isinstance(val, str):
        cleaned = val.strip().replace(",", ".")
        val = float(cleaned)
    return round_for_short_answer(val, decimals=decimals)


# ---------------------------------------------------------------------------
# Automated Biology Calculators (GDPT 2018)
# ---------------------------------------------------------------------------
def _split_loci_pairs(genotype: str) -> List[Tuple[str, str]]:
    """Parse an independent genotype like 'AaBbDd' into [('A','a'), ('B','b'), ('D','d')]."""
    g = genotype.strip()
    if len(g) % 2 != 0 or len(g) == 0:
        raise ValueError(f"Invalid genotype length: {genotype!r}")
    return [(g[i], g[i + 1]) for i in range(0, len(g), 2)]


def gamete_ratios_independent(genotype: str) -> Dict[str, Fraction]:
    """Compute exact gamete frequencies for an independently assorting genotype (e.g. 'AaBb')."""
    pairs = _split_loci_pairs(genotype)
    dist: Dict[str, Fraction] = {"": Fraction(1, 1)}
    for a1, a2 in pairs:
        next_dist: Dict[str, Fraction] = {}
        options = [(a1, Fraction(1, 2)), (a2, Fraction(1, 2))] if a1 != a2 else [(a1, Fraction(1, 1))]
        for prefix, p in dist.items():
            for allele, pa in options:
                key = prefix + allele
                next_dist[key] = next_dist.get(key, Fraction(0, 1)) + p * pa
        dist = next_dist
    return dist


def gamete_ratios_linked(
    phase: str,
    f_recomb: NumberLike,
    alleles: Tuple[str, str, str, str] = ("A", "a", "B", "b"),
) -> Dict[str, Fraction]:
    """Compute exact gamete frequencies for linked heterozygote AB/ab ('cis') or Ab/aB ('trans').

    f_recomb may be expressed as 0..0.5 (proportion) or >0.5..50 (percent).
    """
    A, a, B, b = alleles
    f = to_fraction(f_recomb)
    if f > Fraction(1, 2):
        f = f / 100
    if f < 0 or f > Fraction(1, 2):
        raise ValueError(f"Recombination frequency must be in [0, 0.5], got {f_recomb!r}")

    p_parent = (Fraction(1, 1) - f) / 2
    p_recomb = f / 2
    ph = phase.lower().strip()
    if ph in ("cis", "ab/ab", "coupling", "dieu"):
        return {f"{A}{B}": p_parent, f"{a}{b}": p_parent, f"{A}{b}": p_recomb, f"{a}{B}": p_recomb}
    if ph in ("trans", "ab/ab_trans", "repulsion", "doi"):
        return {f"{A}{b}": p_parent, f"{a}{B}": p_parent, f"{A}{B}": p_recomb, f"{a}{b}": p_recomb}
    raise ValueError(f"Unknown linkage phase: {phase!r} (use 'cis' or 'trans')")


def cross_independent(geno1: str, geno2: str) -> Dict[str, Fraction]:
    """Compute exact offspring genotype frequencies for two independently assorting parents."""
    g1 = gamete_ratios_independent(geno1)
    g2 = gamete_ratios_independent(geno2)
    offspring: Dict[str, Fraction] = {}
    for gam1, p1 in g1.items():
        for gam2, p2 in g2.items():
            # Canonicalize per locus (uppercase before lowercase)
            zyg_parts = []
            for c1, c2 in zip(gam1, gam2):
                pair = "".join(sorted((c1, c2), key=lambda ch: (ch.lower(), ch.islower())))
                zyg_parts.append(pair)
            zyg = "".join(zyg_parts)
            offspring[zyg] = offspring.get(zyg, Fraction(0, 1)) + p1 * p2
    return offspring


def cross_linked(
    g1_phase: str,
    f1: NumberLike,
    g2_phase: str,
    f2: NumberLike,
    alleles: Tuple[str, str, str, str] = ("A", "a", "B", "b"),
) -> Dict[str, Fraction]:
    """Compute offspring phenotype/genotype class proportions for two linked dihybrids.

    Returns exact Fraction frequencies for phenotype classes: 'A-B-', 'A-bb', 'aaB-', 'aabb'.
    """
    A, a, B, b = alleles
    gam1 = gamete_ratios_linked(g1_phase, f1, alleles=alleles)
    gam2 = gamete_ratios_linked(g2_phase, f2, alleles=alleles)
    pheno: Dict[str, Fraction] = {"A-B-": Fraction(0), "A-bb": Fraction(0), "aaB-": Fraction(0), "aabb": Fraction(0)}
    for k1, p1 in gam1.items():
        for k2, p2 in gam2.items():
            has_A = (A in k1) or (A in k2)
            has_B = (B in k1) or (B in k2)
            cls = ("A-" if has_A else f"{a}{a}") + ("B-" if has_B else f"{b}{b}")
            pheno[cls] += p1 * p2
    return pheno


def recombination_freq_from_testcross(n_recomb: int, n_total: int) -> Fraction:
    """Compute exact recombination frequency (0..0.5) from testcross counts."""
    if n_total <= 0 or n_recomb < 0 or n_recomb > n_total:
        raise ValueError(f"Invalid testcross counts: {n_recomb}/{n_total}")
    return Fraction(n_recomb, n_total)


def recombination_freq_from_aabb(
    p_aabb: NumberLike,
    parent_phase: str = "cis",
    both_sexes_recomb: bool = True,
) -> Fraction:
    """Compute exact recombination frequency f (0..0.5) from F2 double-recessive aabb/aabb proportion."""
    p = to_fraction(p_aabb)
    if p <= 0 or p > Fraction(1, 4):
        raise ValueError(f"Invalid aabb proportion: {p_aabb!r}")
    if both_sexes_recomb:
        root = math.sqrt(float(p))
        gam_ab = Fraction(round(root * 10000), 10000)
        # Try exact rational square root if clean
        num_sq = math.isqrt(p.numerator)
        den_sq = math.isqrt(p.denominator)
        if num_sq * num_sq == p.numerator and den_sq * den_sq == p.denominator:
            gam_ab = Fraction(num_sq, den_sq)
        if parent_phase.lower().strip() == "cis":
            return Fraction(1, 1) - 2 * gam_ab
        return 2 * gam_ab
    # One sex only (e.g. Drosophila male has no crossing over, gamete ab = 0.5)
    gam_ab_female = p * 2
    if parent_phase.lower().strip() == "cis":
        return Fraction(1, 1) - 2 * gam_ab_female
    return 2 * gam_ab_female


def pedigree_prob_autosomal_recessive(
    p_carrier_father: NumberLike,
    p_carrier_mother: NumberLike,
    target: str = "affected",
) -> Tuple[Fraction, float]:
    """Compute exact Fraction & float probability for autosomal recessive trait given parent carrier probs.

    target:
      - 'affected' (aa): 1/4 * P(Aa_F) * P(Aa_M)
      - 'unaffected' (A-): 1 - P(aa)
      - 'carrier' (Aa): 1/2*P(Aa_F)*P(Aa_M) + 1/2*P(Aa_F)*(1-P(Aa_M)) + 1/2*(1-P(Aa_F))*P(Aa_M)
    """
    pf = to_fraction(p_carrier_father)
    pm = to_fraction(p_carrier_mother)
    p_aa = Fraction(1, 4) * pf * pm
    if target == "affected":
        res = p_aa
    elif target == "unaffected":
        res = Fraction(1, 1) - p_aa
    elif target == "carrier":
        res = (pf * pm) / 2 + (pf * (1 - pm)) / 2 + ((1 - pf) * pm) / 2
    else:
        raise ValueError(f"Unknown pedigree target: {target!r}")
    return res, float(res)


def pedigree_prob_two_traits(
    prob_p: NumberLike,
    prob_q: NumberLike,
    want_p: bool,
    want_q: bool,
) -> Fraction:
    """Joint probability for two independent traits P and Q."""
    pp = to_fraction(prob_p)
    pq = to_fraction(prob_q)
    tp = pp if want_p else (Fraction(1, 1) - pp)
    tq = pq if want_q else (Fraction(1, 1) - pq)
    return tp * tq


def format_prob_answer(
    prob: NumberLike,
    decimals: int = 2,
    as_percent: bool = False,
) -> Tuple[Fraction, str]:
    """Return `(exact_fraction, rounded_numeric_string)` for pedigree/genetics probabilities."""
    frac = to_fraction(prob)
    val = frac * 100 if as_percent else frac
    canon, _, _ = round_for_short_answer(val, decimals=decimals)
    return frac, canon


def allele_frequencies(
    d_aa: NumberLike, h_aa: NumberLike, r_aa: NumberLike
) -> Tuple[Fraction, Fraction]:
    """Compute (p_A, q_a) from genotype counts or proportions (D, H, R)."""
    d = to_fraction(d_aa)
    h = to_fraction(h_aa)
    r = to_fraction(r_aa)
    total = d + h + r
    if total <= 0:
        raise ValueError("Total population count/proportion must be positive.")
    d_n, h_n, r_n = d / total, h / total, r / total
    p_A = d_n + h_n / 2
    q_a = r_n + h_n / 2
    return p_A, q_a


def hardy_weinberg_equilibrium(p_A: NumberLike) -> Tuple[Fraction, Fraction, Fraction]:
    """Return exact (p^2, 2pq, q^2) genotype proportions under Hardy-Weinberg equilibrium."""
    p = to_fraction(p_A)
    if p < 0 or p > 1:
        raise ValueError(f"Allele frequency p_A must be in [0, 1], got {p_A!r}")
    q = Fraction(1, 1) - p
    return p * p, 2 * p * q, q * q


def is_hardy_weinberg(
    d_aa: NumberLike, h_aa: NumberLike, r_aa: NumberLike, tol: float = 1e-6
) -> bool:
    """Check whether population (D, H, R) satisfies Hardy-Weinberg equilibrium."""
    p_A, _ = allele_frequencies(d_aa, h_aa, r_aa)
    total = to_fraction(d_aa) + to_fraction(h_aa) + to_fraction(r_aa)
    d_obs = float(to_fraction(d_aa) / total)
    h_obs = float(to_fraction(h_aa) / total)
    r_obs = float(to_fraction(r_aa) / total)
    d_exp, h_exp, r_exp = hardy_weinberg_equilibrium(p_A)
    return (
        abs(d_obs - float(d_exp)) <= tol
        and abs(h_obs - float(h_exp)) <= tol
        and abs(r_obs - float(r_exp)) <= tol
    )


def selfing_after_n_generations(
    d0: NumberLike, h0: NumberLike, r0: NumberLike, n: int
) -> Tuple[Fraction, Fraction, Fraction]:
    """Compute exact (D_n, H_n, R_n) after n generations of strict self-fertilization."""
    if n < 0:
        raise ValueError(f"Generations n must be >= 0, got {n}")
    d = to_fraction(d0)
    h = to_fraction(h0)
    r = to_fraction(r0)
    total = d + h + r
    d, h, r = d / total, h / total, r / total
    factor = Fraction(1, 2 ** n)
    h_n = h * factor
    delta = (h - h_n) / 2
    return d + delta, h_n, r + delta


def hw_with_lethal_recessive(q0: NumberLike, generations: int = 1) -> Fraction:
    """Compute recessive allele frequency q_n after n generations when aa is completely lethal (q_n = q0 / (1 + n*q0))."""
    if generations < 0:
        raise ValueError("generations must be >= 0")
    q = to_fraction(q0)
    return q / (Fraction(1, 1) + generations * q)


def dna_metrics(
    total_nu: Optional[int] = None,
    length_angstrom: Optional[NumberLike] = None,
    A: Optional[int] = None,
    G: Optional[int] = None,
    pct_A: Optional[NumberLike] = None,
    pct_G: Optional[NumberLike] = None,
) -> Dict[str, Any]:
    """Compute exact structural parameters of double-stranded B-DNA (GDPT 2018).

    L = (N / 2) * 3.4 A; C = N / 20; M = N * 300 amu; H = 2A + 3G; HT = N - 2.
    """
    if total_nu is not None:
        N = int(total_nu)
    elif length_angstrom is not None:
        L_frac = to_fraction(length_angstrom)
        N_frac = (L_frac * 2) / Fraction(34, 10)
        if N_frac.denominator != 1:
            raise ValueError(f"Length {length_angstrom} A does not yield integer nucleotide count: {N_frac}")
        N = N_frac.numerator
    else:
        raise ValueError("Provide either total_nu or length_angstrom")

    if N <= 0 or N % 2 != 0:
        raise ValueError(f"Double-stranded DNA nucleotide count must be positive even integer, got {N}")

    half = N // 2
    if A is not None:
        a_cnt = int(A)
        g_cnt = half - a_cnt
    elif G is not None:
        g_cnt = int(G)
        a_cnt = half - g_cnt
    elif pct_A is not None:
        a_frac = to_fraction(pct_A) / 100 * N
        if a_frac.denominator != 1:
            raise ValueError(f"pct_A={pct_A}% of N={N} is not an integer: {a_frac}")
        a_cnt = a_frac.numerator
        g_cnt = half - a_cnt
    elif pct_G is not None:
        g_frac = to_fraction(pct_G) / 100 * N
        if g_frac.denominator != 1:
            raise ValueError(f"pct_G={pct_G}% of N={N} is not an integer: {g_frac}")
        g_cnt = g_frac.numerator
        a_cnt = half - g_cnt
    else:
        raise ValueError("Provide one of A, G, pct_A, pct_G")

    if a_cnt < 0 or g_cnt < 0:
        raise ValueError(f"Invalid base counts A={a_cnt}, G={g_cnt} for N={N}")

    L_ang = Fraction(N, 2) * Fraction(34, 10)
    coils = Fraction(N, 20)
    mass = N * 300
    h_bonds = 2 * a_cnt + 3 * g_cnt
    return {
        "N": N,
        "L_angstrom": float(L_ang),
        "L_nm": float(L_ang) / 10.0,
        "coils": float(coils),
        "mass_amu": mass,
        "A": a_cnt,
        "T": a_cnt,
        "G": g_cnt,
        "C": g_cnt,
        "pct_A": Fraction(a_cnt * 100, N),
        "pct_G": Fraction(g_cnt * 100, N),
        "H_bonds": h_bonds,
        "phosphodiester_internal": N - 2,
        "phosphodiester_total": 2 * (N - 1),
    }


def dna_replication_metrics(N: int, A: int, G: int, k: int) -> Dict[str, int]:
    """Compute environmental nucleotides needed & H-bonds broken/formed over k DNA replications."""
    if k < 1:
        raise ValueError("k must be >= 1")
    mult = (2 ** k) - 1
    h_bonds = 2 * A + 3 * G
    return {
        "molecules_created": 2 ** k,
        "new_strands": 2 * mult,
        "N_env": N * mult,
        "A_env": A * mult,
        "T_env": A * mult,
        "G_env": G * mult,
        "C_env": G * mult,
        "H_broken": h_bonds * mult,
        "H_formed": h_bonds * (2 ** k),
    }


def transcription_translation_metrics(
    N_coding: int, k_transcriptions: int = 1, m_ribosomes: int = 1
) -> Dict[str, int]:
    """Compute mRNA nucleotide count, codons, amino acids supplied, and peptide bonds."""
    if N_coding % 6 != 0 or N_coding < 12:
        raise ValueError(f"Coding-region DNA nucleotides must be divisible by 6 and >= 12, got {N_coding}")
    rN = N_coding // 2
    codons = rN // 3
    aa_in_complete_protein = codons - 2  # excludes start Met cleavage & stop codon
    aa_synthesized_per_polypeptide = codons - 1  # excludes stop codon only
    total_polypeptides = k_transcriptions * m_ribosomes
    return {
        "mRNA_nu": rN,
        "mRNA_env_nu": rN * k_transcriptions,
        "codons": codons,
        "aa_synthesized_per_chain": aa_synthesized_per_polypeptide,
        "aa_complete_per_chain": aa_in_complete_protein,
        "aa_env_total": aa_synthesized_per_polypeptide * total_polypeptides,
        "peptide_bonds_per_synthesized_chain": aa_synthesized_per_polypeptide - 1,
        "water_released_total": (aa_synthesized_per_polypeptide - 1) * total_polypeptides,
        "total_polypeptides": total_polypeptides,
    }


def ecological_efficiency(energy_higher: NumberLike, energy_lower: NumberLike) -> Fraction:
    """Compute ecological efficiency H (%) = (E_higher / E_lower) * 100."""
    eh = to_fraction(energy_higher)
    el = to_fraction(energy_lower)
    if el <= 0 or eh < 0:
        raise ValueError("Invalid trophic energy values")
    return (eh / el) * 100


def population_density(count: NumberLike, area: NumberLike) -> Fraction:
    """Compute population density D = count / area."""
    a = to_fraction(area)
    if a <= 0:
        raise ValueError("Area must be positive")
    return to_fraction(count) / a


def mark_recapture_estimate(
    marked: int, recaptured_total: int, recaptured_marked: int
) -> Fraction:
    """Lincoln-Petersen population size estimate N = (M * C) / R."""
    if marked <= 0 or recaptured_total <= 0 or recaptured_marked <= 0:
        raise ValueError("Mark-recapture counts must be positive")
    return Fraction(marked * recaptured_total, recaptured_marked)


# ---------------------------------------------------------------------------
# Distractor, Statement-Pool & Shuffle Helpers
# ---------------------------------------------------------------------------
def make_numeric_distractors(
    correct_val: NumberLike,
    candidates: Sequence[NumberLike],
    formatter: Callable[[NumberLike], str],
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


def make_text_distractors(
    correct_text: str,
    candidates: Sequence[str],
    rng: random.Random,
    count: int = 3,
) -> List[str]:
    """Select `count` distinct text distractors guaranteed distinct from `correct_text`."""
    seen = {correct_text.strip()}
    pool = list(candidates)
    rng.shuffle(pool)
    result: List[str] = []
    for cand in pool:
        clean = cand.strip()
        if clean and clean not in seen:
            seen.add(clean)
            result.append(clean)
            if len(result) == count:
                return result
    raise ValueError(f"Not enough unique distractors ({len(result)}/{count}) for {correct_text!r}")


def select_balanced_tf_statements(
    statement_pool: Sequence[Tuple[str, bool, str]],
    rng: random.Random,
    target_true: Optional[int] = None,
) -> List[Tuple[str, bool, str]]:
    """Select 4 balanced statements (1..3 TRUE, never 0Đ-4S or 4Đ-0S) from a 6-8 item Statement Pool."""
    if len(statement_pool) < 4:
        raise ValueError(f"Statement pool needs >= 4 items, got {len(statement_pool)}")

    trues = [s for s in statement_pool if s[1]]
    falses = [s for s in statement_pool if not s[1]]
    if not trues or not falses:
        raise ValueError("Statement pool must contain both TRUE and FALSE statements.")

    possible_k = [k for k in (1, 2, 3) if k <= len(trues) and (4 - k) <= len(falses)]
    if not possible_k:
        raise ValueError(
            f"Cannot form balanced 4 statements from {len(trues)} TRUE and {len(falses)} FALSE items."
        )

    if target_true is not None and target_true in possible_k:
        k_true = target_true
    else:
        k_true = rng.choice(possible_k)

    chosen = rng.sample(trues, k_true) + rng.sample(falses, 4 - k_true)
    rng.shuffle(chosen)
    return chosen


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
    target_true: Optional[int] = None,
) -> Dict[str, Any]:
    """Assemble a Schema v2.0 Part 1 True/False item (4 statements, supports >4 pool)."""
    if len(statements) > 4:
        stmt_list = select_balanced_tf_statements(statements, rng, target_true=target_true)
    elif len(statements) == 4:
        stmt_list = list(statements)
        if shuffle_statements:
            rng.shuffle(stmt_list)
    else:
        raise ValueError(f"Part 1 item {code} needs >= 4 statements, got {len(statements)}")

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
    correct_val: Union[NumberLike, Sequence[int], str],
    unit: str,
    explanation_vi: str,
    decimals: int = 2,
    tolerance: Optional[float] = None,
    accepted_answers: Optional[List[str]] = None,
    is_sequence: bool = False,
    image: Optional[str] = None,
    image_caption: Optional[str] = None,
    tables: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Assemble one pure-numeric short-answer blank for Part 4 (100% compatible with shortAnswerGrader.js)."""
    canon, auto_tol, auto_acc = normalize_short_answer(
        correct_val, decimals=decimals, is_sequence=is_sequence
    )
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
        "(chấp nhận dấu chấm `.` hoặc dấu phẩy `,`, làm tròn theo yêu cầu đề bài; "
        "với câu sắp xếp hoặc chọn ý đúng thì viết liền các chữ số theo thứ tự, không khoảng trắng)."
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
    """Assemble a complete Schema v2.0 V-SAT Biology exam JSON object (60 min, 25 Qs, 150 pts)."""
    num_str = f"{exam_number:03d}"
    exam_id = f"sinh-hoc-{num_str}"
    total_q = (
        len(part1)
        + sum(len(c.get("mcq", [])) + len(c.get("tfGroups", [])) for c in part2)
        + len(part3)
        + sum(len(g.get("blanks", [])) for g in part4)
    )
    return {
        "schemaVersion": "2.0",
        "id": exam_id,
        "subjectId": "biology",
        "subjectSlug": "sinh-hoc",
        "examNumber": exam_number,
        "code": f"Đề {num_str}",
        "title": title or f"Đề thi luyện tập V-SAT Sinh học {num_str}",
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
