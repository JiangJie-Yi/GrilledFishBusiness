import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ASIDE_V, BODY, TURN_A, addFolk, crowdFrame, newCrowd, stepAside, type KeepOff, type RoomToward } from '@/game/guests/stepAside'

type At = [number, number]
/** one about the shop: their way, how fast they walk it, when they set off (`unseen`: not there before that); stopped `stopS` seconds `stopAt` along it; keeping their place or
 * their way, whoever comes (`keeps`); moved after the sums, as the bench's customers and the takeaways are (`late`); kept that far off their way before the sums, as the
 * first counter's aisle keeps those by what stands against its wall (`nudge`) */
type One = { way: At[]; v: number; from?: number; unseen?: boolean; until?: number; stopAt?: number; stopS?: number; keeps?: boolean; late?: boolean; nudge?: At; busy?: boolean }
/** how far along their way one is at `t` */
const along = (o: One, t: number) => {
  const raw = Math.max(0, t - (o.from ?? 0)) * o.v, at = o.stopAt ?? Infinity, hold = (o.stopS ?? 0) * o.v, len = o.way.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - o.way[i - 1][0], p[1] - o.way[i - 1][1]) : 0), 0)
  return Math.min(len, raw < at ? raw : raw < at + hold ? at : raw - hold)
}
const place = (way: At[], d: number): At => {
  for (let i = 1, a = d; i < way.length; i++) {
    const [p, q] = [way[i - 1], way[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (a <= l || i === way.length - 1) { const u = l ? Math.min(1, a / l) : 1; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u] }
    a -= l
  }
  return way[0]
}
/** how many times a line of points turns back on itself by over 2 cm (1: out and back once) */
function turnsOf(line: At[]) {
  let n = 0, a = line[0], far = a, fd = 0
  for (const p of line) {
    const d = Math.hypot(p[0] - a[0], p[1] - a[1])
    if (d > fd) { fd = d; far = p } else if (fd > 0.02 && Math.hypot(p[0] - far[0], p[1] - far[1]) > 0.02) { n++; a = far; far = p; fd = Math.hypot(p[0] - a[0], p[1] - a[1]) }
  }
  return n
}
/**
 * All of them for `secs`, each frame `dt` long: how near any two came as they're drawn; for each, how many times their step aside turned, the furthest it was, their quickest
 * step, how often they went aside and straight back from one frame to the next, and their steps aside frame by frame
 */
function walk(ones: One[], { secs = 7, dt = (_n: number) => 1 / 30, room = (() => Infinity) as RoomToward, payer = null as number | null, keep = null as KeepOff | null } = {}) {
  const c = newCrowd(), off: At[][] = ones.map(() => [[0, 0]]), drawn: At[][] = ones.map(() => []), quick = ones.map(() => 0), aim: At[][] = ones.map(() => [])
  let near = Infinity, t = 0, before = dt(0)
  for (let n = 1; t < secs; n++) {
    const step = dt(n)
    t += step
    crowdFrame(c)
    ones.forEach((o, i) => {
      if ((o.unseen && t < (o.from ?? 0)) || t > (o.until ?? Infinity)) return
      const d = along(o, o.late ? t - step : t), [x, z] = place(o.way, d)
      const f = addFolk(c, i, x, z, !o.keeps, o.late ? before : step, { path: o.way.map(([a, b]) => ({ x: a, z: b })), d, back: false, stop: o.stopAt !== undefined && d <= o.stopAt ? o.stopAt : undefined })
      if (o.nudge) { f.ax += o.nudge[0]; f.az += o.nudge[1] }
      f.busy = !!o.busy
    })
    stepAside(c, step, room, keep, payer)
    for (let k = 0; k < c.n; k++) aim[c.list[k].id]?.push([c.list[k].ax, c.list[k].az])
    ones.forEach((o, i) => {
      const a = c.off.get(i), was = off[i].at(-1)!, now: At = [a?.x ?? 0, a?.z ?? 0], [x, z] = place(o.way, along(o, t))
      quick[i] = Math.max(quick[i], Math.hypot(now[0] - was[0], now[1] - was[1]) / step)
      off[i].push(now)
      drawn[i].push([x + now[0], z + now[1]])
    })
    const there = (o: One) => (!o.unseen || t > (o.from ?? 0) + 0.35) && t <= (o.until ?? Infinity)
    for (let i = 0; i < ones.length; i++) for (let j = i + 1; j < ones.length; j++) if (there(ones[i]) && there(ones[j])) near = Math.min(near, Math.hypot(drawn[i].at(-1)![0] - drawn[j].at(-1)![0], drawn[i].at(-1)![1] - drawn[j].at(-1)![1]))
    before = step
  }
  const backs = off.map((L) => L.filter((p, i) => {
    if (i < 2) return false
    const [ux, uz, vx, vz] = [L[i - 1][0] - L[i - 2][0], L[i - 1][1] - L[i - 2][1], p[0] - L[i - 1][0], p[1] - L[i - 1][1]]
    return Math.hypot(ux, uz) > 0.01 && Math.hypot(vx, vz) > 0.01 && ux * vx + uz * vz < 0
  }).length)
  // (where they were to be stepped aside to, turned back by over 5 cm from one frame to the next)
  const swung = aim.map((L) => L.filter((p, i) => {
    if (i < 2) return false
    const [ux, uz, vx, vz] = [L[i - 1][0] - L[i - 2][0], L[i - 1][1] - L[i - 2][1], p[0] - L[i - 1][0], p[1] - L[i - 1][1]]
    return Math.hypot(ux, uz) > 0.05 && Math.hypot(vx, vz) > 0.05 && ux * vx + uz * vz < 0
  }).length)
  return { near, turns: off.map(turnsOf), most: off.map((L) => Math.max(...L.map((p) => Math.hypot(p[0], p[1])))), quick, backs, off, drawn, swung }
}
/** how near two of them came, as they're drawn */
const nearOf = (r: ReturnType<typeof walk>, i: number, j: number) => Math.min(...r.drawn[i].map((p, k) => Math.hypot(p[0] - r.drawn[j][k][0], p[1] - r.drawn[j][k][1])))
/** frames as they come on a busy machine: 16, 33, 50 and 67 ms by turns */
const UNEVEN = (n: number) => [1 / 60, 1 / 30, 1 / 20, 1 / 30, 1 / 15, 1 / 60, 1 / 20][n % 7]

feature('店裡的人讓路：往旁邊讓一次就站住，對方過了再回來（第 1462 項，店主「先修讓路時左右抖」）', () => {
  scenario('走道上兩個人迎面走來：各往旁邊讓一次，過了就回來', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('一前一後幾乎在同一條線上', () => { r = walk([{ way: [[0, 0], [0, 7]], v: 1.3 }, { way: [[0.02, 7], [0.02, 0]], v: 1.2 }]) })
    then('擦身時隔著一個身體寬', () => expect(r.near).toBeGreaterThan(BODY - 0.03))
    and('兩個人都只讓一次、回一次', () => expect(r.turns).toEqual([1, 1]))
    and('各讓一半', () => { expect(r.most[0]).toBeCloseTo(BODY / 2, 1); expect(r.most[1]).toBeCloseTo(BODY / 2, 1) })
    and('每一步都不比走路快', () => expect(Math.max(...r.quick)).toBeLessThan(ASIDE_V + 1e-6))
    and('最後都回到自己的路上', () => { for (const L of r.off) expect(Math.hypot(...L.at(-1)!)).toBe(0) })
  })
  scenario('畫面忽快忽慢，也是讓一次就好（外帶、長凳客人比別人晚一格移動）', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('每一格 16 到 67 毫秒不等，迎面走來的是外帶客人', () => { r = walk([{ way: [[0, 0], [0, 7]], v: 1.3 }, { way: [[0.05, 7], [0.05, 0]], v: 1.3, late: true }], { dt: UNEVEN }) })
    then('沒有一格讓、一格不讓', () => expect(r.backs).toEqual([0, 0]))
    and('兩個人都只讓一次、回一次', () => expect(r.turns).toEqual([1, 1]))
    and('沒有擦到', () => expect(r.near).toBeGreaterThan(BODY - 0.05))
  })
  scenario('路上有人端著盤子不能讓：自己繞過去，一次', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('對方站在路上不動', () => { r = walk([{ way: [[0, 0], [0, 7]], v: 1.3 }, { way: [[0.1, 3.5], [0.1, 3.5]], v: 0, keeps: true }]) })
    then('往空的那一側繞，讓滿一個身體寬', () => { expect(r.near).toBeGreaterThan(BODY - 0.03); expect(Math.min(...r.off[0].map((p) => p[0]))).toBeLessThan(-0.25) })
    and('只讓一次', () => expect(r.turns[0]).toBe(1))
    and('對方一步都沒動', () => expect(r.most[1]).toBe(0))
  })
  scenario('一邊是鞋櫃沒有空間：往另一邊讓', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('迎面的人在左邊（−x）一點，右邊是鞋櫃', () => { r = walk([{ way: [[0, 0], [0, 7]], v: 1.3 }, { way: [[-0.1, 3.5], [-0.1, 3.5]], v: 0, keeps: true }], { room: (_f, x) => (x > 0 ? 0.05 / x : Infinity) }) })
    then('從左邊過', () => expect(Math.min(...r.off[0].map((p) => p[0]))).toBeLessThan(-0.4))
    and('沒有擠進鞋櫃', () => expect(Math.max(...r.off[0].map((p) => p[0]))).toBeLessThan(0.051))
    and('沒有擦到，也只讓一次', () => { expect(r.near).toBeGreaterThan(BODY - 0.05); expect(r.turns[0]).toBe(1) })
  })
  scenario('自己這邊只剩一點空間：對方多讓一點', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('迎面走來，第一個人往旁邊只剩 5 公分', () => { r = walk([{ way: [[0.05, 0], [0.05, 7]], v: 1.3 }, { way: [[0, 7], [0, 0]], v: 1.3 }], { room: (f, x) => (f.id === 0 && x > 0 ? 0.05 / x : Infinity) }) })
    then('一個讓 5 公分，另一個讓剩下的', () => { expect(r.most[0]).toBeLessThan(0.051); expect(r.most[1]).toBeGreaterThan(0.25) })
    and('沒有擦到', () => expect(r.near).toBeGreaterThan(BODY - 0.05))
  })
  scenario('站在隊伍裡，有人從旁邊走過去：讓開站住，等他過了再回來', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('走過去的人離站著的人只有 15 公分', () => { r = walk([{ way: [[0, 3.5], [0, 3.5]], v: 0 }, { way: [[0.15, 0], [0.15, 7]], v: 1.2 }], { dt: UNEVEN }) })
    then('站著的人讓一次、回一次，中間不動', () => {
      expect(r.turns[0]).toBe(1)
      expect(r.backs[0]).toBe(0)
    })
    and('沒有擦到', () => expect(r.near).toBeGreaterThan(BODY - 0.05))
  })
  scenario('站在門口等，有人在身後出現、往門裡走：往旁邊讓開，不會被推著往前走', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('站著的人正好擋在他的路上，身後 7 公分', () => { r = walk([{ way: [[0, 0.88], [0, 0.88]], v: 0 }, { way: [[0, 0.95], [0, -3]], v: 0.8, from: 1, unseen: true, keeps: true }]) })
    then('讓到旁邊', () => expect(Math.max(...r.off[0].map((p) => Math.abs(p[0])))).toBeGreaterThan(0.33))
    and('幾乎沒有往前或往後', () => expect(Math.max(...r.off[0].map((p) => Math.abs(p[1])))).toBeLessThan(0.08))
    and('他完全出現以前就讓開了，過了再回來', () => { expect(r.near).toBeGreaterThan(0.3); expect(r.turns[0]).toBe(1); expect(Math.hypot(...r.off[0].at(-1)!)).toBe(0) })
  })
  scenario('站著等的時候，有人一個接一個從旁邊走過去（排隊等結帳、開店時員工進門）：讓開一次就站住，最後一個過了才回來', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    // (as the game had it: the first customer at the door's outer stop as the shop opened, out and back for each of four staff, 30 to 38 cm, four times in four seconds;
    // those waiting for the till as others went by)
    const by = (k: number): One => ({ way: [[0.1, 2.5], [0.1, -3]], v: 0.8, from: 0.5 + 0.9 * k, until: 6.5 + 0.9 * k, unseen: true, keeps: true })
    when('四個人每隔 0.9 秒從旁邊 10 公分走過去，畫面忽快忽慢', () => { r = walk([{ way: [[0, 0.88], [0, 0.88]], v: 0 }, by(0), by(1), by(2), by(3)], { secs: 9, dt: UNEVEN }) })
    then('只讓一次、回一次，不是每過一個就回來一次（以前來回 7 次）', () => expect(r.turns[0]).toBe(1))
    and('沒有擦到', () => expect(r.near).toBeGreaterThan(BODY - 0.02))
    and('最後一個過了，過一會兒才回到自己的路上', () => expect(Math.hypot(...r.off[0].at(-1)!)).toBe(0))
  })
  scenario('夾在兩個不能讓的人中間、放不下三個人：站在正中間，不左右抖', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('左右各站一個人，中間只有 56 公分', () => {
      r = walk([{ way: [[0, 0], [0, 3.5], [0, 3.5]], v: 1.3 }, { way: [[-0.2, 3.5], [-0.2, 3.5]], v: 0, keeps: true }, { way: [[0.36, 3.5], [0.36, 3.5]], v: 0, keeps: true }], { dt: UNEVEN })
    })
    then('離兩邊差不多遠', () => { const [x] = r.drawn[0].at(-1)!; expect(Math.abs(x - 0.08)).toBeLessThan(0.05) })
    and('站定以後一動也不動', () => { const L = r.off[0].slice(-40); for (const p of L) expect(Math.hypot(p[0] - L[0][0], p[1] - L[0][1])).toBeLessThan(0.003) })
    and('走進來時最多修正一次，不是一格讓、一格不讓', () => expect(r.backs[0]).toBeLessThan(2))
  })
  scenario('為了讓一個人，不會讓進旁邊另一個人身上', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('迎面的人端著盤子走在正中間，右邊 45 公分還有一個人站著', () => {
      r = walk([{ way: [[0, 0], [0, 7]], v: 1.3 }, { way: [[-0.05, 7], [-0.05, 0]], v: 1.2, keeps: true }, { way: [[0.45, 3.65], [0.45, 3.65]], v: 0 }])
    })
    then('三個人都沒有擦到', () => expect(r.near).toBeGreaterThan(0.3))
    and('站著的人也只讓一次', () => expect(r.turns[2]).toBeLessThan(2))
    and('過了都回到原位', () => { for (const L of r.off) expect(Math.hypot(...L.at(-1)!)).toBe(0) })
  })
  scenario('走道裡沒地方並排，排隊的人往前走過站在走道上的人：照現在的前後站好，不會卡在一起', ({ when, then }) => {
    let r: ReturnType<typeof walk>
    when('一個從長凳走出來停在走道上，另一個從他後面排到他前面', () => {
      r = walk([{ way: [[0, 0], [0, 0.45]], v: 1.2, from: 1.2 }, { way: [[0.28, 0], [0, 0.02], [0, 0.2]], v: 1.2 }], { room: (_f, x) => (Math.abs(x) > 0.1 ? 0.05 / Math.abs(x) : Infinity) })
    })
    then('站定以後隔著一個身體寬', () => { const [a, b] = r.drawn.map((L) => L.at(-1)!); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(BODY - 0.03) })
  })
  scenario('擦身以後對方就停在旁邊：只隔著需要的距離，不會一直讓得老遠', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('走進來的人從站著的人旁邊過去，停在他斜前方 30 公分', () => { r = walk([{ way: [[0, 0], [0, 0]], v: 0 }, { way: [[0, 3], [0, 0.1], [0.1, 0.3]], v: 1.2 }]) })
    then('兩個人隔著一個身體寬', () => { const [a, b] = r.drawn.map((L) => L.at(-1)!); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(BODY - 0.03) })
    and('加起來只讓了差的那幾公分（擦身時要讓 38 公分）', () => expect(Math.hypot(...r.off[0].at(-1)!) + Math.hypot(...r.off[1].at(-1)!)).toBeLessThan(0.15))
  })
  scenario('玄關裡一個在穿鞋、另一個進來要在旁邊脫鞋：從一開始就往自己會站的那一側走', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('穿鞋的人貼著鞋櫃，進來的人會停在他左邊 10 公分', () => {
      r = walk([{ way: [[0.024, -0.424], [0.024, -0.424]], v: 0 }, { way: [[0.149, 0.88], [0.149, 0.3], [-0.08, 0], [-0.08, -2.5]], v: 1.3, stopAt: 0.58 + 0.3774 + 0.343, stopS: 1.5 }],
        { room: (f, x) => (x > 0 ? Math.max(0, 0.03 - f.x) / x : Infinity), secs: 6 })
    })
    then('沒有換邊穿過對方', () => expect(r.near).toBeGreaterThan(0.3))
    and('進來的人從左邊過，讓一次', () => { expect(Math.min(...r.off[1].map((p) => p[0]))).toBeLessThan(-0.2); expect(r.turns[1]).toBe(1) })
  })
  scenario('從很窄的門框走進來，遇到站在鞋櫃前的人：挑會走的那一側過去，不把站著的人推開', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('站著的人右邊就是鞋櫃；走過來的人先穿過左右各 4 公分的門框，再從他左邊 10 公分經過', () => {
      r = walk([{ way: [[0.024, -0.424], [0.024, -0.424]], v: 0 }, { way: [[0.149, 0.88], [0.149, 0.3], [-0.08, 0], [-0.08, -2.5]], v: 1.3 }],
        { room: (f, x) => (f.z > 0.25 ? 0.04 / Math.max(0.1, Math.abs(x)) : x > 0 ? Math.max(0, 0.03 - f.x) / x : Infinity), secs: 6 })
    })
    then('站著的人最多挪一點點', () => expect(r.most[0]).toBeLessThan(0.06))
    and('兩個人沒有碰到', () => expect(r.near).toBeGreaterThan(0.3))
    and('走過來的人讓一次', () => expect(r.turns[1]).toBe(1))
  })
  scenario('走在前面的人忽然折回來：後面的人往旁邊讓，不會一路被推回去', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('走道很窄，兩個人一前一後走進來，前面那個走到底折回來', () => {
      r = walk([{ way: [[0, 0], [0, 2.1], [0.02, 0.6]], v: 1.5 }, { way: [[0, -0.6], [0, 1.1]], v: 1.5 }], { room: (f, x) => (f.z > 1.3 ? 0.04 / Math.max(0.1, Math.abs(x)) : Infinity), secs: 5 })
    })
    then('後面的人沒有往回退', () => expect(Math.min(...r.off[1].map((p) => p[1]))).toBeGreaterThan(-0.12))
    and('兩個人沒有碰到', () => expect(r.near).toBeGreaterThan(0.28))
  })
  scenario('讓到一半，對方忽然不見了（走進廁所、被請走）：慢慢停下來再走回來，不會一格往外、下一格就往回', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    const dt = 1 / 60
    when('一個人站著，另一個人迎面走來，讓到一半時對方不見了', () => {
      r = walk([{ way: [[0, 0], [0, 0]], v: 0 }, { way: [[0.05, 3], [0.05, -3]], v: 1.3, until: 1.95 }], { dt: () => dt, secs: 4 })
    })
    then('站著的人確實讓過', () => expect(r.most[0]).toBeGreaterThan(0.05))
    and('沒有一格往外、下一格往回', () => expect(r.backs[0]).toBe(0))
    and('快慢是一點一點變的，連停下來也是：一格最多變 TURN_A 乘那一格的時間', () => {
      const L = r.off[0]
      for (let i = 2; i < L.length; i++) {
        const u = [(L[i - 1][0] - L[i - 2][0]) / dt, (L[i - 1][1] - L[i - 2][1]) / dt], v = [(L[i][0] - L[i - 1][0]) / dt, (L[i][1] - L[i - 1][1]) / dt]
        expect(Math.hypot(v[0] - u[0], v[1] - u[1])).toBeLessThan(TURN_A * dt + 1e-6)
      }
    })
    and('最後回到自己的路上', () => expect(Math.hypot(...r.off[0].at(-1)!)).toBe(0))
  })
  scenario('兩個人站著，畫出來的左右跟路上的左右相反（剛才為別人讓過）：照畫出來的位置退開，不會從對方身上穿回另一邊', ({ given, then, and }) => {
    const c = newCrowd(), dt = 1 / 30, at: number[][] = []
    given('甲的路在 0、乙的路在 0.05，可是甲剛讓到右邊 0.25、乙讓到左邊 0.25', () => {
      c.off.set(1, { x: 0.25, z: 0, vx: 0, vz: 0, moved: 0, f: 0, stay: 0 }); c.off.set(2, { x: -0.25, z: 0, vx: 0, vz: 0, moved: 0, f: 0, stay: 0 })
      for (let n = 0; n < 60; n++) {
        crowdFrame(c)
        addFolk(c, 1, 0, 0, true, dt); addFolk(c, 2, 0.05, 0, true, dt)
        stepAside(c, dt, () => Infinity)
        at.push([c.off.get(1)?.x ?? 0, 0.05 + (c.off.get(2)?.x ?? 0)])
      }
    })
    then('甲一直在乙的右邊', () => { for (const [a, b] of at) expect(a).toBeGreaterThan(b) })
    and('最後隔著一個身體寬', () => expect(at.at(-1)![0] - at.at(-1)![1]).toBeGreaterThan(BODY - 0.02))
  })
  scenario('付款的人手伸在檯面上，不能動：其他人直接退開，不繞到收銀台那一側', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('有人走到付款的人後面 20 公分停下', () => { r = walk([{ way: [[0, 0], [0, 0]], v: 0, keeps: true }, { way: [[2, 0], [0.2, 0]], v: 1.2 }], { payer: 0 }) })
    then('停在一個身體寬以外', () => expect(r.near).toBeGreaterThan(BODY - 0.03))
    and('一直在同一側', () => { for (const [x] of r.drawn[1]) expect(x).toBeGreaterThan(BODY - 0.03) })
  })
  scenario('一個快、一個慢，走同一條窄走道：不會愈讓愈遠', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('走道兩邊都只有 4 公分', () => { r = walk([{ way: [[0, 1], [0, 20]], v: 0.9 }, { way: [[0, 0], [0, 20]], v: 1.4 }], { room: (_f, x) => (Math.abs(x) > 0.1 ? 0.04 / Math.abs(x) : Infinity), secs: 9 }) })
    then('前後錯開，都不超過半個身體多一點', () => { expect(r.most[0]).toBeLessThan(0.26); expect(r.most[1]).toBeLessThan(0.26) })
    and('過了就回到自己的路上', () => { for (const L of r.off) expect(Math.hypot(...L.at(-1)!)).toBe(0) })
    and('每一步都不比走路快，也沒有來回抖', () => { expect(Math.max(...r.quick)).toBeLessThan(ASIDE_V + 1e-6); expect(r.backs).toEqual([0, 0]) })
  })
  scenario('離得夠遠，各走各的', ({ when, then }) => {
    let r: ReturnType<typeof walk>
    when('兩個人隔著半公尺錯身', () => { r = walk([{ way: [[0, 0], [0, 7]], v: 1.3 }, { way: [[0.5, 7], [0.5, 0]], v: 1.3 }]) })
    then('誰都不用讓', () => expect(r.most).toEqual([0, 0]))
  })
  scenario('站在鞋櫃前的人為走過的人讓到另一邊：不被擠進旁邊等著的外帶客人', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    // (the genkan as the sliding door has it: the shoe cupboard 22 cm to the right of the one stood before it, no room that way; the bench at the left of the one going
    // by between them, 12 cm off)
    const room: RoomToward = (f, x) => (f.x > -0.1 && f.z < 0 && f.z > -0.9 && x > 0.3 ? 0 : f.x < -0.05 && f.z > -0.7 && f.z < 0.1 && x < -0.3 ? 0.12 : Infinity)
    when('一位站在鞋櫃前（走道已經把他往外推 17 公分），左前方 58 公分有外帶客人在等，長凳客人從兩人之間走過', () => {
      r = walk([{ way: [[0.02, -0.2], [0.02, -0.2]], v: 0, nudge: [-0.17, 0] }, { way: [[-0.52, 0.02], [-0.52, 0.02]], v: 0, keeps: true }, { way: [[-0.45, -0.8], [-0.08, 0], [0.149, 0.43], [0.149, 1.5]], v: 1.3 }], { secs: 5, room })
    })
    then('站在鞋櫃前的人和外帶客人不疊在一起（以前只隔 17 公分）', () => expect(nearOf(r, 0, 1)).toBeGreaterThan(0.25))
    and('和走過的人也不疊在一起', () => expect(nearOf(r, 0, 2)).toBeGreaterThan(0.25))
  })
  scenario('門內停著的人被兩個不讓的人夾著：照樣站定，不一格讓、一格不讓', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    // (just in from the sliding door: its frame ahead of them, the shoe cupboard's side to the right; up near the leaves they're kept to the doorway's middle)
    const room: RoomToward = (f, x, z) => (f.x > -0.2 && f.z > -0.05 ? Math.min(x > 1e-6 ? Math.max(0, -0.05 - f.x) / x : Infinity, z > 1e-6 ? Math.max(0, 0.1 - f.z) / z : Infinity, x < -1e-6 ? Math.max(0, f.x + 0.44) / -x : Infinity) : Infinity)
    const keep: KeepOff = (w) => { if (w.id !== 0) return; if (w.z + w.az > 0.1) w.az = 0.1 - w.z; if (w.x + w.ax > -0.05) w.ax = -0.05 - w.x; if (w.z + w.az > 0.09 && w.x + w.ax < -0.06) w.ax = -0.06 - w.x }
    when('出門的人停在門內，右後方 17 公分有人走到鞋櫃前站著（不讓），左邊 48 公分有外送員在等（不讓）', () => {
      r = walk([{ way: [[-0.05, 0.05], [-0.05, 0.05]], v: 0 }, { way: [[0, -0.7], [0.02, -0.11]], v: 1.2, keeps: true }, { way: [[-0.53, 0.02], [-0.53, 0.02]], v: 0, keeps: true }], { secs: 3, room, keep })
    })
    then('要讓到哪裡不再一格往左 27 公分、下一格回到路上（以前 90 格裡 79 格）', () => expect(r.swung[0]).toBe(0))
    and('畫出來的位置也沒有一格往左、下一格往右', () => expect(r.backs[0]).toBe(0))
    and('只讓一次', () => expect(r.turns[0]).toBeLessThan(2))
  })
  scenario('在鞋櫃前拿放鞋的人不讓，旁邊等著的人讓他；兩個人同時在相鄰的鞋櫃格前，各讓一半', ({ when, then, and }) => {
    let a: ReturnType<typeof walk>, b: ReturnType<typeof walk>
    // (the cupboard's face 22 cm to the right of where they stand at it)
    const room: RoomToward = (f, x) => (x > 1e-6 ? Math.max(0, 0.24 - BODY / 2 - f.x) / x : Infinity)
    when('一個人在鞋櫃格前，另一個人站在他旁邊 14 公分；又一次，兩個人站在相鄰的兩格前', () => {
      a = walk([{ way: [[0.02, -0.2], [0.02, -0.2]], v: 0, busy: true }, { way: [[0.02, -0.06], [0.02, -0.06]], v: 0 }], { secs: 2, room })
      b = walk([{ way: [[0.02, -0.5], [0.02, -0.5]], v: 0, busy: true }, { way: [[0.02, -0.36], [0.02, -0.36]], v: 0, busy: true }], { secs: 2, room })
    })
    then('拿鞋的人不離開鞋櫃格，旁邊的人讓開一整個身寬', () => { expect(a.most[0]).toBe(0); expect(a.most[1]).toBeCloseTo(BODY - 0.14, 2) })
    and('相鄰兩格前的兩個人各讓一半，最後隔一個身寬', () => {
      expect(b.most[0]).toBeCloseTo((BODY - 0.14) / 2, 2); expect(b.most[1]).toBeCloseTo((BODY - 0.14) / 2, 2)
      const [p, q] = [b.drawn[0].at(-1)!, b.drawn[1].at(-1)!]
      expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThan(BODY - 0.01)
    })
  })
})

feature('鞋櫃旁讓路：平常離鞋櫃整個人的距離；往鞋櫃那邊讓時收手貼近，只算身體（第 1494 項）', () => {
  // (the shoe cupboard's face 0.31 to the right of the one stood in line by it, as the genkan has it: kept 0.37 off it, hands, head and bag; let up to it, their hands
  // drawn in before them, 0.26 (aisle's wallClear, eased as their hands are); the genkan's other side `left` off the line of the one stood there)
  const FACE = 0.31, clearOf = (s = 0) => { const k = Math.min(1, Math.max(0, s)); return 0.37 - 0.11 * k * k * (3 - 2 * k) }
  const roomOf = (left: number, squeezes = true): RoomToward => (f, x, _z, s) => (x > 1e-6 ? Math.max(0, FACE - clearOf(squeezes ? s : 0) - f.x) / x : x < -1e-6 ? Math.max(0, f.x + left) / -x : Infinity)
  const keepOf = (squeezes = true): KeepOff => (w) => { const most = Math.max(FACE - clearOf(squeezes ? w.squeeze : 0), w.x); if (w.x + w.ax > most) w.ax = most - w.x }
  /** one stood in line by it, and one walking by them on its other side, 6 cm off their line */
  const line = (left: number, squeezes = true) => walk([{ way: [[0, 0], [0, 0]], v: 0 }, { way: [[-0.06, -1.6], [-0.06, 1.8]], v: 1.2 }], { secs: 5, room: roomOf(left, squeezes), keep: keepOf(squeezes) })
  const towardIt = (r: ReturnType<typeof walk>) => Math.max(...r.off[0].map((p) => p[0]))
  scenario('另一邊有地方：站在鞋櫃旁的人照以前一樣往鞋櫃讓一點，手收到身前，最多到離櫃門 0.26', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('另一邊有 0.6 的地方', () => { r = line(0.6) })
    then('站著的人往鞋櫃讓，最多讓到離櫃門 0.26', () => { expect(towardIt(r)).toBeGreaterThan(0.02); expect(towardIt(r)).toBeLessThan(FACE - 0.26 + 0.002) })
    and('兩人照樣錯開一個身寬', () => expect(nearOf(r, 0, 1)).toBeGreaterThan(BODY - 0.02))
  })
  scenario('另一邊只剩一點地方：不准貼近會疊在一起，准收手貼近就不疊，過了再退回原處', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>, stiff: ReturnType<typeof walk>
    when('另一邊只有 0.2（例如門口那端有外帶客人在等）；又一次，不准貼近', () => { r = line(0.2); stiff = line(0.2, false) })
    then('不准貼近時兩人疊在一起（中心距離不到 0.22）', () => expect(nearOf(stiff, 0, 1)).toBeLessThan(0.22))
    and('准收手貼近時站著的人往鞋櫃讓到離櫃門 0.26', () => { expect(towardIt(r)).toBeGreaterThan(0.04); expect(towardIt(r)).toBeLessThan(FACE - 0.26 + 0.002) })
    and('兩人不疊在一起', () => expect(nearOf(r, 0, 1)).toBeGreaterThan(0.22))
    and('對方過了，退回自己的位置，也沒有來回抖', () => { expect(Math.hypot(...r.off[0].at(-1)!)).toBeLessThan(0.002); expect(r.backs[0]).toBe(0) })
  })
  // (one walking by on the cupboard's side of one who keeps their place (item 1495: those waiting at the step in their shoes for the till), on the line the genkan's
  // first in line stands on, 0.31 off its face; the one keeping theirs 0.2 off that line toward the till, the genkan's other side `left` off it)
  const by = (left: number, squeezes = true) => walk([{ way: [[-0.2, 0], [-0.2, 0]], v: 0, keeps: true }, { way: [[0, -1.6], [0, 1.8]], v: 1.2 }], { secs: 5, room: roomOf(left, squeezes), keep: keepOf(squeezes) })
  const towardBy = (r: ReturnType<typeof walk>) => Math.max(...r.off[1].map((p) => p[0]))
  scenario('旁邊站著的人不讓（像穿好鞋在台階等收銀台的人，第 1495 項），另一邊有地方：經過的人從另一邊繞過去，不往鞋櫃那邊擠', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>
    when('不讓的人站在靠收銀台那側、離經過的人的路 0.2，再過去還有 0.4 的地方', () => { r = by(0.6) })
    then('站著的人一動也不動', () => expect(r.most[0]).toBeLessThan(0.002))
    and('經過的人一步也不往鞋櫃那邊讓', () => expect(towardBy(r)).toBeLessThan(0.002))
    and('兩人不疊在一起', () => expect(nearOf(r, 0, 1)).toBeGreaterThan(0.22))
  })
  scenario('旁邊站著的人不讓，另一邊也沒地方（收銀台那側也站著人）：經過的人自己收手往鞋櫃貼近，最多到離櫃門 0.26', ({ when, then, and }) => {
    let r: ReturnType<typeof walk>, stiff: ReturnType<typeof walk>
    when('不讓的人站在靠收銀台那側、離經過的人的路 0.2，再過去只剩 0.1；又一次，不准貼近', () => { r = by(0.3); stiff = by(0.3, false) })
    then('站著的人一動也不動', () => expect(r.most[0]).toBeLessThan(0.002))
    and('經過的人自己往鞋櫃讓，最多到離櫃門 0.26', () => { expect(towardBy(r)).toBeGreaterThan(0.03); expect(towardBy(r)).toBeLessThan(FACE - 0.26 + 0.002) })
    and('准收手貼近就不疊在一起；不准貼近時疊在一起', () => { expect(nearOf(r, 0, 1)).toBeGreaterThan(0.22); expect(nearOf(stiff, 0, 1)).toBeLessThan(0.22) })
    and('過了就退回自己的路', () => expect(Math.hypot(...r.off[1].at(-1)!)).toBeLessThan(0.002))
  })
})
