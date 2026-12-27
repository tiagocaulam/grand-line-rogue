#!/usr/bin/env python3
"""
Self-contained 96x96 pixel-art customizer sprite sheet generator for Grand Line Rogue
(Modo Crônica). Zero external file dependencies.

Style matches assets/sprites/*.png (Jump Ultimate Stars / One Piece Gigant Battle DS):
- Cell size: 96x96 native px (rendered 2x Nearest-Neighbor in avatar_composer.js)
- Feet anchored on row y=89, facing 3/4 RIGHT
- Shared 14x15 3/4-right head silhouette across all 3 body types (slim/medium/heavy)
  so faces, hairs, beards, accessories, and 3/4 hats align with 0px drift!
- Strict binary alpha (0 or 255)
- Canonical 4-tone color-swap ramps shared with js/ui/avatar_composer.js:
    SKIN_RAMP      -> swapped by skinColor
    PRIMARY_RAMP   -> swapped by hairColor, eyeColor, primaryClothColor / bottomColor
    SECONDARY_RAMP -> swapped by secondaryClothColor
- Unified 1px #101014 outer outline applied at runtime by avatar_composer.js (and in QA sheets).
"""

import json
import math
from pathlib import Path
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_CUSTOMIZER = REPO_ROOT / "assets" / "customizer"
QA_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fcb83d7d-a813-4e8f-ae8d-80666df873f0/scratch")

CELL = 96

# Canonical 4-tone color-swap ramps (MUST match js/data/customizer_catalog.js)
SKIN_RAMP = [
    (255, 212, 184),  # 0 highlight
    (235, 168, 130),  # 1 base
    (190, 118, 84),   # 2 shadow
    (130, 72, 52),    # 3 deep shadow
]

PRIMARY_RAMP = [
    (255, 120, 200),  # 0 highlight
    (214, 63, 160),   # 1 base
    (153, 30, 110),   # 2 shadow
    (92, 16, 66),     # 3 deep shadow
]

SECONDARY_RAMP = [
    (128, 242, 255),  # 0 highlight
    (44, 196, 222),   # 1 base
    (24, 134, 163),   # 2 shadow
    (12, 75, 102),    # 3 deep shadow
]

# Fixed structural/material colors (never swapped)
OUTLINE = (16, 16, 20, 255)
INK = (24, 24, 34, 255)
SOFT_INK = (40, 36, 48, 255)

WHITE_HI = (248, 250, 255, 255)
WHITE_MID = (218, 225, 238, 255)
WHITE_SH = (164, 178, 198, 255)
WHITE_DK = (122, 136, 158, 255)

DARK_HI = (84, 90, 108, 255)
DARK_MID = (54, 58, 72, 255)
DARK_SH = (34, 38, 48, 255)
DARK_DK = (22, 24, 32, 255)

GOLD_HI = (255, 232, 124, 255)
GOLD_MID = (232, 178, 48, 255)
GOLD_SH = (172, 114, 24, 255)
GOLD_DK = (116, 72, 14, 255)

STEEL_HI = (228, 236, 246, 255)
STEEL_MID = (162, 176, 196, 255)
STEEL_SH = (104, 118, 140, 255)
STEEL_DK = (62, 72, 88, 255)

LEATHER_HI = (182, 120, 74, 255)
LEATHER_MID = (134, 82, 44, 255)
LEATHER_SH = (90, 52, 28, 255)
LEATHER_DK = (58, 32, 18, 255)

STRAW_HI = (255, 232, 132, 255)
STRAW_MID = (232, 190, 72, 255)
STRAW_SH = (182, 134, 36, 255)
STRAW_DK = (126, 86, 20, 255)

RED_HI = (242, 88, 78, 255)
RED_MID = (194, 46, 44, 255)
RED_SH = (132, 24, 28, 255)

NAVY_HI = (74, 116, 188, 255)
NAVY_MID = (38, 68, 132, 255)
NAVY_SH = (22, 40, 82, 255)

TEAL_HI = (104, 212, 204, 255)
TEAL_MID = (44, 148, 144, 255)
TEAL_SH = (24, 92, 92, 255)

FUR_HI = (246, 240, 228, 255)
FUR_MID = (206, 194, 174, 255)
FUR_SH = (158, 144, 124, 255)

WOOD_HI = (168, 116, 72, 255)
WOOD_MID = (122, 78, 44, 255)
WOOD_SH = (78, 48, 26, 255)

SCAR_HI = (192, 72, 78, 255)
SCAR_DK = (128, 38, 44, 255)
GLASS_HI = (186, 236, 255, 255)
GLASS_MID = (78, 152, 208, 255)
GLASS_SH = (34, 78, 122, 255)
MOUTH_IN = (156, 62, 60, 255)
EMBER = (255, 136, 44, 255)
SMOKE_HI = (232, 238, 248, 255)
SMOKE_MID = (184, 196, 214, 255)
HAKI_HI = (138, 86, 178, 255)
HAKI_MID = (68, 40, 96, 255)
HAKI_DK = (34, 20, 48, 255)
PLUME_HI = (236, 86, 98, 255)
PLUME_MID = (184, 42, 62, 255)
PLUME_SH = (118, 22, 38, 255)
KHAKI_HI = (212, 192, 152, 255)
KHAKI_MID = (168, 146, 108, 255)
KHAKI_SH = (118, 98, 70, 255)

BODY_KEYS = ["slim", "medium", "heavy"]

# Shared 14x15 3/4-right head row spans relative to hy0 (top of skull).
# Ear protrudes 1px on viewer-left (x=39) at dy=6..9.
HEAD_SPANS = {
    0:  (43, 50),  # rounded crown
    1:  (42, 51),
    2:  (41, 52),
    3:  (40, 52),
    4:  (40, 53),  # brow curve
    5:  (40, 53),
    6:  (40, 53),  # eye row
    7:  (40, 53),  # eye row
    8:  (40, 53),  # lower eye
    9:  (40, 52),  # cheekbone taper
    10: (40, 52),  # cheek
    11: (40, 52),  # mouth row
    12: (41, 51),  # jaw curve
    13: (42, 50),  # chin taper
    14: (44, 49),  # 3/4 chin point
}
HEAD_EAR_DYS = (6, 7, 8, 9)  # x=39

BODY_LAYOUT = {
    "slim": {
        "hy0": 19,
        "neck_span": (44, 48),
        "neck_h": 3,
        "sh_y": 37,
        "waist_y": 55,
        "sbot_y": 68,
        "ankle_y": 84,
        "bot_y": 89,
        "torso": [
            # (y_off, x0, x1) relative to sh_y; lean athletic V-taper
            (0, 41, 52), (1, 40, 53), (2, 40, 53), (3, 40, 53),
            (4, 40, 53), (5, 41, 52), (6, 41, 52), (7, 41, 52),
            (8, 42, 52), (9, 42, 51), (10, 42, 51), (11, 42, 51),
            (12, 42, 51), (13, 42, 51), (14, 42, 51), (15, 42, 51),
            (16, 42, 51), (17, 42, 51),
        ],
        "near_arm": [
            (0, 38, 40), (1, 37, 39), (2, 36, 39), (3, 36, 39),
            (4, 35, 38), (5, 35, 38), (6, 35, 38), (7, 34, 38),
            (8, 34, 37), (9, 34, 37), (10, 34, 37), (11, 34, 37),
            (12, 34, 37), (13, 34, 37), (14, 34, 37), (15, 34, 37),
            (16, 33, 37), (17, 33, 37), (18, 33, 37), (19, 34, 36),
        ],
        "far_arm": [
            (0, 53, 55), (1, 54, 56), (2, 54, 57), (3, 54, 57),
            (4, 54, 57), (5, 55, 58), (6, 55, 58), (7, 55, 58),
            (8, 55, 58), (9, 55, 58), (10, 55, 59), (11, 56, 59),
            (12, 56, 59), (13, 56, 59), (14, 56, 59), (15, 56, 59),
            (16, 56, 60), (17, 56, 60), (18, 56, 60), (19, 57, 59),
        ],
        "near_hand_rows": (15, 19),
        "far_hand_rows": (15, 19),
        "hips_rows": [(y, 41 - min(1, y // 4), 52 + min(1, y // 5)) for y in range(7)],
        "near_leg": [
            # (y_abs_from_waist, x0, x1) - stance slightly left
            (7, 40, 44), (8, 40, 44), (9, 40, 44), (10, 40, 44), (11, 39, 43),
            (12, 39, 43), (13, 39, 43), (14, 39, 43), (15, 39, 43), (16, 38, 42),
            (17, 38, 42), (18, 38, 42), (19, 38, 42), (20, 38, 42), (21, 38, 42),
            (22, 38, 42), (23, 38, 42), (24, 38, 42), (25, 38, 42), (26, 38, 42),
            (27, 38, 42), (28, 38, 42), (29, 38, 42), (30, 37, 42), (31, 37, 43),
            (32, 36, 43), (33, 36, 43), (34, 36, 43),
        ],
        "far_leg": [
            (7, 48, 53), (8, 49, 53), (9, 49, 53), (10, 49, 54), (11, 49, 54),
            (12, 50, 54), (13, 50, 54), (14, 50, 54), (15, 50, 54), (16, 51, 55),
            (17, 51, 55), (18, 51, 55), (19, 51, 55), (20, 51, 55), (21, 51, 55),
            (22, 51, 55), (23, 51, 55), (24, 51, 55), (25, 51, 55), (26, 51, 55),
            (27, 51, 55), (28, 51, 55), (29, 51, 55), (30, 51, 56), (31, 51, 57),
            (32, 51, 59), (33, 51, 60), (34, 51, 60),
        ],
    },
    "medium": {
        "hy0": 17,
        "neck_span": (43, 49),
        "neck_h": 3,
        "sh_y": 35,
        "waist_y": 53,
        "sbot_y": 67,
        "ankle_y": 83,
        "bot_y": 89,
        "torso": [
            (0, 40, 53), (1, 39, 54), (2, 39, 54), (3, 39, 54),
            (4, 39, 54), (5, 40, 54), (6, 40, 53), (7, 40, 53),
            (8, 41, 53), (9, 41, 53), (10, 41, 52), (11, 41, 52),
            (12, 41, 52), (13, 41, 52), (14, 41, 52), (15, 41, 52),
            (16, 41, 52), (17, 41, 52),
        ],
        "near_arm": [
            (0, 36, 39), (1, 35, 38), (2, 34, 38), (3, 34, 38),
            (4, 33, 37), (5, 33, 37), (6, 33, 37), (7, 33, 37),
            (8, 33, 37), (9, 32, 36), (10, 32, 36), (11, 32, 36),
            (12, 32, 36), (13, 32, 36), (14, 32, 36), (15, 32, 36),
            (16, 31, 37), (17, 31, 37), (18, 31, 37), (19, 32, 36),
        ],
        "far_arm": [
            (0, 54, 57), (1, 55, 58), (2, 55, 59), (3, 55, 59),
            (4, 55, 59), (5, 55, 59), (6, 56, 60), (7, 56, 60),
            (8, 56, 60), (9, 56, 60), (10, 56, 61), (11, 56, 61),
            (12, 57, 61), (13, 57, 61), (14, 57, 61), (15, 57, 61),
            (16, 56, 62), (17, 56, 62), (18, 56, 62), (19, 57, 61),
        ],
        "near_hand_rows": (15, 19),
        "far_hand_rows": (15, 19),
        "hips_rows": [(y, 40 - min(1, y // 4), 53 + min(1, y // 5)) for y in range(7)],
        "near_leg": [
            (7, 39, 44), (8, 39, 44), (9, 38, 44), (10, 38, 44), (11, 38, 43),
            (12, 38, 43), (13, 38, 43), (14, 38, 43), (15, 37, 42), (16, 37, 42),
            (17, 37, 42), (18, 37, 42), (19, 37, 42), (20, 37, 42), (21, 37, 42),
            (22, 37, 42), (23, 37, 42), (24, 37, 42), (25, 37, 42), (26, 37, 42),
            (27, 37, 42), (28, 37, 42), (29, 37, 42), (30, 37, 42), (31, 37, 42),
            (32, 36, 43), (33, 35, 43), (34, 35, 44), (35, 35, 44), (36, 35, 44),
        ],
        "far_leg": [
            (7, 49, 54), (8, 49, 55), (9, 49, 55), (10, 50, 55), (11, 50, 55),
            (12, 50, 56), (13, 50, 56), (14, 51, 56), (15, 51, 56), (16, 51, 56),
            (17, 51, 56), (18, 51, 56), (19, 51, 56), (20, 51, 56), (21, 51, 56),
            (22, 51, 56), (23, 51, 56), (24, 51, 56), (25, 51, 56), (26, 51, 56),
            (27, 51, 56), (28, 51, 56), (29, 51, 56), (30, 51, 56), (31, 51, 57),
            (32, 51, 58), (33, 51, 60), (34, 51, 61), (35, 51, 61), (36, 51, 61),
        ],
    },
    "heavy": {
        "hy0": 14,
        "neck_span": (41, 51),
        "neck_h": 3,
        "sh_y": 32,
        "waist_y": 51,
        "sbot_y": 66,
        "ankle_y": 82,
        "bot_y": 89,
        "torso": [
            (0, 37, 56), (1, 36, 57), (2, 36, 57), (3, 36, 57),
            (4, 36, 57), (5, 36, 57), (6, 37, 56), (7, 37, 56),
            (8, 37, 56), (9, 38, 55), (10, 38, 55), (11, 38, 55),
            (12, 38, 55), (13, 38, 55), (14, 38, 55), (15, 38, 55),
            (16, 38, 55), (17, 38, 55), (18, 38, 55),
        ],
        "near_arm": [
            (0, 32, 36), (1, 30, 35), (2, 29, 35), (3, 29, 35),
            (4, 28, 34), (5, 28, 34), (6, 28, 34), (7, 28, 34),
            (8, 28, 34), (9, 27, 33), (10, 27, 33), (11, 27, 33),
            (12, 27, 33), (13, 27, 33), (14, 27, 33), (15, 27, 34),
            (16, 26, 34), (17, 26, 34), (18, 26, 34), (19, 27, 33),
            (20, 28, 32),
        ],
        "far_arm": [
            (0, 57, 61), (1, 58, 63), (2, 58, 64), (3, 58, 64),
            (4, 59, 65), (5, 59, 65), (6, 59, 65), (7, 59, 65),
            (8, 59, 65), (9, 60, 66), (10, 60, 66), (11, 60, 66),
            (12, 60, 66), (13, 60, 66), (14, 60, 66), (15, 60, 66),
            (16, 59, 67), (17, 59, 67), (18, 59, 67), (19, 60, 66),
            (20, 61, 65),
        ],
        "near_hand_rows": (15, 20),
        "far_hand_rows": (15, 20),
        "hips_rows": [(y, 37 - min(1, y // 4), 56 + min(1, y // 5)) for y in range(8)],
        "near_leg": [
            (8, 36, 43), (9, 36, 43), (10, 36, 43), (11, 35, 42), (12, 35, 42),
            (13, 35, 42), (14, 35, 42), (15, 35, 42), (16, 35, 42), (17, 34, 41),
            (18, 34, 41), (19, 34, 41), (20, 34, 41), (21, 34, 41), (22, 34, 41),
            (23, 34, 41), (24, 34, 41), (25, 34, 41), (26, 34, 41), (27, 34, 41),
            (28, 34, 41), (29, 34, 41), (30, 34, 41), (31, 34, 41), (32, 34, 41),
            (33, 34, 42), (34, 33, 42), (35, 32, 43), (36, 32, 43), (37, 32, 43),
            (38, 32, 43),
        ],
        "far_leg": [
            (8, 50, 57), (9, 50, 57), (10, 50, 57), (11, 51, 58), (12, 51, 58),
            (13, 51, 58), (14, 51, 58), (15, 51, 58), (16, 51, 58), (17, 52, 59),
            (18, 52, 59), (19, 52, 59), (20, 52, 59), (21, 52, 59), (22, 52, 59),
            (23, 52, 59), (24, 52, 59), (25, 52, 59), (26, 52, 59), (27, 52, 59),
            (28, 52, 59), (29, 52, 59), (30, 52, 59), (31, 52, 59), (32, 52, 59),
            (33, 52, 60), (34, 52, 61), (35, 52, 63), (36, 52, 64), (37, 52, 64),
            (38, 52, 64),
        ],
    },
}


def rgba(rgb):
    return (rgb[0], rgb[1], rgb[2], 255)


def clamp01(v):
    return max(0.0, min(1.0, v))


def shade_ramp_3d(ramp, nx, ny, bias=0.0, fold=0.0):
    """Smooth upper-right 3D anime cel-shading ramp for 4-tone palettes."""
    t = clamp01(nx) * 0.45 + (1.0 - clamp01(ny)) * 0.42 + bias + fold
    if t >= 0.72:
        return rgba(ramp[0])
    if t >= 0.44:
        return rgba(ramp[1])
    if t >= 0.20:
        return rgba(ramp[2])
    return rgba(ramp[3])


def shade_fixed_4(c0, c1, c2, c3, nx, ny, bias=0.0, fold=0.0):
    t = clamp01(nx) * 0.46 + (1.0 - clamp01(ny)) * 0.42 + bias + fold
    if t >= 0.72:
        return c0
    if t >= 0.44:
        return c1
    if t >= 0.20:
        return c2
    return c3


def shade_fixed_3(hi, mid, sh, nx, ny, bias=0.0):
    t = clamp01(nx) * 0.46 + (1.0 - clamp01(ny)) * 0.42 + bias
    if t >= 0.66:
        return hi
    if t >= 0.34:
        return mid
    return sh


def cloth_fold(x, y, cx, period=5.0, strength=0.12):
    """Clean subtle anime cel drapery fold (avoids diagonal camo blotches)."""
    if y >= 56 and abs(x - cx) in (0,):
        return -strength * 0.6
    if y % 9 in (0, 1) and ((x + y // 9) % 7 == 0):
        return -strength * 0.5
    return 0.0


def row_spans(mask):
    spans = {}
    for x, y in mask:
        if y not in spans:
            spans[y] = [x, x]
        else:
            if x < spans[y][0]:
                spans[y][0] = x
            if x > spans[y][1]:
                spans[y][1] = x
    return {y: (v[0], v[1]) for y, v in spans.items()}


def add_outline(im_rgba, color=OUTLINE):
    w, h = im_rgba.size
    src = im_rgba.load()
    out = im_rgba.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                    dst[x, y] = color
                    break
    return out


def crop_cell(sheet, col, row):
    return sheet.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))


def make_ramp_map(src_ramp, dst_ramp):
    return {src: dst for src, dst in zip(src_ramp, dst_ramp)}


def apply_layer(dst_im, layer_im, dx=0, dy=0, swap_map=None, clip_top_y=None):
    sp = layer_im.load()
    dp = dst_im.load()
    for y in range(CELL):
        if clip_top_y is not None and y < clip_top_y:
            continue
        for x in range(CELL):
            r, g, b, a = sp[x, y]
            if a == 0:
                continue
            tx, ty = x + dx, y + dy
            if not (0 <= tx < CELL and 0 <= ty < CELL):
                continue
            if swap_map and (r, g, b) in swap_map:
                nr, ng, nb = swap_map[(r, g, b)]
                dp[tx, ty] = (nr, ng, nb, 255)
            else:
                dp[tx, ty] = (r, g, b, 255)


def get_face_safe_mask(hy0):
    """Interior pixels strictly inside the 14x15 head contour (1px inset from skull edge)."""
    safe = set()
    for dy, (x0, x1) in HEAD_SPANS.items():
        if dy < 3 or dy > 13:
            continue
        # Leave at least 1px skull margin on left/right (and 2px on top/bottom edges)
        lx = x0 + (2 if dy >= 12 else 1)
        rx = x1 - (2 if dy >= 12 else 1)
        for x in range(lx, rx + 1):
            safe.add((x, hy0 + dy))
    return safe


# ---------------------------------------------------------------------------
# 1. Bodies (3x1) — heroic 3/4-right MUGEN anatomy
# ---------------------------------------------------------------------------
def build_body(body_key):
    cfg = BODY_LAYOUT[body_key]
    hy0 = cfg["hy0"]
    sh_y = cfg["sh_y"]
    wy = cfg["waist_y"]
    sbot = cfg["sbot_y"]
    ankle_y = cfg["ankle_y"]
    bot_y = cfg["bot_y"]
    neck_y = hy0 + 15
    chin_y = hy0 + 14

    im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    px = im.load()

    def setp(x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[x, y] = col

    head_mask = set()
    torso = set()
    near_arm = set()
    far_arm = set()
    near_hand = set()
    far_hand = set()
    hips = set()
    shorts = set()
    near_leg = set()
    far_leg = set()
    near_foot = set()
    far_foot = set()

    # --- Head (shared 14x15 3/4-right contour) ---
    for dy, (x0, x1) in HEAD_SPANS.items():
        y = hy0 + dy
        for x in range(x0, x1 + 1):
            head_mask.add((x, y))
            nx = (x - x0) / max(1, x1 - x0)
            ny = dy / 14.0
            # Soft upper-right anime skin cel shading
            if dy >= 13 and x <= x0 + 3:
                col = rgba(SKIN_RAMP[3])
            elif dy == 14:
                col = rgba(SKIN_RAMP[2])
            elif x == x0 and dy >= 4:
                col = rgba(SKIN_RAMP[2])
            elif x <= x0 + 1 and dy >= 10:
                col = rgba(SKIN_RAMP[2])
            elif (dy <= 4 and nx >= 0.48) or (4 < dy <= 8 and 0.58 <= nx <= 0.90) or (9 <= dy <= 11 and 0.56 <= nx <= 0.80):
                col = rgba(SKIN_RAMP[0])
            elif nx <= 0.22 and dy >= 6:
                col = rgba(SKIN_RAMP[2])
            else:
                col = rgba(SKIN_RAMP[1])
            setp(x, y, col)
    # Left ear protruding softly at x=39
    for dy in HEAD_EAR_DYS:
        y = hy0 + dy
        head_mask.add((39, y))
        setp(39, y, rgba(SKIN_RAMP[2] if dy in (6, 9) else SKIN_RAMP[1]))
    setp(40, hy0 + 7, rgba(SKIN_RAMP[3]))  # inner ear depth
    setp(40, hy0 + 8, rgba(SKIN_RAMP[2]))

    # --- Neck with chin cast shadow ---
    nx0, nx1 = cfg["neck_span"]
    for i in range(cfg["neck_h"]):
        y = neck_y + i
        for x in range(nx0, nx1 + 1):
            if i == 0:
                col = rgba(SKIN_RAMP[3] if x <= nx0 + 2 else SKIN_RAMP[2])
            elif i == 1:
                col = rgba(SKIN_RAMP[2] if x <= nx0 + 2 else SKIN_RAMP[1])
            else:
                col = rgba(SKIN_RAMP[1] if x >= nx0 + 2 else SKIN_RAMP[2])
            setp(x, y, col)
    # Collarbone accent row
    setp(nx0 + 1, sh_y, rgba(SKIN_RAMP[2]))
    setp(nx1 - 1, sh_y, rgba(SKIN_RAMP[2]))

    # --- Torso (natural 3/4-right chest, pecs, abs, shaded WITHOUT black joint bars!) ---
    for dy, x0, x1 in cfg["torso"]:
        y = sh_y + dy
        tw = max(1, x1 - x0)
        cx = (x0 + x1) / 2.0 + 0.8
        for x in range(x0, x1 + 1):
            torso.add((x, y))
            nx = (x - x0) / tw
            ny = dy / max(1, len(cfg["torso"]) - 1)
            col = shade_ramp_3d(SKIN_RAMP, nx, ny, bias=0.04)
            # Pec line & clavicle highlights
            if dy == 2 and (0.18 <= nx <= 0.42 or 0.56 <= nx <= 0.86):
                col = rgba(SKIN_RAMP[0])
            elif dy == 4 and abs(x - round(cx)) <= 0:
                col = rgba(SKIN_RAMP[2])
            elif dy == 5 and (x0 + 1 <= x <= x1 - 1) and x != round(cx):
                col = rgba(SKIN_RAMP[2] if nx < 0.45 else SKIN_RAMP[3])
            elif dy == 5 and x == round(cx):
                col = rgba(SKIN_RAMP[2])
            # Abs subtle line (medium/heavy muscular definition)
            elif body_key in ("medium", "heavy") and dy in (7, 10, 13) and abs(x - round(cx)) <= 2:
                col = rgba(SKIN_RAMP[2])
            elif body_key in ("medium", "heavy") and 6 <= dy <= 14 and x == round(cx):
                col = rgba(SKIN_RAMP[2] if dy % 2 else SKIN_RAMP[1])
            elif dy in (6, 8, 9, 11, 12) and cx + 0.5 <= x <= cx + 2.5:
                col = rgba(SKIN_RAMP[0])
            # Subtle side ambient occlusion near armpits & left edge (natural skin shadow, NOT black stripe!)
            if x == x0 and dy >= 1:
                col = rgba(SKIN_RAMP[3] if dy <= 6 else SKIN_RAMP[2])
            elif x == x1 and dy <= 5:
                col = rgba(SKIN_RAMP[2])
            setp(x, y, col)

    # Tiny belly button pixel
    bcx = round((cfg["torso"][-1][1] + cfg["torso"][-1][2]) / 2.0 + 0.6)
    setp(bcx, sh_y + 13, rgba(SKIN_RAMP[3]))

    # --- Arms & Clenched Fists ---
    nh0, nh1 = cfg["near_hand_rows"]
    fh0, fh1 = cfg["far_hand_rows"]
    for side, arm_rows, h_rows, target_arm, target_hand, is_far in [
        ("near", cfg["near_arm"], cfg["near_hand_rows"], near_arm, near_hand, False),
        ("far", cfg["far_arm"], cfg["far_hand_rows"], far_arm, far_hand, True),
    ]:
        h0, h1 = h_rows
        for dy, x0, x1 in arm_rows:
            y = sh_y + dy
            aw = max(1, x1 - x0)
            for x in range(x0, x1 + 1):
                if h0 <= dy <= h1:
                    target_hand.add((x, y))
                else:
                    target_arm.add((x, y))
                nx = (x - x0) / aw
                ny = dy / max(1, len(arm_rows) - 1)
                if is_far:
                    # Right/far arm faces key light slightly more
                    col = shade_ramp_3d(SKIN_RAMP, nx, ny, bias=0.06)
                    if x == x0 and dy <= 6:
                        col = rgba(SKIN_RAMP[3])  # subtle armpit shadow separating torso/arm
                    elif x == x0 and 6 < dy < h0:
                        col = rgba(SKIN_RAMP[2])
                else:
                    # Left/near arm slightly rounder deltoid highlight + elbow crease
                    col = shade_ramp_3d(SKIN_RAMP, nx, ny, bias=-0.02)
                    if dy == 8 and x0 < x < x1:
                        col = rgba(SKIN_RAMP[2])
                    elif x == x1 and dy <= 5:
                        col = rgba(SKIN_RAMP[3])  # armpit crease
                if dy == h0 and x0 < x < x1:
                    col = rgba(SKIN_RAMP[2])  # wrist crease
                elif h0 < dy < h1 and ((is_far and x == x1) or (not is_far and x == x0)):
                    col = rgba(SKIN_RAMP[0])  # knuckle ridge highlight
                elif dy == h1 - 1 and x0 < x < x1:
                    col = rgba(SKIN_RAMP[3])  # finger curl shadow
                setp(x, y, col)

    # Tiny subtle shoulder-torso shading divider only at armpit (y=sh_y+2..sh_y+6), using deep skin shadow
    t_map = {sh_y + dy: (x0, x1) for dy, x0, x1 in cfg["torso"]}
    na_map = {sh_y + dy: (x0, x1) for dy, x0, x1 in cfg["near_arm"]}
    fa_map = {sh_y + dy: (x0, x1) for dy, x0, x1 in cfg["far_arm"]}
    for dy in range(3, 9):
        y = sh_y + dy
        if y in t_map and y in na_map and na_map[y][1] >= t_map[y][0] - 1:
            setp(t_map[y][0], y, rgba(SKIN_RAMP[3]) if dy <= 6 else rgba(SKIN_RAMP[2]))
        if y in t_map and y in fa_map and fa_map[y][0] <= t_map[y][1] + 1:
            setp(t_map[y][1], y, rgba(SKIN_RAMP[3]) if dy <= 6 else rgba(SKIN_RAMP[2]))

    # --- Legs & Feet (back leg shaded 1 tone darker for 3D depth) ---
    for dy, x0, x1 in cfg["near_leg"]:
        y = wy + dy
        if y > bot_y:
            continue
        lw = max(1, x1 - x0)
        for x in range(x0, x1 + 1):
            if y >= bot_y - 3:
                near_foot.add((x, y))
            else:
                near_leg.add((x, y))
            nx = (x - x0) / lw
            ny = (y - wy) / max(1, bot_y - wy)
            # Back/viewer-left leg sits slightly deeper in shade
            col = shade_ramp_3d(SKIN_RAMP, nx, ny, bias=-0.10)
            if y == ankle_y - 4 and x0 < x < x1:
                col = rgba(SKIN_RAMP[2])  # knee contour
            if y == bot_y:
                col = rgba(SKIN_RAMP[3])
            elif y >= bot_y - 2 and x == x1:
                col = rgba(SKIN_RAMP[1])
            setp(x, y, col)

    for dy, x0, x1 in cfg["far_leg"]:
        y = wy + dy
        if y > bot_y:
            continue
        lw = max(1, x1 - x0)
        for x in range(x0, x1 + 1):
            if y >= bot_y - 3:
                far_foot.add((x, y))
            else:
                far_leg.add((x, y))
            nx = (x - x0) / lw
            ny = (y - wy) / max(1, bot_y - wy)
            col = shade_ramp_3d(SKIN_RAMP, nx, ny, bias=0.04)
            if y == ankle_y - 4 and x0 < x < x1:
                col = rgba(SKIN_RAMP[0])  # front knee cap highlight
            elif y == ankle_y - 3 and x0 < x < x1:
                col = rgba(SKIN_RAMP[2])
            if y == bot_y:
                col = rgba(SKIN_RAMP[3])
            elif y == bot_y - 1 and x >= x1 - 2:
                col = rgba(SKIN_RAMP[1])  # toe ridge
            setp(x, y, col)

    # --- Base Shorts / Boxer (hips + upper thighs) ---
    for dy, x0, x1 in cfg["hips_rows"]:
        y = wy + dy
        for x in range(x0, x1 + 1):
            hips.add((x, y))
            shorts.add((x, y))
    for dy, x0, x1 in cfg["near_leg"]:
        y = wy + dy
        if y <= sbot:
            shorts.add((x_i, y) for x_i in range(x0, x1 + 1)) if False else None
            for x in range(x0, x1 + 1):
                shorts.add((x, y))
    for dy, x0, x1 in cfg["far_leg"]:
        y = wy + dy
        if y <= sbot:
            for x in range(x0, x1 + 1):
                shorts.add((x, y))

    sh_spans = row_spans(shorts)
    sh_cx = round((sh_spans[wy][0] + sh_spans[wy][1]) / 2.0)
    for (x, y) in sorted(shorts):
        lx, rx = sh_spans[y]
        sw = max(1, rx - lx)
        nx = (x - lx) / sw
        ny = (y - wy) / max(1, sbot - wy)
        if y == wy:
            col = DARK_DK if x <= lx + 2 else DARK_SH
        elif y == sbot:
            col = DARK_DK
        elif y >= wy + 5 and x == sh_cx and (x, y) in hips:
            col = DARK_DK  # subtle crotch seam
        else:
            col = shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, ny, fold=cloth_fold(x, y, sh_cx, 4.5, 0.14))
        setp(x, y, col)

    legs_all = shorts | hips | near_leg | far_leg | near_foot | far_foot

    # Hand grip anchor (center of far hand knuckle row)
    fh_sorted = sorted(far_hand)
    rh_x = round(sum(x for x, _ in fh_sorted) / len(fh_sorted))
    rh_y = round(sum(y for _, y in fh_sorted) / len(fh_sorted))
    nh_sorted = sorted(near_hand)
    lh_x = round(sum(x for x, _ in nh_sorted) / len(nh_sorted))
    lh_y = round(sum(y for _, y in nh_sorted) / len(nh_sorted))
    ff_sorted = sorted(far_foot)
    ff_x = round(sum(x for x, _ in ff_sorted) / len(ff_sorted))

    parts = {
        "head": head_mask,
        "face_safe": get_face_safe_mask(hy0),
        "torso": torso,
        "near_arm": near_arm,
        "far_arm": far_arm,
        "near_hand": near_hand,
        "far_hand": far_hand,
        "hips": hips,
        "shorts": shorts,
        "near_leg": near_leg,
        "far_leg": far_leg,
        "near_foot": near_foot,
        "far_foot": far_foot,
        "legs_all": legs_all,
    }
    wx0, wx1 = sh_spans[wy]
    anchors = {
        "key": body_key,
        "topY": hy0,
        "bottomY": bot_y,
        "headBox": [40, hy0, 53, chin_y],
        "headCenter": [47, hy0 + 7],
        "faceCenterX": 48,
        "eyeY": hy0 + 6,
        "mouthY": hy0 + 11,
        "chinY": chin_y,
        "neckY": neck_y,
        "shoulderY": sh_y,
        "chestY": sh_y + 5,
        "chestCenterX": round((cfg["torso"][0][1] + cfg["torso"][0][2]) / 2.0 + 0.6),
        "waistY": wy,
        "waistSpan": [wx0, wx1],
        "shortsBotY": sbot,
        "ankleY": ankle_y,
        "rightHand": [rh_x, rh_y],
        "leftHand": [lh_x, lh_y],
        "frontFoot": [ff_x, bot_y],
    }
    return im, anchors, parts


# ---------------------------------------------------------------------------
# 2. Eyes & Expressions (8x1) — strictly inside face_safe_mask
# ---------------------------------------------------------------------------
def build_eyes_sheet(med):
    ey = med["eyeY"]    # 23
    my = med["mouthY"]  # 28
    # Near eye: x=44..46 (3x3), nose: x=48 (y=25..26), far eye: x=50..51 (2x3)
    sheet = Image.new("RGBA", (CELL * 8, CELL), (0, 0, 0, 0))
    px = sheet.load()

    i_hi = rgba(PRIMARY_RAMP[0])
    i_mid = rgba(PRIMARY_RAMP[1])
    i_dk = rgba(PRIMARY_RAMP[2])
    m_dk = rgba(SKIN_RAMP[3])
    nose_sh = rgba(SKIN_RAMP[2])
    nose_dk = rgba(SKIN_RAMP[3])

    def put(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    for idx in range(8):
        # Subtle 3/4 anime nose bridge/shadow (at x=48)
        put(idx, 48, ey + 2, nose_sh)
        put(idx, 48, ey + 3, nose_dk)

        if idx == 0:  # Determinado (classic confident MUGEN hero)
            for x in (43, 44, 45, 46): put(idx, x, ey - 1, INK)
            for x in (49, 50, 51): put(idx, x, ey - 1, INK)
            # Near eye
            put(idx, 44, ey, WHITE_HI); put(idx, 45, ey, i_dk); put(idx, 46, ey, INK)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, i_mid); put(idx, 46, ey + 1, i_dk)
            put(idx, 44, ey + 2, WHITE_MID); put(idx, 45, ey + 2, i_hi); put(idx, 46, ey + 2, WHITE_MID)
            # Far eye (2px wide, foreshortened 3/4)
            put(idx, 50, ey, i_dk); put(idx, 51, ey, INK)
            put(idx, 50, ey + 1, i_mid); put(idx, 51, ey + 1, WHITE_HI)
            put(idx, 50, ey + 2, i_hi); put(idx, 51, ey + 2, WHITE_MID)
            # Confident smirk
            put(idx, 46, my, m_dk); put(idx, 47, my, m_dk); put(idx, 48, my, m_dk); put(idx, 49, my - 1, nose_dk)

        elif idx == 1:  # Feroz (sharp V-brows, fierce narrow stare, taut frown)
            put(idx, 43, ey - 2, INK); put(idx, 44, ey - 1, INK); put(idx, 45, ey - 1, INK); put(idx, 46, ey, INK)
            put(idx, 49, ey, INK); put(idx, 50, ey - 1, INK); put(idx, 51, ey - 2, INK)
            put(idx, 44, ey, WHITE_HI); put(idx, 45, ey, i_dk)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, INK); put(idx, 46, ey + 1, i_mid)
            put(idx, 50, ey, i_dk); put(idx, 51, ey, WHITE_HI)
            put(idx, 50, ey + 1, INK); put(idx, 51, ey + 1, WHITE_MID)
            # Clenched grin
            put(idx, 45, my + 1, m_dk); put(idx, 46, my, m_dk); put(idx, 47, my, INK); put(idx, 48, my, INK); put(idx, 49, my, m_dk)

        elif idx == 2:  # Falcão (Mihawk-style piercing ringed iris + straight intense brows)
            for x in (43, 44, 45, 46, 47): put(idx, x, ey - 1, INK)
            for x in (49, 50, 51): put(idx, x, ey - 1, INK)
            put(idx, 44, ey, WHITE_HI); put(idx, 45, ey, i_hi); put(idx, 46, ey, i_dk)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, INK); put(idx, 46, ey + 1, i_hi)
            put(idx, 44, ey + 2, WHITE_MID); put(idx, 45, ey + 2, i_mid); put(idx, 46, ey + 2, WHITE_MID)
            put(idx, 50, ey, i_hi); put(idx, 51, ey, WHITE_HI)
            put(idx, 50, ey + 1, INK); put(idx, 51, ey + 1, i_hi)
            put(idx, 50, ey + 2, i_mid); put(idx, 51, ey + 2, WHITE_MID)
            put(idx, 46, my, m_dk); put(idx, 47, my, m_dk); put(idx, 48, my, m_dk)

        elif idx == 3:  # Sorridente (raised brows, wide cheerful eyes, bright Luffy teeth grin!)
            for x in (43, 44, 45, 46): put(idx, x, ey - 2, INK)
            for x in (49, 50, 51): put(idx, x, ey - 2, INK)
            put(idx, 44, ey, WHITE_HI); put(idx, 45, ey, INK); put(idx, 46, ey, WHITE_HI)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, i_mid); put(idx, 46, ey + 1, i_dk)
            put(idx, 44, ey + 2, WHITE_MID); put(idx, 45, ey + 2, i_hi); put(idx, 46, ey + 2, WHITE_MID)
            put(idx, 50, ey, INK); put(idx, 51, ey, WHITE_HI)
            put(idx, 50, ey + 1, i_mid); put(idx, 51, ey + 1, WHITE_HI)
            put(idx, 50, ey + 2, i_hi); put(idx, 51, ey + 2, WHITE_MID)
            # Big toothy grin
            put(idx, 45, my, m_dk)
            for x in (46, 47, 48, 49):
                put(idx, x, my, WHITE_HI)
                put(idx, x, my + 1, m_dk)
            put(idx, 50, my - 1, m_dk)

        elif idx == 4:  # Brilhante (anime hero bright catchlight + warm open smile)
            for x in (43, 44, 45, 46): put(idx, x, ey - 2, INK)
            for x in (49, 50, 51): put(idx, x, ey - 2, INK)
            put(idx, 44, ey, WHITE_HI); put(idx, 45, ey, i_hi); put(idx, 46, ey, i_dk)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, WHITE_HI); put(idx, 46, ey + 1, i_mid)
            put(idx, 44, ey + 2, WHITE_MID); put(idx, 45, ey + 2, i_hi); put(idx, 46, ey + 2, WHITE_MID)
            put(idx, 50, ey, i_hi); put(idx, 51, ey, WHITE_HI)
            put(idx, 50, ey + 1, WHITE_HI); put(idx, 51, ey + 1, WHITE_HI)
            put(idx, 50, ey + 2, i_hi); put(idx, 51, ey + 2, WHITE_MID)
            put(idx, 46, my, m_dk); put(idx, 47, my, WHITE_HI); put(idx, 48, my, WHITE_HI); put(idx, 49, my, m_dk)
            put(idx, 47, my + 1, MOUTH_IN); put(idx, 48, my + 1, MOUTH_IN)

        elif idx == 5:  # Malandro (asymmetric brow, half-lidded eyes, cheeky smirk)
            put(idx, 43, ey - 2, INK); put(idx, 44, ey - 2, INK); put(idx, 45, ey - 1, INK); put(idx, 46, ey - 1, INK)
            put(idx, 49, ey - 1, INK); put(idx, 50, ey - 1, INK); put(idx, 51, ey - 1, INK)
            for x in (44, 45, 46): put(idx, x, ey, INK)
            for x in (50, 51): put(idx, x, ey, INK)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, i_mid); put(idx, 46, ey + 1, INK)
            put(idx, 50, ey + 1, i_mid); put(idx, 51, ey + 1, WHITE_HI)
            put(idx, 46, my, INK); put(idx, 47, my, INK); put(idx, 48, my, INK); put(idx, 49, my - 1, m_dk)

        elif idx == 6:  # Furioso (battle roar! V-brows, sharp eyes, roaring mouth)
            put(idx, 43, ey - 2, INK); put(idx, 44, ey - 1, INK); put(idx, 45, ey - 1, INK); put(idx, 46, ey, INK)
            put(idx, 49, ey, INK); put(idx, 50, ey - 1, INK); put(idx, 51, ey - 2, INK)
            put(idx, 44, ey, WHITE_HI); put(idx, 45, ey, INK)
            put(idx, 44, ey + 1, WHITE_HI); put(idx, 45, ey + 1, i_dk); put(idx, 46, ey + 1, WHITE_HI)
            put(idx, 50, ey, INK); put(idx, 51, ey, WHITE_HI)
            put(idx, 50, ey + 1, i_dk); put(idx, 51, ey + 1, WHITE_HI)
            # Battle shout
            put(idx, 44, my, m_dk); put(idx, 44, my + 1, m_dk)
            for x in (45, 46, 47, 48):
                put(idx, x, my, WHITE_HI)
                put(idx, x, my + 1, MOUTH_IN)
            put(idx, 49, my, m_dk); put(idx, 49, my + 1, m_dk)

        else:  # Sereno (calm arched closed eyes + soft gentle smile)
            for x in (43, 44, 45): put(idx, x, ey - 2, INK)
            for x in (49, 50, 51): put(idx, x, ey - 2, INK)
            put(idx, 43, ey + 1, INK); put(idx, 44, ey, INK); put(idx, 45, ey, INK); put(idx, 46, ey + 1, INK)
            put(idx, 49, ey + 1, INK); put(idx, 50, ey, INK); put(idx, 51, ey + 1, INK)
            put(idx, 46, my, m_dk); put(idx, 47, my, m_dk); put(idx, 48, my, m_dk)

    return sheet


# ---------------------------------------------------------------------------
# 3. Beards (10x1) — contoured onto 3/4-right jaw & lip curve
# ---------------------------------------------------------------------------
def build_beards_sheet(med):
    hy0 = med["topY"]   # 17
    ey = med["eyeY"]    # 23
    my = med["mouthY"]  # 28
    cy = med["chinY"]   # 31
    sheet = Image.new("RGBA", (CELL * 10, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    def pi(idx, x, y):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = INK

    # 0: Por Fazer (textured stubble wrapping jaw)
    for x, y, t in [
        (41, my, 2), (42, my + 1, 2), (43, my + 2, 3), (44, my + 2, 2), (45, my + 3, 2),
        (46, my + 2, 3), (47, my + 3, 2), (48, my + 2, 2), (49, my + 3, 3), (50, my + 2, 2),
        (51, my + 1, 2), (45, my - 1, 2), (47, my - 1, 3), (49, my - 1, 2),
    ]:
        p(0, x, y, t)

    # 1: Bigode Fino (sleek upper-lip mustache)
    for x, t in [(44, 2), (45, 1), (46, 0), (47, 0), (48, 0), (49, 1), (50, 2), (51, 2)]:
        p(1, x, my - 1, t)
    p(1, 43, my, 2); p(1, 51, my, 2)

    # 2: Bigode Curvado (grand Roger/Whitebeard style crescent!)
    for x, t in [(43, 2), (44, 1), (45, 1), (46, 0), (47, 0), (48, 0), (49, 1), (50, 1), (51, 2)]:
        p(2, x, my - 1, t)
    for x, t in [(44, 2), (45, 2), (46, 1), (47, 1), (48, 1), (49, 2), (50, 2)]:
        p(2, x, my, t if x in (44, 50) else 1)
    p(2, 42, my - 2, 1); p(2, 41, my - 2, 0); p(2, 43, my - 2, 2)
    p(2, 52, my - 2, 1); p(2, 53, my - 2, 0)

    # 3: Cavanhaque (goatee + soul patch)
    for x in (46, 47, 48, 49):
        p(3, x, my + 1, 1 if x >= 47 else 2)
        p(3, x, my + 2, 0 if x == 48 else 2)
    for x in (46, 47, 48):
        p(3, x, cy, 1 if x == 47 else 2)
    p(3, 47, cy + 1, 3)

    # 4: Barba no Queixo (connected jawline strap from ears to chin)
    for x, y, t in [
        (40, my - 2, 2), (40, my - 1, 2), (41, my - 1, 1), (41, my, 2), (41, my + 1, 2),
        (42, my + 1, 2), (42, my + 2, 2), (43, my + 2, 2), (44, my + 2, 1), (45, my + 2, 1),
        (46, my + 2, 0), (47, my + 2, 0), (48, my + 2, 0), (49, my + 2, 1), (50, my + 2, 1),
        (51, my + 1, 2), (51, my, 2), (52, my - 1, 2), (52, my - 2, 2),
        (45, cy, 2), (46, cy, 1), (47, cy, 1), (48, cy, 1), (49, cy, 2),
    ]:
        p(4, x, y, t)

    # 5: Barba Pirata (full beard with open mouth & sideburns)
    for x in range(44, 52):
        p(5, x, my - 1, 0 if 46 <= x <= 48 else 1)
    for y in range(ey + 2, my + 2):
        p(5, 40, y, 2); p(5, 41, y, 1)
        if y >= my - 1:
            p(5, 52, y, 2)
    for dy in range(1, 7):
        y = my + dy
        lx = 41 if dy <= 2 else (42 if dy <= 3 else (43 if dy == 4 else (44 if dy == 5 else 46)))
        rx = 52 if dy <= 1 else (51 if dy <= 3 else (50 if dy == 4 else (49 if dy == 5 else 48)))
        for x in range(lx, rx + 1):
            if dy == 6:
                tone = 3
            elif x <= lx + 1:
                tone = 2
            elif x >= 47 and dy <= 3:
                tone = 0
            else:
                tone = 1
            if dy in (3, 5) and x in (45, 48):
                pi(5, x, y)
            else:
                p(5, x, y, tone)

    # 6: Barba de Marinheiro (neat trimmed boxed beard)
    for y in range(my - 2, my + 2):
        p(6, 41, y, 2); p(6, 51, y, 1)
    for dy in range(1, 5):
        y = my + dy
        lx = 42 if dy <= 2 else 43
        rx = 51 if dy <= 2 else 50
        for x in range(lx, rx + 1):
            tone = 0 if (dy == 1 and x >= 46) else (1 if dy <= 2 else 2)
            p(6, x, y, tone)

    # 7: Costeletas (thick heroic sideburns framing jaw)
    for y in range(ey, my + 2):
        p(7, 40, y, 3 if y == my + 1 else 2)
        p(7, 41, y, 1 if y <= my - 1 else 2)
        if y in (my - 1, my):
            p(7, 42, y, 1)
    for y in range(ey + 1, my + 1):
        p(7, 52, y, 2)

    # 8: Trançada Dupla (mustache + twin hanging braids with gold bands!)
    for x in range(44, 52):
        p(8, x, my - 1, 0 if 46 <= x <= 48 else 1)
    for x in range(43, 51):
        p(8, x, my + 1, 1 if x >= 46 else 2)
    for dy in range(2, 9):
        y = my + dy
        # Left braid
        t_l = 0 if dy % 2 == 0 else 2
        if dy == 7:
            px[8 * CELL + 44, y] = GOLD_MID; px[8 * CELL + 45, y] = GOLD_HI
            px[8 * CELL + 49, y] = GOLD_MID; px[8 * CELL + 50, y] = GOLD_HI
        else:
            p(8, 44, y, t_l); p(8, 45, y, 2 if t_l == 0 else 1)
            p(8, 49, y, t_l); p(8, 50, y, 2 if t_l == 0 else 1)

    # 9: Barba Real (majestic pointed king beard + full mustache)
    for x in range(43, 52):
        p(9, x, my - 1, 0 if 46 <= x <= 48 else 1)
    for y in range(ey + 2, my + 2):
        p(9, 40, y, 2); p(9, 41, y, 1)
    for dy in range(1, 9):
        y = my + dy
        shrink = max(0, dy - 3)
        lx = 42 + min(4, shrink)
        rx = 51 - min(3, shrink)
        for x in range(lx, rx + 1):
            if dy >= 7 and x == (lx + rx) // 2:
                tone = 0
            elif x <= lx:
                tone = 3 if dy >= 4 else 2
            elif dy <= 3 and x >= 47:
                tone = 0
            else:
                tone = 1
            if dy in (3, 5) and x in (45, 48):
                pi(9, x, y)
            else:
                p(9, x, y, tone)

    return sheet


# ---------------------------------------------------------------------------
# 4. Accessories (12x1) — strictly aligned to eyeY=23, mouthY=28, left ear=39
# ---------------------------------------------------------------------------
def build_accessories_sheet(med):
    hy0 = med["topY"]   # 17
    ey = med["eyeY"]    # 23
    my = med["mouthY"]  # 28
    sheet = Image.new("RGBA", (CELL * 12, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    # 0: Cicatriz Bochecha (Luffy-style curved stitches below near eye)
    for x, y, c in [
        (43, ey + 3, SCAR_HI), (44, ey + 3, SCAR_HI), (45, ey + 3, SCAR_HI), (46, ey + 3, SCAR_DK),
        (44, ey + 4, SCAR_DK), (45, ey + 4, SCAR_DK),
    ]:
        p(0, x, y, c)

    # 1: Cicatriz no Olho (Zoro-style vertical slash across near eye)
    for dy in range(-3, 5):
        p(1, 45, ey + dy, SCAR_HI if dy % 2 == 0 else SCAR_DK)
    p(1, 44, ey - 2, SCAR_DK)

    # 2: Tapa-Olho (curved patch covering near eye + diagonal strap toward forehead/ear)
    for x, y in [(40, ey - 1), (41, ey), (42, ey), (43, ey), (47, ey - 1), (48, ey - 2), (49, ey - 2), (50, ey - 3), (51, ey - 3)]:
        p(2, x, y, INK)
    for y in (ey, ey + 1, ey + 2):
        for x in (44, 45, 46):
            if y == ey + 2 and x in (44, 46):
                continue
            p(2, x, y, DARK_HI if (x == 46 and y == ey) else (DARK_MID if y <= ey + 1 else DARK_SH))

    # 3: Óculos Redondos (crisp gold rims + sky glint on both eyes!)
    for x in (40, 41, 42): p(3, x, ey, GOLD_SH)
    # Near lens (x=43..47, y=ey-1..ey+2)
    for x in (44, 45, 46): p(3, x, ey - 1, GOLD_HI); p(3, x, ey + 2, GOLD_SH)
    for y in (ey, ey + 1): p(3, 43, y, GOLD_MID); p(3, 47, y, GOLD_MID)
    p(3, 44, ey, GLASS_HI); p(3, 45, ey, GLASS_MID); p(3, 46, ey, GLASS_MID)
    p(3, 44, ey + 1, GLASS_MID); p(3, 45, ey + 1, GLASS_SH); p(3, 46, ey + 1, GLASS_SH)
    p(3, 48, ey, GOLD_HI)  # bridge
    # Far lens (x=49..52)
    for x in (50, 51): p(3, x, ey - 1, GOLD_HI); p(3, x, ey + 2, GOLD_SH)
    for y in (ey, ey + 1): p(3, 49, y, GOLD_MID); p(3, 52, y, GOLD_MID)
    p(3, 50, ey, GLASS_HI); p(3, 51, ey, GLASS_MID)
    p(3, 50, ey + 1, GLASS_MID); p(3, 51, ey + 1, GLASS_SH)

    # 4: Brinco de Argola (gold hoop on left earlobe x=39, y=26..29)
    p(4, 39, hy0 + 9, GOLD_HI); p(4, 38, hy0 + 10, GOLD_HI); p(4, 38, hy0 + 11, GOLD_MID)
    p(4, 39, hy0 + 12, GOLD_SH); p(4, 40, hy0 + 11, GOLD_MID)

    # 5: Curativo no Nariz (classic anime cross-bridge bandage)
    for x in (46, 47, 48, 49):
        p(5, x, ey + 2, WHITE_HI if x in (47, 48) else WHITE_MID)
    for x in (47, 48):
        p(5, x, ey + 3, WHITE_SH)

    # 6: Óculos Escuros de Almirante (cool sleek angled shades + diagonal glint)
    for x in (40, 41, 42): p(6, x, ey, INK)
    for x in (43, 44, 45, 46, 47): p(6, x, ey, DARK_HI if x == 44 else INK)
    for x in (43, 44, 45, 46, 47): p(6, x, ey + 1, WHITE_HI if x == 44 else DARK_MID)
    for x in (44, 45, 46): p(6, x, ey + 2, DARK_SH)
    p(6, 48, ey, INK)
    for x in (49, 50, 51, 52): p(6, x, ey, WHITE_HI if x == 50 else INK)
    for x in (49, 50, 51, 52): p(6, x, ey + 1, DARK_MID if x != 51 else DARK_HI)
    for x in (50, 51): p(6, x, ey + 2, DARK_SH)

    # 7: Óculos de Atirador (Usopp-style brass forehead goggles curving 3/4-right!)
    for x in range(40, 53):
        p(7, x, hy0 + 3, LEATHER_SH if x <= 42 else LEATHER_MID)
    # Near lens (x=42..46, y=hy0+1..hy0+4)
    for x in (43, 44, 45): p(7, x, hy0 + 1, GOLD_HI); p(7, x, hy0 + 4, GOLD_SH)
    for y in (hy0 + 2, hy0 + 3): p(7, 42, y, GOLD_MID); p(7, 46, y, GOLD_MID)
    p(7, 43, hy0 + 2, GLASS_HI); p(7, 44, hy0 + 2, GLASS_HI); p(7, 45, hy0 + 2, GLASS_MID)
    p(7, 43, hy0 + 3, GLASS_MID); p(7, 44, hy0 + 3, GLASS_SH); p(7, 45, hy0 + 3, GLASS_SH)
    p(7, 47, hy0 + 2, LEATHER_DK)
    # Far lens (x=48..51, foreshortened!)
    for x in (49, 50): p(7, x, hy0 + 1, GOLD_HI); p(7, x, hy0 + 4, GOLD_SH)
    for y in (hy0 + 2, hy0 + 3): p(7, 48, y, GOLD_MID); p(7, 51, y, GOLD_MID)
    p(7, 49, hy0 + 2, GLASS_HI); p(7, 50, hy0 + 2, GLASS_MID)
    p(7, 49, hy0 + 3, GLASS_MID); p(7, 50, hy0 + 3, GLASS_SH)

    # 8: Máscara de Bandido (swappable SECONDARY_RAMP cloth scarf mask over lower face)
    for dy in range(-2, 6):
        y = my + dy
        lx = 40 if dy <= 1 else (41 if dy == 2 else (42 if dy == 3 else (43 if dy == 4 else 45)))
        rx = 52 if dy <= 1 else (51 if dy == 2 else (50 if dy == 3 else (49 if dy == 4 else 48)))
        for x in range(lx, rx + 1):
            nx = (x - lx) / max(1, rx - lx)
            ny = (dy + 2) / 7.0
            fold = -0.22 if dy in (0, 3) else (0.14 if dy == -1 else 0.0)
            p(8, x, y, shade_ramp_3d(SECONDARY_RAMP, nx, ny, fold=fold))

    # 9: Monóculo Dourado + corrente fina
    for x in (44, 45, 46): p(9, x, ey - 1, GOLD_HI); p(9, x, ey + 2, GOLD_SH)
    for y in (ey, ey + 1): p(9, 43, y, GOLD_MID); p(9, 47, y, GOLD_MID)
    p(9, 44, ey, GLASS_HI); p(9, 45, ey, GLASS_MID); p(9, 46, ey, GLASS_MID)
    p(9, 44, ey + 1, GLASS_MID); p(9, 45, ey + 1, GLASS_SH); p(9, 46, ey + 1, GLASS_SH)
    for cx, cy in [(42, ey + 2), (41, ey + 3), (41, ey + 4), (40, ey + 5), (40, ey + 6)]:
        p(9, cx, cy, GOLD_SH if cy % 2 else GOLD_MID)

    # 10: Charuto Clássico + brasa + fumaça
    p(10, 49, my, LEATHER_SH); p(10, 50, my, LEATHER_MID); p(10, 51, my, LEATHER_HI); p(10, 52, my, WHITE_MID); p(10, 53, my, EMBER)
    p(10, 54, my - 1, SMOKE_MID); p(10, 54, my - 2, SMOKE_HI); p(10, 55, my - 3, SMOKE_HI); p(10, 54, my - 4, SMOKE_MID)

    # 11: Brincos Triplos (Zoro-style 3 hanging gold tear drops)
    for dy, c in [(7, GOLD_HI), (9, GOLD_MID), (11, GOLD_HI)]:
        p(11, 39, hy0 + dy, c)
        p(11, 38, hy0 + dy + 1, GOLD_SH)

    return sheet


# ---------------------------------------------------------------------------
# 5. Hairs (14x2) — hand-crafted shaded 3/4-right anime hairstyles!
# ---------------------------------------------------------------------------
def build_hairs_sheet(med):
    hy0 = med["topY"]   # 17
    sheet = Image.new("RGBA", (CELL * 14, CELL * 2), (0, 0, 0, 0))
    px = sheet.load()

    def pf(col, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[col * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    def pfi(col, x, y):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[col * CELL + x, y] = INK

    def pb(col, x, y, tone=2):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[col * CELL + x, CELL + y] = rgba(PRIMARY_RAMP[tone])

    def fill_ellipse(col, layer, cx, cy, rx, ry, bias=0.0):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                d = ((x - cx) / max(0.5, rx)) ** 2 + ((y - cy) / max(0.5, ry)) ** 2
                if d <= 1.0:
                    nx = (x - (cx - rx)) / max(1.0, 2 * rx)
                    ny = (y - (cy - ry)) / max(1.0, 2 * ry)
                    t = clamp01(nx) * 0.44 + (1.0 - clamp01(ny)) * 0.48 + bias
                    tone = 0 if t >= 0.72 else (1 if t >= 0.42 else (2 if t >= 0.20 else 3))
                    if layer == "front":
                        pf(col, x, y, tone)
                    else:
                        pb(col, x, y, min(3, tone + 1))

    def draw_crown_cap(col, y_bot=hy0 + 4, thickness=2, left_ear_cover=True):
        """Guaranteed snug continuous scalp wrap matching the exact 14x15 head."""
        for dy in range(-thickness, y_bot - hy0 + 1):
            y = hy0 + dy
            if dy < 0:
                x0 = 42 - max(0, thickness + dy)
                x1 = 51 + max(0, thickness + dy)
                if dy == -thickness:
                    x0 += 1; x1 -= 1
            else:
                x0, x1 = HEAD_SPANS[min(14, dy)]
                x0 -= 1
                x1 += 0 if dy <= 3 else 0
            for x in range(x0, x1 + 1):
                nx = (x - x0) / max(1, x1 - x0)
                ny = (dy + thickness) / max(1, (y_bot - hy0) + thickness)
                # Shiny anime hair halo across upper-right crown
                if dy in (-1, 0, 1) and 0.42 <= nx <= 0.80:
                    tone = 0
                elif nx < 0.24 or ny > 0.82:
                    tone = 2 if nx > 0.10 else 3
                else:
                    tone = 1
                pf(col, x, y, tone)
        if left_ear_cover:
            for dy in range(2, 8):
                y = hy0 + dy
                pb(col, 38, y, 3)
                pb(col, 39, y, 2)
                pf(col, 40, y, 2 if dy <= 5 else 3)

    def draw_spike(col, layer, bx, by, tx, ty, base_w=2.0, tone_tip=0):
        steps = max(abs(tx - bx), abs(ty - by), 1)
        for i in range(steps + 1):
            f = i / steps
            cx = bx + (tx - bx) * f
            cy = by + (ty - by) * f
            hw = base_w * (1.0 - f * 0.82)
            for ox in range(-int(hw) - 1, int(hw) + 2):
                for oy in range(-int(hw) - 1, int(hw) + 2):
                    if ox * ox + oy * oy <= max(0.35, hw * hw):
                        t = tone_tip if f >= 0.65 else (1 if f >= 0.30 else 2)
                        if layer == "front":
                            pf(col, round(cx + ox), round(cy + oy), t)
                        else:
                            pb(col, round(cx + ox), round(cy + oy), min(3, t + 1))

    # --- 0: Espetado (classic spiky shonen hair) ---
    draw_crown_cap(0, hy0 + 3, thickness=3)
    for bx, by, tx, ty, bw in [
        (41, hy0 + 1, 35, hy0 - 2, 2.2), (43, hy0 - 1, 39, hy0 - 6, 2.4),
        (46, hy0 - 1, 45, hy0 - 7, 2.6), (49, hy0 - 1, 52, hy0 - 7, 2.5),
        (51, hy0,     56, hy0 - 4, 2.3), (52, hy0 + 2, 57, hy0 + 1, 1.8),
        (40, hy0 + 4, 36, hy0 + 4, 1.8),
    ]:
        draw_spike(0, "front", bx, by, tx, ty, bw, 0)
    # Framed bangs leaving eyes completely clear (y<=ey-1=22)
    for x, d in [(42, 5), (43, 4), (45, 4), (47, 5), (48, 4), (50, 4), (52, 5)]:
        for dy in range(3, d):
            pf(0, x, hy0 + dy, 1 if dy == 3 else 2)
    pfi(0, 46, hy0 + 2); pfi(0, 49, hy0 + 2)

    # --- 1: Raspado (clean buzz cut hugging cranium) ---
    draw_crown_cap(1, hy0 + 2, thickness=1, left_ear_cover=False)
    for dy in (3, 4):
        pf(1, 40, hy0 + dy, 2); pf(1, 41, hy0 + dy, 2)
    pf(1, 40, hy0 + 5, 3)

    # --- 2: Bagunçado (Luffy-inspired messy tufts & framing bangs!) ---
    draw_crown_cap(2, hy0 + 3, thickness=2)
    for bx, by, tx, ty, bw in [
        (40, hy0 + 2, 36, hy0 + 2, 2.0), (41, hy0, hy0 - 18 + 37, hy0 - 4, 2.2),
        (44, hy0 - 1, 42, hy0 - 5, 2.4), (47, hy0 - 1, 48, hy0 - 5, 2.4),
        (50, hy0, 54, hy0 - 3, 2.3), (52, hy0 + 2, 56, hy0 + 2, 1.7),
        (39, hy0 + 5, 36, hy0 + 7, 1.8), (39, hy0 + 7, 37, hy0 + 10, 1.6),
    ]:
        draw_spike(2, "front", bx, by, tx, ty, bw, 0)
    # Soft back nape hair
    for y in range(hy0 + 4, hy0 + 13):
        for x in range(36, 41):
            if y >= hy0 + 10 and x == 36: continue
            pb(2, x, y, 3 if x <= 37 else 2)
    # Messy forehead locks down to y=21..22
    for x, d in [(41, 6), (42, 5), (44, 5), (46, 4), (48, 5), (50, 4), (52, 5)]:
        for dy in range(3, d):
            pf(2, x, hy0 + dy, 1 if dy < d - 1 else 2)
    pfi(2, 43, hy0 + 3); pfi(2, 47, hy0 + 3)

    # --- 3: Franja Lateral (Sanji-inspired swept side bangs) ---
    draw_crown_cap(3, hy0 + 3, thickness=2)
    for x in range(41, 53):
        pf(3, x, hy0 + 3, 0 if 45 <= x <= 49 else 1)
    for dx, dy_end in [(41, 8), (42, 7), (43, 6), (44, 6), (45, 5), (46, 5), (47, 5), (48, 4)]:
        for dy in range(3, dy_end):
            pf(3, dx, hy0 + dy, 0 if (dx in (45, 46) and dy == 3) else (1 if dy < dy_end - 1 else 2))
    draw_spike(3, "front", 51, hy0 + 1, 55, hy0 + 1, 1.6, 0)
    for y in range(hy0 + 4, hy0 + 11):
        pb(3, 38, y, 3); pb(3, 39, y, 2)

    # --- 4: Topete (bold rockabilly/Franky-lite pompadour curving forward-right) ---
    draw_crown_cap(4, hy0 + 2, thickness=2)
    fill_ellipse(4, "front", 49, hy0 - 2, 6.2, 3.6, bias=0.14)
    draw_spike(4, "front", 50, hy0 - 3, 57, hy0 - 2, 2.8, 0)
    # Crisp lower wave shadow
    for x in range(43, 54):
        pf(4, x, hy0 + 1, 2 if x <= 46 else 1)
        pf(4, x, hy0 + 2, 3)

    # --- 5: Moicano (bold tall punk mohawk with shaved sides) ---
    # Shaved side shadow cap
    for dy in range(0, 6):
        x0, x1 = HEAD_SPANS[dy]
        for x in range(x0, x0 + 3):
            if dy >= 2: pf(5, x, hy0 + dy, 3)
    for bx, by, tx, ty, bw in [
        (43, hy0 + 3, 39, hy0 - 2, 2.0),
        (45, hy0 + 1, 43, hy0 - 6, 2.4),
        (47, hy0,     47, hy0 - 8, 2.6),
        (49, hy0,     52, hy0 - 7, 2.4),
        (51, hy0 + 1, 55, hy0 - 4, 2.0),
    ]:
        draw_spike(5, "front", bx, by, tx, ty, bw, 0)
    for x in range(44, 52):
        pf(5, x, hy0 + 1, 1 if x >= 47 else 2)
        pf(5, x, hy0 + 2, 2)

    # --- 6: Dreadlocks (flowing dread cords draping back & sides) ---
    draw_crown_cap(6, hy0 + 3, thickness=2)
    dread_paths = [
        (39, hy0 + 2, 33, hy0 + 16), (40, hy0 + 3, 35, hy0 + 18),
        (41, hy0 + 3, 37, hy0 + 19), (42, hy0 + 3, 39, hy0 + 18),
        (46, hy0 + 1, 40, hy0 + 16), (51, hy0 + 2, 54, hy0 + 11),
    ]
    for i, (bx, by, tx, ty) in enumerate(dread_paths):
        steps = max(abs(tx - bx), abs(ty - by))
        for s in range(steps + 1):
            f = s / steps
            dx = round(bx + (tx - bx) * f + math.sin(f * 8 + i) * 0.8)
            dy = round(by + (ty - by) * f)
            t = 3 if s % 3 == 0 else (1 if i >= 4 else 2)
            if i == 5 and dy <= hy0 + 10:
                pf(6, dx, dy, t); pf(6, dx + 1, dy, min(3, t + 1))
            else:
                pb(6, dx, dy, t); pb(6, dx + 1, dy, min(3, t + 1))
    # Front dread beads framing brow
    for x in (41, 43, 45, 48, 50, 52):
        pf(6, x, hy0 + 3, 1 if x % 2 == 0 else 2)
        pf(6, x, hy0 + 4, 2)

    # --- 7: Black Power (voluminous sculpted afro with curly perimeter bumps!) ---
    fill_ellipse(7, "front", 46, hy0 + 0, 9.6, 8.8, bias=0.06)
    fill_ellipse(7, "back",  46, hy0 + 3, 9.4, 8.4, bias=-0.08)
    for cx_b, cy_b, r_b in [
        (38, hy0 - 2, 3.0), (41, hy0 - 6, 3.0), (46, hy0 - 7, 3.2), (51, hy0 - 6, 3.0),
        (54, hy0 - 2, 2.8), (37, hy0 + 3, 2.6), (55, hy0 + 2, 2.2),
    ]:
        fill_ellipse(7, "front", cx_b, cy_b, r_b, r_b * 0.9, bias=0.10 if cy_b < hy0 else -0.06)
    # Clear face cutout strictly inside head brow line so eyes & face shine cleanly!
    for dy in range(4, 15):
        y = hy0 + dy
        x0, x1 = HEAD_SPANS[dy]
        for x in range(x0 + 1 if dy <= 6 else x0, x1 + 1):
            px[7 * CELL + x, y] = (0, 0, 0, 0)
    # Curved highlight texture puffs
    for hx_o, hy_o in [(44, hy0 - 6), (48, hy0 - 6), (52, hy0 - 3), (41, hy0 - 3), (47, hy0 - 2)]:
        pf(7, hx_o, hy_o, 0); pf(7, hx_o + 1, hy_o, 0)

    # --- 8: Médio em Camadas (sleek layered anime bob/shoulder length) ---
    draw_crown_cap(8, hy0 + 4, thickness=2)
    # Layered rear drape
    for y in range(hy0 + 4, hy0 + 16):
        w_add = min(4, (y - (hy0 + 4)) // 2)
        for x in range(36 - w_add // 2, 42):
            pb(8, x, y, 3 if x <= 37 else 2)
        if y <= hy0 + 13:
            pb(8, 52, y, 2); pb(8, 53, y, 3)
    # Layered cheek strands
    for dy in range(4, 12):
        pf(8, 39, hy0 + dy, 2 if dy <= 8 else 3)
        pf(8, 40, hy0 + dy, 1 if dy <= 7 else 2)
        if dy <= 8:
            pf(8, 53, hy0 + dy, 2)
    # Soft curtain bangs
    for x, d in [(42, 5), (43, 5), (45, 4), (47, 5), (49, 4), (51, 5)]:
        for dy in range(3, d): pf(8, x, hy0 + dy, 1)

    # --- 9: Longo Solto (flowing waist-length hair behind back!) ---
    draw_crown_cap(9, hy0 + 4, thickness=2)
    for y in range(hy0 + 3, hy0 + 30):
        t = (y - (hy0 + 3)) / 27.0
        lx = round(38 - t * 5.0)
        rx = round(53 + t * 2.0)
        for x in range(lx, rx + 1):
            if y >= hy0 + 27 and (x + y) % 3 == 0:
                continue
            nx = (x - lx) / max(1, rx - lx)
            tone = 0 if (0.58 <= nx <= 0.78 and t < 0.45) else (1 if nx >= 0.40 else (2 if nx >= 0.18 else 3))
            if (x - lx) % 4 == 0 and y >= hy0 + 12:
                tone = min(3, tone + 1)
            pb(9, x, y, tone)
    for dy in range(4, 14):
        pf(9, 39, hy0 + dy, 2); pf(9, 40, hy0 + dy, 1 if dy < 10 else 2)
        if dy <= 11: pf(9, 53, hy0 + dy, 2)
    for x, d in [(42, 5), (44, 4), (46, 4), (48, 5), (50, 4), (52, 5)]:
        for dy in range(3, d): pf(9, x, hy0 + dy, 1)

    # --- 10: Rabo de Cavalo (swept high ponytail cascading viewer-left) ---
    draw_crown_cap(10, hy0 + 3, thickness=2)
    # Hair tie band
    for tx, ty in [(38, hy0 + 1), (39, hy0 + 1), (38, hy0 + 2)]:
        px[10 * CELL + tx, ty] = GOLD_HI if ty == hy0 + 1 else GOLD_SH
    # Sweeping ponytail arc behind shoulder
    for s in range(22):
        f = s / 21.0
        cx = 37 - math.sin(f * 1.4) * 5.5
        cy = hy0 + 1 + f * 20
        hw = 2.6 - abs(f - 0.35) * 1.8
        for ox in range(-int(hw) - 1, int(hw) + 2):
            x = round(cx + ox)
            y = round(cy)
            if abs(ox) <= hw:
                tone = 0 if (ox >= 0 and f < 0.45) else (1 if ox >= -0.5 else (2 if ox >= -1.5 else 3))
                pb(10, x, y, tone)
    for x, d in [(42, 5), (44, 4), (46, 4), (49, 4), (51, 5)]:
        for dy in range(3, d): pf(10, x, hy0 + dy, 1)

    # --- 11: Coque Samurai (crisp Wano chonmage topknot + gold tie!) ---
    draw_crown_cap(11, hy0 + 3, thickness=1)
    # Pulled-back sideburns framing ear
    for dy in range(3, 10):
        pf(11, 40, hy0 + dy, 2 if dy <= 6 else 3)
        pb(11, 39, hy0 + dy, 3)
    pf(11, 53, hy0 + 4, 2)
    # Gold knot tie right on crown
    for x, c in [(45, GOLD_SH), (46, GOLD_MID), (47, GOLD_HI), (48, GOLD_MID)]:
        px[11 * CELL + x, hy0 - 2] = c
    # Swept curved chonmage bun & forward-pointing tail
    fill_ellipse(11, "front", 46, hy0 - 4, 3.0, 2.2, bias=0.12)
    draw_spike(11, "front", 47, hy0 - 5, 51, hy0 - 4, 1.5, 0)

    # --- 12: Longo Ondulado (lush wavy flowing mane) ---
    draw_crown_cap(12, hy0 + 4, thickness=2)
    for y in range(hy0 + 3, hy0 + 31):
        t = (y - (hy0 + 3)) / 28.0
        wave = math.sin(y * 0.65) * 1.8
        lx = round(37 - t * 5.0 + wave)
        rx = round(54 + t * 2.0 + wave * 0.5)
        for x in range(lx, rx + 1):
            if y >= hy0 + 28 and (x + y) % 2 == 0:
                continue
            nx = (x - lx) / max(1, rx - lx)
            tone = 0 if (0.55 <= nx <= 0.78 and t < 0.5) else (1 if nx >= 0.36 else (2 if nx >= 0.16 else 3))
            if math.sin(y * 0.7 + x * 0.5) < -0.65:
                tone = min(3, tone + 1)
            pb(12, x, y, tone)
    for dy in range(4, 15):
        w = round(math.sin(dy * 0.7) * 0.8)
        pf(12, 39 + w, hy0 + dy, 2); pf(12, 40 + w, hy0 + dy, 1)
    for x, d in [(42, 5), (44, 5), (46, 4), (48, 5), (50, 4), (52, 5)]:
        for dy in range(3, d): pf(12, x, hy0 + dy, 1)

    # --- 13: Tranças Duplas (twin braided tails with gold bands) ---
    draw_crown_cap(13, hy0 + 3, thickness=2)
    for bx, layer_fn in [(39, pb), (52, pf)]:
        for s in range(20):
            y = hy0 + 4 + s
            wave = round(math.sin(s * 1.1) * 0.6)
            x = bx + wave + (-1 if bx == 39 else 0)
            if s in (15, 16):
                t_col = GOLD_HI if s == 15 else GOLD_SH
                if layer_fn is pb:
                    px[13 * CELL + x, CELL + y] = t_col
                    px[13 * CELL + x + 1, CELL + y] = t_col
                else:
                    px[13 * CELL + x, y] = t_col
                    px[13 * CELL + x + 1, y] = t_col
            else:
                layer_fn(13, x, y, 0 if s % 2 == 0 else 2)
                layer_fn(13, x + 1, y, 2 if s % 2 == 0 else 1)
    for x, d in [(42, 5), (44, 4), (46, 4), (48, 5), (50, 4), (52, 5)]:
        for dy in range(3, d): pf(13, x, hy0 + dy, 1)

    return sheet


# ---------------------------------------------------------------------------
# 6. Hats (14x1) — TRUE 3/4-right perspective seated snugly on 14x15 head!
#    Includes 1px subtle cast-shadow lip right under front brim (y=hy0+4..5).
# ---------------------------------------------------------------------------
def build_hats_sheet(med):
    hy0 = med["topY"]   # 17
    sheet = Image.new("RGBA", (CELL * 14, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(col, x, y, c):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[col * CELL + x, y] = c

    def crown_dome(col, y_top, y_rim, pad_l=1, pad_r=1, color_fn=None):
        """Draws a rounded 3/4-right dome tilted gently upward toward viewer-right."""
        h = max(1, y_rim - y_top)
        for y in range(y_top, y_rim + 1):
            t = (y - y_top) / h
            # Slight dome rounding at top
            shrink = round((1.0 - math.sqrt(max(0.0, 1.0 - (1.0 - t) ** 2))) * 3.2)
            # 3/4 shift: crown shifts slightly back-left at top, brim opens forward-right
            lx = 40 - pad_l + shrink - round(t * 0.5)
            rx = 53 + pad_r - shrink + round(t * 0.8)
            for x in range(lx, rx + 1):
                nx = (x - lx) / max(1, rx - lx)
                p(col, x, y, color_fn(x, y, nx, t))

    def rim_shadow(col, x0, x1, y):
        # Soft cast shadow strip seated across forehead under front brim
        for x in range(x0, x1 + 1):
            p(col, x, y, INK if (x == x0 or x == x1) else rgba(SKIN_RAMP[3]))

    # 0: Bandana Pirata (tied cloth hugging cranium + knot tails trailing viewer-left)
    crown_dome(0, hy0 - 1, hy0 + 3, pad_l=1, pad_r=1,
               color_fn=lambda x, y, nx, t: shade_fixed_3(DARK_HI, DARK_MID, DARK_SH, nx, t, -0.05) if (x + y) % 5 else DARK_HI)
    for x in range(39, 54):
        p(0, x, hy0 + 3, RED_HI if x >= 47 else (RED_MID if x >= 42 else RED_SH))
        p(0, x, hy0 + 4, INK if x % 4 == 0 else RED_SH)
    # Tied cloth tails fluttering left
    for dx, dy, c in [
        (-1, 3, RED_MID), (-2, 2, RED_HI), (-3, 2, RED_MID), (-4, 3, RED_SH), (-5, 4, RED_SH),
        (-2, 4, RED_MID), (-3, 5, RED_SH), (-4, 6, RED_SH),
    ]:
        p(0, 39 + dx, hy0 + dy, c)

    # 1: Boné Simples (classic baseball cap facing 3/4-right, brim sweeping forward!)
    crown_dome(1, hy0 - 2, hy0 + 3, pad_l=1, pad_r=0,
               color_fn=lambda x, y, nx, t: shade_fixed_3(WHITE_HI, WHITE_MID, WHITE_SH, nx, t) if nx < 0.35 or y <= hy0 else shade_fixed_3(NAVY_HI, NAVY_MID, NAVY_SH, nx, t))
    p(1, 46, hy0 - 2, NAVY_HI)  # top button
    # Curved 3/4 visor projecting forward-right (x=47..59, slight downward arc)
    for x in range(44, 60):
        vy = hy0 + 3 + (1 if x >= 53 else 0) + (1 if x >= 58 else 0)
        p(1, x, vy, NAVY_HI if 47 <= x <= 55 else NAVY_MID)
        p(1, x, vy + 1, NAVY_SH if x >= 47 else DARK_SH)
    for x in range(39, 45):
        p(1, x, hy0 + 3, NAVY_SH)

    # 2: Gorro de Marinheiro (knitted watch beanie angled slightly back-left)
    crown_dome(2, hy0 - 4, hy0 + 3, pad_l=2, pad_r=0,
               color_fn=lambda x, y, nx, t: shade_fixed_3(NAVY_HI, NAVY_MID, NAVY_SH, nx, t, -0.05 if x % 2 == 0 else 0.08))
    # Ribbed folded cuff hugging forehead
    for y in (hy0 + 2, hy0 + 3, hy0 + 4):
        for x in range(39, 54):
            p(2, x, y, NAVY_HI if (x % 2 == 0 and y == hy0 + 2) else (NAVY_MID if y <= hy0 + 3 else NAVY_SH))
    p(2, 42, hy0 - 4, NAVY_SH); p(2, 41, hy0 - 3, NAVY_MID)  # slouch tip

    # 3: Boina de Viajante (soft painter/pirate beret tilted 3/4-left)
    for y in range(hy0 - 3, hy0 + 3):
        t = (y - (hy0 - 3)) / 5.0
        lx = 36 + round(abs(t - 0.5) * 4)
        rx = 54 - round(abs(t - 0.4) * 3)
        for x in range(lx, rx + 1):
            nx = (x - lx) / max(1, rx - lx)
            p(3, x, y, shade_fixed_3(LEATHER_HI, LEATHER_MID, LEATHER_SH, nx, t))
    p(3, 44, hy0 - 4, LEATHER_HI); p(3, 45, hy0 - 4, LEATHER_MID)
    for x in range(39, 53):
        p(3, x, hy0 + 3, LEATHER_DK)

    # 4: Lenço Listrado (striped pirate kerchief + knot)
    crown_dome(4, hy0 - 1, hy0 + 3, pad_l=1, pad_r=1,
               color_fn=lambda x, y, nx, t: shade_fixed_3(RED_HI, RED_MID, RED_SH, nx, t) if ((x + y) // 2) % 2 == 0 else shade_fixed_3(WHITE_HI, WHITE_MID, WHITE_SH, nx, t))
    for x in range(39, 54):
        p(4, x, hy0 + 3, RED_SH if (x // 2) % 2 == 0 else WHITE_SH)
    for dx, dy, c in [(-1, 3, WHITE_MID), (-2, 2, RED_HI), (-3, 3, WHITE_MID), (-4, 4, RED_SH), (-2, 4, RED_MID), (-3, 5, WHITE_SH)]:
        p(4, 39 + dx, hy0 + dy, c)

    # 5: Chapéu de Palha (ICONIC Luffy-style Straw Hat in TRUE 3/4-right perspective!)
    # Dome rising softly above head
    crown_dome(5, hy0 - 4, hy0 + 2, pad_l=0, pad_r=0,
               color_fn=lambda x, y, nx, t: shade_fixed_4(STRAW_HI, STRAW_MID, STRAW_SH, STRAW_DK, nx, t, fold=0.10 if (x + y * 2) % 4 == 0 else -0.05))
    # Classic crimson ribbon band hugging crown
    for x in range(40, 54):
        p(5, x, hy0 + 1, RED_HI if x >= 47 else (RED_MID if x >= 43 else RED_SH))
        p(5, x, hy0 + 2, RED_SH if x >= 46 else RED_MID)
    # 3/4-right curved wide elliptical brim (sweeps higher on viewer-right, wraps down viewer-left!)
    for y_off, x0, x1 in [
        (1, 35, 40), (2, 33, 58), (3, 34, 61), (4, 37, 60), (5, 44, 57),
    ]:
        y = hy0 + y_off
        for x in range(x0, x1 + 1):
            if y_off == 1 and x >= 40: continue
            if y_off in (2, 3) and 40 <= x <= 53 and y_off == 2: continue
            nx = (x - x0) / max(1, x1 - x0)
            if y_off == 4 and 40 <= x <= 54:
                c = STRAW_SH if nx >= 0.45 else STRAW_DK  # underside rim shadow!
            elif y_off == 5:
                c = STRAW_DK
            else:
                c = shade_fixed_4(STRAW_HI, STRAW_MID, STRAW_SH, STRAW_DK, nx, y_off / 5.0, fold=0.08 if x % 3 == 0 else -0.05)
            p(5, x, y, c)
    # Inner dark hairline separating face from brim underside
    for x in range(41, 53):
        p(5, x, hy0 + 4, STRAW_DK)

    # 6: Tricórnio de Capitão (grand Roger/pirate 3-cornered hat tilted 3/4-right!)
    crown_dome(6, hy0 - 5, hy0 + 2, pad_l=1, pad_r=1,
               color_fn=lambda x, y, nx, t: shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, t))
    # Upturned front/side velvet wings with rich gold braid trim!
    for y in range(hy0 - 5, hy0 + 4):
        t = (y - (hy0 - 5)) / 8.0
        # Back-left wing flares steeply left
        lx = 33 + round(abs(t - 0.35) * 8)
        # Front-right prow sweeps sharply forward-right
        rx = 61 - round(abs(t - 0.45) * 9)
        for x in range(lx, rx + 1):
            is_edge = (x == lx or x == rx or y == hy0 - 5 or (y == hy0 + 3 and 41 <= x <= 53))
            nx = (x - lx) / max(1, rx - lx)
            if is_edge and y <= hy0 + 2:
                p(6, x, y, GOLD_HI if nx >= 0.5 else GOLD_MID)
            elif y == hy0 + 3 and 41 <= x <= 54:
                p(6, x, y, GOLD_SH)
            elif y >= hy0 - 1 or x <= lx + 2 or x >= rx - 2:
                p(6, x, y, shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, t, -0.08))
    # Gold Jolly emblem front-center-right
    for ex, ey_o, c in [(48, -2, GOLD_HI), (49, -2, GOLD_HI), (48, -1, GOLD_MID), (49, -1, GOLD_SH), (47, -1, GOLD_MID), (50, -1, GOLD_MID)]:
        p(6, ex, hy0 + ey_o, c)
    # Crimson plume feather tucked behind left wing
    for dx, dy, c in [(-1, -4, PLUME_HI), (-2, -5, PLUME_HI), (-3, -6, PLUME_MID), (-4, -5, PLUME_MID), (-4, -4, PLUME_SH)]:
        p(6, 39 + dx, hy0 + dy, c)

    # 7: Bicórnio de Almirante (regal wide-wing Sengoku/Admiral bicorn + gold crest)
    for y in range(hy0 - 6, hy0 + 4):
        t = (y - (hy0 - 6)) / 9.0
        lx = 32 + round(abs(t - 0.45) * 9)
        rx = 62 - round(abs(t - 0.45) * 9)
        for x in range(lx, rx + 1):
            nx = (x - lx) / max(1, rx - lx)
            is_trim = (y == hy0 - 6 or x <= lx + 1 or x >= rx - 1 or y == hy0 + 3)
            if y == hy0 + 3:
                p(7, x, y, GOLD_SH)
            elif is_trim and y <= hy0 + 1:
                p(7, x, y, GOLD_HI if nx >= 0.45 else GOLD_MID)
            elif y == hy0 - 5 and 40 <= x <= 55:
                p(7, x, y, GOLD_HI if nx >= 0.5 else GOLD_MID)
            else:
                p(7, x, y, shade_fixed_4(NAVY_HI, NAVY_MID, NAVY_SH, DARK_DK, nx, t))
    # Central Admiral gold anchor crest + white wings
    for dx, dy, c in [(0, -3, WHITE_HI), (1, -3, WHITE_HI), (-1, -2, GOLD_HI), (0, -2, GOLD_HI), (1, -2, GOLD_HI), (2, -2, GOLD_MID), (0, -1, GOLD_MID), (1, -1, GOLD_SH)]:
        p(7, 48 + dx, hy0 + dy, c)

    # 8: Chapéu Cowboy (Ace/Robin-style curved Stetson in 3/4-right!)
    crown_dome(8, hy0 - 5, hy0 + 2, pad_l=0, pad_r=0,
               color_fn=lambda x, y, nx, t: shade_fixed_4(LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DK, nx, t))
    # Pinched crown top indent
    for x in (45, 46, 47, 48):
        p(8, x, hy0 - 5, LEATHER_DK)
    # Hatband
    for x in range(40, 54):
        p(8, x, hy0 + 1, GOLD_HI if x == 48 else LEATHER_DK)
    # Sweeping upturned cowboy brim
    for y_off, x0, x1 in [(0, 34, 37), (1, 33, 39), (1, 55, 60), (2, 34, 61), (3, 36, 59)]:
        y = hy0 + y_off
        for x in range(x0, x1 + 1):
            if y_off == 2 and 40 <= x <= 53: continue
            nx = (x - x0) / max(1, x1 - x0)
            p(8, x, y, LEATHER_DK if (y_off == 3 and 40 <= x <= 54) else shade_fixed_4(LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DK, nx, y_off / 3.0))

    # 9: Cartola c/ Óculos (Sabo-style tall top hat + brass goggles!)
    for y in range(hy0 - 9, hy0 + 3):
        t = (y - (hy0 - 9)) / 11.0
        flare = 1 if y <= hy0 - 7 else 0
        lx = 41 - flare; rx = 52 + flare
        for x in range(lx, rx + 1):
            nx = (x - lx) / max(1, rx - lx)
            p(9, x, y, shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, t))
    # Brass band + blue goggles on front
    for x in range(41, 53):
        p(9, x, hy0, TEAL_HI if x >= 47 else TEAL_MID)
        p(9, x, hy0 + 1, TEAL_SH)
    for lx0 in (43, 48):
        p(9, lx0, hy0 - 1, GOLD_HI); p(9, lx0 + 1, hy0 - 1, GOLD_HI)
        p(9, lx0, hy0, GLASS_HI); p(9, lx0 + 1, hy0, GLASS_MID)
        p(9, lx0, hy0 + 1, GOLD_SH); p(9, lx0 + 1, hy0 + 1, GOLD_SH)
    # Crisp 3/4 oval brim
    for x in range(36, 58):
        p(9, x, hy0 + 2, DARK_HI if x >= 48 else DARK_MID)
        p(9, x, hy0 + 3, DARK_DK)

    # 10: Boné da Marinha (crisp white Marine recruit cap + navy brim!)
    crown_dome(10, hy0 - 3, hy0 + 3, pad_l=1, pad_r=1,
               color_fn=lambda x, y, nx, t: shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, t))
    # Little blue MARINE emblem stripe across front crown
    for x in (45, 46, 47, 48, 49, 50):
        p(10, x, hy0, NAVY_HI if x >= 48 else NAVY_MID)
    for x in range(40, 54):
        p(10, x, hy0 + 2, NAVY_MID)
    for x in range(43, 60):
        vy = hy0 + 3 + (1 if x >= 54 else 0)
        p(10, x, vy, NAVY_HI if x <= 55 else NAVY_MID)
        p(10, x, vy + 1, NAVY_SH)

    # 11: Quepe de Oficial (Akainu/Officer flat peaked white Marine cap + gold braid!)
    for y in range(hy0 - 4, hy0 + 3):
        t = (y - (hy0 - 4)) / 6.0
        lx = 38 if y <= hy0 - 1 else 40
        rx = 57 if y <= hy0 - 1 else 54
        if y == hy0 - 4: lx += 2; rx -= 1
        for x in range(lx, rx + 1):
            nx = (x - lx) / max(1, rx - lx)
            if y == hy0 + 1 or y == hy0 + 2:
                p(11, x, y, NAVY_HI if nx >= 0.55 else NAVY_SH)
            else:
                p(11, x, y, shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, t))
    # Gold seagull emblem + gold chin cord
    for ex, ey_o in [(47, -1), (48, -1), (49, -1), (48, -2)]:
        p(11, ex, hy0 + ey_o, GOLD_HI)
    for x in range(41, 54):
        p(11, x, hy0 + 2, GOLD_HI if x % 2 == 0 else GOLD_MID)
    # Glossy angled black officer visor projecting right
    for x in range(43, 60):
        vy = hy0 + 3 + (1 if x >= 53 else 0)
        p(11, x, vy, DARK_HI if 47 <= x <= 54 else DARK_MID)
        p(11, x, vy + 1, INK)

    # 12: Chapéu de Pele (Drum/Chopper/Ushanka cozy winter fur hat!)
    crown_dome(12, hy0 - 4, hy0 + 2, pad_l=1, pad_r=1,
               color_fn=lambda x, y, nx, t: shade_fixed_3(LEATHER_HI, LEATHER_MID, LEATHER_SH, nx, t))
    # Thick fluffy fur brim wrapping front & earflaps on left/right!
    for y in range(hy0, hy0 + 4):
        for x in range(38, 55):
            if y == hy0 and (x % 3 == 0): continue
            p(12, x, y, FUR_HI if (x + y) % 2 == 0 else (FUR_MID if y <= hy0 + 2 else FUR_SH))
    # Hanging winter ear flaps
    for y in range(hy0 + 4, hy0 + 11):
        p(12, 37, y, LEATHER_SH); p(12, 38, y, FUR_MID); p(12, 39, y, FUR_HI if y % 2 else FUR_SH)
        if y <= hy0 + 7:
            p(12, 54, y, FUR_SH)

    # 13: Elmo Kabuto de Wano (iconic armored samurai helmet + gold crescent kuwagata horns!)
    # Helmet dome + tiered neck guard (shikoro)
    crown_dome(13, hy0 - 3, hy0 + 3, pad_l=1, pad_r=1,
               color_fn=lambda x, y, nx, t: shade_fixed_4(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DK, nx, t))
    # Crimson lacquer band & neck guard flaps sweeping viewer-left
    for y in range(hy0 + 3, hy0 + 10):
        lx = 35 - (y - (hy0 + 3)) // 2
        rx = 41
        for x in range(lx, rx + 1):
            p(13, x, y, RED_HI if (y % 2 == 0 and x == rx) else (DARK_MID if y % 2 == 0 else RED_SH))
    for x in range(40, 55):
        p(13, x, hy0 + 2, GOLD_HI if x == 48 else RED_MID)
        p(13, x, hy0 + 3, DARK_DK)
    # Dramatic bold 2px-thick angled gold kuwagata crescent horns!
    for dx, dy, c in [
        (-1, -1, GOLD_MID), (-2, -2, GOLD_HI), (-2, -3, GOLD_HI), (-3, -3, GOLD_HI), (-3, -4, GOLD_HI),
        (-4, -4, GOLD_MID), (-4, -5, GOLD_HI), (-5, -6, GOLD_HI), (-4, -6, GOLD_HI), (-4, -7, GOLD_MID),
        (-3, -7, GOLD_MID), (0, -1, GOLD_HI), (0, -2, GOLD_HI), (1, -1, GOLD_MID), (1, -2, GOLD_HI),
        (2, -2, GOLD_HI), (2, -3, GOLD_HI), (3, -3, GOLD_HI), (3, -4, GOLD_HI), (4, -4, GOLD_HI),
        (4, -5, GOLD_HI), (5, -5, GOLD_HI), (5, -6, GOLD_HI), (6, -6, GOLD_MID), (6, -7, GOLD_HI),
        (5, -7, GOLD_MID),
    ]:
        p(13, 48 + dx, hy0 + dy, c)
    p(13, 48, hy0 - 3, RED_HI)  # jewel center
    p(13, 49, hy0 - 3, RED_SH)

    return sheet


# ---------------------------------------------------------------------------
# 7. Tops (12x3) — 3D shaded fabric, collars, lapels, natural cuffs (NO joint bars!)
# ---------------------------------------------------------------------------
def build_tops_sheet(body_anchors, body_parts):
    sheet = Image.new("RGBA", (CELL * 12, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        torso = parts["torso"]
        arms = parts["near_arm"] | parts["far_arm"]
        sh_y = anc["shoulderY"]
        wy = anc["waistY"]
        y_bot = wy - 1
        rcx = anc["chestCenterX"]
        hh = max(1, y_bot - sh_y)
        t_spans = row_spans(torso)
        a_spans = row_spans(torso | arms)

        def st(ti, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[ti * CELL + x, bi * CELL + y] = col

        for ti in range(12):
            for (x, y) in sorted(torso):
                tlx, trx = t_spans[y]
                tw = max(1, trx - tlx)
                nx = (x - tlx) / tw
                ny = (y - sh_y) / hh
                ry = y - sh_y
                is_hem = (y == y_bot)
                is_neck = (ry == 0 and abs(x - rcx) <= 2)
                fld = cloth_fold(x, y, rcx, 4.5, 0.14)

                if ti == 0:  # Regata neutra
                    if ry == 0 and (x <= tlx + 1 or x >= trx - 1): continue
                    if ry == 1 and abs(x - rcx) <= 2: continue
                    col = shade_ramp_3d(PRIMARY_RAMP, nx, ny, 0.04, fld)
                    if ry == 2 and abs(x - rcx) <= 2: col = rgba(PRIMARY_RAMP[3])
                    elif is_hem: col = rgba(PRIMARY_RAMP[3])
                    st(ti, x, y, col)

                elif ti == 1:  # Camisa aberta (Luffy-style open vest!)
                    if ry >= 1 and abs(x - rcx) <= 2: continue
                    if ry == 0 and abs(x - rcx) <= 3:
                        st(ti, x, y, shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.15))
                        continue
                    col = shade_ramp_3d(PRIMARY_RAMP, nx, ny, 0.02, fld)
                    if ry >= 1 and abs(x - rcx) == 3:
                        col = GOLD_HI if ry % 4 == 0 else rgba(SECONDARY_RAMP[1 if ry % 2 else 2])
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    st(ti, x, y, col)

                elif ti == 2:  # Camisa listrada naval
                    if is_neck:
                        st(ti, x, y, DARK_SH); continue
                    stripe_pri = ((ry // 2) % 2 == 0)
                    col = shade_ramp_3d(PRIMARY_RAMP if stripe_pri else SECONDARY_RAMP, nx, ny, 0.02, fld * 0.5)
                    if is_hem: col = DARK_SH
                    st(ti, x, y, col)

                elif ti == 3:  # Camisa básica manga curta (cola + botões + pregas)
                    col = shade_ramp_3d(PRIMARY_RAMP, nx, ny, 0.04, fld)
                    if ry == 0 and abs(x - rcx) <= 3:
                        col = shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.18)
                    elif ry == 1 and abs(x - rcx) <= 1:
                        col = rgba(PRIMARY_RAMP[3])
                    elif x == rcx and ry >= 3 and ry % 3 == 0:
                        col = GOLD_HI if ry == 3 else rgba(SECONDARY_RAMP[0])
                    elif x == rcx - 1 and ry >= 3:
                        col = rgba(PRIMARY_RAMP[3])
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    st(ti, x, y, col)

                elif ti == 4:  # Colete de couro pirata (fivelas douradas + sombra)
                    if ry <= 1 and abs(x - rcx) <= 2: continue
                    col = shade_fixed_4(LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DK, nx, ny, fold=fld)
                    if x == rcx and ry >= 2:
                        col = GOLD_HI if ry % 3 == 0 else LEATHER_DK
                    elif ry == 0 and abs(x - rcx) == 3:
                        col = LEATHER_HI
                    elif is_hem:
                        col = LEATHER_DK
                    st(ti, x, y, col)

                elif ti == 5:  # Uniforme Recruta da Marinha (branco + lenço azul-marinho)
                    col = shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, ny, fold=fld)
                    # Iconic sailor neckerchief V + hanging knot
                    if ry <= 3 and abs(x - rcx) <= max(1, 4 - ry):
                        col = NAVY_HI if (ry == 1 and x >= rcx) else (NAVY_MID if ry <= 2 else NAVY_SH)
                    elif 4 <= ry <= 6 and abs(x - rcx) <= 1:
                        col = NAVY_HI if x == rcx else NAVY_SH
                    elif is_hem:
                        col = NAVY_SH
                    st(ti, x, y, col)

                elif ti == 6:  # Camisa Oficial da Marinha (dragonas douradas + botões)
                    col = shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, ny, fold=fld)
                    if ry == 0:
                        col = GOLD_HI if (x <= tlx + 2 or x >= trx - 2) else NAVY_MID
                    elif ry == 1 and (x <= tlx + 2 or x >= trx - 2):
                        col = GOLD_MID
                    elif x in (rcx - 2, rcx + 2) and ry >= 3 and ry % 3 == 0:
                        col = GOLD_HI
                    elif x == rcx and ry >= 2:
                        col = NAVY_SH
                    elif is_hem:
                        col = NAVY_SH
                    st(ti, x, y, col)

                elif ti == 7:  # Kimono / Yukata de Wano (gola cruzada + obi contrastante!)
                    col = shade_ramp_3d(PRIMARY_RAMP, nx, ny, 0.02, fld)
                    diag = (x - rcx) - (ry - 2)
                    if ry <= 6 and abs(diag) <= 1:
                        col = shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.16)
                        if diag == 0 and ry >= 2: col = INK
                    elif ry <= 5 and x == rcx - 3 + ry:
                        col = shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.12)
                    elif y >= y_bot - 3:
                        col = shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.04)
                        if y == y_bot - 3 or is_hem: col = INK
                    st(ti, x, y, col)

                elif ti == 8:  # Terno Formal (lapelas, camisa branca, gravata vermelha!)
                    if ry <= 6 and abs(x - rcx) <= max(0, 2 - ry // 3):
                        col = RED_HI if (x == rcx and ry >= 1) else WHITE_HI
                    else:
                        col = shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, ny, fold=fld)
                    if ry >= 2 and abs(x - rcx) == max(1, 3 - ry // 3):
                        col = DARK_HI if x > rcx else DARK_DK
                    elif x == rcx and ry == 8:
                        col = GOLD_MID
                    elif is_hem:
                        col = DARK_DK
                    st(ti, x, y, col)

                elif ti == 9:  # Peitoral de Aço (beveled steel cuirass + pauldrons!)
                    col = shade_fixed_4(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DK, nx, ny, 0.06, fld * 0.5)
                    if ry == 1 and (x <= tlx + 2 or x >= trx - 2):
                        col = GOLD_HI
                    elif ry in (3, hh - 1):
                        col = GOLD_MID if nx >= 0.4 else GOLD_SH
                    elif x == rcx and 4 <= ry <= 10:
                        col = STEEL_HI
                    elif is_hem:
                        col = STEEL_DK
                    st(ti, x, y, col)

                elif ti == 10:  # Túnica de Médico (gola, botões, cruz vermelha no bolso!)
                    col = shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, ny, fold=fld)
                    if ry == 0 and abs(x - rcx) <= 2:
                        col = shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.16)
                    elif x == rcx and ry >= 2:
                        col = WHITE_DK if ry % 3 else INK
                    elif ry in (5, 7) and x == rcx + 3:
                        col = RED_HI
                    elif ry == 6 and rcx + 2 <= x <= rcx + 4:
                        col = RED_HI
                    elif is_hem:
                        col = WHITE_DK
                    st(ti, x, y, col)

                else:  # Túnica do Deserto (Alabasta trim + gold border)
                    col = shade_ramp_3d(PRIMARY_RAMP, nx, ny, 0.06, fld)
                    if ry <= 3:
                        col = shade_ramp_3d(SECONDARY_RAMP, nx, ny, 0.14)
                        if ry == 3: col = GOLD_HI
                    elif y == y_bot - 1:
                        col = GOLD_MID
                    elif is_hem:
                        col = INK
                    st(ti, x, y, col)

            # Natural shaded sleeves (NO harsh black shoulder seams!)
            sleeve_len = {0: 0, 1: 7, 2: 7, 3: 7, 4: 0, 5: 7, 6: 16, 7: 11, 8: 16, 9: 5, 10: 16, 11: 9}[ti]
            if sleeve_len > 0:
                for (x, y) in sorted(arms):
                    if sh_y <= y <= min(y_bot, sh_y + sleeve_len):
                        alx, arx = a_spans[y]
                        nx = (x - alx) / max(1, arx - alx)
                        ry = y - sh_y
                        ny = ry / hh
                        if ti == 2:
                            col = shade_ramp_3d(PRIMARY_RAMP if (ry // 2) % 2 == 0 else SECONDARY_RAMP, nx, ny, -0.02)
                        elif ti in (5, 6, 10):
                            col = shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, ny)
                        elif ti == 8:
                            col = shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, ny)
                        elif ti == 9:
                            col = shade_fixed_4(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DK, nx, ny, 0.06)
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, nx, ny, -0.03)
                        if ry == sleeve_len:
                            col = GOLD_MID if ti == 6 else (NAVY_SH if ti == 5 else (INK if ti != 9 else GOLD_MID))
                        st(ti, x, y, col)

            # Subtle ambient occlusion crease at inner armpit (separates sleeve from chest naturally!)
            for ry in range(3, 8):
                y = sh_y + ry
                if y in t_spans:
                    tlx, trx = t_spans[y]
                    st(ti, tlx, y, INK if ti in (5, 6, 8, 9, 10) else rgba(PRIMARY_RAMP[3] if ti not in (4,) else LEATHER_DK))
                    st(ti, trx, y, INK if ti in (5, 6, 8, 9, 10) else rgba(PRIMARY_RAMP[3] if ti not in (4,) else LEATHER_DK))

    return sheet


# ---------------------------------------------------------------------------
# 8. Bottoms (8x3) — 3D leg depth (back leg darker!), sashes, pleats, boots
# ---------------------------------------------------------------------------
def build_bottoms_sheet(body_anchors, body_parts):
    sheet = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ankle_y = anc["ankleY"]
        bot_y = anc["bot_y"] if "bot_y" in anc else anc["bottomY"]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        hh = max(1, bot_y - wy)
        legs_all = parts["legs_all"]
        shorts = parts["shorts"]
        feet = parts["near_foot"] | parts["far_foot"]
        near_l = parts["near_leg"] | parts["near_foot"]
        l_spans = row_spans(legs_all)

        def sb(pi, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[pi * CELL + x, bi * CELL + y] = col

        for pi in range(8):
            for (x, y) in sorted(legs_all):
                llx, lrx = l_spans[y]
                nx = (x - llx) / max(1, lrx - llx)
                ry = y - wy
                ny = ry / hh
                is_back = (x, y) in near_l
                depth = -0.14 if is_back else 0.04
                is_belt = (y <= wy + 1)
                is_foot = (x, y) in feet
                in_shorts = (x, y) in shorts
                fld = cloth_fold(x, y, wcx, 5.0, 0.12)
                is_crotch = (wy + 4 <= y <= wy + 9 and x == wcx and (x, y) in parts["hips"])

                if pi == 0:  # Bermuda neutra (Luffy cuff!) + sandálias
                    if in_shorts:
                        if y == wy: sb(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else LEATHER_SH)
                        elif y == sbot: sb(pi, x, y, FUR_HI if not is_back else FUR_MID)
                        elif y == sbot - 1: sb(pi, x, y, WHITE_MID if not is_back else WHITE_SH)
                        elif is_crotch: sb(pi, x, y, rgba(PRIMARY_RAMP[3]))
                        else: sb(pi, x, y, shade_ramp_3d(PRIMARY_RAMP, nx, ny, depth, fld))
                    elif is_foot and y >= bot_y - 1:
                        sb(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 1:  # Calça + Sandálias
                    if not is_foot and y < bot_y - 2:
                        if is_belt: sb(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else LEATHER_SH)
                        elif is_crotch: sb(pi, x, y, rgba(PRIMARY_RAMP[3]))
                        elif y == ankle_y: sb(pi, x, y, rgba(PRIMARY_RAMP[3]))
                        else: sb(pi, x, y, shade_ramp_3d(PRIMARY_RAMP, nx, ny, depth, fld))
                    elif is_foot and y >= bot_y - 1:
                        sb(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 2:  # Calça + Botas de couro cano médio
                    if y <= ankle_y - 2:
                        if is_belt: sb(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else LEATHER_DK)
                        elif is_crotch: sb(pi, x, y, rgba(PRIMARY_RAMP[3]))
                        else: sb(pi, x, y, shade_ramp_3d(PRIMARY_RAMP, nx, ny, depth, fld))
                    elif y == ankle_y - 1:
                        sb(pi, x, y, LEATHER_DK)
                    else:
                        sb(pi, x, y, LEATHER_DK if y == bot_y else shade_fixed_4(LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DK, nx, ny, depth))

                elif pi == 3:  # Calça Pirata c/ Faixa (colorful draped sash!)
                    if ry <= 3:
                        sb(pi, x, y, shade_ramp_3d(SECONDARY_RAMP, nx, ry / 3.0, 0.08, -0.15 if ry == 2 else 0.0))
                    elif ry == 4:
                        sb(pi, x, y, INK)
                    elif y <= ankle_y - 2:
                        sb(pi, x, y, rgba(PRIMARY_RAMP[3]) if is_crotch else shade_ramp_3d(PRIMARY_RAMP, nx, ny, depth, fld))
                    else:
                        sb(pi, x, y, DARK_DK if y == bot_y else shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, ny, depth))

                elif pi == 4:  # Calça Naval Branca
                    if ry <= 1:
                        sb(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else DARK_SH)
                    elif y <= ankle_y - 2:
                        sb(pi, x, y, WHITE_DK if is_crotch else shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, ny, depth, fld * 0.6))
                    elif y == ankle_y - 1:
                        sb(pi, x, y, INK)
                    else:
                        sb(pi, x, y, DARK_DK if y == bot_y else shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, ny, depth))

                elif pi == 5:  # Calça Social Preta (Sanji!)
                    if y == wy:
                        sb(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else DARK_DK)
                    else:
                        sb(pi, x, y, DARK_DK if (y == bot_y or is_crotch) else shade_fixed_4(DARK_HI, DARK_MID, DARK_SH, DARK_DK, nx, ny, depth))

                elif pi == 6:  # Hakama de Wano (pleated wide samurai trousers!)
                    if ry <= 3:
                        sb(pi, x, y, shade_ramp_3d(SECONDARY_RAMP, nx, ry / 3.0, 0.14))
                    elif ry == 4:
                        sb(pi, x, y, INK)
                    elif y <= ankle_y:
                        pleat = -0.24 if (x - wcx) % 3 == 0 else 0.08
                        sb(pi, x, y, shade_ramp_3d(PRIMARY_RAMP, nx, ny, depth, pleat))
                    elif y == bot_y - 2:
                        sb(pi, x, y, WHITE_HI if not is_back else WHITE_SH)
                    else:
                        sb(pi, x, y, LEATHER_SH if y == bot_y else LEATHER_MID)

                else:  # Grevas Blindadas (metal knee guards + armored boots!)
                    if in_shorts and y <= sbot - 1:
                        sb(pi, x, y, rgba(PRIMARY_RAMP[3]) if is_crotch else shade_ramp_3d(PRIMARY_RAMP, nx, ny, depth))
                    elif y == sbot:
                        sb(pi, x, y, GOLD_HI if not is_back else GOLD_SH)
                    elif y == ankle_y - 5:
                        sb(pi, x, y, STEEL_HI if not is_back else STEEL_MID)
                    else:
                        sb(pi, x, y, STEEL_DK if y == bot_y else shade_fixed_4(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DK, nx, ny, depth))
            # Flowing pirate sash knot on viewer-left hip for pi==3
            if pi == 3:
                for sy_o, dx0, dx1 in [(2, -1, 0), (3, -2, 0), (4, -3, -1), (5, -4, -2), (6, -4, -2)]:
                    for xx in range(wx0 + dx0, wx0 + dx1 + 1):
                        sb(3, xx, wy + sy_o, rgba(SECONDARY_RAMP[1 if xx == wx0 + dx1 else 2]))

    return sheet


# ---------------------------------------------------------------------------
# 9. Coats (8x3 front + back) — inspired by Shanks & Admiral Justice coats!
# ---------------------------------------------------------------------------
def build_coats_sheets(body_anchors, body_parts):
    front = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    back = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    fpx = front.load()
    bpx = back.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        sh_y = anc["shoulderY"]
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ny_anc = anc["neckY"]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2

        t_spans = row_spans(parts["torso"])
        u_spans = row_spans(parts["torso"] | parts["near_arm"] | parts["far_arm"])
        l_spans = row_spans(parts["hips"] | parts["shorts"])

        def gsp(spans, y, fb):
            if y in spans: return spans[y]
            if not spans: return fb
            k = min(spans.keys(), key=lambda kk: abs(kk - y))
            return spans[k]

        def t_sp(y): return gsp(t_spans, max(sh_y, min(wy - 1, y)), (wx0, wx1))
        def u_sp(y):
            if y <= wy - 1: return gsp(u_spans, max(sh_y, y), (wx0 - 4, wx1 + 4))
            hlx, hrx = gsp(l_spans, min(sbot, y), (wx0, wx1))
            ulx, urx = gsp(u_spans, wy - 1, (wx0 - 4, wx1 + 4))
            fl = max(0, (y - wy) // 4)
            return (min(ulx, hlx - 2) - fl, max(urx, hrx + 1) + min(2, fl))

        def sf(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL: fpx[ci * CELL + x, bi * CELL + y] = col
        def sb(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL: bpx[ci * CELL + x, bi * CELL + y] = col

        def billowing_cape(ci, y0, y1, color_fn, flare_l=7.5, flare_r=3.0, hem_col=None, stripe_col=None):
            h = max(1, y1 - y0)
            bl, br = u_sp(sh_y + 1)
            for y in range(y0, y1 + 1):
                t = (y - y0) / h
                if t < 0.08:
                    lx, rx = bl, br
                else:
                    ul, ur = u_sp(min(wy - 1, y))
                    lx = min(bl, ul) - round((t ** 1.15) * flare_l)
                    rx = max(br, ur) + round((t ** 1.1) * flare_r)
                for x in range(lx, rx + 1):
                    if y == y1 and ((x - lx) % 6 == 0 and t > 0.85):
                        continue
                    nx = (x - lx) / max(1, rx - lx)
                    col = color_fn(x, y, lx, rx, nx, t)
                    if hem_col and y >= y1 - 2 and t > 0.9:
                        col = hem_col if y < y1 else DARK_DK
                    elif stripe_col and (x == lx + 2 or x == lx + 3) and t > 0.2:
                        col = stripe_col
                    sb(ci, x, y, col)

        shl, shr = u_sp(sh_y + 1)

        for ci in range(8):
            if ci == 0:  # Jaqueta Pirata Curta aberta (lapelas limpas, mangas curtas dobradas)
                for y in range(sh_y - 1, wy + 1):
                    tl, tr = t_sp(y)
                    ul, ur = u_sp(y)
                    t = (y - sh_y) / max(1, wy - sh_y)
                    rcx = (tl + tr) // 2
                    gap = 2 + int(t * 1.5)
                    lx = ul if y >= sh_y + 1 else tl - 1
                    rx = ur if y >= sh_y + 1 else tr + 1
                    for x in range(lx, rx + 1):
                        if y >= sh_y + 1 and abs(x - rcx) < gap: continue
                        if y >= wy - 1 and (x < tl - 1 or x > tr + 1): continue
                        nx = (x - lx) / max(1, rx - lx)
                        fld = cloth_fold(x, y, rcx, 4.5, 0.14)
                        if y == sh_y - 1:
                            col = shade_ramp_3d(SECONDARY_RAMP, nx, 0.1, 0.18)
                        elif y >= sh_y + 1 and abs(x - rcx) == gap:
                            col = GOLD_HI if y % 4 == 0 else shade_ramp_3d(SECONDARY_RAMP, nx, t, 0.10)
                        elif y == wy:
                            col = rgba(PRIMARY_RAMP[3])
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, nx, t, 0.0, fld)
                        sf(ci, x, y, col)
                # Subtle lapel collar framing neck
                for x in (shl + 3, shl + 4, shr - 4, shr - 3):
                    sf(ci, x, sh_y - 2, shade_ramp_3d(SECONDARY_RAMP, 0.6, 0.1, 0.15))

            elif ci == 1:  # Bandoleira de Couro diagonal com bolsas & fivela dourada
                sl, sr = t_sp(sh_y)
                wl, wr = t_sp(wy - 1)
                for y in range(sh_y, wy):
                    t = (y - sh_y) / max(1, (wy - 1) - sh_y)
                    bx = round(sl + 1 + t * (wr - sl - 2))
                    for dx in (-1, 0, 1):
                        if dx == 0 and y % 4 == 0:
                            sf(ci, bx + dx, y, GOLD_HI)
                        elif dx == 1 and y % 4 in (1, 2):
                            sf(ci, bx + dx, y, LEATHER_HI)
                        else:
                            sf(ci, bx + dx, y, LEATHER_SH if dx == -1 else LEATHER_MID)
                for x in range(wl - 1, wr + 2):
                    sf(ci, x, wy, GOLD_HI if abs(x - wcx) <= 1 else (LEATHER_MID if x >= wcx else LEATHER_DK))
                    sf(ci, x, wy + 1, LEATHER_DK)

            elif ci == 2:  # Sobretudo de Capitão (comprido, c/ lapelas douradas!)
                billowing_cape(
                    ci, sh_y - 1, sbot + 7,
                    lambda x, y, lx, rx, nx, t: shade_ramp_3d(PRIMARY_RAMP, nx, t, -0.14, cloth_fold(x, y, lx + 4, 5.0, 0.16)),
                    flare_l=7.0, flare_r=2.5, hem_col=GOLD_MID
                )
                for y in range(sh_y - 2, sbot + 6):
                    tl, tr = t_sp(y)
                    ul, ur = u_sp(y)
                    if y < sh_y:
                        for x in range(tl - 1, tr + 2):
                            if abs(x - wcx) <= 2: continue
                            sf(ci, x, y, GOLD_HI if y == sh_y - 2 else shade_ramp_3d(PRIMARY_RAMP, 0.5, 0.1))
                        continue
                    t = (y - sh_y) / max(1, sbot + 6 - sh_y)
                    lap_l = tl + (2 if y <= sh_y + 3 else 0)
                    lap_r = tr - (2 if y <= sh_y + 3 else 0)
                    for x in range(ul, ur + 1):
                        if y > sh_y + 1 and lap_l < x < lap_r: continue
                        nx = (x - ul) / max(1, ur - ul)
                        fld = cloth_fold(x, y, wcx, 5.0, 0.14)
                        if x in (lap_l, lap_r):
                            col = GOLD_HI if y % 4 == 0 else GOLD_SH
                        elif y >= sbot + 5:
                            col = GOLD_SH
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, nx, t, 0.02, fld)
                        sf(ci, x, y, col)

            elif ci == 3:  # Capa de Capitão Pirata (dramática gola alta + broche dourado!)
                billowing_cape(
                    ci, sh_y - 2, sbot + 9,
                    lambda x, y, lx, rx, nx, t: shade_ramp_3d(PRIMARY_RAMP, nx, t, -0.10, cloth_fold(x, y, lx + 3, 5.5, 0.18)),
                    flare_l=10.5, flare_r=4.0, hem_col=GOLD_MID
                )
                # High popped collar hugging behind neck
                for y in range(ny_anc, sh_y + 1):
                    for x in range(shl + 1, shr):
                        if y == ny_anc and abs(x - wcx) <= 2: continue
                        nx = (x - shl) / max(1, shr - shl)
                        sf(ci, x, y, GOLD_HI if y == ny_anc else shade_ramp_3d(PRIMARY_RAMP, nx, 0.1))
                # Draped gold clasp & chain across upper chest
                for x in range(shl, shr + 1):
                    sf(ci, x, sh_y + 1, GOLD_HI if abs(x - wcx) <= 1 else GOLD_MID)
                sf(ci, wcx, sh_y + 2, GOLD_SH)
                # Hanging front cloak fold on viewer-left
                for y in range(sh_y + 1, wy + 5):
                    al, _ = u_sp(y)
                    sf(ci, al - 1, y, shade_ramp_3d(PRIMARY_RAMP, 0.25, (y - sh_y) / 20.0))
                    sf(ci, al, y, rgba(PRIMARY_RAMP[3]))

            elif ci == 4:  # ICONIC CASACO "JUSTIÇA" DA MARINHA!
                billowing_cape(
                    ci, sh_y - 2, sbot + 10,
                    lambda x, y, lx, rx, nx, t: shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, t, -0.02, cloth_fold(x, y, lx + 3, 5.5, 0.16)),
                    flare_l=11.0, flare_r=5.0, hem_col=NAVY_MID, stripe_col=NAVY_HI
                )
                # High popped Admiral collar
                for y in range(ny_anc, sh_y + 1):
                    for x in range(shl + 2, shr - 1):
                        if abs(x - wcx) <= 2: continue
                        sf(ci, x, y, WHITE_HI if x >= wcx else WHITE_MID)
                # Ornate fringed gold epaulets resting right on real shoulders!
                for ex0 in (shl - 1, shr - 3):
                    for x in range(ex0, ex0 + 5):
                        sf(ci, x, sh_y - 1, GOLD_HI if x >= ex0 + 1 else GOLD_MID)
                        sf(ci, x, sh_y, GOLD_MID if x % 2 == 0 else GOLD_SH)
                        sf(ci, x, sh_y + 1, GOLD_SH)
                # Empty hanging JUSTICE sleeves swinging naturally on both sides!
                for y in range(sh_y + 2, wy + 8):
                    ul, ur = u_sp(min(wy - 1, y))
                    fl = max(0, (y - (wy - 3)) // 3)
                    slx = ul - 2 - fl
                    sf(ci, slx, y, WHITE_SH); sf(ci, slx + 1, y, WHITE_MID); sf(ci, slx + 2, y, WHITE_HI)
                    if y == wy + 6:
                        sf(ci, slx, y, NAVY_SH); sf(ci, slx + 1, y, NAVY_MID); sf(ci, slx + 2, y, NAVY_HI)
                    elif y == wy + 7:
                        sf(ci, slx, y, GOLD_SH); sf(ci, slx + 1, y, GOLD_MID); sf(ci, slx + 2, y, GOLD_HI)
                    if y <= wy + 6:
                        srx = ur + 1 + min(1, fl)
                        sf(ci, srx - 1, y, WHITE_HI); sf(ci, srx, y, WHITE_MID)
                        if y == wy + 5: sf(ci, srx - 1, y, NAVY_HI); sf(ci, srx, y, NAVY_MID)
                        if y == wy + 6: sf(ci, srx - 1, y, GOLD_HI); sf(ci, srx, y, GOLD_MID)

            elif ci == 5:  # Manto de Pele de Inverno (gola felpuda + capa longa!)
                billowing_cape(
                    ci, sh_y - 2, sbot + 6,
                    lambda x, y, lx, rx, nx, t: shade_ramp_3d(PRIMARY_RAMP, nx, t, -0.14, cloth_fold(x, y, lx + 4, 5.0, 0.16)),
                    flare_l=8.5, flare_r=3.5
                )
                for y in range(sh_y - 3, sh_y + 3):
                    for x in range(shl - 2, shr + 3):
                        if y == sh_y - 3 and (x <= shl - 1 or x >= shr + 1): continue
                        if y == sh_y + 2 and x % 3 == 0: continue
                        sf(ci, x, y, FUR_HI if (x + y) % 2 == 0 else (FUR_MID if y <= sh_y + 1 else FUR_SH))

            elif ci == 6:  # Haori aberto de Wano (tracejado com barra secundária!)
                billowing_cape(
                    ci, sh_y, sbot + 5,
                    lambda x, y, lx, rx, nx, t: shade_ramp_3d(PRIMARY_RAMP, nx, t, -0.10, cloth_fold(x, y, wcx, 4.5, 0.15)),
                    flare_l=6.5, flare_r=3.0, hem_col=rgba(SECONDARY_RAMP[1])
                )
                for y in range(sh_y, sbot + 3):
                    tl, tr = t_sp(y)
                    ul, ur = u_sp(y)
                    for x in range(ul - 1, min(ul + 3, tl + 1)):
                        if y == sh_y and x == ul - 1: continue
                        col = shade_ramp_3d(SECONDARY_RAMP, 0.6, 0.1, 0.15) if (y >= sbot + 1 or x == tl) else shade_ramp_3d(PRIMARY_RAMP, 0.25, (y - sh_y) / 30.0)
                        sf(ci, x, y, col)
                    for x in range(max(ur - 2, tr), ur + 2):
                        if y == sh_y and x == ur + 1: continue
                        col = shade_ramp_3d(SECONDARY_RAMP, 0.6, 0.1, 0.15) if (y >= sbot + 1 or x == tr) else shade_ramp_3d(PRIMARY_RAMP, 0.72, (y - sh_y) / 30.0)
                        sf(ci, x, y, col)

            else:  # Jaleco longo de Médico/Cientista
                billowing_cape(
                    ci, sh_y, sbot + 7,
                    lambda x, y, lx, rx, nx, t: shade_fixed_4(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DK, nx, t, -0.05, cloth_fold(x, y, wcx, 5.5, 0.14)),
                    flare_l=6.0, flare_r=3.0
                )
                for y in range(sh_y, sbot + 6):
                    tl, tr = t_sp(y)
                    ul, ur = u_sp(y)
                    lx = min(ul, tl - 1); rx = max(ur, tr + 1)
                    sf(ci, lx, y, WHITE_SH); sf(ci, lx + 1, y, WHITE_HI)
                    sf(ci, rx - 1, y, WHITE_HI); sf(ci, rx, y, WHITE_MID)
                    if y == sh_y + 1: sf(ci, tl, y, RED_HI)
                    if y == wy + 3: sf(ci, lx + 1, y, WHITE_DK); sf(ci, rx - 1, y, WHITE_DK)

    return front, back


# ---------------------------------------------------------------------------
# 10. Weapons (6x3) — hand-crafted crisp MUGEN pixel-art weapons!
#     Col 0..5: lutador, espadachim, atirador, medico, navegador, cozinheiro
# ---------------------------------------------------------------------------
def draw_line_px(px, ox, oy, x0, y0, x1, y1, col, thickness=1):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(steps + 1):
        cx = round(x0 + (x1 - x0) * (i / steps))
        cy = round(y0 + (y1 - y0) * (i / steps))
        for dx in range(thickness):
            for dy in range(thickness):
                tx, ty = ox + cx + dx, oy + cy + dy
                if 0 <= tx < (ox + CELL) and 0 <= ty < (oy + CELL) and (cx + dx) >= 0 and (cy + dy) >= 0:
                    px[tx, ty] = col


def build_weapons_sheet(med_anc, med_parts):
    sheet = Image.new("RGBA", (CELL * 6, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()
    hx, hy = med_anc["rightHand"]
    fx, fy = med_anc["frontFoot"]
    far_hand = sorted(med_parts["far_hand"])

    def setp(col, row, x, y, c):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[col * CELL + x, row * CELL + y] = c

    def punch_fist_window(col, row):
        # Leave tiny 2x2 center of hero's fist visible gripping the handle!
        for cx in (hx - 1, hx, hx + 1):
            for cy in (hy, hy + 1):
                if 0 <= cx < CELL and 0 <= cy < CELL and (cx, cy) in med_parts["far_hand"]:
                    px[col * CELL + cx, row * CELL + cy] = (0, 0, 0, 0)

    # Col 0: Lutador (fist wraps / iron knuckles / Haki gauntlets hugging far_hand!)
    fh_ys = [y for _, y in far_hand]
    f_top, f_bot = min(fh_ys), max(fh_ys)
    f_max_x = max(x for x, _ in far_hand)
    for row in range(3):
        for (x, y) in far_hand:
            if row == 0:  # Ataduras de Luta
                if y == f_bot: continue
                if (x + y) % 3 == 0: setp(0, row, x, y, FUR_SH)
                elif x == f_max_x or y == f_top: setp(0, row, x, y, FUR_HI)
                else: setp(0, row, x, y, FUR_MID)
            elif row == 1:  # Soco-Inglês de Ferro
                if y == f_top: setp(0, row, x, y, LEATHER_MID)
                elif x == f_max_x:
                    setp(0, row, x, y, STEEL_HI)
                    if y % 2 == 0: setp(0, row, x + 1, y, STEEL_HI)
                else: setp(0, row, x, y, STEEL_MID if y < f_bot else STEEL_SH)
            else:  # Manoplas de Haki (obsidian + violet sheen + crimson aura band!)
                if y == f_top:
                    setp(0, row, x, y, RED_HI if x == f_max_x else RED_MID)
                elif x == f_max_x:
                    setp(0, row, x, y, HAKI_HI)
                    setp(0, row, x + 1, y, HAKI_MID)
                else:
                    setp(0, row, x, y, HAKI_MID if (x + y) % 2 else HAKI_DK)

    # Col 1: Espadachim (Sabre / Katana / Kokuto Black Blade!)
    for row in range(3):
        ox, oy = 1 * CELL, row * CELL
        length = [23, 28, 32][row]
        # Hilt & pommel behind hand
        draw_line_px(px, ox, oy, hx - 4, hy + 4, hx, hy, LEATHER_MID if row == 0 else (NAVY_MID if row == 1 else HAKI_DK), 2)
        setp(1, row, hx - 4, hy + 5, GOLD_MID)
        # Blade sweeping diagonally up-right!
        if row == 0:  # Sabre de aço
            draw_line_px(px, ox, oy, hx + 1, hy - 1, hx + length, hy - length - 2, STEEL_MID, 2)
            draw_line_px(px, ox, oy, hx + 2, hy - 2, hx + length - 1, hy - length - 1, STEEL_HI, 1)
            # Curved brass handguard
            for dx, dy in [(0, -2), (1, -1), (2, 0), (2, 1), (1, 2)]: setp(1, row, hx + dx, hy + dy, GOLD_HI)
        elif row == 1:  # Katana temperada
            draw_line_px(px, ox, oy, hx + 1, hy - 1, hx + length, hy - length, STEEL_MID, 2)
            draw_line_px(px, ox, oy, hx + 2, hy - 2, hx + length, hy - length, WHITE_HI, 1)
            for dx, dy in [(-1, -2), (0, -2), (1, -1), (2, 0), (2, 1)]: setp(1, row, hx + dx, hy + dy, GOLD_HI)
        else:  # Lâmina Negra Kokuto (Mihawk vibe!)
            draw_line_px(px, ox, oy, hx + 1, hy - 1, hx + length, hy - length, DARK_DK, 3)
            draw_line_px(px, ox, oy, hx + 2, hy - 2, hx + length, hy - length, HAKI_HI, 1)
            for dx, dy in [(-3, -3), (-2, -2), (-1, -1), (0, 0), (1, 1), (2, 2), (3, 3), (4, 4)]:
                setp(1, row, hx + dx, hy + dy, GOLD_HI if abs(dx) <= 2 else GOLD_MID)
            setp(1, row, hx + 1, hy - 1, TEAL_HI)  # jewel hilt
        punch_fist_window(1, row)

    # Col 2: Atirador (Flintlock / Kabuto Slingshot / Sniper Rifle)
    for row in range(3):
        ox, oy = 2 * CELL, row * CELL
        if row == 0:  # Pistola Flintlock
            draw_line_px(px, ox, oy, hx - 2, hy + 4, hx + 2, hy - 1, WOOD_MID, 3)
            draw_line_px(px, ox, oy, hx + 1, hy - 2, hx + 14, hy - 2, STEEL_SH, 3)
            draw_line_px(px, ox, oy, hx + 2, hy - 2, hx + 14, hy - 2, STEEL_HI, 1)
            setp(2, row, hx + 14, hy - 2, DARK_DK); setp(2, row, hx + 14, hy - 1, DARK_DK)
            setp(2, row, hx + 3, hy - 3, GOLD_HI); setp(2, row, hx + 4, hy - 3, GOLD_MID)
            setp(2, row, hx + 2, hy, GOLD_MID)
        elif row == 1:  # Estilingue Kabuto (Usopp emerald-wood!)
            draw_line_px(px, ox, oy, hx, hy + 5, hx + 3, hy - 10, TEAL_MID, 2)
            draw_line_px(px, ox, oy, hx + 3, hy - 10, hx + 10, hy - 22, TEAL_HI, 2)
            draw_line_px(px, ox, oy, hx + 3, hy - 10, hx - 4, hy - 21, TEAL_SH, 2)
            draw_line_px(px, ox, oy, hx - 3, hy - 20, hx + 9, hy - 21, GOLD_HI, 1)
        else:  # Rifle de Precisão
            draw_line_px(px, ox, oy, hx - 8, hy + 4, hx + 8, hy - 3, WOOD_MID, 3)
            draw_line_px(px, ox, oy, hx + 1, hy - 2, hx + 28, hy - 9, STEEL_SH, 3)
            draw_line_px(px, ox, oy, hx + 2, hy - 2, hx + 28, hy - 9, STEEL_HI, 1)
            draw_line_px(px, ox, oy, hx + 6, hy - 6, hx + 14, hy - 8, GOLD_HI, 2)  # bold scope
            setp(2, row, hx + 28, hy - 9, DARK_DK)
        punch_fist_window(2, row)

    # Col 3: Médico (Bolsa de Ervas / Maleta Naval / Cajado Alquímico)
    for row in range(3):
        ox, oy = 3 * CELL, row * CELL
        if row == 0:  # Bolsa de Ervas
            for dy in range(2, 10):
                for dx in range(-2, 7):
                    setp(3, row, hx + dx, hy + dy, LEATHER_HI if dy <= 4 else (LEATHER_MID if dy <= 7 else LEATHER_SH))
            setp(3, row, hx + 2, hy + 5, GOLD_HI); setp(3, row, hx + 2, hy + 6, TEAL_HI)
        elif row == 1:  # Maleta Médica Naval
            for dx in (1, 2, 3): setp(3, row, hx + dx, hy + 1, LEATHER_SH)
            for dy in range(2, 11):
                for dx in range(-3, 8):
                    setp(3, row, hx + dx, hy + dy, WHITE_HI if dy <= 5 else (WHITE_MID if dy <= 9 else WHITE_SH))
            # Red cross
            for dx in (1, 2, 3): setp(3, row, hx + dx, hy + 6, RED_HI)
            for dy in (5, 7): setp(3, row, hx + 2, hy + dy, RED_HI)
        else:  # Cajado Alquímico (amber glowing orb!)
            draw_line_px(px, ox, oy, hx - 2, hy + 16, hx + 12, hy - 20, WOOD_MID, 2)
            draw_line_px(px, ox, oy, hx + 10, hy - 18, hx + 12, hy - 20, GOLD_HI, 2)
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if dx * dx + dy * dy <= 5:
                        setp(3, row, hx + 13 + dx, hy - 22 + dy, TEAL_HI if (dx + dy) <= 0 else TEAL_MID)
            setp(3, row, hx + 12, hy - 23, WHITE_HI)
        punch_fist_window(3, row)

    # Col 4: Navegador (Bastão Bússola / Clima-Tact / Cetro da Tempestade)
    for row in range(3):
        ox, oy = 4 * CELL, row * CELL
        if row == 0:  # Bastão Bússola
            draw_line_px(px, ox, oy, hx - 3, hy + 15, hx + 10, hy - 20, WOOD_MID, 2)
            for dx in (-2, -1, 0, 1, 2):
                for dy in (-2, -1, 0, 1, 2):
                    if dx * dx + dy * dy <= 4:
                        setp(4, row, hx + 10 + dx, hy - 20 + dy, GOLD_HI if dx * dx + dy * dy > 1 else GLASS_HI)
        elif row == 1:  # Clima-Tact Modular (blue/white/red rods!)
            draw_line_px(px, ox, oy, hx - 4, hy + 14, hx + 1, hy + 2, TEAL_HI, 2)
            draw_line_px(px, ox, oy, hx + 1, hy + 2, hx + 6, hy - 10, WHITE_HI, 2)
            draw_line_px(px, ox, oy, hx + 6, hy - 10, hx + 12, hy - 22, RED_HI, 2)
            for sx, sy in [(hx - 4, hy + 14), (hx + 12, hy - 22)]:
                for ox2 in (-1, 0, 1): setp(4, row, sx + ox2, sy, GOLD_HI)
        else:  # Cetro da Tempestade (lightning crescent!)
            draw_line_px(px, ox, oy, hx - 4, hy + 17, hx + 11, hy - 20, NAVY_MID, 2)
            draw_line_px(px, ox, oy, hx - 3, hy + 16, hx + 11, hy - 19, GOLD_MID, 1)
            for dx, dy, c in [
                (-3, -2, GOLD_HI), (-2, -3, GOLD_HI), (-1, -4, GOLD_HI), (0, -4, WHITE_HI),
                (1, -3, GLASS_HI), (2, -2, GLASS_HI), (3, 0, GLASS_HI), (2, 1, GOLD_HI), (0, 0, WHITE_HI), (-1, 1, GOLD_HI),
            ]:
                setp(4, row, hx + 11 + dx, hy - 21 + dy, c)
        punch_fist_window(4, row)

    # Col 5: Cozinheiro (Cutelo / Bota Flamejante / Frigideira Lendária)
    for row in range(3):
        ox, oy = 5 * CELL, row * CELL
        if row == 0:  # Cutelo do Chef
            draw_line_px(px, ox, oy, hx - 2, hy + 3, hx + 2, hy - 2, WOOD_MID, 2)
            for dy in range(-12, -1):
                for dx in range(1, 9):
                    c = WHITE_HI if dx >= 7 else (STEEL_HI if dx >= 5 else STEEL_MID)
                    if dy <= -11: c = STEEL_SH
                    setp(5, row, hx + dx, hy + dy, c)
            setp(5, row, hx + 6, hy - 9, INK)  # hole
            punch_fist_window(5, row)
        elif row == 1:  # Bota Flamejante (Diable Jambe on frontFoot!)
            for dy in range(-4, 1):
                for dx in range(-4, 5):
                    setp(5, row, fx + dx, fy + dy, DARK_DK if dy == 0 else (DARK_HI if dx >= 1 else DARK_MID))
            # Flickering pixel flames curling up calf!
            for fx_o, fy_o, c in [
                (-5, -2, RED_HI), (-6, -4, EMBER), (-5, -6, GOLD_HI), (-4, -8, GOLD_HI),
                (5, -2, RED_HI),  (6, -5, EMBER),  (5, -7, GOLD_HI),  (4, -10, GOLD_HI),
                (1, -5, EMBER),   (2, -7, GOLD_HI), (-1, -6, RED_HI), (0, -9, GOLD_HI),
                (-3, -10, EMBER), (3, -11, EMBER),
            ]:
                setp(5, row, fx + fx_o, fy + fy_o, c)
        else:  # Frigideira Lendária (golden rim cast iron!)
            draw_line_px(px, ox, oy, hx - 2, hy + 3, hx + 5, hy - 5, DARK_MID, 2)
            for dy in range(-15, -4):
                for dx in range(3, 15):
                    d = ((dx - 9) / 6.0) ** 2 + ((dy + 9.5) / 5.5) ** 2
                    if d <= 1.0:
                        setp(5, row, hx + dx, hy + dy, GOLD_HI if d >= 0.72 else (DARK_HI if dx + dy > 0 else DARK_SH))
            punch_fist_window(5, row)

    return sheet


# ---------------------------------------------------------------------------
# Composition helper matching js/ui/avatar_composer.js exactly
# ---------------------------------------------------------------------------
def compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, beard_i=-1, hat_i=-1, acc_i=-1,
                    top_i=1, bot_i=2, coat_i=-1, wpn=None, skin_r=SKIN_RAMP, pri_r=None,
                    bot_r=None, sec_r=None, hair_r=None, eye_r=None):
    key = BODY_KEYS[bi]
    hx, hy = anchors["headOffsetByBody"][key]
    wx, wy = anchors["handOffsetByBody"][key]
    im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))

    pri_map = make_ramp_map(PRIMARY_RAMP, pri_r) if pri_r else None
    bot_map = make_ramp_map(PRIMARY_RAMP, bot_r) if bot_r else pri_map
    sec_map = make_ramp_map(SECONDARY_RAMP, sec_r) if sec_r else None
    cloth_map = {**(pri_map or {}), **(sec_map or {})} or None
    b_cloth_map = {**(bot_map or {}), **(sec_map or {})} or None
    hair_map = make_ramp_map(PRIMARY_RAMP, hair_r) if hair_r else None
    eye_map = make_ramp_map(PRIMARY_RAMP, eye_r) if eye_r else None
    skin_map = make_ramp_map(SKIN_RAMP, skin_r) if skin_r != SKIN_RAMP else None

    if coat_i >= 0: apply_layer(im, crop_cell(sheets["coats_back"], coat_i, bi), 0, 0, cloth_map)
    if hair_i >= 0: apply_layer(im, crop_cell(sheets["hairs"], hair_i, 1), hx, hy, hair_map)
    apply_layer(im, crop_cell(sheets["bodies"], bi, 0), 0, 0, skin_map)
    if eye_i >= 0: apply_layer(im, crop_cell(sheets["eyes"], eye_i, 0), hx, hy, eye_map)
    if bot_i >= 0: apply_layer(im, crop_cell(sheets["bottoms"], bot_i, bi), 0, 0, b_cloth_map)
    if top_i >= 0: apply_layer(im, crop_cell(sheets["tops"], top_i, bi), 0, 0, cloth_map)
    if beard_i >= 0: apply_layer(im, crop_cell(sheets["beards"], beard_i, 0), hx, hy, hair_map)
    if hair_i >= 0:
        clip_y = 22 if hat_i >= 0 else None  # med_head hy0=17 + 5 = 22
        apply_layer(im, crop_cell(sheets["hairs"], hair_i, 0), hx, hy, hair_map, clip_top_y=clip_y)
    if coat_i >= 0: apply_layer(im, crop_cell(sheets["coats"], coat_i, bi), 0, 0, cloth_map)
    if acc_i >= 0: apply_layer(im, crop_cell(sheets["accessories"], acc_i, 0), hx, hy, sec_map)
    if hat_i >= 0: apply_layer(im, crop_cell(sheets["hats"], hat_i, 0), hx, hy, None)
    if wpn is not None:
        wc, wr = wpn
        is_boot = (wc == 5 and wr == 1)
        apply_layer(im, crop_cell(sheets["weapons"], wc, wr), 0 if is_boot else wx, 0 if is_boot else wy, None)
    return add_outline(im)


def generate_qa_sheets(sheets, anchors):
    QA_DIR.mkdir(parents=True, exist_ok=True)
    R_RED = [(244, 96, 86), (194, 44, 44), (132, 22, 26), (80, 12, 16)]
    R_BLUE = [(96, 152, 240), (44, 92, 186), (24, 54, 126), (14, 32, 78)]
    R_GOLD = [(255, 220, 110), (224, 168, 42), (158, 108, 20), (96, 62, 12)]
    R_BLACK = [(84, 88, 104), (48, 52, 64), (28, 30, 40), (16, 18, 26)]
    R_GREEN = [(116, 230, 136), (54, 174, 84), (28, 116, 54), (16, 68, 32)]
    R_ORANGE = [(255, 182, 92), (228, 124, 38), (164, 76, 18), (104, 44, 10)]
    R_WHITE = [(250, 252, 255), (220, 226, 238), (172, 182, 202), (116, 128, 150)]
    R_BROWN = [(148, 102, 68), (104, 66, 42), (66, 40, 24), (38, 22, 14)]

    # QA 1: 3 bodies x 8 faces + 14 hats close-up
    qa1 = Image.new("RGBA", (8 * 130, 5 * 130), (26, 32, 46, 255))
    d1 = ImageDraw.Draw(qa1)
    for bi in range(3):
        hy = anchors["headOffsetByBody"][BODY_KEYS[bi]][1]
        for ei in range(8):
            c = compose_preview(sheets, anchors, bi=bi, eye_i=ei, hair_i=-1, top_i=-1, bot_i=0, eye_r=R_BLUE, pri_r=R_RED)
            crop = c.crop((31, 10 + hy, 63, 42 + hy)).resize((104, 104), Image.NEAREST)
            qa1.paste(crop, (ei * 130 + 13, bi * 130 + 6), crop)
            d1.text((ei * 130 + 8, bi * 130 + 112), f"b{bi} eye{ei}", fill=(240, 240, 240, 255))
    for hi in range(14):
        r, col = 3 + hi // 8, hi % 8
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, hat_i=hi, top_i=3, bot_i=2,
                            hair_r=R_BLACK, eye_r=R_BROWN, pri_r=R_RED, bot_r=R_BLUE, sec_r=R_GOLD)
        crop = c.crop((27, 4, 67, 44)).resize((104, 104), Image.NEAREST)
        qa1.paste(crop, (col * 130 + 13, r * 130 + 6), crop)
        d1.text((col * 130 + 8, r * 130 + 112), f"hat{hi}", fill=(240, 240, 240, 255))
    qa1.save(QA_DIR / "v6_faces_hats_qa.png")

    # QA 2: 14 hairs + 10 beards + 12 accessories
    qa2 = Image.new("RGBA", (7 * 130, 6 * 130), (26, 32, 46, 255))
    d2 = ImageDraw.Draw(qa2)
    for hi in range(14):
        r, col = divmod(hi, 7)
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=hi, top_i=3, bot_i=2,
                            hair_r=R_ORANGE if hi % 2 else R_BLACK, eye_r=R_BROWN, pri_r=R_BLUE, bot_r=R_BLACK, sec_r=R_GOLD)
        crop = c.crop((27, 6, 67, 46)).resize((104, 104), Image.NEAREST)
        qa2.paste(crop, (col * 130 + 13, r * 130 + 6), crop)
        d2.text((col * 130 + 8, r * 130 + 112), f"hair{hi}", fill=(240, 240, 240, 255))
    for bd in range(10):
        r, col = 2 + bd // 7, bd % 7
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, beard_i=bd, top_i=3, bot_i=2,
                            hair_r=R_BROWN, eye_r=R_BROWN, pri_r=R_RED, bot_r=R_BLUE, sec_r=R_GOLD)
        crop = c.crop((31, 10, 63, 42)).resize((104, 104), Image.NEAREST)
        qa2.paste(crop, (col * 130 + 13, r * 130 + 6), crop)
        d2.text((col * 130 + 8, r * 130 + 112), f"beard{bd}", fill=(240, 240, 240, 255))
    for ai in range(12):
        r, col = 4 + ai // 7, ai % 7
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, acc_i=ai, top_i=3, bot_i=2,
                            hair_r=R_BLACK, eye_r=R_BLUE, pri_r=R_RED, bot_r=R_BLUE, sec_r=R_GOLD)
        crop = c.crop((31, 10, 63, 42)).resize((104, 104), Image.NEAREST)
        qa2.paste(crop, (col * 130 + 13, r * 130 + 6), crop)
        d2.text((col * 130 + 8, r * 130 + 112), f"acc{ai}", fill=(240, 240, 240, 255))
    qa2.save(QA_DIR / "v6_hairs_beards_acc_qa.png")

    # QA 3: Full bodies — 12 tops, 8 bottoms, 8 coats, plus iconic hero builds!
    qa3 = Image.new("RGBA", (8 * 192, 5 * 212), (26, 32, 46, 255))
    d3 = ImageDraw.Draw(qa3)
    heroes = [
        ("slim bare", dict(bi=0, eye_i=3, hair_i=-1, top_i=-1, bot_i=-1)),
        ("med bare", dict(bi=1, eye_i=0, hair_i=-1, top_i=-1, bot_i=-1)),
        ("heavy bare", dict(bi=2, eye_i=1, hair_i=-1, top_i=-1, bot_i=-1)),
        ("luffy build", dict(bi=0, eye_i=3, hair_i=2, hat_i=5, acc_i=0, top_i=1, bot_i=0, wpn=(0, 0), hair_r=R_BLACK, pri_r=R_RED, bot_r=R_BLUE, sec_r=R_GOLD)),
        ("pirate cap", dict(bi=1, eye_i=1, hair_i=0, beard_i=5, hat_i=6, acc_i=2, top_i=4, bot_i=3, coat_i=3, wpn=(1, 1), hair_r=R_BLACK, pri_r=R_RED, bot_r=R_BLACK, sec_r=R_GOLD)),
        ("marine adm", dict(bi=2, eye_i=2, hair_i=4, hat_i=7, acc_i=6, top_i=6, bot_i=4, coat_i=4, wpn=(1, 2), hair_r=R_BLACK, pri_r=R_WHITE, bot_r=R_WHITE, sec_r=R_GOLD)),
        ("wano samu", dict(bi=1, eye_i=2, hair_i=11, hat_i=13, acc_i=1, top_i=7, bot_i=6, coat_i=6, wpn=(1, 1), hair_r=R_GREEN, pri_r=R_BLUE, bot_r=R_RED, sec_r=R_GOLD)),
        ("chef kick", dict(bi=1, eye_i=5, hair_i=3, acc_i=10, top_i=8, bot_i=5, wpn=(5, 1), hair_r=R_GOLD, pri_r=R_BLACK, bot_r=R_BLACK, sec_r=R_RED)),
    ]
    for i, (lbl, kw) in enumerate(heroes):
        c = compose_preview(sheets, anchors, **kw).resize((192, 192), Image.NEAREST)
        qa3.paste(c, (i * 192, 0), c)
        d3.text((i * 192 + 12, 194), lbl, fill=(255, 255, 255, 255))
    for ti in range(12):
        r, col = 1 + ti // 8, ti % 8
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, top_i=ti, bot_i=2,
                            hair_r=R_BLACK, pri_r=R_RED, bot_r=R_BLUE, sec_r=R_GOLD).resize((192, 192), Image.NEAREST)
        qa3.paste(c, (col * 192, r * 212), c)
        d3.text((col * 192 + 12, r * 212 + 194), f"top{ti}", fill=(255, 255, 255, 255))
    for pi in range(8):
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, top_i=3, bot_i=pi,
                            hair_r=R_BLACK, pri_r=R_WHITE, bot_r=R_BLUE, sec_r=R_GOLD).resize((192, 192), Image.NEAREST)
        qa3.paste(c, (pi * 192, 3 * 212), c)
        d3.text((pi * 192 + 12, 3 * 212 + 194), f"bot{pi}", fill=(255, 255, 255, 255))
    for ci in range(8):
        c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, top_i=3, bot_i=2, coat_i=ci,
                            hair_r=R_BLACK, pri_r=R_RED, bot_r=R_BLUE, sec_r=R_GOLD).resize((192, 192), Image.NEAREST)
        qa3.paste(c, (ci * 192, 4 * 212), c)
        d3.text((ci * 192 + 12, 4 * 212 + 194), f"coat{ci}", fill=(255, 255, 255, 255))
    qa3.save(QA_DIR / "v6_full_clothes_qa.png")

    # QA 4: All 18 weapons on medium body
    qa4 = Image.new("RGBA", (6 * 192, 3 * 212), (26, 32, 46, 255))
    d4 = ImageDraw.Draw(qa4)
    for wc in range(6):
        for wr in range(3):
            c = compose_preview(sheets, anchors, bi=1, eye_i=0, hair_i=2, top_i=3, bot_i=2, wpn=(wc, wr),
                                hair_r=R_BLACK, pri_r=R_BLUE, bot_r=R_BLACK, sec_r=R_GOLD).resize((192, 192), Image.NEAREST)
            qa4.paste(c, (wc * 192, wr * 212), c)
            d4.text((wc * 192 + 12, wr * 212 + 194), f"wpn c{wc} t{wr}", fill=(255, 255, 255, 255))
    qa4.save(QA_DIR / "v6_weapons_qa.png")


def main():
    OUT_CUSTOMIZER.mkdir(parents=True, exist_ok=True)

    body_imgs = {}
    body_anchors = {}
    body_parts = {}
    sheet_bodies = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    for i, key in enumerate(BODY_KEYS):
        bim, anc, parts = build_body(key)
        body_imgs[key] = bim
        body_anchors[key] = anc
        body_parts[key] = parts
        sheet_bodies.paste(bim, (i * CELL, 0), bim)
    sheet_bodies.save(OUT_CUSTOMIZER / "sheet_bodies.png")

    med = body_anchors["medium"]
    sheet_eyes = build_eyes_sheet(med)
    sheet_eyes.save(OUT_CUSTOMIZER / "sheet_eyes.png")

    # Strict containment assertion: 100% of sheet_eyes pixels MUST fall inside face_safe of ALL 3 bodies!
    epx = sheet_eyes.load()
    for ei in range(8):
        eye_pts = [(x, y) for y in range(CELL) for x in range(CELL) if epx[ei * CELL + x, y][3] > 0]
        for key in BODY_KEYS:
            hdy = body_anchors[key]["headBox"][1] - med["headBox"][1]
            safe = body_parts[key]["face_safe"]
            outside = [(x, y + hdy) for (x, y) in eye_pts if (x, y + hdy) not in safe]
            if outside:
                raise AssertionError(f"eye{ei} escaped face_safe_mask on body={key}: {outside[:10]}")
    print("OK: 100% of sheet_eyes.png pixels strictly contained inside face_safe_mask across all 3 bodies!")

    sheet_beards = build_beards_sheet(med)
    sheet_beards.save(OUT_CUSTOMIZER / "sheet_beards.png")

    sheet_acc = build_accessories_sheet(med)
    sheet_acc.save(OUT_CUSTOMIZER / "sheet_accessories.png")

    sheet_hairs = build_hairs_sheet(med)
    sheet_hairs.save(OUT_CUSTOMIZER / "sheet_hairs.png")

    sheet_hats = build_hats_sheet(med)
    sheet_hats.save(OUT_CUSTOMIZER / "sheet_hats.png")

    sheet_tops = build_tops_sheet(body_anchors, body_parts)
    sheet_tops.save(OUT_CUSTOMIZER / "sheet_tops.png")

    sheet_bottoms = build_bottoms_sheet(body_anchors, body_parts)
    sheet_bottoms.save(OUT_CUSTOMIZER / "sheet_bottoms.png")

    sheet_coats, sheet_coats_back = build_coats_sheets(body_anchors, body_parts)
    sheet_coats.save(OUT_CUSTOMIZER / "sheet_coats.png")
    sheet_coats_back.save(OUT_CUSTOMIZER / "sheet_coats_back.png")

    sheet_weapons = build_weapons_sheet(med, body_parts["medium"])
    sheet_weapons.save(OUT_CUSTOMIZER / "sheet_weapons.png")

    anchors = {
        "cellSize": CELL,
        "ramps": {
            "skin": [list(c) for c in SKIN_RAMP],
            "primary": [list(c) for c in PRIMARY_RAMP],
            "secondary": [list(c) for c in SECONDARY_RAMP],
        },
        "bodies": body_anchors,
        "headOffsetByBody": {
            k: [body_anchors[k]["headCenter"][0] - med["headCenter"][0],
                body_anchors[k]["headBox"][1] - med["headBox"][1]]
            for k in BODY_KEYS
        },
        "handOffsetByBody": {
            k: [body_anchors[k]["rightHand"][0] - med["rightHand"][0],
                body_anchors[k]["rightHand"][1] - med["rightHand"][1]]
            for k in BODY_KEYS
        },
    }
    (OUT_CUSTOMIZER / "anchors.json").write_text(json.dumps(anchors, indent=2), encoding="utf-8")
    print("headOffsetByBody:", anchors["headOffsetByBody"])
    print("handOffsetByBody:", anchors["handOffsetByBody"])
    for k in BODY_KEYS:
        a = body_anchors[k]
        print(f"  {k}: headBox={a['headBox']}, eyeY={a['eyeY']}, mouthY={a['mouthY']}, shY={a['shoulderY']}, waistY={a['waistY']}, handR={a['rightHand']}, footF={a['frontFoot']}")

    sheets = {
        "bodies": sheet_bodies,
        "eyes": sheet_eyes,
        "beards": sheet_beards,
        "hairs": sheet_hairs,
        "hats": sheet_hats,
        "accessories": sheet_acc,
        "tops": sheet_tops,
        "bottoms": sheet_bottoms,
        "coats": sheet_coats,
        "coats_back": sheet_coats_back,
        "weapons": sheet_weapons,
    }
    generate_qa_sheets(sheets, anchors)
    print(f"Saved all 11 96x96 sheets + anchors.json + QA previews to {QA_DIR}!")


if __name__ == "__main__":
    main()
