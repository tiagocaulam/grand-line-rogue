#!/usr/bin/env python3
"""
Builds modular 64x64 pixel-art customizer sprite sheets, Marine warship PNGs,
nautical world charts, anchors.json, and a visual QA contact sheet from the
generated sprite sheets.

Style matches existing assets/sprites/*.png (Jump Ultimate Stars / DS pixel art):
- Cell size: 64x64 native px (upscaled 3x Nearest-Neighbor at runtime -> 192x192)
- Feet anchored on row y=62, character center x=32, facing RIGHT
- Strict binary alpha (0 or 255)
- Canonical 4-tone color-swap ramps:
    SKIN_RAMP      -> swapped by skinColor
    PRIMARY_RAMP   -> swapped by hairColor (hair/beard), eyeColor (eyes), primaryClothColor (clothes)
    SECONDARY_RAMP -> swapped by secondaryClothColor (clothes trim/accents)
- Internal dark structural lines use #181822; unified 1px #101014 outer outline
  is applied either at build (contact sheet) or runtime (avatar_composer.js).
"""

import json
import os
import shutil
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parent.parent
ART_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/06df7e53-668f-4dd8-b5f8-38a6cfa177ee")
OUT_CUSTOMIZER = REPO_ROOT / "assets" / "customizer"
OUT_PIXEL = REPO_ROOT / "assets" / "pixel"
CONTACT_OUT = ART_DIR / "scratch" / "contact_sheet_preview.png"
FACES_OUT = ART_DIR / "scratch" / "faces_preview.png"
BODY_QA_OUT = ART_DIR / "scratch" / "mugen_bodies_qa.png"

CELL = 64

# Canonical source ramps (RGB) shared with js/ui/avatar_composer.js
SKIN_RAMP = [
    (255, 212, 184),  # highlight
    (235, 168, 130),  # base
    (190, 118, 84),   # shadow
    (130, 72, 52),    # deep shadow
]

PRIMARY_RAMP = [
    (255, 120, 200),  # highlight
    (214, 63, 160),   # base
    (153, 30, 110),   # shadow
    (92, 16, 66),     # deep shadow
]

SECONDARY_RAMP = [
    (128, 242, 255),  # highlight
    (44, 196, 222),   # base
    (24, 134, 163),   # shadow
    (12, 75, 102),    # deep shadow
]

# Fixed accent colors (never swapped)
OUTLINE = (16, 16, 20, 255)
INK = (24, 24, 34, 255)
WHITE_HI = (248, 248, 252, 255)
WHITE_MID = (218, 224, 236, 255)
WHITE_SH = (166, 178, 198, 255)
DARK_HI = (78, 84, 100, 255)
DARK_MID = (52, 56, 68, 255)
DARK_SH = (34, 37, 46, 255)
GOLD_HI = (255, 228, 112, 255)
GOLD_MID = (232, 178, 48, 255)
GOLD_SH = (166, 112, 22, 255)
STEEL_HI = (222, 230, 240, 255)
STEEL_MID = (154, 168, 186, 255)
STEEL_SH = (94, 108, 128, 255)
LEATHER_HI = (170, 110, 66, 255)
LEATHER_MID = (128, 76, 40, 255)
LEATHER_SH = (84, 48, 26, 255)
RED_HI = (236, 78, 70, 255)
RED_MID = (188, 42, 42, 255)
RED_SH = (126, 24, 28, 255)
NAVY_HI = (68, 106, 174, 255)
NAVY_MID = (36, 64, 122, 255)
NAVY_SH = (20, 36, 74, 255)
FUR_HI = (244, 238, 224, 255)
FUR_MID = (202, 190, 168, 255)
SCAR_COLOR = (176, 62, 68, 255)
SCAR_DARK = (118, 34, 40, 255)
SMOKE_HI = (232, 238, 246, 255)
EMBER = (255, 130, 44, 255)
GLASS_HI = (168, 226, 255, 255)
GLASS_MID = (70, 138, 194, 255)

BODY_KEYS = ["slim", "medium", "heavy"]

# Source files in ART_DIR
SRC_FILES = {
    "bodies": ART_DIR / "bodies_base_sheet_1798168852694.jpg",
    "hairs_1": ART_DIR / "hairs_sheet_1_1798168853163.jpg",
    "hairs_2": ART_DIR / "hairs_sheet_2_1798168844562.jpg",
    "hats_1": ART_DIR / "hats_sheet_1_1798168845954.jpg",
    "hats_2": ART_DIR / "hats_sheet_2_1798168855485.jpg",
    "weapons_1": ART_DIR / "weapons_sheet_1_1798168880343.jpg",
    "weapons_2": ART_DIR / "weapons_sheet_2_1798168882624.jpg",
    "marine_ships": ART_DIR / "marine_ships_sheet_1798168877740.jpg",
    "chart_east_blue": ART_DIR / "chart_east_blue_1798168880674.jpg",
    "chart_paradise": ART_DIR / "chart_paradise_1798168878646.jpg",
    "chart_new_world": ART_DIR / "chart_new_world_1798168892013.jpg",
}


def rgba(rgb):
    return (rgb[0], rgb[1], rgb[2], 255)


def dist2(c1, c2):
    return (c1[0] - c2[0]) ** 2 + (c1[1] - c2[1]) ** 2 + (c1[2] - c2[2]) ** 2


def is_chroma_green(r, g, b, strict=False):
    if strict:
        return g >= 180 and (g - r) >= 95 and (g - b) >= 95
    return g >= 115 and (g - r) >= 42 and (g - b) >= 42


def remove_bg_bfs(img_rgb, strict_green=False, remove_holes=True):
    """Perimeter BFS chroma-green removal + optional clean interior pure-green hole punch."""
    w, h = img_rgb.size
    src = img_rgb.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dst = out.load()
    visited = bytearray(w * h)
    q = deque()

    def try_seed(x, y):
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b = src[x, y]
        if is_chroma_green(r, g, b, strict=strict_green):
            visited[idx] = 1
            q.append((x, y))

    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)

    while q:
        x, y = q.popleft()
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b = src[nx, ny]
                    if is_chroma_green(r, g, b, strict=strict_green):
                        visited[idx] = 1
                        q.append((nx, ny))

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if visited[idx]:
                dst[x, y] = (0, 0, 0, 0)
                continue
            r, g, b = src[x, y]
            # Remove unmistakable pure chroma #00FF00 holes trapped inside shapes
            if remove_holes and g >= 200 and r <= 75 and b <= 75:
                dst[x, y] = (0, 0, 0, 0)
            else:
                dst[x, y] = (r, g, b, 255)

    # Strip green-spill fringe pixels (JPEG edge bleed adjacent to transparency)
    clean = out.copy()
    cd = clean.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = dst[x, y]
            if a == 0:
                continue
            adj_bg = False
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if nx < 0 or ny < 0 or nx >= w or ny >= h or dst[nx, ny][3] == 0:
                    adj_bg = True
                    break
            if adj_bg and g > r + 35 and g > b + 35:
                cd[x, y] = (0, 0, 0, 0)
            elif adj_bg and g > r + 15 and g > b + 15:
                # Neutralize edge green bleed towards dark outline
                lum = (r + b) // 2
                cd[x, y] = (min(r, lum), min(g, lum), min(b, lum), 255)
    return clean


def crop_alpha(im):
    bb = im.getbbox()
    if not bb:
        return im
    return im.crop(bb)


def downscale_hard(im_rgba, target_w, target_h, threshold=0.44):
    """Area-averaged downscale with strict binary alpha threshold (0 or 255)."""
    sw, sh = im_rgba.size
    sp = im_rgba.load()
    out = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    dp = out.load()
    for ty in range(target_h):
        y0 = int(ty * sh / target_h)
        y1 = max(y0 + 1, int((ty + 1) * sh / target_h))
        y1 = min(y1, sh)
        for tx in range(target_w):
            x0 = int(tx * sw / target_w)
            x1 = max(x0 + 1, int((tx + 1) * sw / target_w))
            x1 = min(x1, sw)
            rs = gs = bs = op = tot = 0
            for sy in range(y0, y1):
                for sx in range(x0, x1):
                    r, g, b, a = sp[sx, sy]
                    tot += 1
                    if a >= 128:
                        rs += r
                        gs += g
                        bs += b
                        op += 1
            if op / max(1, tot) >= threshold:
                dp[tx, ty] = (round(rs / op), round(gs / op), round(bs / op), 255)
    return out


def downscale_fit_height(im_rgba, target_h, max_w=None, threshold=0.42):
    im_c = crop_alpha(im_rgba)
    cw, ch = im_c.size
    if cw == 0 or ch == 0:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    scale = target_h / ch
    tw = max(1, round(cw * scale))
    th = max(1, target_h)
    if max_w and tw > max_w:
        scale = max_w / cw
        tw = max_w
        th = max(1, round(ch * scale))
    return downscale_hard(im_c, tw, th, threshold=threshold)


def strip_outer_dark_outline(im_rgba, lum_thresh=62):
    """Strips outermost 1px dark ring so runtime composer applies a unified #101014 border."""
    w, h = im_rgba.size
    src = im_rgba.load()
    out = im_rgba.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a == 0:
                continue
            adj_t = False
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if nx < 0 or ny < 0 or nx >= w or ny >= h or src[nx, ny][3] == 0:
                    adj_t = True
                    break
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if adj_t and lum < lum_thresh:
                dst[x, y] = (0, 0, 0, 0)
    return out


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


def quantize_palette(im_rgba, k=16):
    """Simple k-means color quantization over opaque pixels, hard alpha."""
    w, h = im_rgba.size
    px = im_rgba.load()
    pts = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0:
                pts.append((r, g, b))
    if not pts:
        return im_rgba
    uniq = list(set(pts))
    if len(uniq) <= k:
        return im_rgba
    # Farthest-point seed initialization (deterministic)
    uniq.sort(key=lambda c: c[0] + c[1] + c[2])
    step = max(1, len(uniq) // k)
    centers = [list(uniq[min(len(uniq) - 1, i * step)]) for i in range(k)]
    for _ in range(10):
        sums = [[0, 0, 0, 0] for _ in range(k)]
        for r, g, b in pts:
            bi = 0
            bd = 10**9
            for ci, (cr, cg, cb) in enumerate(centers):
                d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2
                if d < bd:
                    bd = d
                    bi = ci
            s = sums[bi]
            s[0] += r
            s[1] += g
            s[2] += b
            s[3] += 1
        for ci, s in enumerate(sums):
            if s[3] > 0:
                centers[ci] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]
    centers_i = [(round(c[0]), round(c[1]), round(c[2])) for c in centers]
    out = im_rgba.copy()
    op = out.load()
    cache = {}
    for y in range(h):
        for x in range(w):
            r, g, b, a = op[x, y]
            if a == 0:
                continue
            key = (r, g, b)
            if key not in cache:
                cache[key] = min(centers_i, key=lambda c: dist2(key, c))
            cr, cg, cb = cache[key]
            op[x, y] = (cr, cg, cb, 255)
    return out


def keep_largest_components(im_rgba, min_ratio=0.05, max_keep=6):
    """Drop stray 1-3px dust speckles left over from JPEG slicing."""
    w, h = im_rgba.size
    px = im_rgba.load()
    seen = bytearray(w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if seen[idx] or px[x, y][3] == 0:
                continue
            q = deque([(x, y)])
            seen[idx] = 1
            members = []
            while q:
                cx, cy = q.popleft()
                members.append((cx, cy))
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        ni = ny * w + nx
                        if not seen[ni] and px[nx, ny][3] > 0:
                            seen[ni] = 1
                            q.append((nx, ny))
            comps.append(members)
    if not comps:
        return im_rgba
    comps.sort(key=len, reverse=True)
    largest = len(comps[0])
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    for ci, comp in enumerate(comps):
        if ci < max_keep and len(comp) >= max(4, int(largest * min_ratio)):
            for cx, cy in comp:
                op[cx, cy] = px[cx, cy]
    return out


def sculpt_mugen_head(canvas, body_key):
    """Sculpts a crisp 11x12 Jump Ultimate Stars / MUGEN 3/4-right anime head (matching luffy/zoro/sanji/coby)."""
    px = canvas.load()
    # Unified vertical offsets: slim=[0,+2], medium=[0,0], heavy=[0,-2]
    hy0 = {"slim": 7, "medium": 5, "heavy": 3}[body_key]
    chin_y = hy0 + 11  # slim=18, med=16, heavy=14
    neck_y = hy0 + 12  # slim=19, med=17, heavy=15

    # Clean neck connecting tapered chin to torso shoulders (shaded right-to-left)
    neck_xl = 29 if body_key == "heavy" else 30
    neck_xr = 34 if body_key == "heavy" else 33
    for y in range(chin_y + 1, neck_y + 3):
        for x in range(neck_xl, neck_xr + 1):
            if y == chin_y + 1:
                px[x, y] = rgba(SKIN_RAMP[3]) if x <= neck_xr - 1 else rgba(SKIN_RAMP[2])
            elif x == neck_xl:
                px[x, y] = rgba(SKIN_RAMP[3])
            elif x == neck_xr:
                px[x, y] = rgba(SKIN_RAMP[1])
            else:
                px[x, y] = rgba(SKIN_RAMP[2])

    # Crisp 11x12 3/4-right MUGEN head spans (x=27..37, dy=0..11)
    spans = {
        0:  (30, 34),  # crown top
        1:  (29, 36),  # upper cranium
        2:  (28, 36),  # forehead upper
        3:  (28, 37),  # forehead
        4:  (28, 37),  # brow ridge
        5:  (27, 37),  # left ear top + eye top
        6:  (27, 37),  # left ear mid + eye row
        7:  (27, 37),  # left ear bot + nose tip row
        8:  (28, 37),  # cheek
        9:  (28, 36),  # mouth row
        10: (29, 36),  # tapered 3/4 jawline
        11: (31, 34),  # pointed anime chin
    }

    for dy, (xl, xr) in spans.items():
        y = hy0 + dy
        for x in range(xl, xr + 1):
            # Left ear (3/4 profile)
            if dy in (5, 6, 7) and x == 27:
                px[x, y] = rgba(SKIN_RAMP[2]) if dy in (5, 7) else rgba(SKIN_RAMP[1])
                continue
            if dy == 6 and x == 28:
                px[x, y] = rgba(SKIN_RAMP[3])
                continue
            # Clean bright JUS face cel-shading (light from front-upper-right)
            if dy == 11:
                col = rgba(SKIN_RAMP[3]) if x == xl else rgba(SKIN_RAMP[2])
            elif dy == 10:
                if x <= xl + 1:
                    col = rgba(SKIN_RAMP[3])
                elif x == xl + 2:
                    col = rgba(SKIN_RAMP[2])
                else:
                    col = rgba(SKIN_RAMP[1])
            elif x == xl and dy >= 2:
                col = rgba(SKIN_RAMP[2])
            elif x == xl + 1 and dy in (7, 8, 9):
                col = rgba(SKIN_RAMP[2])
            elif dy <= 4 and x >= 32:
                col = rgba(SKIN_RAMP[0])
            elif dy in (5, 6, 7, 8) and 32 <= x <= xr - 1:
                col = rgba(SKIN_RAMP[0]) if (dy <= 6 and x >= 33) else rgba(SKIN_RAMP[1])
            elif dy in (0, 1) and x <= xl + 1:
                col = rgba(SKIN_RAMP[2])
            else:
                col = rgba(SKIN_RAMP[1])
            px[x, y] = col

    # Crisp dark jaw underside tick dividing head from neck (authentic MUGEN chin)
    px[30, hy0 + 11] = INK
    px[31, hy0 + 11] = rgba(SKIN_RAMP[3])
    px[34, hy0 + 11] = rgba(SKIN_RAMP[2])
    px[29, hy0 + 10] = INK if body_key != "slim" else rgba(SKIN_RAMP[3])


def sculpt_mugen_body(body_key):
    """
    Hand-crafted pure pixel-art Jump Ultimate Stars / MUGEN 3/4-right base male bodies
    with ZERO JPEG noise, crisp V-taper silhouettes, REAL transparent daylight gap between
    near arm and torso, explicit INK divider seam between chest and far arm, and semantic
    part masks for 100%-accurate layered clothing.
    """
    cfg = {
        "slim": {
            "hy0": 7, "eyeY": 13, "mouthY": 16, "chinY": 18, "neckY": 19,
            "shoulderY": 21, "waistY": 35, "shortsBotY": 44, "botY": 61,
            "torso_rows": [
                (28, 36), (29, 36), (29, 36), (29, 35), (29, 35),  # y=21..25
                (29, 35), (29, 35), (30, 35), (30, 35), (30, 35),  # y=26..30
                (30, 35), (30, 35), (30, 35), (30, 35), (30, 35),  # y=31..35
            ],
            "near_arm": {
                22: (26, 27), 23: (25, 27), 24: (25, 26), 25: (24, 26),
                26: (24, 26), 27: (24, 26), 28: (23, 25), 29: (23, 25),
                30: (23, 24), 31: (23, 24), 32: (23, 24), 33: (23, 24),
                34: (23, 25), 35: (23, 25),
            },
            "near_hand": {36: (22, 25), 37: (22, 25), 38: (22, 25), 39: (23, 24)},
            "far_arm": {
                23: (37, 38), 24: (37, 38), 25: (37, 38), 26: (37, 38),
                27: (37, 38), 28: (37, 38), 29: (37, 38), 30: (37, 38),
                31: (37, 38), 32: (37, 38), 33: (37, 39), 34: (37, 39),
            },
            "far_hand": {35: (37, 39), 36: (37, 40), 37: (37, 40), 38: (37, 39)},
            "rightHand": [38, 37],
            "leftHand": [23, 37],
            "hips": {
                36: (29, 35), 37: (29, 36), 38: (29, 36), 39: (28, 36),
                40: (28, 36), 41: (28, 36),
            },
            "near_leg": {
                41: (28, 31), 42: (28, 31), 43: (28, 31), 44: (27, 30),
                45: (27, 30), 46: (27, 29), 47: (27, 29), 48: (26, 29),
                49: (26, 28), 50: (26, 28), 51: (26, 28), 52: (25, 28),
                53: (25, 27), 54: (25, 27), 55: (25, 27), 56: (25, 27),
                57: (25, 27), 58: (25, 27),
            },
            "far_leg": {
                41: (33, 36), 42: (33, 36), 43: (33, 36), 44: (33, 36),
                45: (33, 36), 46: (34, 37), 47: (34, 37), 48: (34, 37),
                49: (34, 37), 50: (35, 37), 51: (35, 37), 52: (35, 37),
                53: (35, 37), 54: (35, 37), 55: (35, 37), 56: (35, 37),
                57: (35, 37), 58: (35, 37),
            },
            "near_foot": {59: (24, 28), 60: (24, 29), 61: (23, 29)},
            "far_foot":  {59: (35, 39), 60: (35, 40), 61: (35, 40)},
            "waistSpan": [29, 35],
        },
        "medium": {
            "hy0": 5, "eyeY": 11, "mouthY": 14, "chinY": 16, "neckY": 17,
            "shoulderY": 19, "waistY": 34, "shortsBotY": 44, "botY": 61,
            "torso_rows": [
                (27, 36), (27, 37), (28, 37), (28, 36), (28, 36),  # y=19..23
                (28, 36), (28, 36), (28, 36), (29, 36), (29, 36),  # y=24..28
                (29, 36), (29, 36), (29, 36), (29, 36), (29, 36),  # y=29..33
                (29, 36),                                           # y=34
            ],
            "near_arm": {
                20: (25, 26), 21: (24, 26), 22: (23, 25), 23: (23, 25),
                24: (22, 25), 25: (22, 25), 26: (22, 24), 27: (22, 24),
                28: (22, 24), 29: (22, 24), 30: (22, 24), 31: (22, 24),
                32: (22, 24), 33: (22, 25),
            },
            "near_hand": {34: (21, 25), 35: (21, 25), 36: (21, 25), 37: (21, 25), 38: (22, 24)},
            "far_arm": {
                21: (38, 39), 22: (38, 40), 23: (38, 40), 24: (38, 40),
                25: (38, 40), 26: (38, 40), 27: (38, 40), 28: (38, 40),
                29: (38, 40), 30: (38, 40), 31: (38, 40), 32: (38, 40),
                33: (38, 40),
            },
            "far_hand": {34: (38, 41), 35: (38, 41), 36: (38, 41), 37: (38, 41), 38: (38, 40)},
            "rightHand": [39, 36],
            "leftHand": [23, 36],
            "hips": {
                35: (29, 36), 36: (28, 36), 37: (28, 37), 38: (28, 37),
                39: (27, 37), 40: (27, 37),
            },
            "near_leg": {
                40: (27, 31), 41: (27, 31), 42: (27, 31), 43: (26, 30),
                44: (26, 30), 45: (26, 30), 46: (26, 29), 47: (26, 29),
                48: (26, 29), 49: (25, 29), 50: (25, 28), 51: (25, 28),
                52: (25, 28), 53: (24, 28), 54: (24, 27), 55: (24, 27),
                56: (24, 27), 57: (24, 27), 58: (24, 27),
            },
            "far_leg": {
                40: (33, 37), 41: (33, 37), 42: (33, 37), 43: (33, 37),
                44: (33, 37), 45: (34, 38), 46: (34, 38), 47: (34, 38),
                48: (34, 38), 49: (34, 38), 50: (35, 38), 51: (35, 38),
                52: (35, 38), 53: (35, 38), 54: (35, 38), 55: (35, 38),
                56: (35, 38), 57: (35, 38), 58: (35, 38),
            },
            "near_foot": {59: (23, 28), 60: (23, 29), 61: (22, 29)},
            "far_foot":  {59: (35, 40), 60: (35, 41), 61: (35, 41)},
            "waistSpan": [28, 36],
        },
        "heavy": {
            "hy0": 3, "eyeY": 9, "mouthY": 12, "chinY": 14, "neckY": 15,
            "shoulderY": 17, "waistY": 33, "shortsBotY": 44, "botY": 61,
            # Broad heroic V-taper chest (NOT a bloated barrel!)
            "torso_rows": [
                (26, 37), (26, 38), (26, 38), (26, 38), (27, 38),  # y=17..21
                (27, 38), (27, 37), (27, 37), (27, 37), (28, 37),  # y=22..26
                (28, 37), (28, 36), (28, 36), (28, 36), (28, 36),  # y=27..31
                (28, 36), (28, 36),                                 # y=32..33
            ],
            "near_arm": {
                18: (24, 25), 19: (22, 25), 20: (21, 24), 21: (20, 24),
                22: (20, 24), 23: (20, 24), 24: (20, 23), 25: (20, 23),
                26: (20, 23), 27: (20, 23), 28: (20, 23), 29: (20, 23),
                30: (20, 23), 31: (20, 23), 32: (20, 24),
            },
            "near_hand": {33: (19, 24), 34: (19, 24), 35: (19, 24), 36: (19, 24), 37: (20, 23)},
            "far_arm": {
                19: (39, 41), 20: (39, 42), 21: (39, 42), 22: (39, 42),
                23: (39, 42), 24: (39, 42), 25: (39, 42), 26: (39, 42),
                27: (39, 42), 28: (39, 42), 29: (39, 42), 30: (39, 42),
                31: (39, 42), 32: (39, 43),
            },
            "far_hand": {33: (39, 43), 34: (39, 43), 35: (39, 43), 36: (39, 43), 37: (40, 42)},
            "rightHand": [41, 35],
            "leftHand": [21, 35],
            "hips": {
                34: (27, 36), 35: (27, 37), 36: (26, 37), 37: (26, 37),
                38: (26, 38), 39: (26, 38), 40: (25, 38),
            },
            "near_leg": {
                40: (25, 30), 41: (25, 30), 42: (25, 30), 43: (25, 30),
                44: (24, 29), 45: (24, 29), 46: (24, 29), 47: (24, 29),
                48: (24, 29), 49: (24, 28), 50: (24, 28), 51: (23, 28),
                52: (23, 28), 53: (23, 27), 54: (23, 27), 55: (23, 27),
                56: (23, 27), 57: (23, 27), 58: (23, 27),
            },
            "far_leg": {
                40: (33, 38), 41: (33, 38), 42: (33, 38), 43: (34, 39),
                44: (34, 39), 45: (34, 39), 46: (34, 39), 47: (34, 39),
                48: (34, 39), 49: (35, 39), 50: (35, 39), 51: (35, 39),
                52: (35, 39), 53: (35, 39), 54: (35, 39), 55: (35, 39),
                56: (35, 39), 57: (35, 39), 58: (35, 39),
            },
            "near_foot": {59: (22, 28), 60: (22, 29), 61: (21, 29)},
            "far_foot":  {59: (35, 41), 60: (35, 42), 61: (35, 42)},
            "waistSpan": [27, 36],
        },
    }[body_key]

    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    px = canvas.load()

    parts = {
        "torso": set(),
        "near_arm": set(),
        "far_arm": set(),
        "near_hand": set(),
        "far_hand": set(),
        "arm_torso_seam": set(),
        "hips": set(),
        "near_leg": set(),
        "far_leg": set(),
        "near_foot": set(),
        "far_foot": set(),
        "legs_all": set(),
    }

    sy = cfg["shoulderY"]
    wy = cfg["waistY"]
    sbot = cfg["shortsBotY"]
    bot_y = cfg["botY"]
    wx0, wx1 = cfg["waistSpan"]
    wcx = (wx0 + wx1) / 2.0

    # 1) Torso + crisp JUS chest/abs muscular shading
    torso_by_y = {}
    for idx, (lx, rx) in enumerate(cfg["torso_rows"]):
        y = sy + idx
        torso_by_y[y] = (lx, rx)
        for x in range(lx, rx + 1):
            parts["torso"].add((x, y))
            nx = (x - lx) / max(1, rx - lx)
            ny = idx / max(1, len(cfg["torso_rows"]) - 1)
            # Clean MUGEN anime chest shading: highlight on upper-right pecs, core shadow on left ribs
            if idx == 0 and abs(x - wcx) <= 2:
                col = rgba(SKIN_RAMP[2])  # collarbone hollow
            elif idx in (3, 4) and ((body_key == "heavy" and (x == int(wcx) or abs(x - wcx) > 3)) or (body_key == "medium" and x == int(wcx))):
                col = rgba(SKIN_RAMP[2])  # pec crease
            elif idx == 4 and abs(x - wcx) >= 1 and abs(x - wcx) <= (rx - lx) * 0.42:
                col = rgba(SKIN_RAMP[2])  # lower pec shade
            elif idx in (6, 8, 10) and body_key != "slim" and abs(x - wcx) <= 2:
                col = rgba(SKIN_RAMP[2])  # clean ab ticks
            elif x == lx:
                col = rgba(SKIN_RAMP[3]) if ny > 0.25 else rgba(SKIN_RAMP[2])
            elif x == lx + 1 and ny > 0.2:
                col = rgba(SKIN_RAMP[2])
            elif nx >= 0.56 and ny <= 0.62:
                col = rgba(SKIN_RAMP[0])
            elif nx >= 0.30 and ny <= 0.85:
                col = rgba(SKIN_RAMP[1])
            else:
                col = rgba(SKIN_RAMP[2])
            px[x, y] = col

    # 2) Near arm (viewer's LEFT) + deltoid shoulder cap + real daylight gap!
    for y, (lx, rx) in cfg["near_arm"].items():
        # Connect shoulder smoothly on top 2 rows and draw INK armpit divider right between shoulder and torso
        t_lr = torso_by_y.get(y)
        for x in range(lx, rx + 1):
            parts["near_arm"].add((x, y))
            nx = (x - lx) / max(1, rx - lx)
            ny = (y - sy) / max(1, wy - sy)
            if y <= sy + 2 and nx >= 0.45:
                col = rgba(SKIN_RAMP[0])  # sunlit deltoid cap
            elif x == rx and y >= sy + 3:
                col = rgba(SKIN_RAMP[3])  # inner arm shadow
            elif x == lx:
                col = rgba(SKIN_RAMP[2])
            elif nx >= 0.45 and ny <= 0.7:
                col = rgba(SKIN_RAMP[0])
            else:
                col = rgba(SKIN_RAMP[1])
            px[x, y] = col
        if t_lr and y <= sy + 3:
            # Fill bridge ONLY inside the upper armpit seam row as crisp INK so torso & near arm stay cleanly split
            for sx in range(rx + 1, t_lr[0]):
                parts["arm_torso_seam"].add((sx, y))
                px[sx, y] = INK
            if rx + 1 == t_lr[0] and y in (sy + 1, sy + 2, sy + 3):
                parts["arm_torso_seam"].add((t_lr[0], y))
                px[t_lr[0], y] = INK

    # 3) Far arm (viewer's RIGHT) + MANDATORY INK vertical chest-vs-arm seam!
    for y, (lx, rx) in cfg["far_arm"].items():
        t_lr = torso_by_y.get(y)
        # Draw explicit INK chest contour right between torso right edge and far arm left edge
        if t_lr:
            seam_x = t_lr[1] + 1
            if seam_x < lx:
                for sx in range(seam_x, lx):
                    parts["arm_torso_seam"].add((sx, y))
                    px[sx, y] = INK
            elif seam_x == lx:
                parts["arm_torso_seam"].add((t_lr[1], y))
                px[t_lr[1], y] = INK
        for x in range(lx, rx + 1):
            parts["far_arm"].add((x, y))
            nx = (x - lx) / max(1, rx - lx)
            if x == lx:
                col = rgba(SKIN_RAMP[2])
            elif nx >= 0.55 and y <= wy - 2:
                col = rgba(SKIN_RAMP[0])
            else:
                col = rgba(SKIN_RAMP[1])
            px[x, y] = col

    # Also enforce INK along the upper chest contour seam directly beside torso edge at waist transition
    for y in range(sy + 2, wy + 1):
        t_lr = torso_by_y.get(y)
        if t_lr and y in cfg["far_arm"]:
            fx0 = cfg["far_arm"][y][0]
            if fx0 - 1 > t_lr[1]:
                parts["arm_torso_seam"].add((t_lr[1] + 1, y))
                px[t_lr[1] + 1, y] = INK

    # 4) Clenched MUGEN fists (near_hand & far_hand)
    for key_h in ("near_hand", "far_hand"):
        ys = sorted(cfg[key_h].keys())
        for yi, y in enumerate(ys):
            lx, rx = cfg[key_h][y]
            for x in range(lx, rx + 1):
                parts[key_h].add((x, y))
                if yi == 0:
                    px[x, y] = rgba(SKIN_RAMP[2])  # wrist crease
                elif yi == len(ys) - 1:
                    px[x, y] = rgba(SKIN_RAMP[3])  # bottom knuckle edge
                elif x == rx and key_h == "far_hand":
                    px[x, y] = rgba(SKIN_RAMP[0])
                elif x == lx:
                    px[x, y] = rgba(SKIN_RAMP[2])
                elif yi == 2 and x in (lx + 1, rx - 1):
                    px[x, y] = rgba(SKIN_RAMP[2])  # curled finger line
                else:
                    px[x, y] = rgba(SKIN_RAMP[0]) if yi == 1 else rgba(SKIN_RAMP[1])

    # 5) Hips + legs + feet (default bare body wears clean charcoal shorts on hips & upper thighs)
    for y, (lx, rx) in cfg["hips"].items():
        for x in range(lx, rx + 1):
            parts["hips"].add((x, y))
            parts["legs_all"].add((x, y))
            nx = (x - lx) / max(1, rx - lx)
            if y == wy + 1:
                px[x, y] = DARK_SH
            elif x <= lx + 1:
                px[x, y] = DARK_SH
            elif nx >= 0.55:
                px[x, y] = DARK_HI
            else:
                px[x, y] = DARK_MID

    for leg_key in ("near_leg", "far_leg"):
        for y, (lx, rx) in cfg[leg_key].items():
            for x in range(lx, rx + 1):
                parts[leg_key].add((x, y))
                parts["legs_all"].add((x, y))
                nx = (x - lx) / max(1, rx - lx)
                if y <= sbot:
                    # Default neutral charcoal shorts covering upper thighs
                    if y == sbot:
                        px[x, y] = DARK_SH
                    elif x == lx:
                        px[x, y] = DARK_SH
                    elif nx >= 0.55:
                        px[x, y] = DARK_HI
                    else:
                        px[x, y] = DARK_MID
                else:
                    if x == lx:
                        px[x, y] = rgba(SKIN_RAMP[2])
                    elif nx >= 0.55 and leg_key == "far_leg":
                        px[x, y] = rgba(SKIN_RAMP[0])
                    else:
                        px[x, y] = rgba(SKIN_RAMP[1])

    for foot_key in ("near_foot", "far_foot"):
        ys = sorted(cfg[foot_key].keys())
        for yi, y in enumerate(ys):
            lx, rx = cfg[foot_key][y]
            for x in range(lx, rx + 1):
                parts[foot_key].add((x, y))
                parts["legs_all"].add((x, y))
                if yi == len(ys) - 1:
                    px[x, y] = rgba(SKIN_RAMP[3])
                elif x >= rx - 1 and yi == 1:
                    px[x, y] = rgba(SKIN_RAMP[0])
                elif x == lx:
                    px[x, y] = rgba(SKIN_RAMP[2])
                else:
                    px[x, y] = rgba(SKIN_RAMP[1])

    # 6) Crisp 11x12 MUGEN 3/4-right head + shaded neck
    sculpt_mugen_head(canvas, body_key)

    hy0 = cfg["hy0"]
    anchors = {
        "key": body_key,
        "topY": hy0,
        "bottomY": bot_y,
        "headBox": [27, hy0, 37, cfg["chinY"]],
        "headCenter": [32, hy0 + 6],
        "faceCenterX": 33,
        "eyeY": cfg["eyeY"],
        "mouthY": cfg["mouthY"],
        "chinY": cfg["chinY"],
        "neckY": cfg["neckY"],
        "shoulderY": sy,
        "chestY": sy + 4,
        "waistY": wy,
        "waistSpan": [wx0, wx1],
        "shortsBotY": sbot,
        "ankleY": bot_y - 3,
        "rightHand": cfg["rightHand"],
        "leftHand": cfg["leftHand"],
        "frontFoot": [cfg["far_foot"][60][1] - 2, 60],
    }
    return canvas, anchors, parts


def row_span(im, y, x0=0, x1=CELL):
    px = im.load()
    xs = [x for x in range(x0, x1) if px[x, y][3] > 0]
    if not xs:
        return None
    return (min(xs), max(xs))


def row_non_shorts_skin_span(im, y):
    px = im.load()
    skin_set = set(SKIN_RAMP)
    xs = [x for x in range(CELL) if px[x, y][:3] in skin_set and px[x, y][3] > 0]
    if not xs:
        return None
    return (min(xs), max(xs))


def detect_body_anchors(im, body_key):
    px = im.load()
    skin_set = set(SKIN_RAMP)
    shorts_set = {DARK_HI[:3], DARK_MID[:3], DARK_SH[:3]}

    ys = [y for y in range(CELL) if any(px[x, y][3] > 0 for x in range(CELL))]
    top_y, bot_y = min(ys), max(ys)

    widths = []
    for y in range(top_y, min(bot_y, top_y + 24)):
        sp = row_span(im, y)
        widths.append((y, (sp[1] - sp[0] + 1) if sp else 0, sp))
    head_peak_y, head_peak_w, _ = max(widths[:11], key=lambda t: t[1])
    neck_cand = [t for t in widths if t[0] > head_peak_y and t[0] <= head_peak_y + 10]
    neck_y, neck_w, neck_sp = min(neck_cand, key=lambda t: t[1]) if neck_cand else (top_y + 12, 6, (29, 34))

    head_rows = [row_span(im, y) for y in range(top_y, neck_y)]
    head_rows = [r for r in head_rows if r]
    hx0 = min(r[0] for r in head_rows)
    hx1 = max(r[1] for r in head_rows)
    head_cx = round((hx0 + hx1) / 2)
    face_cx = head_cx + 1
    head_h = neck_y - top_y
    eye_y = top_y + round(head_h * 0.48)
    mouth_y = top_y + round(head_h * 0.78)

    shorts_ys = [y for y in range(CELL) if sum(1 for x in range(CELL) if px[x, y][:3] in shorts_set) >= 4]
    waist_y = min(shorts_ys) if shorts_ys else (top_y + round((bot_y - top_y) * 0.50))
    shorts_bot_y = max(shorts_ys) if shorts_ys else (top_y + round((bot_y - top_y) * 0.75))

    shoulder_y = neck_y + 2
    waist_sp = row_span(im, waist_y) or (26, 38)
    chest_y = neck_y + max(3, round((waist_y - neck_y) * 0.35))

    def runs_on_row(y, only_opaque=True):
        runs = []
        start = None
        for x in range(CELL):
            hit = px[x, y][3] > 0 if only_opaque else (px[x, y][:3] in skin_set)
            if hit and start is None:
                start = x
            elif not hit and start is not None:
                runs.append((start, x - 1))
                start = None
        if start is not None:
            runs.append((start, CELL - 1))
        return runs

    hand_y = waist_y + 2
    r_runs = runs_on_row(hand_y, only_opaque=True)
    right_hand = (r_runs[-1][1] - 1, hand_y) if r_runs else (waist_sp[1] + 2, hand_y)
    max_rx = 0
    for y in range(shoulder_y + 2, min(CELL, waist_y + 5)):
        rs = runs_on_row(y, only_opaque=False)
        for rx0, rx1 in rs:
            if rx1 > max_rx and (y >= waist_y - 2):
                max_rx = rx1
                right_hand = (rx1 - 1, y)

    left_hand_sp = row_span(im, min(CELL - 1, waist_y + 3))
    left_hand = (left_hand_sp[0] + 1, waist_y + 3) if left_hand_sp else (20, waist_y + 3)

    # Hard-validated unified 13x13 head anchors for all 3 bodies (exact offsets: slim=[0,+2], med=[0,0], heavy=[0,-2])
    verified = {
        "slim":   {"headBox": [26, 7, 38, 19], "eyeY": 13, "mouthY": 16, "chinY": 19, "neckY": 20, "shoulderY": 22, "waistY": 34, "waistSpan": [29, 38], "shortsBotY": 46, "rightHand": [39, 39], "leftHand": [24, 39], "frontFoot": [37, 60]},
        "medium": {"headBox": [26, 5, 38, 17], "eyeY": 11, "mouthY": 14, "chinY": 17, "neckY": 18, "shoulderY": 20, "waistY": 34, "waistSpan": [28, 39], "shortsBotY": 46, "rightHand": [40, 38], "leftHand": [24, 39], "frontFoot": [37, 60]},
        "heavy":  {"headBox": [26, 3, 38, 15], "eyeY": 9,  "mouthY": 12, "chinY": 15, "neckY": 16, "shoulderY": 18, "waistY": 33, "waistSpan": [26, 40], "shortsBotY": 46, "rightHand": [43, 37], "leftHand": [22, 39], "frontFoot": [38, 60]},
    }
    if body_key in verified:
        v = verified[body_key]
        hx0, hy0, hx1, hy1 = v["headBox"]
        hcx = 32
        return {
            "key": body_key,
            "topY": top_y,
            "bottomY": bot_y,
            "headBox": v["headBox"],
            "headCenter": [hcx, (hy0 + hy1) // 2],
            "faceCenterX": 33,
            "eyeY": v["eyeY"],
            "mouthY": v["mouthY"],
            "chinY": v["chinY"],
            "neckY": v["neckY"],
            "shoulderY": v["shoulderY"],
            "chestY": v["shoulderY"] + 4,
            "waistY": v["waistY"],
            "waistSpan": v["waistSpan"],
            "shortsBotY": v["shortsBotY"],
            "ankleY": bot_y - 3,
            "rightHand": v["rightHand"],
            "leftHand": v["leftHand"],
            "frontFoot": v["frontFoot"],
        }

    return {
        "key": body_key,
        "topY": top_y,
        "bottomY": bot_y,
        "headBox": [hx0, top_y, hx1, neck_y - 1],
        "headCenter": [head_cx, top_y + head_h // 2],
        "faceCenterX": face_cx,
        "eyeY": eye_y,
        "mouthY": mouth_y,
        "chinY": neck_y - 1,
        "neckY": neck_y,
        "shoulderY": shoulder_y,
        "chestY": chest_y,
        "waistY": waist_y,
        "waistSpan": [waist_sp[0], waist_sp[1]],
        "shortsBotY": shorts_bot_y,
        "ankleY": bot_y - 3,
        "rightHand": [right_hand[0], right_hand[1]],
        "leftHand": [left_hand[0], left_hand[1]],
        "frontFoot": [waist_sp[1] - 2, bot_y - 2],
    }


def extract_torso_core_mask(body_im, anchors):
    """Separates the torso core columns cleanly from hanging side arms."""
    px = body_im.load()
    wx0, wx1 = anchors["waistSpan"]
    pad_sh = 1 if anchors["key"] == "slim" else (2 if anchors["key"] == "medium" else 3)
    torso_mask = set()
    arm_mask = set()
    all_mask = set()
    y_start = anchors["neckY"] + 1
    y_end = anchors["waistY"] + 1

    for y in range(y_start, y_end):
        row_xs = [x for x in range(CELL) if px[x, y][3] > 0]
        if not row_xs:
            continue
        for x in row_xs:
            all_mask.add((x, y))
        runs = []
        s = p = row_xs[0]
        for x in row_xs[1:]:
            if x > p + 1:
                runs.append((s, p))
                s = x
            p = x
        runs.append((s, p))
        if len(runs) >= 2:
            wcx = (wx0 + wx1) / 2
            core_run = min(runs, key=lambda rn: abs(((rn[0] + rn[1]) / 2) - wcx))
            for x in range(core_run[0], core_run[1] + 1):
                if x < wx0 - pad_sh - 1:
                    arm_mask.add((x, y))
                else:
                    torso_mask.add((x, y))
            for rn in runs:
                if rn != core_run:
                    for x in range(rn[0], rn[1] + 1):
                        arm_mask.add((x, y))
        else:
            shoulder_zone = y <= anchors["shoulderY"] + 3
            for x in row_xs:
                lbound = wx0 - (pad_sh if shoulder_zone else 1)
                rbound = wx1 + (pad_sh if shoulder_zone else 1)
                if lbound <= x <= rbound:
                    torso_mask.add((x, y))
                else:
                    arm_mask.add((x, y))
    for y in range(anchors["waistY"] + 1, min(CELL, anchors["shortsBotY"] + 2)):
        for x in range(CELL):
            if px[x, y][3] > 0 and (x < wx0 - 1 or x > wx1 + 1):
                if px[x, y][:3] not in {DARK_HI[:3], DARK_MID[:3], DARK_SH[:3]}:
                    arm_mask.add((x, y))
    return torso_mask, arm_mask, all_mask


def shade_ramp_2d(ramp, nx, ny, bias=0.0):
    """Smooth upper-right 2D anime cel shading (eliminates vertical barcode stripes)."""
    nx = max(0.0, min(1.0, nx))
    ny = max(0.0, min(1.0, ny))
    t = nx * 0.42 + (1.0 - ny) * 0.48 + bias
    if t >= 0.72:
        return rgba(ramp[0])
    if t >= 0.42:
        return rgba(ramp[1])
    if t >= 0.18:
        return rgba(ramp[2])
    return rgba(ramp[3])


def shade_primary(rel_x, rel_y, w=12, lum_bias=0, h=14):
    return shade_ramp_2d(PRIMARY_RAMP, rel_x / max(1, w), rel_y / max(1, h), lum_bias)


def shade_secondary(rel_x, w=12, bias=0, rel_y=4, h=14):
    return shade_ramp_2d(SECONDARY_RAMP, rel_x / max(1, w), rel_y / max(1, h), bias)


def shade_fixed(hi, mid, sh, rel_x, w=12, rel_y=4, h=14):
    nx = max(0.0, min(1.0, rel_x / max(1, w)))
    ny = max(0.0, min(1.0, rel_y / max(1, h)))
    t = nx * 0.44 + (1.0 - ny) * 0.46
    if t >= 0.68:
        return hi
    if t >= 0.34:
        return mid
    return sh


def build_hair_cell(cell_rgb, target_h, head_box, mode="front", dx=0, dy=0, max_w=28, keep_back_split=False):
    """Downscale generated greyscale hairpiece to PRIMARY_RAMP, anchored to 11x12 MUGEN headBox."""
    clean = remove_bg_bfs(cell_rgb, strict_green=False, remove_holes=True)
    clean = keep_largest_components(clean, min_ratio=0.04, max_keep=4)
    small = downscale_fit_height(clean, target_h, max_w=max_w, threshold=0.40)
    small = strip_outer_dark_outline(small, lum_thresh=64)
    small = crop_alpha(small)
    sw, sh = small.size
    sp = small.load()

    hx0, hy0, hx1, hy1 = head_box
    hcx = (hx0 + hx1) // 2

    lums = sorted([
        0.299 * sp[x, y][0] + 0.587 * sp[x, y][1] + 0.114 * sp[x, y][2]
        for y in range(sh) for x in range(sw) if sp[x, y][3] > 0
    ])
    if len(lums) >= 8:
        p1 = lums[int(len(lums) * 0.22)]
        p2 = lums[int(len(lums) * 0.52)]
        p3 = lums[int(len(lums) * 0.80)]
    else:
        p1, p2, p3 = 65, 115, 175

    ox = hcx - sw // 2 + dx
    oy = hy0 - 3 + dy

    front_im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    back_im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    fp = front_im.load()
    bp = back_im.load()

    eye_y = hy0 + 6
    for y in range(sh):
        for x in range(sw):
            r, g, b, a = sp[x, y]
            if a == 0:
                continue
            tx, ty = ox + x, oy + y
            if not (0 <= tx < CELL and 0 <= ty < CELL):
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if lum < 30:
                col = INK
            elif lum >= p3:
                col = rgba(PRIMARY_RAMP[0])
            elif lum >= p2:
                col = rgba(PRIMARY_RAMP[1])
            elif lum >= p1:
                col = rgba(PRIMARY_RAMP[2])
            else:
                col = rgba(PRIMARY_RAMP[3])

            # Keep lower back hair flowing behind body/shoulders
            if keep_back_split and ty >= hy1 - 1:
                bp[tx, ty] = col
                if tx <= hx0 + 1:
                    fp[tx, ty] = col
            elif 30 <= tx <= 37 and eye_y <= ty <= eye_y + 4:
                # Never blot out MUGEN 3/4 eyes, nose, or mouth!
                if tx <= 30 and ty <= eye_y + 2:
                    fp[tx, ty] = col
                else:
                    bp[tx, ty] = col
            elif tx <= hx0 and ty >= hy0 + 4:
                bp[tx, ty] = col
                fp[tx, ty] = col
            else:
                fp[tx, ty] = col

    return front_im, back_im


def build_hat_cell(cell_rgb, head_box, target_w, dy=0, dx=0):
    clean = remove_bg_bfs(cell_rgb, strict_green=False, remove_holes=True)
    clean = keep_largest_components(clean, min_ratio=0.05, max_keep=3)
    cc = crop_alpha(clean)
    cw, ch = cc.size
    scale = target_w / max(1, cw)
    tw = max(1, target_w)
    th = max(1, round(ch * scale))
    small = downscale_hard(cc, tw, th, threshold=0.40)
    small = strip_outer_dark_outline(small, lum_thresh=55)
    small = quantize_palette(small, k=12)
    small = crop_alpha(small)
    sw, sh = small.size

    hx0, hy0, hx1, hy1 = head_box
    hcx = (hx0 + hx1) // 2
    ox = hcx - sw // 2 + dx
    # Sit cleanly on the crown/forehead ABOVE MUGEN eyebrows & eyes (y=10..12)
    oy = hy0 + 3 - sh + dy

    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    out.paste(small, (ox, oy), small)
    return out


def build_weapon_cell(cell_rgb, target_h, hand_anchor, mode="hand", strict_green=False, dx=0, dy=0, rot=0, max_w=28):
    clean = remove_bg_bfs(cell_rgb, strict_green=strict_green, remove_holes=not strict_green)
    clean = keep_largest_components(clean, min_ratio=0.04, max_keep=4)
    if rot:
        clean = clean.rotate(rot, expand=True, resample=Image.NEAREST)
    small = downscale_fit_height(clean, target_h, max_w=max_w, threshold=0.38)
    small = strip_outer_dark_outline(small, lum_thresh=48)
    small = quantize_palette(small, k=12)
    small = crop_alpha(small)
    sw, sh = small.size

    hx, hy = hand_anchor
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    if mode == "fist":
        ox = hx - sw // 2 + dx
        oy = hy - sh // 2 + dy
    elif mode == "sword":
        ox = hx - 2 + dx
        oy = hy - sh + 4 + dy
    elif mode == "pistol":
        ox = hx - 2 + dx
        oy = hy - sh + 5 + dy
    elif mode == "bag":
        ox = hx - sw // 2 - 4 + dx
        oy = hy - 2 + dy
    elif mode == "staff":
        ox = hx - 4 + dx
        oy = hy - sh + 8 + dy
    elif mode == "boot":
        ox = hx - sw // 2 + dx
        oy = hy - sh + 2 + dy
    else:
        ox = hx - sw // 2 + dx
        oy = hy - sh + 3 + dy

    ox = max(1, min(CELL - sw - 1, ox))
    oy = max(1, min(CELL - sh - 1, oy))
    out.paste(small, (ox, oy), small)
    return out


# ---------------------------------------------------------------------------
# Procedural pixel-perfect facial features (eyes, beards, accessories)
# ---------------------------------------------------------------------------
def build_eyes_sheet(med_anchors):
    """8x1 sheet of authentic MUGEN / Jump Ultimate Stars 3/4-right faces (compact 2x2 eyes + subtle anime mouths)."""
    # Medium head [27..37, 5..16]: near eye x=31..32, nose x=34, far eye x=35..36, ey=11, my=14
    ey = med_anchors["eyeY"]
    my = med_anchors["mouthY"]
    sheet = Image.new("RGBA", (CELL * 8, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def put(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    iris_hi = rgba(PRIMARY_RAMP[0])
    iris_mid = rgba(PRIMARY_RAMP[1])
    iris_dk = rgba(PRIMARY_RAMP[2])
    mouth_dk = rgba(SKIN_RAMP[3])
    mouth_in = (156, 68, 62, 255)
    nose_col = rgba(SKIN_RAMP[2])

    for idx in range(8):
        # Authentic subtle 1px MUGEN nose ridge shadow (right side of face bridge)
        put(idx, 34, ey + 1, nose_col)

        if idx == 0:  # Determinado (classic Luffy/Ace/Shanks 3/4 confident smirk)
            for x in (30, 31, 32): put(idx, x, ey - 1, INK)
            for x in (35, 36, 37): put(idx, x, ey - 1, INK)
            put(idx, 31, ey, WHITE_HI); put(idx, 32, ey, iris_dk)
            put(idx, 31, ey + 1, WHITE_MID); put(idx, 32, ey + 1, INK)
            put(idx, 35, ey, iris_dk); put(idx, 36, ey, WHITE_HI)
            put(idx, 35, ey + 1, INK); put(idx, 36, ey + 1, WHITE_MID)
            put(idx, 32, my, mouth_dk); put(idx, 33, my, mouth_dk); put(idx, 34, my, INK)

        elif idx == 1:  # Feroz (Zoro-style sharp V brows + intense narrow glare + taut frown)
            put(idx, 30, ey - 2, INK); put(idx, 31, ey - 1, INK); put(idx, 32, ey - 1, INK); put(idx, 33, ey, INK)
            put(idx, 35, ey - 1, INK); put(idx, 36, ey - 1, INK); put(idx, 37, ey - 2, INK)
            put(idx, 31, ey, INK); put(idx, 32, ey, iris_mid)
            put(idx, 31, ey + 1, WHITE_HI); put(idx, 32, ey + 1, INK)
            put(idx, 35, ey, iris_mid); put(idx, 36, ey, INK)
            put(idx, 35, ey + 1, INK); put(idx, 36, ey + 1, WHITE_HI)
            put(idx, 31, my + 1, mouth_dk); put(idx, 32, my, mouth_dk); put(idx, 33, my, INK); put(idx, 34, my, mouth_dk)

        elif idx == 2:  # Falcão (Mihawk-style hooded brows, piercing ringed iris + glint, stoic line)
            for x in (30, 31, 32, 33): put(idx, x, ey - 1, INK)
            for x in (35, 36, 37): put(idx, x, ey - 1, INK)
            put(idx, 31, ey, iris_hi); put(idx, 32, ey, INK)
            put(idx, 31, ey + 1, WHITE_HI); put(idx, 32, ey + 1, iris_mid)
            put(idx, 35, ey, INK); put(idx, 36, ey, iris_hi)
            put(idx, 35, ey + 1, iris_mid); put(idx, 36, ey + 1, WHITE_HI)
            put(idx, 32, my, mouth_dk); put(idx, 33, my, mouth_dk); put(idx, 34, my, mouth_dk)

        elif idx == 3:  # Sorridente (raised brows + bright eyes + crisp compact Luffy 3x1 white grin!)
            for x in (30, 31, 32): put(idx, x, ey - 2, INK)
            for x in (35, 36): put(idx, x, ey - 2, INK)
            put(idx, 31, ey, WHITE_HI); put(idx, 32, ey, iris_mid)
            put(idx, 31, ey + 1, WHITE_HI); put(idx, 32, ey + 1, INK)
            put(idx, 35, ey, iris_mid); put(idx, 36, ey, WHITE_HI)
            put(idx, 35, ey + 1, INK); put(idx, 36, ey + 1, WHITE_HI)
            # Crisp Luffy grin (NO giant black box)
            put(idx, 31, my, mouth_dk)
            put(idx, 32, my, WHITE_HI); put(idx, 33, my, WHITE_HI); put(idx, 34, my, WHITE_HI)
            put(idx, 35, my - 1, mouth_dk)
            put(idx, 32, my + 1, mouth_dk); put(idx, 33, my + 1, mouth_dk); put(idx, 34, my + 1, mouth_dk)

        elif idx == 4:  # Brilhante (lively bright MUGEN eyes w/ catchlight + clean warm smile)
            for x in (30, 31, 32): put(idx, x, ey - 2, INK)
            for x in (35, 36): put(idx, x, ey - 2, INK)
            put(idx, 31, ey, WHITE_HI); put(idx, 32, ey, iris_hi)
            put(idx, 31, ey + 1, WHITE_HI); put(idx, 32, ey + 1, iris_mid)
            put(idx, 35, ey, iris_hi); put(idx, 36, ey, WHITE_HI)
            put(idx, 35, ey + 1, iris_mid); put(idx, 36, ey + 1, WHITE_HI)
            put(idx, 32, my, mouth_dk); put(idx, 33, my, mouth_in); put(idx, 34, my, mouth_dk)

        elif idx == 5:  # Malandro (asymmetric brow, half-lidded cool eyes, clean diagonal smirk)
            put(idx, 30, ey - 2, INK); put(idx, 31, ey - 2, INK); put(idx, 32, ey - 1, INK)
            put(idx, 35, ey - 1, INK); put(idx, 36, ey - 1, INK)
            for x in (31, 32): put(idx, x, ey, INK)
            for x in (35, 36): put(idx, x, ey, INK)
            put(idx, 31, ey + 1, WHITE_HI); put(idx, 32, ey + 1, iris_mid)
            put(idx, 35, ey + 1, iris_mid); put(idx, 36, ey + 1, WHITE_HI)
            put(idx, 32, my, INK); put(idx, 33, my, INK); put(idx, 34, my - 1, mouth_dk)

        elif idx == 6:  # Furioso (battle shout! V-brows, tight glare, compact 3x2 teeth over dark shout)
            put(idx, 30, ey - 2, INK); put(idx, 31, ey - 1, INK); put(idx, 32, ey - 1, INK); put(idx, 33, ey, INK)
            put(idx, 35, ey - 1, INK); put(idx, 36, ey - 2, INK)
            put(idx, 31, ey, WHITE_HI); put(idx, 32, ey, INK)
            put(idx, 31, ey + 1, WHITE_HI); put(idx, 32, ey + 1, iris_dk)
            put(idx, 35, ey, INK); put(idx, 36, ey, WHITE_HI)
            put(idx, 35, ey + 1, iris_dk); put(idx, 36, ey + 1, WHITE_HI)
            put(idx, 32, my, WHITE_HI); put(idx, 33, my, WHITE_HI); put(idx, 34, my, WHITE_HI)
            put(idx, 32, my + 1, mouth_in); put(idx, 33, my + 1, mouth_in); put(idx, 34, my + 1, mouth_in)
            put(idx, 31, my, mouth_dk); put(idx, 31, my + 1, mouth_dk)
            put(idx, 35, my, mouth_dk); put(idx, 35, my + 1, mouth_dk)

        else:  # Sereno (calm arched closed eyes + gentle 2px smile)
            put(idx, 30, ey - 2, INK); put(idx, 31, ey - 2, INK)
            put(idx, 35, ey - 2, INK); put(idx, 36, ey - 2, INK)
            put(idx, 30, ey, INK); put(idx, 31, ey - 1, INK); put(idx, 32, ey, INK)
            put(idx, 35, ey, INK); put(idx, 36, ey - 1, INK)
            put(idx, 32, my, mouth_dk); put(idx, 33, my, mouth_dk)

    return sheet


def build_beards_sheet(med_anchors):
    """10x1 sheet anchored to 11x12 MUGEN 3/4-right jaw (fcx=33, my=14, cy=16) with clear mouth cutout."""
    fcx = med_anchors["faceCenterX"]
    my = med_anchors["mouthY"]
    cy = med_anchors["chinY"]
    sheet = Image.new("RGBA", (CELL * 10, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    def pi(idx, x, y):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = INK

    # 0: Por Fazer (subtle stubble along 3/4-right jaw)
    for dx, dy, t in [(-4, 0, 2), (-3, 1, 3), (-2, 2, 2), (0, 2, 2), (2, 1, 3), (3, 0, 2), (-1, 2, 3)]:
        p(0, fcx + dx, my + dy, t)

    # 1: Bigode Fino (sleek upper lip mustache above mouth y=14)
    for dx, t in [(-2, 2), (-1, 1), (0, 0), (1, 0), (2, 1), (3, 2)]:
        p(1, fcx + dx, my - 1, t)

    # 2: Bigode Curvado (Whitebeard/Roger curved upward mustache, clear of eyes!)
    for dx, dy, t in [
        (-4, -1, 2), (-3, -1, 1), (-2, -1, 1), (-1, -1, 0), (0, -1, 0),
        (1, -1, 0), (2, -1, 1), (3, -1, 1), (4, -1, 2),
        (-5, -2, 1), (5, -2, 1)
    ]:
        p(2, fcx + dx, my + dy, t)

    # 3: Cavanhaque (clean chin goatee below mouth)
    for dx in (-1, 0, 1, 2): p(3, fcx + dx, my + 1, 1 if dx >= 0 else 2)
    for dx in (-1, 0, 1): p(3, fcx + dx, my + 2, 2 if dx < 0 else 1)
    p(3, fcx, cy + 1, 3)

    # 4: Barba no Queixo (clean jawline strap)
    for dx, dy, t in [
        (-4, -2, 2), (-4, -1, 2), (-4, 0, 2), (-3, 1, 2), (-2, 2, 1),
        (-1, 2, 1), (0, 2, 1), (1, 2, 1), (2, 1, 2), (3, 0, 2)
    ]:
        p(4, fcx + dx, my + dy, t)

    # 5: Barba Pirata (full shaped beard with CLEAR mouth gap at y=14!)
    for dy in range(-1, 5):
        for dx in range(-4, 5):
            if dy == -1 and -1 <= dx <= 2:
                p(5, fcx + dx, my + dy, 0 if 0 <= dx <= 1 else 1)
            elif dy == 0 and -1 <= dx <= 2:
                continue  # keep mouth expression visible!
            elif dy >= 0:
                max_span = 4 - max(0, dy - 1)
                if -max_span <= dx <= max_span:
                    tone = 0 if (dy == 1 and dx >= 1) else (1 if dx >= -1 else 2)
                    p(5, fcx + dx, my + dy, tone)
    for dx in (-1, 0, 1, 2):
        pi(5, fcx + dx, my + 5)

    # 6: Barba de Marinheiro (neat squared officer beard)
    for dy in range(1, 5):
        hw = 3 if dy <= 3 else 2
        for dx in range(-hw, hw + 1):
            tone = 0 if (dy == 1 and dx >= 0) else (1 if dy <= 2 else 2)
            p(6, fcx + dx, my + dy, tone)

    # 7: Costeletas (sharp 3/4 temple sideburns)
    for dy in range(-4, 2):
        p(7, fcx - 4, my + dy, 2)
        p(7, fcx - 3, my + dy, 1)
    for dy in range(-3, 1):
        p(7, fcx + 4, my + dy, 2)

    # 8: Trançada Dupla (mustache + twin hanging braids)
    for dx in range(-2, 4):
        p(8, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dy in range(2, 7):
        p(8, fcx - 1, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx, my + dy, 2 if dy % 2 == 0 else 3)
        p(8, fcx + 2, my + dy, 1 if dy % 2 == 0 else 2)

    # 9: Barba Real (full pointed royal beard + mustache)
    for dx in range(-3, 4):
        p(9, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dy in range(1, 7):
        hw = max(1, 3 - (dy // 2))
        for dx in range(-hw, hw + 1):
            tone = 0 if (dy <= 2 and dx >= 0) else (1 if dy <= 3 else 2)
            p(9, fcx + dx, my + dy, tone)
    return sheet


def build_accessories_sheet(med_anchors):
    """12x1 sheet aligned to 11x12 MUGEN 3/4-right face (near eye 31..32, nose 34, far eye 35..36, ear 27)."""
    fcx = med_anchors["faceCenterX"]
    ey = med_anchors["eyeY"]
    my = med_anchors["mouthY"]
    hx0, hy0, hx1, hy1 = med_anchors["headBox"]
    sheet = Image.new("RGBA", (CELL * 12, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    # 0: Cicatriz na Bochecha (Luffy-style under near eye)
    p(0, 30, ey + 2, SCAR_COLOR); p(0, 31, ey + 2, SCAR_COLOR); p(0, 32, ey + 2, SCAR_COLOR); p(0, 31, ey + 3, SCAR_DARK)
    # 1: Cicatriz vertical no olho (Zoro-style)
    for dy in (-2, -1, 0, 1, 2):
        p(1, 31, ey + dy, SCAR_COLOR if dy % 2 == 0 else SCAR_DARK)
    # 2: Tapa-Olho
    for x in range(28, 37): p(2, x, ey - 1, INK)
    p(2, 31, ey, DARK_MID); p(2, 32, ey, DARK_SH)
    p(2, 31, ey + 1, DARK_SH); p(2, 32, ey + 1, DARK_SH)
    # 3: Óculos Redondos
    for x in range(28, 37): p(3, x, ey - 1, GOLD_MID)
    p(3, 31, ey, GLASS_HI); p(3, 32, ey, GOLD_MID); p(3, 31, ey + 1, GOLD_MID); p(3, 32, ey + 1, GOLD_MID)
    p(3, 35, ey, GLASS_HI); p(3, 36, ey, GOLD_MID); p(3, 35, ey + 1, GOLD_MID); p(3, 36, ey + 1, GOLD_MID)
    p(3, 33, ey, GOLD_MID); p(3, 34, ey, GOLD_MID)
    # 4: Brinco de Argola (orelha esquerda x=27)
    p(4, hx0, ey + 2, GOLD_HI); p(4, hx0 - 1, ey + 3, GOLD_MID); p(4, hx0, ey + 4, GOLD_SH)
    # 5: Curativo no Nariz
    p(5, 33, ey + 1, WHITE_HI); p(5, 34, ey + 1, WHITE_MID); p(5, 35, ey + 1, WHITE_HI)
    # 6: Óculos Escuros de Almirante
    for x in range(28, 37): p(6, x, ey - 1, INK)
    p(6, 31, ey, DARK_HI); p(6, 32, ey, INK); p(6, 31, ey + 1, DARK_MID); p(6, 32, ey + 1, DARK_SH)
    p(6, 35, ey, DARK_HI); p(6, 36, ey, INK); p(6, 35, ey + 1, DARK_MID); p(6, 36, ey + 1, DARK_SH)
    # 7: Óculos de Atirador (testa)
    for x in range(28, 37): p(7, x, hy0 + 2, LEATHER_MID)
    p(7, 30, hy0 + 1, GLASS_HI); p(7, 31, hy0 + 1, GLASS_HI); p(7, 30, hy0 + 2, GLASS_MID); p(7, 31, hy0 + 2, GLASS_MID)
    p(7, 34, hy0 + 1, GLASS_HI); p(7, 35, hy0 + 1, GLASS_HI); p(7, 34, hy0 + 2, GLASS_MID); p(7, 35, hy0 + 2, GLASS_MID)
    # 8: Máscara de Bandido (metade inferior)
    for y in range(my - 1, hy1 + 1):
        span_l = 28 if y <= my else 29 + (y - my)
        span_r = 36 if y <= my else 35 - (y - my)
        for x in range(span_l, span_r + 1):
            p(8, x, y, rgba(SECONDARY_RAMP[1 if (x + y) % 2 == 0 else 2]))
    # 9: Monóculo Dourado
    p(9, 31, ey - 1, GOLD_HI); p(9, 32, ey - 1, GOLD_HI)
    p(9, 31, ey, GLASS_HI); p(9, 32, ey, GOLD_MID)
    p(9, 31, ey + 1, GOLD_MID); p(9, 32, ey + 1, GOLD_MID); p(9, 30, ey + 2, GOLD_SH); p(9, 29, ey + 3, GOLD_SH)
    # 10: Charuto Clássico
    p(10, fcx + 1, my, LEATHER_MID); p(10, fcx + 2, my, LEATHER_HI); p(10, fcx + 3, my, EMBER)
    p(10, fcx + 4, my - 1, SMOKE_HI); p(10, fcx + 5, my - 2, SMOKE_HI)
    # 11: Brincos Triplos
    for dy in (1, 2, 3): p(11, hx0, ey + dy, GOLD_HI if dy % 2 else GOLD_MID)
    return sheet


# ---------------------------------------------------------------------------
# Procedural conformal pixel-art clothes (tops, bottoms, coats, coats_back)
# ---------------------------------------------------------------------------
def build_tops_sheet(body_imgs, body_anchors, body_parts):
    """12x3 sheet: 12 tops x 3 MUGEN bodies using explicit torso/arm/seam masks."""
    sheet = Image.new("RGBA", (CELL * 12, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        torso = parts["torso"]
        arms = parts["near_arm"] | parts["far_arm"]
        seam = parts["arm_torso_seam"]
        y_top = anc["shoulderY"]
        y_bot = anc["waistY"]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        ww = max(1, wx1 - wx0)
        hh = max(1, y_bot - y_top)

        def set_t(ti, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[ti * CELL + x, bi * CELL + y] = col

        for ti in range(12):
            for (x, y) in sorted(torso):
                ry = y - y_top
                rx = x - wx0
                is_hem = (y == y_bot)
                is_neck = (y == y_top and abs(x - wcx) <= 2)
                if ti == 0:  # Regata neutra
                    if y <= y_top + 1 and (x <= wx0 or x >= wx1):
                        continue
                    col = shade_primary(rx, ry, ww, 0.04, hh)
                    if is_neck or (y == y_top + 1 and abs(x - wcx) <= 1):
                        col = INK
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    set_t(ti, x, y, col)
                elif ti == 1:  # Camisa aberta (Luffy style)
                    if abs(x - wcx) <= 1 and y >= y_top + 1:
                        continue
                    col = shade_primary(rx, ry, ww, 0.0, hh)
                    if abs(x - wcx) == 2 and y >= y_top + 1:
                        col = INK if ry % 3 != 0 else GOLD_HI
                    elif y == y_top:
                        col = shade_secondary(rx, ww, 0.15, ry, hh)
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 2:  # Camisa listrada naval (crisp horizontal stripes)
                    if (ry // 2) % 2 == 0:
                        col = shade_primary(rx, ry, ww, 0.04, hh)
                    else:
                        col = shade_secondary(rx, ww, 0.06, ry, hh)
                    if is_neck or is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 3:  # Camisa básica manga curta (smooth 2D cel shading + collar & buttons)
                    col = shade_primary(rx, ry, ww, 0.02, hh)
                    if y == y_top and abs(x - wcx) <= 2:
                        col = shade_secondary(rx, ww, 0.2, ry, hh)
                    elif y == y_top + 1 and abs(x - wcx) <= 1:
                        col = INK
                    elif x == wcx and ry >= 3 and ry % 3 == 0:
                        col = shade_secondary(rx, ww, 0.3, ry, hh)
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 4:  # Colete de couro pirata
                    if abs(x - wcx) == 0 and y >= y_top + 1:
                        col = GOLD_HI if ry % 3 == 0 else INK
                    elif is_hem:
                        col = LEATHER_SH
                    else:
                        col = shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, ww, ry, hh)
                    set_t(ti, x, y, col)
                elif ti == 5:  # Uniforme Recruta da Marinha (branco + lenço azul)
                    col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww, ry, hh)
                    if y <= y_top + 3 and abs(x - wcx) <= max(0, 3 - (y - y_top)):
                        col = NAVY_HI if y == y_top + 1 else NAVY_MID
                    elif is_hem:
                        col = NAVY_SH
                    set_t(ti, x, y, col)
                elif ti == 6:  # Camisa Oficial da Marinha
                    col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww, ry, hh)
                    if y == y_top:
                        col = NAVY_MID
                    elif x == wcx and ry >= 2:
                        col = GOLD_HI if ry % 2 == 0 else INK
                    elif y == y_top + 1 and (x <= wx0 + 1 or x >= wx1 - 1):
                        col = GOLD_MID
                    elif is_hem:
                        col = NAVY_SH
                    set_t(ti, x, y, col)
                elif ti == 7:  # Kimono / Yukata de Wano
                    col = shade_primary(rx, ry, ww, 0.0, hh)
                    if abs((x - wcx) - (ry - 2)) == 0 or (y == y_top + 1 and abs(x - wcx) <= 2):
                        col = shade_secondary(rx, ww, 0.2, ry, hh)
                    elif y >= y_bot - 2:
                        col = shade_secondary(rx, ww, 0.05, ry, hh)
                        if y == y_bot - 2:
                            col = INK
                    set_t(ti, x, y, col)
                elif ti == 8:  # Terno formal com gravata
                    if abs(x - wcx) <= 1 and y <= y_top + 5:
                        col = WHITE_HI if x != wcx else RED_MID
                    else:
                        col = shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh)
                    if x == wcx and y == y_top + 6:
                        col = GOLD_MID
                    elif x == wcx - 2 and y >= y_top + 2:
                        col = INK
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 9:  # Armadura leve
                    col = shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww, ry, hh)
                    if y == y_top + 2 or y == y_bot - 1:
                        col = GOLD_MID
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 10:  # Túnica de Médico
                    col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww, ry, hh)
                    if x == wcx and y >= y_top + 2:
                        col = INK if ry % 2 else WHITE_MID
                    elif x == wcx + 2 and y == y_top + 3:
                        col = RED_HI
                    elif y == y_top + 1 and abs(x - wcx) <= 1:
                        col = shade_secondary(rx, ww, 0.2, ry, hh)
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                else:  # Túnica do Deserto
                    col = shade_primary(rx, ry, ww, 0.06, hh)
                    if y <= y_top + 3:
                        col = shade_secondary(rx, ww, 0.15, ry, hh)
                    elif y == y_bot - 1:
                        col = GOLD_MID
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)

            sleeve_len = {0: 0, 1: 4, 2: 5, 3: 5, 4: 0, 5: 5, 6: 12, 7: 9, 8: 12, 9: 4, 10: 12, 11: 7}[ti]
            if sleeve_len > 0:
                for (x, y) in sorted(arms):
                    if y_top <= y <= y_top + sleeve_len:
                        rx = x - wx0
                        ry = y - y_top
                        if ti == 2:
                            # Crisp matching stripes on short sleeves!
                            col = shade_primary(rx, ry, ww, -0.02, hh) if (ry // 2) % 2 == 0 else shade_secondary(rx, ww, 0.04, ry, hh)
                        elif ti in (5, 6, 10):
                            col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww, ry, hh)
                        elif ti == 8:
                            col = shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh)
                        elif ti == 9:
                            col = shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww, ry, hh)
                        else:
                            col = shade_primary(rx, ry, ww, -0.04, hh)
                        if y == y_top + sleeve_len:
                            col = GOLD_MID if ti == 6 else INK
                        set_t(ti, x, y, col)

            # MANDATORY crisp INK arm-torso divider seam on every shirt & body!
            for (sx, sy_) in seam:
                set_t(ti, sx, sy_, INK)
    return sheet


def build_bottoms_sheet(body_imgs, body_anchors, body_parts):
    """8x3 sheet painted directly from semantic hips/legs/feet masks (zero stray arm pixels, zero bare feet)."""
    sheet = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        ww = max(1, wx1 - wx0)
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ankle_y = anc["ankleY"]
        bot_y = anc["bottomY"]
        hh = max(1, bot_y - wy)
        leg_mask = parts["legs_all"]
        feet_mask = parts["near_foot"] | parts["far_foot"]

        def set_b(pi, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[pi * CELL + x, bi * CELL + y] = col

        for pi in range(8):
            for (x, y) in sorted(leg_mask):
                rx = x - wx0
                ry = y - wy
                is_belt = (y == wy + 1)
                is_crotch_seam = (wy + 2 <= y <= wy + 6 and x == wcx)
                is_foot = (x, y) in feet_mask

                if pi == 0:  # Bermuda neutra + sandálias
                    if y <= sbot:
                        if is_belt:
                            col = GOLD_MID if abs(x - wcx) <= 0 else DARK_SH
                        elif y == sbot:
                            col = WHITE_MID
                        elif is_crotch_seam:
                            col = INK
                        else:
                            col = shade_primary(rx, ry, ww, 0.0, sbot - wy)
                        set_b(pi, x, y, col)
                    elif is_foot and y >= bot_y - 1:
                        set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 1:  # Calça + Sandálias
                    if not is_foot:
                        if is_belt:
                            col = GOLD_HI if abs(x - wcx) <= 0 else LEATHER_SH
                        elif is_crotch_seam:
                            col = INK
                        elif y == ankle_y:
                            col = rgba(PRIMARY_RAMP[3])
                        else:
                            col = shade_primary(rx, ry, ww, 0.02, hh)
                        set_b(pi, x, y, col)
                    elif y >= bot_y - 1:
                        set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 2:  # Calça + Botas de couro
                    if y <= ankle_y - 1 and not is_foot:
                        if is_belt:
                            col = GOLD_HI if abs(x - wcx) <= 0 else LEATHER_SH
                        elif is_crotch_seam:
                            col = INK
                        else:
                            col = shade_primary(rx, ry, ww, 0.02, hh)
                        set_b(pi, x, y, col)
                    elif y == ankle_y:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, ww, ry, hh))

                elif pi == 3:  # Calça Pirata c/ Faixa
                    if y <= wy + 3:
                        set_b(pi, x, y, shade_secondary(rx, ww, 0.12, ry, 3))
                    elif y == wy + 4:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, ww, 0.02, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh))

                elif pi == 4:  # Calça Naval Branca
                    if y <= wy + 2:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else DARK_SH)
                    elif not is_foot and y <= ankle_y - 1:
                        set_b(pi, x, y, INK if is_crotch_seam else shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww, ry, hh))
                    elif y == ankle_y:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh))

                elif pi == 5:  # Calça Social Preta
                    if is_belt:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 0 else DARK_SH)
                    elif is_crotch_seam:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh))

                elif pi == 6:  # Hakama de Wano
                    if y <= wy + 3:
                        set_b(pi, x, y, shade_secondary(rx, ww, 0.15, ry, 3))
                    elif y == wy + 4:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, ww, 0.0, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, WHITE_MID if y == bot_y - 2 else LEATHER_MID)

                else:  # Grevas Blindadas
                    if y <= sbot + 1:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, ww, 0.0, hh)
                        set_b(pi, x, y, col)
                    elif y == sbot + 2:
                        set_b(pi, x, y, GOLD_MID)
                    else:
                        set_b(pi, x, y, shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww, ry, hh))
    return sheet


def build_coats_sheets(body_imgs, body_anchors, body_parts):
    """8x3 front & back coat sheets contoured cleanly to each MUGEN body silhouette."""
    front = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    back = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    fpx = front.load()
    bpx = back.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        ww = max(1, wx1 - wx0)
        sy = anc["shoulderY"]
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ny = anc["neckY"]
        arm_pad = 4 if key == "slim" else (5 if key == "medium" else 6)

        def sf(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                fpx[ci * CELL + x, bi * CELL + y] = col

        def sb(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                bpx[ci * CELL + x, bi * CELL + y] = col

        def draw_billowing_back(ci, y0, y1, color_fn, hem_col=None, stripe_col=None):
            h = max(1, y1 - y0)
            for y in range(y0, y1 + 1):
                t = (y - y0) / h
                round_top = -2 if t < 0.06 else (-1 if t < 0.14 else 0)
                lx = wx0 - arm_pad - round(t * 4.5) - round_top
                rx = wx1 + 2 + round(t * 1.4) + round_top
                for x in range(lx, rx + 1):
                    if y == y1 and ((x - lx) % 4 == 0):
                        continue
                    col = color_fn(x, y, lx, rx, t)
                    if hem_col and y >= y1 - 1:
                        col = hem_col
                    elif stripe_col and x == (lx + 2) and t > 0.25:
                        col = stripe_col
                    elif (x == lx or x == rx) and y > y0 + 2 and (y % 7 == 0):
                        col = INK
                    sb(ci, x, y, col)

        for ci in range(8):
            if ci == 0:  # Jaqueta pirata curta aberta
                for y in range(sy - 1, wy + 2):
                    t = (y - sy) / max(1, wy + 2 - sy)
                    gap = 1 + int(t * 2)
                    lx = wx0 - 3 if y >= sy + 1 else wx0 - 2
                    rx = wx1 + 2 if y >= sy + 1 else wx1 + 1
                    for x in range(lx, rx + 1):
                        if y >= sy + 1 and abs(x - wcx) < gap:
                            continue
                        col = shade_primary(x - lx, y - sy, rx - lx)
                        if y == sy - 1 or (y >= sy + 1 and abs(x - wcx) == gap):
                            col = shade_secondary(x - lx, rx - lx, 0.25)
                        elif y == wy + 1:
                            col = rgba(PRIMARY_RAMP[3])
                        sf(ci, x, y, col)

            elif ci == 1:  # Bandoleira de municao
                for y in range(sy, wy + 1):
                    t = (y - sy) / max(1, wy - sy)
                    bx = round((wx0 - 1) + t * (wx1 - wx0 + 1))
                    for dx in (-1, 0, 1):
                        col = INK if dx == -1 and y % 2 else (GOLD_HI if (dx == 0 and y % 3 == 0) else LEATHER_MID)
                        sf(ci, bx + dx, y, col)
                for x in range(wx0 - 1, wx1 + 2):
                    sf(ci, x, wy, GOLD_HI if x == wcx else LEATHER_SH)

            elif ci == 2:  # Sobretudo de Capitao
                draw_billowing_back(
                    ci, sy - 1, sbot + 4,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.15),
                    hem_col=GOLD_MID
                )
                for y in range(sy - 1, sbot + 3):
                    t = (y - sy) / max(1, sbot + 3 - sy)
                    lx = wx0 - 2 - int(t * 2)
                    rx = wx1 + 2 + int(t * 1.4)
                    for x in range(lx, rx + 1):
                        is_edge = (y <= sy + 1) or (x <= wx0 - 1) or (x >= wx1 + 1)
                        if not is_edge:
                            continue
                        col = shade_primary(x - lx, y - sy, rx - lx, 0.05)
                        if y == sy - 1: col = GOLD_HI
                        elif x == wx0 - 1 or x == wx1 + 1: col = GOLD_MID if y % 4 == 0 else INK
                        elif y == sbot + 2: col = GOLD_SH
                        sf(ci, x, y, col)

            elif ci == 3:  # Capa de Capitao Pirata
                draw_billowing_back(
                    ci, sy - 1, sbot + 6,
                    lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[2 if ((x + y // 3) % 5 == 0) else 1]) if x > lx + 2 else rgba(PRIMARY_RAMP[3]),
                    hem_col=GOLD_SH
                )
                for x in range(wx0 - 4, wx1 + 3):
                    if x in (wx0 - 4, wx1 + 2):
                        sf(ci, x, sy, GOLD_HI)
                    else:
                        sf(ci, x, sy - 1, shade_primary(x - wx0, 0, ww))
                        sf(ci, x, sy, GOLD_MID if x in (wcx - 1, wcx, wcx + 1) else shade_primary(x - wx0, 1, ww))
                sf(ci, wcx, sy + 1, GOLD_HI)
                sf(ci, wcx - 1, sy + 1, INK)
                for y in range(sy + 1, sy + 5):
                    sf(ci, wx0 - 4, y, shade_primary(0, y - sy, ww))
                    sf(ci, wx0 - 3, y, INK if y == sy + 4 else shade_primary(1, y - sy, ww))

            elif ci == 4:  # CASACO "JUSTICA" DA MARINHA
                draw_billowing_back(
                    ci, sy - 1, sbot + 7,
                    lambda x, y, lx, rx, t: WHITE_SH if (x < lx + 2 or ((x + y // 4) % 6 == 0)) else (WHITE_HI if x > rx - 4 else WHITE_MID),
                    hem_col=NAVY_MID,
                    stripe_col=NAVY_HI
                )
                for x in (wx0 - 2, wx0 - 1, wx1, wx1 + 1):
                    sf(ci, x, ny, WHITE_HI)
                    sf(ci, x, sy - 1, WHITE_MID)
                for x in (wx0 - 4, wx0 - 3, wx0 - 2):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x != wx0 - 4 else GOLD_SH)
                for x in (wx1 + 1, wx1 + 2, wx1 + 3):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x != wx1 + 3 else GOLD_SH)
                for y in range(sy + 1, wy + 5):
                    t = (y - sy) / max(1, wy + 5 - sy)
                    sx = wx0 - 4 - int(t * 2)
                    sf(ci, sx, y, WHITE_MID)
                    sf(ci, sx + 1, y, WHITE_HI)
                    if y == wy + 3: sf(ci, sx, y, NAVY_MID); sf(ci, sx + 1, y, NAVY_HI)
                    if y == wy + 4: sf(ci, sx, y, GOLD_MID); sf(ci, sx + 1, y, GOLD_HI)
                for y in range(sy + 1, wy + 4):
                    sf(ci, wx1 + 2, y, WHITE_HI)
                    sf(ci, wx1 + 3, y, WHITE_MID if y < wy + 2 else NAVY_MID)
                sf(ci, wx0 - 1, sy, GOLD_HI)

            elif ci == 5:  # Manto de pele de inverno
                draw_billowing_back(
                    ci, sy - 1, sbot + 4,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.15)
                )
                for y in range(sy - 2, sy + 2):
                    for x in range(wx0 - 5, wx1 + 4):
                        if y == sy - 2 and x in (wx0 - 5, wx1 + 3): continue
                        if y == sy + 1 and (x % 3 == 0): continue
                        sf(ci, x, y, FUR_HI if (x + y) % 2 == 0 else FUR_MID)

            elif ci == 6:  # Haori aberto de Wano
                draw_billowing_back(
                    ci, sy, sbot + 2,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.1),
                    hem_col=rgba(SECONDARY_RAMP[1])
                )
                for y in range(sy, sbot + 1):
                    lx = wx0 - 3
                    rx = wx1 + 2
                    for x in (lx, lx + 1, lx + 2):
                        if y == sy and x == lx: continue
                        col = shade_secondary(x - lx, 3, 0.25) if (y >= sbot - 1 or x == lx + 2) else shade_primary(x - lx, y - sy, ww)
                        sf(ci, x, y, col)
                    for x in (rx - 1, rx):
                        if y == sy and x == rx: continue
                        col = shade_secondary(x - lx, 3, 0.25) if (y >= sbot - 1 or x == rx - 1) else shade_primary(x - lx, y - sy, ww)
                        sf(ci, x, y, col)

            else:  # Jaleco longo de cientista/medico
                draw_billowing_back(
                    ci, sy, sbot + 4,
                    lambda x, y, lx, rx, t: WHITE_SH if x < lx + 2 else WHITE_MID
                )
                for y in range(sy, sbot + 3):
                    lx = wx0 - 2 - (1 if y > wy else 0)
                    rx = wx1 + 2 + (1 if y > wy else 0)
                    for x in (lx, lx + 1):
                        sf(ci, x, y, WHITE_HI if x == lx + 1 else WHITE_MID)
                    for x in (rx - 1, rx):
                        sf(ci, x, y, WHITE_HI if x == rx else WHITE_MID)
                    if y == wy + 1:
                        sf(ci, lx + 1, y, INK)
                        sf(ci, rx - 1, y, INK)
                sf(ci, wx0 - 1, sy, RED_MID)
    return front, back


def slice_horizontal_components(img_rgb, expected=3, strict_green=False):
    clean = remove_bg_bfs(img_rgb, strict_green=strict_green, remove_holes=True)
    # Also nuke darker green rigging pockets between ship sails
    w, h = clean.size
    px = clean.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0 and g > 95 and g > r + 28 and g > b + 28:
                px[x, y] = (0, 0, 0, 0)
    non_empty = [any(px[x, y][3] > 0 for y in range(h)) for x in range(w)]
    spans = []
    start = None
    for x, ne in enumerate(non_empty):
        if ne and start is None:
            start = x
        elif not ne and start is not None:
            if x - start > 25:
                spans.append((start, x - 1))
            start = None
    if start is not None and w - start > 25:
        spans.append((start, w - 1))
    if len(spans) != expected:
        cw = w / expected
        spans = [(int(i * cw), int((i + 1) * cw) - 1) for i in range(expected)]
    out = []
    for x0, x1 in spans:
        out.append(crop_alpha(clean.crop((x0, 0, x1 + 1, h))))
    return out


def apply_layer_with_swap(dst_im, layer_im, dx=0, dy=0, swap_map=None, clip_top_y=None):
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


def make_ramp_map(src_ramp, dst_ramp):
    return {src: dst for src, dst in zip(src_ramp, dst_ramp)}


def crop_cell(sheet, col, row):
    return sheet.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))


def main():
    OUT_CUSTOMIZER.mkdir(parents=True, exist_ok=True)
    OUT_PIXEL.mkdir(parents=True, exist_ok=True)
    CONTACT_OUT.parent.mkdir(parents=True, exist_ok=True)

    # 1. Base bodies (3x1) — pure hand-crafted MUGEN/JUS pixel art with explicit part masks
    body_imgs = {}
    body_anchors = {}
    body_parts = {}
    sheet_bodies = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    for i, key in enumerate(BODY_KEYS):
        bim, anc, parts = sculpt_mugen_body(key)
        body_imgs[key] = bim
        body_anchors[key] = anc
        body_parts[key] = parts
        sheet_bodies.paste(bim, (i * CELL, 0), bim)
        print(f"Body {key}: head={anc['headBox']}, eyeY={anc['eyeY']}, mouthY={anc['mouthY']}, waist={anc['waistY']} {anc['waistSpan']}, handR={anc['rightHand']}")
    sheet_bodies.save(OUT_CUSTOMIZER / "sheet_bodies.png")

    med = body_anchors["medium"]
    med_head = med["headBox"]
    med_hand = med["rightHand"]

    # 2. Hairs (14 styles -> 14x2 sheet: row 0 = front, row 1 = back, sized cleanly for 11x12 MUGEN head)
    h1 = Image.open(SRC_FILES["hairs_1"]).convert("RGB")
    h2 = Image.open(SRC_FILES["hairs_2"]).convert("RGB")
    hair_specs = [
        (h1, 0, 0, 14, 0, -1, 22, False),
        (h1, 1, 0, 10, 0, 1,  16, False),
        (h1, 2, 0, 14, 0, 0,  21, False),
        (h1, 3, 0, 12, 0, 0,  18, False),
        (h1, 0, 1, 15, 1, -2, 22, False),
        (h1, 1, 1, 16, 0, -3, 19, False),
        (h1, 2, 1, 17, -2, 0, 22, True),
        (h1, 3, 1, 16, 0, -2, 23, False),
        (h2, 0, 0, 14, -1, 0, 20, False),
        (h2, 1, 0, 19, -1, 0, 20, True),
        (h2, 2, 0, 18, -2, 0, 22, True),
        (h2, 3, 0, 15, -1, -2, 18, False),
        (h2, 0, 1, 21, -2, 0, 22, True),
        (h2, 1, 1, 20, -1, 0, 19, True),
    ]
    sheet_hairs = Image.new("RGBA", (CELL * 14, CELL * 2), (0, 0, 0, 0))
    for i, (src, col, row, th, dx, dy, mw, split_back) in enumerate(hair_specs):
        sw, sh = src.size
        cell = src.crop((int(col * sw / 4), int(row * sh / 2), int((col + 1) * sw / 4), int((row + 1) * sh / 2)))
        f_im, b_im = build_hair_cell(cell, th, med_head, dx=dx, dy=dy, max_w=mw, keep_back_split=split_back)
        sheet_hairs.paste(f_im, (i * CELL, 0), f_im)
        sheet_hairs.paste(b_im, (i * CELL, CELL), b_im)
    sheet_hairs.save(OUT_CUSTOMIZER / "sheet_hairs.png")

    # 3. Hats (14 styles -> 14x1 sheet, sized for 11x12 MUGEN head, lifted cleanly above brows!)
    ht1 = Image.open(SRC_FILES["hats_1"]).convert("RGB")
    ht2 = Image.open(SRC_FILES["hats_2"]).convert("RGB")
    hat_specs = [
        (ht1, 0, 0, 17, -1, 3),
        (ht1, 1, 0, 17, 1,  2),
        (ht1, 2, 0, 16, 0,  2),
        (ht1, 3, 0, 17, 0,  2),
        (ht1, 0, 1, 17, -1, 3),
        (ht1, 1, 1, 22, 0,  2),
        (ht1, 2, 1, 23, 0,  1),
        (ht1, 3, 1, 24, 0,  1),
        (ht2, 0, 0, 22, 0,  2),
        (ht2, 1, 0, 20, 0,  1),
        (ht2, 2, 0, 18, 1,  2),
        (ht2, 3, 0, 19, 1,  1),
        (ht2, 0, 1, 19, 0,  5),
        (ht2, 1, 1, 21, 0,  3),
    ]
    sheet_hats = Image.new("RGBA", (CELL * 14, CELL), (0, 0, 0, 0))
    for i, (src, col, row, tw, dx, dy) in enumerate(hat_specs):
        sw, sh = src.size
        cell = src.crop((int(col * sw / 4), int(row * sh / 2), int((col + 1) * sw / 4), int((row + 1) * sh / 2)))
        him = build_hat_cell(cell, med_head, tw, dx=dx, dy=dy)
        sheet_hats.paste(him, (i * CELL, 0), him)
    sheet_hats.save(OUT_CUSTOMIZER / "sheet_hats.png")

    # 4. Eyes, Beards, Accessories
    sheet_eyes = build_eyes_sheet(med)
    sheet_eyes.save(OUT_CUSTOMIZER / "sheet_eyes.png")
    sheet_beards = build_beards_sheet(med)
    sheet_beards.save(OUT_CUSTOMIZER / "sheet_beards.png")
    sheet_acc = build_accessories_sheet(med)
    sheet_acc.save(OUT_CUSTOMIZER / "sheet_accessories.png")

    # 5. Tops, Bottoms, Coats (front + back) using explicit semantic MUGEN body masks
    sheet_tops = build_tops_sheet(body_imgs, body_anchors, body_parts)
    sheet_tops.save(OUT_CUSTOMIZER / "sheet_tops.png")
    sheet_bottoms = build_bottoms_sheet(body_imgs, body_anchors, body_parts)
    sheet_bottoms.save(OUT_CUSTOMIZER / "sheet_bottoms.png")
    sheet_coats, sheet_coats_back = build_coats_sheets(body_imgs, body_anchors, body_parts)
    sheet_coats.save(OUT_CUSTOMIZER / "sheet_coats.png")
    sheet_coats_back.save(OUT_CUSTOMIZER / "sheet_coats_back.png")

    # 6. Weapons (6 classes x 3 tiers -> 6x3 sheet)
    # Col 0 (Lutador): crisp fist-fitted hand wraps, iron knuckles, and Haki gauntlets (NO hip blob!)
    def build_lutador_weapon_cell(tier):
        wim = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        wp = wim.load()
        hx, hy = med_hand  # medium far_hand sits x=38..41, y=34..38 (center 39, 36)
        if tier == 0:  # Tight white cloth martial-arts hand wraps
            for x in range(hx - 1, hx + 3):
                wp[x, hy - 2] = WHITE_SH if x == hx - 1 else WHITE_HI  # wrist wrap
            for y in range(hy - 1, hy + 2):
                for x in range(hx - 1, hx + 3):
                    if y == hy and x in (hx, hx + 1):
                        wp[x, y] = WHITE_SH  # tape overlap seam
                    elif x == hx + 2:
                        wp[x, y] = WHITE_HI
                    elif x == hx - 1:
                        wp[x, y] = WHITE_SH
                    else:
                        wp[x, y] = WHITE_MID
            wp[hx, hy + 2] = WHITE_SH; wp[hx + 1, hy + 2] = WHITE_MID
        elif tier == 1:  # Sleek iron brass knuckles across front knuckles
            for x in range(hx - 1, hx + 3):
                wp[x, hy - 2] = LEATHER_SH if x == hx - 1 else LEATHER_MID
            for y in range(hy - 1, hy + 2):
                wp[hx + 1, y] = STEEL_MID if y != hy else STEEL_SH
                wp[hx + 2, y] = STEEL_HI if y == hy - 1 else STEEL_MID
                wp[hx + 3, y] = STEEL_HI if y == hy else STEEL_SH
            wp[hx, hy - 1] = STEEL_SH; wp[hx, hy + 1] = STEEL_SH
        else:  # Obsidian + purple/crimson Haki armored gauntlets!
            haki_hi = (108, 72, 138, 255)
            haki_mid = (52, 34, 72, 255)
            haki_dk = (28, 18, 40, 255)
            for y in range(hy - 3, hy + 3):
                for x in range(hx - 1, hx + 3 + (1 if hy - 1 <= y <= hy + 1 else 0)):
                    if y == hy - 3:
                        wp[x, y] = RED_HI if x >= hx + 1 else RED_MID
                    elif y == hy + 2:
                        wp[x, y] = haki_dk
                    elif x == hx + 3:
                        wp[x, y] = haki_hi
                    elif x == hx - 1:
                        wp[x, y] = haki_dk
                    else:
                        wp[x, y] = haki_hi if y == hy - 1 else haki_mid
        return wim

    w1 = Image.open(SRC_FILES["weapons_1"]).convert("RGB")
    w2 = Image.open(SRC_FILES["weapons_2"]).convert("RGB")
    weapon_specs = [
        (1, 0, w1, 0, 1, 24, "sword",  False, -2, 0, 22),
        (1, 1, w1, 1, 1, 27, "sword",  False, -2, 0, 24),
        (1, 2, w1, 2, 1, 29, "sword",  False, -2, 0, 25),
        (2, 0, w1, 0, 2, 12, "pistol", False, -2, 0, 15),
        (2, 1, w1, 1, 2, 23, "staff",  True,  0,  1, 19),
        (2, 2, w1, 2, 2, 23, "pistol", False, -3, 1, 23),
        (3, 0, w2, 0, 0, 11, "bag",    False, -2, 0, 12),
        (3, 1, w2, 1, 0, 11, "bag",    False, -2, 0, 13),
        (3, 2, w2, 2, 0, 26, "staff",  True,  -1, 0, 21),
        (4, 0, w2, 0, 1, 26, "staff",  False, -1, 1, 21),
        (4, 1, w2, 1, 1, 27, "staff",  False, -1, 1, 22),
        (4, 2, w2, 2, 1, 29, "staff",  False, -1, 1, 23),
        (5, 0, w2, 0, 2, 14, "sword",  False, -2, 2, 15),
        (5, 1, w2, 1, 2, 13, "boot",   False, -3, 24, 15),
        (5, 2, w2, 2, 2, 15, "sword",  False, -2, 3, 16),
    ]
    sheet_weapons = Image.new("RGBA", (CELL * 6, CELL * 3), (0, 0, 0, 0))
    for tr in range(3):
        wim = build_lutador_weapon_cell(tr)
        sheet_weapons.paste(wim, (0, tr * CELL), wim)
    for ci, tr, src, sc, sr, th, mode, strict_g, dx, dy, mw in weapon_specs:
        sw, sh = src.size
        cell = src.crop((int(sc * sw / 3), int(sr * sh / 3), int((sc + 1) * sw / 3), int((sr + 1) * sh / 3)))
        wim = build_weapon_cell(cell, th, med_hand, mode=mode, strict_green=strict_g, dx=dx, dy=dy, max_w=mw)
        sheet_weapons.paste(wim, (ci * CELL, tr * CELL), wim)
    sheet_weapons.save(OUT_CUSTOMIZER / "sheet_weapons.png")

    # 7. Save anchors.json
    meta = {
        "cellSize": CELL,
        "ramps": {
            "skin": [list(c) for c in SKIN_RAMP],
            "primary": [list(c) for c in PRIMARY_RAMP],
            "secondary": [list(c) for c in SECONDARY_RAMP],
        },
        "bodies": body_anchors,
        "headOffsetByBody": {
            k: [
                body_anchors[k]["headCenter"][0] - med["headCenter"][0],
                body_anchors[k]["headBox"][1] - med["headBox"][1],
            ]
            for k in BODY_KEYS
        },
        "handOffsetByBody": {
            k: [
                body_anchors[k]["rightHand"][0] - med["rightHand"][0],
                body_anchors[k]["rightHand"][1] - med["rightHand"][1],
            ]
            for k in BODY_KEYS
        },
    }
    (OUT_CUSTOMIZER / "anchors.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    # 8. Marine warships (with 2px transparent pad before outline so border is NEVER clipped!)
    ships_src = Image.open(SRC_FILES["marine_ships"]).convert("RGB")
    ships_comps = slice_horizontal_components(ships_src, expected=3)
    ship_sizes = [(120, 86), (154, 114), (206, 152)]
    for i, (comp, (tw, th)) in enumerate(zip(ships_comps, ship_sizes)):
        cw, ch = comp.size
        scale = min((tw - 8) / cw, (th - 8) / ch)
        nw, nh = max(24, round(cw * scale)), max(20, round(ch * scale))
        ds = downscale_hard(comp, max(24, nw // 2), max(20, nh // 2), threshold=0.38)
        dp = ds.load()
        for y in range(ds.height):
            for x in range(ds.width):
                r, g, b, a = dp[x, y]
                if a > 0 and g > r + 18 and g > b + 18:
                    dp[x, y] = (0, 0, 0, 0)
        ds = quantize_palette(ds, k=20)
        padded = Image.new("RGBA", (ds.width + 4, ds.height + 4), (0, 0, 0, 0))
        padded.paste(ds, (2, 2), ds)
        padded = add_outline(padded, OUTLINE)
        final_ship = padded.resize((padded.width * 2, padded.height * 2), Image.NEAREST)
        final_ship.save(OUT_PIXEL / f"marine_ship_{i + 1}.png")
        print(f"Saved marine_ship_{i + 1}.png {final_ship.size}")

    # 9. World nautical charts
    for cname in ("chart_east_blue", "chart_paradise", "chart_new_world"):
        src_p = SRC_FILES[cname]
        im = Image.open(src_p).convert("RGB")
        im.resize((1280, 720), Image.LANCZOS).save(OUT_PIXEL / f"{cname}.jpg", quality=88, optimize=True)
        print(f"Saved {cname}.jpg")

    # 10. Visual QA Contact Sheet (now testing INDEPENDENT top vs bottom colors!)
    R_NAVY   = [(96,152,240),(44,92,186),(24,54,126),(14,32,78)]
    R_BLACK  = [(88,92,108),(54,58,70),(32,34,44),(18,20,28)]
    R_WHITE  = [(250,252,255),(220,226,238),(172,182,202),(116,128,150)]
    R_BROWN  = [(188,128,82),(138,84,46),(92,52,26),(56,30,16)]
    R_RED    = [(244,96,86),(194,44,44),(132,22,26),(80,12,16)]
    R_GOLD   = [(255,220,110),(224,168,42),(158,108,20),(96,62,12)]
    R_GREEN  = [(102,194,122),(48,134,72),(26,84,44),(14,50,26)]
    R_TEAL   = [(118,222,236),(48,158,178),(26,102,124),(14,60,78)]
    R_PURPLE = [(176,122,238),(116,64,182),(72,36,124),(42,18,78)]

    presets = [
        ("User Repro",   2, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(84,88,104),(48,52,64),(28,30,40),(16,18,26)], 12, -1, 4, [(122,232,156),(46,164,92),(26,104,56),(14,60,32)], R_GOLD, R_WHITE, R_NAVY, 2, 2, -1, -1, -1, 0, 0),
        ("Recruta Mar.", 0, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(252,180,200),(228,118,150),(168,68,98),(106,36,56)], 1, -1, 3, [(120,210,255),(42,146,214),(24,90,148),(16,48,88)], R_WHITE, R_NAVY, R_NAVY, 5, 4, -1, -1, 10, 0, 0),
        ("Cap. Marinha", 1, [(236,184,148),(206,144,106),(158,96,66),(104,58,40)], [(210,224,244),(156,176,204),(104,124,154),(60,72,96)], 3, 2, 2, [(130,220,255),(50,150,210),(28,90,144),(14,48,82)], R_WHITE, R_NAVY, R_WHITE, 6, 4, 4, 6, 11, 1, 1),
        ("Alm. Pesado",  2, [(188,134,98),(154,100,68),(116,70,46),(76,42,28)], [(84,88,104),(54,58,72),(34,36,48),(20,22,30)], 11, 6, 6, [(255,212,110),(224,154,40),(158,96,18),(96,54,10)], R_WHITE, R_RED, R_BLACK, 6, 4, 4, 10, 7, 0, 2),
        ("Novato Pir.",  0, [(255,222,200),(238,178,144),(196,126,94),(138,80,58)], [(78,78,94),(46,48,60),(28,30,40),(16,18,26)], 2, -1, 0, [(140,120,104),(96,76,62),(60,44,36),(34,24,20)], R_RED, R_GOLD, R_NAVY, 1, 0, -1, 0, 5, 0, 0),
        ("Espadachim",   1, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(116,230,136),(54,176,84),(28,118,54),(16,70,34)], 0, 3, 1, [(120,226,156),(50,162,92),(28,104,56),(16,60,32)], R_GREEN, R_RED, R_BLACK, 7, 6, 6, 1, 0, 1, 2),
        ("Atirador",     0, [(216,162,126),(182,122,86),(138,84,56),(92,52,34)], [(102,78,60),(70,48,36),(46,30,22),(26,16,12)], 6, 0, 5, [(255,220,110),(220,160,42),(154,102,20),(92,58,12)], R_GOLD, R_GREEN, R_BROWN, 3, 2, 1, 7, 4, 2, 1),
        ("Medico Wano",  1, [(255,220,196),(234,174,138),(192,124,90),(136,76,54)], [(252,208,108),(224,162,54),(168,110,28),(108,66,14)], 9, -1, 4, [(168,220,255),(84,158,236),(44,100,174),(24,56,106)], R_TEAL, R_RED, R_NAVY, 10, 1, 7, 3, 13, 3, 2),
        ("Navegador",    0, [(244,196,162),(214,154,118),(168,108,78),(116,68,46)], [(255,164,96),(228,110,46),(168,68,22),(108,38,12)], 8, -1, 4, [(255,204,110),(224,148,40),(158,92,18),(96,52,10)], R_NAVY, R_GOLD, R_WHITE, 11, 2, -1, 5, 2, 4, 1),
        ("Cozinheiro",   1, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(255,226,110),(232,182,48),(176,124,24),(114,74,14)], 3, 1, 2, [(116,184,255),(46,116,216),(24,68,146),(14,38,88)], R_BLACK, R_RED, R_BLACK, 8, 5, -1, 10, -1, 5, 1),
        ("Cap. Pirata",  2, [(146,102,74),(116,74,52),(84,50,34),(54,30,20)], [(78,78,94),(46,48,60),(28,30,40),(16,18,26)], 12, 5, 1, [(255,112,102),(212,48,48),(142,24,28),(86,12,16)], R_RED, R_GOLD, R_BLACK, 4, 3, 3, 2, 6, 1, 2),
        ("Sniper Cowboy",1, [(236,184,148),(206,144,106),(158,96,66),(104,58,40)], [(164,108,68),(124,74,42),(82,46,24),(50,26,14)], 10, 4, 5, [(110,236,220),(42,172,158),(22,110,102),(12,64,60)], R_BROWN, R_RED, R_NAVY, 2, 3, 1, 9, 8, 2, 2),
        ("Lorde Pirata", 2, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(255,104,96),(208,42,46),(140,20,26),(84,10,16)], 4, 9, 6, [(210,140,255),(150,68,224),(96,36,158),(56,18,98)], R_PURPLE, R_GOLD, R_BLACK, 4, 7, 5, 11, 9, 5, 2),
    ]

    cols = 4
    rows = 4
    tile_w, tile_h = 220, 240
    cs = Image.new("RGBA", (cols * tile_w, rows * tile_h), (26, 36, 56, 255))
    draw = ImageDraw.Draw(cs)

    def compose_preset(pr):
        lbl, bi, skin_r, hair_r, hair_i, beard_i, eye_i, eye_r, pri_r, sec_r, bot_r, top_i, bot_i, coat_i, acc_i, hat_i, cls_i, wt = pr
        key = BODY_KEYS[bi]
        hx, hy = meta["headOffsetByBody"][key]
        hdx, hdy = meta["handOffsetByBody"][key]
        c = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        if coat_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_coats_back, coat_i, bi), 0, 0, {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)})
        if hair_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_hairs, hair_i, 1), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        apply_layer_with_swap(c, crop_cell(sheet_bodies, bi, 0), 0, 0, make_ramp_map(SKIN_RAMP, skin_r))
        if eye_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_eyes, eye_i, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, eye_r))
        if bot_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_bottoms, bot_i, bi), 0, 0, {**make_ramp_map(PRIMARY_RAMP, bot_r), **make_ramp_map(SECONDARY_RAMP, sec_r)})
        if top_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_tops, top_i, bi), 0, 0, {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)})
        if beard_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_beards, beard_i, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        if hair_i >= 0:
            clip_y = (med_head[1] + 3) if hat_i >= 0 else None
            apply_layer_with_swap(c, crop_cell(sheet_hairs, hair_i, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r), clip_top_y=clip_y)
        if coat_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_coats, coat_i, bi), 0, 0, {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)})
        if acc_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_acc, acc_i, 0), hx, hy, make_ramp_map(SECONDARY_RAMP, sec_r))
        if hat_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_hats, hat_i, 0), hx, hy, None)
        if cls_i >= 0:
            wx, wy = (0, 0) if (cls_i == 5 and wt == 1) else (hdx, hdy)
            apply_layer_with_swap(c, crop_cell(sheet_weapons, cls_i, wt), wx, wy, None)
        return add_outline(c, OUTLINE)

    for idx, pr in enumerate(presets):
        col = idx % cols
        row = idx // cols
        comp = compose_preset(pr)
        big = comp.resize((CELL * 3, CELL * 3), Image.NEAREST)
        tx = col * tile_w + (tile_w - big.width) // 2
        ty = row * tile_h + 26
        draw.line([(col * tile_w + 10, ty + 62 * 3 + 3), ((col + 1) * tile_w - 10, ty + 62 * 3 + 3)], fill=(120, 150, 190, 255), width=2)
        cs.alpha_composite(big, (tx, ty))
        draw.text((col * tile_w + 12, row * tile_h + 8), pr[0], fill=(255, 224, 120, 255))

    for ri, ref_name in enumerate(["luffy", "zoro", "coby"]):
        col = 1 + ri
        row = 3
        ref_im = Image.open(REPO_ROOT / "assets" / "sprites" / f"{ref_name}.png").convert("RGBA")
        tx = col * tile_w + (tile_w - ref_im.width) // 2
        ty = row * tile_h + 26 + (62 * 3 - ref_im.height)
        draw.line([(col * tile_w + 10, row * tile_h + 26 + 62 * 3 + 3), ((col + 1) * tile_w - 10, row * tile_h + 26 + 62 * 3 + 3)], fill=(250, 204, 21, 255), width=2)
        cs.alpha_composite(ref_im, (tx, ty))
        draw.text((col * tile_w + 12, row * tile_h + 8), f"REF: {ref_name.upper()}", fill=(120, 240, 160, 255))

    cs.save(CONTACT_OUT)
    print(f"Saved contact sheet: {CONTACT_OUT}")

    # 11. 4x zoomed Faces & Beards QA Sheet
    expr_names = ["Determinado", "Feroz", "Falcao", "Sorridente", "Brilhante", "Malandro", "Furioso", "Sereno"]
    beard_names = ["Por Fazer", "Bigode Fino", "Bigode Curvo", "Cavanhaque", "Queixo", "Barba Pirata", "Marinheiro", "Costeletas", "Trancada", "Barba Real"]
    fc_cols, fc_rows = 6, 3
    ftw, fth = 132, 136
    fs = Image.new("RGBA", (fc_cols * ftw, fc_rows * fth), (22, 32, 50, 255))
    fdraw = ImageDraw.Draw(fs)
    sample_eye_r = [(120, 210, 255), (42, 146, 214), (24, 90, 148), (16, 48, 88)]
    sample_hair_r = [(96, 86, 80), (62, 54, 52), (38, 32, 34), (22, 18, 22)]

    def draw_face_tile(idx, label, eye_i, beard_i):
        c = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        apply_layer_with_swap(c, crop_cell(sheet_bodies, 1, 0), 0, 0, None)
        apply_layer_with_swap(c, crop_cell(sheet_eyes, eye_i, 0), 0, 0, make_ramp_map(PRIMARY_RAMP, sample_eye_r))
        if beard_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_beards, beard_i, 0), 0, 0, make_ramp_map(PRIMARY_RAMP, sample_hair_r))
        c = add_outline(c, OUTLINE)
        crop = c.crop((22, 1, 44, 23))  # 22x22 around medium 11x12 MUGEN head
        zoom = crop.resize((22 * 4, 22 * 4), Image.NEAREST)
        col, row = idx % fc_cols, idx // fc_cols
        tx = col * ftw + (ftw - zoom.width) // 2
        ty = row * fth + 26
        fdraw.rectangle([tx - 2, ty - 2, tx + zoom.width + 2, ty + zoom.height + 2], fill=(32, 46, 70, 255), outline=(90, 120, 165, 255))
        fs.alpha_composite(zoom, (tx, ty))
        fdraw.text((col * ftw + 12, row * fth + 8), label, fill=(255, 224, 120, 255))

    for ei, ename in enumerate(expr_names):
        draw_face_tile(ei, f"E{ei}: {ename}", ei, -1)
    for bi, bname in enumerate(beard_names):
        draw_face_tile(8 + bi, f"B{bi}: {bname}", 0, bi)

    fs.save(FACES_OUT)
    print(f"Saved faces QA sheet: {FACES_OUT}")

    # 12. 3x MUGEN Bodies + Striped Shirt + User Repro vs Real Game Sprites QA Sheet
    skin_nat = SKIN_RAMP
    hair_blk = [(84, 88, 104), (48, 52, 64), (28, 30, 40), (16, 18, 26)]
    eye_grn = [(122, 232, 156), (46, 164, 92), (26, 104, 56), (14, 60, 32)]
    body_qa_items = [
        ("slim bare",   ("s", 0, skin_nat, hair_blk, -1, -1, 0, eye_grn, R_GOLD, R_WHITE, R_NAVY, -1, -1, -1, -1, -1, -1, -1)),
        ("slim strip",  ("s", 0, skin_nat, hair_blk, -1, -1, 0, eye_grn, R_GOLD, R_WHITE, R_NAVY,  2,  2, -1, -1, -1,  0,  0)),
        ("med bare",    ("s", 1, skin_nat, hair_blk, -1, -1, 0, eye_grn, R_GOLD, R_WHITE, R_NAVY, -1, -1, -1, -1, -1, -1, -1)),
        ("med strip",   ("s", 1, skin_nat, hair_blk, -1, -1, 0, eye_grn, R_GOLD, R_WHITE, R_NAVY,  2,  2, -1, -1, -1,  0,  0)),
        ("heavy bare",  ("s", 2, skin_nat, hair_blk, -1, -1, 0, eye_grn, R_GOLD, R_WHITE, R_NAVY, -1, -1, -1, -1, -1, -1, -1)),
        ("heavy strip", ("s", 2, skin_nat, hair_blk, -1, -1, 0, eye_grn, R_GOLD, R_WHITE, R_NAVY,  2,  2, -1, -1, -1,  0,  0)),
        ("USER REPRO",  presets[0]),
        ("REF: LUFFY",  "luffy"),
        ("REF: ZORO",   "zoro"),
        ("REF: COBY",   "coby"),
    ]
    btw, bth = 200, 232
    bq = Image.new("RGBA", (len(body_qa_items) * btw, bth), (28, 38, 54, 255))
    bdraw = ImageDraw.Draw(bq)
    for idx, (lbl, item) in enumerate(body_qa_items):
        if isinstance(item, str):
            sp = Image.open(REPO_ROOT / "assets" / "sprites" / f"{item}.png").convert("RGBA")
        else:
            sp = compose_preset(item).resize((CELL * 3, CELL * 3), Image.NEAREST)
        tx = idx * btw + (btw - sp.width) // 2
        ty = 26 + (62 * 3 - sp.height)
        bdraw.line([(idx * btw + 10, 26 + 62 * 3 + 3), ((idx + 1) * btw - 10, 26 + 62 * 3 + 3)], fill=(120, 150, 190, 255), width=2)
        bq.alpha_composite(sp, (tx, ty))
        bdraw.text((idx * btw + 12, 8), lbl, fill=(120, 240, 160, 255) if isinstance(item, str) else (255, 224, 120, 255))
    bq.save(BODY_QA_OUT)
    print(f"Saved body QA sheet: {BODY_QA_OUT}")


if __name__ == "__main__":
    main()
