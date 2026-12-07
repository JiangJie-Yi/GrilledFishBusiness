// Drinks let fall on the floor (the owner's, 2026-11-10): a glass bottle dropped from higher than SHATTER_H breaks, its shards and its drink
// left on the floor, a mess (hazard_spill) till a floor server sweeps it up; a can never breaks, it's knocked over and rolls; a plastic
// bottle or a little cultured milk bottle bounces as it always has; a paper pack never breaks either: from as high it lands with a dull thud
// and lies on its side (the owner's, 2026-11-10). Pure: the room (DiningRoom) asks what a landing does, the floor staff (GuestBar3D) whether
// to go and sweep.
import type { Duty } from './plates'

/** how high (metres, its foot above the floor) a glass bottle can be let fall from and not break */
export const SHATTER_H = 0.4
/** what a drink comes in */
export type Vessel = 'glass' | 'can' | 'pet' | 'small' | 'pack'
/** what landing does to it: broken, knocked over rolling, knocked onto its side (a box doesn't roll), or a bounce (stood, or tipped as it
 * happens) */
export type Landing = 'shatter' | 'roll' | 'topple' | 'bounce'
/** what its landing does to a drink let fall from `height` metres */
export function landingOf(vessel: Vessel, height: number): Landing {
  if (!(height > SHATTER_H)) return 'bounce'
  return vessel === 'glass' ? 'shatter' : vessel === 'can' ? 'roll' : vessel === 'pack' ? 'topple' : 'bounce'
}
/** how many shards a broken bottle leaves: 6 to 10, the same for the same seed */
export const shardsOf = (seed: number) => 6 + (Math.abs(Math.floor(seed)) % 5)
/** (item 1298, the owner's 「他應該氣撲撲的說，是誰打破的!」) come up to it, how long they stand and look at it before the broom's down: the
 * owner cross a while (his word who broke it, his face, a huff), the staff a moment (their word to the room) */
export const CROSS_S = 1.7, LOOK_S = 0.5
/** how long sweeping a mess up takes (seconds, at an ordinary pace) */
export const SWEEP_S = 4
/** and wiping its drink up off the floor with a cloth after, the glass swept (item 116, the owner's, 2026-11-14: "clean it properly: sweep
 * the broken glass first, then wipe it dry with a cloth"; the drink had been left lying there as the glass went) */
export const WIPE_S = 3
/** what's to be done about a mess next: the glass swept up while any's left (`left`), then the drink wiped up while it's wet (`wet`) */
export const nextClean = (left: number, wet: number): 'sweep' | 'wipe' | 'done' => (left > 0 ? 'sweep' : wet > 0 ? 'wipe' : 'done')
/** whether a server goes to sweep a mess up: on the floor (or the one server, or the owner serving), the first thing they do once they're free
 * (item 1329, the owner's 「外場看到第一時間應該要處理」: ahead of a plate ready to carry out, which waited behind it before, and the glass lay
 * there); the one at the dishes too, while no other's free to (`otherFree`: one of the floor's stood free just now goes, they don't) */
export const sweeps = (duty: Duty, otherFree: boolean) => duty !== 'dish' || !otherFree
/**
 * (item 1329: a server sweeping glass up beside a bar stool had the hand on the pan's grip 1.5 to 2.3 cm into its leg, stood straight on to
 * the glass from the aisle whatever stood there) A bar stool's shape as blender/stools.py makes it (its own frame, before its scale): four
 * legs on the diagonals, each from `top` out of its middle at `ly1` down to `foot` out at `ly0`, `r0` round at the top and `r1` at the foot;
 * its seat `seat` round from `sy0` up to the cushion's top `sy1`
 */
export const STOOL_SHAPE = { top: 0.128 * 0.58, foot: 0.128 * 0.58 + 0.05, ly0: 0.018, ly1: 0.112, r0: 0.026, r1: 0.021, seat: 0.128, sy0: 0.108, sy1: 0.206 }
/** a stool where it's drawn (the bar's frame): its middle, its turn (about y, as three turns it), its scale */
export type StoolAt = { x: number; z: number; yaw: number; k: number }
/** a part of a sweeper kept clear of the stools (their upright frame before their scale: forward +z, their right +x): a ball `r` round */
export type SweepPart = { x: number; y: number; z: number; r: number }
/** a place on the floor (the bar's frame) */
export type FloorPt = { x: number; z: number }
/** how near the stools' legs and seats a sweeper's parts come, stood at (sx, sz) facing (fx, fz) (a unit vector), their scale k: the least
 * gap between any part and any stool (negative: that far into it) */
export function stoolClear(sx: number, sz: number, fx: number, fz: number, k: number, parts: readonly SweepPart[], stools: readonly StoolAt[]): number {
  const S = STOOL_SHAPE
  let least = Infinity
  for (const p of parts) {
    const px = sx + (p.z * fx + p.x * fz) * k, pz = sz + (p.z * fz - p.x * fx) * k, py = p.y * k, pr = p.r * k
    for (const st of stools) {
      const q = st.k, c = Math.cos(st.yaw), s = Math.sin(st.yaw)
      // (the seat, a round block: how far out of it, or how deep in)
      const dx = Math.hypot(px - st.x, pz - st.z) - S.seat * q, dy = Math.max(S.sy0 * q - py, py - S.sy1 * q)
      const seat = dx <= 0 && dy <= 0 ? Math.max(dx, dy) : Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
      if (seat - pr < least) least = seat - pr
      // (each leg, from its top to its foot, thinner as it goes)
      for (let n = 0; n < 4; n++) {
        const a = (n * Math.PI) / 2 + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a)
        const ox = ca * c + sa * s, oz = -ca * s + sa * c
        const tx = st.x + ox * S.top * q, tz = st.z + oz * S.top * q, ty = S.ly1 * q
        const ex = ox * (S.foot - S.top) * q, ez = oz * (S.foot - S.top) * q, ey = (S.ly0 - S.ly1) * q
        const t = Math.max(0, Math.min(1, ((px - tx) * ex + (py - ty) * ey + (pz - tz) * ez) / (ex * ex + ey * ey + ez * ez)))
        const d = Math.hypot(px - tx - ex * t, py - ty - ey * t, pz - tz - ez * t) - (S.r0 + (S.r1 - S.r0) * t) * q - pr
        if (d < least) least = d
      }
    }
  }
  return least
}
/** how near a sweeper may come to a stool (the bar's frame) */
export const SWEEP_STOOL_GAP = 0.02
/** the turns round the glass tried, SWEEP_TURN_STEP at a time: straight on first, then a step either way, out to 45 degrees */
export const SWEEP_TURNS = [0, 1, -1, 2, -2, 3, -3] as const
export const SWEEP_TURN_STEP = Math.PI / 12
/**
 * (item 1329) Where to stand to sweep up glass at (gx, gz) (the bar's frame), come to it from the aisle at (ax, az): straight on from the aisle,
 * `reach` short of it (the aisle itself, the glass within reach of it), unless the sweeper's parts (their scale k) would come nearer a stool
 * than `gap` there; then turned round the glass a step at a time either way, out to 45 degrees, the first that's clear (the broom's reach the
 * same); none clear, the clearest of them. `settle` moves a place where it has to be (off the bar's top). With the turn taken (in steps) and
 * how clear it is
 */
export function sweepStand(gx: number, gz: number, ax: number, az: number, reach: number, k: number, parts: readonly SweepPart[],
  stools: readonly StoolAt[], settle: (p: FloorPt) => void, gap = SWEEP_STOOL_GAP): FloorPt & { turn: number; clear: number } {
  const len = Math.hypot(gx - ax, gz - az)
  const ux = len > 1e-6 ? (gx - ax) / len : 0, uz = len > 1e-6 ? (gz - az) / len : 1
  let best: (FloorPt & { turn: number; clear: number }) | null = null
  for (const turn of SWEEP_TURNS) {
    const c = Math.cos(turn * SWEEP_TURN_STEP), s = Math.sin(turn * SWEEP_TURN_STEP)
    const vx = ux * c - uz * s, vz = ux * s + uz * c
    const at = turn === 0 && len <= reach ? { x: ax, z: az } : { x: gx - vx * reach, z: gz - vz * reach }
    settle(at)
    const fl = Math.hypot(gx - at.x, gz - at.z)
    const fx = fl > 1e-6 ? (gx - at.x) / fl : vx, fz = fl > 1e-6 ? (gz - at.z) / fl : vz
    const clear = stoolClear(at.x, at.z, fx, fz, k, parts, stools)
    if (clear >= gap) return { ...at, turn, clear }
    if (!best || clear > best.clear) best = { ...at, turn, clear }
  }
  return best!
}
/**
 * Swept up a piece at a time (the owner's, 2026-11-13, item 63: the shards were all drawn in and shrunk together from whole to nothing, not
 * as a broom takes them): each piece (shard, crumb, the neck, the base) has its own moment in the sweep, `at`, and goes in GO_SPAN of it,
 * quickly; till then it lies as it fell. `left` runs from 1 (untouched) to 0 (all gone).
 */
export const GO_SPAN = 0.08
/** how much of a piece is still there (1 lying as it fell, 0 gone) with `left` of the mess left, the piece going at `at` */
export const pieceLeft = (left: number, at: number) => Math.max(0, Math.min(1, (left - at) / GO_SPAN + 1))
/** each of n pieces' moment, spread evenly over the sweep from its start to its end, in an order of `rnd`'s (the last going at the end) */
export function sweepOrder(n: number, rnd: () => number): number[] {
  const at = Array.from({ length: n }, (_, i) => Math.min(1, GO_SPAN + (1 - GO_SPAN) * (n > 1 ? i / (n - 1) : 1)))
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [at[i], at[j]] = [at[j], at[i]] }
  return at
}
