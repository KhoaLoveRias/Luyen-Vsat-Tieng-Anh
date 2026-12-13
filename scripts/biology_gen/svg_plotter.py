"""Pure-XML SVG plotter for V-SAT Biology diagrams (12 specialized physiological, genetic, and ecological charts)."""

from __future__ import annotations

import math
import xml.sax.saxutils as saxutils
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

from .utils import fmt_vn

FONT_SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

PALETTE = {
    "bg": "#FFFFFF",
    "ink": "#0F172A",
    "muted": "#475569",
    "grid": "#CBD5E1",
    "grid_light": "#E2E8F0",
    "surface": "#F8FAFC",
    "emerald": "#059669",
    "emerald_soft": "#D1FAE5",
    "teal": "#0F766E",
    "teal_soft": "#CCFBF1",
    "blue": "#2563EB",
    "blue_soft": "#DBEAFE",
    "amber": "#D97706",
    "amber_soft": "#FEF3C7",
    "red": "#DC2626",
    "red_soft": "#FEE2E2",
    "purple": "#7C3AED",
    "purple_soft": "#EDE9FE",
}


def _esc(text: object) -> str:
    return saxutils.escape(str(text))


def _save_svg(svg_content: str, out_path: Optional[Path]) -> str:
    if out_path is not None:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(svg_content, encoding="utf-8")
    return svg_content


def _svg_wrapper(
    width: int,
    height: int,
    aria_label: str,
    body: str,
    extra_defs: str = "",
) -> str:
    defs = (
        "  <defs>\n"
        '    <marker id="arr-ink" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["ink"]}"/>\n'
        "    </marker>\n"
        '    <marker id="arr-emerald" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["emerald"]}"/>\n'
        "    </marker>\n"
        '    <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["red"]}"/>\n'
        "    </marker>\n"
        '    <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["amber"]}"/>\n'
        "    </marker>\n"
        '    <pattern id="hatch-red" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">\n'
        f'      <rect width="6" height="6" fill="#FFFFFF"/>\n'
        f'      <line x1="0" y1="0" x2="0" y2="6" stroke="{PALETTE["red"]}" stroke-width="2.2"/>\n'
        "    </pattern>\n"
        f"{extra_defs}"
        "  </defs>\n"
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" role="img" aria-label="{_esc(aria_label)}">\n'
        f'  <rect width="{width}" height="{height}" fill="{PALETTE["bg"]}" rx="8"/>\n'
        f"{defs}"
        f"{body}\n"
        "</svg>\n"
    )


def _text(
    x: float,
    y: float,
    txt: str,
    size: int = 12,
    fill: str = PALETTE["ink"],
    anchor: str = "middle",
    weight: str = "600",
    italic: bool = False,
) -> str:
    style = f"font-family:{FONT_SANS};font-size:{size}px;font-weight:{weight};"
    if italic:
        style += "font-style:italic;"
    return f'  <text x="{x:.1f}" y="{y:.1f}" fill="{fill}" text-anchor="{anchor}" style="{style}">{_esc(txt)}</text>'


# ===========================================================================
# 1. Photosynthesis vs CO2 Concentration (C3 & C4)
# ===========================================================================
def plot_photosynthesis_co2(
    title: str = "Cường độ quang hợp theo nồng độ CO₂ ở thực vật C₃ và C₄",
    c3_comp: float = 50.0,
    c3_sat: float = 800.0,
    c3_max: float = 28.0,
    c4_comp: float = 5.0,
    c4_sat: float = 400.0,
    c4_max: float = 40.0,
    dark_resp: float = -4.0,
    out_path: Optional[Path] = None,
) -> str:
    """Plot net CO2 assimilation rate vs CO2 concentration (ppm) for C3 and C4 plants."""
    w, h = 600, 340
    ml, mr, mt, mb = 68, 28, 42, 54
    pw, ph = w - ml - mr, h - mt - mb
    x_max = 1000.0
    y_min, y_max = -10.0, 50.0

    def x_map(co2: float) -> float:
        return ml + (co2 / x_max) * pw

    def y_map(rate: float) -> float:
        return mt + (y_max - rate) / (y_max - y_min) * ph

    def curve_rate(co2: float, comp: float, sat: float, r_max: float) -> float:
        if co2 <= 0:
            return dark_resp
        # Smooth Michaelis-like saturation passing exactly through (comp, 0) and approaching r_max at sat
        k = (sat - comp) * 0.28
        raw = dark_resp + (r_max - dark_resp) * (co2 / (co2 + k))
        # Adjust at compensation point cleanly using shifted hyperbola
        scale = (r_max - dark_resp) * (comp + k) / max(comp, 1e-6)
        val = dark_resp + (r_max - dark_resp) * (1.0 - math.exp(-3.2 * (co2 / sat)))
        # Ensure exact zero at comp by piecewise scaling below/above comp
        if co2 <= comp:
            return dark_resp * (1.0 - co2 / max(comp, 1e-6))
        t = (co2 - comp) / max(sat - comp, 1.0)
        if t >= 1.0:
            return r_max
        return r_max * (1.0 - math.exp(-3.6 * t)) / (1.0 - math.exp(-3.6))

    parts: List[str] = [
        _text(w / 2, 24, title, size=14, weight="700"),
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>',
    ]

    # Grid & Y ticks
    for yv in (-10, 0, 10, 20, 30, 40, 50):
        yy = y_map(yv)
        stroke = PALETTE["ink"] if yv == 0 else PALETTE["grid_light"]
        sw = "1.3" if yv == 0 else "1"
        dash = "" if yv == 0 else ""
        if -10 < yv < 50:
            parts.append(f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" stroke="{stroke}" stroke-width="{sw}"{dash}/>')
        parts.append(f'  <line x1="{ml - 5}" y1="{yy:.1f}" x2="{ml}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(ml - 10, yy + 4, str(yv), size=11, anchor="end", fill=PALETTE["muted"]))

    # X ticks
    for xv in (0, 200, 400, 600, 800, 1000):
        xx = x_map(xv)
        if 0 < xv < 1000:
            parts.append(f'  <line x1="{xx:.1f}" y1="{mt}" x2="{xx:.1f}" y2="{mt + ph}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(f'  <line x1="{xx:.1f}" y1="{mt + ph}" x2="{xx:.1f}" y2="{mt + ph + 5}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(xx, mt + ph + 19, str(xv), size=11, fill=PALETTE["muted"]))

    parts.append(_text(ml + pw / 2, h - 10, "Nồng độ CO₂ (ppm)", size=12, weight="700"))
    parts.append(
        f'  <text x="20" y="{mt + ph / 2:.1f}" fill="{PALETTE["ink"]}" text-anchor="middle" '
        f'transform="rotate(-90 20 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:12px;font-weight:700;">Cường độ quang hợp (mg CO₂/dm²·h)</text>'
    )

    # Curves
    c4_pts = []
    c3_pts = []
    for i in range(61):
        co2 = x_max * i / 60.0
        c4_pts.append(f"{x_map(co2):.1f},{y_map(curve_rate(co2, c4_comp, c4_sat, c4_max)):.1f}")
        c3_pts.append(f"{x_map(co2):.1f},{y_map(curve_rate(co2, c3_comp, c3_sat, c3_max)):.1f}")

    parts.append(f'  <polyline points="{" ".join(c4_pts)}" fill="none" stroke="{PALETTE["emerald"]}" stroke-width="2.6"/>')
    parts.append(f'  <polyline points="{" ".join(c3_pts)}" fill="none" stroke="{PALETTE["blue"]}" stroke-width="2.6"/>')

    # Markers for compensation and saturation points
    y0 = y_map(0.0)
    # C4 comp & sat
    parts.append(f'  <circle cx="{x_map(c4_comp):.1f}" cy="{y0:.1f}" r="4" fill="{PALETTE["emerald"]}"/>')
    parts.append(_text(x_map(c4_comp) + 38, y0 + 16, f"Điểm bù C₄ ({int(c4_comp)})", size=10, fill=PALETTE["emerald"], weight="700"))
    parts.append(f'  <line x1="{x_map(c4_sat):.1f}" y1="{y_map(c4_max):.1f}" x2="{x_map(c4_sat):.1f}" y2="{y0:.1f}" stroke="{PALETTE["emerald"]}" stroke-width="1.2" stroke-dasharray="4,3"/>')
    parts.append(f'  <circle cx="{x_map(c4_sat):.1f}" cy="{y_map(c4_max):.1f}" r="4.5" fill="{PALETTE["emerald"]}"/>')
    parts.append(_text(x_map(c4_sat) + 6, y_map(c4_max) - 10, f"Bão hòa C₄ ({int(c4_sat)} ppm)", size=10, fill=PALETTE["emerald"], weight="700"))

    # C3 comp & sat
    parts.append(f'  <circle cx="{x_map(c3_comp):.1f}" cy="{y0:.1f}" r="4" fill="{PALETTE["blue"]}"/>')
    parts.append(_text(x_map(c3_comp) + 52, y0 - 10, f"Điểm bù C₃ ({int(c3_comp)})", size=10, fill=PALETTE["blue"], weight="700"))
    parts.append(f'  <line x1="{x_map(c3_sat):.1f}" y1="{y_map(c3_max):.1f}" x2="{x_map(c3_sat):.1f}" y2="{y0:.1f}" stroke="{PALETTE["blue"]}" stroke-width="1.2" stroke-dasharray="4,3"/>')
    parts.append(f'  <circle cx="{x_map(c3_sat):.1f}" cy="{y_map(c3_max):.1f}" r="4.5" fill="{PALETTE["blue"]}"/>')
    parts.append(_text(x_map(c3_sat) - 10, y_map(c3_max) - 10, f"Bão hòa C₃ ({int(c3_sat)} ppm)", size=10, fill=PALETTE["blue"], weight="700"))

    # Legend box
    lx, ly = ml + pw - 145, mt + 10
    parts.append(f'  <rect x="{lx}" y="{ly}" width="135" height="46" rx="6" fill="#FFFFFF" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
    parts.append(f'  <line x1="{lx + 10}" y1="{ly + 16}" x2="{lx + 32}" y2="{ly + 16}" stroke="{PALETTE["emerald"]}" stroke-width="2.6"/>')
    parts.append(_text(lx + 40, ly + 20, "Thực vật C₄", size=11, anchor="start", weight="700", fill=PALETTE["emerald"]))
    parts.append(f'  <line x1="{lx + 10}" y1="{ly + 34}" x2="{lx + 32}" y2="{ly + 34}" stroke="{PALETTE["blue"]}" stroke-width="2.6"/>')
    parts.append(_text(lx + 40, ly + 38, "Thực vật C₃", size=11, anchor="start", weight="700", fill=PALETTE["blue"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 2. Cell Cycle Relative DNA Content (G1, S, G2, M)
# ===========================================================================
def plot_cell_cycle_dna(
    title: str = "Biến đổi hàm lượng DNA nhân qua các pha của chu kì tế bào",
    phases: Sequence[Tuple[str, float, str]] = (
        ("G₁", 6.0, "#DBEAFE"),
        ("S", 12.0, "#D1FAE5"),
        ("G₂", 16.0, "#FEF3C7"),
        ("M", 18.0, "#FEE2E2"),
    ),
    base_c: float = 2.0,
    out_path: Optional[Path] = None,
) -> str:
    """Plot relative DNA content (2C -> 4C -> 2C) across G1, S, G2, and M phases."""
    w, h = 600, 320
    ml, mr, mt, mb = 68, 28, 42, 54
    pw, ph = w - ml - mr, h - mt - mb
    t_max = phases[-1][1]
    y_max = base_c * 2.5

    def x_map(t: float) -> float:
        return ml + (t / t_max) * pw

    def y_map(c_val: float) -> float:
        return mt + (1.0 - c_val / y_max) * ph

    parts: List[str] = [
        _text(w / 2, 24, title, size=14, weight="700"),
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>',
    ]

    # Phase shaded bands
    t_prev = 0.0
    t_bounds: Dict[str, Tuple[float, float]] = {}
    for name, t_end, fill_col in phases:
        t_bounds[name] = (t_prev, t_end)
        x0, x1 = x_map(t_prev), x_map(t_end)
        parts.append(f'  <rect x="{x0:.1f}" y="{mt}" width="{x1 - x0:.1f}" height="{ph}" fill="{fill_col}" opacity="0.55"/>')
        if t_end < t_max:
            parts.append(f'  <line x1="{x1:.1f}" y1="{mt}" x2="{x1:.1f}" y2="{mt + ph}" stroke="{PALETTE["grid"]}" stroke-width="1.2" stroke-dasharray="4,3"/>')
        parts.append(_text((x0 + x1) / 2, mt + 18, f"Pha {name}", size=12, weight="700", fill=PALETTE["ink"]))
        t_prev = t_end

    # Y gridlines (1C, 2C, 3C, 4C)
    for mult in (1, 2, 3, 4):
        cv = mult * (base_c / 2.0)
        yy = y_map(cv)
        parts.append(f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(f'  <line x1="{ml - 5}" y1="{yy:.1f}" x2="{ml}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(ml - 10, yy + 4, f"{mult}C", size=11, anchor="end", fill=PALETTE["muted"]))

    # X ticks
    tick_step = max(2, int(round(t_max / 6.0)))
    for tv in range(0, int(t_max) + 1, tick_step):
        xx = x_map(tv)
        parts.append(f'  <line x1="{xx:.1f}" y1="{mt + ph}" x2="{xx:.1f}" y2="{mt + ph + 5}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(xx, mt + ph + 19, str(tv), size=11, fill=PALETTE["muted"]))

    parts.append(_text(ml + pw / 2, h - 10, "Thời gian chu kì tế bào (giờ)", size=12, weight="700"))
    parts.append(
        f'  <text x="20" y="{mt + ph / 2:.1f}" fill="{PALETTE["ink"]}" text-anchor="middle" '
        f'transform="rotate(-90 20 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:12px;font-weight:700;">Hàm lượng DNA tương đối</text>'
    )

    # DNA Curve: G1 flat at base_c, S rises linearly to 2*base_c, G2 flat at 2*base_c, M drops in telophase
    g1_0, g1_1 = t_bounds[phases[0][0]]
    s_0, s_1 = t_bounds[phases[1][0]]
    g2_0, g2_1 = t_bounds[phases[2][0]]
    m_0, m_1 = t_bounds[phases[3][0]]
    m_drop_start = m_0 + (m_1 - m_0) * 0.65
    m_drop_end = m_0 + (m_1 - m_0) * 0.85

    coords = [
        (g1_0, base_c),
        (g1_1, base_c),
        (s_1, 2.0 * base_c),
        (g2_1, 2.0 * base_c),
        (m_drop_start, 2.0 * base_c),
        (m_drop_end, base_c),
        (m_1, base_c),
    ]
    pts = " ".join(f"{x_map(tx):.1f},{y_map(cy):.1f}" for tx, cy in coords)
    parts.append(f'  <polyline points="{pts}" fill="none" stroke="{PALETTE["emerald"]}" stroke-width="3" stroke-linejoin="round"/>')
    for tx, cy in coords[1:-1]:
        parts.append(f'  <circle cx="{x_map(tx):.1f}" cy="{y_map(cy):.1f}" r="3.5" fill="{PALETTE["emerald"]}"/>')

    parts.append(_text(x_map((g1_0 + g1_1) / 2), y_map(base_c) - 10, "2n đơn (2C)", size=10, fill=PALETTE["blue"], weight="700"))
    parts.append(_text(x_map((g2_0 + g2_1) / 2), y_map(2.0 * base_c) - 10, "2n kép (4C)", size=10, fill=PALETTE["amber"], weight="700"))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 3. Gel Electrophoresis (mRNA & Protein for WT + Mutants M1, M2, M3)
# ===========================================================================
def plot_gel_electrophoresis(
    title: str = "Bản điện di gel mRNA và protein của chủng đối chứng (ĐC) và các chủng đột biến",
    lanes: Sequence[str] = ("ĐC", "M₁", "M₂", "M₃"),
    mrna_bands: Sequence[Tuple[str, float, str]] = (
        ("ĐC", 0.48, "1,5 kb"),
        ("M₁", 0.48, "1,5 kb"),
        ("M₂", 0.62, "1,1 kb"),
        ("M₃", 0.48, "1,5 kb"),
    ),
    protein_bands: Sequence[Tuple[str, Optional[float], str]] = (
        ("ĐC", 0.46, "52 kDa"),
        ("M₁", 0.68, "34 kDa"),
        ("M₂", 0.68, "34 kDa"),
        ("M₃", None, "Không có"),
    ),
    out_path: Optional[Path] = None,
) -> str:
    """Plot side-by-side mRNA and protein electrophoresis gels for WT (ĐC) and mutants."""
    w, h = 620, 330
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    def draw_gel(
        gx: int,
        gy: int,
        gw: int,
        gh: int,
        panel_title: str,
        bands: Sequence[Tuple[str, Optional[float], str]],
        band_color: str,
        size_labels: Sequence[Tuple[float, str]],
    ) -> None:
        parts.append(_text(gx + gw / 2, gy - 10, panel_title, size=13, weight="700", fill=PALETTE["ink"]))
        parts.append(f'  <rect x="{gx}" y="{gy}" width="{gw}" height="{gh}" rx="6" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>')
        # Polarity markers (-) top, (+) bottom
        parts.append(_text(gx + gw - 12, gy + 18, "(−)", size=11, weight="700", fill=PALETTE["red"]))
        parts.append(_text(gx + gw - 12, gy + gh - 8, "(+)", size=11, weight="700", fill=PALETTE["blue"]))

        # Size ladder guide
        for frac, lbl in size_labels:
            yy = gy + 38 + frac * (gh - 62)
            parts.append(f'  <line x1="{gx + 8}" y1="{yy:.1f}" x2="{gx + gw - 26}" y2="{yy:.1f}" stroke="{PALETTE["grid_light"]}" stroke-width="1" stroke-dasharray="3,3"/>')
            parts.append(_text(gx + gw - 6, yy + 3, lbl, size=9, anchor="end", fill=PALETTE["muted"]))

        n_lanes = len(lanes)
        lane_w = (gw - 46) / max(n_lanes, 1)
        band_map = {name: (pos, lbl) for name, pos, lbl in bands}

        for idx, lane in enumerate(lanes):
            cx = gx + 14 + (idx + 0.5) * lane_w
            # Well
            parts.append(f'  <rect x="{cx - 14:.1f}" y="{gy + 12}" width="28" height="8" rx="1.5" fill="#CBD5E1" stroke="{PALETTE["ink"]}" stroke-width="1"/>')
            parts.append(_text(cx, gy + gh + 18, lane, size=12, weight="700", fill=PALETTE["ink"]))

            pos, lbl = band_map.get(lane, (None, ""))
            if pos is not None:
                by = gy + 38 + pos * (gh - 62)
                parts.append(f'  <rect x="{cx - 15:.1f}" y="{by - 3:.1f}" width="30" height="6" rx="2" fill="{band_color}"/>')
                parts.append(_text(cx, by - 7, lbl, size=9, fill=PALETTE["ink"], weight="700"))
            else:
                parts.append(_text(cx, gy + gh / 2 + 10, "∅", size=14, fill=PALETTE["muted"], weight="700"))

    draw_gel(
        gx=28,
        gy=66,
        gw=270,
        gh=220,
        panel_title="A. Điện di mRNA (Northern blot)",
        bands=mrna_bands,
        band_color=PALETTE["blue"],
        size_labels=[(0.25, "2,0 kb"), (0.48, "1,5 kb"), (0.72, "1,0 kb")],
    )
    draw_gel(
        gx=322,
        gy=66,
        gw=270,
        gh=220,
        panel_title="B. Điện di protein (Western blot)",
        bands=protein_bands,
        band_color=PALETTE["emerald"],
        size_labels=[(0.25, "70 kDa"), (0.46, "52 kDa"), (0.72, "30 kDa")],
    )
    parts.append(_text(w / 2, h - 8, "Chiều di chuyển từ cực âm (−) về cực dương (+); kích thước nhỏ di chuyển nhanh hơn", size=11, fill=PALETTE["muted"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 4. Metabolic Pathway with Enzyme Catalysis
# ===========================================================================
def plot_metabolic_pathway(
    title: str = "Chuỗi chuyển hóa sinh tổng hợp sắc tố quy định màu hoa",
    substrates: Sequence[Tuple[str, str]] = (
        ("Tiền chất không màu", "#F1F5F9"),
        ("Chất trung gian (trắng)", "#E2E8F0"),
        ("Sắc tố đỏ (tính trạng trội)", "#FEE2E2"),
    ),
    steps: Sequence[Tuple[str, str, bool]] = (
        ("Gene A", "Enzyme A", True),
        ("Gene B", "Enzyme B", True),
    ),
    footnote: str = "Kiểu gene A-B- tổng hợp đủ Enzyme A và B → hoa đỏ; aa-- hoặc --bb → hoa trắng",
    out_path: Optional[Path] = None,
) -> str:
    """Plot a biochemical metabolic pathway catalyzed by sequential gene-encoded enzymes."""
    w, h = 620, 220
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    n_nodes = len(substrates)
    box_w, box_h = 138, 62
    gap = (w - 48 - n_nodes * box_w) / max(n_nodes - 1, 1)
    y_box = 82

    for i, (label, bg_col) in enumerate(substrates):
        bx = 24 + i * (box_w + gap)
        stroke = PALETTE["red"] if i == n_nodes - 1 else PALETTE["ink"]
        parts.append(f'  <rect x="{bx:.1f}" y="{y_box}" width="{box_w}" height="{box_h}" rx="10" fill="{bg_col}" stroke="{stroke}" stroke-width="1.6"/>')
        words = label.split()
        if len(words) <= 3:
            parts.append(_text(bx + box_w / 2, y_box + 35, label, size=11, weight="700"))
        else:
            mid = len(words) // 2
            parts.append(_text(bx + box_w / 2, y_box + 26, " ".join(words[:mid]), size=11, weight="700"))
            parts.append(_text(bx + box_w / 2, y_box + 44, " ".join(words[mid:]), size=11, weight="700"))

        if i < len(steps):
            gene_lbl, enz_lbl, active = steps[i]
            ax1 = bx + box_w + 4
            ax2 = bx + box_w + gap - 6
            am = (ax1 + ax2) / 2
            ay = y_box + box_h / 2
            col = PALETTE["emerald"] if active else PALETTE["red"]
            mark = "arr-emerald" if active else "arr-red"
            parts.append(f'  <line x1="{ax1:.1f}" y1="{ay:.1f}" x2="{ax2:.1f}" y2="{ay:.1f}" stroke="{col}" stroke-width="2.4" marker-end="url(#{mark})"/>')
            parts.append(_text(am, ay - 24, gene_lbl, size=11, weight="700", fill=PALETTE["blue"]))
            parts.append(_text(am, ay - 10, enz_lbl, size=11, weight="600", fill=col))
            if not active:
                parts.append(_text(am, ay + 18, "Bị ức chế (✕)", size=10, weight="700", fill=PALETTE["red"]))

    parts.append(f'  <rect x="24" y="168" width="{w - 48}" height="34" rx="6" fill="{PALETTE["surface"]}" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
    parts.append(_text(w / 2, 189, footnote, size=11, weight="600", fill=PALETTE["muted"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 5. Eukaryotic Gene Structure (Promoter, Exon/Intron, Terminator)
# ===========================================================================
def plot_gene_structure(
    title: str = "Cấu trúc điển hình của một gene phân mảnh ở sinh vật nhân thực",
    segments: Sequence[Tuple[str, str, str]] = (
        ("Vùng điều hòa", "Promoter", "#DBEAFE"),
        ("Exon 1", "Mã hóa", "#D1FAE5"),
        ("Intron 1", "Không mã hóa", "#FEF3C7"),
        ("Exon 2", "Mã hóa", "#D1FAE5"),
        ("Intron 2", "Không mã hóa", "#FEF3C7"),
        ("Exon 3", "Mã hóa", "#D1FAE5"),
        ("Vùng kết thúc", "Terminator", "#EDE9FE"),
    ),
    out_path: Optional[Path] = None,
) -> str:
    """Plot a eukaryotic split gene showing 3'->5' template strand, Exon/Intron blocks, and +1 site."""
    w, h = 640, 230
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    x_start, x_end = 52, w - 52
    y_top, y_bot = 82, 126
    total_w = x_end - x_start

    # Strand labels & backbone lines
    parts.append(_text(30, y_top + 4, "3'", size=12, weight="700", fill=PALETTE["blue"]))
    parts.append(_text(w - 30, y_top + 4, "5'", size=12, weight="700", fill=PALETTE["blue"]))
    parts.append(_text(30, y_bot + 4, "5'", size=12, weight="700", fill=PALETTE["muted"]))
    parts.append(_text(w - 30, y_bot + 4, "3'", size=12, weight="700", fill=PALETTE["muted"]))
    parts.append(f'  <line x1="{x_start}" y1="{y_top}" x2="{x_end}" y2="{y_top}" stroke="{PALETTE["blue"]}" stroke-width="2.2"/>')
    parts.append(f'  <line x1="{x_start}" y1="{y_bot}" x2="{x_end}" y2="{y_bot}" stroke="{PALETTE["muted"]}" stroke-width="1.8"/>')

    # Assign proportional widths (regulatory=1.2, exon=1.0, intron=0.75, terminator=1.1)
    weights = []
    for name, _, _ in segments:
        if "điều hòa" in name.lower():
            weights.append(1.25)
        elif "kết thúc" in name.lower():
            weights.append(1.15)
        elif "intron" in name.lower():
            weights.append(0.75)
        else:
            weights.append(1.0)
    w_sum = sum(weights)

    cur_x = float(x_start)
    coding_start_x = None
    coding_end_x = None
    for idx, ((name, sub, bg_col), wt) in enumerate(zip(segments, weights)):
        sw = (wt / w_sum) * total_w
        parts.append(
            f'  <rect x="{cur_x:.1f}" y="{y_top - 4}" width="{sw:.1f}" height="{y_bot - y_top + 8}" '
            f'rx="4" fill="{bg_col}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>'
        )
        cx = cur_x + sw / 2
        parts.append(_text(cx, y_top + 20, name, size=10, weight="700", fill=PALETTE["ink"]))
        parts.append(_text(cx, y_top + 35, sub, size=9, weight="600", fill=PALETTE["muted"]))
        if idx == 1:
            coding_start_x = cur_x
        if idx == len(segments) - 2:
            coding_end_x = cur_x + sw
        cur_x += sw

    # +1 Transcription start site arrow
    if coding_start_x is not None:
        parts.append(
            f'  <path d="M {coding_start_x:.1f} {y_top - 4} L {coding_start_x:.1f} {y_top - 26} L {coding_start_x + 36:.1f} {y_top - 26}" '
            f'fill="none" stroke="{PALETTE["emerald"]}" stroke-width="2" marker-end="url(#arr-emerald)"/>'
        )
        parts.append(_text(coding_start_x + 42, y_top - 22, "+1 (Khởi đầu phiên mã)", size=10, anchor="start", weight="700", fill=PALETTE["emerald"]))

    # Bracket for Vùng mã hóa
    if coding_start_x is not None and coding_end_x is not None:
        yb = y_bot + 24
        parts.append(f'  <path d="M {coding_start_x:.1f} {yb - 6} L {coding_start_x:.1f} {yb} L {coding_end_x:.1f} {yb} L {coding_end_x:.1f} {yb - 6}" fill="none" stroke="{PALETTE["emerald"]}" stroke-width="1.6"/>')
        parts.append(_text((coding_start_x + coding_end_x) / 2, yb + 15, "Vùng mã hóa (Exon + Intron xen kẽ)", size=11, weight="700", fill=PALETTE["emerald"]))

    parts.append(_text(w / 2, h - 14, "Mạch trên (3' → 5') làm khuôn phiên mã tạo tiền mRNA; sau đó cắt bỏ Intron, nối Exon thành mRNA trưởng thành", size=10, fill=PALETTE["muted"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 6. Three-Generation Pedigree (15 individuals, Diseases P & Q)
# ===========================================================================
def plot_pedigree(
    title: str = "Sơ đồ phả hệ 3 thế hệ khảo sát hai bệnh di truyền P và Q",
    phenotypes: Optional[Dict[str, str]] = None,
    out_path: Optional[Path] = None,
) -> str:
    """Plot a 3-generation pedigree with individuals 1..15, sexes, marriage lines, and disease states.

    phenotypes maps label ('I1'..'III15' or '1'..'15') to:
      'normal' | 'p' (solid dark) | 'q' (red hatch) | 'pq' (amber half/both)
    """
    default_pheno = {
        "1": "normal",
        "2": "p",
        "3": "normal",
        "4": "q",
        "5": "normal",
        "6": "normal",
        "7": "normal",
        "8": "normal",
        "9": "p",
        "10": "normal",
        "11": "normal",
        "12": "q",
        "13": "normal",
        "14": "normal",
        "15": "pq",
    }
    ph = dict(default_pheno)
    if phenotypes:
        for k, v in phenotypes.items():
            ph[str(k)] = v

    w, h = 640, 340
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    # Node positions: id -> (x, y, sex['M'|'F'], label)
    y1, y2, y3 = 72, 158, 244
    nodes: Dict[str, Tuple[float, float, str, str]] = {
        "1": (120, y1, "M", "1"),
        "2": (210, y1, "F", "2"),
        "3": (390, y1, "M", "3"),
        "4": (480, y1, "F", "4"),
        "5": (80, y2, "M", "5"),
        "6": (165, y2, "F", "6"),
        "7": (250, y2, "M", "7"),
        "8": (350, y2, "F", "8"),
        "9": (435, y2, "M", "9"),
        "10": (535, y2, "F", "10"),
        "11": (122, y3, "M", "11"),
        "12": (208, y3, "F", "12"),
        "13": (300, y3, "M", "13"),
        "14": (395, y3, "F", "14"),
        "15": (495, y3, "M", "15"),
    }

    # Generation labels
    parts.append(_text(28, y1 + 4, "I", size=14, weight="700", fill=PALETTE["blue"]))
    parts.append(_text(28, y2 + 4, "II", size=14, weight="700", fill=PALETTE["blue"]))
    parts.append(_text(28, y3 + 4, "III", size=14, weight="700", fill=PALETTE["blue"]))

    def draw_link(p1: str, p2: str, children: Sequence[str], mid_drop: float = 36.0) -> None:
        x1, yy, _, _ = nodes[p1]
        x2, _, _, _ = nodes[p2]
        xm = (x1 + x2) / 2
        # Marriage line
        parts.append(f'  <line x1="{x1:.1f}" y1="{yy:.1f}" x2="{x2:.1f}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')
        y_bar = yy + mid_drop
        parts.append(f'  <line x1="{xm:.1f}" y1="{yy:.1f}" x2="{xm:.1f}" y2="{y_bar:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')
        cx_list = [nodes[c][0] for c in children]
        cy = nodes[children[0]][1]
        parts.append(f'  <line x1="{min(cx_list):.1f}" y1="{y_bar:.1f}" x2="{max(cx_list):.1f}" y2="{y_bar:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')
        for cx in cx_list:
            parts.append(f'  <line x1="{cx:.1f}" y1="{y_bar:.1f}" x2="{cx:.1f}" y2="{cy - 15:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')

    # Family links
    draw_link("1", "2", ["6", "7"])
    draw_link("3", "4", ["8", "9"])
    # Marriages in II: (5,6) -> (11,12), (7,8) -> (13,14), (9,10) -> (15)
    for p1, p2, kids in [("5", "6", ["11", "12"]), ("7", "8", ["13", "14"]), ("9", "10", ["15"])]:
        x1, yy, _, _ = nodes[p1]
        x2, _, _, _ = nodes[p2]
        xm = (x1 + x2) / 2
        parts.append(f'  <line x1="{x1:.1f}" y1="{yy:.1f}" x2="{x2:.1f}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')
        y_bar = yy + 40
        parts.append(f'  <line x1="{xm:.1f}" y1="{yy:.1f}" x2="{xm:.1f}" y2="{y_bar:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')
        cx_list = [nodes[c][0] for c in kids]
        min_x, max_x = min(cx_list + [xm]), max(cx_list + [xm])
        parts.append(f'  <line x1="{min_x:.1f}" y1="{y_bar:.1f}" x2="{max_x:.1f}" y2="{y_bar:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')
        for c in kids:
            cx, cy, _, _ = nodes[c]
            parts.append(f'  <line x1="{cx:.1f}" y1="{y_bar:.1f}" x2="{cx:.1f}" y2="{cy - 15:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.6"/>')

    # Draw individuals on top of lines
    r = 14
    for nid, (nx, ny, sex, lbl) in nodes.items():
        state = ph.get(nid, "normal")
        if state == "p":
            fill_attr = PALETTE["ink"]
            txt_col = "#FFFFFF"
        elif state == "q":
            fill_attr = "url(#hatch-red)"
            txt_col = PALETTE["ink"]
        elif state == "pq":
            fill_attr = PALETTE["amber"]
            txt_col = "#FFFFFF"
        else:
            fill_attr = "#FFFFFF"
            txt_col = PALETTE["ink"]

        if sex == "M":
            parts.append(f'  <rect x="{nx - r:.1f}" y="{ny - r:.1f}" width="{2 * r}" height="{2 * r}" fill="{fill_attr}" stroke="{PALETTE["ink"]}" stroke-width="1.8"/>')
        else:
            parts.append(f'  <circle cx="{nx:.1f}" cy="{ny:.1f}" r="{r}" fill="{fill_attr}" stroke="{PALETTE["ink"]}" stroke-width="1.8"/>')
        parts.append(_text(nx, ny + 4, lbl, size=10, weight="700", fill=txt_col))

    # Legend bar
    ly = 290
    parts.append(f'  <rect x="24" y="{ly}" width="{w - 48}" height="38" rx="6" fill="{PALETTE["surface"]}" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
    legend_items = [
        (42, "#FFFFFF", "Nam/Nữ bình thường", True),
        (188, PALETTE["ink"], "Bị bệnh P", False),
        (308, "url(#hatch-red)", "Bị bệnh Q", False),
        (444, PALETTE["amber"], "Bị cả bệnh P & Q", False),
    ]
    for lx, lfill, ltext, is_circle in legend_items:
        if is_circle:
            parts.append(f'  <rect x="{lx}" y="{ly + 11}" width="14" height="14" fill="{lfill}" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>')
            parts.append(f'  <circle cx="{lx + 26}" cy="{ly + 18}" r="7" fill="{lfill}" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>')
            parts.append(_text(lx + 40, ly + 22, ltext, size=10, anchor="start", weight="600"))
        else:
            parts.append(f'  <rect x="{lx}" y="{ly + 11}" width="14" height="14" fill="{lfill}" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>')
            parts.append(_text(lx + 22, ly + 22, ltext, size=10, anchor="start", weight="600"))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 7. Population Genetics (Line: Genotype Freqs over Generations OR Bar: Allele Freqs)
# ===========================================================================
def plot_population_genetics(
    title: str = "Biến đổi cấu trúc di truyền quần thể tự thụ phấn qua các thế hệ",
    mode: str = "line",
    generations: Sequence[str] = ("P", "F₁", "F₂", "F₃"),
    freq_AA: Sequence[float] = (0.20, 0.40, 0.50, 0.55),
    freq_Aa: Sequence[float] = (0.80, 0.40, 0.20, 0.10),
    freq_aa: Sequence[float] = (0.00, 0.20, 0.30, 0.35),
    populations: Sequence[str] = ("Quần thể 1", "Quần thể 2", "Quần thể 3", "Quần thể 4"),
    p_values: Sequence[float] = (0.70, 0.50, 0.35, 0.80),
    out_path: Optional[Path] = None,
) -> str:
    """Plot genotype frequency curves (mode='line') or allele frequency bars (mode='bar')."""
    w, h = 580, 320
    ml, mr, mt, mb = 64, 28, 42, 54
    pw, ph = w - ml - mr, h - mt - mb

    def y_map(val: float) -> float:
        return mt + (1.0 - val) * ph

    parts: List[str] = [
        _text(w / 2, 24, title, size=14, weight="700"),
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>',
    ]

    for k in range(0, 11, 2):
        yv = k / 10.0
        yy = y_map(yv)
        if 0 < k < 10:
            parts.append(f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(f'  <line x1="{ml - 5}" y1="{yy:.1f}" x2="{ml}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(ml - 10, yy + 4, fmt_vn(yv, 1, strip_zeros=False), size=11, anchor="end", fill=PALETTE["muted"]))

    parts.append(
        f'  <text x="18" y="{mt + ph / 2:.1f}" fill="{PALETTE["ink"]}" text-anchor="middle" '
        f'transform="rotate(-90 18 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:12px;font-weight:700;">Tần số</text>'
    )

    if mode == "bar":
        n = len(populations)
        slot_w = pw / max(n, 1)
        bar_w = min(34.0, slot_w * 0.28)
        for i, pop in enumerate(populations):
            cx = ml + (i + 0.5) * slot_w
            p_val = p_values[i]
            q_val = 1.0 - p_val
            x1 = cx - bar_w - 2
            x2 = cx + 2
            y1 = y_map(p_val)
            y2 = y_map(q_val)
            parts.append(f'  <rect x="{x1:.1f}" y="{y1:.1f}" width="{bar_w:.1f}" height="{mt + ph - y1:.1f}" fill="{PALETTE["blue"]}" rx="2"/>')
            parts.append(_text(x1 + bar_w / 2, y1 - 5, fmt_vn(p_val, 2), size=10, fill=PALETTE["blue"], weight="700"))
            parts.append(f'  <rect x="{x2:.1f}" y="{y2:.1f}" width="{bar_w:.1f}" height="{mt + ph - y2:.1f}" fill="{PALETTE["amber"]}" rx="2"/>')
            parts.append(_text(x2 + bar_w / 2, y2 - 5, fmt_vn(q_val, 2), size=10, fill=PALETTE["amber"], weight="700"))
            parts.append(_text(cx, mt + ph + 19, pop, size=11, weight="700", fill=PALETTE["ink"]))

        parts.append(_text(ml + pw / 2, h - 10, "Quần thể khảo sát", size=12, weight="700"))
        lx, ly = ml + pw - 132, mt + 10
        parts.append(f'  <rect x="{lx}" y="{ly}" width="122" height="44" rx="6" fill="#FFFFFF" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
        parts.append(f'  <rect x="{lx + 10}" y="{ly + 10}" width="12" height="10" fill="{PALETTE["blue"]}"/>')
        parts.append(_text(lx + 28, ly + 19, "Tần số p(A)", size=10, anchor="start", weight="700", fill=PALETTE["blue"]))
        parts.append(f'  <rect x="{lx + 10}" y="{ly + 26}" width="12" height="10" fill="{PALETTE["amber"]}"/>')
        parts.append(_text(lx + 28, ly + 35, "Tần số q(a)", size=10, anchor="start", weight="700", fill=PALETTE["amber"]))
    else:
        n = len(generations)
        xs = [ml + (i + 0.5) / max(n, 1) * pw for i in range(n)]
        for xx, g_lbl in zip(xs, generations):
            parts.append(f'  <line x1="{xx:.1f}" y1="{mt}" x2="{xx:.1f}" y2="{mt + ph}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
            parts.append(_text(xx, mt + ph + 19, g_lbl, size=11, weight="700", fill=PALETTE["ink"]))

        series = [
            ("AA", freq_AA, PALETTE["blue"]),
            ("Aa", freq_Aa, PALETTE["emerald"]),
            ("aa", freq_aa, PALETTE["amber"]),
        ]
        for label, vals, col in series:
            pts = " ".join(f"{xx:.1f},{y_map(v):.1f}" for xx, v in zip(xs, vals))
            parts.append(f'  <polyline points="{pts}" fill="none" stroke="{col}" stroke-width="2.5"/>')
            for idx, (xx, v) in enumerate(zip(xs, vals)):
                yy = y_map(v)
                parts.append(f'  <circle cx="{xx:.1f}" cy="{yy:.1f}" r="4" fill="{col}"/>')
                dy = -8 if idx % 2 == 0 or label != "aa" else 14
                parts.append(_text(xx, yy + dy, fmt_vn(v, 2), size=9, fill=col, weight="700"))

        parts.append(_text(ml + pw / 2, h - 10, "Thế hệ", size=12, weight="700"))
        lx, ly = ml + pw - 98, mt + 8
        parts.append(f'  <rect x="{lx}" y="{ly}" width="88" height="58" rx="6" fill="#FFFFFF" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
        for idx, (lbl, _, col) in enumerate(series):
            yy = ly + 15 + idx * 17
            parts.append(f'  <line x1="{lx + 10}" y1="{yy}" x2="{lx + 30}" y2="{yy}" stroke="{col}" stroke-width="2.5"/>')
            parts.append(_text(lx + 38, yy + 4, lbl, size=11, anchor="start", weight="700", fill=col))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 8. Blood Glucose & Insulin Dynamics (Dual Y-Axis)
# ===========================================================================
def plot_blood_glucose_insulin(
    title: str = "Biến thiên nồng độ glucose máu và insulin sau bữa ăn giàu tinh bột",
    hours: Sequence[float] = (0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0),
    glucose_mmol: Sequence[float] = (4.8, 7.6, 8.4, 7.0, 5.8, 5.1, 4.9, 4.8),
    insulin_uU: Sequence[float] = (10.0, 48.0, 68.0, 52.0, 30.0, 18.0, 12.0, 10.0),
    g_max: float = 10.0,
    i_max: float = 80.0,
    glucose_label: str = "Glucose máu",
    insulin_label: str = "Hormone insulin",
    out_path: Optional[Path] = None,
) -> str:
    """Plot dual-axis blood glucose (mmol/L) and insulin (uU/mL) over time after a meal."""
    w, h = 600, 330
    ml, mr, mt, mb = 64, 64, 42, 54
    pw, ph = w - ml - mr, h - mt - mb
    t_max = max(hours)
    g_min = 3.0
    g_top = max(float(g_max), max(glucose_mmol) + 0.5, 10.0)
    i_min = 0.0
    i_top = max(float(i_max), max(insulin_uU) + 5.0, 80.0)

    def x_map(t: float) -> float:
        return ml + (t / t_max) * pw

    def yg_map(g: float) -> float:
        return mt + (g_top - g) / (g_top - g_min) * ph

    def yi_map(ins: float) -> float:
        return mt + (i_top - ins) / (i_top - i_min) * ph

    parts: List[str] = [
        _text(w / 2, 24, title, size=14, weight="700"),
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>',
    ]

    # Left axis (Glucose)
    g_step = 1 if g_top <= 11.0 else 2
    g_ticks = list(range(3, int(math.ceil(g_top)) + 1, g_step))
    for gv in g_ticks:
        if gv > g_top:
            continue
        yy = yg_map(gv)
        if 3 < gv < g_top:
            parts.append(f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(f'  <line x1="{ml - 5}" y1="{yy:.1f}" x2="{ml}" y2="{yy:.1f}" stroke="{PALETTE["blue"]}" stroke-width="1.2"/>')
        parts.append(_text(ml - 9, yy + 4, str(gv), size=10, anchor="end", fill=PALETTE["blue"], weight="700"))

    # Right axis (Insulin)
    i_step = 20 if i_top <= 100.0 else 30
    for iv in range(0, int(math.ceil(i_top)) + 1, i_step):
        if iv > i_top:
            continue
        yy = yi_map(iv)
        parts.append(f'  <line x1="{ml + pw}" y1="{yy:.1f}" x2="{ml + pw + 5}" y2="{yy:.1f}" stroke="{PALETTE["emerald"]}" stroke-width="1.2"/>')
        parts.append(_text(ml + pw + 9, yy + 4, str(iv), size=10, anchor="start", fill=PALETTE["emerald"], weight="700"))

    # X ticks
    for tv in (0, 1, 2, 3, 4):
        if tv <= t_max:
            xx = x_map(tv)
            parts.append(f'  <line x1="{xx:.1f}" y1="{mt}" x2="{xx:.1f}" y2="{mt + ph}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
            parts.append(_text(xx, mt + ph + 19, f"{tv} giờ", size=11, fill=PALETTE["muted"]))

    # Fasting glucose baseline
    y_base = yg_map(5.0)
    parts.append(f'  <line x1="{ml}" y1="{y_base:.1f}" x2="{ml + pw}" y2="{y_base:.1f}" stroke="{PALETTE["muted"]}" stroke-width="1" stroke-dasharray="4,3"/>')

    g_pts = " ".join(f"{x_map(t):.1f},{yg_map(g):.1f}" for t, g in zip(hours, glucose_mmol))
    i_pts = " ".join(f"{x_map(t):.1f},{yi_map(ins):.1f}" for t, ins in zip(hours, insulin_uU))
    parts.append(f'  <polyline points="{g_pts}" fill="none" stroke="{PALETTE["blue"]}" stroke-width="2.6"/>')
    parts.append(f'  <polyline points="{i_pts}" fill="none" stroke="{PALETTE["emerald"]}" stroke-width="2.6" stroke-dasharray="6,3"/>')

    for t, g, ins in zip(hours, glucose_mmol, insulin_uU):
        parts.append(f'  <circle cx="{x_map(t):.1f}" cy="{yg_map(g):.1f}" r="3.5" fill="{PALETTE["blue"]}"/>')
        parts.append(f'  <circle cx="{x_map(t):.1f}" cy="{yi_map(ins):.1f}" r="3.5" fill="{PALETTE["emerald"]}"/>')

    parts.append(_text(ml + pw / 2, h - 10, "Thời gian sau bữa ăn", size=12, weight="700"))
    parts.append(
        f'  <text x="18" y="{mt + ph / 2:.1f}" fill="{PALETTE["blue"]}" text-anchor="middle" '
        f'transform="rotate(-90 18 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:11px;font-weight:700;">Glucose máu (mmol/L)</text>'
    )
    parts.append(
        f'  <text x="{w - 16}" y="{mt + ph / 2:.1f}" fill="{PALETTE["emerald"]}" text-anchor="middle" '
        f'transform="rotate(90 {w - 16} {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:11px;font-weight:700;">Nồng độ insulin (µU/mL)</text>'
    )

    lx, ly = ml + pw - 162, mt + 10
    parts.append(f'  <rect x="{lx}" y="{ly}" width="152" height="46" rx="6" fill="#FFFFFF" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
    parts.append(f'  <line x1="{lx + 10}" y1="{ly + 16}" x2="{lx + 32}" y2="{ly + 16}" stroke="{PALETTE["blue"]}" stroke-width="2.5"/>')
    parts.append(_text(lx + 38, ly + 20, glucose_label, size=11, anchor="start", weight="700", fill=PALETTE["blue"]))
    parts.append(f'  <line x1="{lx + 10}" y1="{ly + 34}" x2="{lx + 32}" y2="{ly + 34}" stroke="{PALETTE["emerald"]}" stroke-width="2.5" stroke-dasharray="5,2"/>')
    parts.append(_text(lx + 38, ly + 38, insulin_label, size=11, anchor="start", weight="700", fill=PALETTE["emerald"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 9. Predator - Prey Population Oscillation (Dual Y-Axis)
# ===========================================================================
def plot_predator_prey(
    title: str = "Biến động số lượng quần thể vật ăn thịt và con mồi theo năm",
    prey_name: str = "Thỏ (con mồi)",
    predator_name: str = "Linh miêu (vật ăn thịt)",
    years: Sequence[int] = (1990, 1995, 2000, 2005, 2010, 2015, 2020),
    prey_series: Optional[Sequence[Tuple[float, float]]] = None,
    pred_series: Optional[Sequence[Tuple[float, float]]] = None,
    prey_max: float = 120.0,
    pred_max: float = 60.0,
    prey_unit_label: str = "Số lượng con mồi (nghìn cá thể)",
    pred_unit_label: str = "Số lượng vật ăn thịt (nghìn cá thể)",
    out_path: Optional[Path] = None,
) -> str:
    """Plot oscillating predator and prey population curves over years on dual Y axes."""
    w, h = 600, 330
    ml, mr, mt, mb = 64, 64, 42, 54
    pw, ph = w - ml - mr, h - mt - mb
    y_start, y_end = float(years[0]), float(years[-1])

    def x_map(yr: float) -> float:
        return ml + (yr - y_start) / max(y_end - y_start, 1.0) * pw

    def y_prey(val: float) -> float:
        return mt + (1.0 - val / prey_max) * ph

    def y_pred(val: float) -> float:
        return mt + (1.0 - val / pred_max) * ph

    parts: List[str] = [
        _text(w / 2, 24, title, size=14, weight="700"),
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>',
    ]

    for k in range(5):
        pv = prey_max * k / 4.0
        yy = y_prey(pv)
        if 0 < k < 4:
            parts.append(f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(_text(ml - 9, yy + 4, f"{int(round(pv))}", size=10, anchor="end", fill=PALETTE["blue"], weight="700"))

    for k in range(5):
        dv = pred_max * k / 4.0
        yy = y_pred(dv)
        parts.append(_text(ml + pw + 9, yy + 4, f"{int(round(dv))}", size=10, anchor="start", fill=PALETTE["red"], weight="700"))

    for yr in years:
        xx = x_map(yr)
        parts.append(f'  <line x1="{xx:.1f}" y1="{mt}" x2="{xx:.1f}" y2="{mt + ph}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(_text(xx, mt + ph + 19, str(yr), size=11, fill=PALETTE["muted"]))

    if prey_series is not None and pred_series is not None:
        prey_pts = [f"{x_map(yr):.1f},{y_prey(val):.1f}" for yr, val in prey_series]
        pred_pts = [f"{x_map(yr):.1f},{y_pred(val):.1f}" for yr, val in pred_series]
    else:
        prey_pts = []
        pred_pts = []
        n_samples = 60
        span = y_end - y_start
        for i in range(n_samples + 1):
            yr = y_start + span * i / n_samples
            phase = 2.0 * math.pi * (yr - y_start) / (span / 3.0)
            prey_val = 62.0 + 42.0 * math.sin(phase)
            pred_val = 28.0 + 20.0 * math.sin(phase - 1.1)
            prey_pts.append(f"{x_map(yr):.1f},{y_prey(prey_val):.1f}")
            pred_pts.append(f"{x_map(yr):.1f},{y_pred(pred_val):.1f}")

    parts.append(f'  <polyline points="{" ".join(prey_pts)}" fill="none" stroke="{PALETTE["blue"]}" stroke-width="2.5"/>')
    parts.append(f'  <polyline points="{" ".join(pred_pts)}" fill="none" stroke="{PALETTE["red"]}" stroke-width="2.5" stroke-dasharray="6,3"/>')

    if prey_series is not None and pred_series is not None:
        for yr, val in prey_series:
            parts.append(f'  <circle cx="{x_map(yr):.1f}" cy="{y_prey(val):.1f}" r="3.5" fill="{PALETTE["blue"]}"/>')
        for yr, val in pred_series:
            parts.append(f'  <circle cx="{x_map(yr):.1f}" cy="{y_pred(val):.1f}" r="3.5" fill="{PALETTE["red"]}"/>')

    parts.append(_text(ml + pw / 2, h - 10, "Thời gian (năm)", size=12, weight="700"))
    parts.append(
        f'  <text x="18" y="{mt + ph / 2:.1f}" fill="{PALETTE["blue"]}" text-anchor="middle" '
        f'transform="rotate(-90 18 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:11px;font-weight:700;">{_esc(prey_unit_label)}</text>'
    )
    parts.append(
        f'  <text x="{w - 16}" y="{mt + ph / 2:.1f}" fill="{PALETTE["red"]}" text-anchor="middle" '
        f'transform="rotate(90 {w - 16} {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:11px;font-weight:700;">{_esc(pred_unit_label)}</text>'
    )

    lx, ly = ml + 12, mt + 8
    parts.append(f'  <rect x="{lx}" y="{ly}" width="212" height="44" rx="6" fill="#FFFFFF" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
    parts.append(f'  <line x1="{lx + 10}" y1="{ly + 15}" x2="{lx + 32}" y2="{ly + 15}" stroke="{PALETTE["blue"]}" stroke-width="2.5"/>')
    parts.append(_text(lx + 38, ly + 19, prey_name, size=10, anchor="start", weight="700", fill=PALETTE["blue"]))
    parts.append(f'  <line x1="{lx + 10}" y1="{ly + 32}" x2="{lx + 32}" y2="{ly + 32}" stroke="{PALETTE["red"]}" stroke-width="2.5" stroke-dasharray="5,2"/>')
    parts.append(_text(lx + 38, ly + 36, predator_name, size=10, anchor="start", weight="700", fill=PALETTE["red"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 10. Four-Level Ecological Energy Pyramid
# ===========================================================================
def plot_energy_pyramid(
    title: str = "Tháp năng lượng qua 4 bậc dinh dưỡng của hệ sinh thái đồng cỏ",
    levels: Sequence[Tuple[str, str, str]] = (
        ("Bậc 1: Sinh vật sản xuất", "100 000 kcal", "Hô hấp & phân giải: 90 000 kcal"),
        ("Bậc 2: SV tiêu thụ bậc 1", "10 000 kcal", "Hô hấp & phân giải: 8 800 kcal"),
        ("Bậc 3: SV tiêu thụ bậc 2", "1 200 kcal", "Hô hấp & phân giải: 1 050 kcal"),
        ("Bậc 4: SV tiêu thụ bậc 3", "150 kcal", "Hô hấp & phân giải: 150 kcal"),
    ),
    out_path: Optional[Path] = None,
) -> str:
    """Plot a 4-level centered ecological energy pyramid with respiration/decomposer heat losses."""
    w, h = 620, 320
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    colors = [
        (PALETTE["emerald_soft"], PALETTE["emerald"]),
        (PALETTE["teal_soft"], PALETTE["teal"]),
        (PALETTE["blue_soft"], PALETTE["blue"]),
        (PALETTE["amber_soft"], PALETTE["amber"]),
    ]
    widths = [310, 236, 168, 108]
    cx = 215
    box_h = 52
    gap = 6
    y_bottom = 278

    for idx, ((name, energy, loss), bw, (bg_col, stroke_col)) in enumerate(zip(levels, widths, colors)):
        yy = y_bottom - (idx + 1) * box_h - idx * gap
        bx = cx - bw / 2
        parts.append(f'  <rect x="{bx:.1f}" y="{yy:.1f}" width="{bw}" height="{box_h}" rx="6" fill="{bg_col}" stroke="{stroke_col}" stroke-width="1.8"/>')
        parts.append(_text(cx, yy + 22, name, size=11, weight="700", fill=PALETTE["ink"]))
        parts.append(_text(cx, yy + 40, energy, size=12, weight="700", fill=stroke_col))

        # Heat/respiration loss arrow to the right
        ax1 = bx + bw + 6
        ax2 = ax1 + 36
        ay = yy + box_h / 2
        parts.append(f'  <line x1="{ax1:.1f}" y1="{ay:.1f}" x2="{ax2:.1f}" y2="{ay:.1f}" stroke="{PALETTE["amber"]}" stroke-width="2" marker-end="url(#arr-amber)"/>')
        parts.append(_text(ax2 + 8, ay + 4, loss, size=10, anchor="start", weight="600", fill=PALETTE["muted"]))

    parts.append(_text(w / 2, h - 12, "Năng lượng tích lũy truyền lên bậc cao giảm dần (~90% mất qua hô hấp, bài tiết và phân giải)", size=11, fill=PALETTE["muted"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 11. Population Age Pyramids (Young, Stable, Declining)
# ===========================================================================
def plot_age_pyramid(
    title: str = "Ba dạng tháp tuổi đặc trưng của quần thể sinh vật",
    pyramids: Sequence[Tuple[str, Tuple[float, float, float]]] = (
        ("A. Tháp phát triển (Trẻ)", (1.0, 0.68, 0.36)),
        ("B. Tháp ổn định", (0.76, 0.72, 0.44)),
        ("C. Tháp suy giảm (Già hóa)", (0.42, 0.68, 0.86)),
    ),
    out_path: Optional[Path] = None,
) -> str:
    """Plot 3 side-by-side population age pyramids with pre-, reproductive, and post-reproductive cohorts."""
    w, h = 620, 290
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    cohort_styles = [
        ("Trước sinh sản", PALETTE["emerald_soft"], PALETTE["emerald"]),
        ("Đang sinh sản", PALETTE["blue_soft"], PALETTE["blue"]),
        ("Sau sinh sản", PALETTE["amber_soft"], PALETTE["amber"]),
    ]

    panel_w = 180
    max_bar_w = 148
    bar_h = 44
    y_base = 204

    for p_idx, (p_title, ratios) in enumerate(pyramids):
        cx = 110 + p_idx * 200
        parts.append(f'  <rect x="{cx - panel_w / 2:.1f}" y="46" width="{panel_w}" height="174" rx="8" fill="{PALETTE["surface"]}" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
        parts.append(_text(cx, 66, p_title, size=12, weight="700", fill=PALETTE["ink"]))
        for c_idx, (ratio, (_, bg_col, st_col)) in enumerate(zip(ratios, cohort_styles)):
            bw = ratio * max_bar_w
            yy = y_base - (c_idx + 1) * (bar_h + 4)
            parts.append(f'  <rect x="{cx - bw / 2:.1f}" y="{yy:.1f}" width="{bw:.1f}" height="{bar_h}" rx="4" fill="{bg_col}" stroke="{st_col}" stroke-width="1.5"/>')
            pct_txt = f"{int(round(ratio / sum(ratios) * 100))}%"
            parts.append(_text(cx, yy + 26, pct_txt, size=11, weight="700", fill=st_col))

    # Legend
    ly = 236
    parts.append(f'  <rect x="30" y="{ly}" width="{w - 60}" height="38" rx="6" fill="{PALETTE["surface"]}" stroke="{PALETTE["grid"]}" stroke-width="1"/>')
    for idx, (cname, bg_col, st_col) in enumerate(cohort_styles):
        lx = 56 + idx * 185
        parts.append(f'  <rect x="{lx}" y="{ly + 11}" width="16" height="16" rx="3" fill="{bg_col}" stroke="{st_col}" stroke-width="1.5"/>')
        parts.append(_text(lx + 24, ly + 23, f"Nhóm tuổi {cname.lower()}", size=11, anchor="start", weight="600"))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


# ===========================================================================
# 12. Antibiotic Disk Diffusion + Toxic Dose Bar Chart
# ===========================================================================
def plot_antibiotic_disk(
    title: str = "Khảo sát đường kính vòng vô khuẩn và liều gây độc của 5 loại kháng sinh",
    disks: Sequence[Tuple[str, float, float]] = (
        ("KS1", 24.0, 40.0),
        ("KS2", 18.0, 65.0),
        ("KS3", 28.0, 120.0),
        ("KS4", 12.0, 80.0),
        ("KS5", 22.0, 95.0),
    ),
    safe_dose_threshold: float = 70.0,
    out_path: Optional[Path] = None,
) -> str:
    """Plot a 5-disk Petri dish inhibition assay (left) and toxic dose bar chart (right)."""
    w, h = 640, 320
    parts: List[str] = [_text(w / 2, 24, title, size=14, weight="700")]

    # Left: Petri dish
    px, py, pr = 152, 174, 114
    parts.append(_text(px, 50, "A. Đĩa thạch nuôi cấy vi khuẩn", size=12, weight="700"))
    parts.append(f'  <circle cx="{px}" cy="{py}" r="{pr}" fill="#FDE68A" fill-opacity="0.55" stroke="{PALETTE["ink"]}" stroke-width="2"/>')
    parts.append(f'  <circle cx="{px}" cy="{py}" r="{pr - 6}" fill="none" stroke="{PALETTE["amber"]}" stroke-width="1" stroke-dasharray="4,3"/>')

    # 5 disk positions in a neat pentagon
    angles = [-90, -18, 54, 126, 198]
    for (name, diam_mm, _), ang in zip(disks, angles):
        rad = math.radians(ang)
        dx = px + 58 * math.cos(rad)
        dy = py + 58 * math.sin(rad)
        zone_r = max(12.0, min(32.0, diam_mm * 1.05))
        parts.append(f'  <circle cx="{dx:.1f}" cy="{dy:.1f}" r="{zone_r:.1f}" fill="#FFFFFF" stroke="{PALETTE["emerald"]}" stroke-width="1.3" stroke-dasharray="3,2"/>')
        parts.append(f'  <circle cx="{dx:.1f}" cy="{dy:.1f}" r="9" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>')
        parts.append(_text(dx, dy + 3.5, name, size=8, weight="700", fill=PALETTE["ink"]))
        lx = dx + (zone_r + 8) * math.cos(rad) * 0.4
        ly = dy + zone_r + 11 if dy >= py else dy - zone_r - 4
        parts.append(_text(lx, ly, f"{int(round(diam_mm))} mm", size=9, weight="700", fill=PALETTE["emerald"]))

    # Right: Toxic dose bar chart
    gx, gy, gw, gh = 330, 66, 280, 200
    parts.append(_text(gx + gw / 2, 50, "B. Liều gây độc đối với tế bào chủ (mg/L)", size=12, weight="700"))
    parts.append(f'  <rect x="{gx}" y="{gy}" width="{gw}" height="{gh}" fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>')
    d_max = 140.0

    def by_map(val: float) -> float:
        return gy + (1.0 - val / d_max) * gh

    for dv in (0, 35, 70, 105, 140):
        yy = by_map(dv)
        if 0 < dv < 140:
            parts.append(f'  <line x1="{gx}" y1="{yy:.1f}" x2="{gx + gw}" y2="{yy:.1f}" stroke="{PALETTE["grid_light"]}" stroke-width="1"/>')
        parts.append(_text(gx - 8, yy + 4, str(dv), size=10, anchor="end", fill=PALETTE["muted"]))

    y_safe = by_map(safe_dose_threshold)
    parts.append(f'  <line x1="{gx}" y1="{y_safe:.1f}" x2="{gx + gw}" y2="{y_safe:.1f}" stroke="{PALETTE["red"]}" stroke-width="1.4" stroke-dasharray="5,3"/>')
    parts.append(_text(gx + gw - 6, y_safe - 6, f"Ngưỡng an toàn ({int(safe_dose_threshold)} mg/L)", size=9, anchor="end", fill=PALETTE["red"], weight="700"))

    slot = gw / len(disks)
    bw = 30
    for idx, (name, _, dose) in enumerate(disks):
        cx = gx + (idx + 0.5) * slot
        yy = by_map(dose)
        col = PALETTE["emerald"] if dose >= safe_dose_threshold else PALETTE["amber"]
        parts.append(f'  <rect x="{cx - bw / 2:.1f}" y="{yy:.1f}" width="{bw}" height="{gy + gh - yy:.1f}" rx="3" fill="{col}"/>')
        parts.append(_text(cx, yy - 5, str(int(round(dose))), size=10, weight="700", fill=col))
        parts.append(_text(cx, gy + gh + 18, name, size=11, weight="700"))

    parts.append(_text(w / 2, h - 10, "Kháng sinh tối ưu vừa cho vòng vô khuẩn rộng vừa có liều gây độc cao (ít độc tế bào chủ)", size=10, fill=PALETTE["muted"]))

    return _save_svg(_svg_wrapper(w, h, title, "\n".join(parts)), out_path)


PLOTTERS = {
    "plot_photosynthesis_co2": plot_photosynthesis_co2,
    "plot_cell_cycle_dna": plot_cell_cycle_dna,
    "plot_gel_electrophoresis": plot_gel_electrophoresis,
    "plot_metabolic_pathway": plot_metabolic_pathway,
    "plot_gene_structure": plot_gene_structure,
    "plot_pedigree": plot_pedigree,
    "plot_population_genetics": plot_population_genetics,
    "plot_blood_glucose_insulin": plot_blood_glucose_insulin,
    "plot_predator_prey": plot_predator_prey,
    "plot_energy_pyramid": plot_energy_pyramid,
    "plot_age_pyramid": plot_age_pyramid,
    "plot_antibiotic_disk": plot_antibiotic_disk,
}
