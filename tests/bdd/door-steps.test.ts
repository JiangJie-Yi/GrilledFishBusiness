import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BED, DOOR_TREADS, doorStepY, overTread, shadeSize, soleUp } from '@/game/staff/doorSteps'
import { DOOR_LANE, GRILL_COUNTERS, doorAt, genkanY } from '@/shops/grill/bar'

// (item 1430: out to a cat at the door, or to light the stone lantern, his skirt and his feet went up to 0.16 into the step behind him as he
// went down, into the one before him as he came home. The way in's own frame and units: z out to the street, half the world's)
/**
 * His bottom as measured walking over the steps (tests/e2e/_shape1430.mjs outside git: his skin's faces, the lowest at any moment of his waddle):
 * for every 0.01 from 0.06 to 0.22 before his middle and behind it, how far up off his feet; nearer in than that never under them. His stand-in
 * (out to the lantern, upright over them), his own figure (out to a cat, the plate in his hands)
 */
const BOTTOM: Record<string, { before: number[]; behind: number[] }> = {
  '點蠟燭的他': {
    before: [0.008, 0.008, 0.01, 0.014, 0.017, 0.02, 0.023, 0.027, 0.03, 0.039, 0.047, 0.055, 0.063, 0.075, 0.1, 0.127, 0.152],
    behind: [0.008, 0.008, 0.01, 0.014, 0.017, 0.02, 0.024, 0.027, 0.031, 0.039, 0.047, 0.056, 0.064, 0.076, 0.101, 0.127, 0.153],
  },
  '端著盤子去餵貓的他': {
    before: [0.006, 0.006, 0.008, 0.011, 0.014, 0.017, 0.02, 0.023, 0.026, 0.034, 0.042, 0.049, 0.057, 0.065, 0.089, 0.113, 0.135],
    behind: [0.01, 0.01, 0.012, 0.016, 0.02, 0.023, 0.027, 0.031, 0.035, 0.044, 0.053, 0.062, 0.071, 0.088, 0.117, 0.144, 0.172],
  },
}
/** the two stone steps */
const STEPS = DOOR_TREADS.filter((t) => t.top < -0.2 && t.top > -0.4)
/** what's underfoot at `z`, the higher of two at an edge */
const under = (z: number) => {
  let from = -Infinity, y = -Infinity
  for (const t of DOOR_TREADS) { if (z >= from - 1e-9 && z <= t.to + 1e-9) y = Math.max(y, t.top); from = t.to }
  return y
}
/** how far his bottom's over what's under it where it's nearest to it, his middle at `z`, facing out (`dir` 1) or in (-1); less than 0: that
 * far into it */
function clear(b: { before: number[]; behind: number[] }, z: number, dir: 1 | -1) {
  const y = doorStepY(z)
  let c = Infinity
  for (let d = -0.22; d <= 0.2201; d += 0.002) {
    const m = d > 0 ? b.before : b.behind, x = Math.min(m.length - 1, Math.max(0, Math.abs(d) * 100 - 6)), i = Math.min(m.length - 2, Math.floor(x))
    c = Math.min(c, y + m[i] + (m[i + 1] - m[i]) * (x - i) - under(z + dir * d))
  }
  return c
}
/** from the aisle before the genkan to the street, as he walks it: every 0.002 */
const way = (f: (z: number) => void) => { for (let z = -1.1; z <= 1.6; z += 0.002) f(z) }

feature('老闆出門下石階、回來上石階，身體都不吃進石階（第 1430 項）', () => {
  scenario('圓底底下的每一點都不在踏面裡，也不浮在半空', ({ then, and }) => {
    then('從走道到街上，出門（後面擦過上一級的邊）與回來（前面迎著下一級），他的底都在踏面以上', () => {
      for (const [who, b] of Object.entries(BOTTOM)) for (const dir of [1, -1] as const) way((z) => {
        expect(clear(b, z, dir), `${who} ${dir > 0 ? '出門' : '回來'} z ${z.toFixed(3)}`).toBeGreaterThanOrEqual(0)
      })
    })
    and('跨下去、跳上來的那一下，底也沒有離開踏面超過 0.037（一級石階的三分之一）', () => {
      for (const [who, b] of Object.entries(BOTTOM)) for (const dir of [1, -1] as const) way((z) => {
        expect(clear(b, z, dir), `${who} ${dir > 0 ? '出門' : '回來'} z ${z.toFixed(3)}`).toBeLessThanOrEqual(0.037)
      })
    })
  })

  scenario('身體留在上一級，跨過邊緣後才往下', ({ given, then, and }) => {
    given('玄關的邊與兩級石階的邊', (w) => { w.edges = [DOOR_TREADS[0], ...STEPS].map((t) => t.to) })
    then('他的中間走到每一級的邊上時，還跟那一級一樣高或更高', (w) => {
      for (const z of w.edges) expect(doorStepY(z), `z ${z}`).toBeGreaterThanOrEqual(under(z - 0.01) - 1e-9)
    })
    and('離開上一級以後先落到這一級的高度，才再往下（每一級都踩得到）', () => {
      for (const t of STEPS) {
        let low = Infinity
        for (let z = t.to; z <= t.to + 0.08; z += 0.002) low = Math.min(low, Math.abs(doorStepY(z) - t.top))
        expect(low, `頂面 ${t.top}`).toBeLessThan(0.012)
      }
    })
    and('店裡的地板上、玄關裡、碎石上、街上，離邊夠遠的地方就站在地面上', () => {
      for (const z of [-1.3, -0.4, 0, 0.3, BED.turn, 1.6]) expect(doorStepY(z), `z ${z}`).toBeCloseTo(under(z), 9)
    })
  })

  scenario('一步一步往下，沒有一下子掉一級', ({ then, and }) => {
    then('每往前 0.01，高度變化不到 0.025（以前 0.05 裡就掉完整整一級）', () => {
      way((z) => expect(Math.abs(doorStepY(z + 0.01) - doorStepY(z)), `z ${z.toFixed(3)}`).toBeLessThan(0.025))
    })
    and('圓底離中間越遠越高，哪裡都不會往回低', () => {
      for (let d = 0; d < 0.4; d += 0.005) expect(soleUp(d + 0.005)).toBeGreaterThanOrEqual(soleUp(d))
    })
  })

  scenario('腳下的影子留在他正下方那一段的頂面上，不懸在半空', ({ then, and }) => {
    const curb = DOOR_TREADS[DOOR_TREADS.length - 2].to
    then('從玄關到下面那級石階，影子都貼著他中間底下的那一段', () => {
      for (let z = DOOR_TREADS[0].to + 0.0005; z < BED.from; z += 0.002) expect(doorStepY(z) - overTread(z, doorStepY(z)), `z ${z.toFixed(3)}`).toBeCloseTo(under(z), 9)
    })
    and('站在踏面上時影子跟平常一樣大，離踏面越高越小，跨一整級時還剩一半以上', () => {
      expect(shadeSize(0)).toBe(1)
      expect(shadeSize(overTread(BED.turn, doorStepY(BED.turn)))).toBe(1)
      for (let d = 0; d < 0.12; d += 0.01) expect(shadeSize(d + 0.01)).toBeLessThan(shadeSize(d))
      expect(shadeSize(0.12)).toBeGreaterThan(0.5)
    })
    and('在碎石上和跨過外面那道窄窄的石邊時，影子鋪在踏腳石那麼高，不會被石頭蓋住，也只比碎石高一點點', () => {
      for (let z = BED.from + 0.0005; z < curb; z += 0.002) expect(doorStepY(z) - overTread(z, doorStepY(z)), `z ${z.toFixed(3)}`).toBeCloseTo(BED.stone, 9)
      expect(BED.stone - under(BED.turn)).toBeGreaterThan(0)
      expect(BED.stone - under(BED.turn)).toBeLessThan(0.01)
    })
    and('剛跨過石邊、後面還擱在上面時，影子在街上的土上', () => {
      expect(-0.43 - overTread(curb + 0.01, -0.43, -0.462)).toBeCloseTo(-0.462, 9)
    })
    and('在店裡（廚房的地板比較高）和站在街上時，影子就在他腳下', () => {
      expect(overTread(-1.5, 0.05)).toBe(0)
      expect(overTread(1.6, -0.462, -0.462)).toBe(0)
      expect(overTread(1.6, -0.45)).toBe(0)
    })
  })

  scenario('踏面跟客人與員工走的石階是同一組：石階改了，這裡也要跟著改', ({ then, and }) => {
    const at = (z: number) => genkanY(GRILL_COUNTERS, doorAt(GRILL_COUNTERS, DOOR_LANE.x, z))
    then('店裡、玄關、兩級石階、碎石、街上的中間，高度跟店裡其他人站的一樣（差不到 0.015：玄關裡他站在地毯的高度）', () => {
      for (const z of [-1, -0.5, 0.2, 0.56, 0.76, 1.1, 1.5]) expect(Math.abs(under(z) - at(z)), `z ${z}`).toBeLessThan(0.015)
    })
    and('兩級石階的邊也在同一個地方（差不到 0.03）', () => {
      for (const t of STEPS) {
        expect(at(t.to - 0.03), `邊 ${t.to}`).toBeCloseTo(t.top, 2)
        expect(at(t.to + 0.004), `邊 ${t.to}`).toBeLessThan(t.top - 0.05)
      }
    })
  })

  scenario('點蠟燭時在碎石中間轉向石燈籠', ({ then, and }) => {
    then('轉彎的地方在碎石上，已經整個人離開下面那一級石階', () => {
      expect(BED.turn - BED.from).toBeGreaterThan(0.22)
      expect(doorStepY(BED.turn)).toBeCloseTo(under(BED.turn), 9)
    })
    and('離前面的石邊也夠遠，裙襬不會碰到', () => {
      const curb = DOOR_TREADS.find((t) => t.to > BED.to)!
      expect(under(BED.turn) + soleUp(BED.to - BED.turn)).toBeGreaterThanOrEqual(curb.top)
    })
  })
})
