"""Part 2 (Questions 10-15, 2 Reading Clusters x 3 MCQs) generator for V-SAT Chemistry GDPT 2018.

Uses an 8-cluster pool split into Group A (Organic / Analytical / Electrochem Lab)
and Group B (Industrial Processes / Real-world Applications), choosing 1 from each group
and randomly swapping their Q10-12 / Q13-15 positions (50/50).
"""

from __future__ import annotations

import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Callable, Dict, List, Tuple

from .svg_plotter import (
    plot_al2o3_electrolysis,
    plot_brine_electrolysis_process,
    plot_contact_h2so4_process,
    plot_haber_bosch_process,
    plot_ir_spectrum,
    plot_lime_kiln_process,
    plot_ms_spectrum,
    plot_saponification_lab,
)
from .utils import (
    ATOMIC_MASS,
    E0_TABLE,
    V_M,
    build_part2_cluster,
    build_part2_mcq,
    ce,
    fmt_signed_tex,
    fmt_tex,
    make_numeric_distractors,
    make_table,
    molar_mass,
)


def _cleanup_cluster_svgs(cluster: Dict[str, Any], assets_dir: Path) -> None:
    img = cluster.get("image")
    if isinstance(img, str) and img.endswith(".svg"):
        p = assets_dir / Path(img).name
        if p.exists():
            p.unlink()
    for im in cluster.get("images") or []:
        if isinstance(im, dict) and isinstance(im.get("url"), str) and im["url"].endswith(".svg"):
            p = assets_dir / Path(im["url"]).name
            if p.exists():
                p.unlink()


# ===========================================================================
# GROUP A (Hữu cơ & Phân tích / Điện hóa thí nghiệm)
# ===========================================================================
def _cluster_a1_organic_ir_ms(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group A1: Phổ IR + Phổ MS + % nguyên tố (10 hợp chất hữu cơ khác nhau)."""
    compounds = [
        {
            "formula": "C4H8O2",
            "counts": {"C": 4, "H": 8, "O": 2},
            "source": "hương liệu tổng hợp tạo mùi trái cây chín",
            "ir_peaks": [(2980, 0.42, 45, None), (1740, 0.80, 26, "1740 (C=O)"), (1240, 0.72, 42, "1240 (C-O)"), (1045, 0.50, 35, None)],
            "ms_peaks": [(29, 35, None), (43, 100, "43"), (61, 22, None), (70, 16, None), (88, 32, "[M⁺] = 88")],
            "q1_q": "Dựa vào phổ hồng ngoại (IR) và bảng số sóng đặc trưng, hợp chất X không có dải hấp thụ tù rộng ở vùng $3200 - 3600\\text{ cm}^{-1}$ nhưng có mũi nhọn mạnh ở $1740\\text{ cm}^{-1}$ và $1240\\text{ cm}^{-1}$. Hợp chất X thuộc loại nào?",
            "q1_c": "Ester no, đơn chức, mạch hở (chứa liên kết $\\text{C=O}$ và $\\text{C-O}$, không có nhóm $-\\text{OH}$).",
            "q1_d": [
                "Carboxylic acid no, đơn chức (có dải tù rộng của $-\\text{OH}$ ở $2500 - 3300\\text{ cm}^{-1}$).",
                "Alcohol đơn chức mạch hở (có mũi $-\\text{OH}$ rộng ở $3200 - 3600\\text{ cm}^{-1}$, không có mũi $\\text{C=O}$).",
                "Aldehyde no, đơn chức (có cặp mũi $\\text{C-H}$ ở $2700 - 2850\\text{ cm}^{-1}$ và không có mũi $\\text{C-O}$ mạnh).",
            ],
            "q1_e": "Mũi nhọn mạnh ở $1740\\text{ cm}^{-1}$ ($\\text{C=O}$) cùng mũi $\\text{C-O}$ ở $1240\\text{ cm}^{-1}$ và vắng mặt nhóm $-\\text{OH}$ đặc trưng cho ester.",
            "q2_d": [ce("C3H6O2"), ce("C4H10O2"), ce("C5H10O2")],
            "q3_q": "Ứng với công thức phân tử tìm được của X, có bao nhiêu đồng phân cấu tạo là ester đơn chức, mạch hở?",
            "q3_c": "$4$",
            "q3_d": ["$2$", "$3$", "$6$"],
            "q3_e": f"Ứng với {ce('C4H8O2')} có $4$ ester: {ce('HCOOCH2CH2CH3')}, {ce('HCOOCH(CH3)2')}, {ce('CH3COOC2H5')} và {ce('C2H5COOCH3')}.",
        },
        {
            "formula": "C3H6O2",
            "counts": {"C": 3, "H": 6, "O": 2},
            "source": "dung dịch chất bảo quản thực phẩm chống nấm mốc",
            "ir_peaks": [(3050, 0.65, 220, "3050 (O-H acid)"), (1715, 0.84, 28, "1715 (C=O)"), (1280, 0.58, 45, "1280 (C-O)"), (935, 0.38, 40, None)],
            "ms_peaks": [(28, 40, None), (29, 78, None), (45, 55, "45"), (57, 36, None), (74, 100, "[M⁺] = 74")],
            "q1_q": "Quan sát phổ IR của X thấy dải hấp thụ rất rộng ở vùng $2500 - 3300\\text{ cm}^{-1}$ kết hợp mũi mạnh tại $1715\\text{ cm}^{-1}$. Nhận định nào về X là đúng?",
            "q1_c": "X là carboxylic acid (chứa nhóm $-\\text{COOH}$), phản ứng với $\\ce{NaHCO3}$ giải phóng khí $\\ce{CO2}$.",
            "q1_d": [
                "X là ketone mạch hở nên không phản ứng với dung dịch $\\ce{NaOH}$ hay $\\ce{NaHCO3}$.",
                "X là ether đối xứng nên không có tín hiệu hấp thụ của liên kết $\\text{C=O}$.",
                "X là alcohol đơn chức nên chỉ có nhóm $-\\text{OH}$ mà không có liên kết $\\text{C=O}$.",
            ],
            "q1_e": "Dải rộng $2500 - 3300\\text{ cm}^{-1}$ của $\\text{O-H}$ kết hợp mũi $\\text{C=O}$ ở $1715\\text{ cm}^{-1}$ đặc trưng cho carboxylic acid.",
            "q2_d": [ce("C4H8O2"), ce("C3H8O"), ce("C2H4O2")],
            "q3_q": "Ứng với công thức phân tử tìm được, có tổng cộng bao nhiêu đồng phân cấu tạo mạch hở thuộc loại carboxylic acid hoặc ester đơn chức?",
            "q3_c": "$3$",
            "q3_d": ["$2$", "$4$", "$5$"],
            "q3_e": f"Gồm $1$ carboxylic acid ({ce('CH3CH2COOH')}) và $2$ ester ({ce('HCOOC2H5')}, {ce('CH3COOCH3')}), tổng $3$ đồng phân.",
        },
        {
            "formula": "C2H4O2",
            "counts": {"C": 2, "H": 4, "O": 2},
            "source": "mẫu dung dịch lên men từ rượu gạo",
            "ir_peaks": [(3080, 0.68, 210, "3080 (O-H acid)"), (1712, 0.85, 25, "1712 (C=O)"), (1290, 0.62, 40, "1290 (C-O)"), (930, 0.40, 38, None)],
            "ms_peaks": [(15, 32, None), (43, 100, "43"), (45, 86, "45"), (60, 62, "[M⁺] = 60")],
            "q1_q": "Trên phổ IR của X xuất hiện dải hấp thụ rất rộng vùng $2500 - 3300\\text{ cm}^{-1}$ và mũi nhọn mạnh ở $1712\\text{ cm}^{-1}$. Nhóm chức đặc trưng của X là:",
            "q1_c": "Nhóm carboxyl ($-\\text{COOH}$) của carboxylic acid.",
            "q1_d": [
                "Nhóm hydroxyl ($-\\text{OH}$) của alcohol không có liên kết đôi $\\text{C=O}$.",
                "Nhóm carbonyl ($\\text{C=O}$) của ketone không có liên kết $\\text{O-H}$.",
                "Nhóm ester ($-\\text{COO}-$) không có tín hiệu hấp thụ ở vùng trên $3000\\text{ cm}^{-1}$.",
            ],
            "q1_e": "Tổ hợp dải rộng $\\text{O-H}$ acid ($2500 - 3300\\text{ cm}^{-1}$) và mũi $\\text{C=O}$ ($1712\\text{ cm}^{-1}$) xác nhận nhóm $-\\text{COOH}$.",
            "q2_d": [ce("C3H6O2"), ce("C2H6O"), ce("C3H4O2")],
            "q3_q": "Tên gọi theo danh pháp thay thế của carboxylic acid ứng với công thức phân tử X là:",
            "q3_c": "Ethanoic acid (tên thông thường là acetic acid).",
            "q3_d": ["Methanoic acid (tên thông thường là formic acid).", "Propanoic acid.", "Butanoic acid."],
            "q3_e": f"Carboxylic acid công thức {ce('C2H4O2')} có cấu tạo {ce('CH3COOH')}, tên thay thế là ethanoic acid (acetic acid).",
        },
        {
            "formula": "C4H10O",
            "counts": {"C": 4, "H": 10, "O": 1},
            "source": "dung môi pha sơn công nghiệp",
            "ir_peaks": [(3350, 0.76, 135, "3350 (O-H)"), (2960, 0.62, 55, "2960 (C-H)"), (1465, 0.35, 32, None), (1070, 0.66, 38, "1070 (C-O)")],
            "ms_peaks": [(31, 100, "31"), (41, 45, None), (43, 52, None), (56, 70, "56"), (74, 20, "[M⁺] = 74")],
            "q1_q": "Phổ IR của X có mũi tù rộng mạnh tại $3350\\text{ cm}^{-1}$, mũi $\\text{C-O}$ tại $1070\\text{ cm}^{-1}$ và không có mũi hấp thụ vùng $1650 - 1800\\text{ cm}^{-1}$. Hợp chất X thuộc loại nào?",
            "q1_c": "Alcohol no, đơn chức, mạch hở (chứa nhóm $-\\text{OH}$, không có liên kết $\\text{C=O}$).",
            "q1_d": [
                "Carboxylic acid no, đơn chức (phải có mũi mạnh $\\text{C=O}$ ở $1700 - 1725\\text{ cm}^{-1}$).",
                "Ester no, đơn chức (phải có mũi mạnh $\\text{C=O}$ ở $1730 - 1750\\text{ cm}^{-1}$).",
                "Ketone no, đơn chức (phải có mũi mạnh $\\text{C=O}$ ở $1705 - 1725\\text{ cm}^{-1}$).",
            ],
            "q1_e": "Mũi tù rộng tại $3350\\text{ cm}^{-1}$ đặc trưng cho $-\\text{OH}$ của alcohol và vắng mặt mũi $\\text{C=O}$.",
            "q2_d": [ce("C3H8O"), ce("C4H8O"), ce("C5H12O")],
            "q3_q": "Ứng với công thức phân tử tìm được của X, có bao nhiêu đồng phân cấu tạo là alcohol no, đơn chức, mạch hở?",
            "q3_c": "$4$",
            "q3_d": ["$2$", "$3$", "$5$"],
            "q3_e": f"Ứng với {ce('C4H10O')} có $4$ đồng phân alcohol: butan-1-ol, butan-2-ol, 2-methylpropan-1-ol và 2-methylpropan-2-ol.",
        },
        {
            "formula": "C3H8O",
            "counts": {"C": 3, "H": 8, "O": 1},
            "source": "dung dịch sát khuẩn y tế và dung môi tẩy rửa quang học",
            "ir_peaks": [(3340, 0.78, 130, "3340 (O-H)"), (2970, 0.60, 50, "2970 (C-H)"), (1460, 0.34, 30, None), (1055, 0.64, 36, "1055 (C-O)")],
            "ms_peaks": [(29, 32, None), (31, 100, "31"), (42, 24, None), (59, 18, None), (60, 26, "[M⁺] = 60")],
            "q1_q": "Phổ IR của X xuất hiện dải hấp thụ tù rộng mạnh ở $3340\\text{ cm}^{-1}$ và hoàn toàn không có mũi ở vùng $1700 - 1750\\text{ cm}^{-1}$. Hợp chất X chứa nhóm chức nào?",
            "q1_c": "Nhóm $-\\text{OH}$ của alcohol (tạo liên kết hydrogen liên phân tử nên mũi hấp thụ rộng).",
            "q1_d": [
                "Nhóm $-\\text{COO}-$ của ester đơn chức.",
                "Nhóm $-\\text{COOH}$ của carboxylic acid.",
                "Nhóm $-\\text{CHO}$ của aldehyde.",
            ],
            "q1_e": "Mũi tù rộng ở $3340\\text{ cm}^{-1}$ và không có tín hiệu $\\text{C=O}$ khẳng định nhóm chức $-\\text{OH}$ của alcohol.",
            "q2_d": [ce("C2H6O"), ce("C4H10O"), ce("C3H6O")],
            "q3_q": "Ứng với công thức phân tử của X, có bao nhiêu đồng phân cấu tạo là alcohol?",
            "q3_c": "$2$",
            "q3_d": ["$1$", "$3$", "$4$"],
            "q3_e": f"Ứng với {ce('C3H8O')} có $2$ đồng phân alcohol là propan-1-ol ({ce('CH3CH2CH2OH')}) và propan-2-ol ({ce('CH3CH(OH)CH3')}).",
        },
        {
            "formula": "C4H8O",
            "counts": {"C": 4, "H": 8, "O": 1},
            "source": "dung môi hòa tan nhựa và sơn móng tay công nghiệp",
            "ir_peaks": [(2975, 0.50, 48, None), (1718, 0.86, 24, "1718 (C=O)"), (1368, 0.56, 30, None), (1172, 0.44, 32, None)],
            "ms_peaks": [(29, 42, None), (43, 100, "43"), (57, 16, None), (72, 34, "[M⁺] = 72")],
            "q1_q": "Phổ IR của X có mũi nhọn rất mạnh tại $1718\\text{ cm}^{-1}$, không có mũi rộng của $-\\text{OH}$ trên $3100\\text{ cm}^{-1}$ và không có mũi $\\text{C-H}$ của aldehyde ở $2700 - 2850\\text{ cm}^{-1}$. Hợp chất X thuộc loại nào?",
            "q1_c": "Ketone no, đơn chức, mạch hở (chứa nhóm carbonyl $\\text{C=O}$).",
            "q1_d": [
                "Alcohol no, đơn chức (có mũi tù rộng vùng $3200 - 3600\\text{ cm}^{-1}$).",
                "Carboxylic acid (có dải rất rộng vùng $2500 - 3300\\text{ cm}^{-1}$).",
                "Ester no, đơn chức (có $2$ nguyên tử oxygen trong phân tử và mũi $\\text{C=O}$ ở $1730 - 1750\\text{ cm}^{-1}$).",
            ],
            "q1_e": "Mũi mạnh ở $1718\\text{ cm}^{-1}$ (không có $-\\text{OH}$ và không có $\\text{C-H}$ aldehyde) đặc trưng cho ketone (butanone).",
            "q2_d": [ce("C3H6O"), ce("C4H10O"), ce("C5H10O")],
            "q3_q": "Công thức cấu tạo và tên gọi đúng của ketone X là:",
            "q3_c": f"{ce('CH3-CO-CH2-CH3')} (butanone hay ethyl methyl ketone).",
            "q3_d": [
                f"{ce('CH3-CO-CH3')} (propanone hay acetone).",
                f"{ce('CH3-CH2-CH2-CHO')} (butanal).",
                f"{ce('CH3-CH2-CO-CH2-CH3')} (pentan-3-one).",
            ],
            "q3_e": f"Ketone duy nhất có công thức phân tử {ce('C4H8O')} là {ce('CH3COCH2CH3')} (butanone), có phản ứng tạo kết tủa vàng {ce('CHI3')} với {ce('I2/NaOH')}.",
        },
        {
            "formula": "C5H10O2",
            "counts": {"C": 5, "H": 10, "O": 2},
            "source": "tinh dầu tạo hương lê chín dùng trong công nghiệp bánh kẹo",
            "ir_peaks": [(2965, 0.48, 46, None), (1742, 0.82, 26, "1742 (C=O)"), (1238, 0.74, 42, "1238 (C-O)"), (1060, 0.45, 34, None)],
            "ms_peaks": [(43, 100, "43"), (61, 32, None), (73, 28, None), (102, 24, "[M⁺] = 102")],
            "q1_q": "Trên phổ IR của X không thấy tín hiệu $-\\text{OH}$ ở vùng $2500 - 3600\\text{ cm}^{-1}$, nhưng có mũi hấp thụ nhọn mạnh ở $1742\\text{ cm}^{-1}$ và $1238\\text{ cm}^{-1}$. Hợp chất X thuộc loại nào?",
            "q1_c": "Ester no, đơn chức, mạch hở.",
            "q1_d": [
                "Alcohol đa chức mạch hở.",
                "Carboxylic acid no, đơn chức.",
                "Ketone mạch hở.",
            ],
            "q1_e": "Cặp tín hiệu $1742\\text{ cm}^{-1}$ ($\\text{C=O}$) và $1238\\text{ cm}^{-1}$ ($\\text{C-O}$) kết hợp vắng mặt $-\\text{OH}$ khẳng định X là ester.",
            "q2_d": [ce("C4H8O2"), ce("C5H12O2"), ce("C6H12O2")],
            "q3_q": "Biết khi thủy phân X bằng dung dịch $\\ce{NaOH}$ đun nóng thu được muối sodium acetate ($\\ce{CH3COONa}$) và một alcohol mạch không phân nhánh. Công thức cấu tạo của X là:",
            "q3_c": f"{ce('CH3COOCH2CH2CH3')} (propyl acetate).",
            "q3_d": [
                f"{ce('CH3COOC2H5')} (ethyl acetate).",
                f"{ce('C2H5COOC2H5')} (ethyl propanoate).",
                f"{ce('CH3COOCH(CH3)2')} (isopropyl acetate).",
            ],
            "q3_e": f"X có CTPT {ce('C5H10O2')}, tạo muối {ce('CH3COONa')} và propan-1-ol mạch không nhánh nên X là {ce('CH3COOCH2CH2CH3')}.",
        },
        {
            "formula": "C2H6O",
            "counts": {"C": 2, "H": 6, "O": 1},
            "source": "nhiên liệu sinh học phối trộn vào xăng E5",
            "ir_peaks": [(3360, 0.78, 138, "3360 (O-H)"), (2972, 0.56, 48, "2972 (C-H)"), (1048, 0.68, 36, "1048 (C-O)")],
            "ms_peaks": [(29, 24, None), (31, 100, "31"), (45, 52, "45"), (46, 36, "[M⁺] = 46")],
            "q1_q": "Phổ IR của X có mũi tù rộng đặc trưng tại $3360\\text{ cm}^{-1}$, mũi $\\text{C-O}$ tại $1048\\text{ cm}^{-1}$ và không có mũi $\\text{C=O}$ ở vùng $1700\\text{ cm}^{-1}$. Hợp chất X là:",
            "q1_c": "Alcohol no, đơn chức, mạch hở (tạo được liên kết hydrogen với nước nên tan vô hạn trong nước).",
            "q1_d": [
                "Ester no, đơn chức nên hầu như không tan trong nước.",
                "Carboxylic acid yếu nên làm đổi màu quỳ tím sang đỏ.",
                "Aldehyde mạch hở nên có phản ứng tráng bạc với thuốc thử Tollens.",
            ],
            "q1_e": "Mũi tù rộng $3360\\text{ cm}^{-1}$ đặc trưng cho nhóm $-\\text{OH}$ của alcohol (ethanol), không có $\\text{C=O}$.",
            "q2_d": [ce("C3H8O"), ce("C2H4O"), ce("CH4O")],
            "q3_q": "Khi đun nóng X với xúc tác $\\ce{H2SO4}$ đặc ở $170^\\circ\\text{C}$ xảy ra phản ứng tách nước tạo alkene nào sau đây?",
            "q3_c": f"Ethylene ({ce('CH2=CH2')}).",
            "q3_d": [f"Propylene ({ce('CH2=CH-CH3')}).", f"But-2-ene ({ce('CH3-CH=CH-CH3')}).", f"Dimethyl ether ({ce('CH3OCH3')})."],
            "q3_e": f"Đun {ce('C2H5OH')} với {ce('H2SO4')} đặc ở $170^\\circ\\text{{C}}$ tách nước nội phân tử tạo {ce('CH2=CH2')} (còn ở $140^\\circ\\text{{C}}$ tạo diethyl ether).",
        },
        {
            "formula": "C3H6O2",
            "counts": {"C": 3, "H": 6, "O": 2},
            "source": "hương liệu tạo mùi rượu rum và quả mâm xôi",
            "ir_peaks": [(2985, 0.45, 44, None), (1735, 0.82, 26, "1735 (C=O)"), (1190, 0.74, 40, "1190 (C-O)"), (1010, 0.42, 34, None)],
            "ms_peaks": [(29, 64, None), (31, 100, "31"), (45, 42, None), (74, 24, "[M⁺] = 74")],
            "q1_q": "Phổ IR của X có mũi hấp thụ nhọn mạnh ở $1735\\text{ cm}^{-1}$ và mũi $\\text{C-O}$ ở $1190\\text{ cm}^{-1}$, không có dải rộng trên $3000\\text{ cm}^{-1}$. Hợp chất X thuộc loại nào?",
            "q1_c": "Ester no, đơn chức, mạch hở.",
            "q1_d": [
                "Carboxylic acid no, đơn chức.",
                "Alcohol đơn chức mạch hở.",
                "Ketone mạch hở.",
            ],
            "q1_e": "Tín hiệu $1735\\text{ cm}^{-1}$ ($\\text{C=O}$) và $1190\\text{ cm}^{-1}$ ($\\text{C-O}$) không kèm $-\\text{OH}$ đặc trưng cho ester.",
            "q2_d": [ce("C4H8O2"), ce("C2H4O2"), ce("C3H8O2")],
            "q3_q": "Biết X tham gia trực tiếp phản ứng tráng bạc khi đun nóng với thuốc thử Tollens. Tên gọi của ester X là:",
            "q3_c": f"Ethyl formate ({ce('HCOOC2H5')}).",
            "q3_d": [f"Methyl acetate ({ce('CH3COOCH3')}).", f"Methyl formate ({ce('HCOOCH3')}).", f"Ethyl acetate ({ce('CH3COOC2H5')})."],
            "q3_e": f"Ester {ce('C3H6O2')} tráng bạc phải là ester của formic acid ({ce('HCOO-')}), nên là ethyl formate ({ce('HCOOC2H5')}).",
        },
        {
            "formula": "C4H8O2",
            "counts": {"C": 4, "H": 8, "O": 2},
            "source": "mẫu acid hữu cơ tách từ bơ lên men tự nhiên",
            "ir_peaks": [(3060, 0.66, 215, "3060 (O-H acid)"), (1714, 0.85, 26, "1714 (C=O)"), (1285, 0.60, 42, "1285 (C-O)"), (940, 0.38, 38, None)],
            "ms_peaks": [(27, 36, None), (41, 34, None), (60, 100, "60"), (73, 44, None), (88, 18, "[M⁺] = 88")],
            "q1_q": "Phổ IR của X cho thấy dải hấp thụ rất rộng vùng $2500 - 3300\\text{ cm}^{-1}$ kèm mũi mạnh ở $1714\\text{ cm}^{-1}$. Hợp chất X chứa nhóm chức nào?",
            "q1_c": "Nhóm chức carboxylic acid ($-\\text{COOH}$).",
            "q1_d": [
                "Nhóm chức alcohol ($-\\text{OH}$) không có nối đôi $\\text{C=O}$.",
                "Nhóm chức ester ($-\\text{COO}-$).",
                "Nhóm chức amine ($-\\text{NH}_2$).",
            ],
            "q1_e": "Dải hấp thụ rất rộng $2500 - 3300\\text{ cm}^{-1}$ cùng mũi $\\text{C=O}$ ở $1714\\text{ cm}^{-1}$ là dấu hiệu đặc trưng của nhóm $-\\text{COOH}$.",
            "q2_d": [ce("C3H6O2"), ce("C5H10O2"), ce("C4H10O")],
            "q3_q": "Ứng với công thức phân tử tìm được của X, có bao nhiêu đồng phân cấu tạo là carboxylic acid đơn chức, mạch hở?",
            "q3_c": "$2$",
            "q3_d": ["$1$", "$3$", "$4$"],
            "q3_e": f"Ứng với {ce('C4H8O2')} có $2$ đồng phân carboxylic acid: {ce('CH3CH2CH2COOH')} (butanoic acid) và {ce('(CH3)2CHCOOH')} (2-methylpropanoic acid).",
        },
    ]

    comp = compounds[(exam_num - 1) % len(compounds)]
    M = molar_mass(comp["counts"])
    pct_c = Fraction(12 * comp["counts"]["C"] * 100, 1) / M
    pct_h = Fraction(comp["counts"]["H"] * 100, 1) / M
    pct_o = Fraction(100, 1) - pct_c - pct_h
    sample_mg = rng.choice([12, 15, 18, 20, 24, 25, 30, 35, 40, 45, 50])

    ir_svg = f"ir-{code}.svg"
    ms_svg = f"ms-{code}.svg"
    plot_ir_spectrum("Phổ hồng ngoại (IR) của hợp chất hữu cơ X", comp["ir_peaks"], assets_dir / ir_svg)
    plot_ms_spectrum("Phổ khối lượng (MS) của hợp chất hữu cơ X", comp["ms_peaks"], int(M) + 12, int(M), assets_dir / ms_svg)

    ir_ref_table = make_table(
        title="Bảng số sóng hấp thụ đặc trưng trên phổ hồng ngoại (IR) của một số nhóm chức",
        headers=["Loại hợp chất", "Liên kết đặc trưng", "Số sóng hấp thụ ($\\text{cm}^{-1}$)"],
        rows=[
            ["Alcohol", "$\\text{O-H}$ (rộng, tù)", "$3200 - 3600$"],
            ["Carboxylic acid", "$\\text{O-H}$ (rất rộng); $\\text{C=O}$", "$2500 - 3300$; $1700 - 1725$"],
            ["Ester", "$\\text{C=O}$ (mạnh, nhọn); $\\text{C-O}$", "$1730 - 1750$; $1050 - 1300$"],
            ["Aldehyde / Ketone", "$\\text{C=O}$ (mạnh, nhọn)", "$1705 - 1740$"],
        ],
    )

    q1 = build_part2_mcq(rng, f"{exam_id}-p2-q{q_start}", q_start, comp["q1_q"], comp["q1_c"], comp["q1_d"], comp["q1_e"], "detail")
    q2 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 1}",
        q_start + 1,
        "Kết hợp kết quả phân tích nguyên tố và giá trị $m/z$ của peak ion phân tử $[M^+]$ trên phổ MS, công thức phân tử của X là:",
        ce(comp["formula"]),
        comp["q2_d"],
        (
            f"Từ phổ MS có $M_X = {int(M)}$. Số nguyên tử mỗi nguyên tố: "
            f"$n_\\text{{C}} = \\frac{{{int(M)} \\cdot {fmt_tex(pct_c, 2)}}}{{1200}} = {comp['counts']['C']}$; "
            f"$n_\\text{{H}} = \\frac{{{int(M)} \\cdot {fmt_tex(pct_h, 2)}}}{{100}} = {comp['counts']['H']}$; "
            f"$n_\\text{{O}} = \\frac{{{int(M)} \\cdot {fmt_tex(pct_o, 2)}}}{{1600}} = {comp['counts']['O']}$. "
            f"Vậy công thức phân tử là {ce(comp['formula'])}."
        ),
        "detail",
    )
    q3 = build_part2_mcq(rng, f"{exam_id}-p2-q{q_start + 2}", q_start + 2, comp["q3_q"], comp["q3_c"], comp["q3_d"], comp["q3_e"], "inference")

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Xác định cấu trúc hợp chất hữu cơ bằng phương pháp phổ IR và phổ MS",
        instruction=f"Dựa vào dữ kiện phân tích nguyên tố, bảng số sóng IR và hai phổ IR, MS dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
        paragraphs=[
            (
                f"Hợp chất hữu cơ mạch hở X được tách tinh khiết (mẫu phân tích nặng ${sample_mg}\\text{{ mg}}$) từ {comp['source']}. "
                f"Kết quả phân tích nguyên tố cho thấy X chứa ${fmt_tex(pct_c, 2)}\\%\\ \\text{{C}}$, "
                f"${fmt_tex(pct_h, 2)}\\%\\ \\text{{H}}$ và ${fmt_tex(pct_o, 2)}\\%\\ \\text{{O}}$ về khối lượng. "
                f"Phổ hồng ngoại (IR) và phổ khối lượng (MS) của X được ghi nhận như hai hình dưới đây."
            )
        ],
        images=[
            {"url": f"/exams/hoa-hoc/assets/{ir_svg}", "caption": "Phổ hồng ngoại (IR) của hợp chất hữu cơ X."},
            {"url": f"/exams/hoa-hoc/assets/{ms_svg}", "caption": "Phổ khối lượng (MS) của hợp chất hữu cơ X."},
        ],
        tables=[ir_ref_table],
        mcq=[q1, q2, q3],
    )


def _cluster_a2_electrochem_corrosion_exp(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group A2: Ăn mòn điện hóa học & thí nghiệm cặp kim loại (tính độ tăng/giảm khối lượng lá kim loại có hiệu suất)."""
    systems = [
        ("Fe", "Cu", "Fe2+/Fe", "Cu2+/Cu", "CuSO4", "Fe + Cu^{2+} -> Fe^{2+} + Cu", Fraction(56), Fraction(64), 1, "tăng"),
        ("Zn", "Cu", "Zn2+/Zn", "Cu2+/Cu", "CuSO4", "Zn + Cu^{2+} -> Zn^{2+} + Cu", Fraction(65), Fraction(64), 1, "giảm"),
        ("Fe", "Ag", "Fe2+/Fe", "Ag+/Ag", "AgNO3", "Fe + 2Ag+ -> Fe^{2+} + 2Ag", Fraction(56), Fraction(108), 2, "tăng"),
        ("Cu", "Ag", "Cu2+/Cu", "Ag+/Ag", "AgNO3", "Cu + 2Ag+ -> Cu^{2+} + 2Ag", Fraction(64), Fraction(108), 2, "tăng"),
        ("Zn", "Pb", "Zn2+/Zn", "Pb2+/Pb", "Pb(NO3)2", "Zn + Pb^{2+} -> Zn^{2+} + Pb", Fraction(65), Fraction(207), 1, "tăng"),
        ("Mg", "Fe", "Mg2+/Mg", "Fe2+/Fe", "FeSO4", "Mg + Fe^{2+} -> Mg^{2+} + Fe", Fraction(24), Fraction(56), 1, "tăng"),
    ]
    m1, m2, k1, k2, salt_f, rxn, M1, M2, stoich_m2, dir_word = systems[(exam_num + rng.randint(0, len(systems) - 1)) % len(systems)]
    e1, e2 = E0_TABLE[k1], E0_TABLE[k2]
    e_pin = e2 - e1

    m_plate_init = Fraction(rng.choice([20, 25, 30, 40, 50]), 1)  # g lá kim loại M1
    vol_ml = rng.choice([100, 150, 200, 250, 300, 400])
    conc_m = Fraction(rng.choice([2, 3, 4, 5]), 10)  # 0.2 .. 0.5 M
    eff_pct = Fraction(rng.choice([60, 75, 80, 90, 100]), 1)

    n_ion_init = conc_m * Fraction(vol_ml, 1000)
    n_ion_react = n_ion_init * eff_pct / 100
    n_m1_react = n_ion_react / stoich_m2
    dm_signed = n_ion_react * M2 - n_m1_react * M1
    m_plate_final = m_plate_init + dm_signed

    q1 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start}",
        q_start,
        f"Sau khi lớp kim loại {ce(m2)} bám trực tiếp lên bề mặt lá {ce(m1)} trong dung dịch điện li {ce(salt_f)}, kiểu ăn mòn nào xảy ra trên lá kim loại {ce(m1)}?",
        f"Ăn mòn điện hóa học trong đó {ce(m1)} đóng vai trò cực âm (anode) bị oxi hóa và {ce(m2)} đóng vai trò cực dương (cathode).",
        [
            f"Chỉ xảy ra ăn mòn hóa học đơn thuần vì {ce(m1)} và {ce(m2)} không tiếp xúc trực tiếp với nhau.",
            f"Ăn mòn điện hóa học trong đó {ce(m2)} đóng vai trò cực âm (anode) bị tan ra trước.",
            f"Không xảy ra ăn mòn vì thế điện cực chuẩn $E^\\circ_{{\\text{{{k1}}}}} > E^\\circ_{{\\text{{{k2}}}}}$.",
        ],
        (
            f"Hệ thỏa mãn đủ $3$ điều kiện ăn mòn điện hóa: hai điện cực khác bản chất ({ce(m1)}, {ce(m2)}), tiếp xúc trực tiếp và cùng nhúng trong dung dịch điện li. "
            f"Do $E^\\circ_{{\\text{{{k1}}}}} < E^\\circ_{{\\text{{{k2}}}}}$, {ce(m1)} là anode bị oxi hóa."
        ),
        "detail",
    )
    q2 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 1}",
        q_start + 1,
        f"Nếu ghép cặp điện cực {ce(k1.replace('/', ' / '))} và {ce(k2.replace('/', ' / '))} thành một pin Galvani ở điều kiện chuẩn ($25^\\circ\\text{{C}}$), sức điện động chuẩn $E^\\circ_{{\\text{{pin}}}}$ bằng bao nhiêu?",
        f"${fmt_tex(e_pin, 3)}\\text{{ V}}$",
        make_numeric_distractors(
            e_pin,
            [abs(e1 + e2), e_pin + Fraction(1, 5), abs(e_pin - Fraction(2, 10)), e_pin * Fraction(3, 2)],
            lambda x: f"${fmt_tex(x, 3)}\\text{{ V}}$",
            rng,
        ),
        f"$E^\\circ_{{\\text{{pin}}}} = E^\\circ_{{\\text{{cathode}}}} - E^\\circ_{{\\text{{anode}}}} = ({fmt_signed_tex(e2, 3)}) - ({fmt_signed_tex(e1, 3)}) = {fmt_tex(e_pin, 3)}\\text{{ V}}$.",
        "detail",
    )
    q3 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 2}",
        q_start + 2,
        (
            f"Giả sử toàn bộ kim loại {ce(m2)} sinh ra đều bám hết vào lá {ce(m1)} và hiệu suất chuyển hóa muối {ce(salt_f)} đạt ${fmt_tex(eff_pct, 0)}\\%$. "
            f"Sau thí nghiệm, sấy khô và cân lại lá kim loại thì khối lượng của lá kim loại bằng bao nhiêu?"
        ),
        f"${fmt_tex(m_plate_final, 2)}\\text{{ g}}$",
        make_numeric_distractors(
            m_plate_final,
            [
                m_plate_init - dm_signed,
                m_plate_init + n_ion_react * M2,
                m_plate_init - n_m1_react * M1,
                m_plate_init + (n_ion_init * M2 - (n_ion_init / stoich_m2) * M1),
            ],
            lambda x: f"${fmt_tex(x, 2)}\\text{{ g}}$",
            rng,
        ),
        (
            f"Số mol muối phản ứng: $n = {fmt_tex(conc_m, 1)} \\cdot {fmt_tex(Fraction(vol_ml, 1000), 2)} \\cdot {fmt_tex(eff_pct / 100, 2)} = {fmt_tex(n_ion_react, 4)}\\text{{ mol}}$. "
            f"Theo {ce(rxn)}: $m_{{\\text{{{m2} bám}}}} = {fmt_tex(n_ion_react * M2, 3)}\\text{{ g}}$, $m_{{\\text{{{m1} tan}}}} = {fmt_tex(n_m1_react * M1, 3)}\\text{{ g}}$. "
            f"Vậy khối lượng lá kim loại sau thí nghiệm là ${fmt_tex(m_plate_init, 0)} + ({fmt_signed_tex(dm_signed, 3)}) \\approx {fmt_tex(m_plate_final, 2)}\\text{{ g}}$."
        ),
        "inference",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title=f"Thí nghiệm phản ứng thế và ăn mòn điện hóa học cặp kim loại {m1} – {m2}",
        instruction=f"Đọc thông tin thí nghiệm điện hóa học dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
        paragraphs=[
            (
                f"Trong phòng thí nghiệm, học sinh ngâm một lá kim loại {ce(m1)} sạch có khối lượng ban đầu ${fmt_tex(m_plate_init, 0)}\\text{{ g}}$ "
                f"vào cốc chứa ${vol_ml}\\text{{ mL}}$ dung dịch {ce(salt_f)} nồng độ ${fmt_tex(conc_m, 1)}\\text{{ M}}$ ở $25^\\circ\\text{{C}}$. "
                f"Sau một thời gian, một lớp kim loại {ce(m2)} tách ra bám lên bề mặt lá {ce(m1)}, tạo nên vô số pin điện hóa vi mô ngay trên bề mặt kim loại. "
                f"Cho biết thế điện cực chuẩn: $E^\\circ_{{\\text{{{k1}}}}} = {fmt_signed_tex(e1, 3)}\\text{{ V}}$ và $E^\\circ_{{\\text{{{k2}}}}} = {fmt_signed_tex(e2, 3)}\\text{{ V}}$."
            )
        ],
        mcq=[q1, q2, q3],
    )


def _cluster_a3_ester_lipid_saponification(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group A3: Ester – Lipid & thí nghiệm xà phòng hóa thực hành (.svg)."""
    fats = [
        ("tristearin", "(C17H35COO)3C3H5", Fraction(890), "sodium stearate", "C17H35COONa", Fraction(306), "rắn", "acid béo no"),
        ("tripalmitin", "(C15H31COO)3C3H5", Fraction(806), "sodium palmitate", "C15H31COONa", Fraction(278), "rắn", "acid béo no"),
        ("triolein", "(C17H33COO)3C3H5", Fraction(884), "sodium oleate", "C17H33COONa", Fraction(304), "lỏng", "acid béo không no"),
    ]
    fname, fform, M_fat, sname, sform, M_salt, state, acid_desc = fats[(exam_num + rng.randint(0, len(fats) - 1)) % len(fats)]
    n_fat = Fraction(rng.choice([1, 2, 3, 4, 5, 6, 8, 10]), 100)  # 0.01 .. 0.10 mol
    m_fat = n_fat * M_fat
    h_pct = Fraction(rng.choice([75, 80, 85, 90, 95]), 1)
    m_soap = n_fat * 3 * M_salt * h_pct / 100
    m_gly = n_fat * 92 * h_pct / 100

    svg_name = f"saponif-{code}.svg"
    plot_saponification_lab(
        title=f"Thí nghiệm xà phòng hóa {fname} bằng dung dịch NaOH",
        reagent_label=f"{fname.capitalize()} + dd NaOH 40%",
        out_path=assets_dir / svg_name,
    )

    q1 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start}",
        q_start,
        f"Sau khi đun sôi hỗn hợp {fname} với dung dịch {ce('NaOH')} dư và để nguội, người ta rót thêm dung dịch {ce('NaCl')} bão hòa nóng vào bát sứ nhằm mục đích chính nào sau đây?",
        f"Làm giảm độ tan của muối {sname} ({ce(sform)}) và tăng khối lượng riêng lớp nước để xà phòng tách thành lớp rắn nổi lên trên.",
        [
            "Cung cấp thêm ion $\\ce{Cl-}$ làm chất xúc tác đẩy nhanh phản ứng thủy phân chất béo.",
            f"Phản ứng hóa học trực tiếp với glycerol ({ce('C3H5(OH)3')}) tạo kết tủa trắng dễ lọc.",
            "Trung hòa hoàn toàn lượng dung dịch $\\ce{NaOH}$ còn dư sau phản ứng xà phòng hóa.",
        ],
        f"Dung dịch {ce('NaCl')} bão hòa gây hiệu ứng tách muối (salting out), làm muối {ce(sform)} ít tan hơn và nổi lên trên lớp nước muối nặng hơn.",
        "detail",
    )
    q2 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 1}",
        q_start + 1,
        f"Nhận định nào sau đây là ĐÚNG về cấu tạo và tính chất của chất béo {fname} ({ce(fform)})?",
        f"Là triester của glycerol với {acid_desc}, ở nhiệt độ thường tồn tại ở thể {state}, không tan trong nước và nhẹ hơn nước.",
        [
            f"Là chất lỏng tan vô hạn trong nước nhờ tạo được nhiều liên kết hydrogen với phân tử {ce('H2O')}.",
            f"Phản ứng thủy phân {fname} trong dung dịch {ce('NaOH')} là phản ứng thuận nghịch, cần xúc tác {ce('H2SO4')} đặc.",
            f"Sản phẩm phụ tách ra ngoài muối xà phòng là ethylene glycol ({ce('HO-CH2-CH2-OH')}).",
        ],
        f"{fname.capitalize()} là triester của glycerol ({ce('C3H5(OH)3')}) với {acid_desc}, không tan trong nước và ở thể {state} ở điều kiện thường.",
        "detail",
    )
    q3 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 2}",
        q_start + 2,
        (
            f"Nếu đem xà phòng hóa ${fmt_tex(m_fat, 2)}\\text{{ g}}$ chất béo {fname} nguyên chất bằng lượng dư dung dịch {ce('NaOH')} "
            f"với hiệu suất phản ứng đạt ${fmt_tex(h_pct, 0)}\\%$ thì khối lượng muối {sname} ({ce(sform)}) thu được bằng bao nhiêu?"
        ),
        f"${fmt_tex(m_soap, 2)}\\text{{ g}}$",
        make_numeric_distractors(
            m_soap,
            [m_soap / 3, n_fat * 3 * M_salt, m_gly, m_soap * Fraction(4, 3)],
            lambda x: f"${fmt_tex(x, 2)}\\text{{ g}}$",
            rng,
        ),
        (
            f"Số mol {fname}: $n = \\frac{{{fmt_tex(m_fat, 2)}}}{{{int(M_fat)}}} = {fmt_tex(n_fat, 2)}\\text{{ mol}}$. "
            f"Theo tỉ lệ $1:3$, khối lượng muối {ce(sform)} thu được ở hiệu suất ${fmt_tex(h_pct, 0)}\\%$: "
            f"$m = 3 \\cdot {fmt_tex(n_fat, 2)} \\cdot {int(M_salt)} \\cdot {fmt_tex(h_pct / 100, 2)} = {fmt_tex(m_soap, 2)}\\text{{ g}}$ "
            f"(đồng thời tạo ${fmt_tex(m_gly, 2)}\\text{{ g}}$ glycerol)."
        ),
        "inference",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title=f"Thực hành phản ứng xà phòng hóa chất béo {fname} và ứng dụng tách xà phòng",
        instruction=f"Đọc quy trình thí nghiệm và quan sát hình vẽ dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
        paragraphs=[
            (
                f"Xà phòng được điều chế bằng phản ứng xà phòng hóa chất béo (triglyceride) trong dung dịch kiềm mạnh ({ce('NaOH')} hoặc {ce('KOH')}). "
                f"Trong bài thực hành, nhóm học sinh sử dụng ${fmt_tex(m_fat, 2)}\\text{{ g}}$ chất béo {fname} ({ce(fform)}, $M = {int(M_fat)}$) "
                f"đun sôi nhẹ với lượng dư dung dịch {ce('NaOH')} $40\\%$ trong bát sứ, khuấy đều liên tục và thỉnh thoảng bổ sung nước cất để hỗn hợp không cạn khô. "
                f"Cuối cùng làm nguội và rót thêm dung dịch {ce('NaCl')} bão hòa nóng để tách sản phẩm xà phòng."
            )
        ],
        image=f"/exams/hoa-hoc/assets/{svg_name}",
        image_caption=f"Bộ dụng cụ thực hành phản ứng xà phòng hóa {fname}.",
        mcq=[q1, q2, q3],
    )


def _cluster_a4_industrial_equilibrium(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group A4: Cân bằng hóa học công nghiệp (Haber-Bosch NH3 hoặc Tiếp xúc SO3/H2SO4 + .svg)."""
    is_haber = (((exam_num - 1) // 4) % 2 == 0)
    if is_haber:
        svg_name = f"haber-{code}.svg"
        plot_haber_bosch_process(assets_dir / svg_name)
        # N2 + 3H2 <=> 2NH3: chọn [N2]_0, [H2]_0 và hiệu suất H% đẹp -> tính Kc hoặc [NH3]
        c_n2_0 = Fraction(rng.choice([10, 12, 15, 20]), 10)  # 1.0 .. 2.0 M
        c_h2_0 = 3 * c_n2_0
        h_pct = Fraction(rng.choice([20, 25, 30, 40, 50]), 1)
        x = c_n2_0 * h_pct / 100
        c_n2_eq = c_n2_0 - x
        c_h2_eq = c_h2_0 - 3 * x
        c_nh3_eq = 2 * x
        kc = (c_nh3_eq ** 2) / (c_n2_eq * (c_h2_eq ** 3))
        vol_tank = rng.choice([10, 20, 50])
        v_nh3_dkc = (c_nh3_eq * vol_tank) * V_M

        tbl = make_table(
            title="Số liệu nồng độ ban đầu trong bình phản ứng dung tích không đổi",
            headers=["Đại lượng", "$\\ce{N2(g)}$", "$\\ce{H2(g)}$", "$\\ce{NH3(g)}$"],
            rows=[
                ["Nồng độ ban đầu ($\\text{M}$)", f"${fmt_tex(c_n2_0, 1)}$", f"${fmt_tex(c_h2_0, 1)}$", "$0$"],
                ["Nồng độ cân bằng ($\\text{M}$)", f"${fmt_tex(c_n2_eq, 2)}$", f"${fmt_tex(c_h2_eq, 2)}$", f"${fmt_tex(c_nh3_eq, 2)}$"],
            ],
        )

        q1 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start}",
            q_start,
            f"Trong quy trình Haber – Bosch ({ce('N2(g) + 3H2(g) <=> 2NH3(g)')}, $\\Delta_r H^\\circ_{{298}} = -91{{,}}8\\text{{ kJ}}$), vì sao thực tế sản xuất không hạ nhiệt độ xuống quá thấp (ví dụ $25^\\circ\\text{{C}}$) dù phản ứng thuận tỏa nhiệt?",
            "Ở nhiệt độ quá thấp, tốc độ phản ứng quá chậm (do năng lượng liên kết $\\text{N}\\equiv\\text{N}$ rất lớn) nên không đạt hiệu quả kinh tế.",
            [
                "Ở nhiệt độ thấp, cân bằng chuyển dịch theo chiều nghịch làm giảm hiệu suất tổng hợp $\\ce{NH3}$.",
                "Ở nhiệt độ thấp, khí $\\ce{N2}$ và $\\ce{H2}$ hóa rắn ngay trong đường ống dẫn khí.",
                "Ở nhiệt độ thấp, chất xúc tác bột sắt phản ứng hết với $\\ce{NH3}$ tạo muối sắt(III).",
            ],
            "Dù nhiệt độ thấp có lợi về mặt cân bằng nhiệt động, tốc độ phản ứng lại quá chậm; do đó chọn $400 - 450^\\circ\\text{C}$ cùng xúc tác Fe để tối ưu tốc độ và hiệu suất.",
            "inference",
        )
        q2 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 1}",
            q_start + 1,
            "Dựa vào bảng số liệu nồng độ ban đầu và cân bằng của phản ứng tổng hợp ammonia, hiệu suất của phản ứng tổng hợp $\\ce{NH3}$ đạt bao nhiêu phần trăm?",
            f"${fmt_tex(h_pct, 0)}\\%$",
            make_numeric_distractors(h_pct, [h_pct / 2, h_pct + 15, 100 - h_pct, h_pct * Fraction(3, 2)], lambda v: f"${fmt_tex(v, 0)}\\%$", rng),
            f"Do tỉ lệ nồng độ ban đầu $[\\ce{{N2}}]:[\\ce{{H2}}] = 1:3$ đúng theo hệ số phương trình nên hiệu suất $H = \\frac{{{fmt_tex(x, 2)}}}{{{fmt_tex(c_n2_0, 1)}}} \\cdot 100\\% = {fmt_tex(h_pct, 0)}\\%$.",
            "detail",
        )
        q3 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 2}",
            q_start + 2,
            f"Từ bảng nồng độ cân bằng trên, giá trị hằng số cân bằng $K_C$ của phản ứng tổng hợp ammonia ở nhiệt độ thí nghiệm gần nhất với giá trị nào sau đây?",
            f"${fmt_tex(kc, 3)}$",
            make_numeric_distractors(kc, [kc * 2, kc / 2, kc * 4, (c_nh3_eq) / (c_n2_eq * c_h2_eq)], lambda v: f"${fmt_tex(v, 3)}$", rng),
            (
                f"$K_C = \\frac{{[\\ce{{NH3}}]^2}}{{[\\ce{{N2}}][\\ce{{H2}}]^3}} = "
                f"\\frac{{({fmt_tex(c_nh3_eq, 2)})^2}}{{({fmt_tex(c_n2_eq, 2)})({fmt_tex(c_h2_eq, 2)})^3}} \\approx {fmt_tex(kc, 3)}$ "
                f"(trong bình ${vol_tank}\\text{{ L}}$, lượng {ce('NH3')} tương đương ${fmt_tex(v_nh3_dkc, 1)}\\text{{ L}}$ ở đkc)."
            ),
            "detail",
        )
        return build_part2_cluster(
            code=code,
            cluster_id=cluster_id,
            exam_id=exam_id,
            title="Cân bằng hóa học và hiệu suất trong quy trình Haber – Bosch tổng hợp ammonia",
            instruction=f"Đọc thông tin, quan sát sơ đồ quy trình và bảng nồng độ dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
            paragraphs=[
                (
                    f"Quy trình Haber – Bosch tổng hợp ammonia ({ce('NH3')}) từ {ce('N2')} và {ce('H2')} theo cân bằng "
                    f"{ce('N2(g) + 3H2(g) <=> 2NH3(g)')} ($\\Delta_r H^\\circ_{{298}} = -91{{,}}8\\text{{ kJ}}$) là nền tảng của ngành sản xuất phân đạm toàn cầu. "
                    f"Khí {ce('NH3')} sinh ra được hóa lỏng tách khỏi hỗn hợp, còn khí {ce('N2')} và {ce('H2')} chưa phản ứng được bơm tuần hoàn trở lại tháp tổng hợp "
                    f"(khảo sát thực nghiệm trong bình dung tích ${vol_tank}\\text{{ L}}$)."
                )
            ],
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Sơ đồ công nghệ tổng hợp ammonia theo quy trình Haber – Bosch.",
            tables=[tbl],
            mcq=[q1, q2, q3],
        )
    else:
        # Phương pháp tiếp xúc sản xuất H2SO4: 2SO2 + O2 <=> 2SO3
        svg_name = f"contact-{code}.svg"
        plot_contact_h2so4_process(assets_dir / svg_name)
        c_so2_0 = Fraction(rng.choice([8, 10, 12, 14, 16, 18, 20, 24]), 10)  # 0.8 .. 2.4 M
        c_o2_0 = Fraction(rng.choice([10, 12, 14, 15, 16, 18, 20]), 10)
        h_pct = Fraction(rng.choice([40, 50, 60, 65, 70, 75, 80, 85]), 1)
        # 2SO2 + O2 <=> 2SO3, SO2 là chất tính hiệu suất (c_o2_0 >= c_so2_0/2 luôn đúng!)
        x = c_so2_0 * h_pct / 100  # lượng SO2 phản ứng = lượng SO3 tạo thành
        c_so2_eq = c_so2_0 - x
        c_o2_eq = c_o2_0 - x / 2
        c_so3_eq = x
        kc = (c_so3_eq ** 2) / ((c_so2_eq ** 2) * c_o2_eq)

        tbl = make_table(
            title="Số liệu nồng độ ban đầu và khi đạt trạng thái cân bằng của phản ứng oxi hóa $\\ce{SO2}$",
            headers=["Đại lượng", "$\\ce{SO2(g)}$", "$\\ce{O2(g)}$", "$\\ce{SO3(g)}$"],
            rows=[
                ["Nồng độ ban đầu ($\\text{M}$)", f"${fmt_tex(c_so2_0, 1)}$", f"${fmt_tex(c_o2_0, 1)}$", "$0$"],
                ["Nồng độ cân bằng ($\\text{M}$)", f"${fmt_tex(c_so2_eq, 2)}$", f"${fmt_tex(c_o2_eq, 2)}$", f"${fmt_tex(c_so3_eq, 2)}$"],
            ],
        )

        q1 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start}",
            q_start,
            f"Trong giai đoạn hấp thụ của phương pháp tiếp xúc sản xuất {ce('H2SO4')}, vì sao người ta dùng dung dịch {ce('H2SO4')} đặc $98\\%$ để hấp thụ khí {ce('SO3')} tạo oleum thay vì phun trực tiếp nước lạnh?",
            f"Phản ứng {ce('SO3 + H2O')} tỏa nhiệt rất mạnh, tạo màn sương mù {ce('H2SO4')} khó ngưng tụ, ăn mòn thiết bị và gây thất thoát.",
            [
                f"Khí {ce('SO3')} hoàn toàn không phản ứng với nước tinh khiết ở nhiệt độ thường.",
                f"Dùng {ce('H2SO4')} đặc $98\\%$ giúp chuyển hóa trực tiếp {ce('SO3')} thành lưu huỳnh đơn chất.",
                "Nước lạnh làm xúc tác $\\ce{V2O5}$ bốc cháy ngay trong tháp hấp thụ.",
            ],
            f"Hấp thụ {ce('SO3')} bằng {ce('H2SO4')} $98\\%$ tạo oleum ({ce('H2SO4.nSO3')}) êm dịu hơn, tránh hiện tượng sương mù acid gây hao hụt và ô nhiễm.",
            "detail",
        )
        q2 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 1}",
            q_start + 1,
            f"Xét cân bằng {ce('2SO2(g) + O2(g) <=> 2SO3(g)')} ($\\Delta_r H^\\circ_{{298}} = -197{{,}}8\\text{{ kJ}}$). Biện pháp nào sau đây làm cân bằng chuyển dịch theo chiều thuận?",
            f"Tăng áp suất chung của hệ và dùng dư khí {ce('O2')} (không khí giàu oxygen).",
            [
                "Giảm áp suất chung của hệ và tăng nhiệt độ lên trên $1000^\\circ\\text{C}$.",
                "Chỉ cần tăng khối lượng chất xúc tác $\\ce{V2O5}$ lên gấp đôi.",
                f"Bơm thêm khí {ce('SO3')} vào tháp phản ứng để tăng nồng độ sản phẩm.",
            ],
            "Phản ứng thuận giảm số mol khí ($3 \\to 2$) và tỏa nhiệt, nên tăng áp suất và tăng nồng độ chất đầu ($\\ce{O2}$) đẩy cân bằng sang chiều thuận.",
            "inference",
        )
        q3 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 2}",
            q_start + 2,
            f"Dựa vào bảng nồng độ cân bằng trên, giá trị hằng số cân bằng $K_C$ của phản ứng {ce('2SO2(g) + O2(g) <=> 2SO3(g)')} bằng bao nhiêu?",
            f"${fmt_tex(kc, 2)}$",
            make_numeric_distractors(kc, [kc * 2, kc / 2, c_so3_eq / (c_so2_eq * c_o2_eq), kc + 5], lambda v: f"${fmt_tex(v, 2)}$", rng),
            f"$K_C = \\frac{{[\\ce{{SO3}}]^2}}{{[\\ce{{SO2}}]^2[\\ce{{O2}}]}} = \\frac{{({fmt_tex(c_so3_eq, 2)})^2}}{{({fmt_tex(c_so2_eq, 2)})^2({fmt_tex(c_o2_eq, 2)})}} \\approx {fmt_tex(kc, 2)}$.",
            "detail",
        )
        return build_part2_cluster(
            code=code,
            cluster_id=cluster_id,
            exam_id=exam_id,
            title="Phương pháp tiếp xúc sản xuất sulfuric acid và cân bằng oxi hóa SO₂",
            instruction=f"Đọc thông tin, quan sát sơ đồ công nghệ và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
            paragraphs=[
                (
                    f"Sulfuric acid ({ce('H2SO4')}) là hóa chất cơ bản hàng đầu trong công nghiệp, được sản xuất chủ yếu theo phương pháp tiếp xúc gồm $3$ giai đoạn: "
                    f"sản xuất {ce('SO2')}, oxi hóa {ce('SO2')} thành {ce('SO3')} bằng xúc tác {ce('V2O5')} ở $450^\\circ\\text{{C}}$, và hấp thụ {ce('SO3')} bằng {ce('H2SO4')} đặc $98\\%$ tạo oleum. "
                    f"Kết quả khảo sát cân bằng giai đoạn hai với nồng độ ban đầu $[\\ce{{SO2}}] = {fmt_tex(c_so2_0, 1)}\\text{{ M}}$ và $[\\ce{{O2}}] = {fmt_tex(c_o2_0, 1)}\\text{{ M}}$ "
                    f"được ghi lại trong bảng dưới đây (hiệu suất chuyển hóa {ce('SO2')} đạt ${fmt_tex(h_pct, 0)}\\%$)."
                )
            ],
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Sơ đồ công nghệ sản xuất sulfuric acid theo phương pháp tiếp xúc.",
            tables=[tbl],
            mcq=[q1, q2, q3],
        )


# ===========================================================================
# GROUP B (Quy trình công nghiệp & Ứng dụng thực tế)
# ===========================================================================
def _cluster_b1_lime_kiln(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group B1: Lò nung vôi công nghiệp (.svg, ΔfH°298, cân bằng, tấn than đá & khí thải SO2)."""
    svg_name = f"lime-kiln-{code}.svg"
    plot_lime_kiln_process(assets_dir / svg_name)

    df_caco3 = Fraction(-12069, 10)
    df_cao = Fraction(-6351, 10)
    df_co2 = Fraction(-3935, 10)
    dr_h = df_cao + df_co2 - df_caco3  # +178.3 kJ/mol
    q_c = Fraction(3935, 10)

    m_cao_ton = Fraction(rng.choice([28, 42, 56, 70, 84, 112, 140]), 10)  # tấn CaO
    eff_pct = Fraction(rng.choice([50, 60, 65, 70, 75]), 1)
    c_purity_pct = Fraction(rng.choice([75, 80, 84, 90]), 1)
    s_pct = Fraction(rng.choice([10, 15, 20]), 10)  # 1.0%, 1.5%, 2.0% S trong than

    n_cao_kmol = (m_cao_ton * 1000) / 56
    q_need_mj = n_cao_kmol * dr_h
    n_c_kmol = q_need_mj / (q_c * (eff_pct / 100))
    m_coal_ton = (n_c_kmol * 12 / (c_purity_pct / 100)) / 1000
    m_so2_kg = (m_coal_ton * 1000) * (s_pct / 100) * 2  # S (32) -> SO2 (64), gấp đôi khối lượng S

    tbl = make_table(
        title="Nhiệt tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$) của các chất trong quá trình nung vôi",
        headers=["Chất", "$\\ce{CaCO3(s)}$", "$\\ce{CaO(s)}$", "$\\ce{CO2(g)}$", "$\\ce{C(graphite)}$"],
        rows=[["$\\Delta_f H^\\circ_{298}\\ (\\text{kJ/mol})$", "$-1206{,}9$", "$-635{,}1$", "$-393{,}5$", "$0$"]],
    )

    q1 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start}",
        q_start,
        f"Biến thiên enthalpy chuẩn $\\Delta_r H^\\circ_{{298}}$ của phản ứng phân hủy $1\\text{{ mol}}$ {ce('CaCO3(s)')} thành {ce('CaO(s)')} và {ce('CO2(g)')} bằng bao nhiêu?",
        f"$+{fmt_tex(dr_h, 1)}\\text{{ kJ}}$",
        [f"$-{fmt_tex(dr_h, 1)}\\text{{ kJ}}$", f"$+{fmt_tex(dr_h + 100, 1)}\\text{{ kJ}}$", f"$-{fmt_tex(abs(df_cao + df_co2), 1)}\\text{{ kJ}}$"],
        f"$\\Delta_r H^\\circ_{{298}} = (-635{{,}}1) + (-393{{,}}5) - (-1206{{,}}9) = +{fmt_tex(dr_h, 1)}\\text{{ kJ}}$ (phản ứng thu nhiệt).",
        "detail",
    )
    q2 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 1}",
        q_start + 1,
        f"Xét cân bằng {ce('CaCO3(s) <=> CaO(s) + CO2(g)')}. Biện pháp kĩ thuật nào giúp đẩy cân bằng theo chiều thuận để tăng hiệu suất thu hồi vôi sống ({ce('CaO')})?",
        "Duy trì nhiệt độ cao ($900 - 1000^\\circ\\text{C}$), đập nhỏ đá vôi vừa phải và liên tục hút khí $\\ce{CO2}$ ra khỏi lò.",
        [
            "Hạ nhiệt độ lò xuống dưới $500^\\circ\\text{C}$ và bịt kín ống khói để nén khí $\\ce{CO2}$ trong lò.",
            "Bơm thêm khí $\\ce{CO2}$ vào lò để tăng áp suất riêng phần của $\\ce{CO2}$.",
            "Không cần cấp nhiệt đốt than vì phản ứng phân hủy đá vôi tự tỏa nhiệt mạnh.",
        ],
        f"Phản ứng thuận thu nhiệt và tạo khí {ce('CO2')}, nên tăng nhiệt độ và giảm áp suất riêng phần {ce('CO2')} đẩy cân bằng mạnh sang chiều thuận.",
        "inference",
    )
    q3 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 2}",
        q_start + 2,
        (
            f"Để sản xuất ${fmt_tex(m_cao_ton, 1)}\\text{{ tấn}}$ {ce('CaO')} nguyên chất, biết ${fmt_tex(eff_pct, 0)}\\%$ nhiệt lượng đốt carbon trong than đá "
            f"(chứa ${fmt_tex(c_purity_pct, 0)}\\%$ C và ${fmt_tex(s_pct, 1)}\\%$ tạp chất lưu huỳnh) được dùng cho phản ứng phân hủy đá vôi. "
            f"Khối lượng than đá tối thiểu cần tiêu thụ gần nhất với giá trị nào sau đây?"
        ),
        f"${fmt_tex(m_coal_ton, 2)}\\text{{ tấn}}$",
        make_numeric_distractors(
            m_coal_ton,
            [m_coal_ton * (eff_pct / 100), m_coal_ton * (c_purity_pct / 100), m_coal_ton * Fraction(3, 2), m_coal_ton * Fraction(1, 2)],
            lambda x: f"${fmt_tex(x, 2)}\\text{{ tấn}}$",
            rng,
        ),
        (
            f"$n_{{\\text{{CaO}}}} = {fmt_tex(n_cao_kmol, 1)}\\text{{ kmol}} \\Rightarrow Q_{{\\text{{cần}}}} = {fmt_tex(q_need_mj, 1)}\\text{{ MJ}}$. "
            f"Số kmol C cần đốt: $n_\\text{{C}} = \\frac{{{fmt_tex(q_need_mj, 1)}}}{{393{{,}}5 \\cdot {fmt_tex(eff_pct / 100, 2)}}} = {fmt_tex(n_c_kmol, 2)}\\text{{ kmol}}$. "
            f"Khối lượng than đá: $m_{{\\text{{than}}}} = \\frac{{{fmt_tex(n_c_kmol, 2)} \\cdot 12}}{{{fmt_tex(c_purity_pct / 100, 2)} \\cdot 1000}} \\approx {fmt_tex(m_coal_ton, 2)}\\text{{ tấn}}$ "
            f"(lượng khí thải {ce('SO2')} kèm theo khoảng ${fmt_tex(m_so2_kg, 1)}\\text{{ kg}}$ cần xử lí tránh mưa acid)."
        ),
        "detail",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Lò nung vôi công nghiệp, nhiệt phản ứng và bài toán tiêu thụ nhiên liệu",
        instruction=f"Đọc thông tin, quan sát sơ đồ lò nung vôi và bảng dữ kiện nhiệt động dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
        paragraphs=[
            (
                f"Một nhà máy sản xuất vôi sống ({ce('CaO')}) nung đá vôi ({ce('CaCO3')}) ở $900 - 1000^\\circ\\text{{C}}$ theo cân bằng "
                f"{ce('CaCO3(s) <=> CaO(s) + CO2(g)')} với năng suất mẻ sản xuất ${fmt_tex(m_cao_ton, 1)}\\text{{ tấn}}$ {ce('CaO')}. "
                f"Nhiệt lượng được cung cấp từ quá trình đốt cháy than đá (chứa ${fmt_tex(c_purity_pct, 0)}\\%$ C và ${fmt_tex(s_pct, 1)}\\%$ lưu huỳnh gây phát thải {ce('SO2')}, "
                f"hiệu suất sử dụng nhiệt đạt ${fmt_tex(eff_pct, 0)}\\%$). Khí thải lò nung phải qua tháp hấp thụ để hạn chế hiện tượng mưa acid."
            )
        ],
        image=f"/exams/hoa-hoc/assets/{svg_name}",
        image_caption="Sơ đồ nguyên lí hoạt động của lò nung vôi công nghiệp.",
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def _cluster_b2_pool_brine_electrolysis(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group B2: Điện phân muối ăn xử lí nước bể bơi (.svg, PTHH, pH/HOCl, tính NaCl theo kích thước bể)."""
    svg_name = f"pool-elec-{code}.svg"
    plot_brine_electrolysis_process(assets_dir / svg_name)

    dims = [
        (25, 10, Fraction(16, 10)),  # 400 m3
        (25, 12, Fraction(15, 10)),  # 450 m3
        (25, 12, Fraction(20, 10)),  # 600 m3
        (50, 20, Fraction(18, 10)),  # 1800 m3
        (20, 10, Fraction(15, 10)),  # 300 m3
        (25, 16, Fraction(15, 10)),  # 600 m3
        (30, 15, Fraction(16, 10)),  # 720 m3
        (25, 14, Fraction(16, 10)),  # 560 m3
        (40, 15, Fraction(15, 10)),  # 900 m3
    ]
    length, width, depth = dims[(exam_num + rng.randint(0, len(dims) - 1)) % len(dims)]
    vol_m3 = Fraction(length * width, 1) * depth
    conc_gl = Fraction(rng.choice([30, 35, 40, 45, 50]), 10)  # 3.0 .. 5.0 g/L = kg/m3
    m_nacl_kg = vol_m3 * conc_gl

    q1 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start}",
        q_start,
        "Trong buồng điện phân dung dịch $\\ce{NaCl}$ không có màng ngăn của hệ thống khử trùng nước bể bơi, phương trình hóa học tổng quát tạo chất diệt khuẩn là:",
        ce("NaCl + H2O ->[\\text{đpdd, không màng ngăn}] NaClO + H2 ^"),
        [
            ce("2NaCl + 2H2O ->[\\text{đpdd, không màng ngăn}] 2Na + Cl2 ^ + O2 ^"),
            ce("NaCl + H2O ->[\\text{đpdd, không màng ngăn}] NaOH + HCl"),
            ce("2NaCl ->[\\text{đpdd, không màng ngăn}] 2Na + Cl2 ^"),
        ],
        f"Điện phân dung dịch {ce('NaCl')} không màng ngăn làm {ce('Cl2')} (ở anode) tác dụng ngay với {ce('NaOH')} (ở cathode) tạo nước Javel chứa {ce('NaClO')}.",
        "detail",
    )
    q2 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 1}",
        q_start + 1,
        (
            f"Trong nước bể bơi, ion {ce('ClO-')} tồn tại cân bằng {ce('ClO- + H2O <=> HOCl + OH-')}, trong đó phân tử {ce('HOCl')} "
            f"diệt khuẩn mạnh hơn nhiều so với ion {ce('ClO-')}. Nếu $\\text{{pH}}$ nước bể bơi tăng cao bất thường ($\\text{{pH}} > 8{{,}}2$) thì điều gì xảy ra?"
        ),
        f"Cân bằng chuyển dịch theo chiều nghịch làm giảm tỉ lệ {ce('HOCl')}, khiến hiệu quả khử trùng nước bể bơi giảm mạnh.",
        [
            f"Cân bằng chuyển dịch theo chiều thuận tạo thêm nhiều {ce('HOCl')} giúp diệt khuẩn nhanh hơn.",
            f"Toàn bộ {ce('NaClO')} bị khử thành kim loại {ce('Na')} nổi lên mặt nước.",
            f"Hiệu quả khử trùng không đổi vì nồng độ {ce('OH-')} không ảnh hưởng đến cân bằng trên.",
        ],
        f"Khi $\\text{{pH}}$ tăng, $[\\text{{OH}}^-]$ tăng làm cân bằng chuyển dịch sang trái (chiều nghịch), giảm nồng độ {ce('HOCl')}.",
        "inference",
    )
    q3 = build_part2_mcq(
        rng,
        f"{exam_id}-p2-q{q_start + 2}",
        q_start + 2,
        (
            f"Một bể bơi hình hộp chữ nhật có chiều dài ${length}\\text{{ m}}$, chiều rộng ${width}\\text{{ m}}$ và mực nước sâu trung bình ${fmt_tex(depth, 1)}\\text{{ m}}$. "
            f"Để đạt nồng độ muối ban đầu ${fmt_tex(conc_gl, 1)}\\text{{ g/L}}$ cho máy điện phân hoạt động ổn định, khối lượng muối ăn tinh khiết ({ce('NaCl')}) tối thiểu cần hòa tan vào bể là bao nhiêu?"
        ),
        f"${fmt_tex(m_nacl_kg, 0)}\\text{{ kg}}$",
        make_numeric_distractors(
            m_nacl_kg,
            [m_nacl_kg / 2, m_nacl_kg * 2, m_nacl_kg * Fraction(3, 4), m_nacl_kg + 300],
            lambda x: f"${fmt_tex(x, 0)}\\text{{ kg}}$",
            rng,
        ),
        (
            f"Thể tích nước trong bể: $V = {length} \\cdot {width} \\cdot {fmt_tex(depth, 1)} = {fmt_tex(vol_m3, 0)}\\text{{ m}}^3$. "
            f"Nồng độ ${fmt_tex(conc_gl, 1)}\\text{{ g/L}} = {fmt_tex(conc_gl, 1)}\\text{{ kg/m}}^3$. "
            f"Khối lượng {ce('NaCl')} cần hòa tan: $m = {fmt_tex(vol_m3, 0)} \\cdot {fmt_tex(conc_gl, 1)} = {fmt_tex(m_nacl_kg, 0)}\\text{{ kg}}$."
        ),
        "detail",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Công nghệ điện phân muối ăn xử lí và khử trùng nước bể bơi",
        instruction=f"Đọc thông tin và quan sát sơ đồ hệ thống điện phân muối ăn dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
        paragraphs=[
            (
                f"Hệ thống điện phân muối ăn xử lí nước cho bể bơi kích thước ${length}\\text{{ m}} \\times {width}\\text{{ m}} \\times {fmt_tex(depth, 1)}\\text{{ m}}$ "
                f"vận hành bằng cách hòa tan {ce('NaCl')} nồng độ thấp (${fmt_tex(conc_gl, 1)}\\text{{ g/L}}$) rồi dẫn nước qua buồng điện phân không màng ngăn. "
                f"Dung dịch {ce('NaClO')} sinh ra thủy phân tạo {ce('HOCl')} tiêu diệt vi khuẩn, rêu tảo an toàn khi duy trì $\\text{{pH}} = 7{{,}}2 - 7{{,}}6$."
            )
        ],
        image=f"/exams/hoa-hoc/assets/{svg_name}",
        image_caption="Sơ đồ chu trình điện phân muối ăn xử lí nước bể bơi.",
        mcq=[q1, q2, q3],
    )


def _cluster_b3_al_steel_metallurgy(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group B3: Sản xuất nhôm từ quặng bauxite (.svg) HOẶC Luyện gang thép từ quặng hematite."""
    is_al = (exam_num % 2 == 1)
    if is_al:
        svg_name = f"bauxite-{code}.svg"
        plot_al2o3_electrolysis(out_path=assets_dir / svg_name)
        m_al_target = Fraction(rng.choice([27, 54, 81, 108, 135, 162]), 10)  # tấn Al
        ore_pct = Fraction(rng.choice([40, 45, 50, 51, 60]), 1)  # % Al2O3 trong quặng bauxite
        eff_pct = Fraction(rng.choice([80, 85, 90]), 1)
        # 2Al2O3 -> 4Al + 3O2 -> 102 g Al2O3 -> 54 g Al
        m_al2o3_need = (m_al_target * 102 / 54) / (eff_pct / 100)
        m_bauxite_ton = m_al2o3_need / (ore_pct / 100)

        q1 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start}",
            q_start,
            f"Trong quy trình sản xuất nhôm từ quặng bauxite, vì sao phải phối trộn thêm cryolite ({ce('Na3AlF6')}) vào {ce('Al2O3')} trước khi điện phân nóng chảy?",
            f"Hạ nhiệt độ nóng chảy của hỗn hợp từ $\\approx 2050^\\circ\\text{{C}}$ xuống $\\approx 950^\\circ\\text{{C}}$, tăng độ dẫn điện và tạo lớp xỉ nổi ngăn nhôm lỏng bị oxi hóa.",
            [
                f"Để {ce('Na3AlF6')} đóng vai trò chất khử trực tiếp khử {ce('Al2O3')} mà không cần dòng điện.",
                f"Để tăng nhiệt độ nóng chảy của hỗn hợp lên trên $3000^\\circ\\text{{C}}$ giúp phản ứng nhanh hơn.",
                f"Để hòa tan {ce('Al2O3')} thành dung dịch nước rồi điện phân ở nhiệt độ phòng.",
            ],
            "Cryolite giúp tiết kiệm năng lượng điện rất lớn (hạ $t_{\\text{nc}}$ xuống $\\sim 950^\\circ\\text{C}$), tăng tính dẫn điện và che phủ lớp nhôm lỏng phía dưới.",
            "detail",
        )
        q2 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 1}",
            q_start + 1,
            "Vì sao trong sản xuất nhôm công nghiệp, các điện cực dương (anode) bằng than chì phải được hạ thấp dần và thay mới định kì, đồng thời phát sinh khí nhà kính $\\ce{CO2}$?",
            f"Khí {ce('O2')} sinh ra tại anode ở nhiệt độ cao (~$950^\\circ\\text{{C}}$) đốt cháy carbon của điện cực than chì tạo khí {ce('CO')} và {ce('CO2')}.",
            [
                f"Nhôm lỏng sinh ra tại anode hòa tan hoàn toàn thanh than chì tạo hợp kim {ce('Al4C3')}.",
                "Dòng điện một chiều làm carbon ở anode thăng hoa trực tiếp sang bám ở cathode.",
                f"Cryolite phản ứng hết với carbon tạo khí {ce('CF4')} trong vài phút đầu điện phân.",
            ],
            f"Tại anode: {ce('2O^{2-} -> O2 ^ + 4e')}, sau đó ở $950^\\circ\\text{{C}}$, {ce('C + O2 -> CO2')} và {ce('2C + O2 -> 2CO')} ăn mòn anode than chì.",
            "inference",
        )
        q3 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 2}",
            q_start + 2,
            (
                f"Để sản xuất ${fmt_tex(m_al_target, 1)}\\text{{ tấn}}$ nhôm nguyên chất từ loại quặng bauxite chứa ${fmt_tex(ore_pct, 0)}\\%$ {ce('Al2O3')} về khối lượng "
                f"(tạp chất không chứa nhôm), biết hiệu suất chung của cả quá trình tinh chế và điện phân đạt ${fmt_tex(eff_pct, 0)}\\%$. "
                f"Khối lượng quặng bauxite tối thiểu cần dùng gần nhất với giá trị nào sau đây?"
            ),
            f"${fmt_tex(m_bauxite_ton, 2)}\\text{{ tấn}}$",
            make_numeric_distractors(
                m_bauxite_ton,
                [m_al2o3_need, m_bauxite_ton * (eff_pct / 100), m_bauxite_ton * (ore_pct / 100), m_bauxite_ton * Fraction(2, 3)],
                lambda x: f"${fmt_tex(x, 2)}\\text{{ tấn}}$",
                rng,
            ),
            (
                f"Theo bảo toàn nguyên tố {ce('Al')} ({ce('Al2O3 -> 2Al')}, $102 \\to 54$): "
                f"$m_{{\\text{{Al}}_2\\text{{O}}_3\\text{{ cần}}}} = \\frac{{{fmt_tex(m_al_target, 1)} \\cdot 102}}{{54 \\cdot {fmt_tex(eff_pct / 100, 2)}}} = {fmt_tex(m_al2o3_need, 2)}\\text{{ tấn}}$. "
                f"Khối lượng quặng bauxite (${fmt_tex(ore_pct, 0)}\\%$ {ce('Al2O3')}): "
                f"$m_{{\\text{{quặng}}}} = \\frac{{{fmt_tex(m_al2o3_need, 2)}}}{{{fmt_tex(ore_pct / 100, 2)}}} \\approx {fmt_tex(m_bauxite_ton, 2)}\\text{{ tấn}}$."
            ),
            "detail",
        )
        return build_part2_cluster(
            code=code,
            cluster_id=cluster_id,
            exam_id=exam_id,
            title="Sản xuất nhôm từ quặng bauxite và bài toán hiệu suất điện phân nóng chảy",
            instruction=f"Đọc thông tin và quan sát sơ đồ thùng điện phân dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
            paragraphs=[
                (
                    f"Việt Nam sở hữu trữ lượng quặng bauxite rất lớn tại khu vực Tây Nguyên. Quặng bauxite (chứa ${fmt_tex(ore_pct, 0)}\\%$ {ce('Al2O3')}) "
                    f"được tinh chế bằng quy trình Bayer thành {ce('Al2O3')} sạch, sau đó hòa tan vào cryolite ({ce('Na3AlF6')}) nóng chảy và điện phân bằng dòng điện một chiều "
                    f"với điện cực than chì để sản xuất mục tiêu ${fmt_tex(m_al_target, 1)}\\text{{ tấn}}$ nhôm (hiệu suất chung ${fmt_tex(eff_pct, 0)}\\%$)."
                )
            ],
            image=f"/exams/hoa-hoc/assets/{svg_name}",
            image_caption="Sơ đồ thùng điện phân nóng chảy Al₂O₃ – cryolite sản xuất nhôm công nghiệp.",
            mcq=[q1, q2, q3],
        )
    else:
        # Luyện gang thép từ quặng hematite đỏ (Fe2O3)
        m_gang_ton = Fraction(rng.choice([50, 70, 80, 100, 120, 140]), 1)  # tấn gang
        fe_in_gang_pct = Fraction(rng.choice([95, 96]), 1)  # % Fe trong gang
        fe2o3_in_ore_pct = Fraction(rng.choice([60, 64, 70, 75, 80]), 1)  # % Fe2O3 trong quặng
        eff_pct = Fraction(rng.choice([80, 85, 90]), 1)
        m_fe_ton = m_gang_ton * fe_in_gang_pct / 100
        m_fe2o3_need = (m_fe_ton * 160 / 112) / (eff_pct / 100)
        m_ore_ton = m_fe2o3_need / (fe2o3_in_ore_pct / 100)

        tbl = make_table(
            title="Thông số nguyên liệu và sản phẩm một mẻ luyện gang lò cao",
            headers=["Chỉ tiêu", "Hàm lượng $\\ce{Fe2O3}$ trong quặng", "Hàm lượng $\\ce{Fe}$ trong gang", "Hiệu suất toàn quá trình"],
            rows=[["Giá trị", f"${fmt_tex(fe2o3_in_ore_pct, 0)}\\%$", f"${fmt_tex(fe_in_gang_pct, 0)}\\%$", f"${fmt_tex(eff_pct, 0)}\\%$"]],
        )

        q1 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start}",
            q_start,
            f"Trong lò cao luyện gang, khí nào sau đây đóng vai trò chất khử chủ yếu trực tiếp khử {ce('Fe2O3')} thành sắt nóng chảy?",
            f"Khí carbon monoxide ({ce('CO')}) sinh ra từ phản ứng của than cốc với {ce('CO2')} ở nhiệt độ cao.",
            [
                f"Khí carbon dioxide ({ce('CO2')}) sinh ra từ quá trình phân hủy đá vôi.",
                f"Khí oxygen ({ce('O2')}) trong luồng không khí nóng thổi từ dưới lò lên.",
                f"Khí nitrogen ({ce('N2')}) chiếm $78\\%$ thể tích không khí nạp vào lò.",
            ],
            "Phản ứng khử chính trong lò cao là $\\ce{Fe2O3 + 3CO ->[t^\\circ] 2Fe + 3CO2}$.",
            "detail",
        )
        q2 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 1}",
            q_start + 1,
            f"Vai trò của đá vôi ({ce('CaCO3')}) được phối trộn cùng quặng sắt và than cốc khi nạp vào lò cao là gì?",
            f"Nhiệt phân tạo {ce('CaO')} kết hợp tạp chất {ce('SiO2')} tạo xỉ lỏng {ce('CaSiO3')} nổi lên trên bảo vệ gang lỏng.",
            [
                f"Trực tiếp khử {ce('Fe2O3')} thành kim loại {ce('Fe')} mà không cần than cốc.",
                f"Bổ sung nguyên tố calcium vào gang giúp gang trở nên mềm dẻo hơn.",
                f"Hấp thụ toàn bộ khí {ce('CO')} để tránh thất thoát nhiên liệu.",
            ],
            f"{ce('CaCO3 -> CaO + CO2')}, sau đó {ce('CaO + SiO2 -> CaSiO3')} (xỉ nhẹ nổi trên bề mặt gang lỏng giúp tách tạp chất đất đá và chống oxi hóa ngược).",
            "detail",
        )
        q3 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 2}",
            q_start + 2,
            f"Dựa vào bảng thông số trên, để luyện được ${fmt_tex(m_gang_ton, 0)}\\text{{ tấn}}$ gang (chứa ${fmt_tex(fe_in_gang_pct, 0)}\\%$ Fe), khối lượng quặng hematite đỏ tối thiểu cần dùng gần nhất với giá trị nào?",
            f"${fmt_tex(m_ore_ton, 2)}\\text{{ tấn}}$",
            make_numeric_distractors(
                m_ore_ton,
                [m_fe2o3_need, m_ore_ton * (eff_pct / 100), m_ore_ton * (fe2o3_in_ore_pct / 100), m_ore_ton * Fraction(3, 4)],
                lambda x: f"${fmt_tex(x, 2)}\\text{{ tấn}}$",
                rng,
            ),
            (
                f"Khối lượng Fe trong gang: $m_{{\\text{{Fe}}}} = {fmt_tex(m_gang_ton, 0)} \\cdot {fmt_tex(fe_in_gang_pct / 100, 2)} = {fmt_tex(m_fe_ton, 2)}\\text{{ tấn}}$. "
                f"Theo {ce('Fe2O3 -> 2Fe')} ($160 \\to 112$), $m_{{\\text{{Fe}}_2\\text{{O}}_3\\text{{ cần}}}} = \\frac{{{fmt_tex(m_fe_ton, 2)} \\cdot 160}}{{112 \\cdot {fmt_tex(eff_pct / 100, 2)}}} = {fmt_tex(m_fe2o3_need, 2)}\\text{{ tấn}}$. "
                f"Khối lượng quặng hematite: $m_{{\\text{{quặng}}}} = \\frac{{{fmt_tex(m_fe2o3_need, 2)}}}{{{fmt_tex(fe2o3_in_ore_pct / 100, 2)}}} \\approx {fmt_tex(m_ore_ton, 2)}\\text{{ tấn}}$."
            ),
            "inference",
        )
        return build_part2_cluster(
            code=code,
            cluster_id=cluster_id,
            exam_id=exam_id,
            title="Quy trình luyện gang trong lò cao từ quặng hematite đỏ và bài toán nguyên liệu",
            instruction=f"Đọc thông tin công nghệ luyện kim và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
            paragraphs=[
                (
                    f"Gang và thép là vật liệu kết cấu nền tảng của ngành xây dựng và cơ khí. Trong lò cao luyện gang, hỗn hợp quặng hematite đỏ "
                    f"(thành phần chính {ce('Fe2O3')}), than cốc ({ce('C')}) và đá vôi ({ce('CaCO3')}) được nạp từ đỉnh lò, trong khi không khí nóng giàu oxygen được thổi từ dưới lên. "
                    f"Xét một mẻ sản xuất nhằm thu được ${fmt_tex(m_gang_ton, 0)}\\text{{ tấn}}$ gang với các thông số kĩ thuật trong bảng sau."
                )
            ],
            tables=[tbl],
            mcq=[q1, q2, q3],
        )


def _cluster_b4_hard_water_npk(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    q_start: int,
    exam_num: int,
    assets_dir: Path,
) -> Dict[str, Any]:
    """Group B4: Xử lí nước cứng công nghiệp HOẶC Sản xuất & phối trộn phân bón NPK."""
    is_npk = (exam_num % 2 == 1)
    if is_npk:
        # Phối trộn phân bón NPK 16-16-8 / 20-20-15 / 15-15-15 từ urea, superphosphate, KCl
        grades = [
            ("16-16-8", 16, 16, 8),
            ("20-20-15", 20, 20, 15),
            ("15-15-15", 15, 15, 15),
            ("16-8-16", 16, 8, 16),
            ("20-10-10", 20, 10, 10),
        ]
        grade_str, pct_n, pct_p2o5, pct_k2o = grades[(exam_num // 2) % len(grades)]
        area_ha = rng.choice([2, 3, 4, 5, 6, 8, 10])
        bag_kg = rng.choice([250, 300, 350, 400, 500])  # kg NPK/ha
        total_npk_kg = area_ha * bag_kg
        m_n_kg = Fraction(total_npk_kg * pct_n, 100)
        # Nếu bổ sung đủ lượng N đó chỉ bằng phân urea (NH2)2CO (46% N) -> m_urea = m_n_kg / 0.46
        m_urea_kg = m_n_kg / Fraction(46, 100)

        tbl = make_table(
            title=f"Thông số độ dinh dưỡng của phân hỗn hợp NPK {grade_str} và một số phân đơn phổ biến",
            headers=["Loại phân bón", "Công thức thành phần chính", "Độ dinh dưỡng quy ước"],
            rows=[
                [f"Phân NPK {grade_str}", "$\\ce{(NH4)2HPO4}$, $\\ce{NH4NO3}$, $\\ce{KCl}$...", f"${pct_n}\\%\\ \\text{{N}} - {pct_p2o5}\\%\\ \\ce{{P2O5}} - {pct_k2o}\\%\\ \\ce{{K2O}}$"],
                ["Phân đạm urea", "$\\ce{(NH2)2CO}$ ($M = 60$)", "$46\\%\\ \\text{N}$"],
                ["Phân potassium (MOP)", "$\\ce{KCl}$ ($M = 74{,}5$)", "$60\\%\\ \\ce{K2O}$"],
            ],
        )

        q1 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start}",
            q_start,
            f"Kí hiệu độ dinh dưỡng trên bao phân bón NPK {grade_str} biểu thị phần trăm khối lượng của các thành phần nào theo đúng thứ tự?",
            f"${pct_n}\\%$ nguyên tố $\\text{{N}}$, ${pct_p2o5}\\%$ {ce('P2O5')} và ${pct_k2o}\\%$ {ce('K2O')}.",
            [
                f"${pct_n}\\%$ nguyên tố $\\text{{N}}$, ${pct_p2o5}\\%$ nguyên tố $\\text{{P}}$ và ${pct_k2o}\\%$ nguyên tố $\\text{{K}}$.",
                f"${pct_n}\\%$ {ce('NH3')}, ${pct_p2o5}\\%$ {ce('H3PO4')} và ${pct_k2o}\\%$ {ce('KOH')}.",
                f"${pct_n}\\%$ {ce('NO3-')}, ${pct_p2o5}\\%$ {ce('PO4^{3-}')} và ${pct_k2o}\\%$ {ce('K+')}.",
            ],
            "Theo quy ước nông hóa học quốc tế và GDPT 2018: đạm tính theo $\\%\\text{N}$, lân tính theo $\\%\\ce{P2O5}$, potassium tính theo $\\%\\ce{K2O}$.",
            "detail",
        )
        q2 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 1}",
            q_start + 1,
            f"Vì sao nông dân không nên bón chung phân đạm chứa ion ammonium (như {ce('NH4NO3')}, {ce('(NH4)2SO4')}) cùng lúc với vôi tôi ({ce('Ca(OH)2')}) hoặc tro bếp giàu {ce('K2CO3')}?",
            f"Môi trường kiềm của vôi/tro bếp tác dụng với ion {ce('NH4+')} giải phóng khí {ce('NH3')} bay hơi làm mất đạm.",
            [
                f"Vôi tôi phản ứng với {ce('NH4+')} tạo kết tủa không tan làm cây không hút được nước.",
                f"Tro bếp phản ứng với phân đạm tạo khí độc {ce('Cl2')} làm cháy lá cây trồng.",
                "Hỗn hợp này đóng rắn ngay thành thạch cao làm chai cứng đất trồng.",
            ],
            f"Phản ứng {ce('NH4+ + OH- -> NH3 ^ + H2O')} làm thất thoát nguồn nitrogen dinh dưỡng ra không khí.",
            "inference",
        )
        q3 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 2}",
            q_start + 2,
            (
                f"Một nông trại bón định mức ${bag_kg}\\text{{ kg}}$ phân NPK {grade_str} cho mỗi hecta trên tổng diện tích ${area_ha}\\text{{ ha}}$ cây trồng. "
                f"Nếu muốn cung cấp đúng lượng nguyên tố nitrogen ($\\text{{N}}$) tương đương bằng phân đạm urea ($46\\%\\ \\text{{N}}$) thì cần tối thiểu bao nhiêu kg phân urea (làm tròn đến hàng đơn vị)?"
            ),
            f"${fmt_tex(m_urea_kg, 0)}\\text{{ kg}}$",
            make_numeric_distractors(
                m_urea_kg,
                [m_n_kg, m_urea_kg * Fraction(1, 2), m_urea_kg * Fraction(3, 2), m_n_kg * Fraction(46, 100)],
                lambda x: f"${fmt_tex(x, 0)}\\text{{ kg}}$",
                rng,
            ),
            (
                f"Tổng khối lượng NPK bón cho ${area_ha}\\text{{ ha}}$: ${area_ha} \\cdot {bag_kg} = {total_npk_kg}\\text{{ kg}}$. "
                f"Khối lượng nguyên tố N cung cấp: $m_\\text{{N}} = {total_npk_kg} \\cdot {pct_n}\\% = {fmt_tex(m_n_kg, 1)}\\text{{ kg}}$. "
                f"Khối lượng phân urea ($46\\%$ N) tương đương: $m_{{\\text{{urea}}}} = \\frac{{{fmt_tex(m_n_kg, 1)}}}{{0{{,}}46}} \\approx {fmt_tex(m_urea_kg, 0)}\\text{{ kg}}$."
            ),
            "detail",
        )
        return build_part2_cluster(
            code=code,
            cluster_id=cluster_id,
            exam_id=exam_id,
            title=f"Phân bón hóa học NPK {grade_str}, độ dinh dưỡng và tính toán bón phân nông nghiệp",
            instruction=f"Đọc thông tin nông hóa học và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
            paragraphs=[
                (
                    f"Phân bón khoáng hỗn hợp NPK cung cấp đồng thời ba nguyên tố đa lượng thiết yếu là nitrogen (N), phosphorus (P) và potassium (K) cho cây trồng. "
                    f"Xét kế hoạch bón phân cho một nông trại rộng ${area_ha}\\text{{ ha}}$ sử dụng phân NPK {grade_str} với định mức ${bag_kg}\\text{{ kg/ha}}$ "
                    f"dựa trên bảng thông số dinh dưỡng chuẩn dưới đây."
                )
            ],
            tables=[tbl],
            mcq=[q1, q2, q3],
        )
    else:
        # Xử lí nước cứng công nghiệp (nồi hơi nhà máy)
        vol_m3 = rng.choice([20, 40, 50, 60, 80, 100, 120])
        c_ca = Fraction(rng.choice([15, 20, 25, 30]), 10000)  # 0.0015 .. 0.0030 M
        c_mg = Fraction(rng.choice([10, 15, 20]), 10000)
        c_hco3 = Fraction(rng.choice([20, 25, 30]), 10000)
        # Bảo toàn điện tích: 2*c_ca + 2*c_mg = c_hco3 + c_cl (hoặc 2*c_so4)
        c_cl = 2 * c_ca + 2 * c_mg - c_hco3
        # Làm mềm hoàn toàn bằng Na2CO3: n_Na2CO3 = (c_ca + c_mg) * vol_m3 * 1000 (mol)
        n_soda_mol = (c_ca + c_mg) * vol_m3 * 1000
        m_soda_kg = n_soda_mol * 106 / 1000

        tbl = make_table(
            title="Thành phần nồng độ ion trong mẫu nước cấp nồi hơi công nghiệp",
            headers=["Ion", "$\\ce{Ca^{2+}}$", "$\\ce{Mg^{2+}}$", "$\\ce{HCO3-}$", "$\\ce{Cl-}$"],
            rows=[
                [
                    "Nồng độ mol ($\\text{mol/L}$)",
                    f"${fmt_tex(c_ca, 4)}$",
                    f"${fmt_tex(c_mg, 4)}$",
                    f"${fmt_tex(c_hco3, 4)}$",
                    f"${fmt_tex(c_cl, 4)}$",
                ]
            ],
        )

        q1 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start}",
            q_start,
            "Vì sao bắt buộc phải làm mềm mẫu nước trên trước khi cấp vào nồi hơi công nghiệp nhiệt độ cao?",
            f"Tránh tạo lớp cặn rắn {ce('CaCO3')}, {ce('MgCO3')} bám dày thành nồi hơi gây giảm hiệu suất truyền nhiệt, tốn nhiên liệu và nguy cơ nổ nồi hơi.",
            [
                f"Tránh để ion {ce('Ca^{2+}')} và {ce('Mg^{2+}')} bay hơi theo hơi nước gây mùi hôi cho nhà xưởng.",
                "Giúp tăng độ dẫn điện của nước trong nồi hơi lên mức cực đại.",
                f"Do nước cứng có $\\text{{pH}} < 2$ ăn mòn thủng thành nồi hơi chỉ sau vài giờ vận hành.",
            ],
            "Lớp cặn carbonate cách nhiệt rất mạnh làm quá nhiệt cục bộ thành ống nồi hơi, gây tiêu hao nhiên liệu và mất an toàn cháy nổ.",
            "detail",
        )
        q2 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 1}",
            q_start + 1,
            "Phương pháp nào sau đây có thể loại bỏ đồng thời cả tính cứng tạm thời và tính cứng vĩnh cửu của mẫu nước cấp nồi hơi trên?",
            f"Dùng dung dịch {ce('Na2CO3')} (hoặc {ce('Na3PO4')}) vừa đủ, hoặc cho nước đi qua cột nhựa trao đổi ion (cationite).",
            [
                "Chỉ cần đun sôi nước ở $100^\\circ\\text{C}$ rồi lọc bỏ kết tủa.",
                f"Dùng lượng vừa đủ dung dịch {ce('HCl')} loãng để chuyển hết {ce('HCO3-')} thành khí {ce('CO2')}.",
                f"Chỉ dùng lượng vừa đủ nước vôi trong {ce('Ca(OH)2')} để khử toàn bộ ion {ce('Cl-')}.",
            ],
            f"Mẫu nước có tính cứng toàn phần (chứa cả {ce('HCO3-')} và {ce('Cl-')}) nên phải dùng phương pháp kết tủa bằng {ce('Na2CO3')}/{ce('Na3PO4')} hoặc trao đổi ion.",
            "inference",
        )
        q3 = build_part2_mcq(
            rng,
            f"{exam_id}-p2-q{q_start + 2}",
            q_start + 2,
            f"Để làm mềm hoàn toàn ${vol_m3}\\text{{ m}}^3$ nước trên bằng phương pháp kết tủa sử dụng soda khan ({ce('Na2CO3')}, $M = 106$), khối lượng {ce('Na2CO3')} tối thiểu cần dùng là bao nhiêu?",
            f"${fmt_tex(m_soda_kg, 2)}\\text{{ kg}}$",
            make_numeric_distractors(
                m_soda_kg,
                [m_soda_kg / 2, m_soda_kg * 2, c_ca * vol_m3 * 106, c_mg * vol_m3 * 106],
                lambda x: f"${fmt_tex(x, 2)}\\text{{ kg}}$",
                rng,
            ),
            (
                f"Tổng số mol ion {ce('Ca^{2+}')} và {ce('Mg^{2+}')} trong ${vol_m3}\\text{{ m}}^3$ (${vol_m3 * 1000}\\text{{ L}}$): "
                f"$n = ({fmt_tex(c_ca, 4)} + {fmt_tex(c_mg, 4)}) \\cdot {vol_m3 * 1000} = {fmt_tex(n_soda_mol, 1)}\\text{{ mol}}$. "
                f"Do $n_{{\\text{{Na}}_2\\text{{CO}}_3}} = n_{{\\text{{Ca}}^{{2+}}}} + n_{{\\text{{Mg}}^{{2+}}}}$, khối lượng soda cần dùng là "
                f"$m = {fmt_tex(n_soda_mol, 1)} \\cdot 106 \\cdot 10^{{-3}} = {fmt_tex(m_soda_kg, 2)}\\text{{ kg}}$."
            ),
            "detail",
        )
        return build_part2_cluster(
            code=code,
            cluster_id=cluster_id,
            exam_id=exam_id,
            title="Xử lí nước cứng cấp nồi hơi công nghiệp và tính toán hóa chất làm mềm nước",
            instruction=f"Đọc thông tin và bảng phân tích thành phần ion dưới đây để trả lời các câu hỏi từ Câu {q_start} đến Câu {q_start + 2}.",
            paragraphs=[
                (
                    f"Một phân xưởng nhiệt điện sử dụng nguồn nước ngầm có tính cứng toàn phần với lưu lượng ${vol_m3}\\text{{ m}}^3$ mỗi ca vận hành. "
                    f"Kết quả phân tích nồng độ các ion chính trong mẫu nước được trình bày trong bảng dưới đây. "
                    f"Để bảo vệ hệ thống nồi hơi, nước phải được xử lí làm mềm triệt để trước khi đưa vào sử dụng."
                )
            ],
            tables=[tbl],
            mcq=[q1, q2, q3],
        )


# ---------------------------------------------------------------------------
# Cluster Pool Registry & 50/50 Swapped Assembly
# ---------------------------------------------------------------------------
ClusterFn = Callable[[random.Random, str, str, str, int, int, Path], Dict[str, Any]]

GROUP_A_POOL: List[Tuple[str, ClusterFn]] = [
    ("ir_ms_organic", _cluster_a1_organic_ir_ms),
    ("electrochem_corrosion_exp", _cluster_a2_electrochem_corrosion_exp),
    ("ester_lipid_saponification", _cluster_a3_ester_lipid_saponification),
    ("industrial_equilibrium", _cluster_a4_industrial_equilibrium),
]

GROUP_B_POOL: List[Tuple[str, ClusterFn]] = [
    ("lime_kiln", _cluster_b1_lime_kiln),
    ("pool_brine_electrolysis", _cluster_b2_pool_brine_electrolysis),
    ("al_steel_metallurgy", _cluster_b3_al_steel_metallurgy),
    ("hard_water_npk", _cluster_b4_hard_water_npk),
]


def generate_part2(
    rng: random.Random,
    exam_num: int,
    exam_id: str,
    assets_dir: Path,
    base_seed: int = 2026,
    seen_fingerprints: set | None = None,
) -> List[Dict[str, Any]]:
    """Generate 2 Part 2 clusters (1 Group A + 1 Group B) with 50/50 random swap between Q10-12 and Q13-15."""
    ep = f"e{exam_num:03d}"

    # Balanced round-robin + RNG offset across the 4 types in each group so all 8 types appear evenly
    idx_a = (exam_num - 1) % len(GROUP_A_POOL)
    # Shift Group B index by (exam_num - 1) // 4 so every (A, B) pair mixes richly
    idx_b = ((exam_num - 1) + ((exam_num - 1) // len(GROUP_A_POOL))) % len(GROUP_B_POOL)

    pair = [GROUP_A_POOL[idx_a], GROUP_B_POOL[idx_b]]
    # 50/50 random swap of Q10-12 vs Q13-15
    if rng.random() < 0.5:
        pair.reverse()

    clusters: List[Dict[str, Any]] = []
    for slot_idx, (_cid, fn) in enumerate(pair, start=1):
        q_start = 10 if slot_idx == 1 else 13
        code = f"hh2_{ep}_{slot_idx:02d}"
        cluster_id = f"{exam_id}-p2-c{slot_idx}"
        cl = fn(rng, code, cluster_id, exam_id, q_start, exam_num, assets_dir)
        if seen_fingerprints is not None:
            fp = (
                tuple(cl.get("paragraphs", [])),
                tuple(sorted(q["question"] for q in cl.get("mcq", []))),
            )
            attempts = 0
            while fp in seen_fingerprints and attempts < 20:
                _cleanup_cluster_svgs(cl, assets_dir)
                cl = fn(rng, code, cluster_id, exam_id, q_start, exam_num + attempts + 1, assets_dir)
                fp = (
                    tuple(cl.get("paragraphs", [])),
                    tuple(sorted(q["question"] for q in cl.get("mcq", []))),
                )
                attempts += 1
            seen_fingerprints.add(fp)
        clusters.append(cl)
    return clusters
