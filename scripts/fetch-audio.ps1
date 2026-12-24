$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent $PSScriptRoot
$AudioDir = Join-Path $RootDir "public\audio"
New-Item -ItemType Directory -Force -Path $AudioDir | Out-Null

# NOTE: MP3 files in public/audio/ are intentionally gitignored (.gitignore).
# Verified timestamps (probed with ffprobe + ffmpeg bandpass astats):
# - 01-runaway.mp3 (547.7s): vocoder outro start for Coda: 375s (6:15)
# - 04-devil-in-a-new-dress.mp3 (352.5s): Mike Dean guitar solo entry: 173s (2:53)
#   (breath dip to -40.6 dB at 172s, soaring guitar solo sustains through 190s-200s+)

$Tracks = @(
  @{
    name = "01-runaway.mp3"
    urls = @("http://www.youtube.com/watch?v=EMnQwBTJnMM")
  },
  @{
    name = "02-dark-fantasy.mp3"
    urls = @("http://www.youtube.com/watch?v=FADVigvXbXE", "http://www.youtube.com/watch?v=PeFGaXCYktg")
  },
  @{
    name = "03-power.mp3"
    urls = @("http://www.youtube.com/watch?v=chPDTUjnWgA")
  },
  @{
    name = "04-devil-in-a-new-dress.mp3"
    urls = @("http://www.youtube.com/watch?v=yW5DjagYfok")
  },
  @{
    name = "05-lost-in-the-world.mp3"
    urls = @("http://www.youtube.com/watch?v=4z5RRSMBAKE")
  }
)

foreach ($t in $Tracks) {
  $dest = Join-Path $AudioDir $t.name
  $rawOut = Join-Path $AudioDir ("raw_" + [System.IO.Path]::GetFileNameWithoutExtension($t.name) + ".%(ext)s")
  $rawMp3 = Join-Path $AudioDir ("raw_" + $t.name)

  if (Test-Path -LiteralPath $dest) {
    $sz = (Get-Item -LiteralPath $dest).Length
    if ($sz -gt 500000) {
      Write-Host "Cached: $($t.name) ($sz bytes)"
      continue
    }
  }

  $ok = $false
  foreach ($url in $t.urls) {
    Write-Host "Downloading $($t.name) from $url ..."
    & yt-dlp --no-playlist --no-warnings -x --audio-format mp3 --audio-quality 2 -o $rawOut $url | Out-Host
    if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $rawMp3)) {
      $ok = $true
      break
    }
    Write-Host "Retrying with fallback if available..."
  }
  if (-not $ok) {
    throw "Failed to download $($t.name) from all candidate URLs."
  }

  Write-Host "Normalizing $($t.name) (loudnorm I=-15, TP=-1.5, LRA=11, 192kbps)..."
  & ffmpeg -hide_banner -loglevel error -y -i $rawMp3 -af "loudnorm=I=-15:TP=-1.5:LRA=11" -c:a libmp3lame -b:a 192k $dest
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $dest)) {
    throw "ffmpeg normalization failed for $($t.name)"
  }
  Remove-Item -LiteralPath $rawMp3 -Force -ErrorAction SilentlyContinue
}

Write-Host "=== AUDIO PROBE ==="
Get-ChildItem $AudioDir -Filter "*.mp3" | Sort-Object Name | ForEach-Object {
  $info = & ffprobe -v error -show_entries format=duration,bit_rate,size -of csv=p=0 $_.FullName
  Write-Host "$($_.Name) :: $info"
}

Write-Host "AUDIO_DONE"
