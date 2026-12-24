import { expect } from 'vitest'
import { failedTests, siteUpdated } from '../../scripts/site-updated.mjs'
import { feature, scenario } from './bdd'

feature('半夜推上去以後，看網站有沒有更新成功（第 1911 項，店主：「加上去」）', () => {
  const MIN = 60_000, PUSHED = 'aaaaaaaaa111', NEWER = 'bbbbbbbbb222'
  const at = (status: string, conclusion = '') => ({ databaseId: 7, status, conclusion })
  /** a night: `says` is what GitHub has to say of a commit so many minutes after the push; the clock goes on as it's waited on */
  const night = (w: Record<string, any>, says: (min: number, sha: string) => unknown) => {
    w.t = 0
    w.newest = PUSHED
    w.wait = async () => {
      w.out = await siteUpdated({
        sha: PUSHED, run: (sha: string) => says(w.t / MIN, sha), stoppedAt: () => 'npm test failed: files-in.test.ts 五件東西的模型一個一個到', newest: () => w.newest,
        now: () => w.t, sleep: async (ms: number) => { w.t += ms }, until: 15 * MIN,
      })
    }
  }

  scenario('GitHub 測試、打包、上架都過', ({ given, when, then, and }) => {
    given('推上去半分鐘後 GitHub 開始做，第六分鐘做完', (w) => { night(w, (min) => min < 0.5 ? null : min < 1 ? at('queued') : min < 6 ? at('in_progress') : at('completed', 'success')) })
    when('推完等它', async (w) => { await w.wait() })
    then('寫下網站更新了、是哪個提交', (w) => { expect(w.out).toEqual({ ok: true, line: 'site: updated (aaaaaaaaa)' }) })
    and('一做完就知道，不等到最後', (w) => { expect(w.t).toBeLessThan(6.5 * MIN) })
  })

  scenario('GitHub 那邊的測試沒過', ({ given, when, then }) => {
    given('第二分鐘停在測試', (w) => { night(w, (min) => min < 2 ? at('in_progress') : at('completed', 'failure')) })
    when('推完等它', async (w) => { await w.wait() })
    then('說網站沒有更新、停在哪裡', (w) => {
      expect(w.out.ok).toBe(false)
      expect(w.out.line).toBe('site: NOT updated (aaaaaaaaa): npm test failed: files-in.test.ts 五件東西的模型一個一個到')
    })
  })

  scenario('到了時間還沒做完', ({ given, when, then, and }) => {
    given('GitHub 今晚特別慢', (w) => { night(w, () => at('in_progress')) })
    when('推完等它', async (w) => { await w.wait() })
    then('不說成功也不說失敗，隔天再看', (w) => { expect(w.out).toEqual({ ok: null, line: 'site: not known yet (aaaaaaaaa): GitHub is still at it' }) })
    and('趕在排程被 Windows 停掉以前結束', (w) => { expect(w.t).toBeLessThanOrEqual(15.5 * MIN) })
  })

  scenario('網路斷了一下', ({ given, when, then }) => {
    given('前兩分鐘連不上 GitHub', (w) => { night(w, (min) => { if (min < 2) throw new Error('error connecting to api.github.com\ncheck your internet connection'); return at('completed', 'success') }) })
    when('推完等它', async (w) => { await w.wait() })
    then('連上以後照樣知道結果', (w) => { expect(w.out.ok).toBe(true) })
  })

  scenario('整晚連不上 GitHub', ({ given, when, then }) => {
    given('一直連不上', (w) => { night(w, () => { throw new Error('error connecting to api.github.com\ncheck your internet connection') }) })
    when('推完等它', async (w) => { await w.wait() })
    then('說不知道和原因，不當成網站沒更新', (w) => { expect(w.out).toEqual({ ok: null, line: "site: not known yet (aaaaaaaaa): GitHub can't be asked, error connecting to api.github.com" }) })
  })

  scenario('GitHub 根本沒有開始做', ({ given, when, then, and }) => {
    given('推上去了，GitHub 一直沒有動靜', (w) => { night(w, () => null) })
    when('推完等它', async (w) => { await w.wait() })
    then('說網站沒有更新', (w) => { expect(w.out.ok).toBe(false); expect(w.out.line).toContain('began no deployment') })
    and('三分鐘就知道', (w) => { expect(w.t).toBeLessThan(3.5 * MIN) })
  })

  scenario('等的時候又有新的推上去', ({ given, when, then }) => {
    given('第四分鐘有更新的提交，舊的那次被取消，新的一分鐘後才開始、第十分鐘做完', (w) => {
      night(w, (min, sha) => {
        if (min >= 4) w.newest = NEWER
        if (sha === PUSHED) return min < 4 ? at('in_progress') : at('completed', 'cancelled')
        return min < 5 ? null : min < 10 ? at('in_progress') : at('completed', 'success')
      })
    })
    when('推完等它', async (w) => { await w.wait() })
    then('改等新的那次', (w) => { expect(w.out).toEqual({ ok: true, line: 'site: updated (bbbbbbbbb)' }) })
  })

  scenario('從 GitHub 的紀錄裡找出沒過的測試', ({ given, when, then }) => {
    given('一份紀錄：顏色記號寫成 ^[[31m，同一項出現兩次', (w) => {
      const fail = (name: string) => `build\tRun npm test\t2026-12-23T16:10:31.6150706Z ^[[41m^[[1m FAIL ^[[22m^[[49m tests/bdd/files-in.test.ts^[[2m > ^[[22mFeature: 店裡的東西等檔案到齊^[[2m > ^[[22mScenario: ${name}`
      w.log = ['build\tRun npm test\t2026-12-23T16:08:55.1Z  ^[[32m✓^[[39m tests/bdd/mirror-programs.test.ts', fail('五件東西的模型一個一個到'), 'AssertionError: [Then 整間店一起出現]', fail('沒有這道等待的話（原本的樣子）'), fail('五件東西的模型一個一個到')].join('\n')
    })
    when('找一遍', (w) => { w.found = failedTests(w.log) })
    then('每一項一次：檔名和情境', (w) => { expect(w.found).toEqual(['files-in.test.ts 五件東西的模型一個一個到', 'files-in.test.ts 沒有這道等待的話（原本的樣子）']) })
  })
})
