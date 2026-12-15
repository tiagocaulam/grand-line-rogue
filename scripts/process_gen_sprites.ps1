param(
  [string]$OutDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites",
  [string]$ContactSheetPath = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\scratch\gen_4_contact.png"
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

public class GenSpriteProcessor {
  private static bool IsMagentaBg(byte r, byte g, byte b) {
    // High red & blue, very low green
    return (r >= 170 && b >= 170 && g <= 115 && Math.Abs((int)r - (int)b) <= 75);
  }

  public static string ProcessFile(string srcPath, string id, string outDir, int targetHeight) {
    Directory.CreateDirectory(outDir);
    string thumbsDir = Path.Combine(outDir, "thumbs");
    Directory.CreateDirectory(thumbsDir);

    using (Bitmap orig = new Bitmap(srcPath)) {
      int W = orig.Width, H = orig.Height;
      Bitmap src = new Bitmap(W, H, PixelFormat.Format32bppArgb);
      using (Graphics g = Graphics.FromImage(src)) {
        g.DrawImage(orig, 0, 0, W, H);
      }

      BitmapData sData = src.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      int stride = sData.Stride;
      byte[] buf = new byte[stride * H];
      Marshal.Copy(sData.Scan0, buf, 0, buf.Length);

      // Flood fill from all 4 borders to remove contiguous magenta background
      bool[] bg = new bool[W * H];
      Queue<int> q = new Queue<int>();

      Action<int, int> TrySeed = (x, y) => {
        int idx = y * W + x;
        if (bg[idx]) return;
        int off = y * stride + x * 4;
        if (IsMagentaBg(buf[off + 2], buf[off + 1], buf[off])) {
          bg[idx] = true;
          q.Enqueue(idx);
        }
      };

      for (int x = 0; x < W; x++) { TrySeed(x, 0); TrySeed(x, H - 1); }
      for (int y = 0; y < H; y++) { TrySeed(0, y); TrySeed(W - 1, y); }

      while (q.Count > 0) {
        int cur = q.Dequeue();
        int cx = cur % W, cy = cur / W;
        int[] dx = { -1, 1, 0, 0 };
        int[] dy = { 0, 0, -1, 1 };
        for (int k = 0; k < 4; k++) {
          int nx = cx + dx[k], ny = cy + dy[k];
          if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
          int ni = ny * W + nx;
          if (bg[ni]) continue;
          int off = ny * stride + nx * 4;
          if (IsMagentaBg(buf[off + 2], buf[off + 1], buf[off])) {
            bg[ni] = true;
            q.Enqueue(ni);
          }
        }
      }

      // Apply transparency & minor JPEG magenta halo suppression on border-adjacent pixels
      int minX = W, minY = H, maxX = -1, maxY = -1;
      for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
          int idx = y * W + x;
          int off = y * stride + x * 4;
          if (bg[idx]) {
            buf[off] = 0; buf[off + 1] = 0; buf[off + 2] = 0; buf[off + 3] = 0;
          } else {
            // Check if adjacent to bg and strongly magenta-tinted -> clear anti-aliased fringe
            byte b = buf[off], g = buf[off + 1], r = buf[off + 2];
            if (r > 130 && b > 130 && g < 90 && (r + b) > g * 3) {
              bool nearBg = (x > 0 && bg[idx - 1]) || (x < W - 1 && bg[idx + 1]) || (y > 0 && bg[idx - W]) || (y < H - 1 && bg[idx + W]);
              if (nearBg) {
                buf[off] = 0; buf[off + 1] = 0; buf[off + 2] = 0; buf[off + 3] = 0;
                continue;
              }
            }
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      Marshal.Copy(buf, 0, sData.Scan0, buf.Length);
      src.UnlockBits(sData);

      if (maxX < minX || maxY < minY) {
        src.Dispose();
        return "FAIL_EMPTY";
      }

      int cw = maxX - minX + 1;
      int ch = maxY - minY + 1;
      int targetW = Math.Max(40, (int)Math.Round(targetHeight * ((double)cw / ch)));

      using (Bitmap finalFull = new Bitmap(targetW, targetHeight, PixelFormat.Format32bppArgb)) {
        using (Graphics gf = Graphics.FromImage(finalFull)) {
          gf.InterpolationMode = InterpolationMode.NearestNeighbor;
          gf.PixelOffsetMode = PixelOffsetMode.Half;
          gf.Clear(Color.Transparent);
          gf.DrawImage(src, new Rectangle(0, 0, targetW, targetHeight), new Rectangle(minX, minY, cw, ch), GraphicsUnit.Pixel);
        }
        finalFull.Save(Path.Combine(outDir, id + ".png"), ImageFormat.Png);
      }

      int bustSize = Math.Max(40, (int)Math.Round(Math.Min(cw * 0.92, ch * 0.54)));
      int bx = minX + Math.Max(0, (cw - bustSize) / 2);
      int by = minY;
      using (Bitmap finalThumb = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
        using (Graphics gt = Graphics.FromImage(finalThumb)) {
          gt.InterpolationMode = InterpolationMode.NearestNeighbor;
          gt.PixelOffsetMode = PixelOffsetMode.Half;
          gt.Clear(Color.Transparent);
          gt.DrawImage(src, new Rectangle(0, 0, 128, 128), new Rectangle(bx, by, Math.Min(bustSize, W - bx), Math.Min(bustSize, H - by)), GraphicsUnit.Pixel);
        }
        finalThumb.Save(Path.Combine(thumbsDir, id + ".png"), ImageFormat.Png);
      }

      src.Dispose();
      return string.Format("OK {0}x{1} -> {2}x{3}", cw, ch, targetW, targetHeight);
    }
  }
}
"@

Add-Type -TypeDefinition $Code -ReferencedAssemblies System.Drawing

$Items = @(
  @{ id = "kaya";     path = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\kaya_1797368900868.jpg"; h = 156 },
  @{ id = "katakuri"; path = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\katakuri_jus_sprite_1797368910149.jpg"; h = 180 },
  @{ id = "big_mom";  path = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\big_mom_1797368910841.jpg"; h = 180 },
  @{ id = "oden";     path = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\oden_jus_1797368940348.jpg"; h = 180 }
)

foreach ($it in $Items) {
  $res = [GenSpriteProcessor]::ProcessFile($it.path, $it.id, $OutDir, $it.h)
  Write-Host "$($it.id): $res"
}
