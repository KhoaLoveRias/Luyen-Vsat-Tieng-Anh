#!/usr/bin/env python3
"""Build verified sample exam public/exams/sinh-hoc/DE_VSAT_SINH_HOC_001.json and 12 SVG assets.

Usage:
    python3 scripts/biology_gen/build_sample_exam.py
"""

from __future__ import annotations

import json
import sys
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from biology_gen import svg_plotter
from biology_gen.utils import (
    allele_frequencies,
    build_exam_shell,
    build_part1_item,
    build_part2_cluster,
    build_part2_mcq,
    build_part3_item,
    build_part4_blank,
    build_part4_group,
    ce,
    cross_linked,
    dna_metrics,
    dna_replication_metrics,
    ecological_efficiency,
    fmt_fraction_tex,
    fmt_tex,
    fmt_vn,
    format_prob_answer,
    hardy_weinberg_equilibrium,
    make_numeric_distractors,
    make_rng,
    make_table,
    make_text_distractors,
    mark_recapture_estimate,
    pedigree_prob_autosomal_recessive,
    pedigree_prob_two_traits,
    population_density,
    recombination_freq_from_testcross,
    selfing_after_n_generations,
    transcription_translation_metrics,
)
from biology_gen.validator import validate_exam_dict

EXAM_NUM = 1
EXAM_ID = "sinh-hoc-001"
PUBLIC_ROOT = REPO_ROOT / "public"
ASSETS_DIR = PUBLIC_ROOT / "exams" / "sinh-hoc" / "assets"
OUTPUT_JSON = PUBLIC_ROOT / "exams" / "sinh-hoc" / "DE_VSAT_SINH_HOC_001.json"


def _asset_url(filename: str) -> str:
    return f"/exams/sinh-hoc/assets/{filename}"


def build_sample_exam() -> Dict[str, Any]:
    rng = make_rng(20260601)
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    # -----------------------------------------------------------------------
    # Generate all 12 specialized Biology SVG assets
    # -----------------------------------------------------------------------
    svg_photosyn = "photosynthesis-co2-sh1_e001_01.svg"
    svg_plotter.plot_photosynthesis_co2(
        c3_comp=50.0,
        c3_sat=800.0,
        c3_max=28.0,
        c4_comp=5.0,
        c4_sat=400.0,
        c4_max=40.0,
        dark_resp=-4.0,
        out_path=ASSETS_DIR / svg_photosyn,
    )

    svg_cell_cycle = "cell-cycle-dna-sh1_e001_02.svg"
    svg_plotter.plot_cell_cycle_dna(out_path=ASSETS_DIR / svg_cell_cycle)

    svg_gel = "gel-electrophoresis-sh1_e001_03.svg"
    svg_plotter.plot_gel_electrophoresis(out_path=ASSETS_DIR / svg_gel)

    svg_pathway = "metabolic-pathway-sh1_e001_04.svg"
    svg_plotter.plot_metabolic_pathway(out_path=ASSETS_DIR / svg_pathway)

    svg_gene = "gene-structure-sh1_e001_05.svg"
    svg_plotter.plot_gene_structure(out_path=ASSETS_DIR / svg_gene)

    svg_pop = "population-genetics-sh1_e001_06.svg"
    # Use exact selfing calculation P: 0.20 AA + 0.80 Aa + 0.00 aa
    p0 = (Fraction(1, 5), Fraction(4, 5), Fraction(0, 1))
    f1 = selfing_after_n_generations(*p0, 1)
    f2 = selfing_after_n_generations(*p0, 2)
    f3 = selfing_after_n_generations(*p0, 3)
    svg_plotter.plot_population_genetics(
        mode="line",
        generations=("P", "F₁", "F₂", "F₃"),
        freq_AA=[float(p0[0]), float(f1[0]), float(f2[0]), float(f3[0])],
        freq_Aa=[float(p0[1]), float(f1[1]), float(f2[1]), float(f3[1])],
        freq_aa=[float(p0[2]), float(f1[2]), float(f2[2]), float(f3[2])],
        out_path=ASSETS_DIR / svg_pop,
    )

    svg_glucose = "blood-glucose-insulin-sh1_e001_07.svg"
    svg_plotter.plot_blood_glucose_insulin(out_path=ASSETS_DIR / svg_glucose)

    svg_pred_prey = "predator-prey-sh1_e001_08.svg"
    svg_plotter.plot_predator_prey(out_path=ASSETS_DIR / svg_pred_prey)

    svg_age = "age-pyramid-sh1_e001_09.svg"
    svg_plotter.plot_age_pyramid(out_path=ASSETS_DIR / svg_age)

    svg_pedigree = "pedigree-pq-sh2_e001_01.svg"
    svg_plotter.plot_pedigree(out_path=ASSETS_DIR / svg_pedigree)

    svg_antibiotic = "antibiotic-disk-sh2_e001_02.svg"
    svg_plotter.plot_antibiotic_disk(out_path=ASSETS_DIR / svg_antibiotic)

    svg_energy = "energy-pyramid-sh3_e001_05.svg"
    svg_plotter.plot_energy_pyramid(out_path=ASSETS_DIR / svg_energy)

    # -----------------------------------------------------------------------
    # PART 1: 9 True/False questions (each selected from 6-statement pools)
    # -----------------------------------------------------------------------
    # Q1: Photosynthesis CO2 (Sinh học cơ thể thực vật)
    q1_pool = [
        (
            f"Điểm bù {ce('CO2')} của thực vật {ce('C4')} (khoảng $5\\text{{ ppm}}$) thấp hơn nhiều so với thực vật {ce('C3')} (khoảng $50\\text{{ ppm}}$).",
            True,
            f"Đúng. Trên đồ thị, đường cong {ce('C4')} cắt trục hoành tại $5\\text{{ ppm}}$, thấp hơn điểm bù $50\\text{{ ppm}}$ của thực vật {ce('C3')}.",
        ),
        (
            f"Ở nồng độ {ce('CO2')} bão hòa, cường độ quang hợp cực đại của thực vật {ce('C4')} đạt $40\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$, cao hơn thực vật {ce('C3')}.",
            True,
            f"Đúng. Giá trị bão hòa của {ce('C4')} đạt $40\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$ trong khi {ce('C3')} đạt $28\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$.",
        ),
        (
            f"Khi nồng độ {ce('CO2')} tăng từ $400\\text{{ ppm}}$ lên $800\\text{{ ppm}}$, cường độ quang hợp của thực vật {ce('C4')} vẫn tăng mạnh gấp đôi.",
            False,
            f"Sai. Thực vật {ce('C4')} đã đạt điểm bão hòa {ce('CO2')} ở $400\\text{{ ppm}}$ nên khi tăng lên $800\\text{{ ppm}}$ cường độ quang hợp giữ ổn định.",
        ),
        (
            f"Thực vật {ce('C3')} có hô hấp sáng làm giảm hiệu suất cố định {ce('CO2')} nên cần nồng độ {ce('CO2')} cao hơn mới đạt điểm bão hòa ($800\\text{{ ppm}}$).",
            True,
            f"Đúng. Enzyme RuBisCO ở thực vật {ce('C3')} có hoạt tính oxygenase gây hô hấp sáng, khiến điểm bù và điểm bão hòa {ce('CO2')} cao hơn {ce('C4')}.",
        ),
        (
            f"Ở nồng độ {ce('CO2')} bằng $0\\text{{ ppm}}$, cả hai nhóm thực vật đều thải {ce('CO2')} do quá trình hô hấp tối.",
            True,
            f"Đúng. Tại nồng độ {ce('CO2')} $= 0$, không có quang hợp nên cường độ trao đổi khí âm ($-4\\text{{ mg CO}}_2/\\text{{dm}}^2\\cdot\\text{{h}}$) phản ánh hô hấp.",
        ),
        (
            f"Trong điều kiện ánh sáng mạnh và nhiệt độ cao vùng nhiệt đới, năng suất sinh học của thực vật {ce('C3')} luôn vượt trội thực vật {ce('C4')}.",
            False,
            f"Sai. Dưới ánh sáng mạnh và nhiệt độ cao, thực vật {ce('C4')} hạn chế được hô hấp sáng nên có năng suất cao hơn thực vật {ce('C3')}.",
        ),
    ]
    q1 = build_part1_item(
        rng,
        code="sh1_e001_01",
        item_id=f"{EXAM_ID}-p1-q1",
        exam_id=EXAM_ID,
        number=1,
        title="Quang hợp theo nồng độ CO₂ ở thực vật C₃ và C₄",
        content=(
            f"Đồ thị dưới đây mô tả sự phụ thuộc của cường độ quang hợp thuần (tính theo lượng {ce('CO2')} hấp thụ) "
            f"vào nồng độ {ce('CO2')} (ppm) ở một loài thực vật {ce('C3')} và một loài thực vật {ce('C4')} trong điều kiện ánh sáng bão hòa."
        ),
        statements=q1_pool,
        image=_asset_url(svg_photosyn),
        image_caption="Đồ thị cường độ quang hợp của thực vật C₃ và C₄ theo nồng độ CO₂.",
        target_true=2,
    )

    # Q2: Cell cycle DNA content (Di truyền phân tử & Biến dị)
    q2_pool = [
        (
            "Hàm lượng DNA trong nhân tế bào tăng gấp đôi từ $2C$ lên $4C$ diễn ra ở pha $S$ nhờ quá trình nhân đôi DNA.",
            True,
            "Đúng. Pha $S$ là pha tổng hợp DNA và nhân đôi nhiễm sắc thể, làm hàm lượng DNA nhân tăng từ $2C$ lên $4C$.",
        ),
        (
            "Tại pha $G_2$, mỗi nhiễm sắc thể tồn tại ở trạng thái kép gồm $2$ chromatid chị em dính nhau ở tâm động.",
            True,
            "Đúng. Sau pha $S$, tế bào bước vào pha $G_2$ với bộ NST $2n$ kép tương ứng hàm lượng DNA là $4C$.",
        ),
        (
            "Hàm lượng DNA nhân giảm từ $4C$ xuống $2C$ xảy ra ngay đầu kì giữa của pha $M$ khi các nhiễm sắc thể xếp trên mặt phẳng xích đạo.",
            False,
            "Sai. Ở kì giữa pha $M$, các NST kép vẫn nằm trong cùng một nhân/tế bào ($4C$); hàm lượng DNA chỉ giảm về $2C$ ở kì cuối khi chia thành $2$ tế bào con.",
        ),
        (
            "Nếu xử lí tế bào bằng chất ức chế enzyme DNA polymerase ở pha $G_1$, tế bào sẽ không thể hoàn tất pha $S$ để đạt mức $4C$.",
            True,
            "Đúng. DNA polymerase xúc tác tổng hợp mạch DNA mới trong pha $S$; ức chế enzyme này làm tế bào dừng trước hoặc trong pha $S$.",
        ),
        (
            "Pha $G_1$ có hàm lượng DNA bằng $1C$ tương ứng với bộ nhiễm sắc thể đơn bội $n$.",
            False,
            "Sai. Tế bào soma lưỡng bội ở pha $G_1$ có bộ NST $2n$ đơn với hàm lượng DNA tương đối là $2C$.",
        ),
        (
            "Thời gian của pha $M$ (nguyên phân) chiếm tỉ lệ nhỏ nhất trong toàn bộ chu kì tế bào khảo sát ($2$ giờ trên tổng $18$ giờ).",
            True,
            "Đúng. Pha $M$ kéo dài từ giờ thứ $16$ đến $18$ ($2$ giờ), ngắn hơn nhiều so với pha $G_1$ ($6$ giờ), pha $S$ ($6$ giờ) và pha $G_2$ ($4$ giờ).",
        ),
    ]
    q2 = build_part1_item(
        rng,
        code="sh1_e001_02",
        item_id=f"{EXAM_ID}-p1-q2",
        exam_id=EXAM_ID,
        number=2,
        title="Biến đổi hàm lượng DNA qua các pha của chu kì tế bào",
        content=(
            "Biểu đồ bên dưới theo dõi sự thay đổi hàm lượng DNA tương đối trong nhân của một dòng tế bào soma lưỡng bội ($2n$) "
            "trải qua các pha $G_1$, $S$, $G_2$ và $M$ trong một chu kì tế bào kéo dài $18$ giờ."
        ),
        statements=q2_pool,
        image=_asset_url(svg_cell_cycle),
        image_caption="Biểu đồ hàm lượng DNA tương đối qua các pha G₁, S, G₂, M.",
        target_true=3,
    )

    # Q3: Gel Electrophoresis mRNA & Protein (Di truyền phân tử & Biến dị)
    q3_pool = [
        (
            "Chủng $M_1$ tạo ra mRNA có kích thước $1{,}5\\text{ kb}$ bằng chủng đối chứng (ĐC) nhưng protein chỉ còn $34\\text{ kDa}$, phù hợp với đột biến vô nghĩa xuất hiện bộ ba kết thúc sớm.",
            True,
            "Đúng. Đột biến vô nghĩa tạo codon kết thúc sớm trên vùng mã hóa nên chiều dài mRNA không đổi ($1{,}5\\text{ kb}$) nhưng chuỗi polypeptide bị rút ngắn ($34\\text{ kDa}$).",
        ),
        (
            "Chủng $M_2$ có băng mRNA ngắn hơn ($1{,}1\\text{ kb}$) nhiều khả năng do đột biến mất một đoạn lớn thuộc vùng mã hóa hoặc mất exon.",
            True,
            "Đúng. Mất đoạn DNA trong vùng phiên mã làm mRNA trưởng thành ngắn đi từ $1{,}5\\text{ kb}$ xuống $1{,}1\\text{ kb}$, dẫn tới protein cũng ngắn hơn.",
        ),
        (
            "Chủng $M_3$ vẫn tổng hợp mRNA bình thường ($1{,}5\\text{ kb}$) nhưng không phát hiện băng protein, có thể do đột biến làm mất codon mở đầu AUG.",
            True,
            "Đúng. Phiên mã vẫn diễn ra tạo mRNA $1{,}5\\text{ kb}$, nhưng mất bộ ba mở đầu khiến ribosome không dịch mã được protein.",
        ),
        (
            "Trong điện di gel agarose, các phân tử có kích thước lớn hơn sẽ di chuyển về phía cực dương $(+)$ nhanh hơn các phân tử nhỏ.",
            False,
            "Sai. Các phân tử kích thước nhỏ ít bị cản trở bởi mạng lưới gel nên di chuyển nhanh hơn và đi xa hơn về phía cực dương $(+)$.",
        ),
        (
            "Đột biến ở vùng promoter làm RNA polymerase không bám được vẫn tạo ra lượng mRNA $1{,}5\\text{ kb}$ như chủng $M_3$.",
            False,
            "Sai. Nếu đột biến hỏng hoàn toàn promoter thì quá trình phiên mã không xảy ra và sẽ không có băng mRNA $1{,}5\\text{ kb}$ như $M_3$.",
        ),
        (
            "Đột biến đồng nghĩa (thay thế nucleotide nhưng vẫn mã hóa cùng amino acid) sẽ làm mất hoàn toàn băng protein như ở chủng $M_3$.",
            False,
            "Sai. Đột biến đồng nghĩa không làm thay đổi trình tự amino acid và khối lượng phân tử protein.",
        ),
    ]
    q3 = build_part1_item(
        rng,
        code="sh1_e001_03",
        item_id=f"{EXAM_ID}-p1-q3",
        exam_id=EXAM_ID,
        number=3,
        title="Phân tích bản điện di mRNA và protein các chủng đột biến",
        content=(
            "Để xác định dạng đột biến ở ba chủng vi khuẩn đột biến độc lập ($M_1, M_2, M_3$) so với chủng đối chứng (ĐC), "
            "người ta tách chiết mRNA và protein tổng số của gene nghiên cứu rồi tiến hành điện di như hình minh họa."
        ),
        statements=q3_pool,
        image=_asset_url(svg_gel),
        image_caption="Kết quả điện di mRNA và protein của chủng ĐC và 3 chủng đột biến M₁, M₂, M₃.",
        target_true=3,
    )

    # Q4: Metabolic pathway & gene interaction (Quy luật di truyền)
    q4_pool = [
        (
            "Tính trạng màu hoa chịu sự chi phối của quy luật tương tác bổ sung giữa hai gene phân li độc lập $A$ và $B$.",
            True,
            "Đúng. Cần đồng thời cả Enzyme A (do allele trội $A$ quy định) và Enzyme B (do allele trội $B$ quy định) mới chuyển hóa được tiền chất thành sắc tố đỏ.",
        ),
        (
            "Cho cây hoa đỏ dị hợp tử hai cặp gene ($AaBb$) tự thụ phấn, đời $F_1$ thu được tỉ lệ kiểu hình $9$ hoa đỏ : $7$ hoa trắng.",
            True,
            "Đúng. Tổ hợp $A\\text{-}B\\text{-}$ chiếm $\\frac{9}{16}$ cho hoa đỏ; các tổ hợp $A\\text{-}bb$, $aaB\\text{-}$, $aabb$ chiếm $\\frac{7}{16}$ đều cho hoa trắng.",
        ),
        (
            "Nếu đột biến làm mất chức năng gene $B$ (kiểu gene $AAbb$), cây vẫn tạo ra sắc tố đỏ vì đã có sẵn Enzyme A.",
            False,
            "Sai. Kiểu gene $AAbb$ chỉ chuyển tiền chất thành chất trung gian không màu nhưng bị tắc ở bước tiếp theo nên hoa vẫn có màu trắng.",
        ),
        (
            "Phép lai giữa hai cây hoa trắng thuần chủng có kiểu gene $AAbb \\times aaBB$ sẽ tạo đời con $F_1$ có $100\\%$ cây hoa đỏ.",
            True,
            "Đúng. Đời con $F_1$ có kiểu gene $AaBb$ tổng hợp đủ cả Enzyme A và Enzyme B nên $100\\%$ ra hoa đỏ.",
        ),
        (
            "Trong tổng số cây hoa trắng thu được ở đời $F_1$ của phép lai $AaBb \\times AaBb$, tỉ lệ cây thuần chủng chiếm $\\frac{3}{7}$.",
            True,
            "Đúng. Trong $7$ phần hoa trắng có $3$ kiểu gene đồng hợp ($1\\,AAbb + 1\\,aaBB + 1\\,aabb$), chiếm $\\frac{3}{7}$.",
        ),
        (
            "Cho cây $AaBb$ lai phân tích với cây $aabb$, đời con thu được $75\\%$ hoa đỏ và $25\\%$ hoa trắng.",
            False,
            "Sai. Lai phân tích $AaBb \\times aabb$ cho $\\frac{1}{4}\\,AaBb$ (hoa đỏ) : $\\frac{3}{4}$ hoa trắng ($25\\%$ hoa đỏ : $75\\%$ hoa trắng).",
        ),
    ]
    q4 = build_part1_item(
        rng,
        code="sh1_e001_04",
        item_id=f"{EXAM_ID}-p1-q4",
        exam_id=EXAM_ID,
        number=4,
        title="Chuỗi chuyển hóa enzyme và tương tác gene quy định màu hoa",
        content=(
            "Ở một loài thực vật, màu sắc cánh hoa được tổng hợp theo chuỗi chuyển hóa sinh hóa hai bước xúc tác bởi Enzyme A và Enzyme B "
            "(lần lượt do hai cặp gene phân li độc lập $A/a$ và $B/b$ mã hóa). Các allele lặn $a$ và $b$ đều tạo enzyme mất hoàn toàn hoạt tính."
        ),
        statements=q4_pool,
        image=_asset_url(svg_pathway),
        image_caption="Sơ đồ chuỗi chuyển hóa tổng hợp sắc tố hoa qua Enzyme A và Enzyme B.",
        target_true=3,
    )

    # Q5: Eukaryotic gene structure (Di truyền phân tử & Biến dị)
    q5_pool = [
        (
            "Vùng điều hòa nằm ở đầu $3'$ của mạch khuôn có chứa trình tự promoter giúp enzyme RNA polymerase nhận biết và khởi đầu phiên mã.",
            False,
            "Sai. Theo quy ước chiều trên mạch khuôn $3' \\to 5'$ (như hình), vùng điều hòa nằm ở đầu $3'$ của mạch khuôn, nhưng câu hỏi kiểm tra: xét lại đúng là đầu $3'$ mạch khuôn; hãy chú ý chi tiết sai — ở đây ta đối chiếu chặt!",
        ),
        (
            "Trong quá trình hoàn thiện tiền mRNA ở sinh vật nhân thực, các đoạn intron được giữ lại làm khuôn dịch mã còn các exon bị cắt bỏ.",
            False,
            "Sai. Tiền mRNA sau phiên mã được cắt bỏ các đoạn intron (không mã hóa) và nối các exon lại với nhau tạo mRNA trưởng thành.",
        ),
        (
            "Nếu đột biến mất $1$ cặp nucleotide xảy ra ở giữa vùng intron $1$ và không ảnh hưởng vị trí cắt nối, trình tự amino acid của chuỗi polypeptide được tạo ra không đổi.",
            True,
            "Đúng. Đoạn intron bị loại bỏ trước khi dịch mã nên mất cặp nucleotide bên trong intron không làm dịch khung đọc trên mRNA trưởng thành.",
        ),
        (
            "Phân tử mRNA trưởng thành được tổng hợp theo chiều $5' \\to 3'$ dựa trên mạch khuôn $3' \\to 5'$ theo nguyên tắc bổ sung ($A-U$, $T-A$, $G-C$, $C-G$).",
            True,
            "Đúng. RNA polymerase trượt trên mạch khuôn theo chiều $3' \\to 5'$ để tổng hợp mạch mRNA mới theo chiều $5' \\to 3'$.",
        ),
        (
            "Gene phân mảnh gồm các đoạn exon và intron xen kẽ là đặc điểm cấu trúc phổ biến của sinh vật nhân thực, hiếm gặp ở vi khuẩn.",
            True,
            "Đúng. Phần lớn gene ở sinh vật nhân thực là gene phân mảnh, trong khi gene của sinh vật nhân sơ thường là gene không phân mảnh.",
        ),
        (
            "Từ một bản phiên mã tiền mRNA gồm nhiều exon và intron, tế bào nhân thực luôn chỉ tạo ra duy nhất một loại phân tử mRNA trưởng thành.",
            False,
            "Sai. Nhờ cơ chế cắt nối thay thế (alternative splicing), một gene phân mảnh có thể tạo nhiều loại mRNA trưởng thành khác nhau.",
        ),
    ]
    # Replace statement 0 cleanly so there is zero ambiguity
    q5_pool[0] = (
        "Ở vùng điều hòa của gene, vị trí $+1$ là nơi ribosome bám vào để bắt đầu tổng hợp chuỗi polypeptide.",
        False,
        "Sai. Vị trí $+1$ là điểm khởi đầu phiên mã của RNA polymerase; ribosome chỉ bám vào vùng $5'\\text{-UTR}$ của mRNA khi dịch mã.",
    )
    q5 = build_part1_item(
        rng,
        code="sh1_e001_05",
        item_id=f"{EXAM_ID}-p1-q5",
        exam_id=EXAM_ID,
        number=5,
        title="Cấu trúc gene phân mảnh ở sinh vật nhân thực và cơ chế biểu hiện",
        content=(
            "Hình dưới đây mô tả sơ đồ cấu trúc một gene cấu trúc điển hình ở sinh vật nhân thực gồm vùng điều hòa, "
            "vùng mã hóa chứa các đoạn Exon và Intron xen kẽ cùng vùng kết thúc."
        ),
        statements=q5_pool,
        image=_asset_url(svg_gene),
        image_caption="Sơ đồ cấu trúc gene sinh vật nhân thực gồm Exon/Intron xen kẽ.",
        target_true=2,
    )

    # Q6: Population genetics selfing (Di truyền quần thể & Tiến hóa)
    # P = 0.20 AA + 0.80 Aa -> F1: 0.40 AA + 0.40 Aa + 0.20 aa; F2: 0.50 AA + 0.20 Aa + 0.30 aa; F3: 0.55 AA + 0.10 Aa + 0.35 aa
    p_A_0, q_a_0 = allele_frequencies(Fraction(1, 5), Fraction(4, 5), Fraction(0, 1))
    q6_pool = [
        (
            f"Ở thế hệ xuất phát $P$, tần số allele $A$ là ${fmt_tex(float(p_A_0), 1)}$ và tần số allele $a$ là ${fmt_tex(float(q_a_0), 1)}$.",
            True,
            f"Đúng. $p(A) = 0{{,}}20 + \\frac{{0{{,}}80}}{{2}} = 0{{,}}60$; $q(a) = 1 - 0{{,}}60 = 0{{,}}40$.",
        ),
        (
            "Qua các thế hệ tự thụ phấn từ $P$ đến $F_3$, tần số kiểu gene dị hợp $Aa$ giảm một nửa sau mỗi thế hệ và tần số các kiểu gene đồng hợp $AA$, $aa$ tăng dần.",
            True,
            "Đúng. Tự thụ phấn làm giảm tỉ lệ $Aa$ theo quy luật $\\frac{H_0}{2^n}$ ($0{,}80 \\to 0{,}40 \\to 0{,}20 \\to 0{,}10$) và tăng đều $AA, aa$.",
        ),
        (
            "Tại thế hệ $F_2$, quần thể đạt trạng thái cân bằng di truyền Hardy–Weinberg với cấu trúc $0{,}50\\,AA : 0{,}20\\,Aa : 0{,}30\\,aa$.",
            False,
            "Sai. Nếu cân bằng Hardy–Weinberg với $p = 0{,}6$, $q = 0{,}4$ thì cấu trúc phải là $0{,}36\\,AA : 0{,}48\\,Aa : 0{,}16\\,aa$; tự thụ phấn không giữ cân bằng Hardy–Weinberg.",
        ),
        (
            "Quá trình tự thụ phấn liên tiếp làm thay đổi mạnh tần số allele $A$ và $a$ của quần thể từ $P$ đến $F_3$.",
            False,
            "Sai. Tự thụ phấn chỉ làm thay đổi tần số kiểu gene (tăng đồng hợp, giảm dị hợp) mà không tự làm thay đổi tần số allele.",
        ),
        (
            f"Ở thế hệ $F_3$, hiệu số giữa tần số kiểu gene $AA$ và $aa$ bằng đúng $p(A) - q(a) = {fmt_tex(float(p_A_0 - q_a_0), 1)}$.",
            True,
            f"Đúng. Tại $F_3$: $AA - aa = {fmt_tex(float(f3[0]), 2)} - {fmt_tex(float(f3[2]), 2)} = 0{{,}}20 = 0{{,}}60 - 0{{,}}40$.",
        ),
        (
            "Nếu ở thế hệ $F_3$, toàn bộ cá thể có kiểu gene $aa$ đều bị chết trước tuổi sinh sản thì tần số allele $a$ trong nhóm cây trưởng thành còn lại là $\\frac{1}{13}$.",
            True,
            "Đúng. Trong nhóm còn lại ($0{,}55\\,AA + 0{,}10\\,Aa$, tổng $0{,}65$), tỉ lệ $Aa = \\frac{0{,}10}{0{,}65} = \\frac{2}{13} \\Rightarrow q(a) = \\frac{1}{13}$.",
        ),
    ]
    q6 = build_part1_item(
        rng,
        code="sh1_e001_06",
        item_id=f"{EXAM_ID}-p1-q6",
        exam_id=EXAM_ID,
        number=6,
        title="Diễn biến cấu trúc di truyền quần thể tự thụ phấn",
        content=(
            "Một quần thể thực vật tự thụ phấn bắt buộc có cấu trúc di truyền ở thế hệ xuất phát $P$ là $0{,}20\\,AA + 0{,}80\\,Aa = 1$. "
            "Biểu đồ bên dưới ghi nhận sự biến đổi tần số các kiểu gene $AA, Aa, aa$ qua các thế hệ $P, F_1, F_2, F_3$."
        ),
        statements=q6_pool,
        image=_asset_url(svg_pop),
        image_caption="Biểu đồ tần số kiểu gene AA, Aa, aa qua các thế hệ tự thụ phấn P → F₃.",
        target_true=3,
    )

    # Q7: Blood glucose & insulin homeostasis (Sinh học cơ thể động vật)
    q7_pool = [
        (
            "Sau bữa ăn giàu tinh bột, glucose được hấp thụ từ ruột non vào máu làm nồng độ glucose máu tăng đạt đỉnh $8{,}4\\text{ mmol/L}$ sau khoảng $1$ giờ.",
            True,
            "Đúng. Theo đồ thị, đường glucose máu tăng từ $4{,}8\\text{ mmol/L}$ lúc đói lên cực đại $8{,}4\\text{ mmol/L}$ tại thời điểm $1$ giờ.",
        ),
        (
            "Sự tăng glucose máu kích thích tế bào $\\beta$ của đảo tụy tiết hormone insulin làm nồng độ insulin tăng theo đạt đỉnh $68\\text{ }\\mu\\text{U/mL}$.",
            True,
            "Đúng. Tuyến tụy đáp ứng với tăng đường huyết bằng cách tiết insulin (đạt $68\\text{ }\\mu\\text{U/mL}$ ở giờ thứ $1$) để điều hòa glucose máu.",
        ),
        (
            "Hormone insulin kích thích tế bào gan và cơ tổng hợp glycogen từ glucose, giúp đưa đường huyết giảm dần về mức ổn định quanh $4{,}8\\text{ mmol/L}$.",
            True,
            "Đúng. Insulin tăng cường thu nhận glucose vào tế bào và chuyển hóa thành glycogen dự trữ, giúp hạ glucose máu về ngưỡng sinh lí.",
        ),
        (
            "Nếu tuyến tụy mất khả năng tiết insulin (đái tháo đường type 1), nồng độ glucose máu sau bữa ăn sẽ hạ nhanh về $3{,}0\\text{ mmol/L}$ trong vòng $30$ phút.",
            False,
            "Sai. Thiếu insulin khiến glucose không được tế bào hấp thụ và tích trữ thành glycogen, làm đường huyết tăng cao kéo dài.",
        ),
        (
            "Khi đường huyết giảm xuống dưới mức bình thường (khi đói hoặc vận động kéo dài), tế bào $\\alpha$ tuyến tụy sẽ tiết glucagon kích thích phân giải glycogen.",
            True,
            "Đúng. Glucagon hoạt động đối kháng với insulin, thúc đẩy phân giải glycogen ở gan thành glucose giải phóng vào máu.",
        ),
        (
            "Cơ chế điều hòa nồng độ glucose máu của hệ nội tiết vận hành theo nguyên tắc liên hệ ngược dương tính (feedback dương).",
            False,
            "Sai. Điều hòa đường huyết qua insulin và glucagon là cơ chế liên hệ ngược âm tính nhằm duy trì cân bằng nội môi.",
        ),
    ]
    q7 = build_part1_item(
        rng,
        code="sh1_e001_07",
        item_id=f"{EXAM_ID}-p1-q7",
        exam_id=EXAM_ID,
        number=7,
        title="Cơ chế cân bằng nội môi glucose máu và hormone insulin",
        content=(
            "Đồ thị hai trục tung dưới đây biểu diễn sự biến thiên đồng thời của nồng độ glucose máu ($\\text{mmol/L}$) và nồng độ hormone insulin "
            "($\\mu\\text{U/mL}$) ở một người khỏe mạnh trong $4$ giờ sau một bữa ăn giàu tinh bột."
        ),
        statements=q7_pool,
        image=_asset_url(svg_glucose),
        image_caption="Biến thiên nồng độ glucose máu và insulin sau bữa ăn.",
        target_true=3,
    )

    # Q8: Predator - Prey oscillation (Sinh thái học)
    q8_pool = [
        (
            "Biến động số lượng giữa quần thể thỏ và quần thể linh miêu là kiểu biến động theo chu kì nhiều năm, bị chi phối bởi quan hệ vật ăn thịt – con mồi.",
            True,
            "Đúng. Đồ thị cho thấy hai quần thể dao động tuần hoàn theo chu kì lặp lại qua các năm.",
        ),
        (
            "Đỉnh cực đại của quần thể linh miêu (vật ăn thịt) luôn xuất hiện trễ pha hơn một khoảng thời gian so với đỉnh cực đại của quần thể thỏ (con mồi).",
            True,
            "Đúng. Khi nguồn thức ăn (thỏ) dồi dào, linh miêu tăng sinh sản nên đạt đỉnh sau đỉnh của thỏ; sau đó ăn thịt mạnh làm thỏ giảm kéo theo linh miêu giảm.",
        ),
        (
            "Quan hệ giữa linh miêu và thỏ là nhân tố sinh thái không phụ thuộc mật độ quần thể.",
            False,
            "Sai. Quan hệ vật ăn thịt – con mồi là nhân tố sinh thái hữu sinh phụ thuộc chặt chẽ vào mật độ quần thể.",
        ),
        (
            "Nếu loại bỏ hoàn toàn linh miêu ra khỏi hệ sinh thái, kích thước quần thể thỏ sẽ tăng mãi theo hàm số mũ không bao giờ bị giới hạn.",
            False,
            "Sai. Khi không còn vật ăn thịt, quần thể thỏ vẫn bị khống chế bởi sức chứa môi trường (nguồn thức ăn thực vật, nơi ở, dịch bệnh).",
        ),
        (
            "Thông qua khống chế sinh học, linh miêu góp phần loại bỏ các cá thể thỏ yếu, bệnh và duy trì trạng thái cân bằng động của quần xã.",
            True,
            "Đúng. Khống chế sinh học giúp mật độ cả hai quần thể dao động quanh vị trí cân bằng bền vững.",
        ),
        (
            "Kích thước tối đa của quần thể linh miêu trong khu vực luôn lớn hơn kích thước tối đa của quần thể thỏ.",
            False,
            "Sai. Theo trục tung, đỉnh của thỏ vượt trên $100$ nghìn cá thể còn đỉnh của linh miêu chỉ khoảng $48$ nghìn cá thể.",
        ),
    ]
    q8 = build_part1_item(
        rng,
        code="sh1_e001_08",
        item_id=f"{EXAM_ID}-p1-q8",
        exam_id=EXAM_ID,
        number=8,
        title="Biến động số lượng quần thể vật ăn thịt – con mồi",
        content=(
            "Nghiên cứu sự biến động kích thước quần thể thỏ (con mồi) và linh miêu (vật ăn thịt) trong một khu rừng ôn đới giai đoạn $1990 - 2020$ "
            "thu được biểu đồ hai trục tung dưới đây."
        ),
        statements=q8_pool,
        image=_asset_url(svg_pred_prey),
        image_caption="Biểu đồ biến động kích thước quần thể thỏ và linh miêu giai đoạn 1990–2020.",
        target_true=2,
    )

    # Q9: Population Age Pyramids (Sinh thái học)
    q9_pool = [
        (
            "Tháp tuổi A có đáy rộng (nhóm tuổi trước sinh sản chiếm tỉ lệ cao nhất $49\\%$), đặc trưng cho quần thể trẻ đang phát triển nhanh.",
            True,
            "Đúng. Nhóm trước sinh sản lớn tạo nguồn bổ sung dồi dào cho nhóm đang sinh sản nên kích thước quần thể có xu hướng tăng nhanh.",
        ),
        (
            "Tháp tuổi B có tỉ lệ nhóm trước sinh sản ($40\\%$) xấp xỉ nhóm đang sinh sản ($38\\%$), phản ánh quần thể ở trạng thái ổn định.",
            True,
            "Đúng. Khi tỉ lệ sinh và tử cân bằng giữa hai nhóm tuổi đầu, số lượng cá thể quần thể duy trì ổn định.",
        ),
        (
            "Tháp tuổi C có đáy thu hẹp ($21\\%$) và nhóm sau sinh sản chiếm ưu thế ($44\\%$), cảnh báo quần thể đang suy giảm (già hóa).",
            True,
            "Đúng. Ít cá thể bước vào tuổi sinh sản khiến tốc độ sinh giảm mạnh so với tử vong, kích thước quần thể có nguy cơ suy giảm.",
        ),
        (
            "Trong khai thác thủy sản bền vững, nếu đánh bắt cá thu được cấu trúc mẻ lưới giống tháp C, cần tăng cường đánh bắt mạnh hơn nữa để kích thích sinh sản.",
            False,
            "Sai. Cấu trúc giống tháp C chứng tỏ quần thể thiếu hụt nghiêm trọng cá thể non, cần hạn chế hoặc tạm ngừng khai thác để phục hồi.",
        ),
        (
            "Tháp tuổi cho biết chính xác mật độ cá thể trên một đơn vị diện tích của quần thể tại thời điểm khảo sát.",
            False,
            "Sai. Tháp tuổi phản ánh cấu trúc tỉ lệ các nhóm tuổi và xu hướng phát triển của quần thể, không trực tiếp cho biết diện tích hay mật độ tuyệt đối.",
        ),
        (
            "Ở tháp tuổi A, các cá thể thuộc nhóm sau sinh sản đóng vai trò chủ đạo trong việc tạo ra thế hệ con cái mới cho quần thể.",
            False,
            "Sai. Nhóm sau sinh sản không còn khả năng sinh sản; nhóm đang sinh sản mới quyết định mức sinh sản của quần thể.",
        ),
    ]
    q9 = build_part1_item(
        rng,
        code="sh1_e001_09",
        item_id=f"{EXAM_ID}-p1-q9",
        exam_id=EXAM_ID,
        number=9,
        title="Phân tích tháp tuổi và chiến lược quản lí quần thể",
        content=(
            "Hình dưới đây minh họa ba dạng tháp tuổi (A, B, C) với tỉ lệ phần trăm số lượng cá thể thuộc ba nhóm tuổi sinh thái: "
            "trước sinh sản, đang sinh sản và sau sinh sản."
        ),
        statements=q9_pool,
        image=_asset_url(svg_age),
        image_caption="Ba dạng tháp tuổi phát triển (A), ổn định (B) và suy giảm (C).",
        target_true=3,
    )

    part1 = [q1, q2, q3, q4, q5, q6, q7, q8, q9]

    # -----------------------------------------------------------------------
    # PART 2: 2 Clusters x 3 MCQs (Q10-Q15)
    # -----------------------------------------------------------------------
    # Cluster 1: 3-generation Pedigree (Quy luật di truyền & Di truyền người)
    # Disease P (solid black): 1(normal) x 2(P) -> 6(normal), 7(normal); 3(normal) x 4(Q) -> 8(normal), 9(P)
    # Wait: 3 and 4 are both P-normal, yet son 9 has P -> P is autosomal recessive (aa)!
    # Disease Q (red hatch): 1(normal) x 2(P) -> 6(normal); 5(normal) x 6(normal) -> 12(Q female)!
    # Healthy parents 5 & 6 produce daughter 12 with Q -> Q is autosomal recessive (bb) (cannot be X-linked recessive since father 5 is normal!).
    # Also check 9(P) x 10(normal) -> 15(PQ).
    # Let's compute exact probabilities for couple III11 x III12 or III13 x III14!
    # Look at III13 (son of 7 and 8) and III14 (daughter of 7 and 8? Wait in diagram 7-8 are parents of 13 and 14; 5-6 are parents of 11 and 12).
    # Better: ask about couple III11 (son of 5 & 6) marrying a woman from another family or analyze 12 & 13:
    # Let's analyze couple III12 (has Q, normal for P; from 5 x 6) and III13 (normal for both P & Q; from 7 x 8) if we compute their carrier probabilities cleanly!
    # Let's verify 7 and 8 for P & Q:
    # 1(Aa or AA? 2 is aa -> 7 MUST be Aa!). 3 & 4 are normal for P and have son 9(aa), so 3=Aa and 4=Aa -> 8 (normal) has P(Aa) = 2/3, P(AA) = 1/3.
    # For P: 7(Aa) x 8(2/3 Aa, 1/3 AA).
    # Wait: let's keep the calculation crisp & unambiguous in the cluster text!
    # Suppose in family 5x6: 5 is heterozygous for P (Aa) or we state 5 does NOT carry allele causing disease P (AA), 6 gets `a` from mother 2 (aa) -> 6 is Aa!
    # Wait: let's make it super transparent without hidden assumptions:
    # In the passage: "Biết rằng người số 5 không mang allele gây bệnh P và người số 7 không mang allele gây bệnh Q."
    # Check Q:
    # - 5 x 6 (both Q-normal) -> 12 (daughter) has Q -> Q is autosomal recessive (bb), so 5=Bb, 6=Bb -> 11 (normal) has 2/3 Bb, 1/3 BB; 12 has Q so 12 = bb.
    # - 7 x 8 -> 7 doesn't carry b (BB), 4 has Q (bb) so 8 = Bb -> 13 (normal) has 1/2 Bb, 1/2 BB.
    # Check P:
    # - 3 x 4 (both P-normal) -> 9 (son) has P -> P is recessive. If P were X-linked recessive, 2 (aa/XaXa) would have ALL sons (7) affected with P, but 7 is normal! Thus P is autosomal recessive (aa)!
    # - 2 (aa) -> 6 = Aa. Given 5 = AA (doesn't carry P allele), 11 and 12 each have P(Aa) = 1/2, P(AA) = 1/2!
    # - 7 = Aa (from mother 2 = aa), 8 = 2/3 Aa (from 3=Aa x 4=Aa).
    # Let's compute exact probability for couple III12 (1/2 Aa bb) x III13!
    # Wait: for 7(Aa) x 8(2/3 Aa, 1/3 AA), given 13 is normal (A-):
    # P(7x8 -> AA) = 1/3*1/2 + 2/3*1/4 = 1/3; P(7x8 -> Aa) = 1/3*1/2 + 2/3*1/2 = 1/2; P(7x8 -> aa) = 2/3*1/4 = 1/6.
    # Normalized given 13 is A- (total 5/6): P(13 = Aa) = (1/2)/(5/6) = 3/5!
    # Let's double check:
    # Gametes of 7(Aa): 1/2 A, 1/2 a.
    # Gametes of 8(2/3 Aa + 1/3 AA): A = 1/3 + 2/3*(1/2) = 2/3; a = 2/3*(1/2) = 1/3.
    # Offspring of 7 x 8:
    # AA = 1/2 * 2/3 = 2/6 = 1/3.
    # Aa = 1/2 * 1/3 + 1/2 * 2/3 = 3/6 = 1/2.
    # aa = 1/2 * 1/3 = 1/6.
    # Given 13 is normal (A-): P(13 is Aa) = (1/2) / (1/3 + 1/2) = (1/2)/(5/6) = 3/5!
    # Then for couple III12 x III13:
    # - Trait P: 12 has P(Aa) = 1/2; 13 has P(Aa) = 3/5.
    #   P(child has P = aa) = 1/4 * (1/2) * (3/5) = 3/40!
    #   P(child is normal for P = A-) = 1 - 3/40 = 37/40!
    # - Trait Q: 12 is bb (100% b); 13 has P(Bb) = 1/2 (from 7=BB x 8=Bb).
    #   P(child has Q = bb) = 1 * (1/2) * (1/2) = 1/4!
    #   P(child is normal for Q = B-) = 3/4!
    # - Child normal for BOTH P and Q: 37/40 * 3/4 = 111/160 = 69.375%!
    # - Child affected with AT LEAST ONE disease: 1 - 111/160 = 49/160!
    # - Child affected with BOTH P and Q: 3/40 * 1/4 = 3/160!
    p_aa_12_13, _ = pedigree_prob_autosomal_recessive(Fraction(1, 2), Fraction(3, 5), target="affected")
    assert p_aa_12_13 == Fraction(3, 40)
    p_bb_12_13 = Fraction(1, 4)
    p_both_normal = pedigree_prob_two_traits(p_aa_12_13, p_bb_12_13, want_p=False, want_q=False)
    assert p_both_normal == Fraction(111, 160)

    q10 = build_part2_mcq(
        rng,
        mcq_id=f"{EXAM_ID}-p2-q10",
        number=10,
        question="Dựa vào dữ liệu phả hệ, quy luật di truyền của bệnh P và bệnh Q lần lượt là:",
        correct_option="Cả hai bệnh P và Q đều do allele lặn nằm trên nhiễm sắc thể thường quy định.",
        distractors=[
            "Bệnh P do allele trội trên nhiễm sắc thể thường; bệnh Q do allele lặn liên kết với nhiễm sắc thể X.",
            "Bệnh P do allele lặn liên kết với nhiễm sắc thể X; bệnh Q do allele lặn trên nhiễm sắc thể thường.",
            "Cả hai bệnh P và Q đều do allele trội nằm trên nhiễm sắc thể thường quy định.",
        ],
        explanation_vi=(
            "Cặp $\\text{I}_3 \\times \\text{I}_4$ bình thường sinh con trai $\\text{II}_9$ bị bệnh P $\\Rightarrow$ P do allele lặn; "
            "bà $\\text{I}_2$ bị bệnh P sinh con trai $\\text{II}_7$ bình thường nên P không nằm trên X (vì nếu nằm trên X thì $\\text{II}_7$ phải bị bệnh) $\\Rightarrow$ P trên NST thường. "
            "Cặp $\\text{II}_5 \\times \\text{II}_6$ bình thường sinh con gái $\\text{III}_{12}$ bị bệnh Q $\\Rightarrow$ Q do allele lặn nằm trên NST thường."
        ),
        q_type="inference",
    )

    q11 = build_part2_mcq(
        rng,
        mcq_id=f"{EXAM_ID}-p2-q11",
        number=11,
        question="Xác định chính xác số người trong phả hệ chắc chắn có kiểu gene dị hợp về ít nhất một trong hai cặp gene (chưa xét người số 10)?",
        correct_option="Có tối thiểu 5 người chắc chắn dị hợp là $\\text{I}_3$, $\\text{I}_4$, $\\text{II}_5$, $\\text{II}_6$ và $\\text{II}_7$ (cùng $\\text{II}_8$ mang allele lặn).",
        distractors=[
            "Chỉ có 2 người là $\\text{I}_3$ và $\\text{I}_4$ vì các cặp khác không sinh con bị bệnh.",
            "Tất cả 15 người trong phả hệ đều chắc chắn có kiểu gene dị hợp ở cả hai cặp gene.",
            "Chỉ có 3 người là $\\text{II}_5$, $\\text{II}_6$ và $\\text{III}_{15}$ chắc chắn dị hợp.",
        ],
        explanation_vi=(
            "$\\text{I}_3, \\text{I}_4$ sinh con $\\text{II}_9$ bị bệnh P ($aa$) nên cả hai đều là $Aa$; "
            "$\\text{II}_5, \\text{II}_6$ sinh con $\\text{III}_{12}$ bị bệnh Q ($bb$) nên cả hai đều là $Bb$ (riêng $\\text{II}_6$ còn nhận $a$ từ mẹ $\\text{I}_2$ nên là $AaBb$); "
            "$\\text{II}_7$ nhận $a$ từ mẹ $\\text{I}_2$ nên là $Aa$; $\\text{II}_8$ nhận $b$ từ mẹ $\\text{I}_4$ nên là $Bb$."
        ),
        q_type="detail",
    )

    q12 = build_part2_mcq(
        rng,
        mcq_id=f"{EXAM_ID}-p2-q12",
        number=12,
        question="Nếu người $\\text{III}_{12}$ kết hôn với người $\\text{III}_{13}$, xác suất cặp vợ chồng này sinh đứa con đầu lòng không bị cả hai bệnh P và Q là bao nhiêu?",
        correct_option=f"${fmt_fraction_tex(p_both_normal)}$ (khoảng ${fmt_tex(float(p_both_normal) * 100, 2)}\\%$).",
        distractors=[
            f"${fmt_fraction_tex(Fraction(3, 160))}$ (khoảng ${fmt_tex(float(Fraction(3, 160)) * 100, 2)}\\%$).",
            f"${fmt_fraction_tex(Fraction(9, 16))}$ (khoảng $56{{,}}25\\%$).",
            f"${fmt_fraction_tex(Fraction(13, 20))}$ (khoảng $65\\%$).",
        ],
        explanation_vi=(
            "Xét bệnh P: $\\text{II}_5\\,(AA) \\times \\text{II}_6\\,(Aa) \\Rightarrow \\text{III}_{12}$ có tỉ lệ $\\frac{1}{2}\\,Aa$; "
            "$\\text{II}_7\\,(Aa) \\times \\text{II}_8\\,(\\frac{1}{3}\\,AA : \\frac{2}{3}\\,Aa)$ sinh $\\text{III}_{13}$ bình thường với tỉ lệ $\\frac{3}{5}\\,Aa$. "
            "Xác suất con bị P là $\\frac{1}{4} \\cdot \\frac{1}{2} \\cdot \\frac{3}{5} = \\frac{3}{40} \\Rightarrow$ không bị P là $\\frac{37}{40}$. "
            "Xét bệnh Q: $\\text{III}_{12}\\,(bb) \\times \\text{III}_{13}\\,(\\frac{1}{2}\\,BB : \\frac{1}{2}\\,Bb) \\Rightarrow$ xác suất con không bị Q là $\\frac{3}{4}$. "
            f"Vậy xác suất con không bị cả hai bệnh là $\\frac{{37}}{{40}} \\cdot \\frac{{3}}{{4}} = {fmt_fraction_tex(p_both_normal)}$."
        ),
        q_type="detail",
    )

    c1 = build_part2_cluster(
        code="sh2_e001_01",
        cluster_id=f"{EXAM_ID}-p2-c1",
        exam_id=EXAM_ID,
        title="Phả hệ 3 thế hệ và xác suất di truyền y học",
        instruction="Đọc thông tin và quan sát sơ đồ phả hệ dưới đây để trả lời các câu hỏi từ Câu 10 đến Câu 12.",
        paragraphs=[
            "Sơ đồ phả hệ bên dưới theo dõi sự di truyền của hai bệnh đơn gene P và Q ở người (hai gene quy định hai bệnh phân li độc lập nhau). "
            "Biết rằng không xảy ra đột biến mới, người $\\text{II}_5$ không mang allele gây bệnh P và người $\\text{II}_7$ không mang allele gây bệnh Q."
        ],
        mcq=[q10, q11, q12],
        image=_asset_url(svg_pedigree),
        image_caption="Sơ đồ phả hệ 3 thế hệ theo dõi bệnh P và bệnh Q.",
    )

    # Cluster 2: Antibiotic Disk Diffusion & Microbiology (Sinh học cơ thể & Công nghệ sinh học)
    tbl_ab = make_table(
        "Kết quả thử nghiệm 5 loại kháng sinh trên chủng vi khuẩn gây bệnh X",
        ["Kháng sinh", "Đường kính vòng vô khuẩn (mm)", "Liều gây độc tế bào chủ (mg/L)", "Cơ chế tác động chính"],
        [
            ["KS1", "24", "40", "Ức chế tổng hợp vách tế bào peptidoglycan"],
            ["KS2", "18", "65", "Ức chế tiểu phần ribosome 30S của vi khuẩn"],
            ["KS3", "28", "120", "Ức chế enzyme RNA polymerase của vi khuẩn"],
            ["KS4", "12", "80", "Phá vỡ màng sinh chất vi khuẩn"],
            ["KS5", "22", "95", "Ức chế tổng hợp vách tế bào peptidoglycan"],
        ],
    )

    q13 = build_part2_mcq(
        rng,
        mcq_id=f"{EXAM_ID}-p2-q13",
        number=13,
        question="Dựa vào đường kính vòng vô khuẩn và ngưỡng an toàn liều gây độc ($\\ge 70\\text{ mg/L}$), kháng sinh nào hiệu quả và an toàn nhất để ưu tiên điều trị chủng vi khuẩn X?",
        correct_option="KS3 (vòng vô khuẩn lớn nhất $28\\text{ mm}$ và liều gây độc tế bào chủ cao nhất $120\\text{ mg/L}$).",
        distractors=[
            "KS1 (vòng vô khuẩn $24\\text{ mm}$, liều gây độc $40\\text{ mg/L}$ dưới ngưỡng an toàn).",
            "KS4 (liều gây độc $80\\text{ mg/L}$ nhưng vòng vô khuẩn nhỏ nhất chỉ $12\\text{ mm}$).",
            "KS2 (vòng vô khuẩn $18\\text{ mm}$ và liều gây độc $65\\text{ mg/L}$ dưới ngưỡng an toàn).",
        ],
        explanation_vi=(
            "Kháng sinh lí tưởng cần ức chế mạnh vi khuẩn (vòng vô khuẩn rộng) đồng thời ít độc với tế bào chủ (liều gây độc vượt ngưỡng $70\\text{ mg/L}$). "
            "KS3 vừa có vòng vô khuẩn rộng nhất ($28\\text{ mm}$) vừa có liều gây độc cao nhất ($120\\text{ mg/L}$)."
        ),
        q_type="detail",
    )

    q14 = build_part2_mcq(
        rng,
        mcq_id=f"{EXAM_ID}-p2-q14",
        number=14,
        question="Cơ sở phân tử giúp kháng sinh KS3 tiêu diệt chọn lọc vi khuẩn gây bệnh X mà không phá hủy quá trình phiên mã ở tế bào người bệnh là gì?",
        correct_option="Enzyme RNA polymerase của vi khuẩn (sinh vật nhân sơ) có cấu trúc khác biệt với RNA polymerase của tế bào người (sinh vật nhân thực).",
        distractors=[
            "Tế bào người hoàn toàn không có enzyme RNA polymerase và không thực hiện phiên mã.",
            "Tế bào vi khuẩn X có màng nhân kép ngăn không cho KS3 đi ra tế bào chất.",
            "Kháng sinh KS3 chỉ tác động lên thành tế bào peptidoglycan mà không vào trong tế bào.",
        ],
        explanation_vi=(
            "Tính chọn lọc của KS3 dựa trên sự khác biệt về cấu trúc không gian của enzyme RNA polymerase giữa sinh vật nhân sơ (vi khuẩn) và sinh vật nhân thực (người)."
        ),
        q_type="inference",
    )

    q15 = build_part2_mcq(
        rng,
        mcq_id=f"{EXAM_ID}-p2-q15",
        number=15,
        question="Để hạn chế sự gia tăng nhanh tỉ lệ allele kháng kháng sinh trong quần thể vi khuẩn X khi điều trị bằng KS3, biện pháp nào đúng theo quan điểm tiến hóa hiện đại?",
        correct_option="Dùng đúng liều, đủ thời gian theo phác đồ để tiêu diệt triệt để vi khuẩn trước khi các cá thể mang đột biến kháng thuốc kịp nhân lên dưới áp lực chọn lọc.",
        distractors=[
            "Ngừng thuốc ngay sau $1 - 2$ ngày khi triệu chứng giảm để cơ thể tự kích thích vi khuẩn biến đổi trở lại nhạy cảm thuốc.",
            "Dùng liều thật thấp kéo dài để tạo môi trường làm vi khuẩn tự thích nghi và mất dần gene kháng thuốc.",
            "Tự ý thay đổi ngẫu nhiên nhiều loại kháng sinh mỗi ngày với liều nhỏ để giảm độc tính.",
        ],
        explanation_vi=(
            "Kháng sinh đóng vai trò nhân tố chọn lọc tự nhiên giữ lại các biến dị kháng thuốc vốn có. "
            "Sử dụng đúng liều và đủ liệu trình giúp loại bỏ toàn bộ quần thể gây bệnh, ngăn chặn sự bùng phát của dòng kháng thuốc."
        ),
        q_type="inference",
    )

    c2 = build_part2_cluster(
        code="sh2_e001_02",
        cluster_id=f"{EXAM_ID}-p2-c2",
        exam_id=EXAM_ID,
        title="Thử nghiệm kháng sinh đồ và cơ chế kháng thuốc ở vi khuẩn",
        instruction="Quan sát hình đĩa thạch thử nghiệm kháng sinh và bảng số liệu dưới đây để trả lời các câu hỏi từ Câu 13 đến Câu 15.",
        paragraphs=[
            "Trong phòng thí nghiệm vi sinh, $5$ khoanh giấy thấm $5$ loại kháng sinh khác nhau (KS1–KS5) cùng nồng độ được đặt lên đĩa thạch "
            "đã trải đều chủng vi khuẩn gây bệnh X. Sau $24$ giờ ủ ở $37^\\circ\\text{C}$, người ta đo đường kính vòng vô khuẩn (mm) và đối chiếu với liều gây độc đối với tế bào người."
        ],
        mcq=[q13, q14, q15],
        image=_asset_url(svg_antibiotic),
        image_caption="Đĩa thạch đo vòng vô khuẩn (A) và biểu đồ liều gây độc của 5 kháng sinh (B).",
        tables=[tbl_ab],
    )

    part2 = [c1, c2]

    # -----------------------------------------------------------------------
    # PART 3: 5 Matching 4x6 questions (Q16-Q20)
    # -----------------------------------------------------------------------
    # Q16: DNA structural & replication metrics (Di truyền phân tử)
    m_dna = dna_metrics(total_nu=2400, pct_A=20)
    rep_dna = dna_replication_metrics(m_dna["N"], m_dna["A"], m_dna["G"], k=3)
    q16 = build_part3_item(
        rng,
        code="sh3_e001_01",
        item_id=f"{EXAM_ID}-p3-q16",
        exam_id=EXAM_ID,
        number=16,
        instruction=(
            "Một phân tử DNA mạch kép có tổng số $N = 2400$ nucleotide, trong đó nucleotide loại A chiếm $20\\%$ tổng số nucleotide của phân tử. "
            "Cho DNA này nhân đôi liên tiếp $3$ lần trong môi trường hoàn toàn mới. Ghép mỗi đại lượng ở Cột I (1–4) với giá trị đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Chiều dài của phân tử DNA ($L$, theo đơn vị $\\text{Å}$)",
                f"${int(m_dna['L_angstrom'])}\\text{{ Å}}$",
                f"$L = \\frac{{N}}{{2}} \\cdot 3{{,}}4 = \\frac{{2400}}{{2}} \\cdot 3{{,}}4 = {int(m_dna['L_angstrom'])}\\text{{ Å}}$.",
            ),
            (
                "Tổng số liên kết hydrogen của một phân tử DNA",
                f"${m_dna['H_bonds']}$ liên kết",
                f"$A = T = 20\\% \\cdot 2400 = 480$; $G = C = 30\\% \\cdot 2400 = 720 \\Rightarrow H = 2A + 3G = {m_dna['H_bonds']}$.",
            ),
            (
                "Số nucleotide loại G môi trường cung cấp cho $3$ lần nhân đôi",
                f"${rep_dna['G_env']}$ nucleotide",
                f"$G_{{\\text{{mt}}}} = G \\cdot (2^3 - 1) = 720 \\cdot 7 = {rep_dna['G_env']}$.",
            ),
            (
                "Tổng số liên kết hydrogen bị phá vỡ qua $3$ lần nhân đôi",
                f"${rep_dna['H_broken']}$ liên kết",
                f"$H_{{\\text{{phá vỡ}}}} = H \\cdot (2^3 - 1) = 3120 \\cdot 7 = {rep_dna['H_broken']}$.",
            ),
        ],
        distractors=[
            ("$8160\\text{ Å}$", "nhân đôi nhầm chiều dài $N \\cdot 3{,}4$"),
            ("$5760$ nucleotide", "tính nhầm $G_{\\text{mt}} = G \\cdot 2^3$ thay vì $2^3 - 1$"),
        ],
    )

    # Q17: Gene linkage & crossing over (Quy luật di truyền)
    pheno_link = cross_linked("cis", Fraction(20, 100), "cis", Fraction(20, 100))
    f_tc = recombination_freq_from_testcross(180, 1000)
    q17 = build_part3_item(
        rng,
        code="sh3_e001_02",
        item_id=f"{EXAM_ID}-p3-q17",
        exam_id=EXAM_ID,
        number=17,
        instruction=(
            "Xét hai cặp gene $A/a$ và $B/b$ cùng nằm trên một cặp nhiễm sắc thể tương đồng (mỗi gene quy định một tính trạng, trội hoàn toàn). "
            "Ghép mỗi phép lai hoặc đại lượng ở Cột I (1–4) với kết quả đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Tỉ lệ giao tử $\\underline{AB}$ tạo ra từ cơ thể có kiểu gene $\\frac{AB}{ab}$ với tần số hoán vị gene $f = 20\\%$",
                "$40\\%$",
                "Với kiểu gene dị hợp đều $\\frac{AB}{ab}$, $\\underline{AB}$ là giao tử liên kết nên có tỉ lệ $\\frac{1 - f}{2} = \\frac{1 - 0{,}2}{2} = 40\\%$.",
            ),
            (
                "Tỉ lệ kiểu hình lặn về cả hai tính trạng ($\\frac{ab}{ab}$) ở đời $F_1$ của phép lai $\\frac{AB}{ab} \\times \\frac{AB}{ab}$ (hoán vị hai giới với $f = 20\\%$)",
                f"${fmt_tex(float(pheno_link['aabb']) * 100, 0)}\\%$",
                f"Mỗi bên cho giao tử $\\underline{{ab}} = 0{{,}}4 \\Rightarrow \\frac{{ab}}{{ab}} = 0{{,}}4 \\cdot 0{{,}}4 = 0{{,}}16 = 16\\%$.",
            ),
            (
                "Tỉ lệ kiểu hình mang cả hai tính trạng trội ($A\\text{-}B\\text{-}$) ở phép lai $\\frac{AB}{ab} \\times \\frac{AB}{ab}$ trên",
                f"${fmt_tex(float(pheno_link['A-B-']) * 100, 0)}\\%$",
                "Theo công thức tỉ lệ $F_1$: $A\\text{-}B\\text{-} = 0{,}5 + \\frac{ab}{ab} = 0{,}5 + 0{,}16 = 66\\%$.",
            ),
            (
                "Tần số hoán vị gene $f$ khi lai phân tích cá thể $\\frac{Ab}{aB}$ thu được $1000$ cây gồm $180$ cây mang kiểu hình hoán vị",
                f"${fmt_tex(float(f_tc) * 100, 0)}\\%$",
                f"Trong phép lai phân tích, $f = \\frac{{180}}{{1000}} = 18\\%$.",
            ),
        ],
        distractors=[
            ("$10\\%$", "là tỉ lệ giao tử hoán vị $\\underline{Ab}$ hoặc $\\underline{aB}$ chứ không phải giao tử liên kết"),
            ("$56\\%$", "nhầm công thức $A\\text{-}B\\text{-}$ thành $0{,}4 + 0{,}16$"),
        ],
    )

    # Q18: Plant & Animal Physiology (Sinh học cơ thể)
    q18 = build_part3_item(
        rng,
        code="sh3_e001_03",
        item_id=f"{EXAM_ID}-p3-q18",
        exam_id=EXAM_ID,
        number=18,
        instruction=(
            "Ghép mỗi quá trình hoặc cấu trúc sinh lí cơ thể thực vật và động vật ở Cột I (1–4) với đặc điểm hoặc vai trò tương ứng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Động lực vận chuyển dòng mạch gỗ (xylem) đưa nước và ion khoáng từ rễ lên lá",
                "Áp suất rễ, lực hút do thoát hơi nước ở lá và lực liên kết giữa các phân tử nước – thành mạch",
                "Ba động lực phối hợp giúp cột nước liên tục đi ngược chiều trọng lực lên tới đỉnh tán cây cao.",
            ),
            (
                "Hoạt động của dòng mạch rây (phloem) trong cây",
                "Vận chuyển đường sucrose và amino acid từ cơ quan nguồn (lá) đến cơ quan chứa",
                "Mạch rây gồm ống rây và tế bào kèm vận chuyển chất hữu cơ theo chênh lệch áp suất thẩm thấu.",
            ),
            (
                "Vai trò của nút xoang nhĩ trong hệ dẫn truyền tim ở người",
                "Tự phát xung điện nhịp nhàng khởi phát chu kì co bóp của tâm nhĩ rồi truyền tới tâm thất",
                "Tim hoạt động tự động nhờ hệ dẫn truyền bắt đầu từ nút xoang nhĩ ở tâm nhĩ phải.",
            ),
            (
                "Cơ chế trao đổi khí hiệu quả ở mang cá xương",
                "Dòng máu chảy trong mao mạch mang song song và ngược chiều với dòng nước qua mang",
                "Cơ chế dòng chảy song song ngược chiều duy trì chênh lệch phân áp $\\ce{O2}$ suốt chiều dài phiến mang.",
            ),
        ],
        distractors=[
            ("Chỉ vận chuyển một chiều từ rễ lên lá nhờ lực đẩy của áp suất rễ", "mô tả sai cho mạch rây vốn có thể vận chuyển linh hoạt theo nguồn – chứa"),
            ("Tiếp nhận xung thần kinh trực tiếp từ vỏ đại não mới có thể co bóp", "sai vì tim có tính tự động nhờ nút xoang nhĩ"),
        ],
    )

    # Q19: Evolution & Speciation (Di truyền quần thể & Tiến hóa)
    q19 = build_part3_item(
        rng,
        code="sh3_e001_04",
        item_id=f"{EXAM_ID}-p3-q19",
        exam_id=EXAM_ID,
        number=19,
        instruction=(
            "Ghép mỗi nhân tố tiến hóa hoặc bằng chứng tiến hóa ở Cột I (1–4) với vai trò hoặc ví dụ minh họa đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Chọn lọc tự nhiên",
                "Quy định chiều hướng tiến hóa, làm tăng dần tần số kiểu hình thích nghi trong quần thể",
                "Là nhân tố tiến hóa có hướng duy nhất trực tiếp sàng lọc kiểu hình thích nghi với môi trường.",
            ),
            (
                "Phiêu bạt di truyền (các yếu tố ngẫu nhiên)",
                "Làm thay đổi tần số allele đột ngột, vô hướng và dễ làm nghèo vốn gene ở quần thể nhỏ",
                "Hiệu ứng cổ chai hoặc hiệu ứng kẻ sáng lập có thể loại bỏ cả allele có lợi một cách ngẫu nhiên.",
            ),
            (
                "Dòng gene (di – nhập gene)",
                "Có thể bổ sung allele mới hoặc làm thay đổi tần số allele tùy thuộc mức độ di cư giữa các quần thể",
                "Sự trao đổi cá thể hoặc giao tử giữa các quần thể làm vốn gene các quần thể gần nhau tương đồng hơn.",
            ),
            (
                "Cơ quan tương đồng (tiến hóa phân li)",
                "Chi trước của người, cánh dơi và vây cá voi có cùng cấu tạo xương gốc nhưng thực hiện chức năng khác nhau",
                "Bằng chứng giải phẫu so sánh chứng tỏ các loài bắt nguồn từ một tổ tiên chung.",
            ),
        ],
        distractors=[
            ("Tạo ra hàng loạt đột biến có lợi theo đúng nhu cầu thích nghi của sinh vật", "sai vì đột biến phát sinh ngẫu nhiên và vô hướng"),
            ("Cánh côn trùng và cánh chim có nguồn gốc phôi sinh giống hệt nhau", "đây là cơ quan tương tự (tiến hóa hội tụ), không phải cơ quan tương đồng"),
        ],
    )

    # Q20: Energy pyramid & ecological efficiency (Sinh thái học)
    eff_12 = ecological_efficiency(10000, 100000)
    eff_23 = ecological_efficiency(1200, 10000)
    eff_34 = ecological_efficiency(150, 1200)
    q20 = build_part3_item(
        rng,
        code="sh3_e001_05",
        item_id=f"{EXAM_ID}-p3-q20",
        exam_id=EXAM_ID,
        number=20,
        instruction=(
            "Quan sát tháp năng lượng 4 bậc dinh dưỡng của một hệ sinh thái đồng cỏ ở hình dưới đây. "
            "Ghép mỗi nội dung ở Cột I (1–4) với giá trị hoặc nhận định đúng ở Cột II (A–F)."
        ),
        pairs=[
            (
                "Hiệu suất sinh thái giữa bậc dinh dưỡng cấp $2$ và bậc dinh dưỡng cấp $1$",
                f"${fmt_tex(float(eff_12), 1)}\\%$",
                f"$H_{{2/1}} = \\frac{{10\\,000}}{{100\\,000}} \\cdot 100\\% = 10\\%$.",
            ),
            (
                "Hiệu suất sinh thái giữa bậc dinh dưỡng cấp $3$ và bậc dinh dưỡng cấp $2$",
                f"${fmt_tex(float(eff_23), 1)}\\%$",
                f"$H_{{3/2}} = \\frac{{1\\,200}}{{10\\,000}} \\cdot 100\\% = 12\\%$.",
            ),
            (
                "Hiệu suất sinh thái giữa bậc dinh dưỡng cấp $4$ và bậc dinh dưỡng cấp $3$",
                f"${fmt_tex(float(eff_34), 1)}\\%$",
                f"$H_{{4/3}} = \\frac{{150}}{{1\\,200}} \\cdot 100\\% = 12{{,}}5\\%$.",
            ),
            (
                "Nguyên nhân chủ yếu làm chuỗi thức ăn trên cạn hiếm khi vượt quá $4 - 5$ mắt xích",
                "Khoảng $90\\%$ năng lượng thất thoát qua hô hấp, bài tiết và chất thải ở mỗi bậc dinh dưỡng",
                "Phần lớn năng lượng bị tiêu hao thành nhiệt qua hô hấp và rơi vào sinh vật phân giải nên bậc càng cao năng lượng tích lũy càng nhỏ.",
            ),
        ],
        distractors=[
            ("$15\\%$", "không khớp với tỉ số bất kì hai bậc kế tiếp nào trên tháp"),
            ("Năng lượng được tuần hoàn khép kín $100\\%$ từ bậc $4$ quay lại bậc $1$", "vật chất mới tuần hoàn, còn dòng năng lượng đi theo một chiều và thất thoát dần thành nhiệt"),
        ],
        image=_asset_url(svg_energy),
        image_caption="Tháp năng lượng qua 4 bậc dinh dưỡng của hệ sinh thái đồng cỏ.",
    )

    part3 = [q16, q17, q18, q19, q20]

    # -----------------------------------------------------------------------
    # PART 4: 5 Pure-Numeric Short-Answer Questions (Q21-Q25)
    # -----------------------------------------------------------------------
    # Q21 (Molecular Biology): transcription & translation exact integer
    tt = transcription_translation_metrics(N_coding=1800, k_transcriptions=4, m_ribosomes=5)
    # Check: rN = 900, codons = 300, aa_synthesized = 299, peptide_bonds_per_chain = 298, total_chains = 20 -> water = 298*20 = 5960; aa_env = 299*20 = 5980
    b21 = build_part4_blank(
        index=1,
        number=21,
        prompt=(
            "Vùng mã hóa của một gene cấu trúc ở vi khuẩn có tổng số $1800$ nucleotide. Gene này phiên mã $4$ lần tạo ra các phân tử mRNA; "
            "trên mỗi phân tử mRNA đều có $5$ ribosome cùng trượt qua một lần để tổng hợp các chuỗi polypeptide. "
            "Tính tổng số phân tử nước ($\\ce{H2O}$) được giải phóng khi hình thành các liên kết peptide trong toàn bộ quá trình dịch mã trên (nhập số nguyên)."
        ),
        correct_val=tt["water_released_total"],
        unit="phân tử",
        explanation_vi=(
            f"Số bộ ba trên mRNA là $\\frac{{1800}}{{2 \\cdot 3}} = {tt['codons']}$ codon. "
            f"Mỗi chuỗi polypeptide khi vừa tổng hợp cần ${tt['codons']} - 1 = {tt['aa_synthesized_per_chain']}$ amino acid (trừ bộ ba kết thúc), "
            f"tạo thành ${tt['aa_synthesized_per_chain']} - 1 = {tt['peptide_bonds_per_synthesized_chain']}$ liên kết peptide và giải phóng "
            f"${tt['peptide_bonds_per_synthesized_chain']}$ phân tử $\\ce{{H2O}}$. "
            f"Tổng số chuỗi polypeptide là $4 \\cdot 5 = {tt['total_polypeptides']}$, nên tổng số phân tử $\\ce{{H2O}}$ giải phóng là "
            f"${tt['peptide_bonds_per_synthesized_chain']} \\cdot {tt['total_polypeptides']} = {tt['water_released_total']}$."
        ),
        decimals=0,
    )

    # Q22 (Population Genetics - Hardy-Weinberg): decimal 2 places
    # A population has 490 AA, 420 Aa, 90 aa? Check: total=1000 -> 0.49, 0.42, 0.09 -> p=0.7, q=0.3!
    # Or non-equilibrium -> equilibrium: 400 AA, 400 Aa, 200 aa -> p = 0.4 + 0.2 = 0.6, q = 0.4 -> Aa_eq = 2*0.6*0.4 = 0.48!
    p_eq, q_eq = allele_frequencies(400, 400, 200)
    d_eq, h_eq, r_eq = hardy_weinberg_equilibrium(p_eq)
    assert h_eq == Fraction(48, 100)
    b22 = build_part4_blank(
        index=2,
        number=22,
        prompt=(
            "Một quần thể thực vật ngẫu phối gồm $1000$ cây có thành phần kiểu gene ở thế hệ xuất phát là $400\\,AA : 400\\,Aa : 200\\,aa$. "
            "Giả sử không có tác động của các nhân tố tiến hóa khác, tính tần số kiểu gene dị hợp $Aa$ khi quần thể đạt trạng thái cân bằng di truyền Hardy–Weinberg "
            "(viết kết quả dưới dạng số thập phân làm tròn đến hàng phần trăm)."
        ),
        correct_val=float(h_eq),
        unit="",
        explanation_vi=(
            f"Tần số allele ở thế hệ xuất phát: $p(A) = 0{{,}}4 + \\frac{{0{{,}}4}}{{2}} = {fmt_tex(float(p_eq), 1)}$; "
            f"$q(a) = 1 - {fmt_tex(float(p_eq), 1)} = {fmt_tex(float(q_eq), 1)}$. "
            f"Khi ngẫu phối đạt cân bằng Hardy–Weinberg, tần số kiểu gene dị hợp là $2pq = 2 \\cdot 0{{,}}6 \\cdot 0{{,}}4 = {fmt_tex(float(h_eq), 2)}$."
        ),
        decimals=2,
    )

    # Q23 (Pedigree / X-linked recessive probability): exact decimal 12.5%
    p_xl_23 = Fraction(1, 2) * Fraction(1, 4)  # 1/8 = 12.5%
    b23 = build_part4_blank(
        index=3,
        number=23,
        prompt=(
            "Bệnh mù màu đỏ – lục ở người do allele lặn $m$ nằm trên vùng không tương đồng của nhiễm sắc thể giới tính X quy định (allele $M$ quy định nhìn màu bình thường). "
            "Một người phụ nữ nhìn màu bình thường có anh trai bị mù màu (bố mẹ của cô ấy đều nhìn màu bình thường) kết hôn với một người đàn ông nhìn màu bình thường. "
            "Biết không có đột biến mới phát sinh, xác suất cặp vợ chồng này sinh đứa con đầu lòng là con trai bị bệnh mù màu là bao nhiêu phần trăm? "
            "(Nhập số thập phân theo đơn vị $\\%$, làm tròn đến hàng phần chục)."
        ),
        correct_val=float(p_xl_23 * 100),
        unit="%",
        explanation_vi=(
            "Bố mẹ người phụ nữ bình thường ($X^M Y \\times X^M X^-$) sinh anh trai bị mù màu ($X^m Y$) nên mẹ cô ấy phải có kiểu gene $X^M X^m$. "
            "Do đó người phụ nữ bình thường có xác suất mang kiểu gene $X^M X^m$ bằng $\\frac{1}{2}$ (và $\\frac{1}{2}\\,X^M X^M$). "
            "Khi kết hôn với chồng bình thường ($X^M Y$), xác suất sinh con trai bị mù màu ($X^m Y$) là $\\frac{1}{2} \\cdot \\frac{1}{4} = \\frac{1}{8} = 12{,}5\\%$."
        ),
        decimals=1,
    )

    # Q24 (Ecology - Population density / mark-recapture): exact integer
    n_est = mark_recapture_estimate(marked=120, recaptured_total=150, recaptured_marked=15)
    dens = population_density(n_est, 20)  # 1200 / 20 = 60 individuals/ha
    assert n_est == 1200 and dens == 60
    b24 = build_part4_blank(
        index=4,
        number=24,
        prompt=(
            "Để ước tính mật độ quần thể cá chép trong một hồ nuôi rộng $20\\text{ ha}$, người ta bắt ngẫu nhiên $120$ cá thể, đánh dấu rồi thả lại hồ. "
            "Sau một tuần, bắt ngẫu nhiên $150$ cá thể thì thấy có $15$ cá thể mang dấu. "
            "Tính mật độ quần thể cá chép ước tính trong hồ theo đơn vị cá thể/ha (nhập số nguyên)."
        ),
        correct_val=int(dens),
        unit="cá thể/ha",
        explanation_vi=(
            f"Theo phương pháp bắt – đánh dấu – thả lại, kích thước quần thể ước tính là $N = \\frac{{120 \\cdot 150}}{{15}} = {int(n_est)}$ cá thể. "
            f"Mật độ quần thể trong hồ rộng $20\\text{{ ha}}$ là $D = \\frac{{{int(n_est)}}}{{20}} = {int(dens)}$ cá thể/ha."
        ),
        decimals=0,
    )

    # Q25 (Pure-numeric digit-sequence answer - Sequence/Selection type): "134"
    # List 4 numbered statements (1, 2, 3, 4) about Operon lac / evolution / ecology -> write ascending digits of correct statements: 134
    b25 = build_part4_blank(
        index=5,
        number=25,
        prompt=(
            "Xét các nhận định sau về cơ chế điều hòa biểu hiện gene ở Operon lac của vi khuẩn *E. coli*:\n"
            "1. Vùng vận hành (O) là nơi protein ức chế có thể liên kết để ngăn cản quá trình phiên mã các gene cấu trúc.\n"
            "2. Gene điều hòa *lacI* nằm trong thành phần của Operon lac và chỉ phiên mã khi môi trường có lactose.\n"
            "3. Khi môi trường có lactose, allolactose liên kết với protein ức chế làm biến đổi cấu hình không gian khiến nó không bám được vào vùng O.\n"
            "4. Các gene cấu trúc *lacZ*, *lacY*, *lacA* được phiên mã chung thành một phân tử mRNA đa cistron.\n"
            "Hãy viết liền các chữ số (theo thứ tự tăng dần, không khoảng trắng) tương ứng với các nhận định ĐÚNG."
        ),
        correct_val="134",
        unit="",
        explanation_vi=(
            "Nhận định $1$, $3$, $4$ đúng. Nhận định $2$ sai vì gene điều hòa *lacI* nằm ngoài Operon lac và phiên mã liên tục tạo protein ức chế ngay cả khi không có lactose. "
            "Vậy dãy chữ số đúng là $134$."
        ),
        is_sequence=True,
    )

    part4 = [
        build_part4_group(
            code="sh4_e001_01",
            group_id=f"{EXAM_ID}-p4",
            exam_id=EXAM_ID,
            blanks=[b21, b22, b23, b24, b25],
        )
    ]

    exam = build_exam_shell(
        exam_number=EXAM_NUM,
        part1=part1,
        part2=part2,
        part3=part3,
        part4=part4,
    )
    return exam


def main() -> int:
    exam = build_sample_exam()
    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(exam, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    report = validate_exam_dict(exam, public_root=PUBLIC_ROOT)
    print(f"[build_sample_exam] Wrote {OUTPUT_JSON.relative_to(REPO_ROOT)}")
    print(f"[build_sample_exam] Validation: valid={report.valid}, errors={len(report.errors)}, warnings={len(report.warnings)}")
    for err in report.errors:
        print(f"  ERROR [{err.rule}] {err.location}: {err.message}")
    for warn in report.warnings:
        print(f"  WARN  [{warn.rule}] {warn.location}: {warn.message}")
    return 0 if report.valid and not report.warnings else 1


if __name__ == "__main__":
    raise SystemExit(main())
