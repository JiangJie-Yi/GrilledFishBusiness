import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { armsLength, AT_A_FRONT, AT_THE_DOOR, AT_THE_FIRE, AT_THE_FREEZER, AT_THE_POT, atTill, AT_WORK, BY_THE_BAR, byTheBar, CARRYING, easeReach, edgeFor, facing, FETCHING, headDown, HIS_NOTCH, homeRoom, inBelly, JUMP, LEAN, letGo, LIFTING, LOST, movedBy, NEAR_ENOUGH, newReach, newReachEase, overEdge, OVER_THE_LEDGE, POSED, reachFor, REACHING, SAT, trayPast, SHORT_ARM, topUnder, UPRIGHT, WORKING, type BodyReach, type Placed, type Room } from '@/game/staff/shortArm'
import { applyReach, holdTaken, newFigureReach, undoReach } from '@/scene/people/bodyReach'
import { FZ_LETS_GO, FZ_TAKE, freezerGripUp } from '@/game/kitchen/freezerTake'

// 第 2040 項，店主：「老闆這樣身長真得很怪，顧客也會有，然後跳躍的部份先取消，以及手臂還是會伸長，這部份老闆跟客人都有!!」：身子不拉長、不跳，手臂短短的；
// 差一點的，是手上的東西（夾子、勺子、盤子）往手邊來，不是手過去
// 第 2012 項，店主：「人物手會伸長的BUG要修掉，手臂短短的是本遊戲的風格取向，如果遇到東西太高或太遠，看要不要拉長身子or跳躍來拿」
type P = { x: number; y: number; z: number }
const p = (x: number, y: number, z: number): P => ({ x, y, z })
const SHOULDERS = [p(-0.21, 0.475, 0), p(0.21, 0.475, 0)]
/** 跳到最高的時候身體在哪裡（沒有跳的就是站著的樣子） */
const atTop = (q: BodyReach): BodyReach => ({ ...q, up: q.up + q.air, on: q.on + q.airOn, lx: q.lx + q.airX, lz: q.lz + q.airZ })
/** 腳底前緣離地多高：往前傾時腳跟離地，前緣還踩著 */
const offFloor = (q: BodyReach) => q.up - LEAN.rim * Math.sin(Math.hypot(q.lx, q.lz))
/** 身體前面埋進檯子多深：檯面高 `top`、檯邊在身前 `edge`；檯邊壓在軟軟的肚子上、肚子最圓的地方在檯面下面，最多這麼多 */
const PRESSED = 0.092
function into(q: BodyReach, top: number, edge: number, b: Placed = UPRIGHT) {
  let deep = 0
  const at = p(0, 0, 0)
  for (let y = 0.05; y < 0.66; y += 0.04) for (let a = 0; a < 12; a++) {
    const r = 0.27 * Math.sqrt(1 - ((y - 0.3) / 0.36) ** 2)
    movedBy(q, b, 1, r * Math.sin(a * 0.5236), y, r * Math.cos(a * 0.5236), at)
    deep = Math.max(deep, Math.min(at.z - edge, top - at.y))
  }
  return deep
}
/** 兩手（或一手）要到的地方：身體怎麼動、手離肩膀多遠、還差多少 */
function after(left: P | null, right: P | null, room: Room, b: Placed = UPRIGHT) {
  const q = newReach(), hands = [left, right], low = Math.min(...hands.map((h) => h?.y ?? 9)), top = room.top > 0 ? room.top : topUnder(low), edge = edgeFor(room, low)
  const short = reachFor(SHOULDERS, hands, b, 1, { ...room, top, edge }, q), at = p(0, 0, 0), up = atTop(q), face = facing(up, b, p(0, 0, 0))
  const arms = hands.map((h, i) => { if (!h) return 0; movedBy(up, b, 1, SHOULDERS[i].x, SHOULDERS[i].y, SHOULDERS[i].z, at); return armsLength(face, h.x - at.x, h.y - at.y, h.z - at.z, p(Math.sin(q.turn), 0, Math.cos(q.turn))) })
  return { q, short, arm: Math.max(...arms), lean: Math.hypot(q.lx, q.lz), top, edge }
}
const still = (q: BodyReach) => Math.max(...Object.values(q).map(Math.abs))

feature('手臂短短的：搆不到就用身體去搆', () => {
  scenario('手垂著、端著托盤的時候，身體不用動', ({ given, when, then }) => {
    given('兩手垂在身邊，和兩手端著托盤', (w) => { w.poses = [[p(-0.31, 0.322, 0.05), p(0.31, 0.322, 0.05)], [p(-0.16, 0.38, 0.33), p(0.16, 0.38, 0.33)]] })
    when('照手的位置算身體', (w) => { w.got = w.poses.map(([l, r]: P[]) => after(l, r, REACHING)) })
    then('垂著的一點都沒有動，端托盤的最多往前傾五度', (w) => { expect(still(w.got[0].q)).toBe(0); expect(w.got[1].lean).toBeLessThan(0.09); expect(Math.abs(w.got[1].q.on)).toBeLessThan(0.03); expect(w.got[1].q.up).toBeLessThan(0.02) })
  })
  scenario('東西在前面一點，彎身去拿', ({ given, when, then, and }) => {
    given('桌上一只盤子，比手臂遠一點', (w) => { w.at = p(-0.1, 0.45, 0.55) })
    when('伸手去拿', (w) => { w.got = after(w.at, null, REACHING) })
    then('拿得到，手沒有比一條手臂長', (w) => { expect(w.got.short).toBe(0); expect(w.got.arm).toBeLessThanOrEqual(SHORT_ARM.most + 0.005) })
    and('是那邊的肩膀往前、往前彎，腳沒有離地', (w) => { expect(w.got.q.turn).toBeGreaterThan(0.3); expect(w.got.q.lz).toBeGreaterThan(0.1); expect(w.got.q.air).toBe(0); expect(offFloor(w.got.q)).toBeLessThanOrEqual(REACHING.toes) })
  })
  scenario('東西高一點，踮腳去拿；再高也不拉長身子、不跳（第 2040 項）', ({ given, when, then, and }) => {
    given('一樣在頭旁邊的架上，一樣在更高的地方', (w) => { w.shelf = p(0.32, 0.84, 0.2); w.high = p(0.3, 1.2, 0.2) })
    when('各去拿一次', (w) => { w.a = after(null, w.shelf, REACHING); w.b = after(null, w.high, REACHING) })
    then('架上的拿得到', (w) => { expect(w.a.short).toBeLessThan(NEAR_ENOUGH) })
    and('兩次都站在地上，身子沒有拉長，最多踮起腳', (w) => { for (const g of [w.a, w.b]) { expect(g.q.tall).toBe(0); expect(g.q.air).toBe(0); expect(offFloor(g.q)).toBeLessThanOrEqual(REACHING.toes + 1e-6) } })
  })
  scenario('不管東西在哪裡，誰的身子都不拉長、誰都不跳、手臂都一樣短（第 2040 項）', ({ given, when, then, and }) => {
    given('每一種站法、坐法，東西從腳邊到頭上、從身前到一步外', (w) => {
      w.rooms = { REACHING, AT_WORK, WORKING, SAT, POSED, AT_THE_FIRE, OVER_THE_LEDGE, AT_THE_FREEZER, AT_THE_POT, AT_A_FRONT, AT_THE_DOOR, FETCHING, CARRYING, LIFTING, BY_THE_BAR, bar: overEdge(0.29, 0.29), till: atTill(0.6, 0.29), childTill: atTill(0.76, 0.3) }
    })
    when('伸手去拿', (w) => { w.got = []; for (const [k, room] of Object.entries(w.rooms as Record<string, Room>)) for (const y of [0.1, 0.5, 0.9, 1.4]) for (const z of [0, 0.4, 0.9, 1.5]) for (const x of [-0.6, 0, 0.6]) w.got.push([k, after(null, p(x, y, z), room).q]) })
    then('沒有人變高', (w) => { for (const [k, q] of w.got as [string, BodyReach][]) expect(q.tall, k).toBeLessThanOrEqual(0) })
    and('沒有人離開地面', (w) => { for (const [k, q] of w.got as [string, BodyReach][]) expect(q.air, k).toBe(0) })
    and('手臂最多伸到身前 0.34 個身高，袖子最多 1.75 倍', () => { expect(SHORT_ARM.ahead).toBeLessThanOrEqual(0.34); expect(SHORT_ARM.most).toBeLessThanOrEqual(0.27); expect(SHORT_ARM.sleeve).toBeLessThanOrEqual(1.75) })
  })
  scenario('地上的東西，蹲低彎腰去撿', ({ given, when, then }) => {
    given('兩手要到地上', (w) => { w.l = p(-0.2, 0.05, 0.4); w.r = p(0.2, 0.05, 0.4) })
    when('去撿', (w) => { w.got = after(w.l, w.r, REACHING) })
    then('身子壓低、往前彎，兩手都到', (w) => { expect(w.got.short).toBeLessThan(0.05); expect(w.got.q.tall).toBeLessThan(0); expect(w.got.q.lz).toBeGreaterThan(0.2) })
  })
  scenario('兩手對稱的時候，不會歪一邊', ({ given, when, then }) => {
    given('兩手一起伸到檯面後面', (w) => { w.l = p(-0.12, 0.62, 0.5); w.r = p(0.12, 0.62, 0.5) })
    when('去拿', (w) => { w.got = after(w.l, w.r, REACHING) })
    then('只往前，左右不歪', (w) => { expect(Math.abs(w.got.q.lx)).toBeLessThan(0.02); expect(w.got.q.lz).toBeGreaterThan(0.1) })
  })
  scenario('坐著的、正在做事的不會跳，擺姿勢的身子不跟著跑', ({ given, when, then, and }) => {
    given('一樣很高的東西', (w) => { w.at = p(0.3, 1.2, 0.2) })
    when('坐著、兩手在做事、只是舉手的人', (w) => { w.sat = after(null, w.at, SAT); w.work = after(null, w.at, WORKING); w.pose = after(null, w.at, POSED) })
    then('坐著和做事的腳沒有離開', (w) => { for (const [g, r] of [[w.sat, SAT], [w.work, WORKING]]) { expect(g.q.air).toBe(0); expect(offFloor(g.q)).toBeLessThanOrEqual(r.toes) } })
    and('舉手的幾乎不動', (w) => { expect(w.pose.lean).toBeLessThanOrEqual(POSED.lean + 1e-6); expect(w.pose.q.tall).toBeLessThanOrEqual(POSED.tall + 1e-6) })
  })
  // 老闆在灶台往右邊料理台拿東西，整個人像保齡球瓶倒下去、腳離地；外場收盤子趴平在吧台上
  scenario('身子傾斜不超過上限（老闆在火前 25 度，其他人 30 度），身子不拉長，腳不離地', ({ given, when, then, and, but }) => {
    given('火前的老闆，廚房、吧台邊、收銀台、牆邊的人，有的本來就往前彎、往旁邊歪，東西在身前身旁遠遠近近、高高低低', (w) => {
      const tilt = (a: number, o: number): Placed => new THREE.Matrix4().makeRotationZ(-o).multiply(new THREE.Matrix4().makeRotationX(a)).elements
      w.cases = []
      for (const room of [AT_THE_FIRE, OVER_THE_LEDGE, AT_WORK, WORKING, { ...byTheBar(0.42, WORKING) }, { ...byTheBar(0.74, WORKING) }, atTill(0.6, 0.29), atTill(0.76, 0.3), overEdge(0.29, 0.29), REACHING]) for (const [a, o] of [[0, 0], [0.15, 0], [0.3, 0], [0.2, 0.2], [0.1, -0.3]])
        for (const y of [0.45, 0.7, 0.95, 1.2]) for (const z of [0.1, 0.4, 0.7, 1]) for (const x of [-0.8, -0.3, 0, 0.3, 0.8]) for (const one of [true, false]) w.cases.push({ room, b: tilt(a, o), o, l: one ? null : p(x - 0.12, y, z), r: p(x + 0.12, y, z) })
    })
    when('各去拿一次', (w) => { w.got = w.cases.map((c: { l: P | null; r: P; room: Room; b: Placed }) => after(c.l, c.r, c.room, c.b)) })
    then('連本來彎的一起算，往哪一邊都不超過上限，跳起來也一樣', (w) => {
      expect(LEAN.most * 57.2958).toBeCloseTo(30, 1); expect(LEAN.hearth * 57.2958).toBeCloseTo(25, 1)
      const over = w.got.map((g: ReturnType<typeof after>, i: number) => Math.max(...[g.q, atTop(g.q)].map((q) => { const up = movedBy({ ...q, up: 0, on: 0, by: 0 }, w.cases[i].b, 1, 0, 1, 0, p(0, 0, 0)); return Math.acos(up.y / Math.hypot(up.x, up.y, up.z)) - (w.cases[i].room.limit ?? LEAN.most) })))
      expect(Math.max(...over)).toBeLessThan(0.02)
    })
    and('身子沒有拉長', (w) => { expect(Math.max(...w.got.map((g: ReturnType<typeof after>) => g.q.tall))).toBeLessThanOrEqual(1e-6) })
    and('腳底前緣踩在地上，最多踮起來那麼高', (w) => w.got.forEach((g: ReturnType<typeof after>, i: number) => { expect(offFloor(g.q)).toBeLessThanOrEqual(w.cases[i].room.toes + 1e-6) }))
    and('身體沒有埋進檯子裡（彎下去的時候腳往後退一步）', (w) => w.got.forEach((g: ReturnType<typeof after>, i: number) => { if (g.edge !== undefined && !w.cases[i].o && g.q.on + 1e-6 > -(w.cases[i].room.back ?? 0)) expect(into(g.q, g.top, g.edge, w.cases[i].b)).toBeLessThan(Math.max(PRESSED, into(newReach(), g.top, g.edge, w.cases[i].b) + 0.01)) }))
    but('誰都不跳', (w) => { for (const g of w.got) expect(g.q.air).toBe(0) })
  })
  scenario('老闆在火前搆不到旁邊的東西：在凹槽裡橫移到離它最近的地方，不會走進料理台，剩下的由夾子去', ({ given, when, then, and }) => {
    given('右手邊、左手邊各一樣東西；他站在凹槽中間、或已經靠在右邊，面向火或轉過去一半', (w) => {
      w.cases = []
      for (const x of [0, -0.12, -0.19]) for (const yaw of [0, 0.7, -0.7]) for (const to of [-0.9, -0.5, 0.5, 0.9]) w.cases.push({ x, yaw, to })
    })
    when('去拿', (w) => {
      w.got = w.cases.map(({ x, yaw, to }: { x: number; yaw: number; to: number }) => {
        Object.assign(HIS_NOTCH, { x, z: 0, yaw })
        const c = Math.cos(yaw), s = Math.sin(yaw), dx = to - x, dz = 0.5, g = after(null, p(dx * c - dz * s, 0.8, dx * s + dz * c), AT_THE_FIRE)
        return { ...g, at: x + g.q.by * c + g.q.on * s, in: g.q.on * c - g.q.by * s }
      })
      Object.assign(HIS_NOTCH, { x: 0, z: 0, yaw: 0 })
    })
    then('沒有走出凹槽的兩邊，也沒有鑽進前面的檯子', (w) => { for (const g of w.got) { expect(Math.abs(g.at)).toBeLessThanOrEqual(HIS_NOTCH.side + 1e-6); expect(g.in).toBeLessThanOrEqual(HIS_NOTCH.fore + 1e-6) } })
    and('東西在哪一邊就往哪一邊移', (w) => w.got.forEach((g: { at: number }, i: number) => { const { x, yaw, to } = w.cases[i]; if (!yaw && Math.abs(to) > 0.6) expect(Math.sign(to) * (g.at - x)).toBeGreaterThanOrEqual(-1e-6) }))
    and('面向火、站在中間的，真的有移過去', (w) => { const g = w.got.filter((_: unknown, i: number) => !w.cases[i].x && !w.cases[i].yaw); expect(Math.min(...g.map((q: { at: number }) => Math.abs(q.at)))).toBeGreaterThan(0.1) })
  })
  scenario('檯面上的東西太遠，站近到檯邊、踮起腳；再遠的只到盤子近的那一邊，不趴上去', ({ given, when, then, and }) => {
    given('料理台上一塊砧板、水槽裡一只盤子，兩手都要到；客人留在吧台深處的盤子，一手去拿', (w) => {
      w.at = [[p(-0.1, 0.71, 0.66), p(0.09, 0.71, 0.66)], [p(-0.25, 0.68, 0.62), p(0.25, 0.68, 0.62)], [null, p(0.06, 0.72, 0.85)]]
    })
    when('廚師、外場去拿', (w) => { w.got = w.at.map(([l, r]: (P | null)[]) => after(l, r, r && !l ? AT_WORK : WORKING)) })
    then('水槽裡的碰得到，砧板到近的那半邊，深處的盤子到近的那一邊', (w) => { expect(w.got[1].short).toBeLessThan(NEAR_ENOUGH); expect(w.got[0].short).toBeLessThan(0.15); expect(w.got[2].short).toBeLessThan(0.21) })
    and('貼著檯邊、身子沒有拉長，沒有往後倒', (w) => { for (const g of w.got) { expect(into(g.q, g.top, g.edge)).toBeGreaterThan(0); expect(g.q.tall).toBe(0); expect(g.q.lz).toBeGreaterThanOrEqual(0) } })
    and('也不跳', (w) => { for (const g of w.got) expect(g.q.air).toBe(0) })
  })
  scenario('手邊一點點遠的，站到檯邊踮個腳就好，不會浮在半空', ({ given, when, then }) => {
    given('砧板上近處的東西，只差一點點', (w) => { w.at = [0.45, 0.5, 0.55].map((z) => [p(-0.1, 0.71, z), p(0.1, 0.71, z)]) })
    when('去切', (w) => { w.got = w.at.map(([l, r]: P[]) => after(l, r, WORKING)) })
    then('近的拿得到，再裡面一點的只差一根手指，腳離地不超過踮腳的高度', (w) => { expect(w.got[0].short).toBeLessThan(0.002); for (const g of w.got) { expect(g.short).toBeLessThan(0.06); expect(g.q.up).toBeLessThanOrEqual(WORKING.toes + 1e-6) } })
  })
  scenario('外場站在兩個座位中間收盤子，走進去、從吧台邊傾過去', ({ given, when, then, and }) => {
    given('吧台邊離他 0.74，盤子在裡面', (w) => { w.l = p(-0.19, 0.68, 0.84); w.r = p(0.08, 0.68, 0.84) })
    when('去收', (w) => { w.got = after(w.l, w.r, BY_THE_BAR) })
    then('兩手都到，沒有比一條手臂長', (w) => { expect(w.got.short).toBeLessThan(0.03); expect(w.got.arm).toBeLessThanOrEqual(SHORT_ARM.most + 0.03) })
    and('走進去不超過吧台邊', (w) => { expect(w.got.q.on).toBeGreaterThan(0.3); expect(into(w.got.q, BY_THE_BAR.top, BY_THE_BAR.edge!)).toBeLessThan(PRESSED) })
  })
  scenario('外場不一定剛好站在兩個座位中間：吧台邊離他多遠，就走到那裡為止，不會走進吧台裡', ({ given, when, then, and, but }) => {
    given('走道窄的地方站得近、側身讓人站得斜，碗都放在吧台邊往裡一點', (w) => { w.edges = [0.25, 0.35, 0.5, 0.6, 0.74, 0.88] })
    when('一手去放', (w) => { w.got = w.edges.map((e: number) => after(null, p(0.12, 0.66, e + 0.2), byTheBar(e, AT_WORK))) })
    then('都放得到', (w) => { for (const g of w.got) { expect(g.short).toBeLessThan(0.03); expect(g.arm).toBeLessThanOrEqual(SHORT_ARM.most + 0.03) } })
    and('肚子到吧台邊就停', (w) => w.got.forEach((g: ReturnType<typeof after>, i: number) => { if (w.edges[i] >= 0.3) expect(into(g.q, BY_THE_BAR.top, w.edges[i]), `${w.edges[i]}`).toBeLessThan(PRESSED) }))
    but('站在吧台邊沒事做的，不動', () => { expect(byTheBar(0.4, POSED)).toBe(POSED) })
  })
  scenario('彎進吧台放菜時，托盤讓到肚子前面，不會插在身體裡；站直就收回來', ({ given, when, then, and }) => {
    given('托盤端在肚子前 0.3（高度在胸口），身子往前走了 0.45', (w) => { w.near = 0.3; w.on = 0.45; w.push = 0 })
    when('一格一格讓開', (w) => { for (let i = 0; i < 40; i++) w.push += (trayPast(w.push, inBelly(0, 0.45, w.near + w.push - w.on)) - w.push) * 0.33 })
    then('托盤的近邊在肚子外面', (w) => { expect(inBelly(0, 0.45, w.near + w.push - w.on)).toBeLessThan(0); expect(w.push).toBeLessThan(0.45) })
    and('身子回來，托盤也回到原位', (w) => { for (let i = 0; i < 40; i++) w.push += (trayPast(w.push, inBelly(0, 0.45, w.near + w.push)) - w.push) * 0.33; expect(w.push).toBeLessThan(0.002) })
  })
  scenario('坐在吧台的客人拿自己的醬油、湯、飲料，身子過去，手短短的', ({ given, when, then, and }) => {
    given('吧台高 0.29、邊在身前 0.29', (w) => { w.room = overEdge(0.29, 0.29); w.at = [p(0.45, 0.42, 0.28), p(-0.33, 0.45, 0.35), p(0.33, 0.45, 0.72)] })
    when('各去拿一次', (w) => { w.got = w.at.map((h: P) => (h.x > 0 ? after(null, h, w.room) : after(h, null, w.room))) })
    then('醬油、湯拿得到；再裡面的飲料，手到它近的那一邊，它往手邊來', (w) => { expect(w.got[0].short).toBe(0); expect(w.got[1].short).toBe(0); expect(w.got[2].short).toBeLessThan(0.14) })
    and('近的只轉一點身，遠的才傾過去；再遠也不離開椅子，只抬一點屁股', (w) => {
      expect(w.got[0].lean).toBeLessThan(w.got[2].lean)
      const far = after(null, p(0.2, 0.48, 0.95), w.room)
      expect(far.q.air).toBe(0); expect(far.q.up).toBeLessThanOrEqual(w.room.toes + 1e-6); expect(far.lean).toBeLessThanOrEqual(LEAN.most + 1e-6)
    })
  })
  scenario('小孩結帳，錢要遞過收銀台的隔板：踮起腳舉高，不跳', ({ given, when, then, and }) => {
    given('站在小台階上，檯面到下巴，隔板比頭還高（實際量到的位置）', (w) => { w.room = atTill(0.76, 0.3); w.at = [p(-0.11, 1.28, 0.77), p(-0.13, 1.14, 0.73), p(-0.2, 1.29, 0.49)] })
    when('把錢遞過去', (w) => { w.got = w.at.map((h: P) => after(h, null, w.room)) })
    then('腳踮起來，身子沒有拉長，沒有跳', (w) => { for (const g of w.got) { expect(g.q.air).toBe(0); expect(g.q.tall).toBe(0); expect(offFloor(g.q)).toBeLessThanOrEqual(w.room.toes + 1e-6) } })
    and('那隻手的肩膀往前送', (w) => { for (const g of w.got) expect(g.q.turn).toBeGreaterThan(0.5) })
  })
  scenario('湯碗在盤子旁邊，兩手一起去端：先把身子轉過去', ({ given, when, then, and }) => {
    given('坐在吧台，湯碗在右手邊的盤子外側（實際量到的距離）', (w) => { w.l = p(-0.39, 0.39, 0.68); w.r = p(-0.19, 0.35, 0.69) })
    when('兩手去端', (w) => { w.got = after(w.l, w.r, overEdge(0.29, 0.29)) })
    then('胸口轉向碗那一邊', (w) => { expect(w.got.q.turn).toBeLessThan(-0.15) })
    and('身子只傾 30 度，兩隻手到碗的近邊', (w) => { expect(w.got.lean).toBeLessThanOrEqual(LEAN.most + 1e-6); expect(w.got.short).toBeLessThan(0.24) })
  })
  scenario('抽風罩的燈繩在頭上：站直踮腳去拉，不趴到火上', ({ given, when, then, and }) => {
    given('燈繩的頭，跟老闆的頭一樣高、在爐子上方', (w) => { w.at = p(-0.27, 1.02, 0.36) })
    when('伸手去拉', (w) => { w.got = after(w.at, null, OVER_THE_LEDGE) })
    then('踮起腳、那邊的肩膀往前送，身子沒有拉長', (w) => { expect(w.got.q.up).toBeGreaterThan(0.05); expect(w.got.q.turn).toBeGreaterThan(0.5); expect(w.got.q.tall).toBe(0) })
    and('只往前傾一點點，腳最多踮起來', (w) => { expect(w.got.lean).toBeLessThanOrEqual(0.36); expect(w.got.q.up).toBeLessThanOrEqual(OVER_THE_LEDGE.toes + 1e-6) })
  })
  scenario('檯子跟肩膀一樣高：先踮腳，再彎過去', ({ given, when, then }) => {
    given('料理台上的東西，從近到遠', (w) => { w.at = [0.5, 0.6, 0.7, 0.8].map((z) => p(-0.15, 0.72, z)) })
    when('一樣一樣去拿', (w) => { w.got = w.at.map((a: P) => after(a, null, WORKING)) })
    then('還沒彎到 0.3 以前，腳最多踮起來，不會站著浮起來', (w) => { for (const g of w.got) if (g.lean < 0.3) expect(g.q.up).toBeLessThanOrEqual(WORKING.toes + 1e-6) })
  })
  scenario('冷凍櫃的邊跟嘴巴一樣高：掀開蓋子就扶著櫃緣、另一手伸進去，站在櫃子前面踮腳，頭不會頂到蓋子', ({ given, when, then, and }) => {
    given('蓋子自己撐著，開它的手最高只到掀開一點的地方，伸手進去時已經扶在櫃緣（櫃子的邊高 0.77，離他 0.53，鉸鏈在後面）', (w) => {
      const h = FZ_TAKE.hold, hinge = 0.53 + 0.74, at = (up: number) => p(0, 0.77 + 0.02 * Math.cos(up) + 0.82 * Math.sin(up), hinge + 0.02 * Math.sin(up) - 0.82 * Math.cos(up))
      w.lid = at(freezerGripUp(h)); w.lift = at(FZ_LETS_GO); w.inside = p(0.1, 0.81, 0.68)
      w.edge = [0.77 + 0.74 * Math.sin(h), hinge - 0.74 * Math.cos(h)]; w.hinge = [0.77, hinge]
    })
    when('兩手一起', (w) => { w.got = after(w.lid, w.inside, AT_THE_FREEZER); w.over = after(w.lid, w.inside, AT_WORK) })
    then('兩手都到了：掀蓋子時、伸手進去時，手臂都還是短短的，腳尖沒有離地', (w) => {
      expect(after(w.lift, null, AT_THE_FREEZER).short).toBeLessThan(0.18); expect(after(null, w.inside, AT_THE_FREEZER).short).toBeLessThan(0.1); expect(w.got.short).toBeLessThan(0.18); expect(w.got.q.up).toBeLessThanOrEqual(AT_THE_FREEZER.toes + 0.02)
    })
    and('往前的手照樣伸滿一條手臂，不會提早停在半路', (w) => {
      const body = new THREE.Group(), hands = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()]
      new THREE.Group().add(body)
      arms.forEach((a, i) => { const hang = [i ? 0.23 : -0.23, 0.29, 0.06]; a.userData.arm = { T: [i ? 0.21 : -0.21, 0.475, 0], Wh: hang, rest: hang }; const to = i ? w.inside : w.lid; hands[i].position.set(to.x, to.y, to.z); body.add(a, hands[i]) })
      const reach = newFigureReach(body, hands, arms)
      for (let i = 0; i < 90; i++) { undoReach(reach); applyReach(reach, 1 / 60, AT_THE_FREEZER) }
      body.updateMatrix()
      const off = hands.map((h, i) => { const to = i ? w.inside : w.lid; return h.position.clone().applyMatrix4(body.matrix).distanceTo(new THREE.Vector3(to.x, to.y, to.z)) })
      expect(Math.max(...off)).toBeLessThan(w.got.short + 0.02)
    })
    and('頭在蓋子外面，不會從蓋子穿出去', (w) => {
      const q = w.got.q, neck = p(0, 0, 0); movedBy(q, UPRIGHT, 1, 0, 0.63, 0, neck)
      const [ey, ez] = w.edge, [hy, hz] = w.hinge, y = neck.y + 0.16, z = neck.z, k = Math.max(0, Math.min(1, ((y - ey) * (hy - ey) + (z - ez) * (hz - ez)) / ((hy - ey) ** 2 + (hz - ez) ** 2)))
      expect(Math.hypot(y - ey - (hy - ey) * k, z - ez - (hz - ez) * k)).toBeGreaterThan(0.22)
    })
  })
  scenario('添飯、舀湯：一手高一手低，站到檯邊踮腳，臉不會栽進鍋裡', ({ given, when, then, and }) => {
    given('添飯：右手在電鍋的鍋口上面，左手在檯面下的架子拿碗；舀湯：右手的湯杓提到臉旁邊，左手扶著檯上的碗', (w) => {
      // (each pot round, `r` across from its middle `z` before them, `top` up)
      w.jobs = [{ at: [p(-0.04, 0.99, 0.55), p(0.09, 0.31, 0.33)], pot: { z: 0.61, r: 0.18, top: 0.9 } }, { at: [p(-0.2, 1.14, 0.15), p(0.4, 0.7, 0.46)], pot: { z: 0.55, r: 0.21, top: 0.9 }, had: true }]
    })
    when('身體過去', (w) => {
      for (const job of w.jobs) {
        const body = new THREE.Group(), head = new THREE.Group(), hands = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()]
        new THREE.Group().add(body); body.add(head); head.position.set(0, 0.63, 0)
        arms.forEach((a, i) => { const hang = [i ? 0.23 : -0.23, 0.29, 0.06], to = job.at[i]; a.userData.arm = { T: [i ? 0.21 : -0.21, 0.475, 0], Wh: hang, rest: hang }; hands[i].position.set(to.x, to.y, to.z); body.add(a, hands[i]) })
        const reach = newFigureReach(body, hands, arms, [], [head])
        for (let i = 0; i < 90; i++) { undoReach(reach); applyReach(reach, 1 / 60, WORKING) }
        body.updateMatrix(); head.updateMatrix()
        job.face = new THREE.Vector3(0, 0.16, 0).applyMatrix4(head.matrix).applyMatrix4(body.matrix)
        job.off = Math.max(...hands.map((h, i) => { const to = job.at[i]; return h.position.clone().applyMatrix4(body.matrix).distanceTo(new THREE.Vector3(to.x, to.y, to.z)) }))
      }
    })
    then('頭在鍋子的上面或前面，沒有陷進去', (w) => {
      for (const { face, pot } of w.jobs) expect(Math.hypot(Math.max(0, Math.hypot(face.x, face.z - pot.z) - pot.r), Math.max(0, face.y - pot.top))).toBeGreaterThan(0.18)
    })
    and('舀湯的時候沒有跳，身子也沒有拉長', (w) => { for (const job of w.jobs) if (job.had) { const g = after(job.at[0], job.at[1], AT_WORK); expect(g.q.air).toBe(0); expect(g.q.tall).toBe(0) } })
  })
  scenario('托盤舉過水槽的檯面：踮起腳', ({ given, when, then }) => {
    given('兩手把托盤端到眼睛那麼高', (w) => { w.l = p(-0.2, 0.86, 0.3); w.r = p(0.2, 0.86, 0.3) })
    when('走過去', (w) => { w.up = after(w.l, w.r, LIFTING); w.flat = after(w.l, w.r, CARRYING) })
    then('比平常走路時搆得到，身子還是直的', (w) => { expect(w.up.short).toBeLessThan(w.flat.short); expect(w.up.short).toBeLessThan(0.12); expect(w.up.q.tall).toBe(0); expect(w.up.lean).toBeLessThanOrEqual(LIFTING.lean + 1e-6) })
  })
  scenario('走路端著東西，不會彎著身子走', ({ given, when, then }) => {
    given('手裡的東西伸出去一截', (w) => { w.l = p(-0.16, 0.5, 0.75); w.r = p(0.16, 0.5, 0.75) })
    when('走著的時候', (w) => { w.got = after(w.l, w.r, CARRYING) })
    then('身子幾乎是直的，沒有多跨一步', (w) => { expect(w.got.lean).toBeLessThanOrEqual(CARRYING.lean + 1e-6); expect(w.got.q.on).toBe(0); expect(offFloor(w.got.q)).toBeLessThanOrEqual(1e-6) })
  })
  scenario('老闆在火前，隔著調味料的檯子，往前趴不超過胸口', ({ given, when, then }) => {
    given('爐床深處的一串魚', (w) => { w.at = p(0.1, 0.75, 1.5) })
    when('伸夾子去翻', (w) => { w.got = after(null, w.at, AT_THE_FIRE) })
    then('人沒有離開他的凹槽、沒有整個人趴到火上，剩下的由夾子去', (w) => {
      expect(into(w.got.q, AT_THE_FIRE.top, AT_THE_FIRE.edge!)).toBeLessThan(PRESSED); expect(w.got.lean).toBeLessThanOrEqual(AT_THE_FIRE.lean + 1e-6); expect(w.got.q.up).toBeLessThanOrEqual(AT_THE_FIRE.toes + 1e-6); expect(w.got.q.air).toBe(0)
      expect(w.got.short).toBeGreaterThan(0)
    })
  })
  scenario('跳是一下一下的，不會浮在半空', ({ given, when, then, and }) => {
    given('一樣要離地 0.3 才搆得到的東西，一直在那裡', (w) => { w.to = { ...newReach(), up: REACHING.toes, air: 0.3, airOn: -0.1, airZ: 0.4 } })
    when('伸手四秒', (w) => {
      const e = newReachEase(), out = newReach(); w.up = []; w.lean = []
      for (let i = 0; i < 240; i++) { easeReach(e, w.to, 1 / 60, out); w.up.push(out.up); w.lean.push(out.lz) }
    })
    then('跳得到那麼高，在空中才傾過去', (w) => {
      expect(Math.max(...w.up)).toBeGreaterThan(REACHING.toes + 0.28); expect(Math.max(...w.lean)).toBeGreaterThan(0.38)
      w.up.forEach((u: number, i: number) => { if (u < REACHING.toes + 0.02) expect(w.lean[i]).toBeLessThan(0.05) })
    })
    and('每一下都落地，離地的時間不到一半', (w) => { expect(w.up.filter((u: number) => u > REACHING.toes + 0.02).length).toBeLessThan(120) })
    and(`連跳 ${JUMP.times} 下會停下來喘口氣`, (w) => {
      let longest = 0, n = 0
      for (const u of w.up as number[]) { n = u > REACHING.toes + 0.02 ? 0 : n + 1; longest = Math.max(longest, n) }
      expect(longest / 60).toBeGreaterThan(JUMP.rest * 0.9)
    })
  })
  scenario<{ q: ReturnType<typeof newReach>; left: number; head: { x: number; y: number; z: number } }>('湯鍋的鍋緣跟他額頭一樣高：攪湯時踮腳，頭不會伸到鍋子上面', ({ given, when, then, and }) => {
    given('一手扶著鍋緣，一手拿著勺子在靠近自己的鍋緣上', (w) => { w.q = newReach(); w.head = { x: 0, y: 0, z: 0 } })
    when('照規則算身體怎麼過去', (w) => {
      const s = [{ x: -0.21, y: 0.475, z: 0 }, { x: 0.21, y: 0.475, z: 0 }], hands = [{ x: -0.18, y: 0.97, z: 0.28 }, { x: 0, y: 1.03, z: 0.34 }]
      w.left = reachFor(s, hands, UPRIGHT, 1, AT_THE_POT, w.q)
      movedBy(w.q, UPRIGHT, 1, 0, 0.5, 0, w.head)
    })
    then('兩隻手到鍋緣下面、勺柄低一點的地方', (w) => { expect(w.left).toBeLessThan(0.24) })
    and('踮著腳，身子沒有拉長，幾乎不往前彎', (w) => { expect(w.q.tall).toBe(0); expect(w.q.up).toBeGreaterThan(0.05); expect(w.q.up).toBeLessThan(0.11); expect(w.q.lz).toBeLessThan(0.15) })
    and('在鍋緣的高度，臉還在鍋緣外面', (w) => { expect(w.head.z + Math.sqrt(0.27 ** 2 - (w.head.y + 0.29 - 0.957) ** 2)).toBeLessThan(0.34) })
  })

  scenario('人已經走開，手還留在原來的檯子那裡：手回到身邊', ({ given, when, then, and }) => {
    given('一個人走開了，他的手還擺在很遠的砧板上', (w) => {
      const root = new THREE.Group(), body = new THREE.Group(); root.add(body)
      const hands = [-1, 1].map(() => { const h = new THREE.Group(); body.add(h); return h })
      const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.userData.arm = { T: [0.21 * s, 0.475, 0], Wh: [0.31 * s, 0.322, 0.05], rest: [0.31 * s, 0.3, 0.05] }; body.add(a); return a })
      w.hands = hands; w.body = body; w.reach = newFigureReach(body, hands, arms)
    })
    when('一秒過去', (w) => {
      w.lean = 0
      for (let i = 0; i < 60; i++) { undoReach(w.reach); w.hands[0].position.set(-0.2, 0.6, LOST * 2); w.hands[1].position.set(0.2, 0.6, LOST * 2); applyReach(w.reach, 1 / 60, AT_WORK); w.lean = Math.max(w.lean, w.body.rotation.x, w.body.position.length()) }
    })
    then('兩手在身邊', (w) => { expect(w.hands[0].position.distanceTo(new THREE.Vector3(-0.31, 0.3, 0.05))).toBeLessThan(0.01); expect(w.hands[1].position.distanceTo(new THREE.Vector3(0.31, 0.3, 0.05))).toBeLessThan(0.01) })
    and('身子沒有追過去', (w) => { expect(w.lean).toBeLessThan(1e-6) })
  })
  scenario('搆不到的手收回來，停在一條手臂長裡，不會貼到自己的額頭上', ({ given, when, then, and }) => {
    given('一個人，手要去的地方在頭的另一邊、在背後、在頭上', (w) => {
      const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head); head.position.y = 0.63
      const hands = [-1, 1].map(() => { const h = new THREE.Group(); body.add(h); return h })
      const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.userData.arm = { T: [0.21 * s, 0.475, 0], Wh: [0.31 * s, 0.322, 0.05], rest: [0.31 * s, 0.322, 0.05] }; body.add(a); return a })
      const reach = newFigureReach(body, hands, arms, [], [head]); w.far = []; w.in = []
      w.at = (x: number, y: number, z: number) => {
        undoReach(reach); hands[0].position.set(-0.31, 0.322, 0.05); hands[1].position.set(x, y, z)
        for (let i = 0; i < 60; i++) { undoReach(reach); applyReach(reach, 1 / 60, POSED) }
        w.far.push(hands[1].position.distanceTo(new THREE.Vector3(0.21, 0.475, 0))); w.in.push(hands[1].position.distanceTo(new THREE.Vector3(0, 0.79, 0.015)))
      }
    })
    when('試過一圈（不在他自己頭上的）', (w) => { for (const x of [-0.8, -0.6, 0.1]) for (const y of [0.8, 1.0, 1.35]) for (const z of [-0.6, 0.65, 1]) w.at(x, y, z) })
    then('每一次都在一條手臂長裡', (w) => { expect(Math.max(...w.far)).toBeLessThanOrEqual(SHORT_ARM.ahead + 0.03) })
    and('也沒有埋進頭裡', (w) => { expect(Math.min(...w.in)).toBeGreaterThan(0.25) })
  })
  scenario('杯子在自己嘴邊、手扶著帽子：手跟著頭留在那裡，不會被推開；搆不太到就把頭低下來一點', ({ given, when, then }) => {
    given('一個人，另一隻手在忙，這隻手把杯子送到嘴邊、或扶著帽緣', (w) => {
      const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head); head.position.y = 0.63
      const hands = [-1, 1].map(() => { const h = new THREE.Group(); body.add(h); return h })
      const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.userData.arm = { T: [0.21 * s, 0.475, 0], Wh: [0.31 * s, 0.322, 0.05], rest: [0.31 * s, 0.322, 0.05] }; body.add(a); return a })
      const reach = newFigureReach(body, hands, arms, [], [head]); w.off = []; w.low = []
      w.at = (l: P, r: P) => {
        for (let i = 0; i < 60; i++) { undoReach(reach); hands[0].position.set(l.x, l.y, l.z); hands[1].position.set(r.x, r.y, r.z); applyReach(reach, 1 / 60, POSED) }
        w.off.push(hands[1].position.clone().sub(head.position).distanceTo(new THREE.Vector3(r.x, r.y - 0.63, r.z))); w.low.push(0.63 - head.position.y)
      }
    })
    when('擺好一秒', (w) => { for (const l of [p(-0.31, 0.322, 0.05), p(-0.2, 0.5, 0.8)]) { w.at(l, p(0.06, 0.68, 0.33)); w.at(l, p(0.3, 0.9, 0.08)) } })
    then('手都還在嘴邊、帽緣上，頭最多低十分之一個身高', (w) => { expect(Math.max(...w.off)).toBeLessThan(0.06); expect(Math.max(...w.low)).toBeGreaterThan(0.02); expect(Math.max(...w.low)).toBeLessThan(0.11) })
  })
  scenario('手跟手上的東西留在原位，是身體過去；真的太遠，手停在一條手臂長，下一幀都還原', ({ given, when, then, and }) => {
    given('一個人，兩手和手上的托盤', (w) => {
      const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tray = new THREE.Group()
      root.position.set(3, 0.4, -2); root.rotation.y = 1.1; root.scale.setScalar(1.7)
      root.add(body); body.add(head, tray); body.rotation.x = 0.1; head.position.y = 0.6
      tray.matrixAutoUpdate = false
      const hands = [-1, 1].map(() => { const h = new THREE.Group(); body.add(h); return h })
      const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.userData.arm = { T: [0.21 * s, 0.475, 0], Wh: [0.31 * s, 0.322, 0.05], rest: [0.31 * s, 0.3, 0.05] }; body.add(a); return a })
      const at = (o: THREE.Object3D) => { o.matrixWorldNeedsUpdate = true; o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld) }
      const reach = newFigureReach(body, hands, arms, [[() => tray, 2]], [head])
      w.play = (l: number[], r: number[]) => {
        let moved = 0, held = 0, off = 0, back = 0
        const was = body.matrix.clone().compose(body.position, body.quaternion, body.scale)
        for (let i = 0; i < 120; i++) {
          undoReach(reach)
          back = Math.max(back, ...body.matrix.clone().compose(body.position, body.quaternion, body.scale).elements.map((v, k) => Math.abs(v - was.elements[k])))
          hands[0].position.fromArray(l); hands[1].position.fromArray(r); tray.matrix.makeTranslation(0, 0.4, 0.4)
          const [a, b, t] = [at(hands[0]), at(hands[1]), at(tray)]
          applyReach(reach, 1 / 60, WORKING)
          moved = Math.max(at(hands[0]).distanceTo(a), at(hands[1]).distanceTo(b)) / 1.7; held = at(tray).distanceTo(t) / 1.7
          body.updateWorldMatrix(true, false)
          off = Math.max(...hands.map((h, k) => at(h).distanceTo(new THREE.Vector3(...(arms[k].userData.arm.T as [number, number, number])).applyMatrix4(body.matrixWorld)) / 1.7))
        }
        undoReach(reach)
        return { moved, held, off, back }
      }
    })
    when('一次剛好搆得到，一次遠得離譜', (w) => { w.near = w.play([-0.2, 0.12, 0.4], [0.2, 0.12, 0.4]); w.wild = w.play([-0.2, 0.6, 1.4], [0.2, 0.6, 1.4]) })
    then('搆得到的：手和托盤都沒有離開原位', (w) => { expect(w.near.moved).toBeLessThan(0.01); expect(w.near.held).toBeLessThan(0.004) })
    and('離譜的：手停在一條手臂長，托盤跟著手回來', (w) => { expect(w.wild.off).toBeLessThan(SHORT_ARM.ahead + 0.06); expect(w.wild.held).toBeGreaterThan(0.3) })
    and('身體自己的姿勢每一幀都還原', (w) => { expect(Math.max(w.near.back, w.wild.back)).toBeLessThan(1e-9) })
  })

  scenario<{ way: number[]; bar: number; sink: number; at: { go: number; hand: number } }>('把菜放在砧板上就走開：手不留在背後的砧板上，垂回身邊', ({ given, when, then, and }) => {
    given('一個人站在砧板前面，然後往反方向走開', (w) => { w.way = [0.3, 0.6, 0.9, 1.0, 1.2, 1.5] })
    when('手離砧板越來越遠', (w) => {
      w.bar = letGo(0.35, 1.0); w.sink = letGo(0.1, 0.9)
      const body = new THREE.Group(), stand = new THREE.Group().add(body), hands = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()]
      arms.forEach((a, i) => { const hang = [i ? 0.23 : -0.23, 0.29, 0.06]; a.userData.arm = { T: [i ? 0.21 : -0.21, 0.475, 0], Wh: hang, rest: hang }; hands[i].position.fromArray(hang); body.add(a, hands[i]) })
      hands[0].position.set(0.5, 0.65, -1.1)
      const reach = newFigureReach(body, hands, arms)
      for (let i = 0; i < 90; i++) { undoReach(reach); applyReach(reach, 1 / 60, AT_WORK) }
      stand.updateWorldMatrix(false, true)
      w.at = { go: Math.hypot(reach.now.lx, reach.now.lz), hand: hands[0].position.distanceTo(new THREE.Vector3(-0.23, 0.29, 0.06)) }
    })
    then('一步以內還搆得到，不放手；走遠了就放手，一路慢慢放，不是一下子跳回來', (w) => {
      const l = w.way.map((d) => letGo(0, -d))
      expect(l[0]).toBe(0); expect(l[1]).toBe(0); expect(l[3]).toBeGreaterThan(0.2); expect(l[3]).toBeLessThan(0.95); expect(l[4]).toBe(1); expect(l[5]).toBe(1)
    })
    and('正前方吧台另一邊的盤子、水槽裡的碗，還是探身去拿', (w) => { expect(w.bar).toBe(0); expect(w.sink).toBe(0) })
    and('身體不再往背後倒，手垂在身邊', (w) => { expect(w.at.go).toBeLessThan(0.05); expect(w.at.hand).toBeLessThan(0.02) })
  })

  scenario<{ who: Record<string, { hand: P; right: boolean; face: number }>; got: Record<string, ReturnType<typeof after>> }>('開拉門：手扶在門框上，人沿著門跨過去，頭跟帽簷不會穿進門裡', ({ given, when, then, and }) => {
    given('大人、小孩站在門前，門就在手前面一個手掌', (w) => {
      // （手的位置照實測：門關著、拉到一半；門面在手前面 0.15（小孩的比例是 0.24））
      w.who = { 大人剛扶上門: { hand: p(0.4, 0.78, 0.45), right: false, face: 0.6 }, 大人把門拉開: { hand: p(0.68, 0.78, 0.45), right: false, face: 0.6 }, 小孩剛扶上門: { hand: p(0.42, 0.78, 0.6), right: false, face: 0.84 }, 大人從裡面開: { hand: p(-0.31, 0.78, 0.35), right: true, face: 0.5 } }
    })
    when('伸手去扶門', (w) => { w.got = Object.fromEntries(Object.entries(w.who).map(([k, { hand, right }]) => [k, after(right ? hand : null, right ? null : hand, AT_THE_DOOR)])) })
    then('手扶得到門', (w) => { for (const [k, r] of Object.entries(w.got)) expect(r.short, k).toBeLessThan(0.05) })
    and('人不往門裡倒，頭離門還有空隙', (w) => { for (const [k, r] of Object.entries(w.got)) { expect(r.q.lz, k).toBe(0); expect(r.q.on + 0.28, k).toBeLessThan(w.who[k].face); expect(r.q.on + 0.42, k).toBeLessThan(w.who[k].face + 0.005) } })
    and('門拉開的時候，人跟著往旁邊跨', (w) => { expect(w.got['大人把門拉開'].q.by).toBeGreaterThan(w.got['大人剛扶上門'].q.by) })
  })

  scenario<{ hang: P[]; got: ReturnType<typeof after> }>('外套掛上牆上的鉤子：站直踮腳舉高，不跳，不彎過去撞牆', ({ given, when, then, and }) => {
    given('兩手把外套舉到牆上的鉤子，比頭還高', (w) => { w.hang = [p(-0.04, 1.08, 0.34), p(0.04, 1.08, 0.34)] })
    when('照手的位置算身體', (w) => { w.got = after(w.hang[0], w.hang[1], AT_A_FRONT) })
    then('腳踮起來', (w) => { expect(w.got.q.up).toBeGreaterThan(0.05) })
    and('身體站直，臉沒有穿過舉在前面的外套', (w) => { expect(w.got.q.lz).toBe(0); expect(w.got.q.on).toBeLessThan(0.06) })
    and('沒有跳，身子也沒有拉長', (w) => { expect(w.got.q.air).toBe(0); expect(w.got.q.tall).toBe(0) })
  })

  scenario<{ rows: Record<string, P>; got: Record<string, ReturnType<typeof after>> }>('開鞋櫃的門：站近、踮腳，不跳，頭不會埋進鞋櫃', ({ given, when, then, and }) => {
    given('鞋櫃裡低的、中間的、高的一格，把手在前面', (w) => { w.rows = { 低的: p(0, 0.28, 0.3), 中間的: p(0, 0.82, 0.68), 高的: p(0, 1.08, 0.72) } })
    when('伸手去拉把手', (w) => { w.got = Object.fromEntries(Object.entries(w.rows).map(([k, h]) => [k, after(h, null, AT_A_FRONT)])) })
    then('低的、中間的拉得到，高的一格也沒有跳', (w) => { expect(w.got['低的'].short).toBeLessThan(0.05); expect(w.got['中間的'].short).toBeLessThan(NEAR_ENOUGH); expect(w.got['高的'].q.air).toBe(0) })
    and('頭都在櫃門外面', (w) => { for (const [k, r] of Object.entries(w.got)) { expect(r.q.lz, k).toBe(0); expect(r.q.on + 0.27, k).toBeLessThan(w.rows[k].z) } })
  })

  scenario('從飲料櫃拿瓶子：瓶子先從架上出來，再到拿它的那隻手裡，不會從櫃子旁邊穿出去', ({ given, when, then, and }) => {
    given('右手拉著門，左手伸進去拿架子上的瓶子，瓶子比手臂遠一點', (w) => {
      const body = new THREE.Group(), stand = new THREE.Group().add(body), hands = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()], bottle = new THREE.Group(), head = new THREE.Group()
      head.position.set(0, 0.63, 0); body.add(head)
      arms.forEach((a, i) => { const hang = [i ? 0.23 : -0.23, 0.29, 0.06]; a.userData.arm = { T: [i ? 0.21 : -0.21, 0.475, 0], Wh: hang, rest: hang }; body.add(a, hands[i]) })
      hands[0].position.set(-0.5, 0.62, 0.2); hands[1].position.set(-0.1, 0.72, 0.72); hands[0].add(bottle)
      Object.assign(w, { body, stand, hands, bottle, head, reach: newFigureReach(body, hands, arms, [], [head]), rest: new THREE.Vector3(0, 0.02, 0.03), shelf: new THREE.Vector3(-0.1, 0.72, 0.72) })
    })
    when('手搆到一條手臂長，抓住瓶子，再把它拿出來', (w) => {
      const at = (o: THREE.Object3D) => { w.stand.updateWorldMatrix(false, true); return o.getWorldPosition(new THREE.Vector3()) }
      for (let i = 0; i < 90; i++) { undoReach(w.reach); applyReach(w.reach, 1 / 60, FETCHING) }
      w.body.updateMatrix()
      const facing = (o: THREE.Object3D) => { w.stand.updateWorldMatrix(false, true); const f = o.getWorldDirection(new THREE.Vector3()); return Math.abs(Math.atan2(f.x, f.z)) }
      w.turned = facing(w.body); w.looks = facing(w.head)
      const lag = w.shelf.clone().applyMatrix4(w.body.matrix.clone().invert()).sub(w.hands[1].position)
      holdTaken(w.bottle, w.hands[0], w.hands[1], 0, w.rest, lag); w.first = at(w.bottle)
      holdTaken(w.bottle, w.hands[0], w.hands[1], 0, w.rest, lag.clone().setScalar(0)); w.then = at(w.bottle); w.hand = at(w.hands[1]); w.other = at(w.hands[0])
      holdTaken(w.bottle, w.hands[0], w.hands[1], 1, w.rest, lag.setScalar(0)); w.last = at(w.bottle)
    })
    then('一開始瓶子還在架上原來的位置，手離它不到兩成身高', (w) => { expect(w.first.distanceTo(w.shelf)).toBeLessThan(0.06); expect(w.hand.distanceTo(w.shelf)).toBeGreaterThan(0.05); expect(w.hand.distanceTo(w.shelf)).toBeLessThan(0.21) })
    and('肩膀側著伸進去，臉還是朝著瓶子：帽簷不會跟著轉到櫃子外面', (w) => { expect(w.turned).toBeGreaterThan(0.3); expect(w.looks).toBeLessThan(0.02) })
    and('接著在左手裡，換手以後在右手裡', (w) => { expect(w.then.distanceTo(w.hand)).toBeLessThan(0.06); expect(w.last.distanceTo(w.other)).toBeLessThan(0.06) })
  })

  scenario<{ d: number; up: number; most: number }>('杯子送到嘴邊、比手臂遠一點點：頭低下來就杯子，手臂不拉長', ({ given, when, then, and }) => {
    given('手扶著杯子在嘴邊，離肩膀比一條手臂多一點', (w) => { w.most = SHORT_ARM.most * 1.22; w.up = 0.24; w.d = Math.hypot(0.14, 0.24, 0.31 * 0.75) })
    when('照規則算頭要低多少', () => {})
    then('低一點點，剛好讓手回到一條手臂長', (w) => {
      const down = headDown(w.d, w.up, w.most), flat = Math.sqrt(w.d ** 2 - w.up ** 2)
      expect(down).toBeGreaterThan(0); expect(down).toBeLessThan(0.06); expect(Math.hypot(flat, w.up - down)).toBeCloseTo(w.most, 4)
    })
    and('本來就搆得到的不低頭；杯底朝天那一下也不會把頭縮進身體裡', (w) => { expect(headDown(w.most - 0.01, 0.2, w.most)).toBe(0); expect(headDown(0.5, 0.4, w.most)).toBeLessThanOrEqual(0.1) })
  })

  scenario<{ gone: string[]; back: number }>('坐在二樓矮桌邊伸手拿杯子，再收回嘴邊：人一直都在，不會連手一起不見', ({ given, when, then, and }) => {
    given('坐在矮桌邊、站著、躺著，還有店裡吧台、檯前、火前的每一種站位', () => {})
    when('手伸到桌子那一頭，再收回嘴邊，身子跟著過去、回來；中間店裡停住一下', (w) => {
      w.gone = []; w.back = 0
      const rooms: [string, Room][] = [['矮桌邊', homeRoom('sit', true)], ['坐著', homeRoom('sit', false)], ['在家站著', homeRoom('stand', false)], ['躺著', homeRoom('belly', false)], ['吧台客人', overEdge(0.4, 0.3)], ['檯前', AT_WORK], ['火前', AT_THE_FIRE], ['端著', CARRYING], ['搬著', LIFTING], ['吧台邊', BY_THE_BAR]]
      for (const [name, room] of rooms) {
        const body = new THREE.Group(), stand = new THREE.Group().add(body), hands = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()], head = new THREE.Group()
        head.position.set(0, 0.63, 0); body.add(head)
        arms.forEach((a, i) => { const hang = [i ? 0.23 : -0.23, 0.29, 0.06]; a.userData.arm = { T: [i ? 0.21 : -0.21, 0.475, 0], Wh: hang, rest: hang }; body.add(a, hands[i]) })
        const reach = newFigureReach(body, hands, arms, [], [head])
        for (let i = 0; i < 180; i++) {
          undoReach(reach)
          hands[0].position.set(-0.23, 0.29, 0.06); hands[1].position.set(i < 60 ? 0.2 : 0.08, i < 60 ? 0.42 : 0.66, i < 60 ? 0.72 : 0.3)
          applyReach(reach, i === 40 || i === 75 ? 0 : 1 / 60, room)
          stand.updateWorldMatrix(false, true)
          if ([body, head, ...hands].some((o) => o.matrixWorld.elements.some((x) => !Number.isFinite(x)))) { w.gone.push(`${name} 第 ${i} 格`); break }
        }
        if (name === '矮桌邊') w.back = Math.max(Math.abs(reach.now.lx), Math.abs(reach.now.lz), Math.abs(reach.now.on), Math.abs(reach.now.tall))
      }
    })
    then('每一格身體、頭、兩隻手都有位置', (w) => { expect(w.gone).toEqual([]) })
    and('矮桌邊的人收手以後坐回原來的樣子', (w) => { expect(w.back).toBeLessThan(0.06) })
  })
})
