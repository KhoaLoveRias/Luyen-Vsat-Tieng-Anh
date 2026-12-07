"""Grade 11 & Applied Physics - Part II Context Clusters C16..C30 (45 MCQs)."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from ..svg_plotter import (
    plot_dc_circuit,
    plot_energy_time,
    plot_shm_two_curves,
    plot_standing_wave,
)
from ..utils import (
    E_CHARGE,
    LN2,
    build_part2_cluster,
    build_part2_mcq,
    fmt_int_tex,
    fmt_tex,
    fmt_vn,
    make_numeric_mcq_options,
    make_table,
    make_text_mcq_options,
)


def _mcq_ids(exam_id: str, start_num: int) -> List[Tuple[str, int]]:
    return [(f"{exam_id}-p2-q{start_num + i}", start_num + i) for i in range(3)]


# C16: Chuông lặn khảo sát đại dương (table)
def g11_c16_diving_bell_pressure(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # 10 m water ~ 1 atm; p(h) = 1 + h/10 atm
    v0_m3 = rng.choice([4.0, 6.0, 8.0])
    h_target = rng.choice([20, 30])  # p = 3 atm or 4 atm
    p_target = 1.0 + h_target / 10.0
    v_air = v0_m3 / p_target
    v_water_in = v0_m3 - v_air

    tbl = make_table(
        f"Áp suất thủy tĩnh của nước biển theo độ sâu (áp suất khí quyển $p_0 = 1\\text{{ atm}}$, cứ sâu thêm $10\\text{{ m}}$ tăng $1\\text{{ atm}}$)",
        ["Độ sâu $h$ ($\\text{m}$)", "$0$", "$10$", "$20$", "$30$"],
        [["Áp suất $p$ ($\\text{atm}$)", "$1{,}0$", "$2{,}0$", "$3{,}0$", "$4{,}0$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, v_air, [v0_m3 / (p_target - 1.0), v0_m3, v_air * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ m}}^3$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Coi nhiệt độ không khí trong chuông không đổi khi thả chuông lặn hở đáy có dung tích ban đầu $V_0 = {fmt_tex(v0_m3, 1)}\\text{{ m}}^3$ xuống độ sâu $h = {h_target}\\text{{ m}}$. Thể tích phần không khí còn lại trong chuông là bao nhiêu?",
        opts1, ans1,
        f"Theo định luật Boyle ($p_0 V_0 = p V$): tại $h = {h_target}\\text{{ m}}$, $p = {fmt_tex(p_target, 1)}\\text{{ atm}}$, "
        f"nên $V = \\frac{{p_0 V_0}}{{p}} = \\frac{{1 \\cdot {fmt_tex(v0_m3, 1)}}}{{{fmt_tex(p_target, 1)}}} = {fmt_tex(v_air, 2)}\\text{{ m}}^3$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, v_water_in, [v_air, v0_m3, v_water_in * 0.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ m}}^3$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Thể tích nước biển tràn vào trong chuông lặn ở độ sâu $h = {h_target}\\text{{ m}}$ bằng bao nhiêu?",
        opts2, ans2,
        f"Thể tích nước tràn vào bằng độ giảm thể tích khí: $V_{{\\text{{nước}}}} = V_0 - V = {fmt_tex(v0_m3, 1)} - {fmt_tex(v_air, 2)} = {fmt_tex(v_water_in, 2)}\\text{{ m}}^3$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Bơm thêm không khí nén từ mặt biển vào chuông cho đến khi áp suất khí trong chuông bằng áp suất nước bên ngoài ở độ sâu đó.",
        [
            "Hút bớt không khí trong chuông ra ngoài để giảm áp suất trong chuông.",
            "Làm lạnh không khí bên trong chuông để tăng thể tích khí.",
            "Đục thêm lỗ thoát khí ở đỉnh chuông lặn.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Để đẩy hết nước ra khỏi chuông lặn giúp thợ lặn làm việc khô ráo ở độ sâu $h$, các kĩ sư phải thực hiện biện pháp nào?",
        opts3, ans3,
        "Bơm thêm không khí có áp suất bằng áp suất thủy tĩnh $p = p_0 + \\rho g h$ sẽ đẩy mực nước hạ xuống tận miệng đáy chuông.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Chuông lặn khảo sát đại dương và định luật nén khí đẳng nhiệt",
        instruction=f"Dựa vào thông tin và bảng áp suất theo độ sâu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Chuông lặn là buồng thép hình trụ hở đáy được thả thẳng đứng xuống biển để đưa thợ lặn và thiết bị xuống khảo sát đáy biển. "
            "Khi chuông hạ sâu xuống nước, áp suất thủy tĩnh tăng lên làm khối không khí bị giam trong chuông bị nén lại."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C17: Ống thủy ngân giam cột khí (table)
def g11_c17_mercury_tube_boyle(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    p0 = 76.0  # cmHg
    h_hg = rng.choice([19.0, 16.0])  # if 19: p_up=95, p_down=57 -> ratio 95:76:57 = 5:4:3!
    if h_hg == 19.0:
        l_horiz = rng.choice([15.0, 20.0])  # L_up = 4/5 * L_horiz, L_down = 4/3 * L_horiz
    else:
        l_horiz = 23.0  # wait use 19.0 or 12.0? With 19.0 and L_horiz=15: L_up=12, L_down=20 (all integers!)
        h_hg = 19.0
        l_horiz = rng.choice([15.0, 30.0])
    p_up = p0 + h_hg     # 95 cmHg
    p_down = p0 - h_hg   # 57 cmHg
    l_up = (p0 * l_horiz) / p_up
    l_down = (p0 * l_horiz) / p_down

    tbl = make_table(
        f"Các trạng thái của cột khí bị giam bởi cột thủy ngân dài $h = {int(h_hg)}\\text{{ cm}}$ trong ống thủy tinh tiết diện đều ($p_0 = 76\\text{{ cmHg}}$, nhiệt độ không đổi)",
        ["Tư thế đặt ống", "Áp suất cột khí $p$ ($\\text{cmHg}$)", "Chiều dài cột khí $\\ell$ ($\\text{cm}$)"],
        [
            ["Đặt nằm ngang", "$76$", f"${fmt_tex(l_horiz, 0)}$"],
            ["Đặt thẳng đứng, miệng hướng lên trên", "$p_1$", "$\\ell_1$"],
            ["Đặt thẳng đứng, miệng hướng xuống dưới", "$p_2$", "$\\ell_2$"],
        ],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, p_up, [p0, p_down, h_hg],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ cmHg}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Khi đặt ống thẳng đứng với miệng ống hướng lên trên, áp suất $p_1$ của khối khí bị giam bên dưới cột thủy ngân bằng bao nhiêu?",
        opts1, ans1,
        f"Khi miệng hướng lên trên, khí chịu áp suất khí quyển cộng áp suất cột thủy ngân: $p_1 = p_0 + h = 76 + {int(h_hg)} = {int(p_up)}\\text{{ cmHg}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, l_up, [l_horiz, l_down, l_up * 0.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ cm}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Chiều dài $\\ell_1$ của cột khí khi đặt ống thẳng đứng miệng hướng lên trên là bao nhiêu?",
        opts2, ans2,
        f"Áp dụng định luật Boyle ($p_0 \\ell_0 = p_1 \\ell_1$): $\\ell_1 = \\frac{{76 \\cdot {fmt_tex(l_horiz, 0)}}}{{{int(p_up)}}} = {fmt_tex(l_up, 1)}\\text{{ cm}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, l_down, [l_up, l_horiz, l_down + 5.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ cm}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Khi xoay ống thẳng đứng sao cho miệng hướng xuống dưới (thủy ngân không chảy ra ngoài), chiều dài $\\ell_2$ của cột khí bằng bao nhiêu?",
        opts3, ans3,
        f"Khi miệng hướng xuống, $p_2 = p_0 - h = 76 - {int(h_hg)} = {int(p_down)}\\text{{ cmHg}}$. "
        f"Do đó $\\ell_2 = \\frac{{p_0 \\ell_0}}{{p_2}} = \\frac{{76 \\cdot {fmt_tex(l_horiz, 0)}}}{{{int(p_down)}}} = {fmt_tex(l_down, 1)}\\text{{ cm}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm ống thủy ngân giam cột khí ở các tư thế khác nhau",
        instruction=f"Dựa vào thông tin và bảng trạng thái dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Một ống thủy tinh tiết diện nhỏ, đều, một đầu kín và một đầu hở chứa một cột không khí khô bị giam bởi một cột thủy ngân "
            "có chiều dài không đổi. Bằng cách xoay ống từ nằm ngang sang thẳng đứng hướng lên và hướng xuống ở nhiệt độ phòng không đổi, "
            "học sinh kiểm chứng định luật Boyle."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C18: Cảm biến báo khói Am-241 (no table)
def g11_c18_am241_smoke_detector(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    h_kbq = rng.choice([30.0, 35.0, 37.0])  # typical household smoke detector ~ 37 kBq (1 uCi)
    decays_per_min = h_kbq * 1000.0 * 60.0
    n_decays_1e6 = decays_per_min / 1e6

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_text_mcq_options(
        rng,
        "$^{237}_{93}\\text{Np}$ (số khối $237$, số proton $93$).",
        [
            "$^{239}_{94}\\text{Pu}$ (số khối $239$, số proton $94$).",
            "$^{241}_{96}\\text{Cm}$ (số khối $241$, số proton $96$).",
            "$^{237}_{95}\\text{Am}$ (số khối $237$, số proton $95$).",
        ],
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Đồng vị $^{241}_{95}\\text{Am}$ phóng xạ tia $\\alpha$ ($^4_2\\text{He}$) biến đổi thành hạt nhân con nào sau đây?",
        opts1, ans1,
        "Bảo toàn số khối ($241 - 4 = 237$) và điện tích ($95 - 2 = 93$), hạt nhân con là $^{237}_{93}\\text{Np}$ (Neptunium).",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, n_decays_1e6, [h_kbq / 1000.0, n_decays_1e6 * 0.5, n_decays_1e6 * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\times 10^6$ hạt",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Với độ phóng xạ $H = {fmt_tex(h_kbq, 0)}\\text{{ kBq}}$ ($1\\text{{ Bq}} = 1$ phân rã/s), số hạt $\\alpha$ phát ra trong $1$ phút là bao nhiêu?",
        opts2, ans2,
        f"Số phân rã trong $60\\text{{ s}}$: $N = H \\cdot t = {fmt_tex(h_kbq, 0)}\\times 10^3 \\cdot 60 = {fmt_tex(n_decays_1e6, 2)}\\times 10^6$ hạt.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Tia $\\alpha$ có khả năng ion hóa không khí rất mạnh nhưng quãng đường đi chỉ vài cm nên bị vỏ nhựa chặn hoàn toàn, an toàn khi sử dụng đúng cách.",
        [
            "Tia $\\alpha$ có khả năng đâm xuyên qua tường bê tông giúp phát hiện khói ở phòng bên cạnh.",
            "Đồng vị $^{241}_{95}\\text{Am}$ có chu kì bán rã vài phút nên không gây ảnh hưởng lâu dài.",
            "Tia $\\alpha$ làm nóng chảy khói ngay khi khói bay vào buồng cảm biến.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vì sao người ta chọn nguồn phóng xạ $\\alpha$ ($^{241}_{95}\\text{Am}$, chu kì bán rã $432$ năm) cho đầu báo khói ion hóa dân dụng?",
        opts3, ans3,
        "Tia $\\alpha$ ion hóa không khí cực mạnh tạo dòng ion nhỏ trong buồng đo (khi có khói vào, các hạt khói hấp phụ ion làm dòng giảm và kích hoạt chuông báo cháy), đồng thời đâm xuyên cực kém nên vỏ nhựa đã chắn an toàn.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Đầu báo khói ion hóa sử dụng đồng vị phóng xạ Americium-241",
        instruction=f"Dựa vào thông tin khoa học dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong nhiều tòa nhà và hộ gia đình, đầu báo khói ion hóa chứa một lượng siêu nhỏ (khoảng $0{{,}}3\\text{{ }}\\mu\\text{{g}}$) "
            f"đồng vị phóng xạ $^{{241}}_{{95}}\\text{{Am}}$ có độ phóng xạ khoảng $H = {fmt_tex(h_kbq, 0)}\\text{{ kBq}}$ và chu kì bán rã "
            f"$432$ năm. Các tia $\\alpha$ phát ra ion hóa không khí giữa hai bản cực tạo ra một dòng điện cỡ vài picoampe; khi khói xâm nhập "
            f"vào buồng ion hóa, dòng điện này bị sụt giảm khiến mạch điện tử phát tín hiệu báo cháy."
        ],
        mcq=[q1, q2, q3],
    )


# C19: Khí phóng xạ Radon-222 (table)
def g11_c19_radon222_indoor_air(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    t_half = 3.8  # days
    h0 = rng.choice([400.0, 640.0, 800.0])  # Bq/m^3
    rows = [
        ["$0$", f"${fmt_tex(h0, 0)}$"],
        ["$3{,}8$", f"${fmt_tex(h0 / 2.0, 0)}$"],
        ["$7{,}6$", f"${fmt_tex(h0 / 4.0, 0)}$"],
        ["$11{,}4$", f"${fmt_tex(h0 / 8.0, 0)}$"],
    ]
    t_3half = 11.4
    pct_decayed = 87.5

    tbl = make_table(
        "Kết quả đo nồng độ hoạt độ phóng xạ của mẫu khí $^{222}_{86}\\text{Rn}$ cô lập trong bình kín theo thời gian",
        ["Thời gian $t$ (ngày)", "Hoạt độ phóng xạ $H$ ($\\text{Bq/m}^3$)"],
        rows,
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, t_half, [7.6, 1.9, 11.4],
        lambda v: f"${fmt_tex(v, 1)}$ ngày",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ bảng số liệu đo đạc, chu kì bán rã $T$ của đồng vị khí phóng xạ $^{222}_{86}\\text{Rn}$ bằng bao nhiêu?",
        opts1, ans1,
        f"Sau $3{{,}}8$ ngày, hoạt độ phóng xạ giảm đi một nửa từ ${fmt_tex(h0, 0)}$ xuống ${fmt_tex(h0 / 2.0, 0)}\\text{{ Bq/m}}^3$, nên $T = 3{{,}}8$ ngày.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, pct_decayed, [12.5, 75.0, 93.75],
        lambda v: f"${fmt_tex(v, 1)}\\%$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Sau ${fmt_tex(t_3half, 1)}$ ngày kể từ thời điểm ban đầu, tỉ lệ phần trăm số hạt nhân $^{{222}}_{{86}}\\text{{Rn}}$ đã bị phân rã là bao nhiêu?",
        opts2, ans2,
        f"Ta có $t = 11{{,}}4 = 3T$. Số hạt nhân còn lại bằng $2^{{-3}} = 12{{,}}5\\%$, suy ra phần đã phân rã là $100\\% - 12{{,}}5\\% = 87{{,}}5\\%$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Tăng cường thông gió tự nhiên hoặc quạt hút khí cho tầng hầm và bịt kín các khe nứt nền móng.",
        [
            "Đóng kín hoàn toàn mọi cửa sổ và bật máy sưởi để làm khí Radon ngừng phân rã.",
            "Chiếu tia hồng ngoại vào tầng hầm để rút ngắn chu kì bán rã của Radon.",
            "Đặt nam châm lớn trong phòng để hút hết khí Radon trung hòa điện.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Biện pháp thực tế hiệu quả nhất để giảm nồng độ khí Radon tích tụ trong tầng hầm nhà ở là gì?",
        opts3, ans3,
        "Hằng số phóng xạ không phụ thuộc nhiệt độ hay áp suất; vì Radon là khí phóng xạ nặng thoát ra từ đất đá nên thông gió tốt và chống thấm khe nứt nền móng là biện pháp giảm nồng độ hiệu quả nhất.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Khảo sát khí phóng xạ tự nhiên Radon-222 trong không khí tầng hầm",
        instruction=f"Dựa vào thông tin và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Radon ($^{222}_{86}\\text{Rn}$) là chất khí phóng xạ không màu, không mùi sinh ra tự nhiên từ chuỗi phân rã Uranium trong đất đá. "
            "Khí này có thể tích tụ ở các tầng hầm kém thông gió và gây nguy cơ ung thư phổi nếu hít phải lâu dài."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C20: Chụp cắt lớp SPECT bằng Tc-99m (table)
def g11_c20_spect_tc99m_imaging(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    t_half_h = 6.0
    h0_mbq = rng.choice([400.0, 600.0, 800.0])
    h_12 = h0_mbq / 4.0
    h_18 = h0_mbq / 8.0
    t_wait = 12.0

    tbl = make_table(
        "Độ phóng xạ của liều dược chất phóng xạ $^{99\\text{m}}_{43}\\text{Tc}$ (phát tia $\\gamma$, $T = 6\\text{ giờ}$) tiêm cho bệnh nhân chụp SPECT",
        ["Thời gian sau khi tiêm (giờ)", "$0$", "$6$", "$12$", "$18$"],
        [["Độ phóng xạ $H$ ($\\text{MBq}$)", f"${fmt_tex(h0_mbq, 0)}$", f"${fmt_tex(h0_mbq / 2.0, 0)}$", f"${fmt_tex(h_12, 0)}$", f"${fmt_tex(h_18, 0)}$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, h_12, [h0_mbq / 2.0, h_18, h0_mbq],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ MBq}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Sau ${int(t_wait)}$ giờ kể từ lúc tiêm, độ phóng xạ của lượng $^{{99\\text{{m}}}}_{{43}}\\text{{Tc}}$ (bỏ qua đào thải sinh học) giảm xuống còn bao nhiêu?",
        opts1, ans1,
        f"Sau $12\\text{{ giờ}} = 2T$, độ phóng xạ giảm $2^2 = 4$ lần: $H = \\frac{{{fmt_tex(h0_mbq, 0)}}}{{4}} = {fmt_tex(h_12, 0)}\\text{{ MBq}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, 24.0, [12.0, 18.0, 30.0],
        lambda v: f"${fmt_tex(v, 0)}$ giờ",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Sau bao lâu kể từ lúc tiêm thì độ phóng xạ của mẫu $^{99\\text{m}}_{43}\\text{Tc}$ giảm đi $16$ lần so với ban đầu?",
        opts2, ans2,
        "Để $H = H_0 / 16 = H_0 / 2^4$ thì cần thời gian $t = 4T = 4 \\cdot 6 = 24$ giờ.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Chỉ phát tia $\\gamma$ đi xuyên ra ngoài cơ thể cho đầu dò ghi hình và có chu kì bán rã ngắn ($6\\text{ giờ}$) giúp giảm thiểu liều bức xạ cho bệnh nhân.",
        [
            "Phát tia $\\alpha$ mạnh để tiêu diệt ngay toàn bộ tế bào tại cơ quan chụp.",
            "Có chu kì bán rã hàng nghìn năm giúp lưu trữ dược chất lâu dài.",
            "Không phát ra bất kì bức xạ ion hóa nào trong quá trình chụp.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Ưu điểm nổi bật khiến $^{99\\text{m}}_{43}\\text{Tc}$ là đồng vị được dùng phổ biến nhất trong chẩn đoán hình ảnh y học hạt nhân SPECT là gì?",
        opts3, ans3,
        "Tia $\\gamma$ có năng lượng phù hợp để thoát khỏi cơ thể đến máy thu (ít gây tổn thương cục bộ như tia $\\alpha, \\beta$) và chu kì bán rã $6\\text{ giờ}$ vừa đủ thời gian chụp rồi nhanh chóng suy giảm an toàn.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Chẩn đoán hình ảnh y học hạt nhân SPECT với đồng vị Technetium-99m",
        instruction=f"Dựa vào thông tin và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Chụp cắt lớp phát xạ đơn photon (SPECT) là kĩ thuật y học hạt nhân hiện đại dùng đồng vị $^{99\\text{m}}_{43}\\text{Tc}$ "
            "tiêm vào cơ thể để theo dõi lưu lượng máu cơ tim, chức năng thận hoặc phát hiện sớm tổn thương xương."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C21: Địa chấn kế ghi dao động (SVG plot_shm_two_curves)
def g11_c21_seismograph_shm(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    amp_mm = rng.choice([4.0, 6.0, 8.0])
    period = rng.choice([0.4, 0.8])
    freq = 1.0 / period
    omega = 2.0 * 3.14 / period
    vmax_mms = omega * amp_mm
    amax_ms2 = (omega * omega) * (amp_mm / 1000.0)

    fname = f"p2-seismo-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_shm_two_curves(
            curves=[("Dao động mặt đất", amp_mm, period, 0.0)],
            t_max=period * 1.5, x_max=amp_mm + 2.0,
            t_step=period / 4.0, x_step=2.0,
            t_unit="s", x_unit="mm", t_decimals=2, x_decimals=0,
            out_path=str(asset_dir / fname),
            title="Giản đồ địa chấn ghi li độ rung mặt đất x(t)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, freq, [period, freq * 2.0, freq * 0.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ Hz}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ đồ thị địa chấn kế, tần số dao động $f$ của mặt đất trong giai đoạn ổn định bằng bao nhiêu?",
        opts1, ans1,
        f"Từ đồ thị đọc được chu kì $T = {fmt_tex(period, 2)}\\text{{ s}}$, suy ra tần số $f = \\frac{{1}}{{T}} = {fmt_tex(freq, 2)}\\text{{ Hz}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, vmax_mms, [vmax_mms * 0.5, vmax_mms * 2.0, amp_mm / period],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ mm/s}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Lấy $\\pi = 3{,}14$, tốc độ dao động cực đại của nền đất tại trạm đo xấp xỉ bằng bao nhiêu?",
        opts2, ans2,
        f"Biên độ $A = {fmt_tex(amp_mm, 0)}\\text{{ mm}}$, $\\omega = \\frac{{2\\pi}}{{T}} \\approx {fmt_tex(omega, 2)}\\text{{ rad/s}}$, "
        f"suy ra $v_{{\\max}} = \\omega A \\approx {fmt_tex(vmax_mms, 1)}\\text{{ mm/s}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, amax_ms2, [amax_ms2 * 10.0, amax_ms2 * 0.5, amax_ms2 * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ m/s}}^2$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Gia tốc cực đại của mặt đất (PGA – đại lượng quan trọng trong thiết kế công trình chống động đất) xấp xỉ bằng bao nhiêu?",
        opts3, ans3,
        f"Đổi $A = {fmt_tex(amp_mm / 1000.0, 3)}\\text{{ m}}$. Gia tốc cực đại: $a_{{\\max}} = \\omega^2 A \\approx {fmt_tex(amax_ms2, 2)}\\text{{ m/s}}^2$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Phân tích giản đồ địa chấn ghi dao động nền đất khi xảy ra dư chấn",
        instruction=f"Quan sát giản đồ địa chấn và thông tin dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Một trạm quan trắc địa chấn ghi lại dao động ngang gần điều hòa của mặt đất trong một đợt rung chấn nhỏ "
            "theo đồ thị li độ – thời gian $x(t)$ dưới đây."
        ],
        image=img_url,
        image_caption="Đồ thị $x(t)$ ghi nhận bởi địa chấn kế." if img_url else None,
        mcq=[q1, q2, q3],
    )


# C22: Đo gia tốc trọng trường g bằng con lắc đơn (table)
def g11_c22_pendulum_gravimeter(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    g_true = rng.choice([9.78, 9.80, 9.82])
    ls = [0.40, 0.60, 0.80, 1.00]
    rows = []
    for k, lm in enumerate(ls, start=1):
        t_val = 2.0 * math.pi * math.sqrt(lm / g_true)
        rows.append([str(k), f"${fmt_tex(lm, 2)}$", f"${fmt_tex(10.0 * t_val, 2)}$", f"${fmt_tex(t_val, 2)}$", f"${fmt_tex(t_val * t_val, 2)}$"])
    t_1m = 2.0 * math.pi * math.sqrt(1.0 / g_true)
    t_4m = 2.0 * t_1m

    tbl = make_table(
        "Bảng số liệu thí nghiệm đo gia tốc rơi tự do $g$ bằng con lắc đơn (mỗi lần đo thời gian $10$ dao động toàn phần)",
        ["Lần đo", "$\\ell$ ($\\text{m}$)", "$10T$ ($\\text{s}$)", "$T$ ($\\text{s}$)", "$T^2$ ($\\text{s}^2$)"],
        rows,
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, g_true, [g_true * 0.5, g_true + 0.6, g_true - 0.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ m/s}}^2$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ kết quả đo ở lần $4$ ($\\ell = 1{,}00\\text{ m}$), lấy $\\pi = 3{,}14$, giá trị gia tốc trọng trường $g$ xác định được bằng bao nhiêu?",
        opts1, ans1,
        f"Từ $T = 2\\pi\\sqrt{{\\frac{{\\ell}}{{g}}}} \\Rightarrow g = \\frac{{4\\pi^2 \\ell}}{{T^2}} \\approx {fmt_tex(g_true, 2)}\\text{{ m/s}}^2$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_4m, [t_1m * 4.0, t_1m * 1.41, t_1m],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ s}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Nếu tăng chiều dài dây treo lên $\\ell = 4{,}00\\text{ m}$ tại cùng vị trí trên thì chu kì dao động nhỏ của con lắc đơn bằng bao nhiêu?",
        opts2, ans2,
        f"Vì $T \\propto \\sqrt{{\\ell}}$, khi $\\ell$ tăng $4$ lần thì $T$ tăng $2$ lần: $T' = 2 \\cdot {fmt_tex(t_1m, 2)} = {fmt_tex(t_4m, 2)}\\text{{ s}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Giảm sai số tỉ đối của phép đo thời gian (như sai số phản xạ bấm đồng hồ) đi $10$ lần so với đo một chu kì đơn lẻ.",
        [
            "Làm tăng khối lượng hiệu dụng của quả nặng để giảm sức cản không khí.",
            "Loại bỏ hoàn toàn ảnh hưởng của biên độ góc lớn.",
            "Làm tăng tốc độ dao động của con lắc trong phòng thí nghiệm.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Trong thí nghiệm thực hành đo chu kì $T$ bằng đồng hồ bấm giây, vì sao học sinh nên đo thời gian của $10$ (hoặc $20$) dao động toàn phần rồi chia trung bình?",
        opts3, ans3,
        "Sai số bấm đồng hồ $\\Delta t$ hầu như không đổi, nên khi đo $N$ chu kì rồi chia cho $N$ thì sai số của một chu kì giảm đi $N$ lần: $\\Delta T = \\Delta t / N$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm thực hành đo gia tốc rơi tự do g bằng con lắc đơn",
        instruction=f"Dựa vào mô tả thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Một nhóm học sinh thực hiện bài thí nghiệm đo gia tốc rơi tự do $g$ tại phòng học bằng con lắc đơn dao động với góc lệch "
            "nhỏ ($\\alpha_0 < 10^\\circ$). Nhóm thay đổi chiều dài dây $\\ell$ và đo thời gian của $10$ dao động toàn phần."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C23: Phân tích đồ thị năng lượng dao động Wt(t) & Wd(t) (SVG plot_energy_time)
def g11_c23_spring_energy_graph(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    w_mj = rng.choice([40.0, 60.0, 80.0, 100.0])
    period = rng.choice([0.4, 0.8])
    m_kg = 0.2
    vmax = math.sqrt(2.0 * (w_mj * 1e-3) / m_kg)
    t_cross = period / 8.0

    fname = f"p2-en-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_energy_time(
            w_max=w_mj, period=period, mode="both", symbolic_ticks=False,
            t_decimals=2, w_decimals=0, out_path=str(asset_dir / fname),
            title="Đồ thị biến thiên thế năng Wt và động năng Wđ theo thời gian",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, period / 2.0, [period, period / 4.0, period * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ s}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ đồ thị, chu kì biến thiên của động năng và thế năng bằng bao nhiêu?",
        opts1, ans1,
        f"Chu kì dao động của vật là $T = {fmt_tex(period, 2)}\\text{{ s}}$, còn thế năng và động năng lặp lại giá trị sau mỗi $T' = T/2 = {fmt_tex(period / 2.0, 2)}\\text{{ s}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, vmax, [vmax * 0.5, vmax * 2.0, vmax * vmax],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ m/s}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Biết vật nặng của con lắc lò xo có khối lượng $m = 200\\text{ g}$, tốc độ cực đại của vật khi qua vị trí cân bằng bằng bao nhiêu?",
        opts2, ans2,
        f"Động năng cực đại bằng cơ năng $W = {fmt_tex(w_mj, 0)}\\text{{ mJ}} = {fmt_tex(w_mj * 1e-3, 3)}\\text{{ J}}$. "
        f"Suy ra $v_{{\\max}} = \\sqrt{{\\frac{{2W}}{{m}}}} = \\sqrt{{\\frac{{2 \\cdot {fmt_tex(w_mj * 1e-3, 3)}}}{{0{{,}}2}}}} \\approx {fmt_tex(vmax, 2)}\\text{{ m/s}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, t_cross, [period / 4.0, period / 2.0, period / 6.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ s}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Thời điểm đầu tiên (sau $t = 0$) mà hai đường cong động năng và thế năng cắt nhau ($W_\\text{đ} = W_t$) là khi nào?",
        opts3, ans3,
        f"Tại $t = 0$, $W_t$ cực đại và $W_\\text{{đ}} = 0$; tại $t = T/4$, $W_t = 0$ và $W_\\text{{đ}}$ cực đại. "
        f"Hai đường cong cắt nhau lần đầu tại $t = T/8 = {fmt_tex(t_cross, 2)}\\text{{ s}}$ (ứng với $W_t = W_\\text{{đ}} = W/2$).",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Sự chuyển hóa động năng – thế năng của con lắc lò xo qua đồ thị năng lượng",
        instruction=f"Quan sát đồ thị năng lượng dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Một con lắc lò xo dao động điều hòa không ma sát có đồ thị biểu diễn sự phụ thuộc của thế năng $W_t$ (nét liền) "
            "và động năng $W_\\text{đ}$ (nét đứt) theo thời gian $t$ như hình vẽ."
        ],
        image=img_url,
        image_caption="Đồ thị $W_t(t)$ và $W_\\text{đ}(t)$ của con lắc lò xo." if img_url else None,
        mcq=[q1, q2, q3],
    )


# C24: Định vị thủy âm Sonar (no table)
def g11_c24_ultrasonic_sonar_wave(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    v_sea = 1500.0  # m/s
    f_khz = rng.choice([30.0, 50.0, 75.0])
    lam_cm = (v_sea / (f_khz * 1000.0)) * 100.0
    dt_s = rng.choice([0.8, 1.2, 1.6, 2.4])
    depth_m = 0.5 * v_sea * dt_s

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, depth_m, [depth_m * 2.0, depth_m * 0.5, v_sea / dt_s],
        lambda v: f"${fmt_int_tex(int(round(v)))}\\text{{ m}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Tàu khảo sát nhận lại xung siêu âm phản xạ từ đáy biển sau $\\Delta t = {fmt_tex(dt_s, 1)}\\text{{ s}}$ kể từ lúc phát. Độ sâu đáy biển tại vị trí đó là bao nhiêu?",
        opts1, ans1,
        f"Sóng truyền đi và phản xạ về hết quãng đường $2h = v\\Delta t \\Rightarrow h = \\frac{{v\\Delta t}}{{2}} = \\frac{{1500 \\cdot {fmt_tex(dt_s, 1)}}}{{2}} = {fmt_int_tex(int(round(depth_m)))}\\text{{ m}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, lam_cm, [lam_cm * 0.5, lam_cm * 2.0, lam_cm * 10.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ cm}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Bước sóng của chùm siêu âm tần số $f = {fmt_tex(f_khz, 0)}\\text{{ kHz}}$ truyền trong nước biển bằng bao nhiêu?",
        opts2, ans2,
        f"Bước sóng trong nước biển: $\\lambda = \\frac{{v}}{{f}} = \\frac{{1500}}{{{fmt_tex(f_khz, 0)}\\times 10^3}} = {fmt_tex(lam_cm / 100.0, 3)}\\text{{ m}} = {fmt_tex(lam_cm, 1)}\\text{{ cm}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Sóng siêu âm là sóng cơ dọc có tần số lớn hơn $20\\text{ kHz}$, truyền tốt trong nước biển và phản xạ rõ rệt trên đáy biển.",
        [
            "Sóng siêu âm là sóng điện từ nên truyền trong nước biển với tốc độ $3\\times 10^8\\text{ m/s}$.",
            "Sóng siêu âm là sóng ngang chỉ truyền được trên mặt thoáng của nước biển.",
            "Sóng siêu âm có tần số nhỏ hơn $16\\text{ Hz}$ nên cá heo không nghe thấy.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Phát biểu nào sau đây mô tả đúng bản chất vật lí của sóng dùng trong thiết bị Sonar đo độ sâu?",
        opts3, ans3,
        "Siêu âm là sóng cơ dọc có tần số $f > 20\\text{ kHz}$; sóng điện từ bị nước biển mặn hấp thụ rất mạnh nên dưới nước phải dùng sóng cơ siêu âm (Sonar).",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hệ thống định vị thủy âm (Sonar) đo độ sâu đại dương bằng sóng siêu âm",
        instruction=f"Dựa vào thông tin khoa học dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Tàu nghiên cứu hải dương học sử dụng hệ thống Sonar phát thẳng đứng xuống đáy biển các xung siêu âm tần số "
            f"$f = {fmt_tex(f_khz, 0)}\\text{{ kHz}}$. Trong môi trường nước biển tại vùng khảo sát, tốc độ truyền sóng âm là "
            f"$v = 1500\\text{{ m/s}}$. Thời gian từ lúc phát xung đến khi thu lại xung phản xạ giúp xác định chính xác địa hình đáy biển."
        ],
        mcq=[q1, q2, q3],
    )


# C25: Thí nghiệm Melde sóng dừng trên dây (SVG plot_standing_wave)
def g11_c25_standing_wave_melde(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_loops = rng.choice([3, 4, 5])
    half_lam = rng.choice([20.0, 25.0])  # cm
    length_cm = n_loops * half_lam
    lam_m = (2.0 * half_lam) / 100.0
    freq = 50.0
    v_ms = lam_m * freq
    f_next = freq * (n_loops + 1) / n_loops

    fname = f"p2-melde-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_standing_wave(
            n_loops=n_loops, length_cm=length_cm, mode="fixed_fixed",
            out_path=str(asset_dir / fname),
            title="Sóng dừng trên dây trong thí nghiệm Melde",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, lam_m * 100.0, [half_lam, length_cm, half_lam / 2.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ cm}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Quan sát hình ảnh sóng dừng trên dây dài $\\ell$ hai đầu cố định, bước sóng $\\lambda$ của sóng trên dây bằng bao nhiêu?",
        opts1, ans1,
        f"Trên dây có $k = {n_loops}$ bụng sóng nên $\\ell = {n_loops}\\frac{{\\lambda}}{{2}} \\Rightarrow \\lambda = \\frac{{2\\ell}}{{{n_loops}}} = {fmt_tex(lam_m * 100.0, 0)}\\text{{ cm}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, v_ms, [v_ms * 0.5, v_ms * 2.0, v_ms / n_loops],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ m/s}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Biết cần rung tạo sóng với tần số $f = {int(freq)}\\text{{ Hz}}$, tốc độ truyền sóng $v$ trên dây là bao nhiêu?",
        opts2, ans2,
        f"Tốc độ truyền sóng: $v = \\lambda f = {fmt_tex(lam_m, 2)} \\cdot {int(freq)} = {fmt_tex(v_ms, 0)}\\text{{ m/s}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, f_next, [freq * (n_loops - 1) / n_loops, freq + 10.0, freq * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ Hz}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        f"Giữ nguyên chiều dài dây và lực căng dây (tốc độ $v$ không đổi), muốn số bụng sóng tăng thêm $1$ (thành ${n_loops + 1}$ bụng) thì cần tăng tần số nguồn rung lên bao nhiêu?",
        opts3, ans3,
        f"Vì $f_k = k\\frac{{v}}{{2\\ell}}$ tỉ lệ thuận với số bụng $k$, nên $f' = \\frac{{{n_loops + 1}}}{{{n_loops}}} f = {fmt_tex(f_next, 1)}\\text{{ Hz}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm Melde đo tốc độ truyền sóng trên dây bằng sóng dừng",
        instruction=f"Quan sát hình ảnh sóng dừng và thông tin dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong thí nghiệm Melde, một sợi dây đàn hồi dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$ được gắn một đầu vào cần rung "
            f"tần số $f = {int(freq)}\\text{{ Hz}}$, đầu kia vắt qua ròng rọc treo quả nặng để giữ lực căng không đổi (coi hai đầu là hai nút sóng)."
        ],
        image=img_url,
        image_caption=f"Hình ảnh sóng dừng với ${n_loops}$ bụng sóng trên dây dài $\\ell = {fmt_tex(length_cm, 0)}\\text{{ cm}}$." if img_url else None,
        mcq=[q1, q2, q3],
    )


# C26: Lọc bụi tĩnh điện nhà máy (no table)
def g11_c26_electrostatic_precipitator(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    u_kv = rng.choice([40.0, 50.0, 60.0])
    d_cm = rng.choice([10.0, 20.0])
    e_kvm = u_kv / (d_cm / 100.0)  # kV/m
    e_vm = e_kvm * 1000.0
    n_elec = rng.choice([500, 1000, 2000])
    q_c = n_elec * E_CHARGE
    f_n = q_c * e_vm  # N
    f_1e11 = f_n * 1e11  # in 10^-11 N

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, e_kvm, [e_kvm * 0.1, e_kvm * 2.0, u_kv],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ kV/m}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Coi điện trường giữa hai bản điện cực phẳng cách nhau $d = {fmt_tex(d_cm, 0)}\\text{{ cm}}$ đặt dưới hiệu điện thế $U = {fmt_tex(u_kv, 0)}\\text{{ kV}}$ là điện trường đều. Độ lớn cường độ điện trường bằng bao nhiêu?",
        opts1, ans1,
        f"Cường độ điện trường: $E = \\frac{{U}}{{d}} = \\frac{{{fmt_tex(u_kv, 0)}\\text{{ kV}}}}{{{fmt_tex(d_cm / 100.0, 2)}\\text{{ m}}}} = {fmt_tex(e_kvm, 0)}\\text{{ kV/m}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, f_1e11, [f_1e11 * 0.5, f_1e11 * 2.0, f_1e11 * 10.0],
        lambda v: f"${fmt_tex(v, 2)}\\times 10^{{-11}}\\text{{ N}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Một hạt bụi tro bay vào vùng lọc bị nhiễm điện âm gồm ${n_elec}$ electron thừa ($|e| = 1{{,}}6\\times 10^{{-19}}\\text{{ C}}$). Độ lớn lực điện trường tác dụng lên hạt bụi bằng bao nhiêu?",
        opts2, ans2,
        f"Điện tích hạt bụi $|q| = {n_elec} \\cdot 1{{,}}6\\times 10^{{-19}} = {fmt_tex(q_c * 1e16, 1)}\\times 10^{{-16}}\\text{{ C}}$. "
        f"Lực điện: $F = |q|E = {fmt_tex(f_1e11, 2)}\\times 10^{{-11}}\\text{{ N}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Hạt bụi mang điện âm bị lực điện kéo ngược chiều đường sức về phía bản cực thu bụi tích điện dương.",
        [
            "Hạt bụi mang điện âm bị lực điện đẩy cùng chiều đường sức về phía bản cực âm.",
            "Lực từ của khí thải giữ hạt bụi lơ lửng mãi ở giữa ống khói.",
            "Điện trường đều làm hạt bụi bốc hơi hoàn toàn thành khí sạch.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Cơ chế giúp hệ thống lọc bụi tĩnh điện tách sạch tới $99\\%$ bụi mịn khỏi luồng khí thải công nghiệp là gì?",
        opts3, ans3,
        "Bụi đi qua vùng phóng điện vầng quang bị nhiễm điện âm, sau đó đi vào điện trường mạnh sẽ chịu lực $\\vec{F} = q\\vec{E}$ ngược chiều $\\vec{E}$ kéo dạt bám chặt vào tấm bản cực dương rồi được rũ xuống phễu thu.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hệ thống lọc bụi tĩnh điện xử lí khí thải nhà máy công nghiệp",
        instruction=f"Dựa vào mô tả kĩ thuật dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Các nhà máy nhiệt điện và xi măng hiện đại lắp đặt thiết bị lọc bụi tĩnh điện trong ống khói để bảo vệ môi trường. "
            f"Luồng khí thải mang bụi mịn trước tiên được ion hóa làm hạt bụi tích điện âm, sau đó đi qua hệ bản cực phẳng đặt cách nhau "
            f"$d = {fmt_tex(d_cm, 0)}\\text{{ cm}}$ với hiệu điện thế cao áp $U = {fmt_tex(u_kv, 0)}\\text{{ kV}}$."
        ],
        mcq=[q1, q2, q3],
    )


# C27: Máy in phun tĩnh điện (no table)
def g11_c27_inkjet_printer_deflection(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Ink droplet mass m, charge q, enters horizontal plates L, speed v0, field E -> a = qE/m, t = L/v0, y = 0.5*a*t^2
    v0 = rng.choice([20.0, 25.0])  # m/s
    l_cm = 2.0  # 0.02 m -> t = 1 ms or 0.8 ms
    t_ms = (l_cm / 100.0) / v0 * 1000.0
    m_ng = 1.0e-10  # 1e-10 kg (0.1 ug)
    q_pc = rng.choice([1.0, 2.0])  # 1e-12 C
    e_field = rng.choice([1.0e5, 2.0e5])  # V/m -> a = qE/m = 1000 or 2000 or 4000 m/s^2
    a_y = (q_pc * 1e-12) * e_field / m_ng
    t_s = t_ms * 1e-3
    y_mm = 0.5 * a_y * t_s * t_s * 1000.0

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, t_ms, [t_ms * 2.0, t_ms * 0.5, t_ms * 10.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ ms}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Thời gian giọt mực chuyển động hết chiều dài $L = {fmt_tex(l_cm, 1)}\\text{{ cm}}$ của hai bản lái tia bằng bao nhiêu?",
        opts1, ans1,
        f"Theo phương ngang không có lực điện nên $v_x = v_0$ không đổi: $t = \\frac{{L}}{{v_0}} = \\frac{{0{{,}}02}}{{{fmt_tex(v0, 0)}}} = {fmt_tex(t_ms, 2)}\\text{{ ms}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, a_y, [a_y * 0.5, a_y * 2.0, a_y * 0.1],
        lambda v: f"${fmt_int_tex(int(round(v)))}\\text{{ m/s}}^2$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Bỏ qua trọng lực rất nhỏ so với lực điện, độ lớn gia tốc theo phương thẳng đứng $a_y$ của giọt mực trong điện trường $E = {fmt_tex(e_field / 1e5, 0)}\\times 10^5\\text{{ V/m}}$ bằng bao nhiêu?",
        opts2, ans2,
        f"Gia tốc do lực điện: $a_y = \\frac{{|q|E}}{{m}} = \\frac{{{fmt_tex(q_pc, 0)}\\times 10^{{-12}} \\cdot {fmt_tex(e_field / 1e5, 0)}\\times 10^5}}{{10^{{-10}}}} = {fmt_int_tex(int(round(a_y)))}\\text{{ m/s}}^2$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, y_mm, [y_mm * 2.0, y_mm * 0.5, y_mm * 4.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mm}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Độ lệch theo phương thẳng đứng $y$ của giọt mực ngay khi vừa ra khỏi hai bản lái tia là bao nhiêu?",
        opts3, ans3,
        f"Giọt mực chuyển động như vật ném ngang trong điện trường đều: $y = \\frac{{1}}{{2}} a_y t^2 = \\frac{{1}}{{2}} \\cdot {int(round(a_y))} \\cdot ({fmt_tex(t_ms, 2)}\\times 10^{{-3}})^2 = {fmt_tex(y_mm, 2)}\\text{{ mm}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Điều khiển giọt mực trong máy in phun tĩnh điện bằng điện trường đều",
        instruction=f"Dựa vào mô tả nguyên lí máy in phun tĩnh điện dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong máy in phun công nghiệp tốc độ cao, các giọt mực siêu nhỏ khối lượng $m = 10^{{-10}}\\text{{ kg}}$ được tích điện "
            f"$|q| = {fmt_tex(q_pc, 0)}\\text{{ pC}}$ rồi bắn theo phương ngang với tốc độ $v_0 = {fmt_tex(v0, 0)}\\text{{ m/s}}$ đi vào giữa "
            f"hai bản kim loại lái tia dài $L = {fmt_tex(l_cm, 1)}\\text{{ cm}}$ có điện trường đều hướng thẳng đứng "
            f"$E = {fmt_tex(e_field / 1e5, 0)}\\times 10^5\\text{{ V/m}}$. Bằng cách thay đổi điện tích $q$ của từng giọt, máy in điều khiển "
            f"chính xác vị trí giọt mực rơi trên giấy."
        ],
        mcq=[q1, q2, q3],
    )


# C28: Hệ thống pin mặt trời áp mái DC (table)
def g11_c28_solar_pv_dc_microgrid(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    area = rng.choice([20.0, 25.0, 30.0])  # m^2
    eff = 0.20
    # 3 time slots of 2h each: 500, 900, 600 W/m^2
    irrs = [500.0, 900.0, 600.0]
    p_peak_kw = area * irrs[1] * eff / 1000.0
    e_day_kwh = sum((area * ir * eff / 1000.0) * 2.0 for ir in irrs)
    price = 2500
    save_month_k = e_day_kwh * 30.0 * price / 1000.0  # thousand VND

    tbl = make_table(
        f"Cường độ bức xạ Mặt Trời trung bình trên giàn pin áp mái (diện tích $S = {fmt_tex(area, 0)}\\text{{ m}}^2$, hiệu suất quang điện $H = 20\\%$)",
        ["Khung giờ", "08:00 – 10:00", "10:00 – 12:00", "12:00 – 14:00"],
        [["Cường độ bức xạ ($\\text{W/m}^2$)", "$500$", "$900$", "$600$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, p_peak_kw, [p_peak_kw / eff, p_peak_kw * 0.5, p_peak_kw * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kW}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Công suất phát điện cực đại của giàn pin mặt trời trong khung giờ nắng đỉnh điểm 10:00 – 12:00 là bao nhiêu?",
        opts1, ans1,
        f"Công suất điện phát ra: $\\mathcal{{P}} = H \\cdot I \\cdot S = 0{{,}}20 \\cdot 900 \\cdot {fmt_tex(area, 0)} = {fmt_tex(p_peak_kw, 1)}\\text{{ kW}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, e_day_kwh, [e_day_kwh * 0.5, e_day_kwh * 2.0, p_peak_kw * 6.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kWh}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Tổng điện năng giàn pin tạo ra trong $6$ giờ nắng chính (từ 08:00 đến 14:00) theo bảng trên là bao nhiêu?",
        opts2, ans2,
        f"Tổng điện năng: $A = 0{{,}}20 \\cdot {fmt_tex(area, 0)} \\cdot 2 \\cdot (0{{,}}5 + 0{{,}}9 + 0{{,}}6) = {fmt_tex(e_day_kwh, 1)}\\text{{ kWh}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, save_month_k, [save_month_k * 0.5, save_month_k * 2.0, e_day_kwh * 30.0],
        lambda v: f"${fmt_int_tex(int(round(v)))}$ nghìn đồng",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Với giá điện sinh hoạt bình quân $2\\,500\\text{ đồng/kWh}$, số tiền điện gia đình tiết kiệm được trong $30$ ngày nắng tương tự (chỉ tính khung 08:00 – 14:00) là bao nhiêu?",
        opts3, ans3,
        f"Điện năng $30$ ngày: ${fmt_tex(e_day_kwh * 30, 0)}\\text{{ kWh}}$. Số tiền tiết kiệm: ${fmt_tex(e_day_kwh * 30, 0)} \\cdot 2{{,}}5 = {fmt_int_tex(int(round(save_month_k)))}$ nghìn đồng.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hệ thống điện mặt trời áp mái và tính toán sản lượng điện năng",
        instruction=f"Dựa vào thông tin và bảng cường độ bức xạ dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Các tấm pin quang điện silicon biến đổi trực tiếp quang năng của ánh sáng Mặt Trời thành dòng điện một chiều, "
            "sau đó qua bộ biến tần (inverter) hòa vào mạng điện hộ gia đình hoặc nạp vào hệ thống pin lưu trữ."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C29: Ắc quy khởi động ô tô (SVG plot_dc_circuit series)
def g11_c29_car_battery_starter(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    emf = 12.0
    r_int = rng.choice([0.02, 0.03, 0.04])
    r_motor = rng.choice([0.06, 0.09, 0.08])
    # Pick clean pair:
    r_int, r_motor = rng.choice([(0.02, 0.08), (0.02, 0.10), (0.03, 0.09), (0.04, 0.08)])
    i_start = emf / (r_int + r_motor)
    u_term = emf - i_start * r_int
    p_motor = u_term * i_start

    fname = f"p2-carbat-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="series",
            params={
                "source": f"E = 12 V, r = {fmt_vn(r_int, 2)} Ω",
                "R1": f"R_đề = {fmt_vn(r_motor, 2)} Ω",
                "R2": "Cáp nối (≈0)",
            },
            out_path=str(asset_dir / fname),
            title="Sơ đồ tương đương mạch ắc quy khởi động động cơ ô tô",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, i_start, [emf / r_motor, emf / r_int, i_start * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ A}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Khi vặn chìa khóa đề máy (coi điện trở tương đương của mô-tơ khởi động là $R_{{\\text{{đề}}}} = {fmt_tex(r_motor, 2)}\\text{{ }}\\Omega$), cường độ dòng điện phóng ra từ ắc quy là bao nhiêu?",
        opts1, ans1,
        f"Áp dụng định luật Ohm toàn mạch: $I = \\frac{{\\mathscr{{E}}}}{{R_{{\\text{{đề}}}} + r}} = \\frac{{12}}{{{fmt_tex(r_motor, 2)} + {fmt_tex(r_int, 2)}}} = {fmt_tex(i_start, 0)}\\text{{ A}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, u_term, [emf, i_start * r_int, u_term - 1.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ V}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Tại thời điểm khởi động động cơ, hiệu điện thế đo được giữa hai cọc bình ắc quy sụt xuống còn bao nhiêu?",
        opts2, ans2,
        f"Hiệu điện thế hai cực ắc quy: $U_N = \\mathscr{{E}} - Ir = 12 - {fmt_tex(i_start, 0)} \\cdot {fmt_tex(r_int, 2)} = {fmt_tex(u_term, 1)}\\text{{ V}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, p_motor, [emf * i_start, i_start * i_start * r_int, p_motor * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ W}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Công suất điện mà ắc quy cung cấp cho mạch ngoài (mô-tơ khởi động) trong lúc đề máy bằng bao nhiêu?",
        opts3, ans3,
        f"Công suất mạch ngoài: $\\mathcal{{P}}_N = U_N I = {fmt_tex(u_term, 1)} \\cdot {fmt_tex(i_start, 0)} = {fmt_tex(p_motor, 0)}\\text{{ W}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Ắc quy khởi động ô tô và hiện tượng sụt áp khi phóng dòng lớn",
        instruction=f"Quan sát sơ đồ tương đương và thông tin dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Bình ắc quy chì của ô tô có suất điện động $\\mathscr{{E}} = 12\\text{{ V}}$ và điện trở trong rất nhỏ "
            f"$r = {fmt_tex(r_int, 2)}\\text{{ }}\\Omega$ để có thể phóng dòng điện cực lớn quay mô-tơ khởi động động cơ. "
            f"Khi đề máy, ta thường thấy đèn pha ô tô tối đi thoáng chốc do hiệu điện thế hai cực ắc quy bị sụt giảm."
        ],
        image=img_url,
        image_caption="Sơ đồ tương đương mạch ắc quy khởi động ô tô." if img_url else None,
        mcq=[q1, q2, q3],
    )


# C30: Aptomat bảo vệ quá tải mạng điện 220V (table)
def g11_c30_home_circuit_breaker(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    u_grid = 220.0
    p_kettle = rng.choice([1540, 1760])  # exact multiples of 220 -> 7 A or 8 A
    p_cooker = 660   # 3 A
    p_fridge = 220   # 1 A
    p_iron = 1100    # 5 A
    i_kettle = p_kettle / u_grid
    p_tot = p_kettle + p_cooker + p_fridge + p_iron
    i_tot = p_tot / u_grid  # 16 A or 17 A
    breaker_a = 15

    tbl = make_table(
        "Các thiết bị nhà bếp mắc song song vào ổ cắm chung nhánh mạng điện $220\\text{ V}$ (bảo vệ bằng aptomat $15\\text{ A}$)",
        ["Thiết bị", "Ấm siêu tốc", "Nồi cơm điện", "Tủ lạnh", "Bàn ủi (bàn là)"],
        [["Công suất định mức ($\\text{W}$)", f"${p_kettle}$", f"${p_cooker}$", f"${p_fridge}$", f"${p_iron}$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, i_kettle, [i_kettle * 0.5, i_kettle + 3.0, i_kettle * 2.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ A}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Khi ấm siêu tốc hoạt động đúng định mức ở hiệu điện thế $220\\text{ V}$, cường độ dòng điện chạy qua ấm là bao nhiêu?",
        opts1, ans1,
        f"Dòng điện qua ấm siêu tốc: $I = \\frac{{\\mathcal{{P}}}}{{U}} = \\frac{{{p_kettle}}}{{220}} = {fmt_tex(i_kettle, 0)}\\text{{ A}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, i_tot, [i_tot - 5.0, i_tot + 4.0, i_tot - 3.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ A}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Nếu bật đồng thời cả $4$ thiết bị trên cùng lúc, tổng cường độ dòng điện chạy qua aptomat nhánh bằng bao nhiêu?",
        opts2, ans2,
        f"Các thiết bị mắc song song nên tổng công suất $\\mathcal{{P}} = {p_tot}\\text{{ W}}$, suy ra $I_{{\\text{{tổng}}}} = \\frac{{{p_tot}}}{{220}} = {fmt_tex(i_tot, 0)}\\text{{ A}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        f"Aptomat $15\\text{{ A}}$ tự động ngắt mạch vì tổng dòng điện (${int(i_tot)}\\text{{ A}}$) vượt quá dòng định mức cho phép.",
        [
            "Các thiết bị vẫn chạy bình thường vì hiệu điện thế nguồn $220\\text{ V}$ không thay đổi.",
            "Cường độ dòng điện qua từng thiết bị tự động giảm đi một nửa để không quá tải.",
            "Tổng điện trở của nhánh mạch tăng mạnh làm dòng điện giảm về $0$.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Điều gì sẽ xảy ra khi bật đồng thời cả $4$ thiết bị trên cùng nhánh aptomat $15\\text{ A}$?",
        opts3, ans3,
        f"Vì $I_{{\\text{{tổng}}}} = {int(i_tot)}\\text{{ A}} > I_{{\\text{{aptomat}}}} = 15\\text{{ A}}$, aptomat sẽ tác động ngắt mạch tự động để bảo vệ dây dẫn khỏi quá nhiệt và chập cháy.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="An toàn điện gia đình và tính toán chọn aptomat bảo vệ quá tải",
        instruction=f"Dựa vào thông tin và bảng công suất thiết bị dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong mạng điện dân dụng $220\\text{ V}$, tất cả các thiết bị điện được mắc song song để hoạt động độc lập ở đúng "
            "hiệu điện thế định mức. Mỗi nhánh mạch đều lắp aptomat (cầu dao tự động) nhằm ngắt mạch kịp thời khi xảy ra quá tải hoặc ngắn mạch."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


PART2_CLUSTERS_B: List[Tuple[str, str, bool, Callable[..., Dict[str, Any]]]] = [
    ("g11_c16_diving_bell_pressure", "applied_gas", True, g11_c16_diving_bell_pressure),
    ("g11_c17_mercury_tube_boyle", "applied_gas", True, g11_c17_mercury_tube_boyle),
    ("g11_c18_am241_smoke_detector", "applied_nuc", False, g11_c18_am241_smoke_detector),
    ("g11_c19_radon222_indoor_air", "applied_nuc", True, g11_c19_radon222_indoor_air),
    ("g11_c20_spect_tc99m_imaging", "applied_nuc", True, g11_c20_spect_tc99m_imaging),
    ("g11_c21_seismograph_shm", "oscillation", False, g11_c21_seismograph_shm),
    ("g11_c22_pendulum_gravimeter", "oscillation", True, g11_c22_pendulum_gravimeter),
    ("g11_c23_spring_energy_graph", "oscillation", False, g11_c23_spring_energy_graph),
    ("g11_c24_ultrasonic_sonar_wave", "waves", False, g11_c24_ultrasonic_sonar_wave),
    ("g11_c25_standing_wave_melde", "waves", False, g11_c25_standing_wave_melde),
    ("g11_c26_electrostatic_precipitator", "electric_field", False, g11_c26_electrostatic_precipitator),
    ("g11_c27_inkjet_printer_deflection", "electric_field", False, g11_c27_inkjet_printer_deflection),
    ("g11_c28_solar_pv_dc_microgrid", "dc_circuits", True, g11_c28_solar_pv_dc_microgrid),
    ("g11_c29_car_battery_starter", "dc_circuits", False, g11_c29_car_battery_starter),
    ("g11_c30_home_circuit_breaker", "dc_circuits", True, g11_c30_home_circuit_breaker),
]
