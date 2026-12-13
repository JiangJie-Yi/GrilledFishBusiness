# Send-ToBin: a folder to the Recycle Bin (found again there), at once when the shell takes it so; when it won't ("This function is not
# supported on this system": every folder in the app's worktrees inside the project, .claude/worktrees/<name>, though each file in them goes;
# item 1617, 12-13: a finished item's 656 MB of shots in one left there each night, counted as in use; till1213's at times, item 1259), each
# thing in it the same way, down to the files. Returns how many files it couldn't move (held open). A junction (a worktree's node_modules,
# linked to the project's) is never gone into or moved. The folders it empties are removed. Dot-sourced by scripts/slim.ps1 and
# scripts/prune-shots.ps1.
Add-Type -AssemblyName Microsoft.VisualBasic
$FS = [Microsoft.VisualBasic.FileIO.FileSystem]
$UI = [Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs
$BIN = [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin
function Send-ToBin([string]$Dir) {
  if ((Get-Item -LiteralPath $Dir -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { return 1 }
  try { $FS::DeleteDirectory($Dir, $UI, $BIN); return 0 } catch { }
  $left = 0
  foreach ($c in @(Get-ChildItem -LiteralPath $Dir -Force)) {
    if ($c.Attributes -band [IO.FileAttributes]::ReparsePoint) { $left++ }
    elseif ($c.PSIsContainer) { $left += Send-ToBin $c.FullName }
    else { try { $FS::DeleteFile($c.FullName, $UI, $BIN) } catch { $left++ } }
  }
  try { if (-not @(Get-ChildItem -LiteralPath $Dir -Force).Count) { Remove-Item -LiteralPath $Dir -Force -ErrorAction Stop } } catch { }
  $left
}
