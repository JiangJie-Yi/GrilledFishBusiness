param([switch]$DryRun, [int]$KeepDays = 3, [int]$DoneHours = 2, [int]$LogMB = 20, [string]$Proj = '')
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
#  - in the app's worktrees inside the project (.claude/worktrees/<name>: a side session's own checkout of the project), their last build
#    (dist/), idle, and once the worktree's work is all in main its own dev server's dependency cache (.vite*: a session's
#    vite.<name>.config.ts cacheDir), idle; and the ones whose work is all in main with nothing changed in them named with their size
#    (not removed here: archiving their sessions has the app take them away)
#  - side sessions' dev servers' dependency caches in the project's own node_modules (.vite-<name>: a worktree's node_modules is a link to
#    this one), idle, no node process running with that name (item 1259, 12-21: three of 28 MB left, the oldest from 12-01)
#  - Blender's own backups of the save before (*.blend1, not in git; the .blend and all its versions are) older than KeepDays days
# (item 1617, the owner's 「專案記得要減肥，目前到5G多」 on 12-13, 5.37 GB, 3.07 after the 00:05 run: five finished side sessions'
# worktrees 2.1 GB, nothing here having looked at them but their shots; the shots of some 25 items finished since 00:05 kept for having
# been written in the last 12 hours (DoneHours 2 now); a finished item's 656 MB the shell wouldn't take as a folder: scripts/to-bin.ps1)
# Prints one line: the project's size and file count before and after, and what each part did.
# (-Proj: another checkout, as in prune-shots.ps1)
if (-not $Proj) { $Proj = Split-Path -Parent $PSScriptRoot }
. (Join-Path $PSScriptRoot 'to-bin.ps1')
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
$parts += 'shots: ' + (& (Join-Path $PSScriptRoot 'prune-shots.ps1') -KeepDays $KeepDays -DoneHours $DoneHours -DryRun:$DryRun -Proj $Proj)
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
# (the app's worktrees inside the project: their builds and, their work in main, their dev servers' caches; the finished ones named)
$wtMB = 0; $wtLeft = 0; $wtDone = @()
foreach ($w in @(Get-ChildItem -LiteralPath (Join-Path $Proj '.claude\worktrees') -Directory -Force -ErrorAction SilentlyContinue)) {
  $head = git -C $w.FullName rev-parse -q --verify HEAD 2>$null
  $inMain = $false
  if ($head) { git -C $Proj merge-base --is-ancestor $head main 2>$null; $inMain = $LASTEXITCODE -eq 0 }
  foreach ($c in @(Get-ChildItem -LiteralPath $w.FullName -Directory -Force | Where-Object {
      -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -and ($_.Name -eq 'dist' -or ($inMain -and $_.Name -like '.vite*')) })) {
    $d = Get-Tree $c.FullName
    if (@($d | Where-Object { $_.LastWriteTime -ge $idle }).Count) { continue }
    if (-not $DryRun) { $wtLeft += Send-ToBin $c.FullName }
    $wtMB += Get-MB $d
  }
  if ($inMain -and -not (git -C $w.FullName status --porcelain --untracked-files=no 2>$null)) {
    $wtDone += '{0} {1:N0} MB' -f $w.Name, (Get-MB (Get-Tree $w.FullName))
  }
}
if ($wtMB) { $parts += ("worktrees' builds and caches: {0:N0} MB{1}" -f $wtMB, $(if ($wtLeft) { ", $wtLeft files left (in use)" } else { '' })) }
if ($wtDone.Count) { $parts += ('worktrees done (all in main; archiving their sessions takes them away): ' + ($wtDone -join ', ')) }
# (side sessions' dependency caches in the project's node_modules; .vite is the project's own dev server's, .vite-temp Vite's)
$run = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue | ForEach-Object { $_.CommandLine }) -join "`n"
$cMB = 0; $cLeft = 0
foreach ($c in @(Get-ChildItem -LiteralPath (Join-Path $Proj 'node_modules') -Directory -Force -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like '.vite-*' -and $_.Name -ne '.vite-temp' })) {
  $k = if ($c.Name -match '\d{3,}') { $Matches[0] } else { $c.Name.Substring(6) }
  $d = Get-Tree $c.FullName
  if ($run.Contains($k) -or @($d | Where-Object { $_.LastWriteTime -ge $idle }).Count) { continue }
  if (-not $DryRun) { $cLeft += Send-ToBin $c.FullName }
  $cMB += Get-MB $d
}
if ($cMB) { $parts += ("side sessions' caches in node_modules: {0:N0} MB{1}" -f $cMB, $(if ($cLeft) { ", $cLeft files left (in use)" } else { '' })) }
# (Blender's backups of the save before, the ones git doesn't have)
$b1 = @(git -C $Proj -c core.quotepath=off ls-files -o -- '*.blend1' | ForEach-Object { Get-Item -LiteralPath (Join-Path $Proj $_) -Force -ErrorAction SilentlyContinue } |
  Where-Object { $_.LastWriteTime -lt $cut })
if ($b1.Count) {
  if (-not $DryRun) { foreach ($f in $b1) { try { $FS::DeleteFile($f.FullName, $UI, $BIN) } catch { } } }
  $parts += ('blender backups: {0} files, {1:N0} MB' -f $b1.Count, (Get-MB $b1))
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
