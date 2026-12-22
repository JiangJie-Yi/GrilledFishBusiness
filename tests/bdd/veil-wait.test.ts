import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { soon } from '@/scene/render/Later'
import { VEIL_LOOK_MS, veilLook, type VeilNow } from '@/game/system/veilWait'

/** the loading screen's looks, one every VEIL_LOOK_MS, each told how the loading stands then; what each said */
const looks = (n: number, at: (ms: number) => Partial<VeilNow>, shop = true) => {
  const w = { held: 0, idle: 0 }
  return Array.from({ length: n }, (_, i) => veilLook(w, { total: 270, allIn: false, waiting: 1, shop, ...at((i + 1) * VEIL_LOOK_MS) }))
}
const IN = { allIn: true, waiting: 0 }
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

feature('店全部就緒，載入畫面就掀開，不多等（第 1833 項，店主：「希望在各個平台的 PC 或筆電上都可以跑得很流暢」）', () => {
  scenario('最後一樣東西就緒之後', ({ given, when, then, and }) => {
    given('店在第 1 秒全部就緒', (w) => { w.at = (ms: number) => (ms > 1000 ? IN : {}) })
    when('載入畫面照它的節奏一直看', (w) => { w.said = looks(14, w.at) })
    then('就緒之前一直等', (w) => { expect(w.said.slice(0, 10)).toEqual(Array(10).fill('wait')) })
    and('就緒後第一次看到，先叫店裡趁畫面還蓋著把東西合併好', (w) => { expect(w.said[10]).toBe('ready') })
    and('再看一次就掀開：就緒後最多 0.2 秒（原本要 0.5 到 0.75 秒）', (w) => { expect(w.said[11]).toBe('lift') })
  })

  scenario('才說就緒，又有東西要載：從頭算', ({ when, then }) => {
    when('第 0.3 秒看起來就緒，第 0.4 秒又有檔案在載，第 0.5 秒起真的就緒', (w) => { w.said = looks(6, (ms) => (ms === 300 || ms >= 500 ? IN : {})) })
    then('不會在中間掀開', (w) => { expect(w.said).toEqual(['wait', 'wait', 'ready', 'wait', 'ready', 'lift']) })
  })

  scenario('店分三批進來，瀏覽器一直忙著送圖、沒有空檔', ({ given, when, then }) => {
    given('一個從頭忙到尾的瀏覽器：要等空檔的事，都拖到最後期限才做', (w) => {
      vi.useFakeTimers()
      vi.stubGlobal('window', { requestIdleCallback: (f: () => void, o?: { timeout: number }) => { if (o) setTimeout(f, o.timeout) } })
      w.t0 = Date.now(); w.at = []
    })
    when('三批一批接一批', async (w) => {
      const come = (n: number) => soon(() => { w.at.push(Date.now() - w.t0); if (n < 3) come(n + 1) })
      come(1)
      await vi.advanceTimersByTimeAsync(10000)
    })
    then('0.2 秒內就都進來了（原本一批最多等 1.5 秒，三批 4.5 秒）', (w) => { expect(w.at).toHaveLength(3); expect(w.at[2]).toBeLessThanOrEqual(200) })
  })

  scenario('沒有立體店面的頁面照舊', ({ then, and }) => {
    then('檔案都到了，等 0.6 秒才掀開（一批檔案與下一批之間的空檔不算）', () => {
      expect(looks(6, () => IN, false)).toEqual(['ready', 'ready', 'ready', 'ready', 'ready', 'lift'])
    })
    and('什麼都不必載的頁面，3 秒後掀開', () => {
      const said = looks(30, () => ({ total: 0, allIn: false, waiting: 0 }), false)
      expect(said.indexOf('lift')).toBe(29)
    })
    and('有立體店面、檔案還沒開始載，不會自己掀開', () => { expect(looks(60, () => ({ total: 0, waiting: 0 }))).not.toContain('lift') })
  })
})
