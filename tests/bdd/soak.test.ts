import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KINDS } from '@/data/guests'
import { BARE_CAUGHT, DASH, DRY_S, LOAN_BACK_S, SHAKE_OFF_S, SOAK_S, comesBare, dashed, dashedOut, loanStands, newShakeOff, rainingFor, shakeOff, soakStep, wetOnTheWay } from '@/game/guests/soak'
import { FOLD_S } from '@/game/guests/rainGear'
import type { Weather } from '@/game/world/weather'

// (item 1929, the owner's 「人沒撐傘會淋濕」)
const stay = (rain: number, s: number, wet = 0, inside = false) => { for (let t = 0; t < s; t += 1 / 30) wet = soakStep(wet, rain, inside, 1 / 30); return wet }
/** raining since `from` (the clock's minutes) */
const since = (from: number, sky: Weather['sky'] = 'rain'): Weather => ({ sky, showers: [{ from, to: 36 * 60 }], hard: 1 })
const ids = Array.from({ length: 3000 }, (_, i) => i + 1)
const share = (kind: (typeof KINDS)[number]['kind'], w: Weather, minute: number) => ids.filter((id) => comesBare(id, kind, w, minute)).length / ids.length

feature('沒有遮雨的人會淋濕（第 1929 項）', () => {
  scenario('站在雨裡越久越濕，雨越大濕得越快；撐起傘或進到店裡就不再變濕，慢慢乾', ({ then, and }) => {
    then('豪雨裡七秒全身濕透，毛毛雨要一分鐘以上', () => {
      expect(stay(1, SOAK_S + 0.1)).toBe(1)
      expect(stay(0.1, 60)).toBeLessThan(1)
      expect(stay(0.5, 4)).toBeGreaterThan(stay(0.2, 4))
    })
    and('走到一半遇到大雨、停下來拿折疊傘的那幾秒，肩上會留下濕痕，但不會濕透', () => {
      expect(stay(0.7, FOLD_S)).toBeGreaterThan(0.08)
      expect(stay(1, FOLD_S)).toBeLessThan(0.7)
    })
    and('進到店裡一分多鐘就乾了；在外面撐著傘乾得慢', () => {
      expect(stay(0, DRY_S + 0.1, 1, true)).toBe(0)
      expect(stay(0, 30, 1, false)).toBeGreaterThan(stay(0, 30, 1, true))
    })
    and('不會超過濕透、也不會比乾還乾', () => { expect(stay(1, 60)).toBe(1); expect(stay(0, 600, 0.2, true)).toBe(0) })
  })
  scenario('偶爾有人沒帶傘，用手遮著頭跑進來，進畫面時已經濕了', ({ then, and, but }) => {
    then('突然下起來的那一陣子比較多，下了一陣子以後就很少', () => {
      const early = share('salaryman', since(18 * 60), 18 * 60 + 10), late = share('salaryman', since(18 * 60), 21 * 60)
      expect(early).toBeGreaterThan(BARE_CAUGHT * 0.8)
      expect(early).toBeLessThan(BARE_CAUGHT * 1.2)
      expect(late).toBeLessThan(0.14)
      expect(late).toBeGreaterThan(0.04)
    })
    and('年輕人、粗心的多；小孩和長輩不會', () => {
      const w = since(18 * 60)
      expect(share('collegeStudent', w, 21 * 60)).toBeGreaterThan(share('civilServant', w, 21 * 60) * 2)
      for (const k of ['kid', 'grandma', 'grandpa', 'ama'] as const) expect(share(k, w, 18 * 60 + 5)).toBe(0)
    })
    and('颱風天大家都知道，不會有人什麼都沒帶', () => { for (const { kind } of KINDS) expect(share(kind, since(12 * 60, 'typhoon'), 20 * 60)).toBe(0) })
    but('全部客人平均下來，雨下久了以後，每十個要撐傘的不到兩個沒帶', () => {
      const all = KINDS.reduce((n, k) => n + k.weight, 0)
      const mean = KINDS.reduce((n, k) => n + (k.weight / all) * share(k.kind, since(16 * 60), 22 * 60), 0)
      expect(mean).toBeGreaterThan(0.04)
      expect(mean).toBeLessThan(0.2)
    })
    and('跑過一段路才進畫面：毛毛雨也看得出濕，豪雨是濕透的', () => {
      expect(wetOnTheWay(0.1)).toBeGreaterThan(0.45)
      expect(wetOnTheWay(1)).toBe(1)
    })
    and('下了多久，看得出是剛下還是下了一陣子', () => {
      expect(rainingFor(since(18 * 60), 18 * 60 + 12)).toBeLessThanOrEqual(15)
      expect(rainingFor(since(18 * 60), 20 * 60)).toBe(25)
    })
  })
  scenario('店裡借人的傘只有一把：借出去還沒還以前，下一個沒帶傘的就用跑的回去', ({ given, then, and, but }) => {
    given('第 100 秒借出去一把', () => {})
    then('一分半以內沒有傘可以借', () => { expect(loanStands(100, -Infinity)).toBe(true); expect(loanStands(110, 100)).toBe(false); expect(loanStands(100 + LOAN_BACK_S - 1, 100)).toBe(false) })
    and('還回來以後又可以借', () => expect(loanStands(101 + LOAN_BACK_S, 100)).toBe(true))
    but('前一個人正要去拿的時候，不會兩個人拿同一把', () => expect(loanStands(1000, 100, true)).toBe(false))
  })
  scenario('跑的比走的快，但不會跳著前進', ({ then, and }) => {
    const step = 0.01, path = Array.from({ length: 400 }, (_, i) => i * step)
    then('跑進來：到屋簷下以前快一半，之後照走路的速度，中間沒有停頓或跳一下', () => {
      for (const raw of path) { const on = dashed(raw + step, 1.2) - dashed(raw, 1.2); expect(on).toBeGreaterThan(step * 0.99); expect(on).toBeLessThan(step * DASH * 1.01) }
      expect(dashed(1.2 / DASH, 1.2)).toBeCloseTo(1.2, 9)
      expect(dashed(3, 1.2) - dashed(2, 1.2)).toBeCloseTo(1, 9)
    })
    and('跑回去：到屋簷邊以前用走的，出去以後才跑', () => {
      for (const raw of path) { const on = dashedOut(raw + step, 1.2) - dashedOut(raw, 1.2); expect(on).toBeGreaterThan(step * 0.99); expect(on).toBeLessThan(step * DASH * 1.01) }
      expect(dashedOut(1, 1.2)).toBe(1)
      expect(dashedOut(2.2, 1.2) - 1.2).toBeCloseTo(DASH, 9)
      expect(dashedOut(2.2, Infinity)).toBe(2.2)
    })
  })
  scenario('到屋簷下先把水甩掉，再拉門進來', ({ given, then, and }) => {
    given('那一段動作一格一格', (w) => {
      w.f = Array.from({ length: Math.round(SHAKE_OFF_S * 60) + 1 }, (_, i) => ({ t: i / 60, ...shakeOff(i / 60, newShakeOff()) }))
    })
    then('一開始手還遮著頭，放下來才甩', (w) => {
      const f = w.f as { t: number; cover: number; twist: number; fling: number; brush: number }[]
      expect(f[0].cover).toBe(1)
      expect(f[0].twist).toBe(0)
      expect(f.find((p) => Math.abs(p.twist) > 0.5)!.cover).toBeLessThan(0.3)
    })
    and('左右甩好幾下、水往外飛，然後用手把前面撥一撥；做完身體是正的', (w) => {
      const f = w.f as { twist: number; fling: number; brush: number }[]
      expect(Math.max(...f.map((p) => p.twist))).toBeGreaterThan(0.8)
      expect(Math.min(...f.map((p) => p.twist))).toBeLessThan(-0.8)
      expect(Math.max(...f.map((p) => p.brush))).toBeGreaterThan(0.95)
      const last = f[f.length - 1]
      expect([Math.abs(last.twist), last.fling]).toEqual([0, 0])
      expect(last.brush).toBeLessThan(0.05)
    })
  })
})
