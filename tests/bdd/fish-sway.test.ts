// The fish lantern at the way in, hung level by its back (item 1622, the owner's 「中間的魚燈籠打橫放」「它需要有飄動感」): it floats in the
// street's air, its tail more than its head, more in the rain, never on one beat, and never so far it touches the eave or the beam; and over
// the doorway's middle the round 焼魚 lantern on the middle rafter (item 1648, the owner's 「原本圓形燈籠掛回去」), swinging a little and
// slowly; (item 1748, the owner's 「居酒屋燈籠拿掉，把魚換上去掛」) item 1713's red one taken away, the fish hung on the loop at the 焼魚
// one's foot in its place, swinging with it, turned and swung less than on a rafter of its own (fishSway's UNDER_YAW, UNDER_SWING)
// (game/world/fishSway)
import { expect } from 'vitest'
import {
  FISH_SPAN, HANG, LANTERN_R, UNDER_YAW, fishPose, fishPoseNew, fishWave, fishWaveNew, flapAt, lanternPose, lanternPoseNew, waveAt, waveUpAt, windAt,
  type FishPose, type LanternPose,
} from '@/game/world/fishSway'
import { feature, scenario } from './bdd'

const HZ = 30
/** its pose every 1/HZ s for `minutes` in the rain `rain` (0 .. 1) */
const run = (minutes: number, rain: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => fishPose(i / HZ, rain, fishPoseNew()))
/** the two lanterns', the same way */
const hung = (minutes: number, rain: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => lanternPose(i / HZ, rain, lanternPoseNew()))
/** (item 1686's typhoon) in the hardest gust all the while: the fish turned on its chain and fluttering most, the lanterns leant most */
const runGust = (minutes: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => fishPose(i / HZ, 1, fishPoseNew(), 1))
const hungGust = (minutes: number) => Array.from({ length: HZ * 60 * minutes }, (_, i) => lanternPose(i / HZ, 1, lanternPoseNew(), 1))
const DEG = Math.PI / 180
/** how far a point on it `x` along it (its own units) is carried sideways: turned on its chain, and its paper's wave; and up: rocked, and
 * its paper's ripple (what the street sees of it, its flank to it) */
const sideways = (x: number, p: FishPose) => -x * Math.sin(p.yaw) + waveAt(x, p)
const upward = (x: number, p: FishPose) => x * Math.sin(p.pitch) + waveUpAt(x, p)
/** the least and the most of a long run (no spread: thirty minutes of poses is too many arguments) */
const lo = (v: number[]) => v.reduce((m, x) => Math.min(m, x), Infinity), hi = (v: number[]) => v.reduce((m, x) => Math.max(m, x), -Infinity)
const rms = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length)
/** when (s) `v` crosses 0 going up */
const ups = (v: number[]) => v.flatMap((x, i) => (i > 0 && v[i - 1] < 0 && x >= 0 ? [i / HZ] : []))

/** as they're hung (guestbar/lanterns' FISH_K: their own units to metres), in the way in's frame (x along the front, y up, z out to the
 * street), measured (blender/facade.py's rafters as the game puts them up, tests/e2e/_xgeo1648.mjs: within 2 mm of its formula; blender/
 * genkandoor.py's head rail; blender/fishlantern.py's, blender/roundlantern.py's, printed):
 * - the round 焼魚 lantern's eye (lanterns.tsx's LANTERN_AT): the middle rafter's underside at x -0.12, z 0.561, its lowest along it
 *   (1.8501 measured, the eave sweeping up out from there and the beam's end rising in from it), 1.85 up;
 * - (item 1748) the fish's eye on the loop at that lantern's foot (HANG.loop), where item 1713's red one hung (its eye before on the next
 *   rafter but one toward the stone lantern, x -0.639, 1.8029 up, z 0.8);
 * - the door's head rail (the transom's top, z 0.431 its street face, 1.704 up its top), the eave's tiles' edge (z 1.056) and their end
 *   toward the stone lantern (x -0.886);
 * - item 1713's red lantern as it hung there till item 1748 took it away (roundLantern.glb at the same scale): its paper's radius down it
 *   (RED_PROFILE, from its ring's inside), its back 2.4 cm before the door at rest: the fish never nearer */
const K = 0.733125
const EYE = { x: -0.12, y: 1.85, z: 0.561 }
const RAIL = { z: 0.431, top: 1.704 }, EAVE = { front: 1.056, end: -0.886 }
const RED_PROFILE: [number, number][] = [[-0.026, 0.074], [-0.075, 0.076], [-0.116, 0.116], [-0.168, 0.138], [-0.213, 0.145], [-0.258, 0.141],
  [-0.31, 0.121], [-0.351, 0.08], [-0.4, 0.074]]
/** the 焼魚 lantern's paper's radius at `y` (its own units, from its eye): an ellipse's arc between its caps (blender/fishlantern.py's A, B) */
const TOP_B = 0.125
const lanternR = (y: number) => {
  const s = (y - HANG.lanternMid) / TOP_B
  return Math.abs(s) >= 1 ? 0 : LANTERN_R.belly * Math.sqrt(1 - s * s)
}
/** the fish's outline as blender/fishlantern.py makes it (its own units, from its eye, as it hangs still; its numbers printed): its body's
 * widest either side down its length (0.82 of its radius, on its middle line: x 0.56 t - 0.3024 along it), and the corners of its fins'
 * boxes (its breast and belly fins out on its flanks; its back's, its belly's and its tail in its middle) */
const BODY_RT: [number, number][] = [[0.02, 0.026], [0.06, 0.047], [0.12, 0.063], [0.2, 0.076], [0.3, 0.085], [0.4, 0.086], [0.5, 0.081],
  [0.6, 0.072], [0.7, 0.059], [0.8, 0.044], [0.9, 0.031], [0.96, 0.026], [1, 0.024]]
type P3 = [number, number, number]
const corners = (lo: P3, hi: P3): P3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]])
const flank = (lo: P3, hi: P3): P3[] => [...corners(lo, hi), ...corners([lo[0], lo[1], -hi[2]], [hi[0], hi[1], -lo[2]])]
const FISH_OUTLINE: { at: P3; fin: boolean }[] = [
  ...BODY_RT.flatMap(([t, r]) => [1, -1].map((s) => ({ at: [0.56 * t - 0.3024, HANG.body, s * 0.82 * r] as P3, fin: false }))),
  ...[...flank([-0.2072, -0.2854, 0.0411], [-0.0803, -0.2357, 0.0973]), ...flank([-0.056, -0.3037, 0.0224], [0.0446, -0.2612, 0.0388]),
    ...corners([0.238, -0.3087, 0], [0.433, -0.0787, 0]), ...corners([0.0784, -0.2878, 0], [0.1806, -0.2341, 0]),
    ...corners([0.0365, -0.1598, 0], [0.2013, -0.0779, 0])].map((at) => ({ at, fin: true })),
]
/** a point `q` (its own units) turned about its eye: about z by `rz`, then x by `rx`, then the upright by `ry` (three's 'YXZ' Euler, as
 * guestbar/lanterns turns the fish) */
const turned = (q: P3, rx: number, ry: number, rz: number): P3 => {
  let [x, y, z] = q
  ;[x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)]
  ;[y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)]
  ;[x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)]
  return [x, y, z]
}
/** every point of its outline where it is just now in the way in's frame (metres): turned on its chain, its eye on the loop at the 焼魚
 * lantern's foot (item 1748) swung with that one about its own eye (`l`: lean about x, then tip about z, as guestbar/lanterns turns it),
 * and how far its paper's wave and (a fin's) its flutter may carry it either side there (`give`, toward the street or the shop); `own`
 * where it is in its own frame, as it hangs still */
const fishNow = (p: FishPose, l: LanternPose) => FISH_OUTLINE.map(({ at, fin }) => {
  const q = turned(at, -p.swing, p.yaw, p.pitch)
  const r = turned([q[0], q[1] + HANG.loop - HANG.lantern, q[2]], l.lean, 0, l.tip)
  const give = K * (Math.abs(waveAt(at[0], p)) + (fin ? Math.abs(flapAt(at[0], 1, p)) : 0))
  return { x: EYE.x + K * r[0], y: EYE.y + K * (r[1] + HANG.lantern), z: EYE.z + K * r[2], give, own: at }
})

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

  scenario<{ poses: FishPose[]; ls: LanternPose[]; at: ReturnType<typeof fishNow>[] }>('掛在焼魚燈籠底下，擺到最大也碰不到門框、燈籠、屋簷的邊（第 1748 項）', ({ given, then, and }) => {
    given('颱風天（最大的雨、最大的陣風）掛了三十分鐘，魚跟焼魚燈籠一起擺', (w) => {
      w.poses = runGust(30); w.ls = hungGust(30)
      w.at = w.poses.filter((_, i) => i % 3 === 0).map((p, i) => fishNow(p, w.ls[i * 3]))
    })
    then('擺到最往店裡，離門框（門上的橫木與下面的格子）也不比原本掛在這裡、靜止不動的紅燈籠近（2.4 公分）', (w) => {
      const back = lo(w.at.flatMap((f) => f.map((q) => q.z - q.give)))
      const red = EYE.z - K * Math.max(...RED_PROFILE.map(([, r]) => r)) - RAIL.z
      expect(red).toBeGreaterThan(0.02)
      expect(back - RAIL.z).toBeGreaterThanOrEqual(red)
    })
    and('最往街上的一點還在屋簷底下，離簷口 2 公分以上（不淋雨）；頭最往外也還在屋簷的這一頭裡面 2 公分以上', (w) => {
      const ahead = hi(w.at.flatMap((f) => f.map((q) => q.z + q.give)))
      expect(EAVE.front - ahead).toBeGreaterThanOrEqual(0.02)
      const end = lo(w.at.flatMap((f) => f.map((q) => q.x)))
      expect(end - EAVE.end).toBeGreaterThanOrEqual(0.02)
    })
    and('在焼魚燈籠正下方的背鰭，翹得最高時離燈籠的底蓋還有 3 公分以上', (w) => {
      const rise = hi(w.at.flatMap((f) => f.filter((q) => Math.abs(q.own[0]) <= LANTERN_R.belly).map((q) => q.y - (EYE.y + K * HANG.foot))))
      expect(-rise).toBeGreaterThanOrEqual(0.03)
    })
    and('掛在原本紅燈籠的位置：吊點在焼魚燈籠底下的環上，1.614 高（差不到 1 毫米），門口正中', () => {
      expect(Math.abs(EYE.y + K * HANG.loop - 1.614)).toBeLessThan(0.001)
    })
    and('掛在燈籠下，在鏈上轉得比以前（自己掛在椽木上）少', () => {
      expect(UNDER_YAW).toBeLessThan(1)
    })
  })
})

feature('門口正中的焼魚燈籠，掛在正中的椽下（第 1648 項；第 1748 項紅燈籠拿掉）', () => {
  scenario<{ ls: LanternPose[] }>('擺到最大也碰不到椽木、門框', ({ given, then, and }) => {
    given('颱風天（最大的雨、最大的陣風）掛了三十分鐘', (w) => { w.ls = hungGust(30) })
    then('焼魚燈籠斜到最多時，頂蓋的邊離正上方的椽木還有 3 公分以上', (w) => {
      const tilt = Math.max(...w.ls.map((l) => Math.hypot(l.lean, l.tip)))
      const top = HANG.lantern + (HANG.top - HANG.lantern) * Math.cos(tilt) + LANTERN_R.cap * Math.sin(tilt)
      expect(-top * K).toBeGreaterThanOrEqual(0.03)
    })
    and('焼魚燈籠擺到最往店裡，紙離門上的橫木還有 3 公分以上', (w) => {
      const lean = Math.max(...w.ls.map((l) => Math.abs(l.lean)))
      let least = Infinity
      for (let y = HANG.lanternMid; y >= HANG.lanternMid - TOP_B; y -= 0.002) {
        if (EYE.y + K * y > RAIL.top) continue
        least = Math.min(least, EYE.z - RAIL.z - K * (lanternR(y) * Math.cos(lean) + (HANG.lantern - y) * Math.sin(lean)))
      }
      expect(least).toBeGreaterThanOrEqual(0.03)
    })
  })
})

feature('焼魚燈籠在自己的環上輕輕擺，魚跟著（第 1648、1748 項）', () => {
  scenario<{ dry: LanternPose[]; wet: LanternPose[] }>('又慢又小：兩盞串在一起，又長又重', ({ given, then, and }) => {
    given('同一段二十分鐘，一次晴天、一次下大雨', (w) => { w.dry = hung(20, 0); w.wet = hung(20, 1) })
    then('晴天往店裡、往街上傾不超過 1 度，左右不超過 0.5 度', (w) => {
      expect(Math.max(...w.dry.map((l) => Math.abs(l.lean)))).toBeLessThanOrEqual(1 * DEG)
      expect(Math.max(...w.dry.map((l) => Math.abs(l.tip)))).toBeLessThanOrEqual(0.5 * DEG)
    })
    and('下最大的雨也不超過 1.5 度', (w) => {
      expect(Math.max(...w.wet.map((l) => Math.hypot(l.lean, l.tip)))).toBeLessThanOrEqual(1.5 * DEG)
    })
    and('擺得最快也不到每秒 3 度（不抖）', (w) => {
      for (const ls of [w.dry, w.wet]) {
        const fast = Math.max(...ls.slice(1).map((l, i) => Math.hypot(l.lean - ls[i].lean, l.tip - ls[i].tip) * HZ))
        expect(fast).toBeLessThan(3 * DEG)
      }
    })
    and('比魚自己的擺小：兩盞一起的傾斜不到魚在鏈上晃的一半（平均）', (w) => {
      const fish = run(20, 0)
      expect(rms(w.dry.map((l) => l.lean))).toBeLessThan(0.5 * rms(fish.map((p) => Math.hypot(p.swing, p.pitch))) + 1e-9)
    })
    and('下雨時擺得比晴天多五成以上', (w) => {
      expect(rms(w.wet.map((l) => l.lean)) / rms(w.dry.map((l) => l.lean))).toBeGreaterThanOrEqual(1.5)
      expect(rms(w.wet.map((l) => l.tip)) / rms(w.dry.map((l) => l.tip))).toBeGreaterThanOrEqual(1.5)
    })
    and('燈籠跟魚吹的是同一陣風', (w) => {
      w.dry.slice(0, 300).forEach((_, i) => expect(fishPose(i / HZ, 0, fishPoseNew()).wind).toBeCloseTo(windAt(i / HZ, 0), 12))
    })
  })
})
