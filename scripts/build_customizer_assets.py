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


def sculpt_anime_head(canvas, body_key):
    """Sculpts a crisp, clean 13x13 DS/JUS-proportioned 3/4-right anime head."""
    px = canvas.load()
    # Unified head offsets: slim=[0,+2], medium=[0,0], heavy=[0,-2]
    hy0 = {"slim": 7, "medium": 5, "heavy": 3}[body_key]
    hx0 = 26
    hx1 = 38
    neck_y = hy0 + 13
    chin_y = hy0 + 12

    # Clear cramped old head pixels strictly inside head/upper-neck region
    for y in range(0, neck_y + 1):
        for x in range(23, 42):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[x, y] = (0, 0, 0, 0)

    # Connect neck cleanly to torso shoulders without gaps
    for y in range(chin_y + 1, neck_y + 3):
        for x in range(29, 35):
            if y == chin_y + 1:
                px[x, y] = rgba(SKIN_RAMP[3]) if x in (29, 30, 31, 32, 33) else rgba(SKIN_RAMP[2])
            else:
                px[x, y] = rgba(SKIN_RAMP[2]) if x <= 31 else rgba(SKIN_RAMP[1])
        # Subtle internal neck edge on left
        px[29, y] = rgba(SKIN_RAMP[3])

    # Crisp 13x13 3/4-right anime head spans (inclusive x ranges for dy=0..12)
    spans = {
        0:  (30, 35),  # crown top
        1:  (28, 36),  # upper dome
        2:  (27, 37),  # forehead upper
        3:  (27, 37),  # forehead / brows
        4:  (27, 37),  # upper brow
        5:  (26, 37),  # ear top + temple
        6:  (26, 37),  # ear mid + eye row
        7:  (26, 37),  # ear bot + cheek upper
        8:  (27, 37),  # cheek / mustache row
        9:  (27, 36),  # mouth row
        10: (28, 35),  # tapered jaw
        11: (29, 34),  # lower jaw
        12: (31, 33),  # anime chin (3/4 right bias)
    }

    for dy, (xl, xr) in spans.items():
        y = hy0 + dy
        for x in range(xl, xr + 1):
            # Left ear sculpting
            if dy in (5, 6, 7) and x == 26:
                px[x, y] = rgba(SKIN_RAMP[2]) if dy in (5, 7) else rgba(SKIN_RAMP[1])
                continue
            if dy == 6 and x == 27:
                px[x, y] = rgba(SKIN_RAMP[3])
                continue
            # Clean bright face plane with upper-right anime cel lighting
            if dy == 12:
                col = rgba(SKIN_RAMP[2]) if x == xl else rgba(SKIN_RAMP[1])
            elif dy == 11:
                col = rgba(SKIN_RAMP[2]) if x <= xl + 1 else rgba(SKIN_RAMP[1])
            elif x == xl and dy >= 2:
                col = rgba(SKIN_RAMP[2])
            elif x == xl + 1 and dy in (8, 9, 10):
                col = rgba(SKIN_RAMP[2])
            elif dy <= 4 and x >= 31 and x <= xr:
                col = rgba(SKIN_RAMP[0])
            elif dy in (5, 6, 7, 8) and 32 <= x <= xr - 1:
                col = rgba(SKIN_RAMP[0]) if (dy <= 6 and x >= 33) else rgba(SKIN_RAMP[1])
            elif dy in (0, 1) and x <= xl + 1:
                col = rgba(SKIN_RAMP[2])
            else:
                col = rgba(SKIN_RAMP[1])
            px[x, y] = col

    # Soft jawline shadow tick right beneath left ear
    if 0 <= neck_y - 1 < CELL:
        px[28, hy0 + 10] = rgba(SKIN_RAMP[3])
        px[29, hy0 + 11] = rgba(SKIN_RAMP[3])
        px[30, hy0 + 11] = rgba(SKIN_RAMP[2])


def process_body_cell(cell_rgb, target_h, body_key):
    """Extract, normalize, and remap a base male body to SKIN_RAMP + central charcoal shorts."""
    clean = remove_bg_bfs(cell_rgb, strict_green=False, remove_holes=True)
    clean = keep_largest_components(clean, min_ratio=0.08, max_keep=2)
    small = downscale_fit_height(clean, target_h, max_w=46, threshold=0.42)
    small = strip_outer_dark_outline(small, lum_thresh=66)
    small = keep_largest_components(small, min_ratio=0.1, max_keep=1)
    small = crop_alpha(small)
    sw, sh = small.size

    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    ox = CELL // 2 - sw // 2
    oy = 63 - sh  # feet bottom pixel sits strictly at y=62
    sp = small.load()
    cp = canvas.load()

    shorts_half_w = {"slim": 6, "medium": 7, "heavy": 8}[body_key]

    skin_lums = []
    for y in range(sh):
        for x in range(sw):
            r, g, b, a = sp[x, y]
            if a == 0:
                continue
            tx = ox + x
            sat = max(r, g, b) - min(r, g, b)
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            is_shorts_zone = (0.50 * sh <= y <= 0.78 * sh) and abs(tx - 32) <= shorts_half_w
            if r > b + 20 and sat >= 30 and not (is_shorts_zone and lum < 105):
                skin_lums.append(lum)
    skin_lums.sort()
    if len(skin_lums) >= 8:
        q1 = skin_lums[int(len(skin_lums) * 0.14)]
        q2 = skin_lums[int(len(skin_lums) * 0.42)]
        q3 = skin_lums[int(len(skin_lums) * 0.76)]
    else:
        q1, q2, q3 = 105, 145, 195

    for y in range(sh):
        for x in range(sw):
            r, g, b, a = sp[x, y]
            if a == 0:
                continue
            tx, ty = ox + x, oy + y
            if not (0 <= tx < CELL and 0 <= ty < CELL):
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sat = max(r, g, b) - min(r, g, b)
            # Restrict dark shorts strictly to the central hip/shorts band so forearms NEVER turn dark
            is_central_hip = abs(tx - 32) <= shorts_half_w
            is_shorts_zone = (0.49 * sh <= y <= 0.79 * sh) and is_central_hip
            if lum < 40 and not is_central_hip:
                cp[tx, ty] = rgba(SKIN_RAMP[3])
            elif lum < 44:
                cp[tx, ty] = INK
            elif is_shorts_zone and sat < 40 and lum < 135:
                if lum >= 78:
                    cp[tx, ty] = DARK_HI
                elif lum >= 58:
                    cp[tx, ty] = DARK_MID
                else:
                    cp[tx, ty] = DARK_SH
            else:
                if lum >= q3:
                    cp[tx, ty] = rgba(SKIN_RAMP[0])
                elif lum >= q2:
                    cp[tx, ty] = rgba(SKIN_RAMP[1])
                elif lum >= q1:
                    cp[tx, ty] = rgba(SKIN_RAMP[2])
                else:
                    cp[tx, ty] = rgba(SKIN_RAMP[3])

    # Sculpt crisp unified 13x13 DS/JUS anime head
    sculpt_anime_head(canvas, body_key)
    anchors = detect_body_anchors(canvas, body_key)
    return canvas, anchors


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
    """Downscale generated greyscale hairpiece to PRIMARY_RAMP, anchored to medium headBox."""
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

            if keep_back_split and ty >= hy1 - 1:
                bp[tx, ty] = col
                if tx >= hx1 - 1 or tx <= hx0 + 1:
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
    # Sit cleanly on the crown/forehead ABOVE the eyebrows & eyes (y=8..12)
    oy = hy0 + 4 - sh + dy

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
    """8x1 sheet of crisp, unmistakable 13x13 anime expressions (eyes + brows + mouth)."""
    # Anchored inside clean bright face plane: lx=29..31, nose=33, rx=34..36, ey=11, my=14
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
    mouth_in = (138, 38, 44, 255)
    nose_col = rgba(SKIN_RAMP[2])

    for idx in range(8):
        # Subtle clean nose mark at (33, ey+1) for anime definition
        if idx != 7:
            put(idx, 33, ey + 1, nose_col)

        if idx == 0:  # Determinado (strong flat brows, crisp 2px eyes, confident slight smile)
            for x in (29, 30, 31): put(idx, x, ey - 2, INK)
            for x in (34, 35, 36): put(idx, x, ey - 2, INK)
            for x in (29, 30, 31): put(idx, x, ey - 1, INK)
            put(idx, 34, ey - 1, INK); put(idx, 35, ey - 1, INK)
            put(idx, 29, ey, WHITE_HI); put(idx, 30, ey, iris_hi); put(idx, 31, ey, iris_mid)
            put(idx, 29, ey + 1, WHITE_MID); put(idx, 30, ey + 1, iris_dk); put(idx, 31, ey + 1, INK)
            put(idx, 34, ey, iris_hi); put(idx, 35, ey, iris_mid); put(idx, 36, ey, WHITE_HI)
            put(idx, 34, ey + 1, iris_dk); put(idx, 35, ey + 1, INK); put(idx, 36, ey + 1, WHITE_MID)
            put(idx, 31, my, INK); put(idx, 32, my, INK); put(idx, 33, my, INK); put(idx, 34, my - 1, INK)

        elif idx == 1:  # Feroz (steep V angry brows, narrow glared eyes, stern frown)
            put(idx, 28, ey - 3, INK); put(idx, 29, ey - 3, INK); put(idx, 30, ey - 2, INK); put(idx, 31, ey - 1, INK)
            put(idx, 34, ey - 1, INK); put(idx, 35, ey - 2, INK); put(idx, 36, ey - 3, INK); put(idx, 37, ey - 3, INK)
            for x in (29, 30, 31): put(idx, x, ey, INK)
            for x in (34, 35, 36): put(idx, x, ey, INK)
            put(idx, 29, ey + 1, WHITE_HI); put(idx, 30, ey + 1, iris_mid); put(idx, 31, ey + 1, iris_dk)
            put(idx, 34, ey + 1, iris_dk); put(idx, 35, ey + 1, iris_mid); put(idx, 36, ey + 1, WHITE_HI)
            put(idx, 30, my + 1, INK); put(idx, 31, my, INK); put(idx, 32, my, INK); put(idx, 33, my, INK); put(idx, 34, my + 1, INK)

        elif idx == 2:  # Olhos de Falcão (Mihawk-style sharp ringed eyes, stoic flat brows & mouth)
            for x in (29, 30, 31): put(idx, x, ey - 2, INK)
            for x in (34, 35, 36): put(idx, x, ey - 2, INK)
            put(idx, 29, ey - 1, INK); put(idx, 30, ey - 1, INK); put(idx, 31, ey - 1, INK)
            put(idx, 34, ey - 1, INK); put(idx, 35, ey - 1, INK); put(idx, 36, ey - 1, INK)
            put(idx, 29, ey, iris_hi); put(idx, 30, ey, INK); put(idx, 31, ey, iris_hi)
            put(idx, 29, ey + 1, iris_mid); put(idx, 30, ey + 1, iris_hi); put(idx, 31, ey + 1, WHITE_HI)
            put(idx, 34, ey, iris_hi); put(idx, 35, ey, INK); put(idx, 36, ey, iris_hi)
            put(idx, 34, ey + 1, WHITE_HI); put(idx, 35, ey + 1, iris_hi); put(idx, 36, ey + 1, iris_mid)
            for x in (31, 32, 33, 34): put(idx, x, my, INK)

        elif idx == 3:  # Sorridente (raised brows, bright eyes, iconic Luffy wide white-tooth grin!)
            put(idx, 29, ey - 3, INK); put(idx, 30, ey - 3, INK); put(idx, 31, ey - 3, INK)
            put(idx, 34, ey - 3, INK); put(idx, 35, ey - 3, INK); put(idx, 36, ey - 3, INK)
            put(idx, 29, ey - 1, WHITE_HI); put(idx, 30, ey - 1, iris_hi); put(idx, 31, ey - 1, INK)
            put(idx, 29, ey, WHITE_HI); put(idx, 30, ey, iris_mid); put(idx, 31, ey, iris_dk)
            put(idx, 34, ey - 1, iris_hi); put(idx, 35, ey - 1, INK); put(idx, 36, ey - 1, WHITE_HI)
            put(idx, 34, ey, iris_mid); put(idx, 35, ey, iris_dk); put(idx, 36, ey, WHITE_HI)
            # Wide white grin framed by ink
            for x in (30, 31, 32, 33, 34, 35): put(idx, x, my, INK)
            put(idx, 30, my + 1, INK)
            for x in (31, 32, 33, 34): put(idx, x, my + 1, WHITE_HI)
            put(idx, 35, my + 1, INK)
            for x in (31, 32, 33, 34): put(idx, x, my + 2, INK)

        elif idx == 4:  # Brilhante (tall 3px sparkly anime eyes + cheerful smile)
            for x in (29, 30, 31): put(idx, x, ey - 3, INK)
            for x in (34, 35, 36): put(idx, x, ey - 3, INK)
            for dy in (-1, 0, 1):
                put(idx, 29, ey + dy, WHITE_HI)
                put(idx, 30, ey + dy, WHITE_HI if dy == -1 else (iris_hi if dy == 0 else iris_mid))
                put(idx, 31, ey + dy, INK if dy == -1 else iris_dk)
                put(idx, 34, ey + dy, WHITE_HI if dy == -1 else (iris_hi if dy == 0 else iris_mid))
                put(idx, 35, ey + dy, INK if dy == -1 else iris_dk)
                put(idx, 36, ey + dy, WHITE_HI)
            put(idx, 30, my, INK); put(idx, 31, my + 1, INK); put(idx, 32, my + 1, mouth_in); put(idx, 33, my + 1, mouth_in); put(idx, 34, my, INK)
            put(idx, 32, my + 2, INK); put(idx, 33, my + 2, INK)

        elif idx == 5:  # Malandro (asymmetric brows, sly half-lidded eyes, lopsided smirk)
            put(idx, 29, ey - 3, INK); put(idx, 30, ey - 3, INK); put(idx, 31, ey - 2, INK)
            put(idx, 34, ey - 2, INK); put(idx, 35, ey - 2, INK); put(idx, 36, ey - 2, INK)
            for x in (29, 30, 31): put(idx, x, ey - 1, INK)
            for x in (34, 35, 36): put(idx, x, ey - 1, INK)
            put(idx, 29, ey, WHITE_HI); put(idx, 30, ey, iris_mid); put(idx, 31, ey, iris_dk)
            put(idx, 34, ey, iris_mid); put(idx, 35, ey, iris_dk); put(idx, 36, ey, WHITE_HI)
            put(idx, 30, my + 1, INK); put(idx, 31, my + 1, INK); put(idx, 32, my, INK); put(idx, 33, my, INK); put(idx, 34, my - 1, WHITE_HI); put(idx, 35, my - 1, INK)

        elif idx == 6:  # Furioso (furrowed brows, wide staring eyes, battle shout open mouth!)
            put(idx, 28, ey - 3, INK); put(idx, 29, ey - 2, INK); put(idx, 30, ey - 2, INK); put(idx, 31, ey - 1, INK)
            put(idx, 34, ey - 1, INK); put(idx, 35, ey - 2, INK); put(idx, 36, ey - 2, INK); put(idx, 37, ey - 3, INK)
            put(idx, 29, ey, WHITE_HI); put(idx, 30, ey, INK); put(idx, 31, ey, WHITE_HI)
            put(idx, 29, ey + 1, WHITE_HI); put(idx, 30, ey + 1, iris_dk); put(idx, 31, ey + 1, WHITE_HI)
            put(idx, 34, ey, WHITE_HI); put(idx, 35, ey, INK); put(idx, 36, ey, WHITE_HI)
            put(idx, 34, ey + 1, WHITE_HI); put(idx, 35, ey + 1, iris_dk); put(idx, 36, ey + 1, WHITE_HI)
            # Battle shout mouth
            for x in (31, 32, 33, 34): put(idx, x, my, WHITE_HI)
            for x in (31, 32, 33, 34): put(idx, x, my + 1, mouth_in)
            put(idx, 30, my, INK); put(idx, 30, my + 1, INK); put(idx, 35, my, INK); put(idx, 35, my + 1, INK)
            for x in (31, 32, 33, 34): put(idx, x, my + 2, INK)

        else:  # Sereno (relaxed brows, serene arched closed eyes ^ ^, calm gentle smile)
            put(idx, 29, ey - 3, INK); put(idx, 30, ey - 3, INK); put(idx, 31, ey - 2, INK)
            put(idx, 34, ey - 2, INK); put(idx, 35, ey - 3, INK); put(idx, 36, ey - 3, INK)
            put(idx, 29, ey, INK); put(idx, 30, ey - 1, INK); put(idx, 31, ey, INK)
            put(idx, 34, ey, INK); put(idx, 35, ey - 1, INK); put(idx, 36, ey, INK)
            put(idx, 31, my, INK); put(idx, 32, my, INK); put(idx, 33, my, INK); put(idx, 34, my - 1, INK)

    return sheet


def build_beards_sheet(med_anchors):
    """10x1 sheet anchored to 13x13 medium head (fcx=33, my=14, cy=17) with clear mouth gap."""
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

    # 0: Por Fazer (clean dotted stubble on jaw/chin)
    for dx, dy, t in [(-4, 0, 2), (-4, 1, 3), (-3, 2, 2), (-1, 2, 2), (1, 2, 2), (2, 2, 2), (3, 1, 3), (-2, 3, 3), (0, 3, 2)]:
        p(0, fcx + dx, my + dy, t)

    # 1: Bigode Fino (sleek upper lip mustache above mouth y=14)
    for dx, t in [(-3, 2), (-2, 1), (-1, 0), (0, 0), (1, 0), (2, 1), (3, 2)]:
        p(1, fcx + dx, my - 1, t)

    # 2: Bigode Curvado (grand Whitebeard/Roger upward-curled mustache!)
    for dx, dy, t in [
        (-5, -2, 2), (-4, -1, 1), (-3, -1, 1), (-2, -1, 0), (-1, -1, 0),
        (0, -1, 0), (1, -1, 0), (2, -1, 1), (3, -1, 1), (4, -1, 1), (5, -2, 2),
        (-5, -3, 1), (5, -3, 1)
    ]:
        p(2, fcx + dx, my + dy, t)

    # 3: Cavanhaque (clean chin goatee below mouth)
    for dx in (-2, -1, 0, 1): p(3, fcx + dx, my + 2, 1 if dx >= -1 else 2)
    for dx in (-1, 0, 1): p(3, fcx + dx, my + 3, 2 if dx < 0 else 1)
    p(3, fcx, cy + 1, 3)

    # 4: Barba no Queixo (clean jawline strap)
    for dx, dy, t in [
        (-5, -2, 2), (-5, -1, 2), (-5, 0, 2), (-4, 1, 2), (-3, 2, 1),
        (-2, 2, 1), (-1, 2, 1), (0, 2, 1), (1, 2, 1), (2, 2, 2), (3, 1, 2), (4, 0, 2)
    ]:
        p(4, fcx + dx, my + dy, t)

    # 5: Barba Pirata (full shaped beard with CLEAR mouth cutout at y=14!)
    for dy in range(-1, 5):
        for dx in range(-5, 5):
            if dy == -1 and -2 <= dx <= 2:
                p(5, fcx + dx, my + dy, 0 if abs(dx) <= 1 else 1)
            elif dy == 0 and -2 <= dx <= 2:
                continue  # Keep mouth expression crisp & visible!
            elif dy >= 0:
                max_span = 5 - max(0, dy - 1)
                if -max_span <= dx <= max_span - 1:
                    tone = 0 if (dy == 1 and dx >= 1) else (1 if dx >= -1 else 2)
                    p(5, fcx + dx, my + dy, tone)
    for dx in (-2, -1, 0, 1):
        pi(5, fcx + dx, my + 5)

    # 6: Barba de Marinheiro (neat squared officer beard)
    for dy in range(1, 6):
        hw = 4 if dy <= 3 else 3
        for dx in range(-hw, hw):
            tone = 0 if (dy == 1 and dx >= 0) else (1 if dy <= 3 else 2)
            p(6, fcx + dx, my + dy, tone)

    # 7: Costeletas (thick temple sideburns)
    for dy in range(-4, 2):
        p(7, fcx - 5, my + dy, 2)
        p(7, fcx - 4, my + dy, 1)
    for dy in range(-3, 1):
        p(7, fcx + 4, my + dy, 2)

    # 8: Trançada Dupla (mustache + twin hanging braids)
    for dx in range(-3, 4):
        p(8, fcx + dx, my - 1, 0 if abs(dx) <= 1 else 1)
    for dy in range(2, 8):
        p(8, fcx - 2, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx - 1, my + dy, 2 if dy % 2 == 0 else 3)
        p(8, fcx + 1, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx + 2, my + dy, 2 if dy % 2 == 0 else 3)

    # 9: Barba Real (full pointed royal beard + mustache)
    for dx in range(-4, 5):
        p(9, fcx + dx, my - 1, 0 if abs(dx) <= 1 else 1)
    for dy in range(1, 8):
        hw = max(1, 4 - (dy // 2))
        for dx in range(-hw, hw):
            tone = 0 if (dy <= 2 and dx >= 0) else (1 if dy <= 4 else 2)
            p(9, fcx + dx, my + dy, tone)
    return sheet


def build_accessories_sheet(med_anchors):
    fcx = med_anchors["faceCenterX"]
    ey = med_anchors["eyeY"]
    my = med_anchors["mouthY"]
    hx0, hy0, hx1, hy1 = med_anchors["headBox"]
    sheet = Image.new("RGBA", (CELL * 12, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    # 0: Cicatriz na Bochecha (Luffy-style under left eye)
    p(0, 29, ey + 2, SCAR_COLOR); p(0, 30, ey + 2, SCAR_COLOR); p(0, 31, ey + 2, SCAR_COLOR); p(0, 30, ey + 3, SCAR_DARK)
    # 1: Cicatriz vertical no olho esquerdo (Zoro-style)
    for dy in (-3, -2, -1, 0, 1, 2, 3):
        p(1, 30, ey + dy, SCAR_COLOR if dy % 2 == 0 else SCAR_DARK)
    # 2: Tapa-Olho
    for x in range(27, 38): p(2, x, ey - 1, INK)
    for x in (29, 30, 31):
        p(2, x, ey, DARK_MID if x == 30 else DARK_SH)
        p(2, x, ey + 1, DARK_SH)
    # 3: Óculos Redondos
    for x in range(28, 37): p(3, x, ey - 1, GOLD_MID)
    for x in (29, 30, 31):
        p(3, x, ey, GLASS_HI if x == 30 else GOLD_MID)
        p(3, x, ey + 1, GOLD_MID)
    for x in (34, 35, 36):
        p(3, x, ey, GLASS_HI if x == 35 else GOLD_MID)
        p(3, x, ey + 1, GOLD_MID)
    p(3, 32, ey, GOLD_MID); p(3, 33, ey, GOLD_MID)
    p(3, 27, ey, GOLD_SH)
    # 4: Brinco de Argola (orelha esquerda)
    p(4, hx0, ey + 2, GOLD_HI); p(4, hx0 - 1, ey + 3, GOLD_MID); p(4, hx0, ey + 4, GOLD_SH)
    # 5: Curativo no Nariz
    p(5, 32, ey + 1, WHITE_HI); p(5, 33, ey + 1, WHITE_MID); p(5, 34, ey + 1, WHITE_HI)
    # 6: Óculos Escuros de Almirante
    for x in range(27, 38): p(6, x, ey - 1, INK)
    for x in (29, 30, 31):
        p(6, x, ey, DARK_HI if x == 30 else INK)
        p(6, x, ey + 1, DARK_MID)
    for x in (34, 35, 36):
        p(6, x, ey, DARK_HI if x == 35 else INK)
        p(6, x, ey + 1, DARK_SH)
    # 7: Óculos de Atirador (testa)
    for x in range(27, 38): p(7, x, hy0 + 2, LEATHER_MID)
    for x in (29, 30): p(7, x, hy0 + 1, GLASS_HI); p(7, x, hy0 + 2, GLASS_MID)
    for x in (34, 35): p(7, x, hy0 + 1, GLASS_HI); p(7, x, hy0 + 2, GLASS_MID)
    p(7, 32, hy0 + 2, GOLD_MID)
    # 8: Máscara de Bandido (metade inferior)
    for y in range(my - 1, hy1 + 1):
        span_l = 27 if y <= my else 28 + (y - my)
        span_r = 36 if y <= my else 35 - (y - my)
        for x in range(span_l, span_r + 1):
            p(8, x, y, rgba(SECONDARY_RAMP[1 if (x + y) % 2 == 0 else 2]))
    # 9: Monóculo Dourado
    p(9, 29, ey - 1, GOLD_HI); p(9, 30, ey - 1, GOLD_HI); p(9, 31, ey - 1, GOLD_HI)
    p(9, 29, ey, GOLD_MID); p(9, 30, ey, GLASS_HI); p(9, 31, ey, GOLD_MID)
    p(9, 29, ey + 1, GOLD_MID); p(9, 30, ey + 1, GOLD_MID); p(9, 29, ey + 2, GOLD_SH); p(9, 28, ey + 3, GOLD_SH)
    # 10: Charuto Clássico
    p(10, fcx + 2, my, LEATHER_MID); p(10, fcx + 3, my, LEATHER_HI); p(10, fcx + 4, my, EMBER)
    p(10, fcx + 5, my - 1, SMOKE_HI); p(10, fcx + 6, my - 2, SMOKE_HI)
    # 11: Brincos Triplos
    for dy in (1, 2, 3): p(11, hx0, ey + dy, GOLD_HI if dy % 2 else GOLD_MID)
    return sheet


# ---------------------------------------------------------------------------
# Procedural conformal pixel-art clothes (tops, bottoms, coats, coats_back)
# ---------------------------------------------------------------------------
def build_tops_sheet(body_imgs, body_anchors):
    """12x3 sheet: 12 tops x 3 body types with smooth 2D cel shading & crisp DS/JUS seams."""
    sheet = Image.new("RGBA", (CELL * 12, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        bim = body_imgs[key]
        anc = body_anchors[key]
        torso, arms, allm = extract_torso_core_mask(bim, anc)
        y_top = anc["neckY"] + 1
        y_bot = anc["waistY"]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        ww = max(1, wx1 - wx0)
        hh = max(1, y_bot - y_top)

        def set_t(ti, x, y, col):
            px[ti * CELL + x, bi * CELL + y] = col

        for ti in range(12):
            for (x, y) in sorted(torso):
                ry = y - y_top
                rx = x - wx0
                is_hem = (y == y_bot)
                is_neck = (y == y_top and abs(x - wcx) <= 2)
                if ti == 0:  # Regata neutra
                    if y <= anc["shoulderY"] + 1 and (x <= wx0 + 1 or x >= wx1 - 1):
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
                elif ti == 2:  # Camisa listrada naval (clean horizontal stripes)
                    if (ry // 2) % 2 == 0:
                        col = shade_primary(rx, ry, ww, 0.04, hh)
                    else:
                        col = shade_secondary(rx, ww, 0.06, ry, hh)
                    if is_neck or is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 3:  # Camisa básica manga curta (smooth 2D cel shading + crisp collar & buttons)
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

            sleeve_len = {0: 0, 1: 4, 2: 4, 3: 4, 4: 0, 5: 4, 6: 9, 7: 8, 8: 9, 9: 3, 10: 9, 11: 6}[ti]
            if sleeve_len > 0:
                for (x, y) in arms:
                    if y_top <= y <= y_top + sleeve_len:
                        rx = x - wx0
                        ry = y - y_top
                        if ti in (5, 6, 10):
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
    return sheet


def extract_leg_mask(body_im, anc):
    """
    Strictly extracts the central shorts & connected lower legs via 4-neighbor BFS
    starting ONLY from the central dark shorts band. Guarantees ZERO stray hand/forearm pixels!
    """
    bpx = body_im.load()
    wx0, wx1 = anc["waistSpan"]
    wy = anc["waistY"]
    sbot = anc["shortsBotY"]
    bot_y = anc["bottomY"]
    shorts_set = {DARK_HI[:3], DARK_MID[:3], DARK_SH[:3]}

    # Seed ONLY central dark shorts pixels
    seeds = []
    for y in range(wy, min(CELL, sbot + 1)):
        for x in range(max(0, wx0 - 1), min(CELL, wx1 + 2)):
            if bpx[x, y][3] > 0 and bpx[x, y][:3] in shorts_set:
                seeds.append((x, y))
    if not seeds:
        # Fallback: opaque center hip pixels
        for y in range(wy, min(CELL, sbot + 1)):
            for x in range(wx0, wx1 + 1):
                if bpx[x, y][3] > 0:
                    seeds.append((x, y))

    leg_mask = set(seeds)
    q = deque(seeds)
    while q:
        cx, cy = q.popleft()
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nx, ny = cx + dx, cy + dy
            if (nx, ny) in leg_mask:
                continue
            if not (0 <= nx < CELL and wy <= ny <= bot_y):
                continue
            # Strictly clip horizontally above sbot to exclude hanging forearms; allow full foot span below sbot
            if ny <= sbot + 1:
                if not (wx0 - 1 <= nx <= wx1 + 1):
                    continue
            else:
                if not (wx0 - 8 <= nx <= wx1 + 6):
                    continue
            if bpx[nx, ny][3] > 0:
                leg_mask.add((nx, ny))
                q.append((nx, ny))
    return leg_mask


def build_bottoms_sheet(body_imgs, body_anchors):
    """8x3 sheet of crisp cel-shaded bottoms with belt/waistband, leg seams & zero stray arm pixels."""
    sheet = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        bim = body_imgs[key]
        anc = body_anchors[key]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        ww = max(1, wx1 - wx0)
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ankle_y = anc["ankleY"]
        bot_y = anc["bottomY"]
        hh = max(1, bot_y - wy)
        leg_mask = extract_leg_mask(bim, anc)

        def set_b(pi, x, y, col):
            px[pi * CELL + x, bi * CELL + y] = col

        for pi in range(8):
            for (x, y) in sorted(leg_mask):
                rx = x - wx0
                ry = y - wy
                is_belt = (y == wy or (y == wy + 1 and pi in (3, 4, 6)))
                is_crotch_seam = (sbot - 5 <= y <= sbot + 1 and x == wcx)

                if pi == 0:  # Bermuda neutra + sandálias
                    if y <= sbot:
                        if y == wy:
                            col = DARK_SH if abs(x - wcx) > 1 else GOLD_MID
                        elif y == sbot:
                            col = WHITE_MID
                        elif is_crotch_seam:
                            col = INK
                        else:
                            col = shade_primary(rx, ry, ww, 0.0, sbot - wy)
                        set_b(pi, x, y, col)
                    elif y >= bot_y - 1:
                        set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 1:  # Calça + Sandálias
                    if y <= ankle_y:
                        if is_belt:
                            col = GOLD_HI if abs(x - wcx) <= 0 else LEATHER_SH
                        elif is_crotch_seam:
                            col = INK
                        elif y == ankle_y:
                            col = rgba(PRIMARY_RAMP[3])
                        else:
                            col = shade_primary(rx, ry, ww, 0.02, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 2:  # Calça + Botas de couro
                    if y <= ankle_y - 2:
                        if y == wy:
                            col = GOLD_HI if abs(x - wcx) <= 0 else LEATHER_SH
                        elif is_crotch_seam:
                            col = INK
                        else:
                            col = shade_primary(rx, ry, ww, 0.02, hh)
                        set_b(pi, x, y, col)
                    elif y == ankle_y - 1:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, ww, ry, hh))

                elif pi == 3:  # Calça Pirata c/ Faixa
                    if y <= wy + 2:
                        set_b(pi, x, y, shade_secondary(rx, ww, 0.12, ry, 3))
                    elif y == wy + 3:
                        set_b(pi, x, y, INK)
                    elif y <= ankle_y - 1:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, ww, 0.02, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh))

                elif pi == 4:  # Calça Naval Branca
                    if y <= wy + 1:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else DARK_SH)
                    elif y <= ankle_y - 2:
                        set_b(pi, x, y, INK if is_crotch_seam else shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww, ry, hh))
                    elif y == ankle_y - 1:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh))

                elif pi == 5:  # Calça Social Preta
                    if y == wy:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 0 else DARK_SH)
                    elif is_crotch_seam:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww, ry, hh))

                elif pi == 6:  # Hakama de Wano
                    if y <= wy + 2:
                        set_b(pi, x, y, shade_secondary(rx, ww, 0.15, ry, 3))
                    elif y == wy + 3:
                        set_b(pi, x, y, INK)
                    elif y <= ankle_y - 1:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, ww, 0.0, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, WHITE_MID if y == ankle_y else LEATHER_MID)

                else:  # Grevas Blindadas
                    if y <= sbot + 1:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, ww, 0.0, hh)
                        set_b(pi, x, y, col)
                    elif y == sbot + 2:
                        set_b(pi, x, y, GOLD_MID)
                    else:
                        set_b(pi, x, y, shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww, ry, hh))
    return sheet


def build_coats_sheets(body_imgs, body_anchors):
    """
    8x3 front & back coat sheets contoured organically to each body silhouette!
    Open front chests, rounded shoulders, billowing tapered hems, crisp internal ink seams.
    """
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
        arm_pad = 3 if key == "slim" else (4 if key == "medium" else 5)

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
                # Natural drape: rounded at shoulders, gently sweeps BACK (left) as it flows down!
                round_top = -2 if t < 0.06 else (-1 if t < 0.14 else 0)
                lx = wx0 - arm_pad - round(t * 4.5) - round_top
                rx = wx1 + 1 + round(t * 1.2) + round_top
                for x in range(lx, rx + 1):
                    # Subtle wavy cape bottom edge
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
            # 0: Jaqueta pirata curta aberta (curved open collar, lapels, waist trim)
            if ci == 0:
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

            # 1: Bandoleira de municao (diagonal leather strap + waist belt)
            elif ci == 1:
                for y in range(sy, wy + 1):
                    t = (y - sy) / max(1, wy - sy)
                    bx = round((wx0 - 1) + t * (wx1 - wx0 + 1))
                    for dx in (-1, 0, 1):
                        col = INK if dx == -1 and y % 2 else (GOLD_HI if (dx == 0 and y % 3 == 0) else LEATHER_MID)
                        sf(ci, bx + dx, y, col)
                for x in range(wx0 - 1, wx1 + 2):
                    sf(ci, x, wy, GOLD_HI if x == wcx else LEATHER_SH)

            # 2: Sobretudo de Capitao (open front trenchcoat with curved hem & lapels!)
            elif ci == 2:
                draw_billowing_back(
                    ci, sy - 1, sbot + 4,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.15),
                    hem_col=GOLD_MID
                )
                for y in range(sy - 1, sbot + 3):
                    t = (y - sy) / max(1, sbot + 3 - sy)
                    lx = wx0 - 2 - int(t * 2)
                    rx = wx1 + 1 + int(t * 1.5)
                    # Front remains wide open revealing the shirt & pants inside!
                    for x in range(lx, rx + 1):
                        is_edge = (y <= sy + 1) or (x <= wx0 - 1) or (x >= wx1)
                        if not is_edge:
                            continue
                        col = shade_primary(x - lx, y - sy, rx - lx, 0.05)
                        if y == sy - 1: col = GOLD_HI
                        elif x == wx0 - 1 or x == wx1: col = GOLD_MID if y % 4 == 0 else INK
                        elif y == sbot + 2: col = GOLD_SH
                        sf(ci, x, y, col)

            # 3: Capa de Capitao Pirata nos ombros (classic swooping mantle + gold clasp!)
            elif ci == 3:
                draw_billowing_back(
                    ci, sy - 1, sbot + 6,
                    lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[2 if ((x + y // 3) % 5 == 0) else 1]) if x > lx + 2 else rgba(PRIMARY_RAMP[3]),
                    hem_col=GOLD_SH
                )
                # Curved shoulder mantle collar & gold clasp across upper chest
                for x in range(wx0 - 3, wx1 + 2):
                    if x in (wx0 - 3, wx1 + 1):
                        sf(ci, x, sy, GOLD_HI)
                    else:
                        sf(ci, x, sy - 1, shade_primary(x - wx0, 0, ww))
                        sf(ci, x, sy, GOLD_MID if x in (wcx - 1, wcx, wcx + 1) else shade_primary(x - wx0, 1, ww))
                sf(ci, wcx, sy + 1, GOLD_HI)
                sf(ci, wcx - 1, sy + 1, INK)
                # Small draped left shoulder trim
                for y in range(sy + 1, sy + 5):
                    sf(ci, wx0 - 3, y, shade_primary(0, y - sy, ww))
                    sf(ci, wx0 - 2, y, INK if y == sy + 4 else shade_primary(1, y - sy, ww))

            # 4: CASACO "JUSTICA" DA MARINHA (iconic One Piece draped Admiral/Captain coat!)
            elif ci == 4:
                draw_billowing_back(
                    ci, sy - 1, sbot + 7,
                    lambda x, y, lx, rx, t: WHITE_SH if (x < lx + 2 or ((x + y // 4) % 6 == 0)) else (WHITE_HI if x > rx - 4 else WHITE_MID),
                    hem_col=NAVY_MID,
                    stripe_col=NAVY_HI
                )
                # Standing crisp white high collar framing the neck!
                for x in (wx0 - 2, wx0 - 1, wx1, wx1 + 1):
                    sf(ci, x, ny, WHITE_HI)
                    sf(ci, x, sy - 1, WHITE_MID)
                # Ornate gold epaulets perched on the rounded shoulders!
                for x in (wx0 - 3, wx0 - 2, wx0 - 1):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x != wx0 - 3 else GOLD_SH)
                for x in (wx1, wx1 + 1, wx1 + 2):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x != wx1 + 2 else GOLD_SH)
                # Iconic draped empty sleeve hanging naturally behind the left shoulder!
                for y in range(sy + 1, wy + 5):
                    t = (y - sy) / max(1, wy + 5 - sy)
                    sx = wx0 - 3 - int(t * 2)
                    sf(ci, sx, y, WHITE_MID)
                    sf(ci, sx + 1, y, WHITE_HI)
                    if y == wy + 3: sf(ci, sx, y, NAVY_MID); sf(ci, sx + 1, y, NAVY_HI)
                    if y == wy + 4: sf(ci, sx, y, GOLD_MID); sf(ci, sx + 1, y, GOLD_HI)
                # Right lapel edge curving down beside chest (keeps the uniform/buttons wide visible!)
                for y in range(sy + 1, wy + 4):
                    sf(ci, wx1 + 1, y, WHITE_HI)
                    sf(ci, wx1 + 2, y, WHITE_MID if y < wy + 2 else NAVY_MID)
                # Thin gold shoulder cord link
                sf(ci, wx0, sy, GOLD_HI)

            # 5: Manto de pele de inverno (billowing cloak + fluffy white fur collar!)
            elif ci == 5:
                draw_billowing_back(
                    ci, sy - 1, sbot + 4,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.15)
                )
                for y in range(sy - 2, sy + 2):
                    for x in range(wx0 - 4, wx1 + 3):
                        if y == sy - 2 and x in (wx0 - 4, wx1 + 2): continue
                        if y == sy + 1 and (x % 3 == 0): continue
                        sf(ci, x, y, FUR_HI if (x + y) % 2 == 0 else FUR_MID)

            # 6: Haori aberto de Wano (open samurai kimono jacket — keeps torso wide open!)
            elif ci == 6:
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

            # 7: Jaleco longo de cientista/medico (open front tails!)
            else:
                draw_billowing_back(
                    ci, sy, sbot + 4,
                    lambda x, y, lx, rx, t: WHITE_SH if x < lx + 2 else WHITE_MID
                )
                for y in range(sy, sbot + 3):
                    lx = wx0 - 2 - (1 if y > wy else 0)
                    rx = wx1 + 1 + (1 if y > wy else 0)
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

    # 1. Base bodies (3x1)
    bodies_src = Image.open(SRC_FILES["bodies"]).convert("RGB")
    bw, bh = bodies_src.size
    body_imgs = {}
    body_anchors = {}
    target_heights = {"slim": 56, "medium": 58, "heavy": 60}
    sheet_bodies = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    for i, key in enumerate(BODY_KEYS):
        cell = bodies_src.crop((int(i * bw / 3), 0, int((i + 1) * bw / 3), bh))
        bim, anc = process_body_cell(cell, target_heights[key], key)
        body_imgs[key] = bim
        body_anchors[key] = anc
        sheet_bodies.paste(bim, (i * CELL, 0), bim)
        print(f"Body {key}: head={anc['headBox']}, eyeY={anc['eyeY']}, mouthY={anc['mouthY']}, waist={anc['waistY']} {anc['waistSpan']}, handR={anc['rightHand']}")
    sheet_bodies.save(OUT_CUSTOMIZER / "sheet_bodies.png")

    med = body_anchors["medium"]
    med_head = med["headBox"]
    med_hand = med["rightHand"]

    # 2. Hairs (14 styles -> 14x2 sheet: row 0 = front, row 1 = back, sized for 13x13 anime head)
    h1 = Image.open(SRC_FILES["hairs_1"]).convert("RGB")
    h2 = Image.open(SRC_FILES["hairs_2"]).convert("RGB")
    hair_specs = [
        (h1, 0, 0, 15, 0, -1, 24, False),
        (h1, 1, 0, 11, 0, 1,  18, False),
        (h1, 2, 0, 15, 0, 0,  23, False),
        (h1, 3, 0, 13, 0, 0,  20, False),
        (h1, 0, 1, 16, 1, -2, 24, False),
        (h1, 1, 1, 17, 0, -3, 21, False),
        (h1, 2, 1, 18, -2, 0, 24, True),
        (h1, 3, 1, 18, 0, -2, 26, False),
        (h2, 0, 0, 15, -1, 0, 22, False),
        (h2, 1, 0, 21, -1, 0, 22, True),
        (h2, 2, 0, 20, -2, 0, 24, True),
        (h2, 3, 0, 16, -1, -2, 19, False),
        (h2, 0, 1, 23, -2, 0, 26, True),
        (h2, 1, 1, 22, -1, 0, 21, True),
    ]
    sheet_hairs = Image.new("RGBA", (CELL * 14, CELL * 2), (0, 0, 0, 0))
    for i, (src, col, row, th, dx, dy, mw, split_back) in enumerate(hair_specs):
        sw, sh = src.size
        cell = src.crop((int(col * sw / 4), int(row * sh / 2), int((col + 1) * sw / 4), int((row + 1) * sh / 2)))
        f_im, b_im = build_hair_cell(cell, th, med_head, dx=dx, dy=dy, max_w=mw, keep_back_split=split_back)
        sheet_hairs.paste(f_im, (i * CELL, 0), f_im)
        sheet_hairs.paste(b_im, (i * CELL, CELL), b_im)
    sheet_hairs.save(OUT_CUSTOMIZER / "sheet_hairs.png")

    # 3. Hats (14 styles -> 14x1 sheet, sized for 13x13 head, lifted cleanly above eyebrows/eyes!)
    ht1 = Image.open(SRC_FILES["hats_1"]).convert("RGB")
    ht2 = Image.open(SRC_FILES["hats_2"]).convert("RGB")
    hat_specs = [
        (ht1, 0, 0, 19, -1, 3),
        (ht1, 1, 0, 19, 1,  2),
        (ht1, 2, 0, 18, 0,  2),
        (ht1, 3, 0, 19, 0,  2),
        (ht1, 0, 1, 19, -1, 3),
        (ht1, 1, 1, 24, 0,  2),
        (ht1, 2, 1, 25, 0,  1),
        (ht1, 3, 1, 26, 0,  1),
        (ht2, 0, 0, 24, 0,  2),
        (ht2, 1, 0, 22, 0,  1),
        (ht2, 2, 0, 20, 1,  2),
        (ht2, 3, 0, 21, 1,  1),
        (ht2, 0, 1, 21, 0,  5),
        (ht2, 1, 1, 23, 0,  3),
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

    # 5. Tops, Bottoms, Coats (front + back)
    sheet_tops = build_tops_sheet(body_imgs, body_anchors)
    sheet_tops.save(OUT_CUSTOMIZER / "sheet_tops.png")
    sheet_bottoms = build_bottoms_sheet(body_imgs, body_anchors)
    sheet_bottoms.save(OUT_CUSTOMIZER / "sheet_bottoms.png")
    sheet_coats, sheet_coats_back = build_coats_sheets(body_imgs, body_anchors)
    sheet_coats.save(OUT_CUSTOMIZER / "sheet_coats.png")
    sheet_coats_back.save(OUT_CUSTOMIZER / "sheet_coats_back.png")

    # 6. Weapons (6 classes x 3 tiers -> 6x3 sheet)
    w1 = Image.open(SRC_FILES["weapons_1"]).convert("RGB")
    w2 = Image.open(SRC_FILES["weapons_2"]).convert("RGB")
    weapon_specs = [
        (0, 0, w1, 0, 0, 8,  "fist",   False, -1, 0, 9),
        (0, 1, w1, 1, 0, 9,  "fist",   False, -1, 0, 10),
        (0, 2, w1, 2, 0, 10, "fist",   False, -1, 0, 11),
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

    cols = 5
    rows = 3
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
        col = 2 + ri
        row = 2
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
        crop = c.crop((21, 1, 45, 25))  # 24x24 around medium 13x13 head
        zoom = crop.resize((24 * 4, 24 * 4), Image.NEAREST)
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


if __name__ == "__main__":
    main()
