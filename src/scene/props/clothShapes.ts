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
const SHAPES = [hung, flat, soak, roll, waistF, waistM, pan] as const
/** which is which, in a mix of them */
export const CLOTH_SHAPE = { hung: 0, flat: 1, soak: 2, roll: 3, waistF: 4, waistM: 5, pan: 6 } as const
export const newMix = () => new Float32Array(SHAPES.length)

/** the two kinds' pictures side by side: a bar cloth (台ふき), blue with fine waves and white bands at its ends (item 1216: white, it wasn't seen on the pale
 * wood beside the paper); a floor cloth (雑巾), unbleached cotton stitched in indigo round its edge and corner to corner */
const ART = (() => {
  if (typeof document === 'undefined') return null
  const n = 128, c = document.createElement('canvas')
  c.width = n * 2
  c.height = n
  const g = c.getContext('2d')!
  g.fillStyle = '#4a86c2'
  g.fillRect(0, 0, n, n)
  g.lineWidth = 1.7
  g.strokeStyle = 'rgba(224,240,255,0.42)'
  for (let y = 4; y < n + 4; y += 9) {
    g.beginPath()
    for (let x = 0; x <= n; x += 2) g.lineTo(x, y + Math.sin((x / 16) * Math.PI) * 2.2)
    g.stroke()
  }
  g.fillStyle = '#f2f5f4'
  for (const [y, h] of [[8, 8], [20, 3], [n - 16, 8], [n - 23, 3]]) g.fillRect(0, y, n, h)
  g.fillStyle = 'rgba(24,52,92,0.5)'
  for (const [x, y, w, h] of [[0, 0, n, 3], [0, n - 3, n, 3], [0, 0, 3, n], [n - 3, 0, 3, n]]) g.fillRect(x, y, w, h)
  g.save()
  g.beginPath()
  g.rect(n, 0, n, n)
  g.clip()
  g.fillStyle = '#ece6d6'
  g.fillRect(n, 0, n, n)
  g.strokeStyle = 'rgba(150,134,104,0.2)'
  g.lineWidth = 1
  for (let k = 2; k < n; k += 4) { g.beginPath(); g.moveTo(n + k, 0); g.lineTo(n + k, n); g.moveTo(n, k); g.lineTo(n * 2, k); g.stroke() }
  g.strokeStyle = '#3c5a8c'
  g.lineWidth = 2.6
  g.setLineDash([7, 4.5])
  for (const i of [8, 17]) g.strokeRect(n + i, i, n - i * 2, n - i * 2)
  g.beginPath()
  for (const [x0, x1] of [[20, n - 20], [n - 20, 20]]) { g.moveTo(n + x0, 20); g.lineTo(n + x1, n - 20) }
  g.stroke()
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
})()
export const CLOTH_MAT = new THREE.MeshToonMaterial({ vertexColors: true, ...(ART ? { map: ART } : {}) })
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
/** a cloth's look over its picture: a little browner the more it's wiped since it was washed, darker the wetter */
function paint(to: Float32Array, from: number, n: number, used: number, wet: number) {
  const u = Math.min(1, used / CLOTH_MUST), r = (1 - 0.1 * u) * (1 - 0.5 * wet), g = (1 - 0.15 * u) * (1 - 0.48 * wet), b = (1 - 0.24 * u) * (1 - 0.44 * wet)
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
export interface ClothMesh { mesh: THREE.Mesh; mix: Float32Array; was: Float32Array; used: number; wet: number }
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
  return { mesh, mix: newMix(), was: newMix().fill(-1), used: -1, wet: -1 }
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
    paint(at.color.array as Float32Array, 0, POINTS, used, wet)
    at.color.needsUpdate = true
  }
}

/** a peg of the rack's (its own frame): where its cloth's held, how its cloth's turned, its size and which way round (no two alike) */
export interface Peg { at: THREE.Vector3; turn: number; size: number; flip: boolean; kind: ClothKind }
/** the cloths on their pegs, one draw: each its points and its tape's loop round the peg; one that's out has its points all in one place */
export interface ClothRack { geo: THREE.BufferGeometry; home: Float32Array; shown: boolean[]; used: number[]; wet: number[] }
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
  return { geo, home: pos.slice(), shown: pegs.map(() => true), used: pegs.map(() => 0), wet: pegs.map(() => 0) }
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
    paint(r.geo.attributes.color.array as Float32Array, k * EACH, EACH, used, wet)
    r.geo.attributes.color.needsUpdate = true
  }
}
