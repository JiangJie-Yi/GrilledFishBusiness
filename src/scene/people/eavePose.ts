/*
 * (item 1974, the owner's 「下雨天的時候，人會在等待時候會在階梯避雨」) How one waiting up on the steps out of the rain stands, and what their hands do there (game/guests/eaveWait has
 * what, and when): in the figure's own frame (FolkFigure's `body`): x to their left, y up, z before them. (`lp`, its handL, is their right hand.)
 */
import * as THREE from 'three'
import { EAVE_S, FEEL, type EaveBeat } from '@/game/guests/eaveWait'

/** what they're at, how far into it (s), and how far they've settled into standing there (0..1; `on`: eased in as they come, out as they go) */
export type EavePose = { beat: EaveBeat; t: number; on: number }
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** in and out of a beat's pose: as long as a hand takes there from their side */
const IN_S = 0.42
const eased = (p: EavePose) => p.on * ss(p.t, 0, IN_S) * (1 - ss(p.t, EAVE_S[p.beat] - IN_S, EAVE_S[p.beat]))
/** bent in on themselves a little in the chill (radians): with their arms round them the most; out to the rain with the hand; upright as they look up at it, or in at the door */
const STOOP: Readonly<Record<EaveBeat, number>> = { turn: 0.04, brush: 0.03, watch: 0.03, rub: 0.1, feel: 0.12, hug: 0.13, peek: 0.02 }
export const eaveStoop = (p: EavePose) => p.on * 0.03 + eased(p) * STOOP[p.beat]

/** hands rubbed before the chest, one over the other; a hand held out, its palm up; that hand shaken dry, down before them; arms round them: each hand by the other elbow */
const RUB = { x: 0.04, y: 0.5, z: 0.35, by: 0.03, hz: 2.4 } as const
const OUT = new THREE.Vector3(-0.17, 0.58, 0.49), FLICK = new THREE.Vector3(-0.27, 0.36, 0.3)
const HUG_R = new THREE.Vector3(0.1, 0.45, 0.33), HUG_L = new THREE.Vector3(-0.09, 0.4, 0.37)
const V = new THREE.Vector3()
/** the hands' turns about x with it (the right's, the left's), and how far each has them (0: as they were) */
export const EAVE_TURN = { r: 0, l: 0, rk: 0, lk: 0 }
/** the hands where the beat has them, over where they'd be (`left`: the left's free: no briefcase in it) */
export function eaveHands(p: EavePose, lp: THREE.Vector3, rp: THREE.Vector3, left: boolean) {
  const k = eased(p), o = EAVE_TURN
  o.r = o.l = o.rk = o.lk = 0
  if (k <= 0) return o
  if (p.beat === 'rub') {
    // (in bursts: rubbed, held together a moment, rubbed again)
    const go = 0.35 + 0.65 * ss(Math.sin(p.t * 2.6), -0.3, 0.3), s = Math.sin(p.t * Math.PI * 2 * RUB.hz) * RUB.by * go
    lp.lerp(V.set(-RUB.x, RUB.y + s, RUB.z + 0.4 * s), k); o.r = -1.2; o.rk = k
    if (left) { rp.lerp(V.set(RUB.x, RUB.y - s, RUB.z - 0.4 * s), k); o.l = -1.2; o.lk = k }
  } else if (p.beat === 'hug') {
    // (a shiver as they wrap them round)
    const s = 0.007 * Math.sin(p.t * 44) * ss(p.t, 0.4, 0.6) * (1 - ss(p.t, 1.1, 1.5))
    lp.lerp(V.copy(HUG_R), k); lp.x += s
    if (left) { rp.lerp(V.copy(HUG_L), k); rp.x += s }
    o.r = -0.9; o.rk = k
    if (left) { o.l = -0.9; o.lk = k }
  } else if (p.beat === 'feel') {
    // (out, its palm up, a little up and down as the drops come on it; then back in and down before them, shaken, and to their side)
    const out = ss(p.t, 0, FEEL.out) * (1 - ss(p.t, FEEL.in, FEEL.flick)), sh = ss(p.t, FEEL.flick - 0.12, FEEL.flick) * (1 - ss(p.t, FEEL.flick + 0.42, FEEL.flick + 0.6))
    lp.lerp(V.copy(OUT).setY(OUT.y + 0.008 * Math.sin(p.t * 5)), out * p.on)
    lp.lerp(V.set(FLICK.x, FLICK.y + 0.05 * Math.sin((p.t - FEEL.flick) * Math.PI * 2 * 6), FLICK.z), sh * p.on)
    o.r = 1.25 * out - 0.5 * sh; o.rk = Math.max(out, sh) * p.on
    if (left) { rp.lerp(V.copy(HUG_L), 0.85 * k); o.l = -0.9; o.lk = 0.85 * k }
  }
  return o
}
