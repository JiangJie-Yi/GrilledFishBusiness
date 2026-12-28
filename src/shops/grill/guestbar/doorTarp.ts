// (item 1999) The boxes by the front door aren't to get wet: raining, or about to, the driver lays a tarpaulin over them, blue and white as the stalls round here have it. It's come folded up on
// the last of his armfuls; he takes it up by its near edge, shakes it out over them and lets it fall. It lies over the tops of the stacks as high as each of them stands and hangs down about them
// to a hand off the ground, sinks as they're taken from under it, and is gathered up on the last of them and carried in on it. One sheet (56 triangles) and its fold, their ink lines sharing their
// shapes; its points are moved only as something about it is.
import * as THREE from 'three'
import { smooth } from '@/game/stock/vanRun'
import { keep } from '@/game/system/hotKeep'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkTogether } from '@/scene/render/inkHull'
import { ON_ORDER } from '@/shops/grill/stock/onOrder'
import { COL, colX, DOOR, footOf, PILED, stacksNow } from './doorBoxes'
import { BOX } from './vanModel'

/** raining this hard, it's laid */
export const WET = 0.08
/** half a stack across and along; the sheet's edges past that (a little less behind them, the stone lantern there), its hem out from there and off the ground; how fast it sinks (a second) */
const HALF_X = 0.11, HALF_Z = 0.16, PAST = 0.02, BEHIND = 0.014, FLARE = 0.026, HEM = 0.045, SINKS = 7
/** its lines across: the hem, the edge, either side of the two steps between the stacks, the edge, the hem; and along, from the one behind them to the one in his hands; how much later than the
 * first each of those goes as it's shaken out */
const NX = 8, NZ = 5, STEP = 0.02, LATE = [0, 0.06, 0.14, 0.25, 0.45] as const
/** laying it (s): a hold of it (over them already from the van before: drawn back off them), up to his chest, a dip, shaken out, let fall */
export const LAYS = { hold: 0.3, up: 0.6, dip: 0.76, over: 1.02, end: 1.5 } as const

export const TARP = keep(import.meta.hot, 'DOOR_TARP', {
  /** over them, or on its way: how far (0 in his hands .. 1 down all round); its near edge, in his hands (the floor's frame) */
  on: false, k: 1, edge: new THREE.Vector3(),
  /** folded up: in his hands, or on top of a box (its place among those drawn, how high it is; `his`: still on the van's) */
  inHands: false, fold: null as { slot: number; h: number; his: boolean } | null,
  /** there from before as he goes to lay it; gathered up on the last armful (1 .. 0); how long it's been looked after since the page was loaded (s) */
  again: false, gather: 0, age: 0,
})
/** how high it lies over each stack */
const over = keep(import.meta.hot, 'DOOR_TARP_OVER', [0, 0, 0])

export type Tarp = { root: THREE.Group; sheet: THREE.Mesh; fold: THREE.Mesh; free: () => void }
export function makeTarp(): Tarp {
  // (its stripes: two dots of colour side by side, over and over)
  const map = new THREE.DataTexture(new Uint8Array([64, 118, 168, 255, 234, 236, 228, 255]), 2, 1)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  const mat = new THREE.MeshToonMaterial({ map }), geo = new THREE.BufferGeometry(), n = (NX - 1) * (NZ - 1) * 6
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage))
  const sheet = new THREE.Mesh(geo, mat), line = inkTogether([sheet])!
  // (never far from where the stacks stand)
  geo.boundingSphere = line.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(colX(1), 0.25, COL.z), 0.75)
  sheet.add(line)
  const flat = new THREE.BoxGeometry(0.2, 0.026, 0.13), uv = flat.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2)
  const fold = new THREE.Mesh(flat, mat), foldLine = inkTogether([fold], { width: 0.008, weld: true })!
  fold.add(foldLine)
  const root = new THREE.Group()
  for (const m of [sheet, fold]) { m.raycast = NO_RAY; m.visible = false; root.add(m) }
  last = -1
  return { root, sheet, fold, free: () => { geo.dispose(); line.geometry.dispose(); flat.dispose(); foldLine.geometry.dispose(); mat.dispose(); map.dispose() } }
}

/** the driver laying it, `t` seconds in, before the column at `x`: where its near edge is, how far over them it's gone */
export function layTarp(t: number, x: number) {
  const i = Math.max(0, [0, 1, 2].findIndex((c) => Math.abs(colX(c) - x) < 0.01)), foot = footOf(i), top = foot + PILED[i], near = COL.z + HALF_Z + PAST
  const chest = Math.max(top + 0.08, foot + 0.42), E = TARP.edge
  const a = smooth(t / LAYS.hold), b = smooth((t - LAYS.hold) / (LAYS.up - LAYS.hold)), dip = Math.sin(Math.PI * smooth((t - LAYS.up) / (LAYS.dip - LAYS.up + 0.1))) * 0.05, c = smooth((t - LAYS.dip) / 0.2), d = smooth((t - LAYS.over) / (LAYS.end - LAYS.over))
  const y0 = top + (TARP.again ? 0.02 : 0.03), z0 = TARP.again ? near : COL.z + 0.06
  E.set(x, y0 + (chest - y0) * b - dip, z0 + (COL.stand - 0.2 - z0) * b)
  E.y += (top + 0.14 - E.y) * c; E.z += (near + 0.012 - E.z) * c
  E.y += (top + 0.01 - E.y) * d
  if (TARP.again && t < LAYS.dip) TARP.k = 1 - smooth((t - 0.1) / (LAYS.up - 0.1))
  else TARP.k = Math.min(1, Math.max(0, (t - LAYS.dip) / (LAYS.end - LAYS.dip)))
  TARP.inHands = !TARP.again && a > 0.5 && t < LAYS.dip + 0.04
  if (a > 0.5 && TARP.fold?.his) TARP.fold = null
  TARP.on = true
  if (t >= LAYS.end) { TARP.k = 1; TARP.inHands = false }
}

let last = -1
/** over them as they stand this frame; in somebody's hands, or on somebody's armful; or away */
export function drawTarp(m: Tarp, rain: number, dt: number) {
  const some = PILED.some((h) => h > 0)
  // (the page loaded with boxes there in the rain: over them as it was)
  if (TARP.age < 2) { TARP.age += dt; if (rain > WET && some && !TARP.on) { TARP.on = true; TARP.k = 1; PILED.forEach((h, i) => { over[i] = h }) } }
  let sum = 0
  if (TARP.on) {
    for (let i = 0; i < 3; i++) {
      if (TARP.k < 0.5) over[i] = PILED[i]
      else if (some && over[i] > PILED[i]) over[i] = Math.max(PILED[i], over[i] - dt * (SINKS * (over[i] - PILED[i]) + 0.05))
      sum += over[i] * (i + 1.3)
    }
    // (the last of them off the ground: gathered up onto it)
    if (TARP.k >= 1 && !some) {
      const key = [...DOOR.held].filter(([, h]) => h.up).pop()?.[0], s = key ? stacksNow().find((x) => x.key === key) : undefined, q = s?.boxes[s.boxes.length - 1]
      const o = s && ON_ORDER.orders.list.find((x) => x.id === s.id), slot = s && q !== undefined ? DOOR.slots.get(`${s.id}:${q}`) : undefined
      TARP.on = false
      TARP.fold = o && q !== undefined && slot !== undefined ? { slot, h: BOX[o.boxes[q].kind].h, his: false } : null
      TARP.gather = TARP.fold ? 1 : 0
    }
  }
  const f = TARP.fold, g = f ? DOOR.cargo?.slots[f.slot] : undefined
  if (f && (!g || (!f.his && ![...DOOR.slots.values()].includes(f.slot) && !DOOR.floor.some((p) => p.slots.includes(f.slot))))) { TARP.fold = null; TARP.gather = 0 }
  if (TARP.gather > 0) TARP.gather = Math.max(0, TARP.gather - dt / 0.32)
  m.fold.visible = TARP.inHands || (!!TARP.fold && TARP.gather < 0.35)
  if (TARP.inHands) { m.fold.position.copy(TARP.edge); m.fold.rotation.y = 0; m.fold.scale.setScalar(1) }
  else if (TARP.fold && g) {
    m.fold.position.set(g.position.x, g.position.y + TARP.fold.h * g.scale.y + 0.014, g.position.z)
    m.fold.rotation.y = g.rotation.y
    m.fold.scale.setScalar(Math.max(1e-3, g.scale.x))
    if (TARP.gather > 0) TARP.edge.copy(m.fold.position)
  }
  const k = TARP.gather > 0 ? TARP.gather : TARP.on ? TARP.k : 0
  m.sheet.visible = k > 0.03
  if (!m.sheet.visible) { last = -1; return }
  const now = k < 1 ? performance.now() : sum + 1
  if (Math.abs(now - last) > 4e-4) { last = now; lay(m.sheet.geometry, k) }
}

const lines = new Float32Array(NX), tops = new Float32Array(NX), P = new Float32Array(NX * NZ * 3), N = new Float32Array(NX * NZ * 3), U = new Float32Array(NX)
const Q = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
function lay(geo: THREE.BufferGeometry, k: number) {
  let a = over.findIndex((h) => h > 0.004), b = 2
  if (a < 0) { a = 0; b = 0 } else while (over[b] <= 0.004) b--
  const l = colX(a) - HALF_X - PAST, r = colX(b) + HALF_X + PAST, high = (i: number) => Math.max(over[i], HEM + 0.02) + 0.018, foot = footOf(a), E = TARP.edge
  lines[0] = l - FLARE * 0.45; lines[1] = l; lines[NX - 2] = r; lines[NX - 1] = r + FLARE
  tops[0] = tops[1] = high(a); tops[NX - 2] = tops[NX - 1] = high(b)
  for (let j = 0; j < 2; j++) {
    const mid = (colX(j) + colX(j + 1)) / 2, out = j < a || j >= b, low = !out && over[j] < over[j + 1] ? -1 : 1
    for (let q = 0; q < 2; q++) {
      // (the drop from one to the next on the lower one's side of it)
      lines[2 + j * 2 + q] = out ? (j < a ? l : r) : mid + (q * 2 - 1 + low) * STEP * 0.5 + low * 0.012
      tops[2 + j * 2 + q] = out ? high(j < a ? a : b) : high(j + q)
    }
  }
  for (let i = 0; i < NX; i++) {
    const side = i === 0 || i === NX - 1
    U[i] = i ? U[i - 1] + Math.hypot(lines[i] - lines[i - 1], (i === 1 || i === NX - 1 ? tops[i] - HEM : 0) + Math.abs(tops[i] - tops[i - 1])) / 0.11 : 0
    for (let j = 0; j < NZ; j++) {
      const end = j === 0 || j === NZ - 1, crease = (i + j) % 2, q = (i * NZ + j) * 3
      let x = lines[i] + (side ? (i ? 1 : -0.4) * crease * 0.012 : 0), y = foot + (side || end ? HEM + crease * 0.018 : tops[i] - (j === 2 ? 0.003 : 0))
      let z = COL.z + (j === 2 ? 0 : j < 2 ? -HALF_Z - BEHIND : HALF_Z + PAST + (end ? FLARE * (0.6 + crease * 0.7) : 0))
      if (k < 1) {
        const s = smooth((k - LATE[j]) / 0.55)
        x = E.x + (x - E.x) * (0.45 + 0.55 * s); z = E.z + (z - E.z) * s
        y = E.y + (y - E.y) * s + 0.17 * Math.sin(Math.PI * s) * (1 - j / NZ)
      }
      P[q] = x; P[q + 1] = y; P[q + 2] = z
    }
  }
  // (each point's normal, of the faces about it)
  N.fill(0)
  const at = (i: number, v: THREE.Vector3) => v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), add = (i: number, v: THREE.Vector3) => { N[i * 3] += v.x; N[i * 3 + 1] += v.y; N[i * 3 + 2] += v.z }
  const face = (p: number, q: number, s: number) => { at(p, Q[0]); at(q, Q[1]).sub(Q[0]); at(s, Q[2]).sub(Q[0]); Q[3].crossVectors(Q[1], Q[2]); add(p, Q[3]); add(q, Q[3]); add(s, Q[3]) }
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) { const p = i * NZ + j, q = p + NZ; face(p, p + 1, q + 1); face(p, q + 1, q) }
  const pos = geo.attributes.position as THREE.BufferAttribute, nor = geo.attributes.normal as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute
  let w = 0
  const put = (p: number) => {
    at(p, Q[0]); pos.setXYZ(w, Q[0].x, Q[0].y, Q[0].z)
    Q[1].set(N[p * 3], N[p * 3 + 1], N[p * 3 + 2])
    if (Q[1].lengthSq() < 1e-14) Q[1].set(0, 1, 0)
    Q[1].normalize()
    nor.setXYZ(w, Q[1].x, Q[1].y, Q[1].z)
    uv.setXY(w++, U[Math.floor(p / NZ)], 0.5)
  }
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) { const p = i * NZ + j, q = p + NZ; put(p); put(p + 1); put(q + 1); put(p); put(q + 1); put(q) }
  pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true
}
