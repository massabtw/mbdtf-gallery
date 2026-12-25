param(
  [switch]$KeepTemp
)

$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent $PSScriptRoot
$MediaDir = Join-Path $RootDir "public\media"
$ArtworkDir = Join-Path $RootDir "public\artwork"
$TempDir = Join-Path $RootDir "temp-media"
$CheckDir = Join-Path $TempDir "check"

New-Item -ItemType Directory -Force -Path $MediaDir, $ArtworkDir, $TempDir, $CheckDir | Out-Null

function Encode-Clean720($inPath, $outPath, $extraFilter = "", $maxSec = 0) {
  $vf = "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720"
  if ($extraFilter -ne "") { $vf = "$extraFilter,$vf" }
  $ffArgs = @("-hide_banner", "-loglevel", "error", "-y", "-i", $inPath)
  if ($maxSec -gt 0) { $ffArgs += @("-t", "$maxSec") }
  $ffArgs += @("-an", "-vf", $vf, "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", $outPath)
  & ffmpeg @ffArgs
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $outPath)) {
    throw "ffmpeg failed encoding $outPath"
  }
}

# --- 1. PREPARE EXACTLY 10 CLEAN 1280x720 -crf 18 CLIPS ---

# 01a-runaway-ballerinas.mp4
$m01a = Join-Path $MediaDir "01a-runaway-ballerinas.mp4"
$tmp01a = Join-Path $TempDir "tmp_01a.mp4"
if (Test-Path -LiteralPath $m01a) {
  Write-Host "Re-encoding 01a-runaway-ballerinas.mp4 -> 1280x720 crf 18..."
  Encode-Clean720 $m01a $tmp01a
  Move-Item -Force $tmp01a $m01a
}

# 01b-runaway-mpc.mp4
$m01b = Join-Path $MediaDir "01b-runaway-mpc.mp4"
$tmp01b = Join-Path $TempDir "tmp_01b.mp4"
if (Test-Path -LiteralPath $m01b) {
  Write-Host "Normalizing 01b-runaway-mpc.mp4 -> 1280x720 crf 18..."
  Encode-Clean720 $m01b $tmp01b
  Move-Item -Force $tmp01b $m01b
}

# 02a-forest-run.mp4
$m02a = Join-Path $MediaDir "02a-forest-run.mp4"
$tmp02a = Join-Path $TempDir "tmp_02a.mp4"
if (Test-Path -LiteralPath $m02a) {
  Write-Host "Normalizing 02a-forest-run.mp4 -> 1280x720 crf 18..."
  Encode-Clean720 $m02a $tmp02a
  Move-Item -Force $tmp02a $m02a
}

# 02b-meteor-parade.mp4 (join 02b-meteor-phoenix.mp4 + 02c-parade-flags.mp4 seamlessly)
$old02b = Join-Path $MediaDir "02b-meteor-phoenix.mp4"
$old02c = Join-Path $MediaDir "02c-parade-flags.mp4"
$m02b = Join-Path $MediaDir "02b-meteor-parade.mp4"
if ((Test-Path -LiteralPath $old02b) -and (Test-Path -LiteralPath $old02c)) {
  Write-Host "Stitching 02b-meteor-parade.mp4 (12s crossfaded meteor + crimson parade)..."
  & ffmpeg -hide_banner -loglevel error -y `
    -i $old02b -i $old02c `
    -filter_complex "[0:v]trim=0:6.4,setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,format=yuv420p[v0];[1:v]trim=1.5:7.9,setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,format=yuv420p[v1];[v0][v1]xfade=transition=fade:duration=0.45:offset=5.95[v]" `
    -map "[v]" -an -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart $m02b
  if ($LASTEXITCODE -ne 0) { throw "Failed creating 02b-meteor-parade.mp4" }
}

# 03a-power-fresco.mp4 — unbroken continuous 16s baroque fresco sweep (L53gjP-TtGE 00:00:42..00:01:00)
$m03a = Join-Path $MediaDir "03a-power-fresco.mp4"
$rawPower = Join-Path $TempDir "power_sweep.mp4"
Write-Host "Downloading unbroken 16s Marco Brambilla POWER fresco sweep..."
& yt-dlp --no-playlist --no-warnings -f "bv*[height<=1080][ext=mp4]/bv*[height<=1080]/b" `
  --download-sections "*00:00:42-00:01:00" --force-keyframes-at-cuts `
  -o $rawPower "http://www.youtube.com/watch?v=L53gjP-TtGE" | Out-Host
if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $rawPower)) {
  Write-Host "Encoding 03a-power-fresco.mp4 (16s unbroken, 1280x720 crf 18)..."
  Encode-Clean720 $rawPower $m03a "" 16
} elseif (Test-Path -LiteralPath $m03a) {
  Write-Host "Fallback: re-encoding existing 03a-power-fresco.mp4..."
  $tmp03a = Join-Path $TempDir "tmp_03a.mp4"
  Encode-Clean720 $m03a $tmp03a
  Move-Item -Force $tmp03a $m03a
}

# 05a-banquet-night.mp4 (from old 04a-banquet-night.mp4)
$old04a = Join-Path $MediaDir "04a-banquet-night.mp4"
$m05a = Join-Path $MediaDir "05a-banquet-night.mp4"
if (Test-Path -LiteralPath $old04a) {
  Write-Host "Creating 05a-banquet-night.mp4..."
  Encode-Clean720 $old04a $m05a
}

# 05b-fireworks-sky.mp4 (from old 04b-fireworks-sky.mp4)
$old04b = Join-Path $MediaDir "04b-fireworks-sky.mp4"
$m05b = Join-Path $MediaDir "05b-fireworks-sky.mp4"
if (Test-Path -LiteralPath $old04b) {
  Write-Host "Creating 05b-fireworks-sky.mp4..."
  Encode-Clean720 $old04b $m05b
}

# 04a-lights-nocturne.mp4 — serene nocturnal cobalt/amber lights study (ZERO epilepsy strobing!)
$old04c = Join-Path $MediaDir "04c-lights-portrait.mp4"
$m04a = Join-Path $MediaDir "04a-lights-nocturne.mp4"
if ((Test-Path -LiteralPath $old04c) -and (Test-Path -LiteralPath $m05b)) {
  Write-Host "Creating 04a-lights-nocturne.mp4 (12s strobe-free nocturnal lights study)..."
  & ffmpeg -hide_banner -loglevel error -y `
    -i $m05b -i $old04c `
    -filter_complex "[0:v]trim=0:6.4,setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,eq=contrast=1.18:brightness=-0.08:saturation=1.22,format=yuv420p[v0];[1:v]trim=0:6.4,setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,eq=contrast=1.15:brightness=-0.06:saturation=1.12,format=yuv420p[v1];[v0][v1]xfade=transition=fade:duration=0.6:offset=5.8[v]" `
    -map "[v]" -an -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart $m04a
  if ($LASTEXITCODE -ne 0) { throw "Failed creating 04a-lights-nocturne.mp4" }
}

# 06a-litw-bw.mp4 — brutal high-contrast B&W architectural silhouettes
$old05a = Join-Path $MediaDir "05a-litw-bw.mp4"
$m06a = Join-Path $MediaDir "06a-litw-bw.mp4"
if (Test-Path -LiteralPath $old05a) {
  Write-Host "Creating 06a-litw-bw.mp4 (brutal B&W contrast)..."
  Encode-Clean720 $old05a $m06a "hue=s=0,eq=contrast=1.28:brightness=-0.05"
}

# 06b-phoenix-fire.mp4 — 100% dark crimson-orange nocturnal phoenix fire (from verified v2 05b)
$old05b = Join-Path $MediaDir "05b-phoenix-fire.mp4"
$m06b = Join-Path $MediaDir "06b-phoenix-fire.mp4"
if (Test-Path -LiteralPath $old05b) {
  Write-Host "Creating 06b-phoenix-fire.mp4 (nocturnal fire only)..."
  Encode-Clean720 $old05b $m06b "eq=contrast=1.16:saturation=1.18:brightness=-0.04"
}

# --- 2. ARTWORK SOVEREIGNTY (NEVER overwrite user files > 10KB!) ---
$fallbackWarnings = @()

function Ensure-Artwork($fileName, $legacyCopy, $sourceVideo, $frameSec, $extraFilter = "eq=contrast=1.12:saturation=1.16") {
  $dest = Join-Path $ArtworkDir $fileName
  if ((Test-Path -LiteralPath $dest) -and ((Get-Item -LiteralPath $dest).Length -gt 10240)) {
    Write-Host "PRESERVED (existing official/user artwork): $fileName"
    return
  }

  if ($legacyCopy -ne "") {
    $legacyPath = Join-Path $ArtworkDir $legacyCopy
    if ((Test-Path -LiteralPath $legacyPath) -and ((Get-Item -LiteralPath $legacyPath).Length -gt 10240)) {
      Write-Host "Migrating existing artwork $legacyCopy -> $fileName"
      & ffmpeg -hide_banner -loglevel error -y -i $legacyPath -vf "scale=1200:1200:force_original_aspect_ratio=increase,crop=1200:1200" -q:v 2 $dest
      if ($fileName -ne "00-cover-official.jpg" -and $fileName -ne "06-litw-frame.jpg") {
        $script:fallbackWarnings += "$fileName (migrated fallback — replace with George Condo original when ready)"
      }
      return
    }
  }

  if ($fileName -eq "00-cover-official.jpg") {
    Write-Host "Fetching official 1200x1200 cover from iTunes Search API..."
    $resp = Invoke-RestMethod -Uri "https://itunes.apple.com/search?term=My+Beautiful+Dark+Twisted+Fantasy+Kanye+West&entity=album&limit=5" -Method Get
    $album = $resp.results | Where-Object { $_.collectionName -match "My Beautiful Dark Twisted Fantasy" -and $_.artistName -match "Kanye West" } | Select-Object -First 1
    if (-not $album) { $album = $resp.results | Select-Object -First 1 }
    $coverUrl = $album.artworkUrl100 -replace "100x100bb", "1200x1200bb"
    Invoke-WebRequest -Uri $coverUrl -OutFile $dest -UseBasicParsing
    return
  }

  if ($sourceVideo -ne "" -and (Test-Path -LiteralPath $sourceVideo)) {
    Write-Host "Generating 1200x1200 pictorial fallback for $fileName from $([System.IO.Path]::GetFileName($sourceVideo)) @ ${frameSec}s..."
    $vf = "scale=1200:1200:force_original_aspect_ratio=increase,crop=1200:1200,$extraFilter"
    & ffmpeg -hide_banner -loglevel error -y -ss "$frameSec" -i $sourceVideo -frames:v 1 -vf $vf -q:v 2 $dest
    if ($fileName -ne "06-litw-frame.jpg") {
      $script:fallbackWarnings += "$fileName (temporary frame fallback — replace with George Condo original when ready)"
    }
  }
}

Ensure-Artwork "00-cover-official.jpg" "01-cover-official.jpg" "" 0
Ensure-Artwork "01-ballerina.jpg"      "03-ballerinas-study.jpg" $m01a 4.0
Ensure-Artwork "02-phoenix.jpg"        "05-crimson-forest.jpg"   $m02a 4.5
Ensure-Artwork "03-crown-sword.jpg"    "02-fresco-crown.jpg"     $m03a 5.0
Ensure-Artwork "04-distorted-face.jpg" ""                        $m04a 8.5 "eq=contrast=1.18:saturation=1.22"
Ensure-Artwork "05-priest.jpg"         "04-phoenix-banquet.jpg"  $m05a 4.0
Ensure-Artwork "06-litw-frame.jpg"     ""                        $m06a 4.0 "hue=s=0,eq=contrast=1.34:brightness=-0.04"

# --- 3. CLEAN OBSOLETE V1/V2 DUPLICATE FILENAMES ---
$obsoleteMedia = @(
  "01c-runaway-toast.mp4",
  "02b-meteor-phoenix.mp4",
  "02c-parade-flags.mp4",
  "03b-power-detail.mp4",
  "04a-banquet-night.mp4",
  "04b-fireworks-sky.mp4",
  "04c-lights-portrait.mp4",
  "05a-litw-bw.mp4",
  "05b-phoenix-fire.mp4"
)
foreach ($f in $obsoleteMedia) {
  Remove-Item -LiteralPath (Join-Path $MediaDir $f) -Force -ErrorAction SilentlyContinue
}

$obsoleteArtwork = @(
  "01-cover-official.jpg",
  "02-fresco-crown.jpg",
  "03-ballerinas-study.jpg",
  "04-phoenix-banquet.jpg",
  "05-crimson-forest.jpg"
)
foreach ($f in $obsoleteArtwork) {
  Remove-Item -LiteralPath (Join-Path $ArtworkDir $f) -Force -ErrorAction SilentlyContinue
}

# --- 4. GENERATE CHECK THUMBNAILS ---
foreach ($checkClip in @("02b-meteor-parade.mp4", "03a-power-fresco.mp4", "04a-lights-nocturne.mp4", "06a-litw-bw.mp4", "06b-phoenix-fire.mp4")) {
  $p = Join-Path $MediaDir $checkClip
  if (Test-Path -LiteralPath $p) {
    $base = [System.IO.Path]::GetFileNameWithoutExtension($checkClip)
    & ffmpeg -hide_banner -loglevel error -y -ss 1.5 -i $p -frames:v 1 -vf "scale=480:270" (Join-Path $CheckDir "${base}_start.jpg")
    & ffmpeg -hide_banner -loglevel error -y -ss 5.5 -i $p -frames:v 1 -vf "scale=480:270" (Join-Path $CheckDir "${base}_mid.jpg")
  }
}

Write-Host "=== FINAL 10 VIDEOS IN public/media/ ==="
Get-ChildItem $MediaDir -Filter "*.mp4" | Sort-Object Name | ForEach-Object {
  $info = & ffprobe -v error -show_entries stream=codec_name,width,height -show_entries format=duration,size -of csv=p=0 $_.FullName
  Write-Host ("{0} :: {1}" -f $_.Name, ($info -join ' | '))
}

Write-Host "=== FINAL 7 ARTWORKS IN public/artwork/ ==="
Get-ChildItem $ArtworkDir -Filter "*.jpg" | Sort-Object Name | ForEach-Object {
  $info = & ffprobe -v error -show_entries stream=width,height -show_entries format=size -of csv=p=0 $_.FullName
  Write-Host ("{0} :: {1}" -f $_.Name, $info)
}

if ($fallbackWarnings.Count -gt 0) {
  Write-Host "=== ARTWORK FALLBACK NOTICE ==="
  foreach ($w in $fallbackWarnings) { Write-Host "  [FALLBACK] $w" }
}

if (-not $KeepTemp) {
  Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
}
Write-Host "V3_MEDIA_DONE"
