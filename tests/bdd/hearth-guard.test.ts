import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BODY, keepOut, nearTable, PIT_ROOM, type HearthZones } from '@/game/kitchen/hearthGuard'

// (the shop's own: the cook table, its hearth's frame, the owner's notch and the third cook's bay, in the table's frame (Roasting); item
// 1090: the hearth six tenths as wide (its frame's half 0.744 across, 0.856 along), the notch and the owner's place in 0.465 nearer, the
// third cook's bay 0.53 deeper toward it and he as far in from its back wall)
const Z: HearthZones = {
  table: { along: [-1.8, 3.1], lay: [-2.1, 2.1] },
  pit: { along: [-0.206, 1.506], lay: [-0.744, 0.744] },
  notch: { along: [-0.04, 1.26], lay: [0.795, 2.1] },
  bay: { along: [1.8, 3.1], lay: [-0.98, 0.32] },
  // (item 2004: the first counter's cook face, and the side counter's)
  floorFrom: -2.209,
  sideFrom: -1.908,
}
const inPit = ([al, la]: [number, number], pad = 0) => al > Z.pit.along[0] - pad && al < Z.pit.along[1] + pad && la > Z.pit.lay[0] - pad && la < Z.pit.lay[1] + pad
const onTable = ([al, la]: [number, number]) => al > Z.table.along[0] - BODY + 1e-9 && al < Z.table.along[1] + BODY - 1e-9 && la > Z.table.lay[0] - BODY + 1e-9 && la < Z.table.lay[1] + BODY - 1e-9

feature('灶台與圍爐裏是禁區', () => {
  scenario('走進火爐裡的外場被推回桌子外', ({ given, when, then }) => {
    given('一位外場的腳落在火爐正中', (w) => { w.at = [0.65, 0] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'other', Z) })
    then('他站在灶台桌外，連桌邊的半個身體都不在桌上', (w) => { expect(onTable(w.now)).toBe(false) })
  })

  scenario('外場、二廚、收銀、客人都不能站進老闆的缺口', ({ given, when, then }) => {
    given('一位二廚走到老闆的缺口裡', (w) => { w.at = [0.61, 1.9] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'other', Z) })
    then('他被推到桌子前面', (w) => { expect(onTable(w.now)).toBe(false); expect(w.now[1]).toBeCloseTo(Z.table.lay[1] + BODY) })
  })

  scenario('老闆站在自己的缺口裡不受影響', ({ given, when, then }) => {
    given('老闆站在缺口的木台階上', (w) => { w.at = [0.61, 1.835] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'owner', Z) })
    then('他還在原地', (w) => { expect(w.now).toEqual([0.61, 1.835]) })
  })

  scenario('老闆也不能踩進火爐', ({ given, when, then, and }) => {
    given('老闆往前踩到火爐框邊', (w) => { w.at = [0.61, 1.3] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'owner', Z) })
    then('他被擋在缺口裡，離火爐框留著身體的距離', (w) => { expect(inPit(w.now, PIT_ROOM + BODY - 1e-9)).toBe(false) })
    and('他沒有被推出缺口的兩側', (w) => { expect(w.now[0]).toBeCloseTo(0.61) })
  })

  scenario('三廚站在自己的凹槽裡不受影響，但也不能進火爐', ({ given, when, then, and }) => {
    given('三廚站在灶台尾端的凹槽，另一位三廚走進了火爐', (w) => { w.home = [2.215, -0.33]; w.lost = [1.5, 0] })
    when('這一格畫出來之前', (w) => { w.a = keepOut(w.home[0], w.home[1], 'sous', Z); w.b = keepOut(w.lost[0], w.lost[1], 'sous', Z) })
    then('在凹槽裡的還在原地', (w) => { expect(w.a).toEqual([2.215, -0.33]) })
    and('走進火爐的被推出火爐', (w) => { expect(inPit(w.b, PIT_ROOM)).toBe(false) })
  })

  scenario('取料的站位落在桌面裡（二廚去蔬菜架）：出發前就移到桌邊外，走到那裡、站在那裡都不會再被推', ({ given, when, then, and }) => {
    given('二廚去蔬菜架的站位算在砧板那裡，桌面裡 0.75', (w) => { w.spot = [-0.779, 1.603] })
    when('出發前照禁區的規則移出桌面', (w) => { w.at = keepOut(w.spot[0], w.spot[1], 'other', Z) })
    then('站位在桌邊外（留半個身體）', (w) => { expect(onTable(w.at)).toBe(false); expect(w.at[1]).toBeCloseTo(Z.table.lay[1] + BODY) })
    and('他站在那裡，每一格都不會再被推', (w) => { expect(keepOut(w.at[0], w.at[1], 'other', Z)).toEqual(w.at) })
  })

  scenario('站在灶台外的人不受影響', ({ given, when, then }) => {
    given('一位外場站在桌子前的走道上', (w) => { w.at = [0.2, 3.0] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'other', Z) })
    then('他還在原地', (w) => { expect(w.now).toEqual([0.2, 3.0]) })
  })

  scenario('離灶台遠的人不用一個一個算，近的才算', ({ given, then, and }) => {
    given('整間店的地上每隔 5 公分一個點（灶台的座標裡）', (w) => {
      w.pts = [] as [number, number][]
      for (let al = -4; al <= 5.5; al += 0.05) for (let la = -4.5; la <= 4.5; la += 0.05) w.pts.push([al, la])
    })
    then('說「不近」的每一點，照禁區的規則都留在原地', (w) => {
      for (const [al, la] of w.pts) if (!nearTable(al, la, Z)) expect(keepOut(al, la, 'other', Z)).toEqual([al, la])
    })
    and('會被移開的每一點，都說「近」（三種人都是）', (w) => {
      for (const role of ['other', 'owner', 'sous'] as const) for (const [al, la] of w.pts) {
        const [a2, l2] = keepOut(al, la, role, Z)
        if (a2 !== al || l2 !== la) expect(nearTable(al, la, Z)).toBe(true)
      }
    })
  })

  // (item 2004, the owner's 「注意角色穿牆」: one of the staff stood in the bar between two customers, put out of the table by its side toward them)
  scenario('料理台靠吧台那一側站不下人，不從那一側推出去', ({ given, when, then, and }) => {
    given('一位外場在料理台靠吧台的那半邊', (w) => { w.at = [0.65, -1.9] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'other', Z) })
    then('她站到桌子外、廚房的地板上，不在吧台裡', (w) => { expect(onTable(w.now)).toBe(false); expect(w.now[1]).toBeGreaterThanOrEqual(Z.floorFrom!) })
    and('桌上的每一個位置、不管是誰，都不會被推進吧台', () => {
      for (const who of ['other', 'owner', 'sous'] as const) for (let al = Z.sideFrom!; al <= 3.3; al += 0.1) for (let la = Z.floorFrom!; la <= 2.3; la += 0.1) {
        const [a, l] = keepOut(al, la, who, Z)
        expect(l).toBeGreaterThanOrEqual(Z.floorFrom! - 1e-9); expect(a).toBeGreaterThanOrEqual(Z.sideFrom! - 1e-9)
      }
    })
  })
  scenario('料理台靠側吧台那一端也站不下人，不從那一端推出去', ({ given, when, then }) => {
    given('一位外場在料理台裡，離靠側吧台的那一端最近', (w) => { w.at = [0.44, -0.76] })
    when('這一格畫出來之前', (w) => { w.now = keepOut(w.at[0], w.at[1], 'other', Z) })
    then('她站到桌子另一頭的地板上，不在側吧台裡', (w) => { expect(onTable(w.now)).toBe(false); expect(w.now[0]).toBeCloseTo(Z.table.along[1] + BODY) })
  })
})
