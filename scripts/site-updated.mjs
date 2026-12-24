// Is what's on GitHub on the site too? (item 1911, the owner's 'add it': looked at after the nightly push, scripts/nightly-push.mjs.) GitHub tests and builds
// every push once more, on Linux, before it goes up, and tells nobody when that fails: 11 runs in a row, 12-22 to 12-24, left the site on an old version while
// the log here said 'pushed'. By hand: node scripts/site-updated.mjs [a commit's whole hash]
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** how often GitHub's asked (ms), and how long it may take to begin on a push */
const ASK_MS = 20_000, BEGIN_MS = 3 * 60_000

/**
 * Waits for GitHub's run on the commit `sha`, till `until` on the clock `now`, and says how it ended: `ok` true (it's on the site), false (it isn't; `at`, where
 * it stopped) or null (not known yet: GitHub's still at it, or can't be asked). `line` is for the log. What GitHub's asked with (`github`, below) is handed in.
 */
export async function siteUpdated({ sha, run, stoppedAt, newest, now, sleep, until }) {
  for (let from = now(); ;) {
    const name = sha.slice(0, 9), not = (at) => ({ ok: false, at, line: `site: NOT updated (${name}): ${at}` })
    let r = null, trouble = ''
    try {
      r = run(sha)
      if (r?.status === 'completed') {
        if (r.conclusion === 'success') return { ok: true, line: `site: updated (${name})` }
        // (called off: a newer push took its place, and that one's what to wait for)
        const next = r.conclusion === 'cancelled' ? newest() : sha
        if (next === sha) return not(stoppedAt(r))
        sha = next
        from = now()
        continue
      }
    } catch (e) { trouble = String(e.stderr || e.message).trim().split('\n')[0] }
    if (!r && !trouble && now() - from >= BEGIN_MS) return not('GitHub began no deployment for it')
    if (now() >= until) return { ok: null, line: `site: not known yet (${name}): ${trouble ? `GitHub can't be asked, ${trouble}` : 'GitHub is still at it'}` }
    await sleep(ASK_MS)
  }
}

/** the tests that failed, each once, out of a run's log (gh writes its colours as ^[[31m): 'files-in.test.ts 五件東西的模型一個一個到' */
export function failedTests(log) {
  const lines = log.replace(/(?:\u001b|\^\[)\[[0-9;]*m/g, '').matchAll(/ FAIL +(?:\S*\/)?(\S+\.test\.tsx?)(.*)/g)
  return [...new Set([...lines].map(([, file, name]) => `${file} ${name.split(' > ').pop().replace('Scenario: ', '')}`.trim()))]
}

/** what GitHub's asked with: its own tool, gh, signed in as the owner */
export function github(cwd) {
  const told = (tool, ...a) => execFileSync(tool, a, { cwd, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 2 ** 28, timeout: 60_000 }).toString().trim()
  return {
    run: (sha) => JSON.parse(told('gh', 'run', 'list', '--workflow', 'deploy.yml', '--commit', sha, '--limit', '1', '--json', 'databaseId,status,conclusion'))[0] ?? null,
    newest: () => { told('git', 'fetch', 'origin'); return told('git', 'rev-parse', 'origin/main') },
    stoppedAt: ({ databaseId, conclusion }) => {
      const id = String(databaseId)
      try {
        const step = JSON.parse(told('gh', 'run', 'view', id, '--json', 'jobs')).jobs.flatMap((j) => j.steps).find((s) => s.conclusion === 'failure').name.replace('Run ', '')
        const tests = failedTests(told('gh', 'run', 'view', id, '--log-failed'))
        return `${step} failed: ${tests.length ? tests.slice(0, 3).join(' | ') + (tests.length > 3 ? ` and ${tests.length - 3} more` : '') : `see gh run view ${id} --log-failed`}`
      } catch { return `${conclusion}: see gh run view ${id}` }
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const g = github(join(dirname(fileURLToPath(import.meta.url)), '..'))
  const { ok, line } = await siteUpdated({ sha: process.argv[2] ?? g.newest(), ...g, now: Date.now, sleep: wait, until: Date.now() + 15 * 60_000 })
  console.log(line)
  if (ok === false) process.exitCode = 1
}
