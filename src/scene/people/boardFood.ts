// What the third cook makes at the board before the fryer (item 1829; where each of these is and when: game/staff/prepWork): a potato in its skin, the same in slabs, then in
// sticks, and the heap of them; a sweet potato and its slices, the prawns, the bowl of batter and what's been put in it. Parts of the cook's own mesh as the knife is
// (StaffFigure's heldPieces): no draw of their own, scaled to nothing when they're not there. In the figure's own units, each about its own middle (the heap and the bowl
// about their foot, the sweet potato about its cut face), the blade's way along +z.
import * as THREE from 'three'
import { BATTER, BOWL, COATED, HEAP, LOG, POTATO, PRAWN, PREP_BOWL, PREP_PIECES, ROW, SHRIMP, SKIN, SLAB, SLICE, YAM } from '@/game/staff/prepWork'
import { flatShape, type Corner } from './flatShape'

const c = (hex: string) => new THREE.Color(hex)
const PEEL = c('#a87a4b'), PITH = c('#ecd9a2'), RIND = c('#d8b675'), FLESH = c('#f3dc8e'), RAW = c('#f7e6ab'), SHADE = c('#e8cb7c')
const YAM_SKIN = c('#8f3d58'), YAM_FLESH = c('#f4d272'), PALE = c('#ecd6cb'), PINK = c('#dca893'), RED = c('#c9593c')
const STEEL = c('#aab7bf'), INSIDE = c('#d3dce1'), RIM = c('#e9eff1'), CREAM = c('#f6ecca'), SWIRL = c('#e6d5a2'), COAT = c('#f1e1b4')

const { long: L, wide: W, high: H } = POTATO
type Shape = ReturnType<typeof flatShape>
const LAST = 5

/** the potato's outline seen along the blade: half as high as it is so far out (a share of half its width), squared off as it's peeled */
const highAt = (u: number) => H * (u < 0.3 ? 1 : u < 0.7 ? 0.93 : 0.62)
/** along it: how far, how high it is there, how far out its sides are of what they reach past the last slab */
const ALONG = [[-1, 0.55, 0.35], [-0.5, 0.96, 0.95], [0.5, 0.96, 0.95], [1, 0.55, 0.35]] as const
/** one of its five slabs */
function slab(s: Shape, i: number) {
  const u0 = -1 + 0.4 * i, u1 = u0 + 0.4
  const outer = (u: number, inner: number, g: number) => W * (Math.abs(u) > 0.9 ? inner + (u - inner) * g : u)
  s.loft([FLESH], ALONG.map(([v, h, g]): Corner[] => {
    const x0 = outer(u0, u1, g), x1 = outer(u1, u0, g), y0 = highAt(Math.abs(u0)) * h, y1 = highAt(Math.abs(u1)) * h
    return [[x0, -y0, v * L], [x1, -y1, v * L], [x1, y1, v * L], [x0, y0, v * L]]
  }), [FLESH, FLESH])
}
/** one of the five rows of sticks it's in on its side, five high: each cut's level, how far out the last row's sides are there, how long the sticks */
const LEVELS = [-1, -0.6, -0.2, 0.2, 0.6, 1] as const, SIDES = [0.64, 0.93, 1, 1, 0.93, 0.64] as const, SHORT = [0.64, 0.95, 1, 1, 0.95, 0.64] as const, ROWS = [0.74, 0.97, 1, 0.97, 0.74] as const
function row(s: Shape, i: number) {
  const tint = (k: number) => (k % 2 ? SHADE : RAW)
  const right = (k: number) => H * (i === 4 ? Math.max(0.61, SIDES[k]) : -0.6 + 0.4 * i), left = (k: number) => -H * (i === 0 ? Math.max(0.61, SIDES[k]) : 1 - 0.4 * i)
  const at = (x: number, k: number, end: 1 | -1): Corner => [x, LEVELS[k] * W, end * L * SHORT[k] * ROWS[i]]
  const round = (end: 1 | -1) => [...LEVELS.map((_, k) => at(right(k), k, end)), ...LEVELS.map((_, k) => at(left(LAST - k), LAST - k, end))]
  s.loft([0, 1, 2, 3, 4, 4, 4, 3, 2, 1, 0, 0].map(tint), [round(-1), round(1)])
  for (let k = 0; k < LAST; k++) {
    s.face(tint(k), at(left(k), k, 1), at(right(k), k, 1), at(right(k + 1), k + 1, 1), at(left(k + 1), k + 1, 1))
    s.face(tint(k), at(right(k), k, -1), at(left(k), k, -1), at(left(k + 1), k + 1, -1), at(right(k + 1), k + 1, -1))
  }
}
/** a strip of its skin, a quarter of the way round it, thin, clear of what's under it: the `i`th off, so on its right as it's rolled that far (prepWork's peel) */
const OUT = 0.002, THIN = 0.0018, EDGE = 0.0224
function strip(s: Shape, i: number) {
  const side = (3 - i) % 2 === 0, turn = Math.PI + (Math.PI / 2) * (3 - i), C = Math.round(Math.cos(turn)), S = Math.round(Math.sin(turn))
  // (as it faces +x, or +y laid over to +x; then turned to the side it's on)
  const across = side ? [[EDGE, -EDGE], [W + OUT, -0.0165], [W + OUT, 0.0165], [EDGE, EDGE]] : [[EDGE, -EDGE], [H + OUT, -0.0122], [H + OUT, 0.0122], [EDGE, EDGE]]
  const corner = ([x, y]: readonly number[], v: number, k: number, thin: number): Corner => { const q = k * (1 - thin / Math.hypot(x, y)); return [(C * x - S * y) * q, (S * x + C * y) * q, v * L] }
  s.loft([PEEL, PEEL, PEEL, RIND, PITH, PITH, PITH, RIND], ([[-1, 0.76], [-0.45, 1], [0.45, 1], [1, 0.76]] as const).map(([v, k]) => [
    ...across.map((p) => corner(p, v, k, 0)), ...[...across].reverse().map((p) => corner(p, v, k, THIN))]), [RIND, RIND])
}

/** a shape's corners put somewhere */
const placed = (m: THREE.Matrix4) => { const v = new THREE.Vector3(); return (p: Corner): Corner => { v.set(p[0], p[1], p[2]).applyMatrix4(m); return p[3] ? [v.x, v.y, v.z, p[3]] : [v.x, v.y, v.z] } }
const somewhere = (x: number, y: number, z: number, turn: number, lean = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, lean, 'YXZ')), new THREE.Vector3(1, 1, 1))

/** the heap: sticks in a loose bundle, three high */
function heap(s: Shape) {
  const w = 0.0053, wide = 0.0112
  const LAID = [[-2, 0, 0.05, 0.002], [-1, 0, -0.04, -0.003], [0, 0, 0.02, 0.004], [1, 0, -0.06, -0.001], [2, 0, 0.03, 0.003],
    [-1.5, 1, -0.07, 0.003], [-0.5, 1, 0.05, -0.004], [0.5, 1, -0.02, 0.001], [1.5, 1, 0.08, -0.002], [-0.6, 2, 0.16, 0.001], [0.6, 2, -0.12, -0.003]] as const
  LAID.forEach(([x, y, turn, z], i) => {
    const to = placed(somewhere(x * wide, w + y * 0.0102, z, turn)), l = 0.031 + 0.004 * ((i * 7) % 3)
    s.loft([i % 2 ? SHADE : RAW, i % 2 ? RAW : FLESH], [-l, l].map((e) => ([[-w, -w, e], [w, -w, e], [w, w, e], [-w, w, e]] as Corner[]).map(to)), [RAW, RAW])
  })
}
/** `n` corners round the way +x points, `y` high and `z` deep */
const ring = (n: number, x: number, y: number, z: number, colour?: THREE.Color): Corner[] => Array.from({ length: n }, (_, k) => {
  const a = (2 * Math.PI * (k + 0.5)) / n, at = [x, y * Math.cos(a), z * Math.sin(a)] as const
  return colour ? [...at, colour] : at
})
/** ... and round the upright */
const hoop = (n: number, r: number, y: number): Corner[] => Array.from({ length: n }, (_, k) => { const a = (2 * Math.PI * k) / n; return [r * Math.sin(a), y, r * Math.cos(a)] })

/** a prawn's front, from its head's end to a little past its middle; its tail, from a little before that to its fan */
const front = (s: Shape) => s.loft([PALE], [ring(6, -SHRIMP.long, 0.0045, 0.004, PINK), ring(6, -0.031, 0.0088, 0.0078, PALE), ring(6, -0.014, SHRIMP.high, 0.009, PINK), ring(6, 0.003, 0.0098, 0.0084, PALE)], [PINK, PALE])
const tail = (s: Shape) => s.loft([PALE], [ring(6, -0.003, 0.0098, 0.0084, PALE), ring(6, 0.012, 0.0084, 0.0072, PINK), ring(6, 0.024, 0.0054, 0.0048, PALE), ring(6, 0.028, 0.0036, 0.005, RED), ring(6, SHRIMP.long + 0.003, 0.0017, 0.0125, RED)], [PALE, RED])

/** the bowl: its foot, its belly, its rim, down inside to under the batter */
function bowl(s: Shape) {
  const n = 12, r = PREP_BOWL.wide, h = PREP_BOWL.high
  s.loft([STEEL], [hoop(n, 0.026, 0), hoop(n, 0.0425, 0.016), hoop(n, r, h)], [STEEL])
  s.loft([RIM], [hoop(n, r, h), hoop(n, r - 0.0032, h)])
  s.loft([INSIDE], [hoop(n, r - 0.0032, h), hoop(n, 0.038, 0.02)], [undefined, INSIDE])
}
/** the batter's top in it, streaked, so its going round is seen */
const batter = (s: Shape) => s.face(CREAM, ...hoop(12, 0.0408, 0).map(([x, y, z], k): Corner => [x, y, z, k % 4 < 2 ? CREAM : SWIRL]))
/** what's been put in it, about the batter's top: two prawns in their coats, their tails out of them, and two slices */
function coated(s: Shape) {
  for (const [x, z, turn] of [[-0.004, 0.013, 0.45], [0.004, -0.013, -0.3]] as const) {
    const to = placed(somewhere(x, 0.0035, z, turn, 0.12)), at = (q: number, y: number, w: number, colour: THREE.Color) => ring(6, q, y, w, colour).map(to)
    s.loft([COAT], [at(-0.027, 0.005, 0.005, COAT), at(-0.014, 0.0105, 0.0105, SWIRL), at(0.008, 0.0098, 0.0096, COAT), at(0.018, 0.0045, 0.0048, RED), at(0.029, 0.0018, 0.011, RED)], [COAT, RED])
  }
  for (const [x, z, turn, lean] of [[-0.021, -0.017, 0.7, 0.75], [0.021, 0.018, -0.4, -0.8]] as const) {
    const to = placed(somewhere(x, 0.002, z, turn, lean)), at = (q: number) => ring(6, q, 0.0165, 0.0165).map(to)
    s.loft([COAT], [at(-0.005), at(0.005)], [SWIRL, SWIRL])
  }
}

/** every one of them, in prepWork's order; each closed (but the batter's top) and to be drawn with a line round it (but that) */
export function boardFood(): { geo: THREE.BufferGeometry; inked: boolean }[] {
  const all: { geo: THREE.BufferGeometry; inked: boolean }[] = new Array(PREP_PIECES)
  const make = (i: number, draw: (s: Shape) => void, inked = true) => { const s = flatShape(); draw(s); all[i] = { geo: s.geo(), inked } }
  for (let i = 0; i < 4; i++) make(SKIN + i, (s) => strip(s, i))
  for (let i = 0; i < 5; i++) { make(SLAB + i, (s) => slab(s, i)); make(ROW + i, (s) => row(s, i)) }
  make(HEAP, heap)
  make(LOG, (s) => s.loft([YAM_SKIN], [ring(8, 0, YAM.high, YAM.high), ring(8, 0.066, YAM.high, YAM.high * 1.02), ring(8, 0.09, 0.0155, 0.0155), ring(8, YAM.long, 0.0065, 0.0065)], [YAM_FLESH, YAM_SKIN]))
  for (let i = SLICE; i < PRAWN; i++) make(i, (s) => s.loft([YAM_SKIN], [ring(8, -YAM.slice / 2, YAM.high, YAM.high), ring(8, YAM.slice / 2, YAM.high, YAM.high)], [YAM_FLESH, YAM_FLESH]))
  for (let i = PRAWN; i < BOWL; i += 2) { make(i, front); make(i + 1, tail) }
  make(BOWL, bowl)
  make(BATTER, batter, false)
  make(COATED, coated)
  return all
}
