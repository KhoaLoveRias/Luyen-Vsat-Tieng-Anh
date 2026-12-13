"""Grade 12 Biology - Molecular Genetics & Molecular Variation (GDPT 2018)."""

from __future__ import annotations

import random
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .. import svg_plotter
from ..utils import (
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    dna_metrics,
    dna_replication_metrics,
    fmt_tex,
    fmt_vn,
    make_table,
    transcription_translation_metrics,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ===========================================================================
# PART 1: TRUE / FALSE TEMPLATES (6-8 STATEMENT POOLS)
# ===========================================================================
def g12_mol_p1_dna_structure_melting(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n_total = rng.choice([1200, 1600, 2000, 2400])
    pct_gc_list = [28, 40, 56, 68]
    rows = []
    metrics_list = []
    for idx, pct_gc in enumerate(pct_gc_list, start=1):
        m = dna_metrics(total_nu=n_total, pct_G=pct_gc // 2)
        metrics_list.append((idx, pct_gc, m))
        tm = 68 + int(round(pct_gc * 0.42))
        rows.append([f"Phân tử DNA {idx}", m["N"], f"{pct_gc}%", f"{100 - pct_gc}%", tm])

    tbl = make_table(
        "Thông số thành phần nucleotide và nhiệt độ nóng chảy (Tm) của 4 phân tử DNA mạch kép",
        ["Mẫu DNA", "Tổng số nucleotide", "Tỉ lệ % (G + C)", "Tỉ lệ % (A + T)", "Nhiệt độ nóng chảy Tm (°C)"],
        rows,
    )

    m2 = metrics_list[1][2]  # 40% G+C -> 20% G, 30% A
    m4 = metrics_list[3][2]  # 68% G+C

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Phân tử DNA 4 có nhiệt độ nóng chảy cao nhất (${rows[3][4]}^\\circ\\text{{C}}$) vì có tỉ lệ cặp G–C cao nhất ($68\\%$), chứa nhiều liên kết hydrogen nhất.",
            True,
            "Đúng. Cặp G–C liên kết bằng 3 liên kết hydrogen (nhiều hơn cặp A–T chỉ có 2 liên kết), nên tỉ lệ G–C càng cao thì DNA càng bền nhiệt và nhiệt độ nóng chảy càng lớn.",
        ),
        (
            f"Ở phân tử DNA 2 ($N = {m2['N']}$ nucleotide), số nucleotide loại A là ${m2['A']}$ và tổng số liên kết hydrogen là ${m2['H_bonds']}$.",
            True,
            f"Đúng. Với $G = C = 20\\% \\cdot {m2['N']} = {m2['G']}$, ta có $A = T = 30\\% \\cdot {m2['N']} = {m2['A']}$; "
            f"tổng liên kết hydrogen $H = 2A + 3G = 2 \\times {m2['A']} + 3 \\times {m2['G']} = {m2['H_bonds']}$.",
        ),
        (
            f"Chiều dài của mỗi phân tử DNA trên là ${fmt_tex(m2['L_angstrom'], 0)}\\text{{ \\AA}}$ (tức ${fmt_tex(m2['L_nm'], 1)}\\text{{ nm}}$) với số chu kì xoắn bằng ${int(m2['coils'])}$.",
            True,
            f"Đúng. Chiều dài $L = \\frac{{N}}{{2}} \\times 3{{,}}4 = \\frac{{{n_total}}}{{2}} \\times 3{{,}}4 = {fmt_tex(m2['L_angstrom'], 0)}\\text{{ \\AA}}$; số chu kì xoắn $C = \\frac{{{n_total}}}{{20}} = {int(m2['coils'])}$.",
        ),
        (
            "Trong một phân tử DNA mạch kép dạng B bình thường, tỉ số (A + G) / (T + C) thay đổi rất mạnh tùy thuộc vào loài sinh vật.",
            False,
            "Sai. Theo nguyên tắc bổ sung ($A = T$, $G = C$), ở mọi phân tử DNA mạch kép ta luôn có $\\frac{A + G}{T + C} = 1$; chỉ có tỉ số $\\frac{A + T}{G + C}$ là đặc trưng cho từng loài.",
        ),
        (
            "Hai mạch polynucleotide của phân tử DNA xoắn kép song song cùng chiều (đều chạy theo chiều $5' \\to 3'$ từ đầu này sang đầu kia).",
            False,
            "Sai. Hai mạch của phân tử DNA mạch kép xếp đối song (ngược chiều nhau): một mạch có chiều $5' \\to 3'$ và mạch bổ sung có chiều $3' \\to 5'$.",
        ),
        (
            f"Số liên kết hydrogen của phân tử DNA 4 ($68\\%$ G–C) ít hơn phân tử DNA 1 ($28\\%$ G–C) dù có cùng chiều dài.",
            False,
            f"Sai. DNA 4 có $H = {m4['H_bonds']}$ lớn hơn nhiều so với DNA 1 ($H = {metrics_list[0][2]['H_bonds']}$) vì có tỉ lệ G–C cao hơn.",
        ),
        (
            "Các nucleotide kế tiếp nhau trên cùng một mạch DNA liên kết bền vững với nhau bằng liên kết cộng hóa trị (phosphodiester) giữa đường deoxyribose và nhóm phosphate.",
            True,
            "Đúng. Liên kết phosphodiester tạo nên khung đường–phosphate bền vững dọc theo mỗi mạch đơn polynucleotide.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cấu trúc DNA, liên kết hydrogen và nhiệt độ nóng chảy",
        content=(
            f"Khi phân tích thành phần nucleotide và nhiệt độ nóng chảy $T_m$ (nhiệt độ làm tách $50\\%$ mạch kép DNA thành mạch đơn) "
            f"của 4 phân tử DNA mạch kép có cùng tổng số nucleotide $N = {n_total}$, người ta thu được bảng số liệu sau."
        ),
        statements=pool,
        tables=[tbl],
    )


def g12_mol_p1_dna_replication(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    k_rep = rng.choice([3, 4, 5])
    n_mol = 2 ** k_rep
    n_hybrid = 2
    n_light = n_mol - n_hybrid

    pool: List[Tuple[str, bool, str]] = [
        (
            "Trong quá trình tái bản DNA, enzyme DNA polymerase chỉ tổng hợp mạch mới theo chiều $5' \\to 3'$ bằng cách gắn nucleotide vào đầu $3'\\text{-OH}$ tự do.",
            True,
            "Đúng. Do đặc tính của enzyme DNA polymerase, cả mạch dẫn đầu và các đoạn Okazaki trên mạch theo sau đều được kéo dài theo chiều $5' \\to 3'$.",
        ),
        (
            "Trên một chạc chữ Y tái bản, mạch mới được tổng hợp trên mạch khuôn $3' \\to 5'$ diễn ra liên tục, còn mạch khuôn $5' \\to 3'$ tổng hợp gián đoạn từng đoạn Okazaki.",
            True,
            "Đúng. Mạch khuôn $3' \\to 5'$ cho phép tổng hợp liên tục cùng chiều tháo xoắn; mạch khuôn $5' \\to 3'$ tổng hợp gián đoạn ngược chiều tháo xoắn.",
        ),
        (
            f"Nếu 1 phân tử DNA chỉ chứa $^{{15}}\\text{{N}}$ chuyển sang nuôi cấy trong môi trường chỉ có $^{{14}}\\text{{N}}$ qua ${k_rep}$ thế hệ tái bản liên tiếp, sẽ thu được ${n_mol}$ phân tử DNA, trong đó có đúng $2$ phân tử lai ($^{{15}}\\text{{N}}-^{{14}}\\text{{N}}$) và ${n_light}$ phân tử hoàn toàn chứa $^{{14}}\\text{{N}}$.",
            True,
            f"Đúng. Theo nguyên tắc bán bảo toàn, hai mạch $^{{15}}\\text{{N}}$ ban đầu phân bố vào đúng $2$ phân tử DNA lai; ${n_mol} - 2 = {n_light}$ phân tử còn lại hoàn toàn nhẹ ($^{{14}}\\text{{N}}$).",
        ),
        (
            "Enzyme DNA ligase có vai trò tháo xoắn và cắt đứt các liên kết hydrogen giữa hai mạch đơn tại điểm khởi đầu tái bản.",
            False,
            "Sai. Enzyme tháo xoắn cắt liên kết hydrogen là helicase; enzyme ligase nối các đoạn Okazaki lại với nhau thành mạch hoàn chỉnh.",
        ),
        (
            "Trong tái bản DNA ở sinh vật nhân sơ cũng như nhân thực, DNA polymerase có thể tự khởi đầu tổng hợp mạch DNA mới mà không cần đoạn mồi RNA.",
            False,
            "Sai. DNA polymerase không tự khởi đầu được mà cần enzyme primase tổng hợp đoạn mồi RNA cung cấp đầu $3'\\text{-OH}$ tự do.",
        ),
        (
            "Nguyên tắc bán bảo toàn đảm bảo mỗi phân tử DNA con đều giữ lại một mạch cũ của phân tử mẹ và một mạch mới tổng hợp từ nguyên liệu môi trường.",
            True,
            "Đúng. Cơ chế tái bản theo nguyên tắc bổ sung và bán bảo toàn giúp truyền đạt chính xác thông tin di truyền qua các thế hệ tế bào.",
        ),
        (
            "Ở sinh vật nhân thực, mỗi phân tử DNA nhiễm sắc thể khổng lồ chỉ có duy nhất 1 điểm khởi đầu tái bản (ori) như ở vi khuẩn *E. coli*.",
            False,
            "Sai. DNA nhân thực có kích thước rất lớn nên hình thành nhiều đơn vị tái bản (nhiều điểm ori) cùng lúc để rút ngắn thời gian pha S.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cơ chế tái bản DNA và nguyên tắc bán bảo toàn",
        content=(
            f"Xét cơ chế tái bản DNA và thí nghiệm đánh dấu đồng vị phóng xạ $^{{15}}\\text{{N}}/^{{14}}\\text{{N}}$ kiểu Meselson–Stahl "
            f"khi theo dõi sự nhân đôi liên tiếp qua ${k_rep}$ thế hệ trong tế bào."
        ),
        statements=pool,
    )


def g12_mol_p1_gene_structure_splicing(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n_exon = rng.choice([3, 4])
    segs = [
        ("Vùng điều hòa", "Promoter", "#DBEAFE"),
        ("Exon 1", "Mã hóa", "#D1FAE5"),
        ("Intron 1", "Không mã hóa", "#FEF3C7"),
        ("Exon 2", "Mã hóa", "#D1FAE5"),
        ("Intron 2", "Không mã hóa", "#FEF3C7"),
        ("Exon 3", "Mã hóa", "#D1FAE5"),
    ]
    if n_exon == 4:
        segs.extend([("Intron 3", "Không mã hóa", "#FEF3C7"), ("Exon 4", "Mã hóa", "#D1FAE5")])
    segs.append(("Vùng kết thúc", "Terminator", "#EDE9FE"))

    fname = f"gene-structure-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_gene_structure(segments=segs, out_path=asset_dir / fname)

    pool: List[Tuple[str, bool, str]] = [
        (
            "Trong sơ đồ cấu trúc gene sinh vật nhân thực, vùng mã hóa gồm các đoạn Exon (mã hóa amino acid) nằm xen kẽ với các đoạn Intron (không mã hóa amino acid).",
            True,
            "Đúng. Gene phân mảnh ở sinh vật nhân thực có các đoạn Exon và Intron xen kẽ trong vùng mã hóa.",
        ),
        (
            "Sau khi phiên mã tạo tiền mRNA, tế bào nhân thực cắt bỏ các đoạn Intron và nối các đoạn Exon lại tạo mRNA trưởng thành trước khi ra tế bào chất dịch mã.",
            True,
            "Đúng. Quá trình hoàn thiện tiền mRNA diễn ra trong nhân tế bào (gắn mũ 5', gắn đuôi poly-A 3' và cắt nối Exon–Intron).",
        ),
        (
            "Nếu dùng enzyme phiên mã ngược (reverse transcriptase) tổng hợp phân tử cDNA từ mRNA trưởng thành của gene trên, phân tử cDNA sẽ không chứa các đoạn Intron.",
            True,
            "Đúng. mRNA trưởng thành đã loại bỏ Intron nên cDNA phiên mã ngược từ nó chỉ chứa các trình tự Exon nối liền nhau.",
        ),
        (
            "Nếu sản phẩm của gene là một protein tiết (glycoprotein), chuỗi polypeptide được dịch mã trên ribosome bám màng lưới nội chất hạt, đóng gói qua bộ máy Golgi rồi xuất bào.",
            True,
            "Đúng. Protein tiết đi theo con đường: Ribosome trên lưới nội chất hạt → Túi vận chuyển → Bộ máy Golgi (gắn đường tạo glycoprotein) → Túi tiết → Xuất bào qua màng sinh chất.",
        ),
        (
            "Vị trí $+1$ ở đầu vùng mã hóa là nơi enzyme DNA ligase bám vào để cắt bỏ các đoạn Intron ngay trên mạch DNA khuôn.",
            False,
            "Sai. Vị trí $+1$ là điểm khởi đầu phiên mã; Intron chỉ được cắt bỏ ở mức tiền mRNA chứ không bị cắt khỏi phân tử DNA.",
        ),
        (
            "Nhờ cơ chế cắt nối thay thế (alternative splicing), từ một gene phân mảnh chứa nhiều Exon có thể tạo ra nhiều phân tử mRNA trưởng thành khác nhau quy định các biến thể protein khác nhau.",
            True,
            "Đúng. Cắt nối thay thế giúp sinh vật nhân thực tạo ra đa dạng proteome từ một số lượng gene hữu hạn.",
        ),
        (
            "Mạch khuôn được RNA polymerase sử dụng để phiên mã có chiều $5' \\to 3'$, nên phân tử tiền mRNA được kéo dài theo chiều $3' \\to 5'$.",
            False,
            "Sai. RNA polymerase trượt trên mạch khuôn chiều $3' \\to 5'$ và tổng hợp mạch RNA mới theo chiều $5' \\to 3'$.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cấu trúc gene phân mảnh, phiên mã, cDNA và tiết glycoprotein",
        content=(
            f"Hình dưới đây minh họa cấu trúc một gene phân mảnh ở sinh vật nhân thực gồm {n_exon} Exon và {n_exon - 1} Intron xen kẽ, "
            f"mã hóa một loại protein tiết glycoprotein ở tế bào tuyến."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption=f"Cấu trúc gene phân mảnh ({n_exon} Exon, {n_exon - 1} Intron) ở sinh vật nhân thực.",
    )


def g12_mol_p1_operon_lac_mutants(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    variant = rng.choice(["classic", "promoter_focus"])
    if variant == "classic":
        tbl = make_table(
            "Khả năng tổng hợp enzyme β-galactosidase (sản phẩm của gene lacZ) ở các chủng E. coli",
            ["Chủng vi khuẩn E. coli", "Môi trường không có lactose", "Môi trường có lactose"],
            [
                ["Chủng 1 (Kiểu dại — bình thường)", "Không tổng hợp", "Tổng hợp bình thường"],
                ["Chủng 2 (Đột biến mất chức năng gene lacI)", "Tổng hợp liên tục", "Tổng hợp liên tục"],
                ["Chủng 3 (Đột biến vùng vận hành O mất khả năng bám protein ức chế)", "Tổng hợp liên tục", "Tổng hợp liên tục"],
                ["Chủng 4 (Đột biến hỏng hoàn toàn vùng khởi động P của Operon lac)", "Không tổng hợp", "Không tổng hợp"],
            ],
        )
    else:
        tbl = make_table(
            "Biểu hiện enzyme β-galactosidase ở các chủng đột biến Operon lac",
            ["Chủng vi khuẩn E. coli", "Không có lactose", "Có lactose"],
            [
                ["Chủng A (Kiểu dại)", "Không tổng hợp", "Tổng hợp bình thường"],
                ["Chủng B (Đột biến protein ức chế không gắn được với lactose)", "Không tổng hợp", "Không tổng hợp"],
                ["Chủng C (Đột biến vùng O không gắn được protein ức chế)", "Tổng hợp liên tục", "Tổng hợp liên tục"],
                ["Chủng D (Đột biến mất đoạn gene lacI)", "Tổng hợp liên tục", "Tổng hợp liên tục"],
            ],
        )

    pool: List[Tuple[str, bool, str]] = [
        (
            "Ở chủng kiểu dại khi môi trường không có lactose, protein ức chế do gene điều hòa *lacI* mã hóa bám vào vùng vận hành $O$, ngăn cản RNA polymerase phiên mã các gene cấu trúc *lacZ, lacY, lacA*.",
            True,
            "Đúng. Khi vắng mặt chất cảm ứng allolactose, protein ức chế gắn chặt vào operator $O$ giữ Operon lac ở trạng thái tắt.",
        ),
        (
            "Khi môi trường có lactose, một lượng nhỏ lactose chuyển thành đồng phân allolactose bám vào protein ức chế làm biến đổi cấu hình không gian của nó, khiến protein ức chế tách khỏi vùng $O$.",
            True,
            "Đúng. Allolactose là chất cảm ứng làm bất hoạt protein ức chế, giải phóng vùng $O$ để RNA polymerase tiến hành phiên mã.",
        ),
        (
            "Gene điều hòa *lacI* nằm trong thành phần cấu trúc của Operon lac và chỉ được phiên mã khi môi trường có mặt đường lactose.",
            False,
            "Sai. Gene *lacI* nằm ngoài Operon lac (có promoter riêng) và thường xuyên phiên mã tạo protein ức chế ngay cả khi có hay không có lactose.",
        ),
        (
            "Đột biến làm hỏng hoàn toàn vùng khởi động $P$ của Operon lac khiến RNA polymerase không thể nhận biết và khởi đầu phiên mã, làm chủng vi khuẩn không tổng hợp được enzyme ngay cả khi có lactose.",
            True,
            "Đúng. Vùng promoter $P$ là vị trí bám của RNA polymerase; khi $P$ mất chức năng, các gene *lacZ, lacY, lacA* không thể phiên mã.",
        ),
        (
            "Nếu đột biến làm protein ức chế luôn bám chặt vào vùng $O$ và không thể gắn với chất cảm ứng lactose (đột biến siêu ức chế), Operon lac sẽ tổng hợp enzyme liên tục kể cả khi không có lactose.",
            False,
            "Sai. Protein ức chế không tách được khỏi $O$ khi có lactose nên Operon lac luôn bị khóa (không tổng hợp enzyme trong cả hai môi trường).",
        ),
        (
            "Ở cả chủng đột biến hỏng hoàn toàn *lacI* và chủng đột biến vùng $O$ không gắn được protein ức chế, cụm gene cấu trúc đều biểu hiện cơ định (tổng hợp liên tục) không phụ thuộc lactose.",
            True,
            "Đúng. Trong cả hai trường hợp, không có protein ức chế chức năng bám lên vùng $O$ nên phiên mã diễn ra liên tục.",
        ),
        (
            "Các gene *lacZ, lacY, lacA* của Operon lac phiên mã tạo ra một phân tử mRNA polycistronic chung nhưng lại dịch mã đồng thời tạo ra các chuỗi polypeptide khác nhau.",
            True,
            "Đúng. Ở sinh vật nhân sơ, một mRNA chung của Operon lac mang thông tin dịch mã cho cả 3 enzyme phân giải và vận chuyển lactose.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Điều hòa biểu hiện gene ở Operon lac của vi khuẩn E. coli",
        content=(
            "Trong mô hình Operon lac của *Escherichia coli*, người ta phân lập được một số chủng đột biến và kiểm tra khả năng tổng hợp "
            "enzyme $\\beta$-galactosidase trong môi trường có hoặc không có đường lactose như bảng kết quả dưới đây."
        ),
        statements=pool,
        tables=[tbl],
    )


def g12_mol_p1_gel_electrophoresis_mutants(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mrna_wt = rng.choice([1.5, 1.6, 1.8])
    mrna_short = round(mrna_wt - rng.choice([0.4, 0.5]), 1)
    prot_wt = rng.choice([50, 52, 56])
    prot_short = prot_wt - rng.choice([16, 18, 20])

    mrna_bands = [
        ("ĐC", 0.45, f"{fmt_vn(mrna_wt, 1)} kb"),
        ("M₁", 0.45, f"{fmt_vn(mrna_wt, 1)} kb"),
        ("M₂", 0.64, f"{fmt_vn(mrna_short, 1)} kb"),
        ("M₃", 0.45, f"{fmt_vn(mrna_wt, 1)} kb"),
    ]
    protein_bands = [
        ("ĐC", 0.45, f"{prot_wt} kDa"),
        ("M₁", 0.68, f"{prot_short} kDa"),
        ("M₂", 0.68, f"{prot_short} kDa"),
        ("M₃", None, "Không có"),
    ]

    fname = f"gel-electrophoresis-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_gel_electrophoresis(
            mrna_bands=mrna_bands,
            protein_bands=protein_bands,
            out_path=asset_dir / fname,
        )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Chủng đột biến $M_1$ vẫn tạo mRNA có chiều dài bình thường (${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$) nhưng protein ngắn hơn chỉ còn ${prot_short}\\text{{ kDa}}$, phù hợp với đột biến vô nghĩa tạo bộ ba kết thúc sớm.",
            True,
            f"Đúng. Đột biến vô nghĩa không làm thay đổi kích thước mRNA (${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$) nhưng làm dịch mã dừng sớm nên chuỗi polypeptide ngắn hơn ĐC (${prot_short}$ so với ${prot_wt}\\text{{ kDa}}$).",
        ),
        (
            f"Chủng $M_2$ có băng mRNA ngắn hơn hẳn (${fmt_tex(mrna_short, 1)}\\text{{ kb}}$ so với ${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$), nhiều khả năng do đột biến mất một đoạn DNA lớn trong vùng mã hóa của gene.",
            True,
            f"Đúng. Mất đoạn trong vùng phiên mã làm chiều dài phân tử mRNA giảm từ ${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$ xuống ${fmt_tex(mrna_short, 1)}\\text{{ kb}}$, kéo theo protein rút ngắn.",
        ),
        (
            f"Chủng $M_3$ vẫn phiên mã tạo mRNA ${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$ nhưng không phát hiện được băng protein nào, có thể do đột biến làm mất bộ ba mở đầu AUG hoặc hỏng trình tự bám ribosome.",
            True,
            "Đúng. Quá trình phiên mã không bị chặn nhưng quá trình dịch mã không thể khởi đầu nên không tổng hợp được polypeptide.",
        ),
        (
            "Trong điện di trên gel, các phân tử mRNA và protein có kích thước lớn di chuyển nhanh hơn nên nằm gần cực dương $(+)$ hơn so với phân tử nhỏ.",
            False,
            "Sai. Mạng lưới lỗ gel cản trở mạnh các phân tử lớn nên phân tử càng nhỏ di chuyển càng nhanh và đi xa nhất về phía cực dương $(+)$.",
        ),
        (
            "Nếu một chủng đột biến bị hỏng hoàn toàn trình tự promoter khiến RNA polymerase không bám được, kết quả điện di của chủng đó sẽ giống hệt chủng $M_3$.",
            False,
            f"Sai. Nếu promoter hỏng hoàn toàn thì không có phiên mã, tức là không có cả băng mRNA ${fmt_tex(mrna_wt, 1)}\\text{{ kb}}$ lẫn băng protein.",
        ),
        (
            "Nếu xảy ra đột biến đồng nghĩa (thay thế 1 cặp nucleotide làm codon cũ đổi sang codon mới nhưng vẫn mã hóa cùng amino acid), kích thước mRNA và protein đều giữ nguyên như chủng ĐC.",
            True,
            "Đúng. Đột biến đồng nghĩa không làm thay đổi chiều dài mRNA lẫn trình tự và khối lượng phân tử protein.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Phân tích bản điện di gel mRNA và protein của các chủng đột biến",
        content=(
            "Để xác định bản chất đột biến ở ba chủng vi khuẩn độc lập ($M_1, M_2, M_3$) so với chủng đối chứng (ĐC), "
            "nhà nghiên cứu tiến hành điện di Northern blot (mRNA) và Western blot (protein) như hình minh họa."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Bản điện di mRNA và protein của chủng đối chứng (ĐC) và 3 chủng đột biến.",
    )


def g12_mol_p1_gene_mutation_recombinant(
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
            "Chất đồng đẳng base $5\\text{-BrU}$ (5-bromouracil) gây đột biến thay thế cặp $A-T$ bằng cặp $G-C$ (hoặc ngược lại) thông qua việc bắt cặp nhầm với guanine khi DNA tái bản.",
            True,
            "Đúng. $5\\text{-BrU}$ có thể tồn tại ở hai dạng đồng phân bắt cặp với A hoặc G, qua 3 lần tái bản làm phát sinh đột biến thay thế cặp $A-T \\leftrightarrow G-C$.",
        ),
        (
            "Tia tử ngoại (UV) thường gây ra liên kết cộng hóa trị giữa hai phân tử thymine kế nhau trên cùng một mạch DNA (dimer T–T), làm biến dạng xoắn kép và cản trở tái bản.",
            True,
            "Đúng. Dimer thymine gây cản trở DNA polymerase; nếu cơ chế sửa sai không khắc phục kịp sẽ phát sinh đột biến điểm.",
        ),
        (
            "Base nitơ dạng hiếm (hỗ biến) bắt cặp không đúng theo nguyên tắc bổ sung ($G^*$ bắt cặp với $T$ hoặc $C^*$ bắt cặp với $A$) có thể dẫn tới đột biến thay thế một cặp nucleotide sau quá trình tái bản.",
            True,
            "Đúng. Ví dụ $G^*$ bắt cặp với $T$ ở lần tái bản 1, đến lần tái bản 2 tạo ra phân tử DNA mang cặp $A-T$ đột biến thay cho $G-C$.",
        ),
        (
            "Trong quy trình tạo DNA tái tổ hợp, người ta phải sử dụng hai loại enzyme cắt giới hạn (restriction endonuclease) hoàn toàn khác nhau cho plasmid và cho gene cần chuyển để dễ nối bằng DNA ligase.",
            False,
            "Sai. Để tạo ra các đầu dính (sticky ends) bổ sung khớp với nhau, cần cắt cả plasmid thể truyền và DNA cho bằng cùng một loại enzyme cắt giới hạn (hoặc hai enzyme tạo đầu dính tương thích).",
        ),
        (
            "Trong sàng lọc tế bào vi khuẩn nhận DNA tái tổ hợp, người ta thường sử dụng plasmid mang các gene kháng kháng sinh (như $amp^R$, $tet^R$) làm gene đánh dấu.",
            True,
            "Đúng. Nuôi cấy vi khuẩn trên môi trường chứa kháng sinh chọn lọc giúp loại bỏ tế bào không nhận plasmid và nhận diện tế bào mang vector tái tổ hợp.",
        ),
        (
            "Đột biến mất 1 cặp nucleotide nằm ngay sau bộ ba mở đầu thường ít gây hậu quả hơn đột biến thay thế 1 cặp nucleotide ở bộ ba cuối vùng mã hóa.",
            False,
            "Sai. Mất 1 cặp nucleotide ở đầu vùng mã hóa gây đột biến dịch khung làm biến đổi toàn bộ trình tự các bộ ba phía sau vị trí đột biến, hậu quả rất nghiêm trọng.",
        ),
        (
            "Enzyme DNA ligase xúc tác hình thành liên kết phosphodiester để gắn chặt đoạn gene cần chuyển vào vector plasmid tạo phân tử DNA tái tổ hợp hoàn chỉnh.",
            True,
            "Đúng. Ligase nối liền khung đường–phosphate giữa vector và đoạn gene ngoại lai sau khi các đầu dính bắt cặp bổ sung.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Đột biến gene và công nghệ DNA tái tổ hợp",
        content=(
            "Đột biến gene ở mức độ phân tử có thể phát sinh tự phát (do base dạng hiếm) hoặc cảm ứng bởi tác nhân vật lí, hóa học; "
            "trong khi đó công nghệ DNA tái tổ hợp chủ động cắt ghép gene để biểu hiện protein tái tổ hợp trong tế bào nhận."
        ),
        statements=pool,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def g12_mol_p3_enzymes_central_dogma(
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
            "Enzyme DNA polymerase",
            "Tổng hợp mạch DNA mới theo chiều 5' → 3' dựa trên mạch khuôn và có chức năng sửa sai đọc ngược.",
            "DNA polymerase lắp ghép deoxyribonucleotide vào đầu 3'-OH của đoạn mồi hoặc mạch đang kéo dài.",
        ),
        (
            "Enzyme RNA polymerase",
            "Bám vào vùng promoter, tháo xoắn cục bộ DNA và tổng hợp mạch mRNA theo chiều 5' → 3'.",
            "RNA polymerase tự khởi đầu phiên mã trên mạch khuôn 3' → 5' mà không cần đoạn mồi RNA.",
        ),
        (
            "Enzyme DNA ligase",
            "Nối các đoạn Okazaki hoặc nối đoạn gene ngoại lai vào plasmid bằng liên kết phosphodiester.",
            "Ligase hàn gắn các điểm đứt gãy trên khung đường–phosphate trong tái bản và tạo DNA tái tổ hợp.",
        ),
        (
            "Enzyme phiên mã ngược (Reverse transcriptase)",
            "Tổng hợp mạch cDNA từ khuôn mẫu phân tử mRNA trưởng thành.",
            "Enzyme này phổ biến ở retrovirus và được dùng trong phòng thí nghiệm để tạo thư viện cDNA không chứa intron.",
        ),
    ]
    distractors = [
        (
            "Thủy phân trực tiếp chuỗi polypeptide thành các amino acid tự do trong ribosome.",
            "ribosome tổng hợp liên kết peptide chứ không thủy phân protein",
        ),
        (
            "Cắt đứt ngẫu nhiên màng sinh chất vi khuẩn bằng cách phân giải phospholipid.",
            "đây là chức năng của enzyme lipase/phospholipase, không thuộc cơ chế di truyền phân tử",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi loại enzyme sinh học phân tử ở cột trái với chức năng chính xác ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_mol_p3_operon_lac_regions(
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
            "Vùng khởi động P (Promoter)",
            "Vị trí đặc hiệu để enzyme RNA polymerase nhận biết, bám vào và khởi đầu phiên mã.",
            "Nếu vùng P bị đột biến mất chức năng, RNA polymerase không bám được nên toàn bộ Operon lac không phiên mã.",
        ),
        (
            "Vùng vận hành O (Operator)",
            "Vị trí liên kết của protein ức chế để đóng hoặc mở quá trình phiên mã nhóm gene cấu trúc.",
            "Khi protein ức chế bám vào O, đường trượt của RNA polymerase bị chặn lại.",
        ),
        (
            "Cụm gene cấu trúc lacZ, lacY, lacA",
            "Mã hóa các enzyme tham gia vận chuyển và phân giải đường lactose trong tế bào vi khuẩn.",
            "Cả 3 gene này được phiên mã chung thành một phân tử mRNA dưới sự điều khiển của cùng một promoter P.",
        ),
        (
            "Gene điều hòa lacI",
            "Nằm ngoài Operon lac, mã hóa protein ức chế có khả năng liên kết với vùng O hoặc allolactose.",
            "Gene lacI biểu hiện thường xuyên để duy trì lượng protein ức chế kiểm soát Operon lac.",
        ),
    ]
    distractors = [
        (
            "Đoạn Intron không mã hóa bị cắt bỏ khỏi mRNA trưởng thành của vi khuẩn E. coli.",
            "Operon lac ở vi khuẩn E. coli không chứa đoạn Intron như gene nhân thực",
        ),
        (
            "Vùng tâm động giúp phân chia đồng đều các nhiễm sắc thể về hai cực tế bào.",
            "tâm động thuộc cấu trúc nhiễm sắc thể nhân thực khi phân bào",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi thành phần liên quan đến Operon lac ở cột trái với vai trò tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_mol_p3_mutation_agents_effects(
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
            "Chất hóa học 5-BrU",
            "Gây đột biến thay thế cặp A–T bằng cặp G–C (hoặc ngược lại) qua quá trình tái bản DNA.",
            "5-BrU là chất đồng đẳng của thymine nhưng có thể bắt cặp nhầm với guanine.",
        ),
        (
            "Tia tử ngoại (UV)",
            "Làm hai base thymine kề nhau trên cùng một mạch DNA liên kết thành dimer T–T.",
            "Dimer T–T làm xoắn kép biến dạng cục bộ và dễ phát sinh sai sót khi sửa chữa DNA.",
        ),
        (
            "Đột biến vô nghĩa (nonsense)",
            "Biến một bộ ba mã hóa amino acid thành bộ ba kết thúc (UAA, UAG hoặc UGA).",
            "Đột biến vô nghĩa làm chuỗi polypeptide bị rút ngắn sớm và thường mất hoạt tính.",
        ),
        (
            "Đột biến dịch khung (frameshift)",
            "Mất hoặc thêm một cặp nucleotide không chia hết cho 3 làm lệch toàn bộ khung đọc từ điểm đột biến trở về sau.",
            "Trình tự amino acid kể từ vị trí mất/thêm bị biến đổi hàng loạt.",
        ),
    ]
    distractors = [
        (
            "Gắn thêm bộ NST của loài khác tạo thể song nhị bội hữu thụ.",
            "đây là lai xa kèm đa bội hóa (đột biến số lượng NST), không phải đột biến gene",
        ),
        (
            "Cắt bỏ hoàn toàn đoạn exon khỏi DNA mẹ trước khi phiên mã.",
            "cắt nối xảy ra ở cấp độ tiền mRNA (cắt intron giữ exon), không phải đột biến tác nhân",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi tác nhân hoặc dạng đột biến gene ở cột trái với hậu quả phân tử tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


# ===========================================================================
# PART 4: PURE-NUMERIC SHORT-ANSWER TEMPLATES
# ===========================================================================
def g12_mol_p4_dna_replication_calc(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    length_ang = rng.choice([3060, 4080, 5100])
    pct_a = rng.choice([15, 20, 25, 30])
    k_rep = rng.choice([3, 4])
    m = dna_metrics(length_angstrom=length_ang, pct_A=pct_a)
    rep = dna_replication_metrics(m["N"], m["A"], m["G"], k=k_rep)

    ask_type = rng.choice(["G_env", "H_broken"])
    if ask_type == "G_env":
        ans = rep["G_env"]
        unit = "nucleotide"
        prompt = (
            f"Một phân tử DNA mạch kép có chiều dài ${fmt_tex(length_ang, 0)}\\text{{ \\AA}}$ và có tỉ lệ nucleotide loại $A$ chiếm ${pct_a}\\%$ tổng số nucleotide của DNA. "
            f"Khi phân tử DNA này tái bản liên tiếp ${k_rep}$ lần trong môi trường nội bào, số nucleotide loại $G$ môi trường cần cung cấp là bao nhiêu?"
        )
        exp = (
            f"Tổng số nucleotide của DNA: $N = \\frac{{2L}}{{3{{,}}4}} = \\frac{{2 \\times {length_ang}}}{{3{{,}}4}} = {m['N']}$. "
            f"Vì $\\%A = {pct_a}\\% \\Rightarrow \\%G = 50\\% - {pct_a}\\% = {50 - pct_a}\\% \\Rightarrow G = {m['G']}$. "
            f"Qua ${k_rep}$ lần tái bản, số $G$ môi trường cung cấp $= G \\cdot (2^{{{k_rep}}} - 1) = {m['G']} \\times {2 ** k_rep - 1} = {ans}$."
        )
    else:
        ans = rep["H_broken"]
        unit = "liên kết"
        prompt = (
            f"Một đoạn phân tử DNA mạch kép có chiều dài ${fmt_tex(length_ang, 0)}\\text{{ \\AA}}$ và tỉ lệ nucleotide loại $A$ chiếm ${pct_a}\\%$ tổng số nucleotide. "
            f"Khi đoạn DNA này tái bản liên tiếp ${k_rep}$ lần, tổng số liên kết hydrogen bị phá vỡ trong toàn bộ quá trình là bao nhiêu?"
        )
        exp = (
            f"Tổng số nucleotide $N = \\frac{{2 \\times {length_ang}}}{{3{{,}}4}} = {m['N']}$; $A = {m['A']}$, $G = {m['G']}$. "
            f"Số liên kết hydrogen của 1 phân tử DNA: $H = 2A + 3G = 2({m['A']}) + 3({m['G']}) = {m['H_bonds']}$. "
            f"Tổng số liên kết hydrogen bị phá vỡ sau ${k_rep}$ lần tái bản $= H \\cdot (2^{{{k_rep}}} - 1) = {m['H_bonds']} \\times {2 ** k_rep - 1} = {ans}$."
        )

    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans,
        unit=unit,
        explanation_vi=exp,
        decimals=0,
    )


def g12_mol_p4_mrna_combinations(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Amino acid degeneracy table (excluding stop)
    aa_codons: List[Tuple[str, str, int]] = [
        ("Met", "AUG", 1),
        ("Trp", "UGG", 1),
        ("Phe", "UUU, UUC", 2),
        ("Tyr", "UAU, UAC", 2),
        ("Lys", "AAA, AAG", 2),
        ("Ile", "AUU, AUC, AUA", 3),
        ("Val", "GUU, GUC, GUA, GUG", 4),
        ("Ala", "GCU, GCC, GCA, GCG", 4),
        ("Gly", "GGU, GGC, GGA, GGG", 4),
        ("Ser", "UCU, UCC, UCA, UCG, AGU, AGC", 6),
        ("Leu", "UUA, UUG, CUU, CUC, CUA, CUG", 6),
    ]
    # Pick Met + 4 amino acids from the degenerate ones
    chosen_rest = rng.sample(aa_codons[1:], 4)
    seq_aas = [aa_codons[0]] + chosen_rest
    include_stop = rng.choice([True, False])

    tbl = make_table(
        "Các bộ ba (codon) mã hóa một số amino acid và bộ ba kết thúc trên mRNA",
        ["Đối tượng", "Các bộ ba trên mRNA (5' → 3')", "Số lượng bộ ba"],
        [[name, codons, cnt] for name, codons, cnt in seq_aas]
        + ([["Kết thúc (Stop)", "UAA, UAG, UGA", 3]] if include_stop else []),
    )

    total_ways = 1
    factors = []
    for name, _, cnt in seq_aas:
        total_ways *= cnt
        factors.append(str(cnt))
    if include_stop:
        total_ways *= 3
        factors.append("3")

    chain_str = " – ".join(name for name, _, _ in seq_aas)
    if include_stop:
        prompt = (
            f"Một phân tử mRNA trưởng thành ở sinh vật nhân thực mã hóa một đoạn polypeptide ngắn có trình tự gồm 5 amino acid là "
            f"**{chain_str}** (kết thúc bằng 1 codon kết thúc). Dựa vào bảng mã di truyền dưới đây, theo lí thuyết có tối đa bao nhiêu trình tự mRNA khác nhau "
            f"(tính từ bộ ba mở đầu đến hết bộ ba kết thúc) có thể mã hóa được đúng trình tự polypeptide này?"
        )
    else:
        prompt = (
            f"Xét vùng mã hóa cho một đoạn gồm 5 amino acid theo đúng thứ tự **{chain_str}** trên phân tử mRNA (không tính bộ ba kết thúc). "
            f"Dựa vào bảng mã di truyền dưới đây, theo lí thuyết có tối đa bao nhiêu trình tự nucleotide trên đoạn mRNA có thể mã hóa đúng chuỗi 5 amino acid nói trên?"
        )

    prod_expr = " \\times ".join(factors)
    exp = f"Áp dụng quy tắc nhân theo số bộ ba thoái hóa của từng vị trí: ${prod_expr} = {total_ways}$ trình tự mRNA."
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=total_ways,
        unit="trình tự",
        explanation_vi=exp,
        decimals=0,
        tables=[tbl],
    )


def g12_mol_p4_translation_codon_mutation(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mode = rng.choice(["polysome_water", "nonsense_length"])
    if mode == "polysome_water":
        codons = rng.choice([250, 300, 350, 400])
        n_coding = codons * 6
        k_trans = rng.choice([2, 3, 4])
        m_ribo = rng.choice([4, 5, 6])
        tt = transcription_translation_metrics(n_coding, k_transcriptions=k_trans, m_ribosomes=m_ribo)
        ans = tt["water_released_total"]
        prompt = (
            f"Một gene có vùng mã hóa liên tục gồm ${n_coding}$ nucleotide thực hiện phiên mã ${k_trans}$ lần tạo các phân tử mRNA trưởng thành. "
            f"Trên mỗi phân tử mRNA đều có ${m_ribo}$ ribosome trượt qua một lượt để dịch mã tổng hợp các chuỗi polypeptide (tính cả amino acid mở đầu, không tính bộ ba kết thúc). "
            f"Tổng số phân tử nước được giải phóng từ việc hình thành liên kết peptide trong toàn bộ quá trình dịch mã trên là bao nhiêu?"
        )
        exp = (
            f"Số bộ ba trên 1 phân tử mRNA $= \\frac{{{n_coding}}}{{6}} = {codons}$ codon. "
            f"Số amino acid trong 1 chuỗi polypeptide mới tổng hợp (trước cắt Met) $= {codons} - 1 = {tt['aa_synthesized_per_chain']}$. "
            f"Số liên kết peptide (bằng số phân tử nước giải phóng) trong 1 chuỗi $= {tt['aa_synthesized_per_chain']} - 1 = {tt['peptide_bonds_per_synthesized_chain']}$. "
            f"Tổng số chuỗi tạo thành $= {k_trans} \\times {m_ribo} = {tt['total_polypeptides']}$. "
            f"Tổng số phân tử nước giải phóng $= {tt['peptide_bonds_per_synthesized_chain']} \\times {tt['total_polypeptides']} = {ans}$."
        )
        unit = "phân tử"
    else:
        total_codons = rng.choice([180, 210, 240, 300])
        stop_codon_pos = rng.choice([65, 82, 95, 112])
        # Codon positions numbered 1 (AUG) .. total_codons (Stop). Mutation turns codon_pos into UAG -> stops before incorporating position stop_codon_pos.
        # Thus polypeptide synthesized contains codons 1 .. (stop_codon_pos - 1) -> stop_codon_pos - 1 amino acids!
        aa_mutant = stop_codon_pos - 1
        ans = aa_mutant
        prompt = (
            f"Một phân tử mRNA trưởng thành bình thường dài ${total_codons}$ bộ ba (tính từ bộ ba mở đầu AUG ở vị trí số 1 đến bộ ba kết thúc ở vị trí số ${total_codons}$). "
            f"Một đột biến điểm vô nghĩa xảy ra trong vùng mã hóa làm biến đổi bộ ba ở vị trí thứ ${stop_codon_pos}$ trên mRNA (tính từ đầu $5'$) thành bộ ba kết thúc UAG. "
            f"Chuỗi polypeptide vừa được tổng hợp từ mRNA đột biến (chưa cắt amino acid mở đầu) có bao nhiêu amino acid?"
        )
        exp = (
            f"Ribosome bắt đầu dịch mã từ bộ ba mở đầu số $1$ và dừng lại ngay khi gặp bộ ba kết thúc UAG tại vị trí thứ ${stop_codon_pos}$ (vị trí này không gắn amino acid). "
            f"Do đó chuỗi polypeptide đột biến chứa ${stop_codon_pos} - 1 = {ans}$ amino acid."
        )
        unit = "amino acid"

    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans,
        unit=unit,
        explanation_vi=exp,
        decimals=0,
    )


def g12_mol_p4_glycoprotein_or_rdna_order(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mode = rng.choice(["glycoprotein", "recombinant_dna"])
    if mode == "glycoprotein":
        steps = [
            ("Ribosome gắn trên lưới nội chất hạt tổng hợp chuỗi polypeptide từ mRNA.", 1),
            ("Chuỗi polypeptide đi vào xoang lưới nội chất hạt để cuộn xoắn và gắn sơ bộ nhóm đường.", 2),
            ("Túi vận chuyển tách từ lưới nội chất mang protein đến bộ máy Golgi để hoàn thiện thành glycoprotein.", 3),
            ("Túi tiết từ bộ máy Golgi dung hợp với màng sinh chất để xuất bào glycoprotein ra ngoài tế bào.", 4),
        ]
        head = "Sắp xếp các giai đoạn sau theo đúng trình tự con đường tổng hợp và tiết glycoprotein ra khỏi tế bào nhân thực:"
    else:
        steps = [
            ("Tách chiết DNA mang gene cần chuyển của tế bào cho và plasmid thể truyền từ vi khuẩn.", 1),
            ("Cắt cả DNA cho và plasmid bằng cùng một loại enzyme cắt giới hạn (restriction enzyme) tạo đầu dính tương thích.", 2),
            ("Dùng enzyme DNA ligase nối đoạn gene cần chuyển vào plasmid tạo DNA tái tổ hợp.", 3),
            ("Biến nạp DNA tái tổ hợp vào tế bào vi khuẩn nhận và nuôi cấy trên môi trường kháng sinh để sàng lọc.", 4),
        ]
        head = "Sắp xếp các bước sau theo đúng quy trình kĩ thuật tạo DNA tái tổ hợp và chuyển gene vào vi khuẩn:"

    shuffled = list(steps)
    rng.shuffle(shuffled)
    lines = []
    rank_to_disp: Dict[int, int] = {}
    for disp_idx, (txt, rank) in enumerate(shuffled, start=1):
        lines.append(f"({disp_idx}) {txt}")
        rank_to_disp[rank] = disp_idx
    seq = "".join(str(rank_to_disp[r]) for r in (1, 2, 3, 4))
    prompt = f"{head}\n" + "\n".join(lines) + "\nViết liền các chữ số tương ứng theo đúng trình tự (ví dụ: 1234)."
    exp = f"Trình tự đúng theo chuẩn sinh học phân tử là `{seq}`."
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=seq,
        unit="",
        explanation_vi=exp,
        is_sequence=True,
    )


PART1_TEMPLATES = [
    ("g12_mol_p1_dna_structure_melting", g12_mol_p1_dna_structure_melting),
    ("g12_mol_p1_dna_replication", g12_mol_p1_dna_replication),
    ("g12_mol_p1_gene_structure_splicing", g12_mol_p1_gene_structure_splicing),
    ("g12_mol_p1_operon_lac_mutants", g12_mol_p1_operon_lac_mutants),
    ("g12_mol_p1_gel_electrophoresis_mutants", g12_mol_p1_gel_electrophoresis_mutants),
    ("g12_mol_p1_gene_mutation_recombinant", g12_mol_p1_gene_mutation_recombinant),
]

PART3_TEMPLATES = [
    ("g12_mol_p3_enzymes_central_dogma", g12_mol_p3_enzymes_central_dogma),
    ("g12_mol_p3_operon_lac_regions", g12_mol_p3_operon_lac_regions),
    ("g12_mol_p3_mutation_agents_effects", g12_mol_p3_mutation_agents_effects),
]

PART4_TEMPLATES = [
    ("g12_mol_p4_dna_replication_calc", g12_mol_p4_dna_replication_calc),
    ("g12_mol_p4_mrna_combinations", g12_mol_p4_mrna_combinations),
    ("g12_mol_p4_translation_codon_mutation", g12_mol_p4_translation_codon_mutation),
    ("g12_mol_p4_glycoprotein_or_rdna_order", g12_mol_p4_glycoprotein_or_rdna_order),
]
