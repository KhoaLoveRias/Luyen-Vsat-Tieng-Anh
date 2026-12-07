"""Grade 11 - Chapter 3: Điện trường & Tụ điện (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import plot_dc_circuit, plot_electric_field
from ..utils import (
    E_CHARGE,
    K_COULOMB,
    M_ELECTRON,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_sci_tex,
    fmt_tex,
    fmt_vn,
    make_statement,
    make_table,
)


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_field_lines_coulomb_contact(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (q1_uC, q2_uC, r_cm, variant)
        (6.0, -2.0, 10.0, "dipole"),
        (8.0, -4.0, 12.0, "dipole"),
        (6.0, 2.0, 10.0, "same_pos"),
        (8.0, 4.0, 12.0, "same_pos"),
    ]
    q1_uc, q2_uc, r_cm, variant = rng.choice(cases)
    q1 = q1_uc * 1e-6
    q2 = q2_uc * 1e-6
    r_m = r_cm / 100.0
    f_init = K_COULOMB * abs(q1 * q2) / (r_m * r_m)
    q_after_uc = (q1_uc + q2_uc) / 2.0
    q_after = q_after_uc * 1e-6
    f_after = K_COULOMB * (q_after * q_after) / (r_m * r_m)
    is_attract = (q1_uc * q2_uc) < 0

    fname = f"ef-lines-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_electric_field(
            variant=variant,
            q1_label=f"+{fmt_vn(abs(q1_uc), 0)} μC",
            q2_label=f"{'−' if q2_uc < 0 else '+'}{fmt_vn(abs(q2_uc), 0)} μC",
            out_path=str(asset_dir / fname),
            title="Phổ đường sức điện của hệ hai điện tích điểm",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Hai quả cầu kim loại nhỏ giống hệt nhau đặt trong chân không cách nhau $r = {fmt_tex(r_cm, 0)}\\text{{ cm}}$, "
        f"mang điện tích lần lượt là $q_1 = +{fmt_tex(q1_uc, 0)}\\text{{ }}\\mu\\text{{C}}$ và "
        f"$q_2 = {'-' if q2_uc < 0 else '+'}{fmt_tex(abs(q2_uc), 0)}\\text{{ }}\\mu\\text{{C}}$ "
        f"(phổ đường sức điện minh họa như hình vẽ). Lấy $k = 9\\times 10^9\\text{{ N}}\\cdot\\text{{m}}^2/\\text{{C}}^2$."
    )

    f_f1 = rng.choice([True, False])
    f_f2 = rng.choice([True, False])
    pool = [
        make_statement(
            f"Ban đầu hai quả cầu {'hút' if is_attract else 'đẩy'} nhau bằng lực tĩnh điện có độ lớn "
            f"$F_1 = {fmt_tex(f_init if f_f1 else f_init * 2.0, 2)}\\text{{ N}}$.",
            f_f1,
            f"Theo định luật Coulomb: $F_1 = k\\frac{{|q_1 q_2|}}{{r^2}} = 9\\times 10^9 \\cdot "
            f"\\frac{{{fmt_tex(abs(q1_uc * q2_uc), 0)}\\times 10^{{-12}}}}{{{fmt_tex(r_m, 2)}^2}} = {fmt_tex(f_init, 2)}\\text{{ N}}$.",
        ),
        make_statement(
            f"Nếu cho hai quả cầu tiếp xúc với nhau rồi tách ra, điện tích mới của mỗi quả cầu là "
            f"$q' = +{fmt_tex(q_after_uc, 1)}\\text{{ }}\\mu\\text{{C}}$.",
            True,
            f"Do hai quả cầu kim loại giống hệt nhau nên sau khi tiếp xúc, điện tích chia đều: "
            f"$q' = \\frac{{q_1 + q_2}}{{2}} = \\frac{{{fmt_tex(q1_uc, 0)} + ({fmt_tex(q2_uc, 0)})}}{{2}} = +{fmt_tex(q_after_uc, 1)}\\text{{ }}\\mu\\text{{C}}$.",
        ),
        make_statement(
            f"Sau khi tiếp xúc rồi đưa về khoảng cách cũ $r = {fmt_tex(r_cm, 0)}\\text{{ cm}}$, hai quả cầu đẩy nhau với lực "
            f"$F_2 = {fmt_tex(f_after if f_f2 else f_after * 0.5, 2)}\\text{{ N}}$.",
            f_f2,
            f"Hai quả cầu cùng mang điện tích dương $q' = +{fmt_tex(q_after_uc, 1)}\\text{{ }}\\mu\\text{{C}}$ nên đẩy nhau với lực "
            f"$F_2 = k\\frac{{q'^2}}{{r^2}} = {fmt_tex(f_after, 2)}\\text{{ N}}$.",
        ),
        make_statement(
            "Các đường sức điện luôn xuất phát từ điện tích dương (hoặc vô cùng) và kết thúc ở điện tích âm (hoặc vô cùng), không bao giờ cắt nhau.",
            True,
            "Đây là tính chất cơ bản của đường sức điện trường tĩnh.",
        ),
        make_statement(
            "Nơi nào đường sức điện vẽ mau (dày) hơn thì cường độ điện trường tại đó có độ lớn lớn hơn.",
            True,
            "Quy ước vẽ đường sức điện: mật độ đường sức tỉ lệ với độ lớn cường độ điện trường.",
        ),
        make_statement(
            "Nếu nhúng cả hệ hai quả cầu vào dầu cách điện có hằng số điện môi $\\varepsilon = 2$ (giữ nguyên khoảng cách) thì lực tương tác giữa chúng tăng lên gấp đôi.",
            False,
            "Trong điện môi đồng chất có hằng số $\\varepsilon$, lực Coulomb giảm $\\varepsilon$ lần: $F = k\\frac{|q_1 q_2|}{\\varepsilon r^2}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Phổ đường sức điện, định luật Coulomb và tiếp xúc hai quả cầu",
        content, pool,
        image=img_url,
        image_caption="Phổ đường sức điện của hai điện tích điểm $q_1, q_2$." if img_url else None,
    )


def p1_superposition_zero_field(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Two positive charges q1 and q2 = 4*q1 separated by a_cm (multiple of 3) -> zero field at r1 = a/3, r2 = 2a/3
    q1_nc = rng.choice([2.0, 4.0, 5.0])
    q2_nc = 4.0 * q1_nc
    a_cm = rng.choice([12.0, 15.0, 18.0, 24.0])
    r1_cm = a_cm / 3.0
    r2_cm = 2.0 * a_cm / 3.0
    mid_m = (a_cm / 2.0) / 100.0
    e1_mid = K_COULOMB * (q1_nc * 1e-9) / (mid_m * mid_m)
    e2_mid = K_COULOMB * (q2_nc * 1e-9) / (mid_m * mid_m)
    e_net_mid = abs(e2_mid - e1_mid)

    content = (
        f"Hai điện tích điểm dương $q_1 = +{fmt_tex(q1_nc, 0)}\\text{{ nC}}$ và $q_2 = +{fmt_tex(q2_nc, 0)}\\text{{ nC}}$ "
        f"được đặt cố định tại hai điểm $A$ và $B$ trong không khí cách nhau $AB = {fmt_tex(a_cm, 0)}\\text{{ cm}}$. "
        f"Lấy $k = 9\\times 10^9\\text{{ N}}\\cdot\\text{{m}}^2/\\text{{C}}^2$."
    )

    f_r1 = rng.choice([True, False])
    f_emid = rng.choice([True, False])
    pool = [
        make_statement(
            "Điểm $M$ có cường độ điện trường tổng hợp bằng không ($\\vec{E}_M = \\vec{0}$) phải nằm trên đoạn thẳng nối $A$ và $B$.",
            True,
            "Vì $q_1$ và $q_2$ cùng dấu nên chỉ tại các điểm nằm bên trong đoạn thẳng $AB$, hai vectơ $\\vec{E}_1$ và $\\vec{E}_2$ mới ngược chiều nhau để có thể triệt tiêu.",
        ),
        make_statement(
            f"Vị trí điểm $M$ có $\\vec{{E}}_M = \\vec{{0}}$ cách điện tích $q_1$ một đoạn $AM = {fmt_tex(r1_cm if f_r1 else r2_cm, 1)}\\text{{ cm}}$.",
            f_r1,
            f"Điều kiện $E_1 = E_2 \\Rightarrow \\frac{{q_1}}{{r_1^2}} = \\frac{{q_2}}{{r_2^2}} \\Rightarrow \\frac{{r_2}}{{r_1}} = \\sqrt{{\\frac{{q_2}}{{q_1}}}} = 2$. "
            f"Kết hợp $r_1 + r_2 = {fmt_tex(a_cm, 0)}\\text{{ cm}}$, suy ra $AM = r_1 = {fmt_tex(r1_cm, 1)}\\text{{ cm}}$ (gần điện tích có độ lớn nhỏ hơn).",
        ),
        make_statement(
            "Nếu đặt thêm một điện tích điểm $q_3$ bất kì tại điểm $M$ thì lực điện tổng hợp do $q_1, q_2$ tác dụng lên $q_3$ bằng $\\vec{0}$ (nằm cân bằng).",
            True,
            "Lực điện tác dụng lên $q_3$ là $\\vec{F}_3 = q_3 \\vec{E}_M$. Tại $M$ có $\\vec{E}_M = \\vec{0}$ nên $\\vec{F}_3 = \\vec{0}$ với mọi $q_3$.",
        ),
        make_statement(
            f"Tại trung điểm $O$ của đoạn $AB$, cường độ điện trường tổng hợp hướng về phía $A$ và có độ lớn "
            f"$E_O = {fmt_int_tex(int(round(e_net_mid if f_emid else e1_mid + e2_mid)))}\\text{{ V/m}}$.",
            f_emid,
            f"Tại $O$ ($r = {fmt_tex(a_cm / 2.0, 1)}\\text{{ cm}}$), $\\vec{{E}}_1$ hướng sang $B$ còn $\\vec{{E}}_2$ hướng sang $A$ với $E_2 > E_1$. "
            f"Do đó $\\vec{{E}}_O$ hướng về $A$ và $E_O = E_2 - E_1 = {fmt_int_tex(int(round(e_net_mid)))}\\text{{ V/m}}$.",
        ),
        make_statement(
            "Nếu đổi dấu $q_2$ thành âm ($q_2 = -4q_1$) thì điểm có điện trường triệt tiêu vẫn nằm bên trong đoạn $AB$.",
            False,
            "Khi hai điện tích trái dấu, hai vectơ $\\vec{E}_1$ và $\\vec{E}_2$ cùng chiều bên trong đoạn $AB$, nên điểm triệt tiêu phải nằm ngoài đoạn $AB$ và gần điện tích có độ lớn nhỏ hơn ($q_1$).",
        ),
        make_statement(
            "Nguyên lí chồng chất điện trường phát biểu rằng vectơ cường độ điện trường tổng hợp bằng tổng vectơ các cường độ điện trường thành phần.",
            True,
            "Theo nguyên lí chồng chất: $\\vec{E} = \\vec{E}_1 + \\vec{E}_2 + \\dots + \\vec{E}_n$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Tổng hợp cường độ điện trường và điểm triệt tiêu điện trường",
        content, pool,
    )


def p1_uniform_field_triangle(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    e_val = rng.choice([2000, 2500, 3000, 4000])
    ab_cm = rng.choice([6.0, 8.0])
    bc_cm = rng.choice([8.0, 10.0, 12.0])
    ac_cm = math.hypot(ab_cm, bc_cm)
    q_uc = rng.choice([2.0, 4.0, 5.0])
    u_bc = e_val * (bc_cm / 100.0)
    a_bc_mj = (q_uc * 1e-6) * u_bc * 1000.0  # mJ

    fname = f"ef-tri-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_electric_field(
            variant="uniform_triangle",
            e_val=float(e_val),
            ab_cm=ab_cm,
            bc_cm=bc_cm,
            out_path=str(asset_dir / fname),
            title="Tam giác vuông ABC đặt trong điện trường đều E",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một tam giác vuông $ABC$ (vuông tại $B$) được đặt trong điện trường đều có cường độ "
        f"$E = {fmt_int_tex(e_val)}\\text{{ V/m}}$ sao cho cạnh $BC = {fmt_tex(bc_cm, 0)}\\text{{ cm}}$ cùng chiều với "
        f"vectơ $\\vec{{E}}$ và cạnh $AB = {fmt_tex(ab_cm, 0)}\\text{{ cm}}$ vuông góc với $\\vec{{E}}$ như hình vẽ. "
        f"Xét một điện tích thử $q = +{fmt_tex(q_uc, 0)}\\text{{ }}\\mu\\text{{C}}$ dịch chuyển giữa các đỉnh của tam giác."
    )

    f_ubc = rng.choice([True, False])
    f_aac = rng.choice([True, False])
    pool = [
        make_statement(
            "Công của lực điện khi dịch chuyển điện tích $q$ từ $A$ đến $B$ bằng $0$, suy ra điện thế tại $A$ bằng điện thế tại $B$ ($V_A = V_B$).",
            True,
            "Vì $AB \\perp \\vec{E}$ nên hình chiếu $d_{AB} = 0 \\Rightarrow A_{AB} = q E d_{AB} = 0$ và $U_{AB} = V_A - V_B = 0$.",
        ),
        make_statement(
            f"Hiệu điện thế giữa hai điểm $B$ và $C$ là $U_{{BC}} = {fmt_tex(u_bc if f_ubc else u_bc * 2.0, 0)}\\text{{ V}}$.",
            f_ubc,
            f"Vì $\\overrightarrow{{BC}}$ cùng chiều $\\vec{{E}}$ nên $d_{{BC}} = +{fmt_tex(bc_cm / 100.0, 2)}\\text{{ m}}$, "
            f"suy ra $U_{{BC}} = E \\cdot d_{{BC}} = {e_val} \\cdot {fmt_tex(bc_cm / 100.0, 2)} = {fmt_tex(u_bc, 0)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Công của lực điện khi dịch chuyển điện tích $q$ đi thẳng từ $A$ đến $C$ là "
            f"$A_{{AC}} = {fmt_tex(a_bc_mj if f_aac else a_bc_mj * 1.5, 2)}\\text{{ mJ}}$.",
            f_aac,
            f"Công của lực điện không phụ thuộc hình dạng đường đi mà chỉ phụ thuộc điểm đầu và điểm cuối: "
            f"$A_{{AC}} = A_{{AB}} + A_{{BC}} = 0 + q U_{{BC}} = {fmt_tex(q_uc, 0)}\\times 10^{{-6}} \\cdot {fmt_tex(u_bc, 0)} = {fmt_tex(a_bc_mj, 2)}\\text{{ mJ}}$.",
        ),
        make_statement(
            f"Nếu chọn mốc thế năng điện tại $C$ thì thế năng điện của điện tích $q$ tại $A$ bằng ${fmt_tex(a_bc_mj, 2)}\\text{{ mJ}}$.",
            True,
            f"Thế năng điện tại $A$ so với mốc $C$ bằng công lực điện đưa $q$ từ $A$ đến $C$: $W_A = A_{{AC}} = {fmt_tex(a_bc_mj, 2)}\\text{{ mJ}}$.",
        ),
        make_statement(
            "Công của lực điện khi đưa điện tích $q$ đi theo đường gấp khúc kín $A \\to B \\to C \\to A$ luôn bằng $0$.",
            True,
            "Trường tĩnh điện là trường thế nên công của lực điện dọc theo mọi đường cong kín đều bằng $0$.",
        ),
        make_statement(
            f"Hiệu điện thế $U_{{CA}}$ có giá trị dương và bằng $+{fmt_tex(u_bc, 0)}\\text{{ V}}$.",
            False,
            f"Vì $V_A = V_B > V_C$ nên $U_{{CA}} = V_C - V_A = -U_{{AC}} = -{fmt_tex(u_bc, 0)}\\text{{ V}} < 0$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Công của lực điện, hiệu điện thế và thế năng điện trong điện trường đều",
        content, pool,
        image=img_url,
        image_caption="Tam giác vuông $ABC$ đặt trong điện trường đều $\\vec{E}$." if img_url else None,
    )


def p1_charged_drop_and_electron(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Charged liquid drop hovering between 2 horizontal plates
    d_cm = rng.choice([2.0, 4.0, 5.0])
    u_v = rng.choice([400, 500, 800, 1000])
    e_field = u_v / (d_cm / 100.0)
    m_mg = rng.choice([0.1, 0.2, 0.4])  # 10^-7 kg
    m_kg = m_mg * 1e-6
    g_val = 10.0
    q_c = m_kg * g_val / e_field
    q_pc = q_c * 1e12  # pC
    # Electron accelerated from rest across U_e
    u_acc = rng.choice([100, 200, 400])
    v_e = math.sqrt(2.0 * E_CHARGE * u_acc / M_ELECTRON) / 1e6  # in 10^6 m/s

    content = (
        f"Hai bản kim loại phẳng song song nằm ngang cách nhau $d = {fmt_tex(d_cm, 0)}\\text{{ cm}}$, bản trên tích điện dương "
        f"và bản dưới tích điện âm với hiệu điện thế $U = {u_v}\\text{{ V}}$. Một giọt dầu nhỏ khối lượng "
        f"$m = {fmt_tex(m_mg, 1)}\\text{{ mg}}$ nằm lơ lửng cân bằng giữa hai bản (lấy $g = 10\\text{{ m/s}}^2$). "
        f"Trong một thí nghiệm khác, một electron ($m_e = 9{{,}}1\\times 10^{{-31}}\\text{{ kg}}$, $|e| = 1{{,}}6\\times 10^{{-19}}\\text{{ C}}$) "
        f"được tăng tốc từ trạng thái nghỉ qua hiệu điện thế $U_0 = {u_acc}\\text{{ V}}$."
    )

    f_e = rng.choice([True, False])
    f_q = rng.choice([True, False])
    pool = [
        make_statement(
            f"Cường độ điện trường đều giữa hai bản kim loại hướng thẳng đứng từ trên xuống dưới và có độ lớn "
            f"$E = {fmt_int_tex(int(round(e_field if f_e else e_field / 10.0)))}\\text{{ V/m}}$.",
            f_e,
            f"Đường sức hướng từ bản dương (trên) sang bản âm (dưới) với $E = \\frac{{U}}{{d}} = \\frac{{{u_v}}}{{{fmt_tex(d_cm / 100.0, 2)}}} = {fmt_int_tex(int(round(e_field)))}\\text{{ V/m}}$.",
        ),
        make_statement(
            "Để giọt dầu nằm lơ lửng cân bằng thì giọt dầu phải mang điện tích âm.",
            True,
            "Trọng lực $\\vec{P}$ hướng xuống nên lực điện $\\vec{F} = q\\vec{E}$ phải hướng lên (ngược chiều $\\vec{E}$), suy ra $q < 0$.",
        ),
        make_statement(
            f"Độ lớn điện tích của giọt dầu bằng $|q| = {fmt_tex(q_pc if f_q else q_pc * 2.0, 1)}\\text{{ pC}}$.",
            f_q,
            f"Điều kiện cân bằng $|q|E = mg \\Rightarrow |q| = \\frac{{mg}}{{E}} = \\frac{{{fmt_tex(m_mg, 1)}\\times 10^{{-6}} \\cdot 10}}{{{fmt_int_tex(int(round(e_field)))}}} "
            f"= {fmt_tex(q_pc, 1)}\\times 10^{{-12}}\\text{{ C}} = {fmt_tex(q_pc, 1)}\\text{{ pC}}$.",
        ),
        make_statement(
            f"Động năng của electron ngay sau khi tăng tốc qua hiệu điện thế $U_0 = {u_acc}\\text{{ V}}$ bằng ${fmt_sci_tex(E_CHARGE * u_acc, 2)}\\text{{ J}}$ (tức ${u_acc}\\text{{ eV}}$).",
            True,
            f"Định lí động năng: $W_\\text{{đ}} = |e| U_0 = 1{{,}}6\\times 10^{{-19}} \\cdot {u_acc} = {fmt_sci_tex(E_CHARGE * u_acc, 2)}\\text{{ J}}$.",
        ),
        make_statement(
            f"Tốc độ của electron sau khi tăng tốc qua $U_0 = {u_acc}\\text{{ V}}$ xấp xỉ ${fmt_tex(v_e, 2)}\\times 10^6\\text{{ m/s}}$.",
            True,
            f"Từ $\\frac{{1}}{{2}}m_e v^2 = |e|U_0 \\Rightarrow v = \\sqrt{{\\frac{{2|e|U_0}}{{m_e}}}} \\approx {fmt_tex(v_e, 2)}\\times 10^6\\text{{ m/s}}$.",
        ),
        make_statement(
            "Nếu đột ngột giảm hiệu điện thế $U$ giữa hai bản tụ thì giọt dầu sẽ chuyển động đi lên bản dương.",
            False,
            "Khi $U$ giảm thì $E$ giảm, lực điện hướng lên nhỏ hơn trọng lực hướng xuống ($F < P$), nên giọt dầu rơi xuống dưới.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Chuyển động của hạt mang điện và cân bằng giọt dầu trong điện trường đều",
        content, pool,
    )


def p1_capacitor_keyboard_dielectric(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    c0_pf = rng.choice([20.0, 40.0, 50.0, 60.0])  # pF
    u0_v = rng.choice([5.0, 10.0, 12.0])
    q0_pc = c0_pf * u0_v
    w0_nj = 0.5 * c0_pf * u0_v * u0_v * 1e-3  # pF*V^2 = pJ -> *1e-3 = nJ
    factor_d = rng.choice([2, 3])  # press key -> d decreases by factor_d -> C increases by factor_d
    c_press_pf = c0_pf * factor_d
    eps = rng.choice([2, 4])

    content = (
        f"Mỗi phím của một bàn phím máy tính cơ chế cảm ứng điện dung được cấu tạo như một tụ điện phẳng không khí "
        f"có điện dung ban đầu $C_0 = {fmt_tex(c0_pf, 0)}\\text{{ pF}}$, luôn được nối với nguồn điện có hiệu điện thế không đổi "
        f"$U_0 = {fmt_tex(u0_v, 0)}\\text{{ V}}$. Khi nhấn phím, khoảng cách $d$ giữa hai bản tụ giảm đi ${factor_d}$ lần. "
        f"Xét thêm trường hợp một tụ điện phẳng khác có cùng điện dung $C_0$ đã được tích điện đến $U_0$, sau đó ngắt khỏi nguồn "
        f"rồi nhúng toàn bộ vào điện môi có hằng số $\\varepsilon = {eps}$."
    )

    f_q0 = rng.choice([True, False])
    f_eps = rng.choice([True, False])
    pool = [
        make_statement(
            f"Khi chưa nhấn phím, điện tích tích trữ trên tụ điện của phím là $Q_0 = {fmt_tex(q0_pc if f_q0 else q0_pc / 2.0, 0)}\\text{{ pC}}$.",
            f_q0,
            f"Điện tích trên tụ: $Q_0 = C_0 U_0 = {fmt_tex(c0_pf, 0)} \\cdot {fmt_tex(u0_v, 0)} = {fmt_tex(q0_pc, 0)}\\text{{ pC}}$.",
        ),
        make_statement(
            f"Khi nhấn phím làm khoảng cách $d$ giảm ${factor_d}$ lần, điện dung của tụ tăng lên thành $C = {fmt_tex(c_press_pf, 0)}\\text{{ pF}}$.",
            True,
            f"Điện dung tụ phẳng $C = \\frac{{\\varepsilon S}}{{4\\pi k d}}$ tỉ lệ nghịch với $d$, nên khi $d$ giảm ${factor_d}$ lần thì $C$ tăng ${factor_d}$ lần thành ${fmt_tex(c_press_pf, 0)}\\text{{ pF}}$.",
        ),
        make_statement(
            f"Do phím vẫn nối với nguồn $U_0$ không đổi, khi nhấn phím điện tích $Q$ và năng lượng điện trường $W$ của tụ đều tăng ${factor_d}$ lần.",
            True,
            f"Với $U = U_0$ không đổi, $Q = CU$ và $W = \\frac{{1}}{{2}}CU^2$ đều tỉ lệ thuận với $C$, nên cùng tăng ${factor_d}$ lần.",
        ),
        make_statement(
            f"Ở tụ điện thứ hai (đã ngắt nguồn rồi nhúng vào điện môi $\\varepsilon = {eps}$), điện tích $Q$ giữ không đổi còn "
            f"hiệu điện thế giữa hai bản tụ {'giảm' if f_eps else 'tăng'} ${eps}$ lần.",
            f_eps,
            f"Khi ngắt nguồn, điện tích $Q$ được bảo toàn. Nhúng điện môi làm $C' = \\varepsilon C_0$ tăng ${eps}$ lần nên $U' = Q/C' = U_0/\\varepsilon$ giảm ${eps}$ lần.",
        ),
        make_statement(
            f"Năng lượng điện trường dự trữ trong tụ điện thứ hai sau khi ngắt nguồn và nhúng điện môi $\\varepsilon = {eps}$ giảm đi ${eps}$ lần.",
            True,
            f"Với $Q$ không đổi, $W = \\frac{{Q^2}}{{2C}}$ tỉ lệ nghịch với $C$; khi $C$ tăng ${eps}$ lần thì $W$ giảm ${eps}$ lần.",
        ),
        make_statement(
            f"Năng lượng ban đầu của tụ điện bàn phím (khi chưa nhấn) là $W_0 = {fmt_tex(w0_nj, 2)}\\text{{ nJ}}$.",
            True,
            f"Năng lượng điện trường: $W_0 = \\frac{{1}}{{2}}C_0 U_0^2 = \\frac{{1}}{{2}} \\cdot {fmt_tex(c0_pf, 0)}\\times 10^{{-12}} \\cdot {fmt_tex(u0_v, 0)}^2 = {fmt_tex(w0_nj, 2)}\\text{{ nJ}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Tụ điện phẳng: cảm ứng bàn phím và bài toán ngắt nguồn – nhúng điện môi",
        content, pool,
    )


def p1_capacitor_network(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # C3 nt (C1 // C2) with clean integer C_b
    cases = [
        # (C1, C2, C3, U_V) -> C12 = C1+C2, Cb = C3*C12/(C3+C12)
        (2.0, 4.0, 3.0, 12.0),  # C12=6, Cb=2 uF, Q=24 uC, U3=8V, U12=4V
        (3.0, 3.0, 6.0, 20.0),  # C12=6, Cb=3 uF, Q=60 uC, U3=10V, U12=10V
        (4.0, 8.0, 6.0, 18.0),  # C12=12, Cb=4 uF, Q=72 uC, U3=12V, U12=6V
        (2.0, 6.0, 8.0, 24.0),  # C12=8, Cb=4 uF, Q=96 uC, U3=12V, U12=12V
    ]
    c1, c2, c3, u_v = rng.choice(cases)
    c12 = c1 + c2
    cb = (c3 * c12) / (c3 + c12)
    q_uc = cb * u_v
    u3 = q_uc / c3
    u12 = u_v - u3
    q1_uc = c1 * u12
    w_mj = 0.5 * cb * u_v * u_v * 1e-3  # uF*V^2 = uJ -> *1e-3 = mJ
    n_e = (q_uc * 1e-6) / E_CHARGE

    fname = f"ef-capnet-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="capacitors",
            params={
                "source": f"U = {fmt_vn(u_v, 0)} V",
                "C1": f"C₁ = {fmt_vn(c1, 0)} μF",
                "C2": f"C₂ = {fmt_vn(c2, 0)} μF",
                "C3": f"C₃ = {fmt_vn(c3, 0)} μF",
            },
            out_path=str(asset_dir / fname),
            title="Sơ đồ mạch ghép bộ tụ điện hỗn hợp",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Cho bộ tụ điện mắc theo sơ đồ $C_3\\text{{ nt }}(C_1 // C_2)$ như hình vẽ, với "
        f"$C_1 = {fmt_tex(c1, 0)}\\text{{ }}\\mu\\text{{F}}$, $C_2 = {fmt_tex(c2, 0)}\\text{{ }}\\mu\\text{{F}}$, "
        f"$C_3 = {fmt_tex(c3, 0)}\\text{{ }}\\mu\\text{{F}}$, được nối vào nguồn điện không đổi $U = {fmt_tex(u_v, 0)}\\text{{ V}}$."
    )

    f_cb = rng.choice([True, False])
    f_u3 = rng.choice([True, False])
    pool = [
        make_statement(
            f"Điện dung tương đương của nhánh song song $(C_1 // C_2)$ bằng $C_{{12}} = {fmt_tex(c12, 0)}\\text{{ }}\\mu\\text{{F}}$.",
            True,
            f"Hai tụ ghép song song có điện dung tương đương $C_{{12}} = C_1 + C_2 = {fmt_tex(c1, 0)} + {fmt_tex(c2, 0)} = {fmt_tex(c12, 0)}\\text{{ }}\\mu\\text{{F}}$.",
        ),
        make_statement(
            f"Điện dung tương đương của cả bộ tụ bằng $C_b = {fmt_tex(cb if f_cb else cb + c3, 1)}\\text{{ }}\\mu\\text{{F}}$.",
            f_cb,
            f"Vì $C_3$ nối tiếp $C_{{12}}$ nên $C_b = \\frac{{C_3 C_{{12}}}}{{C_3 + C_{{12}}}} = \\frac{{{fmt_tex(c3, 0)} \\cdot {fmt_tex(c12, 0)}}}{{{fmt_tex(c3 + c12, 0)}}} = {fmt_tex(cb, 1)}\\text{{ }}\\mu\\text{{F}}$.",
        ),
        make_statement(
            f"Điện tích của bộ tụ (cũng là điện tích của tụ $C_3$) là $Q = {fmt_tex(q_uc, 0)}\\text{{ }}\\mu\\text{{C}}$.",
            True,
            f"Điện tích bộ tụ: $Q = C_b U = {fmt_tex(cb, 1)} \\cdot {fmt_tex(u_v, 0)} = {fmt_tex(q_uc, 0)}\\text{{ }}\\mu\\text{{C}}$. Do $C_3$ mắc nối tiếp với nhánh còn lại nên $Q_3 = Q$.",
        ),
        make_statement(
            f"Hiệu điện thế hai đầu tụ $C_3$ là $U_3 = {fmt_tex(u3 if f_u3 else u12 + 2.0, 1)}\\text{{ V}}$ và hai đầu tụ $C_1$ là $U_1 = {fmt_tex(u12, 1)}\\text{{ V}}$.",
            f_u3,
            f"Ta có $U_3 = \\frac{{Q_3}}{{C_3}} = \\frac{{{fmt_tex(q_uc, 0)}}}{{{fmt_tex(c3, 0)}}} = {fmt_tex(u3, 1)}\\text{{ V}}$, suy ra $U_1 = U_2 = U - U_3 = {fmt_tex(u12, 1)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Năng lượng điện trường tích trữ trong cả bộ tụ bằng $W = {fmt_tex(w_mj, 3)}\\text{{ mJ}}$.",
            True,
            f"Năng lượng bộ tụ: $W = \\frac{{1}}{{2}} C_b U^2 = \\frac{{1}}{{2}} \\cdot {fmt_tex(cb, 1)}\\times 10^{{-6}} \\cdot {fmt_tex(u_v, 0)}^2 = {fmt_tex(w_mj, 3)}\\text{{ mJ}}$.",
        ),
        make_statement(
            f"Số electron di chuyển đến bản âm của tụ $C_3$ trong quá trình tích điện là $N_e = {fmt_sci_tex(n_e, 2)}$ hạt.",
            True,
            f"Số electron: $N_e = \\frac{{Q_3}}{{|e|}} = \\frac{{{fmt_tex(q_uc, 0)}\\times 10^{{-6}}}}{{1{{,}}6\\times 10^{{-19}}}} = {fmt_sci_tex(n_e, 2)}$ hạt.",
        ),
        make_statement(
            f"Điện tích trên tụ $C_1$ lớn hơn tổng điện tích của bộ tụ $Q$.",
            False,
            f"Vì $Q_1 + Q_2 = Q$ nên $Q_1 = C_1 U_1 = {fmt_tex(q1_uc, 0)}\\text{{ }}\\mu\\text{{C}} < Q = {fmt_tex(q_uc, 0)}\\text{{ }}\\mu\\text{{C}}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Ghép bộ tụ điện hỗn hợp, điện tích và năng lượng tụ điện",
        content, pool,
        image=img_url,
        image_caption="Sơ đồ mạch bộ tụ điện $C_3\\text{ nt }(C_1 // C_2)$." if img_url else None,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def p3_ef_quantities_units(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Cường độ điện trường $E$", "$\\text{V/m}$ (hoặc $\\text{N/C}$)", "Theo định nghĩa $E = F/|q| = U/d$, đơn vị là $\\text{V/m}$ hoặc $\\text{N/C}$."),
        ("Hiệu điện thế $U$ và điện thế $V$", "Vôn ($\\text{V}$)", "Định nghĩa $U_{MN} = A_{MN}/q$ có đơn vị $\\text{J/C} = \\text{V}$."),
        ("Điện dung $C$ của tụ điện", "Fara ($\\text{F}$)", "Định nghĩa $C = Q/U$ có đơn vị $\\text{C/V} = \\text{F}$."),
        ("Thế năng điện trường $W_M$ và năng lượng tụ điện $W$", "Jun ($\\text{J}$)", "Mọi dạng năng lượng trong hệ SI đều đo bằng Jun ($\\text{J}$)."),
    ]
    distractors = [
        ("Tesla ($\\text{T}$)", "là đơn vị của cảm ứng từ $B$, không phải điện trường"),
        ("Culông trên giây ($\\text{C/s}$)", "là đơn vị của cường độ dòng điện (Ampe)"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi đại lượng điện trường – tụ điện ở cột trái với đơn vị đo chuẩn trong hệ SI ở cột phải.",
        pairs, distractors,
    )


def p3_ef_triangle_match(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    e_val = rng.choice([2000, 3000])
    ab_cm = 6.0
    bc_cm = 8.0
    u_bc = e_val * (bc_cm / 100.0)
    q_uc = 2.0
    a_ac_mj = q_uc * 1e-6 * u_bc * 1000.0

    fname = f"ef-p3-tri-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_electric_field(
            variant="uniform_triangle", e_val=float(e_val), ab_cm=ab_cm, bc_cm=bc_cm,
            out_path=str(asset_dir / fname),
            title="Tam giác vuông ABC trong điện trường đều E",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    pairs = [
        ("Hiệu điện thế $U_{AB}$ giữa hai đỉnh $A$ và $B$", "$0\\text{ V}$", "Cạnh $AB \\perp \\vec{E}$ nên $d_{AB} = 0 \\Rightarrow U_{AB} = 0$."),
        ("Hiệu điện thế $U_{BC}$ giữa hai đỉnh $B$ và $C$", f"$+{fmt_tex(u_bc, 0)}\\text{{ V}}$", f"$U_{{BC}} = E \\cdot BC = {e_val} \\cdot 0{{,}}08 = +{fmt_tex(u_bc, 0)}\\text{{ V}}$."),
        ("Hiệu điện thế $U_{CA}$ giữa hai đỉnh $C$ và $A$", f"$-{fmt_tex(u_bc, 0)}\\text{{ V}}$", f"Vì $V_A = V_B > V_C$ nên $U_{{CA}} = -U_{{BC}} = -{fmt_tex(u_bc, 0)}\\text{{ V}}$."),
        (f"Công lực điện đưa $q = +2\\text{{ }}\\mu\\text{{C}}$ đi thẳng từ $A$ đến $C$", f"$+{fmt_tex(a_ac_mj, 2)}\\text{{ mJ}}$", f"$A_{{AC}} = q U_{{AC}} = 2\\times 10^{{-6}} \\cdot {fmt_tex(u_bc, 0)} = +{fmt_tex(a_ac_mj, 2)}\\text{{ mJ}}$."),
    ]
    distractors = [
        (f"$+{fmt_tex(e_val * 0.10, 0)}\\text{{ V}}$", "nhầm dùng độ dài cạnh huyền $AC = 10\\text{ cm}$ thay vì hình chiếu $BC = 8\\text{ cm}$"),
        (f"$-{fmt_tex(a_ac_mj, 2)}\\text{{ mJ}}$", "nhầm dấu công của lực điện khi $q > 0$ đi cùng chiều đường sức"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Quan sát tam giác vuông $ABC$ đặt trong điện trường đều $\\vec{E}$ dưới đây và ghép mỗi đại lượng ở cột trái với giá trị đúng ở cột phải.",
        pairs, distractors,
        image=img_url,
        image_caption=f"Tam giác vuông $ABC$ ($AB = 6\\text{{ cm}}, BC = 8\\text{{ cm}}$) trong điện trường đều $E = {fmt_int_tex(e_val)}\\text{{ V/m}}$." if img_url else None,
    )


def p3_ef_capacitor_operations(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Giảm khoảng cách $d$ hai bản tụ đi $2$ lần khi vẫn nối nguồn $U = \\text{const}$", "Điện dung $C$, điện tích $Q$ và năng lượng $W$ đều tăng $2$ lần", "$C \\propto 1/d$, với $U$ không đổi thì $Q = CU$ và $W = \\frac{1}{2}CU^2$ cùng tăng $2$ lần."),
        ("Ngắt tụ khỏi nguồn rồi nhúng vào điện môi có $\\varepsilon = 3$", "Điện tích $Q$ không đổi; điện dung $C$ tăng $3$ lần; $U$ và $W$ giảm $3$ lần", "Ngắt nguồn nên $Q = \\text{const}$; $C$ tăng $3$ lần làm $U = Q/C$ và $W = Q^2/(2C)$ giảm $3$ lần."),
        ("Ghép song song hai tụ điện giống nhau $C_1 = C_2 = C_0$", "Điện dung tương đương $C_b = 2C_0$, hai tụ có cùng hiệu điện thế $U$", "Ghép song song: $C_b = C_1 + C_2 = 2C_0$ và $U_1 = U_2 = U$."),
        ("Ghép nối tiếp hai tụ điện giống nhau $C_1 = C_2 = C_0$", "Điện dung tương đương $C_b = 0{,}5C_0$, hai tụ có cùng điện tích $Q$", "Ghép nối tiếp: $\\frac{1}{C_b} = \\frac{1}{C_1} + \\frac{1}{C_2} \\Rightarrow C_b = 0{,}5C_0$ và $Q_1 = Q_2 = Q$."),
    ]
    distractors = [
        ("Điện dung $C$ tăng tỉ lệ thuận với hiệu điện thế $U$ đặt vào tụ", "sai vì điện dung $C$ chỉ phụ thuộc cấu tạo tụ và điện môi, không phụ thuộc $U$"),
        ("Điện tích $Q$ tăng gấp đôi khi đã ngắt tụ khỏi nguồn điện", "sai định luật bảo toàn điện tích khi tụ đã bị cô lập"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi thao tác hoặc cách ghép tụ điện ở cột trái với kết quả biến đổi vật lí đúng ở cột phải.",
        pairs, distractors,
    )


def p3_ef_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Độ lớn lực tương tác Coulomb trong điện môi $\\varepsilon$", "$F = k\\frac{|q_1 q_2|}{\\varepsilon r^2}$", "Định luật Coulomb trong điện môi đồng chất có hằng số $\\varepsilon$."),
        ("Độ lớn cường độ điện trường của điện tích điểm $Q$ trong chân không", "$E = k\\frac{|Q|}{r^2}$", "Cường độ điện trường tỉ lệ thuận với $|Q|$ và tỉ lệ nghịch với $r^2$."),
        ("Công của lực điện trường đều khi dịch chuyển điện tích $q$", "$A = q E d$", "Với $d$ là hình chiếu độ dịch chuyển lên phương đường sức điện."),
        ("Năng lượng điện trường dự trữ trong tụ điện", "$W = \\frac{1}{2}CU^2 = \\frac{Q^2}{2C}$", "Công thức tính năng lượng của tụ điện đã tích điện."),
    ]
    distractors = [
        ("$E = k\\frac{|Q|}{r}$", "thiếu bình phương khoảng cách $r$ ở mẫu số"),
        ("$W = CU^2$", "thiếu hệ số $\\frac{1}{2}$ trong biểu thức năng lượng tụ điện"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi đại lượng/định luật điện trường ở cột trái với biểu thức đúng ở cột phải.",
        pairs, distractors,
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (EASY -> HARD)
# ===========================================================================
def p4_ef_coulomb_contact(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        (6.0, -2.0, 10.0),  # q'=2 uC -> F = 9e9*4e-12/0.01 = 3.6 N
        (8.0, -2.0, 15.0),  # q'=3 uC -> F = 9e9*9e-12/0.0225 = 3.6 N
        (10.0, -2.0, 20.0), # q'=4 uC -> F = 9e9*16e-12/0.04 = 3.6 N
        (9.0, -1.0, 10.0),  # q'=4 uC -> F = 9e9*16e-12/0.01 = 14.4 N
        (5.0, 3.0, 20.0),   # q'=4 uC -> F = 3.6 N
        (7.0, -1.0, 10.0),  # q'=3 uC -> F = 8.1 N
    ]
    q1_uc, q2_uc, r_cm = rng.choice(cases)
    qp_uc = (q1_uc + q2_uc) / 2.0
    f_val = K_COULOMB * ((qp_uc * 1e-6) ** 2) / ((r_cm / 100.0) ** 2)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Hai quả cầu kim loại nhỏ giống hệt nhau mang điện tích $q_1 = +{fmt_tex(q1_uc, 0)}\\text{{ }}\\mu\\text{{C}}$ và "
            f"$q_2 = {'-' if q2_uc < 0 else '+'}{fmt_tex(abs(q2_uc), 0)}\\text{{ }}\\mu\\text{{C}}$. Cho hai quả cầu tiếp xúc nhau "
            f"rồi đặt cách nhau $r = {fmt_tex(r_cm, 0)}\\text{{ cm}}$ trong chân không. Lấy $k = 9\\times 10^9\\text{{ N}}\\cdot\\text{{m}}^2/\\text{{C}}^2$, "
            f"tính độ lớn lực đẩy tĩnh điện giữa hai quả cầu theo đơn vị $\\text{{N}}$."
        ),
        correct_val=f_val,
        unit="N",
        decimals=2,
        explanation_vi=(
            f"Sau khi tiếp xúc, mỗi quả cầu mang điện tích $q' = \\frac{{q_1 + q_2}}{{2}} = {fmt_tex(qp_uc, 1)}\\text{{ }}\\mu\\text{{C}}$.\n"
            f"Lực tương tác: $F = k\\frac{{q'^2}}{{r^2}} = 9\\times 10^9 \\cdot \\frac{{({fmt_tex(qp_uc, 1)}\\times 10^{{-6}})^2}}{{({fmt_tex(r_cm / 100.0, 2)})^2}} = {fmt_tex(f_val, 2)}\\text{{ N}}$."
        ),
    )


def p4_ef_work_electric(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    e_val = rng.choice([2000, 3000, 4000, 5000])
    d_cm = rng.choice([5.0, 8.0, 10.0, 12.0])
    q_uc = rng.choice([2.0, 3.0, 4.0, 5.0])
    a_mj = (q_uc * 1e-6) * e_val * (d_cm / 100.0) * 1000.0
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một điện tích $q = +{fmt_tex(q_uc, 0)}\\text{{ }}\\mu\\text{{C}}$ dịch chuyển dọc theo một đường sức trong điện trường đều "
            f"có cường độ $E = {fmt_int_tex(e_val)}\\text{{ V/m}}$ một đoạn đường $d = {fmt_tex(d_cm, 0)}\\text{{ cm}}$ cùng chiều điện trường. "
            f"Tính công của lực điện theo đơn vị $\\text{{mJ}}$."
        ),
        correct_val=a_mj,
        unit="mJ",
        decimals=2,
        explanation_vi=(
            f"Công của lực điện: $A = q E d = {fmt_tex(q_uc, 0)}\\times 10^{{-6}} \\cdot {e_val} \\cdot {fmt_tex(d_cm / 100.0, 2)} "
            f"= {fmt_tex(a_mj, 2)}\\text{{ mJ}}$."
        ),
    )


def p4_ef_zero_field(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    ratio_sqrt = rng.choice([2, 3])
    q1_nc = rng.choice([2.0, 4.0])
    q2_nc = (ratio_sqrt ** 2) * q1_nc
    a_cm = (1 + ratio_sqrt) * rng.choice([4, 5, 6, 8])
    r1_cm = a_cm / (1.0 + ratio_sqrt)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Hai điện tích điểm dương $q_1 = +{fmt_tex(q1_nc, 0)}\\text{{ nC}}$ và $q_2 = +{fmt_tex(q2_nc, 0)}\\text{{ nC}}$ "
            f"đặt tại hai điểm $A$ và $B$ cách nhau $AB = {a_cm}\\text{{ cm}}$ trong không khí. "
            f"Tính khoảng cách từ $A$ đến điểm $M$ có cường độ điện trường tổng hợp bằng không theo đơn vị $\\text{{cm}}$."
        ),
        correct_val=r1_cm,
        unit="cm",
        decimals=1,
        explanation_vi=(
            f"Do $q_1, q_2 > 0$, điểm $M$ nằm trên đoạn $AB$ thỏa mãn $\\frac{{r_2}}{{r_1}} = \\sqrt{{\\frac{{q_2}}{{q_1}}}} = {ratio_sqrt}$.\n"
            f"Với $r_1 + r_2 = {a_cm}\\text{{ cm}} \\Rightarrow r_1 = \\frac{{{a_cm}}}{{{1 + ratio_sqrt}}} = {fmt_tex(r1_cm, 1)}\\text{{ cm}}$."
        ),
    )


def p4_ef_drop_equilibrium(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    d_cm = rng.choice([2.0, 4.0, 5.0])
    u_v = rng.choice([400, 500, 800, 1000])
    e_val = u_v / (d_cm / 100.0)
    m_mg = rng.choice([0.2, 0.4, 0.5])
    q_pc = (m_mg * 1e-6 * 10.0 / e_val) * 1e12
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một giọt dầu nhỏ khối lượng $m = {fmt_tex(m_mg, 1)}\\text{{ mg}}$ nằm cân bằng lơ lửng giữa hai bản kim loại phẳng "
            f"nằm ngang cách nhau $d = {fmt_tex(d_cm, 0)}\\text{{ cm}}$, hiệu điện thế giữa hai bản là $U = {u_v}\\text{{ V}}$. "
            f"Lấy $g = 10\\text{{ m/s}}^2$, tính độ lớn điện tích $|q|$ của giọt dầu theo đơn vị $\\text{{pC}}$ ($1\\text{{ pC}} = 10^{{-12}}\\text{{ C}}$)."
        ),
        correct_val=q_pc,
        unit="pC",
        decimals=1,
        explanation_vi=(
            f"Cường độ điện trường $E = \\frac{{U}}{{d}} = {fmt_int_tex(int(round(e_val)))}\\text{{ V/m}}$.\n"
            f"Từ điều kiện cân bằng $|q|E = mg \\Rightarrow |q| = \\frac{{mgd}}{{U}} = {fmt_tex(q_pc, 1)}\\text{{ pC}}$."
        ),
    )


def p4_ef_electron_accel(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    u_v = rng.choice([91, 182, 364, 455])  # chosen to be multiples of 9.1 so v is crisp!
    # 2 * 1.6e-19 * U / 9.1e-31 = (3.2 / 9.1) * U * 1e12 -> if U = 91 * k -> 32 * k * 1e12!
    v_1e6 = math.sqrt(2.0 * E_CHARGE * u_v / M_ELECTRON) / 1e6
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Trong ống phóng tia điện tử, một electron (khối lượng $m_e = 9{{,}}1\\times 10^{{-31}}\\text{{ kg}}$, "
            f"điện tích $e = -1{{,}}6\\times 10^{{-19}}\\text{{ C}}$) được tăng tốc từ trạng thái đứng yên qua hiệu điện thế "
            f"$U = {u_v}\\text{{ V}}$. Tính tốc độ của electron sau khi tăng tốc theo đơn vị $10^6\\text{{ m/s}}$ "
            f"(làm tròn đến $1$ chữ số sau dấu phẩy)."
        ),
        correct_val=v_1e6,
        unit="$\\times 10^6\\text{ m/s}$",
        decimals=1,
        explanation_vi=(
            f"Áp dụng định lí động năng: $\\frac{{1}}{{2}}m_e v^2 = |e| U \\Rightarrow v = \\sqrt{{\\frac{{2|e|U}}{{m_e}}}} "
            f"= \\sqrt{{\\frac{{2 \\cdot 1{{,}}6\\times 10^{{-19}} \\cdot {u_v}}}{{9{{,}}1\\times 10^{{-31}}}}}} \\approx {fmt_tex(v_1e6, 1)}\\times 10^6\\text{{ m/s}}$."
        ),
    )


def p4_ef_capacitor_network_energy(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        (2.0, 4.0, 3.0, 20.0),  # C12=6, Cb=2 uF, W = 0.4 mJ
        (3.0, 3.0, 6.0, 20.0),  # C12=6, Cb=3 uF, W = 0.6 mJ
        (4.0, 8.0, 6.0, 25.0),  # C12=12, Cb=4 uF, W = 1.25 mJ
        (2.0, 6.0, 8.0, 30.0),  # C12=8, Cb=4 uF, W = 1.8 mJ
    ]
    c1, c2, c3, u_v = rng.choice(cases)
    cb = (c3 * (c1 + c2)) / (c3 + c1 + c2)
    w_mj = 0.5 * cb * u_v * u_v * 1e-3

    fname = f"ef-p4-cap-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="capacitors",
            params={
                "source": f"U = {fmt_vn(u_v, 0)} V",
                "C1": f"C₁ = {fmt_vn(c1, 0)} μF",
                "C2": f"C₂ = {fmt_vn(c2, 0)} μF",
                "C3": f"C₃ = {fmt_vn(c3, 0)} μF",
            },
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Cho bộ tụ điện mắc như sơ đồ hình vẽ với $C_1 = {fmt_tex(c1, 0)}\\text{{ }}\\mu\\text{{F}}$, "
            f"$C_2 = {fmt_tex(c2, 0)}\\text{{ }}\\mu\\text{{F}}$, $C_3 = {fmt_tex(c3, 0)}\\text{{ }}\\mu\\text{{F}}$ "
            f"được mắc vào nguồn điện có hiệu điện thế không đổi $U = {fmt_tex(u_v, 0)}\\text{{ V}}$. "
            f"Tính tổng năng lượng điện trường dự trữ trong bộ tụ theo đơn vị $\\text{{mJ}}$."
        ),
        correct_val=w_mj,
        unit="mJ",
        decimals=2,
        image=img_url,
        image_caption="Sơ đồ mạch bộ tụ $C_3\\text{ nt }(C_1 // C_2)$." if img_url else None,
        explanation_vi=(
            f"Điện dung nhánh song song $C_{{12}} = C_1 + C_2 = {fmt_tex(c1 + c2, 0)}\\text{{ }}\\mu\\text{{F}}$.\n"
            f"Điện dung tương đương bộ tụ: $C_b = \\frac{{C_3 C_{{12}}}}{{C_3 + C_{{12}}}} = {fmt_tex(cb, 1)}\\text{{ }}\\mu\\text{{F}}$.\n"
            f"Năng lượng bộ tụ: $W = \\frac{{1}}{{2}} C_b U^2 = \\frac{{1}}{{2}} \\cdot {fmt_tex(cb, 1)}\\times 10^{{-6}} \\cdot {fmt_tex(u_v, 0)}^2 = {fmt_tex(w_mj, 2)}\\text{{ mJ}}$."
        ),
    )


PART1_TEMPLATES = [
    ("ef_p1_field_coulomb", p1_field_lines_coulomb_contact),
    ("ef_p1_superposition", p1_superposition_zero_field),
    ("ef_p1_uniform_triangle", p1_uniform_field_triangle),
    ("ef_p1_drop_electron", p1_charged_drop_and_electron),
    ("ef_p1_cap_keyboard", p1_capacitor_keyboard_dielectric),
    ("ef_p1_cap_network", p1_capacitor_network),
]

PART3_TEMPLATES = [
    ("ef_p3_units", p3_ef_quantities_units),
    ("ef_p3_triangle", p3_ef_triangle_match),
    ("ef_p3_cap_ops", p3_ef_capacitor_operations),
    ("ef_p3_formulas", p3_ef_formulas),
]

PART4_TEMPLATES = [
    ("ef_p4_coulomb_contact", p4_ef_coulomb_contact),
    ("ef_p4_work_electric", p4_ef_work_electric),
    ("ef_p4_zero_field", p4_ef_zero_field),
    ("ef_p4_drop_eq", p4_ef_drop_equilibrium),
    ("ef_p4_electron_accel", p4_ef_electron_accel),
    ("ef_p4_cap_energy", p4_ef_capacitor_network_energy),
]
