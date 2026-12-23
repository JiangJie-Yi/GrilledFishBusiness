// The menu's pictures of its dishes (item 1861, the owner's 「料理圖要符合實際，且須美化(真得要有料理圖)」): each dish set on its plate by the game's own
// parts, as it's set before a customer (the food's model grilled by its own shader, laid out off its stick, on the plate its plan gives it with
// what goes beside it; the stove's and the board's as they're served; the bowls full), lit as a cook book lights them, and drawn off the page.
// Opened by scripts/dish-shots.mjs, which puts what `__studio.shoot` gives it together as public/food/dishes.webp and dabs.webp. Not in the build.
import '@/scene/render/flatGate'
import '@/scene/render/ktx2'
import { Suspense, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DISHES } from '@/data/menu'
import { KITCHEN_DISHES } from '@/data/kitchenDishes'
import { RICE_SIDE } from '@/data/sides'
import { SEASONINGS, type Seasoning } from '@/data/recipes'
import { PAIRING, PAIRING_DEFAULT } from '@/game/kitchen/taste'
import { GARNISHES, LEAF_AT, type GarnishAt } from '@/game/service/garnish'
import { platePlan, plateSpotFor, servedBoost, type PlateKind } from '@/game/service/plateSize'
import { normalizeRenderer } from '@/scene/render/materialNormalize'
import { Dish, toToon } from '@/scene/props/Dish'
import { Plate } from '@/shops/grill/guestbar/plates'
import { plateFloor } from '@/shops/grill/guestbar/service'
import { useStoveFood } from '@/shops/grill/kitchen/stoveFood'
import { DISH_LOOK } from '@/shops/grill/kitchen/Stove'
import { riceFace, soupFace, useSideProps } from '@/shops/grill/kitchen/SideBowls'
import { addCharring, crumpleFoil, EYE_LOOKS, inkOneLine, isFoil, newBites, seeded, biteOutline, warmCharring, type Looks } from '@/shops/grill/roasting/pieceLook'
import { foodGeometry } from '@/shops/grill/roasting/foodLook'
import { clearLay, laidPositions, planLay, stepLay } from '@/shops/grill/roasting/plateLay'
import { fitRod } from '@/shops/grill/roasting/rod'
import { FATTY } from '@/shops/grill/roasting/tuning'
import type { Piece } from '@/shops/grill/roasting/piece'

const DISH = DISHES[0], ROAST = DISH.roast!
/** a picture's size in the sheet, how many times bigger it's drawn, and a seasoning's layer's: half */
const W = 192, H = 144, BIG = 4
/** the bar's metres to a unit of the food's model; how much bigger the bar's drawn than that (bar.ts's GRILL_SCALE): the ink's as wide on it */
const MODEL = 0.5, WORLD = 3
/** how far it's grilled (of its time: just past done, as the cooks take it off), and how much of each seasoning's on it: two good dabs */
const DONE = 1.3, LEAD = 0.08
const DABBED: Record<Seasoning, number> = { salt: 0.8, soy: 0.85, milk: 0.7, peanut: 0.95, miso: 0.95, wasabi: 0.95, shichimi: 0.95, yuzu: 0.95, lemon: 1 }
const UNIFORM: Record<Seasoning, keyof Looks> = { salt: 'uSalt', soy: 'uSoy', milk: 'uMilk', peanut: 'uPeanut', miso: 'uMiso', wasabi: 'uGreen', shichimi: 'uRed', yuzu: 'uGreen', lemon: 'uLemon' }
/** a plate turned a little from its customer: its tail end away, as a cook book has a fish */
const TURN = 0.5, LIFT = 0.86
const ALONG = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), ACROSS = new THREE.Vector3(0, 0, 1)

/** what there's a picture of: everything off the grill, off the stove, the fryer and the board, the bowls, the sake, the sets */
const GRILLED = DISH.items.map((x) => x.id).filter((id) => id in ROAST.times)
const ALL = [...GRILLED, ...KITCHEN_DISHES.map((d) => d.id), RICE_SIDE.id, 'MisoSoup', 'Sake', ...DISH.bases.map((b) => b.id)]

type Kit = { nodes: Map<string, THREE.Object3D>; table: THREE.Group; plates: Record<PlateKind, THREE.Object3D[]>; garnish: THREE.Object3D; stove: ReturnType<typeof useStoveFood>; bowls: ReturnType<typeof useSideProps>
  gl: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; floor: THREE.Object3D }

/** a portion made the one Roasting makes of it (its scan and bindMaterials): its own copies of its materials, browned by its own looks */
function pieceOf(id: string, node: THREE.Object3D): Piece {
  const looks: Looks = { uChar: { value: 0 }, uSear: { value: 1 }, uSalt: { value: 0 }, uSoy: { value: 0 }, uMilk: { value: 0 }, uPeanut: { value: 0 }, uMiso: { value: 0 },
    uGreen: { value: 0 }, uRed: { value: 0 }, uLemon: { value: 0 }, uCookA: { value: DONE + LEAD }, uCookB: { value: DONE - LEAD }, uOil: { value: FATTY.test(id) ? 1 : 0.4 }, uSide: { value: new THREE.Vector3(0, 0, -1) } }
  const home = node.userData.home as { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }
  const p = { key: id, id, copy: 0, loose: ROAST.loose.includes(id), node, homeP: home.p.clone(), homeQ: home.q.clone(), homeQ0: home.q.clone(), mats: [], looks, bites: newBites(), sticks: [], food: [], puffs: [] } as unknown as Piece
  const meshes: THREE.Mesh[] = [], rand = seeded(id)
  node.traverse((o) => { if (o instanceof THREE.Mesh && !o.name.endsWith('_outline') && !o.userData.oneInk) meshes.push(o) })
  for (const m of meshes) {
    const mat = (m.material as THREE.MeshToonMaterial).clone(), foil = isFoil(mat), eye = /^Fish(Eye|Pupil)/.test(mat.name), stick = mat.name.startsWith('BambooSkewer')
    const show = foil ? (mat.name.startsWith('Wrapper') ? 'open' as const : 'closed' as const) : undefined
    if (foil) { crumpleFoil(m, rand); addCharring(mat, EYE_LOOKS, newBites()); mat.color.setRGB(0.42, 0.45, 0.5) } else {
      const bites = stick ? newBites() : p.bites
      addCharring(mat, eye ? EYE_LOOKS : looks, bites)
      for (const c of m.children) if (c instanceof THREE.Mesh && c.name.endsWith('_outline')) biteOutline(c, bites)
    }
    m.material = mat
    p.mats.push({ mat, mesh: m, base: mat.color.clone(), emissive: mat.emissive.clone(), foil, show, eye })
    if (stick) fitRod(p, m)
    else p.food.push(m)
    // (off its stick, out of its foil: opened, the sheet lies round its foot; the rice cake swollen)
    if (stick || show === 'closed') m.visible = false
    if (m.morphTargetInfluences?.length) { p.puffs.push(m); m.morphTargetInfluences[0] = 1 }
  }
  inkOneLine(p)
  return p
}

const INV = new THREE.Matrix4(), REL = new THREE.Matrix4(), V = new THREE.Vector3(), BOX = new THREE.Box3()
/** every point of a piece's food as it's turned and sized (its laid-out copy's, once it's planned), about its own origin */
function each(p: Piece, q: THREE.Quaternion, k: THREE.Vector3, tell: (v: THREE.Vector3) => void, foil = false) {
  p.node.updateWorldMatrix(true, true)
  INV.copy(p.node.matrixWorld).invert()
  for (const m of p.food) {
    if (!m.visible || (!foil && isFoil(m.material as THREE.Material))) continue
    const pos = m.geometry.attributes.position as THREE.BufferAttribute, laid = laidPositions(p, m)
    REL.multiplyMatrices(INV, m.matrixWorld)
    for (let i = 0; i < pos.count; i++) tell((laid ? V.fromArray(laid, 3 * i) : m.getVertexPosition(i, V)).applyMatrix4(REL).multiply(k).applyQuaternion(q))
  }
}
/** a portion set on its plate among what else is on it (Roasting's servedFit and serveTo) */
function setDown(p: Piece, orders: readonly string[], floor: number) {
  const home = (p.node.userData.home as { s: THREE.Vector3 }).s, ONE = new THREE.Vector3(1, 1, 1), none = new THREE.Quaternion()
  // (as it came off the fire first: it's been laid out before, the last time it was drawn)
  clearLay(p)
  BOX.makeEmpty()
  each(p, none, ONE, (v) => BOX.expandByPoint(v))
  const size = BOX.getSize(new THREE.Vector3()).multiply(home).multiplyScalar(MODEL).toArray().sort((a, b) => b - a) as [number, number, number]
  const plan = platePlan(orders), fit = servedBoost(p.id, size) * plan.size, k = home.clone().multiplyScalar(MODEL * fit)
  const q = new THREE.Quaternion().setFromRotationMatrix(p.loose ? new THREE.Matrix4().makeBasis(ALONG, UP, ACROSS) : new THREE.Matrix4().makeBasis(ALONG, ACROSS, DOWN))
  const place = plateSpotFor(orders, p.id, 0)
  // (its face up as it lies: that side the one that's seen, a hair the browner)
  p.looks.uSide.value.copy(UP).applyQuaternion(q.clone().invert())
  const mid = place.room ? planLay(p, q, home, ALONG, MODEL * fit, `menu|${p.id}`, place.room) : null
  stepLay(p, true, 1)
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity
  each(p, q, k, (v) => { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); y0 = Math.min(y0, v.y) })
  each(p, q, k, (v) => { y0 = Math.min(y0, v.y) }, true)
  p.node.scale.copy(k)
  p.node.quaternion.copy(q)
  p.node.position.set(place.along + (mid?.[0] ?? 0) - (x0 + x1) / 2, floor + 0.0008 - y0, -place.across + (mid?.[1] ?? 0) - (z0 + z1) / 2)
}

let sour: THREE.MeshToonMaterial | null = null
/** what goes beside it (guestbar/garnish's), on its plate's floor; a yellow lemon only where the dish is served with one (its name says so) */
function beside(kit: Kit, orders: readonly string[], floor: number, lemon: boolean): THREE.Mesh | null {
  const plan = platePlan(orders), bits: THREE.BufferGeometry[] = [], AT = new THREE.Matrix4()
  const src = (name: string) => kit.garnish.getObjectByName(name) as THREE.Mesh
  const put = ([bit, x, z, turn = 0, size = 1, up = 0, over = false]: GarnishAt, x0: number, z0: number) => {
    const g = src(bit).geometry.clone()
    AT.makeRotationY((turn * Math.PI) / 180).multiply(new THREE.Matrix4().makeScale(MODEL * size, MODEL * size, MODEL * size))
    if (over) AT.multiply(new THREE.Matrix4().makeScale(1, -1, -1))
    g.applyMatrix4(AT)
    g.computeBoundingBox()
    bits.push(g.translate(x0 + x / 100, 0.0005 + up / 100 - g.boundingBox!.min.y, z0 + z / 100))
  }
  if (plan.leaf) put(LEAF_AT, plan.leaf.x, plan.leaf.z)
  if (plan.garnish) {
    const { set, x, z } = plan.garnish, full = GARNISHES[set].full as readonly GarnishAt[]
    let had = false
    for (const at of full) {
      // (served with lemon, in the sudachi's place where it has one)
      if (at[0] === 'Lemon' || (lemon && at[0] === 'Sudachi')) { if (lemon && !had) { had = true; put(['Lemon', at[1] - 0.3, at[2] + 0.5, at[3], 1.3, at[5]], x, z) } } else put(at, x, z)
    }
    if (lemon && !had) put(['Lemon', 0.4, 1.5, 24, 1.3], x, z)
  }
  if (!bits.length) return null
  const g = mergeGeometries(bits)!
  for (const b of bits) b.dispose()
  foodGeometry(g)
  if (!sour) {
    sour = toToon(src('Leaf').material as THREE.MeshStandardMaterial)
    addCharring(sour, { ...EYE_LOOKS, uCookA: { value: 0.6 }, uCookB: { value: 0.6 }, uOil: { value: 0.7 } }, newBites())
  }
  const m = new THREE.Mesh(g, sour)
  m.position.y = floor
  m.name = 'beside'
  return m
}

const PIECES = new Map<string, Piece>(), SHADES = new WeakSet<THREE.Object3D>()
/** a dish set out on the table, nothing else on it: its pieces, for their seasoning, and its garnish with and without lemon */
function layOut(kit: Kit, id: string, nth: number): { pieces: Piece[]; garnish: (THREE.Mesh | null)[] } {
  const { table } = kit
  for (const c of [...table.children]) if (c !== kit.floor) table.remove(c)
  const set = DISH.bases.find((b) => b.id === id)
  const food = GRILLED.includes(id) ? [id] : set ? Object.keys(set.includes ?? {}).filter((x) => x in ROAST.times) : []
  const show = (o: THREE.Object3D, x = 0, z = 0, size = 1, turn = 0) => { o.visible = true; o.position.set(x, 0, z); o.rotation.set(0, turn, 0); o.scale.setScalar(size); table.add(o) }
  if (food.length) {
    const plan = platePlan(food), floor = plateFloor(plan.kind)
    show(kit.plates[plan.kind][nth % kit.plates[plan.kind].length])
    const pieces = food.map((f) => {
      const p = PIECES.get(f) ?? pieceOf(f, kit.nodes.get(f)!)
      PIECES.set(f, p)
      table.add(p.node)
      p.node.visible = true
      setDown(p, food, floor)
      return p
    })
    const garnish = [false, true].map((lemon) => beside(kit, food, floor, lemon))
    for (const g of garnish) if (g) table.add(g)
    if (set) show(kit.bowls.wan, 0.155, 0.185)
    return { pieces, garnish }
  }
  if (id === 'MisoSoup') show(kit.bowls.wan)
  else if (id === RICE_SIDE.id) show(kit.bowls.chawan)
  else if (id === 'Sake') show(kit.nodes.get('Sake')!, 0, 0, MODEL)
  else show(new THREE.Mesh(kit.stove.shape(DISH_LOOK[id]), kit.stove.mat), 0, 0, 0.75)
  table.traverse((o) => { o.castShadow = o !== kit.floor && !o.name.endsWith('_outline') })
  return { pieces: [], garnish: [] }
}

/** the camera brought to where all of it fills the picture, a little room round it */
function frame(kit: Kit) {
  const { camera, table } = kit, pts: THREE.Vector3[] = []
  table.updateWorldMatrix(true, true)
  table.traverseVisible((o) => {
    const m = o as THREE.Mesh, pos = m.isMesh && o !== kit.floor && !o.name.endsWith('_outline') ? (m.geometry.attributes.position as THREE.BufferAttribute) : null
    if (pos) for (let i = 0; i < pos.count; i += pos.count > 4000 ? 3 : 1) pts.push(m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld))
  })
  // (and its shade, as far as it's to be seen)
  for (let a = 0; a < 24; a++) pts.push(new THREE.Vector3(Math.cos((a * Math.PI) / 12) * 0.47, Math.sin((a * Math.PI) / 12) * 0.47, 0).applyMatrix4(kit.floor.matrixWorld))
  const look = new THREE.Vector3(), way = new THREE.Vector3(0, Math.sin(LIFT), Math.cos(LIFT)), right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(way, right)
  let far = 4
  for (let n = 0; n < 6; n++) {
    camera.position.copy(look).addScaledVector(way, far)
    camera.lookAt(look)
    camera.updateMatrixWorld()
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9
    for (const p of pts) { V.copy(p).project(camera); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y) }
    const tall = Math.tan((camera.fov * Math.PI) / 360) * far
    look.addScaledVector(right, ((x0 + x1) / 2) * tall * camera.aspect).addScaledVector(up, ((y0 + y1) / 2 - 0.015) * tall)
    far *= Math.max((x1 - x0) / 1.9, (y1 - y0) / 1.86)
  }
  camera.position.copy(look).addScaledVector(way, far)
  camera.lookAt(look)
}

/** what's drawn, `by` times smaller, each point its colour as much as it covers (premultiplied), 0..1 */
function take(kit: Kit, by: number): Float32Array {
  const { gl, scene, camera } = kit, w = W * BIG, h = H * BIG, ctx = gl.getContext(), all = new Uint8Array(w * h * 4)
  gl.render(scene, camera)
  ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, all)
  const sw = w / by, sh = h / by, out = new Float32Array(sw * sh * 4), one = 1 / (255 * by * by)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (((sh - 1 - ((y / by) | 0)) * sw + ((x / by) | 0)) * 4) | 0, i = (y * w + x) * 4
    for (let c = 0; c < 4; c++) out[o + c] += all[i + c] * one
  }
  return out
}
/** what has to be laid over `was` to have `now`: as little of it as will do, nothing where they're as good as the same */
function over(was: Float32Array, now: Float32Array): Float32Array {
  const out = new Float32Array(was.length)
  for (let i = 0; i < was.length; i += 4) {
    let a = Math.max(0, was[i + 3] < 0.999 ? (now[i + 3] - was[i + 3]) / (1 - was[i + 3]) : 0), most = 0
    for (let c = 0; c < 3; c++) {
      const b = was[i + c], n = now[i + c], d = n - b
      most = Math.max(most, Math.abs(d))
      a = Math.max(a, d < 0 ? 1 - n / b : d > 0 ? d / Math.max(1e-3, 1 - b) : 0)
    }
    if (most < 0.02) continue
    a = Math.min(1, a)
    for (let c = 0; c < 3; c++) out[i + c] = Math.min(a, Math.max(0, now[i + c] - was[i + c] * (1 - a)))
    out[i + 3] = a
  }
  return out
}
/** a picture as bytes, its colours whole again (not by how much they cover), in base 64 */
function bytes(f: Float32Array): string {
  const b = new Uint8Array(f.length)
  for (let i = 0; i < f.length; i += 4) { const a = f[i + 3]; for (let c = 0; c < 3; c++) b[i + c] = a > 0.002 ? Math.min(255, Math.round((f[i + c] / a) * 255)) : 0; b[i + 3] = Math.round(a * 255) }
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s)
}

export type Shot = { id: string; base: string; dabs: Partial<Record<Seasoning, string>> }
/** one dish: its picture, and each seasoning's layer over it (`of`: those only; the lemon's as big as the picture, the others half) */
function shootOne(kit: Kit, id: string, of: readonly Seasoning[] = SEASONINGS): Shot {
  const { pieces, garnish } = layOut(kit, id, ALL.indexOf(id)), dabs: Shot['dabs'] = {}
  kit.table.traverse((o) => { o.castShadow = o !== kit.floor && !o.name.endsWith('_outline'); o.receiveShadow = true })
  if (garnish[1]) garnish[1].visible = false
  // (the shade of what stands on the table, its plate, its bowl from its foot, a little toward the front right, away from the light)
  kit.table.updateWorldMatrix(true, true)
  INV.copy(kit.table.matrixWorld).invert()
  const set = kit.table.children.includes(kit.bowls.wan) && pieces.length > 0
  const under = (floor: THREE.Object3D, k: number, of: (c: THREE.Object3D) => boolean) => {
    const foot = new THREE.Box3()
    for (const c of kit.table.children) if (!SHADES.has(c) && of(c)) c.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.computeBoundingBox(); foot.union(BOX.copy(m.geometry.boundingBox!).applyMatrix4(REL.multiplyMatrices(INV, m.matrixWorld))) } })
    const size = foot.getSize(V)
    floor.scale.set(size.x * k, size.z * k, 1)
    floor.position.set((foot.min.x + foot.max.x) / 2 + 0.004, 0.0004, (foot.min.z + foot.max.z) / 2 + 0.005)
  }
  SHADES.add(kit.floor)
  under(kit.floor, id === 'MisoSoup' || id === RICE_SIDE.id || id === 'EggDropSoup' ? 0.98 : 1.16, (c) => (id === 'Sake' || !c.userData.itemId) && !(set && c === kit.bowls.wan))
  if (set) {
    const more = kit.floor.clone()
    SHADES.add(more)
    under(more, 0.98, (c) => c === kit.bowls.wan)
    kit.table.add(more)
  }
  frame(kit)
  const base = take(kit, BIG)
  if (GRILLED.includes(id)) {
    const half = take(kit, BIG * 2)
    for (const k of of) {
      const u = pieces[0].looks[UNIFORM[k]] as { value: number }
      u.value = DABBED[k]
      if (k === 'lemon') { if (garnish[0]) garnish[0].visible = false; if (garnish[1]) garnish[1].visible = true }
      // (the lemon's wedge as fine as the dish itself, a thing on its plate; the rest half that)
      dabs[k] = bytes(k === 'lemon' ? over(base, take(kit, BIG)) : over(half, take(kit, BIG * 2)))
      u.value = 0
      if (garnish[0]) garnish[0].visible = true
      if (garnish[1]) garnish[1].visible = false
    }
  }
  return { id, base: bytes(base), dabs }
}

/** the shade under a plate: darkest at its foot, gone a little way out */
function softShadow() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!, d = g.createRadialGradient(64, 64, 30, 64, 64, 64)
  for (const [at, a] of [[0, 0.55], [0.55, 0.46], [0.74, 0.2], [0.88, 0.05], [1, 0]]) d.addColorStop(at, `rgb(52 32 20 / ${a})`)
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function Stage() {
  const get = useThree((s) => s.get), stove = useStoveFood(), bowls = useSideProps()
  const { scene: garnish } = useGLTF(import.meta.env.BASE_URL + 'models/garnish.glb') as unknown as { scene: THREE.Group }
  const { scene: model } = useGLTF(DISH.model) as unknown as { scene: THREE.Group }
  const wares = useRef<THREE.Group>(null), table = useRef<THREE.Group>(null), floor = useRef<THREE.Mesh>(null), grill = useRef<THREE.Group>(null), done = useRef(0)
  const quantities = useMemo(() => Object.fromEntries(DISH.items.map((x) => [x.id, 1])), [])
  const soft = useMemo(softShadow, [])
  useFrame(() => {
    if (done.current > 1 || !warmCharring(model.children[0], (id) => id in ROAST.times, (id) => !!ROAST.drinks?.includes(id))) return
    // (a frame more, for Dish's own first)
    if (done.current++ < 1) return
    const s = get(), nodes = new Map<string, THREE.Object3D>()
    for (const o of [...model.children[0].children]) { const id = o.userData.itemId as string | undefined; if (id && !nodes.has(id)) nodes.set(id, o) }
    for (const o of nodes.values()) o.removeFromParent()
    grill.current!.removeFromParent()
    const plates = {} as Kit['plates']
    for (const kind of ['long', 'round', 'mame', 'wide'] as const) plates[kind] = wares.current!.children.filter((c) => c.name === kind)
    wares.current!.removeFromParent()
    const ricey = bowls.rice, soupy = bowls.soup
    ricey.position.y = riceFace(1, ricey.scale)
    soupy.position.y = soupFace(0.95, soupy.scale)
    const kit: Kit = { nodes, table: table.current!, plates, garnish, stove, bowls, gl: s.gl, scene: s.scene, camera: s.camera as THREE.PerspectiveCamera, floor: floor.current! }
    s.setFrameloop('never')
    Object.assign(window, { __studio: { ids: ALL, w: W, h: H, kit, THREE,
      // (which seasonings suit which: PAIRING's, best first)
      suits: Object.fromEntries(GRILLED.map((id) => [id, SEASONINGS.map((k) => [k, PAIRING[k][id] ?? PAIRING_DEFAULT[k]]).sort((a, b) => (b[1] as number) - (a[1] as number))])),
      shoot: (id: string, of?: Seasoning[]) => shootOne(kit, id, of) } })
  })
  return (
    <>
      <hemisphereLight args={['#fff6ea', '#c9a98a', 1.55]} />
      {/* (the window's light behind it on the left, low enough to shine off what's glazed; the room's own from the front right) */}
      <directionalLight position={[-1.7, 4, -1.9]} color="#fff0d8" intensity={2.6} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={0.004}
        shadow-camera-left={-1.1} shadow-camera-right={1.1} shadow-camera-top={1.1} shadow-camera-bottom={-1.1} shadow-camera-near={2} shadow-camera-far={7} />
      <directionalLight position={[2.4, 2.6, 2.6]} color="#fff8f0" intensity={0.9} />
      <group ref={table} scale={WORLD} rotation-y={TURN}>
        <mesh ref={floor} rotation-x={-Math.PI / 2}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={soft} transparent depthWrite={false} /></mesh>
      </group>
      <group ref={wares} visible={false}>
        {(['long', 'round', 'mame', 'wide'] as const).flatMap((kind) => [0, 1, 2, 3].map((d) => <group key={kind + d} name={kind}><Plate kind={kind} design={d} /></group>))}
      </group>
      <group ref={grill}><Dish url={DISH.model} itemIds={DISH.items.map((x) => x.id)} quantities={quantities} layout={DISH.layout} instant /></group>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <Canvas dpr={1} shadows="soft" camera={{ fov: 16, near: 0.2, far: 30, position: [0, 3, 3] }} style={{ width: W * BIG, height: H * BIG }}
    gl={({ canvas }) => { const r = new THREE.WebGLRenderer({ canvas: canvas as HTMLCanvasElement, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NoToneMapping; r.setClearColor(0, 0); normalizeRenderer(r); return r }}>
    <Suspense fallback={null}><Stage /></Suspense>
  </Canvas>,
)
