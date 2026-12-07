"""Grade 11 - Chapter 4: Dòng điện không đổi (GDPT 2018) question templates."""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..svg_plotter import plot_dc_circuit, plot_vi_characteristic
from ..utils import (
    E_CHARGE,
    build_part1_item,
    build_part3_item,
    build_part4_blank,
    fmt_int_tex,
    fmt_sci_tex,
    fmt_tex,
    fmt_vn,
    make_statement,
    make_table,
)


# ===========================================================================
# PART 1: TRUE/FALSE TEMPLATES (6-8 STATEMENT POOL EACH)
# ===========================================================================
def p1_vi_characteristic(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Choose R1 < R2 so lines pass cleanly through grid intersections (u_step=2V, i_step=0.5A)
    cases = [
        (4.0, 12.0, 12.0, 2.0, 0.5),   # at U=12: I1=3A, I2=1A; R_nt=16, R_//=3
        (4.0, 8.0, 12.0, 2.0, 0.5),    # at U=8: I1=2A, I2=1A
        (2.0, 6.0, 6.0, 1.0, 0.5),     # at U=6: I1=3A, I2=1A; R_nt=8, R_//=1.5
        (5.0, 10.0, 10.0, 2.0, 0.4),   # at U=10: I1=2A, I2=1A
    ]
    r1, r2, u_max, u_step, i_step = rng.choice(cases)
    r_ser = r1 + r2
    r_par = (r1 * r2) / (r1 + r2)
    u_test = u_max
    p1 = (u_test * u_test) / r1
    t_sec = 60
    q1_j = p1 * t_sec

    fname = f"dc-vi-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_vi_characteristic(
            r1=r1, r2=r2, u_max=u_max, u_step=u_step, i_step=i_step,
            i_decimals=1, u_decimals=0,
            out_path=str(asset_dir / fname),
            title="Đồ thị đặc trưng Vôn – Ampe I(U) của hai điện trở R₁ và R₂",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Đường đặc trưng Vôn – Ampe $I(U)$ của hai điện trở kim loại $R_1$ và $R_2$ ở nhiệt độ không đổi "
        f"được biểu diễn trên cùng một hệ trục tọa độ như hình vẽ."
    )

    f_r1 = rng.choice([True, False])
    f_par = rng.choice([True, False])
    pool = [
        make_statement(
            "Cả hai vật dẫn đều tuân theo định luật Ohm vì đường đặc trưng Vôn – Ampe của chúng là những đường thẳng đi qua gốc tọa độ.",
            True,
            "Theo định luật Ohm $I = U/R$, khi $R$ không đổi thì $I$ tỉ lệ thuận với $U$, đồ thị $I(U)$ là đường thẳng đi qua gốc tọa độ $O$.",
        ),
        make_statement(
            f"Giá trị của hai điện trở đọc từ đồ thị là $R_1 = {fmt_tex(r1 if f_r1 else r2, 1)}\\text{{ }}\\Omega$ và "
            f"$R_2 = {fmt_tex(r2 if f_r1 else r1, 1)}\\text{{ }}\\Omega$.",
            f_r1,
            f"Hệ số góc của đường $I(U)$ bằng $1/R$. Đường $(R_1)$ dốc hơn nên $R_1 < R_2$: "
            f"tại $U = {fmt_tex(u_max, 0)}\\text{{ V}}$, $R_1 = \\frac{{{fmt_tex(u_max, 0)}}}{{{fmt_tex(u_max / r1, 1)}}} = {fmt_tex(r1, 1)}\\text{{ }}\\Omega$ "
            f"và $R_2 = \\frac{{{fmt_tex(u_max, 0)}}}{{{fmt_tex(u_max / r2, 1)}}} = {fmt_tex(r2, 1)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Khi mắc nối tiếp $R_1$ với $R_2$ thì điện trở tương đương của đoạn mạch bằng $R_{{\\text{{nt}}}} = {fmt_tex(r_ser, 1)}\\text{{ }}\\Omega$.",
            True,
            f"Mắc nối tiếp: $R_{{\\text{{nt}}}} = R_1 + R_2 = {fmt_tex(r1, 1)} + {fmt_tex(r2, 1)} = {fmt_tex(r_ser, 1)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Khi mắc song song $R_1$ với $R_2$ thì điện trở tương đương của đoạn mạch bằng "
            f"$R_{{//}} = {fmt_tex(r_par if f_par else r_par * 2.0, 2)}\\text{{ }}\\Omega$.",
            f_par,
            f"Mắc song song: $R_{{//}} = \\frac{{R_1 R_2}}{{R_1 + R_2}} = \\frac{{{fmt_tex(r1, 1)} \\cdot {fmt_tex(r2, 1)}}}{{{fmt_tex(r_ser, 1)}}} = {fmt_tex(r_par, 2)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Khi đặt hiệu điện thế $U = {fmt_tex(u_test, 0)}\\text{{ V}}$ vào hai đầu $R_1$ trong $1$ phút, nhiệt lượng tỏa ra trên $R_1$ là "
            f"$Q = {fmt_int_tex(int(round(q1_j)))}\\text{{ J}}$.",
            True,
            f"Nhiệt lượng tỏa ra theo định luật Joule – Lenz: $Q = \\frac{{U^2}}{{R_1}} t = \\frac{{{fmt_tex(u_test, 0)}^2}}{{{fmt_tex(r1, 1)}}} \\cdot 60 = {fmt_int_tex(int(round(q1_j)))}\\text{{ J}}$.",
        ),
        make_statement(
            "Điện trở $R_1$ có giá trị lớn hơn điện trở $R_2$ vì đường biểu diễn của $R_1$ nằm phía trên đường của $R_2$.",
            False,
            "Cùng một hiệu điện thế $U$, cường độ dòng điện qua $R_1$ lớn hơn qua $R_2$ ($I_1 > I_2$), suy ra $R_1 = U/I_1 < R_2 = U/I_2$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Đọc đồ thị đặc trưng Vôn – Ampe I(U) và ghép điện trở",
        content, pool,
        image=img_url,
        image_caption="Đồ thị $I(U)$ của hai điện trở $R_1$ và $R_2$." if img_url else None,
    )


def p1_lamp_and_auxiliary_resistor(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (U_rated, P_rated, U_source) -> I_rated = P/U, R_lamp = U^2/P, Rx = (U_src - U_rated)/I_rated
        (110.0, 55.0, 220.0),   # I=0.5A, Rd=220, Rx=220
        (110.0, 110.0, 220.0),  # I=1.0A, Rd=110, Rx=110
        (12.0, 6.0, 18.0),      # I=0.5A, Rd=24, Rx=12
        (6.0, 3.0, 12.0),       # I=0.5A, Rd=12, Rx=12
    ]
    u_r, p_r, u_src = rng.choice(cases)
    i_r = p_r / u_r
    r_lamp = (u_r * u_r) / p_r
    rx_need = (u_src - u_r) / i_r
    p_rx = i_r * i_r * rx_need

    fname = f"dc-lamp-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="lamp_resistor",
            params={
                "source": f"U = {fmt_vn(u_src, 0)} V",
                "lamp": f"Đ ({fmt_vn(u_r, 0)}V-{fmt_vn(p_r, 0)}W)",
                "Rx": "Rₓ",
            },
            out_path=str(asset_dir / fname),
            title="Sơ đồ mắc bóng đèn nối tiếp với điện trở phụ Rₓ",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Một bóng đèn sợi đốt có ghi ${fmt_tex(u_r, 0)}\\text{{ V}} - {fmt_tex(p_r, 0)}\\text{{ W}}$ được mắc nối tiếp "
        f"với một điện trở phụ $R_x$ vào nguồn điện có hiệu điện thế không đổi $U = {fmt_tex(u_src, 0)}\\text{{ V}}$ "
        f"(như sơ đồ hình vẽ). Coi điện trở của bóng đèn không đổi theo nhiệt độ."
    )

    f_rd = rng.choice([True, False])
    f_rx = rng.choice([True, False])
    pool = [
        make_statement(
            f"Cường độ dòng điện định mức của bóng đèn là $I_{{\\text{{đm}}}} = {fmt_tex(i_r, 2)}\\text{{ A}}$.",
            True,
            f"Dòng điện định mức: $I_{{\\text{{đm}}}} = \\frac{{\\mathcal{{P}}_{{\\text{{đm}}}}}}{{U_{{\\text{{đm}}}}}} = \\frac{{{fmt_tex(p_r, 0)}}}{{{fmt_tex(u_r, 0)}}} = {fmt_tex(i_r, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Điện trở của bóng đèn khi sáng bình thường là $R_\\text{{đ}} = {fmt_tex(r_lamp if f_rd else r_lamp * 0.5, 1)}\\text{{ }}\\Omega$.",
            f_rd,
            f"Điện trở bóng đèn: $R_\\text{{đ}} = \\frac{{U_{{\\text{{đm}}}}^2}}{{\\mathcal{{P}}_{{\\text{{đm}}}}}} = \\frac{{{fmt_tex(u_r, 0)}^2}}{{{fmt_tex(p_r, 0)}}} = {fmt_tex(r_lamp, 1)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Để bóng đèn sáng bình thường thì điện trở phụ $R_x$ phải có giá trị bằng "
            f"${fmt_tex(rx_need if f_rx else rx_need * 2.0, 1)}\\text{{ }}\\Omega$.",
            f_rx,
            f"Đèn sáng bình thường khi $I = I_{{\\text{{đm}}}} = {fmt_tex(i_r, 2)}\\text{{ A}}$ và $U_x = U - U_{{\\text{{đm}}}} = {fmt_tex(u_src - u_r, 0)}\\text{{ V}}$. "
            f"Suy ra $R_x = \\frac{{U_x}}{{I_{{\\text{{đm}}}}}} = {fmt_tex(rx_need, 1)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Khi bóng đèn sáng bình thường, công suất tỏa nhiệt hao phí trên điện trở phụ $R_x$ là ${fmt_tex(p_rx, 1)}\\text{{ W}}$.",
            True,
            f"Công suất tỏa nhiệt trên $R_x$: $\\mathcal{{P}}_x = I_{{\\text{{đm}}}}^2 R_x = {fmt_tex(i_r, 2)}^2 \\cdot {fmt_tex(rx_need, 1)} = {fmt_tex(p_rx, 1)}\\text{{ W}}$.",
        ),
        make_statement(
            "Nếu tăng giá trị $R_x$ lớn hơn giá trị định mức ở trên thì đèn sẽ sáng yếu hơn bình thường.",
            True,
            "Khi $R_x$ tăng, tổng trở mạch tăng nên dòng điện $I < I_{\\text{đm}}$, công suất tiêu thụ của đèn giảm nên đèn sáng yếu hơn.",
        ),
        make_statement(
            f"Nếu tháo bỏ $R_x$ và mắc trực tiếp bóng đèn vào nguồn $U = {fmt_tex(u_src, 0)}\\text{{ V}}$ thì đèn vẫn sáng bình thường và tiết kiệm điện hơn.",
            False,
            f"Vì $U = {fmt_tex(u_src, 0)}\\text{{ V}} > U_{{\\text{{đm}}}} = {fmt_tex(u_r, 0)}\\text{{ V}}$ nên mắc trực tiếp sẽ làm dòng điện vượt quá định mức khiến bóng đèn bị cháy hỏng.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Bóng đèn định mức mắc điện trở phụ vào nguồn một chiều",
        content, pool,
        image=img_url,
        image_caption="Sơ đồ bóng đèn Đ mắc nối tiếp điện trở phụ $R_x$." if img_url else None,
    )


def p1_ohm_mixed_circuit(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (E, r, R1, R2, R3) -> R12, RN, I
        (12.0, 1.0, 6.0, 3.0, 3.0),   # R12=2, RN=5, I=2A, UN=10V, H=83.3%
        (15.0, 1.0, 6.0, 6.0, 1.0),   # R12=3, RN=4, I=3A, UN=12V, H=80%
        (24.0, 2.0, 12.0, 4.0, 3.0),  # R12=3, RN=6, I=3A, UN=18V, H=75%
        (18.0, 1.0, 4.0, 12.0, 2.0),  # R12=3, RN=5, I=3A, UN=15V, H=83.3%
    ]
    emf, r_int, r1, r2, r3 = rng.choice(cases)
    r12 = (r1 * r2) / (r1 + r2)
    rn = r3 + r12
    i_main = emf / (rn + r_int)
    u_ext = i_main * rn
    u12 = i_main * r12
    i1 = u12 / r1
    p_src = emf * i_main
    eff_pct = (rn / (rn + r_int)) * 100.0

    fname = f"dc-mix-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="mixed_r3_r12",
            params={
                "source": f"E = {fmt_vn(emf, 0)} V, r = {fmt_vn(r_int, 0)} Ω",
                "R1": f"R₁ = {fmt_vn(r1, 0)} Ω",
                "R2": f"R₂ = {fmt_vn(r2, 0)} Ω",
                "R3": f"R₃ = {fmt_vn(r3, 0)} Ω",
            },
            out_path=str(asset_dir / fname),
            title="Sơ đồ mạch điện kín hỗn hợp R₃ nt (R₁ // R₂)",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Cho mạch điện kín như hình vẽ: nguồn điện có suất điện động $\\mathscr{{E}} = {fmt_tex(emf, 0)}\\text{{ V}}$ và "
        f"điện trở trong $r = {fmt_tex(r_int, 0)}\\text{{ }}\\Omega$; mạch ngoài gồm $R_3 = {fmt_tex(r3, 0)}\\text{{ }}\\Omega$ "
        f"mắc nối tiếp với nhánh song song $(R_1 // R_2)$ có $R_1 = {fmt_tex(r1, 0)}\\text{{ }}\\Omega$ và "
        f"$R_2 = {fmt_tex(r2, 0)}\\text{{ }}\\Omega$. Bỏ qua điện trở ampe kế A và dây nối."
    )

    f_rn = rng.choice([True, False])
    f_i = rng.choice([True, False])
    pool = [
        make_statement(
            f"Điện trở tương đương của mạch ngoài là $R_N = {fmt_tex(rn if f_rn else rn + r_int, 1)}\\text{{ }}\\Omega$.",
            f_rn,
            f"Ta có $R_{{12}} = \\frac{{R_1 R_2}}{{R_1 + R_2}} = {fmt_tex(r12, 1)}\\text{{ }}\\Omega$, nên "
            f"$R_N = R_3 + R_{{12}} = {fmt_tex(r3, 0)} + {fmt_tex(r12, 1)} = {fmt_tex(rn, 1)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Số chỉ của ampe kế A (cường độ dòng điện mạch chính) là $I = {fmt_tex(i_main if f_i else i_main * 0.5, 2)}\\text{{ A}}$.",
            f_i,
            f"Theo định luật Ohm cho toàn mạch: $I = \\frac{{\\mathscr{{E}}}}{{R_N + r}} = \\frac{{{fmt_tex(emf, 0)}}}{{{fmt_tex(rn, 1)} + {fmt_tex(r_int, 0)}}} = {fmt_tex(i_main, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Hiệu điện thế mạch ngoài đo giữa hai cực của nguồn điện bằng $U_N = {fmt_tex(u_ext, 1)}\\text{{ V}}$.",
            True,
            f"Hiệu điện thế mạch ngoài: $U_N = \\mathscr{{E}} - Ir = {fmt_tex(emf, 0)} - {fmt_tex(i_main, 2)} \\cdot {fmt_tex(r_int, 0)} = {fmt_tex(u_ext, 1)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Cường độ dòng điện chạy qua điện trở $R_1$ là $I_1 = {fmt_tex(i1, 2)}\\text{{ A}}$.",
            True,
            f"Hiệu điện thế trên cụm song song $U_{{12}} = I R_{{12}} = {fmt_tex(u12, 1)}\\text{{ V}}$, suy ra $I_1 = \\frac{{U_{{12}}}}{{R_1}} = {fmt_tex(i1, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Công suất của nguồn điện bằng $\\mathcal{{P}}_{{\\text{{ng}}}} = {fmt_tex(p_src, 1)}\\text{{ W}}$ và hiệu suất của nguồn đạt xấp xỉ ${fmt_tex(eff_pct, 1)}\\%$.",
            True,
            f"Ta có $\\mathcal{{P}}_{{\\text{{ng}}}} = \\mathscr{{E}}I = {fmt_tex(p_src, 1)}\\text{{ W}}$ và hiệu suất $H = \\frac{{U_N}}{{\\mathscr{{E}}}} = \\frac{{R_N}}{{R_N + r}} \\approx {fmt_tex(eff_pct, 1)}\\%$.",
        ),
        make_statement(
            f"Hiệu điện thế giữa hai cực nguồn điện luôn lớn hơn suất điện động $\\mathscr{{E}} = {fmt_tex(emf, 0)}\\text{{ V}}$ khi có dòng điện chạy qua.",
            False,
            "Khi nguồn đang phát dòng điện qua mạch ngoài ($I > 0$), luôn có độ giảm thế bên trong nguồn $Ir > 0$ nên $U_N = \\mathscr{E} - Ir < \\mathscr{E}$.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Định luật Ohm toàn mạch cho mạch hỗn hợp có nguồn (E, r)",
        content, pool,
        image=img_url,
        image_caption="Sơ đồ mạch kín $R_3\\text{ nt }(R_1 // R_2)$ có nguồn $(\\mathscr{E}, r)$." if img_url else None,
    )


def p1_switches_k1_k2(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        # (E, r, R0, R1, R2)
        (12.0, 1.0, 2.0, 3.0, 6.0),  # K1 only: RN=5, I=2A; both: R12=2, RN=4, I=2.4A
        (18.0, 1.0, 2.0, 6.0, 3.0),  # K1 only: RN=8, I=2A; K2 only: RN=5, I=3A; both: RN=4, I=3.6A
        (20.0, 2.0, 2.0, 6.0, 6.0),  # K1 only: RN=8, I=2A; both: RN=5, I=20/7? Better:
        (21.0, 1.0, 3.0, 6.0, 3.0),  # K2 only: RN=6, I=3A; both: RN=5, I=3.5A
    ]
    emf, r_int, r0, r1, r2 = rng.choice([cases[0], cases[1], cases[3]])
    i_k1 = emf / (r0 + r1 + r_int)
    i_k2 = emf / (r0 + r2 + r_int)
    r12 = (r1 * r2) / (r1 + r2)
    i_both = emf / (r0 + r12 + r_int)
    u_both = emf - i_both * r_int

    fname = f"dc-sw-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="switches_k1_k2",
            params={
                "source": f"E = {fmt_vn(emf, 0)} V, r = {fmt_vn(r_int, 0)} Ω",
                "R0": f"R₀ = {fmt_vn(r0, 0)} Ω",
                "R1": f"R₁ = {fmt_vn(r1, 0)} Ω",
                "R2": f"R₂ = {fmt_vn(r2, 0)} Ω",
            },
            out_path=str(asset_dir / fname),
            title="Sơ đồ mạch điện có hai khóa K₁ và K₂",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    content = (
        f"Cho mạch điện như hình vẽ với nguồn điện $\\mathscr{{E}} = {fmt_tex(emf, 0)}\\text{{ V}}$, $r = {fmt_tex(r_int, 0)}\\text{{ }}\\Omega$, "
        f"các điện trở $R_0 = {fmt_tex(r0, 0)}\\text{{ }}\\Omega$, $R_1 = {fmt_tex(r1, 0)}\\text{{ }}\\Omega$ và "
        f"$R_2 = {fmt_tex(r2, 0)}\\text{{ }}\\Omega$. Bỏ qua điện trở các khóa $K_1, K_2$ và dây nối."
    )

    f_k1 = rng.choice([True, False])
    f_both = rng.choice([True, False])
    pool = [
        make_statement(
            "Khi cả hai khóa $K_1$ và $K_2$ đều mở, mạch bị hở nên cường độ dòng điện qua nguồn bằng $0$ và hiệu điện thế hai cực nguồn bằng suất điện động $\\mathscr{E}$.",
            True,
            "Khi mạch hở ($I = 0$), ta có $U_N = \\mathscr{E} - Ir = \\mathscr{E}$.",
        ),
        make_statement(
            f"Khi đóng khóa $K_1$ và mở khóa $K_2$, cường độ dòng điện chạy qua mạch chính bằng "
            f"$I = {fmt_tex(i_k1 if f_k1 else i_k1 * 1.5, 2)}\\text{{ A}}$.",
            f_k1,
            f"Khi $K_1$ đóng, $K_2$ mở, mạch ngoài là $R_0\\text{{ nt }}R_1$: "
            f"$I = \\frac{{\\mathscr{{E}}}}{{R_0 + R_1 + r}} = \\frac{{{fmt_tex(emf, 0)}}}{{{fmt_tex(r0 + r1 + r_int, 0)}}} = {fmt_tex(i_k1, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Khi đóng đồng thời cả hai khóa $K_1$ và $K_2$, cường độ dòng điện qua mạch chính tăng lên thành "
            f"$I' = {fmt_tex(i_both if f_both else i_k1, 2)}\\text{{ A}}$.",
            f_both,
            f"Khi cả hai khóa cùng đóng, $R_{{12}} = {fmt_tex(r12, 1)}\\text{{ }}\\Omega$, điện trở ngoài giảm còn $R_N = {fmt_tex(r0 + r12, 1)}\\text{{ }}\\Omega$, "
            f"nên $I' = \\frac{{{fmt_tex(emf, 0)}}}{{{fmt_tex(r0 + r12 + r_int, 1)}}} = {fmt_tex(i_both, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            f"Khi cả $K_1$ và $K_2$ cùng đóng, hiệu điện thế mạch ngoài bằng $U_N' = {fmt_tex(u_both, 2)}\\text{{ V}}$, nhỏ hơn khi chỉ đóng $K_1$.",
            True,
            f"Do dòng điện mạch chính tăng ($I' > I$) nên độ sụt áp trong nguồn $I'r$ tăng, làm $U_N' = \\mathscr{{E}} - I'r = {fmt_tex(u_both, 2)}\\text{{ V}}$ giảm xuống.",
        ),
        make_statement(
            f"Khi chỉ đóng $K_2$ (mở $K_1$), cường độ dòng điện chạy qua $R_2$ là ${fmt_tex(i_k2, 2)}\\text{{ A}}$.",
            True,
            f"Mạch ngoài gồm $R_0\\text{{ nt }}R_2$ nên $I_2 = \\frac{{\\mathscr{{E}}}}{{R_0 + R_2 + r}} = {fmt_tex(i_k2, 2)}\\text{{ A}}$.",
        ),
        make_statement(
            "Việc đóng thêm nhánh song song $K_2$ làm tăng điện trở tương đương của mạch ngoài nên dòng điện qua nguồn giảm đi.",
            False,
            "Mắc thêm nhánh song song luôn làm giảm điện trở tương đương của mạch ngoài, do đó làm tăng dòng điện qua nguồn.",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Phân tích trạng thái đóng – mở khóa K₁, K₂ trong mạch điện kín",
        content, pool,
        image=img_url,
        image_caption="Sơ đồ mạch điện có hai khóa $K_1, K_2$." if img_url else None,
    )


def p1_wire_resistance_drift(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Copper twin-core cable: rho = 1.7e-8 Ohm.m
    rho_cu = 1.7e-8
    l_m = rng.choice([50.0, 100.0, 150.0])  # distance between source and load -> total wire length = 2*l_m
    s_mm2 = rng.choice([1.7, 3.4])  # chosen so rho/S is super clean!
    r_wire = rho_cu * (2.0 * l_m) / (s_mm2 * 1e-6)
    i_load = rng.choice([4.0, 5.0, 8.0])
    du_drop = i_load * r_wire
    p_loss = i_load * i_load * r_wire
    # Drift velocity check: I = S * n * v * e with n = 8.5e28 m^-3
    n_e = 8.5e28
    v_drift = i_load / (s_mm2 * 1e-6 * n_e * E_CHARGE)  # m/s
    v_drift_mms = v_drift * 1000.0

    content = (
        f"Một dây cáp đồng sợi đôi (gồm $2$ lõi dây dẫn đi và về) có chiều dài đoạn đường kéo dây $\\ell = {fmt_tex(l_m, 0)}\\text{{ m}}$, "
        f"mỗi lõi có tiết diện $S = {fmt_tex(s_mm2, 1)}\\text{{ mm}}^2$, điện trở suất của đồng $\\rho = 1{{,}}7\\times 10^{{-8}}\\text{{ }}\\Omega\\cdot\\text{{m}}$, "
        f"mật độ electron tự do $n = 8{{,}}5\\times 10^{{28}}\\text{{ m}}^{{-3}}$. Dòng điện không đổi chạy qua dây tải có cường độ $I = {fmt_tex(i_load, 0)}\\text{{ A}}$."
    )

    f_r = rng.choice([True, False])
    f_du = rng.choice([True, False])
    pool = [
        make_statement(
            f"Tổng chiều dài dây dẫn kim loại trong sợi cáp đôi là $2\\ell = {fmt_tex(2.0 * l_m, 0)}\\text{{ m}}$.",
            True,
            f"Cáp sợi đôi gồm một dây dẫn dòng đi và một dây dẫn dòng về nên tổng chiều dài dây dẫn là $2\\ell = {fmt_tex(2.0 * l_m, 0)}\\text{{ m}}$.",
        ),
        make_statement(
            f"Tổng điện trở của đoạn dây cáp sợi đôi bằng $R = {fmt_tex(r_wire if f_r else r_wire * 0.5, 2)}\\text{{ }}\\Omega$.",
            f_r,
            f"Điện trở dây dẫn: $R = \\rho\\frac{{2\\ell}}{{S}} = 1{{,}}7\\times 10^{{-8}} \\cdot \\frac{{{fmt_tex(2.0 * l_m, 0)}}}{{{fmt_tex(s_mm2, 1)}\\times 10^{{-6}}}} = {fmt_tex(r_wire, 2)}\\text{{ }}\\Omega$.",
        ),
        make_statement(
            f"Độ sụt áp trên toàn bộ đường dây cáp bằng $\\Delta U = {fmt_tex(du_drop if f_du else du_drop * 2.0, 2)}\\text{{ V}}$.",
            f_du,
            f"Độ sụt áp trên dây: $\\Delta U = I R = {fmt_tex(i_load, 0)} \\cdot {fmt_tex(r_wire, 2)} = {fmt_tex(du_drop, 2)}\\text{{ V}}$.",
        ),
        make_statement(
            f"Công suất nhiệt hao phí trên đường dây tải điện là $\\Delta\\mathcal{{P}} = {fmt_tex(p_loss, 1)}\\text{{ W}}$.",
            True,
            f"Công suất tỏa nhiệt trên dây: $\\Delta\\mathcal{{P}} = I^2 R = {fmt_tex(i_load, 0)}^2 \\cdot {fmt_tex(r_wire, 2)} = {fmt_tex(p_loss, 1)}\\text{{ W}}$.",
        ),
        make_statement(
            f"Tốc độ dịch chuyển có hướng của các electron tự do trong lõi đồng rất nhỏ, chỉ xấp xỉ ${fmt_tex(v_drift_mms, 2)}\\text{{ mm/s}}$.",
            True,
            f"Từ $I = S n v e \\Rightarrow v = \\frac{{I}}{{S n e}} \\approx {fmt_tex(v_drift_mms, 2)}\\text{{ mm/s}}$ (cỡ vài phần mười milimét mỗi giây).",
        ),
        make_statement(
            "Vì dòng điện xuất hiện gần như tức thời khi bật công tắc nên tốc độ dịch chuyển có hướng của electron tự do trong dây đồng xấp xỉ tốc độ ánh sáng $3\\times 10^8\\text{ m/s}$.",
            False,
            "Điện trường lan truyền trong dây rất nhanh (gần tốc độ ánh sáng) khiến mọi electron đồng loạt chuyển động, còn tốc độ trôi của từng electron rất chậm (cỡ $10^{-4}\\text{ m/s}$).",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Điện trở dây dẫn sợi đôi và tốc độ dịch chuyển có hướng của electron",
        content, pool,
    )


def p1_electric_bill_and_usb(
    rng: random.Random,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Optional[Path] = None,
    asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    # Classroom/home appliances table + USB powerbank charging
    n_lamps = rng.choice([6, 8])
    p_lamp = 40  # W
    n_fans = rng.choice([4, 6])
    p_fan = 60  # W
    hours_day = rng.choice([5, 6])
    days = 25
    p_total_w = n_lamps * p_lamp + n_fans * p_fan
    e_month_kwh = (p_total_w / 1000.0) * hours_day * days
    price_vnd = 2500
    cost_k = e_month_kwh * price_vnd / 1000.0  # thousand VND

    # USB Adapter charging a battery
    q_mah = rng.choice([4000, 5000])
    u_bat = 3.8  # V -> wait pick clean 4.0 V or 3.7 V: let's pick 3.7V or 4.0V:
    # Clean: q_mah=5000 mAh = 5 Ah, U_bat = 3.6 V -> E_bat = 18 Wh; P_charger = 20 W, eff = 0.75 -> P_in = 15 W -> t = 1.2 h!
    usb_cases = [
        (5000, 3.6, 20.0, 0.75),  # E=18Wh, P_eff=15W, t=1.2h
        (4000, 3.75, 20.0, 0.75), # E=15Wh, P_eff=15W, t=1.0h
        (6000, 3.6, 18.0, 0.80),  # E=21.6Wh, P_eff=14.4W, t=1.5h
    ]
    q_mah, u_bat, p_usb, eff_usb = rng.choice(usb_cases)
    e_bat_wh = (q_mah / 1000.0) * u_bat
    t_charge_h = e_bat_wh / (p_usb * eff_usb)

    tbl = make_table(
        f"Danh mục thiết bị điện trong một phòng học (sử dụng ${hours_day}\\text{{ giờ/ngày}}$, ${days}\\text{{ ngày/tháng}}$)",
        ["Thiết bị", "Số lượng", "Công suất mỗi thiết bị ($\\text{W}$)", "Tổng công suất ($\\text{W}$)"],
        [
            ["Đèn LED chiếu sáng", f"${n_lamps}$", f"${p_lamp}$", f"${n_lamps * p_lamp}$"],
            ["Quạt trần", f"${n_fans}$", f"${p_fan}$", f"${n_fans * p_fan}$"],
        ],
    )

    content = (
        f"Bảng dưới đây liệt kê các thiết bị điện hoạt động ổn định tại định mức trong một phòng học; "
        f"đơn giá điện bình quân là ${fmt_int_tex(price_vnd)}\\text{{ đồng/kWh}}$. Bên cạnh đó, một điện thoại có viên pin "
        f"dung lượng ${fmt_int_tex(q_mah)}\\text{{ mAh}}$ ở điện áp danh định ${fmt_tex(u_bat, 2)}\\text{{ V}}$ được sạc từ mức $0\\%$ "
        f"bằng củ sạc USB Adapter công suất ${fmt_tex(p_usb, 0)}\\text{{ W}}$ với hiệu suất nạp đạt ${int(eff_usb * 100)}\\%$."
    )

    f_e = rng.choice([True, False])
    f_t = rng.choice([True, False])
    pool = [
        make_statement(
            f"Tổng công suất tiêu thụ điện của cả phòng học khi bật hết đèn và quạt là ${p_total_w}\\text{{ W}}$ (${fmt_tex(p_total_w / 1000.0, 2)}\\text{{ kW}}$).",
            True,
            f"Tổng công suất: $\\mathcal{{P}} = {n_lamps}\\cdot {p_lamp} + {n_fans}\\cdot {p_fan} = {p_total_w}\\text{{ W}} = {fmt_tex(p_total_w / 1000.0, 2)}\\text{{ kW}}$.",
        ),
        make_statement(
            f"Điện năng tiêu thụ của phòng học trong một tháng (${days}$ ngày học) là "
            f"${fmt_tex(e_month_kwh if f_e else e_month_kwh * 2.0, 1)}\\text{{ kWh}}$.",
            f_e,
            f"Điện năng trong tháng: $A = \\mathcal{{P}} t = {fmt_tex(p_total_w / 1000.0, 2)} \\cdot {hours_day} \\cdot {days} = {fmt_tex(e_month_kwh, 1)}\\text{{ kWh}}$.",
        ),
        make_statement(
            f"Tiền điện phải trả cho phòng học đó trong một tháng là ${fmt_int_tex(int(round(cost_k * 1000)))}\\text{{ đồng}}$.",
            True,
            f"Tiền điện: $T = {fmt_tex(e_month_kwh, 1)} \\cdot {fmt_int_tex(price_vnd)} = {fmt_int_tex(int(round(cost_k * 1000)))}\\text{{ đồng}}$.",
        ),
        make_statement(
            f"Năng lượng điện dự trữ tối đa trong viên pin điện thoại là $E_{{\\text{{pin}}}} = {fmt_tex(e_bat_wh, 1)}\\text{{ Wh}}$.",
            True,
            f"Đổi ${fmt_int_tex(q_mah)}\\text{{ mAh}} = {fmt_tex(q_mah / 1000.0, 1)}\\text{{ Ah}}$. "
            f"Năng lượng pin: $E_{{\\text{{pin}}}} = U_{{\\text{{pin}}}} Q = {fmt_tex(u_bat, 2)} \\cdot {fmt_tex(q_mah / 1000.0, 1)} = {fmt_tex(e_bat_wh, 1)}\\text{{ Wh}}$.",
        ),
        make_statement(
            f"Thời gian tối thiểu để củ sạc USB nạp đầy viên pin trên là ${fmt_tex(t_charge_h if f_t else t_charge_h * 0.5, 2)}\\text{{ giờ}}$.",
            f_t,
            f"Công suất nạp hữu ích $\\mathcal{{P}}_i = H \\mathcal{{P}}_{{\\text{{sạc}}}} = {fmt_tex(p_usb * eff_usb, 1)}\\text{{ W}}$, "
            f"nên $t = \\frac{{E_{{\\text{{pin}}}}}}{{\\mathcal{{P}}_i}} = \\frac{{{fmt_tex(e_bat_wh, 1)}}}{{{fmt_tex(p_usb * eff_usb, 1)}}} = {fmt_tex(t_charge_h, 2)}\\text{{ giờ}}$.",
        ),
        make_statement(
            "Một số điện ($1\\text{ kWh}$) tương đương với năng lượng $3{,}6\\times 10^3\\text{ J}$.",
            False,
            "Ta có $1\\text{ kWh} = 1000\\text{ W} \\cdot 3600\\text{ s} = 3{,}6\\times 10^6\\text{ J}$ ($3{,}6\\text{ MJ}$).",
        ),
    ]
    return build_part1_item(
        rng, code, item_id, exam_id, number,
        "Điện năng tiêu thụ, tiền điện và bài toán sạc pin USB Adapter",
        content, pool,
        tables=[tbl],
    )


# ===========================================================================
# PART 3: 4x6 MATCHING TEMPLATES
# ===========================================================================
def p3_dc_formulas(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    pairs = [
        ("Định luật Ohm cho toàn mạch kín", "$I = \\frac{\\mathscr{E}}{R_N + r}$", "Cường độ dòng điện mạch chính tỉ lệ thuận với suất điện động và tỉ lệ nghịch với tổng trở toàn mạch."),
        ("Hiệu điện thế hai cực nguồn đang phát điện", "$U_N = \\mathscr{E} - I r$", "Hiệu điện thế mạch ngoài nhỏ hơn suất điện động một lượng bằng độ giảm thế trong nguồn $Ir$."),
        ("Hiệu suất của nguồn điện cung cấp cho mạch ngoài thuần trở", "$H = \\frac{U_N}{\\mathscr{E}} = \\frac{R_N}{R_N + r}$", "Tỉ số giữa công suất hữu ích mạch ngoài và tổng công suất của nguồn."),
        ("Liên hệ giữa cường độ dòng điện và tốc độ trôi của hạt tải điện", "$I = S n v |e|$", "Công thức vi mô của cường độ dòng điện trong dây dẫn kim loại."),
    ]
    distractors = [
        ("$U_N = \\mathscr{E} + I r$", "sai dấu độ giảm thế khi nguồn đang phát dòng điện"),
        ("$H = \\frac{r}{R_N + r}$", "đây là tỉ lệ hao phí nhiệt bên trong nguồn, không phải hiệu suất nguồn"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Ghép mỗi định luật hoặc đại lượng dòng điện không đổi ở cột trái với công thức đúng ở cột phải.",
        pairs, distractors,
    )


def p3_dc_vi_graph_match(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    r1, r2, u_max, u_step, i_step = rng.choice([(4.0, 12.0, 12.0, 2.0, 0.5), (2.0, 6.0, 6.0, 1.0, 0.5)])
    r_nt = r1 + r2
    r_ss = (r1 * r2) / (r1 + r2)

    fname = f"dc-p3-vi-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_vi_characteristic(
            r1=r1, r2=r2, u_max=u_max, u_step=u_step, i_step=i_step,
            i_decimals=1, u_decimals=0,
            out_path=str(asset_dir / fname),
            title="Đồ thị Vôn – Ampe I(U) của R₁ và R₂",
        )
        img_url = f"{asset_url_prefix}/{fname}"

    pairs = [
        ("Giá trị điện trở $R_1$", f"${fmt_tex(r1, 1)}\\text{{ }}\\Omega$", f"Từ đồ thị, $R_1 = U/I_1 = {fmt_tex(r1, 1)}\\text{{ }}\\Omega$."),
        ("Giá trị điện trở $R_2$", f"${fmt_tex(r2, 1)}\\text{{ }}\\Omega$", f"Từ đồ thị, $R_2 = U/I_2 = {fmt_tex(r2, 1)}\\text{{ }}\\Omega$."),
        ("Điện trở tương đương khi ghép nối tiếp $R_1\\text{ nt }R_2$", f"${fmt_tex(r_nt, 1)}\\text{{ }}\\Omega$", f"$R_{{\\text{{nt}}}} = R_1 + R_2 = {fmt_tex(r_nt, 1)}\\text{{ }}\\Omega$."),
        ("Điện trở tương đương khi ghép song song $R_1 // R_2$", f"${fmt_tex(r_ss, 2)}\\text{{ }}\\Omega$", f"$R_{{//}} = \\frac{{R_1 R_2}}{{R_1 + R_2}} = {fmt_tex(r_ss, 2)}\\text{{ }}\\Omega$."),
    ]
    distractors = [
        (f"${fmt_tex(r2 - r1, 1)}\\text{{ }}\\Omega$", "nhầm lấy hiệu hai điện trở thay vì tổng hoặc song song"),
        (f"${fmt_tex(r1 * r2, 1)}\\text{{ }}\\Omega$", "nhầm tích hai điện trở là điện trở tương đương"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Quan sát đồ thị đặc trưng Vôn – Ampe $I(U)$ dưới đây và ghép mỗi đại lượng ở cột trái với giá trị đúng ở cột phải.",
        pairs, distractors,
        image=img_url,
        image_caption="Đồ thị $I(U)$ của hai điện trở $R_1, R_2$." if img_url else None,
    )


def p3_dc_circuit_match(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    emf, r_int, r1, r2, r3 = rng.choice([(15.0, 1.0, 6.0, 6.0, 1.0), (24.0, 2.0, 12.0, 4.0, 3.0)])
    r12 = (r1 * r2) / (r1 + r2)
    rn = r3 + r12
    i_main = emf / (rn + r_int)
    u_ext = i_main * rn
    eff_pct = (rn / (rn + r_int)) * 100.0

    fname = f"dc-p3-ckt-{code}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="mixed_r3_r12",
            params={
                "source": f"E = {fmt_vn(emf, 0)} V, r = {fmt_vn(r_int, 0)} Ω",
                "R1": f"R₁ = {fmt_vn(r1, 0)} Ω",
                "R2": f"R₂ = {fmt_vn(r2, 0)} Ω",
                "R3": f"R₃ = {fmt_vn(r3, 0)} Ω",
            },
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    pairs = [
        ("Điện trở tương đương mạch ngoài $R_N$", f"${fmt_tex(rn, 1)}\\text{{ }}\\Omega$", f"$R_N = R_3 + \\frac{{R_1 R_2}}{{R_1 + R_2}} = {fmt_tex(rn, 1)}\\text{{ }}\\Omega$."),
        ("Cường độ dòng điện mạch chính $I$", f"${fmt_tex(i_main, 1)}\\text{{ A}}$", f"$I = \\frac{{\\mathscr{{E}}}}{{R_N + r}} = {fmt_tex(i_main, 1)}\\text{{ A}}$."),
        ("Hiệu điện thế mạch ngoài $U_N$", f"${fmt_tex(u_ext, 1)}\\text{{ V}}$", f"$U_N = I R_N = {fmt_tex(u_ext, 1)}\\text{{ V}}$."),
        ("Hiệu suất của nguồn điện $H$", f"${fmt_tex(eff_pct, 0)}\\%$", f"$H = \\frac{{R_N}}{{R_N + r}} = {fmt_tex(eff_pct, 0)}\\%$."),
    ]
    distractors = [
        (f"${fmt_tex(emf, 0)}\\text{{ V}}$", "là suất điện động nguồn, không phải hiệu điện thế mạch ngoài $U_N$"),
        (f"${fmt_tex(100.0 - eff_pct, 0)}\\%$", "là phần trăm năng lượng hao phí bên trong nguồn"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Quan sát sơ đồ mạch điện kín dưới đây và ghép mỗi đại lượng ở cột trái với giá trị đúng ở cột phải.",
        pairs, distractors,
        image=img_url,
        image_caption="Sơ đồ mạch điện kín $R_3\\text{ nt }(R_1 // R_2)$." if img_url else None,
    )


def p3_dc_appliances_table(
    rng: random.Random, code: str, item_id: str, exam_id: str, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    days = 30
    tbl = make_table(
        "Công suất định mức và thời gian sử dụng trung bình mỗi ngày của các thiết bị gia đình",
        ["Thiết bị", "Công suất ($\\text{W}$)", "Thời gian dùng/ngày ($\\text{giờ}$)"],
        [
            ["Bóng đèn LED", "$20$", "$5$"],
            ["Quạt điện", "$50$", "$6$"],
            ["Nồi cơm điện", "$600$", "$1$"],
            ["Máy điều hòa", "$1000$", "$4$"],
        ],
    )
    pairs = [
        (f"Điện năng tiêu thụ của $1$ bóng đèn LED trong ${days}$ ngày", "$3\\text{ kWh}$", "$A = 0{,}02 \\cdot 5 \\cdot 30 = 3\\text{ kWh}$."),
        (f"Điện năng tiêu thụ của $1$ quạt điện trong ${days}$ ngày", "$9\\text{ kWh}$", "$A = 0{,}05 \\cdot 6 \\cdot 30 = 9\\text{ kWh}$."),
        (f"Điện năng tiêu thụ của nồi cơm điện trong ${days}$ ngày", "$18\\text{ kWh}$", "$A = 0{,}6 \\cdot 1 \\cdot 30 = 18\\text{ kWh}$."),
        (f"Điện năng tiêu thụ của máy điều hòa trong ${days}$ ngày", "$120\\text{ kWh}$", "$A = 1{,}0 \\cdot 4 \\cdot 30 = 120\\text{ kWh}$."),
    ]
    distractors = [
        ("$30\\text{ kWh}$", "nhầm số ngày thành số kWh"),
        ("$60\\text{ kWh}$", "nhầm tính cho $15$ ngày thay vì $30$ ngày của điều hòa"),
    ]
    return build_part3_item(
        rng, code, item_id, exam_id, number,
        "Dựa vào bảng thông số thiết bị điện gia đình dưới đây, ghép mỗi thiết bị ở cột trái với điện năng tiêu thụ trong $30$ ngày ở cột phải.",
        pairs, distractors,
        tables=[tbl],
    )


# ===========================================================================
# PART 4: SHORT-ANSWER TEMPLATES (EASY -> HARD)
# ===========================================================================
def p4_dc_charge_current(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    i_val = rng.choice([0.5, 1.2, 1.5, 2.0, 2.5])
    t_min = rng.choice([2, 3, 4, 5])
    q_c = i_val * (t_min * 60.0)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Dòng điện không đổi có cường độ $I = {fmt_tex(i_val, 1)}\\text{{ A}}$ chạy qua một dây dẫn kim loại "
            f"trong khoảng thời gian ${t_min}$ phút. Tính điện lượng dịch chuyển qua tiết diện thẳng của dây dẫn theo đơn vị $\\text{{C}}$."
        ),
        correct_val=q_c,
        unit="C",
        decimals=0,
        explanation_vi=f"Đổi $t = {t_min} \\cdot 60 = {t_min * 60}\\text{{ s}}$. Điện lượng $\\Delta q = I t = {fmt_tex(i_val, 1)} \\cdot {t_min * 60} = {int(round(q_c))}\\text{{ C}}$.",
    )


def p4_dc_wire_resistance(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    rho = 1.7e-8
    l_m = rng.choice([50, 100, 150, 200])
    s_mm2 = rng.choice([1.7, 3.4])
    r_val = rho * (2.0 * l_m) / (s_mm2 * 1e-6)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một đoạn dây cáp đồng sợi đôi (gồm $2$ dây dẫn song song đi và về) có chiều dài kéo dây $\\ell = {l_m}\\text{{ m}}$, "
            f"tiết diện mỗi lõi dây là $S = {fmt_tex(s_mm2, 1)}\\text{{ mm}}^2$. Biết điện trở suất của đồng là "
            f"$\\rho = 1{{,}}7\\times 10^{{-8}}\\text{{ }}\\Omega\\cdot\\text{{m}}$, tính tổng điện trở của đoạn cáp sợi đôi này theo đơn vị $\\Omega$."
        ),
        correct_val=r_val,
        unit="$\\Omega$",
        decimals=2,
        explanation_vi=(
            f"Tổng chiều dài dây dẫn là $2\\ell = {2 * l_m}\\text{{ m}}$. "
            f"Điện trở: $R = \\rho\\frac{{2\\ell}}{{S}} = 1{{,}}7\\times 10^{{-8}} \\cdot \\frac{{{2 * l_m}}}{{{fmt_tex(s_mm2, 1)}\\times 10^{{-6}}}} = {fmt_tex(r_val, 2)}\\text{{ }}\\Omega$."
        ),
    )


def p4_dc_lamp_rx(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        (6.0, 3.0, 9.0),     # I=0.5A, Rx=6
        (6.0, 6.0, 12.0),    # I=1.0A, Rx=6
        (12.0, 6.0, 18.0),   # I=0.5A, Rx=12
        (110.0, 55.0, 220.0),# I=0.5A, Rx=220
        (12.0, 12.0, 24.0),  # I=1.0A, Rx=12
    ]
    u_r, p_r, u_src = rng.choice(cases)
    i_r = p_r / u_r
    rx = (u_src - u_r) / i_r

    fname = f"dc-p4-lamp-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="lamp_resistor",
            params={
                "source": f"U = {fmt_vn(u_src, 0)} V",
                "lamp": f"Đ ({fmt_vn(u_r, 0)}V-{fmt_vn(p_r, 0)}W)",
                "Rx": "Rₓ = ?",
            },
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Mắc nối tiếp một bóng đèn loại ${fmt_tex(u_r, 0)}\\text{{ V}} - {fmt_tex(p_r, 0)}\\text{{ W}}$ với một điện trở phụ $R_x$ "
            f"vào nguồn điện không đổi $U = {fmt_tex(u_src, 0)}\\text{{ V}}$ như sơ đồ hình vẽ. Tính giá trị điện trở $R_x$ (theo đơn vị $\\Omega$) "
            f"để bóng đèn sáng bình thường."
        ),
        correct_val=rx,
        unit="$\\Omega$",
        decimals=1,
        image=img_url,
        image_caption="Sơ đồ bóng đèn mắc nối tiếp điện trở phụ $R_x$." if img_url else None,
        explanation_vi=(
            f"Dòng điện định mức của đèn: $I_{{\\text{{đm}}}} = \\frac{{\\mathcal{{P}}_{{\\text{{đm}}}}}}{{U_{{\\text{{đm}}}}}} = {fmt_tex(i_r, 2)}\\text{{ A}}$.\n"
            f"Hiệu điện thế trên $R_x$: $U_x = U - U_{{\\text{{đm}}}} = {fmt_tex(u_src - u_r, 0)}\\text{{ V}}$, suy ra "
            f"$R_x = \\frac{{U_x}}{{I_{{\\text{{đm}}}}}} = {fmt_tex(rx, 1)}\\text{{ }}\\Omega$."
        ),
    )


def p4_dc_ohm_mixed_efficiency(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        (12.0, 1.0, 6.0, 3.0, 2.0),   # R12=2, RN=4, H=4/5=80%
        (15.0, 1.0, 6.0, 6.0, 1.0),   # R12=3, RN=4, H=80%
        (24.0, 2.0, 12.0, 4.0, 3.0),  # R12=3, RN=6, H=6/8=75%
        (20.0, 1.0, 12.0, 4.0, 6.0),  # R12=3, RN=9, H=9/10=90%
    ]
    emf, r_int, r1, r2, r3 = rng.choice(cases)
    r12 = (r1 * r2) / (r1 + r2)
    rn = r3 + r12
    eff_pct = (rn / (rn + r_int)) * 100.0

    fname = f"dc-p4-mix-{number}-{rng.randint(100, 999)}.svg"
    img_url = None
    if asset_dir is not None:
        plot_dc_circuit(
            variant="mixed_r3_r12",
            params={
                "source": f"E = {fmt_vn(emf, 0)} V, r = {fmt_vn(r_int, 0)} Ω",
                "R1": f"R₁ = {fmt_vn(r1, 0)} Ω",
                "R2": f"R₂ = {fmt_vn(r2, 0)} Ω",
                "R3": f"R₃ = {fmt_vn(r3, 0)} Ω",
            },
            out_path=str(asset_dir / fname),
        )
        img_url = f"{asset_url_prefix}/{fname}"

    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Cho mạch điện kín như hình vẽ: nguồn có suất điện động $\\mathscr{{E}} = {fmt_tex(emf, 0)}\\text{{ V}}$, "
            f"điện trở trong $r = {fmt_tex(r_int, 0)}\\text{{ }}\\Omega$; các điện trở mạch ngoài $R_1 = {fmt_tex(r1, 0)}\\text{{ }}\\Omega$, "
            f"$R_2 = {fmt_tex(r2, 0)}\\text{{ }}\\Omega$, $R_3 = {fmt_tex(r3, 0)}\\text{{ }}\\Omega$. "
            f"Tính hiệu suất của nguồn điện theo đơn vị phần trăm ($\\%$)."
        ),
        correct_val=eff_pct,
        unit="%",
        decimals=1,
        image=img_url,
        image_caption="Sơ đồ mạch kín $R_3\\text{ nt }(R_1 // R_2)$." if img_url else None,
        explanation_vi=(
            f"Điện trở mạch ngoài: $R_N = R_3 + \\frac{{R_1 R_2}}{{R_1 + R_2}} = {fmt_tex(r3, 0)} + {fmt_tex(r12, 1)} = {fmt_tex(rn, 1)}\\text{{ }}\\Omega$.\n"
            f"Hiệu suất nguồn: $H = \\frac{{R_N}}{{R_N + r}} \\cdot 100\\% = \\frac{{{fmt_tex(rn, 1)}}}{{{fmt_tex(rn + r_int, 1)}}} \\cdot 100\\% = {fmt_tex(eff_pct, 1)}\\%$."
        ),
    )


def p4_dc_electric_bill(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    p_ac = rng.choice([800, 1000, 1200])  # W
    h_ac = rng.choice([4, 5])
    p_other = rng.choice([200, 400])  # W
    h_other = 5
    days = 30
    price = 2500  # VND/kWh
    e_kwh = ((p_ac * h_ac + p_other * h_other) / 1000.0) * days
    cost_k = (e_kwh * price) / 1000.0  # thousand VND
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một hộ gia đình sử dụng mỗi ngày $1$ máy điều hòa công suất ${p_ac}\\text{{ W}}$ trong ${h_ac}$ giờ "
            f"và hệ thống đèn – quạt tổng công suất ${p_other}\\text{{ W}}$ trong ${h_other}$ giờ. "
            f"Biết đơn giá điện bình quân là ${fmt_int_tex(price)}\\text{{ đồng/kWh}}$, tính tiền điện gia đình phải trả trong "
            f"$1$ tháng (${days}$ ngày) theo đơn vị nghìn đồng."
        ),
        correct_val=cost_k,
        unit="nghìn đồng",
        decimals=1,
        explanation_vi=(
            f"Điện năng tiêu thụ mỗi ngày: $A_1 = {fmt_tex(p_ac / 1000.0, 2)}\\cdot {h_ac} + {fmt_tex(p_other / 1000.0, 2)}\\cdot {h_other} = {fmt_tex(e_kwh / days, 2)}\\text{{ kWh}}$.\n"
            f"Trong ${days}$ ngày: $A = {fmt_tex(e_kwh, 1)}\\text{{ kWh}}$. Tiền điện: $T = {fmt_tex(e_kwh, 1)} \\cdot 2{{,}}5 = {fmt_tex(cost_k, 1)}$ nghìn đồng."
        ),
    )


def p4_dc_usb_charging(
    rng: random.Random, index: int, number: int,
    asset_dir: Optional[Path] = None, asset_url_prefix: str = "/exams/vat-ly/assets",
) -> Dict[str, Any]:
    cases = [
        (5000, 3.6, 15.0, 0.80),   # E=18Wh, P_eff=12W -> t=1.5 h
        (4000, 3.75, 20.0, 0.75),  # E=15Wh, P_eff=15W -> t=1.0 h
        (6000, 3.6, 18.0, 0.75),   # E=21.6Wh, P_eff=13.5W -> t=1.6 h
        (10000, 3.6, 20.0, 0.75),  # E=36Wh, P_eff=15W -> t=2.4 h
    ]
    q_mah, u_bat, p_usb, eff = rng.choice(cases)
    e_wh = (q_mah / 1000.0) * u_bat
    t_h = e_wh / (p_usb * eff)
    return build_part4_blank(
        index=index, number=number,
        prompt=(
            f"Một viên pin dự phòng có dung lượng ${fmt_int_tex(q_mah)}\\text{{ mAh}}$ hoạt động ở điện áp danh định "
            f"$U = {fmt_tex(u_bat, 2)}\\text{{ V}}$ được sạc từ mức $0\\%$ bằng củ sạc USB Adapter công suất "
            f"$\\mathcal{{P}} = {fmt_tex(p_usb, 0)}\\text{{ W}}$. Biết hiệu suất chuyển hóa năng lượng của quá trình sạc là "
            f"$H = {int(eff * 100)}\\%$, tính thời gian cần thiết để sạc đầy pin theo đơn vị giờ."
        ),
        correct_val=t_h,
        unit="giờ",
        decimals=2,
        explanation_vi=(
            f"Năng lượng pin tích trữ được: $E = U Q = {fmt_tex(u_bat, 2)} \\cdot {fmt_tex(q_mah / 1000.0, 1)} = {fmt_tex(e_wh, 1)}\\text{{ Wh}}$.\n"
            f"Công suất nạp hữu ích: $\\mathcal{{P}}_i = H \\mathcal{{P}} = {fmt_tex(eff, 2)} \\cdot {fmt_tex(p_usb, 0)} = {fmt_tex(p_usb * eff, 1)}\\text{{ W}}$.\n"
            f"Thời gian sạc: $t = \\frac{{E}}{{\\mathcal{{P}}_i}} = \\frac{{{fmt_tex(e_wh, 1)}}}{{{fmt_tex(p_usb * eff, 1)}}} = {fmt_tex(t_h, 2)}\\text{{ giờ}}$."
        ),
    )


PART1_TEMPLATES = [
    ("dc_p1_vi_graph", p1_vi_characteristic),
    ("dc_p1_lamp_rx", p1_lamp_and_auxiliary_resistor),
    ("dc_p1_ohm_mixed", p1_ohm_mixed_circuit),
    ("dc_p1_switches_k1k2", p1_switches_k1_k2),
    ("dc_p1_wire_drift", p1_wire_resistance_drift),
    ("dc_p1_bill_usb", p1_electric_bill_and_usb),
]

PART3_TEMPLATES = [
    ("dc_p3_formulas", p3_dc_formulas),
    ("dc_p3_vi_match", p3_dc_vi_graph_match),
    ("dc_p3_circuit_match", p3_dc_circuit_match),
    ("dc_p3_appliances", p3_dc_appliances_table),
]

PART4_TEMPLATES = [
    ("dc_p4_charge_current", p4_dc_charge_current),
    ("dc_p4_wire_resistance", p4_dc_wire_resistance),
    ("dc_p4_lamp_rx", p4_dc_lamp_rx),
    ("dc_p4_ohm_eff", p4_dc_ohm_mixed_efficiency),
    ("dc_p4_electric_bill", p4_dc_electric_bill),
    ("dc_p4_usb_charging", p4_dc_usb_charging),
]
