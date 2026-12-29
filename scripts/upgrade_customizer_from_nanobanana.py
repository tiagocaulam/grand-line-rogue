#!/usr/bin/env python3
"""
Builds 192x192 customizer sheets so the body (upscaled 1.5x from 128x128 -> ~105px tall)
matches the exact anime/One Piece proportion (~21% head-to-total-height, like sanji.png & enel_ally.png)
of the intact 24x28 Nano Banana 3/4-right head+face.
"""
import json
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "assets" / "customizer"
ART_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5c367095-a1b1-4048-bba1-9847aae6dbb3")

HEADS_SRC = ART_DIR / "jus_heads_nanobanana_1798575648176.jpg"
HAIRS_HATS_SRC = ART_DIR / "op_hairs_hats_sheet_1798573669005.jpg"

OLD_CELL = 128
CELL = 192
SCALE = CELL / OLD_CELL  # 1.5x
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
OUTLINE = (16, 16, 20, 255)
INK = (24, 24, 34, 255)
WHITE_HI = (248, 250, 254, 255)
RED_TONGUE = (180, 64, 64, 255)

# In 192x192 (1.5x of 128x128):
# - Body feet at y=177, shoulders at y=79(slim), 75(med), 68(heavy), neck at y=75/71/65
# - Intact 24x28 Nano Banana head+face sits cleanly on the neck -> total height ~133px (head ~21%!)
HEAD_SPECS = {
    "slim":   {"hx": 85, "hy": 48, "hw": 24, "hh": 28, "neck_y": 75, "neck_x0": 92, "neck_x1": 103, "hair_box": (81, 39, 111, 74), "hat_box": (77, 33, 115, 60)},
    "medium": {"hx": 85, "hy": 44, "hw": 24, "hh": 28, "neck_y": 71, "neck_x0": 91, "neck_x1": 104, "hair_box": (81, 35, 111, 70), "hat_box": (77, 29, 115, 56)},
    "heavy":  {"hx": 85, "hy": 39, "hw": 25, "hh": 28, "neck_y": 66, "neck_x0": 89, "neck_x1": 107, "hair_box": (81, 30, 112, 65), "hat_box": (77, 24, 116, 51)},
}


def is_magenta_bg(r, g, b):
    return r > 165 and b > 165 and g < 115 and (r + b) - 2 * g > 170


def despill_magenta(img):
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_magenta_bg(r, g, b) or (r > 150 and b > 150 and g < 130):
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


def quantize_primary(r, g, b):
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 175:
        return PRIMARY_RAMP[0]
    elif lum > 115:
        return PRIMARY_RAMP[1]
    elif lum > 65:
        return PRIMARY_RAMP[2]
    return PRIMARY_RAMP[3]


def is_skin_like(r, g, b):
    return r > 140 and g > 85 and b > 55 and r > g >= b and (r - b) > 25 and (r - g) < 95


def extract_intact_nanobanana_head(head_rgba, hw, hh):
    sw, sh = head_rgba.size
    spx = head_rgba.load()
    out = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))
    opx = out.load()

    for ty in range(hh):
        sy = min(sh - 1, int((ty + 0.5) * sh / hh))
        for tx in range(hw):
            sx = min(sw - 1, int((tx + 0.5) * sw / hw))
            r, g, b, a = spx[sx, sy]
            if a < 128:
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sat = max(r, g, b) - min(r, g, b)

            if lum < 68:
                opx[tx, ty] = OUTLINE
            elif lum > 224 and sat < 35:
                opx[tx, ty] = WHITE_HI
            elif sat > 55 and r > 150 and g > 110 and b < 90:
                opx[tx, ty] = PRIMARY_RAMP[0]
            elif r > 130 and g < 85 and b < 85 and sat > 45:
                opx[tx, ty] = RED_TONGUE
            elif not is_skin_like(r, g, b) and sat > 45 and lum < 195:
                opx[tx, ty] = quantize_primary(r, g, b)
            else:
                if lum > 205:
                    opx[tx, ty] = SKIN_RAMP[0]
                elif lum > 162:
                    opx[tx, ty] = SKIN_RAMP[1]
                elif lum > 118:
                    opx[tx, ty] = SKIN_RAMP[2]
                else:
                    opx[tx, ty] = SKIN_RAMP[3]
    return out


def build_beard_for_head(beard_idx, body_key):
    spec = HEAD_SPECS[body_key]
    hx, hy = spec["hx"], spec["hy"]
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cpx = cell.load()
    cx = hx + 15
    cy = hy + 20

    def dot(dx, dy, tone=2, w=1, h=1):
        col = PRIMARY_RAMP[tone]
        for j in range(h):
            for i in range(w):
                tx, ty = cx + dx + i, cy + dy + j
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    cpx[tx, ty] = col

    if beard_idx == 0:
        for dx in (-5, -3, -1, 1, 3):
            dot(dx, 3, 2, 1, 1)
        dot(-1, 4, 2, 4, 1)
    elif beard_idx == 1:
        dot(-3, 0, 3, 8, 1)
    elif beard_idx == 2:
        dot(-6, -1, 0, 2, 2)
        dot(-4, 0, 0, 8, 2)
        dot(4, -1, 1, 2, 2)
    elif beard_idx == 3:
        dot(-2, 3, 2, 6, 3)
        dot(-1, 6, 3, 4, 1)
    elif beard_idx == 4:
        dot(-3, 0, 2, 7, 1)
        dot(-2, 3, 2, 6, 3)
        dot(-1, 6, 3, 4, 2)
    elif beard_idx == 5:
        dot(-7, -1, 2, 3, 5)
        dot(-5, 2, 1, 11, 4)
        dot(-3, 5, 2, 8, 2)
    elif beard_idx == 6:
        dot(-7, 0, 2, 3, 4)
        dot(-5, 2, 1, 10, 3)
        dot(-3, 5, 2, 7, 2)
    elif beard_idx == 7:
        dot(-8, -4, 2, 2, 6)
    elif beard_idx == 8:
        dot(-7, 0, 2, 3, 4)
        dot(-5, 2, 1, 11, 3)
        dot(-4, 5, 3, 3, 4)
        dot(1, 5, 3, 3, 4)
    else:
        dot(-7, 0, 1, 3, 4)
        dot(-5, 2, 1, 11, 4)
        dot(-3, 6, 2, 7, 3)
        dot(-1, 9, 3, 4, 2)

    return cell


def extract_hair(hair_rgba, target_w, target_h):
    w, h = hair_rgba.size
    px = hair_rgba.load()
    feat = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fpx = feat.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0 or is_skin_like(r, g, b):
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            fpx[x, y] = PRIMARY_RAMP[3] if lum < 34 else quantize_primary(r, g, b)
    bbox = feat.getbbox()
    if bbox:
        feat = feat.crop(bbox)
    return feat.resize((target_w, target_h), Image.Resampling.NEAREST)


def quantize_hat(hat_rgba, target_w, target_h):
    bbox = hat_rgba.getbbox()
    if bbox:
        hat_rgba = hat_rgba.crop(bbox)
    small = hat_rgba.resize((target_w, target_h), Image.Resampling.NEAREST)
    px = small.load()
    for y in range(target_h):
        for x in range(target_w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if lum < 35:
                px[x, y] = OUTLINE
    return small


def ensure_192_sheet(filename, cols, rows):
    path = OUT_DIR / filename
    img = Image.open(path).convert("RGBA")
    if img.size == (cols * OLD_CELL, rows * OLD_CELL):
        img = img.resize((cols * CELL, rows * CELL), Image.Resampling.NEAREST)
        img.save(path)
    return img


def main():
    # Upscale body/clothing/weapon/accessory sheets 1.5x (128 -> 192) cleanly if still 128
    bodies_img = ensure_192_sheet("sheet_bodies.png", 3, 1)
    tops_sheet = ensure_192_sheet("sheet_tops.png", 12, 3)
    bots_sheet = ensure_192_sheet("sheet_bottoms.png", 8, 3)
    ensure_192_sheet("sheet_coats.png", 8, 3)
    ensure_192_sheet("sheet_coats_back.png", 8, 3)
    ensure_192_sheet("sheet_weapons.png", 6, 3)

    # Accessories: re-center onto the 24x28 head inside 192x192
    acc_path = OUT_DIR / "sheet_accessories.png"
    acc_img = Image.open(acc_path).convert("RGBA")
    if acc_img.size == (12 * OLD_CELL, OLD_CELL):
        new_acc = Image.new("RGBA", (12 * CELL, CELL), (0, 0, 0, 0))
        for c in range(12):
            cell_c = acc_img.crop((c * OLD_CELL, 0, (c + 1) * OLD_CELL, OLD_CELL))
            # Shift from old 128 head center (65, 37) to new 192 medium head center (97, 58)
            new_acc.paste(cell_c, (c * CELL + 32, 21), cell_c)
        new_acc.save(acc_path)

    heads_raw = despill_magenta(Image.open(HEADS_SRC))
    head_grid = slice_grid(heads_raw, 2, 4)
    head_sources = [head_grid[0][c] for c in range(4)] + [head_grid[1][c] for c in range(4)]

    hairs_raw = despill_magenta(Image.open(HAIRS_HATS_SRC))
    hw_img, hh_img = hairs_raw.size
    hair_grid = slice_grid(hairs_raw.crop((0, 0, hw_img, int(hh_img * 0.50))), 2, 7)
    hat_grid = slice_grid(hairs_raw.crop((0, int(hh_img * 0.50), hw_img, hh_img)), 2, 7)

    hair_sources = [
        hair_grid[0][0], hair_grid[0][1], hair_grid[0][3], hair_grid[0][2],
        hair_grid[0][6], hair_grid[1][5], hair_grid[1][4], hair_grid[1][0],
        hair_grid[0][4], hair_grid[1][6], hair_grid[1][1], hair_grid[1][1],
        hair_grid[0][5], hair_grid[1][3],
    ]
    hat_sources = [
        hat_grid[0][6], hat_grid[1][2], hat_grid[1][6], hat_grid[1][2],
        hat_grid[1][6], hat_grid[0][0], hat_grid[0][5], hat_grid[1][1],
        hat_grid[0][3], hat_grid[1][5], hat_grid[0][1], hat_grid[0][1],
        hat_grid[0][2], hat_grid[1][4],
    ]

    # 1. Bodies (192x192): place intact 24x28 Nano Banana head on the 1.5x body neck
    bpx = bodies_img.load()
    for bi, bkey in enumerate(BODY_KEYS):
        spec = HEAD_SPECS[bkey]
        ox = bi * CELL
        for y in range(0, spec["neck_y"]):
            for x in range(ox, ox + CELL):
                bpx[x, y] = (0, 0, 0, 0)
        for y in range(spec["neck_y"] - 4, spec["neck_y"] + 3):
            for x in range(spec["neck_x0"], spec["neck_x1"] + 1):
                bpx[ox + x, y] = SKIN_RAMP[2]
            bpx[ox + spec["neck_x0"] - 1, y] = OUTLINE
            bpx[ox + spec["neck_x1"] + 1, y] = OUTLINE
        base_head = extract_intact_nanobanana_head(head_sources[4], spec["hw"], spec["hh"])
        bodies_img.alpha_composite(base_head, (ox + spec["hx"], spec["hy"]))
    bodies_img.save(OUT_DIR / "sheet_bodies.png")

    # 2. Eyes/Faces (8x3 of 192x192)
    eyes_sheet = Image.new("RGBA", (8 * CELL, 3 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        spec = HEAD_SPECS[bkey]
        for ei, hsrc in enumerate(head_sources):
            head_img = extract_intact_nanobanana_head(hsrc, spec["hw"], spec["hh"])
            cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            cell.paste(head_img, (spec["hx"], spec["hy"]), head_img)
            eyes_sheet.paste(cell, (ei * CELL, bi * CELL))
    eyes_sheet.save(OUT_DIR / "sheet_eyes.png")

    # 3. Beards (10x3 of 192x192)
    beards_sheet = Image.new("RGBA", (10 * CELL, 3 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        for bid in range(10):
            beards_sheet.paste(build_beard_for_head(bid, bkey), (bid * CELL, bi * CELL))
    beards_sheet.save(OUT_DIR / "sheet_beards.png")

    # 4. Hairs (14x6 of 192x192)
    hairs_sheet = Image.new("RGBA", (14 * CELL, 6 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        spec = HEAD_SPECS[bkey]
        x0, y0, x1, y1 = spec["hair_box"]
        tw, th = x1 - x0, y1 - y0
        face_cx = spec["hx"] + 13
        eye_top_y = spec["hy"] + 10
        for col_idx, hsrc in enumerate(hair_sources):
            small_h = extract_hair(hsrc, tw, th)
            spx = small_h.load()
            front_cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            back_cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            fcpx = front_cell.load()
            bcpx = back_cell.load()
            for sy in range(th):
                for sx in range(tw):
                    col = spx[sx, sy]
                    if col[3] == 0:
                        continue
                    tx, ty = x0 + sx, y0 + sy
                    if not (0 <= tx < CELL and 0 <= ty < CELL):
                        continue
                    if ty >= eye_top_y and tx < face_cx - 2:
                        bcpx[tx, ty] = col
                    elif ty >= eye_top_y + 1 and tx >= face_cx - 2:
                        continue
                    else:
                        fcpx[tx, ty] = col
            hairs_sheet.paste(front_cell, (col_idx * CELL, (bi * 2) * CELL))
            hairs_sheet.paste(back_cell, (col_idx * CELL, (bi * 2 + 1) * CELL))
    hairs_sheet.save(OUT_DIR / "sheet_hairs.png")

    # 5. Hats (14x3 of 192x192)
    hats_sheet = Image.new("RGBA", (14 * CELL, 3 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        x0, y0, x1, y1 = HEAD_SPECS[bkey]["hat_box"]
        tw, th = x1 - x0, y1 - y0
        for col_idx, hsrc in enumerate(hat_sources):
            small_hat = quantize_hat(hsrc, tw, th)
            cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            cell.paste(small_hat, (x0, y0), small_hat)
            hats_sheet.paste(cell, (col_idx * CELL, bi * CELL))
    hats_sheet.save(OUT_DIR / "sheet_hats.png")

    # 6. Update anchors.json to cellSize=192
    anchors_path = OUT_DIR / "anchors.json"
    anchors = json.loads(anchors_path.read_text())
    anchors["cellSize"] = CELL
    anchors["weaponBehindMaxXByBody"] = {
        "slim": 114,
        "medium": 114,
        "heavy": 119
    }
    anchors_path.write_text(json.dumps(anchors, indent=2) + "\n")

    # 7. QA contact sheet (3 bodies x 4 combos)
    qa = Image.new("RGBA", (4 * 204, 3 * 204), (24, 30, 44, 255))
    combos = [
        (0, 0, -1, 5),
        (1, 1, 3, -1),
        (3, 3, 4, 12),
        (6, 5, 5, 6),
    ]
    for bi, bkey in enumerate(BODY_KEYS):
        for ci, (ec, hc, bc, hatc) in enumerate(combos):
            comp = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            comp.alpha_composite(hairs_sheet.crop((hc * CELL, (bi * 2 + 1) * CELL, (hc + 1) * CELL, (bi * 2 + 2) * CELL)))
            comp.alpha_composite(bodies_img.crop((bi * CELL, 0, (bi + 1) * CELL, CELL)))
            comp.alpha_composite(eyes_sheet.crop((ec * CELL, bi * CELL, (ec + 1) * CELL, (bi + 1) * CELL)))
            comp.alpha_composite(bots_sheet.crop((0, bi * CELL, CELL, (bi + 1) * CELL)))
            comp.alpha_composite(tops_sheet.crop((CELL, bi * CELL, 2 * CELL, (bi + 1) * CELL)))
            if bc >= 0:
                comp.alpha_composite(beards_sheet.crop((bc * CELL, bi * CELL, (bc + 1) * CELL, (bi + 1) * CELL)))
            comp.alpha_composite(hairs_sheet.crop((hc * CELL, (bi * 2) * CELL, (hc + 1) * CELL, (bi * 2 + 1) * CELL)))
            if hatc >= 0:
                comp.alpha_composite(hats_sheet.crop((hatc * CELL, bi * CELL, (hatc + 1) * CELL, (bi + 1) * CELL)))
            qa.alpha_composite(comp, (ci * 204 + 6, bi * 204 + 6))

    qa.save(ART_DIR / "customizer_v11_qa.png")
    print("DONE 192x192 proportional Nano Banana customizer sheets + QA saved!")


if __name__ == "__main__":
    main()
