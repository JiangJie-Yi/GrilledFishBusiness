// The fish lantern over the doorway, hung level by its back (item 1622, the owner's 「中間的魚燈籠打橫放」「它需要有飄動感」): it floats in the
// street's air, its tail more than its head, more in the rain, never on one beat, and never so far it touches the eave or the beam; and the
// round lantern it hangs under (item 1648, the owner's 「原本圓形燈籠掛回去」), swinging a little and slowly on its ring, the fish a moment
// behind it (game/world/fishSway)
import { expect } from 'vitest'
import {
  FISH_LAG, FISH_SPAN, HANG, LANTERN_R, fishPose, fishPoseNew, fishWave, fishWaveNew, flapAt, lanternPose, lanternPoseNew, waveAt, waveUpAt,
  windAt, type FishPose, type LanternPose,
} from '@/game/world/fishSway'
import { feature, scenario } from './bdd'

const HZ = 30
/** its pose every 1/HZ s for `minutes` in the rain `rain` (0 .. 1) */
const run = (minutes: number, rain: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => fishPose(i / HZ, rain, fishPoseNew()))
/** the round lantern's, the same way */
const hung = (minutes: number, rain: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => lanternPose(i / HZ, rain, lanternPoseNew()))
/** (item 1686's typhoon) both in the hardest gust all the while: the fish turned on its chain and fluttering most, the lantern leant most */
const runGust = (minutes: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => fishPose(i / HZ, 1, fishPoseNew(), 1))
const hungGust = (minutes: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => lanternPose(i / HZ, 1, lanternPoseNew(), 1))
const DEG = Math.PI / 180
/** how far a point on it `x` along it (its own units) is carried sideways: turned on its chain, and its paper's wave; and up: rocked, and
 * its paper's ripple (what the street sees of it, its flank to it) */
const sideways = (x: number, p: FishPose) => -x * Math.sin(p.yaw) + waveAt(x, p)
const upward = (x: number, p: FishPose) => x * Math.sin(p.pitch) + waveUpAt(x, p)
const rms = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length)
/** when (s) `v` crosses 0 going up */
const ups = (v: number[]) => v.flatMap((x, i) => (i > 0 && v[i - 1] < 0 && x >= 0 ? [i / HZ] : []))

/** as it's hung (guestbar/lanterns' FISH_K: its own units to metres) and the room round it there, in metres from the eye it hangs by (the
 * middle rafter's underside over the doorway: the way in's x -0.12, 1.861 up, z 0.64), measured (item 1622: blender/facade.py's eave and
 * head beam as the game puts them up, blender/fishlantern.py's fish; item 1648, rays from round it in the game, tests/e2e/_space1648.mjs):
 * the next rafter toward its tail over its tail's top, 4.9 cm over it where its tail's top was under it (0.384 along it at the furthest),
 * and item 1648 hung the fish LOWERED (its own units) lower, under the round lantern (blender/fishlantern.py prints it); the middle
 * rafter's underside 6.7 mm lower over the round lantern's cap's back edge than at the eye (the eave sweeps up to the street); the head
 * beam's face 0.30 behind the eye (from 1.72 up: the round lantern's belly at 1.73), the door's frame under it 0.209 behind it (from 1.70
 * down, where the fish is now, 1.43 to 1.60); the six-leaf fitting 0.46 in front of it, 9 cm over it */
const K = 0.733125
/** (item 1648 with item 1713's red lantern under the doorway: the eye 0.22 further out, at z 0.86, 1.9205 up, where the swept-up eave's
 * middle rafter is 5.9 cm higher; a link more between the eye and the lantern's ring (all below it 0.023 lower); blender/facade.py's
 * rafters and boards as the game puts them up (its y 0.601 lower), tests/e2e/_frame1648.mjs): the next rafter toward the tail 0.214 over the
 * tail's top; the middle rafter's underside 2.05 cm lower over the top cap's back edge (the eave rising 22 degrees there, the cap leant in
 * a little more); the head beam's face 0.523 behind the eye, the door's frame 0.43; the red round lantern's paper (item 1713: under it,
 * x -0.12, its ring at 1.74, z 0.555; its belly 0.1063 round) at its furthest out in its own swing (0.0555 about its ring) 0.183 behind the
 * eye's upright; the eave's boards' edge 0.20 in front of it (the rafters under them end 3 cm short) */
const TAIL_UNDER = { x: 0.384, room: 0.214 }, BEHIND = 0.523, FRAME_BEHIND = 0.43, EAVE_AHEAD = 0.2
/** the eye (metres, the way in's frame) and the red lantern (item 1713, roundLantern.glb at the same scale K): its ring, how far it swings
 * about it at most (its own sway, more in a gust: 0.035 x 1.3 + 0.01), its paper's and caps' radius down from the ring (its own units,
 * blender/roundlantern.py's, measured off the model) */
const EYE = { y: 1.9205, z: 0.86 }, RED = { x: -0.12, ring: 1.74, z: 0.555, swing: 0.0555 }
const RED_PROFILE: [number, number][] = [[-0.198, 0.074], [-0.247, 0.076], [-0.288, 0.116], [-0.34, 0.138], [-0.385, 0.145], [-0.43, 0.141],
  [-0.482, 0.121], [-0.523, 0.08], [-0.572, 0.074]]
const redR = (y: number) => {
  for (let i = 1; i < RED_PROFILE.length; i++) {
    const [y0, r0] = RED_PROFILE[i - 1], [y1, r1] = RED_PROFILE[i]
    if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
  }
  return 0
}
/** how far in front of the red lantern's paper (metres, toward the street) a point at (x, y, z) in the way in's frame is, the red one swung
 * its furthest out, its paper within 3 cm up or down of it counted (beside it, further than 3 cm off its round: Infinity) */
const redGap = (x: number, y: number, z: number) => {
  let gap = Infinity
  for (let d = -0.03; d <= 0.0301; d += 0.005) {
    const ym = (y + d - RED.ring) / K, r = redR(ym), dx = Math.abs(x - RED.x) / K
    if (!r || dx > r + 0.03 / K) continue
    const front = RED.z + K * (Math.sqrt(Math.max(0, r * r - dx * dx)) - ym * Math.sin(RED.swing))
    gap = Math.min(gap, z - front)
  }
  return gap
}
const RAFTER_DIP = 0.0205
/** the fish's outline as blender/fishlantern.py makes it (its own units, from the eye, as it hangs still; its numbers printed): its body's
 * widest either side down its length (0.82 of its radius, on its middle line: x 0.56 t - 0.3024 along it), and the corners of its fins'
 * boxes (its breast and belly fins out on its flanks; its back's, its belly's and its tail in its middle) */
const BODY_RT: [number, number][] = [[0.02, 0.026], [0.06, 0.047], [0.12, 0.063], [0.2, 0.076], [0.3, 0.085], [0.4, 0.086], [0.5, 0.081],
  [0.6, 0.072], [0.7, 0.059], [0.8, 0.044], [0.9, 0.031], [0.96, 0.026], [1, 0.024]]
type P3 = [number, number, number]
const corners = (lo: P3, hi: P3): P3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]])
const flank = (lo: P3, hi: P3): P3[] => [...corners(lo, hi), ...corners([lo[0], lo[1], -hi[2]], [hi[0], hi[1], -lo[2]])]
const FISH_OUTLINE: { at: P3; fin: boolean }[] = [
  ...BODY_RT.flatMap(([t, r]) => [1, -1].map((s) => ({ at: [0.56 * t - 0.3024, HANG.body, s * 0.82 * r] as P3, fin: false }))),
  ...[...flank([-0.2072, -0.5921, 0.0411], [-0.0803, -0.5424, 0.0973]), ...flank([-0.056, -0.6104, 0.0224], [0.0446, -0.5679, 0.0388]),
    ...corners([0.238, -0.6154, 0], [0.433, -0.3854, 0]), ...corners([0.0784, -0.5945, 0], [0.1806, -0.5408, 0]),
    ...corners([0.0365, -0.4665, 0], [0.2013, -0.3846, 0])].map((at) => ({ at, fin: true })),
]
/** a point `q` (its own units) turned about the pivot at `py` up: about z by `rz`, then x by `rx`, then the upright by `ry` (three's 'YXZ'
 * Euler, as guestbar/lanterns turns the fish; the lantern's 'XYZ' with no turn about the upright is the same) */
const turned = (q: P3, py: number, rx: number, ry: number, rz: number): P3 => {
  let x = q[0], y = q[1] - py, z = q[2]
  ;[x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)]
  ;[y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)]
  ;[x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)]
  return [x, y + py, z]
}
/** how far toward the shop (`side` 1) or the street (-1) the fish reaches at its furthest just now (its own units, from the eye's
 * upright): each point of its outline turned on its chain about the loop it hangs from (its own sway on the lantern's lag), carried by the
 * lantern's lean and tip about the eye, and moved by its paper's wave there and (a fin's) its flutter, the most of it */
const reach = (p: FishPose, l: LanternPose, side: number) => {
  let most = -Infinity
  for (const { at, fin } of FISH_OUTLINE) {
    const f = turned(at, HANG.fish, l.fishLean - p.swing, p.yaw, l.fishTip + p.pitch)
    const q = turned(f, HANG.lantern, l.lean, 0, l.tip)
    most = Math.max(most, -side * q[2] + Math.abs(waveAt(at[0], p)) + (fin ? Math.abs(flapAt(at[0], 1, p)) : 0))
  }
  return most
}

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

  scenario<{ poses: FishPose[]; lantern: LanternPose[] }>('擺到最大也碰不到簷下的椽木、後面的門楣、門框與暖簾、前面的六葉金具、上面的圓燈籠',
    ({ given, then, and }) => {
      given('颱風天（最大的雨、最大的陣風）掛了三十分鐘', (w) => { w.poses = runGust(30); w.lantern = hungGust(30) })
      then('圓燈籠斜到最多時，頂蓋的邊離正上方的椽木還有 3 公分以上（椽底往店裡低一點）', (w) => {
        const tilt = Math.max(...w.lantern.map((l) => Math.hypot(l.lean, l.tip)))
        const top = HANG.lantern + (HANG.top - HANG.lantern) * Math.cos(tilt) + LANTERN_R.cap * Math.sin(tilt)
        expect(-top * K - RAFTER_DIP).toBeGreaterThanOrEqual(0.03)
      })
      and('尾巴頂端抬得最高時（燈籠斜、翹起加上魚身的起伏），離上面的椽木還有 3 公分以上', (w) => {
        const rise = Math.max(...w.poses.map((p, i) => upward(TAIL_UNDER.x, p)
          + TAIL_UNDER.x * Math.abs(Math.sin(w.lantern[i].tip + w.lantern[i].fishTip))))
        expect(TAIL_UNDER.room - rise * K).toBeGreaterThanOrEqual(0.03)
      })
      and('背上的鰭翹到最高時，離燈籠底蓋還有 3 公分以上（底蓋 6.6 公分寬，鰭從吊點後面才起）', (w) => {
        const rise = Math.max(...w.poses.map((p, i) => LANTERN_R.cap * Math.abs(Math.sin(p.pitch + w.lantern[i].fishTip))
          + Math.abs(waveUpAt(LANTERN_R.cap, p))))
        expect((HANG.foot - HANG.fin - rise) * K).toBeGreaterThanOrEqual(0.03)
      })
      and('圓燈籠的肚子擺到最往店裡，離門頭橫梁的面還有 15 公分以上；它下半在門框前，離門框也有 10 公分以上', (w) => {
        const lean = Math.max(...w.lantern.map((l) => Math.abs(l.lean)))
        expect(BEHIND - (LANTERN_R.belly + (HANG.lantern - HANG.lanternMid) * Math.sin(lean)) * K).toBeGreaterThanOrEqual(0.15)
        // (its paper where the frame's top is, 1.70 up: 3.76 cm (its own units) under its belly, its radius there)
        const under = 0.0376, f = Math.asin(under / 0.125), r = LANTERN_R.belly * Math.cos(f)
        expect(FRAME_BEHIND - (r + (HANG.lantern - HANG.lanternMid + under) * Math.sin(lean)) * K).toBeGreaterThanOrEqual(0.1)
      })
      and('魚在紅色圓燈籠（第 1713 項）前面：魚的每一點（連紙的起伏與鰭抖）離紅燈籠擺到最往街上的紙還有 3 公分以上', (w) => {
        let least = Infinity
        w.poses.forEach((p, i) => {
          const l = w.lantern[i]
          for (const { at, fin } of FISH_OUTLINE) {
            const f = turned(at, HANG.fish, l.fishLean - p.swing, p.yaw, l.fishTip + p.pitch)
            const q = turned(f, HANG.lantern, l.lean, 0, l.tip)
            const give = Math.abs(waveAt(at[0], p)) + (fin ? Math.abs(flapAt(at[0], 1, p)) : 0)
            least = Math.min(least, redGap(-0.12 + K * q[0], EYE.y + K * q[1], EYE.z + K * (q[2] - give)))
          }
        })
        expect(least).toBeGreaterThanOrEqual(0.03)
      })
      and('最往街上的一點還在屋簷底下，離簷口 2 公分以上（不淋雨）', (w) => {
        const ahead = Math.max(...w.poses.map((p, i) => reach(p, w.lantern[i], -1))) * K
        expect(EAVE_AHEAD - ahead).toBeGreaterThanOrEqual(0.02)
      })
    })
})

feature('魚燈上的圓燈籠在環上輕輕擺，魚慢它一拍（第 1648 項）', () => {
  scenario<{ dry: LanternPose[]; wet: LanternPose[] }>('又慢又小：燈籠比魚重，紙糊在竹骨上', ({ given, then, and }) => {
    given('同一段二十分鐘，一次晴天、一次下大雨', (w) => { w.dry = hung(20, 0); w.wet = hung(20, 1) })
    then('晴天往店裡、往街上傾不超過 2 度，左右不超過 1.5 度', (w) => {
      expect(Math.max(...w.dry.map((l) => Math.abs(l.lean)))).toBeLessThanOrEqual(2 * DEG)
      expect(Math.max(...w.dry.map((l) => Math.abs(l.tip)))).toBeLessThanOrEqual(1.5 * DEG)
    })
    and('下最大的雨也不超過 3.5 度', (w) => {
      expect(Math.max(...w.wet.map((l) => Math.hypot(l.lean, l.tip)))).toBeLessThanOrEqual(3.5 * DEG)
    })
    and('擺得最快也不到每秒 3 度（不抖）', (w) => {
      for (const ls of [w.dry, w.wet]) {
        const fast = Math.max(...ls.slice(1).map((l, i) => Math.hypot(l.lean - ls[i].lean, l.tip - ls[i].tip) * HZ))
        expect(fast).toBeLessThan(3 * DEG)
      }
    })
    and('比魚自己的擺小：燈籠的傾斜不到魚在鏈上晃的一半（平均）', (w) => {
      const fish = run(20, 0)
      expect(rms(w.dry.map((l) => l.lean))).toBeLessThan(0.5 * rms(fish.map((p) => Math.hypot(p.swing, p.pitch))) + 1e-9)
    })
    and('一直在動：任何十秒裡，燈籠底都至少移動 2 毫米', (w) => {
      const foot = (HANG.lantern - HANG.foot) * K
      for (let i = 0; i + 10 * HZ <= w.dry.length; i += 5 * HZ) {
        const s = w.dry.slice(i, i + 10 * HZ), lean = s.map((l) => l.lean), tip = s.map((l) => l.tip)
        const moved = foot * Math.hypot(Math.max(...lean) - Math.min(...lean), Math.max(...tip) - Math.min(...tip))
        expect(moved, `${i / HZ} 秒起`).toBeGreaterThanOrEqual(0.002)
      }
    })
    and('下雨時擺得比晴天多五成以上', (w) => {
      expect(rms(w.wet.map((l) => l.lean)) / rms(w.dry.map((l) => l.lean))).toBeGreaterThanOrEqual(1.5)
      expect(rms(w.wet.map((l) => l.tip)) / rms(w.dry.map((l) => l.tip))).toBeGreaterThanOrEqual(1.5)
    })
  })

  scenario<{ ls: LanternPose[] }>('魚掛在燈籠下，跟著燈籠，慢它一拍', ({ given, then, and }) => {
    given('晴天掛了五分鐘', (w) => { w.ls = hung(5, 0) })
    then('魚（連燈籠）傾的角度，就是燈籠 FISH_LAG 秒前的角度', (w) => {
      const was = lanternPoseNew()
      w.ls.forEach((l, i) => {
        lanternPose(i / HZ - FISH_LAG, 0, was)
        expect(l.lean + l.fishLean).toBeCloseTo(was.lean, 12)
        expect(l.tip + l.fishTip).toBeCloseTo(was.tip, 12)
      })
    })
    and('燈籠擺過中線以後，魚晚 0.3 到 1 秒才擺過', (w) => {
      const lantern = ups(w.ls.map((l) => l.lean)), fish = ups(w.ls.map((l) => l.lean + l.fishLean))
      expect(lantern.length).toBeGreaterThan(20)
      for (const t of lantern.slice(0, -2)) {
        const next = fish.find((f) => f > t)!
        expect(next - t, `${t.toFixed(1)} 秒`).toBeGreaterThanOrEqual(0.3)
        expect(next - t, `${t.toFixed(1)} 秒`).toBeLessThanOrEqual(1)
      }
    })
    and('魚離燈籠的角度不大：下最大的雨，比燈籠多傾的也不超過 1.5 度', () => {
      const wet = hung(10, 1)
      expect(Math.max(...wet.map((l) => Math.hypot(l.fishLean, l.fishTip)))).toBeLessThanOrEqual(1.5 * DEG)
    })
    and('燈籠跟魚吹的是同一陣風', (w) => {
      w.ls.slice(0, 300).forEach((_, i) => expect(fishPose(i / HZ, 0, fishPoseNew()).wind).toBeCloseTo(windAt(i / HZ, 0), 12))
    })
  })
})
