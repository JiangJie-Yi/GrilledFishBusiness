import * as THREE from 'three'
import { aimSleeve, capShare, elbowOf, newAim, newElbow, SLEEVE, type BodyRound } from '@/game/staff/armReach'
import { SHORT_ARM } from '@/game/staff/shortArm'
import { SHORT_DEV } from './bodyReach'

/*
 * (items 1692, 1699, 1700, 1706: the owner's; item 1729, the owner's 「其他角色也跟老闆一樣長出肩膀，就照老闆的版型去做」: every figure's) the
 * short sleeves of blender/common.py's sleeve, one each side of a figure (boss.py's BossArmL/R, the staff's the same names; folk.py's
 * FolkArmL/R), each moved by one part of the figure's one shape (scene/people/rigidSkin) at its shoulder. The part turns its sleeve as its
 * matrix is brought up to date (as the renderer brings the room's up to date before drawing it, after every frame's moving of the hands, by
 * whichever code moved them): toward where its hand's wrist is now (its rest's wrist carried by the hand's part as it is), by
 * game/staff/armReach's aimSleeve. So nothing that moves a figure's hands has to know of its sleeves; the hands float below them as they
 * always did.
 */

/** the shoulder (the sleeve's top, its turn's middle), the wrist it hangs toward as made (blender/boss.py's and folk.py's T and W, the
 * figure's right; its left the same across it), and its length to its cuff (a kimono's a little longer: what it turns about is the same) */
export const SLEEVE_ARM = { T: [0.21, 0.475, 0] as const, W: [0.31, 0.322, 0.05] as const, len: 0.115 }

/** where a sleeve is, in its part's parent's frame (T, W, the way it hangs `a`, its rest turn `q0`); its hand's name and where that hand
 * rests in its own parent's frame (`rest`), the wrist there (`Wh`); `up`: the hand's parent is the sleeve's parent's parent (the staff's
 * hands on their body, their sleeves on their waist, which stoops); `body` the figure's round in the sleeve's parent's frame */
type ArmSpec = { side: number; T: number[]; W: number[]; Wh: number[]; a: number[]; q0: number[]; hand: string; rest: number[]; up: boolean; body: number[] }
/** what a sleeve's part has found (its hand's part), when it was last turned, the wrist it turned toward then, and whether it had settled
 * there (nothing to do again while the wrist stays put) */
type ArmState = { hand: THREE.Object3D | null; t: number; w: [number, number, number]; still: boolean; far: number; bend: number; cuff: THREE.Object3D | null }

/**
 * (item 1851, the owner's shot of a cat being stroked by a hand with no arm to it) A hand reached far out to something (a cat on the ground) has its
 * arm drawn out to it: its hand's `userData.armOut` (0 its sleeve as ever, swinging on its shoulder, its hand floating below it .. 1 all the way), set
 * by whoever puts the hand there and back to 0 as it comes back. The sleeve points straight at the wrist and is as long as it takes for its cuff to be on
 * it (CUFF_IN over the wrist, short of it: the mitten's round fills it), and a little slimmer: the same few faces, longer
 * (item 1951: `inn` over CUFF_IN for one turned so its round doesn't: a hand round a phone, PHONE_CUFF, a hairline of daylight between the two)
 */
const CUFF_IN = -0.045
export const PHONE_CUFF = -0.027
export const CUFF_PART = (arm: string) => `${arm}Cuff`
/** (item 1953: `elbow`, bent there: that much of its way off the straight line, out to its side (`out`) and up, armReach's elbowOf; left out, straight. The sleeve's own two
 * parts are its halves: its puffed ring, RING down it, the elbow, its cuff at the wrist) */
export const reachArm = (hand: THREE.Object3D | null | undefined, k: number, inn?: number, elbow = 0, out = 0.55) => {
  if (hand) { hand.userData.armOut = k; hand.userData.armIn = inn; hand.userData.armBend = elbow; hand.userData.armSide = out }
}
const RING = 0.05

const W_AT = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), A = new THREE.Vector3(), D = new THREE.Vector3()
const Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), Q2 = new THREE.Quaternion()
const AIM = newAim(), ELBOW = newElbow(), FORE = new THREE.Vector3(), CUFF_AT = new THREE.Vector3(), CUFF_SCALE = new THREE.Vector3()

/** the sleeve's hang as made (unit, its part's own -y down it) and its rest turn, in the figure's frame */
export function armOf(side: number) {
  const T = [SLEEVE_ARM.T[0] * side, SLEEVE_ARM.T[1], SLEEVE_ARM.T[2]], W = [SLEEVE_ARM.W[0] * side, SLEEVE_ARM.W[1], SLEEVE_ARM.W[2]]
  const a = new THREE.Vector3(W[0] - T[0], W[1] - T[1], W[2] - T[2]).normalize()
  const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), a)
  return { T, W, a: a.toArray(), q0: q0.toArray() }
}

/** the sleeve's part: turned each time its matrix is brought up to date (a copy of the figure (SkeletonUtils' clone) is one of these too) */
export class ArmBone extends THREE.Group {
  /** what it's found of its hand once, and when it was last turned */
  arm?: ArmState
  override updateMatrixWorld(force?: boolean) {
    solveArm(this)
    super.updateMatrixWorld(force)
  }
}

function solveArm(o: ArmBone) {
  const spec = o.userData.arm as ArmSpec | undefined, p = o.parent
  if (!spec || !p) return
  const st = (o.arm ??= { hand: (spec.up ? p.parent : p)?.getObjectByName(spec.hand) ?? null, t: -1, w: [NaN, 0, 0], still: false, far: 0, bend: 0, cuff: o.children.find((c) => c.name === CUFF_PART(o.name)) ?? null })
  const hand = st.hand
  if (!hand) return
  // (the wrist: its rest's carried as the hand is carried now, in the sleeve's parent's frame; the hand put away (scaled to nothing): the
  // sleeve hangs)
  if (hand.scale.x < 0.05) W_AT.fromArray(spec.W)
  else {
    W_AT.set(spec.Wh[0] - spec.rest[0], spec.Wh[1] - spec.rest[1], spec.Wh[2] - spec.rest[2]).applyMatrix4(M.compose(hand.position, hand.quaternion, hand.scale))
    if (spec.up) W_AT.applyMatrix4(M2.compose(p.position, p.quaternion, p.scale).invert())
  }
  const moved = Math.abs(W_AT.x - st.w[0]) + Math.abs(W_AT.y - st.w[1]) + Math.abs(W_AT.z - st.w[2]) > 1e-6
  const now = performance.now() / 1000, first = st.t < 0, dt = first ? 1 : Math.min(0.1, now - st.t)
  st.t = now
  const far = Math.min(1, Math.max(0, (hand.userData.armOut as number | undefined) ?? 0)), bend = far * ((hand.userData.armBend as number | undefined) ?? 0)
  const farMoved = Math.abs(far - st.far) > 1e-4 || Math.abs(bend - st.bend) > 1e-4
  st.far = far
  st.bend = bend
  if (!moved && !farMoved && st.still) return
  st.w[0] = W_AT.x; st.w[1] = W_AT.y; st.w[2] = W_AT.z
  const [tx, ty, tz] = spec.T, [ax, ay, az] = spec.a
  aimSleeve(tx, ty, tz, ax, ay, az, W_AT.x, W_AT.y, W_AT.z, SLEEVE_ARM.len, spec.body as BodyRound, AIM)
  A.fromArray(spec.a)
  Q0.fromArray(spec.q0)
  D.set(AIM.x, AIM.y, AIM.z)
  let long = 1, bent = false
  if (far > 0) {
    // (item 1851: straight out to the wrist, its cuff on it)
    // (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」: as far as a short arm goes and no further, whatever it's out at: the hand's a mitten off its end then)
    const gone = Math.hypot(W_AT.x - tx, W_AT.y - ty, W_AT.z - tz), whole = gone + ((hand.userData.armIn as number | undefined) ?? CUFF_IN)
    const to = import.meta.env?.DEV && SHORT_DEV.off ? whole : Math.min(whole, SLEEVE_ARM.len * SHORT_ARM.sleeve)
    if (gone > 1e-4) {
      A.set((W_AT.x - tx) / gone, (W_AT.y - ty) / gone, (W_AT.z - tz) / gone)
      if (bend > 1e-3 && to > SLEEVE_ARM.len) {
        // (item 1953: by its elbow: the ring there, the cuff on at the wrist by itself, below)
        const e = elbowOf(A.x, A.y, A.z, to, bend, spec.side, (hand.userData.armSide as number | undefined) ?? 0.55, RING / (SLEEVE_ARM.len - RING), ELBOW)
        FORE.set(e.fx, e.fy, e.fz).lerp(D, 1 - far).normalize()
        CUFF_AT.copy(D).multiplyScalar(SLEEVE_ARM.len).lerp(A.multiplyScalar(to), far)
        D.lerp(A.set(e.ex, e.ey, e.ez).multiplyScalar(1 / e.upper), far).normalize()
        long = 1 + far * Math.max(0, e.upper / RING - 1)
        bent = true
      } else { D.lerp(A, far).normalize(); long = 1 + far * Math.max(0, to / SLEEVE_ARM.len - 1) }
    }
    A.fromArray(spec.a)
  }
  Q.setFromUnitVectors(A, D).multiply(Q0)
  o.position.set(tx, ty, tz)
  // (eased over (the first time straight there): a hand snapped somewhere, the sleeve swings after it)
  // (item 1851: reaching, as quick as its hand)
  const k = first || far > 0.99 ? 1 : 1 - Math.exp(-(SLEEVE.ease + 50 * far) * dt)
  const left = o.quaternion.angleTo(Q)
  if (left < 1e-4) o.quaternion.copy(Q); else o.quaternion.slerp(Q, k)
  st.still = left < 1e-4
  // (item 2040, the owner's 「手臂還是會伸長」: it's hardly longer than it hangs now, and as plump: drawn out thin it was a plank across the counter)
  const slim = 1 - 0.12 * (long - 1)
  o.scale.set(slim, long, slim)
  // (its cuff put at its end whole: none of its length drawn out)
  // (item 1953: bent, its end at the wrist the way the forearm goes, whichever way the upper arm's turned and however long)
  if (st.cuff) {
    st.cuff.matrixAutoUpdate = !bent
    if (bent) {
      Q2.setFromUnitVectors(A, FORE).multiply(Q0)
      M.compose(o.position, o.quaternion, o.scale).invert()
      M2.compose(CUFF_AT.addScaledVector(FORE, -SLEEVE_ARM.len).add(o.position), Q2, CUFF_SCALE.set(slim, 1, slim))
      st.cuff.matrix.multiplyMatrices(M, M2)
    } else { st.cuff.position.set(0, (SLEEVE_ARM.len * (1 - long)) / long, 0); st.cuff.scale.set(1, 1 / long, 1) }
  }
  if (import.meta.env?.DEV) o.userData.reach = [AIM.turn, AIM.pushed, AIM.deep]
}

/** the figure's round up it from the vertices of its body's shape and its head's (the frame they're in, raised by `dy`): the widest at each
 * 2 cm of height, for its sleeves to keep out of (the head's too: raised over it in a stretch, they went up through its sides) */
export function bodyRound(shapes: readonly (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[], step = 0.02, dy = 0): number[] {
  let lo = Infinity, hi = -Infinity
  for (const pos of shapes) for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y) }
  if (!(hi > lo)) return []
  const n = Math.max(2, Math.ceil((hi - lo) / step) + 1), r = new Array<number>(n).fill(0)
  for (const pos of shapes) {
    for (let i = 0; i < pos.count; i++) {
      const k = Math.round((pos.getY(i) - lo) / step)
      r[k] = Math.max(r[k], Math.hypot(pos.getX(i), pos.getZ(i)))
    }
  }
  const out: number[] = []
  for (let k = 0; k < n; k++) if (r[k] > 0) out.push(lo + k * step + dy, r[k])
  return out
}

/**
 * A figure's sleeves' parts put on it (the template, at rest), before its one shape's bones are taken: each at its shoulder, turned as made
 * (its -y down the sleeve), named `name(s)` ('L', 'R'), its hand `hand(s)`. `at` the sleeve's parent; `body` the figure's round in its frame.
 * `rest`: where each hand's part rests in its parent's frame (the staff's and the customers' at where it hangs; the owner's at nothing);
 * `from`: where `at` is in the hand's parent's frame, when it isn't the hand's parent (the staff's waist).
 */
export function addSleeves(at: THREE.Object3D, body: number[], o: { name: (s: 'L' | 'R') => string; hand: (s: 'L' | 'R') => string;
  rest?: (s: 'L' | 'R') => readonly number[]; from?: readonly number[] }) {
  const out: ArmBone[] = []
  const f = o.from ?? [0, 0, 0]
  for (const side of [-1, 1]) {
    const s = side < 0 ? 'L' : 'R', arm = armOf(side)
    const T = arm.T.map((v, i) => v - f[i]), W = arm.W.map((v, i) => v - f[i])
    const up = new ArmBone()
    up.name = o.name(s)
    up.position.fromArray(T)
    up.quaternion.fromArray(arm.q0)
    up.userData.arm = { side, T, W, Wh: arm.W, a: arm.a, q0: arm.q0, hand: o.hand(s), rest: [...(o.rest?.(s) ?? [0, 0, 0])], up: !!o.from, body } satisfies ArmSpec
    const cuff = new THREE.Group()
    cuff.name = CUFF_PART(up.name)
    up.add(cuff)
    at.add(up)
    out.push(up)
  }
  return out
}

/** (item 1706) how much of a sleeve's point goes with the body rather than the sleeve, for its piece's blend (rigidSkin): the ring its top
 * lies on the body by the body's, so the shoulder's line stays whole as it swings (game/staff/armReach's capShare, by how far down the
 * sleeve the point is). In the figure's frame as made, its side's `side` */
/**
 * (item 1851: drawn out to a cat, the cuff's slant and its turned-up band were drawn out with it: a long blue point past the hand) Which of a sleeve's
 * points are its cuff's (its open ring, slanted, its band, its lip and its inside: blender/common.py's sleeve, all within CUFF of its end once its slant's
 * taken off): moved by a part of their own at its end, as it's drawn out, not drawn out themselves. `pos` its shape's points, `at` them in the figure's
 * frame as made; an answer for each place in `pos`'s own
 */
const CUFF = 0.0415, SLANT = Math.tan(Math.PI / 6)
export function sleeveCuff(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, side: number, at?: THREE.Matrix4) {
  const { T, a } = armOf(side), down = new THREE.Vector3().fromArray(a), v = new THREE.Vector3(), t = new THREE.Vector3().fromArray(T)
  const e2 = new THREE.Vector3().crossVectors(down, new THREE.Vector3().crossVectors(down, new THREE.Vector3(0, 0, 1)).normalize()).normalize()
  const key = (x: number, y: number, z: number) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`
  const flat: number[] = [], along: number[] = []
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    if (at) v.applyMatrix4(at)
    v.sub(t)
    along.push(v.dot(down)); flat.push(v.dot(down) - SLANT * v.dot(e2))
  }
  // (its end: the furthest down with the slant off; the puffed ring above it isn't slanted: all its points at one length down)
  const end = Math.max(...flat), puffed = along.filter((d) => Math.abs(d - 0.05) < 5e-4).length >= 8, mine = new Set<string>()
  for (let i = 0; i < pos.count; i++) if (along[i] > 0.045 && flat[i] > end - CUFF && !(puffed && Math.abs(along[i] - 0.05) < 5e-4)) mine.add(key(pos.getX(i), pos.getY(i), pos.getZ(i)))
  return (x: number, y: number, z: number) => (mine.has(key(x, y, z)) ? 1 : 0)
}

/**
 * (item 1951: a hand out to a phone, everyone's sleeves drawn out to it: a plaid's checks three times as long as they're wide, the grain of a log) Where on its picture the cloth `d` down
 * a sleeve is, however long that's drawn out: its own length of it over and over, to and fro, so its checks stay their own size (rigidSkin has the figures' program do the same)
 */
export const clothAt = (d: number) => (d <= SLEEVE_ARM.len ? d : SLEEVE_ARM.len * Math.abs((((d - SLEEVE_ARM.len) / SLEEVE_ARM.len) % 2) - 1))

export function sleeveShare(side: number, unit = 1) {
  const { T, a } = armOf(side)
  return (x: number, y: number, z: number) => capShare(((x - T[0]) * a[0] + (y - T[1]) * a[1] + (z - T[2]) * a[2]) / unit)
}
