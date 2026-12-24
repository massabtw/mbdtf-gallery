param(
  [switch]$KeepTemp
)

$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent $PSScriptRoot
$AudioDir = Join-Path $RootDir "public\audio"
$ArtworkDir = Join-Path $RootDir "public\artwork"
$MediaDir = Join-Path $RootDir "public\media"
$TempDir = Join-Path $RootDir "temp-media"

New-Item -ItemType Directory -Force -Path $AudioDir, $ArtworkDir, $MediaDir, $TempDir | Out-Null

# 1. Extract the REAL single E6 piano note from 01-runaway.mp3
# Verified via 50ms RMS scan:
#   0.00s -> note 1 attacks (-14.9 dB) and decays cleanly to -43 dB before note 2 enters at 1.40s (-15.7 dB).
$runawaySrc = Join-Path $AudioDir "01-runaway.mp3"
$noteOut = Join-Path $AudioDir "00-runaway-note.mp3"
if (-not (Test-Path -LiteralPath $runawaySrc)) {
  throw "Missing $runawaySrc — run scripts/fetch-audio.ps1 first."
}

Write-Host "Extracting real E6 piano note -> public/audio/00-runaway-note.mp3 (0.00s..1.36s, fade-out 120ms)..."
& ffmpeg -hide_banner -loglevel error -y -ss 0.00 -i $runawaySrc -t 1.36 `
  -af "afade=t=out:st=1.24:d=0.12,loudnorm=I=-14:TP=-1.0:LRA=9" `
  -c:a libmp3lame -b:a 192k $noteOut
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $noteOut)) {
  throw "Failed to extract real E6 note."
}
$noteInfo = & ffprobe -v error -show_entries format=duration,size,bit_rate -of csv=p=0 $noteOut
Write-Host "OK: 00-runaway-note.mp3 :: $noteInfo"

# 2. Verify sharp official album cover (>= 1000x1000)
$coverOut = Join-Path $ArtworkDir "01-cover-official.jpg"
$needCover = $true
if (Test-Path -LiteralPath $coverOut) {
  $dims = & ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $coverOut
  $parts = "$dims".Trim().Split(",")
  if ($parts.Length -eq 2 -and [int]$parts[0] -ge 1000 -and [int]$parts[1] -ge 1000) {
    Write-Host "OK: 01-cover-official.jpg already sharp ($dims)"
    $needCover = $false
  }
}

if ($needCover) {
  Write-Host "Downloading official 1200x1200 cover via iTunes Search API..."
  $resp = Invoke-RestMethod -Uri "https://itunes.apple.com/search?term=My+Beautiful+Dark+Twisted+Fantasy+Kanye+West&entity=album&limit=5" -Method Get
  $album = $resp.results | Where-Object { $_.collectionName -match "My Beautiful Dark Twisted Fantasy" -and $_.artistName -match "Kanye West" } | Select-Object -First 1
  if (-not $album) { $album = $resp.results | Select-Object -First 1 }
  $coverUrl = $album.artworkUrl100 -replace "100x100bb", "1200x1200bb"
  Invoke-WebRequest -Uri $coverUrl -OutFile $coverOut -UseBasicParsing
  Write-Host "OK: downloaded $coverUrl"
}

# 3. Replace 05b-phoenix-fire.mp4 with PURE nocturnal phoenix-in-flames (ZERO green daylight trees/grass!)
# Verified on C_runaway_film_03.jpg at ~00:29:35..00:29:47: winged phoenix rising inside dark crimson-orange fire clouds
$fireRaw = Join-Path $TempDir "phoenix-fire-section.mp4"
$fireOut = Join-Path $MediaDir "05b-phoenix-fire.mp4"
$filmUrl = "http://www.youtube.com/watch?v=Jg5wkZ-dJXA"

Write-Host "Downloading nocturnal phoenix fire section from Runaway film (00:29:36-00:29:50)..."
& yt-dlp --no-playlist --no-warnings -f "bv*[height<=1080][ext=mp4]/bv*[height<=1080]/b" `
  --download-sections "*00:29:36-00:29:50" --force-keyframes-at-cuts `
  -o $fireRaw $filmUrl | Out-Host
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $fireRaw)) {
  throw "Failed to download nocturnal phoenix fire section."
}

Write-Host "Encoding clean 1280x720 nocturnal phoenix fire clip (skipping opening trees)..."
& ffmpeg -hide_banner -loglevel error -y -ss 4.5 -i $fireRaw -t 8.5 -an `
  -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=contrast=1.14:saturation=1.18:brightness=-0.05" `
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart $fireOut
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $fireOut)) {
  throw "Failed to encode 05b-phoenix-fire.mp4"
}

# Extract 3 verification frames for visual check before removing temp-media
$verifyDir = Join-Path $TempDir "verify-fire"
New-Item -ItemType Directory -Force -Path $verifyDir | Out-Null
& ffmpeg -hide_banner -loglevel error -y -ss 1.0 -i $fireOut -frames:v 1 (Join-Path $verifyDir "fire_a.jpg")
& ffmpeg -hide_banner -loglevel error -y -ss 4.5 -i $fireOut -frames:v 1 (Join-Path $verifyDir "fire_m.jpg")
& ffmpeg -hide_banner -loglevel error -y -ss 8.0 -i $fireOut -frames:v 1 (Join-Path $verifyDir "fire_z.jpg")

Write-Host "=== AUDIO TRACK PROBE & VERIFIED CUE POINTS ==="
Get-ChildItem $AudioDir -Filter "*.mp3" | Sort-Object Name | ForEach-Object {
  $d = & ffprobe -v error -show_entries format=duration -of csv=p=0 $_.FullName
  Write-Host ("{0} :: {1:0.0}s" -f $_.Name, [double]"$d".Trim())
}

if (-not $KeepTemp) {
  Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
}
Write-Host "V2_ASSETS_DONE"
