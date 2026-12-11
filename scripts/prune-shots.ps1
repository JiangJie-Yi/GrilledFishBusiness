param([int]$KeepDays = 3, [int]$DoneHours = 12, [switch]$DryRun)
# The probes' screenshots (shots/, not in git) older than KeepDays days sent to the Recycle Bin (the owner's, item 851, 2026-11-29: the project
# was 4.01 GB, 1.9 GB of it these; 「今天以前的截圖＋紀錄檔」 cleared then, and from then on what's over three days old each night): a folder whose
# files are all that old as one, the rest file by file; the folders left empty removed. Run by scripts/slim.ps1 (each night from
# scripts/nightly-push.mjs, and `npm run slim`); by hand alone:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prune-shots.ps1 [-KeepDays 3] [-DoneHours 12] [-DryRun]
# (item 1259, the owner's 「記得固定將專案減肥」 on 12-07, the project at 3.11 GB again: three days of these were 0.88 GB of it, the windows
# making a few hundred MB of them a day now) and a finished item's folder as one once nothing's been written in it for DoneHours hours: its
# item is the number its name ends in (till1213: 1213), finished when its row in TASKS.md says so (its status starting 完成) or it's been
# moved to docs/archive/TASKS-done.md; kept while a picture in it is named for an item still open (emblem1228's before1246-*: another
# item's before-shots).
# (item 1505, the owner's 「專案越來越肥」 again on 12-12, the project at 4.62 GB: 1.59 GB of it these, 1.4 GB of that finished items' folders
# this had never taken: its item's number not at its name's end (1409till, close1349shot), or a number in a picture's name read as an open
# item's (after-0.800-d: 800, perch-004: 4). Now the one number in the folder's name wherever it is, and of the pictures' names none that's
# part of a decimal or begins with 0. And the shots in the worktrees the app keeps inside the project (.claude/worktrees/<name>/shots: a
# window's own copy of it, its probes writing there, 0.85 GB then), by the same rules.)
# Prints one line: how many files and MB went (how many finished items' folders), how many couldn't (a file in use is left where it is).
$Proj = Split-Path -Parent $PSScriptRoot
$Roots = @(@(Join-Path $Proj 'shots') + @(Get-ChildItem -LiteralPath (Join-Path $Proj '.claude\worktrees') -Directory -Force -ErrorAction SilentlyContinue |
  ForEach-Object { Join-Path $_.FullName 'shots' }) | Where-Object { Test-Path -LiteralPath $_ })
if (-not $Roots.Count) { '0 files, 0 MB (no shots folder)'; exit 0 }
Add-Type -AssemblyName Microsoft.VisualBasic
$FS = [Microsoft.VisualBasic.FileIO.FileSystem]
$UI = [Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs
$BIN = [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin
$cut = (Get-Date).Date.AddDays(-$KeepDays)
$idle = (Get-Date).AddHours(-$DoneHours)
# (the items from the task lists' rows, "| <n> | <task> | <status> |": TASKS.md's open unless their status starts with 完成 (its code
# points here: this file has no BOM, Windows PowerShell would read it as the system's code page); the archive's all finished)
$FINISHED = [string][char]0x5B8C + [char]0x6210
$done = @{}; $open = @{}
foreach ($list in 'docs\archive\TASKS-done.md', 'TASKS.md') {
  $p = Join-Path $Proj $list
  if (-not (Test-Path -LiteralPath $p)) { continue }
  foreach ($l in [IO.File]::ReadAllLines($p, [Text.Encoding]::UTF8)) {
    if ($l -notmatch '^\| (\d+) \|') { continue }
    $n = [int]$Matches[1]; $c = $l.Split('|')
    if ($list -eq 'TASKS.md' -and -not ($c.Count -in 5, 6 -and $c[3].Trim().StartsWith($FINISHED))) { $open[$n] = 1; $done.Remove($n) }
    else { $done[$n] = 1; $open.Remove($n) }
  }
}
$files = 0; $bytes = 0; $failed = 0; $items = 0
foreach ($e in @($Roots | ForEach-Object { Get-ChildItem -LiteralPath $_ -Force })) {
  if ($e.PSIsContainer) {
    $all = @(Get-ChildItem -LiteralPath $e.FullName -Recurse -File -Force)
    $old = @($all | Where-Object { $_.LastWriteTime -lt $cut })
    # (a finished item's, nothing written in it lately, nothing in it for an item still open: all of it)
    if ($all.Count -gt $old.Count -and $e.Name -match '^\D*(\d{3,4})\D*$' -and $done.ContainsKey([int]$Matches[1]) -and
        -not @($all | Where-Object { $_.LastWriteTime -ge $idle }).Count -and
        -not @($all | ForEach-Object { [regex]::Matches($_.FullName.Substring($e.FullName.Length), '(?<!\d|\d\.)[1-9]\d{2,3}(?!\d|\.\d)') } |
          Where-Object { $open.ContainsKey([int]$_.Value) }).Count) {
      $old = $all; $items++
    }
    if ($old.Count -eq 0) { continue }
    $sum = ($old | Measure-Object Length -Sum).Sum
    if ($old.Count -eq $all.Count) {
      # (a folder at once can be refused by the shell, "This function is not supported on this system" (item 1259, 12-07: till1213's 159
      # files, 136 MB, while each of its four subfolders went): then its subfolders one at a time and its own files; what's left counted)
      if (-not $DryRun) {
        try { $FS::DeleteDirectory($e.FullName, $UI, $BIN) } catch {
          $left = 0
          foreach ($c in Get-ChildItem -LiteralPath $e.FullName -Force) {
            try { if ($c.PSIsContainer) { $FS::DeleteDirectory($c.FullName, $UI, $BIN) } else { $FS::DeleteFile($c.FullName, $UI, $BIN) } }
            catch { $left += @(if ($c.PSIsContainer) { Get-ChildItem -LiteralPath $c.FullName -Recurse -File -Force } else { $c }).Count }
          }
          if ($left) {
            $gone = @($old | Where-Object { -not (Test-Path -LiteralPath $_.FullName) })
            $failed += $left; $files += $gone.Count; $bytes += ($gone | Measure-Object Length -Sum).Sum
            continue
          }
        }
      }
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
  Get-ChildItem -LiteralPath $Roots -Recurse -Directory -Force | Sort-Object { $_.FullName.Length } -Descending |
    Where-Object { -not (Get-ChildItem -LiteralPath $_.FullName -Force) } | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force }
}
"{0} files, {1:N0} MB to the Recycle Bin{2} ({5} finished items' folders), {3} left (in use); older than {4:yyyy-MM-dd}" -f $files, ($bytes / 1MB), $(if ($DryRun) { ' (dry run)' } else { '' }), $failed, $cut, $items
