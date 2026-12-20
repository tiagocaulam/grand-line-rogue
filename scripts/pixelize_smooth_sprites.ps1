param(
  [string]$OutDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites"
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

public class DsPixelizer {
  private static Bitmap LoadArgb(string path) {
    using (Bitmap tmp = new Bitmap(path)) {
      Bitmap b = new Bitmap(tmp.Width, tmp.Height, PixelFormat.Format32bppArgb);
      using (Graphics g = Graphics.FromImage(b)) {
        g.DrawImage(tmp, 0, 0, tmp.Width, tmp.Height);
      }
      return b;
    }
  }

  public static string PixelizeFile(string srcPath, string id, string outDir, int nativeH, int kColors, double thumbOffsetFrac) {
    Directory.CreateDirectory(outDir);
    string thumbsDir = Path.Combine(outDir, "thumbs");
    Directory.CreateDirectory(thumbsDir);

    using (Bitmap src = LoadArgb(srcPath)) {
      int W = src.Width, H = src.Height;
      BitmapData sData = src.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      int stride = sData.Stride;
      byte[] buf = new byte[stride * H];
      Marshal.Copy(sData.Scan0, buf, 0, buf.Length);
      src.UnlockBits(sData);

      int minX = W, minY = H, maxX = -1, maxY = -1;
      for (int y = 0; y < H; y++) {
        for (int x = 0; x < W; x++) {
          byte a = buf[y * stride + x * 4 + 3];
          if (a >= 128) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX || maxY < minY) return "FAIL_EMPTY";

      int cw = maxX - minX + 1;
      int ch = maxY - minY + 1;
      int nw = Math.Max(16, (int)Math.Round(nativeH * ((double)cw / ch)));
      int nh = nativeH;

      // Step 1: Area-averaged downscale with hard alpha threshold
      byte[] nR = new byte[nw * nh];
      byte[] nG = new byte[nw * nh];
      byte[] nB = new byte[nw * nh];
      bool[] nA = new bool[nw * nh];

      for (int ny = 0; ny < nh; ny++) {
        int sy0 = minY + (int)Math.Floor((double)ny * ch / nh);
        int sy1 = minY + (int)Math.Ceiling((double)(ny + 1) * ch / nh);
        if (sy1 <= sy0) sy1 = sy0 + 1;
        if (sy1 > maxY + 1) sy1 = maxY + 1;
        for (int nx = 0; nx < nw; nx++) {
          int sx0 = minX + (int)Math.Floor((double)nx * cw / nw);
          int sx1 = minX + (int)Math.Ceiling((double)(nx + 1) * cw / nw);
          if (sx1 <= sx0) sx1 = sx0 + 1;
          if (sx1 > maxX + 1) sx1 = maxX + 1;

          double sumR = 0, sumG = 0, sumB = 0;
          int opaque = 0, total = 0;
          for (int sy = sy0; sy < sy1; sy++) {
            for (int sx = sx0; sx < sx1; sx++) {
              int off = sy * stride + sx * 4;
              byte a = buf[off + 3];
              total++;
              if (a >= 128) {
                sumB += buf[off];
                sumG += buf[off + 1];
                sumR += buf[off + 2];
                opaque++;
              }
            }
          }
          int idx = ny * nw + nx;
          if (total > 0 && opaque * 2 >= total) {
            nA[idx] = true;
            nR[idx] = (byte)Math.Round(sumR / opaque);
            nG[idx] = (byte)Math.Round(sumG / opaque);
            nB[idx] = (byte)Math.Round(sumB / opaque);
          }
        }
      }

      // Step 2: Deterministic K-Means color quantization on opaque pixels
      List<int> opIdx = new List<int>();
      for (int i = 0; i < nw * nh; i++) if (nA[i]) opIdx.Add(i);
      if (opIdx.Count > kColors) {
        double[] cR = new double[kColors];
        double[] cG = new double[kColors];
        double[] cB = new double[kColors];
        // Spread deterministic seeds across opaque pixel list
        for (int k = 0; k < kColors; k++) {
          int pick = opIdx[(k * opIdx.Count) / kColors];
          cR[k] = nR[pick]; cG[k] = nG[pick]; cB[k] = nB[pick];
        }
        int[] assign = new int[opIdx.Count];
        for (int iter = 0; iter < 12; iter++) {
          double[] sR = new double[kColors], sG = new double[kColors], sB = new double[kColors];
          int[] cnt = new int[kColors];
          for (int p = 0; p < opIdx.Count; p++) {
            int i = opIdx[p];
            int bestK = 0;
            double bestD = double.MaxValue;
            for (int k = 0; k < kColors; k++) {
              double dr = nR[i] - cR[k], dg = nG[i] - cG[k], db = nB[i] - cB[k];
              double d = dr * dr + dg * dg + db * db;
              if (d < bestD) { bestD = d; bestK = k; }
            }
            assign[p] = bestK;
            sR[bestK] += nR[i]; sG[bestK] += nG[i]; sB[bestK] += nB[i];
            cnt[bestK]++;
          }
          for (int k = 0; k < kColors; k++) {
            if (cnt[k] > 0) {
              cR[k] = sR[k] / cnt[k];
              cG[k] = sG[k] / cnt[k];
              cB[k] = sB[k] / cnt[k];
            }
          }
        }
        for (int p = 0; p < opIdx.Count; p++) {
          int i = opIdx[p];
          int k = assign[p];
          nR[i] = (byte)Math.Round(cR[k]);
          nG[i] = (byte)Math.Round(cG[k]);
          nB[i] = (byte)Math.Round(cB[k]);
        }
      }

      // Step 3: Build outlined native bitmap (+1px border on all sides)
      int ow = nw + 2, oh = nh + 2;
      Bitmap nativeBmp = new Bitmap(ow, oh, PixelFormat.Format32bppArgb);
      BitmapData nData = nativeBmp.LockBits(new Rectangle(0, 0, ow, oh), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      int nStride = nData.Stride;
      byte[] nBuf = new byte[nStride * oh];

      for (int y = 0; y < oh; y++) {
        for (int x = 0; x < ow; x++) {
          int nx = x - 1, ny = y - 1;
          int off = y * nStride + x * 4;
          bool isIn = nx >= 0 && nx < nw && ny >= 0 && ny < nh;
          if (isIn && nA[ny * nw + nx]) {
            int idx = ny * nw + nx;
            nBuf[off] = nB[idx];
            nBuf[off + 1] = nG[idx];
            nBuf[off + 2] = nR[idx];
            nBuf[off + 3] = 255;
          } else {
            // 4-connected dark outline #101014
            bool adj =
              (nx - 1 >= 0 && nx - 1 < nw && ny >= 0 && ny < nh && nA[ny * nw + (nx - 1)]) ||
              (nx + 1 >= 0 && nx + 1 < nw && ny >= 0 && ny < nh && nA[ny * nw + (nx + 1)]) ||
              (nx >= 0 && nx < nw && ny - 1 >= 0 && ny - 1 < nh && nA[(ny - 1) * nw + nx]) ||
              (nx >= 0 && nx < nw && ny + 1 >= 0 && ny + 1 < nh && nA[(ny + 1) * nw + nx]);
            if (adj) {
              nBuf[off] = 0x14; nBuf[off + 1] = 0x10; nBuf[off + 2] = 0x10; nBuf[off + 3] = 255;
            }
          }
        }
      }
      Marshal.Copy(nBuf, 0, nData.Scan0, nBuf.Length);
      nativeBmp.UnlockBits(nData);

      // Step 4: Upscale 3x NearestNeighbor
      int fw = ow * 3, fh = oh * 3;
      using (Bitmap finalFull = new Bitmap(fw, fh, PixelFormat.Format32bppArgb)) {
        using (Graphics gf = Graphics.FromImage(finalFull)) {
          gf.InterpolationMode = InterpolationMode.NearestNeighbor;
          gf.PixelOffsetMode = PixelOffsetMode.Half;
          gf.Clear(Color.Transparent);
          gf.DrawImage(nativeBmp, new Rectangle(0, 0, fw, fh), new Rectangle(0, 0, ow, oh), GraphicsUnit.Pixel);
        }
        finalFull.Save(Path.Combine(outDir, id + ".png"), ImageFormat.Png);

        // Step 5: Bust thumb 128x128 NearestNeighbor
        int bustSize = Math.Max(18, (int)Math.Round(Math.Min(ow * 0.90, oh * 0.50)));
        int bx = Math.Max(0, (ow - bustSize) / 2);
        int by = Math.Max(0, Math.Min(oh - bustSize, (int)Math.Round(oh * thumbOffsetFrac)));
        using (Bitmap finalThumb = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
          using (Graphics gt = Graphics.FromImage(finalThumb)) {
            gt.InterpolationMode = InterpolationMode.NearestNeighbor;
            gt.PixelOffsetMode = PixelOffsetMode.Half;
            gt.Clear(Color.Transparent);
            gt.DrawImage(nativeBmp, new Rectangle(0, 0, 128, 128), new Rectangle(bx, by, Math.Min(bustSize, ow - bx), Math.Min(bustSize, oh - by)), GraphicsUnit.Pixel);
          }
          finalThumb.Save(Path.Combine(thumbsDir, id + ".png"), ImageFormat.Png);
        }
      }
      nativeBmp.Dispose();
      return string.Format("OK {0}x{1} -> native {2}x{3} -> {4}x{5}", cw, ch, ow, oh, fw, fh);
    }
  }
}
"@

Add-Type -TypeDefinition $Code -ReferencedAssemblies System.Drawing

$Targets = @(
  @{ id = "kaido_ally";   nativeH = 64; k = 22; ty = 0.0 },
  @{ id = "sabo";         nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "ryuma";        nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "kaya";         nativeH = 54; k = 20; ty = 0.0 },
  @{ id = "kalifa_enemy"; nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "jabra";        nativeH = 62; k = 22; ty = 0.0 },
  @{ id = "kumadori";     nativeH = 62; k = 22; ty = 0.0 },
  @{ id = "absalom";      nativeH = 62; k = 22; ty = 0.0 },
  @{ id = "bartolomeo";   nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "cavendish";    nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "caesar";       nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "fujitora";     nativeH = 62; k = 22; ty = 0.0 },
  @{ id = "killer";       nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "gedatsu";      nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "ohm";          nativeH = 58; k = 22; ty = 0.0 },
  @{ id = "satori";       nativeH = 60; k = 22; ty = 0.0 },
  @{ id = "shura";        nativeH = 58; k = 22; ty = 0.0 }
)

foreach ($t in $Targets) {
  $p = Join-Path $OutDir "$($t.id).png"
  if (-not (Test-Path $p)) {
    Write-Output "SKIP_MISSING $($t.id)"
    continue
  }
  $res = [DsPixelizer]::PixelizeFile($p, $t.id, $OutDir, $t.nativeH, $t.k, $t.ty)
  $sz = (Get-Item $p).Length
  Write-Output "$($t.id): $res ($sz bytes)"
}
