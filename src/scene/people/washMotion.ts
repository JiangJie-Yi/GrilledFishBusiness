import * as THREE from 'three'
import type { WashBeat } from '@/game/service/handWash'
import { PLATE_DIMS } from '@/game/service/plateSize'

/**
 * Washing a plate up by hand, posed (item 174, the owner's, 2026-11-15: 「別再讓我看到這麼低水平的動畫」: the plates went from the stack to the
 * basket by themselves while his hands circled inside the counter): from a beat of it (game/handWash's washBeat, its share `k` 0..1) and the
 * points it moves between, where each hand is, the plate (where, how it's turned, drawn as deep as the sink's or as the basket's), how much
 * smear and suds are on it, whether it drips, where the tap's stream meets it, and the sponge in the right hand. One frame for all of it (the
 * caller's), up +y; nothing made new per frame.
 */
export type WashPoints = {
  /** the top dirty plate's middle where it lies (on the stack, or on the basin's floor), and how it's turned about its middle there */
  stack: THREE.Vector3
  stackSpin: number
  /** where it's worked: its middle over the water by the basin's near edge (its lower rim dips in) */
  work: THREE.Vector3
  /** the water's top (the drips fall to it) */
  waterY: number
  /** the tap's mouth while it runs (rinsed under it), else null (swished in the water) */
  spout: THREE.Vector3 | null
  /** the basket's next slot: the plate's middle standing in it, and the way the slots run (its face turned that way) */
  slot: THREE.Vector3
  along: THREE.Vector3
  /** flat and unit: from the work toward him (the plate's face is turned to him), and his left */
  toward: THREE.Vector3
  left: THREE.Vector3
  /** the sponge on its dish */
  spongeHome: THREE.Vector3
  /** (item 1889) the washing-up liquid's pump, its head's top, and the tap's lever (none found: null) */
  pump?: THREE.Vector3 | null
  tap?: THREE.Vector3 | null
  /** his left hand where the last plate left it (in the basket's slot), or where it rests; his hands at rest */
  fromL: THREE.Vector3
  restL: THREE.Vector3
  restR: THREE.Vector3
  /** the plate's radius as it's drawn; and one with corners (item 1831: the long plate, the platter), its half length and its half width (`r` its
   * half width then) */
  r: number
  half?: readonly [number, number]
}

export type WashPose = {
  left: THREE.Vector3
  right: THREE.Vector3
  /** the plate: shown in his hand, its middle, its turn, how deep it's drawn (1 the sink's, 0 the draining rack's, a little shallower) */
  held: boolean
  plate: THREE.Vector3
  plateQ: THREE.Quaternion
  deep: number
  /** what's left of its smear (1 as it came .. 0), the suds on it (0..1), and water running off it (0..1) */
  smear: number
  foam: number
  wet: number
  /** where the tap's stream meets its face (the stream stops there), or null */
  stream: THREE.Vector3 | null
  /** the sponge: where, turned how (its flat side to the plate as it scrubs) */
  sponge: THREE.Vector3
  spongeQ: THREE.Quaternion
}

export const newWashPose = (): WashPose => ({
  left: new THREE.Vector3(), right: new THREE.Vector3(), held: false, plate: new THREE.Vector3(), plateQ: new THREE.Quaternion(), deep: 1,
  smear: 1, foam: 0, wet: 0, stream: null, sponge: new THREE.Vector3(), spongeQ: new THREE.Quaternion(),
})

const UP = new THREE.Vector3(0, 1, 0)
const ease = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c) }
/** a share of a beat between two of its points (0 before `a`, 1 after `b`) */
const span = (k: number, a: number, b: number) => (k - a) / (b - a)
// (scratch, kept)
const N = new THREE.Vector3(), U = new THREE.Vector3(), L = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3()
const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), QI = new THREE.Quaternion(), SPIN = new THREE.Quaternion()
const SX = new THREE.Vector3(), SZ = new THREE.Vector3(), SM = new THREE.Matrix4()
const STREAM_AT = new THREE.Vector3()
/** how far the plate's face is turned up from flat toward him, as it's worked (rad), and rinsed under the tap (steeper: the water runs off) */
const WORK_TILT = 0.95
const RINSE_TILT = 1.15
/** (item 1831) how far a plate's middle is over its lower edge as it's worked (`r` half as far as it is from there to its upper one, flat) */
export const workedUp = (r: number) => r * Math.sin(WORK_TILT)
/** the plate's normal: straight up tilted toward him by `a` */
const tilted = (p: WashPoints, a: number, out: THREE.Vector3) => out.copy(UP).multiplyScalar(Math.cos(a)).addScaledVector(p.toward, Math.sin(a)).normalize()
/** the plate turned so its face looks along `n`, spun about it by `s` */
const turned = (n: THREE.Vector3, s: number, out: THREE.Quaternion) => out.setFromUnitVectors(UP, n).multiply(SPIN.setFromAxisAngle(UP, s))
/** (item 1831) a plate stood up in a rack, its face along `along`: a round one whichever way round; one with corners on its end, its length up (on its long
 * side the platter's wider than the rack's rods); `along` a little up, it leans back that much (item 1955) */
export const standing = (cornered: boolean, along: THREE.Vector3, out: THREE.Quaternion) =>
  cornered ? out.setFromRotationMatrix(SM.makeBasis(SX.copy(UP).addScaledVector(along, -along.y).normalize(), along, SZ.crossVectors(SX, along))) : out.setFromUnitVectors(UP, along)
/** how far out before the draining rack's row a plate's near edge goes by those standing in it (the widest's half, and a finger over), and how far over its
 * place it comes in, its lower edge clear of the hoop (blender/sink.py: 7.8 cm over the rods) */
const RACK_OUT = PLATE_DIMS.wide.w / 2 + 0.014, RACK_OVER = 0.094
const RF = new THREE.Vector3(), RO = new THREE.Vector3()
/** the way out of the draining rack to its front, flat (its plates face along `face`) */
export const rackFront = (face: THREE.Vector3, out: THREE.Vector3) => out.crossVectors(UP, RF.copy(face).setY(0).normalize())
/**
 * (item 1955) a plate's middle, `k` (0..1) of its way from `from` into the draining rack at `slot`: out before the row (`half` its half width), along it to its
 * own bay, over the hoop and in between that bay's two wires, down onto the rods. It went straight there, through every plate standing nearer
 */
export function rackWay(k: number, from: THREE.Vector3, slot: THREE.Vector3, face: THREE.Vector3, half: number, out: THREE.Vector3) {
  rackFront(face, RO)
  const dx = from.x - slot.x, dz = from.z - slot.z, along = dx * RF.x + dz * RF.z, front = dx * RO.x + dz * RO.z, up = from.y - slot.y
  const gone = ease(span(k, 0.04, 0.6)), wide = ease(span(k, 0, 0.3)), inward = ease(span(k, 0.58, 0.84)), rise = ease(span(k, 0, 0.42)), down = ease(span(k, 0.8, 1))
  return out.copy(slot).addScaledVector(RF, along * (1 - gone)).addScaledVector(RO, (front + (RACK_OUT + half - front) * wide) * (1 - inward))
    .addScaledVector(UP, (up + (RACK_OVER - up) * rise) * (1 - down))
}
/** how far round the plate's turned in the hand as it's scrubbed: a round one; one with corners is held as it was taken up */
const spun = (p: WashPoints) => (p.half ? 0 : 2.4)
/** a point on the plate's rim: the way `dir` lies across its face (`dir` put flat on the face), a little in from its edge that way */
function rim(at: THREE.Vector3, q: THREE.Quaternion, dir: THREE.Vector3, p: WashPoints, out: THREE.Vector3) {
  N.copy(UP).applyQuaternion(q)
  V.copy(dir).addScaledVector(N, -N.dot(dir))
  if (V.lengthSq() < 1e-8) V.set(1, 0, 0).addScaledVector(N, -N.x)
  V.normalize()
  let r = p.r
  if (p.half) {
    const own = SX.copy(V).applyQuaternion(QI.copy(q).invert()), x = Math.abs(own.x), z = Math.abs(own.z)
    r = Math.min(x > 1e-6 ? p.half[0] / x : Infinity, z > 1e-6 ? p.half[1] / z : Infinity)
  }
  return out.copy(at).addScaledVector(V, r * 0.92)
}
/** where the right hand waits with the sponge: by the basin's edge on his right, a little in toward him from the work */
function waiting(p: WashPoints, out: THREE.Vector3) {
  return out.copy(p.work).addScaledVector(p.left, -p.r * 1.25).addScaledVector(p.toward, p.r * 0.6).addScaledVector(UP, p.r * 0.35)
}
/** the left hand on the plate: on its left rim; as it's stood up in the draining rack (`up` 0..1), on its edge toward the rack's front, over its middle
 * (item 1955: its top, a tall one's as high as his head, his hand down among the others) */
function grip(at: THREE.Vector3, q: THREE.Quaternion, p: WashPoints, up: number, out: THREE.Vector3) {
  rim(at, q, p.left, p, W)
  if (up <= 0) return out.copy(W)
  rim(at, q, rackFront(p.along, RO).multiplyScalar(0.72).addScaledVector(UP, 0.7), p, out)
  return out.lerp(W, 1 - up)
}
/** the plate's middle and turn where its rinse leaves it (where the basket's beat starts from) */
function rinsed(p: WashPoints, at: THREE.Vector3, q: THREE.Quaternion) {
  if (p.spout) {
    at.set(p.spout.x, Math.max(p.work.y, p.waterY + p.r * Math.sin(RINSE_TILT) * 0.95), p.spout.z)
    turned(tilted(p, RINSE_TILT, N), p.stackSpin + spun(p), q)
  } else {
    at.copy(p.work)
    turned(tilted(p, WORK_TILT * 0.65, N), p.stackSpin + spun(p), q)
  }
}

/** the sponge taken up off its dish (`back`: put back on it): the right hand reaching out for it and coming back with it */
export function spongePose(k: number, back: boolean, p: WashPoints, out: WashPose) {
  const t = back ? 1 - k : k
  // (his hand goes out most of the way toward the dish; the sponge comes the rest of the way into it)
  const reach = V.copy(p.restR).lerp(p.spongeHome, 0.72)
  const wait = waiting(p, W)
  if (t < 0.5) out.right.copy(p.restR).lerp(reach, ease(span(t, 0, 0.5)))
  else out.right.copy(reach).lerp(wait, ease(span(t, 0.5, 1)))
  out.left.copy(p.restL)
  out.sponge.copy(p.spongeHome).lerp(out.right, ease(span(t, 0.35, 0.62)))
  out.spongeQ.identity()
  out.held = false
  out.foam = 0
  out.wet = 0
  out.stream = null
}

/** (item 1889) the washing-up liquid squeezed onto the sponge (`k` 0..1; the pump goes down at SOAP_PRESS of it): the sponge held out under the spout in
 * the right hand, the left over onto the pump's head, down with it and up, and back */
export function soapPose(k: number, p: WashPoints, out: WashPose) {
  const pump = p.pump ?? p.spongeHome, go = ease(span(k, 0, 0.36)) * (1 - ease(span(k, 0.74, 1)))
  const down = ease(span(k, SOAP_PRESS - 0.1, SOAP_PRESS)) * (1 - ease(span(k, SOAP_PRESS + 0.12, SOAP_PRESS + 0.24)))
  waiting(p, W)
  U.copy(pump).addScaledVector(p.toward, 0.06).addScaledVector(UP, -0.055)
  out.right.copy(W).lerp(U, go)
  U.copy(pump).addScaledVector(UP, 0.02 + 0.05 * Math.sin(Math.PI * Math.min(1, k / 0.36)) - 0.014 * down)
  out.left.copy(p.restL).lerp(U, go)
  out.sponge.copy(out.right)
  out.spongeQ.identity()
  out.held = false
  out.foam = 0
  out.wet = 0
  out.stream = null
}
/** how far through that the pump's pressed */
export const SOAP_PRESS = 0.5
/** (item 1889) all washed: the right hand to the tap's lever to shut it, both drawn back over the basin, a shake of the water off them */
export function offPose(k: number, p: WashPoints, out: WashPose) {
  const tap = p.tap ?? p.spongeHome, go = ease(span(k, 0, 0.35)) * (1 - ease(span(k, 0.45, 0.7))), shake = k > 0.68 ? Math.sin((k - 0.68) * 60) * 0.02 * (1 - ease(span(k, 0.85, 1))) : 0
  out.right.copy(waiting(p, W)).lerp(tap, go).addScaledVector(UP, shake)
  out.left.copy(p.work).addScaledVector(p.left, p.r * 0.7).addScaledVector(p.toward, p.r * 0.4).addScaledVector(UP, p.r * 0.35 + shake)
  out.held = false
  out.foam = 0
  out.wet = 0
  out.stream = null
}

/** where the stream falling straight down from the tap's mouth meets the plate's face (`out`'s), if it's on it */
function streamOn(p: WashPoints, out: WashPose) {
  if (!p.spout) return
  N.copy(UP).applyQuaternion(out.plateQ)
  if (Math.abs(N.y) <= 0.05) return
  const y = out.plate.y - (N.x * (p.spout.x - out.plate.x) + N.z * (p.spout.z - out.plate.z)) / N.y
  STREAM_AT.set(p.spout.x, y, p.spout.z)
  if (y < p.spout.y && STREAM_AT.distanceTo(out.plate) < p.r * 0.95) out.stream = STREAM_AT
}

/** a beat of a plate's washing, posed (the sponge in the right hand all along) */
export function washPose(beat: WashBeat, k: number, p: WashPoints, out: WashPose) {
  out.stream = null
  out.deep = 1
  waiting(p, out.right)
  if (beat === 'take') {
    // (the left hand from where it was to the top plate's left rim; the plate still on the stack, not yet in hand)
    turned(UP, p.stackSpin, Q0)
    grip(p.stack, Q0, p, 0, U)
    out.left.copy(p.fromL).lerp(U.addScaledVector(UP, 0.012), ease(span(k, 0, 0.85)))
    // (lifted a little toward the end: it's coming off the stack)
    out.held = false
    out.smear = 1
    out.foam = 0
    out.wet = 0
  } else if (beat === 'bring') {
    // (up off the stack and over to the water, its face coming round to him; item 1889: under the running tap on the way, the worst of it off
    // before it's rubbed)
    const by = p.spout ? 0.42 : 1, e = ease(k / by), on = p.spout ? ease(span(k, 0.68, 1)) : 1
    if (p.spout) U.set(p.spout.x, Math.max(p.work.y, p.waterY + p.r * Math.sin(RINSE_TILT) * 0.95), p.spout.z).lerp(p.work, on)
    else U.copy(p.work)
    out.plate.copy(p.stack).lerp(U, e).addScaledVector(UP, p.r * 0.8 * Math.sin(Math.PI * Math.min(1, k / by)))
    turned(UP, p.stackSpin, Q0)
    turned(tilted(p, p.spout ? RINSE_TILT + (WORK_TILT - RINSE_TILT) * on : WORK_TILT, N), p.stackSpin, Q1)
    out.plateQ.copy(Q0).slerp(Q1, e)
    out.held = true
    out.smear = 1
    out.foam = 0
    out.wet = p.spout ? ease(span(k, 0.3, 0.5)) : 0
    grip(out.plate, out.plateQ, p, 0, out.left)
    streamOn(p, out)
  } else if (beat === 'scrub') {
    // (held over the water, turned round slowly in the left hand (a round one); the sponge going round on its face, two and a half times, out
    // along it as far as it's long; the smear going, the suds coming)
    out.plate.copy(p.work).addScaledVector(UP, 0.006 * Math.sin(Math.PI * 4 * k))
    turned(tilted(p, WORK_TILT, N), p.stackSpin + spun(p) * ease(k), out.plateQ)
    out.held = true
    grip(out.plate, out.plateQ, p, 0, out.left)
    N.copy(UP).applyQuaternion(out.plateQ)
    // (two ways across its face: up it, and across it)
    U.copy(UP).addScaledVector(N, -N.y).normalize()
    L.crossVectors(N, U)
    const a = Math.PI * 2 * 2.5 * k, rr = p.r * 0.42, across = p.half ? p.half[0] * 0.5 : rr
    // (coming in from where it waited, going round, and back out a little at the end)
    V.copy(out.plate).addScaledVector(N, p.r * 0.2).addScaledVector(U, Math.cos(a) * rr).addScaledVector(L, Math.sin(a) * across)
    out.right.lerp(V, ease(span(k, 0, 0.12)) * (1 - ease(span(k, 0.9, 1))))
    out.smear = 1 - ease(span(k, 0.05, 0.85))
    out.foam = ease(span(k, 0, 0.5))
    out.wet = 0
  } else if (beat === 'rinse') {
    // (under the running tap, its face to the water and rocked as it comes clean, the suds going; with the tap shut, swished in the basin)
    rinsed(p, U, Q1)
    const e = ease(span(k, 0, 0.3))
    turned(tilted(p, WORK_TILT, N), p.stackSpin + spun(p), Q0)
    out.plate.copy(p.work).lerp(U, e)
    out.plateQ.copy(Q0).slerp(Q1, e)
    const rock = Math.sin(Math.PI * 2 * 1.5 * k) * (1 - ease(span(k, 0.85, 1)))
    if (p.spout) out.plateQ.multiply(SPIN.setFromAxisAngle(UP, rock * (p.half ? 0.06 : 0.35)))
    else out.plate.addScaledVector(p.left, rock * p.r * 0.45).addScaledVector(UP, -p.r * 0.35 * Math.sin(Math.PI * k))
    out.held = true
    grip(out.plate, out.plateQ, p, 0, out.left)
    out.smear = 0
    out.foam = 1 - ease(span(k, 0.1, 0.8))
    out.wet = ease(span(k, 0.15, 0.35))
    streamOn(p, out)
  } else {
    // (up out of the water and round to the draining rack's next bay (rackWay), stood up on its edge on the way, let go of at the end; drawn as shallow
    // as the rack's are as it goes in)
    rinsed(p, U, Q0)
    rackWay(k, U, p.slot, p.along, p.half?.[1] ?? p.r, out.plate)
    standing(!!p.half, p.along, Q1)
    out.plateQ.copy(Q0).slerp(Q1, ease(span(k, 0.04, 0.52)))
    out.deep = 1 - ease(span(k, 0.6, 1))
    out.held = true
    grip(out.plate, out.plateQ, p, ease(span(k, 0.2, 0.8)), out.left)
    out.smear = 0
    out.foam = 0
    out.wet = 1 - ease(span(k, 0, 0.6))
  }
  // (the sponge in the right hand, a little in front of the palm, its flat side to the plate while it scrubs)
  out.sponge.copy(out.right)
  if (beat === 'scrub' && out.held) {
    N.copy(UP).applyQuaternion(out.plateQ)
    out.sponge.addScaledVector(N, -p.r * 0.1)
    out.spongeQ.setFromUnitVectors(UP, N)
  } else out.spongeQ.identity()
}
