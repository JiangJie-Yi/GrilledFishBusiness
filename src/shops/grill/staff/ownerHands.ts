// (item 1452) The owner's hands drawn in before his belly through the bar's gates and past what stands by them (game/staff/gateHands has when, and
// where to), in the shop: each gate's doorway as it lies in the world, and what stands beside his way to it, as the crew's kitchen routes know it
// (bar's KITCHEN_ROUTE). For both figures of him: his own (Boss) and the one out on the floor's jobs in his stead (guestbar/ownerWalker).
// (Item 1500) and through the way in's sliding door, out to a cat at it or to light the stone lantern, and in again.
import * as THREE from 'three'
import { BESIDE, feelBeside, gateHandAt, gateLane, slideLane, stepGateHands, swingLeft, type GateHands, type GateLane } from '@/game/staff/gateHands'
import { BAR_BASE_Z, BAR_GATES, BOSS_BED, DOOR_LANE, FIGURES, FIRE_SHIFT, GRILL_COUNTERS, ROAST_OFFSET, GRILL_SCALE, KITCHEN_ROUTE, doorAt, gateOf } from '@/shops/grill/bar'
import { positionOf } from '@/shops/grill/edit'
import { fromBar } from '@/shops/grill/roasting/kitchen'
import { OWNER_WAY } from './ownerWay'
import { GATE_LINES, GATE_TURNS, waitingAt, type GateLine } from '@/game/staff/gateTurn'
import { SQUEEZE, waitBehind } from '@/game/staff/squeezeBy'

/** the doorways, as made in a frame (Roasting's), and when what's beside each was last felt for (ms) */
const DOORS = { frame: null as THREE.Object3D | null, lanes: [] as GateLane[], felt: [] as number[] }
/** where a gate's leaf hangs across its counter's base (roasting/barGate), with however far it's been moved by hand, from the doorway's middle out */
const leafOut = (k: number) => (BAR_BASE_Z[0] + BAR_BASE_Z[1]) / 2 - 0.08 - positionOf(`gate${k}`)[2]
/** (item 1500) the way in's sliding door (bar's doorAt: its frame, the bar's units): how far either side of its leaves' line (DOOR_LANE.line)
 * its frame's posts reach (blender/genkandoor.py's GenkanDoorFrame, 0.338 to 0.43 out; the leaves between) */
const SLIDE_DEEP = 0.07
function lanesIn(f: THREE.Object3D) {
  f.updateWorldMatrix(true, false)
  const world = (v: THREE.Vector3) => f.localToWorld(fromBar(v)).setY(0)
  const gates = BAR_GATES.map((gate, k) => {
    const c = GRILL_COUNTERS[k], mid = gateOf(c, gate).mid.setY(0)
    const m = world(mid), out = world(mid.clone().sub(c.lay)).sub(m), off = world(mid.clone().addScaledVector(c.along, gate.end)).sub(m)
    const o = out.length(), a = off.length()
    return gateLane(m.x, m.z, out.x / o, out.z / o, off.x / a, off.z / a, leafOut(k) * o, gate.leaf * a, gate.out)
  })
  // (item 1500: and the way in's sliding door, its open way's middle, after the gates)
  const cs = GRILL_COUNTERS, m = world(doorAt(cs, DOOR_LANE.x, DOOR_LANE.line))
  const out = world(doorAt(cs, DOOR_LANE.x, DOOR_LANE.line + 1)).sub(m), off = world(doorAt(cs, DOOR_LANE.x + 1, DOOR_LANE.line)).sub(m)
  const o = out.length(), a = off.length()
  return [...gates, slideLane(m.x, m.z, out.x / o, out.z / o, off.x / a, off.z / a, SLIDE_DEEP * o)]
}

/** felt for again as he walks up to a doorway, if it's been this long (ms): a piece may have been moved in the meantime */
const FELT_FOR = 15000
/** as near a doorway's line as this, he's on his way to it */
const BY_LINE = 1.1
/** the room the crew are kept off each piece on the kitchen's floor (guestbar/service's PASS_ROOM, the bar's units), the world's */
const KEPT_OFF = 0.13 * GRILL_SCALE
const AT = new THREE.Vector3()
/** whether a place (the world's) is in something that stands on the kitchen's floor, or within the room the crew are kept off it */
function taken(x: number, z: number) {
  AT.set(x, 0, z)
  // (kitchen's toBar, with nothing made)
  return KITCHEN_ROUTE.inside!(DOORS.frame!.worldToLocal(AT).add(FIRE_SHIFT).sub(ROAST_OFFSET).divideScalar(GRILL_SCALE).setY(0)) > 0
}

/** a frame of it for one of his figures: where he is, his right hand's side (a unit long), both the world's; whether his hands are free; and whether
 * he's on his way somewhere, not on his round by the fire (item 1458: on his own way across the kitchen, by what's beside that), his hands `before`
 * him as it is; `squeeze` (item 1476), stepped aside for one coming by: both drawn in; `steady` (item 1950), his waddle held back */
export function atGates(h: GateHands, x: number, z: number, rx: number, rz: number, free: boolean, dt: number, going = true, before = false, squeeze = false, steady = false) {
  const f = BOSS_BED.frame
  if (f && DOORS.frame !== f) { DOORS.frame = f; DOORS.lanes = lanesIn(f); DOORS.felt = DOORS.lanes.map(() => -Infinity) }
  // (only as he walks there: by then the way he's on has had the kitchen's pieces looked at, all of them in; the bar's gates, not the way in's
  // door after them: what's by that isn't the kitchen's)
  if (f && KITCHEN_ROUTE.inside && (h.vx !== 0 || h.vz !== 0)) for (let k = 0; k < BAR_GATES.length; k++) {
    const lane = DOORS.lanes[k], dx = x - lane.x, dz = z - lane.z, out = dx * lane.outX + dz * lane.outZ
    if (Math.abs(dx * lane.offX + dz * lane.offZ) > BY_LINE || out > lane.reach * 2 || out < -BESIDE.back - BY_LINE) continue
    const now = performance.now()
    if (now - DOORS.felt[k] < FELT_FOR) continue
    DOORS.felt[k] = now
    lane.leaf = leafOut(k) * GRILL_SCALE
    feelBeside(lane, taken, KEPT_OFF)
  }
  stepGateHands(h, DOORS.lanes, x, z, rx, rz, free, dt, going ? OWNER_WAY.hands : null, before, squeeze, steady)
}

/** (item 1493) the bar's first gate's doorway as it lies in the world (its middle; out to the floor through it and along the bar toward its end,
 * each a unit long), as atGates has it, made if it's not yet; null till the shop's frame is up (BOSS_BED.frame) */
/** (item 1493) the first gate's line (game/staff/gateTurn's GATE_LINES[0], the world's) in `par`'s frame (`wsc` the world's metres to its
 * unit), for crossingAhead along a way in that frame (his own ways, the figure's out in his stead); false: no line yet. Nothing made */
export const FIRST_LINE: GateLine[] = [{ x: 0, z: 0, lx: 0, lz: 1, ax: 1, az: 0, half: 0 }]
const AHEAD_W = new THREE.Vector3()
/** (item 1687) how much further short of the first gate's line he's to wait his turn at it than FIRST_GATE.hold (game/staff/squeezeBy's
 * waitBehind): a body behind the nearest of the staff waiting theirs on his side of it (`side`: +1 the kitchen's), ahead of him (he `to` short
 * of it) and in his way (their middle nearer the doorway's middle line than SQUEEZE.clear, across it). Nothing made; the figures looked through
 * only while someone's waiting for it */
export function waitLag(side: number, to: number) {
  const L = GATE_LINES[0], t = GATE_TURNS[0]
  if (!L || !t || !t.waits.size) return 0
  let near = -1
  for (const [id, w] of t.waits) {
    if (w.side !== side || !waitingAt(t, id)) continue
    for (const o of FIGURES.keys()) {
      if (o.userData.staffId !== id || !o.parent || !o.visible) continue
      o.getWorldPosition(AHEAD_W)
      const dx = AHEAD_W.x - L.x, dz = AHEAD_W.z - L.z, theirs = (dx * L.lx + dz * L.lz) * side
      if (theirs > 0 && theirs < to && Math.abs(dx * L.ax + dz * L.az) < SQUEEZE.clear && theirs > near) near = theirs
      break
    }
  }
  return waitBehind(near)
}
/** (item 1811) and the second gate's (the side counter's, GATE_LINES[1]), likewise: secondLineIn's */
export const SECOND_LINE: GateLine[] = [{ x: 0, z: 0, lx: 0, lz: 1, ax: 1, az: 0, half: 0 }]
const LINE_A = new THREE.Vector3(), LINE_B = new THREE.Vector3()
export const firstLineIn = (par: THREE.Object3D, wsc: number) => lineIn(0, FIRST_LINE[0], par, wsc)
export const secondLineIn = (par: THREE.Object3D, wsc: number) => lineIn(1, SECOND_LINE[0], par, wsc)
function lineIn(gate: number, o: GateLine, par: THREE.Object3D, wsc: number) {
  const L = GATE_LINES[gate]
  if (!L) return false
  par.worldToLocal(LINE_A.set(L.x, 0, L.z))
  par.worldToLocal(LINE_B.set(L.x + L.lx, 0, L.z + L.lz)).sub(LINE_A)
  let n = Math.hypot(LINE_B.x, LINE_B.z) || 1
  o.x = LINE_A.x; o.z = LINE_A.z; o.lx = LINE_B.x / n; o.lz = LINE_B.z / n
  par.worldToLocal(LINE_B.set(L.x + L.ax, 0, L.z + L.az)).sub(LINE_A)
  n = Math.hypot(LINE_B.x, LINE_B.z) || 1
  o.ax = LINE_B.x / n; o.az = LINE_B.z / n
  o.half = L.half / wsc
  return true
}

export function firstGateLane(): GateLane | null {
  const f = BOSS_BED.frame
  if (!f) return null
  if (DOORS.frame !== f) { DOORS.frame = f; DOORS.lanes = lanesIn(f); DOORS.felt = DOORS.lanes.map(() => -Infinity) }
  return DOORS.lanes[0] ?? null
}

/** (item 1950) the bar's second gate's doorway (the side counter's, by the drinks' fridges), as firstGateLane has the first's */
export const sideGateLane = (): GateLane | null => (firstGateLane() && BAR_GATES.length > 1 ? DOORS.lanes[1] ?? null : null)

/** (item 1646) the way in's sliding door's doorway as atGates has it (its open way's middle on its leaves' line; out to the street and along its front,
 * each a unit long), made if it's not yet; null till the shop's frame is up (BOSS_BED.frame) */
export function doorLane(): GateLane | null {
  const f = BOSS_BED.frame
  if (!f) return null
  if (DOORS.frame !== f) { DOORS.frame = f; DOORS.lanes = lanesIn(f); DOORS.felt = DOORS.lanes.map(() => -Infinity) }
  return DOORS.lanes[BAR_GATES.length] ?? null
}

const IN = new THREE.Vector3()
/** a hand of his as his walk has it (from where it hangs), drawn in as far as it is by now */
export function drawIn(h: GateHands, right: boolean, hand: THREE.Vector3) {
  const k = right ? h.r : h.l
  if (k > 0) hand.multiplyScalar(swingLeft(k)).add(gateHandAt(h, right, IN))
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __gateLanes: DOORS })
