"""Grade 11 Biology - Plant Physiology (Sinh học cơ thể thực vật, GDPT 2018)."""

from __future__ import annotations

import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .. import svg_plotter
from ..utils import (
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    ce,
    fmt_tex,
    fmt_vn,
    make_table,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ===========================================================================
# PART 1: TRUE / FALSE TEMPLATES (6-8 STATEMENT POOLS)
# ===========================================================================
def g11_plant_p1_water_minerals_xylem_phloem(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    k_xylem_below = rng.choice([45, 52, 58, 64])
    k_phloem_below = rng.choice([82, 95, 108, 120])
    k_xylem_mid_with = rng.choice([43, 50, 55, 61])
    k_phloem_mid_with = rng.choice([12, 16, 20, 24])
    k_xylem_above_with = rng.choice([40, 46, 51, 57])
    k_phloem_above_with = rng.choice([3, 4, 5, 6])
    k_xylem_mid_ctrl = rng.choice([34, 38, 42, 46])
    k_phloem_mid_ctrl = rng.choice([48, 54, 60, 66])

    tbl = make_table(
        "Hàm lượng ion K⁺ phóng xạ (đơn vị tương đối) ở các đoạn thân liễu sau 5 giờ",
        ["Vị trí đo", "Không chèn giấy parafin (ĐC): Gỗ", "Không chèn giấy parafin (ĐC): Vỏ", "Có chèn giấy parafin: Gỗ", "Có chèn giấy parafin: Vỏ"],
        [
            ["Dưới vùng chèn", k_xylem_below, k_phloem_below, k_xylem_below + 2, k_phloem_below - 4],
            ["Vùng chèn giấy", k_xylem_mid_ctrl, k_phloem_mid_ctrl, k_xylem_mid_with, k_phloem_mid_with],
            ["Trên vùng chèn", k_xylem_above_with - 4, k_phloem_above_with + 28, k_xylem_above_with, k_phloem_above_with],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Khi chèn giấy tẩm parafin ngăn cách phần vỏ và phần gỗ ở đoạn giữa thân, hàm lượng {ce('K+')} ở phần vỏ vùng chèn giảm mạnh xuống còn {k_phloem_mid_with} đơn vị so với {k_phloem_mid_ctrl} đơn vị ở đối chứng.",
            True,
            f"Đúng. Số liệu bảng cho thấy giấy parafin chặn dòng vận chuyển ngang từ gỗ sang vỏ nên hàm lượng {ce('K+')} ở vỏ vùng chèn giảm từ {k_phloem_mid_ctrl} xuống {k_phloem_mid_with}.",
        ),
        (
            f"Ở cây đối chứng không chèn giấy parafin, ion {ce('K+')} được vận chuyển chủ yếu theo mạch gỗ từ rễ lên và có thể di chuyển ngang sang mạch rây ở phần vỏ.",
            True,
            f"Đúng. Khi không bị ngăn bởi parafin, {ce('K+')} từ mạch gỗ khuếch tán ngang qua tia ruột sang mạch rây ở vỏ nên vùng trên của vỏ vẫn có {k_phloem_above_with + 28} đơn vị.",
        ),
        (
            f"Thí nghiệm chứng minh mạch gỗ chỉ gồm các tế bào sống có màng sinh chất nên giấy tẩm parafin đã tiêu diệt tế bào mạch gỗ làm {ce('K+')} không đi lên được.",
            False,
            f"Sai. Mạch gỗ gồm các tế bào chết (quản bào và mạch ống) hóa gỗ; trong thí nghiệm có chèn parafin, hàm lượng {ce('K+')} trong phần gỗ phía trên vẫn đạt {k_xylem_above_with} đơn vị.",
        ),
        (
            "Động lực đẩy dòng mạch gỗ đi lên gồm lực đẩy của áp suất rễ, lực hút do thoát hơi nước ở lá và lực liên kết giữa các phân tử nước với nhau và với thành mạch gỗ.",
            True,
            "Đúng. Ba động lực phối hợp giúp cột nước và ion khoáng vận chuyển liên tục một chiều từ rễ lên thân và lá trong mạch gỗ.",
        ),
        (
            "Dòng mạch rây vận chuyển chất hữu cơ (chủ yếu là sucrose) cùng một số ion khoáng như K⁺ từ cơ quan nguồn (lá) đến cơ quan chứa theo cơ chế chênh lệch áp suất thẩm thấu.",
            True,
            "Đúng. Theo giả thuyết dòng áp suất, sự nạp đường ở nguồn làm tăng áp suất thẩm thấu, kéo nước từ mạch gỗ vào đẩy dịch mạch rây về nơi sử dụng hoặc dự trữ.",
        ),
        (
            f"Nếu bóc bỏ một khoanh vỏ ở thân cây hai lá mầm (cắt đứt mạch rây nhưng giữ nguyên mạch gỗ), nước và ion {ce('K+')} từ rễ sẽ lập tức ngừng vận chuyển lên ngọn.",
            False,
            "Sai. Khoanh vỏ chỉ loại bỏ mạch rây; mạch gỗ nằm ở phía trong vẫn còn nguyên vẹn nên vẫn tiếp tục vận chuyển nước và muối khoáng lên phần ngọn.",
        ),
        (
            "Trong hấp thụ khoáng chủ động ở tế bào lông hút, rễ cây vận chuyển các ion ngược chiều gradient nồng độ và cần tiêu tốn năng lượng ATP từ hô hấp tế bào.",
            True,
            "Đúng. Bơm ion trên màng sinh chất sử dụng ATP để hấp thụ khoáng ngược chiều nồng độ từ dung dịch đất vào tế bào lông hút.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Vận chuyển dòng mạch gỗ, mạch rây và thí nghiệm giấy tẩm parafin",
        content=(
            f"Để nghiên cứu con đường vận chuyển ion khoáng trong thân cây gỗ, người ta tách một đoạn vỏ khỏi phần gỗ ở vùng giữa thân cây liễu, "
            f"chèn một lá giấy tẩm parafin không thấm nước giữa gỗ và vỏ (vẫn giữ nguyên hai đầu nối liền), rồi cung cấp dung dịch chứa {ce('K+')} "
            f"phóng xạ cho rễ hấp thụ trong 5 giờ. Bảng dưới đây ghi lại kết quả đo hàm lượng {ce('K+')} phóng xạ."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_plant_p1_stomata_transpiration(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    upper_land = rng.choice([25, 35, 40])
    lower_land = rng.choice([240, 280, 320])
    upper_float = rng.choice([310, 360, 400])
    trans_light = rng.choice([180, 210, 240])
    trans_dark = rng.choice([22, 28, 34])

    tbl = make_table(
        "Mật độ khí khổng và cường độ thoát hơi nước ở hai loài thực vật",
        ["Đối tượng thực vật", "Khí khổng mặt trên (chiếc/mm²)", "Khí khổng mặt dưới (chiếc/mm²)", "Thoát hơi nước ban ngày (mg/dm²·h)", "Thoát hơi nước ban đêm (mg/dm²·h)"],
        [
            ["Cây trên cạn (đậu tương)", upper_land, lower_land, trans_light, trans_dark],
            ["Cây lá nổi (súng nước)", upper_float, 0, trans_light + 65, trans_dark + 8],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Ở cây đậu tương sống trên cạn, mật độ khí khổng ở mặt dưới lá ({lower_land} chiếc/mm²) cao gấp nhiều lần mặt trên ({upper_land} chiếc/mm²) giúp hạn chế mất nước quá mức khi nắng gắt.",
            True,
            f"Đúng. Phân bố khí khổng tập trung ở mặt dưới lá cây trên cạn ({lower_land} so với {upper_land} chiếc/mm²) tránh bức xạ trực tiếp và giảm thoát hơi nước thừa.",
        ),
        (
            f"Ở cây súng lá nổi trên mặt nước, toàn bộ khí khổng phân bố ở biểu bì mặt trên ({upper_float} chiếc/mm²) để tiếp xúc trực tiếp với không khí trao đổi khí và thoát hơi nước.",
            True,
            "Đúng. Mặt dưới lá súng áp sát mặt nước nên không có khí khổng; mặt trên tiếp xúc không khí tập trung toàn bộ khí khổng.",
        ),
        (
            "Khi tế bào khí khổng tích lũy ion K⁺ làm tăng áp suất thẩm thấu, nước thẩm thấu vào trong khiến thành mỏng phía ngoài căng giãn mạnh hơn thành dày phía trong, làm khí khổng mở ra.",
            True,
            "Đúng. Cấu tạo thành trong dày, thành ngoài mỏng của cặp tế bào hình hạt đậu khiến tế bào cong ra khi trương nước, mở rộng khe khí khổng.",
        ),
        (
            "Trong điều kiện cây bị hạn hán kéo dài, rễ tổng hợp hormone abscisic acid (ABA) kích thích bơm K⁺ đi vào tế bào khí khổng để duy trì mở rộng khí khổng suốt ngày đêm.",
            False,
            "Sai. Khi thiếu nước, ABA kích thích đóng khí khổng bằng cách thúc đẩy giải phóng ion K⁺ và nước ra khỏi tế bào bảo vệ nhằm giảm thoát hơi nước.",
        ),
        (
            f"Vào ban đêm, cây đậu tương vẫn mất nước nhẹ ({trans_dark} mg/dm²·h) chủ yếu qua lớp cutin mỏng trên bề mặt biểu bì lá vì phần lớn khí khổng đã đóng.",
            True,
            "Đúng. Thực vật có hai con đường thoát hơi nước là qua khí khổng (chủ yếu, có điều tiết) và qua lớp cutin (lượng nhỏ, không điều tiết).",
        ),
        (
            "Thoát hơi nước qua khí khổng chỉ gây lãng phí nước cho cây trồng mà hoàn toàn không có vai trò gì đối với trao đổi khí hay điều hòa nhiệt độ lá.",
            False,
            "Sai. Thoát hơi nước tạo động lực đầu trên kéo dòng mạch gỗ, mở đường cho CO₂ khuếch tán vào quang hợp và giúp hạ nhiệt bề mặt lá.",
        ),
        (
            "Cây thủy sinh sống chìm hoàn toàn trong nước thường có rất nhiều khí khổng hoạt động mạnh ở cả hai mặt lá để hút khoáng.",
            False,
            "Sai. Thực vật chìm hoàn toàn trong nước hấp thụ trực tiếp khí hòa tan và muối khoáng qua bề mặt biểu bì nên tiêu giảm khí khổng và lớp cutin.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cấu tạo khí khổng và cơ chế thoát hơi nước ở thực vật",
        content=(
            "Khảo sát phân bố khí khổng và cường độ thoát hơi nước của loài cây trên cạn (đậu tương) và loài cây thủy sinh lá nổi (súng nước), "
            "nhóm nghiên cứu thu được bảng số liệu sau đây."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_plant_p1_nitrogen_metabolism(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    ph_val = rng.choice(["6,5", "6,8", "7,0"])
    pool: List[Tuple[str, bool, str]] = [
        (
            f"Thực vật chủ yếu hấp thụ nitrogen khoáng từ đất dưới hai dạng ion hòa tan là ammonium ({ce('NH4+')}) và nitrate ({ce('NO3-')}).",
            True,
            f"Đúng. Cây trồng không hấp thụ trực tiếp được phân tử {ce('N2')} tự do hay nitrogen hữu cơ mà hấp thụ chủ yếu dạng {ce('NH4+')} và {ce('NO3-')}.",
        ),
        (
            f"Trong mô thực vật, quá trình khử nitrate diễn ra theo hai bước liên tiếp: {ce('NO3- -> NO2- -> NH4+')} nhờ enzyme nitrate reductase và nitrite reductase.",
            True,
            f"Đúng. Ion {ce('NO3-')} được khử thành {ce('NO2-')} ở tế bào chất rồi chuyển vào lục lạp để khử tiếp thành {ce('NH4+')} trước khi đồng hóa.",
        ),
        (
            f"Quá trình đồng hóa {ce('NH4+')} thành amino acid trong tế bào thực vật xảy ra thông qua các phản ứng amin hóa keto acid và chuyển vị amin, tránh gây độc cho tế bào.",
            True,
            f"Đúng. Tích lũy nhiều {ce('NH4+')} tự do gây độc nên cây nhanh chóng kết hợp {ce('NH4+')} với keto acid tạo glutamine, glutamate và các amino acid khác.",
        ),
        (
            f"Vi khuẩn cố định nitrogen sống cộng sinh trong nốt sần cây họ Đậu (*Rhizobium*) sử dụng enzyme nitrogenase để chuyển hóa {ce('NO3-')} thành khí {ce('N2')} bay hơi.",
            False,
            f"Sai. Vi khuẩn cố định nitrogen sử dụng enzyme nitrogenase chuyển {ce('N2')} khí quyển thành {ce('NH3')} ({ce('NH4+')}); quá trình biến {ce('NO3-')} thành {ce('N2')} là phản nitrate hóa.",
        ),
        (
            f"Khi đất trồng bị ngập úng lâu ngày, thiếu {ce('O2')} (kị khí), nhóm vi khuẩn phản nitrate hóa phát triển mạnh làm thất thoát đạm đất dưới dạng khí {ce('N2')}.",
            True,
            f"Đúng. Đất bí khí tạo điều kiện cho vi khuẩn phản nitrate hóa hoạt động, biến {ce('NO3-')} thành {ce('N2')} gây mất đạm; vì vậy cần làm đất tơi xốp và tiêu úng.",
        ),
        (
            f"Quá trình nitrate hóa do vi khuẩn *Nitrosomonas* và *Nitrobacter* thực hiện chuyển hóa {ce('NH4+ -> NO2- -> NO3-')} trong điều kiện đất kị khí hoàn toàn không có {ce('O2')}.",
            False,
            f"Sai. Nitrate hóa là quá trình oxi hóa hiếu khí, đòi hỏi đất giàu {ce('O2')} và độ pH trung tính (khoảng {ph_val}).",
        ),
        (
            "Vi khuẩn ammoni hóa phân giải xác sinh vật chứa protein thành NH₄⁺ giúp tái cung cấp nguồn nitrogen khoáng cho hệ sinh thái.",
            True,
            "Đúng. Vi khuẩn và nấm hoại sinh phân giải chất hữu cơ giải phóng NH₄⁺ vào dung dịch đất (ammoni hóa).",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Chuyển hóa nitrogen trong đất và đồng hóa nitrogen ở thực vật",
        content=(
            f"Trong nông nghiệp bền vững, việc cày xới đất tơi xốp (pH khoảng {ph_val}) kết hợp luân canh cây họ Đậu giúp tối ưu hóa chu trình "
            f"chuyển hóa nitrogen trong đất và nâng cao hiệu quả sử dụng phân đạm của cây trồng."
        ),
        statements=pool,
    )


def g11_plant_p1_photosynthesis_co2_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    c3_comp = float(rng.choice([45, 50, 55, 60]))
    c3_sat = float(rng.choice([750, 800, 850]))
    c3_max = float(rng.choice([24, 26, 28, 30]))
    c4_comp = float(rng.choice([4, 5, 8, 10]))
    c4_sat = float(rng.choice([350, 400, 450]))
    c4_max = float(rng.choice([38, 40, 42, 44]))
    dark_resp = float(rng.choice([-4, -5, -6]))

    fname = f"photosynthesis-co2-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_photosynthesis_co2(
            c3_comp=c3_comp,
            c3_sat=c3_sat,
            c3_max=c3_max,
            c4_comp=c4_comp,
            c4_sat=c4_sat,
            c4_max=c4_max,
            dark_resp=dark_resp,
            out_path=asset_dir / fname,
        )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Điểm bù {ce('CO2')} của thực vật {ce('C4')} ({int(c4_comp)} ppm) thấp hơn rõ rệt so với thực vật {ce('C3')} ({int(c3_comp)} ppm).",
            True,
            f"Đúng. Trên đồ thị, đường cong {ce('C4')} cắt trục hoành tại {int(c4_comp)} ppm, nhỏ hơn điểm bù {int(c3_comp)} ppm của {ce('C3')}.",
        ),
        (
            f"Khi nồng độ {ce('CO2')} đạt điểm bão hòa, cường độ quang hợp cực đại của {ce('C4')} là ${int(c4_max)}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$, cao hơn mức ${int(c3_max)}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$ của {ce('C3')}.",
            True,
            f"Đúng. Đỉnh bão hòa trên đồ thị của {ce('C4')} đạt {int(c4_max)} còn {ce('C3')} đạt {int(c3_max)} mg CO₂/dm²·h.",
        ),
        (
            f"Nếu tăng nồng độ {ce('CO2')} từ {int(c4_sat)} ppm lên {int(c3_sat)} ppm, cường độ quang hợp của thực vật {ce('C4')} tiếp tục tăng tuyến tính gấp đôi.",
            False,
            f"Sai. Thực vật {ce('C4')} đã đạt bão hòa ở {int(c4_sat)} ppm nên từ {int(c4_sat)} đến {int(c3_sat)} ppm cường độ quang hợp đi ngang ổn định.",
        ),
        (
            f"Thực vật {ce('C3')} có hô hấp sáng do hoạt tính oxygenase của enzyme RuBisCO nên điểm bão hòa {ce('CO2')} ({int(c3_sat)} ppm) cao hơn {ce('C4')} ({int(c4_sat)} ppm).",
            True,
            f"Đúng. Hô hấp sáng cạnh tranh với cố định {ce('CO2')} ở {ce('C3')}, nên {ce('C3')} đòi hỏi nồng độ {ce('CO2')} cao hơn mới ức chế được hô hấp sáng và bão hòa.",
        ),
        (
            f"Tại nồng độ {ce('CO2')} bằng $0\\text{{ ppm}}$, giá trị cường độ trao đổi khí âm (${int(dark_resp)}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$) phản ánh quá trình thải {ce('CO2')} do hô hấp.",
            True,
            f"Đúng. Khi không có {ce('CO2')} đầu vào, quang hợp bằng 0 nên hệ chỉ thải {ce('CO2')} từ hô hấp tế bào.",
        ),
        (
            f"Thực vật CAM cố định {ce('CO2')} sơ cấp bằng enzyme PEP carboxylase vào ban ngày khi khí khổng mở rộng hoàn toàn.",
            False,
            f"Sai. Thực vật CAM mở khí khổng cố định {ce('CO2')} thành malic acid vào ban đêm và đóng khí khổng vào ban ngày để thực hiện chu trình Calvin.",
        ),
        (
            f"Trong điều kiện ánh sáng mạnh và nhiệt độ cao, thực vật {ce('C3')} có năng suất sinh học cao hơn hẳn thực vật {ce('C4')} nhờ không tiêu tốn ATP cho bơm PEP carboxylase.",
            False,
            f"Sai. Tuy {ce('C4')} tốn thêm ATP tái tạo PEP nhưng tránh được hô hấp sáng nên ở nhiệt độ cao và ánh sáng mạnh, {ce('C4')} cho năng suất vượt trội {ce('C3')}.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Đồ thị cường độ quang hợp theo nồng độ CO₂ ở thực vật C₃ và C₄",
        content=(
            f"Đồ thị dưới đây ghi nhận sự biến thiên cường độ quang hợp thuần theo nồng độ {ce('CO2')} (ppm) ở một loài thực vật {ce('C3')} "
            f"và một loài thực vật {ce('C4')} trong điều kiện ánh sáng bão hòa và nhiệt độ tối ưu."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Cường độ quang hợp của thực vật C₃ và C₄ theo nồng độ CO₂.",
    )


def g11_plant_p1_maize_vs_rice_biomass(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    rice_380 = rng.choice([18, 20, 22])
    rice_700 = rng.choice([29, 31, 33])
    maize_380 = rng.choice([34, 36, 38])
    maize_700 = rng.choice([36, 38, 40])
    temp_hi = rng.choice([36, 38])

    tbl = make_table(
        "Cường độ quang hợp thuần (mg CO₂/dm²·h) của ngô và lúa ở hai nồng độ CO₂",
        ["Loài cây", "380 ppm CO₂ (25°C)", "700 ppm CO₂ (25°C)", f"380 ppm CO₂ ({temp_hi}°C)"],
        [
            ["Lúa (Oryza sativa)", rice_380, rice_700, rice_380 - 6],
            ["Ngô (Zea mays)", maize_380, maize_700, maize_380 + 3],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Ở điều kiện khí quyển hiện tại ($380\\text{{ ppm}}$ {ce('CO2')}), cây ngô ({ce('C4')}) có cường độ quang hợp thuần cao hơn cây lúa ({ce('C3')}) ở cả $25^\\circ\\text{{C}}$ và ${temp_hi}^\\circ\\text{{C}}$.",
            True,
            f"Đúng. Tại 380 ppm, ngô đạt {maize_380}–{maize_380 + 3} còn lúa chỉ đạt {rice_380 - 6}–{rice_380} mg CO₂/dm²·h.",
        ),
        (
            f"Khi tăng nồng độ {ce('CO2')} từ $380\\text{{ ppm}}$ lên $700\\text{{ ppm}}$ ở $25^\\circ\\text{{C}}$, tốc độ quang hợp của lúa tăng mạnh hơn nhiều so với ngô do hạn chế được hô hấp sáng.",
            True,
            f"Đúng. Lúa tăng từ {rice_380} lên {rice_700} (tăng {rice_700 - rice_380} đơn vị) vì CO₂ cao ức chế oxygenase của RuBisCO, còn ngô gần như đã bão hòa ở 380–400 ppm.",
        ),
        (
            f"Ở nhiệt độ cao ${temp_hi}^\\circ\\text{{C}}$, cường độ quang hợp của lúa giảm từ {rice_380} xuống {rice_380 - 6} do nhiệt độ cao làm tăng tỉ lệ {ce('O2')}/{ce('CO2')} hòa tan và kích thích hô hấp sáng.",
            True,
            f"Đúng. Ở thực vật {ce('C3')} như lúa, nhiệt độ cao làm khí khổng khép bớt và tăng ái lực RuBisCO với {ce('O2')}, đẩy mạnh hô hấp sáng.",
        ),
        (
            "Sản phẩm ổn định đầu tiên của quá trình cố định CO₂ ở cây ngô là hợp chất 3 carbon (3-PGA) tạo ra trực tiếp tại tế bào mô giậu.",
            False,
            "Sai. Ở thực vật C₄ (ngô), cố định CO₂ đầu tiên tại tế bào mô giậu tạo hợp chất 4 carbon là oxaloacetate (OAA), sau đó mới chuyển vào tế bào bao bó mạch thực hiện chu trình Calvin.",
        ),
        (
            "Trong lá cây lúa, cả phản ứng cố định CO₂ đầu tiên lẫn chu trình Calvin đều diễn ra trong lục lạp của tế bào mô giậu.",
            True,
            "Đúng. Thực vật C₃ chỉ có một loại lục lạp ở tế bào mô giậu đảm nhiệm toàn bộ pha sáng và pha tối.",
        ),
        (
            f"Nếu tăng nồng độ {ce('O2')} môi trường từ $21\\%$ lên $40\\%$, năng suất tích lũy sinh khối của cây ngô sẽ giảm sút nghiêm trọng hơn cây lúa.",
            False,
            f"Sai. Cây ngô ({ce('C4')}) cô đặc {ce('CO2')} tại tế bào bao bó mạch nên rất ít chịu ảnh hưởng của {ce('O2')} cao; cây lúa ({ce('C3')}) mới bị hô hấp sáng mạnh và giảm năng suất.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="So sánh năng suất quang hợp của ngô (C₄) và lúa (C₃)",
        content=(
            "Bảng số liệu dưới đây so sánh cường độ quang hợp thuần giữa cây lúa (thực vật C₃) và cây ngô (thực vật C₄) "
            "khi thay đổi nồng độ CO₂ và nhiệt độ không khí ở cùng cường độ ánh sáng cao."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_plant_p1_aerobic_respiration(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n_glu = rng.choice([2, 3, 4])
    atp_total = 32 * n_glu
    co2_total = 6 * n_glu
    pool: List[Tuple[str, bool, str]] = [
        (
            "Bốn giai đoạn của hô hấp hiếu khí ở thực vật theo thứ tự diễn ra gồm: đường phân, oxi hóa pyruvate thành acetyl-CoA, chu trình Krebs và chuỗi truyền electron.",
            True,
            "Đúng. Đường phân diễn ra ở tế bào chất, còn ba giai đoạn sau diễn ra trong ti thể để giải phóng năng lượng tối đa từ glucose.",
        ),
        (
            f"Khi phân giải hoàn toàn {n_glu} phân tử glucose theo con đường hô hấp hiếu khí, tế bào thu được tối đa {co2_total} phân tử {ce('CO2')} và khoảng {atp_total} phân tử ATP.",
            True,
            f"Đúng. Mỗi phân tử glucose qua hô hấp hiếu khí tạo 6 {ce('CO2')} (2 ở oxi hóa pyruvate + 4 ở chu trình Krebs) và khoảng 30–32 ATP (với 32 ATP/glucose cho {atp_total} ATP).",
        ),
        (
            "Giai đoạn đường phân diễn ra tại chất nền ti thể và đòi hỏi phải có mặt phân tử O₂ mới phân giải được glucose thành pyruvate.",
            False,
            "Sai. Đường phân xảy ra ở tế bào chất và không cần O₂ (là giai đoạn chung của cả hô hấp hiếu khí và lên men).",
        ),
        (
            "Chuỗi truyền electron hô hấp nằm trên màng trong ti thể, nơi tổng hợp phần lớn lượng ATP nhờ cơ chế hóa thẩm qua ATP synthase và có O₂ làm chất nhận electron cuối cùng.",
            True,
            "Đúng. NADH và FADH₂ truyền electron qua màng trong ti thể tới O₂ tạo H₂O, đồng thời tạo gradient H⁺ tổng hợp lượng ATP lớn nhất (~26–28 ATP/glucose).",
        ),
        (
            "Khi rễ cây bị ngập úng thiếu O₂, tế bào rễ chuyển sang lên men tạo ethanol hoặc lactate với hiệu suất năng lượng khoảng 2 ATP trên mỗi phân tử glucose.",
            True,
            "Đúng. Lên men chỉ thu được 2 ATP từ đường phân, không đủ duy trì hấp thụ khoáng chủ động và dễ gây ngộ độc cho rễ.",
        ),
        (
            "Giai đoạn oxi hóa pyruvate và chu trình Krebs trực tiếp giải phóng H₂O nhưng hoàn toàn không tạo ra khí CO₂.",
            False,
            "Sai. Khí CO₂ được giải phóng ở giai đoạn oxi hóa pyruvate (2 CO₂/glucose) và chu trình Krebs (4 CO₂/glucose); H₂O tạo ra ở cuối chuỗi truyền electron.",
        ),
        (
            "Trong bảo quản nông sản (hạt giống khô), tăng độ ẩm hạt lên cao và tăng nhiệt độ kho giúp kìm hãm cường độ hô hấp, kéo dài thời gian bảo quản.",
            False,
            "Sai. Độ ẩm và nhiệt độ cao kích thích hô hấp mạnh làm tiêu hao chất khô và nảy mầm sớm; bảo quản hạt giống cần phơi khô, hạ nhiệt độ và giảm O₂.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Bốn giai đoạn hô hấp hiếu khí và hô hấp kị khí ở thực vật",
        content=(
            "Hô hấp tế bào ở thực vật là quá trình phân giải các hợp chất hữu cơ thành các chất đơn giản, đồng thời giải phóng năng lượng dưới dạng ATP "
            "và nhiệt phục vụ cho mọi hoạt động sống của cơ thể."
        ),
        statements=pool,
    )


def g11_plant_p1_plant_tropisms_hormones(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    ga_conc = rng.choice([50, 75, 100])
    tbl = make_table(
        "Kết quả thí nghiệm về tính hướng sáng và hướng trọng lực ở cây non",
        ["Lô thí nghiệm", "Điều kiện xử lí", "Phản ứng sinh trưởng quan sát được"],
        [
            ["Lô 1 (Hộp đục lỗ đỉnh)", "Chiếu sáng 1 hướng từ lỗ phía đỉnh hộp", "Bao lá mầm uốn cong mạnh về phía lỗ sáng"],
            ["Lô 2 (Hộp đục lỗ gốc)", "Chiếu sáng 1 hướng ở ngang phần gốc, đỉnh bị che tối", "Cây mọc thẳng đứng, không uốn cong về phía ánh sáng"],
            ["Lô 3 (Clinostat quay chậm)", "Đặt cây mầm nằm ngang trên máy hồi chuyển clinostat quay đều", "Thân và rễ mọc thẳng theo trục nằm ngang, không cong lên/xuống"],
            ["Lô 4 (Cắt chóp rễ)", "Đặt cây mầm nằm ngang sau khi cắt bỏ 1 mm chóp rễ", "Rễ mọc thẳng ngang, mất phản ứng hướng trọng lực dương"],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            "Từ kết quả Lô 1 và Lô 2, có thể kết luận vùng tiếp nhận kích thích ánh sáng là đỉnh bao lá mầm chứ không phải phần thân hay phần gốc.",
            True,
            "Đúng. Khi ánh sáng chiếu vào đỉnh (Lô 1), cây uốn cong; khi che đỉnh và chỉ chiếu sáng vùng gốc (Lô 2), cây không có phản ứng hướng sáng.",
        ),
        (
            "Cơ chế uốn cong ở Lô 1 là do hormone auxin (IAA) vận chuyển từ phía được chiếu sáng sang phía tối, kích thích tế bào phía tối dãn dài nhanh hơn.",
            True,
            "Đúng. Auxin tập trung nhiều ở phía khuất sáng của thân làm tế bào phía tối kéo dài nhanh hơn phía sáng, đẩy ngọn cây uốn cong về nguồn sáng.",
        ),
        (
            "Ở Lô 3, máy hồi chuyển clinostat quay đều giúp triệt tiêu tác động cố định của trọng lực lên một phía, khiến auxin phân bố đồng đều quanh trục thân và rễ.",
            True,
            "Đúng. Khi quay đều quanh trục ngang, các hạt tinh bột (statolith) không lắng đọng về một phía cố định nên thân và rễ tiếp tục mọc thẳng ngang.",
        ),
        (
            "Ở Lô 4, rễ mất tính hướng trọng lực dương sau khi cắt chóp rễ chứng tỏ chóp rễ là bộ phận cảm nhận trọng lực của rễ.",
            True,
            "Đúng. Chóp rễ chứa các tế bào có hạt statolith cảm nhận hướng trọng lực và điều phối phân bố auxin ức chế sinh trưởng mặt dưới rễ.",
        ),
        (
            "Khi đặt cây nằm ngang cố định (không dùng clinostat), rễ cong xuống dưới vì mặt dưới rễ có nồng độ auxin thấp hơn mặt trên nên tế bào mặt dưới dãn dài mạnh.",
            False,
            "Sai. Ở rễ đặt nằm ngang, auxin tích tụ nhiều hơn ở mặt dưới, nhưng tế bào rễ nhạy cảm cao với auxin nên nồng độ cao lại ức chế dãn dài mặt dưới, làm rễ cong xuống.",
        ),
        (
            f"Phun gibberellin (GA) nồng độ {ga_conc} ppm lên cây hoa hồng lùn hoặc nho trước khi thụ phấn có thể kích thích kéo dài lóng thân và tạo quả không hạt.",
            True,
            "Đúng. Gibberellin kích thích mạnh sự phân chia và dãn dài tế bào ở lóng thân, phá vỡ trạng thái ngủ của hạt và thúc đẩy phát triển bầu nhụy thành quả không hạt.",
        ),
        (
            "Hormone auxin là chất ức chế sinh trưởng chuyên biệt gây rụng lá hàng loạt khi nồng độ thấp ở đỉnh sinh trưởng.",
            False,
            "Sai. Auxin là hormone kích thích sinh trưởng (ưu thế ngọn, kéo dài tế bào, ra rễ phụ); hormone thúc đẩy rụng lá và chín quả là abscisic acid và ethylene.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Thí nghiệm hướng sáng, hướng trọng lực và vai trò hormone thực vật",
        content=(
            "Một nhóm học sinh thực hiện loạt thí nghiệm khảo sát tính hướng sáng (dùng hộp tối đục lỗ ở các vị trí khác nhau) "
            "và tính hướng trọng lực (dùng máy hồi chuyển clinostat và xử lí cắt chóp rễ) trên cây đậu non như bảng dưới đây."
        ),
        statements=pool,
        tables=[tbl],
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def g11_plant_p3_nitrogen_processes(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    pairs = [
        (
            "Cố định nitrogen sinh học",
            f"Chuyển hóa {ce('N2')} khí quyển thành {ce('NH3')} ({ce('NH4+')}) nhờ enzyme nitrogenase.",
            f"Vi khuẩn *Rhizobium* hoặc *Azotobacter* khử {ce('N2')} thành {ce('NH3')} cung cấp đạm tự nhiên cho đất.",
        ),
        (
            "Quá trình nitrate hóa",
            f"Oxi hóa hiếu khí {ce('NH4+')} qua {ce('NO2-')} thành {ce('NO3-')} trong đất thoáng khí.",
            f"Vi khuẩn *Nitrosomonas* và *Nitrobacter* chuyển {ce('NH4+')} thành {ce('NO3-')} dễ hấp thụ cho cây.",
        ),
        (
            "Quá trình phản nitrate hóa",
            f"Khử kị khí {ce('NO3-')} thành khí {ce('N2')} gây thất thoát đạm khi đất ngập úng.",
            f"Xảy ra khi đất thiếu {ce('O2')}, vi khuẩn kị khí biến nitrate thành {ce('N2')} bay lên khí quyển.",
        ),
        (
            "Quá trình khử nitrate trong cây",
            f"Chuyển hóa {ce('NO3- -> NO2- -> NH4+')} nhờ nitrate reductase và nitrite reductase.",
            f"Diễn ra tại tế bào chất và lục lạp của cây trước khi đồng hóa {ce('NH4+')} thành amino acid.",
        ),
    ]
    distractors = [
        (
            "Thủy phân trực tiếp cellulose thành glucose bằng enzyme cellulase ở rễ cây.",
            "quá trình phân giải chất xơ, không phải chuyển hóa nitrogen",
        ),
        (
            f"Vận chuyển chủ động khí {ce('N2')} tự do qua khí khổng lá vào lục lạp để tổng hợp tinh bột.",
            "lá cây không cố định trực tiếp khí N₂ trong quang hợp",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi quá trình chuyển hóa nitrogen ở cột trái với bản chất phản ứng tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g11_plant_p3_photosyn_groups(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    pairs = [
        (
            f"Pha sáng quang hợp tại màng thylakoid",
            f"Quang phân li nước giải phóng {ce('O2')}, tổng hợp ATP và NADPH.",
            "Pha sáng chuyển hóa năng lượng ánh sáng thành năng lượng hóa học trong ATP và NADPH để cung cấp cho pha tối.",
        ),
        (
            f"Thực vật {ce('C3')} (lúa, đậu tương)",
            f"Cố định {ce('CO2')} một lần bởi RuBisCO tạo hợp chất đầu tiên 3-PGA (3 carbon).",
            f"Thực vật {ce('C3')} thực hiện chu trình Calvin tại tế bào mô giậu và có hô hấp sáng.",
        ),
        (
            f"Thực vật {ce('C4')} (ngô, mía, cao lương)",
            f"Cố định {ce('CO2')} hai lần theo không gian (tế bào mô giậu và tế bào bao bó mạch).",
            f"Thực vật {ce('C4')} tạo OAA (4 carbon) ở mô giậu rồi giải phóng {ce('CO2')} cho chu trình Calvin tại tế bào bao bó mạch.",
        ),
        (
            "Thực vật CAM (dứa, xương rồng)",
            f"Mở khí khổng cố định {ce('CO2')} thành malic acid vào ban đêm và chạy chu trình Calvin ban ngày.",
            "Thực vật CAM phân tách hai lần cố định CO₂ theo thời gian để thích nghi môi trường khô hạn.",
        ),
    ]
    distractors = [
        (
            "Sử dụng năng lượng từ phân giải ATP để thải ra khí CO₂ tại màng trong ti thể.",
            "đây là chuỗi truyền electron của hô hấp tế bào, không phải quang hợp",
        ),
        (
            "Hấp thụ hoàn toàn tia sáng lục (vùng 550 nm) làm sắc tố chính để quang phân li nước.",
            "diệp lục hấp thụ mạnh ánh sáng đỏ và xanh tím, phản xạ ánh sáng xanh lục",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi pha hoặc nhóm thực vật quang hợp ở cột trái với đặc điểm sinh lí tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g11_plant_p3_respiration_stages(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    tbl = make_table(
        "Tóm tắt các vị trí diễn ra quá trình phân giải glucose ở tế bào thực vật",
        ["Kí hiệu giai đoạn", "Vị trí trong tế bào", "Điều kiện oxygen"],
        [
            ["Đường phân", "Tế bào chất", "Không phụ thuộc O₂"],
            ["Oxi hóa pyruvate", "Chất nền ti thể", "Có O₂ (hiếu khí)"],
            ["Chu trình Krebs", "Chất nền ti thể", "Có O₂ (hiếu khí)"],
            ["Chuỗi truyền electron", "Màng trong ti thể", "Cần O₂ làm chất nhận cuối"],
        ],
    )
    pairs = [
        (
            "Giai đoạn đường phân",
            "Phân giải 1 phân tử glucose tạo 2 pyruvate, 2 ATP và 2 NADH tại tế bào chất.",
            "Đường phân diễn ra ở tế bào chất, không cần O₂ và thu lãi ròng 2 ATP.",
        ),
        (
            "Chu trình Krebs",
            f"Oxi hóa hoàn toàn gốc acetyl tạo {ce('CO2')}, ATP, nhiều NADH và {ce('FADH2')} tại chất nền ti thể.",
            f"Mỗi phân tử glucose (2 acetyl-CoA) qua chu trình Krebs giải phóng 4 {ce('CO2')}, 2 ATP, 6 NADH và 2 {ce('FADH2')}.",
        ),
        (
            "Chuỗi truyền electron hô hấp",
            f"Dùng gradient {ce('H+')} qua màng trong ti thể tổng hợp lượng ATP lớn nhất và tạo {ce('H2O')}.",
            f"Electron từ NADH, {ce('FADH2')} truyền đến chất nhận cuối là {ce('O2')} tạo {ce('H2O')} và tổng hợp khoảng 26–28 ATP/glucose.",
        ),
        (
            "Quá trình lên men ở rễ ngập úng",
            "Chuyển hóa pyruvate thành ethanol hoặc lactic acid chỉ thu được 2 ATP/glucose.",
            "Khi thiếu O₂, pyruvate không vào ti thể mà bị khử để tái sinh NAD⁺ duy trì đường phân.",
        ),
    ]
    distractors = [
        (
            "Tổng hợp glucose từ CO₂ và H₂O nhờ năng lượng ánh sáng tại chất nền lục lạp.",
            "đây là pha tối quang hợp (chu trình Calvin), không phải hô hấp",
        ),
        (
            "Vận chuyển đường sucrose ngược chiều nồng độ qua ống rây nhờ áp suất rễ.",
            "đây là vận chuyển mạch rây, không phải giai đoạn phân giải hô hấp",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Dựa vào bảng thông tin, ghép mỗi giai đoạn hô hấp ở cột trái với sản phẩm và cơ chế tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
        tables=[tbl],
    )


def g11_plant_p3_hormones_tropisms(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    pairs = [
        (
            "Auxin (IAA)",
            "Kích thích kéo dài tế bào, duy trì ưu thế ngọn, kích thích ra rễ cành giâm và tạo hướng sáng.",
            "Auxin tổng hợp ở đỉnh sinh trưởng thân/lá non, điều phối hướng động và phát triển rễ.",
        ),
        (
            "Gibberellin (GA)",
            "Kích thích kéo dài lóng thân mạnh ở cây lùn, phá ngủ hạt/củ và tạo quả nho không hạt.",
            "GA thúc đẩy phân chia, dãn dài tế bào lóng thân và hoạt hóa enzyme amylase khi hạt nảy mầm.",
        ),
        (
            "Cytokinin",
            "Thúc đẩy phân chia tế bào, kích thích phát triển chồi bên và làm chậm sự già hóa của lá.",
            "Trong nuôi cấy mô thực vật, tỉ lệ Cytokinin/Auxin cao kích thích hình thành chồi từ mô sẹo.",
        ),
        (
            "Ethylene",
            "Thúc đẩy quá trình chín của quả, gây rụng lá và tăng cường rụng hoa/quả già.",
            "Ethylene là hormone thể khí duy nhất, tăng mạnh ở giai đoạn quả chín hô hấp đột biến.",
        ),
    ]
    distractors = [
        (
            "Ức chế hoạt động của khí khổng bằng cách mở rộng khe khí khổng khi đất bị hạn nặng.",
            "abscisic acid (ABA) gây đóng khí khổng khi hạn, không phải mở rộng",
        ),
        (
            "Xúc tác cố định CO₂ sơ cấp trong tế bào bao bó mạch của thực vật CAM.",
            "hormone thực vật không đóng vai trò enzyme cố định CO₂",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi hormone thực vật ở cột trái với vai trò sinh lí và ứng dụng nông nghiệp ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


# ===========================================================================
# PART 4: PURE-NUMERIC SHORT-ANSWER TEMPLATES
# ===========================================================================
def g11_plant_p4_atp_respiration(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n_total = rng.choice([10, 12, 15, 18, 20])
    n_aerobic = rng.choice([2, 3, 4, 5])
    while n_aerobic >= n_total - 2:
        n_aerobic = 2
    n_ferment = n_total - n_aerobic
    atp_per_aerobic = 32
    atp_per_ferment = 2
    total_atp = n_aerobic * atp_per_aerobic + n_ferment * atp_per_ferment

    prompt = (
        f"Trong một thí nghiệm nghiên cứu hô hấp ở mô thực vật, tổng cộng ${n_total}$ phân tử glucose được tế bào phân giải, "
        f"trong đó có ${n_aerobic}$ phân tử đi theo con đường hô hấp hiếu khí (thu được ${atp_per_aerobic}$ ATP/glucose) và số phân tử còn lại "
        f"đi theo con đường lên men (thu được ${atp_per_ferment}$ ATP/glucose). Tổng số phân tử ATP mà tế bào thu được là bao nhiêu?"
    )
    exp = (
        f"Số phân tử glucose lên men là ${n_total} - {n_aerobic} = {n_ferment}$. "
        f"Tổng số ATP thu được $= {n_aerobic} \\times {atp_per_aerobic} + {n_ferment} \\times {atp_per_ferment} = {n_aerobic * atp_per_aerobic} + {n_ferment * atp_per_ferment} = {total_atp}$ ATP."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=total_atp,
        unit="ATP",
        explanation_vi=exp,
        decimals=0,
    )


def g11_plant_p4_transpiration_efficiency(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    water_c4 = rng.choice([250, 280, 300, 320])
    water_c3 = rng.choice([550, 600, 650, 700])
    dry_kg = rng.choice([4, 5, 6, 8])
    diff_liters = (water_c3 - water_c4) * dry_kg

    tbl = make_table(
        "Hệ số thoát hơi nước (lượng nước cần thiết để tích lũy 1 g chất khô)",
        ["Nhóm cây trồng", "Hệ số thoát hơi nước (g nước / g chất khô)"],
        [
            ["Cây ngô (thực vật C₄)", water_c4],
            ["Cây đậu tương (thực vật C₃)", water_c3],
        ],
    )
    prompt = (
        f"Dựa vào bảng hệ số thoát hơi nước (coi khối lượng riêng của nước là $1\\text{{ kg/L}}$), để tổng hợp được ${dry_kg}\\text{{ kg}}$ chất khô, "
        f"cây đậu tương ({ce('C3')}) cần lượng nước thoát qua lá nhiều hơn cây ngô ({ce('C4')}) bao nhiêu lít?"
    )
    exp = (
        f"Để tạo ${dry_kg}\\text{{ kg}}$ chất khô: cây đậu tương cần ${dry_kg} \\times {water_c3} = {dry_kg * water_c3}\\text{{ lít}}$; "
        f"cây ngô cần ${dry_kg} \\times {water_c4} = {dry_kg * water_c4}\\text{{ lít}}$. "
        f"Lượng nước chênh lệch $= {dry_kg * water_c3} - {dry_kg * water_c4} = {diff_liters}\\text{{ lít}}$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=diff_liters,
        unit="lít",
        explanation_vi=exp,
        decimals=0,
        tables=[tbl],
    )


def g11_plant_p4_k_ion_paraffin(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    xylem_mid = rng.choice([42, 48, 54, 60])
    phloem_mid = rng.choice([10, 12, 15, 18])
    total_mid = xylem_mid + phloem_mid
    pct_xylem = Fraction(xylem_mid * 100, total_mid)
    ans_val = round(float(pct_xylem), 1)

    tbl = make_table(
        "Hàm lượng ion K⁺ phóng xạ tại đoạn thân có chèn giấy tẩm parafin",
        ["Mô dẫn ở vùng chèn giấy parafin", "Hàm lượng ion K⁺ (đơn vị tương đối)"],
        [
            ["Phần gỗ (mạch gỗ)", xylem_mid],
            ["Phần vỏ (mạch rây)", phloem_mid],
        ],
    )
    prompt = (
        f"Trong thí nghiệm tách vỏ và gỗ rồi chèn giấy tẩm parafin giữa hai lớp mô trên cây liễu, "
        f"kết quả đo hàm lượng ion {ce('K+')} phóng xạ tại vùng chèn được cho trong bảng dưới đây. "
        f"Hàm lượng ion {ce('K+')} ở phần gỗ chiếm tỉ lệ bao nhiêu phần trăm trong tổng lượng {ce('K+')} đo được tại vùng chèn? (Làm tròn kết quả đến một chữ số thập phân)."
    )
    exp = (
        f"Tổng hàm lượng {ce('K+')} tại vùng chèn $= {xylem_mid} + {phloem_mid} = {total_mid}$ đơn vị. "
        f"Tỉ lệ ở phần gỗ $= \\frac{{{xylem_mid}}}{{{total_mid}}} \\times 100\\% \\approx {fmt_tex(ans_val, 1)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_val,
        unit="%",
        explanation_vi=exp,
        decimals=1,
        tables=[tbl],
    )


def g11_plant_p4_photosyn_net_co2(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    c4_max = rng.choice([38, 40, 42, 44])
    c3_max = rng.choice([24, 26, 28, 30])
    area_dm2 = rng.choice([20, 25, 30, 40])
    hours = rng.choice([3, 4, 5])
    diff_mg = (c4_max - c3_max) * area_dm2 * hours
    diff_g = round(diff_mg / 1000.0, 2)

    prompt = (
        f"Ở điều kiện nồng độ {ce('CO2')} bão hòa ($900\\text{{ ppm}}$) và ánh sáng mạnh, cường độ quang hợp thuần cực đại của lá cây ngô ({ce('C4')}) "
        f"đạt ${c4_max}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$ và của lá cây lúa ({ce('C3')}) đạt ${c3_max}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$. "
        f"Trên cùng diện tích lá ${area_dm2}\\text{{ dm}}^2$ trong thời gian ${hours}$ giờ, cây ngô hấp thụ được nhiều hơn cây lúa bao nhiêu gam {ce('CO2')}? "
        f"(Làm tròn kết quả đến hàng phần trăm)."
    )
    exp = (
        f"Lượng {ce('CO2')} chênh lệch $= ({c4_max} - {c3_max}) \\times {area_dm2} \\times {hours} = {diff_mg}\\text{{ mg}} = {fmt_tex(diff_g, 2)}\\text{{ g}}$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=diff_g,
        unit="g",
        explanation_vi=exp,
        decimals=2,
    )


def g11_plant_p4_tropism_sequence(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mode = rng.choice(["phototropism", "nitrogen"])
    if mode == "phototropism":
        steps = [
            ("Đỉnh bao lá mầm tiếp nhận ánh sáng chiếu từ một phía.", 1),
            ("Auxin (IAA) di chuyển ngang từ phía được chiếu sáng sang phía khuất sáng.", 2),
            ("Nồng độ auxin cao ở phía tối kích thích tế bào phía tối dãn dài nhanh hơn phía sáng.", 3),
            ("Bao lá mầm và thân non uốn cong về phía nguồn sáng.", 4),
        ]
        prompt_head = "Sắp xếp các sự kiện sau theo đúng trình tự cơ chế phản ứng hướng sáng dương ở thân cây non:"
    else:
        steps = [
            ("Vi khuẩn *Nitrosomonas* và *Nitrobacter* oxi hóa NH₄⁺ trong đất thoáng khí tạo ion NO₃⁻.", 1),
            ("Tế bào lông hút rễ hấp thụ chủ động ion NO₃⁻ từ dung dịch đất.", 2),
            ("Enzyme nitrate reductase và nitrite reductase khử NO₃⁻ thành NH₄⁺ trong tế bào cây.", 3),
            ("Ion NH₄⁺ được đồng hóa kết hợp với keto acid tạo thành các amino acid.", 4),
        ]
        prompt_head = "Sắp xếp các bước sau theo đúng trình tự quá trình chuyển hóa và đồng hóa nitrogen từ NH₄⁺ đất qua dạng nitrate vào amino acid của cây:"

    shuffled = list(steps)
    rng.shuffle(shuffled)
    # Displayed items are numbered 1..4 in shuffled order; find the display numbers matching chronological order 1..4
    display_lines = []
    order_to_display: Dict[int, int] = {}
    for disp_idx, (txt, true_rank) in enumerate(shuffled, start=1):
        display_lines.append(f"({disp_idx}) {txt}")
        order_to_display[true_rank] = disp_idx

    seq_digits = "".join(str(order_to_display[r]) for r in (1, 2, 3, 4))
    prompt = (
        f"{prompt_head}\n"
        + "\n".join(display_lines)
        + "\nViết liền các chữ số tương ứng theo đúng trình tự (ví dụ: 1234)."
    )
    exp = f"Trình tự đúng từ bước đầu đến bước cuối là `{seq_digits}`."
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=seq_digits,
        unit="",
        explanation_vi=exp,
        is_sequence=True,
    )


PART1_TEMPLATES = [
    ("g11_plant_p1_water_minerals_xylem_phloem", g11_plant_p1_water_minerals_xylem_phloem),
    ("g11_plant_p1_stomata_transpiration", g11_plant_p1_stomata_transpiration),
    ("g11_plant_p1_nitrogen_metabolism", g11_plant_p1_nitrogen_metabolism),
    ("g11_plant_p1_photosynthesis_co2_graph", g11_plant_p1_photosynthesis_co2_graph),
    ("g11_plant_p1_maize_vs_rice_biomass", g11_plant_p1_maize_vs_rice_biomass),
    ("g11_plant_p1_aerobic_respiration", g11_plant_p1_aerobic_respiration),
    ("g11_plant_p1_plant_tropisms_hormones", g11_plant_p1_plant_tropisms_hormones),
]

PART3_TEMPLATES = [
    ("g11_plant_p3_nitrogen_processes", g11_plant_p3_nitrogen_processes),
    ("g11_plant_p3_photosyn_groups", g11_plant_p3_photosyn_groups),
    ("g11_plant_p3_respiration_stages", g11_plant_p3_respiration_stages),
    ("g11_plant_p3_hormones_tropisms", g11_plant_p3_hormones_tropisms),
]

PART4_TEMPLATES = [
    ("g11_plant_p4_atp_respiration", g11_plant_p4_atp_respiration),
    ("g11_plant_p4_transpiration_efficiency", g11_plant_p4_transpiration_efficiency),
    ("g11_plant_p4_k_ion_paraffin", g11_plant_p4_k_ion_paraffin),
    ("g11_plant_p4_photosyn_net_co2", g11_plant_p4_photosyn_net_co2),
    ("g11_plant_p4_tropism_sequence", g11_plant_p4_tropism_sequence),
]
