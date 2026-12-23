import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PLATE_OVER, plateLift } from '@/game/service/plateLift'
import { OBON_FIG, OBON_OUT, obonOffTable } from '@/game/service/obon'
import { PLATE_DIMS } from '@/game/service/plateSize'

// (the server as they stand at the plating place, the bar's metres: their feet 0.275 off the cook table's front, its top 0.39 up from the floor they're on;
// the tray as StaffFigure has it, hugged (HUG_AT) and out flat (OBON_AT) at the staff's scale)
const SCALE = 0.82268, EDGE = 0.275, TOP = 0.39, FLAT = [0.4, 0.47], HUG = [0.39, 0.307], PLATE_AT = 0.505
const FULL = (TOP + 0.03) / SCALE - (0.4 - 0.13)
/** the tray's line from its near rim to its far one at a moment of the lift: [up, out before them] */
function trayAt(k: number): [number, number][] {
  const L = plateLift(k), lift = L.lift * FULL, h = L.hug
  const turn = (a: number, y: number, z: number) => [y * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - y * Math.sin(a)]
  const mid = [FLAT[0] + lift + (HUG[0] - FLAT[0]) * h, FLAT[1] + (HUG[1] - FLAT[1]) * h], o = turn((Math.PI / 2) * h, FLAT[0], FLAT[1])
  const at = [lift + (mid[0] - o[0] - lift) * h, (mid[1] - o[1]) * h], a = (Math.PI / 2) * h * h
  return Array.from({ length: 41 }, (_, i) => { const p = turn(a, FLAT[0], FLAT[1] + ((i - 20) / 20) * (OBON_FIG.d / 2)); return [(at[0] + p[0]) * SCALE, (at[1] + p[1]) * SCALE] })
}
const STEPS = Array.from({ length: 101 }, (_, i) => i / 100)

feature('外場從裝盤處端起一盤（第 1831 項）', () => {
  scenario('托盤從胸前放平到盤子底下，不切進料理台', ({ given, then }) => {
    given('外場站在裝盤處前，料理台的檯面在他腰上面', () => {})
    then('托盤伸過台緣的部分，一直在檯面上面', () => {
      for (const k of STEPS) for (const [y, z] of trayAt(k)) if (z > EDGE) expect(y, `第 ${k} 刻`).toBeGreaterThan(TOP - 1e-3)
    })
  })

  scenario('盤子先直直拿起來，托盤再放平到它底下，盤子才放下去', ({ given, when, then, and }) => {
    given('一只長盤，直的放在台前緣', (w) => { w.half = [PLATE_DIMS.long.l / 2, PLATE_DIMS.long.w / 2] })
    when('一路算出盤底多高、盤子佔到哪裡', (w) => {
      const [long, wide] = w.half as number[]
      w.way = STEPS.map((k) => {
        const L = plateLift(k), a = (L.turn * Math.PI) / 2, reach = Math.abs(Math.cos(a)) * long + Math.abs(Math.sin(a)) * wide
        const tray = (FLAT[0] + L.lift * FULL) * SCALE, up = TOP + PLATE_OVER * L.up
        return { k, y: up + (tray + 0.006 - up) * L.down, at: PLATE_AT + (FLAT[1] * SCALE - PLATE_AT) * L.over, reach }
      })
    })
    then('托盤沒有一刻從盤子中間穿過去', (w) => {
      for (const p of w.way as { k: number; y: number; at: number; reach: number }[]) for (const [y, z] of trayAt(p.k)) {
        if (z > p.at - p.reach && z < p.at + p.reach) expect(p.y - y, `第 ${p.k} 刻`).toBeGreaterThan(-0.004)
      }
    })
    and('最後落在托盤上', (w) => { const p = (w.way as { y: number }[])[100]; expect(p.y).toBeCloseTo((FLAT[0] + FULL) * SCALE + 0.006, 6) })
  })

  scenario('離開料理台以前，托盤不會降到檯面以下', ({ given, then, and }) => {
    given('托盤離台面的水平距離', () => {})
    then('還有一角在台面上，距離就是 0', () => {
      expect(obonOffTable(0, 1.05 + OBON_OUT.d / 2 - 0.01, 0, [-1, 1], [-1.05, 1.05])).toBe(0)
      expect(obonOffTable(0, 1.05 + OBON_OUT.w / 2 - 0.01, Math.PI / 2, [-1, 1], [-1.05, 1.05])).toBe(0)
    })
    and('整個離開了，才是離開多遠', () => { expect(obonOffTable(0, 1.05 + OBON_OUT.d / 2 + 0.1, 0, [-1, 1], [-1.05, 1.05])).toBeCloseTo(0.1, 9) })
  })
})
