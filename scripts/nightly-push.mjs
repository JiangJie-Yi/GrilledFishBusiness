// The nightly push (the owner's: after midnight, if there's anything new, it goes up by itself): run by a Windows scheduled task each night
// at 00:05 (scripts/nightly-push-task.ps1 sets it up). If this machine's main has commits GitHub's hasn't, the tests are run and, only if
// they pass, main is pushed (which deploys the site, its version up 0.01). Nothing new, or a test failing: nothing's pushed. Uncommitted
// changes are never committed by it. Then it's seen whether the site was updated (item 1911). Each run leaves its lines in logs/nightly-push.log.
import { execFileSync, execSync } from 'node:child_process'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { github, siteUpdated } from './site-updated.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const log = (line) => {
  mkdirSync(join(root, 'logs'), { recursive: true })
  appendFileSync(join(root, 'logs', 'nightly-push.log'), `${new Date().toISOString()} ${line}\n`)
  console.log(line)
}
const sh = (cmd) => execSync(cmd, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim()
/** (item 1911) the site's left behind: told on the owner's screen too, as a line in a log nobody reads went unseen for two days */
const missed = (line, text) => {
  log(line)
  const says = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'scripts', 'notify.ps1'), '烤魚店的網站沒有更新', `${text}本機的遊戲不受影響，跟 Claude 說「網站沒更新」就會處理。`]
  try { execFileSync('powershell', says, { stdio: 'ignore', timeout: 30_000 }) } catch { /* (the log has it) */ }
}

// (the owner's, item 851: the probes' screenshots in shots/ kept three days, what's older sent to the Recycle Bin first thing each night,
// whatever the push does after; item 1259, the owner's 'remember to slim the project, regularly': the whole slimming now, scripts/slim.ps1
// (a finished item's screenshots once idle too, the dev server's idle log, the last build, the root's old logs, git's packs), still all to
// the Recycle Bin and before the push; its line has the project's size before and after)
try {
  log(`slim: ${sh('powershell -NoProfile -ExecutionPolicy Bypass -File scripts/slim.ps1')}`)
} catch (e) {
  log(`slim: not done (${String(e.stderr ?? e.message).split('\n')[0]})`)
}

let ahead = 0
try {
  const waiting = () => Number(sh('git rev-list --count origin/main..main'))
  ahead = waiting()
  sh('git fetch origin')
  ahead = waiting()
  const behind = Number(sh('git rev-list --count main..origin/main'))
  if (behind > 0) {
    missed(`skipped: GitHub's main has ${behind} commit(s) this machine hasn't (pull first)`, '今晚沒有推：GitHub 上有這台電腦沒有的提交。')
    process.exit(0)
  }
  if (ahead === 0) log('nothing new to push')
  else {
    try {
      sh('npm test')
    } catch (e) {
      missed(`skipped: npm test failed (${ahead} commit(s) waiting): ${String(e.stdout ?? e.message).split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 3).join(' | ')}`, '今晚沒有推：這台電腦上的測試沒過。')
      process.exit(1)
    }
    // (DRY=1: everything but the push, to try it)
    if (process.env.DRY) log(`dry run: would push ${ahead} commit(s)`)
    else {
      sh('git push origin main')
      log(`pushed ${ahead} commit(s): ${sh('git log -1 --format=%h')}`)
    }
  }
} catch (e) {
  const line = `failed: ${String(e.stderr ?? e.message).split('\n')[0]}`
  if (ahead > 0) missed(line, '今晚沒有推成功。')
  else log(line)
  process.exit(1)
}

// (item 1911) on GitHub, but on the site? Looked at on a night with nothing to push too: the last push may have been by day. The scheduler ends this script 20
// minutes after it began, so it waits till the 17th (GitHub takes about 6), and what isn't known by then is seen the night after
try {
  const until = Date.now() + (17 * 60 - process.uptime()) * 1000
  const { ok, at, line } = await siteUpdated({ sha: sh('git rev-parse origin/main'), ...github(root), now: Date.now, sleep, until })
  const step = { 'npm ci': '安裝', 'npm test': '測試', 'npm run build': '打包' }[at?.split(' failed')[0]] ?? '上架'
  if (ok === false) { missed(line, `已經推上 GitHub，但那邊的${step}沒過，網站還是舊的。`); process.exitCode = 1 } else log(line)
} catch (e) {
  log(`site: couldn't look (${String(e.stderr ?? e.message).split('\n')[0]})`)
}
