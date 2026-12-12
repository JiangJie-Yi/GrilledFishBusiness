import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CROWD_LAP, CROWD_STEPS, PLATE_DIMS, PLATE_EDGE, SERVED_FOOT, keepOn, lapOf, plateCrowd, plateFor, plateLayout, plateSpotFor, type PlateKind, type PlateSpot } from '@/game/service/plateSize'

// (item 557, the owner's 「模型發現都沒擺好」; item 1333, the owner's 「食物比例真的太小了」: brought to their served sizes, the places side by
// side 3.4 cm apart had them off the plate's edge by as much as 2.9 cm and lying wholly on one another, tests/e2e/_plate1333.mjs)
/** its size as planned on a plate (SERVED_FOOT's), times how big what's on that plate is served (plateCrowd) */
const foot = (id: string, s = 1): readonly [number, number] => [SERVED_FOOT[id][0] * s, SERVED_FOOT[id][1] * s]
/** how far a thing at `s` runs over its plate's edge, PLATE_EDGE in (0: on it) */
const over = (kind: PlateKind, s: PlateSpot, [len, wide]: readonly [number, number]) => {
  let o: number
  if (kind === 'long') o = Math.max(Math.abs(s.across) + wide / 2 - (PLATE_DIMS.long.w / 2 - PLATE_EDGE), Math.abs(s.along) + len / 2 - (PLATE_DIMS.long.l / 2 - PLATE_EDGE))
  else {
    let most = 0
    for (let k = 0; k <= 64; k++) { const t = (k / 64) * Math.PI * 2; most = Math.max(most, Math.hypot(s.across + (wide / 2) * Math.cos(t), s.along + (len / 2) * Math.sin(t))) }
    o = most - (PLATE_DIMS[kind].w / 2 - PLATE_EDGE)
  }
  // (to a tenth of a millimetre)
  return o > 1e-4 ? o : 0
}
/** how much two things' outlines lie over each other, across the plate and along it */
const lap = (a: PlateSpot, fa: readonly [number, number], b: PlateSpot, fb: readonly [number, number]) => ({
  across: Math.max(0, Math.min(a.across + fa[1] / 2, b.across + fb[1] / 2) - Math.max(a.across - fa[1] / 2, b.across - fb[1] / 2)),
  along: Math.max(0, Math.min(a.along + fa[0] / 2, b.along + fb[0] / 2) - Math.max(a.along - fa[0] / 2, b.along - fb[0] / 2)),
})
const plan = (ids: string[]) => {
  const kind = plateFor(ids), crowd = plateCrowd(kind, ids)
  return { kind, crowd, spots: plateLayout(kind, ids), feet: ids.map((id) => foot(id, crowd)) }
}
/** the most any of a plan's things lies over another (of the smaller) */
const worst = (w: { spots: readonly PlateSpot[]; feet: readonly (readonly [number, number])[] }) => {
  let m = 0
  for (let i = 0; i < w.spots.length; i++) for (let j = i + 1; j < w.spots.length; j++) m = Math.max(m, lapOf(w.spots[i], w.feet[i], w.spots[j], w.feet[j]))
  return m
}

feature('盤上的擺法：照整張點單排好，每樣都在盤子裡（第 557、1333 項）', () => {
  scenario('長角皿上兩串干貝（店主圈的那盤）左右並排，都在盤子裡', ({ given, then, and }) => {
    given('兩串干貝', (w) => { Object.assign(w, plan(['Scallop', 'Scallop'])) })
    then('兩串都沒超出盤緣（以前第二串掉出後緣 2.6 公分）', (w) => { w.spots.forEach((s: PlateSpot, i: number) => expect(over(w.kind, s, w.feet[i])).toBe(0)) })
    and('以盤子中線左右對稱', (w) => { expect(w.spots[0].across).toBeCloseTo(-w.spots[1].across, 9); expect(w.spots[0].along).toBe(0) })
  })
  scenario('串燒配飯糰：沿盤長頭尾接著放，不疊在一起', ({ given, then, and }) => {
    given('一串雞肉串、一個飯糰放在長角皿上', (w) => { Object.assign(w, plan(['Yakitori', 'Onigiri'])) })
    then('是長角皿，兩樣在同一排', (w) => { expect(w.kind).toBe('long'); expect(w.spots[0].across).toBe(w.spots[1].across) })
    and('一點都不疊', (w) => { expect(lap(w.spots[0], w.feet[0], w.spots[1], w.feet[1]).along).toBe(0) })
    and('都在盤子裡', (w) => { expect(over(w.kind, w.spots[0], w.feet[0])).toBe(0); expect(over(w.kind, w.spots[1], w.feet[1])).toBe(0) })
    and('放得下，原本的大小上桌（不縮）', (w) => { expect(w.crowd).toBe(1) })
  })
  scenario('兩片魚片放長角皿，頭尾接著放', ({ given, then, and }) => {
    given('一片鮭魚、一片鰤魚', (w) => { Object.assign(w, plan(['Salmon', 'Buri'])) })
    then('丸皿放不下兩片上桌的魚片，改放長角皿', (w) => { expect(w.kind).toBe('long') })
    and('兩片不疊、都在盤子裡', (w) => {
      expect(lap(w.spots[0], w.feet[0], w.spots[1], w.feet[1]).along).toBe(0)
      expect(over(w.kind, w.spots[0], w.feet[0])).toBe(0); expect(over(w.kind, w.spots[1], w.feet[1])).toBe(0)
    })
  })
  scenario('一整條秋刀魚配馬鈴薯：沿盤長放不下，就並排', ({ given, then, and }) => {
    given('一條秋刀魚、一顆馬鈴薯', (w) => { Object.assign(w, plan(['Saury', 'Potato'])) })
    then('魚在後排、馬鈴薯在前排', (w) => { expect(w.spots[0].across).toBeLessThan(w.spots[1].across) })
    and('都在盤子裡', (w) => { expect(over(w.kind, w.spots[0], w.feet[0])).toBe(0); expect(over(w.kind, w.spots[1], w.feet[1])).toBe(0) })
  })
  scenario('三串並排放不下：找疊得最少的擺法', ({ given, then, and }) => {
    const ids = ['Scallop', 'Eggplant', 'PorkBelly']
    given('三串（干貝、茄子、五花）', (w) => { Object.assign(w, plan(ids)) })
    then('三串都在盤子裡', (w) => { ids.forEach((id, i) => expect(over(w.kind, w.spots[i], w.feet[i]), id).toBe(0)) })
    // (item 1556: a quarter before; the sizes measured again as each model's own, not one portion's random size (SERVED_FOOT), the eggplant's
    // rounds made fuller, 4.3 → 5 cm wide served: the least they lie over each other 22 → 25%, still under the crowded plate's CROWD_LAP)
    and('疊最多的兩串，蓋住的不到小的那串三成，原大上桌不縮小（三串並排鋪滿盤寬時是一半以上）', (w) => { expect(worst(w)).toBeLessThan(CROWD_LAP); expect(w.crowd).toBe(1) })
  })
  scenario('喉黑配鮭魚：並排會整片蓋住，改成頭尾接著放', ({ given, then, and }) => {
    given('一條喉黑（盤子一樣寬）、一片鮭魚', (w) => { Object.assign(w, plan(['Nodoguro', 'Salmon'])) })
    then('兩樣在同一排，沿盤長放', (w) => { expect(w.spots[0].across).toBeCloseTo(w.spots[1].across, 9); expect(w.spots[0].along).not.toBeCloseTo(w.spots[1].along, 2) })
    // (item 1556: a tenth before, when SERVED_FOOT had the nodoguro 18.7 cm from one portion's random size; as its model is, 19.9 (the one
    // before this item 20.6), and with the fillet end to end it's 1.7 cm over the plate's room)
    and('只在頭尾疊一點（不到鮭魚的兩成；並排是整片）', (w) => { expect(worst(w)).toBeLessThan(0.2) })
    and('都在盤子裡', (w) => { expect(over(w.kind, w.spots[0], w.feet[0])).toBe(0); expect(over(w.kind, w.spots[1], w.feet[1])).toBe(0) })
  })
  scenario('一盤太滿（一整隻魷魚配香菇串）：盤上每樣一起小一點，疊住的不超過三成', ({ given, then, and }) => {
    given('一整隻魷魚（長角皿的八成）、一串香菇', (w) => { Object.assign(w, plan(['Squid', 'GrilledShiitake'])) })
    then('比上桌的大小小一點，最多小兩成', (w) => { expect(w.crowd).toBeLessThan(1); expect(w.crowd).toBeGreaterThanOrEqual(CROWD_STEPS[CROWD_STEPS.length - 1]) })
    and('疊住的不超過香菇串的三成（原大時六成五，香菇串躺在魷魚上）', (w) => { expect(worst(w)).toBeLessThanOrEqual(CROWD_LAP) })
    and('都在盤子裡', (w) => { expect(over(w.kind, w.spots[0], w.feet[0])).toBe(0); expect(over(w.kind, w.spots[1], w.feet[1])).toBe(0) })
  })
  scenario('一盤放不下的單（一整隻魷魚配一條喉黑）：小兩成還是疊著放，但都在盤子裡、沒有一樣整個被蓋住', ({ given, then, and }) => {
    given('一整隻魷魚、一條喉黑', (w) => { Object.assign(w, plan(['Squid', 'Nodoguro'])) })
    then('小兩成', (w) => { expect(w.crowd).toBe(CROWD_STEPS[CROWD_STEPS.length - 1]) })
    and('都在盤子裡', (w) => { expect(over(w.kind, w.spots[0], w.feet[0])).toBe(0); expect(over(w.kind, w.spots[1], w.feet[1])).toBe(0) })
    and('疊著，但蓋住的不到九成', (w) => { expect(worst(w)).toBeLessThan(0.9) })
  })
  scenario('並排放得下的就不疊，在盤子中間稍微隔開', ({ given, then, and }) => {
    given('兩串雞肉串', (w) => { Object.assign(w, plan(['Yakitori', 'Yakitori'])) })
    then('兩串不疊', (w) => { expect(lap(w.spots[0], w.feet[0], w.spots[1], w.feet[1]).across).toBe(0) })
    and('整組在盤子中間', (w) => { expect(w.spots[0].across + w.spots[1].across).toBeCloseTo(0, 9) })
  })
  scenario('丸皿：一片魚片在正中，兩個小件並排，都不超出盤緣', ({ then, and }) => {
    then('一片鰤魚在丸皿正中，不超出盤緣', () => {
      const { kind, spots, feet } = plan(['Buri'])
      expect(kind).toBe('round'); expect(spots[0].across).toBeCloseTo(0, 9); expect(spots[0].along).toBeCloseTo(0, 9); expect(over(kind, spots[0], feet[0])).toBe(0)
    })
    and('兩個年糕在丸皿上並排、不疊', () => {
      const { kind, spots, feet } = plan(['NetMochi', 'NetMochi'])
      expect(kind).toBe('round'); expect(lap(spots[0], feet[0], spots[1], feet[1]).across).toBe(0)
      spots.forEach((s, i) => expect(over(kind, s, feet[i])).toBe(0))
    })
  })
  scenario('每一份照自己上桌的大小收在盤子裡', ({ then, and, but }) => {
    then('比規劃寬的那份往盤子中間收，不超出盤緣', () => {
      const s = keepOn('long', { across: 0.03, along: 0, layer: 0 }, 0.04, 0.08)
      expect(Math.abs(s.across) + 0.04).toBeCloseTo(PLATE_DIMS.long.w / 2 - PLATE_EDGE, 9)
    })
    and('丸皿上偏一邊的，收到碰不到盤緣為止', () => {
      const s = keepOn('round', { across: 0.04, along: 0, layer: 0 }, 0.03, 0.05)
      expect(over('round', s, [0.1, 0.06])).toBe(0); expect(s.across).toBeGreaterThan(0.005)
    })
    but('比盤子還寬的放正中', () => { expect(keepOn('long', { across: 0.02, along: 0, layer: 0 }, 0.07, 0.1).across).toBe(0) })
    and('點單以外多出來的一份放旁邊，也收在盤子裡', () => {
      const s = plateSpotFor(['Scallop'], 'Scallop', 1, 0.0315, 0.09)
      expect(s.across).not.toBe(0); expect(over('long', s, [0.18, 0.063])).toBe(0)
    })
    and('另外裝碗的、灶上做的不佔盤子的位置', () => {
      const s = plateSpotFor(['MisoSoup', 'Rice', 'Yakitori', 'Sake'], 'Yakitori', 0)
      expect(s.across).toBeCloseTo(0, 9); expect(s.along).toBeCloseTo(0, 9)
    })
  })
  scenario('任兩樣、任三樣烤物點在一起，規劃的位置都在盤子裡', ({ given, then, and }) => {
    given('菜單上每一樣烤物', (w) => { w.ids = Object.keys(SERVED_FOOT).filter((id) => id !== 'ExtraFish') })
    then('任兩樣：都在盤子裡，沒有一樣被另一樣整個蓋住', (w) => {
      for (let a = 0; a < w.ids.length; a++) for (let b = a; b < w.ids.length; b++) {
        const c = [w.ids[a], w.ids[b]], p = plan(c)
        c.forEach((id, i) => expect(over(p.kind, p.spots[i], p.feet[i]), c.join('+')).toBe(0))
        expect(worst(p), c.join('+')).toBeLessThan(0.9)
      }
    })
    and('任兩樣：一盤太滿時小一點以後，還疊住小的那樣三成以上的不到百分之三（原大時兩成）', (w) => {
      let n = 0, many = 0
      for (let a = 0; a < w.ids.length; a++) for (let b = a; b < w.ids.length; b++) { n++; if (worst(plan([w.ids[a], w.ids[b]])) > CROWD_LAP) many++ }
      expect(many / n).toBeLessThan(0.03)
    })
    and('任三樣：都在盤子裡', (w) => {
      for (let a = 0; a < w.ids.length; a++) for (let b = a; b < w.ids.length; b++) for (let d = b; d < w.ids.length; d++) {
        const c = [w.ids[a], w.ids[b], w.ids[d]], p = plan(c)
        c.forEach((id, i) => expect(over(p.kind, p.spots[i], p.feet[i]), c.join('+')).toBe(0))
      }
    })
  })
})
