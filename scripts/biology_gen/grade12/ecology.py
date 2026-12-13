"""Grade 12 Biology - Ecology & Environment (GDPT 2018)."""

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
    ecological_efficiency,
    fmt_tex,
    fmt_vn,
    make_table,
    mark_recapture_estimate,
    population_density,
)


def _asset_url(prefix: str, filename: str) -> str:
    return f"{prefix.rstrip('/')}/{filename}"


# ===========================================================================
# PART 1: TRUE / FALSE TEMPLATES (6-8 STATEMENT POOLS)
# ===========================================================================
def g12_eco_p1_age_pyramid_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Parameterize 3 cohorts slightly while keeping A=young, B=stable, C=declining
    r_a = rng.choice([(1.0, 0.68, 0.36), (1.0, 0.65, 0.30)])
    r_b = rng.choice([(0.76, 0.72, 0.44), (0.78, 0.74, 0.48)])
    r_c = rng.choice([(0.42, 0.68, 0.86), (0.40, 0.66, 0.84)])

    pct_a_pre = int(round(r_a[0] / sum(r_a) * 100))
    pct_b_pre = int(round(r_b[0] / sum(r_b) * 100))
    pct_b_rep = int(round(r_b[1] / sum(r_b) * 100))
    pct_c_pre = int(round(r_c[0] / sum(r_c) * 100))
    pct_c_post = int(round(r_c[2] / sum(r_c) * 100))

    fname = f"age-pyramid-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_age_pyramid(
            pyramids=(
                ("A. Tháp phát triển (Trẻ)", r_a),
                ("B. Tháp ổn định", r_b),
                ("C. Tháp suy giảm (Già hóa)", r_c),
            ),
            out_path=asset_dir / fname,
        )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Tháp tuổi A có đáy rộng (nhóm tuổi trước sinh sản chiếm tỉ lệ cao nhất ${pct_a_pre}\\%$), đặc trưng cho quần thể trẻ đang tăng nhanh kích thước.",
            True,
            f"Đúng. Nhóm trước sinh sản chiếm ưu thế (${pct_a_pre}\\%$) tạo nguồn bổ sung dồi dào cho nhóm đang sinh sản nên tốc độ sinh lớn hơn tử vong.",
        ),
        (
            f"Tháp tuổi B có tỉ lệ nhóm trước sinh sản (${pct_b_pre}\\%$) xấp xỉ nhóm đang sinh sản (${pct_b_rep}\\%$), phản ánh quần thể ở trạng thái cân bằng ổn định.",
            True,
            "Đúng. Mức sinh và mức tử cân bằng nhau giúp số lượng cá thể quần thể ổn định qua các năm.",
        ),
        (
            f"Tháp tuổi C có nhóm trước sinh sản thu hẹp (${pct_c_pre}\\%$) và nhóm sau sinh sản chiếm tỉ lệ cao (${pct_c_post}\\%$), cảnh báo quần thể đang bị già hóa và suy giảm.",
            True,
            "Đúng. Lượng cá thể bước vào tuổi sinh sản ngày càng ít nên tốc độ sinh thấp hơn tử vong, quần thể có nguy cơ suy giảm mạnh.",
        ),
        (
            "Trong quản lí nghề cá bền vững, nếu mẻ lưới khảo sát có cấu trúc tuổi giống tháp C, cần tăng cường đánh bắt triệt để cá non để cân bằng lại tháp tuổi.",
            False,
            "Sai. Tháp C cho thấy quần thể đang thiếu hụt nghiêm trọng cá thể non; cần giảm cường độ đánh bắt hoặc đóng mùa vụ để quần thể phục hồi.",
        ),
        (
            "Tháp tuổi cho biết chính xác số lượng cá thể trên mỗi hecta diện tích phân bố của quần thể.",
            False,
            "Sai. Tháp tuổi biểu diễn cơ cấu tỉ lệ các nhóm tuổi sinh thái (tuổi sinh lí/sinh thái), không trực tiếp cho biết mật độ tuyệt đối trên đơn vị diện tích.",
        ),
        (
            "Ở tháp tuổi A, nhóm tuổi sau sinh sản là nhóm trực tiếp đóng góp số lượng con cái nhiều nhất cho thế hệ kế tiếp.",
            False,
            "Sai. Nhóm tuổi sau sinh sản đã hết khả năng sinh sản; nhóm đang sinh sản mới trực tiếp quyết định mức sinh sản của quần thể.",
        ),
        (
            "Việc phân tích tháp tuổi giúp các nhà bảo tồn dự báo xu hướng biến động kích thước quần thể trong tương lai gần.",
            True,
            "Đúng. Hình dạng đáy và thân tháp tuổi là chỉ thị nhạy bén để dự báo quần thể sắp tăng trưởng, ổn định hay suy thoái.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Tháp tuổi sinh thái và khai thác bền vững quần thể",
        content=(
            "Hình vẽ dưới đây minh họa ba dạng tháp tuổi (A, B, C) thu được khi khảo sát cấu trúc tuổi của ba quần thể cá biển khác nhau "
            "theo ba nhóm tuổi sinh thái: trước sinh sản, đang sinh sản và sau sinh sản."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Ba dạng tháp tuổi phát triển (A), ổn định (B) và suy giảm (C).",
    )


def g12_eco_p1_predator_prey_fluctuation(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    pair_choice = rng.choice([
        ("Thỏ rừng (con mồi)", "Linh miêu (vật ăn thịt)"),
        ("Gà gô xám (con mồi)", "Chim cắt săn mồi"),
    ])
    fname = f"predator-prey-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_predator_prey(
            prey_name=pair_choice[0],
            predator_name=pair_choice[1],
            out_path=asset_dir / fname,
        )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Dao động số lượng giữa quần thể {pair_choice[0]} và {pair_choice[1]} là kiểu biến động theo chu kì nhiều năm.",
            True,
            "Đúng. Biểu đồ cho thấy đỉnh và đáy số lượng của cả hai quần thể lặp lại tuần hoàn qua các chu kì nhiều năm.",
        ),
        (
            f"Đỉnh cực đại của quần thể {pair_choice[1]} luôn xuất hiện chậm pha hơn đỉnh cực đại của quần thể {pair_choice[0]}.",
            True,
            "Đúng. Khi nguồn thức ăn (con mồi) đạt đỉnh, vật ăn thịt có điều kiện sinh sản tăng số lượng và đạt đỉnh sau một khoảng thời gian trễ pha.",
        ),
        (
            "Quan hệ vật ăn thịt – con mồi là nhân tố sinh thái hữu sinh phụ thuộc mật độ, góp phần điều chỉnh kích thước hai quần thể quanh trạng thái cân bằng.",
            True,
            "Đúng. Đây là cơ chế khống chế sinh học giúp loại bỏ cá thể yếu, bệnh và ngăn quần thể con mồi bùng phát vượt sức chứa môi trường.",
        ),
        (
            "Biến động số lượng tảo biển bùng phát vào mùa hè rồi suy giảm vào mùa đông là ví dụ về biến động không theo chu kì.",
            False,
            "Sai. Sự thay đổi theo mùa (xuân–hè–thu–đông) là biến động theo chu kì mùa; biến động không theo chu kì xảy ra do thiên tai, cháy rừng, lũ lụt đột ngột.",
        ),
        (
            "Sự di chuyển lên xuống theo thủy triều của các loài động vật vùng triều thuộc kiểu biến động theo chu kì tuần trăng (hoặc ngày đêm).",
            True,
            "Đúng. Thủy triều chịu ảnh hưởng trực tiếp của chu kì Mặt Trăng, tạo nên biến động hoạt động và mật độ sinh vật vùng triều theo chu kì.",
        ),
        (
            "Nếu loại bỏ hoàn toàn vật ăn thịt ra khỏi khu rừng, kích thước quần thể con mồi sẽ tăng mãi theo đường cong chữ J đến vô cực mà không bị yếu tố nào kìm hãm.",
            False,
            "Sai. Khi mật độ con mồi tăng quá cao, chúng bị giới hạn bởi sức chứa môi trường (cạn kiệt thức ăn thực vật, thiếu nơi ở và bùng phát dịch bệnh).",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Biến động số lượng cá thể của quần thể và khống chế sinh học",
        content=(
            f"Biểu đồ dưới đây ghi nhận sự biến động kích thước quần thể {pair_choice[0]} và quần thể {pair_choice[1]} "
            f"tại một khu bảo tồn thiên nhiên ôn đới trong giai đoạn 1990–2020."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption=f"Biến động số lượng quần thể {pair_choice[0]} và {pair_choice[1]}.",
    )


def g12_eco_p1_population_features_density(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    area_ha = rng.choice([250, 400, 500])
    d1 = rng.choice([12, 16, 20])
    d2 = d1 + rng.choice([6, 8])
    d3 = d2 - rng.choice([4, 6])
    n1 = area_ha * d1
    n2 = area_ha * d2

    tbl = make_table(
        f"Mật độ cá thể của một quần thể hươu sao tại khu bảo tồn rộng {area_ha} ha qua 3 năm",
        ["Năm khảo sát", "Mật độ trung bình (cá thể/ha)", "Tỉ lệ đực : cái", "Kiểu phân bố phổ biến"],
        [
            ["Năm 2022", d1, "1 : 1,2", "Theo nhóm"],
            ["Năm 2023", d2, "1 : 1,5", "Theo nhóm"],
            ["Năm 2024", d3, "1 : 1,1", "Theo nhóm"],
        ],
    )

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Kích thước quần thể hươu sao vào năm 2022 là {n1} cá thể và tăng lên {n2} cá thể vào năm 2023.",
            True,
            f"Đúng. Kích thước quần thể $N = D \\times S$: năm 2022 là ${d1} \\times {area_ha} = {n1}$; năm 2023 là ${d2} \\times {area_ha} = {n2}$ cá thể.",
        ),
        (
            "Mật độ cá thể là một trong những đặc trưng cơ bản nhất của quần thể vì nó phản ánh mức độ sử dụng nguồn sống của môi trường và tần số gặp gỡ giữa các cá thể.",
            True,
            "Đúng. Mật độ cá thể ảnh hưởng trực tiếp tới cạnh tranh cùng loài, khả năng sinh sản và mức độ lan truyền dịch bệnh.",
        ),
        (
            "Kiểu phân bố theo nhóm (phổ biến nhất trong tự nhiên) giúp các cá thể hỗ trợ nhau tìm kiếm thức ăn và chống lại vật ăn thịt hiệu quả hơn.",
            True,
            "Đúng. Phân bố theo nhóm thường gặp khi nguồn sống phân bố không đều và các cá thể có tập tính tụ họp bầy đàn.",
        ),
        (
            "Khi nguồn sống đồng nhất và các cá thể có sự cạnh tranh gay gắt về lãnh thổ (như chim hải âu làm tổ hoặc cây thông trong rừng trồng), quần thể thường có kiểu phân bố đồng đều.",
            True,
            "Đúng. Phân bố đồng đều làm giảm mức độ cạnh tranh gay gắt giữa các cá thể trong quần thể.",
        ),
        (
            "Tỉ lệ giới tính của mọi loài động vật đều cố định tuyệt đối ở mức 1 : 1 suốt cả vòng đời và không bao giờ chịu ảnh hưởng của nhiệt độ hay tập tính.",
            False,
            "Sai. Tỉ lệ giới tính có thể thay đổi theo tuổi, mùa sinh sản hoặc điều kiện môi trường (ví dụ nhiệt độ ấp trứng ở nhiều loài rùa, cá sấu quyết định giới tính con non).",
        ),
        (
            "Khi kích thước quần thể giảm xuống dưới mức tối thiểu, khả năng giao phối cận huyết giảm mạnh giúp quần thể nhanh chóng bùng nổ số lượng.",
            False,
            "Sai. Dưới kích thước tối thiểu, cơ hội gặp gỡ sinh sản giảm, giao phối gần tăng lên khiến quần thể suy thoái và dễ diệt vong.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Các đặc trưng cơ bản của quần thể sinh vật",
        content=(
            f"Các nhà sinh thái học theo dõi mật độ, tỉ lệ giới tính và kiểu phân bố không gian của một quần thể hươu sao "
            f"sinh sống ổn định trong khu bảo tồn thiên nhiên có diện tích ${area_ha}\\text{{ ha}}$ qua 3 năm liên tiếp."
        ),
        statements=pool,
        tables=[tbl],
    )


def g12_eco_p1_community_interactions_keystone(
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
            "Quan hệ giữa vi khuẩn *Rhizobium* trong nốt sần và cây họ Đậu là quan hệ cộng sinh, trong đó cả hai loài đều có lợi và gắn bó chặt chẽ với nhau.",
            True,
            "Đúng. Vi khuẩn cung cấp nitrogen cố định được cho cây đậu, còn cây đậu cung cấp chất hữu cơ và môi trường sống cho vi khuẩn.",
        ),
        (
            "Tảo giáp nở hoa tiết độc tố làm cá và tôm chết hàng loạt trong ao nuôi là ví dụ về quan hệ ức chế – cảm nhiễm (một loài vô tình gây hại cho loài khác).",
            True,
            "Đúng. Tảo không thu lợi trực tiếp từ việc giết cá tôm nhưng chất tiết của nó gây hại nghiêm trọng cho loài khác (ức chế – cảm nhiễm).",
        ),
        (
            "Loài chủ chốt (keystone species) dù có sinh khối không lớn nhất nhưng lại kiểm soát cấu trúc và duy trì độ đa dạng loài của cả quần xã; nếu mất đi sẽ làm suy giảm mạnh đa dạng sinh học.",
            True,
            "Đúng. Ví dụ sao biển ăn thịt hay rái cá biển giữ cho một loài cạnh tranh ưu thế không loại trừ hết các loài khác, bảo vệ đa dạng quần xã.",
        ),
        (
            "Trồng xen canh các loài cây có nhu cầu ánh sáng và độ sâu bộ rễ khác nhau (phân hóa ổ sinh thái) giúp tận dụng tối đa tài nguyên và hạn chế cạnh tranh loại trừ.",
            True,
            "Đúng. Phân li ổ sinh thái không gian (tầng tán, tầng rễ) và dinh dưỡng là cơ sở khoa học của mô hình xen canh, đa canh bền vững.",
        ),
        (
            "Trong quan hệ hội sinh (như cá ép bám vào cá lớn hoặc phong lan bám trên thân cây gỗ), cả hai loài đều bắt buộc phải sống chung mới tồn tại được.",
            False,
            "Sai. Trong hội sinh, một loài có lợi còn loài kia không có lợi cũng không bị hại (không phải hai bên đều bắt buộc như cộng sinh chặt chẽ).",
        ),
        (
            "Sử dụng thiên địch (như ong mắt đỏ diệt sâu đục thân hoặc bọ rùa diệt rệp) là biện pháp kiểm soát sinh học dựa trên quan hệ đối kháng, giúp giảm ô nhiễm thuốc bảo vệ thực vật.",
            True,
            "Đúng. Thiên địch khống chế sinh học mật độ sâu hại an toàn, thân thiện môi trường.",
        ),
        (
            "Hai loài có ổ sinh thái trùng nhau hoàn toàn sống chung lâu dài trong một môi trường hạn chế nguồn sống sẽ cùng phát triển cực đại đồng thời mà không bao giờ cạnh tranh.",
            False,
            "Sai. Theo nguyên lí cạnh tranh loại trừ (Gause), hai loài trùng hoàn toàn ổ sinh thái cạnh tranh gay gắt dẫn đến một loài thắng thế và loài kia bị loại bỏ hoặc phải phân hóa ổ sinh thái.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Quan hệ giữa các loài, loài chủ chốt và ứng dụng ổ sinh thái",
        content=(
            "Trong quần xã sinh vật, các loài tương tác với nhau thông qua mạng lưới các mối quan hệ hỗ trợ và đối kháng, "
            "cùng với sự phân hóa ổ sinh thái tạo nên cấu trúc ổn định và độ đa dạng sinh học đặc trưng."
        ),
        statements=pool,
    )


def g12_eco_p1_energy_pyramid_foodweb(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    e1 = rng.choice([100000, 120000, 150000])
    e2 = int(e1 * 0.1)
    e3 = int(e2 * 0.12)
    e4 = int(e3 * 0.125)
    eff_21 = ecological_efficiency(e2, e1)
    eff_32 = ecological_efficiency(e3, e2)
    eff_43 = ecological_efficiency(e4, e3)

    levels = (
        ("Bậc 1: Sinh vật sản xuất", f"{e1:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e1 - e2:,} kcal".replace(",", " ")),
        ("Bậc 2: SV tiêu thụ bậc 1", f"{e2:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e2 - e3:,} kcal".replace(",", " ")),
        ("Bậc 3: SV tiêu thụ bậc 2", f"{e3:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e3 - e4:,} kcal".replace(",", " ")),
        ("Bậc 4: SV tiêu thụ bậc 3", f"{e4:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e4:,} kcal".replace(",", " ")),
    )
    fname = f"energy-pyramid-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_energy_pyramid(levels=levels, out_path=asset_dir / fname)

    pool: List[Tuple[str, bool, str]] = [
        (
            f"Hiệu suất sinh thái truyền năng lượng từ bậc dinh dưỡng cấp 1 lên bậc cấp 2 là ${fmt_tex(float(eff_21), 1)}\\%$, và từ bậc cấp 2 lên bậc cấp 3 là ${fmt_tex(float(eff_32), 1)}\\%$.",
            True,
            f"Đúng. $H_{{2/1}} = \\frac{{{e2}}}{{{e1}}} \\times 100\\% = {fmt_tex(float(eff_21), 1)}\\%$; $H_{{3/2}} = \\frac{{{e3}}}{{{e2}}} \\times 100\\% = {fmt_tex(float(eff_32), 1)}\\%$.",
        ),
        (
            "Phần lớn năng lượng (khoảng 85–90%) bị thất thoát qua mỗi bậc dinh dưỡng dưới dạng nhiệt hô hấp, chất thải và phần sinh vật không được tiêu thụ hết.",
            True,
            "Đúng. Do thất thoát lớn ở mỗi mắt xích nên tháp năng lượng luôn có dạng đáy rộng đỉnh hẹp chuẩn mực và số bậc dinh dưỡng thường chỉ từ 4 đến 5 bậc.",
        ),
        (
            f"Hiệu suất sinh thái từ bậc dinh dưỡng cấp 3 lên bậc cấp 4 đạt ${fmt_tex(float(eff_43), 1)}\\%$.",
            True,
            f"Đúng. $H_{{4/3}} = \\frac{{{e4}}}{{{e3}}} \\times 100\\% = {fmt_tex(float(eff_43), 1)}\\%$.",
        ),
        (
            "Năng lượng trong hệ sinh thái được tuần hoàn khép kín liên tục từ sinh vật phân giải quay trở lại cung cấp cho sinh vật sản xuất như chu trình vật chất.",
            False,
            "Sai. Vật chất tuần hoàn trong hệ sinh thái, nhưng dòng năng lượng truyền một chiều từ Mặt Trời qua các bậc dinh dưỡng rồi bức xạ ra môi trường dưới dạng nhiệt, không tái tuần hoàn.",
        ),
        (
            "Trong một lưới thức ăn ở đồng cỏ, một loài sinh vật tiêu thụ luôn chỉ có thể đứng ở duy nhất một bậc dinh dưỡng cố định.",
            False,
            "Sai. Một loài ăn tạp hoặc ăn nhiều loại mồi có thể tham gia nhiều chuỗi thức ăn khác nhau và giữ các bậc dinh dưỡng khác nhau.",
        ),
        (
            "Tháp sinh khối ở hệ sinh thái thủy vực (hồ, đại dương) đôi khi có thể đảo ngược (sinh khối động vật phù du lớn hơn thực vật phù du tại một thời điểm) do tảo sinh sản và bị ăn thịt rất nhanh, nhưng tháp năng lượng không bao giờ đảo ngược.",
            True,
            "Đúng. Theo định luật II nhiệt động lực học, năng lượng tích lũy theo thời gian ở bậc dưới luôn lớn hơn bậc trên nên tháp năng lượng luôn chuẩn (không bao giờ đảo ngược).",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Tháp năng lượng, hiệu suất sinh thái và dòng năng lượng",
        content=(
            "Sơ đồ dưới đây biểu diễn tháp năng lượng qua 4 bậc dinh dưỡng của một hệ sinh thái đồng cỏ tự nhiên (đơn vị: kcal/m²·năm)."
        ),
        statements=pool,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Tháp năng lượng 4 bậc dinh dưỡng và lượng năng lượng thất thoát qua hô hấp, phân giải.",
    )


def g12_eco_p1_biogeochemical_biomes_conservation(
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
            f"Trong chu trình carbon toàn cầu, thực vật, tảo và vi khuẩn lam hấp thụ {ce('CO2')} qua quang hợp để tổng hợp chất hữu cơ, còn hô hấp và đốt nhiên liệu hóa thạch trả lại {ce('CO2')} cho khí quyển.",
            True,
            f"Đúng. Hoạt động đốt nhiên liệu hóa thạch và phá rừng làm mất cân bằng chu trình carbon, tăng {ce('CO2')} khí quyển gây hiệu ứng nhà kính và biến đổi khí hậu.",
        ),
        (
            "Ở các khu sinh học dưới nước, vùng ven bờ (vùng triều, cửa sông, rạn san hô) thường có độ đa dạng sinh học và năng suất sơ cấp rất cao nhờ giàu ánh sáng và chất dinh dưỡng từ lục địa.",
            True,
            "Đúng. Ánh sáng xuyên suốt tầng nước nông cùng dòng chảy mang khoáng chất giúp tảo, thực vật thủy sinh và động vật phát triển phong phú.",
        ),
        (
            "Bảo tồn nguyên vị (*in situ*) là bảo vệ các loài sinh vật ngay tại môi trường sống tự nhiên của chúng (như lập vườn quốc gia, khu dự trữ sinh quyển), giúp duy trì tiến hóa tự nhiên của quần thể.",
            True,
            "Đúng. Bảo tồn *in situ* giữ nguyên cả quần thể lẫn hệ sinh thái nơi loài cư trú và tiến hóa.",
        ),
        (
            "Bảo tồn chuyển vị (*ex situ*) như nuôi giữ động vật quý hiếm trong vườn thú hoặc lưu trữ hạt giống ở ngân hàng gene là giải pháp thay thế hoàn toàn và hiệu quả hơn bảo tồn nguyên vị trong mọi trường hợp.",
            False,
            "Sai. Bảo tồn chuyển vị chỉ là biện pháp hỗ trợ khẩn cấp khi môi trường tự nhiên bị đe dọa nghiêm trọng; bảo tồn nguyên vị vẫn là phương thức ưu tiên hàng đầu.",
        ),
        (
            "Phục hồi sinh thái (như trồng lại rừng ngập mặn ven biển hoặc cải tạo đất ngập nước) nhằm tái lập cấu trúc quần xã, chức năng chu trình dinh dưỡng và dịch vụ hệ sinh thái bị suy thoái.",
            True,
            "Đúng. Sinh thái học phục hồi sử dụng các biện pháp sinh học (trồng loài tiên phong, làm giàu đất, xử lí ô nhiễm sinh học) để khôi phục hệ sinh thái.",
        ),
        (
            f"Trong chu trình nitrogen, cây trồng trực tiếp hấp thụ khí {ce('N2')} tự do qua khí khổng lá để tổng hợp protein mà không cần vai trò của vi sinh vật đất.",
            False,
            f"Sai. Thực vật không hấp thụ trực tiếp khí {ce('N2')}; cần vi khuẩn cố định nitrogen hoặc sấm sét/phân bón chuyển thành {ce('NH4+')} và {ce('NO3-')}.",
        ),
        (
            "Hiện tượng phú dưỡng hóa ở hồ nước ngọt xảy ra khi dư thừa phân bón chứa N, P làm tảo nở hoa dày đặc, che khuất ánh sáng và gây thiếu hụt oxygen hòa tan khi xác tảo bị phân hủy.",
            True,
            "Đúng. Vi khuẩn hiếu khí phân hủy lượng lớn xác tảo chết tiêu thụ hết O₂ hòa tan khiến cá và thủy sinh vật chết hàng loạt.",
        ),
    ]

    return build_part1_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Chu trình sinh địa hóa, khu sinh học thủy sinh và bảo tồn sinh thái",
        content=(
            "Sinh quyển vận hành bền vững dựa trên sự tuần hoàn vật chất qua các chu trình sinh địa hóa (carbon, nitrogen, nước), "
            "cùng các nỗ lực bảo tồn đa dạng sinh học và phục hồi các hệ sinh thái suy thoái."
        ),
        statements=pool,
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def g12_eco_p3_species_interactions(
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
            "Quan hệ cộng sinh",
            "Vi khuẩn *Rhizobium* sống trong nốt sần rễ cây họ Đậu: cả hai cùng có lợi và gắn bó bắt buộc.",
            "Cộng sinh mang lại lợi ích thiết yếu cho cả hai loài cùng tham gia.",
        ),
        (
            "Quan hệ hội sinh",
            "Cây phong lan bám trên thân cây gỗ lớn: phong lan có giá thể đón sáng, cây gỗ không lợi không hại.",
            "Trong hội sinh, chỉ một bên hưởng lợi còn bên kia trung tính.",
        ),
        (
            "Quan hệ kí sinh",
            "Dây tơ hồng bám hút chất dinh dưỡng trên tán cây nhãn làm cây nhãn suy yếu dần.",
            "Loài kí sinh sống nhờ chất dinh dưỡng trên cơ thể vật chủ và gây hại cho vật chủ.",
        ),
        (
            "Quan hệ ức chế – cảm nhiễm",
            "Tảo giáp nở hoa tiết độc tố ra nước làm chết hàng loạt cá, tôm sống cùng thủy vực.",
            "Một loài trong quá trình sống vô tình gây hại cho loài khác qua chất tiết độc hại.",
        ),
    ]
    distractors = [
        (
            "Hai cây lúa mọc sát nhau cùng tranh giành ánh sáng và phân đạm trong ruộng.",
            "đây là cạnh tranh cùng loài, không phải tương tác khác loài nêu trên",
        ),
        (
            "Cây tứ bội 4n tự thụ phấn tạo ra các hạt 4n đồng đều không có hạt 2n.",
            "đây là cơ chế sinh sản đa bội, không phải quan hệ sinh thái giữa các loài",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi mối quan hệ sinh thái giữa các loài ở cột trái với ví dụ điển hình ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


def g12_eco_p3_energy_pyramid_levels(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    e1 = rng.choice([80000, 100000])
    e2 = int(e1 * 0.1)
    e3 = int(e2 * 0.12)
    e4 = int(e3 * 0.15)
    eff_21 = float(ecological_efficiency(e2, e1))
    eff_32 = float(ecological_efficiency(e3, e2))
    eff_43 = float(ecological_efficiency(e4, e3))

    levels = (
        ("Bậc 1: Sinh vật sản xuất", f"{e1:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e1 - e2:,} kcal".replace(",", " ")),
        ("Bậc 2: SV tiêu thụ bậc 1", f"{e2:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e2 - e3:,} kcal".replace(",", " ")),
        ("Bậc 3: SV tiêu thụ bậc 2", f"{e3:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e3 - e4:,} kcal".replace(",", " ")),
        ("Bậc 4: SV tiêu thụ bậc 3", f"{e4:,} kcal".replace(",", " "), f"Hô hấp & phân giải: {e4:,} kcal".replace(",", " ")),
    )
    fname = f"energy-pyramid-{code}.svg"
    if asset_dir is not None:
        svg_plotter.plot_energy_pyramid(levels=levels, out_path=asset_dir / fname)

    pairs = [
        (
            "Hiệu suất sinh thái giữa bậc dinh dưỡng 2 và bậc 1",
            f"Đạt {fmt_vn(eff_21, 1)}% ({e2:,} / {e1:,} kcal).".replace(",", " "),
            f"$H_{{2/1}} = \\frac{{{e2}}}{{{e1}}} \\times 100\\% = {fmt_tex(eff_21, 1)}\\%$.",
        ),
        (
            "Hiệu suất sinh thái giữa bậc dinh dưỡng 3 và bậc 2",
            f"Đạt {fmt_vn(eff_32, 1)}% ({e3:,} / {e2:,} kcal).".replace(",", " "),
            f"$H_{{3/2}} = \\frac{{{e3}}}{{{e2}}} \\times 100\\% = {fmt_tex(eff_32, 1)}\\%$.",
        ),
        (
            "Hiệu suất sinh thái giữa bậc dinh dưỡng 4 và bậc 3",
            f"Đạt {fmt_vn(eff_43, 1)}% ({e4:,} / {e3:,} kcal).".replace(",", " "),
            f"$H_{{4/3}} = \\frac{{{e4}}}{{{e3}}} \\times 100\\% = {fmt_tex(eff_43, 1)}\\%$.",
        ),
        (
            "Năng lượng mất qua hô hấp và phân giải tại bậc 1",
            f"Chiếm {e1 - e2:,} kcal (tức {fmt_vn(100.0 - eff_21, 1)}% bậc 1).".replace(",", " "),
            f"Bậc 1 tích lũy ${e1}$ kcal nhưng chỉ truyền ${e2}$ kcal lên bậc 2, mất đi ${e1 - e2}$ kcal.",
        ),
    ]
    distractors = [
        (
            f"Đạt 90,0% năng lượng truyền trực tiếp từ bậc 1 lên bậc 4.",
            "năng lượng truyền qua mỗi bậc chỉ khoảng 10%, lên tới bậc 4 còn chưa tới 0,2%",
        ),
        (
            "Tất cả nhiệt hô hấp của bậc 4 được tái sử dụng hoàn toàn để tổng hợp đường ở bậc 1.",
            "nhiệt hô hấp tỏa ra môi trường không quay lại thành năng lượng quang hợp cho bậc 1",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Quan sát tháp năng lượng dưới đây và ghép mỗi đại lượng ở cột trái với giá trị chính xác ở cột phải.",
        pairs=pairs,
        distractors=distractors,
        image=_asset_url(asset_url_prefix, fname),
        image_caption="Tháp năng lượng 4 bậc dinh dưỡng của hệ sinh thái đồng cỏ.",
    )


def g12_eco_p3_conservation_biomes(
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
            "Bảo tồn nguyên vị (in situ)",
            "Bảo vệ quần thể loài quý hiếm ngay trong vườn quốc gia hoặc khu dự trữ sinh quyển tự nhiên.",
            "Giúp loài duy trì thích nghi trong môi trường và hệ sinh thái bản địa.",
        ),
        (
            "Bảo tồn chuyển vị (ex situ)",
            "Nhân nuôi động vật có nguy cơ tuyệt chủng trong vườn thú hoặc lưu trữ hạt giống tại ngân hàng gene.",
            "Giải pháp cứu hộ khẩn cấp khi sinh cảnh tự nhiên bị phá hủy nặng nề.",
        ),
        (
            "Rạn san hô vùng biển nông nhiệt đới",
            "Khu sinh học dưới nước có độ đa dạng sinh học cao hàng đầu đại dương, giàu ánh sáng và cộng sinh tảo–san hô.",
            "Rạn san hô cung cấp nơi cư trú và sinh sản cho hàng nghìn loài sinh vật biển.",
        ),
        (
            "Phú dưỡng hóa ở hồ nước ngọt",
            "Hiện tượng tích tụ dư thừa nitrat, phosphat làm tảo bùng phát và suy kiệt oxygen hòa tan tầng đáy.",
            "Cần kiểm soát nước thải nông nghiệp, sinh hoạt và xử lí sinh học để phục hồi hồ.",
        ),
    ]
    distractors = [
        (
            "Đưa thêm các loài ngoại lai xâm hại khỏe mạnh vào rừng đặc dụng để tăng cạnh tranh loại trừ.",
            "loài ngoại lai xâm hại là nguyên nhân hàng đầu làm suy giảm đa dạng sinh học bản địa",
        ),
        (
            "Xây đập chắn ngang cửa sông để ngăn toàn bộ dòng chảy dinh dưỡng từ đất liền ra vùng triều.",
            "ngăn dòng chảy tự nhiên gây suy thoái hệ sinh thái cửa sông và rừng ngập mặn",
        ),
    ]
    return build_part3_item(
        rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi khái niệm bảo tồn hoặc khu sinh học ở cột trái với mô tả đặc trưng ở cột phải.",
        pairs=pairs,
        distractors=distractors,
    )


# ===========================================================================
# PART 4: PURE-NUMERIC SHORT-ANSWER TEMPLATES
# ===========================================================================
def g12_eco_p4_ecological_efficiency(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    e_prod = rng.choice([200000, 250000, 400000])
    e_c1 = int(e_prod * rng.choice([0.08, 0.10, 0.12]))
    e_c2 = int(e_c1 * rng.choice([0.10, 0.12, 0.15]))
    e_c3 = int(e_c2 * rng.choice([0.10, 0.15]))
    eff_c3_c2 = ecological_efficiency(e_c3, e_c2)
    ans_pct = round(float(eff_c3_c2), 1)

    tbl = make_table(
        "Sản lượng năng lượng tích lũy ở các bậc dinh dưỡng của một hệ sinh thái hồ (kcal/m²·năm)",
        ["Bậc dinh dưỡng", "Sinh vật sản xuất (Bậc 1)", "SV tiêu thụ bậc 1 (Bậc 2)", "SV tiêu thụ bậc 2 (Bậc 3)", "SV tiêu thụ bậc 3 (Bậc 4)"],
        [["Năng lượng (kcal/m²·năm)", e_prod, e_c1, e_c2, e_c3]],
    )
    prompt = (
        f"Dựa vào bảng số liệu năng lượng qua các bậc dinh dưỡng của hệ sinh thái hồ dưới đây, "
        f"hãy tính hiệu suất sinh thái truyền năng lượng từ sinh vật tiêu thụ bậc 2 sang sinh vật tiêu thụ bậc 3 (theo đơn vị phần trăm)? "
        f"(Làm tròn đến một chữ số thập phân nếu cần)."
    )
    exp = (
        f"Hiệu suất sinh thái giữa bậc dinh dưỡng cấp 4 (SV tiêu thụ bậc 3) và bậc cấp 3 (SV tiêu thụ bậc 2) là: "
        f"$H = \\frac{{{e_c3}}}{{{e_c2}}} \\times 100\\% = {fmt_tex(ans_pct, 1)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans_pct,
        unit="%",
        explanation_vi=exp,
        decimals=1,
        tables=[tbl],
    )


def g12_eco_p4_population_density_mortality(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    area_ha = rng.choice([200, 300, 400, 500])
    d_year1 = rng.choice([15, 20, 25])
    d_year2 = d_year1 - rng.choice([3, 4, 5])
    n1 = int(population_density(d_year1 * area_ha, 1))
    n2 = int(population_density(d_year2 * area_ha, 1))
    born = rng.choice([200, 300, 400])
    # N2 = N1 + born - died  (assuming closed protected area, no migration) -> died = N1 + born - N2
    died = n1 + born - n2
    mortality_pct = round(died * 100.0 / n1, 1)

    prompt = (
        f"Một quần thể trâu rừng sống cô lập trong khu bảo tồn có diện tích ${area_ha}\\text{{ ha}}$ (không có di cư và nhập cư). "
        f"Đầu năm 2023, mật độ của quần thể là ${d_year1}$ cá thể/ha. Trong năm 2023, quần thể có thêm ${born}$ cá thể non được sinh ra; "
        f"đến đầu năm 2024, mật độ đo được là ${d_year2}$ cá thể/ha. "
        f"Tỉ lệ tử vong trong năm 2023 so với tổng số cá thể đầu năm 2023 là bao nhiêu phần trăm? (Làm tròn đến một chữ số thập phân)."
    )
    exp = (
        f"Số cá thể đầu năm 2023: $N_1 = {d_year1} \\times {area_ha} = {n1}$ cá thể. "
        f"Số cá thể đầu năm 2024: $N_2 = {d_year2} \\times {area_ha} = {n2}$ cá thể. "
        f"Số cá thể tử vong $= N_1 + \\text{{sinh}} - N_2 = {n1} + {born} - {n2} = {died}$ cá thể. "
        f"Tỉ lệ tử vong $= \\frac{{{died}}}{{{n1}}} \\times 100\\% \\approx {fmt_tex(mortality_pct, 1)}\\%$."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=mortality_pct,
        unit="%",
        explanation_vi=exp,
        decimals=1,
    )


def g12_eco_p4_mark_recapture(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    marked = rng.choice([120, 150, 180, 200])
    recap_marked = rng.choice([12, 15, 20, 25])
    recap_total = recap_marked * rng.choice([12, 14, 15, 16])
    est = mark_recapture_estimate(marked, recap_total, recap_marked)
    ans = int(est)

    prompt = (
        f"Để ước lượng kích thước quần thể cá chép trong một hồ lớn bằng phương pháp bắt – đánh dấu – thả – bắt lại, "
        f"người ta bắt được ${marked}$ con cá, đánh dấu vây rồi thả lại hồ. Sau một tuần để cá phân bố ngẫu nhiên trở lại, "
        f"người ta đánh bắt ngẫu nhiên lần hai được tổng cộng ${recap_total}$ con cá, trong đó phát hiện ${recap_marked}$ con có dấu vây. "
        f"Theo phương pháp Lincoln–Petersen, kích thước ước tính của quần thể cá chép trong hồ là bao nhiêu con?"
    )
    exp = (
        f"Kích thước quần thể ước tính $N = \\frac{{M \\times C}}{{R}} = \\frac{{{marked} \\times {recap_total}}}{{{recap_marked}}} = {ans}$ con cá."
    )
    return build_part4_blank(
        index=index,
        number=number,
        prompt=prompt,
        correct_val=ans,
        unit="con",
        explanation_vi=exp,
        decimals=0,
    )


def g12_eco_p4_foodweb_chain_count(
    rng: random.Random,
    index: int,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/sinh-hoc/assets",
) -> Dict[str, Any]:
    # Build an explicit DAG food web and count paths from producer ("Cỏ") to top predator ("Đại bàng") using DFS!
    variant = rng.choice([1, 2])
    if variant == 1:
        edges = {
            "Cỏ": ["Châu chấu", "Thỏ", "Chuột đồng"],
            "Châu chấu": ["Ếch", "Chim sẻ"],
            "Thỏ": ["Cáo", "Đại bàng"],
            "Chuột đồng": ["Rắn", "Cáo", "Đại bàng"],
            "Ếch": ["Rắn"],
            "Chim sẻ": ["Rắn", "Đại bàng"],
            "Rắn": ["Đại bàng"],
            "Cáo": ["Đại bàng"],
            "Đại bàng": [],
        }
    else:
        edges = {
            "Thực vật phù du": ["Giáp xác nhỏ", "Cá trắm cỏ"],
            "Giáp xác nhỏ": ["Cá nhỏ", "Tôm"],
            "Cá trắm cỏ": ["Cá lớn", "Bồ nông"],
            "Cá nhỏ": ["Cá lớn", "Bồ nông"],
            "Tôm": ["Cá nhỏ", "Cá lớn"],
            "Cá lớn": ["Bồ nông"],
            "Bồ nông": [],
        }

    start_node = "Cỏ" if variant == 1 else "Thực vật phù du"
    end_node = "Đại bàng" if variant == 1 else "Bồ nông"

    paths: List[List[str]] = []

    def dfs(u: str, path: List[str]) -> None:
        if u == end_node:
            paths.append(list(path))
            return
        for v in edges[u]:
            path.append(v)
            dfs(v, path)
            path.pop()

    dfs(start_node, [start_node])
    n_chains = len(paths)
    # Also compute max trophic level
    max_level = max(len(p) for p in paths)

    ask_chains = rng.choice([True, False])
    edge_descriptions = "; ".join(
        f"{k} làm thức ăn cho {', '.join(v)}" for k, v in edges.items() if v
    )

    if ask_chains:
        ans = n_chains
        unit = "chuỗi"
        prompt = (
            f"Xét một lưới thức ăn tự nhiên gồm các mối quan hệ dinh dưỡng sau: {edge_descriptions}. "
            f"Tổng số chuỗi thức ăn hoàn chỉnh đi từ {start_node.lower()} đến {end_node.lower()} trong lưới thức ăn này là bao nhiêu?"
        )
        exp = (
            f"Liệt kê đầy đủ các đường đi từ {start_node} đến {end_node} theo sơ đồ quan hệ dinh dưỡng trên thu được đúng ${n_chains}$ chuỗi thức ăn."
        )
    else:
        ans = max_level
        unit = "bậc"
        prompt = (
            f"Xét một lưới thức ăn tự nhiên gồm các mối quan hệ dinh dưỡng sau: {edge_descriptions}. "
            f"Trong lưới thức ăn này, loài {end_node.lower()} có thể đứng ở bậc dinh dưỡng cao nhất là bậc thứ mấy (tính {start_node.lower()} là bậc 1)?"
        )
        longest = max(paths, key=len)
        exp = (
            f"Chuỗi thức ăn dài nhất dẫn tới {end_node} là: `{' → '.join(longest)}`, gồm ${max_level}$ mắt xích nên bậc dinh dưỡng cao nhất của {end_node.lower()} là bậc ${max_level}$."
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


PART1_TEMPLATES = [
    ("g12_eco_p1_age_pyramid_graph", g12_eco_p1_age_pyramid_graph),
    ("g12_eco_p1_predator_prey_fluctuation", g12_eco_p1_predator_prey_fluctuation),
    ("g12_eco_p1_population_features_density", g12_eco_p1_population_features_density),
    ("g12_eco_p1_community_interactions_keystone", g12_eco_p1_community_interactions_keystone),
    ("g12_eco_p1_energy_pyramid_foodweb", g12_eco_p1_energy_pyramid_foodweb),
    ("g12_eco_p1_biogeochemical_biomes_conservation", g12_eco_p1_biogeochemical_biomes_conservation),
]

PART3_TEMPLATES = [
    ("g12_eco_p3_species_interactions", g12_eco_p3_species_interactions),
    ("g12_eco_p3_energy_pyramid_levels", g12_eco_p3_energy_pyramid_levels),
    ("g12_eco_p3_conservation_biomes", g12_eco_p3_conservation_biomes),
]

PART4_TEMPLATES = [
    ("g12_eco_p4_ecological_efficiency", g12_eco_p4_ecological_efficiency),
    ("g12_eco_p4_population_density_mortality", g12_eco_p4_population_density_mortality),
    ("g12_eco_p4_mark_recapture", g12_eco_p4_mark_recapture),
    ("g12_eco_p4_foodweb_chain_count", g12_eco_p4_foodweb_chain_count),
]
