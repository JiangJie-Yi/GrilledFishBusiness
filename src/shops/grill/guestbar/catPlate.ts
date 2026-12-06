/**
 * (item 1225, the owner's 「超怪，盤子都沒有」 over the sardine put down on the bare earth for the cat at the door: item 1204) The plate the
 * sardine goes out on: one of the shop's round plates (guestbar/plates' roundPlate.glb in the white crackle glaze, its iron painting and its
 * green pour: kitchen/wareGlazes' roundGlaze), drawn wider and flatter than at the counter (a whole sardine lies along it, its ends over the
 * rise of its rim; the cat's chin clears its rim as it eats off it), in the shop's toon light, its ink line round it as the counter's plates
 * have theirs. Its shape the plates' own (shared, never changed); its materials its own, made once and shared by its two copies: his in his
 * hands (staff/Boss) and the one on the street (guestbar/strayCat), handed over as he lets go of it and back as he takes it up; its program
 * made as the shop loads (warmLater).
 *
 * Its own frame is the model's: its middle on the y axis, its foot on y 0, its top up (+y); drawn PLATE_K across and PLATE_KY up (the
 * world's: its parent's scale taken out).
 *
 * The sardine on it (fishOnPlate): a stiff fish longer than its well's floor is wide, lying across the well with its ends up the well's
 * sides; as the cat eats it it's drawn in to the cat's mouth at the lip (catFish: bitten away from its head end, by as much as is gone), its
 * thicker middle coming up the well's side to the lip, so its front's tipped up over the lip and its tail down on the floor: worked out once
 * from the fish's own shape (lieOf), nothing of what's left of it under the plate's top.
 */
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { roundGlaze } from '@/shops/grill/kitchen/wareGlazes'
import { FISH_K, FISH_WORLD, fishBody, fishLeft } from './catFish'
import { INK } from './part'
import { ROUND_PLATE_URL, roundGeoOf } from './plates'

export const PLATE_URL = ROUND_PLATE_URL
/** the model's plate (its units): its middle to its rim's edge, its rim's top over its foot, its floor's top (its well's floor flat out to
 * 0.07 from its middle, its well's side up straight from there to its lip's top at 0.1205, down a little to its rim's edge: blender/
 * roundplate.py's PROFILE; 0.1085, 0.0195 is its underside's, not its top's) */
const MODEL_R = 0.13, MODEL_RIM = 0.0395, MODEL_FLOOR = 0.009
const MODEL_TOP: readonly (readonly [number, number])[] = [[0, 0.009], [0.07, 0.009], [0.1205, 0.0395], [0.13, 0.0375]]
/** how big it's drawn (the world's): its middle to its rim's edge (the sardine 0.36 long lies along it, its ends 1 cm in from its edge;
 * the cat's forepaws stand 1 cm short of it as it eats: tests/e2e/_catplate1225.mjs), and its rim's top over the ground (a flat plate's) */
export const PLATE_R_W = 0.19, PLATE_H_W = 0.02
/** the model's units to the world's, across it and up */
export const PLATE_K = PLATE_R_W / MODEL_R, PLATE_KY = PLATE_H_W / MODEL_RIM
/** its floor's top over its foot (the world's): what's on it lies on that */
export const PLATE_FLOOR_W = MODEL_FLOOR * PLATE_KY
/** its foot ring's radius (the world's: what it stands on) */
export const PLATE_FOOT_W = 0.062 * PLATE_K
/** its top's height over its foot (the world's) `r` out from its middle (the world's); off it, -Infinity */
const TOP_W = MODEL_TOP.map(([r, h]) => [r * PLATE_K, h * PLATE_KY] as const)
export function plateTopAt(r: number) {
  for (let i = 1; i < TOP_W.length; i++) {
    if (r <= TOP_W[i][0]) { const [a, ya] = TOP_W[i - 1], [b, yb] = TOP_W[i]; return ya + ((r - a) / (b - a)) * (yb - ya) }
  }
  return -Infinity
}
/** which of the shop's round plates' designs (an old one of theirs, kept for the cat) */
const DESIGN = 5

type PlateParts = { geo: THREE.BufferGeometry; mat: THREE.MeshToonMaterial; ink: THREE.MeshBasicMaterial }
let made: { from: THREE.Object3D; parts: PlateParts } | null = null

/** the plate's parts from the round plate's model (its scene as loaded: its picture's way round set as the counter's plates have it), made once */
function partsOf(scene: THREE.Object3D): PlateParts | null {
  if (made?.from === scene) return made.parts
  const geo = roundGeoOf(scene)
  if (!geo) return null
  const parts: PlateParts = { geo, mat: new THREE.MeshToonMaterial({ color: '#ffffff', map: roundGlaze(DESIGN) }),
    ink: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }) }
  made = { from: scene, parts }
  // (its programs made now, as the shop loads: one copy never drawn)
  if (typeof document !== 'undefined') warmLater(build(parts))
  return parts
}

/** a copy of it (its own frame as above; hidden till it's carried or put down) */
function build(p: PlateParts) {
  const g = new THREE.Group()
  g.name = 'cat-plate'
  const body = new THREE.Mesh(p.geo, p.mat)
  body.castShadow = true
  body.receiveShadow = true
  body.raycast = () => {}
  g.add(body)
  // (its ink line: its back faces a little bigger, as the counter's plates have it)
  const ink = new THREE.Mesh(p.geo, p.ink)
  ink.scale.set(1.03, 1.05, 1.03)
  ink.raycast = () => {}
  g.add(ink)
  g.visible = false
  return g
}
export function makeCatPlate(scene: THREE.Object3D) {
  const p = partsOf(scene)
  return p ? build(p) : null
}

/** something put where it's to be (`at`, `q`: the world's) under `parent` (its frame as it is), drawn `kx`, `ky`, `kz` big in the world */
const PW = new THREE.Vector3(), PQ = new THREE.Quaternion(), PS = new THREE.Vector3()
export function placeIn(o: THREE.Object3D, parent: THREE.Object3D, at: THREE.Vector3, q: THREE.Quaternion, kx: number, ky: number, kz: number) {
  parent.updateWorldMatrix(true, false)
  parent.matrixWorld.decompose(PW, PQ, PS)
  o.position.copy(parent.worldToLocal(PW.copy(at)))
  o.quaternion.copy(PQ.invert().multiply(q))
  o.scale.set(kx / (PS.x || 1), ky / (PS.y || 1), kz / (PS.z || 1))
}
/** a copy of it put where it's to be (`at`, the world's: its foot's middle; `q` its turn, the world's) under `parent` */
export const placePlate = (plate: THREE.Object3D, parent: THREE.Object3D, at: THREE.Vector3, q: THREE.Quaternion) =>
  placeIn(plate, parent, at, q, PLATE_K, PLATE_KY, PLATE_K)

/** the sardine lying on it: catFish's frame in the plate's (its head (+x) along the plate's +z, to the cat; its side (+z) up; its back (+y)
 * along the plate's +x) */
export const FISH_ON_PLATE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)))
/** how it lies as it's eaten, at LIE_N + 1 steps from whole to gone: its middle's height over the plate's foot (the world's) and how far its
 * front's tipped up (radians, about its middle) */
const LIE_N = 20
type Lie = { h: Float32Array; tip: Float32Array }
let lieMade: { from: THREE.BufferGeometry; lie: Lie } | null = null
/** (its fit at each step: what's left of it with that much gone (catFish's fishLeft), drawn in by that much; for a tip, how high its middle
 * has to be for none of it under the plate's top, and how far off the top its back half's nearest point is then: tipped up only as far as
 * its back half comes down onto the plate, its front on the lip) */
function lieOf(geo: THREE.BufferGeometry): Lie {
  if (lieMade?.from === geo) return lieMade.lie
  const pos = geo.attributes.position, n = pos.count
  const lie: Lie = { h: new Float32Array(LIE_N + 1), tip: new Float32Array(LIE_N + 1) }
  const left = new Uint8Array(n)
  // (the plate's frame, its middle at its foot: x its back's way, y up, z to the cat)
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n)
  for (let j = 0; j < n; j++) { px[j] = pos.getY(j) * FISH_K; py[j] = pos.getZ(j) * FISH_K; pz[j] = pos.getX(j) * FISH_K }
  for (let i = 0; i <= LIE_N; i++) {
    const e = i / LIE_N, s = e * FISH_WORLD
    let lo = Infinity, hi = -Infinity
    for (let j = 0; j < n; j++) {
      left[j] = fishLeft(pos.getX(j), pos.getY(j), pos.getZ(j), e) ? 1 : 0
      if (left[j]) { lo = Math.min(lo, pz[j] + s); hi = Math.max(hi, pz[j] + s) }
    }
    if (lo > hi) { lie.h[i] = i ? lie.h[i - 1] : 0; lie.tip[i] = i ? lie.tip[i - 1] : 0; continue }
    const mid = (lo + hi) / 2
    const fit = (t: number, out: [number, number]) => {
      const c = Math.cos(t), sn = Math.sin(t)
      let need = -Infinity
      for (let j = 0; j < n; j++) {
        if (!left[j]) continue
        const y = py[j] * c + pz[j] * sn, z = -py[j] * sn + pz[j] * c + s
        const top = plateTopAt(Math.hypot(px[j], z))
        if (top - y > need) need = top - y
      }
      let back = Infinity
      for (let j = 0; j < n; j++) {
        if (!left[j]) continue
        const y = py[j] * c + pz[j] * sn, z = -py[j] * sn + pz[j] * c + s
        if (z >= mid) continue
        const top = plateTopAt(Math.hypot(px[j], z))
        if (top > -Infinity && need + y - top < back) back = need + y - top
      }
      out[0] = need; out[1] = back
      return out
    }
    const r: [number, number] = [0, 0]
    let t = 0
    const flat = fit(0, r)[1]
    if (flat > 0.0005 && flat < Infinity) {
      let a = 0, b = 0.6
      for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (fit(m, r)[1] > 0.0005) a = m; else b = m }
      t = b
    }
    lie.h[i] = Math.max(fit(t, r)[0], 0); lie.tip[i] = t
  }
  lieMade = { from: geo, lie }
  return lie
}
const XA = new THREE.Vector3(1, 0, 0)
/** where the sardine lies on the plate with `eaten` gone, in the plate's own frame (unscaled: the world's units): its middle `pos`, its turn
 * `q`; false till its model's in. (Called as the shop loads to work it out then: its first call does) */
export function fishOnPlate(fishScene: THREE.Object3D, eaten: number, pos: THREE.Vector3, q: THREE.Quaternion) {
  const geo = fishBody(fishScene)
  if (!geo) return false
  const L = lieOf(geo), e = Math.min(1, Math.max(0, eaten))
  const x = e * LIE_N, i = Math.min(LIE_N - 1, Math.floor(x)), f = x - i
  pos.set(0, L.h[i] + (L.h[i + 1] - L.h[i]) * f, e * FISH_WORLD)
  q.setFromAxisAngle(XA, -(L.tip[i] + (L.tip[i + 1] - L.tip[i]) * f)).multiply(FISH_ON_PLATE)
  return true
}
