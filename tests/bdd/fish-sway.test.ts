// The fish lantern over the doorway, hung level by its back (item 1622, the owner's 「中間的魚燈籠打橫放」「它需要有飄動感」): it floats in the
// street's air, its tail more than its head, more in the rain, never on one beat, and never so far it touches the eave or the beam
// (game/world/fishSway)
import { expect } from 'vitest'
import { FISH_REACH, FISH_SPAN, fishPose, fishPoseNew, fishWave, fishWaveNew, waveAt, waveUpAt, type FishPose } from '@/game/world/fishSway'
import { feature, scenario } from './bdd'

const HZ = 30
/** its pose every 1/HZ s for `minutes` in the rain `rain` (0 .. 1) */
const run = (minutes: number, rain: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => fishPose(i / HZ, rain, fishPoseNew()))
/** how far a point on it `x` along it (its own units) is carried sideways: turned on its chain, and its paper's wave; and up: rocked, and
 * its paper's ripple (what the street sees of it, its flank to it) */
const sideways = (x: number, p: FishPose) => -x * Math.sin(p.yaw) + waveAt(x, p)
const upward = (x: number, p: FishPose) => x * Math.sin(p.pitch) + waveUpAt(x, p)
const rms = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length)
/** when (s) `v` crosses 0 going up */
const ups = (v: number[]) => v.flatMap((x, i) => (i > 0 && v[i - 1] < 0 && x >= 0 ? [i / HZ] : []))

/** as it's hung (guestbar/lanterns' FISH_K: its own units to metres) and the room round it there, in metres from the eye it hangs by (the
 * middle rafter's underside over the doorway: the way in's x -0.12, 1.861 up, z 0.64), measured (item 1622: blender/facade.py's eave and
 * head beam as the game puts them up, blender/fishlantern.py's fish): the next rafter toward its tail over its tail's top, 4.9 cm over it
 * where its tail's top is under it (0.384 along it at the furthest); the head beam's face 0.30 behind the eye; the six-leaf fitting 0.46
 * in front of it, 9 cm over it; the fish's widest its breast fins' tips, 0.0973 either side; its foot (its tail's) 0.3087 under the eye */
const K = 0.733125
const TAIL_UNDER = { x: 0.384, room: 0.049 }, BEHIND = 0.3, AHEAD = 0.464, HALF = 0.0973, DEEP = 0.3087

feature('門口正中的魚燈隨風飄動', () => {
  scenario<{ poses: FishPose[] }>('魚燈的尾巴擺得比頭多', ({ given, then, and }) => {
    given('晴天掛了二十分鐘', (w) => { w.poses = run(20, 0) })
    then('尾巴尖橫著擺的幅度至少是頭的 1.4 倍', (w) => {
      const head = rms(w.poses.map((p) => sideways(FISH_SPAN.head, p))), tail = rms(w.poses.map((p) => sideways(FISH_SPAN.tail, p)))
      expect(tail / head).toBeGreaterThanOrEqual(1.4)
    })
    and('魚身自己的波浪，尾巴至少是頭的 3 倍（頭穩、尾巴游）', (w) => {
      const head = rms(w.poses.map((p) => waveAt(FISH_SPAN.head, p))), tail = rms(w.poses.map((p) => waveAt(FISH_SPAN.tail, p)))
      expect(tail / head).toBeGreaterThanOrEqual(3)
    })
    and('掛的地方不動：魚身在吊點的波浪是零', (w) => {
      for (const p of w.poses.slice(0, 600)) expect(Math.abs(waveAt(0, p))).toBeLessThan(1e-9)
    })
  })

  scenario<{ poses: FishPose[] }>('魚身的波浪從頭傳到尾，像鯉魚旗', ({ given, then }) => {
    given('晴天掛了五分鐘', (w) => { w.poses = run(5, 0) })
    then('魚身前段每次擺過中線以後，後段晚 0.4 到 1.2 秒才跟著擺過', (w) => {
      const front = ups(w.poses.map((p) => waveAt(0.15, p))), back = ups(w.poses.map((p) => waveAt(0.35, p)))
      expect(front.length).toBeGreaterThan(50)
      for (const t of front.slice(0, -2)) {
        const next = back.find((b) => b > t)!
        expect(next - t, `${t.toFixed(1)} 秒`).toBeGreaterThanOrEqual(0.4)
        expect(next - t, `${t.toFixed(1)} 秒`).toBeLessThanOrEqual(1.2)
      }
    })
  })

  scenario<{ poses: FishPose[] }>('魚身彎的樣子跟算的一致：每一點的位移與斜率', ({ given, then }) => {
    given('晴天掛了一分鐘', (w) => { w.poses = run(1, 0) })
    then('一次算出的橫移、上下與兩個斜率，跟分開算的相同（斜率是位移沿魚身的變化）', (w) => {
      const v = fishWaveNew(), h = 1e-5
      for (const p of w.poses.filter((_, i) => i % 97 === 0)) {
        for (const x of [-0.29, -0.15, -0.02, 0.02, 0.1, 0.25, 0.4]) {
          fishWave(x, p, v)
          expect(v.side).toBeCloseTo(waveAt(x, p), 12)
          expect(v.up).toBeCloseTo(waveUpAt(x, p), 12)
          expect(v.sideSlope).toBeCloseTo((waveAt(x + h, p) - waveAt(x - h, p)) / (2 * h), 5)
          expect(v.upSlope).toBeCloseTo((waveUpAt(x + h, p) - waveUpAt(x - h, p)) / (2 * h), 5)
        }
      }
    })
  })

  scenario<{ dry: FishPose[]; wet: FishPose[] }>('下雨時擺得比晴天多', ({ given, then, and }) => {
    given('同一段時間，一次晴天、一次下大雨', (w) => { w.dry = run(10, 0); w.wet = run(10, 1) })
    then('轉、晃、翹、尾巴擺，雨天都至少多五成', (w) => {
      for (const f of [(p: FishPose) => p.yaw, (p: FishPose) => p.swing, (p: FishPose) => p.pitch, (p: FishPose) => sideways(FISH_SPAN.tail, p),
        (p: FishPose) => upward(FISH_SPAN.tail, p)])
        expect(rms(w.wet.map(f)) / rms(w.dry.map(f))).toBeGreaterThanOrEqual(1.5)
    })
    and('小雨介於兩者之間', (w) => {
      const mid = run(10, 0.5), f = (p: FishPose) => p.yaw
      expect(rms(mid.map(f))).toBeGreaterThan(rms(w.dry.map(f)))
      expect(rms(mid.map(f))).toBeLessThan(rms(w.wet.map(f)))
    })
  })

  scenario<{ poses: FishPose[] }>('不是單一的固定節奏', ({ given, then, and }) => {
    given('晴天掛了二十分鐘', (w) => { w.poses = run(20, 0) })
    then('轉回中間的間隔有長有短，最長的至少是最短的 1.5 倍', (w) => {
      const at = ups(w.poses.map((p) => p.yaw)), gaps = at.slice(1).map((t, i) => t - at[i])
      expect(gaps.length).toBeGreaterThan(20)
      expect(Math.max(...gaps) / Math.min(...gaps)).toBeGreaterThanOrEqual(1.5)
    })
    and('有陣風也有平靜的時候：風最大時至少是最小時的 2 倍，二十秒裡最大的轉動有大有小（差 1.5 倍以上）', (w) => {
      const wind = w.poses.map((p) => p.wind)
      expect(Math.max(...wind) / Math.min(...wind)).toBeGreaterThanOrEqual(2)
      const peaks = Array.from({ length: 60 }, (_, m) => Math.max(...w.poses.slice(m * 20 * HZ, (m + 1) * 20 * HZ).map((p) => Math.abs(p.yaw))))
      expect(Math.max(...peaks) / Math.min(...peaks)).toBeGreaterThanOrEqual(1.5)
    })
    and('一直在動：任何十秒裡尾巴尖都橫著擺過至少 1 公分', (w) => {
      const tail = w.poses.map((p) => sideways(FISH_SPAN.tail, p) * K)
      for (let i = 0; i + 10 * HZ <= tail.length; i += 5 * HZ) {
        const s = tail.slice(i, i + 10 * HZ)
        expect(Math.max(...s) - Math.min(...s), `${i / HZ} 秒起`).toBeGreaterThanOrEqual(0.01)
      }
    })
    and('從街上看（魚的側面朝街）也看得出在動：任何十秒裡尾巴尖都上下擺過至少 1 公分', (w) => {
      const tail = w.poses.map((p) => upward(FISH_SPAN.tail, p) * K)
      for (let i = 0; i + 10 * HZ <= tail.length; i += 5 * HZ) {
        const s = tail.slice(i, i + 10 * HZ)
        expect(Math.max(...s) - Math.min(...s), `${i / HZ} 秒起`).toBeGreaterThanOrEqual(0.01)
      }
    })
  })

  scenario<{ poses: FishPose[] }>('擺到最大也碰不到簷下的椽木、後面的門楣與暖簾、前面的六葉金具', ({ given, then, and }) => {
    given('下最大的雨掛了三十分鐘', (w) => { w.poses = run(30, 1) })
    then('尾巴頂端抬得最高時（翹起加上魚身的起伏），離上面的椽木還有 1 公分以上', (w) => {
      const rise = Math.max(...w.poses.map((p) => upward(TAIL_UNDER.x, p)))
      expect(TAIL_UNDER.room - rise * K).toBeGreaterThanOrEqual(0.01)
    })
    and('最往店裡的一點，離門楣的面還有 5 公分以上（暖簾在門楣後面）', (w) => {
      const yaw = Math.max(...w.poses.map((p) => Math.abs(p.yaw))), swing = Math.max(...w.poses.map((p) => Math.abs(p.swing)))
      const back = (HALF + Math.max(FISH_SPAN.tail, -FISH_SPAN.head) * Math.sin(yaw) + DEEP * Math.sin(swing) + FISH_REACH) * K
      expect(BEHIND - back).toBeGreaterThanOrEqual(0.05)
    })
    and('最往街上的一點，離六葉金具還有 20 公分以上（它又比吊點高）', (w) => {
      const yaw = Math.max(...w.poses.map((p) => Math.abs(p.yaw))), swing = Math.max(...w.poses.map((p) => Math.abs(p.swing)))
      const ahead = (HALF + Math.max(FISH_SPAN.tail, -FISH_SPAN.head) * Math.sin(yaw) + DEEP * Math.sin(swing) + FISH_REACH) * K
      expect(AHEAD - ahead).toBeGreaterThanOrEqual(0.2)
    })
  })
})
