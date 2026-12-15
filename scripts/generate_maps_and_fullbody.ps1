param(
  [string]$SpriteDir = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\sprites",
  [string]$PixelDir  = "C:\Users\tiago\.gemini\antigravity\scratch\grand-line-rogue\assets\pixel"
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

public class PixelArtFactory {
  private static Bitmap UpscaleNN(Bitmap src, int scale) {
    int w = src.Width * scale, h = src.Height * scale;
    Bitmap dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (Graphics g = Graphics.FromImage(dst)) {
      g.InterpolationMode = InterpolationMode.NearestNeighbor;
      g.PixelOffsetMode = PixelOffsetMode.Half;
      g.Clear(Color.Transparent);
      g.DrawImage(src, new Rectangle(0, 0, w, h), new Rectangle(0, 0, src.Width, src.Height), GraphicsUnit.Pixel);
    }
    return dst;
  }

  public static void GenerateFullbodySprite(string spriteDir) {
    // 26x58 authentic Gigant Battle scale sprite for Marine Lt. Fullbody (facing right)
    string[] rows = new string[] {
      "..........................",
      "..........................",
      "..........oooooo..........",
      ".........oPPPPPPo.........",
      "........oPPpPPppPo........",
      "........oPpSSSSpPo........",
      ".......oPpSSkSSkSo........",
      ".......oPoSSSSSSSo........",
      "........ooSSmmmSSo........",
      ".........oSSSSSSo.........",
      "..........oSSSSo..........",
      "........oooBssBooo........",
      ".......oWWWWWWWWWWo.......",
      "......oWwiBWWWWBwiWo......",
      "......oWwiWWWWWWwiWo......",
      ".....oWWwWWWWWWWWwWWo.....",
      ".....oWWwWWkWWkWWwWWo.....",
      "....oWWoWWWWWWWWWWoWWo....",
      "....oSSoWwiWWWWwiWoSSo....",
      "...oGGGGWWWWWWWWWWoSSo....",
      "...oGyyGWWWWWWWWWWoGGo....",
      "...oooooWwiWWWWwiWoGyo....",
      ".......oWWkWWWWkWWoooo....",
      ".......oWWWWWWWWWWo.......",
      ".......oWwiWWWWwiWo.......",
      ".......oWWWWWWWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWwiWoWwiWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oWWWWooWWWWo.......",
      ".......oDDDDooDDDDo.......",
      ".......oDDDDDoDDDDDo......",
      ".......oDDDDDoDDDDDo......",
      ".......ooooooo.oooooo.....",
      ".........................."
    };

    int H = rows.Length;
    int W = rows[0].Length;
    Dictionary<char, Color> pal = new Dictionary<char, Color>();
    pal['.'] = Color.Transparent;
    pal['o'] = Color.FromArgb(255, 14, 16, 24);
    pal['P'] = Color.FromArgb(255, 244, 114, 182); // Pink hair
    pal['p'] = Color.FromArgb(255, 190, 24, 93);   // Hair shade
    pal['S'] = Color.FromArgb(255, 224, 166, 120); // Tan skin
    pal['s'] = Color.FromArgb(255, 184, 126, 86);  // Skin shadow
    pal['k'] = Color.FromArgb(255, 18, 24, 38);    // Eyes/buttons
    pal['m'] = Color.FromArgb(255, 148, 88, 66);   // Mouth/brow shade
    pal['B'] = Color.FromArgb(255, 96, 165, 250);  // Light blue shirt collar
    pal['W'] = Color.FromArgb(255, 241, 245, 249); // White suit
    pal['w'] = Color.FromArgb(255, 203, 213, 225); // Suit shadow
    pal['i'] = Color.FromArgb(255, 100, 116, 139); // Pinstripe line
    pal['G'] = Color.FromArgb(255, 234, 179, 8);   // Gold knuckles
    pal['y'] = Color.FromArgb(255, 254, 240, 138); // Knuckle shine
    pal['D'] = Color.FromArgb(255, 30, 41, 59);    // Dress shoes

    using (Bitmap raw = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      for (int y = 0; y < H; y++) {
        string r = rows[y];
        for (int x = 0; x < W; x++) {
          raw.SetPixel(x, y, pal.ContainsKey(r[x]) ? pal[r[x]] : Color.Transparent);
        }
      }

      // Trim tight
      int minX = W, maxX = -1, minY = H, maxY = -1;
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
        if (raw.GetPixel(x, y).A > 0) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
      int tw = maxX - minX + 1, th = maxY - minY + 1;
      using (Bitmap trimmed = new Bitmap(tw, th, PixelFormat.Format32bppArgb)) {
        using (Graphics g = Graphics.FromImage(trimmed)) {
          g.InterpolationMode = InterpolationMode.NearestNeighbor;
          g.DrawImage(raw, new Rectangle(0, 0, tw, th), new Rectangle(minX, minY, tw, th), GraphicsUnit.Pixel);
        }
        using (Bitmap up = UpscaleNN(trimmed, 3)) {
          up.Save(Path.Combine(spriteDir, "fullbody_ally.png"), ImageFormat.Png);
        }
        int bustSize = Math.Min(tw, (int)Math.Round(th * 0.56));
        int bx = Math.Max(0, (tw - bustSize) / 2);
        using (Bitmap thm = new Bitmap(128, 128, PixelFormat.Format32bppArgb)) {
          using (Graphics gt = Graphics.FromImage(thm)) {
            gt.InterpolationMode = InterpolationMode.NearestNeighbor;
            gt.PixelOffsetMode = PixelOffsetMode.Half;
            gt.Clear(Color.Transparent);
            gt.DrawImage(trimmed, new Rectangle(0, 0, 128, 128), new Rectangle(bx, 0, bustSize, bustSize), GraphicsUnit.Pixel);
          }
          thm.Save(Path.Combine(spriteDir, "thumbs", "fullbody_ally.png"), ImageFormat.Png);
        }
      }
    }
  }

  private static int Hash(int x, int y, int seed) {
    int n = x * 374761393 + y * 668265263 + seed * 1442695041;
    n = (n ^ (n >> 13)) * 1274126177;
    return (n ^ (n >> 16)) & 0x7fffffff;
  }

  private static void SetPix(Bitmap b, int x, int y, Color c) {
    if (x >= 0 && x < b.Width && y >= 0 && y < b.Height) b.SetPixel(x, y, c);
  }

  private static void FillEllipsePix(Bitmap b, double cx, double cy, double rx, double ry, Color fill, Color border, int borderW, int seed, Color altFill) {
    int x0 = (int)Math.Floor(cx - rx - borderW);
    int x1 = (int)Math.Ceiling(cx + rx + borderW);
    int y0 = (int)Math.Floor(cy - ry - borderW);
    int y1 = (int)Math.Ceiling(cy + ry + borderW);
    for (int y = y0; y <= y1; y++) {
      for (int x = x0; x <= x1; x++) {
        double dx = (x - cx) / rx, dy = (y - cy) / ry;
        double d = dx * dx + dy * dy;
        double edgeNoise = ((Hash(x / 2, y / 2, seed) % 100) / 100.0 - 0.5) * 0.08;
        if (d + edgeNoise <= 1.0) {
          Color c = ((Hash(x, y, seed + 9) % 7 == 0) && altFill.A > 0) ? altFill : fill;
          if (d + edgeNoise > 0.87 && border.A > 0) c = border;
          SetPix(b, x, y, c);
        }
      }
    }
  }

  private static void FillRectPix(Bitmap b, int x, int y, int w, int h, Color c, Color border) {
    for (int yy = y; yy < y + h; yy++) {
      for (int xx = x; xx < x + w; xx++) {
        bool isB = border.A > 0 && (xx == x || xx == x + w - 1 || yy == y || yy == y + h - 1);
        SetPix(b, xx, yy, isB ? border : c);
      }
    }
  }

  private static void DrawHousePix(Bitmap b, int x, int y, int w, int h, Color wall, Color roof, Color outline, Color win) {
    FillRectPix(b, x, y + 4, w, h - 4, wall, outline);
    for (int ry = 0; ry < 5; ry++) {
      int inset = (4 - ry) / 2;
      FillRectPix(b, x - 1 + inset, y + ry, w + 2 - inset * 2, 1, roof, outline);
    }
    SetPix(b, x - 1, y + 4, outline); SetPix(b, x + w, y + 4, outline);
    if (w >= 7 && h >= 10) {
      SetPix(b, x + 2, y + 6, win);
      SetPix(b, x + w - 3, y + 6, win);
      SetPix(b, x + w / 2, y + h - 3, outline);
      SetPix(b, x + w / 2, y + h - 2, outline);
    }
  }

  private static void DrawPathPix(Bitmap b, int[] ptsX, int[] ptsY, int radius, Color c1, Color c2) {
    for (int i = 0; i < ptsX.Length - 1; i++) {
      int steps = 40;
      for (int s = 0; s <= steps; s++) {
        double t = s / (double)steps;
        int px = (int)Math.Round(ptsX[i] + (ptsX[i + 1] - ptsX[i]) * t);
        int py = (int)Math.Round(ptsY[i] + (ptsY[i + 1] - ptsY[i]) * t);
        for (int dy = -radius; dy <= radius; dy++) {
          for (int dx = -radius; dx <= radius; dx++) {
            if (dx * dx + dy * dy <= radius * radius) {
              Color c = (dx * dx + dy * dy >= (radius - 1) * (radius - 1)) ? c2 : c1;
              SetPix(b, px + dx, py + dy, c);
            }
          }
        }
      }
    }
  }

  private static void PaintOceanSky(Bitmap b, Color skyTop, Color skyBot, Color seaTop, Color seaBot, Color foam, int horizonY, int seed) {
    int W = b.Width, H = b.Height;
    for (int y = 0; y < H; y++) {
      for (int x = 0; x < W; x++) {
        if (y < horizonY) {
          double t = y / (double)horizonY;
          // Dithered sky gradient
          int d = ((x + y) % 2 == 0) ? 1 : -1;
          double dt = Math.Max(0, Math.Min(1, t + d * 0.025));
          Color c = Color.FromArgb(255,
            (int)(skyTop.R + (skyBot.R - skyTop.R) * dt),
            (int)(skyTop.G + (skyBot.G - skyTop.G) * dt),
            (int)(skyTop.B + (skyBot.B - skyTop.B) * dt));
          b.SetPixel(x, y, c);
        } else {
          double t = (y - horizonY) / (double)(H - horizonY);
          Color c = Color.FromArgb(255,
            (int)(seaTop.R + (seaBot.R - seaTop.R) * t),
            (int)(seaTop.G + (seaBot.G - seaTop.G) * t),
            (int)(seaTop.B + (seaBot.B - seaTop.B) * t));
          if (Hash(x / 4, y / 2, seed) % 29 == 0 && (x % 4 < 3)) c = foam;
          b.SetPixel(x, y, c);
        }
      }
    }
  }

  public static void GenerateAllMaps(string pixelDir) {
    int W = 180, H = 270;

    // 11. JAYA (Skull-shaped tropical island + Mock Town harbor)
    using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      PaintOceanSky(b, Color.FromArgb(56, 134, 214), Color.FromArgb(148, 212, 246), Color.FromArgb(26, 118, 178), Color.FromArgb(14, 72, 122), Color.FromArgb(156, 224, 248), 44, 11);
      // Warm cloud tufts
      FillEllipsePix(b, 38, 22, 18, 6, Color.FromArgb(245, 248, 255), Color.FromArgb(196, 218, 240), 1, 12, Color.Empty);
      FillEllipsePix(b, 142, 18, 20, 6, Color.FromArgb(245, 248, 255), Color.FromArgb(196, 218, 240), 1, 13, Color.Empty);
      // Sandy beach + lush emerald skull-island landmass
      FillEllipsePix(b, 90, 142, 72, 92, Color.FromArgb(228, 198, 132), Color.FromArgb(120, 92, 52), 2, 14, Color.FromArgb(214, 182, 116));
      FillEllipsePix(b, 90, 138, 62, 82, Color.FromArgb(72, 146, 68), Color.FromArgb(46, 98, 44), 2, 15, Color.FromArgb(56, 124, 54));
      // Knock-Up / Gold Bell rocky crater top-right
      FillEllipsePix(b, 108, 92, 22, 18, Color.FromArgb(132, 112, 88), Color.FromArgb(78, 64, 48), 2, 16, Color.FromArgb(110, 92, 72));
      // Mock Town southern harbor & western village
      DrawPathPix(b, new[]{90, 62, 92, 114, 90}, new[]{226, 178, 138, 98, 66}, 4, Color.FromArgb(210, 182, 128), Color.FromArgb(148, 120, 78));
      DrawHousePix(b, 38, 156, 14, 12, Color.FromArgb(236, 218, 182), Color.FromArgb(182, 76, 56), Color.FromArgb(56, 36, 28), Color.FromArgb(250, 210, 110));
      DrawHousePix(b, 56, 164, 14, 12, Color.FromArgb(236, 218, 182), Color.FromArgb(62, 116, 174), Color.FromArgb(56, 36, 28), Color.FromArgb(250, 210, 110));
      DrawHousePix(b, 116, 154, 15, 13, Color.FromArgb(236, 218, 182), Color.FromArgb(182, 76, 56), Color.FromArgb(56, 36, 28), Color.FromArgb(250, 210, 110));
      DrawHousePix(b, 82, 198, 16, 12, Color.FromArgb(228, 206, 168), Color.FromArgb(156, 94, 48), Color.FromArgb(56, 36, 28), Color.FromArgb(250, 210, 110));
      // Docks
      FillRectPix(b, 84, 224, 12, 18, Color.FromArgb(146, 98, 54), Color.FromArgb(66, 40, 22));
      // Golden tree clusters
      for (int i = 0; i < 16; i++) {
        int tx = 40 + (Hash(i, 3, 17) % 100);
        int ty = 78 + (Hash(i, 7, 17) % 105);
        FillEllipsePix(b, tx, ty, 5, 5, Color.FromArgb(44, 122, 48), Color.FromArgb(24, 68, 28), 1, i + 20, Color.FromArgb(88, 168, 66));
      }
      using (Bitmap up = UpscaleNN(b, 4)) up.Save(Path.Combine(pixelDir, "map_jaya.png"), ImageFormat.Png);
    }

    // 12. SKYPIEA (White-white cloud sea + lush Upper Yard + Golden Belfry)
    using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      PaintOceanSky(b, Color.FromArgb(46, 132, 224), Color.FromArgb(164, 222, 252), Color.FromArgb(226, 240, 255), Color.FromArgb(182, 212, 244), Color.FromArgb(255, 255, 255), 42, 21);
      // Giant fluffy White Sea cloud banks
      for (int i = 0; i < 14; i++) {
        int cx = 14 + (i * 15) % 160;
        int cy = 60 + (Hash(i, 2, 22) % 190);
        FillEllipsePix(b, cx, cy, 24, 12, Color.FromArgb(242, 248, 255), Color.FromArgb(172, 198, 228), 1, i + 30, Color.Empty);
      }
      // Upper Yard sacred forest island floating on clouds
      FillEllipsePix(b, 90, 146, 60, 84, Color.FromArgb(82, 168, 86), Color.FromArgb(36, 92, 48), 2, 23, Color.FromArgb(58, 138, 68));
      // Giant Bean Stalk winding up center
      DrawPathPix(b, new[]{90, 68, 110, 76, 94}, new[]{220, 176, 136, 94, 52}, 4, Color.FromArgb(104, 186, 74), Color.FromArgb(44, 102, 34));
      // Golden Shandora Ruins & Belfry at top
      FillRectPix(b, 68, 46, 44, 24, Color.FromArgb(234, 179, 8), Color.FromArgb(120, 72, 12));
      FillRectPix(b, 82, 32, 16, 18, Color.FromArgb(250, 204, 21), Color.FromArgb(120, 72, 12));
      FillEllipsePix(b, 90, 42, 6, 7, Color.FromArgb(254, 240, 138), Color.FromArgb(161, 98, 7), 1, 24, Color.Empty);
      // Angel Island white cloud houses at bottom
      DrawHousePix(b, 50, 206, 16, 12, Color.FromArgb(250, 252, 255), Color.FromArgb(96, 165, 250), Color.FromArgb(64, 108, 164), Color.FromArgb(250, 224, 112));
      DrawHousePix(b, 114, 206, 16, 12, Color.FromArgb(250, 252, 255), Color.FromArgb(96, 165, 250), Color.FromArgb(64, 108, 164), Color.FromArgb(250, 224, 112));
      using (Bitmap up = UpscaleNN(b, 4)) up.Save(Path.Combine(pixelDir, "map_skypiea.png"), ImageFormat.Png);
    }

    // 13. WATER 7 (Terraced Water Metropolis + Concentric Canals + Galley-La + Sea Train)
    using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      PaintOceanSky(b, Color.FromArgb(48, 132, 214), Color.FromArgb(156, 216, 248), Color.FromArgb(28, 136, 196), Color.FromArgb(16, 78, 126), Color.FromArgb(152, 228, 252), 46, 31);
      // Terraced stone crescent fountain metropolis
      FillEllipsePix(b, 90, 152, 74, 86, Color.FromArgb(228, 212, 184), Color.FromArgb(108, 92, 68), 2, 32, Color.FromArgb(212, 196, 168));
      FillEllipsePix(b, 90, 136, 56, 62, Color.FromArgb(236, 222, 196), Color.FromArgb(118, 100, 74), 2, 33, Color.Empty);
      FillEllipsePix(b, 90, 118, 36, 38, Color.FromArgb(242, 232, 208), Color.FromArgb(118, 100, 74), 2, 34, Color.Empty);
      // Concentric canals + Central Grand Canal
      DrawPathPix(b, new[]{28, 90, 152}, new[]{182, 196, 182}, 3, Color.FromArgb(56, 182, 232), Color.FromArgb(26, 122, 174));
      DrawPathPix(b, new[]{44, 90, 136}, new[]{142, 154, 142}, 3, Color.FromArgb(56, 182, 232), Color.FromArgb(26, 122, 174));
      FillRectPix(b, 85, 70, 10, 168, Color.FromArgb(56, 182, 232), Color.FromArgb(26, 122, 174));
      // Crown Fountain & Iceberg Residence at top
      FillRectPix(b, 74, 48, 32, 22, Color.FromArgb(238, 228, 206), Color.FromArgb(72, 58, 42));
      FillRectPix(b, 70, 42, 40, 8, Color.FromArgb(58, 134, 189), Color.FromArgb(28, 66, 98));
      // Venetian buildings + Galley-La docks + Sea Train track
      DrawHousePix(b, 30, 156, 16, 13, Color.FromArgb(238, 218, 188), Color.FromArgb(204, 98, 68), Color.FromArgb(72, 44, 32), Color.FromArgb(186, 230, 253));
      DrawHousePix(b, 50, 164, 16, 13, Color.FromArgb(238, 218, 188), Color.FromArgb(204, 98, 68), Color.FromArgb(72, 44, 32), Color.FromArgb(186, 230, 253));
      DrawHousePix(b, 114, 162, 16, 13, Color.FromArgb(238, 218, 188), Color.FromArgb(58, 124, 178), Color.FromArgb(72, 44, 32), Color.FromArgb(186, 230, 253));
      DrawHousePix(b, 134, 154, 16, 13, Color.FromArgb(238, 218, 188), Color.FromArgb(204, 98, 68), Color.FromArgb(72, 44, 32), Color.FromArgb(186, 230, 253));
      // Galley-La Dock 1 Shipyard
      FillRectPix(b, 126, 198, 32, 18, Color.FromArgb(132, 146, 166), Color.FromArgb(46, 58, 74));
      // Blue Station + Sea Train rails along bottom
      FillRectPix(b, 20, 212, 30, 14, Color.FromArgb(62, 128, 184), Color.FromArgb(26, 58, 92));
      for (int tx = 6; tx < 174; tx += 8) {
        FillRectPix(b, tx, 242, 5, 3, Color.FromArgb(148, 163, 184), Color.FromArgb(51, 65, 85));
      }
      // Stone arched bridges
      FillRectPix(b, 80, 188, 20, 6, Color.FromArgb(228, 212, 184), Color.FromArgb(92, 74, 52));
      FillRectPix(b, 82, 146, 16, 5, Color.FromArgb(228, 212, 184), Color.FromArgb(92, 74, 52));
      using (Bitmap up = UpscaleNN(b, 4)) up.Save(Path.Combine(pixelDir, "map_water_7.png"), ImageFormat.Png);
    }

    // 14. ENIES LOBBY (Endless Daytime Ocean Abyss + Judicial Island + Tower + Gates of Justice)
    using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      PaintOceanSky(b, Color.FromArgb(64, 132, 208), Color.FromArgb(202, 232, 252), Color.FromArgb(24, 98, 156), Color.FromArgb(8, 34, 64), Color.FromArgb(148, 222, 252), 54, 41);
      // Giant Circular Abyssal Hole & Waterfalls
      FillEllipsePix(b, 90, 166, 80, 68, Color.FromArgb(8, 28, 52), Color.FromArgb(142, 220, 252), 2, 42, Color.FromArgb(4, 18, 36));
      // Gates of Justice towering far top
      FillRectPix(b, 52, 22, 76, 36, Color.FromArgb(142, 156, 172), Color.FromArgb(42, 52, 64));
      FillRectPix(b, 78, 34, 24, 24, Color.FromArgb(18, 52, 86), Color.FromArgb(42, 52, 64));
      // Bridge of Hesitation
      FillRectPix(b, 80, 58, 20, 48, Color.FromArgb(172, 184, 198), Color.FromArgb(62, 74, 88));
      // Judicial Island Disc & Courthouse
      FillEllipsePix(b, 90, 146, 58, 44, Color.FromArgb(214, 222, 230), Color.FromArgb(72, 84, 98), 2, 43, Color.FromArgb(196, 206, 216));
      // Tower of Justice
      FillRectPix(b, 68, 88, 44, 30, Color.FromArgb(232, 240, 248), Color.FromArgb(52, 66, 82));
      FillRectPix(b, 64, 82, 52, 8, Color.FromArgb(62, 102, 146), Color.FromArgb(30, 52, 78));
      // Main Courthouse & Plaza
      FillRectPix(b, 54, 130, 72, 26, Color.FromArgb(222, 230, 238), Color.FromArgb(68, 82, 98));
      FillRectPix(b, 50, 124, 80, 8, Color.FromArgb(88, 124, 166), Color.FromArgb(38, 58, 84));
      // Causeway & Sea Train Front Gate
      FillRectPix(b, 76, 178, 28, 62, Color.FromArgb(182, 192, 204), Color.FromArgb(64, 76, 90));
      FillRectPix(b, 64, 226, 52, 18, Color.FromArgb(204, 212, 222), Color.FromArgb(54, 66, 80));
      using (Bitmap up = UpscaleNN(b, 4)) up.Save(Path.Combine(pixelDir, "map_enies_lobby.png"), ImageFormat.Png);
    }

    // 15. THRILLER BARK (Florian Triangle Fog + Full Moon + Monster Ship-Island + Mast Mansion)
    using (Bitmap b = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
      PaintOceanSky(b, Color.FromArgb(18, 14, 38), Color.FromArgb(62, 48, 98), Color.FromArgb(20, 26, 52), Color.FromArgb(10, 14, 28), Color.FromArgb(98, 112, 162), 52, 51);
      // Full Moon
      FillEllipsePix(b, 142, 34, 16, 16, Color.FromArgb(248, 238, 188), Color.FromArgb(212, 198, 142), 1, 52, Color.Empty);
      // Outer Ship-Island Wall & Dark Graveyard
      FillEllipsePix(b, 90, 152, 70, 92, Color.FromArgb(64, 46, 82), Color.FromArgb(24, 16, 34), 2, 53, Color.Empty);
      FillEllipsePix(b, 90, 152, 62, 82, Color.FromArgb(46, 52, 72), Color.FromArgb(22, 24, 38), 2, 54, Color.FromArgb(58, 66, 88));
      // Cobblestone road
      DrawPathPix(b, new[]{90, 82, 96, 90}, new[]{228, 186, 148, 114}, 4, Color.FromArgb(108, 114, 138), Color.FromArgb(62, 66, 84));
      // Central Mast Mansion & Crossbar
      FillRectPix(b, 87, 30, 6, 44, Color.FromArgb(78, 52, 38), Color.FromArgb(26, 16, 12));
      FillRectPix(b, 66, 42, 48, 4, Color.FromArgb(78, 52, 38), Color.FromArgb(26, 16, 12));
      FillRectPix(b, 58, 72, 64, 44, Color.FromArgb(66, 44, 88), Color.FromArgb(24, 14, 34));
      FillRectPix(b, 52, 62, 76, 12, Color.FromArgb(92, 54, 118), Color.FromArgb(24, 14, 34));
      // Glowing Gothic Windows
      FillRectPix(b, 70, 84, 8, 12, Color.FromArgb(250, 184, 62), Color.FromArgb(42, 22, 56));
      FillRectPix(b, 102, 84, 8, 12, Color.FromArgb(250, 184, 62), Color.FromArgb(42, 22, 56));
      FillRectPix(b, 84, 96, 12, 20, Color.FromArgb(30, 16, 42), Color.FromArgb(18, 10, 26));
      // Side Lab & Wonder Garden Towers
      DrawHousePix(b, 34, 114, 22, 20, Color.FromArgb(78, 52, 102), Color.FromArgb(112, 64, 138), Color.FromArgb(24, 14, 34), Color.FromArgb(250, 184, 62));
      DrawHousePix(b, 124, 114, 22, 20, Color.FromArgb(78, 52, 102), Color.FromArgb(112, 64, 138), Color.FromArgb(24, 14, 34), Color.FromArgb(250, 184, 62));
      // Monster Gate Teeth at bottom entrance
      FillRectPix(b, 68, 222, 44, 18, Color.FromArgb(84, 64, 102), Color.FromArgb(24, 14, 34));
      FillRectPix(b, 74, 232, 6, 8, Color.FromArgb(228, 222, 240), Color.FromArgb(36, 24, 48));
      FillRectPix(b, 87, 232, 6, 8, Color.FromArgb(228, 222, 240), Color.FromArgb(36, 24, 48));
      FillRectPix(b, 100, 232, 6, 8, Color.FromArgb(228, 222, 240), Color.FromArgb(36, 24, 48));
      using (Bitmap up = UpscaleNN(b, 4)) up.Save(Path.Combine(pixelDir, "map_thriller_bark.png"), ImageFormat.Png);
    }
  }
}
"@

Add-Type -TypeDefinition $Code -ReferencedAssemblies System.Drawing
[PixelArtFactory]::GenerateFullbodySprite($SpriteDir)
Write-Output "FULLBODY_PIXEL_OK"
[PixelArtFactory]::GenerateAllMaps($PixelDir)
Write-Output "MAPS_11_TO_15_PNG_OK"
