param(
  [string]$OutDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites",
  [string]$CacheDir = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\scratch\jus_raw",
  [string]$ContactSheetPath = "C:\Users\tiago\.gemini\antigravity\brain\0bd39174-2668-46e7-886c-8343552f0b1a\scratch\jus_contact_sheet.png"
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

public class JusExtractor {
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

      // Detect background color by sampling outer perimeter & sparse interior points of scan strip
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
          if (!bgTransparent && Math.Abs(r - bgR) <= 4 && Math.Abs(g - bgG) <= 4 && Math.Abs(b - bgB) <= 4) continue;
          fg[y * scanW + x] = true;
        }
      }

      // 8-connected components with 2px dilation gap tolerance so separated parts (hat/sword tips) stay attached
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

          // Skip small UI labels ("Stand", "Walk", etc.), wide text banners, and rectangular top-left mugshot boxes
          if (w < 16 || h < 22 || c.Count < 140) continue;
          if (h < 28 && w > 85) continue; // wide word banner
          if (c.MinX < 260 && c.MinY < 220 && w >= 62 && fill > 0.68) continue; // solid mugshot frames/banners
          if (c.MinX < minStartX || c.MinY < minStartY) continue;
          if (maxStartY > 0 && c.MaxY > maxStartY) continue;

          comps.Add(c);
        }
      }

      if (comps.Count == 0) {
        return "FAIL_NO_COMPS";
      }

      // Sort by top-to-bottom row band (70px height bucket), then left-to-right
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
            bool isBgPix = a < 128 || (!bgTransparent && Math.Abs(r - bgR) <= 4 && Math.Abs(g - bgG) <= 4 && Math.Abs(b - bgB) <= 4);
            if (isBgPix) {
              outBuf[dOff] = 0; outBuf[dOff + 1] = 0; outBuf[dOff + 2] = 0; outBuf[dOff + 3] = 0;
            } else {
              outBuf[dOff] = b; outBuf[dOff + 1] = g; outBuf[dOff + 2] = r; outBuf[dOff + 3] = 255;
            }
          }
        }
        Marshal.Copy(outBuf, 0, cData.Scan0, outBuf.Length);
        cut.UnlockBits(cData);

        // Upscale pixel art cleanly with NearestNeighbor so crisp JUS pixels stay sharp
        int targetW, targetH;
        if (ch < 95) {
          int intScale = Math.Max(2, Math.Min(4, (int)Math.Round(160.0 / ch)));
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

        // Square bust thumb (128x128) centered on upper 58%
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
    int cols = 8;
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
  # Jump Ultimate Stars (game/2) + crisp standing Gigant Battle Replacements
  @{ id = "luffy";          fid = 5 },
  @{ id = "zoro";           fid = 1016 },
  @{ id = "sanji";          fid = 1018 },
  @{ id = "nami";           fid = 1017 },
  @{ id = "usopp";          fid = 12113 },
  @{ id = "chopper";        fid = 1021; minX = 56; minY = 45; maxY = 105 },
  @{ id = "nico_robin";     fid = 1019 },
  @{ id = "franky";         fid = 12153 },

  # Gigant Battle 1 & 2 (DS)
  @{ id = "brook";          fid = 12359 },
  @{ id = "jinbe";          fid = 12117 },
  @{ id = "vivi";           fid = 14507 },
  @{ id = "coby";           fid = 14568 },
  @{ id = "helmeppo_ally";  fid = 12115; minX = 290; minY = 0; maxY = 115 },
  @{ id = "gaimon";         fid = 12150 },
  @{ id = "smoker_ally";    fid = 12108 },
  @{ id = "tashigi";        fid = 12109 },
  @{ id = "arlong_ally";    fid = 12051 },
  @{ id = "buggy_ally";     fid = 12665; minX = 560; minY = 0; maxY = 125 },
  @{ id = "bon_clay";       fid = 12202; minY = 105; maxY = 195 },
  @{ id = "perona_ally";    fid = 12064 },
  @{ id = "enel_ally";      fid = 12054 },
  @{ id = "lucci_ally";     fid = 12061 },
  @{ id = "kid_ally";       fid = 12059 },
  @{ id = "ace";            fid = 12602 },
  @{ id = "law";            fid = 12110 },
  @{ id = "hancock";        fid = 12152; minX = 590; minY = 0; maxY = 155 },
  @{ id = "marco";          fid = 12062 },
  @{ id = "crocodile_ally"; fid = 12235 },
  @{ id = "doflamingo";     fid = 12052 },
  @{ id = "moria_ally";     fid = 12063 },
  @{ id = "rayleigh";       fid = 12065 },
  @{ id = "roger";          fid = 12604 },
  @{ id = "whitebeard";     fid = 12234 },
  @{ id = "garp";           fid = 12056 },
  @{ id = "shanks";         fid = 14509 },
  @{ id = "mihawk";         fid = 12780 },
  @{ id = "aokiji_ally";    fid = 12457 },
  @{ id = "kizaru_ally";    fid = 9445 },
  @{ id = "akainu_ally";    fid = 12761 },
  @{ id = "don_krieg";      fid = 12287 },
  @{ id = "kuro";           fid = 12060 },
  @{ id = "hatchan";        fid = 12204 },
  @{ id = "mr3";            fid = 12103 },
  @{ id = "wapol";          fid = 12067; minX = 0; maxY = 110 },
  @{ id = "kaku_cp9";       fid = 12058 },

  # Great Pirate Colosseum (3DS)
  @{ id = "sabo";           fid = 21103 },
  @{ id = "bartolomeo";     fid = 21029 },
  @{ id = "kaido_ally";     fid = 21137 },
  @{ id = "alvida_smooth";  fid = 21055 },
  @{ id = "ohm";            fid = 21052 },
  @{ id = "satori";         fid = 21126 },
  @{ id = "shura";          fid = 21127 },
  @{ id = "gedatsu";        fid = 21036 }
)

$extractedIds = @()
foreach ($item in $Manifest) {
  $id = $item.id
  $fid = $item.fid
  $pick = if ($null -ne $item.pick) { [int]$item.pick } else { 0 }
  $minX = if ($null -ne $item.minX) { [int]$item.minX } else { 0 }
  $minY = if ($null -ne $item.minY) { [int]$item.minY } else { 0 }
  $maxY = if ($null -ne $item.maxY) { [int]$item.maxY } else { 0 }

  $rawPath = Join-Path $CacheDir "$id`_$fid.png"
  if (!(Test-Path $rawPath)) {
    try {
      $page = Invoke-WebRequest -Uri "https://spritedatabase.net/file/$fid" -UseBasicParsing -TimeoutSec 12
      $m = [regex]::Match($page.Content, 'files/(?:ds|3ds)/\d+/[^''"\s<>]+\.(?:png|gif)', 'IgnoreCase')
      if ($m.Success) {
        $imgUrl = "https://spritedatabase.net/" + $m.Value
        Invoke-WebRequest -Uri $imgUrl -OutFile $rawPath -UseBasicParsing -TimeoutSec 20
      } else {
        Write-Host "NO_IMG_URL $id ($fid)"
        continue
      }
    } catch {
      Write-Host "DOWNLOAD_FAIL $id ($fid): $($_.Exception.Message)"
      continue
    }
  }

  $res = [JusExtractor]::ExtractIdleSprite($rawPath, $id, $OutDir, $pick, $minX, $minY, $maxY)
  Write-Host "${id}: $res"
  if ($res.StartsWith("OK")) {
    $extractedIds += $id
  }
}

[JusExtractor]::BuildContactSheet($OutDir, $extractedIds, $ContactSheetPath)
Write-Host "DONE_COUNT=$($extractedIds.Count)/$($Manifest.Count) SHEET=$ContactSheetPath"
