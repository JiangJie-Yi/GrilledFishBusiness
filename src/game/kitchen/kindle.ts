/**
 * (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」) How charcoal catches. It lit itself: laid on a cold hearth a stick went red on its own in twenty-two seconds, the
 * fire's gauge climbing to it by itself, and the torch was only a quicker way of the same. Now each stick has a heat of its own at three places along its length (its two ends
 * and its middle), and there are two ways only for any of them to get hot: the gas torch's flame on it (kindleStep's `flame`), or lying against one that's red already, from
 * where they touch (touchesOf). Once red a place burns on by itself, and it creeps along the stick from there to its far end. With neither, it's black and cold for as long as
 * it lies there. The whole fire's heat is what its sticks' come to (litShare, heatNow), and no number of its own that climbs: the gauge, how fast things cook, the smoke, the
 * hood and the crackle all go by it. Pure, for the scene to draw (kitchen/coalLayer) and the tests (BDD `kindle`).
 */
import { type Lay, STICK_HALF, STICK_R } from './coalPile'

/** a stick's heat at its foot's end, its middle and its head's end (0 black .. 1 red-hot through); the ends as it points (`yaw`): the foot -1, the head +1 */
export type Along = [number, number, number]
/** ... and how far out from its middle, of half its length, the two ends' places are */
export const END_AT = 0.72
/** from here on a place burns by itself, lights what lies against it and creeps along its stick; under it, with nothing at it, it dies back to black */
export const RED = 0.42
/** how fast (a second of the scene's) a place gets hot: right under the torch's flame; against a stick red-hot through; from the red place next to it on the same stick; by
 * itself once it's red */
export const BY_TORCH = 0.42, BY_TOUCH = 0.13, BY_CREEP = 0.13, BY_ITSELF = 0.1
/** and how fast one that hasn't caught cools; and any, on a fire that's put out */
export const COOLS = 0.05, DOUSED = 0.035
/** how far round where the torch's flame meets the bed it lights (the bed's units, flat: a stick's half length), and how near one another (round to round) two sticks are to
 * light: touching all of it, less out to there. (Item 2025: they're square, one leant on another touching it by a corner, out past the round it's reckoned as: TOUCHING, 0.03 it lit
 * out to and the tower's leant ones stayed black) */
export const FLAME_R = 0.17, NEAR = 0.075, TOUCHING = 0.045
/** how far round where a splash comes down it wets the coals: it runs down the tower */
export const SPLASH_R = 0.3

/** a stick as it catches: its three places' heat, where it lies in plan, the way it points, half its length; `quick`, how readily it catches (1 as most: a thin one more, a
 * stout one less) */
export type Kin = { along: Along; x: number; z: number; yaw: number; half?: number; quick?: number }
/** two sticks lying against each other: where along each (-1 foot .. 1 head) and how near (0 .. 1 touching) */
export type Touch<K extends Kin = Kin> = { a: K; b: K; at: number; bt: number; k: number }

/** the nearest two sticks' middle lines come, less their rounds (their capsules' gap), and where along each (-1 .. 1) */
function nearest(p: Lay, q: Lay) {
  const end = (l: Lay) => {
    const r = l.r ?? STICK_R, h = (l.half ?? STICK_HALF) - r, c = 1 / Math.sqrt(1 + l.slope * l.slope)
    return { x: Math.cos(l.yaw) * c * h, y: l.slope * c * h, z: Math.sin(l.yaw) * c * h, r }
  }
  const u = end(p), v = end(q)
  const wx = p.x - q.x, wy = p.y - q.y, wz = p.z - q.z
  const a = u.x * u.x + u.y * u.y + u.z * u.z, e = v.x * v.x + v.y * v.y + v.z * v.z, b = u.x * v.x + u.y * v.y + u.z * v.z
  const c = u.x * wx + u.y * wy + u.z * wz, f = v.x * wx + v.y * wy + v.z * wz, den = a * e - b * b, unit = (t: number) => Math.max(-1, Math.min(1, t))
  let s = den > 1e-12 ? unit((b * f - c * e) / den) : 0
  const t = unit((b * s + f) / Math.max(1e-12, e))
  s = unit((b * t - c) / Math.max(1e-12, a))
  const dx = wx + u.x * s - v.x * t, dy = wy + u.y * s - v.y * t, dz = wz + u.z * s - v.z * t
  return { gap: Math.sqrt(dx * dx + dy * dy + dz * dz) - u.r - v.r, s, t }
}
/** which of the sticks lie against each other, as they lie (`lays`: each one's place, in `kins`' order). Only asked when the bed changes */
export function touchesOf<K extends Kin>(kins: readonly K[], lays: readonly Lay[]): Touch<K>[] {
  const out: Touch<K>[] = []
  for (let i = 0; i < kins.length; i++) {
    for (let j = i + 1; j < kins.length; j++) {
      const p = lays[i], q = lays[j], far = (p.half ?? STICK_HALF) + (q.half ?? STICK_HALF) + NEAR
      if (Math.abs(p.x - q.x) > far || Math.abs(p.z - q.z) > far) continue
      const { gap, s, t } = nearest(p, q)
      if (gap < NEAR) out.push({ a: kins[i], b: kins[j], at: s, bt: t, k: Math.min(1, (NEAR - gap) / (NEAR - TOUCHING)) })
    }
  }
  return out
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
/** a stick's heat `t` along it (-1 .. 1) */
export function heatAlong(h: Along, t: number) {
  const u = Math.max(-1, Math.min(1, t / END_AT))
  return u < 0 ? h[1] + (h[0] - h[1]) * -u : h[1] + (h[2] - h[1]) * u
}
/** how far a stick's caught, the whole of it (0 black .. 1 red-hot from end to end) */
export const litOf = (h: Along) => (h[0] + h[1] + h[2]) / 3
/** whether any of it's red: it burns, and may light others */
export const isRed = (h: Along) => h[0] >= RED || h[1] >= RED || h[2] >= RED
/** how much of what lights others a place has: none till it's red */
const gives = (h: number) => (h <= RED ? 0 : (h - RED) / (1 - RED))

/** the torch's flame on the bed: where it meets it (flat), and how strong (1: full) */
export type Flame = { x: number; z: number; k?: number }
/** how much of the flame falls `d` (flat) from where it meets the bed */
export const flameOn = (d: number) => (d >= FLAME_R ? 0 : 1 - (d / FLAME_R) ** 2)

/** the most sticks one step sees to (coalPile's COAL_MAX is 42) */
const MOST = 64
const GAIN = new Float32Array(3 * MOST)
/** which of the step's sticks each is (kept on the module: no list made each frame) */
const ORDER = new Map<Kin, number>()
/** the heat of a neighbour's (`heat`) at `t` along the `i`th: to the places either side of there, as near as each is */
function warm(i: number, t: number, heat: number) {
  if (heat <= 0) return
  const u = Math.max(-1, Math.min(1, t / END_AT)), side = u < 0 ? 0 : 2, far = Math.abs(u)
  GAIN[3 * i + side] += BY_TOUCH * heat * far
  GAIN[3 * i + 1] += BY_TOUCH * heat * (1 - far)
}
/**
 * The sticks `dt` seconds on (the scene's: at the game's speed): each place of each hotter by the flame on it, by what red it lies against and by the red next to it on its own
 * stick, and by itself once it's red; one that hasn't caught, with nothing at it, dying back. `out`: the fire's being put out: all of it cooling. `blown` (0 .. 1): the fan on
 * it, which has it creep and jump across half as fast again.
 */
export function kindleStep(kins: readonly Kin[], touches: readonly Touch[], flame: Flame | null, dt: number, out = false, blown = 0) {
  const n = Math.min(kins.length, MOST)
  if (!n) return
  if (out) { for (let i = 0; i < n; i++) for (let p = 0; p < 3; p++) kins[i].along[p] = Math.max(0, kins[i].along[p] - DOUSED * Math.min(dt, 2)); return }
  ORDER.clear()
  for (let i = 0; i < n; i++) ORDER.set(kins[i], i)
  const airs = 1 + 0.5 * blown
  for (let left = Math.min(dt, 2); left > 1e-9;) {
    const s = Math.min(0.1, left)
    left -= s
    GAIN.fill(0, 0, 3 * n)
    for (let i = 0; i < n; i++) {
      const c = kins[i], h = c.along
      if (flame) {
        const L = (c.half ?? STICK_HALF) * END_AT, dx = Math.cos(c.yaw) * L, dz = Math.sin(c.yaw) * L
        for (let p = 0; p < 3; p++) GAIN[3 * i + p] += BY_TORCH * (flame.k ?? 1) * flameOn(Math.hypot(c.x + dx * (p - 1) - flame.x, c.z + dz * (p - 1) - flame.z))
      }
      GAIN[3 * i] += airs * BY_CREEP * gives(h[1])
      GAIN[3 * i + 1] += airs * BY_CREEP * Math.max(gives(h[0]), gives(h[2]))
      GAIN[3 * i + 2] += airs * BY_CREEP * gives(h[1])
    }
    for (let k = 0; k < touches.length; k++) {
      const t = touches[k], i = ORDER.get(t.a), j = ORDER.get(t.b)
      // (one of them not lying there yet, or gone)
      if (i === undefined || j === undefined) continue
      warm(i, t.at, airs * t.k * gives(heatAlong(t.b.along, t.bt)))
      warm(j, t.bt, airs * t.k * gives(heatAlong(t.a.along, t.at)))
    }
    for (let i = 0; i < n; i++) {
      const h = kins[i].along, quick = kins[i].quick ?? 1
      for (let p = 0; p < 3; p++) {
        const g = GAIN[3 * i + p] * quick
        h[p] = clamp01(h[p] + s * (h[p] >= RED ? g + BY_ITSELF : g > 1e-4 ? g : -COOLS))
      }
    }
  }
  ORDER.clear()
}

/** water on the coals at (x, z): those within `r` of it go dark there (`k` of their heat gone right under it) */
export function quench(kins: readonly Kin[], x: number, z: number, r: number, k = 1) {
  for (const c of kins) {
    const L = (c.half ?? STICK_HALF) * END_AT
    for (let p = 0; p < 3; p++) {
      const d = Math.hypot(c.x + Math.cos(c.yaw) * L * (p - 1) - x, c.z + Math.sin(c.yaw) * L * (p - 1) - z)
      if (d < r) c.along[p] *= 1 - k * (1 - (d / r) ** 2)
    }
  }
}

/** how much of the fire's lit (0 none .. 1 all of what's burning on it): the mean of the sticks its level keeps burning (coalPile's keepBurning: `held`); those on their way to
 * ash beside them don't count, nor does a bed with none on it */
export function litShare(sticks: readonly { along: Along; held?: boolean }[]) {
  let n = 0, sum = 0
  for (let i = 0; i < sticks.length; i++) if (sticks[i].held !== false) { n++; sum += litOf(sticks[i].along) }
  return n ? sum / n : 0
}
/** the fire's heat: what's on the bed (`bed`: 0 .. 1, fanned a little more), as much of it as is lit */
export const heatNow = (bed: number, share: number) => bed * share

/** how readily a stick `r` round catches, its own luck (0 .. 1) too: a thin one before a stout one, no two alike */
export const quickOf = (r: number, own: number) => Math.min(1.5, Math.max(0.7, (STICK_R / r) * (0.86 + 0.28 * own)))
