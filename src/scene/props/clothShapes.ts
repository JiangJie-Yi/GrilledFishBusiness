import * as THREE from 'three'
import { CLOTH_MUST, type ClothKind } from '@/game/service/barCloth'

/*
 * (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」) The shop's cloths as they're drawn: one
 * closed thin sheet (6 rings along it, 8 points round each, its ends filled in strips: 92 triangles) whatever it's doing, so it goes from one
 * shape into the next point by point: hung from its peg or from a hand, folded flat under a palm, open in the sink's water, wrung up into a roll,
 * tucked in at a waist, over the back of a dustpan. All in a figure's own units (StaffFigure's, the hand's middle at the origin of the shapes a
 * hand has); the rack draws them as big as a figure does (dining/clothHooks). One picture and one material for all of them (a cloth's own look, how
 * used and how wet it is, in its points' colours): the six on their pegs are one draw.
 */
const RINGS = 6, ROUND = 8, POINTS = RINGS * ROUND
/** across it, each point of a ring: its left edge, its front's three, its right edge, its back's three; and which of its five lines that's on */
const ACROSS = [-1, -0.5, 0, 0.5, 1, 0.5, 0, -0.5], LINE = [0, 1, 2, 3, 4, 3, 2, 1]
/** its triangles: round between each ring and the next, its two ends */
const FACES = (() => {
  const f: number[] = []
  for (let j = 0; j < RINGS - 1; j++) for (let i = 0; i < ROUND; i++) {
    const a = j * ROUND + i, b = a + ROUND, n = (i + 1) % ROUND
    f.push(a, b, (j + 1) * ROUND + n, a, (j + 1) * ROUND + n, j * ROUND + n)
  }
  const end = [[0, 1, 7], [1, 2, 6], [1, 6, 7], [2, 3, 5], [2, 5, 6], [3, 4, 5]], last = (RINGS - 1) * ROUND
  for (const [a, b, c] of end) f.push(a, b, c, last + a, last + c, last + b)
  return f
})()
const smooth = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c) }

type V3 = readonly [number, number, number]
const RIGHT: V3 = [1, 0, 0], UP: V3 = [0, 1, 0], AHEAD: V3 = [0, 0, 1]
/** a ring of a shape: its middle, the way across it and out from its front, half its width, and how far out from its middle its front's and its back's
 * points are on each of its lines (its two edges one point each: the front's). (The way across by the way along it is minus the way out) */
function ring(out: Float32Array, j: number, mid: V3, across: V3, from: V3, w: number, front: readonly number[], back: readonly number[]) {
  for (let i = 0; i < ROUND; i++) {
    const l = LINE[i], s = ACROSS[i] * w, d = i <= 4 ? front[l] : back[l], at = (j * ROUND + i) * 3
    for (let k = 0; k < 3; k++) out[at + k] = mid[k] + across[k] * s + from[k] * d
  }
}
const shapeOf = (draw: (p: Float32Array) => void) => { const p = new Float32Array(POINTS * 3); draw(p); return p }

/** hung by its middle from a hand or a peg: gathered where it's held, its folds opening out down it, its hem uneven */
const HUNG_FROM = 0.012, HUNG_LONG = 0.19, HEM = [0.002, -0.006, 0.001, -0.004, 0.004]
const hung = shapeOf((p) => {
  ;[0, 0.12, 0.32, 0.55, 0.78, 1].forEach((v, j) => {
    const deep = 0.003 + 0.01 * v, t = 0.01 * (1 - v) ** 2 + 0.003, fold = [0.1, 0.9, -0.9, 0.8, -0.3].map((f) => f * deep)
    ring(p, j, [0, -HUNG_FROM - HUNG_LONG * v, 0], RIGHT, AHEAD, 0.015 + 0.031 * smooth(1.15 * v), fold.map((f, l) => (l % 4 ? f + t : f)), fold.map((f) => f - t))
  })
  for (let i = 0; i < ROUND; i++) p[((RINGS - 1) * ROUND + i) * 3 + 1] += HEM[LINE[i]]
})
/** folded flat under the palm: its middle this far under the hand's (guestbar/service's CLOTH_UNDER), long before them, as thick as a folded towel */
export const FLAT_UNDER = 0.0571
const flat = shapeOf((p) => {
  ;[[-0.1035, 0.07, 0.0035], [-0.09, 0.079, 0.0073], [-0.035, 0.079, 0.0068], [0.03, 0.079, 0.0073], [0.09, 0.079, 0.0073], [0.1035, 0.07, 0.0035]].forEach(([z, w, t], j) =>
    ring(p, j, [0, -FLAT_UNDER, z], RIGHT, UP, w, [0, t, t * 0.8, t, 0], [0, -t, -t, -t, 0]))
})
/** open in the water between the two hands, its middle down in it between them, rumpled */
const soak = shapeOf((p) => {
  ;[-0.1, -0.062, -0.022, 0.02, 0.06, 0.1].forEach((x, j) => {
    const r = j % 2 ? 1 : -1, fold = [0.004, -0.006, 0.007, -0.005, 0.003].map((f) => f * r)
    ring(p, j, [x, -0.035 - 0.028 * (1 - (x / 0.1) ** 2), 0], [0, 0, -1], UP, 0.085 - 0.006 * (j % 2), fold.map((f, l) => (l % 4 ? f + 0.004 : f)), fold.map((f) => f - 0.004))
  })
})
/** wrung up into a roll between the two hands, its ridges twisted round it */
const ROLL_LONG = 0.1, ROLL_R = 0.019, ROLL_TWIST = 2.2
const roll = shapeOf((p) => {
  for (let j = 0; j < RINGS; j++) {
    const u = (j / (RINGS - 1)) * 2 - 1, r = ROLL_R * (1 - 0.25 * u ** 4)
    for (let i = 0; i < ROUND; i++) {
      const a = (Math.PI / 4) * i + (ROLL_TWIST / 2) * u, q = r * (i % 2 ? 0.78 : 1), at = (j * ROUND + i) * 3
      p[at] = u * ROLL_LONG; p[at + 1] = q * Math.sin(a); p[at + 2] = q * Math.cos(a)
    }
  }
})

/** a server's body, how far out its sides' middles are at a height (both outfits the same, measured: a lathe of 16 sides, a corner every 22.5 degrees) */
const sideOut = (y: number) => 0.98079 * (y < 0.2109 ? 0.2219 + 0.36 * (y - 0.12) : y < 0.2974 ? 0.2554 + 0.085 * (y - 0.22) : 0.2575 - 0.198 * (y - 0.32))
/** their widest there: what's hung down over it hangs straight from it */
const WIDEST = 0.2974
/** the side of it the cloth's on: on their right, toward their back (about the upright from straight ahead), clear of the hand as it swings */
const WAIST_TURN = THREE.MathUtils.degToRad(123.75)
/** tucked in at the waist: into the top of a kimono's obi, or behind a samue's apron cord; over that, and down them. `top`, where it goes in */
const waistAt = (top: number, rings: readonly number[]) => {
  const out = sideOut(top), wide = [0.026, 0.03, 0.032, 0.036, 0.042, 0.044], proud = [0, 0.005, 0.008, 0.0075, 0.009, 0.01]
  return shapeOf((p) => rings.forEach((dy, j) => {
    const y = top + dy, at = (y < WIDEST && top > WIDEST ? sideOut(WIDEST) : sideOut(y)) - out
    if (!j) ring(p, j, [0, dy, at - 0.006], RIGHT, AHEAD, wide[j], [0, 0.002, 0.002, 0.002, 0], [0, -0.002, -0.002, -0.002, 0])
    else ring(p, j, [0, dy, at], RIGHT, AHEAD, wide[j], [-0.001, proud[j] * 1.15, proud[j] * 0.7, proud[j] * 1.25, -0.001], [0, -0.003, -0.003, -0.003, 0])
  }))
}
export interface WaistPlace {
  /** where the cloth goes in and which way its front is (the figure's frame) */
  at: THREE.Vector3; turn: number
  /** the hand's middle on it: how far round them, how far out, how high */
  round: number; out: number; up: number
}
const placeAt = (top: number): WaistPlace => ({ at: new THREE.Vector3(Math.sin(WAIST_TURN) * sideOut(top), top, Math.cos(WAIST_TURN) * sideOut(top)), turn: WAIST_TURN,
  round: WAIST_TURN, out: sideOut(top) + 0.06, up: top - 0.01 })
const TOP_F = 0.357, TOP_M = 0.318
/** where a server's cloth is kept: a kimono's, a samue's */
export const WAIST = { f: placeAt(TOP_F), m: placeAt(TOP_M) }
const waistF = waistAt(TOP_F, [0.006, 0.003, -0.022, -0.0596, -0.146, -0.18])
const waistM = waistAt(TOP_M, [0.006, 0.003, -0.0206, -0.06, -0.1071, -0.15])
/** over a dustpan's back on its left (the pan's frame, StaffFigure's makeDustpan), clear of its grip and of the broom laid over its right */
const pan = shapeOf((p) => {
  const way: [number, number][] = [[0.012, -0.0432], [0.034, -0.0444], [0.0471, -0.047], [0.0471, -0.053], [0.032, -0.0556], [0.008, -0.0575]]
  way.forEach(([y, z], j) => {
    const a = way[Math.max(0, j - 1)], b = way[Math.min(way.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    ring(p, j, [-0.033, y, z], [-1, 0, 0], [0, -(b[1] - a[1]) / l, (b[0] - a[0]) / l], 0.023, [0, 0.002, 0.002, 0.002, 0], [0, -0.002, -0.002, -0.002, 0])
  })
})
/** (item 1718, the owner's 「抹布樣式要升級」) folded flat under the palm as it's pushed along: bunched up before and behind the hand, a ridge each side of
 * it and its ends curled up off what it's on; flat under the palm itself (as `flat` there), so the hand on it stays where it was. Its underside no lower
 * than flat's: it goes on no further into what it wipes */
const rub = shapeOf((p) => {
  ;[[-0.084, 0.06, 0.004, 0.0068], [-0.07, 0.073, 0.0012, 0.0112], [-0.03, 0.079, 0, 0.0068], [0.026, 0.079, 0, 0.0073], [0.068, 0.072, 0.0014, 0.0118], [0.086, 0.062, 0.0046, 0.0066]].forEach(([z, w, up, t], j) => {
    const b = Math.min(t, 0.0073)
    ring(p, j, [0, -FLAT_UNDER + up, z], RIGHT, UP, w, [0, t * 1.25, t * 0.75, t * 1.15, 0], [0, -b, -b, -b, 0])
  })
})
const SHAPES = [hung, flat, soak, roll, waistF, waistM, pan, rub] as const
/** which is which, in a mix of them */
export const CLOTH_SHAPE = { hung: 0, flat: 1, soak: 2, roll: 3, waistF: 4, waistM: 5, pan: 6, rub: 7 } as const
export const newMix = () => new Float32Array(SHAPES.length)

/** (item 1718, the owner's 「抹布樣式要升級」: it was a flat blue sheet, a blue plastic plate on the board) the two kinds' pictures side by side, drawn on a
 * 128 a side and put down at twice that: a bar cloth (台ふき), the absorbent cotton ones of a Taiwanese shop: blue in a twill, a check of paler threads
 * through it, white bands at its ends (item 1216: white, it wasn't seen on the pale wood beside the paper), bound round in navy tape and stitched along
 * it; a floor cloth (雑巾), unbleached cotton, its weave, bound in a faded green, stitched in indigo round its edge and corner to corner, a stain or two.
 * Over both, the creases of a cloth that's been wrung and used: a few long soft shadows painted in, and the same in its bumps (BUMP) */
const ART_N = 128, ART_K = 2
/** where each kind's creases run, in its 128 (from, bend, to; and dark or light) */
const CREASES: Record<ClothKind, [number, number, number, number, number, number, boolean][]> = {
  table: [[6, 30, 60, 42, 122, 26, true], [10, 86, 70, 70, 120, 98, false], [30, 4, 44, 60, 58, 124, true], [84, 10, 92, 64, 80, 122, false], [4, 58, 64, 66, 124, 60, true], [96, 20, 70, 50, 104, 110, true]],
  floor: [[4, 40, 54, 26, 124, 46, true], [8, 94, 64, 84, 122, 104, true], [40, 6, 30, 64, 46, 122, false], [90, 4, 104, 70, 86, 124, true], [6, 66, 70, 58, 122, 74, false]],
}
/** a kind's cloth drawn into its square (`x0`, in the 128s), as its colours (`bump` false) or as its heights, white the higher (`bump` true) */
function drawCloth(g: CanvasRenderingContext2D, x0: number, kind: ClothKind, bump: boolean) {
  const n = ART_N, table = kind === 'table'
  g.save()
  g.beginPath()
  g.rect(x0, 0, n, n)
  g.clip()
  g.translate(x0, 0)
  g.fillStyle = bump ? '#808080' : table ? '#3d7cbd' : '#e4dccb'
  g.fillRect(0, 0, n, n)
  // (its weave: a twill's fine diagonals, the light and the dark in turn)
  g.lineWidth = 0.5
  for (let k = -n, i = 0; k < n; k += 1.5, i++) {
    g.strokeStyle = bump ? (i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)') : table ? (i % 2 ? 'rgba(160,200,240,0.16)' : 'rgba(10,30,70,0.14)') : (i % 2 ? 'rgba(255,252,240,0.22)' : 'rgba(120,104,76,0.14)')
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + n, n); g.stroke()
  }
  if (table) {
    // (the check: a paler thread's band each way, a darker one by it)
    for (let a = 9; a < n; a += 16) for (const [o, w, c, b] of [[0, 2.2, 'rgba(214,232,252,0.34)', 'rgba(255,255,255,0.12)'], [2.6, 0.8, 'rgba(16,40,86,0.3)', 'rgba(0,0,0,0.08)']] as const) {
      g.fillStyle = bump ? b : c
      g.fillRect(a + o, 0, w, n)
      g.fillRect(0, a + o, n, w)
    }
    // (its white bands at the ends, the twill still through them)
    g.fillStyle = bump ? 'rgba(255,255,255,0.1)' : 'rgba(244,247,248,0.9)'
    for (const [y, h] of [[8, 8], [20, 3], [n - 16, 8], [n - 23, 3]]) g.fillRect(0, y, n, h)
  } else {
    g.strokeStyle = bump ? 'rgba(255,255,255,0.12)' : 'rgba(150,134,104,0.22)'
    g.lineWidth = 0.6
    for (let k = 2; k < n; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, n); g.moveTo(0, k); g.lineTo(n, k); g.stroke() }
    if (!bump) for (const [x, y, r] of [[34, 78, 13], [92, 36, 9], [70, 100, 7]]) {
      const s = g.createRadialGradient(x, y, 0, x, y, r)
      s.addColorStop(0, 'rgba(150,118,70,0.16)'); s.addColorStop(1, 'rgba(150,118,70,0)')
      g.fillStyle = s
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }
  // (the creases: soft, long)
  g.filter = `blur(${bump ? 4 : 3}px)`
  for (const [ax, ay, bx, by, cx, cy, dark] of CREASES[kind]) {
    g.strokeStyle = bump ? (dark ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.42)') : dark ? (table ? 'rgba(6,24,60,0.16)' : 'rgba(90,70,40,0.13)') : 'rgba(255,255,255,0.1)'
    g.lineWidth = dark ? 5 : 7
    g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(bx, by, cx, cy); g.stroke()
  }
  g.filter = 'none'
  // (bound round in tape, raised a little, stitched along its inner edge)
  const tape = table ? 3.6 : 3
  g.strokeStyle = bump ? 'rgba(255,255,255,0.55)' : table ? '#1f3d6e' : '#7f9286'
  g.lineWidth = tape
  g.strokeRect(tape / 2, tape / 2, n - tape, n - tape)
  if (bump) { g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.7; g.strokeRect(tape + 0.4, tape + 0.4, n - 2 * tape - 0.8, n - 2 * tape - 0.8) }
  g.setLineDash([2.6, 1.6])
  g.lineWidth = 0.8
  g.strokeStyle = bump ? 'rgba(0,0,0,0.5)' : table ? 'rgba(226,236,250,0.8)' : 'rgba(240,236,222,0.8)'
  g.strokeRect(tape / 2, tape / 2, n - tape, n - tape)
  if (!table) {
    g.strokeStyle = bump ? 'rgba(0,0,0,0.45)' : '#3c5a8c'
    g.lineWidth = 2.2
    g.setLineDash([5.5, 3.2])
    for (const i of [9, 17]) g.strokeRect(i, i, n - i * 2, n - i * 2)
    g.beginPath()
    for (const [a, b] of [[20, n - 20], [n - 20, 20]]) { g.moveTo(a, 20); g.lineTo(b, n - 20) }
    g.stroke()
  }
  g.setLineDash([])
  g.restore()
}
const artCanvas = (bump: boolean) => {
  const c = document.createElement('canvas')
  c.width = ART_N * 2 * ART_K
  c.height = ART_N * ART_K
  const g = c.getContext('2d', { willReadFrequently: bump })!
  g.scale(ART_K, ART_K)
  drawCloth(g, 0, 'table', bump)
  drawCloth(g, ART_N, 'floor', bump)
  return c
}
const ART = (() => {
  if (typeof document === 'undefined') return null
  const t = new THREE.CanvasTexture(artCanvas(false))
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
})()
/** its bumps as a normal map: each pixel's slope across and up its heights (the picture's up its v) */
const BUMP = (() => {
  if (typeof document === 'undefined') return null
  const c = artCanvas(true), w = c.width, h = c.height, src = c.getContext('2d')!.getImageData(0, 0, w, h).data
  const out = new ImageData(w, h), d = out.data, k = 2.2 / 255
  const at = (x: number, y: number) => src[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * k, ny = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255
  }
  const o = document.createElement('canvas')
  o.width = w
  o.height = h
  o.getContext('2d')!.putImageData(out, 0, 0)
  const t = new THREE.CanvasTexture(o)
  t.anisotropy = 4
  return t
})()
export const CLOTH_MAT = new THREE.MeshToonMaterial({ vertexColors: true, ...(ART ? { map: ART } : {}), ...(BUMP ? { normalMap: BUMP, normalScale: new THREE.Vector2(0.9, 0.9) } : {}) })
/** a kind's picture across (its left to its right), a hair in from the other's */
const artFrom = (kind: ClothKind) => (kind === 'table' ? 0.004 : 0.504), ART_WIDE = 0.492

/** a cloth's points' normals: each the sum of its triangles' */
function normals(pos: Float32Array, out: Float32Array) {
  out.fill(0)
  for (let f = 0; f < FACES.length; f += 3) {
    const a = FACES[f] * 3, b = FACES[f + 1] * 3, c = FACES[f + 2] * 3
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    out[a] += x; out[a + 1] += y; out[a + 2] += z
    out[b] += x; out[b + 1] += y; out[b + 2] += z
    out[c] += x; out[c + 1] += y; out[c + 2] += z
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1
    out[i] /= l; out[i + 1] /= l; out[i + 2] /= l
  }
}
/** a cloth's look over its picture: a little browner the more it's wiped since it was washed, darker the wetter; and (item 1718) wet, its own colour the
 * deeper for it, as wet cotton's is: a bar cloth's blue the bluer, a floor cloth's the greyer brown */
const WET: Record<ClothKind, readonly [number, number, number]> = { table: [0.5, 0.42, 0.22], floor: [0.36, 0.38, 0.42] }
function paint(to: Float32Array, from: number, n: number, used: number, wet: number, kind: ClothKind) {
  const u = Math.min(1, used / CLOTH_MUST), d = WET[kind], r = (1 - 0.1 * u) * (1 - d[0] * wet), g = (1 - 0.15 * u) * (1 - d[1] * wet), b = (1 - 0.24 * u) * (1 - d[2] * wet)
  for (let i = from; i < from + n; i++) { to[i * 3] = r; to[i * 3 + 1] = g; to[i * 3 + 2] = b }
}

/** a cloth someone has, as whoever moves them has it (GuestBar3D, on their userData); StaffFigure draws it, where their hands are drawn */
export interface HeldCloth {
  /** how many places it's wiped since it was washed, and how wet it is (0..1) */
  used: number; wet: number
  /** 0 where it's kept (a bar cloth tucked in at their waist, a floor cloth over the dustpan's back) .. 1 in the right hand */
  k: number
  /** how far the right hand's on its way to it at their waist */
  at: number
  /** in the hand, the share of it folded flat under the palm; open in the water, or wrung up, between both hands; the rest of it hangs */
  flat: number; soak: number; roll: number
  /** how far it's turned about the upright */
  turn: number
}
export const newHeld = (): HeldCloth => ({ used: 0, wet: 0, k: 0, at: 0, flat: 0, soak: 0, roll: 0, turn: 0 })

/** one a figure has: its own points, written again only as its shape or its look changes */
export interface ClothMesh { mesh: THREE.Mesh; kind: ClothKind; mix: Float32Array; was: Float32Array; used: number; wet: number
  /** (item 1718) where the hand it's under was last frame, and how bunched up it is under it (0..1): it bunches as the hand pushes it along */
  last: THREE.Vector3; rub: number }
export function makeCloth(kind: ClothKind): ClothMesh {
  const g = new THREE.BufferGeometry(), uv = new Float32Array(POINTS * 2)
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < ROUND; i++) { const k = (j * ROUND + i) * 2; uv[k] = artFrom(kind) + ART_WIDE * (ACROSS[i] + 1) / 2; uv[k + 1] = 1 - j / (RINGS - 1) }
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(POINTS * size).fill(1), size).setUsage(THREE.DynamicDrawUsage))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(FACES)
  // (round every shape it takes, for the camera to leave it out by)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.08, 0), 0.24)
  const mesh = new THREE.Mesh(g, CLOTH_MAT)
  mesh.name = `cloth-${kind}`
  mesh.visible = false
  mesh.receiveShadow = true
  mesh.raycast = () => {}
  return { mesh, kind, mix: newMix(), was: newMix().fill(-1), used: -1, wet: -1, last: new THREE.Vector3(), rub: 0 }
}
/** drawn as its `mix` of the shapes has it (shares adding up to one), and as used and as wet as it is */
export function setCloth(c: ClothMesh, used: number, wet: number) {
  const at = c.mesh.geometry.attributes
  let moved = false
  for (let s = 0; s < SHAPES.length; s++) if (Math.abs(c.mix[s] - c.was[s]) > 1e-3 || (c.mix[s] !== c.was[s] && (c.mix[s] === 0 || c.mix[s] === 1))) { moved = true; break }
  if (moved) {
    const p = at.position as THREE.BufferAttribute, n = at.normal as THREE.BufferAttribute, to = p.array as Float32Array
    to.fill(0)
    for (let s = 0; s < SHAPES.length; s++) {
      const k = (c.was[s] = c.mix[s]), from = SHAPES[s]
      if (k) for (let i = 0; i < to.length; i++) to[i] += from[i] * k
    }
    normals(to, n.array as Float32Array)
    p.needsUpdate = n.needsUpdate = true
  }
  if (used !== c.used || Math.abs(wet - c.wet) > 0.02) {
    c.used = used
    c.wet = wet
    paint(at.color.array as Float32Array, 0, POINTS, used, wet, c.kind)
    at.color.needsUpdate = true
  }
}

/** a peg of the rack's (its own frame): where its cloth's held, how its cloth's turned, its size and which way round (no two alike) */
export interface Peg { at: THREE.Vector3; turn: number; size: number; flip: boolean; kind: ClothKind }
/** the cloths on their pegs, one draw: each its points and its tape's loop round the peg; one that's out has its points all in one place */
export interface ClothRack { geo: THREE.BufferGeometry; home: Float32Array; kinds: ClothKind[]; shown: boolean[]; used: number[]; wet: number[] }
/** the loop it hangs by: a strip up each side of the hook's iron and over it, its ends in the cloth's gathers (6 triangles, facing out) */
const LOOP = [[-0.0098, -0.016], [-0.0098, 0.0087], [0.0098, 0.0087], [0.0098, -0.016], [-0.0056, -0.016], [-0.0056, 0.0045], [0.0056, 0.0045], [0.0056, -0.016]]
const LOOP_FACES = [0, 4, 1, 4, 5, 1, 1, 5, 2, 5, 6, 2, 2, 6, 3, 6, 7, 3]
const EACH = POINTS + LOOP.length
export function makeRack(pegs: readonly Peg[], scale: number): ClothRack {
  const n = pegs.length, pos = new Float32Array(n * EACH * 3), nor = new Float32Array(n * EACH * 3), uv = new Float32Array(n * EACH * 2), idx: number[] = []
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), own = new Float32Array(POINTS * 3)
  normals(hung, own)
  pegs.forEach((peg, k) => {
    const from = k * EACH, side = peg.flip ? -1 : 1
    q.setFromAxisAngle(v.set(0, 1, 0), peg.turn)
    for (let i = 0; i < EACH; i++) {
      const cloth = i < POINTS, l = LOOP[i - POINTS]
      v.set(side * (cloth ? hung[i * 3] : l[0]), cloth ? hung[i * 3 + 1] : l[1], cloth ? hung[i * 3 + 2] : 0).multiplyScalar(scale * (cloth ? peg.size : 1)).applyQuaternion(q).add(peg.at).toArray(pos, (from + i) * 3)
      v.set(cloth ? side * own[i * 3] : 0, cloth ? own[i * 3 + 1] : 0, cloth ? own[i * 3 + 2] : 1).applyQuaternion(q).toArray(nor, (from + i) * 3)
      // (the tape the white of a bar cloth's end band)
      uv[(from + i) * 2] = cloth ? artFrom(peg.kind) + ART_WIDE * (ACROSS[i % ROUND] + 1) / 2 : 0.25
      uv[(from + i) * 2 + 1] = cloth ? 1 - Math.floor(i / ROUND) / (RINGS - 1) : 1 - 12 / 128
    }
    const put = (f: readonly number[], add: number) => { for (let t = 0; t < f.length; t += 3) idx.push(from + add + f[t], from + add + f[t + (side > 0 ? 1 : 2)], from + add + f[t + (side > 0 ? 2 : 1)]) }
    put(FACES, 0)
    put(LOOP_FACES, POINTS)
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * EACH * 3).fill(1), 3))
  geo.setIndex(idx)
  geo.computeBoundingSphere()
  return { geo, home: pos.slice(), kinds: pegs.map((p) => p.kind), shown: pegs.map(() => true), used: pegs.map(() => 0), wet: pegs.map(() => 0) }
}
/** a peg's cloth on it or out, and as used and as wet as it is */
export function setPeg(r: ClothRack, k: number, shown: boolean, used: number, wet: number) {
  const from = k * EACH * 3
  if (shown !== r.shown[k]) {
    r.shown[k] = shown
    const p = r.geo.attributes.position as THREE.BufferAttribute, to = p.array as Float32Array
    for (let i = from; i < from + EACH * 3; i += 3) for (let a = 0; a < 3; a++) to[i + a] = r.home[shown ? i + a : from + a]
    p.needsUpdate = true
  }
  if (used !== r.used[k] || Math.abs(wet - r.wet[k]) > 0.01 || (!wet && r.wet[k])) {
    r.used[k] = used
    r.wet[k] = wet
    paint(r.geo.attributes.color.array as Float32Array, k * EACH, EACH, used, wet, r.kinds[k])
    r.geo.attributes.color.needsUpdate = true
  }
}

/**
 * (item 1718, the owner's 「抹布樣式要升級」: the boss's left lying on his board was a rounded box, a blue plastic plate) one folded and laid down on what it's
 * on: a towel folded in three, `w` along its folds, `d` across them, `t` high (its middle where its middle's to be, its underside half a millimetre over
 * where its foot's to be: never in what it's on, nor in its face's plane). Seen across: its fold rounded on its far side (+z); on its near side its three
 * layers' edges in steps, the top one's in from the middle one's, that one's in from the bottom one's; its top's middle risen in a crease across it, its
 * top layer's corners curled up off the one under it (the one at -x the more), its edges not quite straight. Cut across in four places (13 points round,
 * 100 triangles: its two ends filled by ear-clipping, no fan into one point). Its picture the kind's own, its top layer's end band by its top edge, the
 * other end's by its layers' edges; as wet as `wet` is (in its points' colours: CLOTH_MAT's, the picture and the creases the hooks' and the hands' have)
 */
const FOOT = 0.0005
export function foldedCloth(kind: ClothKind, w: number, t: number, d: number, wet: number): THREE.BufferGeometry {
  const h = d / 2, L = t / 3, r = t / 2, s = Math.min(0.13 * d, 2.4 * t), bump = 0.08 * t
  // (round it: the top layer's edge, along its top, over its fold, back along its underside; then up its near side over the layers' steps)
  const A: [number, number][] = [[-h + s, t / 2 - 0.5 * L], [-h + s + 0.6 * L, t / 2], [-0.1 * h, t / 2 + bump], [h - r, t / 2], [h - 0.29 * r, t / 2 - 0.29 * r], [h, 0], [h - 0.29 * r, -t / 2 + 0.29 * r], [h - r, -t / 2], [-h, -t / 2]]
  const B: [number, number][] = [[-h, -t / 2], [-h, -t / 2 + L], [-h + s / 2, -t / 2 + L], [-h + s / 2, t / 2 - L], [-h + s, t / 2 - L], [-h + s, t / 2 - 0.5 * L]]
  /** which points are the top layer's, which the middle one's: they're lifted at the corners */
  const TOP_A = [1, 1, 0.5, 0, 0, 0, 0, 0, 0], TOP_B = [0, 0, 0, 0.35, 1, 1]
  const XS = [-0.5, -1 / 6, 1 / 6, 0.5]
  /** each cut: how far its top layer's curled up (of t), its crease's rise (of t) and where across (of h), its top layer's edge in or out (of s), its fold out */
  const CUT = [[0.24, 0, 0, 0.12, -0.01], [0.02, 0.12, -0.08, -0.12, 0.015], [0, -0.06, 0.1, 0.1, 0], [0.13, 0, 0, -0.05, 0.01]]
  const un = 3 * d, arc = (l: [number, number][]) => l.map((_, i) => l.slice(1, i + 1).reduce((a, p, k) => a + Math.hypot(p[0] - l[k][0], p[1] - l[k][1]), 0))
  const vA = arc(A).map((a) => 0.975 - a / un), vB = arc(B).map((a) => 0.02 + a / un)
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  const u0 = artFrom(kind), at = (z: number, y: number, top: number, c: number, edge: boolean, fold: boolean, crest: boolean) => {
    const [lift, rise, along, inOut, out] = CUT[c]
    return [z + (edge ? inOut * s : 0) + (crest ? along * h : 0) + (fold ? out * h : 0), y + top * lift * t + (crest ? rise * t : 0) + (c === 3 && fold && y > 0 ? 0.06 * t : 0)]
  }
  const put = (l: [number, number][], v: number[], top: number[], edgeOf: (i: number) => boolean, foldOf: (i: number) => boolean, crestAt: number) => {
    const from = pos.length / 3
    XS.forEach((f, c) => l.forEach(([z, y], i) => {
      const [zz, yy] = at(z, y, top[i], c, edgeOf(i), foldOf(i), i === crestAt)
      pos.push(f * w, yy + FOOT, zz)
      uv.push(u0 + ART_WIDE * (f + 0.5), v[i])
    }))
    const n = l.length
    for (let c = 0; c < XS.length - 1; c++) for (let i = 0; i < n - 1; i++) {
      const a = from + c * n + i, b = a + 1, a2 = a + n, b2 = b + n
      idx.push(a, b, b2, a, b2, a2)
    }
  }
  put(A, vA, TOP_A, (i) => i <= 1, (i) => i >= 3 && i <= 6, 2)
  put(B, vB, TOP_B, (i) => i >= 4, () => false, -1)
  // (its two ends: the points round it once, filled in)
  const ring = [...A.slice(0, -1).map((p, i) => ({ p, top: TOP_A[i], edge: i <= 1, fold: i >= 3 && i <= 6, crest: i === 2, v: vA[i] })),
    ...B.slice(0, -1).map((p, i) => ({ p, top: TOP_B[i], edge: i >= 4, fold: false, crest: false, v: vB[i] }))]
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(({ p }) => new THREE.Vector2(p[0], p[1])), [])
  for (const c of [0, XS.length - 1]) {
    const from = pos.length / 3, f = XS[c]
    for (const q of ring) {
      const [zz, yy] = at(q.p[0], q.p[1], q.top, c, q.edge, q.fold, q.crest)
      pos.push(f * w, yy + FOOT, zz)
      uv.push(u0 + ART_WIDE * (f + 0.5), q.v)
    }
    for (const [a, b, e] of tris) {
      // (facing out of its end)
      const ax = pos[(from + a) * 3 + 2], ay = pos[(from + a) * 3 + 1], bx = pos[(from + b) * 3 + 2], by = pos[(from + b) * 3 + 1], ex = pos[(from + e) * 3 + 2], ey = pos[(from + e) * 3 + 1]
      const cross = (by - ay) * (ex - ax) - (bx - ax) * (ey - ay)
      if ((cross > 0) === (f > 0)) idx.push(from + a, from + b, from + e)
      else idx.push(from + a, from + e, from + b)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const col = new Float32Array(pos.length)
  paint(col, 0, pos.length / 3, 0, wet, kind)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
