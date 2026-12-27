/**
 * The cut side of the ground the shop stands on (item 2017, the owner's 「這邊厚度在均勻加深，甚至可以看到一些管線或是化石，增加趣味感」): it was a skirt a
 * hand high, its foot going up and down (item 1083); now a block cut out clean, as deep all round (game/world/groundCut's CUT.depth, measured off his
 * red lines), its layers to be read: the road's bed, the rammed earth under the shop, topsoil with its roots, sand, clay, rock; the pipes where what
 * they serve stands; and a few things to find in each side.
 *
 * All of it is one mesh and one picture (blender/groundcut.py), its line one more, and the drain's drop; nothing lit of itself, no program of its own
 * (the stones' toon). Pointed at, a thing says its name and a word on it; the pointer stays the plain arrow: there's nothing to click.
 */
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CUT, FIND_SIZE, PIPES, SHAFT, cutColumns, cutEdge, cutFinds, cutLength, cutStones, dripAt, type CutGround, type Find, type FindId, type Relic } from '@/game/world/groundCut'
import { NO_RAY } from '@/scene/interact/pickable'
import { setTip } from '@/scene/interact/hoverTip'
import { inkTogether } from '@/scene/render/inkHull'
import { getEdit } from '@/shops/grill/edit'
import { EARTH_Y } from './fixedSizes'
import { GROUND_WET } from './ground'

export const CUT_URL = import.meta.env.BASE_URL + 'models/groundCut.glb'
useGLTF.preload(CUT_URL)

/** each one's name and a word on it */
const SAYS: Record<FindId, [string, string]> = {
  fish: ['【地底】魚化石', '一億年前的魚，可惜來不及烤'],
  skull: ['【地底】恐龍頭骨', '牙還很利，身體還埋在店底下'],
  ammonite: ['【地底】菊石', '這裡以前是海底'],
  trilobites: ['【地底】三葉蟲', '三隻排成一排，像在等位子'],
  pot: ['【地底】繩紋陶罐', '幾千年前，這裡也有人在煮東西'],
  coins: ['【地底】一罐古錢', '不知道是誰埋的私房錢'],
  mole: ['【地底】睡著的鼴鼠', '走路小聲一點'],
  ants: ['【地底】螞蟻窩', '掉在地上的飯粒都搬到這裡了'],
  bottle: ['【地底】彈珠汽水瓶', '很久以前的夏天，彈珠還在裡面'],
  rhizome: ['【地底】竹子的地下莖', '門口那叢竹子，快鑽到馬路底下了'],
  sewer: ['【地底】下水道', '通到馬路上的人孔蓋，慢慢滴著水'],
  gas: ['【地底】瓦斯管', '黃色的，接到牆邊的天然氣錶'],
  water: ['【地底】自來水管', '接到後院的水表'],
  power: ['【地底】電纜管', '從電線桿底下過來，整條街的電都走這裡'],
}
/** the reliefs' names in the model */
const NODE: Record<Relic, string> = { fish: 'Fish', skull: 'Skull', ammonite: 'Ammonite', trilobites: 'Trilobites', pot: 'Pot', coins: 'Coins', mole: 'Mole', ants: 'Ants', bottle: 'Bottle', rhizome: 'Rhizome' }

/** the line's width; how far in under the earth's edge the cut's lip runs (the earth's picture ends soft over a dot or two: earth under it, not the dark);
 * how much the cut's faces are lit as if they leaned back (what light there is out there comes from over it) */
const INK = 0.0042, LIP = 0.035, LEAN = 0.42
type Rgb = readonly [number, number, number]
type Box = readonly [number, number, number, number]
const WHITE: Rgb = [1, 1, 1]

/** faces put together: place, facing, picture, colour */
class Solid {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; i: number[] = []
  at(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: Rgb) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(u, v); this.c.push(...c)
    return this.p.length / 3 - 1
  }
  tri(a: number, b: number, c: number) { this.i.push(a, b, c) }
  quad(a: number, b: number, c: number, d: number) { this.i.push(a, b, c, a, c, d) }
  done() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.setIndex(this.i)
    return g
  }
}

/** where a thing in the cut stands: its middle on the face, x along the cut to the right, y up, z out of it */
function frameAt(g: CutGround, s: number, down: number) {
  const e = cutEdge(g, s), out = new THREE.Vector3(e.nx, 0, e.nz), up = new THREE.Vector3(0, 1, 0)
  return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out), up, out).setPosition(e.x, EARTH_Y - down, e.z)
}

/** round pipe's end at (x, y) of a frame, its mouth standing `out` from the face, its wall `wall` thick: outside, rim, bore, the dark at its end; `ring`: a
 * collar round its mouth, so wide and so long (a glazed drainpipe's bell); `bands`: its colour in rings along it (a ribbed conduit); `end`: how far out of the face its bore stops. And its line */
function pipe(m: Solid, ink: THREE.Mesh[], M: THREE.Matrix4, grain: Box, q: { x?: number; r: number; out: number; wall: number; seg: number; col: Rgb; bore?: Rgb; dark?: Rgb; collar?: { r: number; long: number }; bands?: number; end?: number }) {
  const { x = 0, r, out, wall, seg, col } = q, v = new THREE.Vector3(), n = new THREE.Vector3(), R = new THREE.Matrix3().setFromMatrix4(M)
  const [u0, v0, u1, v1] = grain
  const ring = (rad: number, z: number, nr: number, nz: number, c: Rgb, w: number) => Array.from({ length: seg + 1 }, (_, i) => {
    const a = (i / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a)
    // (a little of the light from over it, its underside in its own shade)
    const k = 0.86 + 0.2 * (nr >= 0 ? sn : -sn) * (nz ? 0.4 : 1)
    v.set(x + cs * rad, sn * rad, z).applyMatrix4(M); n.set(cs * nr, sn * nr + LEAN * 0.5, nz + 0.001).applyMatrix3(R).normalize()
    return m.at(v, n, u0 + (u1 - u0) * (i / seg), v0 + (v1 - v0) * w, [c[0] * k, c[1] * k, c[2] * k])
  })
  const wrap = (a: number[], b: number[]) => { for (let i = 0; i < seg; i++) m.quad(a[i], a[i + 1], b[i + 1], b[i]) }
  const bell = q.collar, dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
  const body = bell ? out - bell.long : out, B = q.bands ?? 1
  for (let b = 0; b < B; b++) wrap(ring(r, (body * b) / B, 1, 0, b % 2 ? dim(col, 0.78) : col, 0.1), ring(r, (body * (b + 1)) / B, 1, 0, b % 2 ? dim(col, 0.78) : col, 0.5))
  const R1 = bell?.r ?? r
  if (bell) { wrap(ring(r, body, 0.3, -1, dim(col, 0.7), 0.1), ring(R1, body, 0.3, -1, dim(col, 0.7), 0.3)); wrap(ring(R1, body, 1, 0, col, 0.1), ring(R1, out, 1, 0, col, 0.6)) }
  // (its rim, cut square; the bore in from it, going dark; the dark, in rungs across)
  wrap(ring(R1, out, 0, 1, dim(col, 1.12), 0.6), ring(R1 - wall, out, 0, 1, dim(col, 1.12), 0.9))
  const bore = q.bore ?? dim(col, 0.55), dark = q.dark ?? [0.09, 0.075, 0.07]
  const inner = R1 - wall, end = q.end ?? 0.004
  wrap(ring(inner, out, -1, 0, bore, 0.2), ring(inner, end, -1, 0, dim(bore, 0.3), 0.6))
  const e = ring(inner, end, 0, 1, dark, 0.5)
  m.tri(e[0], e[1], e[seg - 1])
  for (let k = 1; k < seg / 2 - 1; k++) m.quad(e[k], e[k + 1], e[seg - k - 1], e[seg - k])
  m.tri(e[seg / 2 - 1], e[seg / 2], e[seg / 2 + 1])
  // (its line: the pipe's own outside, its foot flush on the cut so the line's seen round it there)
  const p: number[] = [], nn: number[] = [], ix: number[] = []
  for (const [rad, z, nz] of [[bell ? r : R1, 0.0008, 0], ...(bell ? [[R1, body, 0]] : []), [R1, out, 0.7]] as [number, number, number][]) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a)
    v.set(x + cs * rad, sn * rad, z).applyMatrix4(M); n.set(cs, sn, nz).applyMatrix3(R).normalize()
    p.push(v.x, v.y, v.z); nn.push(n.x, n.y, n.z)
  }
  for (let k = 0; k < p.length / 3 / seg - 1; k++) for (let i = 0; i < seg; i++) { const a = k * seg + i, b = k * seg + ((i + 1) % seg); ix.push(a, b, b + seg, a, b + seg, a + seg) }
  // (and its foot's own disc, facing back into the cut: what's seen past its edge)
  ix.push(0, seg - 1, 1)
  for (let k = 1; k < seg / 2 - 1; k++) ix.push(k, seg - k, seg - k - 1, k, seg - k - 1, k + 1)
  ix.push(seg / 2 - 1, seg / 2 + 1, seg / 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix)
  ink.push(new THREE.Mesh(g))
}

/** the manhole's shaft over the drain in a frame `down` under the ground: concrete rings, half of it out of the cut, its top flat under the asphalt */
function shaft(m: Solid, ink: THREE.Mesh[], M: THREE.Matrix4, grain: Box, down: number) {
  const SEG = 8, v = new THREE.Vector3(), n = new THREE.Vector3(), R = new THREE.Matrix3().setFromMatrix4(M), [u0, v0, u1, v1] = grain, L = SHAFT.rings
  const row = (k: number, c: number, nx: number, ny: number) => Array.from({ length: SEG + 1 }, (_, i) => {
    const a = (i / SEG) * Math.PI, cs = Math.cos(a), sn = Math.sin(a), [y, r] = L[k]
    v.set(cs * r, down - y, sn * r * SHAFT.swell + 0.0008).applyMatrix4(M); n.set(cs * nx, ny, sn * nx + 0.001).applyMatrix3(R).normalize()
    return m.at(v, n, u0 + (u1 - u0) * (i / SEG), v0 + (v1 - v0) * (0.2 + 0.2 * k), [0.6 * c, 0.59 * c, 0.56 * c])
  })
  // (each ring its own grey, so its joints show; the shoulder, leaning back, takes more light)
  for (let k = 0; k + 1 < L.length; k++) {
    const c = [1, 1.16, 0.88][k], up = row(k, c, 1, k === 1 ? 0.9 : LEAN), lo = row(k + 1, c, 1, k === 1 ? 0.9 : LEAN)
    for (let i = 0; i < SEG; i++) m.quad(up[i], up[i + 1], lo[i + 1], lo[i])
  }
  const t = row(0, 1.2, 0, 1)
  for (let k = 0; k < SEG / 2 - 1; k++) m.quad(t[k + 1], t[k], t[SEG - k], t[SEG - k - 1])
  m.tri(t[SEG / 2], t[SEG / 2 - 1], t[SEG / 2 + 1])
  // (its line)
  const p: number[] = [], nn: number[] = [], ix: number[] = []
  L.forEach(([y, r], k) => { for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG) * Math.PI, cs = Math.cos(a), sn = Math.sin(a)
    v.set(cs * r, down - y, sn * r * SHAFT.swell + 0.0008).applyMatrix4(M); n.set(cs, k ? 0 : 0.7, sn).applyMatrix3(R).normalize()
    p.push(v.x, v.y, v.z); nn.push(n.x, n.y, n.z)
    if (k && i < SEG) { const b = k * (SEG + 1) + i, o = b - SEG - 1; ix.push(o, o + 1, b + 1, o, b + 1, b) }
  } })
  // (its back, facing into the cut: what's seen past its edges where it meets it)
  for (let k = 1; k < L.length; k++) { const b = k * (SEG + 1), o = b - SEG - 1; ix.push(o, b, b + SEG, o, b + SEG, o + SEG) }
  for (let k = 0; k < SEG / 2 - 1; k++) ix.push(k + 1, k, SEG - k, k + 1, SEG - k, SEG - k - 1)
  ix.push(SEG / 2, SEG / 2 - 1, SEG / 2 + 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix)
  ink.push(new THREE.Mesh(g))
}

type Model = { scene: THREE.Group }
type Extras = Record<'soil' | 'road' | 'shop' | 'grain' | 'lip' | 'under' | 'water', Box>

export function buildCut(g: CutGround, model: THREE.Group) {
  const node = (name: string) => model.getObjectByName(name) as THREE.Mesh
  const pic = (model.getObjectByName('GroundCut') ?? model).userData as Extras
  const m = new Solid(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  // ---- the cut itself: strip by strip round it, whole repeats of its layers; lit as though it leaned back a little
  const cols = cutColumns(g), total = cutLength(g), tile = total / Math.round(total / CUT.tile), top = EARTH_Y - 0.0004, foot = EARTH_Y - CUT.depth
  const side = (s: number, y: number, v: number) => { const e = cutEdge(g, s); return m.at(V(e.x, y, e.z), V(e.nx, LEAN, e.nz).normalize(), s / tile, v, WHITE) }
  cols.forEach((c, k) => {
    const n = cols[(k + 1) % cols.length], over = k + 1 < cols.length ? 0 : total, b = pic[c.to]
    m.quad(side(c.foot, foot, b[3]), side(n.foot + over, foot, b[3]), side(n.top + over, top, b[1]), side(c.top, top, b[1]))
  })
  // (its lip, in under the earth's edge; its underside, in rungs across from one end to the other)
  const round = (s: number, y: number, inward: number, up: number, box: Box, u: number, v: number) => { const e = cutEdge(g, s); return m.at(V(e.x - e.nx * inward, y, e.z - e.nz * inward), V(0, up, 0), box[0] + (box[2] - box[0]) * u, box[1] + (box[3] - box[1]) * v, WHITE) }
  const rim = cols.map((c) => c.top)
  rim.forEach((s, k) => {
    const n = rim[(k + 1) % rim.length], u = 0.1 + 0.8 * (k % 2), w = 0.9 - 0.8 * (k % 2)
    m.quad(round(s, EARTH_Y - 0.0016, -0.0004, 1, pic.lip, u, 0.1), round(n, EARTH_Y - 0.0016, -0.0004, 1, pic.lip, w, 0.1), round(n, EARTH_Y - 0.0016, LIP, 1, pic.lip, w, 0.9), round(s, EARTH_Y - 0.0016, LIP, 1, pic.lip, u, 0.9))
  })
  {
    const under = cols.map((c) => round(c.foot, foot, 0, -1, pic.under, 0.5, 0.5)), N = under.length
    for (let lo = 0, hi = N - 1, k = 0; hi - lo > 1; k ^= 1) { if (k) { m.tri(under[lo], under[hi], under[hi - 1]); hi-- } else { m.tri(under[lo], under[hi], under[lo + 1]); lo++ } }
  }
  // ---- what's in it
  const finds = cutFinds(g), ink: THREE.Mesh[] = [], v = new THREE.Vector3(), nv = new THREE.Vector3(), R = new THREE.Matrix3()
  const put = (name: string, M: THREE.Matrix4, k = 1, flip = false, line = true) => {
    const src = node(name).geometry, P = src.attributes.position, N = src.attributes.normal, T = src.attributes.uv, sx = flip ? -k : k
    R.setFromMatrix4(M)
    const at: number[] = []
    for (let i = 0; i < P.count; i++) {
      v.set(P.getX(i) * sx, P.getY(i) * k, P.getZ(i) * k).applyMatrix4(M)
      nv.set(N.getX(i) * (flip ? -1 : 1) * 0.7, N.getY(i) * 0.7 + LEAN, N.getZ(i)).applyMatrix3(R).normalize()
      at.push(m.at(v, nv, T.getX(i), T.getY(i), WHITE))
    }
    const ix = src.index!
    for (let i = 0; i < ix.count; i += 3) { const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (flip) m.tri(at[a], at[c], at[b]); else m.tri(at[a], at[b], at[c]) }
    if (line) { const o = new THREE.Mesh(node(name + 'Ink').geometry.clone().applyMatrix4(M)); ink.push(o) }
  }
  let mouth: { at: THREE.Vector3; out: THREE.Vector3; fall: number } | null = null
  for (const f of finds) {
    const M = frameAt(g, f.s, f.down)
    if (f.id === 'sewer') {
      const { r, out } = PIPES.sewer, R1 = r + 0.012
      pipe(m, ink, M, pic.grain, { r, out, wall: 0.015, seg: 20, col: [0.62, 0.36, 0.25], bore: [0.4, 0.25, 0.19], collar: { r: R1, long: 0.028 } })
      shaft(m, ink, M, pic.grain, f.down)
      // (where it's dripped for years: a streak of moss down the cut from its lip, narrowing)
      const d = CUT.depth - f.down - 0.002, w = [0.026, 0.02, 0.0125], y = [-R1 * 0.86, -R1 - (d - R1) * 0.55, -d], moss: Rgb[] = [[0.27, 0.34, 0.16], [0.33, 0.4, 0.2], [0.38, 0.42, 0.26]]
      R.setFromMatrix4(M)
      const row = y.map((yy, k) => [-1, 1].map((e) => m.at(v.set(e * w[k] + 0.004 * (k % 2), yy, 0.0009).applyMatrix4(M), nv.set(0, LEAN, 1).applyMatrix3(R).normalize(), pic.grain[0] + 0.02 + 0.02 * e, pic.grain[1] + 0.012 * k + 0.004, moss[k])))
      for (let k = 0; k < 2; k++) m.quad(row[k + 1][0], row[k + 1][1], row[k][1], row[k][0])
      // (the drop hangs from its lip, over the cut's face)
      mouth = { at: new THREE.Vector3(0, -R1 - 0.004, out - 0.008).applyMatrix4(M), out: nv.set(0, 0, 1).applyMatrix3(R).clone(), fall: CUT.depth - f.down - R1 - 0.004 }
    } else if (f.id === 'gas') pipe(m, ink, M, pic.grain, { r: PIPES.gas.r, out: PIPES.gas.out, wall: 0.0065, seg: 16, col: [0.95, 0.72, 0.13] })
    else if (f.id === 'water') pipe(m, ink, M, pic.grain, { r: PIPES.water.r, out: PIPES.water.out, wall: 0.0075, seg: 16, col: [0.27, 0.47, 0.72], bore: [0.55, 0.62, 0.68] })
    else if (f.id === 'power') for (const k of [-1, 0, 1]) {
      const x = k * PIPES.power.apart, long = PIPES.power.out + (k ? 0 : 0.012)
      // (ribbed conduits, a black cable's end standing out of each)
      pipe(m, ink, M, pic.grain, { x, r: PIPES.power.r, out: long, wall: 0.0045, seg: 16, col: [0.9, 0.42, 0.16], bands: 4 })
      pipe(m, ink, M, pic.grain, { x, r: 0.0125, out: long + 0.026, wall: 0.0045, seg: 12, col: [0.2, 0.2, 0.22], dark: [0.78, 0.45, 0.24], end: long + 0.023 })
    } else put(NODE[f.id], M)
  }
  for (const q of cutStones(g, finds)) put(q.big ? 'StoneA' : 'StoneB', frameAt(g, q.s, q.down), q.k, q.over, false)
  const line = inkTogether(ink, { width: INK })!
  ink.forEach((o) => o.geometry.dispose())
  line.name = 'ground-cut-ink'
  // ---- where each is pointed at: one plate before each, a finger's breadth past it all round
  const hp: number[] = [], hi: number[] = []
  for (const f of finds) {
    const M = frameAt(g, f.s, f.down), { w, h } = FIND_SIZE[f.id], n = hp.length / 3
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * (w / 2 + 0.012), b * (h / 2 + 0.012), 0.045).applyMatrix4(M); hp.push(v.x, v.y, v.z) }
    hi.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const hit = new THREE.BufferGeometry()
  hit.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hit.setIndex(hi)
  // ---- the drop: a bead drawn out upward, five round and three high
  const d = new Solid(), rows = [[0.0009, 0.019], [0.0042, 0.009], [0.0066, 0], [0.0042, -0.0062], [0.0009, -0.0078]].map(([r, y]) => Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2
    return d.at(V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a), 0.6 + y * 20, Math.sin(a)).normalize(), (pic.water[0] + pic.water[2]) / 2, (pic.water[1] + pic.water[3]) / 2, WHITE)
  }))
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < 6; i++) d.quad(rows[k][i], rows[k][(i + 1) % 6], rows[k + 1][(i + 1) % 6], rows[k + 1][i])
  return { geo: m.done(), line, hit, finds, drop: d.done(), mouth }
}

const SENSED = new THREE.MeshBasicMaterial()
/** how near the camera is for the drop to be seen at all (the world's units) */
const DRIP_NEAR = 16
const EYE = new THREE.Vector3(), OUT = new THREE.Vector3()

export const GroundCut = memo(function GroundCut({ ground }: { ground: CutGround }) {
  const gltf = useGLTF(CUT_URL) as unknown as Model
  const key = JSON.stringify(ground)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const made = useMemo(() => buildCut(ground, gltf.scene), [key, gltf])
  const mat = useMemo(() => {
    const src = (gltf.scene.getObjectByName('Fish') as THREE.Mesh).material as THREE.MeshStandardMaterial, map = src.map!
    map.anisotropy = 8
    const m = new THREE.MeshToonMaterial({ map, vertexColors: true })
    m.name = 'GroundCut'
    return m
  }, [gltf])
  useEffect(() => () => mat.dispose(), [mat])
  useEffect(() => () => { made.geo.dispose(); made.line.geometry.dispose(); made.hit.dispose(); made.drop.dispose() }, [made])
  const drop = useRef<THREE.Mesh>(null)
  const now = useRef({ wet: -1, t: 0 })
  useFrame(({ camera }, dt) => {
    const w = now.current, o = drop.current, k = GROUND_WET.k
    // (darker as the ground's wet, as the earth over it is)
    if (Math.abs(k - w.wet) > 1e-3) { w.wet = k; mat.color.setRGB(1 - 0.3 * k, 1 - 0.3 * k, 1 - 0.28 * k) }
    if (!o || !made.mouth) return
    w.t += Math.min(dt, 0.1)
    const q = made.mouth, d = dripAt(w.t, k, q.fall)
    // (only for one near enough on its side to see it: what moves is drawn anew)
    let on = d.size > 0.02
    if (on) { o.parent!.localToWorld(EYE.copy(q.at)); OUT.copy(q.out).transformDirection(o.parent!.matrixWorld); EYE.sub(camera.position); on = EYE.lengthSq() < DRIP_NEAR * DRIP_NEAR && EYE.dot(OUT) < 0 }
    if (o.visible !== on) o.visible = on
    if (on) { o.position.set(q.at.x, q.at.y - d.drop, q.at.z); o.scale.setScalar(d.size) }
  })
  const said = useRef<Find | null>(null)
  const on = useMemo(() => {
    const say = (e: ThreeEvent<PointerEvent>) => {
      if (getEdit().on) return
      e.stopPropagation()
      const f = made.finds[Math.floor((e.faceIndex ?? 0) / 2)]
      if (!f || said.current === f) return
      said.current = f
      setTip({ title: SAYS[f.id][0], hint: SAYS[f.id][1] })
    }
    return { onPointerOver: say, onPointerMove: say, onPointerOut: () => { if (said.current) { said.current = null; setTip(null) } } }
  }, [made])
  return (
    <group name="ground-cut-all">
      <mesh name="ground-cut" geometry={made.geo} material={mat} receiveShadow raycast={NO_RAY} />
      <primitive object={made.line} />
      <mesh ref={drop} name="ground-cut-drop" geometry={made.drop} material={mat} visible={false} raycast={NO_RAY} />
      <mesh name="ground-cut-hit" userData={{ finds: made.finds }} geometry={made.hit} material={SENSED} visible={false} {...on} />
    </group>
  )
})
