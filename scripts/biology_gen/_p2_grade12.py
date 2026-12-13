"""25 independent Part II experimental clusters for Grade 12 Biology (GDPT 2018)."""

from __future__ import annotations

import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from . import svg_plotter
from .utils import (
    allele_frequencies,
    build_part2_cluster,
    build_part2_mcq,
    ce,
    ecological_efficiency,
    fmt_fraction_tex,
    fmt_tex,
    fmt_vn,
    make_numeric_distractors,
    make_table,
    pedigree_prob_autosomal_recessive,
    pedigree_prob_two_traits,
    selfing_after_n_generations,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ---------------------------------------------------------------------------
# 1. Streptococcus pneumoniae Transformation (Griffith & Avery)
# ---------------------------------------------------------------------------
def b2_g12_01_streptococcus_griffith_avery(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    n_mice = 20 if variant == 1 else 25
    tbl = make_table(
        f"Kết quả thí nghiệm biến nạp phế cầu khuẩn Streptococcus pneumoniae trên chuột (mỗi lô {n_mice} con)",
        ["Lô thí nghiệm tiêm cho chuột", "Số chuột sống sau 7 ngày", "Số chuột chết vì viêm phổi", "Vi khuẩn sống phân lập được từ máu chuột chết"],
        [
            ["Lô 1: Chủng R sống (không vỏ nhầy)", n_mice, 0, "Không có"],
            ["Lô 2: Chủng S đã đun chết bằng nhiệt", n_mice, 0, "Không có"],
            ["Lô 3: Chủng R sống + dịch chiết chủng S chết xử lí Protease", 0, n_mice, "Chủng S sống có vỏ nhầy"],
            ["Lô 4: Chủng R sống + dịch chiết chủng S chết xử lí RNase", 0, n_mice, "Chủng S sống có vỏ nhầy"],
            ["Lô 5: Chủng R sống + dịch chiết chủng S chết xử lí DNase", n_mice, 0, "Không có"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Ở lô thí nghiệm nào hiện tượng biến nạp từ chủng R lành tính thành chủng S gây độc bị ngăn chặn hoàn toàn?",
        "Lô 5: khi dịch chiết chủng S chết được xử lí bằng enzyme DNase (phân giải DNA).",
        [
            "Lô 3: khi dịch chiết chủng S chết được xử lí bằng enzyme Protease.",
            "Lô 4: khi dịch chiết chủng S chết được xử lí bằng enzyme RNase.",
            "Lô 3 và Lô 4 đều ngăn chặn hoàn toàn hiện tượng biến nạp.",
        ],
        f"Ở Lô 5, {n_mice}/{n_mice} chuột đều sống sót khi DNA của chủng S bị phá hủy bởi DNase.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Thí nghiệm của Avery và cộng sự (Lô 3, 4, 5) cho phép rút ra kết luận khoa học quyết định nào?",
        "DNA (chứ không phải protein hay RNA) là 'nhân tố biến nạp' mang thông tin di truyền truyền đặc tính tạo vỏ nhầy gây độc cho chủng R.",
        [
            "Protein là vật chất di truyền duy nhất của vi khuẩn phế cầu.",
            "Nhiệt độ cao làm tế bào chuột tự tổng hợp ra vi khuẩn chủng S mới.",
            "RNA là thành phần trực tiếp giúp vi khuẩn R mọc thêm vỏ nhầy khi DNA bị cắt.",
        ],
        "Phá hủy protein (Protease) hoặc RNA (RNase) không làm mất khả năng biến nạp; chỉ khi phá hủy DNA (DNase) thì biến nạp mới dừng lại.",
        q_type="inference",
    )
    total_dead = 2 * n_mice
    total_all = 5 * n_mice
    pct_dead = int(round(total_dead * 100.0 / total_all))
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Tính chung trên tổng số ${total_all}$ con chuột ở cả 5 lô thí nghiệm, tỉ lệ phần trăm chuột bị chết do biến nạp thành công chủng S là bao nhiêu?",
        f"${pct_dead}\\%$ (${total_dead}/{total_all}$ chuột).",
        make_numeric_distractors(pct_dead, [20, 60, 80], lambda v: f"${int(round(v))}\\%$.", rng),
        f"Có 2 lô chuột chết hoàn toàn (Lô 3 và Lô 4) $\\Rightarrow \\frac{{{total_dead}}}{{{total_all}}} \\times 100\\% = {pct_dead}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thí nghiệm biến nạp phế cầu khuẩn Streptococcus pneumoniae",
        "Đọc thông tin và bảng kết quả thí nghiệm kinh điển dưới đây để trả lời các câu hỏi.",
        ["Kế thừa phát hiện hiện tượng biến nạp của Griffith (1928), nhóm Avery – MacLeod – McCarty (1944) sử dụng các enzyme thủy phân đặc hiệu (protease, RNase, DNase) tác động vào dịch chiết tế bào chủng S đã chết trước khi trộn với chủng R sống."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 2. Antibiotic Disk Diffusion on Staphylococcus aureus (SVG)
# ---------------------------------------------------------------------------
def b2_g12_02_antibiotic_disk_staph(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    if variant == 1:
        disks = [("KS1", 25.0, 40.0), ("KS2", 18.0, 65.0), ("KS3", 28.0, 115.0), ("KS4", 12.0, 85.0), ("KS5", 22.0, 95.0)]
        safe_thresh = 70.0
        best_name, best_diam, best_dose = "KS3", 28, 115
        runner_name, runner_diam = "KS5", 22
    else:
        disks = [("KS1", 26.0, 45.0), ("KS2", 16.0, 60.0), ("KS3", 24.0, 95.0), ("KS4", 14.0, 80.0), ("KS5", 30.0, 125.0)]
        safe_thresh = 75.0
        best_name, best_diam, best_dose = "KS5", 30, 125
        runner_name, runner_diam = "KS3", 24

    fname = f"antibiotic-disk-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_antibiotic_disk(
            title="Kháng sinh đồ trên tụ cầu vàng Staphylococcus aureus và liều gây độc",
            disks=disks,
            safe_dose_threshold=safe_thresh,
            out_path=asset_dir / fname,
        )

    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Dựa vào kết quả kháng sinh đồ (hình A) và biểu đồ liều gây độc (hình B), kháng sinh nào vừa có hiệu lực diệt khuẩn cao nhất vừa an toàn nhất cho tế bào chủ?",
        f"Kháng sinh {best_name} (vòng vô khuẩn rộng nhất ${best_diam}\\text{{ mm}}$, liều gây độc cao nhất ${best_dose}\\text{{ mg/L}}$).",
        [
            f"Kháng sinh KS1 (vòng vô khuẩn rộng nhưng liều gây độc thấp dưới ngưỡng an toàn).",
            "Kháng sinh KS4 (vòng vô khuẩn hẹp nhất chỉ 12–14 mm).",
            "Kháng sinh KS2 (vượt trên ngưỡng an toàn và cho vòng vô khuẩn 30 mm).",
        ],
        f"{best_name} có vòng ức chế rộng nhất ({best_diam} mm) đồng thời liều gây độc ({best_dose} mg/L) cao vượt ngưỡng an toàn ({int(safe_thresh)} mg/L).",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nếu sử dụng kháng sinh KS1 rộng rãi ở liều thấp không đủ diệt hết vi khuẩn *S. aureus*, quần thể vi khuẩn có nguy cơ tiến hóa kháng thuốc nhanh chóng theo cơ chế nào?",
        "Chọn lọc tự nhiên giữ lại các cá thể mang đột biến kháng thuốc có sẵn từ trước; chúng sống sót, sinh sản nhanh làm tăng tần số allele kháng kháng sinh trong quần thể.",
        [
            "Kháng sinh trực tiếp dạy vi khuẩn biến đổi trình tự ribosome theo ý muốn.",
            "Tụ cầu vàng hấp thụ kháng sinh KS1 làm nguyên liệu tổng hợp thành tế bào.",
            "Hiện tượng phiêu bạt di truyền luôn xóa bỏ toàn bộ vi khuẩn kháng thuốc.",
        ],
        "Theo thuyết tiến hóa hiện đại, đột biến kháng thuốc phát sinh ngẫu nhiên trước khi gặp thuốc; kháng sinh đóng vai trò tác nhân chọn lọc tự nhiên.",
        q_type="inference",
    )
    area_ratio = round((best_diam / runner_diam) ** 2, 2)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Coi vòng vô khuẩn là hình tròn, diện tích vùng diệt khuẩn của {best_name} (đường kính ${best_diam}\\text{{ mm}}$) lớn gấp bao nhiêu lần so với {runner_name} (đường kính ${runner_diam}\\text{{ mm}}$)? (Làm tròn đến hai chữ số thập phân).",
        f"${fmt_tex(area_ratio, 2)}$ lần.",
        make_numeric_distractors(area_ratio, [round(best_diam / runner_diam, 2), round(area_ratio + 0.65, 2), 2.50], lambda v: f"${fmt_tex(v, 2)}$ lần.", rng),
        f"Tỉ số diện tích $= \\left(\\frac{{{best_diam}}}{{{runner_diam}}}\\right)^2 \\approx {fmt_tex(area_ratio, 2)}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Kháng sinh đồ trên tụ cầu vàng Staphylococcus aureus và tiến hóa kháng thuốc",
        "Quan sát hình vẽ và đọc thông tin thí nghiệm dưới đây để trả lời các câu hỏi.",
        ["Kháng sinh đồ (phương pháp khuếch tán đĩa thạch Kirby–Bauer) đánh giá mức độ nhạy cảm của tụ cầu vàng *Staphylococcus aureus* thông qua đường kính vòng vô khuẩn, kết hợp đo liều gây độc tế bào chủ để lựa chọn phác đồ điều trị tối ưu."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Đĩa thạch kháng sinh đồ (A) và liều gây độc tế bào chủ của 5 kháng sinh (B).",
    )


# ---------------------------------------------------------------------------
# 3. Down Syndrome Incidence by Maternal Age
# ---------------------------------------------------------------------------
def b2_g12_03_down_syndrome_maternal_age(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    r_25 = 0.8 if variant == 1 else 0.7
    r_35 = 3.2 if variant == 1 else 3.5
    r_45 = 36.0 if variant == 1 else 38.5
    tbl = make_table(
        "Tỉ lệ trẻ sơ sinh mắc hội chứng Down (trisomy 21) trên 1 000 ca sinh theo độ tuổi của mẹ",
        ["Nhóm tuổi của người mẹ (năm)", "Tần suất mắc hội chứng Down (ca / 1 000 trẻ sinh sống)", "Tỉ lệ phần trăm (%)"],
        [
            ["20 – 24 tuổi", "0,6", "0,06%"],
            ["25 – 29 tuổi", fmt_vn(r_25, 1), f"{fmt_vn(r_25 / 10, 2)}%"],
            ["35 – 39 tuổi", fmt_vn(r_35, 1), f"{fmt_vn(r_35 / 10, 2)}%"],
            ["40 – 44 tuổi", "12,5", "1,25%"],
            ["≥ 45 tuổi", fmt_vn(r_45, 1), f"{fmt_vn(r_45 / 10, 2)}%"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Xu hướng biến đổi tần suất sinh con mắc hội chứng Down theo độ tuổi mẹ trong bảng số liệu là gì?",
        f"Tần suất tăng chậm từ tuổi 20 đến 35, sau đó tăng vọt rất nhanh từ sau 35 tuổi (đạt ${fmt_tex(r_45, 1)}$ ca / 1 000 trẻ ở nhóm $\\ge 45$ tuổi).",
        [
            "Tần suất giảm dần khi tuổi mẹ tăng lên trên 40 tuổi.",
            "Tần suất giữ nguyên không đổi ở mức 0,6 ca / 1 000 trẻ cho mọi lứa tuổi.",
            "Hội chứng Down chỉ xuất hiện ở mẹ dưới 25 tuổi.",
        ],
        f"Từ nhóm 25–29 ({fmt_vn(r_25, 1)}/1000) lên nhóm ≥45 ({fmt_vn(r_45, 1)}/1000), nguy cơ tăng hàng chục lần.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ chế di truyền tế bào nào giải thích mối liên hệ giữa tuổi mẹ cao và sự gia tăng hội chứng Down ở con?",
        "Các tế bào sinh trứng dừng ở kì đầu giảm phân I từ thời phôi thai nhiều thập kỉ nên theo tuổi tác, bộ máy thoi phân bào và protein gắn kết chị em thoái hóa, dễ gây không phân li cặp NST 21 tạo giao tử $(n + 1)$.",
        [
            "Ở phụ nữ lớn tuổi, trứng thụ tinh luôn xảy ra đột biến mất 1 NST số 21 tạo thể một (45 NST).",
            "Do tế bào sinh dục của mẹ bị đa bội hóa toàn bộ bộ NST thành 4n = 92 NST.",
            "Bệnh Down di truyền do DNA ti thể của mẹ không chịu sự phân li của NST nhân.",
        ],
        "Sự lão hóa phức hệ cohesin và thoi vô sắc ở noãn bào nằm chờ hàng chục năm làm tăng tỉ lệ không phân li cặp NST 21.",
        q_type="inference",
    )
    fold_risk = round(r_45 / r_25, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nguy cơ sinh con mắc hội chứng Down ở người mẹ nhóm tuổi $\\ge 45$ cao gấp bao nhiêu lần so với người mẹ nhóm tuổi $25 - 29$?",
        f"${fmt_tex(fold_risk, 1)}$ lần.",
        make_numeric_distractors(fold_risk, [round(r_35 / r_25, 1), round(r_45 / r_35, 1), fold_risk + 15.0], lambda v: f"${fmt_tex(v, 1)}$ lần.", rng),
        f"Tỉ số nguy cơ $= \\frac{{{fmt_tex(r_45, 1)}}}{{{fmt_tex(r_25, 1)}}} = {fmt_tex(fold_risk, 1)}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Tần suất hội chứng Down theo độ tuổi mẹ và cơ chế lệch bội",
        "Đọc thông tin di truyền y học và bảng số liệu dịch tễ dưới đây để trả lời các câu hỏi.",
        ["Hội chứng Down (47 NST, có 3 NST số 21) là rối loạn lệch bội phổ biến nhất ở người. Tư vấn di truyền và sàng lọc trước sinh (NIPT, chọc ối) được khuyến cáo đặc biệt đối với phụ nữ mang thai từ 35 tuổi trở lên."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 4. Yellowstone Grey Wolves & Elk Trophic Cascade
# ---------------------------------------------------------------------------
def b2_g12_04_yellowstone_wolves_elk(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    elk_1995 = 19000 if variant == 1 else 18000
    elk_2010 = 6000 if variant == 1 else 5400
    wolf_2010 = 110 if variant == 1 else 125
    tbl = make_table(
        "Biến động quần thể sói xám, nai sừng tấm và độ che phủ cây liễu ven suối tại Vườn quốc gia Yellowstone",
        ["Năm khảo sát", "Số lượng sói xám (cá thể)", "Số lượng nai sừng tấm (cá thể)", "Chiều cao trung bình cây liễu non (cm)", "Số đàn hải li"],
        [
            ["1995 (năm đầu tái du nhập sói)", 21, elk_1995, 45, 1],
            ["2002", 85, 11800, 125, 5],
            ["2010", wolf_2010, elk_2010, 215, 12],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Sau khi tái du nhập sói xám vào Yellowstone từ năm 1995 đến năm 2010, hệ sinh thái đã thay đổi như thế nào?",
        f"Số lượng nai sừng tấm giảm từ ${elk_1995}$ xuống ${elk_2010}$ cá thể, kéo theo cây liễu ven suối mọc cao từ $45\\text{{ cm}}$ lên $215\\text{{ cm}}$ và số đàn hải li tăng từ $1$ lên $12$ đàn.",
        [
            "Cả nai sừng tấm và sói xám đều tăng gấp 10 lần khiến cây liễu tuyệt chủng hoàn toàn.",
            "Số đàn hải li giảm về 0 vì sói xám ăn hết thực vật ven suối.",
            "Chiều cao cây liễu giữ nguyên 45 cm trong suốt 15 năm.",
        ],
        "Sói xám kiểm soát số lượng và hành vi kiếm ăn của nai sừng tấm, giúp thảm thực vật ven suối phục hồi và tạo điều kiện cho hải li phát triển.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Hiện tượng tái du nhập loài ăn thịt đầu bảng (sói xám) làm phục hồi cây gỗ ven sông và quần thể hải li minh họa cho khái niệm sinh thái nào?",
        "Hiệu ứng tầng dinh dưỡng (trophic cascade) từ trên xuống dưới (top-down) và vai trò loài chủ chốt của sói xám.",
        [
            "Hiện tượng cộng sinh bắt buộc giữa sói xám và hải li để cùng tiêu diệt cây liễu.",
            "Cạnh tranh loại trừ trực tiếp giữa hải li và sói xám về nguồn cỏ.",
            "Diễn thế nguyên sinh bắt đầu từ đất đá trống chưa từng có sinh vật.",
        ],
        "Sói xám là loài chủ chốt khởi phát hiệu ứng tầng dinh dưỡng gián tiếp làm thay đổi toàn bộ cấu trúc quần xã và dòng chảy sông suối.",
        q_type="inference",
    )
    pct_elk_drop = round((elk_1995 - elk_2010) * 100.0 / elk_1995, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Từ năm 1995 đến năm 2010, kích thước quần thể nai sừng tấm tại khu vực khảo sát đã giảm bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_elk_drop, 1)}\\%$.",
        make_numeric_distractors(pct_elk_drop, [round(elk_2010 * 100.0 / elk_1995, 1), 42.0, 85.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Mức giảm $= \\frac{{{elk_1995} - {elk_2010}}}{{{elk_1995}}} \\times 100\\% \\approx {fmt_tex(pct_elk_drop, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Tái du nhập sói xám, nai sừng tấm và hiệu ứng tầng dinh dưỡng ở Yellowstone",
        "Đọc thông tin nghiên cứu sinh thái và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Sau khi sói xám bị săn bắn tuyệt chủng ở Vườn quốc gia Yellowstone đầu thế kỉ XX, quần thể nai sừng tấm bùng nổ, gặm trụi cây liễu non ven suối. Năm 1995, các nhà sinh thái tái du nhập sói xám và theo dõi biến đổi quần xã suốt 15 năm."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 5. Hawaii Cane Toad Food Web & Pathogenic Bacteria
# ---------------------------------------------------------------------------
def b2_g12_05_hawaii_toad_foodweb_bacteria(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    surv_none = 86 if variant == 1 else 84
    surv_bac = 28 if variant == 1 else 24
    tbl = make_table(
        "Mật độ sâu hại mía và tỉ lệ sống sót của cóc mía (Rhinella marina) khi có mặt vi khuẩn gây bệnh ở Hawaii",
        ["Khu vực khảo sát trên đảo", "Mật độ cóc mía (con/ha)", "Mật độ bọ cánh cứng hại mía (con/m²)", "Tỉ lệ sống sót của cóc non khi nhiễm vi khuẩn (%)"],
        [
            ["Vùng A (Không có vi khuẩn gây bệnh)", 140, 18, surv_none],
            ["Vùng B (Có vi khuẩn gây bệnh *Salmonella/Aeromonas*)", 45, 52, surv_bac],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Tại Vùng B có vi khuẩn gây bệnh trên cóc, sự biến đổi mật độ các loài diễn ra như thế nào so với Vùng A?",
        f"Tỉ lệ sống sót của cóc non giảm mạnh xuống ${surv_bac}\\%$ làm mật độ cóc còn $45\\text{{ con/ha}}$, dẫn tới mật độ bọ cánh cứng hại mía tăng vọt lên $52\\text{{ con/m}}^2$.",
        [
            "Mật độ cóc mía tăng lên 140 con/ha và bọ cánh cứng giảm xuống 0.",
            "Vi khuẩn gây bệnh làm cây mía quang hợp mạnh hơn gấp 3 lần.",
            "Cóc mía ở Vùng B chuyển sang ăn cây mía thay cho bọ cánh cứng.",
        ],
        "Vi khuẩn kí sinh làm giảm mạnh quần thể cóc (vật ăn thịt), giải phóng áp lực săn mồi khiến bọ cánh cứng hại mía bùng phát.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Trong lưới thức ăn đồng ruộng mía ở Hawaii (Cây mía → Bọ cánh cứng → Cóc mía ← Vi khuẩn gây bệnh), mối quan hệ giữa bọ cánh cứng và vi khuẩn gây bệnh thông qua cóc là biểu hiện của:",
        "Kiểm soát gián tiếp trong lưới thức ăn: vật kí sinh (vi khuẩn) làm suy yếu vật ăn thịt (cóc), gián tiếp giúp con mồi (bọ cánh cứng) tăng nhanh mật độ.",
        [
            "Quan hệ cộng sinh trực tiếp giữa vi khuẩn và rễ cây mía.",
            "Diễn thế thứ sinh chuyển ruộng mía thành hệ sinh thái rạn san hô.",
            "Cách li địa lí làm bọ cánh cứng biến thành cóc mía.",
        ],
        "Tác động của vật kí sinh lên một mắt xích trung gian có thể lan truyền làm đảo lộn mật độ các bậc dinh dưỡng khác trong lưới thức ăn.",
        q_type="inference",
    )
    pct_beetle_inc = round((52 - 18) * 100.0 / 18, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Mật độ bọ cánh cứng hại mía ở Vùng B cao hơn Vùng A bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_beetle_inc, 1)}\\%$.",
        make_numeric_distractors(pct_beetle_inc, [65.4, 120.0, 288.9], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Mức tăng $= \\frac{{52 - 18}}{{18}} \\times 100\\% \\approx {fmt_tex(pct_beetle_inc, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Lưới thức ăn và tác động của vi khuẩn gây bệnh trên cóc ở Hawaii",
        "Đọc thông tin sinh thái và bảng khảo sát dưới đây để trả lời các câu hỏi.",
        ["Cóc mía (*Rhinella marina*) được du nhập vào các đồn điền mía ở Hawaii để kiểm soát bọ cánh cứng hại mía. Tuy nhiên, sự xuất hiện của các chủng vi khuẩn gây bệnh cơ hội đã làm thay đổi cân bằng lưới thức ăn địa phương."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 6. Red Grouse & Raptors Population Cycles (SVG)
# ---------------------------------------------------------------------------
def b2_g12_06_red_grouse_raptors(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    years = (2000, 2004, 2008, 2012, 2016, 2020)
    prey_max = 120.0 if variant == 1 else 160.0
    pred_max = 40.0 if variant == 1 else 48.0
    fname = f"predator-prey-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_predator_prey(
            title="Biến động quần thể gà gô xám và chim săn mồi qua các năm",
            prey_name="Gà gô xám (con mồi)",
            predator_name="Chim săn mồi",
            years=years,
            prey_max=prey_max,
            pred_max=pred_max,
            prey_unit_label="Gà gô xám (cá thể / km²)",
            pred_unit_label="Chim săn mồi (cá thể / 100 km²)",
            out_path=asset_dir / fname,
        )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Quan sát biểu đồ biến động kích thước hai quần thể, mối quan hệ pha giữa đỉnh cực đại của chim săn mồi và đỉnh cực đại của gà gô xám là gì?",
        "Đỉnh số lượng của chim săn mồi luôn xuất hiện chậm pha hơn (theo sau) đỉnh số lượng của gà gô xám.",
        [
            "Đỉnh của chim săn mồi luôn xuất hiện trước đỉnh của gà gô xám 5 năm.",
            "Cả hai loài đạt cực đại và cực tiểu trùng khít nhau trong cùng một tháng.",
            "Khi gà gô xám tăng lên thì chim săn mồi luôn giảm xuống bằng 0.",
        ],
        "Sự tăng trưởng của quần thể vật ăn thịt phụ thuộc vào nguồn thức ăn (con mồi) nên đạt đỉnh muộn hơn con mồi.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Ngoài chim săn mồi, khi mật độ gà gô xám đạt đỉnh rất cao thì tỉ lệ nhiễm giun kí sinh đường ruột cũng tăng mạnh, góp phần kéo quần thể gà gô đi xuống. Đây là kiểu điều chỉnh nào?",
        "Khống chế sinh học thông qua các nhân tố hữu sinh phụ thuộc mật độ (vật ăn thịt và vật kí sinh).",
        [
            "Biến động không theo chu kì do động đất bất thường.",
            "Cân bằng di truyền Hardy–Weinberg không phụ thuộc môi trường.",
            "Đột biến đa bội hóa toàn bộ quần thể gà gô thành 4n.",
        ],
        "Cả vật ăn thịt lẫn kí sinh trùng đều gây tỉ lệ tử vong tăng mạnh khi mật độ con mồi tăng cao (nhân tố phụ thuộc mật độ).",
        q_type="inference",
    )
    # Ask period in years: span=20 years (2000..2020) has 3 full cycles -> T = 20 / 3 ≈ 6.7 years
    period_yr = round(20.0 / 3.0, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Quan sát thấy trong giai đoạn 20 năm (từ $2000$ đến $2020$), mỗi quần thể thực hiện trọn vẹn $3$ chu kì dao động đều đặn. Chu kì dao động trung bình của quần thể gà gô xám xấp xỉ bao nhiêu năm?",
        f"Khoảng ${fmt_tex(period_yr, 1)}$ năm.",
        make_numeric_distractors(period_yr, [3.0, 10.0, 20.0], lambda v: f"Khoảng ${fmt_tex(v, 1)}$ năm.", rng),
        f"Chu kì dao động $T = \\frac{{2020 - 2000}}{{3}} = \\frac{{20}}{{3}} \\approx {fmt_tex(period_yr, 1)}$ năm.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Biến động số lượng theo chu kì của quần thể gà gô xám và chim săn mồi",
        "Quan sát đồ thị và đọc thông tin sinh thái dưới đây để trả lời các câu hỏi.",
        ["Trên các vùng đồng cỏ cây thạch nam ở châu Âu, quần thể gà gô xám (con mồi) và chim săn mồi biểu hiện kiểu biến động số lượng theo chu kì nhiều năm."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Đồ thị dao động mật độ quần thể gà gô xám và chim săn mồi giai đoạn 2000–2020.",
    )


# ---------------------------------------------------------------------------
# 7. Keystone Granivore Insects (Seed-eating Insects in Grassland)
# ---------------------------------------------------------------------------
def b2_g12_07_keystone_granivore_insects(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    sp_with = 18 if variant == 1 else 20
    sp_without = 7 if variant == 1 else 8
    cov_without = 82 if variant == 1 else 86
    tbl = make_table(
        "Đa dạng loài thực vật thân thảo trên các ô thí nghiệm đồng cỏ sau 3 năm loại bỏ kiến và bọ cánh cứng ăn hạt",
        ["Ô thí nghiệm", "Số loài thực vật thân thảo có mặt", "Độ che phủ của loài cỏ ưu thế A (%)"],
        [
            ["Ô đối chứng (giữ nguyên côn trùng ăn hạt)", sp_with, 26],
            ["Ô loại bỏ côn trùng ăn hạt (lưới chắn + bẫy)", sp_without, cov_without],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Khi loại bỏ côn trùng ăn hạt ra khỏi đồng cỏ suốt 3 năm, thành phần thực vật trong ô thí nghiệm thay đổi ra sao?",
        f"Độ che phủ của loài cỏ ưu thế A tăng vọt lên ${cov_without}\\%$, đồng thời tổng số loài thực vật giảm mạnh từ ${sp_with}$ xuống còn ${sp_without}$ loài.",
        [
            "Số loài thực vật tăng gấp 3 lần và loài cỏ A biến mất hoàn toàn.",
            "Cả số loài thực vật và độ che phủ cỏ A đều giữ nguyên không đổi.",
            "Côn trùng ăn hạt làm tuyệt chủng toàn bộ thực vật ở ô đối chứng.",
        ],
        "Không có côn trùng ăn hạt kiểm soát hạt của loài cỏ A, loài cỏ A lấn át hoàn toàn các loài khác.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ chế sinh thái nào giải thích vai trò 'loài chủ chốt' của nhóm côn trùng ăn hạt trong quần xã đồng cỏ trên?",
        "Côn trùng ăn hạt chọn lọc tiêu thụ nhiều hạt của loài cỏ cạnh tranh mạnh nhất (loài A), ngăn cỏ A độc chiếm không gian và nhường cơ hội nảy mầm cho các loài thực vật yếu thế hơn.",
        [
            "Côn trùng ăn hạt tự quang hợp tạo chất hữu cơ nuôi sống toàn bộ 18 loài thực vật.",
            "Côn trùng ăn hạt là loài có sinh khối lớn nhất đồng cỏ vượt xa tổng sinh khối thực vật.",
            "Loài A tiết độc tố giết chết côn trùng ăn hạt ở ô đối chứng.",
        ],
        "Loài chủ chốt kiểm soát loài cạnh tranh ưu thế, qua đó duy trì độ đa dạng loài cao cho quần xã.",
        q_type="inference",
    )
    pct_loss = round((sp_with - sp_without) * 100.0 / sp_with, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Việc loại bỏ côn trùng ăn hạt đã làm suy giảm bao nhiêu phần trăm số loài thực vật ở đồng cỏ? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_loss, 1)}\\%$.",
        make_numeric_distractors(pct_loss, [round(sp_without * 100.0 / sp_with, 1), 35.0, 82.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Mức giảm số loài $= \\frac{{{sp_with} - {sp_without}}}{{{sp_with}}} \\times 100\\% \\approx {fmt_tex(pct_loss, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Vai trò loài chủ chốt của côn trùng ăn hạt trong duy trì đa dạng quần xã",
        "Đọc thông tin thí nghiệm thực địa và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Để kiểm chứng vai trò của côn trùng ăn hạt đối với cấu trúc quần xã thực vật đồng cỏ, các nhà sinh thái học thiết lập các ô thí nghiệm ngăn hoàn toàn kiến và bọ cánh cứng ăn hạt trong 3 năm."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 8. 3-Generation Pedigree for Diseases P & Q (SVG)
# ---------------------------------------------------------------------------
def b2_g12_08_pedigree_two_diseases_pq(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    pheno = {
        "1": "normal", "2": "p", "3": "normal", "4": "q",
        "5": "normal", "6": "normal", "7": "normal", "8": "normal", "9": "p", "10": "normal",
        "11": "normal", "12": "q", "13": "normal", "14": "normal", "15": "pq",
    }
    fname = f"pedigree-pq-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_pedigree(phenotypes=pheno, out_path=asset_dir / fname)

    p_aa, _ = pedigree_prob_autosomal_recessive(Fraction(1, 2), Fraction(3, 5), target="affected")
    p_bb = Fraction(1, 4)
    if variant == 1:
        prob = pedigree_prob_two_traits(p_aa, p_bb, want_p=False, want_q=False)
        q3_ask = "không bị cả hai bệnh P và Q"
        dist_fracs = [Fraction(3, 160), Fraction(9, 16), Fraction(13, 20)]
    else:
        prob_norm = pedigree_prob_two_traits(p_aa, p_bb, want_p=False, want_q=False)
        prob = Fraction(1, 1) - prob_norm
        q3_ask = "bị ít nhất một trong hai bệnh P hoặc Q"
        dist_fracs = [Fraction(111, 160), Fraction(3, 160), Fraction(1, 4)]

    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Dựa vào sơ đồ phả hệ, quy luật di truyền của bệnh P và bệnh Q lần lượt là:",
        "Cả hai bệnh P và Q đều do allele lặn nằm trên nhiễm sắc thể thường quy định.",
        [
            "Bệnh P do allele lặn trên NST X; bệnh Q do allele trội trên NST thường.",
            "Bệnh P do allele trội trên NST thường; bệnh Q do allele lặn trên NST X.",
            "Cả hai bệnh P và Q đều do allele trội nằm trên NST thường.",
        ],
        "I₃ × I₄ bình thường sinh II₉ bị P, đồng thời mẹ I₂ bị P sinh con trai II₇ bình thường ⇒ P là lặn NST thường. II₅ × II₆ bình thường sinh con gái III₁₂ bị Q ⇒ Q là lặn NST thường.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Xét riêng bệnh P (trước khi biết thông tin người số 5), cá thể nào ở thế hệ II chắc chắn nhận allele lặn $a$ từ mẹ $\\text{I}_2$ để mang kiểu gene dị hợp $Aa$?",
        "Cả hai người con $\\text{II}_6$ và $\\text{II}_7$ đều có kiểu gene $Aa$ vì mẹ $\\text{I}_2$ bị bệnh P ($aa$).",
        [
            "Chỉ có $\\text{II}_7$ mang $Aa$, còn $\\text{II}_6$ chắc chắn là $AA$.",
            "Cả $\\text{II}_6$ và $\\text{II}_7$ đều đồng hợp trội $AA$.",
            "Chỉ có $\\text{II}_5$ chắc chắn có kiểu gene $Aa$ từ mẹ $\\text{I}_2$.",
        ],
        "Người mẹ I₂ có kiểu gene $aa$ nên luôn truyền giao tử $a$ cho cả hai người con bình thường II₆ và II₇.",
        q_type="inference",
    )
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Biết người $\\text{{II}}_5$ không mang allele gây bệnh P ($AA$) và người $\\text{{II}}_7$ không mang allele gây bệnh Q ($BB$). Xác suất cặp $\\text{{III}}_{{12}} \\times \\text{{III}}_{{13}}$ sinh con đầu lòng {q3_ask} là bao nhiêu?",
        f"${fmt_fraction_tex(prob)}$ (khoảng ${fmt_tex(float(prob) * 100, 2)}\\%$).",
        [f"${fmt_fraction_tex(d)}$ (khoảng ${fmt_tex(float(d) * 100, 2)}\\%$). " for d in dist_fracs],
        f"III₁₂ có $\\frac{{1}}{{2}}\\,Aa\\,bb$; III₁₃ có $\\frac{{3}}{{5}}\\,Aa$ và $\\frac{{1}}{{2}}\\,Bb$. "
        f"Xác suất bị P $= \\frac{{3}}{{40}}$ (không P $= \\frac{{37}}{{40}}$); xác suất bị Q $= \\frac{{1}}{{4}}$ (không Q $= \\frac{{3}}{{4}}$) $\\Rightarrow$ kết quả $= {fmt_fraction_tex(prob)}$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Phả hệ 3 thế hệ phân tích di truyền hai bệnh P và Q ở người",
        "Quan sát sơ đồ phả hệ dưới đây để trả lời các câu hỏi.",
        ["Sơ đồ phả hệ 3 thế hệ (15 cá thể) theo dõi sự di truyền đồng thời của hai bệnh di truyền đơn gene độc lập P và Q trong một đại gia đình."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Sơ đồ phả hệ 3 thế hệ khảo sát bệnh P và bệnh Q.",
    )


# ---------------------------------------------------------------------------
# 9. Gel Electrophoresis mRNA & Protein Mutants (SVG)
# ---------------------------------------------------------------------------
def b2_g12_09_gel_electrophoresis_mutants(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    mrna_wt = 1.5 if variant == 1 else 1.8
    mrna_m2 = 1.1 if variant == 1 else 1.2
    prot_wt = 52 if variant == 1 else 60
    prot_m1 = 34 if variant == 1 else 38
    fname = f"gel-electrophoresis-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_gel_electrophoresis(
            mrna_bands=[("ĐC", 0.45, f"{fmt_vn(mrna_wt, 1)} kb"), ("M₁", 0.45, f"{fmt_vn(mrna_wt, 1)} kb"), ("M₂", 0.65, f"{fmt_vn(mrna_m2, 1)} kb"), ("M₃", 0.45, f"{fmt_vn(mrna_wt, 1)} kb")],
            protein_bands=[("ĐC", 0.45, f"{prot_wt} kDa"), ("M₁", 0.68, f"{prot_m1} kDa"), ("M₂", 0.68, f"{prot_m1} kDa"), ("M₃", None, "Không có")],
            out_path=asset_dir / fname,
        )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Quan sát bản điện di Northern blot (mRNA) và Western blot (protein), đặc điểm của chủng đột biến $M_1$ so với chủng đối chứng (ĐC) là gì?",
        f"mRNA của $M_1$ có kích thước giữ nguyên (${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$), nhưng protein rút ngắn từ ${prot_wt}\\text{{ kDa}}$ xuống còn ${prot_m1}\\text{{ kDa}}$.",
        [
            "Không có băng mRNA lẫn băng protein ở chủng $M_1$.",
            f"mRNA của $M_1$ ngắn đi còn ${fmt_tex(mrna_m2, 1)}\\text{{ kb}}$ nhưng protein vẫn giữ ${prot_wt}\\text{{ kDa}}$.",
            f"Protein của $M_1$ tăng khối lượng lên gấp đôi thành ${2 * prot_wt}\\text{{ kDa}}$.",
        ],
        f"Ở giếng $M_1$, băng mRNA ngang hàng với ĐC (${fmt_vn(mrna_wt, 1)}$ kb) còn băng protein dịch xuống gần cực $(+)$ (${prot_m1}$ kDa).",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Dạng đột biến phù hợp nhất với kết quả điện di của chủng $M_1$ và chủng $M_3$ lần lượt là:",
        "$M_1$ là đột biến vô nghĩa (tạo bộ ba kết thúc sớm); $M_3$ là đột biến làm mất bộ ba mở đầu AUG (vẫn phiên mã nhưng không dịch mã được).",
        [
            "$M_1$ là đột biến hỏng promoter; $M_3$ là đột biến đồng nghĩa.",
            "$M_1$ là đột biến mất đoạn lớn vùng mã hóa; $M_3$ là đột biến lệch khung cuối gene.",
            "Cả $M_1$ và $M_3$ đều là đột biến lặp đoạn làm tăng số bản sao mRNA.",
        ],
        "Đột biến vô nghĩa giữ nguyên chiều dài mRNA nhưng cắt ngắn chuỗi polypeptide (M₁); mất AUG khởi đầu giữ nguyên mRNA nhưng không tạo được protein (M₃).",
        q_type="inference",
    )
    pct_short = round((prot_wt - prot_m1) * 100.0 / prot_wt, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Khối lượng phân tử protein ở chủng đột biến $M_1$ đã bị rút ngắn bao nhiêu phần trăm so với protein bình thường của chủng ĐC? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_short, 1)}\\%$.",
        make_numeric_distractors(pct_short, [round(prot_m1 * 100.0 / prot_wt, 1), 18.0, 50.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Tỉ lệ rút ngắn $= \\frac{{{prot_wt} - {prot_m1}}}{{{prot_wt}}} \\times 100\\% \\approx {fmt_tex(pct_short, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Phân tích bản điện di gel mRNA và protein xác định dạng đột biến gene",
        "Quan sát bản điện di gel và đọc thông tin dưới đây để trả lời các câu hỏi.",
        ["Điện di trên gel tách các phân tử mRNA và protein theo kích thước từ cực âm $(−)$ về cực dương $(+)$, giúp phân biệt đột biến ở mức độ phiên mã, cắt nối hay dịch mã."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Bản điện di mRNA (A) và protein (B) ở chủng ĐC và 3 chủng đột biến M₁, M₂, M₃.",
    )


# ---------------------------------------------------------------------------
# 10. Operon lac Partial Diploid E. coli Mutants
# ---------------------------------------------------------------------------
def b2_g12_10_operon_lac_diploid_mutants(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    act_wt = 1000 if variant == 1 else 1200
    tbl = make_table(
        "Hoạt tính enzyme β-galactosidase (sản phẩm của lacZ⁺) ở các chủng E. coli lưỡng bội một phần",
        ["Kiểu gene chủng E. coli (F' / nhiễm sắc thể)", "Không có lactose (U/mg)", "Có lactose (U/mg)"],
        [
            ["Chủng 1: I⁺ P⁺ O⁺ Z⁺ (đơn bội kiểu dại)", 2, act_wt],
            ["Chủng 2: I⁻ P⁺ O⁺ Z⁺ (mất chức năng lacI)", act_wt - 20, act_wt],
            ["Chủng 3: I⁺ P⁺ Oᶜ Z⁺ / F' I⁻ P⁺ O⁺ Z⁻", act_wt - 15, act_wt],
            ["Chủng 4: I⁻ P⁺ O⁺ Z⁺ / F' I⁺ P⁺ O⁺ Z⁻", 3, act_wt],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Ở Chủng 4 ($I^- P^+ O^+ Z^+ / F'\\,I^+ P^+ O^+ Z^-$), khả năng tổng hợp enzyme $\\beta$-galactosidase diễn ra như thế nào?",
        f"Bị ức chế khi không có lactose ($3\\text{{ U/mg}}$) và cảm ứng mạnh khi có lactose (${act_wt}\\text{{ U/mg}}$), hoàn toàn giống chủng kiểu dại.",
        [
            "Tổng hợp liên tục cả khi không có lactose như Chủng 2.",
            "Hoàn toàn không tổng hợp enzyme trong cả hai môi trường.",
            "Chỉ tổng hợp ở mức 2 U/mg khi bổ sung thêm lactose.",
        ],
        "Gene điều hòa $I^+$ trên plasmid $F'$ tạo protein ức chế khuếch tán qua tế bào chất (*tác động trans*) đến gắn vào $O^+$ trên nhiễm sắc thể, khôi phục cơ chế tắt khi thiếu lactose.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Tại sao Chủng 3 ($I^+ P^+ O^c Z^+ / F'\\,I^- P^+ O^+ Z^-$) vẫn tổng hợp enzyme liên tục ngay cả khi có mặt allele $I^+$ và $O^+$ bình thường trên plasmid $F'$?",
        "Vùng vận hành $O^c$ chỉ kiểm soát *tác động cis* (trên cùng một phân tử DNA chứa $Z^+$); vì $O^c$ mất khả năng bám protein ức chế nên $Z^+$ liền kề phiên mã liên tục.",
        [
            "Vì allele $I^+$ chỉ hoạt động khi không có bất kì phân tử DNA nào khác trong tế bào.",
            "Vì $Z^-$ trên plasmid $F'$ tự phiên mã tạo thành enzyme $\\beta$-galactosidase hoạt động.",
            "Vì môi trường không có lactose tự chuyển hóa thành allolactose.",
        ],
        "Đột biến $O^c$ mang tính trội theo kiểu *cis* đối với các gene cấu trúc nằm cùng phân tử DNA với nó.",
        q_type="inference",
    )
    fold_ind = int(act_wt // 2)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Ở Chủng 1 kiểu dại, khi bổ sung lactose vào môi trường, hoạt tính enzyme $\\beta$-galactosidase tăng gấp bao nhiêu lần so với môi trường không có lactose?",
        f"${fold_ind}$ lần.",
        make_numeric_distractors(fold_ind, [100, 250, 900], lambda v: f"${int(round(v))}$ lần.", rng),
        f"Tỉ số $= \\frac{{{act_wt}}}{{2}} = {fold_ind}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thí nghiệm điều hòa Operon lac ở chủng lưỡng bội một phần E. coli",
        "Đọc thông tin di truyền vi khuẩn và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Bằng cách đưa thêm plasmid $F'$ mang bản sao thứ hai của Operon lac vào *E. coli* (tạo chủng lưỡng bội một phần), Jacob và Monod đã phân biệt cơ chế *tác động trans* của protein ức chế (*lacI*) và *tác động cis* của vùng vận hành (*O*)."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 11. Eukaryotic Gene Structure, Splicing & cDNA (SVG)
# ---------------------------------------------------------------------------
def b2_g12_11_gene_structure_splicing_cdna(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    ex_len = (240, 360, 300) if variant == 1 else (270, 390, 330)
    in_len = (450, 520) if variant == 1 else (480, 540)
    total_ex = sum(ex_len)
    total_pre = total_ex + sum(in_len)
    fname = f"gene-structure-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_gene_structure(out_path=asset_dir / fname)

    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        f"Xét một gene nhân thực gồm 3 Exon (dài lần lượt ${ex_len[0]}, {ex_len[1]}, {ex_len[2]}$ nucleotide trên mạch khuôn) và 2 Intron xen kẽ (dài ${in_len[0]}, {in_len[1]}$ nucleotide). Sau khi cắt bỏ Intron và nối Exon, vùng mã hóa trên mRNA trưởng thành dài bao nhiêu nucleotide?",
        f"${total_ex}$ nucleotide.",
        make_numeric_distractors(total_ex, [total_pre, sum(in_len), total_ex + 300], lambda v: f"${int(round(v))}$ nucleotide.", rng),
        f"mRNA trưởng thành giữ lại các Exon $= {ex_len[0]} + {ex_len[1]} + {ex_len[2]} = {total_ex}$ nucleotide.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Để chuyển gene nhân thực trên vào vi khuẩn *E. coli* biểu hiện protein có hoạt tính, tại sao nhà khoa học phải tạo phân tử cDNA bằng enzyme phiên mã ngược từ mRNA trưởng thành thay vì dùng thẳng DNA từ nhân tế bào người?",
        "Vì tế bào vi khuẩn *E. coli* không có bộ máy cắt bỏ các đoạn Intron nên cần cDNA chỉ chứa các Exon nối liền nhau.",
        [
            "Vì DNA nhân tế bào người không chứa các nucleotide loại A, T, G, C.",
            "Vì vi khuẩn *E. coli* chỉ phiên mã được phân tử RNA mạch kép chứ không phiên mã DNA.",
            "Vì cDNA chứa toàn bộ vùng Intron giúp tăng tốc độ dịch mã ở vi khuẩn.",
        ],
        "Gene nhân sơ không phân mảnh; vi khuẩn thiếu hệ spliceosome cắt Intron nên không thể tạo đúng protein từ DNA nguyên bản có Intron.",
        q_type="inference",
    )
    codons_mature = total_ex // 3
    aa_mature = codons_mature - 1
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Nếu toàn bộ ${total_ex}$ nucleotide của mRNA trưởng thành gồm các bộ ba mã hóa liên tiếp từ bộ ba mở đầu AUG đến hết 1 bộ ba kết thúc, chuỗi polypeptide mới tổng hợp (tính cả amino acid mở đầu) có bao nhiêu amino acid?",
        f"${aa_mature}$ amino acid.",
        make_numeric_distractors(aa_mature, [codons_mature, aa_mature - 1, total_ex], lambda v: f"${int(round(v))}$ amino acid.", rng),
        f"Số codon $= \\frac{{{total_ex}}}{{3}} = {codons_mature}$; trừ 1 bộ ba kết thúc $\\Rightarrow {codons_mature} - 1 = {aa_mature}$ amino acid.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Cấu trúc gene phân mảnh, hoàn thiện mRNA và tổng hợp cDNA",
        "Quan sát sơ đồ và đọc thông tin dưới đây để trả lời các câu hỏi.",
        ["Cấu trúc gene phân mảnh ở sinh vật nhân thực cho phép điều chỉnh linh hoạt biểu hiện gene thông qua quá trình cắt bỏ Intron và nối Exon."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Cấu trúc gene phân mảnh sinh vật nhân thực (Promoter, Exon/Intron, Terminator).",
    )


# ---------------------------------------------------------------------------
# 12. Recombinant Insulin Plasmid & Antibiotic Screening
# ---------------------------------------------------------------------------
def b2_g12_12_recombinant_insulin_plasmid(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    n_amp = 420 if variant == 1 else 500
    n_tet_dead = 84 if variant == 1 else 100
    tbl = make_table(
        f"Sàng lọc khuẩn lạc E. coli sau biến nạp vector pBR322 (mang gene ampᴿ và tetᴿ; vị trí cắt nằm giữa gene tetᴿ)",
        ["Đĩa môi trường chọn lọc", "Số khuẩn lạc mọc được", "Kiểu gene plasmid trong tế bào"],
        [
            ["Đĩa 1: Môi trường không chứa kháng sinh", 2500, "Gồm tế bào không plasmid, plasmid nguyên bản và plasmid tái tổ hợp"],
            ["Đĩa 2: Môi trường bổ sung Ampicillin (Amp)", n_amp, "Các tế bào có nhận plasmid (ampᴿ hoạt động)"],
            ["Đĩa 3: Môi trường bổ sung cả Ampicillin và Tetracycline (Amp + Tet)", n_amp - n_tet_dead, "Chỉ các tế bào chứa plasmid nguyên bản không chèn gene"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Trên đĩa chọn lọc, các khuẩn lạc mang plasmid tái tổ hợp (đã chèn thành công gene mã hóa chuỗi insulin vào giữa gene $tet^R$) có đặc tính sinh trưởng nào?",
        "Sống được trên môi trường có Ampicillin (Đĩa 2) nhưng chết trên môi trường có thêm Tetracycline (không mọc ở Đĩa 3).",
        [
            "Chết trên cả môi trường Ampicillin lẫn môi trường Tetracycline.",
            "Sống khỏe trên cả môi trường Ampicillin và Tetracycline (Đĩa 3).",
            "Chỉ mọc trên môi trường không chứa kháng sinh và chết ở Đĩa 2.",
        ],
        "Khi chèn đoạn gene insulin vào giữa gene $tet^R$, gene $tet^R$ bị bất hoạt chèn đoạn (mất kháng tetracycline) trong khi gene $amp^R$ vẫn nguyên vẹn.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Tại sao trong kĩ thuật tạo DNA tái tổ hợp, người ta cần chọn plasmid có kích thước nhỏ, chứa điểm khởi đầu tái bản (ori) và ít nhất một hoặc hai gene đánh dấu kháng kháng sinh?",
        "Điểm ori giúp plasmid tự nhân đôi độc lập nhiều bản sao trong tế bào chủ, còn gene kháng kháng sinh giúp dễ dàng sàng lọc phân lập đúng dòng vi khuẩn mang DNA tái tổ hợp.",
        [
            "Để plasmid tự tiêu diệt toàn bộ nhiễm sắc thể vùng nhân của vi khuẩn chủ.",
            "Để vi khuẩn chủ ngừng sử dụng ribosome dịch mã mRNA.",
            "Để tạo ra biến dị đột biến đa bội 4n ở tế bào vi khuẩn.",
        ],
        "Vector plasmid cần vùng ori để nhân dòng, vị trí cắt giới hạn duy nhất để gắn gene và marker chọn lọc để sàng lọc.",
        q_type="inference",
    )
    pct_recomb = round(n_tet_dead * 100.0 / n_amp, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Trong tổng số khuẩn lạc mọc được trên đĩa chứa Ampicillin (Đĩa 2), tỉ lệ khuẩn lạc mang plasmid tái tổ hợp chiếm bao nhiêu phần trăm?",
        f"${fmt_tex(pct_recomb, 1)}\\%$ (${n_tet_dead}/{n_amp}$ khuẩn lạc).",
        make_numeric_distractors(pct_recomb, [round((n_amp - n_tet_dead) * 100.0 / n_amp, 1), 10.0, 50.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Số khuẩn lạc mang plasmid tái tổ hợp $= {n_amp} - {n_amp - n_tet_dead} = {n_tet_dead}$. Tỉ lệ $= \\frac{{{n_tet_dead}}}{{{n_amp}}} \\times 100\\% = {fmt_tex(pct_recomb, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Kĩ thuật tạo DNA tái tổ hợp và sàng lọc khuẩn lạc kháng kháng sinh",
        "Đọc quy trình thực nghiệm và bảng số liệu sàng lọc dưới đây để trả lời các câu hỏi.",
        ["Trong quy trình sản xuất insulin tái tổ hợp trên plasmid pBR322, đoạn gene insulin được chèn vào vị trí cắt duy nhất nằm giữa gene kháng tetracycline ($tet^R$), trong khi gene kháng ampicillin ($amp^R$) được giữ nguyên vẹn."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 13. Cell Cycle Inhibitors (Hydroxyurea & Colchicine) - SVG
# ---------------------------------------------------------------------------
def b2_g12_13_cell_cycle_inhibitors(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    phases = [("G₁", 6.0, "#DBEAFE"), ("S", 12.0, "#D1FAE5"), ("G₂", 16.0, "#FEF3C7"), ("M", 18.0, "#FEE2E2")] if variant == 1 else [("G₁", 8.0, "#DBEAFE"), ("S", 14.0, "#D1FAE5"), ("G₂", 18.0, "#FEF3C7"), ("M", 20.0, "#FEE2E2")]
    t_total = int(phases[-1][1])
    n2 = 16 if variant == 1 else 20
    fname = f"cell-cycle-dna-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_cell_cycle_dna(phases=phases, out_path=asset_dir / fname)

    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Quan sát biểu đồ chu kì tế bào bình thường ($2n = " + str(n2) + "$), hàm lượng DNA nhân và trạng thái NST ở pha $G_2$ lần lượt là:",
        f"Hàm lượng DNA đạt $4C$, tương ứng bộ ${n2}$ NST kép (${2 * n2}$ chromatid).",
        [
            f"Hàm lượng DNA đạt $2C$, tương ứng ${n2}$ NST đơn (${n2}$ chromatid).",
            f"Hàm lượng DNA đạt $1C$, tương ứng ${n2 // 2}$ NST đơn.",
            f"Hàm lượng DNA đạt $8C$, tương ứng ${4 * n2}$ NST kép.",
        ],
        f"Sau pha S nhân đôi DNA, ở pha G₂ tế bào có hàm lượng DNA là $4C$ và bộ NST $2n = {n2}$ kép (${2 * n2}$ chromatid).",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nếu bổ sung **hydroxyurea** (ức chế enzyme tổng hợp deoxyribonucleotide) hoặc **colchicine** (phá hủy vi ống thoi phân bào) vào dòng tế bào đang tăng sinh, tế bào sẽ bị ứ đọng chủ yếu ở mức hàm lượng DNA nào?",
        "Hydroxyurea giữ tế bào kẹt ở ranh giới $G_1/S$ với hàm lượng DNA khoảng $2C$; colchicine giữ tế bào kẹt ở kì giữa pha $M$ với hàm lượng DNA là $4C$.",
        [
            "Cả hai chất đều làm tế bào dừng ở mức DNA $1C$ với bộ NST đơn bội.",
            "Hydroxyurea giữ tế bào ở mức $4C$; colchicine làm giảm DNA về $2C$.",
            "Cả hai chất đều kích thích tế bào phân chia nhanh gấp 5 lần bình thường.",
        ],
        "Thiếu nucleotide (hydroxyurea) chặn ngay quá trình tái bản pha S (mức 2C); mất thoi phân bào (colchicine) chặn sự phân li ở kì giữa pha M (mức 4C).",
        q_type="inference",
    )
    pct_s = round(6.0 * 100.0 / t_total, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Trong một quần thể tế bào tăng sinh không đồng bộ có tổng thời gian chu kì ${t_total}$ giờ (trong đó pha $S$ kéo dài $6$ giờ), tỉ lệ tế bào đang ở pha $S$ tại một thời điểm ngẫu nhiên xấp xỉ bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_s, 1)}\\%$.",
        make_numeric_distractors(pct_s, [round(2.0 * 100.0 / t_total, 1), round(4.0 * 100.0 / t_total, 1), 50.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Tỉ lệ thời gian pha S $= \\frac{{6}}{{{t_total}}} \\times 100\\% \\approx {fmt_tex(pct_s, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Khảo sát chu kì tế bào bằng các chất ức chế pha S và thoi phân bào",
        "Quan sát đồ thị và đọc thông tin dưới đây để trả lời các câu hỏi.",
        [f"Đồ thị dưới đây ghi nhận hàm lượng DNA tương đối của một dòng tế bào lưỡng bội ($2n = {n2}$) trong một chu kì tế bào kéo dài ${t_total}$ giờ."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Biểu đồ hàm lượng DNA nhân qua các pha của chu kì tế bào.",
    )


# ---------------------------------------------------------------------------
# 14. Metabolic Pathway & Gene Interaction (SVG)
# ---------------------------------------------------------------------------
def b2_g12_14_metabolic_pathway_epistasis(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    fname = f"metabolic-pathway-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_metabolic_pathway(out_path=asset_dir / fname)

    total_f1 = 1600 if variant == 1 else 2400
    n_red = total_f1 * 9 // 16
    n_white = total_f1 * 7 // 16
    n_pure_white = total_f1 * 3 // 16

    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Theo sơ đồ chuỗi chuyển hóa sinh tổng hợp sắc tố màu hoa, tổ hợp kiểu gene nào cho kiểu hình hoa màu đỏ?",
        "Chỉ các kiểu gene mang đồng thời cả hai allele trội $A$ và $B$ ($A\\text{-}B\\text{-}$).",
        [
            "Chỉ cần có allele trội $A$ ($AAbb$ hoặc $Aabb$) đã tạo sắc tố đỏ.",
            "Chỉ kiểu gene đồng hợp lặn $aabb$ mới tạo đủ hai enzyme tổng hợp sắc tố đỏ.",
            "Cả $A\\text{-}bb$ và $aaB\\text{-}$ đều cho màu đỏ, chỉ $A\\text{-}B\\text{-}$ cho màu trắng.",
        ],
        "Cần có đủ cả Enzyme A (do $A$ mã hóa) và Enzyme B (do $B$ mã hóa) mới hoàn thành chuỗi phản ứng tạo sắc tố đỏ.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nếu cho cây hoa trắng thuần chủng $AAbb$ lai với cây hoa trắng thuần chủng $aaBB$ thu được $F_1$, sau đó cho $F_1$ tự thụ phấn thu được $F_2$. Tỉ lệ kiểu hình ở $F_1$ và $F_2$ lần lượt là:",
        "$F_1$: $100\\%$ hoa đỏ; $F_2$: $9$ hoa đỏ : $7$ hoa trắng.",
        [
            "$F_1$: $100\\%$ hoa trắng; $F_2$: $100\\%$ hoa trắng.",
            "$F_1$: $100\\%$ hoa đỏ; $F_2$: $3$ hoa đỏ : $1$ hoa trắng.",
            "$F_1$: $50\\%$ hoa đỏ : $50\\%$ hoa trắng; $F_2$: $1$ đỏ : $1$ trắng.",
        ],
        "$AAbb \\times aaBB \\to 100\\%\\,AaBb$ (đỏ); $AaBb \\times AaBb \\to 9\\,A\\text{-}B\\text{-}$ (đỏ) : $7$ trắng ($3\\,A\\text{-}bb + 3\\,aaB\\text{-} + 1\\,aabb$).",
        q_type="inference",
    )
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Nếu thu được tổng cộng ${total_f1}$ cây ở thế hệ $F_2$ của phép lai $AaBb \\times AaBb$, số cây hoa trắng có kiểu gene thuần chủng ($AAbb, aaBB, aabb$) theo lí thuyết là bao nhiêu cây?",
        f"${n_pure_white}$ cây (chiếm $\\frac{{3}}{{16}}$ tổng số cây $F_2$).",
        make_numeric_distractors(n_pure_white, [n_white, n_red, total_f1 // 16], lambda v: f"${int(round(v))}$ cây.", rng),
        f"Trong 16 phần ở $F_2$ có 3 phần hoa trắng thuần chủng ($1\\,AAbb + 1\\,aaBB + 1\\,aabb$) $\\Rightarrow \\frac{{3}}{{16}} \\times {total_f1} = {n_pure_white}$ cây.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Chuỗi chuyển hóa enzyme và tương tác bổ sung quy định màu hoa",
        "Quan sát sơ đồ chuyển hóa và đọc thông tin dưới đây để trả lời các câu hỏi.",
        ["Hai cặp gene không allele phân li độc lập $A/a$ và $B/b$ cùng tham gia điều khiển con đường sinh tổng hợp sắc tố cánh hoa qua hai bước xúc tác nối tiếp."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Chuỗi chuyển hóa sinh tổng hợp sắc tố màu hoa qua Enzyme A và Enzyme B.",
    )


# ---------------------------------------------------------------------------
# 15. Drosophila 3-Point Linkage Map
# ---------------------------------------------------------------------------
def b2_g12_15_drosophila_linkage_map(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    f_ab = 12 if variant == 1 else 14
    f_bc = 8 if variant == 1 else 10
    f_ac = f_ab + f_bc
    tbl = make_table(
        "Tần số hoán vị gene (cM) đo được từ các phép lai phân tích ở ruồi giấm cái dị hợp",
        ["Cặp gene khảo sát trên NST số 2", "Tần số hoán vị đo được (%)"],
        [
            ["Gene A (màu thân) và Gene B (kích thước cánh)", f"{f_ab}%"],
            ["Gene B (kích thước cánh) và Gene C (mắt)", f"{f_bc}%"],
            ["Gene A (màu thân) và Gene C (mắt)", f"{f_ac}%"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Trình tự sắp xếp đúng của 3 gene $A, B, C$ dọc theo nhiễm sắc thể số 2 của ruồi giấm là gì?",
        "Gene $B$ nằm giữa hai gene $A$ và $C$ (trình tự $A - B - C$ hoặc $C - B - A$).",
        [
            "Gene $A$ nằm giữa hai gene $B$ và $C$ ($B - A - C$).",
            "Gene $C$ nằm giữa hai gene $A$ và $B$ ($A - C - B$).",
            "Ba gene nằm trên ba nhiễm sắc thể khác nhau phân li độc lập.",
        ],
        f"Vì $f_{{AC}} = {f_ac}\\% = f_{{AB}} + f_{{BC}} = {f_ab}\\% + {f_bc}\\%$ nên $B$ nằm ở giữa $A$ và $C$.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Tại sao trong phép lai phân tích ở ruồi giấm, người ta phải dùng **ruồi cái dị hợp** lai với ruồi đực đồng hợp lặn chứ không dùng ruồi đực dị hợp để đo tần số hoán vị?",
        "Vì ở ruồi giấm (*Drosophila*), quá trình giảm phân của ruồi đực không xảy ra trao đổi chéo (liên kết gene hoàn toàn), chỉ có ruồi cái mới xảy ra hoán vị gene.",
        [
            "Vì ruồi đực không có bộ nhiễm sắc thể lưỡng bội mà chỉ có bộ đơn bội $n$.",
            "Vì ruồi cái có tần số hoán vị luôn bằng 100% ở mọi cặp gene.",
            "Vì gene quy định màu thân chỉ nằm trên NST Y của ruồi đực.",
        ],
        "Ở ruồi giấm đực, không có hiện tượng tiếp hợp trao đổi chéo trong giảm phân nên con đực dị hợp chỉ cho 2 loại giao tử liên kết.",
        q_type="inference",
    )
    n_off = 1000
    n_recomb_ab = n_off * f_ab // 100
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Nếu cho ruồi cái dị hợp tử đều ($\\frac{{AB}}{{ab}}$) lai phân tích với ruồi đực $\\frac{{ab}}{{ab}}$ thu được ${n_off}$ con lai $F_a$, số cá thể có kiểu hình tái tổ hợp ($\\frac{{Ab}}{{ab}}$ và $\\frac{{aB}}{{ab}}$) dự kiến là bao nhiêu con?",
        f"${n_recomb_ab}$ con.",
        make_numeric_distractors(n_recomb_ab, [n_off - n_recomb_ab, n_recomb_ab // 2, n_off * f_ac // 100], lambda v: f"${int(round(v))}$ con.", rng),
        f"Tổng tỉ lệ cá thể tái tổ hợp bằng đúng tần số hoán vị $f_{{AB}} = {f_ab}\\% \\Rightarrow {n_off} \\times {f_ab}\\% = {n_recomb_ab}$ con.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Lập bản đồ di truyền 3 gene trên NST của ruồi giấm Drosophila",
        "Đọc thông tin và bảng tần số hoán vị dưới đây để trả lời các câu hỏi.",
        ["Thomas Morgan và học trò Alfred Sturtevant nhận thấy tần số hoán vị giữa hai gene tỉ lệ thuận với khoảng cách vật lí giữa chúng trên nhiễm sắc thể, với quy ước $1\\%\\text{ hoán vị} = 1\\text{ cM}$ (centimorgan)."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 16. Rabbit Coat Multiple Alleles & Temperature Effect
# ---------------------------------------------------------------------------
def b2_g12_16_rabbit_coat_multiple_alleles(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    n_off = 160 if variant == 1 else 200
    tbl = make_table(
        "Kết quả các phép lai khảo sát tính trạng màu lông thỏ (4 allele: C > cᶜʰ > cʰ > c)",
        ["Phép lai", "Tỉ lệ kiểu hình thu được ở đời con"],
        [
            ["Phép lai 1: Thỏ xám (1) × Thỏ bạch tạng (cc)", "50% lông xám : 50% lông himalaya"],
            ["Phép lai 2: Thỏ chinchilla (2) × Thỏ himalaya (3)", "50% chinchilla : 25% himalaya : 25% bạch tạng"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Từ dữ liệu hai phép lai trong bảng, kiểu gene của Thỏ xám (1), Thỏ chinchilla (2) và Thỏ himalaya (3) lần lượt là:",
        "$Cc^{\\text{h}}$, $c^{\\text{ch}}c$ và $c^{\\text{h}}c$.",
        [
            "$CC$, $c^{\\text{ch}}c^{\\text{ch}}$ và $c^{\\text{h}}c^{\\text{h}}$.",
            "$Cc$, $c^{\\text{ch}}c^{\\text{h}}$ và $c^{\\text{h}}c$.",
            "$Cc^{\\text{ch}}$, $c^{\\text{ch}}c$ và $cc$.",
        ],
        "Phép lai 1 cho 50% xám : 50% himalaya ⇒ (1) là $Cc^{\\text{h}}$. Phép lai 2 sinh 25% bạch tạng $cc$ ⇒ cả (2) và (3) đều mang $c$, tức là $c^{\\text{ch}}c \\times c^{\\text{h}}c$.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nếu cạo bỏ một chỏm lông trắng trên lưng thỏ himalaya ($c^{\\text{h}}c^{\\text{h}}$) rồi chườm túi nước đá lạnh liên tục trong thời gian lông mọc lại, vùng lông mới mọc sẽ có màu gì và vì sao?",
        "Màu đen vì enzyme tyrosinase do allele $c^{\\text{h}}$ mã hóa chỉ giữ được cấu trúc hoạt động tổng hợp sắc tố melanin ở nhiệt độ thấp.",
        [
            "Màu trắng tuyết vì nhiệt độ lạnh làm allele $c^{\\text{h}}$ đột biến thành $c$.",
            "Màu xám bạc chinchilla vì túi nước đá truyền allele $c^{\\text{ch}}$ vào tế bào da.",
            "Da hoàn toàn không mọc lông trở lại do giảm phân bị chặn.",
        ],
        "Allele $c^{\\text{h}}$ tạo biến thể enzyme nhạy cảm nhiệt (hoạt động ở vùng lạnh như tai, mũi, chân, hoặc vùng được chườm lạnh).",
        q_type="inference",
    )
    n_chin = n_off // 2
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Nếu cho Thỏ xám (1) giao phối với Thỏ chinchilla (2) thu được tổng cộng ${n_off}$ thỏ con, theo lí thuyết số thỏ con có kiểu hình lông **chinchilla** là bao nhiêu con?",
        f"${n_chin // 2}$ con (chiếm $25\\%$).",
        make_numeric_distractors(n_chin // 2, [n_chin, n_off, n_off * 3 // 4], lambda v: f"${int(round(v))}$ con.", rng),
        f"$Cc^{{\\text{{h}}}} \\times c^{{\\text{{ch}}}}c \\to 1\\,Cc^{{\\text{{ch}}}}$ (xám) : $1\\,Cc$ (xám) : $1\\,c^{{\\text{{ch}}}}c^{{\\text{{h}}}}$ (chinchilla) : $1\\,c^{{\\text{{h}}}}c$ (himalaya). "
        f"Tỉ lệ chinchilla $= 25\\% \\Rightarrow {n_off} \\times 25\\% = {n_chin // 2}$ con.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Di truyền đa allele màu lông thỏ và tương tác kiểu gene – môi trường",
        "Đọc thông tin và bảng kết quả phép lai dưới đây để trả lời các câu hỏi.",
        ["Màu lông thỏ nhà do 1 locus gồm 4 allele chi phối theo thứ tự trội hoàn toàn: $C$ (xám) $> c^{\\text{ch}}$ (chinchilla) $> c^{\\text{h}}$ (himalaya) $> c$ (bạch tạng)."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 17. Mitochondrial Maternal Disease (Leber Hereditary Optic Neuropathy)
# ---------------------------------------------------------------------------
def b2_g12_17_mitochondrial_maternal_disease(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    n_kids = 4 if variant == 1 else 6
    tbl = make_table(
        "Thống kê tỉ lệ con mắc bệnh thoái hóa thần kinh thị giác Leber (LHON) trong 3 gia đình khảo sát",
        ["Gia đình", "Kiểu hình Bố", "Kiểu hình Mẹ", "Tỉ lệ con trai mắc bệnh", "Tỉ lệ con gái mắc bệnh"],
        [
            ["Gia đình 1", "Bị bệnh LHON", "Bình thường", "0% (0/4)", "0% (0/3)"],
            ["Gia đình 2", "Bình thường", "Bị bệnh LHON", f"100% ({n_kids}/{n_kids})", f"100% ({n_kids - 1}/{n_kids - 1})"],
            ["Gia đình 3 (bố bị mù màu XᵃY, mẹ XᴬXᴬ)", "Mù màu", "Bình thường đồng hợp", "0%", "0% (mang allele)"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Đặc điểm di truyền đặc trưng nhất của bệnh LHON quan sát được qua Gia đình 1 và Gia đình 2 là gì?",
        "Khi bố bị bệnh – mẹ bình thường thì $0\\%$ con bị bệnh; khi mẹ bị bệnh – bố bình thường thì $100\\%$ cả con trai lẫn con gái đều bị bệnh (di truyền theo dòng mẹ).",
        [
            "Bố bị bệnh luôn truyền bệnh cho 100% con trai và 0% con gái.",
            "Mẹ bị bệnh chỉ truyền bệnh cho con trai mà không bao giờ truyền cho con gái.",
            "Tỉ lệ phân li bệnh ở đời con luôn tuân theo tỉ lệ 3 : 1 của Mendel.",
        ],
        "Bệnh LHON do đột biến gene trong DNA ti thể nên luôn truyền từ mẹ qua tế bào chất của trứng cho toàn bộ con cái.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao người bố bị bệnh LHON trong Gia đình 1 không truyền được gene gây bệnh này cho bất kì người con nào?",
        "Khi thụ tinh, tinh trùng chỉ đưa nhân đơn bội vào trứng, hầu như toàn bộ tế bào chất và ti thể của hợp tử đều nhận từ tế bào trứng của mẹ.",
        [
            "Vì tế bào tinh trùng hoàn toàn không chứa bất kì bào quan ti thể nào ở phần cổ/đuôi để bơi.",
            "Vì gene ti thể nằm trên vùng không tương đồng của NST Y nên bị tiêu hủy.",
            "Vì allele gây bệnh LHON nằm trên NST thường bị allele của mẹ át chế.",
        ],
        "Tinh trùng có ti thể ở phần cổ cung cấp năng lượng vận động nhưng bị phân hủy khi thụ tinh, nên hợp tử chỉ thừa hưởng DNA ti thể từ mẹ.",
        q_type="inference",
    )
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nếu một người con gái từ Gia đình 2 (bị bệnh LHON) kết hôn với một người đàn ông khỏe mạnh, xác suất sinh con trai bị bệnh LHON của cặp vợ chồng này là bao nhiêu phần trăm?",
        "$100\\%$ (vì mọi đứa con đều nhận tế bào chất chứa ti thể mang đột biến từ người mẹ).",
        ["$0\\%$ (vì bố hoàn toàn khỏe mạnh).", "$25\\%$ (theo quy luật phân li 3 : 1).", "$50\\%$ (do di truyền liên kết NST X)."],
        "Di truyền ngoài nhân theo dòng mẹ truyền 100% tính trạng từ mẹ sang tất cả con trai và con gái (trừ trường hợp dị hợp tử tế bào chất hiếm gặp).",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Di truyền ngoài nhân (gene ti thể theo dòng mẹ) và bệnh LHON",
        "Đọc thông tin di truyền y học và bảng số liệu gia đình dưới đây để trả lời các câu hỏi.",
        ["Bệnh thần kinh thị giác di truyền Leber (LHON) gây suy giảm thị lực nhanh ở người trẻ do đột biến điểm trên phân tử DNA vòng nhỏ nằm trong ti thể mã hóa tiểu phần phức hệ hô hấp I."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 18. Selfing vs Random Mating Population Genetics (SVG)
# ---------------------------------------------------------------------------
def b2_g12_18_selfing_vs_random_mating(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    p0 = (Fraction(20, 100), Fraction(80, 100), Fraction(0, 1)) if variant == 1 else (Fraction(30, 100), Fraction(60, 100), Fraction(10, 100))
    f1 = selfing_after_n_generations(*p0, 1)
    f2 = selfing_after_n_generations(*p0, 2)
    f3 = selfing_after_n_generations(*p0, 3)
    p_A, q_a = allele_frequencies(*p0)

    fname = f"population-genetics-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_population_genetics(
            mode="line",
            generations=("P", "F₁", "F₂", "F₃"),
            freq_AA=[float(p0[0]), float(f1[0]), float(f2[0]), float(f3[0])],
            freq_Aa=[float(p0[1]), float(f1[1]), float(f2[1]), float(f3[1])],
            freq_aa=[float(p0[2]), float(f1[2]), float(f2[2]), float(f3[2])],
            out_path=asset_dir / fname,
        )

    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Quan sát đồ thị tự thụ phấn qua các thế hệ $P \\to F_3$, xu hướng biến đổi tần số các kiểu gene là gì?",
        f"Tần số kiểu gene dị hợp $Aa$ giảm một nửa sau mỗi thế hệ (từ ${fmt_tex(float(p0[1]), 2)}$ xuống ${fmt_tex(float(f3[1]), 2)}$), còn tần số $AA$ và $aa$ đều tăng thêm cùng một lượng.",
        [
            "Tần số $Aa$ tăng dần đạt cực đại ở $F_3$ còn $AA, aa$ tiến về 0.",
            "Tần số $AA$ tăng nhanh nhưng $aa$ luôn giữ cố định ở mức 0,00.",
            "Cấu trúc di truyền giữ nguyên hoàn toàn không đổi từ $P$ đến $F_3$.",
        ],
        "Tự thụ phấn chia đôi tỉ lệ dị hợp $Aa$ mỗi thế hệ và dồn đều lượng giảm đó về hai kiểu gene đồng hợp $AA$ và $aa$.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nếu ở thế hệ $F_3$ không tiếp tục tự thụ phấn mà cho toàn bộ quần thể **ngẫu phối** hoàn toàn (không có chọn lọc hay đột biến), quần thể ở thế hệ kế tiếp sẽ có cấu trúc như thế nào?",
        f"Đạt ngay trạng thái cân bằng Hardy–Weinberg với $p(A) = {fmt_tex(float(p_A), 2)}, q(a) = {fmt_tex(float(q_a), 2)}$ và tỉ lệ $Aa = 2pq = {fmt_tex(float(2 * p_A * q_a), 2)}$.",
        [
            "Tỉ lệ $Aa$ tiếp tục giảm một nửa xuống còn " + f"${fmt_tex(float(f3[1] / 2), 2)}$" + ".",
            "Quần thể chuyển thành 100% đồng hợp trội $AA$ chỉ sau 1 thế hệ.",
            "Tần số allele $a$ tự động giảm về 0 sau 1 thế hệ ngẫu phối.",
        ],
        "Tự thụ phấn không làm thay đổi tần số allele; chỉ cần một thế hệ ngẫu phối, cấu trúc di truyền lập tức khôi phục cân bằng Hardy–Weinberg.",
        q_type="inference",
    )
    het_diff_pct = round(float(2 * p_A * q_a - f3[1]) * 100.0, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nếu chuyển từ tự thụ phấn ở $F_3$ sang ngẫu phối ở thế hệ tiếp theo, tỉ lệ kiểu gene dị hợp $Aa$ sẽ tăng thêm bao nhiêu phần trăm (điểm phần trăm) so với ở $F_3$?",
        f"${fmt_tex(het_diff_pct, 1)}$ điểm phần trăm.",
        make_numeric_distractors(het_diff_pct, [float(f3[1]) * 100, float(2 * p_A * q_a) * 100, 10.0], lambda v: f"${fmt_tex(v, 1)}$ điểm phần trăm.", rng),
        f"Ở $F_3$, $Aa = {fmt_tex(float(f3[1]) * 100, 1)}\\%$; khi ngẫu phối, $Aa = 2({fmt_tex(float(p_A), 2)})({fmt_tex(float(q_a), 2)}) = {fmt_tex(float(2 * p_A * q_a) * 100, 1)}\\%$. Chênh lệch $= {fmt_tex(het_diff_pct, 1)}$ điểm phần trăm.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "So sánh biến đổi cấu trúc di truyền ở quần thể tự thụ phấn và ngẫu phối",
        "Quan sát biểu đồ và đọc thông tin dưới đây để trả lời các câu hỏi.",
        [f"Một quần thể thực vật có cấu trúc ban đầu ở thế hệ $P$ là ${fmt_tex(float(p0[0]), 2)}\\,AA + {fmt_tex(float(p0[1]), 2)}\\,Aa + {fmt_tex(float(p0[2]), 2)}\\,aa = 1$ trải qua 3 thế hệ tự thụ phấn bắt buộc."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Đồ thị tần số kiểu gene qua các thế hệ tự thụ phấn P → F₃.",
    )


# ---------------------------------------------------------------------------
# 19. Hardy-Weinberg & Heterozygote Advantage (Malaria / Sickle-cell) - SVG
# ---------------------------------------------------------------------------
def b2_g12_19_hardy_weinberg_selection(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    p_vals = (0.85, 0.70, 0.96, 0.60) if variant == 1 else (0.80, 0.65, 0.95, 0.55)
    pops = ("Vùng A (sốt rét nhẹ)", "Vùng B (sốt rét nặng)", "Vùng C (không sốt rét)", "Vùng D (rất nặng)")
    fname = f"population-genetics-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_population_genetics(
            title="Tần số allele HbA (p) và HbS (q) ở 4 vùng dân cư cân bằng di truyền",
            mode="bar",
            populations=pops,
            p_values=p_vals,
            out_path=asset_dir / fname,
        )
    q_b = round(1.0 - p_vals[1], 2)
    q_c = round(1.0 - p_vals[2], 2)
    het_b = round(2 * p_vals[1] * q_b * 100.0, 1)
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Dựa vào biểu đồ, tần số allele gây hồng cầu hình liềm $q(Hb^S)$ ở vùng không có dịch sốt rét (Vùng C) so với vùng dịch sốt rét nặng (Vùng B) như thế nào?",
        f"Ở Vùng C rất thấp ($q = {fmt_tex(q_c, 2)}$) còn ở Vùng B cao hơn nhiều ($q = {fmt_tex(q_b, 2)}$).",
        [
            "Ở Vùng C có tần số $q(Hb^S)$ cao nhất đạt $0{,}96$.",
            "Tần số allele $q(Hb^S)$ bằng nhau ở cả 4 vùng khảo sát.",
            "Ở Vùng B không hề tồn tại allele $Hb^S$ trong quần thể.",
        ],
        "Các cột màu cam cho thấy $q$ ở vùng không sốt rét chỉ 0,04–0,05, trong khi ở vùng có sốt rét nặng $q$ giữ ở mức cao 0,30–0,35.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ chế tiến hóa nào duy trì tần số allele có hại $Hb^S$ ở mức cao trong các vùng lưu hành bệnh sốt rét?",
        "Ưu thế dị hợp (chọn lọc cân bằng): người dị hợp tử $Hb^A Hb^S$ vừa không bị thiếu máu nặng như $Hb^S Hb^S$, vừa có khả năng đề kháng cao với kí sinh trùng sốt rét hơn người $Hb^A Hb^A$.",
        [
            "Người mang kiểu gene đồng hợp lặn $Hb^S Hb^S$ sống lâu và sinh sản mạnh nhất vùng sốt rét.",
            "Kí sinh trùng sốt rét trực tiếp gây đột biến định hướng biến allele $Hb^A$ thành $Hb^S$.",
            "Do giao phối cận huyết làm giảm tỉ lệ kiểu gene dị hợp $Hb^A Hb^S$ xuống 0.",
        ],
        "Chọn lọc tự nhiên ưu tiên kiểu gene dị hợp $Hb^A Hb^S$ ở vùng sốt rét, giữ cả hai allele tồn tại ổn định trong quần thể.",
        q_type="inference",
    )
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Nếu Vùng B đạt cân bằng Hardy–Weinberg với $p = {fmt_tex(p_vals[1], 2)}$ và $q = {fmt_tex(q_b, 2)}$, tỉ lệ người mang kiểu gene dị hợp $Hb^A Hb^S$ kháng sốt rét chiếm bao nhiêu phần trăm dân số vùng này?",
        f"${fmt_tex(het_b, 1)}\\%$.",
        make_numeric_distractors(het_b, [round(q_b * q_b * 100.0, 1), round(p_vals[1] * p_vals[1] * 100.0, 1), 15.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Tỉ lệ dị hợp $= 2pq = 2 \\times {fmt_tex(p_vals[1], 2)} \\times {fmt_tex(q_b, 2)} = {fmt_tex(het_b / 100.0, 3)} = {fmt_tex(het_b, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Ưu thế dị hợp và cân bằng Hardy–Weinberg ở bệnh hồng cầu hình liềm",
        "Quan sát biểu đồ và đọc thông tin tiến hóa dưới đây để trả lời các câu hỏi.",
        ["Allele $Hb^S$ gây bệnh thiếu máu hồng cầu hình liềm nặng ở trạng thái đồng hợp $Hb^S Hb^S$, nhưng người dị hợp $Hb^A Hb^S$ lại kháng tốt bệnh sốt rét *Plasmodium falciparum*."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Tần số allele HbA và HbS tại 4 vùng dân cư có mức độ lưu hành sốt rét khác nhau.",
    )


# ---------------------------------------------------------------------------
# 20. Molecular Phylogeny from Intron & Exon DNA Similarity
# ---------------------------------------------------------------------------
def b2_g12_20_molecular_phylogeny_intron_exon(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    diff_ab = 12 if variant == 1 else 14
    diff_ac = 28 if variant == 1 else 32
    diff_ad = 64 if variant == 1 else 70
    len_intron = 1000
    tbl = make_table(
        f"Số nucleotide sai khác so với Loài A trên đoạn Exon (500 bp) và đoạn Intron ({len_intron} bp) của cùng một gene",
        ["Loài so sánh với Loài A", "Số nucleotide khác biệt trên Exon (500 bp)", f"Số nucleotide khác biệt trên Intron ({len_intron} bp)"],
        [
            ["Loài B", 2, diff_ab],
            ["Loài C", 6, diff_ac],
            ["Loài D", 18, diff_ad],
            ["Loài E", 29, 98],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Dựa vào dữ liệu so sánh trình tự DNA, trật tự phân nhánh từ gần nhất đến xa nhất về quan hệ họ hàng với Loài A là:",
        "Loài B (gần nhất) → Loài C → Loài D → Loài E (xa nhất).",
        [
            "Loài E (gần nhất) → Loài D → Loài C → Loài B (xa nhất).",
            "Loài C (gần nhất) → Loài E → Loài B → Loài D.",
            "Cả 4 loài B, C, D, E có khoảng cách di truyền bằng nhau so với Loài A.",
        ],
        "Số sai khác nucleotide càng ít chứng tỏ thời gian tách nhánh từ tổ tiên chung càng gần đây (B gần A nhất, E xa A nhất).",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao ở cả 4 loài, tỉ lệ sai khác trình tự trên vùng Intron lại cao hơn rất nhiều so với vùng Exon của cùng một gene?",
        "Intron không mã hóa amino acid nên các đột biến điểm tại đây phần lớn mang tính trung tính, ít bị chọn lọc tự nhiên loại bỏ như đột biến trên Exon.",
        [
            "Vì vùng Intron không chứa liên kết phosphodiester nên dễ bị đứt gãy hoàn toàn.",
            "Vì vùng Exon nằm trong ti thể còn Intron nằm trong lục lạp.",
            "Vì chọn lọc tự nhiên giữ lại 100% mọi đột biến gây sai lệch chức năng protein ở Exon.",
        ],
        "Áp lực chọn lọc bảo tồn chức năng protein khiến trình tự Exon biến đổi chậm, còn Intron tích lũy đột biến trung tính nhanh hơn theo đồng hồ phân tử.",
        q_type="inference",
    )
    pct_sim_ac = round((len_intron - diff_ac) * 100.0 / len_intron, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Trên đoạn Intron dài ${len_intron}\\text{{ bp}}$, tỉ lệ phần trăm tương đồng trình tự nucleotide giữa Loài A và Loài C là bao nhiêu phần trăm?",
        f"${fmt_tex(pct_sim_ac, 1)}\\%$.",
        make_numeric_distractors(pct_sim_ac, [round(diff_ac * 100.0 / len_intron, 1), round((len_intron - diff_ab) * 100.0 / len_intron, 1), 85.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Số nucleotide giống nhau $= {len_intron} - {diff_ac} = {len_intron - diff_ac} \\Rightarrow$ độ tương đồng $= \\frac{{{len_intron - diff_ac}}}{{{len_intron}}} \\times 100\\% = {fmt_tex(pct_sim_ac, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Dựng cây phát sinh loài từ mức độ tương đồng trình tự Exon và Intron",
        "Đọc thông tin và bảng số liệu giải trình tự dưới đây để trả lời các câu hỏi.",
        ["So sánh trình tự DNA của các gene tương đồng (bằng chứng sinh học phân tử) là công cụ hiện đại giúp tái dựng cây phát sinh loài và ước tính thời điểm phân li tiến hóa."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 21. Sympatric vs Allopatric Speciation (Finches & Wheat 6n)
# ---------------------------------------------------------------------------
def b2_g12_21_sympatric_allopatric_speciation(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    n_base = 7 if variant == 1 else 7
    tbl = make_table(
        "Hai mô hình hình thành loài mới tiêu biểu trong tự nhiên và nông nghiệp",
        ["Mô hình nghiên cứu", "Bối cảnh địa lí", "Số lượng NST đặc trưng", "Cơ chế cách li sinh sản"],
        [
            ["Chim sẻ *Geospiza* trên các đảo Galápagos", "Các đảo tách biệt qua eo biển", "2n giữ nguyên giữa các loài", "Chọn lọc thích nghi hình dạng mỏ + khác biệt tiếng hót"],
            ["Lúa mì mì sợi *Triticum aestivum* (6n)", "Cùng khu vực trồng trọt", "6n = 42 (lai xa 3 loài lưỡng bội 2n = 14 + đa bội hóa)", "Cách li sinh sản tức thì với loài bố mẹ do lai khác mức bội thể cho con bất thụ"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Điểm khác biệt cơ bản về tốc độ và bối cảnh địa lí giữa quá trình hình thành các loài chim sẻ *Geospiza* và lúa mì *Triticum aestivum* là gì?",
        "Chim sẻ hình thành loài chậm qua cách li địa lí trên các đảo tách biệt; lúa mì hình thành loài nhanh bằng lai xa kèm đa bội hóa ngay trong cùng khu vực địa lí.",
        [
            "Chim sẻ hình thành loài chỉ trong 1 thế hệ nhờ đa bội hóa thành 6n.",
            "Lúa mì phải mất hàng triệu năm tách biệt qua đại dương mới tăng từ 2n lên 6n.",
            "Cả hai trường hợp đều không xuất hiện cách li sinh sản với quần thể gốc.",
        ],
        "Cách li địa lí diễn ra chậm qua nhiều thế hệ trung gian; lai xa đa bội hóa tạo loài mới tức thì cùng khu vực.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Tại sao cây lúa mì *Triticum aestivum* ($6n = 42$) khi giao phấn ngược lại với loài lúa mì lưỡng bội tổ tiên ($2n = 14$) không tạo ra thế hệ con hữu thụ bình thường?",
        "Con lai nhận $3n = 21$ từ bố mẹ $6n$ và $n = 7$ từ bố mẹ $2n$ tạo thành thể tứ bội lệch nguồn ($4n = 28$) có các cặp NST không tương đồng hoàn toàn, gây rối loạn giảm phân (cách li sau hợp tử).",
        [
            "Vì lúa mì $6n$ không thể tạo ra hạt phấn hay noãn.",
            "Vì chim sẻ Galápagos đã ăn hết toàn bộ hạt phấn của lúa mì $2n$.",
            "Vì hai loài có cùng số lượng $2n = 14$ nên không thể thụ phấn chéo.",
        ],
        "Sự sai khác bộ NST giữa $6n$ và $2n$ tạo hàng rào cách li sau hợp tử bền vững.",
        q_type="inference",
    )
    n_gamete_wheat = 21
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Biết mỗi loài tổ tiên lưỡng bội của lúa mì đều có bộ NST $2n = {2 * n_base}$. Trong tế bào hạt phấn (giao tử đực) bình thường của loài lúa mì lục bội *Triticum aestivum* ($6n = 42$) chứa bao nhiêu nhiễm sắc thể?",
        f"${n_gamete_wheat}$ nhiễm sắc thể ($3n = 21$).",
        make_numeric_distractors(n_gamete_wheat, [7, 14, 42], lambda v: f"${int(round(v))}$ nhiễm sắc thể.", rng),
        f"Loài lúa mì lục bội có $6n = 42$ (tức $2n_A + 2n_B + 2n_D = 42$); khi giảm phân bình thường tạo giao tử mang bộ $3n = \\frac{{42}}{{2}} = 21$ NST.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Hình thành loài khác khu vực địa lí (chim sẻ) và cùng khu vực (đa bội hóa lúa mì)",
        "Đọc thông tin và bảng so sánh dưới đây để trả lời các câu hỏi.",
        ["Hai con đường hình thành loài phổ biến trong sinh giới gồm hình thành loài bằng cách li địa lí (allopatric) và hình thành loài cùng khu vực (sympatric) qua lai xa kèm đa bội hóa."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 22. Grassland 4-Level Energy Pyramid (SVG)
# ---------------------------------------------------------------------------
def b2_g12_22_energy_pyramid_grassland(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    e1 = 100000 if variant == 1 else 150000
    e2 = int(e1 * 0.10)
    e3 = int(e2 * 0.12)
    e4 = int(e3 * 0.125)
    levels = (
        ("Bậc 1: Sinh vật sản xuất", f"{e1:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e1 - e2:,} kcal".replace(",", " ")),
        ("Bậc 2: SV tiêu thụ bậc 1", f"{e2:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e2 - e3:,} kcal".replace(",", " ")),
        ("Bậc 3: SV tiêu thụ bậc 2", f"{e3:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e3 - e4:,} kcal".replace(",", " ")),
        ("Bậc 4: SV tiêu thụ bậc 3", f"{e4:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e4:,} kcal".replace(",", " ")),
    )
    fname = f"energy-pyramid-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_energy_pyramid(levels=levels, out_path=asset_dir / fname)

    eff_32 = float(ecological_efficiency(e3, e2))
    eff_41 = round(e4 * 100.0 / e1, 2)
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Quan sát tháp năng lượng đồng cỏ, năng lượng tích lũy của sinh vật tiêu thụ bậc 2 (Bậc 3) và phần năng lượng mất đi qua hô hấp/phân giải tại bậc này lần lượt là:",
        f"Tích lũy ${e3:,}$ kcal và thất thoát ${e3 - e4:,}$ kcal.".replace(",", " "),
        [
            f"Tích lũy ${e2:,}$ kcal và thất thoát ${e1 - e2:,}$ kcal.".replace(",", " "),
            f"Tích lũy ${e4:,}$ kcal và thất thoát $0$ kcal.".replace(",", " "),
            f"Tích lũy ${e1:,}$ kcal và thất thoát ${e3:,}$ kcal.".replace(",", " "),
        ],
        f"Trên tầng bậc 3 của tháp ghi rõ năng lượng tích lũy {e3} kcal và mũi tên thất thoát {e3 - e4} kcal.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao trong các hệ sinh thái tự nhiên, chuỗi thức ăn hiếm khi kéo dài quá 4 đến 5 bậc dinh dưỡng?",
        "Vì hiệu suất sinh thái qua mỗi bậc chỉ khoảng $10\\%$ (khoảng $90\\%$ năng lượng bị mất qua hô hấp, bài tiết và phân giải), nên lên bậc 5–6 năng lượng còn lại không đủ nuôi một quần thể bền vững.",
        [
            "Vì sinh vật sản xuất chỉ tồn tại trong 5 ngày rồi tuyệt chủng.",
            "Vì năng lượng bậc 4 quay ngược 100% về nuôi lại sinh vật bậc 1.",
            "Vì động vật ăn thịt đầu bảng có kích thước nhỏ hơn thực vật phù du.",
        ],
        "Sự thất thoát năng lượng rất lớn ở mỗi mắt xích giới hạn độ dài chuỗi thức ăn.",
        q_type="inference",
    )
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Hiệu suất sinh thái truyền năng lượng từ Bậc 2 lên Bậc 3 đạt bao nhiêu phần trăm?",
        f"${fmt_tex(eff_32, 1)}\\%$.",
        make_numeric_distractors(eff_32, [10.0, 12.5, eff_41, 20.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"$H_{{3/2}} = \\frac{{{e3}}}{{{e2}}} \\times 100\\% = {fmt_tex(eff_32, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Tháp năng lượng 4 bậc dinh dưỡng và hiệu suất sinh thái đồng cỏ",
        "Quan sát tháp năng lượng và đọc thông tin dưới đây để trả lời các câu hỏi.",
        ["Tháp năng lượng phản ánh tổng năng lượng tích lũy theo đơn vị diện tích và thời gian (kcal/m²·năm) qua các bậc dinh dưỡng của hệ sinh thái đồng cỏ."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Tháp năng lượng 4 bậc dinh dưỡng của hệ sinh thái đồng cỏ.",
    )


# ---------------------------------------------------------------------------
# 23. Age Pyramids & Fishery Management Policy (SVG)
# ---------------------------------------------------------------------------
def b2_g12_23_age_pyramid_fishery_policy(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    r_a = (1.0, 0.68, 0.36) if variant == 1 else (1.0, 0.64, 0.32)
    r_b = (0.76, 0.72, 0.44)
    r_c = (0.42, 0.68, 0.86) if variant == 1 else (0.38, 0.66, 0.86)
    pct_a_pre = int(round(r_a[0] / sum(r_a) * 100))
    pct_c_pre = int(round(r_c[0] / sum(r_c) * 100))
    fname = f"age-pyramid-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_age_pyramid(
            title="Cấu trúc tháp tuổi của 3 quần thể cá biển tại 3 ngư trường",
            pyramids=(("A. Ngư trường I", r_a), ("B. Ngư trường II", r_b), ("C. Ngư trường III", r_c)),
            out_path=asset_dir / fname,
        )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Dựa vào cấu trúc 3 tháp tuổi, quần thể cá ở ngư trường nào đang có dấu hiệu suy giảm nghiêm trọng nguồn cá bổ sung?",
        f"Ngư trường III (Tháp C): nhóm tuổi trước sinh sản thu hẹp chỉ còn ${pct_c_pre}\\%$ trong khi nhóm sau sinh sản chiếm tỉ lệ lớn nhất.",
        [
            f"Ngư trường I (Tháp A): nhóm tuổi trước sinh sản rộng tới ${pct_a_pre}\\%$.",
            "Ngư trường II (Tháp B): nhóm trước sinh sản và đang sinh sản gần bằng nhau.",
            "Cả 3 ngư trường đều đang bùng nổ số lượng cá non.",
        ],
        "Đáy tháp thu hẹp là dấu hiệu cảnh báo quần thể già hóa, thiếu hụt thế hệ trẻ kế cận.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Trong công tác quản lí khai thác thủy sản bền vững, biện pháp ưu tiên hàng đầu đối với Ngư trường III (Tháp C) là gì?",
        "Tạm đóng ngư trường hoặc giới hạn nghiêm ngặt sản lượng đánh bắt, cấm sử dụng lưới mắt nhỏ để bảo vệ cá non phục hồi nguồn lợi.",
        [
            "Thu nhỏ mắt lưới tối đa để bắt nốt toàn bộ cá bột chưa sinh sản.",
            "Tăng gấp 3 lần số tàu đánh bắt cá lớn quanh năm ở Ngư trường III.",
            "Loại bỏ hoàn toàn thực vật phù du khỏi tầng nước mặt Ngư trường III.",
        ],
        "Bảo vệ nhóm cá non và cá bố mẹ giúp nâng tỉ lệ sinh sản, đưa tháp tuổi dần phục hồi.",
        q_type="inference",
    )
    n_sample = 2000
    n_pre_a = n_sample * pct_a_pre // 100
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Nếu thu mẫu ngẫu nhiên ${n_sample}$ cá thể cá tại Ngư trường I (Tháp A), số lượng cá thuộc nhóm tuổi trước sinh sản theo tỉ lệ trên tháp là bao nhiêu con?",
        f"${n_pre_a}$ con (chiếm ${pct_a_pre}\\%$).",
        make_numeric_distractors(n_pre_a, [n_sample * pct_c_pre // 100, n_sample // 2, n_pre_a + 180], lambda v: f"${int(round(v))}$ con.", rng),
        f"Số cá trước sinh sản $= {n_sample} \\times {pct_a_pre}\\% = {n_pre_a}$ con.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Phân tích tháp tuổi quần thể cá biển và chính sách khai thác bền vững",
        "Quan sát 3 tháp tuổi và đọc thông tin quản lí nghề cá dưới đây để trả lời các câu hỏi.",
        ["Kiểm ngư định kì khảo sát tỉ lệ 3 nhóm tuổi sinh thái trong mẻ lưới để đánh giá sức khỏe và dự báo trữ lượng của từng ngư trường."],
        [q1, q2, q3],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Tháp tuổi 3 quần thể cá biển tại Ngư trường I (A), II (B) và III (C).",
    )


# ---------------------------------------------------------------------------
# 24. Ecological Niche Differentiation & Intercropping
# ---------------------------------------------------------------------------
def b2_g12_24_ecological_niche_intercropping(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    y_mono_corn = 6.2 if variant == 1 else 6.5
    y_inter_corn = 5.6 if variant == 1 else 5.8
    y_inter_bean = 2.4 if variant == 1 else 2.6
    y_mono_bean = 2.8 if variant == 1 else 3.0
    tbl = make_table(
        "Năng suất hạt khô (tấn/ha) ở mô hình trồng thuần và xen canh Ngô + Đậu tương",
        ["Mô hình canh tác (trên 1 ha)", "Năng suất ngô (tấn/ha)", "Năng suất đậu tương (tấn/ha)", "Tổng thu nhập quy đổi (tấn tương đương/ha)"],
        [
            ["Trồng thuần 1 ha Ngô", fmt_vn(y_mono_corn, 1), "0,0", fmt_vn(y_mono_corn, 1)],
            ["Trồng thuần 1 ha Đậu tương", "0,0", fmt_vn(y_mono_bean, 1), fmt_vn(y_mono_bean, 1)],
            ["Xen canh 1 ha Ngô + Đậu tương", fmt_vn(y_inter_corn, 1), fmt_vn(y_inter_bean, 1), fmt_vn(y_inter_corn + y_inter_bean, 1)],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "So với trồng thuần ngô hoặc trồng thuần đậu tương trên cùng diện tích 1 ha, mô hình xen canh ngô + đậu tương cho kết quả nào?",
        f"Tổng sản lượng thu hoạch tăng lên ${fmt_tex(y_inter_corn + y_inter_bean, 1)}\\text{{ tấn/ha}}$, cao hơn đáng kể so với trồng thuần từng loài.",
        [
            "Cây đậu tương làm chết toàn bộ cây ngô dẫn tới mất trắng.",
            "Tổng sản lượng xen canh chỉ bằng 1/3 so với trồng thuần đậu tương.",
            "Năng suất ngô xen canh giảm về 0 tấn/ha do cạnh tranh ánh sáng.",
        ],
        f"Tổng sản lượng xen canh đạt {fmt_vn(y_inter_corn + y_inter_bean, 1)} tấn/ha, vượt mức {fmt_vn(y_mono_corn, 1)} tấn/ha của trồng thuần ngô.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ sở sinh thái học giải thích hiệu quả vượt trội của mô hình xen canh ngô (cây C₄ cao, rễ chùm) và đậu tương (cây C₃ thấp, có nốt sần cố định đạm) là gì?",
        "Phân hóa ổ sinh thái về tầng tán ánh sáng, độ sâu bộ rễ và bổ sung nitrogen tự nhiên từ vi khuẩn nốt sần cây họ Đậu giúp giảm cạnh tranh và tăng hiệu suất sử dụng tài nguyên.",
        [
            "Hai loài có ổ sinh thái trùng khớp 100% nên loại trừ hoàn toàn lẫn nhau.",
            "Ngô truyền trực tiếp allele C₄ sang đậu tương qua không khí để đậu tương hết rễ.",
            "Đậu tương tiêu diệt toàn bộ vi khuẩn cố định đạm giúp đất giữ lại khí CO₂.",
        ],
        "Phân hóa ổ sinh thái (tầng không gian và dinh dưỡng) kết hợp cộng sinh cố định đạm tối ưu hóa năng suất trên cùng đơn vị diện tích.",
        q_type="inference",
    )
    ler = round(y_inter_corn / y_mono_corn + y_inter_bean / y_mono_bean, 2)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Hệ số sử dụng đất $\\text{LER} = \\frac{\\text{Năng suất ngô xen canh}}{\\text{Năng suất ngô thuần}} + \\frac{\\text{Năng suất đậu xen canh}}{\\text{Năng suất đậu thuần}}$ của mô hình xen canh đạt giá trị bao nhiêu? (Làm tròn đến hai chữ số thập phân).",
        f"${fmt_tex(ler, 2)}$ (vì $\\text{{LER}} > 1$ nên xen canh có hiệu quả vượt trội).",
        make_numeric_distractors(ler, [0.85, 1.00, round(ler + 0.52, 2)], lambda v: f"${fmt_tex(v, 2)}$.", rng),
        f"$\\text{{LER}} = \\frac{{{fmt_tex(y_inter_corn, 1)}}}{{{fmt_tex(y_mono_corn, 1)}}} + \\frac{{{fmt_tex(y_inter_bean, 1)}}}{{{fmt_tex(y_mono_bean, 1)}}} \\approx {fmt_tex(ler, 2)}$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Phân hóa ổ sinh thái trong mô hình xen canh nông nghiệp bền vững",
        "Đọc thông tin và bảng số liệu năng suất dưới đây để trả lời các câu hỏi.",
        ["Ứng dụng nguyên lí phân hóa ổ sinh thái giúp bố trí cây trồng xen canh nhiều tầng tán, tối ưu hóa ánh sáng, nước và dinh dưỡng khoáng."],
        [q1, q2, q3], tables=[tbl],
    )


# ---------------------------------------------------------------------------
# 25. Carbon Cycle & Freshwater Eutrophication
# ---------------------------------------------------------------------------
def b2_g12_25_carbon_cycle_eutrophication(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    do_clean = 8.4 if variant == 1 else 8.8
    do_eutr = 1.6 if variant == 1 else 1.4
    tbl = make_table(
        "Chỉ số thủy hóa và sinh học của hai hồ nước ngọt trước và sau tác động nước thải giàu N, P",
        ["Chỉ tiêu đo đạc", "Hồ 1 (Nước sạch, cân bằng)", "Hồ 2 (Bị phú dưỡng hóa nặng)"],
        [
            ["Tổng Nitrat + Phosphat hòa tan (mg/L)", "0,3", "8,5"],
            ["Mật độ vi khuẩn lam & tảo lục (tế bào/mL)", "4 500", "920 000"],
            ["Độ trong của nước (cm)", 185, 18],
            ["Nồng độ O₂ hòa tan tầng đáy lúc rạng sáng — DO (mg/L)", fmt_vn(do_clean, 1), fmt_vn(do_eutr, 1)],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Trong Hồ 2 bị phú dưỡng hóa nặng, chỉ số nào suy giảm nghiêm trọng nhất gây đe dọa trực tiếp đến sự sống của cá và động vật đáy?",
        f"Độ trong giảm từ $185\\text{{ cm}}$ xuống $18\\text{{ cm}}$ và nồng độ " + ce("O2") + f" hòa tan tầng đáy giảm mạnh xuống chỉ còn ${fmt_tex(do_eutr, 1)}\\text{{ mg/L}}$.",
        [
            "Mật độ tảo lục giảm về 0 tế bào/mL do thiếu phân bón N, P.",
            "Nồng độ O₂ hòa tan tầng đáy tăng vọt lên 185 mg/L.",
            "Tổng Nitrat và Phosphat giảm xuống mức 0,0 mg/L.",
        ],
        "Sự bùng phát tảo làm nước đục và kéo theo thiếu hụt O₂ nghiêm trọng ở tầng đáy (DO xuống dưới 2 mg/L).",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nguyên nhân sinh học trực tiếp khiến nồng độ " + ce("O2") + " hòa tan tầng đáy (DO) ở Hồ 2 sụt giảm thảm hại vào ban đêm và khi tảo tàn là gì?",
        "Tảo nở hoa che khuất ánh sáng tầng đáy làm thực vật đáy chết, đồng thời vi khuẩn hoại sinh hiếu khí bùng nổ để phân hủy lượng lớn xác tảo chết đã tiêu thụ cạn kiệt O₂ hòa tan.",
        [
            "Các phân tử nitrat tự động bay hơi kéo theo toàn bộ nước hồ bốc hơi hết.",
            "Tảo lục quang hợp liên tục vào ban đêm không có ánh sáng làm tiêu thụ nitrat.",
            "Cá tầng đáy uống hết nước làm nồng độ O₂ tăng lên gấp 10 lần.",
        ],
        "Hô hấp hiếu khí của vi sinh vật phân giải khối lượng xác tảo khổng lồ làm cạn kiệt oxygen hòa tan trong nước.",
        q_type="inference",
    )
    pct_do_drop = round((do_clean - do_eutr) * 100.0 / do_clean, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"So với Hồ 1, nồng độ {ce('O2')} hòa tan tầng đáy ở Hồ 2 đã giảm đi bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_do_drop, 1)}\\%$.",
        make_numeric_distractors(pct_do_drop, [round(do_eutr * 100.0 / do_clean, 1), 45.0, 62.5], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Mức giảm DO $= \\frac{{{fmt_tex(do_clean, 1)} - {fmt_tex(do_eutr, 1)}}}{{{fmt_tex(do_clean, 1)}}} \\times 100\\% \\approx {fmt_tex(pct_do_drop, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Chu trình dinh dưỡng, hiện tượng phú dưỡng hóa và phục hồi hệ sinh thái hồ",
        "Đọc thông tin và bảng số liệu thủy hóa dưới đây để trả lời các câu hỏi.",
        ["Hiện tượng phú dưỡng hóa (eutrophication) là vấn đề ô nhiễm môi trường nước phổ biến do dòng chảy nông nghiệp dư thừa phân đạm, lân và nước thải sinh hoạt chưa qua xử lí đổ vào ao hồ."],
        [q1, q2, q3], tables=[tbl],
    )


G12_CLUSTERS: List[Tuple[str, Callable[..., Dict[str, Any]]]] = [
    ("b2_g12_01_streptococcus_griffith_avery", b2_g12_01_streptococcus_griffith_avery),
    ("b2_g12_02_antibiotic_disk_staph", b2_g12_02_antibiotic_disk_staph),
    ("b2_g12_03_down_syndrome_maternal_age", b2_g12_03_down_syndrome_maternal_age),
    ("b2_g12_04_yellowstone_wolves_elk", b2_g12_04_yellowstone_wolves_elk),
    ("b2_g12_05_hawaii_toad_foodweb_bacteria", b2_g12_05_hawaii_toad_foodweb_bacteria),
    ("b2_g12_06_red_grouse_raptors", b2_g12_06_red_grouse_raptors),
    ("b2_g12_07_keystone_granivore_insects", b2_g12_07_keystone_granivore_insects),
    ("b2_g12_08_pedigree_two_diseases_pq", b2_g12_08_pedigree_two_diseases_pq),
    ("b2_g12_09_gel_electrophoresis_mutants", b2_g12_09_gel_electrophoresis_mutants),
    ("b2_g12_10_operon_lac_diploid_mutants", b2_g12_10_operon_lac_diploid_mutants),
    ("b2_g12_11_gene_structure_splicing_cdna", b2_g12_11_gene_structure_splicing_cdna),
    ("b2_g12_12_recombinant_insulin_plasmid", b2_g12_12_recombinant_insulin_plasmid),
    ("b2_g12_13_cell_cycle_inhibitors", b2_g12_13_cell_cycle_inhibitors),
    ("b2_g12_14_metabolic_pathway_epistasis", b2_g12_14_metabolic_pathway_epistasis),
    ("b2_g12_15_drosophila_linkage_map", b2_g12_15_drosophila_linkage_map),
    ("b2_g12_16_rabbit_coat_multiple_alleles", b2_g12_16_rabbit_coat_multiple_alleles),
    ("b2_g12_17_mitochondrial_maternal_disease", b2_g12_17_mitochondrial_maternal_disease),
    ("b2_g12_18_selfing_vs_random_mating", b2_g12_18_selfing_vs_random_mating),
    ("b2_g12_19_hardy_weinberg_selection", b2_g12_19_hardy_weinberg_selection),
    ("b2_g12_20_molecular_phylogeny_intron_exon", b2_g12_20_molecular_phylogeny_intron_exon),
    ("b2_g12_21_sympatric_allopatric_speciation", b2_g12_21_sympatric_allopatric_speciation),
    ("b2_g12_22_energy_pyramid_grassland", b2_g12_22_energy_pyramid_grassland),
    ("b2_g12_23_age_pyramid_fishery_policy", b2_g12_23_age_pyramid_fishery_policy),
    ("b2_g12_24_ecological_niche_intercropping", b2_g12_24_ecological_niche_intercropping),
    ("b2_g12_25_carbon_cycle_eutrophication", b2_g12_25_carbon_cycle_eutrophication),
]
