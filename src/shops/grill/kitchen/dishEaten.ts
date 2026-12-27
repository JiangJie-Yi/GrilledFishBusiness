// (item 1947, the owner's 「被咬的感覺可以更真實、自然」) A dish from the stove, a mouthful less each time, and each mouthful as it's held on its way up: a slice of the
// rolled omelette, a few chips side by side, a prawn in batter are the very ones that were on the plate (each loose piece of its model, its ink with it); what's
// all one (an omurice, a block of tofu) is cut into from its end, what it's like inside showing on the cut face, and a lump of it goes up; the soup's egg goes
// down in its bowl. A dish lay there whole till it was cleared away, however long they'd been at it.
//
// Made once for each kind as it's first eaten, out of the dish's own shape (stoveFood's): the same picture, the same material, no more draws than the dish had.
import * as THREE from 'three'
import { sideBites } from '@/game/guests/meal'
import type { Stacked, StoveFood } from './stoveFood'

/** one mouthful: where on the dish it's taken up from (the dish's own frame, metres), its shape as it's held (y its long way, up to the mouth; x its thin way,
 * between the tips; about its middle) and that shape once it's been bitten through, how it lay (its held frame to the dish's); how long and how wide it is */
export type Mouthful = { at: THREE.Vector3; held: THREE.BufferGeometry; bitten: THREE.BufferGeometry | null; turn: THREE.Quaternion; long: number; wide: number }
/** a dish, how it looks with 0, 1, 2… mouthfuls of it gone, and each of them */
export type Course = { left: THREE.BufferGeometry[]; bites: Mouthful[] }
const COURSES = new WeakMap<StoveFood, Map<string, Course>>()

/** what's all one, how it's like inside (its colour; `grain`: rice), and how far its cut face goes in at the middle */
const CUT: Record<string, { flesh: string; grain: boolean; deep: number }> = {
  Omurice: { flesh: '#e58a4a', grain: true, deep: 0.007 }, Hiyayakko: { flesh: '#fbf7ec', grain: false, deep: 0.003 },
  HandRoll: { flesh: '#fbf6e8', grain: true, deep: 0.004 }, Tamagoyaki: { flesh: '#f6cf62', grain: false, deep: 0.004 }, Tempura: { flesh: '#fbe6d4', grain: false, deep: 0.004 },
  Fries: { flesh: '#fbeeb4', grain: false, deep: 0.001 },
}
/** their size in the bar's units (their model's metres) */
export const DISH_SCALE = 0.75
/** the food's shapes once they're loaded, and what each dish is put together of (Stove's KitchenDishes) */
export const SERVED_FOOD: { food: StoveFood | null; look: Record<string, Stacked> } = { food: null, look: {} }

/** in two bites, its cut face showing between them: the ones too big to go in whole */
const HALVES = new Set(['Tamagoyaki', 'HandRoll', 'Tempura', 'Fries'])
/** a row of slices (or of pickles), eaten along from their right hand; a heap goes from its top */
const ROWS = new Set(['Tamagoyaki', 'Tsukemono'])
/** the most of a mouthful's pieces held at once, side by side */
const AT_ONCE: Record<string, number> = { Tamagoyaki: 1, Tempura: 1, HandRoll: 1, Fries: 4, Edamame: 2, Tsukemono: 2 }
/** the soup's face, by how many mouthfuls are gone: how high it stands, and how wide it is there against how wide it was (its bowl's side) */
const SOUP_AT: readonly (readonly [y: number, r: number])[] = [[0.04, 1], [0.0325, 0.966], [0.0245, 0.85], [0.0165, 0.7]]

// ---- a shape taken apart

type Part = { tris: number[]; node: number; ink: boolean; box: THREE.Box3; at: THREE.Vector3; size: THREE.Vector3; of: number }
/** points as they're gathered for a shape of its own */
type Soup = { pos: number[]; nor: number[]; uv: number[]; raw: number[]; idx: number[] }
const soup = (): Soup => ({ pos: [], nor: [], uv: [], raw: [], idx: [] })
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()

/** its loose pieces, each point of it welded to those in the same place; its lines (all of one spot of the picture, the ink's) told from its food, each
 * given to the piece it goes round */
function partsOf(g: THREE.BufferGeometry, nodes: readonly number[]): Part[] {
  const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index!, n = pos.count, at = new Map<string, number>(), id = new Int32Array(n)
  let node = 0
  for (let i = 0; i < n; i++) {
    while (node + 1 < nodes.length && i >= nodes[node + 1]) node++
    const k = `${node}:${Math.round(pos.getX(i) * 1e5)},${Math.round(pos.getY(i) * 1e5)},${Math.round(pos.getZ(i) * 1e5)}`
    let v = at.get(k)
    if (v === undefined) at.set(k, (v = i))
    id[i] = v
  }
  const up = Int32Array.from(id), root = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
  for (let t = 0; t < idx.count; t += 3) { const a = root(id[idx.getX(t)]); up[root(id[idx.getX(t + 1)])] = a; up[root(id[idx.getX(t + 2)])] = root(a) }
  const by = new Map<number, Part>()
  for (let t = 0; t < idx.count; t += 3) {
    const r = root(id[idx.getX(t)])
    let p = by.get(r)
    if (!p) by.set(r, (p = { tris: [], node: 0, ink: true, box: new THREE.Box3(), at: new THREE.Vector3(), size: new THREE.Vector3(), of: -1 }))
    for (let k = 0; k < 3; k++) {
      const v = idx.getX(t + k)
      p.tris.push(v)
      p.box.expandByPoint(A.fromBufferAttribute(pos as THREE.BufferAttribute, v))
      if (Math.abs(uv.getX(v) - 0.86) > 0.008 || uv.getY(v) > 0.04) p.ink = false
    }
  }
  const all = [...by.values()]
  for (const p of all) { p.node = 0; while (p.node + 1 < nodes.length && p.tris[0] >= nodes[p.node + 1]) p.node++; p.box.getCenter(p.at); p.box.getSize(p.size) }
  all.forEach((p) => {
    if (!p.ink) return
    let best = Infinity
    all.forEach((q, j) => { if (q.ink || q.node !== p.node) return; const d = q.at.distanceTo(p.at) + 0.5 * q.size.distanceTo(p.size); if (d < best) { best = d; p.of = j } })
  })
  return all
}

const has = (g: THREE.BufferGeometry, k: string) => g.attributes[k] as THREE.BufferAttribute | undefined
/** put a point of `g` into `s` */
function take(s: Soup, g: THREE.BufferGeometry, i: number) {
  const p = has(g, 'position')!, n = has(g, 'normal')!, u = has(g, 'uv')!, r = has(g, 'aRaw')
  s.pos.push(p.getX(i), p.getY(i), p.getZ(i)); s.nor.push(n.getX(i), n.getY(i), n.getZ(i)); s.uv.push(u.getX(i), u.getY(i))
  s.raw.push(r ? r.getX(i) : 0, r ? r.getY(i) : 0, r ? r.getZ(i) : 0)
  return s.pos.length / 3 - 1
}
/** some triangles of `g`, as a shape of their own */
function some(g: THREE.BufferGeometry, tris: readonly number[]): Soup {
  const s = soup(), at = new Map<number, number>()
  for (const i of tris) { let v = at.get(i); if (v === undefined) at.set(i, (v = take(s, g, i))); s.idx.push(v) }
  return s
}
function shapeOf(s: Soup): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), at = new THREE.Float32BufferAttribute(s.pos, 3)
  g.setAttribute('position', at)
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2))
  g.setAttribute('aRest', at)
  g.setAttribute('aRaw', new THREE.Float32BufferAttribute(s.raw, 3))
  g.setIndex(s.idx)
  return g
}
const rough = (a: number, b: number, c = 0) => { const s = Math.sin(a * 1271.9 + b * 3117.2 + c * 7451.7) * 43758.5; return s - Math.floor(s) - 0.5 }
/** its flesh's own colour, as foodLook reads it off a point (below nought: it's flesh; its green a whole one further: grain by grain) */
export function fleshRaw(css: string, grain: boolean): [number, number, number] {
  const c = new THREE.Color(css)
  return [-(c.r * 0.7 + 0.02), -(c.g * 0.7 + 0.02) - (grain ? 1 : 0), -(c.b * 0.7 + 0.02)]
}

/** what of `s` is on the near side of the plane (`n`·p < `d`), its cut edge ragged by `rag` (`teeth`: scooped by them instead, that many along it); `cap`: closed with
 * its flesh, hollowed `deep` in at the middle. Its line's cut off alike, open */
function sliced(s: Soup, n: THREE.Vector3, d: number, rag: number, cap: { raw: [number, number, number]; deep: number } | null, teeth = 0): Soup {
  const o = soup(), kept = new Map<number, number>(), side: number[] = [], edge = new Map<string, { p: THREE.Vector3; at: number[]; uv: [number, number] }>()
  for (let i = 0; i < s.pos.length / 3; i++) side.push(n.x * s.pos[3 * i] + n.y * s.pos[3 * i + 1] + n.z * s.pos[3 * i + 2] - d)
  const keep = (i: number) => {
    let v = kept.get(i)
    if (v === undefined) {
      kept.set(i, (v = o.pos.length / 3))
      o.pos.push(s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]); o.nor.push(s.nor[3 * i], s.nor[3 * i + 1], s.nor[3 * i + 2]); o.uv.push(s.uv[2 * i], s.uv[2 * i + 1]); o.raw.push(s.raw[3 * i], s.raw[3 * i + 1], s.raw[3 * i + 2])
    }
    return v
  }
  const cut = (i: number, j: number) => {
    // (always the same way along an edge, so that both the triangles on it have the very same point)
    if (s.pos[3 * i] + 7 * s.pos[3 * i + 1] + 31 * s.pos[3 * i + 2] > s.pos[3 * j] + 7 * s.pos[3 * j + 1] + 31 * s.pos[3 * j + 2]) { const t = i; i = j; j = t }
    const k = side[i] / (side[i] - side[j]), mix = (a: number[], w: number, q: number) => a[w * i + q] + (a[w * j + q] - a[w * i + q]) * k
    const v = o.pos.length / 3
    for (let q = 0; q < 3; q++) { o.pos.push(mix(s.pos, 3, q)); o.nor.push(mix(s.nor, 3, q)); o.raw.push(mix(s.raw, 3, q)) }
    o.uv.push(mix(s.uv, 2, 0), mix(s.uv, 2, 1))
    const key = [0, 1, 2].map((q) => Math.round(o.pos[3 * v + q] * 2e4)).join()
    const e = edge.get(key) ?? { p: new THREE.Vector3(o.pos[3 * v], o.pos[3 * v + 1], o.pos[3 * v + 2]), at: [], uv: [o.uv[2 * v], o.uv[2 * v + 1]] as [number, number] }
    e.at.push(v); edge.set(key, e)
    return v
  }
  for (let t = 0; t < s.idx.length; t += 3) {
    const v = [s.idx[t], s.idx[t + 1], s.idx[t + 2]], poly: number[] = []
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3]
      if (side[a] <= 0) poly.push(keep(a))
      if (side[a] <= 0 !== side[b] <= 0) poly.push(cut(a, b))
    }
    for (let k = 1; k + 1 < poly.length; k++) o.idx.push(poly[0], poly[k], poly[k + 1])
  }
  // (round its edge in order: across the plane, about its middle)
  const ring = [...edge.values()]
  if (ring.length < 3) return o
  const mid = ring.reduce((m, e) => m.add(e.p), new THREE.Vector3()).multiplyScalar(1 / ring.length), u = A.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize().clone(), w = new THREE.Vector3().crossVectors(n, u)
  const turn = (p: THREE.Vector3) => Math.atan2(B.copy(p).sub(mid).dot(w), B.dot(u))
  ring.sort((a, b) => turn(a.p) - turn(b.p))
  for (const e of ring) {
    const a = turn(e.p), go = teeth ? -rag * (0.5 + 0.5 * Math.abs(Math.sin(a * teeth * 0.5))) : rag * 2 * rough(e.p.x, e.p.y, e.p.z)
    e.p.addScaledVector(n, go)
    for (const v of e.at) { o.pos[3 * v] = e.p.x; o.pos[3 * v + 1] = e.p.y; o.pos[3 * v + 2] = e.p.z }
  }
  if (!cap) return o
  const m = ring.length, put = (p: THREE.Vector3, nn: THREE.Vector3, uv: [number, number]) => { o.pos.push(p.x, p.y, p.z); o.nor.push(nn.x, nn.y, nn.z); o.uv.push(uv[0], uv[1]); o.raw.push(...cap.raw); return o.pos.length / 3 - 1 }
  const rim = ring.map((e) => put(e.p, B.copy(n).addScaledVector(C.copy(mid).sub(e.p).normalize(), 0.7).normalize(), e.uv))
  const inner = ring.map((e, i) => put(C.copy(e.p).lerp(mid, 0.38).addScaledVector(n, -cap.deep * (1 + 0.7 * rough(i, m, 3))), B.copy(n).addScaledVector(A.copy(mid).sub(e.p).normalize(), 0.25).normalize(), e.uv))
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; o.idx.push(rim[i], rim[j], inner[j], rim[i], inner[j], inner[i]) }
  // (across its middle side to side, no fan of them to one point)
  for (let a = 0, b = m - 1; a + 1 < b; a++, b--) { o.idx.push(inner[a], inner[a + 1], inner[b]); if (a + 1 < b - 1) o.idx.push(inner[a + 1], inner[b - 1], inner[b]) }
  return o
}
const joined = (...all: Soup[]): Soup => {
  const o = soup()
  for (const s of all) { const at = o.pos.length / 3; for (const v of s.pos) o.pos.push(v); for (const v of s.nor) o.nor.push(v); for (const v of s.uv) o.uv.push(v); for (const v of s.raw) o.raw.push(v); for (const i of s.idx) o.idx.push(i + at) }
  return o
}
/** turned from the dish's frame into the held one (`q`, held to dish) about `c`, then moved by `by` */
function turned(s: Soup, q: THREE.Quaternion, c: THREE.Vector3, by: THREE.Vector3): Soup {
  const i = q.clone().invert()
  for (let k = 0; k < s.pos.length; k += 3) {
    A.fromArray(s.pos, k).sub(c).applyQuaternion(i).add(by).toArray(s.pos, k)
    A.fromArray(s.nor, k).applyQuaternion(i).toArray(s.nor, k)
  }
  return s
}

/** its long way and its thin way (the dish's frame), as it's made */
function waysOf(g: THREE.BufferGeometry, tris: readonly number[]) {
  const pos = g.attributes.position as THREE.BufferAttribute, m = new THREE.Vector3(), seen = [...new Set(tris)]
  for (const i of seen) m.add(A.fromBufferAttribute(pos, i))
  m.multiplyScalar(1 / seen.length)
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0
  for (const i of seen) { A.fromBufferAttribute(pos, i).sub(m); xx += A.x * A.x; xy += A.x * A.y; xz += A.x * A.z; yy += A.y * A.y; yz += A.y * A.z; zz += A.z * A.z }
  const by = (v: THREE.Vector3) => v.set(xx * v.x + xy * v.y + xz * v.z, xy * v.x + yy * v.y + yz * v.z, xz * v.x + yz * v.y + zz * v.z)
  const long = new THREE.Vector3(0.7, 0.2, 0.68)
  for (let k = 0; k < 24; k++) by(long).normalize()
  // (the widest across that; the thin way's what's left)
  const mid = new THREE.Vector3(0.3, 0.9, -0.32)
  for (let k = 0; k < 24; k++) { by(mid); mid.addScaledVector(long, -mid.dot(long)).normalize() }
  return { long, thin: new THREE.Vector3().crossVectors(long, mid).normalize() }
}
/** how far some of it goes either way along `v`, about `c` */
function reach(s: Soup, k: 0 | 1 | 2) { let a = Infinity, b = -Infinity; for (let i = k; i < s.pos.length; i += 3) { a = Math.min(a, s.pos[i]); b = Math.max(b, s.pos[i]) } return [a, b] as const }

/** a line round something of ours: every point of it a little out, turned inside out, all of the picture's ink spot */
const INK_UV = [0.857, 0.031] as const, INK_BY = 0.0021
function inked(s: Soup): Soup {
  const line = joined(s), sum = new Map<string, THREE.Vector3>(), key = (i: number) => `${Math.round(line.pos[i] * 1e5)},${Math.round(line.pos[i + 1] * 1e5)},${Math.round(line.pos[i + 2] * 1e5)}`
  for (let i = 0; i < line.pos.length; i += 3) { const k = key(i), v = sum.get(k) ?? new THREE.Vector3(); v.add(A.fromArray(line.nor, i)); sum.set(k, v) }
  const out = [...sum].reduce((m, [k, v]) => m.set(k, v.normalize()), new Map<string, THREE.Vector3>()), keys = Array.from({ length: line.pos.length / 3 }, (_, i) => key(3 * i))
  keys.forEach((k, i) => { const v = out.get(k)!; line.pos[3 * i] += v.x * INK_BY; line.pos[3 * i + 1] += v.y * INK_BY; line.pos[3 * i + 2] += v.z * INK_BY; line.uv[2 * i] = INK_UV[0]; line.uv[2 * i + 1] = INK_UV[1]; line.raw[3 * i] = line.raw[3 * i + 1] = line.raw[3 * i + 2] = 0 })
  for (let t = 0; t < line.idx.length; t += 3) { const a = line.idx[t + 1]; line.idx[t + 1] = line.idx[t + 2]; line.idx[t + 2] = a }
  return joined(s, line)
}
/** a lump broken off something all one, what's on its skin at `uv` on top, its flesh below: a bent, lopsided bead, four round and four up, sixty-odd triangles */
function lump(uv: readonly [number, number], raw: [number, number, number], r: number, tall: number, seed: number): Soup {
  const s = soup(), N = 6, H = 4, at: [skin: number, flesh: number][][] = []
  for (let j = 0; j <= H; j++) {
    const v = j / H, w = Math.sin((0.16 + 0.7 * v) * Math.PI), row: [number, number][] = []
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.3 * j, q = r * w * (1 + 0.34 * rough(i, j, seed)), y = (v - 0.5) * tall * (1 + 0.12 * rough(i + 9, j, seed))
      // (each point twice: its skin's, its flesh's; no face has some of either)
      for (const flesh of [false, true]) {
        s.pos.push(Math.cos(a) * q * 0.86, y, Math.sin(a) * q); A.set(Math.cos(a), (v - 0.5) * 1.3, Math.sin(a)).normalize(); s.nor.push(A.x, A.y, A.z)
        s.uv.push(uv[0] + 0.004 * Math.cos(a), uv[1] + 0.004 * v); s.raw.push(...(flesh ? raw : [0, 0, 0]))
      }
      row.push([s.pos.length / 3 - 2, s.pos.length / 3 - 1])
    }
    at.push(row)
  }
  // (its skin on two of its six sides)
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const f = i < 2 ? 0 : 1, a = at[j][i][f], b = at[j][(i + 1) % N][f], c = at[j + 1][(i + 1) % N][f], e = at[j + 1][i][f]; s.idx.push(a, c, b, a, e, c) }
  for (const [row, up] of [[at[0].map((x) => x[1]), false], [at[H].map((x) => x[1]), true]] as const) for (let a = 0, b = N - 1; a + 1 < b; a++, b--) for (const t of a + 1 < b - 1 ? [[row[a], row[a + 1], row[b]], [row[a + 1], row[b - 1], row[b]]] : [[row[a], row[a + 1], row[b]]]) s.idx.push(...(up ? [t[0], t[2], t[1]] : t))
  return s
}

// ---- each dish's

const POINT = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), DOWN = new THREE.Raycaster()
/** its food's skin over (x, z) from above: where, and what of the picture's there */
function skinOver(g: THREE.BufferGeometry, x: number, z: number): { y: number; uv: [number, number] } | null {
  POINT.geometry = g
  DOWN.set(A.set(x, 1, z), B.set(0, -1, 0))
  const hit = DOWN.intersectObject(POINT, false)[0]
  return hit ? { y: hit.point.y, uv: [hit.uv?.x ?? 0, hit.uv?.y ?? 0] } : null
}

function made(food: StoveFood, id: string, look: Stacked): Course {
  const whole = food.shape(look), N = sideBites(id), nodes: number[] = []
  let sum = 0
  for (const [node, up] of look) { nodes.push(sum); sum += food.shape([[node, up]]).attributes.position?.count ?? 0 }
  const parts = partsOf(whole, nodes), mine = parts.map((_, i) => i).filter((i) => !parts[i].ink && parts[i].node > 0 && (parts[i].node === 1 || look[parts[i].node][0] === `${id}Top`))
  const inksOf = (i: number) => parts.filter((p) => p.ink && p.of === i)
  const course: Course = { left: [whole], bites: [] }
  const without = (gone: ReadonlySet<Part>, extra?: Soup) => {
    const tris: number[] = []
    for (const p of parts) if (!gone.has(p)) for (const i of p.tris) tris.push(i)
    if (extra) return shapeOf(joined(some(whole, tris), extra))
    const g = new THREE.BufferGeometry()
    for (const k in whole.attributes) g.setAttribute(k, whole.attributes[k])
    g.setIndex(tris)
    return g
  }
  // (what goes with what: a prawn's tail with the prawn, a roll's leaf and all that's in it with the roll)
  const goes = new Map<number, number[]>()
  if (id === 'Tempura' || id === 'HandRoll') {
    const big = mine.filter((i) => parts[i].tris.length > 3 * (id === 'HandRoll' ? 90 : 70)), ends = big.map((i) => { const w = waysOf(whole, parts[i].tris).long, h = parts[i].box.getSize(A).length() * 0.42; return [parts[i].at.clone().addScaledVector(w, h), parts[i].at.clone().addScaledVector(w, -h)] })
    for (const i of mine) {
      if (big.includes(i) || (id === 'Tempura' && parts[i].tris.length > 3 * 20)) continue
      let best = Infinity, to = big[0]
      big.forEach((b, k) => { const d = Math.min(ends[k][0].distanceTo(parts[i].at), ends[k][1].distanceTo(parts[i].at)); if (d < best) { best = d; to = b } })
      goes.set(to, [...(goes.get(to) ?? []), i])
    }
  }
  const apart = new Set([...goes.values()].flat()), withIt = (i: number) => [i, ...(goes.get(i) ?? [])]
  /** a mouthful of some of its own pieces, the biggest in the middle, the rest beside it */
  const held = (group: number[], cut = CUT[id]): Mouthful => {
    const by = group.slice().sort((a, b) => parts[b].tris.length * parts[b].size.lengthSq() - parts[a].tris.length * parts[a].size.lengthSq()).slice(0, AT_ONCE[id] ?? 2)
    const one = parts[by[0]], w = waysOf(whole, one.tris)
    // (its mouth end: a prawn's head, its tail in the tips; a roll's open end; else the one that's up)
    const tail = goes.get(by[0]), to = tail?.length ? A.set(0, 0, 0) : null
    if (to && tail) { for (const i of tail) to.add(parts[i].at); to.multiplyScalar(1 / tail.length).sub(one.at) }
    if (to ? to.dot(w.long) * (id === 'HandRoll' ? 1 : -1) < 0 : w.long.y + 0.4 * w.long.z < 0) w.long.negate()
    const turn = (l: THREE.Vector3, t: THREE.Vector3) => { const x = t.clone().addScaledVector(l, -t.dot(l)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, l, new THREE.Vector3().crossVectors(x, l))) }
    const q = turn(w.long, w.thin), bits: Soup[] = [], food1: Soup[] = []
    let left = 0, right = 0, all = 0
    if (tail?.length) {
      // (all of it as it lay: a prawn and its tail; a roll, its leaf, its rice, what's in it)
      for (const i of withIt(by[0])) { food1.push(turned(some(whole, parts[i].tris), q, one.at, B.set(0, 0, 0))); for (const k of inksOf(i)) bits.push(turned(some(whole, k.tris), q, one.at, B.set(0, 0, 0))) }
    } else by.forEach((i, k) => {
      const p = parts[i], v = k ? waysOf(whole, p.tris) : w
      if (k && v.long.dot(w.long) < 0) v.long.negate()
      const qi = k ? turn(v.long, v.thin) : q, s = turned(some(whole, p.tris), qi, p.at, B.set(0, 0, 0)), [a, b] = reach(s, 0), x = k === 0 ? 0 : k % 2 ? right + (b - a) * 0.42 : left - (b - a) * 0.42
      if (k === 0) { left = a; right = b } else if (k % 2) right = x + b * 0.9; else left = x + a * 0.9
      const by2 = new THREE.Vector3(x, 0.004 * rough(k, 3, 1), 0.003 * rough(k, 8, 2))
      for (let c = 0; c < s.pos.length; c += 3) { s.pos[c] += by2.x; s.pos[c + 1] += by2.y; s.pos[c + 2] += by2.z }
      food1.push(s)
      for (const r of inksOf(i)) bits.push(turned(some(whole, r.tris), qi, p.at, by2))
    })
    const f = joined(...food1), ln = joined(...bits), [y0, y1] = reach(f, 1), [x0, x1] = reach(f, 0), half = HALVES.has(id) && !!cut
    all = y1 - y0
    // (about its own middle, tail and all)
    const mid = (y0 + y1) / 2
    for (const s of [...food1, f, ln]) for (let i = 1; i < s.pos.length; i += 3) s.pos[i] -= mid
    const n = new THREE.Vector3(0, 1, 0), d = 0
    return { at: one.at.clone().addScaledVector(w.long, mid), held: shapeOf(joined(f, ln)), turn: q, long: all, wide: x1 - x0,
      bitten: half ? shapeOf(joined(...food1.map((s) => sliced(s, n, d, 0.0035, { raw: fleshRaw(cut.flesh, cut.grain), deep: cut.deep }, 9)), sliced(ln, n, d + 0.0012, 0, null))) : null }
  }
  if (id === 'EggDropSoup') {
    // (its face lower each time, and the line round it; drunk up, its bowl's own bottom)
    const face = parts.filter((p) => p.node === 1 || (p.ink && p.node === 0 && p.at.y > 0.03 && p.size.y < 0.002)), gone = new Set(face), y0 = SOUP_AT[0][0], yolk = parts.find((p) => p.node === 1)
    for (let k = 1; k <= N; k++) {
      const at = SOUP_AT[k]
      if (!at || k === N) { course.left.push(without(gone, bowlIn())); continue }
      const s = some(whole, face.flatMap((p) => p.tris))
      for (let i = 0; i < s.pos.length; i += 3) { s.pos[i] *= at[1]; s.pos[i + 2] *= at[1]; s.pos[i + 1] += at[0] - y0 }
      course.left.push(without(gone, joined(s, bowlIn())))
    }
    const mid = yolk ? some(whole, yolk.tris) : null, uv: [number, number] = mid ? [mid.uv[0] * 0.5 + 0.42, mid.uv[1] * 0.5 + 0.23] : [0.84, 0.46]
    for (let k = 0; k < N; k++) {
      const s = lump(uv, fleshRaw('#f7d774', false), 0.0085, 0.034, k), y = SOUP_AT[Math.min(k, SOUP_AT.length - 1)][0]
      course.bites.push({ at: new THREE.Vector3(0.008 * rough(k, 1), y, 0.012), held: shapeOf(inked(s)), bitten: null, turn: new THREE.Quaternion(), long: 0.034, wide: 0.015 })
    }
    return course
  }
  if (id === 'Omurice' || id === 'Hiyayakko') {
    // (cut into from its right-hand end, each cut a little aslant of the last; what lies on what's gone, gone with it)
    const body = mine.find((i) => parts[i].node === 1)!, p = parts[body], over = mine.filter((i) => i !== body), c = CUT[id], raw = fleshRaw(c.flesh, c.grain), [x0, x1] = [p.box.min.x, p.box.max.x], step = (x1 - x0) / N
    const flesh = some(whole, p.tris), line = joined(...inksOf(body).map((k) => some(whole, k.tris))), skin = shapeOf(flesh)
    for (let k = 0; k < N; k++) {
      const d0 = x1 - step * k, x = d0 - step * 0.42, z = p.at.z + 0.006 * rough(k, 5), s = skinOver(skin, x, z)
      course.bites.push({ at: new THREE.Vector3(x, s?.y ?? p.box.max.y, z), held: shapeOf(inked(lump(s?.uv ?? [0, 0], raw, 0.0145, 0.036, k + 3))), bitten: null, turn: new THREE.Quaternion(), long: 0.036, wide: 0.025 })
      if (k === N - 1) { course.left.push(without(new Set([p, ...inksOf(body), ...over.flatMap((i) => [parts[i], ...inksOf(i)])]))); break }
      const a = (k % 2 ? -1 : 1) * 0.13, n = new THREE.Vector3(Math.cos(a), id === 'Omurice' ? 0.22 : 0.05, Math.sin(a)).normalize(), d = n.dot(A.set(d0 - step, p.at.y, p.at.z))
      const off = over.filter((i) => n.dot(parts[i].at) - d > -0.004), gone = new Set([p, ...inksOf(body), ...off.flatMap((i) => [parts[i], ...inksOf(i)])])
      course.left.push(without(gone, joined(sliced(flesh, n, d, id === 'Omurice' ? 0.0022 : 0.0009, { raw, deep: c.deep }), sliced(line, n, d + 0.0016, 0, null))))
    }
    return course
  }
  // (what's in loose pieces: along the row from the right, or down from the top of the heap; the two rolls one at a time)
  const order = mine.filter((i) => !apart.has(i)).sort((a, b) => { const p = parts[a].at, q = parts[b].at; return id === 'HandRoll' || ROWS.has(id) ? q.x - p.x : q.y + 0.12 * q.z - p.y - 0.12 * p.z })
  const gone = new Set<Part>(), pods: Part[] = []
  let from = 0
  for (let k = 0; k < N; k++) {
    const to = Math.round((order.length * (k + 1)) / N), group = order.slice(from, to)
    from = to
    if (group.length) course.bites.push(held(group))
    for (const i of group.flatMap(withIt)) { gone.add(parts[i]); for (const q of inksOf(i)) gone.add(q) }
    // (the beans' pods, sucked empty, left along the far side of the plate: those of the mouthful before, and of them all at the last)
    course.left.push(without(gone, id === 'Edamame' ? emptied(whole, k === N - 1 ? [...pods, ...group.map((i) => parts[i])] : pods, parts) : undefined))
    for (const i of group) pods.push(parts[i])
  }
  return course
}
/** the soup bowl's own inside under its soup, which its model stops short of (nothing of it was ever seen): from where its wall ends (dish and all) to its floor */
function bowlIn(): Soup {
  const s = soup(), N = 16, rings = [[0.0482, 0.0355], [0.0452, 0.0255], [0.0362, 0.0135], [0.0262, 0.0075]] as const, at: number[][] = []
  for (const [k, [r, y]] of rings.entries()) at.push(Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, up = [0.32, 0.45, 0.8, 0.98][k], out = Math.sqrt(1 - up * up)
    s.pos.push(Math.cos(a) * r, y, Math.sin(a) * r); s.nor.push(-Math.cos(a) * out, up, -Math.sin(a) * out); s.uv.push(0.11, 0.603); s.raw.push(0, 0, 0)
    return s.pos.length / 3 - 1
  }))
  for (let k = 0; k + 1 < at.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; s.idx.push(at[k][i], at[k + 1][i], at[k + 1][j], at[k][i], at[k + 1][j], at[k][j]) }
  const f = at[at.length - 1]
  for (let a = 0, b = N - 1; a + 1 < b; a++, b--) { s.idx.push(f[a], f[b], f[a + 1]); if (a + 1 < b - 1) s.idx.push(f[a + 1], f[b], f[b - 1]) }
  return s
}
/** pods with nothing left in them: flat, side by side round the plate's far edge */
function emptied(g: THREE.BufferGeometry, pods: readonly Part[], parts: readonly Part[]): Soup {
  return joined(...pods.map((p, k) => {
    const s = joined(some(g, p.tris), ...parts.filter((q) => q.ink && parts[q.of] === p).map((q) => some(g, q.tris))), a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.27, w = waysOf(g, p.tris).long, turn = -Math.atan2(w.z, w.x) - a + Math.PI / 2 + rough(k, 2) * 0.7, c = Math.cos(turn), t = Math.sin(turn), r = 0.066 + 0.008 * rough(k, 6)
    for (let i = 0; i < s.pos.length; i += 3) {
      const x = s.pos[i] - p.at.x, z = s.pos[i + 2] - p.at.z
      s.pos[i] = Math.cos(a) * r + (x * c + z * t) * 0.82; s.pos[i + 2] = Math.sin(a) * r + (z * c - x * t) * 0.82
      s.pos[i + 1] = 0.0125 + (s.pos[i + 1] - p.box.min.y) * 0.34 + 0.002 * (k % 3)
    }
    return s
  }))
}

/** dish `id`, how it comes apart (`look`: what it's put together of, Stove's DISH_LOOK) */
export function courseOf(food: StoveFood, id: string, look: Stacked | undefined): Course | null {
  let all = COURSES.get(food)
  if (!all) COURSES.set(food, (all = new Map()))
  let c = all.get(id)
  if (!c) { if (!look) return null; all.set(id, (c = made(food, id, look))) }
  return c
}
export const courseNow = (id: string) => (SERVED_FOOD.food ? courseOf(SERVED_FOOD.food, id, SERVED_FOOD.look[id]) : null)
let RICE: Mouthful | null = null
/** a mouthful of rice, as the paddle's lump of it but smaller: flat between the tips */
export function riceBite(): Mouthful | null {
  if (RICE || !SERVED_FOOD.food) return RICE
  const g = SERVED_FOOD.food.shape([['ShamojiRice', 0]]), all = g.index ? Array.from(g.index.array) : []
  if (!all.length) return null
  const s = turned(some(g, all), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), new THREE.Vector3(0, 0.0085, 0), new THREE.Vector3())
  for (let i = 0; i < s.pos.length; i += 3) { s.pos[i] *= 0.95; s.pos[i + 1] *= 0.78; s.pos[i + 2] *= 0.66 }
  return (RICE = { at: new THREE.Vector3(), held: shapeOf(s), bitten: null, turn: new THREE.Quaternion(), long: 0.034, wide: 0.0165 })
}
/** how many mouthfuls of it are gone, `left` (0..1) of it to go */
export const gonOf = (id: string, left: number) => { const n = sideBites(id); return Math.min(n, Math.max(0, Math.round((1 - left) * n))) }
