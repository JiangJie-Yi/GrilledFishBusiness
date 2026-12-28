// (item 1877, the owner's 「老闆/員工 如果看到在地上會放回去，如果剛好在開業或結束營業時，有機率會被打掃得人掃走or放回去」) One of the floor's servers, or
// the owner serving it, at a paper cup the player's left lying (decor/looseCups; who goes, for which and what becomes of it: game/service/
// looseCups): stooped to it, taken up in the right hand, carried to the water dispenser, and pushed up into the tube on the wall (a clean one) or
// let go of into the bin under it. Or the floor being swept: brushed into the pan stroke by stroke. GuestBar3D walks them; their hands and the
// cup in them are worked out here, a frame at a time, nothing made.
import * as THREE from 'three'
import { TOSS_LET, TOSS_S, gapHand, gapInto } from '@/game/guests/waterErrand'
import { cupDue, cupFate } from '@/game/service/looseCups'
import { sweepStroke } from '@/game/service/floorCare'
import { WALKERS } from './partTurn'
import { LOOSE, type LooseCup } from '@/shops/grill/decor/looseCupState'
import { PAPER_CUPS } from '@/shops/grill/decor/paperCupState'

/** a server's part in it: the cup they're on, where it goes, whether it's let go of there yet */
export type CupJob = { c: LooseCup; to?: 'tube' | 'bin'; done?: boolean }
export const CUP_PHASES: ReadonlySet<string> = new Set(['cupGo', 'cupUp', 'cupCarry', 'cupPut'])
/** (their pace's seconds) stooped to it, on it; straightened with it at their side; at the dispenser, let go of, and the hand back */
export const CUP_GRAB = 0.55, CUP_RISE = 0.3, CUP_UP_S = 1.2, CUP_LET = TOSS_LET, CUP_PUT_S = TOSS_S
/** swept up: how long at it (their pace's seconds) */
export const CUP_SWEEP_S = 2.4
/** where they stand to it: its middle so far before them (their own frame), as to a drink on the floor */
export const CUP_AHEAD = 0.56
/** the hand's middle out past the cup's, at its side (the glove's as wide as the cup: over it, none of it was seen) */
const GRIP = 0.055
const CARRY = new THREE.Vector3(0.24, 0.36, 0.18), CARRY_OWNER = new THREE.Vector3(0.29, 0.4, 0.25)
const KNEE = new THREE.Vector3(-0.13, 0.3, 0.36), REST_L = new THREE.Vector3(-0.31, 0.26, 0.05)
const UPRIGHT = new THREE.Quaternion(), OVER = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), QF = new THREE.Quaternion(), QO = new THREE.Quaternion()
const clamp01 = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k) }
/** each picker's hold: how it lay as it was taken hold of, how it's held now (their own frame) */
const HELD = WALKERS.map(() => ({ c: null as LooseCup | null, from: new THREE.Vector3(), qFrom: new THREE.Quaternion(), at: new THREE.Vector3(), q: new THREE.Quaternion() }))

/** the one of those lying about to be taken up next: the nearest to `from` (this module's caller measures: `far`, how far it is to where they'd stand to it; null: it can't be stood to) */
export function cupNext(cleaning: boolean, sweeping: boolean, far: (c: LooseCup) => number | null): LooseCup | undefined {
  let best: LooseCup | undefined, bd = Infinity
  for (const c of LOOSE.list) {
    if (!cupDue(c, cleaning) || (c.at === 'floor' && cupFate(c.luck, sweeping) === 'swept')) continue
    const d = far(c)
    if (d !== null && d < bd) { bd = d; best = c }
  }
  return best
}
/** one lying on the floor for whoever has the broom out over it */
export const cupToSweep = () => LOOSE.list.find((c) => c.at === 'floor' && cupDue(c, true) && cupFate(c.luck, true) === 'swept')
/** let go of where it is, called off it: down on the floor from the hand, for the next to take up */
export function cupLet(c: LooseCup) {
  c.by = undefined
  if (c.at !== 'staff') return
  c.at = 'air'; c.still = 0; c.v.set(0, 0, 0); c.spin = 1.5; c.ax.set(1, 0, 0)
}

const mark = (name: string) => (name.startsWith('bin') ? PAPER_CUPS.bin : PAPER_CUPS.tube)?.getObjectByName(name)
/** (drawn where it's held: `at` and `q` their own frame's, `o` them) */
function holdAt(c: LooseCup, o: THREE.Object3D, at: THREE.Vector3, q: THREE.Quaternion) {
  const F = LOOSE.frame, g = c.drawn
  if (!F || !g) return
  F.updateWorldMatrix(true, false)
  c.m.copy(F.worldToLocal(o.localToWorld(A.copy(at))))
  c.q.copy(F.getWorldQuaternion(QF).invert().multiply(o.getWorldQuaternion(QO)).multiply(q))
  g.position.copy(c.m); g.quaternion.copy(c.q)
}
/** a picker's hands this frame (`H`, the world's: the staff's both, the owner's right), and the cup in the right */
export function cupPose(wi: number, w: { phase: string; t: number; cup?: CupJob }, o: THREE.Object3D, H: { left: THREE.Vector3; right: THREE.Vector3 }, owner: boolean) {
  const j = w.cup, S = HELD[wi], carry = owner ? CARRY_OWNER : CARRY
  if (!j || !S) return
  const c = j.c
  o.updateWorldMatrix(true, false)
  if (c.at === 'staff' && S.c !== c && !j.done && c.drawn && LOOSE.frame) {
    // (just taken hold of: as it lay, to lift it from)
    S.c = c
    c.drawn.updateWorldMatrix(true, false)
    o.worldToLocal(c.drawn.getWorldPosition(S.from))
    S.qFrom.copy(o.getWorldQuaternion(QO)).invert().multiply(c.drawn.getWorldQuaternion(QF))
  }
  if (w.phase === 'cupUp') {
    if (c.at !== 'staff') { if (c.drawn) { c.drawn.updateWorldMatrix(true, false); o.worldToLocal(c.drawn.getWorldPosition(S.at)) } } else {
      const k = clamp01((w.t - CUP_GRAB - 0.05) / (CUP_UP_S - CUP_GRAB - 0.15)), e = ease(k), up = 1 - (1 - k) * (1 - k)
      S.at.set(S.from.x + (carry.x - S.from.x) * e, S.from.y + (carry.y - S.from.y) * up, S.from.z + (carry.z - S.from.z) * e)
      S.q.slerpQuaternions(S.qFrom, UPRIGHT, e)
    }
  } else if (w.phase === 'cupPut') {
    // (into the gap by way of before it, as the customers' hands go: up to the tube's foot with it turned mouth down, or out over the bin; and back)
    const u = w.t < CUP_LET ? w.t / CUP_LET : 1 - (w.t - CUP_LET) / (CUP_PUT_S - CUP_LET), k = gapHand(clamp01(u))
    const to = mark(j.to === 'tube' ? 'cup-lip-out' : 'bin-mouth'), via = mark(j.to === 'tube' ? 'cup-via' : 'bin-via')
    if (to && via) {
      to.getWorldPosition(B)
      if (j.to === 'tube' && w.t < CUP_LET) { const lip = mark('cup-lip'); if (lip) B.lerp(lip.getWorldPosition(A), ease((w.t / CUP_LET - 0.8) / 0.2)) }
      B.lerp(via.getWorldPosition(A), 1 - gapInto(clamp01(u)))
      S.at.lerpVectors(carry, o.worldToLocal(B), k)
    } else S.at.copy(carry)
    S.q.slerpQuaternions(UPRIGHT, j.to === 'tube' ? OVER : Q.setFromAxisAngle(A.set(1, 0, 0), 0.9), ease(k * 1.4))
  } else { S.at.copy(carry); S.q.copy(UPRIGHT) }
  if (c.at === 'staff' && !j.done) holdAt(c, o, S.at, S.q)
  else S.c = null
  o.localToWorld(H.right.set(S.at.x + GRIP, S.at.y, S.at.z))
  const kl = w.phase === 'cupUp' && w.t < CUP_GRAB + 0.45 ? clamp01((w.t - CUP_GRAB - 0.1) / 0.35) : 1
  o.localToWorld(H.left.lerpVectors(c.at !== 'tray' ? KNEE : REST_L, REST_L, kl * kl * (3 - 2 * kl)))
}

const FROM = WALKERS.map(() => ({ key: -1, at: new THREE.Vector3(), q: new THREE.Quaternion() })), STROKE = { x: 0, y: 0, z: 0 }
/** being swept (`t` s into it, CUP_SWEEP_S of it): brushed toward the pan at the sweeper's left front a stroke at a time (floorCare's sweepStroke: on in
 * the in-strokes, rolling, lying still as the broom goes back), over the pan's lip and into it at the last */
export function cupSwept(wi: number, c: LooseCup, t: number, o: THREE.Object3D) {
  const f = FROM[wi], F = LOOSE.frame, g = c.drawn
  if (!f || !F || !g) return
  if (f.key !== c.uid) { f.key = c.uid; f.at.copy(c.m); f.q.copy(c.q) }
  const p = 0.9, n = CUP_SWEEP_S / p, done = Math.floor(t / p), beat = sweepStroke(t, STROKE).beat
  const k = clamp01((done + (beat < 0.4 ? ease(beat / 0.4) : 1)) / Math.ceil(n))
  F.updateWorldMatrix(true, false)
  o.updateWorldMatrix(true, false)
  const pan = F.worldToLocal(o.localToWorld(A.set(-0.17, 0.03, 0.5)))
  const y = f.at.y
  c.m.lerpVectors(f.at, pan, k).setY(y + (k > 0.75 ? 0.018 * ease((k - 0.75) / 0.25) : 0))
  // (rolled over and over the way it goes)
  const d = B.copy(pan).sub(f.at).setY(0), len = d.length()
  if (len > 1e-3) c.q.copy(f.q).premultiply(Q.setFromAxisAngle(d.set(d.z / len, 0, -d.x / len), (len * k) / 0.026))
  g.position.copy(c.m); g.quaternion.copy(c.q)
  g.visible = true
}
