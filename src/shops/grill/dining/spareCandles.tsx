// (item 1820, the owner's 「還欠了火柴與蠟燭」) The stone lantern's spares, on the shelf on top of the water bottles' rack (blender/jugrack.py), in
// reach of the owner from just in at the doorway, where he comes for a candle to change the lantern's (guestbar/lanternRound takes the one
// drawn here): the open pack's candles, the lantern's own ivory wax and size, the packs still shut, and the unopened matchboxes, the lantern's own
// (blender/matchbox.py's), as many of each as there are in stock (game/stock/candleStock). Pointed at, they say how many; clicked, the
// stock opens on its supplies, as the rest of the shelf's rack does.
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { CANDLE, MATCH, boxesLeft, looseCandles, shutPacks } from '@/game/stock/candleStock'
import { askPantry, SUPPLIES } from '@/shops/grill/bar'
import { SPARE_CANDLES } from '@/shops/grill/decor/spareCandleState'
import { partOver } from '@/shops/grill/decor/waterDispenser'
import { STONE_CANDLE } from '@/shops/grill/guestbar/candleParts'
import { CANDLE as WAX } from '@/shops/grill/guestbar/candleWax'

const MATCH_URL = import.meta.env.BASE_URL + 'models/matchbox.glb'
useGLTF.preload(MATCH_URL)

/** (the rack's frame) the shelf's top (blender/jugrack.py's SHELF_Y), and how far out everything on it stands flush to, just in from its
 * front edge */
const SHELF_Y = 0.591, FRONT_Z = 0.248
/** (the candles and the matches the lantern's own: `k`, as big as they are in it, in the rack's frame) the open pack: its middle along, by the
 * owner's right hand as he stands at the doorway (bossBed's STORE_IN); three candles along and two deep in it, the back row first (the front
 * right-hand one, nearest his hand, the first taken); its sides' height, its board's thickness; the shut packs, two columns two up beside it;
 * the unopened matchboxes, two columns three up at the shelf's other end (8 mm clear of the shut packs' second column, 10 of the shelf's lip) */
const OPEN_X = 0.169, BOARD = 0.0035, SHUT_MOST = 4, BOXES_X = -0.205, BOXES_MOST = 6
const sizes = (k: number) => {
  const step = 2 * WAX.r * k * 1.03, w = 3 * step + 2 * BOARD + 0.002, d = 2 * step + 2 * BOARD + 0.002, tall = WAX.h * k
  return { k, step, w, d, tall, low: tall * 0.3, shut: tall + 0.006, z: FRONT_Z - d / 2, box: [0.07 * k, 0.021 * k, 0.044 * k] as const }
}
type Sizes = ReturnType<typeof sizes>
const spotOf = (i: number, z: Sizes, out: THREE.Vector3) => out.set(OPEN_X + (i % 3 - 1) * z.step, SHELF_Y + BOARD, z.z + (i < 3 ? -z.step / 2 : z.step / 2))

/** the packs' print, kraft with one ink: the open one's front (512 x 120), a shut one's front (384 x 320), its top with the flaps' tape, and
 * plain board for the rest */
const KRAFT = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  let seed = 1820
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  g.fillStyle = '#c39a62'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(120,82,40,0.10)' : 'rgba(240,214,165,0.10)'
    g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 14, 1)
  }
  const ink = '#6b3a1c', font = "'Noto Sans TC','Microsoft JhengHei','Yu Gothic',sans-serif"
  const flame = (x: number, y: number, s: number) => {
    g.beginPath()
    g.moveTo(x, y - s)
    g.bezierCurveTo(x + s * 0.7, y - s * 0.2, x + s * 0.5, y + s * 0.5, x, y + s * 0.5)
    g.bezierCurveTo(x - s * 0.5, y + s * 0.5, x - s * 0.7, y - s * 0.2, x, y - s)
    g.fill()
  }
  g.fillStyle = ink
  g.textBaseline = 'middle'
  // (the open pack's front: a flame, its name, how many)
  flame(50, 64, 34)
  g.font = `900 80px ${font}`
  g.textAlign = 'left'
  g.fillText('蠟燭', 104, 64)
  g.font = `700 42px ${font}`
  g.fillText('6 入', 290, 70)
  // (a shut one's front: the same, upright)
  g.save()
  g.translate(0, 120)
  g.strokeStyle = ink
  g.lineWidth = 6
  g.strokeRect(22, 22, 340, 276)
  flame(80, 112, 46)
  g.fillStyle = ink
  g.fillRect(64, 138, 32, 94)
  g.textAlign = 'left'
  g.font = `900 104px ${font}`
  g.fillText('蠟燭', 134, 130)
  g.font = `700 52px ${font}`
  g.fillText('6 入', 146, 230)
  g.restore()
  // (its top: the flaps' seam under a strip of tape)
  g.fillStyle = 'rgba(214,178,120,0.85)'
  g.fillRect(384 + 54, 120, 20, 89)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
})()
const KRAFT_MAT = new THREE.MeshToonMaterial({ map: KRAFT })
/** (the picture's pixels, from its top left) */
type Rect = readonly [number, number, number, number]
const FRONT_OPEN: Rect = [0, 0, 512, 120], FRONT_SHUT: Rect = [0, 120, 384, 440], TOP: Rect = [384, 120, 512, 209], PLAIN: Rect = [390, 215, 506, 435]
type V = readonly [number, number, number]
/** faces to one geometry: each its corner at its picture's bottom left as it's seen, and its two edges from there along and up it */
function board(faces: readonly { o: V; u: V; v: V; r: Rect }[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
  const a = new THREE.Vector3(), b = new THREE.Vector3()
  for (const { o, u, v, r } of faces) {
    const at = pos.length / 3, n = a.set(...u).cross(b.set(...v)).normalize()
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      pos.push(o[0] + u[0] * i + v[0] * j, o[1] + u[1] * i + v[1] * j, o[2] + u[2] * i + v[2] * j)
      nor.push(n.x, n.y, n.z)
      uv.push((r[0] + (r[2] - r[0]) * i) / 512, 1 - (r[3] - (r[3] - r[1]) * j) / 512)
    }
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}
/** a box's four sides and top (its foot on something, never seen), its middle at x, z and its foot at y; its front's and top's pictures */
function boxFaces(x: number, y: number, z: number, w: number, h: number, d: number, front: Rect, top: Rect) {
  const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2
  return [
    { o: [l, y, f], u: [w, 0, 0], v: [0, h, 0], r: front }, { o: [r, y, b], u: [-w, 0, 0], v: [0, h, 0], r: PLAIN },
    { o: [r, y, f], u: [0, 0, -d], v: [0, h, 0], r: PLAIN }, { o: [l, y, b], u: [0, 0, d], v: [0, h, 0], r: PLAIN },
    { o: [l, y + h, f], u: [w, 0, 0], v: [0, 0, -d], r: top },
  ] as const
}
/** the open pack: its sides outside and in, their tops, its floor inside (13 quads) */
function openFaces(q: Sizes) {
  const x = OPEN_X, { z, w, d } = q, h = q.low, t = BOARD, y = SHELF_Y
  const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2, li = l + t, ri = r - t, fi = f - t, bi = b + t, wi = w - 2 * t, di = d - 2 * t, hi = h - t
  return [
    ...boxFaces(x, y, z, w, h, d, FRONT_OPEN, PLAIN).slice(0, 4),
    // (inside: looking out at each side from in it)
    { o: [ri, y + t, fi], u: [-wi, 0, 0], v: [0, hi, 0], r: PLAIN }, { o: [li, y + t, bi], u: [wi, 0, 0], v: [0, hi, 0], r: PLAIN },
    { o: [ri, y + t, bi], u: [0, 0, di], v: [0, hi, 0], r: PLAIN }, { o: [li, y + t, fi], u: [0, 0, -di], v: [0, hi, 0], r: PLAIN },
    // (their tops, front, back, right, left; its floor)
    { o: [l, y + h, f], u: [w, 0, 0], v: [0, 0, -t], r: PLAIN }, { o: [l, y + h, bi], u: [w, 0, 0], v: [0, 0, -t], r: PLAIN },
    { o: [ri, y + h, fi], u: [t, 0, 0], v: [0, 0, -di], r: PLAIN }, { o: [l, y + h, fi], u: [t, 0, 0], v: [0, 0, -di], r: PLAIN },
    { o: [li, y + t, fi], u: [wi, 0, 0], v: [0, 0, -di], r: PLAIN },
  ] as const
}

/** a candle as the lantern's is (guestbar/candleWax), its side and its rounded top in one lathe, its middle left open under the wick (96 faces);
 * its wax not the lantern's own material: that's lit through by the lantern's flame */
const IVORY_MAT = new THREE.MeshToonMaterial({ color: '#f6dd9a' }), WICK_MAT = new THREE.MeshToonMaterial({ color: '#2a211b' })
const CANDLE_GEO = new THREE.LatheGeometry([[WAX.r, 0], [WAX.r, WAX.h - 0.009], [WAX.r * 0.8, WAX.h], [WAX.r * 0.16, WAX.h - 0.0028]].map(([x, y]) => new THREE.Vector2(x, y)), 14)
const WICK_GEO = new THREE.BoxGeometry(0.0036, WAX.wick + 0.004, 0.0036).translate(0, WAX.h - 0.004 + (WAX.wick + 0.004) / 2, 0)

/** pointed at: how many candles and unopened boxes of matches there are, and that a click opens the stock's supplies; none left of one, that
 * (in red) */
function says() {
  const c = SUPPLIES.has(CANDLE), m = SUPPLIES.has(MATCH), boxes = m < 0 ? 0 : boxesLeft(m)
  const lines = [...(c < 0 ? [] : [c > 0 ? `備用蠟燭 ${c} 根` : '沒有備用蠟燭了']), ...(m < 0 ? [] : [boxes > 0 ? `沒開的火柴 ${boxes} 盒` : '沒有沒開的火柴了']), '點一下看耗材']
  // (no unopened box left's only said: the lantern's own box may well be full yet)
  return { title: '石燈籠的蠟燭與火柴', hint: lines.join('｜'), warn: c === 0 || m === 0 }
}
const HIT_MAT = new THREE.MeshBasicMaterial(), PROXY = { proxy: true }, noRay = () => {}
const HIT = new THREE.BoxGeometry(0.53, 0.2, 0.22).translate(0, SHELF_Y + 0.1, 0.14)
const V1 = new THREE.Vector3(), M1 = new THREE.Matrix4()

export function SpareCandles() {
  const gltf = useGLTF(MATCH_URL) as unknown as { scene: THREE.Group }
  // (a matchbox, shut: its sleeve and its drawer, its picture)
  const box = useMemo(() => {
    const mesh = (n: string) => gltf.scene.getObjectByName(n) as THREE.Mesh | undefined
    const map = (mesh('MatchboxSleeve')?.material as THREE.MeshStandardMaterial | undefined)?.map ?? null
    return { geos: [mesh('MatchboxSleeve')?.geometry, mesh('MatchboxDrawer')?.geometry].filter((g): g is THREE.BufferGeometry => !!g), mat: new THREE.MeshToonMaterial({ map }) }
  }, [gltf])
  const root = useRef<THREE.Group>(null), holder = useRef<THREE.Group>(null)
  const seen = useRef({ box: null as typeof box | null, loose: -1, packs: -1, boxes: -1, at: sizes(0.7) })
  const clear = useCallback(() => {
    for (const c of [...(holder.current?.children ?? [])]) {
      c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose() })
      c.removeFromParent()
    }
  }, [])
  useEffect(() => { const s = seen.current; s.box = null; return clear }, [clear])
  useEffect(() => {
    // (the next one he'd take: the front right-hand one of those standing, its foot in the world)
    const next = (foot: THREE.Vector3) => {
      const g = root.current, n = seen.current.loose
      if (!g || n < 1) return false
      g.updateWorldMatrix(true, false)
      spotOf(n - 1, seen.current.at, foot).applyMatrix4(g.matrixWorld)
      return true
    }
    SPARE_CANDLES.next = next
    return () => { if (SPARE_CANDLES.next === next) SPARE_CANDLES.next = null }
  }, [])
  useFrame(() => {
    const h = holder.current
    if (!h) return
    // (one in his hand's still in stock till it's in the lantern: the open pack one short meanwhile, the next pack not opened for it)
    const c = SUPPLIES.has(CANDLE), m = SUPPLIES.has(MATCH), k = STONE_CANDLE.palm.k / Math.max(1e-6, root.current!.getWorldScale(V1).x)
    const loose = c < 0 ? 6 : Math.max(0, looseCandles(c) - (SPARE_CANDLES.out ? 1 : 0)), packs = c < 0 ? 1 : Math.min(SHUT_MOST, shutPacks(c)), boxes = m < 0 ? 3 : Math.min(BOXES_MOST, boxesLeft(m))
    const s = seen.current
    if (s.box === box && s.loose === loose && s.packs === packs && s.boxes === boxes && Math.abs(s.at.k - k) < 1e-4) return
    const q = sizes(k)
    seen.current = { box, loose, packs, boxes, at: q }
    clear()
    const r = new THREE.Group(), add = (geo: THREE.BufferGeometry, mat: THREE.Material, at?: THREE.Matrix4) => {
      const g = geo.clone()
      if (at) g.applyMatrix4(at)
      const q = new THREE.Mesh(g, mat)
      q.castShadow = true
      q.receiveShadow = true
      r.add(q)
    }
    const kraft = board([...openFaces(q), ...Array.from({ length: packs }, (_, i) => boxFaces(OPEN_X - (1 + (i >> 1)) * (q.w + 0.006), SHELF_Y + (i % 2) * q.shut, q.z, q.w, q.shut, q.d, FRONT_SHUT, TOP)).flat()])
    r.add(new THREE.Mesh(kraft, KRAFT_MAT))
    for (let i = 0; i < loose; i++) {
      M1.makeScale(k, k, k).setPosition(spotOf(i, q, V1))
      add(CANDLE_GEO, IVORY_MAT, M1)
      add(WICK_GEO, WICK_MAT, M1)
    }
    for (let i = 0; i < boxes; i++) {
      const [bw, bh, bd] = q.box
      M1.makeScale(k, k, k).setPosition(V1.set(BOXES_X + ((i % 2) - 0.5) * (bw + 0.003), SHELF_Y + Math.floor(i / 2) * (bh + 0.0002), FRONT_Z - bd / 2))
      for (const g of box.geos) add(g, box.mat, M1)
    }
    inkModel(r, () => false, { width: 0.0012, weld: true })
    mergeByMaterial(r)
    r.traverse((o) => { (o as THREE.Mesh).raycast = noRay })
    h.add(r)
  })
  const over = useMemo(() => partOver(says, () => askPantry('supplies', 'sack'), () => true, () => holder.current), [])
  return (
    <group ref={root} name="look-sparecandles">
      <group ref={holder} />
      <mesh name="spares-hit" visible={false} geometry={HIT} material={HIT_MAT} userData={PROXY} {...over} />
    </group>
  )
}
