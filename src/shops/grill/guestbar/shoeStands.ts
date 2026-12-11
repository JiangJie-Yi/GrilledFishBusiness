import * as THREE from 'three'
import { GENKAN, GRILL_COUNTERS, inGenkan } from '@/shops/grill/bar'
import { SHOE_CAB_FORM, SHOE_DOOR_SWING } from './genkan'
import { shoeStand, outlineOf, type CabDoor, type CabRoom, type CabRound, type ShoeStand } from '@/game/guests/shoeStand'

/**
 * (item 1463) Where a customer stands at their cubby in the shoe cupboard: bowed to it the way they face (their figure's `stoop`, from their
 * feet), clear of the cupboard, the door's whole swing and its flowers by KEEP, their feet and shins on the genkan's floor (game/guests/
 * shoeStand, in the cupboard's own frame: worked out once for each figure's shape, size and cubby, and afresh once it's moved); told in the
 * frame they're moved in (their group's parent's). And their hand on the door's handle as the door stands now, out from its face, a moment
 * ahead of it while it's opening.
 */

/** kept apart from the cupboard, its doors and its flowers (the frame they're moved in: the bar's units, two centimetres: 1.2 left their heads
 * a centimetre in its top's edge now and then, their outlines a little inside them, their heads turning) */
const KEEP = 0.02
/** how far they bow to a cubby in its lower row, its upper (radians): the lower down at their shins, the upper at their waist */
export const SHOE_BOW = { low: 0.16, high: 0.08 }
/** how far out from its doors' faces their feet may be, bowed (the bar's units): the genkan's way past it runs 0.31 out (the step's middle),
 * those going by already stepping round one stood 0.21 out (where all stood before). Bowed as deep as they'd go, grown-ups stood 0.29 to 0.37
 * out to the lower row, across that way; held to 0.26, they hardly bowed at all (none, or 3 degrees); here (a rush at double speed), grown-ups
 * 3 to 9 degrees (the upper row's whole 0.08; the lower's a third of it to all of it, as there's room by each), children 5 or 9; the tallest
 * (their heads 0.95 up) none at the two cubbies at the step's end (0 and 4: stood up straight there) */
const OUT_MOST = 0.3
/** how far out from a door's face a hand on its handle is: a mitten's breadth (the figure's own units; theirs 0.067 round) */
const MITT = 0.075
/** how far ahead of the door a hand on it is while it's opening (in its own `k`, 3.2 a second: a twelfth of a second): the hand eases after
 * where it's sent at 16 a second (FolkFigure), a sixteenth behind */
const HAND_LEAD = 0.27
/** the figure's parts that are it at the cupboard: not what's put away in its hands */
const OF_IT = new Set(['body', 'head', 'handL', 'handR', 'carried'])

/** each figure's outline (its shape's points, shared by all made from it) */
const OUTLINES = new WeakMap<object, Float32Array>()
/** the stands worked out for each outline: by cubby, size and the cupboard's size (all afresh once it's moved, the genkan's floor round it
 * another) */
let STANDS = new WeakMap<Float32Array, Map<string, ShoeStand | null>>()
/** (its review: not looked up by a name made afresh every frame) each customer's stand as last looked up, and what for: their figure's
 * outline, their cubby, their size and the cupboard's (in thousandths, ten-thousandths: as they're kept) and its placing */
const LAST = new WeakMap<THREE.Object3D, { fig: Float32Array; cell: number; k: number; s: number; placed: number; st: ShoeStand | null }>()
/** where the cupboard stood (the world's) as its stands were worked out (edit mode moves it), and how many placings it's had */
const PLACED = new THREE.Matrix4().makeScale(0, 0, 0)
let placed = 0
/** each customer's figure (FolkFigure's mesh), found once */
const FIGS = new WeakMap<THREE.Object3D, THREE.SkinnedMesh>()
const MR = new THREE.Matrix4(), QR = new THREE.Quaternion(), ER = new THREE.Euler(), VA = new THREE.Vector3(), VB = new THREE.Vector3()
const FEET_V = new THREE.Vector3()

function figOf(g: THREE.Object3D) {
  const had = FIGS.get(g)
  if (had) { for (let o: THREE.Object3D | null = had; o; o = o.parent) if (o === g) return had }
  const m = g.getObjectByName('FolkMesh') as THREE.SkinnedMesh | undefined
  if (m) FIGS.set(g, m)
  return m ?? null
}

function outlineFor(m: THREE.SkinnedMesh) {
  const pos = m.geometry.attributes.position
  const had = OUTLINES.get(pos)
  if (had) return had
  const si = m.geometry.attributes.skinIndex, bones = m.skeleton?.bones ?? []
  const xyz = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) { xyz[3 * i] = pos.getX(i); xyz[3 * i + 1] = pos.getY(i); xyz[3 * i + 2] = pos.getZ(i) }
  const o = outlineOf(xyz, (i) => !si || OF_IT.has(bones[si.getX(i)]?.name ?? 'body'))
  OUTLINES.set(pos, o)
  return o
}

/** the cupboard as it stands to one at it, in its own frame (u along it, v out of its doors' faces, y up from its foot), in the units of the
 * frame they're moved in (`s` its root's in it), where one's feet may be round it (`feet`); and its doors as shoeStand has them, with their
 * handles along it and whether in its lower row */
function roomOf(s: number, feet: CabRoom['feet']) {
  const F = SHOE_CAB_FORM, f = F.facing, floor = F.body.min.y, b = F.body
  const U = (x: number) => s * f * x, V = (z: number) => s * f * (z - F.face), Y = (y: number) => s * (y - floor)
  const body = { u0: Math.min(U(b.min.x), U(b.max.x)), u1: Math.max(U(b.min.x), U(b.max.x)), v0: Math.min(V(b.min.z), V(b.max.z)),
    v1: Math.max(V(b.min.z), V(b.max.z)), y0: Y(b.min.y), y1: Y(b.max.y) }
  const on: CabRound[] = []
  // (its vases and flowers, from their group's frame to the cupboard's)
  if (F.root && F.vases?.parent) {
    MR.copy(F.root.matrixWorld).invert().multiply(F.vases.matrixWorld)
    const k = VB.setFromMatrixScale(MR).x
    for (const t of F.tops) {
      const y0 = VA.set(t.x, t.y0, t.z).applyMatrix4(MR).y
      VA.set(t.x, t.y1, t.z).applyMatrix4(MR)
      on.push({ u: U(VA.x), v: V(VA.z), r: s * k * t.r, y0: Y(y0), y1: Y(VA.y) })
    }
  }
  const room: CabRoom = { body, on, feet }
  const mid = (body.y0 + body.y1) / 2
  const doors = F.doors.map((d) => d && {
    door: { hu: U(d.pivot.x), hv: V(d.pivot.z), side: (f * d.side >= 0 ? 1 : -1) as 1 | -1, w: s * d.w, t: s * d.t, y0: Y(d.y0), y1: Y(d.y1), swing: SHOE_DOOR_SWING } as CabDoor,
    handleU: U(d.at.x), low: Y((d.y0 + d.y1) / 2) < mid,
  })
  return { room, doors }
}
/** (its review: the cupboard may be moved toward the step or a wall, edit mode) whether one's feet can be at (u, v), the cupboard's frame:
 * on the genkan's floor, as far in from its edges (the step up, the sill, the walls) as their feet and shins come out from their middle (`r`,
 * the room's units), all round */
function feetOf(p: THREE.Object3D, root: THREE.Object3D, s: number, r: number) {
  const F = SHOE_CAB_FORM
  return (u: number, v: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 4, du = i < 8 ? r * Math.cos(a) : 0, dv = i < 8 ? r * Math.sin(a) : 0
      FEET_V.set((F.facing * (u + du)) / s, F.body.min.y, F.face + (F.facing * (v + dv)) / s).applyMatrix4(root.matrixWorld)
      if (!inGenkan(GRILL_COUNTERS, p.worldToLocal(FEET_V))) return false
    }
    return true
  }
}
/** how far a figure's feet and shins come out from its middle (`k` its size; the room's units): its points lower than the genkan's step */
function footReach(fig: Float32Array, k: number) {
  let r = 0
  for (let i = 0; i < fig.length; i += 3) if (fig[i + 1] * k < GENKAN.depth) r = Math.max(r, Math.hypot(fig[i], fig[i + 2]) * k)
  return r
}

/**
 * Where one stands to their cubby: written into `out` in their group's parent's frame (its height as it was); how far they bow there. Null:
 * the cupboard's not up, their figure's not drawn yet, or nowhere's clear of it (they stand where they did before, out from its handle).
 */
export function shoeStandAt(g: THREE.Object3D, cell: number, out: THREE.Vector3): number | null {
  const F = SHOE_CAB_FORM, p = g.parent, root = F.root
  if (!root || !p || !F.doors[cell]) return null
  const m = figOf(g)
  if (!m) return null
  const ps = VA.setFromMatrixScale(p.matrixWorld).x
  const s = VB.setFromMatrixScale(root.matrixWorld).x / ps, k = VA.setFromMatrixScale(m.matrixWorld).x / ps
  const fig = outlineFor(m)
  // (moved: worked out afresh)
  if (!PLACED.equals(root.matrixWorld)) { PLACED.copy(root.matrixWorld); placed++; STANDS = new WeakMap() }
  const kq = Math.round(k * 1000), sq = Math.round(s * 10000)
  let last = LAST.get(g)
  if (!last || last.fig !== fig || last.cell !== cell || last.k !== kq || last.s !== sq || last.placed !== placed) {
    let byKey = STANDS.get(fig)
    if (!byKey) STANDS.set(fig, (byKey = new Map()))
    const key = `${cell}|${kq}|${sq}`
    let st = byKey.get(key)
    if (st === undefined) {
      const { room, doors } = roomOf(s, feetOf(p, root, s, footReach(fig, k))), d = doors[cell]
      st = d ? shoeStand(room, d.door, d.handleU, fig, k, d.low ? SHOE_BOW.low : SHOE_BOW.high, KEEP, OUT_MOST) : null
      byKey.set(key, st)
    }
    if (!last) LAST.set(g, (last = { fig, cell, k: kq, s: sq, placed, st }))
    else { last.fig = fig; last.cell = cell; last.k = kq; last.s = sq; last.placed = placed; last.st = st }
  }
  const st = last.st
  if (!st) return null
  // (from the cupboard's frame to its root's, to the world, to theirs)
  const y = out.y
  p.worldToLocal(out.set((F.facing * st.u) / s, F.body.min.y, F.face + (F.facing * st.v) / s).applyMatrix4(root.matrixWorld))
  out.y = y
  return st.bow
}
/** which way a cubby's door's free edge is along the cupboard as one faces it (+1 their left: it swings open to their left, -1 their right) */
export function shoeDoorSide(cell: number) {
  const d = SHOE_CAB_FORM.doors[cell]
  return d ? SHOE_CAB_FORM.facing * d.side : 1
}

/**
 * Where a hand on a cubby's door's handle is (the world's: `out`): the handle as the door stands now, a mitten's breadth out from its face
 * (`k` the figure's size, its units in the frame `p` they're moved in); while it's opening (`opening`), where it'll be a moment on, the hand
 * pulling it, the door after it (following it, the door swept through the hand). False: the cupboard's not up.
 */
export function shoeDoorHand(cell: number, p: THREE.Object3D, k: number, opening: boolean, out: THREE.Vector3) {
  const f = SHOE_CAB_FORM.doors[cell]
  if (!SHOE_CAB_FORM.root || !f || !f.o.parent) return false
  const dk = Math.min(1, f.door.k + (opening ? HAND_LEAD : 0)), e = dk * dk * (3 - 2 * dk)
  ER.set(f.o.rotation.x, f.door.s * e * SHOE_DOOR_SWING, f.o.rotation.z)
  MR.compose(f.o.position, QR.setFromEuler(ER), f.o.scale).premultiply(f.o.parent.matrixWorld)
  out.copy(f.handle).applyMatrix4(MR)
  out.addScaledVector(VA.copy(f.out).transformDirection(MR), MITT * k * VB.setFromMatrixScale(p.matrixWorld).x)
  return true
}

/** how far open a cubby's door is (0 shut, 1 open: its own `k`, 3.2 a second) */
export function shoeDoorOpen(cell: number) {
  return SHOE_CAB_FORM.doors[cell]?.door.k ?? 0
}

/** (item 1502) the cupboard's front's two ends, on its doors' faces half up it (the world's), written into `out`; false: it's not up */
export function shoeCabEnds(out: [THREE.Vector3, THREE.Vector3]) {
  const F = SHOE_CAB_FORM, root = F.root
  if (!root) return false
  const y = (F.body.min.y + F.body.max.y) / 2
  out[0].set(F.body.min.x, y, F.face).applyMatrix4(root.matrixWorld)
  out[1].set(F.body.max.x, y, F.face).applyMatrix4(root.matrixWorld)
  return true
}

/** a customer's figure's size: its own units in the frame they're moved in (null: not drawn yet) */
export function figScale(g: THREE.Object3D) {
  const m = figOf(g), p = g.parent
  return m && p ? VA.setFromMatrixScale(m.matrixWorld).x / VB.setFromMatrixScale(p.matrixWorld).x : null
}
