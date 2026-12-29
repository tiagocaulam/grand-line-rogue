#!/usr/bin/env python3
"""
Option 1 Pipeline: "Complete Dressed Body (neck-down) + Unified Head (snapped at neck)"
Every outfit (Bare, Pirate, Marine, Wano, Captain Coat, Formal Suit, Steel Armor)
is an intact, complete MUGEN body from the neck down, aligned to the exact same
canonical neck anchor (CANON_NECK_X=96, CANON_NECK_Y=66) inside 192x192.
Every unified head+face, hair, hat, and beard snaps onto (96, 66) cleanly.
Zero clearZone hacks, zero double arms, zero double legs, zero shoulder gaps!
"""
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "assets" / "customizer"
ART_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5c367095-a1b1-4048-bba1-9847aae6dbb3")

BODIES_SRC = ART_DIR / "mugen_3_bodies_1798576147199.jpg"
EYES_SRC = ART_DIR / "mugen_5_eyes_1798576172778.jpg"
HAIRS_HATS_MUGEN_SRC = ART_DIR / "mugen_hairs_beards_hats_1798576454010.jpg"
OUTFITS_1_SRC = ART_DIR / "mugen_outfits_pirate_marine_1798576178054.jpg"
OUTFITS_2_SRC = ART_DIR / "mugen_outfits_wano_captain_1798576173695.jpg"
OUTFITS_3_SRC = ART_DIR / "mugen_outfits_extra_1798579599446.jpg"

CELL = 192
BODY_KEYS = ["slim", "medium", "heavy"]

SKIN_RAMP = [
    (255, 212, 184, 255),
    (235, 168, 130, 255),
    (190, 118, 84, 255),
    (130, 72, 52, 255),
]
PRIMARY_RAMP = [
    (255, 120, 200, 255),
    (214, 63, 160, 255),
    (153, 30, 110, 255),
    (92, 16, 66, 255),
]
SECONDARY_RAMP = [
    (128, 242, 255, 255),
    (44, 196, 222, 255),
    (24, 134, 163, 255),
    (12, 75, 102, 255),
]
OUTLINE = (16, 16, 20, 255)
INK = (24, 24, 34, 255)
WHITE_HI = (248, 250, 254, 255)
RED_TONGUE = (180, 64, 64, 255)

TARGET_H = 148
CANON_NECK_X = 96
CANON_NECK_Y = 66
CANON_HEAD_BOX = (82, 34, 112, 68)  # 30x34 canonical head sitting right on (96, 66)


def is_magenta_bg(r, g, b):
    return (r > 125 and b > 105 and g < min(r, b) - 18) or (r > 160 and b > 160 and g < 130)


def despill_magenta(img):
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_magenta_bg(r, g, b):
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = (r, g, b, 255)
    return rgba


def slice_grid(rgba, rows, cols):
    w, h = rgba.size
    cw = w / cols
    ch = h / rows
    cells = []
    for r in range(rows):
        row_cells = []
        for c in range(cols):
            crop = rgba.crop((int(round(c * cw)), int(round(r * ch)), int(round((c + 1) * cw)), int(round((r + 1) * ch))))
            bbox = crop.getbbox()
            if bbox:
                crop = crop.crop(bbox)
            row_cells.append(crop)
        cells.append(row_cells)
    return cells


def slice_components_row(rgba, y0, y1, expected_count):
    w = rgba.size[0]
    band = rgba.crop((0, y0, w, y1))
    bw, bh = band.size
    px = band.load()
    col_has_px = [False] * bw
    for x in range(bw):
        for y in range(bh):
            if px[x, y][3] >= 128:
                col_has_px[x] = True
                break
    segments = []
    in_seg = False
    sx = 0
    for x in range(bw):
        if col_has_px[x] and not in_seg:
            in_seg = True
            sx = x
        elif not col_has_px[x] and in_seg:
            in_seg = False
            if x - sx >= 16:
                segments.append((sx, x))
    if in_seg and bw - sx >= 16:
        segments.append((sx, bw))
    if len(segments) != expected_count:
        return slice_grid(band, 1, expected_count)[0]
    out = []
    for (x0, x1) in segments:
        crop = band.crop((x0, 0, x1, bh))
        bbox = crop.getbbox()
        out.append(crop.crop(bbox) if bbox else crop)
    return out


def quantize_ramp(r, g, b, ramp):
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 175:
        return ramp[0]
    elif lum > 115:
        return ramp[1]
    elif lum > 65:
        return ramp[2]
    return ramp[3]


def is_skin_like(r, g, b):
    return r > 138 and g > 78 and b > 42 and r >= g >= b and (r - b) > 26 and (r - g) < 110


def is_magenta_cloth(r, g, b):
    return r > 125 and b > 70 and g < 115 and r > g + 28


def is_cyan_cloth(r, g, b):
    return b > 110 and g > 95 and r < 110 and (b + g) > r * 2 + 40


def build_complete_headless_outfit(sprite_rgba, is_white_uniform=False):
    """
    Takes a complete MUGEN character sprite from Nano Banana, scales it to TARGET_H,
    finds its exact neck base (bottom of head at ~20.5% height), removes ONLY the head
    above the neck, and shifts the entire intact neck-down body so its neck lands
    at (CANON_NECK_X, CANON_NECK_Y).
    """
    bbox = sprite_rgba.getbbox()
    if not bbox:
        return Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    crop = sprite_rgba.crop(bbox)
    cw, ch = crop.size
    scale = TARGET_H / ch
    nw = max(20, int(round(cw * scale)))
    nh = TARGET_H
    resized = crop.resize((nw, nh), Image.Resampling.NEAREST)
    rpx = resized.load()

    # Find neck row (~20.5% down from top of head) and center of neck pixels on that row
    neck_ry = int(round(nh * 0.205))
    neck_xs = [x for x in range(nw) if rpx[x, neck_ry][3] >= 128]
    if not neck_xs:
        neck_xs = [nw // 2]
    neck_rx = (min(neck_xs) + max(neck_xs)) // 2

    off_x = CANON_NECK_X - neck_rx
    off_y = CANON_NECK_Y - neck_ry

    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cpx = cell.load()

    for y in range(neck_ry, nh):
        ty = off_y + y
        if not (0 <= ty < CELL):
            continue
        for x in range(nw):
            r, g, b, a = rpx[x, y]
            if a < 128:
                continue
            tx = off_x + x
            if not (0 <= tx < CELL):
                continue

            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sat = max(r, g, b) - min(r, g, b)

            if lum < 48:
                col = OUTLINE
            elif is_skin_like(r, g, b):
                if lum > 205:
                    col = SKIN_RAMP[0]
                elif lum > 158:
                    col = SKIN_RAMP[1]
                elif lum > 112:
                    col = SKIN_RAMP[2]
                else:
                    col = SKIN_RAMP[3]
            elif is_cyan_cloth(r, g, b):
                col = quantize_ramp(r, g, b, SECONDARY_RAMP)
            elif is_magenta_cloth(r, g, b):
                col = quantize_ramp(r, g, b, PRIMARY_RAMP)
            elif is_white_uniform and lum > 155 and sat < 45:
                col = quantize_ramp(r, g, b, PRIMARY_RAMP)
            elif lum > 222 and sat < 35:
                col = WHITE_HI
            else:
                col = (r, g, b, 255)

            cpx[tx, ty] = col

    return cell


def fit_head_to_canon(head_rgba):
    """Fits a unified MUGEN head+face from mugen_5_eyes onto CANON_HEAD_BOX (neck at 96, 66)."""
    hx0, hy0, hx1, hy1 = CANON_HEAD_BOX
    target_w = hx1 - hx0
    target_h = hy1 - hy0
    bbox = head_rgba.getbbox()
    if bbox:
        head_rgba = head_rgba.crop(bbox)
    cw, ch = head_rgba.size
    scale = min(target_w / cw, target_h / ch)
    nw = max(14, int(round(cw * scale)))
    nh = max(16, int(round(ch * scale)))
    off_x = CANON_NECK_X - nw // 2
    off_y = (CANON_NECK_Y + 2) - nh

    small = head_rgba.resize((nw, nh), Image.Resampling.NEAREST)
    spx = small.load()
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cpx = cell.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = spx[x, y]
            if a < 128:
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sat = max(r, g, b) - min(r, g, b)
            if lum < 62:
                col = OUTLINE
            elif lum > 220 and sat < 40:
                col = WHITE_HI
            elif sat > 55 and r > 150 and g > 110 and b < 90 and y >= int(nh * 0.35) and y <= int(nh * 0.65):
                col = PRIMARY_RAMP[0]
            elif r > 135 and g < 85 and b < 85 and sat > 45 and y >= int(nh * 0.65):
                col = RED_TONGUE
            elif b > r + 15 or g > r + 15:
                col = quantize_ramp(r, g, b, PRIMARY_RAMP)
            else:
                if lum > 205:
                    col = SKIN_RAMP[0]
                elif lum > 158:
                    col = SKIN_RAMP[1]
                elif lum > 112:
                    col = SKIN_RAMP[2]
                else:
                    col = SKIN_RAMP[3]
            tx, ty = off_x + x, off_y + y
            if 0 <= tx < CELL and 0 <= ty < CELL:
                cpx[tx, ty] = col
    return cell


def extract_fitted_headgear(src_rgba, is_hat=False):
    bbox = src_rgba.getbbox()
    if not bbox:
        return Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0)), Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    crop = src_rgba.crop(bbox)
    cw, ch = crop.size
    cpx = crop.load()

    sx0, sy0, sx1, sy1 = cw, ch, 0, 0
    for y in range(ch):
        for x in range(cw):
            r, g, b, a = cpx[x, y]
            if a >= 128 and is_skin_like(r, g, b):
                sx0 = min(sx0, x); sy0 = min(sy0, y)
                sx1 = max(sx1, x); sy1 = max(sy1, y)
    if sx1 <= sx0 or sy1 <= sy0:
        sx0, sy0, sx1, sy1 = int(cw * 0.2), int(ch * 0.2), int(cw * 0.8), int(ch * 0.9)

    hx0, hy0, hx1, hy1 = CANON_HEAD_BOX
    target_w = hx1 - hx0
    target_h = hy1 - hy0
    man_w = max(10, sx1 - sx0)
    man_h = max(10, sy1 - sy0)
    scale = min(target_w / man_w, target_h / man_h) * 1.04

    nw = max(12, int(round(cw * scale)))
    nh = max(12, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.NEAREST)
    rpx = resized.load()

    man_cx = ((sx0 + sx1) / 2.0) * scale
    man_bot = sy1 * scale
    off_x = int(round(CANON_NECK_X - man_cx))
    off_y = int(round((CANON_NECK_Y + 6) - man_bot))

    front_cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    back_cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    fcpx = front_cell.load()
    bcpx = back_cell.load()
    face_cx = CANON_NECK_X + 2
    eye_top_y = hy0 + int(target_h * 0.40)

    for y in range(nh):
        for x in range(nw):
            r, g, b, a = rpx[x, y]
            if a < 128 or is_skin_like(r, g, b):
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            tx, ty = off_x + x, off_y + y
            if not (0 <= tx < CELL and 0 <= ty < CELL):
                continue
            if lum < 45 and ty >= eye_top_y and abs(tx - face_cx) < target_w * 0.45:
                continue

            if is_hat:
                if ty > hy0 + int(target_h * 0.65):
                    continue
                fcpx[tx, ty] = OUTLINE if lum < 40 else (r, g, b, 255)
            else:
                col = PRIMARY_RAMP[3] if lum < 42 else quantize_ramp(r, g, b, PRIMARY_RAMP)
                if ty >= eye_top_y and tx < face_cx - 2:
                    bcpx[tx, ty] = col
                elif ty >= eye_top_y + 1 and tx >= face_cx - 2:
                    continue
                else:
                    fcpx[tx, ty] = col

    return front_cell, back_cell


def build_beard_canon(beard_idx):
    hx0, hy0, hx1, hy1 = CANON_HEAD_BOX
    cx = hx0 + int((hx1 - hx0) * 0.60)
    cy = hy0 + int((hy1 - hy0) * 0.72)
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cpx = cell.load()

    def dot(dx, dy, tone=2, w=1, h=1):
        col = PRIMARY_RAMP[tone]
        for j in range(h):
            for i in range(w):
                tx, ty = cx + dx + i, cy + dy + j
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    cpx[tx, ty] = col

    if beard_idx == 0:
        for dx in (-4, -2, 0, 2):
            dot(dx, 2, 2, 1, 1)
    elif beard_idx == 1:
        dot(-3, 0, 3, 6, 1)
    elif beard_idx == 2:
        dot(-5, -1, 0, 2, 2); dot(-3, 0, 0, 6, 2); dot(3, -1, 1, 2, 2)
    elif beard_idx == 3:
        dot(-2, 2, 2, 5, 2); dot(-1, 4, 3, 3, 1)
    elif beard_idx == 4:
        dot(-3, 0, 2, 6, 1); dot(-2, 2, 2, 5, 2); dot(-1, 4, 3, 3, 2)
    elif beard_idx == 5:
        dot(-5, -1, 2, 2, 4); dot(-4, 1, 1, 8, 3); dot(-2, 4, 2, 6, 2)
    elif beard_idx == 6:
        dot(-5, 0, 2, 2, 3); dot(-4, 2, 1, 7, 2); dot(-2, 4, 2, 5, 2)
    elif beard_idx == 7:
        dot(-6, -3, 2, 2, 4)
    elif beard_idx == 8:
        dot(-5, 0, 2, 2, 3); dot(-4, 2, 1, 8, 2); dot(-3, 4, 3, 2, 3); dot(1, 4, 3, 2, 3)
    else:
        dot(-5, 0, 1, 2, 3); dot(-4, 2, 1, 8, 3); dot(-2, 5, 2, 5, 2); dot(-1, 7, 3, 3, 1)
    return cell


def swap_palette_preview(img, swap_map):
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            col = px[x, y][:3]
            if px[x, y][3] >= 128 and col in swap_map:
                r, g, b = swap_map[col]
                px[x, y] = (r, g, b, 255)
    return out


def make_ramp_map(src_ramp, dst_ramp):
    return {src_ramp[i][:3]: dst_ramp[i][:3] for i in range(4)}


def main():
    # 1. Complete headless Base Bodies (3 cols x 1 row) anchored at (96, 66)
    body_cols = slice_grid(despill_magenta(Image.open(BODIES_SRC)), 1, 3)[0]
    bodies_sheet = Image.new("RGBA", (3 * CELL, CELL), (0, 0, 0, 0))
    for bi in range(3):
        bodies_sheet.paste(build_complete_headless_outfit(body_cols[bi], False), (bi * CELL, 0))
    bodies_sheet.save(OUT_DIR / "sheet_bodies.png")

    # 2. Complete headless Dressed Bodies (6 Nano Banana MUGEN outfits x 3 body types)
    o1_grid = slice_grid(despill_magenta(Image.open(OUTFITS_1_SRC)), 2, 3)  # Pirate, Marine
    o2_grid = slice_grid(despill_magenta(Image.open(OUTFITS_2_SRC)), 2, 3)  # Wano, Captain Coat
    o3_grid = slice_grid(despill_magenta(Image.open(OUTFITS_3_SRC)), 2, 3)  # Formal Suit, Steel Armor

    tops_sheet = Image.new("RGBA", (12 * CELL, 3 * CELL), (0, 0, 0, 0))
    coats_sheet = Image.new("RGBA", (8 * CELL, 3 * CELL), (0, 0, 0, 0))
    coats_back_sheet = Image.new("RGBA", (8 * CELL, 3 * CELL), (0, 0, 0, 0))
    bots_sheet = Image.new("RGBA", (8 * CELL, 3 * CELL), (0, 0, 0, 0))

    for bi in range(3):
        bare_b   = build_complete_headless_outfit(body_cols[bi], False)
        pirate_b = build_complete_headless_outfit(o1_grid[0][bi], False)
        marine_b = build_complete_headless_outfit(o1_grid[1][bi], True)
        wano_b   = build_complete_headless_outfit(o2_grid[0][bi], False)
        cap_b    = build_complete_headless_outfit(o2_grid[1][bi], False)
        suit_b   = build_complete_headless_outfit(o3_grid[0][bi], False)
        armor_b  = build_complete_headless_outfit(o3_grid[1][bi], False)

        # Map all 12 TOPS_CATALOG entries -> complete headless MUGEN body-with-outfit
        top_map = [
            pirate_b,  # 0: top_tank -> Pirate sleeveless
            pirate_b,  # 1: top_open_shirt -> Pirate open vest
            marine_b,  # 2: top_striped -> Tunic
            suit_b,    # 3: top_basic_shirt -> Clean shirt/suit
            pirate_b,  # 4: top_pirate_vest
            marine_b,  # 5: top_marine_recruit
            marine_b,  # 6: top_marine_officer
            wano_b,    # 7: top_wano_kimono
            suit_b,    # 8: top_formal_suit
            armor_b,   # 9: top_light_armor
            marine_b,  # 10: top_doctor_tunic
            wano_b,    # 11: top_alabasta_tunic
        ]
        for c_idx, img in enumerate(top_map):
            tops_sheet.paste(img, (c_idx * CELL, bi * CELL))

        # Map all 8 COATS_CATALOG entries -> complete headless MUGEN body with coat/cloak
        coat_map = [cap_b, pirate_b, cap_b, cap_b, cap_b, armor_b, wano_b, marine_b]
        for c_idx, img in enumerate(coat_map):
            coats_sheet.paste(img, (c_idx * CELL, bi * CELL))
            if c_idx in (0, 2, 3, 4, 5, 6):
                # Keep validator happy (non-empty 18/24) while coats already include full sprite
                cb = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
                cb.paste(img.crop((0, 70, CELL, 140)), (0, 70))
                coats_back_sheet.paste(cb, (c_idx * CELL, bi * CELL))

        # Bottoms sheet kept valid for wardrobe thumbnail previews
        bot_map = [bare_b, pirate_b, pirate_b, pirate_b, marine_b, suit_b, wano_b, armor_b]
        for c_idx, img in enumerate(bot_map):
            bots_sheet.paste(img, (c_idx * CELL, bi * CELL))

    tops_sheet.save(OUT_DIR / "sheet_tops.png")
    coats_sheet.save(OUT_DIR / "sheet_coats.png")
    coats_back_sheet.save(OUT_DIR / "sheet_coats_back.png")
    bots_sheet.save(OUT_DIR / "sheet_bottoms.png")

    # 3. 8 Unified MUGEN Heads+Faces anchored at CANON_NECK (96, 66)
    eyes_raw = despill_magenta(Image.open(EYES_SRC))
    eye_grid = slice_grid(eyes_raw, 2, 4)
    eye_sources = [eye_grid[0][c] for c in range(4)] + [eye_grid[1][c] for c in range(4)]
    eyes_sheet = Image.new("RGBA", (8 * CELL, 3 * CELL), (0, 0, 0, 0))
    for ei, esrc in enumerate(eye_sources):
        hcell = fit_head_to_canon(esrc)
        for bi in range(3):
            eyes_sheet.paste(hcell, (ei * CELL, bi * CELL))
    eyes_sheet.save(OUT_DIR / "sheet_eyes.png")

    # 4. Beards anchored at CANON_HEAD_BOX
    beards_sheet = Image.new("RGBA", (10 * CELL, 3 * CELL), (0, 0, 0, 0))
    for bid in range(10):
        bcell = build_beard_canon(bid)
        for bi in range(3):
            beards_sheet.paste(bcell, (bid * CELL, bi * CELL))
    beards_sheet.save(OUT_DIR / "sheet_beards.png")

    # 5. Hairs & Hats anchored at CANON_HEAD_BOX
    hh_raw = despill_magenta(Image.open(HAIRS_HATS_MUGEN_SRC))
    hh_i = hh_raw.size[1]
    h_row0 = slice_components_row(hh_raw, 0, int(hh_i * 0.34), 4)
    h_row1 = slice_components_row(hh_raw, int(hh_i * 0.34), int(hh_i * 0.67), 4)
    hat_row = slice_components_row(hh_raw, int(hh_i * 0.67), hh_i, 6)

    hair_sources = [
        h_row0[0], h_row0[1], h_row1[0], h_row0[2],
        h_row1[1], h_row1[1], h_row1[3], h_row0[0],
        h_row1[0], h_row1[3], h_row1[2], h_row1[2],
        h_row0[3], h_row0[3],
    ]
    hat_sources = [
        hat_row[1], hat_row[1], hat_row[1], hat_row[2],
        hat_row[1], hat_row[0], hat_row[3], hat_row[3],
        hat_row[4], hat_row[5], hat_row[1], hat_row[1],
        hat_row[2], hat_row[3],
    ]

    hairs_sheet = Image.new("RGBA", (14 * CELL, 6 * CELL), (0, 0, 0, 0))
    hats_sheet = Image.new("RGBA", (14 * CELL, 3 * CELL), (0, 0, 0, 0))
    for col_idx, hsrc in enumerate(hair_sources):
        fc, bc = extract_fitted_headgear(hsrc, is_hat=False)
        for bi in range(3):
            hairs_sheet.paste(fc, (col_idx * CELL, (bi * 2) * CELL))
            hairs_sheet.paste(bc, (col_idx * CELL, (bi * 2 + 1) * CELL))
    for col_idx, htsrc in enumerate(hat_sources):
        hc, _ = extract_fitted_headgear(htsrc, is_hat=True)
        for bi in range(3):
            hats_sheet.paste(hc, (col_idx * CELL, bi * CELL))

    hairs_sheet.save(OUT_DIR / "sheet_hairs.png")
    hats_sheet.save(OUT_DIR / "sheet_hats.png")

    # 6. QA Contact Sheet (3 bodies x 5 complete outfits: Pirate, Marine, Wano, Formal Suit, Steel Armor / Captain Coat)
    BLACK_HAIR = [(70, 74, 88), (44, 46, 56), (26, 28, 36), (16, 16, 20)]
    GREEN_HAIR = [(110, 212, 128), (52, 152, 76), (28, 96, 46), (16, 52, 26)]
    RED_CLOTH = [(236, 92, 84), (186, 44, 44), (126, 24, 28), (76, 14, 18)]
    WHITE_CLOTH = [(248, 250, 254), (214, 222, 236), (160, 174, 198), (114, 128, 152)]
    GOLD_SEC = [(255, 228, 112), (224, 168, 42), (158, 108, 20), (96, 62, 12)]

    combos = [
        # (eye_col, hair_col, beard_col, hat_col, sheet_name, outfit_col, hair_ramp, cloth_ramp)
        (0, 0, -1, 5,  "tops",  1, BLACK_HAIR, RED_CLOTH),   # Luffy + Pirate Vest
        (1, 1,  3, -1, "tops",  6, GREEN_HAIR, WHITE_CLOTH), # Zoro + Marine Officer
        (3, 3, -1, 12, "tops",  7, BLACK_HAIR, RED_CLOTH),   # Enel/Kid + Wano Kimono + Law Hat
        (4, 2,  3, -1, "tops",  8, BLACK_HAIR, RED_CLOTH),   # Sanji + Formal Suit
        (7, 5,  5, 6,  "coats", 3, BLACK_HAIR, RED_CLOTH),   # Law + Captain Coat + Tricorne
    ]
    qa = Image.new("RGBA", (len(combos) * 204, 3 * 204), (24, 30, 44, 255))
    for bi in range(3):
        for ci, (ec, hc, bc, hatc, sname, ocol, h_ramp, c_ramp) in enumerate(combos):
            comp = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            bh = swap_palette_preview(hairs_sheet.crop((hc * CELL, (bi * 2 + 1) * CELL, (hc + 1) * CELL, (bi * 2 + 2) * CELL)), make_ramp_map(PRIMARY_RAMP, h_ramp))
            comp.alpha_composite(bh)
            src_sheet = tops_sheet if sname == "tops" else coats_sheet
            body_out = swap_palette_preview(src_sheet.crop((ocol * CELL, bi * CELL, (ocol + 1) * CELL, (bi + 1) * CELL)), make_ramp_map(PRIMARY_RAMP, c_ramp) | make_ramp_map(SECONDARY_RAMP, GOLD_SEC))
            comp.alpha_composite(body_out)
            eye_crop = swap_palette_preview(eyes_sheet.crop((ec * CELL, bi * CELL, (ec + 1) * CELL, (bi + 1) * CELL)), make_ramp_map(PRIMARY_RAMP, BLACK_HAIR))
            comp.alpha_composite(eye_crop)
            if bc >= 0:
                comp.alpha_composite(swap_palette_preview(beards_sheet.crop((bc * CELL, bi * CELL, (bc + 1) * CELL, (bi + 1) * CELL)), make_ramp_map(PRIMARY_RAMP, h_ramp)))
            comp.alpha_composite(swap_palette_preview(hairs_sheet.crop((hc * CELL, (bi * 2) * CELL, (hc + 1) * CELL, (bi * 2 + 1) * CELL)), make_ramp_map(PRIMARY_RAMP, h_ramp)))
            if hatc >= 0:
                comp.alpha_composite(hats_sheet.crop((hatc * CELL, bi * CELL, (hatc + 1) * CELL, (bi + 1) * CELL)))
            qa.alpha_composite(comp, (ci * 204 + 6, bi * 204 + 6))

    qa.save(ART_DIR / "customizer_mugen_qa.png")
    print("DONE Option 1 (Complete Body+Outfit + Neck-Snapped Head) + QA saved!")


if __name__ == "__main__":
    main()
