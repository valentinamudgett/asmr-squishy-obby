# Dev tool: copies the photo faces out of the user's reference screenshots into public/faces.
# Each close-up is cropped inside its black border, upscaled in two smooth passes and lightly
# sharpened. The skin itself is made transparent later, when the game loads the picture
# (cutOutSkin in src/faces.js).
Add-Type -AssemblyName System.Drawing
$src = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class FacePhotoMaker {
  static byte[] Read(Bitmap bmp, out int stride) {
    var data = bmp.LockBits(new Rectangle(0, 0, bmp.Width, bmp.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    stride = data.Stride;
    var bytes = new byte[stride * bmp.Height];
    Marshal.Copy(data.Scan0, bytes, 0, bytes.Length);
    bmp.UnlockBits(data);
    return bytes;
  }

  static void Write(Bitmap bmp, byte[] bytes) {
    var data = bmp.LockBits(new Rectangle(0, 0, bmp.Width, bmp.Height), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
    Marshal.Copy(bytes, 0, data.Scan0, bytes.Length);
    bmp.UnlockBits(data);
  }

  static Bitmap Scale(Bitmap from, int w, int h) {
    var to = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(to)) {
      g.InterpolationMode = InterpolationMode.HighQualityBicubic;
      g.PixelOffsetMode = PixelOffsetMode.HighQuality;
      g.CompositingQuality = CompositingQuality.HighQuality;
      using (var wrap = new ImageAttributes()) {
        wrap.SetWrapMode(WrapMode.TileFlipXY);
        g.DrawImage(from, new Rectangle(0, 0, w, h), 0, 0, from.Width, from.Height, GraphicsUnit.Pixel, wrap);
      }
    }
    return to;
  }

  /// Crops a fixed box (inside a photo's black border) and writes it upscaled and lightly sharpened.
  public static string Box(string path, int x, int y, int w, int h, string dest, int scale) {
    using (var raw = new Bitmap(path))
    using (var small = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
      using (var g = Graphics.FromImage(small)) g.DrawImage(raw, new Rectangle(0, 0, w, h), x, y, w, h, GraphicsUnit.Pixel);
      int half = (int)Math.Round(Math.Sqrt(scale));
      using (var mid = Scale(small, w * half, h * half))
      using (var big = Scale(mid, w * scale, h * scale)) {
        Sharpen(big, 0.6);
        big.Save(dest, ImageFormat.Png);
      }
    }
    return String.Format("{0}: {1}x{2} at ({3},{4})", dest, w, h, x, y);
  }

  /// Unsharp mask with a small 3x3 blur.
  static void Sharpen(Bitmap bmp, double amount) {
    int stride;
    var px = Read(bmp, out stride);
    var outp = (byte[])px.Clone();
    int w = bmp.Width, h = bmp.Height;
    for (int y = 1; y < h - 1; y++)
      for (int x = 1; x < w - 1; x++)
        for (int c = 0; c < 3; c++) {
          int p = y * stride + x * 4 + c;
          double sum = 0;
          for (int dy = -1; dy <= 1; dy++)
            for (int dx = -1; dx <= 1; dx++) sum += px[p + dy * stride + dx * 4];
          double v = px[p] + (px[p] - sum / 9) * amount;
          outp[p] = (byte)Math.Max(0, Math.Min(255, v));
        }
    Write(bmp, outp);
  }
}
"@
Add-Type -TypeDefinition $src -ReferencedAssemblies System.Drawing
$repo = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $repo "public\faces"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$assets = "C:\Users\jmmse\.cursor\projects\c-Dev-asmr-squishy-obby\assets"
# The faces from the small grid screenshot are redrawn instead (scripts/draw-faces.ps1): upscaled, they melted.
Copy-Item (Join-Path $assets "Screenshot_2026-11-28_102829-3ab1874b-d767-485c-854a-dc1e6b03fe85.png") (Join-Path $dir "starry.png") -Force
Copy-Item (Join-Path $assets "Screenshot_2026-11-28_113003-6cb0556a-1f9e-4f76-8c01-9b9ff2e2d777.png") (Join-Path $dir "glam.png") -Force
# The row of five close-ups: face id, then the box inside each photo's black border, centered
# between the eyes. The first (glam) is already in at a higher resolution, so it is skipped.
$closeups = Join-Path $assets "Screenshot_2026-11-28_201142-eb3a244e-bb18-4d4e-af77-1e158971ce3c.png"
$boxes = @(
  @("winkblush", 127, 19, 76, 80),
  @("lashy", 234, 31, 86, 68),
  @("cocoa", 341, 19, 86, 80),
  @("honey", 448, 19, 82, 80)
)
foreach ($box in $boxes) {
  [FacePhotoMaker]::Box($closeups, $box[1], $box[2], $box[3], $box[4], (Join-Path $dir "$($box[0]).png"), 5)
}
