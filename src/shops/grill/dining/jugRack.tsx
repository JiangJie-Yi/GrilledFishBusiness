// (item 1810, the owner's 「倉庫若有飲水機水桶，要實際畫上，然後記得，只要是可以互動的物件，均有邊線。」) The stock room's rack for the water dispenser's
// spare bottles, on its back wall over the milk crates (blender/jugrack.py; there's no floor free for them): as many lie in it as there are
// in stock, and the empties the water company takes back with the next delivery (game/stock/jugRack). The stock keeper takes one off it and
// puts the empty back (guestbar/stocker). Pointed at, it says how many there are; clicked, the stock opens on its supplies, as the corner's
// cartons do.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial, plainColours } from '@/scene/render/StaticBatch'
import { JUG } from '@/game/stock/jugStock'
import { RACK_FOOT, RACK_MOST, RACK_PLACES, rackEmpties, rackFull } from '@/game/stock/jugRack'
import { askPantry, SUPPLIES } from '@/shops/grill/bar'
import { DISP_SCALE, partOver, useJugShapes } from '@/shops/grill/decor/waterDispenser'
import { WATER_JUG } from '@/shops/grill/decor/waterJugState'
import { JUG_BACK, JUG_CAP, JUG_FRONT, JUG_GLOSS, JUG_INK, JUG_ORDER, JUG_WET, type JugShapes } from '@/shops/grill/decor/waterJugLook'

const RACK_URL = import.meta.env.BASE_URL + 'models/jugRack.glb'
useGLTF.preload(RACK_URL)
const noHit = () => {}

/** the line round a lying bottle's ends as it's seen from the room, a little over it: under its last rib by the neck, and over its first by
 * the foot, from side to side (the lines down its two sides are the model's own, JugInk; `W` its width, blender/waterbottle.py's INK_W). In
 * the bottle's own frame: laid down its z is down */
const W = 0.0017, ROUND = 10
function endLines(shell: THREE.BufferGeometry, h: number): THREE.BufferGeometry {
  const p = shell.attributes.position
  const rib = (lo: number, hi: number, neck: boolean) => {
    let r = 0, y = 0
    for (let i = 0; i < p.count; i++) {
      const at = p.getY(i), d = Math.hypot(p.getX(i), p.getZ(i))
      if (at < lo * h || at > hi * h) continue
      if (d > r + 1e-4 || (d > r - 1e-4 && (neck ? at > y : at < y))) { r = Math.max(r, d); y = at }
    }
    return { r, y }
  }
  const pos: number[] = [], idx: number[] = []
  for (const [at, down] of [[rib(0.6, 1, true), 1], [rib(0, 0.25, false), -1]] as const) {
    const from = pos.length / 3
    for (let i = 0; i <= ROUND; i++) {
      const a = (Math.PI * i) / ROUND
      for (const r of [at.r - 0.0005, at.r + W]) pos.push(r * Math.cos(a), at.y, down * r * Math.sin(a))
    }
    for (let i = 0; i < ROUND; i++) { const q = from + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}
/** some of a bottle's shapes put together, just where they are (its ink's) */
const plainOf = (g: THREE.BufferGeometry) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position.clone()); o.setIndex(g.index!.clone()); return o }

/** a bottle's shape lying in each of the rack's places, all in one: drawn at whichever places have one (each one draw, no more programs: an
 * instanced one would have needed its own). Laid down with its neck to the room and its picture's middle up, the way it's looked at */
type Row = { geo: THREE.BufferGeometry; all: THREE.TypedArray; each: number }
const LIE = new THREE.Matrix4(), SIZE = new THREE.Vector3(DISP_SCALE, DISP_SCALE, DISP_SCALE)
function rowOf(shape: THREE.BufferGeometry, names: string[]): Row {
  const parts = RACK_PLACES.map((at) => {
    const g = new THREE.BufferGeometry()
    for (const n of names) g.setAttribute(n, shape.attributes[n].clone())
    g.setIndex(shape.index!.clone())
    return g.applyMatrix4(LIE.makeRotationX(Math.PI / 2).scale(SIZE).setPosition(at.x, at.y, RACK_FOOT))
  })
  const geo = mergeGeometries(parts)!
  for (const g of parts) g.dispose()
  geo.computeBoundingSphere()
  geo.setDrawRange(0, 0)
  return { geo, all: geo.index!.array.slice(), each: shape.index!.count }
}
/** drawn at these places only (its triangles there first in its list, as many of it drawn) */
function drawnAt(row: Row, places: readonly number[]) {
  const list = row.geo.index!
  places.forEach((k, i) => { (list.array as Uint16Array).set(row.all.subarray(k * row.each, (k + 1) * row.each) as Uint16Array, i * row.each) })
  list.needsUpdate = true
  row.geo.setDrawRange(0, places.length * row.each)
}
const rowsOf = (s: JugShapes) => {
  const line = mergeGeometries([...(s.ink ? [plainOf(s.ink)] : []), s.capInk, endLines(s.shell, s.h)])!
  return {
    back: rowOf(s.bare, ['position', 'normal', 'uv']), front: rowOf(s.bare, ['position', 'normal', 'uv']), cap: rowOf(s.cap, ['position', 'normal']), water: rowOf(s.water, ['position', 'normal', 'uv']),
    ink: rowOf(line, ['position']), gloss: rowOf(s.gloss, ['position', 'normal']),
  }
}

/** pointed at: the spares and the empties, and that a click opens the stock's supplies; none left, that (in red) */
function says() {
  // (one in the stock keeper's arms on its way to the dispenser isn't on it)
  const have = SUPPLIES.has(JUG), n = have > 0 && WATER_JUG.out ? have - 1 : have
  if (n === 0) return { title: '備用桶裝水', hint: '沒有備用桶了：點一下訂水', warn: true }
  const lines = n > 0 ? [`備用 ${n} 桶`] : []
  if (WATER_JUG.empties > 0) lines.push(`空桶 ${WATER_JUG.empties} 個，下次送水時收走`)
  lines.push('點一下看耗材')
  return { title: '備用桶裝水', hint: lines.join('｜') }
}
/** where it's pointed at: the bottles over, the one under (unseen; its own frame); in the editor its stand-in (`proxy`): a click on a bottle
 * chooses the rack (the bottles themselves answer no ray, and its frame's thin) */
const HIT_MAT = new THREE.MeshBasicMaterial(), PROXY = { proxy: true }
const HIT_OVER = new THREE.BoxGeometry(0.78, 0.26, 0.34).translate(0, 0.83, 0.17), HIT_UNDER = new THREE.BoxGeometry(0.28, 0.25, 0.34).translate(0.1425, 0.575, 0.17)

/** the rack (its back on the wall at its z 0, the floor at its y 0, the room toward +z) and the bottles in it */
export function JugRack() {
  const gltf = useGLTF(RACK_URL) as unknown as { scene: THREE.Group }
  const frame = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = new THREE.MeshToonMaterial({ color: (m.material as THREE.MeshStandardMaterial).color.clone() })
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, undefined, { width: 0.0015, weld: true })
    plainColours(r)
    mergeByMaterial(r)
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.userData.worldMerge = true })
    return r
  }, [gltf])
  const shapes = useJugShapes()
  const rows = useMemo(() => shapes && rowsOf(shapes), [shapes])
  useEffect(() => () => { if (rows) for (const r of Object.values(rows)) r.geo.dispose() }, [rows])
  const root = useRef<THREE.Group>(null), lit = useRef<THREE.Group>(null)
  useEffect(() => {
    const g = root.current
    WATER_JUG.rack = g
    return () => { if (WATER_JUG.rack === g) WATER_JUG.rack = null }
  }, [])
  // (what's on it: the stock's count looked at, a delivery taking the empties away; told apart from the last look, drawn again only then)
  const seen = useRef({ rows: null as typeof rows, full: -1, empty: -1 })
  useFrame(() => {
    if (!rows) return
    const have = SUPPLIES.has(JUG), J = WATER_JUG
    if (have >= 0 && have !== J.stock) {
      if (J.stock >= 0) J.empties = rackEmpties(J.empties, J.stock, have)
      J.stock = have
      if (J.out === 2) J.out = 0
    }
    const full = rackFull(Math.max(0, have), J.out ? 1 : 0), empty = Math.min(J.empties, RACK_MOST - full), s = seen.current
    if (rows === s.rows && full === s.full && empty === s.empty) return
    seen.current = { rows, full, empty }
    const spares = Array.from({ length: full }, (_, k) => k), empties = Array.from({ length: empty }, (_, k) => RACK_MOST - 1 - k)
    drawnAt(rows.water, spares)
    drawnAt(rows.back, empties)
    for (const r of [rows.front, rows.cap, rows.ink, rows.gloss]) drawnAt(r, [...spares, ...empties])
  })
  const over = useMemo(() => partOver(says, () => askPantry('supplies', 'sack'), () => true, () => lit.current), [])
  return (
    <group ref={root} name="look-jugrack">
      <group ref={lit}>
        <primitive object={frame} />
        {rows && <mesh name="RackFront" geometry={rows.front.geo} material={JUG_FRONT} renderOrder={JUG_ORDER.front} raycast={noHit} />}
        {rows && <mesh name="RackBung" geometry={rows.cap.geo} material={JUG_CAP} raycast={noHit} />}
      </group>
      {rows && (
        <>
          <mesh name="RackBack" geometry={rows.back.geo} material={JUG_BACK} renderOrder={JUG_ORDER.back} raycast={noHit} />
          <mesh name="RackWater" geometry={rows.water.geo} material={JUG_WET} raycast={noHit} />
          <mesh name="RackInk" geometry={rows.ink.geo} material={JUG_INK} raycast={noHit} />
          <mesh name="RackGloss" geometry={rows.gloss.geo} material={JUG_GLOSS} renderOrder={JUG_ORDER.gloss} raycast={noHit} />
        </>
      )}
      <mesh name="rack-hit" visible={false} geometry={HIT_OVER} material={HIT_MAT} userData={PROXY} {...over} />
      <mesh name="rack-hit-under" visible={false} geometry={HIT_UNDER} material={HIT_MAT} userData={PROXY} {...over} />
    </group>
  )
}
