"""Grade 12 Biology - Population Genetics & Evolution (GDPT 2018)."""

from __future__ import annotations

import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .. import svg_plotter
from ..utils import (
    allele_frequencies,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_fraction_tex,
    fmt_tex,
    fmt_vn,
    hardy_weinberg_equilibrium,
    hw_with_lethal_recessive,
    is_hardy_weinberg,
    make_table,
    selfing_after_n_generations,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ===========================================================================
# PART 1: TRUE / FALSE TEMPLATES (6-8 STATEMENT POOLS)
# ===========================================================================
def g12_pop_p1_selfing_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    d0, h0, r0 = rng.choice([
        (Fraction(20, 100), Fraction(80, 100), Fraction(0, 100)),
        (Fraction(30, 100), Fraction(60, 100), Fraction(10, 100)),
        (Fraction(10, 100), Fraction(80, 100), Fraction(10, 100)),
        (Fraction(40, 100), Fraction(40, 100), Fraction(20, 100)),
    ])
    p0 = (d0, h0, r0)
    f1 = selfing_after_n_generations(*p0, 1)
    f2 = selfing_after_n_generations(*p0, 2)
    f3 = selfing_after_n_generations(*p0, 3)
    p_A, q_a = allele_frequencies(*p0)

    fname = f"population-genetics-line-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_population_genetics(
            mode="line",
            generations=("P", "F₁", "F₂", "F₃"),
            freq_AA=[float(p0[0]), float(f1[0]), float(f2[0]), float(f3[0])],
            freq_Aa=[float(p0[1]), float(f1[1]), float(f2[1]), float(f3[1])],
            freq_aa=[float(p0[2]), float(f1[2]), float(f2[2]), float(f3[2])],
            out_path=asset_dir / fname,
        )

    d_hw, h_hw, r_hw = hardy_weinberg_equilibrium(p_A)
    surv_total_f3 = f3[0] + f3[1]
    q_surv_f3 = (f3[1] / 2) / surv_total_f3

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Ở thế hệ xuất phát $P$, tần số allele $A$ bằng ${fmt_tex(float(p_A), 2)}$ và tần số allele $a$ bằng ${fmt_tex(float(q_a), 2)}$.",
            True,
            f"Đúng. $p(A) = {fmt_tex(float(d0), 2)} + \\frac{{{fmt_tex(float(h0), 2)}}}{{2}} = {fmt_tex(float(p_A), 2)}$; $q(a) = 1 - {fmt_tex(float(p_A), 2)} = {fmt_tex(float(q_a), 2)}$.",
        ),
        (
            "Qua các thế hệ tự thụ phấn từ $P$ đến $F_3$, tần số kiểu gene dị hợp $Aa$ giảm một nửa sau mỗi thế hệ và tần số các kiểu gene đồng hợp $AA, aa$ tăng đều qua từng thế hệ.",
            True,
            f"Đúng. Theo công thức $H_n = \\frac{{H_0}}{{2^n}}$, tỉ lệ $Aa$ giảm dần (${fmt_tex(float(h0), 2)} \\to {fmt_tex(float(f1[1]), 2)} \\to {fmt_tex(float(f2[1]), 2)} \\to {fmt_tex(float(f3[1]), 2)}$) còn $AA, aa$ tăng tương ứng.",
        ),
        (
            f"Nếu quần thể chuyển sang ngẫu phối ở thế hệ $F_3$ (không chịu tác động của các nhân tố tiến hóa khác), cấu trúc di truyền ở thế hệ tiếp theo sẽ đạt cân bằng Hardy–Weinberg là ${fmt_tex(float(d_hw), 2)}\\,AA : {fmt_tex(float(h_hw), 2)}\\,Aa : {fmt_tex(float(r_hw), 2)}\\,aa$.",
            True,
            f"Đúng. Tự thụ phấn không làm thay đổi tần số allele ($p = {fmt_tex(float(p_A), 2)}, q = {fmt_tex(float(q_a), 2)}$), nên chỉ cần 1 thế hệ ngẫu phối sẽ đạt cân bằng $p^2\\,AA : 2pq\\,Aa : q^2\\,aa$.",
        ),
        (
            f"Tại thế hệ $F_3$, hiệu số giữa tần số kiểu gene đồng hợp trội $AA$ và đồng hợp lặn $aa$ bằng ${fmt_tex(float(f3[0] - f3[2]), 2)}$, không bằng $p(A) - q(a)$.",
            False,
            f"Sai. Ở mọi thế hệ tự thụ phấn, ta luôn có $AA - aa = p(A) - q(a) = {fmt_tex(float(p_A), 2)} - {fmt_tex(float(q_a), 2)} = {fmt_tex(float(p_A - q_a), 2)}$.",
        ),
        (
            "Quá trình tự thụ phấn bắt buộc qua nhiều thế hệ làm tăng mạnh tần số allele lặn $a$ và làm giảm tần số allele trội $A$.",
            False,
            "Sai. Tự thụ phấn chỉ làm thay đổi thành phần kiểu gene (tăng đồng hợp, giảm dị hợp) mà không làm thay đổi tần số các allele trong quần thể.",
        ),
        (
            f"Nếu ở thế hệ $F_3$, toàn bộ các cây có kiểu gene $aa$ bị chết ở giai đoạn hạt nảy mầm, thì tần số allele $a$ trong số cây trưởng thành còn lại là ${fmt_fraction_tex(q_surv_f3)}$.",
            True,
            f"Đúng. Số cây sống sót gồm ${fmt_tex(float(f3[0]), 2)}\\,AA + {fmt_tex(float(f3[1]), 2)}\\,Aa$ (tổng ${fmt_tex(float(surv_total_f3), 2)}$), nên $q(a) = \\frac{{{fmt_tex(float(f3[1] / 2), 2)}}}{{{fmt_tex(float(surv_total_f3), 2)}}} = {fmt_fraction_tex(q_surv_f3)}$.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Biến đổi cấu trúc di truyền quần thể tự thụ phấn",
        content=(
            f"Một quần thể thực vật tự thụ phấn bắt buộc có cấu trúc di truyền ở thế hệ xuất phát $P$ là "
            f"${fmt_tex(float(d0), 2)}\\,AA + {fmt_tex(float(h0), 2)}\\,Aa + {fmt_tex(float(r0), 2)}\\,aa = 1$. "
            f"Biểu đồ bên dưới theo dõi sự biến đổi tần số các kiểu gene qua các thế hệ $P, F_1, F_2, F_3$."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Biến đổi tần số kiểu gene AA, Aa, aa qua các thế hệ tự thụ phấn P → F₃.",
    )


def g12_pop_p1_hardy_weinberg_bar(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    p_vals = rng.choice([
        (0.70, 0.50, 0.30, 0.80),
        (0.60, 0.50, 0.40, 0.80),
        (0.75, 0.50, 0.25, 0.85),
    ])
    pops = ("Quần thể 1", "Quần thể 2", "Quần thể 3", "Quần thể 4")
    fname = f"population-genetics-bar-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_population_genetics(
            title="Tần số allele A và a của 4 quần thể ngẫu phối cân bằng Hardy–Weinberg",
            mode="bar",
            populations=pops,
            p_values=p_vals,
            out_path=asset_dir / fname,
        )

    p1, p2, p3, p4 = p_vals
    q1, q2, q3, q4 = 1.0 - p1, 1.0 - p2, 1.0 - p3, 1.0 - p4

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Quần thể 2 có tần số kiểu gene dị hợp $Aa$ lớn nhất trong cả 4 quần thể (đạt $2pq = {fmt_tex(2 * p2 * q2, 2)}$) vì có $p(A) = q(a) = 0{{,}}50$.",
            True,
            f"Đúng. Giá trị $2pq = 2p(1 - p)$ đạt cực đại bằng $0{{,}}50$ khi $p = q = 0{{,}}50$ (ở Quần thể 2).",
        ),
        (
            f"Ở Quần thể 1 (đang cân bằng di truyền), tỉ lệ cá thể mang kiểu hình trội ($A\\text{{-}}$) là ${fmt_tex((1 - q1 ** 2) * 100, 1)}\\%$ và kiểu hình lặn ($aa$) là ${fmt_tex((q1 ** 2) * 100, 1)}\\%$.",
            True,
            f"Đúng. Quần thể 1 có $q(a) = {fmt_tex(q1, 2)} \\Rightarrow aa = q^2 = {fmt_tex(q1 ** 2, 4)} = {fmt_tex((q1 ** 2) * 100, 2)}\\%$ và $A\\text{{-}} = 1 - q^2$.",
        ),
        (
            f"Trong tổng số các cá thể mang kiểu hình trội ($A\\text{{-}}$) ở Quần thể 4, tỉ lệ cá thể dị hợp $Aa$ là $\\frac{{2 \\cdot {fmt_tex(p4, 2)} \\cdot {fmt_tex(q4, 2)}}}{{1 - ({fmt_tex(q4, 2)})^2}} \\approx {fmt_tex((2 * p4 * q4) / (1 - q4 ** 2) * 100, 1)}\\%$.",
            True,
            f"Đúng. Trong nhóm $A\\text{{-}}$ của quần thể cân bằng ($p^2 + 2pq$), tỉ lệ cá thể dị hợp là $\\frac{{2pq}}{{p^2 + 2pq}} = \\frac{{2q}}{{1 + q}}$.",
        ),
        (
            "Nếu một quần thể có cấu trúc $0{,}45\\,AA : 0{,}30\\,Aa : 0{,}25\\,aa$, thì quần thể đó đang ở trạng thái cân bằng di truyền Hardy–Weinberg.",
            False,
            f"Sai. Ở cấu trúc này, $p(A) = 0{{,}}45 + 0{{,}}15 = 0{{,}}60$; $q(a) = 0{{,}}40 \\Rightarrow$ cân bằng phải là $0{{,}}36\\,AA : 0{{,}}48\\,Aa : 0{{,}}16\\,aa$ (kiểm tra $0{{,}}45 \\times 0{{,}}25 \\neq (0{{,}}30/2)^2$).",
        ),
        (
            "Quần thể ngẫu phối chỉ duy trì trạng thái cân bằng Hardy–Weinberg khi không có đột biến, không có di–nhập gene, kích thước lớn, ngẫu phối hoàn toàn và không có chọn lọc tự nhiên.",
            True,
            "Đúng. Đó là 5 điều kiện nghiệm đúng của định luật Hardy–Weinberg.",
        ),
        (
            "Nếu ở Quần thể 3, chỉ các cá thể có cùng màu hoa mới giao phối với nhau (hoa đỏ chỉ giao phối với hoa đỏ, hoa trắng chỉ giao phối với hoa trắng), tỉ lệ kiểu gene dị hợp $Aa$ qua các thế hệ vẫn giữ nguyên không đổi.",
            False,
            "Sai. Giao phối có chọn lọc (giao phối không ngẫu nhiên) làm tăng tỉ lệ đồng hợp và giảm dần tỉ lệ dị hợp $Aa$ qua các thế hệ.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Định luật Hardy–Weinberg và cấu trúc di truyền quần thể ngẫu phối",
        content=(
            "Biểu đồ cột dưới đây so sánh tần số allele $A$ ($p$) và allele $a$ ($q$) của 4 quần thể thực vật ngẫu phối độc lập "
            "đang ở trạng thái cân bằng di truyền Hardy–Weinberg."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Tần số allele A và a ở 4 quần thể cân bằng Hardy–Weinberg.",
    )


def g12_pop_p1_evolution_evidences_phylogeny(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    s_ab = rng.choice([96.8, 97.2])
    s_ac = rng.choice([91.4, 92.0])
    s_ad = rng.choice([84.5, 85.2])
    tbl = make_table(
        "Phần trăm tương đồng trình tự nucleotide vùng Intron và Exon của gene X ở 4 loài thú (so với loài A)",
        ["Cặp loài so sánh", "% tương đồng vùng Exon", "% tương đồng vùng Intron"],
        [
            ["Loài A và Loài B", f"{fmt_vn(s_ab + 1.8, 1)}%", f"{fmt_vn(s_ab, 1)}%"],
            ["Loài A và Loài C", f"{fmt_vn(s_ac + 3.1, 1)}%", f"{fmt_vn(s_ac, 1)}%"],
            ["Loài A và Loài D", f"{fmt_vn(s_ad + 5.2, 1)}%", f"{fmt_vn(s_ad, 1)}%"],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            "Dựa vào dữ liệu sinh học phân tử trong bảng, loài A có quan hệ họ hàng gần nhất với loài B và xa nhất với loài D trong 4 loài khảo sát.",
            True,
            f"Đúng. Hai loài có mức tương đồng trình tự DNA càng cao (A–B đạt ~{fmt_vn(s_ab, 1)}–{fmt_vn(s_ab + 1.8, 1)}%) thì mới tách nhánh tiến hóa gần đây hơn và có quan hệ họ hàng gần hơn.",
        ),
        (
            "Tỉ lệ phần trăm tương đồng ở vùng Exon luôn cao hơn vùng Intron ở tất cả các cặp loài vì Exon chịu áp lực chọn lọc bảo tồn chức năng protein mạnh hơn.",
            True,
            "Đúng. Đột biến ở Exon thường làm thay đổi amino acid gây hại nên bị chọn lọc tự nhiên loại bỏ, còn đột biến trung tính ở Intron tích lũy nhanh hơn theo thời gian.",
        ),
        (
            "Cơ quan tương đồng (như chi trước người, cánh dơi, vây cá voi, chi trước mèo) có cùng nguồn gốc phôi thai nhưng thực hiện các chức năng khác nhau do tiến hóa phân li.",
            True,
            "Đúng. Cơ quan tương đồng phản ánh sự tiến hóa phân li từ một tổ tiên chung để thích nghi với các điều kiện sống khác nhau.",
        ),
        (
            "Cánh côn trùng và cánh chim là cơ quan tương đồng vì chúng có cấu tạo giải phẫu hoàn toàn giống nhau do thừa hưởng từ cùng tổ tiên gần nhất.",
            False,
            "Sai. Cánh côn trùng và cánh chim là cơ quan tương tự (khác nguồn gốc nhưng thực hiện chức năng bay giống nhau do tiến hóa hội tụ).",
        ),
        (
            "Hóa thạch là bằng chứng tiến hóa trực tiếp giúp xác định tuổi địa chất của các loài đã tuyệt chủng và lần theo lịch sử phát sinh sự sống.",
            True,
            "Đúng. Hóa thạch cung cấp dấu tích trực tiếp của sinh vật cổ đại qua các tầng địa chất, cho thấy chiều hướng tiến hóa từ đơn giản đến phức tạp.",
        ),
        (
            "Tất cả các loài sinh vật đều sử dụng chung một bảng mã di truyền (trừ một vài ngoại lệ rất nhỏ) và cấu tạo từ DNA, 20 loại amino acid — đây là bằng chứng giải phẫu so sánh.",
            False,
            "Sai. Tính thống nhất về mã di truyền, DNA và protein là bằng chứng sinh học phân tử chứng minh nguồn gốc chung của sinh giới.",
        ),
        (
            "Ruột thừa ở người, xương cùng và răng khôn là các ví dụ về cơ quan thoái hóa, phản ánh dấu vết cấu trúc từng phát triển ở tổ tiên xa xưa.",
            True,
            "Đúng. Cơ quan thoái hóa là một dạng đặc biệt của cơ quan tương đồng, tiêu giảm do không còn hoặc giảm sút chức năng ở điều kiện sống hiện tại.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Bằng chứng tiến hóa và cây phát sinh loài phân tử",
        content=(
            "Để dựng cây phát sinh loài và xác định mức độ thân thuộc giữa 4 loài động vật có vú (A, B, C, D), "
            "các nhà sinh học phân tử giải trình tự gene X (gồm các đoạn Exon và Intron) rồi tính tỉ lệ tương đồng như bảng dưới đây."
        ),
        statements=pool,
        tables=[tbl],
    )


def g12_pop_p1_darwin_and_modern_factors(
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
            "Theo quan niệm của Darwin, biến dị cá thể phát sinh vô hướng ở từng cá thể trong sinh sản là nguồn nguyên liệu chủ yếu cho chọn lọc tự nhiên và chọn lọc nhân tạo.",
            True,
            "Đúng. Darwin nhận thấy các biến dị cá thể xuất hiện ngẫu nhiên giúp cá thể có ưu thế sống sót và sinh sản nhiều hơn trong đấu tranh sinh tồn.",
        ),
        (
            "Chọn lọc tự nhiên tác động trực tiếp lên kiểu hình của cá thể, qua đó gián tiếp làm thay đổi tần số allele và thành phần kiểu gene của quần thể theo một hướng xác định.",
            True,
            "Đúng. Chọn lọc tự nhiên là nhân tố tiến hóa duy nhất quy định chiều hướng và nhịp điệu thích nghi của quần thể.",
        ),
        (
            "Phiêu bạt di truyền (các yếu tố ngẫu nhiên như bão lũ, cháy rừng, hiệu ứng thắt cổ chai) làm thay đổi đột ngột và vô hướng tần số allele, thậm chí có thể loại bỏ hoàn toàn một allele có lợi.",
            True,
            "Đúng. Phiêu bạt di truyền tác động đặc biệt mạnh lên các quần thể có kích thước nhỏ, làm nghèo vốn gene và có thể cố định hoặc đào thải allele ngẫu nhiên.",
        ),
        (
            "Dòng gene (di–nhập gene) có thể làm phong phú thêm vốn gene của quần thể nhận hoặc làm giảm sự khác biệt di truyền giữa các quần thể lân cận.",
            True,
            "Đúng. Sự di cư của cá thể hoặc phát tán giao tử mang allele mới vào quần thể (nhập gene) bổ sung biến dị di truyền cho quần thể.",
        ),
        (
            "Đột biến tự nhiên luôn làm thay đổi tần số allele của quần thể rất nhanh chỉ sau 1–2 thế hệ vì tần số đột biến trên từng gene rất cao.",
            False,
            "Sai. Tần số đột biến tự nhiên ở từng gene rất thấp (khoảng $10^{-6} - 10^{-4}$), nên áp lực làm thay đổi tần số allele của đột biến rất chậm, nhưng đột biến tạo ra allele mới (nguyên liệu sơ cấp).",
        ),
        (
            "Giao phối không ngẫu nhiên (tự thụ phấn, giao phối gần) làm thay đổi nhanh chóng tần số allele trội và lặn theo hướng tăng dần allele trội.",
            False,
            "Sai. Giao phối không ngẫu nhiên không làm thay đổi tần số allele mà chỉ làm thay đổi thành phần kiểu gene (tăng đồng hợp, giảm dị hợp).",
        ),
        (
            "Hạn chế lịch sử trong học thuyết Darwin là ông chưa giải thích được nguyên nhân phát sinh biến dị và cơ chế di truyền các biến dị do chưa biết đến gene và NST.",
            True,
            "Đúng. Phải đến khi di truyền học Mendel và sinh học phân tử ra đời, thuyết tiến hóa tổng hợp hiện đại mới bổ sung đầy đủ cơ chế này.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Học thuyết tiến hóa Darwin và các nhân tố tiến hóa hiện đại",
        content=(
            "Thuyết tiến hóa tổng hợp hiện đại kết hợp học thuyết chọn lọc tự nhiên của Charles Darwin với di truyền học quần thể, "
            "làm rõ vai trò của các nhân tố tiến hóa trong việc làm biến đổi vốn gene của quần thể qua các thế hệ."
        ),
        statements=pool,
    )


def g12_pop_p1_speciation_pathways(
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
            "Hình thành loài mới bằng con đường cách li địa lí thường diễn ra chậm chạp qua nhiều giai đoạn trung gian và phổ biến ở các loài động vật, thực vật có khả năng phát tán rộng.",
            True,
            "Đúng. Trở ngại địa lí (biển, núi, sông) ngăn cản dòng gene giữa các quần thể; dưới chọn lọc tự nhiên và phiêu bạt di truyền khác nhau, chúng dần tích lũy sai khác đến mức cách li sinh sản.",
        ),
        (
            "Lai xa kèm đa bội hóa là con đường hình thành loài nhanh nhất, phổ biến ở thực vật (như lúa mì *Triticum aestivum* 6n) và diễn ra ngay trong cùng khu vực địa lí.",
            True,
            "Đúng. Con lai xa bất thụ được đa bội hóa tạo thể song nhị bội hữu thụ, cách li sinh sản ngay lập tức với cả hai loài bố mẹ.",
        ),
        (
            "Cách li sinh thái và cách li tập tính (như khác mùa sinh sản hoặc khác điệu múa/tiếng kêu giao phối) là những cơ chế cách li trước hợp tử giúp hình thành loài cùng khu vực.",
            True,
            "Đúng. Khi hai quần thể sống chung khu vực nhưng không giao phối với nhau do khác ổ sinh thái hoặc tập tính ve vãn, dòng gene bị chặn lại và dẫn đến hình thành loài mới.",
        ),
        (
            "Sự xuất hiện trở ngại địa lí trực tiếp làm thay đổi đồng loạt kiểu gene của các cá thể, đảm bảo chắc chắn 100% sẽ tạo thành loài mới ngay khi vừa bị chia cắt.",
            False,
            "Sai. Cách li địa lí chỉ ngăn cản giao phối tự do; loài mới chỉ hình thành khi các quần thể tích lũy đủ biến dị di truyền dẫn tới cách li sinh sản.",
        ),
        (
            "Khi hai quần thể khác loài giao phối sinh ra con lai bất thụ (như la là con lai giữa lừa và ngựa), đây là ví dụ về cơ chế cách li sau hợp tử.",
            True,
            "Đúng. Hợp tử được tạo thành nhưng con lai chết non hoặc bất thụ là biểu hiện của cách li sau hợp tử, duy trì sự toàn vẹn của mỗi loài.",
        ),
        (
            "Nếu dỡ bỏ hoàn toàn hàng rào địa lí trước khi xuất hiện cách li sinh sản, hai quần thể vẫn không bao giờ có thể giao phối lại với nhau.",
            False,
            "Sai. Nếu chưa hình thành cách li sinh sản, khi gặp lại nhau các cá thể hai quần thể vẫn giao phối tự do và hòa nhập vốn gene trở lại thành một loài.",
        ),
        (
            "Ở động vật, hình thành loài bằng con đường lai xa kèm đa bội hóa xảy ra phổ biến hơn nhiều so với cách li địa lí.",
            False,
            "Sai. Đa bội hóa ở động vật thường gây rối loạn cơ chế xác định giới tính và phôi thai nên rất hiếm gặp; con đường phổ biến ở động vật là cách li địa lí, sinh thái và tập tính.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Các con đường hình thành loài và cơ chế cách li sinh sản",
        content=(
            "Hình thành loài mới là quá trình lịch sử cải biến thành phần kiểu gene của quần thể ban đầu theo hướng thích nghi, "
            "tạo ra hệ gene mới cách li sinh sản với quần thể gốc thông qua các cơ chế cách li trước hợp tử và sau hợp tử."
        ),
        statements=pool,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def g12_pop_p3_evolution_factors(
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
            "Đột biến",
            "Tạo ra các allele mới làm phong phú vốn gene (nguồn nguyên liệu sơ cấp), làm thay đổi tần số allele rất chậm.",
            "Đột biến cung cấp nguyên liệu sơ cấp ban đầu cho mọi quá trình tiến hóa.",
        ),
        (
            "Chọn lọc tự nhiên",
            "Quy định chiều hướng tiến hóa bằng cách giữ lại kiểu hình thích nghi và đào thải kiểu hình kém thích nghi.",
            "Chọn lọc tự nhiên tác động trực tiếp lên kiểu hình, làm thay đổi tần số allele theo một hướng xác định.",
        ),
        (
            "Phiêu bạt di truyền",
            "Làm thay đổi tần số allele đột ngột, vô hướng và làm giảm đa dạng di truyền, đặc biệt mạnh ở quần thể nhỏ.",
            "Thiên tai hoặc hiệu ứng kẻ sáng lập có thể xóa bỏ ngẫu nhiên cả allele có lợi.",
        ),
        (
            "Giao phối không ngẫu nhiên",
            "Không làm thay đổi tần số allele nhưng làm tăng tỉ lệ đồng hợp tử và giảm tỉ lệ dị hợp tử qua các thế hệ.",
            "Tự thụ phấn hoặc giao phối gần làm bộc lộ các allele lặn gây hại ở trạng thái đồng hợp.",
        ),
    ]
    distractors = [
        (
            "Làm tăng gấp đôi số lượng cá thể ngay lập tức mà không liên quan đến kiểu gene hay allele.",
            "không phải tác động tiến hóa lên vốn gene",
        ),
        (
            "Truyền trực tiếp 100% tính trạng tập nhiễm cơ học (như cắt đuôi chuột) vào DNA giao tử.",
            "di truyền tính trạng tập nhiễm kiểu Lamarck không được thừa nhận trong tiến hóa hiện đại",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi nhân tố tiến hóa ở cột trái với đặc điểm tác động lên vốn gene quần thể ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_pop_p3_evolution_evidences(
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
            "Hóa thạch chim cổ (*Archaeopteryx*)",
            "Bằng chứng trực tiếp về sinh vật trung gian chuyển tiếp giữa bò sát và chim trong tầng địa chất.",
            "Hóa thạch cho biết trực tiếp hình thái và tuổi địa chất của các dạng sinh vật cổ.",
        ),
        (
            "Chi trước người, cánh dơi và vây cá voi",
            "Cơ quan tương đồng có cùng nguồn gốc phôi thai nhưng phân hóa chức năng theo môi trường sống.",
            "Cấu trúc xương tương đồng chứng minh các loài thú có chung nguồn gốc tổ tiên.",
        ),
        (
            "Ruột thừa và xương cùng ở người",
            "Cơ quan thoái hóa còn lưu giữ dấu vết của cơ quan phát triển ở tổ tiên xa xưa.",
            "Cơ quan thoái hóa minh chứng lịch sử tiến hóa từ các loài tổ tiên cổ đại.",
        ),
        (
            "Bảng mã di truyền thống nhất và tương đồng DNA",
            "Bằng chứng sinh học phân tử khẳng định mọi sinh vật đều bắt nguồn từ một tổ tiên chung.",
            "Mức độ sai khác trình tự nucleotide hay amino acid giúp dựng cây phát sinh loài chính xác.",
        ),
    ]
    distractors = [
        (
            "Bằng chứng nhân tạo chứng minh con người tạo ra tế bào sống từ đất sét trong 1 giờ.",
            "không thuộc các nhóm bằng chứng tiến hóa khoa học",
        ),
        (
            "Cơ quan tương tự (cánh ong và cánh chim) chứng minh ong và chim có chung tổ tiên trực tiếp.",
            "cơ quan tương tự phản ánh tiến hóa hội tụ về chức năng, không chứng minh cùng nguồn gốc gần",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đối tượng ở cột trái với dạng và ý nghĩa bằng chứng tiến hóa tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_pop_p3_speciation_modes(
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
            "Hình thành loài bằng cách li địa lí",
            "Các quần thể bị ngăn cách bởi núi, sông, biển tích lũy sai khác di truyền lâu dài tạo loài mới.",
            "Điển hình là sự phân hóa các loài chim sẻ Darwin trên các đảo thuộc quần đảo Galápagos.",
        ),
        (
            "Hình thành loài bằng cách li sinh thái",
            "Các quần thể sống cùng khu vực địa lí nhưng chiếm giữ các ổ sinh thái hoặc mùa sinh sản khác nhau.",
            "Hạn chế giao phối giữa các nhóm sinh thái dẫn đến phân hóa vốn gene và hình thành loài mới.",
        ),
        (
            "Hình thành loài bằng cách li tập tính",
            "Biến dị về tiếng kêu, màu sắc hoặc vũ điệu giao phối khiến các nhóm cá thể không còn giao phối với nhau.",
            "Cách li tập tính phổ biến ở cá rô phi hồ Victoria và các loài chim, ếch nhái.",
        ),
        (
            "Hình thành loài bằng lai xa kèm đa bội hóa",
            "Lai hai loài khác nhau rồi đa bội hóa bộ NST con lai tạo thể song nhị bội hữu thụ ngay lập tức.",
            "Đây là con đường hình thành loài nhanh, rất phổ biến ở các loài thực vật có hoa.",
        ),
    ]
    distractors = [
        (
            "Cắt ghép một plasmid kháng ampicillin vào vi khuẩn *E. coli* để sản xuất insulin.",
            "đây là công nghệ DNA tái tổ hợp tạo chủng vi khuẩn chuyển gene, không phải hình thành loài",
        ),
        (
            "Học tập quen nhờn ở ốc sên làm mất phản xạ rụt đầu khi chạm vào vỏ.",
            "đây là biến đổi tập tính cá thể trong đời sống, không hình thành loài mới",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi con đường hình thành loài ở cột trái với cơ chế tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


# ===========================================================================
# PART 4: PURE-NUMERIC SHORT-ANSWER TEMPLATES
# ===========================================================================
def g12_pop_p4_hardy_weinberg_carrier(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Choose q in {0.01, 0.02, 0.04, 0.05, 0.1} so q^2 is super clean!
    q_frac = rng.choice([Fraction(1, 100), Fraction(1, 50), Fraction(1, 25), Fraction(1, 20), Fraction(1, 10)])
    p_frac = Fraction(1, 1) - q_frac
    q2 = q_frac * q_frac
    # Probability a normal person is carrier Aa = (2pq)/(p^2 + 2pq) = 2q / (1 + q)
    p_carrier = (2 * q_frac) / (1 + q_frac)
    p_child_affected = Fraction(1, 4) * p_carrier * p_carrier
    ans_pct = round(float(p_child_affected) * 100.0, 2)

    q2_pct = float(q2) * 100.0
    denom_people = int(round(1.0 / float(q2)))

    prompt = (
        f"Ở một quần thể người đang ở trạng thái cân bằng di truyền Hardy–Weinberg, tỉ lệ người mắc một bệnh di truyền do allele lặn "
        f"nằm trên nhiễm sắc thể thường quy định là $1/{denom_people}$ (tức ${fmt_tex(q2_pct, 2)}\\%$). "
        f"Một cặp vợ chồng đều có kiểu hình bình thường ở quần thể này kết hôn với nhau. "
        f"Xác suất họ sinh được đứa con đầu lòng mắc bệnh nói trên là bao nhiêu phần trăm? (Làm tròn kết quả đến hai chữ số thập phân)."
    )
    exp = (
        f"Tần số allele lặn $q = \\sqrt{{\\frac{{1}}{{{denom_people}}}}} = {fmt_tex(float(q_frac), 2)}$ $\\Rightarrow p = 1 - {fmt_tex(float(q_frac), 2)} = {fmt_tex(float(p_frac), 2)}$. "
        f"Xác suất một người bình thường trong quần thể mang kiểu gene dị hợp $Aa$ là "
        f"$\\frac{{2pq}}{{p^2 + 2pq}} = \\frac{{2q}}{{1 + q}} = {fmt_fraction_tex(p_carrier)}$. "
        f"Xác suất cặp vợ chồng bình thường sinh con mắc bệnh ($aa$) là "
        f"$\\frac{{1}}{{4}} \\times \\left({fmt_fraction_tex(p_carrier)}\\right)^2 = {fmt_fraction_tex(p_child_affected)} \\approx {fmt_tex(ans_pct, 2)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_pct,
        unit="%",
        explanation_vi=exp,
        decimals=2,
    )


def g12_pop_p4_selfing_homozygote(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    d0, h0, r0 = rng.choice([
        (Fraction(20, 100), Fraction(60, 100), Fraction(20, 100)),
        (Fraction(30, 100), Fraction(40, 100), Fraction(30, 100)),
        (Fraction(15, 100), Fraction(70, 100), Fraction(15, 100)),
        (Fraction(25, 100), Fraction(50, 100), Fraction(25, 100)),
    ])
    n_gen = rng.choice([2, 3, 4])
    dn, hn, rn = selfing_after_n_generations(d0, h0, r0, n_gen)
    ask_dom_pct = rng.choice([True, False])
    if ask_dom_pct:
        ans_pct = round(float(dn + hn) * 100.0, 2)
        ask_phrase = "cây có kiểu hình trội ($A\\text{-}$)"
        formula_str = f"$AA + Aa = {fmt_tex(float(dn), 4)} + {fmt_tex(float(hn), 4)} = {fmt_tex(float(dn + hn), 4)} = {fmt_tex(ans_pct, 2)}\\%$"
    else:
        ans_pct = round(float(dn + rn) * 100.0, 2)
        ask_phrase = "cây có kiểu gene đồng hợp ($AA$ và $aa$)"
        formula_str = f"$1 - Aa = 1 - {fmt_tex(float(hn), 4)} = {fmt_tex(float(dn + rn), 4)} = {fmt_tex(ans_pct, 2)}\\%$"

    prompt = (
        f"Một quần thể thực vật tự thụ phấn bắt buộc có cấu trúc di truyền ở thế hệ xuất phát $P$ là "
        f"${fmt_tex(float(d0), 2)}\\,AA + {fmt_tex(float(h0), 2)}\\,Aa + {fmt_tex(float(r0), 2)}\\,aa = 1$ (biết $A$ trội hoàn toàn so với $a$). "
        f"Ở thế hệ $F_{n_gen}$, tỉ lệ {ask_phrase} chiếm bao nhiêu phần trăm? (Làm tròn đến hai chữ số thập phân nếu cần)."
    )
    exp = (
        f"Sau ${n_gen}$ thế hệ tự thụ phấn: $Aa = \\frac{{{fmt_tex(float(h0), 2)}}}{{2^{n_gen}}} = {fmt_tex(float(hn), 4)}$; "
        f"$AA = {fmt_tex(float(d0), 2)} + \\frac{{{fmt_tex(float(h0), 2)} - {fmt_tex(float(hn), 4)}}}{{2}} = {fmt_tex(float(dn), 4)}$; "
        f"$aa = {fmt_tex(float(r0), 2)} + \\frac{{{fmt_tex(float(h0), 2)} - {fmt_tex(float(hn), 4)}}}{{2}} = {fmt_tex(float(rn), 4)}$. "
        f"Suy ra tỉ lệ cần tìm là {formula_str}."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_pct,
        unit="%",
        explanation_vi=exp,
        decimals=2,
    )


def g12_pop_p4_assortative_mating(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Assortative mating by phenotype: A- only mates within A-, aa only mates within aa!
    d0, h0, r0 = rng.choice([
        (Fraction(20, 100), Fraction(60, 100), Fraction(20, 100)),
        (Fraction(30, 100), Fraction(40, 100), Fraction(30, 100)),
        (Fraction(40, 100), Fraction(40, 100), Fraction(20, 100)),
        (Fraction(25, 100), Fraction(50, 100), Fraction(25, 100)),
    ])
    # Within A- group (total = d0 + h0):
    dom_total = d0 + h0
    # Gamete a frequency inside A- group:
    q_in_dom = (h0 / 2) / dom_total
    # aa produced from A- x A- = dom_total * (q_in_dom^2); aa from aa x aa = r0
    aa_f1 = dom_total * (q_in_dom * q_in_dom) + r0
    ans_pct = round(float(aa_f1) * 100.0, 2)

    prompt = (
        f"Ở một loài thực vật, allele $A$ quy định hoa đỏ trội hoàn toàn so với allele $a$ quy định hoa trắng. "
        f"Một quần thể ở thế hệ $P$ có cấu trúc di truyền ${fmt_tex(float(d0), 2)}\\,AA : {fmt_tex(float(h0), 2)}\\,Aa : {fmt_tex(float(r0), 2)}\\,aa$. "
        f"Do tác nhân thụ phấn (côn trùng) có tập tính phân biệt màu hoa nên ở thế hệ $P$, các cây hoa đỏ chỉ giao phấn ngẫu nhiên với nhau "
        f"và các cây hoa trắng chỉ giao phấn với nhau. Theo lí thuyết, tỉ lệ cây hoa trắng ở thế hệ $F_1$ chiếm bao nhiêu phần trăm? (Làm tròn kết quả đến hai chữ số thập phân)."
    )
    exp = (
        f"Nhóm cây hoa đỏ chiếm ${fmt_tex(float(dom_total), 2)}$ gồm $\\frac{{{fmt_tex(float(d0), 2)}}}{{{fmt_tex(float(dom_total), 2)}}}\\,AA : \\frac{{{fmt_tex(float(h0), 2)}}}{{{fmt_tex(float(dom_total), 2)}}}\\,Aa$, "
        f"tạo giao tử $a$ với tỉ lệ $q_1 = {fmt_fraction_tex(q_in_dom)}$. "
        f"Khi nhóm hoa đỏ ngẫu phối tạo cây hoa trắng $aa$ với tỉ lệ ${fmt_tex(float(dom_total), 2)} \\times ({fmt_fraction_tex(q_in_dom)})^2 = {fmt_fraction_tex(dom_total * q_in_dom * q_in_dom)}$. "
        f"Nhóm hoa trắng $aa$ (${fmt_tex(float(r0), 2)}$) giao phối với nhau tạo $100\\%$ hoa trắng (${fmt_tex(float(r0), 2)}$). "
        f"Tổng tỉ lệ hoa trắng ở $F_1 = {fmt_fraction_tex(aa_f1)} \\approx {fmt_tex(ans_pct, 2)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_pct,
        unit="%",
        explanation_vi=exp,
        decimals=2,
    )


def g12_pop_p4_lethal_recessive_selection(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    q0 = rng.choice([Fraction(1, 2), Fraction(2, 5), Fraction(1, 4), Fraction(1, 5)])
    n_gen = rng.choice([2, 3, 4, 5])
    qn = hw_with_lethal_recessive(q0, generations=n_gen)
    # Note: hw_with_lethal_recessive computes q_n after n generations of selection starting from allele freq q0 in adults!
    # Wait: let's verify standard formula:
    # If adults at P (after aa dies) have allele freq q0 (e.g. from P0 random mating, or adults in F0 have AA:Aa giving q0):
    # Random mating of adults with freq q0 produces F1 zygotes p0^2 AA + 2p0q0 Aa + q0^2 aa.
    # Then aa dies in F1 -> surviving F1 adults have q1 = (p0*q0) / (p0^2 + 2p0*q0) = q0 / (1 + q0)!
    # After n generations of random mating + aa selection, surviving adults at F_n have q_n = q0 / (1 + n*q0)!
    ans_val = round(float(qn), 2)

    prompt = (
        f"Ở một loài thú ngẫu phối, allele $A$ quy định lông xám trội hoàn toàn so với allele $a$ quy định lông bạch tạng; "
        f"tuy nhiên các cá thể đồng hợp lặn $aa$ đều chết ngay ở giai đoạn phôi trước khi trưởng thành. "
        f"Ở thế hệ xuất phát $P$, trong nhóm cá thể trưởng thành tham gia sinh sản có tần số allele $a$ là $q_0 = {fmt_tex(float(q0), 2)}$. "
        f"Sau ${n_gen}$ thế hệ ngẫu phối liên tiếp (trong mỗi thế hệ đều loại bỏ hoàn toàn hợp tử $aa$), tần số allele $a$ trong nhóm cá thể trưởng thành ở thế hệ $F_{n_gen}$ là bao nhiêu? "
        f"(Làm tròn kết quả đến hai chữ số thập phân)."
    )
    exp = (
        f"Khi hợp tử đồng hợp lặn $aa$ bị chọn lọc tự nhiên loại bỏ hoàn toàn ở mỗi thế hệ ngẫu phối, tần số allele lặn ở nhóm cá thể trưởng thành sau $n$ thế hệ tuân theo công thức "
        f"$q_n = \\frac{{q_0}}{{1 + n \\cdot q_0}}$. "
        f"Thay $q_0 = {fmt_tex(float(q0), 2)}$ và $n = {n_gen}$: "
        f"$q_{{{n_gen}}} = \\frac{{{fmt_tex(float(q0), 2)}}}{{1 + {n_gen} \\times {fmt_tex(float(q0), 2)}}} = {fmt_fraction_tex(qn)} \\approx {fmt_tex(ans_val, 2)}$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_val,
        unit="",
        explanation_vi=exp,
        decimals=2,
    )


PART1_TEMPLATES = [
    ("g12_pop_p1_selfing_graph", g12_pop_p1_selfing_graph),
    ("g12_pop_p1_hardy_weinberg_bar", g12_pop_p1_hardy_weinberg_bar),
    ("g12_pop_p1_evolution_evidences_phylogeny", g12_pop_p1_evolution_evidences_phylogeny),
    ("g12_pop_p1_darwin_and_modern_factors", g12_pop_p1_darwin_and_modern_factors),
    ("g12_pop_p1_speciation_pathways", g12_pop_p1_speciation_pathways),
]

PART3_TEMPLATES = [
    ("g12_pop_p3_evolution_factors", g12_pop_p3_evolution_factors),
    ("g12_pop_p3_evolution_evidences", g12_pop_p3_evolution_evidences),
    ("g12_pop_p3_speciation_modes", g12_pop_p3_speciation_modes),
]

PART4_TEMPLATES = [
    ("g12_pop_p4_hardy_weinberg_carrier", g12_pop_p4_hardy_weinberg_carrier),
    ("g12_pop_p4_selfing_homozygote", g12_pop_p4_selfing_homozygote),
    ("g12_pop_p4_assortative_mating", g12_pop_p4_assortative_mating),
    ("g12_pop_p4_lethal_recessive_selection", g12_pop_p4_lethal_recessive_selection),
]
