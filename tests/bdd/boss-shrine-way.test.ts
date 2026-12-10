import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LEAD_ROOM, crossRoom, directWay, rounded, type GateWay, type Ground } from '@/game/staff/directWay'
import type { Flat } from '@/game/staff/carryWay'

// (item 1422, the owner's, 2026-12-10: 「一開始老闆去拜拜的走路動線，記得別迂迴。」; item 1387's, 2026-12-09: 「老闆去拜拜的路線會多繞一圈」)
// A floor of rectangles, as the shop has it: the side counter along x at z < 0, its doorway's middle at x 0 (0.8 wide), four stools before it,
// the aisle out at z > 0 as far as the wall, the kitchen behind it a step up (all taken on the room's map); past the counter's end (x 8) the
// shrine, where he stands to pray
type Rect = { x0: number; x1: number; z0: number; z1: number }
const BODY = 0.26
const ROOM: Rect = { x0: -2, x1: 12, z0: -4, z1: 3.4 }
const groundOf = (rects: Rect[]): Ground => {
  const taken = (p: Flat, h: number) => rects.some((r) => p.x + h > r.x0 && p.x - h < r.x1 && p.z + h > r.z0 && p.z - h < r.z1)
  return { taken, free: (p) => p.x > ROOM.x0 + BODY && p.x < ROOM.x1 - BODY && p.z > ROOM.z0 + BODY && p.z < ROOM.z1 - BODY && !taken(p, BODY) }
}
const COUNTER: Rect[] = [{ x0: -2, x1: -0.4, z0: -1, z1: 0 }, { x0: 0.4, x1: 8, z0: -1, z1: 0 }, { x0: -2, x1: 8, z0: -4, z1: -1 }]
const STOOLS: Rect[] = [1.4, 3.1, 4.8, 6.5].map((x) => ({ x0: x - 0.41, x1: x + 0.41, z0: 0.05, z1: 0.87 }))
const GATE: GateWay = { mouth: { x: 0, z: 0.35 }, inside: { x: 0, z: -1.5 }, most: 1.3 }
const SHRINE: Flat = { x: 9.4, z: 1.05 }
const far = (a: Flat, b: Flat) => Math.hypot(a.x - b.x, a.z - b.z)
const lengthOf = (pts: Flat[]) => pts.slice(1).reduce((n, p, i) => n + far(p, pts[i]), 0)
/** every 5 cm of a way */
const along = (pts: Flat[]) => pts.slice(1).flatMap((b, i) => {
  const a = pts[i], n = Math.max(1, Math.ceil(far(a, b) / 0.05))
  return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }))
}).concat(pts[pts.length - 1])
/** how far each corner turns (radians) */
const turns = (pts: Flat[]) => pts.slice(1, -1).map((b, i) => {
  const a = pts[i], c = pts[i + 2], ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z
  return Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz))
})
/** his way there: out of the gate's mouth to the shrine (worked out from the shrine, as he'd come home) */
const there = (g: Ground) => crossRoom(SHRINE, GATE, g)?.slice().reverse() ?? null

feature('老闆去神棚拜拜：出了吧台的門就直接走過去，不繞路（第 1422 項）', () => {
  scenario('從吧台的門走到神棚', ({ given, when, then, and }) => {
    given('吧台前排著四張椅子，走道是空的', (w) => { w.g = groundOf([...COUNTER, ...STOOLS]) })
    when('他出門去拜拜', (w) => { w.way = there(w.g) })
    then('從門口走到神棚前', (w) => {
      expect(w.way).not.toBeNull()
      expect(far(w.way[0], GATE.mouth)).toBeLessThan(1e-6)
      expect(far(w.way.at(-1), SHRINE)).toBeLessThan(1e-6)
    })
    and('跟直線距離差不多長，比「先走到走道中央、轉直角再過去」短', (w) => {
      const square = lengthOf([GATE.mouth, { x: 0, z: GATE.mouth.z + GATE.most }, SHRINE])
      expect(lengthOf(w.way)).toBeLessThan(square - 0.4)
      expect(lengthOf(w.way)).toBeLessThan(far(GATE.mouth, SHRINE) * 1.08)
    })
    and('出門之後一步比一步更靠近神棚，不會走過頭再回來', (w) => {
      const pts = along(w.way).filter((p) => far(p, GATE.mouth) > 0.8)
      for (let i = 1; i < pts.length; i++) expect(far(pts[i], SHRINE)).toBeLessThan(far(pts[i - 1], SHRINE) + 1e-6)
    })
    and('經過椅子時整個人（連手）都不碰到椅子', (w) => {
      for (const p of along(w.way)) if (p.x > 1 && p.x < 7) expect(w.g.taken(p, 0.6)).toBe(false)
    })
    and('轉彎是圓的，沒有突然轉一大角', (w) => { for (const t of turns(w.way)) expect(t).toBeLessThan((20 * Math.PI) / 180) })
  })

  scenario('吧台的門口窄', ({ given, when, then, and }) => {
    given('門口兩邊是吧台，門邊就有一張椅子', (w) => { w.g = groundOf([...COUNTER, ...STOOLS]) })
    when('他走出來', (w) => { w.way = there(w.g) })
    then('先直直走出門，身邊有空位了才轉向神棚', (w) => {
      const off = along(w.way).find((p) => Math.abs(p.x) > 0.02)!
      expect(off.z).toBeGreaterThan(GATE.mouth.z)
      // (round him there, turning, no less room than in the doorway itself)
      expect(w.g.taken(off, 0.39)).toBe(false)
    })
    and('但不會為了轉彎多走到走道中央', (w) => { expect(Math.max(...along(w.way).filter((p) => p.x < 0.3).map((p) => p.z))).toBeLessThan(GATE.mouth.z + 0.8) })
    and('整條路他都站得下', (w) => { for (const p of along(w.way)) expect(w.g.free(p)).toBe(true) })
  })

  scenario('門口很寬敞就不必先直走', ({ given, then }) => {
    given('門口四周都是空的', (w) => { w.g = groundOf([]) })
    then('一出門就一直線走過去', (w) => {
      expect(w.g.taken(GATE.mouth, LEAD_ROOM)).toBe(false)
      expect(there(w.g)).toEqual([GATE.mouth, SHRINE])
    })
  })

  scenario('剛走出門就被叫回去', ({ given, then, and }) => {
    given('他正要從吧台的門走出去', (w) => { w.g = groundOf([...COUNTER, ...STOOLS]) })
    then('人還在門口裡，就從那裡直接往裡走，不會先走出去再進來', (w) => {
      for (const z of [0.35, 0.1, -0.3, -1]) expect(crossRoom({ x: 0, z }, GATE, w.g)).toEqual([{ x: 0, z }])
    })
    and('剛跨出門口，就轉身回門口，不會再往外走', (w) => {
      for (const z of [0.4, 0.46, 0.6, 0.9]) {
        const here = { x: 0.04, z }, way = crossRoom(here, GATE, w.g)!
        expect(far(way[0], here)).toBeLessThan(1e-6)
        expect(far(way.at(-1)!, GATE.mouth)).toBeLessThan(1e-6)
        expect(Math.max(...along(way).map((p) => p.z))).toBeLessThan(z + 1e-6)
        expect(lengthOf(way)).toBeLessThan(far(here, GATE.mouth) + 0.1)
      }
    })
  })

  scenario('走道中間擺了東西', ({ given, when, then, and }) => {
    given('走道中間擺了一個箱子', (w) => { w.box = { x0: 3.6, x1: 4.4, z0: 1.2, z1: 2 }; w.g = groundOf([...COUNTER, ...STOOLS, w.box]) })
    when('他出門去拜拜', (w) => { w.way = there(w.g) })
    then('繞過箱子，照樣走得到', (w) => {
      expect(w.way).not.toBeNull()
      for (const p of along(w.way)) expect(w.g.free(p)).toBe(true)
    })
    and('只多走一點點（不到一公尺半）', (w) => { expect(lengthOf(w.way)).toBeLessThan(far(GATE.mouth, SHRINE) + 1.5) })
  })

  scenario('走道被堵死', ({ given, then }) => {
    given('一排東西從椅子堵到牆邊', (w) => { w.g = groundOf([...COUNTER, ...STOOLS, { x0: 4, x1: 4.6, z0: 0, z1: 3.4 }]) })
    then('就說沒有路（照原本的走法走）', (w) => {
      expect(there(w.g)).toBeNull()
      expect(directWay(SHRINE, GATE.mouth, w.g)).toBeNull()
    })
  })

  scenario('轉角磨圓時也不會切進東西裡', ({ given, then }) => {
    given('一根柱子就在轉角內側', (w) => { w.g = groundOf([{ x0: 0.3, x1: 0.6, z0: 0.3, z1: 0.6 }]) })
    then('那個角就照原本的走，不磨圓', (w) => {
      const corner: Flat[] = [{ x: 2, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 2 }]
      expect(rounded(corner, w.g.free)).toEqual(corner)
      expect(rounded(corner, groundOf([]).free).length).toBeGreaterThan(corner.length)
    })
  })
})
