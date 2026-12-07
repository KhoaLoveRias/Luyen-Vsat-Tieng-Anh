"""Grade 11 - Chapter 1: Dao động (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import plot_energy_time, plot_shm_two_curves
from ..utils import (
    G_STD,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_tex,
    fmt_vn,
    make_statement,
    make_table,
)


def _phi_tex(num: int, den: int) -> str:
    """Format phase angle num*pi/den cleanly for KaTeX."""
    if num == 0:
        return "0"
    sign = "-" if num < 0 else ""
    an = abs(num)
    if den == 1:
        return f"{sign}\\pi" if an == 1 else f"{sign}{an}\\pi"
    if an == 1:
        return f"{sign}\\frac{{\\pi}}{{{den}}}"
    return f"{sign}\\frac{{{an}\\pi}}{{{den}}}"


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_shm_equation_xva(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    amp = rng.choice([4, 5, 6, 8, 10])
    omega_pi = rng.choice([2, 4, 5, 10])  # omega = omega_pi * pi rad/s
    period = 2.0 / omega_pi
    freq = omega_pi / 2.0
    phi_num, phi_den = rng.choice([(1, 3), (-1, 3), (1, 6), (-1, 2), (1, 2)])
    phi = phi_num * math.pi / phi_den
    phi_str = _phi_tex(phi_num, phi_den)
    sign_join = "+" if phi_num > 0 else ""

    x0 = amp * math.cos(phi)
    v0 = -amp * omega_pi * math.pi * math.sin(phi)
    vmax_pi = amp * omega_pi  # vmax = vmax_pi * pi cm/s
    amax_pi2 = amp * omega_pi * omega_pi  # amax = amax_pi2 * pi^2 cm/s^2
    amax_m = amax_pi2 * 10.0 / 100.0  # using pi^2 = 10 -> m/s^2

    content = (
        f"Một chất điểm dao động điều hòa dọc theo trục $Ox$ với phương trình li độ "
        f"$x = {amp}\\cos\\left({omega_pi}\\pi t {sign_join} {phi_str}\\right)\\text{{ (cm)}}$, "
        f"trong đó $t$ tính bằng giây ($\\text{{s}}$). Lấy $\\pi^2 = 10$."
    )

    f_T = rng.choice([True, False])
    f_vmax = rng.choice([True, False])
    f_dir = v0 > 0
    pool = [
        make_statement(
            f"Biên độ dao động của chất điểm là $A = {amp}\\text{{ cm}}$ và tần số góc là $\\omega = {omega_pi}\\pi\\text{{ rad/s}}$.",
            True,
            f"So sánh với phương trình chuẩn $x = A\\cos(\\omega t + \\varphi)$, ta đọc trực tiếp được "
            f"$A = {amp}\\text{{ cm}}$ và $\\omega = {omega_pi}\\pi\\text{{ rad/s}}$.",
        ),
        make_statement(
            f"Chu kì dao động của chất điểm là $T = {fmt_tex(period if f_T else period * 2.0, 2)}\\text{{ s}}$.",
            f_T,
            f"Chu kì dao động: $T = \\frac{{2\\pi}}{{\\omega}} = \\frac{{2\\pi}}{{{omega_pi}\\pi}} = {fmt_tex(period, 2)}\\text{{ s}}$.",
        ),
        make_statement(
            f"Tốc độ cực đại của chất điểm khi đi qua vị trí cân bằng là "
            f"$v_{{\\max}} = {vmax_pi if f_vmax else vmax_pi * 2}\\pi\\text{{ cm/s}}$.",
            f_vmax,
            f"Tốc độ cực đại: $v_{{\\max}} = \\omega A = {omega_pi}\\pi \\cdot {amp} = {vmax_pi}\\pi\\text{{ cm/s}}$.",
        ),
        make_statement(
            f"Gia tốc cực đại của chất điểm có độ lớn $a_{{\\max}} = {fmt_tex(amax_m, 1)}\\text{{ m/s}}^2$.",
            True,
            f"Độ lớn gia tốc cực đại: $a_{{\\max}} = \\omega^2 A = ({omega_pi}\\pi)^2 \\cdot {fmt_tex(amp / 100.0, 2)} "
            f"= {omega_pi * omega_pi} \\cdot 10 \\cdot {fmt_tex(amp / 100.0, 2)} = {fmt_tex(amax_m, 1)}\\text{{ m/s}}^2$.",
        ),
        make_statement(
            f"Tại thời điểm ban đầu $t = 0$, chất điểm đang chuyển động theo chiều {'dương' if f_dir else 'âm'} của trục $Ox$.",
            True,
            f"Tại $t = 0$, pha ban đầu là $\\varphi = {phi_str}$. Vận tốc ban đầu $v_0 = -\\omega A \\sin\\varphi "
            f"{'> 0' if f_dir else '< 0'}$ nên chất điểm chuyển động theo chiều {'dương' if f_dir else 'âm'} trục $Ox$.",
        ),
        make_statement(
            "Trong dao động điều hòa, vectơ gia tốc luôn ngược chiều với vectơ li độ và luôn hướng về vị trí cân bằng.",
            True,
            "Ta có $a = -\\omega^2 x$, nên gia tốc $a$ luôn trái dấu với li độ $x$ và vectơ gia tốc luôn hướng về vị trí cân bằng $O$.",
        ),
        make_statement(
            f"Tần số dao động của chất điểm là $f = {fmt_tex(freq * 2.0, 1)}\\text{{ Hz}}$.",
            False,
            f"Tần số dao động đúng là $f = \\frac{{\\omega}}{{2\\pi}} = \\frac{{{omega_pi}\\pi}}{{2\\pi}} = {fmt_tex(freq, 1)}\\text{{ Hz}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Phương trình li độ, vận tốc và gia tốc trong dao động điều hòa",
        content, pool,
    )


def p1_shm_two_curves_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (A1, A2, T, phi1_num, phi1_den, phi2_num, phi2_den, dphi_text, dphi_deg)
        (8, 6, 0.4, 0, 1, -1, 2, "\\frac{\\pi}{2}", 90),
        (10, 6, 0.8, 0, 1, -1, 2, "\\frac{\\pi}{2}", 90),
        (6, 4, 0.4, 0, 1, 1, 1, "\\pi", 180),
        (8, 4, 0.8, 0, 1, 0, 1, "0", 0),
    ]
    a1, a2, period, p1n, p1d, p2n, p2d, dphi_tex, dphi_deg = rng.choice(cases)
    phi1 = p1n * math.pi / p1d
    phi2 = p2n * math.pi / p2d
    freq = 1.0 / period
    omega_pi = 2.0 / period

    fname = f"osc-two-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_shm_two_curves(
            curves=[("Dao động (1)", float(a1), period, phi1), ("Dao động (2)", float(a2), period, phi2)],
            t_max=period * 1.5,
            x_max=float(max(a1, a2) + 2),
            t_step=period / 4.0,
            x_step=2.0,
            t_decimals=2,
            x_decimals=0,
            out_path=str(asset_dir / fname),
            title="Đồ thị li độ – thời gian của hai dao động điều hòa (1) và (2)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Đồ thị li độ – thời gian $x(t)$ của hai vật dao động điều hòa $(1)$ và $(2)$ được biểu diễn "
        f"như hình vẽ bên dưới. Quan sát đồ thị để xác định các đại lượng đặc trưng của hai dao động."
    )

    f_dphi = rng.choice([True, False])
    wrong_dphi = "\\frac{\\pi}{3}" if dphi_deg != 60 else "\\frac{\\pi}{2}"
    vmax1_pi = a1 * omega_pi
    pool = [
        make_statement(
            f"Biên độ của dao động $(1)$ là $A_1 = {a1}\\text{{ cm}}$ và của dao động $(2)$ là $A_2 = {a2}\\text{{ cm}}$.",
            True,
            f"Đọc đỉnh cao nhất của mỗi đường cong trên trục $Ox$: $A_1 = {a1}\\text{{ cm}}$ và $A_2 = {a2}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Hai vật dao động cùng chu kì $T = {fmt_tex(period, 2)}\\text{{ s}}$ và cùng tần số $f = {fmt_tex(freq, 2)}\\text{{ Hz}}$.",
            True,
            f"Mỗi đường cong hoàn thành $1$ dao động toàn phần sau $T = {fmt_tex(period, 2)}\\text{{ s}}$, "
            f"suy ra $f = 1/T = {fmt_tex(freq, 2)}\\text{{ Hz}}$.",
        ),
        make_statement(
            f"Độ lệch pha giữa hai dao động có độ lớn $|\\Delta\\varphi| = {dphi_tex if f_dphi else wrong_dphi}\\text{{ rad}}$.",
            f_dphi,
            f"Tại $t = 0$, dao động $(1)$ ở biên dương ($\\varphi_1 = 0$); dao động $(2)$ có pha ban đầu "
            f"$\\varphi_2 = {_phi_tex(p2n, p2d)}$, nên $|\\Delta\\varphi| = {dphi_tex}\\text{{ rad}}$ (${dphi_deg}^\\circ$).",
        ),
        make_statement(
            f"Tốc độ cực đại của vật $(1)$ bằng ${fmt_tex(vmax1_pi, 1)}\\pi\\text{{ cm/s}}$.",
            True,
            f"Ta có $\\omega = \\frac{{2\\pi}}{{T}} = {fmt_tex(omega_pi, 1)}\\pi\\text{{ rad/s}}$, suy ra "
            f"$v_{{1\\max}} = \\omega A_1 = {fmt_tex(vmax1_pi, 1)}\\pi\\text{{ cm/s}}$.",
        ),
        make_statement(
            f"Tỉ số tốc độ cực đại của vật $(1)$ so với vật $(2)$ là $\\frac{{v_{{1\\max}}}}{{v_{{2\\max}}}} = {fmt_tex(a1 / a2, 2)}$.",
            True,
            f"Vì hai vật có cùng tần số góc $\\omega$ nên $\\frac{{v_{{1\\max}}}}{{v_{{2\\max}}}} = \\frac{{A_1}}{{A_2}} = \\frac{{{a1}}}{{{a2}}} = {fmt_tex(a1 / a2, 2)}$.",
        ),
        make_statement(
            "Hai dao động có tần số khác nhau vì biên độ dao động của chúng không bằng nhau.",
            False,
            "Tần số và chu kì dao động không phụ thuộc vào biên độ; trên đồ thị cả hai đường cong đều lặp lại sau cùng một khoảng thời gian $T$.",
        ),
        make_statement(
            f"Tại thời điểm $t = {fmt_tex(period / 2.0, 2)}\\text{{ s}}$, vật $(1)$ đi qua vị trí cân bằng.",
            False,
            f"Tại $t = 0$, vật $(1)$ ở biên dương $x_1 = +{a1}\\text{{ cm}}$, nên sau nửa chu kì $t = T/2 = {fmt_tex(period / 2.0, 2)}\\text{{ s}}$, "
            f"vật $(1)$ đến biên âm $x_1 = -{a1}\\text{{ cm}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Đọc đồ thị li độ – thời gian của hai dao động điều hòa",
        content, pool,
        image=img_url,
        image_caption="Đồ thị $x(t)$ của hai dao động điều hòa $(1)$ và $(2)$." if img_url else None,
    )


def p1_energy_time_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (m_kg, k_nm, A_cm) -> W_mJ = 0.5 * k * (A/100)^2 * 1000
        (0.1, 40.0, 5.0),   # omega=20, T=0.314? Pick clean T with pi^2=10: k = m * (2*pi/T)^2
        (0.2, 50.0, 4.0),   # W = 40 mJ
        (0.25, 40.0, 5.0),  # W = 50 mJ
        (0.4, 100.0, 4.0),  # W = 80 mJ
    ]
    # Better: construct from clean T and m so T is exact decimal (pi^2 = 10)
    clean_cases = [
        # (m_kg, T_s, A_cm) -> omega^2 = 40 / T^2, k = m * 40 / T^2, W_mJ = 0.5*k*(A/100)^2*1000
        (0.1, 0.2, 4.0),   # omega^2=1000, k=100 N/m, W=80 mJ
        (0.2, 0.4, 6.0),   # omega^2=250, k=50 N/m, W=90 mJ
        (0.25, 0.5, 5.0),  # omega^2=160, k=40 N/m, W=50 mJ
        (0.4, 0.4, 4.0),   # omega^2=250, k=100 N/m, W=80 mJ
    ]
    m_kg, period, amp_cm = rng.choice(clean_cases)
    k_val = m_kg * 40.0 / (period * period)  # using pi^2 = 10
    w_mj = 0.5 * k_val * ((amp_cm / 100.0) ** 2) * 1000.0
    t_energy = period / 2.0

    fname = f"osc-energy-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_energy_time(
            w_max=w_mj,
            period=period,
            mode="Wt",
            phi_x_rad=0.0,
            t_unit="s",
            w_unit="mJ",
            symbolic_ticks=False,
            t_decimals=2,
            w_decimals=0,
            out_path=str(asset_dir / fname),
            title="Đồ thị biến thiên thế năng Wt theo thời gian t",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một con lắc lò xo gồm vật nặng khối lượng $m = {fmt_tex(m_kg * 1000, 0)}\\text{{ g}}$ dao động điều hòa "
        f"có đồ thị biến thiên thế năng đàn hồi $W_t$ theo thời gian $t$ như hình vẽ. Lấy $\\pi^2 = 10$."
    )

    f_te = rng.choice([True, False])
    f_k = rng.choice([True, False])
    pool = [
        make_statement(
            f"Cơ năng của con lắc lò xo bằng $W = {fmt_tex(w_mj, 0)}\\text{{ mJ}}$.",
            True,
            f"Cơ năng bằng thế năng cực đại đọc trực tiếp từ đỉnh đồ thị: $W = W_{{t\\max}} = {fmt_tex(w_mj, 0)}\\text{{ mJ}}$.",
        ),
        make_statement(
            f"Chu kì biến thiên của thế năng bằng ${fmt_tex(t_energy if f_te else period, 2)}\\text{{ s}}$, "
            f"bằng một nửa chu kì dao động của vật.",
            f_te,
            f"Từ đồ thị, thế năng lặp lại trạng thái cực đại sau mỗi khoảng thời gian $T' = {fmt_tex(t_energy, 2)}\\text{{ s}} = T/2$, "
            f"do đó chu kì dao động của vật là $T = {fmt_tex(period, 2)}\\text{{ s}}$.",
        ),
        make_statement(
            f"Độ cứng của lò xo là $k = {fmt_tex(k_val if f_k else k_val / 2.0, 0)}\\text{{ N/m}}$.",
            f_k,
            f"Với $T = {fmt_tex(period, 2)}\\text{{ s}}$ và $\\pi^2 = 10$, độ cứng $k = m\\omega^2 = m\\frac{{4\\pi^2}}{{T^2}} "
            f"= {fmt_tex(m_kg, 2)} \\cdot \\frac{{40}}{{{fmt_tex(period * period, 2)}}} = {fmt_tex(k_val, 0)}\\text{{ N/m}}$.",
        ),
        make_statement(
            f"Biên độ dao động của con lắc lò xo là $A = {fmt_tex(amp_cm, 1)}\\text{{ cm}}$.",
            True,
            f"Từ $W = \\frac{{1}}{{2}}kA^2 \\Rightarrow A = \\sqrt{{\\frac{{2W}}{{k}}}} = \\sqrt{{\\frac{{2 \\cdot {fmt_tex(w_mj * 1e-3, 3)}}}{{{fmt_tex(k_val, 0)}}}}} "
            f"= {fmt_tex(amp_cm / 100.0, 2)}\\text{{ m}} = {fmt_tex(amp_cm, 1)}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Tại thời điểm $t = {fmt_tex(period / 4.0, 2)}\\text{{ s}}$, thế năng bằng $0$ và động năng của vật đạt cực đại ${fmt_tex(w_mj, 0)}\\text{{ mJ}}$.",
            True,
            f"Tại $t = T/4 = {fmt_tex(period / 4.0, 2)}\\text{{ s}}$, đồ thị chỉ $W_t = 0$, vật qua vị trí cân bằng nên "
            f"$W_\\text{{đ}} = W - W_t = {fmt_tex(w_mj, 0)}\\text{{ mJ}}$.",
        ),
        make_statement(
            f"Khi động năng bằng thế năng thì mỗi dạng năng lượng đều bằng ${fmt_tex(w_mj / 2.0, 1)}\\text{{ mJ}}$ và li độ thỏa mãn $|x| = \\frac{{A}}{{\\sqrt{{2}}}}$.",
            True,
            f"Do cơ năng bảo toàn $W_\\text{{đ}} + W_t = W$, khi $W_\\text{{đ}} = W_t$ thì $W_t = W/2 = {fmt_tex(w_mj / 2.0, 1)}\\text{{ mJ}}$, "
            f"suy ra $\\frac{{1}}{{2}}kx^2 = \\frac{{1}}{{4}}kA^2 \\Rightarrow |x| = \\frac{{A}}{{\\sqrt{{2}}}}$.",
        ),
        make_statement(
            "Trong quá trình dao động điều hòa lí tưởng, cơ năng của con lắc biến thiên tuần hoàn theo thời gian với chu kì $T/2$.",
            False,
            "Thế năng và động năng biến thiên tuần hoàn với chu kì $T/2$, còn cơ năng (tổng động năng và thế năng) luôn được bảo toàn không đổi.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Đồ thị thế năng – thời gian và bảo toàn cơ năng con lắc lò xo",
        content, pool,
        image=img_url,
        image_caption="Đồ thị $W_t(t)$ của con lắc lò xo dao động điều hòa." if img_url else None,
    )


def p1_indep_and_distance(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Clean Pythagorean triples for (x1, v1/omega) and (x2, v2/omega)
    # A = 5*k -> (3k, 4k) and (4k, 3k)
    scale = rng.choice([1, 2])
    amp = 5 * scale
    omega = rng.choice([4, 5, 10])
    x1 = 3 * scale
    v1 = 4 * scale * omega
    x2 = 4 * scale
    v2 = 3 * scale * omega
    vmax = amp * omega
    amax = amp * omega * omega
    s_half = 2 * amp
    s_full = 4 * amp

    content = (
        f"Một vật dao động điều hòa trên trục $Ox$. Khi vật đi qua vị trí có li độ $x_1 = {x1}\\text{{ cm}}$ "
        f"thì tốc độ của vật là $v_1 = {v1}\\text{{ cm/s}}$. Khi vật đi qua vị trí có li độ $x_2 = {x2}\\text{{ cm}}$ "
        f"thì tốc độ của vật là $v_2 = {v2}\\text{{ cm/s}}$."
    )

    f_w = rng.choice([True, False])
    f_a = rng.choice([True, False])
    pool = [
        make_statement(
            f"Tần số góc của dao động là $\\omega = {omega if f_w else omega * 2}\\text{{ rad/s}}$.",
            f_w,
            f"Từ hệ thức độc lập $A^2 = x_1^2 + \\frac{{v_1^2}}{{\\omega^2}} = x_2^2 + \\frac{{v_2^2}}{{\\omega^2}}$, "
            f"suy ra $\\omega = \\sqrt{{\\frac{{v_1^2 - v_2^2}}{{x_2^2 - x_1^2}}}} = \\sqrt{{\\frac{{{v1}^2 - {v2}^2}}{{{x2}^2 - {x1}^2}}}} = {omega}\\text{{ rad/s}}$.",
        ),
        make_statement(
            f"Biên độ dao động của vật là $A = {amp if f_a else amp + 2}\\text{{ cm}}$.",
            f_a,
            f"Thay $\\omega = {omega}\\text{{ rad/s}}$ vào hệ thức độc lập: "
            f"$A = \\sqrt{{x_1^2 + \\left(\\frac{{v_1}}{{\\omega}}\\right)^2}} = \\sqrt{{{x1}^2 + {4 * scale}^2}} = {amp}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Tốc độ cực đại của vật bằng $v_{{\\max}} = {vmax}\\text{{ cm/s}}$.",
            True,
            f"Tốc độ cực đại $v_{{\\max}} = \\omega A = {omega} \\cdot {amp} = {vmax}\\text{{ cm/s}}$.",
        ),
        make_statement(
            f"Trong mọi khoảng thời gian bằng nửa chu kì $T/2$, quãng đường vật đi được luôn bằng ${s_half}\\text{{ cm}}$.",
            True,
            f"Bất kể xuất phát từ vị trí nào, trong nửa chu kì $T/2$ vật luôn đi được quãng đường $S = 2A = {s_half}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Trong $1$ chu kì dao động, quãng đường vật đi được là ${s_full}\\text{{ cm}}$ còn độ dịch chuyển bằng $0$.",
            True,
            f"Sau $1$ chu kì, vật trở về đúng vị trí cũ nên độ dịch chuyển bằng $0$, còn tổng quãng đường đi được là $4A = {s_full}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Độ lớn gia tốc cực đại của vật là $a_{{\\max}} = {amax * 2}\\text{{ cm/s}}^2$.",
            False,
            f"Độ lớn gia tốc cực đại đúng là $a_{{\\max}} = \\omega^2 A = {omega}^2 \\cdot {amp} = {amax}\\text{{ cm/s}}^2$.",
        ),
        make_statement(
            "Quãng đường vật đi được trong một phần tư chu kì $T/4$ luôn bằng đúng biên độ $A$ bất kể thời điểm bắt đầu.",
            False,
            "Quãng đường trong $T/4$ phụ thuộc vị trí xuất phát (đạt cực đại $A\\sqrt{2}$ quanh vị trí cân bằng và cực tiểu $A(2 - \\sqrt{2})$ quanh biên), chỉ bằng $A$ khi xuất phát từ biên hoặc vị trí cân bằng.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Hệ thức độc lập thời gian và quãng đường trong dao động điều hòa",
        content, pool,
    )


def p1_pendulum_energy_conversion(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Simple pendulum: l_m chosen with g = 9.8 or pi^2 = 9.87 -> use g = pi^2 m/s^2 for crisp T
    l_m = rng.choice([0.25, 0.64, 1.0, 1.44])
    period = 2.0 * math.sqrt(l_m)  # because g = pi^2 -> T = 2*pi*sqrt(l/pi^2) = 2*sqrt(l)
    m_kg = rng.choice([0.1, 0.2, 0.25])
    h_cm = rng.choice([2.0, 4.0, 5.0])  # max height above lowest point
    g_use = 10.0
    w_mj = m_kg * g_use * (h_cm / 100.0) * 1000.0
    vmax = math.sqrt(2.0 * g_use * (h_cm / 100.0))

    content = (
        f"Một con lắc đơn gồm quả cầu nhỏ khối lượng $m = {fmt_tex(m_kg * 1000, 0)}\\text{{ g}}$ treo vào sợi dây mảnh "
        f"không dãn dài $\\ell = {fmt_tex(l_m, 2)}\\text{{ m}}$ dao động điều hòa tại nơi có $g = \\pi^2 \\approx 10\\text{{ m/s}}^2$. "
        f"Tại vị trí biên, quả cầu ở độ cao $h_{{\\max}} = {fmt_tex(h_cm, 1)}\\text{{ cm}}$ so với vị trí cân bằng thấp nhất "
        f"(chọn mốc thế năng trọng trường tại vị trí cân bằng, bỏ qua ma sát)."
    )

    f_T = rng.choice([True, False])
    f_w = rng.choice([True, False])
    pool = [
        make_statement(
            f"Chu kì dao động nhỏ của con lắc đơn là $T = {fmt_tex(period if f_T else period * 2.0, 2)}\\text{{ s}}$.",
            f_T,
            f"Chu kì con lắc đơn: $T = 2\\pi\\sqrt{{\\frac{{\\ell}}{{g}}}} = 2\\pi\\sqrt{{\\frac{{{fmt_tex(l_m, 2)}}}{{\\pi^2}}}} = {fmt_tex(period, 2)}\\text{{ s}}$.",
        ),
        make_statement(
            f"Cơ năng của con lắc đơn bằng $W = {fmt_tex(w_mj if f_w else w_mj * 2.0, 1)}\\text{{ mJ}}$.",
            f_w,
            f"Cơ năng bằng thế năng cực đại ở vị trí biên: $W = mgh_{{\\max}} = {fmt_tex(m_kg, 2)} \\cdot 10 \\cdot {fmt_tex(h_cm / 100.0, 2)} "
            f"= {fmt_tex(w_mj, 1)}\\text{{ mJ}}$.",
        ),
        make_statement(
            f"Tốc độ của quả cầu khi đi qua vị trí cân bằng là $v_{{\\max}} = {fmt_tex(vmax, 2)}\\text{{ m/s}}$.",
            True,
            f"Bảo toàn cơ năng: $\\frac{{1}}{{2}}mv_{{\\max}}^2 = mgh_{{\\max}} \\Rightarrow v_{{\\max}} = \\sqrt{{2gh_{{\\max}}}} "
            f"= \\sqrt{{2 \\cdot 10 \\cdot {fmt_tex(h_cm / 100.0, 2)}}} \\approx {fmt_tex(vmax, 2)}\\text{{ m/s}}$.",
        ),
        make_statement(
            "Khi quả cầu đi từ vị trí biên về vị trí cân bằng, thế năng giảm dần còn động năng tăng dần sao cho tổng của chúng không đổi.",
            True,
            "Khi bỏ qua ma sát, cơ năng bảo toàn; đi từ biên về cân bằng độ cao $h$ giảm nên thế năng chuyển hóa dần thành động năng.",
        ),
        make_statement(
            "Nếu tăng khối lượng quả cầu lên gấp đôi (giữ nguyên chiều dài dây và biên độ góc) thì chu kì dao động tăng gấp đôi.",
            False,
            "Chu kì con lắc đơn $T = 2\\pi\\sqrt{\\ell/g}$ không phụ thuộc vào khối lượng quả cầu $m$.",
        ),
        make_statement(
            "Nếu tăng chiều dài dây treo lên $4$ lần tại cùng một địa điểm thì chu kì dao động của con lắc đơn tăng lên $2$ lần.",
            True,
            "Vì $T \\propto \\sqrt{\\ell}$, khi $\\ell$ tăng $4$ lần thì $T$ tăng $\\sqrt{4} = 2$ lần.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Biến đổi động năng – thế năng và chu kì con lắc đơn",
        content, pool,
    )


def p1_barton_resonance_damped(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    l_driver = rng.choice([50, 60, 80])
    l_list = [l_driver - 25, l_driver - 10, l_driver, l_driver + 15]
    rail_len = rng.choice([12.0, 15.0, 18.0, 20.0])  # m
    t_nat = rng.choice([1.2, 1.5, 2.0])  # s
    v_res_ms = rail_len / t_nat
    v_res_kmh = v_res_ms * 3.6

    tbl = make_table(
        "Chiều dài các con lắc treo trên sợi dây ngang trong thí nghiệm con lắc Barton",
        ["Con lắc", "Con lắc kích thích $X$", "Con lắc $(1)$", "Con lắc $(2)$", "Con lắc $(3)$", "Con lắc $(4)$"],
        [["Chiều dài dây ($\\text{cm}$)", f"${l_driver}$", f"${l_list[0]}$", f"${l_list[1]}$", f"${l_list[2]}$", f"${l_list[3]}$"]],
    )

    content = (
        f"Trong thí nghiệm con lắc Barton, con lắc kích thích $X$ (nặng) và bốn con lắc nhẹ $(1), (2), (3), (4)$ "
        f"có chiều dài như bảng dưới đây cùng treo trên một sợi dây căng ngang. Ngoài ra, xét một toa xe lửa "
        f"có chu kì dao động riêng của hệ lò xo giảm xóc là $T_0 = {fmt_tex(t_nat, 1)}\\text{{ s}}$ chạy trên "
        f"đường ray có các mối nối cách đều nhau $L = {fmt_tex(rail_len, 1)}\\text{{ m}}$."
    )

    f_v = rng.choice([True, False])
    pool = [
        make_statement(
            "Khi cho con lắc $X$ dao động, cả bốn con lắc $(1), (2), (3), (4)$ đều thực hiện dao động cưỡng bức với cùng tần số bằng tần số của con lắc $X$.",
            True,
            "Khi hệ ổn định, tần số của dao động cưỡng bức luôn bằng tần số của ngoại lực tuần hoàn kích thích (tần số của con lắc $X$).",
        ),
        make_statement(
            "Trong bốn con lắc nhẹ, con lắc $(3)$ dao động với biên độ lớn nhất do xảy ra hiện tượng cộng hưởng cơ.",
            True,
            f"Con lắc $(3)$ có chiều dài ${l_driver}\\text{{ cm}}$ bằng đúng chiều dài con lắc $X$, nên tần số riêng $f_3 = f_X$, xảy ra cộng hưởng cơ.",
        ),
        make_statement(
            f"Toa xe lửa bị xóc mạnh nhất (cộng hưởng) khi chạy với tốc độ "
            f"$v = {fmt_tex(v_res_kmh if f_v else v_res_kmh * 0.5, 1)}\\text{{ km/h}}$.",
            f_v,
            f"Cộng hưởng xảy ra khi thời gian đi giữa hai mối nối bằng $T_0$: "
            f"$v = \\frac{{L}}{{T_0}} = \\frac{{{fmt_tex(rail_len, 1)}}}{{{fmt_tex(t_nat, 1)}}} = {fmt_tex(v_res_ms, 2)}\\text{{ m/s}} "
            f"= {fmt_tex(v_res_kmh, 1)}\\text{{ km/h}}$.",
        ),
        make_statement(
            "Bộ giảm xóc trên ô tô và xe máy ứng dụng dao động tắt dần có lợi nhằm triệt tiêu nhanh các rung lắc khi xe đi qua chỗ gồ ghề.",
            True,
            "Lực cản dầu thủy lực trong bộ giảm xóc làm năng lượng dao động tiêu hao nhanh, đưa thân xe sớm trở lại trạng thái ổn định.",
        ),
        make_statement(
            "Trong dao động tắt dần, biên độ và năng lượng dao động giảm dần theo thời gian do lực cản của môi trường sinh công âm.",
            True,
            "Lực cản luôn ngược chiều chuyển động nên sinh công âm, chuyển hóa dần cơ năng thành nhiệt năng làm biên độ giảm dần.",
        ),
        make_statement(
            "Trong thí nghiệm con lắc Barton, con lắc $(4)$ có biên độ lớn nhất vì dây treo của nó dài nhất.",
            False,
            "Biên độ dao động cưỡng bức phụ thuộc vào mức độ gần nhau giữa tần số ngoại lực và tần số riêng; con lắc $(3)$ có cùng chiều dài với $X$ mới có biên độ lớn nhất.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Dao động tắt dần, hệ con lắc Barton và hiện tượng cộng hưởng cơ",
        content, pool,
        tables=[tbl],
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def p3_osc_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Tốc độ cực đại của vật dao động điều hòa", "$v_{\\max} = \\omega A$", "Vận tốc đạt cực đại $v_{\\max} = \\omega A$ khi vật qua vị trí cân bằng."),
        ("Độ lớn gia tốc cực đại của vật dao động điều hòa", "$a_{\\max} = \\omega^2 A$", "Gia tốc có độ lớn cực đại $a_{\\max} = \\omega^2 A$ tại hai vị trí biên."),
        ("Chu kì dao động của con lắc lò xo", "$T = 2\\pi\\sqrt{\\frac{m}{k}}$", "Con lắc lò xo có $\\omega = \\sqrt{k/m} \\Rightarrow T = 2\\pi\\sqrt{m/k}$."),
        ("Hệ thức độc lập thời gian giữa li độ và vận tốc", "$A^2 = x^2 + \\frac{v^2}{\\omega^2}$", "Vì $x$ và $v$ vuông pha nên $\\left(\\frac{x}{A}\\right)^2 + \\left(\\frac{v}{\\omega A}\\right)^2 = 1$."),
    ]
    distractors = [
        ("$T = 2\\pi\\sqrt{\\frac{k}{m}}$", "nhầm nghịch đảo công thức chu kì con lắc lò xo"),
        ("$W = \\frac{1}{2}kA$", "thiếu bình phương biên độ trong công thức cơ năng"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi đại lượng/hệ thức trong dao động điều hòa ở cột trái với công thức đúng tương ứng ở cột phải.",
        pairs, distractors,
    )


def p3_osc_graph_states(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    amp = rng.choice([4, 6, 8])
    period = rng.choice([0.4, 0.8])
    fname = f"osc-p3-graph-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_shm_two_curves(
            curves=[("x(t)", float(amp), period, 0.0)],
            t_max=period * 1.25,
            x_max=float(amp + 2),
            t_step=period / 4.0,
            x_step=2.0,
            t_decimals=2,
            x_decimals=0,
            out_path=str(asset_dir / fname),
            title="Đồ thị li độ x(t) của một vật dao động điều hòa",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    t1 = period / 4.0
    t2 = period / 2.0
    t3 = 3.0 * period / 4.0
    pairs = [
        ("Tại thời điểm $t = 0$", f"Vật ở biên dương ($x = +{amp}\\text{{ cm}}$), vận tốc $v = 0$, thế năng cực đại", "Đồ thị bắt đầu tại đỉnh $+A$, lúc này vận tốc bằng $0$ và thế năng đạt cực đại."),
        (f"Tại thời điểm $t = {fmt_tex(t1, 2)}\\text{{ s}}$", "Vật qua vị trí cân bằng theo chiều âm, động năng đạt cực đại", f"Tại $t = T/4 = {fmt_tex(t1, 2)}\\text{{ s}}$, đồ thị cắt trục hoành đi xuống nên $x = 0, v < 0$ và $W_\\text{{đ}} = W$."),
        (f"Tại thời điểm $t = {fmt_tex(t2, 2)}\\text{{ s}}$", f"Vật ở biên âm ($x = -{amp}\\text{{ cm}}$), gia tốc đạt giá trị cực đại dương", f"Tại $t = T/2 = {fmt_tex(t2, 2)}\\text{{ s}}$, $x = -A$ nên $a = -\\omega^2(-A) = +\\omega^2 A > 0$."),
        (f"Tại thời điểm $t = {fmt_tex(t3, 2)}\\text{{ s}}$", "Vật qua vị trí cân bằng theo chiều dương, gia tốc $a = 0$", f"Tại $t = 3T/4 = {fmt_tex(t3, 2)}\\text{{ s}}$, đồ thị cắt trục hoành đi lên nên $x = 0, a = 0, v = +v_{{\\max}}$."),
    ]
    distractors = [
        ("Vật đứng yên vĩnh viễn tại vị trí cân bằng", "nhiễu sai bản chất dao động điều hòa"),
        ("Động năng và thế năng cùng đồng thời bằng $0$", "nhiễu vi phạm định luật bảo toàn cơ năng"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Quan sát đồ thị li độ – thời gian $x(t)$ dưới đây và ghép mỗi thời điểm ở cột trái với trạng thái chuyển động đúng ở cột phải.",
        pairs, distractors,
        image=img_url,
        image_caption=f"Đồ thị $x(t)$ của vật dao động điều hòa biên độ $A = {amp}\\text{{ cm}}$, chu kì $T = {fmt_tex(period, 2)}\\text{{ s}}$." if img_url else None,
    )


def p3_osc_types_real_apps(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Cánh cửa tự đóng thủy lực và giảm xóc ô tô sau khi đi qua ổ gà", "Dao động tắt dần (cần thiết, có lợi)", "Lực cản nhớt làm tiêu hao nhanh cơ năng giúp giảm dao động kéo dài."),
        ("Đồng hồ quả lắc hoạt động đều đặn nhờ cơ cấu cót/pin bổ sung năng lượng mỗi chu kì", "Dao động duy trì", "Năng lượng được bù đúng bằng phần hao hụt trong mỗi chu kì, giữ nguyên tần số riêng."),
        ("Hộp đàn guitar gỗ rung theo dây đàn để khuếch đại âm thanh", "Hiện tượng cộng hưởng cơ có lợi", "Hộp cộng hưởng dao động mạnh khi tần số âm khớp với tần số riêng của không khí trong hộp."),
        ("Khung xe buýt rung lắc dữ dội khi chạy đúng tốc độ qua dãy gờ giảm tốc đều nhau", "Hiện tượng cộng hưởng cơ có hại", "Tần số kích thích từ các gờ khớp với tần số riêng của khung xe làm biên độ rung tăng đột ngột."),
    ]
    distractors = [
        ("Chuyển động thẳng biến đổi đều dưới tác dụng của trọng lực", "nhiễu không phải dao động tuần hoàn"),
        ("Dao động tự do lí tưởng không bao giờ chịu lực cản môi trường", "nhiễu không tương ứng với các hiện tượng thực tế nêu trên"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi hiện tượng hoặc ứng dụng thực tiễn ở cột trái với khái niệm dao động tương ứng ở cột phải.",
        pairs, distractors,
    )


def p3_osc_energy_positions(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    w_tot = rng.choice([40, 80, 100, 120])  # mJ
    tbl = make_table(
        "Thông số cơ năng của một con lắc lò xo dao động điều hòa",
        ["Đại lượng", "Cơ năng $W$", "Biên độ $A$"],
        [["Giá trị", f"${w_tot}\\text{{ mJ}}$", "$A$"]],
    )
    pairs = [
        ("Vị trí cân bằng $x = 0$", f"$W_t = 0$; $W_\\text{{đ}} = {w_tot}\\text{{ mJ}}$", "Tại $x = 0$, thế năng bằng $0$ và toàn bộ cơ năng là động năng."),
        ("Vị trí biên $x = \\pm A$", f"$W_t = {w_tot}\\text{{ mJ}}$; $W_\\text{{đ}} = 0$", "Tại hai biên, vận tốc bằng $0$ nên động năng bằng $0$, thế năng bằng cơ năng."),
        ("Vị trí $|x| = \\frac{A}{2}$", f"$W_t = {fmt_tex(w_tot / 4.0, 1)}\\text{{ mJ}}$; $W_\\text{{đ}} = {fmt_tex(3.0 * w_tot / 4.0, 1)}\\text{{ mJ}}$", "Vì $W_t = W(x/A)^2 = W/4$, nên $W_\\text{đ} = 3W/4$."),
        ("Vị trí $|x| = \\frac{A}{\\sqrt{2}}$", f"$W_t = W_\\text{{đ}} = {fmt_tex(w_tot / 2.0, 1)}\\text{{ mJ}}$", "Tại $|x| = A/\\sqrt{2}$, $W_t = W/2$ nên động năng bằng thế năng."),
    ]
    distractors = [
        (f"$W_t = {fmt_tex(3.0 * w_tot / 4.0, 1)}\\text{{ mJ}}$; $W_\\text{{đ}} = {fmt_tex(w_tot / 4.0, 1)}\\text{{ mJ}}$", "ứng với $|x| = A\\sqrt{3}/2$, không có trong cột trái"),
        (f"$W_t = {w_tot}\\text{{ mJ}}$; $W_\\text{{đ}} = {w_tot}\\text{{ mJ}}$", "nhiễu sai vì tổng vượt quá cơ năng $W$"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Dựa vào thông số cơ năng trong bảng, ghép mỗi vị trí li độ ở cột trái với cặp giá trị thế năng – động năng đúng ở cột phải.",
        pairs, distractors,
        tables=[tbl],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (EASY -> HARD)
# ===========================================================================
def p4_osc_period_freq(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_osc = rng.choice([20, 25, 40, 50, 60])
    dt = rng.choice([10, 16, 20, 25])
    freq = n_osc / dt
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một con lắc thực hiện được ${n_osc}$ dao động toàn phần trong khoảng thời gian ${dt}\\text{{ s}}$. "
            f"Tính tần số dao động của con lắc theo đơn vị $\\text{{Hz}}$."
        ),
        correct_val=freq,
        unit="Hz",
        decimals=2,
        explanation_vi=f"Tần số dao động là số dao động toàn phần trong $1\\text{{ s}}$: $f = \\frac{{N}}{{\\Delta t}} = \\frac{{{n_osc}}}{{{dt}}} = {fmt_tex(freq, 2)}\\text{{ Hz}}$.",
    )


def p4_osc_vmax(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    amp = rng.choice([4, 5, 6, 8, 10])
    omega = rng.choice([5, 6, 8, 10, 12])
    vmax = amp * omega
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một chất điểm dao động điều hòa với phương trình $x = {amp}\\cos\\left({omega}t + \\frac{{\\pi}}{{3}}\\right)\\text{{ (cm)}}$ "
            f"($t$ tính bằng $\\text{{s}}$). Tính tốc độ cực đại của chất điểm theo đơn vị $\\text{{cm/s}}$."
        ),
        correct_val=float(vmax),
        unit="cm/s",
        decimals=0,
        explanation_vi=f"Tốc độ cực đại $v_{{\\max}} = \\omega A = {omega} \\cdot {amp} = {vmax}\\text{{ cm/s}}$.",
    )


def p4_osc_spring_energy(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    k_val = rng.choice([40, 50, 80, 100, 120])
    amp_cm = rng.choice([4, 5, 6, 8])
    w_mj = 0.5 * k_val * ((amp_cm / 100.0) ** 2) * 1000.0
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một con lắc lò xo có độ cứng $k = {k_val}\\text{{ N/m}}$ dao động điều hòa với biên độ $A = {amp_cm}\\text{{ cm}}$. "
            f"Tính cơ năng của con lắc theo đơn vị $\\text{{mJ}}$."
        ),
        correct_val=w_mj,
        unit="mJ",
        decimals=1,
        explanation_vi=(
            f"Đổi $A = {fmt_tex(amp_cm / 100.0, 2)}\\text{{ m}}$. Cơ năng của con lắc:\n"
            f"$$W = \\frac{{1}}{{2}}kA^2 = \\frac{{1}}{{2}} \\cdot {k_val} \\cdot ({fmt_tex(amp_cm / 100.0, 2)})^2 = {fmt_tex(w_mj / 1000.0, 4)}\\text{{ J}} = {fmt_tex(w_mj, 1)}\\text{{ mJ}}$$"
        ),
    )


def p4_osc_graph_vmax(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    amp = rng.choice([4, 6, 8, 10])
    period = rng.choice([0.4, 0.5, 0.8])
    vmax = 2.0 * math.pi * amp / period
    fname = f"osc-p4-xt-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_shm_two_curves(
            curves=[("x(t)", float(amp), period, 0.0)],
            t_max=period * 1.5,
            x_max=float(amp + 2),
            t_step=period / 4.0,
            x_step=2.0,
            t_decimals=2,
            x_decimals=0,
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            "Đồ thị li độ – thời gian $x(t)$ của một vật dao động điều hòa được cho như hình vẽ. "
            "Lấy $\\pi = 3{,}14$, tính tốc độ cực đại của vật theo đơn vị $\\text{cm/s}$ (làm tròn đến $1$ chữ số sau dấu phẩy)."
        ),
        correct_val=round(2.0 * 3.14 * amp / period, 1),
        unit="cm/s",
        decimals=1,
        tolerance=0.2,
        image=img_url,
        image_caption="Đồ thị $x(t)$ của vật dao động điều hòa." if img_url else None,
        explanation_vi=(
            f"Từ đồ thị, biên độ $A = {amp}\\text{{ cm}}$ và chu kì $T = {fmt_tex(period, 2)}\\text{{ s}}$.\n"
            f"Tốc độ cực đại: $v_{{\\max}} = \\frac{{2\\pi A}}{{T}} = \\frac{{2 \\cdot 3{{,}}14 \\cdot {amp}}}{{{fmt_tex(period, 2)}}} \\approx {fmt_tex(2.0 * 3.14 * amp / period, 1)}\\text{{ cm/s}}$."
        ),
    )


def p4_osc_indep_amplitude(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Clean Pythagorean triple: A = 5*k or 10
    scale = rng.choice([1, 2])
    amp = 5 * scale
    omega = rng.choice([4, 5, 8, 10])
    x1 = 3 * scale
    v1 = 4 * scale * omega
    x2 = 4 * scale
    v2 = 3 * scale * omega
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một vật dao động điều hòa dọc theo trục $Ox$. Khi li độ $x_1 = {x1}\\text{{ cm}}$ thì tốc độ $v_1 = {v1}\\text{{ cm/s}}$; "
            f"khi li độ $x_2 = {x2}\\text{{ cm}}$ thì tốc độ $v_2 = {v2}\\text{{ cm/s}}$. "
            f"Tính biên độ dao động $A$ của vật theo đơn vị $\\text{{cm}}$."
        ),
        correct_val=float(amp),
        unit="cm",
        decimals=1,
        explanation_vi=(
            f"Từ $x_1^2 + \\frac{{v_1^2}}{{\\omega^2}} = x_2^2 + \\frac{{v_2^2}}{{\\omega^2}}$, suy ra "
            f"$\\omega = \\sqrt{{\\frac{{v_1^2 - v_2^2}}{{x_2^2 - x_1^2}}}} = {omega}\\text{{ rad/s}}$.\n"
            f"Biên độ dao động: $A = \\sqrt{{x_1^2 + (v_1/\\omega)^2}} = \\sqrt{{{x1}^2 + {4 * scale}^2}} = {amp}\\text{{ cm}}$."
        ),
    )


def p4_osc_resonance_speed(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    l_m = rng.choice([9.0, 12.0, 15.0, 18.0, 20.0])
    t0 = rng.choice([1.2, 1.5, 1.8, 2.0])
    v_ms = l_m / t0
    v_kmh = v_ms * 3.6
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một ô tô có hệ thống giảm xóc dao động riêng với chu kì $T_0 = {fmt_tex(t0, 1)}\\text{{ s}}$ chạy trên "
            f"một đoạn đường có các rãnh ngang cách đều nhau $L = {fmt_tex(l_m, 1)}\\text{{ m}}$. Tính tốc độ của ô tô "
            f"(theo đơn vị $\\text{{km/h}}$) để thân xe bị rung lắc mạnh nhất do cộng hưởng cơ."
        ),
        correct_val=v_kmh,
        unit="km/h",
        decimals=1,
        explanation_vi=(
            f"Cộng hưởng cơ xảy ra khi chu kì kích thích bằng chu kì riêng: $T = \\frac{{L}}{{v}} = T_0$.\n"
            f"$$v = \\frac{{L}}{{T_0}} = \\frac{{{fmt_tex(l_m, 1)}}}{{{fmt_tex(t0, 1)}}} = {fmt_tex(v_ms, 2)}\\text{{ m/s}} "
            f"= {fmt_tex(v_kmh, 1)}\\text{{ km/h}}$$"
        ),
    )


PART1_TEMPLATES = [
    ("osc_p1_equation_xva", p1_shm_equation_xva),
    ("osc_p1_two_curves", p1_shm_two_curves_graph),
    ("osc_p1_energy_time", p1_energy_time_graph),
    ("osc_p1_indep_distance", p1_indep_and_distance),
    ("osc_p1_pendulum_energy", p1_pendulum_energy_conversion),
    ("osc_p1_barton_resonance", p1_barton_resonance_damped),
]

PART3_TEMPLATES = [
    ("osc_p3_formulas", p3_osc_formulas),
    ("osc_p3_graph_states", p3_osc_graph_states),
    ("osc_p3_types_apps", p3_osc_types_real_apps),
    ("osc_p3_energy_pos", p3_osc_energy_positions),
]

PART4_TEMPLATES = [
    ("osc_p4_period_freq", p4_osc_period_freq),
    ("osc_p4_vmax", p4_osc_vmax),
    ("osc_p4_spring_energy", p4_osc_spring_energy),
    ("osc_p4_graph_vmax", p4_osc_graph_vmax),
    ("osc_p4_indep_amp", p4_osc_indep_amplitude),
    ("osc_p4_resonance_speed", p4_osc_resonance_speed),
]
