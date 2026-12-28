import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { chopsShape, SETTING, SETTING_GAP, SETTING_R, dishShape, drinkSpots, fromPlateFrame, gapBetween, placeThings, plateShape, riceSpots, sakeSpots, soupSpot, toPlateFrame } from '@/game/service/placeSetting'
import type { PlateKind } from '@/game/service/plateSize'
import { SEAT_PITCH } from '@/shops/grill/bar'

// (item 1689, the owner's 「注意不穿模型」: a customer's can stood on the long plate's edge, another against the soy dish)
feature('客人座位上的飲料不壓到別的餐具', () => {
  for (const soySide of [1, -1]) {
    const where = soySide > 0 ? '醬油碟在客人左手邊（大部分座位）' : '醬油碟在客人右手邊（靠閘門的座位）'
    scenario(`${where}：飲料罐、杯子跟長盤、湯碗、醬油碟、前排小菜之間都留間距`, ({ given, then, and }) => {
      given(where, (w) => { Object.assign(w, drinkSpots(soySide)); w.things = placeThings(soySide) })
      then(`飲料罐離每一樣都至少 ${SETTING_GAP * 100} 公分（以前離長盤 1.1 公分、跟湯碗疊 2.8 公分）`, (w) => {
        for (const t of w.things) expect(gapBetween({ at: w.drink, r: SETTING_R.drink }, t.shape), t.name).toBeGreaterThanOrEqual(SETTING_GAP - 1e-9)
      })
      and('杯子也一樣（以前在罐子前面 7 公分，壓進前排小菜的位置）', (w) => {
        for (const t of w.things) expect(gapBetween({ at: w.cup, r: SETTING_R.cup }, t.shape), t.name).toBeGreaterThanOrEqual(SETTING_GAP - 1e-9)
      })
      and('杯子跟罐子不碰在一起', (w) => {
        expect(gapBetween({ at: w.cup, r: SETTING_R.cup }, { at: w.drink, r: SETTING_R.drink })).toBeGreaterThan(0)
      })
      and('罐子在湯碗那一側、長盤外面，伸手拿得到（離座位中間不到 35 公分）', (w) => {
        expect(Math.sign(w.drink[0])).toBe(-soySide)
        expect(Math.hypot(w.drink[0], w.drink[1])).toBeLessThan(0.35)
        expect(Math.hypot(w.cup[0], w.cup[1])).toBeLessThan(0.35)
      })
    })
  }

  // (item 1831: the plates half as big again: everything round them set out anew)
  for (const soySide of [1, -1]) scenario(`換了大盤子，清酒、飯、湯和醬油碟還是各有各的位置（醬油碟在客人${soySide > 0 ? '左' : '右'}手邊）`, ({ given, then, and }) => {
    given('一位客人點了湯、飲料和清酒，盤子可能是四種裡的任何一種', (w) => {
      const soy = { at: [soySide * SETTING.sauce[0], SETTING.sauce[1]] as const, r: SETTING_R.soy }, soup = { at: soupSpot(soySide), r: SETTING_R.soup }
      const { drink, cup } = drinkSpots(soySide), [{ sake, cup: sakeCup }] = sakeSpots(soySide)
      w.round = { soy, soup, drink: { at: drink, r: SETTING_R.drink }, cup: { at: cup, r: SETTING_R.cup }, sake: { at: sake, r: SETTING_R.sake }, sakeCup: { at: sakeCup, r: SETTING_R.sakeCup } }
    })
    then(`醬油碟、湯碗、飲料、杯子、酒壺、酒杯離哪一種盤子都至少 ${SETTING_GAP * 100} 公分`, (w) => {
      for (const kind of ['long', 'round', 'mame', 'wide'] as const) for (const [name, r] of Object.entries(w.round as Record<string, { at: [number, number]; r: number }>)) expect(gapBetween(r, plateShape(kind)), `${name}、${kind}`).toBeGreaterThanOrEqual(SETTING_GAP - 1e-9)
    })
    and('它們彼此也不碰到（飲料和它的杯子是一組，可以靠近一點）', (w) => {
      const all = Object.entries(w.round as Record<string, { at: [number, number]; r: number }>)
      all.forEach(([a, p], i) => all.forEach(([b, q], j) => { if (j > i) expect(gapBetween(p, q), `${a}、${b}`).toBeGreaterThan(a === 'drink' && b === 'cup' ? 0 : SETTING_GAP - 1e-9) }))
    })
    and('爐子上做的菜放在前面一排，碰不到酒壺和酒杯', (w) => {
      for (const oval of [false, true]) for (const it of ['sake', 'sakeCup'] as const) expect(gapBetween(w.round[it], dishShape(-soySide, oval)), it).toBeGreaterThanOrEqual(SETTING_GAP - 1e-9)
    })
    and('飯碗放在盤子前面，不壓到盤子', () => {
      for (const kind of ['long', 'round', 'mame', 'wide'] as PlateKind[]) for (const at of riceSpots(kind, soySide).slice(0, 2)) expect(gapBetween({ at, r: SETTING_R.rice }, plateShape(kind)), kind).toBeGreaterThanOrEqual(0.005)
    })
    and('筷子橫在盤子前面，坐著伸手就拿得到，不壓到飯碗、杯子、酒壺和盤子', (w) => {
      const CHOPS = chopsShape(soySide)
      for (const kind of ['long', 'round', 'mame', 'wide'] as PlateKind[]) {
        expect(plateShape(kind).at[1] - plateShape(kind).half[1] - (CHOPS.at[1] + CHOPS.half[1]), kind).toBeGreaterThanOrEqual(SETTING_GAP)
        expect(gapBetween({ at: riceSpots(kind, soySide)[0], r: SETTING_R.rice }, CHOPS), `飯、${kind}`).toBeGreaterThanOrEqual(0.005)
      }
      for (const [name, r] of Object.entries(w.round as Record<string, { at: [number, number]; r: number }>)) expect(gapBetween(r, CHOPS), name).toBeGreaterThanOrEqual(SETTING_GAP - 1e-9)
      // (sat 0.58 back from the place's middle, a grown-up 0.823 and a child 0.65 of their own measure: bodies leant no more than 30° and an arm of 0.4)
      for (const [who, size] of [['大人', 0.823], ['小孩', 0.65]] as const) expect((0.58 + CHOPS.at[1]) / size, who).toBeLessThan(0.7)
    })
    and('湯碗在盤子的近角旁，大人轉過去兩手捧得到；爐子上做的菜在湯碗後面，不碰到湯碗，也不碰到隔壁那位的醬油碟', (w) => {
      const [x, z] = w.round.soup.at as [number, number]
      expect(Math.hypot(x, 0.58 + z) / 0.823).toBeLessThan(0.71)
      for (const oval of [false, true]) {
        const dish = dishShape(-soySide, oval)
        expect(gapBetween(w.round.soup, dish)).toBeGreaterThanOrEqual(0.005)
        expect(gapBetween({ at: [-soySide * (SEAT_PITCH - SETTING.sauce[0]), SETTING.sauce[1]], r: SETTING_R.soy }, dish)).toBeGreaterThanOrEqual(SETTING_GAP)
      }
    })
  })

  scenario('盤子收走前留在旁邊的空罐，畫在客人原本放的位置，不跟著盤子轉', ({ given, when, then }) => {
    given('第一排吧台的盤子轉了 36°、側邊吧台的轉了 126°（擺成順著吧台）', (w) => { w.yaws = [36, 126].map((d) => (d * Math.PI) / 180) })
    when('把罐子相對盤子中心的位置（吧台座標）換成盤子自己的座標，再照盤子的轉向畫出來', (w) => {
      w.back = w.yaws.map((yaw: number) => {
        const off: [number, number] = [-0.215, 0.03]
        // (the group's turn, three's rotation.y, applied to the offset put into its frame: fromPlateFrame)
        const local = toPlateFrame(off[0], off[1], yaw)
        return { off, drawn: fromPlateFrame(local[0], local[1], yaw), unturned: fromPlateFrame(off[0], off[1], yaw) }
      })
    })
    then('畫出來的位置跟原本放的位置差不到 0.1 公釐（以前差 13～36 公分，跑到醬油碟旁邊）', (w) => {
      for (const b of w.back) expect(Math.hypot(b.drawn[0] - b.off[0], b.drawn[1] - b.off[1])).toBeLessThan(1e-4)
      // (and given as it was, unturned: 13 cm off at 36°, 33 cm at 126°)
      for (const b of w.back) expect(Math.hypot(b.unturned[0] - b.off[0], b.unturned[1] - b.off[1])).toBeGreaterThan(0.1)
    })
  })
})
