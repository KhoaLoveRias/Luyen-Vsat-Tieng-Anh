"""Grade 12 - Chapter 3: Từ trường & Cảm ứng điện từ (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import (
    plot_current_balance,
    plot_flux_piecewise,
    plot_magnet_solenoid,
    plot_magnetic_loop_in_b,
    plot_sliding_rod_rails,
)
from ..utils import (
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_tex,
    make_statement,
)


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_current_balance_experiment(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # F = B * I * l = delta_m * g (take g = 10 m/s^2 for clean numbers)
    b_t = rng.choice([0.04, 0.05, 0.08, 0.10, 0.12])
    i_a = rng.choice([2.0, 2.5, 4.0, 5.0])
    l_cm = rng.choice([5.0, 8.0, 10.0])
    l_m = l_cm / 100.0
    g = 10.0
    f_n = b_t * i_a * l_m
    delta_m_g = (f_n / g) * 1000.0
    b_mt = b_t * 1000.0

    fname = f"mag-balance-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_current_balance(
            i_val=i_a,
            l_cm=l_cm,
            delta_m_g=delta_m_g,
            b_label="B (đều)",
            out_path=str(asset_dir / fname),
            title="Thí nghiệm cân dòng điện đo cảm ứng từ B",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một nhóm học sinh dùng bộ thí nghiệm cân dòng điện như hình vẽ để xác định độ lớn cảm ứng từ $\\vec{{B}}$ "
        f"trong lòng nam châm chữ U đặt trên đĩa cân điện tử. Đoạn dây dẫn nằm ngang dài $l = {fmt_tex(l_cm, 1)}\\text{{ cm}}$ "
        f"đặt vuông góc với đường sức từ, được giữ cố định bởi giá đỡ ngoài. Khi cho dòng điện không đổi "
        f"$I = {fmt_tex(i_a, 1)}\\text{{ A}}$ chạy qua dây, số chỉ của cân điện tử tăng thêm $\\Delta m = {fmt_tex(delta_m_g, 2)}\\text{{ g}}$. "
        f"Lấy $g = 10\\text{{ m/s}}^2$."
    )

    flip_b = rng.choice([True, False])
    pool = [
        make_statement(
            f"Độ lớn lực từ tác dụng lên đoạn dây dẫn mang dòng điện là $F = {fmt_tex(f_n, 4)}\\text{{ N}}$.",
            True,
            f"Theo định luật III Newton, phản lực từ tác dụng xuống nam châm làm số chỉ cân tăng thêm $\\Delta m$, "
            f"nên $F = \\Delta m \\cdot g = {fmt_tex(delta_m_g, 2)}\\times 10^{{-3}} \\cdot 10 = {fmt_tex(f_n, 4)}\\text{{ N}}$.",
        ),
        make_statement(
            f"Độ lớn cảm ứng từ đo được trong khe từ của nam châm là "
            f"$B = {fmt_tex(b_mt if flip_b else b_mt * 2.0, 0)}\\text{{ mT}}$.",
            flip_b,
            f"Vì dây vuông góc $\\vec{{B}}$ ($\\sin 90^\\circ = 1$) nên "
            f"$B = \\frac{{F}}{{Il}} = \\frac{{{fmt_tex(f_n, 4)}}}{{{fmt_tex(i_a, 1)} \\cdot {fmt_tex(l_m, 2)}}} = {fmt_tex(b_t, 2)}\\text{{ T}} = {fmt_tex(b_mt, 0)}\\text{{ mT}}$.",
        ),
        make_statement(
            "Vì số chỉ của cân điện tử tăng lên nên lực từ do nam châm tác dụng lên đoạn dây dẫn có chiều hướng thẳng đứng lên trên.",
            True,
            "Nam châm bị đẩy xuống dưới (làm cân tăng số chỉ) nên theo định luật III Newton, lực từ do nam châm tác dụng lên dây hướng thẳng đứng lên trên.",
        ),
        make_statement(
            "Nếu đảo ngược chiều dòng điện chạy qua đoạn dây (giữ nguyên độ lớn $I$) thì số chỉ của cân điện tử sẽ giảm đi đúng bằng $\\Delta m$ so với lúc chưa có dòng điện.",
            True,
            "Đảo chiều dòng điện làm lực từ lên dây đổi chiều xuống dưới, nên lực từ tác dụng lên nam châm hướng lên trên làm giảm số chỉ cân đúng một lượng $\\Delta m$.",
        ),
        make_statement(
            f"Nếu tăng cường độ dòng điện lên gấp đôi thành ${fmt_tex(2 * i_a, 1)}\\text{{ A}}$ thì độ lớn cảm ứng từ $B$ của nam châm cũng tăng gấp đôi.",
            False,
            "Cảm ứng từ $B$ là đặc trưng của từ trường nam châm nên không phụ thuộc dòng điện $I$; tăng $I$ gấp đôi chỉ làm lực từ $F$ và $\\Delta m$ tăng gấp đôi.",
        ),
        make_statement(
            "Nếu xoay đoạn dây sao cho dòng điện song song với các đường sức từ thì lực từ tác dụng lên đoạn dây bằng $0$.",
            True,
            "Khi $\\alpha = 0^\\circ$ hoặc $180^\\circ$ thì $\\sin\\alpha = 0 \\Rightarrow F = BIl\\sin\\alpha = 0$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Thí nghiệm cân dòng điện đo cảm ứng từ B",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Sơ đồ thí nghiệm cân dòng điện xác định cảm ứng từ $\\vec{B}$." if img_url else None,
    )


def p1_magnetic_flux_faraday(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_turns = rng.choice([100, 200, 250, 400])
    s_cm2 = rng.choice([20.0, 25.0, 40.0, 50.0])
    s_m2 = s_cm2 * 1e-4
    angle_deg = rng.choice([0, 60])
    cos_a = 1.0 if angle_deg == 0 else 0.5
    b1 = rng.choice([0.1, 0.2])
    b2 = rng.choice([0.5, 0.6, 0.8])
    dt = rng.choice([0.1, 0.2, 0.4])
    r_ohm = rng.choice([2.0, 4.0, 5.0])

    phi1 = n_turns * b1 * s_m2 * cos_a
    phi2 = n_turns * b2 * s_m2 * cos_a
    ec = abs(phi2 - phi1) / dt
    ic = ec / r_ohm

    fname = f"mag-loop-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_magnetic_loop_in_b(
            b_val=b2,
            n_turns=n_turns,
            area_cm2=s_cm2,
            angle_deg=angle_deg,
            out_path=str(asset_dir / fname),
            title="Khung dây dẫn phẳng đặt trong từ trường đều B",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một khung dây dẫn phẳng kín gồm $N = {n_turns}$ vòng dây, diện tích mỗi vòng $S = {fmt_tex(s_cm2, 0)}\\text{{ cm}}^2$, "
        f"điện trở toàn phần $R = {fmt_tex(r_ohm, 1)}\\ \\Omega$, đặt cố định trong từ trường đều sao cho vectơ pháp tuyến "
        f"$\\vec{{n}}$ của mặt phẳng khung hợp với vectơ cảm ứng từ $\\vec{{B}}$ một góc $\\alpha = {angle_deg}^\\circ$ như hình vẽ. "
        f"Trong khoảng thời gian $\\Delta t = {fmt_tex(dt, 1)}\\text{{ s}}$, độ lớn cảm ứng từ tăng đều từ "
        f"$B_1 = {fmt_tex(b1, 1)}\\text{{ T}}$ lên $B_2 = {fmt_tex(b2, 1)}\\text{{ T}}$."
    )

    flip_ec = rng.choice([True, False])
    pool = [
        make_statement(
            f"Từ thông ban đầu qua khung dây tại thời điểm ứng với $B_1$ là $\\Phi_1 = {fmt_tex(phi1 * 1000, 1)}\\text{{ mWb}}$.",
            True,
            f"Đổi $S = {fmt_tex(s_cm2, 0)}\\times 10^{{-4}}\\text{{ m}}^2$. Từ thông ban đầu "
            f"$\\Phi_1 = NB_1S\\cos {angle_deg}^\\circ = {n_turns} \\cdot {fmt_tex(b1, 1)} \\cdot {fmt_tex(s_cm2, 0)}\\times 10^{{-4}} \\cdot {fmt_tex(cos_a, 1)} = {fmt_tex(phi1, 4)}\\text{{ Wb}} = {fmt_tex(phi1 * 1000, 1)}\\text{{ mWb}}$.",
        ),
        make_statement(
            f"Độ lớn suất điện động cảm ứng xuất hiện trong khung dây là $|e_c| = {fmt_tex(ec if flip_ec else ec * 0.5, 2)}\\text{{ V}}$.",
            flip_ec,
            f"Theo định luật Faraday: $|e_c| = \\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = \\frac{{N(B_2 - B_1)S\\cos {angle_deg}^\\circ}}{{\\Delta t}} = {fmt_tex(ec, 2)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Cường độ dòng điện cảm ứng chạy trong khung dây trong thời gian $\\Delta t$ là $I_c = {fmt_tex(ic, 2)}\\text{{ A}}$.",
            True,
            f"Áp dụng định luật Ohm cho khung dây kín: $I_c = \\frac{{|e_c|}}{{R}} = \\frac{{{fmt_tex(ec, 2)}}}{{{fmt_tex(r_ohm, 1)}}} = {fmt_tex(ic, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            "Theo định luật Lenz, cảm ứng từ $\\vec{B}_c$ do dòng điện cảm ứng sinh ra ngược chiều với vectơ cảm ứng từ ngoài $\\vec{B}$.",
            True,
            "Vì độ lớn cảm ứng từ ngoài đang tăng nên từ thông qua khung tăng; theo định luật Lenz, $\\vec{B}_c$ phải ngược chiều $\\vec{B}$ để chống lại sự tăng từ thông.",
        ),
        make_statement(
            "Nếu giữ nguyên cảm ứng từ $B_2$ không đổi theo thời gian sau đó thì dòng điện cảm ứng vẫn tiếp tục duy trì trong khung dây.",
            False,
            "Khi $B$ không đổi, từ thông qua khung không biến thiên ($\\Delta\\Phi = 0$) nên suất điện động cảm ứng và dòng điện cảm ứng bằng $0$.",
        ),
        make_statement(
            "Nếu giảm thời gian biến thiên $\\Delta t$ đi một nửa (giữ nguyên $B_1, B_2$) thì độ lớn suất điện động cảm ứng tăng gấp đôi.",
            True,
            "Vì $|e_c| = \\frac{|\\Delta\\Phi|}{\\Delta t}$ tỉ lệ nghịch với $\\Delta t$, giảm $\\Delta t$ đi $2$ lần thì $|e_c|$ tăng $2$ lần.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Từ thông và định luật cảm ứng điện từ Faraday",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Khung dây dẫn đặt trong từ trường đều $\\vec{B}$ với vectơ pháp tuyến $\\vec{n}$." if img_url else None,
    )


def p1_magnet_solenoid_lenz(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pole = rng.choice(["N", "S"])
    motion = rng.choice(["toward", "away"])
    is_toward = motion == "toward"
    near_pole_name = "Bắc (N)" if pole == "N" else "Nam (S)"
    action_vi = "lại gần" if is_toward else "ra xa"
    induced_pole_at_a = pole if is_toward else ("S" if pole == "N" else "N")
    interaction_vi = "đẩy" if is_toward else "hút"

    fname = f"mag-solenoid-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_magnet_solenoid(
            pole_facing=pole,
            motion=motion,
            out_path=str(asset_dir / fname),
            title="Thí nghiệm Faraday – Lenz với nam châm và ống dây kín",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Xét thí nghiệm như hình vẽ: một thanh nam châm thẳng được dịch chuyển dọc theo trục của một ống dây kín "
        f"$AB$ mắc nối tiếp với điện kế nhạy $G$. Người làm thí nghiệm đưa cực {near_pole_name} của thanh nam châm "
        f"chuyển động {action_vi} đầu $A$ của ống dây với tốc độ $v$."
    )

    pool = [
        make_statement(
            f"Trong lúc thanh nam châm đang chuyển động {action_vi} ống dây, kim điện kế $G$ bị lệch khỏi vạch số $0$.",
            True,
            f"Khi nam châm chuyển động {action_vi} ống dây, từ thông qua tiết diện ống dây biến thiên làm xuất hiện dòng điện cảm ứng nên kim điện kế lệch.",
        ),
        make_statement(
            f"Từ thông qua ống dây đang {'tăng lên' if is_toward else 'giảm đi'}, nên theo định luật Lenz, "
            f"từ trường cảm ứng của ống dây {'ngược chiều' if is_toward else 'cùng chiều'} với từ trường của nam châm.",
            True,
            f"Khi đưa nam châm {action_vi} ống dây, từ thông {'tăng' if is_toward else 'giảm'}, do đó từ trường cảm ứng "
            f"{'ngược chiều' if is_toward else 'cùng chiều'} với $\\vec{{B}}$ của nam châm để chống lại sự biến thiên đó.",
        ),
        make_statement(
            f"Đầu $A$ của ống dây đóng vai trò như một cực từ {induced_pole_at_a}, tạo ra lực từ {interaction_vi} thanh nam châm.",
            True,
            f"Theo định luật Lenz, dòng điện cảm ứng có tác dụng chống lại nguyên nhân sinh ra nó: khi nam châm tiến {action_vi}, "
            f"ống dây tạo lực {interaction_vi} nên đầu $A$ trở thành cực {induced_pole_at_a}.",
        ),
        make_statement(
            "Nếu dừng thanh nam châm đứng yên ngay sát miệng ống dây thì kim điện kế vẫn giữ nguyên độ lệch cực đại.",
            False,
            "Khi nam châm đứng yên so với ống dây, từ thông không còn biến thiên ($\\Delta\\Phi = 0$) nên dòng điện cảm ứng lập tức giảm về $0$ và kim trở về vạch $0$.",
        ),
        make_statement(
            "Nếu dịch chuyển thanh nam châm nhanh hơn (tăng tốc độ $v$) thì độ lệch của kim điện kế $G$ tăng lên.",
            True,
            "Tăng tốc độ chuyển động làm tốc độ biến thiên từ thông $\\left|\\frac{\\Delta\\Phi}{\\Delta t}\\right|$ lớn hơn, nên suất điện động và dòng điện cảm ứng mạnh hơn.",
        ),
        make_statement(
            "Nếu thay ống dây kín bằng một khối kim loại liền đặt gần nam châm đang chuyển động thì trong khối kim loại sẽ xuất hiện dòng điện cảm ứng xoáy (dòng điện Foucault).",
            True,
            "Khối kim loại đặt trong từ trường biến thiên sẽ sinh ra dòng điện cảm ứng khép kín bên trong khối (dòng điện Foucault), ứng dụng trong phanh từ và bếp từ.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Định luật Lenz và hiện tượng cảm ứng điện từ trong ống dây",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Sơ đồ thí nghiệm đưa thanh nam châm chuyển động tương đối với ống dây kín $AB$." if img_url else None,
    )


def p1_sliding_rod_rails(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    b_t = rng.choice([0.4, 0.5, 0.6, 0.8])
    l_cm = rng.choice([20.0, 25.0, 40.0, 50.0])
    l_m = l_cm / 100.0
    v_ms = rng.choice([2.0, 4.0, 5.0])
    r_ohm = rng.choice([2.0, 4.0, 5.0])

    ec = b_t * l_m * v_ms
    ic = ec / r_ohm
    f_mag = b_t * ic * l_m
    p_heat = (ic ** 2) * r_ohm

    fname = f"mag-rails-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_sliding_rod_rails(
            b_val=b_t,
            l_cm=l_cm,
            v_val=v_ms,
            r_val=r_ohm,
            b_into=True,
            out_path=str(asset_dir / fname),
            title="Thanh dẫn MN trượt đều trên hai thanh ray trong từ trường đều",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Thanh kim loại thẳng $MN$ dài $l = {fmt_tex(l_cm, 0)}\\text{{ cm}}$ có điện trở không đáng kể, "
        f"đặt vuông góc và trượt đều với tốc độ $v = {fmt_tex(v_ms, 1)}\\text{{ m/s}}$ trên hai thanh ray song song "
        f"nằm ngang nối với điện trở $R = {fmt_tex(r_ohm, 1)}\\ \\Omega$ như hình vẽ. Hệ đặt trong từ trường đều "
        f"$\\vec{{B}}$ vuông góc với mặt phẳng hai thanh ray, hướng vào trong và có độ lớn $B = {fmt_tex(b_t, 1)}\\text{{ T}}$. "
        f"Bỏ qua ma sát và điện trở của hai thanh ray."
    )

    flip_ec = rng.choice([True, False])
    pool = [
        make_statement(
            f"Độ lớn suất điện động cảm ứng sinh ra trên thanh $MN$ là $|e_c| = {fmt_tex(ec if flip_ec else ec * 2.0, 2)}\\text{{ V}}$.",
            flip_ec,
            f"Đổi $l = {fmt_tex(l_m, 2)}\\text{{ m}}$. Suất điện động cảm ứng $|e_c| = Blv = {fmt_tex(b_t, 1)} \\cdot {fmt_tex(l_m, 2)} \\cdot {fmt_tex(v_ms, 1)} = {fmt_tex(ec, 2)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Cường độ dòng điện cảm ứng chạy qua điện trở $R$ là $I_c = {fmt_tex(ic, 2)}\\text{{ A}}$.",
            True,
            f"Cường độ dòng cảm ứng $I_c = \\frac{{|e_c|}}{{R}} = \\frac{{{fmt_tex(ec, 2)}}}{{{fmt_tex(r_ohm, 1)}}} = {fmt_tex(ic, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Công suất tỏa nhiệt trên điện trở $R$ là $\\mathcal{{P}} = {fmt_tex(p_heat, 3)}\\text{{ W}}$.",
            True,
            f"Công suất tỏa nhiệt $\\mathcal{{P}} = I_c^2 R = ({fmt_tex(ic, 2)})^2 \\cdot {fmt_tex(r_ohm, 1)} = {fmt_tex(p_heat, 3)}\\text{{ W}}$.",
        ),
        make_statement(
            f"Để thanh $MN$ trượt đều với tốc độ $v$, ngoại lực kéo thanh phải có độ lớn $F = {fmt_tex(f_mag, 3)}\\text{{ N}}$.",
            True,
            f"Thanh trượt đều nên ngoại lực kéo cân bằng lực từ cản: $F = F_t = BI_c l = {fmt_tex(b_t, 1)} \\cdot {fmt_tex(ic, 2)} \\cdot {fmt_tex(l_m, 2)} = {fmt_tex(f_mag, 3)}\\text{{ N}}$.",
        ),
        make_statement(
            "Theo quy tắc bàn tay phải (hoặc định luật Lenz), dòng điện cảm ứng chạy trong thanh $MN$ có chiều từ $N$ đến $M$.",
            True,
            "Khi thanh trượt sang phải, diện tích khung tăng nên từ thông hướng vào trong tăng; từ trường cảm ứng phải hướng ra ngoài $\\odot$, theo quy tắc nắm tay phải dòng điện ngược chiều kim đồng hồ, tức chạy từ $N$ lên $M$.",
        ),
        make_statement(
            "Nếu tăng tốc độ kéo thanh lên gấp đôi thì công suất tỏa nhiệt trên điện trở $R$ cũng chỉ tăng gấp đôi.",
            False,
            "Vì $\\mathcal{P} = \\frac{e_c^2}{R} = \\frac{B^2 l^2 v^2}{R} \\propto v^2$, khi $v$ tăng gấp $2$ lần thì công suất tỏa nhiệt tăng gấp $4$ lần.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Thanh dẫn trượt trong từ trường đều và bảo toàn năng lượng",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Thanh dẫn $MN$ trượt đều trên khung ray chữ U trong từ trường đều $\\vec{B}$." if img_url else None,
    )


def p1_ac_generator_basic(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Pure GDPT 2018 AC generator basics (no complex RLC!)
    f_hz = rng.choice([50, 60])
    e0_coeff = rng.choice([100, 120, 220])
    # e(t) = e0_coeff * sqrt(2) * cos(2*pi*f*t) => E_rms = e0_coeff V
    r_ohm = rng.choice([20, 25, 44, 50])
    i_rms = e0_coeff / r_ohm
    p_w = e0_coeff * i_rms
    period_ms = 1000.0 / f_hz

    content = (
        f"Một máy phát điện xoay chiều tạo ra suất điện động xoay chiều có biểu thức "
        f"$e = {e0_coeff}\\sqrt{{2}}\\cos({2 * f_hz}\\pi t)\\text{{ (V)}}$ (với $t$ tính bằng giây). "
        f"Nối hai cực của máy phát với một điện trở thuần $R = {r_ohm}\\ \\Omega$ (bỏ qua điện trở trong của máy phát)."
    )

    flip_irms = rng.choice([True, False])
    pool = [
        make_statement(
            f"Giá trị hiệu dụng của suất điện động xoay chiều là $E = {e0_coeff}\\text{{ V}}$.",
            True,
            f"Từ $E_0 = {e0_coeff}\\sqrt{{2}}\\text{{ V}}$, giá trị hiệu dụng $E = \\frac{{E_0}}{{\\sqrt{{2}}}} = {e0_coeff}\\text{{ V}}$.",
        ),
        make_statement(
            f"Tần số của dòng điện xoay chiều phát ra là $f = {f_hz}\\text{{ Hz}}$.",
            True,
            f"Từ $\\omega = {2 * f_hz}\\pi\\text{{ rad/s}}$, tần số $f = \\frac{{\\omega}}{{2\\pi}} = {f_hz}\\text{{ Hz}}$.",
        ),
        make_statement(
            f"Cường độ dòng điện hiệu dụng chạy qua điện trở $R$ là $I = {fmt_tex(i_rms if flip_irms else i_rms * math.sqrt(2), 2)}\\text{{ A}}$.",
            flip_irms,
            f"Cường độ dòng điện hiệu dụng $I = \\frac{{E}}{{R}} = \\frac{{{e0_coeff}}}{{{r_ohm}}} = {fmt_tex(i_rms, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Công suất tỏa nhiệt trung bình trên điện trở $R$ là $\\mathcal{{P}} = {fmt_tex(p_w, 0)}\\text{{ W}}$.",
            True,
            f"Công suất tỏa nhiệt $\\mathcal{{P}} = \\frac{{E^2}}{{R}} = E \\cdot I = {e0_coeff} \\cdot {fmt_tex(i_rms, 2)} = {fmt_tex(p_w, 0)}\\text{{ W}}$.",
        ),
        make_statement(
            f"Trong mỗi giây, dòng điện xoay chiều đổi chiều đúng ${f_hz}$ lần.",
            False,
            f"Trong một chu kì dòng điện xoay chiều đổi chiều $2$ lần, nên trong $1$ giây ($f = {f_hz}$ chu kì) dòng điện đổi chiều $2f = {2 * f_hz}$ lần.",
        ),
        make_statement(
            f"Chu kì của dòng điện xoay chiều là $T = {fmt_tex(period_ms, 2)}\\text{{ ms}}$.",
            True,
            f"Chu kì $T = \\frac{{1}}{{f}} = \\frac{{1}}{{{f_hz}}}\\text{{ s}} \\approx {fmt_tex(period_ms, 2)}\\text{{ ms}}$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Đại cương về dòng điện xoay chiều và giá trị hiệu dụng",
        content=content,
        statement_pool=pool,
    )


def p1_transformer_power_transmission(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    u1_kv = rng.choice([10, 20, 22])
    k_step = rng.choice([5, 10])
    u2_kv = u1_kv * k_step
    n1 = rng.choice([400, 500, 1000])
    n2 = n1 * k_step
    p_mw = rng.choice([10, 20, 22])
    r_line = rng.choice([10, 20, 25])

    # Power loss before and after step-up (cos phi = 1)
    dp_after_kw = ((p_mw * 1e6) ** 2 * r_line / ((u2_kv * 1e3) ** 2)) / 1e3
    eff_pct = (1.0 - (dp_after_kw * 1e3) / (p_mw * 1e6)) * 100.0

    content = (
        f"Tại một nhà máy điện, công suất điện phát đi là $\\mathcal{{P}} = {p_mw}\\text{{ MW}}$ ở điện áp hiệu dụng "
        f"$U_1 = {u1_kv}\\text{{ kV}}$. Để giảm hao phí trên đường dây truyền tải có điện trở tổng cộng "
        f"$R = {r_line}\\ \\Omega$, người ta dùng máy biến áp lí tưởng có cuộn sơ cấp $N_1 = {n1}$ vòng và "
        f"cuộn thứ cấp $N_2 = {fmt_int_tex(n2)}$ vòng (coi hệ số công suất $\\cos\\varphi = 1$)."
    )

    flip_dp = rng.choice([True, False])
    pool = [
        make_statement(
            f"Đây là máy tăng áp, nâng điện áp truyền tải từ ${u1_kv}\\text{{ kV}}$ lên $U_2 = {u2_kv}\\text{{ kV}}$.",
            True,
            f"Vì $N_2 > N_1$ nên là máy tăng áp; $U_2 = U_1 \\frac{{N_2}}{{N_1}} = {u1_kv} \\cdot {k_step} = {u2_kv}\\text{{ kV}}$.",
        ),
        make_statement(
            f"Nhờ tăng điện áp lên ${k_step}$ lần, công suất hao phí tỏa nhiệt trên đường dây giảm đi ${k_step * k_step}$ lần.",
            True,
            f"Vì $\\Delta\\mathcal{{P}} = \\frac{{\\mathcal{{P}}^2 R}}{{U^2}}$ tỉ lệ nghịch với $U^2$, tăng $U$ lên ${k_step}$ lần thì hao phí giảm ${k_step}^2 = {k_step * k_step}$ lần.",
        ),
        make_statement(
            f"Công suất hao phí trên đường dây sau khi tăng áp là $\\Delta\\mathcal{{P}} = {fmt_tex(dp_after_kw if flip_dp else dp_after_kw * k_step, 1)}\\text{{ kW}}$.",
            flip_dp,
            f"Công suất hao phí $\\Delta\\mathcal{{P}} = \\frac{{\\mathcal{{P}}^2 R}}{{U_2^2}} = \\frac{{({p_mw}\\times 10^6)^2 \\cdot {r_line}}}{{({u2_kv}\\times 10^3)^2}} = {fmt_tex(dp_after_kw, 1)}\\text{{ kW}}$.",
        ),
        make_statement(
            f"Hiệu suất truyền tải điện năng trên đường dây sau khi tăng áp đạt xấp xỉ ${fmt_tex(eff_pct, 2)}\\%$.",
            True,
            f"Hiệu suất truyền tải $H = \\left(1 - \\frac{{\\Delta\\mathcal{{P}}}}{{\\mathcal{{P}}}}\\right)\\cdot 100\\% = \\left(1 - \\frac{{{fmt_tex(dp_after_kw, 1)}}}{{{p_mw * 1000}}}\\right)\\cdot 100\\% \\approx {fmt_tex(eff_pct, 2)}\\%$.",
        ),
        make_statement(
            "Máy biến áp hoạt động dựa trên hiện tượng cảm ứng điện từ và có thể dùng trực tiếp để tăng áp cho nguồn điện một chiều không đổi (ắc quy).",
            False,
            "Dòng điện một chiều không đổi tạo từ thông không biến thiên qua lõi sắt nên không sinh ra suất điện động cảm ứng ở cuộn thứ cấp; máy biến áp chỉ hoạt động với dòng điện xoay chiều.",
        ),
        make_statement(
            "Lõi thép của máy biến áp được ghép từ nhiều lá thép kĩ thuật điện mỏng cách điện với nhau nhằm giảm hao phí do dòng điện Foucault.",
            True,
            "Ghép nhiều lá thép mỏng sơn cách điện làm tăng điện trở của lõi theo phương dòng xoáy, qua đó hạn chế mạnh dòng điện Foucault tỏa nhiệt.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Máy biến áp và truyền tải điện năng đi xa",
        content=content,
        statement_pool=pool,
    )


# ===========================================================================
# PART 3: MATCHING 4x6 TEMPLATES
# ===========================================================================
def p3_magnetism_units(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đại lượng điện từ ở Cột I (1–4) với đơn vị đo chuẩn trong hệ SI ở Cột II (A–F).",
        pairs=[
            ("Cảm ứng từ ($B$)", "Tesla ($\\text{T}$)", "Đơn vị chuẩn SI của cảm ứng từ là Tesla ($1\\text{ T} = 1\\text{ N/(A}\\cdot\\text{m)}$)."),
            ("Từ thông ($\\Phi$)", "Weber ($\\text{Wb}$)", "Đơn vị chuẩn SI của từ thông là Weber ($1\\text{ Wb} = 1\\text{ T}\\cdot\\text{m}^2$)."),
            ("Suất điện động cảm ứng ($e_c$)", "Vôn ($\\text{V}$)", "Suất điện động cảm ứng có đơn vị SI là Vôn ($1\\text{ V} = 1\\text{ Wb/s}$)."),
            ("Lực từ ($F$)", "Niu-tơn ($\\text{N}$)", "Lực từ là một lực cơ học nên đơn vị chuẩn SI là Niu-tơn ($\\text{N}$)."),
        ],
        distractors=[
            ("Becquerel ($\\text{Bq}$)", "đơn vị của độ phóng xạ"),
            ("Kelvin ($\\text{K}$)", "đơn vị của nhiệt độ tuyệt đối"),
        ],
    )


def p3_magnetism_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi khái niệm Từ trường & Cảm ứng điện từ ở Cột I (1–4) với công thức chuẩn ở Cột II (A–F).",
        pairs=[
            ("Độ lớn lực từ tác dụng lên đoạn dây mang dòng điện", "$F = BIl\\sin\\alpha$", "Lực từ tác dụng lên đoạn dây dài $l$ mang dòng $I$ đặt hợp góc $\\alpha$ với $\\vec{B}$ là $F = BIl\\sin\\alpha$."),
            ("Từ thông qua khung dây $N$ vòng", "$\\Phi = NBS\\cos\\alpha$", "Từ thông gửi qua khung dây $N$ vòng diện tích $S$ là $\\Phi = NBS\\cos\\alpha$."),
            ("Độ lớn suất điện động cảm ứng (định luật Faraday)", "$|e_c| = \\left|\\frac{\\Delta\\Phi}{\\Delta t}\\right|$", "Độ lớn suất điện động cảm ứng tỉ lệ với tốc độ biến thiên từ thông qua mạch kín."),
            ("Hệ thức máy biến áp lí tưởng", "$\\frac{U_1}{U_2} = \\frac{N_1}{N_2}$", "Với máy biến áp lí tưởng, tỉ số điện áp hiệu dụng bằng tỉ số số vòng dây."),
        ],
        distractors=[
            ("$pV = nRT$", "phương trình trạng thái khí lí tưởng"),
            ("$E_{\\text{lk}} = \\Delta m c^2$", "năng lượng liên kết hạt nhân"),
        ],
    )


def p3_em_applications(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi thiết bị ứng dụng điện từ ở Cột I (1–4) với nguyên lí vật lí chủ đạo ở Cột II (A–F).",
        pairs=[
            ("Bếp từ (bếp cảm ứng)", "Dùng từ trường biến thiên sinh ra dòng điện Foucault làm nóng trực tiếp đáy nồi sắt từ.", "Bếp từ làm nóng đáy nồi kim loại nhiễm từ bằng tác dụng nhiệt của dòng điện Foucault."),
            ("Máy biến áp", "Dựa trên hiện tượng cảm ứng điện từ để biến đổi điện áp xoay chiều mà không đổi tần số.", "Từ thông xoay chiều qua lõi thép cảm ứng suất điện động ở cuộn thứ cấp."),
            ("Loa điện động (micro/loa)", "Dựa trên tác dụng của lực từ lên cuộn dây mang dòng điện đặt trong từ trường nam châm.", "Dòng điện âm tần chạy qua cuộn dây trong từ trường làm màng loa dao động phát âm."),
            ("Máy phát điện xoay chiều", "Quay khung dây (hoặc nam châm) làm từ thông biến thiên điều hòa tạo suất điện động xoay chiều.", "Cơ năng chuyển hóa thành điện năng nhờ hiện tượng cảm ứng điện từ."),
        ],
        distractors=[
            ("Dựa trên phản ứng phân hạch dây chuyền của hạt nhân $^{235}\\text{U}$.", "nguyên lí nhà máy điện hạt nhân"),
            ("Dựa trên định luật Boyle về nén đẳng nhiệt chất khí.", "nguyên lí khí lí tưởng"),
        ],
    )


def p3_lenz_direction_cases(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi thao tác thí nghiệm ở Cột I (1–4) với hệ quả vật lí đúng theo định luật Faraday – Lenz ở Cột II (A–F).",
        pairs=[
            ("Đưa cực Bắc nam châm lại gần miệng ống dây kín", "Từ thông tăng, ống dây sinh lực đẩy chống lại nam châm tiến lại gần.", "Mặt ống dây gần nam châm trở thành cực Bắc để đẩy cực Bắc của nam châm."),
            ("Kéo cực Bắc nam châm ra xa miệng ống dây kín", "Từ thông giảm, ống dây sinh lực hút giữ nam châm lại.", "Mặt ống dây gần nam châm trở thành cực Nam để hút cực Bắc của nam châm."),
            ("Giữ thanh nam châm đứng yên bên trong lòng ống dây", "Từ thông không đổi theo thời gian nên không có dòng điện cảm ứng.", "Điều kiện xuất hiện dòng cảm ứng là từ thông phải biến thiên ($\\Delta\\Phi \\neq 0$)."),
            ("Quay đều khung dây kín quanh trục vuông góc với đường sức từ", "Từ thông biến thiên điều hòa, sinh ra dòng điện cảm ứng xoay chiều.", "Góc $\\alpha = \\omega t$ biến đổi liên tục tạo từ thông $\\Phi = NBS\\cos(\\omega t)$."),
        ],
        distractors=[
            ("Xuất hiện dòng điện một chiều không đổi có cường độ tăng vô hạn.", "sai về bản chất cảm ứng điện từ"),
            ("Khung dây tự nóng chảy ngay cả khi từ trường bằng $0$.", "không có cơ sở vật lí"),
        ],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (RECOGNITION + APPLIED)
# ===========================================================================
def p4_magnetic_force_wire(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    b_t = rng.choice([0.2, 0.4, 0.5, 0.8])
    i_a = rng.choice([2.5, 4.0, 5.0, 6.0])
    l_cm = rng.choice([20, 25, 40, 50])
    ang = rng.choice([30, 90])
    sin_a = 0.5 if ang == 30 else 1.0
    f_val = b_t * i_a * (l_cm / 100.0) * sin_a
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một đoạn dây dẫn thẳng dài $l = {l_cm}\\text{{ cm}}$ mang dòng điện không đổi $I = {fmt_tex(i_a, 1)}\\text{{ A}}$ "
            f"được đặt trong từ trường đều có độ lớn cảm ứng từ $B = {fmt_tex(b_t, 1)}\\text{{ T}}$ sao cho dây hợp với vectơ "
            f"$\\vec{{B}}$ một góc $\\alpha = {ang}^\\circ$. Tính độ lớn lực từ $F$ tác dụng lên đoạn dây theo đơn vị Niu-tơn ($\\text{{N}}$)."
        ),
        correct_val=f_val,
        unit="N",
        decimals=2,
        explanation_vi=(
            f"Đổi $l = {fmt_tex(l_cm / 100.0, 2)}\\text{{ m}}$. Áp dụng công thức lực từ:\n"
            f"$$F = BIl\\sin\\alpha = {fmt_tex(b_t, 1)} \\cdot {fmt_tex(i_a, 1)} \\cdot {fmt_tex(l_cm / 100.0, 2)} \\cdot \\sin {ang}^\\circ = {fmt_tex(f_val, 2)}\\text{{ N}}$$"
        ),
    )


def p4_current_balance_b(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    b_mt = rng.choice([40, 50, 60, 80, 100])
    i_a = rng.choice([2.0, 2.5, 4.0, 5.0])
    l_cm = rng.choice([5, 8, 10])
    # delta_m (g) = (B * I * l / g) * 1000 with g = 10
    delta_m_g = (b_mt * 1e-3) * i_a * (l_cm * 1e-2) / 10.0 * 1000.0
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Trong thí nghiệm cân dòng điện, một đoạn dây dài $l = {l_cm}\\text{{ cm}}$ đặt vuông góc với từ trường đều "
            f"trong lòng nam châm đặt trên đĩa cân điện tử. Khi cho dòng điện $I = {fmt_tex(i_a, 1)}\\text{{ A}}$ chạy qua dây, "
            f"số chỉ cân điện tử tăng thêm $\\Delta m = {fmt_tex(delta_m_g, 2)}\\text{{ g}}$. Lấy $g = 10\\text{{ m/s}}^2$. "
            f"Tính độ lớn cảm ứng từ $B$ theo đơn vị miliTesla ($\\text{{mT}}$)."
        ),
        correct_val=float(b_mt),
        unit="mT",
        decimals=0,
        explanation_vi=(
            f"Lực từ $F = \\Delta m \\cdot g = {fmt_tex(delta_m_g, 2)}\\times 10^{{-3}} \\cdot 10 = {fmt_tex(delta_m_g * 1e-2, 4)}\\text{{ N}}$.\n"
            f"$$B = \\frac{{F}}{{Il}} = \\frac{{{fmt_tex(delta_m_g * 1e-2, 4)}}}{{{fmt_tex(i_a, 1)} \\cdot {fmt_tex(l_cm * 1e-2, 2)}}} = {fmt_tex(b_mt * 1e-3, 3)}\\text{{ T}} = {b_mt}\\text{{ mT}}$$"
        ),
    )


def p4_faraday_emf(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    n_turns = rng.choice([100, 200, 300, 500])
    s_cm2 = rng.choice([20, 25, 40, 50])
    b1 = rng.choice([0.1, 0.2])
    b2 = rng.choice([0.5, 0.6, 0.8])
    dt = rng.choice([0.1, 0.2, 0.25])
    ec = n_turns * (b2 - b1) * (s_cm2 * 1e-4) / dt
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một khung dây gồm $N = {n_turns}$ vòng, diện tích mỗi vòng $S = {s_cm2}\\text{{ cm}}^2$, đặt vuông góc với "
            f"đường sức từ của một từ trường đều. Trong thời gian $\\Delta t = {fmt_tex(dt, 2)}\\text{{ s}}$, cảm ứng từ tăng đều "
            f"từ $B_1 = {fmt_tex(b1, 1)}\\text{{ T}}$ lên $B_2 = {fmt_tex(b2, 1)}\\text{{ T}}$. Tính độ lớn suất điện động cảm ứng "
            f"$|e_c|$ xuất hiện trong khung dây theo đơn vị Vôn ($\\text{{V}}$)."
        ),
        correct_val=ec,
        unit="V",
        decimals=2,
        explanation_vi=(
            f"Đổi $S = {s_cm2}\\times 10^{{-4}}\\text{{ m}}^2$. Theo định luật Faraday:\n"
            f"$$|e_c| = N\\frac{{|B_2 - B_1|S}}{{\\Delta t}} = {n_turns} \\cdot \\frac{{({fmt_tex(b2, 1)} - {fmt_tex(b1, 1)}) \\cdot {s_cm2}\\times 10^{{-4}}}}{{{fmt_tex(dt, 2)}}} = {fmt_tex(ec, 2)}\\text{{ V}}$$"
        ),
    )


def p4_sliding_rod_power(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    b_t = rng.choice([0.5, 0.8, 1.0])
    l_cm = rng.choice([20, 40, 50])
    v_ms = rng.choice([2.0, 4.0, 5.0])
    r_ohm = rng.choice([2.0, 4.0, 5.0])
    ec = b_t * (l_cm / 100.0) * v_ms
    p_w = (ec ** 2) / r_ohm
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Thanh dẫn thẳng $MN$ dài $l = {l_cm}\\text{{ cm}}$ (điện trở không đáng kể) trượt đều với tốc độ $v = {fmt_tex(v_ms, 1)}\\text{{ m/s}}$ "
            f"trên hai thanh ray song song nối với điện trở $R = {fmt_tex(r_ohm, 1)}\\ \\Omega$ trong từ trường đều vuông góc mặt phẳng ray "
            f"có $B = {fmt_tex(b_t, 1)}\\text{{ T}}$. Tính công suất tỏa nhiệt trên điện trở $R$ theo đơn vị Oát ($\\text{{W}}$)."
        ),
        correct_val=p_w,
        unit="W",
        decimals=2,
        explanation_vi=(
            f"Suất điện động cảm ứng: $|e_c| = Blv = {fmt_tex(b_t, 1)} \\cdot {fmt_tex(l_cm / 100.0, 2)} \\cdot {fmt_tex(v_ms, 1)} = {fmt_tex(ec, 2)}\\text{{ V}}$.\n"
            f"Công suất tỏa nhiệt: $$\\mathcal{{P}} = \\frac{{e_c^2}}{{R}} = \\frac{{({fmt_tex(ec, 2)})^2}}{{{fmt_tex(r_ohm, 1)}}} = {fmt_tex(p_w, 2)}\\text{{ W}}$$"
        ),
    )


def p4_ac_rms_and_max_emf(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    n_turns = rng.choice([100, 200, 250])
    s_cm2 = rng.choice([50, 80, 100])
    b_t = rng.choice([0.1, 0.2, 0.25])
    f_hz = rng.choice([50, 25])
    omega = 2.0 * math.pi * f_hz
    e0 = omega * n_turns * b_t * (s_cm2 * 1e-4)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một khung dây dẫn phẳng gồm $N = {n_turns}$ vòng, diện tích mỗi vòng $S = {s_cm2}\\text{{ cm}}^2$, "
            f"quay đều với tần số $f = {f_hz}\\text{{ Hz}}$ quanh trục vuông góc với các đường sức của từ trường đều "
            f"có cảm ứng từ $B = {fmt_tex(b_t, 2)}\\text{{ T}}$. Lấy $\\pi \\approx 3{{,}}1416$. Tính suất điện động cực đại $E_0$ "
            f"trong khung dây theo đơn vị Vôn ($\\text{{V}}$, làm tròn đến $1$ chữ số sau dấu phẩy)."
        ),
        correct_val=e0,
        unit="V",
        decimals=1,
        explanation_vi=(
            f"Tần số góc $\\omega = 2\\pi f = {2 * f_hz}\\pi\\text{{ rad/s}}$, $S = {s_cm2}\\times 10^{{-4}}\\text{{ m}}^2$.\n"
            f"$$E_0 = \\omega NBS = 2\\pi \\cdot {f_hz} \\cdot {n_turns} \\cdot {fmt_tex(b_t, 2)} \\cdot {s_cm2}\\times 10^{{-4}} \\approx {fmt_tex(e0, 1)}\\text{{ V}}$$"
        ),
    )


def p4_transformer_transmission_loss(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p_kw = rng.choice([200, 400, 500, 1000])
    u_kv = rng.choice([10, 20, 25])
    r_ohm = rng.choice([5, 8, 10, 20])
    dp_kw = ((p_kw * 1e3) ** 2 * r_ohm / ((u_kv * 1e3) ** 2)) / 1e3
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Truyền tải công suất điện xoay chiều $\\mathcal{{P}} = {p_kw}\\text{{ kW}}$ đi xa bằng đường dây có điện trở "
            f"tổng cộng $R = {r_ohm}\\ \\Omega$ ở điện áp hiệu dụng nơi phát $U = {u_kv}\\text{{ kV}}$ (coi $\\cos\\varphi = 1$). "
            f"Tính công suất hao phí tỏa nhiệt $\\Delta\\mathcal{{P}}$ trên đường dây theo đơn vị $\\text{{kW}}$."
        ),
        correct_val=dp_kw,
        unit="kW",
        decimals=2,
        explanation_vi=(
            f"Áp dụng công thức hao phí truyền tải (với $\\cos\\varphi = 1$):\n"
            f"$$\\Delta\\mathcal{{P}} = \\frac{{\\mathcal{{P}}^2 R}}{{U^2}} = \\frac{{({p_kw}\\times 10^3)^2 \\cdot {r_ohm}}}{{({u_kv}\\times 10^3)^2}} = {fmt_tex(dp_kw, 2)}\\text{{ kW}}$$"
        ),
    )


def p1_flux_piecewise_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    """Đồ thị từ thông Φ(t) gấp khúc nhiều đoạn."""
    phi_peak = rng.choice([4.0, 6.0, 8.0])  # mWb
    # 3 segments: [0..0.2] rising 0->peak; [0.2..0.5] constant peak; [0.5..0.9] falling peak->0
    pts = [(0.0, 0.0), (0.2, phi_peak), (0.5, phi_peak), (0.9, 0.0)]
    n_turns = rng.choice([100, 200])
    r_loop = rng.choice([2.0, 4.0])
    e1 = n_turns * (phi_peak * 1e-3) / 0.2
    e3 = n_turns * (phi_peak * 1e-3) / 0.4
    i1 = e1 / r_loop

    fname = f"mag-fluxpw-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_flux_piecewise(
            points=pts, mode="flux", x_unit="s", y_unit="mWb",
            x_step=0.1, y_step=phi_peak / 4.0, x_decimals=1, y_decimals=1,
            out_path=str(asset_dir / fname),
            title="Đồ thị biến thiên từ thông Φ(t) qua một vòng dây dẫn",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một cuộn dây kín gồm $N = {n_turns}$ vòng dây có tổng điện trở $R = {fmt_tex(r_loop, 0)}\\text{{ }}\\Omega$ đặt trong từ trường "
        f"biến thiên. Đồ thị biểu diễn sự biến thiên của từ thông $\\Phi$ qua mỗi vòng dây theo thời gian $t$ có dạng "
        f"đường gấp khúc như hình vẽ."
    )
    f_e1 = rng.choice([True, False])
    f_e3 = rng.choice([True, False])
    pool = [
        make_statement(
            f"Trong khoảng thời gian từ $t = 0$ đến $t = 0{{,}}2\\text{{ s}}$, độ lớn suất điện động cảm ứng trong cuộn dây là "
            f"$|e_1| = {fmt_tex(e1 if f_e1 else e1 * 0.5, 1)}\\text{{ V}}$.",
            f_e1,
            f"Định luật Faraday: $|e_1| = N\\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = {n_turns} \\cdot \\frac{{{fmt_tex(phi_peak, 0)}\\times 10^{{-3}}}}{{0{{,}}2}} = {fmt_tex(e1, 1)}\\text{{ V}}$.",
        ),
        make_statement(
            "Trong khoảng thời gian từ $t = 0{,}2\\text{ s}$ đến $t = 0{,}5\\text{ s}$, không có dòng điện cảm ứng chạy trong cuộn dây.",
            True,
            "Trên đoạn $[0{,}2; 0{,}5]\\text{ s}$, từ thông không đổi ($\\Delta\\Phi = 0$) nên suất điện động cảm ứng và dòng điện cảm ứng đều bằng $0$.",
        ),
        make_statement(
            f"Trong khoảng thời gian từ $t = 0{{,}}5\\text{{ s}}$ đến $t = 0{{,}}9\\text{{ s}}$, độ lớn suất điện động cảm ứng là "
            f"$|e_3| = {fmt_tex(e3 if f_e3 else e1, 1)}\\text{{ V}}$.",
            f_e3,
            f"Độ lớn suất điện động trên đoạn giảm đều: $|e_3| = N\\frac{{{fmt_tex(phi_peak, 0)}\\times 10^{{-3}}}}{{0{{,}}9 - 0{{,}}5}} = {fmt_tex(e3, 1)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Cường độ dòng điện cảm ứng trong cuộn dây ở giai đoạn đầu ($0 \\to 0{{,}}2\\text{{ s}}$) bằng $I_1 = {fmt_tex(i1, 2)}\\text{{ A}}$.",
            True,
            f"Cường độ dòng cảm ứng: $I_1 = \\frac{{|e_1|}}{{R}} = \\frac{{{fmt_tex(e1, 1)}}}{{{fmt_tex(r_loop, 0)}}} = {fmt_tex(i1, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            "Chiều của dòng điện cảm ứng trong giai đoạn $0 \\to 0{,}2\\text{ s}$ ngược với chiều dòng điện cảm ứng trong giai đoạn $0{,}5 \\to 0{,}9\\text{ s}$.",
            True,
            "Giai đoạn đầu từ thông tăng ($\\Delta\\Phi > 0$), giai đoạn sau từ thông giảm ($\\Delta\\Phi < 0$), nên theo định luật Lenz chiều dòng điện cảm ứng đảo ngược nhau.",
        ),
        make_statement(
            "Vì từ thông đạt giá trị cực đại trên đoạn $0{,}2 \\to 0{,}5\\text{ s}$ nên suất điện động cảm ứng cũng đạt cực đại trên đoạn này.",
            False,
            "Suất điện động cảm ứng tỉ lệ với tốc độ biến thiên từ thông $|\\Delta\\Phi/\\Delta t|$ (độ dốc đồ thị), không phụ thuộc độ lớn tĩnh của $\\Phi$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Phân tích đồ thị từ thông Φ(t) dạng đường gấp khúc",
        content, pool,
        image=img_url,
        image_caption="Đồ thị $\\Phi(t)$ qua mỗi vòng dây của cuộn dây kín." if img_url else None,
    )


def p1_window_earth_magnetic(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    """Khung cửa sổ kim loại quay 90 độ trong từ trường Trái Đất."""
    w_m = rng.choice([0.8, 1.0])
    h_m = rng.choice([1.2, 1.5])
    area = w_m * h_m
    bh_ut = rng.choice([40.0, 50.0])  # microTesla
    phi_uwb = bh_ut * area  # uWb
    dt_s = rng.choice([0.4, 0.5])
    e_uv = phi_uwb / dt_s

    content = (
        f"Một khung cửa sổ bằng nhôm hình chữ nhật kích thước ${fmt_tex(w_m, 1)}\\text{{ m}} \\times {fmt_tex(h_m, 1)}\\text{{ m}}$ "
        f"đang đóng kín sao cho mặt phẳng khung cửa vuông góc với thành phần nằm ngang của từ trường Trái Đất có cảm ứng từ "
        f"$B_h = {fmt_tex(bh_ut, 0)}\\text{{ }}\\mu\\text{{T}}$ ($1\\text{{ }}\\mu\\text{{T}} = 10^{{-6}}\\text{{ T}}$). "
        f"Người ta mở cánh cửa quay đều một góc $90^\\circ$ trong khoảng thời gian $\\Delta t = {fmt_tex(dt_s, 1)}\\text{{ s}}$ "
        f"để mặt phẳng khung cửa song song với thành phần ngang $\\vec{{B}}_h$."
    )
    f_phi = rng.choice([True, False])
    f_e = rng.choice([True, False])
    pool = [
        make_statement(
            f"Diện tích của khung cửa sổ là $S = {fmt_tex(area, 2)}\\text{{ m}}^2$.",
            True,
            f"Diện tích khung chữ nhật: $S = {fmt_tex(w_m, 1)} \\cdot {fmt_tex(h_m, 1)} = {fmt_tex(area, 2)}\\text{{ m}}^2$.",
        ),
        make_statement(
            f"Từ thông ban đầu qua khung cửa khi cửa đang đóng kín là $\\Phi_1 = {fmt_tex(phi_uwb if f_phi else phi_uwb * 2.0, 1)}\\text{{ }}\\mu\\text{{Wb}}$.",
            f_phi,
            f"Khi đóng kín, $\\vec{{n}} \\parallel \\vec{{B}}_h$ ($\\alpha_1 = 0^\\circ$) nên $\\Phi_1 = B_h S = {fmt_tex(bh_ut, 0)} \\cdot {fmt_tex(area, 2)} = {fmt_tex(phi_uwb, 1)}\\text{{ }}\\mu\\text{{Wb}}$.",
        ),
        make_statement(
            "Khi mở cửa quay góc $90^\\circ$ để mặt phẳng khung song song với $\\vec{B}_h$, từ thông qua khung cửa giảm về bằng $0$.",
            True,
            "Khi mặt phẳng khung song song $\\vec{B}_h$ thì $\\vec{n} \\perp \\vec{B}_h$ ($\\alpha_2 = 90^\\circ$), nên $\\Phi_2 = B_h S \\cos 90^\\circ = 0$.",
        ),
        make_statement(
            f"Suất điện động cảm ứng trung bình xuất hiện trong khung cửa sổ khi mở là "
            f"$|e_c| = {fmt_tex(e_uv if f_e else e_uv * 0.5, 1)}\\text{{ }}\\mu\\text{{V}}$.",
            f_e,
            f"Suất điện động cảm ứng trung bình: $|e_c| = \\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = \\frac{{{fmt_tex(phi_uwb, 1)}}}{{{fmt_tex(dt_s, 1)}}} = {fmt_tex(e_uv, 1)}\\text{{ }}\\mu\\text{{V}}$.",
        ),
        make_statement(
            "Nếu mở cánh cửa càng nhanh (thời gian $\\Delta t$ càng nhỏ) thì suất điện động cảm ứng trung bình xuất hiện trên khung cửa càng lớn.",
            True,
            "Với cùng độ biến thiên từ thông $|\\Delta\\Phi|$, suất điện động $|e_c| = |\\Delta\\Phi|/\\Delta t$ tỉ lệ nghịch với thời gian mở cửa $\\Delta t$.",
        ),
        make_statement(
            "Vì từ trường Trái Đất là từ trường đều tại vị trí ngôi nhà nên khi quay khung cửa sổ không bao giờ xuất hiện suất điện động cảm ứng.",
            False,
            "Dù $B_h$ không đổi nhưng góc $\\alpha$ giữa pháp tuyến khung và $\\vec{B}_h$ thay đổi từ $0^\\circ$ đến $90^\\circ$ làm từ thông biến thiên nên vẫn xuất hiện suất điện động cảm ứng.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Khung cửa sổ kim loại quay trong từ trường Trái Đất",
        content, pool,
    )


def p3_flux_piecewise_match(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    phi_peak = rng.choice([4.0, 8.0])  # mWb
    pts = [(0.0, 0.0), (0.2, phi_peak), (0.5, phi_peak), (0.9, 0.0)]
    n_turns = 100
    e1 = n_turns * (phi_peak * 1e-3) / 0.2
    e3 = n_turns * (phi_peak * 1e-3) / 0.4

    fname = f"mag-p3-flux-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_flux_piecewise(
            points=pts, mode="flux", x_unit="s", y_unit="mWb",
            x_step=0.1, y_step=phi_peak / 4.0, x_decimals=1, y_decimals=1,
            out_path=str(asset_dir / fname),
            title="Đồ thị từ thông Φ(t) qua mỗi vòng của cuộn dây N = 100 vòng",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    pairs = [
        ("Độ lớn suất điện động cảm ứng trong đoạn $0 \\to 0{,}2\\text{ s}$", f"${fmt_tex(e1, 1)}\\text{{ V}}$", f"$|e_1| = 100 \\cdot \\frac{{{fmt_tex(phi_peak, 0)}\\times 10^{{-3}}}}{{0{{,}}2}} = {fmt_tex(e1, 1)}\\text{{ V}}$."),
        ("Độ lớn suất điện động cảm ứng trong đoạn $0{,}2 \\to 0{,}5\\text{ s}$", "$0\\text{ V}$", "Từ thông không đổi nên tốc độ biến thiên bằng $0$."),
        ("Độ lớn suất điện động cảm ứng trong đoạn $0{,}5 \\to 0{,}9\\text{ s}$", f"${fmt_tex(e3, 1)}\\text{{ V}}$", f"$|e_3| = 100 \\cdot \\frac{{{fmt_tex(phi_peak, 0)}\\times 10^{{-3}}}}{{0{{,}}4}} = {fmt_tex(e3, 1)}\\text{{ V}}$."),
        ("Tốc độ biến thiên từ thông qua $1$ vòng dây trong đoạn $0 \\to 0{,}2\\text{ s}$", f"${fmt_tex(phi_peak / 0.2, 0)}\\text{{ mWb/s}}$", f"$\\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = \\frac{{{fmt_tex(phi_peak, 0)}}}{{0{{,}}2}} = {fmt_tex(phi_peak / 0.2, 0)}\\text{{ mWb/s}}$."),
    ]
    distractors = [
        (f"${fmt_tex(e1 * 2.0, 1)}\\text{{ V}}$", "nhầm nhân đôi kết quả suất điện động cảm ứng"),
        (f"${fmt_tex(phi_peak, 0)}\\text{{ mWb/s}}$", "nhầm giá trị cực đại của từ thông với tốc độ biến thiên từ thông"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Quan sát đồ thị từ thông $\\Phi(t)$ qua mỗi vòng của cuộn dây $N = 100$ vòng dưới đây và ghép mỗi đại lượng ở cột trái với giá trị đúng ở cột phải.",
        pairs, distractors,
        image=img_url,
        image_caption="Đồ thị $\\Phi(t)$ gấp khúc qua một vòng dây ($N = 100$ vòng)." if img_url else None,
    )


def p4_flux_piecewise_emf(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    phi_peak = rng.choice([4.0, 6.0, 8.0])
    pts = [(0.0, phi_peak), (0.2, phi_peak), (0.6, 0.0), (0.8, 0.0)]
    n_turns = rng.choice([100, 200, 250])
    e_val = n_turns * (phi_peak * 1e-3) / 0.4

    fname = f"mag-p4-flux-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_flux_piecewise(
            points=pts, mode="flux", x_unit="s", y_unit="mWb",
            x_step=0.2, y_step=phi_peak / 4.0, x_decimals=1, y_decimals=1,
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Đồ thị biểu diễn từ thông $\\Phi$ qua mỗi vòng của một cuộn dây gồm $N = {n_turns}$ vòng theo thời gian $t$ "
            f"như hình vẽ. Tính độ lớn suất điện động cảm ứng xuất hiện trong cuộn dây trong khoảng thời gian từ $0{{,}}2\\text{{ s}}$ "
            f"đến $0{{,}}6\\text{{ s}}$ theo đơn vị $\\text{{V}}$."
        ),
        correct_val=e_val,
        unit="V",
        decimals=1,
        image=img_url,
        image_caption="Đồ thị $\\Phi(t)$ dạng đường gấp khúc." if img_url else None,
        explanation_vi=(
            f"Trong khoảng $0{{,}}2\\text{{ s}} \\to 0{{,}}6\\text{{ s}}$, từ thông giảm đều từ ${fmt_tex(phi_peak, 0)}\\text{{ mWb}}$ về $0$.\n"
            f"$$|e_c| = N\\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = {n_turns} \\cdot \\frac{{{fmt_tex(phi_peak, 0)}\\times 10^{{-3}}}}{{0{{,}}4}} = {fmt_tex(e_val, 1)}\\text{{ V}}$$"
        ),
    )


def p4_window_earth_emf(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    area = rng.choice([1.0, 1.2, 1.5, 1.8])
    bh_ut = rng.choice([40.0, 50.0])
    dt_s = rng.choice([0.4, 0.5])
    e_uv = (bh_ut * area) / dt_s
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một khung cửa sổ kim loại có diện tích $S = {fmt_tex(area, 1)}\\text{{ m}}^2$ ban đầu đặt vuông góc với thành phần ngang "
            f"của từ trường Trái Đất có cảm ứng từ $B_h = {fmt_tex(bh_ut, 0)}\\text{{ }}\\mu\\text{{T}}$. Mở cánh cửa quay góc $90^\\circ$ "
            f"trong thời gian $\\Delta t = {fmt_tex(dt_s, 1)}\\text{{ s}}$ để mặt phẳng khung song song với $\\vec{{B}}_h$. "
            f"Tính độ lớn suất điện động cảm ứng trung bình trong khung cửa theo đơn vị $\\mu\\text{{V}}$."
        ),
        correct_val=e_uv,
        unit="$\\mu\\text{V}$",
        decimals=1,
        explanation_vi=(
            f"Độ biến thiên từ thông $|\\Delta\\Phi| = B_h S = {fmt_tex(bh_ut, 0)} \\cdot {fmt_tex(area, 1)} = {fmt_tex(bh_ut * area, 1)}\\text{{ }}\\mu\\text{{Wb}}$.\n"
            f"$$|e_c| = \\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = \\frac{{{fmt_tex(bh_ut * area, 1)}}}{{{fmt_tex(dt_s, 1)}}} = {fmt_tex(e_uv, 1)}\\text{{ }}\\mu\\text{{V}}$$"
        ),
    )


PART1_TEMPLATES = [
    ("mag_p1_current_balance", p1_current_balance_experiment),
    ("mag_p1_flux_faraday", p1_magnetic_flux_faraday),
    ("mag_p1_magnet_solenoid", p1_magnet_solenoid_lenz),
    ("mag_p1_sliding_rod", p1_sliding_rod_rails),
    ("mag_p1_ac_basic", p1_ac_generator_basic),
    ("mag_p1_transformer_loss", p1_transformer_power_transmission),
    ("mag_p1_flux_piecewise", p1_flux_piecewise_graph),
    ("mag_p1_window_earth", p1_window_earth_magnetic),
]

PART3_TEMPLATES = [
    ("mag_p3_units", p3_magnetism_units),
    ("mag_p3_formulas", p3_magnetism_formulas),
    ("mag_p3_apps", p3_em_applications),
    ("mag_p3_lenz_cases", p3_lenz_direction_cases),
    ("mag_p3_flux_piecewise", p3_flux_piecewise_match),
]

PART4_TEMPLATES = [
    ("mag_p4_force_wire", p4_magnetic_force_wire),
    ("mag_p4_balance_b", p4_current_balance_b),
    ("mag_p4_faraday", p4_faraday_emf),
    ("mag_p4_sliding_power", p4_sliding_rod_power),
    ("mag_p4_ac_max_emf", p4_ac_rms_and_max_emf),
    ("mag_p4_transmission", p4_transformer_transmission_loss),
    ("mag_p4_flux_piecewise", p4_flux_piecewise_emf),
    ("mag_p4_window_earth", p4_window_earth_emf),
]
