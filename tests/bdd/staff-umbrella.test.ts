import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BROLLY_S, OVERHEAD_OPEN, SHELTER, brollyStep, newBrolly, openAt, outFront, roomAt, type Brolly, type PropBox } from '@/game/staff/rainTrip'
import { EAVE_Z } from '@/game/guests/eaveRain'
import { RAIN_GEAR } from '@/game/world/weather'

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
