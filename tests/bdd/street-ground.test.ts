import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DOOR_STOPS } from '@/game/world/doorGround'
import { DOOR_LANE, GRILL_COUNTERS, doorAt, genkanY } from '@/shops/grill/bar'

// (item 1189, the owner's 「人會浮空」: a rider out before the shop at night, as high as the shop's floor, over the street's earth)
// (doorAt: the doorway's own frame, x along the front, z out to the street; the building's face at z 0.45, its plinth to 0.48)
const cs = GRILL_COUNTERS
const at = (x: number, z: number) => genkanY(cs, doorAt(cs, x, z))

feature('店門外的人站在地面上，不浮空（第 1189 項）', () => {
  scenario('第二位外帶客在門外旁邊等的位置，跟街上同一個高度', ({ given, then }) => {
    given('客人從街上出現的地方（門前步道的盡頭）的高度', (w) => { w.street = at(DOOR_LANE.x, DOOR_LANE.street) })
    then('門外旁邊那個等候位置（步道旁 0.5、門外 1.48，game/world/doorGround 的 DOOR_STOPS）站在地面上', (w) => {
      expect(at(DOOR_LANE.x + DOOR_STOPS.aside, DOOR_STOPS.street)).toBeCloseTo(w.street, 3)
    })
  })
  scenario('店門前左右兩邊、比台階更遠的地方都是地面，比店裡的地板低', ({ given, then, and }) => {
    given('街上的地面', (w) => { w.street = at(DOOR_LANE.x, DOOR_LANE.street) })
    then('地面比店裡的地板低', (w) => { expect(w.street).toBeLessThan(-0.4) })
    and('門的左右兩邊（竹子、燈籠前）、離牆腳一步以外，都是地面', (w) => {
      for (const x of [-3, -2, -1.2, 1.2, 2, 3]) for (const z of [0.6, 1, 1.75, 2.5]) expect(at(x, z), `x ${x} z ${z}`).toBeCloseTo(w.street, 3)
    })
    and('比門前的台階、碎石更遠的地方也是地面', (w) => {
      for (const z of [3.6, 4.5, 6]) expect(at(DOOR_LANE.x, z), `z ${z}`).toBeCloseTo(w.street, 3)
    })
  })
  scenario('門前那一條照舊：先下兩階石階，再到碎石與地面；店裡照舊是地板', ({ then, and }) => {
    then('門外第一階、第二階一階比一階低，都比地面高', () => {
      const one = at(DOOR_LANE.x, 0.55), two = at(DOOR_LANE.x, 0.75), street = at(DOOR_LANE.x, DOOR_LANE.street)
      expect(one).toBeLessThan(-0.1)
      expect(two).toBeLessThan(one)
      expect(street).toBeLessThan(two)
    })
    and('門裡的玄關比地板低一階，店裡的地板是 0', () => {
      expect(at(DOOR_LANE.x, 0.2)).toBeLessThan(0)
      expect(at(DOOR_LANE.x, 0.2)).toBeGreaterThan(-0.2)
      expect(at(3, -1)).toBe(0)
    })
  })
})
