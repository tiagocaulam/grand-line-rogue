param(
    [string]$SourceDir = "",
    [string]$OutputDir = ""
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
if (-not $OutputDir) { $OutputDir = Join-Path $repoRoot "assets\pixel" }
if (-not $SourceDir) { $SourceDir = $OutputDir }

Add-Type -AssemblyName System.Drawing

# Tailored top-crop percentages per arena so the ground horizon sits at y <= 50%..55%
# and all 10 combat foot-anchor slots (y = 61%..90%) land on solid walkable ground.
# Width is cropped symmetrically to preserve the exact 16:9 aspect ratio (1344x756).
$cropMap = [ordered]@{
    "arena_alabasta.jpg"      = 14
    "arena_arlong_park.jpg"   = 10
    "arena_drum_island.jpg"   = 39
    "arena_enies_lobby.jpg"   = 42
    "arena_impel_down.jpg"    = 8
    "arena_jaya.jpg"          = 36
    "arena_little_garden.jpg" = 14
    "arena_loguetown.jpg"     = 8
    "arena_marineford.jpg"    = 6
    "arena_orange_town.jpg"   = 6
    "arena_skypiea.jpg"       = 41
    "arena_thriller_bark.jpg" = 36
    "arena_water_7.jpg"       = 50
    "arena_whisky_peak.jpg"   = 10
}

$targetW = 1344
$targetH = 756
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 90L)

foreach ($name in $cropMap.Keys) {
    $pct = [double]$cropMap[$name]
    $srcPath = Join-Path $SourceDir $name
    $dstPath = Join-Path $OutputDir $name

    if (-not (Test-Path $srcPath)) {
        Write-Warning "Missing source file: $srcPath"
        continue
    }

    # Read bytes into memory so we can safely overwrite dstPath == srcPath
    $bytes = [System.IO.File]::ReadAllBytes($srcPath)
    $ms = New-Object System.IO.MemoryStream(,$bytes)
    $src = [System.Drawing.Image]::FromStream($ms)

    $cropTop = [int][Math]::Round($src.Height * ($pct / 100.0))
    $keptH = $src.Height - $cropTop
    $keptW = [int][Math]::Round($keptH * (16.0 / 9.0))
    if ($keptW -gt $src.Width) { $keptW = $src.Width }
    $cropLeft = [int][Math]::Round(($src.Width - $keptW) / 2.0)

    $dst = New-Object System.Drawing.Bitmap($targetW, $targetH)
    $dst.SetResolution(96, 96)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    $srcRect = New-Object System.Drawing.Rectangle($cropLeft, $cropTop, $keptW, $keptH)
    $dstRect = New-Object System.Drawing.Rectangle(0, 0, $targetW, $targetH)
    $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

    $g.Dispose()
    $src.Dispose()
    $ms.Dispose()

    $dst.Save($dstPath, $jpegCodec, $encParams)
    $dst.Dispose()

    Write-Output ("Reframed {0,-26} topCrop={1,2}%  srcRect=({2},{3},{4}x{5}) -> {6}x{7}" -f $name, $pct, $cropLeft, $cropTop, $keptW, $keptH, $targetW, $targetH)
}
