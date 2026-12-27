#!/usr/bin/env python3
"""
Restores 21 crisp pre-blur sprites from git history, polishes Vivi/Pearl/Mansherry,
slices and processes 8 newly generated 4x2 MUGEN/JUS sprite sheets (64 sprites),
and regenerates smart head-centered 128x128 Nearest-Neighbor thumbnails.
"""

import io
import subprocess
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parent.parent
SPRITES_DIR = REPO_ROOT / "assets" / "sprites"
THUMBS_DIR = SPRITES_DIR / "thumbs"
ART_DIR = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fcb83d7d-a813-4e8f-ae8d-80666df873f0")
SCRATCH = ART_DIR / "scratch"

OUTLINE = (16, 16, 20, 255)

# 21 crisp sprites to restore from git history WITHOUT crushing native detail
RESTORE_71 = [
    "kaido_ally", "bartolomeo", "absalom", "cavendish", "fujitora", "gedatsu",
    "kalifa_enemy", "katakuri", "kaya", "killer", "kumadori", "oden",
    "ohm", "ryuma", "sabo", "satori", "shura",
]
RESTORE_AA = ["fullbody_ally", "higuma_ally", "mohji_ally", "mr3"]

# 8 generated 4x2 MUGEN sheets: (filename, [8 ids row-major], {id: native_h override})
GEN_SHEETS = [
    (
        "mugen_sheet_upgrades_1798329876973.jpg",
        ["alvida_smooth", "yamato_ally", "morgan", "bellamy",
         "caesar", "vergo", "diamante", "pica"],
        {"morgan": 100, "pica": 104, "diamante": 100, "vergo": 100, "caesar": 100, "yamato_ally": 98},
    ),
    (
        "mugen_sheet_bosses_1_1798329885360.jpg",
        ["mr8", "miss_valentine", "mr5", "miss_goldenweek",
         "dorry_enemy", "chess", "kuromarimo", "chessmarimo"],
        {"dorry_enemy": 106, "chessmarimo": 104, "miss_goldenweek": 86},
    ),
    (
        "mugen_sheet_bosses_2_1798329878603.jpg",
        ["sandersonia", "marigold", "minotaurus", "vice_admiral_momonga",
         "wadatsumi", "monet", "sheepshead", "ginrummy"],
        {"wadatsumi": 106, "minotaurus": 104, "marigold": 100, "sandersonia": 98},
    ),
    (
        "mugen_sheet_bosses_3_1798329880273.jpg",
        ["jack_drought", "perospero", "cracker", "smoothie",
         "who_s_who", "queen_plague", "king_wildfire", "saturn"],
        {"jack_drought": 106, "queen_plague": 104, "king_wildfire": 104, "saturn": 100, "smoothie": 100, "perospero": 100},
    ),
    (
        "mugen_sheet_mobs_1_1798329914948.jpg",
        ["mob_marine_brawler", "mob_marine_saber", "mob_marine_rifle", "mob_marine_cannon",
         "mob_marine_medic", "mob_bandit", "mob_buggy_pirate", "mob_blackcat_pirate"],
        {},
    ),
    (
        "mugen_sheet_mobs_2_1798329916987.jpg",
        ["mob_krieg_armor", "mob_fishman_warrior", "mob_bw_agent", "mob_bw_gunner",
         "mob_drum_guard", "mob_jaya_pirate", "mob_skypiea_guard", "mob_pirate_medic"],
        {},
    ),
    (
        "mugen_sheet_mobs_3_1798329922928.jpg",
        ["mob_w7_shipwright", "mob_el_officer", "mob_tb_zombie", "mob_tb_general",
         "mob_cp_agent", "mob_sabaody_hunter", "mob_kuja_warrior", "mob_impel_guard"],
        {"mob_tb_general": 102},
    ),
    (
        "mugen_sheet_mobs_4_1798329918235.jpg",
        ["mob_mf_captain", "mob_ph_hazmat", "mob_dr_gladiator", "mob_beast_pirate",
         "mob_chess_homie", "mob_beast_samurai", "mob_egg_cyborg", "mob_cp0_agent"],
        {},
    ),
]


def is_pure_chroma_green(r, g, b):
    return g >= 165 and (g - r) >= 75 and (g - b) >= 75


def remove_chroma_green_safe(img_rgb):
    """Perimeter BFS pure chroma-green removal + safe green hole punch + spill trim.
    Preserves interior dark outlines, hair, and less-saturated green outfits/hair."""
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
        if is_pure_chroma_green(r, g, b):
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
                    if is_pure_chroma_green(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    for y in range(h):
        for x in range(w):
            if visited[y * w + x]:
                dst[x, y] = (0, 0, 0, 0)
                continue
            r, g, b = src[x, y]
            # Remove unmistakable trapped #00FF00 interior gaps (between legs/arms/weapons)
            if g >= 205 and r <= 85 and b <= 85:
                dst[x, y] = (0, 0, 0, 0)
            else:
                dst[x, y] = (r, g, b, 255)

    # Two gentle spill-cleanup passes strictly on pixels bordering transparency
    for _ in range(2):
        prev = out.copy()
        pp = prev.load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = pp[x, y]
                if a == 0:
                    continue
                adj_bg = any(
                    nx < 0 or ny < 0 or nx >= w or ny >= h or pp[nx, ny][3] == 0
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                )
                if not adj_bg:
                    continue
                if g >= 145 and (g - r) >= 55 and (g - b) >= 55:
                    dst[x, y] = (0, 0, 0, 0)
                elif (g - r) >= 25 and (g - b) >= 25:
                    # Despill green JPEG fringe into dark crisp edge without deleting silhouette!
                    lum = min(r, b)
                    dst[x, y] = (min(r, lum + 12), min(g, lum + 12), min(b, lum + 12), 255)

    return out


def remove_magenta_chroma(im_rgba):
    """Removes bright #FF00FF chroma gaps (e.g., katakuri arm/waist gap)."""
    w, h = im_rgba.size
    out = im_rgba.copy()
    px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            if r >= 185 and b >= 145 and g <= 85 and (r - g) >= 120 and (b - g) >= 85:
                px[x, y] = (0, 0, 0, 0)
    return out


def keep_main_components(im_rgba, min_ratio=0.015, max_keep=8):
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
        if ci < max_keep and len(comp) >= max(20, int(largest * min_ratio)):
            for cx, cy in comp:
                op[cx, cy] = px[cx, cy]
    return out


def crop_alpha(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def downscale_ink_preserving(im_rgba, target_h, threshold=0.42):
    """Area-averaged downscale keeping crisp dark internal ink lines and binary alpha."""
    im_c = crop_alpha(im_rgba)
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
                        if lum < 48:
                            dk += 1
                        else:
                            lop += 1
                            lrs += r; lgs += g; lbs += b
            if op / max(1, tot) >= threshold:
                if dk / max(1, op) >= 0.42:
                    dp[tx, ty] = OUTLINE
                elif lop > 0:
                    dp[tx, ty] = (round(lrs / lop), round(lgs / lop), round(lbs / lop), 255)
                else:
                    dp[tx, ty] = (round(rs / op), round(gs / op), round(bs / op), 255)
    return out


def quantize_preserve_ink(im_rgba, k=36):
    """Fast median-cut quantization via Pillow over non-ink opaque pixels, keeping binary alpha & dark ink intact."""
    w, h = im_rgba.size
    rgb = Image.new("RGB", (w, h), (0, 0, 0))
    alpha = Image.new("L", (w, h), 0)
    src = im_rgba.load()
    rp = rgb.load()
    ap = alpha.load()
    opaque_count = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a >= 128:
                ap[x, y] = 255
                rp[x, y] = (r, g, b)
                opaque_count += 1
    if opaque_count == 0:
        return im_rgba
    q_rgb = rgb.quantize(colors=k, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    qp = q_rgb.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    for y in range(h):
        for x in range(w):
            if ap[x, y] == 0:
                continue
            r, g, b = src[x, y][:3]
            if (0.299 * r + 0.587 * g + 0.114 * b) < 42:
                op[x, y] = OUTLINE
            else:
                qr, qg, qb = qp[x, y]
                op[x, y] = (qr, qg, qb, 255)
    return out


def ensure_dark_outline(im_rgba, color=OUTLINE, lum_thresh=82):
    """Adds a 1px dark outer ring around any transparent-adjacent pixel that lacks a dark border."""
    w, h = im_rgba.size
    # Pad 1px so outer edge is never clipped
    padded = Image.new("RGBA", (w + 2, h + 2), (0, 0, 0, 0))
    padded.paste(im_rgba, (1, 1), im_rgba)
    pw, ph = padded.size
    src = padded.load()
    out = padded.copy()
    dst = out.load()
    for y in range(ph):
        for x in range(pw):
            if src[x, y][3] >= 128:
                continue
            need = False
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < pw and 0 <= ny < ph:
                    nr, ng, nb, na = src[nx, ny]
                    if na >= 128:
                        lum = 0.299 * nr + 0.587 * ng + 0.114 * nb
                        if lum > lum_thresh:
                            need = True
                            break
            if need:
                dst[x, y] = color
    return crop_alpha(out)


def force_full_outline(im_rgba, color=OUTLINE):
    """Adds a continuous 1px dark border around ALL silhouette pixels."""
    w, h = im_rgba.size
    padded = Image.new("RGBA", (w + 2, h + 2), (0, 0, 0, 0))
    padded.paste(im_rgba, (1, 1), im_rgba)
    pw, ph = padded.size
    src = padded.load()
    out = padded.copy()
    dst = out.load()
    for y in range(ph):
        for x in range(pw):
            if src[x, y][3] >= 128:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < pw and 0 <= ny < ph and src[nx, ny][3] >= 128:
                    dst[x, y] = color
                    break
    return crop_alpha(out)


def make_head_centered_thumb(im_rgba, size=128):
    """Smart head-centered 128x128 Nearest-Neighbor thumb ignoring wide capes/weapons!"""
    im_c = crop_alpha(im_rgba)
    w, h = im_c.size
    px = im_c.load()

    # Use upper 8%..34% band median X (robust against wide horizontal blades, wings, kanabos)
    y0 = max(0, int(h * 0.08))
    y1 = max(y0 + 1, int(h * 0.34))
    xs = []
    for y in range(y0, y1):
        for x in range(w):
            if px[x, y][3] >= 128:
                xs.append(x)
    # Trim extreme left/right 15% outliers (weapons/capes)
    if xs:
        xs.sort()
        cut = len(xs) // 7
        core = xs[cut:len(xs) - cut] if len(xs) > 20 else xs
        head_cx = core[len(core) // 2]
    else:
        head_cx = w // 2

    # Square bust window sized cleanly to frame head + shoulders
    box_s = max(28, min(w, h, round(min(h * 0.48, max(h * 0.38, w * 0.62)))))
    bx = max(0, min(w - box_s, head_cx - box_s // 2))
    by = 0
    if h > box_s + 6:
        # Leave tiny top margin above crown
        by = 0
    crop = im_c.crop((bx, by, bx + box_s, by + box_s))
    return crop.resize((size, size), Image.NEAREST)


def restore_from_git(commit_rev, name):
    res = subprocess.run(["git", "show", f"{commit_rev}:assets/sprites/{name}.png"], capture_output=True)
    if res.returncode != 0:
        raise RuntimeError(f"Failed git show {commit_rev}:assets/sprites/{name}.png")
    im = Image.open(io.BytesIO(res.stdout)).convert("RGBA")
    if name == "katakuri":
        im = remove_magenta_chroma(im)
    # Preserve native crisp resolution! Strict binary alpha only.
    w, h = im.size
    px = im.load()
    clean = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    cp = clean.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a >= 128:
                cp[x, y] = (r, g, b, 255)
    clean = crop_alpha(clean)
    # Softly quantize only smooth/noisy sprites with too many colors (> 256)
    colors = set(clean.get_flattened_data()) if hasattr(clean, "get_flattened_data") else set(clean.getdata())
    if len(colors) > 96:
        clean = quantize_preserve_ink(clean, k=48)
    clean = ensure_dark_outline(clean, OUTLINE, lum_thresh=82)
    clean.save(SPRITES_DIR / f"{name}.png")
    thumb = make_head_centered_thumb(clean)
    thumb.save(THUMBS_DIR / f"{name}.png")
    return clean, thumb


def polish_vivi():
    """Crisply define both anime eyes and smile on assets/sprites/vivi.png (3x grid)."""
    p = SPRITES_DIR / "vivi.png"
    im = Image.open(p).convert("RGBA")
    px = im.load()
    def blk(x, y, col):
        for dy in range(3):
            for dx in range(3):
                if 0 <= x + dx < im.width and 0 <= y + dy < im.height:
                    px[x + dx, y + dy] = col
    white = (248, 250, 255, 255)
    iris = (24, 52, 108, 255)
    pupil = (16, 16, 22, 255)
    skin = (246, 206, 152, 255)
    mouth = (176, 68, 78, 255)
    # Left (near) eye at x=48..51, y=21..27
    blk(48, 21, white); blk(51, 21, pupil)
    blk(48, 24, white); blk(51, 24, iris)
    # Clean skin bridge at x=54
    blk(54, 21, skin); blk(54, 24, skin)
    # Right (far) eye at x=57, y=21..24 so BOTH eyes read cleanly!
    blk(57, 21, pupil)
    blk(57, 24, iris)
    # Subtle smiling mouth at y=30
    blk(51, 30, mouth); blk(54, 30, mouth)
    im.save(p)
    thumb = make_head_centered_thumb(im)
    thumb.save(THUMBS_DIR / "vivi.png")
    return im, thumb


def polish_pearl():
    """Sharpen Pearl's face above his giant shield (2x grid)."""
    p = SPRITES_DIR / "pearl_ally.png"
    im = Image.open(p).convert("RGBA")
    px = im.load()
    def blk(x, y, col):
        for dy in range(2):
            for dx in range(2):
                if 0 <= x + dx < im.width and 0 <= y + dy < im.height:
                    px[x + dx, y + dy] = col
    white = (250, 250, 255, 255)
    ink = (16, 16, 20, 255)
    skin = (232, 174, 132, 255)
    # Crisp dark brows at y=24
    for x in (52, 54, 56, 62, 64, 66):
        blk(x, 24, ink)
    # Bold readable eyes at y=26..28 (white sclera + dark pupils!)
    blk(52, 26, white); blk(54, 26, ink)
    blk(52, 28, skin);  blk(54, 28, skin)
    blk(62, 26, ink);   blk(64, 26, white)
    blk(62, 28, skin);  blk(64, 28, skin)
    # Clear bridge & nose shadow
    blk(58, 26, skin); blk(60, 26, skin)
    blk(58, 28, (164, 102, 68, 255)); blk(60, 28, (164, 102, 68, 255))
    # Clean bold clenched grin at y=34
    for x in (56, 58, 60, 62):
        blk(x, 34, white)
    im.save(p)
    thumb = make_head_centered_thumb(im)
    thumb.save(THUMBS_DIR / "pearl_ally.png")
    return im, thumb


def polish_mansherry():
    p = SPRITES_DIR / "mansherry.png"
    im = Image.open(p).convert("RGBA")
    im = ensure_dark_outline(im, OUTLINE, lum_thresh=82)
    im.save(p)
    thumb = make_head_centered_thumb(im)
    thumb.save(THUMBS_DIR / "mansherry.png")
    return im, thumb


def process_generated_sheet(sheet_file, ids, heights):
    src = Image.open(ART_DIR / sheet_file).convert("RGB")
    sw, sh = src.size
    results = []
    for idx, sid in enumerate(ids):
        r, c = divmod(idx, 4)
        x0 = round(c * sw / 4)
        x1 = round((c + 1) * sw / 4)
        y0 = round(r * sh / 2)
        y1 = round((r + 1) * sh / 2)
        cell = src.crop((x0, y0, x1, y1))
        rgba = remove_chroma_green_safe(cell)
        rgba = keep_main_components(rgba, min_ratio=0.012, max_keep=10)
        nh = heights.get(sid, 96)
        ds = downscale_ink_preserving(rgba, nh, threshold=0.42)
        qt = quantize_preserve_ink(ds, k=36)
        outlined = force_full_outline(qt, OUTLINE)
        final = outlined.resize((outlined.width * 2, outlined.height * 2), Image.NEAREST)
        final.save(SPRITES_DIR / f"{sid}.png")
        thumb = make_head_centered_thumb(final)
        thumb.save(THUMBS_DIR / f"{sid}.png")
        results.append((sid, final, thumb))
        print(f"  GEN {sid:22s}: {final.width}x{final.height}")
    return results


def make_contact_sheet(items, out_path, cols=8, cw=150, ch=170, mode="full"):
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cw, rows * ch), (28, 34, 48, 255))
    draw = ImageDraw.Draw(sheet)
    for i, (sid, im) in enumerate(items):
        r, c = divmod(i, cols)
        if mode == "thumb":
            nw = nh = min(cw - 16, ch - 28, 128)
            im2 = im.resize((nw, nh), Image.NEAREST)
        else:
            scale = min((cw - 12) / max(1, im.width), (ch - 28) / max(1, im.height))
            nw, nh = max(1, int(im.width * scale)), max(1, int(im.height * scale))
            im2 = im.resize((nw, nh), Image.NEAREST)
        sheet.paste(im2, (c * cw + (cw - nw) // 2, r * ch + (ch - 24 - nh) // 2), im2)
        draw.text((c * cw + 6, r * ch + ch - 20), f"{sid[:17]} {im.width}x{im.height}", fill=(245, 245, 245, 255))
    sheet.save(out_path)


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    THUMBS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Restore 21 crisp sprites from git history
    restored = []
    print("=== Restoring 21 crisp sprites from git history ===")
    for name in RESTORE_71:
        im, th = restore_from_git("71bac78~1", name)
        restored.append((name, im, th))
        print(f"  RESTORE 71~1 {name:16s}: {im.width}x{im.height}")
    for name in RESTORE_AA:
        im, th = restore_from_git("aa033bb~1", name)
        restored.append((name, im, th))
        print(f"  RESTORE aa~1 {name:16s}: {im.width}x{im.height}")

    # 2. Polish Vivi, Pearl, Mansherry
    print("=== Polishing Vivi, Pearl, Mansherry ===")
    for fn, label in [(polish_vivi, "vivi"), (polish_pearl, "pearl_ally"), (polish_mansherry, "mansherry")]:
        im, th = fn()
        restored.append((label, im, th))
        print(f"  POLISH {label:16s}: {im.width}x{im.height}")

    # Also regenerate head-centered thumbs for sentomaru & doc_q
    for sid in ("sentomaru", "doc_q"):
        p = SPRITES_DIR / f"{sid}.png"
        if p.exists():
            im = Image.open(p).convert("RGBA")
            th = make_head_centered_thumb(im)
            th.save(THUMBS_DIR / f"{sid}.png")
            restored.append((sid, im, th))

    # 3. Process 8 generated 4x2 MUGEN sheets (64 sprites!)
    gen_bosses = []
    gen_mobs = []
    print("=== Processing 8 generated MUGEN sheets (64 sprites) ===")
    for idx, (sfile, ids, heights) in enumerate(GEN_SHEETS):
        print(f"Sheet {idx + 1}/8: {sfile}")
        res = process_generated_sheet(sfile, ids, heights)
        if idx < 4:
            gen_bosses.extend(res)
        else:
            gen_mobs.extend(res)

    # 4. Save visual QA sheets
    make_contact_sheet([(s, im) for s, im, _ in restored], SCRATCH / "qa_restored_and_polished.png", cols=7)
    make_contact_sheet([(s, im) for s, im, _ in gen_bosses], SCRATCH / "qa_generated_bosses_upgrades.png", cols=8)
    make_contact_sheet([(s, im) for s, im, _ in gen_mobs], SCRATCH / "qa_generated_mobs.png", cols=8)
    # Combined thumb QA (restored + bosses + key mobs)
    all_th = [(s, th) for s, _, th in restored] + [(s, th) for s, _, th in gen_bosses[:16]]
    make_contact_sheet(all_th, SCRATCH / "qa_updated_thumbs.png", cols=9, cw=120, ch=136, mode="thumb")
    print("DONE! Saved QA sheets to", SCRATCH)


if __name__ == "__main__":
    main()
