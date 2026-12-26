// A sack of rice poured into the bin (item 1952, the owner's 「米袋都倒進去保存」), the stock keeper's round or whoever's about to cook and finds the bin short: when each of it comes is
// game/staff/ricePour's; here where it all is this frame. The ways he goes, from the bin's kitchen side round to the sack, back off with it to the bin's other side and round again, are laid
// from where the bin and the sack are as he starts; the bin's lid, the sack and the seam across its mouth are the ones that stand there (kitchen/riceStore), moved with his hands on them;
// what runs out of it is drawn by guestbar/riceStream, told here where from and where to. In his own frame (his right hand at -x), his own units, as guestbar/riceBowl's.
import * as THREE from 'three'
import { ease, type Beats } from '@/game/staff/binRound'
import { newRicePour, pourAt, pourBeats, pourLasts, type PourBeat, type RicePour } from '@/game/staff/ricePour'
import { GRILL_COUNTERS } from '@/shops/grill/bar'
import { BIN, LID, lidPose, riceHigh } from '@/shops/grill/dining/riceBin'
import { nextSack, RICE_BIN, sackIn, sacksBy, takesBin, type SackParts } from '@/shops/grill/kitchen/riceStore'
import { riceSound } from '@/shops/grill/sounds/riceSound'
import { LEAN_WAIST } from '@/scene/people/StaffFigure'
import { STAFF_SCALE } from './fixedSizes'

const OF_THEM = 1 / STAFF_SCALE, D = Math.PI / 180
/** whoever's at the bin stands so far from its middle, on the side its lid's stood (the bar's units) */
export const BIN_STAND = 0.57
/** the ways, from the bin's middle or the sack's: [out from the counter to the room, less; along the counter] (the bar's units): round the bin's end of it to the sack, where he's stood at
 * it, and back off with it to where the bin's before his right hand; and which way he's turned there (from along the counter) */
const WAY = {
  round: [[0.4, -0.52], [0.57, -0.12]], sack: [{ from: [0.46, 0.03], yaw: -90 * D, by: [0.54, 0.26] }, { from: [0.27, -0.29], yaw: -43 * D, by: null }],
  pour: { from: [0.547, 0.088], yaw: -60 * D }, home: [[0.53, -0.24], [0.36, -0.52]],
} as const
/** the sack across his arms, its print up, its mouth to his right (his own units): its middle; over the rim, no nearer his face than this; before him as it's folded; the folded one tucked in
 * at the back of his waist, round his right side */
const ARMS = [0, 0.44, 0.48] as const, FACE = 0.53, FOLD = [0.17, 0.65, 0.55] as const, TUCK = { by: [-0.44, 0.36, 0.1], at: [-0.03, 0.34, -0.285] } as const
/** ... and put by, down before him at his own place */
const PUT = [0, 0.1, 0.42] as const
/** its mouth over the rim: how much higher its middle is (the one lying's a flatter bag), how far short of the bin's own middle; how far it's tipped, rested there, poured, and on over
 * as it empties; and shaken */
const MOUTH = { up: [0.085, 0.09], short: 0.03 }, TIP = { rest: 0, pour: 22 * D, steep: 24 * D, shake: 5 * D }
/** his hands on it, in the sack's own frame (the bar's units; [his right, his left]): as it's taken hold of (the one lying by its far edge, the one stood by its sides), under it in his
 * arms, its foot held up as it runs (what's left in it thinner); the thread pulled across the mouth, toward him */
const HOLD = {
  take: [[[0.17, 0.14, -0.02], [0.17, -0.2, -0.02]], [[-0.19, -0.05, 0], [0.19, -0.05, 0]]],
  under: [[0, 0.1, -0.075], [0, -0.2, -0.075]], thick: [0, 0.035], run: [[0, 0.13, -0.05], [0, -0.265, -0.03]], rip: { from: -0.17, till: 0.17, up: 0.02, out: 0.02 },
} as const
/** a palm's own thickness off the lid's edge, and the folded sack's */
const PALM = 0.012

/** what's pouring out of a sack just now, for guestbar/riceStream to draw (the bar's frame); `size`: a sack's 1, a measure's less (guestbar/riceScoop) */
export const RICE_STREAM = { run: 0, out: 0, size: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), across: new THREE.Vector3(1, 0, 0) }

type Way = { c: THREE.CatmullRomCurve3; from: number; till: number; walks: boolean }
export type PourRun = {
  who: string; i: 0 | 1; t: number; lasts: number; beats: Beats<PourBeat>; now: RicePour
  ways: Record<RicePour['way'], Way>; pos: THREE.Vector3; yaw: number
  /** its rice all in; the emptied sack still on him, tucked in at his back; which of its sounds have been made */
  poured: boolean; tucked: boolean; heard: number
}

const ALONG_YAW = Math.atan2(GRILL_COUNTERS[0].along.x, GRILL_COUNTERS[0].along.z)
const from = (p: THREE.Vector3, by: readonly [number, number] | readonly number[]) => p.clone().addScaledVector(GRILL_COUNTERS[0].lay, -by[0]).addScaledVector(GRILL_COUNTERS[0].along, by[1])
const W = new THREE.Vector3(), Q = new THREE.Quaternion()
const inFrame = (frame: THREE.Object3D, o: THREE.Object3D) => { o.updateWorldMatrix(true, false); frame.updateWorldMatrix(true, false); return frame.worldToLocal(o.getWorldPosition(new THREE.Vector3())).setY(0) }

/** where whoever's at the bin stands, on the side its lid's stood, and turned to it (in `frame`, the walkers'); null while there's none */
export function binPlace(frame: THREE.Object3D | null): { at: THREE.Vector3; yaw: number; bin: THREE.Vector3 } | null {
  const b = RICE_BIN.bin?.root
  if (!b || !frame) return null
  const bin = inFrame(frame, b)
  W.set(0, 0, 1).applyQuaternion(b.getWorldQuaternion(Q)).applyQuaternion(frame.getWorldQuaternion(Q).invert())
  const out = Math.atan2(W.x, W.z) + RICE_BIN.side
  return { at: new THREE.Vector3(bin.x + Math.sin(out) * BIN_STAND, 0, bin.z + Math.cos(out) * BIN_STAND), yaw: out + Math.PI, bin }
}

/** he's stood at the bin and goes to pour the next sack into it (null: no sack, or somebody else is at it): his ways, from where the bin and that sack are */
export function pourBegins(who: string, frame: THREE.Object3D | null): PourRun | null {
  const place = binPlace(frame), i = nextSack(), sack = RICE_BIN.sacks[i]
  if (!place || !sack || !frame || sacksBy() < 1 || !takesBin(who)) return null
  const { at, bin } = place, s = WAY.sack[i], stood = inFrame(frame, sack.all), far = i === 0
  const to = from(stood, s.from), pour = from(bin, WAY.pour.from), yaw = ALONG_YAW + s.yaw, over = ALONG_YAW + WAY.pour.yaw
  const curve = (...p: THREE.Vector3[]) => new THREE.CatmullRomCurve3(p, false, 'centripetal')
  const by = s.by ? [from(bin, s.by)] : []
  return {
    who, i, t: 0, beats: pourBeats(far), lasts: pourLasts(far), now: newRicePour(), pos: at.clone(), yaw: place.yaw, poured: false, tucked: false, heard: 0,
    ways: {
      to: { c: curve(at, ...WAY.round.map((p) => from(bin, p)), ...by, to), from: place.yaw, till: yaw, walks: true },
      back: { c: curve(to, ...by, pour), from: yaw, till: over, walks: false },
      round: { c: curve(pour, ...WAY.home.map((p) => from(bin, p)), at), from: over, till: place.yaw, walks: true },
    },
  }
}

const turned = (a: number, b: number, k: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return a + d * k }
/** `dt` s on (his own pace's): where he is and which way he's turned (`run.pos`, `run.yaw`: his walker's to follow); true once it's done, the folded sack at his back */
export function pourGoes(run: PourRun, dt: number): boolean {
  takesBin(run.who)
  run.t += dt
  const n = pourAt(run.beats, Math.min(run.t, run.lasts), run.now), way = run.ways[n.way]
  way.c.getPointAt(Math.min(1, n.gone), run.pos)
  run.pos.y = 0
  if (way.walks) {
    way.c.getTangentAt(Math.min(1, n.gone), W)
    const on = Math.atan2(W.x, W.z)
    run.yaw = turned(turned(way.from, on, ease(n.gone / 0.22)), way.till, ease((n.gone - 0.66) / 0.34))
  } else run.yaw = turned(way.from, way.till, ease(n.gone / 0.8))
  // ---- the bin's side of it: its rice up as the sack's goes down; the sack counted out once it's all in
  if (n.out > 0 && !run.poured) { RICE_BIN.pouring = true; RICE_BIN.ran = n.out; if (n.out >= 1) { sackIn(); run.poured = true } }
  if (n.onSack > 0 && !run.tucked) RICE_BIN.inArms = run.i
  RICE_BIN.moved = RICE_BIN.clock
  return run.t >= run.lasts
}

const OWN = new THREE.Matrix4(), HERE = new THREE.Matrix4(), M = new THREE.Matrix4(), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()
const R = new THREE.Vector3(), L = new THREE.Vector3(), H = new THREE.Vector3(), TURN = new THREE.Quaternion(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion()
const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0)
/** the sack's own frame in his: across his arms, its mouth to his right, its print up; the folded one flat against his back */
const ACROSS = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)))
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
const set = (v: THREE.Vector3, p: readonly number[]) => v.set(p[0], p[1], p[2])
/** a place on the sack (its own frame, the bar's units) in his own, the sack's middle at `at` turned `turn` */
const onIt = (out: THREE.Vector3, p: readonly number[], at: THREE.Vector3, turn: THREE.Quaternion, thick = 0) => out.set(p[0], p[1], p[2] - thick).multiplyScalar(OF_THEM).applyQuaternion(turn).add(at)
/** a thing drawn under `part`'s parent put where it is in his frame (`at`, `turn`) */
function placed(part: THREE.Object3D, o: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) {
  const p = part.parent
  if (!p) return
  p.updateWorldMatrix(true, false)
  part.position.copy(at).applyMatrix4(o.matrixWorld).applyMatrix4(M.copy(p.matrixWorld).invert())
  part.quaternion.copy(p.getWorldQuaternion(QA).invert()).multiply(o.getWorldQuaternion(QB)).multiply(turn)
}
/** the folded sack at his back, bent over with him by `lean` */
function atHisBack(s: SackParts, o: THREE.Object3D, lean: number) {
  const [x, y, z] = TUCK.at, c = Math.cos(lean), n = Math.sin(lean)
  placed(s.all, o, P.set(x, y * c - z * n, y * n + z * c - LEAN_WAIST * n), TURN.setFromAxisAngle(X, lean).multiply(FLAT))
}
/** what each beat's heard as: its lid lifted off, stood; the thread pulled; the empty shaken out, folded; the lid down on it */
const SOUNDS = [['lid', 0.24, 'lift'], ['lid', 0.74, 'stand'], ['rip', 0.24, 'rip'], ['tip', 0.7, 'pour'], ['shake', 0.05, 'paper'], ['fold', 0.3, 'fold'], ['shut', 0.78, 'shut']] as const

/** a frame of it with him stood there (`o`, his walker, placed): the lid, the sack and what's running out of it; his hands on them into `hands` (the world's; `left` his right one, as the
 * figure's own hands are named) and how far his sleeves are drawn out. False when his hands are his own */
export function pourHolds(run: PourRun, o: THREE.Object3D, frame: THREE.Object3D, hands: { left: THREE.Vector3; right: THREE.Vector3 }): boolean {
  const n = run.now, bin = RICE_BIN.bin, s = RICE_BIN.sacks[run.i], beat = n.beat
  if (!bin || !s) return false
  for (let i = 0; i < SOUNDS.length; i++) if (!(run.heard & (1 << i)) && beat === SOUNDS[i][0] && n.k >= SOUNDS[i][1]) { run.heard |= 1 << i; bin.root.getWorldPosition(W); riceSound(W, SOUNDS[i][2]) }
  o.updateWorldMatrix(true, false)
  OWN.copy(o.matrixWorld).invert()
  bin.root.updateWorldMatrix(true, false)
  HERE.multiplyMatrices(OWN, bin.root.matrixWorld)
  // ---- the lid, both hands on its edge either side
  RICE_BIN.lid = n.lid
  bin.lidAt(n.lid, RICE_BIN.side)
  let on = 0
  if (n.onLid > 0) {
    lidPose(n.lid, RICE_BIN.side, P)
    A.set(Math.cos(RICE_BIN.side), 0, -Math.sin(RICE_BIN.side))
    R.copy(P).addScaledVector(A, LID.r + PALM).applyMatrix4(HERE)
    L.copy(P).addScaledVector(A, -LID.r - PALM).applyMatrix4(HERE)
    if (R.x > L.x) { C.copy(R); R.copy(L); L.copy(C) }
    on = n.onLid
  }
  // ---- the sack: from where it is into his arms, its mouth up onto the rim, tipped, shaken, drawn back
  RICE_STREAM.run = 0
  if (RICE_BIN.inArms === run.i && !run.tucked) {
    const far = run.i === 0, fold = n.fold
    if (n.lift <= 0) s.rest()
    if (fold < 0.42) {
      if (n.lift > 0) {
        // (where it's stood, in his frame now)
        if (n.lift < 1) { s.rest(); s.all.updateWorldMatrix(true, false); A.setFromMatrixPosition(s.all.matrixWorld).applyMatrix4(OWN); QA.copy(o.getWorldQuaternion(QB).invert()).multiply(s.all.getWorldQuaternion(TURN)); TURN.copy(QA) }
        set(P, beat === 'fold' ? FOLD : ARMS)
        Q.copy(ACROSS)
        if (n.lift < 1) { P.set(A.x + (P.x - A.x) * n.lift, A.y + (P.y - A.y) * n.lift, A.z + (P.z - A.z) * n.lift); Q.copy(TURN).slerp(ACROSS, ease(n.lift)) }
        // (its mouth over the rim: up first, then in over it)
        if (n.up > 0) {
          const tip = TIP.rest + TIP.pour * n.tip + TIP.steep * n.steep + TIP.shake * n.shake, long = (s.mouth * OF_THEM)
          C.set(0, BIN.h + MOUTH.up[run.i], 0).applyMatrix4(HERE)
          C.x += MOUTH.short * OF_THEM; C.z = Math.max(C.z, FACE)
          C.x += Math.cos(tip) * long; C.y += Math.sin(tip) * long
          const high = ease(n.up / 0.6), over = ease((n.up - 0.25) / 0.75)
          P.set(P.x + (C.x - P.x) * over, P.y + (C.y - P.y) * high, P.z + (C.z - P.z) * over)
          Q.setFromAxisAngle(Z, tip * over).multiply(ACROSS)
        }
        placed(s.all, o, P, Q)
      }
      s.cloth.visible = true
      s.shape(n.open, Math.min(1, n.out * 1.05))
      // (folded in half, foot to mouth, before it's folded again)
      const half = 1 - 0.5 * ease(fold / 0.42)
      s.all.scale.set(1, half, 1)
      s.seam.visible = n.pull < 1
      if (n.pull > 0) { s.seam.scale.x = Math.max(0.02, 1 - n.pull); s.seam.position.x = 0.2 * n.pull }
      // (his hands: to it as it stands, under it as it's up, the right one off across the thread, and back under its mouth; its foot held up as it runs)
      const take = HOLD.take[run.i], under = ease((n.lift - 0.15) / 0.7), runs = Math.max(n.tip, n.steep), thick = HOLD.thick[run.i] * (1 - n.out)
      if (n.lift <= 0) { s.all.updateWorldMatrix(true, false); M.multiplyMatrices(OWN, s.all.matrixWorld); set(R, take[0]).applyMatrix4(M); set(L, take[1]).applyMatrix4(M) } else {
        for (const [out, i] of [[R, 0], [L, 1]] as const) {
          onIt(A, take[i], P, Q); onIt(B, HOLD.under[i], P, Q, thick); onIt(H, HOLD.run[i], P, Q, thick * 0.5)
          out.copy(A).lerp(B, under).lerp(H, runs)
        }
        if (beat === 'rip') {
          const r = HOLD.rip, k = n.k < 0.22 ? ease(n.k / 0.2) : 1 - ease((n.k - 0.84) / 0.16)
          onIt(A, [r.from + (r.till - r.from) * n.pull, s.mouth + r.up, r.out], P, Q)
          A.y += 0.03 * Math.sin(Math.PI * n.pull)
          R.lerp(A, k)
        }
        if (fold > 0) { const g = 0.5 * s.mouth * OF_THEM, k = ease(fold / 0.3); R.lerp(A.set(P.x - g, P.y - 0.05, P.z), k); L.lerp(B.set(P.x + g, P.y - 0.05, P.z), k) }
      }
      on = Math.max(on, n.onSack)
      // ---- what's running out of it: over its lower lip and down onto the rice (guestbar/riceStream)
      if (n.run > 0) {
        frame.updateWorldMatrix(true, false)
        M.copy(frame.matrixWorld).invert().multiply(o.matrixWorld)
        onIt(RICE_STREAM.from, [0, s.mouth + 0.012, -0.03 - 0.02 * (far ? 0 : 1)], P, Q).applyMatrix4(M)
        RICE_STREAM.across.set(0, 0, 1).applyQuaternion(o.quaternion)
        RICE_STREAM.to.set(0, riceHigh(Math.max(0, RICE_BIN.level)), 0).applyMatrix4(M.copy(frame.matrixWorld).invert().multiply(bin.root.matrixWorld))
        RICE_STREAM.run = n.run; RICE_STREAM.out = n.out; RICE_STREAM.size = 1
      }
    } else {
      // ---- folded up small, and round his side to be tucked in at the back of his waist
      s.cloth.visible = s.seam.visible = false
      s.fold.visible = true
      s.all.scale.setScalar(1 + 0.25 * (1 - ease((fold - 0.42) / 0.12)))
      const k = Math.max(0, (fold - 0.6) / 0.4), a = Math.min(1, k * 1.7), b = Math.max(0, (k - 0.588) / 0.412)
      set(P, FOLD).lerp(set(A, TUCK.by), a).lerp(set(B, TUCK.at), b)
      Q.copy(ACROSS).slerp(FLAT, k)
      placed(s.all, o, P, Q)
      R.set(-0.11 * OF_THEM, -0.02, 0.02).multiplyScalar(1 - a * 0.7).add(P); L.set(0.11 * OF_THEM, -0.02, 0.02).add(set(C, FOLD))
      on = 1 - ease((fold - 0.9) / 0.1)
      L.lerp(C.set(0.3, 0.33, 0.06), a)
      if (fold >= 1) run.tucked = true
    }
  }
  if (run.tucked) atHisBack(s, o, n.lean)
  if (on <= 0) return false
  hands.left.copy(R).applyMatrix4(o.matrixWorld)
  hands.right.copy(L).applyMatrix4(o.matrixWorld)
  return true
}

/** the folded sack at his back as he goes home with it (`lean`: how far he's bent) */
export function sackAtHisBack(run: PourRun | null, o: THREE.Object3D, lean = 0) {
  const s = run && RICE_BIN.sacks[run.i]
  if (!s || !run!.tucked || RICE_BIN.inArms !== run!.i) return
  RICE_BIN.moved = RICE_BIN.clock
  o.updateWorldMatrix(true, false)
  atHisBack(s, o, lean)
}
/** he's home: it's put by with the papers, down before him (`k` 0..1: from his back round to his front, his left hand to it there, and down); his hands on it (the world's, as
 * pourHolds has them), and gone out of them at the end */
export function sackPutBy(run: PourRun | null, o: THREE.Object3D, k: number, hands: { left: THREE.Vector3; right: THREE.Vector3 }): boolean {
  const s = run && RICE_BIN.sacks[run.i]
  if (!s || !run!.tucked || RICE_BIN.inArms !== run!.i) return false
  if (k >= 1) { pourEnds(run); return false }
  RICE_BIN.moved = RICE_BIN.clock
  o.updateWorldMatrix(true, false)
  const a = ease(k / 0.4), b = ease((k - 0.4) / 0.6)
  set(P, TUCK.at).lerp(set(A, TUCK.by), a).lerp(B.set(...PUT), b)
  placed(s.all, o, P, Q.copy(FLAT).slerp(ACROSS, b))
  R.set(-0.11 * OF_THEM * b, -0.01, 0.02).add(P)
  L.set(0.3, 0.33, 0.1).lerp(C.set(0.11 * OF_THEM, -0.01, 0.02).add(P), ease((k - 0.35) / 0.3))
  hands.left.copy(R).applyMatrix4(o.matrixWorld)
  hands.right.copy(L).applyMatrix4(o.matrixWorld)
  return true
}
/** it's over, or he's been taken off it: what's left of it on him gone, a sack not begun on back where it stood (the lid and the measure see to themselves: dining/riceBin) */
export function pourEnds(run: PourRun | null) {
  RICE_STREAM.run = 0
  if (!run) return
  const s = RICE_BIN.sacks[run.i]
  if (RICE_BIN.pouring) { if (RICE_BIN.ran > 0) sackIn(); else RICE_BIN.pouring = false }
  if (RICE_BIN.inArms === run.i) { RICE_BIN.inArms = -1; if (s) { s.rest(); if (run.now.out > 0) s.all.visible = false } }
  if (RICE_BIN.by === run.who) RICE_BIN.by = ''
}
