/**
 * The rice and the miso soup as they're served (items 205, 206, the owner's, 2026-11-16: 「我看客人都沒叫白飯跟味噌湯」「打飯的動畫？我要看
 * 到好的動畫品質」): the bowls, the paddle and the ladle (blender/sidebowls.py), how they and the hands go through each beat of filling a
 * bowl (game/sides' RICE_BEATS, SOUP_BEATS), and the bowls at the customers' places, eaten down. GuestBar3D walks the one filling them and
 * the one carrying them out, and poses these from what's here; all in the bar's frame.
 */
import { memo, useMemo, useRef, useLayoutEffect } from 'react'
import { useCarriedFrame } from '@/shops/grill/guestbar/carried'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { pileBatch } from '@/scene/render/StaticBatch'
import { beatAt, fillAt, RICE_BEATS, SOUP_BEATS } from '@/game/kitchen/sides'
import { BOWL_LIFT } from '@/scene/people/bowlLift'
import { LEFT } from '@/game/guests/meal'
import { useStoveFood } from '@/shops/grill/kitchen/stoveFood'

export const SIDEBOWLS_URL = import.meta.env.BASE_URL + 'models/sideBowls.glb'
useGLTF.preload(SIDEBOWLS_URL)

const UP = new THREE.Vector3(0, 1, 0)
/** the paddle and the ladle drawn larger than life, to read beside the cooker and the pot (each drawn larger itself: the cooker half again
 * its size, the owner's) and in the staff's big hands; the paddle's blade's middle, out along it from the grip (blender/sidebowls.py), and
 * the ladle's cup from its grip (in its own frame), at that size */
export const PADDLE_SCALE = 1.8, LADLE_SCALE = 1.6
const BLADE = 0.058 * PADDLE_SCALE
export const LADLE_CUP: Readonly<THREE.Vector3> = new THREE.Vector3(-0.185, -0.106, 0)
const CUP = new THREE.Vector3().copy(LADLE_CUP).multiplyScalar(LADLE_SCALE)
/** the ladle's handle as made (blender/sidebowls.py's OtamaHandle: from its cup's rim up and out to the grip), in the ladle's own frame
 * with its cup's bottom's middle at the origin (x out along the handle, y up), at the size it's drawn; the cup's radius and height; half
 * the handle's thickness; how steeply the line from its cup to its grip rises as made (rad) (item 253: where it lies on the pot's rim is
 * found along it) */
const HANDLE = ([[0.028, 0.02], [0.06, 0.06], [0.17, 0.11], [0.185, 0.106]] as const).map(([x, y]) => [x * LADLE_SCALE, y * LADLE_SCALE] as const)
const CUP_R = 0.028 * LADLE_SCALE, CUP_H = 0.022 * LADLE_SCALE, HANDLE_T = 0.003 * LADLE_SCALE
const HANDLE_LIFT = Math.atan2(0.106, 0.185)
/** (item 2044, what was left of the owner's 「手臂還是會伸長」) how far round from the pot's open half's middle, away from the one filling, the ladle's cup is, dipped and at rest (rad):
 * against the near side its handle had no way out but up, its grip over their head and before their eyes; from there it runs out low over the near rim, to where a short arm has it */
const LADLE_FAR = 0.87
/** how high over the pot's rim the ladle's cup goes in and out */
const OVER_RIM = 0.016
/** (item 2044) the soup stirred: how far to either side of the pot's middle the hands are, the right one's on the dipper over its near rim, the left on the rim */
export const STIR_SIDE = 0.1
/** the paddle as made (blender/sidebowls.py): grip to its blade's tip, at the size it's drawn */
const PADDLE_LEN = 0.094 * PADDLE_SCALE
/** how much of its length it's drawn up along itself to come clear of the cooker's holder (item 618: blender/denkinabe.py's pocket has its
 * lower 0.49 down in it) */
const PADDLE_OUT = 0.55 * PADDLE_LEN
/** (item 660) a scoop's sweep up out of the pot and over to the bowl, from and to (of the scoop, 0..1): the cut under the rice before it,
 * the tipping into the bowl after */
const SWEEP_FROM = 0.32, SWEEP_TO = 0.74

/** the props' own copies of their materials, once: the room's toon light, the steel too; the ladle's cup open, drawn both sides */
const dressed = new Map<THREE.Material, THREE.Material>()
/** (item 374) the bowls' materials as the seats' instanced bowls draw them: a copy of each of their own, the same program. Shared with the
 * bowls drawn one at a time (in hands, at the counter, on the trays), three switched each material's program between the two every frame
 * (instanced and not), its parameters worked out afresh each time, some 125 draws a second */
const instancedCopies = new Map<THREE.Material, THREE.Material>()
const forInstances = (m: THREE.Material) => {
  let c = instancedCopies.get(m)
  if (!c) { c = m.clone(); c.name = m.name; instancedCopies.set(m, c) }
  return c
}
function dress(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const one = (src: THREE.Material) => {
      let t = dressed.get(src)
      if (!t) {
        const s = src as THREE.MeshStandardMaterial
        // (item 1882: the ladle's steel real metal, the studio in it, as the pot's is: a flat grey, it was hardly told from the pot)
        if (s.metalness > 0.5) {
          const g = new THREE.MeshStandardMaterial({ color: s.color.clone(), map: s.map ?? null, metalness: 0.85, roughness: 0.28, envMapIntensity: 0.9, side: THREE.DoubleSide })
          reflectStudio(g)
          t = g
        }
        // (the ladle's cup open: drawn from either side)
        else t = new THREE.MeshToonMaterial({ color: s.color.clone(), map: s.map ?? null, side: s.name === 'OtamaSteel' ? THREE.DoubleSide : THREE.FrontSide })
        t.name = s.name
        dressed.set(src, t)
      }
      return t
    }
    m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material)
    m.castShadow = false
    m.receiveShadow = true
  })
}

export type SideProps = {
  chawan: THREE.Group; rice: THREE.Object3D; wan: THREE.Group; soup: THREE.Object3D
  shamoji: THREE.Group; lump: THREE.Object3D; otama: THREE.Group; ladleSoup: THREE.Object3D; stream: THREE.Mesh
  /** the soaking pot in the sink's basin (item 600): the cleared chopsticks and renge stood in it till they go in the washer */
  soakPot: THREE.Group
}
/** one set of the props for the one filling bowls and carrying them out: a rice bowl and its rice, a soup bowl and its soup, the paddle and
 * its lump of rice, the ladle and the soup in it, the soup's stream as it's poured; each a group at its origin, inked, made ready to draw */
export function useSideProps(): SideProps {
  useStudio()
  const gltf = useGLTF(SIDEBOWLS_URL) as unknown as { scene: THREE.Group }
  const food = useStoveFood()
  return useMemo(() => {
    const part = (name: string) => {
      const o = gltf.scene.getObjectByName(name)!.clone(true)
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      dress(o)
      return o
    }
    const group = (...os: THREE.Object3D[]) => { const g = new THREE.Group(); for (const o of os) g.add(o); return g }
    // (what's in them: the food's own (item 1824), its ink in it)
    const rice = food.mesh('ChawanRice'), soup = food.mesh('WanSoup'), lump = food.mesh('ShamojiRice'), ladleSoup = food.mesh('OtamaSoup')
    const chawan = group(part('ChawanBody'), rice), wan = group(part('WanBody'), soup)
    // (the lump on the blade's middle, a hair over its face)
    lump.position.set(0, 0.003, 0.058)
    const shamoji = group(part('Shamoji'), lump), otama = group(part('Otama'), ladleSoup)
    shamoji.scale.setScalar(PADDLE_SCALE)
    otama.scale.setScalar(LADLE_SCALE)
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0025, 1, 6, 1, true).translate(0, -0.5, 0),
      new THREE.MeshToonMaterial({ color: '#a8713a' }))
    const soakPot = group(part('SoakPot'))
    for (const g of [chawan, wan, shamoji, otama, soakPot]) {
      inkModel(g, () => false, { width: 0.0012, weld: true })
      g.visible = false
      warmLater(g)
    }
    stream.visible = false
    warmLater(stream)
    return { chawan, rice, wan, soup, shamoji, lump, otama, ladleSoup, stream, soakPot }
  }, [gltf, food])
}
/** (item 1882) a part of the bowls' model on its own, at its origin, in the room's light */
function partOf(scene: THREE.Object3D, name: string) {
  const o = scene.getObjectByName(name)!.clone(true)
  o.position.set(0, 0, 0)
  o.rotation.set(0, 0, 0)
  dress(o)
  return o
}
/** (item 1882) the player's own soup bowl: its foot at the origin, the soup in it (fillSoup), its ink line round it */
export function useSoupWan() {
  const gltf = useGLTF(SIDEBOWLS_URL) as unknown as { scene: THREE.Group }
  const food = useStoveFood()
  return useMemo(() => {
    const root = new THREE.Group(), soup = food.mesh('WanSoup')
    root.add(partOf(gltf.scene, 'WanBody'), soup)
    inkModel(root, () => false, { width: 0.0012, weld: true })
    return { root, soup }
  }, [gltf, food])
}
/** how much each of a stack of them stands over the one under it */
const WAN_NEST = 0.0205
/** (item 1882) the clean ones by the pot: `most` of them turned over on one another on a little cedar board, `show(n)` of them there; the bowls one draw, their line another */
export function useSoupStack(most: number) {
  const gltf = useGLTF(SIDEBOWLS_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    const root = new THREE.Group()
    const board = new THREE.Group()
    board.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.057, 0.009, 16).translate(0, 0.0055, 0), new THREE.MeshToonMaterial({ color: '#b98d5c' })))
    const items = Array.from({ length: most }, (_, i) => {
      const g = new THREE.Group(), body = partOf(gltf.scene, 'WanBody')
      g.add(body)
      g.rotation.set(Math.PI, i * 0.9, 0)
      g.position.y = 0.0105 + 0.0525 + i * WAN_NEST
      root.add(g)
      return g
    })
    root.add(board)
    // (each bowl's own parts, told before its line's put on it)
    const parts = items.map((g) => { const l: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) l.push(o as THREE.Mesh) }); return l })
    inkModel(root, () => false, { width: 0.0012, weld: true })
    const batch = pileBatch(root, parts)
    for (const g of items) g.removeFromParent()
    return { root, show: (n: number) => { for (let i = 0; i < most; i++) batch.show(i, i < n) } }
  }, [gltf, most])
}
/** the paddle alone, as the hands' is drawn (the same materials, the same line round it), its grip at its origin, its blade out along its +z:
 * the one standing in the rice cooker's holder (item 618: Decor's DenkiNabe draws it there, at the hands' size; GuestBar3D's, in the hands,
 * is shown only while it's out of the holder) */
export function usePaddleModel() {
  const gltf = useGLTF(SIDEBOWLS_URL) as unknown as { scene: THREE.Group }
  return useMemo(() => {
    const o = gltf.scene.getObjectByName('Shamoji')!.clone(true)
    o.position.set(0, 0, 0)
    o.rotation.set(0, 0, 0)
    dress(o)
    const g = new THREE.Group()
    g.add(o)
    inkModel(g, () => false, { width: 0.0012, weld: true })
    return g
  }, [gltf])
}

/** the places a filling's poses are worked from (the bar's frame): the rice cooker's mouth, or the soup pot's rim's middle and its soup's
 * face; which way the one filling faces (level, toward it) and their right; how wide the cooker or the pot is across */
export type FillAt = { top: THREE.Vector3; face: THREE.Vector3; right: THREE.Vector3; r: number; surface?: number
  /** the counter's top it stands on, and where the one filling stands: the bowl's set down on the counter in front of it and filled
   * there, steadied by the left hand (the counters come up to the staff's chins: held up over it, it was at their faces) */
  low: number; stand: THREE.Vector3
  /** (item 2044) how high the floor is there, where the one filling stands */
  ground?: number
  /** where on the counter the bowl's set down to be filled: beside it, on the side away from its neighbour (the cooker's front is up
   * against the counter's edge: no room there) */
  put: THREE.Vector3
  /** the soup pot: which way its open half lies (its lid's pushed half off across it): the ladle dips there and rests there */
  open?: THREE.Vector3
  /** the soup pot: how high its floor is inside (the ladle rests on it, item 253) */
  floor?: number
  /** the soup pot: how far its inside wall is from its middle, the way `dir` points (it's oval, not round: `r` is its narrowest), and how
   * high its rolled rim stands (item 253: the ladle set by the narrowest, or the widest, went through its wall) */
  rimR?: (dir: THREE.Vector3) => number
  rimTop?: number
  /** (the rice cooker) its paddle as it stands in the holder on the cooker's side (item 618: Decor's DenkiNabe's `cooker-paddle`): its grip
   * and how it's turned */
  paddle?: { grip: THREE.Vector3; q: THREE.Quaternion } }
/** where a bowl's carried in front of one walking (GuestBar3D's: their hands out in front at a tray's height), from where they stand */
// (item 2044: over the floor they stand on, not the room's, a step lower: the hands began and ended down by their knees, and went down on the floor for a bowl)
const carryAt = (W: FillAt) => W.stand.clone().addScaledVector(W.face, 0.315).setY(W.stand.y + (W.ground ?? 0) + 0.3)
/** (item 2044) where a bowl's held in the left hand as it's filled, from where they stand (to their left, up off their floor, on toward the counter): up before their chest, clear of the pot and the
 * cooker. It stood on the counter beside them (`put`) with that hand on it: held down to one side by it, their other never got to the ladle, nor the paddle */
export const BOWL_HELD = { left: 0.2, up: 0.53, on: 0.27 }
/** (item 2044) how flat the paddle goes into the rice, its handle back toward them (on for each down: stood up in the cooker, its grip was up at their eyes) */
const PADDLE_FLAT = 1.4
const heldAt = (W: FillAt) => W.stand.clone().addScaledVector(W.right, -BOWL_HELD.left).addScaledVector(W.face, BOWL_HELD.on).setY(W.stand.y + (W.ground ?? 0) + BOWL_HELD.up)
/** and where it is off the hand it's in */
const offHand = (W: FillAt, hand: THREE.Vector3) => hand.clone().addScaledVector(UP, -0.05).addScaledVector(W.right, 0.05)
/** how far under the counter's top the shelf is that the bowls are taken up from */
const SHELF = 0.15
/** a filling's pose at a moment: where each hand's to be, the bowl (shown or not, and how full), the tool's grip and how it's turned, what's
 * on it, the cooker's lid lifted (rice), the soup's stream (from where, to where) */
export type FillPose = { beat: string; left: THREE.Vector3; right: THREE.Vector3; bowl: THREE.Vector3 | null; fill: number
  tool: { grip: THREE.Vector3; q: THREE.Quaternion; held: boolean }; load: number; lid: number; stream: [THREE.Vector3, THREE.Vector3] | null
  /** (rice) the right hand on the cooker's lid's knob just now: GuestBar3D puts it where the knob really is (item 387: from the first of the
   * lid's beat it did, and the hand eased there from by the waist in a line through the cooker's front, 0.2 into it) */
  onKnob?: boolean }

const sm = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/** a point through keyframes ([k, point] in order, eased between) */
function keyed(k: number, keys: [number, THREE.Vector3][], out = new THREE.Vector3()) {
  if (k <= keys[0][0]) return out.copy(keys[0][1])
  for (let i = 1; i < keys.length; i++) {
    if (k <= keys[i][0]) return out.copy(keys[i - 1][1]).lerp(keys[i][1], sm((k - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])))
  }
  return out.copy(keys[keys.length - 1][1])
}
/** a turn that has a long thing's axis (its +z) along `dir`, its face (its +y) as near `ref` as it goes, then rolled about its axis */
function along(dir: THREE.Vector3, ref: THREE.Vector3, roll: number) {
  const z = dir.clone().normalize()
  const y = ref.clone().addScaledVector(z, -ref.dot(z))
  if (y.lengthSq() < 1e-8) y.set(1, 0, 0)
  y.normalize()
  const x = new THREE.Vector3().crossVectors(y, z)
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
  return q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll))
}

/** where the paddle stands at rest (item 618, the owner's 「打飯的飯勺請跟電鍋做一起」: in the holder clipped to the rice cooker's front right,
 * part of the cooker (Decor's DenkiNabe draws it there, W.paddle); item 253's indigo cup stood on the counter behind the cooker, drawn by
 * itself): the grip a hand takes and how it's turned, its blade's middle, which way it points (grip to tip), its face. With no cooker's to
 * go by, stood on the counter at the cooker's right */
export function paddleRest(W: FillAt) {
  if (W.paddle) {
    const { grip, q } = W.paddle
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q), face = new THREE.Vector3(0, 1, 0).applyQuaternion(q)
    return { grip: grip.clone(), q: q.clone(), blade: grip.clone().addScaledVector(dir, BLADE), dir, face }
  }
  const dir = UP.clone().negate(), face = W.right.clone()
  const grip = W.top.clone().addScaledVector(W.right, W.r + 0.03).setY(W.low + 0.004 + PADDLE_LEN)
  return { grip, q: along(dir, face, 0), blade: grip.clone().addScaledVector(dir, BLADE), dir, face }
}
/** which way the ladle's handle runs as it's held (level): back toward the one filling, a little to their right */
const ladleBack = (W: FillAt) => W.face.clone().negate().addScaledVector(W.right, 0.35).normalize()
/** where the ladle's cup goes in and out of the pot: in its open half, across it from the one filling (LADLE_FAR), its cup clear of the wall and past the lid's edge (item 253) */
function mouthOf(W: FillAt) {
  const open = W.open ?? W.right, far = new THREE.Vector3(-open.z, 0, open.x)
  if (far.dot(W.face) < 0) far.negate()
  const d = open.clone().multiplyScalar(Math.cos(LADLE_FAR)).addScaledVector(far, Math.sin(LADLE_FAR)).normalize()
  return W.top.clone().addScaledVector(d, rimOf(W, d) - CUP_R - 0.012)
}
/** how far the pot's inside wall is from its middle the way `dir` points (its oval's; round, `r`) */
const rimOf = (W: FillAt, dir: THREE.Vector3) => W.rimR?.(dir) ?? W.r
/** how high the ladle's handle is (over its cup's bottom) where it's `D` out from its cup, its handle's line rising `lift`; the lowest of
 * where it crosses there (its end hooks down), or null: none of it reaches out that far */
function handleAt(D: number, lift: number) {
  const phi = lift - HANDLE_LIFT, c = Math.cos(phi), s = Math.sin(phi)
  let lo: number | null = null
  for (let i = 0; i < HANDLE.length - 1; i++) {
    const [ax, ay] = HANDLE[i], [bx, by] = HANDLE[i + 1]
    const x1 = ax * c - ay * s, y1 = ax * s + ay * c, x2 = bx * c - by * s, y2 = bx * s + by * c
    if ((x1 - D) * (x2 - D) > 0 || x1 === x2) continue
    const y = y1 + ((y2 - y1) * (D - x1)) / (x2 - x1)
    lo = lo === null ? y : Math.min(lo, y)
  }
  return lo
}
/** (item 1345) clearLift's scratch points: it's asked several times a frame while a bowl of soup's filled, walking out from the cup 2 mm a
 * step (two new points a step before) */
const CL_AT = new THREE.Vector3(), CL_OFF = new THREE.Vector3()
/** whether `p` is out past the pot's rim (its inside edge, its oval's wherever it's crossed; `back` the way out from its middle) */
function pastRim(W: FillAt, p: THREE.Vector3, back: THREE.Vector3) {
  const d = CL_OFF.copy(p).sub(W.top).setY(0), l = d.length()
  return l > rimOf(W, l > 1e-6 ? d.divideScalar(l) : back) + 0.004
}
/** how steeply the ladle's handle must rise (ladleAt's `lift`) with its cup at `cup` and its handle running out along `back` for it to clear
 * the pot's rim, lying on it; never less than `min` (item 253: dipped in the soup its handle at 0.35 ran through the pot's side) */
function clearLift(W: FillAt, cup: THREE.Vector3, back: THREE.Vector3, min: number) {
  // (how far out along `back` from the cup the rim is, past its inside edge, its oval's wherever it's crossed; the cup out of the pot
  // (pouring): nothing to clear)
  if (pastRim(W, cup, back) || W.open === undefined) return min
  let D = 0
  while (D < 0.5 && !pastRim(W, CL_AT.copy(cup).addScaledVector(back, D), back)) D += 0.002
  // (over its rolled rim, where there is one, not its inside's top)
  const over = (W.rimTop ?? W.top.y + 0.004) + 0.003 + HANDLE_T - cup.y
  for (let lift = min; lift < 1.55; lift += 0.02) {
    const h = handleAt(D, lift)
    if (h === null || h >= over) return lift
  }
  return 1.55
}
/** where the ladle rests (item 253, the owner's 「這個?」: it was set from a height worked out with the lid and the pot's own ladle in the
 * pot's box, and hung in the air over the lid): in the soup on the pot's floor where it's dipped (mouthOf), its handle out over the rim toward the one
 * filling, lying on it, tipped up just so far as that; its grip and how it's turned, where its cup is, which way its handle runs, how steeply */
export function ladleRest(W: FillAt) {
  const back = ladleBack(W)
  // (its cup a little up off the floor: tipped as it lies, its far edge goes down)
  const cup = mouthOf(W).setY((W.floor ?? W.top.y - 0.15) + 0.016)
  const lift = clearLift(W, cup, back, HANDLE_LIFT - 0.3)
  return { ...ladleAt(W, cup, lift, 0, back), cup, lift, back }
}
/** in the ladle's own frame: the way its grip is from its cup's middle; the way its handle runs out over its cup's rim, level */
const TO_GRIP = CUP.clone().negate().normalize(), ALONG = new THREE.Vector3(1, 0, 0)
/** the ladle with its cup's middle at `cup`, its handle rising back toward the one filling (`lift`, rad up from level, along `back`), tipped
 * over its handle's line by `tip` (rad: pouring), or over about its grip (`over` TO_GRIP), which stays where it is then; its grip */
function ladleAt(W: FillAt, cup: THREE.Vector3, lift: number, tip: number, back = ladleBack(W), over = ALONG) {
  // (the model's handle runs from the cup up and along +x to the grip: turned so it runs along `back`)
  const yaw = Math.atan2(-back.z, back.x)
  const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lift - 0.52))
    .multiply(new THREE.Quaternion().setFromAxisAngle(over, tip))
  const grip = cup.clone().sub(CUP.clone().applyQuaternion(q))
  return { grip, q }
}

/** (item 1882) the ladle in the player's hand, as the staff's is held: its cup's middle at `cup`, its handle back toward the front of the counter and as steep as it must be to
 * clear the pot's rim, tipped over by `tip` (rad); `rest` of the way (0..1) turned to how it lies in the pot; `beside` (0..1) as it's over the bowl by the pot: its handle straight to
 * the counter's front then (item 2045: run across toward the pot, and dropping as it was tipped, it went in through the pot's side and the burner's ring). `lip`: where it runs out */
export function heldLadle(W: FillAt, cup: THREE.Vector3, tip: number, rest = 0, beside = 0) {
  const back = ladleBack(W)
  if (beside > 0) back.addScaledVector(W.right, -back.dot(W.right) * beside).normalize()
  let lift = 0.35
  if (rest > 0) { const r = ladleRest(W); back.lerp(r.back, rest).normalize(); lift += (r.lift - lift) * rest }
  const held = ladleAt(W, cup, clearLift(W, cup, back, lift), tip, back, TO_GRIP)
  // (out of its rim where that's lowest)
  const up = UP.clone().applyQuaternion(held.q), down = up.clone().multiplyScalar(up.y).sub(UP)
  const lip = cup.clone().addScaledVector(up, CUP_H / 2).addScaledVector(down.normalize(), CUP_R)
  return { ...held, lip }
}
/** ... and where it's dipped: over the pot's mouth, and down in the soup till it's over its cup (on the floor when there's little) */
export function ladleDip(W: FillAt) {
  const above = mouthOf(W).setY(W.top.y + 0.09)
  return { above, inSoup: above.clone().setY(Math.max((W.floor ?? W.top.y - 0.15) + 0.016, (W.surface ?? W.top.y - 0.04) - CUP_H * 0.9)) }
}

/** a bowl of rice filled at the cooker, at a time `t` through RICE_BEATS (item 206): the lid lifted off by its knob and held back, a bowl
 * taken up from the shelf under the counter into the left hand, the paddle off its hook, two scoops lifted out and tipped into the bowl, the
 * heap patted round, the paddle hung back, the lid down on */
/** (item 1035) how high over the counter's top a bowl's brought up first, straight up from the shelf (from the shelf straight to beside the cooker it went through its side, 23 cm) */
const SHELF_UP = 0.08
/** the left hand with a bowl: down to the shelf under the counter for one, straight up out of it over the counter's top, and back to where it's held */
const bowlFromShelf = (W: FillAt, k: number, restL: THREE.Vector3, shelf: THREE.Vector3, rim: THREE.Vector3) =>
  keyed(k, [[0, restL], [0.32, shelf], [0.5, shelf.clone().setY(W.low + SHELF_UP)], [0.85, rim], [1, rim]])
/** (item 1604: `own`, a customer's own bowl brought back in the server's hands to be filled again (おかわり): held in the left hand as the
 * lid comes off, and set down before the cooker from there: not one taken up from the shelf) */
export function riceFillPose(W: FillAt, t: number, own = false): FillPose {
  const { beat, k, n } = beatAt(RICE_BEATS, t)
  const C = W.top, f = W.face, r = W.right
  const at = (dr: number, df: number, du: number) => C.clone().addScaledVector(r, dr).addScaledVector(f, df).addScaledVector(UP, du)
  const B = heldAt(W)
  const rim = B.clone().addScaledVector(r, -0.05).addScaledVector(UP, 0.05)
  const shelf = carryAt(W).addScaledVector(r, -0.08).setY(W.low - SHELF)
  // (item 2044: the lid had by its edge, before them, not by its knob over the cooker's middle; up as far as they have it, and round its side: GuestBar3D has it where its edge really is)
  const knob = (lid: number) => at(W.r * 0.8 * lid, -W.r * (1 - 0.4 * lid), 0.02 + 0.06 * lid)
  const restL = carryAt(W).addScaledVector(r, -0.08), restR = carryAt(W).addScaledVector(r, 0.1)
  const hang = paddleRest(W)
  const held = { grip: hang.grip.clone(), q: hang.q.clone(), held: false }
  // (its blade's middle drawn up along its own length till it's clear of the holder (its blade was through the holder's side, item 253))
  const outOfHolder = hang.blade.clone().addScaledVector(hang.dir, -PADDLE_OUT)
  let left = restL, right = restR, bowl: THREE.Vector3 | null = B.clone(), lid = 1, load = 0, onKnob = false
  // (the paddle held: its blade's middle at `blade`, pointing along `dir`, its face toward `face`, rolled `roll`)
  const holdQ = (blade: THREE.Vector3, q: THREE.Quaternion) => {
    held.q.copy(q)
    held.grip.copy(blade).addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(q), -BLADE)
    held.held = true
    right = held.grip.clone()
  }
  const hold = (blade: THREE.Vector3, dir: THREE.Vector3, face: THREE.Vector3, roll = 0) => holdQ(blade, along(dir, face, roll))
  // (item 1556: over the bowl, and patting the heap, 1.4 cm higher than before: the rice heaped that much higher (blender/sidebowls.py))
  const inPot = at(0.005, 0.0, -0.025), outPot = at(0.0, -0.02, 0.07), overBowl = B.clone().addScaledVector(UP, 0.114)
  const down = UP.clone().negate().addScaledVector(f, PADDLE_FLAT), level = f.clone().multiplyScalar(0.3).addScaledVector(r, -0.85).addScaledVector(UP, 0.15)
  switch (beat) {
    case 'lid': {
      lid = sm((k - 0.35) / 0.65)
      // (up in front of the counter's edge from by the waist, over the cooker's front and down onto its knob (item 387: straight there, the
      // hand went through the counter's edge and the cooker's front))
      const upFront = restR.clone().setY(W.low + 0.12), overFront = at(0, -W.r - 0.05, 0.14)
      right = keyed(k, [[0, restR], [0.12, upFront], [0.25, overFront], [0.35, knob(0)], [1, knob(1)]])
      onKnob = k >= 0.35
      bowl = own ? offHand(W, restL) : null
      break
    }
    case 'bowl':
      right = at(W.r * 0.7, -W.r - 0.06, 0).setY(W.low + 0.1)
      // (down to the shelf under the counter for one, and up before their chest with it)
      // (item 1604: their own bowl in the left hand already: up from where it's carried to where it's held; not down to the shelf)
      left = own ? keyed(k, [[0, restL], [0.85, rim], [1, rim]]) : bowlFromShelf(W, k, restL, shelf, rim)
      bowl = own || k >= 0.4 ? offHand(W, left) : null
      break
    case 'paddle':
      left = rim
      if (k < 0.5) right = keyed(k, [[0, at(W.r * 0.7, -W.r - 0.06, 0).setY(W.low + 0.1)], [0.5, hang.grip]])
      else {
        // (drawn straight up out of its holder, then over the cooker's mouth, turning to point down into it, its face up, as the scoop
        // begins (item 242: it turned to lie level, and the scoop began pointing down: snapped round in one frame))
        // (turned the shortest way from how it hung to how the scoop begins: the two ways it points eased between, a face crossed the line
        // it points along and it flipped right round)
        const kk = (k - 0.5) / 0.5, e = sm((kk - 0.1) / 0.9)
        holdQ(keyed(kk, [[0, hang.blade], [0.3, outOfHolder], [1, outPot]]), hang.q.clone().slerp(along(down, UP, 0), e))
      }
      break
    case 'scoop': {
      left = rim
      // (down into the rice, the blade turned to cut under it, up out with a lump on it, over to the bowl and tipped off it, with a little
      // shake as it goes; the first scoop then back over the pot, pointing down again, for the second (item 242: it ended over the bowl,
      // lying level, and the second began over the pot pointing down: the paddle jumped across and snapped round 2 rad in one frame))
      // (item 660, the Tester window's: up out of the pot and over to the bowl were two short moves, a stop between them over the pot,
      // the second a seventh of the scoop: the paddle shot across at 12 m/s (a 20 cm leap a frame at x1). Now one sweep, a fifth of it
      // longer and not stopping: up out of the rice, over the rim and across, let down over the bowl (a curve through four points, eased
      // as one move); the tipping after it)
      // (the first's back over the pot for the second a third of it, not a fifth: it swung back at 10 m/s (item 660))
      const back = n === 0 ? 0.7 : 1, u = k / back
      const cut = at(-0.02, -0.015, -0.015)
      let blade: THREE.Vector3
      if (u > 1) blade = overBowl.clone().lerp(outPot, sm((k - back) / (1 - back)))
      else if (u < SWEEP_FROM) blade = keyed(u, [[0, outPot], [0.2, inPot], [SWEEP_FROM, cut]])
      else if (u < SWEEP_TO) {
        const e = sm((u - SWEEP_FROM) / (SWEEP_TO - SWEEP_FROM)), o = 1 - e
        // (straight up out of the rice first (the second point over where it cut), let down onto the bowl last (the third over it))
        const p1 = cut.clone().setY(outPot.y + 0.04), p2 = overBowl.clone().addScaledVector(UP, 0.05)
        blade = cut.clone().multiplyScalar(o * o * o).addScaledVector(p1, 3 * o * o * e).addScaledVector(p2, 3 * o * e * e).addScaledVector(overBowl, e * e * e)
      } else blade = overBowl.clone()
      const dir = u < 0.44 ? down.clone().lerp(level, sm((u - 0.22) / 0.22)) : u <= 1 ? level : level.clone().lerp(down, sm((k - back) / (1 - back)))
      const roll = u < SWEEP_TO || u > 1 ? 0 : 1.95 * Math.sin(Math.PI * Math.min(1, (u - SWEEP_TO) / (1 - SWEEP_TO))) + Math.sin(u * 60) * 0.05 * (u > SWEEP_TO + 0.1 ? 1 : 0)
      hold(blade, dir, UP, roll)
      load = u > 0.3 && u < 0.9 ? 1 - sm((u - 0.8) / 0.08) : 0
      break
    }
    case 'pat': {
      left = rim
      // (eased down from over the bowl into the pats and up again to where it's taken back from (item 242: it jumped to the pats' tilt and
      // back, half a radian each way in a frame))
      const e = sm(k / 0.2) * (1 - sm((k - 0.8) / 0.2))
      const pat = B.clone().addScaledVector(UP, 0.08 + 0.014 * Math.abs(Math.sin(k * Math.PI * 2)))
      const from = B.clone().addScaledVector(UP, k < 0.5 ? 0.114 : 0.104)
      hold(from.lerp(pat, e), level.clone().lerp(level.clone().addScaledVector(UP, -0.5), e), UP, 0)
      break
    }
    case 'paddleBack':
      left = rim
      // (over the holder, stood up as it goes, and down into it)
      if (k < 0.75) {
        const kk = k / 0.75, e = sm(kk / 0.7)
        holdQ(keyed(kk, [[0, B.clone().addScaledVector(UP, 0.104)], [0.7, outOfHolder], [1, hang.blade]]), along(level, UP, 0).slerp(hang.q, e))
      } else right = hang.grip.clone()
      break
    case 'lidOn':
      // (the bowl down as the lid goes on, into their hands to carry)
      left = keyed(k, [[0, rim], [0.45, rim], [1, carryAt(W).addScaledVector(r, -0.03)]])
      bowl = offHand(W, left)
      lid = 1 - sm((k - 0.3) / 0.7)
      right = keyed(k, [[0, hang.grip], [0.3, knob(1)], [1, knob(0)]])
      onKnob = k >= 0.3
      break
  }
  if (beat === 'lid') lid = Math.max(lid, 0)
  return { beat, left, right, bowl, fill: fillAt(RICE_BEATS, 'scoop', t), tool: held, load, lid, stream: null, onKnob }
}

/** a bowl of miso soup filled at the pot, at a time through SOUP_BEATS: a bowl up from the shelf into the left hand, the ladle taken from
 * the pot, two ladlefuls dipped and poured into the bowl (its stream running as it's tipped), the ladle put back */
export function soupFillPose(W: FillAt, t: number): FillPose {
  const { beat, k } = beatAt(SOUP_BEATS, t)
  const Q = W.top, f = W.face, r = W.right
  const B = heldAt(W)
  const rim = B.clone().addScaledVector(r, -0.05).addScaledVector(UP, 0.05)
  const shelf = carryAt(W).addScaledVector(r, -0.08).setY(W.low - SHELF)
  const restL = carryAt(W).addScaledVector(r, -0.08), restR = carryAt(W).addScaledVector(r, 0.1)
  const surf = (W.surface ?? Q.y - 0.04) - Q.y
  const rest = ladleRest(W), BACK = ladleBack(W)
  const tool = { grip: rest.grip.clone(), q: rest.q.clone(), held: false }
  let left = restL, right = restR, bowl: THREE.Vector3 | null = B.clone(), load = 0
  let stream: [THREE.Vector3, THREE.Vector3] | null = null
  // (held: its cup at `cup`, its handle along `back`, rising `lift`, or as steeply as it must to clear the pot's rim (item 253))
  const hold = (cup: THREE.Vector3, lift: number, tip: number, back = BACK) => {
    const p = ladleAt(W, cup, clearLift(W, cup, back, lift), tip, back)
    tool.grip.copy(p.grip); tool.q.copy(p.q); tool.held = true
    right = p.grip.clone()
  }
  // (in and out through the pot's open half, past its lid's edge; dipped till the soup's over its cup (on the floor when there's little):
  // its surface where it is now (item 253: it was the soup's own origin, the pot's floor))
  const mouth = mouthOf(W), above = mouth.clone().setY((W.rimTop ?? Q.y) + OVER_RIM)
  const inSoup = mouth.clone().setY(Math.max((W.floor ?? Q.y - 0.15) + 0.016, Q.y + surf - CUP_H * 0.9)), overBowl = B.clone().addScaledVector(UP, 0.085)
  switch (beat) {
    case 'bowl':
      left = bowlFromShelf(W, k, restL, shelf, rim)
      bowl = k < 0.4 ? null : offHand(W, left)
      break
    case 'ladle':
      left = rim
      if (k < 0.5) right = keyed(k / 0.5, [[0, restR], [1, rest.grip]])
      else {
        // (drawn up out of the soup off the pot's floor, its handle laid back toward the one filling over the rim as it comes (item 2012: straight up as it lay, laid back then, its grip went
        // up to a third over their head: a long arm's work))
        const kk = (k - 0.5) / 0.5, e = sm(kk / 0.8)
        hold(keyed(kk, [[0, rest.cup], [0.8, above]]), rest.lift + (0.35 - rest.lift) * e, 0, rest.back.clone().lerp(BACK, e).normalize())
      }
      break
    case 'dip':
      left = rim
      hold(keyed(k, [[0, above], [0.45, inSoup], [0.7, inSoup], [1, above]]), 0.35, 0)
      load = k > 0.55 ? 1 : 0
      break
    case 'pour': {
      left = rim
      // (over to the bowl, tipped and poured, and up level again back over the pot's mouth, where the next dip or the putting back begins
      // (item 242: it ended over the bowl, tipped, and the next beat began over the pot: the ladle jumped a pot's width in one frame))
      const tip = 1.75 * sm((k - 0.25) / 0.3) * (1 - sm((k - 0.72) / 0.24))
      // (item 2044: over and back round before the pot, over its near rim, its handle swung out to their right as it goes by: straight across, the cup went through the pot's lid and its side)
      const over = k < 0.5 ? sm(k / 0.25) : 1 - sm((k - 0.72) / 0.28)
      const front = Q.clone().addScaledVector(f, -(rimOf(W, f.clone().negate()) + CUP_R + 0.02)).addScaledVector(r, -0.04).setY(above.y)
      const bend = front.clone().multiplyScalar(2).addScaledVector(above, -0.5).addScaledVector(overBowl, -0.5), o = 1 - over
      const cup = above.clone().multiplyScalar(o * o).addScaledVector(bend, 2 * o * over).addScaledVector(overBowl, over * over)
      // (and kept so over the bowl, held before their chest: back toward them, its grip was in it)
      const aside = BACK.clone().lerp(r.clone().multiplyScalar(0.95).addScaledVector(f, -0.3).normalize(), sm(over * 2)).normalize()
      hold(cup, 0.35 - 0.2 * sm(over * 2), -tip, aside)
      load = 1 - sm((k - 0.32) / 0.33)
      if (k > 0.34 && k < 0.68) {
        const lip = overBowl.clone().addScaledVector(r, 0.022 * aside.dot(f)).addScaledVector(f, -0.022 * aside.dot(r))
        stream = [lip, B.clone().addScaledVector(UP, 0.02 + 0.03 * fillAt(SOUP_BEATS, 'pour', t))]
      }
      break
    }
    case 'ladleBack':
      // (the bowl down as the ladle goes back, into their hands to carry)
      left = keyed(k, [[0, rim], [0.4, rim], [1, carryAt(W).addScaledVector(r, -0.03)]])
      bowl = offHand(W, left)
      // (its handle turned out over the rim the way it lies, and down onto the pot's floor)
      if (k < 0.75) {
        const kk = k / 0.75, e = sm((kk - 0.2) / 0.8)
        hold(keyed(kk, [[0, above], [0.15, above], [1, rest.cup]]), 0.35 + (rest.lift - 0.35) * e, 0, BACK.clone().lerp(rest.back, e).normalize())
      } else right = rest.grip.clone()
      break
  }
  return { beat, left, right, bowl, fill: fillAt(SOUP_BEATS, 'pour', t), tool, load, lid: 0, stream }
}

/** how much is left of a bowl set at a place (0..1): full as it's set down, less by a mouthful as its customer has one (item 1947, the owner's
 * 「明明是在喝飲品，但食物卻在減少」: it went down by the clock from the moment it was set there): guestbar/eating */
export const leftOf = (key: string) => LEFT.get(key) ?? 1

/** the rice's heap in its bowl, `fill` full (0..1): how high its base stands (returned), `scale` set to its size there */
export function riceFace(fill: number, scale: THREE.Vector3) {
  const s = Math.max(0.02, fill)
  scale.set(0.55 + 0.45 * s, s, 0.55 + 0.45 * s)
  return 0.014 + 0.036 * s
}
/** the rice heap and the soup's face in their bowls as full as `fill` (0..1): the heap down into the bowl and narrower as it goes, the
 * soup's face lower; at the places, and in the hands as they're filled */
export function fillRice(rice: THREE.Object3D, fill: number) {
  rice.visible = fill > 0.02
  rice.position.y = riceFace(fill, rice.scale)
}
/** (item 1556) the soup bowl's inside, from its floor up to the rim's inner edge (blender/sidebowls.py's WanBody: radius, height), and the
 * soup's face as made (blender/stovefood.py's WanSoup: its radius) */
const WAN_IN: [number, number][] = [[0.019, 0.012], [0.0395, 0.03], [0.0445, 0.0525]]
const SOUP_R = 0.043
/** (item 1556, the owner's 「食物看起來都太瘦小，我要在3D上看起來很飽滿好吃」) the soup's face: full, eight tenths and more up its bowl, 6.5 mm
 * under the rim (1 cm before, and from the seat it looked half empty); as it's drunk down, as wide as the bowl's inside where it is (and a
 * hair more, its edge into the lacquer), never a ring of bare bowl round it. Returns how high it stands, `scale` set to its size there */
export function soupFace(fill: number, scale: THREE.Vector3) {
  const y = 0.014 + 0.032 * Math.max(0.02, fill)
  let r = WAN_IN[0][0]
  for (let i = 1; i < WAN_IN.length; i++) {
    const [r0, y0] = WAN_IN[i - 1], [r1, y1] = WAN_IN[i]
    if (y >= y0) r = r0 + (r1 - r0) * Math.min(1, (y - y0) / (y1 - y0))
  }
  const k = (r * 1.012) / SOUP_R
  scale.set(k, 1, k)
  return y
}
export function fillSoup(soup: THREE.Object3D, fill: number) {
  soup.visible = fill > 0.02
  soup.position.y = soupFace(fill, soup.scale)
}

// (the places' (8 seats' rice and soup) and those on the move (item 600: on the counter, the trays, cleared, in the sink) besides)
const SEAT_MAX = 40
type Part = { geo: THREE.BufferGeometry; mat: THREE.Material; kind: 'body' | 'rice' | 'soup' | 'renge' }
/** one bowl (or renge) to draw: where (its foot's middle, the bar's frame), turned `yaw` about the upright, or `q` (a bowl stood upside
 * down, a renge tipped into its bowl); how full (`fill`, 0..1: a bowl left, cleared, washed; else as eaten down by its key, leftOf) */
export type WareAt = { key: string; at: THREE.Vector3; yaw: number; fill?: number; q?: THREE.Quaternion }
const GONE = new THREE.Matrix4().makeScale(0, 0, 0)
/**
 * The bowls set at the customers' places, eaten down (item 205: the soup's bowl stood full till it was cleared): each part of the rice bowl
 * and the soup bowl one draw for all of them (instanced), laid out where GuestBar3D says (the bar's frame), as full as each has been eaten to;
 * and the renge (item 600: in their soup bowls, cleared with them, stood in the soaking pot), one draw for all of them.
 */
// (item 374: drawn again only when its own props change, not each time what holds it is drawn)
export const SeatBowls = memo(SeatBowlsImpl)
function SeatBowlsImpl({ rice, soup, renge }: { rice: WareAt[]; soup: WareAt[]; renge?: WareAt[] }) {
  const gltf = useGLTF(SIDEBOWLS_URL) as unknown as { scene: THREE.Group }
  const food = useStoveFood()
  const parts = useMemo(() => {
    const grab = (name: string, kind: Part['kind']) => {
      const found = gltf.scene.getObjectByName(name)
      if (!found) return []
      const o = found.clone(true)
      dress(o)
      const out: Part[] = []
      o.traverse((m) => { const me = m as THREE.Mesh; if (me.isMesh) out.push({ geo: me.geometry, mat: forInstances(me.material as THREE.Material), kind }) })
      return out
    }
    const inIt = (node: string, kind: Part['kind']): Part => ({ geo: food.shape([[node, 0]]), mat: food.many, kind })
    return { rice: [...grab('ChawanBody', 'body'), inIt('ChawanRice', 'rice')], soup: [...grab('WanBody', 'body'), inIt('WanSoup', 'soup')],
      renge: grab('Renge', 'renge') }
  }, [gltf, food])
  const meshes = useRef<Record<'rice' | 'soup' | 'renge', (THREE.InstancedMesh | null)[]>>({ rice: [], soup: [], renge: [] })
  const M = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), lp: new THREE.Vector3(), lq: new THREE.Quaternion(), wq: new THREE.Quaternion() }), [])
  useLayoutEffect(() => { for (const k of ['rice', 'soup', 'renge'] as const) for (const m of meshes.current[k]) if (m) warmLater(m) }, [])
  // (item 1420: drawn as soon as GuestBar3D has laid them out, the same frame as the trays they're on (guestbar/carried): in their own turn,
  // first, those on a tray were drawn where it was a frame before, behind it as its server walked)
  useCarriedFrame(() => {
    for (const k of ['rice', 'soup', 'renge'] as const) {
      const list = k === 'rice' ? rice : k === 'soup' ? soup : renge ?? []
      parts[k].forEach((pt, i) => {
        const m = meshes.current[k][i]
        if (!m) return
        const n = Math.min(SEAT_MAX, list.length)
        for (let j = 0; j < n; j++) {
          const b = list[j], left = b.fill ?? leftOf(b.key)
          // (a bowl up in someone's hands for a mouthful (item 345, scene/bowlLift): where they hold it, tipped as they hold it)
          const lift = pt.kind !== 'renge' ? BOWL_LIFT.get(b.key) : undefined
          if (lift) {
            m.worldToLocal(M.lp.copy(lift.p))
            M.lq.copy(m.getWorldQuaternion(M.wq).invert()).multiply(lift.q)
            if (pt.kind === 'body') M.m.compose(M.lp, M.lq, M.s.set(1, 1, 1))
            else {
              const up = pt.kind === 'rice' ? riceFace(left, M.s) : soupFace(left, M.s)
              M.m.compose(M.p.set(0, up, 0).applyQuaternion(M.lq).add(M.lp), M.lq, M.s)
            }
            m.setMatrixAt(j, M.m)
            continue
          }
          if (b.q) M.q.copy(b.q)
          else M.q.setFromAxisAngle(UP, b.yaw)
          if (pt.kind === 'body' || pt.kind === 'renge') M.m.compose(b.at, M.q, M.s.set(1, 1, 1))
          // (what's in it: none in one emptied (eaten up, washed, or stood upside down))
          else if (left <= 0.001) M.m.copy(GONE)
          else if (pt.kind === 'rice') M.m.compose(M.p.set(0, riceFace(left, M.s), 0).applyQuaternion(M.q).add(b.at), M.q, M.s)
          else M.m.compose(M.p.set(0, soupFace(left, M.s), 0).applyQuaternion(M.q).add(b.at), M.q, M.s)
          m.setMatrixAt(j, M.m)
        }
        m.count = n
        m.instanceMatrix.needsUpdate = true
      })
    }
  })
  return (
    <>
      {(['rice', 'soup', 'renge'] as const).map((k) => parts[k].map((pt, i) => (
        <instancedMesh key={`${k}${i}`} ref={(o) => { meshes.current[k][i] = o }} args={[pt.geo, pt.mat, SEAT_MAX]} count={0} frustumCulled={false} receiveShadow />
      )))}
    </>
  )
}
