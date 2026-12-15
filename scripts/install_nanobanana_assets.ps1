param(
  [string]$PixelDir  = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\pixel",
  [string]$SpriteDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites",
  [string]$BrainDir  = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a"
)

Add-Type -AssemblyName System.Drawing

$Code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class NanoAssetProcessor {
  public static void InstallMap(string srcPath, string dstPath) {
    using (Bitmap src = new Bitmap(srcPath))
    using (Bitmap dst = new Bitmap(768, 1376, PixelFormat.Format32bppArgb)) {
      using (Graphics g = Graphics.FromImage(dst)) {
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        g.DrawImage(src, new Rectangle(0, 0, 768, 1376), new Rectangle(0, 0, src.Width, src.Height), GraphicsUnit.Pixel);
      }
      dst.Save(dstPath, ImageFormat.Png);
    }
  }

  private static Bitmap ChromaKeyRegion(Bitmap src, Rectangle reg, byte bgR, byte bgG, byte bgB, double tol) {
    int W = reg.Width, H = reg.Height;
    Bitmap sub = new Bitmap(W, H, PixelFormat.Format32bppArgb);
    using (Graphics g = Graphics.FromImage(sub)) {
      g.DrawImage(src, new Rectangle(0, 0, W, H), reg, GraphicsUnit.Pixel);
    }
    BitmapData d = sub.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    byte[] buf = new byte[d.Stride * H];
    Marshal.Copy(d.Scan0, buf, 0, buf.Length);

    bool[] bgCand = new bool[W * H];
    for (int y = 0; y < H; y++) {
      for (int x = 0; x < W; x++) {
        int o = y * d.Stride + x * 4;
        int r = buf[o + 2], gr = buf[o + 1], b = buf[o];
        int dr = r - bgR, dg = gr - bgG, db = b - bgB;
        double dist = Math.Sqrt(dr * dr + dg * dg + db * db);
        bool neonGreenHole = (bgG > 200 && gr > r + 42 && gr > b + 42);
        if (dist <= tol || neonGreenHole) bgCand[y * W + x] = true;
      }
    }

    // Also include global neon-green enclosed pockets inside sprite arms/hair when chroma-keying green sheets
    bool[] isTrans = new bool[W * H];
    if (bgG > 200) {
      for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
          int o = y * d.Stride + x * 4;
          int r = buf[o + 2], gr = buf[o + 1], b = buf[o];
          if (gr > r + 42 && gr > b + 42) isTrans[y * W + x] = true;
        }
      }
    }
    int[] q = new int[W * H];
    int hd = 0, tl = 0;
    for (int x = 0; x < W; x++) {
      if (bgCand[x]) { isTrans[x] = true; q[tl++] = x; }
      int bot = (H - 1) * W + x;
      if (bgCand[bot] && !isTrans[bot]) { isTrans[bot] = true; q[tl++] = bot; }
    }
    for (int y = 0; y < H; y++) {
      int lft = y * W;
      if (bgCand[lft] && !isTrans[lft]) { isTrans[lft] = true; q[tl++] = lft; }
      int rgt = y * W + (W - 1);
      if (bgCand[rgt] && !isTrans[rgt]) { isTrans[rgt] = true; q[tl++] = rgt; }
    }
    while (hd < tl) {
      int cur = q[hd++];
      int cx = cur % W, cy = cur / W;
      int[] nxA = { cx - 1, cx + 1, cx, cx };
      int[] nyA = { cy, cy, cy - 1, cy + 1 };
      for (int k = 0; k < 4; k++) {
        int nx = nxA[k], ny = nyA[k];
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        int ni = ny * W + nx;
        if (!isTrans[ni] && bgCand[ni]) {
          isTrans[ni] = true;
          q[tl++] = ni;
        }
      }
    }

    // Remove 1px anti-aliased fringe adjacent to transparent pixels that still heavily leans toward chroma key
    bool[] kill = new bool[W * H];
    for (int y = 1; y < H - 1; y++) {
      for (int x = 1; x < W - 1; x++) {
        int p = y * W + x;
        if (isTrans[p]) continue;
        bool edge = isTrans[p - 1] || isTrans[p + 1] || isTrans[p - W] || isTrans[p + W];
        if (!edge) continue;
        int o = y * d.Stride + x * 4;
        int r = buf[o + 2], g = buf[o + 1], b = buf[o];
        if (bgG > 200 && g > r + 24 && g > b + 24) kill[p] = true; // green fringe
        if (bgR > 200 && bgB > 200 && r > g + 28 && b > g + 28) kill[p] = true; // magenta fringe
      }
    }

    int minX = W, maxX = -1, minY = H, maxY = -1;
    for (int y = 0; y < H; y++) {
      for (int x = 0; x < W; x++) {
        int p = y * W + x;
        int o = y * d.Stride + x * 4;
        if (isTrans[p] || kill[p]) {
          buf[o] = 0; buf[o + 1] = 0; buf[o + 2] = 0; buf[o + 3] = 0;
        } else {
          buf[o + 3] = 255;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    Marshal.Copy(buf, 0, d.Scan0, buf.Length);
    sub.UnlockBits(d);

    if (maxX < minX) return sub;
    int tw = maxX - minX + 1, th = maxY - minY + 1;
    Bitmap trimmed = new Bitmap(tw, th, PixelFormat.Format32bppArgb);
    using (Graphics g = Graphics.FromImage(trimmed)) {
      g.InterpolationMode = InterpolationMode.NearestNeighbor;
      g.DrawImage(sub, new Rectangle(0, 0, tw, th), new Rectangle(minX, minY, tw, th), GraphicsUnit.Pixel);
    }
    sub.Dispose();
    return trimmed;
  }

  public static string ProcessCharFromSheet(string sheetPath, int rx, int ry, int rw, int rh, string spriteDir, string id, int nativeH) {
    using (Bitmap src = new Bitmap(sheetPath)) {
      Color bg = src.GetPixel(2, 2);
      using (Bitmap clean = ChromaKeyRegion(src, new Rectangle(rx, ry, rw, rh), bg.R, bg.G, bg.B, 92.0)) {
        int nw = Math.Max(18, (int)Math.Round(nativeH * ((double)clean.Width / clean.Height)));
        using (Bitmap ds = new Bitmap(nw, nativeH, PixelFormat.Format32bppArgb)) {
          using (Graphics g = Graphics.FromImage(ds)) {
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.Half;
            g.Clear(Color.Transparent);
            g.DrawImage(clean, new Rectangle(1, 1, nw - 2, nativeH - 2), new Rectangle(0, 0, clean.Width, clean.Height), GraphicsUnit.Pixel);
          }
          BitmapData dd = ds.LockBits(new Rectangle(0, 0, nw, nativeH), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
          byte[] buf = new byte[dd.Stride * nativeH];
          Marshal.Copy(dd.Scan0, buf, 0, buf.Length);

          bool[] opaque = new bool[nw * nativeH];
          bool[] darkInk = new bool[nw * nativeH];
          List<int[]> samples = new List<int[]>();
          for (int y = 0; y < nativeH; y++) {
            for (int x = 0; x < nw; x++) {
              int o = y * dd.Stride + x * 4;
              if (buf[o + 3] >= 128) {
                opaque[y * nw + x] = true;
                int r = buf[o + 2], gr = buf[o + 1], b = buf[o];
                buf[o + 3] = 255;
                if (r + gr + b < 110) darkInk[y * nw + x] = true;
                else samples.Add(new int[] { r, gr, b });
              } else {
                buf[o] = 0; buf[o + 1] = 0; buf[o + 2] = 0; buf[o + 3] = 0;
              }
            }
          }

          int K = Math.Min(16, Math.Max(1, samples.Count));
          double[][] cent = new double[K][];
          for (int i = 0; i < K; i++) {
            int idx = (int)((long)i * samples.Count / K);
            cent[i] = new double[] { samples[idx][0], samples[idx][1], samples[idx][2] };
          }
          for (int it = 0; it < 10 && samples.Count > 0; it++) {
            double[][] sum = new double[K][]; int[] cnt = new int[K];
            for (int k = 0; k < K; k++) sum[k] = new double[3];
            foreach (var s in samples) {
              int best = 0; double bestD = double.MaxValue;
              for (int k = 0; k < K; k++) {
                double dr = s[0] - cent[k][0], dg = s[1] - cent[k][1], db = s[2] - cent[k][2];
                double dist = dr * dr + dg * dg + db * db;
                if (dist < bestD) { bestD = dist; best = k; }
              }
              sum[best][0] += s[0]; sum[best][1] += s[1]; sum[best][2] += s[2]; cnt[best]++;
            }
            for (int k = 0; k < K; k++) if (cnt[k] > 0) { cent[k][0] = sum[k][0] / cnt[k]; cent[k][1] = sum[k][1] / cnt[k]; cent[k][2] = sum[k][2] / cnt[k]; }
          }

          for (int y = 0; y < nativeH; y++) {
            for (int x = 0; x < nw; x++) {
              int p = y * nw + x;
              if (!opaque[p]) continue;
              int o = y * dd.Stride + x * 4;
              bool edge = (x == 0 || y == 0 || x == nw - 1 || y == nativeH - 1 || !opaque[p - 1] || !opaque[p + 1] || !opaque[p - nw] || !opaque[p + nw]);
              if (darkInk[p] || edge) {
                buf[o + 2] = 16; buf[o + 1] = 16; buf[o] = 22; buf[o + 3] = 255;
              } else if (samples.Count > 0) {
                int r = buf[o + 2], gr = buf[o + 1], b = buf[o];
                int best = 0; double bestD = double.MaxValue;
                for (int k = 0; k < K; k++) {
                  double dr = r - cent[k][0], dg = gr - cent[k][1], db = b - cent[k][2];
                  double dist = dr * dr + dg * dg + db * db;
                  if (dist < bestD) { bestD = dist; best = k; }
                }
                buf[o + 2] = (byte)Math.Round(cent[best][0]);
                buf[o + 1] = (byte)Math.Round(cent[best][1]);
                buf[o]     = (byte)Math.Round(cent[best][2]);
                buf[o + 3] = 255;
              }
            }
          }
          Marshal.Copy(buf, 0, dd.Scan0, buf.Length);
          ds.UnlockBits(dd);

          using (Bitmap full = new Bitmap(nw * 3, nativeH * 3, PixelFormat.Format32bppArgb)) {
            using (Graphics gf = Graphics.FromImage(full)) {
              gf.InterpolationMode = InterpolationMode.NearestNeighbor;
              gf.PixelOffsetMode = PixelOffsetMode.Half;
              gf.Clear(Color.Transparent);
              gf.DrawImage(ds, new Rectangle(0, 0, full.Width, full.Height), new Rectangle(0, 0, nw, nativeH), GraphicsUnit.Pixel);
            }
            full.Save(Path.Combine(spriteDir, id + ".png"), ImageFormat.Png);
          }

          int bustSize = Math.Max(16, (int)Math.Round(Math.Min(nw * 0.94, nativeH * 0.56)));
          int bx = Math.Max(0, (nw - bustSize) / 2);
          using (Bitmap th = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
            using (Graphics gt = Graphics.FromImage(th)) {
              gt.InterpolationMode = InterpolationMode.NearestNeighbor;
              gt.PixelOffsetMode = PixelOffsetMode.Half;
              gt.Clear(Color.Transparent);
              gt.DrawImage(ds, new Rectangle(0, 0, 128, 128), new Rectangle(bx, 0, bustSize, bustSize), GraphicsUnit.Pixel);
            }
            th.Save(Path.Combine(spriteDir, "thumbs", id + ".png"), ImageFormat.Png);
          }
          return string.Format("{0}: {1}x{2} -> {3}x{4}", id, nw, nativeH, nw * 3, nativeH * 3);
        }
      }
    }
  }

  public static string ExtractShip(string sheetPath, int rx, int ry, int rw, int rh, string outPath, int targetH) {
    using (Bitmap src = new Bitmap(sheetPath)) {
      Color bg = src.GetPixel(2, 2);
      using (Bitmap clean = ChromaKeyRegion(src, new Rectangle(rx, ry, rw, rh), bg.R, bg.G, bg.B, 96.0)) {
        int nh = Math.Max(32, targetH / 2);
        int nw = Math.Max(32, (int)Math.Round(nh * ((double)clean.Width / clean.Height)));
        using (Bitmap native = new Bitmap(nw, nh, PixelFormat.Format32bppArgb)) {
          using (Graphics g = Graphics.FromImage(native)) {
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.Half;
            g.Clear(Color.Transparent);
            g.DrawImage(clean, new Rectangle(0, 0, nw, nh), new Rectangle(0, 0, clean.Width, clean.Height), GraphicsUnit.Pixel);
          }
          BitmapData d = native.LockBits(new Rectangle(0, 0, nw, nh), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
          byte[] buf = new byte[d.Stride * nh];
          Marshal.Copy(d.Scan0, buf, 0, buf.Length);
          for (int i = 0; i < buf.Length; i += 4) {
            if (buf[i + 3] < 115) { buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0; }
            else {
              // Final magenta fringe safety clamp
              if (buf[i + 2] > buf[i + 1] + 45 && buf[i] > buf[i + 1] + 45) {
                buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
              } else {
                buf[i + 3] = 255;
              }
            }
          }
          Marshal.Copy(buf, 0, d.Scan0, buf.Length);
          native.UnlockBits(d);

          using (Bitmap up = new Bitmap(nw * 2, nh * 2, PixelFormat.Format32bppArgb)) {
            using (Graphics gu = Graphics.FromImage(up)) {
              gu.InterpolationMode = InterpolationMode.NearestNeighbor;
              gu.PixelOffsetMode = PixelOffsetMode.Half;
              gu.Clear(Color.Transparent);
              gu.DrawImage(native, new Rectangle(0, 0, up.Width, up.Height), new Rectangle(0, 0, nw, nh), GraphicsUnit.Pixel);
            }
            up.Save(outPath, ImageFormat.Png);
            return string.Format("OK {0} ({1}x{2})", Path.GetFileName(outPath), up.Width, up.Height);
          }
        }
      }
    }
  }
}
"@

Add-Type -TypeDefinition $Code -ReferencedAssemblies System.Drawing

# 1. Install 5 Nano Banana RPG Pixel-Art Island Maps (768x1376 PNG)
$mapJobs = @(
  @{ src='map_jaya_1797304424093.jpg';          dst='map_jaya.png' },
  @{ src='map_skypiea_v2_1797304475192.jpg';    dst='map_skypiea.png' },
  @{ src='map_water_7_1797304424611.jpg';       dst='map_water_7.png' },
  @{ src='map_enies_lobby_1797304437168.jpg';   dst='map_enies_lobby.png' },
  @{ src='map_thriller_bark_1797304425880.jpg'; dst='map_thriller_bark.png' }
)
foreach ($mj in $mapJobs) {
  [NanoAssetProcessor]::InstallMap((Join-Path $BrainDir $mj.src), (Join-Path $PixelDir $mj.dst))
  Write-Output "MAP_OK $($mj.dst)"
}

# 2. Extract Fullbody + Higuma JUS Sprites (native 54px -> 3x NearestNeighbor = 162px tall)
$charSheet = Join-Path $BrainDir "fullbody_higuma_sprites_v2_1797304431390.jpg"
$cb = [System.Drawing.Bitmap]::FromFile($charSheet)
$cw = $cb.Width; $ch = $cb.Height; $cb.Dispose()
$halfW = [int]($cw / 2)
Write-Output ([NanoAssetProcessor]::ProcessCharFromSheet($charSheet, 0, 0, $halfW, $ch, $SpriteDir, "fullbody_ally", 54))
Write-Output ([NanoAssetProcessor]::ProcessCharFromSheet($charSheet, $halfW, 0, ($cw - $halfW), $ch, $SpriteDir, "higuma_ally", 54))

# 3. Extract 5 Progressive Pirate Ships (Tier 1..5, growing height 80 -> 96 -> 114 -> 134 -> 156)
$shipSheet = Join-Path $BrainDir "pirate_ships_spritesheet_1797304411956.jpg"
$sb = [System.Drawing.Bitmap]::FromFile($shipSheet)
$sw = $sb.Width; $sh = $sb.Height; $sb.Dispose()
$rowSplitY = [int]($sh * 0.44)
$t1W = [int]($sw * 0.31)
$t2W = [int]($sw * 0.63) - $t1W
$t3W = $sw - [int]($sw * 0.63)
$bHalf = [int]($sw * 0.48)

Write-Output ([NanoAssetProcessor]::ExtractShip($shipSheet, 0, 0, $t1W, $rowSplitY, (Join-Path $PixelDir "ship_tier_1.png"), 80))
Write-Output ([NanoAssetProcessor]::ExtractShip($shipSheet, $t1W, 0, $t2W, $rowSplitY, (Join-Path $PixelDir "ship_tier_2.png"), 96))
Write-Output ([NanoAssetProcessor]::ExtractShip($shipSheet, [int]($sw * 0.63), 0, $t3W, $rowSplitY, (Join-Path $PixelDir "ship_tier_3.png"), 114))
Write-Output ([NanoAssetProcessor]::ExtractShip($shipSheet, 0, $rowSplitY, $bHalf, ($sh - $rowSplitY), (Join-Path $PixelDir "ship_tier_4.png"), 134))
Write-Output ([NanoAssetProcessor]::ExtractShip($shipSheet, $bHalf, $rowSplitY, ($sw - $bHalf), ($sh - $rowSplitY), (Join-Path $PixelDir "ship_tier_5.png"), 156))
