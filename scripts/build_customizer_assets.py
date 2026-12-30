#!/usr/bin/env python3
"""
Builds modular 80x80 Jump Ultimate Stars / MUGEN pixel-art customizer sheets
from the authentic organic source masters stored in assets/customizer/sources/:
  - mugen_bodies_92a1533.png  (3 organic 64x64 bodies: slim, medium, heavy)
  - mugen_hairs_ef8b4eb.png   (14x2 MUGEN anime hairs)
  - mugen_weapons_ef8b4eb.png (6x3 MUGEN weapons)

Design guarantees:
- Cell size: 80x80 native px (3x Nearest-Neighbor in avatar_composer.js), feet at y=74.
- Preserves 100% of the organic 92a1533 silhouette, connected shoulders, natural arms,
  dynamic 3/4-right stance, and muscular cel shading (ZERO black chest suspender lines).
- Shared 3/4-right facial plane across all 3 bodies: hard assertion guarantees 100% of
  sheet_eyes.png pixels stay strictly inside the interior head mask of all 3 bodies.
- All 14 hats are hand-sculpted in true 3/4-right perspective snugly over medium's skull.
- All 12 tops, 8 bottoms, and 8 coats (front/back) conform directly to each body's real
  pixel masks and blend upper-right anime cel lighting with each body's real 3D tone map.
- Strict binary alpha (0 or 255) across every output sheet.
"""

import json
import os
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_CUSTOMIZER = REPO_ROOT / "assets" / "customizer"
SRC_DIR = OUT_CUSTOMIZER / "sources"
SPRITES_DIR = REPO_ROOT / "assets" / "sprites"
QA_DIR = Path(os.environ.get("QA_DIR", "/tmp/grand_line_rogue_qa"))

SRC_CELL = 80
CELL = 128
SCALE = CELL / SRC_CELL  # 1.6x exact ratio (feet y=74 -> 118)
BODY_KEYS = ["slim", "medium", "heavy"]

# Canonical 4-tone color-swap ramps shared with js/data/customizer_catalog.js
SKIN_RAMP = [
    (255, 212, 184),  # 0 highlight
    (235, 168, 130),  # 1 base
    (190, 118, 84),   # 2 shadow
    (130, 72, 52),    # 3 deep shadow
]
PRIMARY_RAMP = [
    (255, 120, 200),
    (214, 63, 160),
    (153, 30, 110),
    (92, 16, 66),
]
SECONDARY_RAMP = [
    (128, 242, 255),
    (44, 196, 222),
    (24, 134, 163),
    (12, 75, 102),
]

# Fixed accent palette (never color-swapped at runtime)
OUTLINE = (16, 16, 20, 255)
INK = (24, 24, 34, 255)

WHITE_HI = (248, 250, 254, 255)
WHITE_MID = (214, 222, 236, 255)
WHITE_SH = (160, 174, 198, 255)
WHITE_DP = (114, 128, 152, 255)

DARK_HI = (78, 84, 100, 255)
DARK_MID = (52, 56, 68, 255)
DARK_SH = (34, 37, 46, 255)

GOLD_HI = (255, 228, 112, 255)
GOLD_MID = (232, 178, 48, 255)
GOLD_SH = (166, 112, 22, 255)
GOLD_DP = (108, 68, 14, 255)

STEEL_HI = (224, 234, 244, 255)
STEEL_MID = (156, 170, 190, 255)
STEEL_SH = (96, 110, 132, 255)
STEEL_DP = (58, 68, 84, 255)

LEATHER_HI = (182, 120, 72, 255)
LEATHER_MID = (134, 80, 42, 255)
LEATHER_SH = (88, 50, 26, 255)
LEATHER_DP = (54, 30, 16, 255)

STRAW_HI = (255, 226, 118, 255)
STRAW_MID = (232, 182, 62, 255)
STRAW_SH = (176, 126, 32, 255)
STRAW_DP = (122, 80, 18, 255)

RED_HI = (244, 86, 78, 255)
RED_MID = (196, 44, 44, 255)
RED_SH = (134, 24, 28, 255)
RED_DP = (84, 14, 18, 255)

NAVY_HI = (78, 122, 200, 255)
NAVY_MID = (38, 70, 136, 255)
NAVY_SH = (22, 40, 84, 255)
NAVY_DP = (14, 24, 52, 255)

BEANIE_HI = (146, 162, 186, 255)
BEANIE_MID = (98, 114, 138, 255)
BEANIE_SH = (62, 74, 96, 255)

OLIVE_HI = (146, 132, 92, 255)
OLIVE_MID = (104, 92, 60, 255)
OLIVE_SH = (66, 56, 36, 255)

FUR_HI = (246, 240, 228, 255)
FUR_MID = (206, 194, 172, 255)
FUR_SH = (152, 136, 114, 255)

SCAR_HI = (194, 72, 78, 255)
SCAR_DK = (122, 34, 42, 255)
SMOKE_HI = (232, 238, 246, 255)
SMOKE_MID = (182, 192, 208, 255)
EMBER = (255, 136, 44, 255)
GLASS_HI = (176, 232, 255, 255)
GLASS_MID = (70, 140, 198, 255)
GLASS_SH = (34, 78, 126, 255)
MOUTH_IN = (156, 68, 62, 255)

# Authentic 92a1533 placement offsets into 128x128 after Scale2x -> 102x102 (feet y=99 -> 118; right facial edges x=73)
BODY_SHIFTS = {
    "slim": (15, 19),
    "medium": (13, 19),
    "heavy": (13, 19),
}

# Only the 12 isolated shorts-color smudge pixels outside forearms/wrists (in original 64x64 coords)
STRAY_DARK_FIXES = {
    "slim": {
        (22, 38): (0, 0, 0, 0),
        (22, 39): (0, 0, 0, 0),
        (22, 40): (0, 0, 0, 0),
    },
    "medium": {
        (25, 32): (0, 0, 0, 0),
        (22, 35): (0, 0, 0, 0),
        (22, 36): (0, 0, 0, 0),
        (22, 37): (0, 0, 0, 0),
        (22, 38): (0, 0, 0, 0),
        (22, 39): (0, 0, 0, 0),
    },
    "heavy": {
        (18, 34): (0, 0, 0, 0),
        (24, 36): (0, 0, 0, 0),
        (42, 37): (*SKIN_RAMP[3], 255),
    },
}


def rgba(rgb):
    return (rgb[0], rgb[1], rgb[2], 255)


def scale2x(im_rgba):
    """EPX / Scale2x binary-alpha upscaler: smooths diagonal pixel stairs without blurring or inventing colors."""
    w, h = im_rgba.size
    src = im_rgba.load()
    out = Image.new("RGBA", (w * 2, h * 2), (0, 0, 0, 0))
    dst = out.load()

    def px(x, y):
        x = max(0, min(w - 1, x))
        y = max(0, min(h - 1, y))
        c = src[x, y]
        return (0, 0, 0, 0) if c[3] < 128 else (c[0], c[1], c[2], 255)

    for y in range(h):
        for x in range(w):
            P = px(x, y)
            B = px(x, y - 1)
            D = px(x - 1, y)
            F = px(x + 1, y)
            H = px(x, y + 1)
            E0 = E1 = E2 = E3 = P
            if B != H and D != F:
                if D == B:
                    E0 = D
                if B == F:
                    E1 = F
                if D == H:
                    E2 = D
                if H == F:
                    E3 = F
            dst[2 * x, 2 * y] = E0
            dst[2 * x + 1, 2 * y] = E1
            dst[2 * x, 2 * y + 1] = E2
            dst[2 * x + 1, 2 * y + 1] = E3
    return out


def downscale_exact_palette(im_2x, target_w, target_h=None, threshold=0.44):
    """Mode-weighted binary-alpha downscaler keeping 100% exact source palette tones with zero color bleed."""
    if target_h is None:
        target_h = target_w
    sw, sh = im_2x.size
    sp = im_2x.load()
    out = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    dp = out.load()
    for ty in range(target_h):
        y0 = int(ty * sh / target_h)
        y1 = min(sh, max(y0 + 1, int((ty + 1) * sh / target_h)))
        for tx in range(target_w):
            x0 = int(tx * sw / target_w)
            x1 = min(sw, max(x0 + 1, int((tx + 1) * sw / target_w)))
            counts = {}
            op = tot = 0
            for sy in range(y0, y1):
                for sx in range(x0, x1):
                    c = sp[sx, sy]
                    tot += 1
                    if c[3] >= 128:
                        op += 1
                        key = (c[0], c[1], c[2], 255)
                        counts[key] = counts.get(key, 0) + 1
            if op / max(1, tot) >= threshold and counts:
                dp[tx, ty] = max(counts.items(), key=lambda kv: kv[1])[0]
    return out


def upscale_80_to_128(im_80, threshold=0.44):
    return downscale_exact_palette(scale2x(im_80), CELL, CELL, threshold=threshold)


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


def crop_cell(sheet, col, row=0, size=None):
    sz = CELL if size is None else size
    return sheet.crop((col * sz, row * sz, (col + 1) * sz, (row + 1) * sz))


def make_ramp_map(src_ramp, dst_ramp):
    return {src: dst for src, dst in zip(src_ramp, dst_ramp)}


def apply_layer_with_swap(dst_im, layer_im, dx=0, dy=0, swap_map=None, clip_top_y=None, behind_max_x=None):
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
            if behind_max_x is not None and tx <= behind_max_x and dp[tx, ty][3] > 0:
                continue
            if swap_map and (r, g, b) in swap_map:
                nr, ng, nb = swap_map[(r, g, b)]
                dp[tx, ty] = (nr, ng, nb, 255)
            else:
                dp[tx, ty] = (r, g, b, 255)


def row_span_from_mask(mask):
    spans = {}
    for x, y in mask:
        if y not in spans:
            spans[y] = [x, x]
        else:
            spans[y][0] = min(spans[y][0], x)
            spans[y][1] = max(spans[y][1], x)
    return {y: (v[0], v[1]) for y, v in spans.items()}


def get_nearest_span(spans, y, fallback):
    if y in spans:
        return spans[y]
    if not spans:
        return fallback
    nearest = min(spans.keys(), key=lambda k: abs(k - y))
    return spans[nearest]


# ---------------------------------------------------------------------------
# 1. Authentic 92a1533 Organic Bodies upscaled cleanly via Scale2x -> 128x128
# ---------------------------------------------------------------------------
def _snap_body_color(rgb, allowed_rgbs):
    if rgb in allowed_rgbs:
        return rgb
    return min(allowed_rgbs, key=lambda c: (rgb[0] - c[0]) ** 2 + (rgb[1] - c[1]) ** 2 + (rgb[2] - c[2]) ** 2)


def build_bodies_and_segment():
    src_sheet = Image.open(SRC_DIR / "custom_bodies_v12.png").convert("RGBA")
    skin_rgb_to_idx = {c: i for i, c in enumerate(SKIN_RAMP)}
    dark_set = {DARK_HI[:3], DARK_MID[:3], DARK_SH[:3]}
    allowed_rgbs = set(SKIN_RAMP) | dark_set | {INK[:3], WHITE_HI[:3]}

    sheet_bodies = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    body_imgs = {}
    body_anchors = {}
    body_parts = {}
    body_tone_maps = {}

    # Pure 1:1 native pixel placement of 128x72 into 128x128 (feet at y=118, zero resampling/mixels!)
    head_bounds_cfg = {
        "slim":   (55, 66),
        "medium": (55, 66),
        "heavy":  (53, 64),
    }
    anatomy_cfg = {
        "slim":   {"shoulderY": 67, "armpitY": 76, "waistY": 85, "shortsBotY": 96, "ankleY": 113, "botY": 118},
        "medium": {"shoulderY": 67, "armpitY": 76, "waistY": 85, "shortsBotY": 96, "ankleY": 113, "botY": 118},
        "heavy":  {"shoulderY": 65, "armpitY": 77, "waistY": 85, "shortsBotY": 98, "ankleY": 113, "botY": 118},
    }

    for bi, key in enumerate(BODY_KEYS):
        c128 = transform_v12_slice_to_128(src_sheet, bi)
        dp_src = c128.load()
        canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        dp = canvas.load()
        for y in range(CELL):
            for x in range(CELL):
                c = dp_src[x, y]
                if c[3] < 128:
                    continue
                r, g, b = c[0], c[1], c[2]
                if r > 205 and g > 205 and b > 205:
                    rgb = WHITE_HI[:3]
                elif max(r, g, b) < 42:
                    rgb = INK[:3]
                elif abs(r - g) < 16 and abs(g - b) < 16 and r < 115:
                    rgb = _snap_body_color((r, g, b), dark_set | {INK[:3]})
                else:
                    rgb = _snap_body_color((r, g, b), set(SKIN_RAMP))
                dp[x, y] = (rgb[0], rgb[1], rgb[2], 255)

        hy0, chin_y = head_bounds_cfg[key]
        head_rows = [
            (y, [x for x in range(CELL) if dp[x, y][3] > 0])
            for y in range(hy0, chin_y + 1)
        ]
        head_rows = [(y, xs) for y, xs in head_rows if xs]
        hx0 = min(min(xs) for _, xs in head_rows)
        hx1 = max(max(xs) for _, xs in head_rows)

        # Record read-only anatomical lighting tone map (0=lit .. 3=deep shadow) before clothing
        tone_map = {}
        for y in range(CELL):
            for x in range(CELL):
                r, g, b, a = dp[x, y]
                if a == 0:
                    continue
                rgb = (r, g, b)
                if rgb in skin_rgb_to_idx:
                    tone_map[(x, y)] = skin_rgb_to_idx[rgb]
                elif rgb == INK[:3]:
                    tone_map[(x, y)] = 3
                elif rgb == DARK_HI[:3]:
                    tone_map[(x, y)] = 0
                elif rgb == DARK_MID[:3]:
                    tone_map[(x, y)] = 1
                else:
                    tone_map[(x, y)] = 2
        body_tone_maps[key] = tone_map

        # Read-only semantic segmentation (NEVER mutates canvas pixels!)
        parts = segment_mugen_body(canvas, key, anatomy_cfg[key], dark_set)
        body_imgs[key] = canvas
        body_parts[key] = parts

        wy = anatomy_cfg[key]["waistY"]
        sbot = anatomy_cfg[key]["shortsBotY"]
        sy_top = anatomy_cfg[key]["shoulderY"]
        waist_xs = sorted(x for x, y in parts["shorts"] if y in (wy, wy + 1, wy + 2))
        wx0, wx1 = (waist_xs[0], waist_xs[-1]) if waist_xs else (56, 70)
        torso_chest = sorted(x for x, y in parts["torso"] if y == sy_top + 4)
        chest_cx = ((torso_chest[0] + torso_chest[-1]) // 2) if torso_chest else (wx0 + wx1) // 2

        fh_pts = [(x, y) for x, y in parts["far_hand"] if dp[x, y][:3] in skin_rgb_to_idx] or list(parts["far_hand"])
        nh_pts = [(x, y) for x, y in parts["near_hand"] if dp[x, y][:3] in skin_rgb_to_idx] or list(parts["near_hand"])
        rh_x = round(sum(x for x, _ in fh_pts) / max(1, len(fh_pts)))
        rh_y = round(sum(y for _, y in fh_pts) / max(1, len(fh_pts)))
        lh_x = round(sum(x for x, _ in nh_pts) / max(1, len(nh_pts)))
        lh_y = round(sum(y for _, y in nh_pts) / max(1, len(nh_pts)))
        ff_pts = list(parts["far_foot"])
        ff_x = round(sum(x for x, _ in ff_pts) / len(ff_pts)) if ff_pts else wx1

        anc = {
            "key": key,
            "topY": hy0,
            "bottomY": anatomy_cfg[key]["botY"],
            "headBox": [hx0, hy0, hx1, chin_y],
            "headCenter": [(hx0 + hx1) // 2, (hy0 + chin_y) // 2],
            "faceCenterX": (hx0 + hx1) // 2,
            "eyeY": hy0 + 5,
            "mouthY": hy0 + 8,
            "chinY": chin_y,
            "neckY": chin_y + 1,
            "shoulderY": sy_top,
            "chestY": sy_top + 4,
            "chestCenterX": chest_cx,
            "waistY": wy,
            "waistSpan": [wx0, wx1],
            "shortsBotY": sbot,
            "ankleY": anatomy_cfg[key]["ankleY"],
            "rightHand": [rh_x, rh_y],
            "leftHand": [lh_x, lh_y],
            "frontFoot": [ff_x, anatomy_cfg[key]["botY"]],
        }
        body_anchors[key] = anc
        sheet_bodies.paste(canvas, (bi * CELL, 0), canvas)
        print(
            f"Body {key}: head={anc['headBox']}, shY={sy_top}, wy={wy} {anc['waistSpan']}, "
            f"handR={anc['rightHand']}, footF={anc['frontFoot']}, "
            f"torso={len(parts['torso'])}, nearArm={len(parts['near_arm'])}, "
            f"farArm={len(parts['far_arm'])}, farHand={len(parts['far_hand'])}"
        )

    return sheet_bodies, body_imgs, body_anchors, body_parts, body_tone_maps


def transform_v12_slice_to_128(im_72, bi):
    """Places a 128x72 3-body variation sheet slice (bi=0,1,2) at exact 1:1 native pixels into 128x128 (feet at y=118)."""
    slices = [(0, 42, 44), (42, 84, 2), (84, 128, -41)]
    sx0, sx1, ox = slices[bi]
    sub = im_72.crop((sx0, 0, sx1, 72))
    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    canvas.paste(sub, (sx0 + ox, 47), sub)
    return canvas


def build_front_arms_sheet(body_imgs):
    """Extracts each body's raised frontal arm + fist from custom_arms_v12.png at 1:1 into a 3x1 128x128 sheet."""
    sheet = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    arms_src = Image.open(SRC_DIR / "custom_arms_v12.png").convert("RGBA")
    for bi in range(3):
        c128 = transform_v12_slice_to_128(arms_src, bi)
        px = c128.load()
        for y in range(CELL):
            for x in range(66):  # Frontal arm sits on x < 66 at 1:1; far fist is on x > 71
                r, g, b, a = px[x, y]
                if a < 128:
                    continue
                col = INK if max(r, g, b) < 42 else rgba(_snap_body_color((r, g, b), set(SKIN_RAMP)))
                sheet.putpixel((bi * CELL + x, y), col)
    print("Saved in-memory front_arms layer from custom_arms_v12.png (3x1 128x128 1:1)")
    return sheet


def build_heads_sheet(body_imgs, body_anchors):
    """Extracts each body's baked head+face (for Careca / hair_none) at 1:1 into a 3x1 128x128 sheet."""
    sheet = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    chin_override = {"slim": 66, "medium": 66, "heavy": 65}
    for bi, key in enumerate(BODY_KEYS):
        hx0, hy0, hx1, _ = body_anchors[key]["headBox"]
        chin_y = chin_override[key]
        bpx = body_imgs[key].load()
        for y in range(hy0, chin_y + 1):
            for x in range(hx0, hx1 + 1):
                if bpx[x, y][3] >= 128:
                    sheet.putpixel((bi * CELL + x, y), bpx[x, y])
    print("Saved in-memory heads layer (3x1 128x128 1:1)")
    return sheet


def build_hands_sheet():
    """Extracts both bare fists (near fist + far fist) from custom_arms_v12.png at 1:1 into a 3x1 128x128 sheet."""
    sheet = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    arms_src = Image.open(SRC_DIR / "custom_arms_v12.png").convert("RGBA")
    near_x0 = [54, 53, 50]
    near_y1 = [78, 78, 80]
    far_x0 = [72, 72, 74]
    for bi in range(3):
        c128 = transform_v12_slice_to_128(arms_src, bi)
        px = c128.load()
        for y in range(CELL):
            for x in range(CELL):
                r, g, b, a = px[x, y]
                if a < 128:
                    continue
                is_near = (near_x0[bi] <= x <= 65 and 66 <= y <= near_y1[bi])
                is_far = (x >= far_x0[bi])
                if not (is_near or is_far):
                    continue
                col = INK if max(r, g, b) < 42 else rgba(_snap_body_color((r, g, b), set(SKIN_RAMP)))
                sheet.putpixel((bi * CELL + x, y), col)
    print("Saved in-memory hands layer from custom_arms_v12.png (3x1 128x128 1:1)")
    return sheet


def segment_mugen_body(canvas, key, cfg, dark_set):
    """Read-only anatomical mask extraction using real armpit gaps & shorts mass in 128x128."""
    px = canvas.load()
    sy = cfg["shoulderY"]
    ay = cfg["armpitY"]
    wy = cfg["waistY"]
    sbot = cfg["shortsBotY"]
    bot_y = cfg["botY"]

    shorts_cand = {
        (x, y)
        for y in range(wy, sbot + 1)
        for x in range(44, 84)
        if px[x, y][3] > 0 and (px[x, y][:3] in dark_set or px[x, y] == INK)
    }
    seen = set()
    comps = []
    for p0 in shorts_cand:
        if p0 in seen:
            continue
        q = deque([p0])
        seen.add(p0)
        comp = []
        while q:
            cx, cy = q.popleft()
            comp.append((cx, cy))
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                np = (cx + dx, cy + dy)
                if np in shorts_cand and np not in seen:
                    seen.add(np)
                    q.append(np)
        comps.append(comp)
    shorts = set(max(comps, key=len)) if comps else set()
    shorts_rows = row_span_from_mask(shorts)

    wx0, wx1 = shorts_rows.get(wy, shorts_rows.get(wy + 1, (58, 71)))
    wcx = (wx0 + wx1) // 2

    def get_torso_clamps(y):
        if key == "slim":
            if y <= 73:
                return 58, 67
            if y <= 79:
                return 57, 67
            return 57, 68
        if key == "medium":
            if y <= 73:
                return 57, 68
            if y <= 79:
                return 56, 69
            return 56, 69
        # heavy
        if y <= 73:
            return 53, 71
        if y <= 79:
            return 52, 71
        return 52, 71

    def find_gap_split(y):
        xs = [x for x in range(CELL) if px[x, y][3] > 0]
        tl_min, tr_max = get_torso_clamps(y)
        if not xs:
            return tl_min, tr_max
        lx = wcx
        if px[lx, y][3] == 0:
            for d in range(1, 10):
                if lx + d < CELL and px[lx + d, y][3] > 0:
                    lx += d
                    break
                if lx - d >= 0 and px[lx - d, y][3] > 0:
                    lx -= d
                    break
        tl = lx
        while tl > tl_min and px[tl - 1, y][3] > 0:
            tl -= 1
        tr = lx
        while tr < tr_max and px[tr + 1, y][3] > 0:
            if tr >= wcx + 3 and px[tr + 1, y] == INK:
                break
            tr += 1
        return max(tl_min, tl), min(tr_max, tr)

    deltoid_cfg = {
        "slim":   (58, 57, 67, 67),
        "medium": (57, 56, 68, 69),
        "heavy":  (53, 52, 71, 71),
    }
    lsx, lax, rsx, rax = deltoid_cfg[key]

    armpit_l = {}
    armpit_r = {}
    for y in range(ay, wy):
        tl, tr = find_gap_split(y)
        armpit_l[y] = tl
        armpit_r[y] = tr

    torso = set()
    near_arm = set()
    far_arm = set()
    for y in range(sy, wy):
        xs = [x for x in range(CELL) if px[x, y][3] > 0]
        if not xs:
            continue
        tl_min, tr_max = get_torso_clamps(y)
        if y < ay:
            t = (y - sy) / max(1, ay - sy)
            tl_cut = max(tl_min, round(lsx + t * (lax - lsx)))
            tr_cut = min(tr_max, round(rsx + t * (rax - rsx)))
            ink_r = [x for x in xs if wcx + 3 <= x <= tr_max + 2 and px[x, y] == INK]
            if ink_r and y >= sy + 6:
                tr_cut = min(tr_cut, ink_r[0] - 1)
            ink_l = [x for x in xs if tl_min - 2 <= x <= wcx - 3 and px[x, y] == INK]
            if ink_l and y >= sy + 8:
                tl_cut = max(tl_cut, ink_l[-1] + 1)
        else:
            tl_cut = armpit_l.get(y, lax)
            tr_cut = armpit_r.get(y, rax)
        tl_cut = max(tl_min, tl_cut)
        tr_cut = min(tr_max, tr_cut)
        for x in xs:
            if (x, y) in shorts:
                continue
            if tl_cut <= x <= tr_cut:
                torso.add((x, y))
            elif x < tl_cut:
                near_arm.add((x, y))
            else:
                far_arm.add((x, y))

    near_hand = set()
    far_hand = set()
    hand_end_y = min(sbot - 6, wy + 13)
    for y in range(wy, hand_end_y + 1):
        slx, srx = get_nearest_span(shorts_rows, y, (wx0, wx1))
        for x in range(CELL):
            if px[x, y][3] == 0 or (x, y) in shorts:
                continue
            if x < slx:
                near_hand.add((x, y))
            elif x > srx:
                far_hand.add((x, y))

    if len(far_hand) < 10 and far_arm:
        fa_ys = sorted({y for _, y in far_arm})
        cut_y = fa_ys[-min(6, len(fa_ys))]
        far_hand |= {(x, y) for x, y in far_arm if y >= cut_y}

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
            if y <= wy + 8:
                hips.add((x, y))
            elif y >= bot_y - 4:
                if x < wcx:
                    near_foot.add((x, y))
                else:
                    far_foot.add((x, y))
            else:
                if x < wcx:
                    near_leg.add((x, y))
                else:
                    far_leg.add((x, y))

    return {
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


# ---------------------------------------------------------------------------
# 2. Shared 3/4-Right Facial Safe Mask + Native 128x128 Eyes, Beards, Accessories
# ---------------------------------------------------------------------------
def compute_face_safe_mask(body_imgs, head_offsets):
    """Exact intersection of strict interior head pixels across all 3 bodies (shifted into medium 128x128 frame)."""
    safe = None
    for key in BODY_KEYS:
        im = body_imgs[key]
        px = im.load()
        hdx, hdy = head_offsets[key]
        cur = set()
        for y in range(30, 46):  # medium head y=30..45
            for x in range(59, 73):  # keep viewer-left ear & right edge rim clear
                bx, by = x + hdx, y + hdy
                if 0 <= bx < CELL and 0 <= by < CELL and px[bx, by][3] > 0:
                    if bx > 0 and px[bx - 1, by][3] > 0 and bx < CELL - 1 and px[bx + 1, by][3] > 0:
                        cur.add((x, y))
        safe = cur if safe is None else (safe & cur)
    return safe


def build_eyes_sheet(face_safe_mask):
    """
    8x1 sheet of crisp Jump Ultimate Stars / One Piece 3/4-right faces in 128x128:
      - 1px skin gap between brow (y=36) and eye (y=38..39) so eyes never merge into a dark blob
      - compact 2px-tall eyes: 1px WHITE_HI sclera + 1px pupil/iris (near 3x2, far 2x2)
      - clean 3/4 nose shadow (x=67, y=41) and expressive smirk/grin (y=42..43)
    """
    sheet = Image.new("RGBA", (CELL * 8, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def put(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    def draw_row(idx, y, x0, cols):
        for i, c in enumerate(cols):
            if c is not None:
                put(idx, x0 + i, y, c)

    iris_hi = rgba(PRIMARY_RAMP[0])
    iris_mid = rgba(PRIMARY_RAMP[1])
    iris_dk = rgba(PRIMARY_RAMP[2])
    mouth_dk = rgba(SKIN_RAMP[3])
    nose_sh = rgba(SKIN_RAMP[2])

    for idx in range(8):
        # Subtle 3/4 nose shadow
        put(idx, 67, 41, nose_sh)

        if idx == 0:  # Determinado (Luffy/Ace style: sleek angled brow + crisp 2px sclera/iris + smirk)
            draw_row(idx, 36, 62, [INK, INK, INK])
            draw_row(idx, 36, 68, [INK, INK])
            draw_row(idx, 38, 62, [INK, INK, INK])
            draw_row(idx, 39, 62, [WHITE_HI, iris_dk, INK])
            draw_row(idx, 38, 68, [INK, INK])
            draw_row(idx, 39, 68, [WHITE_HI, INK])
            draw_row(idx, 42, 66, [mouth_dk, mouth_dk, mouth_dk])
            put(idx, 69, 41, mouth_dk)

        elif idx == 1:  # Feroz (Zoro style: sharp V-brows, fierce narrowed scar eye + keen far eye)
            put(idx, 61, 35, INK); draw_row(idx, 36, 62, [INK, INK, None])
            draw_row(idx, 36, 68, [INK, INK]); put(idx, 70, 35, INK)
            draw_row(idx, 38, 62, [INK, INK, INK])
            draw_row(idx, 39, 62, [WHITE_HI, iris_mid, INK])
            put(idx, 63, 40, nose_sh)
            draw_row(idx, 38, 68, [INK, INK])
            draw_row(idx, 39, 68, [WHITE_HI, INK])
            draw_row(idx, 43, 65, [mouth_dk, mouth_dk, mouth_dk])

        elif idx == 2:  # Falcão (Mihawk style: straight stern brows + glowing ringed iris)
            draw_row(idx, 36, 62, [INK, INK, INK])
            draw_row(idx, 36, 68, [INK, INK])
            draw_row(idx, 38, 62, [INK, iris_hi, INK])
            draw_row(idx, 39, 62, [iris_dk, iris_hi, iris_mid])
            draw_row(idx, 38, 68, [INK, iris_hi])
            draw_row(idx, 39, 68, [iris_hi, INK])
            draw_row(idx, 43, 66, [mouth_dk, mouth_dk])

        elif idx == 3:  # Sorridente (Enel/Kid style: sharp eyes + wide white toothy grin!)
            draw_row(idx, 35, 62, [INK, INK, None])
            draw_row(idx, 36, 68, [INK, INK])
            draw_row(idx, 38, 62, [INK, INK, INK])
            draw_row(idx, 39, 62, [WHITE_HI, iris_dk, INK])
            draw_row(idx, 38, 68, [INK, INK])
            draw_row(idx, 39, 68, [WHITE_HI, INK])
            draw_row(idx, 42, 65, [mouth_dk, WHITE_HI, WHITE_HI, WHITE_HI, mouth_dk])
            draw_row(idx, 43, 66, [mouth_dk, mouth_dk, mouth_dk])

        elif idx == 4:  # Brilhante (Sanji style: cool sharp eyes + calm expression)
            draw_row(idx, 36, 62, [INK, INK, None])
            draw_row(idx, 36, 68, [INK, INK])
            draw_row(idx, 38, 62, [INK, WHITE_HI, INK])
            draw_row(idx, 39, 62, [WHITE_HI, iris_hi, INK])
            draw_row(idx, 38, 68, [INK, INK])
            draw_row(idx, 39, 68, [WHITE_HI, INK])
            draw_row(idx, 42, 66, [mouth_dk, mouth_dk])

        elif idx == 5:  # Malandro (Law/Cool half-lidded eyes + dark under-eye + smirk)
            draw_row(idx, 36, 62, [INK, INK, None])
            draw_row(idx, 36, 68, [INK, INK])
            draw_row(idx, 38, 62, [INK, INK, INK])
            draw_row(idx, 39, 62, [WHITE_HI, INK, iris_mid])
            draw_row(idx, 40, 62, [nose_sh, nose_sh, None])
            draw_row(idx, 38, 68, [INK, INK])
            draw_row(idx, 39, 68, [WHITE_HI, INK])
            draw_row(idx, 42, 65, [mouth_dk, mouth_dk, mouth_dk])

        elif idx == 6:  # Furioso (battle roar! sharp V-brows + wide eyes + open shout)
            put(idx, 61, 35, INK); draw_row(idx, 36, 62, [INK, INK, None])
            draw_row(idx, 36, 68, [INK, INK]); put(idx, 70, 35, INK)
            draw_row(idx, 38, 62, [INK, INK, INK])
            draw_row(idx, 39, 62, [WHITE_HI, iris_dk, INK])
            draw_row(idx, 38, 68, [INK, INK])
            draw_row(idx, 39, 68, [WHITE_HI, INK])
            draw_row(idx, 42, 65, [mouth_dk, WHITE_HI, WHITE_HI, WHITE_HI, mouth_dk])
            draw_row(idx, 43, 65, [mouth_dk, MOUTH_IN, MOUTH_IN, mouth_dk])

        else:  # Sereno (calm arched eyes + gentle smile)
            draw_row(idx, 36, 62, [nose_sh, INK, INK])
            draw_row(idx, 36, 68, [INK, nose_sh])
            put(idx, 62, 39, INK); put(idx, 63, 38, INK); put(idx, 64, 39, INK)
            put(idx, 68, 39, INK); put(idx, 69, 38, INK)
            draw_row(idx, 42, 66, [mouth_dk, mouth_dk, mouth_dk])

    return sheet


def build_beards_sheet():
    """10x1 crisp native 128x128 beards aligned to medium's jaw (mouth x=64..69 y=43, chin y=45, ear x=58)."""
    sheet = Image.new("RGBA", (CELL * 10, CELL), (0, 0, 0, 0))
    px = sheet.load()
    fcx, my, cy, ey, hx0 = 66, 42, 45, 38, 59

    def p(idx, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    def pi(idx, x, y):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = INK

    # 0: Por Fazer (stubble)
    for dx in range(-4, 5):
        if (dx + 4) % 2 == 0:
            p(0, fcx + dx, my + 1, 2)
        else:
            p(0, fcx + dx, my + 2, 3)
    # 1: Bigode Fino
    for dx, t in [(-3, 2), (-2, 1), (-1, 0), (0, 0), (1, 0), (2, 1), (3, 1), (4, 2)]:
        p(1, fcx + dx, my - 1, t)
        if -1 <= dx <= 2:
            p(1, fcx + dx, my - 2, 2 if dx < 0 else 1)
    # 2: Bigode Curvado (Whitebeard/Roger)
    for dx in range(-4, 6):
        t = 0 if 0 <= dx <= 2 else (1 if -2 <= dx <= 4 else 2)
        p(2, fcx + dx, my - 1, t)
        if -2 <= dx <= 3:
            p(2, fcx + dx, my - 2, max(0, t - 1))
    for dx, dy in [(-5, -2), (-6, -3), (-5, -1), (5, -2), (6, -3), (6, -1)]:
        p(2, fcx + dx, my + dy, 1 if dy < -1 else 2)
    # 3: Cavanhaque
    for dy in range(1, 5):
        span = 2 if dy <= 2 else (1 if dy == 3 else 0)
        for dx in range(-span, span + 2):
            p(3, fcx + dx, my + dy, 0 if (dy == 1 and dx >= 1) else (1 if dx >= 0 else 2))
    # 4: Barba no Queixo (jaw strap)
    for dx, dy, t in [
        (-6, -4, 3), (-5, -3, 2), (-5, -2, 2), (-4, -1, 2), (-4, 0, 2),
        (-3, 1, 2), (-2, 1, 1), (-1, 1, 1), (0, 1, 0), (1, 1, 0), (2, 1, 1),
        (3, 1, 1), (4, 0, 2), (4, -1, 2), (5, -2, 2), (5, -3, 3),
        (-2, 2, 2), (-1, 2, 2), (0, 2, 1), (1, 2, 1), (2, 2, 2),
    ]:
        p(4, fcx + dx, my + dy, t)
    # 5: Barba Pirata (compact layered + dark tip hugging chin)
    for dx in range(-3, 5):
        p(5, fcx + dx, my - 1, 0 if 0 <= dx <= 2 else 1)
    for dx in (-4, -3, 4):
        p(5, fcx + dx, my, 2 if dx < 0 else 1)
    for dy in range(1, 5):
        span = 4 if dy <= 2 else (3 if dy == 3 else 2)
        for dx in range(-span, span + 1):
            t = 0 if (dy <= 1 and dx >= 1) else (1 if dx >= -2 else (2 if dy < 4 else 3))
            p(5, fcx + dx, my + dy, t)
    for dx in (-1, 0, 1):
        pi(5, fcx + dx, my + 5)
    # 6: Barba de Marinheiro (neat squared beard)
    for y in (my - 1, my):
        p(6, fcx - 4, y, 2); p(6, fcx + 4, y, 1)
    for dy in range(1, 4):
        for dx in range(-3, 4):
            p(6, fcx + dx, my + dy, 0 if (dy <= 1 and dx >= 0) else (1 if dy <= 2 else 2))
    # 7: Costeletas
    for y in range(ey, my + 2):
        p(7, hx0, y, 3); p(7, hx0 + 1, y, 2); p(7, hx0 + 2, y, 1 if y < my else 2)
    for y in range(my - 2, my + 1):
        p(7, 71, y, 2); p(7, 72, y, 3)
    # 8: Trançada Dupla
    for dx in range(-3, 5):
        p(8, fcx + dx, my - 1, 0 if 0 <= dx <= 2 else 1)
    for dy in range(1, 6):
        p(8, fcx - 2, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx - 1, my + dy, 2 if dy % 2 == 0 else 3)
        p(8, fcx + 2, my + dy, 0 if dy % 2 == 1 else 1)
        p(8, fcx + 3, my + dy, 2 if dy % 2 == 0 else 3)
    # 9: Barba Real
    for dx in range(-3, 5):
        p(9, fcx + dx, my - 1, 0 if 0 <= dx <= 2 else 1)
    for dy in range(1, 6):
        hw = 4 if dy <= 2 else (3 if dy <= 4 else 1)
        for dx in range(-hw, hw + 1):
            t = 0 if (dy <= 2 and dx >= 1) else (1 if dy <= 3 and dx >= -2 else (2 if dy <= 4 else 3))
            p(9, fcx + dx, my + dy, t)
    return sheet


def build_accessories_sheet():
    """12x3 crisp native 128x128 accessories with per-body variations (row 0=slim, 1=medium, 2=heavy)."""
    sheet = Image.new("RGBA", (CELL * 12, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    # Exact measured face coordinates per body (from sheet_heads.png)
    # slim/medium: near eye x=64..65 y=61, far eye x=68..69 y=61, nose x=66..68 y=62..63, mouth x=66..68 y=64, ear x=59
    # heavy:       near eye x=66..67 y=60, far eye x=70..71 y=60, nose x=68..70 y=61..62, mouth x=68..70 y=63, ear x=61
    body_face_cfg = [
        {"bi": 0, "nx": 64, "fx": 68, "ey": 61, "my": 64, "ear_x": 59, "hy0": 55, "hy1": 66},
        {"bi": 1, "nx": 64, "fx": 68, "ey": 61, "my": 64, "ear_x": 59, "hy0": 55, "hy1": 66},
        {"bi": 2, "nx": 66, "fx": 70, "ey": 60, "my": 63, "ear_x": 61, "hy0": 53, "hy1": 65},
    ]

    for cfg in body_face_cfg:
        bi = cfg["bi"]
        nx, fx, ey, my, ear_x, hy0, hy1 = (
            cfg["nx"], cfg["fx"], cfg["ey"], cfg["my"], cfg["ear_x"], cfg["hy0"], cfg["hy1"]
        )

        def p(idx, x, y, col, row=bi):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[idx * CELL + x, row * CELL + y] = col

        # 0: Cicatriz Bochecha (Luffy-style under near eye)
        for x in range(nx - 2, nx + 2):
            p(0, x, ey + 2, SCAR_HI)
        p(0, nx - 1, ey + 3, SCAR_DK); p(0, nx + 1, ey + 3, SCAR_DK)

        # 1: Cicatriz Vertical no Olho (Zoro-style across near eye)
        for dy in range(-3, 4):
            p(1, nx, ey + dy, SCAR_HI if dy % 2 == 0 else SCAR_DK)

        # 2: Tapa-Olho (over near eye + strap to ear and forehead)
        for x in range(ear_x, nx - 1):
            p(2, x, ey, INK)
        for x in range(nx + 2, fx + 2):
            p(2, x, ey - 1 if x >= fx else ey, INK)
        for y in range(ey - 1, ey + 2):
            for x in range(nx - 1, nx + 2):
                p(2, x, y, DARK_HI if (y == ey - 1 and x == nx - 1) else (DARK_MID if y == ey else DARK_SH))

        # 3: Óculos Redondos (near lens nx-2..nx+1, far lens fx-1..fx+2)
        for x in range(ear_x + 1, nx - 2):
            p(3, x, ey, GOLD_MID)
        p(3, nx + 2, ey, GOLD_MID)
        for lx in (nx - 2, fx - 1):
            for y in range(ey - 1, ey + 2):
                for x in range(lx, lx + 4):
                    if y == ey - 1 or x == lx + 3:
                        p(3, x, y, GOLD_HI if y == ey - 1 else GOLD_SH)
                    else:
                        p(3, x, y, GLASS_HI if y == ey else GLASS_MID)

        # 4: Brinco de Argola (at ear)
        p(4, ear_x, ey + 1, GOLD_HI); p(4, ear_x - 1, ey + 2, GOLD_MID)
        p(4, ear_x - 1, ey + 3, GOLD_MID); p(4, ear_x, ey + 4, GOLD_SH)

        # 5: Curativo no Nariz (across nose bridge)
        for x in range(nx + 1, fx + 1):
            p(5, x, ey + 1, WHITE_HI if x % 2 == 0 else WHITE_MID)
            p(5, x, ey + 2, WHITE_MID)

        # 6: Óculos Escuros de Almirante
        for x in range(ear_x + 1, nx - 2):
            p(6, x, ey, INK)
        p(6, nx + 2, ey, INK)
        for lx in (nx - 2, fx - 1):
            for y in range(ey - 1, ey + 2):
                for x in range(lx, lx + 4):
                    col = STEEL_HI if (y == ey - 1 and x <= lx + 1) else (DARK_HI if y == ey - 1 else (DARK_MID if y == ey else DARK_SH))
                    p(6, x, y, col)

        # 7: Óculos de Atirador (forehead)
        for x in range(ear_x, fx + 2):
            p(7, x, hy0 + 4, LEATHER_MID if x % 2 else LEATHER_SH)
        for lx in (nx - 3, fx - 2):
            for y in (hy0 + 2, hy0 + 3, hy0 + 4):
                for x in range(lx, lx + 4):
                    if x in (lx, lx + 3) or y == hy0 + 2:
                        p(7, x, y, GOLD_HI if y == hy0 + 2 else GOLD_MID)
                    else:
                        p(7, x, y, GLASS_HI if y == hy0 + 3 else GLASS_MID)

        # 8: Máscara de Bandido (lower face covering nose & mouth)
        for y in range(my - 1, hy1 + 1):
            sl, sr = (nx - 2, fx + 1) if y <= my else (nx - 1, fx + 1)
            for x in range(sl, sr + 1):
                t = 0 if (y == my - 1 and x >= fx - 1) else (1 if x >= nx + 1 else (2 if y <= hy1 - 1 else 3))
                p(8, x, y, rgba(SECONDARY_RAMP[t]))

        # 9: Monóculo Dourado (centered on near eye nx-1..nx+2)
        for y in range(ey - 1, ey + 2):
            for x in range(nx - 1, nx + 3):
                if y == ey - 1 or x == nx + 2:
                    p(9, x, y, GOLD_HI)
                else:
                    p(9, x, y, GLASS_HI if y == ey else GLASS_MID)
        for dy, col in ((2, GOLD_MID), (3, GOLD_SH), (4, GOLD_MID), (5, GOLD_DP)):
            p(9, nx - 2, ey + dy, col)

        # 10: Charuto Clássico (anchored directly at mouth)
        mx = nx + 3
        p(10, mx, my, LEATHER_SH); p(10, mx + 1, my, LEATHER_MID); p(10, mx + 2, my, LEATHER_MID)
        p(10, mx + 3, my, LEATHER_HI); p(10, mx + 4, my, EMBER); p(10, mx + 5, my, EMBER)
        p(10, mx + 6, my - 2, SMOKE_HI); p(10, mx + 7, my - 3, SMOKE_MID); p(10, mx + 8, my - 5, SMOKE_HI)

        # 11: Brincos Triplos (Zoro-style at ear)
        for dy, col in ((1, GOLD_HI), (2, GOLD_MID), (3, GOLD_HI), (4, GOLD_SH)):
            p(11, ear_x, ey + dy, col)
    return sheet


# ---------------------------------------------------------------------------
# 3. Unified Hairs + Beards + Baked Faces (14x6: 3 bodies x front/back)
# ---------------------------------------------------------------------------
def build_hairs_sheet(body_imgs, head_offsets, body_anchors):
    src = Image.open(SRC_DIR / "mugen_hairs_ef8b4eb.png").convert("RGBA")
    sp = src.load()
    sheet = Image.new("RGBA", (CELL * 14, CELL * 6), (0, 0, 0, 0))
    dp = sheet.load()

    # Exact eye + brow clear zone in medium 80x80 (near=39..40, far=43..44, brows=23, eyes=24..25)
    eye_and_brow_clear = {(x, y) for x in (39, 40, 43, 44) for y in (23, 24, 25)}
    gold_rgbs = {GOLD_HI[:3], GOLD_MID[:3], GOLD_SH[:3], GOLD_DP[:3]}
    p0, p1, p2, p3 = rgba(PRIMARY_RAMP[0]), rgba(PRIMARY_RAMP[1]), rgba(PRIMARY_RAMP[2]), rgba(PRIMARY_RAMP[3])
    right_shift_cols = {0, 2, 3, 8, 9, 10, 12}

    def norm_hair_rgba(c):
        rgb = (c[0], c[1], c[2])
        if rgb in gold_rgbs:
            return (c[0], c[1], c[2], 255)
        if rgb == INK[:3] or rgb == OUTLINE[:3]:
            return p3
        return (c[0], c[1], c[2], 255)

    def fill_rect(pts, x0, y0, x1, y1, color_fn, overwrite=False):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if overwrite:
                    pts[(x, y)] = color_fn(x, y)
                else:
                    pts.setdefault((x, y), color_fn(x, y))

    def dread_shade(x, y):
        m = (x + y * 2) % 4
        if x >= 41 and y <= 20:
            return p0 if m < 2 else p1
        if x >= 39:
            return p1 if m < 2 else p2
        return p2 if m < 2 else p3

    # Exact crown union across slim/medium/heavy (top 2 rows + temple roots)
    crown_union = [
        # y=19: [38..44]
        (38, 19, p2), (39, 19, p1), (40, 19, p0), (41, 19, p0), (42, 19, p1), (43, 19, p1), (44, 19, p2),
        # y=20: [37..45]
        (37, 20, p3), (38, 20, p2), (39, 20, p1), (40, 20, p0), (41, 20, p0), (42, 20, p1), (43, 20, p1), (44, 20, p2), (45, 20, p2),
        # right temple transition y=21: (44,21), (45,21)
        (44, 21, p2), (45, 21, p3),
        # left temple root y=21..22
        (36, 21, p3), (37, 21, p2), (36, 22, p3), (37, 22, p2),
    ]

    head_tops = {"slim": 21, "medium": 19, "heavy": 17}

    for col in range(14):
        front_pts = {}
        back_pts = {}
        for y in range(SRC_CELL):
            for x in range(SRC_CELL):
                fc = sp[col * SRC_CELL + x, y]
                bc = sp[col * SRC_CELL + x, SRC_CELL + y]
                ny = y + 2  # medium crown shifted 17 -> 19 in 80x80 frame
                if not (0 <= ny < SRC_CELL):
                    continue
                if fc[3] >= 128:
                    ncol = norm_hair_rgba(fc)
                    if (x, ny) in eye_and_brow_clear:
                        if col in right_shift_cols and x == 44 and ny in (23, 24):
                            front_pts.setdefault((45, ny), ncol)
                    else:
                        front_pts[(x, ny)] = ncol
                if bc[3] >= 128:
                    back_pts[(x, ny)] = norm_hair_rgba(bc)

        # Remove known stray / floating pixels before sculpting
        if col == 3:
            front_pts.pop((36, 28), None)
            back_pts.pop((36, 28), None)
        elif col == 5:
            front_pts.pop((35, 25), None)
            back_pts.pop((35, 25), None)
            front_pts.pop((43, 15), None)
        elif col == 6:
            front_pts.pop((36, 30), None)
            back_pts.pop((36, 30), None)
        elif col == 10:
            front_pts.pop((44, 18), None)
        elif col == 13:
            front_pts.pop((43, 21), None)

        # Full-scalp crown union coverage (all styles except mohawk col=5)
        if col != 5:
            for cx, cy, cc in crown_union:
                front_pts.setdefault((cx, cy), cc)

        # Per-style sculpting & gap/hole closure
        if col == 0:  # Espetado
            front_pts.setdefault((36, 24), p2)
            if (44, 23) in back_pts:
                front_pts.setdefault((45, 23), p2)
        elif col == 1:  # Raspado (crisp buzz hairline, no jagged forehead overhang)
            back_pts.pop((43, 23), None)
            for x in range(39, 43):
                front_pts.setdefault((x, 18), p2 if x in (39, 42) else p1)
            for x in range(37, 45):
                front_pts[(x, 19)] = p2 if x in (37, 44) else (p0 if 40 <= x <= 41 else p1)
            for x in range(36, 46):
                front_pts[(x, 20)] = p3 if x in (36, 45) else (p0 if 40 <= x <= 42 else p1)
                front_pts[(x, 21)] = p3 if x in (36, 45) else (p1 if 39 <= x <= 43 else p2)
            for x in range(39, 45):
                front_pts.pop((x, 22), None)
            front_pts[(45, 22)] = p3
            for y in range(22, 26):
                front_pts.setdefault((35, y), p3)
                front_pts.setdefault((36, y), p2 if y < 25 else p3)
                if y <= 24:
                    front_pts.setdefault((37, y), p2)
        elif col == 2:  # Bagunçado
            front_pts.setdefault((36, 24), p3)
            front_pts.setdefault((45, 22), p2)
            front_pts.setdefault((45, 23), p3)
            front_pts.setdefault((46, 22), p3)
        elif col == 3:  # Franja Lateral
            front_pts.setdefault((42, 18), p1)
            front_pts.setdefault((43, 18), p2)
            front_pts.setdefault((44, 19), p2)
            front_pts.setdefault((45, 20), p2)
            front_pts.setdefault((45, 21), p2)
            front_pts.setdefault((45, 22), p2)
            front_pts.setdefault((36, 25), p3)
            front_pts.setdefault((45, 23), p2)
            front_pts.setdefault((45, 24), p3)
        elif col == 4:  # Topete (close 3px bald forehead hole at 38..40, y=20)
            front_pts[(38, 20)] = p2
            front_pts[(39, 20)] = p2
            front_pts[(40, 20)] = p1
            front_pts.setdefault((37, 21), p2)
            front_pts.setdefault((44, 21), p2)
            front_pts.setdefault((45, 20), p2)
            front_pts.setdefault((45, 21), p3)
            front_pts.setdefault((44, 20), p2)
        elif col == 5:  # Moicano (clean crest + shaved left temple 38..39, y=20..22)
            front_pts.setdefault((42, 15), p1)
            for x in range(36, 45):
                front_pts[(x, 19)] = p3 if x in (36, 44) else (p0 if 40 <= x <= 42 else p1)
            for x in range(40, 45):
                front_pts[(x, 20)] = p2 if x == 44 else (p0 if x <= 42 else p1)
            front_pts.setdefault((41, 21), p1)
            front_pts.setdefault((42, 21), p1)
            front_pts.setdefault((43, 21), p2)
            for y in range(20, 25):
                back_pts[(35, y)] = p3
                back_pts[(36, y)] = p2 if y < 23 else p3
            # Keep left temple cleanly shaved
            for y in (20, 21, 22):
                for x in (38, 39):
                    front_pts.pop((x, y), None)
        elif col == 6:  # Dreadlocks (full crown + zero left-side air-gap!)
            fill_rect(front_pts, 34, 17, 41, 17, dread_shade)
            fill_rect(front_pts, 33, 18, 43, 18, dread_shade)
            fill_rect(front_pts, 33, 19, 44, 19, dread_shade)
            fill_rect(front_pts, 32, 20, 45, 20, dread_shade)
            fill_rect(front_pts, 31, 21, 45, 21, dread_shade)
            front_pts[(45, 22)] = p3
            # Close left temple root over ear
            for y in (21, 22, 23):
                front_pts[(36, y)] = dread_shade(36, y)
                front_pts[(37, y)] = dread_shade(37, y)
            # Fill solid shaded back dread mass behind left ear/jaw/neck so zero gap shows
            fill_rect(back_pts, 34, 23, 37, 29, lambda x, y: p3 if (x + y) % 2 else p2)
        elif col == 7:  # Black Power
            front_pts.setdefault((45, 22), p2)
        elif col == 8:  # Médio em Camadas
            front_pts.setdefault((45, 23), p2)
            front_pts.setdefault((45, 24), p3)
            fill_rect(back_pts, 35, 25, 37, 28, lambda x, y: p3 if y >= 27 else p2)
        elif col == 9:  # Longo Solto
            front_pts.setdefault((36, 24), p2)
            front_pts.setdefault((45, 23), p2)
            front_pts.setdefault((45, 24), p3)
            # Continuous back sheet behind head & neck (gently tapered at bottom)
            fill_rect(back_pts, 34, 21, 45, 31, lambda x, y: p3 if (y >= 30 or x <= 35 or x >= 44) else p2)
            fill_rect(back_pts, 35, 32, 44, 33, lambda x, y: p3 if (x + y) % 2 else p2)
        elif col == 10:  # Rabo de Cavalo
            for x in range(34, 44):
                front_pts.setdefault((x, 18), p2 if x in (34, 35, 43) else (p0 if 38 <= x <= 40 else p1))
            front_pts.setdefault((44, 19), p2)
            front_pts.setdefault((45, 20), p2)
            front_pts.setdefault((45, 21), p2)
            front_pts.setdefault((45, 22), p3)
            front_pts.setdefault((45, 23), p2)
            front_pts.setdefault((45, 24), p3)
            # Close ponytail-tie root hole solidly
            front_pts[(34, 20)] = p2
            front_pts[(35, 20)] = p1
            front_pts[(34, 21)] = p2
            front_pts[(35, 21)] = p2
            front_pts[(34, 23)] = p2
            back_pts.setdefault((35, 22), p3)
            back_pts.setdefault((35, 23), p3)
        elif col == 11:  # Coque Samurai
            for x in range(38, 44):
                front_pts.setdefault((x, 18), p2 if x in (38, 43) else (p0 if 40 <= x <= 41 else p1))
            for x in range(37, 45):
                front_pts[(x, 19)] = p2 if x in (37, 44) else (p0 if 40 <= x <= 41 else p1)
            for x in range(36, 46):
                front_pts[(x, 20)] = p3 if x in (36, 45) else (p0 if 40 <= x <= 42 else p1)
                front_pts[(x, 21)] = p3 if x in (36, 45) else (p1 if 39 <= x <= 43 else p2)
            front_pts[(45, 22)] = p3
            for y in (22, 23, 24, 25):
                front_pts.setdefault((36, y), p3)
                if y <= 23:
                    front_pts.setdefault((37, y), p2)
        elif col == 12:  # Longo Ondulado
            for x in range(38, 42):
                front_pts.setdefault((x, 17), p2 if x == 38 else p1)
            front_pts.setdefault((44, 19), p2)
            front_pts.setdefault((45, 20), p2)
            front_pts.setdefault((45, 21), p2)
            front_pts.setdefault((45, 23), p2)
            front_pts.setdefault((45, 24), p3)
            fill_rect(back_pts, 34, 22, 45, 31, lambda x, y: p3 if (y >= 30 or x <= 35 or x >= 44) else p2)
            fill_rect(back_pts, 35, 32, 44, 33, lambda x, y: p3 if (x + y) % 2 else p2)
        elif col == 13:  # Tranças Duplas
            for x in range(36, 44):
                front_pts.setdefault((x, 18), p2 if x in (36, 43) else (p0 if 39 <= x <= 40 else p1))
            for x in range(35, 45):
                front_pts[(x, 19)] = p2 if x in (35, 44) else (p0 if 39 <= x <= 41 else p1)
            for x in range(35, 46):
                front_pts[(x, 20)] = p3 if x in (35, 45) else (p0 if 38 <= x <= 41 else p1)
            for x in range(34, 46):
                front_pts[(x, 21)] = p3 if x in (34, 45) else (p1 if 37 <= x <= 42 else p2)
            front_pts[(45, 22)] = p3
            front_pts.setdefault((36, 24), p2)
            # Continuous right back braid rooted behind crown
            fill_rect(back_pts, 42, 21, 45, 34, lambda x, y: p3 if (x in (42, 45) or y % 2 == 1) else p2)

        # Final safety guard in 80x80 space before upscaling
        for pt in list(front_pts.keys()):
            if pt in eye_and_brow_clear:
                front_pts.pop(pt)

        # Upscale cleaned 80x80 front & back hair to native 128x128 via Scale2x (exact palette, zero blur)
        f80 = Image.new("RGBA", (SRC_CELL, SRC_CELL), (0, 0, 0, 0))
        b80 = Image.new("RGBA", (SRC_CELL, SRC_CELL), (0, 0, 0, 0))
        f80p, b80p = f80.load(), b80.load()
        for (x, y), c in front_pts.items():
            if 0 <= x < SRC_CELL and 0 <= y < SRC_CELL:
                f80p[x, y] = c
        for (x, y), c in back_pts.items():
            if 0 <= x < SRC_CELL and 0 <= y < SRC_CELL:
                b80p[x, y] = c

        fp80, bp80 = f80.load(), b80.load()

        # Place 80x80 hair at 1:1 native pixels onto medium's 1:1 skull (x=57..68, y=55..66)
        f_pts = {}
        b_pts = {}
        for y in range(SRC_CELL):
            for x in range(SRC_CELL):
                tx, ty = x + 22, y + 39
                if not (0 <= tx < CELL and 0 <= ty < CELL):
                    continue
                if fp80[x, y][3] >= 128:
                    f_pts[(tx, ty)] = fp80[x, y]
                if bp80[x, y][3] >= 128:
                    b_pts[(tx, ty)] = bp80[x, y]

        # Exact 1:1 eye + brow clear zone in medium frame
        eye_and_brow_clear_128 = (
            {(x, y) for x in range(61, 63) for y in range(59, 62)}
            | {(x, y) for x in range(65, 67) for y in range(59, 62)}
        )
        for pt in list(f_pts.keys()):
            if pt in eye_and_brow_clear_128:
                f_pts.pop(pt)

        # Cover 100% of top crown rows + 1px above scalp outline on ALL 3 1:1 bodies
        head_tops_128 = {"slim": 55, "medium": 55, "heavy": 53}
        if col != 5:
            for bk in BODY_KEYS:
                bpx = body_imgs[bk].load()
                hdx, hdy = head_offsets[bk]
                top_y = head_tops_128[bk]
                for by in range(top_y - 1, top_y + 3):
                    for bx in range(50, 74):
                        has_head = bpx[bx, by][3] >= 128 or (by == top_y - 1 and bpx[bx, by + 1][3] >= 128)
                        if has_head:
                            mx, my = bx - hdx, by - hdy
                            if (mx, my) not in eye_and_brow_clear_128 and (mx, my) not in f_pts:
                                tone = p0 if (62 <= mx <= 66 and my <= 57) else (p1 if 59 <= mx <= 69 else (p2 if mx > 56 else p3))
                                f_pts[(mx, my)] = tone

        # Keep single largest 8-connected component (front | back) so downscaling leaves zero stray specks
        union_pts = set(f_pts.keys()) | set(b_pts.keys())
        if not union_pts:
            raise AssertionError(f"hair_{col} is empty!")
        seen = set()
        comps = []
        for p0_pt in union_pts:
            if p0_pt in seen:
                continue
            q = deque([p0_pt])
            seen.add(p0_pt)
            comp = set()
            while q:
                cx, cy = q.popleft()
                comp.add((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nb = (cx + dx, cy + dy)
                        if nb in union_pts and nb not in seen:
                            seen.add(nb)
                            q.append(nb)
            comps.append(comp)
        main_comp = max(comps, key=len)
        f_pts = {k: v for k, v in f_pts.items() if k in main_comp}
        b_pts = {k: v for k, v in b_pts.items() if k in main_comp}

        # Hard Assertions directly on final 128x128 hair
        if col != 5:
            for bk in BODY_KEYS:
                bpx = body_imgs[bk].load()
                hdx, hdy = head_offsets[bk]
                top_y = head_tops_128[bk]
                for by in range(top_y, top_y + 3):
                    for bx in range(50, 74):
                        if bpx[bx, by][3] >= 128:
                            mx, my = bx - hdx, by - hdy
                            if (mx, my) not in eye_and_brow_clear_128 and (mx, my) not in f_pts:
                                raise AssertionError(f"hair_{col} leaves bald crown pixel on {bk} at ({bx},{by}) [m=({mx},{my})]")

        bad_overlap = set(f_pts.keys()) & eye_and_brow_clear_128
        if bad_overlap:
            raise AssertionError(f"hair_{col} front pixels overlap 128x128 eye_and_brow_clear: {sorted(bad_overlap)}")

        # Write 3 body rows (front = baked head+face + fitted hair + fitted beard, back = back hair)
        for bi, bk in enumerate(BODY_KEYS):
            hdx, hdy = head_offsets[bk]
            if bk == "heavy":
                hdx = 0
            hx0, hy0, hx1, chin_y = body_anchors[bk]["headBox"]
            bpx = body_imgs[bk].load()
            front_row_y = (bi * 2) * CELL
            back_row_y = (bi * 2 + 1) * CELL

            # 1) Ready baked head+face from body_imgs[bk]
            for by in range(hy0, chin_y + 1):
                for bx in range(hx0, hx1 + 1):
                    if bpx[bx, by][3] >= 128:
                        dp[col * CELL + bx, front_row_y + by] = bpx[bx, by]

            # 2) Back hair shifted onto this body's skull
            for (x, y), c in b_pts.items():
                tx, ty = x + hdx, y + hdy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    dp[col * CELL + tx, back_row_y + ty] = c

            # 3) Front hair shifted onto this body's skull
            for (x, y), c in f_pts.items():
                tx, ty = x + hdx, y + hdy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    dp[col * CELL + tx, front_row_y + ty] = c

            # 4) Pre-fitted beard/mustache anchored directly to this body's exact mouth/jaw/chin (PRIMARY_RAMP)
            # Exact face map: slim/med nose=63, upper-lip(mustache)=64, mouth=65, chin=66; heavy nose=62, mustache=63, mouth=64, chin=66
            mcx = 66 if bk != "heavy" else 68
            my = 64 if bk != "heavy" else 63
            def bpx_put(bx, by, tone=1):
                if 0 <= bx < CELL and 0 <= by < CELL:
                    dp[col * CELL + bx, front_row_y + by] = rgba(PRIMARY_RAMP[tone])

            if col == 3:  # Franja + Barba Por Fazer (stubble)
                for dx in range(-4, 5):
                    bpx_put(mcx + dx, my + 2 + (dx % 2), 2 if dx >= 0 else 3)
            elif col == 4:  # Topete + Cavanhaque
                for dy in range(1, 5):
                    span = 2 if dy <= 2 else (1 if dy == 3 else 0)
                    for dx in range(-span, span + 2):
                        bpx_put(mcx + dx, my + dy, 0 if (dy == 1 and dx >= 1) else (1 if dx >= 0 else 2))
            elif col == 5:  # Moicano + Bigode Curvado
                for dx in range(-4, 5):
                    bpx_put(mcx + dx, my, 0 if 0 <= dx <= 2 else 1)
                for dx, dy in [(-5, -1), (-6, -2), (5, -1), (6, -2)]:
                    bpx_put(mcx + dx, my + dy, 1)
            elif col == 6:  # Ondulado + Barba Pirata
                for dx in range(-3, 5):
                    bpx_put(mcx + dx, my, 0 if 0 <= dx <= 2 else 1)
                for dy in range(1, 5):
                    span = 4 if dy <= 2 else (3 if dy == 3 else 2)
                    for dx in range(-span, span + 1):
                        bpx_put(mcx + dx, my + dy, 0 if (dy == 1 and dx >= 1) else (1 if dx >= -1 else 2))
            elif col == 8:  # Lateral + Bigode Fino (clear stray brow/eye pixels, then draw crisp mustache on upper lip)
                for cy_clr in range(58, 64):
                    for cx_clr in range(hx0 + 5, hx1 + 5):
                        if 0 <= cx_clr < CELL:
                            dp[col * CELL + cx_clr, front_row_y + cy_clr] = bpx[cx_clr, cy_clr]
                for dx in range(-3, 4):
                    bpx_put(mcx + dx, my, 1 if dx >= 0 else 2)
                bpx_put(mcx - 3, my + 1, 2)
                bpx_put(mcx + 3, my + 1, 1)
            elif col == 10:  # Rabo de Cavalo + Costeletas
                for by_s in range(my - 4, my + 2):
                    bpx_put(hx0 + 2, by_s, 2)
                    bpx_put(hx0 + 3, by_s, 1)
            elif col == 11:  # Coque Samurai + Barba Real
                for dx in range(-3, 5):
                    bpx_put(mcx + dx, my, 0 if 0 <= dx <= 2 else 1)
                for dy in range(1, 6):
                    hw = 4 if dy <= 2 else (3 if dy <= 4 else 1)
                    for dx in range(-hw, hw + 1):
                        bpx_put(mcx + dx, my + dy, 0 if (dy <= 2 and dx >= 1) else (1 if dy <= 3 else 2))
            elif col == 13:  # Dreads + Trançada Dupla
                for dx in range(-3, 5):
                    bpx_put(mcx + dx, my, 0 if 0 <= dx <= 2 else 1)
                for dy in range(1, 6):
                    bpx_put(mcx - 2, my + dy, 1 if dy % 2 == 0 else 2)
                    bpx_put(mcx - 1, my + dy, 2 if dy % 2 == 0 else 3)
                    bpx_put(mcx + 2, my + dy, 0 if dy % 2 == 1 else 1)
                    bpx_put(mcx + 3, my + dy, 2 if dy % 2 == 0 else 3)

    # Stamp user-provided custom_hair_wild_v12 (cols 6,7), custom_beard_full_v12 (col 6), custom_beard_stub_v12 (col 3)
    hair_wild_src = Image.open(SRC_DIR / "custom_hair_wild_v12.png").convert("RGBA")
    beard_full_src = Image.open(SRC_DIR / "custom_beard_full_v12.png").convert("RGBA")
    beard_stub_src = Image.open(SRC_DIR / "custom_beard_stub_v12.png").convert("RGBA")

    def map_hair_col(r, g, b):
        if max(r, g, b) < 34:
            return rgba(PRIMARY_RAMP[3])
        luma = (r + g + b) / 3.0
        return rgba(PRIMARY_RAMP[0] if luma > 135 else (PRIMARY_RAMP[1] if luma > 95 else (PRIMARY_RAMP[2] if luma > 60 else PRIMARY_RAMP[3])))

    for bi, bk in enumerate(BODY_KEYS):
        hx0, hy0, hx1, chin_y = body_anchors[bk]["headBox"]
        bpx = body_imgs[bk].load()
        front_row_y = (bi * 2) * CELL
        back_row_y = (bi * 2 + 1) * CELL

        hw128 = transform_v12_slice_to_128(hair_wild_src, bi)
        hwpx = hw128.load()
        for col_target in (6, 7):
            # Clear previous hair/beard in this cell, restore baked head+face, then stamp custom_hair_wild_v12
            for y in range(CELL):
                for x in range(CELL):
                    dp[col_target * CELL + x, front_row_y + y] = (0, 0, 0, 0)
                    dp[col_target * CELL + x, back_row_y + y] = (0, 0, 0, 0)
            for by in range(hy0, chin_y + 1):
                for bx in range(hx0, hx1 + 1):
                    if bpx[bx, by][3] >= 128:
                        dp[col_target * CELL + bx, front_row_y + by] = bpx[bx, by]
            for y in range(CELL):
                for x in range(CELL):
                    r, g, b, a = hwpx[x, y]
                    if a < 128:
                        continue
                    col_out = map_hair_col(r, g, b)
                    if y > chin_y - 2 and x < hx0 + 4:
                        dp[col_target * CELL + x, back_row_y + y] = col_out
                    else:
                        dp[col_target * CELL + x, front_row_y + y] = col_out

        # Col 6: Use each body's own custom_beard_full_v12 slice, anchored by its MUSTACHE (y_local=5) to upper lip!
        bf_w_all, bf_h_all = beard_full_src.size
        bf_sw = bf_w_all // 3
        bf_slice = beard_full_src.crop((bi * bf_sw, 0, (bi + 1) * bf_sw, bf_h_all))
        bf_bb = bf_slice.getbbox()
        if bf_bb:
            bf_crop = bf_slice.crop(bf_bb)
            if bk == "slim":
                bw_t, bh_t, bx0, by0 = 13, 14, 58, 59   # mustache y_local=5 -> y=64, mouth=65
            elif bk == "medium":
                bw_t, bh_t, bx0, by0 = 14, 15, 57, 59   # mustache y_local=5 -> y=64, mouth=65
            else:
                bw_t, bh_t, bx0, by0 = 16, 16, 59, 58   # mustache y_local=5 -> y=63, mouth=64
            bf_scaled = bf_crop.resize((bw_t, bh_t), Image.NEAREST)
            bspx = bf_scaled.load()
            for y in range(bh_t):
                for x in range(bw_t):
                    r, g, b, a = bspx[x, y]
                    if a < 128:
                        continue
                    tx, ty = bx0 + x, by0 + y
                    if 0 <= tx < CELL and 0 <= ty < CELL:
                        dp[6 * CELL + tx, front_row_y + ty] = map_hair_col(r, g, b)

        # Col 3: shift custom_beard_stub_v12 cleanly onto jaw/chin (below eye line)
        bs128 = transform_v12_slice_to_128(beard_stub_src, bi)
        bs_bb = bs128.getbbox()
        if bs_bb:
            bspx = bs128.load()
            for by in range(chin_y - 4, min(CELL, chin_y + 6)):
                for bx in range(hx0 - 2, hx1 + 3):
                    if bpx[bx, by][3] >= 128 and by <= chin_y:
                        dp[3 * CELL + bx, front_row_y + by] = bpx[bx, by]
                    elif by > chin_y:
                        dp[3 * CELL + bx, front_row_y + by] = (0, 0, 0, 0)
            dy_stub = (chin_y + 4) - bs_bb[3]
            for y in range(bs_bb[1], bs_bb[3]):
                for x in range(bs_bb[0], bs_bb[2]):
                    r, g, b, a = bspx[x, y]
                    if a < 128:
                        continue
                    ty = y + dy_stub
                    if ty >= chin_y - 5 and 0 <= ty < CELL:
                        dp[3 * CELL + x, front_row_y + ty] = map_hair_col(r, g, b)

    # Col 11: Coque + Barba Real from custom_hair_samurai_v12.png
    hair_samurai_src = Image.open(SRC_DIR / "custom_hair_samurai_v12.png").convert("RGBA")
    for bi, bk in enumerate(BODY_KEYS):
        hx0, hy0, hx1, chin_y = body_anchors[bk]["headBox"]
        bpx = body_imgs[bk].load()
        front_row_y = (bi * 2) * CELL
        back_row_y = (bi * 2 + 1) * CELL
        for y in range(CELL):
            for x in range(CELL):
                dp[11 * CELL + x, front_row_y + y] = (0, 0, 0, 0)
                dp[11 * CELL + x, back_row_y + y] = (0, 0, 0, 0)
        for by in range(hy0, chin_y + 2):
            for bx in range(hx0, hx1 + 1):
                if bpx[bx, by][3] >= 128:
                    dp[11 * CELL + bx, front_row_y + by] = bpx[bx, by]
        hs128 = transform_v12_slice_to_128(hair_samurai_src, bi)
        hspx = hs128.load()
        for y in range(0, chin_y + 5):
            for x in range(hx0 - 8, hx1 + 8):
                if not (0 <= x < CELL):
                    continue
                r, g, b, a = hspx[x, y]
                if a < 128:
                    continue
                # Skip skin pixels (warm orange/peach) and white sclera; keep dark teal/black hair & beard
                is_skin = (r > g + 18 and r > b + 28 and r > 110)
                is_white = (r > 200 and g > 200 and b > 200)
                if is_skin or is_white:
                    continue
                # Only overwrite body outline/interior where hair/beard exists (diff or above hy0+3 or chin)
                if bpx[x, y][3] < 128 or y <= hy0 + 4 or y >= chin_y - 4 or x <= hx0 + 3 or x >= hx1 - 2:
                    dp[11 * CELL + x, front_row_y + y] = map_hair_col(r, g, b)

    # Cols 0 (Espetado) & 1 (Raspado): Nano Banana 3-body sheets
    for col_nb, fname_nb in ((0, "custom_hair_spiky_v12.png"), (1, "custom_hair_buzz_v12.png")):
        nb_src = Image.open(SRC_DIR / fname_nb).convert("RGBA")
        for bi, bk in enumerate(BODY_KEYS):
            hx0, hy0, hx1, chin_y = body_anchors[bk]["headBox"]
            bpx = body_imgs[bk].load()
            front_row_y = (bi * 2) * CELL
            back_row_y = (bi * 2 + 1) * CELL
            for y in range(CELL):
                for x in range(CELL):
                    dp[col_nb * CELL + x, front_row_y + y] = (0, 0, 0, 0)
                    dp[col_nb * CELL + x, back_row_y + y] = (0, 0, 0, 0)
            for by in range(hy0, chin_y + 1):
                for bx in range(hx0, hx1 + 1):
                    if bpx[bx, by][3] >= 128:
                        dp[col_nb * CELL + bx, front_row_y + by] = bpx[bx, by]
            hs128 = transform_v12_slice_to_128(nb_src, bi)
            hspx = hs128.load()
            dx_nb = -1 if (col_nb == 1 and bi < 2) else 0
            for y in range(max(0, hy0 - 10), chin_y + 2):
                for x in range(max(0, hx0 - 8), min(CELL, hx1 + 8)):
                    sx = x - dx_nb
                    if not (0 <= sx < CELL):
                        continue
                    r, g, b, a = hspx[sx, y]
                    if a < 128:
                        continue
                    is_skin = (r > g + 18 and r > b + 28 and r > 110)
                    is_white = (r > 200 and g > 200 and b > 200)
                    if is_skin or is_white:
                        continue
                    if bpx[x, y][3] < 128 or y <= hy0 + 4 or x <= hx0 + 4:
                        dp[col_nb * CELL + x, front_row_y + y] = map_hair_col(r, g, b)

    # Col 2 (Bagunçado): Crisp 1:1 3-body tousled messy pirate hair (rich crown, jagged bangs, messy back locks)
    for bi, bk in enumerate(BODY_KEYS):
        hx0, hy0, hx1, chin_y = body_anchors[bk]["headBox"]
        bpx = body_imgs[bk].load()
        front_row_y = (bi * 2) * CELL
        back_row_y = (bi * 2 + 1) * CELL
        for y in range(CELL):
            for x in range(CELL):
                dp[2 * CELL + x, front_row_y + y] = (0, 0, 0, 0)
                dp[2 * CELL + x, back_row_y + y] = (0, 0, 0, 0)
        for by in range(hy0, chin_y + 1):
            for bx in range(hx0, hx1 + 1):
                if bpx[bx, by][3] >= 128:
                    dp[2 * CELL + bx, front_row_y + by] = bpx[bx, by]

        ox = 1 if bk == "heavy" else 0
        oy = -2 if bk == "heavy" else 0
        # Tousled crown + forehead bangs (relative to medium: x=55..70, y=51..64)
        front_spans = [
            (51, 61, 65, 2), (52, 58, 67, 1), (53, 56, 69, 1),
            (54, 55, 70, 0), (55, 55, 70, 0), (56, 56, 70, 1),
            (57, 56, 69, 1), (58, 56, 61, 2),
        ]
        for yy, x0, x1, base_t in front_spans:
            for xx in range(x0, x1 + 1):
                tx, ty = xx + ox, yy + oy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    t = 0 if (yy in (53, 54, 55) and 62 <= xx <= 67) else (3 if (xx == x0 or xx == x1 or yy == 51) else base_t)
                    dp[2 * CELL + tx, front_row_y + ty] = rgba(PRIMARY_RAMP[t])
        # Messy tufts & bangs framing forehead/temples (never covering eyes/brows)
        messy_pts = [
            (59, 50, 2), (63, 50, 1), (64, 50, 2), (68, 51, 1), (69, 51, 2),
            (54, 54, 2), (54, 55, 3), (53, 56, 2), (54, 57, 3), (55, 58, 2),
            (70, 56, 2), (71, 55, 2), (70, 57, 2),
            # Jagged bangs dipping slightly onto upper forehead & ear-side locks
            (62, 58, 1), (63, 58, 0), (66, 58, 1), (67, 58, 1), (69, 58, 2),
            (63, 59, 2), (67, 59, 2),
            (57, 59, 2), (58, 59, 1), (57, 60, 2), (58, 60, 1),
            (57, 61, 3), (58, 61, 2), (58, 62, 2), (59, 62, 1), (59, 63, 2),
        ]
        for xx, yy, t in messy_pts:
            tx, ty = xx + ox, yy + oy
            if 0 <= tx < CELL and 0 <= ty < CELL:
                dp[2 * CELL + tx, front_row_y + ty] = rgba(PRIMARY_RAMP[t])
        # Messy tousled locks at back of head/neck
        back_spans = [
            (55, 53, 56), (56, 52, 56), (57, 51, 56), (58, 52, 57),
            (59, 51, 57), (60, 52, 57), (61, 53, 57), (62, 52, 58),
            (63, 53, 58), (64, 54, 58), (65, 55, 58), (66, 56, 58),
        ]
        for yy, x0, x1 in back_spans:
            for xx in range(x0, x1 + 1):
                tx, ty = xx + ox, yy + oy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    t = 3 if (xx == x0 or yy >= 65) else (1 if xx >= x1 - 1 and yy < 62 else 2)
                    dp[2 * CELL + tx, back_row_y + ty] = rgba(PRIMARY_RAMP[t])

    # Col 10 (Rabo + Costeletas): Pulled-back Nano Banana samurai hairline + crisp sideburns + flowing ponytail
    for bi, bk in enumerate(BODY_KEYS):
        hx0, hy0, hx1, chin_y = body_anchors[bk]["headBox"]
        bpx = body_imgs[bk].load()
        front_row_y = (bi * 2) * CELL
        back_row_y = (bi * 2 + 1) * CELL
        for y in range(CELL):
            for x in range(CELL):
                dp[10 * CELL + x, front_row_y + y] = (0, 0, 0, 0)
                dp[10 * CELL + x, back_row_y + y] = (0, 0, 0, 0)
        for by in range(hy0, chin_y + 1):
            for bx in range(hx0, hx1 + 1):
                if bpx[bx, by][3] >= 128:
                    dp[10 * CELL + bx, front_row_y + by] = bpx[bx, by]

        # 1) Copy pulled-back front hairline & loose bangs from custom_hair_samurai_v12 (skipping top bun & beard)
        hs128 = transform_v12_slice_to_128(hair_samurai_src, bi)
        hspx = hs128.load()
        for y in range(hy0 - 2, chin_y - 2):
            for x in range(max(0, hx0 - 4), min(CELL, hx1 + 5)):
                r, g, b, a = hspx[x, y]
                if a < 128:
                    continue
                is_skin = (r > g + 18 and r > b + 28 and r > 110)
                is_white = (r > 200 and g > 200 and b > 200)
                if is_skin or is_white:
                    continue
                if bpx[x, y][3] < 128 or y <= hy0 + 4 or x <= hx0 + 3 or x >= hx1 - 2:
                    dp[10 * CELL + x, front_row_y + y] = map_hair_col(r, g, b)

        # 2) Crisp Costeletas (sideburns) tapering along jaw in front of ear
        sb_x = 58 if bk != "heavy" else 59
        sb_y0 = 61 if bk != "heavy" else 60
        for dy in range(5):
            dp[10 * CELL + sb_x, front_row_y + sb_y0 + dy] = rgba(PRIMARY_RAMP[2 if dy < 3 else 3])
            if dy < 4:
                dp[10 * CELL + sb_x + 1, front_row_y + sb_y0 + dy] = rgba(PRIMARY_RAMP[1 if dy < 2 else 2])

        # 3) Dynamic flowing high ponytail (Rabo de Cavalo) sweeping back-left & down past shoulder
        ox = 0 if bk != "heavy" else 0
        oy = -2 if bk == "heavy" else 0
        ponytail_spans = [
            (54, 54, 57), (55, 52, 57), (56, 51, 56), (57, 50, 55),
            (58, 50, 54), (59, 49, 54), (60, 49, 53), (61, 49, 53),
            (62, 50, 54), (63, 50, 54), (64, 50, 54), (65, 51, 54),
            (66, 51, 54), (67, 51, 53), (68, 52, 54), (69, 52, 53),
            (70, 52, 53), (71, 53, 53),
        ]
        for yy, x0, x1 in ponytail_spans:
            for xx in range(x0, x1 + 1):
                tx, ty = xx + ox, yy + oy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    if yy in (55, 56) and xx >= x1 - 1:
                        t = 3  # ponytail tie band
                    elif xx == x0 or yy >= 69:
                        t = 2
                    elif xx == x1 and yy <= 64:
                        t = 0
                    else:
                        t = 1
                    dp[10 * CELL + tx, back_row_y + ty] = rgba(PRIMARY_RAMP[t])

    print("OK: all 14 unified hair+beard+baked-face styles (3 bodies) passed assertions")
    return sheet


# ---------------------------------------------------------------------------
# 4. Hats (14x1) — Sculpted in 3/4-right perspective & upscaled via Scale2x -> 128x128
# ---------------------------------------------------------------------------
def build_hats_sheet():
    """All 14 hats x 3 bodies (14 cols x 3 rows) from Nano Banana 1:1 sheet, seated by center-front brim onto each skull."""
    hat_src = SRC_DIR / "custom_hats_v12.png"
    src14 = Image.open(hat_src).convert("RGBA")
    assert src14.size == (CELL * 14, CELL), f"Expected {(CELL * 14, CELL)}, got {src14.size}"

    sheet = Image.new("RGBA", (CELL * 14, CELL * 3), (0, 0, 0, 0))
    # Per-body skull centers & forehead brim lines: slim/med (cx=64, y=59), heavy (cx=66, y=57)
    body_skull = [(64, 59), (64, 59), (66, 57)]
    # Fine per-hat (dx, dy) tweak for wide/visor hats
    hat_tweaks = {
        0: (0, 1),    # Bandana
        1: (1, 0),    # Boné Simples (visor right)
        2: (0, 0),    # Gorro
        3: (0, 0),    # Boina
        4: (0, 1),    # Lenço Listrado
        5: (0, 1),    # Chapéu de Palha
        6: (0, 1),    # Tricórnio
        7: (0, 0),    # Bicórnio
        8: (0, 1),    # Cowboy
        9: (0, 0),    # Cartola
        10: (1, 0),   # Boné Marinha
        11: (1, 0),   # Quepe Oficial
        12: (0, 1),   # Chapéu de Pele
        13: (0, 1),   # Kabuto
    }

    for col in range(14):
        raw = crop_cell(src14, col, 0).copy()
        # Remove tiny disconnected < 4px dust specks
        rpx = raw.load()
        seen = set()
        for sy in range(CELL):
            for sx in range(CELL):
                if rpx[sx, sy][3] < 128 or (sx, sy) in seen:
                    continue
                q = deque([(sx, sy)])
                seen.add((sx, sy))
                comp = []
                while q:
                    cx0, cy0 = q.popleft()
                    comp.append((cx0, cy0))
                    for ddx in (-1, 0, 1):
                        for ddy in (-1, 0, 1):
                            nx, ny = cx0 + ddx, cy0 + ddy
                            if 0 <= nx < CELL and 0 <= ny < CELL and (nx, ny) not in seen and rpx[nx, ny][3] >= 128:
                                seen.add((nx, ny))
                                q.append((nx, ny))
                if len(comp) < 4:
                    for cx0, cy0 in comp:
                        rpx[cx0, cy0] = (0, 0, 0, 0)

        bb = raw.getbbox()
        if not bb:
            continue
        crop = raw.crop(bb)
        cw, ch = crop.size
        cpx = crop.load()
        # Measure center-front brim bottom (middle 40%..60% of width)
        mid_ys = [
            y for y in range(ch)
            for x in range(max(0, int(cw * 0.38)), min(cw, int(cw * 0.62) + 1))
            if cpx[x, y][3] >= 128
        ]
        center_bot_y = max(mid_ys) if mid_ys else (ch - 1)
        tx_off, ty_off = hat_tweaks.get(col, (0, 0))
        for bi, (target_cx, target_y) in enumerate(body_skull):
            px_x = target_cx + tx_off - cw // 2
            px_y = target_y + ty_off - center_bot_y
            sheet.paste(crop, (col * CELL + px_x, bi * CELL + px_y), crop)
    return sheet


# ---------------------------------------------------------------------------
# 5. 3D Volume-Modulated Shading Helpers for Conformal Clothes
# ---------------------------------------------------------------------------
def shade_ramp_3d(ramp, tone_map, x, y, nx, ny, bias=0.0):
    """Blends each pixel's authentic 92a1533 anatomical tone with upper-right anime cel lighting."""
    anat = tone_map.get((x, y), 1)  # 0 lit .. 3 shadow
    anat_light = 1.0 - anat / 3.0
    cel_light = max(0.0, min(1.0, nx)) * 0.42 + (1.0 - max(0.0, min(1.0, ny))) * 0.42
    t = anat_light * 0.56 + cel_light * 0.44 + bias
    if t >= 0.72:
        return rgba(ramp[0])
    if t >= 0.44:
        return rgba(ramp[1])
    if t >= 0.22:
        return rgba(ramp[2])
    return rgba(ramp[3])


def shade_fixed_3d(hi, mid, sh, dp, tone_map, x, y, nx, ny, bias=0.0):
    anat = tone_map.get((x, y), 1)
    t = (1.0 - anat / 3.0) * 0.56 + (max(0.0, min(1.0, nx)) * 0.42 + (1.0 - max(0.0, min(1.0, ny))) * 0.42) * 0.44 + bias
    if t >= 0.72:
        return hi
    if t >= 0.44:
        return mid
    if dp is not None and t < 0.20:
        return dp
    return sh


# ---------------------------------------------------------------------------
# 6. Tops (12x3), Bottoms (8x3), Coats (8x3 front & back)
# ---------------------------------------------------------------------------
def build_tops_sheet(body_anchors, body_parts, body_tone_maps):
    sheet = Image.new("RGBA", (CELL * 12, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        tm = body_tone_maps[key]
        torso = parts["torso"]
        arms = parts["near_arm"] | parts["far_arm"]
        y_top = anc["shoulderY"]
        y_bot = anc["waistY"] - 1
        rcx = anc["chestCenterX"]
        hh = max(1, y_bot - y_top)
        t_spans = row_span_from_mask(torso)
        a_spans = row_span_from_mask(torso | arms)

        def set_t(ti, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[ti * CELL + x, bi * CELL + y] = col

        for ti in range(12):
            for x, y in sorted(torso):
                tlx, trx = get_nearest_span(t_spans, y, anc["waistSpan"])
                tw = max(1, trx - tlx)
                nx = (x - tlx) / tw
                ny = (y - y_top) / hh
                ry = y - y_top
                is_hem = y == y_bot
                is_neck = y == y_top and abs(x - rcx) <= 2

                if ti == 0:  # Regata Neutra (clean curved scoop neck)
                    if (y == y_top and abs(x - rcx) <= 1) or (y == y_top and x in (tlx, trx)):
                        continue
                    col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.04)
                    if is_neck or (y == y_top + 1 and abs(x - rcx) <= 1):
                        col = rgba(PRIMARY_RAMP[3])
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    set_t(ti, x, y, col)

                elif ti == 1:  # Camisa Aberta (Luffy open V-collar shirt + gold buttons)
                    if x == rcx or (abs(x - rcx) == 1 and y >= y_top + 1):
                        continue
                    col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02)
                    if (abs(x - rcx) == 1 and y == y_top) or (abs(x - rcx) == 2 and y >= y_top + 1):
                        col = GOLD_HI if (y >= y_top + 1 and ry % 3 == 1) else rgba(PRIMARY_RAMP[3])
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    set_t(ti, x, y, col)

                elif ti == 2:  # Camisa Listrada Naval
                    if (ry // 2) % 2 == 0:
                        col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.04)
                    else:
                        col = shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.06)
                    if is_neck or is_hem:
                        col = INK
                    set_t(ti, x, y, col)

                elif ti == 3:  # Camisa Básica
                    col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02)
                    if y == y_top and abs(x - rcx) <= 2:
                        col = shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.18)
                    elif y == y_top + 1 and abs(x - rcx) <= 1:
                        col = INK
                    elif x == rcx and ry >= 3 and ry % 3 == 0:
                        col = shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.25)
                    elif is_hem:
                        col = rgba(PRIMARY_RAMP[3])
                    set_t(ti, x, y, col)

                elif ti == 4:  # Colete de Couro Pirata
                    if y == y_top and abs(x - rcx) <= 1:
                        continue
                    col = shade_fixed_3d(LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP, tm, x, y, nx, ny, 0.03)
                    if x == rcx and y >= y_top + 1:
                        col = GOLD_HI if ry % 3 == 0 else LEATHER_DP
                    elif is_hem:
                        col = LEATHER_DP
                    set_t(ti, x, y, col)

                elif ti == 5:  # Uniforme Recruta da Marinha
                    col = shade_fixed_3d(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP, tm, x, y, nx, ny, 0.05)
                    if y <= y_top + 5 and abs(x - rcx) <= max(0, 5 - ry):
                        col = NAVY_HI if y == y_top + 1 else (WHITE_HI if y == y_top else NAVY_MID)
                    elif y == y_top + 6 and abs(x - rcx) <= 0:
                        col = RED_MID
                    elif is_hem:
                        col = NAVY_SH
                    set_t(ti, x, y, col)

                elif ti == 6:  # Camisa Oficial da Marinha
                    col = shade_fixed_3d(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP, tm, x, y, nx, ny, 0.05)
                    if y == y_top:
                        col = NAVY_MID
                    elif x == rcx and ry >= 2:
                        col = GOLD_HI if ry % 2 == 0 else INK
                    elif y == y_top + 1 and (x <= tlx + 1 or x >= trx - 1):
                        col = GOLD_MID
                    elif is_hem:
                        col = NAVY_SH
                    set_t(ti, x, y, col)

                elif ti == 7:  # Kimono de Wano
                    col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02)
                    if abs((x - rcx) - (ry - 2)) == 0 or (y == y_top + 1 and abs(x - rcx) <= 2):
                        col = shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.16)
                    elif y >= y_bot - 2:
                        col = INK if y == y_bot - 2 else shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.08)
                    set_t(ti, x, y, col)

                elif ti == 8:  # Terno Formal c/ Gravata (preenchido abaixo via custom_suit_v12.png)
                    pass

                elif ti == 9:  # Peitoral de Aço
                    col = shade_fixed_3d(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DP, tm, x, y, nx, ny, 0.06)
                    if y in (y_top + 2, y_bot - 1):
                        col = GOLD_HI if nx >= 0.55 else GOLD_MID
                    elif x == rcx and y > y_top + 2:
                        col = STEEL_HI
                    elif is_hem:
                        col = STEEL_DP
                    set_t(ti, x, y, col)

                elif ti == 10:  # Túnica de Médico
                    col = shade_fixed_3d(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP, tm, x, y, nx, ny, 0.05)
                    if x == rcx and y >= y_top + 2:
                        col = INK if ry % 2 else WHITE_MID
                    elif (x == rcx + 4 and y_top + 3 <= y <= y_top + 7) or (y == y_top + 5 and rcx + 2 <= x <= rcx + 6):
                        col = RED_HI
                    elif is_hem:
                        col = WHITE_DP
                    set_t(ti, x, y, col)

                else:  # Túnica do Deserto
                    col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.05)
                    if y <= y_top + 3:
                        col = shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.14)
                    elif y == y_bot - 1:
                        col = GOLD_MID
                    elif is_hem:
                        col = GOLD_SH
                    set_t(ti, x, y, col)

            # Natural continuous sleeves scaled proportionally to body height (zero vertical chest cuts!)
            sleeve_base = {0: 0, 1: 0, 2: 0, 3: 5, 4: 0, 5: 5, 6: 13, 7: 0, 8: 0, 9: 4, 10: 12, 11: 6}[ti]
            if ti == 1:
                sleeve_len = {"slim": 7, "medium": 8, "heavy": 10}[key]
            elif sleeve_base == 0:
                sleeve_len = 0
            elif sleeve_base >= 11:
                sleeve_len = max(1, min(hh - 1, round(sleeve_base * (hh / 14.0))))
            else:
                sleeve_len = max(1, round(sleeve_base * (hh / 14.0)))
            if sleeve_len > 0:
                for x, y in sorted(arms):
                    if y_top <= y <= min(y_bot, y_top + sleeve_len):
                        ulx, urx = get_nearest_span(a_spans, y, anc["waistSpan"])
                        nx = (x - ulx) / max(1, urx - ulx)
                        ny = (y - y_top) / hh
                        ry = y - y_top
                        if ti == 2:
                            col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.0) if (ry // 2) % 2 == 0 else shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.04)
                        elif ti in (5, 6, 10):
                            col = shade_fixed_3d(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP, tm, x, y, nx, ny, 0.02)
                        elif ti == 9:
                            col = shade_fixed_3d(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DP, tm, x, y, nx, ny, 0.04)
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.0)
                        if y == y_top + sleeve_len:
                            col = GOLD_MID if ti == 6 else rgba(PRIMARY_RAMP[3]) if ti in (1, 2, 3, 7, 11) else INK
                        set_t(ti, x, y, col)

    # Stamp custom_suit_v12.png upper body into top_8 (Terno Formal)
    suit_src = Image.open(SRC_DIR / "custom_suit_v12.png").convert("RGBA")
    for bi, key in enumerate(BODY_KEYS):
        wy = body_anchors[key]["waistY"]
        s128 = transform_v12_slice_to_128(suit_src, bi)
        spx = s128.load()
        for y in range(wy + 3):
            for x in range(CELL):
                r, g, b, a = spx[x, y]
                if a < 128:
                    continue
                if max(r, g, b) < 34:
                    col = INK
                elif r > 170 and g > 170 and b > 170:
                    col = WHITE_HI if r > 215 else WHITE_MID
                else:
                    luma = (r + g + b) / 3.0
                    col = DARK_HI if luma > 76 else (DARK_MID if luma > 52 else DARK_SH)
                px[8 * CELL + x, bi * CELL + y] = col

    # Stamp custom_wano_v12.png kimono upper body into top_7 (Kimono de Wano)
    wano_src = Image.open(SRC_DIR / "custom_wano_v12.png").convert("RGBA")
    for bi, key in enumerate(BODY_KEYS):
        wy = body_anchors[key]["waistY"]
        chin_y = body_anchors[key]["chinY"]
        w128 = transform_v12_slice_to_128(wano_src, bi)
        wpx = w128.load()
        for y in range(chin_y + 1, wy + 3):
            for x in range(25, 101):
                r, g, b, a = wpx[x, y]
                if a < 128:
                    continue
                # Skip bare skin (arms/chest) so skin tone stays customizable
                if r > 155 and g > 95 and b > 55 and (r - b) > 45 and (g - b) > 25 and not (r > 180 and g > 140 and b < 70):
                    continue
                if max(r, g, b) < 34:
                    col = INK
                elif r > 165 and g > 120 and b < 75:  # Gold obi sash
                    col = rgba(SECONDARY_RAMP[0] if r > 210 else (SECONDARY_RAMP[1] if r > 185 else SECONDARY_RAMP[2]))
                elif r > g + 30:  # Crimson kimono
                    col = rgba(PRIMARY_RAMP[0] if r > 195 else (PRIMARY_RAMP[1] if r > 155 else (PRIMARY_RAMP[2] if r > 110 else PRIMARY_RAMP[3])))
                else:
                    col = DARK_SH
                px[7 * CELL + x, bi * CELL + y] = col

    # Stamp Nano Banana starter tops (top_0 tank, top_1 open shirt, top_2 striped)
    starter_top_files = [
        (0, "custom_starter_tank_v12.png"),
        (1, "custom_starter_open_v12.png"),
        (2, "custom_starter_striped_v12.png"),
    ]
    for ti_s, fn in starter_top_files:
        st_src = Image.open(SRC_DIR / fn).convert("RGBA")
        for bi, key in enumerate(BODY_KEYS):
            wy = body_anchors[key]["waistY"]
            chin_y = body_anchors[key]["chinY"]
            for y in range(CELL):
                for x in range(CELL):
                    px[ti_s * CELL + x, bi * CELL + y] = (0, 0, 0, 0)
            s128 = transform_v12_slice_to_128(st_src, bi)
            spx = s128.load()
            for y in range(chin_y + 1, wy + 2):
                for x in range(36, 92):
                    r, g, b, a = spx[x, y]
                    if a < 128:
                        continue
                    if r > 155 and g > 95 and b > 55 and (r - b) > 45 and (g - b) > 25 and not (r > 180 and g > 140 and b < 70):
                        continue
                    if max(r, g, b) < 34:
                        col = INK
                    elif ti_s in (1, 2) and r > 165 and g > 120 and b < 80:  # Gold trim/stripes
                        col = rgba(SECONDARY_RAMP[0] if r > 210 else (SECONDARY_RAMP[1] if r > 185 else SECONDARY_RAMP[2]))
                    elif r > g + 25:
                        col = rgba(PRIMARY_RAMP[0] if r > 195 else (PRIMARY_RAMP[1] if r > 155 else (PRIMARY_RAMP[2] if r > 110 else PRIMARY_RAMP[3])))
                    else:
                        col = DARK_SH
                    px[ti_s * CELL + x, bi * CELL + y] = col

    return sheet


def build_bottoms_sheet(body_anchors, body_parts, body_tone_maps):
    sheet = Image.new("RGBA", (CELL * 8, CELL * 3), (0, 0, 0, 0))
    px = sheet.load()

    for bi, key in enumerate(BODY_KEYS):
        anc = body_anchors[key]
        parts = body_parts[key]
        tm = body_tone_maps[key]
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
            for x, y in sorted(leg_mask):
                llx, lrx = get_nearest_span(l_spans, y, (wx0, wx1))
                nx = (x - llx) / max(1, lrx - llx)
                ny = (y - wy) / hh
                is_belt = y == wy
                is_crotch = wy + 2 <= y <= wy + 6 and x == wcx
                is_foot = (x, y) in feet_mask
                in_shorts = (y <= sbot) or ((x, y) in shorts_mask)

                if pi == 0:  # Bermuda + Sandálias
                    if in_shorts:
                        if y <= wy + 1:
                            col = GOLD_HI if abs(x - wcx) <= 1 else DARK_SH
                        elif y == sbot:
                            col = WHITE_MID
                        elif is_crotch:
                            col = rgba(PRIMARY_RAMP[3])
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02)
                        set_b(pi, x, y, col)
                    elif is_foot and y >= bot_y - 1:
                        set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 1:  # Calça + Sandálias
                    if not is_foot:
                        if is_belt:
                            col = GOLD_HI if x == wcx else LEATHER_SH
                        elif is_crotch or y == ankle_y:
                            col = rgba(PRIMARY_RAMP[3])
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.04)
                        set_b(pi, x, y, col)
                    elif y >= bot_y - 1:
                        set_b(pi, x, y, LEATHER_MID if y == bot_y else LEATHER_HI)

                elif pi == 2:  # Calça + Botas
                    if y <= ankle_y - 1 and not is_foot:
                        if is_belt:
                            col = GOLD_HI if x == wcx else LEATHER_SH
                        elif is_crotch:
                            col = rgba(PRIMARY_RAMP[3])
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.04)
                        set_b(pi, x, y, col)
                    elif y == ankle_y:
                        set_b(pi, x, y, LEATHER_HI if nx >= 0.5 else INK)
                    else:
                        set_b(pi, x, y, shade_fixed_3d(LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP, tm, x, y, nx, ny))

                elif pi == 3:  # Calça Pirata c/ Faixa
                    if y <= wy + 3:
                        set_b(pi, x, y, shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.14))
                    elif y == wy + 4:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        set_b(pi, x, y, rgba(PRIMARY_RAMP[3]) if is_crotch else shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02))
                    else:
                        set_b(pi, x, y, shade_fixed_3d(DARK_HI, DARK_MID, DARK_SH, INK, tm, x, y, nx, ny))

                elif pi == 4:  # Calça Naval Branca
                    if y <= wy + 1:
                        set_b(pi, x, y, GOLD_HI if abs(x - wcx) <= 1 else DARK_SH)
                    elif not is_foot and y <= ankle_y - 1:
                        set_b(pi, x, y, WHITE_DP if is_crotch else shade_fixed_3d(WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP, tm, x, y, nx, ny, 0.05))
                    elif y == ankle_y:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed_3d(DARK_HI, DARK_MID, DARK_SH, INK, tm, x, y, nx, ny))

                elif pi == 5:  # Calça Social Preta (preenchida abaixo via custom_suit_v12.png)
                    pass

                elif pi == 6:  # Hakama de Wano
                    if y <= wy + 3:
                        set_b(pi, x, y, shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.14))
                    elif y == wy + 4:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        col = rgba(PRIMARY_RAMP[3]) if (is_crotch or (y > wy + 6 and x % 3 == 0)) else shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02)
                        set_b(pi, x, y, col)
                    else:
                        set_b(pi, x, y, WHITE_MID if y <= bot_y - 1 else LEATHER_MID)

                else:  # Grevas Blindadas
                    if in_shorts:
                        set_b(pi, x, y, rgba(PRIMARY_RAMP[3]) if is_crotch else shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02))
                    elif y == sbot + 1:
                        set_b(pi, x, y, GOLD_HI if nx >= 0.5 else GOLD_MID)
                    else:
                        set_b(pi, x, y, shade_fixed_3d(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DP, tm, x, y, nx, ny, 0.05))

    # Stamp custom_suit_v12.png trousers into bottom_5 (Calça Social Preta)
    suit_src = Image.open(SRC_DIR / "custom_suit_v12.png").convert("RGBA")
    for bi, key in enumerate(BODY_KEYS):
        wy = body_anchors[key]["waistY"]
        s128 = transform_v12_slice_to_128(suit_src, bi)
        spx = s128.load()
        for y in range(wy + 2, CELL):
            for x in range(CELL):
                r, g, b, a = spx[x, y]
                if a < 128:
                    continue
                if max(r, g, b) < 34:
                    col = INK
                else:
                    luma = (r + g + b) / 3.0
                    col = DARK_HI if luma > 76 else (DARK_MID if luma > 52 else DARK_SH)
                px[5 * CELL + x, bi * CELL + y] = col

    # Stamp custom_wano_v12.png hakama + geta into bottom_6 (Hakama de Wano)
    wano_src = Image.open(SRC_DIR / "custom_wano_v12.png").convert("RGBA")
    for bi, key in enumerate(BODY_KEYS):
        wy = body_anchors[key]["waistY"]
        ankle_y = body_anchors[key]["ankleY"]
        w128 = transform_v12_slice_to_128(wano_src, bi)
        wpx = w128.load()
        for y in range(wy + 2, CELL):
            for x in range(25, 101):
                r, g, b, a = wpx[x, y]
                if a < 128:
                    continue
                if max(r, g, b) < 34:
                    col = INK
                elif y >= ankle_y:
                    col = LEATHER_HI if r > 170 else (LEATHER_MID if r > 120 else LEATHER_SH)
                else:
                    luma = (r + g + b) / 3.0
                    col = rgba(PRIMARY_RAMP[0] if luma > 90 else (PRIMARY_RAMP[1] if luma > 68 else (PRIMARY_RAMP[2] if luma > 48 else PRIMARY_RAMP[3])))
                px[6 * CELL + x, bi * CELL + y] = col

    # Stamp custom_marine_v12.png white trousers into bottom_4 (Calça Naval Branca)
    marine_src = Image.open(SRC_DIR / "custom_marine_v12.png").convert("RGBA")
    for bi, key in enumerate(BODY_KEYS):
        wy = body_anchors[key]["waistY"]
        ankle_y = body_anchors[key]["ankleY"]
        leg_mask = body_parts[key]["legs_all"] | body_parts[key]["hips"] | body_parts[key]["shorts"]
        leg_dilated = leg_mask | {(lx + dx, ly + dy) for lx, ly in leg_mask for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        m128 = transform_v12_slice_to_128(marine_src, bi)
        mpx = m128.load()
        for y in range(wy + 2, ankle_y + 1):
            for x in range(36, 92):
                if (x, y) not in leg_dilated:
                    continue
                r, g, b, a = mpx[x, y]
                if a < 128:
                    continue
                if max(r, g, b) < 34:
                    col = INK
                elif r > 140 and g > 140 and b > 145:
                    luma = (r + g + b) / 3.0
                    col = WHITE_HI if luma > 225 else (WHITE_MID if luma > 185 else WHITE_SH)
                else:
                    continue
                px[4 * CELL + x, bi * CELL + y] = col

    # Stamp Nano Banana starter bottoms (bottom_0 shorts, bottom_1 pants+sandals, bottom_2 pants+boots)
    starter_bot_files = [
        (0, "custom_starter_tank_v12.png"),
        (1, "custom_starter_striped_v12.png"),
        (2, "custom_starter_open_v12.png"),
    ]
    for pi_s, fn in starter_bot_files:
        sb_src = Image.open(SRC_DIR / fn).convert("RGBA")
        for bi, key in enumerate(BODY_KEYS):
            wy = body_anchors[key]["waistY"]
            ankle_y = body_anchors[key]["ankleY"]
            for y in range(CELL):
                for x in range(CELL):
                    px[pi_s * CELL + x, bi * CELL + y] = (0, 0, 0, 0)
            s128 = transform_v12_slice_to_128(sb_src, bi)
            spx = s128.load()
            for y in range(wy + 1, CELL):
                for x in range(36, 92):
                    r, g, b, a = spx[x, y]
                    if a < 128:
                        continue
                    # Keep bare lower legs skin-colored on shorts/sandals
                    if r > 155 and g > 95 and b > 55 and (r - b) > 45 and (g - b) > 25:
                        continue
                    if max(r, g, b) < 34:
                        col = INK
                    elif r > g + 15 and g > b + 10:  # Leather belt/boots/sandals
                        col = LEATHER_HI if r > 150 else (LEATHER_MID if r > 105 else LEATHER_SH)
                    else:
                        luma = (r + g + b) / 3.0
                        col = rgba(PRIMARY_RAMP[0] if luma > 105 else (PRIMARY_RAMP[1] if luma > 80 else (PRIMARY_RAMP[2] if luma > 58 else PRIMARY_RAMP[3])))
                    px[pi_s * CELL + x, bi * CELL + y] = col

    return sheet


def build_coats_sheets(body_anchors, body_parts):
    """8x3 front & back billowing MUGEN coats anchored snugly on each body's real shoulder/arm contour."""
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
        u_spans = row_span_from_mask(parts["torso"] | parts["near_arm"] | parts["far_arm"])
        l_spans = row_span_from_mask(parts["hips"] | parts["shorts"])

        def t_span(y):
            return get_nearest_span(t_spans, max(sy, min(wy - 1, y)), (wx0, wx1))

        def u_span(y):
            tlx, trx = t_span(y)
            if y <= wy - 1:
                ulx, urx = get_nearest_span(u_spans, max(sy, y), (wx0 - 3, wx1 + 3))
                return (max(ulx, tlx - 9), min(urx, trx + 6))
            hlx, hrx = get_nearest_span(l_spans, min(sbot, y), (wx0, wx1))
            ulx, urx = get_nearest_span(u_spans, wy - 1, (wx0 - 3, wx1 + 3))
            ulx = max(ulx, tlx - 9)
            urx = min(urx, trx + 6)
            flare = max(0, (y - wy) // 3)
            return (min(ulx, hlx - 2) - flare, max(urx, hrx + 1) + min(2, flare))

        def sf(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                fpx[ci * CELL + x, bi * CELL + y] = col

        def sb(ci, x, y, col):
            if 0 <= x < CELL and 0 <= y < CELL:
                bpx[ci * CELL + x, bi * CELL + y] = col

        def shade_pri_2d(nx, t_y, bias=0.0):
            v = nx * 0.50 + (1.0 - t_y) * 0.38 + bias
            if v >= 0.72:
                return rgba(PRIMARY_RAMP[0])
            if v >= 0.44:
                return rgba(PRIMARY_RAMP[1])
            if v >= 0.22:
                return rgba(PRIMARY_RAMP[2])
            return rgba(PRIMARY_RAMP[3])

        def draw_cape_back(ci, y0, y1, color_fn, hem_col=None, stripe_col=None):
            h = max(1, y1 - y0)
            blx, brx = u_span(sy + 1)
            for y in range(y0, y1 + 1):
                t = (y - y0) / h
                if t < 0.08:
                    lx, rx = blx + 1, brx - 1
                else:
                    ulx, urx = u_span(min(wy - 1, y))
                    lx = min(blx, ulx) - round(t * 5.0)
                    rx = max(brx, urx) + round(t * 2.0)
                for x in range(lx, rx + 1):
                    if y == y1 and (x == lx or x == rx):
                        continue
                    col = color_fn(x, y, lx, rx, t)
                    if hem_col and y >= y1 - 1:
                        col = hem_col
                    elif stripe_col and x == lx + 2 and t > 0.2:
                        col = stripe_col
                    sb(ci, x, y, col)

        sh_lx, sh_rx = u_span(sy + 1)

        coat_src = Image.open(SRC_DIR / "custom_coat_v12.png").convert("RGBA")
        marine_src = Image.open(SRC_DIR / "custom_marine_v12.png").convert("RGBA")
        wano_src = Image.open(SRC_DIR / "custom_wano_v12.png").convert("RGBA")

        def stamp_coat_v12(ci, max_y, mode="pirate"):
            c128 = transform_v12_slice_to_128(coat_src, bi)
            cpx = c128.load()
            for y in range(CELL):
                if y > max_y:
                    continue
                for x in range(25, 101):
                    r, g, b, a = cpx[x, y]
                    if a < 128:
                        continue
                    is_gold = (r > 175 and g > 115 and b < 90) or (r > 110 and g > 70 and b < 60)
                    is_trim = (r > 120 and g < 65 and b < 65)
                    if max(r, g, b) < 34:
                        col = INK
                    elif mode == "lab":
                        if is_gold or is_trim:
                            col = rgba(SECONDARY_RAMP[0 if r > 175 else 1])
                        else:
                            luma = (r + g + b) / 3.0
                            col = WHITE_HI if luma > 88 else (WHITE_MID if luma > 56 else WHITE_SH)
                    elif mode == "fur":
                        if y <= sy + 3 and not (y > sy + 1 and abs(x - wcx) <= 2):
                            col = FUR_HI if (x + y) % 2 == 0 else (FUR_MID if x > wcx - 4 else FUR_SH)
                        elif is_gold or is_trim:
                            col = rgba(SECONDARY_RAMP[0 if r > 175 else 1])
                        else:
                            luma = (r + g + b) / 3.0
                            col = rgba(PRIMARY_RAMP[0] if luma > 88 else (PRIMARY_RAMP[1] if luma > 60 else (PRIMARY_RAMP[2] if luma > 42 else PRIMARY_RAMP[3])))
                    elif mode == "short":
                        if y == max_y:
                            col = INK
                        elif is_gold or is_trim:
                            col = rgba(SECONDARY_RAMP[0 if r > 175 else 1])
                        else:
                            luma = (r + g + b) / 3.0
                            col = rgba(PRIMARY_RAMP[0] if luma > 88 else (PRIMARY_RAMP[1] if luma > 60 else (PRIMARY_RAMP[2] if luma > 42 else PRIMARY_RAMP[3])))
                    else:  # pirate (coat3)
                        if r > 175 and g > 115 and b < 90:
                            col = GOLD_HI if r > 220 else GOLD_MID
                        elif r > 110 and g > 70 and b < 60:
                            col = GOLD_SH
                        elif is_trim:
                            col = RED_HI if r > 175 else (RED_MID if r > 140 else RED_SH)
                        else:
                            luma = (r + g + b) / 3.0
                            col = rgba(PRIMARY_RAMP[0] if luma > 88 else (PRIMARY_RAMP[1] if luma > 60 else (PRIMARY_RAMP[2] if luma > 42 else PRIMARY_RAMP[3])))
                    sf(ci, x, y, col)

        def clean_small_specks(ci, min_sz=5):
            seen_c = set()
            for cy0 in range(CELL):
                for cx0 in range(CELL):
                    if fpx[ci * CELL + cx0, bi * CELL + cy0][3] < 128 or (cx0, cy0) in seen_c:
                        continue
                    q = deque([(cx0, cy0)])
                    seen_c.add((cx0, cy0))
                    comp_c = []
                    while q:
                        qx, qy = q.popleft()
                        comp_c.append((qx, qy))
                        for ddx in (-1, 0, 1):
                            for ddy in (-1, 0, 1):
                                nx, ny = qx + ddx, qy + ddy
                                if 0 <= nx < CELL and 0 <= ny < CELL and (nx, ny) not in seen_c and fpx[ci * CELL + nx, bi * CELL + ny][3] >= 128:
                                    seen_c.add((nx, ny))
                                    q.append((nx, ny))
                    if len(comp_c) < min_sz:
                        for qx, qy in comp_c:
                            fpx[ci * CELL + qx, bi * CELL + qy] = (0, 0, 0, 0)

        for ci in range(8):
            if ci == 0:  # Jaqueta Pirata Curta (custom_coat_v12 cropped cleanly at waist)
                stamp_coat_v12(ci, wy + 3, mode="short")
                clean_small_specks(ci, 5)

            elif ci == 1:  # Bandoleira de Couro (strictly inside torso silhouette)
                slx, srx = t_span(sy)
                wlx, wrx = t_span(wy - 1)
                torso_mask = parts["torso"]
                for y in range(sy, wy):
                    t = (y - sy) / max(1, (wy - 1) - sy)
                    bx = round(slx + t * (wrx - slx))
                    for dx in (-1, 0, 1):
                        if (bx + dx, y) in torso_mask:
                            col = LEATHER_DP if dx == -1 else (GOLD_HI if (dx == 0 and y % 3 == 0) else LEATHER_MID)
                            sf(ci, bx + dx, y, col)
                for x in range(wlx, wrx + 1):
                    sf(ci, x, wy, GOLD_HI if abs(x - (wlx + wrx) // 2) <= 1 else LEATHER_SH)

            elif ci == 2:  # Sobretudo de Capitão (recolorable custom_marine_v12 trench coat)
                draw_cape_back(ci, sy, sbot + 4, lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[3]))
                m128 = transform_v12_slice_to_128(marine_src, bi)
                mpx = m128.load()
                chin_y_coat = body_anchors[key]["chinY"] - 1
                ankle_y = body_anchors[key]["ankleY"]
                for y in range(chin_y_coat, ankle_y):
                    for x in range(28, 98):
                        r, g, b, a = mpx[x, y]
                        if a < 128:
                            continue
                        if r > 155 and g > 95 and b > 55 and (r - b) > 45 and (g - b) > 25 and not (r > 180 and g > 140 and b < 70):
                            continue
                        if y > wy + 2 and 44 <= x <= 84 and (r > 140 and g > 140 and b > 145):
                            continue
                        if max(r, g, b) < 34:
                            col = INK
                        elif (r > 175 and g > 115 and b < 90) or (b > r + 18 and r < 110):
                            col = rgba(SECONDARY_RAMP[0 if (r > 200 or b > 120) else 1])
                        else:
                            luma = (r + g + b) / 3.0
                            col = rgba(PRIMARY_RAMP[0] if luma > 215 else (PRIMARY_RAMP[1] if luma > 175 else (PRIMARY_RAMP[2] if luma > 120 else PRIMARY_RAMP[3])))
                        sf(ci, x, y, col)
                clean_small_specks(ci, 10)

            elif ci == 3:  # Capa de Capitão Pirata (custom_coat_v12.png)
                stamp_coat_v12(ci, CELL - 1, mode="pirate")
                clean_small_specks(ci, 6)

            elif ci == 4:  # CASACO "JUSTIÇA" DA MARINHA (custom_marine_v12.png)
                m128 = transform_v12_slice_to_128(marine_src, bi)
                mpx = m128.load()
                chin_y_coat = body_anchors[key]["chinY"] - 1
                ankle_y = body_anchors[key]["ankleY"]
                for y in range(chin_y_coat, ankle_y):
                    for x in range(28, 98):
                        r, g, b, a = mpx[x, y]
                        if a < 128:
                            continue
                        if r > 155 and g > 95 and b > 55 and (r - b) > 45 and (g - b) > 25 and not (r > 180 and g > 140 and b < 70):
                            continue
                        if y > wy + 2 and 44 <= x <= 84 and (r > 140 and g > 140 and b > 145):
                            continue
                        if max(r, g, b) < 34:
                            col = INK
                        elif r > 175 and g > 115 and b < 90:
                            col = GOLD_HI if r > 215 else GOLD_MID
                        elif r > 115 and g > 75 and b < 60:
                            col = GOLD_SH
                        elif b > r + 18 and r < 110:
                            col = NAVY_HI if b > 120 else (NAVY_MID if b > 80 else NAVY_SH)
                        elif r > 140 and g > 140 and b > 145:
                            luma = (r + g + b) / 3.0
                            col = WHITE_HI if luma > 225 else (WHITE_MID if luma > 185 else WHITE_SH)
                        else:
                            col = NAVY_SH
                        sf(ci, x, y, col)
                clean_small_specks(ci, 10)

            elif ci == 5:  # Manto de Pele de Inverno (custom_coat_v12 + plush fur collar)
                draw_cape_back(ci, sy, sbot + 5, lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[3]))
                stamp_coat_v12(ci, sbot + 6, mode="fur")
                clean_small_specks(ci, 6)

            elif ci == 6:  # Haori de Wano (custom_wano_v12 upper haori)
                draw_cape_back(ci, sy, sbot + 2, lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[3]))
                w128 = transform_v12_slice_to_128(wano_src, bi)
                wpx = w128.load()
                chin_y_coat = body_anchors[key]["chinY"] - 1
                for y in range(chin_y_coat, sbot + 2):
                    for x in range(30, 96):
                        r, g, b, a = wpx[x, y]
                        if a < 128:
                            continue
                        if r > 155 and g > 95 and b > 55 and (r - b) > 45 and (g - b) > 25:
                            continue
                        if max(r, g, b) < 34:
                            col = INK
                        elif r > 155 and g > 115 and b < 75:
                            col = rgba(SECONDARY_RAMP[0 if r > 205 else 1])
                        elif r > b + 20 and r > 90:
                            col = rgba(PRIMARY_RAMP[0] if r > 195 else (PRIMARY_RAMP[1] if r > 150 else (PRIMARY_RAMP[2] if r > 105 else PRIMARY_RAMP[3])))
                        else:
                            col = rgba(SECONDARY_RAMP[1])
                        sf(ci, x, y, col)
                clean_small_specks(ci, 6)

            else:  # Jaleco Longo de Médico / Cientista (white custom_coat_v12)
                draw_cape_back(ci, sy, sbot + 5, lambda x, y, lx, rx, t: WHITE_SH)
                stamp_coat_v12(ci, sbot + 6, mode="lab")
                clean_small_specks(ci, 6)

    return front, back


# ---------------------------------------------------------------------------
# 7. Weapons (6x3) — Col 0 on real 92a1533 fist; Cols 1..5 from mugen_weapons_ef8b4eb
# ---------------------------------------------------------------------------
def build_weapons_sheet(body_imgs, body_anchors, body_parts, sheet_hands=None):
    """All 18 class elements / weapons x 3 bodies (6 cols x 9 rows, row = tier * 3 + bi)."""
    wpn_src = SRC_DIR / "custom_weapons_v12.png"
    src18 = Image.open(wpn_src).convert("RGBA")
    assert src18.size == (CELL * 6, CELL * 3), f"Expected {(CELL * 6, CELL * 3)}, got {src18.size}"

    if sheet_hands is None:
        sheet_hands = build_hands_sheet()

    sheet = Image.new("RGBA", (CELL * 6, CELL * 9), (0, 0, 0, 0))
    sp = sheet.load()

    def put(col, row, x, y, color):
        if 0 <= x < CELL and 0 <= y < CELL:
            sp[col * CELL + x, row * CELL + y] = color

    # Col 0 (Lutador): Stylish wristbands / bracers on both wrists (leaving fists & fingers cleanly visible!)
    haki_hi, haki_mid, haki_dk, haki_rim = (152, 92, 194, 255), (88, 44, 128, 255), (42, 18, 68, 255), (234, 184, 68, 255)
    for bi in range(3):
        hcell = crop_cell(sheet_hands, bi, 0)
        hpx = hcell.load()
        hand_pts = [(x, y) for y in range(CELL) for x in range(CELL) if hpx[x, y][3] >= 128]
        near_pts = [(x, y) for x, y in hand_pts if x < 70]
        far_pts = [(x, y) for x, y in hand_pts if x >= 70]

        for group in (near_pts, far_pts):
            if not group:
                continue
            gx0 = min(x for x, _ in group)
            gx1 = max(x for x, _ in group)
            gy0 = min(y for _, y in group)
            gy1 = max(y for _, y in group)

            # Identify wrist region (bottom-left of nearHand, bottom 3px of farHand)
            def is_wrist(x, y):
                if group is near_pts:
                    return (x <= gx0 + 3 and y >= gy0 + 2) or (y >= gy1 - 2 and x <= gx0 + 5)
                return y >= gy1 - 2

            def is_cuff(x, y):
                if group is near_pts:
                    return (x <= gx0 + 4 and y >= gy0 + 1) or (y >= gy1 - 3 and x <= gx0 + 6)
                return y >= gy1 - 3

            # Tier 0 (row = 0 * 3 + bi): Pulseira / Atadura de Pulso (clean red+gold martial wristband, no checkerboard!)
            for x, y in group:
                if is_wrist(x, y):
                    col = RED_HI if (y == gy1 - 2 or x == gx0 + 2) else (RED_MID if y == gy1 - 1 else RED_SH)
                    put(0, 0 * 3 + bi, x, y, col)
            if group is near_pts:
                put(0, 0 * 3 + bi, gx0, gy1 + 1, RED_MID)
                put(0, 0 * 3 + bi, gx0 - 1, gy1 + 2, RED_SH)

            # Tier 1 (row = 1 * 3 + bi): Pulseira de Couro & Ferro + Soco-Inglês sutil nos nós
            for x, y in group:
                if is_wrist(x, y):
                    is_stud = (x + y) % 2 == 0 and y == gy1 - 1
                    col = STEEL_HI if is_stud else (LEATHER_MID if y <= gy1 - 1 else LEATHER_SH)
                    put(0, 1 * 3 + bi, x, y, col)
                elif x == gx1 and gy0 + 1 <= y <= gy1 - 2:
                    put(0, 1 * 3 + bi, x, y, STEEL_HI if y % 2 == 0 else STEEL_MID)

            # Tier 2 (row = 2 * 3 + bi): Braceletes de Haki (dark purple & gold armored wrist bracers)
            for x, y in group:
                if is_cuff(x, y):
                    if y == gy1 - 3 or (group is near_pts and x == gx0 + 4):
                        col = haki_rim  # gold trim edge
                    elif x >= (gx0 + gx1) // 2 or y == gy1 - 2:
                        col = haki_hi
                    else:
                        col = haki_mid
                    put(0, 2 * 3 + bi, x, y, col)
                elif x == gx1 and gy0 + 1 <= y <= gy1 - 2:
                    put(0, 2 * 3 + bi, x, y, haki_hi if y % 2 == 0 else haki_mid)

    # Cols 1..5: Per-body aligned placements from Nano Banana custom_weapons_v12.png
    # Relative to medium (bi=1): slim shifts (+1, 0), heavy shifts (-2, 0) on waist/hip or (-2, -1) on back, (+2, 0) on frontFoot
    for col in range(1, 6):
        for tier in range(3):
            cell_im = crop_cell(src18, col, tier)
            is_boot = (col == 5 and tier == 1)
            is_back = (col == 1 and tier == 2) or (col == 2 and tier in (1, 2)) or (col == 3 and tier == 2) or (col == 4 and tier == 2)
            for bi in range(3):
                if bi == 0:
                    dx, dy = (1, 0)
                elif bi == 1:
                    dx, dy = (0, 0)
                else:
                    if is_boot:
                        dx, dy = (2, 0)
                    elif is_back:
                        dx, dy = (-2, -1)
                    else:
                        dx, dy = (-2, 0)
                sheet.paste(cell_im, (col * CELL + dx, (tier * 3 + bi) * CELL + dy), cell_im)

    return sheet


# ---------------------------------------------------------------------------
# 8. Compose & Save 3 v10 Visual QA Contact Sheets (128x128)
# ---------------------------------------------------------------------------
def build_contact_sheets(sheets, meta):
    QA_DIR.mkdir(parents=True, exist_ok=True)
    R_NAVY   = [(96,152,240),(44,92,186),(24,54,126),(14,32,78)]
    R_WHITE  = [(250,252,255),(220,226,238),(172,182,202),(116,128,150)]
    R_RED    = [(244,96,86),(194,44,44),(132,22,26),(80,12,16)]
    R_GOLD   = [(255,220,110),(224,168,42),(158,108,20),(96,62,12)]
    R_TEAL   = [(118,222,236),(48,158,178),(26,102,124),(14,60,78)]
    HAIR_BLK = [(84,88,104),(48,52,64),(28,30,40),(16,18,26)]
    HAIR_GLD = [(255,232,126),(234,188,62),(176,128,28),(114,78,16)]
    EYE_BLU  = [(126,214,255),(46,146,220),(24,88,152),(14,48,90)]
    EYE_BRN  = [(154,116,84),(104,72,48),(66,42,28),(36,22,14)]
    BG = (20, 30, 46, 255)
    clip_y_hat = 60

    def comp(bi, eye=0, hair=-1, beard=-1, hat=-1, acc=-1, top=-1, bot=-1, coat=-1, wpn=None,
             skin_r=SKIN_RAMP, hair_r=HAIR_BLK, eye_r=EYE_BLU, pri_r=R_RED, bot_r=R_NAVY, sec_r=R_GOLD):
        key = BODY_KEYS[bi]
        hx, hy = meta["headOffsetByBody"][key]
        wx, wy = meta["handOffsetByBody"][key]
        c = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        cmap = {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)}
        bmap = {**make_ramp_map(PRIMARY_RAMP, bot_r), **make_ramp_map(SECONDARY_RAMP, sec_r)}
        smap = make_ramp_map(SKIN_RAMP, skin_r)
        hmap = {**smap, **make_ramp_map(PRIMARY_RAMP, hair_r)}
        under_hat_map = {0: 1, 1: 1, 2: 1, 7: 9, 9: 9, 10: 9, 12: 9}
        eff_hair = under_hat_map.get(hair, hair) if (hat >= 0 and hair >= 0) else hair
        hat_clip = (56 if bi == 2 else 58) if hat >= 0 else None
        if coat >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["coats_back"], coat, bi), 0, 0, cmap)
        if eff_hair >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["hairs"], eff_hair, bi * 2 + 1), 0, 0, hmap, clip_top_y=hat_clip)
        apply_layer_with_swap(c, crop_cell(sheets["bodies"], bi, 0), 0, 0, smap)
        if bot >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["bottoms"], bot, bi), 0, 0, bmap)
        if top >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["tops"], top, bi), 0, 0, cmap)
        if coat >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["coats"], coat, bi), 0, 0, cmap)
        if hat >= 0 or eff_hair < 0:
            apply_layer_with_swap(c, crop_cell(sheets["heads"], bi, 0), 0, 0, smap)
        if eff_hair >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["hairs"], eff_hair, bi * 2), 0, 0, hmap, clip_top_y=hat_clip)
        if top in (-1, 0, 1, 3, 4, 7, 9) and coat not in (3, 4):
            apply_layer_with_swap(c, crop_cell(sheets["front_arms"], bi, 0), 0, 0, smap)
        apply_layer_with_swap(c, crop_cell(sheets["hands"], bi, 0), 0, 0, smap)
        if acc >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["accessories"], acc, 0), hx, hy, make_ramp_map(SECONDARY_RAMP, sec_r))
        if hat >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["hats"], hat, bi), 0, 0, None)
        if wpn is not None:
            wc, wr = wpn
            is_boot = wc == 5 and wr == 1
            is_fist = wc == 0
            is_front_hip = (wc == 2 and wr == 0) or (wc == 5 and wr == 0)
            behind_x = None if (is_boot or is_fist or is_front_hip) else meta["weaponBehindMaxXByBody"][key]
            apply_layer_with_swap(c, crop_cell(sheets["weapons"], wc, wr * 3 + bi), 0, 0, None, behind_max_x=behind_x)
        return add_outline(c, OUTLINE)

    def face_zoom(im, hx, hy, sz=24, mult=5):
        fx = max(0, min(CELL - sz, round(63 - sz / 2)))
        fy = max(0, min(CELL - sz, round(60 - sz / 2)))
        return im.crop((fx, fy, fx + sz, fy + sz)).resize((sz * mult, sz * mult), Image.NEAREST)

    # Sheet 1: qa_bodies_faces_128.png (side-by-side vs yamato_ally.png & luffy.png + 8 eyes x 3 bodies)
    s1 = Image.new("RGBA", (8 * 136, 260 + 3 * 150 + 20), BG)
    d1 = ImageDraw.Draw(s1)
    refs = []
    for lbl, fname in [("REF: luffy.png", "luffy.png"), ("REF: yamato_ally.png", "yamato_ally.png")]:
        p = SPRITES_DIR / fname
        if p.exists():
            refs.append((lbl, Image.open(p).convert("RGBA")))
    showcase = [
        ("128 slim e0 h6",   comp(0, eye=0, hair=6, top=1, bot=2, wpn=(1, 1), eye_r=EYE_BLU, pri_r=R_RED)),
        ("128 med e0 h2",    comp(1, eye=0, hair=2, hat=5, top=1, bot=0, coat=0, wpn=(0, 2), eye_r=EYE_BRN)),
        ("128 med Marine",   comp(1, eye=1, hair=1, hat=11, top=6, bot=4, coat=4, wpn=(1, 2), eye_r=EYE_BLU)),
        ("128 heavy e6 h0",  comp(2, eye=6, hair=0, top=4, bot=3, coat=2, wpn=(3, 2), eye_r=R_RED)),
        ("128 med e3 h9",    comp(1, eye=3, hair=9, acc=0, top=7, bot=6, wpn=(1, 0), eye_r=EYE_BLU, hair_r=HAIR_GLD)),
    ]
    x_cur = 10
    for lbl, rim in refs:
        scale = min(130 / max(1, rim.width), 210 / max(1, rim.height))
        rw, rh = max(1, int(rim.width * scale)), max(1, int(rim.height * scale))
        rim2 = rim.resize((rw, rh), Image.NEAREST)
        s1.alpha_composite(rim2, (x_cur + (130 - rw) // 2, 224 - rh))
        d1.text((x_cur + 4, 6), lbl, fill=(255, 226, 128, 255))
        x_cur += 136
    for lbl, im in showcase:
        im_c = im.crop((24, 16, 104, 124)).resize((120, 162), Image.NEAREST)
        s1.alpha_composite(im_c, (x_cur + 6, 224 - 162))
        d1.text((x_cur + 6, 6), lbl, fill=(120, 255, 160, 255))
        x_cur += 136
    for bi, bk in enumerate(BODY_KEYS):
        hx, hy = meta["headOffsetByBody"][bk]
        for ei in range(8):
            im = comp(bi, eye=ei, hair=(6 if bi == 1 else -1), top=1, bot=2, eye_r=EYE_BLU)
            x0, y0 = ei * 136 + 4, 250 + bi * 150
            s1.alpha_composite(face_zoom(im, hx, hy, sz=32, mult=4), (x0, y0))
            d1.text((x0 + 8, y0 + 132), f"{bk} eye{ei}", fill=(220, 235, 255, 255))
    s1.save(QA_DIR / "qa_bodies_faces_128.png")

    # Sheet 2: qa_bodies_outfits_128.png (12 tops, 8 bottoms, 8 coats, 14 hats, 10 beards, 12 acc)
    tw, th = 128, 148
    s2 = Image.new("RGBA", (8 * tw, 6 * th + 12), BG)
    d2 = ImageDraw.Draw(s2)
    for ti in range(12):
        bi = ti % 3
        im = comp(bi, eye=0, hair=0, top=ti, bot=2, pri_r=R_RED, sec_r=R_GOLD)
        c = im.crop((32, 24, 96, 122)).resize((92, 140), Image.NEAREST)
        x0, y0 = (ti % 8) * tw + 16, (ti // 8) * th + 2
        s2.alpha_composite(c, (x0, y0))
        d2.text((x0, y0 + 126), f"top{ti} {BODY_KEYS[bi][0]}", fill=(255, 226, 128, 255))
    for pi in range(8):
        im = comp(pi % 3, eye=0, hair=1, top=0, bot=pi, bot_r=R_NAVY, sec_r=R_GOLD)
        c = im.crop((34, 48, 94, 122)).resize((104, 128), Image.NEAREST)
        x0, y0 = pi * tw + 12, 2 * th + 2
        s2.alpha_composite(c, (x0, y0))
        d2.text((x0 + 8, y0 + 128), f"bot{pi}", fill=(170, 235, 255, 255))
    for ci in range(8):
        im = comp(1, eye=0, hair=2, top=6 if ci == 4 else 1, bot=4 if ci == 4 else 2, coat=ci, pri_r=R_RED, sec_r=R_GOLD)
        c = im.crop((24, 24, 104, 122)).resize((106, 130), Image.NEAREST)
        x0, y0 = ci * tw + 10, 3 * th + 2
        s2.alpha_composite(c, (x0, y0))
        d2.text((x0 + 8, y0 + 128), f"coat{ci}", fill=(200, 255, 190, 255))
    # Row 4: Marine coat back showing 正義 kanji + 7 hats
    coat4_back = add_outline(crop_cell(sheets["coats_back"], 4, 1), OUTLINE).crop((24, 34, 104, 114)).resize((112, 112), Image.NEAREST)
    s2.alpha_composite(coat4_back, (8, 4 * th + 10))
    d2.text((12, 4 * th + 126), "coat4_back", fill=(255, 190, 190, 255))
    for hi in range(7):
        im = comp(1, eye=0, hair=2, hat=hi * 2, top=3, bot=2)
        c = im.crop((32, 12, 96, 76)).resize((112, 112), Image.NEAREST)
        x0, y0 = (hi + 1) * tw + 8, 4 * th + 10
        s2.alpha_composite(c, (x0, y0))
        d2.text((x0 + 12, y0 + 116), f"hat{hi*2}", fill=(255, 226, 128, 255))
    # Row 5: odd hats + beards/acc sample
    for hi in range(7):
        im = comp(1, eye=0, hair=2, hat=hi * 2 + 1, beard=hi, acc=hi, top=3, bot=2, sec_r=R_TEAL)
        c = im.crop((32, 12, 96, 76)).resize((112, 112), Image.NEAREST)
        x0, y0 = hi * tw + 8, 5 * th + 10
        s2.alpha_composite(c, (x0, y0))
        d2.text((x0 + 8, y0 + 116), f"h{hi*2+1}/b{hi}/a{hi}", fill=(200, 235, 255, 255))
    s2.save(QA_DIR / "qa_bodies_outfits_128.png")

    # Sheet 3: qa_weapons_all_bodies_128.png (all 9 Lutador hand variants + 15 other weapons across slim/medium/heavy)
    s3 = Image.new("RGBA", (9 * 132, 4 * 140), BG)
    d3 = ImageDraw.Draw(s3)
    for tier in range(3):
        for bi in range(3):
            slot = tier * 3 + bi
            im = comp(bi, eye=0, hair=2, top=1, bot=2, wpn=(0, tier))
            c = im.crop((16, 16, 118, 124)).resize((118, 125), Image.NEAREST)
            x0, y0 = slot * 132 + 6, 4
            s3.alpha_composite(c, (x0, y0))
            d3.text((x0 + 6, y0 + 124), f"w(0,{tier}) {BODY_KEYS[bi][0]}", fill=(255, 226, 128, 255))
    idx = 0
    for row in range(3):
        for col in range(1, 6):
            bi = (col + row) % 3
            im = comp(bi, eye=0, hair=2, top=1, bot=2, wpn=(col, row))
            c = im.crop((16, 16, 118, 124)).resize((118, 125), Image.NEAREST)
            x0, y0 = (idx % 9) * 132 + 6, (1 + idx // 9) * 140 + 4
            s3.alpha_composite(c, (x0, y0))
            d3.text((x0 + 6, y0 + 124), f"w({col},{row}) {BODY_KEYS[bi][0]}", fill=(160, 255, 200, 255))
            idx += 1
    for bi in range(3):
        im = comp(bi, eye=0, hair=2, top=1, bot=2, wpn=(5, 1))
        c = im.crop((16, 16, 118, 124)).resize((118, 125), Image.NEAREST)
        x0, y0 = (idx % 9) * 132 + 6, (1 + idx // 9) * 140 + 4
        s3.alpha_composite(c, (x0, y0))
        d3.text((x0 + 6, y0 + 124), f"boot {BODY_KEYS[bi][0]}", fill=(255, 180, 140, 255))
        idx += 1
    s3.save(QA_DIR / "qa_weapons_all_bodies_128.png")

    # Sheet 4: qa_hats_128.png (all 14 hats across slim/medium/heavy)
    s4 = Image.new("RGBA", (7 * 132, 2 * 140), BG)
    d4 = ImageDraw.Draw(s4)
    for hi in range(14):
        bi = hi % 3
        hx, hy = meta["headOffsetByBody"][BODY_KEYS[bi]]
        im = comp(bi, eye=0, hair=2, hat=hi, top=1, bot=2)
        x0, y0 = (hi % 7) * 132 + 4, (hi // 7) * 140 + 4
        s4.alpha_composite(face_zoom(im, hx, hy, sz=40, mult=3), (x0, y0))
        d4.text((x0 + 10, y0 + 122), f"hat{hi} {BODY_KEYS[bi][0]}", fill=(255, 226, 128, 255))
    s4.save(QA_DIR / "qa_hats_128.png")
    print(f"Saved 4 v10 128x128 QA contact sheets to {QA_DIR}")


def main():
    OUT_CUSTOMIZER.mkdir(parents=True, exist_ok=True)
    sheet_bodies, body_imgs, body_anchors, body_parts, body_tone_maps = build_bodies_and_segment()

    # Exact calibrated offsets matching custom_bodies_v12 128x128 skulls & waist anchors
    head_offsets = {
        "slim": [0, 0],
        "medium": [0, 0],
        "heavy": [-1, -2],
    }
    med_waist = body_anchors["medium"]["waistSpan"]
    hand_offsets = {
        "slim": [body_anchors["slim"]["waistSpan"][0] - med_waist[0], body_anchors["slim"]["waistY"] - body_anchors["medium"]["waistY"]],
        "medium": [0, 0],
        "heavy": [body_anchors["heavy"]["waistSpan"][0] - med_waist[0], body_anchors["heavy"]["waistY"] - body_anchors["medium"]["waistY"]],
    }
    weapon_behind_max_x = {
        "slim": body_anchors["slim"]["waistSpan"][1],
        "medium": body_anchors["medium"]["waistSpan"][1],
        "heavy": body_anchors["heavy"]["waistSpan"][1],
    }
    print("headOffsetByBody:", head_offsets)
    print("handOffsetByBody:", hand_offsets)
    print("weaponBehindMaxXByBody:", weapon_behind_max_x)

    face_safe = compute_face_safe_mask(body_imgs, head_offsets)
    print(f"face_safe_mask: {len(face_safe)} interior pixels shared across slim/medium/heavy")

    sheet_front_arms = build_front_arms_sheet(body_imgs)
    sheet_heads = build_heads_sheet(body_imgs, body_anchors)
    sheet_hands = build_hands_sheet()
    sheet_eyes = build_eyes_sheet(face_safe)
    sheet_beards = build_beards_sheet()
    sheet_acc = build_accessories_sheet()
    sheet_hairs = build_hairs_sheet(body_imgs, head_offsets, body_anchors)
    sheet_hats = build_hats_sheet()
    sheet_tops = build_tops_sheet(body_anchors, body_parts, body_tone_maps)
    sheet_bottoms = build_bottoms_sheet(body_anchors, body_parts, body_tone_maps)
    sheet_coats, sheet_coats_back = build_coats_sheets(body_anchors, body_parts)
    sheet_weapons = build_weapons_sheet(body_imgs, body_anchors, body_parts, sheet_hands)

    from collections import deque

    def clean_stray_islands(im, max_island_px=6, min_dist_sq=9):
        cols = im.width // CELL
        rows = im.height // CELL
        px = im.load()
        removed = 0
        for r in range(rows):
            for c in range(cols):
                vis = set()
                islands = []
                for y in range(CELL):
                    for x in range(CELL):
                        if (x, y) in vis:
                            continue
                        if px[c * CELL + x, r * CELL + y][3] < 128:
                            continue
                        q = deque([(x, y)])
                        vis.add((x, y))
                        comp = []
                        while q:
                            cx, cy = q.popleft()
                            comp.append((cx, cy))
                            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                                nx, ny = cx + dx, cy + dy
                                if 0 <= nx < CELL and 0 <= ny < CELL and (nx, ny) not in vis:
                                    if px[c * CELL + nx, r * CELL + ny][3] >= 128:
                                        vis.add((nx, ny))
                                        q.append((nx, ny))
                        islands.append(comp)
                if len(islands) <= 1:
                    continue
                main_comp = max(islands, key=len)
                if len(main_comp) <= max_island_px:
                    continue
                for comp in islands:
                    if comp is main_comp or len(comp) > max_island_px:
                        continue
                    near = False
                    for x1, y1 in comp:
                        for x2, y2 in main_comp:
                            if (x1 - x2) ** 2 + (y1 - y2) ** 2 <= min_dist_sq:
                                near = True
                                break
                        if near:
                            break
                    if not near:
                        for x1, y1 in comp:
                            px[c * CELL + x1, r * CELL + y1] = (0, 0, 0, 0)
                            removed += 1
        return removed

    sheets = {
        "bodies": sheet_bodies,
        "front_arms": sheet_front_arms,
        "heads": sheet_heads,
        "hands": sheet_hands,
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
    for clean_key in ("tops", "bottoms", "coats", "coats_back", "hats", "weapons"):
        n_rm = clean_stray_islands(sheets[clean_key])
        if n_rm:
            print(f"Cleaned {n_rm} stray pixels from sheet_{clean_key}.png")
    for name, im in sheets.items():
        out_path = OUT_CUSTOMIZER / f"sheet_{name}.png"
        im.save(out_path)
        print(f"Saved {out_path.name} {im.size}")

    meta = {
        "cellSize": CELL,
        "ramps": {
            "skin": [list(c) for c in SKIN_RAMP],
            "primary": [list(c) for c in PRIMARY_RAMP],
            "secondary": [list(c) for c in SECONDARY_RAMP],
        },
        "bodies": body_anchors,
        "headOffsetByBody": head_offsets,
        "handOffsetByBody": hand_offsets,
        "weaponBehindMaxXByBody": weapon_behind_max_x,
    }
    (OUT_CUSTOMIZER / "anchors.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("Saved anchors.json (cellSize=128)")

    build_contact_sheets(sheets, meta)


if __name__ == "__main__":
    main()
