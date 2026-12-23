// One of the shop's people drawn by several figures, one shown at a time (item 1843): as one takes over from another they go on from how they were drawn
// last (game/staff/carryOver), which of them is shown changes for both in the same moment (shops/grill/bar's ownerAway, crewAway), and the one that
// walks off turns to its way first (game/staff/setOff's setOffPace).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CARRY, carryLeft, carryTime, keptBack } from '@/game/staff/carryOver'
import { TURN_FIRST, setOffPace } from '@/game/staff/setOff'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { SERVER_SPEED, rampedAlong } from '@/shops/grill/guestbar/walking'
import { TURN_RATE, turnEase } from '@/shops/grill/staff/commuteWalk'
import { CREW_OWN, GRILL_SCALE, HELPER_OUT, PLATER_OUT, crewAway } from '@/shops/grill/bar'

/** a frame at 60 a second */
const FRAME = 1 / 60
const DEG = Math.PI / 180

/**
 * One setting off along a straight way `off` (rad) round from where they face, a frame at a time, turning as fast as anyone does: `was` at their full pace
 * from the first frame, else as setOffPace has them; `ramped`, their walk picking up its pace by itself, as the floor's does. How far they went against the
 * way they faced (m), the first frame, how long they stood turning and how long 3 m took (s), a frame of it `frame` s long
 */
function setOff(off: number, was: boolean, ramped = false, frame = FRAME) {
  let yaw = 0, gone = 0, t = 0, on = 0, back = 0, first = 0, stood = 0
  while (gone < 3 && t < 10) {
    on += frame * (was ? 1 : setOffPace(off - yaw, gone, ramped))
    const at = Math.min(3, ramped ? rampedAlong(on, 3) * GRILL_SCALE : on * CARRY.walk), went = at - gone
    if (!t) first = went
    if (went < CARRY.walk * frame * 0.05) stood += frame
    back += Math.max(0, -Math.cos(off - yaw)) * went
    gone = at
    yaw = turnEase(yaw, off, frame)
    t += frame
  }
  return { back, first, stood, t }
}

feature('換人形的那一格不會跳（第 1843 項）', () => {
  scenario('老闆放下爐邊的事去洗碗：換人形的那一格，跟上一格一模一樣，再慢慢變成走路的樣子', ({ given, when, then, and }) => {
    given('他的頭要移 29 公分、手要移 120 公分', (w) => { w.head = 0.29; w.hand = 1.2 })
    when('換過去', (w) => { w.T = carryTime(w.head, w.hand, 0) })
    then('那一格差多少就留多少，看起來跟上一格一樣', () => { expect(carryLeft(0)).toBe(1) })
    and('一格比一格近，不會倒退', () => {
      let was = 1
      for (let u = 0.02; u <= 1; u += 0.02) { const k = carryLeft(u); expect(k).toBeLessThan(was); was = k }
    })
    and('最後就是走路的樣子，一點都不留', () => { expect(carryLeft(1)).toBe(0); expect(carryLeft(3)).toBe(0) })
    and('剛開始和快結束時都很慢，看不出接點', () => { expect(1 - carryLeft(0.05)).toBeLessThan(0.002); expect(carryLeft(0.95)).toBeLessThan(0.002) })
    and('手揮過去的速度，每秒不超過 4 公尺', (w) => {
      let fastest = 0
      for (let t = 0; t < w.T; t += FRAME) fastest = Math.max(fastest, w.hand * (carryLeft(t / w.T) - carryLeft((t + FRAME) / w.T)) / FRAME)
      expect(fastest).toBeLessThanOrEqual(CARRY.hand + 1e-6)
    })
  })
  scenario('差得越多，接得越久；再近也有 0.3 秒，再遠也只有 0.7 秒', ({ given, then, and }) => {
    given('幾乎一樣的兩個姿勢', () => {})
    then('也用 0.3 秒，不會一格就換掉', () => { expect(carryTime(0.01, 0.02, 0)).toBe(0.3) })
    and('頭差 45 公分比差 30 公分久', () => { expect(carryTime(0.45, 0, 0)).toBeGreaterThan(carryTime(0.3, 0, 0)) })
    and('左轉、右轉一樣久', () => { expect(carryTime(0, 0, -1)).toBe(carryTime(0, 0, 1)) })
    and('手差了 3 公尺也只接 0.7 秒，不會慢慢飄', () => { expect(carryTime(0, 3, 0)).toBe(0.7) })
  })
  scenario('換人形的那一格他正在走：該走的照走，多出來的才補', ({ given, when, then, and }) => {
    given('一倍速的一格，走路的人自己會走 7 公分', (w) => { w.own = CARRY.walk * FRAME; expect(w.own).toBeCloseTo(0.07) })
    when('兩個人形差 5 公分', (w) => { w.kept = keptBack(0.05, w.own) })
    then('那就是走路，不用補', (w) => { expect(w.kept).toBe(0) })
    when('差 12 公分', (w) => { w.kept = keptBack(0.12, w.own) })
    then('只留多出來的 5 公分，慢慢補上', (w) => { expect(w.kept).toBeCloseTo(0.05) })
    and('往另一邊差也一樣', (w) => { expect(keptBack(-0.12, w.own)).toBeCloseTo(-0.05) })
  })
  scenario('三廚放下手邊的事去幫外場：廚房的他和走在外場的他，同一刻一個藏起來、一個出來', ({ given, when, then, and, but }) => {
    given('三廚站在裝盤的地方，走在外場的那一個藏著', (w) => {
      w.leaving = SHOP.leaving
      SHOP.leaving = false
      w.own = { visible: true }
      w.walker = { visible: false }
      CREW_OWN.set('third', w.own)
      HELPER_OUT.id = null
      HELPER_OUT.walker = w.walker
      w.seen = () => [w.own, w.walker].filter((f: { visible: boolean }) => f.visible).length
    })
    when('他出去端菜', () => { crewAway(HELPER_OUT, 'third') })
    then('只看得到走在外場的那一個', (w) => { expect(w.walker.visible).toBe(true); expect(w.own.visible).toBe(false); expect(w.seen()).toBe(1) })
    when('端完回到自己的位置', () => { crewAway(HELPER_OUT, null) })
    then('只看得到廚房的那一個', (w) => { expect(w.own.visible).toBe(true); expect(w.walker.visible).toBe(false); expect(w.seen()).toBe(1) })
    and('去拿盤子也一樣', (w) => {
      PLATER_OUT.walker = w.walker
      crewAway(PLATER_OUT, 'third')
      expect([w.own.visible, w.walker.visible]).toEqual([false, true])
      crewAway(PLATER_OUT, null)
      expect([w.own.visible, w.walker.visible]).toEqual([true, false])
      PLATER_OUT.walker = null
    })
    but('已經下班回家的，不會因為這樣又出現在廚房', (w) => {
      crewAway(HELPER_OUT, 'third')
      ON_DUTY.out.add('third')
      crewAway(HELPER_OUT, null)
      expect(w.seen()).toBe(0)
      ON_DUTY.out.delete('third')
      CREW_OWN.delete('third')
      HELPER_OUT.walker = null
      SHOP.leaving = w.leaving
    })
  })
  scenario('要走的路在他背後（老闆去洗碗、去添炭、出門點石燈籠）：先轉身，轉得差不多才走快，不倒著走', ({ when, then, and }) => {
    when('路在他正後方附近，以前與現在各走 3 公尺', (w) => { w.was = setOff(175 * DEG, true); w.now = setOff(175 * DEG, false) })
    then('以前倒著走 67 公分，現在不到 2 公分', (w) => { expect(w.was.back).toBeGreaterThan(0.6); expect(w.now.back).toBeLessThan(0.02) })
    and('第一格不會就是全速的一步', (w) => { expect(w.was.first).toBeCloseTo(CARRY.walk * FRAME); expect(w.now.first).toBeLessThan((CARRY.walk * FRAME) / 2) })
    and('整趟只多不到 0.3 秒，站著轉身不到 0.25 秒，不像在發呆', (w) => { expect(w.now.t - w.was.t).toBeLessThan(0.3); expect(w.now.stood).toBeLessThan(0.25) })
    and('三倍速時，站著轉身的時間看起來不到 0.1 秒', () => { expect(setOff(175 * DEG, false, false, FRAME * 3).stood / 3).toBeLessThan(0.1) })
    and('路就在前面的，只有起步那一下慢一點，多不到 0.1 秒', () => { expect(setOff(20 * DEG, false).t - setOff(20 * DEG, true).t).toBeLessThan(0.1) })
    and('走出去半公尺以後照平常的速度，往左往右都一樣', () => {
      for (const off of [0, 1, 2, 3]) expect(setOffPace(off, TURN_FIRST.over)).toBe(1)
      for (const off of [0.5, 1, 1.5, 2.5]) expect(setOffPace(off, 0.2)).toBeCloseTo(setOffPace(-off, 0.2), 9)
    })
  })
  scenario('老闆自己端菜、三廚去幫外場：外場走路本來就慢慢加速，只多等他轉過身', ({ when, then, and }) => {
    when('路在背後', (w) => { w.was = setOff(175 * DEG, true, true); w.now = setOff(175 * DEG, false, true) })
    then('以前倒著走 30 公分，現在不到 1 公分', (w) => { expect(w.was.back).toBeGreaterThan(0.28); expect(w.now.back).toBeLessThan(0.01) })
    and('多不到 0.3 秒', (w) => { expect(w.now.t - w.was.t).toBeLessThan(0.3) })
    and('路就在前面的，一點都不多花', () => { expect(setOff(20 * DEG, false, true).t).toBeCloseTo(setOff(20 * DEG, true, true).t, 9) })
  })
  scenario('這裡記的走多快、轉多快，就是店裡大家走路、轉身的速度', ({ then, and }) => {
    then('走路', () => { expect(CARRY.walk).toBeCloseTo(SERVER_SPEED * GRILL_SCALE) })
    and('轉身', () => { expect(CARRY.spin).toBe(TURN_RATE) })
  })
})
