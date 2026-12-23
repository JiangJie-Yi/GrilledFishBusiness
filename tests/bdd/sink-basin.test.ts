import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PLATE_DIMS, offPlate, type PlateKind } from '@/game/service/plateSize'
import { BASIN, BASIN_AT, BASIN_K, BASIN_REST, plateInBasin } from '@/game/service/sinkBasin'

const KINDS: PlateKind[] = ['long', 'wide', 'round', 'mame']
/** the small things along the basin's back: [where, how far out along the counter, how far toward the front], the basin's own units */
const SMALL = [
  ['飯碗', BASIN_AT.rice, 0.0525, 0.0525], ['泡鍋', BASIN_AT.pot, 0.042, 0.042], ['醬油碟', BASIN_AT.dish, 0.0452, 0.0452], ['湯碗', BASIN_AT.soup, 0.0505, 0.0505],
  // (two rests side by side)
  ['筷架', [BASIN_AT.rest[0] + BASIN_REST.gap / 2 / BASIN_K, BASIN_AT.rest[1]], 0.0062 + BASIN_REST.gap / 2, 0.0225],
].map(([name, at, hx, hz]) => ({ name: name as string, x: (at as number[])[0], z: (at as number[])[1], hx: (hx as number) / BASIN_K, hz: (hz as number) / BASIN_K, round: name !== '筷架' }))
/** the gap between two of them, along the row */
const between = (a: (typeof SMALL)[number], b: (typeof SMALL)[number]) => (a.round && b.round ? Math.hypot(a.x - b.x, a.z - b.z) - a.hx - b.hx : Math.abs(a.x - b.x) - a.hx - b.hx)

feature('水槽裡的東西各有各的位置（第 1831 項：盤子換大了，小東西改到後面一排）', () => {
  scenario('後面那一排：飯碗、泡鍋、醬油碟、筷架、湯碗', ({ then, and }) => {
    then('都在水槽的牆裡面', () => {
      for (const s of SMALL) {
        expect(BASIN.x - Math.abs(s.x) - s.hx, s.name).toBeGreaterThan(0)
        expect(BASIN.z - Math.abs(s.z) - s.hz, s.name).toBeGreaterThan(0)
      }
    })
    and('誰也不碰到誰', () => { for (const a of SMALL) for (const b of SMALL) if (a !== b) expect(between(a, b), `${a.name}、${b.name}`).toBeGreaterThan(0) })
  })
  scenario('一個盤子放進水槽，不管在哪裡放手，都落在水槽裡、不壓到後面那一排', ({ given, then, and }) => {
    given('四種盤子，在水槽上面每一處放手', (w) => {
      w.at = []
      for (const kind of KINDS) for (let x = -0.6; x <= 0.6; x += 0.05) for (let z = -0.6; z <= 0.6; z += 0.05) w.at.push({ kind, at: plateInBasin(kind, x, z) })
    })
    then('盤子不伸進水槽的牆', (w) => {
      for (const { kind, at } of w.at) {
        expect(BASIN.x - Math.abs(at[0]) - PLATE_DIMS[kind as PlateKind].l / 2 / BASIN_K, kind).toBeGreaterThan(0)
        expect(BASIN.z - Math.abs(at[1]) - PLATE_DIMS[kind as PlateKind].w / 2 / BASIN_K, kind).toBeGreaterThan(0)
      }
    })
    and('不壓到飯碗、泡鍋、醬油碟、筷架和湯碗', (w) => {
      for (const { kind, at } of w.at) for (const s of SMALL) {
        // (each one's edge toward the front, against the plate's)
        for (const a of [-1, 0, 1]) expect(offPlate(kind, (s.x + a * (s.round ? 0 : s.hx) - at[0]) * BASIN_K, (s.z + s.hz - at[1]) * BASIN_K), `${kind}、${s.name}`).toBeGreaterThan(0)
      }
    })
    and('原本就放得好好的，不會被挪動', () => { for (const kind of KINDS) expect(plateInBasin(kind, ...(BASIN_AT.plates as unknown as [number, number]))).toEqual([...BASIN_AT.plates]) })
  })
})
