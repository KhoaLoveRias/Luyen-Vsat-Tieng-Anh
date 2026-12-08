"""Part 1 (Questions 1-9, True/False, 4 statements each) generator for V-SAT Chemistry GDPT 2018.

Uses a 14-topic pool (7 Inorganic, 5 Organic, 2 General Chem 10-11) with matrix balancing
and deterministic random shuffling so no topic is locked to a fixed question number.
"""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Callable, Dict, List, Tuple

from .svg_plotter import (
    plot_al2o3_electrolysis,
    plot_galvanic_cell,
    plot_ms_spectrum,
    plot_saponification_lab,
    plot_solvay_process,
)
from .utils import (
    ATOMIC_MASS,
    E0_TABLE,
    FARADAY,
    V_M,
    build_part1_item,
    ce,
    fmt_signed_tex,
    fmt_tex,
    fmt_vn,
    make_table,
    molar_mass,
)


# ---------------------------------------------------------------------------
# Topic 1 (Inorganic): Đại cương kim loại (tính chất vật lí, hợp kim, ăn mòn)
# ---------------------------------------------------------------------------
def _topic_metal_general(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 2)) % 3
    if sub == 0:
        # Ăn mòn điện hóa & bảo vệ bằng kim loại hi sinh với cặp bảo vệ đa dạng
        protect_cases = [
            ("Zn", "Fe", "Zn2+/Zn", "Fe2+/Fe", "vỏ tàu biển bằng thép", "nước biển giàu ion $\\ce{Na+}$ và $\\ce{Cl-}$"),
            ("Mg", "Fe", "Mg2+/Mg", "Fe2+/Fe", "đường ống dẫn dầu ngầm bằng thép", "đất ẩm chứa các chất điện li"),
            ("Zn", "Fe", "Zn2+/Zn", "Fe2+/Fe", "trụ cầu cảng bằng thép", "nước mặn ven biển"),
            ("Mg", "Fe", "Mg2+/Mg", "Fe2+/Fe", "bồn chứa nước nóng bằng thép", "nước sinh hoạt có hòa tan muối khoáng"),
        ]
        sac, base, sk, bk, structure, env = rng.choice(protect_cases)
        bad_metal, bad_k = rng.choice([("Cu", "Cu2+/Cu"), ("Ni", "Ni2+/Ni"), ("Sn", "Sn2+/Sn")])
        e_sac, e_base, e_bad = E0_TABLE[sk], E0_TABLE[bk], E0_TABLE[bad_k]
        m_sac_kg = rng.choice([12, 15, 18, 20, 24, 25, 30, 36, 40])
        flip_dir = rng.choice([True, False])
        s3_text = (
            f"Trong hệ bảo vệ {ce(sac + ' - ' + base)}, dòng electron dịch chuyển từ {ce(sac)} sang {structure} qua lớp tiếp xúc kim loại."
            if flip_dir
            else f"Trong hệ bảo vệ {ce(sac + ' - ' + base)}, dòng electron dịch chuyển từ {structure} sang khối {ce(sac)} qua lớp tiếp xúc kim loại."
        )
        s3_exp = (
            f"Electron luôn đi từ cực âm (kim loại khử mạnh hơn là {ce(sac)}) sang cực dương ({structure} chứa {ce(base)})."
        )
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Ăn mòn điện hóa học hợp kim thép và bảo vệ {structure} bằng {sac}",
            content=(
                f"Để chống ăn mòn cho {structure} (hợp kim của {ce('Fe')} và {ce('C')}) trong môi trường {env}, "
                f"kĩ sư gắn các khối kim loại {ce(sac)} nặng ${m_sac_kg}\\text{{ kg}}$ lên bề mặt kết cấu thép. "
                f"Cho thế điện cực chuẩn: $E^\\circ_{{\\text{{{sk}}}}} = {fmt_signed_tex(e_sac, 3)}\\text{{ V}}$, "
                f"$E^\\circ_{{\\text{{{bk}}}}} = {fmt_signed_tex(e_base, 3)}\\text{{ V}}$ và "
                f"$E^\\circ_{{\\text{{{bad_k}}}}} = {fmt_signed_tex(e_bad, 3)}\\text{{ V}}$."
            ),
            statements=[
                (
                    f"Khi chưa gắn khối {ce(sac)}, {structure} tiếp xúc với {env} bị ăn mòn điện hóa học trong đó sắt đóng vai trò cực dương (cathode) nên được bảo vệ.",
                    False,
                    f"Trong pin điện hóa {ce('Fe - C')}, {ce('Fe')} bị oxi hóa ({ce('Fe -> Fe^{2+} + 2e')}) nên đóng vai trò anode (cực âm) và bị ăn mòn.",
                ),
                (
                    f"Việc gắn khối {ce(sac)} là phương pháp bảo vệ điện hóa bằng kim loại hi sinh vì $E^\\circ_{{\\text{{{sk}}}}} < E^\\circ_{{\\text{{{bk}}}}}$.",
                    True,
                    f"Do {ce(sac)} có tính khử mạnh hơn {ce('Fe')}, {ce(sac)} trở thành anode bị ăn mòn thay cho thép.",
                ),
                (s3_text, flip_dir, s3_exp),
                (
                    f"Nếu thay khối {ce(sac)} bằng tấm {ce(bad_metal)} thì {structure} sẽ được bảo vệ điện hóa tốt hơn nữa.",
                    False,
                    f"Vì $E^\\circ_{{\\text{{{bad_k}}}}} > E^\\circ_{{\\text{{{bk}}}}}$, gắn {ce(bad_metal)} khiến {ce('Fe')} trở thành anode và bị ăn mòn nhanh hơn.",
                ),
            ],
        )
    elif sub == 1:
        # Tính chất vật lí & ứng dụng kim loại (Ag, Cu, Au, Al, W, Cr, Hg, Fe)
        metal_sets = [
            ("Ag", "Cu", "Au", "Al", "dây dẫn điện và trang sức"),
            ("W", "Cr", "Hg", "Al", "kĩ thuật điện, cơ khí và hàng không"),
            ("Cu", "Al", "Fe", "Cr", "chế tạo thiết bị công nghiệp và hợp kim"),
        ]
        m1, m2, m3, m4, app = rng.choice(metal_sets)
        temp_c = rng.choice([25, 30, 50, 80, 100])
        if m1 == "Ag":
            stmts = [
                (
                    f"Ở ${temp_c}^\\circ\\text{{C}}$, thứ tự giảm dần độ dẫn điện của bốn kim loại trên là {ce('Ag')} > {ce('Cu')} > {ce('Au')} > {ce('Al')}.",
                    True,
                    f"Thứ tự độ dẫn điện giảm dần chuẩn của kim loại là {ce('Ag')} > {ce('Cu')} > {ce('Au')} > {ce('Al')}.",
                ),
                (
                    f"Khi đun nóng dây dẫn bằng {ce('Cu')} từ ${temp_c}^\\circ\\text{{C}}$ lên ${temp_c + 60}^\\circ\\text{{C}}$, độ dẫn điện của dây tăng mạnh.",
                    False,
                    "Tăng nhiệt độ làm các ion dương ở nút mạng dao động mạnh hơn, cản trở dòng electron tự do nên độ dẫn điện giảm.",
                ),
                (
                    f"Kim loại {ce('Au')} có tính dẻo rất cao, dát được thành lá mỏng nhờ các electron tự do liên kết các lớp ion dương khi trượt lên nhau.",
                    True,
                    "Mạng tinh thể kim loại có các electron tự do linh động giữ các lớp ion dương không tách rời khi chịu lực cơ học.",
                ),
                (
                    "Mọi hợp kim đều có nhiệt độ nóng chảy cao hơn hẳn nhiệt độ nóng chảy của tất cả các kim loại nguyên chất thành phần.",
                    False,
                    "Hợp kim thường cứng hơn nhưng đa số có nhiệt độ nóng chảy thấp hơn các kim loại thành phần nguyên chất.",
                ),
            ]
        elif m1 == "W":
            flip_hg = rng.choice([True, False])
            stmts = [
                (
                    f"Kim loại tungsten ({ce('W')}) có nhiệt độ nóng chảy cao nhất ($3410^\\circ\\text{{C}}$) nên được dùng làm dây tóc bóng đèn sợi đốt.",
                    True,
                    f"{ce('W')} chịu được nhiệt độ phát sáng rất cao mà không bị nóng chảy.",
                ),
                (
                    f"Chromium ({ce('Cr')}) là kim loại cứng nhất, có thể rạch được thủy tinh và dùng để mạ chống ăn mòn cho thiết bị cơ khí.",
                    True,
                    f"{ce('Cr')} có độ cứng lớn nhất trong các kim loại và tạo lớp màng oxide bền bảo vệ bề mặt.",
                ),
                (
                    f"Ở ${temp_c}^\\circ\\text{{C}}$, mercury ({ce('Hg')}) tồn tại ở trạng thái lỏng nên được dùng trong nhiệt kế thủy ngân truyền thống."
                    if flip_hg
                    else f"Ở ${temp_c}^\\circ\\text{{C}}$, mercury ({ce('Hg')}) tồn tại ở trạng thái rắn và có độ cứng tương đương {ce('Cr')}.",
                    flip_hg,
                    f"{ce('Hg')} nóng chảy ở $-39^\\circ\\text{{C}}$ nên là kim loại duy nhất ở thể lỏng tại điều kiện thường.",
                ),
                (
                    f"Nhôm ({ce('Al')}) là kim loại nặng ($D > 7\\text{{ g/cm}}^3$) nên không thích hợp để chế tạo vỏ máy bay.",
                    False,
                    f"{ce('Al')} là kim loại nhẹ ($D = 2{{,}}7\\text{{ g/cm}}^3$), hợp kim duralumin vừa nhẹ vừa bền nên dùng phổ biến trong hàng không.",
                ),
            ]
        else:
            stmts = [
                (
                    f"Các tính chất vật lí chung của {ce('Cu')}, {ce('Al')}, {ce('Fe')}, {ce('Cr')} (dẻo, dẫn điện, dẫn nhiệt, ánh kim) đều do electron tự do gây nên.",
                    True,
                    "Bốn tính chất vật lí chung của kim loại đều bắt nguồn từ sự có mặt của các electron tự do trong tinh thể kim loại.",
                ),
                (
                    f"Thép không gỉ (inox) là hợp kim của {ce('Fe')} chứa thêm {ce('Cr')} và {ce('Ni')}, có khả năng chống ăn mòn vượt trội so với sắt nguyên chất.",
                    True,
                    "Thành phần Cr (thường $\\ge 10{,}5\\%$) tạo lớp màng oxide thụ động mỏng bảo vệ thép không gỉ.",
                ),
                (
                    f"Ở ${temp_c}^\\circ\\text{{C}}$, độ dẫn điện của {ce('Al')} tốt hơn {ce('Cu')} nên dây điện dân dụng trong nhà luôn làm bằng nhôm thay vì đồng.",
                    False,
                    f"{ce('Cu')} dẫn điện tốt hơn {ce('Al')}; nhôm được dùng cho đường dây tải điện cao thế chủ yếu vì nhẹ và rẻ hơn đồng.",
                ),
                (
                    f"Hợp kim duralumin (chứa chủ yếu {ce('Al')} cùng {ce('Cu')}, {ce('Mg')}, {ce('Mn')}) có độ bền cơ học kém hơn nhôm tinh khiết.",
                    False,
                    "Hợp kim duralumin bền và cứng hơn nhiều so với nhôm tinh khiết trong khi vẫn giữ được khối lượng riêng nhỏ.",
                ),
            ]
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Tính chất vật lí, cấu tạo tinh thể kim loại và ứng dụng trong {app}",
            content=(
                f"Xét nhóm bốn kim loại có nhiều ứng dụng trong {app}: {ce(m1)}, {ce(m2)}, {ce(m3)} và {ce(m4)} "
                f"(khảo sát ở điều kiện áp suất $1\\text{{ bar}}$ và mốc nhiệt độ ban đầu ${temp_c}^\\circ\\text{{C}}$)."
            ),
            statements=stmts,
        )
    else:
        # Phương pháp tách kim loại & luyện kim (nhiệt luyện, thủy luyện, điện phân)
        m_ox = Fraction(rng.choice([16, 24, 32, 40, 48, 64, 80]), 1)  # g CuO hoặc Fe2O3
        ox_choice = rng.choice(["CuO", "Fe2O3"])
        if ox_choice == "CuO":
            n_ox = m_ox / molar_mass({"Cu": 1, "O": 1})
            m_metal = n_ox * ATOMIC_MASS["Cu"]
            v_co = n_ox * V_M
            rxn_tex = ce("CuO + CO ->[t^\\circ] Cu + CO2")
            metal_sym = "Cu"
            m_wrong = m_metal * Fraction(3, 4)
        else:
            n_ox = m_ox / molar_mass({"Fe": 2, "O": 3})
            m_metal = n_ox * 2 * ATOMIC_MASS["Fe"]
            v_co = n_ox * 3 * V_M
            rxn_tex = ce("Fe2O3 + 3CO ->[t^\\circ] 2Fe + 3CO2")
            metal_sym = "Fe"
            m_wrong = m_metal / 2
        flip_calc = rng.choice([True, False])
        s3_val = m_metal if flip_calc else m_wrong
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Nguyên tắc tách kim loại và phản ứng nhiệt luyện khử {ox_choice}",
            content=(
                f"Trong công nghiệp luyện kim, nguyên tắc chung để tách kim loại là khử ion kim loại thành nguyên tử kim loại "
                f"({ce('M^{n+} + ne -> M')}). Trong một thí nghiệm nhiệt luyện, dẫn luồng khí {ce('CO')} dư đi qua "
                f"${fmt_tex(m_ox, 0)}\\text{{ g}}$ bột {ce(ox_choice)} nung nóng cho đến khi phản ứng hoàn toàn."
            ),
            statements=[
                (
                    f"Phương trình phản ứng nhiệt luyện xảy ra là {rxn_tex}, trong đó khí {ce('CO')} đóng vai trò chất khử.",
                    True,
                    f"Số oxi hóa của carbon tăng từ $+2$ trong {ce('CO')} lên $+4$ trong {ce('CO2')} nên {ce('CO')} là chất khử.",
                ),
                (
                    f"Thể tích khí {ce('CO')} tối thiểu đã tham gia phản ứng ở đkc ($24{{,}}79\\text{{ L/mol}}$) là ${fmt_tex(v_co, 3)}\\text{{ L}}$.",
                    True,
                    f"$n_{{\\text{{{ox_choice}}}}} = {fmt_tex(n_ox, 3)}\\text{{ mol}} \\Rightarrow V_{{\\text{{CO}}}} = {fmt_tex(v_co, 3)}\\text{{ L}}$.",
                ),
                (
                    f"Khối lượng kim loại {ce(metal_sym)} thu được sau khi khử hoàn toàn ${fmt_tex(m_ox, 0)}\\text{{ g}}$ {ce(ox_choice)} là ${fmt_tex(s3_val, 2)}\\text{{ g}}$.",
                    flip_calc,
                    f"Theo bảo toàn nguyên tố {ce(metal_sym)}, khối lượng kim loại thu được đúng bằng ${fmt_tex(m_metal, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Có thể áp dụng tương tự khí {ce('CO')} để khử trực tiếp {ce('Al2O3')} và {ce('MgO')} thành kim loại ở lò cao.",
                    False,
                    f"{ce('Al')} và {ce('Mg')} là kim loại hoạt động mạnh nên oxide của chúng không bị {ce('CO')} khử; phải tách bằng điện phân nóng chảy.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 2 (Inorganic): Thí nghiệm phản ứng kim loại (H2O, HCl, H2SO4 đặc)
# ---------------------------------------------------------------------------
def _topic_metal_experiment(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        # 3 kim loại (Na/K, Fe/Zn/Mg, Cu/Ag) với H2O và HCl + tính V_H2 (đkc)
        alkali = rng.choice(["Na", "K"])
        mid_metal, mid_M, mid_salt = rng.choice([
            ("Fe", 56, "FeCl2"),
            ("Zn", 65, "ZnCl2"),
            ("Mg", 24, "MgCl2"),
        ])
        noble = rng.choice(["Cu", "Ag"])
        n_mid = Fraction(rng.choice([5, 8, 10, 12, 15, 20, 25, 30]), 100)  # mol
        m_mid = n_mid * mid_M
        v_h2 = n_mid * V_M
        v_h2_wrong = n_mid * Fraction(3, 2) * V_M
        m_salt = n_mid * (mid_M + 71)
        flip_salt = rng.choice([True, False])
        s4_val = m_salt if flip_salt else (m_salt + Fraction(71, 2) * n_mid)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Thí nghiệm so sánh phản ứng của {alkali}, {mid_metal} và {noble} với nước và dung dịch HCl",
            content=(
                f"Tiến hành khảo sát tính chất hóa học của ba kim loại {ce(alkali)}, {ce(mid_metal)} và {ce(noble)} "
                f"với nước cất và dung dịch {ce('HCl')} loãng dư ở điều kiện chuẩn (đkc). "
                f"Trong phép đo định lượng, hòa tan hoàn toàn ${fmt_tex(m_mid, 2)}\\text{{ g}}$ bột {ce(mid_metal)} "
                f"trong lượng dư dung dịch {ce('HCl')} thu được dung dịch muối và khí {ce('H2')}."
            ),
            statements=[
                (
                    f"Cả ba kim loại {ce(alkali)}, {ce(mid_metal)} và {ce(noble)} đều phản ứng mãnh liệt với nước ở nhiệt độ thường tạo khí {ce('H2')}.",
                    False,
                    f"Chỉ kim loại kiềm {ce(alkali)} phản ứng mãnh liệt với nước ở nhiệt độ thường; {ce(mid_metal)} và {ce(noble)} không phản ứng với nước lạnh.",
                ),
                (
                    f"Khi cho {ce(noble)} vào dung dịch {ce('HCl')} loãng không có khí {ce('O2')} hòa tan thì thấy sủi bọt khí {ce('H2')} mạnh.",
                    False,
                    f"Kim loại {ce(noble)} có thế điện cực chuẩn dương ($E^\\circ > 0$) nên không khử được ion {ce('H+')} trong dung dịch {ce('HCl')}, không có bọt khí thoát ra.",
                ),
                (
                    f"Thể tích khí {ce('H2')} thu được ở đkc ($24{{,}}79\\text{{ L/mol}}$) khi hòa tan ${fmt_tex(m_mid, 2)}\\text{{ g}}$ {ce(mid_metal)} là ${fmt_tex(v_h2, 3)}\\text{{ L}}$.",
                    True,
                    f"$n_{{\\text{{{mid_metal}}}}} = \\frac{{{fmt_tex(m_mid, 2)}}}{{{mid_M}}} = {fmt_tex(n_mid, 2)}\\text{{ mol}} = n_{{\\text{{H}}_2}} \\Rightarrow V = {fmt_tex(n_mid, 2)} \\cdot 24{{,}}79 = {fmt_tex(v_h2, 3)}\\text{{ L}}$.",
                ),
                (
                    f"Cô cạn dung dịch sau phản ứng của {ce(mid_metal)} với {ce('HCl')} dư thu được ${fmt_tex(s4_val, 2)}\\text{{ g}}$ muối khan {ce(mid_salt)}.",
                    flip_salt,
                    f"Theo PTHH {ce(mid_metal + ' + 2HCl -> ' + mid_salt + ' + H2 ^')}, khối lượng muối khan {ce(mid_salt)} là ${fmt_tex(n_mid, 2)} \\cdot {mid_M + 71} = {fmt_tex(m_salt, 2)}\\text{{ g}}$.",
                ),
            ],
        )
    else:
        # Thí nghiệm kim loại Cu / Ag / Fe với H2SO4 đặc nóng sinh SO2, tỉ khối khí & cân bằng PTHH
        m_cu = Fraction(rng.choice([32, 48, 64, 80, 96, 128, 160]), 10)  # g Cu
        n_cu = m_cu / ATOMIC_MASS["Cu"]
        v_so2 = n_cu * V_M
        d_so2_h2 = Fraction(64, 2)  # 32
        flip_pass = rng.choice([True, False])
        s4_text = (
            f"Ở nhiệt độ thường, các kim loại {ce('Al')}, {ce('Fe')} và {ce('Cr')} bị thụ động hóa trong dung dịch {ce('H2SO4')} đặc, nguội."
            if flip_pass
            else f"Ở nhiệt độ thường, các kim loại {ce('Al')}, {ce('Fe')} và {ce('Cr')} tan mãnh liệt ngay trong dung dịch {ce('H2SO4')} đặc, nguội."
        )
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Thí nghiệm phản ứng của kim loại đồng với dung dịch H₂SO₄ đặc, nóng",
            content=(
                f"Đun nóng ${fmt_tex(m_cu, 1)}\\text{{ g}}$ phoi đồng ({ce('Cu')}) với lượng dư dung dịch {ce('H2SO4')} đặc trong ống nghiệm có gắn ống dẫn khí "
                f"và nút bông tẩm dung dịch kiềm ở miệng bình thu khí. Sau khi phản ứng xảy ra hoàn toàn, thu được dung dịch màu xanh lam và khí X mùi hắc (đo ở đkc)."
            ),
            statements=[
                (
                    f"Khí X thoát ra là {ce('SO2')}, có tỉ khối so với khí {ce('H2')} bằng ${int(d_so2_h2)}$ và làm mất màu dung dịch nước bromine.",
                    True,
                    f"Phương trình: $\\ce{{Cu + 2H2SO4(đặc) ->[t^\\circ] CuSO4 + SO2 ^ + 2H2O}}$. Khí {ce('SO2')} ($M=64$) có $d_{{\\text{{SO}}_2/\\text{{H}}_2}} = 64/2 = 32$ và có tính khử làm mất màu nước bromine.",
                ),
                (
                    f"Thể tích khí {ce('SO2')} thu được ở đkc ($24{{,}}79\\text{{ L/mol}}$) từ ${fmt_tex(m_cu, 1)}\\text{{ g}}$ {ce('Cu')} là ${fmt_tex(v_so2, 3)}\\text{{ L}}$.",
                    True,
                    f"$n_{{\\text{{Cu}}}} = \\frac{{{fmt_tex(m_cu, 1)}}}{{64}} = {fmt_tex(n_cu, 3)}\\text{{ mol}} = n_{{\\text{{SO}}_2}} \\Rightarrow V = {fmt_tex(n_cu, 3)} \\cdot 24{{,}}79 = {fmt_tex(v_so2, 3)}\\text{{ L}}$.",
                ),
                (
                    f"Trong phương trình cân bằng nguyên tối giản của {ce('Cu')} với {ce('H2SO4')} đặc nóng, tỉ lệ số mol {ce('H2SO4')} đóng vai trò chất oxi hóa và môi trường là $2:1$.",
                    False,
                    f"Trong {ce('Cu + 2H2SO4 -> CuSO4 + SO2 + 2H2O')}, $1\\text{{ mol}}$ {ce('H2SO4')} làm môi trường tạo muối {ce('CuSO4')} và $1\\text{{ mol}}$ làm chất oxi hóa tạo {ce('SO2')} (tỉ lệ $1:1$).",
                ),
                (
                    s4_text,
                    flip_pass,
                    f"{ce('Al')}, {ce('Fe')}, {ce('Cr')} tạo lớp màng oxide bền bảo vệ nên bị thụ động hóa trong {ce('H2SO4')} đặc nguội và {ce('HNO3')} đặc nguội.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 3 (Inorganic): Kim loại kiềm & kiềm thổ (IA, IIA, nước cứng)
# ---------------------------------------------------------------------------
def _topic_alkali_alkaline(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 2)) % 3
    if sub == 0:
        # Thí nghiệm Li / Na / K + H2O tính V_H2 (đkc) và C_M dung dịch base
        alk_list = [
            ("Na", Fraction(23), "vàng", "NaOH"),
            ("K", Fraction(39), "tím nhạt", "KOH"),
            ("Li", Fraction(7), "đỏ tía", "LiOH"),
        ]
        sym, M_alk, flame, base_f = rng.choice(alk_list)
        n_alk = Fraction(rng.choice([1, 2, 3, 4, 5, 6, 8]), 100)  # 0.01 .. 0.08 mol
        m_alk = n_alk * M_alk
        vol_ml = rng.choice([200, 250, 400, 500, 1000])
        v_h2_ml = (n_alk / 2) * V_M * 1000
        c_oh = n_alk / Fraction(vol_ml, 1000)
        flip_flame = rng.choice([True, False])
        wrong_flame = "xanh lục" if flame != "xanh lục" else "vàng"
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Thí nghiệm kim loại kiềm {sym} tác dụng với nước và nhận biết ion nhóm IA",
            content=(
                f"Cho một mẩu kim loại kiềm {ce(sym)} nặng ${fmt_tex(m_alk, 2)}\\text{{ g}}$ vào cốc nước cất dư có nhỏ vài giọt phenolphthalein. "
                f"Sau khi phản ứng kết thúc hoàn toàn, thu được ${vol_ml}\\text{{ mL}}$ dung dịch X và khí {ce('H2')} (đo ở đkc)."
            ),
            statements=[
                (
                    f"Dung dịch X sau phản ứng làm phenolphthalein mất màu hoàn toàn do có môi trường acid mạnh.",
                    False,
                    f"Phản ứng {ce('2' + sym + ' + 2H2O -> 2' + base_f + ' + H2 ^')} sinh dung dịch base mạnh làm phenolphthalein chuyển sang màu hồng.",
                ),
                (
                    f"Thể tích khí {ce('H2')} thoát ra ở đkc ($24{{,}}79\\text{{ L/mol}}$) là ${fmt_tex(v_h2_ml, 2)}\\text{{ mL}}$.",
                    True,
                    f"$n_{{\\text{{{sym}}}}} = {fmt_tex(n_alk, 2)}\\text{{ mol}} \\Rightarrow n_{{\\text{{H}}_2}} = {fmt_tex(n_alk / 2, 3)}\\text{{ mol}} \\Rightarrow V = {fmt_tex(v_h2_ml, 2)}\\text{{ mL}}$.",
                ),
                (
                    f"Nồng độ mol của dung dịch {ce(base_f)} thu được là ${fmt_tex(c_oh * 2, 3)}\\text{{ M}}$.",
                    False,
                    f"$n_{{\\text{{{base_f}}}}} = n_{{\\text{{{sym}}}}} = {fmt_tex(n_alk, 2)}\\text{{ mol}}$ trong ${fmt_tex(Fraction(vol_ml, 1000), 2)}\\text{{ L}}$ nên $C_M = {fmt_tex(c_oh, 3)}\\text{{ M}}$.",
                ),
                (
                    f"Khi thử màu ngọn lửa trên đèn khí không màu, hợp chất của {ce(sym)} cháy với ngọn lửa màu {flame if flip_flame else wrong_flame}.",
                    flip_flame,
                    f"Màu ngọn lửa đặc trưng: {ce('Li+')} đỏ tía, {ce('Na+')} vàng, {ce('K+')} tím nhạt.",
                ),
            ],
        )
    elif sub == 1:
        # Nước cứng (tạm thời / vĩnh cửu / toàn phần) & làm mềm
        water_types = [
            ("toàn phần", "Ca^{2+}, Mg^{2+}, HCO3-, SO4^{2-}", False, True),
            ("vĩnh cửu", "Ca^{2+}, Mg^{2+}, Cl-, SO4^{2-}", False, True),
            ("tạm thời", "Ca^{2+}, Mg^{2+}, HCO3-", True, True),
        ]
        wtype, ions, boil_works, soda_works = rng.choice(water_types)
        n_ca = Fraction(rng.choice([2, 3, 4, 5, 6]), 1000)  # mol/L
        n_mg = Fraction(rng.choice([1, 2, 3]), 1000)
        vol_l = rng.choice([50, 100, 200, 500])
        m_soda = (n_ca + n_mg) * vol_l * molar_mass({"Na": 2, "C": 1, "O": 3})
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Phân loại và phương pháp làm mềm mẫu nước cứng ({vol_l} L)",
            content=(
                f"Phân tích ${vol_l}\\text{{ L}}$ một mẫu nước sinh hoạt cho thấy chứa các ion: {ce(ions)}, "
                f"trong đó nồng độ ion {ce('Ca^{2+}')} là ${fmt_tex(n_ca, 3)}\\text{{ M}}$ và nồng độ ion {ce('Mg^{2+}')} là ${fmt_tex(n_mg, 3)}\\text{{ M}}$."
            ),
            statements=[
                (
                    f"Mẫu nước trên thuộc loại nước có tính cứng {wtype}.",
                    True,
                    f"Căn cứ thành phần anion đi kèm {ce('Ca^{2+}')}, {ce('Mg^{2+}')}, mẫu nước trên là nước có tính cứng {wtype}.",
                ),
                (
                    f"Chỉ cần đun sôi kĩ mẫu nước trên là loại bỏ được hoàn toàn cả ion {ce('Ca^{2+}')} và {ce('Mg^{2+}')}.",
                    boil_works,
                    "Đun sôi chỉ phân hủy được muối hydrogencarbonate (tính cứng tạm thời), không loại được muối chloride/sulfate (tính cứng vĩnh cửu).",
                ),
                (
                    f"Để kết tủa hoàn toàn ion {ce('Ca^{2+}')} và {ce('Mg^{2+}')} trong ${vol_l}\\text{{ L}}$ nước trên bằng {ce('Na2CO3')} tinh khiết, khối lượng {ce('Na2CO3')} tối thiểu cần dùng là ${fmt_tex(m_soda, 2)}\\text{{ g}}$.",
                    soda_works,
                    f"Tổng số mol {ce('Ca^{2+}')} và {ce('Mg^{2+}')}: $n = ({fmt_tex(n_ca, 3)} + {fmt_tex(n_mg, 3)}) \\cdot {vol_l} = {fmt_tex((n_ca + n_mg) * vol_l, 2)}\\text{{ mol}} = n_{{\\text{{Na}}_2\\text{{CO}}_3}} \\Rightarrow m = {fmt_tex(m_soda, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Có thể dùng dung dịch {ce('HCl')} loãng để kết tủa ion {ce('Ca^{2+}')} và {ce('Mg^{2+}')} nhằm làm mềm nước cứng.",
                    False,
                    f"{ce('HCl')} không kết tủa được {ce('Ca^{2+}')}, {ce('Mg^{2+}')}; các hóa chất thường dùng để làm mềm nước cứng toàn phần là {ce('Na2CO3')} hoặc {ce('Na3PO4')}.",
                ),
            ],
        )
    else:
        # Ứng dụng các hợp chất quan trọng: Na2CO3, NaHCO3, NaCl 0,9%, NaOH
        m_saline = rng.choice([250, 500, 750, 1000, 1500, 2000])
        m_nacl = Fraction(m_saline * 9, 1000)
        flip_ph = rng.choice([True, False])
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Ứng dụng thực tiễn của các hợp chất sodium trong y tế và đời sống",
            content=(
                f"Các hợp chất của sodium như {ce('NaCl')}, {ce('NaOH')}, {ce('Na2CO3')} (soda) và {ce('NaHCO3')} (baking soda) "
                f"có vai trò thiết yếu trong y tế, thực phẩm và công nghiệp hóa chất. Trong y tế, nước muối sinh lí là dung dịch {ce('NaCl')} $0{{,}}9\\%$ "
                f"(xét một chai chứa ${m_saline}\\text{{ g}}$ dung dịch nước muối sinh lí)."
            ),
            statements=[
                (
                    f"Khối lượng {ce('NaCl')} tinh khiết hòa tan trong ${m_saline}\\text{{ g}}$ nước muối sinh lí $0{{,}}9\\%$ là ${fmt_tex(m_nacl, 2)}\\text{{ g}}$.",
                    True,
                    f"$m_{{\\text{{NaCl}}}} = {m_saline} \\cdot \\frac{{0{{,}}9}}{{100}} = {fmt_tex(m_nacl, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Baking soda ({ce('NaHCO3')}) được dùng làm bột nở trong làm bánh và làm thuốc giảm đau dạ dày do dư acid {ce('HCl')}.",
                    True,
                    f"{ce('NaHCO3')} bị nhiệt phân tạo khí {ce('CO2')} làm xốp bánh và trung hòa bớt {ce('HCl')} dịch vị theo {ce('NaHCO3 + HCl -> NaCl + CO2 ^ + H2O')}.",
                ),
                (
                    f"Dung dịch soda ({ce('Na2CO3')}) trong nước có môi trường base ($\\text{{pH}} > 7$) do ion {ce('CO3^{2-}')} bị thủy phân."
                    if flip_ph
                    else f"Dung dịch soda ({ce('Na2CO3')}) trong nước có môi trường acid ($\\text{{pH}} < 7$) làm quỳ tím hóa đỏ.",
                    flip_ph,
                    f"Ion {ce('CO3^{2-}')} nhận proton từ nước ({ce('CO3^{2-} + H2O <=> HCO3- + OH-')}) nên dung dịch {ce('Na2CO3')} có $\\text{{pH}} > 7$.",
                ),
                (
                    f"Trong công nghiệp, {ce('NaOH')} được sản xuất bằng cách điện phân dung dịch {ce('NaCl')} bão hòa không có màng ngăn giữa hai điện cực.",
                    False,
                    f"Để thu {ce('NaOH')} tinh khiết phải điện phân dung dịch {ce('NaCl')} có màng ngăn xốp ngăn {ce('Cl2')} phản ứng với {ce('NaOH')}.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 4 (Inorganic): Quy trình Solvay (.svg) & Độ tan kết tinh muối
# ---------------------------------------------------------------------------
def _topic_solvay_solubility(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        svg_name = f"solvay-{code}.svg"
        plot_solvay_process(assets_dir / svg_name)
        m_nahco3 = Fraction(rng.choice([126, 168, 210, 252, 294, 336, 378, 420]), 10)  # kg
        h_pct = Fraction(rng.choice([75, 80, 85, 90, 95]), 1)
        m_na2co3_real = (m_nahco3 / 84) * Fraction(1, 2) * 106 * h_pct / 100
        flip_calc = rng.choice([True, False])
        val_stmt = m_na2co3_real if flip_calc else (m_na2co3_real * 2)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Quy trình Solvay sản xuất sodium hydrogencarbonate và soda trong công nghiệp",
            content=(
                f"Sơ đồ dưới đây mô tả các công đoạn chính của quy trình Solvay sản xuất {ce('NaHCO3')} và {ce('Na2CO3')} "
                f"từ muối ăn ({ce('NaCl')}), đá vôi ({ce('CaCO3')}) và ammonia ({ce('NH3')}). "
                f"Ở công đoạn nung, người ta nhiệt phân ${fmt_tex(m_nahco3, 1)}\\text{{ kg}}$ {ce('NaHCO3')} nguyên chất với hiệu suất đạt ${fmt_tex(h_pct, 0)}\\%$."
            ),
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Sơ đồ tóm tắt quy trình Solvay sản xuất soda công nghiệp.",
            statements=[
                (
                    f"Trong tháp carbonate hóa, {ce('NaHCO3')} kết tinh tách khỏi dung dịch nhờ độ tan thấp hơn nhiều so với {ce('NH4Cl')} và {ce('NaCl')}.",
                    True,
                    f"Phản ứng {ce('NaCl + NH3 + CO2 + H2O <=> NaHCO3 v + NH4Cl')} thuận lợi nhờ {ce('NaHCO3')} ít tan nên tách ra khỏi dung dịch.",
                ),
                (
                    f"Trong quy trình Solvay, khí {ce('NH3')} không thể tái sinh từ dung dịch {ce('NH4Cl')} nên bị thải bỏ hoàn toàn sau mỗi mẻ sản xuất.",
                    False,
                    f"Khí {ce('NH3')} được tái sinh gần như hoàn toàn theo {ce('2NH4Cl + Ca(OH)2 -> CaCl2 + 2NH3 ^ + 2H2O')} rồi đưa tuần hoàn lại tháp.",
                ),
                (
                    f"Khối lượng soda ({ce('Na2CO3')}) thực tế thu được khi nung ${fmt_tex(m_nahco3, 1)}\\text{{ kg}}$ {ce('NaHCO3')} ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$ là ${fmt_tex(val_stmt, 2)}\\text{{ kg}}$.",
                    flip_calc,
                    f"Theo $\\ce{{2NaHCO3 ->[t^\\circ] Na2CO3 + CO2 + H2O}}$, $m_{{\\text{{Na}}_2\\text{{CO}}_3}} = \\frac{{{fmt_tex(m_nahco3, 1)}}}{{84}} \\cdot \\frac{{1}}{{2}} \\cdot 106 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_na2co3_real, 2)}\\text{{ kg}}$.",
                ),
                (
                    f"Phản ứng nhiệt phân {ce('NaHCO3')} thành {ce('Na2CO3')} thuộc loại phản ứng oxi hóa – khử vì giải phóng khí {ce('CO2')}.",
                    False,
                    f"Số oxi hóa của các nguyên tố ({ce('Na')}: $+1$, {ce('H')}: $+1$, {ce('C')}: $+4$, {ce('O')}: $-2$) đều không thay đổi nên không phải phản ứng oxi hóa – khử.",
                ),
            ],
        )
    else:
        # Bài toán độ tan kết tinh muối khi hạ nhiệt độ dung dịch bão hòa (KNO3, KCl, NaNO3, Na2SO4)
        salts = [
            ("KNO3", "potassium nitrate", 80, 20, Fraction(169), Fraction(32)),
            ("KCl", "potassium chloride", 80, 20, Fraction(51), Fraction(34)),
            ("NH4Cl", "ammonium chloride", 70, 20, Fraction(60), Fraction(37)),
            ("NaNO3", "sodium nitrate", 60, 20, Fraction(124), Fraction(88)),
        ]
        formula, name, t2, t1, s2, s1 = rng.choice(salts)
        # Chọn khối lượng dd bão hòa tại t2 là bội của (100 + s2) để ra số cực đẹp!
        mult = Fraction(rng.choice([1, 2, 3, 4, 5]), 2)  # 0.5, 1.0, 1.5, 2.0, 2.5
        m_dd2 = mult * (100 + s2)
        m_h2o = mult * 100
        m_salt2 = mult * s2
        m_salt1 = mult * s1
        m_cryst = m_salt2 - m_salt1
        c_pct2 = (s2 / (100 + s2)) * 100
        flip_s = rng.choice([True, False])
        val_cryst = m_cryst if flip_s else (m_cryst + Fraction(10))
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Độ tan và quá trình kết tinh muối {formula} khi làm lạnh dung dịch bão hòa",
            content=(
                f"Độ tan trong nước của muối {name} ({ce(formula)}) ở ${t2}^\\circ\\text{{C}}$ là $S_2 = {int(s2)}\\text{{ g}}/100\\text{{ g }}\\ce{{H2O}}$ "
                f"và ở ${t1}^\\circ\\text{{C}}$ là $S_1 = {int(s1)}\\text{{ g}}/100\\text{{ g }}\\ce{{H2O}}$. "
                f"Lấy ${fmt_tex(m_dd2, 1)}\\text{{ g}}$ dung dịch {ce(formula)} bão hòa ở ${t2}^\\circ\\text{{C}}$ làm lạnh từ từ xuống ${t1}^\\circ\\text{{C}}$ "
                f"(giả sử không có nước bay hơi và muối kết tinh ở dạng khan)."
            ),
            statements=[
                (
                    f"Nồng độ phần trăm của dung dịch {ce(formula)} bão hòa ở ${t2}^\\circ\\text{{C}}$ xấp xỉ ${fmt_tex(c_pct2, 2)}\\%$.",
                    True,
                    f"$C\\% = \\frac{{S_2}}{{100 + S_2}} \\cdot 100\\% = \\frac{{{int(s2)}}}{{{int(100 + s2)}}} \\cdot 100\\% \\approx {fmt_tex(c_pct2, 2)}\\%$.",
                ),
                (
                    f"Khối lượng nước nguyên chất có trong ${fmt_tex(m_dd2, 1)}\\text{{ g}}$ dung dịch bão hòa ban đầu là ${fmt_tex(m_h2o, 1)}\\text{{ g}}$.",
                    True,
                    f"Cứ ${int(100 + s2)}\\text{{ g}}$ dung dịch bão hòa ở ${t2}^\\circ\\text{{C}}$ chứa $100\\text{{ g}}$ nước, nên $m_{{\\text{{H}}_2\\text{{O}}}} = {fmt_tex(m_h2o, 1)}\\text{{ g}}$.",
                ),
                (
                    f"Khối lượng muối khan {ce(formula)} tách ra kết tinh khi hạ nhiệt độ xuống ${t1}^\\circ\\text{{C}}$ là ${fmt_tex(val_cryst, 1)}\\text{{ g}}$.",
                    flip_s,
                    f"Ở ${t1}^\\circ\\text{{C}}$, ${fmt_tex(m_h2o, 1)}\\text{{ g}}$ nước hòa tan tối đa ${fmt_tex(m_salt1, 1)}\\text{{ g}}$ muối. Khối lượng muối kết tinh: ${fmt_tex(m_salt2, 1)} - {fmt_tex(m_salt1, 1)} = {fmt_tex(m_cryst, 1)}\\text{{ g}}$.",
                ),
                (
                    f"Quá trình kết tinh muối {ce(formula)} bằng cách làm lạnh dung dịch bão hòa chứng tỏ độ tan của {ce(formula)} tăng khi giảm nhiệt độ.",
                    False,
                    f"Muối tách ra khi làm lạnh chứng tỏ độ tan của {ce(formula)} giảm khi nhiệt độ giảm ($S_1 < S_2$).",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 5 (Inorganic): Kim loại chuyển tiếp (Z=21..30) & Phức chất
# ---------------------------------------------------------------------------
def _topic_transition_complex(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    cases = [
        {
            "title": "Phức chất aqua của đồng(II) và phản ứng thế phối tử với ammonia",
            "content": (
                f"Hòa tan {ce('CuSO4')} khan màu trắng vào nước tạo dung dịch màu xanh lam chứa phức chất aqua {ce('[Cu(H2O)6]^{2+}')}. "
                f"Nhỏ dư dung dịch {ce('NH3')} vào tạo dung dịch màu xanh thẫm chứa phức {ce('[Cu(NH3)4(H2O)2]^{2+}')}. "
                f"Cho biết số hiệu nguyên tử của {ce('Cu')} là $Z = 29$."
            ),
            "stmts": [
                (f"Cấu hình electron ở trạng thái cơ bản của nguyên tử {ce('Cu')} ($Z = 29$) là $[\\text{{Ar}}]3d^{{10}}4s^1$.", True, f"Do sự bão hòa phân lớp $3d^{{10}}$, cấu hình của {ce('Cu')} là $[\\text{{Ar}}]3d^{{10}}4s^1$."),
                (f"Trong phức chất aqua {ce('[Cu(H2O)6]^{2+}')}, ion trung tâm là {ce('Cu^{2+}')} và số phối trí bằng $4$.", False, f"Có $6$ phối tử đơn càng {ce('H2O')} liên kết với {ce('Cu^{2+}')} nên số phối trí bằng $6$."),
                (f"Liên kết giữa phối tử {ce('NH3')} và ion trung tâm {ce('Cu^{2+}')} là liên kết cộng hóa trị kiểu cho – nhận.", True, f"Nguyên tử {ce('N')} trong {ce('NH3')} cho cặp electron tự do vào orbital trống của {ce('Cu^{2+}')}."),
                (f"Sự đổi màu từ xanh lam sang xanh thẫm khi thêm dư {ce('NH3')} là do ion {ce('Cu^{2+}')} bị khử thành kim loại {ce('Cu')}.", False, f"Không có sự thay đổi số oxi hóa; đó là phản ứng thế $4$ phối tử {ce('H2O')} bằng $4$ phối tử {ce('NH3')}: {ce('[Cu(H2O)6]^{2+} + 4NH3 <=> [Cu(NH3)4(H2O)2]^{2+} + 4H2O')}."),
            ],
        },
        {
            "title": "Phức chất sinh học heme trong hemoglobin và cấu hình electron của sắt",
            "content": (
                f"Sắt ({ce('Fe')}, $Z = 26$) là kim loại chuyển tiếp dãy thứ nhất. Trong cơ thể người, nhóm heme của phân tử hemoglobin "
                f"là phức chất metalloporphyrin chứa nguyên tử trung tâm {ce('Fe^{2+}')} liên kết với vòng porphyrin $4$ nguyên tử nitrogen "
                f"và có khả năng gắn thuận nghịch phân tử {ce('O2')} để vận chuyển khí từ phổi tới mô."
            ),
            "stmts": [
                (f"Cấu hình electron của nguyên tử {ce('Fe')} là $[\\text{{Ar}}]3d^64s^2$, còn của ion {ce('Fe^{2+}')} là $[\\text{{Ar}}]3d^6$.", True, f"Khi tạo ion {ce('Fe^{2+}')}, nguyên tử {ce('Fe')} nhường $2$ electron ở phân lớp ngoài cùng $4s^2$."),
                (f"Trong phức chất heme, các nguyên tử nitrogen của vòng porphyrin liên kết với ion trung tâm {ce('Fe^{2+}')} bằng liên kết cho – nhận.", True, "Mỗi nguyên tử N của vòng porphyrin đóng góp cặp electron tự do tạo liên kết cho – nhận với ion trung tâm."),
                (f"Phân tử {ce('CO')} rất độc đối với cơ thể người vì có ái lực liên kết với ion {ce('Fe^{2+}')} trong heme yếu hơn nhiều so với {ce('O2')}.", False, f"{ce('CO')} tạo phức bền với {ce('Fe^{2+}')} mạnh gấp hơn $200$ lần so với {ce('O2')}, làm mất khả năng vận chuyển oxygen của máu."),
                (f"Các kim loại chuyển tiếp dãy thứ nhất như {ce('Fe')}, {ce('Cr')}, {ce('Mn')} chỉ tạo được duy nhất một trạng thái oxi hóa dương trong hợp chất.", False, f"Do có cả electron phân lớp $3d$ và $4s$, các kim loại chuyển tiếp dãy thứ nhất có nhiều trạng thái oxi hóa khác nhau."),
            ],
        },
        {
            "title": "Phức chất vuông phẳng cisplatin và phức chất bát diện của cobalt",
            "content": (
                f"Phức chất vuông phẳng cisplatin {ce('[PtCl2(NH3)2]')} được dùng phổ biến trong hóa trị ung thư. "
                f"Trong khi đó, dung dịch muối {ce('CoCl2')} ($Z_{{\\text{{Co}}}} = 27$) chứa phức bát diện {ce('[Co(H2O)6]^{2+}')} màu hồng nhạt; "
                f"khi thêm {ce('HCl')} đặc chuyển sang phức tứ diện {ce('[CoCl4]^{2-}')} màu xanh lam."
            ),
            "stmts": [
                (f"Trong phức chất trung hòa {ce('[PtCl2(NH3)2]')}, số oxi hóa của nguyên tử trung tâm {ce('Pt')} là $+2$ và số phối trí bằng $4$.", True, f"$x + 2(-1) + 2(0) = 0 \\Rightarrow x = +2$; có $4$ phối tử đơn càng gắn trực tiếp với {ce('Pt^{2+}')}."),
                (f"Cấu hình electron ở trạng thái cơ bản của nguyên tử {ce('Co')} ($Z = 27$) là $[\\text{{Ar}}]3d^54s^2$.", False, f"Với $Z = 27$ ($18 + 9$), cấu hình electron chuẩn của {ce('Co')} là $[\\text{{Ar}}]3d^74s^2$ (còn $[\\text{{Ar}}]3d^54s^2$ là của {ce('Mn')})."),
                (f"Phức chất {ce('[CoCl4]^{2-}')} có số phối trí bằng $6$ và là cation phức mang điện tích dương.", False, f"{ce('[CoCl4]^{2-}')} có $4$ phối tử {ce('Cl-')} (số phối trí $4$) và mang điện tích $-2$ (anion phức)."),
                (f"Sự đổi màu khi thêm {ce('HCl')} đặc vào dung dịch {ce('CoCl2')} là kết quả của cân bằng thế phối tử {ce('H2O')} bằng {ce('Cl-')}.", True, f"Cân bằng {ce('[Co(H2O)6]^{2+} + 4Cl- <=> [CoCl4]^{2-} + 6H2O')} chuyển dịch sang phải khi tăng $[\\ce{{Cl-}}]$."),
            ],
        },
        {
            "title": "Định nghĩa IUPAC về nguyên tố chuyển tiếp và phức chất chromium, nickel",
            "content": (
                f"Theo khuyến nghị của IUPAC, nguyên tố chuyển tiếp dãy thứ nhất thuộc chu kì $4$ (từ {ce('Sc')}, $Z=21$ đến {ce('Cu')}, $Z=29$), "
                f"trong khi {ce('Zn')} ($Z=30$) có phân lớp $3d^{{10}}$ bão hòa ở cả nguyên tử lẫn ion {ce('Zn^{2+}')}. "
                f"Xét phức chất {ce('[Cr(H2O)6]^{3+}')} ($Z_{{\\text{{Cr}}}} = 24$) và {ce('[Ni(CN)4]^{2-}')} ($Z_{{\\text{{Ni}}}} = 28$)."
            ),
            "stmts": [
                (f"Cấu hình electron của nguyên tử {ce('Cr')} ($Z = 24$) là $[\\text{{Ar}}]3d^54s^1$ (có sự bán bão hòa phân lớp $3d$).", True, f"Nguyên tử {ce('Cr')} có cấu hình đặc biệt $[\\text{{Ar}}]3d^54s^1$ để đạt $3d^5$ bán bão hòa bền vững."),
                (f"Ion {ce('Zn^{2+}')} ($Z=30$) có cấu hình electron là $[\\text{{Ar}}]3d^{{10}}$, không còn electron độc thân trên phân lớp $3d$ nên dung dịch muối {ce('Zn^{2+}')} không màu.", True, f"Nguyên tử {ce('Zn')} ($[\\text{{Ar}}]3d^{{10}}4s^2$) nhường $2$ electron $4s$ tạo {ce('Zn^{2+}')} ($3d^{{10}}$) bão hòa."),
                (f"Trong phức chất {ce('[Ni(CN)4]^{2-}')}, nguyên tử trung tâm là {ce('Ni^{2+}')} và số phối trí bằng $4$.", True, f"$x + 4(-1) = -2 \\Rightarrow x = +2$, có $4$ phối tử đơn càng {ce('CN-')}."),
                (f"Phức chất aqua {ce('[Cr(H2O)6]^{3+}')} có dạng hình học đường thẳng với số phối trí bằng $2$.", False, f"Có $6$ phối tử {ce('H2O')} nên {ce('[Cr(H2O)6]^{3+}')} có số phối trí $6$ và dạng hình học bát diện."),
            ],
        },
    ]
    c = cases[(exam_num + rng.randint(0, len(cases) - 1)) % len(cases)]
    # Add mild context variation (sample ID / concentration) to guarantee 0 duplicate across 50 exams
    conc = rng.choice(["0{,}05", "0{,}10", "0{,}15", "0{,}20", "0{,}25", "0{,}30", "0{,}40", "0{,}50"])
    temp_k = rng.choice([293, 298, 300, 303])
    content = c["content"] + f" (Thí nghiệm khảo sát với dung dịch nồng độ ${conc}\\text{{ M}}$ ở ${temp_k}\\text{{ K}}$)."
    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title=c["title"],
        content=content,
        statements=c["stmts"],
    )


# ---------------------------------------------------------------------------
# Topic 6 (Inorganic): Pin điện hóa Galvani / Volta (.svg)
# ---------------------------------------------------------------------------
def _topic_galvanic_cell(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    pairs = [
        ("Zn", "Cu", "Zn2+/Zn", "Cu2+/Cu", "dd ZnSO₄ 1M", "dd CuSO₄ 1M", "Zn + Cu^{2+} -> Zn^{2+} + Cu", 2, 2),
        ("Fe", "Cu", "Fe2+/Fe", "Cu2+/Cu", "dd FeSO₄ 1M", "dd CuSO₄ 1M", "Fe + Cu^{2+} -> Fe^{2+} + Cu", 2, 2),
        ("Mg", "Fe", "Mg2+/Mg", "Fe2+/Fe", "dd MgSO₄ 1M", "dd FeSO₄ 1M", "Mg + Fe^{2+} -> Mg^{2+} + Fe", 2, 2),
        ("Zn", "Ag", "Zn2+/Zn", "Ag+/Ag", "dd Zn(NO₃)₂ 1M", "dd AgNO₃ 1M", "Zn + 2Ag+ -> Zn^{2+} + 2Ag", 2, 1),
        ("Mg", "Cu", "Mg2+/Mg", "Cu2+/Cu", "dd MgSO₄ 1M", "dd CuSO₄ 1M", "Mg + Cu^{2+} -> Mg^{2+} + Cu", 2, 2),
        ("Ni", "Cu", "Ni2+/Ni", "Cu2+/Cu", "dd NiSO₄ 1M", "dd CuSO₄ 1M", "Ni + Cu^{2+} -> Ni^{2+} + Cu", 2, 2),
        ("Fe", "Ag", "Fe2+/Fe", "Ag+/Ag", "dd Fe(NO₃)₂ 1M", "dd AgNO₃ 1M", "Fe + 2Ag+ -> Fe^{2+} + 2Ag", 2, 1),
        ("Mg", "Zn", "Mg2+/Mg", "Zn2+/Zn", "dd MgSO₄ 1M", "dd ZnSO₄ 1M", "Mg + Zn^{2+} -> Mg^{2+} + Zn", 2, 2),
    ]
    anode, cathode, ak, ck, asol, csol, rxn, na_e, nc_e = pairs[(exam_num + rng.randint(0, len(pairs) - 1)) % len(pairs)]
    e_a = E0_TABLE[ak]
    e_c = E0_TABLE[ck]
    e_pin = e_c - e_a
    n_e = Fraction(rng.choice([2, 4, 6, 8, 10]), 100)  # 0.02..0.10 mol electron
    dm_anode = (n_e / na_e) * ATOMIC_MASS[anode]
    dm_cathode = (n_e / nc_e) * ATOMIC_MASS[cathode]

    svg_name = f"galvani-{code}.svg"
    plot_galvanic_cell(
        title=f"Sơ đồ pin Galvani {anode} – {cathode} ở điều kiện chuẩn (25 °C)",
        anode_metal=anode,
        cathode_metal=cathode,
        anode_sol=asol,
        cathode_sol=csol,
        e_pin_label=f"E° = {fmt_vn(e_pin, 3)} V",
        out_path=assets_dir / svg_name,
    )
    flip_mass = rng.choice([True, False])
    stmt3_val = dm_cathode if flip_mass else dm_anode
    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title=f"Cấu tạo và hoạt động của pin điện hóa Galvani {anode} – {cathode}",
        content=(
            f"Xét một pin điện hóa Galvani tạo bởi hai cặp oxi hóa – khử chuẩn {ce(ak.replace('/', ' / '))} và {ce(ck.replace('/', ' / '))} "
            f"ở $25^\\circ\\text{{C}}$ như sơ đồ bên dưới. Cho thế điện cực chuẩn: "
            f"$E^\\circ_{{\\text{{{ak}}}}} = {fmt_signed_tex(e_a, 3)}\\text{{ V}}$ và $E^\\circ_{{\\text{{{ck}}}}} = {fmt_signed_tex(e_c, 3)}\\text{{ V}}$. "
            f"Giả sử trong quá trình pin phóng điện có ${fmt_tex(n_e, 2)}\\text{{ mol}}$ electron dịch chuyển qua dây dẫn mạch ngoài."
        ),
        image=f"/exams/hoa-hoc/assets/{svg_name}",
        image_caption=f"Sơ đồ cấu tạo pin điện hóa {anode} – {cathode} ở điều kiện chuẩn.",
        statements=[
            (
                f"Sức điện động chuẩn của pin điện hóa trên là $E^\\circ_{{\\text{{pin}}}} = {fmt_tex(e_pin, 3)}\\text{{ V}}$.",
                True,
                f"$E^\\circ_{{\\text{{pin}}}} = E^\\circ_{{\\text{{cathode}}}} - E^\\circ_{{\\text{{anode}}}} = ({fmt_signed_tex(e_c, 3)}) - ({fmt_signed_tex(e_a, 3)}) = {fmt_tex(e_pin, 3)}\\text{{ V}}$.",
            ),
            (
                f"Khi pin hoạt động, dòng electron ở mạch ngoài dịch chuyển từ cực dương {ce(cathode)} sang cực âm {ce(anode)}.",
                False,
                f"Electron sinh ra tại cực âm (anode {ce(anode)}) do quá trình oxi hóa nên dòng electron mạch ngoài luôn đi từ {ce(anode)} sang {ce(cathode)}.",
            ),
            (
                f"Khi có ${fmt_tex(n_e, 2)}\\text{{ mol}}$ electron truyền qua mạch ngoài, khối lượng thanh {ce(cathode)} tăng thêm ${fmt_tex(stmt3_val, 3)}\\text{{ g}}$.",
                flip_mass,
                f"Tại cathode, số mol {ce(cathode)} bám lên là $\\frac{{{fmt_tex(n_e, 2)}}}{{{nc_e}}} = {fmt_tex(n_e / nc_e, 3)}\\text{{ mol}}$, làm khối lượng thanh {ce(cathode)} tăng thêm ${fmt_tex(dm_cathode, 3)}\\text{{ g}}$ (còn thanh {ce(anode)} giảm ${fmt_tex(dm_anode, 3)}\\text{{ g}}$).",
            ),
            (
                f"Phản ứng hóa học xảy ra trong pin là {ce(rxn)} và cầu muối có vai trò dẫn trực tiếp dòng electron đi giữa hai cốc dung dịch.",
                False,
                f"Electron chỉ di chuyển qua dây dẫn mạch ngoài; cầu muối (chứa {ce('KCl')} bão hòa) dẫn dòng ion để trung hòa điện tích hai dung dịch.",
            ),
        ],
    )


# ---------------------------------------------------------------------------
# Topic 7 (Inorganic): Điện phân (Al2O3 nóng chảy .svg & dd CuSO4 / NaCl)
# ---------------------------------------------------------------------------
def _topic_electrolysis(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 2)) % 3
    if sub == 0:
        svg_name = f"al2o3-elec-{code}.svg"
        plot_al2o3_electrolysis(out_path=assets_dir / svg_name)
        m_al2o3 = Fraction(rng.choice([102, 153, 204, 255, 306, 357, 408, 510]), 10)  # tấn
        h_pct = Fraction(rng.choice([80, 85, 90, 92, 95]), 1)
        m_al = (m_al2o3 / 102) * 2 * 27 * h_pct / 100
        flip_al = rng.choice([True, False])
        val_al = m_al if flip_al else (m_al * Fraction(100, 1) / h_pct)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Sản xuất nhôm bằng phương pháp điện phân nóng chảy Al₂O₃ – cryolite",
            content=(
                f"Trong công nghiệp, nhôm ({ce('Al')}) được sản xuất bằng phương pháp điện phân nóng chảy hỗn hợp {ce('Al2O3')} "
                f"và cryolite ({ce('Na3AlF6')}) với các điện cực than chì như sơ đồ dưới đây. "
                f"Xét một mẻ điện phân tiêu thụ ${fmt_tex(m_al2o3, 1)}$ tấn {ce('Al2O3')} nguyên chất với hiệu suất thu hồi nhôm đạt ${fmt_tex(h_pct, 0)}\\%$."
            ),
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Sơ đồ thùng điện phân nóng chảy hỗn hợp Al₂O₃ – cryolite.",
            statements=[
                (
                    f"Cryolite ({ce('Na3AlF6')}) giúp hạ nhiệt độ nóng chảy của hỗn hợp xuống khoảng $950^\\circ\\text{{C}}$, tăng độ dẫn điện và tạo lớp xỉ nổi bảo vệ nhôm lỏng.",
                    True,
                    f"{ce('Al2O3')} nguyên chất nóng chảy ở $\\approx 2050^\\circ\\text{{C}}$; thêm cryolite hạ nhiệt độ nóng chảy xuống $\\approx 950^\\circ\\text{{C}}$ và ngăn {ce('Al')} lỏng bị oxi hóa.",
                ),
                (
                    f"Tại cực âm (cathode) xảy ra quá trình oxi hóa ion {ce('O^{2-}')} tạo khí {ce('O2')}.",
                    False,
                    f"Tại cathode (cực âm) xảy ra quá trình khử ion {ce('Al^{3+}')}: {ce('Al^{3+} + 3e -> Al')}; còn {ce('O^{2-}')} bị oxi hóa tại anode.",
                ),
                (
                    f"Các điện cực anode bằng than chì bị tiêu hao dần do khí {ce('O2')} đốt cháy thành {ce('CO')}, {ce('CO2')} ở nhiệt độ cao nên cần thay thế định kì.",
                    True,
                    f"Ở $\\approx 950^\\circ\\text{{C}}$, carbon ở anode phản ứng với {ce('O2')} mới sinh tạo hỗn hợp khí {ce('CO')}, {ce('CO2')}.",
                ),
                (
                    f"Khối lượng nhôm ({ce('Al')}) thực tế thu được từ ${fmt_tex(m_al2o3, 1)}$ tấn {ce('Al2O3')} ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$ là ${fmt_tex(val_al, 2)}$ tấn.",
                    flip_al,
                    f"Theo {ce('2Al2O3 -> 4Al + 3O2')}, $m_{{\\text{{Al}}}} = \\frac{{{fmt_tex(m_al2o3, 1)}}}{{102}} \\cdot 54 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_al, 2)}$ tấn.",
                ),
            ],
        )
    elif sub == 1:
        # Điện phân dung dịch CuSO4 với điện cực trơ
        current = Fraction(rng.choice([193, 386, 579, 772, 965]), 100)  # A (bội của 1.93)
        t_s = rng.choice([1000, 1500, 2000, 2500, 3000])
        n_e = current * t_s / FARADAY
        n_cu = n_e / 2
        m_cu = n_cu * ATOMIC_MASS["Cu"]
        v_o2 = (n_e / 4) * V_M
        flip_ph = rng.choice([True, False])
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Điện phân dung dịch CuSO₄ bằng điện cực trơ graphite",
            content=(
                f"Tiến hành điện phân dung dịch {ce('CuSO4')} dư bằng hai điện cực trơ (than chì) với cường độ dòng điện không đổi "
                f"$I = {fmt_tex(current, 2)}\\text{{ A}}$ trong thời gian $t = {t_s}\\text{{ s}}$ "
                f"(hiệu suất dòng điện $100\\%$, $F = 96\\,500\\text{{ C/mol}}$, thể tích khí đo ở đkc)."
            ),
            statements=[
                (
                    f"Tại cathode (cực âm) xảy ra quá trình khử ion {ce('Cu^{2+}')}: {ce('Cu^{2+} + 2e -> Cu')}, tạo lớp đồng đỏ bám lên điện cực.",
                    True,
                    f"Ion {ce('Cu^{2+}')} có tính oxi hóa mạnh hơn {ce('H2O')} nên bị khử trước tại cathode.",
                ),
                (
                    f"Tại anode (cực dương) xảy ra quá trình oxi hóa nước tạo khí {ce('O2')} và ion {ce('H+')}, làm giảm $\\text{{pH}}$ của dung dịch sau điện phân."
                    if flip_ph
                    else f"Tại anode (cực dương) xảy ra quá trình oxi hóa nước tạo khí {ce('H2')} và ion {ce('OH-')}, làm tăng $\\text{{pH}}$ dung dịch.",
                    flip_ph,
                    f"Tại anode: {ce('2H2O -> O2 ^ + 4H+ + 4e')} tạo thêm {ce('H+')} (tạo {ce('H2SO4')}) nên $\\text{{pH}}$ dung dịch giảm.",
                ),
                (
                    f"Khối lượng kim loại {ce('Cu')} bám ở cathode là ${fmt_tex(m_cu, 2)}\\text{{ g}}$.",
                    True,
                    f"$n_e = \\frac{{{fmt_tex(current, 2)} \\cdot {t_s}}}{{96\\,500}} = {fmt_tex(n_e, 3)}\\text{{ mol}} \\Rightarrow m_{{\\text{{Cu}}}} = \\frac{{{fmt_tex(n_e, 3)}}}{{2}} \\cdot 64 = {fmt_tex(m_cu, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Thể tích khí {ce('O2')} thoát ra ở anode (đkc) là ${fmt_tex(v_o2 * 2, 3)}\\text{{ L}}$.",
                    False,
                    f"$n_{{\\text{{O}}_2}} = \\frac{{n_e}}{{4}} = {fmt_tex(n_e / 4, 4)}\\text{{ mol}} \\Rightarrow V_{{\\text{{O}}_2}} = {fmt_tex(v_o2, 3)}\\text{{ L}}$.",
                ),
            ],
        )
    else:
        # Điện phân dung dịch NaCl bão hòa có màng ngăn xốp
        current = Fraction(rng.choice([193, 386, 579, 965]), 100)
        t_s = rng.choice([2000, 2500, 4000, 5000])
        n_e = current * t_s / FARADAY
        v_cl2 = (n_e / 2) * V_M
        m_naoh = n_e * 40
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Điện phân dung dịch NaCl bão hòa có màng ngăn xốp trong công nghiệp chlorine – kiềm",
            content=(
                f"Trong công nghiệp hóa chất, quá trình điện phân dung dịch {ce('NaCl')} bão hòa có màng ngăn xốp giữa hai điện cực trơ "
                f"sản xuất đồng thời {ce('NaOH')}, {ce('Cl2')} và {ce('H2')}. Xét một thí nghiệm mô phỏng chạy dòng điện $I = {fmt_tex(current, 2)}\\text{{ A}}$ "
                f"trong $t = {t_s}\\text{{ s}}$ (hiệu suất $100\\%$, {ce('NaCl')} còn dư, $F = 96\\,500\\text{{ C/mol}}$)."
            ),
            statements=[
                (
                    f"Tại cathode (cực âm) thu được khí {ce('H2')} và dung dịch {ce('NaOH')}, còn tại anode (cực dương) thu được khí {ce('Cl2')}.",
                    True,
                    f"Cathode: {ce('2H2O + 2e -> H2 ^ + 2OH-')}; Anode: {ce('2Cl- -> Cl2 ^ + 2e')}.",
                ),
                (
                    f"Màng ngăn xốp có vai trò ngăn không cho khí {ce('Cl2')} tiếp xúc với dung dịch {ce('NaOH')} tạo thành nước Javel ({ce('NaClO')}).",
                    True,
                    f"Nếu bỏ màng ngăn, {ce('Cl2 + 2NaOH -> NaCl + NaClO + H2O')} sẽ làm mất sản phẩm {ce('NaOH')} và {ce('Cl2')}.",
                ),
                (
                    f"Thể tích khí {ce('Cl2')} thu được ở đkc ($24{{,}}79\\text{{ L/mol}}$) là ${fmt_tex(v_cl2 * 2, 3)}\\text{{ L}}$.",
                    False,
                    f"$n_e = \\frac{{{fmt_tex(current, 2)} \\cdot {t_s}}}{{96\\,500}} = {fmt_tex(n_e, 3)}\\text{{ mol}} \\Rightarrow n_{{\\text{{Cl}}_2}} = \\frac{{n_e}}{{2}} \\Rightarrow V = {fmt_tex(v_cl2, 3)}\\text{{ L}}$.",
                ),
                (
                    f"Khối lượng {ce('NaOH')} tạo thành trong dung dịch sau điện phân là ${fmt_tex(m_naoh / 2, 2)}\\text{{ g}}$.",
                    False,
                    f"$n_{{\\text{{NaOH}}}} = n_e = {fmt_tex(n_e, 3)}\\text{{ mol}} \\Rightarrow m_{{\\text{{NaOH}}}} = {fmt_tex(n_e, 3)} \\cdot 40 = {fmt_tex(m_naoh, 2)}\\text{{ g}}$.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 8 (Organic): Ester – Lipid (Xà phòng hóa .svg & MS ester .svg)
# ---------------------------------------------------------------------------
def _topic_ester_lipid(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        fats = [
            ("tristearin", "(C17H35COO)3C3H5", 890, "sodium stearate", "C17H35COONa", 306, "rắn"),
            ("tripalmitin", "(C15H31COO)3C3H5", 806, "sodium palmitate", "C15H31COONa", 278, "rắn"),
            ("triolein", "(C17H33COO)3C3H5", 884, "sodium oleate", "C17H33COONa", 304, "lỏng"),
        ]
        fname, fform, M_fat, sname, sform, M_salt, state = rng.choice(fats)
        m_fat_g = rng.choice([2, 3, 4, 5, 6])
        naoh_ml = m_fat_g * 2
        svg_name = f"saponif-{code}.svg"
        plot_saponification_lab(
            title=f"Thí nghiệm xà phòng hóa {fname} bằng dung dịch NaOH",
            reagent_label=f"{fname.capitalize()} + dd NaOH 40%",
            out_path=assets_dir / svg_name,
        )
        flip_state = rng.choice([True, False])
        s3_text = (
            f"Ở điều kiện thường, {fname} là chất {state} và không tan trong nước."
            if flip_state
            else f"Ở điều kiện thường, {fname} tan vô hạn trong nước tạo dung dịch đồng nhất."
        )
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Thí nghiệm xà phòng hóa chất béo {fname} trong phòng thí nghiệm",
            content=(
                f"Thực hiện thí nghiệm điều chế xà phòng như hình vẽ: cho ${m_fat_g}\\text{{ g}}$ chất béo {fname} "
                f"({ce(fform)}, $M = {M_fat}$) và ${naoh_ml}\\text{{ mL}}$ dung dịch {ce('NaOH')} $40\\%$ vào bát sứ, "
                f"đun sôi nhẹ và khuấy đều liên tục, thỉnh thoảng nhỏ thêm vài giọt nước cất. Sau khoảng $10$ phút, để nguội rồi rót thêm dung dịch {ce('NaCl')} bão hòa nóng."
            ),
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption=f"Bộ dụng cụ thực hành phản ứng xà phòng hóa {fname} bằng dung dịch NaOH.",
            statements=[
                (
                    f"Thêm dung dịch {ce('NaCl')} bão hòa nóng giúp giảm độ tan của muối {sname} ({ce(sform)}) và tăng khối lượng riêng lớp nước, làm xà phòng tách nổi lên trên.",
                    True,
                    f"Hiện tượng tách muối (salting out) nhờ dung dịch {ce('NaCl')} bão hòa giúp dễ dàng tách lớp muối xà phòng rắn nổi trên bề mặt.",
                ),
                (
                    "Trong suốt quá trình đun sôi, tuyệt đối không được nhỏ thêm nước cất vào bát sứ vì nước sẽ làm dừng phản ứng xà phòng hóa.",
                    False,
                    "Cần thỉnh thoảng bổ sung vài giọt nước cất để bù lượng nước bay hơi, giữ hỗn hợp không bị cạn khô để phản ứng thủy phân diễn ra liên tục.",
                ),
                (
                    s3_text,
                    flip_state,
                    f"Chất béo không tan trong nước, nhẹ hơn nước; ở nhiệt độ thường {fname} ở thể {state}.",
                ),
                (
                    f"Sản phẩm hữu cơ thu được sau xà phòng hóa {fname} gồm muối {sname} và ethylene glycol ({ce('C2H4(OH)2')}).",
                    False,
                    f"Chất béo là triester của acid béo với glycerol ({ce('C3H5(OH)3')}), không phải ethylene glycol.",
                ),
            ],
        )
    else:
        esters = [
            ("C3H6O2", 3, 6, 2, "methyl acetate", "CH3COOCH3", "sodium acetate", "CH3COONa", [(29, 25, None), (43, 100, "43"), (59, 18, None), (74, 34, "[M⁺] = 74")]),
            ("C4H8O2", 4, 8, 2, "ethyl acetate", "CH3COOC2H5", "sodium acetate", "CH3COONa", [(29, 30, None), (43, 100, "43"), (61, 22, None), (70, 18, None), (88, 35, "[M⁺] = 88")]),
            ("C4H8O2", 4, 8, 2, "methyl propanoate", "C2H5COOCH3", "sodium propanoate", "C2H5COONa", [(29, 65, None), (57, 100, "57"), (59, 32, None), (88, 28, "[M⁺] = 88")]),
            ("C5H10O2", 5, 10, 2, "propyl acetate", "CH3COOCH2CH2CH3", "sodium acetate", "CH3COONa", [(43, 100, "43"), (61, 35, None), (73, 28, None), (102, 24, "[M⁺] = 102")]),
            ("C5H10O2", 5, 10, 2, "ethyl propanoate", "C2H5COOC2H5", "sodium propanoate", "C2H5COONa", [(29, 85, None), (57, 100, "57"), (74, 20, None), (102, 22, "[M⁺] = 102")]),
            ("C6H12O2", 6, 12, 2, "butyl acetate", "CH3COOCH2CH2CH2CH3", "sodium acetate", "CH3COONa", [(43, 100, "43"), (56, 38, None), (73, 24, None), (116, 18, "[M⁺] = 116")]),
        ]
        formula, nC, nH, nO, name, struct, salt_name, salt_f, ms_peaks = esters[(exam_num + rng.randint(0, len(esters) - 1)) % len(esters)]
        M = molar_mass({"C": nC, "H": nH, "O": nO})
        pct_c = Fraction(12 * nC * 100, 1) / M
        pct_h = Fraction(nH * 100, 1) / M
        n_est = Fraction(rng.choice([5, 10, 15, 20, 25]), 100)  # mol
        m_est = n_est * M
        v_naoh_ml = n_est * 1000  # dd NaOH 1M
        svg_name = f"ester-ms-{code}.svg"
        plot_ms_spectrum(
            title="Phổ khối lượng (MS) của ester đơn chức X",
            peaks=ms_peaks,
            mz_max=int(M) + 12,
            molecular_ion_mz=int(M),
            out_path=assets_dir / svg_name,
        )
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Xác định công thức ester đơn chức từ phân tích nguyên tố và phổ khối lượng MS",
            content=(
                f"Phân tích nguyên tố ester no, đơn chức, mạch hở X cho thấy: "
                f"$\\%\\text{{C}} = {fmt_tex(pct_c, 2)}\\%$, $\\%\\text{{H}} = {fmt_tex(pct_h, 2)}\\%$, còn lại là oxygen. "
                f"Phổ khối lượng (MS) của X cho trong hình dưới đây. Biết khi thủy phân X trong dung dịch {ce('NaOH')} đun nóng thu được muối {salt_name} ({ce(salt_f)}) và một alcohol mạch không phân nhánh."
            ),
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Phổ khối lượng (MS) của ester đơn chức X với peak ion phân tử [M⁺].",
            statements=[
                (
                    f"Peak ion phân tử $[M^+]$ trên phổ MS cho biết phân tử khối của ester X bằng ${int(M)}\\text{{ amu}}$.",
                    True,
                    f"Peak có giá trị $m/z$ lớn nhất đặc trưng cho ion phân tử $[M^+]$ nằm tại $m/z = {int(M)}$.",
                ),
                (
                    f"Công thức phân tử của X là {ce(formula)} và công thức cấu tạo là {ce(struct)} ({name}).",
                    True,
                    f"Từ $M = {int(M)}$ và $\\%\\text{{C}}$, $\\%\\text{{H}}$ suy ra {ce(formula)}; thủy phân tạo {ce(salt_f)} và alcohol không nhánh nên X là {name} ({ce(struct)}).",
                ),
                (
                    f"Để thủy phân hoàn toàn ${fmt_tex(m_est, 2)}\\text{{ g}}$ X cần tối thiểu ${fmt_tex(v_naoh_ml * 2, 0)}\\text{{ mL}}$ dung dịch {ce('NaOH')} $1\\text{{ M}}$.",
                    False,
                    f"$n_X = \\frac{{{fmt_tex(m_est, 2)}}}{{{int(M)}}} = {fmt_tex(n_est, 2)}\\text{{ mol}}$. Vì X đơn chức nên $n_{{\\text{{NaOH}}}} = n_X \\Rightarrow V = {fmt_tex(v_naoh_ml, 0)}\\text{{ mL}}$.",
                ),
                (
                    f"Ester X có nhiệt độ sôi cao hơn hẳn carboxylic acid có cùng số nguyên tử carbon vì X tạo được liên kết hydrogen liên phân tử bền hơn.",
                    False,
                    "Ester không có nguyên tử H linh động gắn với O nên không tạo liên kết hydrogen giữa các phân tử, dẫn đến nhiệt độ sôi thấp hơn carboxylic acid tương ứng.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 9 (Organic): Carbohydrate (đường huyết, tráng bạc, tinh bột/cellulose)
# ---------------------------------------------------------------------------
def _topic_carbohydrate(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 2)) % 3
    if sub == 0:
        # Bài toán hàm lượng đường huyết g/L & mmol/L
        mmol_l = Fraction(rng.choice([40, 42, 45, 48, 50, 52, 54, 55, 60, 65]), 10)
        g_l = mmol_l * 180 / 1000
        mg_dl = g_l * 100
        flip_br = rng.choice([True, False])
        s3_text = (
            "Nước bromine có thể dùng để phân biệt glucose và fructose vì chỉ glucose làm mất màu nước bromine."
            if flip_br
            else "Cả glucose và fructose đều làm mất màu nước bromine ở nhiệt độ thường do cùng có nhóm chức aldehyde."
        )
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Cấu tạo, tính chất của glucose và chỉ số đường huyết trong y học",
            content=(
                f"Glucose ({ce('C6H12O6')}, $M = 180$) là nguồn cung cấp năng lượng chính cho tế bào. "
                f"Nồng độ glucose trong máu lúc đói của người trưởng thành khỏe mạnh thường nằm trong khoảng $3{{,}}9 - 5{{,}}6\\text{{ mmol/L}}$. "
                f"Xét mẫu xét nghiệm máu lúc đói của một người có nồng độ glucose là ${fmt_tex(mmol_l, 1)}\\text{{ mmol/L}}$."
            ),
            statements=[
                (
                    f"Trong dung dịch nước, glucose chỉ tồn tại hoàn toàn ở dạng mạch hở và không có dạng mạch vòng $6$ cạnh.",
                    False,
                    "Trong dung dịch, glucose tồn tại chủ yếu ở dạng mạch vòng 6 cạnh ($\\alpha$-glucose, $\\beta$-glucose) cân bằng với một phần nhỏ dạng mạch hở chứa nhóm $-\\text{CHO}$.",
                ),
                (
                    f"Nồng độ glucose trong mẫu máu trên tính theo đơn vị $\\text{{g/L}}$ là ${fmt_tex(g_l, 3)}\\text{{ g/L}}$ (tương đương ${fmt_tex(mg_dl, 1)}\\text{{ mg/dL}}$).",
                    True,
                    f"$C = {fmt_tex(mmol_l, 1)} \\times 10^{{-3}} \\cdot 180 = {fmt_tex(g_l, 3)}\\text{{ g/L}} = {fmt_tex(mg_dl, 1)}\\text{{ mg/dL}}$.",
                ),
                (
                    s3_text,
                    flip_br,
                    "Glucose có nhóm $-\\text{CHO}$ nên làm mất màu nước bromine, còn fructose (ketone) không phản ứng với nước bromine.",
                ),
                (
                    f"Glucose không hòa tan được kết tủa {ce('Cu(OH)2')} ở nhiệt độ thường do không có các nhóm {ce('-OH')} liền kề.",
                    False,
                    f"Glucose có $5$ nhóm {ce('-OH')} liền kề nên hòa tan tốt {ce('Cu(OH)2')} ở nhiệt độ thường tạo dung dịch phức màu xanh lam.",
                ),
            ],
        )
    elif sub == 1:
        # Thí nghiệm tráng bạc glucose với thuốc thử Tollens
        m_glu = Fraction(rng.choice([9, 18, 27, 36, 45, 54, 72, 90]), 10)  # g
        h_pct = Fraction(rng.choice([75, 80, 85, 90, 95]), 1)
        n_glu = m_glu / 180
        m_ag = n_glu * 2 * 108 * h_pct / 100
        flip_ag = rng.choice([True, False])
        val_ag = m_ag if flip_ag else (m_ag / 2)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Thí nghiệm phản ứng tráng bạc của glucose với thuốc thử Tollens",
            content=(
                f"Trong công nghiệp sản xuất gương soi và ruột phích, dung dịch glucose được đun nóng nhẹ với lượng dư thuốc thử Tollens "
                f"({ce('[Ag(NH3)2]OH')}). Tiến hành tráng bạc từ ${fmt_tex(m_glu, 1)}\\text{{ g}}$ glucose tinh khiết với hiệu suất phản ứng đạt ${fmt_tex(h_pct, 0)}\\%$."
            ),
            statements=[
                (
                    f"Trong phản ứng với thuốc thử Tollens, glucose đóng vai trò chất khử và bị oxi hóa thành ammonium gluconate.",
                    True,
                    f"Nhóm {ce('-CHO')} bị oxi hóa thành {ce('-COONH4')}, còn {ce('[Ag(NH3)2]+')} bị khử thành kim loại {ce('Ag')}.",
                ),
                (
                    f"Khối lượng bạc kim loại ({ce('Ag')}) bám lên bề mặt thủy tinh là ${fmt_tex(val_ag, 3)}\\text{{ g}}$.",
                    flip_ag,
                    f"$n_{{\\text{{glucose}}}} = \\frac{{{fmt_tex(m_glu, 1)}}}{{180}} = {fmt_tex(n_glu, 3)}\\text{{ mol}} \\Rightarrow m_{{\\text{{Ag}}}} = 2 \\cdot {fmt_tex(n_glu, 3)} \\cdot 108 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_ag, 3)}\\text{{ g}}$.",
                ),
                (
                    f"Trong môi trường kiềm của thuốc thử Tollens, fructose cũng chuyển hóa một phần thành glucose nên vẫn cho phản ứng tráng bạc.",
                    True,
                    "Fructose chuyển hóa cân bằng thành glucose trong môi trường base nên tạo kết tủa bạc với thuốc thử Tollens.",
                ),
                (
                    f"Saccharose ({ce('C12H22O11')}) cũng trực tiếp tham gia phản ứng tráng bạc với thuốc thử Tollens mà không cần thủy phân.",
                    False,
                    "Saccharose không còn nhóm $-\\text{OH}$ hemiacetal tự do nên không mở vòng tạo nhóm aldehyde và không tráng bạc trực tiếp.",
                ),
            ],
        )
    else:
        # Tinh bột, cellulose & phản ứng thủy phân / điều chế cellulose trinitrate
        m_cell = Fraction(rng.choice([162, 243, 324, 405, 486]), 10)  # kg cellulose
        h_pct = Fraction(rng.choice([80, 90]), 1)
        # [C6H7O2(OH)3]n + 3n HNO3 -> [C6H7O2(ONO2)3]n + 3n H2O (M_unit = 162 -> 297)
        m_nitro = (m_cell / 162) * 297 * h_pct / 100
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Cấu trúc polysaccharide của tinh bột, cellulose và phản ứng ester hóa cellulose",
            content=(
                f"Tinh bột và cellulose đều là polysaccharide có công thức chung {ce('(C6H10O5)_n')}. "
                f"Trong công nghiệp sản xuất thuốc súng không khói, người ta cho ${fmt_tex(m_cell, 1)}\\text{{ kg}}$ cellulose "
                f"(từ bông tinh khiết) phản ứng với {ce('HNO3')} đặc (xúc tác {ce('H2SO4')} đặc) tạo cellulose trinitrate ({ce('[C6H7O2(ONO2)3]_n')}, $M_{{\\text{{mắt xích}}}} = 297$) với hiệu suất ${fmt_tex(h_pct, 0)}\\%$."
            ),
            statements=[
                (
                    "Amylose trong tinh bột gồm các đơn vị $\\alpha$-glucose liên kết $\\alpha$-1,4-glycoside tạo mạch không phân nhánh xoắn lò xo; cellulose gồm các đơn vị $\\beta$-glucose liên kết $\\beta$-1,4-glycoside.",
                    True,
                    "Sự khác biệt về đồng phân $\\alpha$/$\\beta$-glucose quyết định cấu hình xoắn của tinh bột và mạch duỗi thẳng bền chắc của cellulose.",
                ),
                (
                    f"Hồ tinh bột phản ứng với dung dịch iodine ({ce('I2')}) tạo màu xanh tím đặc trưng; màu mất khi đun nóng và xuất hiện lại khi để nguội.",
                    True,
                    f"Mạch xoắn amylose hấp phụ phân tử {ce('I2')} tạo hợp chất màu xanh tím.",
                ),
                (
                    "Tinh bột và cellulose là hai đồng phân cấu tạo của nhau vì có cùng công thức viết gọn $(C_6H_{10}O_5)_n$.",
                    False,
                    "Hệ số $n$ của tinh bột và cellulose rất khác nhau nên chúng không cùng công thức phân tử và không phải đồng phân của nhau.",
                ),
                (
                    f"Khối lượng cellulose trinitrate thu được từ ${fmt_tex(m_cell, 1)}\\text{{ kg}}$ cellulose ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$ là ${fmt_tex(m_nitro / 2, 2)}\\text{{ kg}}$.",
                    False,
                    f"$n_{{\\text{{mắt xích}}}} = \\frac{{{fmt_tex(m_cell, 1)}}}{{162}}\\text{{ kmol}} \\Rightarrow m_{{\\text{{sản phẩm}}}} = \\frac{{{fmt_tex(m_cell, 1)}}}{{162}} \\cdot 297 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_nitro, 2)}\\text{{ kg}}$.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 10 (Organic): Amine (arylamine / alkylamine, Br2, điều chế, tính base)
# ---------------------------------------------------------------------------
def _topic_amine(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        # Aniline + nước Br2 / HCl + so sánh tính base với alkylamine
        alk_name, alk_f = rng.choice([
            ("methylamine", "CH3NH2"),
            ("ethylamine", "C2H5NH2"),
            ("dimethylamine", "(CH3)2NH"),
            ("propylamine", "CH3CH2CH2NH2"),
        ])
        n_ani = Fraction(rng.choice([2, 3, 4, 5, 6, 8, 10]), 100)  # mol
        m_ani = n_ani * 93
        m_ppt = n_ani * 330  # C6H2Br3NH2
        flip_ppt = rng.choice([True, False])
        val_ppt = m_ppt if flip_ppt else (n_ani * 172)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"So sánh tính base của {alk_name}, aniline và phản ứng của aniline với nước bromine",
            content=(
                f"Xét hai amine tiêu biểu: {alk_name} ({ce(alk_f)}) và aniline ({ce('C6H5NH2')}, $M = 93$). "
                f"Trong một thí nghiệm, cho ${fmt_tex(m_ani, 2)}\\text{{ g}}$ aniline tác dụng hoàn toàn với lượng dư nước bromine "
                f"thu được kết tủa trắng 2,4,6-tribromoaniline ({ce('C6H2Br3NH2')}, $M = 330$)."
            ),
            statements=[
                (
                    f"Lực base trong dung dịch nước tăng theo thứ tự: {ce('C6H5NH2')} < {ce('NH3')} < {ce(alk_f)}.",
                    True,
                    "Nhóm alkyl đẩy electron làm tăng mật độ electron trên N (tăng tính base), còn vòng phenyl hút electron làm giảm mạnh tính base của aniline.",
                ),
                (
                    f"Dung dịch aniline trong nước làm giấy quỳ tím chuyển màu xanh đậm tương tự dung dịch {alk_name}.",
                    False,
                    "Aniline có tính base rất yếu nên không làm đổi màu giấy quỳ tím, còn alkylamine làm quỳ tím hóa xanh.",
                ),
                (
                    f"Khối lượng kết tủa trắng 2,4,6-tribromoaniline thu được từ ${fmt_tex(m_ani, 2)}\\text{{ g}}$ aniline là ${fmt_tex(val_ppt, 2)}\\text{{ g}}$.",
                    flip_ppt,
                    f"$n_{{\\text{{aniline}}}} = \\frac{{{fmt_tex(m_ani, 2)}}}{{93}} = {fmt_tex(n_ani, 2)}\\text{{ mol}} \\Rightarrow m_{{\\text{{kết tủa}}}} = {fmt_tex(n_ani, 2)} \\cdot 330 = {fmt_tex(m_ppt, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Để rửa sạch ống nghiệm dính aniline, có thể tráng bằng dung dịch {ce('HCl')} loãng rồi rửa lại với nước sạch.",
                    True,
                    f"Aniline ít tan trong nước nhưng phản ứng với {ce('HCl')} tạo muối {ce('C6H5NH3Cl')} tan tốt trong nước.",
                ),
            ],
        )
    else:
        # Điều chế aniline từ nitrobenzene (Fe + HCl) & phản ứng với HNO2 / HCl
        m_nitro = Fraction(rng.choice([123, 246, 369, 492, 615]), 10)  # g C6H5NO2 (M=123)
        h_pct = Fraction(rng.choice([70, 75, 80, 85, 90]), 1)
        n_nitro = m_nitro / 123
        m_ani = n_nitro * 93 * h_pct / 100
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Sơ đồ điều chế aniline từ benzene và tính chất của arylamine bậc một",
            content=(
                f"Trong công nghiệp hóa dược và phẩm nhuộm, aniline ({ce('C6H5NH2')}, $M = 93$) được tổng hợp theo sơ đồ: "
                f"{ce('C6H6 ->[HNO3/H2SO4] C6H5NO2 ->[Fe/HCl] C6H5NH3Cl ->[NaOH] C6H5NH2')}. "
                f"Thực hiện khử ${fmt_tex(m_nitro, 1)}\\text{{ g}}$ nitrobenzene ({ce('C6H5NO2')}, $M = 123$) với hiệu suất tổng thể đạt ${fmt_tex(h_pct, 0)}\\%$."
            ),
            statements=[
                (
                    f"Aniline là arylamine bậc một vì có một nhóm {ce('-NH2')} gắn trực tiếp vào nguyên tử carbon của vòng benzene.",
                    True,
                    f"Công thức {ce('C6H5NH2')} có $1$ nguyên tử H của {ce('NH3')} bị thay thế bởi gốc phenyl nên là amine bậc một.",
                ),
                (
                    f"Khối lượng aniline thu được từ ${fmt_tex(m_nitro, 1)}\\text{{ g}}$ nitrobenzene ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$ là ${fmt_tex(m_ani * Fraction(100, 1) / h_pct, 2)}\\text{{ g}}$.",
                    False,
                    f"$n_{{\\text{{C}}_6\\text{{H}}_5\\text{{NO}}_2}} = {fmt_tex(n_nitro, 1)}\\text{{ mol}} \\Rightarrow m_{{\\text{{aniline}}}} = {fmt_tex(n_nitro, 1)} \\cdot 93 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_ani, 2)}\\text{{ g}}$ (giá trị nêu trên chưa nhân hiệu suất).",
                ),
                (
                    f"Khi cho aniline tác dụng với hỗn hợp {ce('NaNO2')} và {ce('HCl')} ở nhiệt độ thấp ($0 - 5^\\circ\\text{{C}}$) thu được muối diazonium ({ce('[C6H5N2]+Cl-')}).",
                    True,
                    "Arylamine bậc một phản ứng với nitrous acid ($\\ce{HNO2}$) ở $0 - 5^\\circ\\text{C}$ tạo muối diazonium dùng tổng hợp phẩm nhuộm azo.",
                ),
                (
                    f"Ở giai đoạn cuối của sơ đồ điều chế, thêm dung dịch {ce('NaOH')} nhằm mục đích hòa tan hoàn toàn aniline thành muối tan.",
                    False,
                    f"Dung dịch {ce('NaOH')} dùng để trung hòa muối {ce('C6H5NH3Cl')} và đẩy base yếu hơn là {ce('C6H5NH2')} tách ra khỏi dung dịch.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 11 (Organic): Amino acid – Peptide – Protein – Enzyme
# ---------------------------------------------------------------------------
def _topic_amino_peptide_protein(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        # Peptide (tripeptide / tetrapeptide) + thủy phân NaOH / HCl + biuret
        aa_mass = {"Gly": 75, "Ala": 89, "Val": 117}
        peptides = [
            ("Gly-Ala-Val", ["Gly", "Ala", "Val"]),
            ("Ala-Gly-Val", ["Ala", "Gly", "Val"]),
            ("Gly-Gly-Ala", ["Gly", "Gly", "Ala"]),
            ("Ala-Ala-Val", ["Ala", "Ala", "Val"]),
            ("Val-Ala-Gly", ["Val", "Ala", "Gly"]),
            ("Gly-Ala-Gly-Val", ["Gly", "Ala", "Gly", "Val"]),
        ]
        pep_name, residues = rng.choice(peptides)
        k = len(residues)
        m_pep = sum(aa_mass[r] for r in residues) - (k - 1) * 18
        n_pep = Fraction(rng.choice([5, 10, 15, 20, 25, 30]), 100)  # mol
        mass_pep = n_pep * m_pep
        mode_reag = rng.choice(["NaOH", "HCl"])
        if mode_reag == "NaOH":
            # Pep + k NaOH -> Salt + 1 H2O
            m_salt = n_pep * (m_pep + k * 40 - 18)
            reag_desc = f"dung dịch {ce('NaOH')} vừa đủ, đun nóng"
            salt_exp = f"Bảo toàn khối lượng cho {ce('X + ' + str(k) + 'NaOH -> Muối + H2O')}: $m_{{\\text{{muối}}}} = {fmt_tex(mass_pep, 2)} + {k} \\cdot {fmt_tex(n_pep, 2)} \\cdot 40 - {fmt_tex(n_pep, 2)} \\cdot 18 = {fmt_tex(m_salt, 2)}\\text{{ g}}$."
        else:
            # Pep + (k-1) H2O + k HCl -> Salt
            m_salt = n_pep * (m_pep + (k - 1) * 18 + k * Fraction(73, 2))
            reag_desc = f"dung dịch {ce('HCl')} dư, đun nóng"
            salt_exp = f"Bảo toàn khối lượng cho {ce('X + ' + str(k - 1) + 'H2O + ' + str(k) + 'HCl -> Muối')}: $m_{{\\text{{muối}}}} = {fmt_tex(mass_pep, 2)} + {k - 1} \\cdot {fmt_tex(n_pep, 2)} \\cdot 18 + {k} \\cdot {fmt_tex(n_pep, 2)} \\cdot 36{{,}}5 = {fmt_tex(m_salt, 2)}\\text{{ g}}$."
        flip_n = rng.choice([True, False])
        wrong_mol = n_pep * (k - 1)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Cấu tạo peptide {pep_name}, phản ứng màu biuret và thủy phân hoàn toàn",
            content=(
                f"Xét peptide mạch hở X có công thức cấu tạo {ce(pep_name)} "
                f"(cho $M_{{\\text{{Gly}}}} = 75$, $M_{{\\text{{Ala}}}} = 89$, $M_{{\\text{{Val}}}} = 117$). "
                f"Thủy phân hoàn toàn ${fmt_tex(mass_pep, 2)}\\text{{ g}}$ X trong {reag_desc}, cô cạn cẩn thận thu được hỗn hợp muối khan."
            ),
            statements=[
                (
                    f"Phân tử {ce(pep_name)} chứa ${k}$ liên kết peptide ({ce('-CO-NH-')}), có amino acid đầu N là {residues[-1]} và đầu C là {residues[0]}.",
                    False,
                    f"Peptide tạo từ ${k}$ gốc $\\alpha$-amino acid chỉ chứa ${k - 1}$ liên kết peptide; đầu N ở bên trái ({residues[0]}) và đầu C ở bên phải ({residues[-1]}).",
                ),
                (
                    f"Dung dịch của {ce(pep_name)} tác dụng với {ce('Cu(OH)2')} trong môi trường kiềm tạo phức màu tím đặc trưng (phản ứng màu biuret).",
                    True,
                    "Peptide có từ $2$ liên kết peptide trở lên (từ tripeptide trở lên) đều cho phản ứng màu biuret tạo phức màu tím.",
                ),
                (
                    f"Tổng khối lượng muối khan thu được sau thủy phân hoàn toàn ${fmt_tex(mass_pep, 2)}\\text{{ g}}$ X là ${fmt_tex(m_salt, 2)}\\text{{ g}}$.",
                    True,
                    f"$M_X = {m_pep} \\Rightarrow n_X = {fmt_tex(n_pep, 2)}\\text{{ mol}}$. {salt_exp}",
                ),
                (
                    f"Số mol {ce(mode_reag)} đã phản ứng với ${fmt_tex(mass_pep, 2)}\\text{{ g}}$ X là ${fmt_tex(n_pep * k if flip_n else wrong_mol, 2)}\\text{{ mol}}$.",
                    flip_n,
                    f"Do mỗi gốc Gly, Ala, Val có đúng $1$ nhóm {ce('-NH2')} và $1$ nhóm {ce('-COOH')} nên $n_{{\\text{{{mode_reag}}}}} = {k} n_X = {fmt_tex(n_pep * k, 2)}\\text{{ mol}}$.",
                ),
            ],
        )
    else:
        # Amino acid điện di theo pI + Đông tụ protein & Enzyme (papain, bromelain)
        enz_name, fruit, target = rng.choice([
            ("papain", "nhựa quả đu đủ xanh", "thủy phân protein giúp làm mềm thịt nhanh hơn khi nấu"),
            ("bromelain", "quả dứa (thơm)", "thủy phân liên kết peptide trong protein làm mềm thịt"),
            ("amylase", "nước bọt", "xúc tác thủy phân tinh bột thành maltose và dextrin"),
        ])
        ph_buf = rng.choice(["6{,}0", "5{,}97", "6{,}1"])
        flip_enz = rng.choice([True, False])
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Tính chất điện di của amino acid, sự đông tụ protein và enzyme {enz_name}",
            content=(
                f"Xét ba $\\alpha$-amino acid phổ biến: glycine (Gly, $pI \\approx 6{{,}}0$), lysine (Lys, $pI \\approx 9{{,}}7$) "
                f"và glutamic acid (Glu, $pI \\approx 3{{,}}2$). Trong thực tiễn chế biến thực phẩm, hiện tượng đông tụ protein "
                f"và hoạt tính xúc tác của enzyme {enz_name} (có trong {fruit}) được ứng dụng rất rộng rãi "
                f"(khảo sát điện di ở đệm $\\text{{pH}} = {ph_buf}$)."
            ),
            statements=[
                (
                    f"Trong điện trường ở dung dịch đệm $\\text{{pH}} = {ph_buf}$, ion của Lys di chuyển về cực âm (cathode), ion của Glu di chuyển về cực dương (anode), còn Gly hầu như đứng yên.",
                    True,
                    f"Ở $\\text{{pH}} \\approx 6{{,}}0$: Lys ($pI = 9{{,}}7 > 6{{,}}0$) tích điện dương về cực âm; Glu ($pI = 3{{,}}2 < 6{{,}}0$) tích điện âm về cực dương; Gly ($pI \\approx 6{{,}}0$) trung hòa điện.",
                ),
                (
                    f"Enzyme {enz_name} có trong {fruit} có bản chất chủ yếu là protein, giúp {target}.",
                    True,
                    f"Hầu hết enzyme có bản chất protein và có tính chọn lọc rất cao với cơ chất đặc hiệu.",
                ),
                (
                    f"Khi đun nóng ở nhiệt độ quá cao ($> 90^\\circ\\text{{C}}$) trong thời gian dài, enzyme {enz_name} bị biến tính và mất hoạt tính xúc tác."
                    if flip_enz
                    else f"Khi đun sôi kéo dài ở $100^\\circ\\text{{C}}$, tốc độ xúc tác của enzyme {enz_name} tăng gấp nhiều lần vì protein bền vững ở mọi nhiệt độ.",
                    flip_enz,
                    "Nhiệt độ quá cao làm đông tụ và biến tính cấu trúc không gian của protein enzyme, dẫn đến mất hoạt tính xúc tác.",
                ),
                (
                    "Mọi loại protein hình cầu (albumin) và protein hình sợi (keratin trong tóc, móng) đều dễ dàng hòa tan trong nước lạnh tạo dung dịch keo.",
                    False,
                    "Protein hình cầu như albumin tan trong nước tạo dung dịch keo, còn protein hình sợi (keratin, fibroin, myosin) không tan trong nước.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 12 (Organic): Polymer (chất dẻo, tơ, cao su, hệ số n, rác thải nhựa)
# ---------------------------------------------------------------------------
def _topic_polymer(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        # Tính hệ số polymer hóa n cho PE / PVC / PMMA / PS / PP / Nylon-6
        pols = [
            ("PE", "polyethylene", "(-CH2-CH2-)_n", Fraction(28), "ethylene", "CH2=CH2", "trùng hợp"),
            ("PVC", "poly(vinyl chloride)", "(-CH2-CHCl-)_n", Fraction(125, 2), "vinyl chloride", "CH2=CHCl", "trùng hợp"),
            ("PP", "polypropylene", "(-CH2-CH(CH3)-)_n", Fraction(42), "propylene", "CH2=CH-CH3", "trùng hợp"),
            ("PMMA", "poly(methyl methacrylate)", "(-CH2-C(CH3)(COOCH3)-)_n", Fraction(100), "methyl methacrylate", "CH2=C(CH3)COOCH3", "trùng hợp"),
            ("PS", "polystyrene", "(-CH2-CH(C6H5)-)_n", Fraction(104), "styrene", "CH2=CH-C6H5", "trùng hợp"),
            ("nylon-6", "tơ capron", "(-NH-(CH2)5-CO-)_n", Fraction(113), "$\\varepsilon$-aminocaproic acid", "H2N-(CH2)5-COOH", "trùng ngưng"),
        ]
        abbr, full_name, unit_f, m_unit, mon_name, mon_f, rxn_type = rng.choice(pols)
        n_pol = rng.choice([1200, 1600, 2000, 2400, 2500, 3000, 3200, 4000])
        M_avg = int(n_pol * m_unit)
        M_avg_tex = f"{M_avg:,}".replace(",", "\\,")
        flip_n = rng.choice([True, False])
        val_n = n_pol if flip_n else (n_pol // 2)
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Cấu tạo, hệ số polymer hóa của {abbr} và phân loại vật liệu polymer",
            content=(
                f"Một mẫu vật liệu polymer {full_name} ({abbr}, công thức {ce(unit_f)}) có phân tử khối trung bình là "
                f"${M_avg_tex}\\text{{ amu}}$. Trong công nghiệp vật liệu, bên cạnh chất dẻo nhiệt dẻo còn có nhựa nhiệt rắn "
                f"poly(phenol-formaldehyde) (PPF) và cao su lưu hóa."
            ),
            statements=[
                (
                    f"Hệ số polymer hóa trung bình $n$ của mẫu {abbr} trên bằng ${val_n}$.",
                    flip_n,
                    f"Phân tử khối một mắt xích là ${fmt_tex(m_unit, 1)}\\text{{ amu}}$, nên $n = \\frac{{{M_avg}}}{{{fmt_tex(m_unit, 1)}}} = {n_pol}$.",
                ),
                (
                    f"Vật liệu {abbr} có thể được điều chế bằng phản ứng {rxn_type} từ monomer {mon_name} ({ce(mon_f)}).",
                    True,
                    f"{full_name.capitalize()} được tổng hợp theo phương pháp {rxn_type} từ monomer tương ứng {ce(mon_f)}.",
                ),
                (
                    f"Quá trình lưu hóa cao su tạo các cầu nối disulfide ({ce('-S-S-')}) nối các mạch polymer thành mạng lưới không gian (phản ứng tăng mạch).",
                    True,
                    "Cầu nối $-\\text{S}-\\text{S}-$ giúp cao su lưu hóa đàn hồi tốt hơn, bền nhiệt và khó mài mòn hơn cao su thường.",
                ),
                (
                    "Nhựa nhiệt rắn PPF (bakelite) có cấu trúc mạch không phân nhánh nên dễ dàng nấu chảy tái chế nhiều lần.",
                    False,
                    "PPF nhiệt rắn có cấu trúc mạng không gian nên không nóng chảy và không thể tái chế bằng phương pháp nấu chảy.",
                ),
            ],
        )
    else:
        # Phân loại tơ sợi, cao su tổng hợp & xử lí rác thải nhựa
        fiber_pairs = [
            ("tơ viscose", "tơ cellulose acetate", "tơ bán tổng hợp (tơ nhân tạo)"),
            ("tơ nylon-6,6", "tơ nitron (olon)", "tơ tổng hợp"),
            ("tơ tằm", "bông (cellulose)", "tơ thiên nhiên"),
        ]
        f1, f2, fcat = rng.choice(fiber_pairs)
        rubber, r_mon = rng.choice([
            ("cao su buna (polybutadiene)", "buta-1,3-diene"),
            ("cao su buna-S", "buta-1,3-diene và styrene"),
            ("cao su buna-N", "buta-1,3-diene và acrylonitrile"),
            ("cao su isoprene", "2-methylbuta-1,3-diene"),
        ])
        flip_pvc = rng.choice([True, False])
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Phân loại tơ sợi, tổng hợp {rubber} và vấn đề rác thải nhựa",
            content=(
                f"Xét các vật liệu polymer phổ biến trong đời sống: {f1}, {f2}, {rubber}, tơ nylon-6,6 và chất dẻo PVC ({ce('(-CH2-CHCl-)_n')}). "
                f"Việc phân loại nguồn gốc, cơ chế tổng hợp và xử lí rác thải nhựa đúng cách có ý nghĩa lớn đối với bảo vệ môi trường."
            ),
            statements=[
                (
                    f"Cả {f1} và {f2} đều thuộc nhóm {fcat}.",
                    True,
                    f"Theo nguồn gốc tổng hợp, {f1} và {f2} cùng được xếp vào nhóm {fcat}.",
                ),
                (
                    f"Quá trình sản xuất {rubber} từ {r_mon} thuộc loại phản ứng trùng ngưng có giải phóng phân tử nước.",
                    False,
                    f"Monomer {r_mon} đều chứa liên kết đôi $\\text{{C=C}}$ nên tham gia phản ứng trùng hợp / đồng trùng hợp (không giải phóng phân tử nhỏ).",
                ),
                (
                    "Tơ nylon-6,6 thuộc loại tơ polyester, được tổng hợp bằng phản ứng trùng hợp ethylene glycol.",
                    False,
                    "Tơ nylon-6,6 thuộc loại tơ polyamide, tổng hợp bằng phản ứng đồng trùng ngưng hexamethylenediamine và adipic acid.",
                ),
                (
                    "Đốt rác thải nhựa PVC ở nhiệt độ thấp ngoài trời sinh ra khí độc $\\ce{HCl}$ và dioxin gây ô nhiễm môi trường nghiêm trọng."
                    if flip_pvc
                    else "Đốt rác thải nhựa PVC ở nhiệt độ thấp ngoài trời chỉ tạo $\\ce{CO2}$ và hơi nước nên là giải pháp xử lí an toàn nhất.",
                    flip_pvc,
                    "PVC chứa hàm lượng chlorine lớn (~56,8%) nên đốt không kiểm soát phát thải khí độc $\\ce{HCl}$ và dioxin.",
                ),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 13 (General Chem 11): Cân bằng hóa học (Le Chatelier, Kc) & pH dung dịch
# ---------------------------------------------------------------------------
def _topic_equilibrium_ph(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 1)) % 2
    if sub == 0:
        # Cân bằng hóa học & biểu thức Kc
        eq_cases = [
            ("N2(g) + 3H2(g) <=> 2NH3(g)", -91.8, "tỏa nhiệt", 4, 2, "\\dfrac{[\\ce{NH3}]^2}{[\\ce{N2}][\\ce{H2}]^3}", "thuận", "giảm"),
            ("2SO2(g) + O2(g) <=> 2SO3(g)", -197.8, "tỏa nhiệt", 3, 2, "\\dfrac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}", "thuận", "giảm"),
            ("2NO2(g) <=> N2O4(g)", -57.2, "tỏa nhiệt", 2, 1, "\\dfrac{[\\ce{N2O4}]}{[\\ce{NO2}]^2}", "thuận", "giảm"),
            ("C(s) + H2O(g) <=> CO(g) + H2(g)", +131.3, "thu nhiệt", 1, 2, "\\dfrac{[\\ce{CO}][\\ce{H2}]}{[\\ce{H2O}]}", "nghịch", "tăng"),
        ]
        rxn, dh, heat_type, n_lhs, n_rhs, kc_tex, p_shift, t_shift_label = rng.choice(eq_cases)
        temp_c = rng.choice([350, 400, 450, 500, 600])
        is_exo = dh < 0
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title="Cân bằng hóa học, hằng số cân bằng Kc và nguyên lí Le Chatelier",
            content=(
                f"Xét hệ cân bằng hóa học thuận nghịch trong bình kín ở nhiệt độ khoảng ${temp_c}^\\circ\\text{{C}}$:\n"
                f"$$\\ce{{{rxn}}} \\qquad \\Delta_r H^\\circ_{{298}} = {fmt_signed_tex(dh, 1)}\\text{{ kJ}}$$"
            ),
            statements=[
                (
                    f"Phản ứng thuận là phản ứng {heat_type} vì $\\Delta_r H^\\circ_{{298}} {'<' if is_exo else '>'} 0$.",
                    True,
                    f"Phản ứng có $\\Delta_r H^\\circ_{{298}} = {fmt_signed_tex(dh, 1)}\\text{{ kJ}}$ nên chiều thuận {heat_type}.",
                ),
                (
                    f"Biểu thức hằng số cân bằng nồng độ của hệ phản ứng trên là $K_C = {kc_tex}$.",
                    True,
                    "Hằng số $K_C$ bằng tích nồng độ sản phẩm chia tích nồng độ chất đầu (chất rắn nguyên chất không xuất hiện trong biểu thức $K_C$).",
                ),
                (
                    f"Khi giảm áp suất chung của hệ ở nhiệt độ không đổi, cân bằng luôn chuyển dịch theo chiều {p_shift}.",
                    False,
                    f"Tổng số mol khí vế trái là ${n_lhs}$, vế phải là ${n_rhs}$; tăng áp suất (không phải giảm áp suất) mới làm cân bằng chuyển dịch theo chiều {p_shift}.",
                ),
                (
                    f"Thêm chất xúc tác thích hợp vào hệ sẽ làm tăng mạnh giá trị hằng số cân bằng $K_C$ và làm cân bằng chuyển dịch hẳn sang chiều thuận.",
                    False,
                    "Chất xúc tác làm tăng tốc độ phản ứng thuận và nghịch như nhau, không làm thay đổi $K_C$ và không làm chuyển dịch cân bằng.",
                ),
            ],
        )
    else:
        # pH dung dịch acid / base mạnh, pha loãng & trung hòa
        is_acid = rng.choice([True, False])
        exp_c = rng.choice([2, 3])  # 0.01 M hoặc 0.001 M
        c_val = Fraction(1, 10 ** exp_c)
        v_ml = rng.choice([100, 150, 200, 250, 300, 400, 500])
        if is_acid:
            sol_f = rng.choice(["HCl", "HNO3"])
            ph0 = exp_c
            ph_dil = exp_c + 1
            reag_f = "NaOH"
            c_reag = c_val * 2
            v_reag = v_ml // 2
            flip_dil = rng.choice([True, False])
            s2_text = (
                f"Khi pha loãng dung dịch trên bằng nước cất để thể tích tăng gấp $10$ lần, $\\text{{pH}}$ tăng thêm $1$ đơn vị lên ${ph_dil}{{,}}0$."
                if flip_dil
                else f"Khi pha loãng dung dịch trên bằng nước cất để thể tích tăng gấp $10$ lần, $\\text{{pH}}$ giảm đi $1$ đơn vị còn ${ph0 - 1}{{,}}0$."
            )
            s2_exp = f"Pha loãng $10$ lần làm $[\\text{{H}}^+]$ giảm $10$ lần nên $\\text{{pH}}$ tăng từ ${ph0}{{,}}0$ lên ${ph_dil}{{,}}0$."
            s4_text = f"Dung dịch muối {ce('NH4Cl')} có $\\text{{pH}} > 7$ do ion {ce('NH4+')} nhận proton từ nước."
            s4_exp = f"Ion {ce('NH4+')} nhường proton cho nước ({ce('NH4+ + H2O <=> NH3 + H3O+')}) nên dung dịch {ce('NH4Cl')} có môi trường acid ($\\text{{pH}} < 7$)."
        else:
            sol_f = rng.choice(["NaOH", "KOH"])
            ph0 = 14 - exp_c
            ph_dil = ph0 - 1
            reag_f = "HCl"
            c_reag = c_val * 2
            v_reag = v_ml // 2
            flip_dil = rng.choice([True, False])
            s2_text = (
                f"Khi pha loãng dung dịch trên bằng nước cất để thể tích tăng gấp $10$ lần, $\\text{{pH}}$ giảm đi $1$ đơn vị xuống ${ph_dil}{{,}}0$."
                if flip_dil
                else f"Khi pha loãng dung dịch trên bằng nước cất để thể tích tăng gấp $10$ lần, $\\text{{pH}}$ tăng thêm $1$ đơn vị lên ${ph0 + 1}{{,}}0$."
            )
            s2_exp = f"Pha loãng $10$ lần làm $[\\text{{OH}}^-]$ giảm $10$ lần nên $\\text{{pOH}}$ tăng $1$ và $\\text{{pH}}$ giảm từ ${ph0}{{,}}0$ xuống ${ph_dil}{{,}}0$."
            s4_text = f"Dung dịch muối {ce('Na2CO3')} có $\\text{{pH}} < 7$ do ion {ce('CO3^{2-}')} thủy phân sinh {ce('H+')}."
            s4_exp = f"Ion {ce('CO3^{2-}')} thủy phân tạo {ce('OH-')} nên dung dịch {ce('Na2CO3')} có môi trường base ($\\text{{pH}} > 7$)."
        return build_part1_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            title=f"Thang đo pH, sự điện li và phản ứng trung hòa dung dịch {sol_f}",
            content=(
                f"Ở $25^\\circ\\text{{C}}$, xét ${v_ml}\\text{{ mL}}$ dung dịch {ce(sol_f)} có nồng độ ${fmt_tex(c_val, exp_c)}\\text{{ M}}$ "
                f"(coi {ce(sol_f)} điện li hoàn toàn, tích số ion của nước $K_w = 10^{{-14}}$)."
            ),
            statements=[
                (
                    f"Giá trị $\\text{{pH}}$ của dung dịch {ce(sol_f)} ${fmt_tex(c_val, exp_c)}\\text{{ M}}$ ở $25^\\circ\\text{{C}}$ bằng ${ph0}{{,}}0$.",
                    True,
                    f"Do {ce(sol_f)} điện li hoàn toàn, nồng độ ion là $10^{{-{exp_c}}}\\text{{ M}}$ nên $\\text{{pH}} = {ph0}{{,}}0$.",
                ),
                (s2_text, flip_dil, s2_exp),
                (
                    f"Để trung hòa hoàn toàn ${v_ml}\\text{{ mL}}$ dung dịch {ce(sol_f)} trên cần đúng ${v_reag}\\text{{ mL}}$ dung dịch {ce(reag_f)} ${fmt_tex(c_reag, exp_c)}\\text{{ M}}$.",
                    True,
                    f"Số mol {ce(sol_f)} bằng ${fmt_tex(c_val * v_ml / 1000, 5)}\\text{{ mol}}$, khớp đúng số mol {ce(reag_f)} trong ${v_reag}\\text{{ mL}}$ nồng độ ${fmt_tex(c_reag, exp_c)}\\text{{ M}}$.",
                ),
                (s4_text, False, s4_exp),
            ],
        )


# ---------------------------------------------------------------------------
# Topic 14 (General Chem 10): Nhiệt hóa học ΔrH°298 & Tốc độ phản ứng
# ---------------------------------------------------------------------------
def _topic_thermochemistry_kinetics(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    fuels = [
        ("CH4(g)", "methane", 16, Fraction(-746, 10), 1, 2, "CH4(g) + 2O2(g) -> CO2(g) + 2H2O(l)", [8, 16, 24, 32, 48]),
        ("C2H6(g)", "ethane", 30, Fraction(-847, 10), 2, 3, "2C2H6(g) + 7O2(g) -> 4CO2(g) + 6H2O(l)", [15, 30, 45, 60]),
        ("C3H8(g)", "propane", 44, Fraction(-1047, 10), 3, 4, "C3H8(g) + 5O2(g) -> 3CO2(g) + 4H2O(l)", [22, 44, 66, 88]),
        ("CH3OH(l)", "methanol", 32, Fraction(-2386, 10), 1, 2, "2CH3OH(l) + 3O2(g) -> 2CO2(g) + 4H2O(l)", [16, 32, 48, 64]),
        ("C2H5OH(l)", "ethanol", 46, Fraction(-2776, 10), 2, 3, "C2H5OH(l) + 3O2(g) -> 2CO2(g) + 3H2O(l)", [23, 46, 69, 92]),
    ]
    f_form, f_name, M_f, df_f, n_co2, n_h2o, rxn_display, masses = rng.choice(fuels)
    df_co2 = Fraction(-3935, 10)
    df_h2o = Fraction(-2858, 10)
    # ΔrH per 1 mol fuel
    dr_h_1mol = n_co2 * df_co2 + n_h2o * df_h2o - df_f
    m_fuel = Fraction(rng.choice(masses), 1)
    n_fuel = m_fuel / M_f
    q_out = -dr_h_1mol * n_fuel
    flip_q = rng.choice([True, False])
    val_q = q_out if flip_q else (q_out / 2)

    tbl = make_table(
        title="Nhiệt tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$) của các chất ở $25^\\circ\\text{C}$, $1\\text{ bar}$",
        headers=["Chất", ce(f_form), ce("O2(g)"), ce("CO2(g)"), ce("H2O(l)")],
        rows=[["$\\Delta_f H^\\circ_{298}\\ (\\text{kJ/mol})$", f"${fmt_signed_tex(df_f, 1)}$", "$0$", "$-393{,}5$", "$-285{,}8$"]],
    )
    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title=f"Biến thiên enthalpy chuẩn của phản ứng đốt cháy {f_name}",
        content=(
            f"Xét phản ứng đốt cháy hoàn toàn nhiên liệu {f_name} ({ce(f_form)}, $M = {M_f}$) ở điều kiện chuẩn:\n"
            f"$$\\ce{{{rxn_display}}}$$\n"
            f"Dữ kiện nhiệt tạo thành chuẩn của các chất được cho trong bảng dưới đây."
        ),
        tables=[tbl],
        statements=[
            (
                f"Biến thiên enthalpy chuẩn khi đốt cháy hoàn toàn $1\\text{{ mol}}$ {ce(f_form)} là $\\Delta_r H^\\circ_{{298}} = {fmt_signed_tex(dr_h_1mol, 1)}\\text{{ kJ}}$.",
                True,
                f"$\\Delta_r H^\\circ_{{298}} = {n_co2}(-393{{,}}5) + {n_h2o}(-285{{,}}8) - ({fmt_signed_tex(df_f, 1)}) = {fmt_signed_tex(dr_h_1mol, 1)}\\text{{ kJ}}$.",
            ),
            (
                f"Nhiệt tạo thành chuẩn của đơn chất bền {ce('O2(g)')} ở điều kiện chuẩn luôn bằng $+393{{,}}5\\text{{ kJ/mol}}$.",
                False,
                "Theo quy ước nhiệt động học, mọi đơn chất ở trạng thái bền nhất tại điều kiện chuẩn đều có $\\Delta_f H^\\circ_{298} = 0$.",
            ),
            (
                f"Khi đốt cháy hoàn toàn ${fmt_tex(m_fuel, 0)}\\text{{ g}}$ {ce(f_form)} ở điều kiện chuẩn, nhiệt lượng tỏa ra là ${fmt_tex(val_q, 2)}\\text{{ kJ}}$.",
                flip_q,
                f"$n = \\frac{{{fmt_tex(m_fuel, 0)}}}{{{M_f}}} = {fmt_tex(n_fuel, 2)}\\text{{ mol}} \\Rightarrow Q_{{\\text{{tỏa}}}} = {fmt_tex(n_fuel, 2)} \\cdot {fmt_tex(-dr_h_1mol, 1)} = {fmt_tex(q_out, 2)}\\text{{ kJ}}$.",
            ),
            (
                f"Vì $\\Delta_r H^\\circ_{{298}} < 0$, phản ứng đốt cháy {f_name} là phản ứng thu nhiệt mạnh từ môi trường xung quanh.",
                False,
                "Phản ứng có $\\Delta_r H^\\circ_{298} < 0$ là phản ứng tỏa nhiệt (giải phóng nhiệt lượng ra môi trường).",
            ),
        ],
    )


# ---------------------------------------------------------------------------
# Topic Pool Registry & Matrix-Balanced Shuffled Assembly
# ---------------------------------------------------------------------------
TopicFn = Callable[[random.Random, str, str, str, int, int, Path], Dict[str, Any]]

INORGANIC_POOL: List[Tuple[str, TopicFn]] = [
    ("metal_general", _topic_metal_general),
    ("metal_experiment", _topic_metal_experiment),
    ("alkali_alkaline", _topic_alkali_alkaline),
    ("solvay_solubility", _topic_solvay_solubility),
    ("transition_complex", _topic_transition_complex),
    ("galvanic_cell", _topic_galvanic_cell),
    ("electrolysis", _topic_electrolysis),
]

ORGANIC_POOL: List[Tuple[str, TopicFn]] = [
    ("ester_lipid", _topic_ester_lipid),
    ("carbohydrate", _topic_carbohydrate),
    ("amine", _topic_amine),
    ("amino_peptide_protein", _topic_amino_peptide_protein),
    ("polymer", _topic_polymer),
]

GENERAL_POOL: List[Tuple[str, TopicFn]] = [
    ("chem_equilibrium_ph", _topic_equilibrium_ph),
    ("thermochemistry_kinetics", _topic_thermochemistry_kinetics),
]


def _pick_part1_topics(rng: random.Random, exam_num: int) -> List[Tuple[str, TopicFn]]:
    """Select 9 distinct topics per exam: 4-5 Inorganic, 3-4 Organic, 1-2 General (10-11), then shuffle."""
    # Cycle balanced matrix splits: (4, 4, 1), (5, 3, 1), (4, 3, 2)
    splits = [(4, 4, 1), (5, 3, 1), (4, 3, 2)]
    n_inorg, n_org, n_gen = splits[(exam_num - 1) % len(splits)]

    chosen: List[Tuple[str, TopicFn]] = []
    chosen.extend(rng.sample(INORGANIC_POOL, n_inorg))
    chosen.extend(rng.sample(ORGANIC_POOL, n_org))
    chosen.extend(rng.sample(GENERAL_POOL, n_gen))
    rng.shuffle(chosen)
    return chosen


def _cleanup_item_svgs(item: Dict[str, Any], assets_dir: Path) -> None:
    """Remove any SVG files created by a discarded candidate item so no orphan SVGs remain."""
    img = item.get("image")
    if isinstance(img, str) and img.endswith(".svg"):
        p = assets_dir / Path(img).name
        if p.exists():
            p.unlink()
    for im in item.get("images") or []:
        if isinstance(im, dict) and isinstance(im.get("url"), str) and im["url"].endswith(".svg"):
            p = assets_dir / Path(im["url"]).name
            if p.exists():
                p.unlink()


def generate_part1(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
    seen_fingerprints: set | None = None,
) -> List[Dict[str, Any]]:
    """Generate 9 Part 1 True/False questions from the 14-topic pool with shuffled positions."""
    ep = f"e{exam_num:03d}"
    selected = _pick_part1_topics(rng, exam_num)
    items: List[Dict[str, Any]] = []
    for q_idx, (_topic_id, fn) in enumerate(selected, start=1):
        code = f"hh1_{ep}_{q_idx:02d}"
        item_id = f"{exam_id}-p1-q{q_idx}"
        item = fn(rng, code, item_id, exam_id, q_idx, exam_num, assets_dir)
        # Retry with fresh RNG draw if an identical content fingerprint already exists across corpus
        if seen_fingerprints is not None:
            fp = (
                item.get("content", "").strip(),
                tuple(sorted(st["text"] for st in item.get("statements", []))),
            )
            attempts = 0
            while fp in seen_fingerprints and attempts < 20:
                _cleanup_item_svgs(item, assets_dir)
                item = fn(rng, code, item_id, exam_id, q_idx, exam_num + attempts + 1, assets_dir)
                fp = (
                    item.get("content", "").strip(),
                    tuple(sorted(st["text"] for st in item.get("statements", []))),
                )
                attempts += 1
            seen_fingerprints.add(fp)
        items.append(item)
    return items
