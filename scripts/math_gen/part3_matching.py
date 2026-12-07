"""Part 3 (Questions 16–20, Matching 4×6) generators for V-SAT Math (GDPT 2018).

Expanded for 50-exam diversity: every slot Q16–Q20 has 4–5 distinct sub-templates,
deterministic non-repeating parameter pools, and strictly unique 6 right-column options (A–F).
"""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Sequence, Tuple

from . import svg_plotter
from .utils import (
    build_part3_item,
    fmt_coord,
    fmt_frac,
    fmt_line_param,
    fmt_plane,
    fmt_poly,
    fmt_sqrt_exact,
    fmt_tex,
)


def _asset_url(filename: str) -> str:
    return f"/exams/toan/assets/{filename}"


def _pick_unique(pool: Sequence[Any], occ: int, salt: int) -> Any:
    order = list(range(len(pool)))
    random.Random(salt).shuffle(order)
    return pool[order[occ % len(order)]]


# ---------------------------------------------------------------------------
# Câu 16 (5 dạng — kèm SVG): Miền diện tích S1,S2,S3 / BBT phân thức /
#                            Đồ thị bậc 3 / Hàm tiệm cận xiên / Tương giao f(x)&g(x)
# ---------------------------------------------------------------------------
def gen_q16_graph_integral_match(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan3_e{exam_num:03d}_01"
    item_id = f"{exam_id}-p3-q16"
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 59 + 1601 + variant * 73

    if variant == 0:
        # Integral regions S1 (above Ox on [-2, 0]), S2 (below Ox on [0, 2]), S3 (above Ox on [2, 3])
        params = [
            (7, 4, 2), (8, 5, 2), (9, 4, 3), (10, 6, 3), (11, 5, 2), (12, 7, 3),
            (8, 3, 2), (9, 5, 3), (10, 4, 3), (11, 6, 2), (12, 5, 4), (13, 6, 4),
        ]
        s1, s2, s3 = _pick_unique(params, occ, salt)
        f_fn = lambda x: -0.22 * (x + 2.0) * x * (x - 2.0) * (x - 3.0)
        svg_name = f"int-s123-{code}.svg"
        svg_plotter.plot_integral_regions(
            f_func=f_fn, g_func=None,
            bounds=[-2.0, 0.0, 2.0, 3.0],
            region_labels=["S₁", "S₂", "S₃"],
            x_range=(-2.6, 3.6), y_range=(-3.2, 3.5),
            x_ticks=[-2, 0, 2, 3], y_ticks=[-2, 0, 2],
            f_label="y = f(x)",
            title="Đồ thị y = f(x) và các miền diện tích S₁, S₂, S₃",
            out_path=str(assets_dir / svg_name),
        )
        i_m2_2 = s1 - s2
        i_0_3 = -s2 + s3
        i_m2_3 = s1 - s2 + s3
        i_abs = s1 + s2 + s3
        assert len({i_m2_2, i_0_3, i_m2_3, i_abs}) == 4

        instruction = (
            f"Cho hàm số $y = f(x)$ liên tục trên $[-2; 3]$ có đồ thị như hình vẽ. "
            f"Biết diện tích các miền tô sọc lần lượt là $S_1 = {s1}$, $S_2 = {s2}$, $S_3 = {s3}$. "
            f"Hãy ghép mỗi tích phân ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            ("$\\int_{-2}^{2} f(x)\\,\\mathrm{d}x$", f"${i_m2_2}$", f"Trên $[-2; 0]$ đồ thị nằm trên $Ox$ ($+S_1$), trên $[0; 2]$ nằm dưới $Ox$ ($-S_2$), nên $\\int_{{-2}}^2 f(x)\\,\\mathrm{{d}}x = S_1 - S_2 = {i_m2_2}$."),
            ("$\\int_{0}^{3} f(x)\\,\\mathrm{d}x$", f"${i_0_3}$", f"Trên $[0; 2]$ nằm dưới $Ox$ ($-S_2$), trên $[2; 3]$ nằm trên $Ox$ ($+S_3$), nên $\\int_0^3 f(x)\\,\\mathrm{{d}}x = -S_2 + S_3 = {i_0_3}$."),
            ("$\\int_{-2}^{3} f(x)\\,\\mathrm{d}x$", f"${i_m2_3}$", f"$\\int_{{-2}}^3 f(x)\\,\\mathrm{{d}}x = S_1 - S_2 + S_3 = {i_m2_3}$."),
            ("$\\int_{-2}^{3} |f(x)|\\,\\mathrm{d}x$", f"${i_abs}$", f"Tích phân của $|f(x)|$ bằng tổng diện tích hình học $S_1 + S_2 + S_3 = {i_abs}$."),
        ]
        used = {i_m2_2, i_0_3, i_m2_3, i_abs}
        cands = [s1 + s2 - s3, -s1 + s2 - s3, s1 + s3, s2 + s3, -(s1 + s2 + s3), s1 - s3]
        picked_d = []
        for v in cands:
            if v not in used and v not in picked_d:
                picked_d.append(v)
            if len(picked_d) == 2:
                break
        distractors = [
            (f"${picked_d[0]}$", "nhầm dấu tích phân trên miền nằm dưới trục $Ox$"),
            (f"${picked_d[1]}$", "cộng/trừ thiếu một miền diện tích"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 16, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Các miền diện tích $S_1 = {s1}$, $S_2 = {s2}$, $S_3 = {s3}$ giới hạn bởi $y = f(x)$ và trục $Ox$.",
        )

    elif variant == 1:
        # Rational 2/1 BBT with vertical asymptote "||"
        # y = x + b0 + r^2 / (x - x0): x_cd = x0 - r (y_cd = x0 + b0 - 2r), x_ct = x0 + r (y_ct = x0 + b0 + 2r)
        params = [
            (1, 1, 2), (2, 0, 2), (-1, 2, 2), (0, 1, 2),
            (1, -1, 2), (2, 1, 1), (-1, 1, 1), (3, -1, 2),
            (1, 2, 1), (-2, 2, 2), (0, -1, 2), (2, -2, 2),
        ]
        x0, b0, r = _pick_unique(params, occ, salt)
        x_cd = x0 - r
        y_cd = x0 + b0 - 2 * r
        x_ct = x0 + r
        y_ct = x0 + b0 + 2 * r
        m_gap = x0 + b0  # strictly between y_cd and y_ct -> 0 solutions!
        svg_name = f"bbt-rat-{code}.svg"
        svg_plotter.plot_variation_table(
            x_nodes=["−∞", str(x_cd), str(x0), str(x_ct), "+∞"],
            fp_markers=["0", "||", "0"],
            fp_signs=["+", "-", "-", "+"],
            f_nodes=[
                {"val": "−∞", "pos": "bot"},
                {"val": str(y_cd), "pos": "top"},
                {"asym": "1", "left": "−∞", "left_pos": "bot", "right": "+∞", "right_pos": "top"},
                {"val": str(y_ct), "pos": "bot"},
                {"val": "+∞", "pos": "top"},
            ],
            title="Bảng biến thiên của hàm số y = f(x)",
            out_path=str(assets_dir / svg_name),
        )
        instruction = (
            f"Quan sát bảng biến thiên của hàm phân thức $y = f(x)$ (xác định trên $\\mathbb{{R}} \\setminus \\{{{x0}\\}}$) "
            f"dưới đây và ghép mỗi yếu tố ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Đường tiệm cận đứng của đồ thị hàm số", f"$x = {x0}$", f"Tại $x = {x0}$ có vạch không xác định `||` với các giới hạn một bên là $\\pm\\infty$."),
            ("Điểm cực đại và giá trị cực đại của hàm số", f"$x_{{\\text{{CĐ}}}} = {x_cd};\\ y_{{\\text{{CĐ}}}} = {y_cd}$", f"$f'(x)$ đổi dấu từ $+$ sang $-$ qua $x = {x_cd}$ nên $y_{{\\text{{CĐ}}}} = {y_cd}$."),
            ("Giá trị cực tiểu của hàm số", f"$y_{{\\text{{CT}}}} = {y_ct}$", f"$f'(x)$ đổi dấu từ $-$ sang $+$ qua $x = {x_ct}$ nên $y_{{\\text{{CT}}}} = {y_ct}$."),
            (f"Số nghiệm thực của phương trình $f(x) = {m_gap}$", "$0$ nghiệm", f"Vì ${y_cd} < {m_gap} < {y_ct}$, đường thẳng $y = {m_gap}$ nằm hoàn toàn trong khoảng trống giữa hai nhánh đồ thị nên không cắt đồ thị."),
        ]
        distractors = [
            ("$2$ nghiệm", f"chỉ xảy ra khi $m < {y_cd}$ hoặc $m > {y_ct}$"),
            (f"$x = {x_cd}$", "là điểm cực đại, không phải tiệm cận đứng"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 16, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption="Bảng biến thiên của hàm phân thức $y = f(x)$.",
        )

    elif variant == 2:
        # Cubic graph y = f(x) SVG
        params = [
            (1, -1, 1), (1, 0, 2), (1, -1, 2), (1, -2, 3),
            (1, 0, -1), (1, 1, -2), (1, -1, -1), (1, 0, 1),
            (1, -2, 1), (1, 1, 0), (1, -1, 3), (1, 0, -2),
        ]
        s, x1, d_c = _pick_unique(params, occ, salt)
        x2 = x1 + 2
        b_c = -3 * s * (x1 + 1)
        c_c = 3 * s * x1 * x2
        f_fn = lambda x: s * (x ** 3) + b_c * (x ** 2) + c_c * x + d_c
        y1, y2 = f_fn(x1), f_fn(x2)
        svg_name = f"cubic-match-{code}.svg"
        svg_plotter.plot_cubic_or_derivative(
            func=f_fn,
            x_range=(x1 - 1.5, x2 + 1.5),
            y_range=(min(y1, y2) - 2.5, max(y1, y2) + 2.5),
            x_ticks=list(range(x1 - 1, x2 + 2)),
            y_ticks=[min(y1, y2) - 1, min(y1, y2), (y1 + y2) // 2, max(y1, y2), max(y1, y2) + 1],
            key_points=[(float(x1), float(y1), f"({x1}; {y1})"), (float(x2), float(y2), f"({x2}; {y2})")],
            curve_label="y = f(x)",
            title="Đồ thị hàm số bậc ba y = f(x)",
            out_path=str(assets_dir / svg_name),
        )
        instruction = (
            "Quan sát đồ thị hàm số bậc ba $y = f(x) = ax^3 + bx^2 + cx + d$ dưới đây và ghép mỗi yếu tố "
            "ở Cột I (1–4) với kết luận đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Khoảng nghịch biến của hàm số $y = f(x)$", f"$({x1}; {x2})$", f"Đồ thị đi xuống từ điểm cực đại $({x1}; {y1})$ đến điểm cực tiểu $({x2}; {y2})$."),
            ("Giá trị cực tiểu của hàm số $y = f(x)$", f"$y_{{\\text{{CT}}}} = {y2}$", f"Điểm cực tiểu của đồ thị là $({x2}; {y2})$ nên $y_{{\\text{{CT}}}} = {y2}$."),
            ("Hệ số tự do $d = f(0)$", f"$d = {d_c}$", f"Đồ thị cắt trục tung $Oy$ tại điểm $(0; {d_c})$ nên $d = {d_c}$."),
            ("Tập các giá trị $m$ để $f(x) = m$ có $3$ nghiệm phân biệt", f"${y2} < m < {y1}$", "Đường thẳng $y = m$ cắt đồ thị tại $3$ điểm phân biệt khi và chỉ khi $y_{\\text{CT}} < m < y_{\\text{CĐ}}$."),
        ]
        distractors = [
            (f"$m < {y2}$ hoặc $m > {y1}$", "khi đó phương trình $f(x) = m$ chỉ có $1$ nghiệm thực"),
            (f"$y_{{\\text{{CT}}}} = {y1}$", "nhầm giá trị cực tiểu với giá trị cực đại"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 16, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption="Đồ thị hàm số bậc ba $y = f(x)$ trên hệ trục $Oxy$.",
        )

    elif variant == 3:
        # Rational 2/1 with oblique asymptote SVG
        params = [
            (1, 2, 1), (-1, 1, 1), (2, -1, 1), (1, -1, 2),
            (-1, 2, 2), (2, 1, 2), (0, 2, 1), (-2, 1, 1),
            (1, 3, 1), (3, -2, 1), (-1, -1, 2), (2, 0, 2),
        ]
        x0, b0, r = _pick_unique(params, occ, salt)
        k = r * r
        num_b = b0 - x0
        num_c = k - b0 * x0
        x_cd, y_cd = x0 - r, x0 + b0 - 2 * r
        x_ct, y_ct = x0 + r, x0 + b0 + 2 * r
        iy = x0 + b0
        svg_name = f"rat-match-{code}.svg"
        svg_plotter.plot_rational_asymptotes(
            func=lambda x: x + b0 + k / (x - x0),
            v_asym=float(x0), oblique_m=1.0, oblique_b=float(b0),
            x_range=(x0 - 4.2, x0 + 4.2), y_range=(y_cd - 4.5, y_ct + 4.5),
            x_ticks=[x0 - 3, x0 - 2, x0 - 1, x0, x0 + 1, x0 + 2, x0 + 3],
            y_ticks=[y_cd - 2, y_cd, y_ct, y_ct + 2],
            curve_label="y = f(x)",
            asym_label=f"y = {fmt_poly([1, b0]).replace(' ', '')}",
            title="Đồ thị hàm phân thức có tiệm cận xiên",
            out_path=str(assets_dir / svg_name),
        )
        fn_tex = f"\\frac{{{fmt_poly([1, num_b, num_c])}}}{{{fmt_poly([1, -x0])}}}"
        asym_tex = fmt_poly([1, b0])
        wrong_asym = fmt_poly([1, b0 + 2])
        instruction = (
            f"Cho hàm số $y = f(x) = {fn_tex}$ có đồ thị $(C)$ như hình vẽ. "
            f"Ghép mỗi yếu tố hình học ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Phương trình đường tiệm cận đứng của $(C)$", f"$x = {x0}$", f"Mẫu số $x - {x0} = 0$ tại $x = {x0}$ (tử số khác $0$)."),
            ("Phương trình đường tiệm cận xiên của $(C)$", f"$y = {asym_tex}$", f"Chia đa thức thu được $f(x) = {asym_tex} + \\frac{{{k}}}{{{fmt_poly([1, -x0])}}}$, nên TCX là $y = {asym_tex}$."),
            ("Tọa độ tâm đối xứng $I$ của đồ thị $(C)$", f"$I{fmt_coord(x0, iy)}$", f"Tâm đối xứng là giao điểm của $x = {x0}$ và $y = {asym_tex}$, tức $I{fmt_coord(x0, iy)}$."),
            ("Điểm cực tiểu của đồ thị hàm số $(C)$", f"$M{fmt_coord(x_ct, y_ct)}$", f"Giải $f'(x) = 0$ thu được điểm cực tiểu tại $x = {x_ct}$, $y = {y_ct}$."),
        ]
        distractors = [
            (f"$y = {wrong_asym}$", "nhầm hệ số tự do của tiệm cận xiên"),
            (f"$M{fmt_coord(x_cd, y_cd)}$", "là điểm cực đại, không phải điểm cực tiểu"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 16, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Đồ thị hàm số $y = {fn_tex}$ và các đường tiệm cận.",
        )

    else:
        # Two intersecting curves f(x) and g(x) enclosing S1 (f > g on [a, b]) and S2 (f < g on [b, c])
        params = [
            (-1, 1, 3, 9, 4), (-2, 0, 2, 11, 4), (-1, 0, 2, 8, 3), (0, 2, 4, 10, 3),
            (-2, 1, 3, 12, 5), (-1, 2, 4, 7, 2), (0, 1, 3, 9, 5), (-2, 0, 3, 13, 5),
            (-1, 1, 4, 10, 4), (0, 2, 3, 7, 3), (-3, -1, 1, 8, 5), (-1, 0, 3, 12, 4),
        ]
        a, b, c, s1, s2 = _pick_unique(params, occ, salt)
        assert s1 > s2 > 0 and s1 != 2 * s2
        # Let g(x) = 0.25*x + 0.5, f(x) - g(x) = -scale*(x - a)*(x - b)*(x - c)
        # Check sign on (a, b): -(x-a)(+)(x-b)(-)(x-c)(-) = -(+)(-)(-) = NEGATIVE!
        # So use +scale*(x - a)*(x - b)*(x - c): on (a, b): (+)(-)(-) = POSITIVE (f > g -> S1)!
        # On (b, c): (+)(+)(-) = NEGATIVE (f < g -> S2)!
        g_fn = lambda x: 0.2 * x + 0.3
        raw_diff = lambda x: (x - a) * (x - b) * (x - c)
        max_d = max(abs(raw_diff(a + (c - a) * i / 40.0)) for i in range(41))
        sc = 2.0 / max(max_d, 1.0)
        f_fn = lambda x: g_fn(x) + sc * raw_diff(x)

        svg_name = f"two-curves-{code}.svg"
        svg_plotter.plot_integral_regions(
            f_func=f_fn, g_func=g_fn,
            bounds=[float(a), float(b), float(c)],
            region_labels=["S₁", "S₂"],
            x_range=(a - 0.8, c + 0.8), y_range=(-2.5, 3.2),
            x_ticks=[a, b, c], y_ticks=[-2, 0, 2],
            f_label="y = f(x)", g_label="y = g(x)",
            title="Hai đồ thị y = f(x) và y = g(x) cắt nhau",
            out_path=str(assets_dir / svg_name),
        )
        i_ab = s1
        i_bc = -s2
        i_ac = s1 - s2
        i_area = s1 + s2
        assert len({i_ab, i_bc, i_ac, i_area}) == 4

        instruction = (
            f"Cho hai hàm số $y = f(x)$ và $y = g(x)$ liên tục trên $[{a}; {c}]$ có đồ thị cắt nhau tại ba điểm "
            f"có hoành độ $x = {a}$, $x = {b}$ và $x = {c}$ như hình vẽ. Biết diện tích hai miền phẳng tô sọc là "
            f"$S_1 = {s1}$ và $S_2 = {s2}$. Ghép mỗi tích phân / diện tích ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            (f"$\\int_{{{a}}}^{{{b}}} [f(x) - g(x)]\\,\\mathrm{{d}}x$", f"${i_ab}$", f"Trên $[{a}; {b}]$, đồ thị $f(x)$ nằm phía trên $g(x)$ nên tích phân bằng $+S_1 = {i_ab}$."),
            (f"$\\int_{{{b}}}^{{{c}}} [f(x) - g(x)]\\,\\mathrm{{d}}x$", f"${i_bc}$", f"Trên $[{b}; {c}]$, đồ thị $f(x)$ nằm phía dưới $g(x)$ nên tích phân bằng $-S_2 = {i_bc}$."),
            (f"$\\int_{{{a}}}^{{{c}}} [f(x) - g(x)]\\,\\mathrm{{d}}x$", f"${i_ac}$", f"Tách cận tại $x = {b}$: $S_1 - S_2 = {s1} - {s2} = {i_ac}$."),
            ("Tổng diện tích phần hình phẳng giới hạn bởi hai đồ thị trên $[{a}; {c}]$".format(a=a, c=c), f"${i_area}$", f"Tổng diện tích bằng $\\int_{{{a}}}^{{{c}}} |f(x) - g(x)|\\,\\mathrm{{d}}x = S_1 + S_2 = {i_area}$."),
        ]
        used = {i_ab, i_bc, i_ac, i_area}
        cands = [s2 - s1, -(s1 + s2), s2, -s1, s1 + 2 * s2]
        picked_d = [v for v in cands if v not in used][:2]
        distractors = [
            (f"${picked_d[0]}$", "nhầm dấu giữa $f(x) - g(x)$ và $g(x) - f(x)$"),
            (f"${picked_d[1]}$", "nhầm giá trị tích phân với diện tích hình học"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 16, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Tương giao đồ thị $y = f(x)$ và $y = g(x)$ với diện tích $S_1 = {s1}$, $S_2 = {s2}$.",
        )


# ---------------------------------------------------------------------------
# Câu 17 (5 dạng — kèm SVG): Chóp vuông / Chóp chữ nhật / Chóp thoi /
#                            Chóp tam giác vuông / Lập phương & Tứ diện đều
# ---------------------------------------------------------------------------
def gen_q17_dihedral_solid(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan3_e{exam_num:03d}_02"
    item_id = f"{exam_id}-p3-q17"
    n_var = 5
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 61 + 1702 + variant * 79

    if variant == 0:
        # S.ABCD square base side a, SA = a*sqrt(3) or a
        params = [
            (2, "sqrt3"), (3, "equal"), (4, "sqrt3"), (5, "equal"),
            (6, "sqrt3"), (2, "equal"), (3, "sqrt3"), (4, "equal"),
            (5, "sqrt3"), (6, "equal"), (8, "sqrt3"), (9, "equal"),
        ]
        a, mode = _pick_unique(params, occ, salt)
        if mode == "sqrt3":
            sa_tex, sa_svg = f"{a}\\sqrt{{3}}", f"{a}√3"
            dihedral_cd = "$60^\\circ$"
            dihedral_cd_exp = f"Vì $CD \\perp (SAD)$ nên $[S, CD, A] = \\widehat{{SDA}}$. Có $\\tan\\widehat{{SDA}} = \\frac{{SA}}{{AD}} = \\sqrt{{3}} \\Rightarrow 60^\\circ$."
            d_scd = fmt_sqrt_exact(3, a, 2)
            vol = fmt_sqrt_exact(3, a ** 3, 3)
            dist1, dist2 = "$30^\\circ$", f"${fmt_sqrt_exact(3, a ** 3, 1)}$"
        else:
            sa_tex, sa_svg = str(a), str(a)
            dihedral_cd = "$45^\\circ$"
            dihedral_cd_exp = f"Vì $CD \\perp (SAD)$ nên $[S, CD, A] = \\widehat{{SDA}}$. Có $\\tan\\widehat{{SDA}} = \\frac{{SA}}{{AD}} = 1 \\Rightarrow 45^\\circ$."
            d_scd = fmt_sqrt_exact(2, a, 2)
            vol = fmt_frac(Fraction(a ** 3, 3))
            dist1, dist2 = "$60^\\circ$", f"${a ** 3}$"

        svg_name = f"pyr-dihedral-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="square", perp_edge="SA",
            dim_labels={"SA": sa_svg, "BC": str(a), "show_diag": "1"},
            title="Hình chóp S.ABCD có SA ⊥ (ABCD)",
            out_path=str(assets_dir / svg_name),
        )
        instruction = (
            f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh ${a}$, cạnh bên $SA \\perp (ABCD)$ "
            f"và $SA = {sa_tex}$ (như hình vẽ). Ghép mỗi đại lượng hình học ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Số đo góc nhị diện $[S, CD, A]$", dihedral_cd, dihedral_cd_exp),
            ("Số đo góc nhị diện $[B, SA, D]$", "$90^\\circ$", "Vì $SA \\perp AB$ và $SA \\perp AD$ nên $[B, SA, D] = \\widehat{BAD} = 90^\\circ$."),
            ("Khoảng cách từ $A$ đến mặt phẳng $(SCD)$", f"${d_scd}$", f"$d(A,(SCD)) = \\frac{{SA\\cdot AD}}{{\\sqrt{{SA^2 + AD^2}}}} = {d_scd}$."),
            ("Thể tích khối chóp $S.ABCD$", f"${vol}$", f"$V = \\frac{{1}}{{3}} a^2 \\cdot SA = {vol}$."),
        ]
        distractors = [
            (dist1, "nhầm tỉ số lượng giác khi tính góc nhị diện"),
            (dist2, "quên hệ số $\\frac{1}{3}$ trong công thức thể tích khối chóp"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 17, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABCD$ đáy hình vuông cạnh ${a}$ và $SA = {sa_tex} \\perp (ABCD)$.",
        )

    elif variant == 1:
        # S.ABCD rectangle base AB = k, AD = k*sqrt(3), SA = k*sqrt(3)
        # [S, BC, A] = angle SBA -> tan = SA/AB = sqrt(3) -> 60 deg!
        # [S, CD, A] = angle SDA -> tan = SA/AD = 1 -> 45 deg!
        # d(A, (SCD)) = (k*sqrt(3) * k*sqrt(3)) / sqrt(3k^2 + 3k^2) = 3k^2 / (k*sqrt(6)) = k*sqrt(6)/2
        # V = (1/3) * k * k*sqrt(3) * k*sqrt(3) = k^3 (EXACT INTEGER!)
        params = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14]
        k = _pick_unique(params, occ, salt)
        ad_tex = f"{k}\\sqrt{{3}}"
        d_scd = fmt_sqrt_exact(6, k, 2)
        vol = str(k ** 3)
        svg_name = f"pyr-rect-m-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="rectangle", perp_edge="SA",
            dim_labels={"SA": f"{k}√3", "AB": str(k), "BC": f"{k}√3"},
            title="Hình chóp S.ABCD đáy hình chữ nhật",
            out_path=str(assets_dir / svg_name),
        )
        instruction = (
            f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình chữ nhật với $AB = {k}$, $AD = {ad_tex}$, "
            f"cạnh bên $SA \\perp (ABCD)$ và $SA = {ad_tex}$ (như hình vẽ). "
            f"Ghép mỗi đại lượng ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Số đo góc nhị diện $[S, BC, A]$", "$60^\\circ$", f"Vì $BC \\perp (SAB)$ nên $[S, BC, A] = \\widehat{{SBA}}$, có $\\tan\\widehat{{SBA}} = \\frac{{SA}}{{AB}} = \\sqrt{{3}} \\Rightarrow 60^\\circ$."),
            ("Số đo góc nhị diện $[S, CD, A]$", "$45^\\circ$", f"Vì $CD \\perp (SAD)$ nên $[S, CD, A] = \\widehat{{SDA}}$, có $\\tan\\widehat{{SDA}} = \\frac{{SA}}{{AD}} = 1 \\Rightarrow 45^\\circ$."),
            ("Khoảng cách từ $A$ đến mặt phẳng $(SCD)$", f"${d_scd}$", f"$\\triangle SAD$ vuông cân cạnh ${ad_tex}$ nên $d(A,(SCD)) = \\frac{{AD}}{{\\sqrt{{2}}}} = {d_scd}$."),
            ("Thể tích khối chóp $S.ABCD$", f"${vol}$", f"$V = \\frac{{1}}{{3}} AB\\cdot AD\\cdot SA = \\frac{{1}}{{3}}\\cdot {k}\\cdot {ad_tex}\\cdot {ad_tex} = {vol}$."),
        ]
        distractors = [
            ("$30^\\circ$", "nhầm $\\tan$ với $\\cot$ khi tính góc nhị diện"),
            (f"${3 * (k ** 3)}$", "quên nhân hệ số $\\frac{1}{3}$ trong thể tích khối chóp"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 17, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABCD$ đáy chữ nhật $AB = {k}, AD = {ad_tex}$ và $SA = {ad_tex} \\perp (ABCD)$.",
        )

    elif variant == 2:
        # S.ABCD rhombus base side a, angle BAD = 60 deg, SA = a*sqrt(3)/2 -> AO = a*sqrt(3)/2
        # [S, BD, A] = angle SOA = 45 deg! [B, SA, D] = angle BAD = 60 deg!
        # d(A, (SBD)) = AO / sqrt(2) = a*sqrt(6)/4; V = (1/3)*(a^2*sqrt(3)/2)*(a*sqrt(3)/2) = a^3 / 4
        params = [2, 4, 6, 8, 10, 12, 3, 5, 7, 9, 14, 16]
        a = _pick_unique(params, occ, salt)
        sa_tex = fmt_sqrt_exact(3, a, 2)
        d_sbd = fmt_sqrt_exact(6, a, 4)
        vol = fmt_frac(Fraction(a ** 3, 4))
        vol_wrong = fmt_frac(Fraction(3 * (a ** 3), 4))
        svg_name = f"pyr-rhom-m-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="rhombus", perp_edge="SA",
            dim_labels={"SA": f"{a}√3/2" if a % 2 else f"{a // 2}√3", "BC": str(a), "show_diag": "1", "show_bd": "1"},
            title="Hình chóp S.ABCD đáy hình thoi, SA ⊥ (ABCD)",
            out_path=str(assets_dir / svg_name),
        )
        instruction = (
            f"Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình thoi cạnh ${a}$, $\\widehat{{BAD}} = 60^\\circ$, "
            f"cạnh bên $SA \\perp (ABCD)$ và $SA = {sa_tex}$ (như hình vẽ). "
            f"Ghép mỗi đại lượng ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Số đo góc nhị diện $[S, BD, A]$", "$45^\\circ$", f"Gọi $O = AC \\cap BD$, có $BD \\perp (SAC)$ nên $[S, BD, A] = \\widehat{{SOA}}$. Vì $AO = \\frac{{AC}}{{2}} = {sa_tex} = SA$ nên $\\widehat{{SOA}} = 45^\\circ$."),
            ("Số đo góc nhị diện $[B, SA, D]$", "$60^\\circ$", "Vì $SA \\perp AB$ và $SA \\perp AD$ nên $[B, SA, D] = \\widehat{BAD} = 60^\\circ$."),
            ("Khoảng cách từ $A$ đến mặt phẳng $(SBD)$", f"${d_sbd}$", f"Trong $\\triangle SAO$ vuông cân tại $A$, $d(A,(SBD)) = \\frac{{AO}}{{\\sqrt{{2}}}} = {d_sbd}$."),
            ("Thể tích khối chóp $S.ABCD$", f"${vol}$", f"$V = \\frac{{1}}{{3}}\\cdot \\frac{{{a}^2\\sqrt{{3}}}}{{2}}\\cdot {sa_tex} = {vol}$."),
        ]
        distractors = [
            ("$90^\\circ$", "nhầm góc $\\widehat{BAD}$ của hình thoi thành góc vuông"),
            (f"${vol_wrong}$", "quên hệ số $\\frac{1}{3}$ trong thể tích khối chóp"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 17, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABCD$ đáy hình thoi cạnh ${a}$, $\\widehat{{BAD}} = 60^\\circ$.",
        )

    elif variant == 3:
        # S.ABC right isosceles triangle at B (AB = BC = a), SA perp (ABC)
        params = [
            (2, "sqrt3"), (3, "sqrt3"), (4, "sqrt3"), (5, "sqrt3"), (6, "sqrt3"), (8, "sqrt3"),
            (2, "equal"), (3, "equal"), (4, "equal"), (5, "equal"), (6, "equal"), (8, "equal"),
        ]
        a, mode = _pick_unique(params, occ, salt)
        if mode == "sqrt3":
            sa_tex, sa_svg = f"{a}\\sqrt{{3}}", f"{a}√3"
            ang_bc = "$60^\\circ$"
            d_sbc = fmt_sqrt_exact(3, a, 2)
            vol = fmt_sqrt_exact(3, a ** 3, 6)
            dist1, dist2 = "$30^\\circ$", f"${fmt_sqrt_exact(3, a ** 3, 2)}$"
        else:
            sa_tex, sa_svg = str(a), str(a)
            ang_bc = "$45^\\circ$"
            d_sbc = fmt_sqrt_exact(2, a, 2)
            vol = fmt_frac(Fraction(a ** 3, 6))
            dist1, dist2 = "$60^\\circ$", f"${fmt_frac(Fraction(a ** 3, 2))}$"

        svg_name = f"pyr-tri-m-{code}.svg"
        svg_plotter.plot_pyramid_3d(
            base_type="triangle", perp_edge="SA",
            dim_labels={"SA": sa_svg, "BC": str(a)},
            title="Hình chóp S.ABC có SA ⊥ (ABC)",
            out_path=str(assets_dir / svg_name),
        )
        instruction = (
            f"Cho hình chóp $S.ABC$ có đáy $ABC$ là tam giác vuông cân tại $B$ với $AB = BC = {a}$, "
            f"cạnh bên $SA \\perp (ABC)$ và $SA = {sa_tex}$ (như hình vẽ). "
            f"Ghép mỗi đại lượng ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Số đo góc nhị diện $[S, BC, A]$", ang_bc, f"Vì $BC \\perp (SAB)$ nên $[S, BC, A] = \\widehat{{SBA}} = {ang_bc.strip('$')}$."),
            ("Số đo góc giữa hai mặt phẳng $(SAB)$ và $(ABC)$", "$90^\\circ$", "Vì $SA \\perp (ABC)$ và $SA \\subset (SAB)$ nên $(SAB) \\perp (ABC)$."),
            ("Khoảng cách từ $A$ đến mặt phẳng $(SBC)$", f"${d_sbc}$", f"Hạ $AH \\perp SB$ thì $AH \\perp (SBC)$, suy ra $d(A,(SBC)) = {d_sbc}$."),
            ("Thể tích khối chóp $S.ABC$", f"${vol}$", f"$V = \\frac{{1}}{{3}}\\cdot \\frac{{1}}{{2}}a^2 \\cdot SA = {vol}$."),
        ]
        distractors = [
            (dist1, "nhầm góc đường–mặt khi tính góc nhị diện"),
            (dist2, "quên nhân hệ số $\\frac{1}{3}$ trong thể tích khối chóp"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 17, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Hình chóp $S.ABC$ đáy vuông cân tại $B$, $AB = BC = {a}$ và $SA = {sa_tex}$.",
        )

    else:
        # Alternate between Cube (occ even) and Regular Tetrahedron (occ odd)
        if occ % 2 == 0:
            sides = [2, 3, 4, 5, 6, 8]
            a = _pick_unique(sides, occ // 2, salt)
            d_bddp = fmt_sqrt_exact(2, a, 2)
            vol_tet = fmt_frac(Fraction(a ** 3, 6))
            vol_wrong = fmt_frac(Fraction(a ** 3, 2))
            svg_name = f"cube-m-{code}.svg"
            svg_plotter.plot_cube_3d(
                side_label=str(a),
                title=f"Hình lập phương ABCD.A'B'C'D' cạnh {a}",
                out_path=str(assets_dir / svg_name),
            )
            instruction = (
                f"Cho hình lập phương $ABCD.A'B'C'D'$ có cạnh bằng ${a}$ (như hình vẽ). "
                f"Ghép mỗi đại lượng hình học ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
            )
            pairs = [
                ("Góc giữa hai đường thẳng chéo nhau $AB'$ và $CD$", "$45^\\circ$", "Vì $CD \\parallel AB$ nên $(AB', CD) = \\widehat{B'AB} = 45^\\circ$."),
                ("Góc giữa hai đường thẳng chéo nhau $AC$ và $B'D'$", "$90^\\circ$", "Vì $B'D' \\parallel BD$ và $AC \\perp BD$ nên $(AC, B'D') = 90^\\circ$."),
                ("Khoảng cách từ $A$ đến mặt phẳng $(BDD'B')$", f"${d_bddp}$", f"$d(A, (BDD'B')) = AO = \\frac{{a\\sqrt{{2}}}}{{2}} = {d_bddp}$."),
                ("Thể tích khối tứ diện $A'.ABD$", f"${vol_tet}$", f"$V = \\frac{{1}}{{3}}\\cdot \\frac{{1}}{{2}}a^2 \\cdot a = \\frac{{{a}^3}}{{6}} = {vol_tet}$."),
            ]
            distractors = [
                ("$60^\\circ$", "nhầm với góc giữa hai đường chéo mặt kề nhau $AB'$ và $AD'$"),
                (f"${vol_wrong}$", "quên nhân hệ số $\\frac{1}{3}$ trong thể tích tứ diện"),
            ]
            return build_part3_item(
                rng, code, item_id, exam_id, 17, instruction, pairs, distractors,
                image=_asset_url(svg_name),
                image_caption=f"Hình lập phương $ABCD.A'B'C'D'$ cạnh bằng ${a}$.",
            )
        else:
            sides = [2, 3, 4, 6, 8, 9]
            a = _pick_unique(sides, occ // 2, salt)
            h_tet = fmt_sqrt_exact(6, a, 3)
            vol_tet = fmt_sqrt_exact(2, a ** 3, 12)
            s_tot = fmt_sqrt_exact(3, a * a, 1)
            vol_wrong = fmt_sqrt_exact(2, a ** 3, 4)
            svg_name = f"tetra-m-{code}.svg"
            svg_plotter.plot_pyramid_3d(
                base_type="triangle", perp_edge="SH",
                dim_labels={"AB": str(a), "BC": str(a)},
                title=f"Tứ diện đều S.ABC cạnh {a}",
                out_path=str(assets_dir / svg_name),
            )
            instruction = (
                f"Cho tứ diện đều $S.ABC$ có tất cả các cạnh đều bằng ${a}$ (gọi $H$ là trọng tâm đáy $ABC$, như hình vẽ). "
                f"Ghép mỗi đại lượng hình học ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
            )
            pairs = [
                ("Góc giữa hai cạnh đối $SA$ và $BC$", "$90^\\circ$", "Gọi $M$ là trung điểm $BC$, có $BC \\perp SM$ và $BC \\perp AM \\Rightarrow BC \\perp SA$."),
                ("Chiều cao $SH$ của tứ diện đều", f"${h_tet}$", f"$AH = \\frac{{a\\sqrt{{3}}}}{{3}} \\Rightarrow SH = \\sqrt{{a^2 - AH^2}} = \\frac{{a\\sqrt{{6}}}}{{3}} = {h_tet}$."),
                ("Thể tích khối tứ diện đều $S.ABC$", f"${vol_tet}$", f"$V = \\frac{{a^3\\sqrt{{2}}}}{{12}} = {vol_tet}$."),
                ("Diện tích toàn phần của tứ diện đều $S.ABC$", f"${s_tot}$", f"$S_{{\\text{{tp}}}} = 4\\cdot \\frac{{a^2\\sqrt{{3}}}}{{4}} = a^2\\sqrt{{3}} = {s_tot}$."),
            ]
            distractors = [
                ("$60^\\circ$", "là góc giữa hai cạnh cùng chung đỉnh, không phải hai cạnh đối"),
                (f"${vol_wrong}$", "quên hệ số $\\frac{1}{3}$ trong thể tích khối chóp"),
            ]
            return build_part3_item(
                rng, code, item_id, exam_id, 17, instruction, pairs, distractors,
                image=_asset_url(svg_name),
                image_caption=f"Tứ diện đều $S.ABC$ cạnh bằng ${a}$, đường cao $SH \\perp (ABC)$.",
            )


# ---------------------------------------------------------------------------
# Câu 18 (4 dạng): Mặt phẳng qua A/trung trực/vuông góc + đường thẳng /
#                  Mặt phẳng đoạn chắn & đặc biệt / Tham số đường thẳng /
#                  Hai mặt phẳng song song Oxyz
# ---------------------------------------------------------------------------
def gen_q18_oxyz_equations(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan3_e{exam_num:03d}_03"
    item_id = f"{exam_id}-p3-q18"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 67 + 1803 + variant * 83

    if variant == 0:
        # Plane parallel to (P), perpendicular bisector of AB, through A perp AB, line through A perp (P)
        presets = [
            ((1, 2, -1), (3, -2, 1), (2, -1, 2), -5),
            ((2, -1, 1), (0, 3, -1), (1, 2, -2), 4),
            ((-1, 1, 2), (3, -1, 0), (2, 1, -1), 3),
            ((1, -2, 3), (3, 2, -1), (1, -2, 1), -2),
            ((0, 2, -1), (4, 0, 3), (2, 1, 2), -7),
            ((3, 1, -2), (-1, 3, 2), (1, 2, 1), 5),
            ((-2, 0, 1), (2, 4, -3), (2, -1, 1), 6),
            ((1, 3, -1), (5, -1, 1), (1, 1, -2), -4),
            ((2, 0, -3), (0, 2, 1), (2, 2, -1), 3),
            ((-1, -2, 2), (3, 2, 0), (1, -1, 2), 5),
            ((3, -1, 0), (1, 3, 4), (2, 1, -2), -3),
            ((0, -1, 2), (2, 3, -2), (1, 2, 2), -6),
            ((2, 2, -1), (-2, 0, 3), (2, -2, 1), 7),
            ((1, -3, 2), (3, 1, -2), (1, 1, 2), -5),
            ((-2, 1, 3), (2, -1, -1), (2, 1, 1), 4),
            ((4, 0, -2), (0, 2, 2), (1, -2, 2), -3),
        ]
        A, B, n_p, d_p = _pick_unique(presets, occ, salt)
        M = ((A[0] + B[0]) // 2, (A[1] + B[1]) // 2, (A[2] + B[2]) // 2)
        AB = (B[0] - A[0], B[1] - A[1], B[2] - A[2])
        d_par = -(n_p[0] * A[0] + n_p[1] * A[1] + n_p[2] * A[2])
        eq_par = fmt_plane(n_p[0], n_p[1], n_p[2], d_par)
        d_mid = -(AB[0] * M[0] + AB[1] * M[1] + AB[2] * M[2])
        eq_mid = fmt_plane(AB[0], AB[1], AB[2], d_mid)
        d_perp = -(AB[0] * A[0] + AB[1] * A[1] + AB[2] * A[2])
        eq_perp = fmt_plane(AB[0], AB[1], AB[2], d_perp)
        eq_line = fmt_line_param(A, n_p)

        # Ensure distractors differ from all 4 equations
        used_eqs = {eq_par, eq_mid, eq_perp, eq_line}
        eq_d1 = fmt_plane(n_p[0], n_p[1], n_p[2], -d_par if -d_par != d_par else d_par + 4)
        if eq_d1 in used_eqs:
            eq_d1 = fmt_plane(n_p[0], n_p[1], n_p[2], d_par + 5)
        eq_d2 = fmt_line_param(B, AB)

        plane_p_tex = fmt_plane(n_p[0], n_p[1], n_p[2], d_p)
        instruction = (
            f"Trong không gian $Oxyz$, cho hai điểm $A{fmt_coord(*A)}$, $B{fmt_coord(*B)}$ và "
            f"mặt phẳng $(P): {plane_p_tex}$. Ghép mỗi đối tượng hình học ở Cột I (1–4) với phương trình đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Mặt phẳng đi qua $A$ và song song với $(P)$", f"${eq_par}$", f"Nhận $\\vec{{n}}_P = {fmt_coord(*n_p)}$ làm VTPT và qua $A{fmt_coord(*A)}$, được ${eq_par}$."),
            ("Mặt phẳng trung trực của đoạn thẳng $AB$", f"${eq_mid}$", f"Qua trung điểm $M{fmt_coord(*M)}$ và nhận $\\overrightarrow{{AB}} = {fmt_coord(*AB)}$ làm VTPT, rút gọn được ${eq_mid}$."),
            ("Mặt phẳng đi qua $A$ và vuông góc với đường thẳng $AB$", f"${eq_perp}$", f"Qua $A{fmt_coord(*A)}$ và nhận $\\overrightarrow{{AB}} = {fmt_coord(*AB)}$ làm VTPT, rút gọn được ${eq_perp}$."),
            ("Đường thẳng đi qua $A$ và vuông góc với mặt phẳng $(P)$", f"${eq_line}$", f"Qua $A{fmt_coord(*A)}$ và nhận $\\vec{{n}}_P = {fmt_coord(*n_p)}$ làm VTCP."),
        ]
        distractors = [
            (f"${eq_d1}$", "nhầm dấu hệ số tự do khi thay tọa độ điểm $A$"),
            (f"${eq_d2}$", "là đường thẳng $AB$, không vuông góc với $(P)$"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 18, instruction, pairs, distractors)

    elif variant == 1:
        # Special planes: intercept plane through A(a,0,0), B(0,b,0), C(0,0,c); through M parallel (Oxy), perp Ox, containing Oz
        presets = [
            (2, 3, 6, (1, 2, -3)), (3, 2, 6, (2, -1, 4)), (2, 4, 4, (-1, 3, 2)), (3, 6, 2, (2, 3, -1)),
            (4, 2, 4, (3, -2, 1)), (6, 3, 2, (-2, 1, 5)), (2, 6, 3, (4, 1, -2)), (1, 2, 2, (3, 2, -4)),
            (2, 1, 2, (-3, 2, 1)), (2, 2, 1, (1, -4, 3)), (3, 3, 1, (2, 5, -2)), (1, 3, 3, (-2, 3, 4)),
            (4, 4, 2, (5, -1, 2)), (2, 4, 2, (-1, 2, -5)), (6, 2, 3, (3, 4, -1)), (3, 2, 2, (-4, 1, 3)),
        ]
        a, b, c, M = _pick_unique(presets, occ, salt)
        eq_abc = fmt_plane(b * c, a * c, a * b, -a * b * c)
        eq_par_oxy = fmt_plane(0, 0, 1, -M[2])
        eq_perp_ox = fmt_plane(1, 0, 0, -M[0])
        eq_oz_m = fmt_plane(M[1], -M[0], 0, 0)
        eq_d1 = fmt_plane(a, b, c, -1)  # classic trap ax + by + cz = 1 instead of x/a + y/b + z/c = 1
        eq_d2 = fmt_plane(0, 1, 0, -M[1])
        instruction = (
            f"Trong không gian $Oxyz$, cho ba điểm $A({a}; 0; 0)$, $B(0; {b}; 0)$, $C(0; 0; {c})$ và điểm $M{fmt_coord(*M)}$. "
            f"Ghép mỗi mặt phẳng ở Cột I (1–4) với phương trình đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Mặt phẳng $(ABC)$ đi qua ba điểm $A, B, C$", f"${eq_abc}$", f"Áp dụng phương trình đoạn chắn $\\frac{{x}}{{{a}}} + \\frac{{y}}{{{b}}} + \\frac{{z}}{{{c}}} = 1$, quy đồng rút gọn được ${eq_abc}$."),
            ("Mặt phẳng đi qua $M$ và song song với mặt phẳng $(Oxy)$", f"${eq_par_oxy}$", f"Song song $(Oxy)$ nên có dạng $z = z_M = {M[2]}$, tức ${eq_par_oxy}$."),
            ("Mặt phẳng đi qua $M$ và vuông góc với trục $Ox$", f"${eq_perp_ox}$", f"Vuông góc $Ox$ nên nhận $\\vec{{i}} = (1; 0; 0)$ làm VTPT và qua $M$: ${eq_perp_ox}$."),
            ("Mặt phẳng đi qua $M$ và chứa trục $Oz$", f"${eq_oz_m}$", f"Chứa $Oz$ nên có dạng $Ax + By = 0$; thay $M{fmt_coord(*M)}$ thu được ${eq_oz_m}$."),
        ]
        distractors = [
            (f"${eq_d1}$", "nhầm phương trình đoạn chắn thành $ax + by + cz = 1$"),
            (f"${eq_d2}$", "là mặt phẳng qua $M$ song song với $(Oxz)$"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 18, instruction, pairs, distractors)

    elif variant == 2:
        # Parametric lines in Oxyz: through A parallel Ox, parallel Oy, perp (Oxy), through A & B
        presets = [
            ((1, -2, 3), (2, 1, 1)), ((2, 1, -1), (4, -1, 2)), ((-1, 3, 2), (1, 2, -1)),
            ((3, -1, 2), (1, 1, 5)), ((0, 2, -3), (2, -1, 0)), ((2, -3, 1), (5, -2, 3)),
            ((-2, 1, 4), (0, 4, 1)), ((1, 2, -2), (3, -1, 1)), ((4, -2, 1), (2, 1, -2)),
            ((-1, -3, 2), (2, -1, 5)), ((3, 2, -1), (1, 5, 2)), ((0, -2, 4), (3, 1, 2)),
            ((2, 3, -2), (-1, 1, 1)), ((1, -1, 5), (4, 2, 2)), ((-3, 2, 1), (-1, -1, 4)),
            ((2, -4, 3), (5, -1, 1)),
        ]
        A, B = _pick_unique(presets, occ, salt)
        AB = (B[0] - A[0], B[1] - A[1], B[2] - A[2])
        u_ab = (
            AB[0] // math.gcd(math.gcd(abs(AB[0]), abs(AB[1])), abs(AB[2])),
            AB[1] // math.gcd(math.gcd(abs(AB[0]), abs(AB[1])), abs(AB[2])),
            AB[2] // math.gcd(math.gcd(abs(AB[0]), abs(AB[1])), abs(AB[2])),
        )
        eq_ox = fmt_line_param(A, (1, 0, 0))
        eq_oy = fmt_line_param(A, (0, 1, 0))
        eq_perp_oxy = fmt_line_param(A, (0, 0, 1))
        eq_ab = fmt_line_param(A, u_ab)
        eq_d1 = fmt_line_param(B, (0, 0, 1))
        eq_d2 = fmt_line_param(A, (1, 1, 0))
        instruction = (
            f"Trong không gian $Oxyz$, cho hai điểm $A{fmt_coord(*A)}$ và $B{fmt_coord(*B)}$. "
            f"Ghép mỗi đường thẳng ở Cột I (1–4) với phương trình tham số đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Đường thẳng đi qua $A$ và song song với trục $Ox$", f"${eq_ox}$", f"Song song $Ox$ nên có VTCP $\\vec{{i}} = (1; 0; 0)$ và đi qua $A{fmt_coord(*A)}$."),
            ("Đường thẳng đi qua $A$ và song song với trục $Oy$", f"${eq_oy}$", f"Song song $Oy$ nên có VTCP $\\vec{{j}} = (0; 1; 0)$ và đi qua $A{fmt_coord(*A)}$."),
            ("Đường thẳng đi qua $A$ và vuông góc với mặt phẳng $(Oxy)$", f"${eq_perp_oxy}$", f"Vuông góc $(Oxy)$ nên có VTCP $\\vec{{k}} = (0; 0; 1)$ và đi qua $A{fmt_coord(*A)}$."),
            ("Đường thẳng đi qua hai điểm $A$ và $B$", f"${eq_ab}$", f"Đi qua $A{fmt_coord(*A)}$ và nhận $\\overrightarrow{{AB}} = {fmt_coord(*AB)}$ cùng phương ${fmt_coord(*u_ab)}$ làm VTCP."),
        ]
        distractors = [
            (f"${eq_d1}$", "đi qua điểm $B$ thay vì điểm $A$"),
            (f"${eq_d2}$", "nhầm vectơ chỉ phương của trục tọa độ"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 18, instruction, pairs, distractors)

    else:
        # Two parallel planes (P): n.X + d1 = 0 and (Q): n.X + d2 = 0 with |n|=3, d2 - d1 = 6*k (even & div by 3)
        presets = [
            ((2, -2, 1), -4, 8, (1, 0, 2)), ((1, 2, 2), -5, 7, (0, 2, -1)),
            ((2, 1, -2), -7, 5, (2, -1, 1)), ((1, -2, 2), -2, 10, (-1, 2, 0)),
            ((2, 2, -1), -9, 3, (1, 1, -2)), ((2, -2, 1), -10, 8, (3, -1, 1)),
            ((1, 2, -2), -3, 9, (2, 0, -1)), ((2, 1, 2), -8, 4, (-1, 1, 2)),
            ((1, 2, 2), -11, 7, (1, -2, 3)), ((2, -1, 2), -6, 12, (0, 3, -2)),
            ((2, 2, 1), -5, 13, (2, 1, 0)), ((1, -2, -2), -1, 11, (-2, 1, 1)),
            ((2, -2, 1), -14, 4, (1, 2, -1)), ((2, 1, -2), -9, 9, (3, 0, 1)),
            ((1, 2, 2), -4, 14, (0, -1, 2)), ((2, 2, -1), -8, 10, (1, -1, 3)),
        ]
        n_v, d1, d2, M = _pick_unique(presets, occ, salt)
        assert (d2 - d1) % 6 == 0 and d2 > d1
        dist_pq = (d2 - d1) // 3
        d_mid = (d1 + d2) // 2
        eq_p = fmt_plane(n_v[0], n_v[1], n_v[2], d1)
        eq_q = fmt_plane(n_v[0], n_v[1], n_v[2], d2)
        eq_mid = fmt_plane(n_v[0], n_v[1], n_v[2], d_mid)
        eq_line = fmt_line_param(M, n_v)
        eq_d1 = fmt_plane(n_v[0], n_v[1], n_v[2], d_mid + 3)

        instruction = (
            f"Trong không gian $Oxyz$, cho hai mặt phẳng song song $(P): {eq_p}$, $(Q): {eq_q}$ "
            f"và điểm $M{fmt_coord(*M)}$. Ghép mỗi yêu cầu ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Một vectơ pháp tuyến chung của $(P)$ và $(Q)$", f"$\\vec{{n}} = {fmt_coord(*n_v)}$", f"Đọc hệ số $(x, y, z)$ trong phương trình $(P)$ và $(Q)$ được $\\vec{{n}} = {fmt_coord(*n_v)}$."),
            ("Khoảng cách giữa hai mặt phẳng song song $(P)$ và $(Q)$", f"${dist_pq}$", f"$d((P),(Q)) = \\frac{{|({d2}) - ({d1})|}}{{\\sqrt{{{n_v[0]}^2+{n_v[1]}^2+{n_v[2]}^2}}}} = \\frac{{{d2 - d1}}}{{3}} = {dist_pq}$."),
            ("Mặt phẳng $(R)$ song song và cách đều hai mặt phẳng $(P), (Q)$", f"${eq_mid}$", f"Hệ số tự do là trung bình cộng $D_R = \\frac{{({d1}) + ({d2})}}{{2}} = {d_mid}$, thu được ${eq_mid}$."),
            ("Đường thẳng đi qua $M$ và vuông góc với cả $(P)$ và $(Q)$", f"${eq_line}$", f"Đi qua $M{fmt_coord(*M)}$ và nhận $\\vec{{n}} = {fmt_coord(*n_v)}$ làm VTCP."),
        ]
        distractors = [
            (f"${d2 - d1}$", "quên chia cho độ dài vectơ pháp tuyến $|\\vec{n}| = 3$"),
            (f"${eq_d1}$", "tính sai hệ số tự do trung bình cộng của mặt phẳng cách đều"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 18, instruction, pairs, distractors)


# ---------------------------------------------------------------------------
# Câu 19 (4 dạng): Đối xứng–hình chiếu Oxyz / Khoảng cách Oxyz /
#                  Nguyên hàm cơ bản & phân nhánh / 4 nhánh xác suất Bayes
# ---------------------------------------------------------------------------
def gen_q19_mixed_match(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan3_e{exam_num:03d}_04"
    item_id = f"{exam_id}-p3-q19"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 71 + 1904 + variant * 89

    if variant == 0:
        # Oxyz symmetry & projections of M(a, b, c) with all nonzero distinct |a|,|b|,|c|
        points = [
            (2, -3, 5), (-4, 1, 3), (3, -5, 2), (-2, 4, -7),
            (5, -1, 4), (-3, -2, 6), (4, 5, -2), (-5, 3, -1),
            (1, -4, 6), (6, -2, 3), (-4, -5, 2), (2, 7, -3),
            (-1, 5, -4), (3, -6, 1), (-6, 2, 5), (5, -4, -2),
        ]
        M = _pick_unique(points, occ, salt)
        instruction = (
            f"Trong không gian $Oxyz$, cho điểm $M{fmt_coord(*M)}$. "
            f"Hãy ghép mỗi phép biến hình / hình chiếu ở Cột I (1–4) với tọa độ điểm ảnh đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Hình chiếu vuông góc của $M$ lên mặt phẳng $(Oxy)$", f"${fmt_coord(M[0], M[1], 0)}$", "Chiếu lên $(Oxy)$ giữ nguyên $x, y$ và cho $z = 0$."),
            ("Điểm đối xứng với $M$ qua mặt phẳng $(Oxz)$", f"${fmt_coord(M[0], -M[1], M[2])}$", "Đối xứng qua $(Oxz)$ giữ nguyên $x, z$ và đổi dấu $y$."),
            ("Hình chiếu vuông góc của $M$ lên trục $Oz$", f"${fmt_coord(0, 0, M[2])}$", "Chiếu lên trục $Oz$ cho $x = 0, y = 0$ và giữ nguyên $z$."),
            ("Điểm đối xứng với $M$ qua trục $Ox$", f"${fmt_coord(M[0], -M[1], -M[2])}$", "Đối xứng qua trục $Ox$ giữ nguyên $x$ và đổi dấu $y, z$."),
        ]
        distractors = [
            (f"${fmt_coord(-M[0], -M[1], -M[2])}$", "là điểm đối xứng qua gốc tọa độ $O$"),
            (f"${fmt_coord(-M[0], M[1], M[2])}$", "là điểm đối xứng qua mặt phẳng $(Oyz)$"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 19, instruction, pairs, distractors)

    elif variant == 1:
        # Oxyz distances from M(a, b, c) using Pythagorean 3D triples with strictly distinct {|c|, |b|, hypot(a,b), norm(a,b,c)}
        points = [
            (3, -4, 12), (-3, 4, -12), (4, -3, 12), (-4, 3, -12),
            (6, -8, 24), (8, -6, 24), (2, -3, 6), (-2, 3, -6),
            (3, -2, 6), (-3, 2, -6), (1, -4, 8), (4, -1, 8),
            (2, -6, 9), (6, -2, 9), (4, -8, 1), (8, -4, 1),
        ]
        # Wait: for (2, -3, 6): |c|=6, |b|=3, sqrt(a^2+b^2)=sqrt(13), norm=7 -> all 4 distinct!
        # Even cleaner: use (a, b, c) where a^2+b^2 is ALSO a square or clean sqrt!
        # Let's check: (3,4,12) -> {12, 4, 5, 13}; (4,3,12) -> {12, 3, 5, 13}; (6,8,24)->{24,8,10,26};
        # (2,3,6) -> {6, 3, sqrt(13), 7}; (3,2,6) -> {6, 2, sqrt(13), 7}; (1,4,8) -> {8, 4, sqrt(17), 9};
        # (4,1,8) -> {8, 1, sqrt(17), 9}; (2,6,9) -> {9, 6, 2sqrt(10), 11}; (6,2,9) -> {9, 2, 2sqrt(10), 11};
        # (4,8,1) -> {1, 8, 4sqrt(5), 9}; (8,4,1) -> {1, 4, 4sqrt(5), 9}; ALL 4 ARE STRICTLY DISTINCT!
        M = _pick_unique(points, occ, salt)
        d_oxy = abs(M[2])
        d_oxz = abs(M[1])
        d_oz_sq = M[0] ** 2 + M[1] ** 2
        d_o_sq = d_oz_sq + M[2] ** 2
        d_oz_tex = fmt_sqrt_exact(d_oz_sq)
        d_o_tex = fmt_sqrt_exact(d_o_sq)
        d_o_int = int(round(math.sqrt(d_o_sq)))
        assert d_o_int * d_o_int == d_o_sq

        # Pick 2 distinct distractors not equal to any of the 4
        used_strs = {str(d_oxy), str(d_oxz), d_oz_tex, d_o_tex}
        cands = [str(abs(M[0])), str(abs(M[0]) + abs(M[1]) + abs(M[2])), fmt_sqrt_exact(M[1] ** 2 + M[2] ** 2), str(d_o_int + 2)]
        picked_d = [c for c in cands if c not in used_strs][:2]

        instruction = (
            f"Trong không gian $Oxyz$, cho điểm $M{fmt_coord(*M)}$. "
            f"Ghép mỗi khoảng cách ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Khoảng cách từ $M$ đến mặt phẳng $(Oxy)$", f"${d_oxy}$", f"$d(M,(Oxy)) = |z_M| = |{M[2]}| = {d_oxy}$."),
            ("Khoảng cách từ $M$ đến mặt phẳng $(Oxz)$", f"${d_oxz}$", f"$d(M,(Oxz)) = |y_M| = |{M[1]}| = {d_oxz}$."),
            ("Khoảng cách từ $M$ đến trục $Oz$", f"${d_oz_tex}$", f"$d(M, Oz) = \\sqrt{{x_M^2 + y_M^2}} = \\sqrt{{{M[0]}^2 + ({M[1]})^2}} = {d_oz_tex}$."),
            ("Khoảng cách từ $M$ đến gốc tọa độ $O$", f"${d_o_tex}$", f"$OM = \\sqrt{{x_M^2 + y_M^2 + z_M^2}} = \\sqrt{{{d_o_sq}}} = {d_o_tex}$."),
        ]
        distractors = [
            (f"${picked_d[0]}$", "nhầm công thức khoảng cách tới mặt phẳng/trục tọa độ khác"),
            (f"${picked_d[1]}$", "cộng nhầm các tọa độ thay vì lấy căn tổng bình phương"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 19, instruction, pairs, distractors)

    elif variant == 2:
        # Alternate between basic antiderivatives (occ even) and piecewise x>0/x<0 antiderivatives (occ odd)
        if occ % 2 == 0:
            params = [
                (3, 2, 1, 2, 2, 2, 1), (3, 4, 2, 3, 3, 2, -1), (6, 2, 3, 4, 2, 3, 1),
                (3, 6, 1, 2, 4, 3, -1), (6, 4, 1, 3, 2, 4, 1), (3, 2, 5, 5, 3, 2, 3),
                (9, 2, 1, 2, 5, 3, 2), (6, 6, 2, 4, 3, 5, -1),
            ]
            a1, a2, a3, k_exp, k_cos, c_ln, d_ln = _pick_unique(params, occ // 2, salt)
            p_poly = fmt_poly([Fraction(a1, 3), Fraction(-a2, 2), a3])
            lin_ln = fmt_poly([c_ln, d_ln])
            dom_ln = fmt_frac(Fraction(-d_ln, c_ln))
            instruction = (
                "Ghép mỗi hàm số $f(x)$ ở Cột I (1–4) với họ nguyên hàm $\\int f(x)\\,\\mathrm{d}x$ đúng tương ứng ở Cột II (A–F)."
            )
            pairs = [
                (f"$f(x) = {fmt_poly([a1, -a2, a3])}$", f"${p_poly} + C$", "Áp dụng công thức $\\int x^n\\,\\mathrm{d}x = \\frac{x^{n+1}}{n+1} + C$."),
                (f"$f(x) = e^{{{k_exp}x}}$", f"$\\frac{{1}}{{{k_exp}}}e^{{{k_exp}x}} + C$", f"Áp dụng $\\int e^{{ax}}\\,\\mathrm{{d}}x = \\frac{{1}}{{a}}e^{{ax}} + C$ với $a = {k_exp}$."),
                (f"$f(x) = \\cos({k_cos}x)$", f"$\\frac{{1}}{{{k_cos}}}\\sin({k_cos}x) + C$", f"Áp dụng $\\int \\cos(ax)\\,\\mathrm{{d}}x = \\frac{{1}}{{a}}\\sin(ax) + C$ với $a = {k_cos}$."),
                (f"$f(x) = \\frac{{1}}{{{lin_ln}}}$ ($x > {dom_ln}$)", f"$\\frac{{1}}{{{c_ln}}}\\ln({lin_ln}) + C$", f"Áp dụng $\\int \\frac{{\\mathrm{{d}}x}}{{ax+b}} = \\frac{{1}}{{a}}\\ln|ax+b| + C$."),
            ]
            distractors = [
                (f"$-\\frac{{1}}{{{k_cos}}}\\sin({k_cos}x) + C$", "nhầm dấu với nguyên hàm của $\\sin(ax)$"),
                (f"${k_exp}e^{{{k_exp}x}} + C$", "nhầm sang đạo hàm của hàm số mũ"),
            ]
            return build_part3_item(rng, code, item_id, exam_id, 19, instruction, pairs, distractors)
        else:
            # Piecewise antiderivative of f(x) = k/x + p (x != 0) with F(1) = y1, F(-1) = y2
            params = [
                (2, 1, 3, 5), (3, 2, 4, 1), (2, -1, 5, 2), (4, 1, 2, 6),
                (3, -2, 1, 4), (5, 1, 6, 2), (2, 3, 7, 2), (4, -1, 3, 7),
            ]
            k, p, y1, y2 = _pick_unique(params, occ // 2, salt)
            c1 = y1 - p      # F(x) = k*ln(x) + p*x + c1 for x > 0
            c2 = y2 + p      # F(x) = k*ln(-x) + p*x + c2 for x < 0
            assert c1 != c2
            # Format F(x) for x>0 and x<0
            def _fmt_F(ln_arg: str, c_val: int) -> str:
                rest = fmt_poly([p, c_val])
                if rest == "0":
                    return f"{k}\\ln({ln_arg})"
                if rest.startswith("-"):
                    return f"{k}\\ln({ln_arg}) - {rest[1:]}"
                return f"{k}\\ln({ln_arg}) + {rest}"

            def _fmt_Fe(sign_e: int, c_val: int) -> str:
                # k + sign_e*p*e + c_val = (k + c_val) + (sign_e*p)*e
                num_c = k + c_val
                e_c = sign_e * p
                return fmt_poly([e_c, num_c], "e")

            f_pos_str = _fmt_F("x", c1)
            f_neg_str = _fmt_F("-x", c2)
            fe_pos = _fmt_Fe(1, c1)
            fe_neg = _fmt_Fe(-1, c2)
            fe_wrong = _fmt_Fe(-1, c1)  # trap: using C1 for x < 0!
            f_neg_wrong = _fmt_F("-x", c1)

            f_expr = f"\\frac{{{k}}}{{x}} {'+' if p > 0 else '-'} {abs(p)}"
            instruction = (
                f"Cho hàm số $f(x) = {f_expr}$ xác định trên $\\mathbb{{R}} \\setminus \\{{0\\}}$. "
                f"Biết $F(x)$ là một nguyên hàm của $f(x)$ trên từng khoảng $(-\\infty; 0)$ và $(0; +\\infty)$ "
                f"thỏa mãn $F(1) = {y1}$ và $F(-1) = {y2}$. Ghép mỗi biểu thức ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
            )
            pairs = [
                ("Biểu thức $F(x)$ trên khoảng $(0; +\\infty)$", f"${f_pos_str}$", f"Trên $(0; +\\infty)$, $F(x) = {k}\\ln x {'+' if p > 0 else '-'} {abs(p)}x + C_1$. Từ $F(1) = {y1} \\Rightarrow C_1 = {c1}$."),
                ("Biểu thức $F(x)$ trên khoảng $(-\\infty; 0)$", f"${f_neg_str}$", f"Trên $(-\\infty; 0)$, $F(x) = {k}\\ln(-x) {'+' if p > 0 else '-'} {abs(p)}x + C_2$. Từ $F(-1) = {y2} \\Rightarrow C_2 = {c2}$."),
                ("Giá trị $F(e)$", f"${fe_pos}$", f"Vì $e > 0$, thay $x = e$ vào nhánh dương: $F(e) = {k}\\ln e {'+' if p > 0 else '-'} {abs(p)}e {'+' if c1 >= 0 else '-'} {abs(c1)} = {fe_pos}$."),
                ("Giá trị $F(-e)$", f"${fe_neg}$", f"Vì $-e < 0$, thay $x = -e$ vào nhánh âm: $F(-e) = {k}\\ln e {'-' if p > 0 else '+'} {abs(p)}e {'+' if c2 >= 0 else '-'} {abs(c2)} = {fe_neg}$."),
            ]
            distractors = [
                (f"${f_neg_wrong}$", "dùng chung một hằng số $C_1$ cho cả hai khoảng rời nhau"),
                (f"${fe_wrong}$", "thay $x = -e$ vào công thức nhánh dương $(0; +\\infty)$"),
            ]
            return build_part3_item(rng, code, item_id, exam_id, 19, instruction, pairs, distractors)

    else:
        # 4 branches of Bayes probability across diverse contexts (spam, vaccine, urns, QA)
        scenarios = [
            ("hai hộp bi (Hộp I có $3$ trắng, $2$ đen; Hộp II có $1$ trắng, $4$ đen)", "Chọn Hộp I", "Lấy được bi trắng", Fraction(1, 2), Fraction(3, 5), Fraction(1, 5)),
            ("hệ thống lọc email ($30\\%$ thư rác; $80\\%$ thư rác và $10\\%$ thư hợp lệ chứa từ khóa $K$)", "Thư là thư rác", "Thư chứa từ khóa $K$", Fraction(3, 10), Fraction(4, 5), Fraction(1, 10)),
            ("chiến dịch tiêm vaccine ($60\\%$ dân số đã tiêm; tỉ lệ có phản ứng nhẹ ở nhóm đã tiêm là $10\\%$, chưa tiêm là $25\\%$)", "Người được chọn đã tiêm vaccine", "Có biểu hiện mệt nhẹ", Fraction(3, 5), Fraction(1, 10), Fraction(1, 4)),
            ("nhà máy hai phân xưởng (Phân xưởng I chiếm $60\\%$ sản lượng với $5\\%$ lỗi; Phân xưởng II chiếm $40\\%$ với $10\\%$ lỗi)", "Sản phẩm thuộc Phân xưởng I", "Sản phẩm bị lỗi", Fraction(3, 5), Fraction(1, 20), Fraction(1, 10)),
            ("hai lô thẻ học tập (Lô I có $4$ thẻ đỏ, $1$ thẻ xanh; Lô II có $2$ thẻ đỏ, $3$ thẻ xanh, chọn ngẫu nhiên $1$ lô)", "Chọn Lô I", "Rút được thẻ đỏ", Fraction(1, 2), Fraction(4, 5), Fraction(2, 5)),
            ("phòng khám xét nghiệm ($20\\%$ bệnh nhân mang vi rút; tỉ lệ dương tính là $90\\%$ nếu mang vi rút và $10\\%$ nếu không)", "Bệnh nhân mang vi rút", "Xét nghiệm dương tính", Fraction(1, 5), Fraction(9, 10), Fraction(1, 10)),
            ("hệ thống chống gian lận ($25\\%$ giao dịch đáng ngờ; hệ thống báo động với $80\\%$ giao dịch đáng ngờ và $20\\%$ giao dịch thường)", "Giao dịch đáng ngờ", "Hệ thống phát cảnh báo", Fraction(1, 4), Fraction(4, 5), Fraction(1, 5)),
            ("hai hộp bóng đèn (Hộp I có $5$ tốt, $1$ hỏng; Hộp II có $3$ tốt, $3$ hỏng, chọn ngẫu nhiên $1$ hộp)", "Chọn Hộp I", "Lấy được bóng tốt", Fraction(1, 2), Fraction(5, 6), Fraction(1, 2)),
            ("nhà máy linh kiện (Dây chuyền I chiếm $70\\%$ với $2\\%$ lỗi; Dây chuyền II chiếm $30\\%$ với $6\\%$ lỗi)", "Linh kiện thuộc Dây chuyền I", "Linh kiện bị lỗi", Fraction(7, 10), Fraction(1, 50), Fraction(3, 50)),
            ("hệ thống lọc tin nhắn rác ($40\\%$ tin nhắn rác; $75\\%$ tin rác và $15\\%$ tin thường có đường dẫn lạ)", "Tin nhắn là tin rác", "Tin nhắn chứa đường dẫn lạ", Fraction(2, 5), Fraction(3, 4), Fraction(3, 20)),
            ("thử nghiệm vaccine mới ($50\\%$ tình nguyện viên tiêm vaccine; tỉ lệ mắc cúm mùa là $10\\%$ ở nhóm tiêm và $40\\%$ ở nhóm đối chứng)", "Tình nguyện viên đã tiêm vaccine", "Mắc cúm mùa", Fraction(1, 2), Fraction(1, 10), Fraction(2, 5)),
            ("hai túi kẹo (Túi I có $4$ kẹo cam, $2$ kẹo dâu; Túi II có $1$ kẹo cam, $5$ kẹo dâu, chọn ngẫu nhiên $1$ túi)", "Chọn Túi I", "Lấy được kẹo cam", Fraction(1, 2), Fraction(2, 3), Fraction(1, 6)),
            ("cửa hàng nhập hàng từ hai kho (Kho A chiếm $80\\%$ với $5\\%$ lỗi; Kho B chiếm $20\\%$ với $15\\%$ lỗi)", "Sản phẩm nhập từ Kho A", "Sản phẩm bị lỗi", Fraction(4, 5), Fraction(1, 20), Fraction(3, 20)),
            ("khảo sát học sinh ($60\\%$ làm đủ bài tập; tỉ lệ đạt điểm giỏi là $80\\%$ ở nhóm làm đủ và $20\\%$ ở nhóm làm thiếu)", "Học sinh làm đủ bài tập", "Đạt điểm giỏi", Fraction(3, 5), Fraction(4, 5), Fraction(1, 5)),
            ("hai hộp bi (Hộp I có $5$ bi xanh, $3$ bi đỏ; Hộp II có $2$ bi xanh, $6$ bi đỏ, chọn ngẫu nhiên $1$ hộp)", "Chọn Hộp I", "Lấy được bi xanh", Fraction(1, 2), Fraction(5, 8), Fraction(1, 4)),
            ("hệ thống lọc thư ($20\\%$ thư rác; $75\\%$ thư rác và $5\\%$ thư hợp lệ bị gắn cờ)", "Thư là thư rác", "Thư bị gắn cờ", Fraction(1, 5), Fraction(3, 4), Fraction(1, 20)),
        ]
        desc, ev_a, ev_b, pa, pba, pbna = _pick_unique(scenarios, occ, salt)
        pb = pa * pba + (1 - pa) * pbna
        pab = (pa * pba) / pb
        p_nab_nb = ((1 - pa) * (1 - pbna)) / (1 - pb)
        assert len({pba, pb, pab, p_nab_nb}) == 4

        used = {pba, pb, pab, p_nab_nb}
        d_cands = [1 - pab, pa, pbna, 1 - pb, pa * pba, 1 - p_nab_nb]
        picked_d = []
        for v in d_cands:
            if v not in used and v not in picked_d:
                picked_d.append(v)
            if len(picked_d) == 2:
                break

        instruction = (
            f"Xét bài toán về {desc}. Gọi $A$ là biến cố \"{ev_a}\" và $B$ là biến cố \"{ev_b}\". "
            f"Ghép mỗi xác suất ở Cột I (1–4) với giá trị phân số tối giản đúng ở Cột II (A–F)."
        )
        pairs = [
            ("$P(B \\mid A)$", f"${fmt_frac(pba)}$", f"Theo giả thiết bài toán, $P(B \\mid A) = {fmt_frac(pba)}$."),
            ("$P(B)$", f"${fmt_frac(pb)}$", f"Theo công thức xác suất toàn phần: $P(B) = {fmt_frac(pa)}\\cdot{fmt_frac(pba)} + {fmt_frac(1 - pa)}\\cdot{fmt_frac(pbna)} = {fmt_frac(pb)}$."),
            ("$P(A \\mid B)$", f"${fmt_frac(pab)}$", f"Theo công thức Bayes: $P(A \\mid B) = \\frac{{P(A)P(B\\mid A)}}{{P(B)}} = {fmt_frac(pab)}$."),
            ("$P(\\overline{A} \\mid \\overline{B})$", f"${fmt_frac(p_nab_nb)}$", f"Ta có $P(\\overline{{B}}) = {fmt_frac(1 - pb)}$, nên $P(\\overline{{A}} \\mid \\overline{{B}}) = \\frac{{P(\\overline{{A}})P(\\overline{{B}}\\mid\\overline{{A}})}}{{P(\\overline{{B}})}} = {fmt_frac(p_nab_nb)}$."),
        ]
        distractors = [
            (f"${fmt_frac(picked_d[0])}$", "nhầm sang xác suất của biến cố bù hoặc xác suất tiền nghiệm"),
            (f"${fmt_frac(picked_d[1])}$", "nhầm công thức xác suất có điều kiện"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 19, instruction, pairs, distractors)


# ---------------------------------------------------------------------------
# Câu 20 (4 dạng): Hàm hợp g(x)=f(x^2-bx+m) / Hàm hợp f(|x|-m) /
#                  Hàm hợp từ đồ thị f'(x) (SVG) / Cực trị & tương giao |f(x)|
# ---------------------------------------------------------------------------
def gen_q20_composite_extrema(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan3_e{exam_num:03d}_05"
    item_id = f"{exam_id}-p3-q20"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 73 + 2005 + variant * 97

    if variant == 0:
        # g(x) = f(x^2 - 2ax + m) with f'(x) having 2 simple roots u1 < u2 (optionally 1 double root u_dbl)
        # N(m) = 1 + 2 * #{u_k > m - a^2}
        # Integers m for 3 extrema: u1 <= m - a^2 < u2 <=> a^2 + u1 <= m < a^2 + u2 => exactly (u2 - u1) integers!
        presets = [
            (1, -1, 3, None), (2, 0, 5, 2), (1, -2, 3, None), (2, -1, 4, 1),
            (1, 0, 4, 2), (3, -2, 3, None), (2, 1, 6, 3), (1, -3, 2, -1),
            (2, -2, 4, 0), (1, 1, 5, None), (3, 0, 5, 2), (2, -3, 3, -1),
            (1, -2, 4, 1), (2, 2, 7, None), (3, -1, 4, 1), (1, 0, 6, 3),
        ]
        a, u1, u2, u_dbl = _pick_unique(presets, occ, salt)
        m_5 = a * a + u1 - 2         # u_min = u1 - 2 < u1 < u2 -> 5 extrema
        m_3 = a * a + u1 + 1         # u_min = u1 + 1 in [u1, u2) -> 3 extrema
        m_1 = a * a + u2 + 1         # u_min = u2 + 1 > u2 -> 1 extremum
        cnt_3 = u2 - u1              # exact count of integers m in [a^2+u1, a^2+u2-1]
        assert cnt_3 >= 3

        factors = [f"({fmt_poly([1, -u1])})", f"({fmt_poly([1, -u2])})"]
        if u_dbl is not None:
            factors.insert(1, f"({fmt_poly([1, -u_dbl])})^2")
        fp_tex = "".join(factors)
        u_poly = fmt_poly([1, -2 * a, 0])
        dbl_note = f"Nghiệm bội chẵn $u = {u_dbl}$ không làm đổi dấu $f'$. " if u_dbl is not None else ""

        instruction = (
            f"Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = {fp_tex}$ với mọi $x \\in \\mathbb{{R}}$. "
            f"Xét hàm hợp $g(x) = f({u_poly} + m)$ với $m$ là tham số thực. "
            f"Ghép mỗi yêu cầu ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            (f"Số điểm cực trị của $g(x)$ khi $m = {m_5}$", "$5$ điểm cực trị", f"{dbl_note}Khi $m = {m_5}$, đỉnh parabol $u_{{\\min}} = {m_5 - a * a} < {u1} < {u2}$ nên cả $u = {u1}$ và $u = {u2}$ đều cho $2$ nghiệm đơn khác ${a}$, cộng $x = {a}$ được $5$ điểm cực trị."),
            (f"Số điểm cực trị của $g(x)$ khi $m = {m_3}$", "$3$ điểm cực trị", f"Khi $m = {m_3}$, $u_{{\\min}} = {m_3 - a * a} \\in [{u1}; {u2})$ nên chỉ $u = {u2}$ tạo $2$ nghiệm đơn, cộng $x = {a}$ được $3$ điểm cực trị."),
            (f"Số điểm cực trị của $g(x)$ khi $m = {m_1}$", "$1$ điểm cực trị", f"Khi $m = {m_1}$, $u_{{\\min}} = {m_1 - a * a} > {u2}$ nên $g'(x)$ chỉ đổi dấu duy nhất tại $x = {a}$."),
            ("Số giá trị nguyên của $m$ để $g(x)$ có đúng $3$ điểm cực trị", f"${cnt_3}$ giá trị nguyên", f"Cần ${u1} \\le m - {a * a} < {u2} \\Leftrightarrow {a * a + u1} \\le m < {a * a + u2}$, có đúng ${cnt_3}$ giá trị nguyên."),
        ]
        distractors = [
            ("$2$ điểm cực trị", f"đồ thị $g(x)$ đối xứng qua $x = {a}$ nên số điểm cực trị luôn lẻ"),
            (f"${cnt_3 + 1}$ giá trị nguyên", f"lấy thừa đầu mút $m = {a * a + u2}$ (khi đó chỉ còn $1$ điểm cực trị)"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 20, instruction, pairs, distractors)

    elif variant == 1:
        # h(x) = f(|x| - m), f'(x) = (x - u1)(x - u2)(x - u3) -> N(m) = 1 + 2 * #{u_k > -m}
        # Integers m for 5 extrema: u1 <= -m < u2 <=> -u2 < m <= -u1 -> exactly (u2 - u1) integers!
        presets = [
            (-2, 1, 4), (-3, 1, 5), (-4, 0, 3), (-2, 2, 5),
            (-3, 2, 6), (-5, -1, 2), (-1, 3, 6), (-4, 1, 4),
            (-2, 3, 7), (-3, 0, 4), (-5, 0, 3), (-1, 2, 5),
            (-4, -1, 3), (-2, 1, 6), (-3, 3, 7), (-6, -1, 2),
        ]
        u1, u2, u3 = _pick_unique(presets, occ, salt)
        # m_7: -m < u1 => m = -u1 + 1 -> 7 extrema
        # m_5: u1 <= -m < u2 => m = -u2 + 1 -> 5 extrema
        # m_3: u2 <= -m < u3 => m = -u3 + 1 -> 3 extrema
        m_7 = -u1 + 1
        m_5 = -u2 + 1
        m_3 = -u3 + 1
        cnt_5 = u2 - u1
        assert len({m_7, m_5, m_3}) == 3 and cnt_5 >= 3

        fp_tex = f"({fmt_poly([1, -u1])})({fmt_poly([1, -u2])})({fmt_poly([1, -u3])})"
        instruction = (
            f"Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = {fp_tex}$ với mọi $x \\in \\mathbb{{R}}$. "
            f"Xét hàm số $h(x) = f(|x| - m)$ với $m$ là tham số thực. "
            f"Ghép mỗi yêu cầu ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            (f"Số điểm cực trị của $h(x)$ khi $m = {m_7}$", "$7$ điểm cực trị", f"Với $m = {m_7}$, ta xét các điểm cực trị của $f(u)$ thỏa $u > {-m_7}$ gồm cả $3$ nghiệm ${u1}, {u2}, {u3}$, nên có $2\\cdot 3 + 1 = 7$ điểm cực trị."),
            (f"Số điểm cực trị của $h(x)$ khi $m = {m_5}$", "$5$ điểm cực trị", f"Với $m = {m_5}$, có đúng $2$ nghiệm $u > {-m_5}$ (${u2}, {u3}$), nên có $2\\cdot 2 + 1 = 5$ điểm cực trị."),
            (f"Số điểm cực trị của $h(x)$ khi $m = {m_3}$", "$3$ điểm cực trị", f"Với $m = {m_3}$, chỉ có $1$ nghiệm $u > {-m_3}$ ($u = {u3}$), nên có $2\\cdot 1 + 1 = 3$ điểm cực trị."),
            ("Số giá trị nguyên của $m$ để $h(x)$ có đúng $5$ điểm cực trị", f"${cnt_5}$ giá trị nguyên", f"Cần ${u1} \\le -m < {u2} \\Leftrightarrow {-u2} < m \\le {-u1}$, có đúng ${cnt_5}$ giá trị nguyên."),
        ]
        distractors = [
            ("$1$ điểm cực trị", f"chỉ xảy ra khi $m \\le {-u3}$"),
            (f"${cnt_5 + 1}$ giá trị nguyên", f"lấy nhầm cả đầu mút $m = {-u2}$ (khi đó chỉ còn $3$ điểm cực trị)"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 20, instruction, pairs, distractors)

    elif variant == 2:
        # Composite function g(x) = f(x^2 - 2ax + m) read from SVG graph of f'(x)!
        presets = [
            (-1, 1, 3, 1), (-2, 0, 2, 1), (-2, 1, 3, 2), (-1, 2, 4, 1),
            (-3, -1, 2, 2), (0, 2, 4, 1), (-2, 0, 3, 2), (-1, 1, 4, 2),
            (-3, 0, 2, 1), (-2, 2, 4, 1), (-1, 2, 5, 2), (0, 1, 4, 1),
            (-3, 1, 3, 2), (-2, 1, 4, 1), (-1, 0, 3, 2), (0, 2, 5, 2),
        ]
        r1, r2, r3, a = _pick_unique(presets, occ, salt)
        fp_raw = lambda x: (x - r1) * (x - r2) * (x - r3)
        max_abs = max(abs(fp_raw(r1 + (r3 - r1) * i / 40.0)) for i in range(41))
        sc = 2.2 / max(max_abs, 1.0)

        svg_name = f"fp-comp-{code}.svg"
        svg_plotter.plot_cubic_or_derivative(
            func=lambda x: sc * fp_raw(x),
            x_range=(r1 - 1.1, r3 + 1.1), y_range=(-3.1, 3.1),
            x_ticks=list(range(r1 - 1, r3 + 2)), y_ticks=[-2, 0, 2],
            key_points=[(float(r1), 0.0, ""), (float(r2), 0.0, ""), (float(r3), 0.0, "")],
            curve_label="y = f'(x)",
            title="Đồ thị hàm số đạo hàm y = f'(x)",
            out_path=str(assets_dir / svg_name),
        )
        # g(x) = f(x^2 - 2ax + m), u_min = m - a^2
        m_7 = a * a + r1 - 1       # u_min < r1 -> 7 extrema
        m_5 = a * a + r1           # u_min = r1 in [r1, r2) -> 5 extrema
        m_3 = a * a + r2           # u_min = r2 in [r2, r3) -> 3 extrema
        cnt_5 = r2 - r1            # integers m in [a^2 + r1, a^2 + r2 - 1]
        u_poly = fmt_poly([1, -2 * a, 0])

        instruction = (
            f"Cho hàm số $y = f(x)$ có đồ thị đạo hàm $y = f'(x)$ cắt trục hoành tại ba điểm $x = {r1}$, $x = {r2}$, $x = {r3}$ như hình vẽ. "
            f"Xét hàm hợp $g(x) = f({u_poly} + m)$ với $m$ là tham số thực. "
            f"Ghép mỗi yêu cầu ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            (f"Số điểm cực trị của $g(x)$ khi $m = {m_7}$", "$7$ điểm cực trị", f"Khi $m = {m_7}$, $u_{{\\min}} = {r1 - 1} < {r1} < {r2} < {r3}$ nên có $1 + 2\\cdot 3 = 7$ điểm cực trị."),
            (f"Số điểm cực trị của $g(x)$ khi $m = {m_5}$", "$5$ điểm cực trị", f"Khi $m = {m_5}$, $u_{{\\min}} = {r1} \\in [{r1}; {r2})$ nên chỉ $u = {r2}, {r3}$ tạo mỗi nghiệm $2$ nghiệm đơn khác ${a}$, tổng $1 + 2\\cdot 2 = 5$ điểm cực trị."),
            (f"Số điểm cực trị của $g(x)$ khi $m = {m_3}$", "$3$ điểm cực trị", f"Khi $m = {m_3}$, $u_{{\\min}} = {r2} \\in [{r2}; {r3})$ nên chỉ $u = {r3}$ tạo $2$ nghiệm đơn, tổng $1 + 2\\cdot 1 = 3$ điểm cực trị."),
            ("Số giá trị nguyên của $m$ để $g(x)$ có đúng $5$ điểm cực trị", f"${cnt_5}$ giá trị nguyên", f"Cần ${r1} \\le m - {a * a} < {r2} \\Leftrightarrow {a * a + r1} \\le m < {a * a + r2}$, có đúng ${cnt_5}$ giá trị nguyên."),
        ]
        distractors = [
            ("$1$ điểm cực trị", f"chỉ xảy ra khi $m \\ge {a * a + r3}$"),
            (f"${cnt_5 + 1}$ giá trị nguyên", f"lấy thừa đầu mút $m = {a * a + r2}$"),
        ]
        return build_part3_item(
            rng, code, item_id, exam_id, 20, instruction, pairs, distractors,
            image=_asset_url(svg_name),
            image_caption=f"Đồ thị hàm số đạo hàm $y = f'(x)$ cắt trục $Ox$ tại $x = {r1}, {r2}, {r3}$.",
        )

    else:
        # Cubic extrema distance AB, line through extrema, and |f(x)| = m intersection!
        # f'(x) = 3*k*(x - x1)(x - (x1 + 2)) -> y_cd = f(x1), y_ct = f(x2) = y_cd - 4*k
        # Choose d_c so y_cd > 0 > y_ct and y_cd != |y_ct|!
        presets = [
            (1, -1, 1), (1, -1, 2), (1, 0, 3), (1, 0, 1),
            (1, 1, -1), (1, -2, 5), (2, -1, 1), (2, -1, 3),
            (2, 0, 5), (2, 0, 3), (2, 0, 7), (1, -1, 0),  # wait: check y_cd, y_ct for each!
            (1, -2, 3), (2, -1, -1), (2, 1, -3), (1, 1, 1),
        ]
        # Let's build guaranteed-valid presets where y_cd > 0 > y_ct and y_cd != -y_ct!
        valid_presets: List[Tuple[int, int, int]] = []
        for k in (1, 2):
            for x1 in (-2, -1, 0, 1):
                x2 = x1 + 2
                b_c = -3 * k * (x1 + 1)
                c_c = 3 * k * x1 * x2
                y1_0 = k * (x1 ** 3) + b_c * (x1 ** 2) + c_c * x1
                y2_0 = k * (x2 ** 3) + b_c * (x2 ** 2) + c_c * x2
                # Need y1_0 + d > 0 and y2_0 + d < 0 and (y1_0 + d) != -(y2_0 + d)
                for d_try in range(-y1_0 + 1, -y2_0):
                    y1_v = y1_0 + d_try
                    y2_v = y2_0 + d_try
                    if y1_v > 0 and y2_v < 0 and y1_v != -y2_v:
                        valid_presets.append((k, x1, d_try))
                        if len(valid_presets) >= 20:
                            break
                if len(valid_presets) >= 20:
                    break
            if len(valid_presets) >= 20:
                break

        k, x1, d_c = _pick_unique(valid_presets, occ, salt)
        x2 = x1 + 2
        b_c = -3 * k * (x1 + 1)
        c_c = 3 * k * x1 * x2
        y1 = k * (x1 ** 3) + b_c * (x1 ** 2) + c_c * x1 + d_c
        y2 = k * (x2 ** 3) + b_c * (x2 ** 2) + c_c * x2 + d_c
        assert y1 > 0 > y2 and y1 != -y2 and (y1 - y2) == 4 * k

        # Distance AB = sqrt(4 + 16*k^2) = 2*sqrt(1 + 4*k^2)
        ab_tex = fmt_sqrt_exact(4 + 16 * k * k)
        # Line through A(x1, y1) and B(x2, y2): slope = -2*k, y = -2k*x + (y1 + 2k*x1)
        line_b = y1 + 2 * k * x1
        line_eq = f"y = {fmt_poly([-2 * k, line_b])}"
        wrong_line = f"y = {fmt_poly([2 * k, line_b])}"
        m_small = min(y1, -y2)
        m_big = max(y1, -y2)

        f_tex = fmt_poly([k, b_c, c_c, d_c])
        instruction = (
            f"Cho hàm số bậc ba $y = f(x) = {f_tex}$ có hai điểm cực trị là $A, B$. "
            f"Ghép mỗi yếu tố hình học và tương giao ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        )
        pairs = [
            ("Độ dài đoạn thẳng $AB$ nối hai điểm cực trị", f"${ab_tex}$", f"Hai điểm cực trị là $A({x1}; {y1})$ và $B({x2}; {y2})$, suy ra $AB = \\sqrt{{2^2 + ({-4 * k})^2}} = {ab_tex}$."),
            ("Phương trình đường thẳng đi qua hai điểm cực trị $A, B$", f"${line_eq}$", f"Đường thẳng qua $A({x1}; {y1})$ và $B({x2}; {y2})$ có hệ số góc ${-2 * k}$, phương trình là ${line_eq}$."),
            ("Điều kiện của $m$ để phương trình $|f(x)| = m$ có $6$ nghiệm phân biệt", f"$0 < m < {m_small}$", f"Do $y_{{\\text{{CĐ}}}} = {y1} > 0 > {y2} = y_{{\\text{{CT}}}}$, phương trình $|f(x)| = m$ có $6$ nghiệm khi $0 < m < \\min({y1}; {-y2}) = {m_small}$."),
            (f"Số nghiệm thực của phương trình $|f(x)| = {m_big}$", "$3$ nghiệm", f"Một phương trình $f(x) = \\pm {m_big}$ tiếp xúc cực trị ($2$ nghiệm), phương trình còn lại cắt $1$ điểm ($1$ nghiệm), tổng là $3$ nghiệm."),
        ]
        distractors = [
            (f"${wrong_line}$", "nhầm dấu hệ số góc đường thẳng qua hai điểm cực trị"),
            (f"$0 < m < {m_big}$", f"khi ${m_small} < m < {m_big}$ phương trình $|f(x)| = m$ chỉ có $4$ nghiệm"),
        ]
        return build_part3_item(rng, code, item_id, exam_id, 20, instruction, pairs, distractors)


def generate_part3(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
) -> List[Dict[str, Any]]:
    """Generate all 5 Part 3 Matching 4×6 questions (Q16–Q20)."""
    generators = [
        gen_q16_graph_integral_match,
        gen_q17_dihedral_solid,
        gen_q18_oxyz_equations,
        gen_q19_mixed_match,
        gen_q20_composite_extrema,
    ]
    return [fn(rng, exam_num, exam_id, assets_dir, base_seed=base_seed) for fn in generators]
