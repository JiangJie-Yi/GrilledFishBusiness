// (item 2032, the owner's 「新增一台摩托車」) The owner's scooter (blender/scooter.py), made as the shop's people and the suppliers' truck are (guestbar/vanModel): one mesh and one ink
// line, its wheels, its fork with the bars, its stand, its kick lever, its box's lid, his helmet, his legs on it and the foam box of fish in it parts of it moved by their own groups
// (scene/people/rigidSkin). Painted with the truck's own programs, so it's gone past the ground's ends along the road as the truck is, and nothing's compiled for it as he sets out.
//
// Its own frame: from the ground under its rear axle, +z the way it goes, +x its left, y up; the floor's units (0.59 to a metre). Made as it stands parked (its shape's own points are where they are
// then: what measures it, the developer mode, the rain on it, goes by those).
import * as THREE from 'three'
import { BIKE, LEANT } from '@/game/stock/scooterRide'
import { NO_RAY } from '@/scene/interact/pickable'
import { rigidFigure, type SkinPiece } from '@/scene/people/rigidSkin'
import { bakeable } from '@/scene/render/StaticBatch'
import { roadInk, roadPaint, threeColours } from './vanModel'

export const SCOOTER_URL = import.meta.env.BASE_URL + 'models/scooter.glb'

export type ScooterPart = 'body' | 'wheelR' | 'fork' | 'wheelF' | 'stand' | 'kick' | 'key' | 'lid' | 'helmet' | 'strap' | 'legL' | 'legR' | 'crate' | 'crateLid' | 'lampHead' | 'lampTail'
/** each part: its pieces in the model (the first inked, if it is; the rest too fine for a line), the part it's carried by (none: the bike's own) */
const PARTS: readonly { key: ScooterPart; nodes: readonly string[]; on?: ScooterPart; inked?: boolean; lamp?: boolean }[] = [
  { key: 'body', nodes: ['ScooterBody', 'ScooterBodyFine'], inked: true },
  { key: 'wheelR', nodes: ['ScooterWheelR', 'ScooterWheelRFine'], inked: true },
  { key: 'fork', nodes: ['ScooterFork', 'ScooterForkFine'], inked: true },
  { key: 'wheelF', nodes: ['ScooterWheelF', 'ScooterWheelFFine'], on: 'fork', inked: true },
  { key: 'stand', nodes: ['ScooterStand'], inked: true },
  { key: 'kick', nodes: ['ScooterKick'], inked: true },
  { key: 'key', nodes: ['ScooterKey'], on: 'fork' },
  { key: 'lid', nodes: ['ScooterLid'], inked: true },
  { key: 'helmet', nodes: ['ScooterHelmet', 'ScooterHelmetFine'], on: 'fork', inked: true },
  { key: 'strap', nodes: ['ScooterStrap'], on: 'helmet' },
  { key: 'legL', nodes: ['ScooterLegL'], inked: true },
  { key: 'legR', nodes: ['ScooterLegR'], inked: true },
  { key: 'crate', nodes: ['ScooterCrate'], inked: true },
  { key: 'crateLid', nodes: ['ScooterCrateLid'], on: 'crate', inked: true },
  { key: 'lampHead', nodes: ['ScooterLampHead'], on: 'fork', lamp: true },
  { key: 'lampTail', nodes: ['ScooterLampTail'], lamp: true },
]
/** there only for a while: his legs as he's on it, the strap as the helmet is on him, the fish as he's home with it, its lamps as they're lit, the key as it's in */
const NOW_AND_THEN: readonly ScooterPart[] = ['legL', 'legR', 'strap', 'crate', 'crateLid', 'lampHead', 'lampTail', 'key']

/** the helmet hung over its street-side mirror: its rim's middle in the bike's frame, turned (radians, in the order ZXY) */
const HUNG = { at: [0.15, 0.672, 0.385], turn: [(8 * Math.PI) / 180, (35 * Math.PI) / 180, (-9 * Math.PI) / 180] } as const
/** its bars as it's parked, a little to the stand's side; the axis they turn on (leant back, as the fork is) */
export const BARS_PARKED = 0.18
const HEAD = new THREE.Vector3(0, 1, -0.3953).normalize()
/** its side stand's leg, down and folded up along it; how far its springs give; the kick lever trodden right down, the box's lid thrown right open (radians) */
const FOLD = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0.078, -0.074, 0.026).normalize(), new THREE.Vector3(0.026, 0.02, -0.105).normalize()), DOWN = new THREE.Quaternion()
const SPRING = 0.022, KICK_DOWN = 1.35, LID_OPEN = 1.85

/** how it's held just now, in its own frame: leant to its left, its bars turned to its left, its nose up on its springs (radians); how far it's rolled (the floor's units); its stand down (1) or
 * folded up (0), its kick lever down, its lid open (0..1); its engine's shiver (the floor's units) */
export type Stance = { lean: number; steer: number; nod: number; rolled: number; stand: number; kick: number; lid: number; shake: number }
export const PARKED: Readonly<Stance> = { lean: LEANT, steer: BARS_PARKED, nod: 0, rolled: 0, stand: 1, kick: 0, lid: 0, shake: 0 }
export const newStance = (): Stance => ({ ...PARKED })

export type Scooter = { root: THREE.Group; lean: THREE.Group; part: Record<ScooterPart, THREE.Group>; mesh: THREE.SkinnedMesh; ink: THREE.Mesh | null
  /** its shape as it stands, for the rain on it (guestbar/doorRain) and for the developer mode to pick it by: never drawn */
  wet: THREE.Mesh }

/** each part's place on what carries it as it's made (where it's put back to) */
type Home = { on: THREE.Object3D; at: THREE.Vector3; turn: THREE.Quaternion }
const HOMES = new WeakMap<THREE.Object3D, Home>()
export const homeOf = (s: Scooter, key: ScooterPart) => HOMES.get(s.part[key])!
/** a part put back where it belongs (the helmet over its mirror, the box of fish in its box) */
export function putBack(s: Scooter, key: ScooterPart) {
  const p = s.part[key], h = HOMES.get(p)
  if (!h) return
  h.on.add(p)
  p.position.copy(h.at)
  p.quaternion.copy(h.turn)
}
/** parts of it carried off (the helmet on him, the box of fish in the shop): drawn wherever it is itself, in sight or not; all of them on it again, only as it's in sight */
export const apart = (s: Scooter, on: boolean) => { s.mesh.frustumCulled = !on; if (s.ink) s.ink.frustumCulled = !on }
/** whether a part's there to be seen */
export const shows = (s: Scooter, key: ScooterPart, on: boolean) => { s.part[key].scale.setScalar(on ? 1 : 0) }

/** it held so: `rear`, `front` how high its wheels stand (its parent's) */
export function hold(s: Scooter, q: Readonly<Stance>, rear: number, front: number) {
  const { part } = s
  s.root.position.y = rear + q.shake
  s.lean.rotation.set(-Math.atan2(front - rear, BIKE.base) - q.nod, 0, -q.lean)
  part.fork.quaternion.setFromAxisAngle(HEAD, q.steer)
  // (its wheels turned as far as it's gone; its nose down as it brakes, or up as it pulls away: the front one stays on the ground as far as its spring gives)
  part.wheelR.rotation.x = part.wheelF.rotation.x = q.rolled / BIKE.r
  part.wheelF.position.y = HOMES.get(part.wheelF)!.at.y - Math.max(-0.04, Math.min(SPRING, q.nod * BIKE.base))
  part.stand.quaternion.slerpQuaternions(FOLD, DOWN, q.stand)
  part.kick.rotation.x = -KICK_DOWN * q.kick
  part.lid.rotation.x = LID_OPEN * q.lid
}

/** the scooter made of the loaded model, once; as it stands parked */
let made: { from: THREE.Object3D; s: Scooter } | null = null
export function scooterModel(scene: THREE.Object3D): Scooter {
  if (made?.from === scene) return made.s
  scene.updateMatrixWorld(true)
  const meshOf = (name: string) => scene.getObjectByName(name) as THREE.Mesh
  const root = new THREE.Group(), lean = new THREE.Group(), part = {} as Record<ScooterPart, THREE.Group>, bones: THREE.Object3D[] = []
  root.name = 'OwnerScooter'
  root.add(lean)
  for (const { key, nodes, on } of PARTS) {
    const g = new THREE.Group(), to = on ? part[on] : lean
    g.name = `scooter-${key}`
    // (each node stands where its part turns about, unturned, in the bike's frame: the helmet's by itself, at the middle)
    g.position.setFromMatrixPosition(meshOf(nodes[0]).matrixWorld)
    if (key === 'helmet') { g.position.set(...HUNG.at); g.rotation.set(...HUNG.turn, 'ZXY') }
    if (on === 'fork' || on === 'crate') g.position.sub(part[on].position)
    to.add(g)
    HOMES.set(g, { on: to, at: g.position.clone(), turn: g.quaternion.clone() })
    part[key] = g
    bones.push(g)
  }
  const s = { root, lean, part } as Scooter
  hold(s, PARKED, 0, 0)
  root.updateMatrixWorld(true)
  const pieces: SkinPiece[] = [], under: THREE.BufferGeometry[] = []
  PARTS.forEach(({ key, nodes, inked, lamp }, bone) => {
    nodes.forEach((name, i) => {
      const geo = threeColours(bakeable(meshOf(name).geometry, part[key].matrixWorld))
      pieces.push({ geo, bone, inked: !!inked && i === 0, flat: lamp })
      if (i === 0 && !NOW_AND_THEN.includes(key)) under.push(geo)
    })
  })
  const { mesh, ink } = rigidFigure(root, pieces, roadPaint((meshOf('ScooterBody').material as THREE.MeshStandardMaterial).map, 'OwnerScooter', { value: 0 }), bones, INK)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.raycast = NO_RAY
  if (ink) ink.material = roadInk(INK)
  s.mesh = mesh; s.ink = ink
  // ---- what the rain comes down on: its shape's own points as it stands, those of its parts that are always there
  const points = under.map((g) => g.attributes.position as THREE.BufferAttribute), all = new Float32Array(points.reduce((n, p) => n + p.count * 3, 0))
  let at = 0
  for (const p of points) { all.set(p.array as Float32Array, at); at += p.count * 3 }
  const wet = new THREE.BufferGeometry()
  wet.setAttribute('position', new THREE.BufferAttribute(all, 3))
  s.wet = new THREE.Mesh(wet, UNSEEN)
  s.wet.name = 'scooter-wet'
  s.wet.raycast = NO_RAY
  s.wet.userData.rainShape = s.wet.userData.proxy = true
  root.add(s.wet)
  for (const key of NOW_AND_THEN) shows(s, key, false)
  made = { from: scene, s }
  return s
}
const INK = 0.0042
const UNSEEN = new THREE.MeshBasicMaterial({ visible: false })
