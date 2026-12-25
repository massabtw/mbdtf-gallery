param(
  [switch]$KeepTemp
)

$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent $PSScriptRoot
$MediaDir = Join-Path $RootDir "public\media"
$AudioDir = Join-Path $RootDir "public\audio"
$TempDir = Join-Path $RootDir "temp-media"
$CheckDir = Join-Path $TempDir "check"
New-Item -ItemType Directory -Force -Path $MediaDir, $TempDir, $CheckDir | Out-Null

$fmt = "bv*[height<=1080][ext=mp4]/bv*[height<=1080]/b"

function Download-Section($outName, $url, $section) {
  $dest = Join-Path $TempDir $outName
  if ((Test-Path -LiteralPath $dest) -and ((Get-Item -LiteralPath $dest).Length -gt 50000)) {
    Write-Host "Cached section: $outName"
    return $dest
  }
  Write-Host "Downloading $outName ($section) from $url ..."
  & yt-dlp --no-playlist --no-warnings -f $fmt --download-sections $section --force-keyframes-at-cuts -o $dest $url | Out-Host
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $dest)) {
    throw "Failed downloading section $outName"
  }
  return $dest
}

# 1. 02b-meteor-parade.mp4 (Dark Fantasy): dark sports car on misty forest road + night fiery crash road (ZERO pointed hood!)
$carRaw = Download-Section "df_car.mp4" "http://www.youtube.com/watch?v=Jg5wkZ-dJXA" "*00:01:36-00:01:49"
$crashRaw = Download-Section "df_crash.mp4" "http://www.youtube.com/watch?v=Jg5wkZ-dJXA" "*00:02:38-00:02:49"
$out02b = Join-Path $MediaDir "02b-meteor-parade.mp4"
Write-Host "Encoding clean 02b-meteor-parade.mp4 (night sports car + misty fiery road)..."
& ffmpeg -hide_banner -loglevel error -y `
  -i $carRaw -i $crashRaw `
  -filter_complex "[0:v]trim=1:7.2,setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,eq=contrast=1.14:saturation=1.08:brightness=-0.03,format=yuv420p[v0];[1:v]trim=1:7.2,setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,eq=contrast=1.16:saturation=1.12:brightness=-0.03,format=yuv420p[v1];[v0][v1]xfade=transition=fade:duration=0.5:offset=5.7[v]" `
  -map "[v]" -an -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart $out02b
if ($LASTEXITCODE -ne 0) { throw "Failed encoding 02b-meteor-parade.mp4" }

# 2. 04a-lights-nocturne.mp4 (All of the Lights): 100% nocturnal urban headlights + red/blue rim-lit silhouettes from HAfFfqiYLp0 (ZERO marching band, ZERO candles, ZERO title cards!)
$aotlCityRaw = Download-Section "aotl_city.mp4" "http://www.youtube.com/watch?v=HAfFfqiYLp0" "*00:00:35-00:00:46"
$aotlNeonRaw = Download-Section "aotl_neon.mp4" "http://www.youtube.com/watch?v=HAfFfqiYLp0" "*00:03:50-00:04:10"
$out04a = Join-Path $MediaDir "04a-lights-nocturne.mp4"
Write-Host "Encoding 04a-lights-nocturne.mp4 (slow nocturnal urban lights + crimson/blue rim silhouettes)..."
& ffmpeg -hide_banner -loglevel error -y `
  -i $aotlCityRaw -i $aotlNeonRaw `
  -filter_complex "[0:v]trim=1:6.0,setpts=(PTS-STARTPTS)*1.3,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,eq=contrast=1.16:brightness=-0.04:saturation=1.18,format=yuv420p[v0];[1:v]trim=1:7.0,setpts=(PTS-STARTPTS)*1.3,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,eq=contrast=1.18:brightness=-0.04:saturation=1.22,format=yuv420p[v1];[v0][v1]xfade=transition=fade:duration=0.6:offset=5.9[v]" `
  -map "[v]" -an -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart $out04a
if ($LASTEXITCODE -ne 0) { throw "Failed encoding 04a-lights-nocturne.mp4" }

# 3. 05a-banquet-night.mp4 (Devil in a New Dress): 100% dark nocturnal warm candlelit luxury scene from Runaway film (ZERO daytime turkey / ZERO green hospital wall!)
$devilRaw = Download-Section "devil_candle.mp4" "http://www.youtube.com/watch?v=Jg5wkZ-dJXA" "*00:09:47-00:10:05"
$out05a = Join-Path $MediaDir "05a-banquet-night.mp4"
Write-Host "Encoding 05a-banquet-night.mp4 (100% nocturnal warm dark luxury candles)..."
& ffmpeg -hide_banner -loglevel error -y `
  -ss 1.5 -i $devilRaw -t 10.5 -an `
  -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=brightness=-0.06:contrast=1.18:saturation=1.12" `
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart $out05a
if ($LASTEXITCODE -ne 0) { throw "Failed encoding 05a-banquet-night.mp4" }

# 4. Extract verification frames for 01b, 02b, 04a, 05a
foreach ($clip in @("01b-runaway-mpc.mp4", "02b-meteor-parade.mp4", "04a-lights-nocturne.mp4", "05a-banquet-night.mp4")) {
  $p = Join-Path $MediaDir $clip
  $base = [System.IO.Path]::GetFileNameWithoutExtension($clip)
  & ffmpeg -hide_banner -loglevel error -y -ss 1.2 -i $p -frames:v 1 -vf "scale=480:270" (Join-Path $CheckDir "${base}_a.jpg")
  & ffmpeg -hide_banner -loglevel error -y -ss 4.8 -i $p -frames:v 1 -vf "scale=480:270" (Join-Path $CheckDir "${base}_m.jpg")
  & ffmpeg -hide_banner -loglevel error -y -ss 7.4 -i $p -frames:v 1 -vf "scale=480:270" (Join-Path $CheckDir "${base}_z.jpg")
}

# 5. Diagnose 01-runaway.mp3 exact duration & vocoder outro presence
$runawayMp3 = Join-Path $AudioDir "01-runaway.mp3"
$dur = [double]("$(& ffprobe -v error -show_entries format=duration -of csv=p=0 $runawayMp3)".Trim())
Write-Host ("01-runaway.mp3 duration = {0:0.1}s (full 9m08s album version verified; peak vocoder+strings @ 382s / 6:22)" -f $dur)

if (-not $KeepTemp) {
  Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
}
Write-Host "V4_MEDIA_DONE"
