// (item 1950, the owner's 「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」) What can come between the owner and the camera behind him
// (game/staff/bossCam), as a short list of upright boxes in the room's own frame (its origin the first counter's middle on the dining floor, x
// along that counter, z across it toward the cook, y the world's; world units): the walls from bar's own measures, with their doorways and the
// door's front; and what stands or hangs taller than the counters, measured once as the view's chosen from the editor's own list of the pieces (so
// one moved is where it is now). No ray's cast into the scene: some thirty boxes a look.
//
// The walls go up without end: there's no ceiling to the shop, and over the top of one the camera would be out past it, its back in the picture.

import * as THREE from 'three'
import type { CamBox } from '@/game/staff/bossCam'
import { FLOOR_FAR, GRILL_COUNTERS, GRILL_OFFSET, GRILL_SCALE, STORE, WALL_OUT, WC_ROOM, WC_W, farOf, roomEnd, storeOf, toiletsOf, type Counter } from '@/shops/grill/bar'
import { registryEntries } from '@/shops/grill/edit'

const K = GRILL_SCALE, HIGH = 60, c0 = GRILL_COUNTERS[0]
const AX = c0.along.clone().setY(0).normalize(), AZ = c0.lay.clone().setY(0).normalize()
/** the room's frame in the world: where it begins, its two ways, and how far round it's turned (a heading in it is the world's less this) */
export const CAM_ROOM = { at: c0.at.clone().multiplyScalar(K).add(GRILL_OFFSET), ax: AX, az: AZ, turn: Math.atan2(AZ.x, AZ.z) }
/** a point of the world's in the room's frame */
export function intoRoom(p: THREE.Vector3, out: THREE.Vector3) {
  const x = p.x - CAM_ROOM.at.x, z = p.z - CAM_ROOM.at.z
  return out.set(x * AX.x + z * AX.z, p.y, x * AZ.x + z * AZ.z)
}
/** and one of the room's (`at`) out in the world */
export const outOfRoom = (x: number, y: number, z: number, out: THREE.Vector3) =>
  out.set(CAM_ROOM.at.x + x * AX.x + z * AZ.x, y, CAM_ROOM.at.z + x * AX.z + z * AZ.z)

/** (the thickness given a wall that's drawn thinner, so the camera's stopped short of it whichever side it comes from) */
const THICK = 0.12
/** where the way in is, along the first counter from its end (bar's GENKAN, its door at its far edge), and how deep the eaves over it go out; how
 * high over the floor their underside is (its own units) */
const FRONT = { from: 1.17, door: 1.33, to: 2.15, post: -0.42, out: -0.16, head: 1.64 }

/** the front door as a wall: only while he's inside of it (`doorShut`) */
const DOOR: CamBox = { x0: 0, x1: 0, z0: 0, z1: 0, y0: -HIGH, y1: HIGH }
/** the room's walls (the same each time: bar's measures are) */
export function roomWalls(cs: Counter[] = GRILL_COUNTERS): CamBox[] {
  const out: CamBox[] = [], first = cs[0], floor = GRILL_OFFSET.y, P = new THREE.Vector3()
  /** a box by two of its corners, each `along` a counter and across it (`lay`), up from `up` over the floor (its own units; none: all the way) */
  const box = (c: Counter, a: [number, number], l: [number, number], up?: number) => {
    const xs: number[] = [], zs: number[] = []
    for (const al of a) for (const ly of l) {
      P.copy(c.at).addScaledVector(c.along, al).addScaledVector(c.lay, ly).sub(first.at)
      xs.push(P.dot(AX) * K); zs.push(P.dot(AZ) * K)
    }
    const b: CamBox = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: up === undefined ? -HIGH : floor + up * K, y1: HIGH }
    out.push(b)
    return b
  }
  const end = roomEnd(first)
  // (the long wall behind the first counter's aisle, the staff's door and its stair in it: a wall to the camera, whatever's seen through it)
  box(first, [-first.length / 2 - 2, end + FRONT.door + THICK], [FLOOR_FAR - WALL_OUT, FLOOR_FAR])
  // (the front: the eaves over the way in, the post by it; its door)
  box(first, [end + FRONT.from, end + FRONT.to], [FLOOR_FAR - WALL_OUT, FRONT.out], FRONT.head)
  box(first, [end + FRONT.from + 0.1, end + FRONT.to], [FRONT.post, FRONT.out])
  Object.assign(DOOR, box(first, [end + FRONT.door, end + FRONT.door + THICK], [FLOOR_FAR, FRONT.post]))
  out.pop()
  const c1 = cs[1], wc = toiletsOf(cs), store = storeOf(cs)
  if (c1 && wc && store) {
    const far = farOf(c1), half = WC_W / 2, start = -c1.length / 2 - 0.35
    const wall = (z0: number, z1: number, up?: number) => box(c1, [z0, z1], [far - WALL_OUT, far], up)
    // (the side counter's wall: the stock room's doorway at its start, the drinks fridges' stretch, the men's door, the women's, on to the corner)
    wall(start - 0.1, store.door[0])
    wall(store.door[0], store.door[1], STORE.doorH)
    wall(store.door[1], wc.m.z - half)
    wall(wc.m.z - half, wc.m.z + half, STORE.doorH)
    wall(wc.m.z + half, wc.f.z - half)
    wall(wc.f.z - half, wc.f.z + half, STORE.doorH)
    wall(wc.f.z + half, wc.f.z + half + WC_ROOM.E + THICK)
    // (behind it: the toilets' far wall, their ends and the wall between them; the stock room's)
    const back = (z0: number, z1: number, b0: number, b1: number) => box(c1, [z0, z1], [far - b1, far - b0])
    const m0 = wc.m.z - half - WC_ROOM.E, f1 = wc.f.z + half + WC_ROOM.E, mid = (wc.m.z + wc.f.z) / 2
    back(m0 - THICK, f1 + THICK, WC_ROOM.D, WC_ROOM.D + THICK)
    back(m0 - THICK, m0, 0, WC_ROOM.D)
    back(mid - THICK / 2, mid + THICK / 2, 0, WC_ROOM.D)
    back(f1, f1 + THICK, 0, WC_ROOM.D)
    back(store.room[0] - THICK, store.room[1], store.deep, store.deep + THICK)
    back(store.room[0] - THICK, store.room[0], WALL_OUT, store.deep)
  }
  return out
}

/** pieces not in its way: what fades between the two by itself (scene/render/OccluderFade: the lamps, the noren), pictures and signs flat on the
 * wall, the view markers, what's the building's own (its front, above) */
const NOT = /^(viewcam-|barlamp|sidelamp|art-|sign-|poster-|facade|genkandoor|noren|door|staffdoor|fishlantern|binflood|elecmeter|exitsign|stonelantern|wc2-|store)/
const V = new THREE.Vector3()
/** what stands or hangs in the room taller than he sees over (from his head's height up), each piece as it is now */
export function tallPieces(): CamBox[] {
  const out: CamBox[] = [], floor = GRILL_OFFSET.y, [wall, front] = roomWallsNow()
  for (const [id, e] of registryEntries()) {
    if (NOT.test(id) || !e.corners) continue
    const cs = e.corners()
    if (!cs?.length) continue
    const b: CamBox = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: Infinity, y1: -Infinity, soft: true }
    for (const c of cs) {
      intoRoom(V.set(c[0], c[1], c[2]), V)
      b.x0 = Math.min(b.x0, V.x); b.x1 = Math.max(b.x1, V.x)
      b.y0 = Math.min(b.y0, V.y); b.y1 = Math.max(b.y1, V.y)
      b.z0 = Math.min(b.z0, V.z); b.z1 = Math.max(b.z1, V.z)
    }
    const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2
    // (as tall as he is, wide enough to hide him, not a set of things spread over the room; in the room, not behind its walls nor out at the front)
    if (!(b.y1 > floor + 1.9) || Math.min(w, d) < 0.28 || Math.max(w, d) > 3.2 || x < wall.x1 || x > front.x0 || z < FLOOR_FAR * K) continue
    out.push(b)
  }
  return out
}
/** (its two that say what's inside: the side counter's wall, the front's eaves) */
const roomWallsNow = (() => {
  let got: [CamBox, CamBox] | null = null
  return () => got ??= (() => { const w = roomWalls(); return [w[4] ?? { ...w[0], x1: -HIGH }, w[1]] as [CamBox, CamBox] })()
})()

/** all of it: the walls, and the furniture as it stands now */
export const bossCamBoxes = (): CamBox[] => { const walls = roomWalls(); return [...walls, ...tallPieces(), DOOR] }
/** where the front's door is along the room (the walls worked out) */
export const doorAt = () => DOOR.x0
/** what's in the way of the camera out in the street (game/staff/bossCam's CAM_OUT): the eaves over the way in, and the shop, all of it one block (he's
 * seen in at its open door as he comes out of it: in the block himself, it's not in the way) */
export const streetBoxes = (): CamBox[] => [roomWallsNow()[1], { x0: -HIGH, x1: DOOR.x1, z0: -HIGH, z1: HIGH, y0: -HIGH, y1: HIGH }]
/** the front's door in the way (a wall) while he's inside of it, at `x` along the room; gone out through it, not */
export function doorShut(x: number) {
  const shut = x < DOOR.x0 - 0.1
  DOOR.y1 = shut ? HIGH : -HIGH
  return shut
}
