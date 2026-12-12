import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { signTexture } from '@/scene/props/signFont'
import { NO_RAY } from '@/scene/interact/pickable'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { drainTick, DRAIN_MAX } from '@/game/world/drain'
import { DRAIN_FLOW } from '@/shops/grill/bar'
import { skyNow } from '@/shops/grill/dining/ambient'
import { EARTH_Y } from './fixedSizes'

/**
 * The gutter along the back (雨落ち溝, item 959, the owner's 「排水孔要拿掉，要做得像是日式格局那樣長長的一條。」: a red cross on the drain there
 * (items 755, 759: a glazed pipe out of the plinth under the men's toilet, turned down into a granite catch basin with a grate) and an orange
 * line along the plinth's foot from the building's corner to the stock room's base). As a Japanese house has along its foot under the eaves:
 * a bed of black river pebbles (那智黒) the whole of that run, from the plinth's foot out to a line of granite curb stones (縁石) standing a
 * little out of the earth, set end to end with a hair's joint between; at the building's corner a short one across its end, at the stock
 * room's base that base's plinth closing it. The shop's used water (item 764, game/world/drain) runs along it from the stock room's end: a
 * sheet of water over the pebbles as thick as the flow, glints running along it, the pebbles darker while they're wet, drying over minutes.
 * In the floor's frame: along x from `a` to `b`, the plinth's face at `z`, out of it toward -z (the back's face looks to -z)
 */
export const GUTTER = {
  /** the bed: its width out from the plinth's foot, how far off the foot it starts, how far over the earth it lies */
  w: 0.2, off: 0.004, bed: 0.006,
  /** the curb stones: across, over the earth, into it, each one's length (about), the joint between, their top's chamfer */
  curb: 0.05, proud: 0.024, sunk: 0.03, piece: 0.45, joint: 0.003, chamfer: 0.005,
}
/** what it takes of the earth past its curb besides (no tufts or moss right against its outer side) */
export const GUTTER_CLEAR = 0.03

type P3 = [number, number, number]
/** a quad's two triangles, wound to face `n`, each corner's normal `n` (flat: a cut stone's faces meet on hard edges) */
function quad(pos: number[], nor: number[], p: P3[], n: P3, uv?: number[], t?: [number, number][]) {
  const [a, b, c] = p
  const cr = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
  const order = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
  for (const i of order) { pos.push(...p[i]); nor.push(...n); if (uv && t) uv.push(...t[i]) }
}
function made(pos: number[], nor: number[], uv?: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}
/**
 * A curb stone from x0 to x1, t0 to t1 out from the plinth's face at `zf` (out toward -z): its sides from under the earth up to a chamfer
 * on its top's two long edges (along x, or along t for the one across the bed's end), its top, its ends each a rectangle and a trapezoid
 * (no fan to a middle). 18 triangles
 */
function stone(pos: number[], nor: number[], x0: number, x1: number, t0: number, t1: number, zf: number, alongT = false) {
  const { proud, sunk, chamfer: e } = GUTTER
  const yb = EARTH_Y - sunk, yt = EARTH_Y + proud, ye = yt - e, s = Math.SQRT1_2
  const P = (x: number, t: number, y: number): P3 => [x, y, zf - t]
  if (!alongT) {
    quad(pos, nor, [P(x0, t0, yb), P(x1, t0, yb), P(x1, t0, ye), P(x0, t0, ye)], [0, 0, 1])
    quad(pos, nor, [P(x0, t1, yb), P(x1, t1, yb), P(x1, t1, ye), P(x0, t1, ye)], [0, 0, -1])
    quad(pos, nor, [P(x0, t0, ye), P(x1, t0, ye), P(x1, t0 + e, yt), P(x0, t0 + e, yt)], [0, s, s])
    quad(pos, nor, [P(x0, t1, ye), P(x1, t1, ye), P(x1, t1 - e, yt), P(x0, t1 - e, yt)], [0, s, -s])
    quad(pos, nor, [P(x0, t0 + e, yt), P(x1, t0 + e, yt), P(x1, t1 - e, yt), P(x0, t1 - e, yt)], [0, 1, 0])
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) {
      quad(pos, nor, [P(x, t0, yb), P(x, t1, yb), P(x, t1, ye), P(x, t0, ye)], [n, 0, 0])
      quad(pos, nor, [P(x, t0, ye), P(x, t1, ye), P(x, t1 - e, yt), P(x, t0 + e, yt)], [n, 0, 0])
    }
  } else {
    quad(pos, nor, [P(x0, t0, yb), P(x0, t1, yb), P(x0, t1, ye), P(x0, t0, ye)], [-1, 0, 0])
    quad(pos, nor, [P(x1, t0, yb), P(x1, t1, yb), P(x1, t1, ye), P(x1, t0, ye)], [1, 0, 0])
    quad(pos, nor, [P(x0, t0, ye), P(x0, t1, ye), P(x0 + e, t1, yt), P(x0 + e, t0, yt)], [-s, s, 0])
    quad(pos, nor, [P(x1, t0, ye), P(x1, t1, ye), P(x1 - e, t1, yt), P(x1 - e, t0, yt)], [s, s, 0])
    quad(pos, nor, [P(x0 + e, t0, yt), P(x0 + e, t1, yt), P(x1 - e, t1, yt), P(x1 - e, t0, yt)], [0, 1, 0])
    for (const [t, n] of [[t0, 1], [t1, -1]] as const) {
      quad(pos, nor, [P(x0, t, yb), P(x1, t, yb), P(x1, t, ye), P(x0, t, ye)], [0, 0, n])
      quad(pos, nor, [P(x0, t, ye), P(x1, t, ye), P(x1 - e, t, yt), P(x0 + e, t, yt)], [0, 0, n])
    }
  }
}
/** a picture's own run of chances, the same each time it's drawn */
function chances(from: number) {
  let seed = from
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
}
/** the pebbles' tile, 25 cm a side: black river stones (那智黒) packed close, of a few sizes, each its own dark grey, a soft sheen on its top
 * and a shade round its foot, the dark between them only where they don't meet; it repeats with no seam (each stone drawn again across
 * the edges it crosses). (Item 959's first had a third as many, black between and a bright spot on each: polka dots, not gravel) */
const PEBBLE_TILE = 0.25
const PEBBLES = signTexture(256, 256, (g) => {
  const rnd = chances(959)
  g.fillStyle = '#1d1b19'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 256, y = rnd() * 256, rx = 5 + rnd() * 6, ry = rx * (0.62 + rnd() * 0.33), a = rnd() * Math.PI
    const k = rnd(), warm = (rnd() - 0.5) * 6, l = 30 + k * 34
    const r = l + warm, gg = l, b = l - warm + 2
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      const cx = x + dx, cy = y + dy
      if (cx < -2 * rx || cx > 256 + 2 * rx || cy < -2 * rx || cy > 256 + 2 * rx) continue
      g.fillStyle = 'rgba(8,7,6,0.55)'; g.beginPath(); g.ellipse(cx + 1, cy + 1.4, rx * 1.04, ry * 1.04, a, 0, Math.PI * 2); g.fill()
      g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`; g.beginPath(); g.ellipse(cx, cy, rx, ry, a, 0, Math.PI * 2); g.fill()
      const gr = g.createRadialGradient(cx - rx * 0.3, cy - ry * 0.35, 0.3, cx - rx * 0.3, cy - ry * 0.35, rx * 0.8)
      gr.addColorStop(0, `rgba(176,174,168,${0.16 + 0.12 * k})`); gr.addColorStop(1, 'rgba(176,174,168,0)')
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, a, 0, Math.PI * 2); g.fill()
    }
  }
}, true)
// (the pebbles toon as the gravel before the door is (one program with it); their wet a darker shade of them)
const BED_MAT = new THREE.MeshToonMaterial({ map: PEBBLES })
const BED_DRY = new THREE.Color('#ffffff'), BED_WET = new THREE.Color('#9d9993')
/** its water as the washstands' tap's stream is drawn (one program with it: Restroom's WASH_STREAM); the glints the same, brighter. The sheet
 * a faint cool sheen over the wet stones, the dark of their wet the most of it (item 959's first, the tap's pale blue at 0.42, lay over
 * them as a sheet of frosted plastic) */
const waterMat = (c: string) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
const WATER_MAT = waterMat('#a9c8d6')
/** a glint's picture: bright in its middle, gone by its edges (stretched along the water to a soft streak); added to what's under it, as the
 * rain's splashes at the door are (item 959's first, a flat white bar painted over the water) */
const GLINT_TEX = signTexture(32, 32, (g) => {
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.clearRect(0, 0, 32, 32); g.fillStyle = gr; g.fillRect(0, 0, 32, 32)
})
const GLINT_MAT = new THREE.MeshBasicMaterial({ color: '#f4fbff', map: GLINT_TEX, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  blending: THREE.AdditiveBlending })
const WATER_DAY = new THREE.Color('#a9c8d6'), GLINT_DAY = new THREE.Color('#f4fbff')
/** the water's light by the sky: the day's, the dusk's and dawn's, the night's (the lantern at the back's door far off) */
const WATER_LIGHT: Record<string, number> = { day: 1, dawn: 0.7, dusk: 0.6, night: 0.3 }
/** the glints: so many on it at once, each a short streak (1 x 1 here, set to its length and width as it runs) */
const GLINTS = 8
const GLINT_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
// (their programs made with the scene as it loads (rule 7: nothing compiled in the hours): a copy of each, never shown)
{
  const t = new THREE.Group()
  t.add(new THREE.InstancedMesh(GLINT_GEO, GLINT_MAT, 1), new THREE.Mesh(GLINT_GEO, WATER_MAT))
  warmLater(t)
}
const at = new THREE.Object3D()

/** the gutter, along x from `a` to `b` by the plinth's face at `z`; `capA`, `capB` whether a curb stone closes that end (the building's
 * corner: its other end the stock room's base's plinth, where the water comes in) */
export const ShopGutter = memo(function ShopGutter({ a, b, z, capA, capB }: { a: number; b: number; z: number; capA: boolean; capB: boolean }) {
  const geo = useMemo(() => {
    const { w, off, bed, curb, piece, joint } = GUTTER
    const xa = a + (capA ? curb + joint : joint), xb = b - (capB ? curb + joint : joint)
    // (the long stones, about a piece each, all as long)
    const pos: number[] = [], nor: number[] = []
    const n = Math.max(1, Math.round((xb - xa) / piece)), len = (xb - xa - (n - 1) * joint) / n
    for (let i = 0; i < n; i++) { const s0 = xa + i * (len + joint); stone(pos, nor, s0, s0 + len, w, w + curb, z) }
    if (capA) stone(pos, nor, a, a + curb, off, w + curb, z, true)
    if (capB) stone(pos, nor, b - curb, b, off, w + curb, z, true)
    // (the pebbles' bed between the plinth's foot and the curb, its picture in tiles of PEBBLE_TILE where it lies)
    const bp: number[] = [], bn: number[] = [], bu: number[] = [], y = EARTH_Y + bed
    const uv = (x: number, t: number): [number, number] => [x / PEBBLE_TILE, t / PEBBLE_TILE]
    quad(bp, bn, [[xa, y, z - off], [xb, y, z - off], [xb, y, z - w], [xa, y, z - w]], [0, 1, 0], bu, [uv(xa, off), uv(xb, off), uv(xb, w), uv(xa, w)])
    // (the water's sheet down the bed's middle, a little over the pebbles)
    const wp: number[] = [], wn: number[] = [], yw = y + 0.0025
    quad(wp, wn, [[xa + 0.02, yw, z - 0.035], [xb - 0.02, yw, z - 0.035], [xb - 0.02, yw, z - w + 0.03], [xa + 0.02, yw, z - w + 0.03]], [0, 1, 0])
    return { curbs: made(pos, nor), bed: made(bp, bn, bu), water: made(wp, wn), xa, xb, yw }
  }, [a, b, z, capA, capB])
  useEffect(() => () => { geo.curbs.dispose(); geo.bed.dispose(); geo.water.dispose() }, [geo])
  // (the water comes in at the end that isn't closed by a stone (the stock room's), and runs to the other)
  const from = capA && !capB ? geo.xb : geo.xa, to = from === geo.xa ? geo.xb : geo.xa
  const sheet = useRef<THREE.Mesh>(null)
  const glints = useRef<THREE.InstancedMesh>(null)
  const clock = useRef(0)
  const lit = useRef('')
  useFrame((_, dt0) => {
    const dt = tick(Math.min(dt0, 0.1))
    drainTick(DRAIN_FLOW, dt)
    clock.current += dt
    const f = Math.min(DRAIN_FLOW.flow, DRAIN_MAX), on = f > 0.004, t = clock.current
    // (its light by the sky, set as the sky turns, not every frame)
    const sky = skyNow()
    if (sky !== lit.current) {
      lit.current = sky
      const k = WATER_LIGHT[sky] ?? 1
      WATER_MAT.color.copy(WATER_DAY).multiplyScalar(k)
      GLINT_MAT.color.copy(GLINT_DAY).multiplyScalar(k)
    }
    // (wet: the pebbles darker, drying over minutes)
    BED_MAT.color.copy(BED_DRY).lerp(BED_WET, DRAIN_FLOW.wet)
    // (the sheet: barely there at a trickle, a little more at a surge)
    const s = sheet.current
    if (s) { s.visible = on; WATER_MAT.opacity = on ? 0.05 + 0.13 * Math.min(1, f / 1.2) : 0 }
    // (the glints: each a streak running from the inflow to the far end, faster the more there is, spread down its length and across it)
    const gm = glints.current
    if (gm) {
      gm.visible = on
      if (on) {
        const run = to - from, speed = 0.25 + 0.35 * Math.min(1, f / DRAIN_MAX)
        for (let i = 0; i < GLINTS; i++) {
          const p = (t * speed / Math.abs(run) + i / GLINTS) % 1
          at.position.set(from + run * p, geo.yw + 0.0006, z - 0.05 - 0.1 * ((i * 0.618) % 1))
          at.scale.set(0.05 + 0.05 * ((i * 0.37) % 1), 1, 0.009)
          at.updateMatrix()
          gm.setMatrixAt(i, at.matrix)
        }
        gm.instanceMatrix.needsUpdate = true
        GLINT_MAT.opacity = Math.min(0.6, 0.25 + f * 0.4)
      }
    }
  })
  return (
    <group>
      <StaticBatch plain>
        {/* (granite, a shade over the plinth's stones: its top takes the light) */}
        <mesh geometry={geo.curbs}><meshToonMaterial color="#6f6d66" /></mesh>
      </StaticBatch>
      <mesh geometry={geo.bed} material={BED_MAT} receiveShadow raycast={NO_RAY} />
      <mesh ref={sheet} geometry={geo.water} material={WATER_MAT} visible={false} renderOrder={2} raycast={NO_RAY} />
      <instancedMesh ref={glints} args={[GLINT_GEO, GLINT_MAT, GLINTS]} visible={false} renderOrder={2} raycast={NO_RAY} frustumCulled={false} />
    </group>
  )
})
