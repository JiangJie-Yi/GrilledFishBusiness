import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useLoader, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { TREASURE_BY } from '@/data/treasures'
import { CLOTH_OFF, draped, fallen, falling, newOpen, OPEN, openBeat } from '@/game/guests/parcel'
import { glowLeave } from '@/scene/interact/hoverGlow'
import { setTip } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater } from '@/scene/render/Prewarm'
import { handOver } from '@/shops/grill/bar'
import { SPARK_TEX } from '@/shops/grill/decor/Koban'
import { getEdit } from '@/shops/grill/edit'
import { RAIL } from '@/shops/grill/roasting/lipPlan'
import { coatSound } from '@/shops/grill/sounds/restroomSound'
import { SHEET_AT, TREASURE_SHEET } from '@/ui/art/treasureSheet'
import { useCarriedFrame } from './carried'
import { TREASURE_KEY_URL } from './catKey'
import { openParcel, PARCEL, PARCEL_K, parcelAt, parcelTells, where, type Parcel } from './parcelGift'

/** where on its picture (uv) the first cloth's middle is and how far its edge is from there; the others a half of the picture over, or down */
const MID = 0.25, EDGE = 126 / 512
/** half the cloth as it lies open (the model's metres: tucked in under what stands round it) */
const OPEN_HALF = 0.098
/** a square of the chest on what's in it, as it comes up out of its cloth (m), and how far up it comes */
const SQUARE = 0.052, RISE = 0.1
const TIP = { title: '客人送的小包', hint: '用布巾包著，給老闆的・點一下打開' }

/** the parcel's cloth, done up (`GiftParcel`) or its knot undone (`GiftParcelOpen`): its points as they are done up (`at`), and on the cloth (`on`: across it and along
 * it from its middle, -1 .. 1, and how far out on it they are) */
function clothOf(scene: THREE.Object3D, name: string) {
  const g = (scene.getObjectByName(name) as THREE.Mesh).geometry.clone(), p = g.attributes.position, uv = g.attributes.uv
  // (its points moved as it's opened, its picture as it's another cloth: plain numbers, whatever they came packed as)
  const at = new Float32Array(p.count * 3), on = new Float32Array(p.count * 3), first = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    at.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3)
    first.set([uv.getX(i), uv.getY(i)], i * 2)
    const x = (uv.getX(i) - MID) / EDGE, z = (uv.getY(i) - MID) / EDGE
    on.set([x, z, Math.min(1, Math.max(Math.abs(x), Math.abs(z)))], i * 3)
  }
  g.setAttribute('position', new THREE.BufferAttribute(at.slice(), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(first.slice(), 2))
  // (big enough for it open as well as done up)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.03, 0), 0.16)
  return { g, at, on, first }
}
type Cloth = ReturnType<typeof clothOf>
/** the parcel: its cloth done up, and undone, which it takes on as it's opened; where the undone one's points lie, open (`flat`) */
function shapeOf(scene: THREE.Object3D) {
  const done = clothOf(scene, 'GiftParcel'), open = clothOf(scene, 'GiftParcelOpen')
  const map = ((scene.getObjectByName('GiftParcel') as THREE.Mesh).material as THREE.MeshStandardMaterial).map
  const mesh = new THREE.Mesh(done.g, new THREE.MeshToonMaterial({ map, side: THREE.DoubleSide }))
  mesh.name = 'GiftParcel'
  // (its cloth's colour and pattern still told, lit under the pointer: at a third of the glow the green one was mustard, at a seventh olive)
  mesh.userData.glowK = 0.08
  mesh.castShadow = mesh.receiveShadow = true
  mesh.raycast = NO_RAY
  inkModel(mesh, () => false, { width: 0.0011 })
  return { mesh, line: mesh.children[0] as THREE.Mesh, done, open, flat: new Float32Array(open.at.length) }
}
type Shape = ReturnType<typeof shapeOf>
const dyed = ({ g, first }: Cloth, cloth: Parcel['cloth']) => {
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, first[i * 2] + (cloth % 2 ? 0.5 : 0), first[i * 2 + 1] + (cloth > 1 ? 0.5 : 0))
  uv.needsUpdate = true
}
/** done up again, in the cloth it's in */
function doUp(s: Shape, cloth: Parcel['cloth']) {
  dyed(s.done, cloth)
  dyed(s.open, cloth)
  s.mesh.geometry = s.line.geometry = s.done.g
}
const LIE: [number, number] = [0, 0], FALL: [number, number, number] = [0, 0, 0]
/** its knot undone, and where its cloth will lie: down both sides of the rail it's on, or flat on the bar; a few soft folds in it, more out toward its corners */
function undo(s: Shape, rail: boolean) {
  const { on } = s.open
  for (let i = 0; i < on.length; i += 3) {
    const [x, z, r] = [on[i], on[i + 1], on[i + 2]]
    draped(z * OPEN_HALF, CLOTH_OFF + 0.004 * r * (1 + Math.sin(x * 5 + z * 3)), rail ? RAIL.half / PARCEL_K : 0, RAIL.round / PARCEL_K, LIE)
    s.flat.set([x * OPEN_HALF, LIE[1], LIE[0]], i)
  }
  s.mesh.geometry = s.line.geometry = s.open.g
}
/** its cloth falling open, `t` seconds in */
function fallOpen(s: Shape, t: number) {
  const { g, at, on } = s.open, p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const r = on[i * 3 + 2]
    p.setXYZ(i, ...falling(fallen(t, r), r, at, s.flat, i, FALL))
  }
  p.needsUpdate = true
  g.computeVertexNormals()
}

const M = new THREE.Matrix4(), W = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), SPIN = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0)
const SPARKS = 5, BEAT = newOpen()
/** how often it glints as it waits (s) */
const GLINT_S = 2.4

/**
 * (item 1979) The present on its way over the bar and lying there (guestbar/parcelGift: where it is); under the pointer it lights and is named, at a click its
 * knot comes undone, its cloth falls open and what's in it comes up out of it, a glint or two round it, and goes off into the chest (its card on the page then:
 * ui/hud/TreasureFound). Nothing's drawn while there's none.
 */
function ParcelShown() {
  const gltf = useGLTF(TREASURE_KEY_URL) as unknown as { scene: THREE.Group }
  const sheet = useLoader(THREE.TextureLoader, import.meta.env.BASE_URL + TREASURE_SHEET.file)
  const shape = useMemo(() => shapeOf(gltf.scene), [gltf])
  const pic = useMemo(() => {
    const map = sheet.clone()
    map.colorSpace = THREE.SRGBColorSpace
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))
    s.visible = false
    s.raycast = NO_RAY
    s.renderOrder = 7
    // (none comes up till the first present's opened: its program made with the shop's)
    warmLater(s.clone())
    return s
  }, [sheet])
  useEffect(() => () => { shape.done.g.dispose(); shape.open.g.dispose(); (shape.mesh.material as THREE.Material).dispose() }, [shape])
  useEffect(() => () => { pic.material.map?.dispose(); pic.material.dispose() }, [pic])
  const root = useRef<THREE.Group>(null), hit = useRef<THREE.Mesh>(null), sparks = useRef<(THREE.Sprite | null)[]>([])
  const st = useRef({ of: null as Parcel | null, hov: false, t: 0 })
  const leave = (e?: ThreeEvent<PointerEvent>) => {
    const s = st.current
    if (!s.hov) return
    s.hov = false
    if (e) handOver.onPointerOut({ ...e, eventObject: shape.mesh } as unknown as ThreeEvent<PointerEvent>)
    else { glowLeave(shape.mesh); document.body.style.cursor = '' }
    setTip(null)
  }
  useCarriedFrame(() => {
    const r = root.current, s = st.current, p = PARCEL.now, t = performance.now(), dt = Math.min(0.1, (t - s.t) / 1000)
    s.t = t
    if (!r) return
    if (!p) { if (s.of) { s.of = null; r.visible = false; leave() } return }
    if (s.of !== p) { s.of = p; doUp(shape, p.cloth); pic.visible = false }
    const on = parcelAt(p, PARCEL.clock, M)
    r.visible = on
    if (!on || !p.seat || !r.parent) return
    if (p.stage === 'set' || p.stage === 'open') p.age += dt
    if (p.stage === 'set' && p.age > PARCEL.patience) openParcel()
    // (the bar's frame in the one it's drawn in)
    r.parent.updateWorldMatrix(true, false)
    p.seat.frame.updateWorldMatrix(true, false)
    W.copy(r.parent.matrixWorld).invert().multiply(p.seat.frame.matrixWorld).multiply(M).decompose(V, Q, SC)
    r.position.copy(V)
    r.quaternion.copy(Q)
    r.scale.copy(SC)
    if (hit.current) hit.current.visible = false
    const { mesh } = shape
    if (p.stage !== 'open') {
      mesh.quaternion.identity()
      mesh.scale.setScalar(1)
      // (waiting to be opened: a glint off its knot as it's set down, and every so often)
      const q = sparks.current[0], e = p.stage === 'set' ? (p.age % GLINT_S) / 0.7 : 1, v = e < 1 ? Math.sin(Math.PI * e) : 0
      if (!q) return
      q.visible = v > 0.02
      q.position.set(0.026, 0.088, 0.02)
      q.material.opacity = v
      q.material.rotation = e * 0.8
      q.scale.setScalar(0.085 * (0.4 + 0.6 * v))
      return
    }
    if (s.hov) leave()
    openBeat(p.age, BEAT)
    if (p.age - dt < OPEN.stir && p.age >= OPEN.stir) coatSound(where(p))
    if (p.age - dt < OPEN.stir + 0.3 && p.age >= OPEN.stir + 0.3) parcelTells('opened', p)
    mesh.quaternion.copy(SPIN.setFromAxisAngle(Y, 0.16 * BEAT.stir))
    mesh.scale.set(1 - 0.06 * Math.abs(BEAT.stir), 1 + 0.08 * Math.abs(BEAT.stir), 1).multiplyScalar(Math.max(0.001, BEAT.cloth))
    if (p.age > OPEN.stir && mesh.geometry === shape.done.g) undo(shape, p.rail)
    if (p.age > OPEN.stir && p.age < OPEN.stir + OPEN.fall + 0.3) fallOpen(shape, p.age)
    // (what's in it: off the picture of them all)
    const [w, h] = TREASURE_BY[p.thing].size, [x, y] = SHEET_AT[p.thing], n = TREASURE_SHEET.side, big = Math.max(0, BEAT.thing) / PARCEL_K, map = pic.material.map!
    map.repeat.set(w / n, h / n)
    map.offset.set(x / n, 1 - (y + h) / n)
    pic.visible = big > 0.02
    pic.scale.set(w * SQUARE * big, h * SQUARE * big, 1)
    pic.position.set(0, (0.03 + RISE * BEAT.up) / PARCEL_K, 0)
    sparks.current.forEach((q, i) => {
      if (!q) return
      const e = (p.age - OPEN.stir - 0.25 - i * 0.11) / 0.6, v = e > 0 && e < 1 ? Math.sin(Math.PI * Math.min(1, e * 1.6)) * (1 - e * 0.3) : 0
      q.visible = v > 0
      if (!v) return
      const a = i * 2.4 + 0.6
      q.position.set(Math.cos(a) * 0.075, pic.position.y + Math.sin(a) * 0.06, 0.02)
      q.material.opacity = v
      q.material.rotation = e * 0.6
      q.scale.setScalar(0.06 * (0.4 + 0.6 * v))
    })
    if (p.age >= OPEN.end) { PARCEL.now = null; r.visible = false; pic.visible = false; parcelTells('gone', p) }
  })
  const say = (e: ThreeEvent<PointerEvent>) => {
    if (PARCEL.now?.stage !== 'set' || getEdit().on) return
    e.stopPropagation()
    if (st.current.hov) return
    st.current.hov = true
    handOver.onPointerOver({ ...e, stopPropagation: () => e.stopPropagation(), eventObject: shape.mesh } as unknown as ThreeEvent<PointerEvent>)
    setTip(TIP)
  }
  return (
    <group ref={root} name="parcel-held" visible={false}>
      <primitive object={shape.mesh} />
      <primitive object={pic} />
      {Array.from({ length: SPARKS }, (_, i) => (
        <sprite key={i} ref={(q) => { sparks.current[i] = q }} name="parcel-spark" visible={false} raycast={NO_RAY} renderOrder={8}>
          <spriteMaterial map={SPARK_TEX} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
      {/* (what takes the pointer: an unseen box a little bigger than it) */}
      <mesh ref={hit} visible={false} position={[0, 0.045, 0]} onPointerOver={say} onPointerMove={say} onPointerOut={leave}
        onClick={(e) => { if (PARCEL.now?.stage !== 'set' || getEdit().on) return; e.stopPropagation(); leave(e as unknown as ThreeEvent<PointerEvent>); openParcel() }}>
        <boxGeometry args={[0.13, 0.11, 0.1]} />
      </mesh>
    </group>
  )
}
/** (its model and its picture come after the shop's: nothing waits on them) */
export const ParcelHeld = memo(function ParcelHeld() { return <Suspense fallback={null}><ParcelShown /></Suspense> })
