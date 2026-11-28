param([int]$KeepDays = 3, [switch]$DryRun)
# The probes' screenshots (shots/, not in git) older than KeepDays days sent to the Recycle Bin (the owner's, item 851, 2026-11-29: the project
# was 4.01 GB, 1.9 GB of it these; 「今天以前的截圖＋紀錄檔」 cleared then, and from then on what's over three days old each night): a folder whose
# files are all that old as one, the rest file by file; the folders left empty removed. Run by scripts/nightly-push.mjs each night; by hand:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prune-shots.ps1 [-KeepDays 3] [-DryRun]
# Prints one line: how many files and MB went, how many couldn't (a file in use is left where it is).
$Root = Join-Path (Split-Path -Parent $PSScriptRoot) 'shots'
if (-not (Test-Path -LiteralPath $Root)) { '0 files, 0 MB (no shots folder)'; exit 0 }
Add-Type -AssemblyName Microsoft.VisualBasic
$FS = [Microsoft.VisualBasic.FileIO.FileSystem]
$UI = [Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs
$BIN = [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin
$cut = (Get-Date).Date.AddDays(-$KeepDays)
$files = 0; $bytes = 0; $failed = 0
foreach ($e in Get-ChildItem -LiteralPath $Root -Force) {
  if ($e.PSIsContainer) {
    $all = @(Get-ChildItem -LiteralPath $e.FullName -Recurse -File -Force)
    $old = @($all | Where-Object { $_.LastWriteTime -lt $cut })
    if ($old.Count -eq 0) { continue }
    $sum = ($old | Measure-Object Length -Sum).Sum
    if ($old.Count -eq $all.Count) {
      if (-not $DryRun) { try { $FS::DeleteDirectory($e.FullName, $UI, $BIN) } catch { $failed += $old.Count; continue } }
      $files += $old.Count; $bytes += $sum
    } else {
      foreach ($f in $old) {
        if (-not $DryRun) { try { $FS::DeleteFile($f.FullName, $UI, $BIN) } catch { $failed++; continue } }
        $files++; $bytes += $f.Length
      }
    }
  } elseif ($e.LastWriteTime -lt $cut) {
    if (-not $DryRun) { try { $FS::DeleteFile($e.FullName, $UI, $BIN) } catch { $failed++; continue } }
    $files++; $bytes += $e.Length
  }
}
if (-not $DryRun) {
  Get-ChildItem -LiteralPath $Root -Recurse -Directory -Force | Sort-Object { $_.FullName.Length } -Descending |
    Where-Object { -not (Get-ChildItem -LiteralPath $_.FullName -Force) } | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force }
}
"{0} files, {1:N0} MB to the Recycle Bin{2}, {3} left (in use); older than {4:yyyy-MM-dd}" -f $files, ($bytes / 1MB), $(if ($DryRun) { ' (dry run)' } else { '' }), $failed, $cut
