"""Grade 12 - Chapter 2: Khí lí tưởng (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import plot_pt_cycle, plot_pv_cycle, plot_vt_cycle
from ..utils import (
    K_B,
    R_ATM,
    R_SI,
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
def p1_pv_cycle_hyperbola(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Cycle: (1)->(2) isothermal compression (p1,V1)->(p2,V2) with p2 = 2*p1, V2 = V1/2
    # (2)->(3) isobaric expansion to V3 = V1 (so T3 = 2*T1)
    # (3)->(1) isochoric cooling back to (p1, V1)
    p1 = rng.choice([1.0, 1.5, 2.0])
    v2 = rng.choice([4.0, 6.0, 8.0, 10.0])
    v1 = 2.0 * v2
    p2 = 2.0 * p1
    p3 = p2
    v3 = v1
    t1 = rng.choice([300, 320, 350])
    t2 = t1
    t3 = 2 * t1

    # Work in (2)->(3) in J (1 atm.L = 101.3 J)
    w_23_j = p2 * 1.013e5 * (v3 - v2) * 1e-3

    fname = f"gas-pv-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_pv_cycle(
            states=[("1", v1, p1), ("2", v2, p2), ("3", v3, p3)],
            transitions=[(0, 1, "isothermal"), (1, 2, "isobaric"), (2, 0, "isochoric")],
            out_path=str(asset_dir / fname),
            unit_p="atm",
            unit_v="L",
            title="Chu trình biến đổi trạng thái (1) → (2) → (3) → (1)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một lượng khí lí tưởng thực hiện chu trình khép kín $(1) \\to (2) \\to (3) \\to (1)$ như đồ thị $(p - V)$ "
        f"bên dưới, trong đó đường cong $(1) \\to (2)$ là một cung hyperbol. Biết nhiệt độ tuyệt đối của khí ở trạng thái $(1)$ "
        f"là $T_1 = {t1}\\text{{ K}}$ (lấy $1\\text{{ atm}} = 1{{,}}013\\times 10^5\\text{{ Pa}}$)."
    )

    flip_t3 = rng.choice([True, False])
    pool = [
        make_statement(
            f"Quá trình $(1) \\to (2)$ là quá trình nén đẳng nhiệt nên $T_2 = T_1 = {t1}\\text{{ K}}$.",
            True,
            f"Đường hyperbol trên đồ thị $(p - V)$ biểu diễn quá trình đẳng nhiệt ($pV = \\text{{const}}$), "
            f"thể tích giảm từ ${fmt_tex(v1, 1)}\\text{{ L}}$ xuống ${fmt_tex(v2, 1)}\\text{{ L}}$ nên là nén đẳng nhiệt với $T_2 = T_1 = {t1}\\text{{ K}}$.",
        ),
        make_statement(
            f"Nhiệt độ tuyệt đối của khối khí ở trạng thái $(3)$ là $T_3 = {t3 if flip_t3 else int(t1 * 1.5)}\\text{{ K}}$.",
            flip_t3,
            f"Quá trình $(2) \\to (3)$ là đẳng áp nên $\\frac{{V_3}}{{T_3}} = \\frac{{V_2}}{{T_2}} \\Rightarrow "
            f"T_3 = T_2 \\cdot \\frac{{{fmt_tex(v3, 1)}}}{{{fmt_tex(v2, 1)}}} = {t1} \\cdot 2 = {t3}\\text{{ K}}$.",
        ),
        make_statement(
            f"Trong quá trình $(3) \\to (1)$, thể tích khí không đổi và khí không thực hiện công cơ học ($A_{{31}} = 0$).",
            True,
            f"Đoạn $(3) \\to (1)$ thẳng đứng ứng với $V_3 = V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$ (đẳng tích) nên công cơ học $A_{{31}} = 0$.",
        ),
        make_statement(
            f"Trong quá trình đẳng áp $(2) \\to (3)$, khối khí giãn nở và thực hiện công có độ lớn xấp xỉ ${fmt_int_tex(int(round(w_23_j)))}\\text{{ J}}$.",
            True,
            f"Độ lớn công đẳng áp: $|A_{{23}}| = p_2(V_3 - V_2) = {fmt_tex(p2, 1)}\\cdot 1{{,}}013\\times 10^5 \\cdot ({fmt_tex(v3 - v2, 1)}\\times 10^{{-3}}) \\approx {fmt_int_tex(int(round(w_23_j)))}\\text{{ J}}$.",
        ),
        make_statement(
            "Nội năng của khối khí ở trạng thái $(3)$ nhỏ hơn ở trạng thái $(1)$.",
            False,
            f"Nội năng khí lí tưởng tỉ lệ thuận với nhiệt độ tuyệt đối $T$. Vì $T_3 = {t3}\\text{{ K}} > T_1 = {t1}\\text{{ K}}$ nên $U_3 > U_1$.",
        ),
        make_statement(
            "Trong quá trình $(3) \\to (1)$, áp suất giảm từ $p_3$ về $p_1$ nên khối khí tỏa nhiệt ra môi trường.",
            True,
            f"Quá trình $(3) \\to (1)$ đẳng tích ($A = 0$) và nhiệt độ giảm từ ${t3}\\text{{ K}}$ xuống ${t1}\\text{{ K}}$ nên $\\Delta U < 0 \\Rightarrow Q = \\Delta U < 0$ (khí tỏa nhiệt).",
        ),
        make_statement(
            "Trong cả chu trình kín $(1) \\to (2) \\to (3) \\to (1)$, độ biến thiên nội năng của khối khí lớn hơn $0$.",
            False,
            "Vì khí quay trở về đúng trạng thái ban đầu $(1)$ nên sau một chu trình kín $\\Delta U = 0$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Chu trình khí lí tưởng trên đồ thị (p – V)",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Đồ thị $(p - V)$ của chu trình biến đổi trạng thái khối khí lí tưởng." if img_url else None,
    )


def p1_pt_cycle_diagram(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # (1)->(2) isochoric (passes through origin): (T1, p1) -> (2*T1, 2*p1)
    # (2)->(3) isothermal: (2*T1, 2*p1) -> (2*T1, p1) so V3 = 2*V1
    # (3)->(1) isobaric: (2*T1, p1) -> (T1, p1)
    t1 = rng.choice([250, 300, 320])
    p1 = rng.choice([1.0, 1.5, 2.0])
    t2 = 2 * t1
    p2 = 2 * p1
    t3 = t2
    p3 = p1
    v1 = rng.choice([6.0, 8.0, 10.0, 12.0])
    v3 = 2.0 * v1

    fname = f"gas-pt-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_pt_cycle(
            states=[("1", t1, p1), ("2", t2, p2), ("3", t3, p3)],
            transitions=[(0, 1, "isochoric"), (1, 2, "isothermal"), (2, 0, "isobaric")],
            out_path=str(asset_dir / fname),
            unit_p="atm",
            unit_t="K",
            title="Chu trình khí lí tưởng trong hệ tọa độ (p – T)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một khối khí lí tưởng biến đổi theo chu trình $(1) \\to (2) \\to (3) \\to (1)$ được biểu diễn "
        f"trên hệ tọa độ $(p - T)$ như hình vẽ, trong đó đoạn thẳng $(1) \\to (2)$ có đường kéo dài đi qua gốc tọa độ $O$. "
        f"Biết thể tích của khối khí ở trạng thái $(1)$ là $V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$."
    )

    flip_v3 = rng.choice([True, False])
    pool = [
        make_statement(
            "Quá trình $(1) \\to (2)$ là quá trình đẳng tích.",
            True,
            "Trên đồ thị $(p - T)$, đường thẳng kéo dài đi qua gốc tọa độ $O$ biểu diễn $p \\propto T$, tức là quá trình đẳng tích ($V_2 = V_1$).",
        ),
        make_statement(
            f"Quá trình $(2) \\to (3)$ là quá trình giãn đẳng nhiệt ở nhiệt độ $T = {t2}\\text{{ K}}$.",
            True,
            f"Đoạn $(2) \\to (3)$ song song trục $Op$ nên $T_2 = T_3 = {t2}\\text{{ K}}$; áp suất giảm một nửa nên thể tích tăng gấp đôi (giãn đẳng nhiệt).",
        ),
        make_statement(
            f"Thể tích của khối khí ở trạng thái $(3)$ là $V_3 = {fmt_tex(v3 if flip_v3 else v1 / 2.0, 1)}\\text{{ L}}$.",
            flip_v3,
            f"Quá trình $(2) \\to (3)$ đẳng nhiệt với $V_2 = V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$: "
            f"$p_2 V_2 = p_3 V_3 \\Rightarrow V_3 = V_2 \\cdot \\frac{{p_2}}{{p_3}} = {fmt_tex(v1, 1)} \\cdot 2 = {fmt_tex(v3, 1)}\\text{{ L}}$.",
        ),
        make_statement(
            "Trong quá trình $(3) \\to (1)$, khối khí bị nén đẳng áp nên nhận công từ bên ngoài ($A > 0$).",
            True,
            f"Đoạn $(3) \\to (1)$ nằm ngang nên áp suất $p = {fmt_tex(p1, 1)}\\text{{ atm}}$ không đổi; "
            f"thể tích giảm từ ${fmt_tex(v3, 1)}\\text{{ L}}$ về ${fmt_tex(v1, 1)}\\text{{ L}}$ nên khí bị nén ($A > 0$).",
        ),
        make_statement(
            "Thể tích ở trạng thái $(2)$ lớn gấp đôi thể tích ở trạng thái $(1)$.",
            False,
            f"Vì $(1) \\to (2)$ là quá trình đẳng tích nên $V_2 = V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$.",
        ),
        make_statement(
            "Động năng tịnh tiến trung bình của phân tử khí ở trạng thái $(2)$ bằng ở trạng thái $(3)$.",
            True,
            f"Động năng tịnh tiến trung bình $E_đ = \\frac{{3}}{{2}}kT$ chỉ phụ thuộc $T$. Vì $T_2 = T_3 = {t2}\\text{{ K}}$ nên $E_{{đ2}} = E_{{đ3}}$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Phân tích đồ thị khí lí tưởng trong hệ tọa độ (p – T)",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Đồ thị $(p - T)$ của chu trình biến đổi trạng thái khối khí lí tưởng." if img_url else None,
    )


def p1_vt_cycle_diagram(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # (1)->(2) isobaric (through origin): (T1, V1) -> (2*T1, 2*V1)
    # (2)->(3) isochoric cooling? Wait: let's do:
    # (1)->(2) isobaric expansion: (T1, V1) -> (2*T1, 2*V1), p2 = p1
    # (2)->(3) isothermal compression: (2*T1, 2*V1) -> (2*T1, V1), so p3 = 2*p1
    # (3)->(1) isochoric cooling: (2*T1, V1) -> (T1, V1), p goes 2*p1 -> p1
    t1 = rng.choice([280, 300, 320])
    v1 = rng.choice([5.0, 6.0, 8.0, 10.0])
    t2 = 2 * t1
    v2 = 2.0 * v1
    t3 = t2
    v3 = v1
    p1 = rng.choice([1.0, 1.2, 1.5, 2.0])
    p3 = 2.0 * p1

    fname = f"gas-vt-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_vt_cycle(
            states=[("1", t1, v1), ("2", t2, v2), ("3", t3, v3)],
            transitions=[(0, 1, "isobaric"), (1, 2, "isothermal"), (2, 0, "isochoric")],
            out_path=str(asset_dir / fname),
            unit_v="L",
            unit_t="K",
            title="Chu trình khí lí tưởng trong hệ tọa độ (V – T)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một khối khí lí tưởng thực hiện chu trình $(1) \\to (2) \\to (3) \\to (1)$ trên hệ tọa độ $(V - T)$ "
        f"như hình vẽ, trong đó đoạn $(1) \\to (2)$ có đường kéo dài đi qua gốc tọa độ $O$. "
        f"Biết áp suất khí ở trạng thái $(1)$ là $p_1 = {fmt_tex(p1, 1)}\\text{{ atm}}$."
    )

    flip_p3 = rng.choice([True, False])
    pool = [
        make_statement(
            f"Quá trình $(1) \\to (2)$ tuân theo định luật Charles (đẳng áp) với áp suất $p_2 = p_1 = {fmt_tex(p1, 1)}\\text{{ atm}}$.",
            True,
            f"Đường thẳng qua gốc $O$ trên đồ thị $(V - T)$ ứng với $\\frac{{V}}{{T}} = \\text{{const}}$ nên là quá trình đẳng áp ($p_2 = p_1$).",
        ),
        make_statement(
            f"Quá trình $(2) \\to (3)$ là quá trình nén đẳng nhiệt ở nhiệt độ $T = {t2}\\text{{ K}}$.",
            True,
            f"Đoạn $(2) \\to (3)$ thẳng đứng ứng với $T_2 = T_3 = {t2}\\text{{ K}}$, thể tích giảm từ ${fmt_tex(v2, 1)}\\text{{ L}}$ về ${fmt_tex(v3, 1)}\\text{{ L}}$ nên là nén đẳng nhiệt.",
        ),
        make_statement(
            f"Áp suất của khối khí ở trạng thái $(3)$ bằng $p_3 = {fmt_tex(p3 if flip_p3 else p1 * 0.5, 1)}\\text{{ atm}}$.",
            flip_p3,
            f"Áp dụng định luật Boyle cho $(2) \\to (3)$: $p_3 = p_2\\frac{{V_2}}{{V_3}} = {fmt_tex(p1, 1)} \\cdot 2 = {fmt_tex(p3, 1)}\\text{{ atm}}$.",
        ),
        make_statement(
            "Quá trình $(3) \\to (1)$ là quá trình làm lạnh đẳng tích, trong đó áp suất khí giảm đi một nửa.",
            True,
            f"Đoạn $(3) \\to (1)$ song song trục $OT$ nên $V_3 = V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$; $T$ giảm một nửa nên $p$ giảm một nửa từ ${fmt_tex(p3, 1)}\\text{{ atm}}$ về ${fmt_tex(p1, 1)}\\text{{ atm}}$.",
        ),
        make_statement(
            "Áp suất của khối khí ở trạng thái $(1)$ lớn hơn áp suất ở trạng thái $(3)$.",
            False,
            f"Ta có $p_3 = {fmt_tex(p3, 1)}\\text{{ atm}} = 2p_1 > p_1$.",
        ),
        make_statement(
            "Trong quá trình $(1) \\to (2)$, thể tích khí tăng gấp đôi nên mật độ phân tử khí giảm đi một nửa.",
            True,
            "Số phân tử khí $N$ không đổi, thể tích $V$ tăng gấp $2$ lần nên mật độ phân tử $\\mu = \\frac{N}{V}$ giảm $2$ lần.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Biến đổi trạng thái khí lí tưởng trên đồ thị (V – T)",
        content=content,
        statement_pool=pool,
        image=img_url,
        image_caption="Đồ thị $(V - T)$ của chu trình biến đổi trạng thái khối khí lí tưởng." if img_url else None,
    )


def p1_weather_balloon(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Clean parameters
    v1_m3 = rng.choice([10.0, 12.0, 15.0, 20.0])
    t1_c = rng.choice([27, 25])
    t1_k = t1_c + 273
    p1_kpa = 100.0
    p2_kpa = rng.choice([20.0, 25.0, 40.0])
    t2_c = rng.choice([-33, -43, -53])
    t2_k = t2_c + 273
    v2_m3 = v1_m3 * (p1_kpa / p2_kpa) * (t2_k / t1_k)
    n_mol = (p1_kpa * 1e3 * v1_m3) / (R_SI * t1_k)
    m_he_kg = n_mol * 4e-3

    content = (
        f"Một quả bóng thám không khí tượng được bơm khí Helium ($\\text{{He}}$, khối lượng mol $M = 4\\text{{ g/mol}}$) "
        f"ở mặt đất với thể tích $V_1 = {fmt_tex(v1_m3, 1)}\\text{{ m}}^3$, áp suất $p_1 = {fmt_tex(p1_kpa, 0)}\\text{{ kPa}}$ "
        f"và nhiệt độ $t_1 = {t1_c}^\\circ\\text{{C}}$. Khi bóng bay lên tầng khí quyển trên cao nơi có áp suất "
        f"$p_2 = {fmt_tex(p2_kpa, 0)}\\text{{ kPa}}$ và nhiệt độ $t_2 = {t2_c}^\\circ\\text{{C}}$, coi khí trong bóng không rò rỉ "
        f"và tuân theo phương trình khí lí tưởng (lấy $R = 8{{,}}31\\text{{ J/(mol}}\\cdot\\text{{K)}}$)."
    )

    flip_v2 = rng.choice([True, False])
    v2_wrong = v1_m3 * (p1_kpa / p2_kpa)  # Forgot temperature drop
    pool = [
        make_statement(
            f"Nhiệt độ tuyệt đối của khí trong bóng khi ở mặt đất và trên cao lần lượt là ${t1_k}\\text{{ K}}$ và ${t2_k}\\text{{ K}}$.",
            True,
            f"Ta có $T_1 = {t1_c} + 273 = {t1_k}\\text{{ K}}$ và $T_2 = {t2_c} + 273 = {t2_k}\\text{{ K}}$.",
        ),
        make_statement(
            f"Thể tích của quả bóng ở độ cao trên xấp xỉ ${fmt_tex(v2_m3 if flip_v2 else v2_wrong, 1)}\\text{{ m}}^3$.",
            flip_v2,
            f"Áp dụng phương trình trạng thái: $\\frac{{p_1 V_1}}{{T_1}} = \\frac{{p_2 V_2}}{{T_2}} \\Rightarrow "
            f"V_2 = V_1 \\cdot \\frac{{p_1}}{{p_2}} \\cdot \\frac{{T_2}}{{T_1}} = {fmt_tex(v1_m3, 1)} \\cdot \\frac{{{fmt_tex(p1_kpa, 0)}}}{{{fmt_tex(p2_kpa, 0)}}} \\cdot \\frac{{{t2_k}}}{{{t1_k}}} \\approx {fmt_tex(v2_m3, 1)}\\text{{ m}}^3$.",
        ),
        make_statement(
            f"Số mol khí Helium đã bơm vào bóng xấp xỉ ${fmt_tex(n_mol, 0)}\\text{{ mol}}$.",
            True,
            f"Theo phương trình Clapeyron: $n = \\frac{{p_1 V_1}}{{RT_1}} = \\frac{{{fmt_tex(p1_kpa, 0)}\\times 10^3 \\cdot {fmt_tex(v1_m3, 1)}}}{{8{{,}}31 \\cdot {t1_k}}} \\approx {fmt_tex(n_mol, 0)}\\text{{ mol}}$.",
        ),
        make_statement(
            f"Khối lượng khí Helium bơm vào bóng xấp xỉ ${fmt_tex(m_he_kg, 2)}\\text{{ kg}}$.",
            True,
            f"Khối lượng khí $m = nM \\approx {fmt_tex(n_mol, 0)} \\cdot 4\\times 10^{{-3}} \\approx {fmt_tex(m_he_kg, 2)}\\text{{ kg}}$.",
        ),
        make_statement(
            "Khi lên cao, mặc dù nhiệt độ giảm nhưng do áp suất khí quyển giảm mạnh hơn nên vỏ bóng vẫn căng phồng lớn hơn lúc ở mặt đất.",
            True,
            f"Tỉ số $\\frac{{V_2}}{{V_1}} = \\frac{{p_1 T_2}}{{p_2 T_1}} \\approx {fmt_tex(v2_m3 / v1_m3, 2)} > 1$ nên bóng phồng to hơn nhiều khi lên cao.",
        ),
        make_statement(
            "Khi bóng bay lên cao có nhiệt độ thấp hơn, tốc độ căn quân phương của các phân tử Helium trong bóng tăng lên.",
            False,
            f"Tốc độ căn quân phương $v_{{\\text{{rms}}}} = \\sqrt{{\\frac{{3RT}}{{M}}}}$ tỉ lệ với $\\sqrt{{T}}$. Do $T_2 < T_1$ nên tốc độ trung bình của phân tử giảm.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Bóng thám không khí tượng và phương trình trạng thái khí lí tưởng",
        content=content,
        statement_pool=pool,
    )


def p1_scuba_diver_air_bubble(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    h_m = rng.choice([10, 20, 30, 40])
    v_bot = rng.choice([2.0, 2.5, 3.0, 4.0])  # cm^3
    p0_kpa = 100.0
    rho = 1000.0
    g = 10.0
    p_bot_kpa = p0_kpa + (rho * g * h_m) / 1000.0
    ratio = p_bot_kpa / p0_kpa
    v_top = v_bot * ratio

    content = (
        f"Một thợ lặn đang làm việc ở độ sâu $h = {h_m}\\text{{ m}}$ dưới mặt nước hồ yên lặng. "
        f"Một bọt khí thoát ra từ thiết bị thở có thể tích ban đầu $V_1 = {fmt_tex(v_bot, 1)}\\text{{ cm}}^3$ "
        f"nổi chậm dần lên mặt thoáng. Giả sử nhiệt độ nước hồ là không đổi theo độ sâu, áp suất khí quyển "
        f"trên mặt thoáng là $p_0 = 10^5\\text{{ Pa}}$, khối lượng riêng của nước $\\rho = 1000\\text{{ kg/m}}^3$ "
        f"và lấy $g = 10\\text{{ m/s}}^2$."
    )

    flip_vtop = rng.choice([True, False])
    pool = [
        make_statement(
            f"Áp suất tổng cộng tác dụng lên bọt khí ở độ sâu ${h_m}\\text{{ m}}$ là $p_1 = {fmt_tex(p_bot_kpa, 0)}\\text{{ kPa}}$.",
            True,
            f"Ta có $p_1 = p_0 + \\rho g h = 10^5 + 1000 \\cdot 10 \\cdot {h_m} = {fmt_int_tex(int(p_bot_kpa * 1000))}\\text{{ Pa}} = {fmt_tex(p_bot_kpa, 0)}\\text{{ kPa}}$.",
        ),
        make_statement(
            "Quá trình biến đổi trạng thái của lượng khí trong bọt khí khi nổi lên được coi là quá trình đẳng nhiệt (tuân theo định luật Boyle).",
            True,
            "Do nhiệt độ nước hồ không đổi và lượng khí trong bọt bảo toàn nên áp suất và thể tích tuân theo định luật Boyle ($p_1 V_1 = p_0 V_2$).",
        ),
        make_statement(
            f"Khi vừa chạm tới mặt thoáng, thể tích của bọt khí là $V_2 = {fmt_tex(v_top if flip_vtop else v_bot * (ratio - 1), 1)}\\text{{ cm}}^3$.",
            flip_vtop,
            f"Theo định luật Boyle: $V_2 = V_1 \\frac{{p_1}}{{p_0}} = {fmt_tex(v_bot, 1)} \\cdot \\frac{{{fmt_tex(p_bot_kpa, 0)}}}{{100}} = {fmt_tex(v_top, 1)}\\text{{ cm}}^3$.",
        ),
        make_statement(
            "Khi bọt khí nổi lên mặt nước, khối lượng riêng của không khí bên trong bọt khí tăng lên.",
            False,
            "Khối lượng khí trong bọt không đổi nhưng thể tích tăng lên nên khối lượng riêng $\\rho_{\\text{khí}} = m/V$ giảm đi.",
        ),
        make_statement(
            "Trong quá trình nổi lên đẳng nhiệt, nội năng của khối khí lí tưởng trong bọt khí không thay đổi.",
            True,
            "Nội năng khí lí tưởng chỉ phụ thuộc nhiệt độ tuyệt đối $T$; vì $T = \\text{const}$ nên $\\Delta U = 0$.",
        ),
        make_statement(
            "Vì bọt khí giãn nở thực hiện công ra nước xung quanh trong khi nội năng không đổi nên khí trong bọt phải hấp thụ nhiệt từ nước hồ.",
            True,
            "Theo định luật I nhiệt động lực học: $\\Delta U = A + Q = 0$. Khí giãn nở nên $A < 0$, suy ra $Q = -A > 0$ (thu nhiệt từ nước).",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Bọt khí nổi từ độ sâu của thợ lặn và định luật Boyle",
        content=content,
        statement_pool=pool,
    )


def p1_kinetic_theory_rms(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    gases = [
        ("Oxygen ($\\text{O}_2$)", 32e-3, 32),
        ("Nitrogen ($\\text{N}_2$)", 28e-3, 28),
        ("Helium ($\\text{He}$)", 4e-3, 4),
    ]
    gas_name, m_mol_kg, m_mol_g = rng.choice(gases)
    t_c = rng.choice([27, 47, 77, 127])
    t_k = t_c + 273
    e_k = 1.5 * K_B * t_k
    v_rms = math.sqrt(3.0 * R_SI * t_k / m_mol_kg)

    content = (
        f"Xét một bình kín chứa khí {gas_name} (coi là khí lí tưởng, khối lượng mol $M = {m_mol_g}\\text{{ g/mol}}$) "
        f"ở nhiệt độ $t = {t_c}^\\circ\\text{{C}}$. Cho hằng số Boltzmann $k = 1{{,}}38\\times 10^{{-23}}\\text{{ J/K}}$ "
        f"và hằng số khí lí tưởng $R = 8{{,}}31\\text{{ J/(mol}}\\cdot\\text{{K)}}$."
    )

    flip_v = rng.choice([True, False])
    pool = [
        make_statement(
            "Áp suất chất khí tác dụng lên thành bình là do các phân tử khí chuyển động hỗn loạn không ngừng và va chạm đàn hồi vào thành bình.",
            True,
            "Theo mô hình động học phân tử, áp suất khí tỉ lệ với mật độ phân tử và động năng tịnh tiến trung bình: $p = \\frac{1}{3}\\mu m \\overline{v^2} = \\frac{2}{3}\\mu E_đ$.",
        ),
        make_statement(
            f"Động năng tịnh tiến trung bình của mỗi phân tử khí ở nhiệt độ trên là $E_đ \\approx {fmt_sci_tex(e_k, 2)}\\text{{ J}}$.",
            True,
            f"Áp dụng $E_đ = \\frac{{3}}{{2}}kT = 1{{,}}5 \\cdot 1{{,}}38\\times 10^{{-23}} \\cdot {t_k} \\approx {fmt_sci_tex(e_k, 2)}\\text{{ J}}$.",
        ),
        make_statement(
            f"Tốc độ căn quân phương của các phân tử khí xấp xỉ ${fmt_tex(v_rms if flip_v else v_rms / 2.0, 0)}\\text{{ m/s}}$.",
            flip_v,
            f"Áp dụng $v_{{\\text{{rms}}}} = \\sqrt{{\\frac{{3RT}}{{M}}}} = \\sqrt{{\\frac{{3 \\cdot 8{{,}}31 \\cdot {t_k}}}{{{m_mol_g}\\times 10^{{-3}}}}}} \\approx {fmt_tex(v_rms, 0)}\\text{{ m/s}}$.",
        ),
        make_statement(
            "Nếu tăng nhiệt độ tuyệt đối của khối khí lên gấp $4$ lần thì tốc độ căn quân phương của các phân tử tăng lên gấp $2$ lần.",
            True,
            "Vì $v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}} \\propto \\sqrt{T}$ nên khi $T$ tăng $4$ lần thì $v_{\\text{rms}}$ tăng $\\sqrt{4} = 2$ lần.",
        ),
        make_statement(
            "Ở cùng một nhiệt độ, các phân tử khí có khối lượng mol lớn hơn sẽ có động năng tịnh tiến trung bình lớn hơn.",
            False,
            "Động năng tịnh tiến trung bình $E_đ = \\frac{3}{2}kT$ chỉ phụ thuộc nhiệt độ tuyệt đối $T$, không phụ thuộc bản chất hay khối lượng phân tử khí.",
        ),
        make_statement(
            "Nếu tăng mật độ phân tử khí lên gấp đôi và giữ nguyên nhiệt độ trong bình kín thì áp suất khí tăng gấp đôi.",
            True,
            "Từ hệ thức $p = \\mu k T$, khi $T$ không đổi thì $p$ tỉ lệ thuận với mật độ phân tử $\\mu$.",
        ),
    ]

    return build_part1_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        title="Áp suất theo mô hình động học phân tử và tốc độ căn quân phương",
        content=content,
        statement_pool=pool,
    )


# ===========================================================================
# PART 3: MATCHING 4x6 TEMPLATES
# ===========================================================================
def p3_gas_laws_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi định luật hoặc phương trình về khí lí tưởng ở Cột I (1–4) với hệ thức đúng ở Cột II (A–F).",
        pairs=[
            ("Định luật Boyle (đẳng nhiệt)", "$p_1 V_1 = p_2 V_2$", "Khi nhiệt độ không đổi, áp suất tỉ lệ nghịch với thể tích: $p_1 V_1 = p_2 V_2$."),
            ("Định luật Charles (đẳng áp)", "$\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$", "Khi áp suất không đổi, thể tích tỉ lệ thuận với nhiệt độ tuyệt đối: $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$."),
            ("Phương trình Clapeyron", "$pV = nRT$", "Phương trình liên hệ $p, V, T$ với số mol khí $n$: $pV = nRT$."),
            ("Động năng tịnh tiến trung bình phân tử", "$E_đ = \\frac{3}{2}kT$", "Động năng tịnh tiến trung bình của phân tử khí tỉ lệ thuận với $T$: $E_đ = \\frac{3}{2}kT$."),
        ],
        distractors=[
            ("$Q = mc\\Delta T$", "công thức tính nhiệt lượng"),
            ("$\\Phi = NBS\\cos\\alpha$", "công thức tính từ thông"),
        ],
    )


def p3_gas_graph_shapes(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đường biểu diễn trên đồ thị khí lí tưởng ở Cột I (1–4) với đẳng quá trình tương ứng ở Cột II (A–F).",
        pairs=[
            ("Đường hyperbol trên hệ tọa độ $(p - V)$", "Quá trình đẳng nhiệt", "Vì $pV = \\text{const}$ nên đường đẳng nhiệt trong $(p - V)$ là đường hyperbol."),
            ("Đường thẳng kéo dài qua gốc $O$ trên hệ $(V - T)$", "Quá trình đẳng áp", "Vì $V = \\text{const}\\cdot T$ khi $p$ không đổi nên đường đẳng áp trong $(V - T)$ qua gốc $O$."),
            ("Đường thẳng kéo dài qua gốc $O$ trên hệ $(p - T)$", "Quá trình đẳng tích", "Vì $p = \\text{const}\\cdot T$ khi $V$ không đổi nên đường đẳng tích trong $(p - T)$ qua gốc $O$."),
            ("Đoạn thẳng song song trục $Op$ trên hệ $(p - V)$", "Quá trình đẳng tích (trong $(p - V)$)", "Trên hệ $(p - V)$, $V = \\text{const}$ là đường thẳng đứng song song trục áp suất $Op$."),
        ],
        distractors=[
            ("Quá trình nóng chảy của chất rắn vô định hình", "không phải đẳng quá trình của khí lí tưởng"),
            ("Quá trình phân rã phóng xạ theo hàm mũ", "thuộc Vật lí hạt nhân"),
        ],
    )


def p3_kinetic_theory_terms(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi đại lượng trong mô hình động học phân tử khí ở Cột I (1–4) với biểu thức đúng ở Cột II (A–F).",
        pairs=[
            ("Áp suất khí theo mật độ phân tử $\\mu$", "$p = \\frac{1}{3}\\mu m \\overline{v^2}$", "Hệ thức cơ bản của thuyết động học phân tử khí: $p = \\frac{1}{3}\\mu m \\overline{v^2}$."),
            ("Tốc độ căn quân phương $v_{\\text{rms}}$", "$\\sqrt{\\frac{3RT}{M}}$", "Từ $\\frac{1}{2}m\\overline{v^2} = \\frac{3}{2}kT$ suy ra $v_{\\text{rms}} = \\sqrt{\\frac{3RT}{M}}$."),
            ("Hằng số Boltzmann $k$", "$\\frac{R}{N_A}$", "Liên hệ giữa hằng số khí lí tưởng và hằng số Avogadro: $k = \\frac{R}{N_A} \\approx 1{,}38\\times 10^{-23}\\text{ J/K}$."),
            ("Mật độ phân tử khí $\\mu$", "$\\frac{N}{V}$", "Mật độ phân tử bằng số phân tử $N$ trong một đơn vị thể tích $V$: $\\mu = \\frac{N}{V}$."),
        ],
        distractors=[
            ("$\\frac{\\ln 2}{T}$", "hằng số phóng xạ"),
            ("$BIl\\sin\\alpha$", "độ lớn lực từ"),
        ],
    )


def p3_gas_real_applications(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int
) -> Dict[str, Any]:
    return build_part3_item(
        rng=rng,
        code=code,
        item_id=item_id,
        exam_id=exam_id,
        number=number,
        instruction="Ghép mỗi hiện tượng thực tế ở Cột I (1–4) với giải thích vật lí phù hợp nhất ở Cột II (A–F).",
        pairs=[
            ("Bọt khí nổi từ đáy hồ lên mặt nước thì to dần", "Nhiệt độ coi như không đổi, áp suất giảm nên thể tích tăng theo định luật Boyle.", "Khi lên gần mặt thoáng, áp suất thủy tĩnh giảm nên thể tích bọt khí tăng."),
            ("Lốp xe ô tô chạy lâu trên đường nắng nóng có áp suất tăng", "Thể tích lốp gần như không đổi, nhiệt độ tăng làm áp suất khí tăng.", "Quá trình gần đẳng tích: $T$ tăng kéo theo $p$ tăng tỉ lệ thuận."),
            ("Khinh khí cầu bay lên khi đốt nóng không khí bên trong", "Không khí giãn nở đẳng áp, khối lượng riêng giảm làm lực đẩy Archimedes thắng trọng lực.", "Khi đun nóng ở áp suất khí quyển, mật độ không khí trong cầu giảm so với bên ngoài."),
            ("Nén nhanh pít-tông bơm xe đạp làm thân bơm nóng lên", "Thực hiện công nén lên khí làm tăng nội năng và nhiệt độ của khối khí.", "Theo định luật I, nhận công nén nhanh ($A > 0$) làm $\\Delta U > 0$, nhiệt độ khí tăng."),
        ],
        distractors=[
            ("Do xuất hiện dòng điện cảm ứng Foucault làm nóng khí.", "không liên quan đến chất khí cách điện"),
            ("Do các phân tử khí phân rã phóng xạ tỏa năng lượng.", "không xảy ra với không khí thông thường"),
        ],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (RECOGNITION + APPLIED)
# ===========================================================================
def p4_boyle_law_basic(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p1 = rng.choice([1.0, 1.2, 1.5, 2.0])
    v1 = rng.choice([6.0, 8.0, 10.0, 12.0])
    v2 = rng.choice([2.0, 3.0, 4.0])
    p2 = p1 * v1 / v2
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một khối khí lí tưởng có thể tích $V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$ ở áp suất "
            f"$p_1 = {fmt_tex(p1, 1)}\\text{{ atm}}$. Nén đẳng nhiệt khối khí này xuống thể tích "
            f"$V_2 = {fmt_tex(v2, 1)}\\text{{ L}}$. Tính áp suất $p_2$ của khối khí sau khi nén theo đơn vị $\\text{{atm}}$."
        ),
        correct_val=p2,
        unit="atm",
        decimals=2,
        explanation_vi=(
            f"Áp dụng định luật Boyle cho quá trình đẳng nhiệt:\n"
            f"$$p_1 V_1 = p_2 V_2 \\Rightarrow p_2 = \\frac{{{fmt_tex(p1, 1)} \\cdot {fmt_tex(v1, 1)}}}{{{fmt_tex(v2, 1)}}} = {fmt_tex(p2, 2)}\\text{{ atm}}$$"
        ),
    )


def p4_charles_isobaric(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    v1 = rng.choice([4.0, 5.0, 6.0])
    t1_c = rng.choice([27, 17, 7])
    t1_k = t1_c + 273
    factor = rng.choice([1.2, 1.25, 1.5])
    v2 = v1 * factor
    t2_k = t1_k * factor
    t2_c = t2_k - 273
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một lượng khí lí tưởng đựng trong xi-lanh có pít-tông chuyển động tự do (quá trình đẳng áp) "
            f"có thể tích $V_1 = {fmt_tex(v1, 1)}\\text{{ L}}$ ở nhiệt độ $t_1 = {t1_c}^\\circ\\text{{C}}$. "
            f"Đun nóng đẳng áp để thể tích khí tăng đến $V_2 = {fmt_tex(v2, 2)}\\text{{ L}}$. Tính nhiệt độ $t_2$ của khí khi đó theo $^\\circ\\text{{C}}$."
        ),
        correct_val=t2_c,
        unit="°C",
        decimals=1,
        explanation_vi=(
            f"Đổi $T_1 = {t1_c} + 273 = {t1_k}\\text{{ K}}$. Theo định luật Charles:\n"
            f"$$T_2 = T_1 \\frac{{V_2}}{{V_1}} = {t1_k} \\cdot {fmt_tex(factor, 2)} = {fmt_tex(t2_k, 1)}\\text{{ K}} "
            f"\\Rightarrow t_2 = {fmt_tex(t2_k, 1)} - 273 = {fmt_tex(t2_c, 1)}^\\circ\\text{{C}}$$"
        ),
    )


def p4_clapeyron_car_airbag(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    v_l = rng.choice([50, 60, 65, 70])
    p_kpa = rng.choice([120, 125, 130, 140])
    t_c = rng.choice([27, 37, 47])
    t_k = t_c + 273
    n_mol = (p_kpa * 1e3 * v_l * 1e-3) / (R_SI * t_k)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Khi xảy ra va chạm, túi khí an toàn trên ô tô bung ra trong vài chục mili giây và chứa đầy khí Nitrogen "
            f"($\\text{{N}}_2$) với thể tích $V = {v_l}\\text{{ L}}$, áp suất $p = {p_kpa}\\text{{ kPa}}$ và nhiệt độ "
            f"$t = {t_c}^\\circ\\text{{C}}$. Lấy $R = 8{{,}}31\\text{{ J/(mol}}\\cdot\\text{{K)}}$. Tính số mol khí $\\text{{N}}_2$ "
            f"được sinh ra trong túi khí (làm tròn đến $2$ chữ số sau dấu phẩy)."
        ),
        correct_val=n_mol,
        unit="mol",
        decimals=2,
        explanation_vi=(
            f"Đổi $V = {v_l}\\times 10^{{-3}}\\text{{ m}}^3$, $p = {p_kpa}\\times 10^3\\text{{ Pa}}$, $T = {t_c} + 273 = {t_k}\\text{{ K}}$.\n"
            f"$$n = \\frac{{pV}}{{RT}} = \\frac{{{p_kpa}\\times 10^3 \\cdot {v_l}\\times 10^{{-3}}}}{{8{{,}}31 \\cdot {t_k}}} \\approx {fmt_tex(n_mol, 2)}\\text{{ mol}}$$"
        ),
    )


def p4_diver_bubble_depth(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    k_ratio = rng.choice([2.5, 3.0, 3.5, 4.0, 4.5])
    # p0 + rho*g*h = k * p0 => h = (k - 1) * p0 / (rho * g)
    h_m = (k_ratio - 1.0) * 1e5 / (1000.0 * 10.0)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một bọt khí nổi từ đáy một hồ nước (nhiệt độ coi như không đổi theo độ sâu) lên tới mặt thoáng thì "
            f"thể tích của nó tăng gấp ${fmt_tex(k_ratio, 1)}$ lần. Biết áp suất khí quyển trên mặt hồ $p_0 = 10^5\\text{{ Pa}}$, "
            f"khối lượng riêng của nước $\\rho = 1000\\text{{ kg/m}}^3$ và $g = 10\\text{{ m/s}}^2$. Tính độ sâu $h$ của hồ nước theo đơn vị mét."
        ),
        correct_val=h_m,
        unit="m",
        decimals=1,
        explanation_vi=(
            f"Áp dụng định luật Boyle: $\\frac{{p_1}}{{p_0}} = \\frac{{V_2}}{{V_1}} = {fmt_tex(k_ratio, 1)} \\Rightarrow p_0 + \\rho g h = {fmt_tex(k_ratio, 1)}p_0$.\n"
            f"$$h = \\frac{{({fmt_tex(k_ratio, 1)} - 1)p_0}}{{\\rho g}} = \\frac{{{fmt_tex(k_ratio - 1, 1)} \\cdot 10^5}}{{1000 \\cdot 10}} = {fmt_tex(h_m, 1)}\\text{{ m}}$$"
        ),
    )


def p4_weather_balloon_volume(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    v1 = rng.choice([8.0, 10.0, 12.0])
    p1 = 100.0
    t1_c = 27
    p2 = rng.choice([25.0, 40.0, 50.0])
    t2_c = rng.choice([-33, -48, -23])
    t1_k = t1_c + 273
    t2_k = t2_c + 273
    v2 = v1 * (p1 / p2) * (t2_k / t1_k)
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Một bóng thám không có thể tích $V_1 = {fmt_tex(v1, 1)}\\text{{ m}}^3$ ở mặt đất (áp suất $p_1 = 100\\text{{ kPa}}$, "
            f"nhiệt độ $t_1 = {t1_c}^\\circ\\text{{C}}$). Khi lên cao nơi có áp suất $p_2 = {fmt_tex(p2, 0)}\\text{{ kPa}}$ "
            f"và nhiệt độ $t_2 = {t2_c}^\\circ\\text{{C}}$, thể tích của bóng bằng bao nhiêu $\\text{{m}}^3$ (làm tròn đến $1$ chữ số sau dấu phẩy)?"
        ),
        correct_val=v2,
        unit="$\\text{m}^3$",
        decimals=1,
        explanation_vi=(
            f"Đổi $T_1 = {t1_k}\\text{{ K}}$, $T_2 = {t2_k}\\text{{ K}}$. Theo phương trình trạng thái:\n"
            f"$$V_2 = V_1\\frac{{p_1 T_2}}{{p_2 T_1}} = {fmt_tex(v1, 1)} \\cdot \\frac{{100 \\cdot {t2_k}}}{{{fmt_tex(p2, 0)} \\cdot {t1_k}}} \\approx {fmt_tex(v2, 1)}\\text{{ m}}^3$$"
        ),
    )


def p4_v_rms_kinetic_energy(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    gases = [
        ("Oxygen ($\\text{O}_2$)", 32),
        ("Nitrogen ($\\text{N}_2$)", 28),
        ("Hydrogen ($\\text{H}_2$)", 2),
        ("Helium ($\\text{He}$)", 4),
    ]
    g_name, m_g = rng.choice(gases)
    t_c = rng.choice([27, 77, 127])
    t_k = t_c + 273
    v_rms = math.sqrt(3.0 * R_SI * t_k / (m_g * 1e-3))
    return build_part4_blank(
        index=index,
        number=number,
        prompt=(
            f"Tính tốc độ căn quân phương $v_{{\\text{{rms}}}}$ (theo đơn vị $\\text{{m/s}}$, làm tròn đến hàng đơn vị) "
            f"của các phân tử khí {g_name} (khối lượng mol $M = {m_g}\\text{{ g/mol}}$) ở nhiệt độ $t = {t_c}^\\circ\\text{{C}}$. "
            f"Lấy $R = 8{{,}}31\\text{{ J/(mol}}\\cdot\\text{{K)}}$."
        ),
        correct_val=round(v_rms),
        unit="m/s",
        decimals=0,
        tolerance=1.0,
        explanation_vi=(
            f"Đổi $T = {t_c} + 273 = {t_k}\\text{{ K}}$ và $M = {m_g}\\times 10^{{-3}}\\text{{ kg/mol}}$.\n"
            f"$$v_{{\\text{{rms}}}} = \\sqrt{{\\frac{{3RT}}{{M}}}} = \\sqrt{{\\frac{{3 \\cdot 8{{,}}31 \\cdot {t_k}}}{{{m_g}\\times 10^{{-3}}}}}} \\approx {int(round(v_rms))}\\text{{ m/s}}$$"
        ),
    )


def p1_mercury_tube_boyle(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    """Ống thủy ngân giam cột không khí ở tư thế nằm ngang và thẳng đứng."""
    p0 = 76.0  # cmHg
    h_hg = 19.0  # p_up = 95, p_down = 57 -> ratios 5:4:3
    l0 = rng.choice([15.0, 30.0])
    l_up = (p0 * l0) / (p0 + h_hg)      # 12 or 24 cm
    l_down = (p0 * l0) / (p0 - h_hg)    # 20 or 40 cm

    content = (
        f"Một ống thủy tinh tiết diện đều, một đầu kín và một đầu hở, chứa một cột không khí khô bị giam "
        f"bởi một cột thủy ngân dài $h = {int(h_hg)}\\text{{ cm}}$. Khi đặt ống nằm ngang ở nhiệt độ phòng không đổi, "
        f"chiều dài cột không khí là $\\ell_0 = {fmt_tex(l0, 0)}\\text{{ cm}}$. Biết áp suất khí quyển là $p_0 = 76\\text{{ cmHg}}$."
    )
    f_up = rng.choice([True, False])
    f_dn = rng.choice([True, False])
    pool = [
        make_statement(
            "Khi đặt ống nằm ngang, áp suất của cột không khí bị giam trong ống đúng bằng áp suất khí quyển $76\\text{ cmHg}$.",
            True,
            "Khi ống nằm ngang, trọng lượng cột thủy ngân vuông góc với trục ống nên hai đầu cột thủy ngân cân bằng áp suất: $p = p_0 = 76\\text{ cmHg}$.",
        ),
        make_statement(
            "Khi dựng ống thẳng đứng sao cho miệng ống hướng lên trên, áp suất của khối khí bị giam là $p_1 = 95\\text{ cmHg}$.",
            True,
            "Cột khí chịu tổng áp suất khí quyển và áp suất cột thủy ngân phía trên: $p_1 = p_0 + h = 76 + 19 = 95\\text{ cmHg}$.",
        ),
        make_statement(
            f"Khi dựng ống thẳng đứng miệng hướng lên trên, chiều dài cột không khí bị nén lại còn "
            f"$\\ell_1 = {fmt_tex(l_up if f_up else l_down, 0)}\\text{{ cm}}$.",
            f_up,
            f"Áp dụng định luật Boyle ($p_0 \\ell_0 = p_1 \\ell_1$): $\\ell_1 = \\frac{{76 \\cdot {fmt_tex(l0, 0)}}}{{95}} = {fmt_tex(l_up, 0)}\\text{{ cm}}$.",
        ),
        make_statement(
            f"Khi dựng ống thẳng đứng miệng hướng xuống dưới (thủy ngân không chảy ra ngoài), chiều dài cột không khí dãn ra thành "
            f"$\\ell_2 = {fmt_tex(l_down if f_dn else l_up, 0)}\\text{{ cm}}$.",
            f_dn,
            f"Khi miệng hướng xuống dưới, $p_2 = p_0 - h = 57\\text{{ cmHg}}$, suy ra $\\ell_2 = \\frac{{76 \\cdot {fmt_tex(l0, 0)}}}{{57}} = {fmt_tex(l_down, 0)}\\text{{ cm}}$.",
        ),
        make_statement(
            "Quá trình xoay chậm ống ở nhiệt độ phòng là quá trình đẳng nhiệt, trong đó tích áp suất và thể tích $pV$ không đổi.",
            True,
            "Nhiệt độ và lượng khí không đổi nên khối khí tuân theo định luật Boyle: $pV = \\text{const}$.",
        ),
        make_statement(
            "Nếu tăng nhiệt độ phòng lên cao hơn khi giữ ống nằm ngang thì chiều dài cột không khí trong ống giảm đi.",
            False,
            "Khi giữ ống nằm ngang, áp suất cột khí không đổi bằng $p_0$ (đẳng áp); theo định luật Charles, tăng nhiệt độ làm thể tích (và chiều dài cột khí) tăng lên.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Ống thủy ngân giam cột khí và ứng dụng định luật Boyle",
        content, pool,
    )


def p4_mercury_tube_boyle(
    rng: random.Random, index: int, number: int, asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets"
) -> Dict[str, Any]:
    p0 = 76.0
    h_hg = 19.0
    l0 = rng.choice([15.0, 20.0, 30.0])
    mode_up = rng.choice([True, False])
    if mode_up:
        ans = p0 * l0 / (p0 + h_hg)
        pos_str = "miệng ống hướng lên trên"
        p_new = 95
    else:
        ans = p0 * l0 / (p0 - h_hg)
        pos_str = "miệng ống hướng xuống dưới (thủy ngân không rơi ra ngoài)"
        p_new = 57
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một ống thủy tinh tiết diện đều, một đầu kín, chứa cột không khí dài $\\ell_0 = {fmt_tex(l0, 0)}\\text{{ cm}}$ "
            f"bị giam bởi cột thủy ngân dài $h = 19\\text{{ cm}}$ khi đặt ống nằm ngang. Biết áp suất khí quyển $p_0 = 76\\text{{ cmHg}}$ "
            f"và nhiệt độ không đổi. Khi dựng ống thẳng đứng sao cho {pos_str}, tính chiều dài cột không khí trong ống theo đơn vị $\\text{{cm}}$."
        ),
        correct_val=ans,
        unit="cm",
        decimals=1,
        explanation_vi=(
            f"Áp suất mới của cột khí: $p = {p_new}\\text{{ cmHg}}$. Theo định luật Boyle:\n"
            f"$$\\ell = \\frac{{p_0 \\ell_0}}{{p}} = \\frac{{76 \\cdot {fmt_tex(l0, 0)}}}{{{p_new}}} = {fmt_tex(ans, 1)}\\text{{ cm}}$$"
        ),
    )


PART1_TEMPLATES = [
    ("gas_p1_pv_cycle", p1_pv_cycle_hyperbola),
    ("gas_p1_pt_cycle", p1_pt_cycle_diagram),
    ("gas_p1_vt_cycle", p1_vt_cycle_diagram),
    ("gas_p1_weather_balloon", p1_weather_balloon),
    ("gas_p1_diver_bubble", p1_scuba_diver_air_bubble),
    ("gas_p1_kinetic_rms", p1_kinetic_theory_rms),
    ("gas_p1_mercury_tube", p1_mercury_tube_boyle),
]

PART3_TEMPLATES = [
    ("gas_p3_laws", p3_gas_laws_formulas),
    ("gas_p3_graphs", p3_gas_graph_shapes),
    ("gas_p3_kinetic", p3_kinetic_theory_terms),
    ("gas_p3_real_apps", p3_gas_real_applications),
]

PART4_TEMPLATES = [
    ("gas_p4_boyle", p4_boyle_law_basic),
    ("gas_p4_charles", p4_charles_isobaric),
    ("gas_p4_airbag", p4_clapeyron_car_airbag),
    ("gas_p4_diver", p4_diver_bubble_depth),
    ("gas_p4_balloon", p4_weather_balloon_volume),
    ("gas_p4_vrms", p4_v_rms_kinetic_energy),
    ("gas_p4_mercury_tube", p4_mercury_tube_boyle),
]
