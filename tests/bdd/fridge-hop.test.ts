import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DIP_S, HOP_MOST, hopAt, hopFor, LAND_S, newHop, upS } from '@/game/guests/fridgeHop'
import { FRIDGE_T, fridgeBeat, fridgeStay, hopLate, hopTop, nearIn } from '@/game/guests/fridgeHands'

// (item 1991, the owner's 「然後我有看到客人或老闆拿飲料那段，如果太高，跳起來拿就對了!」)
// the drinks' heights and how far in they are (the fridge's measure), over a body's own size
// (第 2012 項：手臂短短的，開了門往前站一步、側身伸手；小孩頭小，可以站更近)
const at = (shelf: number, size: number): [number, number, boolean] => [(shelf + 0.09) / size, (nearIn('folk', size) + 0.215 - 0.03 * size) / size, size < 0.7]
const SHELVES = [0.27, 0.636, 0.918, 1.192], GROWN = 0.82, CHILD = 0.6
feature('太高的飲料跳起來拿（第 1991 項）', () => {
  scenario('大人拿下面兩層不用跳，上面兩層才跳', ({ then, and }) => {
    then('下面兩層側身伸手、踮腳就拿得到', () => { for (const y of SHELVES.slice(0, 2)) expect(hopFor(...at(y, GROWN)), `shelf ${y}`).toBe(0) })
    and('上面兩層要跳，越高跳越高，跳不到自己的身高', () => { const a = hopFor(...at(SHELVES[2], GROWN)), h = hopFor(...at(SHELVES[3], GROWN)); expect(a).toBeGreaterThan(0.2); expect(h).toBeGreaterThan(a); expect(h).toBeLessThan(0.8) })
  })
  scenario('小孩矮，第二層就要跳，再高也有限度', ({ then, and }) => {
    then('最下層不用跳', () => { expect(hopFor(...at(SHELVES[0], CHILD))).toBe(0) })
    and('越高跳越高，但不會飛起來', () => {
      const hs = SHELVES.map((y) => hopFor(...at(y, CHILD)))
      expect(hs[1]).toBeGreaterThan(0)
      for (let i = 1; i < hs.length; i++) { expect(hs[i]).toBeGreaterThanOrEqual(hs[i - 1]); expect(hs[i]).toBeLessThanOrEqual(HOP_MOST) }
    })
  })
  scenario('先蹲、再跳、到最高點才拿到、落地再蹲一下', ({ given, when, then, and }) => {
    let up = 0, seen: { t: number; y: number; dip: number; has: boolean }[] = []
    given('跳八十公分高', () => { up = upS(0.8); expect(up).toBeGreaterThan(0.25); expect(up).toBeLessThan(0.45) })
    when('從走到櫃子前看到放開門', () => {
      seen = []
      for (let t = 0; t < fridgeStay(0, up); t += 1 / 120) { const h = hopAt(t, hopTop(up), up, newHop()), b = fridgeBeat(t, 0, undefined, up); seen.push({ t, y: h.y, dip: h.dip, has: b.has }) }
    })
    then('拿到的那一刻人在最高點', () => { expect(seen.find((s) => s.has)!.y).toBeGreaterThan(0.99) })
    and('離地以前先蹲，落地以後也蹲，在空中不蹲', () => {
      const off = seen.findIndex((s) => s.y > 0), down = seen.length - 1 - [...seen].reverse().findIndex((s) => s.y > 0)
      expect(Math.max(...seen.slice(0, off).map((s) => s.dip))).toBeGreaterThan(0.9)
      expect(Math.max(...seen.slice(down + 1).map((s) => s.dip))).toBeGreaterThan(0.9)
      expect(Math.max(...seen.slice(off, down + 1).map((s) => s.dip))).toBe(0)
    })
    and('一格一格都接得上，沒有忽然跳一段', () => { for (let i = 1; i < seen.length; i++) { expect(Math.abs(seen[i].y - seen[i - 1].y)).toBeLessThan(0.08); expect(Math.abs(seen[i].dip - seen[i - 1].dip)).toBeLessThan(0.25) } })
    and('落地以後才退一步放開門', () => { const b = fridgeBeat(hopTop(up) + up, 0, undefined, up); expect(b.step).toBe(1); expect(FRIDGE_T.back + hopLate(up)).toBeGreaterThan(hopTop(up) + up) })
  })
  scenario('不用跳的照原來的時間', ({ then, and }) => {
    then('什麼都不變', () => { expect(hopLate(0)).toBe(0); expect(fridgeStay(0, 0)).toBe(FRIDGE_T.end); expect(fridgeBeat(FRIDGE_T.grab, 0).has).toBe(true) })
    and('要跳的只多不到一秒', () => { expect(hopLate(upS(0.8))).toBeLessThan(1); expect(DIP_S + LAND_S).toBeLessThan(0.6) })
  })
})
