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

CELL = 80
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

# Authentic 92a1533 placement offsets into 80x80 (feet y=62 -> 74; all right facial edges x=45)
BODY_SHIFTS = {
    "slim": (9, 12),
    "medium": (8, 12),
    "heavy": (8, 12),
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


def crop_cell(sheet, col, row=0):
    return sheet.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))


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
# 1. Authentic 92a1533 Organic Bodies (ZERO chest suspender stripes)
# ---------------------------------------------------------------------------
def build_bodies_and_segment():
    src_sheet = Image.open(SRC_DIR / "mugen_bodies_92a1533.png").convert("RGBA")
    skin_rgb_to_idx = {c: i for i, c in enumerate(SKIN_RAMP)}
    dark_set = {DARK_HI[:3], DARK_MID[:3], DARK_SH[:3]}

    sheet_bodies = Image.new("RGBA", (CELL * 3, CELL), (0, 0, 0, 0))
    body_imgs = {}
    body_anchors = {}
    body_parts = {}
    body_tone_maps = {}

    # Verified anatomy bounds in 80x80 (directly from 92a1533 shifted by BODY_SHIFTS)
    head_bounds_cfg = {
        "slim":   (21, 30),  # orig 9..18 + 12
        "medium": (19, 28),  # orig 7..16 + 12
        "heavy":  (17, 26),  # orig 5..14 + 12
    }
    anatomy_cfg = {
        "slim":   {"shoulderY": 33, "armpitY": 40, "waistY": 46, "shortsBotY": 58, "ankleY": 70, "botY": 74},
        "medium": {"shoulderY": 31, "armpitY": 39, "waistY": 46, "shortsBotY": 58, "ankleY": 70, "botY": 74},
        "heavy":  {"shoulderY": 28, "armpitY": 39, "waistY": 45, "shortsBotY": 58, "ankleY": 70, "botY": 74},
    }

    for bi, key in enumerate(BODY_KEYS):
        dx, dy = BODY_SHIFTS[key]
        fixes = STRAY_DARK_FIXES[key]
        src_cell = src_sheet.crop((bi * 64, 0, (bi + 1) * 64, 64))
        sp = src_cell.load()

        canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        dp = canvas.load()
        for sy in range(64):
            for sx in range(64):
                col = fixes.get((sx, sy), sp[sx, sy])
                if col[3] < 128:
                    continue
                tx, ty = sx + dx, sy + dy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    dp[tx, ty] = (col[0], col[1], col[2], 255)

        hy0, chin_y = head_bounds_cfg[key]
        head_rows = [
            (y, [x for x in range(CELL) if dp[x, y][3] > 0])
            for y in range(hy0, chin_y + 1)
        ]
        head_rows = [(y, xs) for y, xs in head_rows if xs]
        hx0 = min(min(xs) for _, xs in head_rows)
        hx1 = max(max(xs) for _, xs in head_rows)

        # Gently smooth ONLY the facial interior (preserving ear shadow hx0..hx0+1 and chin underside)
        for y, xs in head_rows:
            xl, xr = min(xs), max(xs)
            dy_h = y - hy0
            if dy_h < 2:
                continue
            if y == chin_y:
                # Sculpt a crisp chin rim so the jaw stops cleanly above the neck
                for x in xs:
                    rgb = dp[x, y][:3]
                    if rgb not in skin_rgb_to_idx:
                        continue
                    if x <= xl + 1 or x >= xr:
                        if rgb in (SKIN_RAMP[0], SKIN_RAMP[1]):
                            dp[x, y] = rgba(SKIN_RAMP[2])
                    elif rgb == SKIN_RAMP[0]:
                        dp[x, y] = rgba(SKIN_RAMP[1])
                continue
            # Clean lit right cheek rim on brow/eye/cheek rows (m_y=22..25) for a crisp 1px skin buffer next to the far eye
            if 3 <= dy_h <= 6 and dp[xr, y][:3] in (SKIN_RAMP[2], SKIN_RAMP[3]):
                dp[xr, y] = rgba(SKIN_RAMP[1])
            for x in xs:
                if x <= xl + 1 or x >= xr:
                    continue
                # Preserve upper-right anime cel lighting across the smooth 3/4-right face plane
                if dy_h <= 4 and x >= hx0 + 4:
                    dp[x, y] = rgba(SKIN_RAMP[0])
                elif dy_h >= (chin_y - hy0 - 1) and x <= xl + 2:
                    dp[x, y] = rgba(SKIN_RAMP[2])
                elif dp[x, y][:3] not in (SKIN_RAMP[0], SKIN_RAMP[1]):
                    dp[x, y] = rgba(SKIN_RAMP[1])

        # Cast subtle anatomical under-jaw shadow on the neck row (y == chin_y + 1)
        neck_y = chin_y + 1
        if 0 <= neck_y < CELL:
            neck_lit_x = hx1 - 3
            for x in range(max(0, hx0), min(CELL, hx1 + 1)):
                if dp[x, neck_y][3] == 0:
                    continue
                rgb = dp[x, neck_y][:3]
                if rgb in (SKIN_RAMP[0], SKIN_RAMP[1]):
                    dp[x, neck_y] = rgba(SKIN_RAMP[2] if x >= neck_lit_x else SKIN_RAMP[3])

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

        # Compute anchor coordinates
        wy = anatomy_cfg[key]["waistY"]
        sbot = anatomy_cfg[key]["shortsBotY"]
        sy_top = anatomy_cfg[key]["shoulderY"]
        waist_xs = sorted(x for x, y in parts["shorts"] if y in (wy, wy + 1))
        wx0, wx1 = (waist_xs[0], waist_xs[-1]) if waist_xs else (36, 44)
        torso_chest = sorted(x for x, y in parts["torso"] if y == sy_top + 4)
        chest_cx = ((torso_chest[0] + torso_chest[-1]) // 2) if torso_chest else (wx0 + wx1) // 2

        fh_pts = [(x, y) for x, y in parts["far_hand"] if dp[x, y][:3] in skin_rgb_to_idx] or list(parts["far_hand"])
        nh_pts = [(x, y) for x, y in parts["near_hand"] if dp[x, y][:3] in skin_rgb_to_idx] or list(parts["near_hand"])
        rh_x = round(sum(x for x, _ in fh_pts) / len(fh_pts))
        rh_y = round(sum(y for _, y in fh_pts) / len(fh_pts))
        lh_x = round(sum(x for x, _ in nh_pts) / len(nh_pts))
        lh_y = round(sum(y for _, y in nh_pts) / len(nh_pts))
        ff_pts = list(parts["far_foot"])
        ff_x = round(sum(x for x, _ in ff_pts) / len(ff_pts)) if ff_pts else wx1

        anc = {
            "key": key,
            "topY": hy0,
            "bottomY": anatomy_cfg[key]["botY"],
            "headBox": [hx0, hy0, hx1, chin_y],
            "headCenter": [41, (hy0 + chin_y) // 2],
            "faceCenterX": 41,
            "eyeY": hy0 + 4,
            "mouthY": hy0 + 7,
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


def segment_mugen_body(canvas, key, cfg, dark_set):
    """Read-only anatomical mask extraction using real armpit gaps & shorts mass."""
    px = canvas.load()
    sy = cfg["shoulderY"]
    ay = cfg["armpitY"]
    wy = cfg["waistY"]
    sbot = cfg["shortsBotY"]
    bot_y = cfg["botY"]

    # Real shorts pixels (central dark charcoal + interior INK belt/crotch inside waist..sbot)
    shorts_cand = {
        (x, y)
        for y in range(wy, sbot + 1)
        for x in range(28, 52)
        if px[x, y][3] > 0 and (px[x, y][:3] in dark_set or px[x, y] == INK)
    }
    # Keep central 4-connected shorts mass so hand outlines never merge into shorts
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

    # Lower waist bounds from real shorts top
    wx0, wx1 = shorts_rows.get(wy, shorts_rows.get(wy + 1, (36, 44)))
    wcx = (wx0 + wx1) // 2

    # Strict anatomical torso clamps per body (prevents torso spilling into forearm when INK is missing)
    def get_torso_clamps(y):
        if key == "slim":
            if y <= 35:
                return 37, 44
            if y <= 41:
                return 38, 45
            return 39, 45
        if key == "medium":
            if y <= 33:
                return 36, 44
            if y <= 35:
                return 36, 45
            return 37, 45
        # heavy
        if y <= 35:
            return 34, 46
        if y <= 39:
            return 35, 46
        return 35, 45

    # Arm-vs-torso split below armpits via real transparent armpit gap (left) and strict seam clamp (right)
    def find_gap_split(y):
        xs = [x for x in range(CELL) if px[x, y][3] > 0]
        tl_min, tr_max = get_torso_clamps(y)
        if not xs:
            return tl_min, tr_max
        lx = wcx
        if px[lx, y][3] == 0:
            for d in range(1, 6):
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
            if tr >= wcx + 2 and px[tr + 1, y] == INK:
                break
            tr += 1
        return max(tl_min, tl), min(tr_max, tr)

    # Exact calibrated deltoid shoulder-to-armpit lines per body (natural sleeveless cut)
    deltoid_cfg = {
        # (left_shoulder_x, left_armpit_x, right_shoulder_x, right_armpit_x)
        "slim":   (37, 39, 44, 45),
        "medium": (36, 38, 44, 45),
        "heavy":  (34, 36, 46, 45),
    }
    lsx, lax, rsx, rax = deltoid_cfg[key]

    # Measure armpit row torso bounds if transparent gap exists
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
            # Clean curved deltoid line from shoulder corner inward slightly to armpit
            tl_cut = max(tl_min, round(lsx + t * (lax - lsx)))
            tr_cut = min(tr_max, round(rsx + t * (rax - rsx)))
            # Trust tighter real INK seam on torso sides when present!
            ink_r = [x for x in xs if wcx + 2 <= x <= tr_max + 1 and px[x, y] == INK]
            if ink_r and y >= sy + 4:
                tr_cut = min(tr_cut, ink_r[0] - 1)
            ink_l = [x for x in xs if tl_min - 1 <= x <= wcx - 2 and px[x, y] == INK]
            if ink_l and y >= sy + 5:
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

    # Hands (below wy, strictly outside central shorts bounding spans)
    near_hand = set()
    far_hand = set()
    hand_end_y = min(sbot - 4, wy + 8)
    for y in range(wy, hand_end_y + 1):
        slx, srx = get_nearest_span(shorts_rows, y, (wx0, wx1))
        for x in range(CELL):
            if px[x, y][3] == 0 or (x, y) in shorts:
                continue
            if x < slx:
                near_hand.add((x, y))
            elif x > srx:
                far_hand.add((x, y))

    # Fallback if right fist hangs slightly higher than wy+1
    if len(far_hand) < 4 and far_arm:
        fa_ys = sorted({y for _, y in far_arm})
        cut_y = fa_ys[-min(4, len(fa_ys))]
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
            if y <= wy + 5:
                hips.add((x, y))
            elif y >= bot_y - 2:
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
# 2. Shared 3/4-Right Facial Safe Mask + Eyes, Beards, Accessories
# ---------------------------------------------------------------------------
def compute_face_safe_mask(body_imgs, head_offsets):
    """Exact intersection of strict interior head pixels across all 3 bodies (shifted into medium frame)."""
    safe = None
    for key in BODY_KEYS:
        im = body_imgs[key]
        px = im.load()
        hdx, hdy = head_offsets[key]
        cur = set()
        for y in range(19, 29):  # medium head y=19..28
            for x in range(37, 45):  # keep viewer-left ear & both outer edges clear!
                bx, by = x + hdx, y + hdy
                if 0 <= bx < CELL and 0 <= by < CELL and px[bx, by][3] > 0:
                    # Require 1px interior margin on BOTH left and right edges
                    if bx > 0 and px[bx - 1, by][3] > 0 and bx < CELL - 1 and px[bx + 1, by][3] > 0:
                        cur.add((x, y))
        safe = cur if safe is None else (safe & cur)
    return safe


def build_eyes_sheet(face_safe_mask):
    """
    8x1 sheet of crisp Jump Ultimate Stars / MUGEN 3/4-right faces centered on medium's skull
    (exact 1-2-2-2-1 symmetry across visible face plane x=38..45):
      near eye: x=39..40, y=24..25  (gazing forward-right!)
      nose:     x=42,     y=25
      far eye:  x=43..44, y=24..25  (gazing forward-right!)
      brows:    y=22..23, x=39..40 (near) / x=43..44 (far)
      mouth:    y=27 (26..27 grin/roar), x=40..43 (closed 41..43)
    """
    sheet = Image.new("RGBA", (CELL * 8, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def put(idx, x, y, col):
        if (x, y) not in face_safe_mask:
            raise AssertionError(f"eye{idx} pixel ({x},{y}) escaped face_safe_mask!")
        px[idx * CELL + x, y] = col

    iris_hi = rgba(PRIMARY_RAMP[0])
    iris_mid = rgba(PRIMARY_RAMP[1])
    iris_dk = rgba(PRIMARY_RAMP[2])
    mouth_dk = rgba(SKIN_RAMP[3])
    nose_col = rgba(SKIN_RAMP[2])

    for idx in range(8):
        # Subtle 3/4-right nose bridge shadow centered between eyes & mouth
        put(idx, 42, 25, nose_col)

        if idx == 0:  # Determinado (Luffy/Ace/Shanks confident smirk, forward-right gaze)
            put(idx, 39, 23, INK); put(idx, 40, 23, INK)
            put(idx, 43, 23, INK); put(idx, 44, 23, INK)
            put(idx, 39, 24, WHITE_HI);  put(idx, 40, 24, INK)
            put(idx, 39, 25, WHITE_MID); put(idx, 40, 25, iris_mid)
            put(idx, 43, 24, WHITE_HI);  put(idx, 44, 24, INK)
            put(idx, 43, 25, WHITE_MID); put(idx, 44, 25, iris_mid)
            put(idx, 41, 27, mouth_dk);  put(idx, 42, 27, mouth_dk); put(idx, 43, 27, mouth_dk)

        elif idx == 1:  # Feroz (Zoro symmetric V-brows + intense narrow glare)
            put(idx, 39, 22, INK); put(idx, 40, 23, INK)
            put(idx, 43, 23, INK); put(idx, 44, 22, INK)
            put(idx, 39, 24, INK);      put(idx, 40, 24, iris_mid)
            put(idx, 39, 25, WHITE_HI); put(idx, 40, 25, INK)
            put(idx, 43, 24, INK);      put(idx, 44, 24, iris_mid)
            put(idx, 43, 25, WHITE_HI); put(idx, 44, 25, INK)
            put(idx, 41, 27, mouth_dk); put(idx, 42, 27, mouth_dk); put(idx, 43, 27, mouth_dk)

        elif idx == 2:  # Falcão (Mihawk hooded brows + piercing ringed eyes)
            put(idx, 39, 23, INK); put(idx, 40, 23, INK)
            put(idx, 43, 23, INK); put(idx, 44, 23, INK)
            put(idx, 39, 24, iris_hi);  put(idx, 40, 24, INK)
            put(idx, 39, 25, WHITE_HI); put(idx, 40, 25, iris_mid)
            put(idx, 43, 24, iris_hi);  put(idx, 44, 24, INK)
            put(idx, 43, 25, WHITE_HI); put(idx, 44, 25, iris_mid)
            put(idx, 41, 27, mouth_dk); put(idx, 42, 27, mouth_dk); put(idx, 43, 27, mouth_dk)

        elif idx == 3:  # Sorridente (Luffy bright eyes + crisp white grin!)
            put(idx, 39, 22, INK); put(idx, 40, 22, INK)
            put(idx, 43, 22, INK); put(idx, 44, 22, INK)
            put(idx, 39, 24, WHITE_HI); put(idx, 40, 24, INK)
            put(idx, 39, 25, WHITE_HI); put(idx, 40, 25, iris_mid)
            put(idx, 43, 24, WHITE_HI); put(idx, 44, 24, INK)
            put(idx, 43, 25, WHITE_HI); put(idx, 44, 25, iris_mid)
            put(idx, 40, 26, mouth_dk); put(idx, 41, 26, WHITE_HI); put(idx, 42, 26, WHITE_HI); put(idx, 43, 26, mouth_dk)
            put(idx, 40, 27, mouth_dk); put(idx, 41, 27, mouth_dk); put(idx, 42, 27, mouth_dk); put(idx, 43, 27, mouth_dk)

        elif idx == 4:  # Brilhante (lively catchlight + warm smile w/ tooth glint)
            put(idx, 39, 22, INK); put(idx, 40, 22, INK)
            put(idx, 43, 22, INK); put(idx, 44, 22, INK)
            put(idx, 39, 24, WHITE_HI); put(idx, 40, 24, iris_hi)
            put(idx, 39, 25, WHITE_HI); put(idx, 40, 25, iris_mid)
            put(idx, 43, 24, WHITE_HI); put(idx, 44, 24, iris_hi)
            put(idx, 43, 25, WHITE_HI); put(idx, 44, 25, iris_mid)
            put(idx, 40, 26, mouth_dk); put(idx, 41, 27, mouth_dk); put(idx, 42, 27, mouth_dk); put(idx, 43, 26, mouth_dk)

        elif idx == 5:  # Malandro (cocky brow, half-lidded smirk)
            put(idx, 39, 22, INK); put(idx, 40, 22, INK)
            put(idx, 43, 23, INK); put(idx, 44, 23, INK)
            put(idx, 39, 24, INK); put(idx, 40, 24, INK)
            put(idx, 43, 24, INK); put(idx, 44, 24, INK)
            put(idx, 39, 25, WHITE_HI); put(idx, 40, 25, iris_mid)
            put(idx, 43, 25, WHITE_HI); put(idx, 44, 25, iris_mid)
            put(idx, 41, 27, mouth_dk); put(idx, 42, 27, mouth_dk); put(idx, 43, 26, mouth_dk)

        elif idx == 6:  # Furioso (battle roar! symmetric V-brows, forward glare, open shout)
            put(idx, 39, 22, INK); put(idx, 40, 23, INK)
            put(idx, 43, 23, INK); put(idx, 44, 22, INK)
            put(idx, 39, 24, WHITE_HI); put(idx, 40, 24, INK)
            put(idx, 39, 25, WHITE_HI); put(idx, 40, 25, iris_dk)
            put(idx, 43, 24, WHITE_HI); put(idx, 44, 24, INK)
            put(idx, 43, 25, WHITE_HI); put(idx, 44, 25, iris_dk)
            put(idx, 40, 26, mouth_dk); put(idx, 41, 26, WHITE_HI); put(idx, 42, 26, WHITE_HI); put(idx, 43, 26, mouth_dk)
            put(idx, 40, 27, mouth_dk); put(idx, 41, 27, MOUTH_IN); put(idx, 42, 27, MOUTH_IN); put(idx, 43, 27, mouth_dk)

        else:  # Sereno (calm arched closed eyes + gentle smile)
            put(idx, 39, 22, INK); put(idx, 40, 22, INK)
            put(idx, 43, 22, INK); put(idx, 44, 22, INK)
            put(idx, 39, 25, INK); put(idx, 40, 24, INK)
            put(idx, 43, 24, INK); put(idx, 44, 25, INK)
            put(idx, 41, 27, mouth_dk); put(idx, 42, 27, mouth_dk); put(idx, 43, 27, mouth_dk)

    return sheet


def build_beards_sheet():
    """10x1 beards aligned to medium's centered 3/4-right jaw (near=39..40, far=43..44, nose=42, mouth=41..43, y=27)."""
    sheet = Image.new("RGBA", (CELL * 10, CELL), (0, 0, 0, 0))
    px = sheet.load()
    fcx, my, cy, ey, hx0 = 41, 27, 28, 24, 36

    def p(idx, x, y, tone=1):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = rgba(PRIMARY_RAMP[tone])

    def pi(idx, x, y):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = INK

    # 0: Por Fazer (stubble)
    for dx, dy, t in [(-3, 0, 2), (-2, 1, 3), (-1, 1, 2), (0, 1, 2), (1, 1, 3), (2, 1, 2), (3, 0, 2)]:
        p(0, fcx + dx, my + dy, t)
    # 1: Bigode Fino
    for dx, t in [(-2, 2), (-1, 1), (0, 0), (1, 0), (2, 1), (3, 2)]:
        p(1, fcx + dx, my - 1, t)
    # 2: Bigode Curvado (Whitebeard/Roger)
    for dx, t in [(-3, 2), (-2, 1), (-1, 1), (0, 0), (1, 0), (2, 1), (3, 2)]:
        p(2, fcx + dx, my - 1, t)
    p(2, fcx - 4, my - 2, 1); p(2, fcx + 4, my - 2, 1)
    p(2, fcx - 4, my - 1, 3); p(2, fcx + 4, my - 1, 3)
    # 3: Cavanhaque (centered directly under mouth 41..43)
    for dx in (0, 1, 2):
        p(3, fcx + dx, my + 1, 1 if dx >= 1 else 2)
        p(3, fcx + dx, my + 2, 2 if dx == 0 else 1)
    p(3, fcx + 1, cy + 1, 3); p(3, fcx + 2, cy + 1, 2)
    # 4: Barba no Queixo (jaw strap)
    for dx, dy, t in [
        (-4, -2, 3), (-3, -1, 2), (-3, 0, 2), (-2, 1, 2), (-1, 1, 1),
        (0, 1, 0), (1, 1, 1), (2, 1, 2), (3, 0, 2), (3, -1, 2),
    ]:
        p(4, fcx + dx, my + dy, t)
    # 5: Barba Pirata (full layered + dark tip)
    for dx in (-2, -1, 0, 1, 2, 3):
        p(5, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dx in (-3, -2, 3):
        p(5, fcx + dx, my, 2 if dx < 0 else 1)
    for dy in range(1, 5):
        span = 3 if dy <= 2 else (2 if dy == 3 else 1)
        for dx in range(-span, span + 1):
            t = 0 if (dy == 1 and dx >= 1) else (1 if dx >= -1 else (2 if dy < 4 else 3))
            p(5, fcx + dx, my + dy, t)
    for dx in (-1, 0, 1):
        pi(5, fcx + dx, my + 5)
    # 6: Barba de Marinheiro (neat squared beard)
    p(6, fcx - 3, my - 1, 2); p(6, fcx - 3, my, 2); p(6, fcx + 3, my, 1)
    for dy in range(1, 4):
        for dx in range(-2, 3):
            t = 0 if (dy == 1 and dx >= 0) else (1 if dy <= 2 else 2)
            p(6, fcx + dx, my + dy, t)
    # 7: Costeletas (framing viewer-left ear & far right jaw)
    for y in range(ey, my + 1):
        p(7, hx0, y, 3)
        p(7, hx0 + 1, y, 1 if y < my else 2)
    for y in (my - 1, my):
        p(7, 44, y, 2)
    # 8: Trançada Dupla (mustache + shaded twin braids)
    for dx in range(-2, 4):
        p(8, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dy in range(1, 6):
        p(8, fcx - 1, my + dy, 1 if dy % 2 == 0 else 2)
        p(8, fcx, my + dy, 2 if dy % 2 == 0 else 3)
        p(8, fcx + 2, my + dy, 0 if dy % 2 == 1 else 1)
        p(8, fcx + 3, my + dy, 2 if dy % 2 == 0 else 3)
    # 9: Barba Real (royal sweeping beard)
    for dx in range(-2, 4):
        p(9, fcx + dx, my - 1, 0 if 0 <= dx <= 1 else 1)
    for dy in range(1, 6):
        hw = 3 if dy <= 2 else (2 if dy <= 4 else 1)
        for dx in range(-hw, hw + 1):
            t = 0 if (dy <= 2 and dx >= 1) else (1 if dy <= 3 and dx >= -1 else (2 if dy <= 4 else 3))
            p(9, fcx + dx, my + dy, t)
    return sheet


def build_accessories_sheet():
    """12x1 accessories aligned to medium's centered 3/4-right face (near=39..40, far=43..44, ey=24, my=27, ear=36..37)."""
    sheet = Image.new("RGBA", (CELL * 12, CELL), (0, 0, 0, 0))
    px = sheet.load()
    ey, my, hx0, hy0, hy1 = 24, 27, 36, 19, 28

    def p(idx, x, y, col):
        if 0 <= x < CELL and 0 <= y < CELL:
            px[idx * CELL + x, y] = col

    # 0: Cicatriz Bochecha (Luffy-style under near eye)
    p(0, 38, ey + 2, SCAR_HI); p(0, 39, ey + 2, SCAR_HI); p(0, 40, ey + 2, SCAR_HI)
    p(0, 39, ey + 3, SCAR_DK)
    # 1: Cicatriz Vertical no Olho (Zoro-style)
    for dy in (-2, -1, 0, 1, 2):
        p(1, 39, ey + dy, SCAR_HI if dy % 2 == 0 else SCAR_DK)
    # 2: Tapa-Olho (near eye covered, diagonal strap, far eye open)
    p(2, hx0, ey - 1, INK); p(2, hx0 + 1, ey - 1, INK); p(2, 38, ey - 1, INK)
    p(2, 41, ey - 1, INK); p(2, 42, ey - 2, INK); p(2, 43, ey - 2, INK); p(2, 44, ey - 2, INK)
    p(2, 39, ey, DARK_HI); p(2, 40, ey, DARK_MID)
    p(2, 39, ey + 1, DARK_MID); p(2, 40, ey + 1, DARK_SH)
    # 3: Óculos Redondos (gold frame + bright lenses)
    p(3, 37, ey, GOLD_MID); p(3, 38, ey, GOLD_MID)
    p(3, 39, ey, GLASS_HI); p(3, 40, ey, GOLD_MID)
    p(3, 39, ey + 1, GLASS_MID); p(3, 40, ey + 1, GOLD_SH)
    p(3, 41, ey, GOLD_HI); p(3, 42, ey, GOLD_MID)
    p(3, 43, ey, GLASS_HI); p(3, 44, ey, GOLD_MID)
    p(3, 43, ey + 1, GLASS_MID); p(3, 44, ey + 1, GOLD_SH)
    # 4: Brinco de Argola (left ear)
    p(4, hx0, ey + 2, GOLD_HI); p(4, hx0 - 1, ey + 3, GOLD_MID); p(4, hx0, ey + 4, GOLD_SH)
    # 5: Curativo no Nariz
    p(5, 40, ey + 1, WHITE_HI); p(5, 41, ey + 1, WHITE_MID); p(5, 42, ey + 1, WHITE_HI)
    # 6: Óculos Escuros de Almirante
    p(6, 37, ey, INK); p(6, 38, ey, INK)
    p(6, 39, ey, STEEL_HI); p(6, 40, ey, DARK_HI); p(6, 39, ey + 1, DARK_MID); p(6, 40, ey + 1, DARK_SH)
    p(6, 41, ey, INK); p(6, 42, ey, INK)
    p(6, 43, ey, STEEL_HI); p(6, 44, ey, DARK_HI); p(6, 43, ey + 1, DARK_MID); p(6, 44, ey + 1, DARK_SH)
    # 7: Óculos de Atirador (forehead strap + twin round lenses)
    for x in range(37, 46):
        p(7, x, hy0 + 2, LEATHER_MID if x % 2 else LEATHER_SH)
    p(7, 38, hy0 + 1, GLASS_HI); p(7, 39, hy0 + 1, GOLD_MID)
    p(7, 38, hy0 + 2, GLASS_MID); p(7, 39, hy0 + 2, GLASS_SH)
    p(7, 42, hy0 + 1, GLASS_HI); p(7, 43, hy0 + 1, GOLD_MID)
    p(7, 42, hy0 + 2, GLASS_MID); p(7, 43, hy0 + 2, GLASS_SH)
    # 8: Máscara de Bandido (snug lower face cloth with subtle diagonal shading)
    for y in range(my - 1, hy1 + 1):
        sl, sr = (39, 44) if y <= my else (40, 44)
        for x in range(sl, sr + 1):
            t = 0 if (y == my - 1 and x >= 42) else (1 if x >= 41 else (2 if y < hy1 else 3))
            p(8, x, y, rgba(SECONDARY_RAMP[t]))
    # 9: Monóculo Dourado (near eye + delicate chain)
    p(9, 39, ey, GLASS_HI); p(9, 40, ey, GOLD_HI)
    p(9, 39, ey + 1, GLASS_MID); p(9, 40, ey + 1, GOLD_MID)
    p(9, 38, ey + 2, GOLD_MID); p(9, 38, ey + 3, GOLD_SH); p(9, 38, ey + 4, GOLD_DP)
    # 10: Charuto Clássico (ember + rising smoke puffs)
    p(10, 42, my, LEATHER_SH); p(10, 43, my, LEATHER_MID); p(10, 44, my, LEATHER_HI); p(10, 45, my, EMBER)
    p(10, 46, my - 1, SMOKE_HI); p(10, 47, my - 2, SMOKE_MID); p(10, 48, my - 3, SMOKE_HI)
    # 11: Brincos Triplos (Zoro-style 3 gold drops on ear)
    for dy, col in ((1, GOLD_HI), (2, GOLD_MID), (3, GOLD_SH)):
        p(11, hx0, ey + dy, col)
    return sheet


# ---------------------------------------------------------------------------
# 3. Hairs (14x2) — Connected MUGEN hairs fitted across all 3 skulls
# ---------------------------------------------------------------------------
def build_hairs_sheet(body_imgs, head_offsets):
    src = Image.open(SRC_DIR / "mugen_hairs_ef8b4eb.png").convert("RGBA")
    sp = src.load()
    sheet = Image.new("RGBA", (CELL * 14, CELL * 2), (0, 0, 0, 0))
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
        for y in range(CELL):
            for x in range(CELL):
                fc = sp[col * CELL + x, y]
                bc = sp[col * CELL + x, CELL + y]
                ny = y + 2  # medium crown shifted 17 -> 19
                if not (0 <= ny < CELL):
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

        # Final safety guard: never draw front hair inside eye_and_brow_clear
        for pt in list(front_pts.keys()):
            if pt in eye_and_brow_clear:
                front_pts.pop(pt)

        # Hard Assertion 1: front | back must form exactly ONE 8-connected component
        union_pts = set(front_pts.keys()) | set(back_pts.keys())
        if not union_pts:
            raise AssertionError(f"hair_{col} is empty!")
        visited = set()
        start = next(iter(union_pts))
        q = deque([start])
        visited.add(start)
        while q:
            cx, cy = q.popleft()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    nb = (cx + dx, cy + dy)
                    if nb in union_pts and nb not in visited:
                        visited.add(nb)
                        q.append(nb)
        if len(visited) != len(union_pts):
            extra = sorted(union_pts - visited)
            raise AssertionError(f"hair_{col} has disconnected pixels: {extra[:10]} (total {len(extra)})")

        # Hard Assertion 2: full-scalp styles (col != 5) cover 100% of top-2 crown rows on ALL 3 bodies
        if col != 5:
            for bi, bk in enumerate(BODY_KEYS):
                bpx = body_imgs[bk].load()
                hdx, hdy = head_offsets[bk]
                top_y = head_tops[bk]
                for by in (top_y, top_y + 1):
                    for bx in range(34, 47):
                        if bpx[bx, by][3] >= 128:
                            mx, my = bx - hdx, by - hdy
                            if (mx, my) not in front_pts:
                                raise AssertionError(f"hair_{col} leaves bald crown pixel on {bk} at ({bx},{by}) [m=({mx},{my})]")

        # Hard Assertion 3: zero front hair pixels overlap eye_and_brow_clear
        bad_overlap = set(front_pts.keys()) & eye_and_brow_clear
        if bad_overlap:
            raise AssertionError(f"hair_{col} front pixels overlap eye_and_brow_clear: {sorted(bad_overlap)}")

        for (x, y), c in front_pts.items():
            dp[col * CELL + x, y] = c
        for (x, y), c in back_pts.items():
            dp[col * CELL + x, CELL + y] = c

    print("OK: all 14 hairs passed connectivity, crown coverage, and eye/brow clear assertions")
    return sheet


# ---------------------------------------------------------------------------
# 4. Hats (14x1) — Hand-sculpted 3/4-right perspective snugly fitted to y=19..22
# ---------------------------------------------------------------------------
def build_hats_sheet():
    """All 14 hats sculpted directly onto medium's 92a1533 skull (x=36..45, crown y=19, brow y=21..22)."""
    sheet = Image.new("RGBA", (CELL * 14, CELL), (0, 0, 0, 0))
    px = sheet.load()

    def fill(idx, pts):
        for x, y, col in pts:
            if 0 <= x < CELL and 0 <= y < CELL:
                px[idx * CELL + x, y] = col

    def span(idx, y, x0, x1, fn):
        for x in range(x0, x1 + 1):
            if 0 <= x < CELL and 0 <= y < CELL:
                px[idx * CELL + x, y] = fn(x, x0, x1)

    def cel4(x, x0, x1, hi, mid, sh, dp=None):
        t = (x - x0) / max(1, x1 - x0)
        if t >= 0.68:
            return hi
        if t >= 0.34:
            return mid
        if dp and t < 0.14:
            return dp
        return sh

    # 0: Bandana Pirata (tight cloth wrap + knotted tails trailing viewer-left)
    span(0, 17, 38, 43, lambda x, a, b: cel4(x, a, b, RED_HI, RED_MID, RED_SH))
    span(0, 18, 36, 44, lambda x, a, b: cel4(x, a, b, RED_HI, RED_MID, RED_SH))
    span(0, 19, 35, 45, lambda x, a, b: WHITE_HI if x in (39, 42) else cel4(x, a, b, RED_HI, RED_MID, RED_SH))
    span(0, 20, 35, 45, lambda x, a, b: cel4(x, a, b, RED_HI, RED_MID, RED_SH))
    span(0, 21, 35, 45, lambda x, a, b: RED_DP if x < 38 else RED_SH)
    fill(0, [
        (34, 20, RED_SH), (33, 21, RED_DP), (32, 22, RED_SH), (31, 23, RED_DP),
        (34, 21, RED_MID), (33, 22, RED_SH), (32, 23, RED_DP), (33, 23, RED_SH),
        (35, 22, RED_SH), (34, 23, RED_DP),
    ])

    # 1: Boné Simples (snug blue-white 3/4 cap, visor projecting right x=43..50)
    span(1, 17, 38, 43, lambda x, a, b: cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH))
    span(1, 18, 36, 44, lambda x, a, b: WHITE_HI if 40 <= x <= 42 else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH))
    span(1, 19, 35, 45, lambda x, a, b: WHITE_HI if 39 <= x <= 43 else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH))
    span(1, 20, 35, 45, lambda x, a, b: WHITE_MID if 39 <= x <= 42 else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH))
    span(1, 21, 35, 49, lambda x, a, b: NAVY_SH if x < 42 else (NAVY_HI if x < 47 else NAVY_MID))
    span(1, 22, 42, 50, lambda x, a, b: NAVY_DP if x in (42, 50) else NAVY_SH)

    # 2: Gorro / Beanie (slouchy ribbed knit cap tilted slightly back-left)
    span(2, 15, 36, 40, lambda x, a, b: cel4(x, a, b, BEANIE_HI, BEANIE_MID, BEANIE_SH))
    span(2, 16, 35, 42, lambda x, a, b: cel4(x, a, b, BEANIE_HI, BEANIE_MID, BEANIE_SH))
    span(2, 17, 34, 44, lambda x, a, b: cel4(x, a, b, BEANIE_HI, BEANIE_MID, BEANIE_SH))
    span(2, 18, 34, 45, lambda x, a, b: cel4(x, a, b, BEANIE_HI, BEANIE_MID, BEANIE_SH))
    span(2, 19, 35, 45, lambda x, a, b: BEANIE_MID if x % 2 == 0 else BEANIE_HI)
    span(2, 20, 35, 45, lambda x, a, b: BEANIE_HI if (x >= 40 and x % 2 == 0) else (BEANIE_MID if x % 2 else BEANIE_SH))
    span(2, 21, 35, 45, lambda x, a, b: BEANIE_MID if (x >= 40 and x % 2 == 0) else BEANIE_SH)

    # 3: Boina de Viajante (angled puffy olive beret)
    span(3, 16, 35, 41, lambda x, a, b: cel4(x, a, b, OLIVE_HI, OLIVE_MID, OLIVE_SH))
    span(3, 17, 34, 44, lambda x, a, b: cel4(x, a, b, OLIVE_HI, OLIVE_MID, OLIVE_SH))
    span(3, 18, 33, 45, lambda x, a, b: cel4(x, a, b, OLIVE_HI, OLIVE_MID, OLIVE_SH))
    span(3, 19, 33, 45, lambda x, a, b: cel4(x, a, b, OLIVE_HI, OLIVE_MID, OLIVE_SH))
    span(3, 20, 34, 45, lambda x, a, b: OLIVE_MID if x >= 39 else OLIVE_SH)
    span(3, 21, 35, 45, lambda x, a, b: INK if x in (35, 45) else OLIVE_SH)
    fill(3, [(37, 15, OLIVE_SH), (38, 15, OLIVE_MID)])

    # 4: Lenço Listrado (striped pirate kerchief + hanging knots)
    for r_i, (y, x0, x1) in enumerate([(17, 38, 43), (18, 36, 44), (19, 35, 45), (20, 35, 45), (21, 35, 45)]):
        span(4, y, x0, x1, lambda x, a, b, r=r_i: (WHITE_HI if x >= 40 else WHITE_MID) if (x + r) % 2 == 0 else cel4(x, a, b, RED_HI, RED_MID, RED_SH))
    fill(4, [
        (34, 20, RED_MID), (33, 21, WHITE_MID), (32, 22, RED_SH), (31, 23, WHITE_MID),
        (34, 21, RED_SH), (33, 22, RED_DP), (32, 23, RED_SH),
    ])

    # 5: Chapéu de Palha (Luffy iconic dome + red ribbon + 3/4-right woven brim)
    span(5, 15, 38, 43, lambda x, a, b: cel4(x, a, b, STRAW_HI, STRAW_MID, STRAW_SH))
    span(5, 16, 36, 44, lambda x, a, b: STRAW_HI if x >= 41 else cel4(x, a, b, STRAW_HI, STRAW_MID, STRAW_SH))
    span(5, 17, 36, 45, lambda x, a, b: cel4(x, a, b, STRAW_HI, STRAW_MID, STRAW_SH, STRAW_DP))
    span(5, 18, 36, 45, lambda x, a, b: cel4(x, a, b, STRAW_HI, STRAW_MID, STRAW_SH, STRAW_DP))
    span(5, 19, 36, 45, lambda x, a, b: cel4(x, a, b, RED_HI, RED_MID, RED_SH, RED_DP))
    span(5, 20, 35, 45, lambda x, a, b: cel4(x, a, b, RED_HI, RED_MID, RED_SH, RED_DP))
    # 3/4-right sweeping brim (slightly wider right, curved front lip shadow)
    span(5, 21, 31, 50, lambda x, a, b: STRAW_DP if x < 34 else (STRAW_SH if x < 38 else (STRAW_MID if x < 43 else (STRAW_HI if x < 48 else STRAW_MID))))
    span(5, 22, 32, 49, lambda x, a, b: STRAW_DP if (x < 36 or x > 47) else STRAW_SH)

    # 6: Tricórnio de Capitão (dramatic upturned leather flaps + gold trim + skull dot)
    span(6, 15, 36, 43, lambda x, a, b: cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(6, 16, 34, 46, lambda x, a, b: GOLD_HI if x in (34, 46) else cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(6, 17, 32, 49, lambda x, a, b: GOLD_HI if x in (32, 33, 48, 49) else (WHITE_HI if x in (40, 41) else cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP)))
    span(6, 18, 32, 49, lambda x, a, b: GOLD_MID if x in (32, 49) else (GOLD_HI if x == 40 else (LEATHER_MID if x >= 40 else LEATHER_SH)))
    span(6, 19, 33, 48, lambda x, a, b: GOLD_SH if x in (33, 48) else (LEATHER_HI if x >= 42 else LEATHER_MID))
    span(6, 20, 34, 47, lambda x, a, b: LEATHER_DP if x < 37 else LEATHER_SH)
    span(6, 21, 35, 46, lambda x, a, b: INK if x in (35, 46) else LEATHER_DP)

    # 7: Bicórnio de Almirante (tall sweeping navy wings + gold brocade + emblem)
    span(7, 13, 38, 42, lambda x, a, b: GOLD_HI)
    span(7, 14, 35, 46, lambda x, a, b: GOLD_HI if x in (35, 36, 45, 46) else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP))
    span(7, 15, 33, 48, lambda x, a, b: GOLD_MID if x in (33, 48) else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP))
    span(7, 16, 31, 50, lambda x, a, b: GOLD_HI if x in (31, 50) else (GOLD_HI if 39 <= x <= 42 else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP)))
    span(7, 17, 30, 51, lambda x, a, b: GOLD_MID if x in (30, 51) else (WHITE_HI if 40 <= x <= 41 else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP)))
    span(7, 18, 31, 50, lambda x, a, b: cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP))
    span(7, 19, 32, 49, lambda x, a, b: GOLD_SH if x in (32, 49) else cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP))
    span(7, 20, 34, 47, lambda x, a, b: NAVY_DP if x < 37 else NAVY_SH)
    span(7, 21, 35, 46, lambda x, a, b: GOLD_SH if x in (39, 40, 41, 42) else NAVY_DP)

    # 8: Chapéu Cowboy (Ace-style pinched crown + beads band + curved brim)
    span(8, 14, 37, 39, lambda x, a, b: LEATHER_MID)
    span(8, 14, 42, 44, lambda x, a, b: LEATHER_HI)
    span(8, 15, 36, 44, lambda x, a, b: LEATHER_SH if 40 <= x <= 41 else cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(8, 16, 36, 44, lambda x, a, b: cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(8, 17, 36, 45, lambda x, a, b: cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(8, 18, 36, 45, lambda x, a, b: cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(8, 19, 36, 45, lambda x, a, b: RED_HI if x % 2 == 0 else GOLD_MID)
    span(8, 20, 32, 49, lambda x, a, b: LEATHER_HI if x in (32, 48, 49) else cel4(x, a, b, LEATHER_HI, LEATHER_MID, LEATHER_SH, LEATHER_DP))
    span(8, 21, 31, 50, lambda x, a, b: LEATHER_DP if x < 34 else (LEATHER_SH if x < 39 else (LEATHER_MID if x < 46 else LEATHER_HI)))
    span(8, 22, 33, 48, lambda x, a, b: LEATHER_DP if (x < 36 or x > 46) else LEATHER_SH)

    # 9: Cartola c/ Óculos (Sabo-style cylinder top hat + brass goggles!)
    for y in range(11, 20):
        span(9, y, 36, 44, lambda x, a, b, yy=y: WHITE_HI if (yy == 11 and x >= 41) else cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    # Brass goggles strapped across cylinder
    span(9, 17, 36, 44, lambda x, a, b: GOLD_MID if x in (36, 37, 40, 41, 44) else GLASS_HI)
    span(9, 18, 36, 44, lambda x, a, b: GOLD_SH if x in (36, 37, 40, 41, 44) else GLASS_MID)
    span(9, 19, 36, 44, lambda x, a, b: NAVY_HI if x >= 41 else NAVY_MID)
    span(9, 20, 33, 48, lambda x, a, b: cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(9, 21, 32, 49, lambda x, a, b: DARK_SH if x < 43 else DARK_MID)

    # 10: Boné da Marinha (crisp white cap + navy visor + blue emblem)
    span(10, 17, 37, 43, lambda x, a, b: cel4(x, a, b, WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP))
    span(10, 18, 36, 44, lambda x, a, b: cel4(x, a, b, WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP))
    span(10, 19, 35, 45, lambda x, a, b: NAVY_HI if x in (40, 41, 42) else cel4(x, a, b, WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP))
    span(10, 20, 35, 45, lambda x, a, b: NAVY_MID if x in (40, 42) else cel4(x, a, b, WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP))
    span(10, 21, 35, 49, lambda x, a, b: NAVY_SH if x < 42 else (NAVY_HI if x < 47 else NAVY_MID))
    span(10, 22, 42, 50, lambda x, a, b: NAVY_DP if x in (42, 50) else NAVY_SH)

    # 11: Quepe de Oficial da Marinha (flared white crown + gold cord + glossy navy visor)
    span(11, 14, 34, 46, lambda x, a, b: WHITE_HI if x >= 40 else (WHITE_MID if x >= 36 else WHITE_SH))
    span(11, 15, 33, 47, lambda x, a, b: WHITE_HI if x >= 41 else cel4(x, a, b, WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP))
    span(11, 16, 33, 47, lambda x, a, b: GOLD_HI if x in (40, 41) else cel4(x, a, b, WHITE_HI, WHITE_MID, WHITE_SH, WHITE_DP))
    span(11, 17, 34, 46, lambda x, a, b: NAVY_HI if x in (40, 41) else cel4(x, a, b, WHITE_MID, WHITE_SH, WHITE_DP))
    span(11, 18, 35, 45, lambda x, a, b: cel4(x, a, b, NAVY_HI, NAVY_MID, NAVY_SH, NAVY_DP))
    span(11, 19, 35, 45, lambda x, a, b: GOLD_HI if x % 2 == 0 else GOLD_MID)
    span(11, 20, 35, 48, lambda x, a, b: DARK_HI if 42 <= x <= 46 else (DARK_MID if x >= 39 else DARK_SH))
    span(11, 21, 41, 50, lambda x, a, b: WHITE_HI if x == 44 else (DARK_MID if x < 48 else DARK_SH))

    # 12: Ushanka / Chapéu de Pele (plush rounded fur + ear flaps framing x=35..36)
    span(12, 14, 37, 44, lambda x, a, b: FUR_HI if (x + 14) % 2 else FUR_MID)
    span(12, 15, 35, 45, lambda x, a, b: cel4(x, a, b, FUR_HI, FUR_MID, FUR_SH))
    span(12, 16, 34, 46, lambda x, a, b: LEATHER_MID if 38 <= x <= 43 else (FUR_HI if x >= 44 else FUR_SH))
    span(12, 17, 34, 46, lambda x, a, b: LEATHER_MID if 38 <= x <= 43 else (FUR_MID if x >= 44 else FUR_SH))
    span(12, 18, 34, 46, lambda x, a, b: FUR_HI if (x >= 41 and x % 2 == 0) else (FUR_MID if x >= 37 else FUR_SH))
    span(12, 19, 34, 46, lambda x, a, b: FUR_HI if x >= 40 else (FUR_MID if x >= 37 else FUR_SH))
    span(12, 20, 34, 46, lambda x, a, b: FUR_MID if x >= 39 else FUR_SH)
    span(12, 21, 34, 45, lambda x, a, b: FUR_SH if x < 40 else FUR_MID)
    # Plush hanging ear flaps
    for y in range(22, 27):
        fill(12, [
            (34, y, FUR_SH if y % 2 else FUR_MID),
            (35, y, FUR_MID if y < 26 else FUR_SH),
            (36, y, FUR_HI if y < 25 else FUR_MID),
        ])
    fill(12, [(46, 22, FUR_MID), (46, 23, FUR_SH)])

    # 13: Elmo Kabuto de Wano (lacquered dome + thick 2px golden kuwagata horns + shikoro neck guard)
    span(13, 15, 37, 43, lambda x, a, b: cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(13, 16, 36, 44, lambda x, a, b: cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(13, 17, 35, 45, lambda x, a, b: GOLD_HI if x == 40 else cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(13, 18, 35, 45, lambda x, a, b: GOLD_MID if x in (39, 40, 41) else cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(13, 19, 34, 46, lambda x, a, b: RED_MID if x % 3 == 0 else cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(13, 20, 33, 47, lambda x, a, b: GOLD_SH if x in (33, 47) else cel4(x, a, b, DARK_HI, DARK_MID, DARK_SH))
    span(13, 21, 33, 48, lambda x, a, b: GOLD_MID if x in (33, 47, 48) else (DARK_HI if x >= 42 else DARK_SH))
    # Rear layered shikoro neck guard
    for y, x0, x1 in ((22, 32, 35), (23, 31, 35), (24, 31, 35), (25, 32, 35)):
        span(13, y, x0, x1, lambda x, a, b, yy=y: RED_MID if yy % 2 else DARK_SH)
    # Thick 2px golden kuwagata V-horns (bold unmistakable silhouette!)
    horn_pts = [
        # Center crest gem
        (40, 17, GOLD_HI), (41, 17, GOLD_HI), (40, 18, RED_HI), (41, 18, RED_MID),
        # Left horn sweeping up-left
        (39, 16, GOLD_HI), (38, 16, GOLD_MID), (38, 15, GOLD_HI), (37, 15, GOLD_MID),
        (37, 14, GOLD_HI), (36, 14, GOLD_MID), (36, 13, GOLD_HI), (35, 13, GOLD_SH),
        (35, 12, GOLD_HI), (34, 12, GOLD_SH),
        # Right horn sweeping up-right (3/4 farther right)
        (41, 16, GOLD_HI), (42, 16, GOLD_HI), (42, 15, GOLD_HI), (43, 15, GOLD_MID),
        (43, 14, GOLD_HI), (44, 14, GOLD_MID), (44, 13, GOLD_HI), (45, 13, GOLD_MID),
        (45, 12, GOLD_HI), (46, 12, GOLD_MID), (46, 11, GOLD_HI),
    ]
    fill(13, horn_pts)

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
                    if y <= y_top + 3 and abs(x - rcx) <= max(0, 3 - ry):
                        col = NAVY_HI if y == y_top + 1 else (WHITE_HI if y == y_top else NAVY_MID)
                    elif y == y_top + 4 and x == rcx:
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

                elif ti == 8:  # Terno Formal c/ Gravata
                    if abs(x - rcx) <= 1 and y <= y_top + 5:
                        col = RED_MID if x == rcx else WHITE_HI
                    else:
                        col = shade_fixed_3d(DARK_HI, DARK_MID, DARK_SH, INK, tm, x, y, nx, ny, 0.02)
                    if x == rcx and y == y_top + 6:
                        col = GOLD_HI
                    elif abs(x - rcx) == 2 and y in (y_top + 2, y_top + 3):
                        col = DARK_SH
                    elif is_hem:
                        col = INK
                    set_t(ti, x, y, col)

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
                    elif (x == rcx + 2 and y in (y_top + 2, y_top + 3, y_top + 4)) or (y == y_top + 3 and rcx + 1 <= x <= rcx + 3):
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
            sleeve_base = {0: 0, 1: 5, 2: 5, 3: 5, 4: 0, 5: 5, 6: 13, 7: 8, 8: 13, 9: 4, 10: 12, 11: 6}[ti]
            if ti == 1:
                sleeve_len = {"slim": 4, "medium": 5, "heavy": 6}[key]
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
                        elif ti == 8:
                            col = shade_fixed_3d(DARK_HI, DARK_MID, DARK_SH, INK, tm, x, y, nx, ny, 0.0)
                        elif ti == 9:
                            col = shade_fixed_3d(STEEL_HI, STEEL_MID, STEEL_SH, STEEL_DP, tm, x, y, nx, ny, 0.04)
                        else:
                            col = shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.0)
                        if y == y_top + sleeve_len:
                            col = GOLD_MID if ti == 6 else rgba(PRIMARY_RAMP[3]) if ti in (1, 2, 3, 7, 11) else INK
                        set_t(ti, x, y, col)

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
                        if is_belt:
                            col = GOLD_HI if x == wcx else DARK_SH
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
                    if y <= wy + 2:
                        set_b(pi, x, y, shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.14))
                    elif y == wy + 3:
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

                elif pi == 5:  # Calça Social Preta
                    if is_belt:
                        set_b(pi, x, y, GOLD_HI if x == wcx else DARK_SH)
                    elif is_crotch:
                        set_b(pi, x, y, INK)
                    else:
                        set_b(pi, x, y, shade_fixed_3d(DARK_HI, DARK_MID, DARK_SH, INK, tm, x, y, nx, ny))

                elif pi == 6:  # Hakama de Wano
                    if y <= wy + 2:
                        set_b(pi, x, y, shade_ramp_3d(SECONDARY_RAMP, tm, x, y, nx, ny, 0.14))
                    elif y == wy + 3:
                        set_b(pi, x, y, INK)
                    elif not is_foot:
                        col = rgba(PRIMARY_RAMP[3]) if (is_crotch or (y > wy + 5 and x % 3 == 0)) else shade_ramp_3d(PRIMARY_RAMP, tm, x, y, nx, ny, 0.02)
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
            if y <= wy - 1:
                return get_nearest_span(u_spans, max(sy, y), (wx0 - 3, wx1 + 3))
            hlx, hrx = get_nearest_span(l_spans, min(sbot, y), (wx0, wx1))
            ulx, urx = get_nearest_span(u_spans, wy - 1, (wx0 - 3, wx1 + 3))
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

        for ci in range(8):
            if ci == 0:  # Jaqueta Pirata Curta Aberta
                for y in range(sy - 1, wy + 1):
                    tlx, trx = t_span(y)
                    ulx, urx = u_span(y)
                    t = (y - sy) / max(1, wy - sy)
                    gap = 1 + int(t * 1.6)
                    rcx = (tlx + trx) // 2
                    lx = ulx if y >= sy + 1 else tlx - 1
                    rx = urx if y >= sy + 1 else trx + 1
                    for x in range(lx, rx + 1):
                        if y >= sy + 1 and abs(x - rcx) < gap:
                            continue
                        nx = (x - lx) / max(1, rx - lx)
                        col = shade_pri_2d(nx, t)
                        if y == sy - 1 or (y >= sy + 1 and abs(x - rcx) == gap):
                            col = rgba(SECONDARY_RAMP[0 if nx >= 0.5 else 1])
                        elif y == wy:
                            col = rgba(PRIMARY_RAMP[3])
                        sf(ci, x, y, col)

            elif ci == 1:  # Bandoleira de Couro
                slx, srx = t_span(sy)
                wlx, wrx = t_span(wy - 1)
                for y in range(sy, wy):
                    t = (y - sy) / max(1, (wy - 1) - sy)
                    bx = round(slx + t * (wrx - slx))
                    for dx in (-1, 0, 1):
                        col = LEATHER_DP if dx == -1 else (GOLD_HI if (dx == 0 and y % 3 == 0) else LEATHER_MID)
                        sf(ci, bx + dx, y, col)
                for x in range(wlx - 1, wrx + 2):
                    sf(ci, x, wy, GOLD_HI if abs(x - (wlx + wrx) // 2) <= 1 else LEATHER_SH)

            elif ci == 2:  # Sobretudo de Capitão (bold shaded lapels + billowing cape)
                draw_cape_back(
                    ci, sy - 1, sbot + 5,
                    lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[3]) if (x < lx + 2 or (x - lx) % 6 == 0) else shade_pri_2d((x - lx) / max(1, rx - lx), t, -0.14),
                    hem_col=GOLD_MID,
                )
                for y in range(sy - 1, sbot + 3):
                    tlx, trx = t_span(y)
                    ulx, urx = u_span(y)
                    lx = ulx - (max(0, (y - wy) // 4) if y > wy else 0)
                    rx = urx + (min(1, max(0, (y - wy) // 4)) if y > wy else 0)
                    lap_l = tlx + (1 if y <= sy + 2 else 0)
                    lap_r = trx - (1 if y <= sy + 2 else 0)
                    for x in range(lx, rx + 1):
                        if y > sy + 1 and lap_l < x < lap_r:
                            continue
                        nx = (x - lx) / max(1, rx - lx)
                        col = shade_pri_2d(nx, (y - sy) / max(1, sbot + 3 - sy), 0.04)
                        if y == sy - 1:
                            col = GOLD_HI if nx >= 0.4 else GOLD_MID
                        elif x in (lap_l, lap_r):
                            col = GOLD_HI if y % 4 == 0 else INK
                        elif y == sbot + 2:
                            col = GOLD_SH
                        sf(ci, x, y, col)

            elif ci == 3:  # Capa de Capitão Pirata
                draw_cape_back(
                    ci, sy - 1, sbot + 7,
                    lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[3]) if (x < lx + 2 or (x - lx) % 5 == 0) else shade_pri_2d((x - lx) / max(1, rx - lx), t, -0.08),
                    hem_col=GOLD_MID,
                )
                for x in range(sh_lx - 1, sh_rx + 2):
                    if x in (sh_lx - 1, sh_rx + 1):
                        sf(ci, x, sy, GOLD_HI)
                    else:
                        sf(ci, x, sy - 1, shade_pri_2d((x - sh_lx) / max(1, sh_rx - sh_lx), 0.0))
                        sf(ci, x, sy, GOLD_HI if abs(x - wcx) <= 1 else shade_pri_2d((x - sh_lx) / max(1, sh_rx - sh_lx), 0.1))
                sf(ci, wcx, sy + 1, GOLD_HI); sf(ci, wcx - 1, sy + 1, INK)
                for y in range(sy + 1, sy + 6):
                    alx, _ = u_span(y)
                    sf(ci, alx - 1, y, rgba(PRIMARY_RAMP[2]))
                    sf(ci, alx, y, rgba(PRIMARY_RAMP[1]) if y < sy + 5 else INK)

            elif ci == 4:  # CASACO "JUSTIÇA" DA MARINHA (iconic Admiral coat!)
                draw_cape_back(
                    ci, sy - 1, sbot + 8,
                    lambda x, y, lx, rx, t: WHITE_DP if x < lx + 2 else (WHITE_SH if (x - lx) % 5 == 0 else (WHITE_HI if x > rx - 5 else WHITE_MID)),
                    hem_col=NAVY_MID,
                    stripe_col=NAVY_HI,
                )
                tl0, tr0 = t_span(sy)
                for x in range(tl0, tr0 + 1):
                    if x <= tl0 + 2 or x >= tr0 - 2:
                        sf(ci, x, ny, WHITE_HI)
                        sf(ci, x, sy - 1, WHITE_MID)
                # Bold golden shoulder epaulettes directly on the shoulders
                for x in range(sh_lx - 1, sh_lx + 3):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x > sh_lx - 1 else GOLD_SH)
                for x in range(sh_rx - 2, sh_rx + 2):
                    sf(ci, x, sy - 1, GOLD_HI)
                    sf(ci, x, sy, GOLD_MID if x < sh_rx + 1 else GOLD_SH)
                # Draped empty coat sleeves on viewer-left and viewer-right
                for y in range(sy + 1, wy + 6):
                    ulx, urx = u_span(min(wy - 1, y))
                    flare = max(0, (y - (wy - 2)) // 3)
                    sxl = ulx - 2 - flare
                    sf(ci, sxl, y, WHITE_SH)
                    sf(ci, sxl + 1, y, WHITE_MID)
                    sf(ci, sxl + 2, y, WHITE_HI)
                    if y == wy + 4:
                        sf(ci, sxl, y, NAVY_SH); sf(ci, sxl + 1, y, NAVY_MID); sf(ci, sxl + 2, y, NAVY_HI)
                    if y == wy + 5:
                        sf(ci, sxl, y, GOLD_SH); sf(ci, sxl + 1, y, GOLD_MID); sf(ci, sxl + 2, y, GOLD_HI)
                    if y <= wy + 4:
                        sf(ci, urx, y, WHITE_HI)
                        sf(ci, urx + 1, y, WHITE_MID if y < wy + 3 else NAVY_MID)
                sf(ci, tl0, sy, GOLD_HI)

            elif ci == 5:  # Manto de Pele de Inverno
                draw_cape_back(
                    ci, sy - 1, sbot + 5,
                    lambda x, y, lx, rx, t: rgba(PRIMARY_RAMP[3]) if (x < lx + 2 or (x - lx) % 6 == 0) else shade_pri_2d((x - lx) / max(1, rx - lx), t, -0.14),
                )
                for y in range(sy - 2, sy + 2):
                    for x in range(sh_lx - 1, sh_rx + 2):
                        if y == sy - 2 and x in (sh_lx - 1, sh_rx + 1):
                            continue
                        if y == sy + 1 and x % 3 == 0:
                            continue
                        sf(ci, x, y, FUR_HI if (x + y) % 2 == 0 else (FUR_MID if x > sh_lx + 1 else FUR_SH))

            elif ci == 6:  # Haori de Wano
                draw_cape_back(
                    ci, sy, sbot + 3,
                    lambda x, y, lx, rx, t: shade_pri_2d((x - lx) / max(1, rx - lx), t, -0.1),
                    hem_col=rgba(SECONDARY_RAMP[1]),
                )
                for y in range(sy, sbot + 2):
                    ulx, urx = u_span(y)
                    tlx, trx = t_span(y)
                    for x in range(ulx - 1, min(ulx + 3, tlx + 1)):
                        col = rgba(SECONDARY_RAMP[0 if x == tlx else 1]) if (y >= sbot or x == tlx) else shade_pri_2d((x - ulx) / 10, (y - sy) / 20)
                        sf(ci, x, y, col)
                    for x in range(max(urx - 2, trx), urx + 2):
                        col = rgba(SECONDARY_RAMP[0 if x == trx else 1]) if (y >= sbot or x == trx) else shade_pri_2d((x - ulx) / 10, (y - sy) / 20)
                        sf(ci, x, y, col)

            else:  # Jaleco Longo de Médico / Cientista
                draw_cape_back(
                    ci, sy, sbot + 5,
                    lambda x, y, lx, rx, t: WHITE_DP if x < lx + 2 else (WHITE_SH if x < lx + 4 else WHITE_MID),
                )
                for y in range(sy, sbot + 4):
                    tlx, trx = t_span(y)
                    ulx, urx = u_span(y)
                    lx = min(ulx, tlx - 1)
                    rx = max(urx, trx + 1)
                    sf(ci, lx, y, WHITE_SH); sf(ci, lx + 1, y, WHITE_MID); sf(ci, lx + 2, y, WHITE_HI)
                    sf(ci, rx - 1, y, WHITE_MID); sf(ci, rx, y, WHITE_HI)
                    if y == wy + 1:
                        sf(ci, lx + 1, y, DARK_SH); sf(ci, rx - 1, y, DARK_SH)
                sf(ci, t_span(sy)[0], sy, RED_HI)

    return front, back


# ---------------------------------------------------------------------------
# 7. Weapons (6x3) — Col 0 on real 92a1533 fist; Cols 1..5 from mugen_weapons_ef8b4eb
# ---------------------------------------------------------------------------
def build_weapons_sheet(body_imgs, body_anchors, body_parts):
    sheet = Image.new("RGBA", (CELL * 6, CELL * 3), (0, 0, 0, 0))
    med_img = body_imgs["medium"]
    med_px = med_img.load()
    med_anc = body_anchors["medium"]
    med_hand = med_anc["rightHand"]
    med_foot = med_anc["frontFoot"]

    # Col 0 (Lutador): wrap directly onto medium's real clenched fist pixels
    skin_set = set(SKIN_RAMP)
    far_hand = body_parts["medium"]["far_hand"]
    fist_pts = sorted([(x, y) for x, y in far_hand if med_px[x, y][:3] in skin_set]) or sorted(far_hand)
    f_ys = sorted({y for _, y in fist_pts})
    ft_y, fb_y = f_ys[0], f_ys[-1]
    f_max_x = max(x for x, _ in fist_pts)
    wp = sheet.load()

    for tier in range(3):
        for x, y in fist_pts:
            if tier == 0:  # Ataduras de Luta
                if y == fb_y:
                    continue
                if y == ft_y + 1 and (x + y) % 2 == 0:
                    col = INK
                elif (x + y) % 3 == 0:
                    col = (158, 144, 120, 255)
                elif x == f_max_x or y == ft_y:
                    col = (244, 236, 218, 255)
                else:
                    col = (208, 196, 172, 255)
            elif tier == 1:  # Soco-Inglês de Ferro
                if y == ft_y:
                    col = LEATHER_MID
                elif y >= ft_y + 2:
                    col = STEEL_HI if x == f_max_x else STEEL_MID
                    if x == f_max_x and y % 2 == 0 and x + 1 < CELL:
                        wp[x + 1, tier * CELL + y] = STEEL_HI
                else:
                    col = STEEL_SH
            else:  # Manoplas de Haki
                haki_hi, haki_mid, haki_dk = (122, 78, 158, 255), (58, 36, 82, 255), (28, 16, 40, 255)
                if y == ft_y:
                    col = RED_HI if x == f_max_x else RED_MID
                elif y == fb_y:
                    col = haki_dk
                elif x == f_max_x:
                    col = haki_hi
                    if x + 1 < CELL and y > ft_y:
                        wp[x + 1, tier * CELL + y] = haki_mid
                else:
                    col = haki_mid if (x + y) % 2 else haki_hi
            wp[x, tier * CELL + y] = col

    # Cols 1..5 from authentic mugen_weapons_ef8b4eb shifted by anchor delta
    src = Image.open(SRC_DIR / "mugen_weapons_ef8b4eb.png").convert("RGBA")
    sp = src.load()
    ef_hand = (48, 48)
    ef_foot = (46, 74)
    dhx, dhy = med_hand[0] - ef_hand[0], med_hand[1] - ef_hand[1]
    dfx, dfy = med_foot[0] - ef_foot[0], med_foot[1] - ef_foot[1]
    print(f"Weapon shifts from ef8b4eb -> 92a1533: hand=({dhx},{dhy}), foot=({dfx},{dfy})")

    for row in range(3):
        for col in range(1, 6):
            is_boot = col == 5 and row == 1
            dx, dy = (dfx, dfy) if is_boot else (dhx, dhy)
            for y in range(CELL):
                for x in range(CELL):
                    c = sp[col * CELL + x, row * CELL + y]
                    if c[3] < 128:
                        continue
                    tx, ty = x + dx, y + dy
                    if 0 <= tx < CELL and 0 <= ty < CELL:
                        wp[col * CELL + tx, row * CELL + ty] = (c[0], c[1], c[2], 255)

    return sheet


# ---------------------------------------------------------------------------
# 8. Compose & Save 3 Visual QA Contact Sheets
# ---------------------------------------------------------------------------
def build_contact_sheets(sheets, meta):
    QA_DIR.mkdir(parents=True, exist_ok=True)
    R_NAVY   = [(96,152,240),(44,92,186),(24,54,126),(14,32,78)]
    R_BLACK  = [(88,92,108),(54,58,70),(32,34,44),(18,20,28)]
    R_WHITE  = [(250,252,255),(220,226,238),(172,182,202),(116,128,150)]
    R_RED    = [(244,96,86),(194,44,44),(132,22,26),(80,12,16)]
    R_GOLD   = [(255,220,110),(224,168,42),(158,108,20),(96,62,12)]
    R_GREEN  = [(102,194,122),(48,134,72),(26,84,44),(14,50,26)]
    R_TEAL   = [(118,222,236),(48,158,178),(26,102,124),(14,60,78)]
    HAIR_BLK = [(84,88,104),(48,52,64),(28,30,40),(16,18,26)]
    HAIR_GLD = [(255,232,126),(234,188,62),(176,128,28),(114,78,16)]
    HAIR_RED = [(255,138,86),(214,82,38),(148,48,20),(92,26,12)]
    EYE_BLU  = [(126,214,255),(46,146,220),(24,88,152),(14,48,90)]
    BG = (20, 30, 46, 255)
    clip_y_hat = meta["bodies"]["medium"]["topY"] + 3  # 22

    def comp(bi, eye=0, hair=-1, beard=-1, hat=-1, acc=-1, top=-1, bot=-1, coat=-1, wpn=None,
             skin_r=SKIN_RAMP, hair_r=HAIR_BLK, eye_r=EYE_BLU, pri_r=R_RED, bot_r=R_NAVY, sec_r=R_GOLD):
        key = BODY_KEYS[bi]
        hx, hy = meta["headOffsetByBody"][key]
        wx, wy = meta["handOffsetByBody"][key]
        c = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        cmap = {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)}
        bmap = {**make_ramp_map(PRIMARY_RAMP, bot_r), **make_ramp_map(SECONDARY_RAMP, sec_r)}
        if coat >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["coats_back"], coat, bi), 0, 0, cmap)
        if hair >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["hairs"], hair, 1), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        apply_layer_with_swap(c, crop_cell(sheets["bodies"], bi, 0), 0, 0, make_ramp_map(SKIN_RAMP, skin_r))
        if eye >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["eyes"], eye, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, eye_r))
        if bot >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["bottoms"], bot, bi), 0, 0, bmap)
        if top >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["tops"], top, bi), 0, 0, cmap)
        if beard >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["beards"], beard, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        if hair >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["hairs"], hair, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r),
                                  clip_top_y=(clip_y_hat if hat >= 0 else None))
        if coat >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["coats"], coat, bi), 0, 0, cmap)
        if acc >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["accessories"], acc, 0), hx, hy, make_ramp_map(SECONDARY_RAMP, sec_r))
        if hat >= 0:
            apply_layer_with_swap(c, crop_cell(sheets["hats"], hat, 0), hx, hy, None)
        if wpn is not None:
            wc, wr = wpn
            is_boot = wc == 5 and wr == 1
            is_fist = wc == 0
            dx_w, dy_w = (0, 0) if is_boot else (wx, wy)
            behind_x = None if (is_boot or is_fist) else meta["weaponBehindMaxXByBody"][key]
            apply_layer_with_swap(c, crop_cell(sheets["weapons"], wc, wr), dx_w, dy_w, None, behind_max_x=behind_x)
        return add_outline(c, OUTLINE)

    def comp_from(src_sheets, src_meta, bi, eye=0, hair=-1, beard=-1, hat=-1, acc=-1, top=-1, bot=-1, coat=-1, wpn=None,
                  skin_r=SKIN_RAMP, hair_r=HAIR_BLK, eye_r=EYE_BLU, pri_r=R_RED, bot_r=R_NAVY, sec_r=R_GOLD):
        key = BODY_KEYS[bi]
        hx, hy = src_meta["headOffsetByBody"][key]
        wx, wy = src_meta["handOffsetByBody"][key]
        c = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        cmap = {**make_ramp_map(PRIMARY_RAMP, pri_r), **make_ramp_map(SECONDARY_RAMP, sec_r)}
        bmap = {**make_ramp_map(PRIMARY_RAMP, bot_r), **make_ramp_map(SECONDARY_RAMP, sec_r)}
        clip_y = src_meta["bodies"]["medium"]["topY"] + 3
        if coat >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["coats_back"], coat, bi), 0, 0, cmap)
        if hair >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["hairs"], hair, 1), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        apply_layer_with_swap(c, crop_cell(src_sheets["bodies"], bi, 0), 0, 0, make_ramp_map(SKIN_RAMP, skin_r))
        if eye >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["eyes"], eye, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, eye_r))
        if bot >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["bottoms"], bot, bi), 0, 0, bmap)
        if top >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["tops"], top, bi), 0, 0, cmap)
        if beard >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["beards"], beard, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r))
        if hair >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["hairs"], hair, 0), hx, hy, make_ramp_map(PRIMARY_RAMP, hair_r),
                                  clip_top_y=(clip_y if hat >= 0 else None))
        if coat >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["coats"], coat, bi), 0, 0, cmap)
        if acc >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["accessories"], acc, 0), hx, hy, make_ramp_map(SECONDARY_RAMP, sec_r))
        if hat >= 0:
            apply_layer_with_swap(c, crop_cell(src_sheets["hats"], hat, 0), hx, hy, None)
        if wpn is not None:
            wc, wr = wpn
            is_boot = wc == 5 and wr == 1
            is_fist = wc == 0
            dx_w, dy_w = (0, 0) if is_boot else (wx, wy)
            behind_x = None if (is_boot or is_fist) else src_meta["weaponBehindMaxXByBody"][key]
            apply_layer_with_swap(c, crop_cell(src_sheets["weapons"], wc, wr), dx_w, dy_w, None, behind_max_x=behind_x)
        return add_outline(c, OUTLINE)

    def face_crop_6x(im, hx, hy):
        face_sz = 24
        fx = max(0, min(CELL - face_sz, round((40.5 + hx) - face_sz / 2)))
        fy = max(0, min(CELL - face_sz, round((23.5 + hy) - face_sz / 2)))
        return im.crop((fx, fy, fx + face_sz, fy + face_sz)).resize((face_sz * 6, face_sz * 6), Image.NEAREST)

    # Sheet 1: v9_user_repro_comparison.png (exact user combo BEFORE vs AFTER + medium & heavy)
    EYE_BRN = [(154,116,84),(104,72,48),(66,42,28),(36,22,14)]
    v8_dir = Path(os.environ.get("V8_BACKUP_DIR", ""))
    has_v8 = v8_dir.is_dir() and (v8_dir / "anchors.json").exists()
    v8_sheets = None
    v8_meta = None
    if has_v8:
        v8_meta = json.loads((v8_dir / "anchors.json").read_text(encoding="utf-8"))
        v8_sheets = {k: Image.open(v8_dir / f"sheet_{k}.png").convert("RGBA") for k in sheets.keys()}

    s_cmp = Image.new("RGBA", (6 * 180, 420), BG)
    d_cmp = ImageDraw.Draw(s_cmp)
    user_kwargs = dict(eye=0, hair=6, top=1, bot=2, wpn=(0, 0), eye_r=EYE_BRN, pri_r=R_RED, bot_r=R_NAVY, sec_r=R_GOLD)
    entries = []
    if has_v8:
        entries.append(("v8 BEFORE slim", comp_from(v8_sheets, v8_meta, 0, **user_kwargs), v8_meta["headOffsetByBody"]["slim"], (255, 130, 130, 255)))
    entries.extend([
        ("v9 AFTER slim",   comp(0, **user_kwargs), meta["headOffsetByBody"]["slim"], (120, 255, 160, 255)),
        ("v9 AFTER medium", comp(1, **user_kwargs), meta["headOffsetByBody"]["medium"], (120, 255, 160, 255)),
        ("v9 AFTER heavy",  comp(2, **user_kwargs), meta["headOffsetByBody"]["heavy"], (120, 255, 160, 255)),
    ])
    if has_v8:
        entries.append(("v8 BEFORE med", comp_from(v8_sheets, v8_meta, 1, **user_kwargs), v8_meta["headOffsetByBody"]["medium"], (255, 130, 130, 255)))
        entries.append(("v8 BEFORE hvy", comp_from(v8_sheets, v8_meta, 2, **user_kwargs), v8_meta["headOffsetByBody"]["heavy"], (255, 130, 130, 255)))
    for ci, (lbl, im, (hx, hy), col) in enumerate(entries):
        x0 = ci * 180 + 10
        full_c = im.crop((20, 12, 60, 77)).resize((160, 260), Image.NEAREST)
        s_cmp.alpha_composite(full_c, (x0, 24))
        s_cmp.alpha_composite(face_crop_6x(im, hx, hy), (x0 + 8, 268))
        d_cmp.text((x0 + 16, 6), lbl, fill=col)
    s_cmp.save(QA_DIR / "v9_user_repro_comparison.png")

    # Sheet 2: v9_all_hairs_3bodies_qa.png (all 14 hairs x 3 bodies at 6x + light-color check row)
    cell_w, cell_h = 152, 168
    s_h = Image.new("RGBA", (9 * cell_w, 6 * cell_h + 10), BG)
    d_h = ImageDraw.Draw(s_h)
    for hi in range(14):
        row = hi // 3
        grp = hi % 3
        y0 = row * cell_h + 6
        for bi, bk in enumerate(BODY_KEYS):
            hx, hy = meta["headOffsetByBody"][bk]
            im = comp(bi, eye=0, hair=hi, top=1, bot=2, eye_r=EYE_BRN, pri_r=R_RED, bot_r=R_NAVY, sec_r=R_GOLD)
            x0 = (grp * 3 + bi) * cell_w + 4
            s_h.alpha_composite(face_crop_6x(im, hx, hy), (x0, y0))
            d_h.text((x0 + 20, y0 + 146), f"h{hi} {bk[0].upper()}", fill=(170, 235, 255, 255))
    # Row 5: light-color hair check (blonde & white) to prove zero dirty black INK specks
    light_tests = [
        (2, HAIR_GLD, "h2 gold"), (4, HAIR_GLD, "h4 gold"), (6, HAIR_GLD, "h6 gold"),
        (10, HAIR_GLD, "h10 gold"), (11, HAIR_GLD, "h11 gold"), (13, HAIR_GLD, "h13 gold"),
        (6, R_WHITE, "h6 wht"), (9, R_WHITE, "h9 wht"), (12, R_WHITE, "h12 wht"),
    ]
    for li, (hi, hr, lbl) in enumerate(light_tests):
        hx, hy = meta["headOffsetByBody"]["medium"]
        im = comp(1, eye=0, hair=hi, top=1, bot=2, hair_r=hr, eye_r=EYE_BRN, pri_r=R_RED, bot_r=R_NAVY, sec_r=R_GOLD)
        x0 = li * cell_w + 4
        y0 = 5 * cell_h + 6
        s_h.alpha_composite(face_crop_6x(im, hx, hy), (x0, y0))
        d_h.text((x0 + 20, y0 + 146), lbl, fill=(255, 226, 128, 255))
    s_h.save(QA_DIR / "v9_all_hairs_3bodies_qa.png")

    # Sheet 3: v9_all_eyes_3bodies_qa.png (all 8 eyes x 3 bodies, bald + with hair_6, 6x zoom)
    s_e = Image.new("RGBA", (8 * cell_w, 6 * cell_h + 10), BG)
    d_e = ImageDraw.Draw(s_e)
    for bi, bk in enumerate(BODY_KEYS):
        hx, hy = meta["headOffsetByBody"][bk]
        for ei in range(8):
            im_bald = comp(bi, eye=ei, hair=-1, top=1, bot=2, eye_r=EYE_BRN)
            x0, y0 = ei * cell_w + 4, bi * cell_h + 6
            s_e.alpha_composite(face_crop_6x(im_bald, hx, hy), (x0, y0))
            d_e.text((x0 + 18, y0 + 146), f"{bk} e{ei} bald", fill=(215, 230, 250, 255))

            im_h6 = comp(bi, eye=ei, hair=6, top=1, bot=2, eye_r=EYE_BRN)
            y1 = (bi + 3) * cell_h + 6
            s_e.alpha_composite(face_crop_6x(im_h6, hx, hy), (x0, y1))
            d_e.text((x0 + 18, y1 + 146), f"{bk} e{ei} h6", fill=(160, 255, 200, 255))
    s_e.save(QA_DIR / "v9_all_eyes_3bodies_qa.png")

    # Sheet 4: v9_beards_acc_hats_qa.png (10 beards, 12 acc, 14 hats + hats w/ hair_6 & hair_10 at 5x)
    tw, th = 128, 138
    s_m = Image.new("RGBA", (8 * tw, 6 * th + 8), BG)
    d_m = ImageDraw.Draw(s_m)
    for bi_ in range(10):
        c = comp(1, eye=0, hair=2, beard=bi_, top=3, bot=2, hair_r=HAIR_GLD).crop((28, 13, 52, 37)).resize((120, 120), Image.NEAREST)
        x0, y0 = (bi_ % 8) * tw + 4, (bi_ // 8) * th + 2
        s_m.alpha_composite(c, (x0, y0))
        d_m.text((x0 + 24, y0 + 122), f"beard{bi_}", fill=(240, 200, 140, 255))
    for ai in range(12):
        slot = 10 + ai
        c = comp(1, eye=0, hair=2, acc=ai, top=3, bot=2, sec_r=R_TEAL).crop((28, 13, 52, 37)).resize((120, 120), Image.NEAREST)
        x0, y0 = (slot % 8) * tw + 4, (slot // 8) * th + 2
        s_m.alpha_composite(c, (x0, y0))
        d_m.text((x0 + 28, y0 + 122), f"acc{ai}", fill=(200, 255, 190, 255))
    for hi in range(14):
        c = comp(1, eye=0, hair=2, hat=hi, top=3, bot=2).crop((26, 9, 54, 37)).resize((120, 120), Image.NEAREST)
        x0, y0 = (hi % 8) * tw + 4, (3 + hi // 8) * th + 2
        s_m.alpha_composite(c, (x0, y0))
        d_m.text((x0 + 28, y0 + 122), f"hat{hi}", fill=(255, 226, 128, 255))
    hat_hair_combos = [
        (0, 6, "h6 hat0"), (5, 6, "h6 hat5"), (6, 6, "h6 hat6"), (10, 6, "h6 hat10"),
        (0, 10, "h10 hat0"), (5, 10, "h10 hat5"), (6, 10, "h10 hat6"), (10, 10, "h10 hat10"),
    ]
    for ci, (ht, hr, lbl) in enumerate(hat_hair_combos):
        c = comp(1, eye=0, hair=hr, hat=ht, top=3, bot=2).crop((26, 9, 54, 37)).resize((120, 120), Image.NEAREST)
        x0, y0 = ci * tw + 4, 5 * th + 2
        s_m.alpha_composite(c, (x0, y0))
        d_m.text((x0 + 18, y0 + 122), lbl, fill=(160, 235, 255, 255))
    s_m.save(QA_DIR / "v9_beards_acc_hats_qa.png")
    print(f"Saved 4 v9 QA contact sheets to {QA_DIR}")


def main():
    OUT_CUSTOMIZER.mkdir(parents=True, exist_ok=True)
    sheet_bodies, body_imgs, body_anchors, body_parts, body_tone_maps = build_bodies_and_segment()

    # Exact calibrated offsets matching each authentic 92a1533 skull & clenched fist
    head_offsets = {
        "slim": [0, 2],
        "medium": [0, 0],
        "heavy": [-1, -2],
    }
    hand_offsets = {
        "slim": [0, 1],
        "medium": [0, 0],
        "heavy": [2, -1],
    }
    weapon_behind_max_x = {
        "slim": 47,
        "medium": 47,
        "heavy": 49,
    }
    print("headOffsetByBody:", head_offsets)
    print("handOffsetByBody:", hand_offsets)
    print("weaponBehindMaxXByBody:", weapon_behind_max_x)

    face_safe = compute_face_safe_mask(body_imgs, head_offsets)
    print(f"face_safe_mask: {len(face_safe)} interior pixels shared across slim/medium/heavy")

    sheet_eyes = build_eyes_sheet(face_safe)
    sheet_beards = build_beards_sheet()
    sheet_acc = build_accessories_sheet()
    sheet_hairs = build_hairs_sheet(body_imgs, head_offsets)
    sheet_hats = build_hats_sheet()
    sheet_tops = build_tops_sheet(body_anchors, body_parts, body_tone_maps)
    sheet_bottoms = build_bottoms_sheet(body_anchors, body_parts, body_tone_maps)
    sheet_coats, sheet_coats_back = build_coats_sheets(body_anchors, body_parts)
    sheet_weapons = build_weapons_sheet(body_imgs, body_anchors, body_parts)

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
    print("Saved anchors.json (cellSize=80)")

    build_contact_sheets(sheets, meta)


if __name__ == "__main__":
    main()
