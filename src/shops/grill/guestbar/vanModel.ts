// (item 1977) The suppliers' small truck and the boxes it brings (blender/keitruck.py), made as the shop's people are: the truck one mesh and one ink line, its doors, wheels
// and lamps parts of it moved by their own groups (scene/people/rigidSkin), the boxes another; the cab's glass by itself, seen through. The three firms' paint
// lies one under another in the one picture (uFirm says which), and what's past the ground's two ends along the road isn't drawn, dissolving over the last of it
// (the owner's 「嚴禁角色在區域外還顯示」): so it drives in out of nothing and away into it, as those walking in fade in there.
import * as THREE from 'three'
import { VANS, type BoxKind, type Van } from '@/game/stock/deliveries'
import { NO_RAY } from '@/scene/interact/pickable'
import { airbrush, gradientMap } from '@/scene/people/Person3D'
import { paintable, rigidFigure, SKIN_NORMAL, type SkinPiece } from '@/scene/people/rigidSkin'
import { bakeable } from '@/scene/render/StaticBatch'

export const VAN_URL = import.meta.env.BASE_URL + 'models/keiTruck.glb'

/** the road's way in the world (the floor frame's x: a row of the world taken into it), the ground's two ends along it, and whose paint's on */
const ROAD_AT = { uRoad: { value: new THREE.Vector4(1, 0, 0, 0) }, uEnds: { value: new THREE.Vector2(-99, 99) }, uFirm: { value: 0 } }
/** how far in from the ground's end the last of it's gone, and how far in it's all there */
export const EDGE_IN = { gone: 0.05, whole: 0.6 } as const
const g = (v: number) => v.toFixed(3)
const EDGE_GLSL = `uniform vec2 uEnds;\nvarying float vRoad;
float onGround() { return smoothstep( uEnds.x + ${g(EDGE_IN.gone)}, uEnds.x + ${g(EDGE_IN.whole)}, vRoad ) * ( 1.0 - smoothstep( uEnds.y - ${g(EDGE_IN.whole)}, uEnds.y - ${g(EDGE_IN.gone)}, vRoad ) ); }`
/** the same, for what's drawn with it whole (the driver at the wheel, the glass): how much of it's to be seen at `x` along the road */
export function shownAt(x: number) {
  const s = (a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }, e = ROAD_AT.uEnds.value
  return s(e.x + EDGE_IN.gone, e.x + EDGE_IN.whole) * (1 - s(e.y - EDGE_IN.whole, e.y - EDGE_IN.gone))
}
/** where the road lies: `floor` a group in the room floor's frame, the ground's two ends along it */
export function layRoad(floor: THREE.Object3D, x0: number, x1: number) {
  floor.updateWorldMatrix(true, false)
  const e = floor.matrixWorld.clone().invert().elements
  ROAD_AT.uRoad.value.set(e[0], e[4], e[8], e[12])
  ROAD_AT.uEnds.value.set(x0, x1)
}
export const paintOf = (van: Van) => { ROAD_AT.uFirm.value = VANS.indexOf(van) }
/** its driver's jacket and cap: its paint's colour */
export const CLOTH: Readonly<Record<Van, string>> = { food: '#3c8a63', drinks: '#2c4c7c', goods: '#c4832b' }

/** the livery's part of the picture: up to here across it, each firm's this far under the last one's (blender/keitruck.py) */
const LIVERY = { u: 736 / 1024, down: 341 / 1024 } as const
/** (item 2032: and the owner's scooter's (guestbar/scooterModel), the same program: `name` what it's painted on, `firm` whose paint: the van's, unless given its own) */
export function roadPaint(map: THREE.Texture | null, name = 'KeiTruck', firm: { value: number } = ROAD_AT.uFirm) {
  const m = paintable(airbrush(new THREE.MeshToonMaterial({ color: '#ffffff', map, vertexColors: true, gradientMap, alphaHash: true })))
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m)
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r)
    Object.assign(sh.uniforms, ROAD_AT, { uFirm: firm })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uRoad;\nuniform float uFirm;\nvarying float vRoad;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nif ( vMapUv.x < ${LIVERY.u.toFixed(5)} ) vMapUv.y -= uFirm * ${LIVERY.down.toFixed(7)};\n#endif`)
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvRoad = dot( uRoad, modelMatrix * vec4( transformed, 1.0 ) );')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${EDGE_GLSL}`)
      .replace('#include <alphahash_fragment>', 'diffuseColor.a *= onGround();\n#include <alphahash_fragment>')
  }
  m.customProgramCacheKey = () => `${key()}|road`
  m.name = name
  return m
}
/** its ink: the figures' (rigidSkin's skinHull), gone where the ground is */
const INKS = new Map<number, THREE.ShaderMaterial>()
export function roadInk(width: number) {
  let m = INKS.get(width)
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { ...ROAD_AT, uWidth: { value: width }, uColor: { value: new THREE.Color('#3b2a20') } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <skinning_pars_vertex>
        uniform float uWidth;
        uniform vec4 uRoad;
        varying float vRoad;
        void main() {
          #include <skinbase_vertex>
          #include <beginnormal_vertex>
          ${SKIN_NORMAL}
          #include <begin_vertex>
          #include <skinning_vertex>
          float nl = length( objectNormal );
          vec3 at = transformed + ( nl > 1e-6 ? objectNormal / nl : vec3( 0.0 ) ) * uWidth;
          vRoad = dot( uRoad, modelMatrix * vec4( transformed, 1.0 ) );
          gl_Position = projectionMatrix * modelViewMatrix * vec4( at, 1.0 );
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        ${EDGE_GLSL}
        void main() {
          if ( onGround() < fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) + 0.002 ) discard;
          gl_FragColor = vec4( uColor, 1.0 );
        }`,
      side: THREE.BackSide,
    })
    INKS.set(width, m)
  }
  return m
}
/** the cab's windows: the shop door's glass (shopFront's DOOR_GLASS, the same program), clearer and a little bluer */
const GLASS = new THREE.MeshToonMaterial({ color: '#c3dbe0', transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
const GLASS_K = 0.36

export type TruckPart = 'body' | 'doorL' | 'rearL' | 'rearR' | 'cooler' | 'fl' | 'fr' | 'rl' | 'rr' | 'head' | 'brake' | 'blinkL' | 'blinkR'
/** each part's name in the model; whether it rides on the springs (all but the wheels) */
const PARTS: readonly (readonly [TruckPart, string, boolean])[] = [
  ['body', 'TruckBody', true], ['doorL', 'TruckDoorL', true], ['rearL', 'TruckRearL', true], ['rearR', 'TruckRearR', true], ['cooler', 'TruckCooler', true],
  ['fl', 'TruckWheelFL', false], ['fr', 'TruckWheelFR', false], ['rl', 'TruckWheelRL', false], ['rr', 'TruckWheelRR', false],
  ['head', 'LampHead', true], ['brake', 'LampBrake', true], ['blinkL', 'LampBlinkL', true], ['blinkR', 'LampBlinkR', true],
]
/** how high over the road it rocks about, picking up speed and braking: its middle along it (between the axles) */
const ROCKS = { y: 0.15, z: 0.54 } as const
export type Truck = { root: THREE.Group; sway: THREE.Group; part: Record<TruckPart, THREE.Object3D>; mesh: THREE.SkinnedMesh; glass: THREE.Mesh[]
  /** the cab's glass as much there as the cab is (0..1) */
  glassAt: (k: number) => void }
export type Cargo = { root: THREE.Group; slots: THREE.Group[]
  /** what's in a place: one of the five, or nothing */
  show: (slot: number, kind: BoxKind | null) => void }

/** each kind's box: how wide, high and deep (the floor's units) */
export const BOX: Readonly<Record<BoxKind, { w: number; h: number; d: number }>> = {
  foam: { w: 0.32, h: 0.148, d: 0.22 }, carton: { w: 0.3, h: 0.18, d: 0.22 }, crate: { w: 0.3, h: 0.224, d: 0.22 }, coal: { w: 0.3, h: 0.158, d: 0.21 }, jug: { w: 0.188, h: 0.28, d: 0.184 },
}
const BOX_NODE: Readonly<Record<BoxKind, string>> = { foam: 'BoxFoam', carton: 'BoxCarton', crate: 'BoxCrate', coal: 'BoxCoal', jug: 'BoxJug' }
/** boxes there may be about at once: a van's most (game/stock/deliveries), and (item 1999) what others have left by the front door and hasn't been carried in; of a bottle of water and a
 * carton of charcoal, fewer (a carton drawn for any more than that) */
const SLOTS = 20, LONE = 4
const MANY: readonly BoxKind[] = ['foam', 'carton', 'crate'], ONE: readonly BoxKind[] = ['coal', 'jug']
/** (the airbrush's a shade darker low down (Person3D): a box's shape is put this far up it, moved back down by its part) */
const UP = 0.45

/** its colours as three numbers each, as every figure's are (the model's four made another program of it) */
export function threeColours(geo: THREE.BufferGeometry) {
  const c = geo.attributes.color as THREE.BufferAttribute | undefined
  if (!c || (c.itemSize === 3 && c.array instanceof Float32Array)) return geo
  const out = new Float32Array(c.count * 3)
  for (let i = 0; i < c.count; i++) { out[i * 3] = c.getX(i); out[i * 3 + 1] = c.getY(i); out[i * 3 + 2] = c.getZ(i) }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3))
  return geo
}
const meshOf = (scene: THREE.Object3D, name: string) => scene.getObjectByName(name) as THREE.Mesh
const LAMPS: ReadonlySet<TruckPart> = new Set(['head', 'brake', 'blinkL', 'blinkR'])

/** the truck and its boxes made of the loaded model, once */
let made: { from: THREE.Object3D; truck: Truck; cargo: Cargo } | null = null
export function vanModel(scene: THREE.Object3D) {
  if (made?.from === scene) return made
  scene.updateMatrixWorld(true)
  const atlas = (meshOf(scene, 'TruckBody').material as THREE.MeshStandardMaterial).map
  const paint = roadPaint(atlas)
  // ---- the truck
  const root = new THREE.Group(), sway = new THREE.Group()
  root.name = 'KeiTruck'
  // (there from the first, so that its programs are made with the page's; none about till one's on its way)
  root.visible = false
  sway.position.set(0, ROCKS.y, ROCKS.z)
  root.add(sway)
  const part = {} as Record<TruckPart, THREE.Object3D>, pieces: SkinPiece[] = [], bones: THREE.Object3D[] = []
  for (const [key, name, rides] of PARTS) {
    const m = meshOf(scene, name), b = new THREE.Group()
    b.name = `van-${key}`
    b.position.setFromMatrixPosition(m.matrixWorld)
    if (rides) { b.position.sub(sway.position); sway.add(b) } else root.add(b)
    part[key] = b
    pieces.push({ geo: threeColours(bakeable(m.geometry, m.matrixWorld)), bone: bones.length, inked: !LAMPS.has(key), flat: LAMPS.has(key) })
    bones.push(b)
  }
  const { mesh, ink } = rigidFigure(root, pieces, paint, bones, 0.005)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.raycast = NO_RAY
  if (ink) ink.material = roadInk(0.005)
  const glass = ([['TruckGlass', 'body'], ['TruckGlassDoor', 'doorL']] as const).map(([name, on]) => {
    const m = new THREE.Mesh(meshOf(scene, name).geometry, GLASS)
    m.raycast = NO_RAY
    m.renderOrder = 2
    part[on].add(m)
    return m
  })
  const truck: Truck = { root, sway, part, mesh, glass, glassAt: (k) => { GLASS.opacity = GLASS_K * k; for (const m of glass) m.visible = k > 0.01 } }
  // ---- the boxes
  const boxes = new THREE.Group(), slots: THREE.Group[] = [], its: Record<BoxKind, THREE.Group>[] = [], bp: SkinPiece[] = [], bb: THREE.Object3D[] = []
  boxes.name = 'KeiTruckBoxes'
  boxes.visible = false
  const lift = new THREE.Matrix4().makeTranslation(0, UP, 0)
  const boxPart = (kind: BoxKind, into: THREE.Object3D) => {
    const b = new THREE.Group()
    b.position.y = UP
    into.add(b)
    const m = meshOf(scene, BOX_NODE[kind])
    bp.push({ geo: threeColours(bakeable(m.geometry, new THREE.Matrix4().multiplyMatrices(lift, m.matrixWorld))), bone: bb.length, inked: true })
    bb.push(b)
    return b
  }
  for (let i = 0; i < SLOTS; i++) {
    const s = new THREE.Group()
    boxes.add(s)
    slots.push(s)
    its.push(Object.fromEntries(MANY.map((k) => [k, boxPart(k, s)])) as Record<BoxKind, THREE.Group>)
  }
  const lone = Object.fromEntries(ONE.map((k) => [k, Array.from({ length: LONE }, () => boxPart(k, slots[0]))])) as Record<BoxKind, THREE.Group[]>
  const b = rigidFigure(boxes, bp, paint, bb, 0.005)
  b.mesh.castShadow = b.mesh.receiveShadow = true
  for (const m of [b.mesh, b.ink]) if (m) { m.raycast = NO_RAY; m.frustumCulled = false }
  if (b.ink) b.ink.material = roadInk(0.005)
  for (const q of bb) { q.position.y = 0; q.scale.setScalar(0) }
  const cargo: Cargo = {
    root: boxes, slots,
    show: (i, kind) => {
      let as = kind
      for (const k of ONE) {
        for (const g of lone[k]) if (g.parent === slots[i]) g.scale.setScalar(0)
        if (k !== kind) continue
        const g = lone[k].find((x) => x.scale.x === 0)
        if (g) { slots[i].add(g); g.scale.setScalar(1) } else as = 'carton'
      }
      for (const k of MANY) its[i][k].scale.setScalar(k === as ? 1 : 0)
    },
  }
  made = { from: scene, truck, cargo }
  return made
}
