import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GATE_SWING, SQUEEZE, inLeafWay, leafTo, springShut, squeezeAt } from '@/game/staff/gateSwing'
import { BAR_GATES } from '@/shops/grill/bar'

// (item 1508) The gate by the drinks' fridges: its leaf swings out to the floor only, held open while anyone's in its way back, and bounces off a
// stop on the kitchen's side; the owner squeezes through the narrow way inside it. The bar's units; a frame a sixtieth of a second.
const FRAME = 1 / 60
/** roasting/barGate's hinge spring */
const K = 64, C = 8
const SIDE = BAR_GATES[1]

feature('飲料櫃旁的閘門只往外場開', () => {
  scenario('不論從哪一邊走來，門板都往外場那一邊開', ({ given, when, then, and }) => {
    given('飲料櫃旁的閘門（只往外開）', (w) => { w.gate = SIDE })
    when('有人從廚房走來，也有人從外場走來', (w) => {
      w.fromKitchen = leafTo(1, w.gate.end, 1.4, w.gate.out)
      w.fromFloor = leafTo(-1, w.gate.end, 1.4, w.gate.out)
    })
    then('兩次都轉向外場那一邊（角度的正負跟 end 一樣）', (w) => {
      expect(Math.sign(w.fromKitchen)).toBe(w.gate.end)
      expect(Math.sign(w.fromFloor)).toBe(w.gate.end)
    })
    and('開到 90 度，正對著門口，不往走道中線斜（第 1609 項以前開到 1.65 弧度，再多就轉進柱子：tests/bdd/gate-leaf）', (w) => {
      expect(Math.abs(w.fromFloor)).toBeCloseTo(Math.PI / 2, 9)
    })
  })
  scenario('櫃檯尾的閘門照舊：從外場走來的人推開時往廚房開', ({ given, when, then }) => {
    given('櫃檯尾的閘門（兩邊都能開）', (w) => { w.gate = BAR_GATES[0] })
    when('有人從外場走來', (w) => { w.to = leafTo(-1, w.gate.end, 1.4, w.gate.out) })
    then('往廚房那一邊開', (w) => { expect(Math.sign(w.to)).toBe(-w.gate.end) })
  })
})

feature('門板等人走出它掃過的範圍才回彈', () => {
  scenario('老闆剛走出門板、還在它回彈的路上：門板撐著', ({ given, when, then }) => {
    given('門板往外開到底，長 0.55', (w) => { w.open = SIDE.out ?? 0; w.leaf = SIDE.leaf })
    when('老闆在外場那一邊，離鉸鏈 0.6（沿門板方向 0.1、往外 0.59）', (w) => { w.held = inLeafWay(0.1, 0.59, w.open, w.leaf) })
    then('門板不放', (w) => { expect(w.held).toBe(true) })
  })
  scenario('走遠了才放手', ({ given, when, then }) => {
    given('門板往外開到底，長 0.55', (w) => { w.open = SIDE.out ?? 0; w.leaf = SIDE.leaf })
    when('老闆離鉸鏈超過門板長再加半個身體', (w) => { w.held = inLeafWay(0.1, w.leaf + GATE_SWING.body + 0.01, w.open, w.leaf) })
    then('門板可以回彈', (w) => { expect(w.held).toBe(false) })
  })
  scenario('在門板另一邊（廚房裡）走遠的人不會撐著門', ({ given, when, then }) => {
    given('門板往外開', (w) => { w.open = SIDE.out ?? 0; w.leaf = SIDE.leaf })
    when('有人在廚房那一邊、離門線超過半個身體', (w) => { w.held = inLeafWay(0.2, -(GATE_SWING.body + 0.05), w.open, w.leaf) })
    then('不算擋在門板回彈的路上', (w) => { expect(w.held).toBe(false) })
  })
})

feature('只往外開的門板回彈時不會撞進廚房', () => {
  scenario('放手後彈回關上，碰到廚房那一邊的擋塊就彈回來，最後停在關上', ({ given, when, then, and }) => {
    given('門板開在外場那一邊，開到底', (w) => { w.s = { ang: SIDE.end * (SIDE.out ?? 0), vel: 0 }; w.stop = SIDE.end })
    when('放手 3 秒', (w) => {
      w.most = 0
      w.taps = 0
      for (let t = 0; t < 3; t += FRAME) {
        if (springShut(w.s, FRAME, K, C, w.stop)) w.taps++
        w.most = Math.max(w.most, -w.s.ang * w.stop)
      }
    })
    then('從來沒有轉過關上的位置進到廚房那一邊', (w) => { expect(w.most).toBeLessThanOrEqual(0) })
    and('有撞到擋塊（關門的聲音）', (w) => { expect(w.taps).toBeGreaterThan(0) })
    and('最後停在關上', (w) => { expect(Math.abs(w.s.ang)).toBeLessThan(0.01) })
  })
  scenario('兩邊都能開的門板照舊會擺過頭再回來', ({ given, when, then }) => {
    given('門板開在一邊 1.4', (w) => { w.s = { ang: 1.4, vel: 0 } })
    when('放手 1 秒', (w) => {
      w.over = 0
      for (let t = 0; t < 1; t += FRAME) { springShut(w.s, FRAME, K, C, 0); w.over = Math.max(w.over, -w.s.ang) }
    })
    then('擺過關上的位置一點', (w) => { expect(w.over).toBeGreaterThan(0.05) })
  })
})

feature('老闆穿過飲料櫃旁閘門內的窄道時收肚子', () => {
  scenario('在外場離門遠的地方、走進廚房很深以後都不收', ({ given, then, and }) => {
    given('窄道的範圍', (w) => { w.at = (s: number) => squeezeAt(s, 0) })
    then('外場那一邊、門板外面不收', (w) => { expect(w.at(SQUEEZE.from - 0.01)).toBe(0) })
    and('走過根莖袋的木箱以後不收', (w) => { expect(w.at(SQUEEZE.to + 0.01)).toBe(0) })
  })
  scenario('門口與盤架、根莖袋之間整段都收好', ({ given, then, and }) => {
    given('窄道的範圍', (w) => { w.at = (s: number) => squeezeAt(s, 0) })
    then('門板旁邊（門線外 0.3）已經收好', (w) => { expect(w.at(-0.3)).toBeCloseTo(1, 5) })
    and('門線、根莖袋、木箱旁邊都收好', (w) => { for (const s of [0, 0.2, 0.4, 0.6, 0.85]) expect(w.at(s)).toBeCloseTo(1, 5) })
    and('偏離走道中線太遠不算', (w) => { expect(squeezeAt(0.3, SQUEEZE.half + 0.01)).toBe(0) })
  })
  scenario('收與放都是慢慢來，沒有一格跳完', ({ given, when, then }) => {
    given('窄道的範圍', (w) => { w.at = (s: number) => squeezeAt(s, 0) })
    when('每 1 公分量一次', (w) => {
      w.jump = 0
      for (let s = SQUEEZE.from - 0.1; s < SQUEEZE.to + 0.1; s += 0.01) w.jump = Math.max(w.jump, Math.abs(w.at(s + 0.01) - w.at(s)))
    })
    then('相鄰兩處差不到 0.15', (w) => { expect(w.jump).toBeLessThan(0.15) })
  })
})
