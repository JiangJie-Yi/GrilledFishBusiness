import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DOOR_IN, doorFree, newPassing, PASS, passStep, straightOn, type FloorAt, type WayAt } from '@/game/staff/passBy'

/** one walked along +z from the origin for `len` metres at 2 m/s, sixty frames a second, among people (each x, z, vx, vz, walking on as they go):
 * how near the nearest of them came, how long it took, how far to the side they went (+x is their right), where they ended */
function walk(people: number[][], { len = 5, floor = null as FloorAt | null, most = 20, from = {} as Partial<ReturnType<typeof newPassing>> } = {}) {
  const p = { ...newPassing(), ...from }, dt = 1 / 60, flat = people.flat(), about: number[] = []
  let d = 0, t = 0, near = Infinity, side = 0, slowest = 1, leap = 0, was = [0, 0], stops = 0, going = true
  while ((d < len || Math.hypot(p.x, p.z) > 0.02) && t < most) {
    const way: WayAt = (s, out) => { out[0] = 0; out[1] = Math.min(len, d + s); out[2] = 0; out[3] = 1 }
    about.length = 0
    for (let j = 0; j < flat.length; j += 4) straightOn(flat[j], flat[j + 1], flat[j + 2], flat[j + 3], about)
    const k = passStep(p, way, len - d, 2, about, floor, dt)
    d = Math.min(len, d + 2 * k * dt)
    t += dt
    slowest = Math.min(slowest, k)
    if (going && k < 0.1) { stops++; going = false } else if (k > 0.3) going = true
    const x = p.x, z = d + p.z
    leap = Math.max(leap, Math.hypot(x - was[0], z - was[1]))
    was = [x, z]
    if (Math.abs(x) > Math.abs(side)) side = x
    for (let j = 0; j < flat.length; j += 4) { flat[j] += flat[j + 2] * dt; flat[j + 1] += flat[j + 3] * dt; near = Math.min(near, Math.hypot(flat[j] - x, flat[j + 1] - z)) }
  }
  return { near, t, side, slowest, stops, leap, end: was, done: t < most }
}
const ALONE = 5 / 2

feature('員工上下班走過店裡的人身邊，不穿過他們（第 1393 項）', () => {
  scenario('路上沒有人：照自己的速度走在路線上', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('店裡的人都離他很遠', () => { r = walk([[4, 2, 0, 0], [-5, 3, 0, 1]]) })
    then('不慢下來', () => { expect(r.t).toBeLessThan(ALONE + 0.05) })
    and('不離開路線', () => { expect(r.side).toBe(0) })
  })
  scenario('有人站在路上、旁邊有空位：不停下，從旁邊繞過去', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('前面兩公尺半站著一個人', () => { r = walk([[0.05, 2.5, 0, 0]]) })
    then('身體不碰到他', () => { expect(r.near).toBeGreaterThan(0.55) })
    and('沒有停下來等', () => { expect(r.slowest).toBeGreaterThan(0.5); expect(r.t).toBeLessThan(ALONE + 0.6) })
    and('走到自己的位置上，不歪在旁邊', () => { expect(Math.hypot(r.end[0], r.end[1] - 5)).toBeLessThan(0.03) })
    and('每一格都是走過去的，沒有一步跨出去', () => { expect(r.leap).toBeLessThan(0.05) })
  })
  scenario('只有一邊有空位：往有空位的那一邊繞', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('前面站著一個人，左邊（-x）是櫃子', () => { r = walk([[0, 2.5, 0, 0]], { floor: (x) => x > -0.1 }) })
    then('從右邊繞', () => { expect(r.side).toBeGreaterThan(0.4) })
    and('身體不碰到他', () => { expect(r.near).toBeGreaterThan(0.5) })
  })
  scenario('兩邊都沒有空位、那個人過一會兒走開：等他走開再過去', ({ given, when, then, and }) => {
    const p = newPassing(), dt = 1 / 60
    let d = 0, t = 0, near = Infinity
    given('窄走道上有人站著 2 秒，然後往前走開', () => {})
    when('員工走過來', () => {
      let z = 2.5
      while (d < 5 && t < 20) {
        const v = t > 2 ? 2.2 : 0
        const way: WayAt = (s, out) => { out[0] = 0; out[1] = d + s; out[2] = 0; out[3] = 1 }
        const about: number[] = []
        straightOn(0, z, 0, v, about)
        d += 2 * passStep(p, way, 5 - d, 2, about, (x) => Math.abs(x) < 0.05, dt) * dt
        z += v * dt; t += dt
        near = Math.min(near, z - d)
      }
    })
    then('沒有走進他身體裡', () => { expect(near).toBeGreaterThan(0.45) })
    and('他走開以後馬上跟著過去', () => { expect(t).toBeLessThan(6) })
  })
  scenario('兩邊都沒有空位、那個人一直不走：等一陣子後還是過得去，不會卡死', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('窄走道上有人一直站著', () => { r = walk([[0, 2.5, 0, 0]], { floor: (x) => Math.abs(x) < 0.05 }) })
    then('有停下來等', () => { expect(r.slowest).toBeLessThan(0.1) })
    and('最後走得到', () => { expect(r.done).toBe(true); expect(r.t).toBeLessThan(14) })
  })
  scenario('有人迎面走來：往旁邊讓開，兩個人錯身而過', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('一個人從正前方走過來', () => { r = walk([[0.05, 4.5, 0, -1.8]]) })
    then('身體不碰到', () => { expect(r.near).toBeGreaterThan(0.55) })
    and('不用停很久', () => { expect(r.t).toBeLessThan(ALONE + 1) })
  })
  scenario('已經讓到旁邊等人過：他真的走過去了才走回路線，不搶在他面前走回去', ({ given, when, then, and }) => {
    let r: ReturnType<typeof walk>
    given('員工站在路線旁 0.6 公尺的空位等了一會兒，往前走的那一邊沒有空位（窄走道）', () => {})
    when('對面的人沿著路線走到他前面 0.7 公尺', () => {
      r = walk([[0, 0.7, 0, -1.6]], { floor: (x, z) => Math.abs(x) < 0.05 || (z < 0.1 && x > 0), from: { k: 0, wantK: 0, side: -0.6, x: 0.6, waited: 0.7 } })
    })
    then('兩個人隔著他讓開的距離錯身', () => { expect(r.near).toBeGreaterThan(0.5) })
    and('他過去以後馬上接著走', () => { expect(r.t).toBeLessThan(ALONE + 0.8) })
  })
  scenario('對方走到轉角會轉過來：照他接下來要走的路讓開，不當他會直走過去', ({ given, when, then }) => {
    // (his way: from the left (+x) along z = 3 to the corner at x = 0, then down it toward the one walking (-z): 2 m/s)
    const at = (s: number) => (s < 2.4 ? [2.4 - s, 3] : [0, 3 - (s - 2.4)])
    let near = Infinity
    given('一個客人沿著橫的走道走來，到轉角會轉進員工正在走的這條走道', () => {})
    when('員工往轉角走去', () => {
      const p = newPassing(), dt = 1 / 60
      let d = 0, s = 0
      for (let t = 0; t < 8 && d < 5; t += dt) {
        const way: WayAt = (o, out) => { out[0] = 0; out[1] = Math.min(5, d + o); out[2] = 0; out[3] = 1 }, about = [1]
        for (let i = 0; i <= PASS.goes; i++) about.push(...at(s + (2 * PASS.ahead * i) / PASS.goes))
        d = Math.min(5, d + 2 * passStep(p, way, 5 - d, 2, about, null, dt) * dt)
        s += 2 * dt
        const [x, z] = at(s)
        near = Math.min(near, Math.hypot(x - p.x, z - d - p.z))
      }
    })
    then('身體不碰到', () => { expect(near).toBeGreaterThan(0.5) })
  })
  scenario('有人從面前橫過：慢下來或繞開，不撞上', ({ when, then }) => {
    let r: ReturnType<typeof walk>
    when('一個人從右前方往左走，正好走到他面前', () => { r = walk([[1.8, 2.2, -1.8, 0]]) })
    then('身體不碰到', () => { expect(r.near).toBeGreaterThan(0.5) })
  })
  scenario('前面有人同方向走得比較慢：不撞上他的背', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('前面一公尺有人用一半的速度往同方向走', () => { r = walk([[0, 1.1, 0, 1]], { floor: (x) => Math.abs(x) < 0.05 }) })
    then('身體不碰到', () => { expect(r.near).toBeGreaterThan(0.5) })
    and('放慢跟著走，不是走走停停', () => { expect(r.stops).toBeLessThanOrEqual(1) })
  })
  scenario('吧台前坐著的客人離走道夠遠，走過去不用繞', ({ when, then }) => {
    let r: ReturnType<typeof walk>
    when('一排客人坐在路線旁邊 0.98 公尺（吧台的高腳椅離走道的距離）', () => { r = walk([[0.98, 1, 0, 0], [0.98, 2, 0, 0], [0.98, 3, 0, 0]]) })
    then('照走，不離開路線', () => { expect(r.side).toBe(0); expect(r.t).toBeLessThan(ALONE + 0.05) })
  })
  scenario('看的人數與要算的步數有上限', ({ then }) => {
    then('一次看的時間不超過兩秒', () => { expect(PASS.ahead).toBeLessThanOrEqual(2) })
  })
})

feature('員工從大門進來，不跟客人擠在門口（第 1393 項）', () => {
  scenario('門口沒有人：直接進來', ({ then, and }) => {
    then('輪到他就進門', () => { expect(doorFree([], Infinity, 0)).toBe(true) })
    and('離門口還遠的客人不用等', () => { expect(doorFree([6.8, 2.64], Infinity, 0)).toBe(true) })
  })
  scenario('客人正走到門口：在門外等（還看不見），客人過去了才進來', ({ then, and }) => {
    then('客人離門口三公尺、正走過來：等', () => { expect(doorFree([3, 2.64], Infinity, 0)).toBe(false) })
    and('客人站在門口拉門：等', () => { expect(doorFree([0.4, 0], Infinity, 0)).toBe(false) })
    and('客人過了門口（路線上已經沒有門）：進來', () => { expect(doorFree([], Infinity, 1.5)).toBe(true) })
  })
  scenario('前一位員工剛進門：隔一步才跟著進來', ({ then, and }) => {
    then('前一位還在門口：等', () => { expect(doorFree([], 0.5, 0)).toBe(false) })
    and('等再久也不跟他疊在一起', () => { expect(doorFree([], 0.5, DOOR_IN.most + 5)).toBe(false) })
    and('前一位走開一步了：進來', () => { expect(doorFree([], DOOR_IN.on + 0.1, 0)).toBe(true) })
  })
  scenario('客人一個接一個進來：不會一直等在門外', ({ then }) => {
    then('等滿最長的時間就進來', () => { expect(doorFree([1, 2.64, 4, 2.64], Infinity, DOOR_IN.most)).toBe(true) })
  })
  // (item 1999: the owner out for a stack of what's by the front door, 0.01 from a server come in to work in the doorway: nobody waited for him in it)
  scenario('有人抱著貨、或送貨員正要過門口：等他過去，比等客人久一點', ({ then, and }) => {
    then('平常等滿的時間到了還是不進來', () => { expect(doorFree([2, 5], Infinity, DOOR_IN.most + 1, 2)).toBe(false) })
    and('他走開了就進來', () => { expect(doorFree([], Infinity, DOOR_IN.most + 1)).toBe(true) })
    and('他在附近，等滿最長的時間就進來；人就在門口時不從他身上穿過去', () => {
      expect(doorFree([2, 5], Infinity, DOOR_IN.boxes, 2)).toBe(true); expect(DOOR_IN.boxes).toBeLessThanOrEqual(15)
      expect(doorFree([0, 5], Infinity, DOOR_IN.boxes, 0)).toBe(false); expect(doorFree([0, 5], Infinity, DOOR_IN.within, 0)).toBe(true)
    })
  })
})
