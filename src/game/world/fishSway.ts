// (item 1622, the owner's 「中間的魚燈籠打橫放」 and 「它需要有飄動感」) How the fish lantern over the doorway moves, hung level by its back from
// one eye in the eave: in the street's air, never still and never on one beat, more as the rain brings the wind (BDD fish-sway). In its own
// units throughout (the fish as blender/fishlantern.py makes it: x along it, its head to -x, its tail to +x, the eye it hangs from at the
// origin, over where it balances; y up; z out to the street); guestbar/lanterns.tsx turns it on its chain and moves its paper's points by these.

/** where along it its head's tip and its tail's tip are (blender/fishlantern.py's, measured), the eye it hangs from at 0; and where its
 * tail's fan begins */
export const FISH_SPAN = { head: -0.2912, tail: 0.433, fan: 0.238 }
/** how much more wind in the hardest rain than in none (1 + RAIN_GUST times) */
export const RAIN_GUST = 0.8
/** how far its paper's wave carries its tail's tip sideways in a full gust (its own units: 1.8 cm as it's hung), and its head's tip, as a
 * share of that (a koinobori's head held by its ring, its tail free) */
export const WAVE = 0.025, HEAD_SHARE = 0.25
/** how far up and down the wave carries it, as a share of sideways: a koinobori's ripple as it's seen from its side (as the street sees the
 * fish, its flank to it), a quarter of a wave after the sideways one (its tail going round, not to and fro) */
export const WAVE_UP = 0.6
/** its wave's length along it, a little over the fish's (one bend down it at a time, never a wriggle) */
const WAVE_K = (2 * Math.PI) / 0.8
/** how far its fins' edges flutter (its own units: 4 mm as it's hung), its tail's fan FAN_FLAP times that; the flutter's lag along it */
export const FLAP = 0.006, FAN_FLAP = 2
const FLAP_K = 9
/** the most it can be carried anywhere along it by its wave and its fins' flutter, in the hardest rain (its own units: its bounds are grown
 * by this) */
/** (item 1686) a typhoon's gust (0..1, game/world/weather's gustAt, eased): how much more it's turned on its chain in the hardest one (about the
 * upright only: nothing lifts it nearer the rafter), and its fins' flutter */
export const GUST_YAW = 0.7, GUST_FLAP = 1
export const FISH_REACH = (WAVE * Math.hypot(1, WAVE_UP) + FLAP * FAN_FLAP * (1 + GUST_FLAP)) * (1 + RAIN_GUST)

/** how it hangs just now: see fishPose */
export type FishPose = { wind: number; yaw: number; swing: number; pitch: number; wave: number; wavePhase: number; flap: number; flapPhase: number }
export const fishPoseNew = (): FishPose => ({ wind: 0, yaw: 0, swing: 0, pitch: 0, wave: 0, wavePhase: 0, flap: 0, flapPhase: 0 })

/**
 * How it hangs at `t` (s, its clock's) with the rain `rain` hard (0 none .. 1 the hardest: guestbar/shopFront's RAIN_NOW, eased), written
 * into `out` (made once by whoever asks: nothing's made a frame). Every motion's two beats of its own that never line up, under the gusts:
 * - `wind`: the street's gusts as the noren's and the door's bamboo's (guestbar/lanterns' norenBreeze's swell, its numbers: the three stir
 *   together, 13 to 22 s from lull to gust), never quite still (0.42 of a full gust at the lull), RAIN_GUST more in the hardest rain;
 * - `yaw`: turned on its chain about the upright (radians, + its head toward the street), slow as a weathervane (17 s and 7.6 s, near as
 *   strong: now a long turn, now a quick one): up to 7.4 deg in a full gust;
 * - `swing`: swung on its chain toward the shop and back (radians, as three turns about x: + its foot toward the shop; 7 s and 3.7 s): up
 *   to 3 deg;
 * - `pitch`: rocking, its head dipping as its tail lifts and back (radians, + its tail up; 10 s and 4.8 s): up to 2 deg, the most of it the
 *   street sees with its paper's ripple (its tail's top 4.9 cm under the rafter over it: the two lift it 3 cm at the most, in the hardest
 *   rain);
 * - `wave`, `wavePhase`: its paper's wave down it from its head to its tail (3 s, wandering), how far at its tail's tip (waveAt, waveUpAt);
 * - `flap`, `flapPhase`: its fins fluttering (1.2 s), how far at their edges (flapAt).
 */
export function fishPose(t: number, rain: number, out: FishPose, gust = 0): FishPose {
  const swell = 0.55 + 0.45 * Math.sin(t * 0.29 + 0.8) * Math.sin(t * 0.47 + 2.1)
  const wind = (0.35 + 0.65 * swell) * (1 + RAIN_GUST * Math.min(1, Math.max(0, rain)))
  out.wind = wind
  const g = Math.min(1, Math.max(0, gust))
  out.yaw = wind * (0.08 * Math.sin(t * 0.37 + 0.6) + 0.05 * Math.sin(t * 0.83 + 2.2)) * (1 + GUST_YAW * g)
  out.swing = wind * (0.03 * Math.sin(t * 0.9 + 1.1) + 0.02 * Math.sin(t * 1.7 + 0.3))
  out.pitch = wind * (0.02 * Math.sin(t * 0.61 + 2.7) + 0.015 * Math.sin(t * 1.31))
  out.wave = WAVE * wind
  out.wavePhase = t * 2.1 + 0.6 * Math.sin(t * 0.23)
  out.flap = FLAP * wind * (1 + GUST_FLAP * g)
  out.flapPhase = t * 5.2 + 0.8 * Math.sin(t * 0.41)
  return out
}

/** how much of its wave reaches `x` along it: none where it hangs, growing as the square to its tail's tip (all of it) and to its head's
 * (HEAD_SHARE of it); and how fast that grows along it */
const waveShare = (x: number) => (x >= 0 ? (x / FISH_SPAN.tail) ** 2 : HEAD_SHARE * (x / FISH_SPAN.head) ** 2)
const waveGrow = (x: number) => (x >= 0 ? (2 * x) / FISH_SPAN.tail ** 2 : (HEAD_SHARE * 2 * x) / FISH_SPAN.head ** 2)
/** where in its wave `x` along it is just now */
const waveAngle = (x: number, p: FishPose) => WAVE_K * (x - FISH_SPAN.head) - p.wavePhase

/** how far its paper (or a fin) at `x` along it is carried sideways (toward the street, its own units) by its wave just now */
export function waveAt(x: number, p: FishPose): number {
  return p.wave * waveShare(x) * Math.sin(waveAngle(x, p))
}
/** how far its paper at `x` along it is carried up by its wave just now (its own units) */
export function waveUpAt(x: number, p: FishPose): number {
  return WAVE_UP * p.wave * waveShare(x) * Math.cos(waveAngle(x, p))
}

/** the wave at a point all at once (fishWave): how far sideways and up, and how steeply each (its normals turned by them) */
export type FishWave = { side: number; up: number; sideSlope: number; upSlope: number }
export const fishWaveNew = (): FishWave => ({ side: 0, up: 0, sideSlope: 0, upSlope: 0 })
/** its wave at `x` along it just now, written into `out` (made once by whoever asks): waveAt's, waveUpAt's, and their slopes along it */
export function fishWave(x: number, p: FishPose, out: FishWave): FishWave {
  const a = WAVE_K * (x - FISH_SPAN.head) - p.wavePhase, s = Math.sin(a), c = Math.cos(a), share = waveShare(x), grow = waveGrow(x)
  out.side = p.wave * share * s
  out.up = WAVE_UP * p.wave * share * c
  out.sideSlope = p.wave * (grow * s + share * WAVE_K * c)
  out.upSlope = WAVE_UP * p.wave * (grow * c - share * WAVE_K * s)
  return out
}

/** how far a fin's point `edge` of the way from its root to its edge (0 .. 1), at `x` along the fish, is moved along its own face's normal
 * by its flutter just now (its tail's fan FAN_FLAP times as far); the flutter running down it from its head */
export function flapAt(x: number, edge: number, p: FishPose): number {
  return p.flap * (x > FISH_SPAN.fan ? FAN_FLAP : 1) * edge * edge * Math.sin(p.flapPhase - FLAP_K * x)
}
