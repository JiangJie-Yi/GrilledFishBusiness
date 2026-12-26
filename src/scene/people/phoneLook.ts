import * as THREE from 'three'
import { APP_H, APP_W } from './phoneApps'

/*
 * (item 1251, the owner's 「手機要像一點」, item 625's and 649's phone again: a dark box with a pale blue card on it, its screen one flat
 * colour) A phone as a phone: a smartphone's shape (its sides twice as long as it's wide, its corners round), the front a black glass face
 * with a narrow edge round its screen, the screen an app as it would be (scene/people/phoneScreen), lit of itself; the back and sides its
 * case, in one of a dozen colours, the cameras up in its corner. In the figure's units (its hands a cartoon's, HAND_BIG).
 * (item 1951, the owner's 「然後改大支一點」: 0.08 x 0.165 x 0.009 it was. A third bigger, half as thick again, its case with a lip round the
 * glass and its edges eased, three cameras on a plate that stands off its back; everybody's the one phone: the customers', the owner's, the
 * staff's and the till's)
 */

/** its size: across, along, through (the figure's units); its corners' round and their steps; how much its edges are eased; the case's lip
 * round the glass; the black edge round the screen, at its sides and at its top and foot (the screen between them APP_W to APP_H) */
const SCREEN_W = 0.0956
export const PHONE = { w: 0.106, h: 0.0114 + (SCREEN_W * APP_H) / APP_W, d: 0.0135, r: 0.0165, seg: 3, ease: 0.0032, lip: 0.0022, edgeX: (0.106 - SCREEN_W) / 2, edgeY: 0.0057 }
/** its screen: how far it reaches either way from its middle, and how far off the phone's middle it is, on its front (half a millimetre proud
 * of the glass: no two faces in one plane) */
export const GLASS = { x: SCREEN_W / 2, y: PHONE.h / 2 - PHONE.edgeY, z: -PHONE.d / 2 - 0.0005 } as const

/** a rounded rectangle's levels from its foot to its top: for each, half its width there and its height (its corners' arcs `seg` steps
 * each), and the way out of its right side there; `inset`, that much smaller all round */
function levels(w: number, h: number, r: number, seg: number, inset = 0) {
  w -= inset * 2; h -= inset * 2; r -= inset
  const out: { hw: number; y: number; nx: number; ny: number }[] = []
  for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + (i / seg) * (Math.PI / 2)
    out.push({ hw: w / 2 - r + r * Math.cos(a), y: -h / 2 + r + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) })
  }
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * (Math.PI / 2)
    out.push({ hw: w / 2 - r + r * Math.cos(a), y: h / 2 - r + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) })
  }
  return out
}

/** a shape from its triangles' corners (positions, normals, UVs), each corner its own (not indexed, as the figure's pieces are) */
function shape(pos: number[], nrm: number[], uv?: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? new Array((pos.length / 3) * 2).fill(0), 2))
  return g
}

/**
 * The rounded slab's face at `z` (out: -1 its front, the screen's side; 1 its back): ladder-filled, a strip across it from each level to the
 * next (no fan of thin triangles from one point, MODELING.md's rule 2)
 */
function cap(lv: ReturnType<typeof levels>, z: number, out: 1 | -1) {
  const pos: number[] = [], nrm: number[] = []
  const put = (x: number, y: number) => { pos.push(x, y, z); nrm.push(0, 0, out) }
  for (let i = 0; i + 1 < lv.length; i++) {
    const a = lv[i], b = lv[i + 1]
    const L0 = [-a.hw, a.y], R0 = [a.hw, a.y], R1 = [b.hw, b.y], L1 = [-b.hw, b.y]
    // (wound so its face is the way out)
    const tri = out > 0 ? [L0, R0, R1, L0, R1, L1] : [L0, R1, R0, L0, L1, R1]
    for (const [x, y] of tri) put(x, y)
  }
  return shape(pos, nrm)
}

/** its sides, from the glass's edge round to the back's: a ring of its outline at each step of `way` (how far in from the outline, how far through), the light turning over the eased
 * edges and smooth round the corners */
function sides(lv: (inset: number) => ReturnType<typeof levels>, way: readonly (readonly [inset: number, z: number, nz: number])[]) {
  // (round it the way the back's face is wound: up the right side, down the left)
  const rings = way.map(([inset]) => { const l = lv(inset); return [...l.map((p) => ({ x: p.hw, y: p.y, nx: p.nx, ny: p.ny })), ...[...l].reverse().map((p) => ({ x: -p.hw, y: p.y, nx: -p.nx, ny: p.ny }))] })
  const pos: number[] = [], nrm: number[] = []
  const put = (r: number, i: number) => { const p = rings[r][i], nz = way[r][2], k = Math.sqrt(1 - nz * nz); pos.push(p.x, p.y, way[r][1]); nrm.push(p.nx * k, p.ny * k, nz) }
  const n = rings[0].length
  for (let r = 0; r + 1 < way.length; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = rings[r][i], b = rings[r][j]
    if (Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9) continue
    put(r, i); put(r, j); put(r + 1, j)
    put(r, i); put(r + 1, j); put(r + 1, i)
  }
  return shape(pos, nrm)
}

/** a flat octagon facing +z at `z`, its middle (x, y), ladder-filled (three strips) */
function octagon(x: number, y: number, z: number, r: number) {
  const ys = [Math.sin(-Math.PI * 3 / 8), Math.sin(-Math.PI / 8), Math.sin(Math.PI / 8), Math.sin(Math.PI * 3 / 8)].map((s) => s * r)
  const hw = [Math.cos(-Math.PI * 3 / 8), Math.cos(-Math.PI / 8), Math.cos(Math.PI / 8), Math.cos(Math.PI * 3 / 8)].map((c) => c * r)
  const pos: number[] = [], nrm: number[] = []
  for (let i = 0; i < 3; i++) {
    const L0 = [x - hw[i], y + ys[i]], R0 = [x + hw[i], y + ys[i]], R1 = [x + hw[i + 1], y + ys[i + 1]], L1 = [x - hw[i + 1], y + ys[i + 1]]
    for (const [px, py] of [L0, R0, R1, L0, R1, L1]) { pos.push(px, py, z); nrm.push(0, 0, 1) }
  }
  return shape(pos, nrm)
}

/** the cases they come in */
export const PHONE_CASES = ['#1d1e22', '#e9e5dd', '#26344f', '#b53b3b', '#efb7c6', '#a6d6c4', '#d6c29a', '#8a7ec0', '#6a8dab', '#3f5f49', '#f1d26a', '#5a5f66']

/** shapes as one */
function joined(parts: THREE.BufferGeometry[]) {
  const g = new THREE.BufferGeometry()
  for (const k of ['position', 'normal', 'uv'] as const) {
    const all = parts.map((p) => p.attributes[k].array as Float32Array), out = new Float32Array(all.reduce((n, a) => n + a.length, 0))
    let at = 0
    for (const a of all) { out.set(a, at); at += a.length }
    g.setAttribute(k, new THREE.BufferAttribute(out, k === 'uv' ? 2 : 3))
  }
  for (const p of parts) p.dispose()
  return g
}

/**
 * The phone's pieces, its middle at its own origin (across, along, out of its back; its screen on the -z face): its case (the back, its sides
 * and the lip round the glass, coloured as each one's own: `pic` 5, white under their tint), the black glass face, the screen (`pic` 4: its
 * UVs 0 to 1 across it as it's seen and up it, for scene/people/phoneScreen; lit of itself), the cameras' plate, three lenses and a light in
 * the back's corner. 178 triangles in all (its eased edges are 96 of them: its outline against the light is what's seen of it).
 */
export function phonePieces(): { geo: THREE.BufferGeometry; colour: string; flat?: boolean; inked?: boolean; pic?: number }[] {
  const { w, h, d, r, seg, ease, lip } = PHONE
  const lv = (inset: number) => levels(w, h, r, seg, inset)
  const caseGeo = joined([cap(lv(ease), d / 2, 1), sides(lv, [[lip, -d / 2, -1], [0, -d / 2 + ease, -0.25], [0, d / 2 - ease, 0.25], [ease, d / 2, 0.9]])])
  // (the screen: its right edge, seen from in front, at -x)
  const { x: sx, y: sy, z: sz } = GLASS
  const screen = shape(
    [sx, -sy, sz, -sx, -sy, sz, -sx, sy, sz, sx, -sy, sz, -sx, sy, sz, sx, sy, sz],
    [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1],
    [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1])
  // (the cameras: up in the back's corner, on the left seen from behind (-x); the plate's back face is in the case, left out)
  const pw = 0.038, ph = 0.04, pt = 0.0024, px = -(w / 2 - 0.0062 - pw / 2), py = h / 2 - 0.0062 - ph / 2
  const box = new THREE.BoxGeometry(pw, ph, pt).toNonIndexed(), all = box.getAttribute('position').count
  const plate = new THREE.BufferGeometry()
  for (const k of ['position', 'normal', 'uv'] as const) {
    const a = box.getAttribute(k) as THREE.BufferAttribute
    plate.setAttribute(k, new THREE.BufferAttribute((a.array as Float32Array).slice(0, (all - 6) * a.itemSize), a.itemSize))
  }
  box.dispose()
  plate.translate(px, py, d / 2 + pt / 2)
  const lensZ = d / 2 + pt + 0.0005, big = 0.0074
  const eyes = [[-0.0092, 0.0098], [-0.0092, -0.0098], [0.0094, 0]] as const
  return [
    { geo: caseGeo, colour: '#ffffff', inked: true, pic: 5 },
    { geo: cap(lv(lip), -d / 2, -1), colour: '#0f1013', inked: true },
    { geo: screen, colour: '#ffffff', flat: true, pic: 4 },
    { geo: plate, colour: '#2a2c31' },
    { geo: joined(eyes.map(([x, y]) => octagon(px + x, py + y, lensZ, big))), colour: '#0a0b0e' },
    { geo: joined(eyes.map(([x, y]) => octagon(px + x + 0.0016, py + y + 0.0018, lensZ + 0.0004, 0.0024))), colour: '#6f8fb8' },
    { geo: octagon(px + 0.0118, py + 0.0136, lensZ, 0.0026), colour: '#fff2c8' },
  ]
}
