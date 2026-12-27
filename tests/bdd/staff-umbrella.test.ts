import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AWAY, BROLLY_S, OVERHEAD_OPEN, SHELTER, awayStep, brollyStep, newBrolly, openAt, outFront, roomAt, type Brolly, type PropBox } from '@/game/staff/rainTrip'
import { EAVE_Z } from '@/game/guests/eaveRain'
import { RAIN_GEAR } from '@/game/world/weather'
import { SLAB_Y, backWay, yardWay, type YardPlan } from '@/game/world/yard'
import { backyard } from './backyard.plan'

// (the umbrella the figures carry (scene/people/heldUmbrella's SHOULDER): kasatate.glb's canopy, its rim 0.3213 out and 0.1391 down from its
// tip, drawn 1.6 times as big, leant 0.16 forward and 0.12 in over the head: how far out its rim's low side reaches from the tip, all the way open)
const REACH = Math.hypot(0.3213, 0.1391) * Math.cos(Math.atan2(0.1391, 0.3213) - Math.hypot(0.16, 0.12)) * 1.6
/** how far behind them its middle is (up from behind the shoulder, leant forward over them) */
const BEHIND = 0.008
const DT = 1 / 60
/** (the way in's frame) how high a canopy's rim and its tip are, over one stood on the earth out front with it on the shoulder */
const RIM_Y = 0.13, TIP_Y = 0.69
/** the door's line out (scene's look-door: the way in's lane), on the earth before the shop */
const LANE_X = 0.149, EARTH = -0.46
/** (the bar's units a second) the owner walking on his own (Boss's WALK_SPEED), the stock keeper (stocker's trips), the owner out to the
 * stone lantern (guestbar/walking's SPEED) */
const PACES = [0.9, 1.0, 1.32]

type Frame = { t: number; z: number; open: number; held: boolean }
/** a walk along the door's line from `from` to `to` at `speed`, it raining `rain`; the canopy's middle a little behind them as they go
 * (BEHIND), the room round it the wall's (and `props`') */
function walk(b: Brolly, from: number, to: number, speed: number, rain: number, props: PropBox[] = [], x = LANE_X) {
  const log: Frame[] = [], dir = Math.sign(to - from)
  let z = from, t = 0
  while ((to - z) * dir > 1e-9) {
    z += dir * Math.min(speed * DT, Math.abs(to - z)); t += DT
    const cz = z - BEHIND * dir
    brollyStep(b, { x, y: EARTH, z, rain, room: roomAt(x, cz, RIM_Y, TIP_Y, REACH, props), overhead: false }, DT)
    log.push({ t, z, open: b.open, held: b.held })
  }
  return log
}
/** standing there for `s` seconds */
function stand(b: Brolly, z: number, s: number, rain: number, overhead = false, x = LANE_X) {
  for (let t = 0; t < s; t += DT) brollyStep(b, { x, y: EARTH, z, rain, room: roomAt(x, z, RIM_Y, TIP_Y, REACH, []), overhead }, DT)
  return b
}

feature('員工與老闆下雨天出門撐傘（第 1764 項）', () => {
  scenario('從後門出去倒垃圾也撐傘（第 1976 項）：在門口的雨遮下就打開，踏下第一階前全開，沿著垃圾桶走都遮得住', ({ given, then, and }) => {
    let p: YardPlan
    /** a place in the yard (the floor's frame) in the back door's own */
    const at = (x: number, z: number): [number, number] => { const w = backWay(p); return [w.x - x, w.z - z] }
    given('排好的後院', () => { p = backyard() })
    then('還在門框裡時沒拿傘；過了門框才拿起，收著的', () => {
      const [x, z] = at(...yardWay(p).sill)
      expect(outFront(x, 0, z)).toBe(false)
      expect(openAt(x, z)).toBe(0)
    })
    and('走到雨遮的邊已經開了大半，踏下第一階時全開', () => {
      const [x, z] = at(p.door.x, p.door.outside - 0.52)
      expect(openAt(x, z)).toBeGreaterThan(0.75)
      expect(openAt(...at(p.door.x, p.steps.edges[1]))).toBe(1)
    })
    and('在每一個垃圾桶前面站著、沿著後巷這邊走，傘都開得滿，傘緣不碰牆', () => {
      for (const b of Object.values(p.boxes)) {
        const [x, z] = at((b[0] + b[2]) / 2, p.lane)
        expect(outFront(x, SLAB_Y, z)).toBe(true)
        expect(openAt(x, z)).toBe(1)
        expect(roomAt(x, z, RIM_Y, TIP_Y, REACH, [])).toBe(1)
      }
    })
    and('在店裡、在店門口，都不會被當成在後院', () => {
      for (const q of [[p.door.x, p.door.inside + 0.3], [-1, 0], [0.6, 4.6], [-3, 5]] as const) { const [x, z] = at(...q); expect(outFront(x, 0, z)).toBe(false) }
    })
  })

  scenario('走出門：過了門口才拿起傘，往屋簷外走一路打開，踏出屋簷時已經全開', ({ then, and }) => {
    then('老闆自己走、倉儲、老闆出門點燈三種步速：走到屋簷最裡的邊緣（z 1.06）時開到九成五以上（傘的後緣才剛離開店面的牆），踏出屋簷（EAVE_Z）時全開', () => {
      for (const v of PACES) {
        const log = walk(newBrolly(), 0.3, 1.3, v, 0.5)
        expect(log.find((f) => f.z >= 1.06)!.open).toBeGreaterThan(0.95)
        expect(log.find((f) => f.z >= EAVE_Z)!.open).toBeCloseTo(1, 6)
      }
    })
    and('門口以內還沒拿傘，門口一出來是收著的', () => {
      for (const v of PACES) {
        const log = walk(newBrolly(), 0.3, 1.3, v, 0.5)
        for (const f of log) if (f.z <= SHELTER.door) { expect(f.held).toBe(false); expect(f.open).toBe(0) }
        const first = log.find((f) => f.held)!
        expect(first.open).toBeLessThan(0.1)
      }
    })
    and('打開要一點時間，不是一下子：從開始打開到全開 0.3～0.6 秒', () => {
      for (const v of PACES) {
        const log = walk(newBrolly(), 0.3, 1.3, v, 0.5)
        const a = log.find((f) => f.open > 0.01)!, b = log.find((f) => f.open >= 0.999)!
        expect(b.t - a.t).toBeGreaterThanOrEqual(0.3 - 1e-9)
        expect(b.t - a.t).toBeLessThanOrEqual(0.6)
      }
    })
  })

  scenario('走回來：回到屋簷下慢慢收起，進門前已經收好、放回門邊', ({ given, then, and }) => {
    given('在雨中走到外面', (w) => { w.b = newBrolly(); walk(w.b, 0.3, 2.0, 1.0, 0.5) })
    then('走回門口的一路：在屋簷外是全開的，走到門口時已經收好', (w) => {
      const log = walk(w.b, 2.0, 0.3, 1.0, 0.5)
      for (const f of log) if (f.z >= 1.1) expect(f.open).toBeCloseTo(1, 6)
      const atDoor = log.find((f) => f.z <= SHELTER.door + 0.01)!
      expect(atDoor.open).toBeLessThan(0.05)
      w.log = log
    })
    and('越接近門口開得越小（收的時候一直在收，不會又打開）', (w) => {
      const log = w.log as Frame[]
      const under = log.filter((f) => f.z < 1.05 && f.z > SHELTER.door)
      for (let i = 1; i < under.length; i++) expect(under[i].open).toBeLessThanOrEqual(under[i - 1].open + 1e-9)
    })
    and('進了門口就放回去，手上沒有傘', (w) => {
      for (const f of w.log as Frame[]) if (f.z <= SHELTER.door) { expect(f.held).toBe(false); expect(f.open).toBe(0) }
    })
  })

  scenario('沒下雨就沒有傘；看得到雨（RAIN_GEAR）就拿', ({ then, and }) => {
    then('沒下雨走出去再走回來：一路都沒拿傘', () => {
      const b = newBrolly()
      for (const f of [...walk(b, 0.3, 2.0, 1.0, 0), ...walk(b, 2.0, 0.3, 1.0, 0)]) { expect(f.held).toBe(false); expect(f.open).toBe(0) }
    })
    and('雨小到剛看得到（RAIN_GEAR）也拿傘、打開', () => {
      const log = walk(newBrolly(), 0.3, 1.3, 1.0, RAIN_GEAR)
      expect(log[log.length - 1].held).toBe(true)
      expect(log[log.length - 1].open).toBeCloseTo(1, 6)
    })
  })

  scenario('人在外面時雨停了：收起來扛著，進門才放回；人在外面才下起雨：慢慢打開', ({ given, when, then, and }) => {
    given('在雨中走到外面（z 1.5）', (w) => { w.b = newBrolly(); walk(w.b, 0.3, 1.5, 1.0, 0.5) })
    when('雨停了站著', (w) => { stand(w.b, 1.5, BROLLY_S.wet + 0.05, 0) })
    then('傘收起來，還扛在肩上', (w) => {
      expect(w.b.open).toBe(0)
      expect(w.b.held).toBe(true)
    })
    and('雨又下了：0.1 秒時還沒全開，0.4 秒後全開', (w) => {
      stand(w.b, 1.5, 0.1, 0.5)
      expect(w.b.open).toBeGreaterThan(0)
      expect(w.b.open).toBeLessThan(0.5)
      stand(w.b, 1.5, BROLLY_S.wet, 0.5)
      expect(w.b.open).toBeCloseTo(1, 6)
    })
    and('出門時沒下雨、走到外面才下起來：一樣慢慢打開', () => {
      const b = newBrolly()
      walk(b, 0.3, 1.5, 1.0, 0)
      expect(b.held).toBe(false)
      stand(b, 1.5, 0.1, 0.5)
      expect(b.held).toBe(true)
      expect(b.open).toBeLessThan(0.5)
      stand(b, 1.5, BROLLY_S.wet, 0.5)
      expect(b.open).toBeCloseTo(1, 6)
    })
  })

  scenario('屋簷兩端以外也是雨：沿著店面走出屋簷的兩端就打開，傘緣不碰到牆', ({ then, and }) => {
    then('屋簷左端外（x -1.2）、右端外（x 0.9）：要打開', () => {
      expect(openAt(-1.2, 0.9)).toBe(1)
      expect(openAt(0.9, 0.9)).toBe(1)
      expect(openAt(LANE_X, 0.8)).toBeLessThan(1)
    })
    and('貼著牆（z 0.9）：開到傘緣離牆還有 SHELTER.clear 為止', () => {
      const room = roomAt(-1.2, 0.9, RIM_Y, TIP_Y, REACH, [])
      expect(room).toBeLessThan(1)
      expect(0.9 - room * REACH).toBeGreaterThanOrEqual(SHELTER.wall + SHELTER.clear - 1e-9)
    })
  })

  scenario('高的擺設旁（石燈籠、門口的竹子、菜單看板）：傘緣不碰到它；比傘緣低的不用讓', ({ given, then, and }) => {
    given('一座石燈籠：x -1.11～-0.78、z 0.59～0.92，從地上到 0.555', (w) => { w.lantern = { x0: -1.108, x1: -0.778, z0: 0.594, z1: 0.924, y0: -0.466, y1: 0.555 } })
    then('傘心離它 0.3 時，傘只開到傘緣離它 SHELTER.clear', (w) => {
      const room = roomAt(-0.48, 0.95, RIM_Y, TIP_Y, REACH, [w.lantern])
      expect(room * REACH).toBeLessThanOrEqual(0.3 - SHELTER.clear + 1e-9)
      expect(room).toBeGreaterThan(0)
    })
    and('比傘緣低的（垃圾桶的高度）、比傘頂高的（竹子伸到屋簷邊的枝葉）不用讓', (w) => {
      const low = { ...w.lantern, y1: -0.1 }, high = { ...w.lantern, y0: 1.3, y1: 1.5 }
      expect(roomAt(-0.48, 1.1, RIM_Y, TIP_Y, REACH, [w.lantern])).toBeLessThan(1)
      expect(roomAt(-0.48, 1.1, RIM_Y, TIP_Y, REACH, [low, high])).toBe(1)
    })
    and('走過它旁邊時就收小，過了再打開', (w) => {
      const b = newBrolly()
      walk(b, 0.3, 1.6, 1.0, 0.5)
      const log = walk(b, 1.6, 1.0, 1.0, 0.5, [w.lantern], -0.48)
      expect(Math.min(...log.map((f) => f.open))).toBeLessThan(1)
      for (const f of log) expect(f.open * REACH).toBeLessThanOrEqual(Math.max(0, Math.hypot(Math.max(0, -0.48 - -0.778), Math.max(0, f.z + BEHIND - 0.924)) - SHELTER.clear) + 1e-6)
    })
  })

  // (item 1821, item 1764's leftover) the owner lighting the stone lantern: stood where he does (the way in's frame), facing it, the umbrella's
  // middle 0.009 before his and 0.236 to the side away from it, its rod 0.688 long leant 0.16 forward; the lantern's roof by bands of its height
  // (all measured in the shop)
  scenario('站在石燈籠前點火：傘往後靠開，讓得開石燈籠的頂，傘面開得回來、遮得住頭', ({ given, when, then, and }) => {
    const ROD = 0.688, FORWARD = 0.16, SIDE = 0.236, HEAD = 0.27
    const HIM = { x: -0.718, z: 1.213 }, LAMP = { x: -0.943, z: 0.759 }, far = Math.hypot(LAMP.x - HIM.x, LAMP.z - HIM.z)
    const f = { x: (LAMP.x - HIM.x) / far, z: (LAMP.z - HIM.z) / far }
    /** its middle, leant that much further back: how far before him, and where */
    const before = (lean: number) => 0.009 + ROD * (Math.sin(FORWARD - lean) - Math.sin(FORWARD))
    const middle = (lean: number) => ({ x: HIM.x + f.x * before(lean) - f.z * SIDE, z: HIM.z + f.z * before(lean) + f.x * SIDE })
    const roof: PropBox[] = [{ x0: -1.06, x1: -0.83, z0: 0.65, z1: 0.87, y0: 0.4, y1: 0.5 }, { x0: -1.108, x1: -0.778, z0: 0.594, z1: 0.924, y0: -0.5, y1: 0 }]
    const room = (lean: number) => { const m = middle(lean); return roomAt(m.x, m.z, 0.15, 0.71, REACH, roof) }
    const step = (b: Brolly) => {
      const away = awayStep(Array.from({ length: AWAY.steps + 1 }, (_, i) => room((i / AWAY.steps) * AWAY.most))) / AWAY.steps
      return brollyStep(b, { ...HIM, y: EARTH, rain: 0.7, room: room(b.away * AWAY.most), overhead: false, away }, DT)
    }
    /** how much of the head's under it, seen from above */
    const under = (open: number, lean: number) => {
      let n = 0, all = 0
      for (let x = -HEAD; x <= HEAD; x += 0.01) for (let z = -HEAD; z <= HEAD; z += 0.01) if (x * x + z * z <= HEAD * HEAD) { all++; if (Math.hypot(x - SIDE, z - before(lean)) <= open * 0.3213 * 1.6) n++ }
      return n / all
    }
    given('在雨中走到它前面，傘還靠在肩上', (w) => { w.b = newBrolly(); w.b.held = true; w.b.wet = 1; step(w.b); w.first = room(0) })
    then('靠在肩上不動的話只開得到六成多，頭有三成淋在外面', (w) => {
      expect(w.first).toBeGreaterThan(0.6)
      expect(w.first).toBeLessThan(0.75)
      expect(under(w.first, 0)).toBeLessThan(0.7)
    })
    when('站定 0.6 秒', (w) => { for (let t = 0; t < 0.6; t += DT) step(w.b) })
    then('往後靠了一點（一半為止，再多頭就從前面露出來），開到九成五，頭有九成在傘下', (w) => {
      expect(w.b.away).toBeGreaterThan(0)
      expect(w.b.away).toBeLessThanOrEqual(0.5)
      expect(w.b.open).toBeGreaterThan(0.95)
      expect(under(w.b.open, w.b.away * AWAY.most)).toBeGreaterThan(0.9)
    })
    and('走開之後回到肩上', (w) => {
      for (let t = 0; t < 0.5; t += DT) brollyStep(w.b, { x: -0.1, z: 1.4, y: EARTH, rain: 0.7, room: 1, overhead: false, away: awayStep([1, 1, 1, 1, 1]) / AWAY.steps }, DT)
      expect(w.b.away).toBe(0)
      expect(w.b.open).toBe(1)
    })
    and('沒有東西擋著、或往後靠也沒有比較寬（店面的牆在側邊）就不靠', () => {
      expect(awayStep([1, 1, 1, 1, 1])).toBe(0)
      expect(awayStep([0.7, 0.7, 0.7, 0.7, 0.7])).toBe(0)
      expect(awayStep([0.4, 0.6, 0.8, 1, 1])).toBe(3)
      expect(awayStep([0.1, 0.3, 0.5, 0.4, 0.3])).toBe(2)
    })
  })

  scenario('掀起大垃圾箱的蓋子舉過頭：傘往後倒開、收小一點；放下蓋子再回來', ({ given, when, then, and }) => {
    given('在雨中站在大垃圾箱前（z 1.5）', (w) => { w.b = newBrolly(); walk(w.b, 0.3, 1.5, 1.0, 0.5) })
    when('蓋子舉過頭 0.5 秒', (w) => { stand(w.b, 1.5, 0.5, 0.5, true) })
    then('傘倒向後面、只開到 OVERHEAD_OPEN', (w) => {
      expect(w.b.back).toBe(1)
      expect(w.b.open).toBeCloseTo(OVERHEAD_OPEN, 6)
    })
    and('放下蓋子 0.5 秒：回到肩上、全開', (w) => {
      stand(w.b, 1.5, 0.5, 0.5, false)
      expect(w.b.back).toBe(0)
      expect(w.b.open).toBeCloseTo(1, 6)
    })
  })

  scenario('店裡、門口以內、樓上：都不拿傘', ({ then }) => {
    then('門口以內、樓上（高出店裡的地板）、店面兩邊很遠的地方都不算在外面', () => {
      expect(outFront(LANE_X, 0, SHELTER.door - 0.01)).toBe(false)
      expect(outFront(LANE_X, 2.4, 1.2)).toBe(false)
      expect(outFront(-9, EARTH, 1.2)).toBe(false)
      expect(outFront(LANE_X, EARTH, 1.2)).toBe(true)
      const b = stand(newBrolly(), 1.2, 0.5, 0.5)
      brollyStep(b, { x: LANE_X, y: 2.4, z: 1.2, rain: 0.5, room: 1, overhead: false }, DT)
      expect(b.held).toBe(false)
    })
  })
})
