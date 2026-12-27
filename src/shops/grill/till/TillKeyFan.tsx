import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAT_KEY, lockSeen, offPage, onPage, showLock } from '@/shops/grill/guestbar/catKeyRun'
import { catKeyOf, TREASURE_KEY_URL } from '@/shops/grill/guestbar/catKey'
import { CHEST_DOOR, clickCatDoor, dropCatKey, takeCatKey, touchCatLock } from '@/game/play/catLock'
import { SCOOTER } from '@/shops/grill/guestbar/scooterNow'
import { eatClick } from '@/scene/interact/eatClick'
import { dropGlow, glowLeave, glowOnly, HOVER } from '@/scene/interact/hoverGlow'
import { dropTip, FIGURE_CURSOR, TIP_AIM } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { GRABBING } from '@/scene/people/FigureHit'
import { inkModel } from '@/scene/render/inkHull'
import { glyphCursor } from '@/ui/art/glyphs'
import { keysSound } from './tillSounds'

/**
 * (item 1979, the owner's 「然後hover鑰匙，要標示哪把key屬於哪把，比方說有機車、備用金、招財貓拉門..」) The keys on the owner's ring, spread like a hand of cards while the
 * bunch is pointed at on its hook: up off it toward whoever's looking, their faces to them, as big on the page from wherever it's seen; the one under the
 * pointer lit, the tag over them saying what it opens. Left, they fold together and it hangs there as it was. The cat's key comes off the ring in the hand by
 * itself (pressed and dragged to its lock, or clicked: it goes there on its own); a press on any other takes the whole ring in hand, as ever (TillKeys).
 */
export type FanKey = 'till' | 'cat' | 'bike' | 'door' | 'store' | 'dorm' | 'staff'
const KEYS: readonly { id: FanKey; node: string; tip: { title: string; hint: string } }[] = [
  { id: 'till', node: 'TillKeyDoor', tip: { title: '備用金抽屜的鑰匙', hint: '按住拖到抽屜的鎖上開鎖' } },
  { id: 'cat', node: 'CatKey', tip: { title: '招財貓拉門的鑰匙', hint: '拖到拉門的鎖上｜點一下它自己去開' } },
  { id: 'bike', node: 'TillKeyBike', tip: { title: '機車的鑰匙', hint: '老闆去市集時帶著它' } },
  { id: 'door', node: 'TillKeySetKey1', tip: { title: '店門的鑰匙', hint: '開店、打烊時老闆用的' } },
  { id: 'store', node: 'TillKeySetKey2', tip: { title: '儲藏室的鑰匙', hint: '平常不鎖，備著' } },
  { id: 'dorm', node: 'TillKeySetKey3', tip: { title: '二樓宿舍的鑰匙', hint: '員工各有一把，這是備用的' } },
  { id: 'staff', node: 'TillKeyTagKey', tip: { title: '員工門的鑰匙', hint: '老闆最早到，最晚走' } },
]
const GONE = { title: '招財貓拉門的鑰匙', hint: '插在拉門的鎖上' }, WHOLE = { title: '老闆的鑰匙圈', hint: '指著哪一把，就知道它開什麼｜按住拖到抽屜的鎖上開鎖' }
const CARRIED = { title: '招財貓拉門的鑰匙', hint: '拖到拉門的鎖上｜放開就掛回鑰匙圈' }, HERE = { title: '招財貓拉門的鑰匙', hint: '就是這個鎖' }

/** how long a key is on the page once spread (px, at the least; or so much of the page's height), and in the hand; how far round they're spread, each way */
const KEY_PX = 84, KEY_H = 0.1, HAND_PX = 92, SPREAD = 1.22
/** a key's length and the ring's, from their model (m); how fast they spread and fold (s); how much nearer than the bunch they're drawn */
const KEY_L = 0.0625, RING_R = 0.0185, OPEN_S = 0.24, SHUT_S = 0.14, NEARER = 0.84
/** how near its lock (px) the cat's key in the hand is lit up to it, and goes in */
const LIT_PX = 110, TOUCH_PX = 36
const HOLD_MS = 180, HOLD_PX = 4
const CURSOR_HOLD = glyphCursor('handFist', [8, 8])

/** the spread as it is: whether it's wanted, how far open, which key's under the pointer (-1 none) and where that is, the ring in it (its tag's over that), what's lit */
export const FAN = { want: false, k: 0, i: -1, x: 0, y: 0, ring: null as THREE.Object3D | null, lit: null as THREE.Object3D | null, dragging: false,
  /** where the spread is on the page as it was last drawn (px): its middle, a key's length, how far it goes; whether the ring's before the eye at all; where the
   * eye was as the pointer last stirred */
  cx: 0, cy: 0, px: 0, room: 0, seen: false, eye: new THREE.Vector3(),
  /** whether a point of the page is at one of the keys, or their ring */
  over: (x: number, y: number) => { const dx = x - FAN.cx, dy = y - FAN.cy, far = Math.hypot(dx, dy); return FAN.k > 0 && (far < FAN.px * 0.36 || (far < FAN.room * 1.04 && Math.abs(Math.atan2(dx, dy)) < SPREAD + 0.36)) },
  /** whether the view's gone on from under a pointer that hasn't stirred (the cat's key sent, the eye after it): none of them's pointed at any more, with no word of it */
  left: (camera: THREE.Camera) => FAN.k > 0 && camera.position.distanceToSquared(FAN.eye) > 1e-4 && !(FAN.seen && FAN.over(FAN.x, FAN.y)) }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __keyFan: FAN, __keyFanKeys: KEYS })
export const fanKey = (): FanKey | null => (FAN.k > 0.35 && FAN.i >= 0 ? KEYS[FAN.i].id : null)
/** what's said over them just now */
export const fanWords = () => { const id = fanKey(); return id === null ? WHOLE : id === 'cat' && CAT_KEY.run.key !== 'ring' ? GONE : KEYS[FAN.i].tip }

const V = new THREE.Vector3(), H = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), P2 = new THREE.Vector3(), S2 = new THREE.Vector3()
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), INV = new THREE.Matrix4(), C = new THREE.Quaternion(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), TURN = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1), SEEN = { x: 0, y: 0 }
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
const backOut = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2

/** what lays one of the ring's keys (in the ring's own frame, flat to the stand's side) flat to the eye: its hole at 0, its blade down (-y), its outer face out (+z) */
function flatten(m: THREE.Mesh, rel: THREE.Matrix4) {
  const p = m.geometry.attributes.position, pts = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(rel))
  const mid = pts.reduce((a, v) => a.add(v), new THREE.Vector3()).divideScalar(pts.length)
  let yy = 0, zz = 0, yz = 0
  for (const v of pts) { const y = v.y - mid.y, z = v.z - mid.z; yy += y * y; zz += z * z; yz += y * z }
  const a = 0.5 * Math.atan2(2 * yz, yy - zz)
  // (the way its blade goes: down)
  D.set(0, -Math.cos(a), -Math.sin(a))
  if (D.y > 0) D.negate()
  let top = Infinity
  for (const v of pts) top = Math.min(top, v.clone().sub(mid).dot(D))
  H.copy(mid).addScaledVector(D, top + 0.0055)
  Y.copy(D).negate(); Z.set(-1, 0, 0); X.crossVectors(Y, Z)
  return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(H).invert().multiply(rel)
}

/** `base`: the ring's own frame (TillKeys); `held`: the bunch as it hangs, put out of sight while they're spread; `material` its steel */
export function TillKeyFan({ base, held, material, editing }: { base: THREE.Object3D; held: THREE.Object3D; material: THREE.Material; editing: () => boolean }) {
  const { scene } = useGLTF(TREASURE_KEY_URL) as unknown as { scene: THREE.Group }
  const ringGltf = useGLTF(import.meta.env.BASE_URL + 'models/tillKeys.glb') as unknown as { scene: THREE.Group }
  const get = useThree((s) => s.get)
  const made = useMemo(() => {
    const root = new THREE.Group(), src = ringGltf.scene.clone(true), from = src.getObjectByName('TillKeys')!
    root.name = 'key-fan'
    root.visible = false
    src.updateWorldMatrix(true, true)
    INV.copy(from.matrixWorld).invert()
    const one = (name: string, lay?: THREE.Matrix4) => {
      const m = src.getObjectByName(name) as THREE.Mesh, g = new THREE.Group(), rel = new THREE.Matrix4().multiplyMatrices(INV, m.matrixWorld)
      const c = new THREE.Mesh(m.geometry, material)
      c.matrixAutoUpdate = false
      c.matrix.copy(lay ? lay.clone().multiply(rel) : flatten(m, rel))
      c.raycast = NO_RAY
      g.add(c)
      return g
    }
    const ring = one('TillKeyRing', new THREE.Matrix4().makeTranslation(0.0205, 0.0164, -0.0055)), keys = KEYS.map(({ id, node }) => {
      if (id !== 'cat') return one(node)
      // (its cat's face out, its bell before the collar)
      const g = new THREE.Group(), k = catKeyOf(scene, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1))
      k.matrixAutoUpdate = false
      k.matrix.makeBasis(X.set(0, 1, 0), Y.set(-1, 0, 0), FWD).invert().multiply(M.makeTranslation(0.0222, 0, 0))
      g.add(k)
      return g
    })
    for (const g of keys) {
      inkModel(g, (m) => !!m.userData.inked, { width: 0.0005, weld: true })
      // (the one pointed at is told by standing out of the others as well: lit no more than leaves its own shape and colour to be seen: the black one was orange)
      g.userData.glowK = 0.12
    }
    root.add(ring, ...keys)
    // (before everything on the page, whoever walks between)
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = m.receiveShadow = false
      m.frustumCulled = false
      m.onBeforeRender = (r) => { r.getContext().depthRange(0, 0.02) }
      m.onAfterRender = (r) => { r.getContext().depthRange(0, 1) }
    })
    // (what takes the pointer: a square before them, unseen, asked only while they're out)
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial())
    pad.visible = false
    pad.name = 'key-fan-pad'
    pad.raycast = NO_RAY
    // (the cat's key on the ring as it hangs with the rest)
    const hung = catKeyOf(scene, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1))
    hung.matrixAutoUpdate = false
    return { root, ring, keys, pad, hung, cat: keys[KEYS.findIndex((k) => k.id === 'cat')] }
  }, [scene, ringGltf, material])
  const holder = useRef<THREE.Group>(null)

  // ---- the cat's key in the hand
  const hand = useMemo(() => {
    let press: { x: number; y: number; t: number; el: HTMLElement | null } | null = null, giveBack: (() => void) | null = null, dragged = false, el: HTMLElement | null = null
    const off = () => {
      if (!FAN.dragging) return
      FAN.dragging = false
      HOVER.carry = false
      GRABBING.on = false
      if (FIGURE_CURSOR.cursor === CURSOR_HOLD) FIGURE_CURSOR.cursor = ''
      document.body.style.cursor = ''
      if (el?.style && el.style.cursor === CURSOR_HOLD) el.style.cursor = ''
      CAT_KEY.near = false
      dropGlow([])
      dropTip(null)
      dropCatKey(CAT_KEY.run)
    }
    const begin = () => {
      if (!press || FAN.dragging) return
      el = press.el
      press = null
      dragged = true
      if (!takeCatKey(CAT_KEY.run)) return
      // (off its place among the others)
      CAT_KEY.ring?.(TAKEN.m)
      TAKEN.k = 0
      FAN.dragging = true
      FAN.want = false
      unlight()
      HOVER.carry = true
      GRABBING.on = true
      FIGURE_CURSOR.cursor = CURSOR_HOLD
      if (el?.style) el.style.cursor = CURSOR_HOLD
      document.body.style.cursor = CURSOR_HOLD
      TIP_AIM.obj = null
      dropTip(CARRIED)
      keysSound(CAT_KEY.mouth, 5, 0.3)
      // (its lock not to be seen from here: over to where it is, the key in the hand)
      showLock(get().camera)
    }
    const move = (e: PointerEvent) => {
      FAN.x = e.clientX; FAN.y = e.clientY
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) >= HOLD_PX) begin()
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', up)
      press = null
      off()
      giveBack?.()
      giveBack = null
      if (dragged) eatClick()
      dragged = false
    }
    return {
      down(x: number, y: number, target: HTMLElement | null, back: () => void) {
        up()
        press = { x, y, t: performance.now(), el: target }
        giveBack = back
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
        window.addEventListener('blur', up)
      },
      hold() { if (press && performance.now() - press.t >= HOLD_MS) begin() },
      off, up,
    }
  }, [get])
  useEffect(() => {
    FAN.ring = made.ring
    FAN_HAND.down = hand.down
    // (as the lock's own component needs it: where it is on the ring now, spread with the others or hung there; the world's)
    CAT_KEY.ring = (m) => {
      if (FAN.k > 0.5) { made.cat.updateWorldMatrix(true, true); m.copy(made.cat.children[0].matrixWorld) } else { base.updateWorldMatrix(true, false); held.updateWorldMatrix(false, true); hungAt(held, m) }
      return true
    }
    return () => { hand.up(); FAN_HAND.down = null; FAN.ring = null; FAN.want = false; FAN.k = 0; CAT_KEY.ring = null; held.visible = true; unlight() }
  }, [made, hand, base, held])
  useFrame((_, step) => {
    const h = holder.current, { camera, size, gl } = get(), dt = Math.min(0.05, step || 1 / 60), run = CAT_KEY.run
    if (!h) return
    hand.hold()
    if (FAN.dragging && editing()) hand.off()
    h.updateWorldMatrix(true, false)
    INV.copy(h.matrixWorld).invert()
    // (on the ring with the rest, as it swings; nothing drawn of it there while it's off it, or they're spread)
    made.hung.visible = run.key === 'ring' && FAN.k <= 0
    if (made.hung.visible) { hungAt(held, M); made.hung.matrix.multiplyMatrices(INV, M); made.hung.matrixWorldNeedsUpdate = true }
    const rect = gl.domElement.getBoundingClientRect(), tan = Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)
    // (gone in: the hand lets go there)
    if (FAN.dragging) { TAKEN.k = Math.min(1, TAKEN.k + dt / TAKE_S); if (inHand(camera, rect, tan, dt)) hand.off() }
    const to = FAN.want && !editing() ? 1 : 0
    if (FAN.k !== to) FAN.k = to ? Math.min(1, FAN.k + dt / OPEN_S) : Math.max(0, FAN.k - dt / SHUT_S)
    const on = FAN.k > 0
    made.root.visible = on
    made.pad.raycast = on ? THREE.Mesh.prototype.raycast : NO_RAY
    held.visible = !on
    if (!on) { if (FAN.lit) unlight(); return }
    // (the middle of the ring as it hangs, and as big as it is there)
    base.matrixWorld.decompose(P2, Q2, S2)
    P2.set(-0.0205, -0.0164, 0.0055).applyMatrix4(base.matrixWorld)
    camera.getWorldQuaternion(C)
    // (their place: toward the eye along the line to it, no nearer the page's edge than they're long)
    const s0 = S2.x, depth = -V.copy(P2).applyMatrix4(camera.matrixWorldInverse).z * NEARER, unit = size.height / (2 * tan * depth), px = Math.max(KEY_PX, size.height * KEY_H), k = px / (KEY_L * unit)
    FAN.seen = !!onPage(P2, camera, SEEN)
    const room = ((px * (KEY_L + 2 * RING_R)) / KEY_L) * 1.02, cx = Math.min(size.width - room, Math.max(room, SEEN.x * size.width)), cy = Math.min(size.height - room, Math.max(40, SEEN.y * size.height))
    offPage(cx / size.width, cy / size.height, depth, camera, P)
    const e = smooth(FAN.k), wide = backOut(FAN.k), s = s0 + (k - s0) * e
    P.lerpVectors(P2, P, e)
    place(made.ring, 0, 0, s, C, INV)
    made.keys.forEach((g, i) => {
      const at = ((i / (KEYS.length - 1)) * 2 - 1) * SPREAD * wide
      // (the one pointed at a little out of the others, before them)
      const up = (g.userData.up = (g.userData.up ?? 0) + ((FAN.i === i ? 1 : 0) - (g.userData.up ?? 0)) * (1 - Math.exp(-18 * dt)))
      place(g, at, 0.0016 * (i + 1) + 0.014 * up, s * (1 + 0.1 * up), C, INV, RING_R * 0.96 * s)
      g.visible = KEYS[i].id === 'cat' ? run.key === 'ring' : KEYS[i].id !== 'bike' || !SCOOTER.keyOut
    })
    made.pad.position.copy(V.copy(P).applyMatrix4(INV))
    made.pad.quaternion.copy(Q.setFromRotationMatrix(M2.copy(INV))).multiply(C)
    made.pad.scale.setScalar(((room * 2.1) / unit) / S.setFromMatrixScale(h.matrixWorld).x)
    // (which one the pointer's on: by the way it lies from the ring's middle)
    FAN.cx = cx + rect.left; FAN.cy = cy + rect.top; FAN.px = px; FAN.room = room
    const dx = FAN.x - FAN.cx, dy = FAN.y - FAN.cy, far = Math.hypot(dx, dy), way = Math.atan2(dx, dy), gap = (2 * SPREAD) / (KEYS.length - 1)
    const i = FAN.k < 0.35 || far < px * 0.2 || !FAN.over(FAN.x, FAN.y) ? -1 : Math.min(KEYS.length - 1, Math.max(0, Math.round((way + SPREAD) / gap)))
    if (i !== FAN.i) {
      if (FAN.lit) glowLeave(FAN.lit)
      FAN.i = i
      FAN.lit = i < 0 ? null : made.keys[i]
      if (FAN.lit) { glowOnly(FAN.lit); keysSound(P2, 1, 0.12) }
    }
  })
  return (
    <group ref={holder}>
      <primitive object={made.root} />
      <primitive object={made.pad} />
      <primitive object={made.hung} />
    </group>
  )
}
/** a press on the cat's key (the ring's own component has the pointer; `back` gives the view its turning again as it's let go) */
export const FAN_HAND: { down: ((x: number, y: number, target: HTMLElement | null, back: () => void) => void) | null } = { down: null }
/** where it was on the ring as it was taken in hand, how far it's come to the hand from there, and how long that takes (s) */
const TAKEN = { m: new THREE.Matrix4(), k: 1 }, TAKE_S = 0.14
const unlight = () => { if (FAN.lit) glowLeave(FAN.lit); FAN.lit = null; FAN.i = -1 }
/** the cat's key clicked: off to its lock by itself, seen to */
export function sendCatKey(camera: THREE.Camera) {
  if (CAT_KEY.run.key !== 'ring') return
  clickCatDoor(CAT_KEY.run, CHEST_DOOR)
  CAT_KEY.wait = showLock(camera) ? performance.now() : 0
}

/** where the cat's key hangs, the world's: outermost on the ring, its hole on the wire, its face out from the stand's side */
const HUNG = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)).setPosition(-0.036, -0.0265, 0.0055).multiply(new THREE.Matrix4().makeTranslation(0.0222, 0, 0))
const HOME = new THREE.Matrix4()
function hungAt(held: THREE.Object3D, m: THREE.Matrix4) {
  // (with the bunch as it swings: its swing's frame against how it was built)
  const swing = held.getObjectByName('TillKeySwing')
  if (swing && !swing.userData.built) { swing.updateMatrix(); swing.userData.built = HOME.copy(swing.matrix).invert().clone() }
  m.copy(held.matrixWorld)
  if (swing) { swing.updateMatrix(); m.multiply(swing.matrix).multiply(swing.userData.built as THREE.Matrix4) }
  m.multiply(HUNG)
}
/** one of them round the ring's middle (P): turned `a` from straight down, `z` before the ring (the model's metres), its hole `r` out; in the holder's frame */
function place(g: THREE.Object3D, a: number, z: number, s: number, c: THREE.Quaternion, inv: THREE.Matrix4, r = 0) {
  V.set(Math.sin(a) * r, -Math.cos(a) * r, z * s).applyQuaternion(c).add(P)
  M.compose(V, Q.copy(c).multiply(TURN.setFromAxisAngle(FWD, a)), S.setScalar(s)).premultiply(inv)
  M.decompose(g.position, g.quaternion, g.scale)
}
/** where the eye was last frame, and how long it's stood still (s): the lock takes no key as it goes by under the pointer, the view on its way there */
const EYE = new THREE.Vector3(), STILL_S = 0.1
let still = 0
/** the cat's key as the hand has it: by its bow at the pointer, its face to the eye, its blade up and over to the left; turned to its lock as it comes near it; true
 * once it's gone into it */
function inHand(camera: THREE.Camera, rect: DOMRect, tan: number, dt: number): boolean {
  still = EYE.distanceToSquared(camera.position) > 1e-5 ? 0 : still + dt
  EYE.copy(camera.position)
  const seen = lockSeen(camera), lock = seen ? onPage(CAT_KEY.mouth, camera, SEEN) : null
  const depth = (seen ? -V.copy(CAT_KEY.mouth).applyMatrix4(camera.matrixWorldInverse).z : 3) * NEARER, unit = rect.height / (2 * tan * depth), s = HAND_PX / (KEY_L * unit)
  const x = FAN.x - rect.left, y = FAN.y - rect.top, far = lock ? Math.hypot(lock.x * rect.width - x, lock.y * rect.height - y) : Infinity
  camera.getWorldQuaternion(C)
  // (the key's own +x its blade's way: up to the left on the page; toward the lock, near it)
  let a = Math.PI * 0.72
  if (lock && far < 260) { const to = Math.atan2(y - lock.y * rect.height, lock.x * rect.width - x), w = smooth(1 - far / 260); let d = to - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += d * w }
  Q.copy(C).multiply(TURN.setFromAxisAngle(FWD, a))
  offPage(x / rect.width, y / rect.height, depth, camera, P2)
  // (its bow at the pointer: the plate's middle)
  P2.sub(V.set(-0.0152 * s, 0, 0).applyQuaternion(Q))
  if (TAKEN.k < 1) { TAKEN.m.decompose(V, Q2, S2); const w = smooth(TAKEN.k); P2.lerpVectors(V, P2, w); Q.copy(Q2.slerp(Q, w)); S.setScalar(S2.x + (s - S2.x) * w) } else S.setScalar(s)
  CAT_KEY.hand.compose(P2, Q, S)
  const near = still > STILL_S && far < LIT_PX
  if (near !== CAT_KEY.near) {
    CAT_KEY.near = near
    dropGlow(near && CAT_KEY.obj ? [CAT_KEY.obj] : [])
    dropTip(near ? HERE : CARRIED)
  }
  TIP_AIM.obj = near ? CAT_KEY.obj : null
  return near && far < TOUCH_PX && touchCatLock(CAT_KEY.run)
}
