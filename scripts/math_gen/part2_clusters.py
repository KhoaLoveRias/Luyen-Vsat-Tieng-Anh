"""Part 2 (Questions 10–15, 2 clusters × 3 MCQs) generators for V-SAT Math (GDPT 2018).

Expanded for 50-exam diversity:
- Cluster 1 (Q10–Q12): Equal coverage of 4 kinematics models (v(t) SVG graph, cubic S(t),
  linear a(t) + braking, and 2-stage uniform + decelerated motion) with >= 15 unique parameter sets each.
- Cluster 2 (Q13–Q15): 14 diverse real-world grouped-data contexts alternating 1-sample and
  2-sample comparison tables, covering R, Q1/Q3 classes, Me, Q1, Q3, IQR, mean, variance,
  std dev, translation invariance, dispersion comparison, and table-based probability.
"""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Sequence, Tuple

from . import svg_plotter
from .utils import (
    build_part2_cluster,
    build_part2_mcq,
    fmt_frac,
    fmt_num_vn,
    fmt_poly,
    fmt_tex,
    make_numeric_mcq_options,
    make_table,
    make_text_mcq_options,
)


def _asset_url(filename: str) -> str:
    return f"/exams/toan/assets/{filename}"


def _pick_unique(pool: Sequence[Any], occ: int, salt: int) -> Any:
    order = list(range(len(pool)))
    random.Random(salt).shuffle(order)
    return pool[order[occ % len(order)]]


def _unique_frac_mcq(
    rng: random.Random,
    correct_frac: Fraction,
    wrongs: Sequence[Fraction],
    unit_tex: str = "",
) -> Tuple[Dict[str, str], str]:
    """Build 4 strictly distinct MCQ options formatted as exact LaTeX Fractions."""
    c_str = f"${fmt_frac(correct_frac)}{unit_tex}$"
    seen = {c_str}
    w_strs: List[str] = []
    for w in wrongs:
        if w < 0:
            continue
        s = f"${fmt_frac(w)}{unit_tex}$"
        if s not in seen:
            seen.add(s)
            w_strs.append(s)
        if len(w_strs) == 3:
            break
    step = 1
    while len(w_strs) < 3:
        for delta in (Fraction(step, 1), Fraction(-step, 1), Fraction(step, 2)):
            cand = correct_frac + delta
            if cand > 0:
                s = f"${fmt_frac(cand)}{unit_tex}$"
                if s not in seen:
                    seen.add(s)
                    w_strs.append(s)
                    if len(w_strs) == 3:
                        break
        step += 1
    return make_text_mcq_options(rng, c_str, w_strs)


# ---------------------------------------------------------------------------
# Cụm 1 (Câu 10–12): Chuyển động thẳng (4 mô hình phủ đều 50 đề)
# ---------------------------------------------------------------------------
def gen_cluster1_kinematics(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan2_e{exam_num:03d}_01"
    cluster_id = f"{exam_id}-p2-c1"
    n_var = 4
    variant = (exam_num - 1) % n_var
    occ = (exam_num - 1) // n_var
    salt = base_seed * 53 + 1001 + variant * 71

    if variant == 0:
        # Model 0: Piecewise v(t) graph SVG (parabola [0, t1] + constant [t1, t2] + linear brake [t2, t3])
        params = [
            (4, 16, 10, 14, "đoàn tàu điện đô thị"),
            (4, 16, 12, 18, "tàu cao tốc thử nghiệm"),
            (6, 18, 12, 18, "đoàn tàu metro"),
            (6, 18, 14, 20, "xe điện tự hành"),
            (4, 24, 10, 16, "đoàn tàu hỏa nội đô"),
            (4, 24, 12, 18, "ô tô điện thử nghiệm"),
            (6, 36, 12, 18, "tàu đệm từ thử nghiệm"),
            (6, 36, 14, 22, "đoàn tàu cao tốc"),
            (8, 16, 14, 20, "xe buýt điện"),
            (8, 32, 16, 24, "tàu điện ngoại ô"),
            (4, 20, 10, 16, "ô tô thử nghiệm"),
            (6, 24, 12, 20, "đoàn tàu điện"),
            (8, 24, 16, 22, "xe vận tải chạy ray"),
            (4, 12, 10, 14, "robot vận chuyển"),
            (6, 27, 12, 18, "tàu điện đô thị"),
        ]
        t1, v_max, t2, t3, vehicle = _pick_unique(params, occ, salt)
        k_frac = Fraction(v_max, t1 * t1)
        b_frac = Fraction(2 * v_max, t1)
        v1_fn = lambda t: float(-k_frac * (t ** 2) + b_frac * t)
        v2_fn = lambda _t: float(v_max)
        v3_fn = lambda t: float(v_max) * (t3 - t) / (t3 - t2)

        t_q10 = t1 // 2
        a_q10 = -2 * k_frac * t_q10 + b_frac  # = v_max / t1
        s1 = Fraction(2 * v_max * t1, 3)
        s2 = Fraction(v_max * (t2 - t1), 1)
        s3 = Fraction(v_max * (t3 - t2), 2)
        s_total = s1 + s2 + s3

        svg_name = f"kinematics-vt-{code}.svg"
        svg_plotter.plot_velocity_graph(
            segments=[(0.0, float(t1), v1_fn), (float(t1), float(t2), v2_fn), (float(t2), float(t3), v3_fn)],
            key_points=[(0.0, 0.0), (float(t1), float(v_max)), (float(t2), float(v_max)), (float(t3), 0.0)],
            x_max=float(t3 + 2),
            y_max=float(v_max + max(4, v_max // 5)),
            x_ticks=[0, t1, t2, t3],
            y_ticks=[0, v_max // 2, v_max],
            title="Đồ thị vận tốc v(t) theo thời gian t",
            out_path=str(assets_dir / svg_name),
        )

        paragraphs = [
            (
                f"Một {vehicle} khởi hành từ trạng thái đứng yên và chuyển động thẳng trong ${t3}$ giây "
                f"với đồ thị vận tốc $v(t)$ ($\\text{{m/s}}$) theo thời gian $t$ ($\\text{{s}}$) như hình vẽ. "
                f"Trong ${t1}$ giây đầu, đồ thị là một cung Parabol có đỉnh tại điểm $({t1}; {v_max})$ và đi qua gốc tọa độ $O$; "
                f"từ giây thứ ${t1}$ đến giây thứ ${t2}$ phương tiện chạy đều với vận tốc ${v_max}\\text{{ m/s}}$; "
                f"từ giây thứ ${t2}$ đến giây thứ ${t3}$ phương tiện hãm phanh giảm tốc đều đến khi dừng hẳn."
            )
        ]

        opts10, ans10 = _unique_frac_mcq(
            rng, a_q10, [2 * a_q10, a_q10 / 2, a_q10 + 2, a_q10 + 1], unit_tex="\\text{ m/s}^2"
        )
        q10 = build_part2_mcq(
            f"{exam_id}-p2-q10", 10, "detail",
            f"Gia tốc tức thời của {vehicle} tại thời điểm $t = {t_q10}\\text{{ s}}$ bằng bao nhiêu?",
            opts10, ans10,
            (
                f"Trong $[0; {t1}]$, phương trình parabol đỉnh $({t1}; {v_max})$ qua $O(0;0)$ là "
                f"$v(t) = {fmt_poly([-k_frac, b_frac, 0], 't')}$. "
                f"Suy ra $a(t) = v'(t) = {fmt_poly([-2 * k_frac, b_frac], 't')}$, nên $a({t_q10}) = {fmt_frac(a_q10)}\\text{{ m/s}}^2$."
            ),
        )

        opts11, ans11 = _unique_frac_mcq(
            rng, s1,
            [Fraction(v_max * t1, 2), Fraction(v_max * t1, 3), Fraction(3 * v_max * t1, 4), Fraction(v_max * t1, 1)],
            unit_tex="\\text{ m}",
        )
        q11 = build_part2_mcq(
            f"{exam_id}-p2-q11", 11, "detail",
            f"Quãng đường {vehicle} đi được trong ${t1}$ giây đầu tiên là bao nhiêu?",
            opts11, ans11,
            (
                f"$S_1 = \\int_0^{{{t1}}} \\left({fmt_poly([-k_frac, b_frac, 0], 't')}\\right)\\,\\mathrm{{d}}t = "
                f"\\frac{{2}}{{3}}\\cdot {t1}\\cdot {v_max} = {fmt_frac(s1)}\\text{{ m}}$."
            ),
        )

        opts12, ans12 = _unique_frac_mcq(
            rng, s_total,
            [s_total + v_max, s_total - s3, Fraction(v_max * t1, 2) + s2 + s3, s_total + s3],
            unit_tex="\\text{ m}",
        )
        q12 = build_part2_mcq(
            f"{exam_id}-p2-q12", 12, "inference",
            f"Tổng quãng đường {vehicle} đã di chuyển được trong suốt ${t3}$ giây là bao nhiêu?",
            opts12, ans12,
            (
                f"$S_2 = {v_max}\\cdot({t2} - {t1}) = {fmt_frac(s2)}\\text{{ m}}$; "
                f"$S_3 = \\frac{{1}}{{2}}\\cdot {v_max}\\cdot({t3} - {t2}) = {fmt_frac(s3)}\\text{{ m}}$. "
                f"Tổng quãng đường $S = S_1 + S_2 + S_3 = {fmt_frac(s1)} + {fmt_frac(s2)} + {fmt_frac(s3)} = {fmt_frac(s_total)}\\text{{ m}}$."
            ),
        )

        return build_part2_cluster(
            code, cluster_id, exam_id,
            "Cụm 1: Bài toán chuyển động thẳng từ đồ thị vận tốc v(t)",
            "Đọc thông tin và quan sát đồ thị vận tốc bên dưới để trả lời các câu hỏi từ Câu 10 đến Câu 12.",
            paragraphs, [q10, q11, q12],
            image=_asset_url(svg_name),
            image_caption=f"Đồ thị vận tốc $v(t)$ của {vehicle} trong ${t3}$ giây chuyển động.",
        )

    elif variant == 1:
        # Model 1: Cubic displacement S(t) = -t^3 + b_s*t^2 + c_s*t
        # v(t) = -3(t - t_stop)(t + k_neg), peak at t_peak = (t_stop - k_neg)/2
        params = [
            (8, 2), (10, 4), (10, 2), (12, 4), (12, 2),
            (6, 2), (8, 4), (14, 2), (14, 4), (12, 6),
            (10, 6), (14, 6), (16, 4), (16, 6), (16, 2),
        ]
        t_stop, k_neg = _pick_unique(params, occ, salt)
        t_peak = (t_stop - k_neg) // 2
        b_s = 3 * t_peak
        c_s = 3 * t_stop * k_neg
        v_fn = lambda t: -3 * t * t + 2 * b_s * t + c_s
        s_fn = lambda t: -(t ** 3) + b_s * (t ** 2) + c_s * t
        v_max = v_fn(t_peak)
        s_stop = s_fn(t_stop)

        paragraphs = [
            (
                f"Một vật chuyển động thẳng theo phương trình quãng đường "
                f"$S(t) = {fmt_poly([-1, b_s, c_s, 0], 't')}$ (mét), trong đó $t \\ge 0$ tính bằng giây "
                f"(xét từ thời điểm $t = 0$ cho đến khi vật dừng hẳn)."
            )
        ]

        opts10, ans10 = make_numeric_mcq_options(
            rng, t_peak, [t_peak + 1, t_stop, 2 * t_peak, max(1, t_peak - 1)],
            lambda v: f"$t = {fmt_tex(v, 0)}\\text{{ s}}$",
            allow_negative=False, min_abs_diff=0.5,
        )
        q10 = build_part2_mcq(
            f"{exam_id}-p2-q10", 10, "detail",
            "Vận tốc của vật đạt giá trị lớn nhất tại thời điểm nào?",
            opts10, ans10,
            (
                f"$v(t) = S'(t) = {fmt_poly([-3, 2 * b_s, c_s], 't')}$. "
                f"$a(t) = v'(t) = {fmt_poly([-6, 2 * b_s], 't')} = 0 \\Leftrightarrow t = {t_peak}\\text{{ s}}$ (cực đại do hệ số bậc hai âm)."
            ),
        )

        opts11, ans11 = make_numeric_mcq_options(
            rng, v_max, [v_max - 12, v_max + 15, c_s, v_fn(1)],
            lambda v: f"${fmt_tex(v, 0)}\\text{{ m/s}}$",
            allow_negative=False, min_abs_diff=0.5,
        )
        q11 = build_part2_mcq(
            f"{exam_id}-p2-q11", 11, "detail",
            "Giá trị vận tốc lớn nhất của vật trong quá trình chuyển động là bao nhiêu?",
            opts11, ans11,
            f"Tại $t = {t_peak}\\text{{ s}}$, vận tốc lớn nhất $v_{{\\max}} = v({t_peak}) = {v_max}\\text{{ m/s}}$.",
        )

        opts12, ans12 = make_numeric_mcq_options(
            rng, s_stop, [s_stop - 48, s_stop + 64, s_fn(t_peak), s_stop // 2],
            lambda v: f"${fmt_tex(v, 0)}\\text{{ m}}$",
            allow_negative=False, min_abs_diff=0.5,
        )
        q12 = build_part2_mcq(
            f"{exam_id}-p2-q12", 12, "inference",
            "Tính quãng đường vật đi được kể từ lúc $t = 0$ đến thời điểm vật dừng hẳn.",
            opts12, ans12,
            (
                f"Vật dừng hẳn khi $v(t) = 0 \\Leftrightarrow -3(t - {t_stop})(t + {k_neg}) = 0 \\Rightarrow t = {t_stop}\\text{{ s}}$ (vì $t \\ge 0$). "
                f"Quãng đường đi được là $S({t_stop}) = {s_stop}\\text{{ m}}$."
            ),
        )

        return build_part2_cluster(
            code, cluster_id, exam_id,
            "Cụm 1: Khảo sát chuyển động thẳng từ phương trình quãng đường S(t)",
            "Đọc dữ kiện chuyển động dưới đây để trả lời các câu hỏi từ Câu 10 đến Câu 12.",
            paragraphs, [q10, q11, q12],
        )

    elif variant == 2:
        # Model 2: Linear acceleration a(t) = 2*p*t + c0 on [0, t1], starting at v(0) = v0, then braking at -d_brake
        params = [
            (1, 2, 0, 3, 3), (1, 4, 0, 3, 3), (1, 2, 0, 4, 4), (1, 4, 0, 4, 4),
            (1, 2, 4, 3, 5), (1, 3, 2, 4, 5), (2, 2, 0, 3, 4), (1, 6, 0, 3, 3),
            (1, 2, 0, 5, 5), (1, 4, 4, 4, 6), (2, 1, 0, 4, 6), (1, 5, 0, 4, 6),
            (1, 3, 0, 3, 6), (1, 2, 6, 4, 5), (2, 3, 0, 3, 3),
        ]
        p_acc, c0, v0, t1, d_brake = _pick_unique(params, occ, salt)
        v1 = p_acc * (t1 ** 2) + c0 * t1 + v0
        t_brake = Fraction(v1, d_brake)
        s1 = Fraction(p_acc * (t1 ** 3), 3) + Fraction(c0 * (t1 ** 2), 2) + Fraction(v0 * t1, 1)
        s2 = Fraction(v1, 2) * t_brake
        s_total = s1 + s2

        a_poly = fmt_poly([2 * p_acc, c0], "t")
        v_poly = fmt_poly([p_acc, c0, v0], "t")
        paragraphs = [
            (
                f"Một ô tô thử nghiệm bắt đầu chuyển động với vận tốc ban đầu $v(0) = {v0}\\text{{ m/s}}$ và "
                f"gia tốc biến thiên bậc nhất theo thời gian $a(t) = {a_poly}$ ($\\text{{m/s}}^2$) trong ${t1}$ giây đầu tiên. "
                f"Đúng tại thời điểm $t = {t1}\\text{{ s}}$, người lái đạp phanh để ô tô chuyển động chậm dần đều "
                f"với gia tốc không đổi $a_2 = -{d_brake}\\text{{ m/s}}^2$ cho đến khi dừng hẳn."
            )
        ]

        opts10, ans10 = make_numeric_mcq_options(
            rng, v1, [v1 + c0 + 2, max(1, v1 - t1), 2 * p_acc * t1 + c0, v1 + 6],
            lambda v: f"${fmt_tex(v, 0)}\\text{{ m/s}}$",
            allow_negative=False, min_abs_diff=0.5,
        )
        q10 = build_part2_mcq(
            f"{exam_id}-p2-q10", 10, "detail",
            f"Vận tốc của ô tô tại thời điểm bắt đầu đạp phanh ($t = {t1}\\text{{ s}}$) là bao nhiêu?",
            opts10, ans10,
            (
                f"Ta có $v(t) = v(0) + \\int_0^t ({a_poly})\\,\\mathrm{{d}}u = {v_poly}$. "
                f"Suy ra $v({t1}) = {v1}\\text{{ m/s}}$."
            ),
        )

        opts11, ans11 = _unique_frac_mcq(
            rng, t_brake, [t_brake + 2, t_brake - 1, t_brake + t1, t_brake * 2],
            unit_tex="\\text{ s}",
        )
        q11 = build_part2_mcq(
            f"{exam_id}-p2-q11", 11, "detail",
            "Kể từ lúc bắt đầu đạp phanh, sau bao lâu thì ô tô dừng hẳn?",
            opts11, ans11,
            f"Trong giai đoạn phanh: $v_2(\\tau) = {v1} - {d_brake}\\tau = 0 \\Leftrightarrow \\tau = \\frac{{{v1}}}{{{d_brake}}} = {fmt_frac(t_brake)}\\text{{ s}}$.",
        )

        opts12, ans12 = _unique_frac_mcq(
            rng, s_total, [s_total + 12, s2, s1 + 2 * s2, s_total - 10],
            unit_tex="\\text{ m}",
        )
        q12 = build_part2_mcq(
            f"{exam_id}-p2-q12", 12, "inference",
            "Tổng quãng đường ô tô đi được từ lúc $t = 0$ cho đến khi dừng hẳn là bao nhiêu?",
            opts12, ans12,
            (
                f"$S_1 = \\int_0^{{{t1}}} ({v_poly})\\,\\mathrm{{d}}t = {fmt_frac(s1)}\\text{{ m}}$; "
                f"$S_2 = \\int_0^{{{fmt_frac(t_brake)}}} ({v1} - {d_brake}\\tau)\\,\\mathrm{{d}}\\tau = {fmt_frac(s2)}\\text{{ m}}$. "
                f"Tổng quãng đường $S = S_1 + S_2 = {fmt_frac(s_total)}\\text{{ m}}$."
            ),
        )

        return build_part2_cluster(
            code, cluster_id, exam_id,
            "Cụm 1: Chuyển động thẳng với gia tốc bậc nhất a(t) và giai đoạn phanh",
            "Đọc dữ kiện chuyển động dưới đây để trả lời các câu hỏi từ Câu 10 đến Câu 12.",
            paragraphs, [q10, q11, q12],
        )

    else:
        # Model 3: 2-stage motion (uniform v0 for t1 seconds + constant braking deceleration -d)
        # v0 in m/s (with km/h given if divisible by 5 -> *3.6 exact!), obstacle at L m
        params = [
            (15, 2, 3, 80, "ô tô du lịch"), (20, 2, 4, 100, "xe khách đường dài"),
            (20, 3, 5, 110, "ô tô con"), (25, 2, 5, 120, "xe bán tải"),
            (30, 2, 6, 150, "xe thể thao"), (18, 2, 3, 100, "xe buýt nhanh"),
            (24, 2, 4, 130, "xe tải nhẹ"), (16, 3, 4, 90, "xe điện"),
            (24, 3, 6, 135, "ô tô 7 chỗ"), (15, 4, 5, 95, "xe con"),
            (30, 3, 5, 200, "ô tô chạy cao tốc"), (20, 4, 5, 130, "xe du lịch"),
            (12, 3, 3, 70, "xe giao hàng"), (28, 2, 4, 170, "ô tô chạy thử"),
            (18, 3, 6, 95, "xe điện đô thị"),
        ]
        v0, t1, d_brake, L_obs, vehicle = _pick_unique(params, occ, salt)
        t_brake = Fraction(v0, d_brake)
        s1 = Fraction(v0 * t1, 1)
        s2 = Fraction(v0 * v0, 2 * d_brake)
        s_tot = s1 + s2
        rem = Fraction(L_obs, 1) - s_tot
        assert rem > 0

        paragraphs = [
            (
                f"Một {vehicle} đang chạy thẳng đều trên đường với vận tốc không đổi $v_0 = {v0}\\text{{ m/s}}$. "
                f"Khi còn cách một chướng ngại vật phía trước đúng $L = {L_obs}\\text{{ m}}$, người lái bắt đầu phát hiện "
                f"nhưng phải mất $t_1 = {t1}\\text{{ s}}$ phản xạ (trong thời gian này xe vẫn giữ nguyên vận tốc $v_0$). "
                f"Ngay sau đó, người lái đạp phanh khiến xe chuyển động chậm dần đều theo quy luật "
                f"$v(\\tau) = {v0} - {d_brake}\\tau$ ($\\text{{m/s}}$, $\\tau \\ge 0$ tính từ lúc đạp phanh) cho đến khi dừng hẳn."
            )
        ]

        opts10, ans10 = _unique_frac_mcq(
            rng, t_brake, [t_brake + 1, t_brake + 2, max(Fraction(1, 2), t_brake - 1), t_brake + t1],
            unit_tex="\\text{ s}",
        )
        q10 = build_part2_mcq(
            f"{exam_id}-p2-q10", 10, "detail",
            f"Thời gian kể từ lúc người lái bắt đầu đạp phanh cho đến khi {vehicle} dừng hẳn là bao nhiêu?",
            opts10, ans10,
            f"Xe dừng hẳn khi $v(\\tau) = {v0} - {d_brake}\\tau = 0 \\Leftrightarrow \\tau = \\frac{{{v0}}}{{{d_brake}}} = {fmt_frac(t_brake)}\\text{{ s}}$.",
        )

        opts11, ans11 = _unique_frac_mcq(
            rng, s2, [s2 * 2, s2 + s1, s2 + 10, max(Fraction(1, 1), s2 - 10)],
            unit_tex="\\text{ m}",
        )
        q11 = build_part2_mcq(
            f"{exam_id}-p2-q11", 11, "detail",
            f"Quãng đường {vehicle} đi được trong riêng giai đoạn hãm phanh bằng bao nhiêu?",
            opts11, ans11,
            f"$S_2 = \\int_0^{{{fmt_frac(t_brake)}}} ({v0} - {d_brake}\\tau)\\,\\mathrm{{d}}\\tau = \\frac{{{v0}^2}}{{2\\cdot {d_brake}}} = {fmt_frac(s2)}\\text{{ m}}$.",
        )

        opts12, ans12 = _unique_frac_mcq(
            rng, rem, [s_tot, rem + s1, rem + 8, max(Fraction(1, 1), rem - 5)],
            unit_tex="\\text{ m}",
        )
        q12 = build_part2_mcq(
            f"{exam_id}-p2-q12", 12, "inference",
            f"Khi {vehicle} dừng hẳn thì còn cách chướng ngại vật một khoảng bao nhiêu mét?",
            opts12, ans12,
            (
                f"Quãng đường phản xạ là $S_1 = {v0}\\cdot {t1} = {fmt_frac(s1)}\\text{{ m}}$; "
                f"tổng quãng đường đã đi là $S = S_1 + S_2 = {fmt_frac(s_tot)}\\text{{ m}}$. "
                f"Khoảng cách còn lại đến chướng ngại vật là ${L_obs} - {fmt_frac(s_tot)} = {fmt_frac(rem)}\\text{{ m}}$."
            ),
        )

        return build_part2_cluster(
            code, cluster_id, exam_id,
            "Cụm 1: Bài toán chuyển động thẳng hai giai đoạn (đều và chậm dần đều)",
            "Đọc dữ kiện chuyển động hai giai đoạn dưới đây để trả lời các câu hỏi từ Câu 10 đến Câu 12.",
            paragraphs, [q10, q11, q12],
        )


# ---------------------------------------------------------------------------
# Cụm 2 (Câu 13–15): Mẫu số liệu ghép nhóm (14 ngữ cảnh, 1 mẫu & so sánh 2 mẫu)
# ---------------------------------------------------------------------------
def _grouped_quartile(
    edges: Sequence[Fraction], freqs: Sequence[int], k: int
) -> Tuple[Fraction, int, int, int]:
    """Compute exact grouped quartile Q_k (k in 1,2,3) using Fraction."""
    n = sum(freqs)
    pos = Fraction(k * n, 4)
    cum = 0
    for idx, f in enumerate(freqs):
        if cum + f >= pos:
            h = edges[idx + 1] - edges[idx]
            q_val = edges[idx] + (pos - cum) * (h / f)
            return q_val, idx, cum, f
        cum += f
    raise RuntimeError("Quartile computation failed")


def _grouped_stats(edges: Sequence[Fraction], freqs: Sequence[int]) -> Dict[str, Any]:
    n = sum(freqs)
    mids = [(edges[i] + edges[i + 1]) / 2 for i in range(len(freqs))]
    mean = sum(mids[i] * freqs[i] for i in range(len(freqs))) / n
    var = sum(freqs[i] * ((mids[i] - mean) ** 2) for i in range(len(freqs))) / n
    sd = math.sqrt(float(var))
    q1, i1, c1, f1 = _grouped_quartile(edges, freqs, 1)
    q2, i2, c2, f2 = _grouped_quartile(edges, freqs, 2)
    q3, i3, c3, f3 = _grouped_quartile(edges, freqs, 3)
    return {
        "n": n,
        "mids": mids,
        "mean": mean,
        "var": var,
        "sd": sd,
        "q1": q1, "i1": i1, "c1": c1, "f1": f1,
        "q2": q2, "i2": i2, "c2": c2, "f2": f2,
        "q3": q3, "i3": i3, "c3": c3, "f3": f3,
        "iqr": q3 - q1,
        "range": edges[-1] - edges[0],
    }


def _fmt_edge(e: Fraction) -> str:
    return fmt_tex(float(e), 2)


# 10 single-sample contexts + 4 two-sample comparison contexts = 14 distinct contexts!
SINGLE_SAMPLE_CONTEXTS: List[Dict[str, Any]] = [
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về thời gian tự học Toán mỗi tuần",
        "context": "Khảo sát thời gian tự học Toán mỗi tuần (đơn vị: giờ) của {n} học sinh lớp 12 tại một trường THPT, kết quả được tổng hợp trong bảng tần số ghép nhóm sau:",
        "table_title": "Bảng phân bố thời gian tự học Toán mỗi tuần của {n} học sinh",
        "col_label": "Thời gian (giờ)",
        "unit": "giờ",
        "edges": [2, 4, 6, 8, 10, 12],
        "base_freqs": [4, 10, 14, 8, 4],
        "shift": 2,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về thời gian ngủ mỗi đêm",
        "context": "Khảo sát thời gian ngủ trung bình mỗi đêm (đơn vị: giờ) của {n} học sinh trong giai đoạn ôn thi, người ta lập được bảng tần số ghép nhóm dưới đây:",
        "table_title": "Bảng phân bố thời gian ngủ mỗi đêm của {n} học sinh",
        "col_label": "Thời gian ngủ (giờ)",
        "unit": "giờ",
        "edges": [4, 5, 6, 7, 8, 9],
        "base_freqs": [6, 12, 18, 16, 8],
        "shift": 1,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về thời gian dùng mạng xã hội mỗi ngày",
        "context": "Thống kê thời gian sử dụng mạng xã hội mỗi ngày (đơn vị: phút) của {n} thanh thiếu niên tại một khu đô thị, ta thu được bảng ghép nhóm sau:",
        "table_title": "Bảng thời gian sử dụng mạng xã hội mỗi ngày của {n} người",
        "col_label": "Thời gian (phút)",
        "unit": "phút",
        "edges": [30, 60, 90, 120, 150, 180],
        "base_freqs": [8, 14, 22, 16, 12],
        "shift": 15,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về thành tích giải khối Rubik 3×3",
        "context": "Trong cuộc thi giải khối Rubik 3×3 của câu lạc bộ trí tuệ, thời gian hoàn thành (đơn vị: giây) của {n} thí sinh được thống kê ở bảng sau:",
        "table_title": "Bảng thời gian giải Rubik 3×3 của {n} thí sinh",
        "col_label": "Thời gian (giây)",
        "unit": "giây",
        "edges": [15, 25, 35, 45, 55, 65],
        "base_freqs": [6, 14, 20, 12, 8],
        "shift": 5,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về tuổi thọ của một loài động vật",
        "context": "Các nhà sinh học theo dõi tuổi thọ (đơn vị: năm) của {n} cá thể một loài động vật có vú tại khu bảo tồn và tổng hợp vào bảng tần số ghép nhóm dưới đây:",
        "table_title": "Bảng phân bố tuổi thọ của {n} cá thể động vật",
        "col_label": "Tuổi thọ (năm)",
        "unit": "năm",
        "edges": [6, 9, 12, 15, 18, 21],
        "base_freqs": [5, 11, 16, 10, 6],
        "shift": 3,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về doanh thu hằng ngày của cửa hàng",
        "context": "Ghi chép doanh thu mỗi ngày (đơn vị: triệu đồng) trong {n} ngày hoạt động liên tiếp của một cửa hàng cà phê, ta có bảng tần số ghép nhóm sau:",
        "table_title": "Bảng thống kê doanh thu ngày trong {n} ngày của cửa hàng",
        "col_label": "Doanh thu (triệu đồng)",
        "unit": "triệu đồng",
        "edges": [5, 10, 15, 20, 25, 30],
        "base_freqs": [4, 10, 16, 12, 6],
        "shift": 4,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về chiều cao cây giống lâm nghiệp",
        "context": "Đo chiều cao (đơn vị: cm) của {n} cây giống sau 3 tháng ươm tại trạm nghiên cứu nông nghiệp, kết quả được trình bày trong bảng ghép nhóm sau:",
        "table_title": "Bảng phân bố chiều cao của {n} cây giống sau 3 tháng",
        "col_label": "Chiều cao (cm)",
        "unit": "cm",
        "edges": [20, 30, 40, 50, 60, 70],
        "base_freqs": [6, 12, 20, 14, 8],
        "shift": 5,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về quãng đường chạy bộ hằng ngày",
        "context": "Thống kê quãng đường chạy bộ mỗi ngày (đơn vị: km) của {n} thành viên một câu lạc bộ thể thao trong tháng vừa qua, ta có bảng tần số ghép nhóm sau:",
        "table_title": "Bảng quãng đường chạy bộ hằng ngày của {n} thành viên",
        "col_label": "Quãng đường (km)",
        "unit": "km",
        "edges": [1, 3, 5, 7, 9, 11],
        "base_freqs": [8, 16, 24, 20, 12],
        "shift": 1,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về lượng điện tiêu thụ hằng tháng",
        "context": "Thống kê lượng điện tiêu thụ trong tháng (đơn vị: kWh) của {n} hộ gia đình tại một khu dân cư, ta thu được bảng tần số ghép nhóm dưới đây:",
        "table_title": "Bảng phân bố điện năng tiêu thụ tháng của {n} hộ gia đình",
        "col_label": "Điện năng (kWh)",
        "unit": "kWh",
        "edges": [100, 150, 200, 250, 300, 350],
        "base_freqs": [8, 16, 22, 14, 12],
        "shift": 20,
    },
    {
        "title": "Cụm 2: Mẫu số liệu ghép nhóm về số bước chân đi bộ mỗi ngày",
        "context": "Theo dõi số bước chân đi bộ mỗi ngày (đơn vị: nghìn bước) của {n} nhân viên văn phòng trong một tuần, kết quả được tổng hợp ở bảng sau:",
        "table_title": "Bảng thống kê số bước chân mỗi ngày của {n} nhân viên",
        "col_label": "Số bước (nghìn bước)",
        "unit": "nghìn bước",
        "edges": [2, 4, 6, 8, 10, 12],
        "base_freqs": [6, 14, 18, 10, 8],
        "shift": 2,
    },
]

TWO_SAMPLE_CONTEXTS: List[Dict[str, Any]] = [
    {
        "title": "Cụm 2: So sánh thành tích chạy cự ly 200 m của hai vận động viên",
        "context": "Huấn luyện viên thống kê thời gian chạy cự ly $200\\text{{ m}}$ (đơn vị: giây) trong {n} lần tập luyện của hai vận động viên An và Bình ở bảng ghép nhóm sau:",
        "table_title": "Bảng thành tích chạy 200 m (giây) của hai vận động viên",
        "col_label": "Thời gian (giây)",
        "unit": "giây",
        "edges": [21, 22, 23, 24, 25, 26],
        "row_a": "VĐV An",
        "row_b": "VĐV Bình",
        "freqs_a": [2, 8, 20, 8, 2],     # concentrated (smaller sd -> more stable)
        "freqs_b": [10, 6, 8, 6, 10],    # dispersed (larger sd)
    },
    {
        "title": "Cụm 2: So sánh độ cận thị của học sinh hai khối lớp",
        "context": "Phòng y tế trường học đo độ cận thị (đơn vị: điốp) của {n} học sinh đeo kính ở mỗi khối 11 và khối 12, kết quả tổng hợp trong bảng ghép nhóm sau:",
        "table_title": "Bảng phân bố độ cận thị (điốp) của học sinh khối 11 và khối 12",
        "col_label": "Độ cận (điốp)",
        "unit": "điốp",
        "edges": [Fraction(1, 2), Fraction(3, 2), Fraction(5, 2), Fraction(7, 2), Fraction(9, 2), Fraction(11, 2)],
        "row_a": "Khối 11",
        "row_b": "Khối 12",
        "freqs_a": [12, 10, 8, 10, 8],   # wider spread
        "freqs_b": [4, 10, 22, 8, 4],    # tighter spread
    },
    {
        "title": "Cụm 2: So sánh thời gian hoàn thành bài thi thử của hai lớp 12A và 12B",
        "context": "Thống kê thời gian hoàn thành bài kiểm tra Toán (đơn vị: phút) của {n} học sinh lớp 12A và {n} học sinh lớp 12B, giáo viên thu được bảng số liệu sau:",
        "table_title": "Bảng thời gian hoàn thành bài kiểm tra (phút) của lớp 12A và 12B",
        "col_label": "Thời gian (phút)",
        "unit": "phút",
        "edges": [40, 50, 60, 70, 80, 90],
        "row_a": "Lớp 12A",
        "row_b": "Lớp 12B",
        "freqs_a": [4, 12, 24, 12, 8],   # tighter
        "freqs_b": [14, 10, 12, 10, 14], # wider
    },
    {
        "title": "Cụm 2: So sánh khối lượng cam thu hoạch tại hai nông trại A và B",
        "context": "Kiểm tra khối lượng (đơn vị: gam) của {n} quả cam lấy ngẫu nhiên ở mỗi nông trại A và B, người ta lập được bảng tần số ghép nhóm dưới đây:",
        "table_title": "Bảng phân bố khối lượng cam (gam) của nông trại A và B",
        "col_label": "Khối lượng (gam)",
        "unit": "gam",
        "edges": [150, 180, 210, 240, 270, 300],
        "row_a": "Nông trại A",
        "row_b": "Nông trại B",
        "freqs_a": [12, 10, 8, 10, 12],  # wider
        "freqs_b": [4, 12, 20, 12, 4],   # tighter
    },
]


def gen_cluster2_statistics(
    rng: random.Random, exam_num: int, exam_id: str, assets_dir: Path, base_seed: int = 2026
) -> Dict[str, Any]:
    code = f"toan2_e{exam_num:03d}_02"
    cluster_id = f"{exam_id}-p2-c2"

    # Alternate 2-sample comparison every 3rd exam (~16-17 exams) and 1-sample on the rest (~33-34 exams)
    is_two_sample = (exam_num % 3 == 0)

    if is_two_sample:
        occ2 = (exam_num // 3) - 1
        ctx = TWO_SAMPLE_CONTEXTS[occ2 % len(TWO_SAMPLE_CONTEXTS)]
        # Perturb frequencies deterministically per occurrence so all 16 two-sample clusters are unique!
        k_pert = occ2 // len(TWO_SAMPLE_CONTEXTS)  # 0, 1, 2, 3, 4
        edges = [Fraction(e) for e in ctx["edges"]]
        # Apply symmetric/asymmetric perturbation keeping sum divisible by 4 and preserving clear sd separation
        delta_a = [0, k_pert, -2 * k_pert if ctx["freqs_a"][2] - 2 * k_pert >= 6 else 0, k_pert, 0]
        if ctx["freqs_a"][2] < 12:
            # Wide distribution: scale all by +2*k_pert or adjust middle/edges
            freqs_a = [f + k_pert * 2 for f in ctx["freqs_a"]]
            freqs_b = [f + (k_pert * 2 if i in (1, 2, 3) else 0) for i, f in enumerate(ctx["freqs_b"])]
            # Equalize N_a and N_b
            diff_n = sum(freqs_a) - sum(freqs_b)
            freqs_b[2] += diff_n
        else:
            freqs_a = [f + (k_pert * 2 if i in (1, 2, 3) else 0) for i, f in enumerate(ctx["freqs_a"])]
            freqs_b = [f + k_pert * 2 for f in ctx["freqs_b"]]
            diff_n = sum(freqs_b) - sum(freqs_a)
            freqs_a[2] += diff_n
        # Ensure totals are divisible by 4
        while sum(freqs_a) % 4 != 0:
            freqs_a[2] += 1
            freqs_b[2] += 1
        assert sum(freqs_a) == sum(freqs_b) and sum(freqs_a) % 4 == 0

        st_a = _grouped_stats(edges, freqs_a)
        st_b = _grouped_stats(edges, freqs_b)
        n_each = st_a["n"]
        assert abs(st_a["sd"] - st_b["sd"]) > 0.15

        headers = [ctx["col_label"]] + [f"$[{_fmt_edge(edges[i])}; {_fmt_edge(edges[i + 1])})$" for i in range(5)]
        rows = [
            [ctx["row_a"]] + [str(f) for f in freqs_a],
            [ctx["row_b"]] + [str(f) for f in freqs_b],
        ]
        tbl = make_table(ctx["table_title"], headers, rows)
        paragraphs = [ctx["context"].format(n=n_each)]

        # Q13: Mean of sample A (or B)
        ask_a = (occ2 % 2 == 0)
        target_st = st_a if ask_a else st_b
        target_name = ctx["row_a"] if ask_a else ctx["row_b"]
        step_e = float(edges[1] - edges[0])
        opts13, ans13 = make_numeric_mcq_options(
            rng, float(target_st["mean"]),
            [
                float(target_st["mean"]) + step_e * 0.35,
                float(target_st["mean"]) - step_e * 0.35,
                float(target_st["q2"]) + step_e * 0.6,
                float(target_st["mean"]) + step_e * 0.7,
            ],
            lambda v: f"${fmt_tex(v, 2)}$ {ctx['unit']}",
            allow_negative=False, min_abs_diff=0.05,
        )
        q13 = build_part2_mcq(
            f"{exam_id}-p2-q13", 13, "detail",
            f"Số trung bình cộng $\\bar{{x}}$ của mẫu số liệu thuộc **{target_name}** bằng bao nhiêu (làm tròn đến hàng phần trăm)?",
            opts13, ans13,
            (
                f"Giá trị đại diện các nhóm là ${', '.join(_fmt_edge(m) for m in target_st['mids'])}$. "
                f"Số trung bình $\\bar{{x}} = \\frac{{1}}{{{n_each}}}\\sum n_i c_i = {fmt_frac(target_st['mean'])} \\approx {fmt_tex(float(target_st['mean']), 2)}$ {ctx['unit']}."
            ),
        )

        # Q14: IQR of the other sample (or target sample)
        iqr_st = st_b if ask_a else st_a
        iqr_name = ctx["row_b"] if ask_a else ctx["row_a"]
        opts14, ans14 = make_numeric_mcq_options(
            rng, float(iqr_st["iqr"]),
            [
                float(iqr_st["iqr"]) + step_e * 0.4,
                max(0.1, float(iqr_st["iqr"]) - step_e * 0.35),
                float(iqr_st["q3"]),
                float(iqr_st["q1"]),
            ],
            lambda v: f"${fmt_tex(v, 2)}$",
            allow_negative=False, min_abs_diff=0.05,
        )
        q14 = build_part2_mcq(
            f"{exam_id}-p2-q14", 14, "detail",
            f"Khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của **{iqr_name}** bằng bao nhiêu (làm tròn đến hàng phần trăm)?",
            opts14, ans14,
            (
                f"Với **{iqr_name}** ($n = {n_each}$): $Q_1 = {fmt_frac(iqr_st['q1'])}$ và $Q_3 = {fmt_frac(iqr_st['q3'])}$. "
                f"Suy ra $\\Delta_Q = Q_3 - Q_1 = {fmt_frac(iqr_st['iqr'])} \\approx {fmt_tex(float(iqr_st['iqr']), 2)}$."
            ),
        )

        # Q15: Compare dispersion via standard deviation s_A vs s_B
        more_stable = ctx["row_a"] if st_a["sd"] < st_b["sd"] else ctx["row_b"]
        less_stable = ctx["row_b"] if st_a["sd"] < st_b["sd"] else ctx["row_a"]
        sd_a_s = fmt_tex(st_a["sd"], 2)
        sd_b_s = fmt_tex(st_b["sd"], 2)
        opts15, ans15 = make_text_mcq_options(
            rng,
            f"$s_1 \\approx {sd_a_s}$, $s_2 \\approx {sd_b_s}$ và số liệu của {more_stable} đồng đều (ổn định) hơn.",
            [
                f"$s_1 \\approx {sd_a_s}$, $s_2 \\approx {sd_b_s}$ và số liệu của {less_stable} đồng đều (ổn định) hơn.",
                f"$s_1 \\approx {sd_b_s}$, $s_2 \\approx {sd_a_s}$ và hai mẫu có mức độ phân tán hoàn toàn bằng nhau.",
                f"$s_1 \\approx {fmt_tex(float(st_a['var']), 2)}$, $s_2 \\approx {fmt_tex(float(st_b['var']), 2)}$ và {less_stable} ổn định hơn.",
            ],
        )
        q15 = build_part2_mcq(
            f"{exam_id}-p2-q15", 15, "inference",
            f"Gọi $s_1, s_2$ lần lượt là độ lệch chuẩn của {ctx['row_a']} và {ctx['row_b']}. Kết luận nào sau đây là đúng?",
            opts15, ans15,
            (
                f"Tính phương sai và độ lệch chuẩn hai mẫu: $s_1 = \\sqrt{{{fmt_frac(st_a['var'])}}} \\approx {sd_a_s}$ và "
                f"$s_2 = \\sqrt{{{fmt_frac(st_b['var'])}}} \\approx {sd_b_s}$. "
                f"Mẫu có độ lệch chuẩn nhỏ hơn thì ít phân tán (đồng đều) hơn, nên {more_stable} ổn định hơn."
            ),
        )

        return build_part2_cluster(
            code, cluster_id, exam_id,
            ctx["title"],
            "Dựa vào bảng tần số ghép nhóm so sánh hai mẫu dưới đây để trả lời các câu hỏi từ Câu 13 đến Câu 15.",
            paragraphs, [q13, q14, q15],
            tables=[tbl],
        )

    else:
        # Single-sample table (34 exams across 10 contexts -> 3–4 occurrences per context)
        occ1 = exam_num - 1 - (exam_num // 3)
        ctx = SINGLE_SAMPLE_CONTEXTS[occ1 % len(SINGLE_SAMPLE_CONTEXTS)]
        rep_idx = occ1 // len(SINGLE_SAMPLE_CONTEXTS)  # 0, 1, 2, 3
        edges = [Fraction(e) for e in ctx["edges"]]

        # Perturb base_freqs uniquely per rep_idx so N increases strictly (+0, +4, +8, +12)
        pert_patterns = [
            (0, 0, 0, 0, 0),
            (2, 0, 2, 0, 0),
            (0, 4, 2, 2, 0),
            (2, 2, 4, 2, 2),
        ]
        dp = pert_patterns[rep_idx % len(pert_patterns)]
        freqs = [ctx["base_freqs"][i] + dp[i] for i in range(5)]
        while sum(freqs) % 4 != 0:
            freqs[2] += 1

        st = _grouped_stats(edges, freqs)
        n_tot = st["n"]
        step_e = float(edges[1] - edges[0])

        headers = [ctx["col_label"]] + [f"$[{_fmt_edge(edges[i])}; {_fmt_edge(edges[i + 1])})$" for i in range(5)]
        rows = [["Tần số ($n_i$)"] + [str(f) for f in freqs]]
        tbl = make_table(ctx["table_title"].format(n=n_tot), headers, rows)
        paragraphs = [ctx["context"].format(n=n_tot)]

        # Q13: Cycle across 3 types: (0) Range R + Q1/Q3 class, (1) Median Me, (2) Mean x_bar
        q13_mode = occ1 % 3
        if q13_mode == 0:
            ask_q3 = (rep_idx % 2 == 1)
            q_lbl = "Q_3" if ask_q3 else "Q_1"
            q_name = "thứ ba" if ask_q3 else "thứ nhất"
            q_idx = st["i3"] if ask_q3 else st["i1"]
            other_idx = st["i2"] if q_idx != st["i2"] else (q_idx - 1 if q_idx > 0 else q_idx + 1)
            pos_val = (3 * n_tot // 4) if ask_q3 else (n_tot // 4)
            c_prev = st["c3"] if ask_q3 else st["c1"]
            f_cur = st["f3"] if ask_q3 else st["f1"]
            r_tex = _fmt_edge(st["range"])
            opts13, ans13 = make_text_mcq_options(
                rng,
                f"Khoảng biến thiên $R = {r_tex}$ và nhóm chứa tứ phân vị {q_name} ${q_lbl}$ là $[{_fmt_edge(edges[q_idx])}; {_fmt_edge(edges[q_idx + 1])})$.",
                [
                    f"Khoảng biến thiên $R = {_fmt_edge(st['range'] - (edges[1] - edges[0]))}$ và nhóm chứa ${q_lbl}$ là $[{_fmt_edge(edges[q_idx])}; {_fmt_edge(edges[q_idx + 1])})$.",
                    f"Khoảng biến thiên $R = {r_tex}$ và nhóm chứa tứ phân vị {q_name} ${q_lbl}$ là $[{_fmt_edge(edges[other_idx])}; {_fmt_edge(edges[other_idx + 1])})$.",
                    f"Khoảng biến thiên $R = {_fmt_edge(edges[-1])}$ và nhóm chứa ${q_lbl}$ là $[{_fmt_edge(edges[0])}; {_fmt_edge(edges[1])})$.",
                ],
            )
            q13 = build_part2_mcq(
                f"{exam_id}-p2-q13", 13, "detail",
                f"Nhận định nào sau đây đúng về khoảng biến thiên $R$ và nhóm chứa tứ phân vị {q_name} ${q_lbl}$ của mẫu số liệu trên?",
                opts13, ans13,
                (
                    f"Khoảng biến thiên $R = {_fmt_edge(edges[-1])} - {_fmt_edge(edges[0])} = {r_tex}$. "
                    f"Vị trí ${q_lbl}$ là ${pos_val}$; vì ${c_prev} < {pos_val} \\le {c_prev + f_cur}$ "
                    f"nên nhóm chứa ${q_lbl}$ là $[{_fmt_edge(edges[q_idx])}; {_fmt_edge(edges[q_idx + 1])})$."
                ),
            )
        elif q13_mode == 1:
            opts13, ans13 = make_numeric_mcq_options(
                rng, float(st["q2"]),
                [float(st["q2"]) + step_e * 0.4, float(st["q2"]) - step_e * 0.4, float(st["q1"]), float(st["q3"])],
                lambda v: f"${fmt_tex(v, 2)}$",
                allow_negative=False, min_abs_diff=0.05,
            )
            q13 = build_part2_mcq(
                f"{exam_id}-p2-q13", 13, "detail",
                "Trung vị $M_e$ của mẫu số liệu ghép nhóm trên bằng bao nhiêu (làm tròn đến hàng phần trăm nếu cần)?",
                opts13, ans13,
                (
                    f"Vị trí trung vị là $\\frac{{n}}{{2}} = {n_tot // 2}$, thuộc nhóm $[{_fmt_edge(edges[st['i2']])}; {_fmt_edge(edges[st['i2'] + 1])})$. "
                    f"$M_e = {_fmt_edge(edges[st['i2']])} + \\frac{{{n_tot // 2} - {st['c2']}}}{{{st['f2']}}}\\cdot {_fmt_edge(edges[1] - edges[0])} = {fmt_frac(st['q2'])} \\approx {fmt_tex(float(st['q2']), 2)}$."
                ),
            )
        else:
            opts13, ans13 = make_numeric_mcq_options(
                rng, float(st["mean"]),
                [float(st["mean"]) + step_e * 0.35, float(st["mean"]) - step_e * 0.35, float(st["q1"]), float(st["q3"])],
                lambda v: f"${fmt_tex(v, 2)}$ {ctx['unit']}",
                allow_negative=False, min_abs_diff=0.05,
            )
            q13 = build_part2_mcq(
                f"{exam_id}-p2-q13", 13, "detail",
                "Số trung bình cộng $\\bar{x}$ của mẫu số liệu ghép nhóm trên bằng bao nhiêu (làm tròn đến hàng phần trăm)?",
                opts13, ans13,
                (
                    f"Giá trị đại diện các nhóm là ${', '.join(_fmt_edge(m) for m in st['mids'])}$. "
                    f"Số trung bình $\\bar{{x}} = \\frac{{1}}{{{n_tot}}}\\sum_{{i=1}}^5 n_i c_i = {fmt_frac(st['mean'])} \\approx {fmt_tex(float(st['mean']), 2)}$ {ctx['unit']}."
                ),
            )

        # Q14: Alternate between IQR Delta_Q and Q1 / Q3 exact value
        if occ1 % 4 == 3:
            opts14, ans14 = make_numeric_mcq_options(
                rng, float(st["q3"]),
                [float(st["q3"]) + step_e * 0.3, float(st["q3"]) - step_e * 0.35, float(st["q2"]), float(st["iqr"])],
                lambda v: f"${fmt_tex(v, 2)}$",
                allow_negative=False, min_abs_diff=0.05,
            )
            q14 = build_part2_mcq(
                f"{exam_id}-p2-q14", 14, "detail",
                "Tứ phân vị thứ ba $Q_3$ của mẫu số liệu ghép nhóm trên bằng bao nhiêu (làm tròn đến $2$ chữ số sau dấu phẩy)?",
                opts14, ans14,
                (
                    f"Vị trí $Q_3$ là $\\frac{{3n}}{{4}} = {3 * n_tot // 4}$, thuộc nhóm $[{_fmt_edge(edges[st['i3']])}; {_fmt_edge(edges[st['i3'] + 1])})$. "
                    f"$Q_3 = {_fmt_edge(edges[st['i3']])} + \\frac{{{3 * n_tot // 4} - {st['c3']}}}{{{st['f3']}}}\\cdot {_fmt_edge(edges[1] - edges[0])} = {fmt_frac(st['q3'])} \\approx {fmt_tex(float(st['q3']), 2)}$."
                ),
            )
        else:
            opts14, ans14 = make_numeric_mcq_options(
                rng, float(st["iqr"]),
                [float(st["iqr"]) + step_e * 0.4, max(0.2, float(st["iqr"]) - step_e * 0.35), float(st["q3"]), float(st["q1"])],
                lambda v: f"${fmt_tex(v, 2)}$",
                allow_negative=False, min_abs_diff=0.05,
            )
            q14 = build_part2_mcq(
                f"{exam_id}-p2-q14", 14, "detail",
                "Khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của mẫu số liệu ghép nhóm trên bằng bao nhiêu (làm tròn đến $2$ chữ số sau dấu phẩy)?",
                opts14, ans14,
                (
                    f"Ta có $Q_1 = {fmt_frac(st['q1'])}$ và $Q_3 = {fmt_frac(st['q3'])}$. "
                    f"Suy ra $\\Delta_Q = Q_3 - Q_1 = {fmt_frac(st['iqr'])} \\approx {fmt_tex(float(st['iqr']), 2)}$."
                ),
            )

        # Q15: Cycle across 3 modes: (0) sd + translation invariance, (1) variance s^2, (2) table probability C_k^2 / C_n^2
        q15_mode = occ1 % 3
        if q15_mode == 0:
            shift_c = ctx["shift"]
            opts15, ans15 = make_text_mcq_options(
                rng,
                f"Độ lệch chuẩn $s \\approx {fmt_tex(st['sd'], 2)}$ và không đổi khi cộng thêm ${shift_c}$ {ctx['unit']} vào mọi số liệu.",
                [
                    f"Độ lệch chuẩn $s \\approx {fmt_tex(st['sd'], 2)}$ và tăng thêm đúng ${shift_c}$ {ctx['unit']} khi cộng thêm ${shift_c}$ {ctx['unit']} vào mọi số liệu.",
                    f"Phương sai $s^2 \\approx {fmt_tex(float(st['var']), 2)}$ và tăng gấp ${shift_c}$ lần khi tịnh tiến dữ liệu thêm ${shift_c}$ {ctx['unit']}.",
                    f"Độ lệch chuẩn $s \\approx {fmt_tex(float(st['var']), 2)}$ và giảm đi ${shift_c}$ {ctx['unit']} khi tịnh tiến dữ liệu.",
                ],
            )
            q15 = build_part2_mcq(
                f"{exam_id}-p2-q15", 15, "inference",
                f"Tính độ lệch chuẩn $s$ của mẫu số liệu trên và cho biết $s$ thay đổi thế nào nếu mọi giá trị đo đều tăng thêm ${shift_c}$ {ctx['unit']}?",
                opts15, ans15,
                (
                    f"Số trung bình $\\bar{{x}} = {fmt_frac(st['mean'])}$, phương sai $s^2 = {fmt_frac(st['var'])} \\approx {fmt_tex(float(st['var']), 2)}$, "
                    f"nên độ lệch chuẩn $s = \\sqrt{{s^2}} \\approx {fmt_tex(st['sd'], 2)}$. Khi cộng cùng một hằng số ${shift_c}$ vào mọi giá trị thì độ phân tán (phương sai, độ lệch chuẩn) bất biến."
                ),
            )
        elif q15_mode == 1:
            opts15, ans15 = make_numeric_mcq_options(
                rng, float(st["var"]),
                [st["sd"], float(st["var"]) + step_e * step_e * 0.25, max(0.1, float(st["var"]) - step_e * step_e * 0.2), float(st["mean"])],
                lambda v: f"${fmt_tex(v, 2)}$",
                allow_negative=False, min_abs_diff=0.05,
            )
            q15 = build_part2_mcq(
                f"{exam_id}-p2-q15", 15, "inference",
                "Phương sai $s^2$ của mẫu số liệu ghép nhóm trên bằng bao nhiêu (làm tròn đến hàng phần trăm)?",
                opts15, ans15,
                (
                    f"Số trung bình $\\bar{{x}} = {fmt_frac(st['mean'])} \\approx {fmt_tex(float(st['mean']), 2)}$. "
                    f"Phương sai $s^2 = \\frac{{1}}{{{n_tot}}}\\sum_{{i=1}}^5 n_i(c_i - \\bar{{x}})^2 = {fmt_frac(st['var'])} \\approx {fmt_tex(float(st['var']), 2)}$."
                ),
            )
        else:
            top_count = freqs[-1] + freqs[-2]
            prob_top2 = Fraction(math.comb(top_count, 2), math.comb(n_tot, 2))
            opts15, ans15 = _unique_frac_mcq(
                rng, prob_top2,
                [
                    Fraction(top_count, n_tot),
                    Fraction(top_count * top_count, n_tot * n_tot),
                    Fraction(math.comb(freqs[-1], 2), math.comb(n_tot, 2)),
                    Fraction(math.comb(freqs[0] + freqs[1], 2), math.comb(n_tot, 2)),
                ],
            )
            q15 = build_part2_mcq(
                f"{exam_id}-p2-q15", 15, "inference",
                f"Chọn ngẫu nhiên $2$ đối tượng trong số ${n_tot}$ đối tượng khảo sát trên. Xác suất để cả $2$ đối tượng được chọn đều có số liệu từ ${_fmt_edge(edges[-3])}$ {ctx['unit']} trở lên là bao nhiêu?",
                opts15, ans15,
                (
                    f"Số đối tượng có số liệu thuộc hai nhóm cuối là ${freqs[-2]} + {freqs[-1]} = {top_count}$. "
                    f"Xác suất cần tìm là $P = \\frac{{C_{{{top_count}}}^2}}{{C_{{{n_tot}}}^2}} = \\frac{{{math.comb(top_count, 2)}}}{{{math.comb(n_tot, 2)}}} = {fmt_frac(prob_top2)}$."
                ),
            )

        return build_part2_cluster(
            code, cluster_id, exam_id,
            ctx["title"],
            "Dựa vào bảng tần số ghép nhóm dưới đây để trả lời các câu hỏi từ Câu 13 đến Câu 15.",
            paragraphs, [q13, q14, q15],
            tables=[tbl],
        )


def generate_part2(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
) -> List[Dict[str, Any]]:
    """Generate 2 Part 2 clusters (6 MCQs total, Q10–Q15)."""
    return [
        gen_cluster1_kinematics(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
        gen_cluster2_statistics(rng, exam_num, exam_id, assets_dir, base_seed=base_seed),
    ]
