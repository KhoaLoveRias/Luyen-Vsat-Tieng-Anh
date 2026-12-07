"""Part 4 (Questions 21–25, Short Answer) generators for V-SAT Math (GDPT 2018).

Expanded for 50-exam diversity: every slot Q21–Q25 has 4–5 distinct sub-templates,
deterministic non-repeating parameter pools, explicit rounding rules matching
`shortAnswerGrader.js`, and compact SVG diagrams / data tables where appropriate.
"""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Sequence, Tuple

from . import svg_plotter
from .utils import (
    build_part4_blank,
    build_part4_group,
    fmt_coord,
    fmt_frac,
    fmt_line_param,
    fmt_num_vn,
    fmt_plane,
    fmt_poly,
    fmt_tex,
    make_table,
)


def _asset_url(filename: str) -> str:
    return f"/exams/toan/assets/{filename}"


def _pick_unique(pool: Sequence[Any], occ: int, salt: int) -> Any:
    order = list(range(len(pool)))
    random.Random(salt).shuffle(order)
    return pool[order[occ % len(order)]]


# ---------------------------------------------------------------------------
# Câu 21 (5 dạng): Bất PT lôgarit / PT mũ / Biến đổi lôgarit theo a,b /
#                  Tổng CSN hình vuông / Khoảng cách chéo nhau & góc dốc chóp đều
# ---------------------------------------------------------------------------
def gen_q21_exp_log(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 79 + 2101 + variant * 101

    if variant == 0:
        # Count integer solutions of log_2(x^2 - 2h*x + h^2 + c) <= k
        params = [
            (2, 1, 3), (3, 1, 4), (4, 1, 3), (2, 1, 4),
            (3, 2, 4), (5, 1, 4), (1, 2, 5), (4, 3, 5),
            (2, 3, 4), (3, 1, 5), (6, 2, 4), (5, 4, 5),
        ]
        h, c_off, k = _pick_unique(params, occ, salt)
        rhs = (2 ** k) - c_off
        assert rhs >= 1
        max_dx = int(math.isqrt(rhs))
        ans = 2 * max_dx + 1
        c_const = h * h + c_off
        prompt = (
            f"Có bao nhiêu nghiệm nguyên của bất phương trình "
            f"$\\log_2({fmt_poly([1, -2 * h, c_const])}) \\le {k}$?"
        )
        exp = (
            f"Vì ${fmt_poly([1, -2 * h, c_const])} = (x - {h})^2 + {c_off} > 0$ với mọi $x \\in \\mathbb{{R}}$, "
            f"bất phương trình tương đương $(x - {h})^2 + {c_off} \\le 2^{{{k}}} \\Leftrightarrow (x - {h})^2 \\le {rhs}$. "
            f"Do $x \\in \\mathbb{{Z}}$ nên $|x - {h}| \\le {max_dx} \\Leftrightarrow {h - max_dx} \\le x \\le {h + max_dx}$, "
            f"có tất cả ${ans}$ nghiệm nguyên."
        )
        return build_part4_blank(1, 21, prompt, ans, "nghiệm", exp, decimals=0)

    elif variant == 1:
        # Exponential equation base^(2x) - B*base^x + C = 0 -> sum of roots or sum of squares
        params = [
            (2, 1, 3, False), (2, 2, 4, False), (2, 1, 4, True), (3, 1, 2, False),
            (3, 1, 3, True), (2, 2, 5, False), (2, 3, 4, True), (3, 2, 3, False),
            (2, 1, 5, False), (2, 2, 3, True), (5, 1, 2, False), (3, 1, 4, False),
        ]
        base, p, q, ask_sq = _pick_unique(params, occ, salt)
        b_sum = (base ** p) + (base ** q)
        c_prod = (base ** p) * (base ** q)
        if not ask_sq:
            ans = p + q
            prompt = (
                f"Biết phương trình ${base}^{{2x}} - {b_sum}\\cdot {base}^x + {c_prod} = 0$ có hai nghiệm thực phân biệt "
                f"$x_1, x_2$. Tính tổng $T = x_1 + x_2$."
            )
            exp = (
                f"Đặt $t = {base}^x > 0$, phương trình thành $t^2 - {b_sum}t + {c_prod} = 0$. "
                f"Theo Viète, $t_1 t_2 = {c_prod} = {base}^{{{p + q}}} \\Rightarrow {base}^{{x_1 + x_2}} = {base}^{{{p + q}}} \\Rightarrow x_1 + x_2 = {ans}$."
            )
        else:
            ans = p * p + q * q
            prompt = (
                f"Biết phương trình ${base}^{{2x}} - {b_sum}\\cdot {base}^x + {c_prod} = 0$ có hai nghiệm thực phân biệt "
                f"$x_1, x_2$. Tính giá trị biểu thức $T = x_1^2 + x_2^2$."
            )
            exp = (
                f"Đặt $t = {base}^x > 0$, giải $t^2 - {b_sum}t + {c_prod} = 0$ được $t_1 = {base ** p}$ ($x_1 = {p}$) và $t_2 = {base ** q}$ ($x_2 = {q}$). "
                f"Suy ra $T = {p}^2 + {q}^2 = {ans}$."
            )
        return build_part4_blank(1, 21, prompt, ans, "", exp, decimals=0)

    elif variant == 2:
        # Express log_6(N) = (m + n*a + k*b) / (1 + a) with a = log_2(3), b = log_2(5) -> compute m + n + k
        params = [
            (1, 1, 1), (2, 1, 1), (1, 2, 1), (1, 1, 2),
            (3, 1, 1), (2, 2, 1), (2, 1, 2), (1, 3, 1),
            (1, 2, 2), (3, 2, 1), (3, 1, 2), (2, 3, 1),
        ]
        p, q, r = _pick_unique(params, occ, salt)
        N = (2 ** p) * (3 ** q) * (5 ** r)
        ans = p + q + r
        prompt = (
            f"Đặt $a = \\log_2 3$ và $b = \\log_2 5$. Biết rằng $\\log_6 {N}$ được biểu diễn dưới dạng "
            f"$\\log_6 {N} = \\frac{{m + na + kb}}{{1 + a}}$ với $m, n, k \\in \\mathbb{{Z}}$. Tính tổng $m + n + k$."
        )
        exp = (
            f"Phân tích thừa số nguyên tố: ${N} = 2^{{{p}}}\\cdot 3^{{{q}}}\\cdot 5^{{{r}}}$. "
            f"Đổi sang cơ số $2$: $\\log_6 {N} = \\frac{{\\log_2 {N}}}{{\\log_2 6}} = \\frac{{{p} + {q}\\log_2 3 + {r}\\log_2 5}}{{1 + \\log_2 3}} = \\frac{{{p} + {q}a + {r}b}}{{1 + a}}$. "
            f"Vậy $m = {p}, n = {q}, k = {r}$ và $m + n + k = {ans}$."
        )
        return build_part4_blank(1, 21, prompt, ans, "", exp, decimals=0)

    elif variant == 3:
        # Infinite geometric series of nested squares
        sides = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28]
        a1 = _pick_unique(sides, occ, salt)
        s1 = a1 * a1
        ans = 2 * s1
        prompt = (
            f"Người ta vẽ hình vuông thứ nhất có cạnh bằng ${a1}\\text{{ cm}}$, sau đó nối trung điểm bốn cạnh "
            f"của hình vuông đó để tạo thành hình vuông thứ hai, rồi tiếp tục quy trình ấy mãi mãi. "
            f"Tính tổng diện tích của tất cả các hình vuông được tạo thành (đơn vị: $\\text{{cm}}^2$)."
        )
        exp = (
            f"Diện tích hình vuông thứ nhất $S_1 = {a1}^2 = {s1}\\text{{ cm}}^2$. "
            f"Các diện tích lập thành cấp số nhân lùi vô hạn với công bội $q = \\frac{{1}}{{2}}$, nên "
            f"$S = \\frac{{S_1}}{{1 - \\frac{{1}}{{2}}}} = 2S_1 = {ans}\\text{{ cm}}^2$."
        )
        return build_part4_blank(1, 21, prompt, ans, "cm²", exp, decimals=0)

    else:
        # Alternate between skew-line distance d(AB, SD) in S.ABCD (occ even) and slope angle of regular square pyramid (occ odd)
        if occ % 2 == 0:
            # S.ABCD square base side a, SA perp base, SA = h; d(AB, SD) = d(A, (SCD)) = a*h/sqrt(a^2+h^2)
            py_pairs = [(3, 4), (6, 8), (9, 12), (12, 16), (15, 20), (5, 12)]
            a, h = _pick_unique(py_pairs, occ // 2, salt)
            hyp = int(round(math.hypot(a, h)))
            dist = Fraction(a * h, hyp)
            is_int = (dist.denominator == 1)
            dec = 0 if is_int else 2
            round_note = "" if is_int else " (làm tròn đến hàng phần trăm nếu cần)"
            prompt = (
                f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh ${a}$, cạnh bên $SA \\perp (ABCD)$ và $SA = {h}$. "
                f"Tính khoảng cách giữa hai đường thẳng chéo nhau $AB$ và $SD${round_note}."
            )
            exp = (
                f"Vì $AB \\parallel CD$ nên $AB \\parallel (SCD)$, suy ra $d(AB, SD) = d(A, (SCD))$. "
                f"Hạ $AH \\perp SD$ thì $AH \\perp (SCD)$, do đó $d(AB, SD) = \\frac{{SA\\cdot AD}}{{\\sqrt{{SA^2 + AD^2}}}} = \\frac{{{h}\\cdot {a}}}{{{hyp}}} = {fmt_frac(dist)}$."
            )
            return build_part4_blank(1, 21, prompt, float(dist), "", exp, decimals=dec)
        else:
            # Slope angle of lateral face with base in regular square pyramid (roof): tan(alpha) = 2h / a
            roofs = [(6, 4), (8, 5), (10, 6), (12, 5), (8, 6), (10, 7)]
            a, h = _pick_unique(roofs, occ // 2, salt)
            deg = math.degrees(math.atan2(2.0 * h, float(a)))
            prompt = (
                f"Một mái nhà có dạng hình chóp tứ giác đều $S.ABCD$ với cạnh đáy $AB = {a}\\text{{ m}}$ và chiều cao "
                f"$SO = {h}\\text{{ m}}$. Tính góc dốc (số đo góc nhị diện giữa mặt bên và mặt đáy) của mái nhà "
                f"theo đơn vị độ (làm tròn kết quả đến hàng phần chục)."
            )
            exp = (
                f"Gọi $M$ là trung điểm $CD$, ta có $OM = \\frac{{{a}}}{{2}} = {fmt_tex(a / 2.0, 1)}\\text{{ m}}$ và góc dốc là $\\alpha = \\widehat{{SMO}}$. "
                f"Ta có $\\tan\\alpha = \\frac{{SO}}{{OM}} = \\frac{{{2 * h}}}{{{a}}} \\Rightarrow \\alpha \\approx {fmt_tex(deg, 1)}^\\circ$."
            )
            return build_part4_blank(1, 21, prompt, deg, "độ", exp, decimals=1)


# ---------------------------------------------------------------------------
# Câu 22 (4 dạng): Ốp đá cổng Parabol SVG / Tối ưu khung cửa Parabol SVG /
#                  Tích phân tuyến tính & tìm cận / Diện tích miền đường cong bậc 3
# ---------------------------------------------------------------------------
def gen_q22_parabola_integral(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan4_e{exam_num:03d}_22"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 83 + 2202 + variant * 103

    if variant == 0:
        # Parabolic arch gate W = 2*r, height H, inscribed door width 2*x0 -> find decorative area
        # Choose (r, H_num, H_den, x0) so full_area - door_area is super clean (exact or 2 decimals)
        params = [
            (3, 9, 2, 2), (3, 9, 2, 1), (4, 8, 1, 2), (4, 4, 1, 2),
            (3, 6, 1, 2), (3, 6, 1, 1), (5, 5, 1, 3), (4, 6, 1, 2),
            (6, 6, 1, 3), (6, 9, 2, 4), (5, 15, 2, 3), (3, 15, 2, 2),
            (4, 12, 1, 2), (6, 8, 1, 4), (5, 10, 1, 4),
        ]
        r, h_num, h_den, x0 = _pick_unique(params, occ, salt)
        W = 2 * r
        H = Fraction(h_num, h_den)
        a_par = H / (r * r)  # y = H - a_par * x^2
        full_area = Fraction(2, 3) * W * H
        door_h = H * (1 - Fraction(x0 * x0, r * r))
        door_area = 2 * x0 * door_h
        decor_area = full_area - door_area
        assert decor_area > 0

        is_int = (decor_area.denominator == 1)
        dec = 0 if is_int else 2
        round_note = "" if is_int else " (làm tròn kết quả đến hàng phần trăm)"

        svg_name = f"parabola-gate-{code}.svg"
        svg_plotter.plot_parabola_gate(
            width_m=float(W), height_m=float(H),
            door_w_label=f"{2 * x0} m",
            door_h_label=f"{fmt_num_vn(float(door_h), 2)} m",
            title="Cổng vòm Parabol chứa khung cửa kính hình chữ nhật",
            out_path=str(assets_dir / svg_name),
        )
        prompt = (
            f"Một cổng chào công viên có dạng hình Parabol đối xứng rộng $W = {W}\\text{{ m}}$ và cao $H = {fmt_tex(float(H), 2)}\\text{{ m}}$. "
            f"Người ta lắp một khung cửa kính hình chữ nhật nội tiếp cổng Parabol có bề rộng ${2 * x0}\\text{{ m}}$ (như hình vẽ), "
            f"phần diện tích còn lại xung quanh khung cửa (phần tô sọc) được ốp đá hoa cương trang trí. "
            f"Tính diện tích phần ốp đá trang trí đó theo đơn vị $\\text{{m}}^2${round_note}."
        )
        exp = (
            f"Chọn hệ trục $Oxy$ tại trung điểm chân cổng, Parabol có phương trình $y = {fmt_frac(H)} - {fmt_frac(a_par)}x^2$. "
            f"Tổng diện tích cổng: $S_{{\\text{{cổng}}}} = \\frac{{2}}{{3}}WH = {fmt_frac(full_area)}\\text{{ m}}^2$. "
            f"Khung cửa rộng ${2 * x0}\\text{{ m}}$ ứng với $x = \\pm {x0}$ có chiều cao $h = y({x0}) = {fmt_frac(door_h)}\\text{{ m}}$, diện tích $S_{{\\text{{cửa}}}} = {2 * x0}\\cdot {fmt_frac(door_h)} = {fmt_frac(door_area)}\\text{{ m}}^2$. "
            f"Phần ốp đá có diện tích $S = {fmt_frac(full_area)} - {fmt_frac(door_area)} = {fmt_frac(decor_area)} \\approx {fmt_tex(float(decor_area), dec)}\\text{{ m}}^2$."
        )
        return build_part4_blank(
            2, 22, prompt, float(decor_area), "m²", exp, decimals=dec,
            image=_asset_url(svg_name),
            image_caption=f"Mặt cắt cổng vòm Parabol rộng ${W}\\text{{ m}}$, cao ${fmt_tex(float(H), 2)}\\text{{ m}}$.",
        )

    elif variant == 1:
        # Maximize inscribed rectangular door area inside parabola gate: S_max = 2/(3*sqrt(3)) * W * H
        params = [
            (6, 6), (6, 4.5), (8, 4), (8, 6), (10, 5),
            (6, 5), (8, 5), (10, 6), (12, 6), (9, 4.5),
            (10, 4), (12, 5), (6, 7.5), (8, 7), (9, 6),
        ]
        W, H = _pick_unique(params, occ, salt)
        half_w = W / 2.0
        s_max = (2.0 / (3.0 * math.sqrt(3.0))) * W * H
        svg_name = f"parabola-opt-{code}.svg"
        svg_plotter.plot_parabola_gate(
            width_m=float(W), height_m=float(H),
            door_w_label="2x", door_h_label="y(x)",
            title="Tối ưu diện tích khung cửa chữ nhật trong vòm Parabol",
            out_path=str(assets_dir / svg_name),
        )
        prompt = (
            f"Một cổng vòm hình Parabol có bề rộng chân cổng $W = {fmt_tex(W, 1)}\\text{{ m}}$ và chiều cao đỉnh "
            f"$H = {fmt_tex(H, 1)}\\text{{ m}}$ (như hình vẽ). Người ta muốn thiết kế một khung cửa hình chữ nhật "
            f"nội tiếp bên trong cổng sao cho diện tích khung cửa lớn nhất. "
            f"Tính diện tích lớn nhất đó theo đơn vị $\\text{{m}}^2$ (làm tròn đến hàng phần trăm)."
        )
        exp = (
            f"Đặt hệ trục $Oxy$ tại chân cổng, Parabol có phương trình $y = H\\left(1 - \\frac{{x^2}}{{{fmt_tex(half_w, 1)}^2}}\\right)$. "
            f"Diện tích khung cửa rộng $2x$ là $S(x) = 2xy(x)$ đạt cực đại tại $x = \\frac{{W}}{{2\\sqrt{{3}}}}$ với "
            f"$S_{{\\max}} = \\frac{{2}}{{3\\sqrt{{3}}}}WH = \\frac{{2}}{{3\\sqrt{{3}}}}\\cdot {fmt_tex(W, 1)}\\cdot {fmt_tex(H, 1)} \\approx {fmt_tex(s_max, 2)}\\text{{ m}}^2$."
        )
        return build_part4_blank(
            2, 22, prompt, s_max, "m²", exp, decimals=2,
            image=_asset_url(svg_name),
            image_caption=f"Khung cửa chữ nhật nội tiếp cổng Parabol rộng ${fmt_tex(W, 1)}\\text{{ m}}$, cao ${fmt_tex(H, 1)}\\text{{ m}}$.",
        )

    elif variant == 2:
        # Alternate between finding upper integral bound a > 0 (occ even) and linear integral property (occ odd)
        if occ % 2 == 0:
            # int_0^a (3x^2 - 2bx + c) dx = a^3 - b*a^2 + c*a = target (with b^2 - 3c < 0 => strictly increasing!)
            params = [
                (1, 1, 3), (1, 2, 4), (2, 2, 3), (1, 3, 2),
                (2, 3, 4), (1, 2, 5), (2, 4, 3), (1, 1, 4),
            ]
            b, c, a_ans = _pick_unique(params, occ // 2, salt)
            assert b * b - 3 * c < 0
            target = (a_ans ** 3) - b * (a_ans ** 2) + c * a_ans
            prompt = (
                f"Tìm số thực dương $a$ sao cho $\\int_0^a ({fmt_poly([3, -2 * b, c])})\\,\\mathrm{{d}}x = {target}$."
            )
            exp = (
                f"Ta có $\\int_0^a ({fmt_poly([3, -2 * b, c])})\\,\\mathrm{{d}}x = {fmt_poly([1, -b, c, 0], 'a')}$. "
                f"Vì hàm $g(a) = {fmt_poly([1, -b, c, 0], 'a')}$ có $g'(a) = {fmt_poly([3, -2 * b, c], 'a')} > 0$ mọi $a \\in \\mathbb{{R}}$ "
                f"nên phương trình $g(a) = {target}$ có nghiệm duy nhất $a = {a_ans}$."
            )
            return build_part4_blank(2, 22, prompt, a_ans, "", exp, decimals=0)
        else:
            # Linear combination of integrals: int_a^b [alpha*f(x) + beta*g(x) + gamma*x] dx
            params = [
                (1, 3, 5, -2, 3, -2, 4), (0, 4, 6, 3, 2, 5, -1),
                (1, 5, -3, 4, 4, 3, 2), (2, 4, 7, -5, 3, 2, -3),
                (0, 2, 8, 5, 5, -3, 6), (1, 3, -4, 6, 2, 4, 5),
                (2, 6, 3, -1, 4, -2, 1), (0, 4, -2, 7, 3, 2, 2),
            ]
            lo, hi, i1, i2, alpha, beta, gamma = _pick_unique(params, occ // 2, salt)
            int_x = Fraction(hi * hi - lo * lo, 2)
            ans_f = alpha * i1 + beta * i2 + gamma * int_x
            assert ans_f.denominator == 1
            ans = int(ans_f)
            combo = fmt_poly([alpha], "f(x)")
            beta_part = f"+ {beta}g(x)" if beta > 0 else f"- {abs(beta)}g(x)"
            gamma_part = f"+ {gamma}x" if gamma > 0 else f"- {abs(gamma)}x"
            prompt = (
                f"Biết $\\int_{{{lo}}}^{{{hi}}} f(x)\\,\\mathrm{{d}}x = {i1}$ và $\\int_{{{lo}}}^{{{hi}}} g(x)\\,\\mathrm{{d}}x = {i2}$. "
                f"Tính giá trị tích phân $I = \\int_{{{lo}}}^{{{hi}}} [{combo} {beta_part} {gamma_part}]\\,\\mathrm{{d}}x$."
            )
            exp = (
                f"Áp dụng tính chất tuyến tính của tích phân: "
                f"$I = {alpha}({i1}) {'+' if beta >= 0 else '-'} {abs(beta)}({i2}) {'+' if gamma >= 0 else '-'} {abs(gamma)}\\cdot\\frac{{{hi}^2 - {lo}^2}}{{2}} = {ans}$."
            )
            return build_part4_blank(2, 22, prompt, ans, "", exp, decimals=0)

    else:
        # Area enclosed by shifted cubic y = a*(x - x0)^3 - a*r^2*(x - x0) + k and line y = k
        # Exact enclosed area = a * r^4 / 2!
        params = [
            (1, 1, 2, 3), (2, 1, 2, -1), (1, 2, 2, 4), (2, -1, 1, 5),
            (3, 1, 2, 2), (1, -1, 2, 1), (2, 2, 2, -3), (1, 0, 2, 5),
            (2, 0, 3, 1), (1, 1, 3, -2), (2, -2, 2, 4), (4, 1, 1, 3),
            (1, 3, 2, -1), (3, -1, 2, 5), (2, 3, 1, 2),
        ]
        a, x0, r, k = _pick_unique(params, occ, salt)
        # Expand y = a*(x - x0)^3 - a*r^2*(x - x0) + k
        # = a*(x^3 - 3x0 x^2 + 3x0^2 x - x0^3) - a*r^2 x + a*r^2 x0 + k
        c3 = a
        c2 = -3 * a * x0
        c1 = 3 * a * x0 * x0 - a * r * r
        c0 = -a * (x0 ** 3) + a * r * r * x0 + k
        area = Fraction(a * (r ** 4), 2)
        is_int = (area.denominator == 1)
        dec = 0 if is_int else 1
        round_note = "" if is_int else " (nhập số thập phân chính xác)"
        prompt = (
            f"Tính diện tích hình phẳng giới hạn bởi đồ thị hàm số bậc ba "
            f"$y = {fmt_poly([c3, c2, c1, c0])}$ và đường thẳng $y = {k}${round_note}."
        )
        exp = (
            f"Phương trình hoành độ giao điểm: ${fmt_poly([c3, c2, c1, c0 - k])} = 0 \\Leftrightarrow {a}(x - {x0})[(x - {x0})^2 - {r * r}] = 0$ "
            f"(các nghiệm là $x = {x0 - r},\\ x = {x0},\\ x = {x0 + r}$). "
            f"Đặt $u = x - {x0}$, diện tích hình phẳng là $S = 2\\int_0^{{{r}}} {a}({r * r}u - u^3)\\,\\mathrm{{d}}u = \\frac{{{a}\\cdot {r}^4}}{{2}} = {fmt_frac(area)}$."
        )
        return build_part4_blank(2, 22, prompt, float(area), "", exp, decimals=dec)


# ---------------------------------------------------------------------------
# Câu 23 (5 dạng): Rào vườn hình thang bờ sông SVG / Bể cá Koi min cost /
#                  Gấp hộp từ tấm tôn / Lợi nhuận tối đa / Xẻ khúc gỗ tròn SVG
# ---------------------------------------------------------------------------
def gen_q23_optimization(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan4_e{exam_num:03d}_23"
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 89 + 2303 + variant * 107

    if variant == 0:
        # River isosceles trapezoid with 3 equal fenced sides a -> S_max = (3*sqrt(3)/4)*a^2
        sides = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 30]
        a = _pick_unique(sides, occ, salt)
        s_max = (3.0 * math.sqrt(3.0) / 4.0) * (a ** 2)
        svg_name = f"river-trap-{code}.svg"
        svg_plotter.plot_river_trapezoid(
            side_label=f"{a} m", top_label=f"{a} m",
            title="Mảnh vườn hình thang cân rào 3 cạnh bằng nhau dọc bờ sông",
            out_path=str(assets_dir / svg_name),
        )
        prompt = (
            f"Một nông dân dùng $3$ tấm lưới thẳng dài bằng nhau, mỗi tấm dài ${a}\\text{{ m}}$, để rào ba cạnh $AB, BC, CD$ "
            f"của một mảnh vườn hình thang cân $ABCD$ dọc theo bờ sông thẳng (bờ sông là đáy lớn $AD$ không cần rào, như hình vẽ). "
            f"Tính diện tích lớn nhất có thể đạt được của mảnh vườn theo đơn vị $\\text{{m}}^2$ (làm tròn đến hàng phần trăm)."
        )
        exp = (
            f"Đặt $AH = x$ ($0 < x < {a}$). Đáy lớn $AD = {a} + 2x$ và chiều cao $h = \\sqrt{{{a}^2 - x^2}}$. "
            f"Diện tích $S(x) = ({a} + x)\\sqrt{{{a}^2 - x^2}}$ đạt cực đại khi $S'(x) = 0 \\Leftrightarrow x = \\frac{{{a}}}{{2}}$. "
            f"Vậy $S_{{\\max}} = \\frac{{3\\sqrt{{3}}}}{{4}}\\cdot {a}^2 \\approx {fmt_tex(s_max, 2)}\\text{{ m}}^2$."
        )
        return build_part4_blank(
            3, 23, prompt, s_max, "m²", exp, decimals=2,
            image=_asset_url(svg_name),
            image_caption=f"Mảnh vườn hình thang cân $ABCD$ có $AB = BC = CD = {a}\\text{{ m}}$ dọc bờ sông.",
        )

    elif variant == 1:
        # Open-top Koi fish tank: base 2x by x, volume V = 4*c_b*x_opt^3 / (3*c_s) -> C_min = 6*c_b*x_opt^2
        params = [
            (2, 3, 1), (3, 1, 1), (3, 2, 1), (3, 3, 1),
            (2, 6, 1), (4, 3, 1), (3, 2, 2), (2, 3, 2),
            (4, 3, 2), (3, 4, 1), (6, 1, 1), (3, 5, 1),
        ]
        x_opt, c_b, c_s = _pick_unique(params, occ, salt)
        assert (4 * c_b * (x_opt ** 3)) % (3 * c_s) == 0
        V = (4 * c_b * (x_opt ** 3)) // (3 * c_s)
        cost_min = 6 * c_b * (x_opt ** 2)
        prompt = (
            f"Một gia đình dự định xây một bể cá Koi hình hộp chữ nhật không nắp có thể tích $V = {V}\\text{{ m}}^3$, "
            f"đáy bể có chiều dài gấp đôi chiều rộng. Biết chi phí xây mặt đáy là ${c_b}$ triệu đồng/$\\text{{m}}^2$ "
            f"và chi phí xây bốn mặt bên là ${c_s}$ triệu đồng/$\\text{{m}}^2$. "
            f"Tính tổng chi phí xây dựng thấp nhất có thể (đơn vị: triệu đồng)."
        )
        exp = (
            f"Gọi chiều rộng đáy là $x > 0$ (m), chiều dài là $2x$, chiều cao $h = \\frac{{{V}}}{{2x^2}}$. "
            f"Tổng chi phí $C(x) = {c_b}\\cdot 2x^2 + {c_s}\\cdot 6x\\cdot\\frac{{{V}}}{{2x^2}} = {2 * c_b}x^2 + \\frac{{{3 * c_s * V}}}{{x}}$. "
            f"Giải $C'(x) = 0 \\Leftrightarrow x^3 = {x_opt ** 3} \\Leftrightarrow x = {x_opt}\\text{{ m}}$, suy ra $C_{{\\min}} = {cost_min}$ triệu đồng."
        )
        return build_part4_blank(3, 23, prompt, cost_min, "triệu đồng", exp, decimals=0)

    elif variant == 2:
        # Folding open-top box from square sheet of side a = 3*k -> x_opt = k/2, V_max = 2*k^3
        ks = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
        k = _pick_unique(ks, occ, salt)
        a = 3 * k
        x_opt = Fraction(k, 2)
        v_max = 2 * (k ** 3)
        prompt = (
            f"Từ một tấm tôn hình vuông cạnh ${a}\\text{{ dm}}$, người ta cắt bỏ bốn hình vuông nhỏ cạnh $x$ ở bốn góc "
            f"rồi gấp lại thành một chiếc hộp hình hộp chữ nhật không nắp. "
            f"Tính thể tích lớn nhất có thể của chiếc hộp (đơn vị: $\\text{{dm}}^3$)."
        )
        exp = (
            f"Điều kiện $0 < x < {fmt_tex(a / 2.0, 1)}$. Thể tích hộp là $V(x) = x({a} - 2x)^2$. "
            f"Giải $V'(x) = ({a} - 2x)({a} - 6x) = 0$ thu được $x = \\frac{{{a}}}{{6}} = {fmt_frac(x_opt)}\\text{{ dm}}$. "
            f"Thể tích lớn nhất là $V_{{\\max}} = {fmt_frac(x_opt)}\\cdot ({2 * k})^2 = {v_max}\\text{{ dm}}^3$."
        )
        return build_part4_blank(3, 23, prompt, v_max, "dm³", exp, decimals=0)

    elif variant == 3:
        # Business profit maximization: price p(x) = p0 - k*x, cost C(x) = c1*x + c0 (all in nghìn đồng)
        scenarios = [
            ("tai nghe không dây", 500, 2, 100, 4000),
            ("bàn học thông minh", 800, 4, 200, 5000),
            ("loa Bluetooth", 600, 3, 120, 3000),
            ("giày chạy bộ", 700, 5, 200, 2500),
            ("áo khoác chống nắng", 400, 2, 120, 1800),
            ("đồng hồ thể thao", 900, 4, 260, 6000),
            ("túi xách da", 650, 5, 150, 3500),
            ("máy lọc không khí mini", 1000, 5, 300, 8000),
            ("đèn bàn chống cận", 450, 3, 90, 2200),
            ("bình giữ nhiệt cao cấp", 360, 2, 80, 1600),
            ("bàn phím cơ", 840, 4, 200, 4500),
            ("chuột không dây", 520, 4, 120, 2000),
        ]
        item_name, p0, k, c1, c0 = _pick_unique(scenarios, occ, salt)
        assert (p0 - c1) % (2 * k) == 0
        x_opt = (p0 - c1) // (2 * k)
        l_max = k * x_opt * x_opt - c0
        assert l_max > 0
        prompt = (
            f"Một cửa hàng kinh doanh {item_name} nhận thấy nếu bán với giá $p(x) = {p0} - {k}x$ (nghìn đồng/chiếc) "
            f"thì mỗi ngày bán được đúng $x$ chiếc. Biết chi phí nhập và vận hành mỗi ngày cho $x$ chiếc là "
            f"$C(x) = {c1}x + {c0}$ (nghìn đồng). Tính lợi nhuận tối đa mỗi ngày mà cửa hàng có thể đạt được (đơn vị: nghìn đồng)."
        )
        exp = (
            f"Hàm lợi nhuận là $L(x) = x({p0} - {k}x) - ({c1}x + {c0}) = -{k}x^2 + {p0 - c1}x - {c0}$. "
            f"Đạo hàm $L'(x) = -{2 * k}x + {p0 - c1} = 0 \\Leftrightarrow x = {x_opt}$. "
            f"Lợi nhuận tối đa mỗi ngày là $L({x_opt}) = {l_max}$ nghìn đồng."
        )
        return build_part4_blank(3, 23, prompt, l_max, "nghìn đồng", exp, decimals=0)

    else:
        # Circular wooden log beam of diameter d: strength S = k*x*h^2 maximized at x = d/sqrt(3) (SVG)
        diams = [24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 54, 60]
        d = _pick_unique(diams, occ, salt)
        x_opt = d / math.sqrt(3.0)
        svg_name = f"log-beam-{code}.svg"
        svg_plotter.plot_circular_log_beam(
            diam_label=f"{d} cm",
            title=f"Xẻ thanh dầm chữ nhật từ khúc gỗ tròn đường kính {d} cm",
            out_path=str(assets_dir / svg_name),
        )
        prompt = (
            f"Từ một khúc gỗ tròn có đường kính mặt cắt $d = {d}\\text{{ cm}}$, người thợ mộc muốn xẻ một thanh dầm "
            f"có mặt cắt hình chữ nhật với bề rộng $x$ (cm) và chiều cao $h$ (cm) nội tiếp đường tròn (như hình vẽ). "
            f"Biết sức bền chịu uốn của thanh dầm tỉ lệ thuận với tích $x\\cdot h^2$. "
            f"Tìm bề rộng $x$ (đơn vị: cm) để thanh dầm chịu lực tốt nhất (làm tròn kết quả đến hàng phần chục)."
        )
        exp = (
            f"Ta có $x^2 + h^2 = {d}^2 \\Rightarrow h^2 = {d * d} - x^2$ ($0 < x < {d}$). "
            f"Xét $f(x) = x({d * d} - x^2) = {d * d}x - x^3$, có $f'(x) = {d * d} - 3x^2 = 0 \\Leftrightarrow x = \\frac{{{d}}}{{\\sqrt{{3}}}} \\approx {fmt_tex(x_opt, 1)}\\text{{ cm}}$."
        )
        return build_part4_blank(
            3, 23, prompt, x_opt, "cm", exp, decimals=1,
            image=_asset_url(svg_name),
            image_caption=f"Mặt cắt hình chữ nhật $x \\times h$ nội tiếp đường tròn đường kính ${d}\\text{{ cm}}$.",
        )


# ---------------------------------------------------------------------------
# Câu 24 (5 dạng): Bayes hai hộp bi (a+b) / Bayes phân xưởng–dán màn hình (a+b) /
#                  Xích Markov 2 ngày / Tổ hợp đúng 2 màu / Bảng phân bố rời rạc `tables`
# ---------------------------------------------------------------------------
def gen_q24_prob_bayes_comb(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 97 + 2404 + variant * 109

    if variant == 0:
        # Bayes transfer ball from Urn 1 to Urn 2 -> irreducible fraction a/b -> compute a + b
        params = [
            (5, 3, 4, 6), (4, 6, 3, 5), (6, 4, 5, 3), (3, 5, 4, 4),
            (7, 3, 2, 6), (5, 4, 3, 7), (4, 3, 5, 5), (6, 5, 4, 6),
            (3, 4, 6, 2), (8, 2, 3, 5), (5, 5, 6, 4), (7, 5, 4, 3),
        ]
        r1, b1, r2, b2 = _pick_unique(params, occ, salt)
        p_a = Fraction(r1, r1 + b1)
        p_r2_a = Fraction(r2 + 1, r2 + b2 + 1)
        p_r2_na = Fraction(r2, r2 + b2 + 1)
        p_r2 = p_a * p_r2_a + (1 - p_a) * p_r2_na
        p_bayes = (p_a * p_r2_a) / p_r2
        ans = p_bayes.numerator + p_bayes.denominator
        prompt = (
            f"Có hai hộp đựng bi: Hộp I gồm ${r1}$ bi đỏ và ${b1}$ bi xanh; Hộp II gồm ${r2}$ bi đỏ và ${b2}$ bi xanh. "
            f"Lấy ngẫu nhiên $1$ viên bi từ Hộp I bỏ sang Hộp II, sau đó lấy ngẫu nhiên $1$ viên bi từ Hộp II. "
            f"Biết rằng viên bi lấy ra từ Hộp II có màu đỏ, xác suất để viên bi chuyển từ Hộp I sang Hộp II cũng có màu đỏ "
            f"bằng phân số tối giản $\\frac{{a}}{{b}}$ ($a, b \\in \\mathbb{{N}}^*$). Tính tổng $a + b$."
        )
        exp = (
            f"Gọi $A$: bi chuyển sang màu đỏ ($P(A) = \\frac{{{r1}}}{{{r1 + b1}}}$), $B$: bi lấy từ Hộp II màu đỏ. "
            f"$P(B\\mid A) = \\frac{{{r2 + 1}}}{{{r2 + b2 + 1}}}$, $P(B\\mid\\overline{{A}}) = \\frac{{{r2}}}{{{r2 + b2 + 1}}}$, nên $P(B) = {fmt_frac(p_r2)}$. "
            f"Theo Bayes: $P(A\\mid B) = {fmt_frac(p_bayes)}$, suy ra $a + b = {p_bayes.numerator} + {p_bayes.denominator} = {ans}$."
        )
        return build_part4_blank(4, 24, prompt, ans, "", exp, decimals=0)

    elif variant == 1:
        # Bayes 2 workshops / screen-protector technicians -> irreducible a/b -> compute a + b
        scenarios = [
            ("hai kỹ thuật viên dán màn hình điện thoại", "Kỹ thuật viên I", "Kỹ thuật viên II", "màn hình bị bọt khí", 60, 2, 5),
            ("hai phân xưởng lắp ráp bo mạch", "Phân xưởng I", "Phân xưởng II", "bo mạch bị lỗi", 70, 3, 5),
            ("hai dây chuyền đóng gói cà phê", "Dây chuyền I", "Dây chuyền II", "gói bị thiếu cân", 55, 4, 2),
            ("hai tổ may đồng phục", "Tổ I", "Tổ II", "chiếc áo lỗi đường may", 65, 2, 4),
            ("hai máy in tem nhãn", "Máy I", "Máy II", "tem in bị nhòe", 80, 1, 5),
            ("hai phân xưởng sản xuất bóng đèn", "Phân xưởng I", "Phân xưởng II", "bóng đèn không sáng", 40, 3, 2),
            ("hai kỹ thuật viên dán kính cường lực", "Kỹ thuật viên I", "Kỹ thuật viên II", "tấm kính dán lệch", 75, 2, 6),
            ("hai xưởng chế biến hạt điều", "Xưởng I", "Xưởng II", "hộp không đạt chuẩn", 60, 3, 4),
            ("hai máy dập vỏ lon", "Máy I", "Máy II", "vỏ lon bị móp", 45, 2, 4),
            ("hai phân xưởng sản xuất pin", "Phân xưởng I", "Phân xưởng II", "viên pin lỗi dung lượng", 70, 2, 5),
            ("hai tổ kiểm định linh kiện", "Tổ I", "Tổ II", "linh kiện bỏ sót lỗi", 50, 3, 7),
            ("hai dây chuyền sản xuất kính mắt", "Dây chuyền I", "Dây chuyền II", "tròng kính bị xước", 65, 4, 2),
        ]
        ctx_desc, u1, u2, err_noun, p1_p, d1_p, d2_p = _pick_unique(scenarios, occ, salt)
        p1 = Fraction(p1_p, 100)
        p2 = 1 - p1
        d1 = Fraction(d1_p, 100)
        d2 = Fraction(d2_p, 100)
        p_def = p1 * d1 + p2 * d2
        p_bayes = (p1 * d1) / p_def
        ans = p_bayes.numerator + p_bayes.denominator
        prompt = (
            f"Tại một cơ sở có {ctx_desc}: {u1} đảm nhận ${p1_p}\\%$ khối lượng công việc với tỉ lệ {err_noun} là ${d1_p}\\%$; "
            f"{u2} đảm nhận ${100 - p1_p}\\%$ khối lượng với tỉ lệ {err_noun} là ${d2_p}\\%$. "
            f"Kiểm tra ngẫu nhiên một sản phẩm thấy đó là {err_noun}. Xác suất để sản phẩm đó do {u1} thực hiện "
            f"bằng phân số tối giản $\\frac{{a}}{{b}}$ ($a, b \\in \\mathbb{{N}}^*$). Tính tổng $a + b$."
        )
        exp = (
            f"Gọi $A$ là biến cố sản phẩm thuộc {u1}, $B$ là biến cố {err_noun}. "
            f"$P(B) = {fmt_tex(float(p1), 2)}\\cdot{fmt_tex(float(d1), 2)} + {fmt_tex(float(p2), 2)}\\cdot{fmt_tex(float(d2), 2)} = {fmt_frac(p_def)}$. "
            f"Theo công thức Bayes: $P(A \\mid B) = \\frac{{{fmt_frac(p1 * d1)}}}{{{fmt_frac(p_def)}}} = {fmt_frac(p_bayes)}$. Vậy $a + b = {ans}$."
        )
        return build_part4_blank(4, 24, prompt, ans, "", exp, decimals=0)

    elif variant == 2:
        # 2-day Markov chain: Day 1 is state S1; P(S1 next | S1) = p, P(S1 next | S2) = q -> P(Day 3 is S1) = p^2 + (1-p)*q
        scenarios = [
            ("trời mưa", "trời nắng", Fraction(7, 10), Fraction(2, 10)),
            ("trời mưa", "trời nắng", Fraction(6, 10), Fraction(3, 10)),
            ("đi làm bằng xe buýt", "đi xe máy", Fraction(8, 10), Fraction(3, 10)),
            ("ăn trưa tại căng tin", "mang cơm nhà", Fraction(7, 10), Fraction(4, 10)),
            ("tập chạy buổi sáng", "nghỉ tập", Fraction(8, 10), Fraction(4, 10)),
            ("thắng trận đấu", "thua trận đấu", Fraction(6, 10), Fraction(2, 10)),
            ("uống cà phê sáng", "uống trà xanh", Fraction(75, 100), Fraction(25, 100)),
            ("đi học bằng xe đạp", "đi xe buýt", Fraction(65, 100), Fraction(35, 100)),
            ("máy chủ hoạt động bình thường", "máy chủ quá tải", Fraction(9, 10), Fraction(4, 10)),
            ("trời có sương mù", "trời quang đãng", Fraction(5, 10), Fraction(2, 10)),
            ("chọn thực đơn chay", "chọn thực đơn mặn", Fraction(4, 10), Fraction(3, 10)),
            ("ôn Toán buổi tối", "ôn môn khác", Fraction(7, 10), Fraction(5, 10)),
        ]
        s1_txt, s2_txt, p, q = _pick_unique(scenarios, occ, salt)
        p_day3 = p * p + (1 - p) * q
        prompt = (
            f"Theo thống kê thói quen hằng ngày (mô hình chuỗi Markov): nếu hôm nay {s1_txt} thì xác suất ngày mai tiếp tục {s1_txt} "
            f"là ${fmt_tex(float(p), 2)}$; còn nếu hôm nay {s2_txt} thì xác suất ngày mai {s1_txt} là ${fmt_tex(float(q), 2)}$. "
            f"Biết ngày thứ nhất {s1_txt}, tính xác suất để đến ngày thứ ba sự kiện \"{s1_txt}\" xảy ra "
            f"(làm tròn kết quả đến hàng phần trăm)."
        )
        exp = (
            f"Ngày thứ $2$: $P(A_2) = {fmt_tex(float(p), 2)}$ và $P(\\overline{{A}}_2) = {fmt_tex(float(1 - p), 2)}$. "
            f"Theo công thức xác suất toàn phần cho ngày thứ $3$: "
            f"$P(A_3) = P(A_2)P(A_3\\mid A_2) + P(\\overline{{A}}_2)P(A_3\\mid\\overline{{A}}_2) = {fmt_tex(float(p), 2)}^2 + {fmt_tex(float(1 - p), 2)}\\cdot {fmt_tex(float(q), 2)} = {fmt_frac(p_day3)} \\approx {fmt_tex(float(p_day3), 2)}$."
        )
        return build_part4_blank(4, 24, prompt, float(p_day3), "", exp, decimals=2)

    elif variant == 3:
        # Combinatorics: draw k balls from (r red, b blue, y yellow), find P(EXACTLY 2 colors) rounded to 2 decimals
        params = [
            (4, 3, 3, 3), (5, 4, 3, 3), (4, 4, 4, 3), (5, 3, 2, 3),
            (6, 4, 2, 3), (4, 3, 3, 4), (5, 4, 3, 4), (4, 4, 3, 4),
            (6, 3, 3, 3), (5, 5, 2, 3), (3, 4, 5, 4), (6, 4, 4, 3),
        ]
        r, b, y, k = _pick_unique(params, occ, salt)
        tot = math.comb(r + b + y, k)
        c_rb = math.comb(r + b, k) - math.comb(r, k) - math.comb(b, k)
        c_ry = math.comb(r + y, k) - math.comb(r, k) - math.comb(y, k)
        c_by = math.comb(b + y, k) - math.comb(b, k) - math.comb(y, k)
        fav = c_rb + c_ry + c_by
        prob = Fraction(fav, tot)
        prompt = (
            f"Một hộp đựng ${r}$ bi đỏ, ${b}$ bi xanh và ${y}$ bi vàng. Lấy ngẫu nhiên đồng thời ${k}$ viên bi từ hộp. "
            f"Tính xác suất để ${k}$ viên bi lấy ra có **đúng $2$ màu** (làm tròn kết quả đến hàng phần trăm)."
        )
        exp = (
            f"Số phần tử không gian mẫu: $n(\\Omega) = C_{{{r + b + y}}}^{{{k}}} = {tot}$. "
            f"Số cách chọn đúng $2$ màu là: "
            f"$(C_{{{r + b}}}^{{{k}}} - C_{{{r}}}^{{{k}}} - C_{{{b}}}^{{{k}}}) + (C_{{{r + y}}}^{{{k}}} - C_{{{r}}}^{{{k}}} - C_{{{y}}}^{{{k}}}) + (C_{{{b + y}}}^{{{k}}} - C_{{{b}}}^{{{k}}} - C_{{{y}}}^{{{k}}}) = {c_rb} + {c_ry} + {c_by} = {fav}$. "
            f"Xác suất cần tìm: $P = \\frac{{{fav}}}{{{tot}}} = {fmt_frac(prob)} \\approx {fmt_tex(float(prob), 2)}$."
        )
        return build_part4_blank(4, 24, prompt, float(prob), "", exp, decimals=2)

    else:
        # Discrete probability distribution table (`tables`): find missing m (with 2m and m) and compute E(X)
        scenarios = [
            ("số sản phẩm lỗi trong một lô kiểm tra", [0, 1, 2, 3], Fraction(4, 10), Fraction(3, 10)),
            ("số cuộc gọi tư vấn trong $10$ phút", [1, 2, 3, 4], Fraction(2, 10), Fraction(2, 10)),
            ("số khách đặt bàn mới mỗi giờ", [0, 1, 2, 3], Fraction(25, 100), Fraction(15, 100)),
            ("số bàn thắng ghi được trong một trận đấu", [0, 1, 2, 3], Fraction(3, 10), Fraction(1, 10)),
            ("số cuốn sách sinh viên mượn mỗi lượt", [1, 2, 3, 4], Fraction(35, 100), Fraction(2, 10)),
            ("số lần bảo trì máy móc trong một quý", [0, 1, 2, 3], Fraction(5, 10), Fraction(2, 10)),
            ("số đơn hàng giao hỏa tốc trong $1$ giờ", [2, 3, 4, 5], Fraction(15, 100), Fraction(25, 100)),
            ("số lỗi đánh máy trên một trang bản thảo", [0, 1, 2, 3], Fraction(45, 100), Fraction(25, 100)),
            ("số xe vào bãi gửi trong $5$ phút", [1, 2, 3, 4], Fraction(1, 10), Fraction(3, 10)),
            ("số gói combo khách mua tại rạp phim", [0, 1, 2, 3], Fraction(35, 100), Fraction(35, 100)),
            ("số lần bốc trúng thẻ thưởng trong $3$ lượt", [0, 1, 2, 3], Fraction(2, 10), Fraction(5, 10)),
            ("số câu hỏi học sinh gửi lên diễn đàn mỗi ngày", [1, 2, 3, 4], Fraction(25, 100), Fraction(3, 10)),
        ]
        rv_desc, xs, p1, p2 = _pick_unique(scenarios, occ, salt)
        rem = 1 - p1 - p2  # 3*m = rem => m = rem / 3
        m = rem / 3
        probs = [p1, p2, 2 * m, m]
        exp_val = sum(Fraction(xs[i], 1) * probs[i] for i in range(4))
        tbl = make_table(
            f"Bảng phân bố xác suất của biến ngẫu nhiên rời rạc X",
            ["$X$"] + [f"${x}$" for x in xs],
            [["$P(X = x_i)$", f"${fmt_tex(float(p1), 2)}$", f"${fmt_tex(float(p2), 2)}$", "$2m$", "$m$"]],
        )
        prompt = (
            f"Gọi $X$ là biến ngẫu nhiên rời rạc biểu thị {rv_desc} có bảng phân bố xác suất bên dưới (với $m > 0$ là hằng số). "
            f"Tính kỳ vọng $E(X)$ của biến ngẫu nhiên $X$ (làm tròn kết quả đến hàng phần trăm)."
        )
        exp = (
            f"Vì tổng các xác suất bằng $1$ nên ${fmt_tex(float(p1), 2)} + {fmt_tex(float(p2), 2)} + 2m + m = 1 \\Leftrightarrow 3m = {fmt_frac(rem)} \\Leftrightarrow m = {fmt_frac(m)}$. "
            f"Kỳ vọng $E(X) = \\sum x_i p_i = {fmt_frac(exp_val)} \\approx {fmt_tex(float(exp_val), 2)}$."
        )
        return build_part4_blank(4, 24, prompt, float(exp_val), "", exp, decimals=2, tables=[tbl])


# ---------------------------------------------------------------------------
# Câu 25 (5 dạng): Máy bay hạ cánh (Oxy) / Radar–UAV gần nhất / Cực trị MA+MB /
#                  Góc nghiêng đáy bể cá lập phương / d_max từ A đến đường thẳng quay quanh M
# ---------------------------------------------------------------------------
def gen_q25_oxyz_real_app(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 101 + 2505 + variant * 113

    if variant == 0:
        # Airplane descending along line AB to (Oxy): z=0 at C(cx, cy, 0) with exact Pythagorean OC!
        # Construct: C = (cx, cy, 0), direction u = (ux, uy, -uz) with uz > 0; B = C - k1*u, A = C - k2*u
        presets = [
            ((6, 8, 0), (1, 2, -1), 3, 6),       # OC = 10
            ((3, 4, 0), (1, -1, -1), 2, 5),      # OC = 5
            ((5, 12, 0), (2, 1, -1), 2, 4),      # OC = 13
            ((8, 15, 0), (1, 3, -1), 3, 6),      # OC = 17
            ((9, 12, 0), (2, -1, -1), 2, 5),     # OC = 15
            ((7, 24, 0), (1, 2, -2), 2, 4),      # OC = 25
            ((-6, 8, 0), (-1, 2, -1), 3, 6),     # OC = 10
            ((12, 16, 0), (3, 1, -1), 2, 5),     # OC = 20
            ((-5, 12, 0), (-2, 1, -1), 3, 6),    # OC = 13
            ((15, 8, 0), (2, -1, -1), 2, 4),     # OC = 17
            ((12, 5, 0), (1, -2, -1), 3, 6),     # OC = 13
            ((8, 6, 0), (2, 1, -2), 2, 5),       # OC = 10
        ]
        C, u, k1, k2 = _pick_unique(presets, occ, salt)
        B = (C[0] - k1 * u[0], C[1] - k1 * u[1], C[2] - k1 * u[2])
        A = (C[0] - k2 * u[0], C[1] - k2 * u[1], C[2] - k2 * u[2])
        oc = int(round(math.hypot(C[0], C[1])))
        assert oc * oc == C[0] ** 2 + C[1] ** 2
        prompt = (
            f"Trong không gian $Oxyz$ (đơn vị trên mỗi trục là kilômét), mặt phẳng $(Oxy)$ trùng với mặt đất "
            f"và đài kiểm soát không lưu đặt tại gốc tọa độ $O(0; 0; 0)$. Một máy bay đang hạ cánh theo quỹ đạo thẳng: "
            f"lúc $t_1$ máy bay ở vị trí $A{fmt_coord(*A)}$, lúc $t_2$ máy bay ở vị trí $B{fmt_coord(*B)}$. "
            f"Giả sử máy bay giữ nguyên đường bay thẳng cho đến khi chạm đường băng tại điểm $C \\in (Oxy)$. "
            f"Tính khoảng cách từ điểm chạm đất $C$ đến đài kiểm soát không lưu $O$ (đơn vị: $\\text{{km}}$)."
        )
        exp = (
            f"Đường bay $AB$ đi qua $A{fmt_coord(*A)}$ có VTCP cùng phương $\\vec{{u}} = {fmt_coord(*u)}$: "
            f"${fmt_line_param(A, u)}$. Cho $z = 0$ tìm được tham số $t = {k2}$, suy ra điểm chạm đất $C{fmt_coord(*C)}$. "
            f"Khoảng cách $OC = \\sqrt{{({C[0]})^2 + ({C[1]})^2}} = {oc}\\text{{ km}}$."
        )
        return build_part4_blank(5, 25, prompt, oc, "km", exp, decimals=0)

    elif variant == 1:
        # Closest distance from radar O(0,0,0) to UAV moving along M(t) = P0 + t*v
        # Choose orthogonal P_min and v with |P_min| exact integer and z > 0 at t=0 and t=t_min!
        presets = [
            ((2, 2, 1), (-1, 2, -2), 2),     # |P_min|=3, dot=0, P0=(4,-2,5)
            ((2, 1, 2), (2, -2, -1), 2),     # |P_min|=3, dot=0, P0=(-2,5,4)
            ((0, 3, 4), (1, 0, 0), 3),       # |P_min|=5, dot=0, P0=(-3,3,4)
            ((3, 0, 4), (0, 2, 0), 2),       # |P_min|=5, dot=0, P0=(3,-4,4)
            ((4, 3, 0), (0, 0, -1), 5),      # wait z=0 at P_min -> keep z>0!
            ((2, 3, 6), (3, -2, 0), 2),      # |P_min|=7, dot=0, P0=(-4,7,6)
            ((1, 4, 8), (4, -1, 0), 2),      # |P_min|=9, dot=0, P0=(-7,6,8)
            ((4, 4, 7), (1, -1, 0), 3),      # |P_min|=9, dot=0, P0=(1,7,7)
            ((2, 6, 9), (3, -1, 0), 2),      # |P_min|=11, dot=0, P0=(-4,8,9)
            ((3, 4, 12), (4, -3, 0), 1),     # |P_min|=13, dot=0, P0=(-1,7,12)
            ((4, 2, 4), (1, -2, 0), 3),      # |P_min|=6, dot=0, P0=(1,8,4)
            ((6, 2, 3), (1, -3, 0), 2),      # |P_min|=7, dot=0, P0=(4,8,3)
            ((3, 6, 2), (2, -1, 0), 3),      # |P_min|=7, dot=0, P0=(-3,9,2)
        ]
        # Filter out z=0 case cleanly: use 12 strictly z>0 presets
        clean_presets = [p for p in presets if p[0][2] > 0]
        P_min, vel, t_min = _pick_unique(clean_presets, occ, salt)
        assert P_min[0] * vel[0] + P_min[1] * vel[1] + P_min[2] * vel[2] == 0
        P0 = (P_min[0] - t_min * vel[0], P_min[1] - t_min * vel[1], P_min[2] - t_min * vel[2])
        d_min = int(round(math.sqrt(P_min[0] ** 2 + P_min[1] ** 2 + P_min[2] ** 2)))
        assert d_min * d_min == P_min[0] ** 2 + P_min[1] ** 2 + P_min[2] ** 2
        v_sq = vel[0] ** 2 + vel[1] ** 2 + vel[2] ** 2

        prompt = (
            f"Trong không gian $Oxyz$ (đơn vị: $\\text{{km}}$), một trạm radar đặt tại gốc tọa độ $O(0; 0; 0)$. "
            f"Một thiết bị bay không người lái (UAV) chuyển động thẳng đều theo phương trình tọa độ (với $t \\ge 0$ tính bằng phút):\n"
            f"$${fmt_line_param(P0, vel)}$$\n"
            f"Tính khoảng cách ngắn nhất từ trạm radar $O$ đến UAV trong suốt quá trình bay (đơn vị: $\\text{{km}}$)."
        )
        exp = (
            f"Tại thời điểm $t$, $OM^2(t) = {v_sq}(t - {t_min})^2 + {d_min * d_min} \\ge {d_min * d_min}$. "
            f"Dấu bằng xảy ra tại $t = {t_min}$ phút (vị trí $M{fmt_coord(*P_min)}$). "
            f"Vậy khoảng cách ngắn nhất là $OM_{{\\min}} = {d_min}\\text{{ km}}$."
        )
        return build_part4_blank(5, 25, prompt, d_min, "km", exp, decimals=0)

    elif variant == 2:
        # Minimum of MA + MB with M on (Oxy), A and B on same side z > 0 -> A'B exact integer!
        presets = [
            ((1, 2, 3), (4, 6, 9)),     # A'B = (3, 4, 12) -> 13
            ((2, -1, 2), (4, 2, 4)),    # A'B = (2, 3, 6) -> 7
            ((1, 1, 3), (2, 5, 5)),     # A'B = (1, 4, 8) -> 9
            ((-1, 2, 4), (3, 6, 3)),    # A'B = (4, 4, 7) -> 9
            ((0, 1, 5), (2, 7, 4)),     # A'B = (2, 6, 9) -> 11
            ((3, -2, 3), (9, 4, 4)),    # A'B = (6, 6, 7) -> 11
            ((1, -1, 5), (3, 9, 6)),    # A'B = (2, 10, 11) -> 15
            ((2, 3, 2), (6, 3, 1)),     # A'B = (4, 0, 3) -> 5
            ((-2, 1, 4), (4, 9, 6)),    # A'B = (6, 8, 10)? Wait 36+64+100=200 no! Let's fix!
            ((1, 0, 6), (5, 3, 6)),     # A'B = (4, 3, 12) -> 13
            ((0, -2, 2), (6, 0, 1)),    # A'B = (6, 2, 3) -> 7
            ((-1, 3, 5), (7, 4, 4)),    # A'B = (8, 1, 9)? 64+1+81=146 no! Let's replace!
        ]
        # Build strictly verified Pythagorean presets!
        verified_presets = [
            ((1, 2, 3), (4, 6, 9)),     # (3, 4, 12) -> 13
            ((2, -1, 2), (4, 2, 4)),    # (2, 3, 6) -> 7
            ((1, 1, 3), (2, 5, 5)),     # (1, 4, 8) -> 9
            ((-1, 2, 4), (3, 6, 3)),    # (4, 4, 7) -> 9
            ((0, 1, 5), (2, 7, 4)),     # (2, 6, 9) -> 11
            ((3, -2, 3), (9, 4, 4)),    # (6, 6, 7) -> 11
            ((1, -1, 5), (3, 9, 6)),    # (2, 10, 11) -> 15
            ((2, 3, 2), (6, 3, 1)),     # (4, 0, 3) -> 5
            ((1, 0, 6), (5, 3, 6)),     # (4, 3, 12) -> 13
            ((0, -2, 2), (6, 0, 1)),    # (6, 2, 3) -> 7
            ((-2, 1, 3), (4, 4, 3)),    # (6, 3, 6) -> 9
            ((2, -3, 4), (5, 9, 0)),    # wait zB must be > 0 -> ((2,-3,4), (5, 1, 8)) -> (3, 4, 12) -> 13
        ]
        verified_presets[-1] = ((2, -3, 4), (5, 1, 8))
        A, B = _pick_unique(verified_presets, occ, salt)
        Ap = (A[0], A[1], -A[2])
        dx, dy, dz = B[0] - Ap[0], B[1] - Ap[1], B[2] - Ap[2]
        dist_sq = dx * dx + dy * dy + dz * dz
        ans = int(round(math.sqrt(dist_sq)))
        assert ans * ans == dist_sq and A[2] > 0 and B[2] > 0
        prompt = (
            f"Trong không gian $Oxyz$ (đơn vị: mét), người ta đặt hai trạm cảm biến tại hai điểm "
            f"$A{fmt_coord(*A)}$ và $B{fmt_coord(*B)}$ ở phía trên mặt sàn phẳng trùng với mặt phẳng $(Oxy)$. "
            f"Cần lắp một bộ phát tín hiệu $M$ nằm trên mặt sàn $(Oxy)$ sao cho tổng chiều dài dây dẫn $MA + MB$ nhỏ nhất. "
            f"Tính tổng chiều dài dây dẫn nhỏ nhất đó (đơn vị: $\\text{{m}}$)."
        )
        exp = (
            f"Vì $z_A = {A[2]} > 0$ và $z_B = {B[2]} > 0$ nên $A, B$ nằm cùng phía với $(Oxy)$. "
            f"Lấy $A'{fmt_coord(*Ap)}$ đối xứng với $A$ qua $(Oxy)$, khi đó $MA + MB = MA' + MB \\ge A'B$. "
            f"Ta có $\\overrightarrow{{A'B}} = {fmt_coord(dx, dy, dz)} \\Rightarrow A'B = \\sqrt{{{dist_sq}}} = {ans}\\text{{ m}}$."
        )
        return build_part4_blank(5, 25, prompt, ans, "m", exp, decimals=0)

    elif variant == 3:
        # Tilted cubic fish tank in Oxyz: water surface cuts axes at E(p,0,0), F(0,q,0), K(0,0,r)
        # Angle alpha between water surface (horizontal) and tank bottom (Oxy):
        # cos(alpha) = (p*q) / sqrt((q*r)^2 + (p*r)^2 + (p*q)^2)
        params = [
            (40, 40, 40, 20), (40, 40, 40, 30), (50, 50, 50, 25), (60, 60, 60, 30),
            (60, 60, 60, 40), (40, 40, 30, 20), (50, 50, 40, 30), (60, 50, 60, 30),
            (40, 30, 40, 24), (50, 40, 50, 20), (60, 60, 45, 36), (48, 48, 48, 24),
        ]
        a, p, q, r = _pick_unique(params, occ, salt)
        nx, ny, nz = q * r, p * r, p * q
        norm_n = math.sqrt(nx * nx + ny * ny + nz * nz)
        cos_a = nz / norm_n
        deg = math.degrees(math.acos(cos_a))
        prompt = (
            f"Một bể cá cảnh bằng kính hình lập phương cạnh ${a}\\text{{ cm}}$ đặt trong hệ trục tọa độ $Oxyz$ "
            f"(đơn vị: cm) sao cho đáy bể nằm trong mặt phẳng $(Oxy)$ và ba cạnh xuất phát từ gốc $O$ lần lượt nằm trên "
            f"các tia $Ox, Oy, Oz$. Khi nghiêng nhẹ bể cá sao cho mặt thoáng nước phẳng cắt các cạnh nằm trên $Ox, Oy, Oz$ "
            f"lần lượt tại $E({p}; 0; 0)$, $F(0; {q}; 0)$ và $K(0; 0; {r})$. "
            f"Tính góc nghiêng $\\alpha$ giữa mặt đáy bể $(Oxy)$ và mặt thoáng nước $(EFK)$ theo đơn vị độ (làm tròn đến hàng phần chục)."
        )
        exp = (
            f"Mặt phẳng mặt nước $(EFK)$ có phương trình đoạn chắn $\\frac{{x}}{{{p}}} + \\frac{{y}}{{{q}}} + \\frac{{z}}{{{r}}} = 1$, "
            f"nhận vectơ pháp tuyến $\\vec{{n}} = \\left(\\frac{{1}}{{{p}}}; \\frac{{1}}{{{q}}}; \\frac{{1}}{{{r}}}\\right)$. "
            f"Mặt đáy $(Oxy)$ có VTPT $\\vec{{k}} = (0; 0; 1)$, suy ra "
            f"$\\cos\\alpha = \\frac{{|\\vec{{n}}\\cdot\\vec{{k}}|}}{{|\\vec{{n}}|\\cdot|\\vec{{k}}|}} \\approx {fmt_tex(cos_a, 4)} \\Rightarrow \\alpha \\approx {fmt_tex(deg, 1)}^\\circ$."
        )
        return build_part4_blank(5, 25, prompt, deg, "độ", exp, decimals=1)

    else:
        # Max distance from point A to a line Delta passing through fixed M in plane (P): d_max = AM!
        # Construct M in (P), A = M + v_am where |v_am| is exact integer and v_am is NOT parallel to n_p!
        presets = [
            ((1, 2, -1), (2, 3, 6), (1, 1, 1)),      # AM = 7
            ((0, -1, 2), (1, 4, 8), (2, -1, 2)),     # AM = 9
            ((2, 1, 0), (3, 4, 12), (1, -2, 1)),     # AM = 13
            ((-1, 0, 3), (2, 6, 9), (1, 2, -1)),     # AM = 11
            ((3, -2, 1), (4, 4, 7), (2, 1, -2)),     # AM = 9
            ((1, 3, -2), (6, 6, 7), (1, -1, 2)),     # AM = 11
            ((0, 2, 1), (2, 10, 11), (1, 2, 2)),     # AM = 15
            ((-2, 1, 2), (6, 2, 3), (2, -2, 1)),     # AM = 7
            ((2, -1, 3), (4, 3, 12), (1, 1, -2)),    # AM = 13
            ((1, 1, 1), (8, 4, 1), (2, 1, 1)),       # AM = 9
            ((-1, 2, 0), (3, 6, 6), (1, -2, 2)),     # AM = 9
            ((3, 0, -1), (2, 2, 1), (1, 2, -1)),     # AM = 3? Make bigger: (6, 3, 6) -> 9, or (4, 12, 3) -> 13!
        ]
        presets[-1] = ((3, 0, -1), (4, 12, 3), (1, 2, -1))
        M, v_am, n_p = _pick_unique(presets, occ, salt)
        A = (M[0] + v_am[0], M[1] + v_am[1], M[2] + v_am[2])
        d_p = -(n_p[0] * M[0] + n_p[1] * M[1] + n_p[2] * M[2])
        plane_tex = fmt_plane(n_p[0], n_p[1], n_p[2], d_p)
        am_sq = v_am[0] ** 2 + v_am[1] ** 2 + v_am[2] ** 2
        ans = int(round(math.sqrt(am_sq)))
        assert ans * ans == am_sq
        # Verify A is NOT on plane (P)
        assert n_p[0] * A[0] + n_p[1] * A[1] + n_p[2] * A[2] + d_p != 0

        prompt = (
            f"Trong không gian $Oxyz$, cho mặt phẳng $(P): {plane_tex}$, điểm cố định $M{fmt_coord(*M)} \\in (P)$ "
            f"và điểm $A{fmt_coord(*A)}$. Xét đường thẳng $\\Delta$ thay đổi luôn đi qua $M$ và nằm trong mặt phẳng $(P)$. "
            f"Tính khoảng cách lớn nhất từ điểm $A$ đến đường thẳng $\\Delta$."
        )
        exp = (
            f"Gọi $K$ là hình chiếu vuông góc của $A$ lên $\\Delta$. Vì $M \\in \\Delta$ nên $d(A, \\Delta) = AK \\le AM$. "
            f"Dấu bằng xảy ra khi và chỉ khi $K \\equiv M$, tức là $\\Delta \\perp AM$ trong mặt phẳng $(P)$ (luôn tồn tại theo VTCP $\\vec{{u}}_\\Delta = [\\overrightarrow{{MA}}, \\vec{{n}}_P]$). "
            f"Vậy $d_{{\\max}}(A, \\Delta) = AM = \\sqrt{{{v_am[0]}^2 + {v_am[1]}^2 + {v_am[2]}^2}} = {ans}$."
        )
        return build_part4_blank(5, 25, prompt, ans, "", exp, decimals=0)


def generate_part4(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
) -> List[Dict[str, Any]]:
    """Generate the Part 4 short-answer container with 5 blanks (Q21–Q25)."""
    blanks = [
        gen_q21_exp_log(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
        gen_q22_parabola_integral(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
        gen_q23_optimization(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
        gen_q24_prob_bayes_comb(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
        gen_q25_oxyz_real_app(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
    ]
    group = build_part4_group(
        code=f"toan4_e{exam_num:03d}_01",
        group_id=f"{exam_id}-p4",
        exam_id=exam_id,
        blanks=blanks,
    )
    return [group]
