"""Part 4 (Questions 21-25, Short Answer) generator for V-SAT Chemistry GDPT 2018.

Uses a 9-topic pool across 4 domains (General/Thermochem, Electrochem/Titration,
Inorganic/Equilibrium/Fertilizer, Organic/Real-world Solutions), picking 5 distinct
topics per exam with balanced coverage and shuffling them across Q21-Q25.
"""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Callable, Dict, List, Tuple

from .svg_plotter import plot_titration_setup
from .utils import (
    ATOMIC_MASS,
    E0_TABLE,
    FARADAY,
    V_M,
    build_part4_blank,
    build_part4_group,
    ce,
    fmt_signed_tex,
    fmt_tex,
    make_table,
    molar_mass,
)


def _cleanup_blank_svgs(blank: Dict[str, Any], assets_dir: Path) -> None:
    img = blank.get("image")
    if isinstance(img, str) and img.endswith(".svg"):
        p = assets_dir / Path(img).name
        if p.exists():
            p.unlink()


# ---------------------------------------------------------------------------
# Topic 1 (General): Đếm tổng hợp (kim loại + H2O/acid, đồng phân, phức VB, phát biểu)
# ---------------------------------------------------------------------------
def _p4_counting_vb(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 3)) % 4
    if sub == 0:
        # Đếm số kim loại tác dụng với nước ở nhiệt độ thường (tập ngẫu nhiên 6 kim loại)
        react_water = [("Na", True), ("K", True), ("Ca", True), ("Ba", True), ("Li", True)]
        no_water = [("Fe", False), ("Cu", False), ("Ag", False), ("Al", False), ("Zn", False), ("Mg", False), ("Ni", False)]
        k_yes = rng.choice([2, 3, 4])
        picked = rng.sample(react_water, k_yes) + rng.sample(no_water, 6 - k_yes)
        rng.shuffle(picked)
        names_tex = ", ".join(ce(sym) for sym, _ in picked)
        yes_tex = ", ".join(ce(sym) for sym, ok in picked if ok)
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Cho dãy gồm $6$ kim loại sau: {names_tex}. "
                f"Có bao nhiêu kim loại trong dãy trên phản ứng mạnh với nước ở nhiệt độ thường giải phóng khí {ce('H2')}?"
            ),
            correct_val=k_yes,
            unit="kim loại",
            decimals=0,
            explanation_vi=(
                f"Các kim loại nhóm IA ({ce('Li')}, {ce('Na')}, {ce('K')}) và nhóm IIA ({ce('Ca')}, {ce('Ba')}) phản ứng mạnh với nước ở nhiệt độ thường. "
                f"Trong dãy trên có đúng ${k_yes}$ kim loại thỏa mãn là: {yes_tex}."
            ),
        )
    elif sub == 1:
        # Đếm số liên kết cộng hóa trị trong 1 ion phức / phức trung hòa theo thuyết VB
        complexes = [
            ("[Cu(NH3)4]^{2+}", "NH3", 4, 3, 16, "4 liên kết cho – nhận $\\ce{Cu^{2+} <- NH3}$ và $4 \\cdot 3 = 12$ liên kết $\\ce{N-H}$"),
            ("[Ag(NH3)2]+", "NH3", 2, 3, 8, "2 liên kết cho – nhận $\\ce{Ag+ <- NH3}$ và $2 \\cdot 3 = 6$ liên kết $\\ce{N-H}$"),
            ("[Zn(NH3)4]^{2+}", "NH3", 4, 3, 16, "4 liên kết cho – nhận $\\ce{Zn^{2+} <- NH3}$ và $4 \\cdot 3 = 12$ liên kết $\\ce{N-H}$"),
            ("[Co(NH3)6]^{3+}", "NH3", 6, 3, 24, "6 liên kết cho – nhận $\\ce{Co^{3+} <- NH3}$ và $6 \\cdot 3 = 18$ liên kết $\\ce{N-H}$"),
            ("[Cr(NH3)6]^{3+}", "NH3", 6, 3, 24, "6 liên kết cho – nhận $\\ce{Cr^{3+} <- NH3}$ và $6 \\cdot 3 = 18$ liên kết $\\ce{N-H}$"),
            ("[Cu(H2O)6]^{2+}", "H2O", 6, 2, 18, "6 liên kết cho – nhận $\\ce{Cu^{2+} <- OH2}$ và $6 \\cdot 2 = 12$ liên kết $\\ce{O-H}$"),
            ("[Fe(H2O)6]^{3+}", "H2O", 6, 2, 18, "6 liên kết cho – nhận $\\ce{Fe^{3+} <- OH2}$ và $6 \\cdot 2 = 12$ liên kết $\\ce{O-H}$"),
            ("[Co(H2O)6]^{2+}", "H2O", 6, 2, 18, "6 liên kết cho – nhận $\\ce{Co^{2+} <- OH2}$ và $6 \\cdot 2 = 12$ liên kết $\\ce{O-H}$"),
            ("[Ni(NH3)6]^{2+}", "NH3", 6, 3, 24, "6 liên kết cho – nhận $\\ce{Ni^{2+} <- NH3}$ và $6 \\cdot 3 = 18$ liên kết $\\ce{N-H}$"),
            ("[Al(H2O)6]^{3+}", "H2O", 6, 2, 18, "6 liên kết cho – nhận $\\ce{Al^{3+} <- OH2}$ và $6 \\cdot 2 = 12$ liên kết $\\ce{O-H}$"),
        ]
        formula, lig, n_lig, bonds_per, total_b, detail = complexes[(exam_num + rng.randint(0, len(complexes) - 1)) % len(complexes)]
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Theo thuyết liên kết hóa trị (thuyết VB), trong ion phức {ce(formula)}, mỗi phối tử {ce(lig)} tạo $1$ liên kết cho – nhận "
                f"với nguyên tử trung tâm và bên trong mỗi phân tử {ce(lig)} chứa ${bonds_per}$ liên kết cộng hóa trị đơn. "
                f"Tổng số liên kết cộng hóa trị có trong một ion phức {ce(formula)} là bao nhiêu?"
            ),
            correct_val=total_b,
            unit="liên kết",
            decimals=0,
            explanation_vi=f"Ion phức {ce(formula)} chứa {detail}. Vậy tổng số liên kết cộng hóa trị là ${n_lig} + {n_lig} \\cdot {bonds_per} = {total_b}$.",
        )
    elif sub == 2:
        # Đếm số chất tham gia phản ứng tráng bạc / hòa tan Cu(OH)2 (tổ hợp ngẫu nhiên 6 chất)
        mode = rng.choice(["tollens", "cuoh2"])
        if mode == "tollens":
            yes_pool = ["glucose", "fructose", "maltose", f"methyl formate ({ce('HCOOCH3')})", f"ethyl formate ({ce('HCOOC2H5')})", f"acetaldehyde ({ce('CH3CHO')})"]
            no_pool = ["saccharose", "tinh bột", "cellulose", f"methyl acetate ({ce('CH3COOCH3')})", "ethanol", "glycerol"]
            k_yes = rng.choice([2, 3, 4])
            picked = rng.sample(yes_pool, k_yes) + rng.sample(no_pool, 6 - k_yes)
            yes_set = set(yes_pool)
            rng.shuffle(picked)
            yes_chosen = [x for x in picked if x in yes_set]
            return build_part4_blank(
                index=index,
                number=number,
                prompt=(
                    f"Cho dãy gồm $6$ chất hữu cơ sau: {', '.join(picked)}. "
                    f"Có bao nhiêu chất trong dãy tham gia trực tiếp phản ứng tráng bạc khi đun nóng với thuốc thử Tollens ({ce('[Ag(NH3)2]OH')})?"
                ),
                correct_val=k_yes,
                unit="chất",
                decimals=0,
                explanation_vi=f"Các chất tham gia trực tiếp phản ứng tráng bạc gồm ${k_yes}$ chất: {', '.join(yes_chosen)}.",
            )
        else:
            yes_pool = ["glucose", "fructose", "saccharose", "glycerol", "ethylene glycol"]
            no_pool = ["ethanol", "methanol", "ethyl acetate", "tinh bột", "methyl acetate", "diethyl ether"]
            k_yes = rng.choice([2, 3, 4])
            picked = rng.sample(yes_pool, k_yes) + rng.sample(no_pool, 6 - k_yes)
            yes_set = set(yes_pool)
            rng.shuffle(picked)
            yes_chosen = [x for x in picked if x in yes_set]
            return build_part4_blank(
                index=index,
                number=number,
                prompt=(
                    f"Cho dãy gồm $6$ chất hữu cơ sau: {', '.join(picked)}. "
                    f"Có bao nhiêu chất trong dãy hòa tan được kết tủa {ce('Cu(OH)2')} ở nhiệt độ thường tạo dung dịch phức màu xanh lam?"
                ),
                correct_val=k_yes,
                unit="chất",
                decimals=0,
                explanation_vi=f"Các hợp chất có từ $2$ nhóm {ce('-OH')} liền kề trở lên hòa tan {ce('Cu(OH)2')} tạo phức xanh lam gồm ${k_yes}$ chất: {', '.join(yes_chosen)}.",
            )
    else:
        # Đếm số đồng phân cấu tạo
        iso_cases = [
            ("C4H8O2", "ester no, đơn chức, mạch hở", 4, f"{ce('HCOOCH2CH2CH3')}, {ce('HCOOCH(CH3)2')}, {ce('CH3COOC2H5')} và {ce('C2H5COOCH3')}"),
            ("C4H10O", "alcohol no, đơn chức, mạch hở", 4, "butan-1-ol, butan-2-ol, 2-methylpropan-1-ol và 2-methylpropan-2-ol"),
            ("C3H9N", "amine no, đơn chức, mạch hở", 4, "propan-1-amine, propan-2-amine, N-methylethanamine và N,N-dimethylmethanamine"),
            ("C4H11N", "amine bậc một, no, đơn chức, mạch hở", 4, "butan-1-amine, butan-2-amine, 2-methylpropan-1-amine và 2-methylpropan-2-amine"),
            ("C5H10O2", "carboxylic acid no, đơn chức, mạch hở", 4, "pentanoic acid, 3-methylbutanoic acid, 2-methylbutanoic acid và 2,2-dimethylpropanoic acid"),
            ("C4H8O2", "carboxylic acid hoặc ester đơn chức, mạch hở", 6, "2 đồng phân carboxylic acid và 4 đồng phân ester"),
            ("C3H6O2", "carboxylic acid hoặc ester đơn chức, mạch hở", 3, "1 đồng phân carboxylic acid (propanoic acid) và 2 đồng phân ester"),
        ]
        form, kind, ans_n, detail = iso_cases[(exam_num + rng.randint(0, len(iso_cases) - 1)) % len(iso_cases)]
        return build_part4_blank(
            index=index,
            number=number,
            prompt=f"Ứng với công thức phân tử {ce(form)}, có tổng cộng bao nhiêu đồng phân cấu tạo thuộc loại {kind}?",
            correct_val=ans_n,
            unit="đồng phân",
            decimals=0,
            explanation_vi=f"Ứng với {ce(form)} có đúng ${ans_n}$ đồng phân cấu tạo thuộc loại {kind}: {detail}.",
        )


# ---------------------------------------------------------------------------
# Topic 2 (General): Nhiệt hóa học Lớp 10 (ΔfH°298, năng lượng liên kết Eb, đốt nhiên liệu)
# ---------------------------------------------------------------------------
def _p4_thermochemistry(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 2)) % 3
    if sub == 0:
        # Tính ΔrH°298 từ bảng ΔfH°298 (đa dạng phản ứng)
        rxns = [
            ("C2H5OH(l) + 3O2(g) -> 2CO2(g) + 3H2O(l)", "ethanol", [("$\\ce{C2H5OH(l)}$", Fraction(-2776, 10)), ("$\\ce{O2(g)}$", Fraction(0)), ("$\\ce{CO2(g)}$", Fraction(-3935, 10)), ("$\\ce{H2O(l)}$", Fraction(-2858, 10))], Fraction(-13668, 10), "2(-393{,}5) + 3(-285{,}8) - (-277{,}6)"),
            ("C3H8(g) + 5O2(g) -> 3CO2(g) + 4H2O(l)", "propane", [("$\\ce{C3H8(g)}$", Fraction(-1047, 10)), ("$\\ce{O2(g)}$", Fraction(0)), ("$\\ce{CO2(g)}$", Fraction(-3935, 10)), ("$\\ce{H2O(l)}$", Fraction(-2858, 10))], Fraction(-22190, 10), "3(-393{,}5) + 4(-285{,}8) - (-104{,}7)"),
            ("C4H10(g) + 6,5O2(g) -> 4CO2(g) + 5H2O(l)", "butane", [("$\\ce{C4H10(g)}$", Fraction(-1256, 10)), ("$\\ce{O2(g)}$", Fraction(0)), ("$\\ce{CO2(g)}$", Fraction(-3935, 10)), ("$\\ce{H2O(l)}$", Fraction(-2858, 10))], Fraction(-28774, 10), "4(-393{,}5) + 5(-285{,}8) - (-125{,}6)"),
            ("CH3OH(l) + 1,5O2(g) -> CO2(g) + 2H2O(l)", "methanol", [("$\\ce{CH3OH(l)}$", Fraction(-2386, 10)), ("$\\ce{O2(g)}$", Fraction(0)), ("$\\ce{CO2(g)}$", Fraction(-3935, 10)), ("$\\ce{H2O(l)}$", Fraction(-2858, 10))], Fraction(-7265, 10), "(-393{,}5) + 2(-285{,}8) - (-238{,}6)"),
            ("C2H2(g) + 2,5O2(g) -> 2CO2(g) + H2O(l)", "acetylene", [("$\\ce{C2H2(g)}$", Fraction(2274, 10)), ("$\\ce{O2(g)}$", Fraction(0)), ("$\\ce{CO2(g)}$", Fraction(-3935, 10)), ("$\\ce{H2O(l)}$", Fraction(-2858, 10))], Fraction(-13002, 10), "2(-393{,}5) + (-285{,}8) - (+227{,}4)"),
            ("2Al(s) + Fe2O3(s) -> Al2O3(s) + 2Fe(s)", "nhiệt nhôm", [("$\\ce{Fe2O3(s)}$", Fraction(-8242, 10)), ("$\\ce{Al2O3(s)}$", Fraction(-16757, 10)), ("$\\ce{Al(s)}$", Fraction(0)), ("$\\ce{Fe(s)}$", Fraction(0))], Fraction(-8515, 10), "(-1675{,}7) - (-824{,}2)"),
        ]
        rxn_str, label, cols, dr_h, formula_s = rxns[(exam_num + rng.randint(0, len(rxns) - 1)) % len(rxns)]
        ask_abs = rng.choice([True, False])
        tbl = make_table(
            title="Nhiệt tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$) của các chất ở $25^\\circ\\text{C}$, $1\\text{ bar}$",
            headers=["Chất"] + [c[0] for c in cols],
            rows=[["$\\Delta_f H^\\circ_{298}\\ (\\text{kJ/mol})$"] + [f"${fmt_signed_tex(c[1], 1)}$" if c[1] != 0 else "$0$" for c in cols]],
        )
        if ask_abs:
            q_ask = "tính độ lớn nhiệt lượng tỏa ra ($|\\Delta_r H^\\circ_{298}}|$) của phản ứng trên theo đơn vị $\\text{kJ}$ (làm tròn đến $1$ chữ số sau dấu phẩy)."
            # Fix brace typo cleanly below
            q_ask = "tính độ lớn nhiệt lượng tỏa ra ($|\\Delta_r H^\\circ_{298}|$) của phản ứng trên theo đơn vị $\\text{kJ}$ (làm tròn đến hàng phần chục)."
            ans_val = -dr_h
            exp_tail = f"Suy ra độ lớn nhiệt lượng tỏa ra là ${fmt_tex(ans_val, 1)}\\text{{ kJ}}$."
        else:
            q_ask = "tính giá trị biến thiên enthalpy chuẩn $\\Delta_r H^\\circ_{298}$ của phản ứng trên theo đơn vị $\\text{kJ}$ (nhập đầy đủ dấu âm nếu phản ứng tỏa nhiệt, làm tròn đến hàng phần chục)."
            ans_val = dr_h
            exp_tail = f"Vậy $\\Delta_r H^\\circ_{{298}} = {fmt_signed_tex(dr_h, 1)}\\text{{ kJ}}$."
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Xét phương trình nhiệt hóa học ({label}) ở điều kiện chuẩn:\n"
                f"$$\\ce{{{rxn_str}}}$$\n"
                f"Dựa vào bảng nhiệt tạo thành chuẩn dưới đây, {q_ask}"
            ),
            correct_val=ans_val,
            unit="kJ",
            decimals=1,
            tables=[tbl],
            explanation_vi=f"$\\Delta_r H^\\circ_{{298}} = \\sum \\Delta_f H^\\circ(\\text{{sp}}) - \\sum \\Delta_f H^\\circ(\\text{{cđ}}) = {formula_s} = {fmt_signed_tex(dr_h, 1)}\\text{{ kJ}}$. {exp_tail}",
        )
    elif sub == 1:
        # Tính ΔrH°298 từ bảng năng lượng liên kết Eb (kJ/mol)
        eb_cases = [
            (
                "H2(g) + Cl2(g) -> 2HCl(g)",
                [("H–H", 436), ("Cl–Cl", 243), ("H–Cl", 432)],
                436 + 243 - 2 * 432,  # -185 kJ
                "E_b(\\text{H-H}) + E_b(\\text{Cl-Cl}) - 2 E_b(\\text{H-Cl}) = 436 + 243 - 2 \\cdot 432",
            ),
            (
                "N2(g) + 3H2(g) -> 2NH3(g)",
                [("N≡N", 945), ("H–H", 436), ("N–H", 391)],
                945 + 3 * 436 - 6 * 391,  # -93 kJ
                "E_b(\\text{N}\\equiv\\text{N}) + 3 E_b(\\text{H-H}) - 6 E_b(\\text{N-H}) = 945 + 3 \\cdot 436 - 6 \\cdot 391",
            ),
            (
                "CH4(g) + 2O2(g) -> CO2(g) + 2H2O(g)",
                [("C–H", 414), ("O=O", 498), ("C=O", 799), ("O–H", 464)],
                4 * 414 + 2 * 498 - (2 * 799 + 4 * 464),  # 1656+996 - (1598+1856) = -802 kJ
                "4 E_b(\\text{C-H}) + 2 E_b(\\text{O=O}) - 2 E_b(\\text{C=O}) - 4 E_b(\\text{O-H}) = 4 \\cdot 414 + 2 \\cdot 498 - 2 \\cdot 799 - 4 \\cdot 464",
            ),
            (
                "C2H4(g) + H2(g) -> C2H6(g)",
                [("C=C", 612), ("C–H", 414), ("H–H", 436), ("C–C", 347)],
                612 + 4 * 414 + 436 - (347 + 6 * 414),  # 612 + 436 - 347 - 828 = -127 kJ
                "E_b(\\text{C=C}) + E_b(\\text{H-H}) - E_b(\\text{C-C}) - 2 E_b(\\text{C-H}) = 612 + 436 - 347 - 2 \\cdot 414",
            ),
            (
                "2H2(g) + O2(g) -> 2H2O(g)",
                [("H–H", 436), ("O=O", 498), ("O–H", 464)],
                2 * 436 + 498 - 4 * 464,  # 872 + 498 - 1856 = -486 kJ
                "2 E_b(\\text{H-H}) + E_b(\\text{O=O}) - 4 E_b(\\text{O-H}) = 2 \\cdot 436 + 498 - 4 \\cdot 464",
            ),
            (
                "CH4(g) + Cl2(g) -> CH3Cl(g) + HCl(g)",
                [("C–H", 414), ("Cl–Cl", 243), ("C–Cl", 339), ("H–Cl", 432)],
                414 + 243 - (339 + 432),  # -114 kJ
                "E_b(\\text{C-H}) + E_b(\\text{Cl-Cl}) - E_b(\\text{C-Cl}) - E_b(\\text{H-Cl}) = 414 + 243 - 339 - 432",
            ),
        ]
        rxn_str, bonds, dr_h, calc_tex = eb_cases[(exam_num + rng.randint(0, len(eb_cases) - 1)) % len(eb_cases)]
        tbl = make_table(
            title="Bảng năng lượng liên kết trung bình ($E_b$) ở điều kiện chuẩn",
            headers=["Liên kết"] + [b[0] for b in bonds],
            rows=[["$E_b\\ (\\text{kJ/mol})$"] + [f"${b[1]}$" for b in bonds]],
        )
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Xét phản ứng hóa học trong pha khí ở điều kiện chuẩn:\n"
                f"$$\\ce{{{rxn_str}}}$$\n"
                f"Dựa vào bảng năng lượng liên kết dưới đây, hãy tính giá trị biến thiên enthalpy chuẩn $\\Delta_r H^\\circ_{{298}}$ của phản ứng theo đơn vị $\\text{{kJ}}$ (nhập đầy đủ dấu âm nếu phản ứng tỏa nhiệt)."
            ),
            correct_val=dr_h,
            unit="kJ",
            decimals=0,
            tables=[tbl],
            explanation_vi=f"$\\Delta_r H^\\circ_{{298}} = \\sum E_b(\\text{{cđ}}) - \\sum E_b(\\text{{sp}}) = {calc_tex} = {dr_h}\\text{{ kJ}}$.",
        )
    else:
        # Tính khối lượng graphite đốt cháy để đun sôi V kg nước từ t1 lên 100°C (hiệu suất H%)
        m_water = Fraction(rng.choice([2, 3, 4, 5, 6, 8]), 1)  # kg
        t1 = Fraction(rng.choice([20, 25, 30]), 1)
        eff = Fraction(rng.choice([60, 70, 75, 80]), 100)
        q_water = m_water * Fraction(42, 10) * (100 - t1)
        q_comb = q_water / eff
        m_c = (q_comb / Fraction(3935, 10)) * 12
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Biết phản ứng đốt cháy hoàn toàn than chì (graphite) theo phương trình {ce('C(s) + O2(g) -> CO2(g)')} có $\\Delta_r H^\\circ_{{298}} = -393{{,}}5\\text{{ kJ/mol}}$. "
                f"Cần đốt cháy tối thiểu bao nhiêu gam than chì nguyên chất để đun sôi ${fmt_tex(m_water, 0)}\\text{{ kg}}$ nước từ ${fmt_tex(t1, 0)}^\\circ\\text{{C}}$ lên $100^\\circ\\text{{C}}$, "
                f"biết nhiệt dung riêng của nước là $4{{,}}2\\text{{ kJ/(kg}}\\cdot\\text{{K)}}$ và hiệu suất hấp thụ nhiệt đạt ${fmt_tex(eff * 100, 0)}\\%$? "
                f"(Làm tròn kết quả đến hàng phần trăm)."
            ),
            correct_val=m_c,
            unit="g",
            decimals=2,
            explanation_vi=(
                f"Nhiệt lượng nước thu vào: $Q_{{\\text{{ích}}}} = {fmt_tex(m_water, 0)} \\cdot 4{{,}}2 \\cdot (100 - {fmt_tex(t1, 0)}) = {fmt_tex(q_water, 1)}\\text{{ kJ}}$.\n"
                f"Nhiệt lượng cần tỏa ra: $Q_{{\\text{{tỏa}}}} = \\frac{{{fmt_tex(q_water, 1)}}}{{{fmt_tex(eff, 2)}}} = {fmt_tex(q_comb, 2)}\\text{{ kJ}}$.\n"
                f"Khối lượng than chì cần đốt: $m_\\text{{C}} = \\frac{{{fmt_tex(q_comb, 2)}}}{{393{{,}}5}} \\cdot 12 \\approx {fmt_tex(m_c, 2)}\\text{{ g}}$."
            ),
        )


# ---------------------------------------------------------------------------
# Topic 3 (Electrochem): Pin điện hóa (E°pin chuẩn hoặc tìm E° bán pin)
# ---------------------------------------------------------------------------
def _p4_galvanic_emf(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    pairs = [
        ("Zn", "Cu", "Zn2+/Zn", "Cu2+/Cu"),
        ("Fe", "Cu", "Fe2+/Fe", "Cu2+/Cu"),
        ("Mg", "Cu", "Mg2+/Mg", "Cu2+/Cu"),
        ("Mg", "Fe", "Mg2+/Mg", "Fe2+/Fe"),
        ("Mg", "Zn", "Mg2+/Mg", "Zn2+/Zn"),
        ("Mg", "Ag", "Mg2+/Mg", "Ag+/Ag"),
        ("Zn", "Ag", "Zn2+/Zn", "Ag+/Ag"),
        ("Fe", "Ag", "Fe2+/Fe", "Ag+/Ag"),
        ("Cu", "Ag", "Cu2+/Cu", "Ag+/Ag"),
        ("Ni", "Cu", "Ni2+/Ni", "Cu2+/Cu"),
        ("Ni", "Ag", "Ni2+/Ni", "Ag+/Ag"),
        ("Zn", "Ni", "Zn2+/Zn", "Ni2+/Ni"),
        ("Pb", "Cu", "Pb2+/Pb", "Cu2+/Cu"),
        ("Pb", "Ag", "Pb2+/Pb", "Ag+/Ag"),
        ("Al", "Cu", "Al3+/Al", "Cu2+/Cu"),
        ("Al", "Fe", "Al3+/Al", "Fe2+/Fe"),
        ("Al", "Zn", "Al3+/Al", "Zn2+/Zn"),
        ("Al", "Ag", "Al3+/Al", "Ag+/Ag"),
        ("Sn", "Cu", "Sn2+/Sn", "Cu2+/Cu"),
        ("Sn", "Ag", "Sn2+/Sn", "Ag+/Ag"),
        ("Fe", "Ni", "Fe2+/Fe", "Ni2+/Ni"),
        ("Zn", "Fe", "Zn2+/Zn", "Fe2+/Fe"),
    ]
    anode, cathode, ak, ck = pairs[(exam_num + rng.randint(0, len(pairs) - 1)) % len(pairs)]
    e_a = E0_TABLE[ak]
    e_c = E0_TABLE[ck]
    e_pin = e_c - e_a
    sub = rng.choice([0, 0, 1])  # 2/3 tính E°pin, 1/3 tìm E° bán pin
    if sub == 0:
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Một pin Galvani được thiết lập ở điều kiện chuẩn ($25^\\circ\\text{{C}}$) từ hai cặp oxi hóa – khử {ce(ak.replace('/', ' / '))} và {ce(ck.replace('/', ' / '))}. "
                f"Cho biết thế điện cực chuẩn $E^\\circ_{{\\text{{{ak}}}}} = {fmt_signed_tex(e_a, 3)}\\text{{ V}}$ và "
                f"$E^\\circ_{{\\text{{{ck}}}}} = {fmt_signed_tex(e_c, 3)}\\text{{ V}}$. "
                f"Tính sức điện động chuẩn $E^\\circ_{{\\text{{pin}}}}$ của pin điện hóa trên theo đơn vị $\\text{{V}}$ (làm tròn đến hàng phần trăm)."
            ),
            correct_val=e_pin,
            unit="V",
            decimals=2,
            explanation_vi=(
                f"Do $E^\\circ_{{\\text{{{ak}}}}} < E^\\circ_{{\\text{{{ck}}}}}$ nên {ce(anode)} là anode (cực âm) và {ce(cathode)} là cathode (cực dương).\n"
                f"Sức điện động chuẩn của pin: $E^\\circ_{{\\text{{pin}}}} = E^\\circ_{{\\text{{cathode}}}} - E^\\circ_{{\\text{{anode}}}} = ({fmt_signed_tex(e_c, 3)}) - ({fmt_signed_tex(e_a, 3)}) = {fmt_tex(e_pin, 3)}\\text{{ V}} \\approx {fmt_tex(e_pin, 2)}\\text{{ V}}$."
            ),
        )
    else:
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Pin Galvani tạo bởi cặp điện cực chuẩn {ce(ak.replace('/', ' / '))} (đóng vai trò cực âm – anode) và cặp {ce(ck.replace('/', ' / '))} (đóng vai trò cực dương – cathode) "
                f"có sức điện động chuẩn đo được ở $25^\\circ\\text{{C}}$ là $E^\\circ_{{\\text{{pin}}}} = {fmt_tex(e_pin, 3)}\\text{{ V}}$. "
                f"Biết thế điện cực chuẩn $E^\\circ_{{\\text{{{ck}}}}} = {fmt_signed_tex(e_c, 3)}\\text{{ V}}$. "
                f"Tính thế điện cực chuẩn $E^\\circ_{{\\text{{{ak}}}}}$ theo đơn vị $\\text{{V}}$ (nhập đầy đủ dấu âm nếu có, làm tròn đến hàng phần trăm)."
            ),
            correct_val=e_a,
            unit="V",
            decimals=2,
            explanation_vi=(
                f"Từ $E^\\circ_{{\\text{{pin}}}} = E^\\circ_{{\\text{{cathode}}}} - E^\\circ_{{\\text{{anode}}}}$ suy ra:\n"
                f"$E^\\circ_{{\\text{{{ak}}}}} = {fmt_signed_tex(e_c, 3)} - {fmt_tex(e_pin, 3)} = {fmt_signed_tex(e_a, 3)}\\text{{ V}} \\approx {fmt_signed_tex(e_a, 2)}\\text{{ V}}$."
            ),
        )


# ---------------------------------------------------------------------------
# Topic 4 (Electrochem): Điện phân Faraday (mạ Ag/Cu, tìm M_R đkc, t Al2O3, pH NaCl)
# ---------------------------------------------------------------------------
def _p4_faraday(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    sub = (exam_num + rng.randint(0, 3)) % 4
    if sub == 0:
        # Mạ bạc hoặc đồng bằng định luật Faraday
        metal, M_m, n_e_m, salt_txt = rng.choice([
            ("Ag", Fraction(108), 1, "muối bạc ($\\ce{Ag+}$)"),
            ("Cu", Fraction(64), 2, "muối đồng(II) ($\\ce{Cu^{2+}}$)"),
            ("Ni", Fraction(59), 2, "muối nickel(II) ($\\ce{Ni^{2+}}$)"),
        ])
        k_i = rng.choice([1, 2, 3, 4, 5])
        current_a = Fraction(193 * k_i, 100)  # 1.93, 3.86, 5.79, 7.72, 9.65 A
        time_min = rng.choice([15, 20, 25, 30, 40, 50])
        time_s = time_min * 60
        m_dep = (M_m * current_a * time_s) / (n_e_m * FARADAY)
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Để mạ {ce(metal)} lên bề mặt một chi tiết kim loại, người ta điện phân dung dịch {salt_txt} với cực dương tan bằng {ce(metal)} nguyên chất, "
                f"dòng điện một chiều cường độ $I = {fmt_tex(current_a, 2)}\\text{{ A}}$ trong thời gian $t = {time_min}$ phút "
                f"(cho $F = 96\\,500\\text{{ C/mol}}$, hiệu suất dòng điện $100\\%$). "
                f"Tính khối lượng {ce(metal)} bám lên chi tiết theo đơn vị gam (làm tròn đến hàng phần trăm)."
            ),
            correct_val=m_dep,
            unit="g",
            decimals=2,
            explanation_vi=(
                f"Đổi $t = {time_min} \\cdot 60 = {time_s}\\text{{ s}}$.\n"
                f"Áp dụng định luật Faraday ($n = {n_e_m}$, $A = {int(M_m)}$):\n"
                f"$$m = \\frac{{A \\cdot I \\cdot t}}{{n \\cdot F}} = \\frac{{{int(M_m)} \\cdot {fmt_tex(current_a, 2)} \\cdot {time_s}}}{{{n_e_m} \\cdot 96\\,500}} = {fmt_tex(m_dep, 2)}\\text{{ g}}$$"
            ),
        )
    elif sub == 1:
        # Điện phân nóng chảy muối chloride RCl2 (hoặc RCl) thu kim loại R & khí Cl2 ở đkc (24.79) -> tìm M_R
        cases = [
            ("Mg", 24, "IIA", "RCl2", 1),
            ("Ca", 40, "IIA", "RCl2", 1),
            ("Ba", 137, "IIA", "RCl2", 1),
            ("Na", 23, "IA", "RCl", 2),
            ("K", 39, "IA", "RCl", 2),
        ]
        sym, M_val, grp, form, stoich_r = cases[(exam_num + rng.randint(0, len(cases) - 1)) % len(cases)]
        n_cl2 = Fraction(rng.choice([5, 10, 15, 20, 25]), 100)  # mol Cl2
        n_r = n_cl2 * stoich_r
        m_metal = n_r * M_val
        v_cl2 = n_cl2 * V_M
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Điện phân nóng chảy hoàn toàn muối chloride của một kim loại nhóm {grp} ({ce(form)}), thu được ${fmt_tex(m_metal, 2)}\\text{{ g}}$ "
                f"kim loại R ở cathode và ${fmt_tex(v_cl2, 4)}\\text{{ L}}$ khí {ce('Cl2')} (ở đkc, $24{{,}}79\\text{{ L/mol}}$) ở anode. "
                f"Xác định nguyên tử khối của kim loại R (nhập số nguyên)."
            ),
            correct_val=M_val,
            unit="amu",
            decimals=0,
            explanation_vi=(
                f"Số mol khí {ce('Cl2')}: $n_{{\\text{{Cl}}_2}} = \\frac{{{fmt_tex(v_cl2, 4)}}}{{24{{,}}79}} = {fmt_tex(n_cl2, 2)}\\text{{ mol}}$.\n"
                f"Theo phương trình điện phân nóng chảy {ce(form)}, $n_R = {stoich_r} \\cdot n_{{\\text{{Cl}}_2}} = {fmt_tex(n_r, 2)}\\text{{ mol}} \\Rightarrow M_R = \\frac{{{fmt_tex(m_metal, 2)}}}{{{fmt_tex(n_r, 2)}}} = {M_val}$ (kim loại {ce(sym)})."
            ),
        )
    elif sub == 2:
        # Thời gian điện phân nóng chảy Al2O3 để sản xuất m kg Al với dòng điện công nghiệp I (kA)
        m_al_kg = Fraction(rng.choice([27, 54, 81, 108, 135, 162]), 1)  # kg Al
        i_ka = Fraction(rng.choice([10, 15, 20, 25, 30, 50]), 1)  # kA = 1000 A
        # n_e = (m_al_kg * 1000 / 27) * 3 = m_al_kg * 1000 / 9 mol
        # t_s = n_e * 96500 / (i_ka * 1000) -> t_h = t_s / 3600
        n_e = (m_al_kg * 1000 / 27) * 3
        t_hours = (n_e * FARADAY) / (i_ka * 1000 * 3600)
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Một thùng điện phân nóng chảy {ce('Al2O3')} hoạt động liên tục với cường độ dòng điện không đổi $I = {fmt_tex(i_ka, 0)}\\text{{ kA}}$ "
                f"(hiệu suất dòng điện $100\\%$, $F = 96\\,500\\text{{ C/mol}}$). "
                f"Cần thời gian bao nhiêu giờ để sản xuất được ${fmt_tex(m_al_kg, 0)}\\text{{ kg}}$ nhôm nguyên chất tại cathode? (Làm tròn kết quả đến hàng phần chục)."
            ),
            correct_val=t_hours,
            unit="giờ",
            decimals=1,
            explanation_vi=(
                f"Số mol {ce('Al')}: $n_{{\\text{{Al}}}} = \\frac{{{fmt_tex(m_al_kg * 1000, 0)}}}{{27}}\\text{{ mol}} \\Rightarrow n_e = 3 n_{{\\text{{Al}}}} = {fmt_tex(n_e, 1)}\\text{{ mol}}$.\n"
                f"Thời gian điện phân: $t = \\frac{{n_e \\cdot F}}{{I \\cdot 3600}} = \\frac{{{fmt_tex(n_e, 1)} \\cdot 96\\,500}}{{{fmt_tex(i_ka * 1000, 0)} \\cdot 3600}} \\approx {fmt_tex(t_hours, 1)}$ giờ."
            ),
        )
    else:
        # Tính pH dung dịch sau điện phân dung dịch NaCl dư có màng ngăn
        # Chọn (v_ml, I, t) sao cho [OH-] = 10^-2 (pH=12) hoặc 10^-1 (pH=13) hoặc 2*10^-2 (pH=12.3) hoặc 5*10^-2 (pH=12.7)
        combos = [
            (500, Fraction(965, 1000), 500),    # n_e = 0.005 -> [OH-] = 0.01 -> pH = 12.0
            (250, Fraction(965, 1000), 2500),   # n_e = 0.025 -> [OH-] = 0.1 -> pH = 13.0
            (500, Fraction(193, 100), 500),     # n_e = 0.01 -> [OH-] = 0.02 -> pH = 12.3
            (400, Fraction(193, 100), 1000),    # n_e = 0.02 -> [OH-] = 0.05 -> pH = 12.7
            (200, Fraction(965, 1000), 200),    # n_e = 0.002 -> [OH-] = 0.01 -> pH = 12.0
            (500, Fraction(965, 1000), 2500),   # n_e = 0.025 -> [OH-] = 0.05 -> pH = 12.7
            (250, Fraction(193, 100), 125),     # n_e = 0.0025 -> [OH-] = 0.01 -> pH = 12.0
            (500, Fraction(193, 100), 2500),    # n_e = 0.05 -> [OH-] = 0.1 -> pH = 13.0
        ]
        v_ml, current_a, time_s = combos[(exam_num + rng.randint(0, len(combos) - 1)) % len(combos)]
        n_e = current_a * time_s / FARADAY
        c_oh = n_e / Fraction(v_ml, 1000)
        ph = 14.0 + math.log10(float(c_oh))
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Điện phân ${v_ml}\\text{{ mL}}$ dung dịch {ce('NaCl')} $0{{,}}5\\text{{ M}}$ bằng điện cực trơ có màng ngăn xốp với dòng điện "
                f"$I = {fmt_tex(current_a, 3)}\\text{{ A}}$ trong $t = {time_s}\\text{{ s}}$ (hiệu suất $100\\%$, coi thể tích dung dịch không đổi, $F = 96\\,500\\text{{ C/mol}}$). "
                f"Tính giá trị $\\text{{pH}}$ của dung dịch sau điện phân ở $25^\\circ\\text{{C}}$ (làm tròn đến hàng phần chục)."
            ),
            correct_val=ph,
            unit="",
            decimals=1,
            explanation_vi=(
                f"$n_e = \\frac{{I \\cdot t}}{{F}} = \\frac{{{fmt_tex(current_a, 3)} \\cdot {time_s}}}{{96\\,500}} = {fmt_tex(n_e, 4)}\\text{{ mol}}$.\n"
                f"Tại cathode: {ce('2H2O + 2e -> H2 ^ + 2OH-')} nên $n_{{\\text{{OH}}^-}} = n_e = {fmt_tex(n_e, 4)}\\text{{ mol}}$.\n"
                f"$[\\text{{OH}}^-] = \\frac{{{fmt_tex(n_e, 4)}}}{{{fmt_tex(Fraction(v_ml, 1000), 2)}}} = {fmt_tex(c_oh, 3)}\\text{{ M}} \\Rightarrow \\text{{pH}} = 14 + \\lg({fmt_tex(c_oh, 3)}) \\approx {fmt_tex(ph, 1)}$."
            ),
        )


# ---------------------------------------------------------------------------
# Topic 5 (Electrochem/Analytical): Chuẩn độ thể tích (Bảng 3 lần đo + .svg)
# ---------------------------------------------------------------------------
def _p4_titration(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Chuẩn độ muối Mohr (M=392) hoặc FeSO4.7H2O (M=278) bằng KMnO4 trong H2SO4 loãng
        salt_name, salt_f, M_salt = rng.choice([
            ("muối Mohr", "(NH4)2Fe(SO4)2.6H2O", Fraction(392)),
            ("muối sắt(II) sulfate ngậm nước", "FeSO4.7H2O", Fraction(278)),
        ])
        c_kmno4 = Fraction(rng.choice([1, 2]), 100)  # 0.01 M hoặc 0.02 M
        v_avg = Fraction(rng.choice([110, 115, 120, 125, 130, 135, 140, 145, 150, 160]), 10)  # mL
        delta = Fraction(rng.choice([1, 2]), 10)
        v1, v2, v3 = v_avg - delta, v_avg, v_avg + delta
        # 100 mL dd gốc, lấy 10 mL chuẩn độ -> hệ số pha loãng 10
        n_fe_total = 10 * 5 * c_kmno4 * (v_avg / 1000)
        m_pure = n_fe_total * M_salt
        target_purity = rng.choice([0.92, 0.94, 0.95, 0.96, 0.97, 0.98])
        m_sample = Fraction(round(float(m_pure) / target_purity, 2)).limit_denominator(100)
        purity_pct = (m_pure / m_sample) * 100

        svg_name = f"titration-kmno4-{code}.svg"
        plot_titration_setup(
            title="Bộ dụng cụ chuẩn độ ion Fe²⁺ bằng dung dịch KMnO₄",
            titrant_label=f"Burette: dd KMnO₄ {fmt_tex(c_kmno4, 2).replace('{,}', ',')} M",
            analyte_label="Bình tam giác: 10 mL dd Fe²⁺ + H₂SO₄ loãng",
            out_path=assets_dir / svg_name,
        )
        tbl = make_table(
            title=f"Kết quả $3$ lần chuẩn độ $10{{,}}0\\text{{ mL}}$ dung dịch {salt_name} bằng $\\ce{{KMnO4}}$ ${fmt_tex(c_kmno4, 2)}\\text{{ M}}$",
            headers=["Lần chuẩn độ", "Lần 1", "Lần 2", "Lần 3"],
            rows=[["Thể tích dd $\\ce{KMnO4}$ tiêu thụ ($\\text{mL}$)", f"${fmt_tex(v1, 1)}$", f"${fmt_tex(v2, 1)}$", f"${fmt_tex(v3, 1)}$"]],
        )
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Để xác định độ tinh khiết của một mẫu {salt_name} ({ce(salt_f)}, $M = {int(M_salt)}$), "
                f"người ta cân chính xác ${fmt_tex(m_sample, 2)}\\text{{ g}}$ mẫu hòa tan vào nước cất có thêm {ce('H2SO4')} loãng rồi định mức thành $100{{,}}0\\text{{ mL}}$ dung dịch X. "
                f"Lấy mỗi lần $10{{,}}0\\text{{ mL}}$ dung dịch X chuẩn độ bằng dung dịch chuẩn {ce('KMnO4')} ${fmt_tex(c_kmno4, 2)}\\text{{ M}}$ đến khi xuất hiện màu hồng nhạt bền trong $20$ giây, thu được bảng số liệu sau. "
                f"Tính độ tinh khiết (phần trăm khối lượng muối nguyên chất trong mẫu) theo đơn vị $\\%$ (làm tròn đến hàng phần chục)."
            ),
            correct_val=purity_pct,
            unit="%",
            decimals=1,
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Sơ đồ chuẩn độ dung dịch muối Fe²⁺ bằng dung dịch KMnO₄ chuẩn.",
            tables=[tbl],
            explanation_vi=(
                f"Thể tích trung bình {ce('KMnO4')}: $\\overline{{V}} = \\frac{{{fmt_tex(v1, 1)} + {fmt_tex(v2, 1)} + {fmt_tex(v3, 1)}}}{{3}} = {fmt_tex(v_avg, 1)}\\text{{ mL}}$.\n"
                f"Theo {ce('5Fe^{2+} + MnO4- + 8H+ -> 5Fe^{3+} + Mn^{2+} + 4H2O')}, tổng số mol {ce('Fe^{2+}')} trong $100\\text{{ mL}}$ là:\n"
                f"$n_{{\\text{{Fe}}^{{2+}}}} = 10 \\cdot 5 \\cdot {fmt_tex(c_kmno4, 2)} \\cdot \\frac{{{fmt_tex(v_avg, 1)}}}{{1000}} = {fmt_tex(n_fe_total, 4)}\\text{{ mol}} \\Rightarrow m_{{\\text{{nguyên chất}}}} = {fmt_tex(m_pure, 3)}\\text{{ g}}$.\n"
                f"Độ tinh khiết: $\\frac{{{fmt_tex(m_pure, 3)}}}{{{fmt_tex(m_sample, 2)}}} \\cdot 100\\% \\approx {fmt_tex(purity_pct, 1)}\\%$."
            ),
        )
    else:
        # Chuẩn độ acid – base (CH3COOH trong giấm ăn hoặc dung dịch HCl bằng NaOH)
        acid_mode = rng.choice(["vinegar", "hcl"])
        c_naoh = Fraction(rng.choice([10, 12, 15, 20]), 100)  # 0.10 .. 0.20 M
        v_avg = Fraction(rng.choice([65, 70, 75, 80, 85, 90, 95, 105, 110, 120]), 10)  # mL
        delta = Fraction(1, 10)
        v1, v2, v3 = v_avg - delta, v_avg, v_avg + delta
        svg_name = f"titration-acidbase-{code}.svg"
        if acid_mode == "vinegar":
            c_orig = c_naoh * v_avg  # pha loãng 10 lần, lấy 10 mL chuẩn độ
            plot_titration_setup(
                title="Bộ dụng cụ chuẩn độ acid – base bằng dung dịch NaOH chuẩn",
                titrant_label=f"Burette: dd NaOH {fmt_tex(c_naoh, 2).replace('{,}', ',')} M",
                analyte_label="Bình tam giác: 10 mL dd giấm pha loãng + phenolphthalein",
                titrant_color="#2563EB",
                analyte_color="#FEF3C7",
                out_path=assets_dir / svg_name,
            )
            tbl = make_table(
                title=f"Kết quả $3$ lần chuẩn độ $10{{,}}0\\text{{ mL}}$ dung dịch giấm ăn (đã pha loãng $10$ lần) bằng $\\ce{{NaOH}}$ ${fmt_tex(c_naoh, 2)}\\text{{ M}}$",
                headers=["Lần chuẩn độ", "Lần 1", "Lần 2", "Lần 3"],
                rows=[["Thể tích dd $\\ce{NaOH}$ tiêu thụ ($\\text{mL}$)", f"${fmt_tex(v1, 1)}$", f"${fmt_tex(v2, 1)}$", f"${fmt_tex(v3, 1)}$"]],
            )
            return build_part4_blank(
                index=index,
                number=number,
                prompt=(
                    f"Để xác định nồng độ mol của acetic acid ({ce('CH3COOH')}) trong một mẫu giấm ăn, học sinh lấy $10{{,}}0\\text{{ mL}}$ giấm ăn "
                    f"pha loãng bằng nước cất thành $100{{,}}0\\text{{ mL}}$ (pha loãng $10$ lần). Sau đó lấy mỗi lần $10{{,}}0\\text{{ mL}}$ dung dịch sau pha loãng "
                    f"chuẩn độ bằng dung dịch chuẩn {ce('NaOH')} ${fmt_tex(c_naoh, 2)}\\text{{ M}}$ với chỉ thị phenolphthalein thu được bảng số liệu sau. "
                    f"Tính nồng độ mol của {ce('CH3COOH')} trong mẫu giấm ăn ban đầu theo đơn vị $\\text{{M}}$ (làm tròn đến hàng phần trăm)."
                ),
                correct_val=c_orig,
                unit="M",
                decimals=2,
                image=f"/exams/hoa-hoc/assets/{svg_name}",
                image_caption="Sơ đồ chuẩn độ dung dịch giấm ăn bằng dung dịch NaOH chuẩn.",
                tables=[tbl],
                explanation_vi=(
                    f"$\\overline{{V}}_{{\\text{{NaOH}}}} = {fmt_tex(v_avg, 1)}\\text{{ mL}}$.\n"
                    f"Nồng độ dung dịch sau pha loãng: $C_{{\\text{{loãng}}}} = \\frac{{{fmt_tex(c_naoh, 2)} \\cdot {fmt_tex(v_avg, 1)}}}{{10{{,}}0}} = {fmt_tex(c_orig / 10, 4)}\\text{{ M}}$.\n"
                    f"Nồng độ {ce('CH3COOH')} trong giấm ban đầu: $C_{{\\text{{gốc}}}} = 10 \\cdot C_{{\\text{{loãng}}}} = {fmt_tex(c_orig, 2)}\\text{{ M}}$."
                ),
            )
        else:
            v_hcl = Fraction(20, 1)  # 20.0 mL HCl chưa biết nồng độ
            c_hcl = (c_naoh * v_avg) / v_hcl
            plot_titration_setup(
                title="Bộ dụng cụ chuẩn độ dung dịch HCl bằng dung dịch NaOH chuẩn",
                titrant_label=f"Burette: dd NaOH {fmt_tex(c_naoh, 2).replace('{,}', ',')} M",
                analyte_label="Bình tam giác: 20 mL dd HCl + phenolphthalein",
                titrant_color="#2563EB",
                analyte_color="#DBEAFE",
                out_path=assets_dir / svg_name,
            )
            tbl = make_table(
                title=f"Kết quả $3$ lần chuẩn độ $20{{,}}0\\text{{ mL}}$ dung dịch $\\ce{{HCl}}$ bằng $\\ce{{NaOH}}$ ${fmt_tex(c_naoh, 2)}\\text{{ M}}$",
                headers=["Lần chuẩn độ", "Lần 1", "Lần 2", "Lần 3"],
                rows=[["Thể tích dd $\\ce{NaOH}$ tiêu thụ ($\\text{mL}$)", f"${fmt_tex(v1, 1)}$", f"${fmt_tex(v2, 1)}$", f"${fmt_tex(v3, 1)}$"]],
            )
            return build_part4_blank(
                index=index,
                number=number,
                prompt=(
                    f"Tiến hành chuẩn độ $20{{,}}0\\text{{ mL}}$ dung dịch {ce('HCl')} chưa biết nồng độ bằng dung dịch chuẩn {ce('NaOH')} ${fmt_tex(c_naoh, 2)}\\text{{ M}}$ "
                    f"với chất chỉ thị phenolphthalein đến khi dung dịch chuyển màu hồng nhạt bền trong $30$ giây, thu được kết quả $3$ lần đo như bảng dưới đây. "
                    f"Tính nồng độ mol của dung dịch {ce('HCl')} ban đầu theo đơn vị $\\text{{M}}$ (làm tròn đến hàng phần trăm)."
                ),
                correct_val=c_hcl,
                unit="M",
                decimals=2,
                image=f"/exams/hoa-hoc/assets/{svg_name}",
                image_caption="Sơ đồ chuẩn độ dung dịch HCl bằng dung dịch NaOH chuẩn.",
                tables=[tbl],
                explanation_vi=(
                    f"$\\overline{{V}}_{{\\text{{NaOH}}}} = {fmt_tex(v_avg, 1)}\\text{{ mL}}$.\n"
                    f"Theo {ce('HCl + NaOH -> NaCl + H2O')}: $C_{{\\text{{HCl}}}} = \\frac{{{fmt_tex(c_naoh, 2)} \\cdot {fmt_tex(v_avg, 1)}}}{{20{{,}}0}} \\approx {fmt_tex(c_hcl, 2)}\\text{{ M}}$."
                ),
            )


# ---------------------------------------------------------------------------
# Topic 6 (Inorganic): Hợp kim Al-Mg / Al-Fe chia 2 phần bằng nhau (đkc 24,79)
# ---------------------------------------------------------------------------
def _p4_alloy_metal(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    other_sym, other_M = rng.choice([("Mg", Fraction(24)), ("Fe", Fraction(56))])
    n_al = Fraction(rng.choice([4, 6, 8, 10, 12, 14, 16, 20]), 100)  # mol mỗi phần
    n_other = Fraction(rng.choice([5, 8, 10, 12, 15, 20, 25]), 100)
    # Phần 1 + NaOH dư -> chỉ Al tan: n_H2(1) = 1.5 * n_al
    v1 = Fraction(3, 2) * n_al * V_M
    # Phần 2 + HCl dư -> cả 2 tan: n_H2(2) = 1.5 * n_al + n_other
    v2 = (Fraction(3, 2) * n_al + n_other) * V_M
    m_al_part = n_al * 27
    m_other_part = n_other * other_M
    m_part = m_al_part + m_other_part
    pct_al = (m_al_part / m_part) * 100

    ask_pct = (exam_num % 2 == 1)
    if ask_pct:
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Chia hỗn hợp X gồm hai kim loại {ce('Al')} và {ce(other_sym)} thành hai phần bằng nhau:\n"
                f"- Phần 1 tác dụng hoàn toàn với dung dịch {ce('NaOH')} dư thu được ${fmt_tex(v1, 4)}\\text{{ L}}$ khí {ce('H2')} (đkc, $24{{,}}79\\text{{ L/mol}}$).\n"
                f"- Phần 2 tác dụng hoàn toàn với dung dịch {ce('HCl')} dư thu được ${fmt_tex(v2, 4)}\\text{{ L}}$ khí {ce('H2')} (đkc).\n"
                f"Tính phần trăm khối lượng của {ce('Al')} trong hỗn hợp X theo đơn vị $\\%$ (làm tròn đến hàng phần chục)."
            ),
            correct_val=pct_al,
            unit="%",
            decimals=1,
            explanation_vi=(
                f"Phần 1 (chỉ {ce('Al')} phản ứng): $n_{{\\text{{H}}_2(1)}} = \\frac{{{fmt_tex(v1, 4)}}}{{24{{,}}79}} = {fmt_tex(Fraction(3, 2) * n_al, 3)}\\text{{ mol}} \\Rightarrow n_{{\\text{{Al}}}} = {fmt_tex(n_al, 2)}\\text{{ mol}}$.\n"
                f"Phần 2: $n_{{\\text{{H}}_2(2)}} = \\frac{{{fmt_tex(v2, 4)}}}{{24{{,}}79}} = {fmt_tex(Fraction(3, 2) * n_al + n_other, 3)}\\text{{ mol}} \\Rightarrow n_{{\\text{{{other_sym}}}}} = n_{{\\text{{H}}_2(2)}} - n_{{\\text{{H}}_2(1)}} = {fmt_tex(n_other, 2)}\\text{{ mol}}$.\n"
                f"$\\%m_{{\\text{{Al}}}} = \\frac{{{fmt_tex(m_al_part, 2)}}}{{{fmt_tex(m_part, 2)}}} \\cdot 100\\% \\approx {fmt_tex(pct_al, 1)}\\%$."
            ),
        )
    else:
        m_total = 2 * m_part
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Chia hỗn hợp X gồm {ce('Al')} và {ce(other_sym)} thành hai phần bằng nhau:\n"
                f"- Phần 1 tác dụng hoàn toàn với dung dịch {ce('NaOH')} dư thu được ${fmt_tex(v1, 4)}\\text{{ L}}$ khí {ce('H2')} (đkc, $24{{,}}79\\text{{ L/mol}}$).\n"
                f"- Phần 2 tác dụng hoàn toàn với dung dịch {ce('HCl')} dư thu được ${fmt_tex(v2, 4)}\\text{{ L}}$ khí {ce('H2')} (đkc).\n"
                f"Tính tổng khối lượng ban đầu của hỗn hợp X (cả hai phần) theo đơn vị gam (làm tròn đến hàng phần trăm)."
            ),
            correct_val=m_total,
            unit="g",
            decimals=2,
            explanation_vi=(
                f"Từ hai thí nghiệm tính được trong mỗi phần: $n_{{\\text{{Al}}}} = {fmt_tex(n_al, 2)}\\text{{ mol}}$ và $n_{{\\text{{{other_sym}}}}} = {fmt_tex(n_other, 2)}\\text{{ mol}}$.\n"
                f"Khối lượng mỗi phần: $m_1 = {fmt_tex(n_al, 2)} \\cdot 27 + {fmt_tex(n_other, 2)} \\cdot {int(other_M)} = {fmt_tex(m_part, 2)}\\text{{ g}} \\Rightarrow m_X = 2 m_1 = {fmt_tex(m_total, 2)}\\text{{ g}}$."
            ),
        )


# ---------------------------------------------------------------------------
# Topic 7 (Inorganic/General): Cân bằng hóa học (Kc / Hiệu suất) HOẶC Phân bón NPK
# ---------------------------------------------------------------------------
def _p4_equil_fertilizer(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Cân bằng hóa học: tính Kc của H2 + I2 <=> 2HI hoặc 2SO2 + O2 <=> 2SO3 hoặc N2 + 3H2 <=> 2NH3
        eq_mode = rng.choice(["hi", "so3"])
        if eq_mode == "hi":
            c_h2_0 = Fraction(rng.choice([10, 12, 15, 20]), 10)
            c_i2_0 = Fraction(rng.choice([10, 12, 15, 20]), 10)
            x = Fraction(rng.choice([4, 5, 6, 7, 8]), 10)
            if x >= min(c_h2_0, c_i2_0):
                x = min(c_h2_0, c_i2_0) / 2
            c_h2 = c_h2_0 - x
            c_i2 = c_i2_0 - x
            c_hi = 2 * x
            kc = (c_hi ** 2) / (c_h2 * c_i2)
            return build_part4_blank(
                index=index,
                number=number,
                prompt=(
                    f"Cho hỗn hợp khí gồm {ce('H2')} nồng độ ban đầu ${fmt_tex(c_h2_0, 1)}\\text{{ M}}$ và hơi {ce('I2')} nồng độ ban đầu ${fmt_tex(c_i2_0, 1)}\\text{{ M}}$ "
                    f"vào bình kín dung tích không đổi, đun nóng để thiết lập cân bằng: {ce('H2(g) + I2(g) <=> 2HI(g)')}. "
                    f"Khi hệ đạt trạng thái cân bằng, nồng độ {ce('HI')} đo được là ${fmt_tex(c_hi, 1)}\\text{{ M}}$. "
                    f"Tính giá trị hằng số cân bằng $K_C$ ở nhiệt độ trên (làm tròn đến hàng phần trăm)."
                ),
                correct_val=kc,
                unit="",
                decimals=2,
                explanation_vi=(
                    f"Tại cân bằng: $[\\ce{{HI}}] = {fmt_tex(c_hi, 1)}\\text{{ M}} \\Rightarrow$ lượng {ce('H2')}, {ce('I2')} phản ứng là ${fmt_tex(x, 1)}\\text{{ M}}$.\n"
                    f"Suy ra $[\\ce{{H2}}] = {fmt_tex(c_h2, 1)}\\text{{ M}}$, $[\\ce{{I2}}] = {fmt_tex(c_i2, 1)}\\text{{ M}}$.\n"
                    f"$K_C = \\frac{{[\\ce{{HI}}]^2}}{{[\\ce{{H2}}][\\ce{{I2}}]}} = \\frac{{({fmt_tex(c_hi, 1)})^2}}{{({fmt_tex(c_h2, 1)})({fmt_tex(c_i2, 1)})}} \\approx {fmt_tex(kc, 2)}$."
                ),
            )
        else:
            c_so2_0 = Fraction(rng.choice([10, 12, 16, 20]), 10)
            c_o2_0 = Fraction(rng.choice([10, 12, 15, 20]), 10)
            h_pct = Fraction(rng.choice([50, 60, 75, 80]), 1)
            x = c_so2_0 * h_pct / 100
            c_so2 = c_so2_0 - x
            c_o2 = c_o2_0 - x / 2
            c_so3 = x
            kc = (c_so3 ** 2) / ((c_so2 ** 2) * c_o2)
            return build_part4_blank(
                index=index,
                number=number,
                prompt=(
                    f"Trong bình kín dung tích không đổi, nạp hỗn hợp khí gồm {ce('SO2')} (${fmt_tex(c_so2_0, 1)}\\text{{ M}}$) và {ce('O2')} (${fmt_tex(c_o2_0, 1)}\\text{{ M}}$) "
                    f"có xúc tác {ce('V2O5')} để thực hiện phản ứng thuận nghịch {ce('2SO2(g) + O2(g) <=> 2SO3(g)')}. "
                    f"Khi đạt cân bằng, hiệu suất chuyển hóa {ce('SO2')} đạt ${fmt_tex(h_pct, 0)}\\%$. "
                    f"Tính giá trị hằng số cân bằng $K_C$ ở nhiệt độ thí nghiệm (làm tròn đến hàng phần trăm)."
                ),
                correct_val=kc,
                unit="",
                decimals=2,
                explanation_vi=(
                    f"Nồng độ {ce('SO2')} phản ứng $= {fmt_tex(x, 2)}\\text{{ M}} = [\\ce{{SO3}}]$; $[\\ce{{SO2}}] = {fmt_tex(c_so2, 2)}\\text{{ M}}$; $[\\ce{{O2}}] = {fmt_tex(c_o2, 2)}\\text{{ M}}$.\n"
                    f"$K_C = \\frac{{({fmt_tex(c_so3, 2)})^2}}{{({fmt_tex(c_so2, 2)})^2 \\cdot {fmt_tex(c_o2, 2)}}} \\approx {fmt_tex(kc, 2)}$."
                ),
            )
    else:
        # Bài toán phân bón: tính khối lượng phân bón cung cấp đủ dinh dưỡng N / P2O5 / K2O
        fert_cases = [
            ("phân đạm urea ($46\\%\\ \\text{N}$)", "nguyên tố $\\text{N}$", Fraction(46, 100), [46, 69, 92, 115, 138]),
            ("phân lân superphosphate kép ($40\\%\\ \\ce{P2O5}$)", "$\\ce{P2O5}$", Fraction(40, 100), [32, 40, 48, 56, 64, 80]),
            ("phân potassium chloride ($60\\%\\ \\ce{K2O}$)", "$\\ce{K2O}$", Fraction(60, 100), [36, 48, 60, 72, 90, 120]),
            ("phân đạm ammonium nitrate ($35\\%\\ \\text{N}$)", "nguyên tố $\\text{N}$", Fraction(35, 100), [35, 49, 56, 70, 84]),
        ]
        f_desc, nut_txt, frac_nut, need_list = fert_cases[(exam_num + rng.randint(0, len(fert_cases) - 1)) % len(fert_cases)]
        need_per_ha = Fraction(rng.choice(need_list), 1)
        area_ha = Fraction(rng.choice([2, 3, 4, 5]), 1)
        m_fert = (need_per_ha * area_ha) / frac_nut
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Để bón thúc cho một cánh đồng rộng ${fmt_tex(area_ha, 0)}\\text{{ ha}}$, kĩ sư nông nghiệp khuyến nghị cung cấp định mức "
                f"${fmt_tex(need_per_ha, 0)}\\text{{ kg}}$ {nut_txt} cho mỗi hecta. "
                f"Nếu sử dụng {f_desc}, cần bón tối thiểu bao nhiêu kg phân bón trên cho toàn bộ ${fmt_tex(area_ha, 0)}\\text{{ ha}}$? (Làm tròn kết quả đến hàng đơn vị)."
            ),
            correct_val=m_fert,
            unit="kg",
            decimals=0,
            explanation_vi=(
                f"Tổng lượng {nut_txt} cần cho ${fmt_tex(area_ha, 0)}\\text{{ ha}}$: ${fmt_tex(area_ha, 0)} \\cdot {fmt_tex(need_per_ha, 0)} = {fmt_tex(area_ha * need_per_ha, 0)}\\text{{ kg}}$.\n"
                f"Khối lượng phân bón cần dùng: $m = \\frac{{{fmt_tex(area_ha * need_per_ha, 0)}}}{{{fmt_tex(frac_nut, 2)}}} = {fmt_tex(m_fert, 0)}\\text{{ kg}}$."
            ),
        )


# ---------------------------------------------------------------------------
# Topic 8 (Organic/Solutions): Nước muối sinh lí 0,9% (khối lượng riêng D) HOẶC Lên men cồn
# ---------------------------------------------------------------------------
def _p4_solution_ferment(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Pha chế nước muối sinh lí NaCl 0,9% từ thể tích V (mL) có khối lượng riêng D = 1,006 g/mL (hoặc pha loãng dd gốc C%)
        v_target_ml = Fraction(rng.choice([500, 1000, 1500, 2000, 2500, 3000]), 1)
        d_saline = Fraction(1005, 1000)  # 1.005 g/mL
        c_stock_pct = Fraction(rng.choice([10, 12, 15, 18, 20]), 1)
        m_dd_target = v_target_ml * d_saline
        m_nacl = m_dd_target * Fraction(9, 1000)
        m_stock = m_nacl / (c_stock_pct / 100)
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Nước muối sinh lí $0{{,}}9\\%$ ({ce('NaCl')}) dùng trong y tế có khối lượng riêng $D = 1{{,}}005\\text{{ g/mL}}$. "
                f"Để pha chế được ${fmt_tex(v_target_ml, 0)}\\text{{ mL}}$ nước muối sinh lí $0{{,}}9\\%$ bằng cách pha loãng dung dịch {ce('NaCl')} gốc nồng độ ${fmt_tex(c_stock_pct, 0)}\\%$ với nước cất, "
                f"cần lấy bao nhiêu gam dung dịch {ce('NaCl')} ${fmt_tex(c_stock_pct, 0)}\\%$? (Làm tròn kết quả đến hàng phần chục)."
            ),
            correct_val=m_stock,
            unit="g",
            decimals=1,
            explanation_vi=(
                f"Khối lượng dung dịch nước muối sinh lí cần pha: $m_{{\\text{{dd}}}} = V \\cdot D = {fmt_tex(v_target_ml, 0)} \\cdot 1{{,}}005 = {fmt_tex(m_dd_target, 1)}\\text{{ g}}$.\n"
                f"Khối lượng {ce('NaCl')} nguyên chất: $m_{{\\text{{NaCl}}}} = {fmt_tex(m_dd_target, 1)} \\cdot 0{{,}}9\\% = {fmt_tex(m_nacl, 3)}\\text{{ g}}$.\n"
                f"Khối lượng dung dịch gốc ${fmt_tex(c_stock_pct, 0)}\\%$ cần lấy: $m_{{\\text{{gốc}}}} = \\frac{{{fmt_tex(m_nacl, 3)}}}{{{fmt_tex(c_stock_pct / 100, 2)}}} \\approx {fmt_tex(m_stock, 1)}\\text{{ g}}$."
            ),
        )
    else:
        # Lên men tinh bột -> ethanol (độ cồn, D_ethanol = 0.8 g/mL)
        m_starch_kg = Fraction(rng.choice([81, 162, 243, 324, 405, 486]), 10)  # kg tinh bột
        h_pct = Fraction(rng.choice([60, 70, 75, 80, 85]), 1)
        deg_alc = Fraction(rng.choice([40, 45, 50, 96]), 1)  # độ rượu
        # (C6H10O5)n -> n C6H12O6 -> 2n C2H5OH: 162 -> 92
        m_eth_kg = (m_starch_kg / 162) * 92 * (h_pct / 100)
        v_eth_l = m_eth_kg / Fraction(8, 10)  # D = 0.8 kg/L
        v_alc_l = v_eth_l / (deg_alc / 100)
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Tiến hành lên men ${fmt_tex(m_starch_kg, 1)}\\text{{ kg}}$ tinh bột thành ethanol với hiệu suất chung của cả quá trình đạt ${fmt_tex(h_pct, 0)}\\%$. "
                f"Biết khối lượng riêng của ethanol nguyên chất là $D = 0{{,}}8\\text{{ g/mL}}$. "
                f"Từ lượng ethanol thu được trên có thể pha chế được bao nhiêu lít dung dịch cồn ${fmt_tex(deg_alc, 0)}^\\circ$? (Làm tròn kết quả đến hàng phần chục)."
            ),
            correct_val=v_alc_l,
            unit="L",
            decimals=1,
            explanation_vi=(
                f"Theo sơ đồ {ce('C6H10O5 -> C6H12O6 -> 2C2H5OH')} ($162 \\to 92$):\n"
                f"$m_{{\\text{{C}}_2\\text{{H}}_5\\text{{OH}}}} = \\frac{{{fmt_tex(m_starch_kg, 1)}}}{{162}} \\cdot 92 \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_eth_kg, 2)}\\text{{ kg}}$.\n"
                f"Thể tích ethanol nguyên chất: $V_{{\\text{{nguyên chất}}}} = \\frac{{{fmt_tex(m_eth_kg, 2)}}}{{0{{,}}8}} = {fmt_tex(v_eth_l, 2)}\\text{{ L}}$.\n"
                f"Thể tích cồn ${fmt_tex(deg_alc, 0)}^\\circ$: $V_{{\\text{{cồn}}}} = \\frac{{{fmt_tex(v_eth_l, 2)}}}{{{fmt_tex(deg_alc / 100, 2)}}} \\approx {fmt_tex(v_alc_l, 1)}\\text{{ L}}$."
            ),
        )


# ---------------------------------------------------------------------------
# Topic 9 (Organic): Ester – Lipid thực tế (Số bánh xà phòng HOẶC Hiệu suất ester hóa)
# ---------------------------------------------------------------------------
def _p4_ester_lipid_calc(
    rng: random.Random, code: str, index: int, number: int, exam_num: int, assets_dir: Path
) -> Dict[str, Any]:
    if (exam_num + rng.randint(0, 1)) % 2 == 0:
        # Xà phòng hóa chất béo tính số bánh xà phòng nguyên vẹn
        fats = [
            ("tristearin", "(C17H35COO)3C3H5", Fraction(890), "sodium stearate", "C17H35COONa", Fraction(306)),
            ("tripalmitin", "(C15H31COO)3C3H5", Fraction(806), "sodium palmitate", "C15H31COONa", Fraction(278)),
            ("triolein", "(C17H33COO)3C3H5", Fraction(884), "sodium oleate", "C17H33COONa", Fraction(304)),
        ]
        fname, fform, M_fat, sname, sform, M_salt = fats[(exam_num + rng.randint(0, len(fats) - 1)) % len(fats)]
        n_fat_mol = Fraction(rng.choice([10, 15, 20, 25, 30]), 1)  # mol chất béo
        m_fat_kg = n_fat_mol * M_fat / 1000
        h_pct = Fraction(rng.choice([75, 80, 85, 90]), 1)
        salt_in_bar_pct = Fraction(rng.choice([70, 72, 75, 80]), 1)
        bar_g = Fraction(rng.choice([90, 100, 120]), 1)
        m_salt_g = n_fat_mol * 3 * M_salt * h_pct / 100
        salt_per_bar_g = bar_g * salt_in_bar_pct / 100
        n_bars = int(m_salt_g // salt_per_bar_g)
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Một xưởng sản xuất xà phòng hóa ${fmt_tex(m_fat_kg, 2)}\\text{{ kg}}$ chất béo {fname} ({ce(fform)}, $M = {int(M_fat)}$) "
                f"bằng dung dịch {ce('NaOH')} dư với hiệu suất đạt ${fmt_tex(h_pct, 0)}\\%$. "
                f"Biết mỗi bánh xà phòng nặng ${fmt_tex(bar_g, 0)}\\text{{ g}}$ và chứa ${fmt_tex(salt_in_bar_pct, 0)}\\%$ khối lượng là muối {sname} ({ce(sform)}, $M = {int(M_salt)}$). "
                f"Từ lượng chất béo trên đóng gói được tối đa bao nhiêu bánh xà phòng nguyên vẹn?"
            ),
            correct_val=n_bars,
            unit="bánh",
            decimals=0,
            explanation_vi=(
                f"Số mol {fname}: $n = \\frac{{{fmt_tex(m_fat_kg * 1000, 0)}}}{{{int(M_fat)}}} = {fmt_tex(n_fat_mol, 0)}\\text{{ mol}}$.\n"
                f"Khối lượng muối {ce(sform)} thu được: $m_{{\\text{{muối}}}} = 3 \\cdot {fmt_tex(n_fat_mol, 0)} \\cdot {int(M_salt)} \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_salt_g, 1)}\\text{{ g}}$.\n"
                f"Mỗi bánh cần ${fmt_tex(bar_g, 0)} \\cdot {fmt_tex(salt_in_bar_pct, 0)}\\% = {fmt_tex(salt_per_bar_g, 1)}\\text{{ g}}$ muối. "
                f"Số bánh nguyên vẹn tối đa: $\\left\\lfloor \\frac{{{fmt_tex(m_salt_g, 1)}}}{{{fmt_tex(salt_per_bar_g, 1)}}} \\right\\rfloor = {n_bars}$ bánh."
            ),
        )
    else:
        # Phản ứng ester hóa có chất dư / chất hết -> tính khối lượng ester theo hiệu suất
        pairs = [
            ("acetic acid", "CH3COOH", Fraction(60), "ethanol", "C2H5OH", Fraction(46), "ethyl acetate", "CH3COOC2H5", Fraction(88)),
            ("acetic acid", "CH3COOH", Fraction(60), "methanol", "CH3OH", Fraction(32), "methyl acetate", "CH3COOCH3", Fraction(74)),
            ("propanoic acid", "C2H5COOH", Fraction(74), "ethanol", "C2H5OH", Fraction(46), "ethyl propanoate", "C2H5COOC2H5", Fraction(102)),
            ("formic acid", "HCOOH", Fraction(46), "ethanol", "C2H5OH", Fraction(46), "ethyl formate", "HCOOC2H5", Fraction(74)),
        ]
        an, af, Ma, alcn, alcf, Malc, en, ef, Me = pairs[(exam_num + rng.randint(0, len(pairs) - 1)) % len(pairs)]
        n_a = Fraction(rng.choice([2, 3, 4, 5, 6]), 10)
        n_alc = Fraction(rng.choice([3, 4, 5, 6, 8]), 10)
        if n_a == n_alc:
            n_alc += Fraction(2, 10)
        m_a = n_a * Ma
        m_alc = n_alc * Malc
        h_pct = Fraction(rng.choice([60, 65, 70, 75, 80]), 1)
        n_lim = min(n_a, n_alc)
        lim_name = an if n_a < n_alc else alcn
        m_ester = n_lim * Me * h_pct / 100
        return build_part4_blank(
            index=index,
            number=number,
            prompt=(
                f"Đun nóng hỗn hợp gồm ${fmt_tex(m_a, 1)}\\text{{ g}}$ {an} ({ce(af)}, $M = {int(Ma)}$) và ${fmt_tex(m_alc, 1)}\\text{{ g}}$ {alcn} ({ce(alcf)}, $M = {int(Malc)}$) "
                f"có mặt xúc tác {ce('H2SO4')} đặc. Biết hiệu suất phản ứng ester hóa đạt ${fmt_tex(h_pct, 0)}\\%$ (tính theo chất có số mol nhỏ hơn). "
                f"Tính khối lượng ester {en} ({ce(ef)}, $M = {int(Me)}$) thu được theo đơn vị gam (làm tròn đến hàng phần trăm)."
            ),
            correct_val=m_ester,
            unit="g",
            decimals=2,
            explanation_vi=(
                f"$n_{{\\text{{acid}}}} = \\frac{{{fmt_tex(m_a, 1)}}}{{{int(Ma)}}} = {fmt_tex(n_a, 1)}\\text{{ mol}}$; "
                f"$n_{{\\text{{alcohol}}}} = \\frac{{{fmt_tex(m_alc, 1)}}}{{{int(Malc)}}} = {fmt_tex(n_alc, 1)}\\text{{ mol}}$.\n"
                f"Hiệu suất tính theo chất thiếu là {lim_name} ($n = {fmt_tex(n_lim, 1)}\\text{{ mol}}$):\n"
                f"$m_{{\\text{{ester}}}} = {fmt_tex(n_lim, 1)} \\cdot {int(Me)} \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_ester, 2)}\\text{{ g}}$."
            ),
        )


# ---------------------------------------------------------------------------
# 9-Topic Pool Registry & Balanced Shuffled Assembly across Q21-Q25
# ---------------------------------------------------------------------------
Part4Fn = Callable[[random.Random, str, int, int, int, Path], Dict[str, Any]]

P4_GENERAL_POOL: List[Tuple[str, Part4Fn]] = [
    ("p4_counting_vb", _p4_counting_vb),
    ("p4_thermochemistry", _p4_thermochemistry),
]

P4_ELECTRO_TITR_POOL: List[Tuple[str, Part4Fn]] = [
    ("p4_galvanic_emf", _p4_galvanic_emf),
    ("p4_faraday", _p4_faraday),
    ("p4_titration", _p4_titration),
]

P4_INORGANIC_POOL: List[Tuple[str, Part4Fn]] = [
    ("p4_alloy_metal", _p4_alloy_metal),
    ("p4_equil_fertilizer", _p4_equil_fertilizer),
]

P4_ORGANIC_POOL: List[Tuple[str, Part4Fn]] = [
    ("p4_solution_ferment", _p4_solution_ferment),
    ("p4_ester_lipid_calc", _p4_ester_lipid_calc),
]


def _pick_part4_topics(rng: random.Random, exam_num: int) -> List[Tuple[str, Part4Fn]]:
    """Pick 5 distinct Part 4 topics ensuring all 4 domains appear in every exam, then shuffle."""
    # Always pick 1 from each of the 4 domains, plus 1 bonus from a rotating domain
    # Weights favor Electrochem/Titration slightly (3 topics) so all 9 topics have ~27-28 appearances / 50 exams
    bonus_cycle = [1, 1, 0, 2, 3, 1, 0, 2, 3]
    bonus_grp = bonus_cycle[(exam_num - 1) % len(bonus_cycle)]
    pools = [P4_GENERAL_POOL, P4_ELECTRO_TITR_POOL, P4_INORGANIC_POOL, P4_ORGANIC_POOL]

    chosen: List[Tuple[str, Part4Fn]] = []
    for g_idx, pool in enumerate(pools):
        k = 2 if g_idx == bonus_grp else 1
        chosen.extend(rng.sample(pool, k))
    rng.shuffle(chosen)
    return chosen


def generate_part4(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
    seen_fingerprints: set | None = None,
) -> List[Dict[str, Any]]:
    """Generate Part 4 container with 5 shuffled short-answer questions (Q21-Q25)."""
    ep = f"e{exam_num:03d}"
    selected = _pick_part4_topics(rng, exam_num)
    blanks: List[Dict[str, Any]] = []
    for idx, (_tid, fn) in enumerate(selected, start=1):
        q_num = 20 + idx  # 21..25
        code = f"hh4_{ep}_{q_num}"
        blank = fn(rng, code, idx, q_num, exam_num, assets_dir)
        if seen_fingerprints is not None:
            fp = (
                blank.get("prompt", "").strip(),
                str(blank.get("correctAnswer", "")),
            )
            attempts = 0
            while fp in seen_fingerprints and attempts < 20:
                _cleanup_blank_svgs(blank, assets_dir)
                blank = fn(rng, code, idx, q_num, exam_num + attempts + 1, assets_dir)
                fp = (
                    blank.get("prompt", "").strip(),
                    str(blank.get("correctAnswer", "")),
                )
                attempts += 1
            seen_fingerprints.add(fp)
        blanks.append(blank)

    return [
        build_part4_group(
            code=f"hh4_{ep}_01",
            group_id=f"{exam_id}-p4",
            exam_id=exam_id,
            blanks=blanks,
        )
    ]
