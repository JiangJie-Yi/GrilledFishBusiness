import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { homeCopy, mergeByMaterial } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { tipOver } from '@/shops/grill/bar'
import { KEY_STEP_S, keyPathAt, keyWayPoints, type KeyStep } from '@/game/money/spareDrawer'
import { askDrawer, drawerWords, KEY_RUN, STAND } from './standKey'
import { keyInSound, keysSound } from './tillSounds'

/**
 * The shop's keys on one ring, hung on a little hook on the walnut stand's left side (item 1589, the owner's 「重新拓完後都集中在側邊，像掛鑰匙圈
 * 那樣，然後統一由這支開啟或鎖這兩個抽屜」; item 1405 had left them lying on the till's marble in four lots): the owner's four models (Sketchfab,
 * CC BY 4.0: src/data/credits.ts) made again by blender/tillkeys.py as plates a thickness each, their teeth, holes, stamping, colour and
 * steel in one set of pictures, threaded on the ring flat to the stand's side. Its door key (the silver one, GBY 844: the owner's 「這支」) is the
 * drawers' key: sent for by a click on either drawer (./standKey), it comes off the ring, goes round the stand's corner into that drawer's
 * lock, turns with it, rides out and in with the drawer, and goes back onto the ring when it's locked again; the bunch swings as it's taken
 * and hung, and with a click on it. At rest all of it's drawn as one mesh a material (homeCopy).
 */
const URL = import.meta.env.BASE_URL + 'models/tillKeys.glb'

type Ring = {
  root: THREE.Object3D
  /** the ring's own node (TillKeys), the hook's foot at its origin on the stand's side, its -x out from it: the frame the key's posed in */
  base: THREE.Object3D
  hook: THREE.Object3D
  /** the bunch on the ring (all but the drawers' key), swung as one about its hold on the hook */
  swing: THREE.Object3D
  /** the drawers' key, beside the swing (under the ring's node): posed by hand, on the ring or going */
  door: THREE.Object3D
  /** its place on the ring in the swing's frame, and the swing's own turn at rest */
  rel: THREE.Matrix4
  swingQ: THREE.Quaternion
  home: ReturnType<typeof homeCopy>
  /** what the pointer's on (the drawers' key, or the ring), the bunch's swing (its angle about x, rad, and how fast), and the step and how
   * far into it the key was last frame (for the sounds and knocks as it passes a point) */
  hover: 'ring' | 'key' | null
  a: number
  v: number
  step: KeyStep | null
  u: number
  /** whether each part's drawn in the one copy as things are this frame (the copy's test, made once), and what it reads */
  homeAt: (i: number) => boolean
  free: boolean
  still: boolean
  onRing: boolean
}

let made: Ring | null = null
function ringOf(gltf: { scene: THREE.Group }): Ring {
  if (made) return made
  const root = gltf.scene.clone(true)
  // (their one material (the model's: steel and plastic in its pictures) a touch more of the room's reflections on it, as the till's coins have)
  let one: THREE.MeshStandardMaterial | null = null
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (!one) {
      one = (m.material as THREE.MeshStandardMaterial).clone()
      one.envMapIntensity = 1.2
    }
    m.material = one
    m.castShadow = true
    m.receiveShadow = true
  })
  // (a fine ink line round each key and tag (a key's 2 to 5 mm thick: the phone's 0.9 mm would swallow it); none round the ring's wire or the
  // hook's, a millimetre or two across: theirs would be thicker than they are)
  inkModel(root, (m) => /^TillKey(Ring|Hook)/.test(m.name), { width: 0.0005, weld: true })
  const base = root.getObjectByName('TillKeys')!, hook = root.getObjectByName('TillKeyHook')!, swing = root.getObjectByName('TillKeySwing')!
  const door = root.getObjectByName('TillKeyDoor')!
  root.updateWorldMatrix(true, true)
  const rel = door.matrix.clone()
  base.attach(door)
  // (the bunch, which only ever swings as one: a mesh a material, the ring's wire with them)
  mergeByMaterial(swing)
  const R: Ring = { root, base, hook, swing, door, rel, swingQ: swing.quaternion.clone(), home: homeCopy(root, [hook, swing, door]), hover: null, a: 0, v: 0, step: null,
    u: 0, homeAt: (i) => R.free && (i === 0 || (R.still && (i === 1 || R.onRing))), free: true, still: true, onRing: true }
  made = R
  return made
}

// ---- the key in a lock: its blade straight in along the plug's -z, its teeth toward the keyhole's slot (the plug's -y, upright), its
// shoulder a hair off the plug's face (2.5 mm out from the lock's middle), its blade's middle on the keyhole's (the eye's top 3.7 mm up, the
// slot's foot 4.6 mm down)
const KEY_Y = -0.00045, KEY_Z = 0.003
/** how far back out of the lock it's lined up before it goes in (its 29.8 mm blade's tip 3.7 mm off the plug's face) */
const LINED_UP = 0.033
/** the way round the stand: how far out from the side and the front it bows, how high it rises, how far it keeps off the stand (round its
 * corners); and how far the key comes off its ring, out and up, before it goes */
const REACH = 0.05, LIFT = 0.025, CARRY_REACH = 0.04, CARRY_LIFT = 0.03, MARGIN = 0.04, OFF_OUT = 0.006, OFF_UP = 0.0035
/** where in each flight it's off (out of its lock, or off its ring) and where it's arrived (lined up before a lock, or over its ring) */
const PHASES: Readonly<Record<'fetch' | 'carry' | 'hang', readonly [number, number]>> = { fetch: [0.16, 0.74], carry: [0.22, 0.76], hang: [0.24, 0.84] }
/** the bunch's swing: a little pendulum (its own rate, rad/s, and how soon it dies), and the knocks it's given */
const SWING_W = 15, SWING_Z = 0.12, KNOCK_TAKEN = -1.0, KNOCK_HUNG = 1.3, KNOCK_CLICK = 1.6

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const easeOut = (x: number) => 1 - (1 - x) ** 3
const backOut = (x: number) => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2 }
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

// (made once: the key's posed every frame it's off its ring)
const KIP = new THREE.Matrix4(), M = new THREE.Matrix4(), SINV = new THREE.Matrix4(), RINV = new THREE.Matrix4()
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3()
const RP = new THREE.Vector3(), RQ = new THREE.Quaternion(), RS = new THREE.Vector3()
const AP = new THREE.Vector3(), AQ = new THREE.Quaternion(), BP = new THREE.Vector3(), BQ = new THREE.Quaternion()
const DIR = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), X_AXIS = new THREE.Vector3(1, 0, 0), TURN = new THREE.Quaternion(), HEARD = new THREE.Vector3()
const NA = [0, 0, 0], NB = [0, 0, 0], A3 = [0, 0, 0], B3 = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0], OUT = [0, 0, 0]

/** the key in drawer k's lock as its plug's turned now, `back` metres drawn out of it: where it is and how it's turned (the stand's frame) */
function inLock(k: 0 | 1, back: number, p: THREE.Vector3, q: THREE.Quaternion) {
  const plug = STAND.plugs[k]!
  plug.updateWorldMatrix(true, false)
  KIP.set(0, 0, -1, 0, 0, -1, 0, KEY_Y, -1, 0, 0, KEY_Z + back, 0, 0, 0, 1)
  M.multiplyMatrices(SINV, plug.matrixWorld).multiply(KIP).decompose(p, q, SC)
}
/** the way a lock faces (its plug's +z), in the stand's frame, as a list */
function lockFaces(k: 0 | 1, n: number[]) {
  DIR.set(0, 0, 1).transformDirection(STAND.plugs[k]!.matrixWorld).transformDirection(SINV).toArray(n)
}
/** the way out from the stand's side the hook stands (its -x), in the stand's frame, as a list */
function ringFaces(R: Ring, n: number[]) {
  DIR.set(-1, 0, 0).transformDirection(R.base.matrixWorld).transformDirection(SINV).toArray(n)
}
/** the key off its ring, `x` of the way (0 on it, 1 off): out from the side and up, after a hair of a dip as it's taken hold of */
function offRing(R: Ring, x: number, p: THREE.Vector3) {
  ringFaces(R, NA)
  const dip = x < 0.4 ? Math.sin((Math.PI * x) / 0.4) : 0
  p.copy(RP).addScaledVector(DIR.fromArray(NA), OFF_OUT * easeInOut(x)).addScaledVector(UP, OFF_UP * easeOut(clamp01((x - 0.3) / 0.7)) - 0.001 * dip)
}
/** on its way from A (going out along `na`) to B (coming in against `nb`), `x` of the way: round the stand, turning as it goes, lined up
 * before it's there */
function between(x: number, reach: number, lift: number) {
  AP.toArray(A3)
  BP.toArray(B3)
  keyWayPoints(P1, P2, A3, NA, B3, NB, reach, lift)
  keyPathAt(OUT, easeInOut(x), A3, P1, P2, B3, STAND.box!, MARGIN)
  P.fromArray(OUT)
  Q.slerpQuaternions(AQ, BQ, easeInOut(clamp01(x / 0.85)))
}

/** the bunch's swing moved on: a pendulum dying away, and stopped dead once it's all but still */
function swingOn(R: Ring, dt: number) {
  if (R.a === 0 && R.v === 0) return
  const h = Math.min(dt, 1 / 30)
  R.v += (-SWING_W * SWING_W * R.a - 2 * SWING_Z * SWING_W * R.v) * h
  R.a += R.v * h
  if (Math.abs(R.a) < 2e-4 && Math.abs(R.v) < 3e-3) { R.a = 0; R.v = 0 }
}

/**
 * The key ring as it is this frame (called by the drawers' component once it's moved the drawers and their plugs; or by itself, with no stand
 * in the room): the bunch's swing; the drawers' key on the ring under it, or off it as its step has it, from the ring round the stand's corner
 * to a lock (fetch), out of one lock into the other (carry), back onto the ring (hang), or in its lock, turned with its plug (unlock, lock)
 * and riding out and in with its drawer (pull, push); the sounds as it passes each point; and whether each part's drawn in the one copy.
 */
function poseRing(R: Ring, dt: number) {
  const r = KEY_RUN, step = r.step, mat = STAND.mat
  swingOn(R, dt)
  R.swing.quaternion.copy(R.swingQ).multiply(TURN.setFromAxisAngle(X_AXIS, R.a))
  R.swing.updateMatrix()
  const onRing = r.now.key === 'ring' && !step
  if (onRing || !mat || !STAND.box) {
    M.multiplyMatrices(R.swing.matrix, R.rel).decompose(R.door.position, R.door.quaternion, R.door.scale)
  } else {
    mat.updateWorldMatrix(true, false)
    SINV.copy(mat.matrixWorld).invert()
    R.base.updateWorldMatrix(true, false)
    // (where it hangs on the ring now, the swing's turn and all, in the stand's frame: what it leaves from and comes back to)
    M.multiplyMatrices(R.base.matrixWorld, R.swing.matrix).multiply(R.rel).premultiply(SINV).decompose(RP, RQ, RS)
    const u = step ? Math.min(1, r.t / KEY_STEP_S[step.do]) : 1
    const was = R.step === step ? R.u : 0
    if (step?.do === 'fetch') {
      const [off, there] = PHASES.fetch, k = step.drawer
      if (R.step !== step) keysSound(R.root.getWorldPosition(HEARD), 4, 0.25)
      if (was < off && u >= off) R.v += KNOCK_TAKEN
      if (was < there && u >= there) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), true)
      if (u < off) { offRing(R, u / off, P); Q.copy(RQ) }
      else if (u < there) {
        offRing(R, 1, AP); AQ.copy(RQ)
        inLock(k, LINED_UP, BP, BQ); lockFaces(k, NB)
        between((u - off) / (there - off), REACH, LIFT)
      } else inLock(k, LINED_UP * (1 - easeInOut((u - there) / (1 - there))), P, Q)
    } else if (step?.do === 'carry') {
      const [off, there] = PHASES.carry, k = step.drawer, to = step.to
      if (R.step !== step) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), false)
      if (was < there && u >= there) keyInSound(STAND.plugs[to]!.getWorldPosition(HEARD), true)
      if (u < off) inLock(k, LINED_UP * easeInOut(u / off), P, Q)
      else if (u < there) {
        inLock(k, LINED_UP, AP, AQ); lockFaces(k, NA)
        inLock(to, LINED_UP, BP, BQ); lockFaces(to, NB)
        between((u - off) / (there - off), CARRY_REACH, CARRY_LIFT)
      } else inLock(to, LINED_UP * (1 - easeInOut((u - there) / (1 - there))), P, Q)
    } else if (step?.do === 'hang') {
      const [off, there] = PHASES.hang, k = step.drawer, landed = there + (1 - there) * 0.45
      if (R.step !== step) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), false)
      if (was < landed && u >= landed) { keysSound(R.root.getWorldPosition(HEARD), 7, 0.42); R.v += KNOCK_HUNG }
      if (u < off) inLock(k, LINED_UP * easeInOut(u / off), P, Q)
      else if (u < there) {
        inLock(k, LINED_UP, AP, AQ); lockFaces(k, NA)
        offRing(R, 1, BP); BQ.copy(RQ); ringFaces(R, NB)
        between((u - off) / (there - off), REACH, LIFT)
      } else {
        // (dropped onto the ring: in to it, and down a little past where it hangs and back as it takes its weight)
        const x = (u - there) / (1 - there)
        ringFaces(R, NA)
        P.copy(RP).addScaledVector(DIR.fromArray(NA), OFF_OUT * (1 - easeInOut(x))).addScaledVector(UP, OFF_UP * (1 - backOut(x)))
        Q.copy(RQ)
      }
    } else {
      // (in its lock, its plug turned as the drawers' component has it, its drawer out or in)
      inLock(step ? step.drawer : (r.now.key as 0 | 1), 0, P, Q)
    }
    R.step = step
    R.u = u
    // (the stand's frame to the room's, and the room's to the ring's own: the key under its node)
    M.compose(P, Q, RS).premultiply(mat.matrixWorld).premultiply(RINV.copy(R.base.matrixWorld).invert()).decompose(R.door.position, R.door.quaternion, R.door.scale)
  }
  if (onRing) { R.step = null; R.u = 0 }
  // (drawn in the one copy: the hook always, the bunch while it's still, the key while it's still on it; none while pointed at (its glow on them))
  R.still = R.a === 0 && R.v === 0
  R.free = R.hover === null
  R.onRing = onRing
  R.home.homeEach(R.homeAt)
}

/** which drawer's the key's, while it's off its ring: the one it's going to or in, or null on its ring */
const keysDrawer = (): 0 | 1 | null => {
  const r = KEY_RUN, s = r.step
  return s ? (s.do === 'carry' ? s.to : s.drawer) : r.now.key === 'ring' ? null : r.now.key
}
/** what's said of the ring, the key on it or away (each made once) */
const RING_HOME = { title: '鑰匙圈', hint: '抽屜的鑰匙也在上面｜點抽屜，鑰匙會自己去開鎖' }, RING_AWAY = { title: '鑰匙圈', hint: '抽屜的鑰匙正插在鎖上' }
/** what's said of the ring (or of the key, the drawer's words for it, while it's off its ring) */
function ringWords(part: 'ring' | 'key') {
  const k = keysDrawer()
  if (part === 'key' && k !== null) return drawerWords(k, 'key')
  return k === null ? RING_HOME : RING_AWAY
}

/** the ring, live: pointed at, named (the key, while it's off it, as the drawer it's in); clicked, it jingles (the key in a lock: its drawer shut) */
export function TillKeyRing({ editing }: { editing: () => boolean }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const R = useMemo(() => ringOf(gltf), [gltf])
  // (posed by the drawers' component each frame, once the drawers have moved)
  useEffect(() => {
    const pose = (dt: number) => poseRing(R, dt)
    STAND.pose = pose
    return () => {
      if (STAND.pose === pose) STAND.pose = null
      // (gone while pointed at: no pointer's leaving it now, and it'd be kept out of its copy)
      R.hover = null
    }
  }, [R])
  const said = useRef<object | null>(null)
  /** what was lit as the pointer came on (let go of as it leaves, whatever's become of the key meanwhile) */
  const lit = useRef<THREE.Object3D | null>(null)
  useFrame((_, dt) => {
    // (no stand in the room: posed by itself (only its swing to show))
    if (!STAND.mat) poseRing(R, dt)
    // (pointed at: what's said of it as things now are, put up again only as that changes)
    if (R.hover) {
      const w = ringWords(R.hover)
      if (w !== said.current) { said.current = w; setTip(w) }
    }
  })
  type Ev = ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>
  /** what the pointer's on: the drawers' key while it's off its ring (it's its drawer's, then), or the ring and all on it */
  const partOf = (e: Ev): 'ring' | 'key' => {
    for (let p: THREE.Object3D | null = e.intersections?.[0]?.object ?? e.object; p; p = p.parent) if (p === R.door) return keysDrawer() === null ? 'ring' : 'key'
    return 'ring'
  }
  type Tip = { onPointerOver: (e: Ev) => void; onPointerOut: (e: Ev) => void }
  // (the glow on what's named: the key alone, off its ring; the ring and all on it (the bunch alone, the key away from it))
  const say = (e: Ev, part: 'ring' | 'key', over: boolean) => {
    const w = ringWords(part), t = tipOver(w.title, w.hint) as unknown as Tip
    said.current = over ? w : null
    if (over) lit.current = part === 'key' ? R.door : keysDrawer() === null ? R.root : R.swing
    ;(over ? t.onPointerOver : t.onPointerOut)({ ...e, eventObject: lit.current, stopPropagation: () => e.stopPropagation() } as unknown as Ev)
  }
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group
      onPointerMove={(e: Ev) => {
        const h = editing() ? null : partOf(e)
        if (h) e.stopPropagation()
        if (h !== R.hover) {
          if (R.hover) say(e, R.hover, false)
          if (h) say(e, h, true)
          R.hover = h
        }
      }}
      onPointerOut={(e: Ev) => { if (R.hover) say(e, R.hover, false); R.hover = null }}
      onClick={(e: Ev) => {
        if (editing()) return
        e.stopPropagation()
        const part = partOf(e), k = keysDrawer()
        if (part === 'key' && k !== null) askDrawer(k)
        else {
          R.v += KNOCK_CLICK
          keysSound(R.root.getWorldPosition(HEARD), 8, 0.5)
        }
        const w = ringWords(part)
        said.current = w
        setTip(w)
      }}>
      <primitive object={R.root} />
    </group>
  )
}
useGLTF.preload(URL)
