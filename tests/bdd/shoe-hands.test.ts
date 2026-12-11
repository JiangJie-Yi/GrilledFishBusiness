import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { backFace, boxReach, endOf, keepOut, offFront, roundOff, sideOf, stepBack, type Across } from '@/game/guests/shoeHands'

// (item 1502: stood at their cubby in the shoe cupboard, turning on the spot to its handle and away from it again, the hand on its side went 1 to
// 6 cm into its cubbies and their doors.) In the figure's own units (the room's are some 0.81 of them): a hand hanging at their side, how far
// their stand has the doors' faces from their middle line (0.29 of the room's), and how far a hand's middle keeps from them (a mitten's furthest
// across, 0.09). Turned as three turns them: yaw from facing +z toward +x; the doors along the room's +x.

/** their hands hanging at their sides, the body's frame (FolkFigure's REST); and the right one drawn in before their belly squeezing past
 * something (its TUCK_X, TUCK_Z) */
const REST_L = { x: -0.31, z: 0.05 }, REST_R = { x: 0.31, z: 0.05 }, TUCK_R = { x: 0.15, z: 0.29 }
const ALL = Infinity
const STAND = 0.36, KEEP = 0.09
/** a frame at x1 (34 ms): the hand eased after where it's sent, as FolkFigure eases it (10 a second) */
const EASE = 1 - Math.exp(-10 * 0.034)

/** the room's across (x, z) in the body's frame turned `yaw`, and back */
const toBody = (x: number, z: number, yaw: number): Across => ({ x: x * Math.cos(yaw) - z * Math.sin(yaw), z: x * Math.sin(yaw) + z * Math.cos(yaw) })
const toRoom = (h: Across, yaw: number): Across => ({ x: h.x * Math.cos(yaw) + h.z * Math.sin(yaw), z: -h.x * Math.sin(yaw) + h.z * Math.cos(yaw) })

/** one hand (hanging at `rest`) through a turn on the spot from `yaw0` to `yaw1` over `n` frames before the doors, then `away` further out from
 * them over `m` frames, kept off them as FolkFigure keeps it (each frame: on the side it was on last frame in the room; where it's sent kept off
 * them, eased toward it, not in through the belly, kept off them on its way there): where it is each frame, in the room and the body's frame.
 * From `from` (where it hangs, unless said), sent to `turning` as they turn (the same, unless said: drawn in, it's kept drawn in), to where it
 * hangs after; `round`: only round their middle on its side, as it was first done (across their middle line too, held round its side) */
function turned(rest: Across, yaw0: number, yaw1: number, n: number, away = 0, m = 0, from: Across = rest, turning: Across = rest, round = false) {
  let h: Across = { ...from }, was: Across | null = null
  const out: { room: Across; body: Across; d: number }[] = []
  for (let i = 1; i <= n + m; i++) {
    const yaw = yaw0 + (yaw1 - yaw0) * Math.min(1, i / n), d = STAND + (m ? away * Math.max(0, (i - n) / m) : 0)
    const u = toBody(1, 0, yaw), most = d - KEEP
    const side = was ? sideOf(toBody(was.x, was.z, yaw), u.x, u.z) : sideOf(h, u.x, u.z)
    const to = { ...(i <= n ? turning : rest) }
    if (round) roundOff(to, u.x, u.z, most, side)
    else offFront(to, u.x, u.z, most, -ALL, ALL, side)
    const before = { ...h }
    h = { x: h.x + (to.x - h.x) * EASE, z: h.z + (to.z - h.z) * EASE }
    keepOut(h, before, to)
    if (round) roundOff(h, u.x, u.z, most, side)
    else offFront(h, u.x, u.z, most, -ALL, ALL, side, 0, sideOf(to, u.x, u.z))
    was = toRoom(h, yaw)
    out.push({ room: was, body: { ...h }, d })
  }
  return out
}
const far = (h: Across) => Math.hypot(h.x, h.z)

feature('客人在鞋櫃格前原地轉身時，空著的手不擦進櫃格與櫃門', () => {
  scenario('手離櫃門夠遠就不動；會擦進去才繞著身體讓開，離身體中線一樣遠', ({ given, when, then, and }) => {
    const w: { clear: Across; hit: Across; turnedTo: number; was: number } = { clear: { ...REST_L }, hit: { ...REST_L }, turnedTo: 0, was: 0 }
    given('左手垂在身旁，櫃門就在左邊', () => {})
    when('櫃門在 0.5 遠，和在 0.36 遠（站在自己那一格前）', () => {
      expect(roundOff(w.clear, -1, 0, 0.5 - KEEP)).toBe(0)
      w.was = sideOf(w.hit, -1, 0)
      w.turnedTo = roundOff(w.hit, -1, 0, STAND - KEEP)
    })
    then('遠的時候手在原處', () => expect(w.clear).toEqual(REST_L))
    and('近的時候手繞到剛好碰不到櫃門的地方，還在原本那一邊（稍微偏前的那一邊）', () => {
      expect(-w.hit.x).toBeCloseTo(STAND - KEEP, 9)
      expect(w.turnedTo).toBe(w.was)
      expect(w.hit.z).toBeGreaterThan(REST_L.z)
    })
    and('離身體中線一樣遠：不往肚子裡縮', () => expect(far(w.hit)).toBeCloseTo(far(REST_L), 9))
  })

  scenario('關門後原地轉身離開櫃子：靠櫃子那隻手留在原本那一邊讓開，不從櫃門穿過去，也不從肚子穿過去；走開幾步才回到身旁', ({ given, when, then, and }) => {
    const w: { way: ReturnType<typeof turned> } = { way: [] }
    given('站在格子前斜對著把手（yaw 2.2），左手在櫃子那一側；轉 1.6 弧度朝台階（yaw 3.8），之後走開 0.14', () => {
      // (as the probes saw them: faced to the handle at 2.2, the left hand 0.05 clear; turned away the short way, round through facing along the
      // doors, the left hand at them)
      const atDoor = toRoom(REST_L, 2.2)
      expect(atDoor.x).toBeLessThanOrEqual(STAND - KEEP)
      expect(toRoom(REST_L, Math.PI).x).toBeGreaterThan(STAND - KEEP)
    })
    when('一般速度一格一格轉過去（12 格），再一格一格走開（12 格）', () => { w.way = turned(REST_L, 2.2, 3.8, 12, 0.14, 12) })
    then('每一格手都在櫃門外', () => { for (const f of w.way) expect(f.room.x).toBeLessThanOrEqual(f.d - KEEP + 1e-9) })
    and('每一格手都不往肚子裡縮', () => { for (const f of w.way) expect(far(f.body)).toBeGreaterThan(far(REST_L) - 0.005) })
    and('櫃門還近得會碰到時，手一直在原本那一邊，沒有穿過去', () => {
      for (const f of w.way) if (f.d - KEEP < far(REST_L)) expect(f.room.z).toBeGreaterThan(0)
    })
    and('走開以後回到身旁垂著', () => {
      const end = w.way[w.way.length - 1].body
      expect(Math.hypot(end.x - REST_L.x, end.z - REST_L.z)).toBeLessThan(0.02)
    })
    and('不會一格跳一大段：一格之間在店裡移動不到 10 公分（轉的時候手停在櫃門旁，走開後一兩格之內回到身旁）', () => {
      for (let i = 1; i < w.way.length; i++) expect(Math.hypot(w.way[i].room.x - w.way[i - 1].room.x, w.way[i].room.z - w.way[i - 1].room.z)).toBeLessThan(0.1)
    })
  })

  scenario('走到格子前轉向把手：靠櫃子那隻手往後讓開，轉過去就回到身旁；另一隻手不受影響', ({ given, when, then, and }) => {
    const w: { r: ReturnType<typeof turned>; l: ReturnType<typeof turned> } = { r: [], l: [] }
    given('走到格子前時朝 yaw 0.45（右手在櫃子那一側，垂著就擦到），要轉到 yaw 2.2 對著把手', () => {
      expect(toRoom(REST_R, 0.45).x).toBeGreaterThan(STAND - KEEP)
    })
    when('一格一格轉過去（9 格），再站著 6 格', () => {
      w.r = turned(REST_R, 0.45, 2.2, 9, 0, 6)
      w.l = turned(REST_L, 0.45, 2.2, 9, 0, 6)
    })
    then('右手每一格都在櫃門外，轉的時候比垂著偏後一點', () => {
      for (const f of w.r) expect(f.room.x).toBeLessThanOrEqual(f.d - KEEP + 1e-9)
      expect(Math.min(...w.r.map((f) => f.body.z))).toBeLessThan(REST_R.z - 0.01)
    })
    and('轉好站定，右手回到身旁垂著', () => {
      const end = w.r[w.r.length - 1].body
      expect(Math.hypot(end.x - REST_R.x, end.z - REST_R.z)).toBeLessThan(0.02)
    })
    and('左手一直離櫃門夠遠，一直在原處', () => { for (const f of w.l) expect(f.body).toEqual(REST_L) })
  })

  scenario('走到格子前轉向把手，擠過時收在肚子前的右手在櫃子那一側：手不被櫃門推過身體中線；轉好時櫃門還在身前偏右，手貼著櫃門退回右邊，站定就回到身旁', ({ given, when, then, and }) => {
    const w: { way: ReturnType<typeof turned>; old: ReturnType<typeof turned> } = { way: [], old: [] }
    given('走過來時朝 yaw 0.02（櫃門在右邊），右手收在肚子前；要轉到 yaw 1.2 對著把手（櫃門在身前偏右 21 度）', () => {
      expect(toRoom(TUCK_R, 1.2).x).toBeGreaterThan(STAND - KEEP)
      expect(toRoom(REST_R, 1.2).x).toBeLessThan(STAND - KEEP)
    })
    when('一格一格轉過去（9 格），轉的時候手還收著；站定 12 格，手放回身旁', () => {
      w.way = turned(REST_R, 0.02, 1.2, 9, 0, 12, TUCK_R, TUCK_R)
      w.old = turned(REST_R, 0.02, 1.2, 9, 0, 12, TUCK_R, TUCK_R, true)
    })
    then('每一格手都在櫃門外', () => { for (const f of w.way) expect(f.room.x).toBeLessThanOrEqual(f.d - KEEP + 1e-9) })
    and('每一格手都在自己那一邊（不過身體中線）', () => { for (const f of w.way) expect(f.body.x).toBeGreaterThanOrEqual(-1e-9) })
    and('站定以後回到身旁垂著，不留在要打開的櫃門前', () => {
      const end = w.way[w.way.length - 1].body
      expect(Math.hypot(end.x - REST_R.x, end.z - REST_R.z)).toBeLessThan(0.02)
    })
    and('往身體裡縮也只到櫃門留的空間為止（貼著肚子），一格不到 15 公分', () => {
      for (const f of w.way) expect(far(f.body)).toBeGreaterThanOrEqual(f.d - KEEP - 1e-9)
      for (let i = 1; i < w.way.length; i++) expect(Math.hypot(w.way[i].room.x - w.way[i - 1].room.x, w.way[i].room.z - w.way[i - 1].room.z)).toBeLessThan(0.15)
    })
    and('只繞著身體讓開的話：手被櫃門帶過身體中線到左邊，站定了還留在那裡', () => {
      expect(w.old.some((f) => f.body.x < -0.02)).toBe(true)
      expect(w.old[w.old.length - 1].body.x).toBeLessThan(0)
    })
  })

  scenario('轉得更多（櫃門從右邊轉到身前偏左）：收著的右手不被帶到左邊腰旁（不和伸去開門的左手交叉），櫃門過去就回到身旁', ({ given, when, then, and }) => {
    const w: { way: ReturnType<typeof turned>; old: ReturnType<typeof turned> } = { way: [], old: [] }
    given('朝 yaw 0.02 走過來，右手收著；要轉到 yaw 2.17（櫃門在身前偏左 34 度）', () => expect(toBody(1, 0, 2.17).x).toBeLessThan(0))
    when('一格一格轉過去（9 格），站定 12 格', () => {
      w.way = turned(REST_R, 0.02, 2.17, 9, 0, 12, TUCK_R, TUCK_R)
      w.old = turned(REST_R, 0.02, 2.17, 9, 0, 12, TUCK_R, TUCK_R, true)
    })
    then('每一格手都在櫃門外、在自己那一邊', () => {
      for (const f of w.way) expect(f.room.x).toBeLessThanOrEqual(f.d - KEEP + 1e-9)
      for (const f of w.way) expect(f.body.x).toBeGreaterThanOrEqual(-1e-9)
    })
    and('往身體裡縮也只到櫃門留的空間為止', () => { for (const f of w.way) expect(far(f.body)).toBeGreaterThanOrEqual(f.d - KEEP - 1e-9) })
    and('站定以後回到身旁垂著', () => {
      const end = w.way[w.way.length - 1].body
      expect(Math.hypot(end.x - REST_R.x, end.z - REST_R.z)).toBeLessThan(0.02)
    })
    and('只繞著身體讓開的話：右手到了左邊腰旁（x < -0.2）', () => expect(w.old[w.old.length - 1].body.x).toBeLessThan(-0.2))
  })

  scenario('讓開時不繞過身體中線、也不往要去的地方的反方向繞：直直往後退到剛好碰不到，左右不動', ({ given, when, then, and }) => {
    const u = toBody(1, 0, 1.2), most = STAND - KEEP
    const across = { x: 0.184, z: 0.25 }, other = { x: 0.06, z: 0.3 }, a = { ...across }, b = { ...other }
    const s = (h: Across) => h.z * u.x - h.x * u.z
    given('櫃門在身前偏右 21 度；一隻右手在櫃門裡，上一格在往櫃門那條線的左側（繞的話往左繞，會過身體中線）；另一隻在櫃門裡，要去的地方在那條線的另一側', () => {
      expect(across.x * u.x + across.z * u.z).toBeGreaterThan(most)
      expect(other.x * u.x + other.z * u.z).toBeGreaterThan(most)
    })
    when('讓開', () => {
      expect(offFront(a, u.x, u.z, most, -ALL, ALL, 1)).toBe(2)
      expect(offFront(b, u.x, u.z, most, -ALL, ALL, 1, 0, -1)).toBe(2)
    })
    then('都剛好碰不到櫃門', () => {
      expect(a.x * u.x + a.z * u.z).toBeCloseTo(most, 9)
      expect(b.x * u.x + b.z * u.z).toBeCloseTo(most, 9)
    })
    and('左右沒動，第一隻還在中線右邊（繞的話會到左邊）', () => {
      expect(s(a)).toBeCloseTo(s(across), 9)
      expect(s(b)).toBeCloseTo(s(other), 9)
      expect(a.x).toBeGreaterThan(0)
      const r = { ...across }
      roundOff(r, u.x, u.z, most, 1)
      expect(r.x).toBeLessThan(0)
    })
  })

  scenario('手套伸多遠照它的形狀與手的傾斜算：側面、正面、斜角各不同；握著把手往前傾時，手套的底和背也往前伸', ({ given, then, and }) => {
    const M = [-0.076, -0.068, -0.045, 0.067, 0.067, 0.06]
    given('右手的手套（x -0.076～0.067、y ±0.068、z -0.045～0.060）', () => {})
    then('往外側伸 0.067、往內側 0.076、往前 0.060', () => {
      expect(boxReach(M, 1, 0, 0)).toBeCloseTo(0.067, 9)
      expect(boxReach(M, -1, 0, 0)).toBeCloseTo(0.076, 9)
      expect(boxReach(M, 0, 0, 1)).toBeCloseTo(0.06, 9)
    })
    and('斜 45 度伸得最遠，約 0.09（不是每個方向都留 0.092）', () => expect(boxReach(M, Math.SQRT1_2, 0, Math.SQRT1_2)).toBeCloseTo((0.067 + 0.06) * Math.SQRT1_2, 9))
    and('手往前傾半弧度（握把手）時往前伸 0.085，比平放的 0.060 遠', () => {
      expect(boxReach(M, 0, 0, 1, -0.5)).toBeCloseTo(0.068 * Math.sin(0.5) + 0.06 * Math.cos(0.5), 9)
      expect(boxReach(M, 0, 0, 1, -0.5)).toBeGreaterThan(0.08)
    })
  })

  scenario('關門後轉身離開時退半步：站得太近就退到手繞過櫃門剛好碰不到；本來就夠遠不退；最多退那麼多', ({ given, then, and }) => {
    given('手垂著離身體中線 0.41（連手套），留 0.005', () => {})
    then('站在 0.30：退 0.115', () => expect(stepBack(0.3, 0.41, 0.005, 0.2)).toBeCloseTo(0.115, 9))
    and('站在 0.45（為了深鞠躬站遠）：不退', () => expect(stepBack(0.45, 0.41, 0.005, 0.2)).toBe(0))
    and('站得再近也最多退 0.08', () => expect(stepBack(0.2, 0.41, 0.005, 0.08)).toBe(0.08))
  })

  scenario('轉身離開時面向退到的地方往回走的方向；那個方向往櫃門裡多於沿著櫃子（出門時在門邊那格旁停下拿鞋，停的地方離站位才一兩公分）就直接轉向要走的方向', ({ given, then, and }) => {
    // (the doors' way out -x from where they stand (0, 0); a step back of 0.036; their way on +z: on to the door along the cupboard)
    const ox = -1, oz = 0, by = 0.036, on = 0
    given('站在 (0, 0)，櫃門往外是 -x，轉身時退 0.036 到 (-0.036, 0)；接著要往 +z 走', () => {})
    then('走回台階（沿著櫃子 0.64 遠，台階還比站位往櫃門那邊 0.07）：面向往台階走的方向，不是直接轉向要走的方向', () => {
      const y = backFace(0, 0, 0.07, -0.64, ox, oz, by, on)
      expect(y).toBeCloseTo(Math.atan2(0.106, -0.64), 9)
      expect(Math.sin(y)).toBeLessThan(0.2)
    })
    and('出門時在離櫃門 0.12 的路上停下拿鞋：面向往那裡走的方向（背對櫃門）', () => expect(Math.sin(backFace(0, 0, -0.12, 0.05, ox, oz, by, on))).toBeLessThan(-0.7))
    and('停的地方只在站位外 0.018、旁邊 0.014（比退到的地方還靠櫃門）：直接轉向要走的方向，不轉回去面對櫃門', () => {
      expect(backFace(0, 0, -0.018, 0.014, ox, oz, by, on)).toBe(on)
      expect(Math.sin(Math.atan2(-0.018 + 0.036, 0.014))).toBeGreaterThan(0.7)
    })
    and('退到的地方就是要回去的地方：直接轉向要走的方向', () => expect(backFace(0, 0, -0.036, 0, ox, oz, by, on)).toBe(on))
  })

  scenario('站在櫃子最邊那一格：垂在櫃子端外的手（比櫃門的面更靠裡，但不在櫃子前）不動；櫃門的面只到櫃子兩端', ({ given, when, then, and }) => {
    // (the doors on their left (the way in -x), their faces 0.36 from their middle; the cupboard's front from 0.12 ahead of their middle on;
    // across, along (-uz, ux) = (0, -1): -1.0 to -0.12, less a mitten's 0.06 each way)
    const h = { ...REST_L }, lo = -1.06, hi = -0.06
    given('左手垂在身旁（z 0.05），櫃子從身前 0.12 才開始', () => expect(-h.z).toBeGreaterThan(hi))
    when('要手不碰到櫃子', () => expect(offFront(h, -1, 0, STAND - KEEP, lo, hi)).toBe(0))
    then('手在原處', () => expect(h).toEqual(REST_L))
    and('當成櫃門的面一直延伸過去的話，手會被繞到身前（打開的櫃門就在那裡）', () => {
      const all = { ...REST_L }
      expect(roundOff(all, -1, 0, STAND - KEEP)).not.toBe(0)
      expect(all.z).toBeGreaterThan(0.15)
    })
    and('記得它在櫃子端外、比櫃門的面靠裡', () => expect(endOf(h, -1, 0, STAND - KEEP, lo, hi)).toBe(1))
  })

  scenario('轉身時從櫃子端外轉進櫃子範圍的手：停在櫃子端外，不繞到櫃門前；在櫃門前的手照舊繞到剛好碰不到', ({ given, when, then, and }) => {
    const lo = -1.06, hi = -0.06, side = { x: -0.31, z: 0.1 }, front = { x: -0.31, z: 0.3 }, r = far(side)
    given('一隻手上一格在櫃子端外，這一格轉到櫃子範圍裡（z 0.10）；另一隻上一格在櫃門前', () => {
      expect(-side.z).toBeLessThan(hi)
      expect(-side.z).toBeGreaterThan(lo)
    })
    when('讓開', () => {
      offFront(side, -1, 0, STAND - KEEP, lo, hi, 0, 1)
      offFront(front, -1, 0, STAND - KEEP, lo, hi, sideOf(front, -1, 0), 0)
    })
    then('從端外來的停在櫃子端外剛好碰不到的地方，還在櫃門的面靠裡那一側，離身體中線一樣遠', () => {
      expect(-side.z).toBeCloseTo(hi, 9)
      expect(-side.x).toBeGreaterThan(STAND - KEEP)
      expect(far(side)).toBeCloseTo(r, 9)
    })
    and('在櫃門前的繞到剛好碰不到櫃門的地方', () => expect(-front.x).toBeCloseTo(STAND - KEEP, 9))
  })

  scenario('身體本身就貼著櫃門（手繞到哪裡都進得去）：手留在原處，不亂跳', ({ given, when, then }) => {
    const h = { ...REST_L }
    given('櫃門比身體中線還近（不會發生，站的地方算過；只是保險）', () => {})
    when('要手不碰到', () => expect(roundOff(h, -1, 0, -0.4)).toBe(0))
    then('手在原處', () => expect(h).toEqual(REST_L))
  })

  scenario('手從背後回到身旁時繞著身體回來，不從肚子穿過去', ({ given, when, then }) => {
    const was = { x: -0.15, z: -0.27 }, to = { ...REST_L }, h = { x: (was.x + to.x) / 2, z: (was.z + to.z) / 2 }
    given('手在左後方，要回到左邊身旁；直直走過去，半路在肚子裡', () => expect(far(h)).toBeLessThan(0.27))
    when('半路上', () => keepOut(h, was, to))
    then('離身體中線不比兩頭近', () => expect(far(h)).toBeCloseTo(Math.min(far(was), far(to)), 9))
  })
})
