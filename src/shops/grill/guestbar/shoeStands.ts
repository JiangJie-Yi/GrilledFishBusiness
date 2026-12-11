import * as THREE from 'three'
import { SHOE_CAB_FORM, SHOE_DOOR_SWING } from './genkan'
import { shoeStand, outlineOf, type CabDoor, type CabRoom, type CabRound, type ShoeStand } from '@/game/guests/shoeStand'

/**
 * (item 1463) Where a customer stands at their cubby in the shoe cupboard: bowed to it the way they face (their figure's `stoop`, from their
 * feet), clear of the cupboard, the door's whole swing and its flowers by KEEP (game/guests/shoeStand, in the cupboard's own frame, worked out
 * once for each figure's shape, size and cubby); told in the frame they're moved in (their group's parent's). And their hand on the door's
 * handle as the door stands now, out from its face, a moment ahead of it while it's opening.
 */

/** kept apart from the cupboard, its doors and its flowers (the frame they're moved in: the bar's units, two centimetres: 1.2 left their heads
 * a centimetre in its top's edge now and then, their outlines a little inside them, their heads turning) */
const KEEP = 0.02
/** how far they bow to a cubby in its lower row, its upper (radians): the lower down at their shins, the upper at their waist */
export const SHOE_BOW = { low: 0.16, high: 0.08 }
/** how far out from its doors' faces their feet may be, bowed (the bar's units): the genkan's way past it runs 0.31 out (the step's middle),
 * those going by already stepping round one stood 0.21 out (where all stood before). Bowed as deep as they'd go, grown-ups stood 0.29 to 0.37
 * out to the lower row, across that way; held to 0.26, they hardly bowed at all (none, or 3 degrees); here (a rush at double speed), grown-ups
 * 3 to 9 degrees (the upper row's whole 0.08 at every cubby; the lower's a third of it to all of it, as there's room by each), children 5 or 9 */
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
/** the stands worked out for each outline: by cubby, size, the cupboard's size and the bow */
const STANDS = new WeakMap<Float32Array, Map<string, ShoeStand | null>>()
/** each customer's figure (FolkFigure's mesh), found once */
const FIGS = new WeakMap<THREE.Object3D, THREE.SkinnedMesh>()
const MR = new THREE.Matrix4(), QR = new THREE.Quaternion(), ER = new THREE.Euler(), VA = new THREE.Vector3(), VB = new THREE.Vector3()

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
 * frame they're moved in (`s` its root's in it); and its doors as shoeStand has them, with their handles along it and whether in its lower row */
function roomOf(s: number) {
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
  const room: CabRoom = { body, on }
  const mid = (body.y0 + body.y1) / 2
  const doors = F.doors.map((d) => d && {
    door: { hu: U(d.pivot.x), hv: V(d.pivot.z), side: (f * d.side >= 0 ? 1 : -1) as 1 | -1, w: s * d.w, t: s * d.t, y0: Y(d.y0), y1: Y(d.y1), swing: SHOE_DOOR_SWING } as CabDoor,
    handleU: U(d.at.x), low: Y((d.y0 + d.y1) / 2) < mid,
  })
  return { room, doors }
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
  let byKey = STANDS.get(fig)
  if (!byKey) STANDS.set(fig, (byKey = new Map()))
  const key = `${cell}|${k.toFixed(3)}|${s.toFixed(4)}`
  let st = byKey.get(key)
  if (st === undefined) {
    const { room, doors } = roomOf(s), d = doors[cell]
    st = d ? shoeStand(room, d.door, d.handleU, fig, k, d.low ? SHOE_BOW.low : SHOE_BOW.high, KEEP, OUT_MOST) : null
    byKey.set(key, st)
  }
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

/** a customer's figure's size: its own units in the frame they're moved in (null: not drawn yet) */
export function figScale(g: THREE.Object3D) {
  const m = figOf(g), p = g.parent
  return m && p ? VA.setFromMatrixScale(m.matrixWorld).x / VB.setFromMatrixScale(p.matrixWorld).x : null
}
