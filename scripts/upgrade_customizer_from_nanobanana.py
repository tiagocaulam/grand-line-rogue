#!/usr/bin/env python3
"""
Upgrades customizer heads, eyes/faces, beards, hairs, and hats from Nano Banana
3/4-right One Piece pixel-art sheets, fitting every part individually to each
body type (slim=row 0, medium=row 1, heavy=row 2).
"""
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "assets" / "customizer"
ART_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5c367095-a1b1-4048-bba1-9847aae6dbb3")

FACES_BEARDS_SRC = ART_DIR / "op_faces_beards_sheet_1798573669544.jpg"
HAIRS_HATS_SRC = ART_DIR / "op_hairs_hats_sheet_1798573669005.jpg"

CELL = 128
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
WHITE_SH = (196, 206, 224, 255)

# Fixed 3/4 head geometry per body in 128x128 cell
# Designed so the head proportion (~21-24px tall) matches MUGEN/JUS One Piece sprites
# and connects seamlessly to the neck of each body.
HEAD_SPECS = {
    "slim": {
        "cx": 66, "cy": 38, "rx": 10.5, "ry": 11.5,
        "neck_y": 49, "neck_x0": 61, "neck_x1": 69,
        "face_box": (58, 30, 76, 48),
        "eye_box": (60, 34, 75, 46),
        "beard_box": (58, 40, 76, 52),
        "hair_box": (51, 20, 78, 52),
        "hat_box": (46, 14, 83, 40),
    },
    "medium": {
        "cx": 66, "cy": 35, "rx": 11.0, "ry": 12.0,
        "neck_y": 46, "neck_x0": 60, "neck_x1": 70,
        "face_box": (57, 27, 76, 46),
        "eye_box": (59, 31, 75, 44),
        "beard_box": (57, 37, 76, 50),
        "hair_box": (50, 17, 79, 49),
        "hat_box": (45, 11, 84, 38),
    },
    "heavy": {
        "cx": 66, "cy": 32, "rx": 12.0, "ry": 12.0,
        "neck_y": 43, "neck_x0": 59, "neck_x1": 72,
        "face_box": (56, 24, 77, 43),
        "eye_box": (58, 28, 76, 41),
        "beard_box": (56, 34, 77, 48),
        "hair_box": (49, 14, 80, 46),
        "hat_box": (44, 8, 85, 35),
    },
}


def is_magenta_bg(r, g, b):
    # Bright magenta #FF00FF with tolerance for JPEG compression
    return (r > 165 and b > 165 and g < 115 and (r + b) - 2 * g > 170)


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
                # Subtle despill on anti-aliased border pixels
                if r > 150 and b > 150 and g < 130:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    px[x, y] = (r, g, b, 255)
    return rgba


def connected_components_boxes(rgba, min_pixels=80, region=None):
    """Find bounding boxes of foreground sprites in a row band or whole image."""
    w, h = rgba.size
    x0, y0, x1, y1 = region if region else (0, 0, w, h)
    px = rgba.load()
    visited = bytearray(w * h)
    boxes = []
    for y in range(y0, y1):
        for x in range(x0, x1):
            if px[x, y][3] == 0 or visited[y * w + x]:
                continue
            stack = [(x, y)]
            visited[y * w + x] = 1
            bx0, by0, bx1, by1 = x, y, x, y
            cnt = 0
            while stack:
                cx, cy = stack.pop()
                cnt += 1
                if cx < bx0: bx0 = cx
                if cx > bx1: bx1 = cx
                if cy < by0: by0 = cy
                if cy > by1: by1 = cy
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if x0 <= nx < x1 and y0 <= ny < y1 and not visited[ny * w + nx] and px[nx, ny][3] > 0:
                        visited[ny * w + nx] = 1
                        stack.append((nx, ny))
            if cnt >= min_pixels:
                boxes.append((bx0, by0, bx1 + 1, by1 + 1, cnt))
    return boxes


def slice_grid(rgba, rows, cols):
    w, h = rgba.size
    cw = w / cols
    ch = h / rows
    cells = []
    for r in range(rows):
        row_cells = []
        for c in range(cols):
            x0 = int(round(c * cw))
            y0 = int(round(r * ch))
            x1 = int(round((c + 1) * cw))
            y1 = int(round((r + 1) * ch))
            crop = rgba.crop((x0, y0, x1, y1))
            bbox = crop.getbbox()
            if bbox:
                crop = crop.crop(bbox)
            row_cells.append(crop)
        cells.append(row_cells)
    return cells


def sculpt_34_head(body_img, bi, body_key):
    """Replaces the tiny boxy head on sheet_bodies with a properly proportioned 3/4-right One Piece head."""
    spec = HEAD_SPECS[body_key]
    cx, cy = spec["cx"], spec["cy"]
    rx, ry = spec["rx"], spec["ry"]
    neck_y = spec["neck_y"]
    ox = bi * CELL
    px = body_img.load()

    # Clear old head pixels above neck_y (leave torso, shoulders, neck intact)
    for y in range(0, neck_y):
        for x in range(ox, ox + CELL):
            px[x, y] = (0, 0, 0, 0)

    # Build 3/4-right head interior mask in local [0..CELL) coords
    head_mask = set()
    for y in range(int(cy - ry - 2), neck_y + 1):
        for x in range(int(cx - rx - 2), int(cx + rx + 3)):
            dy = (y - cy) / ry
            # 3/4-right shaping:
            # - Left side (back of skull) is fuller, slightly indented at lower jaw/neck
            # - Right side (front face) tapers toward chin at bottom-right
            dx_raw = (x - cx) / rx
            if dy > 0.2:
                # Taper jawline toward chin (slightly right of center)
                t = (dy - 0.2) / 0.8
                chin_shift = 0.14 * t
                rx_scale = 1.0 - 0.34 * (t ** 1.35)
                dx = (dx_raw - chin_shift) / max(0.45, rx_scale)
            else:
                dx = dx_raw
            if dx * dx + dy * dy <= 1.0:
                head_mask.add((x, y))

    # Add ear on the left-back of the 3/4 head
    ear_x0 = int(cx - rx)
    ear_y0 = int(cy + 1)
    for y in range(ear_y0, ear_y0 + 5):
        for x in range(ear_x0 - 1, ear_x0 + 2):
            if (x - (ear_x0)) ** 2 / 2.2 + (y - (ear_y0 + 2)) ** 2 / 6.0 <= 1.0:
                head_mask.add((x, y))

    # Connect smoothly to neck
    for y in range(neck_y - 3, neck_y + 2):
        for x in range(spec["neck_x0"], spec["neck_x1"] + 1):
            head_mask.add((x, y))

    # Shade 3/4 head with SKIN_RAMP (upper-right anime cel lighting)
    for (x, y) in head_mask:
        lx = (x - cx) / rx
        ly = (y - cy) / ry
        # Light vector from upper-right
        lit = lx * 0.55 - ly * 0.45
        if y >= neck_y - 1:
            tone = SKIN_RAMP[2]
        elif x <= ear_x0 + 1 and y >= ear_y0:
            tone = SKIN_RAMP[2]
        elif lit > 0.28:
            tone = SKIN_RAMP[0]
        elif lit > -0.25:
            tone = SKIN_RAMP[1]
        elif lit > -0.62:
            tone = SKIN_RAMP[2]
        else:
            tone = SKIN_RAMP[3]
        px[ox + x, y] = tone

    # Add clean dark outline around head_mask where adjacent to empty space (above neck)
    for (x, y) in list(head_mask):
        if y >= neck_y:
            continue
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if (nx, ny) not in head_mask and ny < neck_y:
                if 0 <= nx < CELL and 0 <= ny < CELL:
                    if px[ox + nx, ny][3] == 0:
                        px[ox + nx, ny] = OUTLINE

    return head_mask


def quantize_primary(r, g, b):
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 175:
        return PRIMARY_RAMP[0]
    elif lum > 115:
        return PRIMARY_RAMP[1]
    elif lum > 65:
        return PRIMARY_RAMP[2]
    else:
        return PRIMARY_RAMP[3]


def is_skin_like(r, g, b):
    # Warm peach/tan anime skin tones
    return r > 140 and g > 85 and b > 55 and r > g >= b and (r - b) > 25 and (r - g) < 95


def extract_face_features(face_rgba, target_w, target_h):
    """Extracts 3/4 eyes, eyebrows, nose, mouth from a Nano Banana face portrait using contrast-preserving block pooling."""
    w, h = face_rgba.size
    roi = face_rgba.crop((int(w * 0.28), int(h * 0.38), int(w * 0.86), int(h * 0.80)))
    rw, rh = roi.size
    rpx = roi.load()
    out = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    opx = out.load()
    for ty in range(target_h):
        sy0 = int(ty * rh / target_h)
        sy1 = max(sy0 + 1, int((ty + 1) * rh / target_h))
        for tx in range(target_w):
            sx0 = int(tx * rw / target_w)
            sx1 = max(sx0 + 1, int((tx + 1) * rw / target_w))
            ink_cnt = 0
            white_cnt = 0
            iris_cols = []
            tot = 0
            for sy in range(sy0, sy1):
                for sx in range(sx0, sx1):
                    r, g, b, a = rpx[sx, sy]
                    if a < 128:
                        continue
                    tot += 1
                    lum = 0.299 * r + 0.587 * g + 0.114 * b
                    sat = max(r, g, b) - min(r, g, b)
                    if lum < 85:
                        ink_cnt += 1
                    elif lum > 208 and sat < 40:
                        white_cnt += 1
                    elif not is_skin_like(r, g, b) and sat > 42 and lum < 195:
                        iris_cols.append((r, g, b))
            if tot == 0:
                continue
            # Prioritize crisp sclera / iris / ink so 3/4 One Piece eyes never turn into mush
            if white_cnt / tot >= 0.28 and ink_cnt / tot < 0.45:
                opx[tx, ty] = WHITE_HI
            elif len(iris_cols) / tot >= 0.25 and ink_cnt / tot < 0.45:
                ar = sum(c[0] for c in iris_cols) // len(iris_cols)
                ag = sum(c[1] for c in iris_cols) // len(iris_cols)
                ab = sum(c[2] for c in iris_cols) // len(iris_cols)
                opx[tx, ty] = quantize_primary(ar, ag, ab)
            elif ink_cnt / tot >= 0.18:
                opx[tx, ty] = INK
    return out


def fit_face_to_body(small_feat, body_key, head_mask):
    spec = HEAD_SPECS[body_key]
    x0, y0, x1, y1 = spec["eye_box"]
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    spx = small_feat.load()
    cpx = cell.load()
    sw, sh = small_feat.size
    for sy in range(sh):
        for sx in range(sw):
            col = spx[sx, sy]
            if col[3] == 0:
                continue
            tx = x0 + sx
            ty = y0 + sy
            if (tx, ty) in head_mask:
                cpx[tx, ty] = col
    return cell


def extract_beard_features(beard_rgba, target_w, target_h):
    w, h = beard_rgba.size
    px = beard_rgba.load()
    feat = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fpx = feat.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if is_skin_like(r, g, b):
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            # Whitebeard mustache is bright white -> map to PRIMARY_RAMP[0..1] so it's tintable
            if lum < 40:
                fpx[x, y] = PRIMARY_RAMP[3]
            else:
                fpx[x, y] = quantize_primary(r, g, b)
    bbox = feat.getbbox()
    if bbox:
        feat = feat.crop(bbox)
    return feat.resize((target_w, target_h), Image.Resampling.NEAREST)


def fit_beard_to_body(small_beard, body_key):
    spec = HEAD_SPECS[body_key]
    x0, y0, x1, y1 = spec["beard_box"]
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    spx = small_beard.load()
    cpx = cell.load()
    sw, sh = small_beard.size
    for sy in range(sh):
        for sx in range(sw):
            col = spx[sx, sy]
            if col[3] > 0:
                tx = x0 + sx
                ty = y0 + sy
                if 0 <= tx < CELL and 0 <= ty < CELL:
                    cpx[tx, ty] = col
    return cell


def extract_hair_features(hair_rgba, target_w, target_h):
    w, h = hair_rgba.size
    px = hair_rgba.load()
    feat = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fpx = feat.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if is_skin_like(r, g, b):
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if lum < 34:
                fpx[x, y] = PRIMARY_RAMP[3]
            else:
                fpx[x, y] = quantize_primary(r, g, b)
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


def main():
    faces_raw = despill_magenta(Image.open(FACES_BEARDS_SRC))
    hairs_raw = despill_magenta(Image.open(HAIRS_HATS_SRC))

    # Slice op_faces_beards_sheet: top 2 rows (0..66% height) are 5x2 faces; bottom 33% is 8 beards
    fw, fh = faces_raw.size
    faces_band = faces_raw.crop((0, 0, fw, int(fh * 0.67)))
    beards_band = faces_raw.crop((0, int(fh * 0.67), fw, fh))
    face_grid = slice_grid(faces_band, 2, 5)
    beard_grid = slice_grid(beards_band, 1, 8)[0]

    # Map 8 eye styles to best 8 Nano Banana 3/4 faces
    face_sources = [
        face_grid[0][0],  # eye_0: Determinado (Luffy)
        face_grid[0][1],  # eye_1: Feroz (Zoro)
        face_grid[0][3],  # eye_2: Falcão (Mihawk)
        face_grid[0][4],  # eye_3: Sorridente (Ace)
        face_grid[0][2],  # eye_4: Brilhante / Frio (Law)
        face_grid[1][1],  # eye_5: Malandro (Shades smirk)
        face_grid[1][2],  # eye_6: Furioso (Fang grin)
        face_grid[1][3],  # eye_7: Sereno (Eyepatch serious)
    ]

    # Map 10 beard styles to 8 Nano Banana beards + 2 clean variations
    beard_sources = [
        beard_grid[0],  # beard_0: Por Fazer (stubble)
        beard_grid[6],  # beard_1: Bigode Fino
        beard_grid[3],  # beard_2: Bigode Curvado (Whitebeard)
        beard_grid[1],  # beard_3: Cavanhaque
        beard_grid[2],  # beard_4: Barba no Queixo (Mihawk)
        beard_grid[5],  # beard_5: Barba Pirata (full beard)
        beard_grid[7],  # beard_6: Barba de Marinheiro
        beard_grid[0],  # beard_7: Costeletas
        beard_grid[4],  # beard_8: Trançada Dupla (Blackbeard)
        beard_grid[5],  # beard_9: Barba Real
    ]

    # Slice op_hairs_hats_sheet: top 50% is 7x2 hairs, bottom 50% is 7x2 hats
    hw, hh = hairs_raw.size
    hairs_band = hairs_raw.crop((0, 0, hw, int(hh * 0.50)))
    hats_band = hairs_raw.crop((0, int(hh * 0.50), hw, hh))
    hair_grid = slice_grid(hairs_band, 2, 7)
    hat_grid = slice_grid(hats_band, 2, 7)
    hair_sources = [
        hair_grid[0][0],  # hair_0: Espetado (Luffy)
        hair_grid[0][1],  # hair_1: Curto Espetado (Zoro)
        hair_grid[0][3],  # hair_2: Bagunçado (Ace)
        hair_grid[0][2],  # hair_3: Franja Lateral (Sanji)
        hair_grid[0][6],  # hair_4: Topete (Franky/Pompadour)
        hair_grid[1][5],  # hair_5: Moicano
        hair_grid[1][4],  # hair_6: Dreadlocks
        hair_grid[1][0],  # hair_7: Black Power (Afro)
        hair_grid[0][4],  # hair_8: Médio em Camadas (Shanks)
        hair_grid[1][6],  # hair_9: Longo Solto
        hair_grid[1][1],  # hair_10: Rabo de Cavalo
        hair_grid[0][1],  # hair_11: Coque Samurai / Curto
        hair_grid[0][5],  # hair_12: Longo Ondulado / Espetado Grande
        hair_grid[1][3],  # hair_13: Tranças Duplas / Bandana
    ]
    hat_sources = [
        hat_grid[0][6],   # hat_0: Bandana Pirata
        hat_grid[1][2],   # hat_1: Boné Simples
        hat_grid[1][6],   # hat_2: Gorro de Marinheiro / Bandana
        hat_grid[1][2],   # hat_3: Boina de Viajante
        hat_grid[1][6],   # hat_4: Lenço Listrado
        hat_grid[0][0],   # hat_5: Chapéu de Palha (Straw Hat!)
        hat_grid[0][5],   # hat_6: Tricórnio de Capitão
        hat_grid[1][1],   # hat_7: Bicórnio de Almirante
        hat_grid[0][3],   # hat_8: Chapéu Cowboy (Ace)
        hat_grid[1][5],   # hat_9: Cartola c/ Óculos (Sabo)
        hat_grid[0][1],   # hat_10: Boné da Marinha
        hat_grid[0][1],   # hat_11: Quepe de Oficial
        hat_grid[0][2],   # hat_12: Chapéu de Pele (Law)
        hat_grid[1][4],   # hat_13: Elmo Kabuto / Viking
    ]

    # 1. Rebuild sheet_bodies.png with proportional 3/4-right heads
    bodies_img = Image.open(OUT_DIR / "sheet_bodies.png").convert("RGBA")
    head_masks = {}
    for bi, bkey in enumerate(BODY_KEYS):
        head_masks[bkey] = sculpt_34_head(bodies_img, bi, bkey)
    bodies_img.save(OUT_DIR / "sheet_bodies.png")

    # 2. Build sheet_eyes.png (8 cols x 3 body rows)
    eyes_sheet = Image.new("RGBA", (8 * CELL, 3 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        x0, y0, x1, y1 = HEAD_SPECS[bkey]["eye_box"]
        tw, th = x1 - x0, y1 - y0
        for col_idx, fsrc in enumerate(face_sources):
            small_f = extract_face_features(fsrc, tw, th)
            fitted = fit_face_to_body(small_f, bkey, head_masks[bkey])
            eyes_sheet.paste(fitted, (col_idx * CELL, bi * CELL))
    eyes_sheet.save(OUT_DIR / "sheet_eyes.png")

    # 3. Build sheet_beards.png (10 cols x 3 body rows)
    beards_sheet = Image.new("RGBA", (10 * CELL, 3 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        x0, y0, x1, y1 = HEAD_SPECS[bkey]["beard_box"]
        tw, th = x1 - x0, y1 - y0
        for col_idx, bsrc in enumerate(beard_sources):
            small_b = extract_beard_features(bsrc, tw, th)
            fitted = fit_beard_to_body(small_b, bkey)
            beards_sheet.paste(fitted, (col_idx * CELL, bi * CELL))
    beards_sheet.save(OUT_DIR / "sheet_beards.png")

    # 4. Build sheet_hairs.png (14 cols x 6 rows: 2 rows per body: front, back)
    hairs_sheet = Image.new("RGBA", (14 * CELL, 6 * CELL), (0, 0, 0, 0))
    for bi, bkey in enumerate(BODY_KEYS):
        spec = HEAD_SPECS[bkey]
        x0, y0, x1, y1 = spec["hair_box"]
        tw, th = x1 - x0, y1 - y0
        face_cx = spec["cx"]
        for col_idx, hsrc in enumerate(hair_sources):
            small_h = extract_hair_features(hsrc, tw, th)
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
                    tx = x0 + sx
                    ty = y0 + sy
                    if not (0 <= tx < CELL and 0 <= ty < CELL):
                        continue
                    # Pixels below eye line on the left/back side go behind head; top/front bangs go in front
                    if ty > spec["cy"] - 1 and tx < face_cx - 2:
                        bcpx[tx, ty] = col
                    else:
                        fcpx[tx, ty] = col
            hairs_sheet.paste(front_cell, (col_idx * CELL, (bi * 2) * CELL))
            hairs_sheet.paste(back_cell, (col_idx * CELL, (bi * 2 + 1) * CELL))
    hairs_sheet.save(OUT_DIR / "sheet_hairs.png")

    # 5. Build sheet_hats.png (14 cols x 3 body rows)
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

    # 6. Render visual QA contact sheet (3 bodies x 4 combos = 12 previews at 2x)
    tops_sheet = Image.open(OUT_DIR / "sheet_tops.png").convert("RGBA")
    bots_sheet = Image.open(OUT_DIR / "sheet_bottoms.png").convert("RGBA")
    qa = Image.new("RGBA", (4 * 140, 3 * 140), (24, 30, 44, 255))
    combos = [
        (0, 0, 0, 5),  # Luffy face, hair 0, no beard, straw hat
        (1, 1, 3, -1), # Zoro face, hair 1, goatee, no hat
        (2, 3, 4, 12), # Law face, hair 3, chin beard, fur hat
        (6, 5, 5, 6),  # Fierce face, mohawk, full beard, captain tricorne
    ]
    for bi, bkey in enumerate(BODY_KEYS):
        for ci, (ec, hc, bc, hatc) in enumerate(combos):
            comp = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
            # back hair
            bh = hairs_sheet.crop((hc * CELL, (bi * 2 + 1) * CELL, (hc + 1) * CELL, (bi * 2 + 2) * CELL))
            comp.alpha_composite(bh)
            # body
            bd = bodies_img.crop((bi * CELL, 0, (bi + 1) * CELL, CELL))
            comp.alpha_composite(bd)
            # eyes
            ey = eyes_sheet.crop((ec * CELL, bi * CELL, (ec + 1) * CELL, (bi + 1) * CELL))
            comp.alpha_composite(ey)
            # bottom & top
            bt = bots_sheet.crop((0, bi * CELL, CELL, (bi + 1) * CELL))
            tp = tops_sheet.crop((CELL, bi * CELL, 2 * CELL, (bi + 1) * CELL))
            comp.alpha_composite(bt)
            comp.alpha_composite(tp)
            # beard
            if bc >= 0:
                brd = beards_sheet.crop((bc * CELL, bi * CELL, (bc + 1) * CELL, (bi + 1) * CELL))
                comp.alpha_composite(brd)
            # front hair
            fh_img = hairs_sheet.crop((hc * CELL, (bi * 2) * CELL, (hc + 1) * CELL, (bi * 2 + 1) * CELL))
            comp.alpha_composite(fh_img)
            # hat
            if hatc >= 0:
                ht = hats_sheet.crop((hatc * CELL, bi * CELL, (hatc + 1) * CELL, (bi + 1) * CELL))
                comp.alpha_composite(ht)
            qa.alpha_composite(comp, (ci * 140 + 6, bi * 140 + 6))

    qa.save(ART_DIR / "customizer_v11_qa.png")
    print("DONE customizer v11 sheets + QA saved to", ART_DIR / "customizer_v11_qa.png")


if __name__ == "__main__":
    main()
