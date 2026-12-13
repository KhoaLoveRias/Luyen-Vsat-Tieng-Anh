"""Grade 12 Biology - Chromosomal Genetics, Inheritance Laws & Human Genetics (GDPT 2018)."""

from __future__ import annotations

import math
import random
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .. import svg_plotter
from ..utils import (
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    cross_linked,
    fmt_fraction_tex,
    fmt_tex,
    fmt_vn,
    gamete_ratios_linked,
    make_table,
    pedigree_prob_autosomal_recessive,
    pedigree_prob_two_traits,
    recombination_freq_from_aabb,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ===========================================================================
# PART 1: TRUE / FALSE TEMPLATES (6-8 STATEMENT POOLS)
# ===========================================================================
def g12_chr_p1_cell_cycle_dna_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    g1_h, s_h, g2_h, m_h = rng.choice([
        (6.0, 6.0, 4.0, 2.0),
        (8.0, 6.0, 4.0, 2.0),
        (7.0, 7.0, 4.0, 2.0),
    ])
    t1 = g1_h
    t2 = t1 + s_h
    t3 = t2 + g2_h
    t4 = t3 + m_h
    phases = [
        ("G₁", t1, "#DBEAFE"),
        ("S", t2, "#D1FAE5"),
        ("G₂", t3, "#FEF3C7"),
        ("M", t4, "#FEE2E2"),
    ]
    n2 = rng.choice([8, 12, 16, 20, 24])

    fname = f"cell-cycle-dna-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_cell_cycle_dna(phases=phases, base_c=2.0, out_path=asset_dir / fname)

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Ở pha $G_1$, tế bào soma có bộ nhiễm sắc thể ${n2}$ NST đơn ($2n$) tương ứng hàm lượng DNA nhân là $2C$; sang pha $S$, DNA tái bản làm hàm lượng tăng từ $2C$ lên $4C$.",
            True,
            f"Đúng. Pha $S$ thực hiện nhân đôi DNA và tạo NST kép gồm 2 chromatid chị em, đưa hàm lượng DNA nhân từ $2C$ lên $4C$.",
        ),
        (
            f"Tại pha $G_2$ và kì giữa của nguyên phân, mỗi tế bào chứa ${n2}$ NST kép gồm ${2 * n2}$ chromatid chị em dính nhau ở tâm động.",
            True,
            f"Đúng. Sau pha $S$, tế bào có $2n = {n2}$ NST kép $\\Rightarrow 2 \\times {n2} = {2 * n2}$ chromatid.",
        ),
        (
            f"Ở kì sau của nguyên phân, các chromatid chị em tách nhau ở tâm động tạo ra ${2 * n2}$ NST đơn trong tế bào, đồng thời số chromatid lúc này bằng $0$.",
            True,
            f"Đúng. Khi 2 chromatid tách rời thành NST đơn độc lập ở kì sau nguyên phân, tế bào tạm thời có $4n = {2 * n2}$ NST đơn và không còn chromatid.",
        ),
        (
            f"Ở kì sau giảm phân I của cùng loài ($2n = {n2}$), các NST kép tương đồng phân li về hai cực nên mỗi tế bào vẫn có ${n2}$ NST kép và ${2 * n2}$ chromatid.",
            True,
            f"Đúng. Kì sau giảm phân I chỉ tách cặp NST kép tương đồng chứ chưa tách tâm động, nên vẫn còn ${n2}$ NST kép (${2 * n2}$ chromatid).",
        ),
        (
            "Hàm lượng DNA trong nhân giảm từ $4C$ về $2C$ ngay tại pha $G_2$ trước khi tế bào bước vào kì đầu nguyên phân.",
            False,
            "Sai. Suốt pha $G_2$ và các kì đầu, giữa, sau của nguyên phân, hàm lượng DNA của tế bào vẫn là $4C$; chỉ đến kì cuối khi tế bào phân chia thành 2 nhân con mới giảm về $2C$.",
        ),
        (
            f"Thời gian pha $M$ ({int(m_h)} giờ trên tổng {int(t4)} giờ) là pha kéo dài nhất trong toàn bộ chu kì tế bào.",
            False,
            f"Sai. Kì trung gian ($G_1, S, G_2$) chiếm phần lớn chu kì tế bào ({int(t3)} giờ), còn pha $M$ chỉ chiếm {int(m_h)} giờ — ngắn nhất trong các pha.",
        ),
        (
            "Nếu bổ sung chất ức chế tổng hợp nucleotide vào môi trường nuôi cấy, tế bào sẽ bị chặn không hoàn tất được pha $S$.",
            True,
            "Đúng. Pha $S$ cần nguồn nucleotide để tổng hợp mạch DNA mới; thiếu nucleotide làm dừng quá trình tái bản DNA.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Biến đổi hàm lượng DNA qua chu kì tế bào và trạng thái nhiễm sắc thể",
        content=(
            f"Đồ thị dưới đây mô tả sự thay đổi hàm lượng DNA tương đối trong nhân một tế bào soma của loài có bộ NST $2n = {n2}$ "
            f"qua các pha $G_1$, $S$, $G_2$ và $M$ trong chu kì tế bào kéo dài ${int(t4)}$ giờ."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption=f"Hàm lượng DNA tương đối qua các pha của chu kì tế bào ({int(t4)} giờ).",
    )


def g12_chr_p1_aneuploidy_polyploidy_colchicine(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n_base = rng.choice([8, 10, 12])
    n2 = 2 * n_base
    tbl = make_table(
        f"Số lượng nhiễm sắc thể ở tế bào soma của các dạng đột biến thuộc một loài thực vật (2n = {n2})",
        ["Thể đột biến", "Số lượng NST trong tế bào soma", "Cơ chế phát sinh điển hình"],
        [
            ["Thể một (2n - 1)", n2 - 1, "Không phân li 1 cặp NST trong giảm phân tạo giao tử (n - 1) thụ tinh với (n)"],
            ["Thể ba (2n + 1)", n2 + 1, "Không phân li 1 cặp NST trong giảm phân tạo giao tử (n + 1) thụ tinh với (n)"],
            ["Thể tam bội (3n)", 3 * n_base, "Giao tử lưỡng bội (2n) kết hợp với giao tử đơn bội (n)"],
            ["Thể tứ bội (4n)", 4 * n_base, "Xử lí colchicine ức chế thoi phân bào ở lần nguyên phân đầu của hợp tử 2n"],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Hóa chất colchicine tác động bằng cách ức chế sự hình thành các vi ống của thoi phân bào, khiến toàn bộ ${n2}$ NST kép đã nhân đôi không thể phân li về hai cực, tạo tế bào tứ bội ($4n = {4 * n_base}$).",
            True,
            f"Đúng. Colchicine ngăn cản trùng hợp tubulin tạo thoi vô sắc, giúp đa bội hóa tế bào $2n = {n2}$ thành $4n = {4 * n_base}$.",
        ),
        (
            f"Thể tam bội ($3n = {3 * n_base}$) thường không có khả năng sinh giao tử bình thường (bất thụ) nên được ứng dụng tạo các giống cây ăn quả không hạt như dưa hấu, nho tam bội.",
            True,
            "Đúng. Trong giảm phân của thể tam bội, bộ ba NST tương đồng khó bắt cặp và phân li đồng đều nên giao tử tạo thành hầu hết lệch bội bất thụ, cho quả không hạt.",
        ),
        (
            "Hội chứng Down ở người ($47$ NST, có 3 NST số 21) là dạng thể ba ($2n + 1$) thường phát sinh do sự không phân li của cặp NST số 21 trong giảm phân.",
            True,
            "Đúng. Giao tử mang 2 NST số 21 ($n + 1 = 24$) thụ tinh với giao tử bình thường ($n = 23$) tạo hợp tử $2n + 1 = 47$ (Down).",
        ),
        (
            "Thể song nhị bội (dị đa bội $2n_A + 2n_B$) hình thành từ lai xa kèm đa bội hóa thường hoàn toàn bất thụ vì các NST không có cặp tương đồng.",
            False,
            "Sai. Sau khi đa bội hóa con lai xa bất thụ ($n_A + n_B$), mỗi NST đều có bản sao tương đồng ($2n_A + 2n_B$) nên thể song nhị bội giảm phân bình thường và hữu thụ.",
        ),
        (
            "Đột biến mất đoạn NST làm giảm số lượng gene trên NST, thường gây chết hoặc giảm sức sống nghiêm trọng; tuy nhiên mất đoạn nhỏ có thể dùng để loại bỏ gene xấu hoặc lập bản đồ gene.",
            True,
            "Đúng. Mất đoạn lớn gây mất nhiều gene thiết yếu nên gây chết; mất đoạn nhỏ trên NST có thể giúp xác định vị trí gene hoặc loại bỏ gene bất lợi ở cây trồng.",
        ),
        (
            "Đột biến đảo đoạn NST làm thay đổi số lượng nucleotide trên phân tử DNA nhưng không bao giờ ảnh hưởng đến khả năng sinh sản của thể dị hợp.",
            False,
            "Sai. Đảo đoạn chỉ thay đổi trình tự sắp xếp gene mà không làm thay đổi số lượng gene; ở thể dị hợp đảo đoạn, trao đổi chéo trong vòng đảo đoạn có thể tạo giao tử mất/lặp đoạn làm giảm khả năng sinh sản.",
        ),
        (
            "Người mang hội chứng Turner có bộ NST giới tính dạng XXY (47 NST) và biểu hiện kiểu hình nam giới.",
            False,
            "Sai. Hội chứng Turner có kiểu NST giới tính XO (45 NST, thể một $2n - 1$) là nữ giới; kiểu XXY (47 NST) là hội chứng Klinefelter.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Đột biến số lượng và cấu trúc nhiễm sắc thể",
        content=(
            f"Ở một loài thực vật lưỡng bội có bộ NST $2n = {n2}$, bằng các tác nhân gây đột biến và lai tạo, người ta thu được một số thể đột biến "
            f"với số lượng NST trong tế bào soma được thống kê như bảng dưới đây."
        ),
        statements=pool,
        tables=[tbl],
    )


def g12_chr_p1_metabolic_pathway_epistasis(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mode = rng.choice(["9_7", "9_6_1", "9_3_3_1", "12_3_1"])
    fname = f"metabolic-pathway-{code}.svg"

    if mode == "9_7":
        substrates = [
            ("Tiền chất không màu", "#F1F5F9"),
            ("Chất trung gian (trắng)", "#E2E8F0"),
            ("Sắc tố đỏ (tính trạng trội)", "#FEE2E2"),
        ]
        steps = [("Gene A", "Enzyme A", True), ("Gene B", "Enzyme B", True)]
        footnote = "Kiểu gene A-B- tổng hợp đủ cả Enzyme A và B → hoa đỏ; aa-- hoặc --bb → hoa trắng"
        content = (
            "Ở một loài thực vật, màu hoa do hai cặp gene phân li độc lập $A/a$ và $B/b$ cùng chi phối theo chuỗi chuyển hóa sinh hóa hai bước dưới đây. "
            "Các allele lặn $a$ và $b$ mã hóa enzyme mất hoàn toàn hoạt tính."
        )
        pool = [
            (
                "Đây là hiện tượng tương tác bổ sung giữa hai gene không allele, trong đó sản phẩm của cả $A$ và $B$ phối hợp tạo sắc tố đỏ.",
                True,
                "Đúng. Thiếu một trong hai enzyme A hoặc B thì chuỗi chuyển hóa đều bị tắc nghẽn và hoa có màu trắng.",
            ),
            (
                "Cho cây dị hợp tử hai cặp gene ($AaBb$) tự thụ phấn, đời con $F_1$ thu được tỉ lệ kiểu hình $9$ hoa đỏ : $7$ hoa trắng.",
                True,
                "Đúng. $A\\text{-}B\\text{-}$ chiếm $\\frac{9}{16}$ cho hoa đỏ; $3\\,A\\text{-}bb + 3\\,aaB\\text{-} + 1\\,aabb = \\frac{7}{16}$ cho hoa trắng.",
            ),
            (
                "Phép lai giữa hai cây hoa trắng thuần chủng $AAbb \\times aaBB$ sẽ tạo ra đời $F_1$ có $100\\%$ cây hoa đỏ ($AaBb$).",
                True,
                "Đúng. Con lai $AaBb$ nhận allele $A$ từ bố và $B$ từ mẹ nên tạo đủ cả hai enzyme và cho hoa đỏ.",
            ),
            (
                "Trong tổng số cây hoa trắng ở đời $F_1$ của phép lai $AaBb \\times AaBb$, các cây có kiểu gene đồng hợp chiếm tỉ lệ $\\frac{3}{7}$.",
                True,
                "Đúng. Có 3 kiểu gene đồng hợp hoa trắng ($1\\,AAbb, 1\\,aaBB, 1\\,aabb$) trên tổng 7 phần hoa trắng.",
            ),
            (
                "Cho cây $AaBb$ lai phân tích ($\\times aabb$), đời con thu được $50\\%$ hoa đỏ và $50\\%$ hoa trắng.",
                False,
                "Sai. Phép lai $AaBb \\times aabb$ cho $\\frac{1}{4}\\,AaBb$ (hoa đỏ) : $\\frac{3}{4}$ hoa trắng ($25\\%$ đỏ : $75\\%$ trắng).",
            ),
            (
                "Cây mang kiểu gene $AAbb$ có hoa màu đỏ vì Enzyme A đã chuyển hóa xong bước đầu tiên.",
                False,
                "Sai. Kiểu gene $AAbb$ thiếu Enzyme B nên dừng ở chất trung gian màu trắng.",
            ),
        ]
    elif mode == "9_6_1":
        substrates = [
            ("Tiền chất (hạt trắng)", "#F1F5F9"),
            ("Sắc tố trung gian (vàng)", "#FEF3C7"),
            ("Sắc tố nâu đỏ", "#FEE2E2"),
        ]
        steps = [("Gene A", "Enzyme A", True), ("Gene B", "Enzyme B", True)]
        footnote = "A-B-: nâu đỏ; A-bb hoặc aaB-: vàng (tương đương sản phẩm trung gian); aabb: trắng"
        content = (
            "Ở một loài ngô, màu sắc hạt được quy định bởi hai cặp gene phân li độc lập $A/a$ và $B/b$ theo sơ đồ chuyển hóa bên dưới: "
            "khi có cả $A$ và $B$ hạt có màu nâu đỏ; chỉ có $A$ hoặc chỉ có $B$ hạt màu vàng; không có cả hai ($aabb$) hạt màu trắng."
        )
        pool = [
            (
                "Khi cho cây hạt nâu đỏ dị hợp hai cặp gene ($AaBb$) tự thụ phấn, đời $F_1$ phân li theo tỉ lệ $9$ nâu đỏ : $6$ vàng : $1$ trắng.",
                True,
                "Đúng. $9\\,A\\text{-}B\\text{-}$ (nâu đỏ) : $(3\\,A\\text{-}bb + 3\\,aaB\\text{-})$ (vàng) : $1\\,aabb$ (trắng).",
            ),
            (
                "Nếu cho cây $AaBb$ lai phân tích với cây hạt trắng $aabb$, đời con thu được tỉ lệ $1$ hạt nâu đỏ : $2$ hạt vàng : $1$ hạt trắng.",
                True,
                "Đúng. Đời con gồm $1\\,AaBb$ (nâu đỏ) : $1\\,Aabb + 1\\,aaBb$ (2 vàng) : $1\\,aabb$ (trắng).",
            ),
            (
                "Trong số các cây hạt vàng thu được ở $F_1$ từ phép lai $AaBb \\times AaBb$, tỉ lệ cây thuần chủng chiếm $\\frac{1}{3}$.",
                True,
                "Đúng. Trong $6$ phần hạt vàng ($1\\,AAbb + 2\\,Aabb + 1\\,aaBB + 2\\,aaBb$) có $2$ phần thuần chủng ($AAbb, aaBB$), chiếm $\\frac{2}{6} = \\frac{1}{3}$.",
            ),
            (
                "Phép lai $Aabb \\times aaBb$ chỉ tạo ra toàn bộ cây con hạt trắng.",
                False,
                "Sai. Phép lai $Aabb \\times aaBb$ tạo ra $1\\,AaBb$ (nâu đỏ) : $1\\,Aabb$ (vàng) : $1\\,aaBb$ (vàng) : $1\\,aabb$ (trắng), tức $1$ nâu đỏ : $2$ vàng : $1$ trắng.",
            ),
            (
                "Tính trạng màu hạt di truyền theo quy luật một gene có 4 allele đồng trội.",
                False,
                "Sai. Màu hạt do hai cặp gene phân li độc lập tương tác bổ sung kiểu $9:6:1$ quy định.",
            ),
            (
                "Nếu cho hai cây hạt vàng dị hợp tử có kiểu gene khác nhau ($Aabb \\times aaBb$) giao phấn, đời con vẫn có thể xuất hiện $25\\%$ số hạt có kiểu hình mới là nâu đỏ.",
                True,
                "Đúng. Tổ hợp giao tử $Ab$ và $aB$ tạo $\\frac{1}{4}\\,AaBb$ có sắc tố nâu đỏ.",
            ),
        ]
    elif mode == "9_3_3_1":
        substrates = [
            ("Sắc tố trắng (mức 0)", "#F1F5F9"),
            ("Sắc tố vàng (Enzyme A)", "#FEF3C7"),
            ("Sắc tố tím (Enzyme A+B)", "#EDE9FE"),
        ]
        steps = [("Gene A", "Enzyme A", True), ("Gene B", "Enzyme B", True)]
        footnote = "A-B-: tím; A-bb: vàng; aaB- (kết hợp chất nền riêng): hồng; aabb: trắng (9:3:3:1)"
        content = (
            "Ở một loài thực vật, hai cặp gene không allele phân li độc lập $A/a$ và $B/b$ cùng tham gia tổng hợp sắc tố hoa tạo bốn kiểu hình phân biệt: "
            "$A\\text{-}B\\text{-}$ (hoa tím), $A\\text{-}bb$ (hoa vàng), $aaB\\text{-}$ (hoa hồng) và $aabb$ (hoa trắng)."
        )
        pool = [
            (
                "Cho cây hoa tím dị hợp hai cặp gene ($AaBb$) tự thụ phấn, đời con $F_1$ thu được tỉ lệ kiểu hình $9$ tím : $3$ vàng : $3$ hồng : $1$ trắng.",
                True,
                "Đúng. Hai cặp gene phân li độc lập và mỗi tổ hợp quy định một kiểu hình riêng nên phân li đúng tỉ lệ $9:3:3:1$.",
            ),
            (
                "Khi lai hai cây hoa vàng thuần chủng ($AAbb$) với hoa hồng thuần chủng ($aaBB$), đời $F_1$ thu được $100\\%$ cây hoa tím ($AaBb$).",
                True,
                "Đúng. $AAbb \\times aaBB \\to 100\\%\\,AaBb$ mang đủ cả $A$ và $B$ nên có hoa tím.",
            ),
            (
                "Trong tổng số cây hoa tím ở đời $F_1$ của phép lai $AaBb \\times AaBb$, tỉ lệ cây mang kiểu gene dị hợp đúng hai cặp gene là $\\frac{4}{9}$.",
                True,
                "Đúng. Tổng $A\\text{-}B\\text{-}$ là $\\frac{9}{16}$, trong đó $AaBb$ chiếm $\\frac{4}{16}$, nên tỉ lệ là $\\frac{4}{9}$.",
            ),
            (
                "Cho cây hoa tím $AaBb$ giao phấn với cây hoa trắng $aabb$, đời con thu được $100\\%$ cây hoa tím.",
                False,
                "Sai. Phép lai phân tích $AaBb \\times aabb$ cho $1$ tím : $1$ vàng : $1$ hồng : $1$ trắng.",
            ),
            (
                "Mọi cây hoa vàng đều có kiểu gene đồng hợp tử lặn về cặp gene $A/a$.",
                False,
                "Sai. Cây hoa vàng có kiểu gene $A\\text{-}bb$ (mang allele trội $A$ và đồng hợp lặn $bb$).",
            ),
            (
                "Phép lai $Aabb \\times aaBb$ tạo ra $4$ loại kiểu hình với tỉ lệ ngang nhau $1:1:1:1$.",
                True,
                "Đúng. $Aabb \\times aaBb \\to \\frac{1}{4}\\,AaBb$ (tím) : $\\frac{1}{4}\\,Aabb$ (vàng) : $\\frac{1}{4}\\,aaBb$ (hồng) : $\\frac{1}{4}\\,aabb$ (trắng).",
            ),
        ]
    else:  # 12_3_1
        substrates = [
            ("Tiền chất trắng (aabb)", "#F1F5F9"),
            ("Sắc tố vàng (aaB-)", "#FEF3C7"),
            ("Ức chế tạo trắng (A---)", "#E2E8F0"),
        ]
        steps = [("Gene B", "Tổng hợp vàng", True), ("Allele A", "Át chế B", False)]
        footnote = "Allele trội A át chế biểu hiện của B/b → A--- cho quả trắng; aaB- cho quả vàng; aabb cho quả xanh"
        content = (
            "Ở một loài bí ngô, màu sắc vỏ quả do hai cặp gene phân li độc lập $A/a$ và $B/b$ tương tác át chế trội quy định: "
            "allele trội $A$ ức chế sự biểu hiện của locus $B$ làm quả có màu trắng ($A\\text{-}\\text{--}$); khi không có $A$ ($aa$), $B\\text{-}$ quy định quả vàng và $aabb$ quy định quả xanh."
        )
        pool = [
            (
                "Cho cây quả trắng dị hợp hai cặp gene ($AaBb$) tự thụ phấn, đời con $F_1$ thu được tỉ lệ kiểu hình $12$ quả trắng : $3$ quả vàng : $1$ quả xanh.",
                True,
                "Đúng. $A\\text{-}\\text{--}$ chiếm $\\frac{12}{16}$ (trắng); $aaB\\text{-}$ chiếm $\\frac{3}{16}$ (vàng); $aabb$ chiếm $\\frac{1}{16}$ (xanh).",
            ),
            (
                "Lai cây quả trắng thuần chủng $AABB$ với cây quả xanh $aabb$, đời $F_1$ thu được $100\\%$ cây quả trắng ($AaBb$).",
                True,
                "Đúng. $F_1$ có kiểu gene $AaBb$ mang allele át chế $A$ nên biểu hiện quả trắng.",
            ),
            (
                "Trong tổng số cây quả trắng ở đời $F_1$ của phép lai $AaBb \\times AaBb$, cây thuần chủng ($AABB$ và $AAbb$) chiếm tỉ lệ $\\frac{1}{6}$.",
                True,
                "Đúng. Trong $12$ phần quả trắng có $1\\,AABB + 1\\,AAbb = 2$ phần thuần chủng, chiếm $\\frac{2}{12} = \\frac{1}{6}$.",
            ),
            (
                "Phép lai phân tích cây $AaBb$ với cây quả xanh $aabb$ cho đời con tỉ lệ $2$ trắng : $1$ vàng : $1$ xanh.",
                True,
                "Đúng. $AaBb \\times aabb \\to 1\\,AaBb + 1\\,Aabb$ (2 trắng) : $1\\,aaBb$ (1 vàng) : $1\\,aabb$ (1 xanh).",
            ),
            (
                "Nếu đem hai cây quả vàng $aaBb$ tự thụ phấn, đời con sẽ xuất hiện kiểu hình quả trắng chiếm $25\\%$.",
                False,
                "Sai. $aaBb \\times aaBb$ toàn bộ là $aa$ nên không có allele $A$, đời con cho $75\\%$ quả vàng ($aaB\\text{-}$) và $25\\%$ quả xanh ($aabb$).",
            ),
            (
                "Mọi cây quả trắng đều có kiểu gene đồng hợp trội $AABB$.",
                False,
                "Sai. Chỉ cần có ít nhất một allele $A$ ($AA$ hoặc $Aa$) đi kèm bất kì tổ hợp $BB, Bb, bb$ nào đều cho quả trắng (tổng cộng 6 kiểu gene khác nhau).",
            ),
        ]

    if asset_dir is not None:
        svg_plotter.plot_metabolic_pathway(
            substrates=substrates,
            steps=steps,
            footnote=footnote,
            out_path=asset_dir / fname,
        )

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Tương tác gene không allele theo chuỗi chuyển hóa enzyme",
        content=content,
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Sơ đồ chuỗi chuyển hóa và tương tác giữa hai cặp gene A/a và B/b.",
    )


def g12_chr_p1_multiple_alleles_blood(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    tbl = make_table(
        "Thứ bậc trội lặn của 4 allele quy định màu lông thỏ (locus C)",
        ["Allele", "Kiểu gene điển hình", "Kiểu hình màu lông"],
        [
            ["C (trội hoàn toàn so với cả 3 allele sau)", "CC, Ccᶜʰ, Ccʰ, Cc", "Lông xám (agouti)"],
            ["cᶜʰ (Chinchilla)", "cᶜʰcᶜʰ, cᶜʰcʰ, cᶜʰc", "Lông xám bạc (chinchilla)"],
            ["cʰ (Himalaya)", "cʰcʰ, cʰc", "Thân trắng, tai và chóp mũi đen (himalaya)"],
            ["c (bạch tạng)", "cc", "Lông trắng toàn thân (bạch tạng)"],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            "Locus màu lông thỏ có $4$ allele nên trong quần thể lưỡng bội có tối đa $\\frac{4 \\times 5}{2} = 10$ kiểu gene khác nhau, trong đó có $4$ kiểu gene đồng hợp và $6$ kiểu gene dị hợp.",
            True,
            "Đúng. Với $k = 4$ allele tại một locus trên NST thường, số kiểu gene tối đa là $\\frac{k(k+1)}{2} = 10$.",
        ),
        (
            "Phép lai giữa thỏ lông xám ($Cc$) và thỏ chinchilla ($c^{\\text{ch}}c^{\\text{h}}$) cho đời con có tỉ lệ kiểu hình $2$ xám : $1$ chinchilla : $1$ himalaya.",
            True,
            "Đúng. $Cc \\times c^{\\text{ch}}c^{\\text{h}} \\to 1\\,Cc^{\\text{ch}}$ (xám) : $1\\,Cc^{\\text{h}}$ (xám) : $1\\,c^{\\text{ch}}c$ (chinchilla) : $1\\,c^{\\text{h}}c$ (himalaya), tức $2:1:1$.",
        ),
        (
            "Một thỏ cái lông xám và một thỏ đực lông chinchilla giao phối sinh được 1 thỏ con bạch tạng ($cc$); chắc chắn cặp bố mẹ này có kiểu gene lần lượt là $Cc$ và $c^{\\text{ch}}c$.",
            True,
            "Đúng. Con bạch tạng $cc$ nhận 1 allele $c$ từ bố và 1 allele $c$ từ mẹ nên cả hai bố mẹ đều phải dị hợp mang allele $c$.",
        ),
        (
            "Ở thỏ himalaya ($c^{\\text{h}}c^{\\text{h}}$), các vùng đầu mút cơ thể (tai, mũi, bàn chân) có lông màu đen do enzyme tổng hợp melanin chỉ hoạt động ở vùng nhiệt độ thấp hơn thân nhiệt trung tâm.",
            True,
            "Đúng. Đây là ví dụ kinh điển về sự tương tác giữa kiểu gene và nhân tố nhiệt độ môi trường lên mức độ biểu hiện tính trạng.",
        ),
        (
            "Trong hệ nhóm máu ABO ở người (3 allele $I^A = I^B > I^O$), cặp vợ chồng có nhóm máu A và nhóm máu B không bao giờ sinh được con mang nhóm máu O.",
            False,
            "Sai. Nếu bố là $I^A I^O$ (nhóm A) và mẹ là $I^B I^O$ (nhóm B), xác suất sinh con mang nhóm máu O ($I^O I^O$) là $25\\%$.",
        ),
        (
            "Ở tính trạng trội không hoàn toàn (như màu hoa đỏ $AA$, hồng $Aa$, trắng $aa$ ở hoa phấn), phép lai hai cây hoa hồng ($Aa \\times Aa$) cho đời $F_1$ có tỉ lệ kiểu gene trùng khớp với tỉ lệ kiểu hình $1:2:1$.",
            True,
            "Đúng. Vì cá thể dị hợp $Aa$ biểu hiện kiểu hình trung gian riêng biệt nên 3 kiểu gene tương ứng 3 kiểu hình tỉ lệ $1:2:1$.",
        ),
        (
            "Trong hệ nhóm máu ABO, mỗi tế bào soma của một người bình thường có thể mang đồng thời cả 3 allele $I^A, I^B, I^O$ trên cặp NST tương đồng.",
            False,
            "Sai. Đa allele là hiện tượng của quần thể; mỗi cá thể lưỡng bội bình thường chỉ mang tối đa 2 allele của locus đó.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Di truyền đa allele, nhóm máu và trội không hoàn toàn",
        content=(
            "Trong tự nhiên, nhiều locus gene có từ 3 allele trở lên (đa allele) như hệ nhóm máu ABO ở người hay màu lông thỏ (4 allele với thứ tự trội $C > c^{\\text{ch}} > c^{\\text{h}} > c$)."
        ),
        statements=pool,
        tables=[tbl],
    )


def g12_chr_p1_linkage_recombination(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    f_pct = rng.choice([20, 30, 40])
    phase_p = rng.choice(["cis", "trans"])
    ph = cross_linked(phase_p, f_pct, phase_p, f_pct)
    gams = gamete_ratios_linked(phase_p, f_pct)

    p_ab_gam = gams["AB"]
    p_ab_pheno = ph["aabb"]
    p_AB_pheno = ph["A-B-"]
    p_Abb_pheno = ph["A-bb"]

    geno_label = "$\\frac{AB}{ab}$" if phase_p == "cis" else "$\\frac{Ab}{aB}$"
    wrong_pct = 50.0 - float(p_ab_pheno * 100)

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Cơ thể có kiểu gene {geno_label} khi giảm phân có hoán vị với tần số $f = {f_pct}\\%$ tạo ra giao tử mang hai allele trội $\\underline{{AB}}$ chiếm tỉ lệ ${fmt_tex(float(p_ab_gam * 100), 1)}\\%$.",
            True,
            f"Đúng. Giao tử liên kết chiếm $\\frac{{1 - f}}{{2}} = {fmt_tex((100 - f_pct) / 2, 1)}\\%$, giao tử hoán vị chiếm $\\frac{{f}}{{2}} = {fmt_tex(f_pct / 2, 1)}\\%$; "
            f"với kiểu gene {geno_label}, tỉ lệ giao tử $\\underline{{AB}}$ là ${fmt_tex(float(p_ab_gam * 100), 1)}\\%$.",
        ),
        (
            f"Nếu cho hai cơ thể đều có kiểu gene {geno_label} giao phấn với nhau (hoán vị ở cả hai giới với tần số $f = {f_pct}\\%$), kiểu hình lặn về cả hai tính trạng ($\\frac{{ab}}{{ab}}$) ở đời con chiếm tỉ lệ ${fmt_tex(float(p_ab_pheno * 100), 2)}\\%$.",
            True,
            f"Đúng. Tỉ lệ $\\frac{{ab}}{{ab}} = ({fmt_tex(float(gams['ab']), 2)})^2 = {fmt_tex(float(p_ab_pheno), 4)} = {fmt_tex(float(p_ab_pheno * 100), 2)}\\%$.",
        ),
        (
            f"Trong phép lai giữa hai cơ thể {geno_label} nói trên (với $f = {f_pct}\\%$ ở cả hai giới), tỉ lệ kiểu hình mang cả hai tính trạng trội ($A\\text{{-}}B\\text{{-}}$) ở đời con bằng $50\\% + \\%\\frac{{ab}}{{ab}} = {fmt_tex(float(p_AB_pheno * 100), 2)}\\%$.",
            True,
            f"Đúng. Với hai locus dị hợp cùng cặp NST, ta luôn có $\\%(A\\text{{-}}B\\text{{-}}) = 50\\% + \\%(aabb) = 50\\% + {fmt_tex(float(p_ab_pheno * 100), 2)}\\% = {fmt_tex(float(p_AB_pheno * 100), 2)}\\%$.",
        ),
        (
            f"Trong phép lai giữa hai cơ thể {geno_label} nói trên (với $f = {f_pct}\\%$ ở cả hai giới), kiểu hình mang một tính trạng trội và một lặn ($A\\text{{-}}bb$) chiếm tỉ lệ ${fmt_tex(float(p_Abb_pheno * 100), 2)}\\%$.",
            True,
            f"Đúng. Ta có $\\%(A\\text{{-}}bb) = 25\\% - \\%(aabb) = 25\\% - {fmt_tex(float(p_ab_pheno * 100), 2)}\\% = {fmt_tex(float(p_Abb_pheno * 100), 2)}\\%$.",
        ),
        (
            f"Nếu đem cơ thể {geno_label} ($f = {f_pct}\\%$) lai phân tích với cá thể đồng hợp lặn $\\frac{{ab}}{{ab}}$, tỉ lệ kiểu hình $\\frac{{ab}}{{ab}}$ ở đời con là ${fmt_tex(wrong_pct, 1)}\\%$.",
            False,
            f"Sai. Khi lai phân tích, tỉ lệ kiểu hình $\\frac{{ab}}{{ab}}$ bằng đúng tỉ lệ giao tử $\\underline{{ab}}$ của cơ thể dị hợp, tức là ${fmt_tex(float(gams['ab'] * 100), 1)}\\%$.",
        ),
        (
            "Tần số hoán vị gene giữa hai locus trên cùng một nhiễm sắc thể có thể đạt giá trị $75\\%$ nếu khoảng cách giữa hai gene đủ xa.",
            False,
            "Sai. Tần số hoán vị gene luôn nhỏ hơn hoặc bằng $50\\%$ vì trao đổi chéo chỉ xảy ra giữa 2 trong 4 chromatid của cặp NST kép tương đồng tại một điểm.",
        ),
        (
            "Liên kết gene hoàn toàn (không có trao đổi chéo) làm hạn chế xuất hiện biến dị tổ hợp và đảm bảo sự di truyền bền vững của các nhóm tính trạng tốt đi kèm nhau.",
            True,
            "Đúng. Khi hai gene liên kết hoàn toàn trên cùng 1 NST, số loại giao tử giảm xuống còn 2 loại liên kết, duy trì ổn định tổ hợp gene quý.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Liên kết gene và hoán vị gene trên nhiễm sắc thể thường",
        content=(
            f"Ở một loài thực vật, hai cặp gene $A/a$ và $B/b$ cùng nằm trên một cặp nhiễm sắc thể thường, allele trội là trội hoàn toàn. "
            f"Xét một cá thể dị hợp tử hai cặp gene có kiểu gene {geno_label} xảy ra hoán vị gene với tần số $f = {f_pct}\\%$."
        ),
        statements=pool,
    )


def g12_chr_p1_sex_linked_extranuclear(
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
            "Bệnh mù màu đỏ–lục và bệnh máu khó đông ở người do allele lặn nằm trên vùng không tương đồng của NST X quy định, nên nam giới ($X^a Y$) dễ biểu hiện bệnh hơn nữ giới ($X^a X^a$).",
            True,
            "Đúng. Nam giới chỉ cần nhận 1 allele lặn $X^a$ từ mẹ là đã biểu hiện bệnh, trong khi nữ giới phải đồng hợp lặn $X^a X^a$ mới bị bệnh.",
        ),
        (
            "Nếu người bố bị bệnh máu khó đông ($X^h Y$) và người mẹ bình thường không mang allele bệnh ($X^H X^H$), $100\\%$ con trai và con gái của họ đều bình thường về bệnh này.",
            True,
            "Đúng. Con trai nhận $Y$ từ bố và $X^H$ từ mẹ nên là $X^H Y$ (bình thường); con gái nhận $X^h$ từ bố và $X^H$ từ mẹ nên là $X^H X^h$ (bình thường mang allele bệnh).",
        ),
        (
            "Ở phép lai thuận nghịch phát hiện di truyền ngoài nhân (như màu lá đốm ở cây hoa phấn hoặc bệnh ti thể ở người), kiểu hình của đời con $F_1$ luôn giống hoàn toàn kiểu hình của mẹ.",
            True,
            "Đúng. Hợp tử nhận toàn bộ tế bào chất (chứa ti thể, lục lạp) gần như chỉ từ trứng của mẹ nên tính trạng ngoài nhân di truyền theo dòng mẹ.",
        ),
        (
            "Di truyền ngoài nhân tuân theo các quy luật phân li độc lập của Mendel và cho tỉ lệ kiểu hình $3:1$ ở đời $F_2$.",
            False,
            "Sai. DNA ti thể và lục lạp nằm ngoài nhân, phân chia ngẫu nhiên trong tế bào chất nên không cho tỉ lệ phân li $3:1$ như gene trên NST nhân.",
        ),
        (
            "Ở các loài chim, bướm và một số loài cá, giới đực có cặp NST giới tính là XX (đồng giao tử) còn giới cái là XY (dị giao tử).",
            True,
            "Đúng. Ngược với động vật có vú và ruồi giấm (cái XX, đực XY), chim và bướm có kiểu NST giới tính ZZ (đực) – ZW (cái).",
        ),
        (
            "Một người bố bị bệnh do allele lặn trên vùng không tương đồng của NST X sẽ truyền trực tiếp allele gây bệnh đó cho $100\\%$ các con trai của mình.",
            False,
            "Sai. Người bố truyền NST $Y$ cho con trai và truyền NST $X$ cho con gái, nên không bao giờ truyền gene trên vùng không tương đồng của NST $X$ cho con trai.",
        ),
        (
            "Trên vùng tương đồng của cặp NST giới tính X và Y ở người, các gene tồn tại thành từng cặp allele ở cả hai giới và có sự phân li giống như gene trên NST thường trong giảm phân.",
            True,
            "Đúng. Vùng tương đồng có các locus giống nhau trên cả X và Y nên nam và nữ đều có 2 allele cho mỗi gene tại vùng này.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Di truyền liên kết giới tính và di truyền ngoài nhân",
        content=(
            "Ngoài các quy luật di truyền của gene nằm trên nhiễm sắc thể thường, tính trạng của sinh vật còn chịu sự chi phối của các gene "
            "nằm trên nhiễm sắc thể giới tính (X, Y) và các gene nằm ngoài nhân trong ti thể, lục lạp."
        ),
        statements=pool,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def g12_chr_p3_chrom_struct_mutations(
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
            "Đột biến mất đoạn NST",
            "Làm giảm số lượng gene trên NST; ở người mất đoạn vai ngắn NST số 5 gây hội chứng tiếng mèo kêu.",
            "Mất đoạn thường gây hại nặng, nhưng mất đoạn nhỏ có thể dùng loại bỏ gene không mong muốn ở cây trồng.",
        ),
        (
            "Đột biến lặp đoạn NST",
            "Làm tăng số bản sao của một số gene trên NST, tạo nguyên liệu tiến hóa gene mới (ví dụ tăng hoạt tính amylase ở đại mạch).",
            "Lặp đoạn làm tăng cường hoặc giảm bớt mức độ biểu hiện của tính trạng (như mắt dẹt ở ruồi giấm).",
        ),
        (
            "Đột biến đảo đoạn NST",
            "Một đoạn NST đứt ra, quay 180° rồi gắn lại làm thay đổi trình tự sắp xếp các gene nhưng giữ nguyên số lượng gene.",
            "Đảo đoạn góp phần tạo sự sai khác giữa các nòi, tạo nguyên liệu cho quá trình hình thành loài mới.",
        ),
        (
            "Đột biến chuyển đoạn NST",
            "Trao đổi đoạn giữa hai NST không tương đồng; người ta ứng dụng chuyển gene chống chịu sâu bệnh từ loài hoang dại vào cây trồng.",
            "Chuyển đoạn làm thay đổi nhóm gene liên kết và thường làm giảm khả năng sinh sản ở thể dị hợp.",
        ),
    ]
    distractors = [
        (
            "Làm tăng gấp đôi toàn bộ số lượng NST trong nhân thành thể tứ bội 4n nhờ colchicine.",
            "đây là đột biến đa bội (số lượng NST), không phải đột biến cấu trúc NST",
        ),
        (
            "Thay thế 1 cặp A–T bằng cặp G–C do tác nhân 5-BrU mà không thay đổi cấu trúc hiển vi của NST.",
            "đây là đột biến điểm ở cấp độ phân tử (đột biến gene)",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi dạng đột biến cấu trúc nhiễm sắc thể ở cột trái với đặc điểm và hệ quả tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_chr_p3_inheritance_ratios(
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
            "Phép lai AaBb × AaBb cho F₁ tỉ lệ 9 : 3 : 3 : 1",
            "Hai cặp gene phân li độc lập, mỗi cặp quy định một tính trạng và trội hoàn toàn.",
            "9 A-B- : 3 A-bb : 3 aaB- : 1 aabb là tỉ lệ đặc trưng của quy luật phân li độc lập Mendel.",
        ),
        (
            "Phép lai AaBb × AaBb cho F₁ tỉ lệ 9 : 7",
            "Tương tác bổ sung hai cặp gene phân li độc lập cùng quy định một tính trạng màu hoa.",
            "Cần cả A và B cùng có mặt (9/16 A-B-) mới tạo sắc tố; thiếu A hoặc B hoặc cả hai đều cho màu trắng (7/16).",
        ),
        (
            "Phép lai AaBb × AaBb cho F₁ tỉ lệ 12 : 3 : 1",
            "Tương tác át chế trội, trong đó allele trội của locus này át chế sự biểu hiện của locus kia.",
            "12/16 A--- có cùng một kiểu hình do allele A át chế; 3/16 aaB- và 1/16 aabb.",
        ),
        (
            "Phép lai AaBb × AaBb cho F₁ tỉ lệ 1 : 4 : 6 : 4 : 1",
            "Tương tác cộng gộp hai cặp gene quy định tính trạng số lượng (chiều cao, khối lượng).",
            "Số allele trội trong kiểu gene (4, 3, 2, 1, 0 allele trội) phân bố theo hệ số nhị thức 1 : 4 : 6 : 4 : 1.",
        ),
    ]
    distractors = [
        (
            "Di truyền ngoài nhân qua DNA ti thể của mẹ, cho 100% con giống mẹ.",
            "không tạo ra các tỉ lệ phân li 9:7 hay 12:3:1 ở F₁",
        ),
        (
            "Liên kết gene hoàn toàn trên cùng 1 NST ở cả hai giới cho tỉ lệ 1 : 1 : 1 : 1 khi tự thụ phấn.",
            "liên kết hoàn toàn hai dị hợp tự thụ phấn chỉ cho 3:1 (cis) hoặc 1:2:1 (trans)",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi tỉ lệ phân li kiểu hình đời con từ phép lai hai cặp gene dị hợp ở cột trái với quy luật di truyền tương ứng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_chr_p3_cell_division_stages(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n2 = rng.choice([8, 12, 16])
    n1 = n2 // 2
    tbl = make_table(
        f"Xét một loài sinh vật có bộ nhiễm sắc thể lưỡng bội 2n = {n2}",
        ["Thông số", "Giá trị bình thường của loài"],
        [
            ["Số NST trong tế bào soma pha G₁", f"{n2} NST đơn"],
            ["Số NST trong giao tử bình thường", f"{n1} NST đơn"],
        ],
    )
    pairs = [
        (
            "Kì giữa của nguyên phân",
            f"Có {n2} NST kép ({2 * n2} chromatid) xếp thành 1 hàng trên mặt phẳng xích đạo.",
            f"Ở kì giữa nguyên phân, bộ {n2} NST kép đạt độ co xoắn cực đại và xếp 1 hàng.",
        ),
        (
            "Kì sau của nguyên phân",
            f"Có {2 * n2} NST đơn (0 chromatid) đang phân li về hai cực của tế bào.",
            f"Các chromatid tách nhau ở tâm động thành {2 * n2} NST đơn di chuyển về hai cực.",
        ),
        (
            "Kì sau của giảm phân I",
            f"Có {n2} NST kép ({2 * n2} chromatid) phân li theo từng cặp tương đồng về hai cực.",
            f"Giảm phân I phân li các NST kép tương đồng nên tâm động chưa tách, vẫn có {n2} NST kép.",
        ),
        (
            "Kì sau của giảm phân II",
            f"Có {n2} NST đơn (0 chromatid) tách từ các NST kép của tế bào con đơn bội kép.",
            f"Mỗi tế bào bước vào giảm phân II có {n1} NST kép; khi tách tâm động ở kì sau sẽ tạo {n2} NST đơn.",
        ),
    ]
    distractors = [
        (
            f"Có {4 * n2} NST kép ({8 * n2} chromatid) do không hình thành thoi phân bào qua 3 chu kì.",
            "không tương ứng với các kì phân bào bình thường của tế bào 2n",
        ),
        (
            f"Có {n1} NST đơn (0 chromatid) đang xếp thành 2 hàng trên mặt phẳng xích đạo.",
            "NST đơn không xếp thành 2 hàng kép trên mặt phẳng xích đạo",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction=f"Dựa vào dữ kiện loài có 2n = {n2}, ghép mỗi kì phân bào ở cột trái với trạng thái NST và số lượng chromatid đúng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
        tables=[tbl],
    )


# ===========================================================================
# PART 4: PURE-NUMERIC SHORT-ANSWER TEMPLATES
# ===========================================================================
def g12_chr_p4_recombination_freq(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Choose f from {10%, 20%, 30%, 40%} and phase
    f_pct = rng.choice([10, 20, 30, 40])
    phase = rng.choice(["cis", "trans"])
    ph = cross_linked(phase, f_pct, phase, f_pct)
    p_aabb = ph["aabb"]
    # Verify exact inversion matches f_pct / 100
    f_check = recombination_freq_from_aabb(p_aabb, parent_phase=phase, both_sexes_recomb=True)
    assert f_check == Fraction(f_pct, 100)

    p_aabb_pct = float(p_aabb * 100)
    p_AB_pct = float(ph["A-B-"] * 100)
    geno_txt = "$\\frac{AB}{ab}$" if phase == "cis" else "$\\frac{Ab}{aB}$"

    prompt = (
        f"Ở một loài thực vật, hai cặp gene $A/a$ và $B/b$ cùng nằm trên một cặp nhiễm sắc thể thường, allele trội là trội hoàn toàn "
        f"và quá trình giảm phân ở hai giới diễn ra giống nhau. Cho hai cây có cùng kiểu gene {geno_txt} giao phấn với nhau, "
        f"thu được đời con $F_1$ có kiểu hình lặn về cả hai tính trạng ($\\frac{{ab}}{{ab}}$) chiếm tỉ lệ ${fmt_tex(p_aabb_pct, 2)}\\%$. "
        f"Tỉ lệ kiểu hình mang cả hai tính trạng trội ($A\\text{{-}}B\\text{{-}}$) ở đời $F_1$ là bao nhiêu phần trăm? (Làm tròn đến hai chữ số thập phân nếu cần)."
    )
    exp = (
        f"Do $\\%(A\\text{{-}}B\\text{{-}}) = 50\\% + \\%\\frac{{ab}}{{ab}}$ (vì cả hai cặp dị hợp cùng nằm trên 1 cặp NST), "
        f"ta có $\\%(A\\text{{-}}B\\text{{-}}) = 50\\% + {fmt_tex(p_aabb_pct, 2)}\\% = {fmt_tex(p_AB_pct, 2)}\\%$ "
        f"(tương ứng tần số hoán vị $f = {f_pct}\\%$). "
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=p_AB_pct,
        unit="%",
        explanation_vi=exp,
        decimals=2,
    )


def g12_chr_p4_polyploidy_or_chromatid_count(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    n2 = rng.choice([14, 16, 20, 24])
    n1 = n2 // 2
    variant = rng.choice(["tetraploid_anaphase", "trisomy_metaphase_chromatid", "triploid_soma"])
    if variant == "tetraploid_anaphase":
        ans = 4 * n2
        prompt = (
            f"Một loài thực vật có bộ nhiễm sắc thể lưỡng bội $2n = {n2}$. Xử lí các hợp tử $2n$ bằng colchicine ở kì đầu của lần nguyên phân thứ nhất "
            f"tạo ra các thể tứ bội ($4n$) phát triển thành cây trưởng thành. Ở kì sau của quá trình nguyên phân bình thường, một tế bào soma của cây tứ bội này "
            f"chứa bao nhiêu nhiễm sắc thể đơn?"
        )
        exp = (
            f"Cây tứ bội có bộ NST $4n = {2 * n2}$ NST đơn ở pha $G_1$. Khi bước vào kì sau nguyên phân, các NST kép nhân đôi tách nhau ở tâm động nên tế bào tạm thời chứa $8n = {ans}$ NST đơn."
        )
        unit = "NST"
    elif variant == "trisomy_metaphase_chromatid":
        ans = 2 * (n2 + 1)
        prompt = (
            f"Ở một loài thực vật có bộ NST lưỡng bội $2n = {n2}$, một tế bào sinh dưỡng thuộc thể ba ($2n + 1$) đang ở kì giữa của quá trình nguyên phân bình thường. "
            f"Trong tế bào này có tổng cộng bao nhiêu chromatid?"
        )
        exp = (
            f"Thể ba có bộ NST $2n + 1 = {n2 + 1}$ NST. Tại kì giữa nguyên phân, tất cả các NST đều ở trạng thái kép gồm $2$ chromatid $\\Rightarrow {n2 + 1} \\times 2 = {ans}$ chromatid."
        )
        unit = "chromatid"
    else:
        ans = 3 * n1
        prompt = (
            f"Một loài cây ăn quả có bộ NST lưỡng bội $2n = {n2}$. Khi lai giữa cây tứ bội ($4n$) với cây lưỡng bội ($2n$) cùng loài, "
            f"người ta thu được các cây tam bội ($3n$) không hạt. Trong một tế bào rễ đang ở pha $G_1$ của cây tam bội này có bao nhiêu nhiễm sắc thể?"
        )
        exp = (
            f"Bộ đơn bội $n = {n1}$. Cây tam bội $3n$ có số NST trong tế bào soma ở pha $G_1$ là $3 \\times {n1} = {ans}$ NST."
        )
        unit = "NST"

    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans,
        unit=unit,
        explanation_vi=exp,
        decimals=0,
    )


def g12_chr_p4_pedigree_prob(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Clean 3-generation pedigree with SVG (or matching exact diagram 1..15)
    # In plot_pedigree:
    # 1(M) x 2(F) -> 6(F), 7(M)
    # 3(M) x 4(F) -> 8(F), 9(M)
    # 5(M) x 6(F) -> 11(M), 12(F)
    # 7(M) x 8(F) -> 13(M), 14(F)
    # 9(M) x 10(F) -> 15(M)
    # Parameterize:
    # Disease P (autosomal recessive a): 2=p(aa), 9=p(aa), 15=pq(aa bb); 3,4 normal -> Aa x Aa -> 8 has 2/3 Aa, 1/3 AA. 7 has mother 2(aa) -> 7=Aa.
    # State explicitly in prompt: 5 does NOT carry P allele (AA), and 7 does NOT carry Q allele (BB).
    # Wait: let's vary which couple / target is asked so it stays fresh across exams!
    pheno = {
        "1": "normal", "2": "p", "3": "normal", "4": "q",
        "5": "normal", "6": "normal", "7": "normal", "8": "normal", "9": "p", "10": "normal",
        "11": "normal", "12": "q", "13": "normal", "14": "normal", "15": "pq",
    }
    fname = f"pedigree-pq-p4-q{number}.svg"
    if asset_dir is not None:
        svg_plotter.plot_pedigree(phenotypes=pheno, out_path=asset_dir / fname)

    # Exact math for couple III12 x III13:
    # P: III12 has P(Aa) = 1/2 (from II5=AA x II6=Aa); III13 has P(Aa) = 3/5 (from II7=Aa x II8=(1/3 AA, 2/3 Aa) conditioned on normal)
    # Q: III12 is bb (100% affected Q); III13 has P(Bb) = 1/2 (from II7=BB x II8=Bb because I4=bb)
    p_aa, _ = pedigree_prob_autosomal_recessive(Fraction(1, 2), Fraction(3, 5), target="affected")
    p_bb = Fraction(1, 2) * Fraction(1, 2)  # 1/4
    ask_choice = rng.choice(["both_normal_pct", "at_least_one_pct", "both_affected_pct"])

    if ask_choice == "both_normal_pct":
        prob = pedigree_prob_two_traits(p_aa, p_bb, want_p=False, want_q=False)
        ans_pct = round(float(prob) * 100.0, 2)
        ask_txt = "sinh được đứa con đầu lòng không bị cả hai bệnh P và Q"
    elif ask_choice == "at_least_one_pct":
        prob_norm = pedigree_prob_two_traits(p_aa, p_bb, want_p=False, want_q=False)
        prob = Fraction(1, 1) - prob_norm
        ans_pct = round(float(prob) * 100.0, 2)
        ask_txt = "sinh được đứa con đầu lòng bị ít nhất một trong hai bệnh P hoặc Q"
    else:
        prob = pedigree_prob_two_traits(p_aa, p_bb, want_p=True, want_q=True)
        ans_pct = round(float(prob) * 100.0, 2)
        ask_txt = "sinh được đứa con đầu lòng bị đồng thời cả hai bệnh P và Q"

    prompt = (
        f"Phả hệ dưới đây theo dõi sự di truyền của hai bệnh P và Q (mỗi bệnh do một gene gồm 2 allele phân li độc lập quy định). "
        f"Biết rằng người số $5$ không mang allele gây bệnh P và người số $7$ không mang allele gây bệnh Q. "
        f"Nếu người $\\text{{III}}_{{12}}$ kết hôn với người $\\text{{III}}_{{13}}$, xác suất cặp vợ chồng này {ask_txt} là bao nhiêu phần trăm? "
        f"(Làm tròn kết quả đến hàng phần trăm)."
    )
    exp = (
        f"Từ $\\text{{I}}_3 \\times \\text{{I}}_4$ bình thường sinh $\\text{{II}}_9$ bị P và $\\text{{I}}_2$ bị P sinh $\\text{{II}}_7$ bình thường $\\Rightarrow$ P do allele lặn trên NST thường ($a$). "
        f"Từ $\\text{{II}}_5 \\times \\text{{II}}_6$ bình thường sinh con gái $\\text{{III}}_{{12}}$ bị Q $\\Rightarrow$ Q do allele lặn trên NST thường ($b$). "
        f"Xét bệnh P: $\\text{{II}}_5\\,(AA) \\times \\text{{II}}_6\\,(Aa) \\Rightarrow \\text{{III}}_{{12}}$ có tỉ lệ $\\frac{{1}}{{2}}\\,Aa$; "
        f"$\\text{{II}}_7\\,(Aa) \\times \\text{{II}}_8\\,(\\frac{{1}}{{3}}\\,AA : \\frac{{2}}{{3}}\\,Aa)$ cho $\\text{{III}}_{{13}}$ bình thường có tỉ lệ $\\frac{{3}}{{5}}\\,Aa$. "
        f"Do đó xác suất con bị P $= \\frac{{1}}{{4}} \\cdot \\frac{{1}}{{2}} \\cdot \\frac{{3}}{{5}} = \\frac{{3}}{{40}}$, không bị P $= \\frac{{37}}{{40}}$. "
        f"Xét bệnh Q: $\\text{{III}}_{{12}}$ là $bb$, $\\text{{III}}_{{13}}$ ($\\text{{II}}_7\\,BB \\times \\text{{II}}_8\\,Bb$) có $\\frac{{1}}{{2}}\\,Bb \\Rightarrow$ con bị Q $= \\frac{{1}}{{4}}$, không bị Q $= \\frac{{3}}{{4}}$. "
        f"Xác suất cần tìm $= {fmt_fraction_tex(prob)} = {fmt_tex(ans_pct, 2)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_pct,
        unit="%",
        explanation_vi=exp,
        decimals=2,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Sơ đồ phả hệ 3 thế hệ khảo sát hai bệnh P và Q.",
    )


def g12_chr_p4_polygenic_or_multiple_allele(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    mode = rng.choice(["polygenic", "multiple_allele_genotypes"])
    if mode == "polygenic":
        n_loci = rng.choice([2, 3])
        base_h = rng.choice([100, 120, 140])
        step_cm = rng.choice([5, 10])
        # Cross AaBb x AaBb (n_loci=2, 4 alleles max) or AaBbDd x AaBbDd (n_loci=3, 6 alleles max)
        total_alleles = 2 * n_loci
        k_dom = rng.choice(list(range(1, total_alleles)))
        target_h = base_h + k_dom * step_cm
        ways = math.comb(total_alleles, k_dom)
        denom = 4 ** n_loci
        pct = round(ways * 100.0 / denom, 2)
        parents_g = "AaBb \\times AaBb" if n_loci == 2 else "AaBbDd \\times AaBbDd"
        prompt = (
            f"Ở một loài cây, chiều cao thân do ${n_loci}$ cặp gene phân li độc lập tác động cộng gộp quy định. "
            f"Cây đồng hợp lặn không mang allele trội nào cao ${base_h}\\text{{ cm}}$, cứ mỗi allele trội trong kiểu gene làm cây cao thêm ${step_cm}\\text{{ cm}}$. "
            f"Cho phép lai ${parents_g}$, thu được đời $F_1$. Tỉ lệ cây có chiều cao ${target_h}\\text{{ cm}}$ ở đời $F_1$ chiếm bao nhiêu phần trăm? "
            f"(Làm tròn đến hàng phần trăm)."
        )
        exp = (
            f"Số allele trội cần có để cây cao ${target_h}\\text{{ cm}}$ là $k = \\frac{{{target_h} - {base_h}}}{{{step_cm}}} = {k_dom}$ allele trội trong tổng số ${total_alleles}$ vị trí allele. "
            f"Xác suất thu được kiểu gene có đúng ${k_dom}$ allele trội từ phép lai ${parents_g}$ là "
            f"$\\frac{{C_{{{total_alleles}}}^{{{k_dom}}}}}{{2^{{{total_alleles}}}}} = \\frac{{{ways}}}{{{denom}}} = {fmt_tex(pct, 2)}\\%$."
        )
        unit = "%"
        decimals = 2
        ans: Any = pct
    else:
        k1 = rng.choice([3, 4, 5])
        k2 = rng.choice([2, 3, 4])
        # Two independent loci on autosomes -> total genotypes = k1*(k1+1)/2 * k2*(k2+1)/2
        g1 = k1 * (k1 + 1) // 2
        g2 = k2 * (k2 + 1) // 2
        ans = g1 * g2
        prompt = (
            f"Ở một loài thực vật lưỡng bội, xét hai gene nằm trên hai cặp nhiễm sắc thể thường khác nhau: "
            f"gene thứ nhất có ${k1}$ allele và gene thứ hai có ${k2}$ allele. Theo lí thuyết, trong quần thể có thể hình thành tối đa bao nhiêu loại kiểu gene khác nhau về hai gene nói trên?"
        )
        exp = (
            f"Số kiểu gene tối đa của gene 1 $= \\frac{{{k1}({k1}+1)}}{{2}} = {g1}$; của gene 2 $= \\frac{{{k2}({k2}+1)}}{{2}} = {g2}$. "
            f"Do hai gene phân li độc lập nên tổng số kiểu gene tối đa $= {g1} \\times {g2} = {ans}$."
        )
        unit = "kiểu gene"
        decimals = 0

    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans,
        unit=unit,
        explanation_vi=exp,
        decimals=decimals,
    )


PART1_TEMPLATES = [
    ("g12_chr_p1_cell_cycle_dna_graph", g12_chr_p1_cell_cycle_dna_graph),
    ("g12_chr_p1_aneuploidy_polyploidy_colchicine", g12_chr_p1_aneuploidy_polyploidy_colchicine),
    ("g12_chr_p1_metabolic_pathway_epistasis", g12_chr_p1_metabolic_pathway_epistasis),
    ("g12_chr_p1_multiple_alleles_blood", g12_chr_p1_multiple_alleles_blood),
    ("g12_chr_p1_linkage_recombination", g12_chr_p1_linkage_recombination),
    ("g12_chr_p1_sex_linked_extranuclear", g12_chr_p1_sex_linked_extranuclear),
]

PART3_TEMPLATES = [
    ("g12_chr_p3_chrom_struct_mutations", g12_chr_p3_chrom_struct_mutations),
    ("g12_chr_p3_inheritance_ratios", g12_chr_p3_inheritance_ratios),
    ("g12_chr_p3_cell_division_stages", g12_chr_p3_cell_division_stages),
]

PART4_TEMPLATES = [
    ("g12_chr_p4_recombination_freq", g12_chr_p4_recombination_freq),
    ("g12_chr_p4_polyploidy_or_chromatid_count", g12_chr_p4_polyploidy_or_chromatid_count),
    ("g12_chr_p4_pedigree_prob", g12_chr_p4_pedigree_prob),
    ("g12_chr_p4_polygenic_or_multiple_allele", g12_chr_p4_polygenic_or_multiple_allele),
]
