"""Pure-XML SVG plotter for V-SAT Chemistry diagrams (IR/MS spectra, Galvani/electrolysis, lab setups, industrial flows)."""

from __future__ import annotations

import math
import xml.sax.saxutils as saxutils
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

from .utils import fmt_vn

FONT_SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

PALETTE = {
    "bg": "#FFFFFF",
    "ink": "#0F172A",
    "muted": "#475569",
    "grid": "#CBD5E1",
    "grid_light": "#E2E8F0",
    "blue": "#2563EB",
    "blue_soft": "#DBEAFE",
    "teal": "#0F766E",
    "teal_soft": "#CCFBF1",
    "amber": "#D97706",
    "amber_soft": "#FEF3C7",
    "red": "#DC2626",
    "red_soft": "#FEE2E2",
    "surface": "#F8FAFC",
}


def _esc(text: object) -> str:
    return saxutils.escape(str(text))


def _save_svg(svg_content: str, out_path: Optional[Path]) -> str:
    if out_path is not None:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(svg_content, encoding="utf-8")
    return svg_content


def _svg_wrapper(width: int, height: int, aria_label: str, body: str) -> str:
    defs = (
        "  <defs>\n"
        '    <marker id="arr-ink" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["ink"]}"/>\n'
        "    </marker>\n"
        '    <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["blue"]}"/>\n'
        "    </marker>\n"
        '    <marker id="arr-teal" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["teal"]}"/>\n'
        "    </marker>\n"
        '    <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["amber"]}"/>\n'
        "    </marker>\n"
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
# 1. IR & MS SPECTRA
# ===========================================================================
def plot_ir_spectrum(
    title: str,
    peaks: Sequence[Tuple[float, float, float, Optional[str]]],
    out_path: Optional[Path] = None,
) -> str:
    """Plot an IR transmittance spectrum with reversed wavenumber axis 4000 -> 500 cm^-1.

    Each peak tuple is `(wavenumber_cm1, depth_0_to_0.9, half_width_cm1, callout_label_or_None)`.
    """
    w, h = 580, 310
    ml, mr, mt, mb = 64, 24, 38, 52
    pw = w - ml - mr
    ph = h - mt - mb

    def x_map(wn: float) -> float:
        return ml + (4000.0 - wn) / 3500.0 * pw

    def y_map(tr: float) -> float:
        return mt + (1.0 - tr) * ph

    parts: List[str] = []
    parts.append(_text(w / 2, 22, title, size=14, weight="700"))
    parts.append(
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" '
        f'stroke="{PALETTE["ink"]}" stroke-width="1.3"/>'
    )

    # Horizontal grid & Y ticks (0.0 .. 1.0)
    for k in range(0, 11, 2):
        tr = k / 10.0
        yy = y_map(tr)
        if 0 < k < 10:
            parts.append(
                f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" '
                f'stroke="{PALETTE["grid_light"]}" stroke-width="1"/>'
            )
        parts.append(f'  <line x1="{ml - 5}" y1="{yy:.1f}" x2="{ml}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(ml - 10, yy + 4, fmt_vn(tr, 1, strip_zeros=False), size=11, anchor="end", fill=PALETTE["muted"]))

    # Vertical grid & reversed wavenumber ticks (4000 -> 500)
    for wn in (4000, 3500, 3000, 2500, 2000, 1500, 1000, 500):
        xx = x_map(wn)
        if 500 < wn < 4000:
            parts.append(
                f'  <line x1="{xx:.1f}" y1="{mt}" x2="{xx:.1f}" y2="{mt + ph}" '
                f'stroke="{PALETTE["grid_light"]}" stroke-width="1"/>'
            )
        parts.append(f'  <line x1="{xx:.1f}" y1="{mt + ph}" x2="{xx:.1f}" y2="{mt + ph + 5}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(xx, mt + ph + 19, str(wn), size=11, fill=PALETTE["muted"]))

    # Axis titles
    parts.append(_text(ml + pw / 2, h - 10, "Số sóng (cm⁻¹)", size=12, weight="700"))
    parts.append(
        f'  <text x="18" y="{mt + ph / 2:.1f}" fill="{PALETTE["ink"]}" text-anchor="middle" '
        f'transform="rotate(-90 18 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:12px;font-weight:700;">Độ truyền qua (T)</text>'
    )

    # Sample spectrum curve (240 points -> compact SVG < 7 KB)
    pts: List[str] = []
    n_samples = 240
    for i in range(n_samples + 1):
        wn = 4000.0 - 3500.0 * i / n_samples
        # Gentle realistic baseline around 0.94 with slight fingerprint texture
        tr = 0.95 - 0.015 * math.sin(wn * 0.004)
        for p_wn, depth, width, _ in peaks:
            u = (wn - p_wn) / max(width, 8.0)
            # Lorentzian + Gaussian blend for realistic IR peak shape
            lorentz = 1.0 / (1.0 + u * u)
            gauss = math.exp(-0.5 * u * u)
            tr -= depth * (0.45 * lorentz + 0.55 * gauss)
        tr = max(0.05, min(0.98, tr))
        pts.append(f"{x_map(wn):.1f},{y_map(tr):.1f}")

    parts.append(
        f'  <polyline points="{" ".join(pts)}" fill="none" stroke="{PALETTE["blue"]}" '
        f'stroke-width="1.8" stroke-linejoin="round"/>'
    )

    # Peak callouts
    annotated = [(wn, d, lbl) for wn, d, _, lbl in peaks if lbl]
    for idx, (wn, depth, lbl) in enumerate(annotated):
        px = x_map(wn)
        py = y_map(max(0.06, 0.95 - depth))
        parts.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="3" fill="{PALETTE["red"]}"/>')
        # Place label slightly below or staggered to avoid clipping
        ly = min(mt + ph - 8, py + 16 + (idx % 2) * 10)
        if py > mt + ph - 28:
            ly = py - 14
        lx = max(ml + 42, min(ml + pw - 42, px))
        parts.append(
            f'  <line x1="{px:.1f}" y1="{py:.1f}" x2="{lx:.1f}" y2="{ly - 4 if ly > py else ly + 4:.1f}" '
            f'stroke="{PALETTE["red"]}" stroke-width="0.9" stroke-dasharray="2,2"/>'
        )
        parts.append(_text(lx, ly, lbl, size=10, fill=PALETTE["red"], weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


def plot_ms_spectrum(
    title: str,
    peaks: Sequence[Tuple[int, float, Optional[str]]],
    mz_max: int,
    molecular_ion_mz: int,
    out_path: Optional[Path] = None,
) -> str:
    """Plot a Mass Spectrum (MS) with m/z axis and relative intensity 0-100%."""
    w, h = 580, 290
    ml, mr, mt, mb = 64, 28, 38, 50
    pw = w - ml - mr
    ph = h - mt - mb

    axis_max = max(mz_max, molecular_ion_mz + 10)
    # Round up to clean multiple of 10
    axis_max = int(math.ceil(axis_max / 10.0) * 10)

    def x_map(mz: float) -> float:
        return ml + (mz / axis_max) * pw

    def y_map(rel: float) -> float:
        return mt + (1.0 - rel / 100.0) * ph

    parts: List[str] = []
    parts.append(_text(w / 2, 22, title, size=14, weight="700"))
    parts.append(
        f'  <rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="{PALETTE["surface"]}" '
        f'stroke="{PALETTE["ink"]}" stroke-width="1.3"/>'
    )

    for pct in (0, 20, 40, 60, 80, 100):
        yy = y_map(pct)
        if 0 < pct < 100:
            parts.append(
                f'  <line x1="{ml}" y1="{yy:.1f}" x2="{ml + pw}" y2="{yy:.1f}" '
                f'stroke="{PALETTE["grid_light"]}" stroke-width="1"/>'
            )
        parts.append(f'  <line x1="{ml - 5}" y1="{yy:.1f}" x2="{ml}" y2="{yy:.1f}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(ml - 10, yy + 4, str(pct), size=11, anchor="end", fill=PALETTE["muted"]))

    step = 10 if axis_max <= 100 else 20
    for mz in range(0, axis_max + 1, step):
        xx = x_map(mz)
        if 0 < mz < axis_max:
            parts.append(
                f'  <line x1="{xx:.1f}" y1="{mt}" x2="{xx:.1f}" y2="{mt + ph}" '
                f'stroke="{PALETTE["grid_light"]}" stroke-width="1"/>'
            )
        parts.append(f'  <line x1="{xx:.1f}" y1="{mt + ph}" x2="{xx:.1f}" y2="{mt + ph + 5}" stroke="{PALETTE["ink"]}" stroke-width="1.2"/>')
        parts.append(_text(xx, mt + ph + 19, str(mz), size=11, fill=PALETTE["muted"]))

    parts.append(_text(ml + pw / 2, h - 10, "m/z", size=12, weight="700", italic=True))
    parts.append(
        f'  <text x="18" y="{mt + ph / 2:.1f}" fill="{PALETTE["ink"]}" text-anchor="middle" '
        f'transform="rotate(-90 18 {mt + ph / 2:.1f})" '
        f'style="font-family:{FONT_SANS};font-size:12px;font-weight:700;">Cường độ tương đối (%)</text>'
    )

    y0 = y_map(0)
    for mz, inten, label in peaks:
        xx = x_map(mz)
        yy = y_map(inten)
        is_m_plus = mz == molecular_ion_mz
        is_base = inten >= 99.0
        color = PALETTE["red"] if is_m_plus else (PALETTE["blue"] if is_base else PALETTE["teal"])
        sw = "2.6" if (is_m_plus or is_base) else "1.8"
        parts.append(f'  <line x1="{xx:.1f}" y1="{y0:.1f}" x2="{xx:.1f}" y2="{yy:.1f}" stroke="{color}" stroke-width="{sw}"/>')
        if is_m_plus:
            parts.append(f'  <circle cx="{xx:.1f}" cy="{yy:.1f}" r="3.2" fill="{PALETTE["red"]}"/>')
        if label:
            if inten >= 90.0:
                ly = mt + 14
                lx = min(ml + pw - 26, xx + 16)
            else:
                ly = max(mt + 13, yy - 8)
                lx = max(ml + 24, min(ml + pw - 28, xx))
            parts.append(_text(lx, ly, label, size=10, fill=color, weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


# ===========================================================================
# 2. ELECTROCHEMISTRY: GALVANIC CELL & AL2O3 ELECTROLYSIS
# ===========================================================================
def plot_galvanic_cell(
    title: str,
    anode_metal: str,
    cathode_metal: str,
    anode_sol: str,
    cathode_sol: str,
    e_pin_label: str,
    bridge_label: str = "Cầu muối (KCl bão hòa)",
    out_path: Optional[Path] = None,
) -> str:
    """Plot a Galvani electrochemical cell with two beakers, salt bridge, voltmeter & e- flow."""
    w, h = 580, 344
    parts: List[str] = []
    parts.append(_text(w / 2, 22, title, size=14, weight="700"))

    # Left Beaker (Anode -) & Right Beaker (Cathode +)
    lx, rx, by, bw, bh = 68, 342, 174, 170, 122
    # Electrolyte fills
    parts.append(f'  <rect x="{lx + 3}" y="{by + 36}" width="{bw - 6}" height="{bh - 39}" fill="{PALETTE["blue_soft"]}" rx="4"/>')
    parts.append(f'  <rect x="{rx + 3}" y="{by + 36}" width="{bw - 6}" height="{bh - 39}" fill="{PALETTE["teal_soft"]}" rx="4"/>')
    # Beaker outlines (open top)
    parts.append(f'  <path d="M {lx} {by} L {lx} {by + bh} L {lx + bw} {by + bh} L {lx + bw} {by}" fill="none" stroke="{PALETTE["ink"]}" stroke-width="2.2" stroke-linejoin="round"/>')
    parts.append(f'  <path d="M {rx} {by} L {rx} {by + bh} L {rx + bw} {by + bh} L {rx + bw} {by}" fill="none" stroke="{PALETTE["ink"]}" stroke-width="2.2" stroke-linejoin="round"/>')

    # Salt bridge (inverted U tube)
    parts.append(
        f'  <path d="M {lx + bw - 26} {by + 74} L {lx + bw - 26} {by - 18} '
        f'Q {lx + bw - 26} {by - 34} {lx + bw - 8} {by - 34} '
        f'L {rx + 8} {by - 34} Q {rx + 26} {by - 34} {rx + 26} {by - 18} '
        f'L {rx + 26} {by + 74}" fill="none" stroke="{PALETTE["amber"]}" stroke-width="14" stroke-linecap="round" opacity="0.28"/>'
    )
    parts.append(
        f'  <path d="M {lx + bw - 33} {by + 74} L {lx + bw - 33} {by - 18} '
        f'Q {lx + bw - 33} {by - 41} {lx + bw - 8} {by - 41} '
        f'L {rx + 8} {by - 41} Q {rx + 33} {by - 41} {rx + 33} {by - 18} '
        f'L {rx + 33} {by + 74}" fill="none" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>'
    )
    parts.append(
        f'  <path d="M {lx + bw - 19} {by + 74} L {lx + bw - 19} {by - 18} '
        f'Q {lx + bw - 19} {by - 27} {lx + bw - 8} {by - 27} '
        f'L {rx + 8} {by - 27} Q {rx + 19} {by - 27} {rx + 19} {by - 18} '
        f'L {rx + 19} {by + 74}" fill="none" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>'
    )
    parts.append(_text(w / 2, by - 48, bridge_label, size=11, fill=PALETTE["amber"], weight="700"))

    # Electrodes
    ae_x, ce_x = lx + 44, rx + bw - 68
    parts.append(f'  <rect x="{ae_x}" y="{by - 18}" width="24" height="106" fill="#94A3B8" stroke="{PALETTE["ink"]}" stroke-width="1.6" rx="2"/>')
    parts.append(f'  <rect x="{ce_x}" y="{by - 18}" width="24" height="106" fill="#D97706" fill-opacity="0.72" stroke="{PALETTE["ink"]}" stroke-width="1.6" rx="2"/>')

    # External wire + Voltmeter
    vx, vy = w / 2, 58
    parts.append(
        f'  <polyline points="{ae_x + 12},{by - 18} {ae_x + 12},{vy} {vx - 24},{vy}" '
        f'fill="none" stroke="{PALETTE["blue"]}" stroke-width="2"/>'
    )
    parts.append(
        f'  <polyline points="{vx + 24},{vy} {ce_x + 12},{vy} {ce_x + 12},{by - 18}" '
        f'fill="none" stroke="{PALETTE["blue"]}" stroke-width="2"/>'
    )
    # Electron flow arrow above wire
    parts.append(
        f'  <line x1="{ae_x + 42}" y1="{vy - 10}" x2="{vx - 44}" y2="{vy - 10}" '
        f'stroke="{PALETTE["red"]}" stroke-width="1.8" marker-end="url(#arr-ink)"/>'
    )
    parts.append(_text((ae_x + 42 + vx - 44) / 2, vy - 16, "Dòng e⁻", size=11, fill=PALETTE["red"], weight="700"))

    # Voltmeter circle
    parts.append(f'  <circle cx="{vx:.1f}" cy="{vy}" r="19" fill="{PALETTE["bg"]}" stroke="{PALETTE["blue"]}" stroke-width="2.2"/>')
    parts.append(_text(vx, vy + 5, "V", size=14, fill=PALETTE["blue"], weight="700"))
    parts.append(_text(vx, vy + 34, e_pin_label, size=11, fill=PALETTE["blue"], weight="700"))

    # Labels for electrodes & solutions
    parts.append(_text(ae_x + 12, by + 18, anode_metal, size=12, fill=PALETTE["ink"], weight="700"))
    parts.append(_text(ce_x + 12, by + 18, cathode_metal, size=12, fill=PALETTE["ink"], weight="700"))
    parts.append(_text(lx + bw / 2, by + bh - 12, anode_sol, size=11, fill=PALETTE["blue"], weight="700"))
    parts.append(_text(rx + bw / 2, by + bh - 12, cathode_sol, size=11, fill=PALETTE["teal"], weight="700"))
    parts.append(_text(lx + bw / 2, by + bh + 20, f"Anode (−): Cực {anode_metal}", size=11, fill=PALETTE["red"], weight="700"))
    parts.append(_text(rx + bw / 2, by + bh + 20, f"Cathode (+): Cực {cathode_metal}", size=11, fill=PALETTE["teal"], weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


def plot_al2o3_electrolysis(
    title: str = "Sơ đồ thùng điện phân nóng chảy Al₂O₃ – cryolite",
    out_path: Optional[Path] = None,
) -> str:
    """Plot industrial Hall-Heroult molten Al2O3 electrolysis cell."""
    w, h = 580, 310
    parts: List[str] = []
    parts.append(_text(w / 2, 24, title, size=14, weight="700"))

    tx, ty, tw, th = 78, 108, 424, 152
    # Outer steel shell
    parts.append(f'  <rect x="{tx}" y="{ty}" width="{tw}" height="{th}" fill="#E2E8F0" stroke="{PALETTE["ink"]}" stroke-width="2.2" rx="4"/>')
    # Inner carbon cathode lining
    parts.append(f'  <rect x="{tx + 14}" y="{ty + 10}" width="{tw - 28}" height="{th - 24}" fill="#475569" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>')
    # Molten electrolyte (Al2O3 + Na3AlF6)
    parts.append(f'  <rect x="{tx + 28}" y="{ty + 22}" width="{tw - 56}" height="{th - 62}" fill="{PALETTE["amber_soft"]}"/>')
    # Molten aluminum layer at bottom
    parts.append(f'  <rect x="{tx + 28}" y="{ty + th - 58}" width="{tw - 56}" height="24" fill="#94A3B8" stroke="{PALETTE["ink"]}" stroke-width="1"/>')

    # DC busbar & 3 graphite anodes (+)
    parts.append(f'  <line x1="{tx + 72}" y1="54" x2="{tx + tw - 72}" y2="54" stroke="{PALETTE["red"]}" stroke-width="3"/>')
    parts.append(_text(tx + 46, 58, "(+) DC", size=12, fill=PALETTE["red"], weight="700"))
    for ax in (tx + 96, tx + tw / 2 - 22, tx + tw - 140):
        parts.append(f'  <line x1="{ax + 22:.1f}" y1="54" x2="{ax + 22:.1f}" y2="{ty - 12}" stroke="{PALETTE["red"]}" stroke-width="2"/>')
        parts.append(f'  <rect x="{ax:.1f}" y="{ty - 12}" width="44" height="72" fill="#1E293B" stroke="{PALETTE["ink"]}" stroke-width="1.2" rx="2"/>')
        # Gas bubbles (O2, CO2)
        parts.append(f'  <circle cx="{ax - 6:.1f}" cy="{ty + 26}" r="3" fill="{PALETTE["bg"]}" stroke="{PALETTE["red"]}" stroke-width="1"/>')
        parts.append(f'  <circle cx="{ax + 50:.1f}" cy="{ty + 18}" r="3.5" fill="{PALETTE["bg"]}" stroke="{PALETTE["red"]}" stroke-width="1"/>')

    # Cathode (-) terminal
    parts.append(f'  <line x1="{tx + tw}" y1="{ty + th - 36}" x2="{tx + tw + 34}" y2="{ty + th - 36}" stroke="{PALETTE["blue"]}" stroke-width="3"/>')
    parts.append(_text(tx + tw + 46, ty + th - 32, "(−)", size=13, fill=PALETTE["blue"], weight="700"))

    # Annotations
    parts.append(_text(w / 2, ty + 78, "Hỗn hợp nóng chảy Al₂O₃ + Na₃AlF₆ (~950 °C)", size=11, fill=PALETTE["amber"], weight="700"))
    parts.append(_text(w / 2, ty + th - 42, "Lớp nhôm lỏng (Al nóng chảy)", size=11, fill=PALETTE["ink"], weight="700"))
    parts.append(_text(w / 2, ty + th + 20, "Cực dương (+): Anode than chì (sinh khí O₂, CO, CO₂)  |  Cực âm (−): Cathode than chì lót đáy", size=10, fill=PALETTE["muted"], weight="600"))
    parts.append(_text(tx + tw - 62, 76, "Khí O₂, CO₂ ↑", size=10, fill=PALETTE["red"], weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


# ===========================================================================
# 3. LAB EXPERIMENT DIAGRAMS (SAPONIFICATION & TITRATION)
# ===========================================================================
def plot_saponification_lab(
    title: str = "Thí nghiệm xà phòng hóa chất béo bằng dung dịch NaOH",
    reagent_label: str = "Chất béo + dd NaOH 40%",
    out_path: Optional[Path] = None,
) -> str:
    """Plot a clean lab saponification setup: porcelain dish, stirring rod, tripod, spirit lamp."""
    w, h = 560, 300
    parts: List[str] = []
    parts.append(_text(w / 2, 24, title, size=14, weight="700"))

    cx = 230
    # Porcelain evaporating dish
    parts.append(
        f'  <path d="M {cx - 72} 132 Q {cx - 64} 174 {cx} 176 Q {cx + 64} 174 {cx + 72} 132 Z" '
        f'fill="{PALETTE["surface"]}" stroke="{PALETTE["ink"]}" stroke-width="2"/>'
    )
    # Liquid reaction mixture inside dish
    parts.append(
        f'  <path d="M {cx - 56} 146 Q {cx} 152 {cx + 56} 146 Q {cx + 46} 170 {cx} 172 Q {cx - 46} 170 {cx - 56} 146 Z" '
        f'fill="{PALETTE["amber_soft"]}" stroke="{PALETTE["amber"]}" stroke-width="1.2"/>'
    )
    # Glass stirring rod
    parts.append(f'  <line x1="{cx + 12}" y1="162" x2="{cx + 64}" y2="74" stroke="{PALETTE["blue"]}" stroke-width="3.2" stroke-linecap="round"/>')
    # Steam wisps
    parts.append(f'  <path d="M {cx - 26} 118 Q {cx - 32} 102 {cx - 24} 90" fill="none" stroke="{PALETTE["muted"]}" stroke-width="1.4" stroke-dasharray="3,2"/>')
    parts.append(f'  <path d="M {cx + 2} 114 Q {cx - 4} 98 {cx + 4} 84" fill="none" stroke="{PALETTE["muted"]}" stroke-width="1.4" stroke-dasharray="3,2"/>')

    # Wire gauze & tripod
    parts.append(f'  <line x1="{cx - 86}" y1="178" x2="{cx + 86}" y2="178" stroke="{PALETTE["ink"]}" stroke-width="3.2"/>')
    parts.append(f'  <line x1="{cx - 70}" y1="178" x2="{cx - 90}" y2="262" stroke="{PALETTE["ink"]}" stroke-width="2.4"/>')
    parts.append(f'  <line x1="{cx + 70}" y1="178" x2="{cx + 90}" y2="262" stroke="{PALETTE["ink"]}" stroke-width="2.4"/>')
    # Spirit lamp & flame
    parts.append(f'  <path d="M {cx} 184 Q {cx - 12} 206 {cx} 214 Q {cx + 12} 206 {cx} 184 Z" fill="{PALETTE["amber"]}" stroke="{PALETTE["red"]}" stroke-width="1.2"/>')
    parts.append(f'  <rect x="{cx - 28}" y="220" width="56" height="40" fill="{PALETTE["blue_soft"]}" stroke="{PALETTE["ink"]}" stroke-width="1.8" rx="6"/>')
    parts.append(f'  <rect x="{cx - 8}" y="212" width="16" height="9" fill="#94A3B8" stroke="{PALETTE["ink"]}" stroke-width="1.4"/>')
    parts.append(f'  <line x1="90" y1="262" x2="490" y2="262" stroke="{PALETTE["grid"]}" stroke-width="2"/>')

    # Callout labels on the right
    lx = 365
    callouts = [
        (cx + 56, 86, lx, 86, "Đũa thủy tinh khuấy đều", PALETTE["blue"]),
        (cx + 62, 148, lx, 134, "Bát sứ chịu nhiệt", PALETTE["ink"]),
        (cx + 40, 160, lx, 174, reagent_label, PALETTE["amber"]),
        (cx + 12, 204, lx, 224, "Đun sôi nhẹ, thêm nước cất", PALETTE["red"]),
    ]
    for x1, y1, x2, y2, lbl, col in callouts:
        parts.append(f'  <line x1="{x1}" y1="{y1}" x2="{x2 - 6}" y2="{y2 - 3}" stroke="{col}" stroke-width="1.2" stroke-dasharray="3,2"/>')
        parts.append(_text(x2, y2, lbl, size=11, fill=col, anchor="start", weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


def plot_titration_setup(
    title: str = "Bộ dụng cụ chuẩn độ thể tích bằng dung dịch KMnO₄",
    titrant_label: str = "Burette chứa dd KMnO₄",
    analyte_label: str = "Bình tam giác: dd Fe²⁺ + H₂SO₄ loãng",
    titrant_color: str = "#9333EA",
    analyte_color: str = "#DBEAFE",
    out_path: Optional[Path] = None,
) -> str:
    """Plot a burette + conical flask titration apparatus."""
    w, h = 560, 310
    parts: List[str] = []
    parts.append(_text(w / 2, 24, title, size=14, weight="700"))

    bx = 210
    # Retort stand
    parts.append(f'  <rect x="118" y="264" width="150" height="10" fill="#64748B" rx="2"/>')
    parts.append(f'  <rect x="136" y="54" width="7" height="210" fill="#64748B"/>')
    parts.append(f'  <rect x="143" y="106" width="60" height="7" fill="#94A3B8" stroke="{PALETTE["ink"]}" stroke-width="1"/>')

    # Burette tube
    parts.append(f'  <rect x="{bx - 8}" y="52" width="16" height="114" fill="{PALETTE["bg"]}" stroke="{PALETTE["ink"]}" stroke-width="1.7"/>')
    parts.append(f'  <rect x="{bx - 6.5}" y="76" width="13" height="88" fill="{titrant_color}" fill-opacity="0.38"/>')
    # Scale ticks on burette
    for ytick in range(66, 158, 12):
        parts.append(f'  <line x1="{bx - 8}" y1="{ytick}" x2="{bx - 2}" y2="{ytick}" stroke="{PALETTE["ink"]}" stroke-width="1"/>')
    # Stopcock & tip
    parts.append(f'  <rect x="{bx - 13}" y="166" width="26" height="8" fill="{PALETTE["amber"]}" stroke="{PALETTE["ink"]}" stroke-width="1.2" rx="2"/>')
    parts.append(f'  <path d="M {bx - 4} 174 L {bx} 188 L {bx + 4} 174 Z" fill="{PALETTE["bg"]}" stroke="{PALETTE["ink"]}" stroke-width="1.3"/>')
    # Falling drop
    parts.append(f'  <circle cx="{bx}" cy="195" r="2.5" fill="{titrant_color}"/>')

    # Erlenmeyer flask
    parts.append(
        f'  <path d="M {bx - 12} 202 L {bx - 12} 218 L {bx - 42} 262 L {bx + 42} 262 L {bx + 12} 218 L {bx + 12} 202 Z" '
        f'fill="{PALETTE["bg"]}" stroke="{PALETTE["ink"]}" stroke-width="1.9" stroke-linejoin="round"/>'
    )
    parts.append(
        f'  <path d="M {bx - 28} 240 L {bx + 28} 240 L {bx + 40} 260 L {bx - 40} 260 Z" '
        f'fill="{analyte_color}" stroke="{PALETTE["blue"]}" stroke-width="1"/>'
    )

    # Labels
    lx = 300
    items = [
        (bx + 10, 96, lx, 94, titrant_label, PALETTE["ink"]),
        (bx + 15, 170, lx, 166, "Khóa điều chỉnh nhỏ giọt", PALETTE["amber"]),
        (bx + 36, 248, lx, 244, analyte_label, PALETTE["blue"]),
    ]
    for x1, y1, x2, y2, lbl, col in items:
        parts.append(f'  <line x1="{x1}" y1="{y1}" x2="{x2 - 8}" y2="{y2 - 3}" stroke="{col}" stroke-width="1.2" stroke-dasharray="3,2"/>')
        parts.append(_text(x2, y2, lbl, size=11, fill=col, anchor="start", weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


# ===========================================================================
# 4. INDUSTRIAL PROCESS FLOWCHARTS
# ===========================================================================
def plot_industrial_flow(
    title: str,
    boxes: Sequence[Tuple[float, float, float, float, str, str, str]],
    arrows: Sequence[Tuple],
    subtitle: str = "",
    out_path: Optional[Path] = None,
) -> str:
    """Generic clean academic industrial process flowchart (Solvay, lime kiln, brine electrolysis).

    boxes: (x, y, w, h, line1, line2, fill_color)
    arrows: (x1, y1, x2, y2, label, color_key) or (x1, y1, x2, y2, label, color_key, lx, ly, anchor)
    """
    w, h = 580, 290
    parts: List[str] = []
    parts.append(_text(w / 2, 24, title, size=14, weight="700"))
    if subtitle:
        parts.append(_text(w / 2, 43, subtitle, size=11, fill=PALETTE["muted"], weight="600"))

    for x, y, bw, bh, line1, line2, fill in boxes:
        parts.append(
            f'  <rect x="{x:.1f}" y="{y:.1f}" width="{bw:.1f}" height="{bh:.1f}" '
            f'fill="{fill}" stroke="{PALETTE["ink"]}" stroke-width="1.5" rx="8"/>'
        )
        if line2:
            parts.append(_text(x + bw / 2, y + bh / 2 - 4, line1, size=11, weight="700"))
            parts.append(_text(x + bw / 2, y + bh / 2 + 13, line2, size=10, fill=PALETTE["muted"], weight="600"))
        else:
            parts.append(_text(x + bw / 2, y + bh / 2 + 4, line1, size=11, weight="700"))

    for arr in arrows:
        x1, y1, x2, y2, lbl, col_key = arr[:6]
        col = PALETTE.get(col_key, PALETTE["ink"])
        marker = f"arr-{col_key}" if col_key in ("blue", "teal", "amber") else "arr-ink"
        parts.append(
            f'  <line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
            f'stroke="{col}" stroke-width="1.8" marker-end="url(#{marker})"/>'
        )
        if lbl:
            if len(arr) >= 9:
                lx, ly, anchor = arr[6], arr[7], arr[8]
            else:
                mx, my = (x1 + x2) / 2, (y1 + y2) / 2
                dy = -9 if abs(y2 - y1) < 15 else 0
                dx = 8 if abs(x2 - x1) < 15 else 0
                lx, ly = mx + dx, my + dy
                anchor = "start" if dx > 0 else "middle"
            parts.append(_text(lx, ly, lbl, size=10, fill=col, anchor=anchor, weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(parts))
    return _save_svg(svg, out_path)


def plot_solvay_process(out_path: Optional[Path] = None) -> str:
    """Plot the Solvay industrial process for producing NaHCO3 and Na2CO3 (zero crossing arrows)."""
    boxes = [
        (18, 70, 140, 54, "Nguyên liệu đầu", "NaCl + H₂O + NH₃", PALETTE["blue_soft"]),
        (218, 70, 162, 54, "Tháp carbonate hóa", "Sục CO₂ → NaHCO₃ ↓", PALETTE["teal_soft"]),
        (430, 70, 132, 54, "Lò nung (t°)", "2NaHCO₃ → Na₂CO₃", PALETTE["amber_soft"]),
        (18, 200, 140, 54, "Tái sinh NH₃", "NH₄Cl + Ca(OH)₂", PALETTE["surface"]),
        (218, 200, 162, 54, "Lò nung đá vôi", "CaCO₃ → CaO + CO₂", PALETTE["red_soft"]),
        (430, 200, 132, 54, "Phụ phẩm", "Dung dịch CaCl₂", PALETTE["surface"]),
    ]
    arrows = [
        (158, 97, 214, 97, "", "blue"),
        (380, 97, 426, 97, "Lọc", "teal", 403, 88, "middle"),
        (88, 200, 88, 128, "Tuần hoàn NH₃", "blue", 80, 166, "end"),
        (299, 200, 299, 128, "Khí CO₂", "amber", 308, 166, "start"),
        (218, 227, 162, 227, "Ca(OH)₂", "amber", 189, 218, "middle"),
        (236, 124, 154, 196, "dd NH₄Cl", "ink", 206, 174, "start"),
        (380, 227, 426, 227, "", "ink"),
    ]
    return plot_industrial_flow(
        title="Sơ đồ tóm tắt quy trình Solvay sản xuất soda (Na₂CO₃)",
        boxes=boxes,
        arrows=arrows,
        subtitle="Tuần hoàn khí NH₃ và một phần CO₂ giúp hạ giá thành sản xuất",
        out_path=out_path,
    )


def plot_lime_kiln_process(out_path: Optional[Path] = None) -> str:
    """Plot industrial lime kiln process (CaCO3 + coal -> CaO + CO2)."""
    boxes = [
        (20, 74, 144, 56, "Nguyên liệu nạp lò", "Đá vôi (CaCO₃) + Than", PALETTE["blue_soft"]),
        (220, 74, 156, 56, "Lò nung (900–1000 °C)", "C + O₂ → CO₂ (tỏa nhiệt)", PALETTE["amber_soft"]),
        (426, 74, 134, 56, "Sản phẩm chính", "Vôi sống (CaO)", PALETTE["teal_soft"]),
        (20, 198, 144, 54, "Không khí cấp gió", "Cung cấp O₂ đốt than", PALETTE["surface"]),
        (220, 198, 156, 54, "Phân hủy nhiệt", "CaCO₃ ⇌ CaO + CO₂", PALETTE["red_soft"]),
        (426, 198, 134, 54, "Khí thải xử lí", "CO₂ (và vết SO₂)", PALETTE["surface"]),
    ]
    arrows = [
        (164, 102, 216, 102, "Nạp liệu", "blue", 190, 93, "middle"),
        (298, 130, 298, 194, "Cấp nhiệt", "amber", 307, 165, "start"),
        (376, 102, 422, 102, "Lấy vôi", "teal", 399, 93, "middle"),
        (376, 225, 422, 225, "Hút khí", "ink", 399, 216, "middle"),
        (164, 198, 224, 134, "Khí O₂", "ink", 180, 156, "end"),
    ]
    return plot_industrial_flow(
        title="Sơ đồ nguyên lí lò nung vôi công nghiệp",
        boxes=boxes,
        arrows=arrows,
        subtitle="Nhiệt tỏa ra từ đốt than cung cấp cho phản ứng thu nhiệt phân hủy CaCO₃",
        out_path=out_path,
    )


def plot_brine_electrolysis_process(out_path: Optional[Path] = None) -> str:
    """Plot brine electrolysis for swimming pool water sanitization (NaCl -> NaClO / HOCl)."""
    boxes = [
        (18, 82, 136, 56, "Nước muối đầu vào", "dd NaCl (3–5 g/L)", PALETTE["blue_soft"]),
        (216, 82, 148, 56, "Buồng điện phân", "Không màng ngăn (DC)", PALETTE["amber_soft"]),
        (426, 82, 136, 56, "Nước khử trùng", "Chứa NaClO / HOCl", PALETTE["teal_soft"]),
        (216, 198, 148, 54, "Khí phụ thoát ra", "Khí H₂ (thoát an toàn)", PALETTE["surface"]),
        (426, 198, 136, 54, "Kiểm soát pH", "pH = 7,2 – 7,6 (tối ưu)", PALETTE["blue_soft"]),
    ]
    arrows = [
        (154, 110, 212, 110, "Bơm vào", "blue", 183, 100, "middle"),
        (364, 110, 422, 110, "Cl₂/NaOH", "teal", 393, 100, "middle"),
        (290, 138, 290, 194, "Cathode (−)", "ink", 299, 170, "start"),
        (494, 138, 494, 194, "Cân bằng", "blue", 503, 170, "start"),
    ]
    return plot_industrial_flow(
        title="Sơ đồ hệ thống điện phân muối ăn xử lí nước bể bơi",
        boxes=boxes,
        arrows=arrows,
        subtitle="2NaCl + 2H₂O → 2NaOH + H₂ + Cl₂;  Cl₂ + 2NaOH → NaCl + NaClO + H₂O",
        out_path=out_path,
    )


def plot_haber_bosch_process(out_path: Optional[Path] = None) -> str:
    """Plot Haber-Bosch ammonia synthesis industrial flow."""
    boxes = [
        (18, 76, 138, 56, "Khí đầu vào", "N₂ + 3H₂ (tỉ lệ 1:3)", PALETTE["blue_soft"]),
        (216, 76, 152, 56, "Tháp tổng hợp", "Fe xúc tác, 450 °C, 200 bar", PALETTE["amber_soft"]),
        (428, 76, 134, 56, "Tháp làm lạnh", "Hóa lỏng NH₃ tách ra", PALETTE["teal_soft"]),
        (216, 198, 152, 54, "Khí chưa phản ứng", "N₂, H₂ dư tuần hoàn", PALETTE["surface"]),
        (428, 198, 134, 54, "Sản phẩm lỏng", "Ammonia lỏng (NH₃)", PALETTE["teal_soft"]),
    ]
    arrows = [
        (156, 104, 212, 104, "Nén khí", "blue", 184, 94, "middle"),
        (368, 104, 424, 104, "Hỗn hợp khí", "amber", 396, 94, "middle"),
        (495, 132, 495, 194, "Thu NH₃", "teal", 503, 166, "start"),
        (428, 126, 368, 206, "Tách khí dư", "ink", 408, 176, "start"),
        (292, 198, 292, 136, "Tuần hoàn", "blue", 284, 168, "end"),
    ]
    return plot_industrial_flow(
        title="Sơ đồ quy trình Haber – Bosch tổng hợp ammonia (NH₃)",
        boxes=boxes,
        arrows=arrows,
        subtitle="N₂(g) + 3H₂(g) ⇌ 2NH₃(g)   (ΔrH°298 = −91,8 kJ)",
        out_path=out_path,
    )


def plot_contact_h2so4_process(out_path: Optional[Path] = None) -> str:
    """Plot industrial Contact Process for sulfuric acid (H2SO4)."""
    boxes = [
        (18, 76, 136, 56, "Lò đốt lưu huỳnh", "S hoặc FeS₂ + O₂ → SO₂", PALETTE["red_soft"]),
        (214, 76, 156, 56, "Tháp tiếp xúc", "2SO₂ + O₂ ⇌ 2SO₃ (V₂O₅)", PALETTE["amber_soft"]),
        (428, 76, 134, 56, "Tháp hấp thụ", "SO₃ + H₂SO₄ đặc → Oleum", PALETTE["teal_soft"]),
        (428, 198, 134, 54, "Pha loãng oleum", "H₂SO₄·nSO₃ + nH₂O", PALETTE["blue_soft"]),
        (214, 198, 156, 54, "Sản phẩm công nghiệp", "Dung dịch H₂SO₄ đặc", PALETTE["surface"]),
    ]
    arrows = [
        (154, 104, 210, 104, "Khí SO₂", "amber", 182, 94, "middle"),
        (370, 104, 424, 104, "Khí SO₃", "teal", 397, 94, "middle"),
        (495, 132, 495, 194, "H₂SO₄ 98%", "teal", 503, 166, "start"),
        (428, 225, 374, 225, "Thu H₂SO₄", "blue", 401, 215, "middle"),
    ]
    return plot_industrial_flow(
        title="Sơ đồ sản xuất sulfuric acid (H₂SO₄) theo phương pháp tiếp xúc",
        boxes=boxes,
        arrows=arrows,
        subtitle="2SO₂(g) + O₂(g) ⇌ 2SO₃(g) (xúc tác V₂O₅, 450 °C, ΔrH°298 = −197,8 kJ)",
        out_path=out_path,
    )
