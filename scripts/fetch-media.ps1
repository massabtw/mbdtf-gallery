param(
  [switch]$InspectOnly,
  [switch]$KeepTemp
)

$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent $PSScriptRoot
$MediaDir = Join-Path $RootDir "public\media"
$ArtworkDir = Join-Path $RootDir "public\artwork"
$TempDir = Join-Path $RootDir "temp-media"
$ThumbsDir = Join-Path $TempDir "thumbs"

New-Item -ItemType Directory -Force -Path $MediaDir, $ArtworkDir, $TempDir, $ThumbsDir | Out-Null

$vidFmt = "bv*[height<=1080][ext=mp4]/bv*[height<=1080]/b[height<=1080]/b"

function Ensure-Source($fileName, $urls) {
  $dest = Join-Path $TempDir $fileName
  if (Test-Path -LiteralPath $dest) {
    $sz = (Get-Item -LiteralPath $dest).Length
    if ($sz -gt 100000) {
      Write-Host "Cached: $fileName ($sz bytes)"
      return $dest
    }
    Remove-Item -LiteralPath $dest -Force -ErrorAction SilentlyContinue
  }

  foreach ($url in $urls) {
    Write-Host "Downloading $fileName from $url ..."
    & yt-dlp --no-playlist --no-warnings -f $vidFmt --merge-output-format mp4 -o $dest $url | Out-Host
    if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $dest)) {
      $sz = (Get-Item -LiteralPath $dest).Length
      if ($sz -gt 100000) {
        Write-Host "OK: $fileName ($sz bytes)"
        return $dest
      }
    }
    Write-Host "Retry/fallback needed for $url"
  }
  throw "Failed to download $fileName from all candidate URLs."
}

function Get-Duration($path) {
  $raw = & ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $path
  return [double]("$raw".Trim())
}

function Make-Sheet($srcPath, $outPrefix, $stepSec, $cols = 6, $rows = 6) {
  $dur = Get-Duration $srcPath
  Write-Host "Generating contact sheets for $([System.IO.Path]::GetFileName($srcPath)) (duration=$([math]::Round($dur,1))s, step=${stepSec}s)"
  $vf = "fps=1/$stepSec,scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2:black,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='%{pts\:hms}':x=6:y=6:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=${cols}x${rows}:padding=2:margin=2"
  $pattern = Join-Path $ThumbsDir "${outPrefix}_%02d.jpg"
  & ffmpeg -hide_banner -loglevel error -y -i $srcPath -vf $vf -q:v 4 $pattern
  if ($LASTEXITCODE -ne 0) {
    $vfNoText = "fps=1/$stepSec,scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2:black,tile=${cols}x${rows}:padding=2:margin=2"
    & ffmpeg -hide_banner -loglevel error -y -i $srcPath -vf $vfNoText -q:v 4 $pattern
  }
}

$srcA = Ensure-Source "src-runaway-ext.mp4" @("http://www.youtube.com/watch?v=L7_jYl8A73g", "http://www.youtube.com/watch?v=Bm5iA4Zupek")
$srcB = Ensure-Source "src-runaway-vma.mp4" @("http://www.youtube.com/watch?v=-NNcJlgVfu0", "http://www.youtube.com/watch?v=CCI_bVUuv5A")
$srcC = Ensure-Source "src-runaway-film.mp4" @("http://www.youtube.com/watch?v=Jg5wkZ-dJXA")
$srcD = Ensure-Source "src-power.mp4" @("http://www.youtube.com/watch?v=L53gjP-TtGE")
$srcE = Ensure-Source "src-aotl.mp4" @("http://www.youtube.com/watch?v=HAfFfqiYLp0")
$srcF = Ensure-Source "src-litw.mp4" @("http://www.youtube.com/watch?v=ofaRvNOV4SI")

Write-Output "=== SOURCE SPECS ==="
foreach ($s in @($srcA, $srcB, $srcC, $srcD, $srcE, $srcF)) {
  $spec = & ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -show_entries format=duration -of csv=p=0 $s
  Write-Output "$([System.IO.Path]::GetFileName($s)) -> $spec"
}

if ($InspectOnly) {
  Make-Sheet $srcA "A_runaway_ext" 8 6 5
  Make-Sheet $srcB "B_runaway_vma" 8 6 5
  Make-Sheet $srcC "C_runaway_film" 20 6 6
  Make-Sheet $srcD "D_power" 5 6 4
  Make-Sheet $srcE "E_aotl" 8 6 6
  Make-Sheet $srcF "F_litw" 8 6 6
  Write-Output "SHEETS_READY"
  Get-ChildItem $ThumbsDir -Filter "*.jpg" | Select-Object Name, Length
  exit 0
}

function Cut-Clip($src, $outName, $start, $duration, $w, $h, $crf, $extraFilter = "") {
  $outPath = Join-Path $MediaDir $outName
  $scaleCrop = "scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}"
  if ($extraFilter -ne "") {
    $vf = "${extraFilter},${scaleCrop}"
  } else {
    $vf = $scaleCrop
  }
  Write-Output "Encoding $outName ($start + ${duration}s -> ${w}x${h}, crf=$crf)..."
  $ffArgs = @(
    "-hide_banner", "-loglevel", "error", "-y",
    "-ss", $start, "-i", $src, "-t", "$duration",
    "-an", "-vf", $vf,
    "-c:v", "libx264", "-preset", "slow", "-crf", "$crf",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    $outPath
  )
  & ffmpeg @ffArgs
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $outPath)) {
    throw "ffmpeg failed for $outName"
  }
}

# Visually inspected clean timestamps (zero credits, zero watermarks, zero strobing)
Cut-Clip $srcA "01a-runaway-ballerinas.mp4" "00:05:03" 10 1920 1080 18
Cut-Clip $srcB "01b-runaway-mpc.mp4"        "00:00:32"  8 1280  720 20
Cut-Clip $srcA "01c-runaway-toast.mp4"      "00:02:50"  8 1280  720 20

Cut-Clip $srcC "02a-forest-run.mp4"         "00:00:03"  9 1920 1080 18
Cut-Clip $srcC "02b-meteor-phoenix.mp4"     "00:02:40"  8 1280  720 20
Cut-Clip $srcC "02c-parade-flags.mp4"       "00:09:16"  8 1280  720 20

Cut-Clip $srcD "03a-power-fresco.mp4"       "00:00:46" 12 1920 1080 18
Cut-Clip $srcD "03b-power-detail.mp4"       "00:00:22"  8 1280  720 20 "crop=ih*0.9:ih:(iw-ih*0.9)/2:0"

Cut-Clip $srcC "04a-banquet-night.mp4"      "00:23:54" 10 1920 1080 18
Cut-Clip $srcC "04b-fireworks-sky.mp4"      "00:08:16"  8 1280  720 20
# Calm candlelit golden phoenix portrait from Runaway film (avoids AOTL epilepsy strobe/text)
Cut-Clip $srcC "04c-lights-portrait.mp4"    "00:09:49"  8 1280  720 20

Cut-Clip $srcF "05a-litw-bw.mp4"            "00:01:40" 10 1920 1080 18 "hue=s=0,eq=contrast=1.22:brightness=-0.04"
Cut-Clip $srcC "05b-phoenix-fire.mp4"       "00:30:18"  8 1280  720 20
Cut-Clip $srcC "05c-runaway-finale.mp4"     "00:31:14"  8 1280  720 20

# Artwork 1: Official MBDTF Album Cover via iTunes Search API
Write-Output "Fetching official MBDTF album cover from iTunes Search API..."
$itunesResp = Invoke-RestMethod -Uri "https://itunes.apple.com/search?term=My+Beautiful+Dark+Twisted+Fantasy+Kanye+West&entity=album&limit=5" -Method Get
$album = $itunesResp.results | Where-Object { $_.collectionName -match "My Beautiful Dark Twisted Fantasy" -and $_.artistName -match "Kanye West" } | Select-Object -First 1
if (-not $album) { $album = $itunesResp.results | Select-Object -First 1 }
if (-not $album -or -not $album.artworkUrl100) { throw "Failed to retrieve artworkUrl100 from iTunes API." }
$coverUrl = $album.artworkUrl100 -replace "100x100bb", "1200x1200bb"
$coverOut = Join-Path $ArtworkDir "01-cover-official.jpg"
Invoke-WebRequest -Uri $coverUrl -OutFile $coverOut -UseBasicParsing
Write-Output "OK: 01-cover-official.jpg ($coverUrl)"

function Make-Artwork($clipName, $timeSec, $outName, $w, $h) {
  $srcClip = Join-Path $MediaDir $clipName
  $outPath = Join-Path $ArtworkDir $outName
  $vf = "scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},eq=contrast=1.12:saturation=1.18"
  & ffmpeg -hide_banner -loglevel error -y -ss "$timeSec" -i $srcClip -frames:v 1 -vf $vf -q:v 2 $outPath
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $outPath)) {
    throw "Failed to extract artwork $outName"
  }
}

Make-Artwork "03a-power-fresco.mp4"       4 "02-fresco-crown.jpg"     1080 1080
Make-Artwork "01a-runaway-ballerinas.mp4" 4 "03-ballerinas-study.jpg"  960 1200
Make-Artwork "04a-banquet-night.mp4"      4 "04-phoenix-banquet.jpg"  1080 1080
Make-Artwork "02a-forest-run.mp4"         4 "05-crimson-forest.jpg"    960 1200

Write-Output "=== VERIFYING 14 VIDEOS ==="
Get-ChildItem $MediaDir -Filter "*.mp4" | Sort-Object Name | ForEach-Object {
  $info = & ffprobe -v error -show_entries stream=codec_type,codec_name,width,height -show_entries format=duration,size -of compact=p=0:nk=1 $_.FullName
  Write-Output "$($_.Name) :: $($info -join ' | ')"
}

Write-Output "=== VERIFYING 5 ARTWORKS ==="
Get-ChildItem $ArtworkDir -Filter "*.jpg" | Sort-Object Name | ForEach-Object {
  $info = & ffprobe -v error -show_entries stream=width,height -show_entries format=size -of csv=p=0 $_.FullName
  Write-Output "$($_.Name) :: $info"
}

if (-not $KeepTemp) {
  Write-Output "Cleaning temp-media/..."
  Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
}
Write-Output "MEDIA_DONE"
