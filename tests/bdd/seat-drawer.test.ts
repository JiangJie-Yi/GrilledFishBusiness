import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { isChild, kindOf } from '@/data/guests'
import { forgetsPhone, newDrawerBeat, PHONE_IN_S, PHONE_OUT_S, phoneFound, phoneIn, phoneOut, phonesDue, stowsNow, stowsPhone, type LostPhone } from '@/game/guests/seatDrawer'
import { newQrBeat, QR_BEATS, QR_S, qrBeat } from '@/game/guests/qrOrder'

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
