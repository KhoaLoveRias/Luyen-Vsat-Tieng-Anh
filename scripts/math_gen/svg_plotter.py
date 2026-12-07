"""Pure-XML SVG plotter for V-SAT Math diagrams (BBT, graphs, 3D/Oxyz, 2D optimization)."""

from __future__ import annotations

import math
import xml.sax.saxutils as saxutils
from pathlib import Path
from typing import Callable, Dict, List, Optional, Sequence, Tuple

from .utils import fmt_num_vn

FONT_SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
FONT_MATH = "Georgia, 'Times New Roman', serif"

PALETTE = {
    "bg": "#FFFFFF",
    "axis": "#0F172A",
    "grid": "#CBD5E1",
    "grid_light": "#E2E8F0",
    "text": "#0F172A",
    "muted": "#475569",
    "primary": "#2563EB",
    "secondary": "#0F766E",
    "danger": "#DC2626",
    "blue_fill": "#DBEAFE",
    "teal_fill": "#CCFBF1",
    "red_fill": "#FEE2E2",
    "water_fill": "#E0F2FE",
    "surface": "#F8FAFC",
}


def _esc(text: str) -> str:
    return saxutils.escape(str(text))


def _save_svg(svg_content: str, out_path: Optional[str]) -> str:
    if out_path:
        p = Path(out_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(svg_content, encoding="utf-8")
    return svg_content


def _svg_wrapper(width: int, height: int, aria_label: str, body: str, extra_defs: str = "") -> str:
    defs = (
        '  <defs>\n'
        '    <marker id="arr-axis" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["axis"]}"/>\n'
        '    </marker>\n'
        '    <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="6.5" markerHeight="6.5" orient="auto">\n'
        f'      <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="{PALETTE["primary"]}"/>\n'
        '    </marker>\n'
        '    <marker id="arr-dim" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">\n'
        f'      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="{PALETTE["muted"]}"/>\n'
        '    </marker>\n'
        '    <pattern id="hatch-blue" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">\n'
        f'      <rect width="8" height="8" fill="{PALETTE["blue_fill"]}" fill-opacity="0.55"/>\n'
        f'      <line x1="0" y1="0" x2="0" y2="8" stroke="{PALETTE["primary"]}" stroke-width="1.3" stroke-opacity="0.55"/>\n'
        '    </pattern>\n'
        '    <pattern id="hatch-teal" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">\n'
        f'      <rect width="8" height="8" fill="{PALETTE["teal_fill"]}" fill-opacity="0.6"/>\n'
        f'      <line x1="0" y1="0" x2="0" y2="8" stroke="{PALETTE["secondary"]}" stroke-width="1.3" stroke-opacity="0.55"/>\n'
        '    </pattern>\n'
        '    <pattern id="hatch-red" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">\n'
        f'      <rect width="8" height="8" fill="{PALETTE["red_fill"]}" fill-opacity="0.6"/>\n'
        f'      <line x1="0" y1="0" x2="0" y2="8" stroke="{PALETTE["danger"]}" stroke-width="1.3" stroke-opacity="0.55"/>\n'
        '    </pattern>\n'
        f'{extra_defs}'
        '  </defs>\n'
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" role="img" aria-label="{_esc(aria_label)}">\n'
        f'  <rect width="{width}" height="{height}" fill="{PALETTE["bg"]}" rx="8"/>\n'
        f'{defs}'
        f'{body}\n'
        '</svg>\n'
    )


def _text(
    x: float,
    y: float,
    txt: str,
    size: int = 14,
    fill: str = PALETTE["text"],
    anchor: str = "middle",
    weight: str = "600",
    italic: bool = False,
    font: str = FONT_SANS,
) -> str:
    style = " font-style=\"italic\"" if italic else ""
    return (
        f'  <text x="{x:.1f}" y="{y:.1f}" font-family="{font}" font-size="{size}" '
        f'font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"{style}>{_esc(txt)}</text>'
    )


# ---------------------------------------------------------------------------
# 1. Bảng biến thiên (BBT) chuẩn SGK Việt Nam
# ---------------------------------------------------------------------------
def plot_variation_table(
    x_nodes: Sequence[str],
    fp_markers: Sequence[str],
    fp_signs: Sequence[str],
    f_nodes: Sequence[Dict[str, str]],
    fn_label: str = "f(x)",
    fp_label: str = "f'(x)",
    title: str = "",
    out_path: Optional[str] = None,
) -> str:
    """Draw a Vietnamese textbook 3-row variation table (BBT).

    Parameters
    ----------
    x_nodes : list of N strings, e.g. ["−∞", "0", "2", "+∞"]
    fp_markers : list of N-2 strings at interior x_nodes: "0" or "||"
    fp_signs : list of N-1 strings on intervals: "+" or "-"
    f_nodes : list of N dicts describing the f(x) value(s) at each x_node:
        Normal node: {"val": "3", "pos": "top"|"bot"|"mid"}
        Asymptote node ("||"): {"left": "−∞", "left_pos": "bot", "right": "+∞", "right_pos": "top", "asym": "1"}
    """
    n = len(x_nodes)
    assert len(fp_signs) == n - 1
    assert len(fp_markers) == n - 2
    assert len(f_nodes) == n

    w = max(540, 110 + (n - 1) * 125)
    top_pad = 36 if title else 16
    row1_h = 40
    row2_h = 40
    row3_h = 112
    h = top_pad + row1_h + row2_h + row3_h + 18

    left_x = 18
    label_w = 72
    table_x0 = left_x
    table_x1 = w - 18
    body_x0 = table_x0 + label_w
    body_w = table_x1 - body_x0

    y0 = top_pad
    y1 = y0 + row1_h
    y2 = y1 + row2_h
    y3 = y2 + row3_h

    # Compute x positions for the N nodes
    margin = 34
    span = body_w - 2 * margin
    xs = [body_x0 + margin + span * i / (n - 1) for i in range(n)]

    y_top = y2 + 24
    y_mid = (y2 + y3) / 2.0 + 4
    y_bot = y3 - 18

    def _pos_y(pos_key: str) -> float:
        if pos_key == "top":
            return y_top
        if pos_key == "bot":
            return y_bot
        return y_mid

    elems: List[str] = []
    if title:
        elems.append(_text(w / 2.0, 22, title, size=14, weight="700"))

    # Outer table frame & header tint
    elems.append(
        f'  <rect x="{table_x0}" y="{y0}" width="{table_x1 - table_x0}" height="{y3 - y0}" '
        f'fill="{PALETTE["bg"]}" stroke="{PALETTE["axis"]}" stroke-width="1.6" rx="4"/>'
    )
    elems.append(
        f'  <rect x="{table_x0 + 1}" y="{y0 + 1}" width="{label_w - 1}" height="{y3 - y0 - 2}" '
        f'fill="{PALETTE["surface"]}"/>'
    )
    # Horizontal dividers & left column divider
    elems.append(f'  <line x1="{table_x0}" y1="{y1}" x2="{table_x1}" y2="{y1}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')
    elems.append(f'  <line x1="{table_x0}" y1="{y2}" x2="{table_x1}" y2="{y2}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')
    elems.append(f'  <line x1="{body_x0}" y1="{y0}" x2="{body_x0}" y2="{y3}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')

    # Row labels
    elems.append(_text(table_x0 + label_w / 2, y0 + 25, "x", size=15, italic=True, font=FONT_MATH))
    elems.append(_text(table_x0 + label_w / 2, y1 + 25, fp_label, size=15, italic=True, font=FONT_MATH))
    elems.append(_text(table_x0 + label_w / 2, (y2 + y3) / 2 + 5, fn_label, size=15, italic=True, font=FONT_MATH))

    # Row 1: x nodes
    for i, lbl in enumerate(x_nodes):
        elems.append(_text(xs[i], y0 + 25, lbl, size=14, weight="700"))

    # Row 2: signs & interior markers (0 or ||)
    for i, sgn in enumerate(fp_signs):
        mx = (xs[i] + xs[i + 1]) / 2.0
        col = PALETTE["primary"] if sgn == "+" else PALETTE["danger"]
        elems.append(_text(mx, y1 + 26, sgn, size=16, fill=col, weight="800"))

    for i, mk in enumerate(fp_markers):
        nx = xs[i + 1]
        if mk == "||":
            # Double vertical bar through row 2 and row 3
            elems.append(f'  <line x1="{nx - 3:.1f}" y1="{y1}" x2="{nx - 3:.1f}" y2="{y3}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')
            elems.append(f'  <line x1="{nx + 3:.1f}" y1="{y1}" x2="{nx + 3:.1f}" y2="{y3}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')
        elif mk == "0":
            elems.append(_text(nx, y1 + 25, "0", size=14, weight="700"))

    # Row 3: values at nodes and diagonal arrows on intervals
    for i, info in enumerate(f_nodes):
        nx = xs[i]
        if info.get("asym"):
            l_y = _pos_y(info.get("left_pos", "bot"))
            r_y = _pos_y(info.get("right_pos", "top"))
            elems.append(_text(nx - 16, l_y, info["left"], size=13, anchor="end", weight="700"))
            elems.append(_text(nx + 16, r_y, info["right"], size=13, anchor="start", weight="700"))
        else:
            py = _pos_y(info.get("pos", "mid"))
            elems.append(_text(nx, py, info["val"], size=14, weight="700"))

    # Arrows connecting interval i -> i+1
    for i, sgn in enumerate(fp_signs):
        left_info = f_nodes[i]
        right_info = f_nodes[i + 1]

        x_start = xs[i] + (32 if left_info.get("asym") else 22)
        x_end = xs[i + 1] - (32 if right_info.get("asym") else 22)

        if left_info.get("asym"):
            y_start = _pos_y(left_info.get("right_pos", "bot")) - 4
        else:
            y_start = _pos_y(left_info.get("pos", "mid")) - 4

        if right_info.get("asym"):
            y_end = _pos_y(right_info.get("left_pos", "top")) - 4
        else:
            y_end = _pos_y(right_info.get("pos", "mid")) - 4

        # Nudge slightly so arrow does not collide with text
        dy = y_end - y_start
        dx = x_end - x_start
        length = math.hypot(dx, dy)
        if length > 24:
            ux, uy = dx / length, dy / length
            ax1, ay1 = x_start + ux * 4, y_start + uy * 8
            ax2, ay2 = x_end - ux * 6, y_end - uy * 8
        else:
            ax1, ay1, ax2, ay2 = x_start, y_start, x_end, y_end

        elems.append(
            f'  <line x1="{ax1:.1f}" y1="{ay1:.1f}" x2="{ax2:.1f}" y2="{ay2:.1f}" '
            f'stroke="{PALETTE["primary"]}" stroke-width="2.1" marker-end="url(#arr-blue)"/>'
        )

    svg = _svg_wrapper(w, h, title or "Bảng biến thiên hàm số", "\n".join(elems))
    return _save_svg(svg, out_path)


# ---------------------------------------------------------------------------
# 2. Coordinate Axes Helper & Function Graphs
# ---------------------------------------------------------------------------
class _CoordPlane:
    def __init__(
        self,
        width: int,
        height: int,
        x_min: float,
        x_max: float,
        y_min: float,
        y_max: float,
        pad_l: float = 48,
        pad_r: float = 34,
        pad_t: float = 34,
        pad_b: float = 40,
    ):
        self.w = width
        self.h = height
        self.x_min = x_min
        self.x_max = x_max
        self.y_min = y_min
        self.y_max = y_max
        self.x0 = pad_l
        self.x1 = width - pad_r
        self.y0 = pad_t
        self.y1 = height - pad_b

    def sx(self, x: float) -> float:
        return self.x0 + (x - self.x_min) / (self.x_max - self.x_min) * (self.x1 - self.x0)

    def sy(self, y: float) -> float:
        return self.y1 - (y - self.y_min) / (self.y_max - self.y_min) * (self.y1 - self.y0)

    def clip_def(self, clip_id: str) -> str:
        return (
            f'    <clipPath id="{clip_id}">'
            f'<rect x="{self.x0:.1f}" y="{self.y0:.1f}" '
            f'width="{self.x1 - self.x0:.1f}" height="{self.y1 - self.y0:.1f}"/>'
            f'</clipPath>\n'
        )

    def grid_and_axes(
        self,
        x_ticks: Sequence[float],
        y_ticks: Sequence[float],
        x_label: str = "x",
        y_label: str = "y",
        show_origin: bool = True,
    ) -> List[str]:
        out: List[str] = []
        # Light grid
        for xt in x_ticks:
            px = self.sx(xt)
            out.append(
                f'  <line x1="{px:.1f}" y1="{self.y0:.1f}" x2="{px:.1f}" y2="{self.y1:.1f}" '
                f'stroke="{PALETTE["grid_light"]}" stroke-width="1"/>'
            )
        for yt in y_ticks:
            py = self.sy(yt)
            out.append(
                f'  <line x1="{self.x0:.1f}" y1="{py:.1f}" x2="{self.x1:.1f}" y2="{py:.1f}" '
                f'stroke="{PALETTE["grid_light"]}" stroke-width="1"/>'
            )

        # Axes lines (clamped inside plot box if 0 is outside)
        ax_y = self.sy(0.0) if self.y_min <= 0 <= self.y_max else self.y1
        ax_x = self.sx(0.0) if self.x_min <= 0 <= self.x_max else self.x0

        out.append(
            f'  <line x1="{self.x0 - 8:.1f}" y1="{ax_y:.1f}" x2="{self.x1 + 12:.1f}" y2="{ax_y:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.8" marker-end="url(#arr-axis)"/>'
        )
        out.append(
            f'  <line x1="{ax_x:.1f}" y1="{self.y1 + 8:.1f}" x2="{ax_x:.1f}" y2="{self.y0 - 12:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="1.8" marker-end="url(#arr-axis)"/>'
        )

        # Axis labels
        out.append(_text(self.x1 + 18, ax_y + 5, x_label, size=14, italic=True, font=FONT_MATH, anchor="start"))
        out.append(_text(ax_x + 12, self.y0 - 6, y_label, size=14, italic=True, font=FONT_MATH, anchor="start"))

        if show_origin and self.x_min <= 0 <= self.x_max and self.y_min <= 0 <= self.y_max:
            out.append(_text(ax_x - 10, ax_y + 15, "O", size=13, italic=True, font=FONT_MATH, anchor="end"))

        # Tick marks and labels
        for xt in x_ticks:
            if abs(xt) < 1e-9 and show_origin:
                continue
            px = self.sx(xt)
            out.append(f'  <line x1="{px:.1f}" y1="{ax_y - 3.5:.1f}" x2="{px:.1f}" y2="{ax_y + 3.5:.1f}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')
            out.append(_text(px, ax_y + 17, fmt_num_vn(xt, 1), size=12, fill=PALETTE["muted"], weight="600"))

        for yt in y_ticks:
            if abs(yt) < 1e-9 and show_origin:
                continue
            py = self.sy(yt)
            out.append(f'  <line x1="{ax_x - 3.5:.1f}" y1="{py:.1f}" x2="{ax_x + 3.5:.1f}" y2="{py:.1f}" stroke="{PALETTE["axis"]}" stroke-width="1.4"/>')
            out.append(_text(ax_x - 8, py + 4, fmt_num_vn(yt, 1), size=12, fill=PALETTE["muted"], anchor="end", weight="600"))

        return out

    def sample_polyline(
        self,
        func: Callable[[float], float],
        x_start: float,
        x_end: float,
        steps: int = 72,
        color: str = PALETTE["primary"],
        width: float = 2.4,
        clip_id: Optional[str] = None,
        dashed: bool = False,
    ) -> str:
        pts: List[str] = []
        y_lo = self.y_min - (self.y_max - self.y_min) * 0.4
        y_hi = self.y_max + (self.y_max - self.y_min) * 0.4
        segments: List[List[str]] = []
        for i in range(steps + 1):
            x = x_start + (x_end - x_start) * i / steps
            try:
                y = func(x)
            except ZeroDivisionError:
                if pts:
                    segments.append(pts)
                    pts = []
                continue
            if not math.isfinite(y) or y < y_lo or y > y_hi:
                if pts:
                    segments.append(pts)
                    pts = []
                continue
            pts.append(f"{self.sx(x):.1f},{self.sy(y):.1f}")
        if pts:
            segments.append(pts)

        clip_attr = f' clip-path="url(#{clip_id})"' if clip_id else ""
        dash_attr = ' stroke-dasharray="6,4"' if dashed else ""
        lines = []
        for seg in segments:
            if len(seg) >= 2:
                lines.append(
                    f'  <polyline points="{" ".join(seg)}" fill="none" stroke="{color}" '
                    f'stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"{dash_attr}{clip_attr}/>'
                )
        return "\n".join(lines)


def plot_cubic_or_derivative(
    func: Callable[[float], float],
    x_range: Tuple[float, float],
    y_range: Tuple[float, float],
    x_ticks: Sequence[float],
    y_ticks: Sequence[float],
    key_points: Sequence[Tuple[float, float, str]],
    curve_label: str = "y = f(x)",
    title: str = "",
    out_path: Optional[str] = None,
) -> str:
    """Plot a smooth polynomial curve f(x) or f'(x) with extrema/intercept guides."""
    w, h = 480, 320
    plane = _CoordPlane(w, h, x_range[0], x_range[1], y_range[0], y_range[1], pad_t=42 if title else 28)
    elems: List[str] = []
    if title:
        elems.append(_text(w / 2, 20, title, size=14, weight="700"))
    elems.extend(plane.grid_and_axes(x_ticks, y_ticks))
    elems.append(plane.sample_polyline(func, x_range[0], x_range[1], steps=80, clip_id="plot-clip"))

    ax_x = plane.sx(0.0)
    ax_y = plane.sy(0.0)
    for px_val, py_val, lbl in key_points:
        px, py = plane.sx(px_val), plane.sy(py_val)
        if abs(px_val) > 1e-6 and abs(py_val) > 1e-6:
            elems.append(
                f'  <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{ax_y:.1f}" '
                f'stroke="{PALETTE["muted"]}" stroke-width="1.2" stroke-dasharray="4,3"/>'
            )
            elems.append(
                f'  <line x1="{px:.1f}" y1="{py:.1f}" x2="{ax_x:.1f}" y2="{py:.1f}" '
                f'stroke="{PALETTE["muted"]}" stroke-width="1.2" stroke-dasharray="4,3"/>'
            )
        elems.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4" fill="{PALETTE["danger"]}" stroke="#FFFFFF" stroke-width="1.4"/>')
        if lbl:
            dy = -10 if py > plane.y0 + 26 else 16
            elems.append(_text(px + 8, py + dy, lbl, size=12, fill=PALETTE["text"], anchor="start", weight="700"))

    elems.append(_text(plane.x1 - 8, plane.y0 + 18, curve_label, size=13, fill=PALETTE["primary"], anchor="end", italic=True, font=FONT_MATH))
    svg = _svg_wrapper(w, h, title or curve_label, "\n".join(elems), extra_defs=plane.clip_def("plot-clip"))
    return _save_svg(svg, out_path)


def plot_rational_asymptotes(
    func: Callable[[float], float],
    v_asym: float,
    oblique_m: float,
    oblique_b: float,
    x_range: Tuple[float, float],
    y_range: Tuple[float, float],
    x_ticks: Sequence[float],
    y_ticks: Sequence[float],
    curve_label: str = "y = f(x)",
    asym_label: str = "",
    title: str = "",
    out_path: Optional[str] = None,
) -> str:
    """Plot a rational function with vertical asymptote x = v_asym and oblique/horizontal asymptote y = m*x + b."""
    w, h = 480, 330
    plane = _CoordPlane(w, h, x_range[0], x_range[1], y_range[0], y_range[1], pad_t=42 if title else 28)
    elems: List[str] = []
    if title:
        elems.append(_text(w / 2, 20, title, size=14, weight="700"))
    elems.extend(plane.grid_and_axes(x_ticks, y_ticks))

    # Vertical asymptote
    vx = plane.sx(v_asym)
    elems.append(
        f'  <line x1="{vx:.1f}" y1="{plane.y0:.1f}" x2="{vx:.1f}" y2="{plane.y1:.1f}" '
        f'stroke="{PALETTE["danger"]}" stroke-width="1.6" stroke-dasharray="6,4"/>'
    )
    elems.append(_text(vx + 6, plane.y0 + 16, f"x = {fmt_num_vn(v_asym, 1)}", size=12, fill=PALETTE["danger"], anchor="start", weight="700"))

    # Oblique / horizontal asymptote
    elems.append(
        plane.sample_polyline(
            lambda x: oblique_m * x + oblique_b,
            x_range[0],
            x_range[1],
            steps=40,
            color=PALETTE["secondary"],
            width=1.6,
            clip_id="rat-clip",
            dashed=True,
        )
    )
    if asym_label:
        elems.append(_text(plane.x1 - 6, plane.y0 + 34, asym_label, size=12, fill=PALETTE["secondary"], anchor="end", weight="700"))

    # Left and right branches
    eps = 0.04
    if v_asym - eps > x_range[0]:
        elems.append(plane.sample_polyline(func, x_range[0], v_asym - eps, steps=70, clip_id="rat-clip"))
    if v_asym + eps < x_range[1]:
        elems.append(plane.sample_polyline(func, v_asym + eps, x_range[1], steps=70, clip_id="rat-clip"))

    elems.append(_text(plane.x1 - 6, plane.y0 + 16, curve_label, size=13, fill=PALETTE["primary"], anchor="end", italic=True, font=FONT_MATH))
    svg = _svg_wrapper(w, h, title or "Đồ thị hàm phân thức", "\n".join(elems), extra_defs=plane.clip_def("rat-clip"))
    return _save_svg(svg, out_path)


def plot_integral_regions(
    f_func: Callable[[float], float],
    g_func: Optional[Callable[[float], float]],
    bounds: Sequence[float],
    region_labels: Sequence[str],
    x_range: Tuple[float, float],
    y_range: Tuple[float, float],
    x_ticks: Sequence[float],
    y_ticks: Sequence[float],
    f_label: str = "y = f(x)",
    g_label: str = "",
    title: str = "",
    out_path: Optional[str] = None,
) -> str:
    """Plot hatched area regions S1, S2, (S3) between f(x) and g(x) (or Ox if g_func is None)."""
    w, h = 500, 320
    plane = _CoordPlane(w, h, x_range[0], x_range[1], y_range[0], y_range[1], pad_t=42 if title else 28)
    elems: List[str] = []
    if title:
        elems.append(_text(w / 2, 20, title, size=14, weight="700"))
    elems.extend(plane.grid_and_axes(x_ticks, y_ticks))

    g = g_func if g_func is not None else (lambda _x: 0.0)
    patterns = ["hatch-blue", "hatch-teal", "hatch-red"]
    label_colors = [PALETTE["primary"], PALETTE["secondary"], PALETTE["danger"]]

    for idx in range(len(bounds) - 1):
        a, b = bounds[idx], bounds[idx + 1]
        steps = 40
        top_pts: List[str] = []
        bot_pts: List[str] = []
        sum_y = 0.0
        for k in range(steps + 1):
            x = a + (b - a) * k / steps
            yf = f_func(x)
            yg = g(x)
            top_pts.append(f"{plane.sx(x):.1f},{plane.sy(yf):.1f}")
            bot_pts.append(f"{plane.sx(x):.1f},{plane.sy(yg):.1f}")
            sum_y += 0.5 * (yf + yg)
        poly_pts = " ".join(top_pts + list(reversed(bot_pts)))
        pat = patterns[idx % len(patterns)]
        elems.append(f'  <polygon points="{poly_pts}" fill="url(#{pat})" stroke="none" clip-path="url(#int-clip)"/>')

        if idx < len(region_labels) and region_labels[idx]:
            cx = 0.5 * (a + b)
            cy = sum_y / (steps + 1)
            peak_y = max((abs(f_func(a + (b - a) * k / steps) - g(a + (b - a) * k / steps)) for k in range(steps + 1)), default=0.0)
            mid_px = plane.sx(cx)
            mid_py = plane.sy(cy)
            if peak_y > 0 and abs(plane.sy(cy) - plane.sy(g(cx))) < 14:
                # Shallow lobe: place label slightly outside peak so it stays crisp and never touches axis
                sign_dir = 1.0 if (f_func(cx) - g(cx)) >= 0 else -1.0
                mid_py = plane.sy(f_func(cx)) - sign_dir * 10.0
            else:
                mid_py = mid_py + 4.0
            elems.append(_text(mid_px, mid_py, region_labels[idx], size=14, fill=label_colors[idx % 3], weight="800"))

    # Curves
    elems.append(plane.sample_polyline(f_func, x_range[0], x_range[1], steps=84, color=PALETTE["primary"], width=2.4, clip_id="int-clip"))
    if g_func is not None:
        elems.append(plane.sample_polyline(g_func, x_range[0], x_range[1], steps=72, color=PALETTE["secondary"], width=2.0, clip_id="int-clip"))

    # Intersection dots & vertical guides
    ax_y = plane.sy(0.0)
    for xb in bounds:
        yb = f_func(xb)
        px, py = plane.sx(xb), plane.sy(yb)
        if abs(yb) > 1e-6:
            elems.append(f'  <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{ax_y:.1f}" stroke="{PALETTE["muted"]}" stroke-width="1.2" stroke-dasharray="4,3"/>')
        elems.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="3.8" fill="{PALETTE["axis"]}"/>')

    elems.append(_text(plane.x1 - 6, plane.y0 + 18, f_label, size=13, fill=PALETTE["primary"], anchor="end", italic=True, font=FONT_MATH))
    if g_label:
        elems.append(_text(plane.x1 - 6, plane.y0 + 36, g_label, size=13, fill=PALETTE["secondary"], anchor="end", italic=True, font=FONT_MATH))

    svg = _svg_wrapper(w, h, title or "Miền diện tích tích phân", "\n".join(elems), extra_defs=plane.clip_def("int-clip"))
    return _save_svg(svg, out_path)


def plot_velocity_graph(
    segments: Sequence[Tuple[float, float, Callable[[float], float]]],
    key_points: Sequence[Tuple[float, float]],
    x_max: float,
    y_max: float,
    x_ticks: Sequence[float],
    y_ticks: Sequence[float],
    title: str = "Đồ thị vận tốc v(t)",
    out_path: Optional[str] = None,
) -> str:
    """Plot piecewise velocity graph v(t) (parabola + linear/constant segments)."""
    w, h = 500, 310
    plane = _CoordPlane(w, h, 0.0, x_max, 0.0, y_max, pad_l=52, pad_r=44, pad_t=42, pad_b=44)
    elems: List[str] = [_text(w / 2, 20, title, size=14, weight="700")]
    elems.extend(plane.grid_and_axes(x_ticks, y_ticks, x_label="t (s)", y_label="v (m/s)", show_origin=True))

    # Shaded area under v(t)
    poly_pts = [f"{plane.sx(segments[0][0]):.1f},{plane.sy(0.0):.1f}"]
    for t0, t1, fn in segments:
        for k in range(31):
            t = t0 + (t1 - t0) * k / 30.0
            poly_pts.append(f"{plane.sx(t):.1f},{plane.sy(fn(t)):.1f}")
    poly_pts.append(f"{plane.sx(segments[-1][1]):.1f},{plane.sy(0.0):.1f}")
    elems.append(f'  <polygon points="{" ".join(poly_pts)}" fill="{PALETTE["blue_fill"]}" fill-opacity="0.45" clip-path="url(#vt-clip)"/>')

    # Piecewise curves
    for t0, t1, fn in segments:
        elems.append(plane.sample_polyline(fn, t0, t1, steps=60, color=PALETTE["primary"], width=2.5, clip_id="vt-clip"))

    # Dashed guides & dots at transition points
    ax_x, ax_y = plane.sx(0.0), plane.sy(0.0)
    for tk, vk in key_points:
        px, py = plane.sx(tk), plane.sy(vk)
        if tk > 0 and vk > 0:
            elems.append(f'  <line x1="{px:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{ax_y:.1f}" stroke="{PALETTE["muted"]}" stroke-width="1.2" stroke-dasharray="4,3"/>')
            elems.append(f'  <line x1="{px:.1f}" y1="{py:.1f}" x2="{ax_x:.1f}" y2="{py:.1f}" stroke="{PALETTE["muted"]}" stroke-width="1.2" stroke-dasharray="4,3"/>')
        elems.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="4" fill="{PALETTE["danger"]}" stroke="#FFFFFF" stroke-width="1.4"/>')

    svg = _svg_wrapper(w, h, title, "\n".join(elems), extra_defs=plane.clip_def("vt-clip"))
    return _save_svg(svg, out_path)


# ---------------------------------------------------------------------------
# 3. Hình học không gian 3D & Oxyz
# ---------------------------------------------------------------------------
def plot_pyramid_3d(
    base_type: str = "square",
    perp_edge: str = "SA",
    dim_labels: Optional[Dict[str, str]] = None,
    title: str = "",
    out_path: Optional[str] = None,
) -> str:
    """Plot a 3D pyramid S.ABCD (square/rectangle) or S.ABC (triangle) with solid/dashed edges."""
    w, h = 420, 320
    dim_labels = dim_labels or {}
    elems: List[str] = []
    if title:
        elems.append(_text(w / 2, 22, title, size=14, weight="700"))

    if base_type == "triangle":
        # S.ABC with SA perp (ABC), or SH perp (ABC) with H midpoint of AB, or H centroid
        A = (135.0, 215.0)
        B = (185.0, 278.0)
        C = (340.0, 228.0)
        if perp_edge == "SA":
            S = (135.0, 62.0)
            solid = [(S, A), (S, B), (S, C), (A, B), (B, C)]
            dashed = [(A, C)]
        elif perp_edge == "SH_AB":
            H = ((A[0] + B[0]) / 2.0, (A[1] + B[1]) / 2.0)
            S = (H[0], 62.0)
            solid = [(S, A), (S, B), (S, C), (A, B), (B, C)]
            dashed = [(A, C), (S, H), (C, H)]
            elems.append(f'  <circle cx="{H[0]:.1f}" cy="{H[1]:.1f}" r="3" fill="{PALETTE["axis"]}"/>')
            elems.append(_text(H[0] - 14, H[1] + 10, "H", size=13, weight="700"))
        else:
            H = (218.0, 238.0)
            S = (218.0, 62.0)
            solid = [(S, A), (S, B), (S, C), (A, B), (B, C)]
            dashed = [(A, C), (S, H), (A, H)]
            elems.append(f'  <circle cx="{H[0]:.1f}" cy="{H[1]:.1f}" r="3" fill="{PALETTE["axis"]}"/>')
            elems.append(_text(H[0] + 10, H[1] + 14, "H", size=13, weight="700"))
        pts = {"S": S, "A": A, "B": B, "C": C}
        offsets = {"S": (0, -12), "A": (-16, 4), "B": (-8, 18), "C": (14, 4)}
    elif base_type == "regular_square":
        # Regular pyramid S.ABCD with SO perp (ABCD), O = AC cap BD
        A = (138.0, 198.0)
        B = (82.0, 268.0)
        C = (275.0, 268.0)
        D = (330.0, 198.0)
        O = ((A[0] + C[0]) / 2.0, (A[1] + C[1]) / 2.0)
        S = (O[0], 56.0)
        solid = [(S, B), (S, C), (S, D), (B, C), (C, D)]
        dashed = [(S, A), (A, B), (A, D), (A, C), (B, D), (S, O)]
        elems.append(f'  <circle cx="{O[0]:.1f}" cy="{O[1]:.1f}" r="3" fill="{PALETTE["axis"]}"/>')
        elems.append(_text(O[0] + 10, O[1] + 14, "O", size=13, weight="700"))
        pts = {"S": S, "A": A, "B": B, "C": C, "D": D}
        offsets = {"S": (0, -12), "A": (-14, -6), "B": (-14, 14), "C": (10, 16), "D": (14, 4)}
    else:
        # S.ABCD (square, rectangle, or rhombus) with SA perp (ABCD)
        if base_type == "rhombus":
            A = (156.0, 196.0)
            B = (78.0, 268.0)
            C = (260.0, 268.0)
            D = (338.0, 196.0)
        else:
            A = (138.0, 198.0)
            B = (82.0, 268.0)
            C = (275.0, 268.0)
            D = (330.0, 198.0)
        S = (A[0], 58.0)
        solid = [(S, B), (S, C), (S, D), (B, C), (C, D)]
        dashed = [(S, A), (A, B), (A, D)]
        if dim_labels.get("show_diag"):
            dashed.append((A, C))
        if dim_labels.get("show_bd"):
            dashed.append((B, D))
        pts = {"S": S, "A": A, "B": B, "C": C, "D": D}
        offsets = {"S": (0, -12), "A": (-14, -6), "B": (-14, 14), "C": (10, 16), "D": (14, 4)}

    # Draw dashed hidden edges first
    for p1, p2 in dashed:
        elems.append(
            f'  <line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" '
            f'stroke="{PALETTE["muted"]}" stroke-width="1.6" stroke-dasharray="6,4"/>'
        )

    # Right angle marker at A for SA perp base
    if perp_edge == "SA":
        ax, ay = pts["A"]
        dx_d, dy_d = (pts["D"][0] - ax, pts["D"][1] - ay) if "D" in pts else (pts["C"][0] - ax, pts["C"][1] - ay)
        norm = math.hypot(dx_d, dy_d)
        ux, uy = dx_d / norm * 14, dy_d / norm * 14
        rx1, ry1 = ax, ay - 14
        rx2, ry2 = ax + ux, ay + uy - 14
        rx3, ry3 = ax + ux, ay + uy
        elems.append(
            f'  <polyline points="{rx1:.1f},{ry1:.1f} {rx2:.1f},{ry2:.1f} {rx3:.1f},{ry3:.1f}" '
            f'fill="none" stroke="{PALETTE["primary"]}" stroke-width="1.5"/>'
        )

    # Solid visible edges
    for p1, p2 in solid:
        elems.append(
            f'  <line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="2.1" stroke-linecap="round"/>'
        )

    # Vertices & labels
    for name, (px, py) in pts.items():
        ox, oy = offsets[name]
        elems.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="3.2" fill="{PALETTE["primary"]}"/>')
        elems.append(_text(px + ox, py + oy, name, size=14, weight="800"))

    # Optional dimension labels along edges
    for edge_key, label_txt in dim_labels.items():
        if edge_key in ("show_diag", "show_bd") or len(edge_key) != 2:
            continue
        p_a, p_b = pts.get(edge_key[0]), pts.get(edge_key[1])
        if p_a and p_b:
            mx, my = (p_a[0] + p_b[0]) / 2.0, (p_a[1] + p_b[1]) / 2.0
            dx_off = -22 if edge_key == "SA" else 0
            dy_off = 16 if edge_key in ("BC", "AB") else -8
            elems.append(_text(mx + dx_off, my + dy_off, label_txt, size=12, fill=PALETTE["primary"], weight="700"))

    svg = _svg_wrapper(w, h, title or "Hình chóp không gian", "\n".join(elems))
    return _save_svg(svg, out_path)


def plot_box_oxyz(
    lx: str = "a",
    ly: str = "b",
    lz: str = "c",
    title: str = "Hình hộp chữ nhật gắn hệ trục Oxyz",
    out_path: Optional[str] = None,
) -> str:
    """Plot a rectangular box / cube mounted on 3D axes Ox, Oy, Oz."""
    w, h = 440, 320
    # Oblique projection: O at (145, 215)
    # x-axis goes down-left (-0.58, +0.42), y-axis goes right (+1, 0), z-axis goes up (0, -1)
    Ox, Oy = 152.0, 210.0
    vx = (-74.0, 56.0)
    vy = (155.0, 0.0)
    vz = (0.0, -122.0)

    def pt(ix: float, iy: float, iz: float) -> Tuple[float, float]:
        return (
            Ox + ix * vx[0] + iy * vy[0] + iz * vz[0],
            Oy + ix * vx[1] + iy * vy[1] + iz * vz[1],
        )

    O = pt(0, 0, 0)
    A = pt(1, 0, 0)
    B = pt(1, 1, 0)
    C = pt(0, 1, 0)
    Op = pt(0, 0, 1)
    Ap = pt(1, 0, 1)
    Bp = pt(1, 1, 1)
    Cp = pt(0, 1, 1)

    elems: List[str] = [_text(w / 2, 22, title, size=14, weight="700")]

    # Extended coordinate axes
    ax_x_end = pt(1.52, 0, 0)
    ax_y_end = pt(0, 1.38, 0)
    ax_z_end = pt(0, 0, 1.38)
    elems.append(f'  <line x1="{A[0]:.1f}" y1="{A[1]:.1f}" x2="{ax_x_end[0]:.1f}" y2="{ax_x_end[1]:.1f}" stroke="{PALETTE["primary"]}" stroke-width="1.8" marker-end="url(#arr-blue)"/>')
    elems.append(f'  <line x1="{C[0]:.1f}" y1="{C[1]:.1f}" x2="{ax_y_end[0]:.1f}" y2="{ax_y_end[1]:.1f}" stroke="{PALETTE["primary"]}" stroke-width="1.8" marker-end="url(#arr-blue)"/>')
    elems.append(f'  <line x1="{Op[0]:.1f}" y1="{Op[1]:.1f}" x2="{ax_z_end[0]:.1f}" y2="{ax_z_end[1]:.1f}" stroke="{PALETTE["primary"]}" stroke-width="1.8" marker-end="url(#arr-blue)"/>')

    elems.append(_text(ax_x_end[0] - 12, ax_x_end[1] + 10, "x", size=14, fill=PALETTE["primary"], italic=True, font=FONT_MATH))
    elems.append(_text(ax_y_end[0] + 12, ax_y_end[1] + 5, "y", size=14, fill=PALETTE["primary"], italic=True, font=FONT_MATH))
    elems.append(_text(ax_z_end[0] + 12, ax_z_end[1] + 4, "z", size=14, fill=PALETTE["primary"], italic=True, font=FONT_MATH))

    # Hidden dashed edges
    for p1, p2 in [(O, A), (O, C), (O, Op)]:
        elems.append(
            f'  <line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" '
            f'stroke="{PALETTE["muted"]}" stroke-width="1.6" stroke-dasharray="6,4"/>'
        )

    # Visible solid edges
    for p1, p2 in [(A, B), (B, C), (Op, Ap), (Ap, Bp), (Bp, Cp), (Cp, Op), (A, Ap), (B, Bp), (C, Cp)]:
        elems.append(
            f'  <line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="2.0" stroke-linecap="round"/>'
        )

    # Vertex labels
    verts = [
        (O, "O", (-13, -4)),
        (A, "A", (-16, 4)),
        (B, "B", (10, 16)),
        (C, "C", (12, 16)),
        (Op, "O'", (-18, -4)),
        (Ap, "A'", (-18, -4)),
        (Bp, "B'", (12, 4)),
        (Cp, "C'", (12, -6)),
    ]
    for (px, py), name, (ox, oy) in verts:
        elems.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="3" fill="{PALETTE["axis"]}"/>')
        elems.append(_text(px + ox, py + oy, name, size=13, weight="700"))

    # Dimension labels
    elems.append(_text((O[0] + A[0]) / 2 - 14, (O[1] + A[1]) / 2 - 4, lx, size=12, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 16, ly, size=12, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text((C[0] + Cp[0]) / 2 + 14, (C[1] + Cp[1]) / 2 + 4, lz, size=12, fill=PALETTE["secondary"], weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(elems))
    return _save_svg(svg, out_path)


# ---------------------------------------------------------------------------
# 4. Hình tối ưu thực tế 2D (Cổng Parabol & Mảnh vườn hình thang bờ sông)
# ---------------------------------------------------------------------------
def plot_parabola_gate(
    width_m: float,
    height_m: float,
    door_w_label: str = "2x",
    door_h_label: str = "h",
    title: str = "Cổng vòm Parabol chứa khung cửa chữ nhật",
    out_path: Optional[str] = None,
) -> str:
    """Draw a parabolic arch gate of base width `width_m` and height `height_m` with an inscribed rectangle."""
    w, h = 480, 310
    half_w = width_m / 2.0
    plane = _CoordPlane(
        w, h,
        -half_w * 1.25, half_w * 1.25,
        -height_m * 0.14, height_m * 1.18,
        pad_l=44, pad_r=40, pad_t=40, pad_b=38,
    )
    elems: List[str] = [_text(w / 2, 20, title, size=14, weight="700")]

    parabola = lambda x: height_m * (1.0 - (x / half_w) ** 2)

    # Shaded arch interior
    pts = [f"{plane.sx(-half_w):.1f},{plane.sy(0):.1f}"]
    for k in range(81):
        x = -half_w + width_m * k / 80.0
        pts.append(f"{plane.sx(x):.1f},{plane.sy(parabola(x)):.1f}")
    pts.append(f"{plane.sx(half_w):.1f},{plane.sy(0):.1f}")
    elems.append(f'  <polygon points="{" ".join(pts)}" fill="url(#hatch-blue)" stroke="none"/>')

    # Inscribed rectangle (visualized at optimal x = half_w / sqrt(3))
    rx = half_w / math.sqrt(3.0)
    ry = parabola(rx)
    r_left = plane.sx(-rx)
    r_right = plane.sx(rx)
    r_top = plane.sy(ry)
    r_bot = plane.sy(0.0)
    elems.append(
        f'  <rect x="{r_left:.1f}" y="{r_top:.1f}" width="{r_right - r_left:.1f}" height="{r_bot - r_top:.1f}" '
        f'fill="#FFFFFF" fill-opacity="0.92" stroke="{PALETTE["secondary"]}" stroke-width="2.2"/>'
    )

    # Coordinate axes & parabola arch curve
    elems.extend(plane.grid_and_axes([-half_w, half_w], [height_m], show_origin=True))
    elems.append(plane.sample_polyline(parabola, -half_w, half_w, steps=100, color=PALETTE["primary"], width=2.8))

    # Labels for gate width, height, and inscribed door
    elems.append(_text(plane.sx(0), r_top + (r_bot - r_top) * 0.55, "Khung cửa", size=13, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text(r_right + 10, (r_top + r_bot) / 2 + 4, door_h_label, size=13, fill=PALETTE["secondary"], anchor="start", weight="700"))
    elems.append(_text(plane.sx(0), r_top - 8, door_w_label, size=13, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text(plane.sx(half_w * 0.65), plane.sy(height_m * 0.96), f"H = {fmt_num_vn(height_m, 1)} m", size=12, fill=PALETTE["primary"], weight="700"))
    elems.append(_text(plane.sx(0), plane.sy(-height_m * 0.11), f"W = {fmt_num_vn(width_m, 1)} m", size=12, fill=PALETTE["axis"], weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(elems))
    return _save_svg(svg, out_path)


def plot_river_trapezoid(
    side_label: str = "a",
    top_label: str = "a",
    title: str = "Mảnh vườn hình thang cân dọc bờ sông",
    out_path: Optional[str] = None,
) -> str:
    """Draw an isosceles trapezoid garden fenced on 3 sides along a straight riverbank."""
    w, h = 480, 275
    elems: List[str] = [_text(w / 2, 22, title, size=14, weight="700")]

    # River water strip along bottom
    river_y = 205.0
    elems.append(f'  <rect x="24" y="{river_y:.1f}" width="{w - 48}" height="52" fill="{PALETTE["water_fill"]}" rx="4"/>')
    elems.append(f'  <line x1="24" y1="{river_y:.1f}" x2="{w - 24}" y2="{river_y:.1f}" stroke="{PALETTE["primary"]}" stroke-width="2.2"/>')
    elems.append(_text(w / 2, river_y + 32, "Bờ sông thẳng (không cần rào)", size=13, fill=PALETTE["primary"], weight="700"))

    # Isosceles trapezoid ABCD (AD along river, AB = BC = CD)
    A = (88.0, river_y)
    D = (392.0, river_y)
    B = (160.0, 82.0)
    C = (320.0, 82.0)
    H = (160.0, river_y)

    elems.append(
        f'  <polygon points="{A[0]},{A[1]} {B[0]},{B[1]} {C[0]},{C[1]} {D[0]},{D[1]}" '
        f'fill="url(#hatch-teal)" stroke="none"/>'
    )
    # 3 fenced sides
    elems.append(
        f'  <polyline points="{A[0]},{A[1]} {B[0]},{B[1]} {C[0]},{C[1]} {D[0]},{D[1]}" '
        f'fill="none" stroke="{PALETTE["secondary"]}" stroke-width="2.6" stroke-linejoin="round"/>'
    )
    # Altitude BH
    elems.append(
        f'  <line x1="{B[0]}" y1="{B[1]}" x2="{H[0]}" y2="{H[1]}" '
        f'stroke="{PALETTE["danger"]}" stroke-width="1.6" stroke-dasharray="5,4"/>'
    )
    elems.append(
        f'  <polyline points="{H[0]},{H[1] - 12} {H[0] + 12},{H[1] - 12} {H[0] + 12},{H[1]}" '
        f'fill="none" stroke="{PALETTE["danger"]}" stroke-width="1.4"/>'
    )

    # Labels
    for (px, py), name, (ox, oy) in [
        (A, "A", (-12, -8)),
        (B, "B", (-12, -8)),
        (C, "C", (12, -8)),
        (D, "D", (12, -8)),
        (H, "H", (10, -6)),
    ]:
        elems.append(f'  <circle cx="{px}" cy="{py}" r="3.2" fill="{PALETTE["axis"]}"/>')
        elems.append(_text(px + ox, py + oy, name, size=13, weight="700"))

    elems.append(_text((A[0] + B[0]) / 2 - 16, (A[1] + B[1]) / 2, side_label, size=13, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text((B[0] + C[0]) / 2, B[1] - 10, top_label, size=13, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text((C[0] + D[0]) / 2 + 16, (C[1] + D[1]) / 2, side_label, size=13, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text(B[0] + 12, (B[1] + H[1]) / 2, "h", size=13, fill=PALETTE["danger"], italic=True, font=FONT_MATH))
    elems.append(_text((A[0] + H[0]) / 2, river_y - 8, "x", size=12, fill=PALETTE["muted"], italic=True, font=FONT_MATH))

    svg = _svg_wrapper(w, h, title, "\n".join(elems))
    return _save_svg(svg, out_path)


def plot_cube_3d(
    side_label: str = "a",
    title: str = "Hình lập phương ABCD.A'B'C'D'",
    out_path: Optional[str] = None,
) -> str:
    """Plot a clean 3D cube ABCD.A'B'C'D' with solid/dashed edges."""
    w, h = 420, 310
    A = (145.0, 210.0)
    vx = (-58.0, 48.0)
    vy = (145.0, 0.0)
    vz = (0.0, -138.0)

    def pt(ix: float, iy: float, iz: float) -> Tuple[float, float]:
        return (A[0] + ix * vx[0] + iy * vy[0] + iz * vz[0], A[1] + ix * vx[1] + iy * vy[1] + iz * vz[1])

    pA = pt(0, 0, 0)
    pB = pt(1, 0, 0)
    pC = pt(1, 1, 0)
    pD = pt(0, 1, 0)
    pAp = pt(0, 0, 1)
    pBp = pt(1, 0, 1)
    pCp = pt(1, 1, 1)
    pDp = pt(0, 1, 1)

    elems: List[str] = [_text(w / 2, 22, title, size=14, weight="700")]

    for p1, p2 in [(pA, pB), (pA, pD), (pA, pAp)]:
        elems.append(
            f'  <line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" '
            f'stroke="{PALETTE["muted"]}" stroke-width="1.6" stroke-dasharray="6,4"/>'
        )
    for p1, p2 in [(pB, pC), (pC, pD), (pAp, pBp), (pBp, pCp), (pCp, pDp), (pDp, pAp), (pB, pBp), (pC, pCp), (pD, pDp)]:
        elems.append(
            f'  <line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" '
            f'stroke="{PALETTE["axis"]}" stroke-width="2.1" stroke-linecap="round"/>'
        )
    for (px, py), name, (ox, oy) in [
        (pA, "A", (-14, -4)), (pB, "B", (-14, 14)), (pC, "C", (12, 16)), (pD, "D", (14, 6)),
        (pAp, "A'", (-16, -6)), (pBp, "B'", (-16, -4)), (pCp, "C'", (14, 4)), (pDp, "D'", (14, -6)),
    ]:
        elems.append(f'  <circle cx="{px:.1f}" cy="{py:.1f}" r="3.1" fill="{PALETTE["primary"]}"/>')
        elems.append(_text(px + ox, py + oy, name, size=13, weight="700"))

    elems.append(_text((pB[0] + pC[0]) / 2, pB[1] + 18, side_label, size=12, fill=PALETTE["secondary"], weight="700"))
    elems.append(_text((pD[0] + pDp[0]) / 2 + 14, (pD[1] + pDp[1]) / 2, side_label, size=12, fill=PALETTE["secondary"], weight="700"))
    svg = _svg_wrapper(w, h, title, "\n".join(elems))
    return _save_svg(svg, out_path)


def plot_lighthouse_shore(
    d_label: str,
    l_label: str,
    title: str = "Bài toán chèo thuyền từ ngọn hải đăng vào bờ",
    out_path: Optional[str] = None,
) -> str:
    """Draw offshore lighthouse A at distance d from shoreline H, rowing to M(x) then walking to B(L)."""
    w, h = 480, 280
    shore_y = 200.0
    elems: List[str] = [_text(w / 2, 22, title, size=14, weight="700")]

    # Sea region (above shore) and Land region (below shore)
    elems.append(f'  <rect x="24" y="38" width="{w - 48}" height="{shore_y - 38:.1f}" fill="{PALETTE["water_fill"]}" fill-opacity="0.65" rx="4"/>')
    elems.append(f'  <rect x="24" y="{shore_y:.1f}" width="{w - 48}" height="56" fill="{PALETTE["teal_fill"]}" fill-opacity="0.45" rx="4"/>')
    elems.append(f'  <line x1="24" y1="{shore_y:.1f}" x2="{w - 24}" y2="{shore_y:.1f}" stroke="{PALETTE["secondary"]}" stroke-width="2.4"/>')
    elems.append(_text(w - 36, shore_y + 38, "Bờ biển thẳng (đi bộ)", size=12, fill=PALETTE["secondary"], anchor="end", weight="700"))

    A = (96.0, 74.0)
    H = (96.0, shore_y)
    M = (224.0, shore_y)
    B = (412.0, shore_y)

    # Vertical distance AH
    elems.append(f'  <line x1="{A[0]}" y1="{A[1]}" x2="{H[0]}" y2="{H[1]}" stroke="{PALETTE["muted"]}" stroke-width="1.6" stroke-dasharray="5,4"/>')
    elems.append(f'  <polyline points="{H[0]},{H[1] - 12} {H[0] + 12},{H[1] - 12} {H[0] + 12},{H[1]}" fill="none" stroke="{PALETTE["muted"]}" stroke-width="1.4"/>')

    # Rowing path AM and walking path MB
    elems.append(f'  <line x1="{A[0]}" y1="{A[1]}" x2="{M[0]}" y2="{M[1]}" stroke="{PALETTE["primary"]}" stroke-width="2.6" marker-end="url(#arr-blue)"/>')
    elems.append(f'  <line x1="{M[0]}" y1="{M[1]}" x2="{B[0]}" y2="{B[1]}" stroke="{PALETTE["danger"]}" stroke-width="3.0"/>')

    # Dimension brace for total L under shore
    dim_y = shore_y + 22
    elems.append(f'  <line x1="{H[0]}" y1="{dim_y}" x2="{B[0]}" y2="{dim_y}" stroke="{PALETTE["muted"]}" stroke-width="1.3" marker-start="url(#arr-dim)" marker-end="url(#arr-dim)"/>')
    elems.append(_text((H[0] + B[0]) / 2, dim_y + 16, l_label, size=12, fill=PALETTE["axis"], weight="700"))

    for (px, py), name, (ox, oy) in [
        (A, "A (Hải đăng)", (10, -8)),
        (H, "H", (-12, 16)),
        (M, "M", (0, -10)),
        (B, "B (Trạm)", (-6, -12)),
    ]:
        elems.append(f'  <circle cx="{px}" cy="{py}" r="4" fill="{PALETTE["danger"] if name.startswith("A") else PALETTE["axis"]}"/>')
        elems.append(_text(px + ox, py + oy, name, size=12, anchor="start" if name.startswith("A") else "middle", weight="700"))

    elems.append(_text(A[0] - 12, (A[1] + H[1]) / 2 + 4, d_label, size=12, fill=PALETTE["primary"], anchor="end", weight="700"))
    elems.append(_text((H[0] + M[0]) / 2, shore_y - 8, "x", size=13, fill=PALETTE["primary"], italic=True, font=FONT_MATH))
    elems.append(_text((A[0] + M[0]) / 2 + 24, (A[1] + M[1]) / 2 - 8, "Chèo thuyền", size=12, fill=PALETTE["primary"], weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(elems))
    return _save_svg(svg, out_path)


def plot_circular_log_beam(
    diam_label: str,
    title: str = "Mặt cắt thanh dầm chữ nhật xẻ từ khúc gỗ tròn",
    out_path: Optional[str] = None,
) -> str:
    """Draw a circular cross-section of diameter D with an inscribed rectangular beam (width x, height h)."""
    w, h = 440, 300
    cx, cy, r = 220.0, 162.0, 108.0
    # Optimal ratio for max strength x*h^2 is x = D/sqrt(3), h = D*sqrt(2/3)
    rw = 2.0 * r / math.sqrt(3.0)
    rh = 2.0 * r * math.sqrt(2.0 / 3.0)
    x0, y0 = cx - rw / 2.0, cy - rh / 2.0

    elems: List[str] = [_text(w / 2, 22, title, size=14, weight="700")]
    # Outer wood circle
    elems.append(f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{PALETTE["surface"]}" stroke="{PALETTE["axis"]}" stroke-width="2.2"/>')
    # Inscribed rectangular beam
    elems.append(
        f'  <rect x="{x0:.1f}" y="{y0:.1f}" width="{rw:.1f}" height="{rh:.1f}" '
        f'fill="url(#hatch-blue)" stroke="{PALETTE["primary"]}" stroke-width="2.4"/>'
    )
    # Diagonal = diameter D
    elems.append(
        f'  <line x1="{x0:.1f}" y1="{y0 + rh:.1f}" x2="{x0 + rw:.1f}" y2="{y0:.1f}" '
        f'stroke="{PALETTE["danger"]}" stroke-width="2.0" stroke-dasharray="6,4"/>'
    )
    elems.append(f'  <circle cx="{cx:.1f}" cy="{cy:.1f}" r="3.5" fill="{PALETTE["danger"]}"/>')
    # Right angle at bottom-right corner
    bx, by = x0 + rw, y0 + rh
    elems.append(f'  <polyline points="{bx - 12:.1f},{by:.1f} {bx - 12:.1f},{by - 12:.1f} {bx:.1f},{by - 12:.1f}" fill="none" stroke="{PALETTE["primary"]}" stroke-width="1.5"/>')

    elems.append(_text(cx, y0 + rh + 18, "x (bề rộng)", size=13, fill=PALETTE["primary"], weight="700"))
    elems.append(_text(x0 + rw + 12, cy + 4, "h (chiều cao)", size=13, fill=PALETTE["primary"], anchor="start", weight="700"))
    elems.append(_text(cx - 8, cy - 10, f"d = {diam_label}", size=13, fill=PALETTE["danger"], anchor="end", weight="700"))

    svg = _svg_wrapper(w, h, title, "\n".join(elems))
    return _save_svg(svg, out_path)
