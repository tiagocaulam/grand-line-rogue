#!/usr/bin/env python3
"""
Builds modular 80x80 pixel-art customizer sprite sheets, Marine warship PNGs,
nautical world charts, anchors.json, and visual QA contact sheets from the
generated sprite sheets.

Style matches existing assets/sprites/*.png (Jump Ultimate Stars / DS pixel art):
- Cell size: 80x80 native px (upscaled 3x Nearest-Neighbor at runtime -> cropped)
- Feet anchored on row y=74, head center x=40, facing RIGHT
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
HATS_HAIRS_QA_OUT = ART_DIR / "scratch" / "hats_hairs_qa.png"
WEAPONS_QA_OUT = ART_DIR / "scratch" / "weapons_qa.png"
TOPS_QA_OUT = ART_DIR / "scratch" / "tops_qa.png"
ACC_QA_OUT = ART_DIR / "scratch" / "accessories_qa.png"

CELL = 80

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


def extract_mugen_body(sheet_rgb, body_key):
    """
    Extracts the authentic Jump Ultimate Stars / MUGEN 3/4-right male body from
    bodies_base_sheet_1798168852694.jpg into an 80x80 cell with:
    - Ink-preserving downscaling (retains chest-vs-arm seam, armpit gap, chin underside)
    - Thin-limb-safe outer-ring stripping (unified runtime #101014 outline, unbroken wrists)
    - Head center X strictly aligned to x=40, crown stepped slim=19, medium=17, heavy=15, feet at y=74
    - Clean canonical SKIN_RAMP (4 tones) + DARK_HI/MID/SH shorts + preserved interior INK seams
    """
    w, h = sheet_rgb.size
    thirds = {
        "slim":   ((0, 0, w // 3, h), 58, 19),
        "medium": ((w // 3, 0, 2 * w // 3, h), 60, 17),
        "heavy":  ((2 * w // 3, 0, w, h), 62, 15),
    }
    crop_box, target_h, target_hy0 = thirds[body_key]
    sub_rgb = sheet_rgb.crop(crop_box)
    # Remove chroma-green exterior + interior armpit/leg holes cleanly
    clean = remove_bg_bfs(sub_rgb, strict_green=False, remove_holes=False)
    cw, ch = clean.size
    cpx = clean.load()
    for y in range(ch):
        for x in range(cw):
            r, g, b, a = cpx[x, y]
            if a > 0 and g >= 185 and r <= 95 and b <= 95:
                cpx[x, y] = (0, 0, 0, 0)
    # Second fringe pass around newly punched interior holes
    clean2 = clean.copy()
    c2 = clean2.load()
    for y in range(ch):
        for x in range(cw):
            r, g, b, a = cpx[x, y]
            if a == 0:
                continue
            adj = any(
                nx < 0 or ny < 0 or nx >= cw or ny >= ch or cpx[nx, ny][3] == 0
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
            )
            if adj and g > r + 30 and g > b + 30:
                c2[x, y] = (0, 0, 0, 0)
            elif adj and g > r + 15 and g > b + 15:
                lum = (r + b) // 2
                c2[x, y] = (min(r, lum), min(g, lum), min(b, lum), 255)
    clean = crop_alpha(clean2)
    sw, sh = clean.size
    tw = max(1, round(sw * target_h / sh))
    sp = clean.load()

    # Ink-preserving downscale + keep pre-INK average RGB so shorts stay smooth (not blotchy #)
    ds = Image.new("RGBA", (tw, target_h), (0, 0, 0, 0))
    dp = ds.load()
    raw_avg = {}
    is_ink_ds = set()
    for ty in range(target_h):
        y0 = int(ty * sh / target_h)
        y1 = min(sh, max(y0 + 1, int((ty + 1) * sh / target_h)))
        for tx in range(tw):
            x0 = int(tx * sw / tw)
            x1 = min(sw, max(x0 + 1, int((tx + 1) * sw / tw)))
            rs = gs = bs = op = tot = dk = 0
            srs = sgs = sbs = sop = 0
            for sy in range(y0, y1):
                for sx in range(x0, x1):
                    r, g, b, a = sp[sx, sy]
                    tot += 1
                    if a >= 128:
                        op += 1
                        rs += r
                        gs += g
                        bs += b
                        if max(r, g, b) < 55 and abs(b - r) < 20:
                            dk += 1
                        else:
                            sop += 1
                            srs += r
                            sgs += g
                            sbs += b
            if op / max(1, tot) >= 0.40:
                avg_rgb = (round(rs / op), round(gs / op), round(bs / op))
                raw_avg[(tx, ty)] = avg_rgb
                if dk / max(1, op) >= 0.36:
                    is_ink_ds.add((tx, ty))
                    dp[tx, ty] = INK
                elif sop > 0:
                    dp[tx, ty] = (round(srs / sop), round(sgs / sop), round(sbs / sop), 255)
                else:
                    dp[tx, ty] = (avg_rgb[0], avg_rgb[1], avg_rgb[2], 255)

    # Safe outer-dark-ring strip (preserves interior seams & never pinches thin wrists/shins)
    spx = ds.load()
    stripped = ds.copy()
    stpx = stripped.load()
    for y in range(target_h):
        runs = []
        s = None
        for x in range(tw):
            if spx[x, y][3] > 0 and s is None:
                s = x
            elif spx[x, y][3] == 0 and s is not None:
                runs.append((s, x - 1))
                s = None
        if s is not None:
            runs.append((s, tw - 1))
        for rx0, rx1 in runs:
            non_dk = sum(1 for x in range(rx0, rx1 + 1) if spx[x, y][:3] != INK[:3])
            for x in range(rx0, rx1 + 1):
                if spx[x, y][:3] != INK[:3]:
                    continue
                adj = any(
                    nx < 0 or ny < 0 or nx >= tw or ny >= target_h or spx[nx, ny][3] == 0
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                )
                if adj:
                    if y <= 1 or y >= target_h - 2 or non_dk >= 2:
                        stpx[x, y] = (0, 0, 0, 0)
                    elif rx1 - rx0 >= 1 and (x == rx0 or x == rx1):
                        # Guard thin wrist/shin from breaking or turning into a black blob
                        stpx[x, y] = rgba(SKIN_RAMP[3])

    bb = stripped.getbbox()
    bx0, by0, bx1, by1 = bb
    cropped = stripped.crop(bb)
    fw, fh = cropped.size
    oy = 74 - (fh - 1)
    # Center head horizontally strictly at x=36..45 (floor center avoids Python banker's rounding drift on medium)
    fpx = cropped.load()
    head_xs = [x for y in range(2, min(8, fh)) for x in range(fw) if fpx[x, y][3] > 0]
    hcx_local = (min(head_xs) + max(head_xs)) // 2
    ox = 40 - hcx_local

    # Shift 1px vertically only if needed to guarantee exact target crown row (slim=19, med=17, heavy=15)
    if abs(oy - target_hy0) <= 1:
        oy = target_hy0

    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    px = canvas.load()
    raw_cell = {}
    ink_cell = set()
    for y in range(fh):
        for x in range(fw):
            col = fpx[x, y]
            if col[3] == 0:
                continue
            tx, ty = ox + x, oy + y
            if 0 <= tx < CELL and 0 <= ty < CELL:
                px[tx, ty] = col
                src_k = (bx0 + x, by0 + y)
                if src_k in raw_avg:
                    raw_cell[(tx, ty)] = raw_avg[src_k]
                if src_k in is_ink_ds and col == INK:
                    ink_cell.add((tx, ty))

    # Detect head bottom / neck row (heavy has thick trapezius so pin verified real jaw/neck row!)
    hy0 = min(y for y in range(CELL) if any(px[x, y][3] > 0 for x in range(CELL)))
    bot_y = max(y for y in range(CELL) if any(px[x, y][3] > 0 for x in range(CELL)))
    verified_neck = {"slim": hy0 + 10, "medium": hy0 + 11, "heavy": hy0 + 10}
    neck_y = verified_neck.get(body_key, hy0 + 10)
    chin_y = neck_y - 1

    # Detect central shorts mass (dark cool charcoal pixels, NOT skin fists!)
    # Warm skin has R - B >= 25; dark charcoal shorts have R - B < 18 and low lum (< 120)
    def is_shorts_like(pos):
        if pos not in raw_cell:
            return False
        r, g, b = raw_cell[pos]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        return lum < 120 and (r - b) < 18

    shorts_cand = {
        (x, y)
        for y in range(hy0 + 25, bot_y - 11)
        for x in range(28, 53)
        if px[x, y][3] > 0 and is_shorts_like((x, y))
    }
    # Keep only rows that have a solid shorts span (>= 5 shorts pixels) so vertical arm ink seams never pull waistY up!
    row_counts = {}
    for (_, y) in shorts_cand:
        row_counts[y] = row_counts.get(y, 0) + 1
    shorts_cand = {(x, y) for (x, y) in shorts_cand if row_counts.get(y, 0) >= 5}

    # Keep the largest central 4-connected component (excludes stray arm/ink pixels)
    seen_s = set()
    shorts_comps = []
    for p0 in shorts_cand:
        if p0 in seen_s:
            continue
        q = deque([p0])
        seen_s.add(p0)
        comp = []
        while q:
            cx, cy = q.popleft()
            comp.append((cx, cy))
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                np = (cx + dx, cy + dy)
                if np in shorts_cand and np not in seen_s:
                    seen_s.add(np)
                    q.append(np)
        shorts_comps.append(comp)
    shorts_mask = set(max(shorts_comps, key=len)) if shorts_comps else set()
    if shorts_mask:
        # Filter out any residual fringe row at top/bottom with < 5 pixels
        r_cnt2 = {}
        for (_, y) in shorts_mask:
            r_cnt2[y] = r_cnt2.get(y, 0) + 1
        shorts_mask = {(x, y) for (x, y) in shorts_mask if r_cnt2.get(y, 0) >= 5}
    # Bridge tiny 1px holes inside shorts bounding rows between left/right shorts edge
    if shorts_mask:
        s_ys = sorted({y for _, y in shorts_mask})
        waist_y = s_ys[0]
        shorts_bot_y = min(58, s_ys[-1])
        shorts_mask = {(x, y) for (x, y) in shorts_mask if waist_y <= y <= shorts_bot_y}
        for y in range(waist_y, shorts_bot_y + 1):
            row_s = sorted(x for x, yy in shorts_mask if yy == y)
            if len(row_s) >= 2:
                for i in range(len(row_s) - 1):
                    if row_s[i + 1] - row_s[i] == 2 and px[row_s[i] + 1, y][3] > 0:
                        mid = (row_s[i] + 1, y)
                        if is_shorts_like(mid):
                            shorts_mask.add(mid)
    else:
        waist_y = hy0 + 28
        shorts_bot_y = hy0 + 41

    # Shade shorts cleanly onto DARK_HI / DARK_MID / DARK_SH (eliminating blotchy # inside shorts)
    if shorts_mask:
        s_xs = [x for x, _ in shorts_mask]
        sx_min, sx_max = min(s_xs), max(s_xs)
        sh_span = max(1, shorts_bot_y - waist_y)
        for (x, y) in shorts_mask:
            r, g, b = raw_cell.get((x, y), (52, 56, 68))
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if y == waist_y or y == shorts_bot_y:
                px[x, y] = DARK_SH
            else:
                nx = (x - sx_min) / max(1, sx_max - sx_min)
                ny = (y - waist_y) / sh_span
                if lum >= 74 or (nx >= 0.62 and ny <= 0.65 and lum >= 46):
                    px[x, y] = DARK_HI
                elif lum >= 40 or nx >= 0.25:
                    px[x, y] = DARK_MID
                else:
                    px[x, y] = DARK_SH
        # Keep a crisp dark hem seam at bottom edge of shorts & waistband center
        for (x, y) in shorts_mask:
            if y == waist_y:
                px[x, y] = DARK_SH
            elif (x, y + 1) not in shorts_mask and y < shorts_bot_y:
                px[x, y] = DARK_SH
        # Clean inner crotch divider line if both legs touch in upper thighs
        wcx = (sx_min + sx_max) // 2
        for y in range(waist_y + 3, min(shorts_bot_y, waist_y + 9)):
            if (wcx, y) in shorts_mask and (wcx - 1, y) in shorts_mask and (wcx + 1, y) in shorts_mask:
                if (x := wcx) and y >= waist_y + 5:
                    px[x, y] = DARK_SH

    # Map all non-shorts, non-INK skin pixels onto canonical 4-tone SKIN_RAMP
    skin_lums = []
    skin_positions = []
    for y in range(CELL):
        for x in range(CELL):
            if px[x, y][3] == 0 or (x, y) in shorts_mask:
                continue
            if (x, y) in ink_cell and y < waist_y:
                continue  # preserve crisp internal MUGEN ink seams (chest/arm, chin, ear)
            # Also keep explicit dark contour directly bordering shorts outside on hands/legs
            if (x, y) in ink_cell and y >= waist_y:
                # only keep INK strictly adjacent to shorts (hand-vs-shorts divider!)
                adj_shorts = any((x + dx, y + dy) in shorts_mask for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)))
                if adj_shorts:
                    continue
            r, g, b = raw_cell.get((x, y), px[x, y][:3])
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            skin_lums.append(lum)
            skin_positions.append((x, y, lum))

    if len(skin_lums) >= 16:
        sl = sorted(skin_lums)
        p_deep = sl[int(len(sl) * 0.14)]
        p_shad = sl[int(len(sl) * 0.36)]
        p_high = sl[int(len(sl) * 0.72)]
    else:
        p_deep, p_shad, p_high = 105, 145, 200

    for (x, y, lum) in skin_positions:
        if lum >= p_high:
            px[x, y] = rgba(SKIN_RAMP[0])
        elif lum >= p_shad:
            px[x, y] = rgba(SKIN_RAMP[1])
        elif lum >= p_deep:
            px[x, y] = rgba(SKIN_RAMP[2])
        else:
            px[x, y] = rgba(SKIN_RAMP[3])

    # Clean face interior ONLY (preserves authentic organic 3/4-right head silhouette & ear!)
    head_rows = [
        (y, [x for x in range(CELL) if px[x, y][3] > 0])
        for y in range(hy0, chin_y + 1)
    ]
    head_rows = [(y, xs) for y, xs in head_rows if xs]
    hx0 = min(min(xs) for _, xs in head_rows)
    hx1 = max(max(xs) for _, xs in head_rows)
    for y, xs in head_rows:
        xl, xr = min(xs), max(xs)
        dy = y - hy0
        for x in xs:
            # Keep ear shadow notch on viewer-left side of head
            if x <= xl and 3 <= dy <= 6:
                px[x, y] = rgba(SKIN_RAMP[2])
                continue
            if x == xl + 1 and dy == 5:
                px[x, y] = rgba(SKIN_RAMP[3])
                continue
            # Keep dark jaw underside tick dividing chin from neck
            if y == chin_y:
                px[x, y] = rgba(SKIN_RAMP[3]) if x <= xl + 1 else rgba(SKIN_RAMP[2])
                continue
            # Smooth upper-right lit JUS face skin (zero dark JPEG specks blocking eyes/mouth!)
            if x == xl:
                px[x, y] = rgba(SKIN_RAMP[2])
            elif dy <= 3 and x >= hx0 + 4:
                px[x, y] = rgba(SKIN_RAMP[0])
            elif dy <= 5 and x >= hx0 + 5 and x < xr:
                px[x, y] = rgba(SKIN_RAMP[0])
            elif dy >= chin_y - hy0 - 1 and x <= xl + 1:
                px[x, y] = rgba(SKIN_RAMP[2])
            else:
                px[x, y] = rgba(SKIN_RAMP[1])

    # Crisp subtle chin-neck shadow row directly beneath head on neck
    for x in range(CELL):
        if px[x, neck_y][3] > 0:
            if px[x, neck_y] == INK:
                continue
            px[x, neck_y] = rgba(SKIN_RAMP[3]) if x <= hx0 + 3 else rgba(SKIN_RAMP[2])

    return canvas, {
        "hy0": hy0,
        "hx0": hx0,
        "hx1": hx1,
        "chinY": chin_y,
        "neckY": neck_y,
        "waistY": waist_y,
        "shortsBotY": shorts_bot_y,
        "botY": bot_y,
        "shortsMask": shorts_mask,
    }


def segment_real_body(canvas, info, body_key):
    """
    Ink-barrier BFS semantic segmentation of an extracted organic MUGEN body into
    torso, near_arm, far_arm, near_hand, far_hand, arm_torso_seam, hips, near_leg,
    far_leg, near_foot, far_foot, and legs_all, plus exact anchor points.
    """
    px = canvas.load()
    hy0 = info["hy0"]
    hx0 = info["hx0"]
    hx1 = info["hx1"]
    chin_y = info["chinY"]
    neck_y = info["neckY"]
    wy = info["waistY"]
    sbot = info["shortsBotY"]
    bot_y = info["botY"]
    shorts_mask = info["shortsMask"]
    skin_set = {tuple(c) for c in SKIN_RAMP}

    shoulder_y = neck_y + 2
    chest_y = shoulder_y + 4
    ankle_y = bot_y - 4

    # Waist span from central shorts mass at waistY (or first row with >=4 shorts pixels)
    waist_xs = sorted(x for x, y in shorts_mask if y == wy)
    if len(waist_xs) < 4:
        waist_xs = sorted(x for x, y in shorts_mask if y == wy + 1)
    wx0, wx1 = (waist_xs[0], waist_xs[-1]) if waist_xs else (36, 44)
    wcx = (wx0 + wx1) // 2

    # Determine lower ribcage horizontal bounds (where armpit gap & right # seam always exist)
    def find_chest_span(y):
        cx = wcx
        if px[cx, y][3] == 0 or px[cx, y] == INK:
            for d in range(1, 6):
                if cx + d < CELL and px[cx + d, y][3] > 0 and px[cx + d, y] != INK:
                    cx += d
                    break
                if cx - d >= 0 and px[cx - d, y][3] > 0 and px[cx - d, y] != INK:
                    cx -= d
                    break
        if px[cx, y][3] == 0 or px[cx, y] == INK:
            return None
        lx = cx
        while lx > 0 and px[lx - 1, y][3] > 0 and px[lx - 1, y] != INK:
            lx -= 1
        rx = cx
        while rx < CELL - 1 and px[rx + 1, y][3] > 0 and px[rx + 1, y] != INK:
            rx += 1
        return lx, rx

    rib_rows = range(max(shoulder_y + 4, wy - 6), max(shoulder_y + 5, wy - 1))
    rib_spans = [s for y in rib_rows if (s := find_chest_span(y)) is not None]
    if rib_spans:
        rib_lxs = sorted(s[0] for s in rib_spans)
        rib_rxs = sorted(s[1] for s in rib_spans)
        rib_lx = rib_lxs[len(rib_lxs) // 2]
        rib_rx = rib_rxs[len(rib_rxs) // 2]
    else:
        rib_lx, rib_rx = wx0, wx1
    chest_cx = (rib_lx + rib_rx) // 2

    # Bounded row-by-row central-run torso extraction (zero flooding into arms!)
    torso = set()
    for y in range(shoulder_y, wy):
        if y == shoulder_y:
            min_lx, max_rx = rib_lx, rib_rx
        else:
            min_lx, max_rx = rib_lx - 1, rib_rx + 1
        min_lx = max(0, min_lx)
        max_rx = min(CELL - 1, max_rx)
        cx = chest_cx
        if px[cx, y][3] == 0 or px[cx, y] == INK:
            found = False
            for d in range(1, max(3, (max_rx - min_lx) // 2 + 1)):
                if cx + d <= max_rx and px[cx + d, y][3] > 0 and px[cx + d, y] != INK:
                    cx += d
                    found = True
                    break
                if cx - d >= min_lx and px[cx - d, y][3] > 0 and px[cx - d, y] != INK:
                    cx -= d
                    found = True
                    break
            if not found:
                # Row might be solid collarbone/waist INK; include non-transparent central span only on shoulder_y
                if y == shoulder_y:
                    for x in range(min_lx, max_rx + 1):
                        if px[x, y][3] > 0:
                            torso.add((x, y))
                continue
        lx = cx
        while lx > min_lx and px[lx - 1, y][3] > 0 and px[lx - 1, y] != INK:
            lx -= 1
        rx = cx
        while rx < max_rx and px[rx + 1, y][3] > 0 and px[rx + 1, y] != INK:
            rx += 1
        for x in range(lx, rx + 1):
            if (x, y) not in shorts_mask:
                torso.add((x, y))

    # Collect near_arm / far_arm above waistY and arm_torso_seam bordering torso
    near_arm = set()
    far_arm = set()
    arm_torso_seam = set()
    for y in range(shoulder_y, wy):
        for x in range(CELL):
            if px[x, y][3] == 0 or (x, y) in torso or (x, y) in shorts_mask:
                continue
            if px[x, y] == INK:
                adj_t = any((x + dx, y + dy) in torso for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)))
                if adj_t:
                    arm_torso_seam.add((x, y))
                elif x < chest_cx:
                    near_arm.add((x, y))
                else:
                    far_arm.add((x, y))
            elif x < chest_cx:
                near_arm.add((x, y))
            else:
                far_arm.add((x, y))

    # Enforce crisp continuous 1px INK vertical divider between torso & arms
    for y in range(shoulder_y + 1, wy):
        t_xs = [x for x, yy in torso if yy == y]
        fa_xs = [x for x, yy in far_arm if yy == y]
        na_xs = [x for x, yy in near_arm if yy == y]
        if t_xs and fa_xs:
            tx_max = max(t_xs)
            fx_min = min(fa_xs)
            if fx_min == tx_max + 1:
                arm_torso_seam.add((tx_max, y))
                torso.discard((tx_max, y))
                px[tx_max, y] = INK
            elif fx_min == tx_max + 2:
                arm_torso_seam.add((tx_max + 1, y))
                px[tx_max + 1, y] = INK
        if t_xs and na_xs and y <= shoulder_y + 5:
            tx_min = min(t_xs)
            nx_max = max(na_xs)
            if tx_min == nx_max + 1:
                arm_torso_seam.add((tx_min, y))
                torso.discard((tx_min, y))
                px[tx_min, y] = INK
            elif tx_min == nx_max + 2:
                arm_torso_seam.add((tx_min - 1, y))
                px[tx_min - 1, y] = INK

    # Hands (below waistY through min(sbot-4, wy+9), strictly OUTSIDE central shorts mass)
    near_hand = set()
    far_hand = set()
    shorts_row_bounds = {}
    for (x, y) in shorts_mask:
        if y not in shorts_row_bounds:
            shorts_row_bounds[y] = [x, x]
        else:
            shorts_row_bounds[y][0] = min(shorts_row_bounds[y][0], x)
            shorts_row_bounds[y][1] = max(shorts_row_bounds[y][1], x)

    for y in range(wy, min(CELL, min(sbot - 4, wy + 9) + 1)):
        slx, srx = shorts_row_bounds.get(y, (wx0, wx1))
        for x in range(CELL):
            if px[x, y][3] == 0 or (x, y) in shorts_mask:
                continue
            if x < slx or x > srx:
                col_rgb = px[x, y][:3]
                if col_rgb in skin_set or px[x, y] == INK:
                    if x < wcx:
                        near_hand.add((x, y))
                    else:
                        far_hand.add((x, y))

    if len(far_hand) < 2 and far_arm:
        fa_ys = sorted({y for _, y in far_arm})
        cut_y = fa_ys[-min(3, len(fa_ys))]
        far_hand = {(x, y) for x, y in far_arm if y >= cut_y}
    if len(near_hand) < 2 and near_arm:
        na_ys = sorted({y for _, y in near_arm})
        cut_y = na_ys[-min(3, len(na_ys))]
        near_hand = {(x, y) for x, y in near_arm if y >= cut_y}

    # Hips, legs & feet (all remaining opaque pixels from waistY to botY)
    arm_hand_all = near_arm | far_arm | near_hand | far_hand
    hips = set()
    near_leg = set()
    far_leg = set()
    near_foot = set()
    far_foot = set()
    legs_all = set()
    for y in range(wy, bot_y + 1):
        for x in range(CELL):
            if px[x, y][3] == 0 or (x, y) in arm_hand_all:
                continue
            legs_all.add((x, y))
            if y <= wy + 5:
                hips.add((x, y))
            elif y >= bot_y - 3:
                if x < wcx:
                    near_foot.add((x, y))
                else:
                    far_foot.add((x, y))
            else:
                if x < wcx:
                    near_leg.add((x, y))
                else:
                    far_leg.add((x, y))

    fh_skin = [(x, y) for x, y in far_hand if px[x, y][:3] in skin_set] or list(far_hand)
    nh_skin = [(x, y) for x, y in near_hand if px[x, y][:3] in skin_set] or list(near_hand)
    rh_x = round(sum(x for x, _ in fh_skin) / len(fh_skin)) if fh_skin else (wx1 + 2)
    rh_y = round(sum(y for _, y in fh_skin) / len(fh_skin)) if fh_skin else (wy + 3)
    lh_x = round(sum(x for x, _ in nh_skin) / len(nh_skin)) if nh_skin else (wx0 - 4)
    lh_y = round(sum(y for _, y in nh_skin) / len(nh_skin)) if nh_skin else (wy + 3)

    if far_foot:
        ff_x = round(sum(x for x, _ in far_foot) / len(far_foot))
    else:
        ff_x = wx1
    front_foot = [ff_x, bot_y]

    parts = {
        "torso": torso,
        "near_arm": near_arm,
        "far_arm": far_arm,
        "near_hand": near_hand,
        "far_hand": far_hand,
        "arm_torso_seam": arm_torso_seam,
        "hips": hips,
        "near_leg": near_leg,
        "far_leg": far_leg,
        "near_foot": near_foot,
        "far_foot": far_foot,
        "legs_all": legs_all,
        "shorts": shorts_mask,
    }
    anchors = {
        "key": body_key,
        "topY": hy0,
        "bottomY": bot_y,
        "headBox": [hx0, hy0, hx1, chin_y],
        "headCenter": [40, (hy0 + chin_y) // 2],
        "faceCenterX": 40,
        "eyeY": hy0 + 4,
        "mouthY": hy0 + 8,
        "chinY": chin_y,
        "neckY": neck_y,
        "shoulderY": shoulder_y,
        "chestY": chest_y,
        "chestCenterX": chest_cx,
        "waistY": wy,
        "waistSpan": [wx0, wx1],
        "shortsBotY": sbot,
        "ankleY": ankle_y,
        "rightHand": [rh_x, rh_y],
        "leftHand": [lh_x, lh_y],
        "frontFoot": front_foot,
    }
    return canvas, anchors, parts


def row_span_from_mask(mask):
    """Builds {y: (min_x, max_x)} horizontal span dictionary from a pixel set."""
    spans = {}
    for (x, y) in mask:
        if y not in spans:
            spans[y] = [x, x]
        else:
            if x < spans[y][0]:
                spans[y][0] = x
            if x > spans[y][1]:
                spans[y][1] = x
    return {y: (v[0], v[1]) for y, v in spans.items()}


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


def prune_standalone_dark_wire(im_rgba, radius=2, dark_max=72, bright_lum=82, passes=2):
    """Removes thin floating black mannequin chin/jaw wire outlines (e.g. hairs_sheet_2) lacking nearby mid/bright hair shading."""
    out = im_rgba.copy()
    w, h = out.size
    for _ in range(passes):
        src = out.copy()
        sp = src.load()
        dp = out.load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = sp[x, y]
                if a == 0 or max(r, g, b) >= dark_max:
                    continue
                has_hair = False
                for dy in range(-radius, radius + 1):
                    ny = y + dy
                    if ny < 0 or ny >= h:
                        continue
                    for dx in range(-radius, radius + 1):
                        nx = x + dx
                        if nx < 0 or nx >= w:
                            continue
                        nr, ng, nb, na = sp[nx, ny]
                        if na > 0 and (0.299 * nr + 0.587 * ng + 0.114 * nb) >= bright_lum:
                            has_hair = True
                            break
                    if has_hair:
                        break
                if not has_hair:
                    dp[x, y] = (0, 0, 0, 0)
    return out


def build_hair_cell(cell_rgb, target_h, head_box, eye_y=None, fcx=41, mode="front", dx=0, dy=0, max_w=28, keep_back_split=False, prune_wire=False):
    """Downscale generated greyscale hairpiece to PRIMARY_RAMP, anchored snugly to organic MUGEN headBox."""
    clean = remove_bg_bfs(cell_rgb, strict_green=False, remove_holes=True)
    if prune_wire:
        clean = prune_standalone_dark_wire(clean, radius=3, dark_max=75, bright_lum=82, passes=3)
    clean = keep_largest_components(clean, min_ratio=0.04, max_keep=4)
    small = downscale_fit_height(clean, target_h, max_w=max_w, threshold=0.40)
    small = strip_outer_dark_outline(small, lum_thresh=64)
    small = crop_alpha(small)
    sw, sh = small.size
    sp = small.load()

    hx0, hy0, hx1, hy1 = head_box
    hcx = 40
    if eye_y is None:
        eye_y = hy0 + 4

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
    oy = hy0 + dy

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
            # Extra safety: drop stray dark chin/cheek wire specks inside lower face cutout
            if lum < 58 and (hx0 + 2 <= tx <= hx1) and (eye_y + 1 <= ty <= hy1 + 1):
                continue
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

            # Keep lower flowing back hair behind body/shoulders
            if keep_back_split and ty >= hy1 - 1:
                bp[tx, ty] = col
                if tx <= hx0 + 1:
                    fp[tx, ty] = col
            elif (fcx - 2 <= tx <= fcx + 3) and (eye_y <= ty <= eye_y + 1):
                # Only push pixels strictly over the eye pixels to back_im (never punch a boxy rectangle!)
                bp[tx, ty] = col
            elif (fcx + 1 <= tx <= hx1) and (eye_y + 2 <= ty <= hy1):
                # Keep cheek/mouth area clear (H10/H12/H13 lower chin curls flow behind head)
                bp[tx, ty] = col
            elif tx <= hx0 and ty >= hy0 + 4:
                bp[tx, ty] = col
                fp[tx, ty] = col
            else:
                fp[tx, ty] = col

    return front_im, back_im


def build_samurai_topknot_cell(head_box):
    """Hand-crafted crisp Wano Samurai chonmage topknot hugging the full cranium with zero gap."""
    hx0, hy0, hx1, hy1 = head_box
    front_im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    back_im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    fp = front_im.load()
    bp = back_im.load()

    p0 = rgba(PRIMARY_RAMP[0])
    p1 = rgba(PRIMARY_RAMP[1])
    p2 = rgba(PRIMARY_RAMP[2])
    p3 = rgba(PRIMARY_RAMP[3])

    # Pulled-back hair tightly hugging full cranium (y=hy0-1..hy0+2, x=36..44)
    crown_rows = [
        (-1, [(38, p2), (39, p1), (40, p0), (41, p0), (42, p1), (43, p2)]),
        (0,  [(36, p3), (37, p2), (38, p1), (39, p1), (40, p0), (41, p0), (42, p1), (43, p1), (44, p2)]),
        (1,  [(36, p3), (37, p2), (38, p1), (39, p1), (40, p0), (41, p1), (42, p1), (43, p2), (44, p2)]),
        (2,  [(36, p3), (37, p2), (38, p2), (39, p3), (40, p3), (41, p2), (42, p2), (43, p2), (44, p3)]),
    ]
    for dy, pts in crown_rows:
        y = hy0 + dy
        for x, col in pts:
            if 0 <= x < CELL and 0 <= y < CELL:
                fp[x, y] = col

    # Sideburns framing viewer-left ear cleanly (behind ear into back layer too)
    for dy in (3, 4, 5, 6, 7):
        y = hy0 + dy
        if 0 <= y < CELL:
            fp[36, y] = p2 if dy <= 5 else p3
            bp[35, y] = p3
            bp[36, y] = p2
            if dy in (3, 4):
                fp[37, y] = p2
    # Right temple tiny hairline taper
    fp[44, hy0 + 3] = p3
    bp[44, hy0 + 4] = p3

    # Crisp gold/hair tie band right at the crown knot (39..40, hy0-2)
    fp[39, hy0 - 2] = GOLD_HI
    fp[40, hy0 - 2] = GOLD_MID
    fp[38, hy0 - 2] = INK

    # Iconic swept chonmage topknot bun & forward-curved tail (y=hy0-5..hy0-2, x=37..42)
    knot_pts = [
        (39, hy0 - 5, p1), (40, hy0 - 5, p0), (41, hy0 - 5, p0),
        (38, hy0 - 4, p2), (39, hy0 - 4, p1), (40, hy0 - 4, p0), (41, hy0 - 4, p0), (42, hy0 - 4, p1),
        (37, hy0 - 3, p3), (38, hy0 - 3, p2), (39, hy0 - 3, p1), (40, hy0 - 3, p1), (41, hy0 - 3, p2),
        (41, hy0 - 2, p2), (42, hy0 - 2, p3),
    ]
    for x, y, col in knot_pts:
        if 0 <= x < CELL and 0 <= y < CELL:
            fp[x, y] = col

    return front_im, back_im


def build_hat_cell(cell_rgb, head_box, target_w, cx_frac=0.50, rim_y_frac=0.72, dy=0, dx=0):
    """Anchors hat crown X to head_cx=40 and rim/headband Y snugly to forehead (hy0+3)."""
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
    head_cx = 40
    forehead_y = hy0 + 3
    ox = round(head_cx - sw * cx_frac) + dx
    oy = round(forehead_y - sh * rim_y_frac) + dy

    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    out.paste(small, (max(0, min(CELL - sw, ox)), max(0, min(CELL - sh, oy))), small)
    return out


def build_weapon_cell(cell_rgb, target_h, anchor_pt, gx_frac=0.20, gy_frac=0.80, grip_cutout=True, strict_green=False, dx=0, dy=0, rot=0, max_w=32):
    """Anchors weapon grip fraction (gx_frac, gy_frac) directly onto hand/foot anchor with optional 2x2 fist-wrap cutout."""
    clean = remove_bg_bfs(cell_rgb, strict_green=strict_green, remove_holes=not strict_green)
    clean = keep_largest_components(clean, min_ratio=0.04, max_keep=4)
    if rot:
        clean = clean.rotate(rot, expand=True, resample=Image.NEAREST)
    small = downscale_fit_height(clean, target_h, max_w=max_w, threshold=0.38)
    small = strip_outer_dark_outline(small, lum_thresh=48)
    small = quantize_palette(small, k=12)
    small = crop_alpha(small)
    sw, sh = small.size

    ax, ay = anchor_pt
    ox = round(ax - sw * gx_frac) + dx
    oy = round(ay - sh * gy_frac) + dy
    ox = max(1, min(CELL - sw - 1, ox))
    oy = max(1, min(CELL - sh - 1, oy))

    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    out.paste(small, (ox, oy), small)

    # Punch a tiny 2x2 knuckle window at (ax, ay) so the hero's real skin fist visibly wraps around the handle!
    if grip_cutout:
        op = out.load()
        has_near = any(
            0 <= ax + cx < CELL and 0 <= ay + cy < CELL and op[ax + cx, ay + cy][3] > 0
            for cx in (0, 1) for cy in (0, 1)
        )
        if has_near:
            for cx in (0, 1):
                for cy in (0, 1):
                    px_x, px_y = ax + cx, ay + cy
                    if 0 <= px_x < CELL and 0 <= px_y < CELL:
                        op[px_x, px_y] = (0, 0, 0, 0)
    return out


# ---------------------------------------------------------------------------
# Procedural pixel-perfect facial features (eyes, beards, accessories)
# ---------------------------------------------------------------------------
def build_eyes_sheet(med_anchors):
    """8x1 sheet of authentic MUGEN / Jump Ultimate Stars 3/4-right faces (compact 2x2 eyes + subtle anime mouths)."""
    fcx = med_anchors["faceCenterX"]  # 40 on medium (head x=36..45)
    ey = med_anchors["eyeY"]          # 21 on medium (hy0=17)
    my = med_anchors["mouthY"]        # 25 on medium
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

    # Near eye: fcx-2..fcx-1 (38..39), nose: fcx+1 (41), far eye: fcx+2..fcx+3 (42..43)
    for idx in range(8):
        # Authentic subtle 1px MUGEN nose ridge shadow (right side of face bridge)
        put(idx, fcx + 1, ey + 1, nose_col)

        if idx == 0:  # Determinado (classic Luffy/Ace/Shanks 3/4 confident smirk)
            for dx in (-3, -2, -1): put(idx, fcx + dx, ey - 1, INK)
            for dx in (2, 3): put(idx, fcx + dx, ey - 1, INK)
            put(idx, fcx - 2, ey, WHITE_HI); put(idx, fcx - 1, ey, iris_dk)
            put(idx, fcx - 2, ey + 1, WHITE_MID); put(idx, fcx - 1, ey + 1, INK)
            put(idx, fcx + 2, ey, iris_dk); put(idx, fcx + 3, ey, WHITE_HI)
            put(idx, fcx + 2, ey + 1, INK); put(idx, fcx + 3, ey + 1, WHITE_MID)
            put(idx, fcx - 1, my, mouth_dk); put(idx, fcx, my, mouth_dk); put(idx, fcx + 1, my, INK)

        elif idx == 1:  # Feroz (Zoro-style sharp V brows + intense narrow glare + taut frown)
            put(idx, fcx - 3, ey - 2, INK); put(idx, fcx - 2, ey - 1, INK); put(idx, fcx - 1, ey - 1, INK); put(idx, fcx, ey, INK)
            put(idx, fcx + 2, ey - 1, INK); put(idx, fcx + 3, ey - 2, INK)
            put(idx, fcx - 2, ey, INK); put(idx, fcx - 1, ey, iris_mid)
            put(idx, fcx - 2, ey + 1, WHITE_HI); put(idx, fcx - 1, ey + 1, INK)
            put(idx, fcx + 2, ey, iris_mid); put(idx, fcx + 3, ey, INK)
            put(idx, fcx + 2, ey + 1, INK); put(idx, fcx + 3, ey + 1, WHITE_HI)
            put(idx, fcx - 2, my + 1, mouth_dk); put(idx, fcx - 1, my, mouth_dk); put(idx, fcx, my, INK); put(idx, fcx + 1, my, mouth_dk)

        elif idx == 2:  # Falcão (Mihawk-style hooded brows, piercing ringed iris + glint, stoic line)
            for dx in (-3, -2, -1, 0): put(idx, fcx + dx, ey - 1, INK)
            for dx in (2, 3): put(idx, fcx + dx, ey - 1, INK)
            put(idx, fcx - 2, ey, iris_hi); put(idx, fcx - 1, ey, INK)
            put(idx, fcx - 2, ey + 1, WHITE_HI); put(idx, fcx - 1, ey + 1, iris_mid)
            put(idx, fcx + 2, ey, INK); put(idx, fcx + 3, ey, iris_hi)
            put(idx, fcx + 2, ey + 1, iris_mid); put(idx, fcx + 3, ey + 1, WHITE_HI)
            put(idx, fcx - 1, my, mouth_dk); put(idx, fcx, my, mouth_dk); put(idx, fcx + 1, my, mouth_dk)

        elif idx == 3:  # Sorridente (raised brows + bright eyes + crisp compact Luffy 3x1 white grin!)
            for dx in (-3, -2, -1): put(idx, fcx + dx, ey - 2, INK)
            for dx in (2, 3): put(idx, fcx + dx, ey - 2, INK)
            put(idx, fcx - 2, ey, WHITE_HI); put(idx, fcx - 1, ey, iris_mid)
            put(idx, fcx - 2, ey + 1, WHITE_HI); put(idx, fcx - 1, ey + 1, INK)
            put(idx, fcx + 2, ey, iris_mid); put(idx, fcx + 3, ey, WHITE_HI)
            put(idx, fcx + 2, ey + 1, INK); put(idx, fcx + 3, ey + 1, WHITE_HI)
            put(idx, fcx - 2, my, mouth_dk)
            put(idx, fcx - 1, my, WHITE_HI); put(idx, fcx, my, WHITE_HI); put(idx, fcx + 1, my, WHITE_HI)
            put(idx, fcx + 2, my - 1, mouth_dk)
            put(idx, fcx - 1, my + 1, mouth_dk); put(idx, fcx, my + 1, mouth_dk); put(idx, fcx + 1, my + 1, mouth_dk)

        elif idx == 4:  # Brilhante (lively bright MUGEN eyes w/ catchlight + clean warm smile)
            for dx in (-3, -2, -1): put(idx, fcx + dx, ey - 2, INK)
            for dx in (2, 3): put(idx, fcx + dx, ey - 2, INK)
            put(idx, fcx - 2, ey, WHITE_HI); put(idx, fcx - 1, ey, iris_hi)
            put(idx, fcx - 2, ey + 1, WHITE_HI); put(idx, fcx - 1, ey + 1, iris_mid)
            put(idx, fcx + 2, ey, iris_hi); put(idx, fcx + 3, ey, WHITE_HI)
            put(idx, fcx + 2, ey + 1, iris_mid); put(idx, fcx + 3, ey + 1, WHITE_HI)
            put(idx, fcx - 1, my, mouth_dk); put(idx, fcx, my, mouth_in); put(idx, fcx + 1, my, mouth_dk)

        elif idx == 5:  # Malandro (asymmetric brow, half-lidded cool eyes, clean diagonal smirk)
            put(idx, fcx - 3, ey - 2, INK); put(idx, fcx - 2, ey - 2, INK); put(idx, fcx - 1, ey - 1, INK)
            put(idx, fcx + 2, ey - 1, INK); put(idx, fcx + 3, ey - 1, INK)
            for dx in (-2, -1): put(idx, fcx + dx, ey, INK)
            for dx in (2, 3): put(idx, fcx + dx, ey, INK)
            put(idx, fcx - 2, ey + 1, WHITE_HI); put(idx, fcx - 1, ey + 1, iris_mid)
            put(idx, fcx + 2, ey + 1, iris_mid); put(idx, fcx + 3, ey + 1, WHITE_HI)
            put(idx, fcx - 1, my, INK); put(idx, fcx, my, INK); put(idx, fcx + 1, my - 1, mouth_dk)

        elif idx == 6:  # Furioso (battle shout! V-brows, tight glare, compact 3x2 teeth over dark shout)
            put(idx, fcx - 3, ey - 2, INK); put(idx, fcx - 2, ey - 1, INK); put(idx, fcx - 1, ey - 1, INK); put(idx, fcx, ey, INK)
            put(idx, fcx + 2, ey - 1, INK); put(idx, fcx + 3, ey - 2, INK)
            put(idx, fcx - 2, ey, WHITE_HI); put(idx, fcx - 1, ey, INK)
            put(idx, fcx - 2, ey + 1, WHITE_HI); put(idx, fcx - 1, ey + 1, iris_dk)
            put(idx, fcx + 2, ey, INK); put(idx, fcx + 3, ey, WHITE_HI)
            put(idx, fcx + 2, ey + 1, iris_dk); put(idx, fcx + 3, ey + 1, WHITE_HI)
            put(idx, fcx - 1, my, WHITE_HI); put(idx, fcx, my, WHITE_HI); put(idx, fcx + 1, my, WHITE_HI)
            put(idx, fcx - 1, my + 1, mouth_in); put(idx, fcx, my + 1, mouth_in); put(idx, fcx + 1, my + 1, mouth_in)
            put(idx, fcx - 2, my, mouth_dk); put(idx, fcx - 2, my + 1, mouth_dk)
            put(idx, fcx + 2, my, mouth_dk); put(idx, fcx + 2, my + 1, mouth_dk)

        else:  # Sereno (calm arched closed eyes + gentle 2px smile)
            put(idx, fcx - 3, ey - 2, INK); put(idx, fcx - 2, ey - 2, INK)
            put(idx, fcx + 2, ey - 2, INK); put(idx, fcx + 3, ey - 2, INK)
            put(idx, fcx - 3, ey, INK); put(idx, fcx - 2, ey - 1, INK); put(idx, fcx - 1, ey, INK)
            put(idx, fcx + 2, ey, INK); put(idx, fcx + 3, ey - 1, INK)
            put(idx, fcx - 1, my, mouth_dk); put(idx, fcx, my, mouth_dk)

    return sheet


def build_beards_sheet(med_anchors):
    """10x1 sheet anchored strictly below eyes on organic MUGEN 3/4-right jaw (fcx=40, my=25)."""
    fcx = med_anchors["faceCenterX"]  # 40
    ey = med_anchors["eyeY"]          # 21
    my = med_anchors["mouthY"]        # 25
    cy = med_anchors["chinY"]
    hx0 = med_anchors["headBox"][0]   # 36
    sheet = Image.new("RGBA", (CELL * 10, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def p(idx, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    def pi(idx, x, y):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = INK

    # 0: Por Fazer (subtle stubble y=my..my+1 -> 25..26, dx=-3..3)
    for dx, dy, t in [(-3, 0, 2), (-2, 1, 3), (-1, 1, 2), (0, 1, 2), (1, 1, 3), (2, 1, 2), (3, 0, 2)]:
        p(0, fcx + dx, my + dy, t)

    # 1: Bigode Fino (sleek upper lip mustache on y=my-1 -> 24, dx=-2..3)
    for dx, t in [(-2, 2), (-1, 1), (0, 0), (1, 0), (2, 1), (3, 2)]:
        p(1, fcx + dx, my - 1, t)

    # 2: Bigode Curvado (Whitebeard/Roger curved mustache; tips y=23 strictly at dx=-4,4)
    for dx, t in [(-3, 2), (-2, 1), (-1, 1), (0, 0), (1, 0), (2, 1), (3, 2)]:
        p(2, fcx + dx, my - 1, t)
    p(2, fcx - 4, my - 2, 1)
    p(2, fcx + 4, my - 2, 1)

    # 3: Cavanhaque (clean chin goatee y=my+1..my+2 -> 26..27, dx=-1..1 + chin point)
    for dx in (-1, 0, 1):
        p(3, fcx + dx, my + 1, 1 if dx >= 0 else 2)
        p(3, fcx + dx, my + 2, 2 if dx < 0 else 1)
    p(3, fcx, cy + 1 if cy <= my + 2 else cy, 3)

    # 4: Barba no Queixo (jawline strap y=my-1..my+1 -> 24..26)
    for dx, dy, t in [
        (-3, -1, 2), (-3, 0, 2), (-2, 1, 2), (-1, 1, 1),
        (0, 1, 1), (1, 1, 1), (2, 1, 2), (3, 0, 2), (3, -1, 2)
    ]:
        p(4, fcx + dx, my + dy, t)

    # 5: Barba Pirata (mustache y=24, open mouth cutout y=25, beard strictly y=26..29)
    for dx in (-1, 0, 1, 2):
        p(5, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dx in (-3, -2, 3):
        p(5, fcx + dx, my, 2 if dx < 0 else 1)
    for dy in range(1, 5):
        max_span = 3 if dy <= 2 else (2 if dy == 3 else 1)
        for dx in range(-max_span, max_span + 1):
            tone = 0 if (dy == 1 and dx >= 1) else (1 if dx >= -1 else 2)
            p(5, fcx + dx, my + dy, tone)
    for dx in (-1, 0, 1):
        pi(5, fcx + dx, my + 5)

    # 6: Barba de Marinheiro (neat squared beard y=26..28 + jaw corners y=25)
    p(6, fcx - 3, my, 2)
    p(6, fcx + 3, my, 1)
    for dy in range(1, 4):
        for dx in range(-2, 3):
            tone = 0 if (dy == 1 and dx >= 0) else (1 if dy <= 2 else 2)
            p(6, fcx + dx, my + dy, tone)

    # 7: Costeletas (viewer-left x=hx0..hx0+1, y=ey..my; right-jaw x=44, y=my-1..my)
    for y in range(ey, my + 1):
        p(7, hx0, y, 2)
        p(7, hx0 + 1, y, 1)
    for y in (my - 1, my):
        p(7, 44, y, 2)

    # 8: Trançada Dupla (mustache y=24 + twin hanging braids y=26..30)
    for dx in range(-2, 4):
        p(8, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dy in range(1, 6):
        p(8, fcx - 1, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx, my + dy, 2 if dy % 2 == 0 else 3)
        p(8, fcx + 2, my + dy, 1 if dy % 2 == 0 else 2)

    # 9: Barba Real (mustache y=24 + full pointed royal beard y=26..30)
    for dx in range(-2, 4):
        p(9, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dy in range(1, 6):
        hw = 3 if dy <= 2 else (2 if dy <= 4 else 1)
        for dx in range(-hw, hw + 1):
            tone = 0 if (dy <= 2 and dx >= 0) else (1 if dy <= 3 else 2)
            p(9, fcx + dx, my + dy, tone)
    return sheet


def build_accessories_sheet(med_anchors):
    """12x1 sheet aligned to organic MUGEN 3/4-right face (fcx=40, ey=21, my=25, zero forehead bars)."""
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
    p(0, fcx - 3, ey + 2, SCAR_COLOR); p(0, fcx - 2, ey + 2, SCAR_COLOR); p(0, fcx - 1, ey + 2, SCAR_COLOR); p(0, fcx - 2, ey + 3, SCAR_DARK)
    # 1: Cicatriz vertical no olho (Zoro-style)
    for dy in (-2, -1, 0, 1, 2):
        p(1, fcx - 2, ey + dy, SCAR_COLOR if dy % 2 == 0 else SCAR_DARK)
    # 2: Tapa-Olho (single-eye patch on near eye + diagonal strap, far eye 100% open)
    p(2, hx0, ey - 1, INK); p(2, hx0 + 1, ey - 1, INK)
    p(2, fcx, ey - 1, INK); p(2, fcx + 1, ey - 2, INK); p(2, fcx + 2, ey - 2, INK)
    p(2, fcx - 2, ey, DARK_MID); p(2, fcx - 1, ey, DARK_SH)
    p(2, fcx - 2, ey + 1, DARK_SH); p(2, fcx - 1, ey + 1, DARK_SH)
    # 3: Óculos Redondos (eye-row only, NO forehead bar)
    p(3, hx0, ey, GOLD_MID); p(3, hx0 + 1, ey, GOLD_MID)
    p(3, fcx - 2, ey, GLASS_HI); p(3, fcx - 1, ey, GOLD_MID); p(3, fcx - 2, ey + 1, GOLD_MID); p(3, fcx - 1, ey + 1, GOLD_MID)
    p(3, fcx, ey, GOLD_MID); p(3, fcx + 1, ey, GOLD_MID)
    p(3, fcx + 2, ey, GLASS_HI); p(3, fcx + 3, ey, GOLD_MID); p(3, fcx + 2, ey + 1, GOLD_MID); p(3, fcx + 3, ey + 1, GOLD_MID)
    # 4: Brinco de Argola (orelha esquerda)
    p(4, hx0, ey + 2, GOLD_HI); p(4, hx0 - 1, ey + 3, GOLD_MID); p(4, hx0, ey + 4, GOLD_SH)
    # 5: Curativo no Nariz
    p(5, fcx - 1, ey + 1, WHITE_HI); p(5, fcx, ey + 1, WHITE_MID); p(5, fcx + 1, ey + 1, WHITE_HI)
    # 6: Óculos Escuros de Almirante (eye-row only, NO forehead bar)
    p(6, hx0, ey, INK); p(6, hx0 + 1, ey, INK)
    p(6, fcx - 2, ey, DARK_HI); p(6, fcx - 1, ey, INK); p(6, fcx - 2, ey + 1, DARK_MID); p(6, fcx - 1, ey + 1, DARK_SH)
    p(6, fcx, ey, INK); p(6, fcx + 1, ey, INK)
    p(6, fcx + 2, ey, DARK_HI); p(6, fcx + 3, ey, INK); p(6, fcx + 2, ey + 1, DARK_MID); p(6, fcx + 3, ey + 1, DARK_SH)
    # 7: Óculos de Atirador (forehead y=hy0+1..hy0+2 -> 18..19, x=37..44)
    for x in range(37, 45):
        p(7, x, hy0 + 2, LEATHER_MID)
    p(7, 37, hy0 + 1, GLASS_HI); p(7, 38, hy0 + 1, GLASS_HI); p(7, 37, hy0 + 2, GLASS_MID); p(7, 38, hy0 + 2, GLASS_MID)
    p(7, 41, hy0 + 1, GLASS_HI); p(7, 42, hy0 + 1, GLASS_HI); p(7, 41, hy0 + 2, GLASS_MID); p(7, 42, hy0 + 2, GLASS_MID)
    # 8: Máscara de Bandido (lower face y=my-2..hy1 -> 23..27, x=37..44 tapering to 39..42)
    for y in range(my - 2, hy1 + 1):
        if y <= my:
            span_l, span_r = 37, 44
        else:
            step = min(2, y - my)
            span_l, span_r = 37 + step, 44 - step
        for x in range(span_l, span_r + 1):
            p(8, x, y, rgba(SECONDARY_RAMP[1 if (x + y) % 2 == 0 else 2]))
    # 9: Monóculo Dourado (near eye + chain)
    p(9, fcx - 2, ey, GLASS_HI); p(9, fcx - 1, ey, GOLD_MID)
    p(9, fcx - 2, ey + 1, GOLD_MID); p(9, fcx - 1, ey + 1, GOLD_MID)
    p(9, fcx - 3, ey + 2, GOLD_SH); p(9, fcx - 4, ey + 3, GOLD_SH)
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
    """12x3 sheet: 12 tops x 3 organic MUGEN bodies using real torso/arm/seam masks and per-row spans."""
    sheet = Image.new("RGBA", (CELL * 12, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        torso = parts["torso"]
        arms = parts["near_arm"] | parts["far_arm"]
        seam = parts["arm_torso_seam"]
        y_top = anc["shoulderY"]
        y_bot = anc["waistY"] - 1
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        ww = max(1, wx1 - wx0)
        hh = max(1, y_bot - y_top)
        t_spans = row_span_from_mask(torso)
        a_spans = row_span_from_mask(torso | arms | seam)

        def set_t(ti, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[ti * CELL + x, bi * CELL + y] = col

        for ti in range(12):
            for (x, y) in sorted(torso):
                tlx, trx = t_spans.get(y, (wx0, wx1))
                tw = max(1, trx - tlx)
                ry = y - y_top
                rx = x - tlx
                rcx = anc["chestCenterX"]
                is_hem = (y == y_bot)
                is_neck = (y == y_top and abs(x - rcx) <= 2)
                if ti == 0:  # Regata neutra
                    if y == y_top and (x == tlx or x == trx):
                        continue
                    col = shade_primary(rx, ry, tw, 0.04, hh)
                    if is_neck or (y == y_top + 1 and abs(x - rcx) <= 1):
                        col = INK
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    set_t(ti, x, y, col)
                elif ti == 1:  # Camisa aberta (Luffy style)
                    if abs(x - rcx) <= 1 and y >= y_top + 1:
                        continue
                    col = shade_primary(rx, ry, tw, 0.0, hh)
                    if abs(x - rcx) == 2 and y >= y_top + 1:
                        col = INK if ry % 3 != 0 else GOLD_HI
                    elif y == y_top:
                        col = shade_secondary(rx, tw, 0.15, ry, hh)
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 2:  # Camisa listrada naval (crisp horizontal stripes)
                    if (ry // 2) % 2 == 0:
                        col = shade_primary(rx, ry, tw, 0.04, hh)
                    else:
                        col = shade_secondary(rx, tw, 0.06, ry, hh)
                    if is_neck or is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 3:  # Camisa básica manga curta (smooth 2D cel shading + collar & buttons)
                    col = shade_primary(rx, ry, tw, 0.02, hh)
                    if y == y_top and abs(x - rcx) <= 2:
                        col = shade_secondary(rx, tw, 0.2, ry, hh)
                    elif y == y_top + 1 and abs(x - rcx) <= 1:
                        col = INK
                    elif x == rcx and ry >= 3 and ry % 3 == 0:
                        col = shade_secondary(rx, tw, 0.3, ry, hh)
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 4:  # Colete de couro pirata
                    if x == rcx and y >= y_top + 1:
                        col = GOLD_HI if ry % 3 == 0 else INK
                    elif is_hem:
                        col = LEATHER_SH
                    else:
                        col = shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, tw, ry, hh)
                    set_t(ti, x, y, col)
                elif ti == 5:  # Uniforme Recruta da Marinha (branco + lenço azul)
                    col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, tw, ry, hh)
                    if y <= y_top + 3 and abs(x - rcx) <= max(0, 3 - (y - y_top)):
                        col = NAVY_HI if y == y_top + 1 else NAVY_MID
                    elif is_hem:
                        col = NAVY_SH
                    set_t(ti, x, y, col)
                elif ti == 6:  # Camisa Oficial da Marinha
                    col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, tw, ry, hh)
                    if y == y_top:
                        col = NAVY_MID
                    elif x == rcx and ry >= 2:
                        col = GOLD_HI if ry % 2 == 0 else INK
                    elif y == y_top + 1 and (x <= tlx + 1 or x >= trx - 1):
                        col = GOLD_MID
                    elif is_hem:
                        col = NAVY_SH
                    set_t(ti, x, y, col)
                elif ti == 7:  # Kimono / Yukata de Wano
                    col = shade_primary(rx, ry, tw, 0.0, hh)
                    if abs((x - rcx) - (ry - 2)) == 0 or (y == y_top + 1 and abs(x - rcx) <= 2):
                        col = shade_secondary(rx, tw, 0.2, ry, hh)
                    elif y >= y_bot - 2:
                        col = shade_secondary(rx, tw, 0.05, ry, hh)
                        if y == y_bot - 2:
                            col = INK
                    set_t(ti, x, y, col)
                elif ti == 8:  # Terno formal com gravata
                    if abs(x - rcx) <= 1 and y <= y_top + 5:
                        col = WHITE_HI if x != rcx else RED_MID
                    else:
                        col = shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, tw, ry, hh)
                    if x == rcx and y == y_top + 6:
                        col = GOLD_MID
                    elif x == rcx - 2 and y >= y_top + 2:
                        col = INK
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 9:  # Armadura leve
                    col = shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, tw, ry, hh)
                    if y == y_top + 2 or y == y_bot - 1:
                        col = GOLD_MID
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                elif ti == 10:  # Túnica de Médico
                    col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, tw, ry, hh)
                    if x == rcx and y >= y_top + 2:
                        col = INK if ry % 2 else WHITE_MID
                    elif x == rcx + 2 and y == y_top + 3:
                        col = RED_HI
                    elif y == y_top + 1 and abs(x - rcx) <= 1:
                        col = shade_secondary(rx, tw, 0.2, ry, hh)
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)
                else:  # Túnica do Deserto
                    col = shade_primary(rx, ry, tw, 0.06, hh)
                    if y <= y_top + 3:
                        col = shade_secondary(rx, tw, 0.15, ry, hh)
                    elif y == y_bot - 1:
                        col = GOLD_MID
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)

            sleeve_len = {0: 0, 1: 5, 2: 5, 3: 5, 4: 0, 5: 5, 6: 13, 7: 9, 8: 13, 9: 4, 10: 13, 11: 7}[ti]
            if sleeve_len > 0:
                for (x, y) in sorted(arms):
                    if y_top <= y <= min(y_bot, y_top + sleeve_len):
                        ulx, urx = a_spans.get(y, (wx0 - 4, wx1 + 4))
                        uw = max(1, urx - ulx)
                        rx = x - ulx
                        ry = y - y_top
                        if ti == 2:
                            col = shade_primary(rx, ry, uw, -0.02, hh) if (ry // 2) % 2 == 0 else shade_secondary(rx, uw, 0.04, ry, hh)
                        elif ti in (5, 6, 10):
                            col = shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, uw, ry, hh)
                        elif ti == 8:
                            col = shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, uw, ry, hh)
                        elif ti == 9:
                            col = shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, uw, ry, hh)
                        else:
                            col = shade_primary(rx, ry, uw, -0.04, hh)
                        if y == y_top + sleeve_len:
                            col = GOLD_MID if ti == 6 else INK
                        set_t(ti, x, y, col)

            # MANDATORY crisp INK arm-torso divider seam on every shirt & body!
            for (sx, sy_) in seam:
                set_t(ti, sx, sy_, INK)
    return sheet


def build_bottoms_sheet(body_imgs, body_anchors, body_parts):
    """8x3 sheet painted directly from real organic hips/legs/feet masks (zero stray arm pixels, zero bare shorts leaks)."""
    sheet = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ankle_y = anc["ankleY"]
        bot_y = anc["bottomY"]
        hh = max(1, bot_y - wy)
        leg_mask = parts["legs_all"]
        shorts_mask = parts["shorts"]
        feet_mask = parts["near_foot"] | parts["far_foot"]
        l_spans = row_span_from_mask(leg_mask)

        def set_b(pi, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[pi * CELL + x, bi * CELL + y] = col

        for pi in range(8):
            for (x, y) in sorted(leg_mask):
                llx, lrx = l_spans.get(y, (wx0, wx1))
                lw = max(1, lrx - llx)
                rx = x - llx
                ry = y - wy
                is_belt = (y == wy)
                is_crotch_seam = (wy + 2 <= y <= wy + 6 and x == wcx and (x, y) in leg_mask)
                is_foot = (x, y) in feet_mask
                in_shorts = (y <= sbot) or ((x, y) in shorts_mask)

                if pi == 0:  # Bermuda neutra + sandálias
                    if in_shorts:
                        if is_belt:
                            col = GOLD_MID if abs(x - wcx) <= 0 else DARK_SH
                        elif y == sbot:
                            col = WHITE_MID
                        elif is_crotch_seam:
                            col = INK
                        else:
                            col = shade_primary(rx, ry, lw, 0.0, max(1, sbot - wy))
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
                            col = shade_primary(rx, ry, lw, 0.02, hh)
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
                            col = shade_primary(rx, ry, lw, 0.02, hh)
                        set_b(pi, x, y, col)
                    elif y == ankle_y:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(LEATHER_HI, LEATHER_MID, LEATHER_SH, rx, lw, ry, hh))

                elif pi == 3:  # Calça Pirata c/ Faixa
                    if y <= wy + 2:
                        set_b(pi, x, y, shade_secondary(rx, lw, 0.12, ry, 3))
                    elif y == wy + 3:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, lw, 0.02, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, lw, ry, hh))

                elif pi == 4:  # Calça Naval Branca
                    if y <= wy + 1:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else DARK_SH)
                    elif not is_foot and y <= ankle_y - 1:
                        set_b(pi, x, y, INK if is_crotch_seam else shade_fixed(WHITE_HI, WHITE_MID, WHITE_SH, rx, lw, ry, hh))
                    elif y == ankle_y:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, lw, ry, hh))

                elif pi == 5:  # Calça Social Preta
                    if is_belt:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 0 else DARK_SH)
                    elif is_crotch_seam:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed(DARK_HI, DARK_MID, DARK_SH, rx, lw, ry, hh))

                elif pi == 6:  # Hakama de Wano
                    if y <= wy + 2:
                        set_b(pi, x, y, shade_secondary(rx, lw, 0.15, ry, 3))
                    elif y == wy + 3:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, lw, 0.0, hh)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, WHITE_MID if y == bot_y - 2 else LEATHER_MID)

                else:  # Grevas Blindadas
                    if in_shorts:
                        col = INK if is_crotch_seam else shade_primary(rx, ry, lw, 0.0, hh)
                        set_b(pi, x, y, col)
                    elif y == sbot + 1:
                        set_b(pi, x, y, GOLD_MID)
                    else:
                        set_b(pi, x, y, shade_fixed(STEEL_HI, STEEL_MID, STEEL_SH, rx, lw, ry, hh))
    return sheet


def build_coats_sheets(body_imgs, body_anchors, body_parts):
    """8x3 front & back coat sheets contoured organically to each body's actual per-row torso & arm spans."""
    front = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    back = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    fpx = front.load()
    bpx = back.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        wx0, wx1 = anc["waistSpan"]
        wcx = (wx0 + wx1) // 2
        sy = anc["shoulderY"]
        wy = anc["waistY"]
        sbot = anc["shortsBotY"]
        ny = anc["neckY"]

        t_spans = row_span_from_mask(parts["torso"])
        u_spans = row_span_from_mask(parts["torso"] | parts["near_arm"] | parts["far_arm"] | parts["arm_torso_seam"])
        l_spans = row_span_from_mask(parts["hips"] | parts["shorts"])

        def get_span(spans, y, fallback):
            if y in spans:
                return spans[y]
            keys = sorted(spans.keys())
            if not keys:
                return fallback
            nearest = min(keys, key=lambda k: abs(k - y))
            return spans[nearest]

        def t_span(y):
            return get_span(t_spans, y, (wx0, wx1))

        def u_span(y):
            if y <= wy - 1:
                return get_span(u_spans, y, (wx0 - 3, wx1 + 3))
            # Below waist, gently follow hip/shorts span flaring smoothly outward
            hlx, hrx = get_span(l_spans, min(sbot, y), (wx0, wx1))
            ulx, urx = get_span(u_spans, wy - 1, (wx0 - 3, wx1 + 3))
            flare = max(0, (y - wy) // 4)
            return (min(ulx, hlx - 2) - flare, max(urx, hrx + 1) + min(2, flare))

        def sf(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                fpx[ci * CELL + x, bi * CELL + y] = col

        def sb(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                bpx[ci * CELL + x, bi * CELL + y] = col

        def draw_billowing_back(ci, y0, y1, color_fn, hem_col=None, stripe_col=None):
            h = max(1, y1 - y0)
            base_lx, base_rx = u_span(sy + 1)
            for y in range(y0, y1 + 1):
                t = (y - y0) / h
                if t < 0.08:
                    lx = base_lx + 1
                    rx = base_rx - 1
                else:
                    ulx, urx = u_span(min(wy - 1, y))
                    lx = min(base_lx, ulx) - round(t * 4.5)
                    rx = max(base_rx, urx) + round(t * 1.8)
                for x in range(lx, rx + 1):
                    if y == y1 and (x == lx or x == rx):
                        continue
                    col = color_fn(x, y, lx, rx, t)
                    if hem_col and y >= y1 - 1:
                        col = hem_col
                    elif stripe_col and x == (lx + 2) and t > 0.25:
                        col = stripe_col
                    elif (x == lx or x == rx) and y > y0 + 2 and (y % 7 == 0):
                        col = INK
                    sb(ci, x, y, col)

        sh_lx, sh_rx = u_span(sy)
        sh_lx2, sh_rx2 = u_span(sy + 1)

        for ci in range(8):
            if ci == 0:  # Jaqueta pirata curta aberta (segue contorno real do tronco/braços)
                for y in range(sy - 1, wy + 1):
                    tlx, trx = t_span(max(sy, min(wy - 1, y)))
                    ulx, urx = u_span(max(sy, min(wy - 1, y)))
                    t = (y - sy) / max(1, wy - sy)
                    gap = 1 + int(t * 2)
                    rcx = (tlx + trx) // 2
                    lx = ulx if y >= sy + 1 else tlx - 1
                    rx = urx if y >= sy + 1 else trx + 1
                    for x in range(lx, rx + 1):
                        if y >= sy + 1 and abs(x - rcx) < gap:
                            continue
                        col = shade_primary(x - lx, y - sy, rx - lx)
                        if y == sy - 1 or (y >= sy + 1 and abs(x - rcx) == gap):
                            col = shade_secondary(x - lx, rx - lx, 0.25)
                        elif y == wy:
                            col = rgba(PRIMARY_RAMP[3])
                        sf(ci, x, y, col)

            elif ci == 1:  # Bandoleira de munição diagonal no tronco real
                slx, srx = t_span(sy)
                wlx, wrx = t_span(wy - 1)
                for y in range(sy, wy):
                    t = (y - sy) / max(1, (wy - 1) - sy)
                    bx = round(slx + t * (wrx - slx))
                    for dx in (-1, 0, 1):
                        col = INK if dx == -1 and y % 2 else (GOLD_HI if (dx == 0 and y % 3 == 0) else LEATHER_MID)
                        sf(ci, bx + dx, y, col)
                for x in range(wlx - 1, wrx + 2):
                    sf(ci, x, wy, GOLD_HI if x == (wlx + wrx) // 2 else LEATHER_SH)

            elif ci == 2:  # Sobretudo de Capitão (lapelas abraçando torso real)
                draw_billowing_back(
                    ci, sy - 1, sbot + 4,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.15),
                    hem_col=GOLD_MID
                )
                for y in range(sy - 1, sbot + 3):
                    tlx, trx = t_span(max(sy, min(wy - 1, y)))
                    ulx, urx = u_span(max(sy, y))
                    flare = max(0, (y - wy) // 4)
                    lx = ulx - (flare if y > wy else 0)
                    rx = urx + (min(1, flare) if y > wy else 0)
                    lap_l = tlx + (1 if y <= sy + 2 else 0)
                    lap_r = trx - (1 if y <= sy + 2 else 0)
                    for x in range(lx, rx + 1):
                        if y > sy + 1 and lap_l < x < lap_r:
                            continue
                        col = shade_primary(x - lx, y - sy, rx - lx, 0.05)
                        if y == sy - 1:
                            col = GOLD_HI
                        elif x in (lap_l, lap_r):
                            col = GOLD_MID if y % 4 == 0 else INK
                        elif y == sbot + 2:
                            col = GOLD_SH
                        sf(ci, x, y, col)

            elif ci == 3:  # Capa de Capitão Pirata (gola dourada sobre os ombros reais)
                draw_billowing_back(
                    ci, sy - 1, sbot + 6,
                    lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[2 if ((x + y // 3) % 5 == 0) else 1]) if x > lx + 2 else rgba(PRIMARY_RAMP[3]),
                    hem_col=GOLD_SH
                )
                for x in range(sh_lx2 - 1, sh_rx2 + 2):
                    if x in (sh_lx2 - 1, sh_rx2 + 1):
                        sf(ci, x, sy, GOLD_HI)
                    else:
                        sf(ci, x, sy - 1, shade_primary(x - sh_lx2, 0, max(1, sh_rx2 - sh_lx2)))
                        sf(ci, x, sy, GOLD_MID if abs(x - wcx) <= 1 else shade_primary(x - sh_lx2, 1, max(1, sh_rx2 - sh_lx2)))
                sf(ci, wcx, sy + 1, GOLD_HI)
                sf(ci, wcx - 1, sy + 1, INK)
                # Cloak drape hugging left outer shoulder/arm
                for y in range(sy + 1, sy + 5):
                    alx, _ = u_span(y)
                    sf(ci, alx - 1, y, shade_primary(0, y - sy, 8))
                    sf(ci, alx, y, INK if y == sy + 4 else shade_primary(1, y - sy, 8))

            elif ci == 4:  # CASACO "JUSTIÇA" DA MARINHA (ombros/dragões dourados sobre ombros reais)
                draw_billowing_back(
                    ci, sy - 1, sbot + 7,
                    lambda x, y, lx, rx, t: WHITE_SH if (x < lx + 2 or ((x + y // 4) % 6 == 0)) else (WHITE_HI if x > rx - 4 else WHITE_MID),
                    hem_col=NAVY_MID,
                    stripe_col=NAVY_HI
                )
                tl0, tr0 = t_span(sy)
                for x in range(tl0, tr0 + 1):
                    if x <= tl0 + 2 or x >= tr0 - 2:
                        sf(ci, x, ny, WHITE_HI)
                        sf(ci, x, sy - 1, WHITE_MID)
                # Gold epaulets resting directly on the body's real left & right shoulder tops!
                for x in range(sh_lx2 - 1, sh_lx2 + 2):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x != sh_lx2 - 1 else GOLD_SH)
                for x in range(sh_rx2 - 1, sh_rx2 + 2):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x != sh_rx2 + 1 else GOLD_SH)
                # Hanging empty Justice coat sleeves hugging outer arm contours
                for y in range(sy + 1, wy + 5):
                    ulx, urx = u_span(min(wy - 1, y))
                    flare = max(0, (y - (wy - 2)) // 3)
                    sx_l = ulx - 1 - flare
                    sf(ci, sx_l, y, WHITE_MID)
                    sf(ci, sx_l + 1, y, WHITE_HI)
                    if y == wy + 3: sf(ci, sx_l, y, NAVY_MID); sf(ci, sx_l + 1, y, NAVY_HI)
                    if y == wy + 4: sf(ci, sx_l, y, GOLD_MID); sf(ci, sx_l + 1, y, GOLD_HI)
                    if y <= wy + 3:
                        sf(ci, urx, y, WHITE_HI)
                        sf(ci, urx + 1, y, WHITE_MID if y < wy + 2 else NAVY_MID)
                sf(ci, tl0, sy, GOLD_HI)

            elif ci == 5:  # Manto de pele de inverno (gola felpuda abraçando ombros reais)
                draw_billowing_back(
                    ci, sy - 1, sbot + 4,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.15)
                )
                for y in range(sy - 2, sy + 2):
                    for x in range(sh_lx2 - 1, sh_rx2 + 2):
                        if y == sy - 2 and x in (sh_lx2 - 1, sh_rx2 + 1):
                            continue
                        if y == sy + 1 and (x % 3 == 0):
                            continue
                        sf(ci, x, y, FUR_HI if (x + y) % 2 == 0 else FUR_MID)

            elif ci == 6:  # Haori aberto de Wano (tracejando laterais reais do corpo)
                draw_billowing_back(
                    ci, sy, sbot + 2,
                    lambda x, y, lx, rx, t: shade_primary(x - lx, y - sy, rx - lx, -0.1),
                    hem_col=rgba(SECONDARY_RAMP[1])
                )
                for y in range(sy, sbot + 1):
                    ulx, urx = u_span(y)
                    tlx, trx = t_span(max(sy, min(wy - 1, y)))
                    for x in range(ulx, min(ulx + 3, tlx + 1)):
                        if y == sy and x == ulx: continue
                        col = shade_secondary(x - ulx, 3, 0.25) if (y >= sbot - 1 or x == tlx) else shade_primary(x - ulx, y - sy, 10)
                        sf(ci, x, y, col)
                    for x in range(max(urx - 2, trx), urx + 1):
                        if y == sy and x == urx: continue
                        col = shade_secondary(x - ulx, 3, 0.25) if (y >= sbot - 1 or x == trx) else shade_primary(x - ulx, y - sy, 10)
                        sf(ci, x, y, col)

            else:  # Jaleco longo de cientista/médico
                draw_billowing_back(
                    ci, sy, sbot + 4,
                    lambda x, y, lx, rx, t: WHITE_SH if x < lx + 2 else WHITE_MID
                )
                for y in range(sy, sbot + 3):
                    tlx, trx = t_span(max(sy, min(wy - 1, y)))
                    ulx, urx = u_span(y)
                    lx = min(ulx, tlx - 1)
                    rx = max(urx, trx + 1)
                    for x in (lx, lx + 1):
                        sf(ci, x, y, WHITE_HI if x == lx + 1 else WHITE_MID)
                    for x in (rx - 1, rx):
                        sf(ci, x, y, WHITE_HI if x == rx else WHITE_MID)
                    if y == wy + 1:
                        sf(ci, lx + 1, y, INK)
                        sf(ci, rx - 1, y, INK)
                sf(ci, t_span(sy)[0], sy, RED_MID)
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

    # 1. Base bodies (3x1) — authentic organic MUGEN/JUS bodies from bodies_base_sheet
    bodies_src = Image.open(SRC_FILES["bodies"]).convert("RGB")
    body_imgs = {}
    body_anchors = {}
    body_parts = {}
    sheet_bodies = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    for i, key in enumerate(BODY_KEYS):
        raw_bim, info = extract_mugen_body(bodies_src, key)
        bim, anc, parts = segment_real_body(raw_bim, info, key)
        body_imgs[key] = bim
        body_anchors[key] = anc
        body_parts[key] = parts
        sheet_bodies.paste(bim, (i * CELL, 0), bim)
        print(
            f"Body {key}: head={anc['headBox']}, eyeY={anc['eyeY']}, mouthY={anc['mouthY']}, "
            f"shY={anc['shoulderY']}, waist={anc['waistY']} {anc['waistSpan']}, "
            f"handR={anc['rightHand']}, footF={anc['frontFoot']}, "
            f"torso={len(parts['torso'])}, seam={len(parts['arm_torso_seam'])}, farHand={len(parts['far_hand'])}"
        )
    sheet_bodies.save(OUT_CUSTOMIZER / "sheet_bodies.png")

    med = body_anchors["medium"]
    med_head = med["headBox"]
    med_hand = med["rightHand"]
    med_foot = med["frontFoot"]
    med_far_hand = body_parts["medium"]["far_hand"]

    # 2. Hairs (14 styles -> 14x2 sheet: row 0 = front, row 1 = back)
    h1 = Image.open(SRC_FILES["hairs_1"]).convert("RGB")
    h2 = Image.open(SRC_FILES["hairs_2"]).convert("RGB")
    # (src, col, row, target_h, dx, dy, max_w, split_back, prune_wire)
    hair_specs = [
        (h1, 0, 0, 14, 0, -3, 21, False, False),  # 0: Espetado
        (h1, 1, 0, 10, 0, -1, 15, False, False),  # 1: Raspado
        (h1, 2, 0, 14, 0, -2, 20, False, False),  # 2: Bagunçado
        (h1, 3, 0, 11, 0, -1, 17, False, False),  # 3: Franja Lateral
        (h1, 0, 1, 14, 1, -4, 21, False, False),  # 4: Topete
        (h1, 1, 1, 15, 0, -4, 18, False, False),  # 5: Moicano
        (h1, 2, 1, 16, -2, -2, 21, True,  False), # 6: Dreadlocks
        (h1, 3, 1, 15, 0, -4, 22, False, False),  # 7: Black Power
        (h2, 0, 0, 13, -1, -2, 19, False, True),  # 8: Médio em Camadas
        (h2, 1, 0, 18, -1, -2, 19, True,  True),  # 9: Longo Solto
        (h2, 2, 0, 17, -2, -3, 21, True,  True),  # 10: Rabo de Cavalo
        (h2, 3, 0, 13,  0,  0, 16, False, True),  # 11: Coque Samurai (hand-crafted below)
        (h2, 0, 1, 20, -2, -2, 21, True,  True),  # 12: Longo Ondulado
        (h2, 1, 1, 19, -1, -2, 18, True,  True),  # 13: Tranças Duplas
    ]
    sheet_hairs = Image.new("RGBA", (CELL * 14, CELL * 2), (0, 0, 0, 0))
    for i, (src, col, row, th, dx, dy, mw, split_back, prune_w) in enumerate(hair_specs):
        if i == 11:
            f_im, b_im = build_samurai_topknot_cell(med_head)
        else:
            sw, sh = src.size
            cy0 = int(row * sh / 2)
            cy1 = int((row + 1) * sh / 2)
            cell = src.crop((int(col * sw / 4), cy0, int((col + 1) * sw / 4), cy1))
            f_im, b_im = build_hair_cell(
                cell, th, med_head,
                eye_y=med["eyeY"], fcx=med["faceCenterX"],
                dx=dx, dy=dy, max_w=mw, keep_back_split=split_back, prune_wire=prune_w
            )
        sheet_hairs.paste(f_im, (i * CELL, 0), f_im)
        sheet_hairs.paste(b_im, (i * CELL, CELL), b_im)
    sheet_hairs.save(OUT_CUSTOMIZER / "sheet_hairs.png")

    # 3. Hats (14 styles -> 14x1 sheet, per-hat (cx_frac, rim_y_frac) snugly fitted to forehead hy0+3)
    ht1 = Image.open(SRC_FILES["hats_1"]).convert("RGB")
    ht2 = Image.open(SRC_FILES["hats_2"]).convert("RGB")
    # (src, col, row, target_w, cx_frac, rim_y_frac, dx, dy)
    hat_specs = [
        (ht1, 0, 0, 17, 0.58, 0.56, 0, -1),  # 0: Bandana Pirata
        (ht1, 1, 0, 16, 0.42, 0.78, 0,  0),  # 1: Boné Simples
        (ht1, 2, 0, 15, 0.50, 0.86, 0,  0),  # 2: Gorro / Beanie
        (ht1, 3, 0, 16, 0.52, 0.74, 0, -1),  # 3: Boina
        (ht1, 0, 1, 17, 0.58, 0.58, 0, -1),  # 4: Lenço Listrado
        (ht1, 1, 1, 22, 0.50, 0.84, 0,  0),  # 5: Chapéu de Palha
        (ht1, 2, 1, 23, 0.52, 0.74, 0,  0),  # 6: Tricórnio de Capitão
        (ht1, 3, 1, 24, 0.50, 0.74, 0,  0),  # 7: Bicórnio de Almirante
        (ht2, 0, 0, 21, 0.52, 0.92, 0,  0),  # 8: Chapéu Cowboy
        (ht2, 1, 0, 19, 0.50, 0.88, 0,  0),  # 9: Cartola c/ Óculos
        (ht2, 2, 0, 16, 0.42, 0.78, 0,  0),  # 10: Boné da Marinha
        (ht2, 3, 0, 18, 0.48, 0.80, 0, -1),  # 11: Quepe de Oficial
        (ht2, 0, 1, 18, 0.50, 0.78, 0, -1),  # 12: Chapéu de Pele (Ushanka)
        (ht2, 1, 1, 22, 0.54, 0.72, 0, -1),  # 13: Elmo Kabuto de Wano
    ]
    sheet_hats = Image.new("RGBA", (CELL * 14, CELL), (0, 0, 0, 0))
    for i, (src, col, row, tw, cx_f, ry_f, dx, dy) in enumerate(hat_specs):
        sw, sh = src.size
        cell = src.crop((int(col * sw / 4), int(row * sh / 2), int((col + 1) * sw / 4), int((row + 1) * sh / 2)))
        him = build_hat_cell(cell, med_head, tw, cx_frac=cx_f, rim_y_frac=ry_f, dx=dx, dy=dy)
        sheet_hats.paste(him, (i * CELL, 0), him)
    sheet_hats.save(OUT_CUSTOMIZER / "sheet_hats.png")

    # 4. Eyes, Beards, Accessories
    sheet_eyes = build_eyes_sheet(med)
    sheet_eyes.save(OUT_CUSTOMIZER / "sheet_eyes.png")
    sheet_beards = build_beards_sheet(med)
    sheet_beards.save(OUT_CUSTOMIZER / "sheet_beards.png")
    sheet_acc = build_accessories_sheet(med)
    sheet_acc.save(OUT_CUSTOMIZER / "sheet_accessories.png")

    # 5. Tops, Bottoms, Coats (front + back) using real organic body masks
    sheet_tops = build_tops_sheet(body_imgs, body_anchors, body_parts)
    sheet_tops.save(OUT_CUSTOMIZER / "sheet_tops.png")
    sheet_bottoms = build_bottoms_sheet(body_imgs, body_anchors, body_parts)
    sheet_bottoms.save(OUT_CUSTOMIZER / "sheet_bottoms.png")
    sheet_coats, sheet_coats_back = build_coats_sheets(body_imgs, body_anchors, body_parts)
    sheet_coats.save(OUT_CUSTOMIZER / "sheet_coats.png")
    sheet_coats_back.save(OUT_CUSTOMIZER / "sheet_coats_back.png")

    # 6. Weapons (6 classes x 3 tiers -> 6x3 sheet)
    # Col 0 (Lutador): pixel-mask fist wraps, iron knuckles, and Haki gauntlets hugging the REAL clenched fist!
    skin_rgb_set = {tuple(c) for c in SKIN_RAMP}
    med_px = body_imgs["medium"].load()
    fist_pixels = sorted(
        [(x, y) for (x, y) in med_far_hand if med_px[x, y][:3] in skin_rgb_set]
    ) or sorted(list(med_far_hand))
    fist_ys = sorted({y for _, y in fist_pixels}) if fist_pixels else [med_hand[1]]
    fist_top_y = fist_ys[0]
    fist_bot_y = fist_ys[-1]
    fist_max_x = max(x for x, _ in fist_pixels) if fist_pixels else med_hand[0]

    def build_lutador_weapon_cell(tier):
        wim = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        wp = wim.load()
        wrap_hi = (242, 234, 214, 255)
        wrap_mid = (206, 194, 170, 255)
        wrap_sh = (156, 142, 118, 255)
        for (x, y) in fist_pixels:
            if tier == 0:  # Warm cream cloth martial-arts hand wraps w/ dark creases & exposed bottom knuckles
                if y == fist_bot_y:
                    continue
                if y == fist_top_y + 1 and (x + y) % 2 == 0:
                    wp[x, y] = INK
                elif (x + y) % 3 == 0:
                    wp[x, y] = wrap_sh
                elif x == fist_max_x or y == fist_top_y:
                    wp[x, y] = wrap_hi
                else:
                    wp[x, y] = wrap_mid
            elif tier == 1:  # Sleek iron brass knuckles across front/bottom of real fist
                if y == fist_top_y:
                    wp[x, y] = LEATHER_MID
                elif y >= fist_top_y + 2:
                    wp[x, y] = STEEL_HI if x == fist_max_x else STEEL_MID
                    if x == fist_max_x and (y % 2 == 0) and x + 1 < CELL:
                        wp[x + 1, y] = STEEL_HI
                else:
                    wp[x, y] = STEEL_SH
            else:  # Obsidian + purple/crimson Haki armored gauntlet on real fist!
                haki_hi = (118, 76, 152, 255)
                haki_mid = (58, 36, 80, 255)
                haki_dk = (30, 18, 42, 255)
                if y == fist_top_y:
                    wp[x, y] = RED_HI if x == fist_max_x else RED_MID
                elif y == fist_bot_y:
                    wp[x, y] = haki_dk
                elif x == fist_max_x:
                    wp[x, y] = haki_hi
                    if x + 1 < CELL and y > fist_top_y:
                        wp[x + 1, y] = haki_mid
                else:
                    wp[x, y] = haki_mid if (x + y) % 2 else haki_hi
        return wim

    w1 = Image.open(SRC_FILES["weapons_1"]).convert("RGB")
    w2 = Image.open(SRC_FILES["weapons_2"]).convert("RGB")
    # (col, row, src, sc, sr, th, gx_frac, gy_frac, grip_cutout, strict_g, dx, dy, mw, anchor_kind)
    weapon_specs = [
        (1, 0, w1, 0, 1, 24, 0.18, 0.84, True,  False, 1, -1, 24, "hand"),  # Sabre
        (1, 1, w1, 1, 1, 27, 0.18, 0.84, True,  False, 1, -1, 27, "hand"),  # Katana
        (1, 2, w1, 2, 1, 29, 0.18, 0.84, True,  False, 1, -1, 29, "hand"),  # Kokuto
        (2, 0, w1, 0, 2, 13, 0.22, 0.78, True,  False, 2, -1, 16, "hand"),  # Flintlock
        (2, 1, w1, 1, 2, 24, 0.30, 0.72, True,  True,  1,  0, 22, "hand"),  # Kabuto
        (2, 2, w1, 2, 2, 25, 0.28, 0.74, True,  False, 2,  0, 25, "hand"),  # Rifle
        (3, 0, w2, 0, 0, 12, 0.20, 0.28, True,  False, 3,  0, 13, "hand"),  # Bolsa de Ervas
        (3, 1, w2, 1, 0, 12, 0.50, 0.14, True,  False, 4,  1, 14, "hand"),  # Maleta Médica
        (3, 2, w2, 2, 0, 26, 0.36, 0.64, True,  True,  1,  0, 23, "hand"),  # Cajado Alquímico
        (4, 0, w2, 0, 1, 26, 0.34, 0.66, True,  False, 1,  0, 23, "hand"),  # Bastão Bússola
        (4, 1, w2, 1, 1, 26, 0.48, 0.52, True,  False, 1,  0, 24, "hand"),  # Clima-Tact
        (4, 2, w2, 2, 1, 28, 0.34, 0.66, True,  False, 1,  0, 25, "hand"),  # Cetro da Tempestade
        (5, 0, w2, 0, 2, 15, 0.20, 0.82, True,  False, 1,  0, 16, "hand"),  # Cutelo
        (5, 1, w2, 1, 2, 14, 0.52, 0.92, False, False, 1,  0, 16, "foot"),  # Bota Flamejante
        (5, 2, w2, 2, 2, 16, 0.22, 0.80, True,  False, 1,  0, 17, "hand"),  # Frigideira
    ]
    sheet_weapons = Image.new("RGBA", (CELL * 6, CELL * 3), (0, 0, 0, 0))
    for tr in range(3):
        wim = build_lutador_weapon_cell(tr)
        sheet_weapons.paste(wim, (0, tr * CELL), wim)
    for ci, tr, src, sc, sr, th, gx, gy, cutout, strict_g, dx, dy, mw, akind in weapon_specs:
        sw, sh = src.size
        cell = src.crop((int(sc * sw / 3), int(sr * sh / 3), int((sc + 1) * sw / 3), int((sr + 1) * sh / 3)))
        anchor_pt = med_foot if akind == "foot" else med_hand
        wim = build_weapon_cell(
            cell, th, anchor_pt,
            gx_frac=gx, gy_frac=gy, grip_cutout=cutout,
            strict_green=strict_g, dx=dx, dy=dy, max_w=mw
        )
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
    print("headOffsetByBody:", meta["headOffsetByBody"])
    print("handOffsetByBody:", meta["handOffsetByBody"])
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

    # Shared composition helper matching js/ui/avatar_composer.js exactly
    clip_top_y_hat = med_head[1] + 4  # y=21 on medium (hy0=17)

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
            clip_y = clip_top_y_hat if hat_i >= 0 else None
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

    # 10. Visual QA Contact Sheet (13 full presets vs luffy/zoro/coby)
    R_NAVY   = [(96,152,240),(44,92,186),(24,54,126),(14,32,78)]
    R_BLACK  = [(88,92,108),(54,58,70),(32,34,44),(18,20,28)]
    R_WHITE  = [(250,252,255),(220,226,238),(172,182,202),(116,128,150)]
    R_BROWN  = [(188,128,82),(138,84,46),(92,52,26),(56,30,16)]
    R_RED    = [(244,96,86),(194,44,44),(132,22,26),(80,12,16)]
    R_GOLD   = [(255,220,110),(224,168,42),(158,108,20),(96,62,12)]
    R_GREEN  = [(102,194,122),(48,134,72),(26,84,44),(14,50,26)]
    R_TEAL   = [(118,222,236),(48,158,178),(26,102,124),(14,60,78)]
    R_PURPLE = [(176,122,238),(116,64,182),(72,36,124),(42,18,78)]
    SKIN_NAT = SKIN_RAMP
    HAIR_BLK = [(84,88,104),(48,52,64),(28,30,40),(16,18,26)]
    EYE_GRN  = [(122,232,156),(46,164,92),(26,104,56),(14,60,32)]

    presets = [
        ("User Repro",   2, SKIN_NAT, HAIR_BLK, 12, -1, 4, EYE_GRN, R_GOLD, R_WHITE, R_NAVY, 2, 2, -1, -1, -1, 0, 0),
        ("Recruta Mar.", 0, SKIN_NAT, [(252,180,200),(228,118,150),(168,68,98),(106,36,56)], 1, -1, 3, [(120,210,255),(42,146,214),(24,90,148),(16,48,88)], R_WHITE, R_NAVY, R_NAVY, 5, 4, -1, -1, 10, 0, 0),
        ("Cap. Marinha", 1, [(236,184,148),(206,144,106),(158,96,66),(104,58,40)], [(210,224,244),(156,176,204),(104,124,154),(60,72,96)], 3, 2, 2, [(130,220,255),(50,150,210),(28,90,144),(14,48,82)], R_WHITE, R_NAVY, R_WHITE, 6, 4, 4, 6, 11, 1, 1),
        ("Alm. Pesado",  2, [(188,134,98),(154,100,68),(116,70,46),(76,42,28)], [(84,88,104),(54,58,72),(34,36,48),(20,22,30)], 11, 6, 6, [(255,212,110),(224,154,40),(158,96,18),(96,54,10)], R_WHITE, R_RED, R_BLACK, 6, 4, 4, 10, 7, 0, 2),
        ("Novato Pir.",  0, [(255,222,200),(238,178,144),(196,126,94),(138,80,58)], [(78,78,94),(46,48,60),(28,30,40),(16,18,26)], 2, -1, 0, [(140,120,104),(96,76,62),(60,44,36),(34,24,20)], R_RED, R_GOLD, R_NAVY, 1, 0, -1, 0, 5, 0, 0),
        ("Espadachim",   1, SKIN_NAT, [(116,230,136),(54,176,84),(28,118,54),(16,70,34)], 0, 3, 1, [(120,226,156),(50,162,92),(28,104,56),(16,60,32)], R_GREEN, R_RED, R_BLACK, 7, 6, 6, 1, 0, 1, 2),
        ("Atirador",     0, [(216,162,126),(182,122,86),(138,84,56),(92,52,34)], [(102,78,60),(70,48,36),(46,30,22),(26,16,12)], 6, 0, 5, [(255,220,110),(220,160,42),(154,102,20),(92,58,12)], R_GOLD, R_GREEN, R_BROWN, 3, 2, 1, 7, 4, 2, 1),
        ("Medico Wano",  1, [(255,220,196),(234,174,138),(192,124,90),(136,76,54)], [(252,208,108),(224,162,54),(168,110,28),(108,66,14)], 9, -1, 4, [(168,220,255),(84,158,236),(44,100,174),(24,56,106)], R_TEAL, R_RED, R_NAVY, 10, 1, 7, 3, 13, 3, 2),
        ("Navegador",    0, [(244,196,162),(214,154,118),(168,108,78),(116,68,46)], [(255,164,96),(228,110,46),(168,68,22),(108,38,12)], 8, -1, 4, [(255,204,110),(224,148,40),(158,92,18),(96,52,10)], R_NAVY, R_GOLD, R_WHITE, 11, 2, -1, 5, 2, 4, 1),
        ("Cozinheiro",   1, SKIN_NAT, [(255,226,110),(232,182,48),(176,124,24),(114,74,14)], 3, 1, 2, [(116,184,255),(46,116,216),(24,68,146),(14,38,88)], R_BLACK, R_RED, R_BLACK, 8, 5, -1, 10, -1, 5, 1),
        ("Cap. Pirata",  2, [(146,102,74),(116,74,52),(84,50,34),(54,30,20)], [(78,78,94),(46,48,60),(28,30,40),(16,18,26)], 12, 5, 1, [(255,112,102),(212,48,48),(142,24,28),(86,12,16)], R_RED, R_GOLD, R_BLACK, 4, 3, 3, 2, 6, 1, 2),
        ("Sniper Cowboy",1, [(236,184,148),(206,144,106),(158,96,66),(104,58,40)], [(164,108,68),(124,74,42),(82,46,24),(50,26,14)], 10, 4, 5, [(110,236,220),(42,172,158),(22,110,102),(12,64,60)], R_BROWN, R_RED, R_NAVY, 2, 3, 1, 9, 8, 2, 2),
        ("Lorde Pirata", 2, SKIN_NAT, [(255,104,96),(208,42,46),(140,20,26),(84,10,16)], 4, 9, 6, [(210,140,255),(150,68,224),(96,36,158),(56,18,98)], R_PURPLE, R_GOLD, R_BLACK, 4, 7, 5, 11, 9, 5, 2),
    ]

    cols = 4
    rows = 4
    tile_w, tile_h = 260, 280
    base_line = 75 * 3
    cs = Image.new("RGBA", (cols * tile_w, rows * tile_h), (26, 36, 56, 255))
    draw = ImageDraw.Draw(cs)

    for idx, pr in enumerate(presets):
        col = idx % cols
        row = idx // cols
        comp = compose_preset(pr)
        big = comp.resize((CELL * 3, CELL * 3), Image.NEAREST)
        tx = col * tile_w + (tile_w - big.width) // 2
        ty = row * tile_h + 26
        draw.line([(col * tile_w + 10, ty + base_line + 3), ((col + 1) * tile_w - 10, ty + base_line + 3)], fill=(120, 150, 190, 255), width=2)
        cs.alpha_composite(big, (tx, ty))
        draw.text((col * tile_w + 12, row * tile_h + 8), pr[0], fill=(255, 224, 120, 255))

    for ri, ref_name in enumerate(["luffy", "zoro", "coby"]):
        col = 1 + ri
        row = 3
        ref_im = Image.open(REPO_ROOT / "assets" / "sprites" / f"{ref_name}.png").convert("RGBA")
        tx = col * tile_w + (tile_w - ref_im.width) // 2
        ty = row * tile_h + 26 + (base_line - ref_im.height)
        draw.line([(col * tile_w + 10, row * tile_h + 26 + base_line + 3), ((col + 1) * tile_w - 10, row * tile_h + 26 + base_line + 3)], fill=(250, 204, 21, 255), width=2)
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
        crop = c.crop((29, 12, 51, 34))  # 22x22 around medium organic MUGEN head (cx=40, hy0=17)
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
    body_qa_items = [
        ("slim bare",   ("s", 0, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_GOLD, R_WHITE, R_NAVY, -1, -1, -1, -1, -1, -1, -1)),
        ("slim strip",  ("s", 0, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_GOLD, R_WHITE, R_NAVY,  2,  2, -1, -1, -1,  0,  0)),
        ("med bare",    ("s", 1, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_GOLD, R_WHITE, R_NAVY, -1, -1, -1, -1, -1, -1, -1)),
        ("med strip",   ("s", 1, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_GOLD, R_WHITE, R_NAVY,  2,  2, -1, -1, -1,  0,  0)),
        ("heavy bare",  ("s", 2, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_GOLD, R_WHITE, R_NAVY, -1, -1, -1, -1, -1, -1, -1)),
        ("heavy strip", ("s", 2, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_GOLD, R_WHITE, R_NAVY,  2,  2, -1, -1, -1,  0,  0)),
        ("USER REPRO",  presets[0]),
        ("REF: LUFFY",  "luffy"),
        ("REF: ZORO",   "zoro"),
        ("REF: COBY",   "coby"),
    ]
    btw, bth = 240, 276
    bq = Image.new("RGBA", (len(body_qa_items) * btw, bth), (28, 38, 54, 255))
    bdraw = ImageDraw.Draw(bq)
    for idx, (lbl, item) in enumerate(body_qa_items):
        if isinstance(item, str):
            sp = Image.open(REPO_ROOT / "assets" / "sprites" / f"{item}.png").convert("RGBA")
        else:
            sp = compose_preset(item).resize((CELL * 3, CELL * 3), Image.NEAREST)
        tx = idx * btw + (btw - sp.width) // 2
        ty = 26 + (base_line - sp.height)
        bdraw.line([(idx * btw + 10, 26 + base_line + 3), ((idx + 1) * btw - 10, 26 + base_line + 3)], fill=(120, 150, 190, 255), width=2)
        bq.alpha_composite(sp, (tx, ty))
        bdraw.text((idx * btw + 12, 8), lbl, fill=(120, 240, 160, 255) if isinstance(item, str) else (255, 224, 120, 255))
    bq.save(BODY_QA_OUT)
    print(f"Saved body QA sheet: {BODY_QA_OUT}")

    # 13. Dedicated Hats & Hairs QA Sheet (all 14 hairs + all 14 hats worn OVER hair #2 at 3x zoom!)
    hair_names = ["Espetado", "Raspado", "Baguncado", "Franja", "Topete", "Moicano", "Dreads", "Afro", "Camadas", "Longo", "Rabo Cav.", "Samurai", "Ondulado", "Trancas"]
    hat_names = ["Bandana", "Bone", "Gorro", "Boina", "Lenco", "Palha", "Tricornio", "Bicornio", "Cowboy", "Cartola", "Bone Mar.", "Quepe", "Pele", "Kabuto"]
    hh_cols, hh_rows = 7, 4
    htw, hth = 136, 152
    hh_im = Image.new("RGBA", (hh_cols * htw, hh_rows * hth), (22, 32, 50, 255))
    hdraw = ImageDraw.Draw(hh_im)
    crop_box_hh = (22, 0, 58, 40)  # full top of cell y=0..40 so ANY clipping at top edge is instantly visible!

    for hi, hname in enumerate(hair_names):
        pr = (hname, 1, SKIN_NAT, HAIR_BLK, hi, -1, 0, EYE_GRN, R_RED, R_GOLD, R_NAVY, 3, 2, -1, -1, -1, -1, -1)
        zoom = compose_preset(pr).crop(crop_box_hh).resize((36 * 3, 40 * 3), Image.NEAREST)
        col, row = hi % hh_cols, hi // hh_cols
        tx = col * htw + (htw - zoom.width) // 2
        ty = row * hth + 22
        hdraw.rectangle([tx - 1, ty - 1, tx + zoom.width + 1, ty + zoom.height + 1], fill=(32, 46, 70, 255), outline=(90, 120, 165, 255))
        hh_im.alpha_composite(zoom, (tx, ty))
        hdraw.text((col * htw + 8, row * hth + 6), f"H{hi}:{hname}", fill=(255, 224, 120, 255))

    for hti, htname in enumerate(hat_names):
        pr = (htname, 1, SKIN_NAT, R_BROWN, 2, -1, 0, EYE_GRN, R_RED, R_GOLD, R_NAVY, 3, 2, -1, -1, hti, -1, -1)
        zoom = compose_preset(pr).crop(crop_box_hh).resize((36 * 3, 40 * 3), Image.NEAREST)
        col, row = hti % hh_cols, 2 + hti // hh_cols
        tx = col * htw + (htw - zoom.width) // 2
        ty = row * hth + 22
        hdraw.rectangle([tx - 1, ty - 1, tx + zoom.width + 1, ty + zoom.height + 1], fill=(32, 46, 70, 255), outline=(120, 160, 200, 255))
        hh_im.alpha_composite(zoom, (tx, ty))
        hdraw.text((col * htw + 8, row * hth + 6), f"C{hti}:{htname}", fill=(120, 240, 160, 255))

    hh_im.save(HATS_HAIRS_QA_OUT)
    print(f"Saved hats/hairs QA sheet: {HATS_HAIRS_QA_OUT}")

    # 14. Dedicated Weapons QA Sheet (all 18 weapons on medium + 3-body katana/flintlock check)
    wpn_labels = [
        (0, 0, "Ataduras"), (0, 1, "Soco Ferro"), (0, 2, "Manopla Haki"),
        (1, 0, "Sabre"), (1, 1, "Katana"), (1, 2, "Kokuto"),
        (2, 0, "Flintlock"), (2, 1, "Kabuto"), (2, 2, "Rifle"),
        (3, 0, "Bolsa Ervas"), (3, 1, "Maleta Med."), (3, 2, "Caj. Alquim."),
        (4, 0, "Bussola"), (4, 1, "Clima-Tact"), (4, 2, "Cetro Temp."),
        (5, 0, "Cutelo"), (5, 1, "Bota Chama"), (5, 2, "Frigideira"),
    ]
    w_cols, w_rows = 6, 4
    wtw, wth = 240, 260
    wq = Image.new("RGBA", (w_cols * wtw, w_rows * wth), (22, 32, 50, 255))
    wdraw = ImageDraw.Draw(wq)
    for idx, (ci, wt, wlbl) in enumerate(wpn_labels):
        pr = (wlbl, 1, SKIN_NAT, HAIR_BLK, 2, -1, 0, EYE_GRN, R_RED, R_GOLD, R_NAVY, 3, 2, -1, -1, -1, ci, wt)
        big = compose_preset(pr).resize((CELL * 3, CELL * 3), Image.NEAREST)
        col, row = idx % w_cols, idx // w_cols
        tx = col * wtw + (wtw - big.width) // 2
        ty = row * wth + 18
        wdraw.line([(col * wtw + 12, ty + base_line + 2), ((col + 1) * wtw - 12, ty + base_line + 2)], fill=(90, 120, 165, 255), width=2)
        wq.alpha_composite(big, (tx, ty))
        wdraw.text((col * wtw + 12, row * wth + 6), f"W({ci},{wt}): {wlbl}", fill=(255, 224, 120, 255))

    # Row 3: 3-body alignment check with Katana (1,1) & Flintlock (2,0)
    cross_checks = [
        ("SLIM + Katana", 0, 1, 1), ("MED + Katana", 1, 1, 1), ("HEAVY + Katana", 2, 1, 1),
        ("SLIM + Flint",  0, 2, 0), ("MED + Flint",  1, 2, 0), ("HEAVY + Flint",  2, 2, 0),
    ]
    for col, (clbl, bi, ci, wt) in enumerate(cross_checks):
        pr = (clbl, bi, SKIN_NAT, HAIR_BLK, 2, -1, 0, EYE_GRN, R_RED, R_GOLD, R_NAVY, 3, 2, -1, -1, -1, ci, wt)
        big = compose_preset(pr).resize((CELL * 3, CELL * 3), Image.NEAREST)
        tx = col * wtw + (wtw - big.width) // 2
        ty = 3 * wth + 18
        wdraw.line([(col * wtw + 12, ty + base_line + 2), ((col + 1) * wtw - 12, ty + base_line + 2)], fill=(120, 240, 160, 255), width=2)
        wq.alpha_composite(big, (tx, ty))
        wdraw.text((col * wtw + 12, 3 * wth + 6), clbl, fill=(120, 240, 160, 255))

    wq.save(WEAPONS_QA_OUT)
    print(f"Saved weapons QA sheet: {WEAPONS_QA_OUT}")

    # 15. Dedicated Tops QA Sheet (all 12 tops on medium + Regata/Camisa Aberta across slim/med/heavy at 3x)
    top_names = [
        "Regata", "Cam. Aberta", "Listrada", "Basica", "Colete", "Recruta",
        "Oficial", "Kimono", "Terno", "Armadura", "Medico", "Deserto",
    ]
    tq_cols, tq_rows = 6, 3
    ttw, tth = 240, 260
    tq = Image.new("RGBA", (tq_cols * ttw, tq_rows * tth), (22, 32, 50, 255))
    tdraw = ImageDraw.Draw(tq)
    for ti, tname in enumerate(top_names):
        pr = (tname, 1, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_RED, R_GOLD, R_NAVY, ti, 0, -1, -1, -1, -1, -1)
        big = compose_preset(pr).resize((CELL * 3, CELL * 3), Image.NEAREST)
        col, row = ti % tq_cols, ti // tq_cols
        tx = col * ttw + (ttw - big.width) // 2
        ty = row * tth + 18
        tdraw.line([(col * ttw + 12, ty + base_line + 2), ((col + 1) * ttw - 12, ty + base_line + 2)], fill=(90, 120, 165, 255), width=2)
        tq.alpha_composite(big, (tx, ty))
        tdraw.text((col * ttw + 12, row * tth + 6), f"T{ti}: {tname}", fill=(255, 224, 120, 255))

    top_cross = [
        ("SLIM Regata",   0, 0), ("MED Regata",   1, 0), ("HEAVY Regata",   2, 0),
        ("SLIM Aberta",   0, 1), ("MED Aberta",   1, 1), ("HEAVY Aberta",   2, 1),
    ]
    for col, (clbl, bi, ti) in enumerate(top_cross):
        pr = (clbl, bi, SKIN_NAT, HAIR_BLK, -1, -1, 0, EYE_GRN, R_RED, R_GOLD, R_NAVY, ti, 0, -1, -1, -1, -1, -1)
        big = compose_preset(pr).resize((CELL * 3, CELL * 3), Image.NEAREST)
        tx = col * ttw + (ttw - big.width) // 2
        ty = 2 * tth + 18
        tdraw.line([(col * ttw + 12, ty + base_line + 2), ((col + 1) * ttw - 12, ty + base_line + 2)], fill=(120, 240, 160, 255), width=2)
        tq.alpha_composite(big, (tx, ty))
        tdraw.text((col * ttw + 12, 2 * tth + 6), clbl, fill=(120, 240, 160, 255))
    tq.save(TOPS_QA_OUT)
    print(f"Saved tops QA sheet: {TOPS_QA_OUT}")

    # 16. Dedicated Accessories QA Sheet (all 12 accessories 4x zoomed on medium)
    acc_names = [
        "Cicat. Bochecha", "Cicat. Olho", "Tapa-Olho", "Oculos Red.", "Brinco Argola", "Curativo Nariz",
        "Oculos Esc.", "Oculos Atir.", "Mascara Band.", "Monoculo", "Charuto", "Brincos Tri.",
    ]
    ac_cols, ac_rows = 6, 2
    atw, ath = 136, 136
    aq = Image.new("RGBA", (ac_cols * atw, ac_rows * ath), (22, 32, 50, 255))
    adraw = ImageDraw.Draw(aq)
    for ai, aname in enumerate(acc_names):
        c = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        apply_layer_with_swap(c, crop_cell(sheet_bodies, 1, 0), 0, 0, None)
        apply_layer_with_swap(c, crop_cell(sheet_eyes, 0, 0), 0, 0, make_ramp_map(PRIMARY_RAMP, sample_eye_r))
        apply_layer_with_swap(c, crop_cell(sheet_acc, ai, 0), 0, 0, make_ramp_map(SECONDARY_RAMP, R_NAVY))
        c = add_outline(c, OUTLINE)
        crop = c.crop((29, 12, 51, 34))
        zoom = crop.resize((22 * 4, 22 * 4), Image.NEAREST)
        col, row = ai % ac_cols, ai // ac_cols
        tx = col * atw + (atw - zoom.width) // 2
        ty = row * ath + 26
        adraw.rectangle([tx - 2, ty - 2, tx + zoom.width + 2, ty + zoom.height + 2], fill=(32, 46, 70, 255), outline=(90, 120, 165, 255))
        aq.alpha_composite(zoom, (tx, ty))
        adraw.text((col * atw + 8, row * ath + 8), f"A{ai}: {aname}", fill=(255, 224, 120, 255))
    aq.save(ACC_QA_OUT)
    print(f"Saved accessories QA sheet: {ACC_QA_OUT}")


if __name__ == "__main__":
    main()
