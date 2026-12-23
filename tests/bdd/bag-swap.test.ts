import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BAG_AHEAD, BAG_ALONG, BAG_HALF, BAG_MEET, CASE_ALONG, CASE_HALF, TOTE, bagHoldK, bagOverAt, bagSwapAt, type At, type InHand } from '@/game/guests/bagSwap'
import { carriedAt } from '@/game/guests/bagGive'
import { FOLD_AT, FOLD_S, eaveHoldS, foldFrom, newUmbPose, umbFoldBeat } from '@/game/guests/rainGear'

// (item 1764's third review: the curves of it had been tested, not where the hands and the bag were, and the bag still jumped 16 to 22 cm in a
// frame as it changed hands, and into the belly. The very places the figure's hands are put to, and what hangs from them, a frame at a time)
/** (the body's frame) where the hands hang at their side (FolkFigure's REST) */
const LEFT: At = { x: -0.31, y: 0.26, z: 0.05 }, RIGHT: At = { x: 0.31, y: 0.26, z: 0.05 }
/** the round body at its widest (FolkFigure's BODY_RING); a figure's own unit in cm of the world's (STAFF_SCALE) */
const BELLY = 0.262, CM = 82.3
/** how near a box (hx by hz about cx, cz, seen from above) comes to their middle line */
const off = (cx: number, cz: number, hx: number, hz: number) => Math.hypot(Math.max(0, Math.abs(cx) - hx), Math.max(0, Math.abs(cz) - hz))

type Frame = { t: number; l: At; r: At; over: boolean; bag: [number, number, number] }
/** it handed over by one of `size`, a briefcase in the other hand (or a shopping bag, item 1864) or nothing, `speed` times as fast: each frame up to the umbrella in the hand */
function swap(size: number, briefcase: boolean | InHand, speed: number): Frame[] {
  const [x, y, z] = carriedAt(size), at = { x, y, z }, out: Frame[] = []
  for (let t = foldFrom(true); t < FOLD_AT; t += speed / 60) {
    const l = { ...at }, r = { ...RIGHT }, across = bagSwapAt(t, l, r, at, LEFT, briefcase, size), over = t >= BAG_MEET, h = over ? r : l
    out.push({ t, l, r, over, bag: [h.x + across, h.y, h.z + BAG_AHEAD] })
  }
  return out
}
const moved = (a: Frame, b: Frame, size: number) => Math.hypot(b.bag[0] - a.bag[0], b.bag[1] - a.bag[1], b.bag[2] - a.bag[2]) * size * CM
/** (grown-ups, the briefcase's as they come: a suit's, a civil servant's) */
const SIZES = [0.9, 1, 1.1]

feature('提著外帶的客人在屋簷下遇雨：先把袋子換到另一隻手，再拿出折疊傘（第 1764 項）', () => {
  scenario('兩手繞到身前碰在一起，袋子才換手', ({ then, and }) => {
    then('換手的那一格袋子不動（1 公分以內），不管有沒有公事包、×1 或 ×2', () => {
      for (const size of SIZES) for (const bc of [false, true, TOTE]) for (const speed of [1, 2]) {
        const f = swap(size, bc, speed), i = f.findIndex((q) => q.over)
        expect(i).toBeGreaterThan(0)
        expect(moved(f[i - 1], f[i], size)).toBeLessThan(1)
      }
    })
    and('其他每一格也連著動，×1 時不超過 3 公分', () => {
      for (const size of SIZES) for (const bc of [false, true, TOTE]) {
        const f = swap(size, bc, 1)
        for (let i = 1; i < f.length; i++) expect(moved(f[i - 1], f[i], size)).toBeLessThan(3)
      }
    })
    and('換手以前，兩手已經完全照位置放（不是慢慢追上去）', () => { expect(bagHoldK(BAG_MEET)).toBe(1); expect(bagHoldK(foldFrom(true))).toBe(0) })
  })

  scenario('袋子、公事包從頭到尾都在身體外面', ({ then, and }) => {
    then('袋子不進肚子', () => {
      for (const size of SIZES) for (const bc of [false, true, TOTE]) for (const q of swap(size, bc, 1)) {
        expect(off(q.bag[0], q.bag[2], BAG_HALF / size, BAG_ALONG / size)).toBeGreaterThan(BELLY)
      }
    })
    and('提公事包、買菜袋（第 1864 項）的那隻手繞過來時，公事包、買菜袋不進肚子，也不碰到袋子', () => {
      for (const size of SIZES) for (const [bc, half, along] of [[true, CASE_HALF, CASE_ALONG], [TOTE, TOTE.half, TOTE.along]] as const) for (const q of swap(size, bc, 1)) {
        expect(off(q.r.x, q.r.z, half, along)).toBeGreaterThan(BELLY)
        const gapX = Math.abs(q.bag[0] - q.r.x) - BAG_HALF / size - half, gapZ = Math.abs(q.bag[2] - q.r.z) - BAG_ALONG / size - along
        expect(Math.max(gapX, gapZ)).toBeGreaterThan(0.01)
      }
    })
  })

  scenario('拿出折疊傘時，那隻手是空的、在身側', ({ then, and }) => {
    then('傘到手的那一刻，原本提袋子的手已經回到身側，袋子在另一隻手的定位', () => {
      for (const bc of [false, true, TOTE]) {
        const f = swap(1, bc, 1), q = f[f.length - 1], [x, y, z] = carriedAt(1), to = bagOverAt({ x: 0, y: 0, z: 0 }, { x, y, z }, bc)
        expect(Math.hypot(q.l.x - LEFT.x, q.l.y - LEFT.y, q.l.z - LEFT.z)).toBeLessThan(0.02)
        expect(Math.hypot(q.r.x - to.x, q.r.y - to.y, q.r.z - to.z)).toBeLessThan(0.02)
      }
    })
    and('停下來的時間包含換手：要走的那一刻傘已經整把打開', () => {
      const hold = eaveHoldS(false, false, true, true)
      expect(hold).toBeGreaterThan(FOLD_S)
      expect(umbFoldBeat(foldFrom(true) + hold, newUmbPose()).open).toBe(1)
      expect(umbFoldBeat(foldFrom(true), newUmbPose()).open).toBe(0)
    })
    and('手上沒提東西的不用換手，跟以前一樣久', () => { expect(foldFrom(false)).toBe(0); expect(eaveHoldS(false, false, true)).toBe(FOLD_S) })
  })
})
