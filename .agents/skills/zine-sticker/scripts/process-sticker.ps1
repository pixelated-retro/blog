param(
    [Parameter(Mandatory = $true)]
    [string]$InputPath,

    [Parameter(Mandatory = $true)]
    [string]$OutputPath,

    [int]$MaxHeight = 0,

    [switch]$SkipWatermarkClear
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$src = [System.Drawing.Bitmap]::FromFile((Resolve-Path $InputPath))
$w = $src.Width
$h = $src.Height
$bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.DrawImage($src, 0, 0, $w, $h)
$g.Dispose()
$src.Dispose()

# Clear bottom-right 12% Gemini watermark region unless skipped
if (-not $SkipWatermarkClear) {
    $wx0 = [int]($w * 0.88)
    $wy0 = [int]($h * 0.88)
    for ($y = $wy0; $y -lt $h; $y++) {
        for ($x = $wx0; $x -lt $w; $x++) {
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        }
    }
}

$corner = $bmp.GetPixel(2, 2)
$rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
$data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$bytes = New-Object byte[] ($w * $h * 4)
[System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)

# If outer corner is opaque, flood-fill matching background from edges
if ($corner.A -gt 10) {
    $refR = [int]$corner.R
    $refG = [int]$corner.G
    $refB = [int]$corner.B
    $isDarkBg = ($refR -lt 45 -and $refG -lt 45 -and $refB -lt 45)
    $isWhiteBg = ($refR -gt 238 -and $refG -gt 238 -and $refB -gt 238)

    $visited = New-Object bool[] ($w * $h)
    $queue = New-Object System.Collections.Generic.Queue[int]

    function Test-OuterBg($idx) {
        $o = $idx * 4
        $b = [int]$bytes[$o]; $g = [int]$bytes[$o + 1]; $r = [int]$bytes[$o + 2]; $a = [int]$bytes[$o + 3]
        if ($a -eq 0) { return $true }
        if ($isDarkBg) { return ($r -lt 45 -and $g -lt 45 -and $b -lt 45) }
        if ($isWhiteBg) { return ($r -gt 238 -and $g -gt 238 -and $b -gt 238) }
        # Grey/colored uniform background: stop before bright white die-cut border
        if ($r -gt 238 -and $g -gt 238 -and $b -gt 238) { return $false }
        $dr = $r - $refR; $dg = $g - $refG; $db = $b - $refB
        return (($dr * $dr + $dg * $dg + $db * $db) -lt 550)
    }

    for ($x = 0; $x -lt $w; $x++) {
        foreach ($y in @(0, ($h - 1))) {
            $idx = $y * $w + $x
            if (-not $visited[$idx] -and (Test-OuterBg $idx)) { $visited[$idx] = $true; $queue.Enqueue($idx) }
        }
    }
    for ($y = 0; $y -lt $h; $y++) {
        foreach ($x in @(0, ($w - 1))) {
            $idx = $y * $w + $x
            if (-not $visited[$idx] -and (Test-OuterBg $idx)) { $visited[$idx] = $true; $queue.Enqueue($idx) }
        }
    }

    while ($queue.Count -gt 0) {
        $curr = $queue.Dequeue()
        $bytes[$curr * 4 + 3] = 0
        $cx = $curr % $w
        $cy = [int][Math]::Floor($curr / $w)
        if ($cx -gt 0) { $n = $curr - 1; if (-not $visited[$n] -and (Test-OuterBg $n)) { $visited[$n] = $true; $queue.Enqueue($n) } }
        if ($cx -lt ($w - 1)) { $n = $curr + 1; if (-not $visited[$n] -and (Test-OuterBg $n)) { $visited[$n] = $true; $queue.Enqueue($n) } }
        if ($cy -gt 0) { $n = $curr - $w; if (-not $visited[$n] -and (Test-OuterBg $n)) { $visited[$n] = $true; $queue.Enqueue($n) } }
        if ($cy -lt ($h - 1)) { $n = $curr + $w; if (-not $visited[$n] -and (Test-OuterBg $n)) { $visited[$n] = $true; $queue.Enqueue($n) } }
    }

    [System.Runtime.InteropServices.Marshal]::Copy($bytes, 0, $data.Scan0, $bytes.Length)
}
$bmp.UnlockBits($data)

# Tight-crop to A > 10
$minX = $w; $minY = $h; $maxX = -1; $maxY = -1
for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
        $o = ($y * $w + $x) * 4
        if ($bytes[$o + 3] -gt 10) {
            if ($x -lt $minX) { $minX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

if ($maxX -lt $minX -or $maxY -lt $minY) {
    $bmp.Dispose()
    throw "No opaque pixels remained after background removal."
}

$cw = $maxX - $minX + 1
$ch = $maxY - $minY + 1
$cropped = New-Object System.Drawing.Bitmap($cw, $ch, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gc = [System.Drawing.Graphics]::FromImage($cropped)
$gc.DrawImage($bmp, (New-Object System.Drawing.Rectangle(0, 0, $cw, $ch)), (New-Object System.Drawing.Rectangle($minX, $minY, $cw, $ch)), [System.Drawing.GraphicsUnit]::Pixel)
$gc.Dispose()
$bmp.Dispose()

$finalBmp = $cropped

# Optional 3x retina downsample + mild sharpen pass for small UI elements
if ($MaxHeight -gt 0 -and $ch -gt $MaxHeight) {
    $scale = $MaxHeight / $ch
    $nw = [Math]::Max(1, [int][Math]::Round($cw * $scale))
    $nh = [Math]::Max(1, [int][Math]::Round($ch * $scale))

    $scaled = New-Object System.Drawing.Bitmap($nw, $nh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $gs = [System.Drawing.Graphics]::FromImage($scaled)
    $gs.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $gs.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $gs.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $gs.DrawImage($cropped, 0, 0, $nw, $nh)
    $gs.Dispose()
    $cropped.Dispose()

    $sRect = New-Object System.Drawing.Rectangle(0, 0, $nw, $nh)
    $sData = $scaled.LockBits($sRect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $orig = New-Object byte[] ($nw * $nh * 4)
    $out = New-Object byte[] ($nw * $nh * 4)
    [System.Runtime.InteropServices.Marshal]::Copy($sData.Scan0, $orig, 0, $orig.Length)
    [Array]::Copy($orig, $out, $orig.Length)

    for ($y = 1; $y -lt ($nh - 1); $y++) {
        for ($x = 1; $x -lt ($nw - 1); $x++) {
            $idx = ($y * $nw + $x) * 4
            if ($orig[$idx + 3] -lt 20) { continue }
            for ($c = 0; $c -lt 3; $c++) {
                $center = [double]$orig[$idx + $c]
                $n1 = [double]$orig[(($y - 1) * $nw + $x) * 4 + $c]
                $n2 = [double]$orig[(($y + 1) * $nw + $x) * 4 + $c]
                $n3 = [double]$orig[($y * $nw + ($x - 1)) * 4 + $c]
                $n4 = [double]$orig[($y * $nw + ($x + 1)) * 4 + $c]
                $val = 1.48 * $center - 0.12 * ($n1 + $n2 + $n3 + $n4)
                if ($val -lt 0) { $val = 0 }
                if ($val -gt 255) { $val = 255 }
                $out[$idx + $c] = [byte][Math]::Round($val)
            }
        }
    }

    [System.Runtime.InteropServices.Marshal]::Copy($out, 0, $sData.Scan0, $out.Length)
    $scaled.UnlockBits($sData)
    $finalBmp = $scaled
}

$outDir = Split-Path -Parent $OutputPath
if ($outDir -and -not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$finalBmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$fw = $finalBmp.Width
$fh = $finalBmp.Height
$finalBmp.Dispose()
Write-Output "Saved $OutputPath (${fw}x${fh})"
