#!/usr/bin/env python3
"""
Generate PrintFarm MVP low-poly isometric geometric sprites as clean SVGs
and (when Pillow is available) supersampled anti-aliased PNGs in src/assets/sprites/.
All coordinates match the procedural Phaser Graphics.generateTexture() definitions.
"""

from pathlib import Path
import math
import re

try:
    from PIL import Image, ImageDraw
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

OUT_DIR = Path(__file__).resolve().parent.parent / "src" / "assets" / "sprites"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def poly(points, fill, stroke=None, stroke_width=0.75, opacity=1.0):
    pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
    attrs = [f'points="{pts}"', f'fill="{fill}"']
    if stroke:
        attrs.append(f'stroke="{stroke}" stroke-width="{stroke_width}" stroke-linejoin="round"')
    if opacity < 1.0:
        attrs.append(f'fill-opacity="{opacity}"')
    return f'<polygon {" ".join(attrs)} />'


def line(x1, y1, x2, y2, stroke, stroke_width=1.0, opacity=1.0):
    op = f' stroke-opacity="{opacity}"' if opacity < 1.0 else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{stroke_width}" stroke-linecap="round"{op} />'


def svg_wrap(width, height, body):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}">\n'
        + "\n".join(f"  {el}" for el in body)
        + "\n</svg>\n"
    )


def build_floor_tile():
    # Exact 128x64 2:1 isometric diamond with clean garage-floor bevel
    body = [
        # Outer bevel base
        poly([(64, 0), (128, 32), (64, 64), (0, 32)], "#94a3b8"),
        # Top-left bright bevel edge
        poly([(64, 0), (128, 32), (124, 32), (64, 2), (4, 32), (0, 32)], "#f8fafc"),
        # Main concrete surface
        poly([(64, 2), (124, 32), (64, 62), (4, 32)], "#e2e8f0"),
        # Left shaded subtle split facet for low-poly texture
        poly([(64, 2), (64, 62), (4, 32)], "#dde5ee"),
        # Right lighter split facet
        poly([(64, 2), (124, 32), (64, 62)], "#e8eef5"),
        # Inner garage expansion groove
        poly([(64, 9), (110, 32), (64, 55), (18, 32)], "none", stroke="#cbd5e1", stroke_width=1.0),
        # Highlight rim
        line(64, 2, 4, 32, "#f8fafc", 1.2, 0.9),
        line(64, 2, 124, 32, "#f1f5f9", 1.0, 0.8),
        line(4, 32, 64, 62, "#b6c4d4", 1.2, 0.9),
        line(124, 32, 64, 62, "#94a3b8", 1.2, 0.9),
    ]
    return ("floor_tile", 128, 64, body)


def build_floor_tile_highlight():
    body = [
        poly([(64, 2), (124, 32), (64, 62), (4, 32)], "#10b981", stroke="#6ee7b7", stroke_width=2.0, opacity=0.45),
        poly([(64, 10), (108, 32), (64, 54), (20, 32)], "#34d399", stroke="#a7f3d0", stroke_width=1.2, opacity=0.35),
        poly([(64, 24), (72, 28), (64, 32), (56, 28)], "#ecfdf5", opacity=0.0),
        # Plus icon centered on diamond
        line(56, 32, 72, 32, "#ecfdf5", 2.6, 0.9),
        line(64, 26, 64, 38, "#ecfdf5", 2.6, 0.9),
    ]
    return ("floor_tile_highlight", 128, 64, body)


def build_recycler():
    # 128x112 canvas; ground diamond center at (64, 80)
    body = [
        # Ground contact shadow
        poly([(64, 60), (106, 81), (64, 102), (22, 81)], "#0f172a", opacity=0.22),
        # Base plinth (slate)
        poly([(26, 70), (64, 89), (64, 98), (26, 79)], "#334155"),
        poly([(64, 89), (102, 70), (102, 79), (64, 98)], "#1e293b"),
        poly([(64, 51), (102, 70), (64, 89), (26, 70)], "#475569"),
        # Rubber feet bevel accents
        poly([(30, 79), (38, 83), (38, 85), (30, 81)], "#0f172a"),
        poly([(90, 79), (98, 75), (98, 77), (90, 81)], "#0f172a"),
        poly([(60, 95), (68, 95), (68, 97), (60, 97)], "#0f172a"),
        # Lower hopper body (teal/emerald prism)
        poly([(31, 46), (64, 62), (64, 85), (31, 69)], "#0d9488"),
        poly([(64, 62), (97, 46), (97, 69), (64, 85)], "#0f766e"),
        # Low-poly diagonal bevel facets
        poly([(31, 46), (64, 62), (48, 77)], "#14b8a6"),
        poly([(64, 62), (97, 46), (80, 77)], "#115e59"),
        # Upper flared hopper collar
        poly([(24, 30), (64, 50), (64, 62), (31, 46)], "#2dd4bf"),
        poly([(64, 50), (104, 30), (97, 46), (64, 62)], "#0f766e"),
        # Hopper top rim
        poly([(64, 10), (104, 30), (64, 50), (24, 30)], "#5eead4"),
        # Recessed dark intake chute
        poly([(64, 16), (92, 30), (64, 44), (36, 30)], "#0f172a"),
        # Inner chute walls for 3D depth
        poly([(64, 16), (92, 30), (80, 36), (64, 28)], "#1e293b"),
        poly([(64, 16), (36, 30), (48, 36), (64, 28)], "#334155"),
        # Grinder teeth ridges inside chute
        line(52, 31, 64, 25, "#475569", 1.8),
        line(58, 35, 70, 29, "#64748b", 1.8),
        line(64, 38, 76, 32, "#475569", 1.8),
        # Front-left status screen panel
        poly([(38, 56), (52, 63), (52, 71), (38, 64)], "#0f172a"),
        poly([(40, 58), (50, 63), (50, 66), (40, 61)], "#34d399"),
        poly([(40, 63), (46, 66), (46, 68), (40, 65)], "#22d3ee"),
        # Right-side output filament nozzle & glowing blue-cyan extrusion peek
        poly([(76, 65), (89, 59), (89, 68), (76, 74)], "#1e293b"),
        poly([(79, 67), (86, 64), (86, 70), (79, 73)], "#06b6d4"),
        poly([(80, 66), (85, 64), (85, 66), (80, 68)], "#67e8f9"),
        # Crisp rim highlights
        line(24, 30, 64, 50, "#99f6e4", 1.2),
        line(64, 50, 104, 30, "#2dd4bf", 1.2),
        line(64, 50, 64, 85, "#5eead4", 0.9, 0.55),
        # Front emblem stripe
        poly([(54, 65), (60, 68), (60, 76), (54, 73)], "#99f6e4"),
    ]
    return ("machine_recycler", 128, 112, body)


def build_printer():
    # 128x124 canvas; ground diamond center at (64, 92)
    body = [
        # Ground contact shadow
        poly([(64, 70), (108, 92), (64, 114), (20, 92)], "#0f172a", opacity=0.22),
        # Base electronics chassis (slate)
        poly([(26, 76), (64, 95), (64, 109), (26, 90)], "#334155"),
        poly([(64, 95), (102, 76), (102, 90), (64, 109)], "#1e293b"),
        poly([(64, 57), (102, 76), (64, 95), (26, 76)], "#475569"),
        # Orange accent trim along base skirt
        poly([(26, 86), (64, 105), (64, 109), (26, 90)], "#f97316"),
        poly([(64, 105), (102, 86), (102, 90), (64, 109)], "#ea580c"),
        # Front-left control screen
        poly([(35, 84), (50, 91), (50, 98), (35, 91)], "#0f172a"),
        poly([(37, 86), (48, 91), (48, 94), (37, 89)], "#38bdf8"),
        # Status knob on front-right
        poly([(76, 95), (82, 92), (82, 96), (76, 99)], "#fb923c"),
        # Build plate (recessed heated bed)
        poly([(64, 62), (91, 75), (64, 88), (37, 75)], "#0f172a"),
        poly([(64, 64), (88, 75), (64, 86), (40, 75)], "#1e293b"),
        # Subtle grid lines on build plate
        line(52, 69, 76, 81, "#334155", 0.9),
        line(76, 69, 52, 81, "#334155", 0.9),
        # Orange bed clips
        poly([(64, 62), (68, 64), (64, 66), (60, 64)], "#fb923c"),
        poly([(64, 84), (68, 86), (64, 88), (60, 86)], "#f97316"),
        # Back-left vertical gantry pillar
        poly([(32, 26), (39, 29), (39, 72), (32, 69)], "#334155"),
        poly([(39, 29), (44, 27), (44, 70), (39, 72)], "#1e293b"),
        poly([(32, 26), (37, 24), (44, 27), (39, 29)], "#64748b"),
        # Back-right vertical gantry pillar
        poly([(84, 27), (89, 29), (89, 72), (84, 70)], "#334155"),
        poly([(89, 29), (96, 26), (96, 69), (89, 72)], "#1e293b"),
        poly([(84, 27), (91, 24), (96, 26), (89, 29)], "#64748b"),
        # Orange outer accent strips on gantry pillars
        poly([(32, 32), (35, 33), (35, 66), (32, 65)], "#f97316"),
        poly([(93, 33), (96, 32), (96, 65), (93, 66)], "#ea580c"),
        # Top gantry crossbar (slate + bright orange top cap)
        poly([(37, 24), (64, 11), (91, 24), (84, 27), (64, 18), (44, 27)], "#fb923c"),
        poly([(37, 24), (64, 37), (64, 42), (37, 29)], "#475569"),
        poly([(64, 37), (91, 24), (91, 29), (64, 42)], "#334155"),
        poly([(37, 24), (64, 11), (91, 24), (64, 37)], "#f97316"),
        # Hollow frame illusion top cap bevel
        poly([(44, 24), (64, 14), (84, 24), (64, 34)], "#1e293b"),
        poly([(46, 24), (64, 15), (82, 24), (64, 33)], "#0f172a"),
        # Wait—draw top crossbars properly so the center is open (like a gantry!)
        # Actually keep X-axis carriage rail visible across the open window:
        # Left upper rail support & back beam
        poly([(42, 42), (86, 42), (86, 47), (42, 47)], "#94a3b8"),
        poly([(42, 42), (86, 42), (86, 44), (42, 44)], "#e2e8f0"),
        # Side mini spool holder on left pillar
        poly([(16, 42), (24, 38), (29, 44), (21, 48)], "#0284c7"),
        poly([(21, 48), (29, 44), (29, 52), (21, 56)], "#06b6d4"),
        poly([(16, 42), (21, 48), (21, 56), (16, 50)], "#22d3ee"),
        # Extruder / nozzle print head block on X-rail
        poly([(56, 36), (64, 40), (64, 52), (56, 48)], "#fb923c"),
        poly([(64, 40), (72, 36), (72, 48), (64, 52)], "#ea580c"),
        poly([(64, 32), (72, 36), (64, 40), (56, 36)], "#fdba74"),
        # Fan shroud vent on print head
        poly([(58, 40), (62, 42), (62, 46), (58, 44)], "#1e293b"),
        # Brass nozzle cone
        poly([(61, 51), (67, 51), (64, 59)], "#fbbf24"),
        poly([(64, 51), (67, 51), (64, 59)], "#d97706"),
        # Crisp highlights
        line(37, 24, 64, 11, "#fed7aa", 1.2),
        line(64, 11, 91, 24, "#fb923c", 1.1),
        line(26, 76, 64, 95, "#64748b", 1.0),
    ]
    return ("machine_printer", 128, 124, body)


def build_printer_clean():
    # Refined open-frame CoreXY/portal 3D printer where the nozzle & build plate read super clearly
    body = [
        # Ground contact shadow
        poly([(64, 70), (108, 92), (64, 114), (20, 92)], "#0f172a", opacity=0.22),
        # Base electronics chassis (slate)
        poly([(26, 76), (64, 95), (64, 109), (26, 90)], "#334155"),
        poly([(64, 95), (102, 76), (102, 90), (64, 109)], "#1e293b"),
        poly([(64, 57), (102, 76), (64, 95), (26, 76)], "#475569"),
        # Orange base accent band
        poly([(26, 86), (64, 105), (64, 109), (26, 90)], "#f97316"),
        poly([(64, 105), (102, 86), (102, 90), (64, 109)], "#c2410c"),
        # Front-left LCD screen
        poly([(35, 83), (50, 90), (50, 97), (35, 90)], "#0f172a"),
        poly([(37, 85), (48, 90), (48, 93), (37, 88)], "#38bdf8"),
        # Control dial on front-right
        poly([(76, 94), (82, 91), (82, 95), (76, 98)], "#fb923c"),
        # Heated build plate
        poly([(64, 62), (91, 75), (64, 88), (37, 75)], "#0f172a"),
        poly([(64, 64), (88, 75), (64, 86), (40, 75)], "#1e293b"),
        line(52, 69, 76, 81, "#334155", 0.9),
        line(76, 69, 52, 81, "#334155", 0.9),
        poly([(64, 62), (68, 64), (64, 66), (60, 64)], "#fb923c"),
        poly([(64, 84), (68, 86), (64, 88), (60, 86)], "#f97316"),
        # Back-top frame rails (behind nozzle)
        poly([(32, 24), (64, 8), (64, 15), (32, 31)], "#475569"),
        poly([(64, 8), (96, 24), (96, 31), (64, 15)], "#334155"),
        # Rear corner vertical pillar (back center)
        poly([(60, 12), (64, 14), (64, 60), (60, 58)], "#1e293b"),
        poly([(64, 14), (68, 12), (68, 58), (64, 60)], "#0f172a"),
        # Left gantry pillar
        poly([(29, 25), (35, 28), (35, 76), (29, 73)], "#475569"),
        poly([(35, 28), (39, 26), (39, 74), (35, 76)], "#1e293b"),
        poly([(29, 32), (32, 34), (32, 68), (29, 66)], "#f97316"),
        # Right gantry pillar
        poly([(89, 26), (93, 28), (93, 76), (89, 74)], "#334155"),
        poly([(93, 28), (99, 25), (99, 73), (93, 76)], "#1e293b"),
        poly([(96, 32), (99, 31), (99, 66), (96, 67)], "#ea580c"),
        # Side filament spool bracket & spool attached to left gantry pillar
        poly([(24, 49), (30, 46), (30, 51), (24, 54)], "#334155"),
        poly([(16, 46), (24, 42), (28, 49), (20, 53)], "#0284c7"),
        poly([(20, 53), (28, 49), (28, 57), (20, 61)], "#06b6d4"),
        poly([(16, 46), (20, 53), (20, 61), (16, 54)], "#38bdf8"),
        # Horizontal X-axis steel rail across open gantry
        poly([(34, 44), (94, 44), (94, 49), (34, 49)], "#94a3b8"),
        poly([(34, 44), (94, 44), (94, 46), (34, 46)], "#f1f5f9"),
        # Print head / extruder carriage
        poly([(55, 37), (64, 41), (64, 54), (55, 50)], "#f97316"),
        poly([(64, 41), (73, 37), (73, 50), (64, 54)], "#c2410c"),
        poly([(64, 32), (73, 37), (64, 41), (55, 37)], "#fb923c"),
        poly([(57, 42), (62, 44), (62, 48), (57, 46)], "#1e293b"),
        # Brass nozzle cone
        poly([(61, 52), (67, 52), (64, 60)], "#fbbf24"),
        poly([(64, 52), (67, 52), (64, 60)], "#d97706"),
        # Front-top orange gantry bar rims
        poly([(29, 25), (35, 22), (64, 37), (64, 42), (29, 25)], "#ea580c", opacity=0.0),
        # Clean orange top crown accent strips on top-rear rails
        poly([(29, 25), (64, 8), (67, 10), (35, 28)], "#fb923c"),
        poly([(64, 8), (99, 25), (93, 28), (61, 10)], "#f97316"),
        # Crisp highlights
        line(29, 25, 64, 8, "#fed7aa", 1.2),
        line(64, 8, 99, 25, "#fdba74", 1.0),
        line(26, 76, 64, 95, "#64748b", 1.0),
        line(64, 95, 102, 76, "#475569", 1.0),
    ]
    return ("machine_printer", 128, 124, body)


def build_spool():
    # Low-poly isometric blue/cyan filament spool (64x64)
    body = [
        # Soft drop shadow
        poly([(32, 44), (54, 53), (32, 60), (10, 53)], "#0f172a", opacity=0.18),
        # Bottom slate flange
        poly([(10, 42), (21, 51), (43, 51), (54, 42), (54, 46), (43, 55), (21, 55), (10, 46)], "#1e293b"),
        poly([(10, 42), (21, 33), (43, 33), (54, 42), (43, 51), (21, 51)], "#475569"),
        # Wound cyan filament drum (faceted octagon side bands)
        poly([(14, 24), (23, 31), (23, 45), (14, 38)], "#38bdf8"),
        poly([(23, 31), (41, 31), (41, 45), (23, 45)], "#06b6d4"),
        poly([(41, 31), (50, 24), (50, 38), (41, 45)], "#0284c7"),
        # Horizontal filament strand ridges
        line(15, 29, 23, 35, "#bae6fd", 1.0, 0.7),
        line(23, 35, 41, 35, "#67e8f9", 1.0, 0.7),
        line(41, 35, 49, 29, "#38bdf8", 1.0, 0.6),
        line(15, 34, 23, 40, "#7dd3fc", 1.0, 0.7),
        line(23, 40, 41, 40, "#22d3ee", 1.0, 0.7),
        line(41, 40, 49, 34, "#0ea5e9", 1.0, 0.6),
        # Top slate flange
        poly([(10, 21), (21, 30), (43, 30), (54, 21), (54, 25), (43, 34), (21, 34), (10, 25)], "#334155"),
        poly([(10, 21), (21, 12), (43, 12), (54, 21), (43, 30), (21, 30)], "#64748b"),
        # Inner core hole
        poly([(23, 21), (28, 17), (36, 17), (41, 21), (36, 25), (28, 25)], "#0f172a"),
        poly([(26, 21), (29, 19), (35, 19), (38, 21), (35, 23), (29, 23)], "#334155"),
        # Top highlight rim
        line(10, 21, 21, 12, "#cbd5e1", 1.1, 0.8),
        line(21, 12, 43, 12, "#e2e8f0", 1.1, 0.8),
    ]
    return ("icon_spool", 64, 64, body)


def build_coin():
    # Faceted gold octagon (64x64)
    cx, cy = 32, 32
    r_out = 23
    r_in = 15

    def oct_pts(radius, dx=0, dy=0):
        pts = []
        for i in range(8):
            angle = math.radians(22.5 + i * 45)
            pts.append((cx + dx + math.cos(angle) * radius, cy + dy + math.sin(angle) * radius))
        return pts

    outer = oct_pts(r_out)
    depth = oct_pts(r_out, 0, 5)
    inner = oct_pts(r_in)

    body = [
        # Extruded 3D bottom rim
        poly([outer[0], outer[1], depth[1], depth[0]], "#b45309"),
        poly([outer[1], outer[2], depth[2], depth[1]], "#92400e"),
        poly([outer[2], outer[3], depth[3], depth[2]], "#b45309"),
        poly([outer[3], outer[4], depth[4], depth[3]], "#d97706"),
        # Main octagonal face
        poly(outer, "#fbbf24", stroke="#d97706", stroke_width=1.0),
        # Faceted bright top wedge
        poly([outer[4], outer[5], outer[6], outer[7], (cx, cy)], "#fde047"),
        # Lower warm gold facet
        poly([outer[0], outer[1], outer[2], outer[3], (cx, cy)], "#f59e0b"),
        # Inner recessed octagon
        poly(inner, "#fbbf24", stroke="#d97706", stroke_width=1.0),
        # Crisp diagonal sheen
        poly([inner[4], inner[5], inner[6], (cx, cy)], "#fef08a", opacity=0.85),
        # Minimal geometric diamond emblem in center
        poly([(cx, cy - 7), (cx + 5, cy), (cx, cy + 7), (cx - 5, cy)], "#fef9c3"),
        poly([(cx, cy - 7), (cx + 5, cy), (cx, cy + 7)], "#d97706", opacity=0.45),
    ]
    return ("icon_coin", 64, 64, body)


def build_gem():
    # Faceted purple/cyan diamond polygon (64x64)
    body = [
        # Top crown center
        poly([(32, 6), (52, 24), (32, 30)], "#22d3ee"),
        poly([(32, 6), (12, 24), (32, 30)], "#a855f7"),
        # Outer crown shoulder facets
        poly([(32, 6), (20, 14), (12, 24)], "#c084fc"),
        poly([(32, 6), (44, 14), (52, 24)], "#67e8f9"),
        # Mid belt bright cyan-violet reflection
        poly([(12, 24), (32, 30), (22, 36)], "#9333ea"),
        poly([(52, 24), (32, 30), (42, 36)], "#06b6d4"),
        # Bottom pavilion facets
        poly([(12, 24), (22, 36), (32, 58)], "#581c87"),
        poly([(22, 36), (32, 30), (32, 58)], "#7e22ce"),
        poly([(32, 30), (42, 36), (32, 58)], "#0e7490"),
        poly([(42, 36), (52, 24), (32, 58)], "#164e63"),
        # Specular highlight facet
        poly([(32, 9), (40, 19), (32, 26), (24, 19)], "#e0f2fe", opacity=0.72),
        # Outer clean edge highlight
        poly([(32, 6), (52, 24), (32, 58), (12, 24)], "none", stroke="#e9d5ff", stroke_width=0.9, opacity=0.7),
    ]
    return ("icon_gem", 64, 64, body)


def build_finished_print():
    # Low-poly geometric cube/trophy (64x64)
    body = [
        # Soft drop shadow
        poly([(32, 45), (52, 54), (32, 61), (12, 54)], "#0f172a", opacity=0.2),
        # Pedestal base (slate + orange band)
        poly([(16, 46), (32, 54), (32, 58), (16, 50)], "#334155"),
        poly([(32, 54), (48, 46), (48, 50), (32, 58)], "#1e293b"),
        poly([(32, 38), (48, 46), (32, 54), (16, 46)], "#475569"),
        # Orange trophy collar
        poly([(20, 42), (32, 48), (32, 51), (20, 45)], "#f97316"),
        poly([(32, 48), (44, 42), (44, 45), (32, 51)], "#ea580c"),
        # Main low-poly printed geometric cube (rotated/chamfered look)
        poly([(32, 9), (49, 18), (32, 27), (15, 18)], "#7dd3fc"),
        poly([(15, 18), (32, 27), (32, 44), (15, 35)], "#0ea5e9"),
        poly([(32, 27), (49, 18), (49, 35), (32, 44)], "#0369a1"),
        # Low-poly diagonal triangle split shading for tactile faceted look
        poly([(32, 9), (49, 18), (32, 27)], "#bae6fd"),
        poly([(15, 18), (32, 27), (15, 35)], "#38bdf8"),
        poly([(32, 27), (49, 35), (32, 44)], "#075985"),
        # Center gold star/chamfer badge on top
        poly([(32, 13), (38, 18), (32, 23), (26, 18)], "#fde047"),
        poly([(32, 13), (38, 18), (32, 23)], "#fbbf24"),
        # Highlights
        line(15, 18, 32, 9, "#e0f2fe", 1.2),
        line(32, 9, 49, 18, "#bae6fd", 1.0),
        line(32, 27, 32, 44, "#7dd3fc", 0.9, 0.7),
    ]
    return ("icon_finished_print", 64, 64, body)


def hex_to_rgba(color, alpha=1.0):
    c = color.lstrip("#")
    r, g, b = int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)
    return (r, g, b, max(0, min(255, int(round(alpha * 255)))))


def render_png(width, height, body, out_path, scale=4):
    """Render supersampled anti-aliased RGBA PNG from our SVG primitive list."""
    img = Image.new("RGBA", (width * scale, height * scale), (0, 0, 0, 0))
    for el in body:
        layer = Image.new("RGBA", (width * scale, height * scale), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        if el.startswith("<polygon"):
            pts_m = re.search(r'points="([^"]+)"', el)
            fill_m = re.search(r'fill="([^"]+)"', el)
            op_m = re.search(r'fill-opacity="([^"]+)"', el)
            stroke_m = re.search(r'stroke="([^"]+)"', el)
            sw_m = re.search(r'stroke-width="([^"]+)"', el)
            if not pts_m:
                continue
            pts = [
                (float(pair.split(",")[0]) * scale, float(pair.split(",")[1]) * scale)
                for pair in pts_m.group(1).strip().split()
            ]
            op = float(op_m.group(1)) if op_m else 1.0
            fill = fill_m.group(1) if fill_m else "none"
            if fill != "none" and op > 0:
                d.polygon(pts, fill=hex_to_rgba(fill, op))
            if stroke_m and stroke_m.group(1) != "none":
                sw = max(1, int(round((float(sw_m.group(1)) if sw_m else 1.0) * scale)))
                s_rgba = hex_to_rgba(stroke_m.group(1), 1.0)
                d.line(pts + [pts[0]], fill=s_rgba, width=sw, joint="curve")
        elif el.startswith("<line"):
            x1 = float(re.search(r'x1="([^"]+)"', el).group(1)) * scale
            y1 = float(re.search(r'y1="([^"]+)"', el).group(1)) * scale
            x2 = float(re.search(r'x2="([^"]+)"', el).group(1)) * scale
            y2 = float(re.search(r'y2="([^"]+)"', el).group(1)) * scale
            stroke = re.search(r'stroke="([^"]+)"', el).group(1)
            sw_m = re.search(r'stroke-width="([^"]+)"', el)
            op_m = re.search(r'stroke-opacity="([^"]+)"', el)
            sw = max(1, int(round((float(sw_m.group(1)) if sw_m else 1.0) * scale)))
            op = float(op_m.group(1)) if op_m else 1.0
            d.line([(x1, y1), (x2, y2)], fill=hex_to_rgba(stroke, op), width=sw)
        img = Image.alpha_composite(img, layer)
    final = img.resize((width * 2, height * 2), Image.Resampling.LANCZOS)
    final.save(out_path, "PNG")


def main():
    sprites = [
        build_floor_tile(),
        build_floor_tile_highlight(),
        build_recycler(),
        build_printer_clean(),
        build_spool(),
        build_coin(),
        build_gem(),
        build_finished_print(),
    ]

    rendered = []
    for name, w, h, body in sprites:
        svg_path = OUT_DIR / f"{name}.svg"
        svg_path.write_text(svg_wrap(w, h, body), encoding="utf-8")
        print(f"Wrote {svg_path.relative_to(OUT_DIR.parent.parent.parent)}")
        if HAS_PIL:
            png_path = OUT_DIR / f"{name}.png"
            render_png(w, h, body, png_path)
            rendered.append((name, Image.open(png_path)))
            print(f"Wrote {png_path.relative_to(OUT_DIR.parent.parent.parent)}")

    if HAS_PIL and rendered:
        cols, cell_w, cell_h, pad = 4, 280, 280, 24
        rows = math.ceil(len(rendered) / cols)
        sheet = Image.new("RGBA", (cols * cell_w + pad, rows * cell_h + pad), (15, 23, 42, 255))
        draw = ImageDraw.Draw(sheet)
        for idx, (name, im) in enumerate(rendered):
            r, c = divmod(idx, cols)
            x0 = pad + c * cell_w
            y0 = pad + r * cell_h
            draw.rounded_rectangle(
                [x0, y0, x0 + cell_w - pad, y0 + cell_h - pad],
                radius=16,
                fill=(30, 41, 59, 255),
                outline=(71, 85, 105, 255),
                width=2,
            )
            ix = x0 + (cell_w - pad - im.width) // 2
            iy = y0 + (cell_h - pad - im.height) // 2
            sheet.alpha_composite(im, (ix, iy))
        sheet_path = OUT_DIR / "sprite_sheet_preview.png"
        sheet.save(sheet_path, "PNG")
        print(f"Wrote {sheet_path.relative_to(OUT_DIR.parent.parent.parent)}")

    # Generate a simple HTML preview sheet for quick visual inspection
    cards = []
    for name, w, h, _ in sprites:
        cards.append(
            f"""
            <div class="card">
              <div class="frame"><img src="./{name}.svg" alt="{name}" width="{w}" height="{h}" /></div>
              <div class="meta"><strong>{name}</strong><span>{w}x{h}</span></div>
            </div>"""
        )
    preview_html = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>PrintFarm MVP Sprite Sheet Preview</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; margin: 0; padding: 24px; }}
    h1 {{ margin: 0 0 16px; font-size: 20px; }}
    .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; }}
    .card {{ background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }}
    .frame {{ background: radial-gradient(circle at 50% 60%, #334155, #0f172a); border-radius: 10px; height: 140px; display: flex; align-items: center; justify-content: center; }}
    .frame img {{ max-width: 100%; max-height: 128px; height: auto; width: auto; }}
    .meta {{ display: flex; justify-content: space-between; font-size: 12px; color: #cbd5e1; }}
  </style>
</head>
<body>
  <h1>PrintFarm MVP — Low-Poly Isometric Sprites</h1>
  <div class="grid">{''.join(cards)}</div>
</body>
</html>
"""
    (OUT_DIR / "preview.html").write_text(preview_html, encoding="utf-8")
    print(f"Wrote {(OUT_DIR / 'preview.html').relative_to(OUT_DIR.parent.parent.parent)}")


if __name__ == "__main__":
    main()
