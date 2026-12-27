/**
 * What's paved round the shop (item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高」): the road before it, past the strip of earth
 * along the gravel bed's curb: an old lane of the kind such a shop stands on, asphalt gone grey, its concrete gutter along this side, the white line
 * that keeps the walkers' side of it, worn, a patch where the pipe was dug up, a cast lid with a fish in the flames; behind it the yard's slab of
 * trowelled concrete, its joints, stained where the bins have stood and dripped, and past the yard's low wall a strip of the back lane.
 *
 * One mesh and one picture (its long side 1024), laid in the room floor's frame from game/world/yard's plan and the ground's own square: the
 * asphalt a few millimetres over the earth and round its corners with it, its cut edge showing over the earth's (guestbar/ground's side), the slab
 * over it. All of it in the sun and the lamp's light (receiveShadow); darker as the ground's wet (GROUND_WET). Made once, at load.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { outlineOf, type Rect } from '@/game/world/groundLayout'
import { ROAD_GUTTER, ROAD_Y, SLAB_Y, roofOver, type YardPlan } from '@/game/world/yard'
import { normalFromHeight } from '@/scene/render/normalFromHeight'
import { NO_RAY } from '@/scene/interact/pickable'
import { EARTH_Y } from './fixedSizes'
import { GROUND_WET } from './ground'

/** the picture's size; the asphalt's thickness as it's cut at the ground's edge, and how far proud of the earth's side it stands there */
const W = 1024, H = 512, CUT = 0.026, PROUD = 0.002
/** the relief's repeat (the asphalt's stones, the concrete's grain) */
const GRAIN = 0.3
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
type G = CanvasRenderingContext2D
/** a piece of the ground on the picture: its corner there (px), the place on the ground it's from, its size */
interface Sheet { u: number; v: number; x: number; z: number; w: number; h: number }

/** a cast lid: a fish leaping through flames, a ring of studs round it (the shop's street's own, no town's) */
function lid(g: G, cx: number, cy: number, r: number) {
  const IRON = '#4b4a48', LIT = '#77746e', LOW = '#2c2b2a'
  g.save(); g.translate(cx, cy)
  g.fillStyle = '#3a3937'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill()
  g.fillStyle = IRON; g.beginPath(); g.arc(0, 0, r * 0.93, 0, Math.PI * 2); g.fill()
  g.strokeStyle = LOW; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.8, 0, Math.PI * 2); g.stroke()
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, x = Math.cos(a) * r * 0.865, y = Math.sin(a) * r * 0.865
    g.fillStyle = LOW; g.beginPath(); g.arc(x + 0.8, y + 1, 2.4, 0, Math.PI * 2); g.fill()
    g.fillStyle = LIT; g.beginPath(); g.arc(x, y, 2.1, 0, Math.PI * 2); g.fill()
  }
  g.beginPath(); g.arc(0, 0, r * 0.77, 0, Math.PI * 2); g.clip()
  // (the flames up from its foot, two rows, the near one lower)
  for (const [n, h, col, edge] of [[7, 0.62, '#5b5853', LOW], [9, 0.36, '#6b6861', LOW]] as const) {
    g.fillStyle = col; g.strokeStyle = edge; g.lineWidth = 1.6
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * r * 1.62, w = (r * 1.9) / n, top = r * 0.8 - r * h * (0.75 + 0.35 * Math.sin(i * 2.3 + n))
      g.beginPath(); g.moveTo(x - w * 0.55, r * 0.85)
      g.bezierCurveTo(x - w * 0.6, r * 0.45, x - w * 0.02, top + w * 0.9, x + w * 0.12, top)
      g.bezierCurveTo(x + w * 0.2, top + w * 0.8, x + w * 0.66, r * 0.5, x + w * 0.5, r * 0.85)
      g.closePath(); g.fill(); g.stroke()
    }
  }
  // (the fish, bent as it leaps, over them)
  g.save(); g.translate(0, -r * 0.16); g.rotate(-0.42); g.scale(r * 0.66, r * 0.66)
  g.lineJoin = 'round'; g.lineWidth = 0.045; g.strokeStyle = LOW; g.fillStyle = '#8b877e'
  g.beginPath(); g.moveTo(0.92, 0.1); g.bezierCurveTo(0.6, -0.42, -0.05, -0.5, -0.62, -0.02); g.lineTo(-1.02, -0.36); g.lineTo(-0.9, 0.06); g.lineTo(-1.0, 0.42)
  g.lineTo(-0.6, 0.14); g.bezierCurveTo(-0.05, 0.3, 0.58, 0.42, 0.92, 0.1); g.closePath(); g.fill(); g.stroke()
  g.beginPath(); g.moveTo(0.28, -0.33); g.lineTo(-0.02, -0.66); g.lineTo(-0.22, -0.3); g.closePath(); g.fill(); g.stroke()
  g.beginPath(); g.arc(0.62, 0.0, 0.05, 0, Math.PI * 2); g.fillStyle = LOW; g.fill()
  g.beginPath(); g.arc(0.34, 0.02, 0.26, -0.9, 0.9); g.stroke()
  for (const x of [0.12, -0.08, -0.28]) { g.beginPath(); g.arc(x, 0.0, 0.13, -0.8, 0.8); g.stroke() }
  g.restore(); g.restore()
}

/** the whole picture: the road, the back lane and the slab side by side on it, the lid at its own scale, two plain patches for the cut edges */
function paint(road: Sheet, lane: Sheet, slab: Sheet, lidAt: { u: number; v: number; r: number }, K: number, plan: YardPlan, front: { gutter: number; line: number }, more: Rect[]) {
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  const rnd = seeded(19763)
  const clipTo = (s: Sheet, draw: (X: (x: number) => number, Z: (z: number) => number) => void) => {
    g.save(); g.beginPath(); g.rect(s.u - 2, s.v - 2, s.w * K + 4, s.h * K + 4); g.clip()
    draw((x) => s.u + (x - s.x) * K, (z) => s.v + (z - s.z) * K)
    g.restore()
  }
  g.fillStyle = '#5e5d5b'; g.fillRect(0, 0, W, H)
  const asphalt = (s: Sheet, X: (x: number) => number, Z: (z: number) => number) => {
    const x0 = s.u - 2, y0 = s.v - 2, w = s.w * K + 4, h = s.h * K + 4
    g.fillStyle = '#75746f'; g.fillRect(x0, y0, w, h)
    // (broad: worn paler where the wheels run, darker between and at its edges; blurred once, over the whole sheet)
    g.save(); g.filter = 'blur(9px)'
    for (let i = 0; i < w / 26; i++) {
      g.fillStyle = i % 2 ? 'rgba(92,91,88,0.4)' : 'rgba(140,138,130,0.32)'
      g.beginPath(); g.ellipse(x0 + rnd() * w, y0 + rnd() * h, 16 + rnd() * 40, 6 + rnd() * 14, 0, 0, Math.PI * 2); g.fill()
    }
    g.restore()
    // (its stones: pale and dark, a pixel or two)
    for (let i = 0; i < (w * h) / 8; i++) {
      const k = rnd()
      g.fillStyle = k < 0.45 ? 'rgba(52,51,50,0.42)' : k < 0.85 ? 'rgba(176,173,164,0.36)' : 'rgba(214,210,198,0.4)'
      const d = rnd() < 0.8 ? 1 : 1.7
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, d, d)
    }
    return [X, Z] as const
  }
  /** a line of tar run into a crack, wandering from one place to another */
  const crack = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9))
    const pts = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (rnd() - 0.5) * 6, y0 + ((y1 - y0) * i) / n + (rnd() - 0.5) * 6])
    for (const [lw, col] of [[wide + 1.6, 'rgba(48,46,45,0.35)'], [wide, 'rgba(38,37,37,0.85)']] as const) {
      g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
    }
  }
  clipTo(road, (X, Z) => {
    asphalt(road, X, Z)
    // (where the pipe was dug up: a square of newer, darker asphalt, its edge sealed)
    const px = X(0.95), py = Z(front.line + 0.17), pw = 0.62 * K, ph = 0.3 * K
    g.fillStyle = 'rgba(62,61,60,0.62)'; g.fillRect(px, py, pw, ph)
    for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(150,148,142,0.4)'; g.fillRect(px + rnd() * pw, py + rnd() * ph, 1, 1) }
    crack(px, py, px + pw, py + 1, 1.6); crack(px + pw, py, px + pw - 1, py + ph, 1.6); crack(px + pw, py + ph, px, py + ph, 1.6); crack(px, py + ph, px, py, 1.6)
    crack(X(-2.7), Z(road.z + road.h) + 2, X(-2.35), Z(front.line + 0.12), 1.4); crack(X(-2.35), Z(front.line + 0.12), X(-1.9), Z(front.line + 0.3), 1.2)
    crack(X(-4.4), Z(front.line + 0.42), X(-3.4), Z(front.line + 0.36), 1.2)
    // (the white line, worn through to the stones here and there, most where the shop's people cross it)
    const ly = Z(front.line), lh = 0.045 * K
    g.fillStyle = 'rgba(226,224,214,0.9)'; g.fillRect(road.u - 2, ly, road.w * K + 4, lh)
    for (let i = 0; i < 1500; i++) {
      const x = rnd() * road.w * K, near = Math.max(0, 1 - Math.abs(road.u + x - X(1.0)) / (0.9 * K))
      if (rnd() > 0.35 + 0.65 * near) continue
      g.fillStyle = rnd() < 0.6 ? 'rgba(112,111,107,0.85)' : 'rgba(84,83,80,0.7)'
      g.fillRect(road.u + x, ly + rnd() * lh, 1 + rnd() * 2.4, 1 + rnd() * 1.4)
    }
    // (the gutter: cast in lengths, a joint between, its dish darker, silt along it, a leaf or two)
    const gh = ROAD_GUTTER * K, gy = Z(road.z)
    g.fillStyle = '#a9a69c'; g.fillRect(road.u - 2, gy - 2, road.w * K + 4, gh + 2)
    const dish = g.createLinearGradient(0, gy, 0, gy + gh)
    dish.addColorStop(0, 'rgba(70,66,58,0.10)'); dish.addColorStop(0.75, 'rgba(70,66,58,0.34)'); dish.addColorStop(1, 'rgba(40,38,36,0.6)')
    g.fillStyle = dish; g.fillRect(road.u - 2, gy - 2, road.w * K + 4, gh + 2)
    for (let i = 0; i < 1300; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(92,86,74,0.3)' : 'rgba(206,202,190,0.3)'; g.fillRect(road.u + rnd() * road.w * K, gy + rnd() * gh, 1, 1) }
    for (let x = road.u + 0.37 * K; x < road.u + road.w * K; x += 0.59 * K) { g.fillStyle = 'rgba(52,48,42,0.75)'; g.fillRect(x, gy - 2, 1.4, gh + 2) }
    leaves(g, rnd, road, K, 16, (s) => gy + gh * (0.3 + 0.7 * s))
  })
  clipTo(lane, (X, Z) => { asphalt(lane, X, Z); leaves(g, rnd, lane, K, 9, (s) => lane.v + lane.h * K * (0.55 + 0.4 * s)) })
  // ---- the yard's slab
  clipTo(slab, (X, Z) => {
    const x0 = slab.u - 2, y0 = slab.v - 2, w = slab.w * K + 4, h = slab.h * K + 4
    g.fillStyle = '#aaa699'; g.fillRect(x0, y0, w, h)
    g.save(); g.filter = 'blur(11px)'
    for (let i = 0; i < 90; i++) {
      g.fillStyle = i % 2 ? 'rgba(142,137,124,0.34)' : 'rgba(196,192,180,0.34)'
      g.beginPath(); g.ellipse(x0 + rnd() * w, y0 + rnd() * h, 14 + rnd() * 46, 8 + rnd() * 22, rnd() * 3, 0, Math.PI * 2); g.fill()
    }
    // (stains: under the dumpster and before it, where it's leaked; the food drum's drips, the wash down from them toward the lane)
    const D = plan.boxes.dumpster, F = plan.boxes.drum
    g.fillStyle = 'rgba(84,76,62,0.34)'; g.beginPath(); g.ellipse(X((D[0] + D[2]) / 2), Z(D[1] + 0.12), 0.44 * K, 0.2 * K, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(88,78,56,0.36)'; g.beginPath(); g.ellipse(X((F[0] + F[2]) / 2), Z(F[1] + 0.02), 0.2 * K, 0.16 * K, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(96,92,82,0.28)'; g.fillRect(X(plan.paper.x[1] - 0.5), Z(plan.wall.z[1]), 0.6 * K, 0.9 * K)
    g.restore()
    for (let i = 0; i < (w * h) / 26; i++) {
      const k = rnd()
      g.fillStyle = k < 0.5 ? 'rgba(98,94,84,0.26)' : 'rgba(222,218,206,0.3)'
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 1, 1)
    }
    // (the trowel's long faint sweeps)
    g.lineWidth = 1
    for (let i = 0; i < 60; i++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h, r = 20 + rnd() * 40, a = rnd() * 6.3
      g.strokeStyle = i % 2 ? 'rgba(118,113,101,0.16)' : 'rgba(214,210,198,0.18)'
      g.beginPath(); g.arc(x, y, r, a, a + 0.7 + rnd() * 0.8); g.stroke()
    }
    // (cut into bays, a joint between, moss in them near the wall)
    const joint = (ax: number, ay: number, bx: number, by: number) => {
      g.strokeStyle = 'rgba(66,61,51,0.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke()
      g.strokeStyle = 'rgba(226,222,210,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax + 1.4, ay + 1.4); g.lineTo(bx + 1.4, by + 1.4); g.stroke()
      const n = Math.hypot(bx - ax, by - ay) / 5
      for (let i = 0; i < n; i++) {
        const t = rnd(), y = ay + (by - ay) * t, wet = 1 - Math.min(1, Math.abs(y - Z(plan.wall.z[1])) / (0.7 * K))
        if (rnd() > 0.12 + 0.55 * wet) continue
        g.fillStyle = `rgba(${70 + rnd() * 34 | 0},${98 + rnd() * 30 | 0},${44 + rnd() * 18 | 0},${0.4 + rnd() * 0.35})`
        g.beginPath(); g.arc(ax + (bx - ax) * t + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 3, 0.8 + rnd() * 1.6, 0, Math.PI * 2); g.fill()
      }
    }
    const bay = slab.w / 5
    for (let i = 1; i < 5; i++) joint(X(slab.x + bay * i), y0, X(slab.x + bay * i), y0 + h)
    joint(x0, Z(plan.wall.z[1] + 0.62), x0 + w, Z(plan.wall.z[1] + 0.62))
    // (a crack from the corner of the steps, and the castors' tracks out through the opening in the wall)
    g.strokeStyle = 'rgba(78,72,62,0.7)'; g.lineWidth = 1
    g.beginPath(); g.moveTo(X(plan.steps.x[1]), Z(plan.steps.edges[3])); g.lineTo(X(plan.steps.x[1] + 0.1), Z(plan.steps.edges[3] - 0.13)); g.lineTo(X(plan.steps.x[1] + 0.13), Z(plan.steps.edges[3] - 0.3)); g.stroke()
    const mx = (D[0] + D[2]) / 2
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      g.strokeStyle = 'rgba(82,78,70,0.2)'; g.lineWidth = 2.6
      g.beginPath(); g.moveTo(X(mx + s * 0.34 + k * 0.02), Z(D[1])); g.quadraticCurveTo(X(mx + s * 0.34 + k * 0.04), Z(D[1] - 0.35), X(mx + s * 0.34 + (k - 1) * 0.08), Z(slab.z)); g.stroke()
    }
    // (dark close under what stands on it: the plinth, the steps, the bins, the wall, the crates, the pots)
    const dark = document.createElement('canvas'); dark.width = W; dark.height = H
    const d = dark.getContext('2d')!
    d.fillStyle = 'rgb(46,41,34)'
    const put = (r: Rect, by = 0.02) => d.fillRect(X(r[0] - by), Z(r[1] - by), (r[2] - r[0] + 2 * by) * K, (r[3] - r[1] + 2 * by) * K)
    for (const r of [plan.boxes.dumpster, plan.boxes.cart, plan.boxes.drum, ...more]) put(r)
    put([plan.steps.x[0], plan.steps.edges[3], plan.steps.x[1], plan.steps.from])
    for (const [a, b] of plan.wall.runs) put([a, plan.wall.z[0], b, plan.wall.z[1]], 0.005)
    put([slab.x - 1, slab.z + slab.h - 0.01, slab.x + slab.w + 1, slab.z + slab.h + 1])
    g.save(); g.filter = `blur(${Math.round(0.05 * K)}px)`; g.globalAlpha = 0.5; g.drawImage(dark, 0, 0); g.restore()
    leaves(g, rnd, slab, K, 12, (s) => Z(plan.wall.z[1]) + 2 + s * 0.16 * K)
  })
  // ---- the lid, and what the cut edges are drawn with
  g.fillStyle = '#6d6c68'; g.fillRect(lidAt.u - lidAt.r - 4, lidAt.v - lidAt.r - 4, 2 * lidAt.r + 8, 2 * lidAt.r + 8)
  lid(g, lidAt.u, lidAt.v, lidAt.r)
  g.fillStyle = '#4b4a48'; g.fillRect(W - 60, H - 60, 28, 60)
  g.fillStyle = '#8f8b7f'; g.fillRect(W - 30, H - 60, 30, 60)
  return c
}
/** dry leaves blown up along an edge */
function leaves(g: G, rnd: () => number, s: Sheet, K: number, n: number, y: (t: number) => number) {
  const cols = ['#96582a', '#b27834', '#7c4a26', '#be944a']
  for (let i = 0; i < n; i++) {
    const L = (0.018 + rnd() * 0.016) * K
    g.save(); g.translate(s.u + rnd() * s.w * K, y(rnd())); g.rotate(rnd() * 6.3)
    g.fillStyle = 'rgba(30,22,14,0.3)'; g.beginPath(); g.ellipse(0.8, 1, L, L * 0.45, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = cols[Math.floor(rnd() * cols.length)]
    g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * 0.7, L, 0); g.quadraticCurveTo(0, L * 0.7, -L, 0); g.fill()
    g.restore()
  }
}
/** the relief under it all: stones pressed close, each a small round, finer between */
function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d')!, rnd = seeded(19764)
  g.fillStyle = 'rgb(96,96,96)'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 1.2 + rnd() * 3.4, v = 118 + rnd() * 92 | 0
    g.fillStyle = `rgba(${v},${v},${v},0.8)`
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) if (x + ox > -6 && x + ox < 262 && y + oy > -6 && y + oy < 262) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill() }
  }
  return normalFromHeight(c, 0.9)
}

/** faces put together: each corner its place, the way it faces and its place on the picture */
class Mesh {
  p: number[] = []; n: number[] = []; t: number[] = []
  quad(a: number[], b: number[], c: number[], d: number[], nor: number[], uv: [number, number][]) {
    for (const [v, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]] as const) { this.p.push(...v); this.n.push(...nor); this.t.push(uv[i][0] / W, 1 - uv[i][1] / H) }
  }
  tri(a: number[], b: number[], c: number[], nor: number[], uv: [number, number][]) {
    ;[a, b, c].forEach((v, i) => { this.p.push(...v); this.n.push(...nor); this.t.push(uv[i][0] / W, 1 - uv[i][1] / H) })
  }
  done() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(this.p.length).fill(1), 3))
    return g
  }
}

/** the lid's place on the road, how wide; the white line, this far past the gutter */
export const ROAD_LID = { x: -0.52, out: 0.64, r: 0.158 } as const
const LINE_OUT = 0.075
/** (item 2011) how far in under the roof's edges it's wet all the same */
const DRY_IN = 0.05

/** `all` the ground's square and how round its corners are; `from` where the road starts (its z); `more` what else stands on the slab (darker under it) */
export const Paving = memo(function Paving({ all, round, from, plan, more }: { all: Rect; round: number; from: number; plan: YardPlan; more: Rect[] }) {
  const key = JSON.stringify([all, round, from, plan, more])
  const made = useMemo(() => {
    if (typeof document === 'undefined') return null
    const x0 = all[0] - PROUD, x1 = all[2] + PROUD, z0 = all[1] - PROUD, z1 = all[3] + PROUD
    const laneIn = Math.max(...plan.slab.filter((r) => Math.abs(r[1] - Math.min(...plan.slab.map((q) => q[1]))) < 1e-6).map((r) => r[1])) + 0.01
    const K = Math.floor((W - 12) / (x1 - x0))
    const sx0 = Math.min(...plan.slab.map((r) => r[0])), sx1 = Math.max(...plan.slab.map((r) => r[2])), sz0 = Math.min(...plan.slab.map((r) => r[1])), sz1 = Math.max(...plan.slab.map((r) => r[3]))
    const road: Sheet = { u: 6, v: 6, x: x0, z: from, w: x1 - x0, h: z1 - from }
    const lane: Sheet = { u: 6, v: Math.ceil(road.v + road.h * K + 8), x: x0, z: z0, w: x1 - x0, h: laneIn - z0 }
    const slab: Sheet = { u: 6, v: Math.ceil(lane.v + lane.h * K + 8), x: sx0, z: sz0, w: sx1 - sx0, h: sz1 - sz0 }
    const lidTop = Math.ceil(slab.v + slab.h * K + 8), lidR = Math.min(74, Math.floor((H - lidTop - 6) / 2))
    const lidAt = { u: 6 + lidR + 6, v: lidTop + lidR, r: lidR }
    const c = paint(road, lane, slab, lidAt, K, plan, { gutter: from, line: from + ROAD_GUTTER + LINE_OUT }, more)
    const uv = (s: Sheet, x: number, z: number): [number, number] => [s.u + (x - s.x) * K, s.v + (z - s.z) * K]
    const m = new Mesh(), UP = [0, 1, 0]
    // ---- the asphalt: strips across, their outer ends round the ground's corners; `dir` 1 the road's, -1 the lane's
    const asphalt = (s: Sheet, inner: number, outer: number, dir: 1 | -1) => {
      const depth = Math.abs(outer - inner)
      // (how far short of its outer edge the ground's corner leaves it at x)
      const short = (x: number) => { const e = Math.min(x - x0, x1 - x); return e >= round ? 0 : round - Math.sqrt(Math.max(0, round * round - (round - e) * (round - e))) }
      const cut = depth < round ? round - Math.sqrt(round * round - (round - depth) * (round - depth)) : 0
      const xs: number[] = []
      const N = 9
      for (let i = 0; i <= N; i++) xs.push(x0 + cut + (round - cut) * (1 - Math.cos((i / N) * Math.PI / 2)))
      for (let i = N; i >= 0; i--) xs.push(x1 - cut - (round - cut) * (1 - Math.cos((i / N) * Math.PI / 2)))
      const edge = xs.map((x) => outer - dir * Math.min(depth, short(x)))
      const Y = ROAD_Y
      for (let i = 0; i + 1 < xs.length; i++) {
        const [a, b] = [xs[i], xs[i + 1]], ea = edge[i], eb = edge[i + 1]
        const A = [a, Y, inner], B = [b, Y, inner], C = [b, Y, eb], D = [a, Y, ea]
        const pa = uv(s, a, inner), pb = uv(s, b, inner), pc = uv(s, b, eb), pd = uv(s, a, ea)
        const da = Math.abs(ea - inner), db = Math.abs(eb - inner)
        if (dir > 0) {
          if (da < 1e-5) m.tri(A, C, B, UP, [pa, pc, pb]); else if (db < 1e-5) m.tri(A, D, B, UP, [pa, pd, pb]); else m.quad(D, C, B, A, UP, [pd, pc, pb, pa])
        } else if (da < 1e-5) m.tri(A, B, C, UP, [pa, pb, pc]); else if (db < 1e-5) m.tri(A, B, D, UP, [pa, pb, pd]); else m.quad(A, B, C, D, UP, [pa, pb, pc, pd])
        // (its cut edge, over the earth's side)
        const L = Math.hypot(b - a, eb - ea), nx = -(eb - ea) / L * dir, nz = (b - a) / L * dir, q: [number, number] = [W - 46, H - 30]
        const top = [[a, Y, ea], [b, Y, eb]], low = [[a, Y - CUT, ea], [b, Y - CUT, eb]]
        if (dir > 0) m.quad(low[0], low[1], top[1], top[0], [nx, 0, nz], [q, q, q, q]); else m.quad(low[1], low[0], top[0], top[1], [nx, 0, nz], [q, q, q, q])
      }
      // (and at its two ends, where it runs straight out along the ground's sides)
      if (depth > round) for (const [x, s2] of [[x0, -1], [x1, 1]] as const) {
        const e = outer - dir * round, q: [number, number] = [W - 46, H - 30], za = dir > 0 ? inner : e, zb = dir > 0 ? e : inner
        if (s2 < 0) m.quad([x, Y - CUT, za], [x, Y - CUT, zb], [x, Y, zb], [x, Y, za], [-1, 0, 0], [q, q, q, q])
        else m.quad([x, Y - CUT, zb], [x, Y - CUT, za], [x, Y, za], [x, Y, zb], [1, 0, 0], [q, q, q, q])
      }
    }
    asphalt(road, from, z1, 1)
    asphalt(lane, laneIn, z0, -1)
    // ---- the lid, a hair over the road: a disc in steps across it (never a fan)
    {
      const n = 20, cx = ROAD_LID.x, cz = from + ROAD_LID.out, y = ROAD_Y + 0.0012, r = ROAD_LID.r
      const at = (i: number): [number[], [number, number]] => {
        const a = (i / n) * Math.PI * 2
        return [[cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [lidAt.u + Math.cos(a) * lidR, lidAt.v + Math.sin(a) * lidR]]
      }
      const T = (i: number, j: number, k: number) => { const [A, B, C] = [at(i), at(j), at(k)]; m.tri(A[0], B[0], C[0], UP, [A[1], B[1], C[1]]) }
      T(0, n - 1, 1)
      for (let k = 1; k < n / 2 - 1; k++) { T(k, n - k, n - k - 1); T(k, n - k - 1, k + 1) }
      T(n / 2 - 1, n / 2 + 1, n / 2)
    }
    // ---- the slab: its top, its sides down to the earth
    const o = outlineOf(plan.slab)
    for (const [ax, az, bx, bz] of o.cells) m.quad([ax, SLAB_Y, bz], [bx, SLAB_Y, bz], [bx, SLAB_Y, az], [ax, SLAB_Y, az], UP, [uv(slab, ax, bz), uv(slab, bx, bz), uv(slab, bx, az), uv(slab, ax, az)])
    for (const r of o.runs) {
      const q: [number, number] = [W - 15, H - 30], [ox, oz] = r.out
      // (wound to face out)
      const fw = ox === 0 ? oz > 0 : ox < 0, a = fw ? r.a : r.b, b = fw ? r.b : r.a
      m.quad([a[0], EARTH_Y - 0.002, a[1]], [b[0], EARTH_Y - 0.002, b[1]], [b[0], SLAB_Y, b[1]], [a[0], SLAB_Y, a[1]], [ox, 0, oz], [q, q, q, q])
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
    const nrm = new THREE.CanvasTexture(grain())
    nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.anisotropy = 4
    nrm.repeat.set(W / (K * GRAIN), H / (K * GRAIN))
    // (drawn as the rush mat is: one program with it)
    const mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: tex, normalMap: nrm, vertexColors: true })
    mat.normalScale.set(0.55, 0.55)
    mat.name = 'ShopPaving'
    // (item 2011) the slab under the roof over the recycling, a hair over it, as it is dry: shown while the rest is wet; the drops off the roof's edge wet it a hand in
    const [rx0, rz0, rx1] = roofOver(plan), back = Math.min(...plan.slab.map((r) => r[3])) - 0.002, d: Rect = [rx0 + DRY_IN, rz0 + DRY_IN, rx1 - DRY_IN, back], y = SLAB_Y + 0.0012
    const under = new Mesh()
    under.quad([d[0], y, d[3]], [d[2], y, d[3]], [d[2], y, d[1]], [d[0], y, d[1]], UP, [uv(slab, d[0], d[3]), uv(slab, d[2], d[3]), uv(slab, d[2], d[1]), uv(slab, d[0], d[1])])
    const dryMat = mat.clone()
    dryMat.polygonOffset = true; dryMat.polygonOffsetFactor = dryMat.polygonOffsetUnits = -1
    return { geo: m.done(), mat, tex, nrm, dryGeo: under.done(), dryMat }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => () => { if (made) { made.geo.dispose(); made.mat.dispose(); made.tex.dispose(); made.nrm.dispose(); made.dryGeo.dispose(); made.dryMat.dispose() } }, [made])
  // (darker as it's wet, as the earth and the gravel are)
  // (item 2011: but for what's under the roof over the recycling: dry whatever the weather)
  const wet = useRef(-1), dry = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (!made || Math.abs(GROUND_WET.k - wet.current) < 1e-3) return
    wet.current = GROUND_WET.k
    const k = GROUND_WET.k
    made.mat.color.setRGB(1 - 0.36 * k, 1 - 0.35 * k, 1 - 0.32 * k)
    if (dry.current) dry.current.visible = k > 0.01
  })
  if (!made) return null
  return (
    <>
      <mesh name="shop-paving" geometry={made.geo} material={made.mat} receiveShadow raycast={NO_RAY} />
      <mesh ref={dry} name="paving-dry" visible={false} geometry={made.dryGeo} material={made.dryMat} receiveShadow raycast={NO_RAY} />
    </>
  )
})
