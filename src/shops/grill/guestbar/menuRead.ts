// (item 1781, the owner's 「門口外排的客人，會參考菜單。」, a shot of the shop's front at night: the second takeaway customer stood out on the
// earth by the door's bamboo, waiting for the corner by the till, the menu board on its gravel across the steps) The menu board at the door
// read by those waiting out before it (game/guests/menuRead's rules):
// - the takeaway waiting out there (GuestBar3D's visitors, the second place: `outside`), with a while still to wait, turns their head to the
//   board, walks over along the earth past the bed's curb to a place before it (alone, square on to its middle; two, side by side either
//   side of that), and reads it: their finger down its lines, a hand to their chin, a nod at what they fancy (its picture in a little
//   thought bubble over them), their eyes over it a while; they start back as the one before them is called up to the till (a rider before
//   them, as the rider's bag is packed: off with it at once), or as their own bag's packed, back at their place before their turn could
//   come; their turn come while they're over there (one ahead gave up waiting), they go in from there, along the earth to the way in and
//   up it;
// - with only moments to wait, they turn their head to it once;
// - one coming in from the street who's read it as they pass (Roasting rolls it as they arrive, BOARD_READ.seen: what caught their eye,
//   their first dish likelier it) turns their head to it as they come up to the door, the dish in a thought bubble over them.
// Their figure's head turned by GAZE (FolkFigure, `y`: down to the page), their finger by the visitor's own reach (`reach`, `takeAt`); the
// board's page found by its slate's model (guestbar/menuBoard's MenuSlate, its front page the left half of its picture), so it's read
// wherever the board's been moved to in the editor.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { GAZE, SHOP } from '@/game/world/shopState'
import { DOOR_STOPS } from '@/game/world/doorGround'
import { BOARD_MOST, SPOT_LEFT, SPOT_MID, SPOT_RIGHT, boardChoice, boardEye, boardMost, boardPull, boardSpot, boardStay, looksAtBoard,
  readLength, turnLeast, type BoardAsk, type OrderStage } from '@/game/guests/menuRead'
import { DOOR_LANE, FIGURES, SHOP_MENU, TAKEOUT_STAND, doorAt, type Counter, type FrontDish } from '@/shops/grill/bar'
import { PIECE_GROUPS } from '@/shops/grill/editor/Movable'
import { FOLK_HEIGHT, folkSpec } from '@/scene/people/FolkFigure'
import { hash } from '@/scene/people/Person3D'
import { FOLK_FIT } from './decorTex'
import { PEOPLE_SCALE } from './fixedSizes'
import { RAIN_NOW } from './shopFront'
import { onWay } from './walking'

/** where they stand to read it: out on the earth past the bed's curb, on the line their place out there is on (the doorway's frame, z out
 * to the street: DOOR_STOPS' street, 28 cm in from the earth's edge, whole there: game/world/groundEdge's GROUND_FADE.outside), where the
 * board's facing meets that line, or READ_SIDE either side of it for two side by side (a body's breadth apart from the one in the middle:
 * the figures are some 0.33 across); READ_OUT along its facing if it's turned away from the street */
const READ_Z = DOOR_STOPS.street - 0.03, READ_SIDE = 0.36, READ_OUT = 0.5
/** (others out there: FIGURES, everyone drawn) someone within STOP_AHEAD ahead of them and STOP_SIDE of their line stops them on their
 * way till they're by (those coming in from the street up the way in, the stock keeper out to the bins along the front); someone within
 * PASS_NEAR as they stand before the board (PASS_NEAR_WALK as they walk over to it or back: one coming the other way closes on them twice
 * as fast) has them step in toward it, STEP_IN, over STEP_IN_S, to let them by (the stock keeper's lane along the front, guestbar/
 * stocker's LANE_OUT kept 0.12 in from the earth's edge, 1.64, is 0.19 behind where they read: stepped in, 0.24); none within CLEAR_R
 * of the way over to it before they set off */
const STOP_AHEAD = 0.45, STOP_SIDE = 0.3, PASS_NEAR = 0.5, PASS_NEAR_WALK = 1, STEP_IN = 0.05, STEP_IN_S = 0.3, CLEAR_R = 0.4
/** (the doorway's frame) how far out past the building's face (0.45, its plinth to 0.48) one of the staff is out front: none go over to it
 * meanwhile (the stock keeper out to the bins along the front behind those reading it, the owner out to the lanterns), there being no room
 * on the earth between the bed's curb and the street for him to pass them by. Out front: from there out to STAFF_FRONT_Z (the earth, 1.76,
 * and the near side of the street), and along it from STAFF_SIDE past the board's far place to as far past their own place (one at the
 * far end of the street, or in a room of the shop's out at its side, isn't in their way); the stock keeper anywhere along it (out at the
 * bins at the building's corner past the board, he's back along his lane behind them) */
const STAFF_OUT_Z = 0.5, STAFF_FRONT_Z = 2.2, STAFF_SIDE = 0.8
/** (the doorway's frame) the way in's band either side of its line that they cross going over to the board and back (its stepping stones
 * within it): within STOP_GAP short of it they wait while anyone's on it near where they'd cross (CROSS_X across it, CROSS_Z along it: one
 * coming in up it or out down it; not one held at the door, 0.45 to 0.5 in from there, nor the one waiting out to its side, 0.5 across)
 * or any of the staff within CROSS_STAFF of it (they keep to their way, not stepping aside for anyone's: the stock keeper out down it to
 * the bins), and once on it go on across */
const LANE_HALF = 0.3, STOP_GAP = 0.35, CROSS_X = 0.45, CROSS_Z = 0.4, CROSS_STAFF = 1
/** how far along the front from the way in, and between what z, the places before it are for anyone to walk over to it (the doorway's frame) */
const NEAR = { x: 3.2, z: [1.2, 1.7] as const }
/** how fast they amble over and back (of their walk), how quickly they get going and stop (the world's units a second, a second) */
const PACE = 0.9, GO_ACC = 4, STOP_DEC = 3.2
/** a moment's look at it before they set off, a turn on the spot to their way, and to the board once there (s) */
const NOTICE_S = 0.6, TURN_S = 0.4
/** a turn of the head to it, the once (s); how much of the way in from the street they look at it as they come (the doorway's z: from
 * where they come into sight to just in from the door), and when their thought shows (once they're whole: they fade in from the earth's
 * edge, 1.76, over GROUND_FADE.walk, 0.6) */
const GLANCE_S = 1.4, PASS_Z: readonly [number, number] = [0.7, 1.9], PASS_THINK_Z = 1.2, PASS_SIDE = 0.5
/** held at the door this long on the way in (s), one coming in to sit turns their head to it, the once (a short wait: GLANCE_S) */
const HOLD_GLANCE_S = 1
/** a thought bubble's time up (ms) */
const THINK_MS = 2400, PASS_THINK_MS = 2000
/** their finger a little off the slate's face (the world's units), and how quickly it's raised and lowered (s) */
const FINGER_OFF = 0.03, HAND_S = 0.4
/** (their own measure, FolkFigure's body's: its right shoulder (SHOULDER_R) and its arm (ARM), past which a reach has them up on their toes
 * (a reach over the till's counter): their hand out to a line of it only as far as ARM_SHORT of the arm, from where they stand (the board's
 * page some 0.42 out, at their shoulder's height: a few centimetres short of it); a hand to the chin, thinking: before the head's ball (its
 * middle 0.8 up, 0.27 round: HEAD_MID, HEAD_R) under it, as far out as the soup bowl's at the mouth (SOUP_MOUTH), clear of it as the head
 * is bowed to the page */
const SHOULDER = new THREE.Vector3(-0.2, 0.6, 0.08), ARM_SHORT = 0.42 * 0.92, CHIN = new THREE.Vector3(-0.04, 0.6, 0.33)
/** where on its page their eyes and finger go (its own fractions: across, down): the lines start 15% down it and end 86% down (guestbar/
 * menuBoard's paintBoard: 136 and 758 of 882 pixels), the names written from the left of each column */
const PAGE_TOP = 0.2, PAGE_FOOT = 0.78, NAME_X = 0.2
/** the reading's beats (s into it): the eyes to the top of its lines; the finger down them; the hand down; a hand to the chin, thinking;
 * a nod at what they fancy (its thought bubble up); and their eyes over it on to the end */
const BEAT = { trace: 0.5, lower: 3.3, chin: 3.7, nod: 5.0, on: 5.9 } as const

type Gaze = { x: number; z: number; y?: number; until: number; from?: number; nod?: boolean; walk?: boolean }
type Stage = 'notice' | 'turn' | 'to' | 'face' | 'read' | 'back' | 'settle' | 'go'
type Reader = {
  stage: Stage; t: number; spot: number
  /** their way this stage (the bar's frame; reused), how many of its points are used, how far along it they are, and how fast they're going */
  path: [THREE.Vector3, THREE.Vector3, THREE.Vector3]; n: number; d: number; len: number; vel: number
  /** the same points as two and as three (told to those stepping aside for them: onWay keeps the list it's given) */
  way2: THREE.Vector3[]; way3: THREE.Vector3[]
  /** how long this read lasts, and how far into it they are (s) */
  readS: number; readT: number
  /** the dish that caught their eye, and whether its thought's been up */
  eye: FrontDish | null; thought: boolean
  /** their finger's place (the world), how far up it is (0..1), and their look (GAZE's, kept) */
  hand: THREE.Vector3; reach: number; gaze: Gaze
  /** their turn came while they were away: whether their way in is by the way in's line (along the earth and up it), else back by their place */
  byLane: boolean
  /** their facing there, square on to it (GuestBar3D turns them to the door each frame while they wait out there: turned back to it each frame) */
  faceYaw: number
  /** how far they've stepped in toward it to let someone by (0..1) */
  give: number
  /** where they are (the bar's frame): GuestBar3D puts them at their place out there each frame (their time on their way in held there)
   * before this is called, so it's put back from here first */
  at: THREE.Vector3
}
/** (item 1974) what's walked by wayTo and walkOn: a reader's way, or that of one in under the eave out of the rain (guestbar/eaveWait) */
export type Walk = Pick<Reader, 'path' | 'n' | 'd' | 'len' | 'vel' | 'way2' | 'way3'>
export const newWalk = (): Walk => {
  const path: Reader['path'] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  return { path, way2: [path[0], path[1]], way3: [...path], n: 2, d: 0, len: 0, vel: 0 }
}
/** each takeaway's visit: their reads of it, how long since the last ended (s), whether they've turned their head to it, how long they've
 * stood out there (s), and their glance's time left (s) */
type Visit = { reads: number; since: number; glanced: boolean; stood: number; glance: number; gaze: Gaze }
/** one who's read it on their way in from the street: what caught their eye, when (performance.now()), whether they've passed it (their
 * glance done) and had their order placed (Roasting) */
type Seen = { dish: FrontDish; at: number; passed: boolean; ordered: boolean; thought: boolean; gaze: Gaze }
/** a thought bubble up: over whom (their figure's group, in the bar's frame), the dish, from and till when (performance.now()), how high
 * over their feet */
export type Thought = { obj: THREE.Object3D; dish: FrontDish | null; at: number; until: number; h: number }

/** (item 1974) where the way in crosses the line they walk along out there, with no board in the scene to have it from */
export function laneFrom(cs: Counter[]) {
  doorFrame(cs)
  if (!SLATE.ok) doorInto(DOOR_LANE.x, READ_Z, SLATE.lane)
}
export const BOARD_READ = keep(import.meta.hot, 'BOARD_READ', {
  readers: new Map<number, Reader>(),
  visits: new Map<number, Visit>(),
  seen: new Map<number, Seen>(),
  /** those coming in to sit, held a moment on the way in at the door (someone coming out through it, one of the staff in it): how long
   * they've been held there (s), their glance's time left (s), whether they've glanced */
  held: new Map<number, { s: number; glance: number; done: boolean; gaze: Gaze }>(),
  think: new Map<number, Thought>(),
  /** bumped as a thought goes up or comes down (guestbar/boardThought draws them again then) */
  ver: 0,
})

/** (Roasting, as a customer comes in to sit or wait on the bench) whether they read the board on their way in, and what caught their eye */
export function boardLook(id: number, rand: () => number = Math.random) {
  if (BOARD_READ.seen.has(id) || !looksAtBoard(rand())) return
  const dish = boardEye(SHOP_MENU.dishes, rand())
  if (dish) BOARD_READ.seen.set(id, { dish, at: performance.now(), passed: false, ordered: false, thought: false, gaze: { x: 0, z: 0, until: 0 } })
}
/** (Roasting, placing their order) the dish that caught their eye on the board on their way in, if they read it; their order's placed */
export function boardSaw(id: number): FrontDish | null {
  const s = BOARD_READ.seen.get(id)
  if (!s) return null
  s.ordered = true
  if (s.passed) BOARD_READ.seen.delete(id)
  return s.dish
}
/** (Roasting) a seated customer's picks' pull (one sat in or called off the bench, not a takeaway): the dish that caught their eye on the
 * board on their way in, if they read it, drawn more for their first pick (game/guests/menuRead's boardPull; `got` what they've picked so
 * far, `is` whether a thing on the menu is that dish); as ever, if they didn't */
export function boardPicks<T>(id: number, got: readonly unknown[], pull: (t: T) => number, is: (t: T, d: FrontDish) => boolean) {
  const eye = boardSaw(id)
  return eye ? boardPull(pull, (t: T) => is(t, eye), () => got.length === 0) : pull
}

// ---- the board's page, where it is this frame
const SLATE = {
  ok: false, mesh: null as THREE.Mesh | null, geo: null as THREE.BufferGeometry | null, lookedAt: -1e9,
  /** its front page in its model's own frame: a point by its picture's (u, v) is o + du u + dv v; the page's u range (left to right as it's
   * read), its v at its top and at its foot; its normal */
  o: new THREE.Vector3(), du: new THREE.Vector3(), dv: new THREE.Vector3(), u0: 0, u1: 0.5, vTop: 0, vFoot: 1, n: new THREE.Vector3(),
  /** (the world) its page's middle, and the way it faces (flat) */
  mid: new THREE.Vector3(), face: new THREE.Vector3(),
  /** (the bar's frame) the places before it (game/guests/menuRead's SPOT_LEFT, SPOT_RIGHT, SPOT_MID), the way in's line where it meets
   * theirs, and the board's middle */
  spots: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const, lane: new THREE.Vector3(), at: new THREE.Vector3(),
  /** whether those places are out before the shop, along its front by the door (moved in the editor somewhere else, it's only looked at) */
  near: false,
}
const matName = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material[0]?.name : m.material?.name)
function attached(o: THREE.Object3D) {
  let p: THREE.Object3D = o
  while (p.parent) p = p.parent
  return (p as THREE.Scene).isScene === true
}
function findSlate(): THREE.Mesh | null {
  const set = PIECE_GROUPS.get('menuboard')
  if (!set) return null
  let found: THREE.Mesh | null = null
  for (const g of set) {
    g.traverse((o) => { if (!found && (o as THREE.Mesh).isMesh && matName(o as THREE.Mesh) === 'MenuSlate') found = o as THREE.Mesh })
    if (found) break
  }
  return found
}
const MF = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), e1: new THREE.Vector3(), e2: new THREE.Vector3() }
/** its front page's map from its picture to its model, and its normal: its triangles on the front's half of the picture (blender/
 * menuboard.py's SLATE_PAGE: the front board's face 0 to 0.5 across it, the back's 0.5 to 1; their edges both at 0.5, so a triangle's by
 * its middle), the map from the first of them not flat in it, the normal its vertices' (or square to it, the front's way); which end of
 * its v is the page's top found by its model's up (glTF's: the picture's top row at v 0, menuBoard's flipY), not taken on trust */
function mapFront(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position, uv = geo.attributes.uv, nor = geo.attributes.normal, idx = geo.index
  if (!pos || !uv) return false
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, mapped = false
  SLATE.n.set(0, 0, 0)
  const tris = Math.floor((idx ? idx.count : pos.count) / 3)
  for (let t = 0; t < tris; t++) {
    const ia = idx ? idx.getX(3 * t) : 3 * t, ib = idx ? idx.getX(3 * t + 1) : 3 * t + 1, ic = idx ? idx.getX(3 * t + 2) : 3 * t + 2
    const ua = uv.getX(ia), ub = uv.getX(ib), uc = uv.getX(ic)
    if (ua + ub + uc >= 1.5) continue
    const va = uv.getY(ia), vb = uv.getY(ib), vc = uv.getY(ic)
    u0 = Math.min(u0, ua, ub, uc); u1 = Math.max(u1, ua, ub, uc); v0 = Math.min(v0, va, vb, vc); v1 = Math.max(v1, va, vb, vc)
    if (nor) for (const i of [ia, ib, ic]) SLATE.n.x += nor.getX(i), SLATE.n.y += nor.getY(i), SLATE.n.z += nor.getZ(i)
    if (mapped) continue
    const du1 = ub - ua, dv1 = vb - va, du2 = uc - ua, dv2 = vc - va, det = du1 * dv2 - du2 * dv1
    if (Math.abs(det) < 1e-6) continue
    MF.a.fromBufferAttribute(pos, ia); MF.b.fromBufferAttribute(pos, ib); MF.c.fromBufferAttribute(pos, ic)
    MF.e1.subVectors(MF.b, MF.a); MF.e2.subVectors(MF.c, MF.a)
    SLATE.du.copy(MF.e1).multiplyScalar(dv2).addScaledVector(MF.e2, -dv1).divideScalar(det)
    SLATE.dv.copy(MF.e2).multiplyScalar(du1).addScaledVector(MF.e1, -du2).divideScalar(det)
    SLATE.o.copy(MF.a).addScaledVector(SLATE.du, -ua).addScaledVector(SLATE.dv, -va)
    mapped = true
  }
  if (!mapped || !(u1 > u0) || !(v1 > v0)) return false
  // (no normals: square to the page, the way the board's front faces in its own frame (+z))
  if (SLATE.n.lengthSq() < 1e-8) { SLATE.n.crossVectors(SLATE.du, SLATE.dv); if (SLATE.n.z < 0) SLATE.n.negate() }
  SLATE.n.normalize()
  SLATE.u0 = u0; SLATE.u1 = u1
  // (its top: the end of its v higher up in its model)
  const um = (u0 + u1) / 2
  const y0 = SLATE.o.y + SLATE.du.y * um + SLATE.dv.y * v0, y1 = SLATE.o.y + SLATE.du.y * um + SLATE.dv.y * v1
  SLATE.vTop = y0 >= y1 ? v0 : v1; SLATE.vFoot = y0 >= y1 ? v1 : v0
  return true
}
/** a point on its front page (the world), by its own fractions across from the left and down from the top, `off` out from its face */
function pageAt(fx: number, fy: number, out: THREE.Vector3, off = 0) {
  const m = SLATE.mesh!
  const u = SLATE.u0 + fx * (SLATE.u1 - SLATE.u0), v = SLATE.vTop + fy * (SLATE.vFoot - SLATE.vTop)
  out.copy(SLATE.o).addScaledVector(SLATE.du, u).addScaledVector(SLATE.dv, v)
  m.localToWorld(out)
  if (off) out.addScaledVector(PA_N.copy(SLATE.n).transformDirection(m.matrixWorld), off)
  return out
}
const PA_N = new THREE.Vector3()

// ---- the doorway's frame (bar's doorAt), worked out once for the counters as they stand
const DOOR = { cs: null as Counter[] | null, o: new THREE.Vector3(), x: new THREE.Vector3(), z: new THREE.Vector3() }
export function doorFrame(cs: Counter[]) {
  if (DOOR.cs === cs) return
  DOOR.cs = cs
  DOOR.o.copy(doorAt(cs, 0, 0))
  DOOR.x.copy(doorAt(cs, 1, 0)).sub(DOOR.o)
  DOOR.z.copy(doorAt(cs, 0, 1)).sub(DOOR.o)
}
const DF = new THREE.Vector3()
const doorX = (p: THREE.Vector3) => DF.copy(p).sub(DOOR.o).dot(DOOR.x)
const doorZ = (p: THREE.Vector3) => DF.copy(p).sub(DOOR.o).dot(DOOR.z)
export const doorInto = (x: number, z: number, out: THREE.Vector3) => out.copy(DOOR.o).addScaledVector(DOOR.x, x).addScaledVector(DOOR.z, z).setY(0)

const SP = { p: new THREE.Vector3(), f: new THREE.Vector3() }
/** where it is this frame, and the places before it (false: no board in the scene) */
function slateNow(cs: Counter[], bar: THREE.Object3D, now: number) {
  let m = SLATE.mesh
  if (!m || !attached(m)) {
    m = SLATE.mesh = null
    if (now - SLATE.lookedAt < 2000) return (SLATE.ok = false)
    SLATE.lookedAt = now
    m = SLATE.mesh = findSlate()
    if (!m) return (SLATE.ok = false)
  }
  if (SLATE.geo !== m.geometry) {
    if (!mapFront(m.geometry)) { SLATE.mesh = null; return (SLATE.ok = false) }
    SLATE.geo = m.geometry
  }
  m.updateWorldMatrix(true, false)
  pageAt(0.5, 0.5, SLATE.mid)
  SLATE.face.copy(SLATE.n).transformDirection(m.matrixWorld).setY(0)
  if (SLATE.face.lengthSq() < 1e-8) return (SLATE.ok = false)
  SLATE.face.normalize()
  // (in the doorway's frame: its middle, its facing, to where readers stand)
  doorFrame(cs)
  const p = bar.worldToLocal(SP.p.copy(SLATE.mid)), f = bar.worldToLocal(SP.f.copy(SLATE.mid).add(SLATE.face)).sub(p)
  const px = doorX(p), pz = doorZ(p), fx = f.dot(DOOR.x), fz = f.dot(DOOR.z), fl = Math.hypot(fx, fz) || 1
  const nx = fx / fl, nz = fz / fl
  const t = nz > 0.25 ? Math.max(0.2, Math.min(1.2, (READ_Z - pz) / nz)) : READ_OUT
  const cx = px + nx * t, cz = nz > 0.25 ? READ_Z : pz + nz * t
  doorInto(cx - READ_SIDE, cz, SLATE.spots[SPOT_LEFT])
  doorInto(cx + READ_SIDE, cz, SLATE.spots[SPOT_RIGHT])
  doorInto(cx, cz, SLATE.spots[SPOT_MID])
  doorInto(DOOR_LANE.x, cz, SLATE.lane)
  SLATE.at.copy(p).setY(0)
  SLATE.near = cz > NEAR.z[0] && cz < NEAR.z[1] && Math.abs(cx - DOOR_LANE.x) < NEAR.x
  return (SLATE.ok = true)
}

// ---- the takeaway waiting out before the door
/** a takeaway or rider as GuestBar3D has them (only what's read and set here) */
export type BoardWaiter = { id: number; rider: boolean; phase: string; t: number; pos: THREE.Vector3; yaw: number; slot: 0 | 1; outside?: boolean
  cut?: boolean; reach: number; takeAt?: THREE.Vector3; order: { ready: boolean; taken: boolean; handed: boolean; gone: boolean } }
/** the way in from the street as GuestBar3D has it (its doorLead): its points (the street, the door's stop, just in), the place out to
 * the side of it they wait at, how far along the way by it that place and the door's stop are */
export type BoardLead = { pts: THREE.Vector3[]; outside: THREE.Vector3 | null; outD: number; viaWaitD: number }

/** where the order before theirs has got to: the one in the corner by the till (or on their way to it, up at the till), or on their way
 * out past it; none, the corner's free. Whether that one's a rider, in AHEAD_RIDER (game/guests/menuRead's RIDER_LEAST) */
const AHEAD_RIDER = { on: false }
function aheadOf(v: BoardWaiter, all: ReadonlyMap<number, BoardWaiter>): OrderStage | null {
  let out = false
  AHEAD_RIDER.on = false
  for (const x of all.values()) {
    if (x === v) continue
    if (x.phase === 'out') { out = true; continue }
    if (x.slot !== 0) continue
    AHEAD_RIDER.on = x.rider
    if (x.phase === 'toTill' || x.phase === 'atTill') return 'up'
    return x.order.ready || x.order.taken || TAKEOUT_STAND.bags.includes(x.id) ? 'packed' : 'cooking'
  }
  return out ? 'out' : null
}
const mineOf = (v: BoardWaiter): OrderStage => (v.order.ready || v.order.taken || TAKEOUT_STAND.bags.includes(v.id) ? 'packed' : 'cooking')
const visitOf = (id: number) => {
  let w = BOARD_READ.visits.get(id)
  if (!w) BOARD_READ.visits.set(id, (w = { reads: 0, since: 0, glanced: false, stood: 0, glance: 0, gaze: { x: 0, z: 0, until: 0 } }))
  return w
}
const ASK: BoardAsk = { least: 0, there: 0, back: 0, rider: false, angry: false, hurry: false, readers: 0, most: BOARD_MOST, reads: 0, since: 0, glanced: false, stood: 0 }
const TAKEN = [false, false, false], DIST = [0, 0, 0]
/** how high over their feet a thought of theirs goes up (their label's, over their head) */
export const thinkHigh = (id: number) => FOLK_HEIGHT * FOLK_FIT * folkSpec(id).size * PEOPLE_SCALE + 0.08
/** their look at the board's page (`fy` down it), held a moment on (GAZE's, kept in `gz`) */
function lookAt(id: number, gz: Gaze, fx: number, fy: number, now: number, ms = 250) {
  if (!SLATE.mesh) return
  pageAt(fx, fy, LK)
  gz.x = LK.x; gz.z = LK.z; gz.y = LK.y
  gz.until = now + ms
  gz.walk = true
  gz.from = undefined; gz.nod = undefined
  GAZE.set(id, gz)
}
const LK = new THREE.Vector3()
function think(id: number, obj: THREE.Object3D | undefined, dish: FrontDish | null, now: number, ms: number) {
  if (!obj) return
  BOARD_READ.think.set(id, { obj, dish, at: now, until: now + ms, h: thinkHigh(id) })
  BOARD_READ.ver++
}
/** set their way: from where they are to `a` (and on to `b`) */
export function wayTo(r: Walk, from: THREE.Vector3, a: THREE.Vector3, b?: THREE.Vector3) {
  r.path[0].copy(from).setY(0); r.path[1].copy(a).setY(0)
  r.n = 2
  if (b) { r.path[2].copy(b).setY(0); r.n = 3 }
  r.len = r.path[0].distanceTo(r.path[1]) + (b ? r.path[1].distanceTo(r.path[2]) : 0)
  r.d = 0
  r.vel = 0
}
const WK = new THREE.Vector3()
/** a step along their way (eased in and out) at up to `most` (the world's units a second), their place and facing on it; brought to a stop
 * while someone's just ahead of them on it; true once they're at its end */
export function walkOn(r: Walk, v: BoardWaiter, most: number, step: number, o: THREE.Object3D | undefined) {
  const left = r.len - r.d
  let d = r.d, i = 0
  while (i < r.n - 2 && d > r.path[i].distanceTo(r.path[i + 1])) { d -= r.path[i].distanceTo(r.path[i + 1]); i++ }
  const a = r.path[i], b = r.path[i + 1], seg = a.distanceTo(b)
  // (from where they are on it: v.pos is GuestBar3D's place out there this frame, as yet)
  let held = !!o && seg > 1e-4 && othersNear(o, WK.lerpVectors(a, b, Math.min(1, d / seg)), STOP_AHEAD, (b.x - a.x) / seg, (b.z - a.z) / seg) < Infinity
  // (short of the way in's band and on their way across it: held while it's not clear where they'd cross)
  if (!held && o && seg > 1e-4) {
    const x0 = doorX(WK) - DOOR_LANE.x, xb = doorX(b) - DOOR_LANE.x, gap = Math.abs(x0) - LANE_HALF
    if (gap > 0 && gap < STOP_GAP && (x0 * xb < 0 || Math.abs(xb) < LANE_HALF)) held = crossBusy(o)
  }
  r.vel = held ? Math.max(0, r.vel - 2 * STOP_DEC * step) : Math.min(most, r.vel + GO_ACC * step, Math.sqrt(2 * STOP_DEC * Math.max(0, left)) + 0.05)
  r.d = Math.min(r.len, r.d + r.vel * step)
  d = r.d; i = 0
  while (i < r.n - 2 && d > r.path[i].distanceTo(r.path[i + 1])) { d -= r.path[i].distanceTo(r.path[i + 1]); i++ }
  const a2 = r.path[i], b2 = r.path[i + 1], seg2 = a2.distanceTo(b2)
  v.pos.lerpVectors(a2, b2, seg2 > 1e-6 ? Math.min(1, d / seg2) : 1).setY(0)
  if (seg2 > 1e-4) v.yaw = Math.atan2(b2.x - a2.x, b2.z - a2.z)
  // (their way told to those stepping aside for them)
  onWay(o, r.n === 3 ? r.way3 : r.way2, r.d, false, r.len)
  return r.len - r.d < 0.004
}
// ---- others near them (FIGURES: everyone drawn, each figure's own group; their places the frame before's), in the bar's frame
const NQ = { self: null as THREE.Object3D | null, inv: new THREE.Matrix4(), at: new THREE.Vector3(), b: new THREE.Vector3(), r: 0, dx: 0, dz: 0,
  seg: false, best: Infinity }
const NP = new THREE.Vector3()
function nearOne(_role: unknown, x: THREE.Object3D) {
  if (x === NQ.self || !x.visible || !x.parent) return
  NP.setFromMatrixPosition(x.matrixWorld).applyMatrix4(NQ.inv)
  let ox = NP.x - NQ.at.x, oz = NP.z - NQ.at.z
  if (NQ.seg) {
    // (from the way from `at` to `b`: to its nearest point)
    const sx = NQ.b.x - NQ.at.x, sz = NQ.b.z - NQ.at.z, l2 = sx * sx + sz * sz, k = l2 > 1e-8 ? Math.max(0, Math.min(1, (ox * sx + oz * sz) / l2)) : 0
    ox -= sx * k; oz -= sz * k
  }
  const d = Math.hypot(ox, oz)
  if (d >= NQ.r || d >= NQ.best) return
  if (NQ.dx || NQ.dz) { const ahead = ox * NQ.dx + oz * NQ.dz, side = Math.abs(ox * NQ.dz - oz * NQ.dx); if (ahead <= 0.02 || side > STOP_SIDE) return }
  NQ.best = d
}
/** how near the nearest of the others is to `at` (the bar's frame, `self`'s parent's), within `r` (Infinity: nobody); with a way (`dx`,
 * `dz`, flat and whole), only those ahead on it, within STOP_SIDE of its line; with `b`, to the way from `at` to it */
function othersNear(self: THREE.Object3D, at: THREE.Vector3, r: number, dx = 0, dz = 0, b?: THREE.Vector3) {
  const bar = self.parent
  if (!bar) return Infinity
  NQ.self = self; NQ.inv.copy(bar.matrixWorld).invert(); NQ.at.copy(at); NQ.r = r; NQ.dx = dx; NQ.dz = dz; NQ.best = Infinity
  NQ.seg = !!b
  if (b) NQ.b.copy(b)
  FIGURES.forEach(nearOne)
  NQ.self = null
  return NQ.best
}
/** whether anyone's near where they'd cross the way in (SLATE.lane, where it meets the line they read on): see LANE_HALF */
function crossOne(role: string, x: THREE.Object3D) {
  if (NQ.best < Infinity || x === NQ.self || !x.visible || !x.parent) return
  NP.setFromMatrixPosition(x.matrixWorld).applyMatrix4(NQ.inv).sub(NQ.at)
  const ax = NP.x * DOOR.x.x + NP.z * DOOR.x.z, az = NP.x * DOOR.z.x + NP.z * DOOR.z.z
  if (role !== 'other' || x.userData.staffId !== undefined ? Math.hypot(ax, az) < CROSS_STAFF : Math.abs(ax) < CROSS_X && Math.abs(az) < CROSS_Z) NQ.best = 0
}
function crossBusy(self: THREE.Object3D) {
  const bar = self.parent
  if (!bar) return false
  NQ.self = self; NQ.inv.copy(bar.matrixWorld).invert(); NQ.at.copy(SLATE.lane); NQ.best = Infinity
  FIGURES.forEach(crossOne)
  NQ.self = null
  return NQ.best === 0
}
/** whether any of the staff (FIGURES: the kitchen's and the owner's by their role, the rest by their staffId) is out front, past STAFF_OUT_Z */
const SF = { x0: 0, x1: 0 }
function staffOne(role: string, x: THREE.Object3D) {
  if (NQ.best < Infinity || !x.visible || !x.parent || (role === 'other' && x.userData.staffId === undefined)) return
  NP.setFromMatrixPosition(x.matrixWorld).applyMatrix4(NQ.inv)
  const z = doorZ(NP), ax = doorX(NP)
  if (z > STAFF_OUT_Z && z < STAFF_FRONT_Z && (x.userData.role === 'stock' || (ax > SF.x0 && ax < SF.x1))) NQ.best = 0
}
function staffOutFront(self: THREE.Object3D, from: THREE.Vector3) {
  const bar = self.parent
  if (!bar) return false
  const a = doorX(SLATE.spots[SPOT_LEFT]), b = doorX(SLATE.spots[SPOT_RIGHT]), c = doorX(from)
  SF.x0 = Math.min(a, b, c) - STAFF_SIDE; SF.x1 = Math.max(a, b, c) + STAFF_SIDE
  NQ.inv.copy(bar.matrixWorld).invert(); NQ.best = Infinity
  FIGURES.forEach(staffOne)
  return NQ.best === 0
}
/** their step in toward the board to let someone by (`r.give`, eased), added to where they are (toward the front: the doorway's -z) */
function giveWay(r: Reader, v: BoardWaiter, step: number, o: THREE.Object3D | undefined, near = PASS_NEAR) {
  const want = !!o && othersNear(o, v.pos, near) < Infinity
  r.give = want ? Math.min(1, r.give + step / STEP_IN_S) : Math.max(0, r.give - step / STEP_IN_S)
  if (r.give > 0) v.pos.addScaledVector(DOOR.z, -STEP_IN * (r.give * r.give * (3 - 2 * r.give)))
}
/** their hand up toward `up` (0..1) at HAND_S a lift */
const handTo = (r: Reader, up: number, step: number) => { r.reach = up > r.reach ? Math.min(up, r.reach + step / HAND_S) : Math.max(up, r.reach - step / HAND_S) }
/** (item 1974) the rain come on while they're over at it: let go of where they are, which is written into `at` (not over there: left as it is) */
export function leaveBoard(v: BoardWaiter, at: THREE.Vector3) {
  const r = BOARD_READ.readers.get(v.id)
  if (!r) return
  at.copy(r.at)
  letGo(v, r, false)
}
/** let go of them: their hand down, their look let be, counted as read */
function letGo(v: BoardWaiter, r: Reader | undefined, read: boolean) {
  if (r) { r.gaze.until = 0; if (GAZE.get(v.id) === r.gaze) GAZE.delete(v.id) }
  v.reach = 0
  v.takeAt = undefined
  BOARD_READ.readers.delete(v.id)
  if (read) { const w = visitOf(v.id); w.reads++; w.since = 0; w.glanced = true }
}

/**
 * (GuestBar3D, each frame, for a takeaway on the way in by the place out to the side of it (`via`), after their place on it's worked out)
 * Waiting out there: over to the board and back, or a turn of their head to it; their place, facing, hand and look while they're at it
 * (their time on their way in held meanwhile, as it is while they wait out there). Their turn come while they're over there: in from where
 * they are, their time on their way in taken up again at the door's stop (or at their place out there).
 */
export function boardWait(v: BoardWaiter, all: ReadonlyMap<number, BoardWaiter>, lead: BoardLead, sp: number, step: number,
  o: THREE.Object3D | undefined) {
  const r = BOARD_READ.readers.get(v.id), now = performance.now()
  if (!lead.outside || lead.pts.length < 2 || (!r && !SLATE.ok)) { if (r) letGo(v, r, false); return }
  const w = visitOf(v.id)
  w.since += step
  if (!r) {
    if (!v.outside || v.cut) { w.stood = 0; return }
    w.stood += step
    // (a turn of the head to it, the once)
    if (w.glance > 0) {
      w.glance -= step
      lookAt(v.id, w.gaze, 0.5, 0.45, now)
      return
    }
    const least = turnLeast(aheadOf(v, all), mineOf(v), AHEAD_RIDER.on), walk = sp * PACE
    let readers = 0
    TAKEN[0] = TAKEN[1] = TAKEN[2] = false
    for (const x of BOARD_READ.readers.values()) if (x.stage !== 'back' && x.stage !== 'settle' && x.stage !== 'go') { readers++; TAKEN[x.spot] = true }
    for (let i = 0; i < 3; i++) DIST[i] = v.pos.distanceTo(SLATE.spots[i])
    // (the walk to the place they'd take: the middle if nobody's there, else the nearer side; with none free, the nearest, for their glance)
    const most = boardMost(RAIN_NOW.k), at = boardSpot(TAKEN, DIST, most)
    const spot = at >= 0 ? DIST[at] : Math.min(DIST[0], DIST[1], DIST[2])
    ASK.least = least; ASK.there = spot / walk + NOTICE_S + 2 * TURN_S; ASK.back = spot / walk + TURN_S
    ASK.rider = v.rider; ASK.angry = v.order.gone; ASK.hurry = SHOP.hurry || SHOP.closing
    ASK.readers = readers; ASK.most = most
    ASK.reads = w.reads; ASK.since = w.since; ASK.glanced = w.glanced; ASK.stood = w.stood
    const choice = boardChoice(ASK)
    if (choice === 'glance' || (choice === 'read' && !SLATE.near && !w.glanced)) { w.glanced = true; w.glance = GLANCE_S; return }
    if (choice !== 'read' || !SLATE.near || at < 0) return
    // (nobody on the way over just now, nor any of the staff out front: else a moment on)
    if (o && (othersNear(o, v.pos, CLEAR_R, 0, 0, SLATE.spots[at]) < Infinity || staffOutFront(o, v.pos))) return
    const seed = v.id * 7 + w.reads, path: Reader['path'] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
    BOARD_READ.readers.set(v.id, { stage: 'notice', t: 0, spot: at, path, way2: [path[0], path[1]], way3: [...path], n: 2, d: 0, len: 0, vel: 0,
      readS: readLength(hash(seed, 17)), readT: 0, eye: boardEye(SHOP_MENU.dishes, hash(seed, 23)), thought: false, hand: new THREE.Vector3(), reach: 0,
      gaze: { x: 0, z: 0, until: 0 }, byLane: false, faceYaw: 0, give: 0, at: v.pos.clone() })
    return
  }
  // (over there, or on their way: their time on their way in held at their place out there; where they are, not where GuestBar3D has them)
  v.pos.copy(r.at)
  r.t += step
  // (their turn come (the corner by the till free, or let in out of turn): in from where they are, no walk back to their place first; by
  // the way in's line from the board's side of it (along the earth, past the curb's end, and up the way in), else by their place out there)
  if (!v.outside && r.stage !== 'go') {
    r.stage = 'go'; r.t = 0
    r.byLane = doorX(v.pos) < DOOR_LANE.x + 0.1
    if (r.byLane) wayTo(r, v.pos, SLATE.lane, lead.pts[1])
    else wayTo(r, v.pos, lead.outside)
  }
  if (r.stage === 'go') {
    handTo(r, 0, step)
    v.reach = r.reach
    if (r.reach <= 0) v.takeAt = undefined
    v.t = lead.outD / sp
    if (walkOn(r, v, sp, step, o)) {
      v.t = (r.byLane ? lead.viaWaitD : lead.outD) / sp
      letGo(v, r, r.readT > 0)
      return
    }
    r.at.copy(v.pos)
    return
  }
  // (given up waiting, hurried out, or their turn near (the one before them called up to the till, a rider's bag packed, or their own bag
  // packed): back to their place now; and if the board's gone a moment (moved in the editor))
  const reading = r.stage === 'notice' || r.stage === 'turn' || r.stage === 'to' || r.stage === 'face' || r.stage === 'read'
  if (reading) {
    const backS = v.pos.distanceTo(lead.outside) / (sp * PACE) + TURN_S
    const done = r.stage === 'read' && r.readT >= r.readS
    if (done || !SLATE.ok || !boardStay(turnLeast(aheadOf(v, all), mineOf(v), AHEAD_RIDER.on), backS, v.order.gone, SHOP.hurry || SHOP.closing)) {
      // (called back before their nod, their lines read: what caught their eye up over them all the same as they turn to go, their mind
      // made up; not if they've given up waiting)
      if (r.stage === 'read' && !r.thought && r.readT >= BEAT.trace + 1 && SLATE.ok && !v.order.gone) { r.thought = true; think(v.id, o, r.eye, now, THINK_MS) }
      r.stage = 'back'; r.t = 0
      wayTo(r, v.pos, lead.outside)
    }
  }
  v.takeAt = r.hand
  switch (r.stage) {
    case 'notice':
      // (a look at it first, where they stand)
      lookAt(v.id, r.gaze, 0.5, 0.35, now)
      if (r.t >= NOTICE_S) { r.stage = 'turn'; r.t = 0; wayTo(r, v.pos, SLATE.spots[r.spot]) }
      break
    case 'turn':
      // (turned on the spot to their way, their eyes still on it)
      v.yaw = Math.atan2(r.path[1].x - r.path[0].x, r.path[1].z - r.path[0].z)
      lookAt(v.id, r.gaze, 0.5, 0.35, now)
      if (r.t >= TURN_S) { r.stage = 'to'; r.t = 0 }
      break
    case 'to':
      if (walkOn(r, v, sp * PACE, step, o)) { r.stage = 'face'; r.t = 0 }
      giveWay(r, v, step, o, PASS_NEAR_WALK)
      break
    case 'face': {
      // (there, turned square on to it)
      v.pos.copy(r.path[r.n - 1])
      v.yaw = r.faceYaw = Math.atan2(SLATE.at.x - v.pos.x, SLATE.at.z - v.pos.z)
      giveWay(r, v, step, o)
      lookAt(v.id, r.gaze, 0.5, PAGE_TOP, now)
      if (r.t >= TURN_S) { r.stage = 'read'; r.t = 0 }
      break
    }
    case 'read': {
      r.readT += step
      v.pos.copy(r.path[r.n - 1])
      v.yaw = r.faceYaw
      giveWay(r, v, step, o)
      const k = r.readT
      if (k < BEAT.trace) {
        // (the eyes to the top of its lines)
        lookAt(v.id, r.gaze, NAME_X + 0.1, PAGE_TOP, now)
        handTo(r, 0, step)
      } else if (k < BEAT.lower) {
        // (a finger raised to it and down its lines, a moment at each, the eyes with it)
        const u = (k - BEAT.trace) / (BEAT.lower - BEAT.trace), lines = 5, at = Math.min(lines - 1, Math.floor(u * lines)), into = u * lines - at
        const fy = PAGE_TOP + (PAGE_FOOT - PAGE_TOP) * ((at + Math.min(1, Math.max(0, (into - 0.6) / 0.4))) / (lines - 1))
        const fx = NAME_X + 0.04 * Math.sin(at * 2.3 + v.id)
        if (o) armsLength(v.id, o, pageAt(fx, Math.min(PAGE_FOOT, fy), r.hand, FINGER_OFF))
        lookAt(v.id, r.gaze, fx + 0.1, Math.min(PAGE_FOOT, fy), now)
        handTo(r, 1, step)
      } else if (k < BEAT.chin) {
        // (the hand down)
        lookAt(v.id, r.gaze, 0.5, 0.5, now)
        handTo(r, 0, step)
      } else if (k < BEAT.nod) {
        // (a hand to their chin a moment, thinking it over, the eyes on the page's middle)
        if (o) o.localToWorld(r.hand.copy(CHIN).multiplyScalar(bodyScale(v.id)))
        lookAt(v.id, r.gaze, 0.55, 0.42, now)
        handTo(r, 1, step)
      } else if (k < BEAT.on) {
        // (a nod at what caught their eye, its picture up over them)
        handTo(r, 0, step)
        if (!r.thought) {
          r.thought = true
          think(v.id, o, r.eye, now, THINK_MS)
          lookAt(v.id, r.gaze, 0.5, 0.5, now, (BEAT.on - BEAT.nod) * 1000)
          r.gaze.from = now; r.gaze.nod = true
          GAZE.set(v.id, r.gaze)
        }
      } else {
        // (their eyes over it on to the end, a line at a time, now the one column, now the other; their nod let finish first (its time the
        // page's, the reading's the game's: at x2 it ran on past its beat))
        handTo(r, 0, step)
        const beat = Math.floor((k - BEAT.on) / 1.3)
        if (!(r.gaze.nod && r.gaze.until > now)) lookAt(v.id, r.gaze, hash(v.id * 13 + beat, 5) < 0.5 ? 0.3 : 0.72, PAGE_TOP + (PAGE_FOOT - PAGE_TOP) * hash(v.id * 13 + beat, 6), now)
      }
      break
    }
    case 'back':
      // (round to their way on the spot, the hand coming down meanwhile and as they set off, and back to their place)
      handTo(r, 0, step)
      if (r.t < TURN_S && r.len > 0.01) { v.yaw = Math.atan2(r.path[1].x - r.path[0].x, r.path[1].z - r.path[0].z); v.pos.copy(r.path[0]); break }
      if (walkOn(r, v, sp * PACE, step, o)) { r.stage = 'settle'; r.t = 0 }
      giveWay(r, v, step, o, PASS_NEAR_WALK)
      break
    case 'settle':
      // (back at their place, turned to the door again (GuestBar3D's facing there, as they stood before), let be)
      v.pos.copy(lead.outside).setY(0)
      v.yaw = Math.atan2(lead.pts[1].x - v.pos.x, lead.pts[1].z - v.pos.z)
      letGo(v, r, r.readT > 0)
      return
  }
  v.reach = r.reach
  r.at.copy(v.pos)
}
/** their body's measure in their group's (TakeoutVisitor: PEOPLE_SCALE, then the figure's FOLK_FIT and their size) */
const bodyScale = (id: number) => FOLK_FIT * folkSpec(id).size * PEOPLE_SCALE
const AL = new THREE.Vector3(), AS = new THREE.Vector3()
/** a place for their hand (the world) drawn in to as far as their arm goes from their right shoulder (ARM_SHORT), in their group's frame */
function armsLength(id: number, o: THREE.Object3D, at: THREE.Vector3) {
  const k = bodyScale(id)
  o.worldToLocal(AL.copy(at))
  AS.copy(SHOULDER).multiplyScalar(k)
  const d = AL.distanceTo(AS), most = ARM_SHORT * k
  if (d > most) AL.sub(AS).multiplyScalar(most / d).add(AS)
  return o.localToWorld(at.copy(AL))
}

// (dev, for the probes: who's reading it and where, the places before it)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __boardRead: { BOARD_READ, SLATE } })

/** whether one's on their way over to it or back from it just now, walking (their figure walks, not stood) */
export function boardWalks(id: number) {
  const r = BOARD_READ.readers.get(id)
  return !!r && ((r.stage === 'to' || r.stage === 'back' || r.stage === 'go') && r.vel > 0.02)
}

// ---- those coming in from the street who read it as they pass, the thoughts up, what's gone
type Entering = { id: number; phase: string; from?: unknown; stood?: boolean }
/** one of those shown by their id (a loop: no function made for it each frame) */
function shownAt(shown: readonly Entering[], id: number) {
  for (const c of shown) if (c.id === id) return c
  return undefined
}
/**
 * (GuestBar3D, once a frame, before the takeaways') Where the board is; those coming in from the street who've read it, their heads turned
 * to it as they come up to the door and their thought over them; the thoughts come down at their time; those gone let go of
 */
export function boardFrame(cs: Counter[] | null, bar: THREE.Object3D | null, shown: readonly Entering[], groups: ReadonlyMap<number, THREE.Object3D>,
  sitters: ReadonlyMap<number, { id: number; phase: string }>, sitterObjs: ReadonlyMap<number, THREE.Object3D>, visitors: ReadonlyMap<number, unknown>,
  step: number) {
  const now = performance.now()
  if (cs && bar) slateNow(cs, bar, now)
  else SLATE.ok = false
  // (the thoughts at their time, or over one who's gone)
  for (const [id, th] of BOARD_READ.think) if (now >= th.until || !attached(th.obj)) { BOARD_READ.think.delete(id); BOARD_READ.ver++ }
  // (the takeaways gone (the shop shut on them): their look let be)
  for (const [id, r] of BOARD_READ.readers) if (!visitors.has(id)) { if (GAZE.get(id) === r.gaze) GAZE.delete(id); BOARD_READ.readers.delete(id) }
  for (const id of BOARD_READ.visits.keys()) if (!visitors.has(id)) BOARD_READ.visits.delete(id)
  // (those coming in to sit held a moment at the door on their way in: a turn of the head to it, the once)
  for (const [id, h] of BOARD_READ.held) if (h.glance <= 0 && shownAt(shown, id)?.phase !== 'enter') BOARD_READ.held.delete(id)
  if (SLATE.ok) for (const c of shown) {
    if (c.phase !== 'enter' || c.from) continue
    let h = BOARD_READ.held.get(c.id)
    if (c.stood) {
      const g = groups.get(c.id)
      if (!g) continue
      const x = doorX(g.position), z = doorZ(g.position)
      if (Math.abs(x - DOOR_LANE.x) > PASS_SIDE || z < PASS_Z[0] || z > PASS_Z[1]) continue
      if (!h) BOARD_READ.held.set(c.id, (h = { s: 0, glance: 0, done: false, gaze: { x: 0, z: 0, until: 0 } }))
      h.s += step
      if (!h.done && h.s >= HOLD_GLANCE_S) { h.done = true; h.glance = GLANCE_S }
    }
    if (h && h.glance > 0) { h.glance -= step; lookAt(c.id, h.gaze, 0.5, 0.45, now) }
  }
  // (those coming in who read it: their heads to it on the way in from the street up to the door, their thought as they come into sight)
  for (const [id, s] of BOARD_READ.seen) {
    // (their order's long placed and they're long past it, or they never came: let go of)
    if ((s.passed && s.ordered) || now - s.at > 600000) { BOARD_READ.seen.delete(id); continue }
    if (s.passed || !SLATE.ok || !cs || !bar) continue
    const c = shownAt(shown, id)
    const coming = c ? c.phase === 'enter' && !c.from : sitters.get(id)?.phase === 'in'
    const g = c ? groups.get(id) : sitterObjs.get(id)
    if (!g || (!coming && now - s.at > 3000)) { if (g || now - s.at > 20000) s.passed = true; continue }
    if (!coming) continue
    const x = doorX(g.position), z = doorZ(g.position)
    if (Math.abs(x - DOOR_LANE.x) > PASS_SIDE || z > PASS_Z[1]) continue
    if (z < PASS_Z[0]) { s.passed = true; if (s.ordered) BOARD_READ.seen.delete(id); continue }
    lookAt(id, s.gaze, 0.5, 0.4, now)
    if (!s.thought && z < PASS_THINK_Z) { s.thought = true; think(id, g, s.dish, now, PASS_THINK_MS) }
  }
}
