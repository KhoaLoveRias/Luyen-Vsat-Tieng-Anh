"""Pure-XML SVG generator for V-SAT Physics diagrams (< 15 KB/file, crisp typography)."""

from __future__ import annotations

import math
import os
import xml.sax.saxutils as saxutils
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

from .utils import fmt_vn

FONT_SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

PALETTE = {
    "bg": "#ffffff",
    "axis": "#1e293b",
    "grid": "#cbd5e1",
    "text": "#0f172a",
    "muted": "#475569",
    "primary": "#0284c7",
    "secondary": "#0f766e",
    "accent": "#ea580c",
    "danger": "#dc2626",
    "blue_soft": "#eff6ff",
    "red_soft": "#fef2f2",
    "amber_soft": "#fffbeb",
    "slate_soft": "#f8fafc",
}


def _esc(text: str) -> str:
    return saxutils.escape(str(text))


def _save_svg(svg_content: str, out_path: Optional[str]) -> str:
    """Optionally write SVG to `out_path` and return the XML string."""
    if out_path:
        p = Path(out_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(svg_content, encoding="utf-8")
    return svg_content


def _svg_wrapper(width: int, height: int, aria_label: str, body: str, defs: str = "") -> str:
    default_defs = (
        '  <defs>\n'
        '    <marker id="arr-axis" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6" markerHeight="6" orient="auto-start-reverse">\n'
        f'      <path d="M 0 1 L 10 5 L 0 9 z" fill="{PALETTE["axis"]}"/>\n'
        '    </marker>\n'
        '    <marker id="arr-curve" viewBox="0 0 10 10" refX="7" refY="5" '
        'markerWidth="6.5" markerHeight="6.5" orient="auto">\n'
        f'      <path d="M 0 1 L 10 5 L 0 9 z" fill="{PALETTE["primary"]}"/>\n'
        '    </marker>\n'
        '    <marker id="arr-accent" viewBox="0 0 10 10" refX="7" refY="5" '
        'markerWidth="6.5" markerHeight="6.5" orient="auto">\n'
        f'      <path d="M 0 1 L 10 5 L 0 9 z" fill="{PALETTE["accent"]}"/>\n'
        '    </marker>\n'
        '    <marker id="arr-teal" viewBox="0 0 10 10" refX="7" refY="5" '
        'markerWidth="6.5" markerHeight="6.5" orient="auto">\n'
        f'      <path d="M 0 1 L 10 5 L 0 9 z" fill="{PALETTE["secondary"]}"/>\n'
        '    </marker>\n'
        f'{defs}'
        '  </defs>\n'
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" role="img" aria-label="{_esc(aria_label)}">\n'
        f'  <rect width="{width}" height="{height}" fill="{PALETTE["bg"]}" rx="8"/>\n'
        f'{default_defs}'
        f'{body}\n'
        '</svg>\n'
    )


def _mid_arrow_svg(x1: float, y1: float, x2: float, y2: float, color: str = "#0284c7") -> str:
    """Draw a crisp small directional triangle arrow at the midpoint of segment (x1,y1)->(x2,y2)."""
    mx, my = (x1 + x2) / 2.0, (y1 + y2) / 2.0
    ang = math.atan2(y2 - y1, x2 - x1)
    size = 8.0
    p1x = mx + size * 0.6 * math.cos(ang)
    p1y = my + size * 0.6 * math.sin(ang)
    p2x = mx - size * 0.55 * math.cos(ang - 0.55)
    p2y = my - size * 0.55 * math.sin(ang - 0.55)
    p3x = mx - size * 0.55 * math.cos(ang + 0.55)
    p3y = my - size * 0.55 * math.sin(ang + 0.55)
    return (
        f'  <polygon points="{p1x:.1f},{p1y:.1f} {p2x:.1f},{p2y:.1f} {p3x:.1f},{p3y:.1f}" '
        f'fill="{color}"/>'
    )


def _dedupe_ticks(values: Sequence[float], min_gap: float) -> List[float]:
    """Keep sorted unique tick values without overlapping labels."""
    uniq: List[float] = []
    for v in sorted(set(round(float(x), 6) for x in values if float(x) > 0)):
        if not uniq or abs(v - uniq[-1]) >= min_gap:
            uniq.append(v)
    return uniq


def _state_label_offset(
    px: float,
    py: float,
    cx: float,
    cy: float,
    radius: float = 19.0,
) -> Tuple[float, float]:
    """Place state badge '(k)' slightly outside the polygon centroid so it never overlaps lines."""
    dx, dy = px - cx, py - cy
    dist = math.hypot(dx, dy)
    if dist < 1e-3:
        return px + 14.0, py - 14.0
    return px + radius * (dx / dist), py + radius * (dy / dist)


# ---------------------------------------------------------------------------
# 1. Ideal Gas Cycle Diagrams: (p-V), (p-T), (V-T)
# ---------------------------------------------------------------------------
def _plot_gas_2d_cycle(
    states: Sequence[Tuple[str, float, float]],
    transitions: Sequence[Tuple[int, int, str]],
    x_label: str,
    y_label: str,
    aria_label: str,
    out_path: Optional[str] = None,
    x_decimals: int = 1,
    y_decimals: int = 1,
    extend_origin_types: Sequence[str] = (),
    title: Optional[str] = None,
) -> str:
    """Shared plotter for (p-V), (p-T), and (V-T) diagrams with exact coordinate mapping."""
    W, H = 560, 330
    left, right, top, bottom = 78.0, 505.0, 44.0, 272.0

    xs = [float(s[1]) for s in states]
    ys = [float(s[2]) for s in states]
    x_max = max(xs) * 1.22
    y_max = max(ys) * 1.22

    def map_x(v: float) -> float:
        return left + (v / x_max) * (right - left)

    def map_y(v: float) -> float:
        return bottom - (v / y_max) * (bottom - top)

    parts: List[str] = []

    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" '
            f'font-family="{FONT_SANS}" font-size="13" font-weight="700" '
            f'fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Projection dashed lines & axis ticks
    x_ticks = _dedupe_ticks(xs, x_max * 0.04)
    y_ticks = _dedupe_ticks(ys, y_max * 0.04)

    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1.2" stroke-dasharray="4 4">')
    for _, xv, yv in states:
        px, py = map_x(xv), map_y(yv)
        parts.append(f'    <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
        parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 10:.1f}" x2="{left:.1f}" y2="{top - 16:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 10:.1f}" y1="{bottom:.1f}" x2="{right + 22:.1f}" y2="{bottom:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <text x="{left + 10:.1f}" y="{top - 6:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(y_label)}</text>'
    )
    parts.append(
        f'  <text x="{right + 20:.1f}" y="{bottom + 24:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13.5" font-weight="700" '
        f'fill="{PALETTE["text"]}">{_esc(x_label)}</text>'
    )
    parts.append(
        f'  <text x="{left - 10:.1f}" y="{bottom + 17:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13" font-weight="700" fill="{PALETTE["muted"]}">O</text>'
    )

    # Tick marks & numbers
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="12" font-weight="700" fill="{PALETTE["text"]}">')
    for xv in x_ticks:
        px = map_x(xv)
        parts.append(
            f'    <line x1="{px:.1f}" y1="{bottom - 4:.1f}" x2="{px:.1f}" y2="{bottom + 4:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{px:.1f}" y="{bottom + 21:.1f}" text-anchor="middle">'
            f'{_esc(fmt_vn(xv, decimals=x_decimals))}</text>'
        )
    for yv in y_ticks:
        py = map_y(yv)
        parts.append(
            f'    <line x1="{left - 4:.1f}" y1="{py:.1f}" x2="{left + 4:.1f}" y2="{py:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">'
            f'{_esc(fmt_vn(yv, decimals=y_decimals))}</text>'
        )
    parts.append("  </g>")

    # Transitions (curves & arrows)
    for i_start, i_end, ttype in transitions:
        _, x1, y1 = states[i_start]
        _, x2, y2 = states[i_end]
        px1, py1 = map_x(x1), map_y(y1)
        px2, py2 = map_x(x2), map_y(y2)

        if ttype in extend_origin_types:
            # Dashed extension from origin O to the closer endpoint
            d1 = math.hypot(x1, y1)
            d2 = math.hypot(x2, y2)
            nx, ny = (px1, py1) if d1 <= d2 else (px2, py2)
            parts.append(
                f'  <line x1="{left:.1f}" y1="{bottom:.1f}" x2="{nx:.1f}" y2="{ny:.1f}" '
                f'stroke="{PALETTE["muted"]}" stroke-width="1.4" stroke-dasharray="5 4"/>'
            )

        if ttype == "isothermal" and abs(x1 * y1 - x2 * y2) <= 0.05 * max(x1 * y1, x2 * y2, 1e-6):
            # True hyperbola y = C / x
            c_val = 0.5 * (x1 * y1 + x2 * y2)
            n_seg = 24
            pts: List[Tuple[float, float]] = []
            for k in range(n_seg + 1):
                frac = k / float(n_seg)
                xv = x1 + frac * (x2 - x1)
                yv = c_val / xv
                pts.append((map_x(xv), map_y(yv)))
            d_cmds = [f"M {pts[0][0]:.1f} {pts[0][1]:.1f}"] + [
                f"L {px:.1f} {py:.1f}" for px, py in pts[1:]
            ]
            parts.append(
                f'  <path d="{" ".join(d_cmds)}" fill="none" stroke="{PALETTE["primary"]}" '
                f'stroke-width="2.8" stroke-linecap="round"/>'
            )
            mid_i = n_seg // 2
            parts.append(
                _mid_arrow_svg(
                    pts[mid_i - 1][0],
                    pts[mid_i - 1][1],
                    pts[mid_i + 1][0],
                    pts[mid_i + 1][1],
                    PALETTE["primary"],
                )
            )
        else:
            parts.append(
                f'  <line x1="{px1:.1f}" y1="{py1:.1f}" x2="{px2:.1f}" y2="{py2:.1f}" '
                f'stroke="{PALETTE["primary"]}" stroke-width="2.8" stroke-linecap="round"/>'
            )
            parts.append(_mid_arrow_svg(px1, py1, px2, py2, PALETTE["primary"]))

    # State points and badges
    cx = sum(map_x(s[1]) for s in states) / len(states)
    cy = sum(map_y(s[2]) for s in states) / len(states)
    for label, xv, yv in states:
        px, py = map_x(xv), map_y(yv)
        lx, ly = _state_label_offset(px, py, cx, cy, radius=20.0)
        lx = max(left + 14.0, min(right + 14.0, lx))
        ly = max(top + 8.0, min(bottom - 10.0, ly))
        parts.append(
            f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4.8" fill="{PALETTE["primary"]}" '
            f'stroke="#ffffff" stroke-width="2"/>'
        )
        parts.append(
            f'  <text x="{lx:.1f}" y="{ly + 4:.1f}" text-anchor="middle" '
            f'font-family="{FONT_SANS}" font-size="13" font-weight="800" '
            f'fill="{PALETTE["text"]}">({_esc(label)})</text>'
        )

    svg = _svg_wrapper(W, H, aria_label, "\n".join(parts))
    return _save_svg(svg, out_path)


def plot_pv_cycle(
    states: Sequence[Tuple[str, float, float]],
    transitions: Sequence[Tuple[int, int, str]],
    out_path: Optional[str] = None,
    unit_p: str = "atm",
    unit_v: str = "L",
    v_decimals: int = 1,
    p_decimals: int = 1,
    title: Optional[str] = None,
) -> str:
    """Plot ideal gas (p-V) diagram. Each state is (label, V, p)."""
    return _plot_gas_2d_cycle(
        states=states,
        transitions=transitions,
        x_label=f"V ({unit_v})",
        y_label=f"p ({unit_p})",
        aria_label="Đồ thị biến đổi trạng thái khí lí tưởng trong hệ tọa độ (p, V)",
        out_path=out_path,
        x_decimals=v_decimals,
        y_decimals=p_decimals,
        title=title,
    )


def plot_pt_cycle(
    states: Sequence[Tuple[str, float, float]],
    transitions: Sequence[Tuple[int, int, str]],
    out_path: Optional[str] = None,
    unit_p: str = "atm",
    unit_t: str = "K",
    t_decimals: int = 0,
    p_decimals: int = 1,
    title: Optional[str] = None,
) -> str:
    """Plot ideal gas (p-T) diagram. Each state is (label, T, p)."""
    return _plot_gas_2d_cycle(
        states=states,
        transitions=transitions,
        x_label=f"T ({unit_t})",
        y_label=f"p ({unit_p})",
        aria_label="Đồ thị biến đổi trạng thái khí lí tưởng trong hệ tọa độ (p, T)",
        out_path=out_path,
        x_decimals=t_decimals,
        y_decimals=p_decimals,
        extend_origin_types=("isochoric",),
        title=title,
    )


def plot_vt_cycle(
    states: Sequence[Tuple[str, float, float]],
    transitions: Sequence[Tuple[int, int, str]],
    out_path: Optional[str] = None,
    unit_v: str = "L",
    unit_t: str = "K",
    t_decimals: int = 0,
    v_decimals: int = 1,
    title: Optional[str] = None,
) -> str:
    """Plot ideal gas (V-T) diagram. Each state is (label, T, V)."""
    return _plot_gas_2d_cycle(
        states=states,
        transitions=transitions,
        x_label=f"T ({unit_t})",
        y_label=f"V ({unit_v})",
        aria_label="Đồ thị biến đổi trạng thái khí lí tưởng trong hệ tọa độ (V, T)",
        out_path=out_path,
        x_decimals=t_decimals,
        y_decimals=v_decimals,
        extend_origin_types=("isobaric",),
        title=title,
    )


# ---------------------------------------------------------------------------
# 2. Temperature vs Time (t - tau) Diagrams
# ---------------------------------------------------------------------------
def plot_heating_curve_ph(
    tau_p: float,
    temp_p: float,
    tau_h: float,
    temp_h: float,
    out_path: Optional[str] = None,
    tau_unit: str = "s",
    temp_unit: str = "°C",
    label_p: str = "P",
    label_h: str = "H",
    title: Optional[str] = None,
) -> str:
    """Plot linear liquid heating graph (t - tau) with two highlighted points P and H."""
    W, H = 560, 320
    left, right, top, bottom = 78.0, 505.0, 44.0, 265.0

    slope = (temp_h - temp_p) / (tau_h - tau_p)
    temp_0 = temp_p - slope * tau_p
    tau_max = tau_h * 1.22
    temp_end = temp_0 + slope * tau_max
    temp_min = 0.0
    temp_max = max(temp_end, temp_h) * 1.15

    def map_x(t: float) -> float:
        return left + (t / tau_max) * (right - left)

    def map_y(temp: float) -> float:
        return bottom - ((temp - temp_min) / (temp_max - temp_min)) * (bottom - top)

    px_p, py_p = map_x(tau_p), map_y(temp_p)
    px_h, py_h = map_x(tau_h), map_y(temp_h)
    px_0, py_0 = map_x(0.0), map_y(max(0.0, temp_0))
    px_e, py_e = map_x(tau_max * 0.94), map_y(temp_0 + slope * (tau_max * 0.94))

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Dashed coordinate projections for P and H
    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1.3" stroke-dasharray="4 4">')
    for px, py in ((px_p, py_p), (px_h, py_h)):
        parts.append(f'    <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
        parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 10:.1f}" x2="{left:.1f}" y2="{top - 16:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 10:.1f}" y1="{bottom:.1f}" x2="{right + 22:.1f}" y2="{bottom:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <text x="{left + 10:.1f}" y="{top - 6:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="700" fill="{PALETTE["text"]}">t ({_esc(temp_unit)})</text>'
    )
    parts.append(
        f'  <text x="{right + 20:.1f}" y="{bottom + 24:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13.5" font-weight="700" '
        f'fill="{PALETTE["text"]}">τ ({_esc(tau_unit)})</text>'
    )
    parts.append(
        f'  <text x="{left - 10:.1f}" y="{bottom + 17:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13" font-weight="700" fill="{PALETTE["muted"]}">0</text>'
    )

    # Ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="12" font-weight="700" fill="{PALETTE["text"]}">')
    for tv, px in ((tau_p, px_p), (tau_h, px_h)):
        parts.append(
            f'    <line x1="{px:.1f}" y1="{bottom - 4:.1f}" x2="{px:.1f}" y2="{bottom + 4:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{px:.1f}" y="{bottom + 21:.1f}" text-anchor="middle">'
            f'{_esc(fmt_vn(tv, decimals=1))}</text>'
        )
    y_vals = [(temp_p, py_p), (temp_h, py_h)]
    if temp_0 > 0 and abs(py_0 - py_p) > 16 and abs(py_0 - bottom) > 14:
        y_vals.append((temp_0, py_0))
    for tv, py in y_vals:
        parts.append(
            f'    <line x1="{left - 4:.1f}" y1="{py:.1f}" x2="{left + 4:.1f}" y2="{py:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">'
            f'{_esc(fmt_vn(tv, decimals=1))}</text>'
        )
    parts.append("  </g>")

    # Heating line
    parts.append(
        f'  <line x1="{px_0:.1f}" y1="{py_0:.1f}" x2="{px_e:.1f}" y2="{py_e:.1f}" '
        f'stroke="{PALETTE["accent"]}" stroke-width="3.0" stroke-linecap="round"/>'
    )

    # Points P and H
    for lbl, px, py in ((label_p, px_p, py_p), (label_h, px_h, py_h)):
        parts.append(
            f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="5.2" fill="{PALETTE["primary"]}" '
            f'stroke="#ffffff" stroke-width="2"/>'
        )
        parts.append(
            f'  <text x="{px - 10:.1f}" y="{py - 11:.1f}" text-anchor="end" '
            f'font-family="{FONT_SANS}" font-size="14" font-weight="800" '
            f'fill="{PALETTE["primary"]}">{_esc(lbl)}</text>'
        )

    svg = _svg_wrapper(
        W,
        H,
        f"Đồ thị nhiệt độ theo thời gian đun nóng chất lỏng qua hai điểm {label_p} và {label_h}",
        "\n".join(parts),
    )
    return _save_svg(svg, out_path)


def plot_melting_comparison(
    t_start: float,
    t_melt: float,
    t_end: float,
    tau1: float,
    tau2: float,
    tau3: float,
    out_path: Optional[str] = None,
    tau_unit: str = "phút",
    show_amorphous: bool = True,
    title: Optional[str] = None,
) -> str:
    """Plot melting (t - tau) graph: crystalline solid (plateau at t_melt) vs optional amorphous curve."""
    W, H = 560, 330
    left, right, top, bottom = 78.0, 505.0, 48.0, 270.0

    tau_max = tau3 * 1.15
    y_min = min(0.0, t_start - 10.0)
    y_max = t_end * 1.16

    def map_x(tau: float) -> float:
        return left + (tau / tau_max) * (right - left)

    def map_y(temp: float) -> float:
        return bottom - ((temp - y_min) / (y_max - y_min)) * (bottom - top)

    p0 = (map_x(0.0), map_y(t_start))
    p1 = (map_x(tau1), map_y(t_melt))
    p2 = (map_x(tau2), map_y(t_melt))
    p3 = (map_x(tau3), map_y(t_end))

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Dashed guides
    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1.2" stroke-dasharray="4 4">')
    for px, py in (p1, p2, p3):
        parts.append(f'    <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
    parts.append(f'    <line x1="{left:.1f}" y1="{p1[1]:.1f}" x2="{p1[0]:.1f}" y2="{p1[1]:.1f}"/>')
    parts.append(f'    <line x1="{left:.1f}" y1="{p3[1]:.1f}" x2="{p3[0]:.1f}" y2="{p3[1]:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 10:.1f}" x2="{left:.1f}" y2="{top - 16:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 10:.1f}" y1="{bottom:.1f}" x2="{right + 22:.1f}" y2="{bottom:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <text x="{left + 10:.1f}" y="{top - 6:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="700" fill="{PALETTE["text"]}">t (°C)</text>'
    )
    parts.append(
        f'  <text x="{right + 20:.1f}" y="{bottom + 24:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13.5" font-weight="700" '
        f'fill="{PALETTE["text"]}">τ ({_esc(tau_unit)})</text>'
    )

    # Ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="12" font-weight="700" fill="{PALETTE["text"]}">')
    for tv, px in ((tau1, p1[0]), (tau2, p2[0]), (tau3, p3[0])):
        parts.append(
            f'    <line x1="{px:.1f}" y1="{bottom - 4:.1f}" x2="{px:.1f}" y2="{bottom + 4:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{px:.1f}" y="{bottom + 21:.1f}" text-anchor="middle">'
            f'{_esc(fmt_vn(tv, decimals=1))}</text>'
        )
    for tv, py in ((t_start, p0[1]), (t_melt, p1[1]), (t_end, p3[1])):
        parts.append(
            f'    <line x1="{left - 4:.1f}" y1="{py:.1f}" x2="{left + 4:.1f}" y2="{py:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">'
            f'{_esc(fmt_vn(tv, decimals=0))}</text>'
        )
    parts.append("  </g>")

    # Crystalline curve (A -> B -> C -> D)
    parts.append(
        f'  <polyline points="{p0[0]:.1f},{p0[1]:.1f} {p1[0]:.1f},{p1[1]:.1f} '
        f'{p2[0]:.1f},{p2[1]:.1f} {p3[0]:.1f},{p3[1]:.1f}" '
        f'fill="none" stroke="{PALETTE["primary"]}" stroke-width="3.0" '
        f'stroke-linejoin="round" stroke-linecap="round"/>'
    )

    # Optional amorphous comparison curve (smooth S-like rise without plateau)
    if show_amorphous:
        c1x = map_x(tau1 * 0.9)
        c1y = map_y(t_start + (t_end - t_start) * 0.28)
        c2x = map_x(tau2 * 0.95)
        c2y = map_y(t_start + (t_end - t_start) * 0.65)
        am_end = (map_x(tau3), map_y(t_end * 0.94))
        parts.append(
            f'  <path d="M {p0[0]:.1f} {p0[1]:.1f} C {c1x:.1f} {c1y:.1f}, {c2x:.1f} {c2y:.1f}, '
            f'{am_end[0]:.1f} {am_end[1]:.1f}" fill="none" stroke="{PALETTE["accent"]}" '
            f'stroke-width="2.6" stroke-dasharray="7 4" stroke-linecap="round"/>'
        )
        # Legend box top-left inside plot
        lx, ly = left + 16.0, top + 6.0
        parts.append(
            f'  <rect x="{lx:.1f}" y="{ly:.1f}" width="178" height="48" rx="6" '
            f'fill="{PALETTE["slate_soft"]}" stroke="{PALETTE["grid"]}" stroke-width="1"/>'
        )
        parts.append(
            f'  <line x1="{lx + 10:.1f}" y1="{ly + 16:.1f}" x2="{lx + 38:.1f}" y2="{ly + 16:.1f}" '
            f'stroke="{PALETTE["primary"]}" stroke-width="3"/>'
        )
        parts.append(
            f'  <text x="{lx + 46:.1f}" y="{ly + 20:.1f}" font-family="{FONT_SANS}" '
            f'font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">Chất rắn kết tinh (I)</text>'
        )
        parts.append(
            f'  <line x1="{lx + 10:.1f}" y1="{ly + 35:.1f}" x2="{lx + 38:.1f}" y2="{ly + 35:.1f}" '
            f'stroke="{PALETTE["accent"]}" stroke-width="2.6" stroke-dasharray="6 3"/>'
        )
        parts.append(
            f'  <text x="{lx + 46:.1f}" y="{ly + 39:.1f}" font-family="{FONT_SANS}" '
            f'font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">Chất rắn vô định hình (II)</text>'
        )

    # Key points A, B, C, D
    labels = [("A", p0, 12, 14), ("B", p1, -6, -11), ("C", p2, 8, -11), ("D", p3, -4, -11)]
    for lbl, (px, py), dx, dy in labels:
        parts.append(
            f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4.5" fill="{PALETTE["primary"]}" '
            f'stroke="#ffffff" stroke-width="2"/>'
        )
        parts.append(
            f'  <text x="{px + dx:.1f}" y="{py + dy:.1f}" text-anchor="middle" '
            f'font-family="{FONT_SANS}" font-size="12.5" font-weight="800" '
            f'fill="{PALETTE["text"]}">{lbl}</text>'
        )

    aria = (
        "Đồ thị quá trình nóng chảy của chất rắn kết tinh và chất rắn vô định hình"
        if show_amorphous
        else "Đồ thị nhiệt độ theo thời gian của quá trình nóng chảy chất rắn kết tinh"
    )
    svg = _svg_wrapper(W, H, aria, "\n".join(parts))
    return _save_svg(svg, out_path)


# ---------------------------------------------------------------------------
# 3. Radioactive Decay Curve N(t) or H(t)
# ---------------------------------------------------------------------------
def plot_radioactive_decay(
    y0: float,
    half_life: float,
    out_path: Optional[str] = None,
    mode: str = "N",
    t_unit: str = "ngày",
    y_unit: str = "× 10²⁰ hạt",
    n_half_lives: int = 3,
    y_decimals: int = 1,
    t_decimals: int = 1,
    title: Optional[str] = None,
) -> str:
    """Plot exponential radioactive decay curve N(t) or H(t) with exact half-life markers."""
    W, H = 560, 325
    left, right, top, bottom = 84.0, 508.0, 44.0, 268.0

    t_max = half_life * (n_half_lives + 0.35)
    y_max = y0 * 1.16

    def map_x(t: float) -> float:
        return left + (t / t_max) * (right - left)

    def map_y(y: float) -> float:
        return bottom - (y / y_max) * (bottom - top)

    y_sym = "H" if mode.upper() == "H" else "N"
    y_axis_lbl = f"{y_sym} ({y_unit})" if y_unit else y_sym

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    marks = [(k * half_life, y0 * (0.5 ** k)) for k in range(1, n_half_lives + 1)]

    # Dashed guides
    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1.2" stroke-dasharray="4 4">')
    for tv, yv in marks:
        px, py = map_x(tv), map_y(yv)
        parts.append(f'    <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
        parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 10:.1f}" x2="{left:.1f}" y2="{top - 16:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 10:.1f}" y1="{bottom:.1f}" x2="{right + 22:.1f}" y2="{bottom:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <text x="{left + 10:.1f}" y="{top - 6:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">{_esc(y_axis_lbl)}</text>'
    )
    parts.append(
        f'  <text x="{right + 20:.1f}" y="{bottom + 24:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13" font-weight="700" '
        f'fill="{PALETTE["text"]}">t ({_esc(t_unit)})</text>'
    )
    parts.append(
        f'  <text x="{left - 10:.1f}" y="{bottom + 17:.1f}" text-anchor="end" '
        f'font-family="{FONT_SANS}" font-size="13" font-weight="700" fill="{PALETTE["muted"]}">0</text>'
    )

    # Ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="12" font-weight="700" fill="{PALETTE["text"]}">')
    # Y0 tick
    py0 = map_y(y0)
    parts.append(
        f'    <line x1="{left - 4:.1f}" y1="{py0:.1f}" x2="{left + 4:.1f}" y2="{py0:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
    )
    parts.append(
        f'    <text x="{left - 10:.1f}" y="{py0 + 4:.1f}" text-anchor="end">'
        f'{_esc(fmt_vn(y0, decimals=y_decimals))}</text>'
    )
    for idx, (tv, yv) in enumerate(marks):
        px, py = map_x(tv), map_y(yv)
        parts.append(
            f'    <line x1="{px:.1f}" y1="{bottom - 4:.1f}" x2="{px:.1f}" y2="{bottom + 4:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        parts.append(
            f'    <text x="{px:.1f}" y="{bottom + 21:.1f}" text-anchor="middle">'
            f'{_esc(fmt_vn(tv, decimals=t_decimals))}</text>'
        )
        # Skip overly crowded y-label if too close to bottom
        if bottom - py >= 16:
            parts.append(
                f'    <line x1="{left - 4:.1f}" y1="{py:.1f}" x2="{left + 4:.1f}" y2="{py:.1f}" '
                f'stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
            )
            parts.append(
                f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">'
                f'{_esc(fmt_vn(yv, decimals=y_decimals + (1 if idx >= 2 and yv < 1 else 0)))}</text>'
            )
    parts.append("  </g>")

    # Smooth exponential path
    n_pts = 48
    t_curve_end = half_life * (n_half_lives + 0.2)
    path_pts: List[str] = []
    for k in range(n_pts + 1):
        tk = (k / float(n_pts)) * t_curve_end
        yk = y0 * (0.5 ** (tk / half_life))
        cmd = "M" if k == 0 else "L"
        path_pts.append(f"{cmd} {map_x(tk):.1f} {map_y(yk):.1f}")
    parts.append(
        f'  <path d="{" ".join(path_pts)}" fill="none" stroke="{PALETTE["secondary"]}" '
        f'stroke-width="3.0" stroke-linecap="round"/>'
    )

    # Highlighted points
    for tv, yv in [(0.0, y0)] + marks:
        px, py = map_x(tv), map_y(yv)
        parts.append(
            f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4.6" fill="{PALETTE["secondary"]}" '
            f'stroke="#ffffff" stroke-width="2"/>'
        )

    svg = _svg_wrapper(
        W,
        H,
        f"Đồ thị phân rã phóng xạ {y_sym}(t) theo thời gian với chu kì bán rã T = {fmt_vn(half_life, t_decimals)} {t_unit}",
        "\n".join(parts),
    )
    return _save_svg(svg, out_path)


# ---------------------------------------------------------------------------
# 4. Technical Magnetism & Electromagnetic Induction Schematics
# ---------------------------------------------------------------------------
def plot_magnetic_loop_in_b(
    b_val: float,
    n_turns: int,
    area_cm2: float,
    angle_deg: int = 0,
    out_path: Optional[str] = None,
    title: Optional[str] = None,
) -> str:
    """Plot a conducting loop placed in a uniform magnetic field B with normal vector n and angle alpha."""
    W, H = 560, 290
    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="24" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Uniform horizontal B field lines (left to right)
    parts.append(f'  <g stroke="{PALETTE["primary"]}" stroke-width="1.8" opacity="0.85">')
    for y in (72, 114, 156, 198, 240):
        parts.append(
            f'    <line x1="58" y1="{y}" x2="496" y2="{y}" marker-end="url(#arr-curve)"/>'
        )
    parts.append("  </g>")
    parts.append(
        f'  <text x="488" y="60" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="14" font-weight="800" fill="{PALETTE["primary"]}">B = {_esc(fmt_vn(b_val, 2))} T</text>'
    )

    # Tilted loop plane centered at (270, 156)
    cx, cy = 270.0, 156.0
    # Angle alpha is angle between normal n and B (horizontal right).
    # So plane normal points at -alpha (up-right), and loop plane is perpendicular to n.
    rad = math.radians(angle_deg)
    # Loop plane direction (rotated by -alpha from vertical)
    lx = math.sin(rad) * 68.0
    ly = math.cos(rad) * 68.0
    # Draw stylized 3D parallelogram loop
    dx3, dy3 = 22.0, -14.0
    p1 = (cx - lx - dx3, cy - ly - dy3)
    p2 = (cx + lx - dx3, cy + ly - dy3)
    p3 = (cx + lx + dx3, cy + ly + dy3)
    p4 = (cx - lx + dx3, cy - ly + dy3)
    parts.append(
        f'  <polygon points="{p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f} '
        f'{p3[0]:.1f},{p3[1]:.1f} {p4[0]:.1f},{p4[1]:.1f}" '
        f'fill="{PALETTE["amber_soft"]}" fill-opacity="0.82" '
        f'stroke="{PALETTE["accent"]}" stroke-width="3.2" stroke-linejoin="round"/>'
    )

    # Normal vector n from center
    n_len = 86.0
    nx = cx + n_len * math.cos(rad)
    ny = cy - n_len * math.sin(rad)
    parts.append(
        f'  <line x1="{cx:.1f}" y1="{cy:.1f}" x2="{nx:.1f}" y2="{ny:.1f}" '
        f'stroke="{PALETTE["secondary"]}" stroke-width="2.6" marker-end="url(#arr-teal)"/>'
    )
    parts.append(
        f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="3.8" fill="{PALETTE["axis"]}"/>'
    )
    parts.append(
        f'  <text x="{nx + 8:.1f}" y="{ny - 4:.1f}" font-family="{FONT_SANS}" '
        f'font-size="14" font-weight="800" fill="{PALETTE["secondary"]}">n</text>'
    )

    # Angle arc if angle_deg > 0
    if angle_deg > 0:
        arc_r = 42.0
        ax1, ay1 = cx + arc_r, cy
        ax2, ay2 = cx + arc_r * math.cos(rad), cy - arc_r * math.sin(rad)
        parts.append(
            f'  <path d="M {ax1:.1f} {ay1:.1f} A {arc_r:.1f} {arc_r:.1f} 0 0 0 {ax2:.1f} {ay2:.1f}" '
            f'fill="none" stroke="{PALETTE["secondary"]}" stroke-width="2"/>'
        )
        mid_r = rad / 2.0
        parts.append(
            f'  <text x="{cx + (arc_r + 18) * math.cos(mid_r):.1f}" '
            f'y="{cy - (arc_r + 14) * math.sin(mid_r) + 4:.1f}" '
            f'font-family="{FONT_SANS}" font-size="12.5" font-weight="700" '
            f'fill="{PALETTE["secondary"]}">α = {angle_deg}°</text>'
        )
    else:
        parts.append(
            f'  <text x="{cx + 48:.1f}" y="{cy - 10:.1f}" font-family="{FONT_SANS}" '
            f'font-size="12.5" font-weight="700" fill="{PALETTE["secondary"]}">α = 0° (n ∥ B)</text>'
        )

    # Info badge bottom-left
    parts.append(
        f'  <rect x="44" y="248" width="248" height="28" rx="6" '
        f'fill="{PALETTE["slate_soft"]}" stroke="{PALETTE["grid"]}" stroke-width="1"/>'
    )
    parts.append(
        f'  <text x="168" y="267" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">'
        f'N = {n_turns} vòng • S = {_esc(fmt_vn(area_cm2, 1))} cm²</text>'
    )

    svg = _svg_wrapper(
        W,
        H,
        f"Khung dây {n_turns} vòng diện tích {fmt_vn(area_cm2, 1)} cm² đặt trong từ trường đều B = {fmt_vn(b_val, 2)} T",
        "\n".join(parts),
    )
    return _save_svg(svg, out_path)


def plot_current_balance(
    i_val: float,
    l_cm: float,
    delta_m_g: float,
    b_label: str = "B = ?",
    out_path: Optional[str] = None,
    title: Optional[str] = None,
) -> str:
    """Plot a technical schematic of a current balance (cân dòng điện) measuring B."""
    W, H = 560, 310
    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Electronic balance body
    parts.append(
        f'  <rect x="125" y="218" width="310" height="58" rx="10" '
        f'fill="{PALETTE["slate_soft"]}" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>'
    )
    # Balance pan
    parts.append(
        f'  <rect x="165" y="204" width="230" height="14" rx="4" '
        f'fill="#e2e8f0" stroke="{PALETTE["axis"]}" stroke-width="1.8"/>'
    )
    # Digital readout on balance
    parts.append(
        f'  <rect x="200" y="232" width="160" height="30" rx="5" fill="#0f172a"/>'
    )
    parts.append(
        f'  <text x="280" y="252" text-anchor="middle" font-family="monospace" '
        f'font-size="14" font-weight="700" fill="#38bdf8">Δm = +{_esc(fmt_vn(delta_m_g, 2))} g</text>'
    )

    # U-shaped magnet resting on pan
    # Base yoke
    parts.append(
        f'  <rect x="195" y="176" width="170" height="28" rx="4" '
        f'fill="#64748b" stroke="{PALETTE["axis"]}" stroke-width="2"/>'
    )
    # Left pole (N - red)
    parts.append(
        f'  <rect x="195" y="96" width="44" height="82" rx="3" '
        f'fill="#ef4444" stroke="{PALETTE["axis"]}" stroke-width="2"/>'
    )
    parts.append(
        f'  <text x="217" y="143" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="17" font-weight="800" fill="#ffffff">N</text>'
    )
    # Right pole (S - blue)
    parts.append(
        f'  <rect x="321" y="96" width="44" height="82" rx="3" '
        f'fill="#2563eb" stroke="{PALETTE["axis"]}" stroke-width="2"/>'
    )
    parts.append(
        f'  <text x="343" y="143" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="17" font-weight="800" fill="#ffffff">S</text>'
    )

    # Magnetic field arrows between N and S
    for y in (110, 134, 158):
        parts.append(
            f'  <line x1="244" y1="{y}" x2="313" y2="{y}" stroke="{PALETTE["primary"]}" '
            f'stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-curve)"/>'
        )
    parts.append(
        f'  <text x="280" y="96" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="800" fill="{PALETTE["primary"]}">{_esc(b_label)}</text>'
    )

    # Wire frame suspended from fixed clamp above into the gap (cross-section circle + leads)
    parts.append(
        f'  <line x1="70" y1="54" x2="490" y2="54" stroke="{PALETTE["axis"]}" stroke-width="3"/>'
    )
    parts.append(
        f'  <text x="82" y="46" font-family="{FONT_SANS}" font-size="12" font-weight="700" '
        f'fill="{PALETTE["muted"]}">Giá đỡ cố định (không chạm cân)</text>'
    )
    parts.append(
        f'  <polyline points="260,54 260,134 300,134 300,54" fill="none" '
        f'stroke="{PALETTE["accent"]}" stroke-width="3.4" stroke-linejoin="round"/>'
    )
    # Current dot/symbol on wire
    parts.append(
        f'  <circle cx="280" cy="134" r="7.5" fill="{PALETTE["amber_soft"]}" '
        f'stroke="{PALETTE["accent"]}" stroke-width="2.4"/>'
    )
    parts.append(
        f'  <circle cx="280" cy="134" r="2.6" fill="{PALETTE["accent"]}"/>'
    )
    # Upward magnetic force arrow on wire
    parts.append(
        f'  <line x1="280" y1="125" x2="280" y2="74" stroke="{PALETTE["secondary"]}" '
        f'stroke-width="2.6" marker-end="url(#arr-teal)"/>'
    )
    parts.append(
        f'  <text x="290" y="82" font-family="{FONT_SANS}" font-size="13" font-weight="800" '
        f'fill="{PALETTE["secondary"]}">F (tác dụng lên dây)</text>'
    )

    # Parameter callout boxes
    parts.append(
        f'  <rect x="382" y="106" width="152" height="66" rx="8" '
        f'fill="{PALETTE["blue_soft"]}" stroke="{PALETTE["primary"]}" stroke-width="1.3"/>'
    )
    parts.append(
        f'  <text x="394" y="128" font-family="{FONT_SANS}" font-size="12.5" font-weight="700" '
        f'fill="{PALETTE["text"]}">I = {_esc(fmt_vn(i_val, 2))} A</text>'
    )
    parts.append(
        f'  <text x="394" y="148" font-family="{FONT_SANS}" font-size="12.5" font-weight="700" '
        f'fill="{PALETTE["text"]}">l = {_esc(fmt_vn(l_cm, 1))} cm</text>'
    )
    parts.append(
        f'  <text x="394" y="165" font-family="{FONT_SANS}" font-size="11.5" font-weight="600" '
        f'fill="{PALETTE["muted"]}">(dây vuông góc B)</text>'
    )

    svg = _svg_wrapper(
        W,
        H,
        f"Sơ đồ thí nghiệm cân dòng điện đo cảm ứng từ với I = {fmt_vn(i_val, 2)} A, l = {fmt_vn(l_cm, 1)} cm",
        "\n".join(parts),
    )
    return _save_svg(svg, out_path)


def plot_magnet_solenoid(
    pole_facing: str = "N",
    motion: str = "toward",
    out_path: Optional[str] = None,
    title: Optional[str] = None,
) -> str:
    """Plot bar magnet moving toward/away from a solenoid connected to galvanometer G."""
    W, H = 560, 275
    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Bar magnet on the left (x: 52..182, y: 92..136)
    left_pole = "S" if pole_facing.upper() == "N" else "N"
    right_pole = pole_facing.upper()
    c_left = "#2563eb" if left_pole == "S" else "#ef4444"
    c_right = "#ef4444" if right_pole == "N" else "#2563eb"

    parts.append(
        f'  <rect x="52" y="92" width="66" height="44" rx="3" fill="{c_left}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2"/>'
    )
    parts.append(
        f'  <rect x="118" y="92" width="66" height="44" rx="3" fill="{c_right}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2"/>'
    )
    parts.append(
        f'  <text x="85" y="120" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="16" font-weight="800" fill="#ffffff">{left_pole}</text>'
    )
    parts.append(
        f'  <text x="151" y="120" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="16" font-weight="800" fill="#ffffff">{right_pole}</text>'
    )

    # Motion velocity arrow v above magnet
    if motion == "toward":
        parts.append(
            f'  <line x1="88" y1="72" x2="176" y2="72" stroke="{PALETTE["accent"]}" '
            f'stroke-width="2.8" marker-end="url(#arr-accent)"/>'
        )
        v_txt = "v (lại gần ống dây)"
    else:
        parts.append(
            f'  <line x1="176" y1="72" x2="88" y2="72" stroke="{PALETTE["accent"]}" '
            f'stroke-width="2.8" marker-end="url(#arr-accent)"/>'
        )
        v_txt = "v (ra xa ống dây)"
    parts.append(
        f'  <text x="132" y="61" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="12.5" font-weight="700" fill="{PALETTE["accent"]}">{_esc(v_txt)}</text>'
    )

    # Dashed symmetry axis
    parts.append(
        f'  <line x1="36" y1="114" x2="515" y2="114" stroke="{PALETTE["grid"]}" '
        f'stroke-width="1.3" stroke-dasharray="6 4"/>'
    )

    # Solenoid cylinder core (x: 268..452, y: 80..148)
    parts.append(
        f'  <rect x="268" y="80" width="184" height="68" rx="10" '
        f'fill="{PALETTE["slate_soft"]}" stroke="#94a3b8" stroke-width="1.8"/>'
    )
    # Coil windings (6 turns)
    xs_turn = [286, 314, 342, 370, 398, 426]
    for xt in xs_turn:
        parts.append(
            f'  <path d="M {xt - 8} 80 C {xt - 14} 102, {xt + 10} 126, {xt + 6} 148" '
            f'fill="none" stroke="{PALETTE["accent"]}" stroke-width="3.2" stroke-linecap="round"/>'
        )
        parts.append(
            f'  <path d="M {xt + 6} 148 C {xt + 16} 128, {xt + 14} 96, {xt + 20} 80" '
            f'fill="none" stroke="{PALETTE["accent"]}" stroke-width="1.8" stroke-dasharray="3 3" opacity="0.55"/>'
        )

    # External wires down to Galvanometer G
    parts.append(
        f'  <polyline points="278,80 278,220 338,220" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>'
    )
    parts.append(
        f'  <polyline points="432,148 432,220 382,220" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>'
    )
    parts.append(
        f'  <circle cx="360" cy="220" r="22" fill="{PALETTE["blue_soft"]}" '
        f'stroke="{PALETTE["primary"]}" stroke-width="2.4"/>'
    )
    parts.append(
        f'  <text x="360" y="226" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="16" font-weight="800" fill="{PALETTE["primary"]}">G</text>'
    )
    parts.append(
        f'  <text x="268" y="69" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="12" font-weight="700" fill="{PALETTE["text"]}">A</text>'
    )
    parts.append(
        f'  <text x="452" y="69" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="12" font-weight="700" fill="{PALETTE["text"]}">B</text>'
    )
    parts.append(
        f'  <text x="360" y="260" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="12" font-weight="600" fill="{PALETTE["muted"]}">Điện kế G mắc nối tiếp với ống dây kín</text>'
    )

    svg = _svg_wrapper(
        W,
        H,
        f"Nam châm thẳng đưa cực {right_pole} {'lại gần' if motion == 'toward' else 'ra xa'} ống dây kín nối với điện kế G",
        "\n".join(parts),
    )
    return _save_svg(svg, out_path)


def plot_sliding_rod_rails(
    b_val: float,
    l_cm: float,
    v_val: float,
    r_val: float,
    b_into: bool = True,
    out_path: Optional[str] = None,
    title: Optional[str] = None,
) -> str:
    """Plot a conducting rod MN sliding on U-rails in uniform perpendicular B with resistor R."""
    W, H = 560, 285
    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Background uniform magnetic field symbols (⊗ or ⊙)
    parts.append(f'  <g stroke="{PALETTE["primary"]}" fill="none" stroke-width="1.5" opacity="0.72">')
    for gx in (155, 225, 295, 365, 435):
        for gy in (88, 144, 200):
            parts.append(f'    <circle cx="{gx}" cy="{gy}" r="8"/>')
            if b_into:
                parts.append(f'    <line x1="{gx - 5}" y1="{gy - 5}" x2="{gx + 5}" y2="{gy + 5}"/>')
                parts.append(f'    <line x1="{gx + 5}" y1="{gy - 5}" x2="{gx - 5}" y2="{gy + 5}"/>')
            else:
                parts.append(f'    <circle cx="{gx}" cy="{gy}" r="2.4" fill="{PALETTE["primary"]}"/>')
    parts.append("  </g>")
    parts.append(
        f'  <text x="468" y="70" font-family="{FONT_SANS}" font-size="13" font-weight="800" '
        f'fill="{PALETTE["primary"]}">B = {_esc(fmt_vn(b_val, 2))} T</text>'
    )

    # U-rails
    parts.append(
        f'  <polyline points="485,78 96,78 96,214 485,214" fill="none" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.6" stroke-linejoin="round"/>'
    )
    # Resistor R on left vertical branch
    parts.append(
        f'  <rect x="82" y="114" width="28" height="64" rx="4" '
        f'fill="{PALETTE["slate_soft"]}" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>'
    )
    parts.append(
        f'  <text x="68" y="150" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">R = {_esc(fmt_vn(r_val, 1))} Ω</text>'
    )

    # Sliding rod MN at x = 325
    parts.append(
        f'  <line x1="325" y1="68" x2="325" y2="224" stroke="{PALETTE["accent"]}" '
        f'stroke-width="5.2" stroke-linecap="round"/>'
    )
    parts.append(
        f'  <text x="325" y="58" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="800" fill="{PALETTE["accent"]}">M</text>'
    )
    parts.append(
        f'  <text x="325" y="242" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="800" fill="{PALETTE["accent"]}">N</text>'
    )

    # Velocity vector v
    parts.append(
        f'  <line x1="332" y1="146" x2="412" y2="146" stroke="{PALETTE["secondary"]}" '
        f'stroke-width="2.8" marker-end="url(#arr-teal)"/>'
    )
    parts.append(
        f'  <text x="372" y="136" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="800" fill="{PALETTE["secondary"]}">v = {_esc(fmt_vn(v_val, 1))} m/s</text>'
    )

    # Length dimension l
    parts.append(
        f'  <text x="206" y="256" text-anchor="middle" font-family="{FONT_SANS}" '
        f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">'
        f'Chiều dài thanh MN: l = {_esc(fmt_vn(l_cm, 1))} cm</text>'
    )

    svg = _svg_wrapper(
        W,
        H,
        f"Thanh dẫn MN dài {fmt_vn(l_cm, 1)} cm trượt với tốc độ {fmt_vn(v_val, 1)} m/s trong từ trường đều B = {fmt_vn(b_val, 2)} T",
        "\n".join(parts),
    )
    return _save_svg(svg, out_path)


# ---------------------------------------------------------------------------
# 5. Grade 11 & Extended Physics Diagrams (7 New Pure-XML Templates)
# ---------------------------------------------------------------------------
def plot_shm_two_curves(
    curves: Sequence[Tuple[str, float, float, float]],
    t_max: float,
    x_max: Optional[float] = None,
    out_path: Optional[str] = None,
    t_unit: str = "s",
    x_unit: str = "cm",
    t_step: Optional[float] = None,
    x_step: Optional[float] = None,
    t_decimals: int = 2,
    x_decimals: int = 0,
    title: Optional[str] = None,
) -> str:
    """Plot 1 or 2 SHM displacement-time graphs x(t) = A*cos(2*pi*t/T + phi) on a crisp grid.

    curves: sequence of (label, amplitude, period, phi_rad)
    """
    W, H = 580, 330
    left, right, top, bottom = 74.0, 528.0, 44.0, 276.0
    mid_y = (top + bottom) / 2.0

    max_amp = max(abs(c[1]) for c in curves) if curves else 10.0
    y_lim = float(x_max) if x_max is not None else max_amp * 1.25
    t_lim = float(t_max)

    if t_step is None:
        t_step = t_lim / 8.0
    if x_step is None:
        x_step = max_amp / 2.0

    def map_x(t: float) -> float:
        return left + (t / t_lim) * (right - left)

    def map_y(xv: float) -> float:
        return mid_y - (xv / y_lim) * ((bottom - top) / 2.0)

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Coordinate grid
    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1">')
    n_t = int(round(t_lim / t_step))
    for k in range(1, n_t + 1):
        tk = k * t_step
        if tk <= t_lim + 1e-9:
            px = map_x(tk)
            parts.append(f'    <line x1="{px:.1f}" y1="{top:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
    n_y = int(round(y_lim / x_step))
    for k in range(-n_y, n_y + 1):
        if k == 0:
            continue
        yv = k * x_step
        if abs(yv) <= y_lim + 1e-9:
            py = map_y(yv)
            parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{right:.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 8:.1f}" x2="{left:.1f}" y2="{top - 14:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 8:.1f}" y1="{mid_y:.1f}" x2="{right + 20:.1f}" y2="{mid_y:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <text x="{left + 8:.1f}" y="{top - 4:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">x ({_esc(x_unit)})</text>'
    )
    parts.append(
        f'  <text x="{right + 18:.1f}" y="{mid_y + 20:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">t ({_esc(t_unit)})</text>'
    )
    parts.append(
        f'  <text x="{left - 8:.1f}" y="{mid_y + 15:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="12" font-weight="700" fill="{PALETTE["muted"]}">O</text>'
    )

    # Axis ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">')
    tick_stride = 1 if n_t <= 8 else 2
    for k in range(1, n_t + 1):
        tk = k * t_step
        if tk > t_lim + 1e-9:
            break
        px = map_x(tk)
        parts.append(
            f'    <line x1="{px:.1f}" y1="{mid_y - 3.5:.1f}" x2="{px:.1f}" y2="{mid_y + 3.5:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.5"/>'
        )
        if k % tick_stride == 0 or k == n_t:
            parts.append(
                f'    <text x="{px:.1f}" y="{bottom + 18:.1f}" text-anchor="middle">'
                f'{_esc(fmt_vn(tk, decimals=t_decimals))}</text>'
            )
    for k in range(-n_y, n_y + 1):
        if k == 0:
            continue
        yv = k * x_step
        if abs(yv) > y_lim + 1e-9:
            continue
        py = map_y(yv)
        parts.append(
            f'    <line x1="{left - 3.5:.1f}" y1="{py:.1f}" x2="{left + 3.5:.1f}" y2="{py:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.5"/>'
        )
        parts.append(
            f'    <text x="{left - 9:.1f}" y="{py + 4:.1f}" text-anchor="end">'
            f'{_esc(fmt_vn(yv, decimals=x_decimals))}</text>'
        )
    parts.append("  </g>")

    # Curves
    styles = [
        (PALETTE["primary"], "", "2.8"),
        (PALETTE["accent"], "7 4", "2.6"),
    ]
    n_samples = 72
    for idx, (label, amp, period, phi) in enumerate(curves[:2]):
        color, dash, sw = styles[idx % len(styles)]
        omega = 2.0 * math.pi / period
        cmds: List[str] = []
        for s in range(n_samples + 1):
            ts = (s / float(n_samples)) * t_lim
            xs = amp * math.cos(omega * ts + phi)
            cmds.append(f"{'M' if s == 0 else 'L'} {map_x(ts):.1f} {map_y(xs):.1f}")
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
        parts.append(
            f'  <path d="{" ".join(cmds)}" fill="none" stroke="{color}" '
            f'stroke-width="{sw}"{dash_attr} stroke-linecap="round"/>'
        )
        # Mark t=0 point
        x0 = amp * math.cos(phi)
        parts.append(
            f'  <circle cx="{map_x(0.0):.1f}" cy="{map_y(x0):.1f}" r="4.2" fill="{color}" '
            f'stroke="#ffffff" stroke-width="1.8"/>'
        )

    # Legend if multiple curves
    if len(curves) >= 2:
        lx, ly = right - 144.0, top + 4.0
        parts.append(
            f'  <rect x="{lx:.1f}" y="{ly:.1f}" width="138" height="44" rx="6" '
            f'fill="#ffffff" fill-opacity="0.92" stroke="{PALETTE["grid"]}" stroke-width="1"/>'
        )
        for idx, (label, _, _, _) in enumerate(curves[:2]):
            color, dash, _ = styles[idx]
            ry = ly + 15.0 + idx * 18.0
            dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
            parts.append(
                f'  <line x1="{lx + 10:.1f}" y1="{ry:.1f}" x2="{lx + 38:.1f}" y2="{ry:.1f}" '
                f'stroke="{color}" stroke-width="2.6"{dash_attr}/>'
            )
            parts.append(
                f'  <text x="{lx + 46:.1f}" y="{ry + 4:.1f}" font-family="{FONT_SANS}" '
                f'font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(label)}</text>'
            )

    aria = f"Đồ thị li độ theo thời gian x(t) của {len(curves)} dao động điều hòa"
    return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)


def plot_energy_time(
    w_max: float,
    period: float,
    out_path: Optional[str] = None,
    mode: str = "Wt",
    phi_x_rad: float = 0.0,
    t_unit: str = "s",
    w_unit: str = "mJ",
    symbolic_ticks: bool = False,
    t_decimals: int = 2,
    w_decimals: int = 0,
    title: Optional[str] = None,
) -> str:
    """Plot potential/kinetic energy vs time Wt(t) or Wd(t) with T/4, T/2, 3T/4, T markers."""
    W, H = 560, 320
    left, right, top, bottom = 78.0, 512.0, 44.0, 266.0

    t_lim = period * 1.08
    y_lim = w_max * 1.18

    def map_x(t: float) -> float:
        return left + (t / t_lim) * (right - left)

    def map_y(w: float) -> float:
        return bottom - (w / y_lim) * (bottom - top)

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Grid at T/4, T/2, 3T/4, T and W_max/4 ... W_max
    t_marks = [
        (0.25 * period, "T/4"),
        (0.50 * period, "T/2"),
        (0.75 * period, "3T/4"),
        (1.00 * period, "T"),
    ]
    w_marks = [0.25 * w_max, 0.50 * w_max, 0.75 * w_max, w_max]

    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1" stroke-dasharray="4 4">')
    for tv, _ in t_marks:
        px = map_x(tv)
        parts.append(f'    <line x1="{px:.1f}" y1="{top:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
    for wv in w_marks:
        py = map_y(wv)
        parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{map_x(period):.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 8:.1f}" x2="{left:.1f}" y2="{top - 14:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 8:.1f}" y1="{bottom:.1f}" x2="{right + 20:.1f}" y2="{bottom:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2" marker-end="url(#arr-axis)"/>'
    )
    y_name = "Wđ" if mode == "Wd" else ("Wt, Wđ" if mode == "both" else "Wt")
    parts.append(
        f'  <text x="{left + 8:.1f}" y="{top - 4:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">{_esc(y_name)} ({_esc(w_unit)})</text>'
    )
    parts.append(
        f'  <text x="{right + 18:.1f}" y="{bottom + 24:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">t ({_esc(t_unit)})</text>'
    )
    parts.append(
        f'  <text x="{left - 10:.1f}" y="{bottom + 16:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="12" font-weight="700" fill="{PALETTE["muted"]}">0</text>'
    )

    # Ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">')
    for tv, sym in t_marks:
        px = map_x(tv)
        lbl = sym if symbolic_ticks else fmt_vn(tv, decimals=t_decimals)
        parts.append(
            f'    <line x1="{px:.1f}" y1="{bottom - 4:.1f}" x2="{px:.1f}" y2="{bottom + 4:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.5"/>'
        )
        parts.append(f'    <text x="{px:.1f}" y="{bottom + 20:.1f}" text-anchor="middle">{_esc(lbl)}</text>')
    for wv in (0.50 * w_max, w_max):
        py = map_y(wv)
        parts.append(
            f'    <line x1="{left - 4:.1f}" y1="{py:.1f}" x2="{left + 4:.1f}" y2="{py:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.5"/>'
        )
        parts.append(
            f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">'
            f'{_esc(fmt_vn(wv, decimals=w_decimals))}</text>'
        )
    parts.append("  </g>")

    # Energy curve(s)
    omega = 2.0 * math.pi / period
    n_samples = 72

    def _add_energy_curve(is_kinetic: bool, color: str, dash: str = "") -> None:
        cmds: List[str] = []
        for s in range(n_samples + 1):
            ts = (s / float(n_samples)) * period
            trig = math.sin(omega * ts + phi_x_rad) if is_kinetic else math.cos(omega * ts + phi_x_rad)
            ws = w_max * (trig * trig)
            cmds.append(f"{'M' if s == 0 else 'L'} {map_x(ts):.1f} {map_y(ws):.1f}")
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
        parts.append(
            f'  <path d="{" ".join(cmds)}" fill="none" stroke="{color}" '
            f'stroke-width="2.8"{dash_attr} stroke-linecap="round"/>'
        )

    if mode == "Wd":
        _add_energy_curve(True, PALETTE["accent"])
    elif mode == "both":
        _add_energy_curve(False, PALETTE["primary"])
        _add_energy_curve(True, PALETTE["accent"], "6 4")
        lx, ly = right - 122.0, top + 2.0
        parts.append(
            f'  <rect x="{lx:.1f}" y="{ly:.1f}" width="118" height="42" rx="6" '
            f'fill="#ffffff" fill-opacity="0.92" stroke="{PALETTE["grid"]}" stroke-width="1"/>'
        )
        parts.append(
            f'  <line x1="{lx + 10:.1f}" y1="{ly + 14:.1f}" x2="{lx + 34:.1f}" y2="{ly + 14:.1f}" '
            f'stroke="{PALETTE["primary"]}" stroke-width="2.6"/>'
        )
        parts.append(
            f'  <text x="{lx + 42:.1f}" y="{ly + 18:.1f}" font-family="{FONT_SANS}" font-size="11.5" '
            f'font-weight="700" fill="{PALETTE["text"]}">Thế năng Wt</text>'
        )
        parts.append(
            f'  <line x1="{lx + 10:.1f}" y1="{ly + 31:.1f}" x2="{lx + 34:.1f}" y2="{ly + 31:.1f}" '
            f'stroke="{PALETTE["accent"]}" stroke-width="2.6" stroke-dasharray="6 4"/>'
        )
        parts.append(
            f'  <text x="{lx + 42:.1f}" y="{ly + 35:.1f}" font-family="{FONT_SANS}" font-size="11.5" '
            f'font-weight="700" fill="{PALETTE["text"]}">Động năng Wđ</text>'
        )
    else:
        _add_energy_curve(False, PALETTE["primary"])

    # Dots at 0, T/4, T/2, 3T/4, T on primary curve
    is_k = mode == "Wd"
    dot_color = PALETTE["accent"] if is_k else PALETTE["primary"]
    for tv in (0.0, 0.25 * period, 0.5 * period, 0.75 * period, period):
        trig = math.sin(omega * tv + phi_x_rad) if is_k else math.cos(omega * tv + phi_x_rad)
        wv = w_max * (trig * trig)
        parts.append(
            f'  <circle cx="{map_x(tv):.1f}" cy="{map_y(wv):.1f}" r="4.2" fill="{dot_color}" '
            f'stroke="#ffffff" stroke-width="1.8"/>'
        )

    aria = f"Đồ thị biến thiên {y_name} theo thời gian với cơ năng cực đại {fmt_vn(w_max, w_decimals)} {w_unit}"
    return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)


def plot_standing_wave(
    n_loops: int,
    length_cm: float,
    out_path: Optional[str] = None,
    mode: str = "fixed_fixed",
    amplitude_cm: Optional[float] = None,
    title: Optional[str] = None,
) -> str:
    """Plot a standing wave on a string (2 fixed ends or 1 fixed - 1 free end) with clear nodes & antinodes."""
    W, H = 580, 260
    x_left, x_right = 68.0, 512.0
    mid_y = 128.0
    amp_px = 52.0
    span_x = x_right - x_left

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Left fixed wall
    parts.append(f'  <rect x="{x_left - 12:.1f}" y="66" width="12" height="124" fill="#cbd5e1" stroke="{PALETTE["axis"]}" stroke-width="1.8"/>')
    # Right boundary: fixed wall OR vertical smooth rod with free ring
    if mode == "fixed_free":
        parts.append(f'  <line x1="{x_right:.1f}" y1="62" x2="{x_right:.1f}" y2="194" stroke="{PALETTE["muted"]}" stroke-width="3" stroke-linecap="round"/>')
        parts.append(
            f'  <text x="{x_right + 10:.1f}" y="82" font-family="{FONT_SANS}" font-size="11.5" '
            f'font-weight="700" fill="{PALETTE["muted"]}">Đầu</text>'
        )
        parts.append(
            f'  <text x="{x_right + 10:.1f}" y="97" font-family="{FONT_SANS}" font-size="11.5" '
            f'font-weight="700" fill="{PALETTE["muted"]}">tự do</text>'
        )
    else:
        parts.append(f'  <rect x="{x_right:.1f}" y="66" width="12" height="124" fill="#cbd5e1" stroke="{PALETTE["axis"]}" stroke-width="1.8"/>')

    # Equilibrium axis
    parts.append(
        f'  <line x1="{x_left:.1f}" y1="{mid_y:.1f}" x2="{x_right:.1f}" y2="{mid_y:.1f}" '
        f'stroke="{PALETTE["grid"]}" stroke-width="1.4" stroke-dasharray="5 4"/>'
    )

    # Wave number phase over [0, 1]
    # fixed_fixed: sin(n_loops * pi * u)
    # fixed_free:  sin((n_loops - 0.5) * pi * u) -> n_loops antinodes, n_loops nodes
    k_pi = (n_loops * math.pi) if mode == "fixed_fixed" else ((n_loops - 0.5) * math.pi)
    n_samples = max(64, n_loops * 20)
    up_pts: List[str] = []
    dn_pts: List[str] = []
    for s in range(n_samples + 1):
        u = s / float(n_samples)
        px = x_left + u * span_x
        dy = amp_px * math.sin(k_pi * u)
        cmd = "M" if s == 0 else "L"
        up_pts.append(f"{cmd} {px:.1f} {mid_y - dy:.1f}")
        dn_pts.append(f"{cmd} {px:.1f} {mid_y + dy:.1f}")

    parts.append(
        f'  <path d="{" ".join(up_pts)}" fill="none" stroke="{PALETTE["primary"]}" '
        f'stroke-width="2.8" stroke-linecap="round"/>'
    )
    parts.append(
        f'  <path d="{" ".join(dn_pts)}" fill="none" stroke="{PALETTE["accent"]}" '
        f'stroke-width="2.1" stroke-dasharray="6 4" stroke-linecap="round"/>'
    )

    # Mark Nodes (Nút) and Antinodes (Bụng)
    n_nodes = (n_loops + 1) if mode == "fixed_fixed" else n_loops
    for m in range(n_nodes):
        u = (m * math.pi) / k_pi
        px = x_left + u * span_x
        parts.append(
            f'  <circle cx="{px:.1f}" cy="{mid_y:.1f}" r="4.5" fill="{PALETTE["axis"]}" '
            f'stroke="#ffffff" stroke-width="1.6"/>'
        )
    for m in range(n_loops):
        u = ((m + 0.5) * math.pi) / k_pi
        px = x_left + u * span_x
        sign = 1.0 if m % 2 == 0 else -1.0
        py = mid_y - sign * amp_px
        parts.append(
            f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4.5" fill="#ffffff" '
            f'stroke="{PALETTE["danger"]}" stroke-width="2.2"/>'
        )

    # Free ring at right antinode for fixed_free
    if mode == "fixed_free":
        end_sign = 1.0 if (n_loops - 1) % 2 == 0 else -1.0
        parts.append(
            f'  <circle cx="{x_right:.1f}" cy="{mid_y - end_sign * amp_px:.1f}" r="5.2" '
            f'fill="{PALETTE["amber_soft"]}" stroke="{PALETTE["danger"]}" stroke-width="2.2"/>'
        )

    # Dimension line for L
    dim_y = 210.0
    parts.append(
        f'  <line x1="{x_left:.1f}" y1="{dim_y:.1f}" x2="{x_right:.1f}" y2="{dim_y:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="1.6" marker-start="url(#arr-axis)" marker-end="url(#arr-axis)"/>'
    )
    info_txt = f"ℓ = {fmt_vn(length_cm, 1)} cm"
    if amplitude_cm is not None:
        info_txt += f"  •  Biên độ bụng A = {fmt_vn(amplitude_cm, 1)} cm"
    parts.append(
        f'  <text x="{(x_left + x_right) / 2:.1f}" y="{dim_y + 20:.1f}" text-anchor="middle" '
        f'font-family="{FONT_SANS}" font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(info_txt)}</text>'
    )
    # Compact legend top-right
    parts.append(
        f'  <circle cx="88" cy="44" r="4" fill="{PALETTE["axis"]}"/>'
        f'  <text x="98" y="48" font-family="{FONT_SANS}" font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">Nút sóng ({n_nodes})</text>'
        f'  <circle cx="212" cy="44" r="4" fill="#ffffff" stroke="{PALETTE["danger"]}" stroke-width="2"/>'
        f'  <text x="222" y="48" font-family="{FONT_SANS}" font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">Bụng sóng ({n_loops})</text>'
    )

    mode_desc = "hai đầu cố định" if mode == "fixed_fixed" else "một đầu cố định, một đầu tự do"
    aria = f"Hình ảnh sóng dừng trên dây dài {fmt_vn(length_cm, 1)} cm ({mode_desc}) với {n_loops} bụng sóng"
    return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)


def plot_electric_field(
    variant: str = "dipole",
    out_path: Optional[str] = None,
    q1_label: str = "+q₁",
    q2_label: str = "-q₂",
    e_val: Optional[float] = None,
    ab_cm: Optional[float] = None,
    bc_cm: Optional[float] = None,
    title: Optional[str] = None,
) -> str:
    """Plot electric field diagrams: 'dipole', 'same_pos', 'same_neg', 'single_pos', 'single_neg', or 'uniform_triangle'."""
    W, H = 560, 300
    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    if variant == "uniform_triangle":
        # Uniform horizontal electric field E from left to right
        parts.append(f'  <g stroke="{PALETTE["primary"]}" stroke-width="1.6" opacity="0.8">')
        for y in (68, 112, 156, 200, 244):
            parts.append(f'    <line x1="56" y1="{y}" x2="504" y2="{y}" marker-end="url(#arr-curve)"/>')
        parts.append("  </g>")
        e_txt = f"E = {fmt_vn(e_val, 0)} V/m" if e_val is not None else "E"
        parts.append(
            f'  <text x="500" y="56" text-anchor="end" font-family="{FONT_SANS}" '
            f'font-size="13.5" font-weight="800" fill="{PALETTE["primary"]}">{_esc(e_txt)}</text>'
        )
        # Right triangle ABC (right angle at B, BC along E, AB perpendicular to E)
        ax, ay = 180.0, 96.0
        bx, by = 180.0, 224.0
        cx, cy = 376.0, 224.0
        parts.append(
            f'  <polygon points="{ax:.1f},{ay:.1f} {bx:.1f},{by:.1f} {cx:.1f},{cy:.1f}" '
            f'fill="{PALETTE["amber_soft"]}" fill-opacity="0.72" stroke="{PALETTE["accent"]}" '
            f'stroke-width="2.8" stroke-linejoin="round"/>'
        )
        # Right angle symbol at B
        parts.append(
            f'  <polyline points="{bx:.1f},{by - 16:.1f} {bx + 16:.1f},{by - 16:.1f} {bx + 16:.1f},{by:.1f}" '
            f'fill="none" stroke="{PALETTE["axis"]}" stroke-width="1.6"/>'
        )
        for lbl, px, py, dx, dy in [("A", ax, ay, -12, -8), ("B", bx, by, -14, 18), ("C", cx, cy, 12, 18)]:
            parts.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4.5" fill="{PALETTE["accent"]}" stroke="#ffffff" stroke-width="1.8"/>')
            parts.append(
                f'  <text x="{px + dx:.1f}" y="{py + dy:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
                f'font-size="14" font-weight="800" fill="{PALETTE["text"]}">{lbl}</text>'
            )
        if ab_cm is not None:
            parts.append(
                f'  <text x="{ax - 12:.1f}" y="{(ay + by) / 2 + 4:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
                f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{fmt_vn(ab_cm, 1)} cm</text>'
            )
        if bc_cm is not None:
            parts.append(
                f'  <text x="{(bx + cx) / 2:.1f}" y="{by + 22:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
                f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{fmt_vn(bc_cm, 1)} cm</text>'
            )
        aria = "Tam giác vuông ABC đặt trong điện trường đều E có cạnh BC song song đường sức điện"
        return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)

    if variant in ("single_pos", "single_neg"):
        cx, cy = 280.0, 155.0
        is_pos = variant == "single_pos"
        color = PALETTE["danger"] if is_pos else PALETTE["primary"]
        sign_txt = "+" if is_pos else "−"
        # Equipotential dashed circles
        for r in (56, 98):
            parts.append(
                f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="none" '
                f'stroke="{PALETTE["grid"]}" stroke-width="1.3" stroke-dasharray="5 4"/>'
            )
        # 8 radial field lines
        for k in range(8):
            ang = k * math.pi / 4.0
            r1, r2 = 24.0, 118.0
            x1, y1 = cx + r1 * math.cos(ang), cy + r1 * math.sin(ang)
            x2, y2 = cx + r2 * math.cos(ang), cy + r2 * math.sin(ang)
            parts.append(f'  <line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{PALETTE["primary"]}" stroke-width="1.9"/>')
            if is_pos:
                parts.append(_mid_arrow_svg(x1, y1, x2, y2, PALETTE["primary"]))
            else:
                parts.append(_mid_arrow_svg(x2, y2, x1, y1, PALETTE["primary"]))
        parts.append(f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="19" fill="{color}" stroke="#ffffff" stroke-width="2.5"/>')
        parts.append(
            f'  <text x="{cx:.1f}" y="{cy + 7:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="22" font-weight="800" fill="#ffffff">{sign_txt}</text>'
        )
        parts.append(
            f'  <text x="{cx:.1f}" y="286" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">Điện tích điểm {_esc(q1_label)}</text>'
        )
        aria = f"Phổ đường sức điện của điện tích điểm {q1_label}"
        return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)

    # Two charges: dipole or same sign
    x1, x2, cy = 166.0, 394.0, 158.0
    if variant == "dipole":
        # Center straight line
        parts.append(f'  <line x1="{x1 + 20:.1f}" y1="{cy:.1f}" x2="{x2 - 20:.1f}" y2="{cy:.1f}" stroke="{PALETTE["primary"]}" stroke-width="2"/>')
        parts.append(_mid_arrow_svg(x1 + 20, cy, x2 - 20, cy, PALETTE["primary"]))
        # Curved dipole arcs (upper and lower)
        for dy_ctrl in (-48, -96, -142, 48, 96, 142):
            mx = (x1 + x2) / 2.0
            my_ctrl = cy + dy_ctrl
            parts.append(
                f'  <path d="M {x1 + 12:.1f} {cy + (8 if dy_ctrl > 0 else -8):.1f} '
                f'Q {mx:.1f} {my_ctrl:.1f} {x2 - 12:.1f} {cy + (8 if dy_ctrl > 0 else -8):.1f}" '
                f'fill="none" stroke="{PALETTE["primary"]}" stroke-width="1.8"/>'
            )
            # Arrow at apex of quadratic curve: y_mid = 0.25*y0 + 0.5*yc + 0.25*y1
            y_apex = 0.5 * (cy + (8 if dy_ctrl > 0 else -8)) + 0.5 * my_ctrl
            parts.append(_mid_arrow_svg(mx - 10, y_apex, mx + 10, y_apex, PALETTE["primary"]))
        # Outer open lines
        for side, sx, is_out in [(-1, x1, True), (1, x2, False)]:
            for ang_deg in (-40, 0, 40):
                ang = math.radians(ang_deg)
                ax1 = sx + side * 20 * math.cos(ang)
                ay1 = cy + 20 * math.sin(ang)
                ax2 = sx + side * 98 * math.cos(ang)
                ay2 = cy + 98 * math.sin(ang)
                parts.append(f'  <line x1="{ax1:.1f}" y1="{ay1:.1f}" x2="{ax2:.1f}" y2="{ay2:.1f}" stroke="{PALETTE["primary"]}" stroke-width="1.7"/>')
                if is_out:
                    parts.append(_mid_arrow_svg(ax1, ay1, ax2, ay2, PALETTE["primary"]))
                else:
                    parts.append(_mid_arrow_svg(ax2, ay2, ax1, ay1, PALETTE["primary"]))
        c1, s1, c2, s2 = PALETTE["danger"], "+", PALETTE["primary"], "−"
    else:
        is_pos = variant == "same_pos"
        c_both = PALETTE["danger"] if is_pos else PALETTE["primary"]
        s_both = "+" if is_pos else "−"
        # Repelling curves bending away from midpoint x = 280
        mx = 280.0
        for sx, dir_x in ((x1, 1.0), (x2, -1.0)):
            for dy in (-1, 1):
                for spread in (34, 72):
                    ex = mx - dir_x * (16 if spread == 34 else 42)
                    ey = cy + dy * 104
                    ctrl_x = mx - dir_x * (14 if spread == 34 else 38)
                    ctrl_y = cy + dy * (24 if spread == 34 else 48)
                    parts.append(
                        f'  <path d="M {sx + dir_x * 16:.1f} {cy + dy * 8:.1f} '
                        f'Q {ctrl_x:.1f} {ctrl_y:.1f} {ex:.1f} {ey:.1f}" '
                        f'fill="none" stroke="{PALETTE["primary"]}" stroke-width="1.8"/>'
                    )
                    # Midpoint direction
                    px_m = 0.25 * (sx + dir_x * 16) + 0.5 * ctrl_x + 0.25 * ex
                    py_m = 0.25 * (cy + dy * 8) + 0.5 * ctrl_y + 0.25 * ey
                    dx_m = ex - (sx + dir_x * 16)
                    dy_m = ey - (cy + dy * 8)
                    if not is_pos:
                        dx_m, dy_m = -dx_m, -dy_m
                    parts.append(_mid_arrow_svg(px_m - dx_m * 0.05, py_m - dy_m * 0.05, px_m + dx_m * 0.05, py_m + dy_m * 0.05, PALETTE["primary"]))
            # Outer radial rays
            for ang_deg in (-42, 0, 42):
                ang = math.radians(ang_deg)
                ax1 = sx - dir_x * 20 * math.cos(ang)
                ay1 = cy + 20 * math.sin(ang)
                ax2 = sx - dir_x * 96 * math.cos(ang)
                ay2 = cy + 96 * math.sin(ang)
                parts.append(f'  <line x1="{ax1:.1f}" y1="{ay1:.1f}" x2="{ax2:.1f}" y2="{ay2:.1f}" stroke="{PALETTE["primary"]}" stroke-width="1.7"/>')
                if is_pos:
                    parts.append(_mid_arrow_svg(ax1, ay1, ax2, ay2, PALETTE["primary"]))
                else:
                    parts.append(_mid_arrow_svg(ax2, ay2, ax1, ay1, PALETTE["primary"]))
        # Neutral point M at center
        parts.append(f'  <circle cx="{mx:.1f}" cy="{cy:.1f}" r="3.8" fill="{PALETTE["muted"]}"/>')
        parts.append(
            f'  <text x="{mx:.1f}" y="{cy + 18:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="11.5" font-weight="700" fill="{PALETTE["muted"]}">O (E = 0)</text>'
        )
        c1 = c2 = c_both
        s1 = s2 = s_both

    # Charge circles & labels
    for sx, col, sgn, qlbl in ((x1, c1, s1, q1_label), (x2, c2, s2, q2_label)):
        parts.append(f'  <circle cx="{sx:.1f}" cy="{cy:.1f}" r="18" fill="{col}" stroke="#ffffff" stroke-width="2.4"/>')
        parts.append(
            f'  <text x="{sx:.1f}" y="{cy + 7:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="20" font-weight="800" fill="#ffffff">{sgn}</text>'
        )
        parts.append(
            f'  <text x="{sx:.1f}" y="{cy + 36:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(qlbl)}</text>'
        )

    aria = f"Phổ đường sức điện của hệ hai điện tích điểm {q1_label} và {q2_label}"
    return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)


def plot_vi_characteristic(
    r1: float,
    r2: Optional[float] = None,
    u_max: float = 12.0,
    out_path: Optional[str] = None,
    label1: str = "R₁",
    label2: str = "R₂",
    u_step: float = 2.0,
    i_step: Optional[float] = None,
    i_decimals: int = 1,
    u_decimals: int = 0,
    title: Optional[str] = None,
) -> str:
    """Plot V-A characteristics I(U) for 1 or 2 resistors on a readable square grid."""
    W, H = 560, 330
    left, right, top, bottom = 78.0, 508.0, 44.0, 270.0

    i1_max = u_max / r1
    i2_max = (u_max / r2) if r2 is not None else 0.0
    i_top_raw = max(i1_max, i2_max)
    if i_step is None:
        # Pick clean step giving ~4-6 rows
        for cand in (0.1, 0.2, 0.25, 0.5, 1.0, 2.0, 5.0):
            if i_top_raw / cand <= 6.5:
                i_step = cand
                break
        else:
            i_step = round(i_top_raw / 5.0, 1)
    n_rows = max(4, int(math.ceil(i_top_raw / i_step)))
    i_lim = n_rows * i_step
    n_cols = max(4, int(round(u_max / u_step)))
    u_lim = n_cols * u_step

    def map_x(u: float) -> float:
        return left + (u / u_lim) * (right - left)

    def map_y(iv: float) -> float:
        return bottom - (iv / i_lim) * (bottom - top)

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    # Crisp square grid
    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1">')
    for c in range(1, n_cols + 1):
        px = map_x(c * u_step)
        parts.append(f'    <line x1="{px:.1f}" y1="{top:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
    for r in range(1, n_rows + 1):
        py = map_y(r * i_step)
        parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{right:.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 8:.1f}" x2="{left:.1f}" y2="{top - 16:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 8:.1f}" y1="{bottom:.1f}" x2="{right + 20:.1f}" y2="{bottom:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <text x="{left + 10:.1f}" y="{top - 6:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="700" fill="{PALETTE["text"]}">I (A)</text>'
    )
    parts.append(
        f'  <text x="{right + 18:.1f}" y="{bottom + 24:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="13.5" font-weight="700" fill="{PALETTE["text"]}">U (V)</text>'
    )
    parts.append(
        f'  <text x="{left - 10:.1f}" y="{bottom + 17:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="12.5" font-weight="700" fill="{PALETTE["muted"]}">0</text>'
    )

    # Ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">')
    for c in range(1, n_cols + 1):
        uv = c * u_step
        px = map_x(uv)
        parts.append(f'    <line x1="{px:.1f}" y1="{bottom - 3.5:.1f}" x2="{px:.1f}" y2="{bottom + 3.5:.1f}" stroke="{PALETTE["axis"]}" stroke-width="1.5"/>')
        parts.append(f'    <text x="{px:.1f}" y="{bottom + 20:.1f}" text-anchor="middle">{_esc(fmt_vn(uv, decimals=u_decimals))}</text>')
    for r in range(1, n_rows + 1):
        iv = r * i_step
        py = map_y(iv)
        parts.append(f'    <line x1="{left - 3.5:.1f}" y1="{py:.1f}" x2="{left + 3.5:.1f}" y2="{py:.1f}" stroke="{PALETTE["axis"]}" stroke-width="1.5"/>')
        parts.append(f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">{_esc(fmt_vn(iv, decimals=i_decimals))}</text>')
    parts.append("  </g>")

    # Plot lines + mark exact grid intersections
    resistors = [(r1, label1, PALETTE["primary"])]
    if r2 is not None:
        resistors.append((r2, label2, PALETTE["accent"]))

    for r_val, lbl, col in resistors:
        u_end = min(u_lim, i_lim * r_val)
        i_end = u_end / r_val
        px_e, py_e = map_x(u_end), map_y(i_end)
        parts.append(
            f'  <line x1="{left:.1f}" y1="{bottom:.1f}" x2="{px_e:.1f}" y2="{py_e:.1f}" '
            f'stroke="{col}" stroke-width="3.0" stroke-linecap="round"/>'
        )
        # Mark up to 3 clean grid points along the line
        for c in range(1, n_cols + 1):
            uv = c * u_step
            if uv > u_end + 1e-9:
                break
            iv = uv / r_val
            if abs(iv / i_step - round(iv / i_step)) < 1e-4:
                parts.append(
                    f'  <circle cx="{map_x(uv):.1f}" cy="{map_y(iv):.1f}" r="4.3" '
                    f'fill="{col}" stroke="#ffffff" stroke-width="1.8"/>'
                )
        parts.append(
            f'  <text x="{min(right + 12.0, px_e + 8.0):.1f}" y="{max(top + 12.0, py_e - 6.0):.1f}" '
            f'font-family="{FONT_SANS}" font-size="13.5" font-weight="800" fill="{col}">{_esc(lbl)}</text>'
        )

    aria = f"Đồ thị đặc trưng Vôn-Ampe I(U) của điện trở {label1}" + (f" và {label2}" if r2 is not None else "")
    return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)


def plot_dc_circuit(
    variant: str = "mixed_r3_r12",
    params: Optional[Dict[str, str]] = None,
    out_path: Optional[str] = None,
    title: Optional[str] = None,
) -> str:
    """Plot clean technical DC circuit schematics.

    variants: 'series', 'mixed_r3_r12', 'switches_k1_k2', 'lamp_resistor', 'capacitors'
    """
    W, H = 560, 290
    p = params or {}
    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    def _draw_source_top(x_mid: float, y: float, label: str) -> None:
        # Break wire between x_mid-14 and x_mid+14
        parts.append(f'  <line x1="{x_mid - 14:.1f}" y1="{y - 18:.1f}" x2="{x_mid - 14:.1f}" y2="{y + 18:.1f}" stroke="{PALETTE["axis"]}" stroke-width="2.4"/>')
        parts.append(f'  <line x1="{x_mid - 4:.1f}" y1="{y - 10:.1f}" x2="{x_mid - 4:.1f}" y2="{y + 10:.1f}" stroke="{PALETTE["axis"]}" stroke-width="4.2"/>')
        parts.append(f'  <line x1="{x_mid + 6:.1f}" y1="{y - 18:.1f}" x2="{x_mid + 6:.1f}" y2="{y + 18:.1f}" stroke="{PALETTE["axis"]}" stroke-width="2.4"/>')
        parts.append(f'  <line x1="{x_mid + 14:.1f}" y1="{y - 10:.1f}" x2="{x_mid + 14:.1f}" y2="{y + 10:.1f}" stroke="{PALETTE["axis"]}" stroke-width="4.2"/>')
        parts.append(f'  <text x="{x_mid - 22:.1f}" y="{y - 10:.1f}" text-anchor="end" font-family="{FONT_SANS}" font-size="13" font-weight="800" fill="{PALETTE["danger"]}">+</text>')
        parts.append(f'  <text x="{x_mid + 22:.1f}" y="{y - 10:.1f}" font-family="{FONT_SANS}" font-size="14" font-weight="800" fill="{PALETTE["primary"]}">−</text>')
        parts.append(f'  <text x="{x_mid:.1f}" y="{y - 24:.1f}" text-anchor="middle" font-family="{FONT_SANS}" font-size="13" font-weight="700" fill="{PALETTE["text"]}">{_esc(label)}</text>')

    def _draw_resistor(cx: float, cy: float, label: str, w: float = 72.0, h: float = 24.0, label_dy: float = -18.0) -> None:
        parts.append(
            f'  <rect x="{cx - w / 2:.1f}" y="{cy - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="3" '
            f'fill="{PALETTE["slate_soft"]}" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>'
        )
        parts.append(
            f'  <text x="{cx:.1f}" y="{cy + label_dy:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(label)}</text>'
        )

    def _draw_capacitor(cx: float, cy: float, label: str, label_dy: float = -22.0) -> None:
        parts.append(f'  <line x1="{cx - 7:.1f}" y1="{cy - 18:.1f}" x2="{cx - 7:.1f}" y2="{cy + 18:.1f}" stroke="{PALETTE["primary"]}" stroke-width="3.2"/>')
        parts.append(f'  <line x1="{cx + 7:.1f}" y1="{cy - 18:.1f}" x2="{cx + 7:.1f}" y2="{cy + 18:.1f}" stroke="{PALETTE["primary"]}" stroke-width="3.2"/>')
        parts.append(
            f'  <text x="{cx:.1f}" y="{cy + label_dy:.1f}" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(label)}</text>'
        )

    def _draw_meter(cx: float, cy: float, letter: str) -> None:
        parts.append(f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="16" fill="{PALETTE["blue_soft"]}" stroke="{PALETTE["primary"]}" stroke-width="2.2"/>')
        parts.append(f'  <text x="{cx:.1f}" y="{cy + 5:.1f}" text-anchor="middle" font-family="{FONT_SANS}" font-size="14" font-weight="800" fill="{PALETTE["primary"]}">{_esc(letter)}</text>')

    def _draw_lamp(cx: float, cy: float, label: str) -> None:
        parts.append(f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="18" fill="{PALETTE["amber_soft"]}" stroke="{PALETTE["accent"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="{cx - 12:.1f}" y1="{cy - 12:.1f}" x2="{cx + 12:.1f}" y2="{cy + 12:.1f}" stroke="{PALETTE["accent"]}" stroke-width="2"/>')
        parts.append(f'  <line x1="{cx + 12:.1f}" y1="{cy - 12:.1f}" x2="{cx - 12:.1f}" y2="{cy + 12:.1f}" stroke="{PALETTE["accent"]}" stroke-width="2"/>')
        parts.append(f'  <text x="{cx:.1f}" y="{cy + 34:.1f}" text-anchor="middle" font-family="{FONT_SANS}" font-size="12.5" font-weight="700" fill="{PALETTE["text"]}">{_esc(label)}</text>')

    def _draw_switch(x1: float, x2: float, y: float, label: str, closed: bool = False) -> None:
        parts.append(f'  <circle cx="{x1:.1f}" cy="{y:.1f}" r="3.2" fill="{PALETTE["axis"]}"/>')
        parts.append(f'  <circle cx="{x2:.1f}" cy="{y:.1f}" r="3.2" fill="{PALETTE["axis"]}"/>')
        y_tip = y if closed else (y - 16.0)
        parts.append(f'  <line x1="{x1:.1f}" y1="{y:.1f}" x2="{x2:.1f}" y2="{y_tip:.1f}" stroke="{PALETTE["accent"]}" stroke-width="2.4" stroke-linecap="round"/>')
        parts.append(f'  <text x="{(x1 + x2) / 2:.1f}" y="{y - 18:.1f}" text-anchor="middle" font-family="{FONT_SANS}" font-size="12" font-weight="800" fill="{PALETTE["accent"]}">{_esc(label)}</text>')

    src_lbl = p.get("source", "E, r")

    if variant == "series":
        # Outer loop: top source, bottom R1 and R2, left Ammeter A
        parts.append(f'  <polyline points="266,78 96,78 96,214 176,214" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="248" y1="214" x2="312" y2="214" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="384,214 464,214 464,78 294,78" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        _draw_source_top(280.0, 78.0, src_lbl)
        _draw_meter(96.0, 146.0, "A")
        _draw_resistor(212.0, 214.0, p.get("R1", "R₁"), label_dy=28.0)
        _draw_resistor(348.0, 214.0, p.get("R2", "R₂"), label_dy=28.0)
    elif variant == "switches_k1_k2":
        # Top source, left R0, right two parallel branches with (K1, R1) and (K2, R2)
        parts.append(f'  <polyline points="266,68 82,68 82,188 124,188" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="196" y1="188" x2="236" y2="188" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        # Upper branch y=144: K1 (262..298), R1 (364)
        parts.append(f'  <polyline points="236,188 236,144 262,144" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="298" y1="144" x2="328" y2="144" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="400,144 456,144 456,188" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        # Lower branch y=228: K2 (262..298), R2 (364)
        parts.append(f'  <polyline points="236,188 236,228 262,228" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="298" y1="228" x2="328" y2="228" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="400,228 456,228 456,188 486,188 486,68 294,68" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        for nx, ny in ((236, 188), (456, 188)):
            parts.append(f'  <circle cx="{nx}" cy="{ny}" r="3.6" fill="{PALETTE["axis"]}"/>')
        _draw_source_top(280.0, 68.0, src_lbl)
        _draw_resistor(160.0, 188.0, p.get("R0", "R₀"), label_dy=28.0)
        _draw_switch(262.0, 298.0, 144.0, "K₁", closed=False)
        _draw_switch(262.0, 298.0, 228.0, "K₂", closed=False)
        _draw_resistor(364.0, 144.0, p.get("R1", "R₁"), label_dy=-17.0)
        _draw_resistor(364.0, 228.0, p.get("R2", "R₂"), label_dy=28.0)
    elif variant == "lamp_resistor":
        # Source on top, Lamp Đ in series with auxiliary resistor Rx on bottom
        parts.append(f'  <polyline points="266,76 96,76 96,204 192,204" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="228" y1="204" x2="314" y2="204" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="386,204 464,204 464,76 294,76" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        _draw_source_top(280.0, 76.0, src_lbl)
        _draw_lamp(210.0, 204.0, p.get("lamp", "Đ"))
        _draw_resistor(350.0, 204.0, p.get("Rx", "Rₓ"), label_dy=30.0)
    elif variant == "capacitors":
        # Source U on top; bottom C3 in series with (C1 // C2)
        parts.append(f'  <polyline points="266,68 88,68 88,186 168,186" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="182" y1="186" x2="254" y2="186" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        # Parallel branches for C1 (y=142) and C2 (y=230)
        parts.append(f'  <polyline points="254,186 254,142 338,142" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="352,142 436,142 436,186" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="254,186 254,230 338,230" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="352,230 436,230 436,186 476,186 476,68 294,68" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        for nx, ny in ((254, 186), (436, 186)):
            parts.append(f'  <circle cx="{nx}" cy="{ny}" r="3.6" fill="{PALETTE["axis"]}"/>')
        _draw_source_top(280.0, 68.0, p.get("source", "U"))
        _draw_capacitor(175.0, 186.0, p.get("C3", "C₃"), label_dy=34.0)
        _draw_capacitor(345.0, 142.0, p.get("C1", "C₁"), label_dy=-23.0)
        _draw_capacitor(345.0, 230.0, p.get("C2", "C₂"), label_dy=34.0)
    else:
        # Default: mixed_r3_r12 -> Source (E,r) + Ammeter A + R3 nt (R1 // R2)
        parts.append(f'  <polyline points="266,68 82,68 82,188 128,188" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <line x1="200" y1="188" x2="254" y2="188" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        # Upper R1 (y=144), lower R2 (y=232)
        parts.append(f'  <polyline points="254,188 254,144 316,144" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="388,144 452,144 452,188" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="254,188 254,232 316,232" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        parts.append(f'  <polyline points="388,232 452,232 452,188 482,188 482,68 294,68" fill="none" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
        for nx, ny in ((254, 188), (452, 188)):
            parts.append(f'  <circle cx="{nx}" cy="{ny}" r="3.6" fill="{PALETTE["axis"]}"/>')
        _draw_source_top(280.0, 68.0, src_lbl)
        _draw_meter(82.0, 128.0, "A")
        _draw_resistor(164.0, 188.0, p.get("R3", "R₃"), label_dy=28.0)
        _draw_resistor(352.0, 144.0, p.get("R1", "R₁"), label_dy=-17.0)
        _draw_resistor(352.0, 232.0, p.get("R2", "R₂"), label_dy=28.0)

    aria = f"Sơ đồ mạch điện một chiều biến thể {variant}"
    return _save_svg(_svg_wrapper(W, H, aria, "\n".join(parts)), out_path)


def plot_flux_piecewise(
    points: Sequence[Tuple[float, float]],
    out_path: Optional[str] = None,
    mode: str = "flux",
    x_label: Optional[str] = None,
    y_label: Optional[str] = None,
    x_unit: str = "s",
    y_unit: str = "mWb",
    x_step: Optional[float] = None,
    y_step: Optional[float] = None,
    x_decimals: int = 1,
    y_decimals: int = 1,
    n0_val: Optional[float] = None,
    half_life: Optional[float] = None,
    title: Optional[str] = None,
) -> str:
    """Plot piecewise magnetic flux Φ(t), linear ln N(t) decay, or N_α(t) growth curve on a square grid."""
    W, H = 560, 330
    left, right, top, bottom = 80.0, 510.0, 44.0, 270.0

    parts: List[str] = []
    if title:
        parts.append(
            f'  <text x="{W / 2:.1f}" y="22" text-anchor="middle" font-family="{FONT_SANS}" '
            f'font-size="13" font-weight="700" fill="{PALETTE["muted"]}">{_esc(title)}</text>'
        )

    if mode == "n_alpha" and n0_val is not None and half_life is not None:
        x_lim = half_life * 3.0 if x_step is None else max(half_life * 3.0, x_step * 4.0)
        x_st = half_life if x_step is None else x_step
        y_st = n0_val / 4.0 if y_step is None else y_step
        y_lim = n0_val
        y_min = 0.0
    else:
        xs = [float(pt[0]) for pt in points]
        ys = [float(pt[1]) for pt in points]
        x_lim = max(xs)
        y_max = max(ys)
        y_raw_min = min(ys)
        y_min = (y_raw_min - (y_step or 1.0)) if mode == "ln_decay" and y_raw_min > 5.0 else min(0.0, y_raw_min)
        x_st = x_step if x_step is not None else (x_lim / 4.0)
        y_st = y_step if y_step is not None else max((y_max - y_min) / 4.0, 1.0)
        y_lim = math.ceil(y_max / y_st) * y_st
        y_min = math.floor(y_min / y_st) * y_st

    def map_x(xv: float) -> float:
        return left + (xv / x_lim) * (right - left)

    def map_y(yv: float) -> float:
        return bottom - ((yv - y_min) / (y_lim - y_min)) * (bottom - top)

    # Square grid
    parts.append(f'  <g stroke="{PALETTE["grid"]}" stroke-width="1">')
    n_cols = max(1, int(round(x_lim / x_st)))
    for c in range(1, n_cols + 1):
        px = map_x(c * x_st)
        parts.append(f'    <line x1="{px:.1f}" y1="{top:.1f}" x2="{px:.1f}" y2="{bottom:.1f}"/>')
    n_rows = max(1, int(round((y_lim - y_min) / y_st)))
    for r in range(0, n_rows + 1):
        yv = y_min + r * y_st
        py = map_y(yv)
        parts.append(f'    <line x1="{left:.1f}" y1="{py:.1f}" x2="{right:.1f}" y2="{py:.1f}"/>')
    parts.append("  </g>")

    # Axes
    y0_px = map_y(0.0) if y_min <= 0.0 <= y_lim else bottom
    parts.append(
        f'  <line x1="{left:.1f}" y1="{bottom + 8:.1f}" x2="{left:.1f}" y2="{top - 16:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    parts.append(
        f'  <line x1="{left - 8:.1f}" y1="{y0_px:.1f}" x2="{right + 20:.1f}" y2="{y0_px:.1f}" '
        f'stroke="{PALETTE["axis"]}" stroke-width="2.1" marker-end="url(#arr-axis)"/>'
    )
    xl = x_label or f"t ({x_unit})"
    if y_label:
        yl = y_label
    elif mode == "ln_decay":
        yl = "ln N"
    elif mode == "n_alpha":
        yl = f"Nα ({y_unit})"
    else:
        yl = f"Φ ({y_unit})"
    parts.append(
        f'  <text x="{left + 10:.1f}" y="{top - 6:.1f}" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">{_esc(yl)}</text>'
    )
    parts.append(
        f'  <text x="{right + 18:.1f}" y="{y0_px + 22:.1f}" text-anchor="end" font-family="{FONT_SANS}" '
        f'font-size="13" font-weight="700" fill="{PALETTE["text"]}">{_esc(xl)}</text>'
    )

    # Ticks
    parts.append(f'  <g font-family="{FONT_SANS}" font-size="11.5" font-weight="700" fill="{PALETTE["text"]}">')
    for c in range(0, n_cols + 1):
        xv = c * x_st
        px = map_x(xv)
        if c > 0:
            parts.append(f'    <line x1="{px:.1f}" y1="{y0_px - 3.5:.1f}" x2="{px:.1f}" y2="{y0_px + 3.5:.1f}" stroke="{PALETTE["axis"]}" stroke-width="1.5"/>')
        parts.append(f'    <text x="{px:.1f}" y="{bottom + 20:.1f}" text-anchor="middle">{_esc(fmt_vn(xv, decimals=x_decimals))}</text>')
    for r in range(0, n_rows + 1):
        yv = y_min + r * y_st
        py = map_y(yv)
        parts.append(f'    <line x1="{left - 3.5:.1f}" y1="{py:.1f}" x2="{left + 3.5:.1f}" y2="{py:.1f}" stroke="{PALETTE["axis"]}" stroke-width="1.5"/>')
        parts.append(f'    <text x="{left - 10:.1f}" y="{py + 4:.1f}" text-anchor="end">{_esc(fmt_vn(yv, decimals=y_decimals))}</text>')
    parts.append("  </g>")

    if mode == "n_alpha" and n0_val is not None and half_life is not None:
        # Asymptote line N0
        parts.append(
            f'  <line x1="{left:.1f}" y1="{map_y(n0_val):.1f}" x2="{right:.1f}" y2="{map_y(n0_val):.1f}" '
            f'stroke="{PALETTE["muted"]}" stroke-width="1.5" stroke-dasharray="6 4"/>'
        )
        n_samples = 54
        cmds: List[str] = []
        for s in range(n_samples + 1):
            ts = (s / float(n_samples)) * x_lim
            ys_val = n0_val * (1.0 - 0.5 ** (ts / half_life))
            cmds.append(f"{'M' if s == 0 else 'L'} {map_x(ts):.1f} {map_y(ys_val):.1f}")
        parts.append(
            f'  <path d="{" ".join(cmds)}" fill="none" stroke="{PALETTE["secondary"]}" '
            f'stroke-width="3.0" stroke-linecap="round"/>'
        )
        for k in (1, 2, 3):
            tk = k * half_life
            if tk <= x_lim + 1e-9:
                yk = n0_val * (1.0 - 0.5 ** k)
                parts.append(
                    f'  <circle cx="{map_x(tk):.1f}" cy="{map_y(yk):.1f}" r="4.5" '
                    f'fill="{PALETTE["secondary"]}" stroke="#ffffff" stroke-width="1.8"/>'
                )
    else:
        col = PALETTE["secondary"] if mode == "ln_decay" else PALETTE["primary"]
        poly = " ".join(f"{map_x(px):.1f},{map_y(py):.1f}" for px, py in points)
        parts.append(
            f'  <polyline points="{poly}" fill="none" stroke="{col}" '
            f'stroke-width="3.0" stroke-linejoin="round" stroke-linecap="round"/>'
        )
        for px, py in points:
            parts.append(
                f'  <circle cx="{map_x(px):.1f}" cy="{map_y(py):.1f}" r="4.6" '
                f'fill="{col}" stroke="#ffffff" stroke-width="2"/>'
            )

    aria_map = {
        "flux": "Đồ thị biến thiên từ thông Φ(t) theo thời gian dạng đường gấp khúc",
        "ln_decay": "Đồ thị tuyến tính ln N theo thời gian t của quá trình phóng xạ",
        "n_alpha": "Đồ thị số hạt nhân con / hạt alpha tạo thành theo thời gian",
    }
    return _save_svg(_svg_wrapper(W, H, aria_map.get(mode, "Đồ thị vật lí"), "\n".join(parts)), out_path)


SVG_TEMPLATES_CATALOG = [
    ("plot_pv_cycle", "Đồ thị khí lí tưởng (p–V) có đường hyperbol đẳng nhiệt & mũi tên chu trình"),
    ("plot_pt_cycle", "Đồ thị khí lí tưởng (p–T) có đường đẳng tích kéo dài qua gốc tọa độ O"),
    ("plot_vt_cycle", "Đồ thị khí lí tưởng (V–T) có đường đẳng áp kéo dài qua gốc tọa độ O"),
    ("plot_heating_curve_ph", "Đồ thị nhiệt độ – thời gian (t–τ) đun nóng chất lỏng qua 2 điểm P, H"),
    ("plot_melting_comparison", "Đồ thị nóng chảy (t–τ) chất rắn kết tinh so sánh chất rắn vô định hình"),
    ("plot_radioactive_decay", "Đồ thị phân rã phóng xạ N(t) hoặc H(t) theo thời gian"),
    ("plot_magnetic_loop_in_b", "Sơ đồ khung dây dẫn đặt nghiêng góc α trong từ trường đều B"),
    ("plot_current_balance", "Sơ đồ kỹ thuật thí nghiệm cân dòng điện đo cảm ứng từ B"),
    ("plot_magnet_solenoid", "Sơ đồ nam châm chuyển động tương đối với ống dây nối điện kế G"),
    ("plot_sliding_rod_rails", "Sơ đồ thanh dẫn MN trượt trên hai thanh ray song song trong từ trường đều B"),
    ("plot_shm_two_curves", "Đồ thị li độ – thời gian x(t) của 1 hoặc 2 dao động điều hòa trên lưới tọa độ"),
    ("plot_energy_time", "Đồ thị biến thiên thế năng Wt(t) / động năng Wđ(t) theo thời gian có mốc T/4..T"),
    ("plot_standing_wave", "Hình sóng dừng trên dây (2 đầu cố định & 1 đầu cố định – 1 đầu tự do) có nút và bụng"),
    ("plot_electric_field", "Sơ đồ đường sức điện (lưỡng cực, cùng dấu, đơn tích) & tam giác vuông ABC trong E đều"),
    ("plot_vi_characteristic", "Đồ thị đặc trưng Vôn–Ampe I(U) của hai điện trở R1, R2 trên lưới ô vuông"),
    ("plot_dc_circuit", "Sơ đồ mạch điện một chiều (nối tiếp, hỗn hợp, khóa K1/K2, đèn + Rx, bộ tụ điện)"),
    ("plot_flux_piecewise", "Đồ thị từ thông Φ(t) gấp khúc, đồ thị tuyến tính ln N(t) và đường cong Nα(t)"),
]
