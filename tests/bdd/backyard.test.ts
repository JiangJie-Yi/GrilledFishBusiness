// 後院（第 1976 項，店主：「將垃圾桶往後院移動，所以門前與門後的深度須拉高，並在後院追加路燈，路燈電費不算本店，晚上會自動亮。」）
import { afterEach, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { VIEW_SPOTS, viewKey, viewOfKey } from '@/data/views'
import { pieceName } from '@/data/editText'
import { tipIn } from '@/data/tipText'
import type { Rect } from '@/game/world/groundLayout'
import { earthSquare } from '@/game/world/groundLayout'
import { BACK_DOOR, CRATES, DEEPER, LAMP_ON, MOTHS, PARK, SLAB_Y, lampLit, mothAt, parking, pullAt, streetLampAt, yardFoot, yardWay, type YardPlan } from '@/game/world/yard'
import { GUTTER, LINES, METER, backyard } from './backyard.plan'
import { LOADS, energyOver } from '@/game/money/utilities'
import { SLIDE, SLIDE_S, LET_AT, bagAway, handOn, leafSlid, slideLean, turnsAway } from '@/game/staff/backDoor'
import { startOf } from '@/game/staff/binRound'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'

/** the stock keeper's body: his half breadth */
const BODY = 0.155
const plan = backyard
const apart = (a: Rect, b: Rect) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3])
const inSlab = (p: YardPlan, r: Rect) => {
  // (every bit of it over one of the slab's rects: sampled)
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
    const x = r[0] + ((r[2] - r[0]) * i) / 6, z = r[1] + ((r[3] - r[1]) * j) / 6
    if (!p.slab.some((s) => x >= s[0] - 1e-9 && x <= s[2] + 1e-9 && z >= s[1] - 1e-9 && z <= s[3] + 1e-9)) return false
  }
  return true
}

feature('後院', () => {
  scenario('門前與屋後的地都加深，左右兩邊照舊', ({ given, then, and }) => {
    const house: Rect[] = [[-4.469, -5.48, 1.657, 3.916]], bed: Rect = [-4.569, 3.916, 2.082, 4.746]
    let was: Rect, now: Rect
    given('原本每邊一樣寬的泥土地，與加深後的', () => {
      was = earthSquare(house, 0.1, bed, 0.05, 0.42)
      now = earthSquare(house, 0.1, bed, 0.05, 0.42, DEEPER)
    })
    then('門前多 1.0、屋後多 1.35（人的身高約 0.95）', () => {
      expect(now[3] - was[3]).toBeCloseTo(1.0, 9)
      expect(was[1] - now[1]).toBeCloseTo(1.35, 9)
    })
    and('左右沒有變', () => { expect([now[0], now[2]]).toEqual([was[0], was[2]]) })
  })

  scenario('垃圾桶全部搬到屋後，門前一個都不留', ({ given, then, and }) => {
    let p: YardPlan
    given('排好的後院', () => { p = plan() })
    then('子母垃圾桶、分類回收桶、廚餘桶都在倉庫後牆的外面', () => {
      for (const b of Object.values(p.boxes)) expect(b[3]).toBeLessThan(LINES.stockBack - LINES.plinthOut)
    })
    and('一字排開、彼此有縫、不超過後院的水泥地', () => {
      const [d, c, f] = [p.boxes.dumpster, p.boxes.cart, p.boxes.drum]
      expect(apart(d, c)).toBeGreaterThanOrEqual(0.05)
      expect(apart(c, f)).toBeGreaterThanOrEqual(0.05)
      for (const b of [d, c, f]) expect(inSlab(p, b)).toBe(true)
    })
    and('不壓到水表，也離台階有一步的縫', () => {
      for (const b of Object.values(p.boxes)) {
        expect(apart(b, METER)).toBeGreaterThan(0.5)
        expect(apart(b, [p.steps.x[0], p.steps.edges[3], p.steps.x[1], p.steps.from])).toBeGreaterThanOrEqual(0.07)
      }
    })
    and('原本在後門位置的啤酒箱、牛奶箱搬到台階另一邊，不擋台階、不超出水泥地', () => {
      const r: Rect = [p.crates.x[0], p.crates.back - CRATES.deep, p.crates.x[1], p.crates.back]
      expect(r[2] - r[0]).toBeCloseTo(2 * CRATES.wide + CRATES.apart, 9)
      expect(apart(r, [p.steps.x[0], p.steps.edges[3], p.steps.x[1], p.steps.from])).toBeGreaterThanOrEqual(0.045)
      expect(inSlab(p, r)).toBe(true)
    })
    and('子母垃圾桶的正前方，矮牆留了清運車吊桶的缺口', () => {
      expect(p.wall.gap[0]).toBeLessThan(p.boxes.dumpster[0])
      expect(p.wall.gap[1]).toBeGreaterThan(p.boxes.dumpster[2])
      expect(p.wall.runs[0][1]).toBe(p.wall.gap[0])
      expect(p.wall.runs[1][0]).toBe(p.wall.gap[1])
    })
  })

  scenario('水泥地不壓到水溝與水表', ({ given, then }) => {
    let p: YardPlan
    given('排好的後院', () => { p = plan() })
    then('每一塊水泥地都停在水溝的緣石外、繞開水表、不伸進房子的石台', () => {
      for (const s of p.slab) {
        expect(apart(s, METER)).toBeGreaterThanOrEqual(0)
        expect(apart(s, [LINES.stock[1] + LINES.plinthOut, GUTTER, LINES.right, LINES.back])).toBeGreaterThan(0)
        expect(apart(s, [LINES.stock[0] - 0.1, LINES.stockBack - LINES.plinthOut, LINES.stock[1] + 0.1, LINES.stockBack])).toBeGreaterThan(0)
      }
    })
  })

  scenario('從倉庫的後門下到後院：台階一階一階平均，腳不會一次掉下兩階', ({ given, then, and }) => {
    let p: YardPlan
    given('排好的後院', () => { p = plan() })
    then('每階一樣高、不超過 12 公分（遊戲單位），踏面放得下一隻腳', () => {
      const y = p.steps.y
      for (let k = 1; k < y.length; k++) { expect(y[k - 1] - y[k]).toBeCloseTo(-SLAB_Y / 4, 9); expect(y[k - 1] - y[k]).toBeLessThan(0.12) }
      for (let k = 1; k < p.steps.edges.length; k++) expect(p.steps.edges[k - 1] - p.steps.edges[k]).toBeGreaterThanOrEqual(0.15)
      expect(y[y.length - 1]).toBe(SLAB_Y)
    })
    and('人走出去時腳底的高度連續往下，從不往上跳', () => {
      let last = 0
      for (let z = p.steps.from; z > p.lane; z -= 0.005) {
        const y = yardFoot(p, p.door.x, z)!
        expect(y).toBeLessThanOrEqual(last + 1e-9)
        expect(last - y).toBeLessThan(0.02)
        last = y
      }
      expect(last).toBeCloseTo(SLAB_Y, 9)
    })
    and('台階旁邊、桶子前面都是平的水泥地，站在那裡不會浮在台階的高度', () => {
      for (const b of Object.values(p.boxes)) expect(yardFoot(p, (b[0] + b[2]) / 2, b[1] - 0.3)).toBe(SLAB_Y)
    })
    and('還在店裡時不歸後院管', () => { expect(yardFoot(p, p.door.x, -4.7)).toBe(null) })
  })

  scenario('倒垃圾的路：開門、出門、下台階、沿著桶子前面走，不穿過任何東西', ({ given, when, then }) => {
    let p: YardPlan, way: [number, number][] = []
    given('排好的後院', () => { p = plan() })
    when('倉儲從後門走到廚餘桶（最遠的一個）前面', () => {
      const w = yardWay(p), f = p.boxes.drum
      way = [w.stand, w.sill, w.landing, w.foot, [(f[0] + f[2]) / 2, p.lane]]
    })
    then('身體（半寬 0.155）始終在門框裡、台階上，離桶子與矮牆都有空隙', () => {
      const solid: Rect[] = [...Object.values(p.boxes), [-9, p.wall.z[0], 9, p.wall.z[1]]]
      for (let i = 0; i + 1 < way.length; i++) for (let k = 0; k <= 40; k++) {
        const x = way[i][0] + ((way[i + 1][0] - way[i][0]) * k) / 40, z = way[i][1] + ((way[i + 1][1] - way[i][1]) * k) / 40
        for (const s of solid) expect(Math.hypot(Math.max(s[0] - x, 0, x - s[2]), Math.max(s[1] - z, 0, z - s[3]))).toBeGreaterThan(BODY + 0.05)
        if (z < p.door.inside && z > p.door.outside - 0.1) { expect(x - BODY).toBeGreaterThan(p.door.clear[0] + 0.05); expect(x + BODY).toBeLessThan(p.door.clear[1] - 0.05) }
        if (z < p.steps.from && z > p.steps.edges[3]) { expect(x - BODY).toBeGreaterThan(p.steps.x[0]); expect(x + BODY).toBeLessThan(p.steps.x[1]) }
      }
      expect(BACK_DOOR.clear).toBeGreaterThanOrEqual(0.56)
    })
  })

  scenario('倉儲提著垃圾到後門：先側身、手握到門把，用身體的力氣推，門才動；門滑開了才走出去', ({ given, then, and }) => {
    let at: number[] = []
    given('推門的每一刻（每 0.01 秒）', () => { at = Array.from({ length: Math.round(SLIDE_S / 0.01) + 1 }, (_, i) => i / 100) })
    then('門在動的時候手一定在門上，直到門滑過八成五、靠自己滑到底', () => {
      for (const t of at) if (leafSlid(t) > 0 && leafSlid(t) < LET_AT - 0.02) expect(handOn(t)).toBe(1)
      expect(leafSlid(startOf(SLIDE, 'set'))).toBe(0)
      expect(handOn(0)).toBe(0)
      expect(handOn(SLIDE_S)).toBe(0)
    })
    and('門只往前滑、不回頭，一格畫面（1/60 秒）最多滑三公分', () => {
      for (let i = 0; i + 1 < 121; i++) {
        const a = leafSlid(i / 60), b = leafSlid((i + 1) / 60)
        expect(b).toBeGreaterThanOrEqual(a - 1e-9)
        expect((b - a) * plan().door.slide).toBeLessThan(0.03)
      }
    })
    and('門全開（或全關）了他才轉身走；垃圾袋在門動的時候一直提在離門遠的那一邊', () => {
      for (const t of at) {
        if (turnsAway(t)) expect(leafSlid(t)).toBe(1)
        if (leafSlid(t) < LET_AT - 0.02) expect(bagAway(t)).toBe(true)
      }
      expect(bagAway(SLIDE_S)).toBe(false)
    })
    and('推開：重心先往後再往前壓；拉上：先往前搆、再往後拉', () => {
      const lean = (push: boolean) => at.map((t) => slideLean(t, push))
      const push = lean(true), pull = lean(false), first = (l: number[], up: boolean) => l.findIndex((v) => (up ? v > 0.04 : v < -0.04))
      expect(first(push, false)).toBeLessThan(first(push, true))
      expect(first(pull, true)).toBeLessThan(first(pull, false))
      for (const l of [push, pull]) { for (let i = 1; i < l.length; i++) expect(Math.abs(l[i] - l[i - 1])).toBeLessThan(0.02); expect(Math.abs(l[l.length - 1])).toBeLessThan(0.02) }
    })
    and('整個動作一秒半以內，不耽誤倒垃圾', () => { expect(SLIDE_S).toBeLessThanOrEqual(1.5) })
  })

  scenario('開後門時手搆得到門把，身體與手上的垃圾袋不碰兩邊的水桶架與紙箱', ({ given, then, and }) => {
    let p: YardPlan
    /** his shoulder on the door's side as he stands side on to it, facing along the house (the figure's own 0.2 out, 0.5 up, 0.05 forward) */
    const shoulder = (at: [number, number], side: 1 | -1) => [at[0] + 0.05 * STAFF_SCALE, 0.5 * STAFF_SCALE, at[1] + side * 0.2 * STAFF_SCALE]
    given('排好的後院', () => { p = plan() })
    then('從全關到全開，門把都在手臂伸得到的 0.7（他自己的尺寸）以內，裡外都一樣', () => {
      const w = yardWay(p)
      for (const [at, outside] of [[w.stand, false], [w.shut, true]] as const) for (let k = 0; k <= 1; k += 0.05) {
        const q = pullAt(p, k, outside), s = shoulder(at, outside ? 1 : -1)
        expect(Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]) / STAFF_SCALE).toBeLessThan(0.7)
      }
    })
    and('手一直在門框的淨寬裡，不會伸進柱子；在屋裡摸屋裡那一面，在外面摸外面那一面', () => {
      for (let k = 0; k <= 1; k += 0.05) {
        const a = pullAt(p, k, false), b = pullAt(p, k, true)
        for (const q of [a, b]) { expect(q[0]).toBeGreaterThan(p.door.clear[0]); expect(q[0]).toBeLessThan(p.door.clear[1]) }
        expect(a[2]).toBeGreaterThan(b[2])
      }
    })
    and('站的地方：左邊離水桶架（到 x -3.86）、右邊離紙箱（從 x -3.15）都超過一個拳頭', () => {
      const x = yardWay(p).stand[0]
      expect(x - BODY - -3.86).toBeGreaterThan(0.08)
      expect(-3.15 - (x + BODY)).toBeGreaterThan(0.08)
    })
    and('回家前在外面拉上門時，兩腳站在門口的平台上', () => {
      const [x, z] = yardWay(p).shut
      expect(yardFoot(p, x, z)).toBeCloseTo(0, 9)
      expect(x - BODY).toBeGreaterThan(p.steps.x[0])
    })
  })

  scenario('公用路燈：天黑自己亮、天亮自己滅，像真的路燈閃兩下才亮穩', ({ given, then, and }) => {
    let on: number[] = []
    given('黃昏時感光開關接通之後的五秒', () => { on = Array.from({ length: 501 }, (_, i) => streetLampAt(true, i / 100)) })
    then('黃昏與夜裡是亮的，白天與清晨是暗的', () => {
      expect(['dusk', 'night'].every(lampLit)).toBe(true)
      expect(['day', 'dawn', 'morning'].some(lampLit)).toBe(false)
    })
    and('先閃，再慢慢亮到全亮，之後不再變', () => {
      expect(Math.max(...on.slice(0, 100))).toBeGreaterThan(0.5)
      expect(streetLampAt(true, 0.35)).toBeLessThan(0.1)
      expect(streetLampAt(true, LAMP_ON.full)).toBeCloseTo(1, 9)
      for (let i = 110; i < 500; i++) expect(on[i + 1]).toBeGreaterThanOrEqual(on[i] - 1e-9)
      expect(streetLampAt(true, 1e9)).toBeCloseTo(1, 9)
    })
    and('天亮後不到半秒全暗', () => { expect(streetLampAt(false, 0.5)).toBe(0) })
  })

  scenario('路燈是公家的，電費不算在店裡', ({ given, then, and }) => {
    let use: Record<string, number> = {}
    given('店裡的東西全開著過一小時', () => {
      use = energyOver(3600, { open: true, lights: true, fire: true, music: true, freezerSet: -20, freezerOpen: true, fridgeOpen: true, door: true, wcM: true, wcF: true, hood: true, fan: 3 })
    })
    then('電費單上沒有路燈這一項', () => {
      expect(LOADS.some((l) => /路燈|街灯|street/i.test(`${l.zh}${l.ja}${l.en}${l.id}`))).toBe(false)
      expect(Object.keys(use).some((k) => /street|lamp/i.test(k))).toBe(false)
    })
    and('店裡其他的照樣算', () => { expect(use.lights).toBeGreaterThan(0) })
  })

  scenario('飛蛾繞著路燈飛，不撞進燈罩、不飛遠', ({ given, then }) => {
    const at: { x: number; y: number; z: number }[][] = []
    given('三隻飛蛾飛三分鐘', () => {
      for (let i = 0; i < MOTHS.n; i++) at.push(Array.from({ length: 5400 }, (_, k) => mothAt(i, k / 30, { x: 0, y: 0, z: 0 })))
    })
    then('離燈都在近處的範圍內，而且真的一直在動', () => {
      for (const m of at) {
        for (const p of m) {
          const r = Math.hypot(p.x, p.y + 0.02, p.z)
          expect(r).toBeGreaterThan(MOTHS.near * 0.5)
          expect(r).toBeLessThan(MOTHS.far * 1.2)
        }
        for (let k = 1; k < m.length; k++) expect(Math.hypot(m[k].x - m[k - 1].x, m[k].y - m[k - 1].y, m[k].z - m[k - 1].z)).toBeLessThan(0.08)
        const near = Math.min(...m.map((p) => Math.hypot(p.x, p.z))), far = Math.max(...m.map((p) => Math.hypot(p.x, p.z)))
        expect(far - near).toBeGreaterThan(0.1)
      }
    })
  })

  scenario('門前的路停得下一台小貨車，人能從旁邊走過；老闆的機車停在菜單板旁邊', ({ given, then, and }) => {
    const front = 3.916, curb = 4.796, board = -0.773, edge = 5.216 + DEEPER.front
    let q: ReturnType<typeof parking>
    given('門前的停車範圍', () => { q = parking({ left: -4.569, front, curb, board }) })
    then('小貨車（長 2.0、寬 0.86）整台在路面上，與碎石帶的緣石之間留 0.45 以上給人走', () => {
      expect(q.truck[2] - q.truck[0]).toBeGreaterThanOrEqual(2.0 + 0.6)
      expect(q.truck[3] - q.truck[1]).toBeGreaterThanOrEqual(0.86)
      expect(q.truck[1] - curb).toBeGreaterThanOrEqual(0.45)
      expect(q.truck[3]).toBeLessThan(edge - 0.05)
      expect(PARK.truck.wide).toBe(0.86)
    })
    and('車停著也不擋到門口的石階（門在 x 0.42 到 1.657）', () => { expect(q.truck[2]).toBeLessThan(0.42 - 1) })
    and('機車整台在碎石地上，不碰菜單板、不擋貓沿著牆腳走的路', () => {
      expect(q.scooter[2]).toBeLessThan(board - 0.1)
      expect(q.scooter[3]).toBeLessThan(curb - 0.05)
      expect(q.scooter[1] - front).toBeGreaterThanOrEqual(0.28)
    })
  })
})

/** a browser's storage as it was left */
const storage = (kept: Record<string, string>) => {
  const m = new Map(Object.entries(kept))
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size } }
}
const editAfterLoad = async (kept: ReturnType<typeof storage>) => {
  vi.resetModules()
  vi.stubGlobal('localStorage', kept)
  return (await import('@/shops/grill/edit')).getEdit()
}
afterEach(() => { vi.unstubAllGlobals() })

feature('後院：舊的存檔、視角與名稱', () => {
  type W = { kept: ReturnType<typeof storage>; state: Awaited<ReturnType<typeof editAfterLoad>> }
  scenario<W>('以前自己搬過垃圾桶的瀏覽器：載入後桶子也在後院，不會有一個留在門前；別的擺設不動', ({ given, when, then, and }) => {
    given('店主的瀏覽器記著子母車、回收桶、廚餘桶、紙箱與菜單看板搬過的位置、轉向與大小', (w) => {
      const at = { dumpster: [0.4, 0, 0.2], recyclecart: [0.1, 0, 0.3], fooddrum: [0.2, 0, 0], crates: [0.1, 0, 0], supplies: [0, 0, 0.1], 'poster-kamome': [0, 0.1, 0], menuboard: [0.05, 0, 0.04] }
      w.kept = storage({ 'jgs-edit-offsets-14': JSON.stringify(at), 'jgs-edit-rotations-11': JSON.stringify({ dumpster: [0, 20, 0], menuboard: [0, 5, 0] }), 'jgs-edit-scales-11': JSON.stringify({ fooddrum: [1.2, 1.2, 1.2] }) })
    })
    when('更新後第一次載入', async (w) => { w.state = await editAfterLoad(w.kept) })
    then('桶子與倉庫裡換過位置的，用新的位置', (w) => {
      for (const id of ['dumpster', 'recyclecart', 'fooddrum', 'crates', 'supplies', 'poster-kamome']) { expect(w.state.offsets[id], id).toBeUndefined(); expect(w.state.rotations[id], id).toBeUndefined(); expect(w.state.scales[id], id).toBeUndefined() }
    })
    and('菜單看板還在店主放的地方', (w) => { expect(w.state.offsets.menuboard).toEqual([0.05, 0, 0.04]); expect(w.state.rotations.menuboard).toEqual([0, 5, 0]) })
    and('之後再搬動桶子，下次載入就留著（只清一次）', async (w) => {
      w.kept.setItem('jgs-edit-offsets-14', JSON.stringify({ dumpster: [0.1, 0, 0] }))
      expect((await editAfterLoad(w.kept)).offsets.dumpster).toEqual([0.1, 0, 0])
    })
  })

  scenario('視角選單最後一格是後院，快速鍵是 0 右邊的那一顆', ({ then, and, but }) => {
    const i = VIEW_SPOTS.findIndex((v) => v.id === 'yard')
    then('選單上有，三種語言都有名字與說明', () => {
      const v = VIEW_SPOTS[i]
      expect([v.zh, v.ja, v.en]).toEqual(['後院', '裏庭', 'Back yard'])
      for (const l of ['zh', 'ja', 'en'] as const) expect(v.about[l].length).toBeGreaterThan(8)
    })
    and('選單上寫的鍵就是按得出來的鍵', () => {
      expect(viewKey(i)).toBe('-')
      expect(viewOfKey('-', 'Minus')).toBe('yard')
      expect(viewOfKey('ー', 'Minus')).toBe('yard')
    })
    and('後院外面什麼都沒有：右邊沒有菜單板時放在整個視窗的中間，不偏在左邊（只有這一個視角要這樣）', () => {
      expect(VIEW_SPOTS.filter((v) => v.alone).map((v) => v.id)).toEqual(['yard'])
    })
    but('原本的數字鍵與老闆視角都沒變', () => {
      expect(['1', '4', '8', '9', '0'].map((k) => viewOfKey(k, `Digit${k}`))).toEqual(['free', 'genkan', 'toilet', 'back', 'store'])
      expect(viewOfKey('`', 'Backquote')).toBe('boss')
      expect(viewOfKey('g', 'KeyG')).toBeUndefined()
    })
  })

  scenario('後院的東西在三種語言都有名字，提示講得出路燈不算店裡的電', ({ then, and }) => {
    then('編輯模式的名稱', () => {
      for (const n of ['後院矮牆', '後院的酒箱', '種菜區', '紙箱回收區', '回收區遮雨棚', '水管與水桶', '後院路燈', '門前植栽', '門前照明燈', '飲料紙箱']) for (const l of ['ja', 'en'] as const) expect(pieceName(n, l), n).not.toBe(n)
    })
    and('滑鼠指著時的提示', () => {
      expect(tipIn('公所設的，天一黑自己亮、天亮自己熄｜電費公所付，不算在店裡', 'en')).toBe('The town’s: on by itself at dark, off at dawn｜The town pays for its power, not the shop')
      for (const t of ['後門', '通往後院：垃圾桶都在外面｜點一下拉開拉門', '通往後院：垃圾桶都在外面｜點一下拉上', '通往後院：垃圾桶都在外面｜倉儲出去倒垃圾，回來會關上', '青蔥、紫蘇與蘆薈，拿保麗龍箱和舊盆子種的', '澆花、沖洗門口用，用完盤好收在牆邊', '壓平折好、用麻繩十字綁成一捆，等回收車來收', '透明浪板搭的，雨天倒垃圾不用淋雨，貓也愛躲在底下', '門前的石頭與南天竹', '南天竹諧音「難轉」，日本人家種在門口擋厄運', '路燈', '照著門口與門前的空地', 'LED 投光燈，照著門前卸貨的空地'])
        expect(tipIn(t, 'en'), t).not.toMatch(/[\u3400-\u9fff]/)
    })
  })
})
