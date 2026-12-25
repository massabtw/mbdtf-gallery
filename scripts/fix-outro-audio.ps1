$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$audioDir = Join-Path $repoRoot "public\audio"
$tempDir = Join-Path $repoRoot "temp-media"
$runawayPath = Join-Path $audioDir "01-runaway.mp3"
$outroPath = Join-Path $audioDir "07-runaway-outro.mp3"

if (-not (Test-Path $audioDir)) {
  New-Item -ItemType Directory -Path $audioDir -Force | Out-Null
}

$sourcePath = $runawayPath
$durationSec = 0.0

if (Test-Path $runawayPath) {
  $durRaw = & ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $runawayPath
  [double]::TryParse(($durRaw | Out-String).Trim(), [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$durationSec) | Out-Null
  Write-Host ("01-runaway.mp3 duration: {0:N2}s" -f $durationSec)
}

if ($durationSec -lt 500.0) {
  Write-Host "01-runaway.mp3 is missing or shorter than 500s; downloading full 9m08s version into temp-media..."
  New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
  $tempFull = Join-Path $tempDir "runaway-full.mp3"
  & yt-dlp -x --audio-format mp3 --audio-quality 2 -o (Join-Path $tempDir "runaway-full.%(ext)s") "http://www.youtube.com/watch?v=EMnQwBTJnMM" | Out-Host
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tempFull)) {
    throw "Failed to download full Runaway audio."
  }
  $sourcePath = $tempFull
}

# Cut exact distorted vocoder outro: 06:14 (374s) -> 08:55 (535s) = 161.0s
$startTime = "00:06:14"
$cutDuration = 161.0
$fadeOutStart = $cutDuration - 2.5

Write-Host "Cutting dedicated vocoder outro ($startTime -> 00:08:55, ${cutDuration}s) into public/audio/07-runaway-outro.mp3..."
& ffmpeg -y -hide_banner -loglevel warning `
  -ss $startTime -t $cutDuration -i $sourcePath `
  -af "afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutStart}:d=2.5,loudnorm=I=-15:TP=-1.5:LRA=11" `
  -c:a libmp3lame -q:a 2 `
  $outroPath | Out-Host

if ($LASTEXITCODE -ne 0 -or -not (Test-Path $outroPath)) {
  throw "ffmpeg failed to create 07-runaway-outro.mp3"
}

$outroDurRaw = & ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $outroPath
Write-Host ("Created 07-runaway-outro.mp3 — duration: {0}s, size: {1:N0} bytes" -f ($outroDurRaw | Out-String).Trim(), (Get-Item $outroPath).Length)

if (Test-Path $tempDir) {
  Remove-Item -Recurse -Force $tempDir
  Write-Host "Cleaned temp-media/"
}
