import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { isChild, kindOf } from '@/data/guests'
import { forgetsPhone, newDrawerBeat, PHONE_IN_S, PHONE_OUT_S, phoneFound, phoneIn, phoneOut, phonesDue, stowsNow, stowsPhone, type LostPhone } from '@/game/guests/seatDrawer'
import { newQrBeat, QR_BEATS, QR_S, qrBeat } from '@/game/guests/qrOrder'
import { BACK, EDGE, MENU_SIZE, MENU_SLOT, SAT_BACK, TRAY, wayIn } from '@/game/service/seatTray'
import { SIT_BACK } from '@/shops/grill/bar'

const FOLK = Array.from({ length: 3000 }, (_, i) => i + 1)

// (第 1966 項，店主：「座位底下新增一個抽屜，供客人放置menu或是手機。」)
feature('座位底下的抽屜：客人放手機', () => {
  scenario('有些客人把手機收進抽屜，不是每個人', ({ given, then, and }) => {
    const w = { grown: [] as number[] }
    given('三千位客人', () => { w.grown = FOLK.filter((id) => !isChild(id)) })
    then('大人裡一半多一點會放', () => { const n = w.grown.filter(stowsPhone).length / w.grown.length; expect(n).toBeGreaterThan(0.5); expect(n).toBeLessThan(0.75) })
    and('小孩沒有手機可放', () => expect(FOLK.filter((id) => isChild(id) && stowsPhone(id))).toHaveLength(0))
    and('整晚滑手機的學生與辣妹不放', () => expect(FOLK.filter((id) => ['gyaru', 'collegeStudent'].includes(kindOf(id).kind) && stowsPhone(id))).toHaveLength(0))
    and('同一位客人每次都一樣', () => { for (const id of w.grown.slice(0, 50)) expect(stowsPhone(id)).toBe(stowsPhone(id)) })
  })

  // (第 1966 項；第 19 點：等餐時「多半會是在滑手機」，點完餐就收起來，等餐就沒得滑了)
  scenario('等餐時手機一直在手上，菜上桌了才收進抽屜', ({ given, when, then, and, but }) => {
    const w = { some: [] as number[] }
    given('會把手機收進抽屜的客人，等餐時正在滑', () => { w.some = FOLK.filter(stowsPhone); expect(w.some.length).toBeGreaterThan(500) })
    when('菜還沒來', () => {})
    then('誰都不收', () => expect(w.some.filter((id) => stowsNow(id, { food: false, inHand: true, busy: false }))).toHaveLength(0))
    and('菜一上桌就收', () => expect(w.some.every((id) => stowsNow(id, { food: true, inHand: true, busy: false }))).toBe(true))
    and('手機已經在手上，不會先從口袋再掏一次', () => { const b = qrBeat('stow', QR_BEATS.stow.away, newQrBeat()); expect(QR_S.stow).toBe(0); expect([b.up, b.over, b.page]).toEqual([1, 0, 'off']) })
    but('手機在口袋裡的不會特地拿出來放', () => expect(w.some.filter((id) => stowsNow(id, { food: true, inHand: false, busy: false }))).toHaveLength(0))
    and('正拿著飲料或醬料的也不放', () => expect(w.some.filter((id) => stowsNow(id, { food: true, inHand: true, busy: true }))).toHaveLength(0))
  })

  scenario('放進去、拿出來都是真的拉開抽屜', ({ given, then, and }) => {
    const w = { put: [] as { t: number; out: number; way: number; left: number; on: number }[], took: [] as { t: number; out: number; way: number; left: number; on: number }[] }
    const all = (f: typeof phoneIn, s: number) => Array.from({ length: Math.round(s / 0.02) + 1 }, (_, i) => ({ t: i * 0.02, ...f(i * 0.02, newDrawerBeat()) }))
    given('一次放、一次拿，每 0.02 秒看一次', () => { w.put = all(phoneIn, PHONE_IN_S); w.took = all(phoneOut, PHONE_OUT_S) })
    then('手機要進抽屜的時候，抽屜已經拉開', () => { for (const b of [...w.put, ...w.took]) if (b.way > 0.55 && b.way < 0.98) expect(b.out, `t ${b.t}`).toBeGreaterThan(0.9) })
    and('左手拉著才會開，手放開前抽屜就關上了', () => { for (const b of w.put) if (b.out > 0.05) expect(b.left, `t ${b.t}`).toBeGreaterThan(0.95) })
    and('放完手機在裡面、抽屜關著、兩隻手都收回來', () => { const b = w.put.at(-1)!; expect([b.way, b.out, b.left, b.on].map((x) => +x.toFixed(2))).toEqual([1, 0, 0, 0]) })
    and('拿出來最後在眼前、抽屜關著', () => { const b = w.took.at(-1)!; expect([b.way, b.out, b.left].map((x) => +x.toFixed(2))).toEqual([0, 0, 0]) })
  })

  scenario('東西進抽屜的路：繞過吧台邊、從底下進去，不穿過檯面', ({ given, then, and }) => {
    const w: { all: { k: number; along: number; up: number; over: number; tip: number }[] } = { all: [] }
    const half = MENU_SIZE.D / 2
    given('一份菜單從面前（桌面上方 0.15）收進拉開的抽屜', () => {
      w.all = []
      for (let k = 0; k <= 1.0001; k += 0.02) w.all.push({ k, ...wayIn(half, MENU_SLOT, [0.07, 0.15, -0.24, -0.71], TRAY.sat, k, { along: 0, up: 0, over: 0, tip: 0 }) })
    })
    then('從原來拿著的地方出發，最後平放在抽屜裡', () => {
      expect(w.all[0]).toMatchObject({ along: 0.07, up: 0.15, over: -0.24, tip: -0.71 })
      const end = w.all.at(-1)!
      expect(end.along).toBeCloseTo(TRAY.x); expect(end.up).toBeCloseTo(TRAY.y + TRAY.floor + MENU_SLOT[1]); expect(end.over).toBeCloseTo(TRAY.z - TRAY.sat + MENU_SLOT[2]); expect(end.tip).toBeCloseTo(0)
    })
    and('每一刻：在檯面高度的那一段都在吧台邊外面', () => {
      for (const a of w.all) for (const s of [-1, 0, 1]) {
        const over = a.over + s * half * Math.cos(a.tip), up = a.up - s * half * Math.sin(a.tip)
        if (up < 0 && up > TRAY.y) expect(over, `${a.k.toFixed(2)} ${s}`).toBeLessThan(EDGE + 0.004)
      }
    })
    // (their round body as it's modelled, by height over the seat; a grown-up's measure to the bar's, the bar's top in theirs; leant back about the seat)
    and('也不會從坐著的人的肚子穿過去（人往後靠一點，最多輕輕碰到衣服）', () => {
      const U = 1 / 0.8227, top = 0.29, round = (y: number) => (y < 0.3 ? 0.262 : y < 0.4 ? 0.262 - 0.13 * (y - 0.3) : 0.249 - 0.5 * (y - 0.4))
      let into = 0
      for (const a of w.all) for (let s = -1; s <= 1.001; s += 0.25) for (const side of [-1, 0, 1]) {
        const x = (a.along + (side * MENU_SIZE.W) / 2) * U, y0 = top + (a.up - s * half * Math.sin(a.tip)) * U, z0 = (a.over + s * half * Math.cos(a.tip) + SAT_BACK) * U
        const y = y0 * Math.cos(BACK) - z0 * Math.sin(BACK), z = z0 * Math.cos(BACK) + y0 * Math.sin(BACK)
        into = Math.max(into, (round(y) - Math.hypot(x, z)) / U)
      }
      expect(into).toBeLessThan(0.03)
    })
    and('客人坐的位置跟吧台記的一樣', () => expect(SAT_BACK).toBe(SIT_BACK))
  })
  scenario('偶爾有人忘了拿', ({ given, then }) => {
    const w = { put: [] as number[] }
    given('手機還在抽屜裡就要走的人', () => { w.put = FOLK.filter(stowsPhone) })
    then('四個裡大約一個忘了', () => { const n = w.put.filter(forgetsPhone).length / w.put.length; expect(n).toBeGreaterThan(0.18); expect(n).toBeLessThan(0.32) })
  })

  scenario('忘了拿的手機被找到、寄放櫃檯，隔天還給客人', ({ given, when, then, and }) => {
    const w: { p: LostPhone; first: boolean; again: boolean } = { p: { id: 7, seat: 3, at: 'drawer', day: -1 }, first: false, again: false }
    given('3 號座的抽屜裡有一支忘了拿的手機', () => expect(w.p.at).toBe('drawer'))
    when('收桌的人拉開抽屜看到了', () => { w.first = phoneFound(w.p, 5); w.again = phoneFound(w.p, 5) })
    then('收到櫃檯保管，只算一次', () => { expect(w.p.at).toBe('till'); expect(w.first).toBe(true); expect(w.again).toBe(false) })
    and('當天還沒有人來拿', () => expect(phonesDue([w.p], 5)).toHaveLength(0))
    and('隔天客人回來拿', () => expect(phonesDue([w.p], 6)).toEqual([w.p]))
  })
})
