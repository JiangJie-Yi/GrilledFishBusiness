import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { CamFlight, CARRY, FLY_MAX, FLY_MIN, LIFT_MAX, OVERSHOOT_MAX, POS_EASE, STEP_MAX, flightSeconds, lookAlong } from '@/scene/interact/camFlight'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** a flight from the overview's camera to the grill's (as measured in the game), and a hop between two views in the room */
const LONG = () => new CamFlight().start(V(18.97, 13.19, 2.91), V(1.27, -0.4, -0.6), 35, V(3.75, 2.7, 5.18), V(0, -0.2, 0), 40)
const HOP = () => new CamFlight().start(V(-3.15, 1.94, -1.96), V(-6.1, 1.46, -2.42), 35, V(-1.27, 1.89, -0.91), V(-3.96, 1.16, -4.62), 40)
const pos = new THREE.Vector3(), look = new THREE.Vector3()

feature('切換視角時鏡頭怎麼飛（第 1473 項）', () => {
  scenario('近的視角飛得快、遠的飛得久，都在店主說的 0.8～1 秒之間', ({ then, and }) => {
    then('兩公尺的一小步比二十公尺的長途快', () => { expect(flightSeconds(2)).toBeLessThan(flightSeconds(20)) })
    and('任何距離都在 0.8～1 秒之間', () => {
      for (const d of [0, 0.5, 2, 5, 10, 24, 60]) {
        expect(flightSeconds(d)).toBeGreaterThanOrEqual(FLY_MIN)
        expect(flightSeconds(d)).toBeLessThanOrEqual(FLY_MAX)
      }
    })
    and('量到的兩段飛行：店內一小步不到 0.85 秒，總覽飛到灶台將近 1 秒', () => {
      expect(HOP().seconds).toBeLessThan(0.85)
      expect(LONG().seconds).toBeGreaterThan(0.95)
    })
  })

  scenario('鏡頭從靜止起步，速度在中間以前最快，落地收得長、慢慢停住', ({ then, and }) => {
    then('起點與終點', () => { expect(POS_EASE(0)).toBe(0); expect(POS_EASE(1)).toBe(1) })
    and('起步與落地時幾乎不動', () => {
      expect(POS_EASE(0.03) / 0.03).toBeLessThan(0.25)
      expect((1 - POS_EASE(0.97)) / 0.03).toBeLessThan(0.25)
    })
    and('最快的那一刻在一半以前', () => {
      let best = 0, at = 0
      for (let u = 0.01; u < 1; u += 0.01) { const v = POS_EASE(u + 0.005) - POS_EASE(u - 0.005); if (v > best) { best = v; at = u } }
      expect(at).toBeLessThan(0.5)
      expect(at).toBeGreaterThan(0.2)
    })
    and('一路往前，不倒退', () => { let was = 0; for (let u = 0; u <= 1.0001; u += 0.01) { const e = POS_EASE(u); expect(e).toBeGreaterThanOrEqual(was - 1e-9); was = e } })
  })

  scenario('視線比鏡頭先轉一點（預備），最後多轉一點點再定住（餘勢）', ({ given, then, and }) => {
    then('前半段，視線總是比鏡頭走得前面', () => { for (const u of [0.1, 0.2, 0.3, 0.4, 0.5]) expect(lookAlong(u, 0)).toBeGreaterThan(POS_EASE(u)) })
    given('一段長途飛行', (w) => { w.f = LONG() })
    and('視線會越過目標一點點（超過半公分），但不超過 5 公分', (w) => {
      const f = w.f as CamFlight, dir = f.toLook.clone().sub(f.fromLook), len = dir.length()
      dir.normalize()
      let most = -Infinity
      for (let u = 0.5; u < 1; u += 0.002) { f.at(u, pos, look); most = Math.max(most, look.clone().sub(f.toLook).dot(dir)) }
      expect(most).toBeGreaterThan(0.005)
      expect(most).toBeLessThanOrEqual(OVERSHOOT_MAX + 1e-6)
      expect(len).toBeGreaterThan(1)
    })
    and('最後停在目標上', (w) => {
      const f = w.f as CamFlight
      f.at(1, pos, look)
      expect(pos.distanceTo(f.to)).toBeLessThan(1e-9)
      expect(look.distanceTo(f.toLook)).toBeLessThan(1e-9)
    })
  })

  scenario('中途走一段往上的弧線（像搖臂），不是直線穿過吊燈的高度', ({ given, then, and }) => {
    given('同樣高度的兩個視角之間', (w) => { w.f = new CamFlight().start(V(0, 2, 0), V(0, 1, -3), 40, V(6, 2, 0), V(6, 1, -3), 40) })
    then('飛到一半時比兩頭都高', (w) => { const f = w.f as CamFlight; f.at(0.5, pos, look); expect(pos.y).toBeGreaterThan(2.3) })
    and('升起的高度有上限', () => { const f = LONG(); expect(f.lift).toBeLessThanOrEqual(LIFT_MAX) })
    and('直直往上飛（沒有水平移動）就不多繞', () => {
      const f = new CamFlight().start(V(0, 2, 0), V(0, 0, -3), 40, V(0, 10, 0), V(0, 0, -3), 40)
      expect(f.lift).toBe(0)
    })
  })

  scenario('焦距跟著鏡頭的移動一起變，同時到位', ({ given, then, and }) => {
    given('從 35 度的鏡頭飛到 40 度的', (w) => { w.f = LONG() })
    then('飛到一半，焦距也在兩者之間', (w) => { const fov = (w.f as CamFlight).at(0.5, pos, look); expect(fov).toBeGreaterThan(35); expect(fov).toBeLessThan(40) })
    and('鏡頭到了，焦距也剛好到', (w) => { expect((w.f as CamFlight).at(1, pos, look)).toBe(40) })
  })

  scenario('飛到一半換別的視角：接著原本的方向與速度，不先停下來再起步', ({ given, when, then, and }) => {
    given('鏡頭正以每秒 5 公尺往 +x 飛', (w) => { w.v = V(5, 0, 0) })
    when('這時換了一個在 -z 方向的視角', (w) => { w.f = new CamFlight().start(V(0, 2, 0), V(0, 1, -3), 40, V(0, 2, -8), V(0, 1, -11), 40, w.v, V(5, 0, 0)) })
    then('剛起飛的那一下仍往 +x 走，速度是原本的一部分', (w) => {
      const f = w.f as CamFlight
      f.step(0.01, pos, look)
      const vx = pos.x / 0.01
      expect(vx).toBeGreaterThan(5 * CARRY * 0.9)
      expect(vx).toBeLessThanOrEqual(5 * CARRY * 1.01)
    })
    and('最後仍停在新的視角上', (w) => {
      const f = w.f as CamFlight
      for (let i = 0; i < 200 && !f.done; i++) f.step(1 / 60, pos, look)
      expect(f.done).toBe(true)
      expect(pos.distanceTo(f.to)).toBeLessThan(1e-9)
      expect(look.distanceTo(f.toLook)).toBeLessThan(1e-9)
    })
  })

  scenario('換視角的那一格很長（畫面卡了一下）：鏡頭照樣慢慢起步，不直接跳到半路', ({ given, when, then, and }) => {
    given('從總覽飛往火烤灶台', (w) => { w.f = LONG() })
    when('第一格就花了 0.3 秒', (w) => { (w.f as CamFlight).step(0.3, pos, look) })
    then('只往前走了一格的份（STEP_MAX，1/20 秒）', (w) => {
      const f = w.f as CamFlight
      expect(STEP_MAX).toBeLessThanOrEqual(1 / 20)
      const moved = pos.distanceTo(f.from) / f.from.distanceTo(f.to)
      expect(moved).toBeLessThan(POS_EASE(STEP_MAX / f.seconds) + 0.01)
      expect(moved).toBeLessThan(0.02)
    })
    and('之後照常一格一格飛到，總共的飛行時間不變', (w) => {
      const f = w.f as CamFlight
      let frames = 1
      for (; frames < 400 && !f.done; frames++) f.step(1 / 60, pos, look)
      expect(f.done).toBe(true)
      expect(pos.distanceTo(f.to)).toBeLessThan(1e-9)
      expect(STEP_MAX + (frames - 1) / 60).toBeGreaterThanOrEqual(f.seconds - 1e-9)
      expect(STEP_MAX + (frames - 2) / 60).toBeLessThan(f.seconds)
    })
  })

  scenario('已經在那個視角上：不用飛', ({ then }) => {
    then('同一個位置、同一個鏡頭就不起飛', () => {
      const f = new CamFlight().start(V(1, 2, 3), V(0, 0, 0), 40, V(1, 2, 3), V(0, 0, 0), 40)
      expect(f.still).toBe(true)
    })
  })
})
