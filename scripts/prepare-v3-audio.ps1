$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent $PSScriptRoot
$AudioDir = Join-Path $RootDir "public\audio"
$TempDir = Join-Path $RootDir "temp-media"
New-Item -ItemType Directory -Force -Path $AudioDir, $TempDir | Out-Null

function Download-Normalized($destName, $urlOrSearch) {
  $dest = Join-Path $AudioDir $destName
  if ((Test-Path -LiteralPath $dest) -and ((Get-Item -LiteralPath $dest).Length -gt 500000)) {
    Write-Host "Cached: $destName"
    return
  }
  $rawTpl = Join-Path $TempDir ("raw_" + [System.IO.Path]::GetFileNameWithoutExtension($destName) + ".%(ext)s")
  $rawMp3 = Join-Path $TempDir ("raw_" + $destName)
  Write-Host "Downloading $destName from $urlOrSearch ..."
  & yt-dlp --no-playlist --no-warnings -x --audio-format mp3 --audio-quality 2 -o $rawTpl $urlOrSearch | Out-Host
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $rawMp3)) {
    throw "Failed downloading $destName"
  }
  Write-Host "Normalizing $destName..."
  & ffmpeg -hide_banner -loglevel error -y -i $rawMp3 -af "loudnorm=I=-15:TP=-1.5:LRA=11" -c:a libmp3lame -b:a 192k $dest
  Remove-Item -LiteralPath $rawMp3 -Force -ErrorAction SilentlyContinue
}

# 1. Core tracks (preserve already normalized files)
Download-Normalized "01-runaway.mp3" "http://www.youtube.com/watch?v=EMnQwBTJnMM"
Download-Normalized "02-dark-fantasy.mp3" "http://www.youtube.com/watch?v=FADVigvXbXE"
Download-Normalized "03-power.mp3" "http://www.youtube.com/watch?v=chPDTUjnWgA"

# Migrate v2 numbering -> v3 numbering (04->05, 05->06)
$oldDevil = Join-Path $AudioDir "04-devil-in-a-new-dress.mp3"
$newDevil = Join-Path $AudioDir "05-devil-in-a-new-dress.mp3"
if ((Test-Path -LiteralPath $oldDevil) -and -not (Test-Path -LiteralPath $newDevil)) {
  Write-Host "Moving 04-devil-in-a-new-dress.mp3 -> 05-devil-in-a-new-dress.mp3"
  Move-Item -Force $oldDevil $newDevil
}
Download-Normalized "05-devil-in-a-new-dress.mp3" "http://www.youtube.com/watch?v=yW5DjagYfok"

$oldLost = Join-Path $AudioDir "05-lost-in-the-world.mp3"
$newLost = Join-Path $AudioDir "06-lost-in-the-world.mp3"
if ((Test-Path -LiteralPath $oldLost) -and -not (Test-Path -LiteralPath $newLost)) {
  Write-Host "Moving 05-lost-in-the-world.mp3 -> 06-lost-in-the-world.mp3"
  Move-Item -Force $oldLost $newLost
}
Download-Normalized "06-lost-in-the-world.mp3" "http://www.youtube.com/watch?v=4z5RRSMBAKE"

# 2. Ensure real single E6 piano note (00-runaway-note.mp3)
$noteOut = Join-Path $AudioDir "00-runaway-note.mp3"
$runawaySrc = Join-Path $AudioDir "01-runaway.mp3"
if (-not (Test-Path -LiteralPath $noteOut) -or ((Get-Item -LiteralPath $noteOut).Length -lt 5000)) {
  Write-Host "Extracting real E6 note -> 00-runaway-note.mp3..."
  & ffmpeg -hide_banner -loglevel error -y -ss 0.00 -i $runawaySrc -t 1.36 `
    -af "afade=t=out:st=1.24:d=0.12,loudnorm=I=-14:TP=-1.0:LRA=9" `
    -c:a libmp3lame -b:a 192k $noteOut
}

# 3. STITCH: All of the Lights (Interlude) final 6.2s -> All of the Lights brass explosion!
$aotlOut = Join-Path $AudioDir "04-all-of-the-lights.mp3"
if (-not (Test-Path -LiteralPath $aotlOut) -or ((Get-Item -LiteralPath $aotlOut).Length -lt 500000)) {
  $intTpl = Join-Path $TempDir "aotl_interlude.%(ext)s"
  $intMp3 = Join-Path $TempDir "aotl_interlude.mp3"
  $mainTpl = Join-Path $TempDir "aotl_main.%(ext)s"
  $mainMp3 = Join-Path $TempDir "aotl_main.mp3"

  Write-Host "Downloading All of the Lights (Interlude)..."
  & yt-dlp --no-playlist --no-warnings -x --audio-format mp3 --audio-quality 2 -o $intTpl "ytsearch1:Kanye West All of the Lights Interlude Topic" | Out-Host
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $intMp3)) {
    throw "Failed downloading All of the Lights (Interlude)."
  }

  Write-Host "Downloading All of the Lights (main track)..."
  & yt-dlp --no-playlist --no-warnings -x --audio-format mp3 --audio-quality 2 -o $mainTpl "http://www.youtube.com/watch?v=w2Yh9sxfTd8" | Out-Host
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $mainMp3)) {
    Write-Host "Fallback search for All of the Lights audio..."
    & yt-dlp --no-playlist --no-warnings -x --audio-format mp3 --audio-quality 2 -o $mainTpl "ytsearch1:Kanye West All of the Lights explicit audio" | Out-Host
  }
  if (-not (Test-Path -LiteralPath $mainMp3)) {
    throw "Failed downloading All of the Lights main track."
  }

  # Detect trailing silence end on Interlude & leading silence on main track
  $intDur = [double]("$(& ffprobe -v error -show_entries format=duration -of csv=p=0 $intMp3)".Trim())
  $intSil = & ffmpeg -hide_banner -i $intMp3 -af "silencedetect=noise=-42dB:d=0.15" -f null - 2>&1 | Select-String "silence_start" | Select-Object -Last 1
  $intEnd = $intDur
  if ($intSil -and $intSil.ToString() -match "silence_start:\s*([0-9.]+)") {
    $cand = [double]$Matches[1]
    if ($cand -gt ($intDur - 6.0)) { $intEnd = $cand }
  }
  $intStart = [math]::Max(0, $intEnd - 6.26)

  $mainSil = & ffmpeg -hide_banner -i $mainMp3 -t 5 -af "silencedetect=noise=-42dB:d=0.05" -f null - 2>&1 | Select-String "silence_end" | Select-Object -First 1
  $mainStart = 0.0
  if ($mainSil -and $mainSil.ToString() -match "silence_end:\s*([0-9.]+)") {
    $cand = [double]$Matches[1]
    if ($cand -lt 2.0) { $mainStart = [math]::Max(0, $cand - 0.02) }
  }

  Write-Host ("Splicing Interlude [{0:0.00}s..{1:0.00}s] -> AOTL [{2:0.00}s..] with 60ms acrossfade..." -f $intStart, $intEnd, $mainStart)
  $fc = "[0:a]atrim=start=$($intStart.ToString('F3',[cultureinfo]::InvariantCulture)):end=$($intEnd.ToString('F3',[cultureinfo]::InvariantCulture)),asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.18[a0];[1:a]atrim=start=$($mainStart.ToString('F3',[cultureinfo]::InvariantCulture)),asetpts=PTS-STARTPTS[a1];[a0][a1]acrossfade=d=0.06:c1=tri:c2=tri,loudnorm=I=-15:TP=-1.5:LRA=11[out]"
  & ffmpeg -hide_banner -loglevel error -y -i $intMp3 -i $mainMp3 -filter_complex $fc -map "[out]" -c:a libmp3lame -b:a 192k $aotlOut
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $aotlOut)) {
    throw "Failed splicing Interlude -> All of the Lights."
  }
  Write-Host "OK: 04-all-of-the-lights.mp3 created!"
}

# 4. RMS ENERGY SCANS FOR VERIFIED VIRAL CUE POINTS
Write-Host "=== TRACK DURATIONS ==="
Get-ChildItem $AudioDir -Filter "*.mp3" | Sort-Object Name | ForEach-Object {
  $d = & ffprobe -v error -show_entries format=duration -of csv=p=0 $_.FullName
  Write-Host ("{0} :: {1:0.0}s" -f $_.Name, [double]"$d".Trim())
}

Write-Host "=== 03-POWER DROP SCAN (14s-28s, lowpass 200Hz) ==="
for ($t = 14; $t -le 28; $t += 2) {
  $r = & ffmpeg -hide_banner -ss $t -t 2 -i (Join-Path $AudioDir "03-power.mp3") -af "lowpass=f=200,astats=metadata=0:reset=1" -f null - 2>&1 | Select-String "RMS level dB" | Select-Object -Last 1
  Write-Host ("  {0}s: {1}" -f $t, ($r -replace '.*RMS level dB:\s*',''))
}

Write-Host "=== 04-AOTL SPLICE CHECK (4.0s-9.0s) ==="
for ($ms = 4000; $ms -le 9000; $ms += 500) {
  $s = $ms / 1000.0
  $r = & ffmpeg -hide_banner -ss $s -t 0.5 -i $aotlOut -af "astats=metadata=0:reset=1" -f null - 2>&1 | Select-String "RMS level dB" | Select-Object -Last 1
  Write-Host ("  {0:0.0}s: {1}" -f $s, ($r -replace '.*RMS level dB:\s*',''))
}

Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
Write-Host "V3_AUDIO_DONE"
