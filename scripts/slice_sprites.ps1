param(
  [string]$OutDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites"
)

Add-Type -AssemblyName System.Drawing

$CSharpSource = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class SpriteSlicer {
  private static bool IsChromaGreen(byte r, byte g, byte b, int minG, int minDiff) {
    return g >= minG && (g - r) >= minDiff && (g - b) >= minDiff;
  }

  public static void SliceSheet(string sheetPath, string[] ids, string outDir) {
    if (!File.Exists(sheetPath)) {
      throw new FileNotFoundException("Sprite sheet not found: " + sheetPath);
    }
    Directory.CreateDirectory(outDir);
    string thumbsDir = Path.Combine(outDir, "thumbs");
    Directory.CreateDirectory(thumbsDir);

    using (Bitmap src = new Bitmap(sheetPath)) {
      int cols = 4;
      int rows = 2;
      int cellW = src.Width / cols;
      int cellH = src.Height / rows;

      for (int idx = 0; idx < ids.Length && idx < 8; idx++) {
        string id = ids[idx];
        if (string.IsNullOrWhiteSpace(id)) continue;

        int row = idx / cols;
        int col = idx % cols;
        int cx0 = col * cellW;
        int cy0 = row * cellH;
        int cw = (col == cols - 1) ? (src.Width - cx0) : cellW;
        int ch = (row == rows - 1) ? (src.Height - cy0) : cellH;

        using (Bitmap cell = new Bitmap(cw, ch, PixelFormat.Format32bppArgb)) {
          using (Graphics g = Graphics.FromImage(cell)) {
            g.DrawImage(src, new Rectangle(0, 0, cw, ch), new Rectangle(cx0, cy0, cw, ch), GraphicsUnit.Pixel);
          }

          Rectangle rect = new Rectangle(0, 0, cw, ch);
          BitmapData data = cell.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
          int stride = data.Stride;
          byte[] buf = new byte[stride * ch];
          Marshal.Copy(data.Scan0, buf, 0, buf.Length);

          bool[] isBg = new bool[cw * ch];
          Queue<int> queue = new Queue<int>();

          // Seed perimeter BFS from all 4 cell borders
          for (int x = 0; x < cw; x++) {
            int topIdx = x;
            int botIdx = (ch - 1) * cw + x;
            isBg[topIdx] = true; queue.Enqueue(topIdx);
            isBg[botIdx] = true; queue.Enqueue(botIdx);
          }
          for (int y = 0; y < ch; y++) {
            int lIdx = y * cw;
            int rIdx = y * cw + (cw - 1);
            if (!isBg[lIdx]) { isBg[lIdx] = true; queue.Enqueue(lIdx); }
            if (!isBg[rIdx]) { isBg[rIdx] = true; queue.Enqueue(rIdx); }
          }

          int[] dx = { -1, 1, 0, 0 };
          int[] dy = { 0, 0, -1, 1 };

          while (queue.Count > 0) {
            int cur = queue.Dequeue();
            int x = cur % cw;
            int y = cur / cw;
            int pOff = y * stride + x * 4;
            buf[pOff + 3] = 0; // transparent

            for (int d = 0; d < 4; d++) {
              int nx = x + dx[d];
              int ny = y + dy[d];
              if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue;
              int nIdx = ny * cw + nx;
              if (isBg[nIdx]) continue;
              int nOff = ny * stride + nx * 4;
              byte nb = buf[nOff];
              byte ng = buf[nOff + 1];
              byte nr = buf[nOff + 2];
              // Flood-fill chroma green exterior without piercing dark outlines or interior colors
              if (IsChromaGreen(nr, ng, nb, 105, 28)) {
                isBg[nIdx] = true;
                queue.Enqueue(nIdx);
              }
            }
          }

          // Second pass: catch enclosed #00FF00 pockets (like under raised arms/legs/cloaks) that are vivid green
          for (int y = 2; y < ch - 2; y++) {
            for (int x = 2; x < cw - 2; x++) {
              int idxPix = y * cw + x;
              if (isBg[idxPix]) continue;
              int off = y * stride + x * 4;
              byte b = buf[off];
              byte gCol = buf[off + 1];
              byte r = buf[off + 2];
              if (IsChromaGreen(r, gCol, b, 195, 95)) {
                isBg[idxPix] = true;
                buf[off + 3] = 0;
              }
            }
          }

          // Edge anti-fringe & despill on pixels touching transparent background
          for (int y = 1; y < ch - 1; y++) {
            for (int x = 1; x < cw - 1; x++) {
              int off = y * stride + x * 4;
              if (buf[off + 3] == 0) continue;

              bool nearTransparent =
                buf[off - 4 + 3] == 0 ||
                buf[off + 4 + 3] == 0 ||
                buf[off - stride + 3] == 0 ||
                buf[off + stride + 3] == 0;

              if (!nearTransparent) continue;
              byte b = buf[off];
              byte gCol = buf[off + 1];
              byte r = buf[off + 2];

              if (IsChromaGreen(r, gCol, b, 130, 55)) {
                buf[off + 3] = 0;
              } else {
                int maxRB = Math.Max((int)r, (int)b);
                if (gCol > maxRB + 12) {
                  buf[off + 1] = (byte)maxRB;
                }
              }
            }
          }

          // Locate main character bounding box (ignore stray 1-2px border noise near outer 3px)
          int minX = cw, minY = ch, maxX = -1, maxY = -1;
          for (int y = 3; y < ch - 3; y++) {
            for (int x = 3; x < cw - 3; x++) {
              int off = y * stride + x * 4;
              if (buf[off + 3] > 20) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          Marshal.Copy(buf, 0, data.Scan0, buf.Length);
          cell.UnlockBits(data);

          if (maxX <= minX || maxY <= minY) continue;

          int cropX = Math.Max(0, minX - 2);
          int cropY = Math.Max(0, minY - 2);
          int cropMaxX = Math.Min(cw - 1, maxX + 2);
          int cropMaxY = maxY; // 0px bottom pad so feet anchor flush on deck/ground
          int outW = Math.Max(1, cropMaxX - cropX + 1);
          int outH = Math.Max(1, cropMaxY - cropY + 1);

          // Resize full sprite to clean 192px tall preserving pixel clarity
          int targetH = 192;
          int targetW = Math.Max(48, (int)Math.Round(targetH * ((double)outW / outH)));
          using (Bitmap fullOut = new Bitmap(targetW, targetH, PixelFormat.Format32bppArgb)) {
            using (Graphics fg = Graphics.FromImage(fullOut)) {
              fg.InterpolationMode = InterpolationMode.HighQualityBicubic;
              fg.PixelOffsetMode = PixelOffsetMode.HighQuality;
              fg.SmoothingMode = SmoothingMode.None;
              fg.Clear(Color.Transparent);
              fg.DrawImage(cell, new Rectangle(0, 0, targetW, targetH), new Rectangle(cropX, cropY, outW, outH), GraphicsUnit.Pixel);
            }
            fullOut.Save(Path.Combine(outDir, id + ".png"), ImageFormat.Png);
          }

          // Generate 128x128 square bust portrait centered horizontally on upper ~56% (head + shoulders)
          int bustSize = (int)Math.Round(Math.Min(outW * 0.92, outH * 0.56));
          bustSize = Math.Max(32, bustSize);
          int bx = cropX + Math.Max(0, (outW - bustSize) / 2);
          int by = cropY;
          if (bx + bustSize > cw) bx = Math.Max(0, cw - bustSize);
          if (by + bustSize > ch) by = Math.Max(0, ch - bustSize);

          using (Bitmap thumbOut = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
            using (Graphics tg = Graphics.FromImage(thumbOut)) {
              tg.InterpolationMode = InterpolationMode.HighQualityBicubic;
              tg.PixelOffsetMode = PixelOffsetMode.HighQuality;
              tg.Clear(Color.Transparent);
              tg.DrawImage(cell, new Rectangle(0, 0, 128, 128), new Rectangle(bx, by, bustSize, bustSize), GraphicsUnit.Pixel);
            }
            thumbOut.Save(Path.Combine(thumbsDir, id + ".png"), ImageFormat.Png);
          }
        }
      }
    }
  }
}
"@

Add-Type -TypeDefinition $CSharpSource -ReferencedAssemblies System.Drawing

$Manifest = @(
  @{
    Path = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\one_piece_spritesheet_8chars_1797274522150.jpg"
    Ids  = @("brook", "jinbe", "vivi", "coby", "yosaku", "johnny", "zeff", "gin")
  },
  @{
    Path = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\one_piece_villains_spritesheet_1797274462030.jpg"
    Ids  = @("higuma_ally", "mohji_ally", "cabaji_ally", "django_ally", "pearl_ally", "arlong_ally", "buggy_ally", "bon_clay")
  },
  @{
    Path = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\one_piece_cp9_skypiea_thrillerbark_spritesheet_1797274485200.jpg"
    Ids  = @("kaku_cp9", "jabra", "kalifa_enemy", "kumadori", "ohm", "satori", "ryuma", "absalom")
  }
)

$slicedCount = 0
foreach ($entry in $Manifest) {
  if (Test-Path $entry.Path) {
    [SpriteSlicer]::SliceSheet($entry.Path, $entry.Ids, $OutDir)
    $slicedCount += $entry.Ids.Count
    Write-Host "SLICED OK: $($entry.Ids -join ', ')"
  } else {
    Write-Host "SKIPPED (not found): $($entry.Path)"
  }
}
Write-Host "TOTAL_SLICED: $slicedCount"
