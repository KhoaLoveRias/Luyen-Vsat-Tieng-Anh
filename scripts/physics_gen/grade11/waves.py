"""Grade 11 - Chapter 2: Sóng (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import plot_standing_wave
from ..utils import (
    C_LIGHT,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_sci_tex,
    fmt_tex,
    make_statement,
    make_table,
)


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_transverse_phase_distance(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    freq = rng.choice([10, 20, 25, 40, 50])
    lam_cm = rng.choice([12, 16, 20, 24])
    v_ms = (lam_cm / 100.0) * freq
    amp_cm = rng.choice([3, 4])
    d_cm = lam_cm // 4  # quadrature -> delta phi = pi/2
    d_opp = lam_cm // 2  # opposite phase -> delta phi = pi
    # Max distance between two points separated by d = lam/2 along propagation axis when A=amp_cm:
    # Vertical delta u max = 2*A -> L_max = sqrt(d_opp^2 + (2A)^2)
    l_max_opp = math.hypot(d_opp, 2 * amp_cm)

    content = (
        f"Một sóng cơ hình sin lan truyền dọc theo một sợi dây rất dài nằm ngang theo trục $Ox$ với tần số "
        f"$f = {freq}\\text{{ Hz}}$, biên độ không đổi $A = {amp_cm}\\text{{ cm}}$ và bước sóng "
        f"$\\lambda = {lam_cm}\\text{{ cm}}$. Các phần tử dây dao động theo phương thẳng đứng vuông góc với phương truyền sóng."
    )

    f_v = rng.choice([True, False])
    f_phi = rng.choice([True, False])
    phi_stmt_tex = "\\frac{\\pi}{2}" if f_phi else "\\pi"
    pool = [
        make_statement(
            "Sóng truyền trên sợi dây này là sóng ngang vì phương dao động của các phần tử vuông góc với phương truyền sóng.",
            True,
            "Theo định nghĩa, sóng ngang có phương dao động của các phần tử môi trường vuông góc với phương truyền sóng.",
        ),
        make_statement(
            f"Tốc độ truyền sóng trên sợi dây là $v = {fmt_tex(v_ms if f_v else v_ms * 2.0, 1)}\\text{{ m/s}}$.",
            f_v,
            f"Tốc độ truyền sóng: $v = \\lambda f = {fmt_tex(lam_cm / 100.0, 2)} \\cdot {freq} = {fmt_tex(v_ms, 1)}\\text{{ m/s}}$.",
        ),
        make_statement(
            f"Hai phần tử dây cách nhau $d = {d_cm}\\text{{ cm}}$ dọc theo phương truyền sóng dao động lệch pha nhau "
            f"$\\Delta\\varphi = {phi_stmt_tex}\\text{{ rad}}$.",
            f_phi,
            f"Độ lệch pha: $\\Delta\\varphi = \\frac{{2\\pi d}}{{\\lambda}} = \\frac{{2\\pi \\cdot {d_cm}}}{{{lam_cm}}} = \\frac{{\\pi}}{{2}}\\text{{ rad}}$ (vuông pha).",
        ),
        make_statement(
            f"Hai phần tử dây cách nhau ${d_opp}\\text{{ cm}}$ dao động ngược pha nhau; khoảng cách lớn nhất giữa hai phần tử đó "
            f"trong quá trình truyền sóng xấp xỉ ${fmt_tex(l_max_opp, 1)}\\text{{ cm}}$.",
            True,
            f"Vì $d = \\lambda/2 = {d_opp}\\text{{ cm}}$ nên hai phần tử ngược pha, hiệu li độ cực đại $|\\Delta u|_{{\\max}} = 2A = {2 * amp_cm}\\text{{ cm}}$. "
            f"Khoảng cách cực đại: $D_{{\\max}} = \\sqrt{{d^2 + (2A)^2}} = \\sqrt{{{d_opp}^2 + {2 * amp_cm}^2}} \\approx {fmt_tex(l_max_opp, 1)}\\text{{ cm}}$.",
        ),
        make_statement(
            "Trong quá trình truyền sóng cơ, các phần tử vật chất của dây truyền đi dọc theo dây cùng với năng lượng sóng.",
            False,
            "Sóng cơ chỉ truyền pha dao động và năng lượng, còn các phần tử vật chất chỉ dao động tại chỗ quanh vị trí cân bằng của chúng.",
        ),
        make_statement(
            "Sóng âm truyền trong không khí và chất lỏng là sóng dọc, còn sóng cơ trên mặt nước và trên dây đàn là sóng ngang.",
            True,
            "Sóng dọc truyền được trong rắn, lỏng, khí (như sóng âm trong không khí); sóng ngang truyền trên bề mặt chất lỏng và trong chất rắn.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Sóng ngang, độ lệch pha và khoảng cách hai phần tử sóng",
        content, pool,
    )


def p1_interference_two_sources(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Choose non-integer AB / lam so maxima = 2*floor(AB/lam)+1, minima = 2*floor(AB/lam + 0.5) unambiguously
    cases = [
        # (freq_hz, v_cms, ab_cm) -> lam = v/f
        (20, 40.0, 11.0),   # lam=2.0, AB/lam=5.5 -> max=11, min=12
        (25, 60.0, 13.0),   # lam=2.4, AB/lam=5.417 -> max=11, min=10
        (40, 120.0, 14.0),  # lam=3.0, AB/lam=4.667 -> max=9, min=10
        (50, 100.0, 13.5),  # lam=2.0, AB/lam=6.75 -> max=13, min=14
    ]
    freq, v_cms, ab_cm = rng.choice(cases)
    lam_cm = v_cms / freq
    n_max = 2 * math.floor(ab_cm / lam_cm) + 1
    n_min = 2 * math.floor(ab_cm / lam_cm + 0.5)
    # Pick a point M with d2 - d1 = 2 * lam (maximum) or 1.5 * lam (minimum)
    d1_m = round(ab_cm * 0.6, 1)
    d2_m = round(d1_m + 2.0 * lam_cm, 1)

    content = (
        f"Trên mặt nước phẳng lặng có hai nguồn sóng kết hợp $A$ và $B$ cách nhau $AB = {fmt_tex(ab_cm, 1)}\\text{{ cm}}$, "
        f"dao động điều hòa cùng pha theo phương thẳng đứng với tần số $f = {freq}\\text{{ Hz}}$. "
        f"Tốc độ truyền sóng trên mặt nước là $v = {fmt_tex(v_cms, 0)}\\text{{ cm/s}}$."
    )

    f_max = rng.choice([True, False])
    f_lam = rng.choice([True, False])
    pool = [
        make_statement(
            f"Bước sóng của sóng truyền trên mặt nước là $\\lambda = {fmt_tex(lam_cm if f_lam else lam_cm * 2.0, 1)}\\text{{ cm}}$.",
            f_lam,
            f"Bước sóng: $\\lambda = \\frac{{v}}{{f}} = \\frac{{{fmt_tex(v_cms, 0)}}}{{{freq}}} = {fmt_tex(lam_cm, 1)}\\text{{ cm}}$.",
        ),
        make_statement(
            "Trung điểm $O$ của đoạn thẳng $AB$ là một điểm dao động với biên độ cực đại.",
            True,
            "Do hai nguồn dao động cùng pha nên đường trung trực của $AB$ (hiệu đường đi $d_2 - d_1 = 0$) là vân cực đại giao thoa trung tâm.",
        ),
        make_statement(
            f"Số điểm dao động với biên độ cực đại trên đoạn thẳng $AB$ là ${n_max if f_max else n_max - 2}$ điểm.",
            f_max,
            f"Số cực đại trên đoạn $AB$ (hai nguồn cùng pha): $N_{{\\max}} = 2\\left\\lfloor\\frac{{AB}}{{\\lambda}}\\right\\rfloor + 1 "
            f"= 2 \\cdot {math.floor(ab_cm / lam_cm)} + 1 = {n_max}$ điểm.",
        ),
        make_statement(
            f"Số điểm đứng yên (cực tiểu giao thoa) trên đoạn thẳng $AB$ là ${n_min}$ điểm.",
            True,
            f"Điều kiện cực tiểu: $-AB < (k + 0{{,}}5)\\lambda < AB \\Rightarrow -{fmt_tex(ab_cm / lam_cm + 0.5, 2)} < k < {fmt_tex(ab_cm / lam_cm - 0.5, 2)}$, "
            f"có đúng ${n_min}$ giá trị nguyên của $k$.",
        ),
        make_statement(
            f"Điểm $M$ trên mặt nước cách $A$ và $B$ lần lượt $d_1 = {fmt_tex(d1_m, 1)}\\text{{ cm}}$ và "
            f"$d_2 = {fmt_tex(d2_m, 1)}\\text{{ cm}}$ nằm trên đường cực đại giao thoa bậc $2$.",
            True,
            f"Hiệu đường đi $d_2 - d_1 = {fmt_tex(d2_m - d1_m, 1)}\\text{{ cm}} = 2\\lambda$ nên $M$ thuộc dãy cực đại bậc $k = 2$.",
        ),
        make_statement(
            f"Khoảng cách giữa hai điểm cực đại giao thoa liên tiếp trên đoạn thẳng $AB$ bằng ${fmt_tex(lam_cm, 1)}\\text{{ cm}}$.",
            False,
            f"Trên đoạn nối hai nguồn $AB$, khoảng cách giữa hai cực đại liên tiếp là $\\frac{{\\lambda}}{{2}} = {fmt_tex(lam_cm / 2.0, 2)}\\text{{ cm}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Giao thoa sóng cơ với hai nguồn kết hợp cùng pha",
        content, pool,
    )


def p1_standing_wave_fixed_fixed(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_loops = rng.choice([3, 4, 5])
    half_lam = rng.choice([15.0, 20.0, 25.0])  # cm
    length_cm = n_loops * half_lam
    lam_cm = 2.0 * half_lam
    freq = rng.choice([25, 40, 50])
    v_ms = (lam_cm / 100.0) * freq
    t_flat = 0.5 / freq  # time between two straight-string instants = T/2
    n_nodes = n_loops + 1

    fname = f"wav-sw-ff-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_standing_wave(
            n_loops=n_loops,
            length_cm=length_cm,
            mode="fixed_fixed",
            out_path=str(asset_dir / fname),
            title="Hình ảnh sóng dừng trên dây hai đầu cố định",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Trên một sợi dây đàn hồi dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$ có hai đầu cố định đang có sóng dừng "
        f"ổn định với hình ảnh như hình vẽ. Tần số dao động của nguồn phát sóng là $f = {freq}\\text{{ Hz}}$."
    )

    f_lam = rng.choice([True, False])
    f_v = rng.choice([True, False])
    pool = [
        make_statement(
            f"Trên sợi dây có ${n_loops}$ bụng sóng và ${n_nodes}$ nút sóng (tính cả hai đầu cố định).",
            True,
            f"Quan sát hình vẽ sóng dừng hai đầu cố định: có $k = {n_loops}$ bó sóng (bụng sóng) và $k + 1 = {n_nodes}$ nút sóng.",
        ),
        make_statement(
            f"Bước sóng của sóng truyền trên dây là $\\lambda = {fmt_tex(lam_cm if f_lam else half_lam, 0)}\\text{{ cm}}$.",
            f_lam,
            f"Với hai đầu cố định, $\\ell = k\\frac{{\\lambda}}{{2}} \\Rightarrow \\lambda = \\frac{{2\\ell}}{{k}} = \\frac{{2 \\cdot {fmt_tex(length_cm, 0)}}}{{{n_loops}}} = {fmt_tex(lam_cm, 0)}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Tốc độ truyền sóng trên dây bằng $v = {fmt_tex(v_ms if f_v else v_ms / 2.0, 1)}\\text{{ m/s}}$.",
            f_v,
            f"Tốc độ truyền sóng: $v = \\lambda f = {fmt_tex(lam_cm / 100.0, 2)} \\cdot {freq} = {fmt_tex(v_ms, 1)}\\text{{ m/s}}$.",
        ),
        make_statement(
            f"Khoảng thời gian giữa hai lần liên tiếp sợi dây duỗi thẳng là $\\Delta t = {fmt_tex(t_flat * 1000, 1)}\\text{{ ms}}$.",
            True,
            f"Trong sóng dừng, dây duỗi thẳng hai lần trong mỗi chu kì nên $\\Delta t = \\frac{{T}}{{2}} = \\frac{{1}}{{2f}} = \\frac{{1}}{{2 \\cdot {freq}}} = {fmt_tex(t_flat * 1000, 1)}\\text{{ ms}}$.",
        ),
        make_statement(
            f"Khoảng cách giữa hai nút sóng liên tiếp trên dây là ${fmt_tex(half_lam, 0)}\\text{{ cm}}$.",
            True,
            f"Hai nút liên tiếp cách nhau $\\frac{{\\lambda}}{{2}} = {fmt_tex(half_lam, 0)}\\text{{ cm}}$.",
        ),
        make_statement(
            "Mọi điểm nằm trong cùng một bó sóng luôn dao động cùng pha với nhau, còn hai điểm thuộc hai bó sóng liền kề dao động ngược pha nhau.",
            True,
            "Đây là tính chất cơ bản về pha của sóng dừng trên dây: cùng bó thì cùng pha, hai bó kề nhau thì ngược pha.",
        ),
        make_statement(
            f"Khoảng cách giữa một nút sóng và một bụng sóng liền kề bằng ${fmt_tex(half_lam, 0)}\\text{{ cm}}$.",
            False,
            f"Khoảng cách giữa một nút và một bụng liền kề là $\\frac{{\\lambda}}{{4}} = {fmt_tex(lam_cm / 4.0, 1)}\\text{{ cm}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Sóng dừng trên sợi dây hai đầu cố định",
        content, pool,
        image=img_url,
        image_caption=f"Sóng dừng trên dây dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$ có hai đầu cố định." if img_url else None,
    )


def p1_standing_wave_fixed_free(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_ant = rng.choice([2, 3, 4])  # number of antinodes = number of nodes = n_ant; L = (2*n_ant - 1) * lam/4
    odd_k = 2 * n_ant - 1
    q_lam = rng.choice([10.0, 15.0, 20.0])  # lam/4 in cm
    length_cm = odd_k * q_lam
    lam_cm = 4.0 * q_lam
    v_ms = rng.choice([12.0, 16.0, 24.0])
    freq = v_ms / (lam_cm / 100.0)
    f_fund = v_ms / (4.0 * (length_cm / 100.0))  # fundamental frequency

    fname = f"wav-sw-fr-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_standing_wave(
            n_loops=n_ant,
            length_cm=length_cm,
            mode="fixed_free",
            out_path=str(asset_dir / fname),
            title="Sóng dừng trên dây một đầu cố định, một đầu tự do",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một sợi dây đàn hồi dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$ có một đầu cố định và một đầu tự do "
        f"đang có sóng dừng ổn định như hình vẽ. Biết tốc độ truyền sóng trên dây là $v = {fmt_tex(v_ms, 0)}\\text{{ m/s}}$."
    )

    f_lam = rng.choice([True, False])
    f_f = rng.choice([True, False])
    pool = [
        make_statement(
            f"Trên dây có ${n_ant}$ nút sóng và ${n_ant}$ bụng sóng (tính cả hai đầu dây).",
            True,
            f"Với một đầu cố định (nút) và một đầu tự do (bụng), số nút luôn bằng số bụng và bằng ${n_ant}$.",
        ),
        make_statement(
            f"Bước sóng của sóng truyền trên dây là $\\lambda = {fmt_tex(lam_cm if f_lam else lam_cm / 2.0, 0)}\\text{{ cm}}$.",
            f_lam,
            f"Điều kiện sóng dừng một đầu cố định, một đầu tự do: $\\ell = {odd_k}\\frac{{\\lambda}}{{4}} \\Rightarrow \\lambda = \\frac{{4\\ell}}{{{odd_k}}} = {fmt_tex(lam_cm, 0)}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Tần số của sóng trên dây bằng $f = {fmt_tex(freq if f_f else freq / 2.0, 1)}\\text{{ Hz}}$.",
            f_f,
            f"Tần số sóng: $f = \\frac{{v}}{{\\lambda}} = \\frac{{{fmt_tex(v_ms, 0)}}}{{{fmt_tex(lam_cm / 100.0, 2)}}} = {fmt_tex(freq, 1)}\\text{{ Hz}}$.",
        ),
        make_statement(
            f"Tần số nhỏ nhất để tạo được sóng dừng trên sợi dây này (họa âm cơ bản) là $f_1 = {fmt_tex(f_fund, 1)}\\text{{ Hz}}$.",
            True,
            f"Ứng với $1$ nút và $1$ bụng ($\\ell = \\lambda_1/4$), $f_1 = \\frac{{v}}{{4\\ell}} = \\frac{{{fmt_tex(v_ms, 0)}}}{{4 \\cdot {fmt_tex(length_cm / 100.0, 2)}}} = {fmt_tex(f_fund, 1)}\\text{{ Hz}}$.",
        ),
        make_statement(
            "Tương tự ống sáo một đầu kín – một đầu hở, các tần số cộng hưởng tạo sóng dừng chỉ gồm các bội số lẻ của tần số cơ bản ($f_1, 3f_1, 5f_1,\\dots$).",
            True,
            "Từ $\\ell = (2n+1)\\frac{\\lambda}{4} \\Rightarrow f_n = (2n+1)\\frac{v}{4\\ell} = (2n+1)f_1$, chỉ tồn tại các họa âm bậc lẻ.",
        ),
        make_statement(
            "Đầu tự do của dây luôn là một nút sóng có biên độ dao động bằng $0$.",
            False,
            "Trong sóng dừng, đầu cố định là nút sóng, còn đầu tự do là bụng sóng dao động với biên độ cực đại.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Sóng dừng một đầu cố định – một đầu tự do và họa âm bậc lẻ",
        content, pool,
        image=img_url,
        image_caption="Hình ảnh sóng dừng trên dây một đầu cố định, một đầu tự do." if img_url else None,
    )


def p1_young_interference(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (a_mm, D_m, lam_um) -> i_mm = lam_um * D_m / a_mm
        (1.0, 2.0, 0.60),  # i = 1.2 mm
        (1.2, 2.4, 0.50),  # i = 1.0 mm
        (0.8, 1.6, 0.64),  # i = 1.28 mm -> better clean:
        (1.5, 3.0, 0.55),  # i = 1.1 mm
        (1.0, 1.5, 0.60),  # i = 0.9 mm
        (0.8, 2.0, 0.48),  # i = 1.2 mm
    ]
    a_mm, d_m, lam_um = rng.choice([c for c in cases if abs(c[2] * c[1] / c[0] * 10 - round(c[2] * c[1] / c[0] * 10)) < 1e-6])
    i_mm = lam_um * d_m / a_mm
    k_s = rng.choice([3, 4])
    k_t = rng.choice([2, 3])  # dark fringe order k_t -> x_t = (k_t - 0.5) * i
    x_bright = k_s * i_mm
    x_dark = (k_t - 0.5) * i_mm
    dist_opp = x_bright + x_dark  # opposite sides of central fringe
    dd_m = 0.5
    i_new = lam_um * (d_m + dd_m) / a_mm

    content = (
        f"Trong thí nghiệm giao thoa ánh sáng với hai khe Young, khoảng cách giữa hai khe là $a = {fmt_tex(a_mm, 1)}\\text{{ mm}}$, "
        f"khoảng cách từ mặt phẳng chứa hai khe đến màn quan sát là $D = {fmt_tex(d_m, 1)}\\text{{ m}}$. "
        f"Nguồn phát ra ánh sáng đơn sắc có bước sóng $\\lambda = {fmt_tex(lam_um, 2)}\\text{{ }}\\mu\\text{{m}}$."
    )

    f_i = rng.choice([True, False])
    f_opp = rng.choice([True, False])
    pool = [
        make_statement(
            f"Khoảng vân giao thoa đo được trên màn là $i = {fmt_tex(i_mm if f_i else i_mm * 2.0, 2)}\\text{{ mm}}$.",
            f_i,
            f"Khoảng vân: $i = \\frac{{\\lambda D}}{{a}} = \\frac{{{fmt_tex(lam_um, 2)} \\cdot {fmt_tex(d_m, 1)}}}{{{fmt_tex(a_mm, 1)}}} = {fmt_tex(i_mm, 2)}\\text{{ mm}}$.",
        ),
        make_statement(
            f"Vân sáng bậc ${k_s}$ cách vân sáng trung tâm một khoảng $x_s = {fmt_tex(x_bright, 2)}\\text{{ mm}}$.",
            True,
            f"Vị trí vân sáng bậc $k = {k_s}$: $x_s = k i = {k_s} \\cdot {fmt_tex(i_mm, 2)} = {fmt_tex(x_bright, 2)}\\text{{ mm}}$.",
        ),
        make_statement(
            f"Khoảng cách giữa vân sáng bậc ${k_s}$ và vân tối thứ ${k_t}$ nằm khác phía so với vân trung tâm là "
            f"${fmt_tex(dist_opp if f_opp else abs(x_bright - x_dark), 2)}\\text{{ mm}}$.",
            f_opp,
            f"Vân sáng bậc ${k_s}$ ở $x_1 = +{fmt_tex(x_bright, 2)}\\text{{ mm}}$, vân tối thứ ${k_t}$ ở khác phía nên "
            f"$x_2 = -({k_t} - 0{{,}}5)i = -{fmt_tex(x_dark, 2)}\\text{{ mm}}$. Khoảng cách: $|x_1 - x_2| = {fmt_tex(dist_opp, 2)}\\text{{ mm}}$.",
        ),
        make_statement(
            f"Nếu tịnh tiến màn quan sát ra xa hai khe thêm $\\Delta D = {fmt_tex(dd_m, 1)}\\text{{ m}}$ thì khoảng vân tăng lên thành "
            f"$i' = {fmt_tex(i_new, 2)}\\text{{ mm}}$.",
            True,
            f"Khi $D' = D + \\Delta D = {fmt_tex(d_m + dd_m, 1)}\\text{{ m}}$, khoảng vân mới là "
            f"$i' = \\frac{{\\lambda D'}}{{a}} = {fmt_tex(i_new, 2)}\\text{{ mm}}$.",
        ),
        make_statement(
            "Nếu thay ánh sáng đơn sắc bằng ánh sáng trắng thì tại vị trí trung tâm thu được vân sáng trắng, hai bên là các dải màu như cầu vồng có màu tím ở trong, màu đỏ ở ngoài.",
            True,
            "Mọi bước sóng ánh sáng trắng đều cho cực đại bậc $0$ tại trung tâm (vân trắng); vì $\\lambda_{\\text{tím}} < \\lambda_{\\text{đỏ}}$ nên quang phổ bậc $1$ có tím gần tâm và đỏ xa tâm hơn.",
        ),
        make_statement(
            "Nếu tăng khoảng cách $a$ giữa hai khe thì khoảng vân $i$ trên màn quan sát sẽ tăng tỉ lệ thuận.",
            False,
            "Công thức $i = \\frac{\\lambda D}{a}$ cho thấy khoảng vân $i$ tỉ lệ nghịch với khoảng cách $a$ giữa hai khe.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Giao thoa ánh sáng đơn sắc và ánh sáng trắng qua khe Young",
        content, pool,
    )


def p1_em_spectrum_intensity(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    sat_h_km = rng.choice([36000, 35786])
    t_prop_ms = (sat_h_km * 1000.0 / C_LIGHT) * 1000.0
    p_src = rng.choice([4.0 * math.pi * 10.0, 4.0 * math.pi * 25.0])  # W -> wait use clean number!
    # Clean P in W with pi = 3.14 -> use P = 12.56 W or 50.24 W or P = 100 W at r = 2 m
    p_w = rng.choice([12.56, 25.12, 50.24])  # multiples of 4*pi = 12.56
    r1 = rng.choice([2.0, 5.0])
    i1 = p_w / (4.0 * 3.14 * r1 * r1)
    r2 = 2.0 * r1
    i2 = i1 / 4.0

    content = (
        f"Sóng điện từ truyền trong chân không với tốc độ $c = 3\\times 10^8\\text{{ m/s}}$. Một vệ tinh viễn thông địa tĩnh "
        f"ở độ cao $h = {fmt_int_tex(sat_h_km)}\\text{{ km}}$ truyền tín hiệu sóng vô tuyến xuống trạm mặt đất. "
        f"Trong một thí nghiệm khác về sóng cầu đẳng hướng, một nguồn phát sóng điểm có công suất $\\mathcal{{P}} = {fmt_tex(p_w, 2)}\\text{{ W}}$ "
        f"phát sóng đều ra môi trường không hấp thụ (lấy $\\pi = 3{{,}}14$)."
    )

    f_t = rng.choice([True, False])
    f_i = rng.choice([True, False])
    pool = [
        make_statement(
            "Sóng điện từ là sóng ngang và truyền được trong chân không cũng như các môi trường điện môi.",
            True,
            "Sóng điện từ có vectơ $\\vec{E}$ và $\\vec{B}$ vuông góc với phương truyền sóng (sóng ngang) và không cần môi trường vật chất để lan truyền.",
        ),
        make_statement(
            "Trong thang sóng điện từ theo thứ tự bước sóng giảm dần, ta có: sóng vô tuyến, tia hồng ngoại, ánh sáng nhìn thấy, tia tử ngoại, tia X, tia gamma.",
            True,
            "Bước sóng giảm dần (tần số và năng lượng photon tăng dần) từ sóng vô tuyến đến tia gamma.",
        ),
        make_statement(
            f"Thời gian truyền thẳng tín hiệu từ vệ tinh xuống trạm mặt đất ngay bên dưới xấp xỉ "
            f"${fmt_tex(t_prop_ms if f_t else t_prop_ms * 2.0, 1)}\\text{{ ms}}$.",
            f_t,
            f"Thời gian truyền: $t = \\frac{{h}}{{c}} = \\frac{{{sat_h_km}\\times 10^3}}{{3\\times 10^8}} \\approx {fmt_tex(t_prop_ms, 1)}\\text{{ ms}}$.",
        ),
        make_statement(
            f"Cường độ sóng do nguồn điểm công suất ${fmt_tex(p_w, 2)}\\text{{ W}}$ gây ra tại điểm cách nguồn $r_1 = {fmt_tex(r1, 0)}\\text{{ m}}$ là "
            f"$I_1 = {fmt_tex(i1 if f_i else i1 * 2.0, 2)}\\text{{ W/m}}^2$.",
            f_i,
            f"Cường độ sóng cầu: $I_1 = \\frac{{\\mathcal{{P}}}}{{4\\pi r_1^2}} = \\frac{{{fmt_tex(p_w, 2)}}}{{4 \\cdot 3{{,}}14 \\cdot {fmt_tex(r1, 0)}^2}} = {fmt_tex(i1, 2)}\\text{{ W/m}}^2$.",
        ),
        make_statement(
            f"Khi khoảng cách đến nguồn tăng gấp đôi ($r_2 = {fmt_tex(r2, 0)}\\text{{ m}}$) thì cường độ sóng giảm $4$ lần, còn $I_2 = {fmt_tex(i2, 3)}\\text{{ W/m}}^2$.",
            True,
            f"Vì $I = \\frac{{\\mathcal{{P}}}}{{4\\pi r^2}} \\propto \\frac{{1}}{{r^2}}$, khi $r$ tăng $2$ lần thì $I$ giảm $4$ lần: $I_2 = {fmt_tex(i2, 3)}\\text{{ W/m}}^2$.",
        ),
        make_statement(
            "Trong chân không, tia X truyền với tốc độ lớn hơn tốc độ của sóng vô tuyến vì tần số của tia X cao hơn nhiều.",
            False,
            "Mọi sóng điện từ (từ sóng vô tuyến đến tia gamma) đều truyền trong chân không với cùng một tốc độ $c = 3\\times 10^8\\text{{ m/s}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Thang sóng điện từ, truyền tín hiệu vệ tinh và cường độ sóng",
        content, pool,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def p3_em_spectrum_apps(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Sóng vô tuyến & vi ba ($\\lambda$ từ vài $\\text{mm}$ đến hàng $\\text{km}$)", "Truyền thông vệ tinh, mạng di động 4G/5G, Wi-Fi và radar", "Sóng vô tuyến và vi ba xuyên tầng khí quyển tốt, dùng rộng rãi trong viễn thông."),
        ("Tia hồng ngoại ($\\lambda$ từ $0{,}76\\text{ }\\mu\\text{m}$ đến vài $\\text{mm}$)", "Điều khiển từ xa (remote), camera nhiệt, sấy khô nông sản", "Tia hồng ngoại có tác dụng nhiệt nổi bật và được mọi vật nóng phát ra."),
        ("Tia tử ngoại ($\\lambda$ từ $10\\text{ nm}$ đến $380\\text{ nm}$)", "Tiệt trùng dụng cụ y tế, phát hiện vết nứt bề mặt kim loại", "Tia tử ngoại có khả năng diệt khuẩn và kích thích phát quang."),
        ("Tia X ($\\lambda$ từ $10^{-11}\\text{ m}$ đến $10^{-8}\\text{ m}$)", "Chụp X-quang chẩn đoán xương và kiểm tra hành lí sân bay", "Tia X có khả năng đâm xuyên mạnh qua mô mềm nhưng bị xương và kim loại hấp thụ mạnh."),
    ]
    distractors = [
        ("Sóng cơ dọc tần số trên $20\\text{ kHz}$ dùng trong máy siêu âm", "siêu âm là sóng cơ, không thuộc thang sóng điện từ"),
        ("Dòng hạt nhân $^4_2\\text{He}$ mang điện tích dương dùng làm đầu dò báo khói", "tia alpha là chùm hạt mang điện, không phải sóng điện từ"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi vùng trong thang sóng điện từ ở cột trái với ứng dụng thực tiễn đặc trưng ở cột phải.",
        pairs, distractors,
    )


def p3_standing_wave_read(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_loops = rng.choice([3, 4, 5])
    half_lam = rng.choice([12.0, 15.0, 20.0])
    length_cm = n_loops * half_lam
    lam_cm = 2.0 * half_lam
    freq = rng.choice([20, 25, 50])
    t_flat_ms = 500.0 / freq

    fname = f"wav-p3-sw-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_standing_wave(
            n_loops=n_loops, length_cm=length_cm, mode="fixed_fixed",
            out_path=str(asset_dir / fname),
            title="Hình ảnh sóng dừng trên dây hai đầu cố định",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    pairs = [
        ("Số nút sóng trên dây (kể cả hai đầu)", f"${n_loops + 1}$ nút sóng", f"Sóng dừng hai đầu cố định có $k = {n_loops}$ bó nên có $k + 1 = {n_loops + 1}$ nút."),
        ("Bước sóng $\\lambda$ của sóng trên dây", f"${fmt_tex(lam_cm, 0)}\\text{{ cm}}$", f"$\\lambda = \\frac{{2\\ell}}{{k}} = \\frac{{2 \\cdot {fmt_tex(length_cm, 0)}}}{{{n_loops}}} = {fmt_tex(lam_cm, 0)}\\text{{ cm}}$."),
        ("Khoảng cách giữa một nút và một bụng liền kề", f"${fmt_tex(lam_cm / 4.0, 1)}\\text{{ cm}}$", f"Khoảng cách nút – bụng liền kề bằng $\\lambda/4 = {fmt_tex(lam_cm / 4.0, 1)}\\text{{ cm}}$."),
        (f"Khoảng thời gian hai lần liên tiếp dây duỗi thẳng (khi $f = {freq}\\text{{ Hz}}$)", f"${fmt_tex(t_flat_ms, 1)}\\text{{ ms}}$", f"$\\Delta t = T/2 = 1/(2f) = {fmt_tex(t_flat_ms, 1)}\\text{{ ms}}$."),
    ]
    distractors = [
        (f"${fmt_tex(half_lam, 0)}\\text{{ cm}}$", "là khoảng cách hai nút liên tiếp $\\lambda/2$, không khớp yêu cầu ghép"),
        (f"${fmt_tex(t_flat_ms * 2.0, 1)}\\text{{ ms}}$", "là cả một chu kì $T$, không phải thời gian giữa hai lần duỗi thẳng"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Quan sát hình ảnh sóng dừng trên dây hai đầu cố định dưới đây và ghép mỗi đại lượng ở cột trái với giá trị đúng ở cột phải.",
        pairs, distractors,
        image=img_url,
        image_caption=f"Sóng dừng trên dây dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$, tần số $f = {freq}\\text{{ Hz}}$." if img_url else None,
    )


def p3_wave_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Độ lệch pha giữa hai điểm cách nhau $d$ trên phương truyền sóng", "$\\Delta\\varphi = \\frac{2\\pi d}{\\lambda}$", "Hai phần tử cách nhau $d$ trên phương truyền sóng lệch pha $2\\pi d / \\lambda$."),
        ("Khoảng vân trong thí nghiệm giao thoa khe Young", "$i = \\frac{\\lambda D}{a}$", "Khoảng cách giữa hai vân sáng (hoặc hai vân tối) liên tiếp là $i = \\lambda D / a$."),
        ("Cường độ sóng cầu đẳng hướng cách nguồn một khoảng $r$", "$I = \\frac{\\mathcal{P}}{4\\pi r^2}$", "Năng lượng truyền đều qua diện tích mặt cầu $4\\pi r^2$ trong mỗi giây."),
        ("Điều kiện sóng dừng trên dây chiều dài $\\ell$ có hai đầu cố định", "$\\ell = k\\frac{\\lambda}{2}\\ (k \\in \\mathbb{N}^*)$", "Chiều dài dây bằng một số nguyên lần nửa bước sóng."),
    ]
    distractors = [
        ("$i = \\frac{\\lambda a}{D}$", "nhầm vị trí giữa $a$ và $D$ trong công thức khoảng vân"),
        ("$I = \\frac{\\mathcal{P}}{2\\pi r}$", "nhầm diện tích mặt cầu $4\\pi r^2$ thành chu vi đường tròn"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi khái niệm/đại lượng sóng ở cột trái với biểu thức toán học đúng ở cột phải.",
        pairs, distractors,
    )


def p3_young_experiment_table(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    a_mm = 1.0
    lam_um = rng.choice([0.50, 0.60])
    d1, d2, d3 = 1.0, 1.5, 2.0
    i1, i2, i3 = lam_um * d1 / a_mm, lam_um * d2 / a_mm, lam_um * d3 / a_mm
    tbl = make_table(
        f"Kết quả đo khoảng vân $i$ theo khoảng cách $D$ trong thí nghiệm khe Young ($a = {fmt_tex(a_mm, 1)}\\text{{ mm}}$)",
        ["Lần đo", "$D$ ($\\text{m}$)", "Khoảng cách $5$ khoảng vân $5i$ ($\\text{mm}$)", "Khoảng vân $i$ ($\\text{mm}$)"],
        [
            ["1", f"${fmt_tex(d1, 1)}$", f"${fmt_tex(5 * i1, 2)}$", f"${fmt_tex(i1, 2)}$"],
            ["2", f"${fmt_tex(d2, 1)}$", f"${fmt_tex(5 * i2, 2)}$", f"${fmt_tex(i2, 2)}$"],
            ["3", f"${fmt_tex(d3, 1)}$", f"${fmt_tex(5 * i3, 2)}$", f"${fmt_tex(i3, 2)}$"],
        ],
    )
    pairs = [
        ("Bước sóng ánh sáng đơn sắc $\\lambda$ dùng trong thí nghiệm", f"${fmt_tex(lam_um, 2)}\\text{{ }}\\mu\\text{{m}}$", f"$\\lambda = \\frac{{i a}}{{D}} = \\frac{{{fmt_tex(i2, 2)} \\cdot 1{{,}}0}}{{1{{,}}5}} = {fmt_tex(lam_um, 2)}\\text{{ }}\\mu\\text{{m}}$."),
        ("Vị trí vân sáng bậc $3$ ở lần đo $2$ ($D = 1{,}5\\text{ m}$)", f"${fmt_tex(3 * i2, 2)}\\text{{ mm}}$", f"$x_{{s3}} = 3 i_2 = 3 \\cdot {fmt_tex(i2, 2)} = {fmt_tex(3 * i2, 2)}\\text{{ mm}}$."),
        ("Vị trí vân tối thứ $2$ ở lần đo $3$ ($D = 2{,}0\\text{ m}$)", f"${fmt_tex(1.5 * i3, 2)}\\text{{ mm}}$", f"$x_{{t2}} = 1{{,}}5 i_3 = 1{{,}}5 \\cdot {fmt_tex(i3, 2)} = {fmt_tex(1.5 * i3, 2)}\\text{{ mm}}$."),
        ("Khoảng vân dự đoán nếu đặt màn tại $D = 2{,}5\\text{ m}$", f"${fmt_tex(lam_um * 2.5 / a_mm, 2)}\\text{{ mm}}$", f"$i = \\frac{{{fmt_tex(lam_um, 2)} \\cdot 2{{,}}5}}{{1{{,}}0}} = {fmt_tex(lam_um * 2.5 / a_mm, 2)}\\text{{ mm}}$."),
    ]
    distractors = [
        (f"${fmt_tex(2.5 * i3, 2)}\\text{{ mm}}$", "ứng với vân tối thứ $3$, không phải vân tối thứ $2$"),
        (f"${fmt_tex(lam_um * 2.0, 2)}\\text{{ }}\\mu\\text{{m}}$", "nhầm bước sóng gấp đôi giá trị thực"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Dựa vào bảng số liệu thí nghiệm khe Young dưới đây, ghép mỗi đại lượng ở cột trái với giá trị đúng ở cột phải.",
        pairs, distractors,
        tables=[tbl],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (EASY -> HARD)
# ===========================================================================
def p4_wav_wavelength(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    freq = rng.choice([20, 25, 40, 50])
    v_ms = rng.choice([4.0, 6.0, 8.0, 10.0, 12.0])
    lam_cm = (v_ms / freq) * 100.0
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một sóng cơ có tần số $f = {freq}\\text{{ Hz}}$ lan truyền trong một môi trường với tốc độ "
            f"$v = {fmt_tex(v_ms, 1)}\\text{{ m/s}}$. Tính bước sóng của sóng này theo đơn vị $\\text{{cm}}$."
        ),
        correct_val=lam_cm,
        unit="cm",
        decimals=1,
        explanation_vi=f"Bước sóng: $\\lambda = \\frac{{v}}{{f}} = \\frac{{{fmt_tex(v_ms, 1)}}}{{{freq}}} = {fmt_tex(v_ms / freq, 3)}\\text{{ m}} = {fmt_tex(lam_cm, 1)}\\text{{ cm}}$.",
    )


def p4_wav_intensity(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Clean P = k * 4 * 3.14 -> I in W/m^2 or mW/m^2
    mult = rng.choice([1, 2, 4, 5])
    p_w = mult * 12.56
    r_m = rng.choice([2.0, 4.0, 5.0])
    i_val = p_w / (4.0 * 3.14 * r_m * r_m)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một nguồn sóng điểm đẳng hướng có công suất $\\mathcal{{P}} = {fmt_tex(p_w, 2)}\\text{{ W}}$ phát sóng vào môi trường "
            f"không hấp thụ. Lấy $\\pi = 3{{,}}14$, tính cường độ sóng tại điểm cách nguồn $r = {fmt_tex(r_m, 0)}\\text{{ m}}$ "
            f"theo đơn vị $\\text{{W/m}}^2$."
        ),
        correct_val=i_val,
        unit="$\\text{W/m}^2$",
        decimals=2,
        explanation_vi=(
            f"Cường độ sóng cầu: $I = \\frac{{\\mathcal{{P}}}}{{4\\pi r^2}} = \\frac{{{fmt_tex(p_w, 2)}}}{{4 \\cdot 3{{,}}14 \\cdot {fmt_tex(r_m, 0)}^2}} = {fmt_tex(i_val, 2)}\\text{{ W/m}}^2$."
        ),
    )


def p4_wav_standing_speed(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_loops = rng.choice([3, 4, 5])
    half_lam = rng.choice([15.0, 20.0, 25.0])
    length_cm = n_loops * half_lam
    lam_m = (2.0 * half_lam) / 100.0
    freq = rng.choice([20, 25, 40, 50])
    v_ms = lam_m * freq

    fname = f"wav-p4-sw-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_standing_wave(n_loops=n_loops, length_cm=length_cm, mode="fixed_fixed", out_path=str(asset_dir / fname))
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Trên sợi dây dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$ có hai đầu cố định xuất hiện sóng dừng như hình vẽ "
            f"khi tần số sóng là $f = {freq}\\text{{ Hz}}$. Tính tốc độ truyền sóng trên dây theo đơn vị $\\text{{m/s}}$."
        ),
        correct_val=v_ms,
        unit="m/s",
        decimals=1,
        image=img_url,
        image_caption="Hình ảnh sóng dừng trên dây hai đầu cố định." if img_url else None,
        explanation_vi=(
            f"Từ hình vẽ có $k = {n_loops}$ bụng sóng nên $\\lambda = \\frac{{2\\ell}}{{k}} = \\frac{{2 \\cdot {fmt_tex(length_cm / 100.0, 2)}}}{{{n_loops}}} = {fmt_tex(lam_m, 2)}\\text{{ m}}$.\n"
            f"Tốc độ truyền sóng: $v = \\lambda f = {fmt_tex(lam_m, 2)} \\cdot {freq} = {fmt_tex(v_ms, 1)}\\text{{ m/s}}$."
        ),
    )


def p4_wav_interference_maxima(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Non-integer AB/lam so 2*floor(AB/lam)+1 is strictly unambiguous
    cases = [
        (20, 30.0, 10.0),  # lam=1.5, AB/lam=6.67 -> 13
        (25, 50.0, 11.5),  # lam=2.0, AB/lam=5.75 -> 11
        (40, 100.0, 13.0), # lam=2.5, AB/lam=5.20 -> 11
        (50, 120.0, 15.0), # lam=2.4, AB/lam=6.25 -> 13
        (20, 50.0, 14.0),  # lam=2.5, AB/lam=5.60 -> 11
    ]
    freq, v_cms, ab_cm = rng.choice(cases)
    lam_cm = v_cms / freq
    n_max = 2 * math.floor(ab_cm / lam_cm) + 1
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Hai nguồn sóng kết hợp cùng pha $A, B$ đặt trên mặt nước cách nhau $AB = {fmt_tex(ab_cm, 1)}\\text{{ cm}}$, "
            f"dao động với tần số $f = {freq}\\text{{ Hz}}$. Tốc độ truyền sóng trên mặt nước là $v = {fmt_tex(v_cms, 0)}\\text{{ cm/s}}$. "
            f"Tính số điểm dao động với biên độ cực đại trên đoạn thẳng $AB$."
        ),
        correct_val=float(n_max),
        unit="điểm",
        decimals=0,
        explanation_vi=(
            f"Bước sóng $\\lambda = \\frac{{v}}{{f}} = \\frac{{{fmt_tex(v_cms, 0)}}}{{{freq}}} = {fmt_tex(lam_cm, 1)}\\text{{ cm}}$.\n"
            f"Số cực đại giao thoa trên đoạn $AB$: $N = 2\\left\\lfloor\\frac{{AB}}{{\\lambda}}\\right\\rfloor + 1 "
            f"= 2\\left\\lfloor\\frac{{{fmt_tex(ab_cm, 1)}}}{{{fmt_tex(lam_cm, 1)}}}\\right\\rfloor + 1 = {n_max}$ điểm."
        ),
    )


def p4_wav_young_shift(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    a_mm = rng.choice([0.8, 1.0, 1.2])
    lam_um = rng.choice([0.48, 0.54, 0.60, 0.64])
    d_shift = rng.choice([0.5, 0.8, 1.0])
    di_mm = lam_um * d_shift / a_mm
    lam_nm = lam_um * 1000.0
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Trong thí nghiệm giao thoa khe Young có khoảng cách giữa hai khe $a = {fmt_tex(a_mm, 1)}\\text{{ mm}}$, "
            f"khi tịnh tiến màn quan sát ra xa mặt phẳng hai khe thêm một đoạn $\\Delta D = {fmt_tex(d_shift, 1)}\\text{{ m}}$ "
            f"thì khoảng vân trên màn tăng thêm $\\Delta i = {fmt_tex(di_mm, 2)}\\text{{ mm}}$. "
            f"Tính bước sóng $\\lambda$ của ánh sáng đơn sắc theo đơn vị $\\text{{nm}}$."
        ),
        correct_val=lam_nm,
        unit="nm",
        decimals=0,
        explanation_vi=(
            f"Ta có $\\Delta i = \\frac{{\\lambda \\Delta D}}{{a}} \\Rightarrow \\lambda = \\frac{{a \\cdot \\Delta i}}{{\\Delta D}} "
            f"= \\frac{{{fmt_tex(a_mm, 1)} \\cdot {fmt_tex(di_mm, 2)}}}{{{fmt_tex(d_shift, 1)}}} = {fmt_tex(lam_um, 2)}\\text{{ }}\\mu\\text{{m}} = {int(round(lam_nm))}\\text{{ nm}}$."
        ),
    )


def p4_wav_pipe_harmonic(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Closed-open tube / ear canal / flute
    v_sound = 340.0
    cases = [
        ("ống sáo một đầu kín, một đầu hở", 0.425, 1),  # f1 = 200 Hz
        ("ống sáo một đầu kín, một đầu hở", 0.340, 3),  # f1 = 250 Hz, f3 = 750 Hz
        ("ống tai ngoài của người (coi như ống một đầu kín – một đầu hở)", 0.025, 1),  # f1 = 3400 Hz
        ("ống cộng hưởng khí một đầu kín – một đầu hở", 0.250, 3),  # f1 = 340 Hz, f3 = 1020 Hz
    ]
    desc, l_m, order = rng.choice(cases)
    f_ans = order * v_sound / (4.0 * l_m)
    l_cm = l_m * 100.0
    harm_lbl = "âm cơ bản ($f_1$)" if order == 1 else "họa âm bậc $3$ ($f_3 = 3f_1$)"
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Xét một {desc} có chiều dài $\\ell = {fmt_tex(l_cm, 1)}\\text{{ cm}}$. Biết tốc độ truyền âm trong không khí "
            f"là $v = 340\\text{{ m/s}}$. Tính tần số của {harm_lbl} phát ra khi có sóng dừng cộng hưởng trong ống theo đơn vị $\\text{{Hz}}$."
        ),
        correct_val=f_ans,
        unit="Hz",
        decimals=0,
        explanation_vi=(
            f"Với ống một đầu kín – một đầu hở, tần số các họa âm bậc lẻ là $f_n = n\\frac{{v}}{{4\\ell}}$ ($n = 1, 3, 5,\\dots$).\n"
            f"Với $n = {order}$ và $\\ell = {fmt_tex(l_m, 3)}\\text{{ m}}$: "
            f"$f_{{{order}}} = {order} \\cdot \\frac{{340}}{{4 \\cdot {fmt_tex(l_m, 3)}}} = {int(round(f_ans))}\\text{{ Hz}}$."
        ),
    )


PART1_TEMPLATES = [
    ("wav_p1_transverse_phase", p1_transverse_phase_distance),
    ("wav_p1_interference_2src", p1_interference_two_sources),
    ("wav_p1_standing_ff", p1_standing_wave_fixed_fixed),
    ("wav_p1_standing_fr", p1_standing_wave_fixed_free),
    ("wav_p1_young", p1_young_interference),
    ("wav_p1_em_intensity", p1_em_spectrum_intensity),
]

PART3_TEMPLATES = [
    ("wav_p3_em_spectrum", p3_em_spectrum_apps),
    ("wav_p3_standing_read", p3_standing_wave_read),
    ("wav_p3_formulas", p3_wave_formulas),
    ("wav_p3_young_table", p3_young_experiment_table),
]

PART4_TEMPLATES = [
    ("wav_p4_wavelength", p4_wav_wavelength),
    ("wav_p4_intensity", p4_wav_intensity),
    ("wav_p4_standing_speed", p4_wav_standing_speed),
    ("wav_p4_interference_max", p4_wav_interference_maxima),
    ("wav_p4_young_shift", p4_wav_young_shift),
    ("wav_p4_pipe_harmonic", p4_wav_pipe_harmonic),
]
