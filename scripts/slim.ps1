param([switch]$DryRun, [int]$KeepDays = 3, [int]$DoneHours = 12, [int]$LogMB = 20)
# The project's slimming (the owner's: item 851 「專案 4.01 GB 太大了!」 on 2026-11-29, and item 1259 「記得固定將專案減肥」 on 2026-12-07,
# a standing chore): run each night by scripts/nightly-push.mjs (before it pushes) and by hand, `npm run slim` (`npm run slim -- -DryRun`
# lists only). Only what's outside git and made again by itself, and none of it a window's still at (nothing written in it for DoneHours
# hours); all of it to the Recycle Bin (restorable from there; emptying it frees the disk), nothing deleted outright, no file git tracks:
#  - the probes' screenshots (shots/): scripts/prune-shots.ps1 (older than KeepDays days; a finished item's folder once it's idle)
#  - the dev server's log (logs/dev-server.log, which scripts/rename-folder.ps1's dev server writes: 0.2 GB by 12-06) over LogMB MB, idle
#    and nobody holding it open (a dev server still writing it keeps it)
#  - the last build (dist/: every `npm run build` makes it again), idle
#  - the probes' logs left in the project's root (*.log, not in git) older than KeepDays days
#  - git's objects packed into one (`git gc`) once there are over 2 packs or 1,000 loose ones: the history as it was (rewriting it, the
#    one way to make the 1.4 GB of old .blend versions in it smaller, isn't done: the fixed rules)
# Prints one line: the project's size and file count before and after, and what each part did.
$Proj = Split-Path -Parent $PSScriptRoot
Add-Type -AssemblyName Microsoft.VisualBasic
$FS = [Microsoft.VisualBasic.FileIO.FileSystem]
$UI = [Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs
$BIN = [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin
$idle = (Get-Date).AddHours(-$DoneHours)
$cut = (Get-Date).Date.AddDays(-$KeepDays)
function Get-Tree($p) { @(Get-ChildItem -LiteralPath $p -Recurse -File -Force -ErrorAction SilentlyContinue) }
function Get-MB($files) { [double](($files | Measure-Object Length -Sum).Sum) / 1MB }
# (held open by someone: it can't be opened by itself)
function Test-Free($p) { try { [IO.File]::Open($p, 'Open', 'ReadWrite', 'None').Dispose(); $true } catch { $false } }
function Get-Objects { $o = @{}; foreach ($l in (git -C $Proj count-objects -v)) { $k, $v = $l -split ': ', 2; $o[$k] = $v }; $o }
$all = Get-Tree $Proj
$before = @((Get-MB $all), $all.Count)
$parts = @()
# (the screenshots)
$parts += 'shots: ' + (& (Join-Path $PSScriptRoot 'prune-shots.ps1') -KeepDays $KeepDays -DoneHours $DoneHours -DryRun:$DryRun)
# (the dev server's log)
$log = Get-Item -LiteralPath (Join-Path $Proj 'logs\dev-server.log') -Force -ErrorAction SilentlyContinue
if ($log -and $log.Length -gt $LogMB * 1MB) {
  if ($log.LastWriteTime -ge $idle -or -not (Test-Free $log.FullName)) { $parts += ('dev-server.log: {0:N0} MB, in use' -f ($log.Length / 1MB)) }
  else {
    if (-not $DryRun) { try { $FS::DeleteFile($log.FullName, $UI, $BIN) } catch { $parts += 'dev-server.log: left (in use)' } }
    $parts += ('dev-server.log: {0:N0} MB' -f ($log.Length / 1MB))
  }
}
# (the last build)
$dist = Join-Path $Proj 'dist'
if (Test-Path -LiteralPath $dist) {
  $d = Get-Tree $dist
  if ($d.Count -and -not @($d | Where-Object { $_.LastWriteTime -ge $idle }).Count) {
    if (-not $DryRun) { try { $FS::DeleteDirectory($dist, $UI, $BIN) } catch { $parts += 'dist: left (in use)' } }
    $parts += ('dist: {0:N0} MB' -f (Get-MB $d))
  }
}
# (the root's old probe logs, none of them in git)
$inGit = @{}; foreach ($t in (git -C $Proj ls-files)) { if ($t -notmatch '/') { $inGit[$t] = 1 } }
$logs = @(Get-ChildItem -LiteralPath $Proj -Filter '*.log' -File -Force | Where-Object { $_.LastWriteTime -lt $cut -and -not $inGit.ContainsKey($_.Name) })
if ($logs.Count) {
  if (-not $DryRun) { foreach ($l in $logs) { try { $FS::DeleteFile($l.FullName, $UI, $BIN) } catch { } } }
  $parts += ('root logs: {0} files' -f $logs.Count)
}
# (git's objects)
$o = Get-Objects
if ([int]$o['packs'] -gt 2 -or [int]$o['count'] -gt 1000) {
  if ($DryRun) { $parts += ('git gc: {0} packs + {1} loose objects, {2:N0} MB' -f $o['packs'], $o['count'], ([double]$o['size-pack'] / 1KB)) }
  else {
    git -C $Proj gc --quiet *> $null
    $n = Get-Objects
    $parts += ('git gc: {0} packs + {1} loose objects -> {2} + {3}, {4:N0} -> {5:N0} MB' -f $o['packs'], $o['count'], $n['packs'], $n['count'],
      (([double]$o['size-pack'] + [double]$o['size']) / 1KB), (([double]$n['size-pack'] + [double]$n['size']) / 1KB))
  }
}
$all = Get-Tree $Proj
'project {0:N2} -> {1:N2} GB, {2:N0} -> {3:N0} files{4}; {5}' -f ($before[0] / 1KB), ((Get-MB $all) / 1KB), $before[1], $all.Count,
  $(if ($DryRun) { ' (dry run: nothing moved)' } else { '' }), ($parts -join '; ')
