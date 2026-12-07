"""Grade 12 - Chapter 1: Vật lí nhiệt (GDPT 2018) question templates."""

from __future__ import annotations

import os
import random
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from ..svg_plotter import plot_heating_curve_ph, plot_melting_comparison
from ..utils import (
    C_WATER,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_tex,
    fmt_vn,
    make_statement,
    make_table,
)


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_internal_energy_first_law(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    q_in = rng.choice([250, 320, 400, 480, 560, 640])
    work_out = rng.choice([120, 150, 180, 210, 240])
    while work_out >= q_in:
        work_out = q_in // 2
    delta_u = q_in - work_out
    wrong_sum = q_in + work_out
    t1_c = rng.choice([20, 25, 27, 30])
    t1_k = t1_c + 273

    content = (
        f"Người ta cung cấp nhiệt lượng $Q = {q_in}\\text{{ J}}$ cho một khối khí lí tưởng đựng trong "
        f"xi-lanh đặt nằm ngang có pít-tông chuyển động không ma sát. Khối khí nở ra đẩy pít-tông "
        f"di chuyển và thực hiện một công có độ lớn ${work_out}\\text{{ J}}$. Biết nhiệt độ ban đầu "
        f"của khối khí là $t_1 = {t1_c}^\\circ\\text{{C}}$."
    )

    flip_du = rng.choice([True, False])
    flip_sign_a = rng.choice([True, False])
    pool = [
        make_statement(
            f"Theo quy ước dấu của định luật I nhiệt động lực học $\\Delta U = A + Q$, "
            f"nhiệt lượng khối khí nhận vào có giá trị $Q = +{q_in}\\text{{ J}}$.",
            True,
            f"Hệ nhận nhiệt lượng từ bên ngoài nên $Q > 0$, tức $Q = +{q_in}\\text{{ J}}$.",
        ),
        make_statement(
            f"Công $A$ trong biểu thức $\\Delta U = A + Q$ có giá trị "
            f"${'-' if flip_sign_a else '+'}{work_out}\\text{{ J}}$.",
            flip_sign_a,
            f"Vì khối khí thực hiện công lên pít-tông (sinh công ra bên ngoài) nên theo quy ước "
            f"$A < 0$, tức $A = -{work_out}\\text{{ J}}$.",
        ),
        make_statement(
            f"Độ biến thiên nội năng của khối khí sau quá trình trên là "
            f"$\\Delta U = {delta_u if flip_du else wrong_sum}\\text{{ J}}$.",
            flip_du,
            f"Áp dụng định luật I nhiệt động lực học: "
            f"$\\Delta U = A + Q = -{work_out} + {q_in} = {delta_u}\\text{{ J}}$.",
        ),
        make_statement(
            "Nội năng của khối khí lí tưởng sau quá trình này tăng lên, kéo theo nhiệt độ của khí tăng.",
            True,
            f"Vì $\\Delta U = +{delta_u}\\text{{ J}} > 0$ nên nội năng tăng. Đối với khí lí tưởng, nội năng "
            f"chỉ phụ thuộc nhiệt độ tuyệt đối nên nhiệt độ khối khí tăng lên.",
        ),
        make_statement(
            f"Nhiệt độ ban đầu của khối khí theo thang nhiệt độ Kelvin là ${t1_k}\\text{{ K}}$.",
            True,
            f"Áp dụng công thức chuyển đổi thang nhiệt độ: $T_1 = t_1 + 273 = {t1_c} + 273 = {t1_k}\\text{{ K}}$.",
        ),
        make_statement(
            "Nếu giữ cố định pít-tông và vẫn truyền nhiệt lượng như trên thì toàn bộ nhiệt lượng đều chuyển hóa thành công cơ học.",
            False,
            "Khi pít-tông cố định (quá trình đẳng tích), khí không thực hiện công ($A = 0$) nên toàn bộ "
            "nhiệt lượng cung cấp chỉ làm tăng nội năng của khí ($\\Delta U = Q$).",
        ),
        make_statement(
            "Nội năng của một vật là tổng động năng và thế năng của các phân tử cấu tạo nên vật.",
            True,
            "Theo định nghĩa trong SGK Vật lí 12 (GDPT 2018), nội năng của vật bằng tổng động năng "
            "chuyển động nhiệt và thế năng tương tác của các phân tử cấu tạo nên vật.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Định luật I nhiệt động lực học và nội năng",
        content=content,
        statement_pool=pool,
    )


def p1_heating_curve_ph(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Choose clean parameters: P_watt * delta_tau = m * c * delta_t
    cases = [
        # (liquid_name, c, m_kg, power_w, tau_p, t_p, tau_h, t_h)
        ("nước", 4200, 0.25, 105, 100, 30.0, 300, 50.0),
        ("nước", 4200, 0.30, 126, 80, 28.0, 280, 48.0),
        ("dầu thực vật", 2000, 0.40, 80, 100, 35.0, 300, 55.0),
        ("rượu ethylic", 2500, 0.20, 50, 60, 26.0, 260, 46.0),
        ("glycerin", 2400, 0.25, 60, 100, 30.0, 350, 55.0),
    ]
    liq, c_val, m_kg, p_w, tau_p, t_p, tau_h, t_h = rng.choice(cases)
    dtau = tau_h - tau_p
    dtemp = t_h - t_p
    q_ph = p_w * dtau
    slope = dtemp / dtau
    t0 = t_p - slope * tau_p

    fname = f"thermal-ph-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_heating_curve_ph(
            tau_p=tau_p,
            temp_p=t_p,
            tau_h=tau_h,
            temp_h=t_h,
            out_path=str(asset_dir / fname),
            title=f"Đồ thị đun nóng {liq} bằng nhiệt lượng kế điện",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Trong thí nghiệm đo nhiệt dung riêng của {liq}, học sinh cho khối lượng $m = {fmt_tex(m_kg, 2)}\\text{{ kg}}$ "
        f"{liq} vào bình nhiệt lượng kế điện có công suất tỏa nhiệt ổn định $\\mathcal{{P}} = {p_w}\\text{{ W}}$. "
        f"Đồ thị biểu diễn sự phụ thuộc của nhiệt độ $t$ theo thời gian đun $\\tau$ là đường thẳng đi qua hai điểm "
        f"$P({tau_p}\\text{{ s}};\\ {fmt_tex(t_p, 1)}^\\circ\\text{{C}})$ và "
        f"$H({tau_h}\\text{{ s}};\\ {fmt_tex(t_h, 1)}^\\circ\\text{{C}})$ như hình vẽ (bỏ qua hao phí nhiệt ra môi trường)."
    )

    wrong_c = int(c_val * 0.5)
    flip_c = rng.choice([True, False])
    pool = [
        make_statement(
            f"Trong khoảng thời gian từ điểm $P$ đến điểm $H$, nhiệt độ của chất lỏng tăng thêm ${fmt_tex(dtemp, 1)}^\\circ\\text{{C}}$.",
            True,
            f"Độ tăng nhiệt độ $\\Delta t = t_H - t_P = {fmt_tex(t_h, 1)} - {fmt_tex(t_p, 1)} = {fmt_tex(dtemp, 1)}^\\circ\\text{{C}}$.",
        ),
        make_statement(
            f"Nhiệt lượng dây đốt cung cấp cho khối chất lỏng trong khoảng thời gian từ $\\tau_P$ đến $\\tau_H$ là ${fmt_int_tex(q_ph)}\\text{{ J}}$.",
            True,
            f"Nhiệt lượng cung cấp $Q = \\mathcal{{P}}(\\tau_H - \\tau_P) = {p_w} \\cdot ({tau_h} - {tau_p}) = {fmt_int_tex(q_ph)}\\text{{ J}}$.",
        ),
        make_statement(
            f"Giá trị nhiệt dung riêng đo được của {liq} là ${fmt_int_tex(c_val if flip_c else wrong_c)}\\text{{ J/(kg}}\\cdot\\text{{K)}}$.",
            flip_c,
            f"Từ $Q = mc\\Delta t \\Rightarrow c = \\frac{{\\mathcal{{P}}\\Delta\\tau}}{{m\\Delta t}} = "
            f"\\frac{{{fmt_int_tex(q_ph)}}}{{{fmt_tex(m_kg, 2)} \\cdot {fmt_tex(dtemp, 1)}}} = {fmt_int_tex(c_val)}\\text{{ J/(kg}}\\cdot\\text{{K)}}$.",
        ),
        make_statement(
            f"Nhiệt độ ban đầu của khối chất lỏng tại thời điểm $\\tau = 0\\text{{ s}}$ là ${fmt_tex(t0, 1)}^\\circ\\text{{C}}$.",
            True,
            f"Tốc độ tăng nhiệt độ $k = \\frac{{{fmt_tex(dtemp, 1)}}}{{{dtau}}} = {fmt_tex(slope, 3)}^\\circ\\text{{C/s}}$, "
            f"suy ra $t_0 = t_P - k\\tau_P = {fmt_tex(t_p, 1)} - {fmt_tex(slope * tau_p, 1)} = {fmt_tex(t0, 1)}^\\circ\\text{{C}}$.",
        ),
        make_statement(
            "Nếu tính cả phần nhiệt lượng thất thoát ra môi trường xung quanh mà vẫn dùng công thức "
            "$c = \\frac{\\mathcal{P}\\Delta\\tau}{m\\Delta t}$ thì kết quả $c$ thu được sẽ nhỏ hơn giá trị thực.",
            False,
            "Khi có hao phí nhiệt ra ngoài, độ tăng nhiệt độ $\\Delta t$ thực tế nhỏ hơn lí tưởng, nên tỉ số "
            "$\\frac{\\mathcal{P}\\Delta\\tau}{m\\Delta t}$ cho giá trị lớn hơn nhiệt dung riêng thực.",
        ),
        make_statement(
            "Độ dốc của đường thẳng trên đồ thị $(t - \\tau)$ tỉ lệ nghịch với nhiệt dung riêng $c$ của chất lỏng khi giữ nguyên $m$ và $\\mathcal{P}$.",
            True,
            "Ta có $\\frac{\\Delta t}{\\Delta\\tau} = \\frac{\\mathcal{P}}{mc}$, nên với $m$ và $\\mathcal{P}$ không đổi, độ dốc tỉ lệ nghịch với $c$.",
        ),
        make_statement(
            f"Độ biến thiên nhiệt độ $\\Delta T$ tính theo thang Kelvin giữa hai điểm $P$ và $H$ là ${fmt_tex(dtemp + 273, 1)}\\text{{ K}}$.",
            False,
            f"Mỗi độ chia trên thang Kelvin bằng đúng một độ chia trên thang Celsius nên "
            f"$\\Delta T(\\text{{K}}) = \\Delta t(^\\circ\\text{{C}}) = {fmt_tex(dtemp, 1)}\\text{{ K}}$, không cộng thêm $273$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Thí nghiệm đo nhiệt dung riêng qua đồ thị (t – τ)",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption=f"Đồ thị sự phụ thuộc của nhiệt độ $t$ theo thời gian đun $\\tau$ đi qua $P$ và $H$." if img_url else None,
    )


def p1_melting_crystalline_vs_amorphous(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (solid_name, t_start, t_melt, t_end, tau1_min, tau2_min, tau3_min, m_kg, power_w)
        ("thiếc", 32, 232, 282, 4.0, 10.0, 13.0, 0.5, 500),
        ("chì", 27, 327, 377, 5.0, 9.0, 12.0, 0.8, 400),
        ("nước đá", -20, 0, 40, 2.0, 10.0, 14.0, 0.5, 350),
        ("băng phiến (naphthalen)", 20, 80, 110, 3.0, 8.0, 11.0, 0.2, 100),
    ]
    solid, t_start, t_melt, t_end, tau1, tau2, tau3, m_kg, power_w = rng.choice(cases)
    melt_min = tau2 - tau1
    q_melt = power_w * melt_min * 60.0
    lam = q_melt / m_kg  # J/kg
    lam_kj = lam / 1000.0

    fname = f"thermal-melt-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_melting_comparison(
            t_start=t_start,
            t_melt=t_melt,
            t_end=t_end,
            tau1=tau1,
            tau2=tau2,
            tau3=tau3,
            out_path=str(asset_dir / fname),
            tau_unit="phút",
            show_amorphous=True,
            title="So sánh quá trình nóng chảy của hai chất rắn (I) và (II)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Hình vẽ biểu diễn đồ thị thay đổi nhiệt độ $t$ theo thời gian nung nóng $\\tau$ của hai mẫu chất rắn: "
        f"đường $(I)$ là mẫu {solid} khối lượng $m = {fmt_tex(m_kg, 2)}\\text{{ kg}}$ được cấp nhiệt với công suất không đổi "
        f"$\\mathcal{{P}} = {power_w}\\text{{ W}}$ (bỏ qua hao phí); đường $(II)$ là một chất rắn khác."
    )

    wrong_lam_kj = lam_kj * 2.0
    flip_lam = rng.choice([True, False])
    pool = [
        make_statement(
            f"Đường $(I)$ biểu diễn quá trình nóng chảy của chất rắn kết tinh vì có đoạn nằm ngang $BC$ ở nhiệt độ xác định ${t_melt}^\\circ\\text{{C}}$.",
            True,
            f"Chất rắn kết tinh có nhiệt độ nóng chảy xác định (đoạn $BC$ nằm ngang ở ${t_melt}^\\circ\\text{{C}}$), "
            f"còn chất rắn vô định hình nóng chảy liên tục theo dải nhiệt độ (đường $(II)$).",
        ),
        make_statement(
            "Đường $(II)$ đặc trưng cho chất rắn vô định hình (như thủy tinh, nhựa đường) vì không có nhiệt độ nóng chảy xác định.",
            True,
            "Chất rắn vô định hình không có cấu trúc tinh thể nên khi nung nóng sẽ mềm dần và chuyển sang lỏng "
            "mà không có đoạn nằm ngang trên đồ thị $(t - \\tau)$.",
        ),
        make_statement(
            f"Trong giai đoạn $BC$ (từ $\\tau = {fmt_tex(tau1, 1)}$ phút đến $\\tau = {fmt_tex(tau2, 1)}$ phút), mẫu {solid} tồn tại đồng thời cả hai thể rắn và lỏng.",
            True,
            f"Giai đoạn $BC$ kéo dài ${fmt_tex(melt_min, 1)}$ phút là giai đoạn nóng chảy, khi đó chất rắn và chất lỏng cùng tồn tại.",
        ),
        make_statement(
            "Trong suốt giai đoạn $BC$, do nhiệt độ không đổi nên nội năng của mẫu chất rắn $(I)$ cũng không đổi.",
            False,
            "Trong quá trình nóng chảy, vật vẫn nhận nhiệt lượng để phá vỡ liên kết tinh thể nên thế năng tương tác "
            "giữa các phân tử tăng, do đó nội năng của vật tăng dù nhiệt độ không đổi.",
        ),
        make_statement(
            f"Nhiệt nóng chảy riêng của {solid} tính từ đồ thị là "
            f"$\\lambda = {fmt_tex(lam_kj if flip_lam else wrong_lam_kj, 1)}\\text{{ kJ/kg}}$.",
            flip_lam,
            f"Thời gian nóng chảy $\\Delta\\tau = {fmt_tex(tau2, 1)} - {fmt_tex(tau1, 1)} = {fmt_tex(melt_min, 1)}\\text{{ phút}} = {int(melt_min * 60)}\\text{{ s}}$. "
            f"Nhiệt lượng nóng chảy $Q = \\mathcal{{P}}\\Delta\\tau = {power_w} \\cdot {int(melt_min * 60)} = {fmt_int_tex(int(q_melt))}\\text{{ J}}$. "
            f"Suy ra $\\lambda = \\frac{{Q}}{{m}} = \\frac{{{fmt_int_tex(int(q_melt))}}}{{{fmt_tex(m_kg, 2)}}} = {fmt_tex(lam_kj, 1)}\\text{{ kJ/kg}}$.",
        ),
        make_statement(
            f"Trong giai đoạn $CD$ (sau phút thứ ${fmt_tex(tau2, 1)}$), toàn bộ mẫu {solid} đã chuyển hoàn toàn sang thể lỏng và tiếp tục nóng lên.",
            True,
            f"Tại điểm $C$ ($\\tau = {fmt_tex(tau2, 1)}$ phút), mẫu chất đã nóng chảy hoàn toàn thành lỏng; "
            f"trên đoạn $CD$, nhiệt độ chất lỏng tăng từ ${t_melt}^\\circ\\text{{C}}$ lên ${t_end}^\\circ\\text{{C}}$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Đồ thị nóng chảy của chất rắn kết tinh và vô định hình",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Đồ thị nhiệt độ theo thời gian của chất rắn kết tinh (I) và chất rắn vô định hình (II)." if img_url else None,
    )


def p1_thermal_equilibrium_alloy(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Clean exact t_eq cases
    cases = [
        # (metal, c_m, m_m, t_m, m_w, t_w)
        ("nhôm", 880, 0.5, 100.0, 0.44, 20.0),      # c_m*m_m = 440, c_w*m_w = 1848 -> clean? let's compute exact!
        ("đồng", 380, 0.5, 115.0, 0.20, 20.0),
        ("sắt", 460, 1.0, 120.0, 0.50, 20.0),
        ("thép", 450, 0.8, 130.0, 0.30, 25.0),
    ]
    metal, c_m, m_m, t_m, m_w, t_w = rng.choice(cases)
    cap_m = m_m * c_m
    cap_w = m_w * C_WATER
    t_eq = (cap_m * t_m + cap_w * t_w) / (cap_m + cap_w)
    q_exch = cap_w * (t_eq - t_w)
    q_exch_kj = q_exch / 1000.0
    t_avg_wrong = 0.5 * (t_m + t_w)

    content = (
        f"Thả một miếng {metal} có khối lượng $m_1 = {fmt_tex(m_m, 2)}\\text{{ kg}}$, nhiệt dung riêng "
        f"$c_1 = {c_m}\\text{{ J/(kg}}\\cdot\\text{{K)}}$ đang ở nhiệt độ $t_1 = {fmt_tex(t_m, 0)}^\\circ\\text{{C}}$ "
        f"vào một bình cách nhiệt chứa $m_2 = {fmt_tex(m_w, 2)}\\text{{ kg}}$ nước ở nhiệt độ $t_2 = {fmt_tex(t_w, 0)}^\\circ\\text{{C}}$. "
        f"Biết nhiệt dung riêng của nước là $c_2 = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$ và bỏ qua sự trao đổi nhiệt với bình và môi trường."
    )

    flip_teq = rng.choice([True, False])
    pool = [
        make_statement(
            f"Trong quá trình trao đổi nhiệt, nhiệt lượng tự truyền từ miếng {metal} sang nước cho tới khi hai vật có cùng nhiệt độ.",
            True,
            f"Vì $t_1 = {fmt_tex(t_m, 0)}^\\circ\\text{{C}} > t_2 = {fmt_tex(t_w, 0)}^\\circ\\text{{C}}$ nên nhiệt tự truyền từ vật nóng hơn ({metal}) sang vật lạnh hơn (nước).",
        ),
        make_statement(
            f"Nhiệt độ cân bằng của hệ là ${fmt_tex(t_eq if flip_teq else t_avg_wrong, 1)}^\\circ\\text{{C}}$.",
            flip_teq,
            f"Từ phương trình cân bằng nhiệt $m_1 c_1 (t_1 - t) = m_2 c_2 (t - t_2)$ suy ra "
            f"$t = \\frac{{m_1 c_1 t_1 + m_2 c_2 t_2}}{{m_1 c_1 + m_2 c_2}} \\approx {fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$.",
        ),
        make_statement(
            f"Nhiệt lượng mà nước đã thu vào để đạt trạng thái cân bằng nhiệt xấp xỉ ${fmt_tex(q_exch_kj, 2)}\\text{{ kJ}}$.",
            True,
            f"Nhiệt lượng nước thu vào $Q_{{\\text{{thu}}}} = m_2 c_2 (t - t_2) \\approx {fmt_tex(q_exch, 0)}\\text{{ J}} \\approx {fmt_tex(q_exch_kj, 2)}\\text{{ kJ}}$.",
        ),
        make_statement(
            f"Độ giảm nhiệt độ của miếng {metal} nhỏ hơn độ tăng nhiệt độ của nước.",
            False,
            f"Vì $m_1 c_1 = {fmt_tex(cap_m, 0)}\\text{{ J/K}} < m_2 c_2 = {fmt_tex(cap_w, 0)}\\text{{ J/K}}$ nên để $Q_{{\\text{{tỏa}}}} = Q_{{\\text{{thu}}}}$, "
            f"độ giảm nhiệt độ của miếng {metal} (${fmt_tex(t_m - t_eq, 1)}^\\circ\\text{{C}}$) lớn hơn nhiều độ tăng nhiệt độ của nước (${fmt_tex(t_eq - t_w, 1)}^\\circ\\text{{C}}$).",
        ),
        make_statement(
            "Khi đạt cân bằng nhiệt, tổng nội năng của hệ cô lập (gồm miếng kim loại và nước) được bảo toàn.",
            True,
            "Hệ không trao đổi nhiệt và không thực hiện công với bên ngoài nên tổng độ biến thiên nội năng của cả hệ bằng $0$.",
        ),
        make_statement(
            "Nếu tính thêm nhiệt dung của bình nhiệt lượng kế (ban đầu cùng nhiệt độ với nước) thì nhiệt độ cân bằng thực tế sẽ cao hơn kết quả tính trên.",
            False,
            "Bình cũng thu thêm nhiệt lượng từ miếng kim loại nóng nên nhiệt độ cân bằng thực tế sẽ thấp hơn khi bỏ qua nhiệt dung của bình.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Cân bằng nhiệt giữa kim loại và nước",
        content=content,
        statement_pool=pool,
    )


def p1_electric_kettle_vaporization(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    m_w = rng.choice([1.0, 1.2, 1.5, 2.0])
    t0 = rng.choice([20, 25, 30])
    p_w = rng.choice([1500, 1800, 2000])
    eff = rng.choice([0.8, 0.85, 0.9])
    l_vap = 2.26e6  # J/kg
    m_evap = rng.choice([0.05, 0.1, 0.15])

    q_boil = m_w * C_WATER * (100 - t0)
    t_boil = q_boil / (p_w * eff)
    q_vap = m_evap * l_vap
    t_vap = q_vap / (p_w * eff)

    content = (
        f"Một ấm siêu tốc có công suất định mức $\\mathcal{{P}} = {p_w}\\text{{ W}}$ và hiệu suất "
        f"$H = {int(eff * 100)}\\%$ dùng để đun $m = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước từ nhiệt độ "
        f"$t_0 = {t0}^\\circ\\text{{C}}$ đến khi sôi ở $100^\\circ\\text{{C}}$ (áp suất tiêu chuẩn). "
        f"Cho nhiệt dung riêng của nước $c = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$ và nhiệt hóa hơi riêng "
        f"của nước ở $100^\\circ\\text{{C}}$ là $L = 2{{,}}26\\times 10^6\\text{{ J/kg}}$."
    )

    flip_tboil = rng.choice([True, False])
    t_boil_no_eff = q_boil / p_w
    pool = [
        make_statement(
            f"Nhiệt lượng có ích cần cung cấp để đun sôi khối nước đến $100^\\circ\\text{{C}}$ là ${fmt_tex(q_boil / 1000.0, 1)}\\text{{ kJ}}$.",
            True,
            f"Ta có $Q_1 = mc(100 - t_0) = {fmt_tex(m_w, 1)} \\cdot 4200 \\cdot (100 - {t0}) = {fmt_int_tex(int(q_boil))}\\text{{ J}} = {fmt_tex(q_boil / 1000.0, 1)}\\text{{ kJ}}$.",
        ),
        make_statement(
            f"Công suất nhiệt có ích truyền cho nước của ấm điện là ${int(p_w * eff)}\\text{{ W}}$.",
            True,
            f"Công suất có ích $\\mathcal{{P}}_i = H\\mathcal{{P}} = {fmt_tex(eff, 2)} \\cdot {p_w} = {int(p_w * eff)}\\text{{ W}}$.",
        ),
        make_statement(
            f"Thời gian đun nước từ ${t0}^\\circ\\text{{C}}$ đến lúc bắt đầu sôi xấp xỉ ${fmt_tex(t_boil if flip_tboil else t_boil_no_eff, 1)}\\text{{ s}}$.",
            flip_tboil,
            f"Thời gian đun sôi $\\tau_1 = \\frac{{Q_1}}{{H\\mathcal{{P}}}} = \\frac{{{fmt_int_tex(int(q_boil))}}}{{{int(p_w * eff)}}} \\approx {fmt_tex(t_boil, 1)}\\text{{ s}}$.",
        ),
        make_statement(
            f"Nếu ấm không tự ngắt, để hóa hơi hoàn toàn ${fmt_tex(m_evap * 1000, 0)}\\text{{ g}}$ nước ở $100^\\circ\\text{{C}}$ cần thêm nhiệt lượng ${fmt_tex(q_vap / 1000.0, 1)}\\text{{ kJ}}$.",
            True,
            f"Nhiệt lượng hóa hơi $Q_2 = L\\Delta m = 2{{,}}26\\times 10^6 \\cdot {fmt_tex(m_evap, 2)} = {fmt_tex(q_vap / 1000.0, 1)}\\text{{ kJ}}$.",
        ),
        make_statement(
            f"Thời gian để làm hóa hơi ${fmt_tex(m_evap * 1000, 0)}\\text{{ g}}$ nước đang sôi ở $100^\\circ\\text{{C}}$ xấp xỉ ${fmt_tex(t_vap, 1)}\\text{{ s}}$.",
            True,
            f"Ta có $\\tau_2 = \\frac{{Q_2}}{{H\\mathcal{{P}}}} = \\frac{{{fmt_int_tex(int(q_vap))}}}{{{int(p_w * eff)}}} \\approx {fmt_tex(t_vap, 1)}\\text{{ s}}$.",
        ),
        make_statement(
            "Trong quá trình nước đang sôi ở áp suất khí quyển tiêu chuẩn, nhiệt độ của nước tiếp tục tăng đều theo thời gian.",
            False,
            "Ở áp suất không đổi, trong suốt quá trình sôi nhiệt độ chất lỏng giữ nguyên ở nhiệt độ sôi ($100^\\circ\\text{{C}}$); nhiệt lượng nhận thêm chỉ dùng để chuyển thể lỏng sang hơi.",
        ),
        make_statement(
            "Sự bay hơi của nước chỉ xảy ra khi nước đạt đến đúng $100^\\circ\\text{C}$.",
            False,
            "Sự bay hơi xảy ra ở bề mặt chất lỏng tại mọi nhiệt độ, còn sự sôi mới xảy ra ở nhiệt độ sôi xác định (trong cả lòng chất lỏng và trên mặt thoáng).",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Hiệu suất ấm điện và quá trình hóa hơi của nước",
        content=content,
        statement_pool=pool,
    )


def p1_heat_engine_and_scales(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    q1_kj = rng.choice([80, 100, 120, 150, 200])
    eff_pct = rng.choice([25, 30, 35, 40])
    a_kj = q1_kj * eff_pct / 100.0
    q2_kj = q1_kj - a_kj
    t_hot_c = rng.choice([327, 427, 527])
    t_cold_c = rng.choice([27, 37, 47])
    t_hot_k = t_hot_c + 273
    t_cold_k = t_cold_c + 273

    content = (
        f"Một động cơ nhiệt thực tế hoạt động giữa nguồn nóng ở nhiệt độ $t_1 = {t_hot_c}^\\circ\\text{{C}}$ "
        f"và nguồn lạnh ở nhiệt độ $t_2 = {t_cold_c}^\\circ\\text{{C}}$. Trong mỗi chu trình hoạt động, "
        f"tác nhân nhận nhiệt lượng $Q_1 = {q1_kj}\\text{{ kJ}}$ từ nguồn nóng và thực hiện công cơ học "
        f"$A = {fmt_tex(a_kj, 1)}\\text{{ kJ}}$."
    )

    pool = [
        make_statement(
            f"Hiệu suất thực tế của động cơ nhiệt này là $H = {eff_pct}\\%$.",
            True,
            f"Hiệu suất động cơ nhiệt $H = \\frac{{A}}{{Q_1}} = \\frac{{{fmt_tex(a_kj, 1)}}}{{{q1_kj}}} = {eff_pct}\\%$.",
        ),
        make_statement(
            f"Nhiệt lượng mà tác nhân tỏa ra cho nguồn lạnh trong mỗi chu trình là $Q_2 = {fmt_tex(q2_kj, 1)}\\text{{ kJ}}$.",
            True,
            f"Theo định luật bảo toàn năng lượng: $Q_2 = Q_1 - A = {q1_kj} - {fmt_tex(a_kj, 1)} = {fmt_tex(q2_kj, 1)}\\text{{ kJ}}$.",
        ),
        make_statement(
            f"Nhiệt độ tuyệt đối của nguồn nóng và nguồn lạnh lần lượt là ${t_hot_k}\\text{{ K}}$ và ${t_cold_k}\\text{{ K}}$.",
            True,
            f"Áp dụng $T(\\text{{K}}) = t(^\\circ\\text{{C}}) + 273$: $T_1 = {t_hot_c} + 273 = {t_hot_k}\\text{{ K}}$ và $T_2 = {t_cold_c} + 273 = {t_cold_k}\\text{{ K}}$.",
        ),
        make_statement(
            f"Hiệu nhiệt độ giữa nguồn nóng và nguồn lạnh theo thang Kelvin là ${t_hot_k - t_cold_k + 273}\\text{{ K}}$.",
            False,
            f"Hiệu nhiệt độ $\\Delta T = T_1 - T_2 = {t_hot_k} - {t_cold_k} = {t_hot_k - t_cold_k}\\text{{ K}}$ (bằng đúng $t_1 - t_2$).",
        ),
        make_statement(
            "Một động cơ nhiệt lí tưởng có thể chuyển hóa $100\\%$ nhiệt lượng nhận từ nguồn nóng thành công cơ học mà không tỏa nhiệt ra nguồn lạnh.",
            False,
            "Không thể chế tạo động cơ nhiệt có hiệu suất $100\\%$; mọi động cơ nhiệt hoạt động tuần hoàn đều phải tỏa một phần nhiệt lượng cho nguồn lạnh.",
        ),
        make_statement(
            "Sau mỗi chu trình kín trở về trạng thái ban đầu, độ biến thiên nội năng của tác nhân bằng $0$.",
            True,
            "Nội năng là hàm trạng thái nên khi tác nhân trở lại trạng thái ban đầu sau một chu trình kín, $\\Delta U = 0$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Hiệu suất động cơ nhiệt và thang nhiệt độ Kelvin",
        content=content,
        statement_pool=pool,
    )


# ===========================================================================
# PART 3: MATCHING 4x6 TEMPLATES
# ===========================================================================
def p3_thermal_quantities_units(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đại lượng Vật lí nhiệt ở Cột I (1–4) với đơn vị đo chuẩn trong hệ SI ở Cột II (A–F).",
        pairs=[
            ("Nhiệt dung riêng ($c$)", "$\\text{J/(kg}\\cdot\\text{K)}$", "Từ $Q = mc\\Delta T$, đơn vị SI của nhiệt dung riêng là $\\text{J/(kg}\\cdot\\text{K)}$."),
            ("Nhiệt nóng chảy riêng ($\\lambda$)", "$\\text{J/kg}$", "Từ $Q = \\lambda m$, đơn vị SI của nhiệt nóng chảy riêng là $\\text{J/kg}$."),
            ("Nhiệt độ tuyệt đối ($T$)", "Kelvin ($\\text{K}$)", "Đơn vị chuẩn của nhiệt độ nhiệt động lực học trong hệ SI là Kelvin ($\\text{K}$)."),
            ("Nội năng ($U$)", "Jun ($\\text{J}$)", "Nội năng là một dạng năng lượng nên đơn vị chuẩn SI là Jun ($\\text{J}$)."),
        ],
        distractors=[
            ("Oát ($\\text{W}$)", "đơn vị của công suất"),
            ("Pascal ($\\text{Pa}$)", "đơn vị của áp suất"),
        ],
    )


def p3_thermal_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi nội dung về Vật lí nhiệt ở Cột I (1–4) với biểu thức tính đúng ở Cột II (A–F).",
        pairs=[
            ("Định luật I nhiệt động lực học", "$\\Delta U = A + Q$", "Độ biến thiên nội năng của hệ bằng tổng công và nhiệt lượng hệ nhận được: $\\Delta U = A + Q$."),
            ("Nhiệt lượng thu vào khi chất lỏng nóng lên", "$Q = mc\\Delta T$", "Nhiệt lượng làm thay đổi nhiệt độ khối chất khối lượng $m$ là $Q = mc\\Delta T$."),
            ("Nhiệt lượng cần để hóa hơi hoàn toàn ở nhiệt độ sôi", "$Q = Lm$", "Nhiệt lượng hóa hơi tỉ lệ với khối lượng hóa hơi theo hệ thức $Q = Lm$."),
            ("Liên hệ thang nhiệt độ Kelvin và Celsius", "$T(\\text{K}) = t(^\\circ\\text{C}) + 273$", "Công thức quy đổi chuẩn SGK GDPT 2018 là $T(\\text{K}) = t(^\\circ\\text{C}) + 273$."),
        ],
        distractors=[
            ("$pV = nRT$", "phương trình Clapeyron của khí lí tưởng"),
            ("$F = BIl\\sin\\alpha$", "công thức độ lớn lực từ"),
        ],
    )


def p3_phase_transitions(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi quá trình hoặc trạng thái vật chất ở Cột I (1–4) với đặc điểm mô hình động học phân tử đúng ở Cột II (A–F).",
        pairs=[
            ("Thể rắn kết tinh", "Các phân tử sắp xếp trật tự theo mạng tinh thể và dao động quanh vị trí cân bằng cố định.", "Chất rắn kết tinh có cấu trúc mạng tinh thể xác định, phân tử dao động tại chỗ."),
            ("Thể lỏng", "Các phân tử dao động quanh vị trí cân bằng có thể di chuyển nên có thể tích riêng nhưng không có hình dạng riêng.", "Ở thể lỏng, lực tương tác yếu hơn thể rắn nên chất lỏng có tính chảy và mang hình dạng bình chứa."),
            ("Sự nóng chảy của chất rắn kết tinh", "Nhiệt độ không đổi, nhiệt lượng nhận vào dùng để phá vỡ liên kết tinh thể.", "Trong suốt quá trình nóng chảy, nhiệt độ bằng $t_{\\text{nc}}$ không đổi và thế năng phân tử tăng."),
            ("Sự ngưng tụ", "Chất chuyển từ thể khí sang thể lỏng đồng thời tỏa nhiệt ra môi trường.", "Khi ngưng tụ, các phân tử lại gần nhau hơn và tỏa nhiệt lượng ra bên ngoài."),
        ],
        distractors=[
            ("Các phân tử đứng yên hoàn toàn ở mọi nhiệt độ trên $0\\text{ K}$.", "sai vì các phân tử luôn chuyển động nhiệt hỗn loạn"),
            ("Quá trình chất rắn chuyển trực tiếp sang thể khí gọi là sự đông đặc.", "sai vì đó là sự thăng hoa, không phải đông đặc"),
        ],
    )


def p3_first_law_signs(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi quá trình trao đổi năng lượng của hệ khí trong $\\Delta U = A + Q$ ở Cột I (1–4) với quy ước dấu đúng ở Cột II (A–F).",
        pairs=[
            ("Khối khí nhận nhiệt và bị nén từ bên ngoài", "$Q > 0$ và $A > 0$", "Hệ nhận nhiệt ($Q > 0$) và nhận công ($A > 0$) nên nội năng chắc chắn tăng."),
            ("Khối khí nhận nhiệt đồng thời giãn nở đẩy pít-tông", "$Q > 0$ và $A < 0$", "Hệ nhận nhiệt ($Q > 0$) và thực hiện công ra ngoài ($A < 0$)."),
            ("Khối khí truyền nhiệt ra môi trường và bị nén", "$Q < 0$ và $A > 0$", "Hệ tỏa nhiệt ($Q < 0$) và nhận công từ bên ngoài ($A > 0$)."),
            ("Khối khí truyền nhiệt ra ngoài trong bình kín cứng", "$Q < 0$ và $A = 0$", "Bình cứng có thể tích không đổi nên $A = 0$; hệ tỏa nhiệt nên $Q < 0$."),
        ],
        distractors=[
            ("$Q = 0$ và $A = 0$ nhưng $\\Delta U > 0$", "trái với định luật I nhiệt động lực học"),
            ("$Q > 0$ và $A > 0$ nên $\\Delta U < 0$", "sai vì tổng hai số dương phải dương"),
        ],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (RECOGNITION + APPLIED)
# ===========================================================================
def p4_kelvin_conversion(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Recognition-level quick calculation
    t_c = rng.choice([27, 37, 45, 62, 85, 127])
    t_k = t_c + 273
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Nhiệt kế phòng thí nghiệm đo được nhiệt độ của một mẫu dung dịch là $t = {t_c}^\\circ\\text{{C}}$. "
            f"Trong thang nhiệt độ Kelvin, nhiệt độ của mẫu dung dịch này bằng bao nhiêu Kelvin ($\\text{{K}}$)? "
            f"(Lấy $T(\\text{{K}}) = t(^\\circ\\text{{C}}) + 273$)."
        ),
        correct_val=float(t_k),
        unit="K",
        decimals=0,
        explanation_vi=f"Áp dụng công thức chuyển đổi thang nhiệt độ: $$T = t + 273 = {t_c} + 273 = {t_k}\\text{{ K}}$$",
    )


def p4_first_law_delta_u(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    q_val = rng.choice([120, 180, 240, 300, 350])
    a_mag = rng.choice([200, 260, 400, 450])
    # Sometimes net negative to test sign awareness
    is_release = rng.choice([True, False])
    if is_release:
        du = -q_val + a_mag
        prompt = (
            f"Người ta thực hiện công $A = {a_mag}\\text{{ J}}$ để nén khối khí trong xi-lanh. "
            f"Trong quá trình nén, khối khí truyền ra môi trường xung quanh một nhiệt lượng ${q_val}\\text{{ J}}$. "
            f"Tính độ biến thiên nội năng $\\Delta U$ của khối khí theo đơn vị Jun ($\\text{{J}}$)."
        )
        exp = (
            f"Khí nhận công nên $A = +{a_mag}\\text{{ J}}$, khí truyền nhiệt ra ngoài nên $Q = -{q_val}\\text{{ J}}$.\n"
            f"$$\\Delta U = A + Q = {a_mag} - {q_val} = {du}\\text{{ J}}$$"
        )
    else:
        du = q_val - a_mag
        prompt = (
            f"Truyền nhiệt lượng ${q_val}\\text{{ J}}$ cho một khối khí trong xi-lanh thì khí nở ra "
            f"thực hiện công có độ lớn ${a_mag}\\text{{ J}}$ đẩy pít-tông. Tính độ biến thiên nội năng $\\Delta U$ "
            f"của khối khí theo đơn vị Jun ($\\text{{J}}$, ghi rõ dấu âm nếu nội năng giảm)."
        )
        exp = (
            f"Khí nhận nhiệt $Q = +{q_val}\\text{{ J}}$ và sinh công $A = -{a_mag}\\text{{ J}}$.\n"
            f"$$\\Delta U = A + Q = -{a_mag} + {q_val} = {du}\\text{{ J}}$$"
        )
    return build_part4_blank(
        index=index, number=number, prompt=prompt, correct_val=float(du), unit="J", decimals=0, explanation_vi=exp
    )


def p4_specific_heat_kettle(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_w = rng.choice([1.0, 1.5, 2.0])
    t0 = rng.choice([20, 25, 30])
    p_w = rng.choice([1200, 1500, 2000])
    eff = rng.choice([0.75, 0.8, 0.84])
    q_need = m_w * C_WATER * (100 - t0)
    tau_s = q_need / (p_w * eff)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một ấm điện công suất $\\mathcal{{P}} = {p_w}\\text{{ W}}$, hiệu suất $H = {int(eff * 100)}\\%$ "
            f"dùng để đun $m = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước từ ${t0}^\\circ\\text{{C}}$ đến sôi ở $100^\\circ\\text{{C}}$. "
            f"Cho nhiệt dung riêng của nước $c = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$. Tính thời gian đun sôi nước theo đơn vị giây (làm tròn đến hàng đơn vị)."
        ),
        correct_val=round(tau_s),
        unit="s",
        decimals=0,
        tolerance=1.0,
        explanation_vi=(
            f"Nhiệt lượng có ích: $Q = mc\\Delta t = {fmt_tex(m_w, 1)} \\cdot 4200 \\cdot (100 - {t0}) = {fmt_int_tex(int(q_need))}\\text{{ J}}$.\n"
            f"Thời gian đun: $$\\tau = \\frac{{Q}}{{H\\mathcal{{P}}}} = \\frac{{{fmt_int_tex(int(q_need))}}}{{{fmt_tex(eff, 2)} \\cdot {p_w}}} \\approx {int(round(tau_s))}\\text{{ s}}$$"
        ),
    )


def p4_melting_latent_heat(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_ice = rng.choice([0.2, 0.4, 0.5, 0.8])
    t_ice = rng.choice([-10, -15, -20])
    t_final = rng.choice([20, 25, 30])
    c_ice = 2100.0
    lam_ice = 3.34e5
    q_total = m_ice * (c_ice * (0 - t_ice) + lam_ice + C_WATER * t_final)
    q_kj = q_total / 1000.0
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Tính tổng nhiệt lượng tối thiểu (theo đơn vị $\\text{{kJ}}$, làm tròn đến $1$ chữ số sau dấu phẩy) cần cung cấp "
            f"để làm một cục nước đá khối lượng $m = {fmt_tex(m_ice, 1)}\\text{{ kg}}$ đang ở ${t_ice}^\\circ\\text{{C}}$ "
            f"nóng chảy hoàn toàn và tăng nhiệt độ lên ${t_final}^\\circ\\text{{C}}$. Cho nhiệt dung riêng của nước đá $c_1 = 2100\\text{{ J/(kg}}\\cdot\\text{{K)}}$, "
            f"của nước $c_2 = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$ và nhiệt nóng chảy riêng của nước đá $\\lambda = 3{{,}}34\\times 10^5\\text{{ J/kg}}$."
        ),
        correct_val=q_kj,
        unit="kJ",
        decimals=1,
        explanation_vi=(
            f"Tổng nhiệt lượng gồm 3 giai đoạn:\n"
            f"$$Q = m\\big[c_1(0 - ({t_ice})) + \\lambda + c_2({t_final} - 0)\\big] = {fmt_tex(m_ice, 1)} \\cdot "
            f"\\big[{int(c_ice * (-t_ice))} + 334\\,000 + {int(C_WATER * t_final)}\\big] = {fmt_tex(q_kj, 1)}\\text{{ kJ}}$$"
        ),
    )


def p4_thermal_equilibrium_pan(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_al = rng.choice([0.5, 0.8, 1.0])
    c_al = 880.0
    t_al = rng.choice([120, 150, 180])
    m_w = rng.choice([0.4, 0.5, 0.6])
    t_w = rng.choice([20, 25])
    t_eq = (m_al * c_al * t_al + m_w * C_WATER * t_w) / (m_al * c_al + m_w * C_WATER)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Đổ $m_2 = {fmt_tex(m_w, 1)}\\text{{ kg}}$ nước ở nhiệt độ ${t_w}^\\circ\\text{{C}}$ vào một chiếc nồi nhôm "
            f"khối lượng $m_1 = {fmt_tex(m_al, 1)}\\text{{ kg}}$ đang nóng ở nhiệt độ ${t_al}^\\circ\\text{{C}}$. "
            f"Cho $c_{{\\text{{nhôm}}}} = 880\\text{{ J/(kg}}\\cdot\\text{{K)}}$, $c_{{\\text{{nước}}}} = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$. "
            f"Bỏ qua tỏa nhiệt ra không khí, tính nhiệt độ cân bằng của hệ theo $^\\circ\\text{{C}}$ (làm tròn đến $1$ chữ số sau dấu phẩy)."
        ),
        correct_val=t_eq,
        unit="°C",
        decimals=1,
        explanation_vi=(
            f"Phương trình cân bằng nhiệt: $m_1 c_1 (t_1 - t) = m_2 c_2 (t - t_2)$.\n"
            f"$$t = \\frac{{{fmt_tex(m_al, 1)} \\cdot 880 \\cdot {t_al} + {fmt_tex(m_w, 1)} \\cdot 4200 \\cdot {t_w}}}"
            f"{{{fmt_tex(m_al, 1)} \\cdot 880 + {fmt_tex(m_w, 1)} \\cdot 4200}} \\approx {fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$$"
        ),
    )


def p4_heating_graph_c(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    m_kg = rng.choice([0.2, 0.25, 0.4])
    c_true = rng.choice([2000, 2400, 2500, 3800])
    dtau = rng.choice([150, 200, 250])
    dtemp = rng.choice([15.0, 20.0, 25.0])
    power_w = m_kg * c_true * dtemp / dtau
    tau_p = 50
    t_p = 25.0
    tau_h = tau_p + dtau
    t_h = t_p + dtemp

    fname = f"thermal-p4-ph-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_heating_curve_ph(
            tau_p=tau_p,
            temp_p=t_p,
            tau_h=tau_h,
            temp_h=t_h,
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một mẫu chất lỏng khối lượng $m = {fmt_tex(m_kg, 2)}\\text{{ kg}}$ được đun nóng đều bởi nguồn điện "
            f"công suất $\\mathcal{{P}} = {fmt_tex(power_w, 1)}\\text{{ W}}$ (bỏ qua hao phí nhiệt). Đồ thị nhiệt độ theo "
            f"thời gian đi qua hai điểm $P({tau_p}\\text{{ s}};\\ {fmt_tex(t_p, 0)}^\\circ\\text{{C}})$ và "
            f"$H({tau_h}\\text{{ s}};\\ {fmt_tex(t_h, 0)}^\\circ\\text{{C}})$ như hình vẽ. Tính nhiệt dung riêng $c$ "
            f"của chất lỏng theo đơn vị $\\text{{J/(kg}}\\cdot\\text{{K)}}$."
        ),
        correct_val=float(c_true),
        unit="$\\text{J/(kg}\\cdot\\text{K)}$",
        decimals=0,
        image=img_url,
        image_caption="Đồ thị $(t - \\tau)$ đi qua hai điểm $P$ và $H$." if img_url else None,
        explanation_vi=(
            f"Từ đồ thị, trong $\\Delta\\tau = {tau_h} - {tau_p} = {dtau}\\text{{ s}}$, nhiệt độ tăng $\\Delta t = {fmt_tex(t_h, 0)} - {fmt_tex(t_p, 0)} = {fmt_tex(dtemp, 0)}^\\circ\\text{{C}}$.\n"
            f"$$c = \\frac{{\\mathcal{{P}}\\Delta\\tau}}{{m\\Delta t}} = \\frac{{{fmt_tex(power_w, 1)} \\cdot {dtau}}}{{{fmt_tex(m_kg, 2)} \\cdot {fmt_tex(dtemp, 0)}}} = {c_true}\\text{{ J/(kg}}\\cdot\\text{{K)}}$$"
        ),
    )


def p1_vap_electronic_scale(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    """Đo nhiệt hóa hơi riêng của nước bằng ấm siêu tốc đặt trên cân điện tử."""
    cases = [
        # (P_W, m0_g, dm_per_60s_g, L_kJ_kg) -> Q = P*60 = (dm/1000)*L*1000 => L = P*60 / dm (kJ/kg)
        # Water L ~ 2250 - 2300 kJ/kg: P=1500 W -> in 120s Q=180 kJ -> dm = 80 g -> L = 2250 kJ/kg!
        (1500, 1200, 40, 2250),  # 60s -> 40g, 120s -> 80g, 180s -> 120g
        (1150, 1000, 30, 2300),  # 60s -> 30g, 120s -> 60g, 180s -> 90g
        (1840, 1500, 48, 2300),  # 60s -> 48g
    ]
    p_w, m0_g, dm60, l_kj = rng.choice(cases)
    rows = [
        ["$0$", f"${m0_g}$"],
        ["$60$", f"${m0_g - dm60}$"],
        ["$120$", f"${m0_g - 2 * dm60}$"],
        ["$180$", f"${m0_g - 3 * dm60}$"],
    ]
    tbl = make_table(
        f"Số chỉ của cân điện tử đặt ấm nước đang sôi mở nắp (công suất ổn định $\\mathcal{{P}} = {p_w}\\text{{ W}}$)",
        ["Thời gian đun sôi $t$ ($\\text{s}$)", "Số chỉ cân điện tử $m$ ($\\text{g}$)"],
        rows,
    )
    dm180 = 3 * dm60
    q180_kj = p_w * 180 / 1000.0

    content = (
        f"Để đo nhiệt hóa hơi riêng của nước ở $100^\\circ\\text{{C}}$, một học sinh đặt ấm điện công suất không đổi "
        f"$\\mathcal{{P}} = {p_w}\\text{{ W}}$ chứa nước lên cân điện tử, đun đến khi nước sôi mạnh thì mở nắp ấm "
        f"và bắt đầu bấm giờ ghi lại số chỉ của cân theo thời gian như bảng dưới đây (ban đầu coi như bỏ qua hao phí nhiệt)."
    )
    f_dm = rng.choice([True, False])
    f_l = rng.choice([True, False])
    pool = [
        make_statement(
            f"Trong $180\\text{{ s}}$ kể từ lúc bắt đầu đo, khối lượng nước đã hóa hơi là "
            f"$\\Delta m = {dm180 if f_dm else dm60}\\text{{ g}}$.",
            f_dm,
            f"Khối lượng nước bay hơi bằng độ giảm số chỉ cân điện tử: $\\Delta m = {m0_g} - {m0_g - dm180} = {dm180}\\text{{ g}}$.",
        ),
        make_statement(
            f"Nhiệt lượng mà ấm điện cung cấp cho nước trong $180\\text{{ s}}$ sôi là $Q = {fmt_tex(q180_kj, 0)}\\text{{ kJ}}$.",
            True,
            f"Nhiệt lượng cung cấp: $Q = \\mathcal{{P}} t = {p_w} \\cdot 180 = {fmt_int_tex(int(q180_kj * 1000))}\\text{{ J}} = {fmt_tex(q180_kj, 0)}\\text{{ kJ}}$.",
        ),
        make_statement(
            f"Giá trị nhiệt hóa hơi riêng của nước xác định từ thí nghiệm là "
            f"$L = {fmt_tex((l_kj if f_l else l_kj * 0.5) / 1000.0, 2)}\\times 10^6\\text{{ J/kg}}$.",
            f_l,
            f"Nhiệt hóa hơi riêng: $L = \\frac{{\\mathcal{{P}} t}}{{\\Delta m}} = \\frac{{{int(q180_kj * 1000)}}}{{{fmt_tex(dm180 / 1000.0, 3)}}} = {fmt_tex(l_kj / 1000.0, 2)}\\times 10^6\\text{{ J/kg}}$.",
        ),
        make_statement(
            "Trong suốt quá trình nước đang sôi ở áp suất khí quyển tiêu chuẩn, nhiệt độ của nước giữ không đổi ở $100^\\circ\\text{C}$.",
            True,
            "Khi chất lỏng đang sôi ở áp suất không đổi, toàn bộ nhiệt lượng nhận vào dùng để phá vỡ liên kết phân tử cho sự hóa hơi nên nhiệt độ không đổi.",
        ),
        make_statement(
            "Việc mở nắp ấm trong quá trình đo giúp hơi nước thoát tự do ra ngoài để cân điện tử ghi nhận đúng khối lượng nước đã hóa hơi.",
            True,
            "Nếu đậy nắp kín, hơi nước ngưng tụ trở lại trong ấm làm độ giảm khối lượng đo được nhỏ hơn thực tế.",
        ),
        make_statement(
            "Nếu trong thực tế có một phần nhiệt lượng tỏa ra môi trường xung quanh thì giá trị $L = \\frac{\\mathcal{P}t}{\\Delta m}$ tính được sẽ nhỏ hơn giá trị thực.",
            False,
            "Khi có thất thoát nhiệt, lượng nước bay hơi $\\Delta m$ nhỏ hơn lí tưởng; do $\\Delta m$ nằm ở mẫu số nên giá trị $L$ tính được sẽ lớn hơn giá trị thực.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Thí nghiệm đo nhiệt hóa hơi riêng của nước bằng cân điện tử",
        content, pool, tables=[tbl],
    )


def p1_styrofoam_metal_c(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    """Thí nghiệm bình xốp cách nhiệt đo nhiệt dung riêng kim loại."""
    metals = [
        ("nhôm", 880.0, 0.20, 0.25, 22.0, 96.0),
        ("đồng", 380.0, 0.30, 0.20, 24.0, 98.0),
        ("sắt", 460.0, 0.25, 0.20, 25.0, 95.0),
    ]
    m_name, c_m, m_m, m_w, t_w, t_m = rng.choice(metals)
    t_eq = (m_m * c_m * t_m + m_w * C_WATER * t_w) / (m_m * c_m + m_w * C_WATER)
    q_w = m_w * C_WATER * (t_eq - t_w)

    content = (
        f"Để xác định nhiệt dung riêng của một khối kim loại {m_name} nặng $m_1 = {fmt_tex(m_m * 1000, 0)}\\text{{ g}}$, "
        f"học sinh đun khối kim loại trong nước nóng đến $t_1 = {fmt_tex(t_m, 0)}^\\circ\\text{{C}}$ rồi thả nhanh vào một bình xốp cách nhiệt "
        f"chứa $m_2 = {fmt_tex(m_w * 1000, 0)}\\text{{ g}}$ nước ở nhiệt độ $t_2 = {fmt_tex(t_w, 0)}^\\circ\\text{{C}}$. "
        f"Sau khi khuấy nhẹ để đạt cân bằng nhiệt, nhiệt kế chỉ $t = {fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$. "
        f"Cho $c_{{\\text{{nước}}}} = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$ và bỏ qua nhiệt dung của bình xốp."
    )
    f_qw = rng.choice([True, False])
    f_cm = rng.choice([True, False])
    pool = [
        make_statement(
            f"Nhiệt lượng mà nước trong bình xốp thu vào để tăng từ ${fmt_tex(t_w, 0)}^\\circ\\text{{C}}$ lên ${fmt_tex(t_eq, 1)}^\\circ\\text{{C}}$ xấp xỉ "
            f"$Q_{{\\text{{thu}}}} = {fmt_int_tex(int(round(q_w if f_qw else q_w * 2.0)))}\\text{{ J}}$.",
            f_qw,
            f"Nhiệt lượng nước thu vào: $Q_{{\\text{{thu}}}} = m_2 c_2 (t - t_2) = {fmt_tex(m_w, 2)} \\cdot 4200 \\cdot ({fmt_tex(t_eq, 1)} - {fmt_tex(t_w, 0)}) \\approx {fmt_int_tex(int(round(q_w)))}\\text{{ J}}$.",
        ),
        make_statement(
            f"Nhiệt dung riêng của kim loại {m_name} xác định từ thí nghiệm xấp xỉ "
            f"$c_1 = {int(round(c_m if f_cm else c_m * 1.5))}\\text{{ J/(kg}}\\cdot\\text{{K)}}$.",
            f_cm,
            f"Từ $Q_{{\\text{{tỏa}}}} = Q_{{\\text{{thu}}}} \\Rightarrow c_1 = \\frac{{m_2 c_2 (t - t_2)}}{{m_1 (t_1 - t)}} \\approx {int(round(c_m))}\\text{{ J/(kg}}\\cdot\\text{{K)}}$.",
        ),
        make_statement(
            "Dùng bình xốp có nắp đậy nhằm hạn chế tối đa sự trao đổi nhiệt giữa hệ (nước + kim loại) với không khí bên ngoài.",
            True,
            "Xốp là vật liệu cách nhiệt tốt và có nhiệt dung rất nhỏ, giúp phép đo gần với hệ cô lập nhiệt hơn.",
        ),
        make_statement(
            "Trong quá trình trao đổi nhiệt, năng lượng nhiệt tự truyền từ khối kim loại nóng sang nước lạnh cho đến khi nhiệt độ hai vật bằng nhau.",
            True,
            "Nhiệt tự truyền từ vật có nhiệt độ cao hơn sang vật có nhiệt độ thấp hơn cho tới trạng thái cân bằng nhiệt.",
        ),
        make_statement(
            "Khi thả khối kim loại nóng vào bình xốp, nội năng của khối kim loại tăng lên còn nội năng của nước giảm đi.",
            False,
            "Khối kim loại tỏa nhiệt nên nội năng giảm, còn nước thu nhiệt nên nội năng tăng.",
        ),
        make_statement(
            "Cần chuyển nhanh khối kim loại từ nước sôi sang bình xốp và lau sơ nước bám trên bề mặt để giảm sai số phép đo.",
            True,
            "Chuyển nhanh tránh mất nhiệt ra không khí và thấm bớt nước nóng bám ngoài giúp không mang thêm nhiệt lượng phụ vào bình xốp.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Thí nghiệm bình xốp cách nhiệt đo nhiệt dung riêng của kim loại",
        content, pool,
    )


def p4_vap_electronic_scale(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    cases = [
        (1500, 120, 80, 2.25),   # Q=180 kJ, dm=0.08 kg -> L=2.25 MJ/kg
        (1150, 120, 60, 2.30),   # Q=138 kJ, dm=0.06 kg -> L=2.30 MJ/kg
        (1840, 100, 80, 2.30),   # Q=184 kJ, dm=0.08 kg -> L=2.30 MJ/kg
    ]
    p_w, dt_s, dm_g, l_mj = rng.choice(cases)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Trong thí nghiệm đo nhiệt hóa hơi riêng của nước bằng cân điện tử, một ấm điện công suất không đổi "
            f"$\\mathcal{{P}} = {p_w}\\text{{ W}}$ đun nước đang sôi mở nắp trong thời gian $\\Delta t = {dt_s}\\text{{ s}}$ "
            f"thì số chỉ cân điện tử giảm đi $\\Delta m = {dm_g}\\text{{ g}}$. Bỏ qua hao phí nhiệt, tính nhiệt hóa hơi riêng $L$ "
            f"của nước theo đơn vị $10^6\\text{{ J/kg}}$ (làm tròn đến $2$ chữ số sau dấu phẩy)."
        ),
        correct_val=l_mj,
        unit="$\\times 10^6\\text{ J/kg}$",
        decimals=2,
        explanation_vi=(
            f"Nhiệt lượng cung cấp: $Q = \\mathcal{{P}}\\Delta t = {p_w} \\cdot {dt_s} = {fmt_int_tex(p_w * dt_s)}\\text{{ J}}$.\n"
            f"Nhiệt hóa hơi riêng: $L = \\frac{{Q}}{{\\Delta m}} = \\frac{{{p_w * dt_s}}}{{{fmt_tex(dm_g / 1000.0, 3)}}} = {fmt_tex(l_mj, 2)}\\times 10^6\\text{{ J/kg}}$."
        ),
    )


def p4_styrofoam_metal_c(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    # Clean exact c_metal: m_w * 4200 * dT_w / (m_m * dT_m)
    cases = [
        # (m_m_kg, t_m, m_w_kg, t_w, t_eq) -> c_m
        (0.50, 95.0, 0.25, 20.0, 25.0),  # Q=5250, m_m*dTm = 0.5*70=35 -> c=150? Let's make realistic metal c ~ 380-900!
        (0.40, 100.0, 0.20, 20.0, 30.0), # Q=8400, 0.4*70=28 -> c=300
        (0.30, 100.0, 0.20, 22.0, 30.0), # Q=6720, 0.3*70=21 -> c=320
        (0.25, 100.0, 0.25, 20.0, 28.0), # Q=8400, 0.25*72=18 -> c=466.7
        (0.20, 100.0, 0.20, 20.0, 30.0), # Q=8400, 0.2*70=14 -> c=600
        (0.25, 96.0, 0.20, 20.0, 30.0),  # Q=8400, 0.25*66=16.5
    ]
    # Exact clean realistic metals:
    clean = [
        (0.25, 100.0, 0.20, 20.0, 30.0, 480.0),  # 0.2*4200*10 / (0.25*70) = 8400/17.5 = 480 J/(kg.K) (thép)
        (0.30, 90.0, 0.20, 20.0, 30.0, 466.7),   # skip non-integer
        (0.20, 95.0, 0.25, 20.0, 25.0, 375.0),   # 0.25*4200*5 / (0.2*70) = 5250/14 = 375 J/(kg.K) (đồng thau)
        (0.25, 98.0, 0.25, 20.0, 32.0, 763.6),
        (0.20, 90.0, 0.20, 20.0, 30.0, 700.0),   # 8400 / 12 = 700 J/(kg.K) (hợp kim)
        (0.20, 100.0, 0.25, 20.0, 30.0, 750.0),  # 10500 / 14 = 750 J/(kg.K)
    ]
    m_m, t_m, m_w, t_w, t_eq, c_m = rng.choice([clean[0], clean[2], clean[4], clean[5]])
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Thả một thỏi kim loại khối lượng $m_1 = {fmt_tex(m_m * 1000, 0)}\\text{{ g}}$ đã đun nóng đến ${fmt_tex(t_m, 0)}^\\circ\\text{{C}}$ "
            f"vào một bình xốp cách nhiệt chứa $m_2 = {fmt_tex(m_w * 1000, 0)}\\text{{ g}}$ nước ở ${fmt_tex(t_w, 0)}^\\circ\\text{{C}}$. "
            f"Khi đạt cân bằng nhiệt, nhiệt độ hỗn hợp là ${fmt_tex(t_eq, 0)}^\\circ\\text{{C}}$. Bỏ qua nhiệt dung bình xốp và hao phí nhiệt, "
            f"cho $c_{{\\text{{nước}}}} = 4200\\text{{ J/(kg}}\\cdot\\text{{K)}}$, tính nhiệt dung riêng $c_1$ của kim loại theo đơn vị $\\text{{J/(kg}}\\cdot\\text{{K)}}$."
        ),
        correct_val=c_m,
        unit="$\\text{J/(kg}\\cdot\\text{K)}$",
        decimals=0,
        explanation_vi=(
            f"Phương trình cân bằng nhiệt: $m_1 c_1 (t_1 - t) = m_2 c_2 (t - t_2)$.\n"
            f"$$c_1 = \\frac{{{fmt_tex(m_w, 2)} \\cdot 4200 \\cdot ({fmt_tex(t_eq, 0)} - {fmt_tex(t_w, 0)})}}"
            f"{{{fmt_tex(m_m, 2)} \\cdot ({fmt_tex(t_m, 0)} - {fmt_tex(t_eq, 0)})}} = {int(round(c_m))}\\text{{ J/(kg}}\\cdot\\text{{K)}}$$"
        ),
    )


PART1_TEMPLATES = [
    ("thermal_p1_first_law", p1_internal_energy_first_law),
    ("thermal_p1_heating_ph", p1_heating_curve_ph),
    ("thermal_p1_melting_compare", p1_melting_crystalline_vs_amorphous),
    ("thermal_p1_equilibrium_alloy", p1_thermal_equilibrium_alloy),
    ("thermal_p1_kettle_vap", p1_electric_kettle_vaporization),
    ("thermal_p1_heat_engine", p1_heat_engine_and_scales),
    ("thermal_p1_vap_scale", p1_vap_electronic_scale),
    ("thermal_p1_styrofoam_metal", p1_styrofoam_metal_c),
]

PART3_TEMPLATES = [
    ("thermal_p3_units", p3_thermal_quantities_units),
    ("thermal_p3_formulas", p3_thermal_formulas),
    ("thermal_p3_phase", p3_phase_transitions),
    ("thermal_p3_first_law_signs", p3_first_law_signs),
]

PART4_TEMPLATES = [
    ("thermal_p4_kelvin", p4_kelvin_conversion),
    ("thermal_p4_first_law", p4_first_law_delta_u),
    ("thermal_p4_kettle", p4_specific_heat_kettle),
    ("thermal_p4_melting", p4_melting_latent_heat),
    ("thermal_p4_equilibrium", p4_thermal_equilibrium_pan),
    ("thermal_p4_heating_graph", p4_heating_graph_c),
    ("thermal_p4_vap_scale", p4_vap_electronic_scale),
    ("thermal_p4_styrofoam_metal", p4_styrofoam_metal_c),
]
