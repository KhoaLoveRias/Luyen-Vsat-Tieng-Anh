"""25 independent Part II experimental clusters for Grade 11 & Applied Biology (GDPT 2018)."""

from __future__ import annotations

import random
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from . import svg_plotter
from .utils import (
    build_part2_cluster,
    build_part2_mcq,
    ce,
    fmt_tex,
    fmt_vn,
    make_numeric_distractors,
    make_table,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ---------------------------------------------------------------------------
# 1. Jet lag & Bone Marrow Stem Cell Mobilization (CXCL12)
# ---------------------------------------------------------------------------
def b2_g11_01_jetlag_cxcl12(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    hsc_day = 180 + (variant - 1) * 40 + rng.choice([0, 20])
    hsc_night = 60 + (variant - 1) * 15
    cxcl_day = 42 + (variant - 1) * 6
    cxcl_night = 128 + (variant - 1) * 14
    ratio_hsc = round(hsc_day / hsc_night, 1)

    tbl = make_table(
        "Mật độ tế bào gốc tạo máu (HSC) lưu hành trong máu và nồng độ CXCL12 tủy xương ở chuột",
        ["Nhóm chuột thí nghiệm", "HSC trong máu (tế bào/mL)", "Nồng độ CXCL12 tủy xương (ng/mL)"],
        [
            ["Nhóm đối chứng — Ban ngày (pha sáng, 5 giờ sau bật đèn)", hsc_day, cxcl_day],
            ["Nhóm đối chứng — Ban đêm (pha tối, 5 giờ sau tắt đèn)", hsc_night, cxcl_night],
            ["Nhóm lệch múi giờ nhân tạo (Jet lag) — pha sáng", hsc_night + 15, cxcl_night - 18],
            ["Nhóm cắt dây thần kinh giao cảm tủy xương — pha sáng", hsc_night + 5, cxcl_night - 8],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Theo bảng số liệu ở nhóm đối chứng bình thường, tỉ số mật độ tế bào gốc tạo máu (HSC) trong máu ban ngày so với ban đêm xấp xỉ bao nhiêu lần?",
        correct_option=f"Khoảng ${fmt_tex(ratio_hsc, 1)}$ lần (cao hơn rõ rệt vào ban ngày).",
        distractors=make_numeric_distractors(
            ratio_hsc,
            [0.3, 1.0, 5.5, 6.2],
            lambda v: f"Khoảng ${fmt_tex(v, 1)}$ lần.",
            rng,
        ),
        explanation_vi=f"Tỉ số HSC ban ngày / ban đêm $= \\frac{{{hsc_day}}}{{{hsc_night}}} \\approx {fmt_tex(ratio_hsc, 1)}$ lần.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Cơ chế sinh học nào giải thích sự giảm mạnh huy động HSC ra máu ở nhóm chuột bị jet lag và nhóm cắt dây thần kinh giao cảm?",
        correct_option="Tín hiệu nhịp sinh học qua thần kinh giao cảm bị rối loạn làm duy trì nồng độ cao CXCL12 trong tủy xương, giữ chặt HSC ở lại hốc tủy.",
        distractors=[
            "Thần kinh giao cảm trực tiếp kích thích hồng cầu thực bào toàn bộ tế bào gốc trong máu ngoại vi.",
            "Jet lag làm tăng đột biến hàm lượng hormone insulin khiến tủy xương ngừng tạo mọi tế bào máu.",
            "CXCL12 là kháng thể phá hủy HSC nên khi CXCL12 tăng cao thì toàn bộ HSC bị chết theo chương trình.",
        ],
        explanation_vi="Khi nhịp sinh học ổn định, tín hiệu giao cảm ban ngày ức chế tiết CXCL12 (chất giữ HSC trong tủy) để giải phóng HSC ra máu; jet lag hoặc cắt giao cảm làm CXCL12 giữ ở mức cao.",
        q_type="inference",
    )

    vol_blood_ml = rng.choice([2, 3])
    total_day = hsc_day * vol_blood_ml
    total_night = hsc_night * vol_blood_ml
    diff_cells = total_day - total_night
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question=f"Nếu một con chuột đối chứng có tổng thể tích máu lưu hành là ${vol_blood_ml}\\text{{ mL}}$, số lượng HSC lưu hành trong máu vào pha sáng nhiều hơn pha tối là bao nhiêu tế bào?",
        correct_option=f"${diff_cells}$ tế bào.",
        distractors=make_numeric_distractors(
            diff_cells,
            [hsc_day - hsc_night, total_day, total_night, diff_cells + 80],
            lambda v: f"${int(round(v))}$ tế bào.",
            rng,
        ),
        explanation_vi=f"Chênh lệch $= ({hsc_day} - {hsc_night}) \\times {vol_blood_ml} = {diff_cells}$ tế bào.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Nhịp sinh học, hiện tượng Jet lag và huy động tế bào gốc tủy xương (CXCL12)",
        instruction="Đọc ngữ liệu thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi từ {start} đến {end}.".format(start=start_q_num, end=start_q_num + 2),
        paragraphs=[
            "Các tế bào gốc tạo máu (HSC) cư trú trong tủy xương được neo giữ bởi chemokine **CXCL12**. Ở động vật có vú, sự giải phóng HSC từ tủy xương ra máu tuần hoàn dao động theo nhịp ngày đêm dưới sự điều hòa của đồng hồ sinh học trung ương qua sợi thần kinh giao cảm.",
            "Để nghiên cứu tác động của rối loạn nhịp sinh học (jet lag — đảo lộn chu kì sáng tối) lên quá trình huy động tế bào gốc, nhóm nghiên cứu đo đồng thời mật độ HSC trong máu và nồng độ CXCL12 trong tủy xương của 4 nhóm chuột thí nghiệm.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 2. Fish Digestion & Diet Composition
# ---------------------------------------------------------------------------
def b2_g11_02_fish_digestion_diet(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    prot_a = 480 + (variant - 1) * 60
    amy_a = 120 + (variant - 1) * 20
    prot_b = 210 + (variant - 1) * 30
    amy_b = 460 + (variant - 1) * 50
    lip_c = 390 + (variant - 1) * 40

    tbl = make_table(
        "Hoạt tính enzyme tiêu hóa (U/mg protein) ở ruột cá chép khi nuôi bằng 3 khẩu phần khác nhau",
        ["Khẩu phần ăn thử nghiệm", "Protease (phân giải protein)", "Amylase (phân giải tinh bột)", "Lipase (phân giải lipid)", "Thời gian tiêu hóa hoàn toàn (giờ)"],
        [
            ["Khẩu phần 1 (Giàu đạm cá 55%)", prot_a, amy_a, 110, "7,5"],
            ["Khẩu phần 2 (Giàu tinh bột ngô 60%)", prot_b, amy_b, 95, "4,5"],
            ["Khẩu phần 3 (Giàu dầu thực vật 25%)", 260, 180, lip_c, "11,0"],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Khi chuyển cá chép từ khẩu phần giàu đạm (Khẩu phần 1) sang khẩu phần giàu tinh bột (Khẩu phần 2), hoạt tính enzyme nào tăng mạnh nhất?",
        correct_option=f"Amylase tăng từ ${amy_a}$ lên ${amy_b}\\text{{ U/mg protein}}$.",
        distractors=[
            f"Protease tăng từ ${prot_b}$ lên ${prot_a}\\text{{ U/mg protein}}$.",
            f"Lipase tăng từ $95$ lên ${lip_c}\\text{{ U/mg protein}}$.",
            "Cả ba enzyme protease, amylase và lipase đều giảm về mức 0.",
        ],
        explanation_vi=f"Bảng số liệu cho thấy ở Khẩu phần 2 giàu tinh bột, hoạt tính amylase tăng mạnh từ {amy_a} lên {amy_b} U/mg protein.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Vì sao thời gian tiêu hóa hoàn toàn ở Khẩu phần 3 (giàu lipid) kéo dài nhất ($11{,}0$ giờ) so với hai khẩu phần còn lại?",
        correct_option="Lipid không tan trong nước nên cần thời gian nhũ tương hóa bởi dịch mật và làm chậm quá trình đẩy thức ăn qua ống tiêu hóa.",
        distractors=[
            "Lipid làm biến tính hoàn toàn mọi enzyme protease và amylase ngay tại khoang miệng.",
            "Cá chép là loài ăn thực vật nên ruột không có khả năng hấp thụ bất kì acid béo nào.",
            "Tinh bột ở Khẩu phần 2 ức chế túi mật co bóp nên thức ăn đi qua ruột trong 11 giờ.",
        ],
        explanation_vi="Chất béo cần được muối mật nhũ tương hóa trước khi lipase thủy phân và kích thích điều hòa làm chậm nhu động đẩy thức ăn xuống ruột.",
        q_type="inference",
    )

    fold_amy = round(amy_b / amy_a, 2)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question="Hoạt tính enzyme amylase ở cá nuôi Khẩu phần 2 gấp bao nhiêu lần so với cá nuôi Khẩu phần 1? (Làm tròn đến hai chữ số thập phân).",
        correct_option=f"${fmt_tex(fold_amy, 2)}$ lần.",
        distractors=make_numeric_distractors(
            fold_amy,
            [round(prot_a / prot_b, 2), round(amy_a / amy_b, 2), round(fold_amy + 1.15, 2)],
            lambda v: f"${fmt_tex(v, 2)}$ lần.",
            rng,
        ),
        explanation_vi=f"Tỉ lệ $= \\frac{{{amy_b}}}{{{amy_a}}} \\approx {fmt_tex(fold_amy, 2)}$ lần.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Thích nghi hoạt tính enzyme tiêu hóa theo thành phần thức ăn ở cá",
        instruction="Đọc thông tin thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            "Các loài cá ăn tạp có khả năng điều chỉnh hoạt tính hệ enzyme tiêu hóa trong ống tiêu hóa để thích nghi với sự thay đổi thành phần dinh dưỡng của nguồn thức ăn theo mùa.",
            "Thí nghiệm kéo dài 4 tuần trên cá chép (*Cyprinus carpio*) chia thành 3 nhóm sử dụng các khẩu phần khác nhau và đo hoạt tính protease, amylase, lipase tại dịch ruột cùng thời gian tiêu hóa toàn phần.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 3. Liposome PEG Drug Delivery Technology
# ---------------------------------------------------------------------------
def b2_g11_03_liposome_peg_drug(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    t_free = 0.8 + (variant - 1) * 0.2
    t_plain = 2.4 + (variant - 1) * 0.4
    t_peg = 24.0 + (variant - 1) * 4.0
    tumor_free = 2.5 + (variant - 1) * 0.5
    tumor_peg = 18.0 + (variant - 1) * 2.0

    tbl = make_table(
        "Dược động học của thuốc kháng ung thư ở 3 dạng bào chế tiêm tĩnh mạch trên mô hình chuột",
        ["Dạng bào chế thuốc", "Thời gian bán thải t₁/₂ trong máu (giờ)", "Tỉ lệ bị đại thực bào gan/lách bắt giữ sau 4 giờ (%)", "Tỉ lệ thuốc tích lũy tại mô khối u (%)"],
        [
            ["Thuốc tự do (không bọc)", fmt_vn(t_free, 1), 15, fmt_vn(tumor_free, 1)],
            ["Liposome thường (màng phospholipid kép)", fmt_vn(t_plain, 1), 78, "6,2"],
            ["Liposome gắn chuỗi PEG (Stealth Liposome)", fmt_vn(t_peg, 1), 18, fmt_vn(tumor_peg, 1)],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Dạng bào chế nào đạt hiệu quả tích lũy thuốc tại mô khối u cao nhất và có tỉ lệ bị đại thực bào bắt giữ thấp nhất trong hai dạng liposome?",
        correct_option=f"Liposome gắn chuỗi PEG (tích lũy ${fmt_tex(tumor_peg, 1)}\\%$ tại khối u, chỉ $18\\%$ bị đại thực bào bắt giữ).",
        distractors=[
            f"Liposome thường (tích lũy ${fmt_tex(tumor_peg, 1)}\\%$ tại khối u và $18\\%$ bị đại thực bào bắt giữ).",
            f"Thuốc tự do không bọc (thời gian bán thải dài nhất tới ${fmt_tex(t_peg, 1)}$ giờ).",
            "Cả ba dạng bào chế đều bị đại thực bào gan bắt giữ $78\\%$ như nhau.",
        ],
        explanation_vi="Chuỗi polymer PEG tạo lớp áo ưa nước giúp liposome tránh bị protein huyết tương gắn nhãn (opsonin hóa) và tránh bị đại thực bào tiêu diệt sớm.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Cấu trúc lớp màng kép phospholipid của liposome giúp vận chuyển thuốc vào tế bào đích thuận lợi nhờ đặc tính sinh học nào của màng sinh chất?",
        correct_option="Tương đồng về bản chất lớp kép phospholipid cho phép liposome dung hợp với màng sinh chất hoặc nhập bào để giải phóng thuốc vào tế bào chất.",
        distractors=[
            "Liposome phá vỡ hoàn toàn nhân tế bào ung thư bằng enzyme cắt giới hạn.",
            "Lớp kép phospholipid chỉ tan trong nước cất tinh khiết và không bao giờ tiếp xúc với màng tế bào.",
            "Chuỗi PEG biến tế bào ung thư thành tế bào hồng cầu không nhân.",
        ],
        explanation_vi="Cấu trúc khảm động của màng tế bào cho phép các túi màng phospholipid (liposome) hòa nhập màng hoặc được nhập bào.",
        q_type="inference",
    )

    ratio_t = round(t_peg / t_free, 1)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question="Thời gian bán thải trong máu ($t_{1/2}$) của thuốc bọc Liposome gắn PEG kéo dài gấp bao nhiêu lần so với dạng thuốc tự do?",
        correct_option=f"${fmt_tex(ratio_t, 1)}$ lần.",
        distractors=make_numeric_distractors(
            ratio_t,
            [round(t_plain / t_free, 1), round(t_peg / t_plain, 1), ratio_t + 8.0],
            lambda v: f"${fmt_tex(v, 1)}$ lần.",
            rng,
        ),
        explanation_vi=f"Tỉ số thời gian bán thải $= \\frac{{{fmt_tex(t_peg, 1)}}}{{{fmt_tex(t_free, 1)}}} = {fmt_tex(ratio_t, 1)}$ lần.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Công nghệ nano Liposome (PEG) dẫn thuốc đích qua hệ tuần hoàn",
        instruction="Đọc thông tin nghiên cứu dược động học và bảng số liệu dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            "Liposome là các túi cầu nano có lớp vỏ kép phospholipid mô phỏng màng sinh chất, giúp bao gói các phân tử thuốc dễ bị phân hủy. Tuy nhiên, liposome thông thường nhanh chóng bị hệ đại thực bào ở gan và lách nhận diện, bắt giữ khỏi tuần hoàn.",
            "Khi gắn thêm các chuỗi polymer polyethylene glycol (PEG) lên bề mặt màng liposome, các nhà khoa học thu được số liệu so sánh khả năng lưu hành trong máu và tích lũy tại mô đích như bảng dưới đây.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 4. Mice Hypoxia Adaptation for 6 Weeks
# ---------------------------------------------------------------------------
def b2_g11_04_hypoxia_mice_6weeks(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    hb_ctrl = 14.2 + (variant - 1) * 0.4
    hb_hypo = 19.6 + (variant - 1) * 0.6
    rv_ctrl = 30 + (variant - 1) * 2
    rv_hypo = 45 + (variant - 1) * 3
    hct_ctrl = 44
    hct_hypo = 58 + (variant - 1) * 2

    tbl = make_table(
        "Chỉ số sinh lí tuần hoàn và hô hấp của chuột sau 6 tuần sống ở điều kiện thiếu O₂ (10% O₂)",
        ["Chỉ tiêu đo đạc", "Nhóm đối chứng (21% O₂)", "Nhóm thiếu O₂ 6 tuần (10% O₂)"],
        [
            ["Nồng độ hemoglobin (g/dL máu)", fmt_vn(hb_ctrl, 1), fmt_vn(hb_hypo, 1)],
            ["Tỉ lệ hồng cầu — Hematocrit (%)", hct_ctrl, hct_hypo],
            ["Khối lượng cơ tâm thất phải (mg)", rv_ctrl, rv_hypo],
            ["Thời gian co cơ hoành đến mỏi (phút)", 20, 32],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Khi sống trong điều kiện $10\\%$ " + ce("O2") + " suốt 6 tuần, chỉ số nào sau đây tăng lên để tăng khả năng mang oxygen của mỗi đơn vị thể tích máu?",
        correct_option=f"Hematocrit tăng từ ${hct_ctrl}\\%$ lên ${hct_hypo}\\%$ và hemoglobin tăng từ ${fmt_tex(hb_ctrl, 1)}$ lên ${fmt_tex(hb_hypo, 1)}\\text{{ g/dL}}$.",
        distractors=[
            f"Hematocrit giảm từ ${hct_hypo}\\%$ xuống ${hct_ctrl}\\%$ để làm máu loãng hơn.",
            "Khối lượng tâm thất phải giảm xuống $0\\text{ mg}$ để tiết kiệm năng lượng.",
            "Hemoglobin bị phân hủy hoàn toàn thành urea thải qua thận.",
        ],
        explanation_vi="Thiếu O₂ kích thích thận tăng tiết hormone erythropoietin (EPO), thúc đẩy tủy xương tạo hồng cầu và tổng hợp thêm hemoglobin.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Nguyên nhân trực tiếp dẫn đến sự phì đại khối lượng cơ tâm thất phải ở nhóm chuột thiếu oxygen mạn tính là gì?",
        correct_option="Tình trạng thiếu O₂ phế nang gây co mạch máu phổi làm tăng huyết áp động mạch phổi, buộc tâm thất phải co bóp mạnh hơn để bơm máu lên phổi.",
        distractors=[
            "Tâm thất phải là buồng tim trực tiếp bơm máu qua động mạch chủ đi nuôi não bộ.",
            "Cơ hoành đẩy máu tĩnh mạch trào ngược vào tâm thất trái gây teo tâm thất trái.",
            "Thiếu O₂ làm mất hoàn toàn van ba lá khiến máu tự chảy mà không cần cơ tâm thất.",
        ],
        explanation_vi="Tâm thất phải bơm máu lên vòng tuần hoàn phổi; khi mạch phổi co do thiếu O₂, kháng lực phổi tăng cao làm cơ tâm thất phải dày lên thích nghi.",
        q_type="inference",
    )

    pct_rv = round((rv_hypo - rv_ctrl) * 100.0 / rv_ctrl, 1)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question="Khối lượng cơ tâm thất phải ở nhóm chuột thiếu O₂ 6 tuần tăng thêm bao nhiêu phần trăm so với nhóm đối chứng? (Làm tròn đến một chữ số thập phân).",
        correct_option=f"${fmt_tex(pct_rv, 1)}\\%$.",
        distractors=make_numeric_distractors(
            pct_rv,
            [round((rv_hypo - rv_ctrl) * 100.0 / rv_hypo, 1), 15.0, 25.0, 65.0],
            lambda v: f"${fmt_tex(v, 1)}\\%$.",
            rng,
        ),
        explanation_vi=f"Mức tăng $= \\frac{{{rv_hypo} - {rv_ctrl}}}{{{rv_ctrl}}} \\times 100\\% = {fmt_tex(pct_rv, 1)}\\%$.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Thích nghi sinh lí của chuột khi sống trong môi trường thiếu oxygen kéo dài",
        instruction="Đọc kết quả thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            f"Ở vùng núi cao có phân áp {ce('O2')} thấp, động vật có vú phải trải qua hàng loạt biến đổi thích nghi về huyết học, tim mạch và cơ hô hấp để đảm bảo cung cấp đủ {ce('O2')} cho mô.",
            f"Các nhà sinh lí học nuôi chuột nhắt trong buồng khí áp suất thường nhưng nồng độ {ce('O2')} chỉ còn $10\\%$ suốt 6 tuần và ghi nhận các chỉ số dưới đây.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 5. Endotherm vs Ectotherm Respiration Rate
# ---------------------------------------------------------------------------
def b2_g11_05_endotherm_vs_ectotherm(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    m_10 = 4.5 + (variant - 1) * 0.5
    m_25 = 1.8 + (variant - 1) * 0.2
    m_35 = 2.4 + (variant - 1) * 0.2
    l_10 = 0.12 + (variant - 1) * 0.03
    l_25 = 0.42 + (variant - 1) * 0.06
    l_35 = 0.84 + (variant - 1) * 0.12

    tbl = make_table(
        "Tốc độ tiêu thụ O₂ (mL O₂/g·giờ) của chuột đồng (25 g) và thằn lằn (25 g) theo nhiệt độ",
        ["Nhiệt độ buồng đo (°C)", "Chuột đồng (mL O₂/g·h)", "Thằn lằn (mL O₂/g·h)"],
        [
            ["10°C", fmt_vn(m_10, 2), fmt_vn(l_10, 2)],
            ["25°C", fmt_vn(m_25, 2), fmt_vn(l_25, 2)],
            ["35°C", fmt_vn(m_35, 2), fmt_vn(l_35, 2)],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Khi nhiệt độ môi trường hạ từ $25^\\circ\\text{C}$ xuống $10^\\circ\\text{C}$, xu hướng biến đổi tốc độ hô hấp của chuột đồng và thằn lằn khác nhau như thế nào?",
        correct_option="Tốc độ tiêu thụ O₂ của chuột đồng tăng mạnh, trong khi tốc độ tiêu thụ O₂ của thằn lằn giảm mạnh.",
        distractors=[
            "Cả chuột đồng và thằn lằn đều tăng tốc độ tiêu thụ O₂ gấp đôi ở 10°C.",
            "Cả hai loài đều giảm tốc độ tiêu thụ O₂ về gần 0 ở 10°C.",
            "Chuột đồng giảm tiêu thụ O₂ xuống 0,12 còn thằn lằn tăng lên 4,50.",
        ],
        explanation_vi=f"Ở 10°C, chuột đồng tăng hô hấp lên {fmt_vn(m_10, 2)} mL O₂/g·h để sinh nhiệt; thằn lằn giảm xuống {fmt_vn(l_10, 2)} mL O₂/g·h.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Cơ chế sinh lí nào giải thích sự khác biệt trên giữa động vật hằng nhiệt và động vật biến nhiệt?",
        correct_option="Chuột đồng là động vật hằng nhiệt nên tăng cường chuyển hóa hiếu khí để bù đắp mất nhiệt khi lạnh; thằn lằn là động vật biến nhiệt có thân nhiệt và tốc độ enzyme giảm theo môi trường.",
        distractors=[
            "Thằn lằn là động vật hằng nhiệt sử dụng phổi túi khí còn chuột đồng trao đổi khí qua da.",
            "Ở 10°C, enzyme hô hấp của chuột đồng bị đông đặc nên cần nhiều O₂ hơn để phá băng.",
            "Chuột đồng chuyển sang quang hợp ở nhiệt độ thấp còn thằn lằn chuyển sang lên men rượu.",
        ],
        explanation_vi="Động vật hằng nhiệt giữ thân nhiệt ổn định bằng sinh nhiệt nội sinh; động vật biến nhiệt phụ thuộc nhiệt độ ngoài nên giảm trao đổi chất khi lạnh.",
        q_type="inference",
    )

    mass_g = 25
    hours = 4
    o2_mouse = round(m_10 * mass_g * hours, 1)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question=f"Ở nhiệt độ $10^\\circ\\text{{C}}$, một con chuột đồng nặng ${mass_g}\\text{{ g}}$ tiêu thụ tổng cộng bao nhiêu mL khí {ce('O2')} trong thời gian ${hours}$ giờ?",
        correct_option=f"${fmt_tex(o2_mouse, 1)}\\text{{ mL}}$ {ce('O2')}.",
        distractors=make_numeric_distractors(
            o2_mouse,
            [round(m_25 * mass_g * hours, 1), round(l_10 * mass_g * hours, 1), round(m_10 * mass_g, 1)],
            lambda v: f"${fmt_tex(v, 1)}\\text{{ mL}}$ {ce('O2')}.",
            rng,
        ),
        explanation_vi=f"Lượng {ce('O2')} tiêu thụ $= {fmt_tex(m_10, 2)} \\times {mass_g} \\times {hours} = {fmt_tex(o2_mouse, 1)}\\text{{ mL}}$.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Tốc độ hô hấp ở động vật hằng nhiệt và động vật biến nhiệt",
        instruction="Đọc ngữ liệu thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            f"Tốc độ tiêu thụ {ce('O2')} trên một đơn vị khối lượng cơ thể phản ánh cường độ chuyển hóa năng lượng của động vật. Người ta chọn một con chuột đồng (thú hằng nhiệt) và một con thằn lằn (bò sát biến nhiệt) có cùng khối lượng $25\\text{{ g}}$ để đo lượng {ce('O2')} tiêu thụ ở ba mức nhiệt độ khác nhau.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 6. Maize (C4) vs Rice (C3) Photosynthesis CO2 (SVG)
# ---------------------------------------------------------------------------
def b2_g11_06_maize_vs_rice_co2(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    c3_comp = 50.0 if variant == 1 else 60.0
    c3_sat = 800.0 if variant == 1 else 850.0
    c3_max = 26.0 if variant == 1 else 28.0
    c4_comp = 5.0 if variant == 1 else 8.0
    c4_sat = 400.0 if variant == 1 else 420.0
    c4_max = 40.0 if variant == 1 else 44.0

    fname = f"photosynthesis-co2-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_photosynthesis_co2(
            title="Cường độ quang hợp của lúa (C₃) và ngô (C₄) theo nồng độ CO₂",
            c3_comp=c3_comp,
            c3_sat=c3_sat,
            c3_max=c3_max,
            c4_comp=c4_comp,
            c4_sat=c4_sat,
            c4_max=c4_max,
            dark_resp=-4.0,
            out_path=asset_dir / fname,
        )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Dựa vào đồ thị thực nghiệm, điểm bù " + ce("CO2") + " và cường độ quang hợp bão hòa của ngô (" + ce("C4") + ") lần lượt là:",
        correct_option=f"Điểm bù ${int(c4_comp)}\\text{{ ppm}}$ và cường độ bão hòa ${int(c4_max)}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$.",
        distractors=[
            f"Điểm bù ${int(c3_comp)}\\text{{ ppm}}$ và cường độ bão hòa ${int(c3_max)}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$.",
            f"Điểm bù ${int(c4_sat)}\\text{{ ppm}}$ và cường độ bão hòa ${int(c3_max)}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$.",
            f"Điểm bù $0\\text{{ ppm}}$ và cường độ bão hòa ${int(c4_max) + 10}\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$.",
        ],
        explanation_vi=f"Đường cong C₄ (màu xanh lục) cắt trục hoành tại điểm bù {int(c4_comp)} ppm và đạt đỉnh bão hòa ở mức {int(c4_max)} mg CO₂/dm²·h.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question=f"Vì sao cây ngô ({ce('C4')}) vẫn quang hợp hiệu quả ở nồng độ {ce('CO2')} rất thấp và không bị sụt giảm năng suất do hô hấp sáng như cây lúa ({ce('C3')})?",
        correct_option=f"Cây ngô sử dụng enzyme PEP carboxylase có ái lực rất cao với {ce('CO2')} (không phản ứng với {ce('O2')}) để bơm cô đặc {ce('CO2')} cho RuBisCO trong tế bào bao bó mạch.",
        distractors=[
            "Cây ngô không có enzyme RuBisCO mà chỉ sử dụng lục lạp ở rễ để cố định nitrogen.",
            f"Cây ngô thải ra khí {ce('O2')} qua lỗ thở côn trùng để đẩy khí {ce('CO2')} vào khí khổng.",
            f"Cây ngô chỉ mở khí khổng vào ban đêm như thực vật CAM để tránh ánh sáng.",
        ],
        explanation_vi="Cơ chế cô đặc CO₂ ở tế bào bao bó mạch của thực vật C₄ triệt tiêu hoạt tính oxygenase của RuBisCO, loại bỏ hô hấp sáng.",
        q_type="inference",
    )

    area = rng.choice([25, 30])
    hrs = 4
    diff_g = round((c4_max - c3_max) * area * hrs / 1000.0, 2)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question=f"Ở nồng độ {ce('CO2')} bão hòa ($900\\text{{ ppm}}$), trên cùng diện tích lá ${area}\\text{{ dm}}^2$ trong ${hrs}$ giờ, cây ngô hấp thụ nhiều hơn cây lúa bao nhiêu gam {ce('CO2')}?",
        correct_option=f"${fmt_tex(diff_g, 2)}\\text{{ g}}$ {ce('CO2')}.",
        distractors=make_numeric_distractors(
            diff_g,
            [round(c4_max * area * hrs / 1000.0, 2), round(c3_max * area * hrs / 1000.0, 2), round(diff_g + 0.85, 2)],
            lambda v: f"${fmt_tex(v, 2)}\\text{{ g}}$ {ce('CO2')}.",
            rng,
        ),
        explanation_vi=f"Chênh lệch $= ({int(c4_max)} - {int(c3_max)}) \\times {area} \\times {hrs} = {int((c4_max - c3_max) * area * hrs)}\\text{{ mg}} = {fmt_tex(diff_g, 2)}\\text{{ g}}$.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Năng suất quang hợp của ngô (C₄) và lúa (C₃) theo nồng độ CO₂",
        instruction="Quan sát đồ thị và đọc thông tin dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            f"Trong điều kiện ánh sáng bão hòa và nhiệt độ nhiệt đới, nhóm nghiên cứu nông học so sánh tốc độ cố định {ce('CO2')} thuần giữa cây lúa ({ce('C3')}) và cây ngô ({ce('C4')}) khi tăng dần nồng độ {ce('CO2')} từ $0$ đến $1000\\text{{ ppm}}$.",
        ],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Đồ thị cường độ quang hợp của cây lúa (C₃) và cây ngô (C₄) theo nồng độ CO₂.",
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 7. Tenebrio molitor Life Cycle on 4 Diets
# ---------------------------------------------------------------------------
def b2_g11_07_tenebrio_molitor_diet(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    d1_days = 78 + (variant - 1) * 4
    d2_days = 62 + (variant - 1) * 3
    d3_days = 96 + (variant - 1) * 5
    d4_days = 112 + (variant - 1) * 6

    surv2 = 92 - (variant - 1) * 2
    mass2 = 148 + (variant - 1) * 10
    mass4 = 74 + (variant - 1) * 5

    tbl = make_table(
        "Ảnh hưởng của 4 loại thức ăn đến vòng đời sâu bột Tenebrio molitor (28°C, ẩm độ 70%)",
        ["Loại thức ăn", "Thời gian pha ấu trùng (ngày)", "Khối lượng nhộng trung bình (mg)", "Tỉ lệ sống thành bọ trưởng thành (%)"],
        [
            ["Lô A: Cám mì nguyên chất", d1_days, 118, 76],
            ["Lô B: Cám mì + 15% bột đậu nành + cà rốt tươi", d2_days, mass2, surv2],
            ["Lô C: Bột ngô tinh chế", d3_days, 96, 62],
            ["Lô D: Mùn cưa trộn 10% tinh bột sắn", d4_days, mass4, 34],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Khẩu phần thức ăn ở lô nào rút ngắn thời gian pha ấu trùng nhanh nhất đồng thời đạt tỉ lệ sống thành bọ trưởng thành cao nhất?",
        correct_option=f"Lô B: cám mì + $15\\%$ bột đậu nành + cà rốt tươi ({d2_days} ngày, tỉ lệ sống ${surv2}\\%$).",
        distractors=[
            f"Lô D: mùn cưa trộn $10\\%$ tinh bột sắn ({d4_days} ngày, tỉ lệ sống $34\\%$).",
            f"Lô A: cám mì nguyên chất ({d1_days} ngày, tỉ lệ sống $76\\%$).",
            f"Lô C: bột ngô tinh chế ({d3_days} ngày, tỉ lệ sống $62\\%$).",
        ],
        explanation_vi=f"Ở Lô B, sâu bột phát triển nhanh nhất ({d2_days} ngày), khối lượng nhộng lớn nhất ({mass2} mg) và tỉ lệ sống cao nhất ({surv2}%).",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Vì sao việc bổ sung bột đậu nành và cà rốt tươi ở Lô B cải thiện vượt trội sinh trưởng và biến thái của ấu trùng *Tenebrio molitor*?",
        correct_option="Bột đậu nành cung cấp giàu protein và amino acid thiết yếu để lột xác tạo mô mới, còn cà rốt cung cấp nước và vitamin (tiền vitamin A).",
        distractors=[
            "Đậu nành chứa chất độc ức chế hoàn toàn sự lột xác nên ấu trùng bỏ qua giai đoạn nhộng.",
            "Cà rốt cung cấp diệp lục giúp ấu trùng tự quang hợp không cần tiêu hóa thức ăn.",
            "Mùn cưa ở Lô D chứa quá nhiều protein động vật khiến sâu bị ngộ độc thừa đạm.",
        ],
        explanation_vi="Sâu bột biến thái hoàn toàn (trứng → ấu trùng → nhộng → trưởng thành) cần nguồn đạm, nước và vitamin cân đối để tổng hợp chitin và ecdysone lột xác.",
        q_type="inference",
    )

    n_larvae = 500
    adults_b = int(round(n_larvae * surv2 / 100.0))
    adults_d = int(round(n_larvae * 34 / 100.0))
    diff_adults = adults_b - adults_d
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question=f"Nếu bắt đầu nuôi ${n_larvae}$ ấu trùng mới nở ở mỗi lô, số lượng bọ trưởng thành thu được ở Lô B nhiều hơn Lô D bao nhiêu cá thể?",
        correct_option=f"${diff_adults}$ cá thể.",
        distractors=make_numeric_distractors(
            diff_adults,
            [adults_b, adults_d, diff_adults - 50, diff_adults + 60],
            lambda v: f"${int(round(v))}$ cá thể.",
            rng,
        ),
        explanation_vi=f"Số bọ trưởng thành: Lô B $= {n_larvae} \\times {surv2}\\% = {adults_b}$; Lô D $= {n_larvae} \\times 34\\% = {adults_d}$. Hiệu số $= {adults_b} - {adults_d} = {diff_adults}$ cá thể.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Ảnh hưởng của thức ăn đến vòng đời sâu bột Tenebrio molitor",
        instruction="Đọc thông tin nghiên cứu và bảng số liệu dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            "Sâu bột (*Tenebrio molitor*) là loài côn trùng biến thái hoàn toàn được nuôi rộng rãi làm nguồn protein thay thế. Thành phần dinh dưỡng của khẩu phần ảnh hưởng trực tiếp đến tốc độ sinh trưởng, khối lượng nhộng và tỉ lệ sống sót qua quá trình lột xác.",
            "Các nhà nghiên cứu nuôi 4 lô ấu trùng *T. molitor* trong cùng điều kiện nhiệt độ $28^\\circ\\text{C}$, độ ẩm $70\\%$ trên 4 loại giá thể thức ăn khác nhau.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 8. Tomato pro and pro-2 Mutants (GA Signaling & Seedless Fruit)
# ---------------------------------------------------------------------------
def b2_g11_08_pro_tomato_seedless(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    h_wt = 42 + (variant - 1) * 4
    h_pro = 68 + (variant - 1) * 6
    h_pro2 = 58 + (variant - 1) * 5

    tbl = make_table(
        "Đặc điểm sinh trưởng và đậu quả không hạt ở cà chua kiểu dại (WT) và hai dòng đột biến pro, pro-2",
        ["Dòng cà chua", "Chiều cao cây 6 tuần tuổi (cm)", "Đáp ứng khi bổ sung chất ức chế tổng hợp GA (paclobutrazol)", "Tỉ lệ quả không hạt khi không thụ phấn (%)"],
        [
            ["Kiểu dại (WT)", h_wt, "Cây bị lùn đi rõ rệt", 0],
            ["Đột biến pro (mất chức năng protein DELLA)", h_pro, "Vẫn giữ kiểu hình thân cao vượt trội", 85],
            ["Đột biến pro-2 (giảm chức năng một phần DELLA)", h_pro2, "Giảm nhẹ chiều cao nhưng vẫn cao hơn WT", 64],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Dựa vào bảng kết quả, đặc điểm nổi bật của hai dòng đột biến *pro* và *pro-2* khi không được thụ phấn là gì?",
        correct_option="Thân cao hơn kiểu dại và tạo tỉ lệ cao quả không hạt (85% ở *pro* và 64% ở *pro-2*) dù không cần thụ phấn.",
        distractors=[
            "Cây lùn hơn kiểu dại và không bao giờ tạo quả khi thiếu thụ phấn.",
            "Hoàn toàn không phát triển thân lá khi xử lí chất ức chế paclobutrazol.",
            "Cả hai dòng đột biến đều cho 0% quả không hạt giống hệt kiểu dại WT.",
        ],
        explanation_vi="Đột biến *pro* và *pro-2* cho cây cao hơn WT (68–74 cm và 58–63 cm so với 42–46 cm) và đậu quả không hạt tới 64–85%.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Bình thường protein DELLA đóng vai trò kìm hãm đáp ứng với hormone gibberellin (GA). Vì sao đột biến mất chức năng protein DELLA ở cây *pro* vẫn giữ thân cao khi bị chặn tổng hợp GA bằng paclobutrazol?",
        correct_option="Vì không còn protein DELLA ức chế nên con đường tín hiệu GA luôn ở trạng thái bật thường trực ngay cả khi không có hormone GA.",
        distractors=[
            "Vì paclobutrazol kích thích mạnh sản sinh ethylene làm kéo dài lóng thân cà chua.",
            "Vì đột biến *pro* biến bầu nhụy thành cơ quan quang hợp thay thế toàn bộ lá cây.",
            "Vì protein DELLA là enzyme tổng hợp trực tiếp diệp lục a ở lục lạp.",
        ],
        explanation_vi="Trong tế bào bình thường, GA gắn thụ thể làm phân hủy protein kìm hãm DELLA để mở gene kéo dài thân và đậu quả; khi DELLA đột biến mất chức năng (*pro*), phản ứng GA xảy ra liên tục.",
        q_type="inference",
    )

    pct_diff = round((h_pro - h_wt) * 100.0 / h_wt, 1)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question="Ở 6 tuần tuổi, chiều cao cây đột biến *pro* lớn hơn chiều cao cây kiểu dại (WT) bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        correct_option=f"${fmt_tex(pct_diff, 1)}\\%$.",
        distractors=make_numeric_distractors(
            pct_diff,
            [round((h_pro2 - h_wt) * 100.0 / h_wt, 1), round((h_pro - h_wt) * 100.0 / h_pro, 1), pct_diff - 15.0],
            lambda v: f"${fmt_tex(v, 1)}\\%$.",
            rng,
        ),
        explanation_vi=f"Phần trăm vượt trội $= \\frac{{{h_pro} - {h_wt}}}{{{h_wt}}} \\times 100\\% \\approx {fmt_tex(pct_diff, 1)}\\%$.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Đột biến pro, pro-2 trên đường tín hiệu gibberellin và tạo quả cà chua không hạt",
        instruction="Đọc thông tin nghiên cứu và bảng kết quả dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            "Hormone gibberellin (GA) thúc đẩy kéo dài lóng thân và phát triển bầu nhụy thành quả. Trong cơ chế truyền tin nội bào, các protein **DELLA** hoạt động như 'phanh hãm' ức chế biểu hiện các gene đáp ứng GA cho đến khi GA kích hoạt sự phân giải DELLA.",
            "Các nhà chọn giống phân lập được hai dòng cà chua đột biến *pro* và *pro-2* bị sai hỏng tại gene mã hóa protein DELLA và tiến hành khảo sát như bảng dưới đây.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 9. Paraffin Paper K+ Transport Experiment (Xylem vs Phloem)
# ---------------------------------------------------------------------------
def b2_g11_09_paraffin_k_xylem(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    x_below = 54 + (variant - 1) * 8
    p_below = 88 + (variant - 1) * 10
    x_mid_ctrl = 42 + (variant - 1) * 6
    p_mid_ctrl = 58 + (variant - 1) * 8
    x_mid_par = 50 + (variant - 1) * 6
    p_mid_par = 14 + (variant - 1) * 2
    x_above_par = 46 + (variant - 1) * 5
    p_above_par = 3

    tbl = make_table(
        "Hàm lượng K⁺ phóng xạ (đếm/phút·mg khô) trên đoạn thân cây liễu sau 5 giờ cung cấp ở rễ",
        ["Đoạn thân đo đạc", "Đối chứng (không chèn): Gỗ", "Đối chứng (không chèn): Vỏ", "Thí nghiệm (có chèn parafin): Gỗ", "Thí nghiệm (có chèn parafin): Vỏ"],
        [
            ["Dưới đoạn tách vỏ", x_below, p_below, x_below + 2, p_below - 4],
            ["Tại đoạn tách vỏ (giữa)", x_mid_ctrl, p_mid_ctrl, x_mid_par, p_mid_par],
            ["Trên đoạn tách vỏ", x_above_par - 5, p_mid_ctrl - 12, x_above_par, p_above_par],
        ],
    )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Khi chèn giấy tẩm parafin giữa vỏ và gỗ ở đoạn giữa thân, hàm lượng ion " + ce("K+") + " trong phần vỏ tại đoạn chèn thay đổi như thế nào so với đối chứng?",
        correct_option=f"Giảm mạnh từ ${p_mid_ctrl}$ xuống còn ${p_mid_par}$ đơn vị, trong khi phần gỗ vẫn giữ mức cao (${x_mid_par}$ đơn vị).",
        distractors=[
            f"Tăng vọt từ ${p_mid_ctrl}$ lên ${p_below}$ đơn vị ở phần vỏ.",
            "Cả phần gỗ và phần vỏ tại đoạn chèn đều giảm xuống 0 đơn vị.",
            "Ion K⁺ chỉ đi trong phần vỏ phía trên và không đi vào phần gỗ.",
        ],
        explanation_vi="Giấy parafin không thấm nước đã ngăn không cho ion K⁺ từ mạch gỗ khuếch tán ngang sang phần vỏ (mạch rây) tại vị trí tách.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Thí nghiệm kinh điển của Stout và Hoagland này chứng minh điều gì về con đường vận chuyển ion khoáng từ rễ lên thân?",
        correct_option="Ion khoáng từ rễ được vận chuyển chủ yếu đi lên theo dòng mạch gỗ, sau đó có thể vận chuyển ngang sang mạch rây ở phần vỏ.",
        distractors=[
            "Ion khoáng từ rễ chỉ đi lên theo mạch rây ở vỏ mà hoàn toàn không đi qua mạch gỗ.",
            "Giấy parafin có chức năng như bơm ion chủ động đẩy nước xuống rễ.",
            "Mạch gỗ nằm ở lớp vỏ ngoài cùng còn mạch rây nằm ở lõi gỗ trung tâm.",
        ],
        explanation_vi="Nếu khoáng đi lên hoàn toàn bằng mạch rây thì đoạn vỏ phía trên và tại chỗ chèn vẫn phải có hàm lượng cao (vì hai đầu vỏ vẫn nối liền); thực tế bị chặn chứng tỏ K⁺ đi theo mạch gỗ rồi mới sang vỏ.",
        q_type="inference",
    )

    pct_drop = round((p_mid_ctrl - p_mid_par) * 100.0 / p_mid_ctrl, 1)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question=f"Tại vị trí đoạn giữa, việc chèn giấy parafin làm hàm lượng {ce('K+')} trong phần vỏ giảm đi bao nhiêu phần trăm so với cây đối chứng? (Làm tròn đến một chữ số thập phân).",
        correct_option=f"${fmt_tex(pct_drop, 1)}\\%$.",
        distractors=make_numeric_distractors(
            pct_drop,
            [round(p_mid_par * 100.0 / p_mid_ctrl, 1), 50.0, 95.0, round(pct_drop - 14.5, 1)],
            lambda v: f"${fmt_tex(v, 1)}\\%$.",
            rng,
        ),
        explanation_vi=f"Mức giảm $= \\frac{{{p_mid_ctrl} - {p_mid_par}}}{{{p_mid_ctrl}}} \\times 100\\% \\approx {fmt_tex(pct_drop, 1)}\\%$.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Thí nghiệm giấy tẩm parafin xác định con đường vận chuyển ion khoáng",
        instruction="Đọc mô tả thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            f"Để xác định xem ion khoáng hấp thụ từ đất được vận chuyển lên ngọn theo mạch gỗ hay mạch rây, người ta tách một đoạn vỏ dài $22\\text{{ cm}}$ khỏi lõi gỗ ở giữa thân cây liễu (giữ nguyên sự liên tục của vỏ ở đầu trên và đầu dưới), chèn lá giấy tẩm parafin không thấm nước vào khe tách rồi nhúng rễ vào dung dịch chứa {ce('K+')} phóng xạ trong 5 giờ.",
        ],
        tables=[tbl],
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 10. Oral Glucose Tolerance Test (Healthy vs Diabetes Type 1 & 2) - SVG
# ---------------------------------------------------------------------------
def b2_g11_10_diabetes_glucose_insulin(
    rng: random.Random,
    code: str,
    cluster_id: str,
    exam_id: str,
    start_q_num: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
    variant: int = 1,
) -> Dict[str, Any]:
    hours = (0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0)
    if variant == 1:
        g_vals = (7.2, 10.6, 13.0, 13.8, 13.2, 12.4, 11.4, 10.2)
        i_vals = (26.0, 64.0, 92.0, 108.0, 98.0, 84.0, 72.0, 56.0)
        g_peak = 13.8
        i_peak = 108.0
        g_fast = 7.2
    else:
        g_vals = (7.6, 11.2, 13.6, 14.4, 13.8, 12.9, 11.8, 10.8)
        i_vals = (28.0, 70.0, 98.0, 114.0, 104.0, 88.0, 76.0, 60.0)
        g_peak = 14.4
        i_peak = 114.0
        g_fast = 7.6

    fname = f"blood-glucose-insulin-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_blood_glucose_insulin(
            title="Nghiệm pháp dung nạp glucose ở một bệnh nhân rối loạn chuyển hóa",
            hours=hours,
            glucose_mmol=g_vals,
            insulin_uU=i_vals,
            g_max=16.0,
            i_max=120.0,
            out_path=asset_dir / fname,
        )

    q1 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num}",
        number=start_q_num,
        question="Dựa vào đồ thị nghiệm pháp dung nạp glucose, giá trị cực đại của glucose máu và nồng độ insulin huyết tương của bệnh nhân lần lượt là:",
        correct_option=f"Glucose máu đạt ${fmt_tex(g_peak, 1)}\\text{{ mmol/L}}$ và insulin đạt ${int(i_peak)}\\text{{ }}\\mu\\text{{U/mL}}$ tại thời điểm $1{{,}}5$ giờ.",
        distractors=[
            f"Glucose máu đạt $5{{,}}0\\text{{ mmol/L}}$ và insulin đạt $10\\text{{ }}\\mu\\text{{U/mL}}$ tại thời điểm $4$ giờ.",
            f"Glucose máu đạt ${fmt_tex(g_fast, 1)}\\text{{ mmol/L}}$ và insulin đạt $4\\text{{ }}\\mu\\text{{U/mL}}$ suốt 4 giờ.",
            f"Glucose máu hạ xuống $3{{,}}0\\text{{ mmol/L}}$ ngay sau khi uống dung dịch glucose.",
        ],
        explanation_vi=f"Đỉnh cả hai đường cong đều rơi vào thời điểm 1,5 giờ: glucose đạt {fmt_vn(g_peak, 1)} mmol/L và insulin vọt lên {int(i_peak)} µU/mL.",
        q_type="detail",
    )

    q2 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 1}",
        number=start_q_num + 1,
        question="Dữ liệu trên chứng tỏ bệnh nhân này nhiều khả năng mắc chứng bệnh nào và theo cơ chế nào?",
        correct_option="Đái tháo đường type 2 do tế bào đích (gan, cơ, mỡ) bị kháng insulin mặc dù tế bào β tuyến tụy vẫn tiết lượng lớn insulin.",
        distractors=[
            "Đái tháo đường type 1 do tuyến tụy hoàn toàn mất tế bào β không tiết được phân tử insulin nào.",
            "Hạ đường huyết cấp tính do tế bào α tuyến tụy tiết thừa glucagon.",
            "Suy tuyến giáp bẩm sinh làm ngưng trệ hoàn toàn hấp thụ glucose ở ruột non.",
        ],
        explanation_vi="Insulin huyết tương tăng rất cao (> 100 µU/mL) nhưng glucose máu vẫn duy trì > 10 mmol/L suốt 4 giờ là dấu hiệu điển hình của kháng insulin (type 2).",
        q_type="inference",
    )

    pct_above = round((g_peak - g_fast) * 100.0 / g_fast, 1)
    q3 = build_part2_mcq(
        rng,
        mcq_id=f"{exam_id}-p2-q{start_q_num + 2}",
        number=start_q_num + 2,
        question=f"So với nồng độ lúc đói ($0$ giờ, ${fmt_tex(g_fast, 1)}\\text{{ mmol/L}}$), nồng độ glucose máu ở đỉnh $1{{,}}5$ giờ đã tăng thêm bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        correct_option=f"${fmt_tex(pct_above, 1)}\\%$.",
        distractors=make_numeric_distractors(
            pct_above,
            [round((g_peak - 5.0) * 100.0 / 5.0, 1), round(g_fast * 10, 1), 45.0, 115.0],
            lambda v: f"${fmt_tex(v, 1)}\\%$.",
            rng,
        ),
        explanation_vi=f"Mức tăng $= \\frac{{{fmt_tex(g_peak, 1)} - {fmt_tex(g_fast, 1)}}}{{{fmt_tex(g_fast, 1)}}} \\times 100\\% \\approx {fmt_tex(pct_above, 1)}\\%$.",
        q_type="application",
    )

    return build_part2_cluster(
        code=code,
        cluster_id=cluster_id,
        exam_id=exam_id,
        title="Nghiệm pháp dung nạp glucose và cơ chế bệnh đái tháo đường",
        instruction="Quan sát đồ thị và đọc thông tin lâm sàng dưới đây để trả lời các câu hỏi.",
        paragraphs=[
            "Ở người khỏe mạnh, sau khi uống $75\\text{ g}$ glucose, đường huyết lúc đói (khoảng $4{,}8\\text{ mmol/L}$) tăng lên đỉnh $8{,}0 - 8{,}5\\text{ mmol/L}$ rồi nhanh chóng trở về ngưỡng bình thường trong vòng $2 - 3$ giờ nhờ đáp ứng tiết insulin khoảng $60 - 70\\text{ }\\mu\\text{U/mL}$.",
            "Đồ thị dưới đây ghi lại diễn biến đường huyết và insulin huyết tương của một bệnh nhân đến khám nội tiết.",
        ],
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Đồ thị nồng độ glucose máu và insulin trong nghiệm pháp dung nạp glucose.",
        mcq=[q1, q2, q3],
    )


# ---------------------------------------------------------------------------
# 11 - 25: Additional 15 Grade 11 Experimental Clusters
# ---------------------------------------------------------------------------
def b2_g11_11_stomata_aquatic_terrestrial(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    up_a, lo_a = (30, 270) if variant == 1 else (40, 320)
    up_b, lo_b = (380, 0) if variant == 1 else (420, 0)
    tbl = make_table(
        "Mật độ khí khổng (chiếc/mm²) và tốc độ thoát hơi nước của 3 nhóm thực vật",
        ["Loài thực vật", "Mặt trên lá", "Mặt dưới lá", "Thoát hơi nước (mg/dm²·h)"],
        [
            ["Cây đậu (trên cạn)", up_a, lo_a, 195 + (variant - 1) * 15],
            ["Cây súng (lá nổi trên mặt nước)", up_b, lo_b, 260 + (variant - 1) * 20],
            ["Cây rong đuôi chó (chìm hoàn toàn)", 0, 0, 0],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Đặc điểm phân bố khí khổng của cây súng (lá nổi) và cây rong đuôi chó (chìm hoàn toàn) lần lượt là:",
        f"Cây súng chỉ có khí khổng ở mặt trên (${up_b}$ chiếc/mm²); cây rong đuôi chó không có khí khổng ở cả hai mặt.",
        [
            f"Cây súng chỉ có khí khổng ở mặt dưới (${lo_a}$ chiếc/mm²); cây rong có ${up_b}$ chiếc/mm² ở mặt trên.",
            "Cả hai loài đều có mật độ khí khổng mặt dưới cao hơn mặt trên gấp 9 lần.",
            "Cây rong đuôi chó thoát hơi nước $260\\text{ mg/dm}^2\\cdot\\text{h}$ qua khí khổng mặt trên.",
        ],
        "Lá súng nổi tiếp xúc không khí ở mặt trên; cây rong chìm hoàn toàn trao đổi khí trực tiếp qua lớp biểu bì mỏng nên không có khí khổng.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao vào những ngày nắng gắt và khô hạn, cây đậu trên cạn có xu hướng đóng bớt khí khổng ở cả hai mặt lá?",
        "Tế bào rễ tiết abscisic acid (ABA) kích thích thoát ion K⁺ và nước ra khỏi tế bào khí khổng làm giảm sức trương, đóng khe khí khổng để chống mất nước.",
        [
            "ABA kích thích bơm thêm K⁺ vào tế bào bảo vệ làm khí khổng mở rộng cực đại.",
            "Mặt trên lá bị ngập nước nên khí khổng tự động biến mất hoàn toàn trong 1 giờ.",
            "Cây đậu chuyển sang hấp thụ O₂ qua mạch rây để thay thế hoàn toàn khí CO₂.",
        ],
        "Đóng khí khổng qua trung gian ABA giúp cây tránh héo rũ khi tốc độ mất nước vượt quá khả năng hút nước của rễ.",
        q_type="inference",
    )
    total_stomata_1cm2 = (up_a + lo_a) * 100
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Trên $1\\text{{ cm}}^2$ ($= 100\\text{{ mm}}^2$) phiến lá cây đậu, tổng số khí khổng tính cả hai mặt lá là bao nhiêu chiếc?",
        f"${total_stomata_1cm2}$ chiếc.",
        make_numeric_distractors(total_stomata_1cm2, [up_a + lo_a, lo_a * 100, up_b * 100, total_stomata_1cm2 + 5000], lambda v: f"${int(round(v))}$ chiếc.", rng),
        f"Tổng mật độ 2 mặt $= {up_a} + {lo_a} = {up_a + lo_a}$ chiếc/mm² $\\Rightarrow 100 \\times {up_a + lo_a} = {total_stomata_1cm2}$ chiếc/cm².",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thích nghi phân bố khí khổng và thoát hơi nước ở thực vật trên cạn và thủy sinh",
        "Đọc bảng số liệu giải phẫu lá và sinh lí thoát hơi nước dưới đây để trả lời các câu hỏi.",
        ["Cấu trúc biểu bì lá và phân bố khí khổng của thực vật thích nghi chặt chẽ với môi trường sống (trên cạn, nổi trên mặt nước hay chìm dưới nước)."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_12_nitrogen_fertilizer_soil(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    no3_aer = 82 + (variant - 1) * 8
    no3_wat = 18 + (variant - 1) * 4
    n2_loss_wat = 64 + (variant - 1) * 6
    tbl = make_table(
        "Hàm lượng đạm nitrate và lượng khí N₂ thất thoát sau 14 ngày bón phân urê ở 2 chế độ đất",
        ["Chế độ đất trồng", "Hàm lượng O₂ đất (%)", "NO₃⁻ tích lũy (mg/kg đất)", "Lượng đạm thất thoát dạng N₂ (mg/kg đất)"],
        [
            ["Lô 1: Đất tơi xốp, thoát nước tốt", 18, no3_aer, 4],
            ["Lô 2: Đất nén chặt, ngập úng kéo dài", 2, no3_wat, n2_loss_wat],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Sự khác biệt chính về chuyển hóa nitrogen giữa đất tơi xốp (Lô 1) và đất ngập úng (Lô 2) là:",
        f"Lô 1 tích lũy nhiều {ce('NO3-')} (${no3_aer}\\text{{ mg/kg}}$) và rất ít thất thoát; Lô 2 thất thoát lớn dạng khí {ce('N2')} (${n2_loss_wat}\\text{{ mg/kg}}$).",
        [
            "Lô 2 tích lũy nhiều NO₃⁻ hơn Lô 1 gấp 4 lần do giàu O₂.",
            "Lô 1 làm thất thoát tới 64 mg N₂/kg đất do thiếu vi khuẩn cố định đạm.",
            "Cả hai lô đều chuyển hóa 100% phân urê thành amino acid trong đất.",
        ],
        "Đất thoáng khí thúc đẩy nitrate hóa tạo NO₃⁻; đất bí khí ngập úng thúc đẩy phản nitrate hóa gây mất đạm dưới dạng khí N₂.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Nhóm vi sinh vật nào hoạt động mạnh ở Lô 2 gây thất thoát lượng lớn khí " + ce("N2") + " bay vào khí quyển?",
        "Vi khuẩn phản nitrate hóa hoạt động trong điều kiện kị khí sử dụng " + ce("NO3-") + " thay cho " + ce("O2") + " làm chất nhận electron, khử thành " + ce("N2") + ".",
        [
            "Vi khuẩn cộng sinh *Rhizobium* chuyên cố định N₂ thành NH₃ trong nốt sần đậu.",
            "Vi khuẩn *Nitrosomonas* oxi hóa NH₄⁺ thành NO₂⁻ trong môi trường giàu O₂.",
            "Nấm rễ cộng sinh hấp thụ trực tiếp khí N₂ từ không khí bơm xuống đất ngập nước.",
        ],
        "Trong điều kiện thiếu O₂, vi khuẩn phản nitrate hóa khử nitrate thành khí N₂O và N₂ thoát ra khỏi đất.",
        q_type="inference",
    )
    ratio = round(no3_aer / no3_wat, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Hàm lượng {ce('NO3-')} tích lũy ở Lô 1 cao gấp bao nhiêu lần so với Lô 2? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(ratio, 1)}$ lần.",
        make_numeric_distractors(ratio, [round(n2_loss_wat / 4.0, 1), 1.5, 2.2, 8.5], lambda v: f"${fmt_tex(v, 1)}$ lần.", rng),
        f"Tỉ số $= \\frac{{{no3_aer}}}{{{no3_wat}}} \\approx {fmt_tex(ratio, 1)}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Chuyển hóa nitrogen đất dưới ảnh hưởng của độ thoáng khí và ngập úng",
        "Đọc thông tin thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Hiệu quả sử dụng phân đạm phụ thuộc mạnh vào trạng thái thoáng khí của đất do các nhóm vi khuẩn đất (ammoni hóa, nitrate hóa, phản nitrate hóa) có nhu cầu O₂ khác nhau."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_13_phototropism_box_holes(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    angle_top = 42 if variant == 1 else 48
    tbl = make_table(
        "Góc uốn cong về phía nguồn sáng của bao lá mầm yến mạch trong các hộp tối đục lỗ",
        ["Công thức thí nghiệm", "Vị trí chiếu sáng / xử lí đỉnh", "Góc uốn cong sau 8 giờ (°)"],
        [
            ["Lô 1: Hộp đục lỗ ngang đỉnh bao lá mầm", "Đỉnh bao lá mầm nhận sáng 1 phía", angle_top],
            ["Lô 2: Hộp đục lỗ ngang phần gốc, đỉnh che tối", "Chỉ phần gốc nhận sáng 1 phía", 0],
            ["Lô 3: Chụp mũ giấy bạc kín đỉnh, chiếu sáng bên hông", "Đỉnh bị che tối hoàn toàn", 0],
            ["Lô 4: Chụp vòng giấy bạc trong suốt ở đỉnh, chiếu sáng bên", "Ánh sáng xuyên qua đỉnh bình thường", angle_top - 2],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Từ kết quả 4 lô thí nghiệm, bộ phận nào của cây non là nơi tiếp nhận kích thích ánh sáng cho phản ứng hướng sáng?",
        "Đỉnh bao lá mầm (chỉ Lô 1 và Lô 4 có ánh sáng chạm tới đỉnh mới uốn cong).",
        [
            "Phần gốc thân tiếp giáp mặt đất (Lô 2).",
            "Chỉ lớp biểu bì rễ nằm dưới mặt đất.",
            "Bao lá mầm không có khả năng uốn cong dù chiếu sáng từ bất kì vị trí nào.",
        ],
        "Khi che kín đỉnh (Lô 3) hoặc chỉ chiếu sáng vùng gốc (Lô 2), cây không uốn cong (0°); khi ánh sáng chiếu vào đỉnh (Lô 1, 4), cây cong 40–48°.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao khi đặt miếng thạch (agar) thấm auxin vào một bên của đỉnh bao lá mầm đã cắt đỉnh trong bóng tối, bao lá mầm vẫn uốn cong về phía đối diện miếng thạch?",
        "Auxin khuếch tán xuống phía dưới làm các tế bào ở phía đặt thạch dãn dài nhanh hơn phía không có thạch, đẩy ngọn uốn sang phía đối diện.",
        [
            "Miếng thạch hút hết nước làm tế bào phía đặt thạch co rút ngắn lại.",
            "Auxin ức chế hoàn toàn sự phân chia nguyên phân ở toàn bộ cây non.",
            "Auxin tiêu diệt lục lạp phía bên kia thân khiến thân gãy gập về phía thạch.",
        ],
        "Auxin kích thích dãn dài tế bào ở thân; sự chênh lệch nồng độ auxin giữa hai phía gây sinh trưởng không đều làm thân uốn cong.",
        q_type="inference",
    )
    rate_deg = round(angle_top / 8.0, 2)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Tốc độ uốn cong trung bình của bao lá mầm ở Lô 1 trong 8 giờ đầu là bao nhiêu độ/giờ?",
        f"${fmt_tex(rate_deg, 2)}^\\circ/\\text{{giờ}}$.",
        make_numeric_distractors(rate_deg, [float(angle_top), round((angle_top - 2) / 10.0, 2), rate_deg + 2.5], lambda v: f"${fmt_tex(v, 2)}^\\circ/\\text{{giờ}}$.", rng),
        f"Tốc độ trung bình $= \\frac{{{angle_top}^\\circ}}{{8\\text{{ giờ}}}} = {fmt_tex(rate_deg, 2)}^\\circ/\\text{{giờ}}$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thí nghiệm hướng sáng với hộp đục lỗ và vai trò của đỉnh bao lá mầm",
        "Đọc mô tả và bảng kết quả thí nghiệm dưới đây để trả lời các câu hỏi.",
        ["Darwin và Boysen-Jensen đã thực hiện các thí nghiệm kinh điển trên bao lá mầm cây họ Lúa để khám phá vị trí tiếp nhận ánh sáng và bản chất hóa học của tín hiệu truyền xuống vùng dãn dài."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_14_clinostat_gravitropism(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    len_ctrl = 24 if variant == 1 else 28
    len_clino = 23 if variant == 1 else 27
    tbl = make_table(
        "Phản ứng hướng trọng lực của rễ đậu non sau 24 giờ đặt nằm ngang",
        ["Công thức thí nghiệm", "Chiều dài rễ tăng thêm (mm)", "Hướng mọc của đầu rễ"],
        [
            ["Lô 1: Đặt nằm ngang cố định (không quay)", len_ctrl, "Uốn cong xuống dưới theo chiều trọng lực (+78°)"],
            ["Lô 2: Đặt nằm ngang trên máy clinostat quay chậm 1 vòng/phút", len_clino, "Mọc thẳng theo phương nằm ngang (0°)"],
            ["Lô 3: Cắt bỏ 1 mm chóp rễ rồi đặt nằm ngang cố định", len_ctrl - 4, "Mọc thẳng theo phương nằm ngang (0°)"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Ở hai lô thí nghiệm nào đầu rễ vẫn tiếp tục mọc dài nhưng không uốn cong xuống dưới theo phương trọng lực?",
        "Lô 2 (quay trên máy hồi chuyển clinostat) và Lô 3 (cắt bỏ chóp rễ).",
        [
            "Lô 1 (đặt cố định) và Lô 2 (quay trên clinostat).",
            "Chỉ có Lô 1 do rễ bị mất khả năng hút nước.",
            "Cả 3 lô đều uốn cong +78° xuống dưới sau 24 giờ.",
        ],
        "Cả Lô 2 (triệt tiêu hướng trọng lực cố định) và Lô 3 (mất cơ quan cảm nhận là chóp rễ) đều có góc uốn 0°.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Tại sao trên Lô 1 (rễ nằm ngang cố định), rễ lại uốn cong xuống phía dưới trong khi thân non đặt nằm ngang lại uốn cong lên phía trên?",
        "Auxin tích tụ ở mặt dưới của cả thân và rễ; tế bào rễ nhạy cảm cao nên nồng độ auxin cao ức chế dãn dài mặt dưới (làm rễ cong xuống), còn tế bào thân cần nồng độ cao để kích thích dãn dài mặt dưới (làm thân cong lên).",
        [
            "Trọng lực đẩy toàn bộ nước trong rễ bay lên mặt trên làm mặt trên sưng phồng.",
            "Rễ không có hormone auxin mà chỉ sử dụng hormone ethylene ở mặt trên.",
            "Thân có tính hướng trọng lực dương giống rễ nên cả hai đều đâm thẳng xuống đất.",
        ],
        "Cùng một chiều tích tụ auxin về mặt dưới nhưng ngưỡng đáp ứng của rễ và thân ngược nhau: rễ bị ức chế ở nồng độ auxin vốn kích thích thân.",
        q_type="inference",
    )
    speed = round(len_ctrl / 24.0, 2)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Tốc độ kéo dài trung bình của rễ đậu ở Lô 1 trong 24 giờ thí nghiệm là bao nhiêu mm/giờ? (Làm tròn đến hai chữ số thập phân).",
        f"${fmt_tex(speed, 2)}\\text{{ mm/giờ}}$.",
        make_numeric_distractors(speed, [round((len_ctrl - 4) / 24.0, 2), float(len_ctrl), speed + 0.5], lambda v: f"${fmt_tex(v, 2)}\\text{{ mm/giờ}}$.", rng),
        f"Tốc độ mọc dài $= \\frac{{{len_ctrl}}}{{24}} = {fmt_tex(speed, 2)}\\text{{ mm/giờ}}$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thí nghiệm hướng trọng lực trên máy hồi chuyển clinostat và cắt chóp rễ",
        "Đọc mô tả thí nghiệm và bảng kết quả dưới đây để trả lời các câu hỏi.",
        ["Để khảo sát cơ chế cảm nhận trọng lực ở rễ cây đậu non, người ta sử dụng máy hồi chuyển clinostat (giúp triệt tiêu tác động kéo dài về một phía của trọng lực) và phương pháp vi phẫu cắt bỏ 1 mm chóp rễ."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_15_aerobic_vs_anaerobic_yeast(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    g_aer = 10 if variant == 1 else 12
    g_ana = 90 if variant == 1 else 108
    tbl = make_table(
        "Tiêu thụ glucose và sinh khối nấm men Saccharomyces cerevisiae trong 2 bình nuôi cấy",
        ["Thông số đo sau 24 giờ", "Bình 1: Sục khí O₂ liên tục (hiếu khí)", "Bình 2: Đậy kín kị khí (lên men)"],
        [
            ["Lượng glucose tiêu thụ (g)", g_aer, g_ana],
            ["Sinh khối nấm men tăng thêm (g)", "5,4", "2,7"],
            ["Lượng ethanol sinh ra (g)", "0,0", fmt_vn(g_ana * 0.45, 1)],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Nhận xét nào đúng khi so sánh lượng glucose tiêu thụ và sinh khối thu được giữa hai bình nuôi cấy?",
        f"Bình 2 (kị khí) tiêu thụ lượng glucose nhiều gấp {int(g_ana // g_aer)} lần Bình 1 nhưng tạo ra sinh khối nấm men chỉ bằng một nửa ($2{{,}}7\\text{{ g}}$ so với $5{{,}}4\\text{{ g}}$).",
        [
            "Bình 1 (hiếu khí) sinh ra rất nhiều ethanol và tiêu thụ 90–108 g glucose.",
            "Bình 2 tạo sinh khối gấp đôi Bình 1 nhờ lên men rượu giải phóng 38 ATP/glucose.",
            "Cả hai bình đều tiêu thụ cùng một lượng glucose và tạo ra sinh khối bằng nhau.",
        ],
        "Hiệu suất năng lượng của lên men thấp (~2 ATP/glucose) so với hô hấp hiếu khí (~32 ATP/glucose), nên tế bào phải tiêu thụ rất nhiều glucose để duy trì sự sống.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Hiện tượng tế bào nấm men giảm tốc độ tiêu thụ glucose khi được sục khí " + ce("O2") + " (hiệu ứng Pasteur) xảy ra vì lí do nào?",
        "Khi có " + ce("O2") + ", chu trình Krebs và chuỗi truyền electron tạo nhiều ATP (ức chế ngược enzyme đường phân PFK) nên tế bào cần ít glucose hơn nhiều để đạt đủ ATP.",
        [
            "Khí O₂ tiêu diệt toàn bộ nấm men khiến nấm men không tiêu thụ được đường nữa.",
            "Ethanol kích thích nấm men quang hợp tạo lại glucose bù vào bình nuôi.",
            "Thiếu O₂ làm tế bào tổng hợp nhiều ty thể hơn nên cần ít glucose.",
        ],
        "ATP dồi dào từ chuỗi truyền electron hiếu khí ức chế dị lập thể enzyme phosphofructokinase (PFK), làm chậm tốc độ đường phân tiết kiệm glucose.",
        q_type="inference",
    )
    eff_ratio = round((5.4 / g_aer) / (2.7 / g_ana), 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Hiệu suất chuyển hóa glucose thành sinh khối (gam sinh khối / gam glucose tiêu thụ) ở Bình 1 cao gấp bao nhiêu lần so với Bình 2?",
        f"${fmt_tex(eff_ratio, 1)}$ lần.",
        make_numeric_distractors(eff_ratio, [2.0, 9.0, 12.0, eff_ratio + 4.0], lambda v: f"${fmt_tex(v, 1)}$ lần.", rng),
        f"Hiệu suất Bình 1 $= \\frac{{5{{,}}4}}{{{g_aer}}} = {fmt_tex(5.4 / g_aer, 2)}$; Bình 2 $= \\frac{{2{{,}}7}}{{{g_ana}}} = {fmt_tex(2.7 / g_ana, 2)}$; tỉ lệ $= {fmt_tex(eff_ratio, 1)}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Hô hấp hiếu khí, lên men rượu và hiệu ứng Pasteur ở nấm men",
        "Đọc thông tin thí nghiệm và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Nấm men *Saccharomyces cerevisiae* là sinh vật kị khí tùy nghi, có thể hô hấp hiếu khí khi có O₂ hoặc chuyển sang lên men ethanol khi thiếu O₂."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_16_heart_chambers_pressure(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    hr_norm, sv_norm = (75, 70) if variant == 1 else (72, 75)
    hr_ath, sv_ath = (50, 105) if variant == 1 else (48, 112)
    tbl = make_table(
        "Các thông số hoạt động tim lúc nghỉ ngơi ở người bình thường và vận động viên bền bỉ",
        ["Chỉ tiêu sinh lí lúc nghỉ", "Người bình thường", "Vận động viên chạy marathon"],
        [
            ["Nhịp tim lúc nghỉ (nhịp/phút)", hr_norm, hr_ath],
            ["Thể tích tâm thu (mL/nhịp)", sv_norm, sv_ath],
            ["Độ dày thành cơ tâm thất trái (mm)", 12, 15],
            ["Độ dày thành cơ tâm thất phải (mm)", 4, 5],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "So với người bình thường lúc nghỉ ngơi, vận động viên chạy marathon có đặc điểm tim mạch nào nổi bật?",
        f"Nhịp tim lúc nghỉ chậm hơn rõ rệt (${hr_ath}$ so với ${hr_norm}$ nhịp/phút), nhưng thể tích tâm thu và độ dày thành cơ tâm thất trái lớn hơn.",
        [
            "Nhịp tim nhanh hơn gấp đôi và thành cơ tâm thất trái mỏng đi còn 4 mm.",
            "Thể tích tâm thu giảm một nửa còn độ dày hai tâm thất bằng nhau.",
            "Thành cơ tâm nhĩ dày gấp 3 lần thành cơ tâm thất trái.",
        ],
        "Luyện tập thể thao bền bỉ làm phì đại sinh lí cơ tim, tăng thể tích buồng thất và lực tống máu mỗi nhịp nên tim đập chậm vẫn đảm bảo đủ máu.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao thành cơ tâm thất trái ở cả hai nhóm người đều dày gấp khoảng $3$ lần thành cơ tâm thất phải?",
        "Tâm thất trái phải tạo áp lực rất lớn đẩy máu qua động mạch chủ đi khắp toàn bộ cơ thể (vòng tuần hoàn lớn có sức cản cao), còn tâm thất phải chỉ đẩy máu qua vòng tuần hoàn phổi ngắn.",
        [
            "Tâm thất trái chứa nhiều hồng cầu hơn tâm thất phải gấp 3 lần.",
            "Tâm thất phải nhận máu trực tiếp từ tĩnh mạch phổi nên không cần co bóp.",
            "Tâm thất trái bơm máu ngược lên não chỉ qua van nhĩ–thất nên cần cơ dày.",
        ],
        "Kháng lực của vòng tuần hoàn hệ thống gấp nhiều lần vòng tuần hoàn phổi quyết định sự phát triển vượt trội của cơ tâm thất trái.",
        q_type="inference",
    )
    co_ath = round(hr_ath * sv_ath / 1000.0, 2)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Cung lượng tim lúc nghỉ ngơi của vận động viên marathon trong bảng đạt giá trị bao nhiêu lít/phút? (Làm tròn đến hai chữ số thập phân).",
        f"${fmt_tex(co_ath, 2)}\\text{{ lít/phút}}$.",
        make_numeric_distractors(co_ath, [round(hr_norm * sv_ath / 1000.0, 2), round(hr_ath * sv_norm / 1000.0, 2), co_ath + 1.8], lambda v: f"${fmt_tex(v, 2)}\\text{{ lít/phút}}$.", rng),
        f"Cung lượng tim $= {hr_ath} \\times {sv_ath} = {hr_ath * sv_ath}\\text{{ mL/phút}} = {fmt_tex(co_ath, 2)}\\text{{ lít/phút}}$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thích nghi cấu trúc buồng tim và cung lượng tim ở vận động viên",
        "Đọc thông tin và bảng số liệu tim mạch dưới đây để trả lời các câu hỏi.",
        ["Tập luyện thể dục thể thao thường xuyên làm thay đổi cấu trúc cơ tim và tối ưu hóa hiệu suất bơm máu của tim khi nghỉ ngơi cũng như khi gắng sức."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_17_fish_gill_countercurrent(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    w_in = 100
    w_out_cc = 15 if variant == 1 else 18
    b_out_cc = 85 if variant == 1 else 82
    tbl = make_table(
        "Độ bão hòa O₂ (%) dọc theo chiều dài phiến mang cá trong mô hình ngược chiều và cùng chiều",
        ["Vị trí trên phiến mang", "Ngược chiều: Nước (% O₂)", "Ngược chiều: Máu (% O₂)", "Cùng chiều (giả định): Nước", "Cùng chiều (giả định): Máu"],
        [
            ["Đầu vào dòng nước (0%)", w_in, b_out_cc, w_in, 5],
            ["Điểm giữa phiến mang (50%)", 58, 48, 55, 45],
            ["Đầu ra dòng nước (100%)", w_out_cc, 5, 50, 50],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Trong cơ chế trao đổi khí ngược chiều thực tế ở mang cá xương, độ bão hòa " + ce("O2") + " trong máu đi ra khỏi mao mạch mang đạt tối đa bao nhiêu phần trăm?",
        f"Đạt ${b_out_cc}\\%$, cao hơn hẳn mức giới hạn $50\\%$ của mô hình dòng chảy cùng chiều.",
        [
            "Chỉ đạt tối đa $15\\%$ do bị cân bằng sớm ở điểm giữa.",
            "Đạt $5\\%$ bằng với máu tĩnh mạch đi tới mang.",
            "Giảm từ $85\\%$ xuống còn $5\\%$ trước khi rời mang.",
        ],
        f"Theo bảng, máu rời mang ở đầu vào dòng nước đạt độ bão hòa {b_out_cc}% nhờ luôn tiếp xúc với nước có nồng độ O₂ cao hơn.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Ưu thế vật lí cốt lõi của cơ chế trao đổi khí ngược chiều ở mang cá xương là gì?",
        "Duy trì liên tục sự chênh lệch (gradient) phân áp " + ce("O2") + " từ nước sang máu dọc theo toàn bộ chiều dài phiến mang, không bị dừng ở trạng thái cân bằng $50\\%$.",
        [
            "Đẩy toàn bộ nước vào trực tiếp trong lòng tâm thất để hòa tan vào huyết tương.",
            "Sử dụng ATP để bơm chủ động phân tử O₂ ngược gradient nồng độ qua tế bào biểu bì mang.",
            "Giữ nước đứng yên hoàn toàn trong khoang mang để kéo dài thời gian khuếch tán.",
        ],
        "Ở mọi điểm dọc phiến mang, độ bão hòa O₂ trong nước luôn cao hơn máu (100>85, 58>48, 15>5), giúp khuếch tán thụ động xảy ra suốt toàn bộ bề mặt trao đổi khí.",
        q_type="inference",
    )
    diff_eff = b_out_cc - 50
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nếu máu đầu vào mang có độ bão hòa $5\\%$, lượng độ bão hòa " + ce("O2") + " mà máu thu nhận thêm được ở mô hình ngược chiều cao hơn mô hình cùng chiều bao nhiêu phần trăm (điểm phần trăm)?",
        f"${diff_eff}$ điểm phần trăm (tức ${b_out_cc}\\% - 50\\%$).",
        make_numeric_distractors(diff_eff, [b_out_cc - 5, 50 - 5, w_in - w_out_cc], lambda v: f"${int(round(v))}$ điểm phần trăm.", rng),
        f"Ngược chiều thu thêm {b_out_cc - 5}%; cùng chiều thu thêm 45% $\\Rightarrow$ chênh lệch $= {b_out_cc} - 50 = {diff_eff}$ điểm phần trăm.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Cơ chế trao đổi khí ngược chiều hiệu suất cao ở mang cá xương",
        "Đọc thông tin và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Nước chứa hàm lượng oxygen hòa tan thấp hơn rất nhiều so với không khí. Cá xương đã tiến hóa cấu trúc mang kết hợp cơ chế dòng máu chảy ngược chiều với dòng nước để trích xuất tối đa O₂ hòa tan."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_18_nephron_adh_osmoreg(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    u_norm, u_dehyd, u_water = (1500, 520, 2900) if variant == 1 else (1400, 480, 3100)
    tbl = make_table(
        "Thể tích nước tiểu và nồng độ hormone ADH ở 3 trạng thái cân bằng nước của cơ thể",
        ["Trạng thái cơ thể", "Áp suất thẩm thấu máu (mOsm/L)", "Nồng độ ADH huyết tương (pg/mL)", "Lưu lượng nước tiểu (mL/24 giờ)"],
        [
            ["Bình thường (uống đủ nước)", 290, "2,5", u_norm],
            ["Mất nước (nắng nóng, chưa uống bù)", 305, "9,8", u_dehyd],
            ["Uống nhanh 1,5 lít nước tinh khiết", 278, "0,6", u_water],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Khi cơ thể bị mất nước (áp suất thẩm thấu máu tăng lên $305\\text{ mOsm/L}$), nồng độ ADH và lượng nước tiểu thay đổi như thế nào?",
        f"Nồng độ ADH tăng mạnh lên $9{{,}}8\\text{{ pg/mL}}$ và lượng nước tiểu giảm mạnh xuống còn ${u_dehyd}\\text{{ mL/24 giờ}}$.",
        [
            f"Nồng độ ADH giảm xuống $0{{,}}6\\text{{ pg/mL}}$ và nước tiểu tăng lên ${u_water}\\text{{ mL/24 giờ}}$.",
            "Áp suất thẩm thấu máu giảm về 0 và thận ngừng lọc hoàn toàn.",
            "Cả ADH và lượng nước tiểu đều tăng lên gấp 3 lần cùng lúc.",
        ],
        "Mất nước làm tăng áp suất thẩm thấu máu, kích thích tăng tiết ADH để giữ nước tối đa và giảm thể tích nước tiểu.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ chế tác động của hormone chống bài niệu ADH (vasopressin) tại đơn vị thận (nephron) là gì?",
        "ADH gắn lên thụ thể ở tế bào ống lượn xa và ống góp, kích thích chèn thêm các kênh dẫn nước aquaporin lên màng tế bào để tăng tái hấp thu nước trở lại máu.",
        [
            "ADH trực tiếp phân giải urea thành nước ngọt ngay bên trong bàng quang.",
            "ADH làm vỡ các mao mạch cầu thận để không tạo dịch lọc đầu vào nữa.",
            "ADH ức chế hoàn toàn sự tái hấp thu glucose và amino acid ở ống lượn gần.",
        ],
        "ADH làm tăng tính thấm của thành ống lượn xa và ống góp đối với nước thông qua kênh aquaporin-2.",
        q_type="inference",
    )
    pct_save = round((u_norm - u_dehyd) * 100.0 / u_norm, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Khi chuyển từ trạng thái bình thường sang trạng thái mất nước, thận đã cắt giảm lượng nước tiểu bài xuất đi bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_save, 1)}\\%$.",
        make_numeric_distractors(pct_save, [round(u_dehyd * 100.0 / u_norm, 1), 25.0, 48.0, 88.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Tỉ lệ giảm $= \\frac{{{u_norm} - {u_dehyd}}}{{{u_norm}}} \\times 100\\% \\approx {fmt_tex(pct_save, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Điều hòa áp suất thẩm thấu máu qua hormone ADH và tái hấp thu ở nephron",
        "Đọc thông tin và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Thận duy trì hằng định áp suất thẩm thấu và thể tích dịch ngoại bào thông qua sự điều hòa ngược âm tính bởi hormone ADH do vùng dưới đồi tổng hợp và thùy sau tuyến yên giải phóng."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_19_liver_portal_blood_ethanol(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    gp_fed, gh_fed = (9.6, 5.4) if variant == 1 else (10.4, 5.5)
    gp_fast, gh_fast = (4.1, 4.9) if variant == 1 else (4.0, 5.0)
    tbl = make_table(
        "Nồng độ một số chất trong hai mạch máu đi vào và đi ra khỏi gan",
        ["Thời điểm đo", "Tĩnh mạch cửa gan: Glucose (mmol/L)", "Tĩnh mạch gan: Glucose (mmol/L)", "Tĩnh mạch cửa gan: Ethanol (mg/100 mL)", "Tĩnh mạch gan: Ethanol (mg/100 mL)"],
        [
            ["Sau bữa ăn giàu tinh bột + rượu 45 phút", fmt_vn(gp_fed, 1), fmt_vn(gh_fed, 1), 65, 22],
            ["Sau khi nhịn đói 12 giờ (không uống rượu)", fmt_vn(gp_fast, 1), fmt_vn(gh_fast, 1), 0, 0],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Sự thay đổi tương quan nồng độ glucose giữa tĩnh mạch cửa gan và tĩnh mạch gan sau bữa ăn so với lúc nhịn đói là gì?",
        "Sau bữa ăn, glucose ở tĩnh mạch cửa gan cao hơn tĩnh mạch gan; khi nhịn đói 12 giờ, glucose ở tĩnh mạch gan lại cao hơn tĩnh mạch cửa gan.",
        [
            "Ở cả hai thời điểm, tĩnh mạch cửa gan luôn có glucose cao gấp đôi tĩnh mạch gan.",
            "Sau bữa ăn, nồng độ ethanol ở tĩnh mạch gan cao gấp 3 lần tĩnh mạch cửa gan.",
            "Khi nhịn đói 12 giờ, gan hấp thụ toàn bộ glucose làm tĩnh mạch gan bằng 0 mmol/L.",
        ],
        "Sau ăn, gan thu nhận bớt glucose từ tĩnh mạch cửa gan để tổng hợp glycogen; lúc đói, gan phân giải glycogen phóng thích glucose vào tĩnh mạch gan.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao nồng độ ethanol giảm mạnh khi máu đi qua gan từ tĩnh mạch cửa gan ra tĩnh mạch gan?",
        "Tế bào gan chứa hệ enzyme alcohol dehydrogenase (ADH) và ALDH oxi hóa ethanol thành acetaldehyde rồi thành acetate ít độc trước khi đưa vào tuần hoàn chung.",
        [
            "Gan thải trực tiếp toàn bộ ethanol nguyên chất qua ống mật xuống ruột non.",
            "Ethanol kết hợp với glucose tạo thành glycogen dự trữ không thể hòa tan trong gan.",
            "Động mạch gan bơm oxy hóa lỏng ethanol thành kim loại nặng tích tụ ở mật.",
        ],
        "Gan là cơ quan chủ lực chuyển hóa và giải độc rượu bia (ethanol) nhờ hệ enzyme ADH/ALDH.",
        q_type="inference",
    )
    pct_clear = round((65 - 22) * 100.0 / 65, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Tại thời điểm 45 phút sau ăn uống, khi đi một lượt qua gan (từ tĩnh mạch cửa gan sang tĩnh mạch gan), nồng độ ethanol đã được gan chuyển hóa giảm đi bao nhiêu phần trăm?",
        f"${fmt_tex(pct_clear, 1)}\\%$.",
        make_numeric_distractors(pct_clear, [33.8, 43.0, 78.5, 22.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Tỉ lệ giảm qua một lượt gan $= \\frac{{65 - 22}}{{65}} \\times 100\\% \\approx {fmt_tex(pct_clear, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Vai trò đệm đường huyết và giải độc ethanol của hệ mạch máu gan",
        "Đọc thông tin và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Máu từ mao mạch ruột non mang chất dinh dưỡng và chất hấp thụ theo tĩnh mạch cửa gan đi vào xoang gan, trước khi theo tĩnh mạch gan đổ vào tĩnh mạch chủ dưới về tim."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_20_vaccine_primary_secondary(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    ab1, ab2 = (18, 270) if variant == 1 else (22, 330)
    tbl = make_table(
        "Đáp ứng kháng thể đặc hiệu sau tiêm mũi 1 (ngày 0) và mũi nhắc lại (ngày 28) của một loại vaccine",
        ["Thông số miễn dịch", "Mũi 1 (Đáp ứng nguyên phát)", "Mũi 2 (Đáp ứng thứ phát)"],
        [
            ["Thời gian tiềm tàng để phát hiện kháng thể (ngày)", 7, 2],
            ["Nồng độ kháng thể đỉnh trong huyết thanh (đơn vị/mL)", ab1, ab2],
            ["Loại kháng thể chiếm ưu thế", "IgM (giai đoạn đầu), sau đó IgG", "IgG có ái lực rất cao"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "So với mũi tiêm 1, đáp ứng miễn dịch sau mũi nhắc lại (mũi 2) có đặc điểm nào?",
        f"Thời gian khởi phát nhanh hơn ($2$ ngày so với $7$ ngày) và nồng độ kháng thể đỉnh cao gấp {int(ab2 // ab1)} lần.",
        [
            "Thời gian tiềm tàng kéo dài hơn (14 ngày) và không tạo ra kháng thể IgG.",
            "Nồng độ kháng thể đỉnh ở mũi 2 thấp hơn mũi 1 một nửa.",
            "Cơ thể mất hoàn toàn khả năng tạo kháng thể sau mũi 2.",
        ],
        "Đáp ứng thứ phát diễn ra nhanh, mạnh và bền vững hơn nhiều so với đáp ứng nguyên phát.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ sở tế bào học tạo nên sự vượt trội của đáp ứng miễn dịch thứ phát sau tiêm nhắc lại vaccine là gì?",
        "Các tế bào lympho B nhớ và T nhớ hình thành từ mũi tiêm thứ nhất được hoạt hóa tức thì, tăng sinh mạnh thành tương bào tiết lượng lớn kháng thể IgG.",
        [
            "Vaccine mũi 2 chứa sẵn hàng tỉ hồng cầu mang kháng thể từ người khác truyền vào.",
            "Các đại thực bào biến đổi trực tiếp thành tế bào biểu mô phổi chặn virus.",
            "Mũi 2 kích thích phản ứng sốc phản vệ phá hủy toàn bộ tế bào lympho T.",
        ],
        "Trí nhớ miễn dịch (tế bào B và T nhớ) là nền tảng hiệu quả của chương trình tiêm chủng mở rộng.",
        q_type="inference",
    )
    fold = int(ab2 // ab1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nồng độ kháng thể đỉnh sau mũi tiêm nhắc lại gấp bao nhiêu lần nồng độ đỉnh sau mũi tiêm thứ nhất?",
        f"${fold}$ lần.",
        make_numeric_distractors(fold, [3.5, 8, 25, fold + 5], lambda v: f"${int(round(v))}$ lần.", rng),
        f"Tỉ số $= \\frac{{{ab2}}}{{{ab1}}} = {fold}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Đáp ứng miễn dịch nguyên phát và thứ phát sau tiêm chủng vaccine",
        "Đọc thông tin và bảng số liệu miễn dịch dưới đây để trả lời các câu hỏi.",
        ["Tiêm vaccine là biện pháp tạo miễn dịch chủ động nhân tạo giúp cơ thể làm quen với kháng nguyên suy yếu hoặc bất hoạt trước khi gặp mầm bệnh thật."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_21_allergy_anaphylaxis_mast(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    hist_ctrl, hist_shock = (1.2, 48.0) if variant == 1 else (1.5, 60.0)
    bp_norm, bp_shock = (118, 64) if variant == 1 else (120, 60)
    tbl = make_table(
        "Nồng độ histamine huyết tương và huyết áp tâm thu ở 3 nhóm đối tượng khảo sát",
        ["Nhóm khảo sát", "Kháng thể IgE đặc hiệu (kU/L)", "Histamine huyết tương (ng/mL)", "Huyết áp tâm thu (mmHg)"],
        [
            ["Người bình thường (đối chứng)", "0,4", fmt_vn(hist_ctrl, 1), bp_norm],
            ["Dị ứng nhẹ (nổi mề đay khu trú)", "85", "8,4", bp_norm - 6],
            ["Sốc phản vệ cấp tính", "420", fmt_vn(hist_shock, 1), bp_shock],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Biểu hiện sinh lí đặc trưng nhất ở bệnh nhân sốc phản vệ cấp tính trong bảng số liệu là gì?",
        f"Nồng độ IgE ($420\\text{{ kU/L}}$) và histamine (${fmt_tex(hist_shock, 1)}\\text{{ ng/mL}}$) tăng vọt kèm tụt huyết áp tâm thu nghiêm trọng xuống còn ${bp_shock}\\text{{ mmHg}}$.",
        [
            "Huyết áp tăng vọt lên 220 mmHg và histamine giảm về 0 ng/mL.",
            "Kháng thể IgE giảm về 0,4 kU/L và tế bào dưỡng bào ngừng hoạt động.",
            "Cơ thể tăng cường tổng hợp insulin làm hạ đường huyết ngay lập tức.",
        ],
        "Sốc phản vệ đặc trưng bởi sự giải phóng ồ ạt histamine từ dưỡng bào gây dãn mạch toàn thân và tụt huyết áp nặng.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Tại sao tiêm bắp hormone adrenaline (epinephrine) là biện pháp cấp cứu hàng đầu trong xử trí sốc phản vệ?",
        "Adrenaline kích thích co mạch máu ngoại vi nâng huyết áp trở lại, làm dãn cơ trơn phế quản giúp thông đường thở và ức chế giải phóng thêm histamine.",
        [
            "Adrenaline phân hủy trực tiếp phân tử dị nguyên thành tinh bột trong dạ dày.",
            "Adrenaline kích thích dưỡng bào vỡ hàng loạt giải phóng thêm nhiều histamine.",
            "Adrenaline ức chế hoàn toàn tim ngừng đập để giảm tiêu thụ O₂.",
        ],
        "Adrenaline đối kháng trực tiếp các tác động nguy hiểm của histamine lên mạch máu (co mạch nâng áp) và đường thở (dãn phế quản).",
        q_type="inference",
    )
    fold_h = int(round(hist_shock / hist_ctrl))
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nồng độ histamine huyết tương ở bệnh nhân sốc phản vệ cao gấp bao nhiêu lần so với người bình thường?",
        f"${fold_h}$ lần.",
        make_numeric_distractors(fold_h, [7, 15, 65, fold_h + 12], lambda v: f"${int(round(v))}$ lần.", rng),
        f"Tỉ số $= \\frac{{{fmt_tex(hist_shock, 1)}}}{{{fmt_tex(hist_ctrl, 1)}}} = {fold_h}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Cơ chế dị ứng, sốc phản vệ qua kháng thể IgE và histamine",
        "Đọc thông tin lâm sàng và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Dị ứng và sốc phản vệ là những phản ứng quá mẫn của hệ miễn dịch đối với các dị nguyên (thức ăn, nọc ong, thuốc kháng sinh) thông qua cầu nối kháng thể IgE gắn trên bề mặt tế bào dưỡng bào (mast cell)."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_22_menstrual_cycle_hormones(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    lh_peak = 56 if variant == 1 else 64
    prog_luteal = 16.5 if variant == 1 else 18.0
    tbl = make_table(
        "Biến thiên nồng độ các hormone trong chu kì kinh nguyệt 28 ngày bình thường",
        ["Giai đoạn (Ngày)", "LH (mIU/mL)", "Estrogen (pg/mL)", "Progesterone (ng/mL)"],
        [
            ["Ngày 3 (Hành kinh / đầu nang trứng)", 5, 35, "0,4"],
            ["Ngày 13–14 (Đỉnh trước rụng trứng)", lh_peak, 290, "1,2"],
            ["Ngày 21 (Giữa pha thể vàng)", 6, 140, fmt_vn(prog_luteal, 1)],
            ["Ngày 28 (Cuối chu kì không thụ thai)", 4, 40, "0,8"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Hormone nào đạt nồng độ đỉnh đặc biệt cao ngay vào ngày 13–14 để kích hoạt quá trình rụng trứng?",
        f"Hormone LH (tăng vọt lên ${lh_peak}\\text{{ mIU/mL}}$) cùng với đỉnh estrogen ($290\\text{{ pg/mL}}$).",
        [
            f"Progesterone đạt đỉnh ${fmt_tex(prog_luteal, 1)}\\text{{ ng/mL}}$ vào ngày 13–14.",
            "LH giảm xuống mức thấp nhất 4 mIU/mL vào ngày 14.",
            "Cả bốn hormone đều bằng 0 vào ngày 21.",
        ],
        "Nồng độ estrogen cao cuối pha nang trứng gây liên hệ ngược dương tính làm tuyến yên tiết đỉnh LH kích thích vỡ nang trứng (rụng trứng).",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Cơ sở khoa học của viên thuốc tránh thai hằng ngày chứa estrogen và progesterone tổng hợp là gì?",
        "Duy trì nồng độ cao estrogen và progesterone gây liên hệ ngược âm tính ức chế vùng dưới đồi và tuyến yên tiết FSH, LH, ngăn nang trứng chín và rụng trứng.",
        [
            "Kích thích tuyến yên tăng tiết gấp 10 lần LH mỗi ngày để đẩy hết trứng ra ngoài.",
            "Làm thoái hóa hoàn toàn niêm mạc dạ dày để không hấp thụ dinh dưỡng nuôi phôi.",
            "Phá hủy trực tiếp toàn bộ hormone thyroxine và insulin trong máu.",
        ],
        "Feedback âm tính của progesterone và estrogen ngăn tạo đỉnh LH ở giữa chu kì, do đó không xảy ra rụng trứng.",
        q_type="inference",
    )
    fold_lh = round(lh_peak / 5.0, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Nồng độ hormone LH ở đỉnh ngày 13–14 tăng gấp bao nhiêu lần so với ngày thứ 3 của chu kì?",
        f"${fmt_tex(fold_lh, 1)}$ lần.",
        make_numeric_distractors(fold_lh, [8.3, 15.0, 4.0, fold_lh + 3.6], lambda v: f"${fmt_tex(v, 1)}$ lần.", rng),
        f"Tỉ số $= \\frac{{{lh_peak}}}{{5}} = {fmt_tex(fold_lh, 1)}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Điều hòa hormone sinh sản và cơ chế thể vàng trong chu kì kinh nguyệt",
        "Đọc thông tin và bảng số liệu nội tiết dưới đây để trả lời các câu hỏi.",
        ["Chu kì kinh nguyệt được điều phối nhịp nhàng bởi trục vùng dưới đồi – tuyến yên (FSH, LH) và buồng trứng – thể vàng (estrogen, progesterone)."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_23_thyroxine_gh_growth(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    bmr_norm = 1600 if variant == 1 else 1650
    bmr_hyper = 2480 if variant == 1 else 2550
    bmr_hypo = 1040 if variant == 1 else 1080
    tbl = make_table(
        "Chỉ số nội tiết tuyến yên – tuyến giáp và tốc độ chuyển hóa cơ bản (BMR) ở 3 bệnh nhân trưởng thành",
        ["Đối tượng", "TSH tuyến yên (mIU/L)", "Thyroxine tự do FT4 (pmol/L)", "Tốc độ chuyển hóa cơ bản BMR (kcal/ngày)"],
        [
            ["Người bình thường", "2,1", 16, bmr_norm],
            ["Bệnh nhân X (bướu cổ do thiếu iodine)", "18,4", 5, bmr_hypo],
            ["Bệnh nhân Y (cường giáp tự miễn Graves)", "0,05", 48, bmr_hyper],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Đặc điểm nội tiết của bệnh nhân Y (cường giáp) trong bảng số liệu là gì?",
        f"Nồng độ thyroxine (FT4) tăng rất cao ($48\\text{{ pmol/L}}$), BMR đạt ${bmr_hyper}\\text{{ kcal/ngày}}$, còn TSH tuyến yên bị ức chế xuống rất thấp ($0{{,}}05\\text{{ mIU/L}}$).",
        [
            "Cả TSH và FT4 đều tăng cao gấp 10 lần bình thường.",
            "FT4 giảm mạnh xuống 5 pmol/L và BMR giảm xuống 1040 kcal/ngày.",
            "TSH tăng lên 18,4 mIU/L do thiếu iodine trong khẩu phần ăn.",
        ],
        "Ở cường giáp Graves, kháng thể tự miễn kích thích tuyến giáp sản xuất quá mức FT4; FT4 cao gây ức chế ngược âm tính mạnh khiến TSH tuyến yên giảm sâu.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Vì sao bệnh nhân X thiếu iodine (FT4 thấp) lại bị phì đại tuyến giáp (bướu cổ) và giảm tốc độ chuyển hóa cơ bản?",
        "Thiếu iodine làm giảm tổng hợp FT4 nên mất ức chế ngược lên tuyến yên, khiến tuyến yên tăng tiết TSH ($18{,}4\\text{ mIU/L}$) kích thích tế bào tuyến giáp tăng sinh phì đại.",
        [
            "Iodine dư thừa làm tế bào tuyến giáp nổ tung và giảm TSH về 0,05.",
            "TSH trực tiếp phân giải hormone tăng trưởng GH thành mô mỡ ở vùng cổ.",
            "FT4 thấp kích thích tăng tiết insulin làm tuyến tụy di chuyển lên vùng cổ.",
        ],
        "TSH tăng cao kéo dài kích thích tuyến giáp phì đại nhằm cố gắng bắt giữ iodine tạo hormone, dù vẫn thiếu nguyên liệu iodine.",
        q_type="inference",
    )
    pct_diff = round((bmr_hyper - bmr_norm) * 100.0 / bmr_norm, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Tốc độ chuyển hóa cơ bản (BMR) của bệnh nhân Y cao hơn người bình thường bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_diff, 1)}\\%$.",
        make_numeric_distractors(pct_diff, [round((bmr_norm - bmr_hypo) * 100.0 / bmr_norm, 1), 35.0, 82.0], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Mức tăng $= \\frac{{{bmr_hyper} - {bmr_norm}}}{{{bmr_norm}}} \\times 100\\% \\approx {fmt_tex(pct_diff, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Rối loạn điều hòa trục tuyến yên – tuyến giáp (TSH, Thyroxine) và chuyển hóa cơ bản",
        "Đọc thông tin lâm sàng và bảng số liệu dưới đây để trả lời các câu hỏi.",
        ["Hormone thyroxine (chứa iodine) của tuyến giáp điều hòa tốc độ chuyển hóa cơ bản và sinh nhiệt của tế bào, đồng thời chịu sự kiểm soát ngược âm tính với hormone TSH từ thùy trước tuyến yên."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_24_animal_learning_imprinting(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    w_skinner = 32 if variant == 1 else 28
    tbl = make_table(
        "Kết quả thí nghiệm về các hình thức học tập ở động vật",
        ["Thí nghiệm", "Mô tả quy trình", "Kết quả quan sát"],
        [
            ["TN 1 (Ngỗng xám mới nở)", "Cho ngỗng con nở trong lồng ấp tiếp xúc nhà khoa học ở giờ thứ 12", "100% ngỗng con bám theo nhà khoa học suốt thời gian nuôi"],
            ["TN 2 (Ngỗng xám nở 7 ngày)", "Cho tiếp xúc vật chuyển động lạ sau ngày thứ 7", "0% ngỗng con đi theo vật lạ"],
            ["TN 3 (Chuột trong hộp Skinner)", "Chuột nhấn cần gạt ngẫu nhiên được thưởng viên thức ăn", f"Sau 5 ngày, chuột nhấn cần gạt {w_skinner} lần/giờ khi đói"],
            ["TN 4 (Chuột bị tiếng ồn nhẹ)", "Phát tiếng gõ nhẹ mỗi 10 phút không kèm nguy hiểm", "Sau 2 ngày, chuột hoàn toàn không giật mình khi nghe gõ"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Sự khác biệt giữa TN 1 (100% bám theo) và TN 2 (0% bám theo) chứng minh đặc điểm gì của hình thức học tập in vết?",
        "In vết chỉ có thể xảy ra trong một giai đoạn nhạy cảm rất ngắn ngay sau khi sinh; qua giai đoạn đó, động vật không còn hình thành in vết nữa.",
        [
            "Ngỗng con từ ngày thứ 7 bị mù hoàn toàn nên không nhìn thấy vật chuyển động.",
            "In vết là tập tính bẩm sinh di truyền qua gene không cần tiếp xúc môi trường.",
            "Ngỗng con phải được thưởng thức ăn 32 lần/giờ mới biết đi theo mẹ.",
        ],
        "Giai đoạn nhạy cảm (critical period) ở ngỗng xám chỉ kéo dài vài chục giờ đầu sau nở.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Thí nghiệm 3 (chuột nhấn cần gạt) và Thí nghiệm 4 (chuột không còn giật mình với tiếng gõ vô hại) lần lượt minh họa cho hai hình thức học tập nào?",
        "TN 3 là điều kiện hóa hành động (thử và sai gắn phần thưởng); TN 4 là quen nhờn.",
        [
            "TN 3 là quen nhờn; TN 4 là học nhận biết không gian.",
            "TN 3 là in vết; TN 4 là điều kiện hóa đáp ứng kiểu Pavlov.",
            "Cả TN 3 và TN 4 đều là phản xạ không điều kiện bẩm sinh.",
        ],
        "Điều kiện hóa hành động củng cố hành vi tự phát nhờ phần thưởng/hình phạt; quen nhờn giúp bỏ qua kích thích lặp lại vô hại.",
        q_type="inference",
    )
    press_6h = w_skinner * 6
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        f"Ở TN 3 sau 5 ngày huấn luyện, nếu duy trì tần suất nhấn cần gạt ổn định trong $6$ giờ tìm ăn, chuột nhấn cần gạt tổng cộng bao nhiêu lần?",
        f"${press_6h}$ lần.",
        make_numeric_distractors(press_6h, [w_skinner * 5, w_skinner * 8, press_6h - 32, press_6h + 40], lambda v: f"${int(round(v))}$ lần.", rng),
        f"Tổng số lần $= {w_skinner} \\times 6 = {press_6h}$ lần.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Thực nghiệm các hình thức học tập ở động vật (In vết, Quen nhờn, Điều kiện hóa)",
        "Đọc thông tin và bảng thí nghiệm dưới đây để trả lời các câu hỏi.",
        ["Học tập giúp động vật điều chỉnh hành vi linh hoạt theo kinh nghiệm cá thể để tăng cơ hội sống sót và sinh sản."],
        [q1, q2, q3], tables=[tbl],
    )


def b2_g11_25_cam_pineapple_malate(
    rng: random.Random, code: str, cluster_id: str, exam_id: str, start_q_num: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/sinh-hoc/assets", variant: int = 1,
) -> Dict[str, Any]:
    mal_night = 145 if variant == 1 else 165
    mal_day = 25 if variant == 1 else 30
    tbl = make_table(
        "Biến thiên độ mở khí khổng và hàm lượng malic acid trong dịch tế bào lá cây dứa (CAM) theo chu kì ngày đêm",
        ["Thời điểm trong ngày", "Độ mở khí khổng (%)", "Hàm lượng malic acid (mmol/kg lá tươi)", "Cường độ tổng hợp tinh bột"],
        [
            ["02:00 (Ban đêm)", 88, mal_night, "Rất thấp (0)"],
            ["06:00 (Bình minh)", 15, mal_night + 10, "Bắt đầu tăng"],
            ["14:00 (Ban ngày nắng gắt)", 2, mal_day, "Rất cao"],
            ["19:00 (Chạng vạng)", 65, mal_day + 20, "Giảm mạnh"],
        ],
    )
    q1 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num}", start_q_num,
        "Diễn biến độ mở khí khổng và hàm lượng malic acid ở lá cây dứa diễn ra theo quy luật nào?",
        "Khí khổng mở rộng vào ban đêm làm tích lũy cao malic acid đến rạng sáng, sau đó đóng kín vào ban ngày khi malic acid giảm xuống và tinh bột tổng hợp mạnh.",
        [
            "Khí khổng mở cực đại lúc 14:00 trưa nắng để thu CO₂ tạo malic acid.",
            "Malic acid đạt đỉnh vào 14:00 ban ngày rồi biến mất vào lúc 02:00 đêm.",
            "Cây dứa tổng hợp tinh bột chủ yếu vào lúc 02:00 đêm khi không có ánh sáng.",
        ],
        "Thực vật CAM mở khí khổng ban đêm cố định CO₂ thành malic acid tích trữ trong không bào; ban ngày đóng khí khổng để phân giải malate lấy CO₂ chạy chu trình Calvin.",
        q_type="detail",
    )
    q2 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 1}", start_q_num + 1,
        "Chiến lược quang hợp CAM mang lại lợi thế sinh tồn quyết định nào cho cây dứa và xương rồng ở vùng khô hạn?",
        "Đóng khí khổng vào ban ngày nóng bức giúp hạn chế tối đa sự thoát hơi nước qua lá nhưng vẫn có đủ " + ce("CO2") + " nội sinh từ malic acid để quang hợp.",
        [
            "Giúp cây hấp thụ ánh sáng Mặt Trời vào lúc 02:00 đêm để thực hiện pha sáng.",
            "Giúp cây loại bỏ hoàn toàn enzyme RuBisCO và diệp lục ra khỏi lá.",
            "Làm tăng tốc độ thoát hơi nước ban ngày gấp 10 lần cây lúa.",
        ],
        "Tách biệt thời gian cố định CO₂ (ban đêm) và chu trình Calvin (ban ngày) giúp tiết kiệm nước vượt trội.",
        q_type="inference",
    )
    pct_used = round((mal_night - mal_day) * 100.0 / mal_night, 1)
    q3 = build_part2_mcq(
        rng, f"{exam_id}-p2-q{start_q_num + 2}", start_q_num + 2,
        "Từ 02:00 đêm đến 14:00 trưa, hàm lượng malic acid trong lá dứa đã được chuyển hóa giải phóng " + ce("CO2") + " giảm đi bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân).",
        f"${fmt_tex(pct_used, 1)}\\%$.",
        make_numeric_distractors(pct_used, [round(mal_day * 100.0 / mal_night, 1), 45.0, 62.5], lambda v: f"${fmt_tex(v, 1)}\\%$.", rng),
        f"Mức giảm $= \\frac{{{mal_night} - {mal_day}}}{{{mal_night}}} \\times 100\\% \\approx {fmt_tex(pct_used, 1)}\\%$.",
        q_type="application",
    )
    return build_part2_cluster(
        code, cluster_id, exam_id,
        "Cơ chế tích lũy malic acid ban đêm và quang hợp ở thực vật CAM",
        "Đọc thông tin và bảng số liệu chu kì ngày đêm dưới đây để trả lời các câu hỏi.",
        ["Thực vật CAM (dứa, thanh long, xương rồng) thích nghi đặc biệt với điều kiện khô hạn hoặc mặn nhờ cơ chế đóng khí khổng ban ngày và mở khí khổng ban đêm."],
        [q1, q2, q3], tables=[tbl],
    )


G11_CLUSTERS: List[Tuple[str, Callable[..., Dict[str, Any]]]] = [
    ("b2_g11_01_jetlag_cxcl12", b2_g11_01_jetlag_cxcl12),
    ("b2_g11_02_fish_digestion_diet", b2_g11_02_fish_digestion_diet),
    ("b2_g11_03_liposome_peg_drug", b2_g11_03_liposome_peg_drug),
    ("b2_g11_04_hypoxia_mice_6weeks", b2_g11_04_hypoxia_mice_6weeks),
    ("b2_g11_05_endotherm_vs_ectotherm", b2_g11_05_endotherm_vs_ectotherm),
    ("b2_g11_06_maize_vs_rice_co2", b2_g11_06_maize_vs_rice_co2),
    ("b2_g11_07_tenebrio_molitor_diet", b2_g11_07_tenebrio_molitor_diet),
    ("b2_g11_08_pro_tomato_seedless", b2_g11_08_pro_tomato_seedless),
    ("b2_g11_09_paraffin_k_xylem", b2_g11_09_paraffin_k_xylem),
    ("b2_g11_10_diabetes_glucose_insulin", b2_g11_10_diabetes_glucose_insulin),
    ("b2_g11_11_stomata_aquatic_terrestrial", b2_g11_11_stomata_aquatic_terrestrial),
    ("b2_g11_12_nitrogen_fertilizer_soil", b2_g11_12_nitrogen_fertilizer_soil),
    ("b2_g11_13_phototropism_box_holes", b2_g11_13_phototropism_box_holes),
    ("b2_g11_14_clinostat_gravitropism", b2_g11_14_clinostat_gravitropism),
    ("b2_g11_15_aerobic_vs_anaerobic_yeast", b2_g11_15_aerobic_vs_anaerobic_yeast),
    ("b2_g11_16_heart_chambers_pressure", b2_g11_16_heart_chambers_pressure),
    ("b2_g11_17_fish_gill_countercurrent", b2_g11_17_fish_gill_countercurrent),
    ("b2_g11_18_nephron_adh_osmoreg", b2_g11_18_nephron_adh_osmoreg),
    ("b2_g11_19_liver_portal_blood_ethanol", b2_g11_19_liver_portal_blood_ethanol),
    ("b2_g11_20_vaccine_primary_secondary", b2_g11_20_vaccine_primary_secondary),
    ("b2_g11_21_allergy_anaphylaxis_mast", b2_g11_21_allergy_anaphylaxis_mast),
    ("b2_g11_22_menstrual_cycle_hormones", b2_g11_22_menstrual_cycle_hormones),
    ("b2_g11_23_thyroxine_gh_growth", b2_g11_23_thyroxine_gh_growth),
    ("b2_g11_24_animal_learning_imprinting", b2_g11_24_animal_learning_imprinting),
    ("b2_g11_25_cam_pineapple_malate", b2_g11_25_cam_pineapple_malate),
]
