// (item 2032, the owner's 「新增一台摩托車」) The owner's scooter (blender/scooter.py), made as the shop's people and the suppliers' truck are (guestbar/vanModel): one mesh and one ink
// line, its wheels, its fork with the bars, its stand, its kick lever, its box's lid, his helmet and his legs on it parts of it moved by their own groups (scene/people/rigidSkin); the
// foam box of fish he comes home with, that goes on into the shop without it, another of the same, there only while it's about. Painted with the truck's own programs, so it's gone past the
// ground's ends along the road as the truck is, and nothing's compiled for it as he sets out.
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
  { key: 'helmet', nodes: ['ScooterHelmet', 'ScooterHelmetFine'], inked: true },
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

/** the helmet down over the box behind the seat: its rim's middle in the bike's frame, turned (radians, in the order YXZ): its crest to whoever's looking on, tipped a little. (As big as his
 * head: hung on a mirror it hid the bars, the lamp and the shield from there, and one saw a white dome before the shop, no scooter) */
const SITS = { at: [0, 0.578, -0.225], turn: [0.08, 0.75, 0.04] } as const
/** its bars as it's parked, a little to the stand's side; the axis they turn on (leant back, as the fork is) */
export const BARS_PARKED = 0.18
const HEAD = new THREE.Vector3(0, 1, -0.3953).normalize()
/** its side stand's leg, down and folded up along it; how far its springs give; the kick lever trodden right down, the box's lid thrown right open (radians) */
const FOLD = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0.078, -0.074, 0.026).normalize(), new THREE.Vector3(0.026, 0.02, -0.105).normalize()), DOWN = new THREE.Quaternion()
const SPRING = 0.022, KICK_DOWN = 1.35, LID_OPEN = 1.66

/** how it's held just now, in its own frame: leant to its left, its bars turned to its left, its nose up on its springs (radians); how far it's rolled (the floor's units); its stand down (1) or
 * folded up (0), its kick lever down, its lid open (0..1); its engine's shiver (the floor's units) */
export type Stance = { lean: number; steer: number; nod: number; rolled: number; stand: number; kick: number; lid: number; shake: number }
export const PARKED: Readonly<Stance> = { lean: LEANT, steer: BARS_PARKED, nod: 0, rolled: 0, stand: 1, kick: 0, lid: 0, shake: 0 }
export const newStance = (): Stance => ({ ...PARKED })

export type Scooter = { root: THREE.Group; lean: THREE.Group; part: Record<ScooterPart, THREE.Group>; mesh: THREE.SkinnedMesh; ink: THREE.Mesh | null
  /** what it's all painted with (the box of fish by itself, the same way): its colour's what the street's light leaves of it (guestbar/scooter) */
  paint: THREE.MeshToonMaterial
  /** its shape as it stands, for the rain on it (guestbar/doorRain) and for the developer mode to pick it by: never drawn */
  wet: THREE.Mesh }

/** each part's place on what carries it as it's made (where it's put back to) */
type Home = { on: THREE.Object3D; at: THREE.Vector3; turn: THREE.Quaternion }
const HOMES = new WeakMap<THREE.Object3D, Home>()
export const homeOf = (s: Scooter, key: ScooterPart) => HOMES.get(s.part[key])!
/** a part put back where it belongs (the helmet on its box, the box of fish in that) */
export function putBack(s: Scooter, key: ScooterPart) {
  const p = s.part[key], h = HOMES.get(p)
  if (!h) return
  h.on.add(p)
  p.position.copy(h.at)
  p.quaternion.copy(h.turn)
}
/** its helmet carried off, on him: drawn wherever it is itself, in sight or not; on it again, only as it's in sight */
export const apart = (s: Scooter, on: boolean) => { s.mesh.frustumCulled = !on; if (s.ink) s.ink.frustumCulled = !on }
/** whether a part's there to be seen (the box of fish, a figure by itself: drawn at all) */
export const shows = (s: Scooter, key: ScooterPart, on: boolean) => { if (key === 'crate') s.part.crate.visible = on; else s.part[key].scale.setScalar(on ? 1 : 0) }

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
  part.lid.rotation.x = -LID_OPEN * q.lid
}

/** the scooter made of the loaded model, once; as it stands parked */
let made: { from: THREE.Object3D; s: Scooter } | null = null
export function scooterModel(scene: THREE.Object3D): Scooter {
  if (made?.from === scene) return made.s
  scene.updateMatrixWorld(true)
  const meshOf = (name: string) => scene.getObjectByName(name) as THREE.Mesh
  const root = new THREE.Group(), lean = new THREE.Group(), part = {} as Record<ScooterPart, THREE.Group>, map = (meshOf('ScooterBody').material as THREE.MeshStandardMaterial).map
  root.name = 'OwnerScooter'
  root.add(lean)
  for (const { key, nodes, on } of PARTS) {
    const g = new THREE.Group(), to = on ? part[on] : lean
    g.name = `scooter-${key}`
    // (each node stands where its part turns about, unturned, in the bike's frame: the helmet's by itself, at the middle)
    g.position.setFromMatrixPosition(meshOf(nodes[0]).matrixWorld)
    if (key === 'helmet') { g.position.set(...SITS.at); g.rotation.set(...SITS.turn, 'YXZ') }
    if (on === 'fork' || on === 'crate') g.position.sub(part[on].position)
    to.add(g)
    HOMES.set(g, { on: to, at: g.position.clone(), turn: g.quaternion.clone() })
    part[key] = g
  }
  const s = { root, lean, part } as Scooter, under: THREE.BufferGeometry[] = []
  /** some of its parts as one mesh and one ink line on `at`, as they stand now */
  const drawn = (at: THREE.Object3D, its: typeof PARTS, paint: THREE.Material) => {
    const pieces: SkinPiece[] = []
    its.forEach(({ key, nodes, inked, lamp }, bone) => nodes.forEach((name, i) => {
      const geo = threeColours(bakeable(meshOf(name).geometry, part[key].matrixWorld))
      pieces.push({ geo, bone, inked: !!inked && i === 0, flat: lamp })
      if (i === 0 && !NOW_AND_THEN.includes(key)) under.push(geo)
    }))
    const got = rigidFigure(at, pieces, paint, its.map(({ key }) => part[key]), INK)
    got.mesh.castShadow = got.mesh.receiveShadow = true
    got.mesh.raycast = NO_RAY
    if (got.ink) got.ink.material = roadInk(INK)
    return got
  }
  hold(s, PARKED, 0, 0)
  // (the box of fish by itself, as it stands nowhere yet: its figure goes with it wherever it's carried)
  const fish = PARTS.filter(({ key, on }) => key === 'crate' || on === 'crate'), crate = part.crate
  crate.removeFromParent()
  crate.position.set(0, 0, 0)
  crate.updateMatrixWorld(true)
  drawn(crate, fish, roadPaint(map, 'OwnerScooterFish', { value: 0 }))
  putBack(s, 'crate')
  root.updateMatrixWorld(true)
  s.paint = roadPaint(map, 'OwnerScooter', { value: 0 })
  const { mesh, ink } = drawn(root, PARTS.filter((p) => !fish.includes(p)), s.paint)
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
