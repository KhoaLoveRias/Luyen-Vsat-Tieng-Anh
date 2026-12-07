#!/usr/bin/env python3
"""Independent mathematical verification & test suite for the V-SAT Math generator engine.

Usage:
    python3 scripts/math_gen/test_math_gen.py
"""

from __future__ import annotations

import itertools
import json
import math
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from fractions import Fraction
from pathlib import Path
from typing import Callable, List, Tuple

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from math_gen import svg_plotter
from math_gen.generate_exams import generate_single_exam
from math_gen.part2_clusters import _grouped_quartile, _grouped_stats
from math_gen.validator import MAX_SVG_BYTES, validate_exam_corpus, validate_exam_dict


# ---------------------------------------------------------------------------
# Independent numerical helpers (Simpson's rule, central diff, 3D vectors)
# ---------------------------------------------------------------------------
def _simpson(fn: Callable[[float], float], a: float, b: float, n: int = 400) -> float:
    assert n % 2 == 0 and n > 0
    h = (b - a) / n
    s = fn(a) + fn(b)
    for i in range(1, n):
        s += (4.0 if i % 2 == 1 else 2.0) * fn(a + i * h)
    return s * h / 3.0


def _num_deriv(fn: Callable[[float], float], x: float, h: float = 1e-6) -> float:
    return (fn(x + h) - fn(x - h)) / (2.0 * h)


def _vsub(b: Tuple[float, float, float], a: Tuple[float, float, float]) -> Tuple[float, float, float]:
    return (b[0] - a[0], b[1] - a[1], b[2] - a[2])


def _vdot(u: Tuple[float, float, float], v: Tuple[float, float, float]) -> float:
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]


def _vcross(u: Tuple[float, float, float], v: Tuple[float, float, float]) -> Tuple[float, float, float]:
    return (
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
    )


def _vnorm(v: Tuple[float, float, float]) -> float:
    return math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)


def _plane_angle_deg(n1: Tuple[float, float, float], n2: Tuple[float, float, float]) -> float:
    c = abs(_vdot(n1, n2)) / (_vnorm(n1) * _vnorm(n2))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def _dist_point_plane(
    P: Tuple[float, float, float],
    A: Tuple[float, float, float],
    B: Tuple[float, float, float],
    C: Tuple[float, float, float],
) -> float:
    n = _vcross(_vsub(B, A), _vsub(C, A))
    return abs(_vdot(_vsub(P, A), n)) / _vnorm(n)


# ---------------------------------------------------------------------------
# 1. Calculus: Derivatives, Extrema, Optimization & Numerical Integration
# ---------------------------------------------------------------------------
def test_calculus_and_optimization() -> None:
    # 1a. Rational 2/1 extrema: f(x) = m*x + b0 + (m*r^2)/(x - x0)
    for m, x0, b0, r in [(1, 1, 1, 2), (1, -2, 3, 1), (2, 1, -1, 2)]:
        k = m * r * r
        f = lambda x: m * x + b0 + k / (x - x0)
        assert abs(_num_deriv(f, x0 - r)) < 1e-6
        assert abs(_num_deriv(f, x0 + r)) < 1e-6
        # Local max at x0 - r (second deriv < 0), local min at x0 + r (second deriv > 0)
        assert f(x0 - r) > f(x0 - r - 0.1) and f(x0 - r) > f(x0 - r + 0.1)
        assert f(x0 + r) < f(x0 + r - 0.1) and f(x0 + r) < f(x0 + r + 0.1)

    # 1b. Lighthouse rowing + walking T(x) = sqrt(x^2 + d^2)/v1 + (L - x)/v2
    for d, L, v1, v2 in [(4, 9, 3, 5), (3, 8, 4, 5), (12, 10, 5, 13)]:
        b_py = math.sqrt(v2 * v2 - v1 * v1)
        x_opt = d * v1 / b_py
        T = lambda x: math.hypot(x, d) / v1 + (L - x) / v2
        assert abs(_num_deriv(T, x_opt)) < 1e-7
        grid_min = min(T(L * i / 2000.0) for i in range(2001))
        assert abs(T(x_opt) - grid_min) < 1e-5

    # 1c. Parabolic arch gate area & optimal inscribed rectangle
    for W, H in [(6.0, 4.5), (8.0, 6.0), (10.0, 5.0)]:
        half_w = W / 2.0
        par = lambda x: H * (1.0 - (x / half_w) ** 2)
        num_area = _simpson(par, -half_w, half_w)
        assert abs(num_area - (2.0 / 3.0) * W * H) < 1e-7
        rect_area = lambda x: 2.0 * x * par(x)
        s_max_formula = (2.0 / (3.0 * math.sqrt(3.0))) * W * H
        grid_max = max(rect_area(half_w * i / 2000.0) for i in range(1, 2000))
        assert abs(s_max_formula - grid_max) < 1e-5

    # 1d. River isosceles trapezoid S(x) = (a + x)*sqrt(a^2 - x^2)
    for a in (6.0, 10.0, 18.0):
        S = lambda x: (a + x) * math.sqrt(a * a - x * x)
        s_max = (3.0 * math.sqrt(3.0) / 4.0) * a * a
        grid_max = max(S(a * i / 2000.0) for i in range(1, 2000))
        assert abs(s_max - grid_max) < 1e-5

    # 1e. Circular log beam strength f(x) = x*(d^2 - x^2) maximized at d/sqrt(3)
    for d in (24.0, 36.0, 50.0):
        f = lambda x: x * (d * d - x * x)
        x_opt = d / math.sqrt(3.0)
        assert abs(_num_deriv(f, x_opt)) < 1e-5
        grid_max = max(f(d * i / 2000.0) for i in range(1, 2000))
        assert f(x_opt) >= grid_max and abs(f(x_opt) - grid_max) / f(x_opt) < 1e-5

    # 1f. Parabolic cross-section solid volume & revolution volume of parabola
    for c_w, k_h, L in [(2, 3, 3), (4, 3, 5)]:
        S_x = lambda x: (2.0 / 3.0) * (c_w * math.sqrt(x)) * (k_h * math.sqrt(x))
        assert abs(_simpson(S_x, 0.0, float(L)) - (c_w * k_h * L * L) / 3.0) < 1e-7

    for a, b in [(2, 3), (3, 2), (1, 4)]:
        f = lambda x: a * x * (b - x)
        assert abs(_simpson(f, 0.0, float(b)) - a * (b ** 3) / 6.0) < 1e-7
        assert abs(_simpson(lambda x: f(x) ** 2, 0.0, float(b)) - (a * a * (b ** 5)) / 30.0) < 1e-7

    # 1g. Shifted cubic enclosed area between y = a*(x-x0)^3 - a*r^2*(x-x0) + k and y = k
    for a, x0, r in [(1, 1, 2), (2, -1, 3), (3, 2, 2)]:
        diff = lambda x: abs(a * ((x - x0) ** 3) - a * r * r * (x - x0))
        num_s = _simpson(diff, float(x0 - r), float(x0)) + _simpson(diff, float(x0), float(x0 + r))
        assert abs(num_s - (a * (r ** 4)) / 2.0) < 1e-6

    # 1h. Piecewise velocity v(t) distance
    for t1, v_max, t2, t3 in [(4, 16, 10, 14), (6, 27, 12, 18)]:
        k = v_max / (t1 * t1)
        b = 2.0 * v_max / t1
        s1_num = _simpson(lambda t: -k * t * t + b * t, 0.0, float(t1))
        assert abs(s1_num - (2.0 / 3.0) * v_max * t1) < 1e-7
        s3_num = _simpson(lambda t: v_max * (t3 - t) / (t3 - t2), float(t2), float(t3))
        assert abs(s3_num - 0.5 * v_max * (t3 - t2)) < 1e-7

    print("[OK] 1. Independent calculus, extrema & numerical integration checks passed.")


# ---------------------------------------------------------------------------
# 2. 3D Solid Geometry, Dihedral Angles & Oxyz Vector Algebra
# ---------------------------------------------------------------------------
def test_solid_geometry_and_oxyz() -> None:
    # 2a. S.ABCD square base side a, SA = a*sqrt(3) perp (ABCD)
    a = 4.0
    A, B, C, D = (0.0, 0.0, 0.0), (a, 0.0, 0.0), (a, a, 0.0), (0.0, a, 0.0)
    S = (0.0, 0.0, a * math.sqrt(3.0))
    n_base = (0.0, 0.0, 1.0)
    n_scd = _vcross(_vsub(C, S), _vsub(D, S))
    n_sab = _vcross(_vsub(B, S), _vsub(A, S))
    n_sad = _vcross(_vsub(D, S), _vsub(A, S))
    assert abs(_plane_angle_deg(n_scd, n_base) - 60.0) < 1e-6
    assert abs(_plane_angle_deg(n_sab, n_sad) - 90.0) < 1e-6
    assert abs(_dist_point_plane(A, S, C, D) - a * math.sqrt(3.0) / 2.0) < 1e-6

    # 2b. S.ABCD rhombus base side a, angle BAD = 60 deg, SA = a*sqrt(3)/2
    a = 6.0
    A = (0.0, 0.0, 0.0)
    B = (a, 0.0, 0.0)
    D = (a / 2.0, a * math.sqrt(3.0) / 2.0, 0.0)
    C = (B[0] + D[0], B[1] + D[1], 0.0)
    S = (0.0, 0.0, a * math.sqrt(3.0) / 2.0)
    n_sbd = _vcross(_vsub(B, S), _vsub(D, S))
    assert abs(_plane_angle_deg(n_sbd, (0.0, 0.0, 1.0)) - 45.0) < 1e-6
    assert abs(_dist_point_plane(A, S, B, D) - a * math.sqrt(6.0) / 4.0) < 1e-6

    # 2c. Skew line distance d(AB, SD) in S.ABCD (a=6, SA=8) -> 4.8
    a, h = 6.0, 8.0
    A, B, D, S = (0.0, 0.0, 0.0), (a, 0.0, 0.0), (0.0, a, 0.0), (0.0, 0.0, h)
    u1, u2 = _vsub(B, A), _vsub(D, S)
    n_skew = _vcross(u1, u2)
    d_skew = abs(_vdot(_vsub(S, A), n_skew)) / _vnorm(n_skew)
    assert abs(d_skew - 4.8) < 1e-9

    # 2d. Oxyz vector extremum min |MA + MB + MC| on (P) == 3 * d(G, (P))
    H = (1.0, 0.0, -1.0)
    n_v = (2.0, -2.0, 1.0)
    k = 2.0
    G = (H[0] + k * n_v[0], H[1] + k * n_v[1], H[2] + k * n_v[2])
    A3 = (G[0] + 1, G[1] - 1, G[2])
    B3 = (G[0], G[1] + 2, G[2] - 1)
    C3 = (G[0] - 1, G[1] - 1, G[2] + 1)
    # Two orthogonal basis vectors inside (P): e1 = (1, 1, 0), e2 = (1, -1, -4)
    e1, e2 = (1.0, 1.0, 0.0), (1.0, -1.0, -4.0)
    assert _vdot(e1, n_v) == 0 and _vdot(e2, n_v) == 0
    val_at_H = _vnorm(
        tuple(
            (A3[i] - H[i]) + (B3[i] - H[i]) + (C3[i] - H[i])
            for i in range(3)
        )
    )
    assert abs(val_at_H - 3.0 * k * _vnorm(n_v)) < 1e-9
    for u in (-2.0, -0.5, 0.5, 2.0):
        for v in (-1.0, 1.0):
            M = (H[0] + u * e1[0] + v * e2[0], H[1] + u * e1[1] + v * e2[1], H[2] + u * e1[2] + v * e2[2])
            val_M = _vnorm(tuple((A3[i] - M[i]) + (B3[i] - M[i]) + (C3[i] - M[i]) for i in range(3)))
            assert val_M > val_at_H

    # 2e. MA + MB minimum on (Oxy) for A(1,2,3), B(4,6,9) -> 13
    A4, B4 = (1.0, 2.0, 3.0), (4.0, 6.0, 9.0)
    # Optimal M is intersection of A'(1,2,-3)-B(4,6,9) with z=0 -> t = 3/12 = 1/4 -> M(1.75, 3.0, 0)
    M_opt = (1.75, 3.0, 0.0)
    d_opt = _vnorm(_vsub(A4, M_opt)) + _vnorm(_vsub(B4, M_opt))
    assert abs(d_opt - 13.0) < 1e-9
    for dx in (-1.0, -0.1, 0.1, 1.0):
        for dy in (-1.0, 0.1, 1.0):
            M_try = (M_opt[0] + dx, M_opt[1] + dy, 0.0)
            assert _vnorm(_vsub(A4, M_try)) + _vnorm(_vsub(B4, M_try)) > d_opt

    # 2f. Max distance from A to line Delta through M in (P) equals AM
    M5 = (1.0, 2.0, -1.0)
    A5 = (3.0, 5.0, 5.0)  # AM = (2, 3, 6) -> norm = 7
    n5 = (1.0, 1.0, 1.0)
    u_opt = _vcross(_vsub(A5, M5), n5)
    assert abs(_vdot(u_opt, n5)) < 1e-9
    d_max = _vnorm(_vcross(_vsub(A5, M5), u_opt)) / _vnorm(u_opt)
    assert abs(d_max - 7.0) < 1e-9

    print("[OK] 2. Independent 3D solid geometry, dihedral & Oxyz vector checks passed.")


# ---------------------------------------------------------------------------
# 3. Grouped Statistics: Quartiles, Variance, Std Dev & Translation Invariance
# ---------------------------------------------------------------------------
def test_grouped_statistics() -> None:
    edges = [Fraction(x) for x in [2, 4, 6, 8, 10, 12]]
    freqs = [4, 10, 14, 8, 4]  # N = 40
    st = _grouped_stats(edges, freqs)
    # Independent manual calc:
    # Q1: pos=10 -> cum=4, next=14 (group [4,6), f=10, h=2) -> 4 + (10-4)/10*2 = 5.2 = 26/5
    # Me: pos=20 -> cum=14, next=28 (group [6,8), f=14, h=2) -> 6 + 6/14*2 = 48/7
    # Q3: pos=30 -> cum=28, next=36 (group [8,10), f=8, h=2) -> 8 + 2/8*2 = 8.5 = 17/2
    assert st["q1"] == Fraction(26, 5)
    assert st["q2"] == Fraction(48, 7)
    assert st["q3"] == Fraction(17, 2)
    assert st["iqr"] == Fraction(17, 2) - Fraction(26, 5)
    assert st["mean"] == Fraction(69, 10)  # (4*3+10*5+14*7+8*9+4*11)/40 = 276/40 = 6.9

    # Translation invariance check: shift all edges by +c => mean shifts by +c, var & sd & IQR unchanged!
    for c in (Fraction(5, 2), Fraction(10, 1)):
        shifted_edges = [e + c for e in edges]
        st_s = _grouped_stats(shifted_edges, freqs)
        assert st_s["mean"] == st["mean"] + c
        assert st_s["var"] == st["var"]
        assert abs(st_s["sd"] - st["sd"]) < 1e-12
        assert st_s["iqr"] == st["iqr"]

    print("[OK] 3. Independent grouped-data quartile, variance & invariance checks passed.")


# ---------------------------------------------------------------------------
# 4. Probability: Bayes, 2-Day Markov & Exact 2-Color Combinatorics Enumeration
# ---------------------------------------------------------------------------
def test_probability_bayes_markov_comb() -> None:
    # 4a. 2-urn transfer Bayes: Urn 1 (5R, 3B), Urn 2 (4R, 6B)
    p_a = Fraction(5, 8)
    p_r2 = p_a * Fraction(5, 11) + (1 - p_a) * Fraction(4, 11)
    p_bayes = (p_a * Fraction(5, 11)) / p_r2
    assert p_bayes == Fraction(25, 37)

    # 4b. 2-day Markov chain matrix squaring [[p, 1-p], [q, 1-q]]^2
    p, q = Fraction(7, 10), Fraction(2, 10)
    # Row 0 of P^2, col 0 = p*p + (1-p)*q
    p_day3 = p * p + (1 - p) * q
    assert p_day3 == Fraction(55, 100)

    # 4c. Brute-force enumeration check for "exactly 2 colors" combinatorics
    for r, b, y, k in [(3, 2, 2, 3), (4, 3, 2, 4), (3, 3, 3, 3)]:
        balls = ["R"] * r + ["B"] * b + ["Y"] * y
        brute_fav = sum(1 for comb in itertools.combinations(balls, k) if len(set(comb)) == 2)
        formula_fav = (
            (math.comb(r + b, k) - math.comb(r, k) - math.comb(b, k))
            + (math.comb(r + y, k) - math.comb(r, k) - math.comb(y, k))
            + (math.comb(b + y, k) - math.comb(b, k) - math.comb(y, k))
        )
        assert brute_fav == formula_fav

    print("[OK] 4. Independent Bayes, Markov & combinatorics enumeration checks passed.")


# ---------------------------------------------------------------------------
# 5. Smoke-Test Every SVG Plotter Function (Valid XML & Size < 15 KB)
# ---------------------------------------------------------------------------
def test_all_svg_plotters(tmp_dir: Path) -> None:
    tests = [
        ("bbt", lambda p: svg_plotter.plot_variation_table(
            ["−∞", "−1", "1", "3", "+∞"], ["0", "||", "0"], ["+", "-", "-", "+"],
            [
                {"val": "−∞", "pos": "bot"}, {"val": "−2", "pos": "top"},
                {"asym": "1", "left": "−∞", "left_pos": "bot", "right": "+∞", "right_pos": "top"},
                {"val": "6", "pos": "bot"}, {"val": "+∞", "pos": "top"},
            ],
            out_path=str(p),
        )),
        ("cubic", lambda p: svg_plotter.plot_cubic_or_derivative(
            lambda x: x ** 3 - 3 * x + 1, (-2.5, 2.5), (-3.5, 4.5),
            [-2, -1, 0, 1, 2], [-2, 0, 2, 4], [(-1, 3, "(-1;3)"), (1, -1, "(1;-1)")],
            out_path=str(p),
        )),
        ("rat", lambda p: svg_plotter.plot_rational_asymptotes(
            lambda x: x + 1 + 4 / (x - 1), 1.0, 1.0, 1.0, (-3.5, 5.5), (-7, 11),
            [-2, 0, 1, 2, 4], [-4, 0, 4, 8], out_path=str(p),
        )),
        ("integral", lambda p: svg_plotter.plot_integral_regions(
            lambda x: -0.22 * (x + 2) * x * (x - 2) * (x - 3), None,
            [-2.0, 0.0, 2.0, 3.0], ["S₁", "S₂", "S₃"], (-2.6, 3.6), (-3.2, 3.5),
            [-2, 0, 2, 3], [-2, 0, 2], out_path=str(p),
        )),
        ("velocity", lambda p: svg_plotter.plot_velocity_graph(
            [(0.0, 4.0, lambda t: -t * t + 8 * t), (4.0, 10.0, lambda _t: 16.0), (10.0, 14.0, lambda t: 16.0 * (14 - t) / 4.0)],
            [(0, 0), (4, 16), (10, 16), (14, 0)], 16.0, 20.0, [0, 4, 10, 14], [0, 8, 16],
            out_path=str(p),
        )),
        ("pyr_sq", lambda p: svg_plotter.plot_pyramid_3d("square", "SA", {"SA": "4", "BC": "4", "show_diag": "1"}, out_path=str(p))),
        ("pyr_rect", lambda p: svg_plotter.plot_pyramid_3d("rectangle", "SA", {"SA": "5", "AB": "3", "BC": "4"}, out_path=str(p))),
        ("pyr_rhom", lambda p: svg_plotter.plot_pyramid_3d("rhombus", "SA", {"SA": "2√3", "BC": "4", "show_diag": "1", "show_bd": "1"}, out_path=str(p))),
        ("pyr_tri_sa", lambda p: svg_plotter.plot_pyramid_3d("triangle", "SA", {"SA": "4√3", "BC": "4"}, out_path=str(p))),
        ("pyr_tri_shab", lambda p: svg_plotter.plot_pyramid_3d("triangle", "SH_AB", {"AB": "4", "BC": "4"}, out_path=str(p))),
        ("pyr_reg_sq", lambda p: svg_plotter.plot_pyramid_3d("regular_square", "SO", {"BC": "6"}, out_path=str(p))),
        ("box_oxyz", lambda p: svg_plotter.plot_box_oxyz("3", "4", "5", out_path=str(p))),
        ("cube_3d", lambda p: svg_plotter.plot_cube_3d("4", out_path=str(p))),
        ("parabola_gate", lambda p: svg_plotter.plot_parabola_gate(6.0, 4.5, "4 m", "2,5 m", out_path=str(p))),
        ("river_trap", lambda p: svg_plotter.plot_river_trapezoid("10 m", "10 m", out_path=str(p))),
        ("lighthouse", lambda p: svg_plotter.plot_lighthouse_shore("4 km", "HB = 9 km", out_path=str(p))),
        ("log_beam", lambda p: svg_plotter.plot_circular_log_beam("36 cm", out_path=str(p))),
    ]
    sizes: List[int] = []
    for name, fn in tests:
        out_p = tmp_dir / f"smoke_{name}.svg"
        fn(out_p)
        raw = out_p.read_text(encoding="utf-8")
        root = ET.fromstring(raw)
        assert root.tag.endswith("svg"), f"{name}: bad SVG root {root.tag}"
        sz = out_p.stat().st_size
        assert 0 < sz <= MAX_SVG_BYTES, f"{name}: size {sz} > {MAX_SVG_BYTES}"
        sizes.append(sz)
    print(f"[OK] 5. Verified all {len(tests)} SVG plotter modes (min={min(sizes)} B, max={max(sizes)} B, limit={MAX_SVG_BYTES} B).")


# ---------------------------------------------------------------------------
# 6. Full 50-Exam Temp-Dir Audit + JS validateExams & shortAnswerGrader Cross-Check
# ---------------------------------------------------------------------------
def test_50_exams_and_js_crosscheck(tmp_root: Path) -> None:
    assets_dir = tmp_root / "exams" / "toan" / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)
    json_dir = tmp_root / "json_exams"
    json_dir.mkdir(parents=True, exist_ok=True)

    generated: List[Tuple[str, dict]] = []
    exam_paths: List[Path] = []
    for exam_num in range(1, 51):
        exam = generate_single_exam(exam_num, 2026, assets_dir)
        rep = validate_exam_dict(exam, public_root=tmp_root)
        if not rep.valid or rep.warnings:
            msgs = [f"[{e.rule}] {e.location}: {e.message}" for e in rep.errors + rep.warnings]
            raise AssertionError(f"Exam {exam_num:03d} failed validation:\n" + "\n".join(msgs[:10]))
        fname = f"DE_VSAT_TOAN_{exam_num:03d}.json"
        out_p = json_dir / fname
        out_p.write_text(json.dumps(exam, ensure_ascii=False, indent=2), encoding="utf-8")
        generated.append((fname, exam))
        exam_paths.append(out_p)

    corpus_rep, stats = validate_exam_corpus(generated, assets_dir=assets_dir)
    if not corpus_rep.valid or corpus_rep.warnings:
        msgs = [f"[{e.rule}] {e.location}: {e.message}" for e in corpus_rep.errors + corpus_rep.warnings]
        raise AssertionError("50-exam corpus check failed:\n" + "\n".join(msgs[:15]))

    print(
        f"[OK] 6a. Generated & validated 50 full Math exams (1,250 Qs, {stats['svg_on_disk']} SVGs, "
        f"0 duplicates, 0 orphans, TRUE={stats['tf_true_pct']:.1f}%, MCQ={stats['mcq_dist']})."
    )

    # Cross-check all 50 exams (250 Part IV blanks) with JS validateExams.mjs + shortAnswerGrader.js
    js_script = f"""
import fs from 'node:fs';
import {{ validateExamRecord }} from '{(REPO_ROOT / "scripts" / "validateExams.mjs").as_posix()}';
import {{ gradeShortAnswer }} from '{(REPO_ROOT / "src" / "utils" / "shortAnswerGrader.js").as_posix()}';

const paths = {json.dumps([str(p) for p in exam_paths])};
let failed = 0;
let gradedBlanks = 0;
for (const p of paths) {{
  const exam = JSON.parse(fs.readFileSync(p, 'utf8'));
  const rep = validateExamRecord(exam, {{ fileName: p.split('/').pop(), subjectSlug: 'toan' }});
  if (!rep.valid || rep.warnings.length > 0) {{
    failed += 1;
    console.error('JS VALIDATION FAIL:', p, JSON.stringify({{ errors: rep.errors, warnings: rep.warnings }}, null, 2));
  }}
  for (const grp of exam.parts.part4) {{
    for (const b of grp.blanks) {{
      const dotRes = gradeShortAnswer(b.correctAnswer, b);
      const commaRes = gradeShortAnswer(String(b.correctAnswer).replace('.', ','), b);
      const spacedRes = gradeShortAnswer('  ' + String(b.correctAnswer).replace('.', ',') + '  ', b);
      if (!dotRes.isCorrect || !commaRes.isCorrect || !spacedRes.isCorrect) {{
        failed += 1;
        console.error('SHORT ANSWER GRADER FAIL:', p, b.number, b.correctAnswer, dotRes, commaRes);
      }}
      gradedBlanks += 1;
    }}
  }}
}}
if (failed > 0) process.exit(1);
console.log(`JS_CROSSCHECK_OK exams=${{paths.length}} blanks=${{gradedBlanks}}`);
"""
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", js_script],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"JS cross-check failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
    print(f"[OK] 6b. {proc.stdout.strip()}")


def main() -> int:
    test_calculus_and_optimization()
    test_solid_geometry_and_oxyz()
    test_grouped_statistics()
    test_probability_bayes_markov_comb()
    with tempfile.TemporaryDirectory(prefix="vsat_math_test_") as tmp_str:
        tmp_root = Path(tmp_str)
        smoke_dir = tmp_root / "svg_smoke"
        smoke_dir.mkdir(parents=True, exist_ok=True)
        test_all_svg_plotters(smoke_dir)
        test_50_exams_and_js_crosscheck(tmp_root)
    print("\nALL V-SAT MATH INDEPENDENT UNIT TESTS & 50-EXAM CROSS-CHECKS PASSED 100%!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
