// (item 1675 up here for all of them, the owner's 「員工也是套用老闆的那套標準」) The glasses of those asleep upstairs, off as the owner's are downstairs: put down as they've lain back, standing folded on
// the mattress at the right of their pillow, on again as they wake. Theirs are part of their figure's one shape: those are shrunk away meanwhile, and what's put down is a copy of the owner's pair
// (his model's own shapes), one shape for all of them, in the things' own picture. Two on one futon (item 637) leave nothing of its mattress by the pillow: theirs are on the floor, each on their own side.
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SPECS_LIFT, SPECS_S, specsFlight, specsOnFloor } from '@/game/staff/specsAside'
import { asidePose, foldTo, hingeSpecs, type Pose, type Rest } from '@/shops/grill/staff/specsAside'

const PIECES = ['BossGlass', 'BossGlassArm-1', 'BossGlassArm1']
/** a plain dark spot of the things' picture (blender/dormlife.py's PLAIN), as good as their frames' own brown */
const DARK = [464 / 1024, 848 / 1024] as const
/** them folded, about the middle of them as they're worn (`mid`, in their figure's own frame), and how they stand put down (hingeSpecs) */
type Pair = { geo: THREE.BufferGeometry; mid: THREE.Vector3; rest: Rest; g: THREE.Object3D }
let PAIR: Pair | null = null

/** out of the owner's model: his three pieces, the arms folded in, each face seen from behind too (they stand there to be looked at from all round); 164 triangles */
export function makePair(scene: THREE.Object3D): Pair | null {
  scene.updateMatrixWorld(true)
  const inv = scene.matrixWorld.clone().invert(), g = new THREE.Group()
  for (const n of PIECES) {
    const o = scene.getObjectByName(n) as THREE.Mesh | undefined
    if (!o?.isMesh) return null
    const c = new THREE.Mesh(o.geometry)
    c.name = n
    c.applyMatrix4(inv.clone().multiply(o.matrixWorld))
    g.add(c)
  }
  const mid = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3())
  for (const c of g.children) c.position.sub(mid)
  hingeSpecs(g)
  foldTo(g, 1)
  g.updateMatrixWorld(true)
  const bits: THREE.BufferGeometry[] = []
  g.traverse((o) => {
    const m = o as THREE.Mesh, src = m.isMesh ? m.geometry : null
    if (!src) return
    for (const back of [false, true]) {
      const one = new THREE.BufferGeometry(), at = src.index ? Array.from(src.index.array) : [...Array(src.attributes.position.count).keys()]
      one.setAttribute('position', src.attributes.position.clone())
      one.setAttribute('normal', src.attributes.normal.clone())
      one.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: src.attributes.position.count }, () => DARK).flat(), 2))
      one.setIndex(back ? at.reverse() : at)
      one.applyMatrix4(m.matrixWorld)
      if (back) { const n = one.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)) }
      bits.push(one)
    }
  })
  const geo = mergeGeometries(bits)
  for (const b of bits) b.dispose()
  return geo && g.userData.specsRest ? { geo, mid, rest: g.userData.specsRest as Rest, g } : null
}

/** one sleeper's: the pair put down, whose they are (their figure's part), whether they wear any, whether they're off and since when, where they're put (null: nowhere to, they're put away), and
 * whether they're there (`put`) or on their face again (`on`), nothing to do then */
export type BedSpecs = { mesh: THREE.Mesh; part: THREE.Object3D | null; wears: boolean; off: boolean; at: number; to: Pose | null; put: boolean; on: boolean }
export function newBedSpecs(boss: THREE.Object3D, mat: THREE.Material): BedSpecs {
  PAIR ??= makePair(boss)
  const mesh = new THREE.Mesh(PAIR?.geo, mat)
  mesh.name = 'bed-specs'
  mesh.visible = false
  mesh.raycast = () => {}
  return { mesh, part: null, wears: false, off: false, at: -1e9, to: null, put: false, on: true }
}
export function useBedSpecs(mat: THREE.Material): BedSpecs {
  const gltf = useGLTF(import.meta.env.BASE_URL + 'models/boss.glb') as unknown as { scene: THREE.Group }
  return useMemo(() => newBedSpecs(gltf.scene, mat), [gltf, mat])
}

const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1)
/** by the pillow of a futon laid out (its group, in the room's own frame), where the owner's are on his (staff/specsAside). `k`: their figure's scale */
export function onMattress(k: number, futon: THREE.Object3D, pair = PAIR): Pose | null {
  const at = pair && asidePose(pair.g, futon, k / futon.scale.x)
  return at && { pos: at.pos.multiply(futon.scale).applyQuaternion(futon.quaternion).add(futon.position), quat: at.quat.premultiply(futon.quaternion) }
}
/** stood on the floor (`y`) past `edge` of the futon, out to the room's `sd`, their front out from it, their middle at `z`; `near`: what else is there (specsOnFloor). `k`: their figure's scale */
export function besideBed(k: number, edge: number, sd: 1 | -1, y: number, z: number, near: readonly number[], pair = PAIR): Pose | null {
  if (!pair) return null
  const front = new THREE.Vector3(sd * pair.rest.fwd, 0, 0), b = pair.rest.box
  const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(UP, front), UP, front))
  const box = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(), turn, new THREE.Vector3(k, k, k)))
  const out = specsOnFloor(edge, sd, box.max.x - box.min.x, near)
  if (out === null) return null
  return { pos: new THREE.Vector3(edge + sd * out - (sd > 0 ? box.min.x : box.max.x), y + 0.002 - box.min.y, z - (box.min.z + box.max.z) / 2), quat: turn.multiply(new THREE.Quaternion().fromArray(pair.rest.tip)) }
}

const under = (o: THREE.Object3D, top: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === top) return true; return false }
const W = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3()
/** each frame: them `off` their head (`figure`'s `part`: another as they're dressed for bed) or on it, carried over between the two as the owner's are; `now`: there at once (the room only now
 * looked at). `to`: where they're put, asked as they come off */
export function stepBedSpecs(s: BedSpecs, figure: THREE.Object3D, part: string, off: boolean, now: boolean, to: () => Pose | null) {
  if (!off && s.on) return
  const room = s.mesh.parent
  if (!PAIR || !room) return
  if (!s.part || !under(s.part, figure)) { s.part = figure.getObjectByName(part) ?? null; s.wears = !!s.part && s.part.scale.x > 0; s.put = false }
  const worn = s.part, t = performance.now()
  if (off !== s.off) {
    // (turned back on the way: from where they are)
    s.at = now ? -1e9 : t - 1000 * SPECS_S * (1 - Math.min(1, (t - s.at) / 1000 / SPECS_S))
    s.off = off; s.put = false
    if (off) s.to = to()
  }
  if (s.put) return
  const f = specsFlight((t - s.at) / 1000)
  s.on = !off && f.done
  if (worn && s.wears) worn.scale.setScalar(s.on ? 1 : 0)
  s.mesh.visible = !!worn && s.wears && !s.on && !!s.to
  s.put = off && f.done
  if (!s.mesh.visible || !worn?.parent || !s.to) return
  // (where they're worn just now, the room's frame)
  worn.parent.updateWorldMatrix(true, false)
  W.compose(worn.position, worn.quaternion, ONE).premultiply(worn.parent.matrixWorld)
  P.set(0, 0, 0)
  if (part === 'glasses') P.copy(PAIR.mid)
  P.applyMatrix4(W)
  W.premultiply(room.matrixWorld.clone().invert()).decompose(S, Q, S)
  room.worldToLocal(P)
  const u = off ? f.k : 1 - f.k
  s.mesh.position.lerpVectors(P, s.to.pos, u)
  s.mesh.position.y += SPECS_LIFT * P.distanceTo(s.to.pos) * f.lift
  s.mesh.quaternion.slerpQuaternions(Q, s.to.quat, u)
  s.mesh.scale.copy(S)
}
