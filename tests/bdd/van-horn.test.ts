// (item 2022, the owner's 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAB_REST, comesTo, CREEP, driverDoes, goesOver, heardIn, hushed, inTheWay, kerbOf, neverPast, newDriver, PATIENCE, restsInCab, ROOM, ROUNDS, stepIns, STEP_PACE, wouldTouch, type Body, type Toot } from '@/game/stock/vanHorn'
import { driveTo, PACE, roadOf, TRUCK, type Drive } from '@/game/stock/vanRun'
import { opensWith } from '@/game/guests/doorLine'
import { OPEN_AT } from '@/game/world/hours'

/** the road before the shop as it is (the floor's frame): the truck's lane, its bay, the door */
const ROAD = roadOf([-5, 2.9], [-5.02, -2.02], 1.301), LANE = 5.696, SEVEN = 19 * 60
type One = Body & { id: number; home: { x: number; z: number }; to: { x: number; z: number } | null; from: number }
const one = (id: number, x: number, z: number): One => ({ id, x, z, stood: true, home: { x, z }, to: null, from: Infinity })
/** the line outside: the one at the door, the next on the ground before it, the one after that out on the road */
const LINE = () => [one(1, 1.301, 4.457), one(2, 1.301, 5.057), one(3, 1.301, 5.657)]
const nearest = (d: Drive, b: Body) => Math.hypot(Math.max(d.x - TRUCK.tail - b.x, 0, b.x - (d.x + TRUCK.nose)), Math.max(LANE - TRUCK.half - b.z, 0, b.z - (LANE + TRUCK.half)))

/** the truck off from its bay: as guestbar/delivery drives it, and those in its way as guestbar/vanWay has them; `deaf`: those who don't stir till they're asked the so-manieth time */
function drive(line: One[], { minute = SEVEN, deaf = {} as Record<number, number>, never = [] as number[], limit = 60, act = undefined as ((d: Drive, line: One[]) => void) | undefined } = {}) {
  const d: Drive = { x: ROAD.stop, v: 0, a: 0 }, driver = newDriver(), toots: { t: number; toot: Toot; gap: number }[] = [], dt = 1 / 30
  let t = 0, near = Infinity, tootAt = -1, hardest = 0
  for (; t < limit && d.x < ROAD.gone - 1e-3; t += dt) {
    const nose = d.x + TRUCK.nose, inWay = line.filter((b) => inTheWay(b, nose, LANE)), least = (l: One[]) => l.reduce((m, b) => Math.min(m, b.x), Infinity)
    const first = least(inWay), stood = least(inWay.filter((b) => b.stood)), going = least(inWay.filter((b) => !b.stood)), most = neverPast(least(line.filter((b) => wouldTouch(b, nose, LANE))))
    const toot = driverDoes(driver, stood < Infinity ? 'stood' : going < Infinity ? 'going' : null, d.v < 0.06, minute, dt)
    if (toot) {
      toots.push({ t, toot, gap: first - ROOM.body - nose }); tootAt = t
      const at = stepIns(line.map((b) => ({ k: b.id, ...b.home })), [], LANE, [-1, 2.9])
      for (const b of line) if (!b.to && at.has(b.id) && toots.length > (deaf[b.id] ?? 0) && !never.includes(b.id)) { b.to = at.get(b.id)!; b.from = tootAt + heardIn((b.id * 0.37) % 1) }
    }
    const was = d.v
    driveTo(d, Math.min(ROAD.gone, comesTo(d, stood, going, most, driver.creeps)), driver.creeps ? CREEP : PACE.road, dt)
    if (d.x < ROAD.gone - 1e-3) hardest = Math.max(hardest, (was - d.v) / dt)
    act?.(d, line)
    for (const b of line) if (b.to && t > b.from) {
      const dx = b.to.x - b.x, dz = b.to.z - b.z, far = Math.hypot(dx, dz), go = Math.min(far, STEP_PACE * dt)
      if (far > 1e-6) { b.x += (dx / far) * go; b.z += (dz / far) * go }
      b.stood = far < 1e-3
    }
    for (const b of line) near = Math.min(near, nearest(d, b))
  }
  return { t, toots, near, hardest, gone: d.x >= ROAD.gone - 1e-3 }
}

feature('排隊的人擋到送貨車，車子按喇叭', () => {
  scenario('擋到路的才算：看人真正站的位置，不看隊伍有多長', ({ given, then, and }) => {
    const nose = ROAD.hold + TRUCK.nose
    given('車要開走，車頭停在門口的過道前', () => { expect(nose).toBeCloseTo(0.6, 1) })
    then('站在路上的那位擋到', () => { expect(inTheWay({ x: 1.301, z: 5.657, stood: true }, nose, LANE)).toBe(true) })
    and('站在路邊、後照鏡會擦到的也算；同一個位置，人是走過去的就不算', () => {
      expect(inTheWay({ x: 1.301, z: 4.98, stood: true }, nose, LANE)).toBe(true)
      expect(inTheWay({ x: 1.301, z: 4.98, stood: false }, nose, LANE)).toBe(false)
    })
    and('門口台階上的不算，車尾後面的也不算', () => {
      expect(inTheWay({ x: 1.301, z: 4.457, stood: true }, nose, LANE)).toBe(false)
      expect(inTheWay({ x: nose - 1, z: LANE, stood: true }, nose, LANE)).toBe(false)
    })
  })

  scenario('按兩聲短的，隊伍讓開，車開過去', ({ when, then, and }) => {
    let r = drive([])
    const line = LINE()
    when('三個人排在門口，車要開走', () => { r = drive(line) })
    then('只按了一次：兩聲短的，沒有多說話', () => { expect(r.toots.map((x) => [x.toot.kind, x.toot.word])).toEqual([['short', false]]) })
    and('車停在人前面至少半個車身才按，而且先等了一下', () => { expect(r.toots[0].gap).toBeGreaterThanOrEqual(ROOM.short - 0.01); expect(r.toots[0].t).toBeGreaterThan(PATIENCE.stood) })
    and('車開走了，從頭到尾沒有碰到任何人，旁邊還留著後照鏡的空間', () => { expect(r.gone).toBe(true); expect(r.near).toBeGreaterThan(ROOM.body + 0.15) })
    and('十五秒內就過去了', () => { expect(r.t).toBeLessThan(15) })
  })

  scenario('讓出來的位置：靠到路邊一排，不疊在一起，先後順序不變', ({ then, and }) => {
    const line = LINE().map((b) => ({ k: b.id, x: b.x, z: b.z })), at = stepIns(line, [], LANE, [-1, 2.9]), kerb = kerbOf(LANE)
    then('門口那位不用動，後面兩位都退到路邊那條線上', () => { expect([...at.keys()]).toEqual([2, 3]); for (const p of at.values()) expect(p.z).toBeCloseTo(kerb, 5) })
    and('排前面的退一小步就好，後面的站到他旁邊', () => { expect(at.get(2)!.x).toBeCloseTo(1.301, 5); expect(Math.abs(at.get(3)!.x - 1.301)).toBeCloseTo(0.42, 5) })
    and('旁邊有人在等外帶，就讓到另一邊', () => { expect(stepIns(line, [{ x: 1.801, z: 4.9 }], LANE, [-1, 2.9]).get(3)!.x).toBeLessThan(1) })
    and('人再多也沒有兩個人站在同一個地方', () => {
      const many = Array.from({ length: 5 }, (_, i) => ({ k: i, x: 1.301, z: 4.457 + 0.6 * i })), to = [...stepIns(many, [], LANE, [-1, 2.9]).values()]
      for (const a of to) for (const b of to) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.38)
    })
  })

  scenario('第一次沒讓，再按一聲長的，司機探頭說借過；最多兩輪，不會卡死', ({ then, and }) => {
    then('有人沒聽見：第二次按長的，還說了一句', () => {
      const r = drive(LINE(), { deaf: { 3: 1 } })
      expect(r.toots.map((x) => [x.toot.kind, x.toot.word])).toEqual([['short', false], ['long', true]])
      expect(r.toots[1].t - r.toots[0].t).toBeGreaterThanOrEqual(PATIENCE.again - 0.05)
      expect(r.gone).toBe(true)
    })
    and('怎麼樣都不讓的人：按完兩輪就不再按，慢慢往前挪，貼近了也不碰到他', () => {
      const r = drive(LINE(), { never: [3], limit: 40 })
      expect(r.toots).toHaveLength(ROUNDS)
      expect(r.near).toBeGreaterThan(ROOM.body)
    })
    and('他一走開車就過去了：不用再等', () => {
      const line = LINE(); line[2].x = 9; line[2].home.x = 9
      expect(drive(line).gone).toBe(true)
    })
  })

  scenario('有人突然走到開動的車前面：煞得住，煞得急但不是一格就停死', ({ given, then, and }) => {
    let r = drive([])
    given('車已經開快了，前面不到一個車身的地方有人走出來', () => {
      let out = false
      r = drive([one(9, 9, 4.4)], { never: [9], limit: 12, act: (d, line) => { if (!out && d.v > 1.6) { out = true; line[0].x = d.x + TRUCK.nose + 1.1; line[0].z = LANE } } })
    })
    then('沒有碰到他', () => { expect(r.near).toBeGreaterThan(ROOM.body) })
    and('是踩煞車停下來的，不是一格就停死', () => { expect(r.hardest).toBeGreaterThan(2); expect(r.hardest).toBeLessThan(PACE.stamp * 1.6) })
  })

  scenario('只是有人走過去，等他過；一直有人走過去才按', ({ then, and }) => {
    const walks = (s: number) => { const d = newDriver(); for (let t = 0; t < s; t += 1 / 30) { const x = driverDoes(d, 'going', true, SEVEN, 1 / 30); if (x) return x } return null }
    then('走過去的那一兩秒不按', () => { expect(walks(2)).toBeNull() })
    and('人一直沒斷才按', () => { expect(walks(PATIENCE.stream + 0.2)?.kind).toBe('short') })
    and('沒有人擋到就不按', () => { expect(drive([one(1, 1.301, 4.457)]).toots).toEqual([]) })
  })

  scenario('店裡的人在門口搬貨、簽名：等他，不按喇叭', ({ then, and }) => {
    const waits = (s: number) => { const d = newDriver(); for (let t = 0; t < s; t += 1 / 30) if (driverDoes(d, 'ours', true, SEVEN, 1 / 30)) return 'toot'; return d.creeps }
    then('等他搬完，不催', () => { expect(waits(PATIENCE.ours - 0.5)).toBe(false) })
    and('他一直在那裡，也不按，貼著邊慢慢過去', () => { expect(waits(PATIENCE.ours + 0.5)).toBe(true) })
    and('他站在門口那幾疊前面不算擋路，走到路邊才算', () => {
      expect(inTheWay({ x: 0.45, z: 4.925, stood: false }, -1.5, LANE)).toBe(false)
      expect(inTheWay({ x: 1.32, z: 5.12, stood: false }, -0.5, LANE)).toBe(true)
    })
  })

  scenario('有人停在台階上要出來，看到車就等車先過；車也在等他：幾秒後車先走，不會兩邊僵著', ({ given, then, and }) => {
    given('他一直站在台階上', (w) => {
      w.at = 0
      for (let t = 0, held = 0; t < 60 && !w.at; t += 1 / 30) { held += 1 / 30; if (goesOver(false, 0, newDriver(), held)) w.at = t }
    })
    then('四秒多就開走', (w) => { expect(w.at).toBeGreaterThan(3); expect(w.at).toBeLessThan(6) })
    and('走道上空了，馬上就走', () => { expect(goesOver(false, 0.35, newDriver(), 0)).toBe(true) })
    and('剛有人踏出來，先等他', () => { expect(goesOver(false, 0, newDriver(), 1)).toBe(false) })
  })
  scenario('下午最後一台：開店前忙完，司機在車上歇到 16:35，開走時剛好碰上開門的隊伍', ({ then, and }) => {
    then('16:20 忙完的，等到開店後五分鐘才走', () => { expect(restsInCab(OPEN_AT - 10)).toBe(true); expect(restsInCab(OPEN_AT + 4)).toBe(true); expect(restsInCab(OPEN_AT + 5)).toBe(false) })
    and('更早忙完、晚上忙完的，照樣馬上走', () => { for (const m of [15 * 60 + 30, 16 * 60, 18 * 60, 23 * 60, 60]) expect(restsInCab(m)).toBe(false) })
    and('歇不超過二十分鐘', () => { expect(CAB_REST.to - CAB_REST.from).toBeLessThanOrEqual(20) })
    and('那時候開店等在門口的已經站成一排（隔一秒多一位，走到位不到五秒）', () => { expect(CAB_REST.to - OPEN_AT).toBeGreaterThanOrEqual(5); expect(opensWith(3, OPEN_AT + 1, false)).toBeGreaterThanOrEqual(2) })
  })
  scenario('晚上十點以後：先閃兩下大燈，喇叭只有很短很輕的一聲', ({ then, and }) => {
    then('十點以後、天亮以前都算', () => { expect([21 * 60 + 59, 22 * 60, 60, 6 * 60 + 59, 7 * 60].map(hushed)).toEqual([false, true, true, true, false]) })
    and('按的就不是平常那兩聲', () => { expect(drive(LINE(), { minute: 23 * 60 }).toots.map((x) => x.toot.kind)).toEqual(['hush']) })
  })
})
