import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { homeCopy, mergeByMaterial } from '@/scene/render/StaticBatch'
import { dropTip, FIGURE_CURSOR, setTip, TIP_AIM } from '@/scene/interact/hoverTip'
import { dropGlow, HOVER } from '@/scene/interact/hoverGlow'
import { GRABBING } from '@/scene/people/FigureHit'
import { eatClick } from '@/scene/interact/eatClick'
import { glyphCursor } from '@/ui/art/glyphs'
import { tipOver } from '@/shops/grill/bar'
import { feelLocks, grabFor, KEY_GLIDE, KEY_NEAR, KEY_STEP_S, keyAim, keyPathAt, keyWayPoints, nearFor, newKeyFeel, type KeyFeel, type KeyStep } from '@/game/money/spareDrawer'
import { SCOOTER } from '@/shops/grill/guestbar/scooterNow'
import { hangRing, holdRing, justDragged, KEY_RUN, letGoRing, nearWords, RING_DRAG, STAND, touchRingLock } from './standKey'
import { FAN, FAN_HAND, fanKey, fanWords, sendCatKey, TillKeyFan } from './TillKeyFan'
import { keyInSound, keysSound } from './tillSounds'

/**
 * The owner's key ring (老闆的鑰匙圈): the shop's keys on one ring, hung on a brass arm on the walnut stand's left side (item 1589, the owner's
 * 「重新拓完後都集中在側邊，像掛鑰匙圈那樣，然後統一由這支開啟或鎖這兩個抽屜」; item 1405 had left them lying on the till's marble in four lots): the
 * owner's four models (Sketchfab, CC BY 4.0: src/data/credits.ts) made again by blender/tillkeys.py as plates a thickness each, their teeth,
 * holes, stamping, colour and steel in one set of pictures, threaded on the ring flat to the stand's side. Its door key (the silver one, GBY
 * 844: the owner's 「這支」) is the drawers' key. Item 1637 (the owner's 「這個鑰匙的用法，應是用拖曳的方式。」「像是拖曳老闆或貓那樣」「接觸到物件在
 * 觸發」「然後要叫老闆的鑰匙圈」): it's taken in hand and dragged, as the owner and the cats are (the open hand over it, the closed one while
 * it's held): pressed, the ring comes up off its hook (the drawers' key held by its bow, its blade toward the stand, the rest hanging from its
 * hole and swinging as it's moved) and follows the pointer, in front of the drawers' faces; brought near a lock, that lock lights and the key's
 * drawn toward it, rolled to its keyhole's slot; its tip touched to the keyhole (really touching it: game/money/spareDrawer's KEY_TOUCH), it
 * goes in without the hand letting go, turns, and the drawer comes out, the ring left hanging from its lock. Dragged away from an open drawer,
 * the drawer's pushed in and locked and the key comes out into the hand; let go anywhere but a lock, the ring goes back round the stand's
 * corner onto its hook. A click on the ring in a lock (or on its open drawer) shuts and locks it, and the ring goes back by itself. Whoever's
 * at the till still has the key fetched (the whole ring now goes with it). At rest on its hook all of it's drawn as one mesh a material
 * (homeCopy). Item 1979 (the owner's 「hover鑰匙，要標示哪把key屬於哪把」): pointed at on its hook, its keys are spread out toward whoever's looking, each
 * saying what it opens; the cat's key (the cats' doors', guestbar/catKey) on it too, taken off it by itself (TillKeyFan).
 */
const URL = import.meta.env.BASE_URL + 'models/tillKeys.glb'
const BIKE_KEY = 'TillKeyBike'

type Ring = {
  root: THREE.Object3D
  /** the ring's own node (TillKeys), the hook's foot at its origin on the stand's side, its -x out from it: the frame the key's posed in */
  base: THREE.Object3D
  hook: THREE.Object3D
  /** the bunch on the ring (all but the drawers' key), swung as one about its hold: the hook, or the drawers' key's hole off it */
  swing: THREE.Object3D
  /** the drawers' key, beside the swing: posed by hand, on the ring or going */
  door: THREE.Object3D
  /** the swing and the drawers' key under one node (no move of its own): what's lit as the ring's pointed at, its hook left out */
  held: THREE.Object3D
  /** the key's place on the ring in the swing's frame; the swing's own place and turn on its hook */
  rel: THREE.Matrix4
  swingP: THREE.Vector3
  swingQ: THREE.Quaternion
  /** (item 1637) where the ring goes through the drawers' key's hole, in the key's own frame: what the ring hangs from off its hook */
  hole: THREE.Vector3
  /** (item 1637) the bunch's lowest point and its furthest back (its -z) from its hold, swung by each pair of the tables' swings */
  lowY: Float32Array
  backZ: Float32Array
  home: ReturnType<typeof homeCopy>
  steel: THREE.Material
  /** whether the pointer's on it */
  hover: boolean
  /** the bunch's swing about x (its foot toward the stand's front, minus, or back toward it) and about z (across), rad, and how fast */
  a: number
  v: number
  b: number
  vb: number
  /** the step and how far into it the key was last frame (for the sounds and knocks as it passes a point) */
  step: KeyStep | null
  u: number
  /** where the drawers' key was last posed (the stand's frame), where it was as its step began, and its tip in the hand (followed) */
  kp: THREE.Vector3
  kq: THREE.Quaternion
  fp: THREE.Vector3
  fq: THREE.Quaternion
  tip: THREE.Vector3
  /** how far out of the lock the key was lined up as it went in (its tip as it touched), and whether it was in the hand last frame */
  back: number
  inHand: boolean
  /** how far the ring's off its hook (0 on it, 1 hanging from the drawers' key) */
  w: number
  /** the hole's last place and speed (the stand's frame), for the swing the hand gives the bunch; `fresh`: none yet */
  hp: THREE.Vector3
  hv: THREE.Vector3
  fresh: boolean
  /** the pointer while it's held: where it is (page px), the canvas's box and the camera as it was taken up, and where on the glide it last
   * met (the stand's frame) */
  drag: { x: number; y: number; rect: DOMRect | null; camera: THREE.Camera | null; aim: number[]; seen: number[] }
  feel: KeyFeel
  /** (item 1637) how near a lock it's lit and drawn toward it, and how near it's drawn right onto its keyhole (m, the stand's frame), as the
   * locks are seen on the page just now (spareDrawer's nearFor, grabFor) */
  near: number
  grab: number
  /** the lock lit and the words up while it's held (as last set), and when the bunch last jingled (ms) */
  litK: number
  said: object | null
  jingleAt: number
  /** whether each part's drawn in the one copy as things are this frame (the copy's test, made once), and what it reads */
  homeAt: (i: number) => boolean
  /** (item 2032) his scooter's key, a mesh of its own in the bunch */
  bikes: THREE.Object3D | undefined
  free: boolean
  still: boolean
  onRing: boolean
  /** posed once at rest on its hook since it last moved (nothing more to do while it stays so) */
  settled: boolean
}

// ---- the key in a lock: its blade straight in along the plug's -z, its teeth toward the keyhole's slot (the plug's -y, upright), its
// shoulder a hair off the plug's face (2.5 mm out from the lock's middle), its blade's middle on the keyhole's (the eye's top 3.7 mm up, the
// slot's foot 4.6 mm down)
const KEY_Y = -0.00045, KEY_Z = 0.003
/** how far back out of the lock it's lined up before it goes in (its 29.8 mm blade's tip 3.7 mm off the plug's face) */
const LINED_UP = 0.033
/** (item 1637) the key's tip in its own frame (its blade's end), how far out from its plug's middle a lock's mouth is (the plug's face), and
 * how far out of the lock the key is with its tip just in the mouth */
const TIP_AT = new THREE.Vector3(0.0298, 0, 0), MOUTH_OUT = 0.0025, AT_MOUTH = TIP_AT.x - KEY_Z + MOUTH_OUT
/** the way round the stand: how far out from the side and the front it bows, how high it rises, how far it keeps off the stand (round its
 * corners) */
const REACH = 0.05, LIFT = 0.025, CARRY_REACH = 0.04, CARRY_LIFT = 0.03, MARGIN = 0.04
/** (item 1637) the ring lifted clear of its hook: up off the hook's wire and along it, off its end toward the front (the hook's frame, m) */
const OFF_UP = 0.004, OFF_FWD = 0.014
/** where in each flight it's off (out of its lock, or off its hook) and where it's arrived (lined up before a lock, or over its hook) */
const PHASES: Readonly<Record<'fetch' | 'carry' | 'hang', readonly [number, number]>> = { fetch: [0.2, 0.74], carry: [0.22, 0.76], hang: [0.24, 0.84] }
/** (item 1637) taken: how much of the step it's lifted off its hook; put back: how much of it's the flight there (then it drops on); in:
 * how much of it's lining up before it slides in; out: how much of it's drawing out before it goes to the hand */
const TAKE_OFF = 0.4, STOW_THERE = 0.8, INSERT_LINE = 0.35, DRAW_OUT = 0.5
/** the bunch's swing: a little pendulum (its own rate, rad/s, and how soon it dies: on its hook, and off it), and the knocks it's given */
const SWING_W = 15, SWING_Z = 0.12, HANG_Z = 0.16, KNOCK_TAKEN = -1.0, KNOCK_HUNG = 1.3, KNOCK_CLICK = 1.6
/** (item 1637) off its hook: how far its weight hangs below its hold (m), the most the hand's speeding up or slowing is felt (m/s²), and how
 * far it keeps over the marble and off the drawers' fronts */
const HANG_L = 0.05, ACC_MAX = 22, FLOOR = 0.003, FRONT_GAP = 0.003
/** the tables of its reach: its swing about x from A_MIN to A_MAX in A_N steps, about z at each of B_AT */
const A_MIN = -1.4, A_MAX = 1.4, A_N = 57, A_STEP = (A_MAX - A_MIN) / (A_N - 1), B_AT = [-0.6, -0.3, 0, 0.3, 0.6] as const, B_GAP = 0.3
/** (item 1637) in the hand: how fast the key catches the pointer up (1/s: its place, its turn); how far past the stand's sides and over its
 * top the pointer may take it, and how low (the stand's frame: the locks are 9.2 cm up); how long a press is held, or how far it's moved
 * (px), before it's a drag and not a click */
const FOLLOW = 22, FOLLOW_TURN = 14, AIM_SIDE = 0.1, AIM_EDGE = 0.03, AIM_LOW = 0.08, AIM_HIGH = 0.08, HOLD_MS = 180, HOLD_PX = 4
/** the pointer over it (the open hand: it can be taken up) and while it's held (the closed one), as over the owner and the cats */
const CURSOR_GRAB = glyphCursor('handOpen', [8, 8]), CURSOR_HOLD = glyphCursor('handFist', [8, 8])
/** an unseen box round the bunch takes the pointer (its keys are a few millimetres across) */
const HIT_BOX = new THREE.BoxGeometry(1, 1, 1), HIT_MAT = new THREE.MeshBasicMaterial()

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const backOut = (x: number) => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2 }
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const clamp01 = (x: number) => clamp(x, 0, 1)
const smooth01 = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t) }

// (made once: the key's posed every frame it's off its hook)
const KIP = new THREE.Matrix4(), M = new THREE.Matrix4(), DM = new THREE.Matrix4(), SINV = new THREE.Matrix4(), RINV = new THREE.Matrix4(), HOOK_M = new THREE.Matrix4()
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1)
const RP = new THREE.Vector3(), RQ = new THREE.Quaternion(), RS = new THREE.Vector3(), LP = new THREE.Vector3()
const AP = new THREE.Vector3(), AQ = new THREE.Quaternion(), BP = new THREE.Vector3(), BQ = new THREE.Quaternion(), SQ = new THREE.Quaternion()
const HQ = new THREE.Quaternion(), KQ = new THREE.Quaternion(), HB = new THREE.Vector3(), HS = new THREE.Vector3(), HV = new THREE.Vector3()
const DIR = new THREE.Vector3(), X_AXIS = new THREE.Vector3(1, 0, 0), Z_AXIS = new THREE.Vector3(0, 0, 1)
const TURN = new THREE.Quaternion(), TURN2 = new THREE.Quaternion(), HEARD = new THREE.Vector3(), TIP_V = new THREE.Vector3(), TIP_TO = new THREE.Vector3()
const NA = [0, 0, 0], NB = [0, 0, 0], A3 = [0, 0, 0], B3 = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0], OUT = [0, 0, 0], TIP3 = [0, 0, 0]
const MOUTHS = [[0, 0, 0], [0, 0, 0]], AIM_MOUTHS = [[0, 0, 0], [0, 0, 0]]
const NDC = new THREE.Vector2(), RAYCASTER = new THREE.Raycaster(), RAY = new THREE.Ray(), PX_A = new THREE.Vector3(), PX_B = new THREE.Vector3()

/** (item 1637) where the ring goes through the drawers' key's hole, in the key's own frame: the ring's middle circle (flat in the swing's x-y)
 * where it crosses the key's flat middle, the crossing nearer the key's shoulder (the other's across the ring) */
function holeOf(ring: THREE.Mesh | undefined, rel: THREE.Matrix4) {
  const out = new THREE.Vector3(-0.021, 0, 0)
  if (!ring?.isMesh) return out
  if (!ring.geometry.boundingBox) ring.geometry.computeBoundingBox()
  const box = ring.geometry.boundingBox!.clone().applyMatrix4(ring.matrix), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3())
  const r = size.y / 2 - size.z / 2, e = rel.elements
  const n = new THREE.Vector3(e[8], e[9], e[10]).normalize(), s0 = new THREE.Vector3(e[12], e[13], e[14])
  const A = n.x * r, B = n.y * r, D = n.dot(s0.clone().sub(c)), rho = Math.hypot(A, B)
  if (rho < 1e-9 || Math.abs(D) > rho) return out
  const phi = Math.atan2(B, A), del = Math.acos(D / rho)
  const p1 = new THREE.Vector3(c.x + r * Math.cos(phi + del), c.y + r * Math.sin(phi + del), c.z)
  const p2 = new THREE.Vector3(c.x + r * Math.cos(phi - del), c.y + r * Math.sin(phi - del), c.z)
  return out.copy(p1.distanceTo(s0) < p2.distanceTo(s0) ? p1 : p2).applyMatrix4(rel.clone().invert())
}

/** (item 1637) the bunch's reach (all on the ring but the drawers' key, in the swing's frame) swung by each pair of the tables' swings: its
 * lowest point and its furthest back from its hold; and its box (for the unseen box that takes the pointer) */
function reachOf(swing: THREE.Object3D, door: THREE.Object3D, swingQ: THREE.Quaternion) {
  const inv = new THREE.Matrix4().copy(swing.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3()
  const pts: number[] = [], box = new THREE.Box3()
  swing.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    for (let q: THREE.Object3D | null = mesh; q; q = q.parent) if (q === door) return
    m.multiplyMatrices(inv, mesh.matrixWorld)
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m)
      pts.push(v.x, v.y, v.z)
      box.expandByPoint(v)
    }
  })
  const lowY = new Float32Array(B_AT.length * A_N), backZ = new Float32Array(B_AT.length * A_N)
  const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), r = new THREE.Matrix4()
  B_AT.forEach((b, bi) => {
    for (let ai = 0; ai < A_N; ai++) {
      r.makeRotationFromQuaternion(q.copy(swingQ).multiply(qa.setFromAxisAngle(X_AXIS, A_MIN + ai * A_STEP)).multiply(qb.setFromAxisAngle(Z_AXIS, b)))
      const e = r.elements
      let lo = Infinity, back = Infinity
      for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i], y = pts[i + 1], z = pts[i + 2]
        lo = Math.min(lo, e[1] * x + e[5] * y + e[9] * z)
        back = Math.min(back, e[2] * x + e[6] * y + e[10] * z)
      }
      lowY[bi * A_N + ai] = lo
      backZ[bi * A_N + ai] = back
    }
  })
  return { lowY, backZ, box }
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
  // (a fine ink line round each key and tag, and the arm (a key's 2 to 5 mm thick: the phone's 0.9 mm would swallow it); none round the ring's
  // wire, a millimetre and a half across: its line would be thicker than it is)
  inkModel(root, (m) => /^TillKeyRing/.test(m.name), { width: 0.0005, weld: true })
  const base = root.getObjectByName('TillKeys')!, hook = root.getObjectByName('TillKeyHook')!, swing = root.getObjectByName('TillKeySwing')!
  const door = root.getObjectByName('TillKeyDoor')!
  root.updateWorldMatrix(true, true)
  const rel = door.matrix.clone(), swingQ = swing.quaternion.clone()
  const hole = holeOf(root.getObjectByName('TillKeyRing') as THREE.Mesh | undefined, rel)
  const reach = reachOf(swing, door, swingQ)
  base.attach(door)
  // (the bunch, which only ever swings as one: a mesh a material, the ring's wire with them; item 2032: but his scooter's key, off with him as he rides it)
  mergeByMaterial(swing, (o) => o.name === BIKE_KEY)
  const bikes = swing.getObjectByName(BIKE_KEY)
  // (the ring and its keys under one node of their own, the hook apart: lit together as they're pointed at, the hook not)
  const held = new THREE.Group()
  held.name = 'TillKeyHeld'
  base.add(held)
  held.attach(swing)
  held.attach(door)
  const R: Ring = { root, base, hook, swing, door, held, rel, swingP: swing.position.clone(), swingQ, hole, lowY: reach.lowY, backZ: reach.backZ,
    home: homeCopy(root, [hook, swing, door]), steel: one!, hover: false, a: 0, v: 0, b: 0, vb: 0, step: null, u: 0,
    kp: new THREE.Vector3(), kq: new THREE.Quaternion(), fp: new THREE.Vector3(), fq: new THREE.Quaternion(), tip: new THREE.Vector3(), back: LINED_UP,
    inHand: false, w: 0, hp: new THREE.Vector3(), hv: new THREE.Vector3(), fresh: true, drag: { x: 0, y: 0, rect: null, camera: null, aim: [0, 0.1, 0.2], seen: [0, 0.1] },
    feel: newKeyFeel(), near: KEY_NEAR, grab: 0, litK: -1, said: null, jingleAt: 0,
    // (the hook always; the bunch and the key only while they're still on it (item 1637: off it, the bunch goes with the key))
    homeAt: (i) => R.free && (i === 0 || (R.still && R.onRing && (i !== 1 || !SCOOTER.keyOut))), bikes, free: true, still: true, onRing: true, settled: false }
  // (the unseen box over the bunch, a little bigger, after the copy's made: the copy's of what's seen)
  const hit = new THREE.Mesh(HIT_BOX, HIT_MAT)
  hit.visible = false
  reach.box.getCenter(hit.position)
  reach.box.getSize(hit.scale).addScalar(0.006)
  swing.add(hit)
  made = R
  return made
}

/** the key in a lock's frame `o` (a plug, turned as it is; or the lock itself, upright), `back` metres drawn out of it: where it is and how
 * it's turned (the stand's frame) */
function keyIn(o: THREE.Object3D, back: number, p: THREE.Vector3, q: THREE.Quaternion) {
  o.updateWorldMatrix(true, false)
  KIP.set(0, 0, -1, 0, 0, -1, 0, KEY_Y, -1, 0, 0, KEY_Z + back, 0, 0, 0, 1)
  M.multiplyMatrices(SINV, o.matrixWorld).multiply(KIP).decompose(p, q, SC)
}
/** the key in drawer k's lock as its plug's turned now, `back` metres drawn out of it */
const inLock = (k: 0 | 1, back: number, p: THREE.Vector3, q: THREE.Quaternion) => keyIn(STAND.plugs[k]!, back, p, q)
/** the way a lock faces (its plug's +z), in the stand's frame, as a list */
function lockFaces(k: 0 | 1, n: number[]) {
  DIR.set(0, 0, 1).transformDirection(STAND.plugs[k]!.matrixWorld).transformDirection(SINV).toArray(n)
}
/** the way out from the stand's side the hook stands (its -x), in the stand's frame, as a list */
function ringFaces(R: Ring, n: number[]) {
  DIR.set(-1, 0, 0).transformDirection(R.base.matrixWorld).transformDirection(SINV).toArray(n)
}
/** each lock's mouth (its plug's face, on its middle), in the stand's frame, as its drawer is now */
function mouthsNow() {
  for (let k = 0; k < 2; k++) {
    const plug = STAND.plugs[k]!
    plug.updateWorldMatrix(true, false)
    HV.set(0, 0, MOUTH_OUT).applyMatrix4(plug.matrixWorld).applyMatrix4(SINV).toArray(MOUTHS[k])
  }
}
/** (item 1637) the drawers' faces where they're shut (the plug's face less its mouth's way out: the one that's in, when the other's out) */
const shutFace = () => Math.min(MOUTHS[0][2], MOUTHS[1][2]) - MOUTH_OUT
/** (item 1637) what the bunch hanging at `x` (the stand's frame) keeps in front of: a drawer's face (`face`), and its pull, out further, if
 * it's over one (the bunch is a few centimetres across) */
function frontAt(x: number, face: number) {
  let f = face
  const shut = Math.min(MOUTHS[0][2], MOUTHS[1][2])
  // (each drawer's pull as made, shut, and as far out as its drawer is now)
  for (let k = 0; k < STAND.pulls.length && k < 2; k++) {
    const b = STAND.pulls[k]
    if (x > b.x0 - 0.03 && x < b.x1 + 0.03) f = Math.max(f, b.z + MOUTHS[k][2] - shut)
  }
  return f
}
/** (item 1637) the key lifted with the ring clear of its hook (its hole where the ring's top is, up off the hook's wire and along it toward
 * the front), turned as it hangs on the ring: where the key's put down from and taken up to */
function liftPose(R: Ring, p: THREE.Vector3) {
  p.copy(R.swingP).applyMatrix4(R.base.matrixWorld).applyMatrix4(SINV)
  DIR.set(0, OFF_UP, OFF_FWD).transformDirection(R.base.matrixWorld).transformDirection(SINV).multiplyScalar(Math.hypot(OFF_UP, OFF_FWD))
  p.add(DIR).sub(HV.copy(R.hole).multiply(RS).applyQuaternion(RQ))
}
/** the way out from the stand from where the key's let go (out of its nearest side), as a list */
function outFrom(p: THREE.Vector3, n: number[]) {
  const b = STAND.box!
  let dx = p.x - clamp(p.x, b.x0, b.x1), dz = p.z - clamp(p.z, b.z0, b.z1)
  const l = Math.hypot(dx, dz)
  if (l < 1e-6) { dx = 0; dz = 1 } else { dx /= l; dz /= l }
  n[0] = dx; n[1] = 0; n[2] = dz
}
/** on its way from A (going out along NA) to B (coming in against NB), `x` of the way: round the stand, turning as it goes */
function between(x: number, reach: number, lift: number) {
  AP.toArray(A3)
  BP.toArray(B3)
  keyWayPoints(P1, P2, A3, NA, B3, NB, reach, lift)
  keyPathAt(OUT, easeInOut(x), A3, P1, P2, B3, STAND.box!, MARGIN)
  P.fromArray(OUT)
  Q.slerpQuaternions(AQ, BQ, easeInOut(clamp01(x / 0.85)))
}
/** dropped onto its hook from where it was lifted to (LP): down to its place on the ring, a little past it and back as the ring takes it */
function land(x: number) {
  P.lerpVectors(LP, RP, backOut(x))
  Q.copy(RQ)
}

/**
 * (item 1637) Where the key's to be in the hand (`p`, `q`, the stand's frame; its tip `tip`): the pointer's ray met with the glide, out in
 * front of the locks' faces (kept where it last met if it runs along it); drawn toward a lock it's near and in toward it (spareDrawer's
 * keyAim), kept in front of the drawers' pulls; held by its bow, its blade toward the stand as it'd go into an open lock, rolled to the slot of
 * a lock it's near as it nears it. The lock it's near is given back (-1 none).
 */
function handAim(R: Ring, p: THREE.Vector3, q: THREE.Quaternion, tip: THREE.Vector3): number {
  const d = R.drag, box = STAND.box!, glide = shutFace() + MOUTH_OUT + KEY_GLIDE
  if (d.rect && d.camera && d.rect.width > 0 && d.rect.height > 0) {
    // (how big the locks are on the page: a centimetre across them and up, the larger)
    const w = STAND.mat!.matrixWorld
    PX_A.fromArray(MOUTHS[0]).applyMatrix4(w).project(d.camera)
    let px = 0
    for (let i = 0; i < 2; i++) {
      PX_B.fromArray(MOUTHS[0])
      if (i) PX_B.y += 0.01
      else PX_B.x += 0.01
      PX_B.applyMatrix4(w).project(d.camera)
      px = Math.max(px, Math.hypot(((PX_B.x - PX_A.x) * d.rect.width) / 2, ((PX_B.y - PX_A.y) * d.rect.height) / 2))
    }
    R.near = nearFor(px / 0.01)
    R.grab = grabFor(px / 0.01)
    NDC.set(((d.x - d.rect.left) / d.rect.width) * 2 - 1, -((d.y - d.rect.top) / d.rect.height) * 2 + 1)
    RAYCASTER.setFromCamera(NDC, d.camera)
    RAY.copy(RAYCASTER.ray).applyMatrix4(SINV)
    const dz = RAY.direction.z, t = (glide - RAY.origin.z) / dz
    if (Math.abs(dz) > 0.02 && t > 0) {
      d.aim[0] = clamp(RAY.origin.x + RAY.direction.x * t, box.x0 - AIM_SIDE, box.x1 + AIM_EDGE)
      d.aim[1] = clamp(RAY.origin.y + RAY.direction.y * t, AIM_LOW, box.y1 + AIM_HIGH)
      // (and where the same ray meets the locks' own face: what the eye lines up with a keyhole, how near it's told from (keyAim's `seen`))
      const tm = (MOUTHS[0][2] - RAY.origin.z) / dz
      d.seen[0] = RAY.origin.x + RAY.direction.x * tm
      d.seen[1] = RAY.origin.y + RAY.direction.y * tm
    }
  }
  d.aim[2] = glide
  // (not drawn toward a lock it's just come out of, till it's been taken away from it (spareDrawer's feelLocks))
  for (let k = 0; k < 2; k++) {
    const m = AIM_MOUTHS[k], armed = R.feel.armed[k]
    m[0] = armed ? MOUTHS[k][0] : 1e3; m[1] = armed ? MOUTHS[k][1] : 1e3; m[2] = MOUTHS[k][2]
  }
  const near = keyAim(TIP3, d.aim, AIM_MOUTHS, STAND.pulls, R.near, R.grab, d.seen)
  tip.fromArray(TIP3)
  keyIn(STAND.locks[0]!, LINED_UP, HV, q)
  if (near >= 0) {
    inLock(near as 0 | 1, LINED_UP, HV, SQ)
    q.slerp(SQ, smooth01(1 - Math.hypot(d.seen[0] - MOUTHS[near][0], d.seen[1] - MOUTHS[near][1]) / R.near))
  }
  p.copy(TIP_AT).multiply(RS).applyQuaternion(q).negate().add(tip)
  return near
}

/**
 * (item 1637) In the hand: the tip after the pointer, a little behind it, its turn after its own; the lock it's near lit, its drawer named
 * (over it), the key named by the pointer otherwise; its tip touched to a lock's mouth (spareDrawer's feelLocks: really touching, not the
 * pointer over the drawer), in it goes, and the hand lets go of it there.
 */
function handPose(R: Ring, dt: number) {
  handAim(R, BP, BQ, TIP_TO)
  if (!R.inHand) R.tip.copy(TIP_V.copy(TIP_AT).multiply(RS).applyQuaternion(R.kq).add(R.kp))
  R.tip.lerp(TIP_TO, 1 - Math.exp(-FOLLOW * dt))
  Q.copy(R.kq).slerp(BQ, 1 - Math.exp(-FOLLOW_TURN * dt))
  P.copy(TIP_AT).multiply(RS).applyQuaternion(Q).negate().add(R.tip)
  if (!KEY_RUN.hand) return
  R.tip.toArray(TIP3)
  const touched = feelLocks(R.feel, TIP3, MOUTHS, R.near)
  if (touched >= 0 && touchRingLock(touched as 0 | 1)) {
    const m = MOUTHS[touched]
    STAND.touch = Math.hypot(TIP3[0] - m[0], TIP3[1] - m[1], TIP3[2] - m[2])
    R.feel.armed[touched] = false
    HAND.letGo?.()
    return
  }
  // (a lock it's just come out of isn't lit nor named, till it's been taken away from it)
  const near = R.feel.near >= 0 && R.feel.armed[R.feel.near] ? R.feel.near : -1
  STAND.near = near
  if (near !== R.litK) {
    R.litK = near
    dropGlow(near >= 0 ? [STAND.locks[near]!] : [])
  }
  const w = near >= 0 ? nearWords(near as 0 | 1) : RING_HELD
  if (w !== R.said) {
    R.said = w
    dropTip(w)
  }
  // (its tag over the lock it's near; by the pointer otherwise (each frame: what it's carried over notes itself as the tag's as it's crossed))
  TIP_AIM.obj = near >= 0 ? STAND.locks[near] : null
}

/**
 * The bunch's swing moved on by `dt`: on its hook a pendulum about x dying away (as it was); off it (`w`), hanging from the drawers' key's
 * hole, swung both ways as the key's moved (its hold's speeding up or slowing, `ax` and `az`, the stand's frame), jingling as it turns back
 * at the end of a swing.
 */
function swingOn(R: Ring, dt: number, w: number, ax: number, az: number) {
  if (dt <= 0 || (w === 0 && R.a === 0 && R.v === 0 && R.b === 0 && R.vb === 0)) return
  const n = dt > 1 / 50 ? 2 : 1, h = Math.min(dt, 1 / 20) / n, z = w > 0.5 ? HANG_Z : SWING_Z
  const wasV = R.v, wasVb = R.vb
  for (let i = 0; i < n; i++) {
    R.v += (-SWING_W * SWING_W * Math.sin(R.a) - 2 * z * SWING_W * R.v + ((w * az) / HANG_L) * Math.cos(R.a)) * h
    R.a = clamp(R.a + R.v * h, A_MIN, A_MAX)
    // (across: on its hook it's held by the hook's wire, let die at once)
    R.vb += (-SWING_W * SWING_W * Math.sin(R.b) - 2 * (w > 0.5 ? HANG_Z : 1) * SWING_W * R.vb - ((w * ax) / HANG_L) * Math.cos(R.b)) * h
    R.b = clamp(R.b + R.vb * h, B_AT[0], B_AT[B_AT.length - 1])
  }
  if (w === 0 && Math.abs(R.a) < 2e-4 && Math.abs(R.v) < 3e-3 && Math.abs(R.b) < 2e-4 && Math.abs(R.vb) < 3e-3) { R.a = 0; R.v = 0; R.b = 0; R.vb = 0 }
  // (off its hook: the keys knock together as the bunch turns back at the end of a good swing)
  const now = performance.now()
  if (w > 0.5 && now - R.jingleAt > 260 && ((wasV * R.v < 0 && Math.abs(R.a) > 0.3) || (wasVb * R.vb < 0 && Math.abs(R.b) > 0.3))) {
    R.jingleAt = now
    keysSound(R.door.getWorldPosition(HEARD), 3, 0.16)
  }
}
/** how far clear the bunch is (m: minus, in) of the marble under it and a drawer's front behind it, hanging at `hy`, `hz` (the stand's frame),
 * swung to the tables' i-th swing about x (and as it's swung across, between the tables' rows `b0` and the next, `bt` of the way) */
function clearAt(R: Ring, i: number, b0: number, bt: number, hy: number, hz: number, front: number) {
  const j0 = b0 * A_N + i, j1 = j0 + A_N, s = RS.x
  const lo = R.lowY[j0] + (R.lowY[j1] - R.lowY[j0]) * bt, back = R.backZ[j0] + (R.backZ[j1] - R.backZ[j0]) * bt
  return Math.min(hy + lo * s - FLOOR, hz + back * s - front)
}
/**
 * (item 1637) The bunch kept off the marble under it and a drawer's front behind it (`front`, the stand's frame; none, -Infinity), hanging
 * from the key at `hy`, `hz`: swung about x no further than the nearest it's clear (where its reach just touches them, between the tables'
 * swings), its speed into them taken away: it rests against them, leaning out from a drawer's front with its foot on the marble.
 */
function keepClear(R: Ring, hy: number, hz: number, front: number) {
  const bf = (R.b - B_AT[0]) / B_GAP, b0 = clamp(Math.floor(bf), 0, B_AT.length - 2), bt = clamp01(bf - b0)
  const fa = (R.a - A_MIN) / A_STEP, i0 = clamp(Math.floor(fa), 0, A_N - 2), t = fa - i0
  const c0 = clearAt(R, i0, b0, bt, hy, hz, front), c1 = clearAt(R, i0 + 1, b0, bt, hy, hz, front)
  if (c0 + (c1 - c0) * t >= 0) return
  // (the nearest clear either way: the first of the tables' swings that's clear, back to where it just touches)
  let to = NaN
  for (let j = i0 + 1; j < A_N; j++) {
    const cj = clearAt(R, j, b0, bt, hy, hz, front)
    if (cj < 0) continue
    const cp = clearAt(R, j - 1, b0, bt, hy, hz, front)
    to = A_MIN + (j - (cj / (cj - cp))) * A_STEP
    break
  }
  for (let j = i0; j >= 0; j--) {
    const cj = clearAt(R, j, b0, bt, hy, hz, front)
    if (cj < 0) continue
    const cn = j + 1 < A_N ? clearAt(R, j + 1, b0, bt, hy, hz, front) : cj
    const down = A_MIN + (j + (cn < 0 ? cj / (cj - cn) : 0)) * A_STEP
    if (Number.isNaN(to) || Math.abs(down - R.a) < Math.abs(to - R.a)) to = down
    break
  }
  // (none clear (held down on the marble): the least in)
  if (Number.isNaN(to)) {
    let best = -Infinity
    for (let j = 0; j < A_N; j++) { const cj = clearAt(R, j, b0, bt, hy, hz, front); if (cj > best) { best = cj; to = A_MIN + j * A_STEP } }
  }
  if ((to - R.a) * R.v < 0) R.v = 0
  R.a = to
}

/** what's said of the ring: on its hook, in a lock, in the hand, or on its way (each made once) */
const RING_HOME = { title: '老闆的鑰匙圈', hint: '抽屜的鑰匙也在上面｜按住拖到抽屜的鎖上開鎖' }
const RING_IN = { title: '老闆的鑰匙圈', hint: '插在抽屜的鎖上｜點一下或拖走：鎖好抽屜、掛回原位' }
const RING_HELD = { title: '老闆的鑰匙圈', hint: '碰到抽屜的鎖孔就會開鎖｜放開就掛回原位' }
const RING_COMING = { title: '老闆的鑰匙圈', hint: '抽屜關上、上鎖，鑰匙才拔得出來' }
const RING_GOING = { title: '老闆的鑰匙圈', hint: '' }
function ringWords() {
  const r = KEY_RUN
  if (r.step) return RING_GOING
  return r.now.key === 'ring' ? (FAN.k > 0 ? fanWords() : RING_HOME) : r.now.key === 'hand' ? RING_HELD : RING_IN
}

/**
 * The key ring as it is this frame (called by the drawers' component once it's moved the drawers and their plugs; or by itself, with no stand
 * in the room): the drawers' key on the ring, or off it as its step has it (from its hook round the stand's corner to a lock, out of one lock
 * into the other, back onto its hook; taken up into the hand, followed after the pointer, slid into the lock it's touched to, drawn out of
 * one into the hand, put back on its hook from where it's let go: item 1637), or in its lock, turned with its plug and riding out and in with
 * its drawer; the ring and the rest hanging from it off its hook, swinging as it moves and kept off the marble and the drawers' fronts; the
 * sounds as it passes each point; and whether each part's drawn in the one copy.
 */
function poseRing(R: Ring, dt: number) {
  const r = KEY_RUN, step = r.step, mat = STAND.mat, key = r.now.key
  const onRing = key === 'ring' && !step
  // (item 2032: his scooter's key taken off it as he sets out, or hung back on it: the rest of them set swinging)
  if (R.bikes && R.bikes.visible === SCOOTER.keyOut) { R.bikes.visible = !SCOOTER.keyOut; R.v += SCOOTER.keyOut ? KNOCK_TAKEN : KNOCK_HUNG; R.settled = false }
  // (still on its hook, posed so once already: nothing's to change till something moves it)
  if (onRing && R.settled && R.v === 0 && R.a === 0 && R.hover === !R.free) return
  // (the swing on its hook as it is now)
  HQ.copy(R.swingQ).multiply(TURN.setFromAxisAngle(X_AXIS, R.a))
  HOOK_M.compose(R.swingP, HQ, ONE)
  if (!mat || !STAND.box || !STAND.plugs[0] || !STAND.plugs[1] || !STAND.locks[0] || !STAND.locks[1]) {
    // (no stand in the room (or not yet): on its hook, only its swing to show)
    swingOn(R, dt, 0, 0, 0)
    HQ.copy(R.swingQ).multiply(TURN.setFromAxisAngle(X_AXIS, R.a))
    R.swing.position.copy(R.swingP)
    R.swing.quaternion.copy(HQ)
    M.multiplyMatrices(HOOK_M.compose(R.swingP, HQ, ONE), R.rel).decompose(R.door.position, R.door.quaternion, R.door.scale)
    R.step = null
    R.u = 0
    R.w = 0
    R.still = R.a === 0 && R.v === 0
    R.free = !R.hover
    R.onRing = true
    R.settled = false
    R.home.homeEach(R.homeAt)
    return
  }
  mat.updateWorldMatrix(true, false)
  SINV.copy(mat.matrixWorld).invert()
  R.base.updateWorldMatrix(true, false)
  RINV.copy(R.base.matrixWorld).invert()
  mouthsNow()
  // (where the key hangs on the ring as it hangs on its hook now, in the stand's frame (its scale against the stand's with it): what it leaves
  // from and comes back to; and where it's lifted to with the ring clear of the hook)
  M.multiplyMatrices(R.base.matrixWorld, HOOK_M).multiply(R.rel).premultiply(SINV).decompose(RP, RQ, RS)
  liftPose(R, LP)
  const u = step ? Math.min(1, r.t / KEY_STEP_S[step.do]) : 1
  const fresh = R.step !== step, was = fresh ? 0 : R.u
  // (as a step begins, where the key is then: what it's taken on from)
  if (fresh) {
    if (R.onRing) { R.fp.copy(RP); R.fq.copy(RQ) } else { R.fp.copy(R.kp); R.fq.copy(R.kq) }
  }
  let w = 1, inHand = false, front = -Infinity
  if (onRing) {
    P.copy(RP)
    Q.copy(RQ)
    w = 0
  } else if (!step && key === 'hand') {
    handPose(R, dt)
    inHand = true
    front = shutFace()
  } else if (step?.do === 'take') {
    // (lifted off its hook (the ring with it, up off the hook's wire and along it), then to the hand)
    if (fresh) { keysSound(R.root.getWorldPosition(HEARD), 5, 0.3); R.feel.armed[0] = R.feel.armed[1] = true }
    if (was < TAKE_OFF && u >= TAKE_OFF) R.v += KNOCK_TAKEN
    if (u < TAKE_OFF) {
      const x = easeInOut(u / TAKE_OFF)
      P.lerpVectors(RP, LP, x)
      Q.copy(RQ)
      w = smooth01((u / TAKE_OFF - 0.4) / 0.5)
    } else {
      handAim(R, BP, BQ, TIP_TO)
      const x = easeInOut((u - TAKE_OFF) / (1 - TAKE_OFF))
      P.lerpVectors(LP, BP, x)
      Q.slerpQuaternions(RQ, BQ, x)
    }
  } else if (step?.do === 'insert') {
    // (touched to it: lined up with its keyhole as far out as its tip came, its turn to the slot, then slid in)
    const k = step.drawer
    if (fresh) {
      lockFaces(k, NB)
      TIP_V.copy(TIP_AT).multiply(RS).applyQuaternion(R.fq).add(R.fp)
      const m = MOUTHS[k]
      R.back = clamp((TIP_V.x - m[0]) * NB[0] + (TIP_V.y - m[1]) * NB[1] + (TIP_V.z - m[2]) * NB[2] + AT_MOUTH, AT_MOUTH, LINED_UP)
    }
    if (was < INSERT_LINE && u >= INSERT_LINE) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), true)
    if (u < INSERT_LINE) {
      inLock(k, R.back, AP, AQ)
      const x = easeInOut(u / INSERT_LINE)
      P.lerpVectors(R.fp, AP, x)
      Q.slerpQuaternions(R.fq, AQ, x)
    } else inLock(k, R.back * (1 - easeInOut((u - INSERT_LINE) / (1 - INSERT_LINE))), P, Q)
    front = MOUTHS[k][2] - MOUTH_OUT
  } else if (step?.do === 'draw') {
    // (drawn straight out of its lock, then to the hand; not to go straight back into the same lock)
    const k = step.drawer
    if (fresh) { keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), false); R.feel.armed[k] = false }
    if (u < DRAW_OUT) inLock(k, LINED_UP * easeInOut(u / DRAW_OUT), P, Q)
    else {
      handAim(R, BP, BQ, TIP_TO)
      inLock(k, LINED_UP, AP, AQ)
      const x = easeInOut((u - DRAW_OUT) / (1 - DRAW_OUT))
      P.lerpVectors(AP, BP, x)
      Q.slerpQuaternions(AQ, BQ, x)
    }
    front = MOUTHS[k][2] - MOUTH_OUT
  } else if (step?.do === 'stow') {
    // (let go: from there round the stand's corner to over its hook, and dropped onto it)
    const landed = STOW_THERE + (1 - STOW_THERE) * 0.45
    if (was < landed && u >= landed) { keysSound(R.root.getWorldPosition(HEARD), 7, 0.42); R.v += KNOCK_HUNG }
    if (u < STOW_THERE) {
      AP.copy(R.fp); AQ.copy(R.fq); outFrom(AP, NA)
      BP.copy(LP); BQ.copy(RQ); ringFaces(R, NB)
      between(u / STOW_THERE, REACH, LIFT)
    } else land((u - STOW_THERE) / (1 - STOW_THERE))
    w = 1 - smooth01((u - STOW_THERE) / (1 - STOW_THERE) / 0.6)
  } else if (step?.do === 'fetch') {
    // (whoever's at the till: off its hook with the ring, round the stand's corner to the lock, and in)
    const [off, there] = PHASES.fetch, k = step.drawer
    if (fresh) keysSound(R.root.getWorldPosition(HEARD), 4, 0.25)
    if (was < off && u >= off) R.v += KNOCK_TAKEN
    if (was < there && u >= there) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), true)
    if (u < off) {
      P.lerpVectors(RP, LP, easeInOut(u / off))
      Q.copy(RQ)
      w = smooth01((u / off - 0.4) / 0.5)
    } else if (u < there) {
      AP.copy(LP); AQ.copy(RQ); ringFaces(R, NA)
      inLock(k, LINED_UP, BP, BQ); lockFaces(k, NB)
      between((u - off) / (there - off), REACH, LIFT)
    } else {
      inLock(k, LINED_UP * (1 - easeInOut((u - there) / (1 - there))), P, Q)
      front = MOUTHS[k][2] - MOUTH_OUT
    }
  } else if (step?.do === 'carry') {
    const [off, there] = PHASES.carry, k = step.drawer, to = step.to
    if (fresh) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), false)
    if (was < there && u >= there) keyInSound(STAND.plugs[to]!.getWorldPosition(HEARD), true)
    if (u < off) inLock(k, LINED_UP * easeInOut(u / off), P, Q)
    else if (u < there) {
      inLock(k, LINED_UP, AP, AQ); lockFaces(k, NA)
      inLock(to, LINED_UP, BP, BQ); lockFaces(to, NB)
      between((u - off) / (there - off), CARRY_REACH, CARRY_LIFT)
    } else inLock(to, LINED_UP * (1 - easeInOut((u - there) / (1 - there))), P, Q)
    front = MOUTHS[u < 0.5 ? k : to][2] - MOUTH_OUT
  } else if (step?.do === 'hang') {
    const [off, there] = PHASES.hang, k = step.drawer, landed = there + (1 - there) * 0.45
    if (fresh) keyInSound(STAND.plugs[k]!.getWorldPosition(HEARD), false)
    if (was < landed && u >= landed) { keysSound(R.root.getWorldPosition(HEARD), 7, 0.42); R.v += KNOCK_HUNG }
    if (u < off) {
      inLock(k, LINED_UP * easeInOut(u / off), P, Q)
      front = MOUTHS[k][2] - MOUTH_OUT
    } else if (u < there) {
      inLock(k, LINED_UP, AP, AQ); lockFaces(k, NA)
      BP.copy(LP); BQ.copy(RQ); ringFaces(R, NB)
      between((u - off) / (there - off), REACH, LIFT)
    } else land((u - there) / (1 - there))
    w = 1 - smooth01((u - there) / (1 - there) / 0.6)
  } else {
    // (in its lock, its plug turned as the drawers' component has it, its drawer out or in)
    const k = step && step.drawer !== null ? step.drawer : (key as 0 | 1)
    inLock(k, 0, P, Q)
    front = MOUTHS[k][2] - MOUTH_OUT
  }
  R.step = step
  R.u = u
  R.inHand = inHand
  if (!inHand && R.litK >= 0) { R.litK = -1; dropGlow([]) }
  R.kp.copy(P)
  R.kq.copy(Q)
  // (the drawers' key: the stand's frame to the room's, and the room's to the ring's own)
  DM.compose(P, Q, RS).premultiply(mat.matrixWorld).premultiply(RINV)
  DM.decompose(R.door.position, R.door.quaternion, R.door.scale)
  // (the bunch: hanging from the key's hole off its hook, swung as the hole's moved; kept off what's below and behind it)
  HS.copy(R.hole).multiply(RS).applyQuaternion(Q).add(P)
  let ax = 0, az = 0
  if (w > 0 && dt > 0) {
    if (R.fresh) { R.hp.copy(HS); R.hv.set(0, 0, 0); R.fresh = false }
    HV.copy(HS).sub(R.hp).divideScalar(dt)
    ax = clamp((HV.x - R.hv.x) / dt, -ACC_MAX, ACC_MAX)
    az = clamp((HV.z - R.hv.z) / dt, -ACC_MAX, ACC_MAX)
    R.hv.copy(HV)
    R.hp.copy(HS)
  } else R.fresh = true
  swingOn(R, dt, w, ax, az)
  const box = STAND.box
  if (w >= 1) keepClear(R, HS.y, HS.z, HS.x > box.x0 - 0.03 && HS.x < box.x1 + 0.03 ? frontAt(HS.x, front) + FRONT_GAP : -Infinity)
  HQ.copy(R.swingQ).multiply(TURN.setFromAxisAngle(X_AXIS, R.a))
  KQ.copy(HQ).multiply(TURN2.setFromAxisAngle(Z_AXIS, R.b))
  HB.copy(R.hole).applyMatrix4(R.door.matrix.compose(R.door.position, R.door.quaternion, R.door.scale))
  R.swing.position.lerpVectors(R.swingP, HB, w)
  R.swing.quaternion.slerpQuaternions(HQ, KQ, w)
  R.w = w
  if (onRing) {
    // (on its hook: the key exactly where it hangs on the ring as the ring now swings)
    M.multiplyMatrices(HOOK_M.compose(R.swingP, HQ, ONE), R.rel).decompose(R.door.position, R.door.quaternion, R.door.scale)
  }
  // (drawn in the one copy: the hook always, the bunch and the key while they're still on it; none while pointed at (its glow on them))
  R.still = R.a === 0 && R.v === 0
  R.free = !R.hover
  R.onRing = onRing
  R.settled = onRing && R.still
  R.home.homeEach(R.homeAt)
}

/** (item 1637) the drag in hand, one at a time: how it ends as the key goes into a lock (the hand lets go there) */
const HAND: { letGo: (() => void) | null } = { letGo: null }

/** whether the ring can be taken up just now: not in edit mode, nothing else held, and the key not on its way anywhere */
const canTake = () => !HOVER.paused && !GRABBING.on && !RING_DRAG.on && KEY_RUN.step === null && KEY_RUN.now.key !== 'hand'

/** the ring, live: pointed at, named; taken up and dragged (item 1637); clicked on its hook, it jingles; clicked in a lock, its drawer's shut */
export function TillKeyRing({ editing }: { editing: () => boolean }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const R = useMemo(() => ringOf(gltf), [gltf])
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null
  const edit = useRef(editing)
  edit.current = editing
  const said = useRef<object | null>(null)
  /** what was lit as the pointer came on (let go of as it leaves, whatever's become of the key meanwhile) */
  const lit = useRef<THREE.Object3D | null>(null)
  type Ev = ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>
  type Tip = { onPointerOver: (e: Ev) => void; onPointerOut: (e: Ev) => void }
  /** (item 1653) whether it's what's seen under the pointer: the first thing there that answers it (not behind the cashier's head, nor the
   * stand), as the drawers ask */
  const first = (e: Ev) => {
    for (let q: THREE.Object3D | null = e.intersections?.[0]?.object ?? null; q; q = q.parent) if (q === R.root) return true
    // (item 1979: or the keys spread out, the pointer at one of them (or at the ring's middle), not past them on what's behind)
    return e.intersections?.[0]?.object.name === 'key-fan-pad' && FAN.over(e.nativeEvent.clientX, e.nativeEvent.clientY)
  }
  // (the glow on the ring and its keys (not its hook), its name and what to do with it, the open hand where it can be taken up)
  const say = (e: Ev, over: boolean) => {
    const w = ringWords(), t = tipOver(w.title, w.hint) as unknown as Tip
    said.current = over ? w : null
    // (item 1979: on its hook, the key pointed at lit by itself, out among the others: TillKeyFan's)
    if (over) lit.current = (KEY_RUN.now.key === 'ring' && FAN.ring) || R.held
    ;(over ? t.onPointerOver : t.onPointerOut)({ ...e, eventObject: lit.current, stopPropagation: () => e.stopPropagation() } as unknown as Ev)
    const el = e.nativeEvent?.target as HTMLElement | null
    if (over && el?.style && canTake()) el.style.cursor = CURSOR_GRAB
  }
  /**
   * (item 1637) The hand on it: a press (where, when, on what), taken up once it's moved a few pixels or held a moment (else it's a click), then
   * dragged till it's let go (back onto its hook) or its key goes into a lock (the hand lets go there; the press's own letting go then
   * eaten, not a click on what's under it). The view's turning kept off from the press on (as with the owner and the cats); the pointer's
   * closed hand over everything while it's held; nothing else in the room lit or named but the lock it's near (hoverGlow's carry).
   */
  const hand = useMemo(() => {
    let press: { x: number; y: number; t: number; el: HTMLElement | null } | null = null
    let dragged = false, was: boolean | null = null, el: HTMLElement | null = null
    const carryOff = () => {
      if (!RING_DRAG.on) return
      RING_DRAG.on = false
      RING_DRAG.endedAt = performance.now()
      HAND.letGo = null
      HOVER.carry = false
      GRABBING.on = false
      if (FIGURE_CURSOR.cursor === CURSOR_HOLD) FIGURE_CURSOR.cursor = ''
      document.body.style.cursor = ''
      if (el?.style && el.style.cursor === CURSOR_HOLD) el.style.cursor = ''
      R.litK = -1
      R.said = null
      STAND.near = -1
      dropGlow([])
      dropTip(null)
      letGoRing()
    }
    const unlisten = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', up)
    }
    const begin = () => {
      if (!press || RING_DRAG.on) return
      el = press.el
      press = null
      dragged = true
      R.drag.rect = el?.getBoundingClientRect() ?? null
      // (where it meets the glide till the pointer's first met with it: where its tip is now)
      R.drag.aim[0] = R.kp.x; R.drag.aim[1] = Math.max(R.kp.y, AIM_LOW)
      R.drag.seen[0] = R.drag.aim[0]; R.drag.seen[1] = R.drag.aim[1]
      // (its own glow and tag down: held, only the lock it's brought near lights up)
      if (R.hover) {
        R.hover = false
        const t = tipOver('', '') as unknown as Tip
        t.onPointerOut({ eventObject: lit.current, nativeEvent: { target: el } } as unknown as Ev)
      }
      RING_DRAG.on = true
      HAND.letGo = carryOff
      HOVER.carry = true
      GRABBING.on = true
      FIGURE_CURSOR.cursor = CURSOR_HOLD
      if (el?.style) el.style.cursor = CURSOR_HOLD
      document.body.style.cursor = CURSOR_HOLD
      // (named by the pointer: what to do with it, or, coming out of an open drawer's lock, that the drawer's shut first)
      TIP_AIM.obj = null
      R.said = KEY_RUN.now.key === 'ring' ? RING_HELD : RING_COMING
      dropTip(R.said as typeof RING_HELD)
      holdRing()
    }
    function move(ev: PointerEvent) {
      R.drag.x = ev.clientX
      R.drag.y = ev.clientY
      if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) >= HOLD_PX) begin()
    }
    function up() {
      unlisten()
      press = null
      carryOff()
      if (controls && was !== null) controls.enabled = was
      was = null
      if (dragged) eatClick()
      dragged = false
    }
    /** the view's turning kept off for a press that never reached the ring after all: given back as it's let go */
    const lone = () => { if (!press && !dragged && !RING_DRAG.on && controls && was !== null) { controls.enabled = was; was = null } }
    return {
      /** pressed on it: the press noted, the view's turning kept off */
      down(x: number, y: number, target: HTMLElement | null, camera: THREE.Camera) {
        up()
        press = { x, y, t: performance.now(), el: target }
        R.drag.x = x
        R.drag.y = y
        R.drag.camera = camera
        if (controls) { was = controls.enabled; controls.enabled = false }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
        window.addEventListener('blur', up)
      },
      /** held still long enough: taken up */
      hold() { if (press && performance.now() - press.t >= HOLD_MS) begin() },
      up,
      /** the view's turning off before it takes the press (the press is the ring's) */
      stopView() {
        if (!controls || was !== null) return
        was = controls.enabled
        controls.enabled = false
        window.addEventListener('pointerup', lone, { once: true })
      },
      lone,
    }
  }, [R, controls])
  // (posed by the drawers' component each frame, once the drawers have moved; gone while it's held, it's let go)
  useEffect(() => {
    const pose = (dt: number) => poseRing(R, dt)
    STAND.pose = pose
    // (pressed over it: the view's own turning kept from starting (its controls take the press before the room's pointer does))
    const early = (e: PointerEvent) => { if (e.button === 0 && R.hover && canTake() && !edit.current()) hand.stopView() }
    window.addEventListener('pointerdown', early, true)
    return () => {
      window.removeEventListener('pointerdown', early, true)
      hand.up()
      if (STAND.pose === pose) STAND.pose = null
      // (gone while pointed at: no pointer's leaving it now, and it'd be kept out of its copy)
      R.hover = false
    }
  }, [R, hand])
  useFrame(({ camera }, dt) => {
    // (no stand in the room: posed by itself (only its swing to show))
    if (!STAND.mat) poseRing(R, dt)
    hand.hold()
    // (edit mode put on while it's held: let go)
    if (RING_DRAG.on && editing()) hand.up()
    // (held, on its way to the hand: its tag by the pointer, whatever it's carried over)
    if (RING_DRAG.on && KEY_RUN.now.key !== 'hand') TIP_AIM.obj = null
    // (item 1979: the cat's key sent to its lock and the view after it, the pointer where it was: the ring not under it any more, and its name stayed up over the cats)
    if (R.hover && !RING_DRAG.on && FAN.left(camera)) {
      R.hover = FAN.want = false
      said.current = null
      ;(tipOver('', '') as unknown as Tip).onPointerOut({ eventObject: lit.current, nativeEvent: { target: TIP_AIM.canvas } } as unknown as Ev)
    }
    // (pointed at: what's said of it as things now are, put up again only as that changes)
    if (R.hover && !RING_DRAG.on) {
      const w = ringWords()
      if (w !== said.current) { said.current = w; setTip(w) }
    }
  })
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group
      onPointerMove={(e: Ev) => {
        if (RING_DRAG.on) return
        const h = !editing() && first(e)
        if (h) e.stopPropagation()
        FAN.x = e.nativeEvent.clientX; FAN.y = e.nativeEvent.clientY
        FAN.eye.copy(e.camera.position)
        FAN.want = h && !KEY_RUN.step && KEY_RUN.now.key === 'ring'
        if (h !== R.hover) {
          if (R.hover) say(e, false)
          if (h) say(e, true)
          R.hover = h
        }
      }}
      onPointerOut={(e: Ev) => { if (RING_DRAG.on) return; if (R.hover) say(e, false); R.hover = FAN.want = false }}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        if (e.button !== 0 || editing() || !first(e)) return
        e.stopPropagation()
        if (!canTake()) return
        // (item 1979: the cat's key pressed: that one alone)
        if (fanKey() === 'cat' && FAN_HAND.down) { FAN_HAND.down(e.nativeEvent.clientX, e.nativeEvent.clientY, (e.nativeEvent.target as HTMLElement | null) ?? null, hand.lone); return }
        FAN.want = false
        hand.down(e.nativeEvent.clientX, e.nativeEvent.clientY, (e.nativeEvent.target as HTMLElement | null) ?? null, e.camera)
      }}
      onClick={(e: Ev) => {
        if (editing() || !first(e)) return
        e.stopPropagation()
        if (justDragged()) return
        // (item 1979: the cat's key clicked: it goes to its lock by itself)
        if (fanKey() === 'cat') { sendCatKey(e.camera); return }
        const k = KEY_RUN.now.key
        // (in a lock: its drawer shut and locked, the ring back on its hook by itself, and left there (item 1813))
        if (typeof k === 'number') { if (!KEY_RUN.step) hangRing() }
        else if (k === 'ring' && !KEY_RUN.step) {
          R.v += KNOCK_CLICK
          R.settled = false
          keysSound(R.root.getWorldPosition(HEARD), 8, 0.5)
        }
        const w = ringWords()
        said.current = w
        setTip(w)
      }}>
      <primitive object={R.root} />
      {/* (item 1979: its own model after the ring's: the ring as it was till then) */}
      <Suspense fallback={null}><TillKeyFan base={R.base} held={R.held} material={R.steel} editing={editing} /></Suspense>
    </group>
  )
}
useGLTF.preload(URL)
