"""Grade 12 - 30 Independent Real-World Context Clusters for Part II (3 MCQ each = 90 MCQs)."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from ..svg_plotter import plot_current_balance, plot_pv_cycle, plot_radioactive_decay
from ..utils import (
    C_WATER,
    K_B,
    LN2,
    M_NEUTRON_U,
    M_PROTON_U,
    N_A,
    R_ATM,
    R_SI,
    UC2_MEV,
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


# ===========================================================================
# THERMAL PHYSICS CLUSTERS (C01 - C08)
# ===========================================================================
def c01_calorimeter_water(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_kg = rng.choice([0.25, 0.30, 0.40])
    c_val = rng.choice([4200, 3800, 2400])
    liq_name = {4200: "nước tinh khiết", 3800: "dung dịch muối loãng", 2400: "glycerin"}[c_val]
    dt_step = 5.0
    tau_step = 100
    p_w = m_kg * c_val * dt_step / tau_step
    t0 = 24.0
    rows = []
    for k in range(5):
        tk = k * tau_step
        qk = int(round(p_w * tk))
        tempk = t0 + k * dt_step
        rows.append([f"${tk}$", f"${qk}$", f"${fmt_tex(tempk, 1)}$"])

    ids = _mcq_ids(exam_id, start_num)
    # Q1: detail reading delta T at 300 s
    dt_300 = 3 * dt_step
    opts1, ans1 = make_numeric_mcq_options(
        rng, dt_300, [dt_300 - 5, dt_300 + 5, t0 + dt_300],
        lambda v: f"${fmt_tex(v, 1)}^\\circ\\text{{C}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ bảng số liệu thực nghiệm, độ tăng nhiệt độ của khối chất lỏng sau $300\\text{ s}$ đun nóng là bao nhiêu?",
        opts1, ans1,
        f"Tại $t = 0\\text{{ s}}$, nhiệt độ là ${fmt_tex(t0, 1)}^\\circ\\text{{C}}$; tại $t = 300\\text{{ s}}$, nhiệt độ là "
        f"${fmt_tex(t0 + dt_300, 1)}^\\circ\\text{{C}}$. Vậy $\\Delta T = {fmt_tex(t0 + dt_300, 1)} - {fmt_tex(t0, 1)} = {fmt_tex(dt_300, 1)}^\\circ\\text{{C}}$.",
    )
    # Q2: compute c
    opts2, ans2 = make_numeric_mcq_options(
        rng, float(c_val), [c_val * 0.5, c_val * 1.25, c_val * 0.8],
        lambda v: f"${fmt_int_tex(int(round(v)))}\\text{{ J/(kg}}\\cdot\\text{{K)}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Giá trị nhiệt dung riêng $c$ của {liq_name} xác định từ thí nghiệm là bao nhiêu?",
        opts2, ans2,
        f"Sau $400\\text{{ s}}$, $Q = {int(round(p_w * 400))}\\text{{ J}}$ và $\\Delta T = {fmt_tex(4 * dt_step, 1)}\\text{{ K}}$. "
        f"Do đó $c = \\frac{{Q}}{{m\\Delta T}} = \\frac{{{int(round(p_w * 400))}}}{{{fmt_tex(m_kg, 2)} \\cdot {fmt_tex(4 * dt_step, 1)}}} = {c_val}\\text{{ J/(kg}}\\cdot\\text{{K)}}$.",
    )
    # Q3: inference on heat loss
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Lớn hơn giá trị thực do độ tăng nhiệt độ $\\Delta T$ đo được nhỏ hơn khi không mất nhiệt.",
        [
            "Nhỏ hơn giá trị thực do nhiệt lượng $Q = \\mathcal{P}t$ bị tính thiếu.",
            "Không thay đổi vì công suất $\\mathcal{P}$ và khối lượng $m$ được giữ không đổi.",
            "Bằng đúng một nửa giá trị thực bất kể tỉ lệ hao phí nhiệt ra môi trường.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Trong thực tế luôn có một phần nhiệt lượng tỏa ra môi trường xung quanh. Nếu vẫn tính bằng công thức $c = \\frac{\\mathcal{P}t}{m\\Delta T}$ thì giá trị thu được sẽ như thế nào?",
        opts3, ans3,
        "Khi có thất thoát nhiệt ra môi trường, độ tăng nhiệt độ $\\Delta T$ nhỏ hơn giá trị lí tưởng; do $\\Delta T$ ở mẫu số nên kết quả tính $c$ sẽ lớn hơn giá trị thực.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm đo nhiệt dung riêng chất lỏng bằng nhiệt lượng kế điện",
        instruction=f"Dựa vào mô tả thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Một nhóm học sinh tiến hành thí nghiệm đo nhiệt dung riêng của {liq_name}. Nhóm cho khối lượng "
            f"$m = {fmt_tex(m_kg, 2)}\\text{{ kg}}$ chất lỏng vào bình nhiệt lượng kế điện có công suất tỏa nhiệt ổn định "
            f"$\\mathcal{{P}} = {fmt_tex(p_w, 1)}\\text{{ W}}$ và ghi lại nhiệt độ theo thời gian như bảng dưới đây (ban đầu coi như bỏ qua hao phí)."
        ],
        tables=[make_table(
            f"Bảng số liệu đo nhiệt độ {liq_name} theo thời gian",
            ["Thời gian $t$ ($\\text{s}$)", "Nhiệt lượng $Q = \\mathcal{P}t$ ($\\text{J}$)", "Nhiệt độ $T$ ($^\\circ\\text{C}$)"],
            rows,
        )],
        mcq=[q1, q2, q3],
    )


def c02_solar_water_heater(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    area = rng.choice([2.0, 2.5, 3.0])
    m_w = rng.choice([120, 150, 180])
    eff = rng.choice([0.50, 0.60])
    irr_noon = rng.choice([800, 900, 1000])  # W/m^2
    t_hrs = 2.0
    p_useful = irr_noon * area * eff
    q_useful = p_useful * (t_hrs * 3600.0)
    dt_c = q_useful / (m_w * C_WATER)
    t_init = 25.0
    t_final = t_init + dt_c

    rows = [
        ["08:00 – 10:00", f"${int(irr_noon * 0.6)}$", f"${int(eff * 100)}\\%$"],
        ["10:00 – 12:00", f"${irr_noon}$", f"${int(eff * 100)}\\%$"],
        ["12:00 – 14:00", f"${int(irr_noon * 0.9)}$", f"${int(eff * 100)}\\%$"],
        ["14:00 – 16:00", f"${int(irr_noon * 0.5)}$", f"${int(eff * 100)}\\%$"],
    ]

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, p_useful, [irr_noon * area, p_useful * 0.5, p_useful * 1.5],
        lambda v: f"${fmt_int_tex(int(round(v)))}\\text{{ W}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Trong khung giờ 10:00 – 12:00, công suất nhiệt có ích mà nước trong bình hấp thụ được là bao nhiêu?",
        opts1, ans1,
        f"Công suất nhiệt có ích: $\\mathcal{{P}}_i = H \\cdot I \\cdot S = {fmt_tex(eff, 2)} \\cdot {irr_noon} \\cdot {fmt_tex(area, 1)} = {int(round(p_useful))}\\text{{ W}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, dt_c, [dt_c / eff, dt_c * 0.5, dt_c + 10.0],
        lambda v: f"${fmt_tex(v, 1)}^\\circ\\text{{C}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Sau $2$ giờ phơi nắng trong khung giờ 10:00 – 12:00, nhiệt độ của ${m_w}\\text{{ kg}}$ nước trong bình tăng thêm khoảng bao nhiêu độ?",
        opts2, ans2,
        f"Nhiệt lượng có ích sau $2\\text{{ h}} = 7200\\text{{ s}}$: $Q = {int(round(p_useful))} \\cdot 7200 = {fmt_int_tex(int(round(q_useful)))}\\text{{ J}}$. "
        f"Độ tăng nhiệt độ $\\Delta t = \\frac{{Q}}{{mc}} = \\frac{{{fmt_int_tex(int(round(q_useful)))}}}{{{m_w} \\cdot 4200}} \\approx {fmt_tex(dt_c, 1)}^\\circ\\text{{C}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, t_final, [t_init + dt_c / eff, dt_c, t_final - 8.0],
        lambda v: f"${fmt_tex(v, 1)}^\\circ\\text{{C}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        f"Biết lúc 10:00 nhiệt độ ban đầu của nước trong bình là ${fmt_tex(t_init, 0)}^\\circ\\text{{C}}$, đến 12:00 nhiệt độ của nước đạt xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Nhiệt độ cuối $t_2 = t_1 + \\Delta t = {fmt_tex(t_init, 0)} + {fmt_tex(dt_c, 1)} \\approx {fmt_tex(t_final, 1)}^\\circ\\text{{C}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hiệu suất máy nước nóng năng lượng mặt trời gia đình",
        instruction=f"Đọc thông tin và bảng số liệu bức xạ mặt trời dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Một máy nước nóng năng lượng mặt trời có diện tích tấm thu nhiệt $S = {fmt_tex(area, 1)}\\text{{ m}}^2$ "
            f"dùng để làm nóng bình chứa $m = {m_w}\\text{{ kg}}$ nước (nhiệt dung riêng $c = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$). "
            f"Số liệu đo cường độ bức xạ mặt trời trung bình và hiệu suất chuyển hóa nhiệt trong một ngày nắng được cho ở bảng sau."
        ],
        tables=[make_table(
            "Bảng thông số bức xạ mặt trời và hiệu suất hấp thụ nhiệt theo khung giờ",
            ["Khung giờ", "Cường độ bức xạ $I$ ($\\text{W/m}^2$)", "Hiệu suất $H$"],
            rows,
        )],
        mcq=[q1, q2, q3],
    )


def c03_alloy_casting_foundry(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_al = rng.choice([2.0, 4.0, 5.0])
    t0 = 30.0
    t_melt = 660.0
    c_al = 880.0
    lam_al = 3.9e5  # J/kg
    q1_j = m_al * c_al * (t_melt - t0)
    q2_j = m_al * lam_al
    q_tot_kj = (q1_j + q2_j) / 1000.0
    eff = 0.75
    p_kw = rng.choice([5.0, 6.0, 8.0])
    t_min = (q_tot_kj / (p_kw * eff)) / 60.0

    t1 = make_table(
        "Bảng 1. Thông số nhiệt học của một số kim loại kĩ thuật",
        ["Kim loại", "Nhiệt độ nóng chảy ($^\\circ\\text{C}$)", "Nhiệt dung riêng ($\\text{J/(kg}\\cdot\\text{K)}$)", "Nhiệt nóng chảy riêng ($\\text{kJ/kg}$)"],
        [
            ["Nhôm ($\\text{Al}$)", "$660$", "$880$", "$390$"],
            ["Đồng ($\\text{Cu}$)", "$1085$", "$380$", "$205$"],
            ["Chì ($\\text{Pb}$)", "$327$", "$130$", "$25$"],
        ],
    )
    t2 = make_table(
        "Bảng 2. Thông số vận hành lò nung cảm ứng",
        ["Thông số", "Giá trị đo được"],
        [
            ["Khối lượng phôi nhôm nạp lò", f"${fmt_tex(m_al, 1)}\\text{{ kg}}$"],
            ["Nhiệt độ ban đầu của phôi", f"${fmt_tex(t0, 0)}^\\circ\\text{{C}}$"],
            ["Công suất điện tiêu thụ của lò", f"${fmt_tex(p_kw, 1)}\\text{{ kW}}$"],
            ["Hiệu suất nhiệt của lò", "$75\\%$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, q2_j / 1000.0, [q1_j / 1000.0, q_tot_kj, (q2_j / 1000.0) * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ kJ}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Nhiệt lượng cần thiết chỉ để làm nóng chảy hoàn toàn khối phôi nhôm khi đã đạt $660^\\circ\\text{C}$ là bao nhiêu?",
        opts1, ans1,
        f"Từ Bảng 1, $\\lambda_{{\\text{{Al}}}} = 390\\text{{ kJ/kg}}$. Nhiệt lượng nóng chảy $Q_{{\\text{{nc}}}} = \\lambda m = 390 \\cdot {fmt_tex(m_al, 1)} = {fmt_tex(q2_j / 1000.0, 0)}\\text{{ kJ}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, q_tot_kj, [q1_j / 1000.0, q2_j / 1000.0, q_tot_kj * 1.25],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kJ}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Tổng nhiệt lượng có ích tối thiểu để nung nóng khối nhôm từ ${fmt_tex(t0, 0)}^\\circ\\text{{C}}$ đến khi nóng chảy hoàn toàn ở $660^\\circ\\text{{C}}$ là bao nhiêu?",
        opts2, ans2,
        f"$Q = mc(660 - {fmt_tex(t0, 0)}) + \\lambda m = {fmt_tex(q1_j / 1000.0, 1)} + {fmt_tex(q2_j / 1000.0, 1)} = {fmt_tex(q_tot_kj, 1)}\\text{{ kJ}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, t_min, [t_min * eff, t_min * 1.5, t_min * 0.5],
        lambda v: f"${fmt_tex(v, 1)}$ phút",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Với lò nung có thông số ở Bảng 2, thời gian tối thiểu để làm nóng chảy hoàn toàn mẻ nhôm trên là bao nhiêu?",
        opts3, ans3,
        f"Công suất nhiệt có ích $\\mathcal{{P}}_i = 0{{,}}75 \\cdot {fmt_tex(p_kw, 1)} = {fmt_tex(p_kw * eff, 2)}\\text{{ kW}}$. "
        f"Thời gian $\\tau = \\frac{{{fmt_tex(q_tot_kj, 1)}}}{{{fmt_tex(p_kw * eff, 2)} \\cdot 60}} \\approx {fmt_tex(t_min, 1)}$ phút.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Quá trình nung chảy phôi nhôm trong lò đúc cảm ứng",
        instruction=f"Dựa vào Bảng 1 và Bảng 2 dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong một xưởng đúc chi tiết máy, kỹ sư cần nung chảy hoàn toàn một mẻ phôi nhôm tinh khiết bằng lò nung cảm ứng điện từ. "
            "Các thông số vật lí của kim loại và chế độ làm việc của lò được tổng hợp ở hai bảng sau."
        ],
        tables=[t1, t2],
        mcq=[q1, q2, q3],
    )


def c04_ice_cold_storage(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_w = rng.choice([2.0, 2.5, 3.0])
    t_w = rng.choice([30.0, 35.0, 40.0])
    m_ice = rng.choice([0.5, 0.6, 0.8])
    lam = 3.34e5
    # Check if all ice melts: Q_water_to_0 = m_w * 4200 * t_w vs Q_melt_ice = m_ice * lam
    q_water_to_0 = m_w * C_WATER * t_w
    q_melt_all = m_ice * lam
    # Ensure m_ice small enough that all ice melts and t_eq > 0
    if q_water_to_0 <= q_melt_all:
        m_ice = 0.4
        q_melt_all = m_ice * lam
    t_eq = (q_water_to_0 - q_melt_all) / ((m_w + m_ice) * C_WATER)
    m_ice_needed_for_0 = q_water_to_0 / lam

    tbl = make_table(
        "Bảng thông số nhiệt học của nước và nước đá ở áp suất tiêu chuẩn",
        ["Đại lượng", "Kí hiệu", "Giá trị"],
        [
            ["Nhiệt dung riêng của nước lỏng", "$c_{\\text{nước}}$", "$4200\\text{ J/(kg}\\cdot\\text{K)}$"],
            ["Nhiệt dung riêng của nước đá", "$c_{\\text{đá}}$", "$2100\\text{ J/(kg}\\cdot\\text{K)}$"],
            ["Nhiệt nóng chảy riêng của nước đá ở $0^\\circ\\text{C}$", "$\\lambda$", "$3{,}34\\times 10^5\\text{ J/kg}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, q_melt_all / 1000.0, [q_water_to_0 / 1000.0, (q_melt_all / 1000.0) * 0.5, (q_melt_all / 1000.0) * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kJ}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Nhiệt lượng cần thiết để làm tan chảy hoàn toàn ${fmt_tex(m_ice, 1)}\\text{{ kg}}$ nước đá ở $0^\\circ\\text{{C}}$ thành nước ở $0^\\circ\\text{{C}}$ là bao nhiêu?",
        opts1, ans1,
        f"Áp dụng $Q = \\lambda m_{{\\text{{đá}}}} = 3{{,}}34\\times 10^5 \\cdot {fmt_tex(m_ice, 1)} = {fmt_tex(q_melt_all / 1000.0, 1)}\\text{{ kJ}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_eq, [t_w * m_w / (m_w + m_ice), t_eq + 6.0, max(1.0, t_eq - 4.0)],
        lambda v: f"${fmt_tex(v, 1)}^\\circ\\text{{C}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "inference",
        "Khi hệ đạt trạng thái cân bằng nhiệt (bỏ qua trao đổi nhiệt với thùng và môi trường), nhiệt độ cuối cùng của nước trong thùng xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Vì $Q_{{\\text{{nước về }}0^\\circ\\text{{C}}}} = {fmt_tex(q_water_to_0 / 1000.0, 1)}\\text{{ kJ}} > Q_{{\\text{{tan đá}}}} = {fmt_tex(q_melt_all / 1000.0, 1)}\\text{{ kJ}}$ nên đá tan hết. "
        f"Từ $m_1 c (t_1 - t) = \\lambda m_2 + m_2 c t \\Rightarrow t = \\frac{{m_1 c t_1 - \\lambda m_2}}{{(m_1 + m_2)c}} \\approx {fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, m_ice_needed_for_0, [m_ice_needed_for_0 * 0.5, m_ice_needed_for_0 * 1.5, m_ice],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ kg}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        f"Cần thả tối thiểu bao nhiêu kilôgam nước đá ở $0^\\circ\\text{{C}}$ vào lượng nước ban đầu để nhiệt độ cân bằng của cả thùng hạ xuống đúng $0^\\circ\\text{{C}}$?",
        opts3, ans3,
        f"Để hạ nhiệt độ lượng nước ban đầu về $0^\\circ\\text{{C}}$: $\\lambda m_{{\\min}} = m_1 c t_1 \\Rightarrow m_{{\\min}} = \\frac{{{fmt_int_tex(int(q_water_to_0))}}}{{3{{,}}34\\times 10^5}} \\approx {fmt_tex(m_ice_needed_for_0, 2)}\\text{{ kg}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Làm lạnh nước bằng đá viên trong thùng bảo ôn",
        instruction=f"Dựa vào thông tin và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong một thùng bảo ôn cách nhiệt lí tưởng chứa $m_1 = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước ngọt ở nhiệt độ "
            f"$t_1 = {fmt_tex(t_w, 0)}^\\circ\\text{{C}}$. Người ta thả vào thùng một khối nước đá tinh khiết có khối lượng "
            f"$m_2 = {fmt_tex(m_ice, 1)}\\text{{ kg}}$ đang ở đúng nhiệt độ nóng chảy $0^\\circ\\text{{C}}$."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c05_induction_vs_electric_stove(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_w = rng.choice([1.5, 2.0, 2.5])
    t0 = 25.0
    q_need = m_w * C_WATER * (100.0 - t0)  # J
    p_ind, h_ind = 2000.0, 0.90
    p_ir, h_ir = 2000.0, 0.60
    t_ind = q_need / (p_ind * h_ind)
    t_ir = q_need / (p_ir * h_ir)
    e_ind_kwh = (p_ind * t_ind) / 3.6e6
    e_ir_kwh = (p_ir * t_ir) / 3.6e6
    diff_t = t_ir - t_ind

    tbl = make_table(
        "Bảng thông số thử nghiệm đun sôi nước trên các loại bếp điện",
        ["Loại bếp", "Công suất điện $\\mathcal{P}$ ($\\text{W}$)", "Hiệu suất nhiệt $H$", "Cơ chế làm nóng chính"],
        [
            ["Bếp từ (cảm ứng)", "$2000$", "$90\\%$", "Dòng điện Foucault ngay tại đáy nồi"],
            ["Bếp hồng ngoại", "$2000$", "$60\\%$", "Bức xạ nhiệt qua mặt kính sang đáy nồi"],
            ["Bếp điện trở cũ", "$1500$", "$50\\%$", "Dẫn nhiệt từ mâm nhiệt sang đáy nồi"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, t_ind, [q_need / p_ind, t_ir, t_ind * 0.5],
        lambda v: f"${int(round(v))}\\text{{ s}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Thời gian cần để bếp từ đun sôi ${fmt_tex(m_w, 1)}\\text{{ kg}}$ nước từ $25^\\circ\\text{{C}}$ lên $100^\\circ\\text{{C}}$ xấp xỉ bao nhiêu?",
        opts1, ans1,
        f"Nhiệt lượng có ích $Q = mc\\Delta t = {fmt_tex(m_w, 1)} \\cdot 4200 \\cdot 75 = {fmt_int_tex(int(q_need))}\\text{{ J}}$. "
        f"Với bếp từ: $\\tau_1 = \\frac{{Q}}{{H_1 \\mathcal{{P}}}} = \\frac{{{fmt_int_tex(int(q_need))}}}{{0{{,}}9 \\cdot 2000}} \\approx {int(round(t_ind))}\\text{{ s}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, diff_t, [t_ir, t_ind, diff_t * 0.5],
        lambda v: f"${int(round(v))}\\text{{ s}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "So với bếp hồng ngoại có cùng công suất $2000\\text{ W}$, bếp từ đun sôi lượng nước trên nhanh hơn bao nhiêu giây?",
        opts2, ans2,
        f"Thời gian của bếp hồng ngoại $\\tau_2 = \\frac{{Q}}{{0{{,}}6 \\cdot 2000}} \\approx {int(round(t_ir))}\\text{{ s}}$. "
        f"Bếp từ nhanh hơn $\\Delta\\tau = \\tau_2 - \\tau_1 \\approx {int(round(diff_t))}\\text{{ s}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, (e_ir_kwh - e_ind_kwh) * 1000.0, [e_ind_kwh * 1000.0, e_ir_kwh * 1000.0, (e_ir_kwh - e_ind_kwh) * 500.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ Wh}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Mỗi lần đun sôi lượng nước trên, dùng bếp từ tiết kiệm được bao nhiêu điện năng (tính theo $\\text{Wh}$) so với bếp hồng ngoại?",
        opts3, ans3,
        f"Điện năng bếp từ tiêu thụ: $A_1 = \\frac{{Q}}{{0{{,}}9 \\cdot 3600}} \\approx {fmt_tex(e_ind_kwh * 1000, 1)}\\text{{ Wh}}$; "
        f"bếp hồng ngoại: $A_2 = \\frac{{Q}}{{0{{,}}6 \\cdot 3600}} \\approx {fmt_tex(e_ir_kwh * 1000, 1)}\\text{{ Wh}}$. "
        f"Tiết kiệm $\\Delta A = A_2 - A_1 \\approx {fmt_tex((e_ir_kwh - e_ind_kwh) * 1000, 1)}\\text{{ Wh}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="So sánh hiệu suất và điện năng tiêu thụ của bếp từ và bếp hồng ngoại",
        instruction=f"Dựa vào bảng thông số thử nghiệm dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Một gia đình thử nghiệm đun sôi $m = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước từ nhiệt độ ban đầu $25^\\circ\\text{{C}}$ "
            f"lên $100^\\circ\\text{{C}}$ (lấy $c = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$, $1\\text{{ Wh}} = 3600\\text{{ J}}$) trên ba loại bếp điện khác nhau."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c06_steam_autoclave_sterilizer(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_steam = rng.choice([0.05, 0.08, 0.10])
    l_vap = 2.26e6
    m_w = rng.choice([2.0, 2.5, 3.0])
    t_w = 20.0
    # Steam at 100 C condenses and cools to t_eq:
    # m_steam * L + m_steam * c * (100 - t_eq) = m_w * c * (t_eq - t_w)
    q_cond = m_steam * l_vap
    t_eq = (m_steam * l_vap + m_steam * C_WATER * 100.0 + m_w * C_WATER * t_w) / ((m_steam + m_w) * C_WATER)

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, q_cond / 1000.0, [q_cond / 2000.0, q_cond / 500.0, m_steam * C_WATER * 80 / 1000.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kJ}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Khi ${fmt_tex(m_steam * 1000, 0)}\\text{{ g}}$ hơi nước ở $100^\\circ\\text{{C}}$ ngưng tụ hoàn toàn thành nước ở $100^\\circ\\text{{C}}$, nó tỏa ra nhiệt lượng bao nhiêu?",
        opts1, ans1,
        f"Nhiệt lượng ngưng tụ tỏa ra $Q_1 = L m_h = 2{{,}}26\\times 10^6 \\cdot {fmt_tex(m_steam, 2)} = {fmt_tex(q_cond / 1000.0, 1)}\\text{{ kJ}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_eq, [t_w + q_cond / (m_w * C_WATER), t_eq - 5.0, t_eq + 8.0],
        lambda v: f"${fmt_tex(v, 1)}^\\circ\\text{{C}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "inference",
        "Sau khi ngưng tụ hoàn toàn và đạt cân bằng nhiệt (bỏ qua thất thoát nhiệt ra bình), nhiệt độ cuối cùng của nước trong bình xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Từ $m_h L + m_h c (100 - t) = m_n c (t - {fmt_tex(t_w, 0)})$ suy ra "
        f"$t = \\frac{{m_h L + 100 m_h c + {fmt_tex(t_w, 0)} m_n c}}{{(m_h + m_n)c}} \\approx {fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Vì hơi nước ở $100^\\circ\\text{C}$ khi ngưng tụ tỏa thêm nhiệt hóa hơi riêng rất lớn ($2{,}26\\times 10^6\\text{ J/kg}$) trước khi nguội đi.",
        [
            "Vì hơi nước có nhiệt dung riêng lớn gấp $10$ lần nước lỏng.",
            "Vì hơi nước có khối lượng riêng lớn hơn nước lỏng ở cùng nhiệt độ.",
            "Vì nhiệt độ của hơi nước ở áp suất khí quyển luôn lớn hơn $200^\\circ\\text{C}$.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Tại sao trong thực tế, bỏng do hơi nước ở $100^\\circ\\text{C}$ lại gây tổn thương nghiêm trọng hơn nhiều so với bỏng bởi cùng khối lượng nước sôi ở $100^\\circ\\text{C}$?",
        opts3, ans3,
        "Trước khi giảm nhiệt độ từ $100^\\circ\\text{C}$ xuống nhiệt độ da, hơi nước phải ngưng tụ thành lỏng và giải phóng lượng nhiệt rất lớn $Q = Lm$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Ứng dụng sự ngưng tụ hơi nước trong truyền nhiệt và tiệt trùng y tế",
        instruction=f"Đọc thông tin dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trong thiết bị gia nhiệt bằng hơi nước ở bệnh viện, người ta dẫn $m_h = {fmt_tex(m_steam * 1000, 0)}\\text{{ g}}$ hơi nước "
            f"ở $100^\\circ\\text{{C}}$ vào một bình cách nhiệt đang chứa $m_n = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước ở nhiệt độ $20^\\circ\\text{{C}}$. "
            f"Cho nhiệt dung riêng của nước $c = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$ và nhiệt hóa hơi riêng của nước ở $100^\\circ\\text{{C}}$ là "
            f"$L = 2{{,}}26\\times 10^6\\text{{ J/kg}}$."
        ],
        mcq=[q1, q2, q3],
    )


def c07_geothermal_heat_engine(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    q1_mw = rng.choice([80.0, 100.0, 120.0])
    eff_pct = rng.choice([20, 25, 30])
    p_elec = q1_mw * eff_pct / 100.0
    q2_mw = q1_mw - p_elec
    e_day_mwh = p_elec * 24.0

    tbl = make_table(
        "Bảng thông số vận hành 3 tổ máy của nhà máy điện địa nhiệt",
        ["Tổ máy", "Công suất nhiệt nhận $P_{Q1}$ ($\\text{MW}$)", "Công suất điện phát $P_{\\text{đ}}$ ($\\text{MW}$)", "Nhiệt độ nguồn nóng ($^\\circ\\text{C}$)"],
        [
            ["Tổ máy A", f"${fmt_tex(q1_mw, 0)}$", f"${fmt_tex(p_elec, 0)}$", "$227$"],
            ["Tổ máy B", f"${fmt_tex(q1_mw * 0.8, 0)}$", f"${fmt_tex(q1_mw * 0.8 * (eff_pct - 5) / 100.0, 1)}$", "$187$"],
            ["Tổ máy C", f"${fmt_tex(q1_mw * 1.2, 0)}$", f"${fmt_tex(q1_mw * 1.2 * (eff_pct + 5) / 100.0, 1)}$", "$277$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, float(eff_pct), [eff_pct + 5, eff_pct - 5, 100 - eff_pct],
        lambda v: f"${fmt_tex(v, 0)}\\%$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Hiệu suất chuyển hóa nhiệt thành điện năng của Tổ máy A bằng bao nhiêu?",
        opts1, ans1,
        f"Hiệu suất $H_A = \\frac{{P_{{\\text{{đ}}}}}}{{P_{{Q1}}}} \\cdot 100\\% = \\frac{{{fmt_tex(p_elec, 0)}}}{{{fmt_tex(q1_mw, 0)}}} \\cdot 100\\% = {eff_pct}\\%$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, q2_mw, [p_elec, q1_mw, q2_mw * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ MW}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Công suất nhiệt thải ra tháp giải nhiệt (nguồn lạnh) của Tổ máy A bằng bao nhiêu?",
        opts2, ans2,
        f"Công suất nhiệt thải $P_{{Q2}} = P_{{Q1}} - P_{{\\text{{đ}}}} = {fmt_tex(q1_mw, 0)} - {fmt_tex(p_elec, 0)} = {fmt_tex(q2_mw, 0)}\\text{{ MW}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, e_day_mwh, [q1_mw * 24.0, q2_mw * 24.0, e_day_mwh * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ MWh}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Nếu Tổ máy A chạy ổn định liên tục trong $1$ ngày đêm ($24$ giờ), điện năng mà tổ máy này phát lên lưới là bao nhiêu?",
        opts3, ans3,
        f"Điện năng phát ra $E = P_{{\\text{{đ}}}} \\cdot t = {fmt_tex(p_elec, 0)} \\cdot 24 = {fmt_tex(e_day_mwh, 0)}\\text{{ MWh}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hiệu suất năng lượng của nhà máy điện địa nhiệt",
        instruction=f"Dựa vào thông tin và bảng số liệu vận hành dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Nhà máy điện địa nhiệt hoạt động như một động cơ nhiệt, hấp thụ nhiệt lượng từ dòng hơi nước nóng dưới lòng đất "
            "để quay tua-bin phát điện và thải phần nhiệt thừa ra tháp làm mát. Thông số đo được ở 3 tổ máy cho trong bảng dưới đây."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c08_metal_quenching_oil(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_steel = rng.choice([1.0, 1.5, 2.0])
    c_steel = 460.0
    t_steel = rng.choice([700.0, 800.0])
    m_oil = rng.choice([8.0, 10.0])
    c_oil = 2000.0
    t_oil = 25.0
    t_eq = (m_steel * c_steel * t_steel + m_oil * c_oil * t_oil) / (m_steel * c_steel + m_oil * c_oil)
    q_exch_kj = m_oil * c_oil * (t_eq - t_oil) / 1000.0

    tbl = make_table(
        "Bảng thông số quá trình tôi chi tiết thép trong bể dầu",
        ["Đối tượng", "Khối lượng ($\\text{kg}$)", "Nhiệt dung riêng ($\\text{J/(kg}\\cdot\\text{K)}$)", "Nhiệt độ ban đầu ($^\\circ\\text{C}$)"],
        [
            ["Chi tiết thép", f"${fmt_tex(m_steel, 1)}$", "$460$", f"${fmt_tex(t_steel, 0)}$"],
            ["Dầu tôi công nghiệp", f"${fmt_tex(m_oil, 1)}$", "$2000$", f"${fmt_tex(t_oil, 0)}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, t_steel + 273, [t_steel - 273, t_steel + 25, t_oil + 273],
        lambda v: f"${int(round(v))}\\text{{ K}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Nhiệt độ ban đầu của chi tiết thép trước khi nhúng vào bể dầu tính theo thang nhiệt độ Kelvin là bao nhiêu?",
        opts1, ans1,
        f"$T = t + 273 = {fmt_tex(t_steel, 0)} + 273 = {int(t_steel + 273)}\\text{{ K}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, t_eq, [t_eq + 12.0, t_eq - 8.0, (t_steel + t_oil) / 2.0],
        lambda v: f"${fmt_tex(v, 1)}^\\circ\\text{{C}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "inference",
        "Bỏ qua nhiệt lượng trao đổi với bể chứa và môi trường, nhiệt độ cân bằng của dầu và chi tiết thép sau khi tôi xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Từ $m_1 c_1 (t_1 - t) = m_2 c_2 (t - t_2) \\Rightarrow t = \\frac{{{fmt_tex(m_steel, 1)}\\cdot 460 \\cdot {fmt_tex(t_steel, 0)} + {fmt_tex(m_oil, 1)}\\cdot 2000 \\cdot 25}}{{{fmt_tex(m_steel, 1)}\\cdot 460 + {fmt_tex(m_oil, 1)}\\cdot 2000}} \\approx {fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, q_exch_kj, [q_exch_kj * 0.5, q_exch_kj * 1.5, m_steel * c_steel * t_steel / 1000.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kJ}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Nhiệt lượng mà chi tiết thép đã tỏa ra cho dầu trong quá trình tôi xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Nhiệt lượng tỏa ra bằng nhiệt lượng dầu thu vào: $Q = m_2 c_2 (t - t_2) = {fmt_tex(m_oil, 1)} \\cdot 2000 \\cdot ({fmt_tex(t_eq, 2)} - 25) \\approx {fmt_tex(q_exch_kj, 1)}\\text{{ kJ}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Trao đổi nhiệt trong quy trình tôi thép bằng dầu công nghiệp",
        instruction=f"Dựa vào thông tin và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Để tăng độ cứng cho bánh răng thép, người ta nung đỏ chi tiết thép rồi nhúng ngập hoàn toàn vào bể dầu tôi "
            "công nghiệp. Các thông số ban đầu của chi tiết thép và dầu được cho ở bảng sau."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ===========================================================================
# IDEAL GAS CLUSTERS (C09 - C16)
# ===========================================================================
def c09_medical_oxygen_cylinder(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Classic V-SAT style 2-table medical oxygen cylinder cluster!
    v_cyl = rng.choice([40.0, 50.0])  # L
    p_init = rng.choice([150.0, 120.0])  # atm
    p_min = 10.0  # atm (residual pressure)
    t_room_c = 27
    t_room_k = t_room_c + 273
    flow_l_min = rng.choice([4.0, 5.0, 8.0])  # L/min at 1 atm, 27 C

    # Usable volume at 1 atm (isothermal Boyle): V_use = (p_init - p_min) * V_cyl / 1 atm
    v_use_l = (p_init - p_min) * v_cyl
    dur_min = v_use_l / flow_l_min
    dur_hr = dur_min / 60.0
    n_init = (p_init * v_cyl) / (R_ATM * t_room_k)
    m_o2_kg = n_init * 32e-3

    t1 = make_table(
        "Bảng 1. Thông số kĩ thuật của bình khí Oxygen y tế chuẩn",
        ["Thông số", "Giá trị"],
        [
            ["Dung tích lòng bình ($V$)", f"${fmt_tex(v_cyl, 0)}\\text{{ L}}$"],
            ["Áp suất nạp ban đầu ($p_1$)", f"${fmt_tex(p_init, 0)}\\text{{ atm}}$"],
            ["Áp suất dư tối thiểu cần thay bình ($p_{\\min}$)", f"${fmt_tex(p_min, 0)}\\text{{ atm}}$"],
            ["Nhiệt độ phòng bệnh ($t$)", f"${t_room_c}^\\circ\\text{{C}}$"],
        ],
    )
    t2 = make_table(
        "Bảng 2. Chế độ thở khí Oxygen theo chỉ định (ở áp suất $p_0 = 1\\text{ atm}$, $27^\\circ\\text{C}$)",
        ["Mức độ hỗ trợ hô hấp", "Lưu lượng khí thở ($\\text{L/phút}$)", "Ghi chú lâm sàng"],
        [
            ["Mức nhẹ (ống thông mũi)", "$2{,}0$", "Bệnh nhân tỉnh táo"],
            ["Mức trung bình (mặt nạ thở)", f"${fmt_tex(flow_l_min, 1)}$", "Áp dụng cho bệnh nhân đang theo dõi"],
            ["Mức cao (mặt nạ có túi dự trữ)", "$10{,}0$", "Cấp cứu suy hô hấp"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, v_use_l, [p_init * v_cyl, (p_init + p_min) * v_cyl, v_use_l * 0.5],
        lambda v: f"${fmt_int_tex(int(round(v)))}\\text{{ L}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Tổng thể tích khí Oxygen hữu ích (quy về áp suất khí quyển $1\\text{ atm}$ ở $27^\\circ\\text{C}$) mà bình cung cấp được trước khi phải thay bình là bao nhiêu?",
        opts1, ans1,
        f"Theo định luật Boyle, thể tích khí hữu ích xả ra ở $p_0 = 1\\text{{ atm}}$ là: "
        f"$V_{{\\text{{dùng}}}} = \\frac{{(p_1 - p_{{\\min}})V}}{{p_0}} = ({fmt_tex(p_init, 0)} - {fmt_tex(p_min, 0)}) \\cdot {fmt_tex(v_cyl, 0)} = {fmt_int_tex(int(round(v_use_l)))}\\text{{ L}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, dur_hr, [(p_init * v_cyl) / (flow_l_min * 60.0), dur_hr * 0.5, dur_hr * 2.0],
        lambda v: f"${fmt_tex(v, 1)}$ giờ",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Nếu bệnh nhân thở liên tục ở mức trung bình (${fmt_tex(flow_l_min, 1)}\\text{{ L/phút}}$), một bình khí trên dùng được trong thời gian khoảng bao lâu?",
        opts2, ans2,
        f"Thời gian sử dụng: $\\tau = \\frac{{V_{{\\text{{dùng}}}}}}{{Q_{{\\text{{lưu lượng}}}}}} = \\frac{{{fmt_int_tex(int(round(v_use_l)))}}}{{{fmt_tex(flow_l_min, 1)}}} = {int(round(dur_min))}\\text{{ phút}} \\approx {fmt_tex(dur_hr, 1)}$ giờ.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, m_o2_kg, [m_o2_kg * 0.5, m_o2_kg * 2.0, n_init * 16e-3],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ kg}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Cho khối lượng mol của khí $\\text{O}_2$ là $M = 32\\text{ g/mol}$ và $R = 0{,}082\\text{ atm}\\cdot\\text{L/(mol}\\cdot\\text{K)}$. Khối lượng khí Oxygen ban đầu chứa trong bình xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Số mol khí ban đầu $n = \\frac{{p_1 V}}{{RT}} = \\frac{{{fmt_tex(p_init, 0)} \\cdot {fmt_tex(v_cyl, 0)}}}{{0{{,}}082 \\cdot 300}} \\approx {fmt_tex(n_init, 1)}\\text{{ mol}}$. "
        f"Khối lượng khí $m = nM \\approx {fmt_tex(n_init, 1)} \\cdot 32\\times 10^{{-3}} \\approx {fmt_tex(m_o2_kg, 2)}\\text{{ kg}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Tính toán lưu lượng và thời gian sử dụng bình khí Oxygen y tế",
        instruction=f"Dựa vào Bảng 1 và Bảng 2 dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong khoa Hồi sức tích cực, khí Oxygen ($\\text{O}_2$) được nén ở áp suất cao trong các bình thép chịu lực "
            "và hạ áp qua van điều áp xuống áp suất khí quyển $p_0 = 1\\text{ atm}$ để cấp cho bệnh nhân. "
            "Coi khí $\\text{O}_2$ là khí lí tưởng và quá trình cấp khí có nhiệt độ ổn định theo nhiệt độ phòng."
        ],
        tables=[t1, t2],
        mcq=[q1, q2, q3],
    )


def c10_stratospheric_weather_balloon(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    v0 = rng.choice([4.0, 5.0, 6.0])  # m^3
    p0, t0_c = 100.0, 27
    p1, t1_c = 50.0, -3
    p2, t2_c = 20.0, -53
    t0_k, t1_k, t2_k = t0_c + 273, t1_c + 273, t2_c + 273
    v1 = v0 * (p0 / p1) * (t1_k / t0_k)
    v2 = v0 * (p0 / p2) * (t2_k / t0_k)
    n_mol = (p0 * 1e3 * v0) / (R_SI * t0_k)

    tbl = make_table(
        "Bảng thông số khí quyển ghi nhận bởi cảm biến trên bóng thám không",
        ["Độ cao $h$ ($\\text{km}$)", "Áp suất khí quyển $p$ ($\\text{kPa}$)", "Nhiệt độ không khí $t$ ($^\\circ\\text{C}$)"],
        [
            ["$0$ (mặt đất)", f"${fmt_tex(p0, 0)}$", f"${t0_c}$"],
            ["$5{{,}}5$", f"${fmt_tex(p1, 0)}$", f"${t1_c}$"],
            ["$12{{,}}0$", f"${fmt_tex(p2, 0)}$", f"${t2_c}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, v1, [v0 * (p0 / p1), v1 * 0.5, v2],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ m}}^3$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Khi bóng bay lên đến độ cao $5{,}5\\text{ km}$, thể tích của quả bóng bằng bao nhiêu?",
        opts1, ans1,
        f"Đổi $T_0 = {t0_k}\\text{{ K}}$, $T_1 = {t1_k}\\text{{ K}}$. Theo phương trình trạng thái: "
        f"$V_1 = V_0 \\frac{{p_0 T_1}}{{p_1 T_0}} = {fmt_tex(v0, 1)} \\cdot \\frac{{100 \\cdot {t1_k}}}{{50 \\cdot {t0_k}}} = {fmt_tex(v1, 1)}\\text{{ m}}^3$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, v2, [v0 * (p0 / p2), v2 * 0.5, v1],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ m}}^3$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Tại độ cao $12{,}0\\text{ km}$, thể tích của quả bóng đạt giá trị xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Với $T_2 = {t2_c} + 273 = {t2_k}\\text{{ K}}$: "
        f"$V_2 = V_0 \\frac{{p_0 T_2}}{{p_2 T_0}} = {fmt_tex(v0, 1)} \\cdot \\frac{{100 \\cdot {t2_k}}}{{20 \\cdot {t0_k}}} \\approx {fmt_tex(v2, 2)}\\text{{ m}}^3$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, n_mol, [n_mol * 0.5, n_mol * 2.0, n_mol * 1.25],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ mol}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Lấy $R = 8{,}31\\text{ J/(mol}\\cdot\\text{K)}$. Số mol khí Helium đã được bơm vào quả bóng lúc ở mặt đất xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Từ phương trình Clapeyron $n = \\frac{{p_0 V_0}}{{RT_0}} = \\frac{{100\\times 10^3 \\cdot {fmt_tex(v0, 1)}}}{{8{{,}}31 \\cdot {t0_k}}} \\approx {fmt_tex(n_mol, 0)}\\text{{ mol}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Theo dõi bóng thám không khí tượng ở tầng đối lưu và bình lưu",
        instruction=f"Dựa vào mô tả và bảng số liệu khí quyển dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trạm khí tượng thả một quả bóng thám không vỏ đàn hồi chứa khí Helium có thể tích ban đầu ở mặt đất là "
            f"$V_0 = {fmt_tex(v0, 1)}\\text{{ m}}^3$. Coi áp suất và nhiệt độ khí trong bóng luôn cân bằng với không khí xung quanh "
            f"và lượng khí trong bóng không rò rỉ trong suốt hành trình bay lên."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c11_boyle_syringe_experiment(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    pv_const = rng.choice([2400.0, 3000.0, 3600.0])  # kPa * mL
    vols = [30.0, 25.0, 20.0, 15.0, 12.0]
    rows = []
    for i, v in enumerate(vols, start=1):
        p = pv_const / v
        rows.append([f"{i}", f"${fmt_tex(v, 1)}$", f"${fmt_tex(p, 1)}$"])
    v_target = 10.0
    p_target = pv_const / v_target
    n_mmol = (pv_const * 1e-3) / (R_SI * 300.0) * 1000.0  # mmol (since 1 kPa * 1 mL = 10^-3 J)

    tbl = make_table(
        "Bảng số liệu thí nghiệm kiểm chứng định luật Boyle ở nhiệt độ phòng $27^\\circ\\text{C}$",
        ["Lần đo", "Thể tích $V$ ($\\text{mL}$)", "Áp suất $p$ ($\\text{kPa}$)"],
        rows,
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, pv_const, [pv_const * 0.5, pv_const * 2.0, pv_const * 0.1],
        lambda v: f"${fmt_int_tex(int(round(v)))}\\text{{ kPa}}\\cdot\\text{{mL}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ bảng số liệu, giá trị tích $pV$ của khối khí trong suốt thí nghiệm bằng bao nhiêu?",
        opts1, ans1,
        f"Kiểm tra ở các lần đo: $p \\cdot V = {fmt_tex(pv_const / 30.0, 1)} \\cdot 30{{,}}0 = {fmt_int_tex(int(pv_const))}\\text{{ kPa}}\\cdot\\text{{mL}}$ (không đổi).",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, p_target, [p_target * 0.5, p_target * 1.5, pv_const / 12.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ kPa}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Nếu tiếp tục đẩy chậm pít-tông nén khí đẳng nhiệt xuống thể tích $V = 10{,}0\\text{ mL}$ thì số chỉ của áp kế sẽ là bao nhiêu?",
        opts2, ans2,
        f"Áp dụng định luật Boyle: $p = \\frac{{pV}}{{V}} = \\frac{{{fmt_int_tex(int(pv_const))}}}{{10{{,}}0}} = {fmt_tex(p_target, 0)}\\text{{ kPa}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, n_mmol, [n_mmol * 10.0, n_mmol * 0.5, n_mmol * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mmol}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Lấy $R = 8{,}31\\text{ J/(mol}\\cdot\\text{K)}$. Số milimol ($\\text{mmol}$) khí bị nhốt trong xi-lanh xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Chú ý $1\\text{{ kPa}}\\cdot\\text{{mL}} = 10^3\\text{{ Pa}} \\cdot 10^{{-6}}\\text{{ m}}^3 = 10^{{-3}}\\text{{ J}}$, nên $pV = {fmt_tex(pv_const * 1e-3, 2)}\\text{{ J}}$. "
        f"Suy ra $n = \\frac{{pV}}{{RT}} = \\frac{{{fmt_tex(pv_const * 1e-3, 2)}}}{{8{{,}}31 \\cdot 300}} \\approx {fmt_tex(n_mmol, 2)}\\times 10^{{-3}}\\text{{ mol}} = {fmt_tex(n_mmol, 2)}\\text{{ mmol}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm kiểm chứng định luật Boyle bằng xi-lanh và áp kế số",
        instruction=f"Dựa vào bảng kết quả đo thực nghiệm dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong bài thực hành Vật lí 12, học sinh dùng xi-lanh chia độ nối với cảm biến áp suất điện tử để khảo sát "
            "mối liên hệ giữa áp suất $p$ và thể tích $V$ của một lượng không khí xác định khi đẩy pít-tông thật chậm "
            "(đảm bảo nhiệt độ khí luôn bằng nhiệt độ phòng $27^\\circ\\text{C}$)."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c12_charles_isobaric_lab(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    k_vt = rng.choice([0.10, 0.12, 0.15])  # mL / K
    temps_c = [17, 27, 47, 67, 87]
    rows = []
    for tc in temps_c:
        tk = tc + 273
        v_ml = k_vt * tk
        rows.append([f"${tc}$", f"${tk}$", f"${fmt_tex(v_ml, 1)}$"])
    t_ask_c = 127
    t_ask_k = t_ask_c + 273
    v_ask = k_vt * t_ask_k

    tbl = make_table(
        "Bảng số liệu đo thể tích khối khí theo nhiệt độ ở áp suất không đổi $p = 100\\text{ kPa}$",
        ["Nhiệt độ $t$ ($^\\circ\\text{C}$)", "Nhiệt độ $T$ ($\\text{K}$)", "Thể tích $V$ ($\\text{mL}$)"],
        rows,
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, k_vt, [k_vt * 2.0, k_vt * 0.5, k_vt * 10.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mL/K}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ bảng số liệu, tỉ số không đổi $\\frac{V}{T}$ của khối khí trong thí nghiệm bằng bao nhiêu?",
        opts1, ans1,
        f"Lấy số liệu tại $T = 300\\text{{ K}}$: $\\frac{{V}}{{T}} = \\frac{{{fmt_tex(k_vt * 300, 1)}}}{{300}} = {fmt_tex(k_vt, 2)}\\text{{ mL/K}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, v_ask, [k_vt * t_ask_c, v_ask * 0.5, v_ask + 10.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ mL}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Nếu tiếp tục đun nóng đẳng áp khối khí đến nhiệt độ $t = {t_ask_c}^\\circ\\text{{C}}$ thì thể tích khối khí đạt bao nhiêu?",
        opts2, ans2,
        f"Đổi $T = {t_ask_c} + 273 = {t_ask_k}\\text{{ K}}$. Theo định luật Charles: $V = \\left(\\frac{{V}}{{T}}\\right)T = {fmt_tex(k_vt, 2)} \\cdot {t_ask_k} = {fmt_tex(v_ask, 1)}\\text{{ mL}}$.",
    )
    # Work done from 27 C to 87 C: p * delta V (J)
    dv_ml = k_vt * (360 - 300)
    w_j = 100e3 * (dv_ml * 1e-6)
    opts3, ans3 = make_numeric_mcq_options(
        rng, w_j, [w_j * 10.0, w_j * 0.5, w_j * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ J}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Độ lớn công cơ học mà khối khí thực hiện khi giãn nở đẳng áp từ nhiệt độ $27^\\circ\\text{C}$ lên $87^\\circ\\text{C}$ là bao nhiêu?",
        opts3, ans3,
        f"Độ tăng thể tích $\\Delta V = {fmt_tex(k_vt * 360, 1)} - {fmt_tex(k_vt * 300, 1)} = {fmt_tex(dv_ml, 1)}\\text{{ mL}} = {fmt_tex(dv_ml, 1)}\\times 10^{{-6}}\\text{{ m}}^3$. "
        f"Công $|A| = p\\Delta V = 100\\times 10^3 \\cdot {fmt_tex(dv_ml, 1)}\\times 10^{{-6}} = {fmt_tex(w_j, 2)}\\text{{ J}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Thí nghiệm kiểm chứng định luật Charles về quá trình đẳng áp",
        instruction=f"Dựa vào bảng số liệu thí nghiệm dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Một học sinh khảo sát sự phụ thuộc của thể tích $V$ vào nhiệt độ $T$ của một lượng khí lí tưởng "
            "bị giam trong xi-lanh thủy tinh có pít-tông chuyển động rất nhẹ, luôn cân bằng với áp suất khí quyển $p = 100\\text{ kPa}$."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c13_car_airbag_deployment(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    v_l = rng.choice([60.0, 65.0, 70.0])
    p_kpa = rng.choice([120.0, 130.0, 140.0])
    t_c = 27
    t_k = 300
    n_n2 = (p_kpa * 1e3 * v_l * 1e-3) / (R_SI * t_k)
    m_n2_g = n_n2 * 28.0
    v_rms = math.sqrt(3.0 * R_SI * t_k / 28e-3)

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, n_n2, [n_n2 * 0.5, n_n2 * 2.0, (p_kpa * v_l) / (R_SI * t_c)],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mol}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Số mol khí Nitrogen ($\\text{N}_2$) tối thiểu cần sinh ra để làm căng đầy túi khí đạt thông số trên là bao nhiêu?",
        opts1, ans1,
        f"Đổi $V = {fmt_tex(v_l, 0)}\\times 10^{{-3}}\\text{{ m}}^3$, $p = {fmt_tex(p_kpa, 0)}\\times 10^3\\text{{ Pa}}$, $T = 300\\text{{ K}}$. "
        f"$n = \\frac{{pV}}{{RT}} = \\frac{{{fmt_tex(p_kpa * v_l, 0)}}}{{8{{,}}31 \\cdot 300}} \\approx {fmt_tex(n_n2, 2)}\\text{{ mol}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, m_n2_g, [n_n2 * 14.0, m_n2_g * 0.5, m_n2_g * 1.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ g}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Biết khối lượng mol của khí $\\text{N}_2$ là $28\\text{ g/mol}$, khối lượng khí $\\text{N}_2$ nạp đầy túi khí xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Khối lượng khí $m = nM \\approx {fmt_tex(n_n2, 2)} \\cdot 28 \\approx {fmt_tex(m_n2_g, 1)}\\text{{ g}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, v_rms, [v_rms * 0.5, v_rms * 1.5, math.sqrt(R_SI * t_k / 28e-3)],
        lambda v: f"${int(round(v))}\\text{{ m/s}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Tốc độ căn quân phương của các phân tử khí $\\text{N}_2$ trong túi khí ở nhiệt độ $27^\\circ\\text{C}$ xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"$v_{{\\text{{rms}}}} = \\sqrt{{\\frac{{3RT}}{{M}}}} = \\sqrt{{\\frac{{3 \\cdot 8{{,}}31 \\cdot 300}}{{28\\times 10^{{-3}}}}}} \\approx {int(round(v_rms))}\\text{{ m/s}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hệ thống túi khí an toàn trên ô tô và khí lí tưởng",
        instruction=f"Đọc tình huống kĩ thuật dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Khi ô tô gặp va chạm mạnh, cảm biến gia tốc kích hoạt phản ứng phân hủy nhanh $\\text{{NaN}}_3$ sinh ra khí "
            f"Nitrogen ($\\text{{N}}_2$) bơm căng túi khí bảo vệ người lái chỉ trong khoảng $30\\text{{ ms}}$. "
            f"Ở trạng thái căng đầy, túi khí có thể tích $V = {fmt_tex(v_l, 0)}\\text{{ L}}$, áp suất $p = {fmt_tex(p_kpa, 0)}\\text{{ kPa}}$ "
            f"và nhiệt độ ổn định ở $t = 27^\\circ\\text{{C}}$ (lấy $R = 8{{,}}31\\text{{ J/(mol}}\\cdot\\text{{K)}}$)."
        ],
        mcq=[q1, q2, q3],
    )


def c14_scuba_diving_decompression(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    h_work = rng.choice([20, 30, 40])
    p0_atm = 1.0
    # 10 m water ~ 1 atm (with rho=1000, g=10, 1 atm = 10^5 Pa)
    p_work = p0_atm + h_work / 10.0
    v_lung = rng.choice([4.0, 5.0])  # L
    v_surface_if_held = v_lung * p_work
    v_tank = 12.0
    p_tank = 200.0
    rate_surface = 20.0  # L/min at 1 atm
    # At depth h_work, consumption rate in surface-equivalent L/min is rate_surface * p_work
    # Usable air until tank reaches 40 atm: (200 - 40)*12 L at 1 atm
    usable_l = (p_tank - 40.0) * v_tank
    dive_min = usable_l / (rate_surface * p_work)

    tbl = make_table(
        "Bảng áp suất thủy tĩnh theo độ sâu dưới nước (lấy $p_0 = 1\\text{ atm} = 10^5\\text{ Pa}$, $\\rho g = 10^4\\text{ Pa/m}$)",
        ["Độ sâu $h$ ($\\text{m}$)", "Áp suất tổng cộng $p$ ($\\text{atm}$)", "Lưu lượng tiêu thụ quy đổi ($\\text{L/phút}$ ở $1\\text{ atm}$)"],
        [
            ["$0$ (mặt nước)", "$1{,}0$", "$20$"],
            ["$10$", "$2{,}0$", "$40$"],
            [f"${h_work}$", f"${fmt_tex(p_work, 1)}$", f"${int(rate_surface * p_work)}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, v_surface_if_held, [v_lung, v_lung * (p_work - 1), v_surface_if_held * 0.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ L}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Nếu thợ lặn hít đầy ${fmt_tex(v_lung, 1)}\\text{{ L}}$ khí ở độ sâu ${h_work}\\text{{ m}}$ rồi nín thở ngoi nhanh lên mặt nước (coi nhiệt độ không đổi), lượng khí đó có xu hướng giãn nở tới thể tích bao nhiêu?",
        opts1, ans1,
        f"Theo định luật Boyle: $V_2 = V_1 \\frac{{p_1}}{{p_0}} = {fmt_tex(v_lung, 1)} \\cdot {fmt_tex(p_work, 1)} = {fmt_tex(v_surface_if_held, 1)}\\text{{ L}}$ (gây nguy cơ chấn thương phổi nếu nín thở).",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, dive_min, [usable_l / rate_surface, (p_tank * v_tank) / (rate_surface * p_work), dive_min * 0.5],
        lambda v: f"${fmt_tex(v, 0)}$ phút",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "inference",
        f"Thợ lặn mang bình khí dung tích $12\\text{{ L}}$ nén ở $200\\text{{ atm}}$ và phải kết thúc lặn khi áp suất bình giảm xuống $40\\text{{ atm}}$. Thời gian lặn tối đa ở độ sâu ${h_work}\\text{{ m}}$ là bao nhiêu?",
        opts2, ans2,
        f"Lượng khí dùng được quy về $1\\text{{ atm}}$ là $V_{{\\text{{dùng}}}} = (200 - 40)\\cdot 12 = {int(usable_l)}\\text{{ L}}$. "
        f"Ở độ sâu ${h_work}\\text{{ m}}$, lưu lượng tiêu thụ là ${int(rate_surface * p_work)}\\text{{ L/phút}}$ nên $\\tau = \\frac{{{int(usable_l)}}}{{{int(rate_surface * p_work)}}} = {fmt_tex(dive_min, 0)}$ phút.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Thở ra đều đặn và ngoi lên chậm rãi để khí trong phổi thoát dần, tránh giãn nở đột ngột theo định luật Boyle.",
        [
            "Nín thở thật chặt để giữ nguyên áp suất khí trong phổi bằng áp suất ở đáy biển.",
            "Ngoi lên càng nhanh càng tốt để nhiệt độ cơ thể không bị giảm.",
            "Hít thêm thật sâu khí nén ngay trước khi ngoi nhanh lên mặt nước.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vì sao nguyên tắc an toàn số một của môn lặn bình khí khi ngoi từ vùng nước sâu lên mặt thoáng là không bao giờ được nín thở?",
        opts3, ans3,
        "Khi ngoi lên, áp suất nước giảm nhanh nên theo định luật Boyle khí bị giữ kín trong phổi sẽ giãn nở thể tích mạnh gây vỡ phế nang; cần thở ra đều và ngoi chậm.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Áp suất khí thở và nguyên tắc an toàn của thợ lặn biển sâu",
        instruction=f"Dựa vào thông tin và bảng áp suất theo độ sâu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Khi thợ lặn xuống sâu dưới biển, van điều áp (regulator) tự động cung cấp khí thở có áp suất bằng đúng "
            "áp suất thủy tĩnh của nước ở độ sâu đó để lồng ngực có thể hít thở bình thường. Càng xuống sâu, lượng khí "
            "tiêu thụ quy đổi về mặt thoáng càng tăng theo bảng số liệu sau."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c15_tire_pressure_tpms(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p1_kpa = rng.choice([220.0, 240.0, 250.0])
    t1_c = 27
    t1_k = 300
    t2_c = rng.choice([57, 67, 77])
    t2_k = t2_c + 273
    p2_kpa = p1_kpa * (t2_k / t1_k)
    pct_inc = (p2_kpa - p1_kpa) / p1_kpa * 100.0
    # Suppose driver bleeds air at hot temperature t2_c back down to p1_kpa, then next morning at t1_c what is p3?
    p3_kpa = p1_kpa * (t1_k / t2_k)

    tbl = make_table(
        "Bảng dữ liệu cảm biến áp suất lốp TPMS ghi nhận trong hành trình đường dài",
        ["Thời điểm kiểm tra", "Nhiệt độ khí trong lốp ($^\\circ\\text{C}$)", "Áp suất tuyệt đối đo được ($\\text{kPa}$)"],
        [
            ["Lúc xuất phát (sáng sớm)", f"${t1_c}$", f"${fmt_tex(p1_kpa, 1)}$"],
            ["Sau 1 giờ chạy cao tốc", "$42$", f"${fmt_tex(p1_kpa * 315.0 / 300.0, 1)}$"],
            ["Trưa nắng (sau 3 giờ chạy)", f"${t2_c}$", f"${fmt_tex(p2_kpa, 1)}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, pct_inc, [pct_inc * 2.0, (t2_c - t1_c) / t1_c * 100.0, pct_inc * 0.5],
        lambda v: f"${fmt_tex(v, 1)}\\%$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ lúc xuất phát đến trưa nắng (coi thể tích lốp không đổi), áp suất khí trong lốp đã tăng thêm bao nhiêu phần trăm?",
        opts1, ans1,
        f"Vì quá trình đẳng tích: $\\frac{{\\Delta p}}{{p_1}} = \\frac{{T_2 - T_1}}{{T_1}} = \\frac{{{t2_k} - {t1_k}}}{{{t1_k}}} \\cdot 100\\% = {fmt_tex(pct_inc, 1)}\\%$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, p3_kpa, [p1_kpa, p2_kpa, p3_kpa - 25.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kPa}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "inference",
        f"Giả sử lúc trưa nắng (${t2_c}^\\circ\\text{{C}}$) tài xế xả bớt khí để áp suất lốp hạ về đúng ${fmt_tex(p1_kpa, 1)}\\text{{ kPa}}$. Đến sáng hôm sau khi nhiệt độ lốp nguội về ${t1_c}^\\circ\\text{{C}}$, áp suất lốp sẽ tụt xuống còn bao nhiêu?",
        opts2, ans2,
        f"Sau khi xả khí, lượng khí còn lại biến đổi đẳng tích từ $({fmt_tex(p1_kpa, 1)}\\text{{ kPa}}, {t2_k}\\text{{ K}})$ về $T_1 = {t1_k}\\text{{ K}}$: "
        f"$p_3 = {fmt_tex(p1_kpa, 1)} \\cdot \\frac{{{t1_k}}}{{{t2_k}}} \\approx {fmt_tex(p3_kpa, 1)}\\text{{ kPa}}$ (bị non hơi!).",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Chỉ nên bơm hoặc đo chỉnh áp suất lốp khi lốp đang nguội để đúng chuẩn thiết kế của nhà sản xuất.",
        [
            "Nên xả bớt khí ngay sau khi chạy cao tốc để giảm áp suất về mức nguội.",
            "Nhiệt độ tăng gấp đôi theo độ Celsius sẽ làm áp suất lốp tăng gấp đôi.",
            "Cảm biến TPMS hoạt động nhờ phản ứng phân hạch hạt nhân bên trong van lốp.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Từ kết quả phân tích trên, khuyến cáo kĩ thuật nào sau đây là đúng đối với người lái ô tô?",
        opts3, ans3,
        "Áp suất chuẩn được nhà sản xuất quy định ở trạng thái lốp nguội; nếu xả hơi khi lốp đang nóng sẽ khiến lốp bị thiếu áp suất khi nguội lại.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Biến đổi áp suất lốp ô tô qua hệ thống cảm biến TPMS",
        instruction=f"Dựa vào bảng dữ liệu cảm biến TPMS dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Hệ thống giám sát áp suất lốp TPMS giúp tài xế theo dõi liên tục nhiệt độ và áp suất không khí bên trong lốp xe. "
            "Trong quá trình xe chạy đường dài trên cao tốc mùa hè, ma sát với mặt đường làm khí trong lốp nóng lên đáng kể "
            "trong khi thể tích khoang lốp coi như không đổi."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c16_helium_gas_cycle_svg(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # 4-state rectangular cycle on (p-V): (1) (V1,p1) -> (2) (V1,p2) -> (3) (V2,p2) -> (4) (V2,p1) -> (1)
    p1 = rng.choice([1.0, 2.0])
    p2 = 2.0 * p1
    v1 = rng.choice([4.0, 6.0])
    v2 = 2.0 * v1
    t1 = 300
    t2 = 2 * t1
    t3 = 4 * t1
    # Net work per cycle = (p2 - p1) * (V2 - V1) in atm*L -> * 101.3 J
    w_net_j = (p2 - p1) * (v2 - v1) * 101.3
    w_23_j = p2 * (v2 - v1) * 101.3

    fname = f"p2-c16-pv-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_pv_cycle(
            states=[("1", v1, p1), ("2", v1, p2), ("3", v2, p2), ("4", v2, p1)],
            transitions=[(0, 1, "isochoric"), (1, 2, "isobaric"), (2, 3, "isochoric"), (3, 0, "isobaric")],
            out_path=str(asset_dir / fname),
            unit_p="atm",
            unit_v="L",
            title="Chu trình khí Helium 4 trạng thái trên đồ thị (p – V)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, float(t3), [float(t2), float(t1), float(t1 * 3)],
        lambda v: f"${int(round(v))}\\text{{ K}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Biết nhiệt độ tuyệt đối của khí ở trạng thái $(1)$ là $T_1 = {t1}\\text{{ K}}$, nhiệt độ của khối khí ở trạng thái $(3)$ bằng bao nhiêu?",
        opts1, ans1,
        f"Áp dụng phương trình trạng thái giữa $(1)$ và $(3)$: "
        f"$T_3 = T_1 \\frac{{p_3 V_3}}{{p_1 V_1}} = {t1} \\cdot 2 \\cdot 2 = {t3}\\text{{ K}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, w_23_j, [w_net_j, w_23_j * 0.5, w_23_j * 1.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ J}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Độ lớn công mà khối khí thực hiện trong quá trình giãn nở đẳng áp $(2) \\to (3)$ là bao nhiêu?",
        opts2, ans2,
        f"Công đẳng áp $|A_{{23}}| = p_2(V_2 - V_1) = {fmt_tex(p2, 1)} \\cdot ({fmt_tex(v2 - v1, 1)}) \\cdot 101{{,}}3 = {fmt_tex(w_23_j, 1)}\\text{{ J}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, w_net_j, [w_23_j, w_net_j * 2.5, w_net_j * 0.5],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ J}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Công có ích thực hiện bởi khối khí sau mỗi chu trình khép kín $(1) \\to (2) \\to (3) \\to (4) \\to (1)$ bằng diện tích hình chữ nhật giới hạn bởi chu trình trên đồ thị $(p - V)$ và có giá trị là bao nhiêu?",
        opts3, ans3,
        f"Công có ích mỗi chu trình $A' = (p_2 - p_1)(V_2 - V_1) = ({fmt_tex(p2 - p1, 1)}) \\cdot ({fmt_tex(v2 - v1, 1)}) \\cdot 101{{,}}3 = {fmt_tex(w_net_j, 1)}\\text{{ J}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Phân tích chu trình nhiệt động 4 trạng thái của khí Helium",
        instruction=f"Quan sát đồ thị $(p - V)$ và đọc dữ kiện dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Một mô hình động cơ nhiệt dùng khí lí tưởng Helium làm tác nhân thực hiện chu trình khép kín gồm hai quá trình "
            f"đẳng tích và hai quá trình đẳng áp $(1) \\to (2) \\to (3) \\to (4) \\to (1)$ như đồ thị $(p - V)$ dưới đây. "
            f"Biết $T_1 = {t1}\\text{{ K}}$ và lấy $1\\text{{ atm}}\\cdot\\text{{L}} = 101{{,}}3\\text{{ J}}$."
        ],
        image=img_url,
        image_caption="Đồ thị chu trình $4$ trạng thái của khí Helium trong hệ tọa độ $(p - V)$." if img_url else None,
        mcq=[q1, q2, q3],
    )


# ===========================================================================
# MAGNETISM & EM INDUCTION CLUSTERS (C17 - C23)
# ===========================================================================
def c17_eds_maglev_train(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Classic V-SAT inspired 2-table EDS Maglev train cluster!
    m_car_ton = rng.choice([25.0, 30.0])  # tons
    weight_kn = m_car_ton * 10.0  # kN (g = 10)
    v_liftoff = 150  # km/h
    b_sc = rng.choice([4.0, 5.0])  # T
    n_coil = 200
    s_coil = 0.20  # m^2
    dt_pass = 0.01  # s (time for magnet to pass a track coil at high speed)
    # Approximate peak induced EMF in a track coil: |e| = N * B * S / dt
    e_track = n_coil * b_sc * s_coil / dt_pass
    r_coil = 8.0
    i_track = e_track / r_coil

    t1 = make_table(
        "Bảng 1. Lực nâng từ đo được trên mỗi toa tàu đệm từ EDS theo tốc độ chuyển động",
        ["Tốc độ tàu $v$ ($\\text{km/h}$)", "Lực nâng từ $F_{\\text{nâng}}$ ($\\text{kN}$)", "Trạng thái vận hành"],
        [
            ["$50$", f"${fmt_tex(weight_kn * 0.35, 0)}$", "Chạy trên bánh cao su phụ"],
            ["$100$", f"${fmt_tex(weight_kn * 0.72, 0)}$", "Bắt đầu giảm tải lên bánh xe"],
            [f"${v_liftoff}$", f"${fmt_tex(weight_kn, 0)}$", "Tàu bắt đầu bay lơ lửng khỏi ray"],
            ["$300$", f"${fmt_tex(weight_kn * 1.15, 0)}$", "Bay ổn định ở khe hở $10\\text{ cm}$"],
        ],
    )
    t2 = make_table(
        "Bảng 2. Thông số cụm nam châm siêu dẫn và cuộn dây cảm ứng hình số 8 trên đường ray",
        ["Thông số", "Giá trị"],
        [
            ["Cảm ứng từ cực đại của nam châm siêu dẫn ($B$)", f"${fmt_tex(b_sc, 1)}\\text{{ T}}$"],
            ["Số vòng mỗi cuộn dây cảm ứng trên ray ($N$)", f"${n_coil}$ vòng"],
            ["Diện tích hiệu dụng mỗi vòng dây ($S$)", f"${fmt_tex(s_coil, 2)}\\text{{ m}}^2$"],
            ["Thời gian từ trường quét qua cuộn dây ở tốc độ hành trình ($\\Delta t$)", "$0{,}01\\text{ s}$"],
            ["Điện trở hiệu dụng của cuộn dây trên ray ($R$)", f"${fmt_tex(r_coil, 1)}\\ \\Omega$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_text_mcq_options(
        rng,
        "Hiện tượng cảm ứng điện từ (định luật Faraday – Lenz) sinh dòng điện cảm ứng trong cuộn dây trên đường ray tạo lực đẩy từ nâng tàu.",
        [
            "Lực đẩy Archimedes của dòng không khí nén bên dưới gầm tàu.",
            "Lực hút tĩnh điện Coulomb giữa thân tàu tích điện dương và mặt ray tích điện âm.",
            "Lực đẩy hạt nhân mạnh giữa các nam châm siêu dẫn và thanh ray thép.",
        ],
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Lực nâng giúp tàu đệm từ EDS bay lơ lửng phía trên đường ray khi đạt tốc độ từ $150\\text{ km/h}$ trở lên có nguồn gốc từ nguyên lí vật lí nào?",
        opts1, ans1,
        "Khi nam châm siêu dẫn gắn trên tàu chạy nhanh qua các cuộn dây hình số 8 đặt dọc đường ray, từ thông biến thiên mạnh sinh ra dòng điện cảm ứng; theo định luật Lenz, dòng cảm ứng này tạo lực từ đẩy nâng toa tàu lên.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, e_track / 1000.0, [(e_track / 1000.0) * 0.5, (e_track / 1000.0) * 0.1, (e_track / 1000.0) * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ kV}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Dựa vào Bảng 2, giả sử từ thông qua một cuộn dây trên ray tăng đều từ $0$ đến giá trị cực đại $NBS$ trong thời gian $\\Delta t = 0{,}01\\text{ s}$. Độ lớn suất điện động cảm ứng trung bình xuất hiện trong cuộn dây đó là bao nhiêu?",
        opts2, ans2,
        f"Theo định luật Faraday: $|e_c| = \\frac{{NBS}}{{\\Delta t}} = \\frac{{{n_coil} \\cdot {fmt_tex(b_sc, 1)} \\cdot {fmt_tex(s_coil, 2)}}}{{0{{,}}01}} = {fmt_int_tex(int(e_track))}\\text{{ V}} = {fmt_tex(e_track / 1000.0, 1)}\\text{{ kV}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, m_car_ton, [m_car_ton * 0.5, m_car_ton * 1.5, m_car_ton * 2.0],
        lambda v: f"${fmt_tex(v, 0)}$ tấn",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Từ Bảng 1 (lấy $g = 10\\text{ m/s}^2$), khối lượng của mỗi toa tàu đệm từ EDS nói trên bằng bao nhiêu?",
        opts3, ans3,
        f"Tàu bắt đầu cất cánh lơ lửng khi lực nâng từ cân bằng trọng lượng toa tàu: $P = F_{{\\text{{nâng}}}} = {fmt_tex(weight_kn, 0)}\\text{{ kN}} = {fmt_int_tex(int(weight_kn * 1000))}\\text{{ N}}$. "
        f"Suy ra $m = \\frac{{P}}{{g}} = {fmt_int_tex(int(m_car_ton * 1000))}\\text{{ kg}} = {fmt_tex(m_car_ton, 0)}$ tấn.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Nguyên lí cảm ứng điện từ trên tàu đệm từ siêu dẫn EDS",
        instruction=f"Dựa vào Bảng 1 và Bảng 2 dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Tàu đệm từ siêu tốc công nghệ treo điện động (EDS — như tuyến SCMaglev Nhật Bản) sử dụng các cuộn nam châm siêu dẫn "
            "làm lạnh sâu gắn trên thân tàu di chuyển qua dãy cuộn dây dẫn hình số 8 lắp dọc hai bên thành đường ray. "
            "Khi tàu chạy đủ nhanh, lực nâng cảm ứng thắng trọng lực giúp tàu lơ lửng không ma sát ở độ cao khoảng $10\\text{ cm}$."
        ],
        tables=[t1, t2],
        mcq=[q1, q2, q3],
    )


def c18_current_balance_lab(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    b_t = rng.choice([0.05, 0.08, 0.10])
    l_cm = 10.0
    l_m = l_cm / 100.0
    g = 10.0
    currents = [1.0, 2.0, 3.0, 4.0]
    rows = []
    for i_a in currents:
        f_n = b_t * i_a * l_m
        dm_g = (f_n / g) * 1000.0
        rows.append([f"${fmt_tex(i_a, 1)}$", f"${fmt_tex(dm_g, 2)}$", f"${fmt_tex(f_n, 4)}$"])

    dm_3 = (b_t * 3.0 * l_m / g) * 1000.0
    fname = f"p2-c18-bal-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_current_balance(
            i_val=3.0, l_cm=l_cm, delta_m_g=dm_3, b_label="B = ?",
            out_path=str(asset_dir / fname),
            title="Bộ thí nghiệm cân dòng điện đo B",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    tbl = make_table(
        f"Bảng kết quả đo lực từ với đoạn dây dài $l = {fmt_tex(l_cm, 0)}\\text{{ cm}}$ đặt vuông góc từ trường đều ($g = 10\\text{{ m/s}}^2$)",
        ["Cường độ dòng điện $I$ ($\\text{A}$)", "Độ tăng số chỉ cân $\\Delta m$ ($\\text{g}$)", "Độ lớn lực từ $F = \\Delta m \\cdot g$ ($\\text{N}$)"],
        rows,
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, b_t * 1000.0, [b_t * 500.0, b_t * 2000.0, b_t * 100.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ mT}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ bảng số liệu thực nghiệm, độ lớn cảm ứng từ $B$ trong khe nam châm chữ U là bao nhiêu?",
        opts1, ans1,
        f"Từ $F = BIl \\Rightarrow B = \\frac{{F}}{{Il}} = \\frac{{{fmt_tex(b_t * 2.0 * l_m, 4)}}}{{2{{,}}0 \\cdot 0{{,}}10}} = {fmt_tex(b_t, 2)}\\text{{ T}} = {fmt_tex(b_t * 1000.0, 0)}\\text{{ mT}}$.",
    )
    dm_5 = (b_t * 5.0 * l_m / g) * 1000.0
    opts2, ans2 = make_numeric_mcq_options(
        rng, dm_5, [dm_5 * 0.5, dm_5 * 2.0, dm_3],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ g}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Nếu điều chỉnh nguồn điện để dòng điện chạy qua đoạn dây bằng $I = 5{,}0\\text{ A}$ thì số chỉ cân điện tử tăng thêm bao nhiêu gam so với lúc $I = 0$?",
        opts2, ans2,
        f"Vì $\\Delta m$ tỉ lệ thuận với $I$: $\\Delta m = \\frac{{BIl}}{{g}} = \\frac{{{fmt_tex(b_t, 2)} \\cdot 5{{,}}0 \\cdot 0{{,}}10}}{{10}} = {fmt_tex(dm_5 * 1e-3, 5)}\\text{{ kg}} = {fmt_tex(dm_5, 2)}\\text{{ g}}$.",
    )
    dm_30deg = (b_t * 4.0 * l_m * 0.5 / g) * 1000.0
    opts3, ans3 = make_numeric_mcq_options(
        rng, dm_30deg, [dm_30deg * 2.0, dm_30deg * math.sqrt(3), 0.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ g}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Giữ dòng điện $I = 4{,}0\\text{ A}$ nhưng xoay khung dây nằm ngang hợp với đường sức từ một góc $\\alpha = 30^\\circ$. Độ tăng số chỉ của cân khi đó là bao nhiêu?",
        opts3, ans3,
        f"Khi dây hợp góc $30^\\circ$ với $\\vec{{B}}$, $F' = BIl\\sin 30^\\circ = 0{{,}}5 F$, do đó $\\Delta m' = 0{{,}}5 \\cdot {fmt_tex(dm_30deg * 2.0, 2)} = {fmt_tex(dm_30deg, 2)}\\text{{ g}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Phân tích số liệu thí nghiệm cân dòng điện đo cảm ứng từ",
        instruction=f"Dựa vào sơ đồ và bảng số liệu thí nghiệm dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong bài thực hành đo độ lớn cảm ứng từ bằng cân dòng điện (chương trình Vật lí 12), học sinh đặt nam châm "
            "chữ U lên đĩa cân điện tử, nhấn nút trừ bì về $0{,}00\\text{ g}$, rồi thay đổi cường độ dòng điện $I$ chạy qua "
            "đoạn dây dẫn dài $l = 10\\text{ cm}$ nằm ngang trong khe từ."
        ],
        image=img_url,
        image_caption="Sơ đồ bố trí thí nghiệm cân dòng điện." if img_url else None,
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c19_mri_superconducting_coil(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    b_mri = rng.choice([1.5, 3.0])
    i_test = rng.choice([4.0, 5.0])
    l_cm = 20.0
    f_wire = b_mri * i_test * (l_cm / 100.0)
    # Flux through a test sensor loop (N=50, S=4 cm^2) perpendicular to B
    n_s = 50
    s_cm2 = 4.0
    phi_mwb = n_s * b_mri * (s_cm2 * 1e-4) * 1000.0
    # Quench event: B drops to 0 in dt = 20 s -> induced EMF in sensor loop
    dt_q = 20.0
    e_quench_mv = (phi_mwb / dt_q)  # mWb/s = mV

    tbl = make_table(
        "Bảng thông số kĩ thuật so sánh các dòng máy chụp cộng hưởng từ (MRI) y tế",
        ["Dòng máy MRI", "Cảm ứng từ buồng chụp $B$ ($\\text{T}$)", "Nhiệt độ làm lạnh cuộn siêu dẫn ($\\text{K}$)", "Chất làm lạnh"],
        [
            ["MRI từ trường thấp", "$0{,}5$", "$4{,}2$", "Helium lỏng"],
            ["MRI lâm sàng tiêu chuẩn", "$1{,}5$", "$4{,}2$", "Helium lỏng"],
            ["MRI nghiên cứu phân giải cao", "$3{,}0$", "$4{,}2$", "Helium lỏng"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, f_wire, [f_wire * 0.5, f_wire * 2.0, f_wire * 10.0],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ N}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Trong buồng chụp của máy MRI có cảm ứng từ đều $B = {fmt_tex(b_mri, 1)}\\text{{ T}}$, một đoạn dây dẫn thử dài $20\\text{{ cm}}$ đặt vuông góc với $\\vec{{B}}$ và mang dòng điện $I = {fmt_tex(i_test, 1)}\\text{{ A}}$ chịu lực từ có độ lớn bằng bao nhiêu?",
        opts1, ans1,
        f"Lực từ $F = BIl = {fmt_tex(b_mri, 1)} \\cdot {fmt_tex(i_test, 1)} \\cdot 0{{,}}20 = {fmt_tex(f_wire, 2)}\\text{{ N}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, phi_mwb, [phi_mwb * 0.5, phi_mwb * 2.0, phi_mwb / n_s],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ mWb}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Đặt một cuộn dây cảm biến gồm $N = 50$ vòng, diện tích mỗi vòng $S = 4\\text{{ cm}}^2$ sao cho mặt phẳng vòng dây vuông góc với từ trường $B = {fmt_tex(b_mri, 1)}\\text{{ T}}$. Từ thông gửi qua cuộn cảm biến là bao nhiêu?",
        opts2, ans2,
        f"Từ thông $\\Phi = NBS = 50 \\cdot {fmt_tex(b_mri, 1)} \\cdot 4\\times 10^{{-4}} = {fmt_tex(phi_mwb * 1e-3, 4)}\\text{{ Wb}} = {fmt_tex(phi_mwb, 1)}\\text{{ mWb}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, e_quench_mv, [e_quench_mv * 2.0, e_quench_mv * 0.5, phi_mwb],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ mV}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Trong sự cố xả từ khẩn cấp (quench), từ trường trong buồng MRI giảm đều từ giá trị trên về $0$ trong thời gian $20\\text{ s}$. Độ lớn suất điện động cảm ứng xuất hiện trong cuộn cảm biến nói trên là bao nhiêu?",
        opts3, ans3,
        f"Độ lớn suất điện động cảm ứng $|e_c| = \\frac{{|\\Delta\\Phi|}}{{\\Delta t}} = \\frac{{{fmt_tex(phi_mwb, 1)}\\text{{ mWb}}}}{{20\\text{{ s}}}} = {fmt_tex(e_quench_mv, 2)}\\text{{ mV}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Từ trường siêu dẫn trong máy chụp cộng hưởng từ MRI",
        instruction=f"Dựa vào thông tin và bảng thông số máy MRI dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Máy chụp cộng hưởng từ (MRI) tạo ra từ trường đều cực mạnh bên trong buồng chụp bằng các cuộn dây siêu dẫn "
            "được làm lạnh bằng Helium lỏng ở $4{,}2\\text{ K}$ ($-268{,}8^\\circ\\text{C}$). Vì từ trường rất lớn, bệnh nhân "
            "và nhân viên y tế tuyệt đối không được mang vật liệu sắt từ vào phòng chụp."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c20_hydroelectric_ac_generator(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    n_turns = rng.choice([200, 400])
    s_m2 = rng.choice([0.05, 0.08])
    b_t = rng.choice([0.2, 0.25])
    f_hz = 50
    omega = 2.0 * math.pi * f_hz
    phi0 = n_turns * b_t * s_m2
    e0 = omega * phi0
    e_rms = e0 / math.sqrt(2.0)

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, phi0, [phi0 * 0.5, phi0 * 2.0, phi0 / n_turns],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ Wb}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Từ thông cực đại $\\Phi_0$ gửi qua khung dây của mô hình máy phát điện là bao nhiêu?",
        opts1, ans1,
        f"Từ thông cực đại $\\Phi_0 = NBS = {n_turns} \\cdot {fmt_tex(b_t, 2)} \\cdot {fmt_tex(s_m2, 2)} = {fmt_tex(phi0, 2)}\\text{{ Wb}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, e0, [e_rms, e0 * 0.5, phi0 * f_hz],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ V}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Lấy $\\pi \\approx 3{,}1416$. Suất điện động cực đại $E_0$ do máy phát tạo ra xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Tần số góc $\\omega = 2\\pi f = 100\\pi\\text{{ rad/s}}$. Suất điện động cực đại $E_0 = \\omega\\Phi_0 = 100\\pi \\cdot {fmt_tex(phi0, 2)} \\approx {fmt_tex(e0, 1)}\\text{{ V}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, e_rms, [e0, e0 * 0.5, e_rms * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ V}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Giá trị hiệu dụng $E$ của suất điện động xoay chiều đo được bằng vôn kế xoay chiều lí tưởng ở hai đầu khung dây xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Suất điện động hiệu dụng $E = \\frac{{E_0}}{{\\sqrt{{2}}}} \\approx \\frac{{{fmt_tex(e0, 1)}}}{{1{{,}}4142}} \\approx {fmt_tex(e_rms, 1)}\\text{{ V}}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Mô hình máy phát điện xoay chiều một pha",
        instruction=f"Đọc dữ kiện về mô hình máy phát điện xoay chiều dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Một mô hình máy phát điện xoay chiều gồm khung dây phẳng có $N = {n_turns}$ vòng dây, diện tích mỗi vòng "
            f"$S = {fmt_tex(s_m2, 2)}\\text{{ m}}^2$, quay đều trong từ trường đều có độ lớn cảm ứng từ $B = {fmt_tex(b_t, 2)}\\text{{ T}}$ "
            f"với trục quay vuông góc với đường sức từ. Tần số dòng điện xoay chiều phát ra đạt chuẩn lưới điện Việt Nam là $f = 50\\text{{ Hz}}$."
        ],
        mcq=[q1, q2, q3],
    )


def c21_high_voltage_500kv_grid(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p_mw = rng.choice([100.0, 200.0])
    r_ohm = rng.choice([25.0, 40.0])
    # Compute power loss at 110 kV, 220 kV, 500 kV (in MW)
    dp_110 = (p_mw ** 2 * r_ohm) / (110.0 ** 2)
    dp_220 = (p_mw ** 2 * r_ohm) / (220.0 ** 2)
    dp_500 = (p_mw ** 2 * r_ohm) / (500.0 ** 2)
    eff_500 = (1.0 - dp_500 / p_mw) * 100.0
    ratio_220_500 = (500.0 / 220.0) ** 2

    tbl = make_table(
        f"Bảng công suất hao phí khi truyền tải $\\mathcal{{P}} = {fmt_tex(p_mw, 0)}\\text{{ MW}}$ qua đường dây $R = {fmt_tex(r_ohm, 0)}\\ \\Omega$ ($\\cos\\varphi = 1$)",
        ["Cấp điện áp truyền tải $U$ ($\\text{kV}$)", "Cường độ dòng điện $I = \\mathcal{P}/U$ ($\\text{A}$)", "Công suất hao phí $\\Delta\\mathcal{P}$ ($\\text{MW}$)"],
        [
            ["$110$", f"${fmt_tex(p_mw * 1e3 / 110.0, 1)}$", f"${fmt_tex(dp_110, 2)}$"],
            ["$220$", f"${fmt_tex(p_mw * 1e3 / 220.0, 1)}$", f"${fmt_tex(dp_220, 2)}$"],
            ["$500$", f"${fmt_tex(p_mw * 1e3 / 500.0, 1)}$", f"${fmt_tex(dp_500, 2)}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, eff_500, [100.0 - eff_500, (1.0 - dp_220 / p_mw) * 100.0, max(50.0, eff_500 - 4.0)],
        lambda v: f"${fmt_tex(v, 2)}\\%$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Hiệu suất truyền tải điện năng trên đường dây ở cấp điện áp $500\\text{ kV}$ đạt xấp xỉ bao nhiêu?",
        opts1, ans1,
        f"Hiệu suất $H = \\left(1 - \\frac{{\\Delta\\mathcal{{P}}}}{{\\mathcal{{P}}}}\\right)\\cdot 100\\% = \\left(1 - \\frac{{{fmt_tex(dp_500, 2)}}}{{{fmt_tex(p_mw, 0)}}}\\right)\\cdot 100\\% \\approx {fmt_tex(eff_500, 2)}\\%$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, ratio_220_500, [500.0 / 220.0, 4.0, ratio_220_500 * 2.0],
        lambda v: f"${fmt_tex(v, 2)}$ lần",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Khi nâng cấp điện áp truyền tải từ $220\\text{ kV}$ lên $500\\text{ kV}$, công suất hao phí trên đường dây giảm đi xấp xỉ bao nhiêu lần?",
        opts2, ans2,
        f"Tỉ số giảm hao phí $\\frac{{\\Delta\\mathcal{{P}}_{{220}}}}{{\\Delta\\mathcal{{P}}_{{500}}}} = \\left(\\frac{{500}}{{220}}\\right)^2 \\approx {fmt_tex(ratio_220_500, 2)}$ lần.",
    )
    n_ratio = 500.0 / 20.0
    opts3, ans3 = make_numeric_mcq_options(
        rng, n_ratio, [n_ratio * 2.0, n_ratio * 0.5, 500.0 / 110.0],
        lambda v: f"${fmt_tex(v, 0)}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Để nâng điện áp phát từ $20\\text{ kV}$ của tổ máy lên $500\\text{ kV}$ hòa lưới Bắc – Nam bằng máy biến áp lí tưởng, tỉ số số vòng dây $\\frac{N_2}{N_1}$ phải bằng bao nhiêu?",
        opts3, ans3,
        f"Với máy biến áp lí tưởng: $\\frac{{N_2}}{{N_1}} = \\frac{{U_2}}{{U_1}} = \\frac{{500}}{{20}} = {fmt_tex(n_ratio, 0)}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hiệu suất truyền tải điện năng trên đường dây siêu cao áp 500 kV",
        instruction=f"Dựa vào thông tin và bảng số liệu truyền tải điện dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Đường dây siêu cao áp $500\\text{{ kV}}$ đóng vai trò xương sống trong truyền tải điện năng đường dài từ các "
            f"nhà máy phát điện tới các trung tâm phụ tải. Bảng sau so sánh dòng điện và tổn thất công suất tỏa nhiệt "
            f"khi truyền tải công suất $\\mathcal{{P}} = {fmt_tex(p_mw, 0)}\\text{{ MW}}$ trên cùng tuyến dây có điện trở tổng $R = {fmt_tex(r_ohm, 0)}\\ \\Omega$."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c22_eddy_current_train_brake(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Simplified linear conducting fin passing through brake magnet gap
    b_t = rng.choice([0.8, 1.0, 1.2])
    l_m = 0.25
    v_ms = rng.choice([20.0, 25.0, 30.0])
    r_eff = 0.05  # Ohm effective resistance of eddy loop
    e_ind = b_t * l_m * v_ms
    i_eddy = e_ind / r_eff
    f_brake = b_t * i_eddy * l_m
    p_diss_kw = (e_ind * i_eddy) / 1000.0

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, e_ind, [e_ind * 0.5, e_ind * 2.0, b_t * v_ms],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ V}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Khi cánh nhôm của phanh trượt ngang qua khe từ trường $B = {fmt_tex(b_t, 1)}\\text{{ T}}$ với tốc độ $v = {fmt_tex(v_ms, 0)}\\text{{ m/s}}$, suất điện động cảm ứng ước tính trên đoạn cánh dẫn điện dài $l = 25\\text{{ cm}}$ bằng bao nhiêu?",
        opts1, ans1,
        f"Suất điện động cảm ứng $|e_c| = Blv = {fmt_tex(b_t, 1)} \\cdot 0{{,}}25 \\cdot {fmt_tex(v_ms, 0)} = {fmt_tex(e_ind, 2)}\\text{{ V}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, f_brake, [f_brake * 0.5, f_brake * 2.0, i_eddy],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ N}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "inference",
        "Với điện trở tương đương của vòng dòng điện Foucault là $R = 0{,}05\\ \\Omega$, độ lớn lực hãm từ tác dụng lên cánh nhôm tại tốc độ đó là bao nhiêu?",
        opts2, ans2,
        f"Cường độ dòng Foucault $I = \\frac{{e_c}}{{R}} = \\frac{{{fmt_tex(e_ind, 2)}}}{{0{{,}}05}} = {fmt_tex(i_eddy, 1)}\\text{{ A}}$. "
        f"Lực hãm từ $F = BIl = {fmt_tex(b_t, 1)} \\cdot {fmt_tex(i_eddy, 1)} \\cdot 0{{,}}25 = {fmt_tex(f_brake, 1)}\\text{{ N}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Lực hãm từ tỉ lệ thuận với tốc độ $v$ nên khi $v \\to 0$ lực hãm giảm dần về $0$, không thể giữ toa tàu đứng yên hẳn trên dốc.",
        [
            "Lực hãm từ tăng lên vô hạn khi tốc độ toa tàu tiến về $0$.",
            "Phanh từ chỉ hoạt động khi thanh ray làm bằng nhựa cách điện.",
            "Dòng điện Foucault chỉ xuất hiện khi toa tàu đã dừng hẳn.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Tại sao trên tàu cao tốc và tàu lượn siêu tốc, ngoài hệ thống phanh từ không tiếp xúc vẫn cần trang bị thêm phanh cơ khí để dừng hẳn ở nhà ga?",
        opts3, ans3,
        "Vì $F_{\\text{hãm}} = \\frac{B^2 l^2 v}{R} \\propto v$, phanh từ rất êm và không mài mòn ở tốc độ cao nhưng lực hãm triệt tiêu khi $v = 0$, nên cần phanh cơ để giữ cố định tàu.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hệ thống phanh từ dùng dòng điện Foucault trên tàu cao tốc",
        instruction=f"Đọc mô tả kĩ thuật về hệ thống phanh từ dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Hệ thống phanh từ không tiếp xúc trên tàu cao tốc sử dụng một cánh dẫn điện bằng hợp kim nhôm có bề rộng hiệu dụng "
            f"$l = 25\\text{{ cm}}$ trượt qua khe hở có từ trường đều vuông góc $B = {fmt_tex(b_t, 1)}\\text{{ T}}$ của dãy nam châm vĩnh cửu. "
            f"Khi cánh nhôm lao qua khe từ với tốc độ $v = {fmt_tex(v_ms, 0)}\\text{{ m/s}}$, dòng điện Foucault sinh ra tạo lực từ cản "
            f"chuyển hóa động năng của tàu thành nhiệt năng trên cánh nhôm (mô hình hóa với điện trở tương đương $R = 0{{,}}05\\ \\Omega$)."
        ],
        mcq=[q1, q2, q3],
    )


def c23_wireless_ev_charging(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    n_rx = rng.choice([20, 25, 40])
    s_m2 = 0.25  # 50cm x 50cm charging pad
    db_mt = rng.choice([0.4, 0.5, 0.8])  # mT
    dt_us = 10.0  # microseconds -> dB/dt = db_mt*1e-3 / 10e-6 = db_mt * 100 T/s
    e_rx = n_rx * s_m2 * (db_mt * 1e-3) / (dt_us * 1e-6)
    p_charge_kw = rng.choice([6.6, 7.2, 11.0])
    eff = 0.90
    p_grid_kw = p_charge_kw / eff
    e_bat_kwh = 44.0
    t_charge_h = e_bat_kwh / p_charge_kw

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, e_rx, [e_rx * 0.5, e_rx * 2.0, e_rx * 0.1],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ V}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Nếu cảm ứng từ vuông góc qua cuộn thu biến thiên một lượng $\\Delta B = {fmt_tex(db_mt, 1)}\\text{{ mT}}$ trong khoảng thời gian $\\Delta t = 10\\ \\mu\\text{{s}}$, độ lớn suất điện động cảm ứng trung bình ở cuộn thu bằng bao nhiêu?",
        opts1, ans1,
        f"Áp dụng định luật Faraday: $|e_c| = N S \\frac{{\\Delta B}}{{\\Delta t}} = {n_rx} \\cdot 0{{,}}25 \\cdot \\frac{{{fmt_tex(db_mt, 1)}\\times 10^{{-3}}}}{{10\\times 10^{{-6}}}} = {fmt_tex(e_rx, 0)}\\text{{ V}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, p_grid_kw, [p_charge_kw * eff, p_charge_kw, p_grid_kw * 1.2],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ kW}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Khi trạm sạc truyền công suất có ích ${fmt_tex(p_charge_kw, 1)}\\text{{ kW}}$ vào bộ pin xe với hiệu suất toàn hệ thống đạt $90\\%$, công suất điện trạm lấy từ lưới là bao nhiêu?",
        opts2, ans2,
        f"Công suất lấy từ lưới $\\mathcal{{P}}_{{\\text{{lưới}}}} = \\frac{{\\mathcal{{P}}_i}}{{H}} = \\frac{{{fmt_tex(p_charge_kw, 1)}}}{{0{{,}}90}} \\approx {fmt_tex(p_grid_kw, 2)}\\text{{ kW}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, t_charge_h, [t_charge_h * eff, t_charge_h * 0.5, t_charge_h * 1.5],
        lambda v: f"${fmt_tex(v, 1)}$ giờ",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        f"Thời gian cần để nạp thêm $44\\text{{ kWh}}$ năng lượng vào bộ pin xe điện ở công suất nạp có ích ${fmt_tex(p_charge_kw, 1)}\\text{{ kW}}$ xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Thời gian nạp $t = \\frac{{E}}{{\\mathcal{{P}}_i}} = \\frac{{44}}{{{fmt_tex(p_charge_kw, 1)}}} \\approx {fmt_tex(t_charge_h, 1)}$ giờ.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Sạc không dây cảm ứng điện từ cho ô tô điện",
        instruction=f"Đọc thông tin kĩ thuật về trạm sạc không dây dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Trạm sạc không dây cho ô tô điện hoạt động dựa trên hiện tượng cảm ứng điện từ giữa cuộn phát đặt dưới nền gara "
            f"và cuộn thu đặt dưới gầm xe. Cuộn thu trên xe có $N = {n_rx}$ vòng dây phẳng, diện tích mỗi vòng $S = 0{{,}}25\\text{{ m}}^2$, "
            f"đặt song song với mặt phẳng cuộn phát để đón tối đa từ thông biến thiên tần số cao."
        ],
        mcq=[q1, q2, q3],
    )


# ===========================================================================
# NUCLEAR PHYSICS CLUSTERS (C24 - C30)
# ===========================================================================
def c24_nuclear_binding_stability(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Real accurate nuclear data
    data = [
        ("$^4_2\\text{He}$", 2, 4, 4.001506),
        ("$^{12}_{6}\\text{C}$", 6, 12, 11.996709),
        ("$^{56}_{26}\\text{Fe}$", 26, 56, 55.920674),
        ("$^{235}_{92}\\text{U}$", 92, 235, 234.993422),
    ]
    rows = []
    stats = {}
    for sym, z, a, mx in data:
        dm = z * M_PROTON_U + (a - z) * M_NEUTRON_U - mx
        elk = dm * UC2_MEV
        elkr = elk / a
        stats[sym] = (z, a, mx, dm, elk, elkr)
        rows.append([sym, f"${z}$", f"${a - z}$", f"${fmt_tex(mx, 6)}$"])

    target_sym = rng.choice(["$^4_2\\text{He}$", "$^{12}_{6}\\text{C}$"])
    tz, ta, tmx, tdm, telk, telkr = stats[target_sym]
    _, _, _, _, _, fe_elkr = stats["$^{56}_{26}\\text{Fe}$"]

    tbl = make_table(
        "Bảng khối lượng nghỉ của một số hạt nhân (lấy $m_p = 1{,}007276\\text{ u}$, $m_n = 1{,}008665\\text{ u}$, $1\\text{ u}c^2 = 931{,}5\\text{ MeV}$)",
        ["Hạt nhân", "Số proton ($Z$)", "Số neutron ($N$)", "Khối lượng hạt nhân ($\\text{u}$)"],
        rows,
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, telk, [telkr, telk * 0.5, telk * 1.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ MeV}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Năng lượng liên kết $E_{{\\text{{lk}}}}$ của hạt nhân {target_sym} xấp xỉ bằng bao nhiêu?",
        opts1, ans1,
        f"Độ hụt khối $\\Delta m = {tz}\\cdot 1{{,}}007276 + {ta - tz}\\cdot 1{{,}}008665 - {fmt_tex(tmx, 6)} \\approx {fmt_tex(tdm, 6)}\\text{{ u}}$. "
        f"Năng lượng liên kết $E_{{\\text{{lk}}}} = \\Delta m \\cdot 931{{,}}5 \\approx {fmt_tex(telk, 2)}\\text{{ MeV}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, fe_elkr, [telkr, 7.59, 6.20],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ MeV/nucleon}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Năng lượng liên kết riêng của hạt nhân Sắt $^{56}_{26}\\text{Fe}$ tính từ bảng số liệu trên xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Với $^{{56}}_{{26}}\\text{{Fe}}$, $\\Delta m = 26 m_p + 30 m_n - 55{{,}}920674 = 0{{,}}528452\\text{{ u}}$ "
        f"$\\Rightarrow E_{{\\text{{lkr}}}} = \\frac{{0{{,}}528452 \\cdot 931{{,}}5}}{{56}} \\approx {fmt_tex(fe_elkr, 2)}\\text{{ MeV/nucleon}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Hạt nhân $^{56}_{26}\\text{Fe}$ bền vững nhất trong bảng vì có năng lượng liên kết riêng lớn nhất ($\\approx 8{,}79\\text{ MeV/nucleon}$).",
        [
            "Hạt nhân $^{235}_{92}\\text{U}$ bền vững nhất vì có tổng năng lượng liên kết $E_{\\text{lk}}$ lớn nhất.",
            "Hạt nhân $^4_2\\text{He}$ bền vững nhất vì có khối lượng nhỏ nhất.",
            "Cả bốn hạt nhân có độ bền vững như nhau vì đều là nguyên tố tồn tại trong tự nhiên.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Kết luận nào sau đây đúng khi so sánh độ bền vững của 4 hạt nhân trong bảng trên?",
        opts3, ans3,
        "Hạt nhân có năng lượng liên kết riêng càng lớn thì càng bền vững; các hạt nhân trung bình ($50 < A < 70$, tiêu biểu là $^{56}_{26}\\text{Fe}$) có $E_{\\text{lkr}}$ cực đại gần $8{,}8\\text{ MeV/nucleon}$.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="So sánh độ hụt khối và độ bền vững của các hạt nhân nguyên tử",
        instruction=f"Dựa vào bảng khối lượng hạt nhân dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Độ bền vững của một hạt nhân được đánh giá thông qua năng lượng liên kết riêng — năng lượng liên kết tính trung bình "
            "cho mỗi nucleon. Bảng sau cung cấp số liệu khối lượng chính xác của 4 hạt nhân đại diện từ nhẹ đến nặng."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c25_pet_scan_f18_hospital(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    h0 = rng.choice([400.0, 480.0, 640.0])  # MBq at cyclotron production
    t_half = 110.0  # minutes
    t_trans = 110.0  # 1 half-life transport
    h_inject = h0 / 2.0
    t_scan = 55.0  # 0.5 half-life uptake
    h_scan = h_inject * (2.0 ** (-t_scan / t_half))
    # Number of F-18 nuclei at injection: N = H / lambda, lambda = ln2 / (110*60)
    lam_s = LN2 / (t_half * 60.0)
    n_inject = (h_inject * 1e6) / lam_s

    fname = f"p2-c25-f18-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_radioactive_decay(
            y0=h0, half_life=t_half, out_path=str(asset_dir / fname),
            mode="H", t_unit="phút", y_unit="MBq", n_half_lives=3, y_decimals=0, t_decimals=0,
            title="Suy giảm độ phóng xạ của liều dược chất F-18",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    tbl = make_table(
        "Bảng nhật kí quy trình sử dụng liều dược chất $^{18}_{9}\\text{F}$-FDG ($T = 110$ phút)",
        ["Mốc thời gian", "Thời điểm $t$ (phút)", "Hoạt động lâm sàng"],
        [
            ["$t_0$", "$0$", f"Xuất xưởng tại lò Cyclotron với độ phóng xạ $H_0 = {fmt_tex(h0, 0)}\\text{{ MBq}}$"],
            ["$t_1$", "$110$", "Bệnh nhân được tiêm tĩnh mạch liều dược chất"],
            ["$t_2$", "$165$", "Bệnh nhân vào buồng máy chụp cắt lớp PET"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, h_inject, [h0, h0 / 4.0, h_scan],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ MBq}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Độ phóng xạ của liều thuốc ngay tại thời điểm tiêm cho bệnh nhân ($t_1 = 110$ phút) bằng bao nhiêu?",
        opts1, ans1,
        f"Vì $t_1 = 110\\text{{ phút}} = 1T$, độ phóng xạ giảm một nửa: $H_1 = \\frac{{H_0}}{{2}} = {fmt_tex(h_inject, 0)}\\text{{ MBq}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, h_scan, [h0 / 4.0, h_inject * 0.5, h_inject * 0.85],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ MBq}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Tại thời điểm bắt đầu chụp PET ($t_2 = 165$ phút), độ phóng xạ của mẫu $^{18}\\text{F}$ (chỉ tính suy giảm phóng xạ) xấp xỉ bao nhiêu?",
        opts2, ans2,
        f"Ta có $t_2 = 165 = 1{{,}}5T \\Rightarrow H_2 = H_0 \\cdot 2^{{-1{{,}}5}} = {fmt_tex(h0, 0)} \\cdot 2^{{-1{{,}}5}} \\approx {fmt_tex(h_scan, 1)}\\text{{ MBq}}$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, n_inject / 1e12, [(n_inject / 1e12) * 0.5, (n_inject / 1e12) * 2.0, (n_inject / 1e12) / 60.0],
        lambda v: f"${fmt_tex(v, 2)}\\times 10^{{12}}$ hạt",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Số hạt nhân đồng vị $^{18}_{9}\\text{F}$ có mặt trong liều thuốc tại thời điểm tiêm ($t_1$) xấp xỉ bằng bao nhiêu?",
        opts3, ans3,
        f"Hằng số phóng xạ $\\lambda = \\frac{{\\ln 2}}{{110 \\cdot 60}} \\approx 1{{,}}050\\times 10^{{-4}}\\text{{ s}}^{{-1}}$. "
        f"Số hạt nhân $N_1 = \\frac{{H_1}}{{\\lambda}} = \\frac{{{fmt_tex(h_inject, 0)}\\times 10^6}}{{1{{,}}050\\times 10^{{-4}}}} \\approx {fmt_tex(n_inject / 1e12, 2)}\\times 10^{{12}}$ hạt.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Quy trình vận chuyển và tiêm dược chất phóng xạ F-18 trong chụp PET",
        instruction=f"Dựa vào đồ thị và bảng nhật kí quy trình dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Dược chất phóng xạ $^{18}_{9}\\text{F}$-FDG được sản xuất tại máy gia tốc Cyclotron rồi vận chuyển gấp tới khoa "
            "Y học hạt nhân để chụp PET phát hiện sớm khối u. Do chu kì bán rã ngắn ($T = 110$ phút), các bác sĩ phải tính toán "
            "chính xác liều ban đầu bù trừ phần phân rã trong lúc vận chuyển và chờ thuốc phân bố trong cơ thể."
        ],
        image=img_url,
        image_caption="Đồ thị suy giảm độ phóng xạ $H(t)$ của liều dược chất $^{18}\\text{F}$." if img_url else None,
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c26_iodine131_thyroid_therapy(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    h0 = rng.choice([3200.0, 3600.0, 4000.0])  # MBq (approx 100 mCi)
    t_half = 8.0  # days
    days = [0, 8, 16, 24, 32]
    rows = [[f"${d}$", f"${fmt_tex(h0 * (2.0 ** (-d / t_half)), 1)}$"] for d in days]
    # Time to drop to 1/16 of H0 -> 4*8 = 32 days; or to 10% -> 8*log2(10) = 26.6 days
    t_10pct = t_half * math.log(10.0) / LN2
    decayed_pct_24 = (1.0 - 2.0 ** (-3)) * 100.0  # 87.5%

    tbl = make_table(
        "Bảng suy giảm độ phóng xạ thuần vật lí của mẫu thuốc $^{131}_{53}\\text{I}$ ($T = 8$ ngày)",
        ["Thời gian $t$ (ngày)", "Độ phóng xạ còn lại $H$ ($\\text{MBq}$)"],
        rows,
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_text_mcq_options(
        rng,
        "$\\ce{^{131}_{53}I -> ^{131}_{54}Xe + ^0_{-1}e + \\bar{\\nu}_e}$",
        [
            "$\\ce{^{131}_{53}I -> ^{127}_{51}Sb + ^4_2He}$",
            "$\\ce{^{131}_{53}I -> ^{131}_{52}Te + ^0_{+1}e + \\nu_e}$",
            "$\\ce{^{131}_{53}I -> ^{130}_{53}I + ^1_0n}$",
        ],
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Đồng vị $^{131}_{53}\\text{I}$ thực hiện phóng xạ $\\beta^-$. Phương trình phân rã nào sau đây là đúng?",
        opts1, ans1,
        "Phóng xạ $\\beta^-$ phát ra electron $^0_{-1}e$ và phản neutrino $\\bar{\\nu}_e$, giữ nguyên $A = 131$ và tăng $Z$ lên $54$ ($\\text{Xe}$).",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, decayed_pct_24, [12.5, 75.0, 93.75],
        lambda v: f"${fmt_tex(v, 2)}\\%$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Sau $24$ ngày, tỉ lệ phần trăm số hạt nhân $^{131}\\text{I}$ đã bị phân rã là bao nhiêu?",
        opts2, ans2,
        "Vì $t = 24 = 3T$, tỉ lệ còn lại là $2^{-3} = 12{,}5\\%$, suy ra tỉ lệ đã phân rã là $100\\% - 12{,}5\\% = 87{,}5\\%$.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, t_10pct, [32.0, 24.0, 16.0],
        lambda v: f"${fmt_tex(v, 1)}$ ngày",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Sau khoảng bao nhiêu ngày thì độ phóng xạ của mẫu $^{131}\\text{I}$ giảm xuống còn đúng $10\\%$ giá trị ban đầu?",
        opts3, ans3,
        f"Từ $\\frac{{H}}{{H_0}} = 2^{{-t/T}} = 0{{,}}1 \\Rightarrow t = 8 \\cdot \\frac{{\\ln 10}}{{\\ln 2}} \\approx {fmt_tex(t_10pct, 1)}$ ngày.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Theo dõi suy giảm phóng xạ Iodine-131 trong điều trị ung thư tuyến giáp",
        instruction=f"Dựa vào thông tin và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong điều trị ung thư tuyến giáp thể biệt hóa, bệnh nhân uống viên nang chứa đồng vị phóng xạ $^{131}_{53}\\text{I}$ "
            "và được cách li y tế trong phòng chì vài ngày đầu. Bảng sau ghi nhận độ phóng xạ thuần vật lí của một mẫu "
            "$^{131}_{53}\\text{I}$ chuẩn theo thời gian."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c27_archaeology_c14_shipwreck(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    h0 = 16.0  # cpm per gram of modern carbon
    t_half = 5730.0
    # 3 samples from shipwreck excavation
    h_a = 12.0  # wood hull
    h_b = 8.0   # anchor rope (exactly 1 half-life)
    h_c = 4.0   # deep sediment branch (exactly 2 half-lives)
    age_a = t_half * math.log(h0 / h_a) / LN2
    age_b = t_half
    age_c = 2.0 * t_half

    tbl = make_table(
        "Bảng kết quả đo độ phóng xạ riêng của $^{14}\\text{C}$ (mẫu chuẩn gỗ tươi $H_0 = 16{,}0\\text{ phân rã/phút}$, $T = 5730$ năm)",
        ["Kí hiệu mẫu", "Mô tả hiện vật", "Độ phóng xạ đo được $H$ (phân rã/phút)"],
        [
            ["Mẫu M1", "Mảnh ván thân tàu gỗ", f"${fmt_tex(h_a, 1)}$"],
            ["Mẫu M2", "Mảnh gỗ cột buồm cổ", f"${fmt_tex(h_b, 1)}$"],
            ["Mẫu M3", "Cành cây hóa bùn tầng trầm tích sâu", f"${fmt_tex(h_c, 1)}$"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, age_b, [age_c, age_a, age_b * 0.5],
        lambda v: f"${fmt_int_tex(int(round(v)))}$ năm",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Tuổi của Mẫu M2 (mảnh gỗ cột buồm cổ) tính từ bảng số liệu là bao nhiêu?",
        opts1, ans1,
        "Vì $H_2 = 8{,}0 = \\frac{1}{2}H_0$ nên mẫu M2 đã trải qua đúng $1$ chu kì bán rã: $t_2 = T = 5730$ năm.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, age_a, [age_b, age_a * 0.5, 1433.0],
        lambda v: f"${fmt_int_tex(int(round(v)))}$ năm",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Tuổi của Mẫu M1 (mảnh ván thân tàu gỗ) xấp xỉ bao nhiêu năm?",
        opts2, ans2,
        f"Áp dụng $t_1 = T \\cdot \\frac{{\\ln(H_0/H_1)}}{{\\ln 2}} = 5730 \\cdot \\frac{{\\ln(16/12)}}{{\\ln 2}} \\approx {fmt_int_tex(int(round(age_a)))}$ năm.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, age_c - age_b, [age_c, age_b * 0.5, age_c + age_b],
        lambda v: f"${fmt_int_tex(int(round(v)))}$ năm",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Mẫu M3 ở tầng trầm tích sâu có niên đại lâu đời hơn Mẫu M2 đúng bao nhiêu năm?",
        opts3, ans3,
        "Mẫu M3 có $H_3 = 4{,}0 = \\frac{1}{4}H_0 \\Rightarrow t_3 = 2T = 11\\,460$ năm. Vậy M3 cổ hơn M2 là $11\\,460 - 5730 = 5730$ năm.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Định tuổi các hiện vật khảo cổ tàu đắm bằng Carbon-14",
        instruction=f"Dựa vào bảng kết quả đo phóng xạ dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong đợt khai quật khảo cổ học dưới đáy biển, các nhà khoa học thu thập 3 mẫu vật liệu hữu cơ ở các lớp trầm tích "
            "khác nhau và tiến hành đo độ phóng xạ của đồng vị $^{14}_{6}\\text{C}$ trên cùng khối lượng carbon chuẩn."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


def c28_nuclear_power_plant_u235(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p_elec_mw = rng.choice([600.0, 900.0, 1000.0])
    eff = rng.choice([0.30, 0.32, 0.35])
    p_th_mw = p_elec_mw / eff
    e_fiss_mev = 200.0
    e_fiss_j = e_fiss_mev * 1e6 * 1.6e-19
    # Fissions per second
    n_per_s = (p_th_mw * 1e6) / e_fiss_j
    # Mass of U-235 consumed per day (kg)
    m_day_kg = (n_per_s * 86400.0 / N_A) * 0.235

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, p_th_mw, [p_elec_mw * eff, p_elec_mw, p_th_mw * 0.5],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ MW}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Công suất tỏa nhiệt của lò phản ứng hạt nhân khi nhà máy phát công suất điện định mức xấp xỉ bao nhiêu?",
        opts1, ans1,
        f"Công suất nhiệt $\\mathcal{{P}}_{{\\text{{nhiệt}}}} = \\frac{{\\mathcal{{P}}_{{\\text{{điện}}}}}}{{H}} = \\frac{{{fmt_tex(p_elec_mw, 0)}}}{{{fmt_tex(eff, 2)}}} \\approx {fmt_tex(p_th_mw, 0)}\\text{{ MW}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, n_per_s / 1e19, [(n_per_s / 1e19) * eff, (n_per_s / 1e19) * 0.5, (n_per_s / 1e19) * 2.0],
        lambda v: f"${fmt_tex(v, 2)}\\times 10^{{19}}$ phản ứng/s",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Số phản ứng phân hạch $^{235}\\text{U}$ xảy ra trong lò phản ứng trong mỗi giây xấp xỉ bằng bao nhiêu?",
        opts2, ans2,
        f"Mỗi phân hạch tỏa $200\\text{{ MeV}} = 3{{,}}2\\times 10^{{-11}}\\text{{ J}}$. "
        f"Số phân hạch mỗi giây $n_f = \\frac{{\\mathcal{{P}}_{{\\text{{nhiệt}}}}}}{{3{{,}}2\\times 10^{{-11}}}} \\approx {fmt_tex(n_per_s / 1e19, 2)}\\times 10^{{19}}$ phản ứng/s.",
    )
    opts3, ans3 = make_numeric_mcq_options(
        rng, m_day_kg, [m_day_kg * eff, m_day_kg * 2.0, m_day_kg * 0.5],
        lambda v: f"${fmt_tex(v, 2)}\\text{{ kg}}$",
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Khối lượng đồng vị $^{235}\\text{U}$ bị phân hạch trong $1$ ngày đêm ($86\\,400\\text{ s}$) vận hành liên tục ở công suất định mức xấp xỉ bao nhiêu?",
        opts3, ans3,
        f"Khối lượng tiêu thụ mỗi ngày: $m = \\frac{{n_f \\cdot 86\\,400}}{{N_A}} \\cdot 0{{,}}235 \\approx {fmt_tex(m_day_kg, 2)}\\text{{ kg}}$ (nhỏ hơn hàng nghìn tấn than đá ở nhà máy nhiệt điện tương đương!).",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Hiệu suất và mức tiêu thụ nhiên liệu của nhà máy điện hạt nhân",
        instruction=f"Đọc thông số vận hành nhà máy điện hạt nhân dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Một tổ máy điện hạt nhân sử dụng phản ứng phân hạch dây chuyền có điều khiển của hạt nhân $^{{235}}_{{92}}\\text{{U}}$ "
            f"phát công suất điện ổn định $\\mathcal{{P}}_{{\\text{{điện}}}} = {fmt_tex(p_elec_mw, 0)}\\text{{ MW}}$ với hiệu suất chuyển hóa "
            f"nhiệt – điện là $H = {int(eff * 100)}\\%$. Biết trung bình mỗi hạt nhân $^{{235}}\\text{{U}}$ phân hạch tỏa ra năng lượng "
            f"$200\\text{{ MeV}}$; lấy $1\\text{{ MeV}} = 1{{,}}6\\times 10^{{-13}}\\text{{ J}}$ và $N_A = 6{{,}}02\\times 10^{{23}}\\text{{ mol}}^{{-1}}$."
        ],
        mcq=[q1, q2, q3],
    )


def c29_iter_tokamak_fusion(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p_fus_mw = rng.choice([400.0, 500.0])
    e_dt_mev = 17.6
    e_dt_j = e_dt_mev * 1.6e-13
    # Energy from 1 g of D-T fuel mix (5 g = 1 mol D + 1 mol T -> 1 mol He4)
    e_1g_j = (1.0 / 5.0) * N_A * e_dt_j
    e_1g_gj = e_1g_j / 1e9  # GJ
    coal_energy_gj_per_ton = 29.0  # ~29 GJ/ton coal
    coal_tons_equiv = e_1g_gj / coal_energy_gj_per_ton
    # Rate of reactions for p_fus_mw
    rate_s = (p_fus_mw * 1e6) / e_dt_j

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, e_1g_gj, [e_1g_gj * 5.0, e_1g_gj * 0.5, e_1g_gj * 2.0],
        lambda v: f"${fmt_tex(v, 0)}\\text{{ GJ}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        "Khi tổng hợp hoàn toàn $1{,}0\\text{ g}$ hỗn hợp nhiên liệu Deuterium–Tritium (tỉ lệ mol $1:1$, tức tổng khối lượng mol $5\\text{ g}$ cho $1\\text{ mol}$ phản ứng), năng lượng tỏa ra xấp xỉ bao nhiêu Gigajoule ($1\\text{ GJ} = 10^9\\text{ J}$)?",
        opts1, ans1,
        f"$1\\text{{ g}}$ hỗn hợp ứng với $0{{,}}2\\text{{ mol}}$ phản ứng: "
        f"$E = 0{{,}}2 \\cdot 6{{,}}02\\times 10^{{23}} \\cdot 17{{,}}6 \\cdot 1{{,}}6\\times 10^{{-13}} \\approx {fmt_tex(e_1g_gj, 0)}\\times 10^9\\text{{ J}} = {fmt_tex(e_1g_gj, 0)}\\text{{ GJ}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, coal_tons_equiv, [coal_tons_equiv * 0.5, coal_tons_equiv * 2.0, coal_tons_equiv * 5.0],
        lambda v: f"${fmt_tex(v, 1)}$ tấn than",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        "Biết năng suất tỏa nhiệt của than đá là $29\\text{ GJ/tấn}$. Năng lượng tỏa ra từ $1{,}0\\text{ g}$ hỗn hợp nhiên liệu D–T tương đương với việc đốt cháy khoảng bao nhiêu tấn than đá?",
        opts2, ans2,
        f"Khối lượng than đá tương đương $m_{{\\text{{than}}}} = \\frac{{{fmt_tex(e_1g_gj, 0)}}}{{29}} \\approx {fmt_tex(coal_tons_equiv, 1)}$ tấn than.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Dùng từ trường cực mạnh của các cuộn nam châm siêu dẫn để giam giữ plasma nóng ở tâm buồng hình xuyến, không cho chạm thành lò.",
        [
            "Chứa plasma trong bình thủy tinh chịu nhiệt dày $5\\text{ cm}$.",
            "Hạ nhiệt độ nhiên liệu xuống gần $0\\text{ K}$ để các hạt nhân tự dính lại với nhau.",
            "Bơm nước lạnh trực tiếp vào tâm plasma để tăng tốc độ phản ứng nhiệt hạch.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Vì plasma trong lò nhiệt hạch Tokamak đạt nhiệt độ khoảng $150\\text{ triệu }^\\circ\\text{C}$ (cao hơn mọi vật liệu rắn), làm thế nào các kĩ sư ITER giam giữ được khối plasma đó?",
        opts3, ans3,
        "Plasma gồm các hạt mang điện (ion và electron) chịu tác dụng của lực từ, nên hệ nam châm siêu dẫn tạo 'lồng từ trường' giam giữ plasma lơ lửng trong buồng chân không hình xuyến.",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="Năng lượng nhiệt hạch sạch trong lò phản ứng Tokamak ITER",
        instruction=f"Đọc thông tin về dự án năng lượng nhiệt hạch ITER dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            f"Dự án quốc tế ITER đang xây dựng lò phản ứng nhiệt hạch Tokamak hướng tới công suất nhiệt hạch "
            f"${fmt_tex(p_fus_mw, 0)}\\text{{ MW}}$ dựa trên phản ứng $\\ce{{^2_1H + ^3_1H -> ^4_2He + ^1_0n}}$ tỏa $17{{,}}6\\text{{ MeV}}$ "
            f"mỗi phản ứng. Đây là nguồn năng lượng sạch đầy triển vọng vì không phát thải $\\text{{CO}}_2$ và không tạo chất thải phóng xạ sống lâu dài."
        ],
        mcq=[q1, q2, q3],
    )


def c30_radiation_safety_shielding(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Half-value layer (HVL) of lead for gamma rays ~ 1.2 cm (Co-60)
    hvl_cm = rng.choice([1.0, 1.2, 1.5])
    thick_cm = 3.0 * hvl_cm
    i0_msv = rng.choice([16.0, 24.0, 32.0])  # mSv/h
    i_after = i0_msv / 8.0
    # Inverse square law: move from 1 m to 2 m -> dose drops 4x
    d1 = 1.0
    d2 = rng.choice([2.0, 4.0])
    i_dist = i0_msv / ((d2 / d1) ** 2)

    tbl = make_table(
        "Bảng đặc tính đâm xuyên và vật liệu che chắn tiêu chuẩn cho các loại tia phóng xạ",
        ["Loại tia", "Bản chất", "Vật liệu che chắn hiệu quả", "Mức độ ion hóa"],
        [
            ["Tia $\\alpha$", "Hạt nhân $^4_2\\text{He}$", "Tờ giấy hoặc lớp da chết", "Rất mạnh"],
            ["Tia $\\beta$", "Electron / Positron", "Tấm nhôm dày vài milimet", "Trung bình"],
            ["Tia $\\gamma$", "Photon năng lượng cao", f"Tấm chì dày (bề dày giảm nửa $d_{{1/2}} = {fmt_tex(hvl_cm, 1)}\\text{{ cm}}$) hoặc bê tông", "Yếu nhưng xuyên rất sâu"],
        ],
    )

    ids = _mcq_ids(exam_id, start_num)
    opts1, ans1 = make_numeric_mcq_options(
        rng, i_after, [i0_msv / 3.0, i0_msv / 4.0, i0_msv / 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ mSv/h}}$",
    )
    q1 = build_part2_mcq(
        ids[0][0], ids[0][1], "detail",
        f"Một chùm tia $\\gamma$ có suất liều ban đầu $I_0 = {fmt_tex(i0_msv, 0)}\\text{{ mSv/h}}$ đi vuông góc qua tấm chì che chắn dày $d = {fmt_tex(thick_cm, 1)}\\text{{ cm}}$. Biết cứ qua mỗi bề dày giảm nửa $d_{{1/2}} = {fmt_tex(hvl_cm, 1)}\\text{{ cm}}$ chì thì cường độ chùm tia giảm đi một nửa, suất liều phía sau tấm chì là bao nhiêu?",
        opts1, ans1,
        f"Số lớp giảm nửa $k = \\frac{{d}}{{d_{{1/2}}}} = \\frac{{{fmt_tex(thick_cm, 1)}}}{{{fmt_tex(hvl_cm, 1)}}} = 3$. "
        f"Suất liều còn lại $I = I_0 \\cdot 2^{{-3}} = \\frac{{{fmt_tex(i0_msv, 0)}}}{{8}} = {fmt_tex(i_after, 1)}\\text{{ mSv/h}}$.",
    )
    opts2, ans2 = make_numeric_mcq_options(
        rng, i_dist, [i0_msv / d2, i0_msv * 0.5, i_dist * 2.0],
        lambda v: f"${fmt_tex(v, 1)}\\text{{ mSv/h}}$",
    )
    q2 = build_part2_mcq(
        ids[1][0], ids[1][1], "detail",
        f"Khi không có màn chắn, suất liều từ nguồn phóng xạ điểm giảm tỉ lệ nghịch với bình phương khoảng cách ($I \\propto 1/r^2$). Nếu tại khoảng cách $1\\text{{ m}}$ suất liều là ${fmt_tex(i0_msv, 0)}\\text{{ mSv/h}}$ thì tại khoảng cách ${fmt_tex(d2, 0)}\\text{{ m}}$, suất liều bằng bao nhiêu?",
        opts2, ans2,
        f"Khoảng cách tăng ${fmt_tex(d2, 0)}$ lần nên suất liều giảm ${int(d2 * d2)}$ lần: $I = \\frac{{{fmt_tex(i0_msv, 0)}}}{{{int(d2 * d2)}}} = {fmt_tex(i_dist, 1)}\\text{{ mSv/h}}$.",
    )
    opts3, ans3 = make_text_mcq_options(
        rng,
        "Giảm tối đa thời gian tiếp xúc, tăng khoảng cách tới nguồn phóng xạ và sử dụng màn che chắn phù hợp.",
        [
            "Đứng sát nguồn phóng xạ nhưng mặc áo khoác vải dày để chặn hoàn toàn tia $\\gamma$.",
            "Tăng nhiệt độ phòng thí nghiệm để làm nguồn phóng xạ ngừng phát tia.",
            "Cầm trực tiếp nguồn phát tia $\\alpha$ bằng tay trần và ăn uống ngay trong phòng nguồn.",
        ],
    )
    q3 = build_part2_mcq(
        ids[2][0], ids[2][1], "inference",
        "Theo quy tắc an toàn bức xạ quốc tế (chương trình Vật lí 12 GDPT 2018), ba nguyên tắc vàng để giảm liều chiếu xạ ngoài là gì?",
        opts3, ans3,
        "Ba nguyên tắc vàng của an toàn bức xạ là: Thời gian (giảm thời gian phơi nhiễm), Khoảng cách (đứng càng xa nguồn càng tốt), và Che chắn (dùng chì, bê tông, kính chì phù hợp).",
    )

    return build_part2_cluster(
        code=code, cluster_id=cluster_id, exam_id=exam_id,
        title="An toàn bức xạ hạt nhân và nguyên tắc che chắn nguồn phóng xạ",
        instruction=f"Dựa vào thông tin và bảng đặc tính che chắn bức xạ dưới đây để trả lời các câu hỏi từ Câu {start_num} đến Câu {start_num + 2}.",
        paragraphs=[
            "Trong các phòng thí nghiệm vật lí hạt nhân và khoa Xạ trị bệnh viện, việc tuân thủ quy tắc an toàn bức xạ giúp bảo vệ "
            "sức khỏe nhân viên và môi trường. Bảng dưới đây tóm tắt khả năng xuyên thấu và vật liệu che chắn tiêu chuẩn cho các tia phóng xạ."
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ===========================================================================
# REGISTRY OF ALL 30 INDEPENDENT PART II CLUSTERS (GRADE 12)
# ===========================================================================
PART2_CLUSTERS: List[Tuple[str, str, bool, Callable[..., Dict[str, Any]]]] = [
    # (cluster_key, chapter, has_table, builder_fn)
    ("c01_calorimeter_water", "thermal", True, c01_calorimeter_water),
    ("c02_solar_water_heater", "thermal", True, c02_solar_water_heater),
    ("c03_alloy_casting_foundry", "thermal", True, c03_alloy_casting_foundry),
    ("c04_ice_cold_storage", "thermal", True, c04_ice_cold_storage),
    ("c05_induction_vs_electric_stove", "thermal", True, c05_induction_vs_electric_stove),
    ("c06_steam_autoclave_sterilizer", "thermal", False, c06_steam_autoclave_sterilizer),
    ("c07_geothermal_heat_engine", "thermal", True, c07_geothermal_heat_engine),
    ("c08_metal_quenching_oil", "thermal", True, c08_metal_quenching_oil),
    ("c09_medical_oxygen_cylinder", "ideal_gas", True, c09_medical_oxygen_cylinder),
    ("c10_stratospheric_weather_balloon", "ideal_gas", True, c10_stratospheric_weather_balloon),
    ("c11_boyle_syringe_experiment", "ideal_gas", True, c11_boyle_syringe_experiment),
    ("c12_charles_isobaric_lab", "ideal_gas", True, c12_charles_isobaric_lab),
    ("c13_car_airbag_deployment", "ideal_gas", False, c13_car_airbag_deployment),
    ("c14_scuba_diving_decompression", "ideal_gas", True, c14_scuba_diving_decompression),
    ("c15_tire_pressure_tpms", "ideal_gas", True, c15_tire_pressure_tpms),
    ("c16_helium_gas_cycle_svg", "ideal_gas", False, c16_helium_gas_cycle_svg),
    ("c17_eds_maglev_train", "magnetism", True, c17_eds_maglev_train),
    ("c18_current_balance_lab", "magnetism", True, c18_current_balance_lab),
    ("c19_mri_superconducting_coil", "magnetism", True, c19_mri_superconducting_coil),
    ("c20_hydroelectric_ac_generator", "magnetism", False, c20_hydroelectric_ac_generator),
    ("c21_high_voltage_500kv_grid", "magnetism", True, c21_high_voltage_500kv_grid),
    ("c22_eddy_current_train_brake", "magnetism", False, c22_eddy_current_train_brake),
    ("c23_wireless_ev_charging", "magnetism", False, c23_wireless_ev_charging),
    ("c24_nuclear_binding_stability", "nuclear", True, c24_nuclear_binding_stability),
    ("c25_pet_scan_f18_hospital", "nuclear", True, c25_pet_scan_f18_hospital),
    ("c26_iodine131_thyroid_therapy", "nuclear", True, c26_iodine131_thyroid_therapy),
    ("c27_archaeology_c14_shipwreck", "nuclear", True, c27_archaeology_c14_shipwreck),
    ("c28_nuclear_power_plant_u235", "nuclear", False, c28_nuclear_power_plant_u235),
    ("c29_iter_tokamak_fusion", "nuclear", False, c29_iter_tokamak_fusion),
    ("c30_radiation_safety_shielding", "nuclear", True, c30_radiation_safety_shielding),
]
