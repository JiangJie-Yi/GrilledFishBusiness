/**
 * (item 1733, the owner's 「老闆端魚出去餵食貓咪時開門，一手開門的細節要做到，畫面要合理。」) the owner through the shop's way in on his way out to a
 * cat at the door with its plate (staff/Boss's CatTrip), and in again: it had slid open by itself as he came up to it, the plate in both his
 * hands. Now: the plate goes into his left hand as he comes up to it (`one`), he stops before it (`stop`, his way's units), his free hand out
 * to its pull and on it, and slides it open (game/world/slideDoor's ownerDoorBeat), on through it as it rolls the last of its way, side on in
 * the doorway (`aside`), a step past it (`past`) he turns back to it, his hand out to its pull, draws it shut and lets it run home; turned
 * back round to his way, on. Coming in the same, from the street's side. Someone else wanting it open (DOOR_PULL.wanted) has it: he lets go,
 * and doesn't shut it on them. His hand's place (`at`, the world's) and how far out to it he is (`hand`) go to catPalms; his facing
 * (`face`, his parent's yaw) and how far side on he is to Boss's turning.
 */
import * as THREE from 'three'
import { DOOR_INV, DOOR_OPEN, DOOR_PULL } from '@/shops/grill/guestbar/shopFront'
import { DOOR_HAND_UP, DOOR_THROUGH, DOOR_ZONE, OWN_GO, ownerDoorBeat } from '@/game/world/slideDoor'
import { doorTaken } from './doorRun'

export type FrontGate = {
  /** the way it's for (Boss's bd.pts), going out (or in), where along it (its units) he stops before the door, and a step past it */
  pts: THREE.Vector3[]; out: boolean; stop: number; cross: number; past: number
  step: 'come' | 'wait' | 'open' | 'through' | 'shut' | 'done'; t: number
  /** whether the door's in his hand (he slid it open; it's held open for him while he goes through) */
  mine: boolean
  /** the plate in one hand (0 to 1, eased), his free hand out to the pull (0 to 1) and where it is (the world's) */
  one: number; hand: number; at: THREE.Vector3
  /** turned back to it to shut it: his yaw as he stopped there; let go of it (someone else wanting it) */
  yaw0: number; gaveUp: boolean
  /** the way doesn't go through it */
  none?: boolean
}

/** (the door's frame: DOOR_INV's; the world's scale in it) how far before the leaves' line he stops to slide it open, coming out of the
 * genkan or up the step from the street; how far past it he stops to shut it behind him; how far out from it his way's looked at for it */
export const GATE_STOP = 0.42, GATE_STOP_OUT = 0.5, GATE_PAST = 0.55, GATE_ACROSS = 0.55
/** (s) how long the plate's going into his one hand takes, and how long he waits for it at most, someone else sliding it */
const ONE_S = 0.4, WAIT_MOST = 3
/** how far side on he's turned in the doorway (rad), from how far either side of its line (the door's frame) */
export const ASIDE = 0.5, ASIDE_FROM = 0.45
/** (the door's frame, a hand's breadth DOOR_PULL.face being the world's 5 cm) his hand on the pull's face, and on the leaf's edge from inside
 * (customers' PULL_IN, PULL_EDGE) */
const PULL_IN = 2.5, PULL_EDGE = 0.12
/** how far round he has the pull on his right as he faces it (rad) */
const PULL_RIGHT = 0.45
/** (rad) shutting it behind him: turned back round to it (the leaf's pull is on the other side of the doorway from his free hand as he comes
 * through: about half a turn, measured), the pull well round on his free hand's side, by his shoulder: not stood square on to it, the plate
 * in his other hand kept out of the doorway */
const SHUT_RIGHT = 1.0
/** (s) how long he takes turning to it as his hand goes out to it */
const TURN_TO_S = 0.35

const V = new THREE.Vector3(), Q = new THREE.Vector3()
const doorReady = () => Math.abs(DOOR_INV.elements[15] - 1) < 1e-9 && Math.abs(DOOR_INV.determinant() - 1) > 1e-6
const inDoor = (w: THREE.Vector3, out: THREE.Vector3) => out.copy(w).applyMatrix4(DOOR_INV)

/** the way's door crossing (null: it doesn't go through it): kept while it's the same way */
export function frontGateOf(was: FrontGate | undefined, pts: THREE.Vector3[], len: number, par: THREE.Object3D, wsc: number): FrontGate | null {
  if (was && was.pts === pts) return was
  if (!doorReady() || pts.length < 2) return null
  // (along it every centimetre of the world: where it crosses the leaves' line in the doorway)
  const step = 0.01 / wsc, n = Math.ceil(len / step)
  const zs: number[] = [], xs: number[] = []
  let seg = 0, segAt = 0
  for (let i = 0; i <= n; i++) {
    const d = Math.min(len, i * step)
    while (seg < pts.length - 2 && segAt + pts[seg].distanceTo(pts[seg + 1]) < d) { segAt += pts[seg].distanceTo(pts[seg + 1]); seg++ }
    const sl = pts[seg].distanceTo(pts[seg + 1]) || 1
    V.copy(pts[seg]).lerp(pts[seg + 1], Math.min(1, (d - segAt) / sl))
    par.localToWorld(V)
    inDoor(V, Q)
    zs.push(Q.z); xs.push(Q.x)
  }
  const L = DOOR_ZONE.line
  let ci = -1
  for (let i = 1; i < zs.length; i++) if ((zs[i - 1] - L) * (zs[i] - L) <= 0 && zs[i - 1] !== zs[i] && Math.abs(xs[i] - DOOR_THROUGH.x) < GATE_ACROSS) { ci = i; break }
  if (ci < 0) return { pts, out: true, stop: 0, cross: 0, past: 0, step: 'done', t: 0, mine: false, one: 0, hand: 0, at: new THREE.Vector3(), yaw0: 0, gaveUp: false, none: true }
  const out = zs[ci] > zs[ci - 1], sg = out ? 1 : -1
  let si = 0
  for (let i = ci; i >= 0; i--) if (sg * (zs[i] - L) <= -(out ? GATE_STOP : GATE_STOP_OUT)) { si = i; break }
  let pi = zs.length - 1
  for (let i = ci; i < zs.length; i++) if (sg * (zs[i] - L) >= GATE_PAST) { pi = i; break }
  const at = (i: number) => Math.min(len, i * step)
  // (on a way back begun in the doorway, the door already his: held open for him still)
  const mine = DOOR_PULL.by != null && was?.mine === true
  return { pts, out, stop: at(si), cross: at(ci), past: at(pi), step: 'come', t: 0, mine, one: was?.one ?? 0, hand: 0, at: new THREE.Vector3(), yaw0: 0, gaveUp: false }
}

/** let go of the door, if it's his */
export function frontGateLet(g: FrontGate | null | undefined, me: THREE.Object3D) {
  if (DOOR_PULL.by === me) { DOOR_PULL.by = null; DOOR_PULL.shutting = false }
  if (g) { g.mine = false; g.hand = 0 }
}

/** his hand's place on the pull (the world's) for the leaf `drawn` open: from his side of it (`outside`: the street's), and from inside, shutting,
 * on the leaf's edge in the doorway (the leaf runs open outside the fixed one, its pull behind it) */
function pullAt(drawn: number, outside: boolean, shutting: boolean, me: THREE.Object3D, out: THREE.Vector3) {
  out.copy(DOOR_PULL.shut)
  if (outside || shutting) out.addScaledVector(DOOR_PULL.run, drawn)
  if (!outside) out.addScaledVector(DOOR_PULL.run, -PULL_EDGE)
  out.addScaledVector(DOOR_PULL.face, outside ? PULL_IN : shutting ? -PULL_IN * 0.4 : -PULL_IN)
  // (item 2012: no higher than his short arm has it)
  out.y = Math.min(out.y, me.getWorldPosition(V).y + DOOR_HAND_UP * me.getWorldScale(V).y)
  return out
}

const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** his yaw (his parent's frame) with `w` (the world's) on his right PULL_RIGHT round from straight before him; `rs` which side of him his right
 * hand is (his own x) */
function faceTo(w: THREE.Vector3, par: THREE.Object3D, x: number, z: number, rs: number, round = PULL_RIGHT) {
  par.worldToLocal(V.copy(w))
  return Math.atan2(V.x - x, V.z - z) - rs * round
}

export type GateNow = { stop: boolean; dMax: number; face: number | null; aside: number }
const NOW: GateNow = { stop: false, dMax: Infinity, face: null, aside: 0 }

/**
 * a frame of it: `me` his mover, where he is along his way (`d`) and stands (`x`, `z`, his parent's), facing `yaw`; `rs` his right hand's side;
 * `plate` whether the plate's in his hands. What he does: stopped (`stop`), no further along his way than `dMax`, facing `face` (null: his way's),
 * turned side on by `aside` (rad, on to his way's)
 */
export function frontGateStep(g: FrontGate, me: THREE.Object3D, par: THREE.Object3D, d: number, dt: number, x: number, z: number, yaw: number, rs: number, plate: boolean): GateNow {
  NOW.stop = false; NOW.dMax = Infinity; NOW.face = null; NOW.aside = 0
  const outside = !g.out, L = DOOR_ZONE.line
  // (the plate into his one hand from a little before his stop till a little past his shutting it; his other hand back on it then)
  const oneWant = plate && g.step !== 'done' && d >= g.stop - 0.6 / Math.max(1e-3, par.getWorldScale(V).x) ? 1 : 0
  g.one += Math.max(-dt / ONE_S, Math.min(dt / ONE_S, oneWant - g.one))
  if (g.step === 'come') {
    NOW.dMax = g.stop
    if (d < g.stop - 1e-4) return NOW
    NOW.stop = true
    // (it's open already (someone else's going through, or he's in the doorway on his way back): through it; someone sliding it: waits)
    if ((DOOR_PULL.by && DOOR_PULL.by !== me) || doorTaken('front')) { g.step = 'wait'; g.t = 0 }
    else if (g.mine || DOOR_OPEN.k >= 0.15) { g.step = DOOR_OPEN.k >= OWN_GO || g.mine ? 'through' : 'wait'; g.t = g.mine ? 9 : 0 }
    else if (g.one >= 0.999 || !plate) { g.step = 'open'; g.t = 0; g.yaw0 = yaw }
    return NOW
  }
  if (g.step === 'wait') {
    NOW.stop = true; NOW.dMax = g.stop
    g.t += dt
    if (DOOR_OPEN.k >= OWN_GO || g.t > WAIT_MOST) { g.step = 'through'; g.mine = false; g.t = 9 }
    else if (!DOOR_PULL.by && !doorTaken('front') && DOOR_OPEN.k < 0.15) { g.step = 'open'; g.t = 0; g.yaw0 = yaw }
    return NOW
  }
  if (g.step === 'open' || g.step === 'through') {
    if (g.step === 'open') { NOW.stop = true; NOW.dMax = g.stop }
    g.t += dt
    const b = ownerDoorBeat('open', g.t)
    if (g.step === 'open' || g.mine) {
      // (someone else wanting it open as he slides it: it's theirs, opening; his hand back)
      if (DOOR_PULL.wanted && DOOR_PULL.by === me) frontGateLet(g, me)
      else if (b.drawn !== null && g.t < 8) { DOOR_PULL.by = me; DOOR_PULL.shutting = false; DOOR_PULL.drawn = b.drawn; g.mine = true }
      g.hand = g.mine ? b.hand : Math.max(0, g.hand - dt * 4)
      pullAt(DOOR_PULL.drawn, outside, false, me, g.at)
      // (turned to it as his hand goes out, the pull on his right)
      if (g.step === 'open') { const k = Math.min(1, g.t / TURN_TO_S); NOW.face = g.yaw0 + angle(faceTo(g.at, par, x, z, rs) - g.yaw0) * k * k * (3 - 2 * k) }
    } else g.hand = Math.max(0, g.hand - dt * 4)
    if (g.step === 'open' && b.go) g.step = 'through'
    if (g.step === 'through') {
      // (side on in the doorway, eased in and out either side of it)
      inDoor(par.localToWorld(V.set(x, 0, z)), Q)
      const k = 1 - Math.min(1, Math.abs(Q.z - L) / ASIDE_FROM)
      NOW.aside = rs * ASIDE * k * k * (3 - 2 * k)
      if (d >= g.past - 1e-4) {
        if (!DOOR_PULL.wanted && (DOOR_PULL.by === me || !DOOR_PULL.by) && DOOR_OPEN.k > 0.5) { g.step = 'shut'; g.t = 0; g.yaw0 = yaw; g.gaveUp = false }
        else { frontGateLet(g, me); g.step = 'done' }
        NOW.stop = g.step === 'shut'
      }
    }
    return NOW
  }
  if (g.step === 'shut') {
    NOW.stop = true; NOW.dMax = g.past
    g.t += dt
    const b = ownerDoorBeat('shut', g.t)
    if (!g.gaveUp && DOOR_PULL.wanted && b.drawn !== null && b.hand > 0) { g.gaveUp = true; frontGateLet(g, me) }
    if (!g.gaveUp && b.drawn !== null) {
      // (the leaf in his hand only once it's on the pull: till then held open as it is)
      DOOR_PULL.by = me; DOOR_PULL.shutting = b.hand >= 0.999 || b.drawn < 1; DOOR_PULL.drawn = b.drawn; g.mine = true
    } else if (DOOR_PULL.by === me) frontGateLet(g, me)
    g.hand = b.hand
    pullAt(g.gaveUp ? DOOR_OPEN.k : DOOR_PULL.by === me ? DOOR_PULL.drawn : 0, !outside, true, me, g.at)
    NOW.face = g.yaw0 + angle(faceTo(g.at, par, x, z, rs, SHUT_RIGHT) - g.yaw0) * b.turn
    if (b.go) { g.step = 'done'; frontGateLet(g, me) }
    return NOW
  }
  return NOW
}
