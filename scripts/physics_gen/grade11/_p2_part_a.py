"""Grade 11 & Applied Physics - Part II Context Clusters C01..C15 (45 MCQs)."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from ..utils import (
    C_LIGHT,
    C_WATER,
    E_CHARGE,
    M_ELECTRON,
    build_part2_cluster,
    build_part2_mcq,
    fmt_int_tex,
    fmt_sci_tex,
    fmt_tex,
    make_numeric_mcq_options,
    make_table,
    make_text_mcq_options,
)


def _mcq_ids(exam_id: str, start_num: int) -> List[Tuple[str, int]]:
    return [(f"{exam_id}-p2-q{start_num + i}", start_num + i) for i in range(3)]


# C01: Thí nghiệm Young đo bước sóng laser (table)
def g11_c01_young_laser_lab(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    a_mm = rng.choice([0.8, 1.0])
    lam_um = rng.choice([0.52, 0.60, 0.64])
    ds = [1.0, 1.5, 2.0, 2.5]
    rows = []
    for idx, d_m in enumerate(ds, start=1):
        i_mm = lam_um * d_m / a_mm
        rows.append([str(idx), f"${fmt_tex(d_m, 1)}$", f"${fmt_tex(5.0 * i_mm, 2)}$", f"${fmt_tex(i_mm, 2)}$"])
    i_at_2 = lam_um * 2.0 / a_mm
    lam_nm = lam_um * 1000.0
    x_b4 = 4.0 * i_at_2

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, i_at_2, [i_at_2 * 5.0, i_at_2 * 0.5, i_at_2 * 1.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mm}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Theo bảng số liệu thực nghiệm, khi đặt màn ở khoảng cách $D = 2{,}0\\text{ m}$ thì khoảng vân đo được là bao nhiêu?",
        opts1, ans1,
        f"Đọc trực tiếp dòng $3$ ($D = 2{{,}}0\\text{{ m}}$): khoảng cách $5$ khoảng vân là ${fmt_tex(5 * i_at_2, 2)}\\text{{ mm}}$, suy ra $i = {fmt_tex(i_at_2, 2)}\\text{{ mm}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, lam_nm, [lam_nm * 0.5, lam_nm * 1.25, lam_nm * 0.8],
        lambda v: f"${int(round(v))}\\text{{ nm}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Giá trị bước sóng $\\lambda$ của chùm tia laser dùng trong thí nghiệm là bao nhiêu?",
        opts2, ans2,
        f"Từ $i = \\frac{{\\lambda D}}{{a}} \\Rightarrow \\lambda = \\frac{{i a}}{{D}} = \\frac{{{fmt_tex(i_at_2, 2)} \\cdot {fmt_tex(a_mm, 1)}}}{{2{{,}}0}} = {fmt_tex(lam_um, 2)}\\text{{ }}\\mu\\text{{m}} = {int(round(lam_nm))}\\text{{ nm}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, x_b4, [3.0 * i_at_2, 3.5 * i_at_2, 5.0 * i_at_2],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mm}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Tại vị trí đặt màn $D = 2{,}0\\text{ m}$, vân sáng bậc $4$ cách vân sáng trung tâm một khoảng bằng bao nhiêu?",
        opts3, ans3,
        f"Vân sáng bậc $4$ có tọa độ $x_{{s4}} = 4i = 4 \\cdot {fmt_tex(i_at_2, 2)} = {fmt_tex(x_b4, 2)}\\text{{ mm}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm giao thoa khe Young đo bước sóng ánh sáng laser",
        instruction=f"Dựa vào mô tả thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong phòng thí nghiệm Vật lí 11, học sinh sử dụng nguồn laser đơn sắc chiếu vào tấm khe Young có khoảng cách giữa hai khe "
            f"$a = {fmt_tex(a_mm, 1)}\\text{{ mm}}$. Học sinh thay đổi khoảng cách $D$ từ hai khe tới màn quan sát, đo bề rộng $L = 5i$ "
            f"giữa $6$ vân sáng liên tiếp để giảm sai số và lập bảng kết quả sau."
        ],
        tables=[make_table(
            "Bảng kết quả đo khoảng vân giao thoa theo khoảng cách màn D",
            ["Lần đo", "$D$ ($\\text{m}$)", "Bề rộng $5i$ ($\\text{mm}$)", "Khoảng vân $i$ ($\\text{mm}$)"],
            rows,
        )],
        mcq=[q1, q2, q3],
    )


# C02: Vệ tinh VINASAT (table)
def g11_c02_vinasat_telemetry(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    h_km = 36000
    f_c_ghz = rng.choice([4.0, 6.0])
    f_ku_ghz = rng.choice([12.0, 15.0])
    lam_c_cm = (C_LIGHT / (f_c_ghz * 1e9)) * 100.0
    lam_ku_cm = (C_LIGHT / (f_ku_ghz * 1e9)) * 100.0
    t_roundtrip_ms = (2.0 * h_km * 1000.0 / C_LIGHT) * 1000.0  # 240 ms

    tbl = make_table(
        "Thông số các băng tần viễn thông của vệ tinh địa tĩnh VINASAT",
        ["Băng tần", "Tần số tiêu biểu ($\\text{GHz}$)", "Độ cao quỹ đạo ($\\text{km}$)", "Ứng dụng chính"],
        [
            ["Băng C", f"${fmt_tex(f_c_ghz, 1)}$", f"${fmt_int_tex(h_km)}$", "Truyền hình, chống suy hao mưa tốt"],
            ["Băng Ku", f"${fmt_tex(f_ku_ghz, 1)}$", f"${fmt_int_tex(h_km)}$", "Internet vệ tinh, chảo thu nhỏ gọn"],
        ],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, lam_c_cm, [lam_c_cm * 2.0, lam_c_cm * 0.5, lam_ku_cm],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ cm}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Lấy tốc độ sóng điện từ trong không gian là $c = 3\\times 10^8\\text{{ m/s}}$. Bước sóng của tín hiệu băng C ở tần số ${fmt_tex(f_c_ghz, 1)}\\text{{ GHz}}$ bằng bao nhiêu?",
        opts1, ans1,
        f"Bước sóng băng C: $\\lambda = \\frac{{c}}{{f}} = \\frac{{3\\times 10^8}}{{{fmt_tex(f_c_ghz, 1)}\\times 10^9}} = {fmt_tex(lam_c_cm / 100.0, 3)}\\text{{ m}} = {fmt_tex(lam_c_cm, 1)}\\text{{ cm}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_roundtrip_ms, [t_roundtrip_ms * 0.5, t_roundtrip_ms * 2.0, t_roundtrip_ms * 0.25],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ ms}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Một tín hiệu truyền thẳng đứng từ trạm phát mặt đất lên vệ tinh địa tĩnh rồi phản xạ ngay xuống trạm thu gần đó. Thời gian trễ tối thiểu của tín hiệu là bao nhiêu?",
        opts2, ans2,
        f"Quãng đường đi và về $S = 2h = 72\\,000\\text{{ km}} = 7{{,}}2\\times 10^7\\text{{ m}}$. Thời gian trễ: $t = \\frac{{S}}{{c}} = 0{{,}}24\\text{{ s}} = {fmt_tex(t_roundtrip_ms, 0)}\\text{{ ms}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Băng Ku có tần số cao hơn nên bước sóng ngắn hơn băng C, thuộc vùng sóng vi ba trong thang sóng điện từ.",
        [
            "Băng Ku có bước sóng dài hơn băng C và truyền trong chân không nhanh hơn băng C.",
            "Cả hai băng tần đều thuộc vùng tia hồng ngoại vì không nhìn thấy bằng mắt thường.",
            "Sóng điện từ từ vệ tinh là sóng dọc nên có thể truyền qua môi trường chân không.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "So sánh đặc điểm vật lí của hai băng tần C và Ku trong bảng, kết luận nào sau đây là đúng?",
        opts3, ans3,
        "Sóng điện từ là sóng ngang có tốc độ không đổi $c$ trong chân không; tần số $f$ càng lớn thì bước sóng $\\lambda = c/f$ càng ngắn (vùng sóng vô tuyến cực ngắn / vi ba).",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Truyền thông vệ tinh địa tĩnh VINASAT và thang sóng điện từ",
        instruction=f"Dựa vào thông tin và bảng thông số vệ tinh dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Các vệ tinh viễn thông địa tĩnh như VINASAT-1 và VINASAT-2 của Việt Nam bay quanh Trái Đất trên quỹ đạo tròn "
            "nằm trong mặt phẳng xích đạo ở độ cao khoảng $36\\,000\\text{ km}$, luôn giữ vị trí cố định tương đối so với mặt đất "
            "để phủ sóng truyền hình và Internet tới vùng sâu, vùng xa, biển đảo."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C03: Cáp quang & sóng điện từ hồng ngoại (table)
def g11_c03_fiber_optics_em(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    n_core = rng.choice([1.50, 1.48])
    v_fiber = C_LIGHT / n_core  # m/s
    v_kms = v_fiber / 1e3
    dist_km = rng.choice([600, 900, 1200])
    t_ms = (dist_km * 1000.0 / v_fiber) * 1000.0
    lam_nm = rng.choice([1310, 1550])
    lam_in_core = lam_nm / n_core

    tbl = make_table(
        "Thông số kĩ thuật điển hình của tuyến cáp quang đơn mode",
        ["Thông số", "Bước sóng chân không $\\lambda_0$", "Chiết suất lõi $n$", "Chiều dài tuyến $L$"],
        [["Giá trị", f"${lam_nm}\\text{{ nm}}$", f"${fmt_tex(n_core, 2)}$", f"${dist_km}\\text{{ km}}$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_text_mcq_options(
        rng,
        "Vùng tia hồng ngoại gần (bước sóng lớn hơn $760\\text{ nm}$).",
        [
            "Vùng ánh sáng nhìn thấy màu đỏ (từ $640\\text{ nm}$ đến $760\\text{ nm}$).",
            "Vùng tia tử ngoại (bước sóng nhỏ hơn $380\\text{ nm}$).",
            "Vùng tia X có năng lượng cực lớn.",
        ],
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Tín hiệu quang có bước sóng trong chân không $\\lambda_0 = {lam_nm}\\text{{ nm}}$ thuộc vùng nào trong thang sóng điện từ?",
        opts1, ans1,
        f"Vì ${lam_nm}\\text{{ nm}} = {fmt_tex(lam_nm / 1000.0, 2)}\\text{{ }}\\mu\\text{{m}} > 0{{,}}76\\text{{ }}\\mu\\text{{m}}$ nên tín hiệu này thuộc vùng tia hồng ngoại gần.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_ms, [dist_km * 1000.0 / C_LIGHT * 1000.0, t_ms * 2.0, t_ms * 0.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ ms}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Biết tốc độ ánh sáng trong lõi cáp là $v = c/n$ (với $c = 3\\times 10^8\\text{{ m/s}}$). Thời gian truyền một xung ánh sáng đi hết tuyến cáp dài ${dist_km}\\text{{ km}}$ xấp xỉ bằng bao nhiêu?",
        opts2, ans2,
        f"Tốc độ truyền trong lõi: $v = \\frac{{3\\times 10^8}}{{{fmt_tex(n_core, 2)}}} \\approx {fmt_tex(v_kms / 1e5, 2)}\\times 10^5\\text{{ km/s}}$. "
        f"Thời gian truyền: $t = \\frac{{L}}{{v}} = \\frac{{{dist_km}\\cdot 10^3 \\cdot {fmt_tex(n_core, 2)}}}{{3\\times 10^8}} \\approx {fmt_tex(t_ms, 2)}\\text{{ ms}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, lam_in_core, [lam_nm * n_core, float(lam_nm), lam_in_core * 0.5],
        lambda v: f"${int(round(v))}\\text{{ nm}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Khi truyền vào trong lõi thủy tinh chiết suất $n$, tần số sóng điện từ không đổi còn bước sóng thay đổi thành $\\lambda = \\lambda_0 / n$. Giá trị $\\lambda$ trong lõi xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Bước sóng trong lõi sợi quang: $\\lambda = \\frac{{\\lambda_0}}{{n}} = \\frac{{{lam_nm}}}{{{fmt_tex(n_core, 2)}}} \\approx {int(round(lam_in_core))}\\text{{ nm}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Truyền dữ liệu tốc độ cao qua cáp quang bằng sóng điện từ hồng ngoại",
        instruction=f"Dựa vào thông tin và bảng thông số cáp quang dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Hệ thống Internet băng rộng hiện đại sử dụng cáp quang lõi thủy tinh thạch anh siêu tinh khiết để dẫn truyền "
            "xung ánh sáng hồng ngoại đi hàng nghìn kilômét với suy hao cực thấp và không bị nhiễu điện từ."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C04: Ống sáo & nhạc cụ cộng hưởng (table)
def g11_c04_bamboo_flute_resonance(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    v_sound = 340.0
    # 3 pipes one-end closed: L in cm -> f1 = v/(4L)
    l_list = [42.5, 34.0, 25.0]  # f1 = 200, 250, 340 Hz
    pick = rng.choice([0, 1, 2])
    l_cm = l_list[pick]
    f1 = v_sound / (4.0 * l_cm / 100.0)
    f3 = 3.0 * f1
    lam1_cm = 4.0 * l_cm

    tbl = make_table(
        "Thông số cột khí cộng hưởng của ba ống sáo một đầu kín – một đầu hở ($v_{\\text{âm}} = 340\\text{ m/s}$)",
        ["Ống sáo", "Ống A", "Ống B", "Ống C"],
        [
            ["Chiều dài cột khí $\\ell$ ($\\text{cm}$)", "$42{,}5$", "$34{,}0$", "$25{,}0$"],
            ["Tần số âm cơ bản $f_1$ ($\\text{Hz}$)", "$200$", "$250$", "$340$"],
        ],
    )
    name = ["Ống A", "Ống B", "Ống C"][pick]
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, lam1_cm, [2.0 * l_cm, l_cm, 3.0 * l_cm],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ cm}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Khi {name} phát ra âm cơ bản (tần số $f_1 = {int(round(f1))}\\text{{ Hz}}$), bước sóng $\\lambda_1$ của sóng dừng trong ống bằng bao nhiêu?",
        opts1, ans1,
        f"Với ống một đầu kín – một đầu hở, âm cơ bản ứng với $\\ell = \\frac{{\\lambda_1}}{{4}} \\Rightarrow \\lambda_1 = 4\\ell = 4 \\cdot {fmt_tex(l_cm, 1)} = {fmt_tex(lam1_cm, 1)}\\text{{ cm}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, f3, [2.0 * f1, 4.0 * f1, 5.0 * f1],
        lambda v: f"${int(round(v))}\\text{{ Hz}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Khi thổi mạnh hơn để {name} phát ra họa âm tiếp theo (họa âm bậc $3$), tần số của âm phát ra là bao nhiêu?",
        opts2, ans2,
        f"Ống một đầu kín – một đầu hở chỉ tạo sóng dừng ở các họa âm bậc lẻ $f_n = (2k+1)f_1$. Họa âm ngay sau $f_1$ là $f_3 = 3f_1 = 3 \\cdot {int(round(f1))} = {int(round(f3))}\\text{{ Hz}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Chiều dài cột khí cộng hưởng ngắn lại nên bước sóng giảm và tần số âm phát ra tăng (âm cao hơn).",
        [
            "Tốc độ truyền âm trong không khí tăng gấp đôi nên tần số tăng.",
            "Chiều dài cột khí tăng lên nên tần số âm giảm đi.",
            "Đầu kín chuyển thành bụng sóng làm bước sóng tăng gấp đôi.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Khi người thổi sáo mở thêm các lỗ bấm gần miệng thổi, chiều dài hiệu dụng $\\ell$ của cột khí dao động thay đổi thế nào và vì sao âm nghe cao (bổng) hơn?",
        opts3, ans3,
        "Mở lỗ bấm làm rút ngắn chiều dài hiệu dụng $\\ell$ của cột khí có sóng dừng; theo $f_1 = \\frac{v}{4\\ell}$, $\\ell$ giảm khiến tần số $f_1$ tăng nên âm phát ra cao hơn.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Sóng dừng cột khí trong ống sáo và nhạc cụ bộ hơi",
        instruction=f"Dựa vào mô tả và bảng thông số cộng hưởng dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Âm thanh của các nhạc cụ bộ hơi như sáo, kèn clarinet hình thành nhờ hiện tượng sóng dừng của cột không khí bên trong ống. "
            "Với ống một đầu kín – một đầu hở, đầu kín là nút sóng dịch chuyển và đầu hở là bụng sóng, tạo ra dãy họa âm bậc lẻ."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C05: Hệ thống giảm xóc ô tô (table)
def g11_c05_car_shock_absorber(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Car suspension: m = 1000 kg -> 4 springs -> m_wheel = 250 kg, k_eff chosen for crisp T0
    m_car = rng.choice([1000, 1200, 1600])
    # T0 = 0.8 s or 1.0 s (with pi^2 = 10: k_total = 40 * m / T0^2)
    t0 = rng.choice([0.8, 1.0])
    k_tot = 40.0 * m_car / (t0 * t0)
    l_bump = rng.choice([8.0, 10.0, 12.0])
    v_res_ms = l_bump / t0
    v_res_kmh = v_res_ms * 3.6

    tbl = make_table(
        "Thông số hệ thống treo lò xo – giảm chấn của một mẫu ô tô du lịch (lấy $\\pi^2 = 10$)",
        ["Khối lượng thân xe $m$", "Tổng độ cứng hệ lò xo $k$", "Khoảng cách các gờ đường $L$"],
        [[f"${fmt_int_tex(m_car)}\\text{{ kg}}$", f"${fmt_int_tex(int(round(k_tot)))}\\text{{ N/m}}$", f"${fmt_tex(l_bump, 1)}\\text{{ m}}$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, t0, [t0 * 0.5, t0 * 2.0, t0 * 1.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ s}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Chu kì dao động riêng $T_0$ theo phương thẳng đứng của thân xe khi chưa tính lực cản giảm chấn là bao nhiêu?",
        opts1, ans1,
        f"Chu kì riêng của hệ con lắc lò xo: $T_0 = 2\\pi\\sqrt{{\\frac{{m}}{{k}}}} = 2\\sqrt{{10}}\\sqrt{{\\frac{{{m_car}}}{{{int(round(k_tot))}}}}} = {fmt_tex(t0, 2)}\\text{{ s}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, v_res_kmh, [v_res_ms, v_res_kmh * 0.5, v_res_kmh * 1.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ km/h}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Nếu bộ giảm chấn thủy lực bị hỏng (lực cản rất nhỏ), xe chạy đều qua dãy gờ cách nhau $L$ sẽ bị xóc mạnh nhất (cộng hưởng) ở tốc độ bao nhiêu?",
        opts2, ans2,
        f"Cộng hưởng xảy ra khi $v = \\frac{{L}}{{T_0}} = \\frac{{{fmt_tex(l_bump, 1)}}}{{{fmt_tex(t0, 2)}}} = {fmt_tex(v_res_ms, 1)}\\text{{ m/s}} = {fmt_tex(v_res_kmh, 1)}\\text{{ km/h}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Tạo lực cản nhớt làm dao động tắt dần nhanh và hạn chế biên độ cộng hưởng khi xe đi qua đường gồ ghề.",
        [
            "Cung cấp thêm năng lượng để thân xe thực hiện dao động duy trì không ngừng.",
            "Triệt tiêu hoàn toàn độ cứng của lò xo khiến khung xe không còn đàn hồi.",
            "Làm tăng biên độ dao động lên cực đại để xe êm ái hơn.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vai trò vật lí cốt lõi của ống giảm chấn chứa dầu (phuộc nhún) mắc song song với lò xo giảm xóc trên ô tô là gì?",
        opts3, ans3,
        "Ống giảm chấn dầu tạo lực cản tỉ lệ với vận tốc, giúp cơ năng dao động nhanh chóng chuyển thành nhiệt năng (dao động tắt dần có lợi) và giảm mạnh đỉnh cộng hưởng.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hệ thống giảm xóc ô tô: dao động tắt dần và phòng tránh cộng hưởng cơ",
        instruction=f"Dựa vào thông tin và bảng thông số dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Hệ thống treo của ô tô gồm lò xo đàn hồi ghép với ống giảm chấn thủy lực giúp hấp thụ xung lực từ mặt đường. "
            "Khi thiết kế, các kĩ sư phải tính toán chu kì dao động riêng của thân xe để tránh hiện tượng cộng hưởng nguy hiểm."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C06: Máy khử rung tim AED / tụ điện cao áp (table)
def g11_c06_defibrillator_capacitor(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        (50.0, 2000.0, 4.0),   # W = 0.5*50e-6*4e6 = 100 J; Q = 0.1 C; P_avg = 100/0.004 = 25 kW
        (80.0, 2000.0, 5.0),   # W = 160 J; Q = 0.16 C; P_avg = 32 kW
        (40.0, 3000.0, 5.0),   # W = 180 J; Q = 0.12 C; P_avg = 36 kW
        (100.0, 2000.0, 8.0),  # W = 200 J; Q = 0.20 C; P_avg = 25 kW
    ]
    c_uf, u_v, dt_ms = rng.choice(cases)
    q_c = (c_uf * 1e-6) * u_v
    w_j = 0.5 * (c_uf * 1e-6) * u_v * u_v
    p_kw = (w_j / (dt_ms * 1e-3)) / 1000.0

    tbl = make_table(
        "Thông số kỹ thuật chế độ sốc điện tiêu chuẩn của máy khử rung tim (AED)",
        ["Điện dung tụ $C$", "Hiệu điện thế nạp $U$", "Thời gian phóng xung $\\Delta t$"],
        [[f"${fmt_tex(c_uf, 0)}\\text{{ }}\\mu\\text{{F}}$", f"${fmt_int_tex(int(u_v))}\\text{{ V}}$", f"${fmt_tex(dt_ms, 1)}\\text{{ ms}}$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, q_c, [q_c * 2.0, q_c * 0.5, q_c * 10.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ C}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Điện tích tối đa tích trữ trên tụ điện của máy khử rung tim trước khi phóng xung là bao nhiêu?",
        opts1, ans1,
        f"Điện tích trên tụ: $Q = C U = {fmt_tex(c_uf, 0)}\\times 10^{{-6}} \\cdot {int(u_v)} = {fmt_tex(q_c, 2)}\\text{{ C}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, w_j, [w_j * 2.0, w_j * 0.5, w_j * 0.25],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ J}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Năng lượng điện trường dự trữ trong tụ điện khi nạp đầy đến hiệu điện thế $U$ bằng bao nhiêu?",
        opts2, ans2,
        f"Năng lượng tụ điện: $W = \\frac{{1}}{{2}} C U^2 = \\frac{{1}}{{2}} \\cdot {fmt_tex(c_uf, 0)}\\times 10^{{-6}} \\cdot ({int(u_v)})^2 = {fmt_tex(w_j, 0)}\\text{{ J}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, p_kw, [p_kw * 0.5, p_kw * 2.0, w_j],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kW}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Giả sử toàn bộ năng lượng của tụ được phóng qua lồng ngực bệnh nhân trong khoảng thời gian $\\Delta t$, công suất phóng điện trung bình của xung sốc tim bằng bao nhiêu?",
        opts3, ans3,
        f"Công suất trung bình: $\\mathcal{{P}}_{{\\text{{tb}}}} = \\frac{{W}}{{\\Delta t}} = \\frac{{{fmt_tex(w_j, 0)}}}{{{fmt_tex(dt_ms, 1)}\\times 10^{{-3}}}} = {fmt_tex(p_kw, 1)}\\text{{ kW}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Ứng dụng tụ điện cao áp trong máy khử rung tim y tế (AED)",
        instruction=f"Dựa vào thông tin và bảng thông số máy khử rung tim dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Máy khử rung tim tự động (AED) là thiết bị cấp cứu thiết yếu giúp khôi phục nhịp tim bình thường cho bệnh nhân "
            "ngừng tim đột ngột. Bộ phận lõi của máy là một tụ điện cao áp có khả năng tích trữ năng lượng điện trường lớn "
            "rồi phóng ra xung điện mạnh trong vài mili giây."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C07: Đèn hình CRT tăng tốc electron (no table)
def g11_c07_crt_electron_gun(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    u_acc = rng.choice([455.0, 910.0, 1820.0])  # crisp sqrt with m_e = 9.1e-31
    d_cm = rng.choice([2.0, 2.5, 4.0])
    e_field = u_acc / (d_cm / 100.0)
    w_j = E_CHARGE * u_acc
    v_1e7 = math.sqrt(2.0 * E_CHARGE * u_acc / M_ELECTRON) / 1e7

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, e_field / 1000.0, [e_field / 10000.0, e_field / 500.0, u_acc / 1000.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ kV/m}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Coi điện trường giữa catôt và anôt (cách nhau $d = {fmt_tex(d_cm, 1)}\\text{{ cm}}$) là điện trường đều. Cường độ điện trường tăng tốc bằng bao nhiêu?",
        opts1, ans1,
        f"Cường độ điện trường đều: $E = \\frac{{U}}{{d}} = \\frac{{{int(u_acc)}}}{{{fmt_tex(d_cm / 100.0, 3)}}} = {fmt_tex(e_field / 1000.0, 2)}\\text{{ kV/m}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, w_j * 1e16, [w_j * 2e16, w_j * 0.5e16, u_acc * 1e-3],
        lambda v: f"${fmt_tex(v, 2)}\\times 10^{{-16}}\\text{{ J}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Công của lực điện thực hiện lên một electron ($e = -1{,}6\\times 10^{-19}\\text{ C}$) khi nó bay từ catôt đến anôt bằng bao nhiêu?",
        opts2, ans2,
        f"Lực điện sinh công dương tăng tốc electron: $A = |e| U = 1{{,}}6\\times 10^{{-19}} \\cdot {int(u_acc)} = {fmt_tex(w_j * 1e16, 2)}\\times 10^{{-16}}\\text{{ J}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, v_1e7, [v_1e7 * 2.0, v_1e7 * 0.5, v_1e7 * 1.41],
        lambda v: f"${fmt_tex(v, 2)}\\times 10^7\\text{{ m/s}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Bỏ qua vận tốc ban đầu của electron khi rời catôt và lấy $m_e = 9{,}1\\times 10^{-31}\\text{ kg}$. Tốc độ của electron khi đến anôt xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Theo định lí động năng: $\\frac{{1}}{{2}} m_e v^2 = |e| U \\Rightarrow v = \\sqrt{{\\frac{{2|e|U}}{{m_e}}}} \\approx {fmt_tex(v_1e7, 2)}\\times 10^7\\text{{ m/s}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Súng điện tử trong ống phóng tia âm cực (CRT) và dao động kí điện tử",
        instruction=f"Dựa vào mô tả nguyên lí hoạt động dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong các dao động kí điện tử và ống phóng tia âm cực (CRT), các electron bứt ra từ catôt nung nóng (bản âm) "
            f"được tăng tốc trong chân không hướng về anôt (bản dương) đặt cách catôt một khoảng $d = {fmt_tex(d_cm, 1)}\\text{{ cm}}$ "
            f"dưới hiệu điện thế không đổi $U = {int(u_acc)}\\text{{ V}}$. Sau khi qua lỗ nhỏ trên anôt, chùm electron tốc độ cao "
            f"đi vào hệ thống bản lái tia để tạo hình ảnh tín hiệu trên màn huỳnh quang."
        ],
        mcq=[q1, q2, q3],
    )


# C08: Trạm sạc pin xe điện / USB Adapter (table)
def g11_c08_ev_usb_charger(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    e_bat_kwh = rng.choice([45.0, 60.0, 72.0])
    p_ac_kw = 7.5
    p_dc_kw = rng.choice([30.0, 60.0])
    eff = 0.90
    u_dc = 400.0
    i_dc = (p_dc_kw * 1000.0) / u_dc
    # Charge from 20% to 80% (delta = 60% of capacity)
    e_need = 0.60 * e_bat_kwh
    t_dc_min = (e_need / (p_dc_kw * eff)) * 60.0
    e_grid = e_need / eff

    tbl = make_table(
        f"Thông số các chế độ sạc cho một mẫu ô tô điện (dung lượng pin $E_{{\\text{{pin}}}} = {fmt_tex(e_bat_kwh, 0)}\\text{{ kWh}}$, hiệu suất sạc $H = 90\\%$)",
        ["Chế độ sạc", "Điện áp ($\\text{V}$)", "Công suất bộ sạc ($\\text{kW}$)", "Ứng dụng"],
        [
            ["Sạc tại nhà (AC)", "$220$", f"${fmt_tex(p_ac_kw, 1)}$", "Sạc qua đêm"],
            ["Sạc nhanh (DC)", f"${int(u_dc)}$", f"${fmt_tex(p_dc_kw, 0)}$", "Trạm sạc cao tốc"],
        ],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, i_dc, [i_dc * 0.5, i_dc * 2.0, p_dc_kw],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ A}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Ở chế độ sạc nhanh một chiều (DC), cường độ dòng điện chạy qua cáp sạc bằng bao nhiêu?",
        opts1, ans1,
        f"Cường độ dòng điện sạc: $I = \\frac{{\\mathcal{{P}}}}{{U}} = \\frac{{{fmt_tex(p_dc_kw, 0)}\\times 10^3}}{{{int(u_dc)}}} = {fmt_tex(i_dc, 0)}\\text{{ A}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_dc_min, [t_dc_min * eff, t_dc_min * 1.5, t_dc_min * 0.5],
        lambda v: f"${fmt_tex(v, 0)}$ phút",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Để sạc nhanh DC lượng pin từ $20\\%$ lên $80\\%$ (tức nạp thêm $60\\%$ dung lượng pin) với hiệu suất $H = 90\\%$, thời gian sạc cần thiết là bao nhiêu?",
        opts2, ans2,
        f"Năng lượng cần nạp vào pin: $\\Delta E = 0{{,}}6 \\cdot {fmt_tex(e_bat_kwh, 0)} = {fmt_tex(e_need, 1)}\\text{{ kWh}}$. "
        f"Công suất nạp hữu ích: $\\mathcal{{P}}_i = 0{{,}}9 \\cdot {fmt_tex(p_dc_kw, 0)} = {fmt_tex(p_dc_kw * eff, 1)}\\text{{ kW}}$. "
        f"Thời gian: $t = \\frac{{{fmt_tex(e_need, 1)}}}{{{fmt_tex(p_dc_kw * eff, 1)}}} \\cdot 60 = {fmt_tex(t_dc_min, 0)}$ phút.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, e_grid, [e_need, e_need * eff, e_bat_kwh],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kWh}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Tổng lượng điện năng mà trạm sạc lấy từ lưới điện trong lần sạc từ $20\\%$ lên $80\\%$ nói trên là bao nhiêu?",
        opts3, ans3,
        f"Do hiệu suất sạc $H = 90\\%$, điện năng lấy từ lưới điện là $A_{{\\text{{lưới}}}} = \\frac{{\\Delta E}}{{H}} = \\frac{{{fmt_tex(e_need, 1)}}}{{0{{,}}9}} = {fmt_tex(e_grid, 1)}\\text{{ kWh}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Trạm sạc nhanh một chiều (DC) cho xe điện và hiệu suất nạp năng lượng",
        instruction=f"Dựa vào thông tin và bảng thông số sạc xe điện dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Để rút ngắn thời gian nạp pin cho xe điện, các trạm sạc nhanh sử dụng nguồn một chiều công suất lớn ở điện áp cao "
            "($400\\text{ V}$ – $800\\text{ V}$). Khi sạc, một phần nhỏ điện năng hao phí thành nhiệt trên cáp sạc và điện trở trong của khối pin."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C09: Đường dây tải điện dân dụng sợi đôi (table)
def g11_c09_residential_power_line(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    rho_cu = 1.7e-8
    l_m = rng.choice([100.0, 150.0, 200.0])
    s_pick = 1.7  # mm^2 -> R = 1.7e-8 * 2*L / 1.7e-6 = 0.02 * L
    r_17 = rho_cu * (2.0 * l_m) / (1.7e-6)
    r_34 = r_17 / 2.0
    i_load = rng.choice([5.0, 6.0, 8.0])
    du_17 = i_load * r_17
    u_src = 220.0
    u_load = u_src - du_17
    p_loss = i_load * i_load * r_17

    tbl = make_table(
        f"Thông số dây dẫn đồng sợi đôi dài $\\ell = {int(l_m)}\\text{{ m}}$ ($\\rho = 1{{,}}7\\times 10^{{-8}}\\text{{ }}\\Omega\\cdot\\text{{m}}$)",
        ["Loại cáp đồng đôi", "Tiết diện mỗi lõi $S$ ($\\text{mm}^2$)", "Tổng chiều dài dây $2\\ell$ ($\\text{m}$)", "Điện trở tổng $R$ ($\\Omega$)"],
        [
            ["Loại A", "$1{,}7$", f"${int(2 * l_m)}$", f"${fmt_tex(r_17, 1)}$"],
            ["Loại B", "$3{,}4$", f"${int(2 * l_m)}$", f"${fmt_tex(r_34, 1)}$"],
        ],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, u_load, [u_src, u_src - du_17 * 0.5, u_src + du_17],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ V}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Khi kéo điện bằng cáp Loại A từ nguồn $220\\text{{ V}}$ với cường độ dòng điện tải $I = {fmt_tex(i_load, 0)}\\text{{ A}}$, hiệu điện thế thực tế còn lại ở đầu thiết bị tiêu thụ là bao nhiêu?",
        opts1, ans1,
        f"Độ sụt áp trên dây: $\\Delta U = I R_A = {fmt_tex(i_load, 0)} \\cdot {fmt_tex(r_17, 1)} = {fmt_tex(du_17, 1)}\\text{{ V}}$. "
        f"Hiệu điện thế tại tải: $U_{{\\text{{tải}}}} = 220 - {fmt_tex(du_17, 1)} = {fmt_tex(u_load, 1)}\\text{{ V}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, p_loss, [p_loss * 0.5, p_loss * 2.0, du_17],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ W}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Công suất nhiệt hao phí trên đường dây cáp Loại A khi dòng điện là $I = {fmt_tex(i_load, 0)}\\text{{ A}}$ bằng bao nhiêu?",
        opts2, ans2,
        f"Công suất hao phí trên dây: $\\Delta\\mathcal{{P}} = I^2 R_A = {fmt_tex(i_load, 0)}^2 \\cdot {fmt_tex(r_17, 1)} = {fmt_tex(p_loss, 1)}\\text{{ W}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Giảm đi $2$ lần vì tiết diện tăng gấp đôi làm điện trở dây giảm một nửa.",
        [
            "Giảm đi $4$ lần vì điện trở tỉ lệ nghịch với bình phương tiết diện.",
            "Tăng lên $2$ lần vì lõi đồng dày hơn dẫn được nhiều nhiệt hơn.",
            "Không thay đổi vì cường độ dòng điện $I$ vẫn giữ nguyên.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Nếu thay cáp Loại A bằng cáp Loại B (giữ nguyên chiều dài kéo dây và dòng điện tải $I$) thì công suất hao phí trên dây thay đổi như thế nào?",
        opts3, ans3,
        "Tiết diện tăng gấp đôi làm điện trở dây $R = \\rho\\frac{2\\ell}{S}$ giảm $2$ lần; với cùng dòng điện $I$, $\\Delta\\mathcal{P} = I^2 R$ cũng giảm $2$ lần.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Tính toán tiết diện dây dẫn điện dân dụng và độ sụt áp đường dây",
        instruction=f"Dựa vào thông tin và bảng thông số dây cáp dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Khi kéo điện từ công-tơ ngoài trục đường vào nhà vườn ở xa, việc chọn tiết diện dây cáp đồng phù hợp rất quan trọng "
            "để hạn chế tình trạng sụt áp làm thiết bị điện hoạt động yếu và tránh phát nóng gây chập cháy."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C10: Thí nghiệm đo điện trở bằng vôn kế – ampe kế (table)
def g11_c10_resistor_va_measurement(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    r_true = rng.choice([8.0, 10.0, 12.0, 15.0])
    us = [2.0, 4.0, 6.0, 8.0]
    rows = []
    for k, u in enumerate(us, start=1):
        iv = u / r_true
        rows.append([str(k), f"${fmt_tex(u, 1)}$", f"${fmt_tex(iv, 2)}$"])
    u_new = 12.0
    i_new = u_new / r_true
    q_heat = (u_new * u_new / r_true) * 60.0  # in 1 minute

    tbl = make_table(
        "Kết quả đo hiệu điện thế $U$ và cường độ dòng điện $I$ qua một điện trở kim loại $R_x$",
        ["Lần đo", "Hiệu điện thế $U$ ($\\text{V}$)", "Cường độ dòng điện $I$ ($\\text{A}$)"],
        rows,
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, r_true, [r_true * 0.5, r_true * 2.0, 1.0 / r_true],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ }}\\Omega$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ bảng số liệu thực nghiệm, giá trị của điện trở $R_x$ bằng bao nhiêu?",
        opts1, ans1,
        f"Áp dụng định luật Ohm: $R_x = \\frac{{U}}{{I}} = \\frac{{4{{,}}0}}{{{fmt_tex(4.0 / r_true, 2)}}} = {fmt_tex(r_true, 1)}\\text{{ }}\\Omega$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, i_new, [i_new * 0.5, i_new * 2.0, u_new * r_true],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ A}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Nếu tăng hiệu điện thế đặt vào hai đầu $R_x$ lên $U = 12{,}0\\text{ V}$ (giữ nguyên nhiệt độ) thì cường độ dòng điện chạy qua $R_x$ là bao nhiêu?",
        opts2, ans2,
        f"Cường độ dòng điện: $I = \\frac{{U}}{{R_x}} = \\frac{{12{{,}}0}}{{{fmt_tex(r_true, 1)}}} = {fmt_tex(i_new, 2)}\\text{{ A}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, q_heat, [q_heat / 60.0, q_heat * 2.0, q_heat * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ J}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Nhiệt lượng tỏa ra trên điện trở $R_x$ trong $1$ phút khi đặt dưới hiệu điện thế $U = 12{,}0\\text{ V}$ bằng bao nhiêu?",
        opts3, ans3,
        f"Theo định luật Joule – Lenz: $Q = \\frac{{U^2}}{{R_x}} t = \\frac{{12^2}}{{{fmt_tex(r_true, 1)}}} \\cdot 60 = {fmt_tex(q_heat, 0)}\\text{{ J}}$.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm khảo sát đường đặc trưng Vôn – Ampe và đo điện trở kim loại",
        instruction=f"Dựa vào mô tả thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Một nhóm học sinh lắp mạch điện gồm nguồn một chiều có thể điều chỉnh điện áp, vôn kế, ampe kế và một điện trở "
            "mẫu $R_x$ để đo điện trở và kiểm chứng định luật Ohm cho đoạn mạch kim loại ở nhiệt độ phòng."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C11: Cảm biến điện dung bàn phím (table)
def g11_c11_capacitive_keyboard(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # C0 at d0=4 mm -> press to d1=1 mm -> C increases 4x
    c0_pf = rng.choice([12.0, 15.0, 20.0])
    u_v = 5.0
    # d in mm: 4.0, 2.0, 1.0 -> C = c0, 2*c0, 4*c0
    tbl = make_table(
        f"Điện dung $C$ của một phím cảm ứng theo khoảng cách $d$ giữa hai bản tụ (mạch luôn cấp nguồn $U = {int(u_v)}\\text{{ V}}$)",
        ["Trạng thái phím", "Khoảng cách $d$ ($\\text{mm}$)", "Điện dung $C$ ($\\text{pF}$)"],
        [
            ["Chưa nhấn", "$4{,}0$", f"${fmt_tex(c0_pf, 0)}$"],
            ["Nhấn một nửa", "$2{,}0$", f"${fmt_tex(2 * c0_pf, 0)}$"],
            ["Nhấn hết hành trình", "$1{,}0$", f"${fmt_tex(4 * c0_pf, 0)}$"],
        ],
    )
    dq_pc = (4 * c0_pf - c0_pf) * u_v
    w_press_pj = 0.5 * (4 * c0_pf) * (u_v * u_v)

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, dq_pc, [4 * c0_pf * u_v, c0_pf * u_v, 2 * c0_pf * u_v],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ pC}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Khi người dùng nhấn phím từ trạng thái chưa nhấn đến hết hành trình, điện tích trên bản dương của tụ tăng thêm một lượng $\\Delta Q$ bằng bao nhiêu?",
        opts1, ans1,
        f"Ta có $Q_1 = C_1 U = {fmt_tex(c0_pf * u_v, 0)}\\text{{ pC}}$ và $Q_2 = C_2 U = {fmt_tex(4 * c0_pf * u_v, 0)}\\text{{ pC}}$. "
        f"Độ tăng điện tích: $\\Delta Q = Q_2 - Q_1 = {fmt_tex(dq_pc, 0)}\\text{{ pC}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, w_press_pj, [w_press_pj * 2.0, w_press_pj * 0.25, w_press_pj * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ pJ}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Năng lượng điện trường dự trữ trong tụ điện khi phím được nhấn hết hành trình bằng bao nhiêu?",
        opts2, ans2,
        f"Năng lượng tụ điện: $W = \\frac{{1}}{{2}} C_2 U^2 = \\frac{{1}}{{2}} \\cdot {fmt_tex(4 * c0_pf, 0)} \\cdot {int(u_v)}^2 = {fmt_tex(w_press_pj, 0)}\\text{{ pJ}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Giảm khoảng cách $d$ làm điện dung $C$ tăng tỉ lệ nghịch với $d$, tạo ra xung dòng điện nạp vào tụ để vi mạch nhận diện phím được nhấn.",
        [
            "Nhấn phím làm hai bản tụ chạm thẳng vào nhau gây đoản mạch nguồn $5\\text{ V}$.",
            "Tăng khoảng cách $d$ để giảm điện trở của không khí xuống $0$.",
            "Làm thay đổi hiệu điện thế nguồn $U$ lên gấp $4$ lần.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Nguyên lí vật lí giúp bàn phím cảm ứng điện dung phát hiện thao tác nhấn phím mà không cần tiếp điểm cơ khí bị mài mòn là gì?",
        opts3, ans3,
        "Lớp điện môi mềm ngăn hai bản chạm nhau; khi ấn phím, $d$ giảm nên $C = \\frac{\\varepsilon S}{4\\pi k d}$ tăng mạnh, kéo theo dòng điện tích thay đổi đột ngột để mạch điện tử ghi nhận tín hiệu.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Cảm biến tụ điện phẳng trong bàn phím cảm ứng điện dung",
        instruction=f"Dựa vào thông tin và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Dưới mỗi phím của bàn phím cảm ứng điện dung có một bản kim loại gắn với lò xo cách bản cố định trên bo mạch bằng "
            "một lớp đệm đàn hồi cách điện. Khi gõ phím, khoảng cách $d$ giữa hai bản thay đổi làm biến đổi điện dung của tụ."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C12: Cảm biến từ (pickup) đàn guitar điện (table)
def g11_c12_electric_guitar_pickup(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    l_cm = 65.0
    # E4 = 330 Hz, A2 = 110 Hz, A4 = 440 Hz
    pick = rng.choice([("Dây La (A2)", 110.0), ("Dây Rê (D3)", 147.0), ("Dây Mi cao (E4)", 330.0)])
    s_name, freq = pick
    lam_m = 2.0 * (l_cm / 100.0)
    v_wave = lam_m * freq
    n_turns = rng.choice([4000, 5000])
    dphi_wb = 2.0e-8  # Wb over half period? Compute cleanly: e_c = N * dphi / dt -> choose dt = 1 ms, dphi = 5e-9 Wb -> e = 5000*5e-9/1e-3 = 25 mV
    dphi_nwb = 5.0
    dt_ms = 1.0
    ec_mv = n_turns * (dphi_nwb * 1e-9) / (dt_ms * 1e-3) * 1000.0

    tbl = make_table(
        "Thông số dây đàn và cuộn dây cảm biến từ (pickup) trên đàn guitar điện",
        ["Chiều dài dây đàn $\\ell$", "Tần số âm cơ bản $f_1$ (" + s_name + ")", "Số vòng cuộn pickup $N$"],
        [[f"${fmt_tex(l_cm, 1)}\\text{{ cm}}$", f"${fmt_tex(freq, 0)}\\text{{ Hz}}$", f"${fmt_int_tex(n_turns)}$ vòng"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, v_wave, [v_wave * 0.5, v_wave * 2.0, freq],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ m/s}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Khi gảy {s_name} dao động ở chế độ cơ bản (1 bụng sóng giữa hai đầu cố định), tốc độ truyền sóng trên dây đàn bằng bao nhiêu?",
        opts1, ans1,
        f"Sóng dừng hai đầu cố định ở âm cơ bản có $\\lambda = 2\\ell = 1{{,}}30\\text{{ m}}$. Tốc độ sóng: $v = \\lambda f_1 = 1{{,}}30 \\cdot {fmt_tex(freq, 0)} = {fmt_tex(v_wave, 1)}\\text{{ m/s}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, ec_mv, [ec_mv * 0.5, ec_mv * 2.0, ec_mv * 10.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ mV}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Giả sử dao động của dây thép làm từ thông qua mỗi vòng dây pickup biến thiên một lượng $|\\Delta\\Phi| = {fmt_tex(dphi_nwb, 0)}\\text{{ nWb}}$ trong ${fmt_tex(dt_ms, 0)}\\text{{ ms}}$. Độ lớn suất điện động cảm ứng xuất hiện ở hai đầu cuộn dây là bao nhiêu?",
        opts2, ans2,
        f"Theo định luật Faraday: $|e_c| = N\\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = {n_turns} \\cdot \\frac{{{fmt_tex(dphi_nwb, 0)}\\times 10^{{-9}}}}{{10^{{-3}}}} = {fmt_tex(ec_mv / 1000.0, 3)}\\text{{ V}} = {fmt_tex(ec_mv, 0)}\\text{{ mV}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Dây nylon không có tính sắt từ nên không bị từ hóa và không làm biến thiên từ thông qua cuộn dây pickup.",
        [
            "Dây nylon không thể tạo ra sóng dừng khi được gảy.",
            "Dây nylon dẫn điện quá tốt gây ngắn mạch cuộn dây pickup.",
            "Tần số dao động của dây nylon nằm ngoài phạm vi cảm ứng điện từ.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vì sao đàn guitar điện dùng cảm biến từ (magnetic pickup) bắt buộc phải sử dụng dây kim loại sắt từ (thép/niken) mà không thể thu tín hiệu từ dây nylon?",
        opts3, ans3,
        "Pickup hoạt động dựa trên hiện tượng cảm ứng điện từ: nam châm từ hóa đoạn dây thép ngay phía trên; khi dây thép rung, từ trường biến thiên làm biến thiên từ thông qua cuộn dây. Dây nylon không bị từ hóa nên không tạo suất điện động cảm ứng.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Cảm biến từ (pickup) của đàn guitar điện: liên hệ sóng dừng và cảm ứng điện từ",
        instruction=f"Dựa vào thông tin và bảng thông số dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Khác với đàn guitar thùng khuếch đại bằng hộp cộng hưởng khí, đàn guitar điện sử dụng bộ cảm biến từ (pickup) "
            "gồm một nam châm vĩnh cửu đặt trong cuộn dây hàng nghìn vòng. Khi dây đàn bằng thép dao động, nó tạo ra tín hiệu điện "
            "xoay chiều có cùng tần số với âm thanh của dây đàn đưa tới bộ khuếch đại (amply)."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C13: Bếp từ & dòng điện Foucault (table)
def g11_c13_induction_cooktop_eddy(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    m_w = rng.choice([1.0, 1.5, 2.0])
    dt_c = 75.0  # 25 -> 100 C
    q_need_kj = m_w * C_WATER * dt_c / 1000.0
    p_w = 2000.0
    eff_ind = 0.90
    eff_hal = 0.60
    t_ind_s = (q_need_kj * 1000.0) / (p_w * eff_ind)
    t_hal_s = (q_need_kj * 1000.0) / (p_w * eff_hal)

    tbl = make_table(
        f"So sánh đun sôi $m = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước từ $25^\\circ\\text{{C}}$ lên $100^\\circ\\text{{C}}$ ($c = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$)",
        ["Loại bếp", "Công suất điện ($\\text{W}$)", "Hiệu suất truyền nhiệt", "Cơ chế làm nóng"],
        [
            ["Bếp từ", "$2000$", "$90\\%$", "Dòng điện Foucault trực tiếp tại đáy nồi sắt từ"],
            ["Bếp hồng ngoại", "$2000$", "$60\\%$", "Bức xạ hồng ngoại qua mặt kính"],
        ],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, q_need_kj, [q_need_kj * 0.5, q_need_kj * 1.2, m_w * C_WATER * 100 / 1000.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ kJ}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Nhiệt lượng có ích tối thiểu cần cung cấp để đun sôi ${fmt_tex(m_w, 1)}\\text{{ kg}}$ nước từ $25^\\circ\\text{{C}}$ đến $100^\\circ\\text{{C}}$ là bao nhiêu?",
        opts1, ans1,
        f"Nhiệt lượng có ích: $Q_i = m c \\Delta t = {fmt_tex(m_w, 1)} \\cdot 4200 \\cdot 75 = {fmt_int_tex(int(round(q_need_kj * 1000)))}\\text{{ J}} = {fmt_tex(q_need_kj, 0)}\\text{{ kJ}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_ind_s, [t_hal_s, t_ind_s * eff_ind, t_ind_s * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ s}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Thời gian đun sôi lượng nước trên bằng bếp từ công suất $2000\\text{ W}$ (hiệu suất $90\\%$) bằng bao nhiêu?",
        opts2, ans2,
        f"Công suất nhiệt có ích: $\\mathcal{{P}}_i = H\\mathcal{{P}} = 0{{,}}9 \\cdot 2000 = 1800\\text{{ W}}$. "
        f"Thời gian: $t = \\frac{{Q_i}}{{\\mathcal{{P}}_i}} = \\frac{{{int(round(q_need_kj * 1000))}}}{{1800}} = {fmt_tex(t_ind_s, 0)}\\text{{ s}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Nồi thủy tinh cách điện nên không thể xuất hiện dòng điện cảm ứng Foucault trong đáy nồi để tỏa nhiệt.",
        [
            "Thủy tinh có nhiệt dung riêng bằng không nên không hấp thụ được năng lượng.",
            "Mặt bếp từ không thể truyền bức xạ hồng ngoại qua thủy tinh.",
            "Từ trường biến thiên bị mặt kính bếp từ chặn lại hoàn toàn khi đặt nồi thủy tinh.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vì sao nồi thủy tinh hoặc nồi đất không thể làm nóng nước trực tiếp trên bếp từ?",
        opts3, ans3,
        "Bếp từ dùng cuộn dây tạo từ trường xoay chiều tần số cao cảm ứng ra dòng điện Foucault trong đáy nồi dẫn điện có tính sắt từ (như inox nhiễm từ, gang). Thủy tinh cách điện không xuất hiện dòng Foucault.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Nguyên lí hoạt động của bếp từ và hiệu suất gia nhiệt bằng dòng Foucault",
        instruction=f"Dựa vào thông tin và bảng so sánh dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Bếp từ hoạt động bằng cách cho dòng điện xoay chiều tần số cao (khoảng $20\\text{ kHz}$ – $50\\text{ kHz}$) chạy qua "
            "mâm dây đồng đặt dưới mặt kính gốm, tạo ra từ trường biến thiên mạnh xuyên qua đáy nồi kim loại nhiễm từ."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C14: Sạc không dây chuẩn Qi (table)
def g11_c14_wireless_qi_charger(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    p_in = rng.choice([15.0, 20.0])
    eff = rng.choice([0.75, 0.80])
    p_out = p_in * eff
    p_heat = p_in - p_out
    e_bat_wh = rng.choice([15.0, 18.0, 24.0])
    t_h = e_bat_wh / p_out

    tbl = make_table(
        "Thông số đo được của bộ đế sạc không dây chuẩn Qi",
        ["Công suất điện cấp cho đế sạc $\\mathcal{P}_{\\text{vào}}$", "Hiệu suất truyền năng lượng $H$", "Dung lượng năng lượng pin $E_{\\text{pin}}$"],
        [[f"${fmt_tex(p_in, 0)}\\text{{ W}}$", f"${int(eff * 100)}\\%$", f"${fmt_tex(e_bat_wh, 0)}\\text{{ Wh}}$"]],
    )
    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, p_heat, [p_out, p_in, p_heat * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ W}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Công suất hao phí tỏa nhiệt ra đế sạc và mặt lưng điện thoại trong quá trình sạc không dây là bao nhiêu?",
        opts1, ans1,
        f"Công suất truyền hữu ích $\\mathcal{{P}}_{{\\text{{ra}}}} = H\\mathcal{{P}}_{{\\text{{vào}}}} = {fmt_tex(p_out, 1)}\\text{{ W}}$, "
        f"nên công suất tỏa nhiệt hao phí $\\Delta\\mathcal{{P}} = {fmt_tex(p_in, 0)} - {fmt_tex(p_out, 1)} = {fmt_tex(p_heat, 1)}\\text{{ W}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_h, [e_bat_wh / p_in, t_h * 0.5, t_h * 1.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ giờ}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Thời gian tối thiểu để sạc đầy hoàn toàn viên pin từ $0\\%$ đến $100\\%$ bằng đế sạc trên là bao nhiêu?",
        opts2, ans2,
        f"Thời gian sạc: $t = \\frac{{E_{{\\text{{pin}}}}}}{{\\mathcal{{P}}_{{\\text{{ra}}}}}} = \\frac{{{fmt_tex(e_bat_wh, 0)}}}{{{fmt_tex(p_out, 1)}}} = {fmt_tex(t_h, 2)}\\text{{ giờ}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Hiện tượng cảm ứng điện từ giữa cuộn phát trong đế sạc và cuộn thu đặt sau mặt lưng điện thoại.",
        [
            "Sự phóng tia lửa điện trực tiếp qua không khí từ đế sạc vào pin.",
            "Hiện tượng cộng hưởng sóng âm siêu âm tần số cao.",
            "Sự dẫn điện trực tiếp qua mặt lưng thủy tinh của điện thoại.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Sạc không dây chuẩn Qi truyền năng lượng qua khoảng hở vài milimét dựa trên hiện tượng vật lí nào?",
        opts3, ans3,
        "Dòng điện xoay chiều tần số cao trong cuộn phát sinh ra từ trường biến thiên, làm từ thông qua cuộn thu biến thiên và cảm ứng ra suất điện động (hiện tượng cảm ứng điện từ).",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Công nghệ sạc không dây chuẩn Qi cho điện thoại thông minh",
        instruction=f"Dựa vào thông tin và bảng thông số dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Đế sạc không dây chuẩn Qi chứa một cuộn dây phát được cấp dòng điện xoay chiều tần số cỡ $100\\text{ kHz}$ – $200\\text{ kHz}$. "
            "Khi đặt điện thoại lên đế, cuộn dây thu ở mặt lưng máy thu nhận năng lượng từ trường biến thiên và chỉnh lưu thành dòng một chiều nạp vào pin."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# C15: Phanh điện từ Foucault (no table)
def g11_c15_foucault_magnetic_brake(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    m_ton = rng.choice([4.0, 5.0, 6.0])  # roller coaster car mass in tons
    m_kg = m_ton * 1000.0
    v1_ms = rng.choice([20.0, 25.0, 30.0])
    v2_ms = rng.choice([4.0, 5.0])
    dk_kj = 0.5 * m_kg * (v1_ms * v1_ms - v2_ms * v2_ms) / 1000.0
    t_brake = rng.choice([4.0, 5.0])
    p_avg_kw = dk_kj / t_brake

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, dk_kj, [0.5 * m_kg * v1_ms * v1_ms / 1000.0, dk_kj * 0.5, dk_kj * 2.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ kJ}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Độ giảm động năng của toa tàu khối lượng ${fmt_tex(m_ton, 0)}$ tấn khi hãm bằng phanh điện từ từ tốc độ ${fmt_tex(v1_ms, 0)}\\text{{ m/s}}$ xuống ${fmt_tex(v2_ms, 0)}\\text{{ m/s}}$ là bao nhiêu?",
        opts1, ans1,
        f"Độ giảm động năng: $|\\Delta W_\\text{{đ}}| = \\frac{{1}}{{2}} m (v_1^2 - v_2^2) = \\frac{{1}}{{2}} \\cdot {int(m_kg)} \\cdot ({int(v1_ms)}^2 - {int(v2_ms)}^2) = {fmt_tex(dk_kj, 0)}\\text{{ kJ}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, p_avg_kw, [p_avg_kw * 0.5, p_avg_kw * 2.0, dk_kj],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kW}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Nếu quá trình giảm tốc trên diễn ra trong ${fmt_tex(t_brake, 0)}\\text{{ s}}$, công suất tỏa nhiệt trung bình do dòng Foucault trên các tấm đồng hãm là bao nhiêu?",
        opts2, ans2,
        f"Toàn bộ độ giảm động năng chuyển hóa thành nhiệt lượng tỏa ra trên tấm đồng do dòng Foucault: "
        f"$\\mathcal{{P}}_{{\\text{{tb}}}} = \\frac{{|\\Delta W_\\text{{đ}}|}}{{\\Delta t}} = \\frac{{{fmt_tex(dk_kj, 0)}}}{{{fmt_tex(t_brake, 0)}}} = {fmt_tex(p_avg_kw, 1)}\\text{{ kW}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Lực hãm điện từ tỉ lệ với tốc độ nên bằng $0$ khi tàu đứng yên, không thể giữ cố định toa tàu trên đường ray dốc.",
        [
            "Phanh điện từ chỉ hoạt động được khi có nguồn điện xoay chiều cao áp cấp liên tục.",
            "Lực hãm điện từ gây mài mòn ma sát lớn hơn phanh cơ khí ở tốc độ thấp.",
            "Dòng điện Foucault làm tấm đồng bị đông cứng ở nhiệt độ thấp.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vì sao phanh điện từ dòng Foucault rất bền và êm ở tốc độ cao nhưng luôn phải kết hợp thêm phanh cơ khí ở giai đoạn dừng hẳn?",
        opts3, ans3,
        "Suất điện động cảm ứng và dòng Foucault tỉ lệ thuận với tốc độ chuyển động của tấm dẫn qua từ trường; khi $v \\to 0$ thì lực hãm tiến về $0$, nên cần phanh cơ khí để giữ tàu đứng yên hoàn toàn.",
    )
    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Phanh điện từ dòng Foucault trên tàu lượn siêu tốc và tàu cao tốc",
        instruction=f"Dựa vào mô tả kĩ thuật dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Hệ thống phanh điện từ trên các tàu lượn siêu tốc hiện đại sử dụng các hàng nam châm vĩnh cửu mạnh đặt dọc theo "
            f"đoạn cuối đường ray. Khi các tấm đồng dày gắn dưới gầm toa tàu khối lượng $m = {fmt_tex(m_ton, 0)}$ tấn lướt qua khe từ trường "
            f"với tốc độ ban đầu $v_1 = {fmt_tex(v1_ms, 0)}\\text{{ m/s}}$, dòng điện cảm ứng Foucault xuất hiện trong tấm đồng sinh ra "
            f"lực từ ngược chiều chuyển động (theo định luật Lenz), hãm tốc êm ái mà không cần tiếp xúc cơ học."
        ],
        mcq=[q1, q2, q3],
    )


PART2_CLUSTERS_A: List[Tuple[str, str, bool, Callable[..., Dict[str, Any]]]] = [
    ("g11_c01_young_laser_lab", "waves", True, g11_c01_young_laser_lab),
    ("g11_c02_vinasat_telemetry", "waves", True, g11_c02_vinasat_telemetry),
    ("g11_c03_fiber_optics_em", "waves", True, g11_c03_fiber_optics_em),
    ("g11_c04_bamboo_flute_resonance", "waves", True, g11_c04_bamboo_flute_resonance),
    ("g11_c05_car_shock_absorber", "oscillation", True, g11_c05_car_shock_absorber),
    ("g11_c06_defibrillator_capacitor", "electric_field", True, g11_c06_defibrillator_capacitor),
    ("g11_c07_crt_electron_gun", "electric_field", False, g11_c07_crt_electron_gun),
    ("g11_c08_ev_usb_charger", "dc_circuits", True, g11_c08_ev_usb_charger),
    ("g11_c09_residential_power_line", "dc_circuits", True, g11_c09_residential_power_line),
    ("g11_c10_resistor_va_measurement", "dc_circuits", True, g11_c10_resistor_va_measurement),
    ("g11_c11_capacitive_keyboard", "electric_field", True, g11_c11_capacitive_keyboard),
    ("g11_c12_electric_guitar_pickup", "applied_em", True, g11_c12_electric_guitar_pickup),
    ("g11_c13_induction_cooktop_eddy", "applied_em", True, g11_c13_induction_cooktop_eddy),
    ("g11_c14_wireless_qi_charger", "applied_em", True, g11_c14_wireless_qi_charger),
    ("g11_c15_foucault_magnetic_brake", "applied_em", False, g11_c15_foucault_magnetic_brake),
]
