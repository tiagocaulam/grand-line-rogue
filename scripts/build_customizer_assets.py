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


def process_body_cell(cell_rgb, target_h, body_key):
    """Extract, normalize, and remap a base male body to SKIN_RAMP + charcoal shorts."""
    clean = remove_bg_bfs(cell_rgb, strict_green=False, remove_holes=True)
    # Remove JPEG speckle dust
    clean = keep_largest_components(clean, min_ratio=0.08, max_keep=2)
    # Strip the thick generated outline *after* downscaling so body proportions match closely
    small = downscale_fit_height(clean, target_h, max_w=46, threshold=0.42)
    small = strip_outer_dark_outline(small, lum_thresh=66)
    small = keep_largest_components(small, min_ratio=0.1, max_keep=1)
    # Re-anchor after stripping 1px outline
    small = crop_alpha(small)
    sw, sh = small.size

    # Map pixels to SKIN_RAMP (warm peach), DARK shorts (low saturation dark), or INK (internal outline)
    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    ox = CELL // 2 - sw // 2
    oy = 63 - sh  # feet bottom pixel sits strictly at y=62
    sp = small.load()
    cp = canvas.load()

    # Collect skin luminance stats so every body uses the full balanced 4-tone ramp
    skin_lums = []
    for y in range(sh):
        for x in range(sw):
            r, g, b, a = sp[x, y]
            if a == 0:
                continue
            sat = max(r, g, b) - min(r, g, b)
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            is_shorts_zone = (0.50 * sh <= y <= 0.78 * sh)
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
            is_shorts_zone = (0.49 * sh <= y <= 0.79 * sh)
            if lum < 44:
                # Internal dark separation line
                cp[tx, ty] = INK
            elif (is_shorts_zone and sat < 35 and lum < 130) or (sat < 22 and lum < 105):
                # Plain dark neutral shorts
                if lum >= 78:
                    cp[tx, ty] = DARK_HI
                elif lum >= 58:
                    cp[tx, ty] = DARK_MID
                else:
                    cp[tx, ty] = DARK_SH
            else:
                # Skin ramp
                if lum >= q3:
                    cp[tx, ty] = rgba(SKIN_RAMP[0])
                elif lum >= q2:
                    cp[tx, ty] = rgba(SKIN_RAMP[1])
                elif lum >= q1:
                    cp[tx, ty] = rgba(SKIN_RAMP[2])
                else:
                    cp[tx, ty] = rgba(SKIN_RAMP[3])

    # Clean tiny stray internal outline holes in top head dome so face looks crisp
    # Detect anatomical anchors directly from the pixel silhouette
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

    # Head width narrows dramatically at the neck! Scan top 40% to locate chin/neck row.
    widths = []
    for y in range(top_y, min(bot_y, top_y + 24)):
        sp = row_span(im, y)
        widths.append((y, (sp[1] - sp[0] + 1) if sp else 0, sp))
    # Find max width in head region (first 12 rows)
    head_peak_y, head_peak_w, _ = max(widths[:11], key=lambda t: t[1])
    # Neck is the minimum width right after head_peak_y
    neck_cand = [t for t in widths if t[0] > head_peak_y and t[0] <= head_peak_y + 10]
    neck_y, neck_w, neck_sp = min(neck_cand, key=lambda t: t[1]) if neck_cand else (top_y + 12, 6, (29, 34))

    head_rows = [row_span(im, y) for y in range(top_y, neck_y)]
    head_rows = [r for r in head_rows if r]
    hx0 = min(r[0] for r in head_rows)
    hx1 = max(r[1] for r in head_rows)
    head_cx = round((hx0 + hx1) / 2)
    # 3/4 right facing bias: front of face slightly right of center
    face_cx = head_cx + 1
    head_h = neck_y - top_y
    eye_y = top_y + round(head_h * 0.48)
    mouth_y = top_y + round(head_h * 0.78)

    # Shorts rows (exact y-range of plain dark shorts)
    shorts_ys = [y for y in range(CELL) if sum(1 for x in range(CELL) if px[x, y][:3] in shorts_set) >= 4]
    waist_y = min(shorts_ys) if shorts_ys else (top_y + round((bot_y - top_y) * 0.50))
    shorts_bot_y = max(shorts_ys) if shorts_ys else (top_y + round((bot_y - top_y) * 0.75))

    # Shoulder row: widest skin-only region right below neck_y (before shorts)
    shoulder_y = neck_y + 2
    # Torso interior (exclude hanging outer arms by detecting side gaps or inner contiguous skin band)
    # Detect inner torso x-bounds at chest and waist
    waist_sp = row_span(im, waist_y) or (26, 38)
    chest_y = neck_y + max(3, round((waist_y - neck_y) * 0.35))

    # Detect contiguous runs on chest_y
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

    # Pick widest hand/wrist in right side near waist_y
    hand_y = waist_y + 2
    r_runs = runs_on_row(hand_y, only_opaque=True)
    right_hand = (r_runs[-1][1] - 1, hand_y) if r_runs else (waist_sp[1] + 2, hand_y)
    # Actually detect widest arm span between shoulder_y and waist_y+4
    max_rx = 0
    for y in range(shoulder_y + 2, min(CELL, waist_y + 5)):
        rs = runs_on_row(y, only_opaque=False)
        for rx0, rx1 in rs:
            if rx1 > max_rx and (y >= waist_y - 2):
                max_rx = rx1
                right_hand = (rx1 - 1, y)

    # Also detect left (back-side visual) hand in case needed
    left_hand_sp = row_span(im, min(CELL - 1, waist_y + 3))
    left_hand = (left_hand_sp[0] + 1, waist_y + 3) if left_hand_sp else (20, waist_y + 3)

    # Hard-validated head/neck/hand anchors for our 3 exact base silhouettes (DS/JUS proportions)
    verified = {
        "slim":   {"headBox": [28, 9, 36, 18], "eyeY": 13, "mouthY": 16, "chinY": 18, "neckY": 19, "shoulderY": 21, "waistY": 34, "waistSpan": [29, 39], "shortsBotY": 46, "rightHand": [39, 39], "leftHand": [24, 39], "frontFoot": [37, 60]},
        "medium": {"headBox": [28, 7, 37, 16], "eyeY": 11, "mouthY": 14, "chinY": 16, "neckY": 17, "shoulderY": 19, "waistY": 34, "waistSpan": [28, 39], "shortsBotY": 46, "rightHand": [40, 38], "leftHand": [24, 39], "frontFoot": [37, 60]},
        "heavy":  {"headBox": [27, 5, 37, 14], "eyeY": 9,  "mouthY": 12, "chinY": 14, "neckY": 15, "shoulderY": 17, "waistY": 33, "waistSpan": [26, 40], "shortsBotY": 46, "rightHand": [43, 37], "leftHand": [22, 39], "frontFoot": [38, 60]},
    }
    if body_key in verified:
        v = verified[body_key]
        hx0, hy0, hx1, hy1 = v["headBox"]
        hcx = round((hx0 + hx1) / 2)
        return {
            "key": body_key,
            "topY": top_y,
            "bottomY": bot_y,
            "headBox": v["headBox"],
            "headCenter": [hcx, (hy0 + hy1) // 2],
            "faceCenterX": hcx + 1,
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


def shade_primary(rel_x, rel_y, w=12, lum_bias=0):
    t = (rel_x / max(1, w)) * 0.65 + lum_bias
    if t > 0.62:
        return rgba(PRIMARY_RAMP[0])
    if t > 0.34:
        return rgba(PRIMARY_RAMP[1])
    if t > 0.14:
        return rgba(PRIMARY_RAMP[2])
    return rgba(PRIMARY_RAMP[3])


def shade_secondary(rel_x, w=12, bias=0):
    t = (rel_x / max(1, w)) * 0.7 + bias
    if t > 0.65:
        return rgba(SECONDARY_RAMP[0])
    if t > 0.36:
        return rgba(SECONDARY_RAMP[1])
    if t > 0.16:
        return rgba(SECONDARY_RAMP[2])
    return rgba(SECONDARY_RAMP[3])


def shade_fixed(hi, mid, sh, rel_x, w=12):
    t = rel_x / max(1, w)
    if t > 0.68:
        return hi
    if t > 0.30:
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
                if tx >= hx1 - 2 or tx <= hx0 + 1:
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
    # Sit cleanly on the brow above eyeY (eyeY is hy0+4)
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
    """8x1 sheet of crisp anime eyes in medium head coordinates."""
    fcx = med_anchors["faceCenterX"]
    ey = med_anchors["eyeY"]
    sheet = Image.new("RGBA", (CELL * 8, CELL), (0, 0, 0, 0))

    def put(px, idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    px = sheet.load()
    lx, rx = fcx - 2, fcx + 2
    iris_hi = rgba(PRIMARY_RAMP[0])
    iris_mid = rgba(PRIMARY_RAMP[1])
    iris_dk = rgba(PRIMARY_RAMP[2])

    for idx in range(8):
        if idx == 0:
            for dx in (0, 1, 2): put(px, idx, lx + dx, ey - 2, INK)
            for dx in (0, 1): put(px, idx, rx + dx, ey - 2, INK)
            put(px, idx, lx, ey, WHITE_HI)
            put(px, idx, lx + 1, ey, iris_mid)
            put(px, idx, lx + 1, ey - 1, iris_hi)
            put(px, idx, lx + 2, ey, INK)
            put(px, idx, rx, ey, iris_mid)
            put(px, idx, rx + 1, ey, INK)
            put(px, idx, fcx + 1, ey + 3, INK)
            put(px, idx, fcx + 2, ey + 3, INK)
        elif idx == 1:
            put(px, idx, lx, ey - 2, INK); put(px, idx, lx + 1, ey - 1, INK); put(px, idx, lx + 2, ey - 1, INK)
            put(px, idx, rx, ey - 1, INK); put(px, idx, rx + 1, ey - 2, INK)
            put(px, idx, lx, ey, WHITE_HI); put(px, idx, lx + 1, ey, iris_dk); put(px, idx, lx + 2, ey, iris_mid)
            put(px, idx, rx, ey, iris_dk); put(px, idx, rx + 1, ey, WHITE_HI)
            for dx in (0, 1, 2): put(px, idx, fcx + dx, ey + 3, INK)
        elif idx == 2:
            for dx in (0, 1, 2): put(px, idx, lx + dx, ey - 1, INK)
            for dx in (0, 1): put(px, idx, rx + dx, ey - 1, INK)
            put(px, idx, lx, ey, WHITE_HI); put(px, idx, lx + 1, ey, iris_mid); put(px, idx, lx + 2, ey, iris_dk)
            put(px, idx, rx, ey, iris_dk); put(px, idx, rx + 1, ey, WHITE_MID)
            put(px, idx, fcx + 1, ey + 3, INK)
        elif idx == 3:
            for dx in (0, 1): put(px, idx, lx + dx, ey - 2, INK)
            put(px, idx, rx, ey - 2, INK)
            put(px, idx, lx, ey, WHITE_HI); put(px, idx, lx + 1, ey, iris_hi); put(px, idx, lx + 2, ey, iris_mid)
            put(px, idx, rx, ey, iris_mid); put(px, idx, rx + 1, ey, WHITE_HI)
            for dx in (0, 1, 2):
                put(px, idx, fcx + dx, ey + 3, INK)
                put(px, idx, fcx + dx, ey + 4, WHITE_HI)
            put(px, idx, fcx + 1, ey + 5, INK)
        elif idx == 4:
            for dx in (0, 1, 2): put(px, idx, lx + dx, ey - 2, INK)
            put(px, idx, lx, ey, WHITE_HI); put(px, idx, lx + 1, ey, iris_mid); put(px, idx, lx + 1, ey - 1, WHITE_HI); put(px, idx, lx + 2, ey, iris_dk)
            put(px, idx, lx, ey + 1, WHITE_MID); put(px, idx, lx + 1, ey + 1, iris_mid)
            put(px, idx, rx, ey - 2, INK); put(px, idx, rx, ey, iris_mid); put(px, idx, rx + 1, ey, WHITE_HI); put(px, idx, rx, ey + 1, iris_dk)
            put(px, idx, fcx + 1, ey + 3, INK); put(px, idx, fcx + 2, ey + 3, INK)
        elif idx == 5:
            put(px, idx, lx, ey - 2, INK); put(px, idx, lx + 1, ey - 2, INK); put(px, idx, lx + 2, ey - 1, INK)
            put(px, idx, lx, ey, iris_mid); put(px, idx, lx + 1, ey, WHITE_HI); put(px, idx, lx + 2, ey, iris_dk)
            put(px, idx, rx, ey - 1, INK); put(px, idx, rx, ey, iris_hi); put(px, idx, rx + 1, ey, INK)
            put(px, idx, fcx, ey + 3, INK); put(px, idx, fcx + 1, ey + 3, INK); put(px, idx, fcx + 2, ey + 3, WHITE_HI)
        elif idx == 6:
            for dx in (-1, 0, 1, 2): put(px, idx, lx + dx, ey - 2, INK)
            put(px, idx, lx, ey - 1, iris_dk); put(px, idx, lx + 1, ey, iris_mid); put(px, idx, lx + 2, ey, INK)
            put(px, idx, rx, ey - 2, INK); put(px, idx, rx + 1, ey - 2, INK)
            put(px, idx, rx, ey, iris_dk); put(px, idx, rx + 1, ey, WHITE_MID)
            for dx in (0, 1, 2): put(px, idx, fcx + dx, ey + 3, INK)
        else:
            for dx in (0, 1): put(px, idx, lx + dx, ey - 2, INK)
            put(px, idx, lx, ey, INK); put(px, idx, lx + 1, ey - 1, INK); put(px, idx, lx + 2, ey, INK)
            put(px, idx, rx, ey - 1, INK); put(px, idx, rx + 1, ey, INK)
            put(px, idx, fcx + 1, ey + 3, INK); put(px, idx, fcx + 2, ey + 3, INK)
    return sheet


def build_beards_sheet(med_anchors):
    fcx = med_anchors["faceCenterX"]
    my = med_anchors["mouthY"]
    cy = med_anchors["chinY"]
    sheet = Image.new("RGBA", (CELL * 10, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    for dx, dy, t in [(-2, 1, 2), (-1, 2, 2), (0, 2, 1), (1, 2, 2), (2, 2, 2), (3, 1, 3), (-1, 0, 3), (2, 0, 3)]:
        p(0, fcx + dx, my + dy, t)
    for dx, dy, t in [(-1, -1, 1), (0, -1, 0), (1, -1, 0), (2, -1, 1), (3, -1, 2)]:
        p(1, fcx + dx, my + dy, t)
    for dx, dy, t in [(-3, -1, 2), (-2, -2, 1), (-1, -1, 0), (0, -1, 0), (1, -1, 0), (2, -1, 1), (3, -2, 1), (4, -1, 2)]:
        p(2, fcx + dx, my + dy, t)
    for dx in (0, 1, 2): p(3, fcx + dx, my + 1, 1)
    for dx in (0, 1): p(3, fcx + dx, my + 2, 2)
    p(3, fcx + 1, cy, 3)
    for dx, dy, t in [(-3, -1, 2), (-3, 0, 2), (-2, 1, 1), (-1, 1, 1), (0, 2, 1), (1, 2, 1), (2, 2, 2), (3, 1, 2)]:
        p(4, fcx + dx, my + dy, t)
    for dy in range(-1, 4):
        for dx in range(-3, 4):
            if dy == -1 and dx in (0, 1, 2): p(5, fcx + dx, my + dy, 0)
            elif dy == 0 and dx in (0, 1, 2): continue
            elif dy >= 0 and (-3 + max(0, dy - 1) <= dx <= 3 - max(0, dy - 2)):
                p(5, fcx + dx, my + dy, 1 if dx >= 0 else 2)
    for dy in range(0, 5):
        for dx in range(-3, 4):
            if abs(dx) <= 3 - (dy // 2):
                p(6, fcx + dx, my + dy, 0 if dy == 0 else (1 if dy < 3 else 2))
    for dy in range(-3, 2):
        p(7, fcx - 3, my + dy, 2); p(7, fcx - 2, my + dy + 1, 1)
    for dy in range(-1, 1):
        p(7, fcx + 3, my + dy, 2)
    for dx in (-2, -1, 0, 1, 2, 3): p(8, fcx + dx, my + 1, 1)
    for dy in range(2, 6):
        p(8, fcx - 1, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx + 2, my + dy, 1 if dy % 2 == 0 else 2)
    for dx in (-2, -1, 0, 1, 2, 3): p(9, fcx + dx, my - 1, 0 if dx in (0, 1) else 1)
    for dy in range(1, 6):
        span = max(0, 2 - dy // 2)
        for dx in range(-span, span + 2):
            p(9, fcx + dx, my + dy, 1 if dy < 3 else 2)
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

    p(0, fcx - 2, ey + 2, SCAR_COLOR); p(0, fcx - 1, ey + 2, SCAR_COLOR); p(0, fcx - 1, ey + 3, SCAR_DARK)
    for dy in (-2, -1, 0, 1, 2, 3): p(1, fcx - 1, ey + dy, SCAR_COLOR if dy % 2 == 0 else SCAR_DARK)
    for dx in (-3, -2, -1, 0, 1, 2, 3): p(2, fcx + dx, ey - 1 if dx < -1 else ey - 2, INK)
    for dx in (-2, -1, 0): p(2, fcx + dx, ey, DARK_MID if dx == -1 else DARK_SH); p(2, fcx + dx, ey + 1, DARK_SH)
    for dx in (-2, -1, 0, 1, 2, 3): p(3, fcx + dx, ey - 1, GOLD_MID)
    for dy in (0, 1):
        p(3, fcx - 2, ey + dy, GOLD_MID); p(3, fcx - 1, ey + dy, GLASS_HI); p(3, fcx, ey + dy, GOLD_MID)
        p(3, fcx + 1, ey + dy, GLASS_HI); p(3, fcx + 2, ey + dy, GOLD_MID)
    p(3, fcx - 3, ey, GOLD_SH)
    p(4, hx0 + 1, ey + 3, GOLD_HI); p(4, hx0, ey + 4, GOLD_MID); p(4, hx0 + 1, ey + 5, GOLD_SH)
    p(5, fcx + 1, ey + 1, WHITE_HI); p(5, fcx + 2, ey + 1, WHITE_MID); p(5, fcx + 3, ey + 1, WHITE_HI)
    for dx in (-3, -2, -1, 0, 1, 2, 3, 4): p(6, fcx + dx, ey - 1, INK)
    for dx in (-2, -1, 0): p(6, fcx + dx, ey, DARK_HI if dx == -1 else INK); p(6, fcx + dx, ey + 1, DARK_MID)
    for dx in (2, 3): p(6, fcx + dx, ey, INK); p(6, fcx + dx, ey + 1, DARK_SH)
    for dx in (-3, -2, -1, 0, 1, 2, 3): p(7, fcx + dx, hy0 + 2, LEATHER_MID)
    for dx in (-1, 0): p(7, fcx + dx, hy0 + 1, GLASS_HI); p(7, fcx + dx, hy0 + 2, GLASS_MID)
    for dx in (2, 3): p(7, fcx + dx, hy0 + 1, GLASS_HI); p(7, fcx + dx, hy0 + 2, GLASS_MID)
    p(7, fcx + 1, hy0 + 2, GOLD_MID)
    for dy in range(ey + 2, hy1 + 1):
        for dx in range(hx0 + 1, hx1 + 1):
            p(8, dx, dy, rgba(SECONDARY_RAMP[1 if (dx + dy) % 2 == 0 else 2]))
    p(9, fcx - 2, ey - 1, GOLD_HI); p(9, fcx - 1, ey - 1, GOLD_HI); p(9, fcx - 2, ey, GLASS_HI)
    p(9, fcx - 1, ey, GOLD_MID); p(9, fcx - 2, ey + 1, GOLD_MID); p(9, fcx - 2, ey + 2, GOLD_SH); p(9, fcx - 3, ey + 3, GOLD_SH)
    p(10, fcx + 2, my, LEATHER_MID); p(10, fcx + 3, my, LEATHER_HI); p(10, fcx + 4, my, EMBER)
    p(10, fcx + 5, my - 1, SMOKE_HI); p(10, fcx + 6, my - 2, SMOKE_HI)
    p(11, hx0 + 1, ey + 2, GOLD_HI); p(11, hx0 + 1, ey + 3, GOLD_MID); p(11, hx0 + 1, ey + 4, GOLD_HI)
    return sheet


# ---------------------------------------------------------------------------
# Procedural conformal pixel-art clothes (tops, bottoms, coats, coats_back)
# ---------------------------------------------------------------------------
def build_tops_sheet(body_imgs, body_anchors):
    """12x3 sheet: 12 tops x 3 body types with crisp DS/JUS internal ink seams."""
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

        def set_t(ti, x, y, col):
            px[ti * CELL + x, bi * CELL + y] = col

        for ti in range(12):
            for (x, y) in sorted(torso):
                ry = y - y_top
                rx = x - wx0
                if ti == 0:  # Regata
                    if y <= anc["shoulderY"] + 1 and (x <= wx0 + 1 or x >= wx1 - 1): continue
                    col = shade_primary(rx, ry, ww, 0.05)
                    if y == y_bot: col = rgba(PRIMARY_RAMP[3])
                    set_t(ti, x, y, col)
                elif ti == 1:  # Camisa aberta (Luffy style)
                    if abs(x - wcx) <= 1 and y >= y_top + 1:
                        continue
                    col = shade_primary(rx, ry, ww)
                    if abs(x - wcx) == 2 and y >= y_top + 1: col = INK
                    elif y == y_bot and ry % 2 == 0: col = GOLD_MID
                    set_t(ti, x, y, col)
                elif ti == 2:  # Camisa listrada
                    if (ry // 2) % 2 == 0:
                        set_t(ti, x, y, shade_primary(rx, ry, ww, 0.05))
                    else:
                        set_t(ti, x, y, shade_secondary(rx, ww))
                elif ti == 3:  # Camisa basica manga curta
                    set_t(ti, x, y, shade_primary(rx, ry, ww))
                    if y == y_top + 1 and abs(x - wcx) <= 1: set_t(ti, x, y, shade_secondary(rx, ww, 0.2))
                    if y == y_bot: set_t(ti, x, y, INK)
                elif ti == 4:  # Colete de couro pirata
                    if abs(x - wcx) == 0 and y >= y_top + 2:
                        set_t(ti, x, y, GOLD_MID if ry % 3 == 0 else INK)
                    elif y >= y_bot - 1:
                        set_t(ti, x, y, LEATHER_SH)
                    else:
                        set_t(ti, x, y, shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, ww))
                elif ti == 5:  # Uniforme Recruta da Marinha (branco + lenco azul)
                    set_t(ti, x, y, shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww))
                    if y <= y_top + 3 and abs(x - wcx) <= max(0, 3 - (y - y_top)):
                        set_t(ti, x, y, NAVY_HI if y == y_top + 1 else NAVY_MID)
                    if y == y_bot: set_t(ti, x, y, NAVY_SH)
                elif ti == 6:  # Camisa Oficial da Marinha
                    set_t(ti, x, y, shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww))
                    if y == y_top: set_t(ti, x, y, NAVY_MID)
                    if x == wcx and ry >= 2: set_t(ti, x, y, GOLD_HI if ry % 2 == 0 else INK)
                    if y == y_top + 1 and (x <= wx0 + 1 or x >= wx1 - 1): set_t(ti, x, y, GOLD_MID)
                elif ti == 7:  # Kimono / Yukata de Wano
                    set_t(ti, x, y, shade_primary(rx, ry, ww))
                    if abs((x - wcx) - (ry - 2)) == 0 or (y == y_top + 1 and abs(x - wcx) <= 2):
                        set_t(ti, x, y, shade_secondary(rx, ww, 0.25))
                    if y >= y_bot - 2: set_t(ti, x, y, shade_secondary(rx, ww, 0.1))
                elif ti == 8:  # Terno formal com gravata (Sanji style)
                    if abs(x - wcx) <= 1 and y <= y_top + 5:
                        set_t(ti, x, y, WHITE_HI if x != wcx else RED_MID)
                    else:
                        set_t(ti, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww))
                    if x == wcx and y == y_top + 6: set_t(ti, x, y, GOLD_MID)
                    if x == wcx - 2 and y >= y_top + 2: set_t(ti, x, y, INK)
                elif ti == 9:  # Armadura leve
                    set_t(ti, x, y, shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww))
                    if y == y_top + 2 or y == y_bot - 1: set_t(ti, x, y, GOLD_MID)
                elif ti == 10:  # Tunica de Medico
                    set_t(ti, x, y, shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww))
                    if x == wcx and y >= y_top + 2: set_t(ti, x, y, INK if ry % 2 else WHITE_MID)
                    if x == wcx + 2 and y == y_top + 3: set_t(ti, x, y, RED_HI)
                    if y == y_top + 1 and abs(x - wcx) <= 1: set_t(ti, x, y, shade_secondary(rx, ww, 0.2))
                else:  # Tunica do Deserto (Alabasta)
                    set_t(ti, x, y, shade_primary(rx, ry, ww, 0.1))
                    if y <= y_top + 3: set_t(ti, x, y, shade_secondary(rx, ww, 0.2))
                    if y == y_bot - 1: set_t(ti, x, y, GOLD_MID)

            sleeve_len = {0: 0, 1: 4, 2: 4, 3: 4, 4: 0, 5: 4, 6: 9, 7: 8, 8: 9, 9: 3, 10: 9, 11: 6}[ti]
            if sleeve_len > 0:
                for (x, y) in arms:
                    if y_top <= y <= y_top + sleeve_len:
                        rx = x - wx0
                        if ti in (5, 6, 10): col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww)
                        elif ti == 8: col = shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww)
                        elif ti == 9: col = shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww)
                        else: col = shade_primary(rx, y - y_top, ww)
                        set_t(ti, x, y, col)
                        if ti == 6 and y == y_top + sleeve_len: set_t(ti, x, y, GOLD_MID)
                        if ti == 1 and y == y_top + sleeve_len: set_t(ti, x, y, INK)
    return sheet


def build_bottoms_sheet(body_imgs, body_anchors):
    sheet = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        bim = body_imgs[key]
        anc = body_anchors[key]
        bpx = bim.load()
        wx0, wx1 = anc["waistSpan"]
        ww = max(1, wx1 - wx0)
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ankle_y = anc["ankleY"]
        bot_y = anc["bottomY"]
        shorts_set = {DARK_HI[:3], DARK_MID[:3], DARK_SH[:3]}

        def is_leg_or_shorts(x, y):
            if bpx[x, y][3] == 0 or y < wy: return False
            if y <= sbot + 1 and (x < wx0 - 2 or x > wx1 + 2) and bpx[x, y][:3] not in shorts_set:
                return False
            return True

        def set_b(pi, x, y, col):
            px[pi * CELL + x, bi * CELL + y] = col

        for pi in range(8):
            for y in range(wy, bot_y + 1):
                for x in range(CELL):
                    if not is_leg_or_shorts(x, y): continue
                    rx = x - wx0
                    if pi == 0:
                        if y <= sbot:
                            col = shade_primary(rx, y - wy, ww)
                            if y == sbot: col = WHITE_MID
                            set_b(pi, x, y, col)
                        elif y >= bot_y - 1: set_b(pi, x, y, LEATHER_MID)
                    elif pi == 1:
                        if y <= ankle_y: set_b(pi, x, y, shade_primary(rx, y - wy, ww))
                        else: set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)
                    elif pi == 2:
                        if y <= ankle_y - 2: set_b(pi, x, y, shade_primary(rx, y - wy, ww))
                        else: set_b(pi, x, y, shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, ww))
                    elif pi == 3:
                        if y <= wy + 2: set_b(pi, x, y, shade_secondary(rx, ww, 0.15))
                        elif y <= ankle_y - 1: set_b(pi, x, y, shade_primary(rx, y - wy, ww))
                        else: set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww))
                    elif pi == 4:
                        if y <= wy + 1: set_b(pi, x, y, GOLD_MID if abs(x - (wx0 + wx1) // 2) <= 1 else DARK_MID)
                        elif y <= ankle_y - 2: set_b(pi, x, y, shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, ww))
                        else: set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww))
                    elif pi == 5:
                        if y == wy: set_b(pi, x, y, GOLD_MID if abs(x - (wx0 + wx1) // 2) <= 0 else DARK_SH)
                        else: set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, ww))
                    elif pi == 6:
                        if y <= wy + 1: set_b(pi, x, y, shade_secondary(rx, ww, 0.2))
                        elif y <= ankle_y - 1: set_b(pi, x, y, shade_primary(rx, y - wy, ww, 0.05 if x % 3 != 0 else -0.15))
                        else: set_b(pi, x, y, WHITE_MID if y == ankle_y else LEATHER_MID)
                    else:
                        if y <= sbot + 1: set_b(pi, x, y, shade_primary(rx, y - wy, ww))
                        else: set_b(pi, x, y, shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, ww))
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

    # 2. Hairs (14 styles -> 14x2 sheet: row 0 = front, row 1 = back)
    h1 = Image.open(SRC_FILES["hairs_1"]).convert("RGB")
    h2 = Image.open(SRC_FILES["hairs_2"]).convert("RGB")
    hair_specs = [
        (h1, 0, 0, 14, 0, 0, 22, False),
        (h1, 1, 0, 10, 0, 2, 16, False),
        (h1, 2, 0, 14, 0, 1, 21, False),
        (h1, 3, 0, 12, 0, 1, 18, False),
        (h1, 0, 1, 15, 1, -1, 22, False),
        (h1, 1, 1, 16, 0, -2, 19, False),
        (h1, 2, 1, 16, -2, 1, 22, True),
        (h1, 3, 1, 17, 0, -2, 24, False),
        (h2, 0, 0, 14, -1, 1, 20, False),
        (h2, 1, 0, 20, -1, 1, 20, True),
        (h2, 2, 0, 19, -2, 0, 22, True),
        (h2, 3, 0, 15, -1, -2, 17, False),
        (h2, 0, 1, 22, -2, 0, 24, True),
        (h2, 1, 1, 21, -1, 1, 19, True),
    ]
    sheet_hairs = Image.new("RGBA", (CELL * 14, CELL * 2), (0, 0, 0, 0))
    for i, (src, col, row, th, dx, dy, mw, split_back) in enumerate(hair_specs):
        sw, sh = src.size
        cell = src.crop((int(col * sw / 4), int(row * sh / 2), int((col + 1) * sw / 4), int((row + 1) * sh / 2)))
        f_im, b_im = build_hair_cell(cell, th, med_head, dx=dx, dy=dy, max_w=mw, keep_back_split=split_back)
        sheet_hairs.paste(f_im, (i * CELL, 0), f_im)
        sheet_hairs.paste(b_im, (i * CELL, CELL), b_im)
    sheet_hairs.save(OUT_CUSTOMIZER / "sheet_hairs.png")

    # 3. Hats (14 styles -> 14x1 sheet, lifted 1-2px so eyes stay crisp!)
    ht1 = Image.open(SRC_FILES["hats_1"]).convert("RGB")
    ht2 = Image.open(SRC_FILES["hats_2"]).convert("RGB")
    hat_specs = [
        (ht1, 0, 0, 17, -1, 4),
        (ht1, 1, 0, 16, 1, 2),
        (ht1, 2, 0, 15, 0, 3),
        (ht1, 3, 0, 16, 0, 2),
        (ht1, 0, 1, 17, -1, 4),
        (ht1, 1, 1, 22, 0, 3),
        (ht1, 2, 1, 23, 0, 2),
        (ht1, 3, 1, 24, 0, 2),
        (ht2, 0, 0, 22, 0, 2),
        (ht2, 1, 0, 20, 0, 2),
        (ht2, 2, 0, 17, 1, 3),
        (ht2, 3, 0, 18, 1, 2),
        (ht2, 0, 1, 18, 0, 6),
        (ht2, 1, 1, 21, 0, 4),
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
        # Strip any residual green pixel inside sails/rigging after downscale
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

    # 10. Visual QA Contact Sheet
    presets = [
        ("Recruta Mar.", 0, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(252,180,200),(228,118,150),(168,68,98),(106,36,56)], 1, -1, 3, [(120,210,255),(42,146,214),(24,90,148),(16,48,88)], [(244,248,255),(216,226,242),(168,180,202),(112,126,152)], [(82,148,236),(40,94,184),(24,58,128),(16,34,82)], 5, 4, -1, -1, 10, 0, 0),
        ("Cap. Marinha", 1, [(236,184,148),(206,144,106),(158,96,66),(104,58,40)], [(210,224,244),(156,176,204),(104,124,154),(60,72,96)], 3, 2, 2, [(130,220,255),(50,150,210),(28,90,144),(14,48,82)], [(248,248,252),(218,224,236),(168,178,198),(110,122,144)], [(96,158,240),(46,98,190),(24,58,130),(14,34,82)], 6, 4, 4, 6, 11, 1, 1),
        ("Alm. Pesado",  2, [(188,134,98),(154,100,68),(116,70,46),(76,42,28)], [(84,88,104),(54,58,72),(34,36,48),(20,22,30)], 11, 6, 6, [(255,212,110),(224,154,40),(158,96,18),(96,54,10)], [(248,248,252),(220,226,238),(170,180,200),(112,126,148)], [(244,102,92),(194,48,46),(132,26,28),(80,14,18)], 6, 4, 4, 10, 7, 0, 2),
        ("Novato Pir.",  0, [(255,222,200),(238,178,144),(196,126,94),(138,80,58)], [(78,78,94),(46,48,60),(28,30,40),(16,18,26)], 2, -1, 0, [(140,120,104),(96,76,62),(60,44,36),(34,24,20)], [(248,96,86),(198,42,42),(134,22,26),(84,12,16)], [(88,150,242),(40,94,192),(24,58,132),(14,34,84)], 1, 0, -1, 0, 5, 0, 0),
        ("Espadachim",   1, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(116,230,136),(54,176,84),(28,118,54),(16,70,34)], 0, 3, 1, [(120,226,156),(50,162,92),(28,104,56),(16,60,32)], [(86,184,116),(42,130,72),(24,84,46),(14,50,28)], [(236,92,82),(184,44,44),(124,24,28),(74,12,18)], 7, 6, 6, 1, 0, 1, 2),
        ("Atirador",     0, [(216,162,126),(182,122,86),(138,84,56),(92,52,34)], [(102,78,60),(70,48,36),(46,30,22),(26,16,12)], 6, 0, 5, [(255,220,110),(220,160,42),(154,102,20),(92,58,12)], [(232,196,112),(186,144,58),(130,94,32),(82,56,18)], [(132,196,102),(76,138,56),(46,92,34),(26,56,20)], 3, 2, 1, 7, 4, 2, 1),
        ("Medico Wano",  1, [(255,220,196),(234,174,138),(192,124,90),(136,76,54)], [(252,208,108),(224,162,54),(168,110,28),(108,66,14)], 9, -1, 4, [(168,220,255),(84,158,236),(44,100,174),(24,56,106)], [(128,214,228),(64,162,184),(36,108,132),(20,64,84)], [(252,124,116),(208,62,64),(144,34,40),(88,18,24)], 10, 1, 7, 3, 13, 3, 2),
        ("Navegador",    0, [(244,196,162),(214,154,118),(168,108,78),(116,68,46)], [(255,164,96),(228,110,46),(168,68,22),(108,38,12)], 8, -1, 4, [(255,204,110),(224,148,40),(158,92,18),(96,52,10)], [(116,172,248),(56,112,204),(32,68,142),(18,38,88)], [(255,220,112),(226,170,48),(162,110,22),(98,64,14)], 11, 2, -1, 5, 2, 4, 1),
        ("Cozinheiro",   1, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(255,226,110),(232,182,48),(176,124,24),(114,74,14)], 3, 1, 2, [(116,184,255),(46,116,216),(24,68,146),(14,38,88)], [(78,84,100),(52,56,68),(34,37,46),(20,22,28)], [(244,102,92),(194,48,46),(132,26,28),(80,14,18)], 8, 5, -1, 10, -1, 5, 1),
        ("Cap. Pirata",  2, [(146,102,74),(116,74,52),(84,50,34),(54,30,20)], [(78,78,94),(46,48,60),(28,30,40),(16,18,26)], 12, 5, 1, [(255,112,102),(212,48,48),(142,24,28),(86,12,16)], [(216,68,64),(162,32,34),(108,16,20),(64,8,12)], [(255,216,104),(220,164,40),(152,104,18),(92,60,10)], 4, 3, 3, 2, 6, 1, 2),
        ("Sniper Cowboy",1, [(236,184,148),(206,144,106),(158,96,66),(104,58,40)], [(164,108,68),(124,74,42),(82,46,24),(50,26,14)], 10, 4, 5, [(110,236,220),(42,172,158),(22,110,102),(12,64,60)], [(184,126,78),(136,86,46),(92,54,26),(56,30,14)], [(244,110,96),(192,54,48),(128,28,28),(78,16,18)], 2, 3, 1, 9, 8, 2, 2),
        ("Lorde Pirata", 2, [(255,212,184),(235,168,130),(190,118,84),(130,72,52)], [(255,104,96),(208,42,46),(140,20,26),(84,10,16)], 4, 9, 6, [(210,140,255),(150,68,224),(96,36,158),(56,18,98)], [(136,92,208),(88,52,156),(56,30,106),(34,16,68)], [(255,216,104),(220,164,40),(152,104,18),(92,60,10)], 4, 7, 5, 11, 9, 5, 2),
    ]

    cols = 5
    rows = 3
    tile_w, tile_h = 220, 240
    cs = Image.new("RGBA", (cols * tile_w, rows * tile_h), (26, 36, 56, 255))
    draw = ImageDraw.Draw(cs)

    def compose_preset(pr):
        lbl, bi, skin_r, hair_r, hair_i, beard_i, eye_i, eye_r, pri_r, sec_r, top_i, bot_i, coat_i, acc_i, hat_i, cls_i, wt = pr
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
            apply_layer_with_swap(c, crop_cell(sheet_bottoms, bot_i, bi), 0, 0, {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)})
        if top_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_tops, top_i, bi), 0, 0, {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)})
        if beard_i >= 0:
            apply_layer_with_swap(c, crop_cell(sheet_beards, beard_i, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        if hair_i >= 0:
            clip_y = (med_head[1] + 2 + hy) if hat_i >= 0 else None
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


if __name__ == "__main__":
    main()
