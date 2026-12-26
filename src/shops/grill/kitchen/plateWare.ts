/**
 * The shop's plates (item 1890, the owner's 「我看這邊的盤子都是圓型，但出餐都是方的? 然後我需要餐具更好看一些。」; blender/tableware.py): one set, the same
 * wherever a plate is: the long one in Oribe green, the platter in brushed slip, the round one in white slip, the little one in cobalt or iron.
 * All of them one picture and one material, each design a shape of its own (its place in the picture, its edge a little its own), its ink line in it: a
 * plate is one draw, and a rack of them, or a stack, one draw for them all (`platePiles`).
 * (Before it each kind had its glazes painted on canvases as the shop loaded, fifteen of them, some 40 MB on the card: kitchen/wareGlazes; and the
 * racks a round plate of their own, thinner than any that went out.)
 */
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { plateStep, PLATE_DIMS, type PlateKind } from '@/game/service/plateSize'
import type { Tally } from '@/game/service/plateKinds'
import { reflectStudio } from '@/scene/render/studio'
import { pileBatch } from '@/scene/render/StaticBatch'

export const PLATEWARE_URL = import.meta.env.BASE_URL + 'models/plateWare.glb'
useGLTF.preload(PLATEWARE_URL)

/** the round ones as made (blender/tableware.py's R): their middle to their edge; the plates with corners are made at the size they're drawn */
export const PLATE_R = 0.13
/** each kind's size as it's drawn against its model's (the bar's metres) */
export const KIND_SCALE: Record<PlateKind, number> = { round: PLATE_DIMS.round.w / (2 * PLATE_R), mame: PLATE_DIMS.mame.w / (2 * PLATE_R), long: 1, wide: 1 }
/** how many designs of each */
export const DESIGNS: Record<PlateKind, number> = { long: 4, wide: 3, round: 4, mame: 5 }
const NODE: Record<PlateKind, string> = { long: 'LongPlate', wide: 'WidePlate', round: 'RoundPlate', mame: 'MamePlate' }

/** the glazes: glossy where it's glass, dull where the clay's bare or the ink runs (its roughness picture) */
export const PLATE_MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, envMapIntensity: 0.55 })
// (item 1955: lit a third as much under the pointer: white, all of it was one flat yellow, the painting gone (hoverGlow))
PLATE_MAT.userData.glowK = 0.34
PLATE_MAT.name = 'PlateWare'
const SHAPES: Record<PlateKind, THREE.BufferGeometry[]> = { long: [], wide: [], round: [], mame: [] }
const NONE = new THREE.BufferGeometry()
let from: THREE.Object3D | null = null

/** the plates' shapes and their picture, ready as this returns (what draws a plate asks for it first) */
export const usePlateWare = () => readyPlateWare((useGLTF(PLATEWARE_URL) as unknown as { scene: THREE.Group }).scene)
/** ... from the model as loaded */
export function readyPlateWare(scene: THREE.Object3D) {
  if (from === scene) return
  from = scene
  for (const k of Object.keys(NODE) as PlateKind[]) {
    SHAPES[k] = Array.from({ length: DESIGNS[k] }, (_, i) => (scene.getObjectByName(`${NODE[k]}${i}`) as THREE.Mesh).geometry)
  }
  const src = (scene.getObjectByName('LongPlate0') as THREE.Mesh).material as THREE.MeshStandardMaterial
  // (its picture 2048 square, a dozen and a half plates to it: let in whole where a picture's kept to 1024)
  if (src.map) { src.map.userData.capScale = 2; src.map.anisotropy = 8 }
  PLATE_MAT.map = src.map
  PLATE_MAT.normalMap = src.normalMap
  PLATE_MAT.roughnessMap = src.roughnessMap
  reflectStudio(PLATE_MAT)
  PLATE_MAT.needsUpdate = true
}
/** the n-th design of a kind (any whole number: it wraps) */
export const plateShape = (kind: PlateKind, design: number): THREE.BufferGeometry => {
  const l = SHAPES[kind], n = DESIGNS[kind]
  return l[((Math.floor(design) % n) + n) % n] ?? NONE
}

const KIND_NODES = [['round', 'kind-round'], ['long', 'kind-long'], ['wide', 'kind-wide'], ['mame', 'kind-mame']] as const
/** show the kind of plate it is, of a PlateKinds' four (its parts found once, kept on it) */
export const showKind = (g: THREE.Object3D | null | undefined, kind: PlateKind) => {
  if (!g) return
  const k = (g.userData.kinds ??= KIND_NODES.map(([, n]) => g.getObjectByName(n))) as (THREE.Object3D | undefined)[]
  for (let i = 0; i < KIND_NODES.length; i++) { const o = k[i]; if (o) o.visible = KIND_NODES[i][0] === kind }
}
/** the design of every plate drawn there (a PlateKinds has one of each kind): the plate in hand takes the stack's top one's, the basket's slot the one let go of in it,
 * so neither changes as it moves from one to the other */
export const setDesign = (g: THREE.Object3D | null | undefined, design: number) => {
  g?.traverse((o) => { if (o.name === 'plate-body') { const { kind } = o.userData as { kind: PlateKind }; (o as THREE.Mesh).geometry = g.userData.covered ? rimOf(kind, design) : plateShape(kind, design) } })
}

/** a plate as it's seen in the middle of a pile: all but its underside (item 1927; its floor seen into the gap under the next one, past its lip) */
const RIMS = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), WHOLES = new Map<THREE.BufferGeometry, THREE.BufferGeometry>()
const rimOf = (kind: PlateKind, design: number) => rimFrom(plateShape(kind, design))
function rimFrom(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const was = RIMS.get(g)
  if (was || !g.index) return was ?? g
  const pos = g.attributes.position, idx = g.index, keep: number[] = []
  for (let t = 0; t < idx.count; t += 3) {
    const v = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)], [a, b, c] = v.map((i) => new THREE.Vector3().fromBufferAttribute(pos, i))
    // (level, and looking down)
    if (Math.max(a.y, b.y, c.y) - Math.min(a.y, b.y, c.y) > 1e-4 || b.sub(a).cross(c.sub(a)).y > 0) keep.push(...v)
  }
  const rim = new THREE.BufferGeometry()
  for (const n of ['position', 'normal', 'uv']) rim.setAttribute(n, g.getAttribute(n))
  rim.setIndex(keep)
  RIMS.set(g, rim)
  WHOLES.set(rim, g)
  return rim
}
/**
 * (item 1927, the owner's 「它是一個物件可以從中取得新物件，但放進去合併的時候它就消失不會渲染」) a plate in a stack (a PlateKinds) with another on it that hides its
 * face: only what shows of it drawn, and nothing of what's left on it; whole again as soon as it's the top one. Of those covered every third
 * throws a shadow: the stack's is the same
 */
export const coverPlate = (g: THREE.Object3D | null | undefined, covered: boolean, i = 0) => {
  if (!g || !!g.userData.covered === covered) return
  g.userData.covered = covered
  g.traverse((o) => {
    if (o.name !== 'plate-body') return
    const m = o as THREE.Mesh
    m.geometry = covered ? rimFrom(m.geometry) : WHOLES.get(m.geometry) ?? m.geometry
    m.castShadow = !covered || i % 3 === 0
  })
}

/** a rack's plates (platePiles) told how many of each there are now, if that's changed */
export function tellPlates(p: { told: string; show: (t: Readonly<Tally>) => void }, t: Readonly<Tally>) {
  const said = `${t.wide}|${t.long}|${t.round}|${t.mame}`
  if (p.told === said) return
  p.told = said
  p.show(t)
}
/** a pile of plates: where its foot is, which way its plates lie, and what's in it from the bottom, the most of each kind it's ever drawn with */
export type PileSpec = { at: readonly [number, number, number]; yaw?: number; of: readonly { kind: PlateKind; most: number; design?: number }[] }
/** a row of plates stood up: each where it stands and how it's turned (its own frame, before its size), the first to be taken last */
export type RowSpec = { kind: PlateKind; at: readonly { p: THREE.Vector3; q: THREE.Quaternion; design: number }[] }
const UP = new THREE.Vector3(0, 1, 0)
/**
 * The plates of a rack, a shelf or a stack put into `root` as one draw, `k` its frame's units to the bar's metre: its piles, each plate nested in the one
 * under it, and its rows. `show(t)`: as many of each kind drawn as it says (a kind both in a pile and a row isn't: each kind's in one place)
 */
export function platePiles(root: THREE.Object3D, k: number, piles: readonly PileSpec[], rows: readonly RowSpec[] = []) {
  const items: THREE.Mesh[][] = []
  const add = (geo: THREE.BufferGeometry, kind: PlateKind, p: THREE.Vector3, q: THREE.Quaternion) => {
    const m = new THREE.Mesh(geo, PLATE_MAT)
    m.position.copy(p); m.quaternion.copy(q); m.scale.setScalar(k * KIND_SCALE[kind])
    m.castShadow = m.receiveShadow = true
    root.add(m)
    items.push([m])
    return items.length - 1
  }
  const made = piles.map((pile) => {
    const at = new THREE.Vector3(...pile.at)
    return pile.of.map(({ kind, most, design = 0 }) => {
      const flat = kind === 'long' || kind === 'wide'
      // (the round ones turned any way, as they're put away; those with corners the same way round, a hair off it)
      const turn = (j: number) => new THREE.Quaternion().setFromAxisAngle(UP, (pile.yaw ?? 0) + (flat ? 0.014 * Math.sin(j * 2.3) : j * 1.1))
      return { kind, rims: Array.from({ length: Math.max(0, most - 1) }, (_, j) => add(rimOf(kind, design + j), kind, at, turn(j))), top: add(plateShape(kind, design + most - 1), kind, at, turn(most - 1)) }
    })
  })
  const stood = rows.map((r) => ({ kind: r.kind, items: r.at.map((s) => add(plateShape(r.kind, s.design), r.kind, s.p, s.q)) }))
  const batch = pileBatch(root, items)
  return {
    show(t: Readonly<Tally>) {
      for (const pile of made) {
        let y = 0, below: PlateKind | null = null
        for (const { kind, rims, top } of pile) {
          const n = Math.min(t[kind], rims.length + 1)
          for (let j = 0; j < n; j++) {
            if (below) y += plateStep(below, kind) * k
            below = kind
            // (the last of a kind whole: its floor's seen, or shows round what's stacked on it)
            const i = j === n - 1 ? top : rims[j]
            batch.move(i, y)
            batch.show(i, true)
          }
          for (let j = Math.max(0, n - 1); j < rims.length; j++) batch.show(rims[j], false)
          if (n <= 0) batch.show(top, false)
        }
      }
      for (const r of stood) r.items.forEach((i, j) => batch.show(i, j < t[r.kind]))
    },
  }
}
