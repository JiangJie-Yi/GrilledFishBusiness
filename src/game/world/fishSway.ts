// (item 1622, the owner's 「中間的魚燈籠打橫放」 and 「它需要有飄動感」) How the fish lantern over the doorway moves, hung level by its back from
// one eye in the eave: in the street's air, never still and never on one beat, more as the rain brings the wind (BDD fish-sway). In its own
// units throughout (the fish as blender/fishlantern.py makes it: x along it, its head to -x, its tail to +x, the eye it hangs from at the
// origin, over where it balances; y up; z out to the street); guestbar/lanterns.tsx turns it on its chain and moves its paper's points by these.
// (Item 1648, the owner's 「原本圓形燈籠掛回去」: the round lantern it hung under before item 1590 back over it, the fish on a short chain from
// its foot: the lantern swings on its ring, slow and a little, and carries the fish, a moment behind it (lanternPose).)

/** where along it its head's tip and its tail's tip are (blender/fishlantern.py's, measured), the chain it hangs from at 0; and where its
 * tail's fan begins */
export const FISH_SPAN = { head: -0.2912, tail: 0.433, fan: 0.238 }
/** (item 1648) where it hangs, down from the rafter's underside the eye's screwed up into (its own units: blender/fishlantern.py's, printed):
 * the round lantern swings on its ring about the eye's middle (`lantern`), the fish on its chain about the inside of the loop at the
 * lantern's foot (`fish`); the top of the lantern's top cap (`top`), its middle (`lanternMid`), the foot of its foot's cap (`foot`), the
 * fish's middle line (`body`) and its back where the chain goes in (`back`), the lowest of it (`low`: its tail's foot), the top of the fin
 * along its back (`fin`: 5 cm under the foot's cap, behind the chain) */
export const HANG = {
  lantern: -0.015, fish: -0.35183, top: -0.076, lanternMid: -0.20504, foot: -0.33408, body: -0.50037, back: -0.42253, low: -0.6154, fin: -0.3846,
}
// (item 1648, with item 1713's red lantern under the doorway: all but the eye 0.023 lower, a link between the eye and the lantern's ring:
// hung 22 cm further out, where the eave sweeps up, the rafter's underside slopes 22 degrees over the top cap)
/** (item 1648) the round lantern's radius at its belly, its caps' (its own units) */
export const LANTERN_R = { belly: 0.135, cap: 0.066 }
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

/** the street's wind at `t` with the rain `rain` hard (fishPose's `wind`: the noren's gusts' swell, never quite still, RAIN_GUST more in the
 * hardest rain): the fish and the round lantern over it in the same gusts */
export function windAt(t: number, rain: number): number {
  const swell = 0.55 + 0.45 * Math.sin(t * 0.29 + 0.8) * Math.sin(t * 0.47 + 2.1)
  return (0.35 + 0.65 * swell) * (1 + RAIN_GUST * Math.min(1, Math.max(0, rain)))
}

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
 *   street sees with its paper's ripple (the two lift its tail's top 3 cm at the most, in the hardest rain: item 1622 hung it with its tail's
 *   top 4.9 cm under the rafter over it; item 1648 hung it 21 cm lower, under the round lantern);
 * - `wave`, `wavePhase`: its paper's wave down it from its head to its tail (3 s, wandering), how far at its tail's tip (waveAt, waveUpAt);
 * - `flap`, `flapPhase`: its fins fluttering (1.2 s), how far at their edges (flapAt).
 */
export function fishPose(t: number, rain: number, out: FishPose, gust = 0): FishPose {
  const wind = windAt(t, rain)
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

/** (item 1648) how far the round lantern leans on its ring in a full gust, dry (radians): toward the shop and back (`lean`), along the front
 * (`tip`); a hanging lantern's slow lean and swing, about half the fish's own swing and rock (fishPose's 0.05 and 0.035): it's the heavier,
 * its paper stiff on its ribs */
export const LANTERN_LEAN = 0.028, LANTERN_TIP = 0.022
/** how long the fish under it takes to follow it (s): carried on its chain from the lantern's foot, it leans as the lantern did this long
 * before (a light thing hung from a heavier one, a moment behind it) */
export const FISH_LAG = 0.6
/** (item 1686) how much more it leans on its ring in a typhoon's hardest gust (as the fish's yaw, GUST_YAW) */
export const GUST_LEAN = 0.7
/** how the round lantern hangs just now, and the fish carried under it: see lanternPose */
export type LanternPose = { lean: number; tip: number; fishLean: number; fishTip: number }
export const lanternPoseNew = (): LanternPose => ({ lean: 0, tip: 0, fishLean: 0, fishTip: 0 })
/** the lantern's lean and tip at `t` in the wind `w`: each two slow beats of its own that never line up (11.9 s and 5.3 s; 15.3 s and 6.5 s) */
const leanAt = (t: number, w: number) => w * LANTERN_LEAN * (0.62 * Math.sin(t * 0.53 + 0.4) + 0.38 * Math.sin(t * 1.19 + 1.7))
const tipAt = (t: number, w: number) => w * LANTERN_TIP * (0.6 * Math.sin(t * 0.41 + 2.3) + 0.4 * Math.sin(t * 0.97 + 0.2))
/**
 * (item 1648) How the round lantern over the fish hangs at `t` (s, its clock's) with the rain `rain` hard (0 .. 1, as fishPose's), written
 * into `out` (made once by whoever asks): swung on its ring about the eye in the rafter, in the same gusts as the fish and the noren,
 * - `lean`: toward the shop and back (radians, a turn about x: + its foot toward the shop), up to 1.6 deg in a full gust;
 * - `tip`: along the front (radians, a turn about z: + its foot toward +x, the fish's tail's way), up to 1.3 deg;
 * - `fishLean`, `fishTip`: the fish's own on it (in the lantern's frame, about the loop at its foot): where the lantern leant FISH_LAG
 *   before, less where it leans now; the fish, carried, leans as the lantern did a moment ago (its own sway, fishPose, on top of that).
 */
export function lanternPose(t: number, rain: number, out: LanternPose, gust = 0): LanternPose {
  // (item 1686's typhoon: leant GUST_LEAN more in the hardest gust, the fish under it with it)
  const k = 1 + GUST_LEAN * Math.min(1, Math.max(0, gust))
  const w = windAt(t, rain) * k, was = windAt(t - FISH_LAG, rain) * k
  out.lean = leanAt(t, w)
  out.tip = tipAt(t, w)
  out.fishLean = leanAt(t - FISH_LAG, was) - out.lean
  out.fishTip = tipAt(t - FISH_LAG, was) - out.tip
  return out
}
