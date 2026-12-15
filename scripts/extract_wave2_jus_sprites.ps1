param(
  [string]$OutDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites",
  [string]$CacheDir = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\scratch\jus_raw_wave2",
  [string]$ContactSheetPath = "C:\Users\tiago\.gemini\antigravity\brain\11cb10af-a3c2-4c91-8974-567b65265ff3\scratch\jus_wave2_contact.png"
)

Add-Type -AssemblyName System.Drawing

$CSharpExtractor = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class Wave2JusExtractor {
  private struct Comp {
    public int MinX, MinY, MaxX, MaxY, Count;
  }

  public static string ExtractIdleSprite(string sheetPath, string id, string outDir, int pickIndex, int minStartX, int minStartY, int maxStartY) {
    Directory.CreateDirectory(outDir);
    string thumbsDir = Path.Combine(outDir, "thumbs");
    Directory.CreateDirectory(thumbsDir);

    using (Bitmap src = new Bitmap(sheetPath)) {
      int scanW = Math.Min(src.Width, 1300);
      int scanH = Math.Min(src.Height, 620);

      BitmapData sData = src.LockBits(new Rectangle(0, 0, scanW, scanH), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      int stride = sData.Stride;
      byte[] buf = new byte[stride * scanH];
      Marshal.Copy(sData.Scan0, buf, 0, buf.Length);
      src.UnlockBits(sData);

      Dictionary<int, int> colorHist = new Dictionary<int, int>();
      for (int y = 0; y < scanH; y += 2) {
        for (int x = 0; x < scanW; x += 4) {
          if (y > 6 && y < scanH - 6 && x > 6 && x < scanW - 6 && ((x + y) % 16 != 0)) continue;
          int off = y * stride + x * 4;
          if (buf[off + 3] < 64) {
            colorHist[-1] = colorHist.ContainsKey(-1) ? colorHist[-1] + 1 : 1;
          } else {
            int key = (buf[off + 2] << 16) | (buf[off + 1] << 8) | buf[off];
            colorHist[key] = colorHist.ContainsKey(key) ? colorHist[key] + 1 : 1;
          }
        }
      }

      int bgKey = -1;
      int bestFreq = -1;
      foreach (var kv in colorHist) {
        if (kv.Value > bestFreq) {
          bestFreq = kv.Value;
          bgKey = kv.Key;
        }
      }
      bool bgTransparent = (bgKey == -1);
      byte bgR = bgTransparent ? (byte)0 : (byte)((bgKey >> 16) & 0xff);
      byte bgG = bgTransparent ? (byte)0 : (byte)((bgKey >> 8) & 0xff);
      byte bgB = bgTransparent ? (byte)0 : (byte)(bgKey & 0xff);

      bool[] fg = new bool[scanW * scanH];
      for (int y = 0; y < scanH; y++) {
        for (int x = 0; x < scanW; x++) {
          int off = y * stride + x * 4;
          byte b = buf[off], g = buf[off + 1], r = buf[off + 2], a = buf[off + 3];
          if (a < 128) continue;
          if (!bgTransparent && Math.Abs(r - bgR) <= 5 && Math.Abs(g - bgG) <= 5 && Math.Abs(b - bgB) <= 5) continue;
          fg[y * scanW + x] = true;
        }
      }

      bool[] visited = new bool[scanW * scanH];
      List<Comp> comps = new List<Comp>();
      int[] q = new int[scanW * scanH];

      for (int y = 0; y < scanH; y++) {
        for (int x = 0; x < scanW; x++) {
          int start = y * scanW + x;
          if (!fg[start] || visited[start]) continue;

          int head = 0, tail = 0;
          visited[start] = true;
          q[tail++] = start;

          Comp c = new Comp { MinX = x, MinY = y, MaxX = x, MaxY = y, Count = 0 };
          while (head < tail) {
            int cur = q[head++];
            int cx = cur % scanW;
            int cy = cur / scanW;
            c.Count++;
            if (cx < c.MinX) c.MinX = cx;
            if (cx > c.MaxX) c.MaxX = cx;
            if (cy < c.MinY) c.MinY = cy;
            if (cy > c.MaxY) c.MaxY = cy;

            for (int dy = -2; dy <= 2; dy++) {
              int ny = cy + dy;
              if (ny < 0 || ny >= scanH) continue;
              for (int dx = -2; dx <= 2; dx++) {
                int nx = cx + dx;
                if (nx < 0 || nx >= scanW) continue;
                int ni = ny * scanW + nx;
                if (fg[ni] && !visited[ni]) {
                  visited[ni] = true;
                  q[tail++] = ni;
                }
              }
            }
          }

          int w = c.MaxX - c.MinX + 1;
          int h = c.MaxY - c.MinY + 1;
          double fill = (double)c.Count / (w * h);

          if (w < 16 || h < 22 || c.Count < 140) continue;
          if (h < 28 && w > 85) continue;
          if (c.MinX < 260 && c.MinY < 220 && w >= 62 && fill > 0.68) continue;
          if (c.MinX < minStartX || c.MinY < minStartY) continue;
          if (maxStartY > 0 && c.MaxY > maxStartY) continue;

          comps.Add(c);
        }
      }

      if (comps.Count == 0) {
        return "FAIL_NO_COMPS";
      }

      comps.Sort((a, b) => {
        int rowA = a.MinY / 65;
        int rowB = b.MinY / 65;
        if (rowA != rowB) return rowA.CompareTo(rowB);
        return a.MinX.CompareTo(b.MinX);
      });

      int idx = Math.Min(comps.Count - 1, Math.Max(0, pickIndex));
      Comp chosen = comps[idx];

      int cw = chosen.MaxX - chosen.MinX + 1;
      int ch = chosen.MaxY - chosen.MinY + 1;

      using (Bitmap cut = new Bitmap(cw, ch, PixelFormat.Format32bppArgb)) {
        BitmapData cData = cut.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        byte[] outBuf = new byte[cData.Stride * ch];

        for (int yy = 0; yy < ch; yy++) {
          for (int xx = 0; xx < cw; xx++) {
            int sx = chosen.MinX + xx;
            int sy = chosen.MinY + yy;
            int sOff = sy * stride + sx * 4;
            int dOff = yy * cData.Stride + xx * 4;
            byte b = buf[sOff], g = buf[sOff + 1], r = buf[sOff + 2], a = buf[sOff + 3];
            bool isBgPix = a < 128 || (!bgTransparent && Math.Abs(r - bgR) <= 5 && Math.Abs(g - bgG) <= 5 && Math.Abs(b - bgB) <= 5);
            if (isBgPix) {
              outBuf[dOff] = 0; outBuf[dOff + 1] = 0; outBuf[dOff + 2] = 0; outBuf[dOff + 3] = 0;
            } else {
              outBuf[dOff] = b; outBuf[dOff + 1] = g; outBuf[dOff + 2] = r; outBuf[dOff + 3] = 255;
            }
          }
        }
        Marshal.Copy(outBuf, 0, cData.Scan0, outBuf.Length);
        cut.UnlockBits(cData);

        int targetW, targetH;
        if (ch < 95) {
          int intScale = Math.Max(2, Math.Min(3, (int)Math.Round(160.0 / ch)));
          targetW = cw * intScale;
          targetH = ch * intScale;
        } else {
          targetH = 180;
          targetW = Math.Max(48, (int)Math.Round(targetH * ((double)cw / ch)));
        }

        using (Bitmap finalFull = new Bitmap(targetW, targetH, PixelFormat.Format32bppArgb)) {
          using (Graphics gfxFull = Graphics.FromImage(finalFull)) {
            gfxFull.InterpolationMode = ch < 95 ? InterpolationMode.NearestNeighbor : InterpolationMode.HighQualityBicubic;
            gfxFull.PixelOffsetMode = PixelOffsetMode.Half;
            gfxFull.Clear(Color.Transparent);
            gfxFull.DrawImage(cut, new Rectangle(0, 0, targetW, targetH), new Rectangle(0, 0, cw, ch), GraphicsUnit.Pixel);
          }
          finalFull.Save(Path.Combine(outDir, id + ".png"), ImageFormat.Png);
        }

        int bustSize = Math.Max(20, (int)Math.Round(Math.Min(cw * 0.94, ch * 0.56)));
        int bx = Math.Max(0, (cw - bustSize) / 2);
        int by = 0;
        using (Bitmap finalThumb = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
          using (Graphics gfxThumb = Graphics.FromImage(finalThumb)) {
            gfxThumb.InterpolationMode = ch < 95 ? InterpolationMode.NearestNeighbor : InterpolationMode.HighQualityBicubic;
            gfxThumb.PixelOffsetMode = PixelOffsetMode.Half;
            gfxThumb.Clear(Color.Transparent);
            gfxThumb.DrawImage(cut, new Rectangle(0, 0, 128, 128), new Rectangle(bx, by, Math.Min(bustSize, cw - bx), Math.Min(bustSize, ch - by)), GraphicsUnit.Pixel);
          }
          finalThumb.Save(Path.Combine(thumbsDir, id + ".png"), ImageFormat.Png);
        }

        return string.Format("OK {0}x{1} -> {2}x{3} (comps={4})", cw, ch, targetW, targetH, comps.Count);
      }
    }
  }

  public static void BuildContactSheet(string outDir, string[] ids, string sheetOutPath) {
    if (ids == null || ids.Length == 0) return;
    int cols = 6;
    int rows = (int)Math.Ceiling(ids.Length / (double)cols);
    int cellW = 140;
    int cellH = 160;
    using (Bitmap canvas = new Bitmap(cols * cellW, rows * cellH, PixelFormat.Format32bppArgb)) {
      using (Graphics g = Graphics.FromImage(canvas)) {
        g.Clear(Color.FromArgb(16, 28, 44));
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        Font font = new Font("Consolas", 9f, FontStyle.Bold);
        Brush txtBrush = new SolidBrush(Color.FromArgb(245, 224, 150));
        Pen borderPen = new Pen(Color.FromArgb(55, 80, 115));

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
              double s = Math.Min((cellW - 16.0) / sp.Width, (cellH - 30.0) / sp.Height);
              int dw = Math.Max(1, (int)Math.Round(sp.Width * s));
              int dh = Math.Max(1, (int)Math.Round(sp.Height * s));
              int dx = x + (cellW - dw) / 2;
              int dy = y + cellH - 22 - dh;
              g.DrawImage(sp, dx, dy, dw, dh);
            }
          }
          g.DrawString(id, font, txtBrush, x + 4, y + cellH - 18);
        }
      }
      canvas.Save(sheetOutPath, ImageFormat.Png);
    }
  }
}
"@

Add-Type -TypeDefinition $CSharpExtractor -ReferencedAssemblies System.Drawing
New-Item -ItemType Directory -Force -Path $CacheDir | Out-Null

$Manifest = @(
  @{ id = "kureha";     fid = 14626; minX = 270; minY = 0; maxY = 120 },
  @{ id = "bepo";       fid = 14453; altFid = 21124 },
  @{ id = "blackbeard"; fid = 12635; altFid = 21100 },
  @{ id = "kuma";       fid = 12379; altFid = 21113 },
  @{ id = "ivankov";    fid = 12141; altFid = 21105 },
  @{ id = "magellan";   fid = 12485; altFid = 21143 },
  @{ id = "doc_q";      fid = 12147; altFid = 21090 },
  @{ id = "mansherry";  fid = 21123 },
  @{ id = "sengoku";    fid = 14629; altFid = 12066 },
  @{ id = "fujitora";   fid = 21101 },
  @{ id = "dragon";     fid = 12098; altFid = 21091 },
  @{ id = "caesar";     fid = 21059 },
  @{ id = "cavendish";  fid = 21162 },
  @{ id = "jozu";       fid = 14452; altFid = 12101 },
  @{ id = "killer";     fid = 21141 },
  @{ id = "hody";       fid = 14847; altFid = 21109 }
)

function Try-DownloadSheet($id, $fid, $cacheDir) {
  $rawPath = Join-Path $cacheDir "$id`_$fid.png"
  if (Test-Path $rawPath) { return $rawPath }
  try {
    $page = Invoke-WebRequest -Uri "https://spritedatabase.net/file/$fid" -UseBasicParsing -TimeoutSec 12
    $m = [regex]::Match($page.Content, 'files/(?:ds|3ds)/\d+/[^''"\s<>]+\.(?:png|gif)', 'IgnoreCase')
    if ($m.Success) {
      $imgUrl = "https://spritedatabase.net/" + $m.Value
      Invoke-WebRequest -Uri $imgUrl -OutFile $rawPath -UseBasicParsing -TimeoutSec 20
      return $rawPath
    }
  } catch {
    Write-Host "DOWNLOAD_FAIL $id ($fid): $($_.Exception.Message)"
  }
  return $null
}

$extractedIds = @()
foreach ($item in $Manifest) {
  $id = $item.id
  $fids = @($item.fid)
  if ($item.altFid) { $fids += $item.altFid }

  $pick = if ($null -ne $item.pick) { [int]$item.pick } else { 0 }
  $minX = if ($null -ne $item.minX) { [int]$item.minX } else { 0 }
  $minY = if ($null -ne $item.minY) { [int]$item.minY } else { 0 }
  $maxY = if ($null -ne $item.maxY) { [int]$item.maxY } else { 0 }

  $done = $false
  foreach ($fid in $fids) {
    $rawPath = Try-DownloadSheet $id $fid $CacheDir
    if ($rawPath -and (Test-Path $rawPath)) {
      $res = [Wave2JusExtractor]::ExtractIdleSprite($rawPath, $id, $OutDir, $pick, $minX, $minY, $maxY)
      Write-Host "${id} (fid=$fid): $res"
      if ($res.StartsWith("OK")) {
        $extractedIds += $id
        $done = $true
        break
      }
    }
  }
  if (-not $done) {
    Write-Host "FAILED_ALL $id"
  }
}

[Wave2JusExtractor]::BuildContactSheet($OutDir, $extractedIds, $ContactSheetPath)
Write-Host "DONE_COUNT=$($extractedIds.Count)/$($Manifest.Count) SHEET=$ContactSheetPath"
