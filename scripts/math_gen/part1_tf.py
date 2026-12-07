"""Part 1 (Questions 1–9, True/False, 4 statements/item) generators for V-SAT Math (GDPT 2018).

Expanded for 50-exam diversity: every slot Q1–Q9 has 4–6 distinct sub-templates,
deterministic non-repeating parameter pools indexed by occurrence, and 6-statement
(3 TRUE, 3 FALSE) pools for natural T/F balance.
"""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Sequence, Tuple

from . import svg_plotter
from .utils import (
    build_part1_item,
    fmt_coord,
    fmt_frac,
    fmt_linear_combo,
    fmt_line_param,
    fmt_num_vn,
    fmt_plane,
    fmt_poly,
    fmt_sphere,
    fmt_sqrt_exact,
    fmt_tex,
    make_statement,
    make_table,
)


def _asset_url(filename: str) -> str:
    return f"/exams/toan/assets/{filename}"


def _pick_unique(pool: Sequence[Any], occ: int, salt: int) -> Any:
    """Deterministically select a distinct parameter tuple for occurrence `occ`."""
    order = list(range(len(pool)))
    random.Random(salt).shuffle(order)
    return pool[order[occ % len(order)]]


def _vec_sub(b: Tuple[int, int, int], a: Tuple[int, int, int]) -> Tuple[int, int, int]:
    return (b[0] - a[0], b[1] - a[1], b[2] - a[2])


def _vec_dot(u: Tuple[int, int, int], v: Tuple[int, int, int]) -> int:
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]


def _vec_cross(u: Tuple[int, int, int], v: Tuple[int, int, int]) -> Tuple[int, int, int]:
    return (
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
    )


def _simplify_vec(v: Tuple[int, int, int]) -> Tuple[int, int, int]:
    g = math.gcd(math.gcd(abs(v[0]), abs(v[1])), abs(v[2]))
    if g == 0:
        return v
    x, y, z = v[0] // g, v[1] // g, v[2] // g
    for comp in (x, y, z):
        if comp != 0:
            if comp < 0:
                x, y, z = -x, -y, -z
            break
    return (x, y, z)


# ---------------------------------------------------------------------------
# Câu 1 (4 dạng): Dãy số phân thức / CSC / CSN lùi vô hạn / Dãy truy hồi
# ---------------------------------------------------------------------------
def gen_q1_sequence(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_01"
    item_id = f"{exam_id}-p1-q1"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 17 + 101 + variant * 31

    if variant == 0:
        # Rational sequence u_n = (a*n + b) / (c*n + d)
        params = [
            (2, 1, 1, 3), (3, -1, 1, 2), (4, 1, 2, 3), (5, -2, 2, 1),
            (3, 2, 1, 1), (5, 1, 2, 3), (1, 4, 1, 1), (2, 5, 1, 2),
            (4, -1, 1, 3), (7, -3, 2, 1), (3, 5, 2, 1), (2, -3, 1, 4),
            (5, 3, 3, 1), (6, -1, 2, 3), (3, 4, 1, 2), (4, 7, 3, 2),
        ]
        a, b, c, d = _pick_unique(params, occ, salt)
        det = a * d - b * c
        assert det != 0
        is_inc = det > 0
        u1 = Fraction(a + b, c + d)
        u4 = Fraction(4 * a + b, 4 * c + d)
        u5 = Fraction(5 * a + b, 5 * c + d)
        lim_val = Fraction(a, c)
        upper_bound = lim_val if is_inc else u1
        lower_bound = u1 if is_inc else lim_val
        content = (
            f"Cho dãy số $(u_n)$ với số hạng tổng quát "
            f"$u_n = \\frac{{{fmt_poly([a, b], 'n')}}}{{{fmt_poly([c, d], 'n')}}}$ "
            f"với mọi $n \\in \\mathbb{{N}}^*$."
        )
        pool = [
            make_statement(
                f"Số hạng thứ tư của dãy số là $u_4 = {fmt_frac(u4)}$.",
                True,
                f"Thay $n = 4$: $u_4 = \\frac{{{4 * a + b}}}{{{4 * c + d}}} = {fmt_frac(u4)}$.",
            ),
            make_statement(
                f"Dãy số $(u_n)$ là dãy số {'giảm' if is_inc else 'tăng'}.",
                False,
                f"Xét $u_{{n+1}} - u_n = \\frac{{{det}}}{{({fmt_poly([c, c + d], 'n')})({fmt_poly([c, d], 'n')})}}$ "
                f"{'> 0' if is_inc else '< 0'} với mọi $n \\in \\mathbb{{N}}^*$, nên $(u_n)$ là dãy số {'tăng' if is_inc else 'giảm'}.",
            ),
            make_statement(
                f"Dãy số $(u_n)$ bị chặn trên bởi ${fmt_frac(upper_bound)}$ và bị chặn dưới bởi ${fmt_frac(lower_bound)}$.",
                True,
                f"Vì $(u_n)$ đơn điệu từ $u_1 = {fmt_frac(u1)}$ tiến tới $\\lim u_n = {fmt_frac(lim_val)}$ nên "
                f"${fmt_frac(lower_bound)} \\le u_n \\le {fmt_frac(upper_bound)}$ với mọi $n \\in \\mathbb{{N}}^*$.",
            ),
            make_statement(
                f"Giới hạn của dãy số là $\\lim u_n = {fmt_frac(lim_val + 1)}$.",
                False,
                f"Chia cả tử và mẫu cho $n$: $\\lim u_n = \\lim \\frac{{{a} + \\frac{{{b}}}{{n}}}}{{{c} + \\frac{{{d}}}{{n}}}} = {fmt_frac(lim_val)}$.",
            ),
            make_statement(
                f"Giới hạn của dãy số là $\\lim u_n = {fmt_frac(lim_val)}$.",
                True,
                f"Chia cả tử và mẫu cho $n$: $\\lim u_n = \\frac{{{a}}}{{{c}}} = {fmt_frac(lim_val)}$.",
            ),
            make_statement(
                f"Số hạng thứ năm của dãy số là $u_5 = {fmt_frac(u5 + Fraction(1, 2))}$.",
                False,
                f"Thay $n = 5$: $u_5 = \\frac{{{5 * a + b}}}{{{5 * c + d}}} = {fmt_frac(u5)}$.",
            ),
        ]
        title = "Khảo sát tính đơn điệu, bị chặn và giới hạn của dãy số phân thức"

    elif variant == 1:
        # Arithmetic progression (CSC)
        params = [
            (2, 3, 10), (3, 4, 12), (5, -2, 10), (-1, 5, 10),
            (4, 3, 15), (7, -3, 12), (-4, 6, 10), (1, 7, 10),
            (10, -4, 12), (6, 5, 10), (-3, 4, 15), (8, -5, 10),
            (2, 6, 12), (15, -3, 14), (-2, 3, 16), (9, 2, 12),
        ]
        u1, diff, m = _pick_unique(params, occ, salt)
        um = u1 + (m - 1) * diff
        sm = m * (u1 + um) // 2
        u5 = u1 + 4 * diff
        is_inc = diff > 0
        inf_tex = "+\\infty" if is_inc else "-\\infty"
        content = (
            f"Cho cấp số cộng $(u_n)$ ($n \\in \\mathbb{{N}}^*$) có số hạng đầu $u_1 = {u1}$ "
            f"và công sai $d = {diff}$."
        )
        pool = [
            make_statement(
                f"Công thức số hạng tổng quát là $u_n = {fmt_poly([diff, u1 - diff], 'n')}$.",
                True,
                f"$u_n = u_1 + (n - 1)d = {u1} + (n - 1)({diff}) = {fmt_poly([diff, u1 - diff], 'n')}$.",
            ),
            make_statement(
                f"Số hạng thứ ${m}$ của cấp số cộng là $u_{{{m}}} = {um + diff}$.",
                False,
                f"$u_{{{m}}} = u_1 + {m - 1}d = {u1} + {m - 1}\\cdot({diff}) = {um}$.",
            ),
            make_statement(
                f"Tổng ${m}$ số hạng đầu tiên của cấp số cộng bằng $S_{{{m}}} = {sm}$.",
                True,
                f"$S_{{{m}}} = \\frac{{{m}(u_1 + u_{{{m}}})}}{{2}} = \\frac{{{m}({u1} + {um})}}{{2}} = {sm}$.",
            ),
            make_statement(
                "Dãy số $(u_n)$ là dãy số bị chặn trên và bị chặn dưới.",
                False,
                f"Vì $d = {diff} \\neq 0$ nên $u_n \\to {inf_tex}$ khi $n \\to +\\infty$; dãy không bị chặn.",
            ),
            make_statement(
                f"Số hạng thứ $5$ của cấp số cộng là $u_5 = {u5}$.",
                True,
                f"$u_5 = u_1 + 4d = {u1} + 4\\cdot({diff}) = {u5}$.",
            ),
            make_statement(
                f"Dãy số $(u_n)$ là một dãy số {'giảm' if is_inc else 'tăng'}.",
                False,
                f"Do công sai $d = {diff}$ {'> 0' if is_inc else '< 0'} nên $(u_n)$ là dãy số {'tăng' if is_inc else 'giảm'}.",
            ),
        ]
        title = "Cấp số cộng: công thức tổng quát, tổng n số hạng và tính đơn điệu"

    elif variant == 2:
        # Geometric progression (CSN lùi vô hạn)
        params = [
            (6, Fraction(1, 2)), (8, Fraction(1, 2)), (9, Fraction(1, 3)), (12, Fraction(2, 3)),
            (16, Fraction(1, 4)), (15, Fraction(2, 3)), (10, Fraction(1, 2)), (18, Fraction(1, 3)),
            (20, Fraction(1, 4)), (12, Fraction(1, 3)), (24, Fraction(3, 4)), (14, Fraction(1, 2)),
            (27, Fraction(2, 3)), (15, Fraction(2, 5)), (25, Fraction(2, 5)), (18, Fraction(2, 3)),
        ]
        u1, q = _pick_unique(params, occ, salt)
        u4 = u1 * (q ** 3)
        s3 = u1 * (1 + q + q ** 2)
        s_inf = Fraction(u1, 1) / (1 - q)
        content = (
            f"Cho cấp số nhân $(u_n)$ ($n \\in \\mathbb{{N}}^*$) có số hạng đầu $u_1 = {u1}$ "
            f"và công bội $q = {fmt_frac(q)}$."
        )
        pool = [
            make_statement(
                f"Số hạng thứ tư của cấp số nhân là $u_4 = {fmt_frac(u4)}$.",
                True,
                f"$u_4 = u_1 q^3 = {u1}\\cdot\\left({fmt_frac(q)}\\right)^3 = {fmt_frac(u4)}$.",
            ),
            make_statement(
                "Dãy số $(u_n)$ là một dãy số tăng vì mọi số hạng đều dương.",
                False,
                f"Vì $u_1 = {u1} > 0$ và $0 < q = {fmt_frac(q)} < 1$ nên $u_{{n+1}} = q u_n < u_n$, suy ra $(u_n)$ là dãy số giảm.",
            ),
            make_statement(
                f"Tổng cấp số nhân lùi vô hạn $S = u_1 + u_2 + \\dots + u_n + \\dots$ bằng ${fmt_frac(s_inf)}$.",
                True,
                f"Do $|q| = {fmt_frac(q)} < 1$ nên $S = \\frac{{u_1}}{{1 - q}} = \\frac{{{u1}}}{{1 - {fmt_frac(q)}}} = {fmt_frac(s_inf)}$.",
            ),
            make_statement(
                f"Giới hạn của dãy số là $\\lim u_n = {fmt_frac(q)}$.",
                False,
                f"Vì $|q| < 1$ nên $\\lim q^{{n-1}} = 0$, suy ra $\\lim u_n = {u1}\\cdot 0 = 0$.",
            ),
            make_statement(
                f"Tổng $3$ số hạng đầu tiên của cấp số nhân là $S_3 = {fmt_frac(s3)}$.",
                True,
                f"$S_3 = u_1(1 + q + q^2) = {u1}\\left(1 + {fmt_frac(q)} + {fmt_frac(q * q)}\\right) = {fmt_frac(s3)}$.",
            ),
            make_statement(
                f"Tổng cấp số nhân lùi vô hạn của dãy bằng ${fmt_frac(s_inf + u1)}$.",
                False,
                f"Tổng đúng là $S = \\frac{{u_1}}{{1 - q}} = {fmt_frac(s_inf)}$.",
            ),
        ]
        title = "Cấp số nhân lùi vô hạn và giới hạn dãy số"

    else:
        # Linear recurrence u_{n+1} = p * u_n + q_0 with fixed point L = q_0 / (1 - p)
        params = [
            (1, Fraction(1, 2), 4), (2, Fraction(1, 2), 6), (10, Fraction(1, 2), 4),
            (0, Fraction(1, 3), 3), (9, Fraction(1, 3), 3), (1, Fraction(1, 3), 6),
            (12, Fraction(1, 3), 6), (2, Fraction(1, 2), 8), (14, Fraction(1, 2), 6),
            (3, Fraction(2, 3), 9), (15, Fraction(2, 3), 6), (0, Fraction(1, 2), 5),
            (11, Fraction(1, 2), 5), (2, Fraction(1, 3), 9), (18, Fraction(2, 3), 9),
            (4, Fraction(1, 2), 10),
        ]
        u1_int, p, L = _pick_unique(params, occ, salt)
        u1 = Fraction(u1_int, 1)
        q0 = Fraction(L, 1) * (1 - p)
        u2 = p * u1 + q0
        u3 = p * u2 + q0
        is_inc = u1 < L
        content = (
            f"Cho dãy số $(u_n)$ xác định bởi $u_1 = {u1_int}$ và công thức truy hồi "
            f"$u_{{n+1}} = {fmt_frac(p)}u_n + {fmt_frac(q0)}$ với mọi $n \\ge 1$."
        )
        pool = [
            make_statement(
                f"Số hạng thứ hai và thứ ba của dãy lần lượt là $u_2 = {fmt_frac(u2)}$ và $u_3 = {fmt_frac(u3)}$.",
                True,
                f"$u_2 = {fmt_frac(p)}\\cdot {u1_int} + {fmt_frac(q0)} = {fmt_frac(u2)}$; $u_3 = {fmt_frac(p)}\\cdot {fmt_frac(u2)} + {fmt_frac(q0)} = {fmt_frac(u3)}$.",
            ),
            make_statement(
                f"Đặt $v_n = u_n - {L}$, khi đó $(v_n)$ là một cấp số nhân có công bội $q = {fmt_frac(p)}$.",
                True,
                f"Ta có $v_{{n+1}} = u_{{n+1}} - {L} = {fmt_frac(p)}u_n + {fmt_frac(q0)} - {L} = {fmt_frac(p)}(u_n - {L}) = {fmt_frac(p)}v_n$.",
            ),
            make_statement(
                f"Giới hạn của dãy số là $\\lim u_n = {L}$.",
                True,
                f"Vì $v_n = ({u1_int - L})\\left({fmt_frac(p)}\\right)^{{n-1}} \\to 0$ nên $\\lim u_n = {L}$.",
            ),
            make_statement(
                f"Dãy số $(u_n)$ là dãy số {'giảm' if is_inc else 'tăng'}.",
                False,
                f"Vì $u_n = {L} {'-' if is_inc else '+'} {abs(u1_int - L)}\\left({fmt_frac(p)}\\right)^{{n-1}}$ nên $(u_n)$ là dãy số {'tăng' if is_inc else 'giảm'}.",
            ),
            make_statement(
                f"Giới hạn của dãy số là $\\lim u_n = {L + 2}$.",
                False,
                f"Giải phương trình giới hạn $L = {fmt_frac(p)}L + {fmt_frac(q0)}$ thu được $\\lim u_n = {L}$.",
            ),
            make_statement(
                "Dãy số $(u_n)$ không bị chặn vì tiến ra vô cực khi $n \\to +\\infty$.",
                False,
                f"Dãy $(u_n)$ hội tụ về ${L}$ nên luôn bị chặn giữa $u_1 = {u1_int}$ và ${L}$.",
            ),
        ]
        title = "Dãy số truy hồi tuyến tính: quy về cấp số nhân và tính giới hạn"

    return build_part1_item(rng, code, item_id, exam_id, 1, title, content, pool)


# ---------------------------------------------------------------------------
# Câu 2 (5 dạng): Phân thức 2/1 SVG / Phân thức 1/1 / BBT bậc 3 SVG /
#                 Đồ thị f(x) SVG / Đồ thị f'(x) SVG
# ---------------------------------------------------------------------------
def gen_q2_function_analysis(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_02"
    item_id = f"{exam_id}-p1-q2"
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 19 + 202 + variant * 37

    if variant == 0:
        # Rational 2/1 with oblique asymptote: y = m*x + b0 + (m*r^2)/(x - x0)
        params = [
            (1, 1, 1, 1), (1, -1, 2, 1), (1, 2, -1, 1), (1, 1, 2, 2),
            (1, -1, 1, 2), (1, 2, 1, 2), (1, 0, 2, 1), (1, -2, 1, 1),
            (1, 1, -2, 1), (1, -1, -1, 2), (1, 3, -1, 1), (1, -2, 3, 1),
        ]
        m, x0, b0, r = _pick_unique(params, occ, salt)
        k = m * r * r
        num_b = b0 - m * x0
        num_c = k - b0 * x0
        x_cd = x0 - r
        y_cd = m * x_cd + b0 - m * r
        x_ct = x0 + r
        y_ct = m * x_ct + b0 + m * r
        iy = m * x0 + b0

        svg_name = f"rat21-{code}.svg"
        svg_plotter.plot_rational_asymptotes(
            func=lambda x: m * x + b0 + k / (x - x0),
            v_asym=float(x0),
            oblique_m=float(m),
            oblique_b=float(b0),
            x_range=(x0 - 4.5, x0 + 4.5),
            y_range=(y_cd - 5.0, y_ct + 5.0),
            x_ticks=[x0 - 3, x0 - 2, x0 - 1, x0, x0 + 1, x0 + 2, x0 + 3],
            y_ticks=[y_cd - 2, y_cd, y_ct, y_ct + 2],
            curve_label="y = f(x)",
            asym_label=f"y = {fmt_poly([m, b0]).replace(' ', '')}",
            title="Đồ thị hàm phân thức và các đường tiệm cận",
            out_path=str(assets_dir / svg_name),
        )
        fn_tex = f"\\frac{{{fmt_poly([m, num_b, num_c])}}}{{{fmt_poly([1, -x0])}}}"
        asym_tex = fmt_poly([m, b0])
        content = f"Cho hàm số $y = f(x) = {fn_tex}$ có đồ thị $(C)$ như hình vẽ bên dưới."
        pool = [
            make_statement(
                f"Đồ thị $(C)$ có đường tiệm cận đứng $x = {x0}$ và đường tiệm cận xiên $y = {asym_tex}$.",
                True,
                f"Viết lại $f(x) = {asym_tex} + \\frac{{{k}}}{{{fmt_poly([1, -x0])}}}$, suy ra TCĐ $x = {x0}$ và TCX $y = {asym_tex}$.",
            ),
            make_statement(
                f"Hàm số đồng biến trên khoảng $({x_cd}; {x_ct})$.",
                False,
                f"Trên $({x_cd}; {x0})$ và $({x0}; {x_ct})$, $f'(x) = {m} - \\frac{{{k}}}{{({fmt_poly([1, -x0])})^2}} < 0$ và hàm không xác định tại $x = {x0}$.",
            ),
            make_statement(
                f"Tổng giá trị cực đại và giá trị cực tiểu của hàm số là $y_{{\\text{{CĐ}}}} + y_{{\\text{{CT}}}} = {y_cd + y_ct}$.",
                True,
                f"$f'(x) = 0 \\Leftrightarrow x = {x_cd}$ ($y_{{\\text{{CĐ}}}} = {y_cd}$) hoặc $x = {x_ct}$ ($y_{{\\text{{CT}}}} = {y_ct}$), nên tổng bằng ${y_cd + y_ct}$.",
            ),
            make_statement(
                f"Tâm đối xứng của đồ thị $(C)$ là điểm $I{fmt_coord(x0, iy + 1)}$.",
                False,
                f"Tâm đối xứng là giao điểm của TCĐ $x = {x0}$ và TCX $y = {asym_tex}$, tức $I{fmt_coord(x0, iy)}$.",
            ),
            make_statement(
                f"Hàm số nghịch biến trên từng khoảng $({x_cd}; {x0})$ và $({x0}; {x_ct})$.",
                True,
                f"Trong hai khoảng này $|x - {x0}| < {r}$ nên $f'(x) < 0$, hàm số nghịch biến trên từng khoảng.",
            ),
            make_statement(
                f"Điểm cực đại của hàm số là $x_{{\\text{{CĐ}}}} = {x_ct}$.",
                False,
                f"Qua $x = {x_cd}$ đạo hàm đổi dấu $+ \\to -$ (cực đại), còn qua $x = {x_ct}$ đạo hàm đổi dấu $- \\to +$ (cực tiểu).",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 2,
            "Khảo sát hàm phân thức bậc 2 trên bậc 1 và đường tiệm cận",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Đồ thị $(C)$ của hàm số $y = {fn_tex}$ cùng tiệm cận đứng và tiệm cận xiên.",
        )

    elif variant == 1:
        # Rational 1/1: y = (a*x + b) / (x + d)
        params = [
            (2, -1, 1), (3, 1, -2), (2, 3, -1), (1, -4, 2),
            (3, -2, 1), (-1, 5, -2), (-2, 1, 3), (4, -3, 1),
            (2, 5, 1), (-3, 2, -1), (1, 3, -2), (5, -1, 2),
        ]
        a, b, d = _pick_unique(params, occ, salt)
        x_asym = -d
        det = a * d - b  # f'(x) = det / (x + d)^2
        assert det != 0
        is_inc = det > 0
        # Choose closed interval [p, q] strictly to the right of x_asym
        p_int = x_asym + 1
        q_int = x_asym + 3
        fp = Fraction(a * p_int + b, p_int + d)
        fq = Fraction(a * q_int + b, q_int + d)
        max_val = max(fp, fq)
        min_val = min(fp, fq)
        fn_tex = f"\\frac{{{fmt_poly([a, b])}}}{{{fmt_poly([1, d])}}}"
        content = f"Cho hàm số phân thức bậc nhất trên bậc nhất $y = f(x) = {fn_tex}$."
        pool = [
            make_statement(
                f"Đồ thị hàm số có tiệm cận đứng $x = {x_asym}$ và tiệm cận ngang $y = {a}$.",
                True,
                f"Mẫu triệt tiêu tại $x = {x_asym}$ (tử khác $0$) nên TCĐ là $x = {x_asym}$; $\\lim_{{x\\to\\pm\\infty}} f(x) = {a}$ nên TCN là $y = {a}$.",
            ),
            make_statement(
                f"Hàm số {'đồng biến' if is_inc else 'nghịch biến'} trên tập xác định $\\mathbb{{R}} \\setminus \\{{{x_asym}\\}}$.",
                False,
                f"Không được kết luận đơn điệu trên hợp hai khoảng rời nhau $\\mathbb{{R}} \\setminus \\{{{x_asym}\\}}$; chỉ {'đồng biến' if is_inc else 'nghịch biến'} trên từng khoảng $(-\\infty; {x_asym})$ và $({x_asym}; +\\infty)$.",
            ),
            make_statement(
                f"Hàm số {'đồng biến' if is_inc else 'nghịch biến'} trên từng khoảng $(-\\infty; {x_asym})$ và $({x_asym}; +\\infty)$.",
                True,
                f"Ta có $f'(x) = \\frac{{{det}}}{{({fmt_poly([1, d])})^2}}$ {'> 0' if is_inc else '< 0'} với mọi $x \\neq {x_asym}$.",
            ),
            make_statement(
                f"Tâm đối xứng của đồ thị hàm số là điểm $I{fmt_coord(x_asym, a)}$.",
                True,
                f"Tâm đối xứng của đồ thị hàm bậc nhất trên bậc nhất là giao hai tiệm cận $I{fmt_coord(x_asym, a)}$.",
            ),
            make_statement(
                "Hàm số đã cho có đúng $2$ điểm cực trị.",
                False,
                f"Đạo hàm $f'(x) = \\frac{{{det}}}{{({fmt_poly([1, d])})^2}}$ không đổi dấu nên hàm số không có cực trị.",
            ),
            make_statement(
                f"Giá trị lớn nhất của hàm số trên đoạn $[{p_int}; {q_int}]$ bằng ${fmt_frac(min_val)}$.",
                False,
                f"Trên $[{p_int}; {q_int}]$, $f({p_int}) = {fmt_frac(fp)}$ và $f({q_int}) = {fmt_frac(fq)}$, nên $\\max = {fmt_frac(max_val)}$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 2,
            "Khảo sát hàm phân thức bậc nhất trên bậc nhất",
            content, pool,
        )

    elif variant == 2:
        # Cubic BBT SVG with s in {1, -1}
        params = [
            (1, -1, 1), (1, 0, 2), (1, 1, -1), (-1, -1, 2),
            (-1, 0, -1), (1, -2, 3), (-1, 1, 1), (1, 0, -2),
            (-1, -2, 1), (1, -1, -2), (-1, 0, 3), (1, 1, 2),
        ]
        s, x1, d_c = _pick_unique(params, occ, salt)
        x2 = x1 + 2
        # f'(x) = 3*s*(x - x1)(x - x2) = 3s*x^2 - 6s*(x1+1)x + 3s*x1*x2
        b_c = -3 * s * (x1 + 1)
        c_c = 3 * s * x1 * x2
        f_val = lambda x: s * (x ** 3) + b_c * (x ** 2) + c_c * x + d_c
        y1, y2 = f_val(x1), f_val(x2)

        svg_name = f"bbt-cubic-{code}.svg"
        if s == 1:
            signs = ["+", "-", "+"]
            f_nodes = [
                {"val": "−∞", "pos": "bot"},
                {"val": str(y1), "pos": "top"},
                {"val": str(y2), "pos": "bot"},
                {"val": "+∞", "pos": "top"},
            ]
            x_cd, y_cd, x_ct, y_ct = x1, y1, x2, y2
        else:
            signs = ["-", "+", "-"]
            f_nodes = [
                {"val": "+∞", "pos": "top"},
                {"val": str(y1), "pos": "bot"},
                {"val": str(y2), "pos": "top"},
                {"val": "−∞", "pos": "bot"},
            ]
            x_ct, y_ct, x_cd, y_cd = x1, y1, x2, y2

        svg_plotter.plot_variation_table(
            x_nodes=["−∞", str(x1), str(x2), "+∞"],
            fp_markers=["0", "0"],
            fp_signs=signs,
            f_nodes=f_nodes,
            title="Bảng biến thiên của hàm số y = f(x)",
            out_path=str(assets_dir / svg_name),
        )
        m_mid = (y_cd + y_ct) // 2
        val_right = f_val(x2 + 1)
        max_seg = max(y1, y2, val_right)
        content = (
            f"Cho hàm số bậc ba $y = f(x) = {fmt_poly([s, b_c, c_c, d_c])}$ liên tục trên $\\mathbb{{R}}$ "
            f"có bảng biến thiên như hình vẽ bên dưới."
        )
        pool = [
            make_statement(
                f"Hàm số {'nghịch biến' if s == 1 else 'đồng biến'} trên khoảng $({x1}; {x2})$.",
                True,
                f"Từ bảng biến thiên, trên khoảng $({x1}; {x2})$ ta có $f'(x) {'< 0' if s == 1 else '> 0'}$ nên hàm số {'nghịch biến' if s == 1 else 'đồng biến'}.",
            ),
            make_statement(
                f"Giá trị cực đại của hàm số là $y_{{\\text{{CĐ}}}} = {y_cd}$ đạt tại $x = {x_cd}$.",
                True,
                f"Qua $x = {x_cd}$, $f'(x)$ đổi dấu từ $+$ sang $-$, do đó $y_{{\\text{{CĐ}}}} = {y_cd}$.",
            ),
            make_statement(
                f"Phương trình $f(x) = {m_mid}$ có đúng $2$ nghiệm thực phân biệt.",
                False,
                f"Vì $y_{{\\text{{CT}}}} = {y_ct} < {m_mid} < {y_cd} = y_{{\\text{{CĐ}}}}$ nên đường thẳng $y = {m_mid}$ cắt đồ thị tại $3$ điểm phân biệt.",
            ),
            make_statement(
                f"Giá trị lớn nhất của hàm số trên đoạn $[{x1}; {x2 + 1}]$ bằng ${max_seg + 2}$.",
                False,
                f"Ta có $f({x1}) = {y1}$, $f({x2}) = {y2}$, $f({x2 + 1}) = {val_right}$, suy ra $\\max_{{[{x1}; {x2 + 1}]}} f(x) = {max_seg}$.",
            ),
            make_statement(
                f"Hiệu giữa giá trị cực đại và giá trị cực tiểu của hàm số bằng ${y_cd - y_ct}$.",
                True,
                f"Ta có $y_{{\\text{{CĐ}}}} - y_{{\\text{{CT}}}} = ({y_cd}) - ({y_ct}) = {y_cd - y_ct}$.",
            ),
            make_statement(
                f"Điểm cực tiểu của hàm số là $x = {x_cd}$.",
                False,
                f"Điểm cực tiểu của hàm số là $x = {x_ct}$ (tại đó $f'$ đổi dấu từ $-$ sang $+$).",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 2,
            "Đọc bảng biến thiên hàm số bậc ba",
            content, pool,
            image=_asset_url(svg_name),
            image_caption="Bảng biến thiên của hàm số $y = f(x)$.",
        )

    elif variant == 3:
        # Cubic graph y = f(x) SVG
        params = [
            (1, -1, 0), (1, 0, 1), (-1, -1, 1), (-1, 0, 0),
            (1, -1, 2), (-1, -1, -1), (1, 0, -1), (-1, 0, 2),
            (1, -2, 1), (-1, -2, 2), (1, -1, -1), (-1, 1, 0),
        ]
        s, x1, d_c = _pick_unique(params, occ, salt)
        x2 = x1 + 2
        b_c = -3 * s * (x1 + 1)
        c_c = 3 * s * x1 * x2
        f_val = lambda x: s * (x ** 3) + b_c * (x ** 2) + c_c * x + d_c
        y1, y2 = f_val(x1), f_val(x2)
        y_hi, y_lo = max(y1, y2), min(y1, y2)

        svg_name = f"fx-graph-{code}.svg"
        svg_plotter.plot_cubic_or_derivative(
            func=f_val,
            x_range=(x1 - 1.5, x2 + 1.5),
            y_range=(y_lo - 2.5, y_hi + 2.5),
            x_ticks=list(range(x1 - 1, x2 + 2)),
            y_ticks=[y_lo - 1, y_lo, (y_lo + y_hi) // 2, y_hi, y_hi + 1],
            key_points=[(float(x1), float(y1), f"({x1}; {y1})"), (float(x2), float(y2), f"({x2}; {y2})")],
            curve_label="y = f(x)",
            title="Đồ thị hàm số bậc ba y = f(x)",
            out_path=str(assets_dir / svg_name),
        )
        m_out = y_hi + 2
        content = (
            "Cho hàm số bậc ba $y = f(x) = ax^3 + bx^2 + cx + d$ ($a \\neq 0$) "
            f"có đồ thị đi qua hai điểm cực trị $({x1}; {y1})$ và $({x2}; {y2})$ như hình vẽ bên dưới."
        )
        pool = [
            make_statement(
                f"Hệ số bậc cao nhất thỏa mãn $a {'> 0' if s == 1 else '< 0'}$.",
                True,
                f"Nhánh tận cùng bên phải của đồ thị đi {'lên (+∞)' if s == 1 else 'xuống (−∞)'} nên $a {'> 0' if s == 1 else '< 0'}$.",
            ),
            make_statement(
                f"Giá trị cực đại của hàm số là $y_{{\\text{{CĐ}}}} = {y_hi}$ và giá trị cực tiểu là $y_{{\\text{{CT}}}} = {y_lo}$.",
                True,
                f"Quan sát đồ thị tại hai đỉnh cực trị, ta đọc được $y_{{\\text{{CĐ}}}} = {y_hi}$ và $y_{{\\text{{CT}}}} = {y_lo}$.",
            ),
            make_statement(
                f"Phương trình $f(x) = {m_out}$ có $3$ nghiệm thực phân biệt.",
                False,
                f"Vì ${m_out} > y_{{\\text{{CĐ}}}} = {y_hi}$ nên đường thẳng $y = {m_out}$ chỉ cắt đồ thị tại duy nhất $1$ điểm.",
            ),
            make_statement(
                f"Hệ số tự do $d = f(0)$ bằng ${d_c}$.",
                True,
                f"Đồ thị cắt trục tung $Oy$ tại điểm $(0; {d_c})$ nên $d = f(0) = {d_c}$.",
            ),
            make_statement(
                f"Hàm số {'đồng biến' if s == 1 else 'nghịch biến'} trên khoảng $({x1}; {x2})$.",
                False,
                f"Trên khoảng $({x1}; {x2})$, đồ thị đi {'xuống' if s == 1 else 'lên'} nên hàm số {'nghịch biến' if s == 1 else 'đồng biến'}.",
            ),
            make_statement(
                f"Phương trình $f(x) = {y_hi}$ có đúng $3$ nghiệm thực phân biệt.",
                False,
                f"Đường thẳng $y = {y_hi}$ tiếp xúc với đồ thị tại điểm cực đại và cắt tại $1$ điểm khác, nên phương trình có đúng $2$ nghiệm.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 2,
            "Đọc đồ thị hàm số bậc ba và tương giao",
            content, pool,
            image=_asset_url(svg_name),
            image_caption="Đồ thị hàm số bậc ba $y = f(x)$ trên mặt phẳng $Oxy$.",
        )

    else:
        # Derivative graph y = f'(x) SVG: 12 strictly distinct (r1, r2, r3) triples
        params = [
            (1, -1, 1, 3), (-1, -2, 1, 4), (1, -2, 0, 2), (-1, -3, 0, 2),
            (1, -2, 1, 3), (-1, -1, 2, 5), (1, -1, 2, 4), (-1, -2, 0, 3),
            (1, -3, -1, 1), (-1, -3, -1, 2), (1, 0, 2, 4), (-1, 0, 2, 5),
        ]
        s, r1, r2, r3 = _pick_unique(params, occ, salt)
        # Scale nicely so peak stays within [-3, 3]
        fp_raw = lambda x: s * (x - r1) * (x - r2) * (x - r3)
        max_abs = max(abs(fp_raw(r1 + (r3 - r1) * i / 40.0)) for i in range(41))
        scale = 2.2 / max(max_abs, 1.0)
        fp_fn = lambda x: scale * fp_raw(x)

        svg_name = f"fp-graph-{code}.svg"
        svg_plotter.plot_cubic_or_derivative(
            func=fp_fn,
            x_range=(r1 - 1.2, r3 + 1.2),
            y_range=(-3.2, 3.2),
            x_ticks=list(range(r1 - 1, r3 + 2)),
            y_ticks=[-2, -1, 0, 1, 2],
            key_points=[(float(r1), 0.0, ""), (float(r2), 0.0, ""), (float(r3), 0.0, "")],
            curve_label="y = f'(x)",
            title="Đồ thị hàm số đạo hàm y = f'(x)",
            out_path=str(assets_dir / svg_name),
        )
        # On (r1, r2): sign of fp is + if s == 1 else -
        # On (r2, r3): sign of fp is - if s == 1 else +
        inc_12 = (s == 1)
        r2_is_max = (s == 1)
        mid_23 = r2 + 1  # integer inside (r2, r3] since r3 - r2 >= 2
        content = (
            "Cho hàm số $y = f(x)$ có đạo hàm liên tục trên $\\mathbb{R}$. Đồ thị của hàm số đạo hàm $y = f'(x)$ "
            f"cắt trục hoành tại đúng $3$ điểm có hoành độ $x = {r1}$, $x = {r2}$ và $x = {r3}$ như hình vẽ bên dưới."
        )
        pool = [
            make_statement(
                "Hàm số $y = f(x)$ có đúng $3$ điểm cực trị.",
                True,
                f"$f'(x)$ đổi dấu khi đi qua cả $3$ nghiệm đơn $x = {r1}$, $x = {r2}$, $x = {r3}$ nên $f(x)$ có đúng $3$ điểm cực trị.",
            ),
            make_statement(
                f"Hàm số $y = f(x)$ {'đồng biến' if inc_12 else 'nghịch biến'} trên khoảng $({r1}; {r2})$.",
                True,
                f"Trên $({r1}; {r2})$, đồ thị $y = f'(x)$ nằm {'trên' if inc_12 else 'dưới'} trục $Ox$ nên $f'(x) {'> 0' if inc_12 else '< 0'}$.",
            ),
            make_statement(
                f"Điểm $x = {r2}$ là điểm {'cực tiểu' if r2_is_max else 'cực đại'} của hàm số $y = f(x)$.",
                False,
                f"Khi đi qua $x = {r2}$, $f'(x)$ đổi dấu từ {'dương sang âm' if r2_is_max else 'âm sang dương'} nên $x = {r2}$ là điểm {'cực đại' if r2_is_max else 'cực tiểu'}.",
            ),
            make_statement(
                f"Ta có bất đẳng thức $f({r2}) {'<' if s == 1 else '>'} f({mid_23})$.",
                False,
                f"Trên $({r2}; {r3})$, $f'(x) {'< 0' if s == 1 else '> 0'}$ nên $f(x)$ {'nghịch biến' if s == 1 else 'đồng biến'}, suy ra $f({r2}) {'>' if s == 1 else '<'} f({mid_23})$.",
            ),
            make_statement(
                f"Điểm $x = {r1}$ là điểm {'cực tiểu' if s == 1 else 'cực đại'} của hàm số $y = f(x)$.",
                True,
                f"Qua $x = {r1}$, $f'(x)$ đổi dấu từ {'âm sang dương' if s == 1 else 'dương sang âm'} nên $x = {r1}$ là điểm {'cực tiểu' if s == 1 else 'cực đại'}.",
            ),
            make_statement(
                f"Hàm số $y = f(x)$ {'đồng biến' if s == 1 else 'nghịch biến'} trên khoảng $({r2}; {r3})$.",
                False,
                f"Trên $({r2}; {r3})$, đồ thị $y = f'(x)$ nằm {'dưới' if s == 1 else 'trên'} trục $Ox$ nên $f(x)$ {'nghịch biến' if s == 1 else 'đồng biến'}.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 2,
            "Xét tính đơn điệu và cực trị từ đồ thị đạo hàm f'(x)",
            content, pool,
            image=_asset_url(svg_name),
            image_caption="Đồ thị hàm số đạo hàm $y = f'(x)$ trên $\\mathbb{R}$.",
        )


# ---------------------------------------------------------------------------
# Câu 3 (6 dạng): Lợi nhuận max / Xây bể không nắp / Chèo đò hải đăng SVG /
#                 Tăng trưởng quần thể / Suy giảm ánh sáng / Lạm phát–Lãi kép
# ---------------------------------------------------------------------------
def gen_q3_applied_model(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_03"
    item_id = f"{exam_id}-p1-q3"
    n_var = 6
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 23 + 303 + variant * 41

    if variant == 0:
        # Profit optimization P(x) = -x^3 + p2*x^2 + p1*x - c0
        params = [
            (12, 2, 200), (14, 4, 250), (16, 2, 300), (18, 4, 400),
            (20, 4, 500), (10, 2, 150), (16, 4, 350), (12, 4, 180),
            (20, 2, 450), (14, 2, 220), (18, 2, 360), (22, 4, 600),
        ]
        x_opt, x_neg, c0 = _pick_unique(params, occ, salt)
        p2 = 3 * (x_opt - x_neg) // 2
        p1 = 3 * x_opt * x_neg
        P = lambda x: -(x ** 3) + p2 * (x ** 2) + p1 * x - c0
        P_max = P(x_opt)
        P_5 = P(5)
        content = (
            f"Một xưởng sản xuất linh kiện ước tính hàm lợi nhuận (tính bằng triệu đồng) "
            f"khi sản xuất và tiêu thụ hết $x$ trăm sản phẩm mỗi tháng ($0 \\le x \\le {x_opt + 10}$) là "
            f"$P(x) = {fmt_poly([-1, p2, p1, -c0])}$."
        )
        pool = [
            make_statement(
                f"Nếu xưởng không sản xuất sản phẩm nào ($x = 0$) thì chịu mức lỗ cố định ${c0}$ triệu đồng.",
                True,
                f"Tại $x = 0$, $P(0) = -{c0}$ triệu đồng, tương ứng mức lỗ cố định ${c0}$ triệu đồng.",
            ),
            make_statement(
                f"Đạo hàm của hàm lợi nhuận là $P'(x) = {fmt_poly([-3, 2 * p2, p1])}$.",
                True,
                f"Lấy đạo hàm từng hạng tử: $P'(x) = {fmt_poly([-3, 2 * p2, p1])}$.",
            ),
            make_statement(
                f"Lợi nhuận đạt cực đại khi xưởng sản xuất ${x_opt + 2}$ trăm sản phẩm mỗi tháng.",
                False,
                f"Giải $P'(x) = -3(x - {x_opt})(x + {x_neg}) = 0$ ($x \\ge 0$) thu được $x = {x_opt}$ trăm sản phẩm.",
            ),
            make_statement(
                f"Mức lợi nhuận tối đa mỗi tháng của xưởng là ${P_max}$ triệu đồng.",
                True,
                f"Thay $x = {x_opt}$ vào $P(x)$: $P({x_opt}) = {P_max}$ triệu đồng.",
            ),
            make_statement(
                f"Khi sản xuất $5$ trăm sản phẩm, lợi nhuận đạt ${P_5 + 50}$ triệu đồng.",
                False,
                f"Thay $x = 5$: $P(5) = {P_5}$ triệu đồng.",
            ),
            make_statement(
                f"Trên khoảng $({x_opt}; {x_opt + 10})$, càng tăng sản lượng thì lợi nhuận càng tăng.",
                False,
                f"Với $x > {x_opt}$, $P'(x) < 0$ nên lợi nhuận giảm dần khi tăng sản lượng vượt quá ${x_opt}$ trăm sản phẩm.",
            ),
        ]
        title = "Ứng dụng đạo hàm tối ưu hóa lợi nhuận sản xuất"

    elif variant == 1:
        # Open-top square-base tank: side x, height h = V/x^2, surface area S(x) = x^2 + 4V/x
        # Choose x_opt = 2*a -> V = 4*a^3 => h_opt = a, S_min = 12*a^2 (exact integers!)
        params = [
            (2, 1), (3, 1), (4, 1), (5, 1),
            (2, 2), (3, 2), (4, 2), (5, 2),
            (6, 1), (2, 3), (3, 3), (4, 3),
        ]
        a_base, unit_cost = _pick_unique(params, occ, salt)
        x_opt = 2 * a_base
        V = 4 * (a_base ** 3)
        h_opt = a_base
        s_min = 12 * (a_base ** 2)
        c_min = s_min * unit_cost
        s_at_a = a_base * a_base + 4 * V // a_base  # x = a_base => a^2 + 16a^2 = 17a^2
        content = (
            f"Người ta cần xây một bể chứa nước hình hộp chữ nhật không nắp có đáy hình vuông cạnh $x$ (m) "
            f"và thể tích $V = {V}\\text{{ m}}^3$. Biết đơn giá xây dựng toàn bộ mặt đáy và bốn mặt bên đều là "
            f"${unit_cost}$ triệu đồng/$\\text{{m}}^2$."
        )
        pool = [
            make_statement(
                f"Chiều cao của bể tính theo cạnh đáy $x$ là $h = \\frac{{{V}}}{{x^2}}$ (m).",
                True,
                f"Vì $V = x^2 h = {V}$ nên $h = \\frac{{{V}}}{{x^2}}$ (m).",
            ),
            make_statement(
                f"Tổng diện tích xây dựng bể là $S(x) = x^2 + \\frac{{{4 * V}}}{{x}}$ ($\\text{{m}}^2$, $x > 0$).",
                True,
                f"Diện tích đáy là $x^2$, diện tích bốn mặt bên là $4xh = 4x\\cdot\\frac{{{V}}}{{x^2}} = \\frac{{{4 * V}}}{{x}}$.",
            ),
            make_statement(
                f"Để chi phí xây dựng nhỏ nhất thì cạnh đáy phải chọn $x = {x_opt + 1}\\text{{ m}}$.",
                False,
                f"$S'(x) = 2x - \\frac{{{4 * V}}}{{x^2}} = 0 \\Leftrightarrow x^3 = {2 * V} \\Leftrightarrow x = {x_opt}\\text{{ m}}$.",
            ),
            make_statement(
                f"Khi tối ưu chi phí, chiều cao của bể bằng $h = {h_opt}\\text{{ m}}$ (bằng một nửa cạnh đáy).",
                True,
                f"Với $x = {x_opt}\\text{{ m}}$, chiều cao $h = \\frac{{{V}}}{{{x_opt}^2}} = {h_opt}\\text{{ m}} = \\frac{{x}}{{2}}$.",
            ),
            make_statement(
                f"Chi phí xây dựng thấp nhất có thể là ${c_min + 10 * unit_cost}$ triệu đồng.",
                False,
                f"Diện tích nhỏ nhất $S_{{\\min}} = {x_opt}^2 + \\frac{{{4 * V}}}{{{x_opt}}} = {s_min}\\text{{ m}}^2$, nên chi phí thấp nhất là ${c_min}$ triệu đồng.",
            ),
            make_statement(
                f"Nếu chọn cạnh đáy $x = {a_base}\\text{{ m}}$ thì diện tích xây dựng là ${s_at_a - 4}\\text{{ m}}^2$.",
                False,
                f"Tại $x = {a_base}$: $S({a_base}) = {a_base}^2 + \\frac{{{4 * V}}}{{{a_base}}} = {s_at_a}\\text{{ m}}^2$.",
            ),
        ]
        title = "Ứng dụng đạo hàm tối ưu diện tích xây bể chứa không nắp"

    elif variant == 2:
        # Lighthouse rowing + walking (SVG)
        # Pythagorean (v1, b_py, v2): x_opt = d * v1 / b_py, row_dist = d * v2 / b_py
        params = [
            (4, 9, 3, 5), (8, 12, 3, 5), (3, 8, 4, 5), (6, 12, 4, 5),
            (12, 10, 5, 13), (8, 10, 6, 10), (6, 11, 8, 10), (4, 11, 3, 5),
            (3, 10, 4, 5), (8, 15, 3, 5), (6, 14, 4, 5), (12, 14, 5, 13),
        ]
        d_km, L_km, v1, v2 = _pick_unique(params, occ, salt)
        b_py = int(round(math.sqrt(v2 * v2 - v1 * v1)))
        x_opt = Fraction(d_km * v1, b_py)
        row_opt = Fraction(d_km * v2, b_py)
        t_min = row_opt / v1 + (L_km - x_opt) / v2
        t_zero = Fraction(d_km, v1) + Fraction(L_km, v2)

        svg_name = f"lighthouse-{code}.svg"
        svg_plotter.plot_lighthouse_shore(
            d_label=f"{d_km} km",
            l_label=f"HB = {L_km} km",
            title="Hành trình chèo thuyền từ hải đăng A đến trạm B",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Một ngọn hải đăng đặt tại vị trí $A$ cách bờ biển thẳng một khoảng $AH = {d_km}\\text{{ km}}$. "
            f"Trên bờ biển có một trạm tiếp tế $B$ cách chân đường vuông góc $H$ một khoảng $HB = {L_km}\\text{{ km}}$ (như hình vẽ). "
            f"Một người chèo thuyền từ $A$ vào điểm $M$ trên đoạn $HB$ (đặt $HM = x$ km, $0 \\le x \\le {L_km}$) "
            f"với vận tốc $v_1 = {v1}\\text{{ km/h}}$, sau đó đi bộ từ $M$ đến $B$ với vận tốc $v_2 = {v2}\\text{{ km/h}}$."
        )
        pool = [
            make_statement(
                f"Tổng thời gian di chuyển từ $A$ đến $B$ là $T(x) = \\frac{{\\sqrt{{x^2 + {d_km * d_km}}}}}{{{v1}}} + \\frac{{{L_km} - x}}{{{v2}}}$ (giờ).",
                True,
                f"Quãng đường chèo thuyền $AM = \\sqrt{{x^2 + {d_km}^2}}$, quãng đường đi bộ $MB = {L_km} - x$, nên $T(x) = \\frac{{AM}}{{{v1}}} + \\frac{{MB}}{{{v2}}}$.",
            ),
            make_statement(
                f"Thời gian di chuyển đạt giá trị nhỏ nhất khi vị trí đổ bộ $M$ cách $H$ một khoảng $x = {fmt_frac(x_opt)}\\text{{ km}}$.",
                True,
                f"Giải $T'(x) = \\frac{{x}}{{{v1}\\sqrt{{x^2+{d_km*d_km}}}}} - \\frac{{1}}{{{v2}}} = 0 \\Leftrightarrow x = \\frac{{{d_km}\\cdot {v1}}}{{\\sqrt{{{v2}^2-{v1}^2}}}} = {fmt_frac(x_opt)}\\text{{ km}}$.",
            ),
            make_statement(
                f"Thời gian di chuyển ngắn nhất từ $A$ đến $B$ là $T_{{\\min}} = {fmt_frac(t_min)}$ giờ.",
                True,
                f"Thay $x = {fmt_frac(x_opt)}$: $T_{{\\min}} = \\frac{{{fmt_frac(row_opt)}}}{{{v1}}} + \\frac{{{fmt_frac(L_km - x_opt)}}}{{{v2}}} = {fmt_frac(t_min)}$ giờ.",
            ),
            make_statement(
                f"Nếu người đó chèo thẳng vào $H$ ($x = 0$) rồi đi bộ đến $B$ thì tổng thời gian là ${fmt_frac(t_zero + Fraction(1, 2))}$ giờ.",
                False,
                f"Khi $x = 0$: $T(0) = \\frac{{{d_km}}}{{{v1}}} + \\frac{{{L_km}}}{{{v2}}} = {fmt_frac(t_zero)}$ giờ.",
            ),
            make_statement(
                f"Để tiết kiệm thời gian nhất, người đó nên chèo thẳng một mạch từ $A$ đến $B$ (ứng với $x = {L_km}\\text{{ km}}$).",
                False,
                f"Hàm $T(x)$ đạt cực tiểu duy nhất tại $x = {fmt_frac(x_opt)} < {L_km}$, nên chèo thẳng đến $B$ tốn nhiều thời gian hơn.",
            ),
            make_statement(
                f"Khi $x = {fmt_frac(x_opt)}\\text{{ km}}$, quãng đường chèo thuyền $AM$ bằng ${fmt_frac(row_opt + 2)}\\text{{ km}}$.",
                False,
                f"$AM = \\sqrt{{\\left({fmt_frac(x_opt)}\\right)^2 + {d_km}^2}} = {fmt_frac(row_opt)}\\text{{ km}}$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 3,
            "Bài toán tối ưu thời gian chèo thuyền – đi bộ (ngọn hải đăng)",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Sơ đồ ngọn hải đăng $A$ cách bờ ${d_km}\\text{{ km}}$ và trạm $B$ cách $H$ một khoảng ${L_km}\\text{{ km}}$.",
        )

    elif variant == 3:
        # Population / bacteria growth N(t) = N0 * 2^(t/T)
        params = [
            (500, 2, "vi khuẩn E. coli"), (1000, 3, "tế bào nấm men"), (2000, 4, "vi khuẩn trong phòng thí nghiệm"),
            (400, 3, "quần thể tảo đơn bào"), (800, 2, "vi sinh vật nuôi cấy"), (1500, 4, "tế bào sinh học"),
            (600, 5, "quần thể vi khuẩn"), (1200, 2, "tế bào vi sinh"), (2500, 3, "quần thể vi khuẩn"),
            (300, 4, "tế bào nấm men"), (1600, 5, "quần thể tảo"), (900, 3, "vi khuẩn nuôi cấy"),
        ]
        n0, T, subject_noun = _pick_unique(params, occ, salt)
        n_3T = n0 * 8
        t_16 = 4 * T
        r_rate = math.log(2.0) / T
        content = (
            f"Số lượng một quần thể {subject_noun} tăng trưởng theo quy luật hàm số mũ "
            f"$N(t) = {n0}\\cdot 2^{{t/{T}}}$, trong đó $t$ tính bằng giờ ($t \\ge 0$)."
        )
        pool = [
            make_statement(
                f"Số lượng ban đầu tại thời điểm $t = 0$ là ${n0}$ cá thể.",
                True,
                f"Thay $t = 0$: $N(0) = {n0}\\cdot 2^0 = {n0}$ cá thể.",
            ),
            make_statement(
                f"Sau ${3 * T}$ giờ, số lượng cá thể trong quần thể đạt ${n_3T}$.",
                True,
                f"Thay $t = {3 * T}$: $N({3 * T}) = {n0}\\cdot 2^3 = {n_3T}$.",
            ),
            make_statement(
                f"Để số lượng gấp $16$ lần ban đầu thì cần đúng ${t_16 - T}$ giờ.",
                False,
                f"Giải $2^{{t/{T}}} = 16 = 2^4 \\Leftrightarrow t = {t_16}$ giờ.",
            ),
            make_statement(
                f"Viết dưới dạng $N(t) = N_0 e^{{rt}}$, hằng số tăng trưởng là $r = \\frac{{\\ln 2}}{{{T}}} \\approx {fmt_tex(r_rate, 3)}$ giờ$^{{-1}}$.",
                True,
                f"Vì $2^{{t/{T}}} = e^{{(\\frac{{\\ln 2}}{{{T}}})t}}$ nên $r = \\frac{{\\ln 2}}{{{T}}} \\approx {fmt_tex(r_rate, 3)}$ giờ$^{{-1}}$.",
            ),
            make_statement(
                "Tốc độ tăng trưởng tức thời $N'(t)$ là một hằng số không đổi theo thời gian.",
                False,
                f"$N'(t) = {n0}\\cdot \\frac{{\\ln 2}}{{{T}}}\\cdot 2^{{t/{T}}}$ tăng theo hàm mũ của $t$, không phải hằng số.",
            ),
            make_statement(
                f"Sau ${2 * T}$ giờ, số lượng cá thể tăng thêm đúng ${2 * n0}$ so với ban đầu.",
                False,
                f"Sau ${2 * T}$ giờ, $N({2 * T}) = 4\\cdot {n0} = {4 * n0}$, tức tăng thêm ${3 * n0}$ cá thể.",
            ),
        ]
        title = "Mô hình tăng trưởng quần thể theo hàm số mũ"

    elif variant == 4:
        # Light attenuation I(x) = I0 * e^(-mu * x)
        params = [
            (100, Fraction(1, 5)), (200, Fraction(1, 4)), (400, Fraction(1, 2)), (150, Fraction(1, 5)),
            (300, Fraction(1, 4)), (250, Fraction(1, 2)), (500, Fraction(1, 5)), (120, Fraction(1, 4)),
            (320, Fraction(1, 2)), (180, Fraction(1, 5)), (240, Fraction(1, 4)), (600, Fraction(1, 2)),
        ]
        i0, mu = _pick_unique(params, occ, salt)
        mu_f = float(mu)
        inv_mu = Fraction(1, 1) / mu
        d_half = math.log(2.0) / mu_f
        i_at_2 = i0 * math.exp(-mu_f * 2.0)
        d_10pct = math.log(10.0) / mu_f
        content = (
            f"Khi chiếu một chùm sáng đơn sắc có cường độ ban đầu $I_0 = {i0}\\text{{ W/m}}^2$ "
            f"truyền thẳng vào nước biển, cường độ ánh sáng ở độ sâu $x$ (mét, $x \\ge 0$) tuân theo định luật "
            f"$I(x) = {i0}e^{{-{fmt_frac(mu)}x}}$."
        )
        pool = [
            make_statement(
                "Hàm số $I(x)$ nghịch biến trên $[0; +\\infty)$, tức càng xuống sâu cường độ ánh sáng càng giảm.",
                True,
                f"Ta có $I'(x) = -{fmt_frac(i0 * mu)}e^{{-{fmt_frac(mu)}x}} < 0$ với mọi $x \\ge 0$ nên $I(x)$ nghịch biến.",
            ),
            make_statement(
                f"Độ sâu để cường độ ánh sáng giảm còn một nửa là $x = {fmt_frac(inv_mu)}\\ln 2 \\approx {fmt_tex(d_half, 2)}\\text{{ m}}$.",
                True,
                f"Giải $e^{{-{fmt_frac(mu)}x}} = \\frac{{1}}{{2}} \\Leftrightarrow x = {fmt_frac(inv_mu)}\\ln 2 \\approx {fmt_tex(d_half, 2)}\\text{{ m}}$.",
            ),
            make_statement(
                f"Ở độ sâu $x = 2\\text{{ m}}$, cường độ ánh sáng nhỏ hơn ${fmt_tex(i_at_2 * 0.5, 1)}\\text{{ W/m}}^2$.",
                False,
                f"Thay $x = 2$: $I(2) = {i0}e^{{-{fmt_frac(2 * mu)}}} \\approx {fmt_tex(i_at_2, 2)}\\text{{ W/m}}^2$.",
            ),
            make_statement(
                f"Độ sâu tại đó cường độ ánh sáng chỉ còn $10\\%$ giá trị ban đầu xấp xỉ ${fmt_tex(d_10pct, 2)}\\text{{ m}}$.",
                True,
                f"$e^{{-{fmt_frac(mu)}x}} = 0{{,}}1 \\Leftrightarrow x = {fmt_frac(inv_mu)}\\ln 10 \\approx {fmt_tex(d_10pct, 2)}\\text{{ m}}$.",
            ),
            make_statement(
                "Tồn tại một độ sâu hữu hạn $x_0 > 0$ sao cho $I(x_0) = 0$.",
                False,
                f"Vì $e^{{-{fmt_frac(mu)}x}} > 0$ với mọi $x \\in \\mathbb{{R}}$ nên $I(x) > 0$ ở mọi độ sâu hữu hạn.",
            ),
            make_statement(
                f"Tỉ số cường độ sáng $\\frac{{I(x + 1)}}{{I(x)}}$ thay đổi phụ thuộc vào độ sâu $x$.",
                False,
                f"$\\frac{{I(x+1)}}{{I(x)}} = e^{{-{fmt_frac(mu)}}}$ là hằng số không phụ thuộc vào $x$.",
            ),
        ]
        title = "Mô hình suy giảm cường độ ánh sáng theo hàm số mũ"

    else:
        # Inflation / compound growth P_n = P_0 * (1 + r)^n
        params = [
            (100, 5, 2), (200, 6, 2), (150, 8, 2), (250, 4, 2),
            (120, 10, 2), (300, 5, 3), (180, 6, 3), (400, 8, 2),
            (500, 4, 3), (160, 7, 2), (240, 9, 2), (350, 6, 2),
        ]
        p0, r_pct, k_yr = _pick_unique(params, occ, salt)
        r = r_pct / 100.0
        pk = p0 * ((1.0 + r) ** k_yr)
        p_simple = p0 * (1.0 + k_yr * r)
        n_double = math.log(2.0) / math.log(1.0 + r)
        n_double_ceil = math.ceil(n_double)
        content = (
            f"Giả sử mức giá trung bình của một giỏ hàng hóa (hoặc khoản vốn tích lũy) ban đầu là $P_0 = {p0}$ triệu đồng "
            f"và tăng đều với tỉ lệ lạm phát (lãi kép) $r = {r_pct}\\%$ mỗi năm theo công thức $P_n = P_0(1 + r)^n$ "
            f"sau $n$ năm ($n \\in \\mathbb{{N}}^*$)."
        )
        pool = [
            make_statement(
                f"Sau ${k_yr}$ năm, giá trị đạt $P_{{{k_yr}}} = {p0}(1{{,}}{r_pct:02d})^{{{k_yr}}} \\approx {fmt_tex(pk, 2)}$ triệu đồng.",
                True,
                f"Thay $n = {k_yr}$ và $r = 0{{,}}{r_pct:02d}$: $P_{{{k_yr}}} = {p0}\\cdot (1{{,}}{r_pct:02d})^{{{k_yr}}} \\approx {fmt_tex(pk, 2)}$ triệu đồng.",
            ),
            make_statement(
                f"Dãy số $(P_n)$ lập thành một cấp số nhân có công bội $q = 1{{,}}{r_pct:02d}$.",
                True,
                f"Ta có $\\frac{{P_{{n+1}}}}{{P_n}} = 1 + r = 1{{,}}{r_pct:02d}$ không đổi với mọi $n$.",
            ),
            make_statement(
                f"Sau đúng ${n_double_ceil}$ năm thì giá trị $P_n$ lần đầu tiên vượt gấp đôi giá trị ban đầu $P_0$.",
                True,
                f"Giải $(1{{,}}{r_pct:02d})^n > 2 \\Leftrightarrow n > \\log_{{1{{,}}{r_pct:02d}}} 2 \\approx {fmt_tex(n_double, 2)}$, nên số năm nguyên nhỏ nhất là ${n_double_ceil}$.",
            ),
            make_statement(
                f"Sau ${k_yr}$ năm, giá trị $P_{{{k_yr}}}$ đúng bằng ${fmt_tex(p_simple, 2)}$ triệu đồng (tăng tuyến tính ${k_yr} \\cdot {r_pct}\\%$).",
                False,
                f"Theo công thức lũy thừa $(1+r)^{{{k_yr}}} > 1 + {k_yr}r$, nên $P_{{{k_yr}}} \\approx {fmt_tex(pk, 2)} > {fmt_tex(p_simple, 2)}$ triệu đồng.",
            ),
            make_statement(
                f"Thời gian để giá trị tăng gấp đôi được tính bằng công thức $n = \\frac{{2}}{{r}} = {fmt_tex(2.0 / r, 1)}$ năm.",
                False,
                f"Phải giải $(1+r)^n = 2 \\Leftrightarrow n = \\frac{{\\ln 2}}{{\\ln(1+r)}} \\approx {fmt_tex(n_double, 2)}$ năm.",
            ),
            make_statement(
                f"Mức tăng tuyệt đối trong năm thứ hai $P_2 - P_1$ bằng đúng mức tăng trong năm thứ nhất $P_1 - P_0$.",
                False,
                f"Vì $P_2 - P_1 = P_1 r > P_0 r = P_1 - P_0$ nên mức tăng tuyệt đối năm sau lớn hơn năm trước.",
            ),
        ]
        title = "Mô hình lạm phát và lãi kép theo hàm số mũ – lôgarit"

    return build_part1_item(rng, code, item_id, exam_id, 3, title, content, pool)


# ---------------------------------------------------------------------------
# Câu 4 (5 dạng): Nguyên hàm & bẫy tích / Diện tích phẳng SVG /
#                 Phân nhánh liên tục / Thể tích mặt cắt parabol / Quãng đường v(t)
# ---------------------------------------------------------------------------
def gen_q4_integral(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_04"
    item_id = f"{exam_id}-p1-q4"
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 29 + 404 + variant * 43

    if variant == 0:
        # Basic antiderivative + trap int(f*g) != int(f)*int(g)
        params = [
            (1, 2, 1), (1, 3, -1), (2, 2, 2), (2, 3, -2),
            (1, 1, 3), (2, 4, 1), (1, 4, -2), (3, 4, 2),
            (1, 2, -3), (2, 2, -1), (1, 3, 2), (3, 5, -1),
        ]
        a, b, c0 = _pick_unique(params, occ, salt)
        assert a * a - 3 * b < 0  # strictly positive on R
        F = lambda x: x ** 3 - a * (x ** 2) + b * x + c0
        int_0_2 = F(2) - F(0)
        vol_coeff = (
            Fraction(9 * (2 ** 5), 5)
            - Fraction(12 * a * (2 ** 4), 4)
            + Fraction((4 * a * a + 6 * b) * (2 ** 3), 3)
            - Fraction(4 * a * b * (2 ** 2), 2)
            + Fraction(b * b * 2, 1)
        )
        content = (
            f"Cho hàm số $f(x) = {fmt_poly([3, -2 * a, b])}$ và gọi $F(x)$ là một nguyên hàm của $f(x)$ "
            f"trên $\\mathbb{{R}}$ thỏa mãn $F(0) = {c0}$."
        )
        pool = [
            make_statement(
                f"Hàm số $F(x) = {fmt_poly([1, -a, b, c0])}$.",
                True,
                f"Nguyên hàm tổng quát $F(x) = {fmt_poly([1, -a, b])} + C$. Do $F(0) = {c0}$ nên $C = {c0}$.",
            ),
            make_statement(
                f"Giá trị tích phân $I = \\int_0^2 f(x)\\,\\mathrm{{d}}x$ bằng ${int_0_2}$.",
                True,
                f"$I = F(2) - F(0) = ({F(2)}) - ({F(0)}) = {int_0_2}$.",
            ),
            make_statement(
                "Ta luôn có công thức nguyên hàm của tích $\\int x\\cdot f(x)\\,\\mathrm{d}x = \\left(\\int x\\,\\mathrm{d}x\\right)\\cdot\\left(\\int f(x)\\,\\mathrm{d}x\\right)$.",
                False,
                "Nguyên hàm của một tích không bằng tích các nguyên hàm (lấy đạo hàm vế phải bằng $x F(x) + \\frac{x^2}{2}f(x) \\neq x f(x)$).",
            ),
            make_statement(
                f"Thể tích khối tròn xoay khi quay hình phẳng giới hạn bởi $y = f(x)$, $Ox$, $x = 0$, $x = 2$ quanh trục $Ox$ là $V = {fmt_frac(vol_coeff)}\\pi$.",
                True,
                f"$V = \\pi\\int_0^2 [f(x)]^2\\,\\mathrm{{d}}x = {fmt_frac(vol_coeff)}\\pi$.",
            ),
            make_statement(
                f"Diện tích hình phẳng giới hạn bởi đồ thị $y = f(x)$, trục $Ox$ và hai đường thẳng $x = 0$, $x = 2$ bằng ${int_0_2 + 2}$.",
                False,
                f"Do $\\Delta' = {a * a - 3 * b} < 0$ nên $f(x) > 0$ trên $[0; 2]$, suy ra $S = \\int_0^2 f(x)\\,\\mathrm{{d}}x = {int_0_2}$.",
            ),
            make_statement(
                f"Giá trị $F(1) = {F(1) + 3}$.",
                False,
                f"Thay $x = 1$: $F(1) = 1 - {a} + {b} + {c0} = {F(1)}$.",
            ),
        ]
        title = "Nguyên hàm, bẫy tính chất tích và ứng dụng tích phân"

    elif variant == 1:
        # Area + revolution volume of parabola y = a*x*(b - x) and Ox (SVG)
        params = [
            (1, 2), (2, 2), (3, 2), (1, 3),
            (2, 3), (1, 4), (3, 1), (4, 1),
            (2, 1), (4, 2), (1, 5), (2, 4),
        ]
        a, b = _pick_unique(params, occ, salt)
        area = Fraction(a * (b ** 3), 6)
        vol_sq = Fraction(a * a * (b ** 5), 30)
        peak_y = a * b * b / 4.0
        svg_name = f"int-area-{code}.svg"
        svg_plotter.plot_integral_regions(
            f_func=lambda x: a * x * (b - x),
            g_func=None,
            bounds=[0.0, float(b)],
            region_labels=["S"],
            x_range=(-0.6, b + 0.8),
            y_range=(-0.5, peak_y * 1.25 + 0.5),
            x_ticks=list(range(0, b + 1)),
            y_ticks=[0, round(peak_y, 1)],
            f_label=f"y = {fmt_poly([-a, a * b, 0]).replace(' ', '')}",
            title="Miền hình phẳng (H) giới hạn bởi Parabol và trục Ox",
            out_path=str(assets_dir / svg_name),
        )
        poly_tex = fmt_poly([-a, a * b, 0])
        content = (
            f"Cho hình phẳng $(H)$ giới hạn bởi đồ thị hàm số $y = f(x) = {poly_tex}$ "
            f"và trục hoành $Ox$ như hình vẽ bên dưới."
        )
        pool = [
            make_statement(
                f"Đồ thị hàm số $y = f(x)$ cắt trục hoành tại hai điểm $x = 0$ và $x = {b}$.",
                True,
                f"Giải ${poly_tex} = 0 \\Leftrightarrow x = 0$ hoặc $x = {b}$.",
            ),
            make_statement(
                f"Diện tích hình phẳng $(H)$ bằng $S = {fmt_frac(area)}$.",
                True,
                f"$S = \\int_0^{{{b}}} ({poly_tex})\\,\\mathrm{{d}}x = \\frac{{{a}\\cdot {b}^3}}{{6}} = {fmt_frac(area)}$.",
            ),
            make_statement(
                f"Thể tích khối tròn xoay khi quay $(H)$ quanh trục $Ox$ là $V = {fmt_frac(vol_sq + Fraction(1, 3))}\\pi$.",
                False,
                f"$V = \\pi\\int_0^{{{b}}} [f(x)]^2\\,\\mathrm{{d}}x = \\pi\\cdot\\frac{{{a}^2\\cdot {b}^5}}{{30}} = {fmt_frac(vol_sq)}\\pi$.",
            ),
            make_statement(
                f"Một vật thể nằm giữa $x = 0$ và $x = {b}$, có thiết diện vuông góc trục $Ox$ là hình vuông cạnh $f(x)$, có thể tích bằng ${fmt_frac(vol_sq)}$.",
                True,
                f"$V = \\int_0^{{{b}}} [f(x)]^2\\,\\mathrm{{d}}x = {fmt_frac(vol_sq)}$.",
            ),
            make_statement(
                f"Diện tích hình phẳng $(H)$ được tính bằng công thức $S = \\pi\\int_0^{{{b}}} f(x)\\,\\mathrm{{d}}x$.",
                False,
                "Công thức diện tích hình phẳng không có hệ số $\\pi$: $S = \\int_0^b |f(x)|\\,\\mathrm{d}x$.",
            ),
            make_statement(
                f"Thể tích khối tròn xoay khi quay $(H)$ quanh trục $Ox$ là $V = {fmt_frac(area)}\\pi$.",
                False,
                f"Phải lấy tích phân của $[f(x)]^2$ chứ không phải $f(x)$; giá trị đúng là $V = {fmt_frac(vol_sq)}\\pi$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 4,
            "Diện tích hình phẳng và thể tích khối tròn xoay từ Parabol",
            content, pool,
            image=_asset_url(svg_name),
            image_caption="Hình phẳng $(H)$ giới hạn bởi đường cong $y = f(x)$ và trục hoành $Ox$.",
        )

    elif variant == 2:
        # Piecewise continuous function
        params = [
            (1, 3, 2), (1, 6, 4), (1, 3, 4), (1, 6, 2),
            (2, 3, 4), (2, 3, 2), (1, 9, 4), (1, 9, 6),
            (2, 3, 6), (1, 6, 8), (1, 3, 6), (2, 3, 8),
        ]
        x0, k_quad, a_lin = _pick_unique(params, occ, salt)
        m_val = k_quad * x0 * x0 - a_lin * x0
        x_hi = x0 + 1
        part_left = Fraction(k_quad * (x0 ** 3), 3)
        part_right = Fraction(a_lin * (x_hi ** 2 - x0 ** 2), 2) + Fraction(m_val * (x_hi - x0), 1)
        total_int = part_left + part_right
        content = (
            "Cho hàm số phân nhánh liên tục trên $\\mathbb{R}$ xác định bởi:\n"
            f"$$f(x) = \\begin{{cases}} {fmt_poly([a_lin, m_val])} & \\text{{khi }} x \\ge {x0} \\\\ "
            f"{k_quad}x^2 & \\text{{khi }} x < {x0} \\end{{cases}}$$"
        )
        pool = [
            make_statement(
                f"Tích phân $\\int_0^{{{x0}}} f(x)\\,\\mathrm{{d}}x$ có giá trị bằng ${fmt_frac(part_left)}$.",
                True,
                f"Trên $[0; {x0}]$, $f(x) = {k_quad}x^2$ nên $\\int_0^{{{x0}}} {k_quad}x^2\\,\\mathrm{{d}}x = {fmt_frac(part_left)}$.",
            ),
            make_statement(
                f"Tích phân $\\int_0^{{{x_hi}}} f(x)\\,\\mathrm{{d}}x$ có giá trị bằng ${fmt_frac(total_int)}$.",
                True,
                f"$\\int_0^{{{x_hi}}} f(x)\\,\\mathrm{{d}}x = \\int_0^{{{x0}}} {k_quad}x^2\\,\\mathrm{{d}}x + \\int_{{{x0}}}^{{{x_hi}}} ({fmt_poly([a_lin, m_val])})\\,\\mathrm{{d}}x = {fmt_frac(part_left)} + {fmt_frac(part_right)} = {fmt_frac(total_int)}$.",
            ),
            make_statement(
                f"Nếu $F(x)$ là nguyên hàm của $f(x)$ trên $\\mathbb{{R}}$ thỏa mãn $F(0) = 0$ thì $F({x_hi}) = {fmt_frac(total_int + 1)}$.",
                False,
                f"Theo Newton – Leibniz, $F({x_hi}) = F(0) + \\int_0^{{{x_hi}}} f(x)\\,\\mathrm{{d}}x = {fmt_frac(total_int)}$.",
            ),
            make_statement(
                f"Hàm số $f(x)$ không có nguyên hàm trên $\\mathbb{{R}}$ vì công thức đổi tại $x = {x0}$.",
                False,
                f"Ta có $\\lim_{{x\\to {x0}^-}} f(x) = {k_quad * x0 * x0} = \\lim_{{x\\to {x0}^+}} f(x) = f({x0})$, nên $f(x)$ liên tục trên $\\mathbb{{R}}$ và có nguyên hàm trên $\\mathbb{{R}}$.",
            ),
            make_statement(
                f"Tích phân $\\int_{{{x0}}}^{{{x_hi}}} f(x)\\,\\mathrm{{d}}x = {fmt_frac(part_right)}$.",
                True,
                f"Trên $[{x0}; {x_hi}]$, $f(x) = {fmt_poly([a_lin, m_val])}$ nên tích phân bằng ${fmt_frac(part_right)}$.",
            ),
            make_statement(
                f"Hàm số $f(x)$ bị gián đoạn tại $x = {x0}$.",
                False,
                f"Hai giới hạn một bên tại $x = {x0}$ đều bằng ${k_quad * x0 * x0} = f({x0})$ nên hàm liên tục tại $x = {x0}$.",
            ),
        ]
        title = "Tích phân và nguyên hàm của hàm số phân nhánh liên tục"

    elif variant == 3:
        # Solid volume by parabolic cross-section: at x in [0, L], cross-section is a parabolic segment
        # of base width w(x) = c*sqrt(x) and height h(x) = k*sqrt(x) -> S(x) = (2/3)*w*h = (2/3)*c*k*x
        # V = int_0^L (2/3)*c*k*x dx = (1/3)*c*k*L^2
        params = [
            (2, 3, 3), (3, 2, 4), (4, 3, 3), (3, 4, 2),
            (2, 3, 6), (3, 3, 4), (6, 2, 3), (4, 3, 5),
            (3, 5, 4), (2, 6, 3), (5, 3, 4), (6, 3, 2),
        ]
        c_w, k_h, L = _pick_unique(params, occ, salt)
        s_coeff = Fraction(2 * c_w * k_h, 3)  # S(x) = s_coeff * x
        vol = Fraction(c_w * k_h * L * L, 3)
        s_at_L = s_coeff * L
        vol_half = Fraction(c_w * k_h * L * L, 12)  # on [0, L/2]
        content = (
            f"Một vật thể $(T)$ nằm giữa hai mặt phẳng $x = 0$ và $x = {L}$. Khi cắt $(T)$ bởi mặt phẳng "
            f"vuông góc với trục $Ox$ tại điểm có hoành độ $x \\in [0; {L}]$, ta thu được thiết diện là một "
            f"hình parabol có độ dài cạnh đáy $w(x) = {c_w}\\sqrt{{x}}$ và chiều cao $h(x) = {k_h}\\sqrt{{x}}$ "
            f"(biết diện tích hình parabol đáy $w$, cao $h$ là $S = \\frac{{2}}{{3}}wh$)."
        )
        pool = [
            make_statement(
                f"Diện tích thiết diện tại hoành độ $x$ là $S(x) = {fmt_frac(s_coeff)}x$.",
                True,
                f"$S(x) = \\frac{{2}}{{3}} w(x) h(x) = \\frac{{2}}{{3}}({c_w}\\sqrt{{x}})({k_h}\\sqrt{{x}}) = {fmt_frac(s_coeff)}x$.",
            ),
            make_statement(
                f"Tại mặt phẳng $x = {L}$, diện tích thiết diện đạt $S({L}) = {fmt_frac(s_at_L)}$.",
                True,
                f"Thay $x = {L}$ vào $S(x)$: $S({L}) = {fmt_frac(s_coeff)}\\cdot {L} = {fmt_frac(s_at_L)}$.",
            ),
            make_statement(
                f"Thể tích của vật thể $(T)$ bằng $V = {fmt_frac(vol)}$.",
                True,
                f"$V = \\int_0^{{{L}}} S(x)\\,\\mathrm{{d}}x = \\int_0^{{{L}}} {fmt_frac(s_coeff)}x\\,\\mathrm{{d}}x = {fmt_frac(s_coeff)}\\cdot\\frac{{{L}^2}}{{2}} = {fmt_frac(vol)}$.",
            ),
            make_statement(
                f"Thể tích của vật thể $(T)$ được tính bằng $V = \\pi\\int_0^{{{L}}} S(x)\\,\\mathrm{{d}}x = {fmt_frac(vol)}\\pi$.",
                False,
                "Công thức thể tích theo diện tích thiết diện $S(x)$ là $V = \\int_a^b S(x)\\,\\mathrm{d}x$, không nhân thêm $\\pi$.",
            ),
            make_statement(
                f"Phần vật thể nằm trong khoảng $0 \\le x \\le \\frac{{{L}}}{{2}}$ chiếm đúng một nửa thể tích của $(T)$.",
                False,
                f"Thể tích trên $[0; \\frac{{{L}}}{{2}}]$ là $\\int_0^{{{L}/2}} {fmt_frac(s_coeff)}x\\,\\mathrm{{d}}x = {fmt_frac(vol_half)} = \\frac{{1}}{{4}}V$, không phải $\\frac{{1}}{{2}}V$.",
            ),
            make_statement(
                f"Nếu thiết diện là hình tam giác cùng đáy $w(x)$ và chiều cao $h(x)$ thì thể tích vật thể sẽ lớn hơn $V$.",
                False,
                "Diện tích tam giác là $\\frac{1}{2}wh < \\frac{2}{3}wh$, nên thể tích tương ứng nhỏ hơn $V$.",
            ),
        ]
        title = "Ứng dụng tích phân tính thể tích vật thể theo mặt cắt parabol"

    else:
        # Kinematics distance from polynomial velocity v(t) = 3*p*t^2 - 2*q*t + r > 0 on [0, T]
        params = [
            (1, 2, 5, 4), (1, 1, 4, 3), (1, 3, 10, 4), (2, 3, 6, 3),
            (1, 2, 8, 5), (2, 4, 9, 3), (1, 1, 6, 4), (1, 3, 12, 5),
            (2, 2, 5, 3), (1, 4, 18, 4), (1, 2, 6, 3), (2, 3, 8, 4),
        ]
        p, q, r, T = _pick_unique(params, occ, salt)
        assert q * q - 3 * p * r < 0  # v(t) > 0 everywhere
        S_fn = lambda t: p * (t ** 3) - q * (t ** 2) + r * t
        s_total = S_fn(T)
        s_1_to_T = S_fn(T) - S_fn(1)
        a_at_2 = 6 * p * 2 - 2 * q
        v_avg = Fraction(s_total, T)
        content = (
            f"Một chất điểm chuyển động thẳng với vận tốc biến thiên theo thời gian "
            f"$v(t) = {fmt_poly([3 * p, -2 * q, r], 't')}$ ($\\text{{m/s}}$), với $t \\ge 0$ tính bằng giây."
        )
        pool = [
            make_statement(
                f"Vận tốc ban đầu của chất điểm tại $t = 0$ là $v(0) = {r}\\text{{ m/s}}$.",
                True,
                f"Thay $t = 0$: $v(0) = {r}\\text{{ m/s}}$.",
            ),
            make_statement(
                f"Gia tốc tức thời tại thời điểm $t = 2\\text{{ s}}$ là $a(2) = {a_at_2}\\text{{ m/s}}^2$.",
                True,
                f"$a(t) = v'(t) = {fmt_poly([6 * p, -2 * q], 't')}$, nên $a(2) = {a_at_2}\\text{{ m/s}}^2$.",
            ),
            make_statement(
                f"Quãng đường chất điểm đi được trong ${T}$ giây đầu tiên là $S = {s_total}\\text{{ m}}$.",
                True,
                f"Vì $v(t) > 0$ mọi $t$ nên $S = \\int_0^{{{T}}} v(t)\\,\\mathrm{{d}}t = \\left.({fmt_poly([p, -q, r, 0], 't')})\\right|_0^{{{T}}} = {s_total}\\text{{ m}}$.",
            ),
            make_statement(
                f"Quãng đường chất điểm đi được từ $t = 1\\text{{ s}}$ đến $t = {T}\\text{{ s}}$ là ${s_1_to_T + r}\\text{{ m}}$.",
                False,
                f"$S_{{[1;{T}]}} = S({T}) - S(1) = {s_total} - {S_fn(1)} = {s_1_to_T}\\text{{ m}}$.",
            ),
            make_statement(
                f"Vận tốc trung bình của chất điểm trong ${T}$ giây đầu tiên là ${fmt_frac(v_avg + 2)}\\text{{ m/s}}$.",
                False,
                f"$v_{{\\text{{tb}}}} = \\frac{{S({T})}}{{{T}}} = {fmt_frac(v_avg)}\\text{{ m/s}}$.",
            ),
            make_statement(
                "Chất điểm đổi chiều chuyển động ít nhất một lần trong khoảng thời gian $t > 0$.",
                False,
                f"Biệt thức $\\Delta' = {q}^2 - 3\\cdot {p}\\cdot {r} = {q * q - 3 * p * r} < 0$ nên $v(t) > 0$ với mọi $t$, chất điểm không đổi chiều.",
            ),
        ]
        title = "Ứng dụng tích phân tính quãng đường chuyển động"

    return build_part1_item(rng, code, item_id, exam_id, 4, title, content, pool)


# ---------------------------------------------------------------------------
# Câu 5 (6 dạng — kèm SVG): Chóp đáy vuông / Chóp đáy chữ nhật / Chóp S.ABC SA⊥đáy /
#                           Chóp S.ABC mặt bên ⊥ đáy / Chóp đáy thoi / Hình lập phương
# ---------------------------------------------------------------------------
def gen_q5_solid_geometry(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_05"
    item_id = f"{exam_id}-p1-q5"
    n_var = 6
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 31 + 505 + variant * 47

    if variant == 0:
        # S.ABCD square base side a, SA = a*sqrt(2) or a*sqrt(6)
        params = [
            (2, 2), (3, 2), (4, 2), (5, 2), (6, 2), (8, 2),
            (2, 6), (3, 6), (4, 6), (5, 6), (6, 6), (9, 2),
        ]
        a, rad = _pick_unique(params, occ, salt)
        sa_tex = f"{a}\\sqrt{{{rad}}}"
        sa_svg = f"{a}√{rad}"
        ang_sc = 45 if rad == 2 else 60
        vol_exact = fmt_sqrt_exact(rad, a ** 3, 3)
        vol_wrong = fmt_sqrt_exact(rad, a ** 3, 1)
        # 1/d^2 = 1/(rad*a^2) + 2/a^2 = (2*rad + 1)/(rad*a^2) => d = a*sqrt(rad*(2*rad+1))/(2*rad+1)
        denom_d = 2 * rad + 1
        d_sbd_tex = fmt_sqrt_exact(rad * denom_d, a, denom_d)
        svg_name = f"pyr-sq-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="square",
            perp_edge="SA",
            dim_labels={"SA": sa_svg, "BC": str(a), "show_diag": "1"},
            title="Hình chóp S.ABCD có SA ⊥ (ABCD)",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh $a = {a}$, "
            f"cạnh bên $SA \\perp (ABCD)$ và $SA = {sa_tex}$ (như hình vẽ)."
        )
        tan_sca_tex = "1" if rad == 2 else "\\sqrt{3}"
        pool = [
            make_statement(
                "Đường thẳng $BC$ vuông góc với mặt phẳng $(SAB)$.",
                True,
                "Vì $BC \\perp AB$ (đáy là hình vuông) và $BC \\perp SA$ (do $SA \\perp (ABCD)$) nên $BC \\perp (SAB)$.",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SC$ và mặt phẳng đáy $(ABCD)$ bằng ${ang_sc}^\\circ$.",
                True,
                f"Hình chiếu của $SC$ lên $(ABCD)$ là $AC = {a}\\sqrt{{2}}$. Ta có $\\tan\\widehat{{SCA}} = \\frac{{{sa_tex}}}{{{a}\\sqrt{{2}}}} = {tan_sca_tex} \\Rightarrow \\widehat{{SCA}} = {ang_sc}^\\circ$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABCD$ bằng $V = {vol_wrong}$.",
                False,
                f"$V = \\frac{{1}}{{3}} S_{{ABCD}} \\cdot SA = \\frac{{1}}{{3}} \\cdot {a}^2 \\cdot {sa_tex} = {vol_exact}$.",
            ),
            make_statement(
                f"Khoảng cách từ điểm $A$ đến mặt phẳng $(SBD)$ bằng ${d_sbd_tex}$.",
                True,
                f"Áp dụng hệ thức tứ diện vuông $A.SBD$: $\\frac{{1}}{{d^2}} = \\frac{{1}}{{SA^2}} + \\frac{{1}}{{AB^2}} + \\frac{{1}}{{AD^2}} = \\frac{{{denom_d}}}{{{rad}\\cdot {a}^2}} \\Rightarrow d = {d_sbd_tex}$.",
            ),
            make_statement(
                "Hai mặt phẳng $(SBD)$ và $(SAC)$ không vuông góc với nhau.",
                False,
                "Vì $BD \\perp AC$ và $BD \\perp SA$ nên $BD \\perp (SAC)$, suy ra $(SBD) \\perp (SAC)$.",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SC$ và mặt phẳng đáy $(ABCD)$ bằng ${90 - ang_sc if ang_sc != 45 else 30}^\\circ$.",
                False,
                f"Góc giữa $SC$ và $(ABCD)$ là $\\widehat{{SCA}} = {ang_sc}^\\circ$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 5,
            "Quan hệ vuông góc, góc và khoảng cách trong hình chóp đáy vuông",
            content, pool,
            image=_asset_url(svg_name),
            image_caption="Hình chóp $S.ABCD$ đáy hình vuông và $SA \\perp (ABCD)$.",
        )

    elif variant == 1:
        # S.ABCD rectangle base AB = a, AD = b, SA perp (ABCD), SA = AC (Pythagorean a,b,c)
        params = [
            (3, 4, 5), (4, 3, 5), (6, 8, 10), (8, 6, 10),
            (5, 12, 13), (12, 5, 13), (9, 12, 15), (12, 9, 15),
            (8, 15, 17), (15, 8, 17), (3, 4, 10), (6, 8, 5),
        ]
        a, b, sa = _pick_unique(params, occ, salt)
        ac = int(round(math.hypot(a, b)))
        sc_45 = (sa == ac)
        vol = Fraction(a * b * sa, 3)
        # d(A, (SCD)) = SA * AD / sqrt(SA^2 + AD^2) = sa * b / sqrt(sa^2 + b^2)
        d_scd_sq_num = (sa * b) ** 2
        d_scd_den_sq = sa * sa + b * b
        d_scd_tex = fmt_sqrt_exact(d_scd_den_sq, sa * b, d_scd_den_sq)
        svg_name = f"pyr-rect-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="rectangle",
            perp_edge="SA",
            dim_labels={"SA": str(sa), "AB": str(a), "BC": str(b), "show_diag": "1"},
            title="Hình chóp S.ABCD đáy hình chữ nhật, SA ⊥ (ABCD)",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình chữ nhật với $AB = {a}$, $AD = {b}$, "
            f"cạnh bên $SA \\perp (ABCD)$ và $SA = {sa}$ (như hình vẽ)."
        )
        pool = [
            make_statement(
                "Đường thẳng $CD$ vuông góc với mặt phẳng $(SAD)$.",
                True,
                "Vì $CD \\perp AD$ (đáy hình chữ nhật) và $CD \\perp SA$ (do $SA \\perp (ABCD)$) nên $CD \\perp (SAD)$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABCD$ bằng $V = {fmt_frac(vol)}$.",
                True,
                f"$V = \\frac{{1}}{{3}} AB\\cdot AD\\cdot SA = \\frac{{1}}{{3}}\\cdot {a}\\cdot {b}\\cdot {sa} = {fmt_frac(vol)}$.",
            ),
            make_statement(
                f"Khoảng cách từ $A$ đến mặt phẳng $(SCD)$ bằng ${d_scd_tex}$.",
                True,
                f"Kẻ $AH \\perp SD$ thì $AH \\perp (SCD)$, nên $d(A,(SCD)) = \\frac{{SA\\cdot AD}}{{\\sqrt{{SA^2 + AD^2}}}} = {d_scd_tex}$.",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SC$ và mặt phẳng đáy $(ABCD)$ bằng ${60 if sc_45 else 45}^\\circ$.",
                False,
                f"Ta có $AC = \\sqrt{{{a}^2 + {b}^2}} = {ac}$, suy ra $\\tan\\widehat{{SCA}} = \\frac{{SA}}{{AC}} = {fmt_frac(Fraction(sa, ac))}$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABCD$ bằng ${a * b * sa}$.",
                False,
                f"Công thức thể tích khối chóp có hệ số $\\frac{{1}}{{3}}$, nên $V = {fmt_frac(vol)}$.",
            ),
            make_statement(
                "Hai mặt phẳng $(SAC)$ và $(SBD)$ vuông góc với nhau.",
                False,
                f"Vì $AB = {a} \\neq {b} = AD$ nên $AC$ không vuông góc $BD$, do đó $(SAC)$ không vuông góc $(SBD)$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 5,
            "Hình chóp đáy hình chữ nhật: vuông góc, khoảng cách và thể tích",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABCD$ đáy hình chữ nhật $AB = {a}, AD = {b}$ và $SA = {sa} \\perp (ABCD)$.",
        )

    elif variant == 2:
        # S.ABC right triangle at B, SA perp (ABC)
        params = [
            (2, 2, "sqrt3"), (3, 3, "sqrt3"), (4, 4, "sqrt3"), (2, 4, "sqrt3"),
            (3, 6, "sqrt3"), (4, 6, "sqrt3"), (2, 2, "eq"), (3, 3, "eq"),
            (4, 4, "eq"), (6, 6, "eq"), (3, 4, "sqrt3"), (4, 3, "eq"),
        ]
        a, b, mode = _pick_unique(params, occ, salt)
        if mode == "sqrt3":
            sa_tex = f"{a}\\sqrt{{3}}"
            sa_svg = f"{a}√3"
            ang_sb = 60
            d_sbc_tex = fmt_sqrt_exact(3, a, 2)
            vol_tex = fmt_sqrt_exact(3, a * a * b, 6)
            vol_wrong = fmt_sqrt_exact(3, a * a * b, 2)
        else:
            sa_tex = str(a)
            sa_svg = str(a)
            ang_sb = 45
            d_sbc_tex = fmt_sqrt_exact(2, a, 2)
            vol_tex = fmt_frac(Fraction(a * a * b, 6))
            vol_wrong = fmt_frac(Fraction(a * a * b, 2))

        svg_name = f"pyr-tri-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="triangle",
            perp_edge="SA",
            dim_labels={"SA": sa_svg, "BC": str(b)},
            title="Hình chóp S.ABC có SA ⊥ (ABC)",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Cho hình chóp $S.ABC$ có đáy $ABC$ là tam giác vuông tại $B$ với $AB = {a}$, $BC = {b}$, "
            f"cạnh bên $SA \\perp (ABC)$ và $SA = {sa_tex}$ (như hình vẽ)."
        )
        tan_sba_tex = "\\sqrt{3}" if mode == "sqrt3" else "1"
        pool = [
            make_statement(
                "Mặt phẳng $(SBC)$ vuông góc với mặt phẳng $(SAB)$.",
                True,
                "Vì $BC \\perp AB$ và $BC \\perp SA$ nên $BC \\perp (SAB)$, suy ra $(SBC) \\perp (SAB)$.",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SB$ và mặt phẳng đáy $(ABC)$ bằng ${ang_sb}^\\circ$.",
                True,
                f"Ta có $\\tan\\widehat{{SBA}} = \\frac{{SA}}{{AB}} = {tan_sba_tex} \\Rightarrow \\widehat{{SBA}} = {ang_sb}^\\circ$.",
            ),
            make_statement(
                f"Khoảng cách từ $A$ đến mặt phẳng $(SBC)$ bằng ${d_sbc_tex}$.",
                True,
                f"Hạ $AH \\perp SB$ thì $AH \\perp (SBC)$, suy ra $d(A,(SBC)) = \\frac{{SA\\cdot AB}}{{\\sqrt{{SA^2 + AB^2}}}} = {d_sbc_tex}$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABC$ bằng $V = {vol_wrong}$.",
                False,
                f"$V = \\frac{{1}}{{3}} \\cdot \\frac{{1}}{{2}} AB\\cdot BC\\cdot SA = {vol_tex}$.",
            ),
            make_statement(
                "Tam giác $SBC$ là tam giác vuông tại $C$.",
                False,
                "Vì $BC \\perp (SAB)$ nên $BC \\perp SB$, do đó $\\triangle SBC$ vuông tại $B$ (không phải tại $C$).",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SB$ và mặt phẳng $(ABC)$ bằng ${30 if ang_sb == 60 else 60}^\\circ$.",
                False,
                f"Góc giữa $SB$ và $(ABC)$ chính là $\\widehat{{SBA}} = {ang_sb}^\\circ$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 5,
            "Hình chóp tam giác vuông: chứng minh vuông góc, khoảng cách và thể tích",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABC$ đáy vuông tại $B$ và $SA = {sa_tex} \\perp (ABC)$.",
        )

    elif variant == 3:
        # S.ABC with equilateral face (SAB) perp (ABC), base ABC is equilateral of side a
        params = [2, 4, 6, 8, 3, 5, 10, 12, 7, 9, 14, 16]
        a = _pick_unique(params, occ, salt)
        sh_tex = fmt_sqrt_exact(3, a, 2)
        vol = Fraction(a ** 3, 8)  # (1/3)*(a^2*sqrt(3)/4)*(a*sqrt(3)/2) = a^3 / 8
        sc_tex = fmt_sqrt_exact(6, a, 2)  # sqrt((a*sqrt(3)/2)^2 * 2) = a*sqrt(6)/2
        svg_name = f"pyr-face-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="triangle",
            perp_edge="SH_AB",
            dim_labels={"AB": str(a), "BC": str(a)},
            title="Hình chóp S.ABC có mặt bên (SAB) ⊥ (ABC)",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Cho hình chóp $S.ABC$ có đáy $ABC$ là tam giác đều cạnh $a = {a}$. "
            f"Mặt bên $SAB$ là tam giác đều và nằm trong mặt phẳng vuông góc với đáy $(ABC)$ (gọi $H$ là trung điểm $AB$, như hình vẽ)."
        )
        pool = [
            make_statement(
                "Đường thẳng $SH$ vuông góc với mặt phẳng đáy $(ABC)$.",
                True,
                "Vì $(SAB) \\perp (ABC)$ theo giao tuyến $AB$ và $SH \\perp AB$ trong $(SAB)$ nên $SH \\perp (ABC)$.",
            ),
            make_statement(
                "Góc giữa đường thẳng $SC$ và mặt phẳng đáy $(ABC)$ bằng $45^\\circ$.",
                True,
                f"Ta có $SH = CH = {sh_tex}$, nên $\\tan\\widehat{{SCH}} = \\frac{{SH}}{{CH}} = 1 \\Rightarrow \\widehat{{SCH}} = 45^\\circ$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABC$ bằng $V = {fmt_frac(vol)}$.",
                True,
                f"$V = \\frac{{1}}{{3}} S_{{ABC}}\\cdot SH = \\frac{{1}}{{3}}\\cdot\\frac{{{a}^2\\sqrt{{3}}}}{{4}}\\cdot\\frac{{{a}\\sqrt{{3}}}}{{2}} = \\frac{{{a}^3}}{{8}} = {fmt_frac(vol)}$.",
            ),
            make_statement(
                "Đường thẳng $AB$ không vuông góc với đường thẳng $SC$.",
                False,
                "Vì $AB \\perp SH$ và $AB \\perp CH$ nên $AB \\perp (SHC)$, suy ra $AB \\perp SC$.",
            ),
            make_statement(
                f"Độ dài cạnh bên $SC$ bằng ${a}$.",
                False,
                f"Trong tam giác vuông cân $SHC$: $SC = \\sqrt{{SH^2 + CH^2}} = {sc_tex}$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABC$ bằng ${fmt_frac(vol * 3)}$.",
                False,
                f"Thể tích khối chóp là $V = \\frac{{1}}{{3}} S_{{ABC}}\\cdot SH = {fmt_frac(vol)}$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 5,
            "Hình chóp có mặt bên vuông góc đáy: góc đường–mặt và thể tích",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABC$ có $(SAB) \\perp (ABC)$, $H$ là trung điểm $AB$.",
        )

    elif variant == 4:
        # S.ABCD rhombus base side a, angle BAD = 60 deg, SA perp (ABCD)
        params = [
            (2, "sqrt3"), (3, "sqrt3"), (4, "sqrt3"), (5, "sqrt3"), (6, "sqrt3"), (8, "sqrt3"),
            (2, "eq"), (3, "eq"), (4, "eq"), (5, "eq"), (6, "eq"), (8, "eq"),
        ]
        a, mode = _pick_unique(params, occ, salt)
        # AC = a*sqrt(3), BD = a, S_ABCD = a^2*sqrt(3)/2
        if mode == "sqrt3":
            sa_tex = f"{a}\\sqrt{{3}}"
            sa_svg = f"{a}√3"
            ang_sc = 45
            ang_sb = 60
            vol_tex = fmt_frac(Fraction(a ** 3, 2))  # (1/3)*(a^2*sqrt(3)/2)*(a*sqrt(3)) = a^3 / 2
            vol_wrong = fmt_frac(Fraction(3 * a ** 3, 2))
        else:
            sa_tex = str(a)
            sa_svg = str(a)
            ang_sc = 30
            ang_sb = 45
            vol_tex = fmt_sqrt_exact(3, a ** 3, 6)
            vol_wrong = fmt_sqrt_exact(3, a ** 3, 2)

        svg_name = f"pyr-rhom-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="rhombus",
            perp_edge="SA",
            dim_labels={"SA": sa_svg, "BC": str(a), "show_diag": "1", "show_bd": "1"},
            title="Hình chóp S.ABCD đáy hình thoi, SA ⊥ (ABCD)",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình thoi cạnh $a = {a}$ và góc $\\widehat{{BAD}} = 60^\\circ$. "
            f"Cạnh bên $SA \\perp (ABCD)$ và $SA = {sa_tex}$ (như hình vẽ)."
        )
        tan_sc_rhom = "1" if mode == "sqrt3" else "\\frac{1}{\\sqrt{3}}"
        tan_sb_rhom = "\\sqrt{3}" if mode == "sqrt3" else "1"
        pool = [
            make_statement(
                "Hai mặt phẳng $(SBD)$ và $(SAC)$ vuông góc với nhau.",
                True,
                "Vì $BD \\perp AC$ (hai đường chéo hình thoi) và $BD \\perp SA$ nên $BD \\perp (SAC)$, suy ra $(SBD) \\perp (SAC)$.",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SC$ và mặt phẳng đáy $(ABCD)$ bằng ${ang_sc}^\\circ$.",
                True,
                f"Vì $\\widehat{{BAD}} = 60^\\circ$ nên $AC = {a}\\sqrt{{3}}$. Do đó $\\tan\\widehat{{SCA}} = \\frac{{SA}}{{AC}} = {tan_sc_rhom} \\Rightarrow \\widehat{{SCA}} = {ang_sc}^\\circ$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABCD$ bằng $V = {vol_tex}$.",
                True,
                f"$S_{{ABCD}} = \\frac{{{a}^2\\sqrt{{3}}}}{{2}}$, suy ra $V = \\frac{{1}}{{3}} S_{{ABCD}}\\cdot SA = {vol_tex}$.",
            ),
            make_statement(
                f"Góc giữa đường thẳng $SB$ và mặt phẳng đáy $(ABCD)$ bằng ${30 if ang_sb == 60 else 60}^\\circ$.",
                False,
                f"Ta có $\\tan\\widehat{{SBA}} = \\frac{{SA}}{{AB}} = {tan_sb_rhom} \\Rightarrow \\widehat{{SBA}} = {ang_sb}^\\circ$.",
            ),
            make_statement(
                f"Thể tích khối chóp $S.ABCD$ bằng $V = {vol_wrong}$.",
                False,
                f"Quên hệ số $\\frac{{1}}{{3}}$ là sai; giá trị đúng là $V = {vol_tex}$.",
            ),
            make_statement(
                f"Độ dài đường chéo $BD$ của hình thoi bằng ${a}\\sqrt{{3}}$.",
                False,
                f"Vì $\\widehat{{BAD}} = 60^\\circ$ nên $\\triangle ABD$ đều cạnh ${a}$, suy ra $BD = {a}$ (còn $AC = {a}\\sqrt{{3}}$).",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 5,
            "Hình chóp đáy hình thoi: quan hệ vuông góc, góc và thể tích",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABCD$ đáy hình thoi cạnh ${a}$, $\\widehat{{BAD}} = 60^\\circ$ và $SA = {sa_tex} \\perp (ABCD)$.",
        )

    else:
        # Cube ABCD.A'B'C'D' of side a (SVG)
        params = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15]
        a = _pick_unique(params, occ, salt)
        diag_space = fmt_sqrt_exact(3, a, 1)
        d_a_bddp = fmt_sqrt_exact(2, a, 2)
        d_a_apbd = fmt_sqrt_exact(3, a, 3)
        vol_tet = fmt_frac(Fraction(a ** 3, 6))
        svg_name = f"cube-3d-{code}.svg"
        svg_plotter.plot_cube_3d(
            side_label=str(a),
            title=f"Hình lập phương ABCD.A'B'C'D' cạnh {a}",
            out_path=str(assets_dir / svg_name),
        )
        content = f"Cho hình lập phương $ABCD.A'B'C'D'$ có độ dài cạnh bằng $a = {a}$ (như hình vẽ)."
        pool = [
            make_statement(
                f"Độ dài đường chéo $AC'$ của hình lập phương bằng ${diag_space}$.",
                True,
                f"$AC' = \\sqrt{{a^2 + a^2 + a^2}} = a\\sqrt{{3}} = {diag_space}$.",
            ),
            make_statement(
                f"Khoảng cách từ điểm $A$ đến mặt phẳng $(BDD'B')$ bằng ${d_a_bddp}$.",
                True,
                f"Vì $AC \\perp (BDD'B')$ tại tâm $O$ của đáy nên $d(A, (BDD'B')) = AO = \\frac{{a\\sqrt{{2}}}}{{2}} = {d_a_bddp}$.",
            ),
            make_statement(
                f"Khoảng cách từ điểm $A$ đến mặt phẳng $(A'BD)$ bằng ${d_a_apbd}$.",
                True,
                f"Tứ diện $A.A'BD$ vuông tại $A$ nên $\\frac{{1}}{{d^2}} = \\frac{{3}}{{a^2}} \\Rightarrow d = \\frac{{a\\sqrt{{3}}}}{{3}} = {d_a_apbd}$.",
            ),
            make_statement(
                "Góc giữa hai đường thẳng $AB'$ và $CD$ bằng $60^\\circ$.",
                False,
                "Vì $CD \\parallel AB$ nên góc giữa $AB'$ và $CD$ bằng $\\widehat{B'AB} = 45^\\circ$.",
            ),
            make_statement(
                f"Thể tích khối tứ diện $A'.ABD$ bằng ${fmt_frac(Fraction(a ** 3, 3))}$.",
                False,
                f"$V_{{A'.ABD}} = \\frac{{1}}{{3}}\\cdot \\frac{{1}}{{2}}a^2 \\cdot a = \\frac{{a^3}}{{6}} = {vol_tet}$.",
            ),
            make_statement(
                "Đường thẳng $AC'$ vuông góc với mặt phẳng $(ABCD)$.",
                False,
                "Đường thẳng $AA' \\perp (ABCD)$, còn $AC'$ tạo với $(ABCD)$ góc nhọn thỏa mãn $\\tan\\alpha = \\frac{1}{\\sqrt{2}}$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 5,
            "Hình lập phương: đường chéo, góc hai đường thẳng và khoảng cách",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Hình lập phương $ABCD.A'B'C'D'$ có cạnh bằng ${a}$.",
        )


# ---------------------------------------------------------------------------
# Câu 6 (4 dạng): Oxyz Ba điểm & mặt phẳng / Điểm–mặt phẳng (hình chiếu, đối xứng) /
#                 Đường thẳng–mặt phẳng (giao điểm, góc) / Hai đường thẳng Oxyz
# ---------------------------------------------------------------------------
def gen_q6_oxyz_line_plane(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_06"
    item_id = f"{exam_id}-p1-q6"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 37 + 606 + variant * 53

    if variant == 0:
        # Three points A, B, C (exact integer centroid G) + line d perp (ABC)
        presets = [
            ((1, 0, 2), (2, 3, -1), (0, 3, 2)),
            ((2, -1, 0), (1, 2, 3), (3, 2, -3)),
            ((0, 1, 1), (3, -2, 1), (0, 1, 4)),
            ((1, 2, -1), (4, -1, 2), (1, 2, 2)),
            ((-1, 1, 2), (2, 1, -1), (2, 4, 2)),
            ((3, 0, 1), (0, 3, 1), (0, 0, 4)),
            ((2, 1, -2), (-1, 4, 1), (2, 1, 4)),
            ((1, -2, 3), (4, 1, 0), (1, 4, 3)),
            ((0, 2, -1), (3, 2, 2), (3, -1, 2)),
            ((-2, 1, 0), (1, 4, 3), (1, 1, 6)),
            ((4, -1, 2), (1, 2, 2), (1, -1, 5)),
            ((2, 2, 1), (5, -1, 1), (-1, 2, 4)),
            ((1, 1, -3), (4, 1, 0), (1, 4, 0)),
            ((-1, 2, 1), (2, -1, 4), (2, 5, 1)),
            ((3, -2, 0), (0, 1, 3), (0, 4, 0)),
            ((2, 0, 3), (-1, 3, 0), (5, 0, 0)),
        ]
        A, B, C = _pick_unique(presets, occ, salt)
        AB = _vec_sub(B, A)
        AC = _vec_sub(C, A)
        G = (Fraction(A[0] + B[0] + C[0], 3), Fraction(A[1] + B[1] + C[1], 3), Fraction(A[2] + B[2] + C[2], 3))
        nx, ny, nz = _simplify_vec(_vec_cross(AB, AC))
        assert (nx, ny, nz) != (0, 0, 0)
        d_plane = -(nx * A[0] + ny * A[1] + nz * A[2])
        plane_tex = fmt_plane(nx, ny, nz, d_plane)
        line_tex = fmt_line_param(A, (nx, ny, nz))
        proj_oxy = (A[0], A[1], 0)
        wrong_proj = (0, 0, A[2]) if A[2] != 0 else (A[0], 0, 0)
        mid_ab = (Fraction(A[0] + B[0], 2), Fraction(A[1] + B[1], 2), Fraction(A[2] + B[2], 2))

        content = (
            f"Trong không gian $Oxyz$, cho ba điểm $A{fmt_coord(*A)}$, $B{fmt_coord(*B)}$, $C{fmt_coord(*C)}$ "
            f"và đường thẳng $d$ có phương trình tham số:\n$$d: {line_tex}$$"
        )
        pool = [
            make_statement(
                f"Vectơ $\\overrightarrow{{AB}} = {fmt_coord(*AB)}$ và trọng tâm tam giác $ABC$ là $G{fmt_coord(*G)}$.",
                True,
                f"$\\overrightarrow{{AB}} = {fmt_coord(*AB)}$ và $G = \\frac{{A + B + C}}{{3}} = {fmt_coord(*G)}$.",
            ),
            make_statement(
                f"Phương trình mặt phẳng $(ABC)$ là ${plane_tex}$.",
                True,
                f"VTPT $\\vec{{n}} = {fmt_coord(nx, ny, nz)}$ cùng phương $[\\overrightarrow{{AB}}, \\overrightarrow{{AC}}]$, đi qua $A{fmt_coord(*A)}$ nên $(ABC): {plane_tex}$.",
            ),
            make_statement(
                "Đường thẳng $d$ song song với mặt phẳng $(ABC)$.",
                False,
                f"Đường thẳng $d$ có VTCP $\\vec{{u}} = {fmt_coord(nx, ny, nz)}$ cùng phương VTPT của $(ABC)$ nên $d \\perp (ABC)$.",
            ),
            make_statement(
                f"Hình chiếu vuông góc của điểm $A$ lên mặt phẳng $(Oxy)$ là điểm $H{fmt_coord(*wrong_proj)}$.",
                False,
                f"Hình chiếu vuông góc của $A{fmt_coord(*A)}$ lên $(Oxy)$ ($z = 0$) là $H{fmt_coord(*proj_oxy)}$.",
            ),
            make_statement(
                f"Trung điểm của đoạn thẳng $AB$ là $M{fmt_coord(*mid_ab)}$.",
                True,
                f"Tọa độ trung điểm $M = \\frac{{A + B}}{{2}} = {fmt_coord(*mid_ab)}$.",
            ),
            make_statement(
                f"Điểm $O(0; 0; 0)$ {'không thuộc' if d_plane == 0 else 'thuộc'} mặt phẳng $(ABC)$.",
                False,
                (
                    f"Thay $O(0;0;0)$ vào vế trái của $(ABC)$ được ${d_plane} = 0$ nên $O \\in (ABC)$."
                    if d_plane == 0
                    else f"Thay $O(0;0;0)$ vào vế trái của $(ABC)$ được ${d_plane} \\neq 0$ nên $O \\notin (ABC)$."
                ),
            ),
        ]
        title = "Phương trình mặt phẳng, trọng tâm và đường thẳng trong Oxyz"

    elif variant == 1:
        # Point M and plane (P) with exact integer projection H and reflection M'
        presets = [
            ((1, 0, -1), (2, -2, 1), 1), ((0, 2, 1), (1, 2, 2), 2),
            ((-1, 1, 2), (2, 1, -2), 1), ((2, -1, 0), (1, -2, 2), 2),
            ((1, 1, 1), (2, 2, -1), 1), ((3, 0, -2), (2, -2, 1), 2),
            ((0, -2, 3), (1, 2, -2), 1), ((-2, 1, 1), (2, 1, 2), 2),
            ((2, 2, -1), (1, 2, 2), 1), ((1, -3, 2), (2, -1, 2), 2),
            ((-1, 0, 4), (2, 2, 1), 1), ((0, 1, -2), (1, -2, -2), 2),
            ((3, -1, 1), (2, -2, 1), 1), ((1, 2, 0), (2, 1, -2), 2),
            ((-2, 2, 1), (1, 2, 2), 1), ((2, 0, 2), (2, 2, -1), 2),
        ]
        H, n_v, k = _pick_unique(presets, occ, salt)
        M = (H[0] + k * n_v[0], H[1] + k * n_v[1], H[2] + k * n_v[2])
        Mp = (H[0] - k * n_v[0], H[1] - k * n_v[1], H[2] - k * n_v[2])
        norm_n = int(round(math.sqrt(n_v[0] ** 2 + n_v[1] ** 2 + n_v[2] ** 2)))  # always 3
        dist = k * norm_n
        d_p = -(n_v[0] * H[0] + n_v[1] * H[1] + n_v[2] * H[2])
        plane_tex = fmt_plane(n_v[0], n_v[1], n_v[2], d_p)
        line_mh = fmt_line_param(M, n_v)
        # Plane (Q) through M parallel to (P)
        d_q = -(n_v[0] * M[0] + n_v[1] * M[1] + n_v[2] * M[2])
        plane_q_tex = fmt_plane(n_v[0], n_v[1], n_v[2], d_q)

        content = (
            f"Trong không gian $Oxyz$, cho điểm $M{fmt_coord(*M)}$ và mặt phẳng $(P): {plane_tex}$."
        )
        pool = [
            make_statement(
                f"Khoảng cách từ điểm $M$ đến mặt phẳng $(P)$ bằng $d(M, (P)) = {dist}$.",
                True,
                f"$d(M,(P)) = \\frac{{|{n_v[0]}\\cdot({M[0]}) + {n_v[1]}\\cdot({M[1]}) + {n_v[2]}\\cdot({M[2]}) + ({d_p})|}}{{\\sqrt{{{n_v[0]}^2+{n_v[1]}^2+{n_v[2]}^2}}}} = \\frac{{{dist * norm_n}}}{{{norm_n}}} = {dist}$.",
            ),
            make_statement(
                f"Hình chiếu vuông góc của $M$ lên mặt phẳng $(P)$ là điểm $H{fmt_coord(*H)}$.",
                True,
                f"Đường thẳng qua $M$ vuông góc $(P)$ là ${line_mh}$, giao với $(P)$ tại $t = -{k}$ cho $H{fmt_coord(*H)}$.",
            ),
            make_statement(
                f"Điểm đối xứng với $M$ qua mặt phẳng $(P)$ là $M'{fmt_coord(*Mp)}$.",
                True,
                f"Vì $H$ là trung điểm $MM'$ nên $M' = 2H - M = {fmt_coord(*Mp)}$.",
            ),
            make_statement(
                f"Mặt phẳng đi qua $M$ và song song với $(P)$ có phương trình ${fmt_plane(n_v[0], n_v[1], n_v[2], -d_q if d_q != 0 else 5)}$.",
                False,
                f"Mặt phẳng qua $M{fmt_coord(*M)}$ song song $(P)$ có phương trình ${plane_q_tex}$.",
            ),
            make_statement(
                f"Khoảng cách từ $M$ đến mặt phẳng $(P)$ bằng ${dist * norm_n}$.",
                False,
                f"Quên chia cho độ dài vectơ pháp tuyến $|\\vec{{n}}| = {norm_n}$; khoảng cách đúng là ${dist}$.",
            ),
            make_statement(
                f"Hình chiếu vuông góc của $M$ lên $(P)$ là điểm $H_1{fmt_coord(H[0] + 1, H[1], H[2])}$.",
                False,
                f"Điểm $H_1$ không thuộc mặt phẳng $(P)$; hình chiếu đúng là $H{fmt_coord(*H)}$.",
            ),
        ]
        title = "Khoảng cách, hình chiếu vuông góc và điểm đối xứng qua mặt phẳng Oxyz"

    elif variant == 2:
        # Line d and plane (P): intersection I, angle sin(phi) = 1/2 (30 deg), projection of line onto (Oxy)
        # Use n = (0, 1, 1) (|n|=sqrt(2)) and u = (1, 1, 0) (|u|=sqrt(2)) => |u.n|/(|u||n|) = 1/2 => 30 deg!
        # Or n = (1, 0, 1) and u = (1, 1, 0), etc.
        presets = [
            ((1, 2, 1), (0, 1, 1), (1, 1, 0), 1),
            ((2, -1, 3), (1, 0, 1), (1, 1, 0), -1),
            ((0, 3, -1), (1, 1, 0), (1, 0, 1), 2),
            ((-1, 1, 2), (0, 1, -1), (1, 1, 0), 1),
            ((3, 0, 2), (1, 0, -1), (1, -1, 0), 1),
            ((1, -2, 1), (1, -1, 0), (1, 0, -1), -2),
            ((2, 2, -2), (0, 1, 1), (1, 0, 1), 1),
            ((-2, 1, 3), (1, 0, 1), (0, 1, 1), -1),
            ((1, 3, 0), (1, 1, 0), (0, 1, 1), 2),
            ((0, -1, 4), (0, 1, -1), (1, 0, 1), 1),
            ((3, 1, -1), (1, 0, -1), (0, 1, 1), 1),
            ((-1, 2, 2), (1, -1, 0), (0, 1, 1), -1),
            ((2, -2, 1), (0, 1, 1), (-1, 1, 0), 2),
            ((1, 0, 3), (1, 0, 1), (1, -1, 0), 1),
            ((-2, 3, 1), (1, 1, 0), (1, 0, -1), -1),
            ((4, -1, 0), (0, 1, -1), (-1, 1, 0), 1),
        ]
        I, n_v, u_v, t0 = _pick_unique(presets, occ, salt)
        dot_un = abs(_vec_dot(u_v, n_v))
        assert dot_un == 1  # |u|=sqrt(2), |n|=sqrt(2) -> sin(phi) = 1/2 -> phi = 30 deg!
        M0 = (I[0] + t0 * u_v[0], I[1] + t0 * u_v[1], I[2] + t0 * u_v[2])
        d_p = -(n_v[0] * I[0] + n_v[1] * I[1] + n_v[2] * I[2])
        plane_tex = fmt_plane(n_v[0], n_v[1], n_v[2], d_p)
        line_tex = fmt_line_param(M0, u_v)
        proj_line_tex = fmt_line_param((M0[0], M0[1], 0), (u_v[0], u_v[1], 0))

        content = (
            f"Trong không gian $Oxyz$, cho mặt phẳng $(P): {plane_tex}$ và đường thẳng $d$:\n"
            f"$$d: {line_tex}$$"
        )
        pool = [
            make_statement(
                f"Đường thẳng $d$ đi qua điểm $M_0{fmt_coord(*M0)}$ và có một vectơ chỉ phương $\\vec{{u}} = {fmt_coord(*u_v)}$.",
                True,
                f"Đọc trực tiếp từ phương trình tham số của $d$: điểm $M_0{fmt_coord(*M0)}$ và VTCP $\\vec{{u}} = {fmt_coord(*u_v)}$.",
            ),
            make_statement(
                f"Giao điểm của đường thẳng $d$ và mặt phẳng $(P)$ là điểm $I{fmt_coord(*I)}$.",
                True,
                f"Thay phương trình $d$ vào $(P)$ giải được $t = {-t0}$, suy ra giao điểm $I{fmt_coord(*I)}$.",
            ),
            make_statement(
                "Góc giữa đường thẳng $d$ và mặt phẳng $(P)$ bằng $30^\\circ$.",
                True,
                f"$\\sin\\varphi = \\frac{{|\\vec{{u}}\\cdot\\vec{{n}}|}}{{|\\vec{{u}}|\\cdot|\\vec{{n}}|}} = \\frac{{1}}{{\\sqrt{{2}}\\cdot\\sqrt{{2}}}} = \\frac{{1}}{{2}} \\Rightarrow \\varphi = 30^\\circ$.",
            ),
            make_statement(
                "Góc giữa đường thẳng $d$ và mặt phẳng $(P)$ bằng $60^\\circ$.",
                False,
                "Nhầm công thức $\\cos\\varphi = \\frac{1}{2}$ với $\\sin\\varphi = \\frac{1}{2}$; góc giữa đường thẳng và mặt phẳng là $\\varphi = 30^\\circ$.",
            ),
            make_statement(
                "Đường thẳng $d$ song song với mặt phẳng $(P)$.",
                False,
                f"Vì $\\vec{{u}}\\cdot\\vec{{n}} = {_vec_dot(u_v, n_v)} \\neq 0$ nên $d$ cắt $(P)$ tại đúng một điểm $I{fmt_coord(*I)}$.",
            ),
            make_statement(
                f"Hình chiếu vuông góc của $d$ lên mặt phẳng $(Oxy)$ đi qua điểm $H{fmt_coord(M0[0], M0[1], M0[2] + 1)}$.",
                False,
                f"Mọi điểm trên hình chiếu của $d$ lên $(Oxy)$ đều có cao độ $z = 0$; phương trình hình chiếu là ${proj_line_tex}$.",
            ),
        ]
        title = "Giao điểm, góc giữa đường thẳng và mặt phẳng trong Oxyz"

    else:
        # Two lines d1, d2 (orthogonal intersecting OR orthogonal skew)
        presets = [
            ((1, 2, 0), (1, 1, 0), (1, -1, 1), 0),
            ((2, -1, 1), (1, 0, 1), (1, 1, -1), 0),
            ((0, 1, 3), (0, 1, 1), (1, 1, -1), 1),
            ((-1, 2, 1), (1, -1, 0), (1, 1, 2), 0),
            ((3, 0, -1), (2, 1, 0), (1, -2, 1), 1),
            ((1, -2, 2), (1, 0, -1), (1, 2, 1), 0),
            ((2, 1, -2), (0, 1, -1), (2, 1, 1), 1),
            ((0, 3, 1), (1, 2, 0), (2, -1, 1), 0),
            ((-2, 1, 2), (1, 1, -2), (1, 1, 1), 0),
            ((1, 1, 4), (2, -1, 1), (1, 2, 0), 1),
            ((2, -2, 0), (1, 1, 1), (1, -1, 0), 0),
            ((-1, 0, 3), (1, -2, 1), (1, 1, 1), 1),
            ((3, 2, 1), (0, 2, -1), (1, 1, 2), 0),
            ((0, -1, 2), (2, 0, 1), (-1, 1, 2), 1),
            ((1, 3, -1), (1, -1, 2), (1, 1, 0), 0),
            ((-2, 2, 0), (1, 2, -1), (2, -1, 0), 1),
        ]
        I, u1, u2, skew_shift = _pick_unique(presets, occ, salt)
        assert _vec_dot(u1, u2) == 0  # perpendicular!
        n_cross = _simplify_vec(_vec_cross(u1, u2))
        P1 = (I[0] + u1[0], I[1] + u1[1], I[2] + u1[2])
        P2 = (
            I[0] - u2[0] + skew_shift * n_cross[0],
            I[1] - u2[1] + skew_shift * n_cross[1],
            I[2] - u2[2] + skew_shift * n_cross[2],
        )
        is_intersect = (skew_shift == 0)
        d_plane_p1 = -(n_cross[0] * P1[0] + n_cross[1] * P1[1] + n_cross[2] * P1[2])
        plane_p1 = fmt_plane(n_cross[0], n_cross[1], n_cross[2], d_plane_p1)
        line1_tex = fmt_line_param(P1, u1, param="t")
        line2_tex = fmt_line_param(P2, u2, param="s")
        content = (
            "Trong không gian $Oxyz$, cho hai đường thẳng $d_1$ và $d_2$ lần lượt có phương trình tham số:\n"
            f"$$d_1: {line1_tex}, \\qquad d_2: {line2_tex}$$"
        )
        pool = [
            make_statement(
                f"Hai đường thẳng $d_1$ và $d_2$ có các vectơ chỉ phương lần lượt là $\\vec{{u}}_1 = {fmt_coord(*u1)}$ và $\\vec{{u}}_2 = {fmt_coord(*u2)}$.",
                True,
                f"Đọc hệ số của tham số $t$ và $s$, ta có $\\vec{{u}}_1 = {fmt_coord(*u1)}$, $\\vec{{u}}_2 = {fmt_coord(*u2)}$.",
            ),
            make_statement(
                "Hai đường thẳng $d_1$ và $d_2$ vuông góc với nhau (góc giữa chúng bằng $90^\\circ$).",
                True,
                f"Ta có $\\vec{{u}}_1\\cdot\\vec{{u}}_2 = {u1[0]}\\cdot({u2[0]}) + {u1[1]}\\cdot({u2[1]}) + {u1[2]}\\cdot({u2[2]}) = 0$, nên $d_1 \\perp d_2$.",
            ),
            make_statement(
                f"Hai đường thẳng $d_1$ và $d_2$ {'cắt nhau tại điểm $I' + fmt_coord(*I) + '$' if is_intersect else 'chéo nhau'}.",
                True,
                (
                    f"Với $t = -1$ và $s = 1$, hai đường thẳng cùng đi qua giao điểm $I{fmt_coord(*I)}$."
                    if is_intersect
                    else f"Tích hỗn tạp $[\\vec{{u}}_1, \\vec{{u}}_2]\\cdot\\overrightarrow{{P_1 P_2}} \\neq 0$ nên $d_1$ và $d_2$ chéo nhau."
                ),
            ),
            make_statement(
                "Hai đường thẳng $d_1$ và $d_2$ song song với nhau.",
                False,
                f"Vì $\\vec{{u}}_1$ và $\\vec{{u}}_2$ không cùng phương (thậm chí vuông góc) nên $d_1$ và $d_2$ không song song.",
            ),
            make_statement(
                f"Hai đường thẳng $d_1$ và $d_2$ {'chéo nhau' if is_intersect else 'cắt nhau'}.",
                False,
                f"Thực tế $d_1$ và $d_2$ {'cắt nhau tại $I' + fmt_coord(*I) + '$' if is_intersect else 'không có điểm chung và không đồng phẳng (chéo nhau)'}.",
            ),
            make_statement(
                f"Góc giữa hai đường thẳng $d_1$ và $d_2$ bằng $60^\\circ$.",
                False,
                "Vì $\\vec{u}_1\\cdot\\vec{u}_2 = 0$ nên góc giữa hai đường thẳng bằng $90^\\circ$.",
            ),
        ]
        title = "Vị trí tương đối và góc giữa hai đường thẳng trong Oxyz"

    return build_part1_item(rng, code, item_id, exam_id, 6, title, content, pool)


# ---------------------------------------------------------------------------
# Câu 7 (4 dạng): Mặt cầu chính tắc & thiết diện / Mặt cầu khai triển & tiếp diện /
#                 Cực trị |MA+MB+MC| trên (P) / Hình hộp gắn trục Oxyz (SVG)
# ---------------------------------------------------------------------------
def gen_q7_sphere_oxyz(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_07"
    item_id = f"{exam_id}-p1-q7"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 41 + 707 + variant * 59

    if variant == 0:
        # Standard sphere (S) & plane (P) intersecting in circle of exact integer radius r
        # (I, R, n_p, d_p) with |n_p| = 3
        presets = [
            ((1, -2, 3), 5, (2, -2, 1), 0),     # d=3, R=5 -> r=4
            ((2, 1, -1), 5, (2, -2, 1), 8),     # d=3, R=5 -> r=4
            ((1, 2, -2), 10, (2, 1, -2), 16),   # d=8, R=10 -> r=6
            ((-1, 2, 1), 5, (1, 2, 2), 7),      # d=4, R=5 -> r=3
            ((3, -1, 2), 10, (2, 2, -1), 16),   # d=6, R=10 -> r=8
            ((0, 3, -2), 13, (1, 2, -2), 5),    # |0+6+4+5|/3=5, R=13 -> r=12
            ((2, -2, 1), 5, (2, 1, 2), 5),      # |4-2+2+5|/3=3, R=5 -> r=4
            ((-2, 1, 3), 10, (2, -1, 2), 17),   # |-4-1+6+17|/3=6, R=10 -> r=8
            ((1, 1, -3), 5, (2, -2, -1), 9),    # |2-2+3+9|/3=4, R=5 -> r=3
            ((3, 0, -1), 13, (2, 1, -2), 7),    # |6+0+2+7|/3=5, R=13 -> r=12
            ((-1, -2, 2), 5, (1, -2, 2), 2),    # |-1+4+4+2|/3=3, R=5 -> r=4
            ((2, 3, -1), 10, (2, 2, 1), 9),     # |4+6-1+9|/3=6, R=10 -> r=8
            ((0, -1, 4), 5, (2, -1, 2), 3),     # |0+1+8+3|/3=4, R=5 -> r=3
            ((1, -3, 2), 13, (2, -2, 1), 5),    # |2+6+2+5|/3=5, R=13 -> r=12
            ((-2, 2, -1), 5, (1, 2, -2), 5),    # |-2+4+2+5|/3=3, R=5 -> r=4
            ((4, -1, 1), 10, (2, 1, 2), 15),    # |8-1+2+15|/3=8, R=10 -> r=6
        ]
        I, R, n_p, d_p = _pick_unique(presets, occ, salt)
        norm_n = int(round(math.sqrt(n_p[0] ** 2 + n_p[1] ** 2 + n_p[2] ** 2)))
        num_dist = abs(n_p[0] * I[0] + n_p[1] * I[1] + n_p[2] * I[2] + d_p)
        assert num_dist % norm_n == 0
        dist_ip = num_dist // norm_n
        r_circle = int(round(math.sqrt(R * R - dist_ip * dist_ip)))
        assert r_circle * r_circle + dist_ip * dist_ip == R * R

        step = (R, 0, 0) if occ % 2 == 0 else (0, R, 0)
        A = (I[0] - step[0], I[1] - step[1], I[2] - step[2])
        B = (I[0] + step[0], I[1] + step[1], I[2] + step[2])
        oi_sq = I[0] ** 2 + I[1] ** 2 + I[2] ** 2
        o_inside = oi_sq < R * R

        sphere_std = fmt_sphere(I, R * R)
        plane_tex = fmt_plane(n_p[0], n_p[1], n_p[2], d_p)
        content = (
            f"Trong không gian $Oxyz$, cho mặt cầu $(S): {sphere_std}$ "
            f"và mặt phẳng $(P): {plane_tex}$."
        )
        pool = [
            make_statement(
                f"Mặt cầu $(S)$ có tâm $I{fmt_coord(*I)}$ và bán kính $R = {R}$.",
                True,
                f"Từ phương trình chính tắc $(S)$ suy ra tâm $I{fmt_coord(*I)}$ và $R = \\sqrt{{{R * R}}} = {R}$.",
            ),
            make_statement(
                f"Khoảng cách từ tâm $I$ đến mặt phẳng $(P)$ bằng $d(I, (P)) = {dist_ip}$.",
                True,
                f"$d(I, (P)) = \\frac{{{num_dist}}}{{{norm_n}}} = {dist_ip}$.",
            ),
            make_statement(
                f"Mặt phẳng $(P)$ cắt mặt cầu $(S)$ theo giao tuyến là đường tròn có bán kính $r = {r_circle + 1}$.",
                False,
                f"Vì $d = {dist_ip} < R = {R}$ nên bán kính đường tròn giao tuyến là $r = \\sqrt{{{R}^2 - {dist_ip}^2}} = {r_circle}$.",
            ),
            make_statement(
                f"Mặt cầu $(S)$ nhận đoạn thẳng $AB$ làm đường kính với $A{fmt_coord(*A)}$ và $B{fmt_coord(*B)}$.",
                True,
                f"Trung điểm của $AB$ là $I{fmt_coord(*I)}$ và $\\frac{{AB}}{{2}} = {R}$, khớp hoàn toàn với $(S)$.",
            ),
            make_statement(
                f"Gốc tọa độ $O(0; 0; 0)$ nằm {'ngoài' if o_inside else 'trong'} mặt cầu $(S)$.",
                False,
                f"Ta có $OI^2 = {oi_sq}$ {'<' if o_inside else '>'} $R^2 = {R * R}$, nên $O$ nằm {'trong' if o_inside else 'ngoài'} mặt cầu $(S)$.",
            ),
            make_statement(
                "Mặt phẳng $(P)$ tiếp xúc với mặt cầu $(S)$.",
                False,
                f"Do $d(I, (P)) = {dist_ip} < R = {R}$ nên $(P)$ cắt $(S)$ theo một đường tròn chứ không tiếp xúc.",
            ),
        ]
        title = "Mặt cầu trong không gian Oxyz và thiết diện cắt bởi mặt phẳng"

    elif variant == 1:
        # Expanded sphere x^2 + y^2 + z^2 - 2ax - 2by - 2cz + d = 0 + tangent plane at point M
        presets = [
            ((1, -2, 1), (1, 2, 2)), ((2, 1, -1), (2, -2, 1)),
            ((-1, 3, 2), (2, 1, -2)), ((0, -2, 3), (0, 3, 4)),
            ((3, 1, -2), (3, 0, 4)), ((-2, -1, 2), (2, 2, -1)),
            ((1, 2, -3), (2, 3, 6)), ((2, -3, 0), (1, 2, 2)),
            ((-1, 1, 4), (0, 4, 3)), ((3, -2, 1), (2, -1, 2)),
            ((0, 2, -2), (3, 4, 0)), ((2, 0, 3), (1, -2, 2)),
            ((-3, 1, 1), (2, 2, 1)), ((1, -1, -2), (4, 0, 3)),
            ((2, 2, -1), (1, 4, 8)), ((-2, 3, 0), (2, -2, 1)),
        ]
        I, v_im = _pick_unique(presets, occ, salt)
        R = int(round(math.sqrt(v_im[0] ** 2 + v_im[1] ** 2 + v_im[2] ** 2)))
        M = (I[0] + v_im[0], I[1] + v_im[1], I[2] + v_im[2])
        N = (I[0] - v_im[0], I[1] - v_im[1], I[2] - v_im[2])
        d_s = I[0] ** 2 + I[1] ** 2 + I[2] ** 2 - R * R
        expanded_lhs = fmt_linear_combo(
            [(1, "x^2"), (1, "y^2"), (1, "z^2"), (-2 * I[0], "x"), (-2 * I[1], "y"), (-2 * I[2], "z")],
            const=d_s,
        )
        # Tangent plane at M: v_im . (X - M) = 0
        d_tan = -(v_im[0] * M[0] + v_im[1] * M[1] + v_im[2] * M[2])
        tan_tex = fmt_plane(v_im[0], v_im[1], v_im[2], d_tan)
        wrong_tan = fmt_plane(v_im[0], v_im[1], v_im[2], d_tan + 6)

        content = (
            f"Trong không gian $Oxyz$, cho mặt cầu $(S)$ có phương trình khai triển:\n"
            f"$$ {expanded_lhs} = 0 $$\n"
            f"và điểm $M{fmt_coord(*M)}$."
        )
        pool = [
            make_statement(
                f"Mặt cầu $(S)$ có tâm $I{fmt_coord(*I)}$ và bán kính $R = {R}$.",
                True,
                f"Tâm $I{fmt_coord(*I)}$ và $R = \\sqrt{{{I[0]}^2 + ({I[1]})^2 + ({I[2]})^2 - ({d_s})}} = {R}$.",
            ),
            make_statement(
                f"Điểm $M{fmt_coord(*M)}$ nằm trên mặt cầu $(S)$.",
                True,
                f"Ta có $IM = \\sqrt{{{v_im[0]}^2 + ({v_im[1]})^2 + ({v_im[2]})^2}} = {R} = R$, nên $M \\in (S)$.",
            ),
            make_statement(
                f"Mặt phẳng tiếp diện của mặt cầu $(S)$ tại điểm $M$ có phương trình ${tan_tex}$.",
                True,
                f"Tiếp diện tại $M$ nhận $\\overrightarrow{{IM}} = {fmt_coord(*v_im)}$ làm VTPT và đi qua $M$, suy ra ${tan_tex}$.",
            ),
            make_statement(
                f"Tâm của mặt cầu $(S)$ có tọa độ là ${fmt_coord(-I[0], -I[1], -I[2])}$.",
                False,
                f"Tọa độ tâm lấy dấu ngược với hệ số chia $2$ nên tâm đúng là $I{fmt_coord(*I)}$.",
            ),
            make_statement(
                f"Điểm đối xứng với $M$ qua tâm $I$ của mặt cầu $(S)$ là $N{fmt_coord(N[0] + 1, N[1], N[2])}$.",
                False,
                f"Điểm đối xứng qua tâm $I$ là $N = 2I - M = {fmt_coord(*N)}$.",
            ),
            make_statement(
                f"Mặt phẳng tiếp diện của $(S)$ tại $M$ có phương trình ${wrong_tan}$.",
                False,
                f"Thay $M{fmt_coord(*M)}$ không thỏa mãn; phương trình tiếp diện đúng là ${tan_tex}$.",
            ),
        ]
        title = "Mặt cầu dạng khai triển và mặt phẳng tiếp diện trong Oxyz"

    elif variant == 2:
        # Vector magnitude extremum: minimize |MA + MB + MC| with M on plane (P)
        presets = [
            ((1, 0, -1), (2, -2, 1), 1), ((0, 2, 1), (1, 2, 2), 2),
            ((-1, 1, 2), (2, 1, -2), 1), ((2, -1, 0), (1, -2, 2), 2),
            ((1, 1, 1), (2, 2, -1), 1), ((3, 0, -2), (2, -2, 1), 2),
            ((0, -2, 3), (1, 2, -2), 1), ((-2, 1, 1), (2, 1, 2), 2),
            ((2, 2, -1), (1, 2, 2), 1), ((1, -3, 2), (2, -1, 2), 2),
            ((-1, 0, 4), (2, 2, 1), 1), ((0, 1, -2), (1, -2, -2), 2),
            ((3, -1, 1), (2, -2, 1), 1), ((1, 2, 0), (2, 1, -2), 2),
            ((-2, 2, 1), (1, 2, 2), 1), ((2, 0, 2), (2, 2, -1), 2),
        ]
        H, n_v, k = _pick_unique(presets, occ, salt)
        G = (H[0] + k * n_v[0], H[1] + k * n_v[1], H[2] + k * n_v[2])
        # Build A, B, C whose centroid is G: A = G + (1, -1, 0), B = G + (0, 2, -1), C = G + (-1, -1, 1)
        A = (G[0] + 1, G[1] - 1, G[2])
        B = (G[0], G[1] + 2, G[2] - 1)
        C = (G[0] - 1, G[1] - 1, G[2] + 1)
        d_p = -(n_v[0] * H[0] + n_v[1] * H[1] + n_v[2] * H[2])
        plane_tex = fmt_plane(n_v[0], n_v[1], n_v[2], d_p)
        d_gp = 3 * k  # since |n_v| = 3
        min_val = 3 * d_gp  # |MA+MB+MC| = 3*MG >= 3*d(G,(P))

        content = (
            f"Trong không gian $Oxyz$, cho ba điểm $A{fmt_coord(*A)}$, $B{fmt_coord(*B)}$, $C{fmt_coord(*C)}$ "
            f"và mặt phẳng $(P): {plane_tex}$. Xét điểm $M$ di động trên mặt phẳng $(P)$ "
            f"và biểu thức $T = \\left|\\overrightarrow{{MA}} + \\overrightarrow{{MB}} + \\overrightarrow{{MC}}\\right|$."
        )
        pool = [
            make_statement(
                f"Trọng tâm tam giác $ABC$ là điểm $G{fmt_coord(*G)}$.",
                True,
                f"Ta có $G = \\frac{{A + B + C}}{{3}} = {fmt_coord(*G)}$.",
            ),
            make_statement(
                "Với mọi điểm $M$, ta luôn có đẳng thức $T = 3MG$.",
                True,
                "Vì $G$ là trọng tâm $\\triangle ABC$ nên $\\overrightarrow{MA} + \\overrightarrow{MB} + \\overrightarrow{MC} = 3\\overrightarrow{MG}$, suy ra $T = 3MG$.",
            ),
            make_statement(
                f"Giá trị nhỏ nhất của biểu thức $T$ là $T_{{\\min}} = {min_val}$.",
                True,
                f"Khoảng cách $d(G,(P)) = {d_gp}$, nên $T = 3MG \\ge 3d(G,(P)) = 3\\cdot {d_gp} = {min_val}$.",
            ),
            make_statement(
                f"Biểu thức $T$ đạt giá trị nhỏ nhất khi $M$ trùng với điểm $H_1{fmt_coord(H[0] + 1, H[1], H[2])}$.",
                False,
                f"$T$ nhỏ nhất khi $M$ là hình chiếu vuông góc của $G$ lên $(P)$, tức là $M \\equiv H{fmt_coord(*H)}$.",
            ),
            make_statement(
                f"Giá trị nhỏ nhất của biểu thức $T$ là ${d_gp}$.",
                False,
                f"Quên nhân hệ số $3$ trong $T = 3MG$; giá trị nhỏ nhất đúng là $3\\cdot {d_gp} = {min_val}$.",
            ),
            make_statement(
                f"Khoảng cách từ trọng tâm $G$ đến mặt phẳng $(P)$ bằng ${d_gp + 2}$.",
                False,
                f"Thay $G{fmt_coord(*G)}$ vào công thức khoảng cách thu được $d(G, (P)) = {d_gp}$.",
            ),
        ]
        title = "Cực trị độ dài tổng vectơ trên mặt phẳng trong Oxyz"

    else:
        # Rectangular box mounted on Oxyz (SVG)
        presets = [
            (2, 2, 4), (3, 4, 5), (3, 4, 12), (2, 3, 6),
            (1, 4, 8), (4, 4, 7), (6, 8, 10), (2, 6, 9),
            (3, 6, 6), (4, 4, 2), (6, 3, 2), (2, 4, 4),
            (4, 3, 12), (8, 6, 10), (6, 2, 3), (3, 2, 6),
        ]
        a, b, c = _pick_unique(presets, occ, salt)
        diag_sq = a * a + b * b + c * c
        diag_tex = fmt_sqrt_exact(diag_sq)
        vol = a * b * c
        inv_d2 = Fraction(1, a * a) + Fraction(1, b * b) + Fraction(1, c * c)
        d_sq = Fraction(1, 1) / inv_d2
        d_tex = fmt_sqrt_exact(d_sq.numerator * d_sq.denominator, 1, d_sq.denominator)
        # Plane (ACO'): x/a + y/b + z/c = 1 -> bc*x + ac*y + ab*z - abc = 0
        plane_aco = fmt_plane(b * c, a * c, a * b, -a * b * c)

        svg_name = f"box-oxyz-{code}.svg"
        svg_plotter.plot_box_oxyz(
            lx=str(a), ly=str(b), lz=str(c),
            title="Hình hộp chữ nhật OABC.O'A'B'C' gắn hệ trục Oxyz",
            out_path=str(assets_dir / svg_name),
        )
        content = (
            f"Cho hình hộp chữ nhật $OABC.O'A'B'C'$ có $OA = {a}$, $OC = {b}$, $OO' = {c}$ "
            f"được gắn vào hệ trục tọa độ $Oxyz$ (với $A \\in Ox$, $C \\in Oy$, $O' \\in Oz$) như hình vẽ."
        )
        pool = [
            make_statement(
                f"Tọa độ đỉnh $B'$ là $B'{fmt_coord(a, b, c)}$ và độ dài đường chéo $OB' = {diag_tex}$.",
                True,
                f"Từ vị trí các cạnh trên ba trục tọa độ suy ra $B'{fmt_coord(a, b, c)}$ và $OB' = \\sqrt{{{a}^2+{b}^2+{c}^2}} = {diag_tex}$.",
            ),
            make_statement(
                f"Phương trình mặt phẳng $(ACO')$ là ${plane_aco}$.",
                True,
                f"Áp dụng phương trình đoạn chắn $\\frac{{x}}{{{a}}} + \\frac{{y}}{{{b}}} + \\frac{{z}}{{{c}}} = 1$, quy đồng rút gọn được ${plane_aco}$.",
            ),
            make_statement(
                f"Khoảng cách từ gốc $O$ đến mặt phẳng $(ACO')$ bằng ${d_tex}$.",
                True,
                f"Từ $\\frac{{1}}{{d^2}} = \\frac{{1}}{{{a}^2}} + \\frac{{1}}{{{b}^2}} + \\frac{{1}}{{{c}^2}} = {fmt_frac(inv_d2)}$ suy ra $d = {d_tex}$.",
            ),
            make_statement(
                f"Thể tích khối tứ diện $O.ACO'$ bằng ${fmt_frac(Fraction(vol, 3))}$.",
                False,
                f"$V_{{O.ACO'}} = \\frac{{1}}{{6}} OA\\cdot OC\\cdot OO' = \\frac{{{vol}}}{{6}} = {fmt_frac(Fraction(vol, 6))}$.",
            ),
            make_statement(
                f"Tích vô hướng $\\overrightarrow{{OA'}}\\cdot\\overrightarrow{{OC'}}$ bằng $0$.",
                False,
                f"Ta có $\\overrightarrow{{OA'}} = ({a}; 0; {c})$, $\\overrightarrow{{OC'}} = (0; {b}; {c})$ nên $\\overrightarrow{{OA'}}\\cdot\\overrightarrow{{OC'}} = {c * c} \\neq 0$.",
            ),
            make_statement(
                f"Thể tích khối hộp chữ nhật $OABC.O'A'B'C'$ bằng ${vol * 2}$.",
                False,
                f"$V = OA\\cdot OC\\cdot OO' = {a}\\cdot {b}\\cdot {c} = {vol}$.",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 7,
            "Hình hộp chữ nhật gắn hệ trục Oxyz: tọa độ, mặt phẳng và khoảng cách",
            content, pool,
            image=_asset_url(svg_name),
            image_caption=f"Hình hộp chữ nhật $OABC.O'A'B'C'$ kích thước ${a} \\times {b} \\times {c}$ gắn hệ trục $Oxyz$.",
        )

    return build_part1_item(rng, code, item_id, exam_id, 7, title, content, pool)


# ---------------------------------------------------------------------------
# Câu 8 (4 dạng): Bảng 2×2 đa dạng ngữ cảnh / Rút không hoàn lại /
#                 Rút có hoàn lại (độc lập) / Rút liên tiếp ngược P(A|B)
# ---------------------------------------------------------------------------
def gen_q8_conditional_prob(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_08"
    item_id = f"{exam_id}-p1-q8"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 43 + 808 + variant * 61

    if variant == 0:
        # 2x2 contingency tables with 16 diverse real-world contexts
        scenarios = [
            ("CLB STEM", "Tham gia CLB STEM", "Không tham gia", "học sinh khối 12", (18, 12, 14, 16)),
            ("đeo kính cận", "Đeo kính cận", "Không đeo kính", "học sinh lớp 12", (24, 16, 15, 25)),
            ("chơi thể thao thường xuyên", "Chơi thể thao", "Ít vận động", "sinh viên năm nhất", (20, 10, 12, 18)),
            ("sử dụng công cụ AI hỗ trợ học tập", "Có sử dụng AI", "Chưa sử dụng", "học sinh THPT", (28, 12, 22, 18)),
            ("đi học bằng xe buýt", "Đi xe buýt", "Phương tiện khác", "học sinh một trường", (15, 25, 20, 20)),
            ("luyện thi chứng chỉ IELTS", "Có luyện IELTS", "Không luyện", "học sinh khối 11–12", (16, 24, 24, 16)),
            ("đọc sách giấy hằng tuần", "Đọc sách hằng tuần", "Không thường xuyên", "bạn trẻ tham gia khảo sát", (18, 22, 30, 30)),
            ("tham gia đội tình nguyện", "Tham gia tình nguyện", "Không tham gia", "đoàn viên thanh niên", (21, 9, 14, 16)),
            ("mua sắm trực tuyến hàng tháng", "Mua trực tuyến", "Mua trực tiếp", "khách hàng khảo sát", (30, 20, 36, 14)),
            ("thanh toán không tiền mặt", "Dùng ví điện tử/QR", "Dùng tiền mặt", "người tiêu dùng", (32, 8, 28, 12)),
            ("uống cà phê buổi sáng", "Uống cà phê", "Không uống", "nhân viên văn phòng", (25, 15, 15, 25)),
            ("ăn sáng tại nhà", "Ăn sáng tại nhà", "Ăn ngoài", "học sinh lớp 12", (22, 18, 26, 14)),
            ("tham gia CLB Robotics", "Tham gia Robotics", "Không tham gia", "học sinh trường chuyên", (27, 13, 13, 27)),
            ("ngủ đủ 7 giờ mỗi đêm", "Ngủ đủ 7 giờ", "Ngủ dưới 7 giờ", "học sinh ôn thi", (14, 26, 16, 24)),
            ("đạt danh hiệu học sinh giỏi", "Đạt HSG", "Chưa đạt HSG", "học sinh khối 12", (18, 22, 27, 33)),
            ("sử dụng thư viện trường", "Thường đến thư viện", "Ít đến thư viện", "học sinh một trường THPT", (12, 18, 20, 10)),
        ]
        topic, col1, col2, pop_noun, (a, b, c, d) = _pick_unique(scenarios, occ, salt)
        tot = a + b + c + d
        n_nam = a + b
        n_nu = c + d
        n_yes = a + c
        p_a = Fraction(n_nam, tot)
        p_b = Fraction(n_yes, tot)
        p_b_a = Fraction(a, n_nam)
        p_a_b = Fraction(a, n_yes)
        p_b_abar = Fraction(c, n_nu)
        is_indep = (p_b_a == p_b)

        tbl = make_table(
            f"Bảng khảo sát về việc {topic}",
            ["Giới tính", col1, col2, "Tổng"],
            [
                ["Nam", str(a), str(b), str(n_nam)],
                ["Nữ", str(c), str(d), str(n_nu)],
                ["Tổng", str(n_yes), str(b + d), str(tot)],
            ],
        )
        content = (
            f"Khảo sát {tot} {pop_noun} về việc {topic}, ta thu được bảng số liệu bên dưới. "
            f"Chọn ngẫu nhiên $1$ người trong danh sách. Gọi $A$ là biến cố \"Người được chọn là nam\" "
            f"và $B$ là biến cố \"Người được chọn thuộc nhóm {col1.lower()}\"."
        )
        pool = [
            make_statement(
                f"Xác suất của biến cố đối $\\overline{{A}}$ là $P(\\overline{{A}}) = {fmt_frac(1 - p_a)}$.",
                True,
                f"Số người là nữ là ${n_nu}$ trên tổng ${tot}$, nên $P(\\overline{{A}}) = \\frac{{{n_nu}}}{{{tot}}} = {fmt_frac(1 - p_a)}$.",
            ),
            make_statement(
                f"Xác suất có điều kiện $P(B \\mid A) = {fmt_frac(p_b_a)}$.",
                True,
                f"Trong ${n_nam}$ người nam có ${a}$ người thuộc nhóm {col1.lower()}, nên $P(B \\mid A) = \\frac{{{a}}}{{{n_nam}}} = {fmt_frac(p_b_a)}$.",
            ),
            make_statement(
                f"Xác suất có điều kiện $P(A \\mid B) = {fmt_frac(Fraction(a, tot))}$.",
                False,
                f"$P(A \\mid B) = \\frac{{n(A \\cap B)}}{{n(B)}} = \\frac{{{a}}}{{{n_yes}}} = {fmt_frac(p_a_b)}$ (không phải $\\frac{{{a}}}{{{tot}}}$).",
            ),
            make_statement(
                f"Xác suất $P(B \\mid \\overline{{A}}) = {fmt_frac(p_b_abar)}$.",
                True,
                f"Trong ${n_nu}$ người nữ có ${c}$ người thuộc nhóm {col1.lower()}, nên $P(B \\mid \\overline{{A}}) = \\frac{{{c}}}{{{n_nu}}} = {fmt_frac(p_b_abar)}$.",
            ),
            make_statement(
                f"Hai biến cố $A$ và $B$ {'không độc lập' if is_indep else 'độc lập'} với nhau.",
                False,
                f"Ta có $P(B \\mid A) = {fmt_frac(p_b_a)}$ và $P(B) = {fmt_frac(p_b)}$; "
                f"{'bằng nhau nên $A, B$ độc lập' if is_indep else 'khác nhau nên $A, B$ không độc lập'}.",
            ),
            make_statement(
                f"Xác suất $P(A \\cap B) = {fmt_frac(p_b_a)}$.",
                False,
                f"Xác suất giao là $P(A \\cap B) = \\frac{{{a}}}{{{tot}}} = {fmt_frac(Fraction(a, tot))}$ (khác với $P(B \\mid A) = {fmt_frac(p_b_a)}$).",
            ),
        ]
        return build_part1_item(
            rng, code, item_id, exam_id, 8,
            "Xác suất có điều kiện từ bảng thống kê 2×2",
            content, pool,
            tables=[tbl],
        )

    elif variant == 1:
        # Drawing 2 balls/cards WITHOUT replacement
        params = [
            (6, 4, "quả cầu", "xanh", "đỏ"), (7, 5, "quả cầu", "xanh", "đỏ"),
            (5, 3, "viên bi", "trắng", "đen"), (8, 4, "thẻ nhựa", "vàng", "tím"),
            (9, 6, "quả bóng", "cam", "xanh"), (4, 6, "viên bi", "đỏ", "trắng"),
            (7, 3, "tấm thẻ", "chẵn", "lẻ"), (5, 7, "quả cầu", "vàng", "xanh"),
            (8, 2, "viên bi", "xanh", "vàng"), (6, 9, "chiếc bút", "xanh", "đỏ"),
            (10, 5, "viên kẹo", "cam", "chanh"), (9, 3, "quả cầu", "trắng", "xanh"),
            (4, 5, "tấm thẻ", "đỏ", "xanh"), (11, 4, "viên bi", "vàng", "đen"),
            (6, 6, "quả cầu", "đỏ", "vàng"), (7, 8, "viên bi", "trắng", "đỏ"),
        ]
        n1, n2, noun, c1, c2 = _pick_unique(params, occ, salt)
        tot = n1 + n2
        p_a = Fraction(n1, tot)
        p_b_a = Fraction(n1 - 1, tot - 1)
        p_b_abar = Fraction(n1, tot - 1)
        p_ab = p_a * p_b_a
        p_b = p_a  # exact by symmetry
        content = (
            f"Một hộp đựng ${n1}$ {noun} {c1} và ${n2}$ {noun} {c2} có kích thước và khối lượng giống nhau. "
            f"Lấy ngẫu nhiên lần lượt hai {noun} không hoàn lại. Gọi $A$ là biến cố \"{noun.capitalize()} thứ nhất là loại {c1}\" "
            f"và $B$ là biến cố \"{noun.capitalize()} thứ hai là loại {c1}\"."
        )
        pool = [
            make_statement(
                f"Xác suất $P(A) = {fmt_frac(p_a)}$ và $P(\\overline{{A}}) = {fmt_frac(1 - p_a)}$.",
                True,
                f"Trong ${tot}$ {noun} có ${n1}$ loại {c1} và ${n2}$ loại {c2} nên $P(A) = {fmt_frac(p_a)}$, $P(\\overline{{A}}) = {fmt_frac(1 - p_a)}$.",
            ),
            make_statement(
                f"Xác suất có điều kiện $P(B \\mid A) = {fmt_frac(p_b_a)}$.",
                True,
                f"Khi $A$ đã xảy ra, còn ${tot - 1}$ {noun} gồm ${n1 - 1}$ loại {c1}, nên $P(B \\mid A) = {fmt_frac(p_b_a)}$.",
            ),
            make_statement(
                f"Xác suất để cả hai lần lấy đều được loại {c1} là $P(A \\cap B) = {fmt_frac(p_a * p_a)}$.",
                False,
                f"Vì lấy không hoàn lại nên $P(A \\cap B) = P(A)\\cdot P(B \\mid A) = {fmt_frac(p_a)}\\cdot {fmt_frac(p_b_a)} = {fmt_frac(p_ab)}$.",
            ),
            make_statement(
                f"Xác suất để lần thứ hai lấy được loại {c1} là $P(B) = {fmt_frac(p_b)}$.",
                True,
                f"Theo công thức xác suất toàn phần: $P(B) = P(A)P(B\\mid A) + P(\\overline{{A}})P(B\\mid \\overline{{A}}) = {fmt_frac(p_b)}$.",
            ),
            make_statement(
                "Hai biến cố $A$ và $B$ là hai biến cố độc lập.",
                False,
                f"Vì $P(B \\mid A) = {fmt_frac(p_b_a)} \\neq {fmt_frac(p_b)} = P(B)$ nên $A$ và $B$ không độc lập.",
            ),
            make_statement(
                f"Xác suất có điều kiện $P(B \\mid \\overline{{A}}) = {fmt_frac(p_b_a)}$.",
                False,
                f"Nếu lần đầu lấy loại {c2} thì còn ${n1}$ loại {c1} trong ${tot - 1}$ {noun}, nên $P(B \\mid \\overline{{A}}) = {fmt_frac(p_b_abar)}$.",
            ),
        ]
        title = "Xác suất có điều kiện trong phép thử rút không hoàn lại"

    elif variant == 2:
        # Drawing 2 balls/cards WITH replacement (INDEPENDENT events)
        params = [
            (3, 2, "viên bi", "xanh", "đỏ"), (4, 6, "quả cầu", "trắng", "đen"),
            (3, 7, "tấm thẻ", "vàng", "xanh"), (2, 3, "quả bóng", "đỏ", "trắng"),
            (5, 3, "viên bi", "cam", "tím"), (6, 4, "quả cầu", "xanh", "vàng"),
            (3, 5, "tấm thẻ", "chẵn", "lẻ"), (7, 3, "viên bi", "trắng", "xanh"),
            (4, 1, "quả cầu", "đỏ", "xanh"), (5, 5, "tấm thẻ", "xanh", "vàng"),
            (2, 6, "viên bi", "đỏ", "đen"), (9, 1, "quả cầu", "trắng", "vàng"),
            (6, 2, "tấm thẻ", "đỏ", "trắng"), (4, 4, "viên bi", "xanh", "đen"),
            (3, 9, "quả cầu", "vàng", "đỏ"), (8, 2, "viên bi", "trắng", "đen"),
        ]
        n1, n2, noun, c1, c2 = _pick_unique(params, occ, salt)
        tot = n1 + n2
        p_a = Fraction(n1, tot)
        p_ab = p_a * p_a
        p_ab_wrong = p_a * Fraction(n1 - 1, tot - 1)
        p_union = 2 * p_a - p_ab
        p_neither = (1 - p_a) ** 2
        content = (
            f"Một hộp đựng ${n1}$ {noun} màu {c1} và ${n2}$ {noun} màu {c2}. Lấy ngẫu nhiên $1$ {noun}, "
            f"ghi nhận màu rồi **bỏ lại vào hộp** (có hoàn lại), sau đó tiếp tục lấy ngẫu nhiên $1$ {noun} nữa. "
            f"Gọi $A$ là biến cố \"Lần thứ nhất lấy được màu {c1}\" và $B$ là biến cố \"Lần thứ hai lấy được màu {c1}\"."
        )
        pool = [
            make_statement(
                f"Hai biến cố $A$ và $B$ độc lập với nhau, tức $P(B \\mid A) = P(B) = {fmt_frac(p_a)}$.",
                True,
                f"Do lấy có hoàn lại nên trạng thái hộp ở lần hai y như lần đầu: $P(B\\mid A) = P(B) = {fmt_frac(p_a)}$.",
            ),
            make_statement(
                f"Xác suất để cả hai lần đều lấy được màu {c1} là $P(A \\cap B) = {fmt_frac(p_ab)}$.",
                True,
                f"Vì $A$ và $B$ độc lập nên $P(A \\cap B) = P(A)\\cdot P(B) = \\left({fmt_frac(p_a)}\\right)^2 = {fmt_frac(p_ab)}$.",
            ),
            make_statement(
                f"Xác suất để cả hai lần đều không lấy được màu {c1} là $P(\\overline{{A}} \\cap \\overline{{B}}) = {fmt_frac(p_neither)}$.",
                True,
                f"$P(\\overline{{A}} \\cap \\overline{{B}}) = \\left(1 - {fmt_frac(p_a)}\\right)^2 = {fmt_frac(p_neither)}$.",
            ),
            make_statement(
                f"Xác suất để cả hai lần đều lấy được màu {c1} là $P(A \\cap B) = {fmt_frac(p_ab_wrong)}$.",
                False,
                f"Nhầm sang công thức lấy không hoàn lại; vì có hoàn lại nên $P(A \\cap B) = {fmt_frac(p_ab)}$.",
            ),
            make_statement(
                f"Xác suất để có ít nhất một lần lấy được màu {c1} là $P(A \\cup B) = {fmt_frac(min(Fraction(1, 1), 2 * p_a) if 2 * p_a != p_union else p_union + Fraction(1, 10))}$.",
                False,
                f"$P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = 1 - P(\\overline{{A}} \\cap \\overline{{B}}) = {fmt_frac(p_union)}$.",
            ),
            make_statement(
                f"Biết lần thứ nhất lấy được màu {c1}, xác suất lần thứ hai lấy được màu {c1} giảm xuống còn ${fmt_frac(Fraction(n1 - 1, tot - 1))}$.",
                False,
                f"Do có hoàn lại nên xác suất lần hai không đổi, vẫn bằng ${fmt_frac(p_a)}$.",
            ),
        ]
        title = "Xác suất có điều kiện và tính độc lập trong phép thử có hoàn lại"

    else:
        # Sequential draw without replacement: reverse conditional P(A|B) and different-type probability
        params = [
            (7, 3, "sản phẩm", "đạt chuẩn", "lỗi"), (8, 4, "sản phẩm", "chính phẩm", "phế phẩm"),
            (6, 4, "phiếu bốc thăm", "trúng thưởng", "không trúng"), (9, 3, "linh kiện", "tốt", "hỏng"),
            (5, 5, "tấm thẻ", "ghi số chẵn", "ghi số lẻ"), (8, 2, "bóng đèn", "hoạt động tốt", "bị cháy"),
            (7, 5, "học sinh", "nam", "nữ"), (10, 5, "sản phẩm", "loại I", "loại II"),
            (6, 3, "quả táo", "chín", "xanh"), (9, 6, "cuốn sách", "Toán", "Văn"),
            (4, 6, "phiếu quà tặng", "có giải", "không giải"), (11, 4, "sản phẩm", "đạt chuẩn", "lỗi"),
            (5, 3, "bút bi", "còn mực", "hết mực"), (12, 4, "túi hàng", "đủ cân", "thiếu cân"),
            (8, 6, "viên pin", "mới", "cũ"), (7, 4, "gói hạt giống", "nảy mầm tốt", "kém chất lượng"),
        ]
        g, b, noun, lbl_g, lbl_b = _pick_unique(params, occ, salt)
        tot = g + b
        p_a = Fraction(g, tot)
        p_b_a = Fraction(g - 1, tot - 1)
        p_b_abar = Fraction(g, tot - 1)
        p_ab = p_a * p_b_a
        # P(A | B) = P(A cap B) / P(B) = (g-1)/(tot-1) since P(B) = P(A)!
        p_a_given_b = p_b_a
        p_diff = Fraction(2 * g * b, tot * (tot - 1))
        content = (
            f"Một lô hàng gồm ${g}$ {noun} {lbl_g} và ${b}$ {noun} {lbl_b}. Kiểm tra ngẫu nhiên lần lượt "
            f"$2$ {noun} không hoàn lại. Gọi $A$ là biến cố \"{noun.capitalize()} thứ nhất là loại {lbl_g}\" "
            f"và $B$ là biến cố \"{noun.capitalize()} thứ hai là loại {lbl_g}\"."
        )
        pool = [
            make_statement(
                f"Xác suất để hai {noun} lấy ra khác loại nhau là ${fmt_frac(p_diff)}$.",
                True,
                f"$P(A\\overline{{B}} \\cup \\overline{{A}}B) = \\frac{{2\\cdot {g}\\cdot {b}}}{{{tot}\\cdot {tot - 1}}} = {fmt_frac(p_diff)}$.",
            ),
            make_statement(
                f"Biết {noun} thứ hai là loại {lbl_g}, xác suất để {noun} thứ nhất cũng là loại {lbl_g} là $P(A \\mid B) = {fmt_frac(p_a_given_b)}$.",
                True,
                f"Vì $P(B) = P(A) = {fmt_frac(p_a)}$ nên $P(A \\mid B) = \\frac{{P(A \\cap B)}}{{P(B)}} = P(B \\mid A) = {fmt_frac(p_a_given_b)}$.",
            ),
            make_statement(
                f"Xác suất $P(\\overline{{A}} \\cap B) = {fmt_frac(Fraction(b * g, tot * (tot - 1)))}$.",
                True,
                f"$P(\\overline{{A}} \\cap B) = P(\\overline{{A}})P(B\\mid\\overline{{A}}) = \\frac{{{b}}}{{{tot}}}\\cdot\\frac{{{g}}}{{{tot - 1}}} = {fmt_frac(Fraction(b * g, tot * (tot - 1)))}$.",
            ),
            make_statement(
                f"Xác suất để hai {noun} lấy ra khác loại nhau là ${fmt_frac(Fraction(g * b, tot * (tot - 1)))}$.",
                False,
                f"Cần tính cả hai trường hợp ($A\\overline{{B}}$ và $\\overline{{A}}B$), nên xác suất đúng là ${fmt_frac(p_diff)}$.",
            ),
            make_statement(
                f"Xác suất $P(A \\mid B)$ lớn hơn $P(A)$.",
                False,
                f"Ta có $P(A \\mid B) = \\frac{{{g - 1}}}{{{tot - 1}}} < \\frac{{{g}}}{{{tot}}} = P(A)$.",
            ),
            make_statement(
                f"Xác suất để cả hai {noun} lấy ra đều là loại {lbl_b} bằng ${fmt_frac(Fraction(b * b, tot * tot))}$.",
                False,
                f"Do lấy không hoàn lại nên $P(\\overline{{A}} \\cap \\overline{{B}}) = \\frac{{{b}({b - 1})}}{{{tot}({tot - 1})}} = {fmt_frac(Fraction(b * (b - 1), tot * (tot - 1)))}$.",
            ),
        ]
        title = "Xác suất có điều kiện ngược và biến cố giao khi rút không hoàn lại"

    return build_part1_item(rng, code, item_id, exam_id, 8, title, content, pool)


# ---------------------------------------------------------------------------
# Câu 9 (4 dạng): Bayes nhà máy / Bayes chẩn đoán y tế /
#                 Bayes khảo sát hành vi / Ứng dụng tổng hợp (v(t) hoặc hàm hợp)
# ---------------------------------------------------------------------------
def gen_q9_bayes(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan1_e{exam_num:03d}_09"
    item_id = f"{exam_id}-p1-q9"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 47 + 909 + variant * 67

    if variant == 0:
        # Factory 2 lines quality control
        params = [
            (60, 2, 5, "linh kiện điện tử"), (70, 2, 4, "vi mạch bán dẫn"),
            (55, 2, 4, "bóng đèn LED"), (65, 2, 6, "pin lithium"),
            (75, 2, 6, "cảm biến nhiệt"), (60, 3, 5, "tụ điện"),
            (80, 1, 4, "màn hình cảm ứng"), (50, 2, 4, "bo mạch chủ"),
            (60, 1, 4, "ốc vít chính xác"), (70, 3, 5, "cáp sạc nhanh"),
            (65, 4, 2, "loa Bluetooth mini"), (55, 4, 2, "ống kính quang học"),
            (75, 4, 2, "ổ khóa thông minh"), (80, 2, 5, "cảm biến quang"),
            (70, 1, 5, "điện trở công suất"), (60, 2, 3, "quạt tản nhiệt"),
        ]
        p1_pct, d1_pct, d2_pct, prod = _pick_unique(params, occ, salt)
        p1 = Fraction(p1_pct, 100)
        p2 = 1 - p1
        d1 = Fraction(d1_pct, 100)
        d2 = Fraction(d2_pct, 100)
        p_def = p1 * d1 + p2 * d2
        p_l1_def = (p1 * d1) / p_def
        p_l2_def = 1 - p_l1_def
        p_ok = 1 - p_def
        content = (
            f"Một nhà máy sản xuất {prod} có hai dây chuyền I và II. Dây chuyền I sản xuất "
            f"${p1_pct}\\%$ tổng sản lượng với tỉ lệ phế phẩm là ${d1_pct}\\%$; "
            f"dây chuyền II sản xuất ${100 - p1_pct}\\%$ tổng sản lượng với tỉ lệ phế phẩm là ${d2_pct}\\%$. "
            f"Chọn ngẫu nhiên $1$ sản phẩm từ kho chung. Gọi $A$ là biến cố \"Sản phẩm do dây chuyền I sản xuất\" "
            f"và $B$ là biến cố \"Sản phẩm là phế phẩm\"."
        )
        pool = [
            make_statement(
                f"Xác suất có điều kiện $P(B \\mid \\overline{{A}}) = {fmt_tex(float(d2), 2)}$.",
                True,
                f"$\\overline{{A}}$ là biến cố sản phẩm thuộc dây chuyền II, nên $P(B \\mid \\overline{{A}}) = {d2_pct}\\% = {fmt_tex(float(d2), 2)}$.",
            ),
            make_statement(
                f"Xác suất để sản phẩm được chọn là phế phẩm bằng $P(B) = {fmt_tex(float(p_def), 4)}$.",
                True,
                f"$P(B) = {fmt_tex(float(p1), 2)}\\cdot {fmt_tex(float(d1), 2)} + {fmt_tex(float(p2), 2)}\\cdot {fmt_tex(float(d2), 2)} = {fmt_tex(float(p_def), 4)}$.",
            ),
            make_statement(
                f"Biết sản phẩm được chọn là phế phẩm, xác suất để nó thuộc dây chuyền I bằng ${fmt_frac(p_l1_def)}$.",
                True,
                f"Theo công thức Bayes: $P(A \\mid B) = \\frac{{{fmt_frac(p1 * d1)}}}{{{fmt_frac(p_def)}}} = {fmt_frac(p_l1_def)}$.",
            ),
            make_statement(
                "Xác suất để sản phẩm được chọn đạt chuẩn (không phải phế phẩm) nhỏ hơn $94\\%$.",
                False,
                f"$P(\\overline{{B}}) = 1 - P(B) = {fmt_tex(float(p_ok * 100), 2)}\\% > 94\\%$.",
            ),
            make_statement(
                f"Xác suất $P(B)$ bằng trung bình cộng hai tỉ lệ phế phẩm là ${fmt_tex((d1_pct + d2_pct) / 200.0, 4)}$" if p1_pct != 50 else f"Xác suất $P(A \\mid B) = {fmt_frac(p1)}$.",
                False,
                f"Phải tính theo công thức xác suất toàn phần $P(B) = {fmt_tex(float(p_def), 4)}$ và Bayes $P(A \\mid B) = {fmt_frac(p_l1_def)}$.",
            ),
            make_statement(
                f"Biết sản phẩm là phế phẩm, xác suất để nó thuộc dây chuyền II bằng ${fmt_frac(p2)}$.",
                False,
                f"Theo Bayes: $P(\\overline{{A}} \\mid B) = 1 - P(A \\mid B) = {fmt_frac(p_l2_def)}$.",
            ),
        ]
        title = "Công thức xác suất toàn phần và công thức Bayes trong kiểm định sản phẩm"

    elif variant == 1:
        # Medical diagnostic test
        params = [
            (2, 95, 5, "bệnh X"), (1, 90, 5, "bệnh Y"), (4, 90, 10, "bệnh Z"),
            (5, 92, 8, "hội chứng A"), (2, 90, 4, "bệnh B"), (3, 95, 5, "bệnh C"),
            (5, 96, 4, "bệnh D"), (1, 95, 2, "bệnh E"), (4, 95, 5, "bệnh F"),
            (2, 98, 2, "bệnh G"), (3, 90, 6, "bệnh H"), (5, 90, 5, "bệnh K"),
            (2, 92, 6, "bệnh M"), (4, 92, 8, "bệnh N"), (1, 96, 4, "bệnh P"),
            (3, 94, 6, "bệnh Q"),
        ]
        prev_p, sens_p, fp_p, dis_name = _pick_unique(params, occ, salt)
        prev = Fraction(prev_p, 100)
        sens = Fraction(sens_p, 100)
        fp_rate = Fraction(fp_p, 100)
        p_pos = prev * sens + (1 - prev) * fp_rate
        p_d_pos = (prev * sens) / p_pos
        p_d_neg = (prev * (1 - sens)) / (1 - p_pos)
        gt_half = p_d_pos > Fraction(1, 2)
        content = (
            f"Tại một khu vực, tỉ lệ người dân mắc {dis_name} là ${prev_p}\\%$. Một bộ xét nghiệm nhanh cho kết quả "
            f"dương tính với ${sens_p}\\%$ số người thực sự mắc bệnh và cho kết quả dương tính giả với ${fp_p}\\%$ số người "
            f"không mắc bệnh. Chọn ngẫu nhiên một người đi xét nghiệm; gọi $A$ là biến cố \"Người đó mắc {dis_name}\" "
            f"và $B$ là biến cố \"Kết quả xét nghiệm dương tính\"."
        )
        pool = [
            make_statement(
                f"Xác suất $P(B \\mid A) = {fmt_tex(float(sens), 2)}$ và $P(B \\mid \\overline{{A}}) = {fmt_tex(float(fp_rate), 2)}$.",
                True,
                f"Độ nhạy của xét nghiệm là $P(B\\mid A) = {fmt_tex(float(sens), 2)}$ và tỉ lệ dương tính giả là $P(B\\mid\\overline{{A}}) = {fmt_tex(float(fp_rate), 2)}$.",
            ),
            make_statement(
                f"Xác suất để người được chọn có kết quả dương tính là $P(B) = {fmt_tex(float(p_pos), 4)}$.",
                True,
                f"$P(B) = {fmt_tex(float(prev), 2)}\\cdot {fmt_tex(float(sens), 2)} + {fmt_tex(float(1 - prev), 2)}\\cdot {fmt_tex(float(fp_rate), 2)} = {fmt_tex(float(p_pos), 4)}$.",
            ),
            make_statement(
                f"Nếu kết quả xét nghiệm dương tính, xác suất người đó thực sự mắc bệnh là $P(A \\mid B) = {fmt_frac(p_d_pos)}$.",
                True,
                f"Theo Bayes: $P(A \\mid B) = \\frac{{{fmt_frac(prev * sens)}}}{{{fmt_frac(p_pos)}}} = {fmt_frac(p_d_pos)} \\approx {fmt_tex(float(p_d_pos) * 100, 1)}\\%$.",
            ),
            make_statement(
                f"Nếu kết quả xét nghiệm dương tính thì khả năng thực sự mắc bệnh {'nhỏ hơn' if gt_half else 'vượt quá'} $50\\%$.",
                False,
                f"Ta có $P(A \\mid B) = {fmt_frac(p_d_pos)} \\approx {fmt_tex(float(p_d_pos) * 100, 1)}\\%$ {'>' if gt_half else '<'} $50\\%$.",
            ),
            make_statement(
                f"Xác suất kết quả âm tính với người mắc bệnh là $P(\\overline{{B}} \\mid A) = {fmt_tex(float(fp_rate), 2)}$." if sens_p + fp_p != 100 else f"Xác suất $P(\\overline{{B}} \\mid A) = {fmt_tex(float(sens), 2)}$.",
                False,
                f"Ta có $P(\\overline{{B}} \\mid A) = 1 - P(B \\mid A) = {fmt_tex(float(1 - sens), 2)}$.",
            ),
            make_statement(
                f"Nếu kết quả xét nghiệm âm tính thì chắc chắn $100\\%$ người đó không mắc bệnh.",
                False,
                f"Vẫn có xác suất âm tính giả: $P(A \\mid \\overline{{B}}) = {fmt_frac(p_d_neg)} > 0$.",
            ),
        ]
        title = "Công thức xác suất toàn phần và Bayes trong xét nghiệm y tế"

    elif variant == 2:
        # Behavioral / real-world Bayes scenarios
        scenarios = [
            ("trời mưa", "học sinh đi học trễ", 30, 40, 10),
            ("khách xem quảng cáo video", "khách đặt mua sản phẩm", 40, 25, 5),
            ("bức thư là thư rác", "thư chứa từ khóa khuyến mãi", 25, 80, 10),
            ("thí sinh ôn tập đầy đủ", "thí sinh vượt qua kỳ thi", 70, 90, 30),
            ("tài xế chọn tuyến cao tốc", "tài xế đến nơi đúng giờ", 60, 85, 50),
            ("người dùng kích hoạt 2FA", "tài khoản an toàn suốt năm", 50, 98, 70),
            ("khách đặt phòng trước 1 tháng", "khách hủy đặt phòng", 35, 20, 10),
            ("sinh viên tham dự đủ buổi học", "sinh viên đạt điểm A", 80, 60, 20),
            ("bệnh nhân tuân thủ phác đồ", "bệnh nhân hồi phục nhanh", 75, 88, 40),
            ("khách hàng thuộc nhóm thành viên VIP", "khách quay lại mua hàng", 20, 75, 25),
            ("vận động viên khởi động kỹ", "hoàn thành cự ly đạt chuẩn", 85, 92, 40),
            ("đơn hàng giao trong nội thành", "đơn hàng giao đúng hẹn", 65, 94, 70),
            ("máy chủ cập nhật bản vá", "máy chủ vận hành ổn định", 90, 95, 50),
            ("ứng viên có kinh nghiệm thực tập", "ứng viên trúng tuyển", 45, 70, 20),
            ("học sinh tự giải đề mỗi tuần", "đạt trên 120 điểm V-SAT", 55, 80, 30),
            ("cửa hàng chạy chương trình ưu đãi", "doanh thu ngày vượt chỉ tiêu", 40, 75, 35),
        ]
        ev_a, ev_b, pa_p, pba_p, pbna_p = _pick_unique(scenarios, occ, salt)
        pa = Fraction(pa_p, 100)
        pba = Fraction(pba_p, 100)
        pbna = Fraction(pbna_p, 100)
        pb = pa * pba + (1 - pa) * pbna
        pab = (pa * pba) / pb
        p_nab = 1 - pab
        content = (
            f"Trong một khảo sát thực tế, xác suất xảy ra biến cố $A$ (\"{ev_a}\") là ${pa_p}\\%$. "
            f"Khi $A$ xảy ra, xác suất xảy ra biến cố $B$ (\"{ev_b}\") là ${pba_p}\\%$; "
            f"còn khi $A$ không xảy ra, xác suất xảy ra biến cố $B$ là ${pbna_p}\\%$."
        )
        pool = [
            make_statement(
                f"Xác suất xảy ra biến cố $B$ là $P(B) = {fmt_tex(float(pb), 4)}$.",
                True,
                f"Theo công thức xác suất toàn phần: $P(B) = {fmt_tex(float(pa), 2)}\\cdot {fmt_tex(float(pba), 2)} + {fmt_tex(float(1 - pa), 2)}\\cdot {fmt_tex(float(pbna), 2)} = {fmt_tex(float(pb), 4)}$.",
            ),
            make_statement(
                f"Biết biến cố $B$ đã xảy ra, xác suất để biến cố $A$ cũng đã xảy ra là $P(A \\mid B) = {fmt_frac(pab)}$.",
                True,
                f"Theo Bayes: $P(A \\mid B) = \\frac{{P(A)P(B\\mid A)}}{{P(B)}} = \\frac{{{fmt_frac(pa * pba)}}}{{{fmt_frac(pb)}}} = {fmt_frac(pab)}$.",
            ),
            make_statement(
                f"Xác suất $P(\\overline{{A}} \\mid B) = {fmt_frac(p_nab)}$.",
                True,
                f"Ta có $P(\\overline{{A}} \\mid B) = 1 - P(A \\mid B) = 1 - {fmt_frac(pab)} = {fmt_frac(p_nab)}$.",
            ),
            make_statement(
                f"Xác suất xảy ra đồng thời cả $A$ và $B$ là $P(A \\cap B) = {fmt_tex(float(pa * pb), 4)}$.",
                False,
                f"$A$ và $B$ không độc lập ($P(B\\mid A) \\neq P(B\\mid\\overline{{A}})$); đúng là $P(A\\cap B) = P(A)P(B\\mid A) = {fmt_tex(float(pa * pba), 4)}$.",
            ),
            make_statement(
                "Hai biến cố $A$ và $B$ độc lập với nhau.",
                False,
                f"Vì $P(B \\mid A) = {pba_p}\\% \\neq {pbna_p}\\% = P(B \\mid \\overline{{A}})$ nên $A$ và $B$ phụ thuộc nhau.",
            ),
            make_statement(
                f"Xác suất $P(A \\mid B)$ bằng đúng $P(B \\mid A) = {fmt_tex(float(pba), 2)}$.",
                False,
                f"Nhầm $P(A\\mid B)$ với $P(B\\mid A)$; giá trị đúng theo Bayes là $P(A\\mid B) = {fmt_frac(pab)}$.",
            ),
        ]
        title = "Công thức xác suất toàn phần và Bayes trong khảo sát hành vi"

    else:
        # Applied synthesis: alternate between piecewise velocity-distance and composite function g(x)=f(x^2-2ax+c)
        if occ % 2 == 0:
            # Piecewise velocity-distance: accel [0, t1] with a1, const [t1, t2], brake [t2, t3] to 0
            params = [
                (2, 5, 15, 20), (3, 4, 14, 20), (4, 3, 13, 19), (2, 6, 16, 22),
                (5, 4, 12, 16), (3, 6, 16, 25), (4, 5, 15, 25), (2, 8, 18, 26),
            ]
            a1, t1, t2, t3 = _pick_unique(params, occ // 2, salt)
            v_max = a1 * t1
            s1 = Fraction(v_max * t1, 2)
            s2 = Fraction(v_max * (t2 - t1), 1)
            s3 = Fraction(v_max * (t3 - t2), 2)
            s_tot = s1 + s2 + s3
            a_brake = Fraction(-v_max, t3 - t2)
            v_avg = s_tot / t3
            content = (
                f"Một đoàn tàu điện chuyển động thẳng từ trạng thái đứng yên theo $3$ giai đoạn liên tiếp trong ${t3}$ giây: "
                f"từ $t = 0$ đến $t = {t1}\\text{{ s}}$ tăng tốc đều với gia tốc $a_1 = {a1}\\text{{ m/s}}^2$; "
                f"từ $t = {t1}\\text{{ s}}$ đến $t = {t2}\\text{{ s}}$ chuyển động thẳng đều; "
                f"từ $t = {t2}\\text{{ s}}$ đến $t = {t3}\\text{{ s}}$ hãm phanh chậm dần đều cho tới khi dừng hẳn."
            )
            pool = [
                make_statement(
                    f"Vận tốc lớn nhất của đoàn tàu đạt được là $v_{{\\max}} = {v_max}\\text{{ m/s}}$.",
                    True,
                    f"Cuối giai đoạn tăng tốc: $v({t1}) = a_1 t_1 = {a1}\\cdot {t1} = {v_max}\\text{{ m/s}}$.",
                ),
                make_statement(
                    f"Gia tốc của đoàn tàu trong giai đoạn hãm phanh là $a_3 = {fmt_frac(a_brake)}\\text{{ m/s}}^2$.",
                    True,
                    f"$a_3 = \\frac{{0 - {v_max}}}{{{t3} - {t2}}} = {fmt_frac(a_brake)}\\text{{ m/s}}^2$.",
                ),
                make_statement(
                    f"Tổng quãng đường đoàn tàu đi được trong suốt ${t3}$ giây là $S = {fmt_frac(s_tot)}\\text{{ m}}$.",
                    True,
                    f"$S = S_1 + S_2 + S_3 = {fmt_frac(s1)} + {fmt_frac(s2)} + {fmt_frac(s3)} = {fmt_frac(s_tot)}\\text{{ m}}$.",
                ),
                make_statement(
                    f"Quãng đường đoàn tàu đi được trong ${t1}$ giây đầu tiên bằng ${v_max * t1}\\text{{ m}}$.",
                    False,
                    f"$S_1 = \\frac{{1}}{{2}}a_1 t_1^2 = {fmt_frac(s1)}\\text{{ m}}$ (không phải $v_{{\\max}} t_1$).",
                ),
                make_statement(
                    f"Vận tốc trung bình của đoàn tàu trên cả hành trình lớn hơn ${v_max}\\text{{ m/s}}$.",
                    False,
                    f"Vận tốc trung bình là $v_{{\\text{{tb}}}} = \\frac{{{fmt_frac(s_tot)}}}{{{t3}}} = {fmt_frac(v_avg)}\\text{{ m/s}} < {v_max}\\text{{ m/s}}$.",
                ),
                make_statement(
                    f"Tổng quãng đường đi được trong ${t3}$ giây bằng ${fmt_frac(s_tot - s3)}\\text{{ m}}$.",
                    False,
                    f"Thiếu quãng đường giai đoạn hãm phanh $S_3 = {fmt_frac(s3)}\\text{{ m}}$; tổng đúng là ${fmt_frac(s_tot)}\\text{{ m}}$.",
                ),
            ]
            title = "Ứng dụng tổng hợp đạo hàm và tích phân trong chuyển động phân đoạn"
        else:
            # Composite function g(x) = f(x^2 - 2ax + c) given f'(u) = (u - u1)(u - u2)
            params = [
                (1, 0, -2, 3), (1, 1, -2, 2), (2, 2, -1, 4), (2, 3, 0, 5),
                (1, -1, -1, 2), (2, 1, -2, 3), (3, 7, -1, 4), (1, 2, 0, 4),
            ]
            a_p, c_p, u1, u2 = _pick_unique(params, occ // 2, salt)
            u_min = c_p - a_p * a_p
            # Count how many of u1, u2 are strictly > u_min
            n_above = sum(1 for u in (u1, u2) if u > u_min)
            n_ext = 1 + 2 * n_above
            # Sign of f'(u_min): (u_min - u1)*(u_min - u2)
            # Near x = a_p: g'(x) = 2(x - a_p)*f'(u(x)).
            # If f'(u_min) > 0: g' changes - to + at x = a_p => local MIN at a_p
            # If f'(u_min) < 0: g' changes + to - at x = a_p => local MAX at a_p
            fp_umin = (u_min - u1) * (u_min - u2)
            assert fp_umin != 0  # avoid tangent case so x = a_p is strictly simple
            at_a_is_min = fp_umin > 0
            u_poly = fmt_poly([1, -2 * a_p, c_p])
            fp_tex = f"({fmt_poly([1, -u1])})({fmt_poly([1, -u2])})"
            content = (
                f"Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = {fp_tex}$ với mọi $x \\in \\mathbb{{R}}$. "
                f"Xét hàm hợp $g(x) = f({u_poly})$."
            )
            pool = [
                make_statement(
                    f"Đạo hàm của hàm hợp là $g'(x) = ({fmt_poly([2, -2 * a_p])})\\cdot f'({u_poly})$.",
                    True,
                    f"Áp dụng quy tắc đạo hàm hàm hợp $(f(u(x)))' = u'(x)f'(u(x))$ với $u'(x) = {fmt_poly([2, -2 * a_p])}$.",
                ),
                make_statement(
                    f"Hàm số $g(x)$ có đúng ${n_ext}$ điểm cực trị.",
                    True,
                    f"Giá trị nhỏ nhất của $u(x) = {u_poly}$ là $u_{{\\min}} = {u_min}$. Có ${n_above}$ nghiệm của $f'(u) = 0$ lớn hơn ${u_min}$, mỗi nghiệm sinh $2$ nghiệm đơn khác ${a_p}$, cộng thêm $x = {a_p}$ được $1 + 2\\cdot {n_above} = {n_ext}$ điểm cực trị.",
                ),
                make_statement(
                    f"Tại $x = {a_p}$, hàm số $g(x)$ đạt {'cực tiểu' if at_a_is_min else 'cực đại'}.",
                    True,
                    f"Tại $x = {a_p}$, $f'(u({a_p})) = f'({u_min}) = {fp_umin}$ {'> 0' if at_a_is_min else '< 0'}, nên qua $x = {a_p}$ thì $g'(x)$ đổi dấu từ {'âm sang dương (cực tiểu)' if at_a_is_min else 'dương sang âm (cực đại)'}.",
                ),
                make_statement(
                    f"Hàm số $g(x)$ có đúng ${n_ext + 1}$ điểm cực trị.",
                    False,
                    f"Đồ thị $y = g(x)$ đối xứng qua đường thẳng $x = {a_p}$ nên số điểm cực trị luôn là số lẻ; giá trị đúng là ${n_ext}$.",
                ),
                make_statement(
                    f"Hàm số $g(x)$ nghịch biến trên khoảng $({a_p + 10}; +\\infty)$.",
                    False,
                    f"Khi $x \\to +\\infty$, $u(x) \\to +\\infty > {u2}$ nên $f'(u) > 0$ và $2(x - {a_p}) > 0$, suy ra $g'(x) > 0$ (đồng biến).",
                ),
                make_statement(
                    f"Tại $x = {a_p}$, hàm số $g(x)$ đạt {'cực đại' if at_a_is_min else 'cực tiểu'}.",
                    False,
                    f"Qua $x = {a_p}$, dấu của $g'(x)$ đổi từ {'$-$ sang $+$ nên đạt cực tiểu' if at_a_is_min else '$+$ sang $-$ nên đạt cực đại'}.",
                ),
            ]
            title = "Khảo sát cực trị và tính đơn điệu của hàm số hợp"

    return build_part1_item(rng, code, item_id, exam_id, 9, title, content, pool)


def generate_part1(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
) -> List[Dict[str, Any]]:
    """Generate all 9 Part 1 True/False items following the V-SAT Math matrix."""
    generators = [
        gen_q1_sequence,
        gen_q2_function_analysis,
        gen_q3_applied_model,
        gen_q4_integral,
        gen_q5_solid_geometry,
        gen_q6_oxyz_line_plane,
        gen_q7_sphere_oxyz,
        gen_q8_conditional_prob,
        gen_q9_bayes,
    ]
    return [fn(rng, exam_num, exam_id, assets_dir, base_seed=base_seed) for fn in generators]
