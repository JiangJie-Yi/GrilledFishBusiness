import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { seatFor, type CounterSeat } from '@/game/staff/counterCrew'
import { BAG_GRIP, BAG_S, HAND_GAP, TAKE_S, alongWay, bagFrom, bagPose, bagReady, bagStep, carriedAt, newBagClock, newBagPose, reaches, TAKE_AT, takeWay, turnTo, type BagClock, type BagPose, type Giver, type WarmAt, type Pt } from '@/game/guests/bagGive'
import { LID, WARM, WARM_SLOTS, lidGrip } from '@/game/guests/warmBag'
import { inLid, inWalls, paperBag } from './warmBox'

// 收銀台的座標（x 沿櫃台、y 高出檯面、z 朝坐著的人），2026-12-10 從遊戲裡量的
const ME: Record<CounterSeat, Giver> = { chair: { seat: 'chair', x: 0.02, z: 0.76, faces: Math.PI, rest: [0.14, 0.265, 0.45] }, stool: { seat: 'stool', x: -0.47, z: 0.705, faces: 2.862, rest: [-0.345, 0.135, 0.425] } }
// 保溫袋在外帶桌上：袋底中央、正面朝哪裡（第 1952 項）；裡面三格換成收銀台的座標
const WARM_AT = { at: [-0.203, -0.35, 1.477] as Pt, turn: 0.9413 }, C = Math.cos(WARM_AT.turn), S = Math.sin(WARM_AT.turn)
const inBag = (p: Pt): Pt => { const x = p[0] - WARM_AT.at[0], z = p[2] - WARM_AT.at[2]; return [x * C - z * S, p[1] - WARM_AT.at[1], x * S + z * C] }
const SLOTS: [Pt, number][] = [...WARM_SLOTS].reverse().map(([x, z]) => [[WARM_AT.at[0] + x * C + z * S, -0.35 + WARM.floor, WARM_AT.at[2] - x * S + z * C], WARM_AT.turn])
type Box = [string, number, number, number, number, number, number]
const THINGS: Box[] = [
  ['檯面', -0.93, 0.37, -0.048, 0, -0.465, 0.455], ['正面隔板', -0.628, 0.358, 0, 0.216, -0.453, -0.418], ['胡桃木台', -0.74, -0.24, 0, 0.15, -0.175, 0.225],
  ['發票機', -0.726, -0.57, 0.15, 0.239, 0.042, 0.212], ['平板', -0.562, -0.28, 0.15, 0.371, 0.06, 0.18], ['刷卡機', -0.702, -0.618, 0.15, 0.221, -0.172, 0.043],
  ['呼叫鈴', -0.876, -0.786, 0, 0.065, -0.418, -0.328], ['元寶', -0.685, -0.475, 0, 0.099, -0.409, -0.221], ['收銀機', -0.16, 0.3, 0, 0.417, -0.153, 0.285],
  ['椅背', -0.18, 0.219, -0.163, 0.197, 0.9, 1.031], ['收銀椅的座面', -0.197, 0.237, -0.16, -0.105, 0.556, 0.964], ['矮凳', -0.712, -0.228, -0.29, -0.235, 0.472, 0.94],
]
/** 袋子（寬 15.4、深 10.6、連提把高 21.5 公分）的外框；手（半徑 5.8 公分）的外框 */
const bagBox = (p: BagPose): Box => { const c = Math.abs(Math.cos(p.yaw)), s = Math.abs(Math.sin(p.yaw)), hx = 0.077 * c + 0.053 * s, hz = 0.077 * s + 0.053 * c; return ['袋子', p.at[0] - hx, p.at[0] + hx, p.at[1], p.at[1] + 0.215, p.at[2] - hz, p.at[2] + hz] }
const handBox = (name: string, p: Pt): Box => [name, p[0] - 0.058, p[0] + 0.058, p[1] - 0.058, p[1] + 0.058, p[2] - 0.058, p[2] + 0.058]
const into = (a: Box, b: Box) => Math.min(a[2] - b[1], b[2] - a[1], a[4] - b[3], b[4] - a[3], a[6] - b[5], b[6] - a[5])
/** 一袋從頭到尾，每 1/60 秒一格：客人在 `there` 秒走到櫃台 */
function play(seat: CounterSeat, slot: Pt, stood: number, there = 1.6, lid = { opens: true, shuts: true }) {
  const me = ME[seat], from = bagFrom(seat, slot, stood, { ...WARM_AT, ...lid } satisfies WarmAt), c = newBagClock(), rows: { c: BagClock; p: BagPose; given: boolean }[] = []
  let reach = 0, given = false
  for (let i = 0; i < 900 && c.h < BAG_S.home; i++) {
    const dt = 1 / 60
    reach = reaches(c) ? Math.min(1, reach + dt / TAKE_S.out) : reach
    given = bagStep(c, dt, bagReady(me, from, c), c.t >= there, reach >= 1) || given
    rows.push({ c: { ...c }, p: structuredClone(bagPose(me, from, c, newBagPose())), given })
  }
  return rows
}

feature('外帶袋從櫃台沒有隔板的那一端遞給客人（第 1409 項）', () => {
  scenario('遞袋子的路不穿過櫃台上的任何東西，也不穿過椅背', ({ then, and }) => {
    then('坐高椅的、坐矮凳的，從外帶桌兩個位置拿，袋子一路都沒有碰到東西', () => {
      for (const seat of ['chair', 'stool'] as const) for (const [slot, stood] of SLOTS) for (const { p, given } of play(seat, slot, stood)) if (!given)
        for (const th of THINGS) expect(into(bagBox(p), th), `${seat} 從 ${slot} 拿，袋子在 ${p.at.map((x) => x.toFixed(2))} 碰到${th[0]}`).toBeLessThan(0.002)
    })
    and('兩隻手也沒有：轉身時手在身前一起轉過去，袋子給了以後沿原路收回來', () => {
      for (const seat of ['chair', 'stool'] as const) for (const [slot, stood] of SLOTS) for (const { p } of play(seat, slot, stood)) if (p.hands)
        for (const h of [handBox('提袋的手', p.right), handBox('扶袋的手', p.left)]) for (const th of THINGS) expect(into(h, th), `${seat} 的${h[0]}在 ${[h[1], h[3], h[5]].map((x) => (x + 0.058).toFixed(2))} 碰到${th[0]}`).toBeLessThan(0.002)
    })
  })
  scenario('兩位都在的時候，遞袋子的不會碰到旁邊那一位', ({ given, then, and }) => {
    given('兩位都在時，外帶袋由平板那位遞', () => { expect(seatFor('bag', true)).toBe('stool'); expect(seatFor('bag', false)).toBe('chair') })
    then('她從靠廚房那一側轉過去、再轉回來，不往旁邊那位轉', () => {
      for (const [slot, stood] of SLOTS) for (const { p } of play('stool', slot, stood)) { expect(p.turn).toBeGreaterThanOrEqual(0); expect(p.turn).toBeLessThan(4.1) }
    })
    and('袋子離旁邊那位的身體一直有距離', () => {
      for (const [slot, stood] of SLOTS.slice(0, 1)) for (const { p, given: g } of play('stool', slot, stood)) if (!g) expect(Math.hypot(p.at[0] - ME.chair.x, p.at[2] - ME.chair.z) - 0.19 - 0.09).toBeGreaterThan(0.05)
    })
  })
  scenario('客人走到櫃台前，袋子才遞出去；兩隻手都拿到了才放手', ({ when, then, and, but }) => {
    let late: ReturnType<typeof play> = []
    when('客人慢了，6 秒才走到', () => { late = play('chair', SLOTS[0][0], SLOTS[0][1], 6) })
    then('她把袋子提在身前等著，沒有先伸出去', () => {
      const held = late.filter((r) => r.c.t > 4.3 && r.c.t < 6)
      expect(held.length).toBeGreaterThan(100)
      for (const r of held) { expect(r.c.g).toBeLessThan(0); expect(r.p.at).toEqual(held[0].p.at); expect(r.p.hands).toBe(true) }
    })
    and('客人的手比她的手往外 11.5 公分，兩隻手都在提把上，袋子從一隻手底下移到另一隻手底下', () => {
      const r = late.find((x) => x.c.p >= 0)!, to = TAKE_AT
      expect(r.p.at[0]).toBeCloseTo(to[0], 5); expect(r.p.at[2] - to[2]).toBeCloseTo(HAND_GAP, 5); expect(to[1] - r.p.at[1]).toBeCloseTo(0.205, 5)
    })
    but('袋子給了以後，她的手慢慢收回身前、人也轉回來坐好', () => {
      const last = late.at(-1)!
      expect(last.given).toBe(true)
      expect(last.p.turn).toBeCloseTo(0, 2)
      expect(Math.hypot(last.p.at[0] - ME.chair.x, last.p.at[2] - ME.chair.z)).toBeLessThan(0.4)
    })
  })
  scenario('客人把袋子收回身邊，不碰到櫃台，也不碰到自己的臉', ({ given, then, and }) => {
    // 大人站在付錢的位置（第 1953 項的踏台上，比檯面低 53.5 公分）：頭連頭髮左右各 24.7、前後各 23.5、上下各 22 公分，手收在身體右前側
    const size = 0.823, head: Pt = [-0.642, 0.155, -0.688], r = [0.247, 0.22, 0.235], c = carriedAt(size)
    const rest: Pt = [-0.642 + c[0] * size, -0.535 + (c[1] + 0.02) * size, -0.705 + c[2] * size], way = takeWay(rest, -0.642, size), at: [number, number, number][] = []
    given('客人的手從櫃台上把袋子帶回來，一路分成 80 格', () => { for (let i = 0; i <= 80; i++) at.push([...alongWay(way, i / 80, [0, 0, 0])] as [number, number, number]) })
    then('袋子先退出檯面，才往下放', () => {
      // （石板 4.8 公分厚，竹編的櫃身比它退進去 10 公分）
      for (const p of at) for (const q of [['石板', -0.93, 0.37, -0.048, 0, -0.465, 0.455], ['櫃身', -0.86, 0.3, -0.69, -0.048, -0.365, 0.455]] as const) {
        expect(into(['袋子', p[0] - 0.053, p[0] + 0.053, p[1] - 0.205, p[1] + 0.01, p[2] - 0.077, p[2] + 0.077], [...q]), `${q[0]}，袋子在 ${p.map((x) => x.toFixed(2))}`).toBeLessThan(0)
      }
    })
    and('經過臉旁邊時，袋子和臉之間還有空隙', () => {
      for (const p of at) {
        const d = [Math.max(0, Math.abs(p[0] - head[0]) - 0.053), Math.max(0, head[1] - (p[1] + 0.01), p[1] - 0.205 - head[1]), Math.max(0, Math.abs(p[2] - head[2]) - 0.077)]
        expect(Math.hypot(...d.map((x, i) => x / r[i])), `袋子在 ${p.map((x) => x.toFixed(2))}`).toBeGreaterThan(1)
      }
    })
    and('最後手停在身體旁邊', () => { at.at(-1)!.forEach((x, c) => expect(x).toBeCloseTo(rest[c], 6)) })
  })
  scenario('客人提著袋子走，不陷進身體、不拖地，也走得出門', ({ then, and }) => {
    // （小朋友、阿嬤、大人）
    const SIZES = [0.642, 0.765, 0.823]
    then('袋子在身體（半徑 0.26 倍身長單位）外面', () => {
      for (const s of SIZES) { const [x, , z] = carriedAt(s); expect(Math.hypot(Math.max(0, Math.abs(x) - 0.053 / s), Math.max(0, z - 0.077 / s))).toBeGreaterThan(0.25) }
    })
    and('袋底離地超過 10 公分（收銀台前的地板邊有這麼高），小朋友也一樣', () => { for (const s of SIZES) expect((carriedAt(s)[1] + 0.02) * s - BAG_GRIP).toBeGreaterThan(0.1) })
    and('袋子外側離身體中心不超過拉門開口的一半（28.5 公分）', () => { for (const s of SIZES) expect(Math.abs(carriedAt(s)[0]) * s + 0.053).toBeLessThan(0.285) })
  })
  scenario('整段動作是連續的，人和袋子都不會一格跳過去', ({ then, and }) => {
    then('袋子和兩隻手一格最多移動 5 公分', () => {
      for (const seat of ['chair', 'stool'] as const) for (const [slot, stood] of SLOTS) { const r = play(seat, slot, stood); for (let i = 1; i < r.length; i++) for (const w of ['at', 'right', 'left'] as const) expect(Math.hypot(...r[i].p[w].map((x, c) => x - r[i - 1].p[w][c]) as Pt), `${seat} ${w} 第 ${i} 格`).toBeLessThan(0.05) }
    })
    and('人一格最多轉 8 度，袋子一格最多轉 10 度', () => {
      for (const seat of ['chair', 'stool'] as const) for (const [slot, stood] of SLOTS) { const r = play(seat, slot, stood); for (let i = 1; i < r.length; i++) { expect(Math.abs(r[i].p.turn - r[i - 1].p.turn)).toBeLessThan(0.14); if (!r[i].given) { const d = r[i].p.yaw - r[i - 1].p.yaw; expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))).toBeLessThan(0.175) } } }
    })
    and('從轉身到收手，6 秒內做完（第 1952 項多了掀蓋子、蓋回去；蓋子本來就開著、也不用蓋的照舊 4.5 秒內）', () => {
      for (const seat of ['chair', 'stool'] as const) { expect(play(seat, SLOTS[0][0], SLOTS[0][1]).at(-1)!.c.t).toBeLessThan(6); expect(play(seat, SLOTS[0][0], SLOTS[0][1], 1.6, { opens: false, shuts: false }).at(-1)!.c.t).toBeLessThan(4.5) }
    })
  })
  scenario('面向哪裡都從左手邊（櫃台的開口、廚房那一側）轉', ({ then }) => {
    then('正後方偏右的外帶桌，坐矮凳的轉超過半圈過去，不走近的那一邊', () => {
      expect(turnTo(ME.stool, -0.251, 1.177)).toBeGreaterThan(Math.PI)
      expect(turnTo(ME.chair, -0.449, 1.255)).toBeGreaterThan(Math.PI / 2)
      expect(turnTo(ME.chair, 0.05, 0.4)).toBeLessThan(0)
    })
  })
  // (item 1952: they stand in the warm bag, its lid shut; the one at the counter opens it, takes theirs out over its side and shuts it after them)
  scenario('從保溫袋裡拿：先掀開蓋子，紙袋提出來，再把蓋子蓋回去（第 1952 項）', ({ then, and, but }) => {
    const all = (f: (r: ReturnType<typeof play>, name: string) => void, lid = { opens: true, shuts: true }) => {
      for (const seat of ['chair', 'stool'] as const) for (const [i, [slot, stood]] of SLOTS.entries()) f(play(seat, slot, stood, 1.6, lid), `${seat} 第 ${i + 1} 格`)
    }
    const HEAD = 0.247
    then('紙袋從上面提出來，不穿過保溫袋的四面，也不碰到開著或正在蓋的蓋子', () => {
      all((rows, name) => { for (const { p, c, given } of rows) if (!given) for (const q of paperBag(p.at, p.yaw)) {
        expect(inWalls(inBag(q)), `${name}，${c.t.toFixed(2)} 秒`).toBeLessThan(0.002); expect(inLid(inBag(q), p.lid), `${name}，${c.t.toFixed(2)} 秒，蓋子`).toBeLessThan(0.002)
      } })
    })
    and('掀開和蓋回去的時候，工作的那隻手都在蓋子邊上', () => {
      all((rows, name) => {
        let held = 0
        for (let i = 1; i < rows.length; i++) {
          const { p, c } = rows[i], opening = !p.up && p.lid > rows[i - 1].p.lid + 1e-6 && p.lid < LID.lets, shutting = p.lid < rows[i - 1].p.lid - 1e-6 && p.lid > LID.drops && p.up
          if (!opening && !shutting) continue
          const g = lidGrip(p.lid, 1, [0, 0, 0]), h = inBag(p.right)
          held++
          expect(Math.hypot(h[0] - g[0], h[1] - g[1], h[2] - g[2]), `${name}，${c.t.toFixed(2)} 秒`).toBeLessThan(0.002)
        }
        expect(held).toBeGreaterThan(30)
      })
    })
    and('那時候紙袋提在另一隻手上，不會自己飄著', () => {
      all((rows, name) => { for (const { p, c } of rows) if (p.up && c.g < 0) {
        const by = Math.min(...[p.right, p.left].map((h) => Math.hypot(h[0] - p.at[0], h[1] - p.at[1] - BAG_GRIP, h[2] - p.at[2])))
        expect(by, `${name}，${c.t.toFixed(2)} 秒`).toBeLessThan(0.035)
      } })
    })
    and('手收回來時從頭的外側繞過，不穿過自己的臉', () => {
      all((rows, name) => { for (const { p, c } of rows) if (p.hands) for (const h of [p.right, p.left]) {
        const me = ME[name.startsWith('chair') ? 'chair' : 'stool']
        expect(HEAD + 0.04 - Math.hypot(h[0] - me.x, h[1] - 0.32, h[2] - me.z), `${name}，${c.t.toFixed(2)} 秒`).toBeLessThan(0.03)
      } })
    })
    and('最後蓋子是蓋好的', () => { all((rows) => { expect(rows.at(-1)!.p.lid).toBe(0) }) })
    but('蓋子本來就開著（店主點開的、或還有下一位在等）：直接拿，不多做動作', () => {
      all((rows) => { expect(rows.every((r) => r.p.lid === 0)).toBe(true) }, { opens: false, shuts: false })
      const quick = play('chair', SLOTS[0][0], SLOTS[0][1], 1.6, { opens: false, shuts: false }).at(-1)!.c.t, whole = play('chair', SLOTS[0][0], SLOTS[0][1]).at(-1)!.c.t
      expect(whole - quick).toBeGreaterThan(1); expect(whole - quick).toBeLessThan(1.9)
    })
  })
})
