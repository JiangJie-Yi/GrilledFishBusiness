import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bumpOf, roundBy, roundFit, sideOf } from '@/game/staff/passRound'
import { SQUEEZE } from '@/game/staff/squeezeBy'

// (items 1696, 1697, 1698) One walking by another stood still is drawn round them, not through them. The world's metres; a frame a sixtieth of a
// second at a walk of 1.4 a second.
const C = SQUEEZE.clear
const STEP = 1.4 / 60

/** a walk past one stood (at the middle), straight along `y0` across from them: where it's drawn each frame (x along, y across) */
function walkBy(y0: number, most = Infinity, lean = 1) {
  const out: [number, number][] = []
  let side = 0
  for (let x = -3 * C; x <= 3 * C; x += STEP) {
    if (Math.abs(x) < 2 * C) side = sideOf(y0, side, lean)
    else side = 0
    out.push([x, y0 + (side ? roundBy(x, y0, side, C, most) : 0)])
  }
  return out
}

feature('走過站著不動的人，從旁邊繞過去（第 1696～1698 項）', () => {
  scenario('直直朝站著的人走過去，會繞開，經過時不比一個身寬近', ({ given, when, then, and }) => {
    let path: [number, number][] = []
    given('站著的人在走道正中間', () => {})
    when('有人沿著走道直直走過他', () => { path = walkBy(0) })
    then('離他最近的時候也有一個身寬（差不到 1 公分）', () => {
      const near = Math.min(...path.map(([x, y]) => Math.hypot(x, y)))
      expect(near).toBeGreaterThan(C - 0.01)
    })
    and('繞的是同一邊，沒有在他面前換邊', () => {
      const ys = path.map(([, y]) => y).filter((y) => Math.abs(y) > 1e-6)
      expect(ys.every((y) => y > 0) || ys.every((y) => y < 0)).toBe(true)
    })
  })

  scenario('繞的弧是順的：沒有一格跳開，開始與結束都不是轉角', ({ given, then, and }) => {
    let path: [number, number][] = []
    given('有人從站著的人旁邊 0.3 走過', () => { path = walkBy(0.3) })
    then('每格橫移不超過走一格的距離', () => {
      for (let i = 1; i < path.length; i++) expect(Math.abs(path[i][1] - path[i - 1][1])).toBeLessThan(STEP)
    })
    and('開始、結束那幾格幾乎不橫移（不是突然往旁邊一步）', () => {
      const at = (x: number) => (bumpOf(x + 0.01, C) - bumpOf(x, C)) / 0.01
      expect(Math.abs(at(-2 * C + 0.02))).toBeLessThan(0.05)
      expect(Math.abs(at(2 * C - 0.03))).toBeLessThan(0.05)
    })
  })

  scenario('本來就離得夠遠的人不動', ({ then, and }) => {
    then('離一個多身寬走過的人，畫的位置跟原本一樣', () => {
      expect(walkBy(C * 1.1).every(([, y]) => Math.abs(y - C * 1.1) < 1e-9)).toBe(true)
    })
    and('在他前後兩個身寬以外的人不動', () => {
      expect(bumpOf(2 * C + 0.01, C)).toBe(0)
      expect(bumpOf(-2 * C - 0.01, C)).toBe(0)
    })
  })

  scenario('地板不夠就繞到能繞的程度，剩下的側身擠過', ({ given, when, then, and }) => {
    let path: [number, number][] = []
    given('旁邊只剩 0.4 的空地', () => {})
    when('有人直直走過', () => { path = walkBy(0, 0.4) })
    then('最多只橫移 0.4', () => {
      expect(Math.max(...path.map(([, y]) => Math.abs(y)))).toBeLessThan(0.4 + 1e-9)
    })
    and('能放多少由大到小試：整段放得下就整段，一半放得下就一半，都不行就不動', () => {
      expect(roundFit(() => true)).toBe(1)
      expect(roundFit((k) => k <= 0.5)).toBe(0.5)
      expect(roundFit(() => false)).toBe(0)
    })
  })

  scenario('正對著走過來的人往有空地的那邊繞', ({ then, and }) => {
    then('正對著（差不到 2 公分）時照指定的一邊', () => {
      expect(sideOf(0.01, 0, -1)).toBe(-1)
      expect(sideOf(-0.01, 0, 1)).toBe(1)
    })
    and('已經偏一邊的照他偏的那邊；選定了就不換', () => {
      expect(sideOf(-0.2, 0, 1)).toBe(-1)
      expect(sideOf(0.3, -1, 1)).toBe(-1)
    })
  })
})
