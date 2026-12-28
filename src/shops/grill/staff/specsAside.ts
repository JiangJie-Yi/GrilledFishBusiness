import * as THREE from 'three'
import { SPECS_FAR, SPECS_LIFT, specsFlight, SPECS_S } from '@/game/staff/specsAside'

/**
 * (item 1675, the owner's 「眼鏡放旁邊」) the owner's glasses (his BossGlasses part: a bone of his, so where it's put his glasses are drawn)
 * put down by his pillow as he lies back and put on again of a morning (game/staff/specsAside): the part taken off his head onto the
 * futon's group and carried over to the mattress at his right of the pillow, their arms folded in behind their frame on the way (each arm
 * a part of its own about its hinge: hingeSpecs), stood there facing out from it, leant back onto their folded arms; and back, unfolded
 * as they come. Put down open as they're worn, their arms took up more than there is of the mattress beside the pillow (one rim hung out
 * over its edge, 18 cm in the room); laid flat, their lenses up, from beside the futon they were a tangle of lines, their rims edge on
 */
export type Pose = { pos: THREE.Vector3; quat: THREE.Quaternion }
/** where they sit on his head: their parent then and their place in it (kept as they first come off) */
type Home = Pose & { parent: THREE.Object3D; scale: THREE.Vector3 }
/** (on the part, plain numbers: a figure's copies copy its userData as JSON) which way's their front (+z or -z in their frame), how they're
 * leant back put down (`tip`, about their width), and their box so in their own frame, their arms folded */
export type Rest = { fwd: number; tip: number[]; box: number[] }
/** his glasses' state: whether they're off, since when, where they were and where they're going (null: where they are), their place on his
 * head, and how far folded their arms are (`fold`), were (`fold0`) and are going (`fold1`) */
export type Specs = { off: boolean; at: number; from: Pose | null; to: Pose | null; home: Home | null; fold: number; fold0: number; fold1: number }
export const specsState = (): Specs => ({ off: false, at: 0, from: null, to: null, home: null, fold: 0, fold0: 0, fold1: 0 })

/** each arm's part, by the arm's own name's end (BossGlassArm-1, BossGlassArm1): Boss's BOSS_BONES has them */
export const SPECS_FOLDS = ['BossGlassFold-1', 'BossGlassFold1']
/** folded, each arm across behind their frame, this much back from it (of its length), and its tip this much down (the -x one) or up: one
 * over the other where they cross, not through each other */
const FOLD_BACK = 0.14, FOLD_STACK = 0.075
/** how far over the mattress they're put, how far from the pillow's side, and the least from the mattress's edge (m in the room) */
const OVER = 0.002, GAP = 0.03, EDGE = 0.02, GAP_LEAST = 0.008

const UP = new THREE.Vector3(0, 1, 0)
const pointsIn = (o: THREE.Object3D, inv: THREE.Matrix4) => {
  const out: THREE.Vector3[] = []
  o.traverse((c) => {
    const m = c as THREE.Mesh, pos = m.isMesh ? (m.geometry?.attributes.position as THREE.BufferAttribute | undefined) : undefined
    if (!pos) return
    const to = inv.clone().multiply(m.matrixWorld)
    for (let i = 0; i < pos.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(to))
  })
  return out
}
const mean = (ps: THREE.Vector3[]) => ps.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, ps.length))

/** (once, as his figure's made, before its parts are made one mesh) each arm of his glasses on a part of its own at its hinge (its end by
 * the frame), its folded turn kept on it (userData.fold); and how they lie put down (userData.specsRest) */
export function hingeSpecs(g: THREE.Object3D | undefined) {
  if (!g) return
  g.updateMatrixWorld(true)
  const inv = g.matrixWorld.clone().invert()
  const frame = g.getObjectByName('BossGlass')
  const fp = frame ? pointsIn(frame, inv) : []
  if (!fp.length) return
  const fc = mean(fp), arms: THREE.Vector3[] = []
  for (const sd of [-1, 1]) {
    const arm = g.getObjectByName(`BossGlassArm${sd}`)
    const ps = arm ? pointsIn(arm, inv) : []
    if (!arm || !ps.length) continue
    // (its two ends: its points nearest the frame's middle, and farthest)
    const d = ps.map((p) => p.distanceTo(fc)), lo = Math.min(...d), hi = Math.max(...d)
    const hinge = mean(ps.filter((_, i) => d[i] < lo + 0.012)), tip = mean(ps.filter((_, i) => d[i] > hi - 0.012))
    arms.push(tip)
    const h = new THREE.Group()
    h.name = `BossGlassFold${sd}`
    g.add(h)
    h.position.copy(hinge)
    h.updateMatrixWorld(true)
    h.attach(arm)
    h.userData.hinge = hinge.toArray()
    h.userData.dir = tip.clone().sub(hinge).normalize().toArray()
  }
  if (arms.length < 2) return
  // (their front: from their arms' tips to their frame)
  const fwd = Math.sign(fc.z - mean(arms).z) || 1
  for (const n of SPECS_FOLDS) {
    const h = g.getObjectByName(n)
    if (!h) continue
    const side = Math.sign(h.position.x) || 1, dir = new THREE.Vector3().fromArray(h.userData.dir as number[])
    const to = new THREE.Vector3(-side, side * -FOLD_STACK, -fwd * FOLD_BACK).normalize()
    h.userData.fold = new THREE.Quaternion().setFromUnitVectors(dir, to).toArray()
  }
  // (their arms folded: leant back about their width, a degree at a time, till their rims' lowest and their folded arms' lowest are level:
  // stood on both; and their box so)
  foldTo(g, 1)
  g.updateMatrixWorld(true)
  const ginv = g.matrixWorld.clone().invert(), rims = pointsIn(frame!, ginv), folded: THREE.Vector3[] = []
  for (const n of SPECS_FOLDS) { const h = g.getObjectByName(n); if (h) folded.push(...pointsIn(h, ginv)) }
  foldTo(g, 0)
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0)
  let best = { deg: 0, d: Infinity }
  for (let deg = 0; deg <= 80; deg++) {
    q.setFromAxisAngle(X, fwd * -deg * Math.PI / 180)
    let r = Infinity, a = Infinity
    for (const p of rims) r = Math.min(r, v.copy(p).applyQuaternion(q).y)
    for (const p of folded) a = Math.min(a, v.copy(p).applyQuaternion(q).y)
    if (Math.abs(r - a) < best.d) best = { deg, d: Math.abs(r - a) }
  }
  const tip = new THREE.Quaternion().setFromAxisAngle(X, fwd * -best.deg * Math.PI / 180), box = new THREE.Box3()
  for (const p of [...rims, ...folded]) box.expandByPoint(v.copy(p).applyQuaternion(tip))
  g.userData.specsRest = { fwd, tip: tip.toArray(), box: [...box.min.toArray(), ...box.max.toArray()] } satisfies Rest
}

const FQ = new THREE.Quaternion()
/** their arms `k` of the way folded (0 open as worn .. 1 folded) */
export function foldTo(g: THREE.Object3D, k: number) {
  for (const n of SPECS_FOLDS) {
    const h = g.getObjectByName(n)
    const f = h?.userData.fold as number[] | undefined
    if (h && f) h.quaternion.identity().slerp(FQ.fromArray(f), k)
  }
}

/** where they're put on `futon` (bossBed's boss-futon, in its frame), their scale there `scale`: on its mattress (FutonShiki) at his right
 * of the pillow (FutonMakura), facing out from it (to the side he's seen from downstairs), leant back onto their folded arms, their width
 * along it, their middle beside the pillow's; in from the mattress's edge (closer to the pillow if need be); on the highest of the mattress
 * under them. Null when it hasn't the two */
export function asidePose(g: THREE.Object3D, futon: THREE.Object3D, scale: number): Pose | null {
  const rest = g.userData.specsRest as Rest | undefined, shiki = futon.getObjectByName('FutonShiki'), makura = futon.getObjectByName('FutonMakura')
  if (!rest || !shiki || !makura) return null
  futon.updateMatrixWorld(true)
  const inv = futon.matrixWorld.clone().invert(), sb = new THREE.Box3().setFromPoints(pointsIn(shiki, inv)), mb = new THREE.Box3().setFromPoints(pointsIn(makura, inv))
  if (sb.isEmpty() || mb.isEmpty()) return null
  // (his head's way along it, from the mattress's middle to the pillow's; his right, lying face up: up x that)
  const mc = mb.getCenter(new THREE.Vector3()), head = mc.clone().sub(sb.getCenter(new THREE.Vector3())).setY(0).normalize()
  const right = new THREE.Vector3().crossVectors(UP, head).normalize()
  // (their front out to his right, their up up, their width along the futon; then leant back as they stand (rest.tip))
  const front = right.clone().multiplyScalar(rest.fwd)
  const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(UP, front), UP, front))
  const quat = turn.clone().multiply(new THREE.Quaternion().fromArray(rest.tip))
  const b = rest.box, corners: THREE.Vector3[] = []
  for (const cx of [b[0], b[3]]) for (const cy of [b[1], b[4]]) for (const cz of [b[2], b[5]]) corners.push(new THREE.Vector3(cx, cy, cz).multiplyScalar(scale).applyQuaternion(turn))
  const k = futon.getWorldScale(new THREE.Vector3()).x, room = (m: number) => m / k
  const lo = Math.min(...corners.map((c) => c.y)), inR = Math.min(...corners.map((c) => c.dot(right))), outR = Math.max(...corners.map((c) => c.dot(right)))
  // (beside the pillow, as far out from it as GAP or as the mattress's edge leaves room for)
  let pHalf = -Infinity, edge = -Infinity
  for (const cx of [mb.min.x, mb.max.x]) for (const cz of [mb.min.z, mb.max.z]) pHalf = Math.max(pHalf, new THREE.Vector3(cx, 0, cz).sub(mc).dot(right))
  for (const cx of [sb.min.x, sb.max.x]) for (const cz of [sb.min.z, sb.max.z]) edge = Math.max(edge, new THREE.Vector3(cx, 0, cz).dot(right))
  const pSide = mc.dot(right) + pHalf
  const gap = Math.max(room(GAP_LEAST), Math.min(room(GAP), edge - room(EDGE) - outR - (pSide - inR)))
  const at = mc.clone().addScaledVector(right, pSide + gap - inR - mc.dot(right))
  // (on the mattress's highest under them: rays down onto it at their corners and middle)
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0).transformDirection(futon.matrixWorld)
  let top = -Infinity
  const hits: THREE.Intersection[] = []
  for (const c of [...corners, new THREE.Vector3()]) {
    const p = at.clone().add(c).setY(sb.max.y + room(0.5)).applyMatrix4(futon.matrixWorld)
    hits.length = 0
    ray.set(p, down)
    ray.intersectObject(shiki, true, hits)
    for (const h of hits) top = Math.max(top, h.point.clone().applyMatrix4(inv).y)
  }
  if (!Number.isFinite(top)) top = sb.max.y
  at.y = top + room(OVER) - lo
  // (DEV: how far their outer side is in from the mattress's edge, and their inner side out from the pillow's (m in the room))
  if (import.meta.env?.DEV) g.userData.aside = { edge: +((edge - (at.dot(right) + outR)) * k).toFixed(3), pillow: +((at.dot(right) + inR - pSide) * k).toFixed(3) }
  return { pos: at, quat }
}

/** them `off` his head and on their way to the futon (`futon`: none there, shrunk away as before), or off it and on their way back onto his
 * head */
export function putSpecs(g: THREE.Object3D, off: boolean, futon: THREE.Object3D | null, s: Specs, now: number) {
  if (!s.home && g.parent) s.home = { parent: g.parent, pos: g.position.clone(), quat: g.quaternion.clone(), scale: g.scale.clone() }
  const h = s.home
  if (!h) return
  s.at = now; s.fold0 = s.fold
  if (off) {
    const to = futon && asidePose(g, futon, h.scale.x * h.parent.getWorldScale(new THREE.Vector3()).x / futon.getWorldScale(new THREE.Vector3()).x)
    if (!futon || !to) { s.from = s.to = null; g.scale.setScalar(0); return }
    futon.attach(g)
    s.from = { pos: g.position.clone(), quat: g.quaternion.clone() }; s.to = to; s.fold1 = 1
  } else {
    if (g.parent !== h.parent) h.parent.attach(g)
    g.scale.copy(h.scale)
    s.from = { pos: g.position.clone(), quat: g.quaternion.clone() }; s.to = { pos: h.pos.clone(), quat: h.quat.clone() }; s.fold1 = 0
  }
  // (too far to carry: put there)
  const w0 = g.getWorldPosition(new THREE.Vector3()), w1 = s.to.pos.clone().applyMatrix4(g.parent!.matrixWorld)
  if (w0.distanceTo(w1) > SPECS_FAR) s.at = now - SPECS_S * 1000
}

/** whether they're away from his head (on the futon, or shrunk away), with nothing carrying them */
export const specsAway = (g: THREE.Object3D, s: Specs) => !s.to && !!s.home && (g.parent !== s.home.parent || g.scale.x === 0)

const P = new THREE.Vector3()
/** them a frame further on their way, their arms folding (the first half of it, as they're taken away) or opening (the second, as they
 * come to his face); true the frame they're there */
export function stepSpecs(g: THREE.Object3D, s: Specs, now: number): boolean {
  if (!s.from || !s.to) return false
  const f = specsFlight((now - s.at) / 1000)
  const far = s.from.pos.distanceTo(s.to.pos)
  g.position.lerpVectors(s.from.pos, s.to.pos, f.k).addScaledVector(P.copy(UP), SPECS_LIFT * far * f.lift)
  g.quaternion.slerpQuaternions(s.from.quat, s.to.quat, f.k)
  const fk = s.fold1 > s.fold0 ? Math.min(1, f.k * 2) : Math.max(0, f.k * 2 - 1)
  s.fold = s.fold0 + (s.fold1 - s.fold0) * fk
  foldTo(g, s.fold)
  if (!f.done) return false
  s.from = s.to = null
  return true
}
