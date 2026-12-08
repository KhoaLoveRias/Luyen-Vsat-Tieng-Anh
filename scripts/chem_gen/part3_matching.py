"""Part 3 (Questions 16-20, Matching 4x6) generator for V-SAT Chemistry GDPT 2018.

Uses an 11-topic pool (5 Organic, 4 Inorganic, 2 General Chem 10-11), selecting
2 Organic + 2 Inorganic + 1 General per exam and shuffling them across Q16-Q20.
"""

from __future__ import annotations

import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Callable, Dict, List, Tuple

from .utils import (
    ATOMIC_MASS,
    V_M,
    build_part3_item,
    ce,
    fmt_tex,
    molar_mass,
)


# ---------------------------------------------------------------------------
# Organic Pool (5 topics)
# ---------------------------------------------------------------------------
def _p3_esterification(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    combos = [
        ("acetic acid", "CH3COOH", Fraction(60), "ethanol", "C2H5OH", "ethyl acetate", "CH3COOC2H5", Fraction(88)),
        ("acetic acid", "CH3COOH", Fraction(60), "methanol", "CH3OH", "methyl acetate", "CH3COOCH3", Fraction(74)),
        ("formic acid", "HCOOH", Fraction(46), "ethanol", "C2H5OH", "ethyl formate", "HCOOC2H5", Fraction(74)),
        ("propanoic acid", "C2H5COOH", Fraction(74), "methanol", "CH3OH", "methyl propanoate", "C2H5COOCH3", Fraction(88)),
        ("propanoic acid", "C2H5COOH", Fraction(74), "ethanol", "C2H5OH", "ethyl propanoate", "C2H5COOC2H5", Fraction(102)),
    ]
    a_name, a_f, M_a, alc_name, alc_f, e_name, e_f, M_e = combos[(exam_num + rng.randint(0, len(combos) - 1)) % len(combos)]
    n_acid = Fraction(rng.choice([2, 3, 4, 5, 6, 8]), 10)  # 0.2 .. 0.8 mol
    m_acid = n_acid * M_a
    h_pct = Fraction(rng.choice([60, 65, 70, 75, 80]), 1)
    m_ester = n_acid * M_e * h_pct / 100
    m_ester_100 = n_acid * M_e

    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Xét phản ứng ester hóa điều chế {e_name} ({ce(e_f)}, $M = {int(M_e)}$) từ ${fmt_tex(m_acid, 1)}\\text{{ g}}$ {a_name} ({ce(a_f)}, $M = {int(M_a)}$) "
            f"và {alc_name} ({ce(alc_f)}) dư, xúc tác {ce('H2SO4')} đặc đun nóng (hiệu suất đạt ${fmt_tex(h_pct, 0)}\\%$). "
            f"Ghép mỗi nội dung ở Cột I (1–4) với thông tin tương ứng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Vai trò của $\\ce{H2SO4}$ đặc trong phản ứng ester hóa",
                "Vừa làm chất xúc tác, vừa hút nước giúp chuyển dịch cân bằng theo chiều thuận",
                "Sulfuric acid đặc xúc tác phản ứng thuận nghịch đồng thời hút nước tạo ra để tăng hiệu suất ester.",
            ),
            (
                f"Biện pháp tách nhanh lớp {e_name} nổi lên trên sau khi làm nguội hỗn hợp",
                "Thêm dung dịch $\\ce{NaCl}$ bão hòa để giảm độ tan ester và tăng khối lượng riêng lớp nước",
                "Dung dịch NaCl bão hòa làm phân lớp rõ rệt, ester nhẹ hơn và ít tan nổi lên trên.",
            ),
            (
                f"Khối lượng {e_name} thực tế thu được ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$",
                f"${fmt_tex(m_ester, 2)}\\text{{ g}}$",
                f"$n_{{\\text{{acid}}}} = \\frac{{{fmt_tex(m_acid, 1)}}}{{{int(M_a)}}} = {fmt_tex(n_acid, 1)}\\text{{ mol}} \\Rightarrow m_{{\\text{{ester}}}} = {fmt_tex(n_acid, 1)} \\cdot {int(M_e)} \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_ester, 2)}\\text{{ g}}$.",
            ),
            (
                f"Bản chất sự đứt liên kết khi {a_name} phản ứng với {alc_name}",
                "Đứt liên kết $\\text{C-OH}$ của nhóm $-\\text{COOH}$ kết hợp nguyên tử $\\text{H}$ của nhóm $-\\text{OH}$ alcohol",
                "Thí nghiệm đánh dấu đồng vị $^{18}\\text{O}$ khẳng định nhóm $-\\text{OH}$ của acid tách cùng H của alcohol tạo nước.",
            ),
        ],
        distractors=[
            (f"${fmt_tex(m_ester_100, 2)}\\text{{ g}}$", "là khối lượng lí thuyết ở hiệu suất 100%, chưa nhân hiệu suất"),
            ("Phản ứng xảy ra một chiều và hoàn toàn ngay ở nhiệt độ phòng", "sai vì phản ứng ester hóa là phản ứng thuận nghịch cần đun nóng và xúc tác"),
        ],
    )


def _p3_fat_saponification(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    fats = [
        ("triolein", "(C17H33COO)3C3H5", Fraction(884), "sodium oleate", "C17H33COONa", Fraction(304), "lỏng (chứa gốc acid béo không no dạng *cis*)", "Cộng $3\\text{ mol}$ $\\ce{H2}$ (xúc tác $\\ce{Ni}$, $t^\\circ$) chuyển thành tristearin rắn"),
        ("tristearin", "(C17H35COO)3C3H5", Fraction(890), "sodium stearate", "C17H35COONa", Fraction(306), "rắn (chứa các gốc acid béo no xếp khít)", "Không làm mất màu nước bromine do mạch hydrocarbon no"),
        ("tripalmitin", "(C15H31COO)3C3H5", Fraction(806), "sodium palmitate", "C15H31COONa", Fraction(278), "rắn (chứa gốc palmitate no mạch dài)", "Không cộng $\\ce{H2}$ vào gốc hydrocarbon do không có nối đôi $\\text{C=C}$"),
    ]
    fname, fform, M_fat, sname, sform, M_salt, state_desc, prop_desc = fats[(exam_num + rng.randint(0, len(fats) - 1)) % len(fats)]
    n_fat = Fraction(rng.choice([4, 5, 6, 8, 10, 12, 15, 16, 18, 20, 24, 25, 30, 35, 40]), 100)  # 0.04 .. 0.40 mol
    mass_fat = n_fat * M_fat
    mass_soap = n_fat * 3 * M_salt
    mass_gly = n_fat * 92

    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Xét phản ứng xà phòng hóa hoàn toàn ${fmt_tex(mass_fat, 2)}\\text{{ g}}$ chất béo {fname} "
            f"({ce(fform)}, $M = {int(M_fat)}$) bằng lượng vừa đủ dung dịch {ce('NaOH')} đun nóng. "
            f"Ghép mỗi nội dung ở Cột I (1–4) với kết quả hoặc đặc điểm đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                f"Trạng thái của {fname} ở điều kiện thường và nguyên nhân",
                f"Chất {state_desc}",
                f"Trạng thái vật lí chất béo phụ thuộc vào độ no của gốc acid béo; {fname} là chất {state_desc}.",
            ),
            (
                f"Đặc điểm tính chất gốc hydrocarbon của phân tử {fname}",
                prop_desc,
                f"Phân tử {fname} có tính chất đặc trưng đúng với cấu tạo gốc hydrocarbon của nó.",
            ),
            (
                f"Khối lượng muối {sname} ({ce(sform)}, $M = {int(M_salt)}$) thu được",
                f"${fmt_tex(mass_soap, 2)}\\text{{ g}}$",
                f"$n_{{\\text{{{fname}}}}} = {fmt_tex(n_fat, 2)}\\text{{ mol}} \\Rightarrow n_{{\\text{{muối}}}} = {fmt_tex(n_fat * 3, 2)}\\text{{ mol}} \\Rightarrow m = {fmt_tex(mass_soap, 2)}\\text{{ g}}$.",
            ),
            (
                f"Khối lượng glycerol ({ce('C3H5(OH)3')}, $M = 92$) tạo thành",
                f"${fmt_tex(mass_gly, 2)}\\text{{ g}}$",
                f"$n_{{\\text{{glycerol}}}} = n_{{\\text{{{fname}}}}} = {fmt_tex(n_fat, 2)}\\text{{ mol}} \\Rightarrow m = {fmt_tex(n_fat, 2)} \\cdot 92 = {fmt_tex(mass_gly, 2)}\\text{{ g}}$.",
            ),
        ],
        distractors=[
            (f"${fmt_tex(mass_soap / 3, 2)}\\text{{ g}}$", "nhầm tỉ lệ mol $1:1$ thay vì $1:3$"),
            ("Chất dễ tan trong nước lạnh tạo dung dịch có $\\text{pH} < 4$", "chất béo không tan trong nước và có môi trường trung tính"),
        ],
    )


def _p3_fermentation_carb(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Lên men giấm từ ethanol
        m_eth = Fraction(rng.choice([23, 46, 69, 92, 115, 138]), 1)
        h_pct = Fraction(rng.choice([70, 75, 80, 85, 90]), 1)
        n_eth = m_eth / 46
        m_acid = n_eth * 60 * h_pct / 100
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Trong phương pháp lên men giấm, dung dịch ethanol loãng được oxi hóa bởi oxygen không khí nhờ vi khuẩn giấm. "
                f"Xét quá trình lên men ${fmt_tex(m_eth, 0)}\\text{{ g}}$ ethanol với hiệu suất ${fmt_tex(h_pct, 0)}\\%$. "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Phương trình hóa học của quá trình lên men giấm",
                    ce("C2H5OH + O2 ->[\\text{men giấm}] CH3COOH + H2O"),
                    "Ethanol bị oxi hóa bởi $\\ce{O2}$ thành acetic acid và nước nhờ enzyme của vi khuẩn giấm.",
                ),
                (
                    "Điều kiện nồng độ dung dịch ethanol tối ưu để lên men giấm",
                    "Dung dịch ethanol loãng $6\\% - 10\\%$ và để thoáng khí cung cấp $\\ce{O2}$",
                    "Nồng độ cồn quá cao sẽ tiêu diệt vi khuẩn *Acetobacter*, đồng thời quá trình cần $\\ce{O2}$ hiếu khí.",
                ),
                (
                    f"Khối lượng acetic acid ({ce('CH3COOH')}) thu được ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$",
                    f"${fmt_tex(m_acid, 1)}\\text{{ g}}$",
                    f"$n_{{\\text{{C}}_2\\text{{H}}_5\\text{{OH}}}} = {fmt_tex(n_eth, 1)}\\text{{ mol}} \\Rightarrow m_{{\\text{{CH}}_3\\text{{COOH}}}} = {fmt_tex(n_eth, 1)} \\cdot 60 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_acid, 1)}\\text{{ g}}$.",
                ),
                (
                    "Hiện tượng khi cho giấm ăn tác dụng với vỏ trứng (chứa $\\ce{CaCO3}$)",
                    "Sủi bọt khí $\\ce{CO2}$ do acetic acid mạnh hơn carbonic acid",
                    "Phản ứng $\\ce{2CH3COOH + CaCO3 -> (CH3COO)2Ca + CO2 ^ + H2O}$.",
                ),
            ],
            distractors=[
                (f"${fmt_tex(n_eth * 60, 1)}\\text{{ g}}$", "chưa nhân với hiệu suất phản ứng"),
                ("Đậy kín tuyệt đối trong môi trường yếm khí không có $\\ce{O2}$", "lên men giấm là quá trình hiếu khí bắt buộc có $\\ce{O2}$"),
            ],
        )
    else:
        # Chuyển hóa tinh bột -> glucose -> lên men ethanol & khí CO2 (đkc)
        m_starch = Fraction(rng.choice([81, 162, 243, 324, 405, 486]), 1)
        h_pct = Fraction(rng.choice([60, 75, 80, 90]), 1)
        n_unit = m_starch / 162
        m_glu = n_unit * 180 * h_pct / 100
        v_co2 = (n_unit * h_pct / 100) * 2 * V_M
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Xét chuỗi chuyển hóa: thủy phân ${fmt_tex(m_starch, 0)}\\text{{ g}}$ tinh bột thành glucose (hiệu suất ${fmt_tex(h_pct, 0)}\\%$), "
                f"sau đó lên men toàn bộ lượng glucose đó thành ethanol và khí {ce('CO2')} (hiệu suất lên men $100\\%$, thể tích khí đo ở đkc $24{{,}}79\\text{{ L/mol}}$). "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Enzyme trong nước bọt người xúc tác bước đầu thủy phân tinh bột",
                    "Enzyme amylase",
                    "Amylase trong nước bọt cắt liên kết $\\alpha$-1,4-glycoside trong tinh bột.",
                ),
                (
                    f"Khối lượng glucose thu được khi thủy phân ${fmt_tex(m_starch, 0)}\\text{{ g}}$ tinh bột (hiệu suất ${fmt_tex(h_pct, 0)}\\%$)",
                    f"${fmt_tex(m_glu, 1)}\\text{{ g}}$",
                    f"$n_{{\\text{{C}}_6\\text{{H}}_{{10}}\\text{{O}}_5}} = {fmt_tex(n_unit, 1)}\\text{{ mol}} \\Rightarrow m_{{\\text{{glucose}}}} = {fmt_tex(n_unit, 1)} \\cdot 180 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_glu, 1)}\\text{{ g}}$.",
                ),
                (
                    "Thể tích khí $\\ce{CO2}$ (đkc) thoát ra khi lên men toàn bộ lượng glucose trên",
                    f"${fmt_tex(v_co2, 2)}\\text{{ L}}$",
                    f"$n_{{\\text{{CO}}_2}} = 2 n_{{\\text{{glucose}}}} = {fmt_tex(n_unit * 2 * h_pct / 100, 2)}\\text{{ mol}} \\Rightarrow V = {fmt_tex(v_co2, 2)}\\text{{ L}}$.",
                ),
                (
                    "Thành phần của nhiên liệu sinh học xăng E5",
                    "Chứa $5\\%$ thể tích ethanol sinh học và $95\\%$ thể tích xăng khoáng",
                    "Xăng E5 giúp tận dụng nguyên liệu tái tạo và giảm phát thải khí thải độc hại.",
                ),
            ],
            distractors=[
                (f"${fmt_tex(n_unit * 180, 1)}\\text{{ g}}$", "là khối lượng glucose ở hiệu suất 100%"),
                ("Enzyme lipase chuyên thủy phân chất béo", "lipase không thủy phân tinh bột"),
            ],
        )


def _p3_amine_amino(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Aniline & amine thơm
        n_ani = Fraction(rng.choice([4, 5, 6, 8, 10, 12, 14, 15, 16, 18, 20, 24, 25, 30, 35]), 100)
        m_ani = n_ani * 93
        m_ppt = n_ani * 330
        m_salt = n_ani * Fraction(259, 2)  # C6H5NH3Cl: 93 + 36.5 = 129.5
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Xét tính chất hóa học và định lượng của aniline ({ce('C6H5NH2')}, $M = 93$) với mẫu nặng ${fmt_tex(m_ani, 2)}\\text{{ g}}$. "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án tương ứng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Cách rửa sạch ống nghiệm dính aniline sau thí nghiệm",
                    "Tráng bằng dung dịch $\\ce{HCl}$ loãng rồi rửa sạch lại bằng nước",
                    "Aniline phản ứng với $\\ce{HCl}$ tạo muối $\\ce{C6H5NH3Cl}$ tan tốt trong nước.",
                ),
                (
                    "Phản ứng của aniline với nitrous acid ($\\ce{HNO2}$) ở $0 - 5^\\circ\\text{C}$",
                    "Tạo muối diazonium ($\\ce{[C6H5N2]+Cl-}$) dùng tổng hợp phẩm nhuộm azo",
                    "Amine thơm bậc một tạo muối diazonium bền ở nhiệt độ thấp ($0 - 5^\\circ\\text{C}$).",
                ),
                (
                    f"Khối lượng kết tủa trắng 2,4,6-tribromoaniline khi cho ${fmt_tex(m_ani, 2)}\\text{{ g}}$ aniline tác dụng nước bromine dư",
                    f"${fmt_tex(m_ppt, 2)}\\text{{ g}}$",
                    f"$n_{{\\text{{aniline}}}} = {fmt_tex(n_ani, 2)}\\text{{ mol}} \\Rightarrow m_{{\\text{{C}}_6\\text{{H}}_2\\text{{Br}}_3\\text{{NH}}_2}} = {fmt_tex(n_ani, 2)} \\cdot 330 = {fmt_tex(m_ppt, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Khối lượng muối phenylammonium chloride thu được khi cho ${fmt_tex(m_ani, 2)}\\text{{ g}}$ aniline phản ứng vừa đủ với $\\ce{{HCl}}$",
                    f"${fmt_tex(m_salt, 2)}\\text{{ g}}$",
                    f"$m_{{\\text{{C}}_6\\text{{H}}_5\\text{{NH}}_3\\text{{Cl}}}} = {fmt_tex(n_ani, 2)} \\cdot 129{{,}}5 = {fmt_tex(m_salt, 2)}\\text{{ g}}$.",
                ),
            ],
            distractors=[
                ("Tráng bằng dung dịch $\\ce{NaOH}$ đặc để hòa tan aniline", "aniline không tác dụng với NaOH"),
                (f"${fmt_tex(m_ppt / 2, 2)}\\text{{ g}}$", "tính sai phân tử khối kết tủa"),
            ],
        )
    else:
        # Amino acid (Gly, Ala, Val, Glu, Lys)
        aas = [
            ("glycine", "H2N-CH2-COOH", Fraction(75), "trung tính (không làm đổi màu quỳ tím)"),
            ("alanine", "CH3-CH(NH2)-COOH", Fraction(89), "trung tính (không làm đổi màu quỳ tím)"),
            ("valine", "(CH3)2CH-CH(NH2)-COOH", Fraction(117), "trung tính (không làm đổi màu quỳ tím)"),
        ]
        aa_name, aa_f, M_aa, litmus = rng.choice(aas)
        n_aa = Fraction(rng.choice([10, 15, 20, 25, 30, 40]), 100)
        m_aa = n_aa * M_aa
        m_salt_na = n_aa * (M_aa + 22)
        m_salt_hcl = n_aa * (M_aa + Fraction(73, 2))
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Xét tính chất lưỡng tính của $\\alpha$-amino acid {aa_name} ({ce(aa_f)}, $M = {int(M_aa)}$) "
                f"và thí nghiệm với ${fmt_tex(m_aa, 2)}\\text{{ g}}$ {aa_name}. "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    f"Trạng thái tồn tại chủ yếu của {aa_name} ở dạng tinh thể rắn",
                    "Ion lưỡng cực tạo lực hút tĩnh điện mạnh nên có nhiệt độ nóng chảy cao",
                    "Amino acid chuyển proton nội phân tử tạo ion lưỡng cực $\\ce{H3N+-R-COO-}$.",
                ),
                (
                    f"Khả năng làm đổi màu giấy quỳ tím của dung dịch {aa_name} trong nước",
                    f"Môi trường gần như {litmus}",
                    f"{aa_name.capitalize()} có $1$ nhóm $-\\text{{NH}}_2$ và $1$ nhóm $-\\text{{COOH}}$ nên dung dịch không làm đổi màu quỳ tím.",
                ),
                (
                    f"Khối lượng muối thu được khi cho ${fmt_tex(m_aa, 2)}\\text{{ g}}$ {aa_name} tác dụng vừa đủ với dung dịch $\\ce{{NaOH}}$",
                    f"${fmt_tex(m_salt_na, 2)}\\text{{ g}}$",
                    f"$n = {fmt_tex(n_aa, 2)}\\text{{ mol}} \\Rightarrow m_{{\\text{{muối Na}}}} = {fmt_tex(n_aa, 2)} \\cdot ({int(M_aa)} + 22) = {fmt_tex(m_salt_na, 2)}\\text{{ g}}$.",
                ),
                (
                    f"Khối lượng muối thu được khi cho ${fmt_tex(m_aa, 2)}\\text{{ g}}$ {aa_name} tác dụng vừa đủ với dung dịch $\\ce{{HCl}}$",
                    f"${fmt_tex(m_salt_hcl, 2)}\\text{{ g}}$",
                    f"$m_{{\\text{{muối HCl}}}} = {fmt_tex(n_aa, 2)} \\cdot ({int(M_aa)} + 36{{,}}5) = {fmt_tex(m_salt_hcl, 2)}\\text{{ g}}$.",
                ),
            ],
            distractors=[
                ("Làm giấy quỳ tím chuyển sang màu xanh đậm như lysine", "chỉ amino acid có 2 nhóm -NH₂ như lysine mới làm quỳ tím hóa xanh"),
                (f"${fmt_tex(m_salt_na + 18 * n_aa, 2)}\\text{{ g}}$", "quên trừ khối lượng nước tách ra khi phản ứng với NaOH"),
            ],
        )


def _p3_polymer_fiber(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    # Gắn thêm 1 bài tính hệ số polymer hóa n biến đổi để đảm bảo 0 trùng lặp qua 50 đề
    pol_calc = [
        ("PE", Fraction(28), "ethylene"),
        ("PVC", Fraction(125, 2), "vinyl chloride"),
        ("PP", Fraction(42), "propylene"),
        ("PMMA", Fraction(100), "methyl methacrylate"),
        ("PS", Fraction(104), "styrene"),
    ]
    p_abbr, m_unit, p_mon = pol_calc[(exam_num + rng.randint(0, len(pol_calc) - 1)) % len(pol_calc)]
    n_deg = rng.choice([1200, 1500, 1800, 2000, 2400, 2500, 3000, 3600])
    M_poly = int(n_deg * m_unit)
    M_poly_tex = f"{M_poly:,}".replace(",", "\\,")

    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Xét các vật liệu polymer, tơ sợi và cao su trong công nghiệp (cho biết một mẫu {p_abbr} có phân tử khối trung bình ${M_poly_tex}\\text{{ amu}}$). "
            f"Ghép mỗi nội dung ở Cột I (1–4) với thông tin tương ứng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Tơ cellulose acetate (và tơ viscose)",
                "Tơ bán tổng hợp (tơ nhân tạo) chế biến hóa học từ cellulose thiên nhiên",
                "Cellulose thiên nhiên được ester hóa với acetic anhydride tạo tơ cellulose acetate.",
            ),
            (
                "Tơ nylon-6,6",
                "Tơ polyamide tổng hợp bằng phản ứng đồng trùng ngưng hexamethylenediamine và adipic acid",
                "Phản ứng trùng ngưng giữa hai monomer 6 carbon tạo mạch polyamide và tách phân tử nước.",
            ),
            (
                "Quá trình lưu hóa cao su thiên nhiên (polyisoprene) bằng lưu huỳnh",
                "Phản ứng tăng mạch tạo cầu nối disulfide ($\\ce{-S-S-}$) thành mạng không gian bền đàn hồi",
                "Cao su lưu hóa tăng mạnh độ bền cơ học, chống mài mòn và bền nhiệt hơn cao su thường.",
            ),
            (
                f"Hệ số polymer hóa trung bình $n$ của mẫu {p_abbr} (mắt xích từ {p_mon}, $M = {fmt_tex(m_unit, 1)}$)",
                f"$n = {n_deg}$",
                f"$n = \\frac{{{M_poly}}}{{{fmt_tex(m_unit, 1)}}} = {n_deg}$.",
            ),
        ],
        distractors=[
            (f"$n = {n_deg // 2}$", "chia sai phân tử khối mắt xích"),
            ("Phản ứng trùng ngưng ethylene tạo polyethylene (PE)", "PE được điều chế bằng phản ứng trùng hợp, không phải trùng ngưng"),
        ],
    )


# ---------------------------------------------------------------------------
# Inorganic Pool (4 topics)
# ---------------------------------------------------------------------------
def _p3_al2o3_electrolysis(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    # Điện phân nóng chảy Al2O3: mol e, khối lượng Al, thể tích O2 (đkc), khối lượng anode than chì bị mòn (tạo CO2)
    n_al = Fraction(rng.choice([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 22, 24, 25, 28, 30, 32, 36, 40]), 1)  # mol Al
    m_al = n_al * 27
    n_e = n_al * 3
    n_o2 = n_e / 4
    # Giả sử toàn bộ O2 đốt cháy anode than chì thành CO2 -> n_C = n_O2 -> m_C = n_O2 * 12
    m_c_anode = n_o2 * 12
    m_al2o3 = (n_al / 2) * 102

    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Xét quá trình điện phân nóng chảy hoàn toàn ${fmt_tex(m_al2o3, 0)}\\text{{ g}}$ {ce('Al2O3')} (hòa tan trong cryolite ở $\\approx 950^\\circ\\text{{C}}$, hiệu suất $100\\%$) "
            f"với các điện cực than chì. Giả sử toàn bộ khí {ce('O2')} sinh ra tại anode đốt cháy điện cực than chì chỉ tạo thành khí {ce('CO2')}. "
            f"Ghép mỗi đại lượng ở Cột I (1–4) với giá trị hoặc vai trò đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Vai trò của cryolite ($\\ce{Na3AlF6}$) thêm vào thùng điện phân",
                "Hạ nhiệt độ nóng chảy xuống $\\approx 950^\\circ\\text{C}$, tăng độ dẫn điện và bảo vệ nhôm lỏng",
                "Không có cryolite thì $\\ce{Al2O3}$ nóng chảy tới $\\approx 2050^\\circ\\text{C}$, rất tốn điện năng.",
            ),
            (
                f"Tổng số mol electron đã trao đổi tại các điện cực để điện phân hết ${fmt_tex(m_al2o3, 0)}\\text{{ g}}$ {ce('Al2O3')}",
                f"${fmt_tex(n_e, 0)}\\text{{ mol}}$",
                f"$n_{{\\text{{Al}}_2\\text{{O}}_3}} = {fmt_tex(n_al / 2, 0)}\\text{{ mol}} \\Rightarrow n_{{\\text{{Al}}}} = {fmt_tex(n_al, 0)}\\text{{ mol}} \\Rightarrow n_e = 3 n_{{\\text{{Al}}}} = {fmt_tex(n_e, 0)}\\text{{ mol}}$.",
            ),
            (
                f"Khối lượng kim loại nhôm ({ce('Al')}) thu được tại cathode",
                f"${fmt_tex(m_al, 0)}\\text{{ g}}$",
                f"$m_{{\\text{{Al}}}} = {fmt_tex(n_al, 0)} \\cdot 27 = {fmt_tex(m_al, 0)}\\text{{ g}}$.",
            ),
            (
                f"Khối lượng điện cực anode than chì ({ce('C')}) bị ăn mòn tạo thành khí {ce('CO2')}",
                f"${fmt_tex(m_c_anode, 1)}\\text{{ g}}$",
                f"$n_{{\\text{{O}}_2}} = \\frac{{n_e}}{{4}} = {fmt_tex(n_o2, 1)}\\text{{ mol}}$. Do {ce('C + O2 -> CO2')}, $n_\\text{{C}} = n_{{\\text{{O}}_2}} \\Rightarrow m_\\text{{C}} = {fmt_tex(n_o2, 1)} \\cdot 12 = {fmt_tex(m_c_anode, 1)}\\text{{ g}}$.",
            ),
        ],
        distractors=[
            (f"${fmt_tex(n_e / 3, 0)}\\text{{ mol}}$", "là số mol Al chứ không phải số mol electron trao đổi"),
            (f"${fmt_tex(m_c_anode * 2, 1)}\\text{{ g}}$", "là khối lượng carbon bị mòn nếu toàn bộ tạo khí CO thay vì CO₂"),
        ],
    )


def _p3_thermite_alloy(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Phản ứng nhiệt nhôm hàn đường ray: 2Al + Fe2O3 -> Al2O3 + 2Fe
        n_fe2o3 = Fraction(rng.choice([5, 6, 8, 10, 12, 14, 15, 16, 18, 20, 22, 24, 25, 28, 30, 32, 35, 40, 45, 50]), 10)  # 0.5 .. 5.0 mol
        m_fe2o3 = n_fe2o3 * 160
        m_al = n_fe2o3 * 2 * 27
        m_fe = n_fe2o3 * 2 * 56
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Phản ứng nhiệt nhôm giữa bột {ce('Al')} và {ce('Fe2O3')} dùng để hàn đường ray xe lửa. "
                f"Xét hỗn hợp nhiệt nhôm vừa đủ chứa ${fmt_tex(m_fe2o3, 0)}\\text{{ g}}$ {ce('Fe2O3')} (hiệu suất $100\\%$). "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Phương trình hóa học của phản ứng nhiệt nhôm hàn đường ray",
                    ce("2Al + Fe2O3 ->[t^\\circ] Al2O3 + 2Fe"),
                    "Nhôm khử sắt(III) oxide ở nhiệt độ cao tạo sắt nóng chảy và aluminium oxide.",
                ),
                (
                    "Đặc điểm nhiệt năng của phản ứng nhiệt nhôm",
                    "Tỏa nhiệt rất mạnh, tạo nhiệt độ trên $2500^\\circ\\text{C}$ làm nóng chảy sắt",
                    "Nhiệt tỏa ra rất lớn làm sắt sinh ra ở trạng thái lỏng chảy kín khe hàn.",
                ),
                (
                    f"Khối lượng bột nhôm ({ce('Al')}) cần dùng vừa đủ với ${fmt_tex(m_fe2o3, 0)}\\text{{ g}}$ {ce('Fe2O3')}",
                    f"${fmt_tex(m_al, 1)}\\text{{ g}}$",
                    f"$n_{{\\text{{Fe}}_2\\text{{O}}_3}} = {fmt_tex(n_fe2o3, 1)}\\text{{ mol}} \\Rightarrow n_{{\\text{{Al}}}} = {fmt_tex(n_fe2o3 * 2, 1)}\\text{{ mol}} \\Rightarrow m_{{\\text{{Al}}}} = {fmt_tex(m_al, 1)}\\text{{ g}}$.",
                ),
                (
                    "Khối lượng sắt nóng chảy ($\\ce{Fe}$) tạo thành sau phản ứng",
                    f"${fmt_tex(m_fe, 1)}\\text{{ g}}$",
                    f"$n_{{\\text{{Fe}}}} = 2 n_{{\\text{{Fe}}_2\\text{{O}}_3}} = {fmt_tex(n_fe2o3 * 2, 1)}\\text{{ mol}} \\Rightarrow m_{{\\text{{Fe}}}} = {fmt_tex(m_fe, 1)}\\text{{ g}}$.",
                ),
            ],
            distractors=[
                (f"${fmt_tex(m_al / 2, 1)}\\text{{ g}}$", "nhầm tỉ lệ mol Al : Fe₂O₃ là 1 : 1"),
                ("Thu nhiệt mạnh nên cần cấp điện liên tục trong lúc hàn", "sai vì phản ứng nhiệt nhôm tự tỏa nhiệt rất mạnh"),
            ],
        )
    else:
        # Nung mẫu hợp kim Fe-C (gang / thép) trong O2 dư -> xác định %C từ kết tủa CaCO3 & khối lượng Fe3O4/Fe2O3
        m_alloy = Fraction(rng.choice([10, 12, 15, 20, 25]), 1)  # g hợp kim Fe-C
        pct_c = Fraction(rng.choice([12, 15, 24, 30, 36, 40]), 10)  # 1.2% .. 4.0% C
        alloy_kind = "thép ($< 2\\%\\ \\text{C}$)" if pct_c < 2 else "gang ($2\\% - 5\\%\\ \\text{C}$)"
        m_c = m_alloy * pct_c / 100
        n_c = m_c / 12
        m_caco3 = n_c * 100
        m_fe = m_alloy - m_c
        # Đốt Fe -> Fe2O3 (khi đốt dư O2 ở nhiệt độ thích hợp tạo Fe2O3 hoặc dẫn khí CO2 qua nước vôi trong dư)
        v_co2_ml = n_c * V_M * 1000
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Để xác định hàm lượng carbon trong một mẫu hợp kim {ce('Fe - C')} nặng ${fmt_tex(m_alloy, 0)}\\text{{ g}}$, "
                f"người ta đốt cháy hoàn toàn mẫu hợp kim trong luồng khí {ce('O2')} dư rồi dẫn toàn bộ khí {ce('CO2')} sinh ra vào dung dịch {ce('Ca(OH)2')} dư, "
                f"thu được ${fmt_tex(m_caco3, 2)}\\text{{ g}}$ kết tủa trắng (biết mẫu chỉ gồm {ce('Fe')} và {ce('C')}). "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Phản ứng dùng để định lượng khí $\\ce{CO2}$ sinh ra từ carbon trong hợp kim",
                    ce("CO2 + Ca(OH)2 -> CaCO3 v + H2O"),
                    "Dẫn khí $\\ce{CO2}$ vào nước vôi trong dư tạo kết tủa $\\ce{CaCO3}$ với $n_\\text{C} = n_{\\text{CO}_2} = n_{\\text{CaCO}_3}$.",
                ),
                (
                    f"Thể tích khí {ce('CO2')} (đkc, $24{{,}}79\\text{{ L/mol}}$) sinh ra khi đốt cháy hoàn toàn mẫu hợp kim",
                    f"${fmt_tex(v_co2_ml, 2)}\\text{{ mL}}$",
                    f"$n_{{\\text{{CO}}_2}} = n_{{\\text{{CaCO}}_3}} = \\frac{{{fmt_tex(m_caco3, 2)}}}{{100}} = {fmt_tex(n_c, 4)}\\text{{ mol}} \\Rightarrow V = {fmt_tex(v_co2_ml, 2)}\\text{{ mL}}$.",
                ),
                (
                    "Phần trăm khối lượng carbon ($\\%\\text{C}$) trong mẫu hợp kim trên",
                    f"${fmt_tex(pct_c, 1)}\\%$",
                    f"$m_\\text{{C}} = {fmt_tex(n_c, 4)} \\cdot 12 = {fmt_tex(m_c, 3)}\\text{{ g}} \\Rightarrow \\%\\text{{C}} = \\frac{{{fmt_tex(m_c, 3)}}}{{{fmt_tex(m_alloy, 0)}}} \\cdot 100\\% = {fmt_tex(pct_c, 1)}\\%$.",
                ),
                (
                    "Phân loại mẫu hợp kim $\\ce{Fe - C}$ trên theo hàm lượng carbon",
                    f"Thuộc loại {alloy_kind}",
                    "Theo hàm lượng carbon: thép chứa $< 2\\%\\ \\text{C}$, còn gang chứa từ $2\\% - 5\\%\\ \\text{C}$.",
                ),
            ],
            distractors=[
                (f"${fmt_tex(pct_c * 2, 1)}\\%$", "nhầm tỉ lệ mol C và CaCO₃"),
                ("Thuộc loại hợp kim duralumin nhẹ của nhôm", "hợp kim Fe – C chỉ là gang hoặc thép, không phải duralumin"),
            ],
        )


def _p3_hard_water(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    # Nước cứng: đun sôi tạo kết tủa & tính khối lượng Na2CO3 làm mềm
    vol_l = rng.choice([10, 20, 25, 40, 50, 100])
    n_ca_hco3 = Fraction(rng.choice([1, 2, 3, 4]), 1000) * vol_l  # mol Ca(HCO3)2
    n_mg_cl2 = Fraction(rng.choice([1, 2, 3]), 1000) * vol_l     # mol MgCl2
    m_caco3_boil = n_ca_hco3 * 100
    m_soda_all = (n_ca_hco3 + n_mg_cl2) * 106

    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Một mẫu nước cứng thể tích ${vol_l}\\text{{ L}}$ chứa ${fmt_tex(n_ca_hco3, 3)}\\text{{ mol}}$ {ce('Ca(HCO3)2')} "
            f"và ${fmt_tex(n_mg_cl2, 3)}\\text{{ mol}}$ {ce('MgCl2')}. "
            f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Phân loại tính cứng của mẫu nước trên",
                "Nước có tính cứng toàn phần (chứa cả $\\ce{HCO3-}$ và $\\ce{Cl-}$)",
                "Mẫu nước chứa đồng thời muối gây cứng tạm thời ($\\ce{Ca(HCO3)2}$) và muối gây cứng vĩnh cửu ($\\ce{MgCl2}$).",
            ),
            (
                "Phương trình phản ứng tạo lớp cặn trắng khi đun sôi mẫu nước",
                ce("Ca(HCO3)2 ->[t^\\circ] CaCO3 v + CO2 ^ + H2O"),
                "Khi đun nóng, muối hydrogencarbonate bị nhiệt phân tạo kết tủa $\\ce{CaCO3}$ bám thành ấm.",
            ),
            (
                f"Khối lượng kết tủa {ce('CaCO3')} thu được khi đun sôi hoàn toàn ${vol_l}\\text{{ L}}$ nước trên",
                f"${fmt_tex(m_caco3_boil, 2)}\\text{{ g}}$",
                f"$n_{{\\text{{CaCO}}_3}} = n_{{\\text{{Ca(HCO}}_3)_2}} = {fmt_tex(n_ca_hco3, 3)}\\text{{ mol}} \\Rightarrow m = {fmt_tex(m_caco3_boil, 2)}\\text{{ g}}$.",
            ),
            (
                f"Khối lượng soda khan ({ce('Na2CO3')}, $M = 106$) tối thiểu để làm mềm hoàn toàn ${vol_l}\\text{{ L}}$ nước trên",
                f"${fmt_tex(m_soda_all, 2)}\\text{{ g}}$",
                f"$n_{{\\text{{Na}}_2\\text{{CO}}_3}} = n_{{\\text{{Ca}}^{{2+}}}} + n_{{\\text{{Mg}}^{{2+}}}} = {fmt_tex(n_ca_hco3 + n_mg_cl2, 3)}\\text{{ mol}} \\Rightarrow m = {fmt_tex(m_soda_all, 2)}\\text{{ g}}$.",
            ),
        ],
        distractors=[
            (f"${fmt_tex(n_mg_cl2 * 106, 2)}\\text{{ g}}$", "chỉ tính cho MgCl₂ mà bỏ sót Ca(HCO₃)₂"),
            ("Nước mềm vì tổng nồng độ muối rất nhỏ", "nước chứa ion Ca²⁺ và Mg²⁺ nồng độ đáng kể nên là nước cứng toàn phần"),
        ],
    )


def _p3_alum_metal_props(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Phèn chua KAl(SO4)2.12H2O (M = 474) với khối lượng mẫu biến đổi -> tính khối lượng nước kết tinh
        # Every sample mass is a clean multiple of 0.05 mol * 474 = 23.7 g
        m_alum_sample = Fraction(237 * rng.choice(list(range(1, 25))), 10)
        n_alum = m_alum_sample / 474
        m_water_cryst = n_alum * 12 * 18
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Phèn chua có công thức {ce('KAl(SO4)2.12H2O')} ($M = 474$) được dùng rộng rãi để làm trong nước đục và cầm màu nhuộm vải. "
                f"Xét một mẫu tinh thể phèn chua tinh khiết nặng ${fmt_tex(m_alum_sample, 1)}\\text{{ g}}$. "
                f"Ghép mỗi nội dung ở Cột I (1–4) với thông tin đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Cơ chế làm trong nước đục của phèn chua",
                    "Ion $\\ce{Al^{3+}}$ thủy phân tạo kết tủa keo $\\ce{Al(OH)3}$ kéo theo hạt cặn lơ lửng lắng xuống",
                    "Phản ứng $\\ce{Al^{3+} + 3H2O <=> Al(OH)3 v + 3H+}$ sinh keo $\\ce{Al(OH)3}$ hấp phụ chất bẩn.",
                ),
                (
                    "Môi trường của dung dịch phèn chua trong nước",
                    "Môi trường acid ($\\text{pH} < 7$) do ion $\\ce{Al^{3+}}$ thủy phân giải phóng $\\ce{H+}$",
                    "Dung dịch phèn chua có vị chát và làm quỳ tím chuyển màu đỏ nhạt.",
                ),
                (
                    "Phần trăm khối lượng nước kết tinh trong tinh thể $\\ce{KAl(SO4)2.12H2O}$",
                    "$45{,}57\\%$",
                    "$\\%m_{\\text{H}_2\\text{O}} = \\frac{12 \\cdot 18}{474} \\cdot 100\\% \\approx 45{,}57\\%$.",
                ),
                (
                    f"Khối lượng nước kết tinh có trong ${fmt_tex(m_alum_sample, 1)}\\text{{ g}}$ tinh thể phèn chua",
                    f"${fmt_tex(m_water_cryst, 1)}\\text{{ g}}$",
                    f"$n_{{\\text{{phèn}}}} = \\frac{{{fmt_tex(m_alum_sample, 1)}}}{{474}} = {fmt_tex(n_alum, 2)}\\text{{ mol}} \\Rightarrow m_{{\\text{{H}}_2\\text{{O}}}} = {fmt_tex(n_alum, 2)} \\cdot 216 = {fmt_tex(m_water_cryst, 1)}\\text{{ g}}$.",
                ),
            ],
            distractors=[
                ("Môi trường base mạnh ($\\text{pH} > 11$) do ion $\\ce{K+}$ thủy phân", "ion K⁺ không bị thủy phân; ion Al³⁺ thủy phân tạo môi trường acid"),
                (f"${fmt_tex(m_alum_sample - m_water_cryst, 1)}\\text{{ g}}$", "là khối lượng muối khan KAl(SO₄)₂, không phải khối lượng nước kết tinh"),
            ],
        )
    else:
        # Tính chất vật lí kim loại & ứng dụng thực tiễn (kèm 1 ý tính khối lượng từ khối lượng riêng D của Al)
        v_al_cm3 = rng.choice([10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 80, 100, 120, 150, 200])
        m_al_g = Fraction(v_al_cm3 * 27, 10)  # D_Al = 2.7 g/cm3
        return build_part3_item(
            rng=rng,
            code=code,
            item_id=item_id,
            exam_id=exam_id,
            number=number,
            instruction=(
                f"Xét tính chất vật lí nổi bật và ứng dụng của các kim loại tiêu biểu "
                f"(cho khối lượng riêng của nhôm $D_{{\\text{{Al}}}} = 2{{,}}7\\text{{ g/cm}}^3$, xét một khối nhôm đặc thể tích ${v_al_cm3}\\text{{ cm}}^3$). "
                f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
            ),
            pairs=[
                (
                    "Tungsten ($\\ce{W}$) – kim loại có nhiệt độ nóng chảy cao nhất ($3410^\\circ\\text{C}$)",
                    "Dùng làm dây tóc bóng đèn sợi đốt chịu nhiệt độ phát sáng rất cao",
                    "Nhiệt độ nóng chảy cực cao giúp dây tóc W bền nhiệt không bị đứt khi nóng sáng.",
                ),
                (
                    "Chromium ($\\ce{Cr}$) – kim loại cứng nhất trong bảng tuần hoàn",
                    "Dùng mạ bảo vệ chống gỉ, chế tạo thép không gỉ và có thể rạch được thủy tinh",
                    "Chromium siêu cứng và thụ động hóa tốt trong không khí ẩm.",
                ),
                (
                    "Mercury ($\\ce{Hg}$) – kim loại duy nhất ở thể lỏng tại nhiệt độ thường",
                    "Dùng trong nhiệt kế thủy ngân truyền thống ($t_{\\text{nc}} = -39^\\circ\\text{C}$)",
                    "Thủy ngân giãn nở nhiệt đều và không làm ướt thành ống thủy tinh.",
                ),
                (
                    f"Khối lượng của khối nhôm đặc ($\\ce{{Al}}$) thể tích ${v_al_cm3}\\text{{ cm}}^3$",
                    f"${fmt_tex(m_al_g, 1)}\\text{{ g}}$",
                    f"$m = D \\cdot V = 2{{,}}7 \\cdot {v_al_cm3} = {fmt_tex(m_al_g, 1)}\\text{{ g}}$.",
                ),
            ],
            distractors=[
                ("Kim loại nhẹ nhất ($D = 0{,}53\\text{ g/cm}^3$), nổi trên dầu hỏa", "mô tả lithium (Li), không nằm trong cột trái"),
                (f"${fmt_tex(m_al_g * 2, 1)}\\text{{ g}}$", "nhầm khối lượng riêng của nhôm"),
            ],
        )


# ---------------------------------------------------------------------------
# General Chemistry 10-11 Pool (2 topics)
# ---------------------------------------------------------------------------
def _p3_intermolecular(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    # Tương tác Van der Waals & Liên kết hydrogen (đa dạng các cặp so sánh + 1 cặp phân tử khối cụ thể)
    pair4_variants = [
        (
            "So sánh nhiệt độ sôi của acetic acid ($\\ce{CH3COOH}$, $M=60$) và propan-1-ol ($\\ce{C3H7OH}$, $M=60$)",
            "$\\ce{CH3COOH}$ sôi cao hơn ($118^\\circ\\text{C} > 97^\\circ\\text{C}$) do tạo liên kết hydrogen dạng dimer bền hơn",
            "Nhóm $-\\text{COOH}$ phân cực mạnh hơn nhóm $-\\text{OH}$ và tạo liên kết hydrogen liên phân tử bền vững.",
        ),
        (
            "So sánh nhiệt độ sôi của $\\ce{HF}$ ($M=20$) và $\\ce{HCl}$ ($M=36{,}5$)",
            "$\\ce{HF}$ sôi cao hơn hẳn ($19{,}5^\\circ\\text{C} > -85^\\circ\\text{C}$) nhờ tạo được liên kết hydrogen liên phân tử",
            "Nguyên tử F có độ âm điện lớn nhất ($3{,}98$) và bán kính nhỏ giúp $\\ce{HF}$ tạo liên kết hydrogen mạnh.",
        ),
        (
            "So sánh nhiệt độ sôi của $\\ce{NH3}$ ($M=17$) và $\\ce{PH3}$ ($M=34$)",
            "$\\ce{NH3}$ sôi cao hơn ($-33^\\circ\\text{C} > -87{,}7^\\circ\\text{C}$) nhờ tạo liên kết hydrogen giữa các phân tử",
            "Nguyên tử N có độ âm điện lớn hơn P nhiều nên $\\ce{NH3}$ tạo được liên kết hydrogen còn $\\ce{PH3}$ thì không.",
        ),
        (
            "So sánh nhiệt độ sôi của pentane ($\\ce{C5H12}$) và neopentane ($\\ce{C(CH3)4}$)",
            "Pentane mạch thẳng sôi cao hơn ($36^\\circ\\text{C} > 9{,}5^\\circ\\text{C}$) do diện tích tiếp xúc lớn làm tương tác van der Waals mạnh hơn",
            "Cùng phân tử khối ($M=72$), phân tử càng ít phân nhánh thì diện tích tiếp xúc càng lớn, lực van der Waals càng mạnh.",
        ),
        (
            "So sánh nhiệt độ sôi của ethyl acetate ($\\ce{CH3COOC2H5}$, $M=88$) và butanoic acid ($\\ce{C3H7COOH}$, $M=88$)",
            "Butanoic acid sôi cao hơn nhiều ($164^\\circ\\text{C} > 77^\\circ\\text{C}$) vì có liên kết hydrogen liên phân tử còn ester không có",
            "Ester không có nguyên tử H gắn trực tiếp với O nên không tạo liên kết hydrogen giữa các phân tử.",
        ),
    ]
    p4_q, p4_a, p4_e = pair4_variants[(exam_num + rng.randint(0, len(pair4_variants) - 1)) % len(pair4_variants)]
    context_tag = rng.choice([
        "áp suất khí quyển tiêu chuẩn $1\\text{ bar}$",
        "điều kiện thí nghiệm chuẩn ($p = 1\\text{ bar}$)",
        "áp suất thường $1\\text{ atm}$",
        "điều kiện phòng thí nghiệm phổ thông",
        "khảo sát nhiệt động học ở áp suất thường",
        "môi trường áp suất chuẩn $100\\text{ kPa}$",
        "hệ khảo sát hóa lí ở áp suất $1\\text{ bar}$",
        "thí nghiệm đo nhiệt độ sôi tại áp suất tiêu chuẩn",
        "nghiên cứu cấu trúc phân tử ở áp suất khí quyển",
        "bài thực hành hóa đại cương ở áp suất $1\\text{ bar}$",
    ])
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Xét ảnh hưởng của liên kết hydrogen và tương tác van der Waals đến tính chất vật lí các chất (tại {context_tag}). "
            f"Ghép mỗi hiện tượng ở Cột I (1–4) với lời giải thích hóa học đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Nước ($\\ce{H2O}$, $M=18$) sôi ở $100^\\circ\\text{C}$, cao hơn nhiều so với $\\ce{H2S}$ ($M=34$, sôi ở $-60^\\circ\\text{C}$)",
                "Các phân tử $\\ce{H2O}$ tạo mạng lưới liên kết hydrogen liên phân tử bền vững",
                "Độ âm điện lớn và kích thước nhỏ của nguyên tử O giúp $\\ce{H2O}$ tạo liên kết hydrogen mạnh.",
            ),
            (
                "Nhiệt độ sôi các halogen tăng dần: $\\ce{F2} < \\ce{Cl2} < \\ce{Br2} < \\ce{I2}$",
                "Số electron và khối lượng phân tử tăng làm tương tác van der Waals tăng mạnh",
                "Các đơn chất halogen không phân cực nên nhiệt độ sôi phụ thuộc chủ yếu vào tương tác van der Waals.",
            ),
            (
                "Ethanol ($\\ce{C2H5OH}$) tan vô hạn trong nước, còn dimethyl ether ($\\ce{CH3OCH3}$) ít tan",
                "Ethanol có nhóm $-\\text{OH}$ tạo được liên kết hydrogen bền với các phân tử nước",
                "Đồng phân ethanol có H linh động nên tạo liên kết hydrogen tốt với nước hơn dimethyl ether.",
            ),
            (p4_q, p4_a, p4_e),
        ],
        distractors=[
            ("Do $\\ce{H2O}$ là hợp chất ion có mạng tinh thể ion rất bền", "nước là hợp chất cộng hóa trị phân cực, không phải hợp chất ion"),
            ("Do bán kính nguyên tử halogen giảm dần từ $\\ce{F}$ đến $\\ce{I}$", "ngược lại, bán kính nguyên tử tăng dần từ F đến I"),
        ],
    )


def _p3_separation_kinetics(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int, exam_num: int
) -> Dict[str, Any]:
    # Phương pháp tách chất (sắc kí cột, chiết, chưng cất, kết tinh) + Quy tắc tốc độ phản ứng Van 't Hoff
    gamma = rng.choice([2, 3, 4])
    t1 = rng.choice([15, 20, 25, 30, 35, 40])
    dt = rng.choice([10, 20, 30, 40])
    t2 = t1 + dt
    factor = gamma ** (dt // 10)
    wrong_factor = gamma * (dt // 10)
    if wrong_factor == factor:
        wrong_factor = factor * 2

    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=(
            f"Xét các phương pháp tách biệt – tinh chế hợp chất hữu cơ và quy tắc nhiệt độ van 't Hoff về tốc độ phản ứng "
            f"(biết một phản ứng hóa học có hệ số nhiệt độ $\\gamma = {gamma}$ khi tăng nhiệt độ từ ${t1}^\\circ\\text{{C}}$ lên ${t2}^\\circ\\text{{C}}$). "
            f"Ghép mỗi nội dung ở Cột I (1–4) với đáp án đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Tách các sắc tố thực vật (carotenoid, chlorophyll) có khả năng hấp phụ khác nhau trên silica gel",
                "Phương pháp sắc kí cột (dựa vào sự phân bố khác nhau giữa pha động và pha tĩnh)",
                "Chất hấp phụ yếu hơn trên pha tĩnh di chuyển nhanh hơn theo pha động và ra khỏi cột trước.",
            ),
            (
                "Tách tinh dầu sả (không tan và nhẹ hơn nước) khỏi hỗn hợp tinh dầu – nước sau chưng cất",
                "Phương pháp chiết lỏng – lỏng bằng phễu chiết",
                "Hai chất lỏng không trộn lẫn tách thành hai lớp rõ rệt nên mở khóa phễu chiết xả lớp nước phía dưới.",
            ),
            (
                "Tách ethanol ($t_s = 78{,}3^\\circ\\text{C}$) khỏi hỗn hợp ethanol – nước sau quá trình lên men",
                "Phương pháp chưng cất phân đoạn dựa vào sự khác nhau về nhiệt độ sôi",
                "Chất có nhiệt độ sôi thấp hơn (ethanol) bay hơi trước và được ngưng tụ thu ở bình hứng.",
            ),
            (
                f"Hệ số tăng tốc độ phản ứng khi tăng nhiệt độ từ ${t1}^\\circ\\text{{C}}$ lên ${t2}^\\circ\\text{{C}}$ (biết $\\gamma = {gamma}$)",
                f"Tăng gấp ${factor}$ lần",
                f"Theo quy tắc van 't Hoff: $\\frac{{v_2}}{{v_1}} = \\gamma^{{\\frac{{t_2 - t_1}}{{10}}}} = {gamma}^{{\\frac{{{dt}}}{{10}}}} = {factor}$ lần.",
            ),
        ],
        distractors=[
            (f"Tăng gấp ${wrong_factor}$ lần", "tính nhầm lũy thừa thành phép nhân tuyến tính"),
            ("Phương pháp lọc thường qua giấy lọc để tách ethanol khỏi nước", "ethanol tan vô hạn trong nước nên không thể lọc thường"),
        ],
    )


# ---------------------------------------------------------------------------
# Topic Pool Registry & Balanced Shuffled Assembly (2 Org + 2 Inorg + 1 Gen)
# ---------------------------------------------------------------------------
Part3Fn = Callable[[random.Random, str, str, str, int, int], Dict[str, Any]]

P3_ORGANIC_POOL: List[Tuple[str, Part3Fn]] = [
    ("p3_esterification", _p3_esterification),
    ("p3_fat_saponification", _p3_fat_saponification),
    ("p3_fermentation_carb", _p3_fermentation_carb),
    ("p3_amine_amino", _p3_amine_amino),
    ("p3_polymer_fiber", _p3_polymer_fiber),
]

P3_INORGANIC_POOL: List[Tuple[str, Part3Fn]] = [
    ("p3_al2o3_electrolysis", _p3_al2o3_electrolysis),
    ("p3_thermite_alloy", _p3_thermite_alloy),
    ("p3_hard_water", _p3_hard_water),
    ("p3_alum_metal_props", _p3_alum_metal_props),
]

P3_GENERAL_POOL: List[Tuple[str, Part3Fn]] = [
    ("p3_intermolecular", _p3_intermolecular),
    ("p3_separation_kinetics", _p3_separation_kinetics),
]


def generate_part3(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
    seen_fingerprints: set | None = None,
) -> List[Dict[str, Any]]:
    """Generate 5 Part 3 matching questions (2 Organic + 2 Inorganic + 1 General), shuffled across Q16-Q20."""
    ep = f"e{exam_num:03d}"
    selected: List[Tuple[str, Part3Fn]] = []
    selected.extend(rng.sample(P3_ORGANIC_POOL, 2))
    selected.extend(rng.sample(P3_INORGANIC_POOL, 2))
    selected.extend(rng.sample(P3_GENERAL_POOL, 1))
    rng.shuffle(selected)

    items: List[Dict[str, Any]] = []
    for idx, (_tid, fn) in enumerate(selected, start=1):
        q_num = 15 + idx  # 16..20
        code = f"hh3_{ep}_{idx:02d}"
        item_id = f"{exam_id}-p3-q{q_num}"
        item = fn(rng, code, item_id, exam_id, q_num, exam_num)
        if seen_fingerprints is not None:
            fp = (
                item.get("instruction", "").strip(),
                tuple(sorted(p["text"] for p in item.get("prompts", []))),
            )
            attempts = 0
            while fp in seen_fingerprints and attempts < 50:
                item = fn(rng, code, item_id, exam_id, q_num, exam_num + attempts + 1)
                fp = (
                    item.get("instruction", "").strip(),
                    tuple(sorted(p["text"] for p in item.get("prompts", []))),
                )
                attempts += 1
            seen_fingerprints.add(fp)
        items.append(item)
    return items
