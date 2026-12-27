import { useMemo } from 'react'
import * as THREE from 'three'
import { normalFromHeight } from '@/scene/render/normalFromHeight'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { LIP_H, ALONG, BAR_EDGE, BAR_GATES, gateCut, GRILL_COUNTERS, LAY, type Counter } from '@/shops/grill/bar'
import { BAR_TOP } from './barPlaces'
import { BarScreen } from './barScreen'
import { KOSHI_H, lipCorner, RAIL_H, RAIL_OUT, RAIL_ROUND, RAIL_ROUND_IN, SILL_H, SILL_OUT } from './lipPlan'
import { TRAY_WOOD, quadSlab, BAR_DEPTH } from './common'

function barTopShape(grow: number) {
  const box = (c: Counter) => {
    const hl = (c.length + 0.3) / 2, hd = BAR_DEPTH / 2
    const pts = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => c.at.clone().addScaledVector(c.along, a * hl).addScaledVector(c.lay, b * hd))
    const xs = pts.map((p) => p.dot(ALONG)), ys = pts.map((p) => p.dot(LAY))
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
  }
  const a = box(GRILL_COUNTERS[0]), b = box(GRILL_COUNTERS[1])
  // (the side counter stands off the first's cook's side, at its start: its outer edge flush with the first's end)
  const i = BAR_TOP_OUT - grow
  const x0 = Math.min(a.x0, b.x0) + i
  // (short of each gate's flap, which is a piece of its own: at the first counter's far end, the side counter's near
  // one, which is its high-lay end here)
  const ax1 = a.x1 - gateCut(BAR_GATES[0]), by1 = b.y1 - gateCut(BAR_GATES[1])
  // (item 1965: the first's own edge as far out as the side counter's: BAR_EDGE)
  const y0 = (a.y0 + a.y1) / 2 + BAR_EDGE + i
  const pts: [number, number][] = [[x0, y0], [ax1 - i, y0], [ax1 - i, a.y1 - i], [b.x1 - i, a.y1 - i], [b.x1 - i, by1 - i],
    [x0, by1 - i]]
  // (item 379: the outer corner, where the two rows of places meet, rounded off (BAR_CORNER_R); the inside corner on the kitchen's side a
  // little; the ends at the gates square, the gates' flaps running on from them)
  const thick = BAR_TOP_ROUND + grow * 0.6
  // (its top and underside cut into even quads, not earcut's slivers fanning across the L from a corner (item 954): quadSlab)
  const g = quadSlab(pts, [BAR_CORNER_R + grow, 0, 0, 0.04 + grow, 0, 0],
    { depth: 0.06 - 2 * thick, bevelThickness: thick, bevelSize: BAR_TOP_OUT + grow * 0.6, bevelSegments: 4 })
  // (the boards on the top run along each arm of the L: along the first counter, and along the side counter, at one scale
  // over both: the faces' texture coordinates laid from where they are, not stretched over the shape)
  const pos = g.attributes.position, uv = g.attributes.uv
  for (let t = 0; t < pos.count; t += 3) {
    const nz = Math.abs((pos.getX(t + 1) - pos.getX(t)) * (pos.getY(t + 2) - pos.getY(t)) - (pos.getY(t + 1) - pos.getY(t)) * (pos.getX(t + 2) - pos.getX(t)))
    const flat = pos.getZ(t) === pos.getZ(t + 1) && pos.getZ(t) === pos.getZ(t + 2) && nz > 1e-9
    for (let k = 0; k < 3; k++) {
      const x = pos.getX(t + k), y = pos.getY(t + k)
      if (flat) uv.setXY(t + k, x, y)
      else uv.setXY(t + k, x + y, pos.getZ(t + k) * 4)
    }
  }
  g.rotateX(Math.PI / 2)
  g.translate(0, BAR_TOP - thick, 0)
  return g
}
/** the bar top's edges rounded over this far, up and down (of its 6 cm) and in from its faces, and its outer corner's round (item 379,
 * docs/MODELING.md's 造型感: its edges had been eased 1.2 cm, its corners square) */
const BAR_TOP_ROUND = 0.02
const BAR_TOP_OUT = 0.028
const BAR_CORNER_R = 0.12
// (the tray's own picture, tiled as it is (every 1.6 both ways), not a copy of it (items 574, 850, the owner's region 吧台): a copy tiled
// the same way was another picture to the GPU (a 1024 square again, ~5.6 MB with its mips) and another look to the room's merge, a draw of
// its own in each stretch of the bar)
const BAR_WOOD = TRAY_WOOD
export function BarTop() {
  const geo = useMemo(() => barTopShape(0), [])
  const ink = useMemo(() => barTopShape(0.01), [])
  // (a core of dark wood inside the plank, a little in from its faces: where the long top's triangles meet, a hair's crack between
  // them would let the cove light under the bar show through as a bright line; this keeps it shut)
  // (its top a little under the plank's: it came 4 mm out over it, a dark brown slab lying all along the bar top inside its pale rim)
  const core = useMemo(() => barTopShape(-0.02).translate(0, -BAR_TOP, 0).scale(1, 0.5, 1).translate(0, BAR_TOP - 0.012, 0), [])
  return (
    <group rotation-y={Math.atan2(-ALONG.z, ALONG.x)}>
      <mesh geometry={geo} castShadow receiveShadow><meshToonMaterial color="#ffffff" map={BAR_WOOD} /></mesh>
      <mesh geometry={core}><meshBasicMaterial color="#5a3c24" side={THREE.DoubleSide} /></mesh>
      <mesh geometry={ink}><meshBasicMaterial color="#3b2a20" side={THREE.BackSide} /></mesh>
    </group>
  )
}
/** the cove light's glow down the bar's base: warm at the top, gone by the floor */
export const COVE_GLOW = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 8
  c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 64)
  // (faint, and mostly near the top: laid on as light it adds the same to dark grain and light alike, so much of it washed the boards' grain
  // out to one flat colour)
  grad.addColorStop(0, 'rgba(255,205,135,0.3)')
  grad.addColorStop(0.3, 'rgba(255,195,120,0.1)')
  grad.addColorStop(0.65, 'rgba(255,190,110,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 8, 64)
  return new THREE.CanvasTexture(c)
})()
/** a unit slab with rounded edges (scaled to each top), its grain still running the long way */
export const ROUNDED_SLAB = new RoundedBoxGeometry(1, 1, 1, 3, 0.08)
/**
 * The lip between the customers and the fire, in the Edo way, wood and bamboo (item 313, the owner's, 2026-11-18: 「客人區與灶台的小木板可以升級，我的想法是參考剛剛的江戶風與
 * 木竹做搭配」, after a woodblock's 衝立), made over again (item 1957, the owner's 「(1)隔板薄薄的? 可以再更好看些」: its lattice was a picture on a sheet): a low panel (腰板) at its foot,
 * dark wood carved with the hemp-leaf (麻の葉) in fine lines, and a sill on it; posts, bamboo and paper windows standing on that (roasting/barScreen); along its top a stout rail, wider
 * than what holds it up: somewhere to stand a small thing.
 */
const LIP_TILE = 0.3
/** the lip's pictures drawn at twice their first size (512 x 128 a repeat), their drawing as it was, scaled: a normal map's slopes want
 * the room (item 394) */
const LIP_PX = 2
/** the hemp-leaf (麻の葉) traced on a picture of the carved panel's (of 256 by 64): a six-pointed star of lines in each cell of a
 * triangular grid, and the hexagon round it */
function asanoha(g: CanvasRenderingContext2D, dx = 0, dy = 0) {
  const s = 32, h = s * Math.sqrt(3) / 2
  for (let row = -1; row < 4; row++) for (let col = -1; col < 10; col++) {
    const cx = col * s + (row % 2 ? s / 2 : 0) + dx, cy = row * h + 8 + dy
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * s * 0.58, cy + Math.sin(a) * s * 0.58); g.stroke()
    }
    g.beginPath()
    for (let k = 0; k <= 6; k++) { const a = (k * Math.PI) / 3; const x = cx + Math.cos(a) * s * 0.5, y = cy + Math.sin(a) * s * 0.5; if (k) g.lineTo(x, y); else g.moveTo(x, y) }
    g.stroke()
  }
}
/**
 * The carved panel's picture and its relief (item 394): the hemp-leaf's pale strips standing proud of a sunk dark ground as a kumiko's
 * do, rounded over, and the beads along its top and foot sunk; its normal map from a height picture of them (scene/normalFromHeight),
 * the strips' shadows on the ground painted in, down and a little across (the light from above).
 */
const EDO_KOSHI = (() => {
  if (typeof document === 'undefined') return null
  const W = 256, H = 64
  const c = document.createElement('canvas')
  c.width = W * LIP_PX; c.height = H * LIP_PX
  const g = c.getContext('2d')!
  g.scale(LIP_PX, LIP_PX)
  g.fillStyle = '#5a3520'; g.fillRect(0, 0, W, H)
  // (its grain, faint)
  for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(${y % 2 ? '30,16,8' : '110,72,40'},0.18)`; g.fillRect(0, y, W, 1) }
  // (the strips' shadows on the ground, then the strips, pale, a lighter line along each's upper edge)
  g.lineCap = 'round'
  g.strokeStyle = 'rgba(16,7,2,0.7)'; g.lineWidth = 3; asanoha(g, 0.8, 1.3)
  g.strokeStyle = 'rgba(214,170,108,1)'; g.lineWidth = 1.9; asanoha(g)
  // (each strip's edges: the upper caught by the light, the lower turned away)
  g.strokeStyle = 'rgba(255,238,200,0.75)'; g.lineWidth = 0.7; asanoha(g, -0.4, -0.5)
  g.strokeStyle = 'rgba(70,40,16,0.5)'; g.lineWidth = 0.6; asanoha(g, 0.45, 0.55)
  // (a fine bead along its top and foot)
  g.fillStyle = 'rgba(20,10,4,0.7)'; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 4
  // (its height: the ground a little down, the strips up in three steps (rounded over), the beads sunk)
  const hc = document.createElement('canvas')
  hc.width = W * LIP_PX; hc.height = H * LIP_PX
  const h = hc.getContext('2d')!
  h.scale(LIP_PX, LIP_PX)
  h.fillStyle = 'rgb(70,70,70)'; h.fillRect(0, 0, W, H)
  h.lineCap = 'round'
  for (const [lw, grey] of [[3.2, 140], [2.3, 200], [1.3, 255]] as const) { h.strokeStyle = `rgb(${grey},${grey},${grey})`; h.lineWidth = lw; asanoha(h) }
  h.fillStyle = 'rgb(18,18,18)'; h.fillRect(0, 0, W, 3); h.fillRect(0, H - 3, W, 3)
  const n = new THREE.CanvasTexture(normalFromHeight(hc, 2.2))
  n.wrapS = THREE.RepeatWrapping
  n.anisotropy = 4
  return { map: t, normal: n }
})()
const EDO_KOSHI_MAT = typeof document === 'undefined' ? null : new THREE.MeshToonMaterial({ color: '#ffffff', map: EDO_KOSHI!.map, normalMap: EDO_KOSHI!.normal })
const LIP_INK = new THREE.MeshBasicMaterial({ color: '#3b2a20', side: THREE.BackSide })
/** the lip's plan as one L, grown `g` all round: the first counter's run on to the side counter's outer face, the side counter's to the
 * first's, their outer corner square to both */
function lipOutline(g: number): [number, number][] {
  const [r0, r1] = lipCorner()!
  return [[r1.a0 - g, r0.l0 - g], [r0.a1 + g, r0.l0 - g], [r0.a1 + g, r0.l1 + g], [r1.a1 + g, r0.l1 + g], [r1.a1 + g, r1.l1 + g],
    [r1.a0 - g, r1.l1 + g]]
}
/** a picture laid on an L's extrusion (before it's stood up: x along, y lay, z down it) at its true size: the caps' grain along each arm (the
 * side counter's arm turned), the sides along their run (u, `tile` a picture) and down them (v, `v(z)`) */
function layAlongL(g: THREE.BufferGeometry, tile: number, v: (z: number) => number) {
  const [r0, r1] = lipCorner()!
  const pos = g.attributes.position, uv = g.attributes.uv
  for (let t = 0; t < pos.count; t += 3) {
    const flat = pos.getZ(t) === pos.getZ(t + 1) && pos.getZ(t) === pos.getZ(t + 2)
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3
    const sideArm = cx < r1.a1 + 0.02 && cy > r0.l1
    let dx = 0, dy = 0
    for (let k = 1; k < 3; k++) { dx += Math.abs(pos.getX(t + k) - pos.getX(t)); dy += Math.abs(pos.getY(t + k) - pos.getY(t)) }
    for (let k = 0; k < 3; k++) {
      const x = pos.getX(t + k), y = pos.getY(t + k), z = pos.getZ(t + k)
      if (flat) uv.setXY(t + k, (sideArm ? y : x) / tile, (sideArm ? x : y) / tile)
      else uv.setXY(t + k, (dx >= dy ? x : y) / tile, v(z))
    }
  }
  uv.needsUpdate = true
}
/** a stick round the L, `h` high, its top `top` over the bar's, `out` past the panel's faces, its edges rounded over (`up` and `in_`) in `steps`; all of it grown `grow` (its ink) */
function lipStick(top: number, h: number, out: number, [up, in_]: readonly [number, number], steps: number, grow: number) {
  const sh = new THREE.Shape(lipOutline(out + grow - in_).map(([x, y]) => new THREE.Vector2(x, y)))
  const t = up + grow * 0.5
  const g = new THREE.ExtrudeGeometry(sh, { depth: h + 2 * grow - 2 * t, bevelEnabled: true, bevelThickness: t, bevelSize: in_, bevelSegments: steps, curveSegments: 1 })
  layAlongL(g, 1.6, (z) => z * 4)
  g.rotateX(Math.PI / 2)
  g.translate(0, BAR_TOP + top + grow - t, 0)
  return g
}
const lipRail = (grow: number) => lipStick(LIP_H, RAIL_H, RAIL_OUT, [RAIL_ROUND, RAIL_ROUND_IN], 3, grow)
const lipSill = (grow: number) => lipStick(KOSHI_H + SILL_H, SILL_H, SILL_OUT, [0.004, 0.004], 1, grow)
/** the carved panel round the L, grown `grow` all round and `up` up and down (its ink) */
function lipKoshiGeometry(grow: number, up: number) {
  const sh = new THREE.Shape(lipOutline(grow).map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.ExtrudeGeometry(sh, { depth: KOSHI_H + 2 * up, bevelEnabled: false, curveSegments: 1 })
  layAlongL(g, LIP_TILE, (z) => 1 - (z - up) / KOSHI_H)
  g.rotateX(Math.PI / 2)
  g.translate(0, BAR_TOP + KOSHI_H + up, 0)
  return g
}
/**
 * The lip over both counters as one L (item 379, docs/MODELING.md's 造型感): its carved panel, its sill and its rail each one piece round the corner, the
 * rail's edges rounded right over, the screen between them (item 1957: BarScreen, in each counter's own places). Each counter's had stopped short of the other's
 * face at the corner (a 2 cm notch at its outer corner), and their rails ran through each other there, one's end standing out past the other's
 * side. In the bar's frame, as the top is; in the bar's batch.
 */
export function BarLip() {
  const [rail, railInk, sill, sillInk, koshi, koshiInk] = useMemo(() => [lipRail(0), lipRail(0.004), lipSill(0), lipSill(0.0025), lipKoshiGeometry(0, 0), lipKoshiGeometry(0.004, 0.0025)], [])
  return (
    <>
      <group rotation-y={Math.atan2(-ALONG.z, ALONG.x)}>
        <mesh geometry={koshi} castShadow material={EDO_KOSHI_MAT!} />
        <mesh geometry={koshiInk} material={LIP_INK} />
        <mesh geometry={sill} castShadow receiveShadow><meshToonMaterial color="#5e3420" /></mesh>
        <mesh geometry={sillInk} material={LIP_INK} />
        <mesh geometry={rail} castShadow receiveShadow><meshToonMaterial color="#ffffff" map={BAR_WOOD} /></mesh>
        <mesh geometry={railInk} material={LIP_INK} />
      </group>
      <BarScreen />
    </>
  )
}
