"""Grade 12 - Chapter 4: Vật lí hạt nhân (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import plot_flux_piecewise, plot_radioactive_decay
from ..utils import (
    LN2,
    M_NEUTRON_U,
    M_PROTON_U,
    N_A,
    UC2_MEV,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_sci_tex,
    fmt_tex,
    make_statement,
)


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_nucleus_structure_binding(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Real accurate nuclear masses (u)
    nuclei = [
        ("Helium", "He", 2, 4, 4.001506),
        ("Carbon", "C", 6, 12, 11.996709),
        ("Oxygen", "O", 8, 16, 15.990526),
        ("Iron (Sắt)", "Fe", 26, 56, 55.920674),
    ]
    name, sym, z, a, m_x = rng.choice(nuclei)
    n_neut = a - z
    dm = z * M_PROTON_U + n_neut * M_NEUTRON_U - m_x
    e_lk = dm * UC2_MEV
    e_lkr = e_lk / a
    r_fm = 1.2 * (a ** (1.0 / 3.0))

    content = (
        f"Xét hạt nhân {name} $^{{{a}}}_{{{z}}}\\text{{{sym}}}$ có khối lượng $m_X = {fmt_tex(m_x, 6)}\\text{{ u}}$. "
        f"Cho khối lượng của hạt proton là $m_p = 1{{,}}007276\\text{{ u}}$, khối lượng của hạt neutron là "
        f"$m_n = 1{{,}}008665\\text{{ u}}$ và lấy $1\\text{{ u}}c^2 = 931{{,}}5\\text{{ MeV}}$."
    )

    flip_elk = rng.choice([True, False])
    pool = [
        make_statement(
            f"Hạt nhân $^{{{a}}}_{{{z}}}\\text{{{sym}}}$ có ${z}$ proton và ${n_neut}$ neutron.",
            True,
            f"Số proton bằng nguyên tử số $Z = {z}$, số neutron là $N = A - Z = {a} - {z} = {n_neut}$.",
        ),
        make_statement(
            f"Độ hụt khối của hạt nhân $^{{{a}}}_{{{z}}}\\text{{{sym}}}$ xấp xỉ $\\Delta m = {fmt_tex(dm, 4)}\\text{{ u}}$.",
            True,
            f"Độ hụt khối $\\Delta m = Z m_p + (A - Z) m_n - m_X = {z}\\cdot 1{{,}}007276 + {n_neut}\\cdot 1{{,}}008665 - {fmt_tex(m_x, 6)} \\approx {fmt_tex(dm, 4)}\\text{{ u}}$.",
        ),
        make_statement(
            f"Năng lượng liên kết của hạt nhân $^{{{a}}}_{{{z}}}\\text{{{sym}}}$ xấp xỉ "
            f"$E_{{\\text{{lk}}}} = {fmt_tex(e_lk if flip_elk else e_lk * 0.5, 2)}\\text{{ MeV}}$.",
            flip_elk,
            f"Năng lượng liên kết $E_{{\\text{{lk}}}} = \\Delta m c^2 = {fmt_tex(dm, 5)} \\cdot 931{{,}}5 \\approx {fmt_tex(e_lk, 2)}\\text{{ MeV}}$.",
        ),
        make_statement(
            f"Năng lượng liên kết riêng của hạt nhân này xấp xỉ ${fmt_tex(e_lkr, 2)}\\text{{ MeV/nucleon}}$.",
            True,
            f"Năng lượng liên kết riêng $E_{{\\text{{lkr}}}} = \\frac{{E_{{\\text{{lk}}}}}}{{A}} = \\frac{{{fmt_tex(e_lk, 2)}}}{{{a}}} \\approx {fmt_tex(e_lkr, 2)}\\text{{ MeV/nucleon}}$.",
        ),
        make_statement(
            f"Bán kính hạt nhân ước lượng theo công thức $R \\approx 1{{,}}2\\times 10^{{-15}} A^{{1/3}}\\text{{ m}}$ xấp xỉ ${fmt_tex(r_fm, 2)}\\times 10^{{-15}}\\text{{ m}}$.",
            True,
            f"Thay $A = {a}$: $R \\approx 1{{,}}2\\times 10^{{-15}} \\cdot {a}^{{1/3}} \\approx {fmt_tex(r_fm, 2)}\\times 10^{{-15}}\\text{{ m}}$.",
        ),
        make_statement(
            "Hạt nhân có năng lượng liên kết càng lớn thì chắc chắn càng bền vững hơn mọi hạt nhân có số khối nhỏ hơn.",
            False,
            "Mức độ bền vững của hạt nhân được đặc trưng bởi năng lượng liên kết riêng $E_{\\text{lkr}} = E_{\\text{lk}}/A$, không phải năng lượng liên kết toàn phần $E_{\\text{lk}}$.",
        ),
        make_statement(
            "Khối lượng của một hạt nhân bền luôn lớn hơn tổng khối lượng của các nucleon riêng lẻ cấu tạo nên nó.",
            False,
            "Khối lượng hạt nhân luôn nhỏ hơn tổng khối lượng các nucleon riêng lẻ một lượng gọi là độ hụt khối $\\Delta m > 0$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cấu tạo hạt nhân, độ hụt khối và năng lượng liên kết",
        content=content,
        statement_pool=pool,
    )


def p1_radioactive_decay_graph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (isotope_tex, half_life, t_unit, y0, mode, y_unit)
        ("$^{131}_{53}\\text{I}$", 8.0, "ngày", 8.0, "H", "MBq"),
        ("$^{24}_{11}\\text{Na}$", 15.0, "giờ", 16.0, "H", "MBq"),
        ("$^{32}_{15}\\text{P}$", 14.0, "ngày", 4.0, "N", "× 10²⁰ hạt"),
        ("$^{210}_{84}\\text{Po}$", 138.0, "ngày", 8.0, "N", "× 10¹⁹ hạt"),
    ]
    iso_tex, t_half, t_unit, y0, mode, y_unit = rng.choice(cases)
    is_h = mode == "H"
    sym = "H" if is_h else "N"
    qty_vi = "độ phóng xạ" if is_h else "số hạt nhân phóng xạ còn lại"
    t_2 = 2.0 * t_half
    t_3 = 3.0 * t_half
    y_2 = y0 / 4.0
    y_3 = y0 / 8.0
    t_sec = t_half * (86400.0 if t_unit == "ngày" else 3600.0)
    lam_s = LN2 / t_sec

    fname = f"nuc-decay-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_radioactive_decay(
            y0=y0,
            half_life=t_half,
            out_path=str(asset_dir / fname),
            mode=mode,
            t_unit=t_unit,
            y_unit=y_unit,
            n_half_lives=3,
            y_decimals=1,
            t_decimals=0,
            title=f"Đồ thị suy giảm {sym}(t) theo thời gian",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Hình vẽ bên dưới biểu diễn đồ thị sự phụ thuộc của {qty_vi} ${sym}(t)$ theo thời gian $t$ "
        f"của một mẫu chất phóng xạ {iso_tex}."
    )

    flip_t = rng.choice([True, False])
    pool = [
        make_statement(
            f"Chu kì bán rã của mẫu đồng vị phóng xạ trên là $T = {fmt_tex(t_half if flip_t else t_2, 0)}$ {t_unit}.",
            flip_t,
            f"Từ đồ thị, ${sym}$ giảm từ ${fmt_tex(y0, 1)}$ xuống một nửa là ${fmt_tex(y0 / 2.0, 1)}$ tại thời điểm $t = {fmt_tex(t_half, 0)}$ {t_unit}, nên $T = {fmt_tex(t_half, 0)}$ {t_unit}.",
        ),
        make_statement(
            f"Tại thời điểm $t = {fmt_tex(t_2, 0)}$ {t_unit}, tỉ lệ hạt nhân phóng xạ còn lại so với ban đầu là $25\\%$.",
            True,
            f"Vì $t = {fmt_tex(t_2, 0)} = 2T$ nên phần còn lại là $2^{{-2}} = \\frac{{1}}{{4}} = 25\\%$ (đã phân rã $75\\%$).",
        ),
        make_statement(
            f"Tại thời điểm $t = {fmt_tex(t_3, 0)}$ {t_unit}, phần trăm số hạt nhân đã bị phân rã là $87{{,}}5\\%$.",
            True,
            f"Sau $3T$, tỉ lệ còn lại là $2^{{-3}} = 12{{,}}5\\%$, suy ra tỉ lệ đã phân rã là $100\\% - 12{{,}}5\\% = 87{{,}}5\\%$.",
        ),
        make_statement(
            f"Hằng số phóng xạ của đồng vị này tính theo đơn vị $\\text{{s}}^{{-1}}$ xấp xỉ $\\lambda \\approx {fmt_sci_tex(lam_s, 2)}\\text{{ s}}^{{-1}}$.",
            True,
            f"Áp dụng $\\lambda = \\frac{{\\ln 2}}{{T}}$ (đổi $T$ sang giây): $\\lambda = \\frac{{0{{,}}6931}}{{{fmt_int_tex(int(t_sec))}}} \\approx {fmt_sci_tex(lam_s, 2)}\\text{{ s}}^{{-1}}$.",
        ),
        make_statement(
            "Nếu đem nung nóng mẫu chất phóng xạ này lên nhiệt độ cao hơn thì chu kì bán rã $T$ sẽ giảm nhanh.",
            False,
            "Quá trình phân rã phóng xạ có tính tự phát và ngẫu nhiên, chu kì bán rã $T$ chỉ phụ thuộc bản chất hạt nhân, không phụ thuộc nhiệt độ hay áp suất bên ngoài.",
        ),
        make_statement(
            f"Tại thời điểm $t = {fmt_tex(t_3, 0)}$ {t_unit}, giá trị ${sym}(t)$ trên đồ thị bằng ${fmt_tex(y_3, 2)}$ {y_unit}.",
            True,
            f"Vì $t = 3T$ nên ${sym}(3T) = \\frac{{{sym}_0}}{{8}} = \\frac{{{fmt_tex(y0, 1)}}}{{8}} = {fmt_tex(y_3, 2)}$ {y_unit}.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Đồ thị định luật phân rã phóng xạ theo thời gian",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption=f"Đồ thị sự phụ thuộc của ${sym}(t)$ theo thời gian $t$ của mẫu {iso_tex}." if img_url else None,
    )


def p1_alpha_beta_gamma_radiation(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (parent_sym, A, Z, decay_type, daughter_sym, A2, Z2, particle_tex)
        ("U", 238, 92, "alpha", "Th", 234, 90, "^4_2\\text{He}"),
        ("Ra", 226, 88, "alpha", "Rn", 222, 86, "^4_2\\text{He}"),
        ("Co", 60, 27, "beta-", "Ni", 60, 28, "^0_{-1}e"),
        ("Na", 24, 11, "beta-", "Mg", 24, 12, "^0_{-1}e"),
    ]
    p_sym, a1, z1, dtype, d_sym, a2, z2, p_tex = rng.choice(cases)
    is_alpha = dtype == "alpha"
    ray_tex = "\\alpha" if is_alpha else "\\beta^-"

    content = (
        f"Đồng vị phóng xạ $^{{{a1}}}_{{{z1}}}\\text{{{p_sym}}}$ phóng xạ tia ${ray_tex}$ và biến đổi thành hạt nhân con "
        f"$^{{{a2}}}_{{{z2}}}\\text{{{d_sym}}}$ kèm theo bức xạ $\\gamma$."
    )

    pool = [
        make_statement(
            f"Phương trình phân rã bảo toàn cả số khối $A = {a1}$ và điện tích $Z = {z1}$.",
            True,
            f"Kiểm tra tổng số khối và điện tích hai vế đều bằng ${a1}$ và ${z1}$.",
        ),
        make_statement(
            f"Tia ${ray_tex}$ mang điện tích {'dương (+2e)' if is_alpha else 'âm (-e)'} nên bị lệch khi đi qua điện trường và từ trường.",
            True,
            f"Tia ${ray_tex}$ là dòng hạt ${p_tex}$ mang điện tích khác $0$ nên chịu lực điện và lực từ làm lệch quỹ đạo.",
        ),
        make_statement(
            "Tia $\\gamma$ đi kèm không mang điện tích, không bị lệch trong điện trường và từ trường, và có khả năng đâm xuyên mạnh nhất trong các tia phóng xạ.",
            True,
            "Tia $\\gamma$ là sóng điện từ có bước sóng rất ngắn (photon năng lượng cao), trung hòa điện và đâm xuyên sâu hơn nhiều so với tia $\\alpha, \\beta$.",
        ),
        make_statement(
            "So với tia $\\beta$ và tia $\\gamma$, tia $\\alpha$ có khả năng ion hóa không khí mạnh nhất nhưng tầm bay trong không khí rất ngắn (vài centimet).",
            True,
            "Hạt $\\alpha$ có khối lượng và điện tích lớn ($+2e$) nên ion hóa môi trường mạnh và mất năng lượng nhanh, dễ bị chặn bởi một tờ giấy.",
        ),
        make_statement(
            "Trong phóng xạ $\\beta^-$, hạt nhân con sinh ra có số khối giảm đi $4$ và số proton giảm đi $2$ so với hạt nhân mẹ.",
            False,
            "Giảm $A$ đi $4$ và $Z$ đi $2$ là đặc điểm của phóng xạ $\\alpha$; trong phóng xạ $\\beta^-$, số khối $A$ không đổi còn $Z$ tăng thêm $1$.",
        ),
        make_statement(
            "Trong phóng xạ $\\gamma$, hạt nhân phát ra photon năng lượng cao khi chuyển từ trạng thái kích thích về trạng thái cơ bản, làm thay đổi nguyên tử số $Z$.",
            False,
            "Phóng xạ $\\gamma$ không làm thay đổi số khối $A$ cũng như nguyên tử số $Z$ của hạt nhân.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Bản chất và tính chất của các tia phóng xạ α, β, γ",
        content=content,
        statement_pool=pool,
    )


def p1_fission_and_fusion(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # D + T -> He4 + n + 17.6 MeV
    m_d = 2.01355
    m_t = 3.01550
    m_he = 4.00150
    m_n = 1.00866
    dm = (m_d + m_t) - (m_he + m_n)
    de_mev = dm * UC2_MEV
    n_mol = rng.choice([1.0, 2.0])
    e_total_j = n_mol * N_A * de_mev * 1e6 * 1.6e-19
    e_total_tj = e_total_j / 1e12  # TJ

    content = (
        f"Phản ứng nhiệt hạch tiêu biểu được nghiên cứu trong các lò phản ứng Tokamak là phản ứng tổng hợp "
        f"Deuterium ($^2_1\\text{{H}}$) và Tritium ($^3_1\\text{{H}}$):\n"
        f"$$\\ce{{^2_1H + ^3_1H -> ^4_2He + ^1_0n}}$$\n"
        f"Cho khối lượng các hạt nhân: $m_D = 2{{,}}01355\\text{{ u}}$; $m_T = 3{{,}}01550\\text{{ u}}$; "
        f"$m_{{\\text{{He}}}} = 4{{,}}00150\\text{{ u}}$; $m_n = 1{{,}}00866\\text{{ u}}$; "
        f"$1\\text{{ u}}c^2 = 931{{,}}5\\text{{ MeV}}$; $N_A = 6{{,}}02\\times 10^{{23}}\\text{{ mol}}^{{-1}}$."
    )

    flip_de = rng.choice([True, False])
    pool = [
        make_statement(
            "Đây là phản ứng nhiệt hạch (tổng hợp hai hạt nhân nhẹ thành hạt nhân nặng hơn, bền vững hơn).",
            True,
            "Hai hạt nhân nhẹ $^2_1\\text{H}$ và $^3_1\\text{H}$ kết hợp tạo hạt nhân $^4_2\\text{He}$ bền vững hơn và giải phóng năng lượng lớn.",
        ),
        make_statement(
            f"Mỗi phản ứng trên tỏa ra năng lượng xấp xỉ $\\Delta E = {fmt_tex(de_mev if flip_de else de_mev * 2.0, 2)}\\text{{ MeV}}$.",
            flip_de,
            f"Ta có $\\Delta m = (m_D + m_T) - (m_{{\\text{{He}}}} + m_n) = 0{{,}}01889\\text{{ u}}$. "
            f"Năng lượng tỏa ra $\\Delta E = \\Delta m c^2 = 0{{,}}01889 \\cdot 931{{,}}5 \\approx {fmt_tex(de_mev, 2)}\\text{{ MeV}}$.",
        ),
        make_statement(
            "Để thực hiện được phản ứng nhiệt hạch trên cần nhiệt độ rất cao (cỡ hàng chục đến hàng trăm triệu độ) để các hạt nhân thắng lực đẩy tĩnh điện Coulomb.",
            True,
            "Các hạt nhân đều mang điện dương nên cần động năng nhiệt rất lớn để tiến lại gần nhau trong phạm vi tác dụng của lực hạt nhân mạnh.",
        ),
        make_statement(
            f"Khi tổng hợp hoàn toàn ${fmt_tex(n_mol, 0)}\\text{{ mol}}$ hạt nhân $^4_2\\text{{He}}$ từ phản ứng trên, năng lượng tỏa ra xấp xỉ ${fmt_tex(e_total_tj, 0)}\\text{{ TJ}}$ ($1\\text{{ TJ}} = 10^{{12}}\\text{{ J}}$).",
            True,
            f"Tổng năng lượng $E = n N_A \\Delta E \\approx {fmt_tex(n_mol, 0)} \\cdot 6{{,}}02\\times 10^{{23}} \\cdot {fmt_tex(de_mev, 2)} \\cdot 1{{,}}6\\times 10^{{-13}} \\approx {fmt_tex(e_total_tj, 0)}\\times 10^{{12}}\\text{{ J}}$.",
        ),
        make_statement(
            "So với phản ứng phân hạch hạt nhân $^{235}\\text{U}$ (khoảng $200\\text{ MeV}$ mỗi phản ứng), phản ứng nhiệt hạch tỏa năng lượng tính trên một đơn vị khối lượng nhiên liệu nhỏ hơn.",
            False,
            "Tuy mỗi phản ứng phân hạch tỏa $\\approx 200\\text{ MeV}$ lớn hơn $17{,}6\\text{ MeV}$, nhưng số khối của $D+T$ chỉ là $5$ (gần $3{,}5\\text{ MeV/nucleon}$) lớn gấp khoảng $4$ lần phân hạch $^{235}\\text{U}$ ($\\approx 0{,}85\\text{ MeV/nucleon}$).",
        ),
        make_statement(
            "Phản ứng nhiệt hạch cũng là nguồn gốc năng lượng chính duy trì bức xạ của Mặt Trời và các ngôi sao.",
            True,
            "Trong lõi Mặt Trời, phản ứng nhiệt hạch tổng hợp Hydrogen thành Helium diễn ra liên tục ở nhiệt độ hàng chục triệu Kelvin.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Phản ứng nhiệt hạch và năng lượng hạt nhân",
        content=content,
        statement_pool=pool,
    )


def p1_carbon14_dating(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    t_half = 5730.0
    # Choose clean ratios H / H0
    cases = [
        (0.5, 5730.0),
        (0.25, 11460.0),
        (0.75, t_half * math.log(1.0 / 0.75) / LN2),
        (0.60, t_half * math.log(1.0 / 0.60) / LN2),
    ]
    ratio, age_yr = rng.choice(cases)
    h0_cpm = rng.choice([16.0, 20.0])
    h_cpm = h0_cpm * ratio

    content = (
        f"Để xác định niên đại của một mẫu gỗ cổ tìm thấy trong di tích khảo cổ, các nhà khoa học đo độ phóng xạ "
        f"của đồng vị $^{{14}}_{{6}}\\text{{C}}$ (chu kì bán rã $T = 5730$ năm, phóng xạ $\\beta^-$). "
        f"Kết quả cho thấy độ phóng xạ của mẫu gỗ cổ là $H = {fmt_tex(h_cpm, 1)}\\text{{ phân rã/phút}}$, "
        f"trong khi một mẫu gỗ tươi cùng loại và cùng khối lượng có độ phóng xạ $H_0 = {fmt_tex(h0_cpm, 1)}\\text{{ phân rã/phút}}$."
    )

    flip_age = rng.choice([True, False])
    pool = [
        make_statement(
            f"Tỉ số độ phóng xạ hiện tại so với lúc cây vừa bị chặt là $\\frac{{H}}{{H_0}} = {fmt_tex(ratio, 2)}$.",
            True,
            f"Ta có $\\frac{{H}}{{H_0}} = \\frac{{{fmt_tex(h_cpm, 1)}}}{{{fmt_tex(h0_cpm, 1)}}} = {fmt_tex(ratio, 2)}$.",
        ),
        make_statement(
            f"Tuổi của mẫu gỗ cổ tính được xấp xỉ ${fmt_int_tex(int(round(age_yr if flip_age else age_yr * 0.5)))}$ năm.",
            flip_age,
            f"Từ $H = H_0 \\cdot 2^{{-t/T}} \\Rightarrow t = T \\log_2\\left(\\frac{{H_0}}{{H}}\\right) = 5730 \\cdot \\log_2\\left(\\frac{{1}}{{{fmt_tex(ratio, 2)}}}\\right) \\approx {fmt_int_tex(int(round(age_yr)))}$ năm.",
        ),
        make_statement(
            "Khi $^{14}_{6}\\text{C}$ phóng xạ $\\beta^-$, hạt nhân con sinh ra là Nitrogen $^{14}_{7}\\text{N}$.",
            True,
            "Bảo toàn số khối ($14 = 0 + 14$) và điện tích ($6 = -1 + 7$) cho hạt nhân con là $^{14}_{7}\\text{N}$.",
        ),
        make_statement(
            "Nguyên lí định tuổi bằng $^{14}\\text{C}$ dựa vào việc sau khi sinh vật chết đi, nó ngừng trao đổi carbon với khí quyển nên lượng $^{14}\\text{C}$ giảm dần theo quy luật hàm mũ.",
            True,
            "Khi còn sống tỉ lệ $^{14}\\text{C}/^{12}\\text{C}$ được duy trì ổn định; khi chết đi, lượng $^{14}\\text{C}$ chỉ giảm dần do phân rã phóng xạ.",
        ),
        make_statement(
            "Phương pháp định tuổi bằng $^{14}\\text{C}$ rất thích hợp để đo tuổi của các mẫu đá cổ đại có niên đại hàng tỉ năm.",
            False,
            "Với $T = 5730$ năm, sau khoảng $50\\,000$ năm lượng $^{14}\\text{C}$ còn lại quá nhỏ không đo chính xác được; đo tuổi đá hàng tỉ năm phải dùng các đồng vị chu kì rất dài như $^{238}\\text{U}$ hoặc $^{40}\\text{K}$.",
        ),
        make_statement(
            "Độ phóng xạ của mẫu gỗ cổ giảm dần theo thời gian tuân theo cùng quy luật hàm mũ như số hạt nhân $^{14}\\text{C}$ còn lại.",
            True,
            "Vì $H(t) = \\lambda N(t) = H_0 e^{-\\lambda t} = H_0 2^{-t/T}$ nên $H(t)$ tỉ lệ thuận với $N(t)$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Phương pháp định tuổi cổ vật bằng đồng vị phóng xạ Carbon-14",
        content=content,
        statement_pool=pool,
    )


def p1_nuclear_medicine_isotopes(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # I-131 (T = 8 days, beta-) or F-18 (T = 110 min, beta+ for PET)
    use_f18 = rng.choice([True, False])
    if use_f18:
        h0_mbq = rng.choice([320, 400, 480])
        t_half_min = 110
        t_wait_min = 220  # 2 half-lives
        h_after = h0_mbq / 4.0
        content = (
            f"Trong kĩ thuật chụp cắt lớp phát xạ positron (PET) chẩn đoán ung thư, bác sĩ tiêm cho bệnh nhân "
            f"dược chất phóng xạ chứa đồng vị Fluorine $^{{18}}_{{9}}\\text{{F}}$ có chu kì bán rã $T = {t_half_min}$ phút "
            f"(phóng xạ $\\beta^+$). Độ phóng xạ của liều thuốc ngay lúc tiêm là $H_0 = {h0_mbq}\\text{{ MBq}}$."
        )
        flip_h = rng.choice([True, False])
        pool = [
            make_statement(
                "Hạt nhân $^{18}_{9}\\text{F}$ phát ra positron ($^0_{+1}e$) và biến đổi thành hạt nhân Oxygen $^{18}_{8}\\text{O}$.",
                True,
                "Theo bảo toàn số khối và điện tích: $^{18}_{9}\\text{F} \\to ^{18}_{8}\\text{O} + ^0_{+1}e + \\nu_e$.",
            ),
            make_statement(
                f"Sau ${t_wait_min}$ phút kể từ lúc tiêm, độ phóng xạ của mẫu $^{{18}}\\text{{F}}$ (chỉ xét phân rã phóng xạ) còn lại là ${fmt_tex(h_after if flip_h else h0_mbq / 2.0, 0)}\\text{{ MBq}}$.",
                flip_h,
                f"Vì $t = {t_wait_min} = 2T$ nên $H = H_0 \\cdot 2^{{-2}} = \\frac{{{h0_mbq}}}{{4}} = {fmt_tex(h_after, 0)}\\text{{ MBq}}$.",
            ),
            make_statement(
                "Trong chụp PET, positron phát ra gặp electron trong mô cơ thể sẽ hủy cặp tạo ra hai photon tia $\\gamma$ bay ngược chiều nhau giúp máy tái tạo ảnh 3D.",
                True,
                "Sự hủy cặp $e^+ + e^- \\to 2\\gamma$ phát hai photon đối xứng $180^\\circ$ là nguyên lí cốt lõi của máy chụp PET.",
            ),
            make_statement(
                "Chu kì bán rã ngắn ($110$ phút) giúp giảm nhanh liều chiếu xạ lên bệnh nhân sau khi hoàn tất chụp chiếu.",
                True,
                "Sau khoảng $10$ chu kì ($\\approx 18$ giờ), độ phóng xạ giảm hơn $1000$ lần, rất an toàn cho người bệnh.",
            ),
            make_statement(
                f"Tại thời điểm ban đầu, số hạt nhân $^{{18}}\\text{{F}}$ phân rã trong mỗi giây là ${h0_mbq}$ hạt.",
                False,
                f"$1\\text{{ MBq}} = 10^6\\text{{ Bq}} = 10^6\\text{{ phân rã/giây}}$, nên $H_0 = {h0_mbq}\\text{{ MBq}}$ ứng với ${h0_mbq}\\times 10^6$ phân rã mỗi giây.",
            ),
            make_statement(
                "Trong khi tiêm vào cơ thể người, độ phóng xạ của $^{18}\\text{F}$ tăng dần theo thời gian do nhiệt độ cơ thể là $37^\\circ\\text{C}$.",
                False,
                "Độ phóng xạ luôn giảm theo hàm mũ theo thời gian và không bị ảnh hưởng bởi nhiệt độ cơ thể.",
            ),
        ]
    else:
        h0_mbq = rng.choice([200, 320, 400])
        t_half_d = 8
        t_wait_d = 24  # 3 half-lives
        h_after = h0_mbq / 8.0
        content = (
            f"Trong y học hạt nhân, đồng vị Iodine $^{{131}}_{{53}}\\text{{I}}$ (chu kì bán rã $T = {t_half_d}$ ngày, "
            f"phóng xạ $\\beta^-$) được sử dụng để điều trị bệnh tuyến giáp. Một liều thuốc phóng xạ có độ phóng xạ "
            f"ban đầu là $H_0 = {h0_mbq}\\text{{ MBq}}$."
        )
        flip_h = rng.choice([True, False])
        pool = [
            make_statement(
                "Khi $^{131}_{53}\\text{I}$ phóng xạ $\\beta^-$, hạt nhân con sinh ra là Xenon $^{131}_{54}\\text{Xe}$.",
                True,
                "Phóng xạ $\\beta^-$ giữ nguyên $A = 131$ và tăng $Z$ thêm $1$ ($53 + 1 = 54$), tạo $^{131}_{54}\\text{Xe}$.",
            ),
            make_statement(
                f"Sau ${t_wait_d}$ ngày bảo quản, độ phóng xạ của liều thuốc còn lại là ${fmt_tex(h_after if flip_h else h0_mbq / 4.0, 0)}\\text{{ MBq}}$.",
                flip_h,
                f"Vì $t = {t_wait_d} = 3T$ nên $H = H_0 \\cdot 2^{{-3}} = \\frac{{{h0_mbq}}}{{8}} = {fmt_tex(h_after, 0)}\\text{{ MBq}}$.",
            ),
            make_statement(
                "Đơn vị Becquerel ($\\text{Bq}$) của độ phóng xạ ứng với $1$ phân rã hạt nhân trong $1$ giây.",
                True,
                "Theo định nghĩa trong hệ SI, $1\\text{ Bq} = 1\\text{ phân rã/s}$.",
            ),
            make_statement(
                "Tia $\\beta^-$ phát ra từ $^{131}\\text{I}$ có tầm xuyên ngắn trong mô mềm nên tiêu diệt chọn lọc tế bào tuyến giáp bị bệnh mà ít ảnh hưởng mô lân cận.",
                True,
                "Tia $\\beta^-$ xuyên vài milimet trong mô sinh học nên tập trung năng lượng phá hủy tế bào tuyến giáp hấp thụ Iodine.",
            ),
            make_statement(
                "Sau $16$ ngày, toàn bộ đồng vị $^{131}\\text{I}$ trong liều thuốc đã phân rã hết hoàn toàn.",
                False,
                "Sau $16$ ngày ($2T$), vẫn còn lại $\\frac{1}{4}$ (tức $25\\%$) số hạt nhân $^{131}\\text{I}$ ban đầu.",
            ),
            make_statement(
                "Hằng số phóng xạ của $^{131}\\text{I}$ là $\\lambda = \\frac{\\ln 2}{8}\\text{ ngày}^{-1}$.",
                True,
                "Liên hệ giữa hằng số phóng xạ và chu kì bán rã: $\\lambda = \\frac{\\ln 2}{T}$.",
            ),
        ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Ứng dụng đồng vị phóng xạ trong y học hạt nhân",
        content=content,
        statement_pool=pool,
    )


# ===========================================================================
# PART 3: MATCHING 4x6 TEMPLATES
# ===========================================================================
def p3_radiation_properties(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi loại bức xạ hạt nhân ở Cột I (1–4) với bản chất và đặc điểm đúng ở Cột II (A–F).",
        pairs=[
            ("Tia $\\alpha$", "Dòng hạt nhân $^4_2\\text{He}$, ion hóa mạnh nhất nhưng đâm xuyên yếu nhất.", "Hạt $\\alpha$ mang điện $+2e$, dễ bị chặn bởi tờ giấy mỏng."),
            ("Tia $\\beta^-$", "Dòng hạt electron ($^0_{-1}e$), bị lệch mạnh về phía bản dương trong điện trường.", "Tia $\\beta^-$ mang điện âm và có khối lượng nhỏ nên lệch mạnh trong điện trường."),
            ("Tia $\\beta^+$", "Dòng hạt positron ($^0_{+1}e$), dùng trong kĩ thuật chụp cắt lớp PET.", "Positron là phản hạt của electron, mang điện $+e$."),
            ("Tia $\\gamma$", "Sóng điện từ bước sóng rất ngắn, không mang điện và đâm xuyên mạnh nhất.", "Tia $\\gamma$ không bị lệch trong điện trường, từ trường và cần lớp chì dày để che chắn."),
        ],
        distractors=[
            ("Dòng hạt neutron có điện tích dương $+e$.", "sai vì neutron không mang điện"),
            ("Sóng cơ dọc truyền với tốc độ âm thanh.", "sai vì bức xạ hạt nhân không phải sóng cơ"),
        ],
    )


def p3_nuclear_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đại lượng Vật lí hạt nhân ở Cột I (1–4) với công thức xác định ở Cột II (A–F).",
        pairs=[
            ("Độ hụt khối của hạt nhân $^A_Z X$", "$\\Delta m = Z m_p + (A - Z) m_n - m_X$", "Độ hụt khối là hiệu giữa tổng khối lượng các nucleon riêng lẻ và khối lượng hạt nhân."),
            ("Năng lượng liên kết riêng", "$E_{\\text{lkr}} = \\frac{E_{\\text{lk}}}{A}$", "Năng lượng liên kết tính trung bình trên mỗi nucleon đặc trưng cho độ bền vững hạt nhân."),
            ("Hằng số phóng xạ ($\\lambda$)", "$\\lambda = \\frac{\\ln 2}{T}$", "Hằng số phóng xạ tỉ lệ nghịch với chu kì bán rã $T$."),
            ("Độ phóng xạ tại thời điểm $t$", "$H(t) = \\lambda N(t) = H_0 2^{-t/T}$", "Độ phóng xạ bằng tích hằng số phóng xạ với số hạt nhân phóng xạ hiện có."),
        ],
        distractors=[
            ("$\\Delta U = A + Q$", "định luật I nhiệt động lực học"),
            ("$v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}}$", "tốc độ căn quân phương của phân tử khí"),
        ],
    )


def p3_isotope_applications(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đồng vị hạt nhân ở Cột I (1–4) với ứng dụng thực tiễn điển hình ở Cột II (A–F).",
        pairs=[
            ("Carbon-14 ($^{14}_{6}\\text{C}$)", "Xác định niên đại cổ vật hữu cơ trong khảo cổ học.", "Dựa vào chu kì bán rã $5730$ năm của $^{14}\\text{C}$ trong gỗ, xương cổ."),
            ("Iodine-131 ($^{131}_{53}\\text{I}$)", "Chẩn đoán và điều trị bệnh tuyến giáp bằng y học hạt nhân.", "Tuyến giáp hấp thụ mạnh Iodine nên $^{131}\\text{I}$ tiêu diệt tế bào bệnh bằng tia $\\beta^-$."),
            ("Fluorine-18 ($^{18}_{9}\\text{F}$)", "Đánh dấu dược chất trong kĩ thuật chụp cắt lớp PET.", "$^{18}\\text{F}$ phát positron ($\\beta^+$) với $T = 110$ phút, tối ưu cho chụp PET."),
            ("Uranium-235 ($^{235}_{92}\\text{U}$)", "Nhiên liệu cho phản ứng phân hạch trong lò phản ứng điện hạt nhân.", "$^{235}\\text{U}$ dễ bị phân hạch khi hấp thụ neutron chậm, duy trì phản ứng dây chuyền."),
        ],
        distractors=[
            ("Làm dây tóc bóng đèn sợi đốt thông thường.", "ứng dụng của kim loại Tungsten (W), không phải đồng vị phóng xạ"),
            ("Làm chất khí bơm vào bóng thám không khí tượng.", "ứng dụng của khí Helium ($^4_2\\text{He}$) bền"),
        ],
    )


def p3_nuclear_reactions_types(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi quá trình hạt nhân ở Cột I (1–4) với phân loại đúng ở Cột II (A–F).",
        pairs=[
            ("$\\ce{^2_1H + ^3_1H -> ^4_2He + ^1_0n}$", "Phản ứng nhiệt hạch", "Tổng hợp hai hạt nhân nhẹ thành hạt nhân Helium nặng hơn."),
            ("$\\ce{^1_0n + ^{235}_{92}U -> ^{141}_{56}Ba + ^{92}_{36}Kr + 3^1_0n}$", "Phản ứng phân hạch", "Hạt nhân nặng $^{235}\\text{U}$ vỡ thành hai hạt nhân trung bình và phát thêm neutron."),
            ("$\\ce{^{210}_{84}Po -> ^{206}_{82}Pb + ^4_2He}$", "Phóng xạ $\\alpha$", "Hạt nhân mẹ tự phát ra hạt nhân $^4_2\\text{He}$."),
            ("$\\ce{^{14}_{6}C -> ^{14}_{7}N + ^0_{-1}e + \\bar{\\nu}_e}$", "Phóng xạ $\\beta^-$", "Hạt nhân mẹ tự phát ra electron $^0_{-1}e$ và phản neutrino."),
        ],
        distractors=[
            ("Sự hóa hơi đẳng áp của chất lỏng", "quá trình chuyển thể nhiệt học"),
            ("Hiện tượng cảm ứng điện từ", "thuộc chương Từ trường"),
        ],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (RECOGNITION + APPLIED)
# ===========================================================================
def p4_nucleon_count(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Recognition-level: count neutrons in a nucleus or find A in nuclear reaction
    cases = [
        ("Uranium", "U", 92, 235),
        ("Polonium", "Po", 84, 210),
        ("Radium", "Ra", 88, 226),
        ("Cobalt", "Co", 27, 60),
        ("Iodine", "I", 53, 131),
    ]
    name, sym, z, a = rng.choice(cases)
    n_neut = a - z
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Trong hạt nhân nguyên tử {name} $^{{{a}}}_{{{z}}}\\text{{{sym}}}$, "
            f"số hạt neutron bằng bao nhiêu?"
        ),
        correct_val=float(n_neut),
        unit="neutron",
        decimals=0,
        explanation_vi=f"Số neutron trong hạt nhân là: $$N = A - Z = {a} - {z} = {n_neut}$$",
    )


def p4_binding_energy_per_nucleon(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    cases = [
        ("Helium", "He", 2, 4, 4.001506),
        ("Carbon", "C", 6, 12, 11.996709),
        ("Oxygen", "O", 8, 16, 15.990526),
    ]
    name, sym, z, a, m_x = rng.choice(cases)
    n_neut = a - z
    dm = z * M_PROTON_U + n_neut * M_NEUTRON_U - m_x
    e_lkr = (dm * UC2_MEV) / a
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Cho khối lượng của hạt nhân $^{{{a}}}_{{{z}}}\\text{{{sym}}}$ là $m_X = {fmt_tex(m_x, 6)}\\text{{ u}}$, "
            f"$m_p = 1{{,}}007276\\text{{ u}}$, $m_n = 1{{,}}008665\\text{{ u}}$ và $1\\text{{ u}}c^2 = 931{{,}}5\\text{{ MeV}}$. "
            f"Tính năng lượng liên kết riêng của hạt nhân $^{{{a}}}_{{{z}}}\\text{{{sym}}}$ theo đơn vị $\\text{{MeV/nucleon}}$ "
            f"(làm tròn đến $2$ chữ số sau dấu phẩy)."
        ),
        correct_val=e_lkr,
        unit="MeV/nucleon",
        decimals=2,
        explanation_vi=(
            f"Độ hụt khối: $\\Delta m = {z} m_p + {n_neut} m_n - m_X = {fmt_tex(dm, 6)}\\text{{ u}}$.\n"
            f"Năng lượng liên kết riêng: $$E_{{\\text{{lkr}}}} = \\frac{{\\Delta m \\cdot 931{{,}}5}}{{{a}}} \\approx {fmt_tex(e_lkr, 2)}\\text{{ MeV/nucleon}}$$"
        ),
    )


def p4_reaction_energy_mev(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Clean real nuclear reactions
    reactions = [
        (
            "$\\ce{^2_1H + ^3_1H -> ^4_2He + ^1_0n}$",
            2.01355 + 3.01550,
            4.00150 + 1.00866,
            "$m_D = 2{,}01355\\text{ u}$, $m_T = 3{,}01550\\text{ u}$, $m_{\\text{He}} = 4{,}00150\\text{ u}$, $m_n = 1{,}00866\\text{ u}$",
        ),
        (
            "$\\ce{^1_1H + ^7_3Li -> 2^4_2He}$",
            1.00728 + 7.01436,
            2 * 4.00150,
            "$m_p = 1{,}00728\\text{ u}$, $m_{\\text{Li}} = 7{,}01436\\text{ u}$, $m_{\\text{He}} = 4{,}00150\\text{ u}$",
        ),
        (
            "$\\ce{^2_1H + ^2_1H -> ^3_2He + ^1_0n}$",
            2 * 2.01355,
            3.01493 + 1.00866,
            "$m_D = 2{,}01355\\text{ u}$, $m_{^3\\text{He}} = 3{,}01493\\text{ u}$, $m_n = 1{,}00866\\text{ u}$",
        ),
    ]
    eq_tex, m_before, m_after, masses_str = rng.choice(reactions)
    de = (m_before - m_after) * UC2_MEV
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Xét phản ứng hạt nhân {eq_tex}. Biết khối lượng các hạt nhân là {masses_str} và $1\\text{{ u}}c^2 = 931{{,}}5\\text{{ MeV}}$. "
            f"Tính năng lượng tỏa ra của mỗi phản ứng theo đơn vị $\\text{{MeV}}$ (làm tròn đến $2$ chữ số sau dấu phẩy)."
        ),
        correct_val=de,
        unit="MeV",
        decimals=2,
        explanation_vi=(
            f"Độ giảm khối lượng: $\\Delta m = m_{{\\text{{trước}}}} - m_{{\\text{{sau}}}} = {fmt_tex(m_before - m_after, 5)}\\text{{ u}}$.\n"
            f"Năng lượng tỏa ra: $$\\Delta E = \\Delta m c^2 = {fmt_tex(m_before - m_after, 5)} \\cdot 931{{,}}5 \\approx {fmt_tex(de, 2)}\\text{{ MeV}}$$"
        ),
    )


def p4_decay_remaining_mass(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m0_mg = rng.choice([80, 120, 160, 200])
    t_half = rng.choice([8, 14, 15])
    k = rng.choice([2, 3, 4])
    t_val = k * t_half
    m_rem = m0_mg / (2 ** k)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một mẫu chất phóng xạ ban đầu có khối lượng $m_0 = {m0_mg}\\text{{ mg}}$ và chu kì bán rã $T = {t_half}$ ngày. "
            f"Tính khối lượng chất phóng xạ còn lại sau $t = {t_val}$ ngày theo đơn vị $\\text{{mg}}$."
        ),
        correct_val=m_rem,
        unit="mg",
        decimals=2,
        explanation_vi=(
            f"Số chu kì bán rã: $\\frac{{t}}{{T}} = \\frac{{{t_val}}}{{{t_half}}} = {k}$.\n"
            f"Khối lượng còn lại: $$m = m_0 \\cdot 2^{{-t/T}} = {m0_mg} \\cdot 2^{{-{k}}} = {fmt_tex(m_rem, 2)}\\text{{ mg}}$$"
        ),
    )


def p4_activity_becquerel_medicine(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    h0 = rng.choice([240, 320, 400, 480])
    t_half = 110  # F-18 in minutes
    t_elapsed = rng.choice([55, 165, 220, 330])
    h_t = h0 * (2.0 ** (-t_elapsed / t_half))
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một liều dược chất phóng xạ $^{{18}}_{{9}}\\text{{F}}$ dùng trong chụp PET có chu kì bán rã $T = 110$ phút "
            f"và độ phóng xạ ban đầu $H_0 = {h0}\\text{{ MBq}}$. Tính độ phóng xạ $H$ của liều thuốc sau $t = {t_elapsed}$ phút "
            f"theo đơn vị $\\text{{MBq}}$ (làm tròn đến $1$ chữ số sau dấu phẩy)."
        ),
        correct_val=h_t,
        unit="MBq",
        decimals=1,
        explanation_vi=(
            f"Áp dụng định luật phóng xạ cho độ phóng xạ:\n"
            f"$$H = H_0 \\cdot 2^{{-t/T}} = {h0} \\cdot 2^{{-{t_elapsed}/110}} \\approx {fmt_tex(h_t, 1)}\\text{{ MBq}}$$"
        ),
    )


def p4_carbon14_age_calc(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    pct = rng.choice([70, 64, 50, 40, 25])
    age = 5730.0 * math.log(100.0 / pct) / LN2
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một mẫu gỗ cổ có độ phóng xạ của $^{{14}}\\text{{C}}$ bằng ${pct}\\%$ độ phóng xạ của mẫu gỗ tươi "
            f"cùng loại, cùng khối lượng. Biết chu kì bán rã của $^{{14}}\\text{{C}}$ là $T = 5730$ năm. "
            f"Tính tuổi của mẫu gỗ cổ theo đơn vị năm (làm tròn đến hàng đơn vị)."
        ),
        correct_val=round(age),
        unit="năm",
        decimals=0,
        tolerance=5.0,
        explanation_vi=(
            f"Từ $\\frac{{H}}{{H_0}} = 2^{{-t/T}} = {fmt_tex(pct / 100.0, 2)}$ suy ra:\n"
            f"$$t = T \\cdot \\frac{{\\ln(H_0/H)}}{{\\ln 2}} = 5730 \\cdot \\frac{{\\ln(100/{pct})}}{{\\ln 2}} \\approx {int(round(age))}\\text{{ năm}}$$"
        ),
    )


def p1_ln_decay_and_n_alpha(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    """Đồ thị tuyến tính ln N(t) của quá trình phân rã phóng xạ."""
    # ln N(t) = ln N0 - lambda * t -> pick clean slope lambda_h in h^-1
    ln_n0 = rng.choice([46.0, 48.0])
    lam_h = rng.choice([0.25, 0.50])  # h^-1 -> T = ln2 / lam_h
    t_step = 2.0
    pts = [(k * t_step, ln_n0 - lam_h * k * t_step) for k in range(5)]  # t = 0,2,4,6,8 h
    t_half_h = LN2 / lam_h

    fname = f"nuc-lndecay-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_flux_piecewise(
            points=pts, mode="ln_decay", x_unit="giờ", y_label="ln N",
            x_step=t_step, y_step=lam_h * t_step, x_decimals=0, y_decimals=1,
            out_path=str(asset_dir / fname),
            title="Đồ thị tuyến tính ln N theo thời gian t của mẫu phóng xạ",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        "Trong một thí nghiệm khảo sát quy luật phân rã của một mẫu chất phóng xạ, người ta biểu diễn sự phụ thuộc "
        "của $\\ln N$ (với $N$ là số hạt nhân phóng xạ còn lại tại thời điểm $t$) theo thời gian $t$ (tính bằng giờ) "
        "và thu được đồ thị là một đoạn thẳng giảm dần như hình vẽ. Lấy $\\ln 2 \\approx 0{,}693$."
    )
    f_lam = rng.choice([True, False])
    f_t = rng.choice([True, False])
    pool = [
        make_statement(
            "Từ định luật phóng xạ $N(t) = N_0 e^{-\\lambda t}$, lấy logarit tự nhiên hai vế ta thu được hàm bậc nhất $\\ln N = \\ln N_0 - \\lambda t$.",
            True,
            "Lấy logarit tự nhiên hai vế phương trình phân rã cho $\\ln N(t) = \\ln N_0 - \\lambda t$, có đồ thị là đường thẳng dốc xuống với hệ số góc $-\\lambda$.",
        ),
        make_statement(
            f"Hằng số phóng xạ của đồng vị này đọc từ độ dốc đồ thị là "
            f"$\\lambda = {fmt_tex(lam_h if f_lam else lam_h * 2.0, 2)}\\text{{ giờ}}^{{-1}}$.",
            f_lam,
            f"Từ đồ thị, sau $\\Delta t = 8\\text{{ giờ}}$, $\\ln N$ giảm đi ${fmt_tex(lam_h * 8, 1)}$, suy ra "
            f"$\\lambda = \\frac{{|\\Delta(\\ln N)|}}{{\\Delta t}} = {fmt_tex(lam_h, 2)}\\text{{ giờ}}^{{-1}}$.",
        ),
        make_statement(
            f"Chu kì bán rã của chất phóng xạ này xấp xỉ $T = {fmt_tex(t_half_h if f_t else t_half_h * 2.0, 2)}\\text{{ giờ}}$.",
            f_t,
            f"Chu kì bán rã: $T = \\frac{{\\ln 2}}{{\\lambda}} = \\frac{{0{{,}}693}}{{{fmt_tex(lam_h, 2)}}} \\approx {fmt_tex(t_half_h, 2)}\\text{{ giờ}}$.",
        ),
        make_statement(
            f"Tung độ giao điểm của đường thẳng với trục tung ($t = 0$) bằng $\\ln N_0 = {fmt_tex(ln_n0, 0)}$.",
            True,
            f"Tại $t = 0$, $\\ln N(0) = \\ln N_0 = {fmt_tex(ln_n0, 0)}$.",
        ),
        make_statement(
            "Độ dốc của đồ thị $\\ln N(t)$ càng lớn (đường thẳng càng dốc xuống) thì chu kì bán rã $T$ của đồng vị càng ngắn.",
            True,
            "Độ dốc bằng $\\lambda = \\ln 2 / T$; độ dốc càng lớn nghĩa là $\\lambda$ càng lớn nên chu kì bán rã $T$ càng ngắn.",
        ),
        make_statement(
            "Khi đun nóng mẫu phóng xạ lên nhiệt độ cao hơn, đường thẳng $\\ln N(t)$ sẽ dốc xuống nhanh hơn.",
            False,
            "Hằng số phóng xạ $\\lambda$ là đặc trưng nội tại của hạt nhân, hoàn toàn không phụ thuộc nhiệt độ hay áp suất bên ngoài.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Phân tích đồ thị tuyến tính ln N(t) của định luật phóng xạ",
        content, pool,
        image=img_url,
        image_caption="Đồ thị $\\ln N(t)$ theo thời gian $t$ (giờ)." if img_url else None,
    )


def p4_ln_decay_half_life(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    ln_n0 = 46.0
    lam_h = rng.choice([0.20, 0.25, 0.50])
    t_step = 2.0
    pts = [(k * t_step, ln_n0 - lam_h * k * t_step) for k in range(5)]
    t_half_h = 0.693 / lam_h

    fname = f"nuc-p4-ln-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_flux_piecewise(
            points=pts, mode="ln_decay", x_unit="giờ", y_label="ln N",
            x_step=t_step, y_step=lam_h * t_step, x_decimals=0, y_decimals=1,
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            "Đồ thị biểu diễn sự phụ thuộc của $\\ln N$ (số hạt nhân phóng xạ còn lại) theo thời gian $t$ (giờ) "
            "của một đồng vị phóng xạ được cho như hình vẽ. Lấy $\\ln 2 = 0{,}693$, tính chu kì bán rã $T$ của đồng vị này "
            "theo đơn vị giờ (làm tròn đến $2$ chữ số sau dấu phẩy)."
        ),
        correct_val=t_half_h,
        unit="giờ",
        decimals=2,
        image=img_url,
        image_caption="Đồ thị tuyến tính $\\ln N(t)$." if img_url else None,
        explanation_vi=(
            f"Từ đồ thị, hệ số góc cho hằng số phóng xạ $\\lambda = \\frac{{|\\Delta(\\ln N)|}}{{\\Delta t}} = {fmt_tex(lam_h, 2)}\\text{{ giờ}}^{{-1}}$.\n"
            f"Chu kì bán rã: $T = \\frac{{\\ln 2}}{{\\lambda}} = \\frac{{0{{,}}693}}{{{fmt_tex(lam_h, 2)}}} \\approx {fmt_tex(t_half_h, 2)}\\text{{ giờ}}$."
        ),
    )


PART1_TEMPLATES = [
    ("nuc_p1_structure_binding", p1_nucleus_structure_binding),
    ("nuc_p1_decay_graph", p1_radioactive_decay_graph),
    ("nuc_p1_alpha_beta_gamma", p1_alpha_beta_gamma_radiation),
    ("nuc_p1_fission_fusion", p1_fission_and_fusion),
    ("nuc_p1_carbon14", p1_carbon14_dating),
    ("nuc_p1_nuclear_med", p1_nuclear_medicine_isotopes),
    ("nuc_p1_ln_decay", p1_ln_decay_and_n_alpha),
]

PART3_TEMPLATES = [
    ("nuc_p3_radiations", p3_radiation_properties),
    ("nuc_p3_formulas", p3_nuclear_formulas),
    ("nuc_p3_isotopes", p3_isotope_applications),
    ("nuc_p3_reactions", p3_nuclear_reactions_types),
]

PART4_TEMPLATES = [
    ("nuc_p4_nucleons", p4_nucleon_count),
    ("nuc_p4_binding_per_nuc", p4_binding_energy_per_nucleon),
    ("nuc_p4_reaction_energy", p4_reaction_energy_mev),
    ("nuc_p4_remaining_mass", p4_decay_remaining_mass),
    ("nuc_p4_med_activity", p4_activity_becquerel_medicine),
    ("nuc_p4_carbon14_age", p4_carbon14_age_calc),
    ("nuc_p4_ln_decay_t", p4_ln_decay_half_life),
]
