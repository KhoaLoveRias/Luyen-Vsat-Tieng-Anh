"""Grade 11 Biology - Animal Physiology (Sinh học cơ thể động vật, GDPT 2018)."""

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
def g11_anim_p1_digestion_gallbladder_pylorus(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    gb_lipid = rng.choice([76, 80, 84])
    gb_prot = rng.choice([38, 42, 46])
    gb_carb = rng.choice([12, 15, 18])
    emptying_carb = rng.choice([75, 90, 105])
    emptying_lipid = rng.choice([210, 240, 260])

    tbl = make_table(
        "Ảnh hưởng của các bữa ăn thử nghiệm đến co bóp túi mật và thời gian rỗng dạ dày",
        ["Thành phần bữa ăn chính", "Mức độ co bóp túi mật (%)", "Thời gian thức ăn rời khỏi dạ dày qua môn vị (phút)"],
        [
            ["Giàu tinh bột (carbohydrate)", gb_carb, emptying_carb],
            ["Giàu protein", gb_prot, emptying_carb + 55],
            ["Giàu lipid (chất béo)", gb_lipid, emptying_lipid],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Bữa ăn giàu lipid kích thích túi mật co bóp mạnh nhất ({gb_lipid}%) để đẩy dịch mật xuống tá tràng giúp nhũ tương hóa chất béo.",
            True,
            f"Đúng. Lipid kích thích tế bào nội tiết tá tràng tiết hormone cholecystokinin (CCK) làm túi mật co bóp mạnh ({gb_lipid}%), giải phóng muối mật nhũ tương hóa lipid.",
        ),
        (
            f"Thức ăn giàu lipid lưu lại trong dạ dày lâu nhất ({emptying_lipid} phút) do các sản phẩm tiêu hóa lipid ở tá tràng kích thích đóng bớt cơ vòng môn vị.",
            True,
            f"Đúng. Khi nhiều chất béo xuống tá tràng, phản xạ ruột và hormone làm chậm mở cơ vòng môn vị để ruột non kịp nhũ tương hóa và hấp thụ lipid.",
        ),
        (
            "Dịch mật do gan tiết ra và dự trữ ở túi mật chứa nồng độ rất cao enzyme lipase để trực tiếp thủy phân lipid thành glycerol và acid béo.",
            False,
            "Sai. Dịch mật không chứa enzyme tiêu hóa lipid mà chỉ chứa muối mật giúp nhũ tương hóa lipid thành các giọt nhỏ; enzyme thủy phân là lipase của dịch tụy và dịch ruột.",
        ),
        (
            "Ở động vật có ống tiêu hóa (người, thú), quá trình tiêu hóa diễn ra chủ yếu theo hình thức tiêu hóa ngoại bào trong lòng ống tiêu hóa nhờ hệ thống enzyme.",
            True,
            "Đúng. Từ giun tròn, giun đốt đến động vật có xương sống đều tiêu hóa ngoại bào trong ống tiêu hóa kết hợp biến đổi cơ học và hóa học.",
        ),
        (
            "Trùng biến hình và thủy tức tiêu hóa thức ăn hoàn toàn bằng ống tiêu hóa phân hóa thành dạ dày và ruột non.",
            False,
            "Sai. Động vật đơn bào (trùng biến hình) tiêu hóa nội bào; thủy tức (ruột khoang) có túi tiêu hóa kết hợp tiêu hóa ngoại bào và nội bào.",
        ),
        (
            "Bề mặt hấp thụ của ruột non người được tăng lên hàng trăm lần nhờ hệ thống nếp gấp niêm mạc, lông ruột và vi nhung mao trên tế bào biểu mô.",
            True,
            "Đúng. Cấu trúc gấp nếp ba cấp độ tối đa hóa diện tích tiếp xúc và tốc độ hấp thụ chất dinh dưỡng vào máu và mạch bạch huyết.",
        ),
        (
            "Tại dạ dày người, pH acid mạnh (khoảng 1,5–2,5) làm hoạt hóa pepsinogen thành pepsin và tăng cường hoạt động tối đa cho enzyme amylase nước bọt.",
            False,
            "Sai. pH thấp trong dạ dày giúp hoạt hóa pepsin và tiêu diệt vi khuẩn, nhưng lại làm bất hoạt enzyme amylase nước bọt vốn cần môi trường gần trung tính.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Tiêu hóa, hoạt động của túi mật và cơ vòng môn vị",
        content=(
            "Trong một nghiên cứu sinh lí tiêu hóa ở người trưởng thành khỏe mạnh, người ta cho các tình nguyện viên sử dụng ba loại bữa ăn "
            "có cùng khối lượng nhưng khác nhau về thành phần dinh dưỡng chính, đồng thời đo mức độ co bóp túi mật và thời gian làm rỗng dạ dày qua cơ vòng môn vị."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_anim_p1_heart_chambers_circulation(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    lv_mm = rng.choice([12, 13, 14])
    rv_mm = rng.choice([4, 5])
    atria_mm = 2
    hr = rng.choice([70, 72, 75])
    sv = rng.choice([70, 75, 80])

    tbl = make_table(
        "Độ dày thành cơ 4 buồng tim ở người trưởng thành khỏe mạnh",
        ["Buồng tim", "Độ dày trung bình thành cơ (mm)", "Chức năng bơm máu trực tiếp"],
        [
            ["Tâm nhĩ phải", atria_mm, "Đẩy máu xuống tâm thất phải"],
            ["Tâm nhĩ trái", atria_mm, "Đẩy máu xuống tâm thất trái"],
            ["Tâm thất phải", rv_mm, "Bơm máu lên vòng tuần hoàn phổi"],
            ["Tâm thất trái", lv_mm, "Bơm máu vào động mạch chủ đi khắp cơ thể"],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Thành cơ tâm thất trái dày nhất ({lv_mm} mm, gấp khoảng {fmt_vn(lv_mm / rv_mm, 1)} lần tâm thất phải) vì phải tạo lực đẩy lớn đưa máu đi khắp vòng tuần hoàn hệ thống.",
            True,
            f"Đúng. Sức cản của vòng tuần hoàn hệ thống lớn hơn nhiều so với vòng tuần hoàn phổi nên tâm thất trái phát triển lớp cơ tim dày nhất ({lv_mm} mm).",
        ),
        (
            "Hai tâm nhĩ có thành cơ mỏng nhất (khoảng 2 mm) vì chỉ cần đẩy máu qua van nhĩ–thất đi quãng đường rất ngắn xuống tâm thất ngay bên dưới.",
            True,
            "Đúng. Tâm nhĩ co nhẹ hỗ trợ dồn lượng máu còn lại xuống tâm thất đang dãn nên không đòi hỏi thành cơ dày như tâm thất.",
        ),
        (
            "Khi tâm thất co (pha thất co), van nhĩ–thất (van ba lá và van hai lá) mở rộng hoàn toàn còn van động mạch chủ đóng chặt để giữ máu.",
            False,
            "Sai. Khi tâm thất co, áp suất tâm thất tăng cao làm đóng van nhĩ–thất (tránh máu trào ngược lên nhĩ) và mở van động mạch đẩy máu ra động mạch.",
        ),
        (
            f"Với nhịp tim {hr} lần/phút và thể tích tâm thu {sv} mL, lưu lượng máu tim bơm trong 1 phút đạt {fmt_vn(hr * sv / 1000.0, 2)} lít/phút.",
            True,
            f"Đúng. Cung lượng tim $= {hr} \\times {sv}\\text{{ mL}} = {hr * sv}\\text{{ mL/phút}} = {fmt_tex(hr * sv / 1000.0, 2)}\\text{{ lít/phút}}$.",
        ),
        (
            "Trong hệ mạch máu người, vận tốc máu chậm nhất ở mao mạch để tối ưu hóa thời gian trao đổi khí, dinh dưỡng và chất thải giữa máu với mô.",
            True,
            "Đúng. Tổng tiết diện hệ mao mạch là lớn nhất nên tốc độ dòng máu tại mao mạch chậm nhất, thuận lợi cho trao đổi chất.",
        ),
        (
            "Huyết áp trong hệ mạch tăng dần liên tục từ động mạch chủ qua mao mạch rồi đạt giá trị cực đại ở tĩnh mạch chủ trước khi đổ về tâm nhĩ.",
            False,
            "Sai. Huyết áp giảm dần suốt chiều dài hệ mạch do ma sát từ động mạch (cao nhất) qua mao mạch đến tĩnh mạch (thấp nhất).",
        ),
        (
            "Cá xương có hệ tuần hoàn đơn với tim 2 ngăn (1 tâm nhĩ, 1 tâm thất), máu đi nuôi cơ thể là máu đỏ tươi giàu O₂ sau khi qua mao mạch mang.",
            True,
            "Đúng. Ở cá xương, tim bơm máu nghèo O₂ lên mang để trao đổi khí thành máu giàu O₂ rồi theo động mạch lưng đi thẳng tới các cơ quan.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cấu trúc 4 buồng tim và sinh lí hệ tuần hoàn",
        content=(
            "Khảo sát giải phẫu cơ tim và hoạt động bơm máu ở người trưởng thành khỏe mạnh cho thấy sự khác biệt rõ rệt về độ dày thành cơ "
            "giữa các buồng tim như bảng số liệu dưới đây."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_anim_p1_gas_exchange_hypoxia(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    hct_ctrl = rng.choice([42, 44, 45])
    hct_hypo = hct_ctrl + rng.choice([12, 14, 16])
    rv_ctrl = rng.choice([32, 34, 36])
    rv_hypo = rv_ctrl + rng.choice([14, 16, 18])

    tbl = make_table(
        "Chỉ số sinh lí của chuột nhắt sau 6 tuần sống ở buồng thiếu oxygen (10% O₂)",
        ["Chỉ tiêu theo dõi", "Nhóm đối chứng (21% O₂)", "Nhóm thiếu O₂ 6 tuần (10% O₂)"],
        [
            ["Tỉ lệ hồng cầu / thể tích máu — Hematocrit (%)", hct_ctrl, hct_hypo],
            ["Khối lượng cơ tâm thất phải (mg)", rv_ctrl, rv_hypo],
            ["Thời gian duy trì co cơ hoành đến mỏi (phút)", 18, 29],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Sau 6 tuần sống trong môi trường thiếu {ce('O2')}, chuột tăng tỉ lệ hồng cầu từ {hct_ctrl}% lên {hct_hypo}% nhằm nâng cao khả năng gắn và vận chuyển {ce('O2')} của máu.",
            True,
            f"Đúng. Thiếu {ce('O2')} kích thích thận tăng tiết erythropoietin (EPO), thúc đẩy tủy xương sinh nhiều hồng cầu giúp bù đắp áp suất riêng phần {ce('O2')} thấp.",
        ),
        (
            f"Khối lượng cơ tâm thất phải tăng từ {rv_ctrl} mg lên {rv_hypo} mg phản ánh tình trạng co mạch phổi khi thiếu {ce('O2')} làm tăng áp lực động mạch phổi, buộc tâm thất phải hoạt động mạnh hơn.",
            True,
            "Đúng. Trong tình trạng thiếu oxygen mạn tính, mạch máu phổi co lại gây tăng huyết áp phổi, khiến cơ tâm thất phải phì đại thích nghi.",
        ),
        (
            "Độ bền cơ hoành tăng từ 18 phút lên 29 phút giúp chuột duy trì tăng thông khí phổi liên tục trong thời gian dài mà ít bị mỏi cơ hô hấp.",
            True,
            "Đúng. Cơ hoành thích nghi bằng cách tăng mật độ mao mạch, myoglobin và ti thể giúp cải thiện sức bền thông khí.",
        ),
        (
            "Ở châu chấu và côn trùng, hệ thống ống khí phân nhánh trực tiếp đến từng tế bào cơ thể để trao đổi khí nên máu không đóng vai trò vận chuyển O₂.",
            True,
            "Đúng. Côn trùng trao đổi khí qua hệ thống ống khí tiếp xúc trực tiếp với tế bào, không phụ thuộc sắc tố hô hấp trong máu.",
        ),
        (
            "Cá xương trao đổi khí hiệu quả cao nhờ dòng máu trong mao mạch mang chảy cùng chiều (song song) với dòng nước đi qua khe mang.",
            False,
            "Sai. Cá xương sử dụng cơ chế trao đổi khí ngược chiều (dòng máu chảy ngược chiều dòng nước), giúp duy trì chênh lệch phân áp O₂ suốt chiều dài phiến mang và thu hồi tới ~80% O₂ hòa tan.",
        ),
        (
            "Giun đất trao đổi khí qua hệ thống phổi có nhiều phế nang nên cần giữ bề mặt cơ thể luôn khô ráo.",
            False,
            "Sai. Giun đất hô hấp qua bề mặt da ẩm ướt giàu mao mạch; nếu da bị khô, khí không thể hòa tan và khuếch tán khiến giun bị ngạt.",
        ),
        (
            "Phổi của chim có thêm hệ thống túi khí giúp không khí giàu O₂ đi qua các ống khí theo một chiều liên tục ở cả thì hít vào và thì thở ra.",
            True,
            "Đúng. Dòng khí một chiều qua phổi chim không bị trộn lẫn khí cặn, cho hiệu suất trao đổi khí cao nhất trong động vật có xương sống trên cạn.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Thích nghi thiếu oxygen và các hình thức trao đổi khí ở động vật",
        content=(
            f"Để tìm hiểu khả năng thích nghi với môi trường thiếu {ce('O2')} (tương tự vùng núi cao), một nhóm nhà khoa học nuôi chuột thí nghiệm "
            f"trong buồng khí chỉ chứa $10\\%$ {ce('O2')} suốt 6 tuần và so sánh với nhóm đối chứng ($21\\%$ {ce('O2')})."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_anim_p1_endotherm_ectotherm_resp(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    m_10 = rng.choice([4.6, 4.8, 5.0])
    m_25 = rng.choice([1.8, 2.0, 2.2])
    l_10 = rng.choice([0.12, 0.15, 0.18])
    l_25 = rng.choice([0.42, 0.48, 0.54])

    tbl = make_table(
        "Tốc độ tiêu thụ O₂ (mL O₂/g khối lượng cơ thể·giờ) theo nhiệt độ môi trường",
        ["Nhiệt độ môi trường (°C)", "Chuột đồng (động vật hằng nhiệt)", "Thằn lằn (động vật biến nhiệt)"],
        [
            ["10°C", fmt_vn(m_10, 1), fmt_vn(l_10, 2)],
            ["25°C (vùng trung hòa nhiệt của chuột)", fmt_vn(m_25, 1), fmt_vn(l_25, 2)],
            ["35°C", fmt_vn(m_25 + 0.5, 1), fmt_vn(l_25 + 0.36, 2)],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Khi nhiệt độ môi trường hạ từ $25^\\circ\\text{{C}}$ xuống $10^\\circ\\text{{C}}$, tốc độ tiêu thụ {ce('O2')} của chuột đồng tăng mạnh (từ {fmt_vn(m_25, 1)} lên {fmt_vn(m_10, 1)}) để sinh nhiệt giữ thân nhiệt ổn định.",
            True,
            "Đúng. Động vật hằng nhiệt phải tăng cường chuyển hóa hiếu khí khi trời lạnh nhằm bù đắp lượng nhiệt mất ra môi trường.",
        ),
        (
            f"Ngược lại với chuột, khi nhiệt độ giảm xuống $10^\\circ\\text{{C}}$, tốc độ hô hấp của thằn lằn giảm mạnh (từ {fmt_vn(l_25, 2)} xuống {fmt_vn(l_10, 2)}) vì thân nhiệt và hoạt tính enzyme giảm theo môi trường.",
            True,
            "Đúng. Thân nhiệt của động vật biến nhiệt phụ thuộc nhiệt độ môi trường; khi lạnh, tốc độ phản ứng sinh hóa và nhu cầu O₂ giảm rõ rệt.",
        ),
        (
            "Ở cùng nhiệt độ trung hòa $25^\\circ\\text{{C}}$, tốc độ tiêu thụ O₂ trên một gam khối lượng của chuột đồng cao hơn nhiều lần so với thằn lằn.",
            True,
            f"Đúng. Động vật hằng nhiệt duy trì mức chuyển hóa cơ bản cao hơn hẳn động vật biến nhiệt có cùng kích thước ({fmt_vn(m_25, 1)} so với {fmt_vn(l_25, 2)} mL O₂/g·h).",
        ),
        (
            "Khi nhiệt độ môi trường tăng từ $10^\\circ\\text{{C}}$ lên $35^\\circ\\text{{C}}$, thằn lằn giảm dần hô hấp để tránh tăng thân nhiệt quá cao.",
            False,
            "Sai. Số liệu cho thấy khi nhiệt độ tăng từ 10°C lên 35°C, tốc độ tiêu thụ O₂ của thằn lằn tăng liên tục do tốc độ chuyển hóa tế bào tăng theo nhiệt độ.",
        ),
        (
            "Trong điều kiện giá rét mùa đông, động vật biến nhiệt cần ăn lượng thức ăn tính trên mỗi gam cơ thể nhiều gấp nhiều lần thú nhỏ để duy trì nhiệt độ cơ thể $37^\\circ\\text{{C}}$.",
            False,
            "Sai. Động vật biến nhiệt không duy trì thân nhiệt cố định $37^\\circ\\text{{C}}$ nên tiêu tốn rất ít năng lượng mùa lạnh, trái lại thú nhỏ hằng nhiệt mới cần rất nhiều thức ăn.",
        ),
        (
            "Chim và thú thuộc nhóm động vật hằng nhiệt, còn cá, lưỡng cư và bò sát thuộc nhóm động vật biến nhiệt.",
            True,
            "Đúng. Chim và thú có trung khu điều hòa thân nhiệt phát triển giúp giữ thân nhiệt ổn định độc lập tương đối với môi trường.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Tốc độ hô hấp ở động vật hằng nhiệt và động vật biến nhiệt",
        content=(
            f"Một thí nghiệm đo tốc độ tiêu thụ {ce('O2')} (chỉ thị cho tốc độ hô hấp hiếu khí) của chuột đồng và thằn lằn "
            f"ở các mức nhiệt độ môi trường khác nhau thu được bảng số liệu sau."
        ),
        statements=pool,
        tables=[tbl],
    )


def g11_anim_p1_blood_glucose_insulin_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    profile = rng.choice(["healthy", "type1", "type2"])
    hours = (0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0)
    if profile == "healthy":
        g_peak = rng.choice([8.2, 8.6, 8.8])
        i_peak = rng.choice([64.0, 68.0, 72.0])
        glucose = (4.8, 7.2, g_peak, 6.8, 5.7, 5.1, 4.9, 4.8)
        insulin = (10.0, 46.0, i_peak, 50.0, 28.0, 16.0, 12.0, 10.0)
        g_max_axis, i_max_axis = 10.0, 80.0
        desc = "một người khỏe mạnh"
    elif profile == "type1":
        g_peak = rng.choice([13.2, 14.0, 14.6])
        glucose = (7.4, 10.8, 12.8, g_peak, g_peak - 0.3, g_peak - 0.8, g_peak - 1.4, g_peak - 2.0)
        insulin = (4.0, 5.0, 5.0, 5.0, 4.5, 4.0, 4.0, 4.0)
        i_peak = 5.0
        g_max_axis, i_max_axis = 16.0, 80.0
        desc = "một bệnh nhân mắc đái tháo đường type 1"
    else:
        g_peak = rng.choice([12.6, 13.4, 13.8])
        i_peak = rng.choice([96.0, 104.0, 112.0])
        glucose = (6.8, 9.8, 12.0, g_peak, g_peak - 0.4, g_peak - 0.9, g_peak - 1.5, g_peak - 2.2)
        insulin = (28.0, 68.0, 96.0, i_peak, i_peak - 8.0, i_peak - 18.0, i_peak - 28.0, 58.0)
        g_max_axis, i_max_axis = 16.0, 120.0
        desc = "một bệnh nhân mắc đái tháo đường type 2"

    fname = f"blood-glucose-insulin-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_blood_glucose_insulin(
            title=f"Diễn biến glucose máu và insulin ở {desc}",
            hours=hours,
            glucose_mmol=glucose,
            insulin_uU=insulin,
            g_max=g_max_axis,
            i_max=i_max_axis,
            out_path=asset_dir / fname,
        )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Ở người bình thường, nồng độ glucose máu tăng sau bữa ăn kích thích tế bào $\\beta$ đảo tụy tiết insulin, giúp tế bào gan và cơ tăng nhận glucose tổng hợp glycogen.",
            True,
            "Đúng. Insulin thúc đẩy vận chuyển glucose vào tế bào và tăng tổng hợp glycogen ở gan, cơ để hạ đường huyết về mức cân bằng (~4,5–5,5 mmol/L).",
        ),
        (
            "Khi đường huyết giảm xuống dưới ngưỡng sinh lí (khi đói), tế bào $\\alpha$ tuyến tụy tiết glucagon kích thích gan phân giải glycogen thành glucose đưa vào máu.",
            True,
            "Đúng. Insulin và glucagon hoạt động đối kháng theo cơ chế liên hệ ngược âm tính để duy trì ổn định nội môi đường huyết.",
        ),
        (
            "Ở bệnh nhân đái tháo đường type 1, nguyên nhân chủ yếu là tế bào $\\beta$ tuyến tụy bị phá hủy nên cơ thể gần như không tiết được insulin dù đường huyết tăng rất cao sau ăn.",
            True,
            "Đúng. Type 1 là bệnh tự miễn phá hủy tế bào β đảo tụy, biểu hiện bằng nồng độ insulin máu rất thấp và glucose máu tăng vọt kéo dài.",
        ),
        (
            "Ở bệnh nhân đái tháo đường type 2, tuyến tụy vẫn có thể tiết lượng insulin cao nhưng các tế bào đích bị kháng insulin nên glucose máu vẫn giữ ở mức cao kéo dài.",
            True,
            "Đúng. Type 2 đặc trưng bởi sự suy giảm nhạy cảm của thụ thể insulin tại tế bào gan, cơ và mô mỡ (kháng insulin).",
        ),
        (
            "Khi nồng độ glucose trong máu vượt quá ngưỡng tái hấp thu của ống lượn gần ở thận, một phần glucose sẽ không được tái hấp thu hết và xuất hiện trong nước tiểu.",
            True,
            "Đúng. Chất mang glucose ở ống lượn gần có giới hạn bão hòa; khi đường huyết quá cao, glucose bị thải ra nước tiểu kéo theo mất nước (tiểu nhiều).",
        ),
        (
            "Trong quá trình tạo nước tiểu ở nephron, dịch lọc cầu thận đi qua ống thận được tái hấp thu 100% urea và các chất độc để trả về tĩnh mạch thận.",
            False,
            "Sai. Ống thận tái hấp thu chọn lọc nước, glucose, amino acid và ion cần thiết, đồng thời bài tiết thêm chất độc và giữ lại phần lớn urea để thải qua nước tiểu.",
        ),
        (
            "Cơ chế điều hòa glucose máu bằng insulin là ví dụ điển hình của liên hệ ngược dương tính nhằm đẩy đường huyết tăng liên tục không giới hạn.",
            False,
            "Sai. Điều hòa đường huyết là cơ chế liên hệ ngược âm tính (negative feedback) nhằm đưa thông số trở về giá trị cân bằng bình thường.",
        ),
    ]

    if profile == "type1":
        pool.append(
            (
                f"Đồ thị khảo sát phản ánh tình trạng tuyến tụy tiết insulin rất thấp (dưới $10\\text{{ }}\\mu\\text{{U/mL}}$) trong khi glucose máu đạt đỉnh ${fmt_tex(g_peak, 1)}\\text{{ mmol/L}}$, đặc trưng cho đái tháo đường type 1.",
                True,
                f"Đúng. Đường nét đứt (insulin) hầu như đi ngang ở mức rất thấp còn glucose máu tăng tới {fmt_vn(g_peak, 1)} mmol/L.",
            )
        )
    elif profile == "type2":
        pool.append(
            (
                f"Đồ thị khảo sát ghi nhận cả glucose máu (${fmt_tex(g_peak, 1)}\\text{{ mmol/L}}$) và insulin máu (${int(i_peak)}\\text{{ }}\\mu\\text{{U/mL}}$) đều tăng cao kéo dài, phù hợp với tình trạng kháng insulin của đái tháo đường type 2.",
                True,
                f"Đúng. Tuy insulin tăng tới {int(i_peak)} µU/mL nhưng glucose vẫn duy trì trên 10 mmol/L nhiều giờ liền, chứng tỏ tế bào kháng insulin.",
            )
        )
    else:
        pool.append(
            (
                f"Theo đồ thị khảo sát, đỉnh glucose máu đạt ${fmt_tex(g_peak, 1)}\\text{{ mmol/L}}$ sau 1 giờ và trở về mức ổn định quanh $4{{,}}8\\text{{ mmol/L}}$ sau 4 giờ nhờ đáp ứng tiết insulin kịp thời.",
                True,
                "Đúng. Cả glucose máu và insulin đều tăng đồng pha sau bữa ăn và hồi phục về mức lúc đói sau khoảng 3–4 giờ.",
            )
        )

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Điều hòa đường huyết, bệnh tiểu đường và cân bằng nội môi",
        content=(
            f"Đồ thị dưới đây theo dõi diễn biến nồng độ glucose máu ($\\text{{mmol/L}}$) và nồng độ insulin huyết tương ($\\mu\\text{{U/mL}}$) "
            f"của {desc} trong 4 giờ sau khi uống dung dịch chứa $75\\text{{ g}}$ glucose."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption=f"Biến thiên glucose máu và insulin trong nghiệm pháp dung nạp glucose ở {desc}.",
    )


def g11_anim_p1_liver_vessels_ethanol(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    g_portal = rng.choice([8.6, 9.2, 9.8])
    g_hepatic = rng.choice([5.2, 5.4, 5.6])
    pool: List[Tuple[str, bool, str]] = [
        (
            f"Ngay sau bữa ăn giàu tinh bột, máu trong tĩnh mạch cửa gan (dẫn từ ruột non đến gan) có nồng độ glucose cao (khoảng ${fmt_tex(g_portal, 1)}\\text{{ mmol/L}}$) hơn so với máu trong tĩnh mạch gan rời gan (khoảng ${fmt_tex(g_hepatic, 1)}\\text{{ mmol/L}}$).",
            True,
            "Đúng. Sau ăn, glucose hấp thụ từ ruột non đổ trực tiếp vào tĩnh mạch cửa gan; khi qua gan, một phần glucose được tổng hợp thành glycogen dự trữ nên nồng độ ở tĩnh mạch gan ổn định hơn.",
        ),
        (
            "Khi cơ thể nhịn đói nhiều giờ, tĩnh mạch gan rời khỏi gan có nồng độ glucose cao hơn tĩnh mạch cửa gan nhờ gan phân giải glycogen thành glucose giải phóng vào máu.",
            True,
            "Đúng. Lúc đói, hormone glucagon kích thích gan phân giải glycogen dự trữ đưa glucose vào tĩnh mạch gan để giữ ổn định đường huyết nuôi não và các cơ quan.",
        ),
        (
            f"Động mạch gan là mạch máu duy nhất cung cấp máu giàu {ce('O2')} trực tiếp nuôi tế bào nhu mô gan, trong khi tĩnh mạch cửa gan mang máu giàu dinh dưỡng nhưng nghèo {ce('O2')} từ ống tiêu hóa.",
            True,
            "Đúng. Gan nhận máu từ hai nguồn là động mạch gan (giàu O₂) và tĩnh mạch cửa gan (giàu chất dinh dưỡng hấp thụ từ ruột), rồi tập trung đổ về tĩnh mạch gan.",
        ),
        (
            "Tại tế bào gan, ethanol được enzyme alcohol dehydrogenase (ADH) chuyển hóa thành acetaldehyde, sau đó enzyme ALDH chuyển tiếp thành acetate không độc rồi đi vào chu trình Krebs.",
            True,
            "Đúng. Gan là cơ quan chính giải độc ethanol qua chuỗi phản ứng Ethanol → Acetaldehyde (độc) → Acetate → CO₂ + H₂O.",
        ),
        (
            "Tĩnh mạch cửa gan dẫn máu trực tiếp từ tâm thất trái đến ruột non để cung cấp oxygen cho hoạt động hấp thụ chất dinh dưỡng.",
            False,
            "Sai. Tĩnh mạch cửa gan thu máu tĩnh mạch từ mao mạch dạ dày, ruột non, tụy và lách đưa vào gan chứ không xuất phát từ tâm thất trái.",
        ),
        (
            "Lạm dụng rượu bia kéo dài khiến gan tích tụ nhiều acetaldehyde và lipid, làm tăng nguy cơ gan nhiễm mỡ, viêm gan và xơ gan.",
            True,
            "Đúng. Chuyển hóa quá tải ethanol tạo dư thừa NADH ức chế oxi hóa acid béo ở gan và tích lũy acetaldehyde gây tổn thương tế bào gan.",
        ),
        (
            "Cơ thể có thể thải trừ trên 95% lượng ethanol uống vào qua mồ hôi và hơi thở mà không cần sự tham gia chuyển hóa của gan.",
            False,
            "Sai. Khoảng 90–95% lượng ethanol được chuyển hóa tại gan nhờ hệ enzyme ADH và ALDH; chỉ một phần nhỏ (5–10%) thải nguyên dạng qua hơi thở, nước tiểu và mồ hôi.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Hệ mạch máu gan, điều hòa glucose và chuyển hóa ethanol",
        content=(
            "Gan đóng vai trò trung tâm trong điều hòa nồng độ các chất dinh dưỡng và giải độc cơ thể thông qua ba hệ mạch lớn nối với gan "
            "là động mạch gan, tĩnh mạch cửa gan và tĩnh mạch gan (đổ về tĩnh mạch chủ dưới)."
        ),
        statements=pool,
    )


def g11_anim_p1_immunity_repro_learning(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    pool: List[Tuple[str, bool, str]] = [
        (
            "Phản ứng viêm tại chỗ (sưng, nóng, đỏ, đau) là đáp ứng miễn dịch không đặc hiệu giúp tăng cường huy động bạch cầu và dãn mạch tới tiêu diệt mầm bệnh xâm nhập.",
            True,
            "Đúng. Các tế bào tổn thương và dưỡng bào tiết histamine gây dãn mạch, tăng tính thấm thành mạch để bạch cầu dễ thoát mạch tới ổ nhiễm trùng.",
        ),
        (
            "Dị ứng và sốc phản vệ xảy ra do hệ miễn dịch phản ứng quá mức với dị nguyên vốn vô hại (phấn hoa, hải sản, thuốc), kích thích giải phóng lượng lớn histamine vào máu.",
            True,
            "Đúng. Ở sốc phản vệ, histamine giải phóng ồ ạt gây dãn mạch toàn thân, tụt huyết áp đột ngột và co thắt phế quản nguy hiểm tính mạng.",
        ),
        (
            "Bệnh tự miễn (như lupus ban đỏ, viêm khớp dạng thấp, tiểu đường type 1) xảy ra khi hệ miễn dịch mất khả năng phân biệt kháng nguyên bản thân và tấn công chính tế bào khỏe mạnh của cơ thể.",
            True,
            "Đúng. Rối loạn dung nạp miễn dịch tạo ra các tự kháng thể hoặc tế bào T tự phản ứng gây phá hủy mô cơ thể.",
        ),
        (
            "Trong chu kì kinh nguyệt, sau khi rụng trứng, bao noãn phát triển thành thể vàng tiết progesterone và estrogen để duy trì độ dày niêm mạc tử cung.",
            True,
            "Đúng. Nồng độ cao progesterone và estrogen từ thể vàng ức chế vùng dưới đồi – tuyến yên tiết FSH, LH và làm dày niêm mạc tử cung chuẩn bị đón phôi.",
        ),
        (
            "Nếu thiếu iodine kéo dài trong khẩu phần ăn, tuyến giáp tăng cường tiết lượng lớn hormone thyroxine làm giảm kích thước tuyến giáp.",
            False,
            "Sai. Iodine là nguyên liệu tổng hợp thyroxine; thiếu iodine làm giảm thyroxine, mất liên hệ ngược âm tính khiến tuyến yên tiết nhiều TSH kích thích tuyến giáp phì đại (bướu cổ).",
        ),
        (
            "Hiện tượng ngỗng con mới nở đi theo vật chuyển động đầu tiên nhìn thấy (ngỗng mẹ hoặc nhà khoa học Lorenz) là ví dụ về hình thức học tập điều kiện hóa hành động.",
            False,
            "Sai. Đây là hình thức học tập in vết (imprinting) xảy ra trong một giai đoạn nhạy cảm ngắn ngay sau khi sinh.",
        ),
        (
            "Khi ta gõ nhẹ vào thành bể nhiều lần mà không cho cá ăn, dần dần cá không còn bơi lên mặt nước tìm mồi nữa — đây là hình thức học tập quen nhờn.",
            True,
            "Đúng. Quen nhờn là việc động vật phớt lờ kích thích lặp đi lặp lại không gây hại hoặc không mang lại phần thưởng.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Miễn dịch, hormone sinh trưởng – sinh sản và tập tính học tập",
        content=(
            "Hệ miễn dịch, hệ nội tiết và hệ thần kinh phối hợp chặt chẽ giúp cơ thể động vật bảo vệ khỏi tác nhân gây bệnh, "
            "điều hòa sinh trưởng – sinh sản và thích nghi linh hoạt với biến đổi của môi trường sống."
        ),
        statements=pool,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def g11_anim_p3_respiratory_organs(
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
            "Giun đất (Annelida)",
            "Trao đổi khí trực tiếp qua bề mặt da ẩm ướt có mạng lưới mao mạch dày đặc.",
            "Giun đất chưa có cơ quan hô hấp chuyên biệt nên dùng bề mặt cơ thể ẩm mỏng để khuếch tán khí.",
        ),
        (
            "Châu chấu (Côn trùng)",
            "Hệ thống ống khí mở ra ngoài qua lỗ thở, dẫn O₂ trực tiếp đến tận tế bào.",
            "Côn trùng không cần hệ tuần hoàn vận chuyển khí nhờ mạng ống khí phân nhánh sát màng tế bào.",
        ),
        (
            "Cá xương (Osteichthyes)",
            "Trao đổi khí qua mang với cơ chế dòng máu chảy ngược chiều dòng nước.",
            "Dòng chảy ngược chiều giúp cá duy trì gradient phân áp O₂ tối ưu suốt chiều dài phiến mang.",
        ),
        (
            "Chim (Aves)",
            "Phổi gồm các ống khí kết hợp hệ thống túi khí tạo dòng khí một chiều liên tục.",
            "Hệ thống túi khí giúp phổi chim nhận khí giàu O₂ cả khi hít vào lẫn thở ra, đáp ứng nhu cầu bay lượn.",
        ),
    ]
    distractors = [
        (
            "Hấp thụ O₂ qua lớp vỏ kitin khô cứng dày đặc mà không cần lỗ thở hay da ẩm.",
            "lớp kitin dày ngăn cản khuếch tán khí nếu không có lỗ thở của hệ ống khí",
        ),
        (
            "Quang phân li nước tại tế bào biểu bì lưng để tự tạo O₂ cho hô hấp tế bào.",
            "động vật không có khả năng quang phân li nước tạo O₂",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi nhóm động vật ở cột trái với cơ quan và cơ chế trao đổi khí đặc trưng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g11_anim_p3_immunity_disorders(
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
            "Phản ứng viêm không đặc hiệu",
            "Dãn mạch, tăng tính thấm thành mạch và huy động đại thực bào đến tiêu diệt mầm bệnh tại vết thương.",
            "Viêm là hàng rào bảo vệ không đặc hiệu gây sưng, nóng, đỏ, đau tại vị trí tổn thương.",
        ),
        (
            "Sốc phản vệ",
            "Dị ứng cấp tính nghiêm trọng do histamine giải phóng ồ ạt gây tụt huyết áp và co thắt đường thở.",
            "Sốc phản vệ đe dọa tính mạng ngay sau khi tiếp xúc dị nguyên, cần cấp cứu bằng adrenaline.",
        ),
        (
            "Bệnh tự miễn",
            "Hệ miễn dịch sản sinh kháng thể hoặc tế bào T tấn công nhầm chính các tế bào khỏe mạnh của cơ thể.",
            "Ví dụ điển hình là đái tháo đường type 1 (tấn công tế bào β tụy) hoặc lupus ban đỏ.",
        ),
        (
            "Đáp ứng miễn dịch thứ phát",
            "Tế bào B và T nhớ được hoạt hóa nhanh chóng khi gặp lại cùng kháng nguyên, tạo lượng kháng thể cao gấp nhiều lần.",
            "Đây là cơ sở sinh học của việc tiêm vaccine phòng bệnh truyền nhiễm.",
        ),
    ]
    distractors = [
        (
            "Tăng tiết dịch mật từ túi mật để trung hòa độc tố của virus trong ống tiêu hóa.",
            "dịch mật dùng để nhũ tương hóa lipid, không phải cơ chế miễn dịch đặc hiệu",
        ),
        (
            "Giảm số lượng bạch cầu trung tính về 0 ngay khi vi khuẩn xâm nhập vào máu.",
            "khi nhiễm khuẩn, cơ thể tăng huy động và sản sinh bạch cầu chứ không giảm về 0",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi hiện tượng miễn dịch ở cột trái với cơ chế sinh học tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g11_anim_p3_hormones_repro(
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
            "Hormone sinh trưởng (GH)",
            "Tiết ra từ thùy trước tuyến yên, kích thích phân chia tế bào, tổng hợp protein và kéo dài xương.",
            "Thiếu GH ở trẻ gây bệnh lùn tuyến yên; dư thừa GH trước tuổi trưởng thành gây bệnh khổng lồ.",
        ),
        (
            "Thyroxine (T₄)",
            "Tiết ra từ tuyến giáp (cần iodine), làm tăng tốc độ chuyển hóa cơ bản và sinh nhiệt của tế bào.",
            "Thiếu thyroxine ở trẻ em gây chậm lớn, trí tuệ kém phát triển; thiếu iodine gây bướu cổ.",
        ),
        (
            "Progesterone (từ thể vàng)",
            "Làm dày và duy trì niêm mạc tử cung giàu mạch máu để chuẩn bị cho phôi làm tổ.",
            "Nồng độ progesterone tăng cao ở nửa sau chu kì kinh nguyệt và trong thai kì.",
        ),
        (
            "Testosterone",
            "Tiết ra từ tế bào kẽ tinh hoàn, kích thích sinh tinh trùng và phát triển đặc điểm sinh dục phụ thứ cấp ở nam.",
            "Testosterone thúc đẩy phát triển cơ bắp, vỡ giọng và duy trì hoạt động ống sinh tinh.",
        ),
    ]
    distractors = [
        (
            "Tiết ra từ tụy ngoại tiết để thủy phân trực tiếp tinh bột thành maltose ở miệng.",
            "đây là enzyme amylase, không phải hormone nội tiết",
        ),
        (
            "Ức chế hoàn toàn sự tái hấp thu nước ở ống thận khiến nước tiểu tăng gấp 10 lần.",
            "trái với cơ chế tiết ADH chống bài niệu ở vùng dưới đồi",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi hormone ở cột trái với nguồn gốc và tác dụng sinh lí chính xác ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g11_anim_p3_animal_learning(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    tbl = make_table(
        "Quan sát hành vi của 4 loài động vật trong phòng thí nghiệm và tự nhiên",
        ["Đối tượng", "Bối cảnh quan sát hành vi"],
        [
            ["Đối tượng 1 (Vịt con)", "Sau khi nở, vịt con bám sát và đi theo quả bóng lăn đầu tiên nó nhìn thấy"],
            ["Đối tượng 2 (Ốc sên)", "Khi chạm tay nhẹ lên vỏ nhiều lần không gây hại, ốc sên không còn rụt đầu vào vỏ nữa"],
            ["Đối tượng 3 (Chuột)", "Chuột tình cờ nhấn cần gạt được thưởng thức ăn, sau đó chủ động nhấn cần gạt liên tục khi đói"],
            ["Đối tượng 4 (Ong mật)", "Ong ghi nhớ vị trí các hòn đá, gốc cây quanh tổ để bay thẳng về tổ sau khi kiếm mật"],
        ],
    )
    pairs = [
        (
            "Học tập in vết (imprinting)",
            "Đối tượng 1 (Vịt con): hình thành sự gắn kết bền vững trong giai đoạn nhạy cảm đầu đời.",
            "In vết giúp con non nhận biết và đi theo mẹ để được che chở và học kĩ năng sinh tồn.",
        ),
        (
            "Quen nhờn (habituation)",
            "Đối tượng 2 (Ốc sên): bỏ qua kích thích lặp lại nhiều lần mà không kèm phần thưởng hay nguy hiểm.",
            "Quen nhờn giúp động vật tiết kiệm năng lượng khi không phản ứng thừa với kích thích vô hại.",
        ),
        (
            "Điều kiện hóa hành động",
            "Đối tượng 3 (Chuột): liên kết một hành vi tự phát (thử và sai) với phần thưởng hoặc hình phạt.",
            "Hành vi nhấn cần gạt được củng cố tích cực nhờ phần thưởng thức ăn.",
        ),
        (
            "Học nhận biết không gian",
            "Đối tượng 4 (Ong mật): lập bản đồ nhận thức dựa vào các mốc định hướng trong môi trường.",
            "Ong sử dụng các mốc địa hình xung quanh tổ để định hướng đường bay chính xác.",
        ),
    ]
    distractors = [
        (
            "Điều kiện hóa đáp ứng (kiểu Pavlov): liên kết phản xạ tự nhiên với tín hiệu chuông báo.",
            "không tương ứng với các tình huống mô tả trong bảng",
        ),
        (
            "Học xã hội: quan sát và bắt chước kĩ thuật đập vỏ hạt của cá thể đầu đàn.",
            "không có mô tả học tập bắt chước đồng loại trong bảng",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Dựa vào bảng quan sát hành vi, ghép mỗi hình thức học tập ở cột trái với đối tượng và cơ chế tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
        tables=[tbl],
    )


# ===========================================================================
# PART 4: PURE-NUMERIC SHORT-ANSWER TEMPLATES
# ===========================================================================
def g11_anim_p4_cardiac_output(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Pick clean cycle times so HR is clean or rounded nicely
    t_cycle, sv_ml = rng.choice([
        (0.8, 70),
        (0.8, 75),
        (0.75, 70),
        (0.75, 80),
        (0.6, 85),
        (1.0, 65),
    ])
    t_atria = round(t_cycle * 0.125, 3)
    t_vent = round(t_cycle * 0.375, 3)
    t_rest = round(t_cycle - t_atria - t_vent, 3)
    hr = 60.0 / t_cycle
    co_l_min = round((hr * sv_ml) / 1000.0, 2)

    prompt = (
        f"Ở một người trưởng thành, mỗi chu kì tim gồm 3 pha với thời gian lần lượt là: pha co tâm nhĩ ${fmt_tex(t_atria, 3)}\\text{{ s}}$, "
        f"pha co tâm thất ${fmt_tex(t_vent, 3)}\\text{{ s}}$ và pha dãn chung ${fmt_tex(t_rest, 3)}\\text{{ s}}$. "
        f"Biết thể tích tâm thu (lượng máu tâm thất trái đẩy đi trong một nhịp) là ${sv_ml}\\text{{ mL}}$. "
        f"Tính lưu lượng tim (cung lượng tim) của người này theo đơn vị lít/phút? (Làm tròn đến hai chữ số thập phân nếu cần)."
    )
    exp = (
        f"Thời gian một chu kì tim $T = {fmt_tex(t_atria, 3)} + {fmt_tex(t_vent, 3)} + {fmt_tex(t_rest, 3)} = {fmt_tex(t_cycle, 2)}\\text{{ s}}$. "
        f"Nhịp tim $= \\frac{{60}}{{{fmt_tex(t_cycle, 2)}}} = {fmt_tex(hr, 0)}$ nhịp/phút. "
        f"Lưu lượng tim $= {fmt_tex(hr, 0)} \\times {sv_ml} = {int(round(hr * sv_ml))}\\text{{ mL/phút}} = {fmt_tex(co_l_min, 2)}\\text{{ L/phút}}$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=co_l_min,
        unit="lít/phút",
        explanation_vi=exp,
        decimals=2,
    )


def g11_anim_p4_ethanol_bac(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Widmark formula: C_0 (mg/100 mL = g/L * 100) = A(g) / (W(kg) * r) * 100
    # Wait: let's express in mg / 100 mL cleanly, or g / L cleanly, and state the exact elimination rate & distribution factor!
    weight_kg = rng.choice([60, 65, 70, 75])
    r_factor = rng.choice([0.68, 0.70])
    vol_ml = rng.choice([500, 660, 750, 1000])
    abv_pct = rng.choice([4.5, 5.0])
    density_eth = 0.8  # g/mL
    hours = rng.choice([2, 3, 4])
    elim_mg_per_100ml_hr = rng.choice([15, 16])

    ethanol_g = vol_ml * (abv_pct / 100.0) * density_eth
    c0_mg_100ml = (ethanol_g / (weight_kg * r_factor)) * 100.0
    c_after = max(0.0, c0_mg_100ml - elim_mg_per_100ml_hr * hours)
    # Ensure positive result >= 5 mg/100mL
    while c_after < 8.0:
        hours -= 1
        c_after = c0_mg_100ml - elim_mg_per_100ml_hr * hours
    ans_val = round(c_after, 1)

    prompt = (
        f"Một người đàn ông nặng ${weight_kg}\\text{{ kg}}$ (hệ số phân bố dịch cơ thể $r = {fmt_tex(r_factor, 2)}$) uống ${vol_ml}\\text{{ mL}}$ đồ uống có độ cồn "
        f"${fmt_tex(abv_pct, 1)}\\%$ (tính theo thể tích; khối lượng riêng của ethanol nguyên chất là $0{{,}}8\\text{{ g/mL}}$). "
        f"Giả sử toàn bộ lượng ethanol hấp thụ ngay vào cơ thể tạo nồng độ ban đầu $C_0 = \\frac{{m_{{\\text{{ethanol (mg)}}}}}}{{10 \\cdot M_{{\\text{{cơ thể (kg)}}}} \\cdot r}}$ (mg/100 mL máu) "
        f"và gan chuyển hóa ethanol với tốc độ không đổi ${elim_mg_per_100ml_hr}\\text{{ mg/100 mL}}$ máu mỗi giờ. "
        f"Sau ${hours}$ giờ, nồng độ ethanol còn lại trong máu người này là bao nhiêu $\\text{{mg/100 mL}}$? (Làm tròn kết quả đến một chữ số thập phân)."
    )
    exp = (
        f"Khối lượng ethanol nguyên chất $= {vol_ml} \\times {fmt_tex(abv_pct / 100.0, 3)} \\times 0{{,}}8 = {fmt_tex(ethanol_g, 2)}\\text{{ g}} = {int(round(ethanol_g * 1000))}\\text{{ mg}}$. "
        f"Nồng độ ban đầu $C_0 = \\frac{{{int(round(ethanol_g * 1000))}}}{{10 \\times {weight_kg} \\times {fmt_tex(r_factor, 2)}}} \\approx {fmt_tex(c0_mg_100ml, 2)}\\text{{ mg/100 mL}}$. "
        f"Sau ${hours}$ giờ gan chuyển hóa hết ${hours} \\times {elim_mg_per_100ml_hr} = {hours * elim_mg_per_100ml_hr}\\text{{ mg/100 mL}}$, còn lại "
        f"${fmt_tex(c0_mg_100ml, 2)} - {hours * elim_mg_per_100ml_hr} \\approx {fmt_tex(ans_val, 1)}\\text{{ mg/100 mL}}$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_val,
        unit="mg/100 mL",
        explanation_vi=exp,
        decimals=1,
    )


def g11_anim_p4_urine_filtration(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    gfr_ml_min = rng.choice([120, 125, 130])
    reabsorb_pct = rng.choice([98.5, 99.0, 99.2])
    filtrate_l_day = gfr_ml_min * 60 * 24 / 1000.0
    urine_l_day = round(filtrate_l_day * (100.0 - reabsorb_pct) / 100.0, 2)

    prompt = (
        f"Ở một người trưởng thành, tốc độ lọc cầu thận (lượng dịch lọc đầu vào nang Bowman ở cả hai thận) là ${gfr_ml_min}\\text{{ mL/phút}}$. "
        f"Trong quá trình đi qua các đoạn ống thận, khoảng ${fmt_tex(reabsorb_pct, 1)}\\%$ lượng nước trong dịch lọc được tái hấp thu trở lại máu. "
        f"Tính thể tích nước tiểu chính thức người này tạo ra trong một ngày ($24$ giờ) theo đơn vị lít? (Làm tròn đến hàng phần trăm)."
    )
    exp = (
        f"Tổng lượng dịch lọc cầu thận trong $24$ giờ $= {gfr_ml_min} \\times 60 \\times 24 = {gfr_ml_min * 1440}\\text{{ mL}} = {fmt_tex(filtrate_l_day, 1)}\\text{{ lít}}$. "
        f"Tỉ lệ nước thải ra nước tiểu $= 100\\% - {fmt_tex(reabsorb_pct, 1)}\\% = {fmt_tex(100.0 - reabsorb_pct, 1)}\\%$. "
        f"Thể tích nước tiểu chính thức $= {fmt_tex(filtrate_l_day, 1)} \\times {fmt_tex((100.0 - reabsorb_pct) / 100.0, 3)} = {fmt_tex(urine_l_day, 2)}\\text{{ lít}}$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=urine_l_day,
        unit="lít",
        explanation_vi=exp,
        decimals=2,
    )


def g11_anim_p4_heart_wall_or_vessels_order(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mode = rng.choice(["systemic_blood", "urine_path"])
    if mode == "systemic_blood":
        steps = [
            ("Tâm thất trái", 1),
            ("Động mạch chủ", 2),
            ("Mao mạch các cơ quan", 3),
            ("Tĩnh mạch chủ", 4),
        ]
        prompt_head = "Sắp xếp các cấu trúc sau theo đúng chiều dòng máu đi qua vòng tuần hoàn hệ thống (vòng tuần hoàn lớn) ở người:"
    else:
        steps = [
            ("Cầu thận và nang Bowman", 1),
            ("Ống lượn gần và quai Henle", 2),
            ("Ống góp", 3),
            ("Bể thận và niệu quản", 4),
        ]
        prompt_head = "Sắp xếp các cấu trúc sau theo đúng trình tự đường đi của dịch lọc tạo thành nước tiểu chính thức:"

    shuffled = list(steps)
    rng.shuffle(shuffled)
    lines = []
    rank_to_disp: Dict[int, int] = {}
    for disp_idx, (txt, rank) in enumerate(shuffled, start=1):
        lines.append(f"({disp_idx}) {txt}")
        rank_to_disp[rank] = disp_idx
    seq = "".join(str(rank_to_disp[r]) for r in (1, 2, 3, 4))
    prompt = f"{prompt_head}\n" + "\n".join(lines) + "\nViết liền các chữ số theo đúng thứ tự (ví dụ: 1234)."
    exp = f"Thứ tự đúng từ điểm xuất phát đến điểm cuối là `{seq}`."
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=seq,
        unit="",
        explanation_vi=exp,
        is_sequence=True,
    )


def g11_anim_p4_hypoxia_hematocrit_calc(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    hct_before = rng.choice([42, 44, 45, 46])
    hct_after = hct_before + rng.choice([11, 13, 15, 17])
    pct_increase = round((hct_after - hct_before) * 100.0 / hct_before, 1)

    tbl = make_table(
        "Thay đổi chỉ số hematocrit ở chuột thích nghi thiếu O₂",
        ["Nhóm thí nghiệm", "Hematocrit (%)"],
        [
            ["Trước khi đưa lên buồng thiếu O₂", hct_before],
            ["Sau 6 tuần ở môi trường 10% O₂", hct_after],
        ],
    )
    prompt = (
        f"Trong thí nghiệm thích nghi thiếu {ce('O2')} kéo dài 6 tuần ở chuột, tỉ lệ phần trăm thể tích hồng cầu (hematocrit) "
        f"tăng từ ${hct_before}\\%$ lên ${hct_after}\\%$. So với giá trị ban đầu, chỉ số hematocrit của chuột đã tăng bao nhiêu phần trăm? "
        f"(Làm tròn kết quả đến một chữ số thập phân)."
    )
    exp = (
        f"Mức tăng tương đối $= \\frac{{{hct_after} - {hct_before}}}{{{hct_before}}} \\times 100\\% = \\frac{{{hct_after - hct_before}00}}{{{hct_before}}} \\approx {fmt_tex(pct_increase, 1)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=pct_increase,
        unit="%",
        explanation_vi=exp,
        decimals=1,
        tables=[tbl],
    )


PART1_TEMPLATES = [
    ("g11_anim_p1_digestion_gallbladder_pylorus", g11_anim_p1_digestion_gallbladder_pylorus),
    ("g11_anim_p1_heart_chambers_circulation", g11_anim_p1_heart_chambers_circulation),
    ("g11_anim_p1_gas_exchange_hypoxia", g11_anim_p1_gas_exchange_hypoxia),
    ("g11_anim_p1_endotherm_ectotherm_resp", g11_anim_p1_endotherm_ectotherm_resp),
    ("g11_anim_p1_blood_glucose_insulin_graph", g11_anim_p1_blood_glucose_insulin_graph),
    ("g11_anim_p1_liver_vessels_ethanol", g11_anim_p1_liver_vessels_ethanol),
    ("g11_anim_p1_immunity_repro_learning", g11_anim_p1_immunity_repro_learning),
]

PART3_TEMPLATES = [
    ("g11_anim_p3_respiratory_organs", g11_anim_p3_respiratory_organs),
    ("g11_anim_p3_immunity_disorders", g11_anim_p3_immunity_disorders),
    ("g11_anim_p3_hormones_repro", g11_anim_p3_hormones_repro),
    ("g11_anim_p3_animal_learning", g11_anim_p3_animal_learning),
]

PART4_TEMPLATES = [
    ("g11_anim_p4_cardiac_output", g11_anim_p4_cardiac_output),
    ("g11_anim_p4_ethanol_bac", g11_anim_p4_ethanol_bac),
    ("g11_anim_p4_urine_filtration", g11_anim_p4_urine_filtration),
    ("g11_anim_p4_heart_wall_or_vessels_order", g11_anim_p4_heart_wall_or_vessels_order),
    ("g11_anim_p4_hypoxia_hematocrit_calc", g11_anim_p4_hypoxia_hematocrit_calc),
]
