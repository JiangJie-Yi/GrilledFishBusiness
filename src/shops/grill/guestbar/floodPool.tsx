/**
 * The front floodlight's light on the ground (item 1976): the bins it was put up for (item 1368) are in the yard behind now, and the one real light over
 * them went with them, to the street lamp there (guestbar/binLamp). What it lights is the open gravel at the shop's front left, where the deliveries are
 * set down, the curb, the strip of earth and the road's near side: a soft pool of its white light laid on them, worked out once from where its lens is
 * (its cone soft to its edge, falling off with the distance and the slant) as a small picture of how much falls where. The ground's own pictures are
 * drawn once more under it, cut to where it reaches and added to what's there: as light as the stones and the earth it falls on, so they show in it by
 * night as under any lamp (laid on as so much brighter than the dark ground it was over, it hardly showed). A draw for each of the four, and only while
 * it's lit; their programs made at load with the rest. No light of its own (fixed rule 6).
 */
import { memo, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NO_RAY } from '@/scene/interact/pickable'

/** how lit the floodlight is now, 0 out to 1 on (guestbar/frontWatch's BinFlood sets it) */
export const FLOOD_LIT = { k: 0 }
/** its lens (the room floor's frame), where its beam comes down, how wide it is (half its angle), how bright the ground's lit at its brightest and how
 * warm its white is (as bright there as the ground is by day, no brighter: at 0.46 the gravel was a third brighter by night, the brightest thing in the whole
 * shop's view, with nothing on it to look at) */
const LENS = new THREE.Vector3(0.2, 2.606, 3.741), DOWN = new THREE.Vector3(-2.45, -0.45, 4.62), CONE = 0.34, MOST = 0.12, LED = [1, 0.915, 0.79] as const
/** what of the floor its picture covers (x0, z0, x1, z1), how many points across and along */
const AREA = [-4.72, 3.98, -0.2, 6.24] as const, PX = 96, PZ = 48
/** the ground it falls on, by name: the gravel, its curb and the stepping stones, the strip of earth (guestbar/ground), the road (guestbar/paving) */
const GROUND = ['shop-gravel', 'shop-curb', 'shop-ground', 'shop-paving'] as const

/** how much of its light falls at a point of the ground, 1 at its brightest: nothing past its cone's edge nor at the picture's own */
const poolAt = (() => {
  const axis = DOWN.clone().sub(LENS).normalize(), hard = Math.cos(CONE), v = new THREE.Vector3()
  const raw = (x: number, z: number) => {
    v.set(x, DOWN.y, z).sub(LENS)
    const d = v.length(), k = Math.min(1, Math.max(0, (v.dot(axis) / d - hard) / (1 - hard)))
    return (k * k * (3 - 2 * k) * (-v.y / d)) / (d * d)
  }
  let peak = 0
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 30; j++) peak = Math.max(peak, raw(AREA[0] + ((AREA[2] - AREA[0]) * i) / 60, AREA[1] + ((AREA[3] - AREA[1]) * j) / 30))
  return (x: number, z: number) => raw(x, z) / peak
})()
const POOL = (() => {
  const d = new Uint8Array(PX * PZ * 4)
  for (let j = 0; j < PZ; j++) for (let i = 0; i < PX; i++) {
    const k = poolAt(AREA[0] + ((AREA[2] - AREA[0]) * (i + 0.5)) / PX, AREA[1] + ((AREA[3] - AREA[1]) * (j + 0.5)) / PZ), o = (j * PX + i) * 4
    for (let c = 0; c < 3; c++) d[o + c] = Math.round(255 * k * LED[c])
    d[o + 3] = 255
  }
  const t = new THREE.DataTexture(d, PX, PZ)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.channel = 1
  t.needsUpdate = true
  return t
})()

/** a corner of a face as it's cut: its place (3), its place on its picture (2), its colour (3) */
type Corner = number[]
/** a face cut to the picture's stretch of the floor, side by side */
function cut(face: Corner[]) {
  let p = face
  for (const [axis, at, sign] of [[0, AREA[0], 1], [0, AREA[2], -1], [2, AREA[1], 1], [2, AREA[3], -1]] as const) {
    const q: Corner[] = []
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], da = (a[axis] - at) * sign, db = (b[axis] - at) * sign
      if (da >= 0) q.push(a)
      if (da * db < 0) q.push(a.map((v, k) => v + ((b[k] - v) * da) / (da - db)))
    })
    p = q
    if (p.length < 3) return []
  }
  return p
}
/** one of the ground's meshes as it's drawn again under the pool: what of it the pool reaches and that faces the lens, in the floor's frame */
function lit(src: THREE.Mesh, floor: THREE.Object3D): THREE.Mesh | null {
  src.updateWorldMatrix(true, false)
  const g = src.geometry, to = floor.matrixWorld.clone().invert().multiply(src.matrixWorld), v = new THREE.Vector3()
  const { position, uv, color } = g.attributes as Record<string, THREE.BufferAttribute | undefined>, ix = g.index
  if (!position || !uv) return null
  const corner = (i: number): Corner => {
    v.fromBufferAttribute(position, i).applyMatrix4(to)
    return [v.x, v.y, v.z, uv.getX(i), uv.getY(i), color ? color.getX(i) : 1, color ? color.getY(i) : 1, color ? color.getZ(i) : 1]
  }
  const pos: number[] = [], pic: number[] = [], pool: number[] = [], tint: number[] = []
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()
  for (let i = 0, n = ix ? ix.count : position.count; i + 2 < n; i += 3) {
    const face = [0, 1, 2].map((k) => corner(ix ? ix.getX(i + k) : i + k))
    A.fromArray(face[0]); B.fromArray(face[1]).sub(A); C.fromArray(face[2]).sub(A)
    if (B.cross(C).dot(A.subVectors(LENS, A)) <= 0) continue
    const p = cut(face)
    for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0], p[k], p[k + 1]]) {
      pos.push(q[0], q[1], q[2]); pic.push(q[3], q[4]); tint.push(q[5], q[6], q[7])
      pool.push((q[0] - AREA[0]) / (AREA[2] - AREA[0]), (q[2] - AREA[1]) / (AREA[3] - AREA[1]))
    }
  }
  if (!pos.length) return null
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(pic, 2))
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(pool, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
  geo.computeBoundingSphere()
  const own = src.material as THREE.MeshToonMaterial
  const mat = new THREE.MeshBasicMaterial({ map: own.map, lightMap: POOL, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  mat.name = 'FloodPool'
  const m = new THREE.Mesh(geo, mat)
  m.name = `flood-pool-${src.name}`
  // (after the earth, a sheet itself, before the puddles on it)
  m.renderOrder = -1
  m.raycast = NO_RAY
  m.userData = { noWorld: true, of: own }
  m.visible = false
  return m
}

/** (its props where the ground lies: laid again as it's laid again) `x` the bed's left end; `road` where the road starts, `edge` the ground's front edge (z) */
export const FloodPool = memo(function FloodPool({ x, road, edge }: { x: number; road: number; edge: number }) {
  const at = useRef<THREE.Group>(null)
  const was = useRef(-1)
  // (the ground's own meshes are its neighbours, in the scene before it)
  useEffect(() => {
    const g = at.current, floor = g?.parent
    if (!g || !floor) return
    floor.updateWorldMatrix(true, false)
    const made = GROUND.map((name) => floor.getObjectByName(name) as THREE.Mesh | undefined).map((m) => (m?.isMesh ? lit(m, floor) : null)).filter((m) => m !== null)
    if (made.length) g.add(...made)
    was.current = -1
    return () => { for (const m of made) { g.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose() } }
  }, [x, road, edge])
  useFrame(() => {
    const g = at.current, k = FLOOD_LIT.k
    if (!g || (k === was.current && k <= 0.01)) return
    for (const m of g.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
      m.visible = k > 0.01
      // (the wet ground darker, as its own is)
      m.material.color.copy((m.userData.of as THREE.MeshToonMaterial).color)
      if (k !== was.current) m.material.lightMapIntensity = Math.PI * MOST * k
    }
    was.current = k
  })
  return <group ref={at} name="flood-pool" />
})
