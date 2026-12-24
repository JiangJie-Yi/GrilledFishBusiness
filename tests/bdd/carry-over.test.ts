// One of the shop's people drawn by several figures, one shown at a time (item 1843): as one takes over from another they go on from how they were drawn
// last (game/staff/carryOver), which of them is shown changes for both in the same moment (shops/grill/bar's ownerAway, crewAway), and the one that
// walks off turns to its way first (game/staff/setOff's setOffPace); and so do the floor's staff and the stock keeper, off from where they've stood with nothing in
// their hands (item 1848).
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CARRY, carryLeft, carryTime, keptBack } from '@/game/staff/carryOver'
import { HALF_STEP, HOME_FREE, STANDS_FREE, TURN_FIRST, setOffPace, stillTurning } from '@/game/staff/setOff'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { SERVER_SPEED, rampedAlong } from '@/shops/grill/guestbar/walking'
import { TURN_RATE, turnEase } from '@/shops/grill/staff/commuteWalk'
import { CREW_OWN, GRILL_SCALE, HELPER_OUT, PLATER_OUT, crewAway } from '@/shops/grill/bar'

/** a frame at 60 a second */
const FRAME = 1 / 60
const DEG = Math.PI / 180

/**
 * One setting off along a straight way `off` (rad) round from where they face, a frame at a time, turning as fast as anyone does: `was` at their full pace
 * from the first frame, else as setOffPace has them; `ramped`, their walk picking up its pace by itself, as the floor's does; `stepOff`, a half step off first. How far they went against the
 * way they faced (m), the first frame, how long they stood turning and how long 3 m took (s), a frame of it `frame` s long
 */
function setOff(off: number, was: boolean, ramped = false, frame = FRAME, stepOff = false) {
  let yaw = 0, gone = 0, t = 0, on = 0, back = 0, first = 0, stood = 0
  while (gone < 3 && t < 10) {
    on += frame * (was ? 1 : setOffPace(off - yaw, gone, ramped, stepOff))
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

feature('外場與倉儲從站著的地方出發，也先轉身再加速（第 1848 項）', () => {
  scenario('外場空著手站著，要走的路在背後或旁邊：先轉過去，不倒著走，也不會慢吞吞', ({ when, then, and }) => {
    when('路在背後、在旁邊、在斜前方，以前與現在各走 3 公尺', (w) => { w.at = [170, 90, 40].map((a) => [setOff(a * DEG, true, true), setOff(a * DEG, false, true)]) })
    then('路在背後的，以前倒著走 25 公分以上，現在不到 1 公分', (w) => { expect(w.at[0][0].back).toBeGreaterThan(0.25); expect(w.at[0][1].back).toBeLessThan(0.01) })
    and('路在背後的多不到 0.3 秒，在旁邊的多不到 0.1 秒', (w) => { expect(w.at[0][1].t - w.at[0][0].t).toBeLessThan(0.3); expect(w.at[1][1].t - w.at[1][0].t).toBeLessThan(0.1) })
    and('路在斜前方的跟以前一樣，直接走', (w) => { expect(w.at[2][1].t).toBeCloseTo(w.at[2][0].t, 9) })
  })
  scenario('貼著水槽、碗盤架、外帶架站的：邊轉邊退開半步（站在原地轉，抱在胸前的托盤會掃進水槽）', ({ when, then, and, but }) => {
    when('路在背後，以前、站在原地轉、退開半步各走 3 公尺', (w) => {
      w.was = setOff(170 * DEG, true, true); w.still = setOff(170 * DEG, false, true); w.half = setOff(170 * DEG, false, true, FRAME, true)
      let on = 0, yaw = 0
      for (let t = 0; t < 0.15 - 1e-9; t += FRAME) { on += FRAME * setOffPace(170 * DEG - yaw, rampedAlong(on, 3) * GRILL_SCALE, true, true); yaw = turnEase(yaw, 170 * DEG, FRAME) }
      w.off = rampedAlong(on, 3) * GRILL_SCALE
    })
    then('轉過水槽那一刻（0.15 秒），人已經離開 9 公分以上', (w) => { expect(w.off).toBeGreaterThan(0.09) })
    and('退的只有半步，不到 20 公分，比以前少', (w) => { expect(w.half.back).toBeLessThan(0.2); expect(w.half.back).toBeLessThan(w.was.back * 0.7) })
    and('比站在原地轉還快一點，只比以前多不到 0.2 秒', (w) => { expect(w.half.t).toBeLessThan(w.still.t); expect(w.half.t - w.was.t).toBeLessThan(0.2) })
    but('半步退完，還沒轉過來就不再往後走', () => { expect(setOffPace(170 * DEG, HALF_STEP.by, true, true)).toBeCloseTo(setOffPace(170 * DEG, HALF_STEP.by, true), 9) })
  })
  scenario('只有空著手站定的地方才這樣；端著東西的、從吧台退一步的、在倉庫窄道裡的，照原來的走法', ({ then, and, but }) => {
    then('在自己的位置待命、洗完碗、盤子倒進水槽、放好乾淨的盤子、外帶放上架、交給客人、鐵串插回去，都先轉身', () => {
      for (const at of ['idle', 'wash', 'handwash', 'drop', 'unloadPut', 'standPut', 'hand', 'skPut']) expect(STANDS_FREE.has(at)).toBe(true)
    })
    but('剛端起菜、飯、外帶、酒的，照原來的走', () => { for (const at of ['pickup', 'bowlUp', 'boxTake', 'sakeUp', 'unloadTake', 'basketTake', 'skTake']) expect(STANDS_FREE.has(at)).toBe(false) })
    and('在垃圾桶邊刮完盤子要去水槽的，托盤上有盤子也先轉身（那一段有兩個急轉彎）', () => { expect(STANDS_FREE.has('toss')).toBe(true) })
    and('上完菜、收好盤子，從吧台邊退走邊轉，照原來的', () => { for (const at of ['set', 'bowlSet', 'sakeSet', 'clearTake', 'askAt']) expect(STANDS_FREE.has(at)).toBe(false) })
    and('倉庫窄道裡放掃把、掛抹布的，照原來的', () => { for (const at of ['kitPut', 'mopPut', 'clothHook', 'strayStow']) expect(STANDS_FREE.has(at)).toBe(false) })
  })
  scenario('倉儲補完紙杯回倉庫：先轉身；手上還拿著東西的、在廁所隔間裡的照原來的', ({ then, and }) => {
    then('補紙杯', () => { expect(HOME_FREE.has('cups')).toBe(true) })
    and('換捲筒紙，邊走邊轉退出隔間（在裡面原地轉，手會掃進馬桶）', () => { expect(HOME_FREE.has('roll')).toBe(false) })
    and('抱著空水瓶、提著垃圾袋、收杯子的袋子的、從吧台抽屜退出來的，照原來的', () => { for (const c of ['jug', 'bin', 'cupBin', 'tissue', 'drinks']) expect(HOME_FREE.has(c)).toBe(false) })
  })
  scenario('萬一被什麼卡住轉不過去：最多等 1 秒就走，不會一直站在那裡', ({ then, and }) => {
    then('半秒的時候還在轉', () => { expect(stillTurning(0.5, 0)).toBe(true) })
    and('過了 1 秒就走', () => { expect(stillTurning(1.01, 0)).toBe(false) })
    and('走出去半公尺就算起步完了', () => { expect(stillTurning(0.3, TURN_FIRST.over)).toBe(false) })
    and('路就在正後方，正常轉完、走出半公尺也用不到 1 秒', () => {
      let yaw = 0, on = 0, t = 0
      while (rampedAlong(on, 3) * GRILL_SCALE < TURN_FIRST.over) { on += FRAME * setOffPace(Math.PI - yaw, rampedAlong(on, 3) * GRILL_SCALE, true); yaw = turnEase(yaw, Math.PI, FRAME); t += FRAME }
      expect(t).toBeLessThan(TURN_FIRST.most * 0.7)
    })
  })
})
