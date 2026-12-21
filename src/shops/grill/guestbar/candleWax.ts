// The stone lantern's candle as it's drawn (item 1811, the owner's 「蠟燭要大根點、有點黃白，燃燒時會滴…他要有小燭台」): its size, its wax (a
// yellowish ivory, its upper end lit through by the flame), the wax that's run down its side and set, the wax round its foot, and the drop on
// its way (game/world/candleDrip says where each has got to). What's in the owner's hands on his way with a new one or the old one's stub
// (lanternRound.tsx) is made here too (candleShape). In the lantern's own units, the candle's own frame: its foot at 0, up y
import * as THREE from 'three'
import { RUNS, dripAt, poolAt, runLen } from '@/game/world/candleDrip'

/** the candle: how thick (its radius), how tall new, its wick, its flame's height. (0.017, 0.094, 0.01, 0.05 before item 1811, which wanted it
 * bigger: half as thick and as tall again) */
export const CANDLE = { r: 0.026, h: 0.135, wick: 0.011, flame: 0.062 }
/** how far its foot is up off the fire box's floor: the candlestick's cup's floor (blender/matchbox.py's DISH: `seat`), and the cup's lip */
export const SEAT = 0.0045
const LIP = 0.0155
/** its top (rounded in to a ring round the wick) this high on its side; burnt down, a stub this high is left */
export const CAP = 0.009, STUB_H = 0.018
/** (item 1388) a candle `left` of a new one high */
export const candleH = (left: number) => STUB_H + (CANDLE.h - STUB_H) * Math.min(1, Math.max(0, left))

/** the light through it from its flame: its upper end bright, its foot hardly (its glow's own picture, up it) */
const THROUGH = (() => {
  const H = 32, d = new Uint8Array(4 * H * 4)
  for (let j = 0; j < H; j++) {
    const v = Math.round(255 * (0.2 + 0.8 * ((j + 0.5) / H) ** 2.2))
    for (let i = 0; i < 4; i++) d.set([v, v, v, 255], (j * 4 + i) * 4)
  }
  const t = new THREE.DataTexture(d, 4, H)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
})()
/** (a yellowish white by day and by night: under the street's blue night a paler one was plain grey, not lit) */
const IVORY = '#f6dd9a'
/** its side; its top and the set wax on it; the drop on its way (fresh: brighter) */
export const SIDE_MAT = new THREE.MeshToonMaterial({ color: IVORY, emissiveMap: THROUGH })
export const WAX_MAT = new THREE.MeshToonMaterial({ color: IVORY })
export const DROP_MAT = new THREE.MeshToonMaterial({ color: '#fff0c2' })
export const WICK_MAT = new THREE.MeshToonMaterial({ color: '#2a211b' })
const WAX_GLOW = new THREE.Color('#ffc466')
/** as bright as its flame is (`shine`): the light through its side, its top's, the drop's */
export function waxGlow(shine: number) {
  SIDE_MAT.emissive.copy(WAX_GLOW).multiplyScalar(0.035 + 0.6 * shine)
  WAX_MAT.emissive.copy(WAX_GLOW).multiplyScalar(0.03 + 0.4 * shine)
  DROP_MAT.emissive.copy(WAX_GLOW).multiplyScalar(0.7 * shine)
}
/** (item 1388) its side a plain tube a unit high, drawn as high as what's left of it (its round kept), its top set on it, 14 round */
export const SIDE_GEO = new THREE.LatheGeometry([new THREE.Vector2(CANDLE.r, 0), new THREE.Vector2(CANDLE.r, 1)], 14)
export const TOP_GEO = new THREE.LatheGeometry([[1, 0], [0.96, CAP - 0.003], [0.8, CAP], [0.62, CAP - 0.0012], [0.16, CAP - 0.0028]]
  .map(([x, y]) => new THREE.Vector2(CANDLE.r * x, y)), 14)
export const WICK_GEO = new THREE.BoxGeometry(0.0036, CANDLE.wick + 0.004, 0.0036).translate(0, CAP - 0.004 + (CANDLE.wick + 0.004) / 2, 0)
/** the shapes shared by every candle drawn (never let go) */
export const WAX_SHAPES: readonly THREE.BufferGeometry[] = [SIDE_GEO, TOP_GEO, WICK_GEO]
/** a candle: its side and its top with the wick in it, on a group (sizeCandle sets it as high as it is) */
export function candleShape() {
  const side = new THREE.Mesh(SIDE_GEO, SIDE_MAT), top = new THREE.Group(), g = new THREE.Group()
  top.add(new THREE.Mesh(TOP_GEO, WAX_MAT), new THREE.Mesh(WICK_GEO, WICK_MAT))
  g.add(side, top)
  return { g, side, top }
}
export const sizeCandle = (c: { side: THREE.Object3D; top: THREE.Object3D }, h: number) => { c.side.scale.y = h - CAP; c.top.position.y = h - CAP }

/** a ridge of set wax: how wide and how proud of the side (its bulb at the end fatter), its rows down it (each a share of its length, its width's
 * and its proudness's shares), its points across a row */
const RIDGE = { w: 0.0052, d: 0.0046 }
const ROWS: readonly [number, number, number][] = [[0, 0.95, 0.35], [0.12, 0.72, 0.62], [0.55, 0.6, 0.6], [0.84, 0.85, 0.85], [0.95, 0.95, 1], [1, 0.4, 0.25]]
const ACROSS = 4
/** the wax round its foot: how many round, its rows out from the candle's side over the cup's lip and down onto the dish */
const ROUND = 18
/**
 * the wax set on one candle and round its foot, and the drop: `runs` rides on the candle (its own frame), `pool` lies on its stand, `drop` is
 * placed in the stand's frame (its foot's middle at 0, the fire box's floor). `lay` shapes them for how much of it's burnt, how high it
 * stands and how wide the wax round its foot has got (0..1); `drip` moves the drop, `t` seconds into its burning (none out)
 */
export function makeWax() {
  const P = new Float32Array(RUNS.length * ROWS.length * (ACROSS + 1) * 3), N = new Float32Array(P.length), idx: number[] = []
  RUNS.forEach(({ a }, i) => {
    const th = a * Math.PI * 2, ox = Math.cos(th), oz = Math.sin(th)
    ROWS.forEach((_, j) => {
      for (let k = 0; k <= ACROSS; k++) {
        const v = ((i * ROWS.length + j) * (ACROSS + 1) + k) * 3, f = (k / ACROSS - 0.5) * Math.PI, c = Math.cos(f), s = Math.sin(f)
        N[v] = c * ox - s * oz; N[v + 1] = j === ROWS.length - 1 ? -0.7 : j === ROWS.length - 2 ? -0.25 : 0.05; N[v + 2] = c * oz + s * ox
      }
      if (!j) return
      for (let k = 0; k < ACROSS; k++) {
        const q = (i * ROWS.length + j) * (ACROSS + 1) + k, p = q - (ACROSS + 1)
        idx.push(p, p + 1, q, q, p + 1, q + 1)
      }
    })
  })
  const rg = new THREE.BufferGeometry()
  rg.setAttribute('position', new THREE.BufferAttribute(P, 3))
  rg.setAttribute('normal', new THREE.BufferAttribute(N, 3))
  rg.setIndex(idx)
  rg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, CANDLE.h / 2, 0), CANDLE.h)
  const runs = new THREE.Mesh(rg, WAX_MAT)
  const pp = new Float32Array(4 * (ROUND + 1) * 3), pi: number[] = []
  for (let j = 1; j < 4; j++) for (let k = 0; k < ROUND; k++) { const q = j * (ROUND + 1) + k, p = q - (ROUND + 1); pi.push(p, p + 1, q, q, p + 1, q + 1) }
  const pg = new THREE.BufferGeometry()
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3))
  pg.setIndex(pi)
  pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.01, 0), 0.06)
  const pool = new THREE.Mesh(pg, WAX_MAT), drop = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), DROP_MAT)
  drop.visible = false
  drop.scale.setScalar(0.005)
  let was = [-1, -1, -1]
  return {
    runs, pool, drop,
    lay(burnt: number, h: number, wide: number) {
      if (Math.abs(burnt - was[0]) < 0.002 && Math.abs(h - was[1]) < 2e-4 && Math.abs(wide - was[2]) < 0.005) return
      was = [burnt, h, wide]
      const top = h - CAP + 0.0025
      RUNS.forEach(({ a }, i) => {
        const len = runLen(i, burnt) * top, th = a * Math.PI * 2, ox = Math.cos(th), oz = Math.sin(th), on = Math.min(1, len / 0.012)
        ROWS.forEach(([s, w, d], j) => {
          for (let k = 0; k <= ACROSS; k++) {
            const v = ((i * ROWS.length + j) * (ACROSS + 1) + k) * 3, f = (k / ACROSS - 0.5) * Math.PI
            const out = CANDLE.r - 0.0012 + (0.0012 + RIDGE.d * d) * on * Math.cos(f), side = RIDGE.w * w * on * Math.sin(f)
            P[v] = out * ox - side * oz; P[v + 1] = Math.max(0.001, top - len * s); P[v + 2] = out * oz + side * ox
          }
        })
      })
      rg.attributes.position.needsUpdate = true
      // (brimming in the cup first, then over its lip and out on the dish, further in some places than others)
      const brim = Math.min(1, wide / 0.35), over = Math.min(1, Math.max(0, (wide - 0.25) / 0.75))
      for (let k = 0; k <= ROUND; k++) {
        const th = (k / ROUND) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th)
        const o = over * (0.62 + 0.24 * Math.sin(th * 3 + 0.8) + 0.14 * Math.sin(th * 5 + 2.1))
        const rows: [number, number][] = [
          [CANDLE.r - 0.001, brim * (LIP + 0.0055)], [0.0288 + 0.0022 * brim, brim * (LIP + 0.0022)],
          [0.0290 + brim * (0.0035 + 0.0032 * o), brim * (LIP + 0.0008 - 0.0065 * o)], [0.0290 + brim * (0.0036 + 0.0082 * o), brim * (LIP - 0.0008 - 0.0092 * o)],
        ]
        rows.forEach(([r, y], j) => pp.set([r * c, y, r * s], (j * (ROUND + 1) + k) * 3))
      }
      pg.attributes.position.needsUpdate = true
      pg.computeVertexNormals()
      // (the seam's two ends one: their normals the same)
      const nn = pg.attributes.normal as THREE.BufferAttribute
      for (let j = 0; j < 4; j++) {
        const p = j * (ROUND + 1), q = p + ROUND, x = nn.getX(p) + nn.getX(q), y = nn.getY(p) + nn.getY(q), z = nn.getZ(p) + nn.getZ(q), l = Math.hypot(x, y, z) || 1
        nn.setXYZ(p, x / l, y / l, z / l); nn.setXYZ(q, x / l, y / l, z / l)
      }
      pool.visible = wide > 0.01
    },
    drip(t: number, h: number) {
      const d = dripAt(t)
      drop.visible = !!d
      if (!d) return
      const th = RUNS[d.run].a * Math.PI * 2, top = SEAT + h - CAP + 0.0025, foot = LIP + 0.004, r = CANDLE.r + RIDGE.d * 0.55
      const quick = d.down > 0 && d.down < 1 ? 1 - Math.abs(2 * d.down - 0.9) * 0.5 : 0, s = 0.0056 * d.size
      drop.position.set(r * Math.cos(th), top + (foot - top) * d.down, r * Math.sin(th))
      drop.scale.set(s * (1 + 0.5 * d.spread) * (1 - 0.15 * quick), s * (1 + 0.7 * quick) * (1 - 0.75 * d.spread), s * (1 + 0.5 * d.spread) * (1 - 0.15 * quick))
    },
    dispose() { rg.dispose(); pg.dispose(); drop.geometry.dispose() },
  }
}
export type Wax = ReturnType<typeof makeWax>
export { poolAt }
