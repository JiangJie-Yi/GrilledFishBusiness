import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BAR_APART } from '@/game/service/barWipe'
import { BRISK, brisk, headOnStep, sideKey, type Flat, type HeadOther, type HeadRoom, type HeadState, type HeadTune } from '@/game/staff/headOn'

// (item 1510) Two of the staff passing each other, each stepping aside as GuestBar3D has them (game/staff/headOn), walked a frame at a time.
// GuestBar3D's measures as they are (12-12): between two passing a drawn head across, 0.5 (item 1531; a body's width, 0.36, before); out on
// the floor a step aside of 0.24 at most
const TUNE: HeadTune = { r: 0.5, barApart: BAR_APART, ahead: 1.1, back: 0.3, stoodAhead: 0.6, stoodV: 0.3, most: 0.24, followSame: 0.3, tripAcross: 0.05, pastV: 1.6, pastEnd: 0.4 }
/** out on the floor, room all round */
const FLOOR: HeadRoom = { inKitchen: () => false, roomAt: () => true, aisleRoom: () => Infinity }
/** in the kitchen, room all round */
const KITCHEN: HeadRoom = { inKitchen: () => true, roomAt: () => true, aisleRoom: () => Infinity }
const DT = 1 / 60, PACE = 1.2

interface Walker { key: number; path: Flat[]; pace: number; steps: boolean; kitchenOnly: boolean; d: number; len: number; way: Flat; was: Flat | null; dir: Flat; at: Flat }
const lengthOf = (path: Flat[]) => path.reduce((s, p, i) => (i ? s + Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0), 0)
const walker = (key: number, path: Flat[], o: { pace?: number; steps?: boolean; kitchenOnly?: boolean } = {}): Walker =>
  ({ key, path, pace: o.pace ?? PACE, steps: o.steps ?? true, kitchenOnly: !!o.kitchenOnly, d: 0, len: lengthOf(path), way: path[0], was: null, dir: { x: 0, z: 1 }, at: path[0] })
/** where a way has one that far along it, and which way it's going there */
function along(path: Flat[], d: number): { p: Flat; dir: Flat } {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], len = Math.hypot(b.x - a.x, b.z - a.z)
    if (d <= len || i === path.length - 1) {
      const k = len ? Math.min(1, Math.max(0, d / len)) : 1
      return { p: { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }, dir: len ? { x: (b.x - a.x) / len, z: (b.z - a.z) / len } : { x: 0, z: 1 } }
    }
    d -= len
  }
  return { p: path[path.length - 1], dir: { x: 0, z: 1 } }
}
/** `seconds` of them going, a frame at a time: the ways, then each stepping aside (one stood (pace 0) doesn't); the nearest the first two's
 * middles came, and how far each stepped aside at the most; `each` told where they are every frame */
function go(ws: Walker[], room: HeadRoom, seconds: number, each?: (ws: Walker[]) => void) {
  const others: HeadOther[] = ws.map((w) => ({ key: w.key, x: 0, z: 0, vx: 0, vz: 0, steps: w.steps, trip: false, bar: false }))
  const st: HeadState = { tick: 0, off: new Map(), stepped: new Map(), waits: new Map(), side: new Map(), others, n: others.length }
  let nearest = Infinity
  const most = ws.map(() => 0)
  for (let f = 0; f * DT < seconds; f++) {
    st.tick++
    ws.forEach((w, i) => {
      w.d = Math.min(w.len, w.d + w.pace * DT)
      const { p, dir } = along(w.path, w.d)
      const o = others[i]
      o.vx = w.was ? (p.x - w.was.x) / DT : 0; o.vz = w.was ? (p.z - w.was.z) / DT : 0; o.x = p.x; o.z = p.z
      w.was = p; w.way = p; w.dir = dir
    })
    ws.forEach((w, i) => {
      const o = w.pace > 0 ? headOnStep(st, room, TUNE, true, w.way, w.dir, w.d, w.len, w.key, DT, false, false, w.kitchenOnly) : { x: 0, z: 0 }
      w.at = { x: w.way.x + o.x, z: w.way.z + o.z }
      most[i] = Math.max(most[i], Math.hypot(o.x, o.z))
    })
    nearest = Math.min(nearest, Math.hypot(ws[0].at.x - ws[1].at.x, ws[0].at.z - ws[1].at.z))
    each?.(ws)
  }
  return { nearest, most, st }
}

feature('員工錯身時讓到不同的兩邊，身體不疊在一起', () => {
  scenario('兩人在外場正面走向對方：各讓一半，錯身時中間隔著約一個身寬', ({ when, then }) => {
    let r = go([], FLOOR, 0)
    when('一個往東、一個往西，走在同一條線上', () => { r = go([walker(0, [{ x: -3, z: 0 }, { x: 3, z: 0 }]), walker(1, [{ x: 3, z: 0 }, { x: -3, z: 0 }])], FLOOR, 5) })
    then('錯身時兩人的中心至少隔 0.3 公尺', () => expect(r.nearest).toBeGreaterThanOrEqual(0.3))
  })

  scenario('一個從轉角斜著走進另一個的路線（第 1510 項：外場閘門外 2.5 公尺，兩人只隔 2.3 公分）：兩人讓向不同的兩邊', ({ given, when, then, and }) => {
    let ws: Walker[] = [], r = go([], FLOOR, 0)
    given('服務生往東走；二廚從東北斜著走過來，到他前面的路線上轉向西，跟他正面相對', () => {
      ws = [walker(0, [{ x: -2.78, z: 0 }, { x: 3, z: 0 }]), walker(1, [{ x: 1.697, z: 1.697 }, { x: 0, z: 0 }, { x: -3, z: 0 }])]
    })
    when('兩人一路走到錯身而過', () => { r = go(ws, FLOOR, 4) })
    then('兩人讓開的方向相反', () => {
      const a = r.st.side.get(sideKey(0, 1)), b = r.st.side.get(sideKey(1, 0))
      expect(a && b && a.x * b.x + a.z * b.z).toBeLessThan(0)
    })
    and('錯身時兩人的中心至少隔 0.25 公尺', () => expect(r.nearest).toBeGreaterThanOrEqual(0.25))
  })

  scenario('廚房裡，服務生站在自己的位置上，倉儲走過來（第 1510 項：閘門內 1.71 公尺，兩人只隔 1.8 公分）：倉儲整個讓開', ({ given, when, then }) => {
    let ws: Walker[] = [], r = go([], KITCHEN, 0)
    given('服務生站著不動；倉儲從他前面幾乎正對著走過來，只在廚房裡讓路', () => {
      ws = [walker(0, [{ x: 0, z: 0 }, { x: 0, z: 0 }], { pace: 0 }), walker(1, [{ x: -2, z: 0.03 }, { x: 2, z: 0.03 }], { kitchenOnly: true, steps: false })]
    })
    when('倉儲走過去', () => { r = go(ws, KITCHEN, 4) })
    then('倉儲從他旁邊過去，兩人的中心至少隔 0.3 公尺', () => expect(r.nearest).toBeGreaterThanOrEqual(0.3))
  })

  scenario('倉儲在廚房外不讓路，也不算在讓：走向他的服務生照整個讓，不是只讓一半', ({ when, then, and }) => {
    let r = go([], FLOOR, 0)
    when('在外場，服務生往東、倉儲往西，走在同一條線上', () => {
      r = go([walker(0, [{ x: -3, z: 0 }, { x: 3, z: 0 }]), walker(1, [{ x: 3, z: 0 }, { x: -3, z: 0 }], { kitchenOnly: true, steps: false })], FLOOR, 5)
    })
    then('倉儲一直走在自己的路上', () => expect(r.most[1]).toBeLessThan(1e-9))
    and('服務生讓到外場最多的 0.24 公尺', () => expect(r.most[0]).toBeCloseTo(TUNE.most, 6))
    and('錯身時兩人的中心至少隔 0.22 公尺', () => expect(r.nearest).toBeGreaterThanOrEqual(0.22))
  })
})

/** (item 1538) in the kitchen, room only where `free` says (z across the way, which runs along x) */
const kitchenWhere = (free: (z: number) => boolean): HeadRoom => ({ inKitchen: () => true, roomAt: (_x, z) => free(z), aisleRoom: () => Infinity })
const east = (key: number, z = 0) => walker(key, [{ x: -3, z }, { x: 3, z }])
const west = (key: number, z = 0) => walker(key, [{ x: 3, z }, { x: -3, z }])

feature('廚房裡旁邊的空間不夠整個讓開時：讓到空間允許的最遠，不跨過擋著的東西（第 1538 項）', () => {
  scenario('兩人在廚房裡正面相遇，兩邊都只剩 0.2 的空間（例如兩排櫃子之間）：各讓到約 0.2，錯身時中心隔約 0.4', ({ when, then, and }) => {
    let r = go([], KITCHEN, 0)
    when('一個往東、一個往西，走在同一條線上', () => { r = go([east(0), west(1)], kitchenWhere((z) => Math.abs(z) <= 0.2), 5) })
    then('兩人各讓了約 0.2（以前每次對半找，只讓 0.125），沒有讓出空間外', () => {
      for (const m of r.most) { expect(m).toBeGreaterThan(0.18); expect(m).toBeLessThanOrEqual(0.2 + 1e-9) }
    })
    and('錯身時兩人的中心至少隔 0.36（以前只隔約 0.25）', () => expect(r.nearest).toBeGreaterThanOrEqual(0.36))
  })

  scenario('旁邊的空間從 0.05 到 0.40 每一公分：每一種都讓到該讓的量與空間較小的那個，差不到 2 公分', ({ when, then }) => {
    const short: string[] = []
    when('兩人在每一種寬度的廚房走道裡正面錯身', () => {
      for (let c = 5; c <= 40; c++) {
        const w = c / 100, r = go([east(0), west(1)], kitchenWhere((z) => Math.abs(z) <= w), 5), want = Math.min(TUNE.r / 2, w)
        r.most.forEach((m, i) => { if (m < want - 0.02 || m > w + 1e-9) short.push(`${w.toFixed(2)}: ${i} ${m.toFixed(3)}`) })
      }
    })
    then('沒有一種讓得太少或讓到空間外', () => expect(short).toEqual([]))
  })

  scenario('站著的人旁邊隔著一個擋著的東西（離他 0.15～0.35 擋住，再過去才是空的）：走過去的人讓到擋著的東西前面，不穿過它讓到另一邊', ({ when, then, and }) => {
    let r = go([], KITCHEN, 0)
    const into: number[] = []
    when('服務生站著不動，二廚從他前面幾乎正對著走過來', () => {
      r = go([walker(0, [{ x: 0, z: 0 }, { x: 0, z: 0 }], { pace: 0 }), east(1, 0.03)], kitchenWhere((z) => Math.abs(z) <= 0.15 || Math.abs(z) >= 0.35), 5,
        (ws) => { const z = Math.abs(ws[1].at.z); if (z > 0.15 + 1e-9 && z < 0.35) into.push(z) })
    })
    then('二廚一格都沒有走進擋著的東西', () => expect(into).toEqual([]))
    and('他還是讓了，讓到擋著的東西前面（從他的路線 0.03 讓出約 0.11）', () => expect(r.most[1]).toBeGreaterThan(0.1))
  })

  scenario('正對著站著的人：右邊有 0.4 的空間、左邊只有 0.15，讓到空間多的右邊（以前右邊不夠整個讓就換到左邊，只讓 0.125）', ({ when, then }) => {
    let r = go([], KITCHEN, 0)
    when('服務生站著不動，二廚從正前方走過來（往東走，右手邊是 -z）', () => {
      r = go([walker(0, [{ x: 0, z: 0 }, { x: 0, z: 0 }], { pace: 0 }), east(1)], kitchenWhere((z) => z >= -0.4 && z <= 0.15), 5)
    })
    then('二廚往右讓了約 0.4', () => { expect(r.most[1]).toBeGreaterThan(0.38); expect(r.st.side.get(sideKey(1, 0))?.z).toBeLessThan(0) })
  })
})

feature('讓路的人走到要去的地方時，已經回到自己的路上（第 1829 項：三廚走到爐子前的最後一格會橫著跳一下）', () => {
  scenario('要去的地方旁邊站著人，邊走邊讓開他：最後一段就慢慢走回來，沒有哪一格忽然跳過去', ({ given, when, then, and }) => {
    /** (the shop's own pace: walking's SERVER_SPEED) */
    const PACE2 = 2.1, across: [number, number][] = []
    let r = go([], KITCHEN, 0), ends: number[] = []
    given('別人站在終點前 0.05～0.6 公尺、偏一點點的地方', () => {})
    when('照店裡走路的速度走過去', () => {
      for (const short of [0.05, 0.2, 0.35, 0.6]) {
        let was = 0
        r = go([walker(0, [{ x: -short, z: 0.03 }, { x: -short, z: 0.03 }], { pace: 0 }), walker(1, [{ x: -3, z: 0 }, { x: 0, z: 0 }], { pace: PACE2 })], KITCHEN, 2, (ws) => { across.push([short, Math.abs(ws[1].at.z - was)]); was = ws[1].at.z })
        ends = [...ends, was]
      }
    })
    then('橫著移動最快跟走路差不多，每秒 2.7 公尺以內（以前最後一格一次移 14 公分，等於每秒 8.6 公尺）', () => { for (const [short, v] of across) expect(v / DT, `${short}`).toBeLessThan(2.7) })
    and('到的時候正好站在終點', () => { for (const z of ends) expect(Math.abs(z)).toBeLessThan(1e-6) })
    and('路上讓開他的寬度跟以前一樣，約 0.47', () => expect(r.most[1]).toBeGreaterThan(0.45))
  })
  scenario('要去的地方旁邊站著人，讓開以後走回來（第 2045 項）：沒有哪一格比快步走還快，到的時候站在終點', ({ given, when, then, and }) => {
    const PACE3 = 2.1, fastest: number[] = [], plain: number[] = [], ends: number[] = []
    given('別人站在終點前 0.05～0.6 公尺、偏一點點的地方', () => {})
    when('照裝盤的人走路的速度走過去；差得太遠的那一格先不走完，路上的時間也還回去', () => {
      for (const short of [0.05, 0.2, 0.35, 0.6]) for (const held of [false, true]) {
        const me = walker(1, [{ x: -3, z: 0 }, { x: 0, z: 0 }], { pace: PACE3 }), walk = PACE3 * DT
        let at: Flat | null = null, fast = 0
        go([walker(0, [{ x: -short, z: 0.03 }, { x: -short, z: 0.03 }], { pace: 0 }), me], KITCHEN, 4, () => {
          const was = at ?? me.at, k = held ? brisk(Math.hypot(me.at.x - was.x, me.at.z - was.z), walk) : 1
          at = { x: was.x + (me.at.x - was.x) * k, z: was.z + (me.at.z - was.z) * k }
          me.d -= walk * (1 - k)
          fast = Math.max(fast, Math.hypot(at.x - was.x, at.z - was.z) / walk)
        })
        ;(held ? fastest : plain).push(fast)
        if (held) ends.push(Math.hypot(at!.x, at!.z))
      }
    })
    then('最快是平常走路的 1.3 倍（以前到 1.9 倍）', () => { for (const v of fastest) expect(v).toBeLessThanOrEqual(BRISK + 1e-6); expect(Math.max(...plain)).toBeGreaterThan(1.6) })
    and('到的時候正好站在終點', () => { for (const v of ends) expect(v).toBeLessThan(1e-6) })
  })
  scenario('讓完人走回來，碰到慢的一格：還是只走快步那麼遠，不會一次補完', ({ given, when, then, and }) => {
    given('慢的一格（0.133 秒），平常一格走 0.28，這一格要走 0.71 才跟得上', (w) => { w.walk = 2.1 * 0.133; w.far = 0.712 })
    when('照快步的上限走', (w) => { w.goes = w.far * brisk(w.far, w.walk) })
    then('只走平常的 1.3 倍', (w) => { expect(w.goes).toBeCloseTo(w.walk * 1.3, 6) })
    and('一般的一步照走，不打折', (w) => { expect(brisk(w.walk, w.walk)).toBe(1) })
    and('隔了一公尺半以上是換了一個人，不拖著他走過去', (w) => { expect(brisk(1.6, w.walk)).toBe(1) })
  })
})
