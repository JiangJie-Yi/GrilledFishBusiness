import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { abandoned, askew, DRAW_BACK, LEFT_SHORT, leftAs, NEAT_SHARE, nextStool, standBehind, stoolsLeft, TIDY, STOOL_TIDY_S, tidyAt, tidyBend, tidyGrip, type StoolRest } from '@/game/staff/stoolTidy'

// (item 1693, the owner's, 2026-12-19: 「下班後，記得員工要收好椅子」) put away: -TUCK (shops/grill/bar's STOOL_TUCK); sat at: 0; pulled out
// for a customer: 0.25 (guestbar/seats' STOOL_OUT)
const TUCK = 0.3, OUT = 0.25

feature('下班前收好吧台的椅子（第 1693 項）', () => {
  scenario('打烊時被拉出來、轉歪的凳子，推完會回到吧台下、對正座位', ({ given, when, then }) => {
    given('一張被拉到走道上、轉歪的凳子', (w) => { w.from = { pull: OUT, yaw: 0.35 } satisfies StoolRest })
    when('員工把它推回去，推完的那一刻', (w) => { w.end = tidyAt(STOOL_TIDY_S, w.from as StoolRest, TUCK) })
    then('它收在吧台下，正對座位', (w) => {
      const r = w.end as StoolRest
      expect(r.pull).toBeCloseTo(-TUCK, 6)
      expect(r.yaw).toBeCloseTo(0, 6)
      expect(askew(r, TUCK)).toBe(false)
    })
  })

  scenario('推凳子有預備動作與餘勢：先往自己拉一點，再推進去；轉正時稍微轉過頭再回來；不會推過頭撞到吧台', ({ given, then, and }) => {
    given('一張拉出來的凳子', (w) => { w.from = { pull: 0.1, yaw: 0.3 } satisfies StoolRest })
    then('雙手扶好以後，先往外拉一點點（不超過 3 公分）', (w) => {
      const f = w.from as StoolRest
      const drawn = tidyAt(TIDY.reach + TIDY.draw, f, TUCK)
      expect(drawn.pull).toBeGreaterThan(f.pull)
      expect(drawn.pull - f.pull).toBeCloseTo(DRAW_BACK, 6)
      expect(DRAW_BACK).toBeLessThanOrEqual(0.03)
    })
    and('推的過程每一刻都不會比收好的位置更裡面', (w) => {
      for (let t = 0; t <= STOOL_TIDY_S; t += 0.01) expect(tidyAt(t, w.from as StoolRest, TUCK).pull).toBeGreaterThanOrEqual(-TUCK - 1e-9)
    })
    and('轉正時會稍微轉過正對的方向（反方向一點點），最後停在正對', (w) => {
      let least = Infinity
      for (let t = 0; t <= STOOL_TIDY_S; t += 0.005) least = Math.min(least, tidyAt(t, w.from as StoolRest, TUCK).yaw)
      expect(least).toBeLessThan(0)
      expect(least).toBeGreaterThan(-0.3 * 0.2)
    })
    and('人彎下去的幅度在凳子停下之後才到最大，然後站直', () => {
      const pushEnd = TIDY.reach + TIDY.draw + TIDY.push
      expect(tidyBend(pushEnd + 0.08)).toBeGreaterThan(tidyBend(pushEnd))
      expect(tidyBend(STOOL_TIDY_S)).toBeCloseTo(0, 6)
      expect(tidyBend(0)).toBeCloseTo(0, 6)
    })
    and('手在推的整段都扶在凳子上，推完才放開', () => {
      for (let t = TIDY.reach; t < TIDY.reach + TIDY.draw + TIDY.push; t += 0.02) expect(tidyGrip(t)).toBe(1)
      expect(tidyGrip(0)).toBe(0)
      expect(tidyGrip(STOOL_TIDY_S)).toBe(0)
    })
    and('一張凳子 1 到 2 秒，不會拖太久', () => {
      expect(STOOL_TIDY_S).toBeGreaterThanOrEqual(1)
      expect(STOOL_TIDY_S).toBeLessThanOrEqual(2)
    })
  })

  scenario('營業中客人自己把凳子推回去：大多推到底，有些推得不完全，但都留在吧台下，不凸到走道', ({ given, then, and }) => {
    given('兩百位客人離座', (w) => { w.left = Array.from({ length: 200 }, (_, i) => leftAs(i + 1, TUCK)) })
    then('大約一半推到底（沒留下要收的）', (w) => {
      const neat = (w.left as (StoolRest | null)[]).filter((x) => x === null).length / 200
      expect(neat).toBeGreaterThan(NEAT_SHARE - 0.15)
      expect(neat).toBeLessThan(NEAT_SHARE + 0.15)
    })
    and('沒推到底的，離收好的位置最多 8 公分（還在吧台檯面下，坐的位置之內）', (w) => {
      for (const r of w.left as (StoolRest | null)[]) {
        if (!r) continue
        expect(r.pull + TUCK).toBeLessThanOrEqual(LEFT_SHORT[1] + 1e-9)
        expect(r.pull).toBeLessThan(0)
        expect(askew(r, TUCK)).toBe(true)
      }
    })
    and('同一位客人每次都一樣（不是每格亂數）', () => { expect(leftAs(42, TUCK)).toEqual(leftAs(42, TUCK)) })
  })

  scenario('客人被一次帶走（停止營業、強制收店）時，凳子留在原地、轉歪，等員工收', ({ then }) => {
    then('坐著時的凳子留在坐的位置，而且轉歪了', () => {
      const r = abandoned(3, 12, 0, TUCK)
      expect(r.pull).toBe(0)
      expect(Math.abs(r.yaw)).toBeGreaterThan(0.15)
      expect(askew(r, TUCK)).toBe(true)
    })
  })

  scenario('收凳子的順序：從自己這一排最近的開始，別人正在收的那張跳過；都收好就沒有下一張', ({ given, then, and }) => {
    given('三張沒收好的凳子：0 號在別的吧台、2 號最近、5 號別人在收', (w) => {
      w.rest = new Map<number, StoolRest>([[0, { pull: 0.1, yaw: 0 }], [2, { pull: -0.25, yaw: 0.1 }], [5, { pull: 0, yaw: 0.2 }], [6, { pull: -TUCK, yaw: 0 }]])
      w.places = Array.from({ length: 8 }, (_, s) => ({ d: Math.abs(s - 4) * 0.6, own: s !== 0 }))
    })
    then('先收 2 號', (w) => { expect(nextStool(w.rest as Map<number, StoolRest>, TUCK, w.places as { d: number; own: boolean }[], new Set([5]))).toBe(2) })
    and('收好的 6 號不算', (w) => { expect(stoolsLeft(w.rest as Map<number, StoolRest>, TUCK)).toBe(3) })
    and('自己這排收完才去別的吧台', (w) => {
      const r = w.rest as Map<number, StoolRest>
      r.set(2, { pull: -TUCK, yaw: 0 })
      expect(nextStool(r, TUCK, w.places as { d: number; own: boolean }[], new Set([5]))).toBe(0)
    })
    and('全部收好，沒有下一張，可以下班', (w) => {
      const r = new Map<number, StoolRest>([[1, { pull: -TUCK, yaw: 0.01 }]])
      expect(nextStool(r, TUCK, w.places as { d: number; own: boolean }[], new Set())).toBe(-1)
      expect(stoolsLeft(r, TUCK)).toBe(0)
    })
  })

  scenario('推凳子的人站在凳子後面，跟著凳子往裡走，但不會站進吧台', ({ then, and }) => {
    then('走道上的凳子：站在它後面 27 公分', () => { expect(standBehind(OUT, 0.05)).toBeCloseTo(OUT + 0.27, 6) })
    and('已經在吧台下的凳子：站在擦桌子的位置', () => { expect(standBehind(-0.25, 0.05)).toBeCloseTo(0.05, 6) })
  })
})
