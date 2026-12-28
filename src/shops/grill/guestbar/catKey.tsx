import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { catK, catTick, type CatDo, type CatRun } from '@/game/play/catLock'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { boltSound, keyInSound, keysSound } from '@/shops/grill/till/tillSounds'
import { CAT_KEY, offPage, seenOn, viewComing } from './catKeyRun'

/** the cat's key, the lock it's for, the customers' parcel (blender/treasurekey.py) */
export const TREASURE_KEY_URL = import.meta.env.BASE_URL + 'models/treasureKey.glb'
useGLTF.preload(TREASURE_KEY_URL)

/** the bell on its red cord: from the collar's lowest point (the key's own frame), as the key hangs, or as it's lying before one, its face up */
const NECK = -0.0024, COLLAR = 0.0049
let brass: THREE.MeshStandardMaterial | null = null
/** the brass a touch more of the room's reflections on it, as the ring's steel */
const brassOf = (m: THREE.Material) => {
  if (!brass) { brass = (m as THREE.MeshStandardMaterial).clone(); brass.envMapIntensity = 1.25 }
  return brass
}
/** one of the model's pieces on its own, at its own origin */
function piece(scene: THREE.Object3D, name: string) {
  const m = (scene.getObjectByName(name) as THREE.Mesh).clone(false)
  m.position.set(0, 0, 0)
  m.quaternion.identity()
  m.scale.setScalar(1)
  m.material = brassOf(m.material as THREE.Material)
  m.castShadow = false
  m.receiveShadow = false
  return m
}
/** the key with its bell hanging `down` (the key's own frame: the way down as it's held) from the collar's `side`, one mesh and its line */
export function catKeyOf(scene: THREE.Object3D, down: THREE.Vector3, side = down) {
  const g = new THREE.Group(), bell = piece(scene, 'CatKeyBell')
  g.name = 'CatKey'
  g.add(piece(scene, 'CatKey'))
  bell.position.set(NECK, 0, 0).addScaledVector(side, COLLAR)
  bell.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), down)
  g.add(bell)
  inkModel(g, () => false, { width: 0.0006, weld: true })
  mergeByMaterial(g)
  g.traverse((o) => { o.raycast = NO_RAY })
  return g
}

/** the lock on the right door's face, at the edge the two meet (the stand's own frame): its back's middle; its plug's middle and face from there (the
 * model's); how far off the plug's face the key's collar stops; how far out it's drawn before it's let go of */
export const LOCK_AT = new THREE.Vector3(-0.337, 0.137, 0.018)
const PLUG = new THREE.Vector3(-0.0058, -0.0122, 0), GAP = 0.0006, DRAWN = 0.046
const W = new THREE.Matrix4(), M = new THREE.Matrix4(), INV = new THREE.Matrix4(), ROLL = new THREE.Matrix4(), OFF = new THREE.Matrix4()
const PA = new THREE.Vector3(), PB = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), SA = new THREE.Vector3(), SB = new THREE.Vector3(), AT = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
/** round with the key: a hair of give the other way as it's gripped, then over, a little past its stop and back (as the drawers' plugs, till/standKey) */
const turned = (u: number) => { const PRE = 0.18; if (u < PRE) return -0.05 * Math.sin((Math.PI * u) / PRE); const v = Math.min(1, (u - PRE) / (1 - PRE)) - 1; return 1 + 2.1 * v ** 3 + 1.1 * v ** 2 }

/** The lock on the door `on` (at `home` along the stand when it's shut), and the key wherever it is off the ring: in the player's hand, on its way, or in the lock,
 * turned with its plug */
function LockAndKey({ on, home }: { on: THREE.Object3D; home: number }) {
  const { scene } = useGLTF(TREASURE_KEY_URL) as unknown as { scene: THREE.Group }
  const made = useMemo(() => {
    const lock = piece(scene, 'CatLock'), plug = piece(scene, 'CatLockPlug'), at = new THREE.Group()
    at.name = 'CatLock'
    plug.position.set(0, PLUG.y, 0)
    at.add(lock, plug)
    inkModel(at, () => false, { width: 0.0008, weld: true })
    // (lit a little under the pointer: its cat's face still told on the brass)
    at.userData.glowK = 0.28
    // (as it lies before the hand or in the lock: its bell down from the collar)
    const key = catKeyOf(scene, new THREE.Vector3(0, -1, 0))
    key.matrixAutoUpdate = false
    key.visible = false
    // (item 2012: off to the till's ring and back: no part of where the stand stands, for those going by (aisle's measureWall))
    key.traverse((o) => { o.userData.swings = true })
    return { at, plug, key }
  }, [scene])
  /** the way it's on (the world's): where it set out from, where it's off to; which of the two is the ring, that may be swinging yet; what it was doing last frame */
  const way = useRef({ a: new THREE.Matrix4(), b: new THREE.Matrix4(), from: new THREE.Matrix4(), ring: '' as '' | 'a' | 'b', was: 'ring' as CatRun['key'] | CatDo })
  // (beside the doors, carried along with its own (below), and pointed at with them. Not under it: a mesh drawn by the room's merge hides all that's under it, and the
  // lock, lit and so drawn by itself, was gone from the door)
  useEffect(() => {
    const g = on.parent
    made.at.position.copy(LOCK_AT)
    g?.add(made.at)
    CAT_KEY.there = true
    CAT_KEY.obj = made.at
    CAT_KEY.pose = (camera) => pose.current(camera)
    return () => { g?.remove(made.at); CAT_KEY.there = false; CAT_KEY.obj = null; CAT_KEY.pose = null }
  }, [on, made])
  // (asked by the doors' own frame once they've been moved (CatStandDoors): in a frame of its own before theirs, the key in the lock trailed the door it rode on)
  const pose = useRef<(camera: THREE.Camera) => void>(() => {})
  pose.current = (camera) => {
    const r = CAT_KEY.run, { plug, key, at } = made, f = way.current, k = catK(r)
    at.position.z = LOCK_AT.z + on.position.z - home
    // (the plug turned with the key)
    const turn = r.do === 'turn' ? turned(k) : r.do === 'back' ? 1 - turned(k) : r.locked ? 0 : 1
    plug.rotation.x = (-Math.PI / 2) * turn
    at.updateWorldMatrix(true, true)
    CAT_KEY.mouth.set(PLUG.x, PLUG.y, 0).applyMatrix4(at.matrixWorld)
    CAT_KEY.out.set(-1, 0, 0).transformDirection(at.matrixWorld)
    key.visible = r.key !== 'ring'
    if (r.key === 'ring') { f.was = 'ring'; return }
    if (r.key === 'hand') { W.copy(CAT_KEY.hand); f.was = 'hand' } else {
      const out = r.do === 'come' || r.do === 'go' ? DRAWN : r.do === 'in' ? DRAWN * (1 - smooth(k)) : r.do === 'out' ? DRAWN * smooth(k) : 0
      W.copy(at.matrixWorld).multiply(OFF.makeTranslation(PLUG.x - GAP - out, PLUG.y, 0)).multiply(ROLL.makeRotationX((-Math.PI / 2) * turn))
      if (r.do === 'come' || r.do === 'go') {
        const end = r.do === 'come' ? f.a : f.b
        if (f.was !== r.do) {
          // (off the ring and back to it where that's seen; else in from the page's corner, or off to it, as if in one's own hand)
          f.ring = ''
          if (r.do === 'come' && f.was === 'hand') f.a.copy(CAT_KEY.hand)
          else if (CAT_KEY.ring?.(M) && seenOn(AT.setFromMatrixPosition(M), camera, 0.02)) f.ring = r.do === 'come' ? 'a' : 'b'
          else fromCorner(camera, W, end)
          if (r.do === 'go') f.a.copy(f.was === 'hand' ? CAT_KEY.hand : W)
        }
        if (f.ring === 'b' || (f.ring && f.was !== r.do)) CAT_KEY.ring?.(end)
        if (r.do === 'come') f.b.copy(W)
        // (the view on its way to the lock: up off the ring to before the eye, carried along there as in one's own hand)
        if (r.do === 'come' && CAT_KEY.wait) {
          if (f.was !== r.do) f.from.copy(f.a)
          beforeEye(camera as THREE.PerspectiveCamera, f.b)
          flown(f.from, f.b, smooth((performance.now() - CAT_KEY.wait) / LIFT_MS), f.a, false)
          f.b.copy(W)
        }
        flown(f.a, f.b, smooth(k), W, r.do === 'come')
      }
      f.was = r.do ?? 'out'
    }
    key.parent!.updateWorldMatrix(true, false)
    key.matrix.copy(INV.copy(key.parent!.matrixWorld).invert()).multiply(W)
    key.matrixWorldNeedsUpdate = true
  }
  return <primitive object={made.key} />
}
/** how long it takes up off the ring to before the eye (ms); how far before it, and how long it's on the page there (of its height) */
const LIFT_MS = 420, EYE_M = 0.7, EYE_LONG = 0.13, KEY_LONG = 0.0625, TURN = new THREE.Quaternion(), FACE = new THREE.Vector3(0, 0, 1)
/** its cat's face to the eye, its blade up to the left */
const faced = (camera: THREE.Camera, out: THREE.Quaternion) => camera.getWorldQuaternion(out).multiply(TURN.setFromAxisAngle(FACE, Math.PI * 0.72))
/** before the eye, low on the page */
function beforeEye(camera: THREE.PerspectiveCamera, out: THREE.Matrix4) {
  const half = Math.tan((camera.fov * Math.PI) / 360) * EYE_M
  offPage(0.5, 0.74, EYE_M, camera, PB)
  out.compose(PB, faced(camera, QB), SB.setScalar((2 * half * EYE_LONG) / KEY_LONG))
}
/** in from beyond the page's lower right corner, at two thirds of the way to the lock (its face to the eye: as it goes in, it's edge on from the front, a bare stick) */
function fromCorner(camera: THREE.Camera, to: THREE.Matrix4, out: THREE.Matrix4) {
  to.decompose(PB, QB, SB)
  const far = PA.copy(PB).applyMatrix4(camera.matrixWorldInverse).z
  // (its place across the page at the lock's own depth, brought nearer along the same line of sight)
  PA.copy(PB).project(camera).set(0.7, -1.35, PA.z).unproject(camera)
  AT.setFromMatrixPosition(camera.matrixWorld)
  PA.sub(AT).multiplyScalar(far < 0 ? 0.62 : 1).add(AT)
  out.compose(PA, faced(camera, QB), SB)
}
/** `k` of the way from `a` to `b`: in an arc over the straight line, coming to its size as it goes; turned over the last of the way (`late`: to the lock, a twist of the
 * wrist to its slot), or the first */
function flown(a: THREE.Matrix4, b: THREE.Matrix4, k: number, out: THREE.Matrix4, late: boolean) {
  a.decompose(PA, QA, SA)
  b.decompose(PB, QB, SB)
  const far = PA.distanceTo(PB)
  PA.lerp(PB, k).addScaledVector(UP, Math.min(0.35, far * 0.16) * Math.sin(Math.PI * k))
  out.compose(PA, QA.slerp(QB, smooth(late ? (k - 0.68) / 0.3 : k / 0.4)), SA.lerp(SB, k))
}
/** one frame of the lock's run (genkan's doors', before they're slid): the sounds as each thing happens in it */
export function tickLock(dt: number, shut: boolean, camera: THREE.Camera) {
  const r = CAT_KEY.run
  if (CAT_KEY.wait) {
    if (r.do === 'come' && viewComing(camera)) { r.t = 0; return }
    CAT_KEY.wait = 0
  }
  const was = catTick(r, dt, shut)
  if (!was) return
  if (was === 'in') keyInSound(CAT_KEY.mouth, true)
  else if (was === 'home') { if (CAT_KEY.ring?.(M)) keysSound(AT.setFromMatrixPosition(M), 4, 0.3) } else {
    boltSound(CAT_KEY.mouth, was === 'locked')
    if (was === 'locked') keyInSound(CAT_KEY.mouth, false)
  }
}
/** (its model comes after the stand's: the doors as they were till then) */
export const CatLockAndKey = memo(function CatLockAndKey(p: { on: THREE.Object3D; home: number }) { return <Suspense fallback={null}><LockAndKey {...p} /></Suspense> })
