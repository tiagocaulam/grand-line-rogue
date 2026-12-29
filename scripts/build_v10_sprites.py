#!/usr/bin/env python3
"""
Slices and processes the v10 transformation sprite sheet (8 forms) and colossal Imu boss sprite
into crisp MUGEN/JUS binary-alpha pixel art with dark outlines and QA contact sheet.
"""

from pathlib import Path
from PIL import Image, ImageDraw
import sys

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))
from fix_and_build_mugen_sprites import (
    OUTLINE,
    remove_chroma_green_safe,
    keep_main_components,
    downscale_ink_preserving,
    quantize_preserve_ink,
    force_full_outline,
    make_head_centered_thumb,
)

ART_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/5c367095-a1b1-4048-bba1-9847aae6dbb3")
TRANSFORM_SHEET = ART_DIR / "transform_sheet_v10_1798556229538.jpg"
IMU_RAW = ART_DIR / "imu_boss_raw_1798556233886.jpg"

SPRITES_DIR = REPO_ROOT / "assets" / "sprites"
THUMBS_DIR = SPRITES_DIR / "thumbs"
QA_DIR = Path("/tmp/grand_line_rogue_qa")

TRANSFORM_SPECS = [
    ("transform_uo_uo", 112),
    ("transform_hito_hito", 108),
    ("transform_tori_phoenix", 108),
    ("transform_neko_leopard", 104),
    ("transform_inu_okuchi", 108),
    ("transform_daibutsu", 112),
    ("transform_gomu_gear", 104),
    ("transform_doku_demon", 112),
]


def process_image_cell(cell_rgb, target_h, k_colors=40, min_ratio=0.004, max_keep=18):
    rgba = remove_chroma_green_safe(cell_rgb)
    # Remove slightly tinted green halos caught near feathers/smoke
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if g >= 130 and (g - r) >= 48 and (g - b) >= 40:
                px[x, y] = (0, 0, 0, 0)
    rgba = keep_main_components(rgba, min_ratio=min_ratio, max_keep=max_keep)
    ds = downscale_ink_preserving(rgba, target_h, threshold=0.40)
    qt = quantize_preserve_ink(ds, k=k_colors)
    outlined = force_full_outline(qt, OUTLINE)
    final = outlined.resize((outlined.width * 2, outlined.height * 2), Image.NEAREST)
    return final


def lift_imu_folds(im_rgba):
    """Lifts dark robe/crown/arrow tones while keeping the inner face void pitch-black and eyes glowing red."""
    w, h = im_rgba.size
    out = im_rgba.copy()
    px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            # Keep glowing red eyes super vivid
            if r >= 120 and r - g >= 60 and r - b >= 60:
                px[x, y] = (min(255, int(r * 1.1)), g, b, 255)
                continue
            # Preserve pure pitch-black hood void
            if lum < 11:
                px[x, y] = (10, 8, 14, 255)
                continue
            # Gently boost dark charcoal/violet/crimson folds so silhouette reads crisply on dark arenas
            scale = 1.68 if lum < 65 else (1.35 if lum < 110 else 1.12)
            nr = min(230, int(r * scale + 10))
            ng = min(215, int(g * (scale * 0.90) + 6))
            nb = min(235, int(b * (scale * 1.05) + 12))
            px[x, y] = (nr, ng, nb, 255)
    return out


def downscale_imu_preserving(im_rgba, target_h, threshold=0.38):
    w_c = im_rgba.getbbox()
    im_c = im_rgba.crop(w_c) if w_c else im_rgba
    sw, sh = im_c.size
    tw = max(24, round(sw * target_h / max(1, sh)))
    th = max(24, target_h)
    sp = im_c.load()
    out = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    dp = out.load()
    for ty in range(th):
        y0 = int(ty * sh / th)
        y1 = min(sh, max(y0 + 1, int((ty + 1) * sh / th)))
        for tx in range(tw):
            x0 = int(tx * sw / tw)
            x1 = min(sw, max(x0 + 1, int((tx + 1) * sw / tw)))
            rs = gs = bs = op = tot = dk = 0
            lrs = lgs = lbs = lop = 0
            for sy in range(y0, y1):
                for sx in range(x0, x1):
                    r, g, b, a = sp[sx, sy]
                    tot += 1
                    if a >= 128:
                        op += 1
                        rs += r; gs += g; bs += b
                        lum = 0.299 * r + 0.587 * g + 0.114 * b
                        if lum < 18:
                            dk += 1
                        else:
                            lop += 1
                            lrs += r; lgs += g; lbs += b
            if op / max(1, tot) >= threshold:
                if dk / max(1, op) >= 0.62:
                    dp[tx, ty] = (12, 10, 18, 255)
                elif lop > 0:
                    dp[tx, ty] = (round(lrs / lop), round(lgs / lop), round(lbs / lop), 255)
                else:
                    dp[tx, ty] = (round(rs / op), round(gs / op), round(bs / op), 255)
    return out


def quantize_imu_preserve_dark(im_rgba, k=48):
    w, h = im_rgba.size
    rgb = Image.new("RGB", (w, h), (0, 0, 0))
    alpha = Image.new("L", (w, h), 0)
    src = im_rgba.load()
    rp = rgb.load()
    ap = alpha.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a >= 128:
                ap[x, y] = 255
                rp[x, y] = (r, g, b)
    q_rgb = rgb.quantize(colors=k, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    qp = q_rgb.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    for y in range(h):
        for x in range(w):
            if ap[x, y] == 0:
                continue
            r, g, b = src[x, y][:3]
            if (0.299 * r + 0.587 * g + 0.114 * b) < 16:
                op[x, y] = (12, 10, 18, 255)
            else:
                qr, qg, qb = qp[x, y]
                op[x, y] = (qr, qg, qb, 255)
    return out


def process_imu_cell(cell_rgb, target_h, k_colors=48, min_ratio=0.001, max_keep=36):
    rgba = remove_chroma_green_safe(cell_rgb)
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if g >= 130 and (g - r) >= 48 and (g - b) >= 40:
                px[x, y] = (0, 0, 0, 0)
    rgba = keep_main_components(rgba, min_ratio=min_ratio, max_keep=max_keep)
    rgba = lift_imu_folds(rgba)
    ds = downscale_imu_preserving(rgba, target_h, threshold=0.38)
    qt = quantize_imu_preserve_dark(ds, k=k_colors)
    outlined = force_full_outline(qt, (26, 20, 38, 255))
    final = outlined.resize((outlined.width * 2, outlined.height * 2), Image.NEAREST)
    return final


def main():
    SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    THUMBS_DIR.mkdir(parents=True, exist_ok=True)
    QA_DIR.mkdir(parents=True, exist_ok=True)

    qa_items = []

    print("=== Processing 8 v10 transformation sprites ===")
    sheet = Image.open(TRANSFORM_SHEET).convert("RGB")
    sw, sh = sheet.size
    for idx, (sid, native_h) in enumerate(TRANSFORM_SPECS):
        r, c = divmod(idx, 4)
        x0 = round(c * sw / 4)
        x1 = round((c + 1) * sw / 4)
        y0 = round(r * sh / 2)
        y1 = round((r + 1) * sh / 2)
        cell = sheet.crop((x0, y0, x1, y1))
        final = process_image_cell(cell, native_h, k_colors=40, min_ratio=0.002, max_keep=28)
        final.save(SPRITES_DIR / f"{sid}.png")
        qa_items.append((sid, final))
        print(f"  {sid:24s}: {final.width}x{final.height}")

    print("=== Processing colossal Imu boss sprite ===")
    imu_img = Image.open(IMU_RAW).convert("RGB")
    imu_final = process_imu_cell(imu_img, 144, k_colors=48, min_ratio=0.001, max_keep=36)
    imu_final.save(SPRITES_DIR / "imu_boss.png")
    imu_thumb = make_head_centered_thumb(imu_final, size=128)
    imu_thumb.save(THUMBS_DIR / "imu_boss.png")
    qa_items.append(("imu_boss", imu_final))
    qa_items.append(("imu_thumb", imu_thumb))
    print(f"  {'imu_boss':24s}: {imu_final.width}x{imu_final.height}")
    print(f"  {'imu_thumb':24s}: {imu_thumb.width}x{imu_thumb.height}")

    # Build dark-background contact sheet for visual QA
    cols = 5
    cw, ch = 220, 240
    rows = (len(qa_items) + cols - 1) // cols
    qa = Image.new("RGBA", (cols * cw, rows * ch), (24, 30, 44, 255))
    draw = ImageDraw.Draw(qa)
    for i, (sid, im) in enumerate(qa_items):
        r, c = divmod(i, cols)
        scale = min((cw - 16) / max(1, im.width), (ch - 34) / max(1, im.height))
        nw, nh = max(1, int(im.width * scale)), max(1, int(im.height * scale))
        im2 = im.resize((nw, nh), Image.NEAREST)
        qa.paste(im2, (c * cw + (cw - nw) // 2, r * ch + (ch - 26 - nh) // 2), im2)
        draw.text((c * cw + 8, r * ch + ch - 22), f"{sid} {im.width}x{im.height}", fill=(250, 250, 240, 255))
    out_qa = QA_DIR / "qa_v10_transforms_imu.png"
    qa.save(out_qa)
    print(f"Saved QA contact sheet to {out_qa}")


if __name__ == "__main__":
    main()
