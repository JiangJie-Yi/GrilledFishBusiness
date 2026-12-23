import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { besideFire, plateGoes, ROW_AIR, rowPlace, TONG_S, TONG_TAKE_S, tongTimes, TRAY_PLACES, TRAY_WIDE, trayPlace, type InRow } from '@/game/service/tray'
import { pickUpDirty, putBackClean, skewerTotal, SKEWER_POOL, startSkewers, takeSkewer, usedSkewer } from '@/game/kitchen/skewers'

/** the biggest and the smallest lying across the tray (the fire's metres: a raft of sardines, a yakitori), and two between */
const WIDE = 0.33, FISH = 0.29, FILLET = 0.24, STICK = 0.15
/** how far apart those in a row lie at the closest, and how far in from the tray's ends the outermost is */
const between = (row: readonly InRow[]) => {
  const s = [...row].sort((a, b) => a.x - b.x)
  return Math.min(...s.slice(1).map((o, i) => o.x - o.w / 2 - (s[i].x + s[i].w / 2)))
}
const inside = (row: readonly InRow[], wide = TRAY_WIDE) => Math.min(...row.map((o) => wide / 2 - Math.abs(o.x) - o.w / 2))
/** one laid after another as they come off the fire: the row, or null once there's no room */
const laid = (widths: readonly number[], wide = TRAY_WIDE) => widths.reduce<InRow[] | null>((row, w) => {
  const r = row && trayPlace(row, w, [], wide)
  return r ? [...row!.map((o, i) => ({ x: r.there[i], w: o.w })), { x: r.x, w }] : null
}, [])

feature('營業時的方形鐵盤與夾子（出餐）', () => {
  scenario('開店時試吃碗收起來、換上方形鐵盤；閉店時鐵盤收起、試吃碗放回', ({ then, and }) => {
    then('營業中老闆旁邊是鐵盤', () => { expect(besideFire(true)).toBe('tray') })
    and('沒營業時是試吃碗', () => { expect(besideFire(false)).toBe('bowl') })
  })

  scenario('烤好的串放上鐵盤，鐵串在鐵盤上抽出來，收去洗、再用', ({ given, when, then, and }) => {
    const w: { s: ReturnType<typeof startSkewers>; inUse: number } = { s: startSkewers(), inUse: 0 }
    given('一支乾淨的鐵串穿上料理、放上火', () => { w.s = takeSkewer(w.s)!; w.inUse = 1 })
    when('烤好放上鐵盤、抽出鐵串', () => { w.s = usedSkewer(w.s); w.inUse = 0 })
    then('它進了用過的鐵串盤', () => { expect(w.s.dirty).toBe(1) })
    and('鐵串總數不變，沒有多出或不見', () => { expect(skewerTotal(w.s, w.inUse)).toBe(SKEWER_POOL) })
    and('拿去洗好放回架上，又是乾淨的', () => { w.s = putBackClean(pickUpDirty(w.s)); expect(w.s.clean).toBe(SKEWER_POOL); expect(w.s.dirty).toBe(0) })
  })

  scenario('鐵盤上排成一排，照每件多寬放，不疊在一起（第 1831 項：食物放大以後，以前固定隔 19 公分會疊到隔壁）', ({ then, and }) => {
    then(`最多 ${TRAY_PLACES} 件`, () => { expect(TRAY_PLACES).toBe(4); expect(laid([STICK, STICK, STICK, STICK])).toHaveLength(4); expect(laid([STICK, STICK, STICK, STICK, STICK])).toBeNull() })
    and('空的鐵盤從一頭放起', () => { const r = trayPlace([], FISH)!; expect(r.x - FISH / 2).toBeCloseTo(-TRAY_WIDE / 2, 9); expect(r.eat).toEqual([]) })
    and('不管先後、大小怎麼配，放得下的都不疊、不超出鐵盤', () => {
      const all = [WIDE, FISH, FILLET, STICK]
      for (const a of all) for (const b of all) for (const c of all) for (const d of all) for (const n of [2, 3, 4]) {
        const row = laid([a, b, c, d].slice(0, n))
        if (!row) continue
        expect(between(row), [a, b, c, d].slice(0, n).join()).toBeGreaterThanOrEqual(ROW_AIR - 1e-9)
        expect(inside(row)).toBeGreaterThanOrEqual(-1e-9)
      }
    })
    and('三條大魚放得下', () => { expect(laid([FISH, FISH, FISH])).toHaveLength(3) })
  })

  scenario('鐵盤放滿時，下一件留在火邊等；夾走一件就空出位置', ({ given, then, when, and }) => {
    const w: { row: InRow[] } = { row: [] }
    given('三條魚都是客人的料理', () => { w.row = laid([FISH, FISH, FISH])! })
    then('第四條放不下、沒有保溫的可以讓：留在火邊等', () => { expect(trayPlace(w.row, FISH)).toBeNull() })
    when('夾走中間那條', () => { w.row = [w.row[0], w.row[2]] })
    then('剛烤好的放進中間空出來的地方，其他的不動', () => {
      const r = trayPlace(w.row, FISH)!
      expect(Math.abs(r.x)).toBeLessThan(0.06); expect(r.there).toEqual(w.row.map((o) => o.x))
    })
    and('空位都不夠寬、加起來夠的時候，盤上的往一邊靠攏，新的放在尾端', () => {
      const row: InRow[] = [{ x: -0.28, w: STICK }, { x: 0.12, w: STICK }], r = rowPlace(row, 0.5, TRAY_WIDE)!
      const now = [...row.map((o, i) => ({ x: r.there[i], w: o.w })), { x: r.x, w: 0.5 }]
      expect(r.there).not.toEqual(row.map((o) => o.x)); expect(between(now)).toBeGreaterThanOrEqual(ROW_AIR - 1e-9); expect(inside(now)).toBeGreaterThanOrEqual(-1e-9)
    })
  })

  scenario('鐵盤滿了，其中有保溫的：最舊的保溫那份給員工吃，讓位置給客人的', ({ given, then, and }) => {
    let row: InRow[] = []
    given('四件，第三件、第一件是保溫的（第三件最舊）', () => { row = laid([STICK, STICK, STICK, STICK])! })
    then('最舊的那份被吃掉，只吃一份', () => { expect(trayPlace(row, STICK, [2, 0])!.eat).toEqual([2]) })
    and('新的放進它原本的地方', () => { expect(trayPlace(row, STICK, [2, 0])!.x).toBeCloseTo(row[2].x, 9) })
    and('要放的比它寬，才再吃下一份', () => { expect(trayPlace(row, 0.6, [2, 0])!.eat).toEqual([2, 0]) })
  })

  scenario('外場用夾子把料理一件一件夾進盤子，全部夾完才端走', ({ then, and, but }) => {
    then('先拿起夾子，再一件接一件', () => {
      expect(tongTimes(3)).toEqual([TONG_TAKE_S, TONG_TAKE_S + TONG_S, TONG_TAKE_S + 2 * TONG_S])
    })
    and('每件之間隔一樣久，看得出是一件一件夾', () => { const t = tongTimes(4); for (let k = 1; k < t.length; k++) expect(t[k] - t[k - 1]).toBeCloseTo(TONG_S) })
    but('鐵盤上還有這盤的料理，就不端', () => { expect(plateGoes(1, 0)).toBe(false) })
    and('還有一件正夾在半空，也不端', () => { expect(plateGoes(0, 1)).toBe(false) })
    and('都在盤子上了才端走', () => { expect(plateGoes(0, 0)).toBe(true) })
  })
})
