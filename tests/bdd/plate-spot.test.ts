import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { isSpecial } from '@/data/specialFish'
import { GARNISHES, GARNISH_OF, LEAF_AT, ON_LEAF, garnishFor } from '@/game/service/garnish'
import { LAP_MOST, OFF_PLATE, OVER_MOST, PLATE_DIMS, fillsPlatter, offPlate, platePlan, plateSpotFor, platterHolds, takenAway, type PlatePlan } from '@/game/service/plateSize'

// (item 557, the owner's 「模型發現都沒擺好」; item 1333, the owner's 「食物比例真的太小了」; item 1831, the food full-sized and the plates made to it)
const FOODS = Object.keys(SERVED_SHAPES).filter((id) => !OFF_PLATE.has(id))
/** the kinds that lie differently: each thing in one piece, and one of those off a stick in pieces (they all take the same room) */
const KINDS = [...FOODS.filter((id) => SERVED_SHAPES[id].chunks === 1), 'Yakitori']

const CELL = 0.002
/**
 * How much of its things a plan has over the plate's edge (the most of any one, of its own area) and on one another (of the smaller), counted
 * over a grid of 2 mm by each thing's own outline seen from above (what's in pieces: its room), apart from how plateSize itself reckons it
 */
function check(plan: PlatePlan) {
  const { l, w } = PLATE_DIMS[plan.kind], sets = plan.ids.map((id, i) => {
    const s = plan.spots[i], shape = SERVED_SHAPES[id], cells = new Set<number>()
    let out = 0
    const nx = Math.ceil((l + 0.1) / 2 / CELL), nz = Math.ceil((w + 0.1) / 2 / CELL)
    for (let a = -nx; a <= nx; a++) for (let b = -nz; b <= nz; b++) {
      const x = a * CELL, z = b * CELL, dx = x - s.along, dz = z + s.across
      let on: boolean
      if (s.room) on = Math.pow(Math.abs(dx) / (s.room.along / 2), s.room.power) + Math.pow(Math.abs(dz) / (s.room.across / 2), s.room.power) <= 1
      else {
        const len = (shape.size[0] / 1000) * plan.size, k = Math.floor((dx / len + 0.5) * shape.back!.length)
        on = k >= 0 && k < shape.back!.length && dz >= (-shape.back![k] / 1000) * plan.size && dz <= (shape.front![k] / 1000) * plan.size
      }
      if (!on) continue
      cells.add((a + 500) * 1000 + b + 500)
      if (offPlate(plan.kind, x, z) > 0) out++
    }
    return { cells, out }
  })
  let over = 0, lap = 0
  sets.forEach(({ cells, out }, i) => {
    over = Math.max(over, out / cells.size)
    for (let j = 0; j < i; j++) { let n = 0; for (const c of cells) if (sets[j].cells.has(c)) n++; lap = Math.max(lap, n / Math.min(cells.size, sets[j].cells.size)) }
  })
  return { over, lap }
}
const said = (o: readonly string[]) => o.join('+')
/** what can be ordered together (item 2024: what fills the platter by itself has nothing else on it; item 2032: one rare fish off the market of a day, and one each) */
const together = (o: readonly string[]) => o.filter(isSpecial).length < 2 && o.every((id, i) => platterHolds(o.slice(0, i), [id]))

feature('盤上的擺法：照整張點單排好，每樣都在盤子裡、不疊住別的（第 557、1333、1831 項）', () => {
  scenario('單點一樣：在盤子中間，鋪滿盤子', ({ then, and }) => {
    then('都不超出盤緣', () => { for (const id of FOODS) expect(check(platePlan([id])).over, id).toBeLessThan(OVER_MOST) })
    and('離盤子正中間不到 2 公分', () => { for (const id of FOODS) { const s = platePlan([id]).spots[0]; expect(Math.hypot(s.along, s.across), id).toBeLessThan(0.02) } })
    and('照原本的大小上桌', () => { for (const id of FOODS) expect(platePlan([id]).size, id).toBe(1) })
  })

  scenario('一條魚配一串：大皿，魚在後排、料堆在前面，不疊住', ({ given, then, and }) => {
    given('一條鯖魚、一串雞肉串', (w) => { w.plan = platePlan(['Mackerel', 'Yakitori']) })
    then('魚離客人遠、料堆離客人近', (w) => { expect(w.plan.kind).toBe('wide'); expect(w.plan.spots[0].across).toBeGreaterThan(w.plan.spots[1].across) })
    and('都在盤子裡、不疊住，照原本的大小', (w) => { const c = check(w.plan); expect(c.over).toBeLessThan(OVER_MOST); expect(c.lap).toBeLessThan(LAP_MOST); expect(w.plan.size).toBe(1) })
    and('反過來點，擺的位置一樣', (w) => {
      const other = platePlan(['Yakitori', 'Mackerel'])
      expect(other.spots[1]).toEqual(w.plan.spots[0]); expect(other.spots[0]).toEqual(w.plan.spots[1])
    })
  })

  scenario('兩片魚片、兩串：在長角皿上左右並排', ({ then }) => {
    then('一左一右，不疊住、都在盤子裡', () => {
      for (const o of [['Salmon', 'Buri'], ['Yakitori', 'Negi'], ['Salmon', 'Yakitori']]) {
        const p = platePlan(o), c = check(p)
        expect(p.kind, said(o)).toBe('long'); expect(Math.sign(p.spots[0].along), said(o)).toBe(-Math.sign(p.spots[1].along))
        expect(c.over, said(o)).toBeLessThan(OVER_MOST); expect(c.lap, said(o)).toBeLessThan(LAP_MOST)
      }
    })
  })

  scenario('一道就鋪滿大皿的（伊勢龍蝦、喜知次、鹽烤香魚踊串）：盤上不再放別的烤物（第 2024 項）', ({ then, and, but }) => {
    then('就這三道，加上市集買回來的黑鮪魚下巴（第 2032 項）', () => { expect(FOODS.filter(fillsPlatter).sort()).toEqual(['IseEbi', 'Kinki', 'OdoriAyu', 'TunaKama']); for (const id of FOODS.filter(fillsPlatter)) expect(platePlan([id]).kind, id).toBe('wide') })
    and('點了其中一道，烤物都不再點；先點了別的烤物，也不再加這三道', () => {
      for (const id of FOODS.filter(fillsPlatter)) for (const x of FOODS) { expect(platterHolds([id], [x]), said([id, x])).toBe(false); expect(platterHolds([x], [id]), said([x, id])).toBe(false) }
      expect(platterHolds(['Rice', 'Kinki', 'MisoSoup'], ['Negi'])).toBe(false)
    })
    and('外帶也不點：沒有裝得下的盒子', () => { for (const id of FOODS) expect(takenAway([id]), id).toBe(!fillsPlatter(id)) })
    but('白飯、味噌湯、清酒、廚房做的各有各的碗，照樣配', () => { for (const x of [...OFF_PLATE, 'Edamame', 'Omurice', 'Fries']) { expect(platterHolds(['IseEbi'], [x]), x).toBe(true); expect(platterHolds([x], ['IseEbi']), x).toBe(true) } })
    and('別的烤物之間沒有這條', () => { expect(platterHolds(['ExtraFish'], ['Mackerel'])).toBe(true); expect(platterHolds(['ToroIwashi', 'Yakitori'], ['Hokke'])).toBe(true) })
  })

  scenario('任兩樣烤物點在一起：都在盤子裡，彼此不疊住', ({ given, then, and }) => {
    given('菜單上每兩樣點得到一起的烤物', (w) => { w.pairs = KINDS.flatMap((a, i) => KINDS.slice(i).map((b) => [a, b])).filter(together); expect(w.pairs.length).toBeGreaterThan(150) })
    then('沒有一樣超出盤緣、疊到別的（頂多兩片鰭、一個尾巴尖碰到）', (w) => {
      for (const o of w.pairs) { const p = platePlan(o), c = check(p); expect(c.over, said(o)).toBeLessThan(OVER_MOST + 0.015); expect(c.lap, said(o)).toBeLessThan(LAP_MOST + 0.03) }
    })
    and('照原本的大小，最多小半成', (w) => { for (const o of w.pairs) expect(platePlan(o).size, said(o)).toBeGreaterThanOrEqual(0.95) })
  }, 60000)

  scenario('任三樣烤物點在一起：一盤太滿就小一點，還是在盤子裡', ({ given, then, and }) => {
    given('菜單上的三樣一組，每十組看一組', (w) => {
      const all = KINDS.flatMap((a, i) => KINDS.slice(i).flatMap((b, j) => KINDS.slice(i + j).map((c) => [a, b, c]))).filter(together)
      w.all = all
      w.triples = all.filter((_, k) => k % 10 === 0)
    })
    then('最多小兩成', (w) => { for (const o of w.triples) expect(platePlan(o).size, said(o)).toBeGreaterThanOrEqual(0.8) })
    and('超出盤緣的不到半成，疊住的不到兩成', (w) => { for (const o of w.triples) { const c = check(platePlan(o)); expect(c.over, said(o)).toBeLessThan(0.07); expect(c.lap, said(o)).toBeLessThan(0.2) } })
    // (item 2024: of all of them, not of one in ten; it's three whole big fish together that touch, and there's one more of those, the two opened sardines)
    and('九成三的組合一點都不疊', (w) => { const bad = w.all.filter((o: string[]) => platePlan(o).lap > LAP_MOST || platePlan(o).over > OVER_MOST).length; expect(bad / w.all.length).toBeLessThan(0.07) })
    // (item 2032: with the market's rare fish among them there's half as many again to lay out: a minute wasn't enough of a busy computer)
  }, 150000)

  scenario('加點白飯、味噌湯、清酒、爐子上的菜：已經在盤上的不會突然跳位置', ({ then, and }) => {
    // (what a customer orders once they're sat is a bowl of rice (okawari); what's grilled is all ordered as they sit down)
    const more = ['Rice', 'MisoSoup', 'Sake', 'Edamame', 'Omurice', 'Rice']
    then('盤子、大小、每一樣的位置都一樣', () => {
      for (const o of [['Mackerel'], ['Yakitori'], ['Salmon', 'Onigiri'], ['Squid', 'Hokke'], ['Saury', 'Aji', 'Yakitori']]) {
        const was = platePlan(o)
        for (let k = 1; k <= more.length; k++) {
          const now = platePlan([...o, ...more.slice(0, k)])
          expect(now.kind, said(o)).toBe(was.kind); expect(now.size).toBe(was.size); expect(now.spots).toEqual(was.spots); expect(now.garnish).toEqual(was.garnish)
        }
      }
    })
    and('每一樣照點的順序問，得到自己的位置；同一樣點兩份，各有各的', () => {
      const o = ['MisoSoup', 'Yakitori', 'Rice', 'Mackerel', 'Yakitori'], p = platePlan(o)
      expect(plateSpotFor(o, 'Yakitori', 0)).toEqual(p.spots[0]); expect(plateSpotFor(o, 'Mackerel', 0)).toEqual(p.spots[1]); expect(plateSpotFor(o, 'Yakitori', 1)).toEqual(p.spots[2])
      expect(plateSpotFor(o, 'Yakitori', 0)).not.toEqual(plateSpotFor(o, 'Yakitori', 1))
    })
    and('點單以外多出來的一份放旁邊', () => { const s = plateSpotFor(['Scallop'], 'Scallop', 1); expect(s.across).not.toBe(0); expect(s.layer).toBe(0) })
  })

  scenario('盤飾照菜搭，不是每盤都一樣', ({ then, and }) => {
    then('每一樣烤物都有自己的盤飾', () => { for (const id of FOODS) expect(GARNISH_OF[id], id).toBeTruthy() })
    and('至少二十種配法', () => { expect(new Set(FOODS.map((id) => GARNISH_OF[id])).size).toBeGreaterThanOrEqual(20) })
    and('秋刀魚配蘿蔔泥和酢橘、香魚配嫩薑芽、雞肉串配高麗菜絲、米血糕配花生粉和香菜', () => {
      const bits = (id: string): string[] => GARNISHES[GARNISH_OF[id]].full.map(([b]) => b)
      expect(bits('Saury')).toEqual(expect.arrayContaining(['Daikon', 'Sudachi'])); expect(bits('ExtraFish')).toContain('Ginger')
      expect(bits('Yakitori')).toContain('Cabbage'); expect(bits('BloodCake')).toEqual(expect.arrayContaining(['Powder', 'Coriander']))
    })
    and('一盤好幾樣時跟著主角：魚先，再來串燒', () => { expect(garnishFor(['Onigiri', 'Yakitori', 'Mackerel'])).toBe('lemon'); expect(garnishFor(['Onigiri', 'Yakitori'])).toBe('cabbage') })
    and('單點的都放得下，在客人的右手前面，離盤緣還有一點', () => {
      for (const id of FOODS) {
        const p = platePlan([id]), g = p.garnish!
        expect(g?.set, id).toBe(GARNISH_OF[id]); expect(g.x, id).toBeGreaterThan(0); expect(g.z, id).toBeGreaterThan(0)
        const [gl, gw] = GARNISHES[g.set].size
        for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; expect(offPlate(p.kind, g.x + (gl / 200) * Math.cos(t), g.z + (gw / 200) * Math.sin(t)), id).toBeLessThan(0.001) }
      }
    })
    and('整條魚和魷魚躺在竹葉上，竹葉在盤子裡', () => {
      expect(LEAF_AT[0]).toBe('Sasa')
      for (const id of FOODS) expect(!!platePlan([id]).leaf, id).toBe(ON_LEAF.has(id))
      for (const id of ON_LEAF) { const p = platePlan([id]), [, x, z] = LEAF_AT; expect(offPlate(p.kind, p.leaf!.x + x / 100, p.leaf!.z + z / 100), id).toBeLessThan(-0.02) }
    })
  })
})
