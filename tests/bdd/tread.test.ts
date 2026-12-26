import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { newTreadmill, PULL_UP_S, SET_OFF_S, treadStep, type Treadmill } from '@/game/staff/treadmill'
import { handSwing, LEANT, newGait, gaitStep, WALK_SPEED } from '@/game/staff/bossGait'

// (item 1963, the owner's 「圖2，走路要有走路的樣子，目前沒有。」: with 走路 on, whoever was on the character viewer's stand stood there like a statue: all of a walk
// in the shop is made from how far they've gone, and on the stand they went nowhere)
const FRAME = 1 / 60, PACE = 2.6
/** `s` seconds of it at `pace`, facing `yaw`, `each` called after each frame */
function go(m: Treadmill, pace: number, s: number, yaw = 0, each?: () => void, dt = FRAME) {
  for (let t = 0; t < s - 1e-9; t += dt) { treadStep(m, pace, PACE, yaw, dt); each?.() }
}

feature('角色預覽按「走路」：地面往後退，人用店裡的走法走（第 1963 項）', () => {
  scenario('按下走路：地面從停著慢慢加速到店裡的步速', ({ given, when, then, and }) => {
    given('站著不動的人，地面停著', (w) => { w.m = newTreadmill(); w.v = [] })
    when('按下「走路」一秒', (w) => { go(w.m, PACE, 1, 0, () => w.v.push(w.m.v)) })
    then('第一格還很慢，不是一格就全速', (w) => { expect(w.v[0]).toBeGreaterThan(0); expect(w.v[0]).toBeLessThan(PACE * 0.1) })
    and('起步的時間過了就是店裡的步速，之後不再變快', (w) => {
      expect(w.v[Math.ceil(SET_OFF_S / FRAME)]).toBeCloseTo(PACE, 6)
      expect(Math.max(...w.v)).toBeLessThanOrEqual(PACE)
    })
    and('一秒退後的距離，是全速走一秒、少掉起步那一小段', (w) => { expect(w.m.gone).toBeCloseTo(PACE * (1 - SET_OFF_S / 2), 1) })
  })
  scenario('關掉走路：收步，一步比一步短，停住就不再動', ({ given, when, then, and }) => {
    given('走得正順的人', (w) => { w.m = newTreadmill(); go(w.m, PACE, 2); w.v = []; w.from = w.m.gone })
    when('關掉「走路」', (w) => { go(w.m, 0, 1, 0, () => w.v.push(w.m.v)) })
    then('地面慢慢停下來，不是一格就停', (w) => {
      expect(w.v[0]).toBeGreaterThan(PACE * 0.9)
      for (let k = 1; k < w.v.length; k++) expect(w.v[k]).toBeLessThanOrEqual(w.v[k - 1])
    })
    and('收步的時間過了就真的停住，不會慢慢滑', (w) => { expect(w.v[Math.ceil(PULL_UP_S / FRAME) + 1]).toBe(0) })
    and('收步走掉的距離，大約是半秒多一點走的一半', (w) => { expect(w.m.gone - w.from).toBeCloseTo((PACE * PULL_UP_S) / 2, 1) })
  })
  scenario('木轉台轉著，人往面向的那邊走', ({ given, when, then, and }) => {
    given('面向右邊（轉了四分之一圈）的人', (w) => { w.m = newTreadmill() })
    when('走一秒', (w) => { go(w.m, PACE, 1, Math.PI / 2) })
    then('走過的地面都在他面向的那邊', (w) => { expect(w.m.x).toBeCloseTo(w.m.gone, 6); expect(Math.abs(w.m.z)).toBeLessThan(1e-9) })
    and('轉了一圈回來，走過的長度照樣一直加上去', (w) => {
      const was = w.m.gone
      for (let k = 0; k < 120; k++) treadStep(w.m, PACE, PACE, (k / 120) * Math.PI * 2, FRAME)
      expect(w.m.gone - was).toBeCloseTo(PACE * 2, 6)
    })
  })
  scenario('畫面卡了一格：不會超過步速，也不會倒退', ({ given, when, then }) => {
    given('走得正順的人，跟正在收步的人', (w) => { w.a = newTreadmill(); go(w.a, PACE, 1); w.b = newTreadmill(); go(w.b, PACE, 1); go(w.b, 0, 0.3); w.was = [w.a.gone, w.b.gone] })
    when('下一格隔了十分之一秒，再下一格隔了一秒', (w) => { for (const dt of [0.1, 1]) { treadStep(w.a, PACE, PACE, 0, dt); treadStep(w.b, 0, PACE, 0, dt) } })
    then('都還在店裡的步速以內，收步的已經停住', (w) => {
      expect(w.a.v).toBe(PACE); expect(w.b.v).toBe(0)
      expect(w.a.gone).toBeGreaterThan(w.was[0]); expect(w.b.gone).toBeGreaterThanOrEqual(w.was[1])
    })
  })
  scenario('老闆在台上也走：手一前一後擺，擺到前面的那隻稍微抬起來', ({ given, then, and }) => {
    given('照店裡的步速走穩了的老闆', (w) => {
      const g = newGait()
      w.at = Array.from({ length: 240 }, () => {
        gaitStep(g, WALK_SPEED * FRAME, WALK_SPEED, FRAME)
        const r = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z } }, l = { ...r }
        handSwing(r, g, 1, false); handSwing(l, g, -1, false)
        return [r, l]
      }).slice(60)
    })
    then('一隻在前，另一隻就在後', (w) => { for (const [r, l] of w.at) expect(r.z + l.z).toBeCloseTo(0, 9) })
    and('往前的才抬，往後的垂著；前後各擺到店裡的那麼遠', (w) => {
      for (const [r, l] of w.at) { expect(r.y > 0).toBe(r.z > 0); expect(l.y > 0).toBe(l.z > 0) }
      expect(Math.max(...w.at.map(([r]: { z: number }[]) => r.z))).toBeCloseTo(0.08, 2)
    })
    and('走路往前傾一點，跑步傾得多', () => { expect(LEANT[0]).toBeGreaterThan(0.05); expect(LEANT[1]).toBeGreaterThan(LEANT[0] * 2) })
  })
})
