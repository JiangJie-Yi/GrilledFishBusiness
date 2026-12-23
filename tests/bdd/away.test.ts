import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AWAY_PACE, awayGone, awaySteps, timerBook, type NativeTimers } from '@/game/system/awayPace'

/** a browser's timers on a clock of the test's own: `late(ms)`: put away, they're looked at once every so often only */
function browser() {
  const on = new Map<number, { fn: () => void; due: number; ms: number; every: boolean }>()
  const b = {
    now: 0, id: 0, errors: [] as unknown[], look: 1,
    on,
    nat: null as unknown as NativeTimers,
    /** `ms` gone by, a thousandth of a second at a time: its own timers run (looked at every `look` ms), and `each` */
    pass(ms: number, each?: () => void) {
      for (let k = 0; k < ms; k++) {
        b.now++
        if (b.now % b.look === 0) for (const [id, t] of [...on]) {
          if (!on.has(id) || t.due > b.now) continue
          if (t.every) t.due = b.now + t.ms
          else on.delete(id)
          t.fn()
        }
        each?.()
      }
    },
  }
  const wait = (ms: unknown) => Math.max(0, Number(ms) || 0)
  const set = (every: boolean) => (fn: () => void, ms: unknown) => { const w = Math.max(every ? 4 : 0, wait(ms)); on.set(++b.id, { fn, due: b.now + w, ms: w, every }); return b.id }
  b.nat = { setTimeout: set(false), setInterval: set(true), clear: (id) => { on.delete(id!) }, now: () => b.now, report: (e) => b.errors.push(e), self: { name: 'window' } }
  return b
}
/** the worker's word every 50 ms */
const words = (w: Record<string, any>) => () => { if (w.b.now % AWAY_PACE.EVERY_MS === 0) w.t.run() }
const hide = (w: Record<string, any>) => { w.b.look = 1000; w.t.away(true) }
const show = (w: Record<string, any>) => { w.b.look = 1; w.t.away(false) }
const shop = (w: Record<string, any>) => { w.b = browser(); w.t = timerBook(w.b.nat); w.at = [] as number[] }

feature('切換視窗，背景照樣營業（第 1872 項，店主：「切換視窗，在背景模式下遊戲也繼續運行。」）', () => {
  scenario('背景走的步長跟平常差不多，真的過了多久就走多久', ({ given, when, then, and }) => {
    given('分頁藏起來，Worker 每 50 毫秒說一聲，有時早有時晚', (w) => { w.told = Array.from({ length: 1200 }, (_, i) => (i % 3 === 0 ? 38 : i % 3 === 1 ? 61 : 51)) })
    when('一分鐘過去，一倍速與二倍速', (w) => {
      w.run = (speed: number) => { let owed = 0, n = 0; for (const ms of w.told) { const s = awaySteps(owed, awayGone(ms), speed); owed = s.owed; n += s.n } return n * AWAY_PACE.STEP_S }
    })
    then('一倍速走了一分鐘', (w) => { expect(Math.abs(w.run(1) - 60)).toBeLessThan(0.06) })
    and('二倍速走了兩分鐘', (w) => { expect(Math.abs(w.run(2) - 120)).toBeLessThan(0.06) })
    and('每一步不超過 0.05 秒，炭、門、布簾都收得下', () => { expect(AWAY_PACE.STEP_S).toBeLessThanOrEqual(0.05) })
  })
  scenario('Worker 被瀏覽器壓到一秒一次，也補得回來；電腦睡了一小時，不追', ({ then, and }) => {
    then('一秒沒說話，一次走 20 步', () => { expect(awaySteps(0, awayGone(1000), 1).n).toBe(20) })
    and('一小時沒說話，只走 1.5 秒', () => { expect(awaySteps(0, awayGone(3600e3), 1).n * AWAY_PACE.STEP_S).toBeCloseTo(AWAY_PACE.MOST_S) })
  })
  scenario('遊戲暫停時切走，一步都不走', ({ then }) => {
    then('編輯模式、結算表蓋著，速度 0', () => { expect(awaySteps(0.04, 1, 0)).toEqual({ n: 0, owed: 0 }) })
  })

  scenario('前景的計時器完全是瀏覽器自己的', ({ given, then, and }) => {
    given('一間開著的店', shop)
    then('回傳的號碼就是瀏覽器給的', (w) => { const id = w.t.setTimeout(() => {}, 10); expect(id).toBe(w.b.id); expect(w.b.on.has(id)).toBe(true) })
    and('多給的參數照樣交給函式，this 是 window', (w) => {
      w.t.setTimeout(function (this: unknown, ...a: unknown[]) { w.got = [this, ...a] }, 5, 'a', 2)
      w.b.pass(6)
      expect(w.got).toEqual([w.b.nat.self, 'a', 2])
    })
    and('clearTimeout 清得掉 setInterval 的，clearInterval 清得掉 setTimeout 的', (w) => {
      let n = 0
      w.t.clearTimeout(w.t.setInterval(() => n++, 10))
      w.t.clearInterval(w.t.setTimeout(() => n++, 10))
      w.b.pass(50)
      expect(n).toBe(0)
      expect(w.b.on.size).toBe(0)
    })
    and('清不存在的號碼、沒給號碼，都沒事', (w) => { w.t.clearTimeout(undefined); w.t.clearInterval(99999); w.t.clearTimeout(null) })
    and('沒給時間當 0，跑過的不留在簿子上', (w) => { let n = 0; w.t.setTimeout(() => n++); w.b.pass(2); expect(n).toBe(1); expect(w.t.size()).toBe(0) })
    and('在自己裡面清掉自己，就不再跑', (w) => { let n = 0; const id = w.t.setInterval(() => { if (++n === 2) w.t.clearInterval(id) }, 10); w.b.pass(100); expect(n).toBe(2) })
  })
  scenario('藏起來時一秒的時鐘、0.2 秒的炭火照樣準時', ({ given, when, then, and }) => {
    given('時鐘每秒一次，炭火每 0.2 秒一次', (w) => { shop(w); w.clock = 0; w.fire = 0; w.t.setInterval(() => w.clock++, 1000); w.t.setInterval(() => w.fire++, 200) })
    when('開 10.4 秒後切走 60 秒，再回來 10 秒', (w) => { w.b.pass(10400); hide(w); w.b.pass(60000, words(w)); show(w); w.b.pass(10000) })
    then('時鐘走了 80 下', (w) => { expect(w.clock).toBe(80) })
    and('炭火燒了 402 下，前後差不到一下', (w) => { expect(Math.abs(w.fire - 402)).toBeLessThanOrEqual(1) })
  })
  scenario('切換的那一刻，同一個計時器不跑兩次、也不漏', ({ given, when, then, and }) => {
    given('每一種時間點都切一次：計時器 1 秒，藏起來與回來的時刻各差 7 毫秒地掃過去', (w) => { w.once = []; w.gaps = [] })
    when('每次藏 1.3 秒、回來再等 4 秒', (w) => {
      for (let from = 0; from < 1100; from += 7) {
        const s: Record<string, any> = {}
        shop(s)
        // (set partway through a second: the browser's own looks, put away, come on the whole second)
        s.b.pass(370)
        let ran = 0
        const at: number[] = [], set = s.b.now
        s.t.setTimeout(() => ran++, 1000)
        s.t.setInterval(() => at.push(s.b.now), 1000)
        s.b.pass(from); hide(s); s.b.pass(1300, words(s)); show(s); s.b.pass(4000)
        w.once.push(ran)
        w.gaps.push(...at.map((x, i) => x - (at[i - 1] ?? set)))
        s.runs = at.length
        if (Math.abs(at.length - Math.floor((from + 5300) / 1000)) > 1) w.lost = from
      }
    })
    then('只跑一次的，每次都剛好一次', (w) => { expect(new Set(w.once)).toEqual(new Set([1])) })
    and('重複的，兩次之間不會短於 0.9 秒、也不會長過 1.1 秒', (w) => { expect(Math.min(...w.gaps)).toBeGreaterThanOrEqual(900); expect(Math.max(...w.gaps)).toBeLessThanOrEqual(1100) })
    and('沒有一種時間點漏掉一次', (w) => { expect(w.lost).toBeUndefined() })
  })
  scenario('背景裡新設的、清掉的、出錯的都照常', ({ given, when, then, and }) => {
    given('藏起來的店', (w) => { shop(w); hide(w) })
    when('一個計時器裡再設一個 0 毫秒的，設一個又清掉，還有一個會出錯', (w) => {
      const again = () => { w.at.push(w.b.now); if (w.at.length < 3) w.t.setTimeout(again, 0) }
      w.t.setTimeout(again, 0)
      const id = w.t.setInterval(() => { w.cut = true }, 100)
      w.t.clearTimeout(id)
      w.t.setTimeout(() => { throw new Error('x') }, 100)
      w.t.setTimeout(() => { w.after = true }, 110)
      w.b.pass(400, words(w))
    })
    then('接龍的一個訊息只跑一次，不會卡住', (w) => { expect(w.at).toEqual([50, 100, 150]) })
    and('清掉的沒有跑', (w) => { expect(w.cut).toBeUndefined() })
    and('出錯的說一聲，後面的照跑', (w) => { expect(w.b.errors.length).toBe(1); expect(w.after).toBe(true) })
  })
  scenario('電腦睡了一小時再醒，重複的計時器只跑一次', ({ given, when, then }) => {
    given('藏起來的店，時鐘每秒一次', (w) => { shop(w); w.t.setInterval(() => w.at.push(1), 1000); hide(w) })
    when('一小時後 Worker 才又說一聲', (w) => { w.b.now += 3600e3; w.t.run() })
    then('時鐘只走一下', (w) => { expect(w.at.length).toBe(1) })
  })
})
