import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { warmLater } from '@/scene/render/Prewarm'
import { puff } from '@/scene/effects/DustPuffs'
import { tick } from '@/scene/kit/speed'
import { RICE_STREAM } from './ricePour'

/**
 * A sack's rice running into the bin (item 1952; guestbar/ricePour says where from and where to): a sheet of it over the sack's lower lip that draws in to a rope as it falls, its grains
 * running down it, the first of it falling and the last of it letting go of the sack; the heap it makes, up as it runs and settled into the rest after; a few grains thrown up off that; its
 * powder in puffs over the bin. In the scene from the start, drawn only while it runs: the rope and the heap on the grain picture the bin's rice has, the thrown grains one lot
 */
const BIN_URL = import.meta.env.BASE_URL + 'models/riceBin.glb'
const RINGS = 9, SIDES = 7, GRAINS = 26
/** how rice falls (the bar's units a second a second); the rope's half width and half thickness where it leaves the sack and where it lands; a length of the picture (the bar's units) */
const FALLS = 4.9, TOP = [0.078, 0.02], FOOT = [0.036, 0.03], TILE = 0.42
/** a measure's worth tipped into a bowl (RICE_STREAM.size under 1: guestbar/riceScoop) has no heap of its own, no powder, and few of its grains thrown, over the bowl only */
const BOWL_SIDE = 0.055
/** the heap: how wide, how high; how far out the thrown grains go before the bin's side stops them */
const HEAP = { r: 0.112, h: 0.044 }, SIDE = 0.185

function rope() {
  const g = new THREE.BufferGeometry(), n = RINGS * (SIDES + 1), index: number[] = []
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; index.push(a, a + 1, b, a + 1, b + 1, b) }
  g.setIndex(index)
  return g
}
function heap() {
  const rows = [[0.008, 1], [0.04, 0.82], [0.076, 0.36], [HEAP.r, 0]], sides = 14, p: number[] = [], n: number[] = [], uv: number[] = [], index: number[] = []
  for (const [r, y] of rows) for (let j = 0; j <= sides; j++) {
    const a = (j / sides) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r
    p.push(x, y * HEAP.h, z); uv.push(x / TILE, z / TILE)
    N.set(Math.sin(a) * 0.55 * Math.min(1, r / 0.04), 1, Math.cos(a) * 0.55 * Math.min(1, r / 0.04)).normalize(); n.push(N.x, N.y, N.z)
  }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
  // (its top a small ring closed over, not drawn in to a point)
  for (let j = 1; j < sides - 1; j++) index.push(0, j, j + 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}
const N = new THREE.Vector3(), P = new THREE.Vector3(), D = new THREE.Vector3(), V = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3()
const NONE = new THREE.Matrix4().makeScale(0, 0, 0)

export function RiceStream() {
  const gltf = useGLTF(BIN_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const map = ((gltf.scene.getObjectByName('RiceBinRice') as THREE.Mesh).material as THREE.MeshStandardMaterial).map!
    // (the rope's own hold on the picture, run down it)
    const runs = map.clone()
    runs.wrapS = runs.wrapT = THREE.RepeatWrapping
    // (a little light of its own: it falls in the sack's own shade, over rice of its own colour)
    const flow = new THREE.MeshToonMaterial({ color: '#ffffff', map: runs, emissive: '#5a564c' }), still = new THREE.MeshToonMaterial({ color: '#ffffff', map }), grain = new THREE.MeshToonMaterial({ color: '#fbf6e6' })
    const stream = new THREE.Mesh(rope(), flow), pile = new THREE.Mesh(heap(), still)
    const seed = new THREE.OctahedronGeometry(1, 0)
    seed.scale(0.0058, 0.0125, 0.0058)
    const thrown = new THREE.InstancedMesh(seed, grain, GRAINS)
    for (const m of [stream, pile, thrown]) { m.visible = false; m.frustumCulled = false; m.userData.noWorld = true; m.receiveShadow = true }
    stream.castShadow = true
    stream.receiveShadow = false
    for (let i = 0; i < GRAINS; i++) thrown.setMatrixAt(i, NONE)
    warmLater(thrown.clone())
    return { stream, pile, thrown, runs, all: [flow, still, grain] }
  }, [gltf])
  useEffect(() => () => { made.stream.geometry.dispose(); made.pile.geometry.dispose(); made.thrown.geometry.dispose(); made.thrown.dispose(); made.runs.dispose(); made.all.forEach((m) => m.dispose()) }, [made])
  const group = useRef<THREE.Group>(null)
  const st = useRef({ on: false, t: 0, off: 0, size: 1, wide: 0, high: 0, next: 0, dust: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), across: new THREE.Vector3(),
    bits: Array.from({ length: GRAINS }, () => ({ t: 0, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: 0 })) })
  useFrame((_, dt0) => {
    const s = st.current, R = RICE_STREAM, { stream, pile, thrown, runs } = made
    if (!s.on && R.run <= 0) return
    const dt = tick(Math.min(dt0, 0.1))
    if (R.run > 0) {
      if (!s.on || s.off > 0) { s.on = true; s.t = 0; s.off = 0; s.size = R.size; if (R.size < 1) s.high = 0 }
      s.t += dt
      s.from.copy(R.from); s.to.copy(R.to); s.across.copy(R.across)
      s.wide += (Math.sqrt(R.run) - s.wide) * Math.min(1, dt * 14)
    } else s.off += dt
    // ---- the rope: from the lip to the heap in a fall's own curve, its head on the way down at first, its tail let go of at the last
    const drop = Math.max(0.02, s.from.y - s.to.y - s.high * HEAP.h), T = Math.sqrt((2 * drop) / FALLS), head = Math.min(1, s.t / T), tail = Math.min(1, s.off / T)
    const falls = tail < 1 && head > 0.02
    stream.visible = falls
    if (falls) {
      const pos = stream.geometry.attributes.position as THREE.BufferAttribute, nor = stream.geometry.attributes.normal as THREE.BufferAttribute, uv = stream.geometry.attributes.uv as THREE.BufferAttribute
      const hx = s.to.x - s.from.x, hz = s.to.z - s.from.z
      let long = 0
      for (let i = 0; i < RINGS; i++) {
        const k = tail + (head - tail) * (i / (RINGS - 1)), y = s.from.y - drop * k * k
        V.set(s.from.x + hx * k, y, s.from.z + hz * k)
        if (i) long += V.distanceTo(P)
        P.copy(V)
        // (down it; across the mouth; and out of the sheet)
        D.set(hx, -2 * drop * k - 0.02, hz).normalize()
        U.copy(s.across).addScaledVector(D, -s.across.dot(D)).normalize()
        N.crossVectors(U, D)
        const ends = i === 0 ? 0.85 : i === RINGS - 1 && head < 1 ? 0.35 : 1, live = 1 + 0.07 * Math.sin(k * 17 + s.t * 31) + 0.05 * Math.sin(k * 29 - s.t * 23)
        const a = (TOP[0] + (FOOT[0] - TOP[0]) * Math.sqrt(k)) * s.size * s.wide * ends * live, b = (TOP[1] + (FOOT[1] - TOP[1]) * k) * s.size * s.wide * ends * live
        for (let j = 0; j <= SIDES; j++) {
          const q = (j / SIDES) * Math.PI * 2, c = Math.cos(q), n = Math.sin(q), at = i * (SIDES + 1) + j
          pos.setXYZ(at, P.x + U.x * c * a + N.x * n * b, P.y + U.y * c * a + N.y * n * b, P.z + U.z * c * a + N.z * n * b)
          W.set(0, 0, 0).addScaledVector(U, c / a).addScaledVector(N, n / b).normalize()
          nor.setXYZ(at, W.x, W.y, W.z)
          uv.setXY(at, (j / SIDES) * 0.5, -long / TILE)
        }
      }
      pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true
      runs.offset.y = (runs.offset.y + (dt * 1.5) / TILE) % 1
    }
    // ---- the heap under it: up as it lands, settled into the rest once it's stopped
    const lands = head >= 1 && tail < 1
    s.high = Math.min(1, Math.max(0, s.high + (lands && s.size >= 1 ? dt / 0.7 : -dt / 0.8)))
    const e = s.high * s.high * (3 - 2 * s.high)
    pile.visible = e > 0.01
    if (pile.visible) { pile.position.copy(s.to); pile.position.y += 0.002; pile.scale.set(0.5 + 0.5 * e, Math.max(0.02, e), 0.5 + 0.5 * e) }
    // ---- grains thrown up off it, down again on the rice; its powder
    if (lands) {
      for (s.next -= dt; s.next <= 0; s.next += s.size < 1 ? 0.05 : 0.024) {
        const b = s.bits.find((x) => x.life <= 0)
        if (!b) break
        const a = Math.random() * Math.PI * 2, v = (0.16 + Math.random() * 0.3) * (s.size < 1 ? 0.4 : 1)
        b.t = 0; b.life = 0.7; b.x = Math.sin(a) * 0.03; b.z = Math.cos(a) * 0.03; b.y = HEAP.h * e
        b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = (0.45 + Math.random() * 0.55) * (s.size < 1 ? 0.6 : 1); b.turn = Math.random() * 9
      }
      s.dust -= dt
      if (s.dust <= 0 && s.size >= 1 && group.current) {
        // (powder, not the dust a runner kicks up: small ones, many of them)
        s.dust = 0.08 + Math.random() * 0.06
        const a = Math.random() * Math.PI * 2
        P.set(s.to.x + Math.sin(a) * 0.08, s.to.y + 0.1, s.to.z + Math.cos(a) * 0.08).applyMatrix4(group.current.matrixWorld)
        puff(P, Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0.045 + Math.random() * 0.045)
      }
    }
    let any = false
    s.bits.forEach((b, i) => {
      if (b.life <= 0) { thrown.setMatrixAt(i, NONE); return }
      any = true
      b.t += dt; b.vy -= FALLS * dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
      const r = Math.hypot(b.x, b.z), side = s.size < 1 ? BOWL_SIDE : SIDE
      if (r > side) { b.x *= side / r; b.z *= side / r; b.vx *= -0.3; b.vz *= -0.3 }
      if (b.t > b.life || (b.vy < 0 && b.y < 0)) { b.life = 0; thrown.setMatrixAt(i, NONE); return }
      Q.setFromEuler(E.set(b.turn + b.t * 9, b.turn * 2, b.t * 7))
      thrown.setMatrixAt(i, M.compose(P.set(s.to.x + b.x, s.to.y + b.y, s.to.z + b.z), Q, S.setScalar(1)))
    })
    thrown.visible = any
    thrown.instanceMatrix.needsUpdate = true
    if (!falls && !any && e <= 0.01 && R.run <= 0) { s.on = false; s.t = s.off = s.wide = s.high = 0; stream.visible = pile.visible = thrown.visible = false }
  })
  return <group ref={group}><primitive object={made.stream} /><primitive object={made.pile} /><primitive object={made.thrown} /></group>
}
const E = new THREE.Euler()
