param(
  [string]$OutDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites",
  [string]$RawDir = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\scratch\extra_raw",
  [string]$BackupDir = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\scratch\backup_old_ai",
  [string]$ContactSheetPath = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\scratch\jus_final_13_check.png"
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

public class ExtraSpritePipeline {
  private static Bitmap LoadAs32Argb(string path) {
    using (Bitmap src = new Bitmap(path)) {
      Bitmap dst = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
      using (Graphics g = Graphics.FromImage(dst)) {
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.DrawImage(src, 0, 0, src.Width, src.Height);
      }
      return dst;
    }
  }

  private static void SaveSpriteAndThumb(Bitmap nativeBmp, int scale, string outDir, string id, int thumbOffsetY) {
    Directory.CreateDirectory(outDir);
    string thumbsDir = Path.Combine(outDir, "thumbs");
    Directory.CreateDirectory(thumbsDir);

    int fw = nativeBmp.Width * scale;
    int fh = nativeBmp.Height * scale;
    using (Bitmap full = new Bitmap(fw, fh, PixelFormat.Format32bppArgb)) {
      using (Graphics g = Graphics.FromImage(full)) {
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        g.Clear(Color.Transparent);
        g.DrawImage(nativeBmp, new Rectangle(0, 0, fw, fh), new Rectangle(0, 0, nativeBmp.Width, nativeBmp.Height), GraphicsUnit.Pixel);
      }
      full.Save(Path.Combine(outDir, id + ".png"), ImageFormat.Png);
    }

    // 128x128 upper bust thumb matching extract_jus_sprites.ps1
    int bustSize = Math.Max(14, (int)Math.Round(Math.Min(nativeBmp.Width * 0.94, nativeBmp.Height * 0.56)));
    int bx = Math.Max(0, (nativeBmp.Width - bustSize) / 2);
    int by = Math.Max(0, Math.Min(nativeBmp.Height - bustSize, thumbOffsetY));
    int bw = Math.Min(bustSize, nativeBmp.Width - bx);
    int bh = Math.Min(bustSize, nativeBmp.Height - by);
    using (Bitmap thumb = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
      using (Graphics gt = Graphics.FromImage(thumb)) {
        gt.InterpolationMode = InterpolationMode.NearestNeighbor;
        gt.PixelOffsetMode = PixelOffsetMode.Half;
        gt.Clear(Color.Transparent);
        gt.DrawImage(nativeBmp, new Rectangle(0, 0, 128, 128), new Rectangle(bx, by, bw, bh), GraphicsUnit.Pixel);
      }
      thumb.Save(Path.Combine(thumbsDir, id + ".png"), ImageFormat.Png);
    }
  }

  public static string ExtractOfficialRegion(string sheetPath, string id, string outDir, int rx, int ry, int rw, int rh, bool flipX, int targetHeightPx, bool globalBgRemove, int thumbOffsetY) {
    using (Bitmap src = LoadAs32Argb(sheetPath)) {
      int W = src.Width, H = src.Height;
      BitmapData sData = src.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      byte[] buf = new byte[sData.Stride * H];
      Marshal.Copy(sData.Scan0, buf, 0, buf.Length);
      src.UnlockBits(sData);

      // Background color sampled from top-left pixel of full sheet
      byte bgB = buf[0], bgG = buf[1], bgR = buf[2], bgA = buf[3];
      bool bgTrans = bgA < 128;

      int cw = Math.Min(rw, W - rx);
      int ch = Math.Min(rh, H - ry);

      Bitmap region = new Bitmap(cw, ch, PixelFormat.Format32bppArgb);
      BitmapData rData = region.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      byte[] rBuf = new byte[rData.Stride * ch];

      bool[] bgCand = new bool[cw * ch];
      for (int y = 0; y < ch; y++) {
        for (int x = 0; x < cw; x++) {
          int so = (ry + y) * sData.Stride + (rx + x) * 4;
          byte b = buf[so], g = buf[so + 1], r = buf[so + 2], a = buf[so + 3];
          bool isBg = a < 128 || (!bgTrans && Math.Abs(r - bgR) <= 8 && Math.Abs(g - bgG) <= 8 && Math.Abs(b - bgB) <= 8);
          bgCand[y * cw + x] = isBg;
        }
      }

      bool[] isTransparent = new bool[cw * ch];
      if (globalBgRemove) {
        Array.Copy(bgCand, isTransparent, bgCand.Length);
      } else {
        int[] q = new int[cw * ch];
        int hd = 0, tl = 0;
        for (int x = 0; x < cw; x++) {
          if (bgCand[x]) { isTransparent[x] = true; q[tl++] = x; }
          int bot = (ch - 1) * cw + x;
          if (bgCand[bot] && !isTransparent[bot]) { isTransparent[bot] = true; q[tl++] = bot; }
        }
        for (int y = 0; y < ch; y++) {
          int lft = y * cw;
          if (bgCand[lft] && !isTransparent[lft]) { isTransparent[lft] = true; q[tl++] = lft; }
          int rgt = y * cw + (cw - 1);
          if (bgCand[rgt] && !isTransparent[rgt]) { isTransparent[rgt] = true; q[tl++] = rgt; }
        }
        while (hd < tl) {
          int cur = q[hd++];
          int cx = cur % cw, cy = cur / cw;
          int[] nxArr = { cx - 1, cx + 1, cx, cx };
          int[] nyArr = { cy, cy, cy - 1, cy + 1 };
          for (int k = 0; k < 4; k++) {
            int nx = nxArr[k], ny = nyArr[k];
            if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue;
            int ni = ny * cw + nx;
            if (!isTransparent[ni] && bgCand[ni]) {
              isTransparent[ni] = true;
              q[tl++] = ni;
            }
          }
        }
      }

      int minX = cw, maxX = -1, minY = ch, maxY = -1;
      for (int y = 0; y < ch; y++) {
        for (int x = 0; x < cw; x++) {
          int dOff = y * rData.Stride + x * 4;
          if (isTransparent[y * cw + x]) {
            rBuf[dOff] = 0; rBuf[dOff + 1] = 0; rBuf[dOff + 2] = 0; rBuf[dOff + 3] = 0;
          } else {
            int so = (ry + y) * sData.Stride + (rx + x) * 4;
            byte b = buf[so], g = buf[so + 1], r = buf[so + 2];
            rBuf[dOff] = b; rBuf[dOff + 1] = g; rBuf[dOff + 2] = r; rBuf[dOff + 3] = 255;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      Marshal.Copy(rBuf, 0, rData.Scan0, rBuf.Length);
      region.UnlockBits(rData);

      if (maxX < minX || maxY < minY) {
        region.Dispose();
        return "EMPTY";
      }

      int tw = maxX - minX + 1;
      int th = maxY - minY + 1;
      using (Bitmap trimmed = new Bitmap(tw, th, PixelFormat.Format32bppArgb)) {
        using (Graphics gt = Graphics.FromImage(trimmed)) {
          gt.InterpolationMode = InterpolationMode.NearestNeighbor;
          gt.DrawImage(region, new Rectangle(0, 0, tw, th), new Rectangle(minX, minY, tw, th), GraphicsUnit.Pixel);
        }
        region.Dispose();
        if (flipX) trimmed.RotateFlip(RotateFlipType.RotateNoneFlipX);
        int scale = Math.Max(2, Math.Min(4, (int)Math.Round((double)targetHeightPx / th)));
        SaveSpriteAndThumb(trimmed, scale, outDir, id, thumbOffsetY);
        return string.Format("OK official {0}x{1} -> {2}x{3} (scale={4}x)", tw, th, tw * scale, th * scale, scale);
      }
    }
  }

  public static string PixelizeToDs(string srcPath, string id, string outDir, int cropX, int cropY, int cropW, int cropH, int nativeH, int kColors, bool flipX) {
    using (Bitmap fullSrc = LoadAs32Argb(srcPath)) {
      int sx = Math.Max(0, cropX);
      int sy = Math.Max(0, cropY);
      int sw = cropW > 0 ? Math.Min(cropW, fullSrc.Width - sx) : (fullSrc.Width - sx);
      int sh = cropH > 0 ? Math.Min(cropH, fullSrc.Height - sy) : (fullSrc.Height - sy);

      // Trim tight around non-transparent pixels inside crop box
      BitmapData fData = fullSrc.LockBits(new Rectangle(0, 0, fullSrc.Width, fullSrc.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      byte[] fBuf = new byte[fData.Stride * fullSrc.Height];
      Marshal.Copy(fData.Scan0, fBuf, 0, fBuf.Length);
      fullSrc.UnlockBits(fData);

      int minX = sx + sw, maxX = -1, minY = sy + sh, maxY = -1;
      for (int y = sy; y < sy + sh; y++) {
        for (int x = sx; x < sx + sw; x++) {
          int off = y * fData.Stride + x * 4;
          if (fBuf[off + 3] >= 120) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX) return "EMPTY_CROP";
      int tw = maxX - minX + 1, th = maxY - minY + 1;
      int nw = Math.Max(20, (int)Math.Round(nativeH * ((double)tw / th)));

      using (Bitmap ds = new Bitmap(nw, nativeH, PixelFormat.Format32bppArgb)) {
        using (Graphics g = Graphics.FromImage(ds)) {
          g.InterpolationMode = InterpolationMode.HighQualityBicubic;
          g.PixelOffsetMode = PixelOffsetMode.Half;
          g.Clear(Color.Transparent);
          g.DrawImage(fullSrc, new Rectangle(1, 1, nw - 2, nativeH - 2), new Rectangle(minX, minY, tw, th), GraphicsUnit.Pixel);
        }
        if (flipX) ds.RotateFlip(RotateFlipType.RotateNoneFlipX);

        BitmapData dData = ds.LockBits(new Rectangle(0, 0, nw, nativeH), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        byte[] buf = new byte[dData.Stride * nativeH];
        Marshal.Copy(dData.Scan0, buf, 0, buf.Length);

        bool[] opaque = new bool[nw * nativeH];
        bool[] darkInk = new bool[nw * nativeH];
        List<int[]> samples = new List<int[]>();

        for (int y = 0; y < nativeH; y++) {
          for (int x = 0; x < nw; x++) {
            int off = y * dData.Stride + x * 4;
            byte a = buf[off + 3];
            if (a >= 128) {
              opaque[y * nw + x] = true;
              int r = buf[off + 2], g = buf[off + 1], b = buf[off];
              // Slight saturation pop matching crisp DS palettes
              double avg = (r + g + b) / 3.0;
              r = Math.Max(0, Math.Min(255, (int)Math.Round(avg + (r - avg) * 1.15)));
              g = Math.Max(0, Math.Min(255, (int)Math.Round(avg + (g - avg) * 1.15)));
              b = Math.Max(0, Math.Min(255, (int)Math.Round(avg + (b - avg) * 1.15)));
              buf[off + 2] = (byte)r; buf[off + 1] = (byte)g; buf[off] = (byte)b; buf[off + 3] = 255;

              if (r + g + b < 115) {
                darkInk[y * nw + x] = true;
              } else {
                samples.Add(new int[] { r, g, b });
              }
            } else {
              buf[off] = 0; buf[off + 1] = 0; buf[off + 2] = 0; buf[off + 3] = 0;
            }
          }
        }

        // K-Means palette quantization on interior colors
        int K = Math.Min(kColors, Math.Max(1, samples.Count));
        double[][] centroids = new double[K][];
        for (int i = 0; i < K; i++) {
          int idx = (int)((long)i * samples.Count / K);
          centroids[i] = new double[] { samples[idx][0], samples[idx][1], samples[idx][2] };
        }
        for (int iter = 0; iter < 10 && samples.Count > 0; iter++) {
          double[][] sum = new double[K][];
          int[] cnt = new int[K];
          for (int k = 0; k < K; k++) sum[k] = new double[3];
          foreach (var s in samples) {
            int best = 0; double bestD = double.MaxValue;
            for (int k = 0; k < K; k++) {
              double dr = s[0] - centroids[k][0], dg = s[1] - centroids[k][1], db = s[2] - centroids[k][2];
              double dist = dr * dr + dg * dg + db * db;
              if (dist < bestD) { bestD = dist; best = k; }
            }
            sum[best][0] += s[0]; sum[best][1] += s[1]; sum[best][2] += s[2];
            cnt[best]++;
          }
          for (int k = 0; k < K; k++) {
            if (cnt[k] > 0) {
              centroids[k][0] = sum[k][0] / cnt[k];
              centroids[k][1] = sum[k][1] / cnt[k];
              centroids[k][2] = sum[k][2] / cnt[k];
            }
          }
        }

        // Apply palette + 1px crisp dark outer outline (#101014)
        for (int y = 0; y < nativeH; y++) {
          for (int x = 0; x < nw; x++) {
            int p = y * nw + x;
            if (!opaque[p]) continue;
            int off = y * dData.Stride + x * 4;
            bool touchesTransparent = (x == 0 || y == 0 || x == nw - 1 || y == nativeH - 1 ||
              !opaque[p - 1] || !opaque[p + 1] || !opaque[p - nw] || !opaque[p + nw]);
            if (darkInk[p] || touchesTransparent) {
              buf[off + 2] = 16; buf[off + 1] = 16; buf[off] = 22; buf[off + 3] = 255;
            } else if (samples.Count > 0) {
              int r = buf[off + 2], g = buf[off + 1], b = buf[off];
              int best = 0; double bestD = double.MaxValue;
              for (int k = 0; k < K; k++) {
                double dr = r - centroids[k][0], dg = g - centroids[k][1], db = b - centroids[k][2];
                double dist = dr * dr + dg * dg + db * db;
                if (dist < bestD) { bestD = dist; best = k; }
              }
              buf[off + 2] = (byte)Math.Round(centroids[best][0]);
              buf[off + 1] = (byte)Math.Round(centroids[best][1]);
              buf[off]     = (byte)Math.Round(centroids[best][2]);
              buf[off + 3] = 255;
            }
          }
        }

        Marshal.Copy(buf, 0, dData.Scan0, buf.Length);
        ds.UnlockBits(dData);
        SaveSpriteAndThumb(ds, 3, outDir, id, 0);
        return string.Format("OK ds-pixelized {0}x{1} -> {2}x{3} (colors={4})", nw, nativeH, nw * 3, nativeH * 3, K);
      }
    }
  }

  public static void BuildCheckSheet(string outDir, string[] ids, string sheetPath) {
    int cols = 6;
    int rows = (int)Math.Ceiling(ids.Length / (double)cols);
    int cellW = 148;
    int cellH = 185;
    using (Bitmap canvas = new Bitmap(cols * cellW, rows * cellH, PixelFormat.Format32bppArgb)) {
      using (Graphics g = Graphics.FromImage(canvas)) {
        g.Clear(Color.FromArgb(18, 30, 46));
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        Font font = new Font("Consolas", 9.5f, FontStyle.Bold);
        Brush txtBrush = new SolidBrush(Color.FromArgb(245, 224, 150));
        Pen borderPen = new Pen(Color.FromArgb(62, 88, 122));

        for (int i = 0; i < ids.Length; i++) {
          string id = ids[i];
          int col = i % cols;
          int row = i / cols;
          int x = col * cellW;
          int y = row * cellH;
          g.DrawRectangle(borderPen, x, y, cellW - 1, cellH - 1);

          string p = Path.Combine(outDir, id + ".png");
          if (File.Exists(p)) {
            using (Bitmap sp = new Bitmap(p)) {
              double s = Math.Min((cellW - 18.0) / sp.Width, (cellH - 34.0) / sp.Height);
              int dw = Math.Max(1, (int)Math.Round(sp.Width * s));
              int dh = Math.Max(1, (int)Math.Round(sp.Height * s));
              int dx = x + (cellW - dw) / 2;
              int dy = y + cellH - 26 - dh;
              g.DrawImage(sp, dx, dy, dw, dh);
            }
          }
          g.DrawString(id, font, txtBrush, x + 6, y + cellH - 20);
        }
      }
      canvas.Save(sheetPath, ImageFormat.Png);
    }
  }
}
"@

Add-Type -TypeDefinition $Code -ReferencedAssemblies System.Drawing

# 1. Official Bandai pixel sprites (11/13)
$jobs = @(
  @{ id='yosaku';       file='NPCs.png';          rx=8;   ry=392; rw=38; rh=62; flip=$false; th=162; gbg=$false },
  @{ id='johnny';       file='NPCs.png';          rx=43;  ry=392; rw=37; rh=62; flip=$true;  th=162; gbg=$false },
  @{ id='zeff';         file='NPCs.png';          rx=257; ry=178; rw=36; rh=88; flip=$false; th=246; gbg=$false; toy=24 },
  @{ id='patty';        file='NPCs.png';          rx=9;   ry=458; rw=40; rh=68; flip=$false; th=172; gbg=$false },
  @{ id='carne';        file='NPCs.png';          rx=16;  ry=534; rw=34; rh=62; flip=$false; th=162; gbg=$false },
  @{ id='gin';          file='Ghin.gif';          rx=2;   ry=6;   rw=45; rh=66; flip=$false; th=168; gbg=$false },
  @{ id='mohji_ally';   file='MohjiandRichie.gif';rx=626; ry=184; rw=56; rh=58; flip=$true;  th=156; gbg=$false },
  @{ id='cabaji_ally';  file='Cabaji.gif';        rx=5;   ry=5;   rw=48; rh=72; flip=$false; th=172; gbg=$false },
  @{ id='django_ally';  file='Django.gif';        rx=1;   ry=0;   rw=37; rh=64; flip=$false; th=168; gbg=$true  },
  @{ id='pearl_ally';   file='Pearl.gif';         rx=122; ry=82;  rw=64; rh=88; flip=$false; th=176; gbg=$true  },
  @{ id='yamato_ally';  file='yamato_ajxero.png'; rx=6;   ry=15;  rw=30; rh=46; flip=$false; th=168; gbg=$false }
)

foreach ($j in $jobs) {
  $p = Join-Path $RawDir $j.file
  $toy = if ($null -ne $j.toy) { [int]$j.toy } else { 0 }
  $res = [ExtraSpritePipeline]::ExtractOfficialRegion($p, $j.id, $OutDir, $j.rx, $j.ry, $j.rw, $j.rh, $j.flip, $j.th, $j.gbg, $toy)
  Write-Output "$($j.id): $res"
}

# 2. Native-DS Pixelizer for remaining 2 (higuma_ally + fullbody_ally)
$higumaSrc = Join-Path $BackupDir "higuma_ally.png"
$resHiguma = [ExtraSpritePipeline]::PixelizeToDs($higumaSrc, "higuma_ally", $OutDir, 0, 0, 0, 0, 54, 16, $false)
Write-Output "higuma_ally: $resHiguma"

$fullbodySrc = Join-Path $RawDir "fullbody_optc_0049.png"
$resFullbody = [ExtraSpritePipeline]::PixelizeToDs($fullbodySrc, "fullbody_ally", $OutDir, 0, 0, 0, 0, 54, 16, $false)
Write-Output "fullbody_ally: $resFullbody"

# 3. Build visual contact sheet with authentic JUS refs first
$allCheck = @(
  'luffy','zoro','coby','arlong_ally','smoker_ally','buggy_ally',
  'yosaku','johnny','zeff','patty','carne','gin',
  'higuma_ally','mohji_ally','cabaji_ally','django_ally','pearl_ally','fullbody_ally',
  'yamato_ally'
)
[ExtraSpritePipeline]::BuildCheckSheet($OutDir, $allCheck, $ContactSheetPath)
Write-Output "CHECK_SHEET=$ContactSheetPath"
