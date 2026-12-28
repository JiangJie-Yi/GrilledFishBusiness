// (item 2034) The staff's own notes for the cork board by the way in (data/wallFame's `crew`: what's been found, the owner's words, a taster wanted): whoever wrote one puts it up. The first of the servers
// going home by the front door with the shop shut stops by the board, steps over to it, has the note up on it in both hands as he hangs his (guestbar/wallRound: a jump for what's over their arms), looks it
// over and goes on. None of them by there (all living in, gone up by the staff's door; the owner serving alone): it's left to him, with what he has to hang. GuestBar3D has it asked as each walks home:
// `pinsAhead` before their step along, `pinsNote` after it; `pinsSweep` once a frame, for one who's gone half way through it.
import * as THREE from 'three'
import { FAME_BY, type FameId } from '@/data/wallFame'
import { inHand } from '@/game/play/wallFame'
import { newHang, pinBeat, type PinBeat } from '@/game/play/wallHang'
import type { Room } from '@/game/staff/shortArm'
import { keep } from '@/game/system/hotKeep'
import { SHOP } from '@/game/world/shopState'
import { turnEase, type Trip } from '@/shops/grill/staff/commuteWalk'
import { laidSound } from '@/shops/grill/till/tillSounds'
import { carryPieces, hangByHand, hangPiece, wallNow } from '@/ui/kit/wallFameStore'
import { WALL_HANDS } from './wallHands'
import { AT_THE_WALL, hold, hopOf, REST, restOf, standFor } from './wallRound'

/** how often it's looked for (ms); no further off their way than this (the bar's units), over there this quick (a second), this far short of the way's last stretch out by the door; so many frames
 * not walked on and they're gone (their time's up, the day put away, called back in) */
const TRY_MS = 250, FAR = 1.5, OVER_V = 0.85, DOOR_LEFT = 0.35, GONE = 3
type Run = { trip: Trip; o: THREE.Object3D; id: FameId; ids: FameId[]; stand: THREE.Vector3; stop: number; walk: number; t: number; foot: number; hop: number; yaw: number; hung: boolean; missed: number }
const RUN = keep(import.meta.hot, 'crewPins', { now: null as Run | null, tried: -1e9 })
const BEAT: PinBeat = { by: 0, back: false, over: false }, HANG = newHang(), M = new THREE.Matrix4(), AT = new THREE.Vector3(), HANDS: { left: THREE.Vector3; right: THREE.Vector3; room: Room } = { left: AT, right: AT, room: AT_THE_WALL }

/** done with, or they're gone: whatever wasn't up yet is */
function drop() {
  const r = RUN.now
  if (!r) return
  if (r.o.userData.handsAt === HANDS) r.o.userData.handsAt = undefined
  RUN.now = null
  if (!r.hung) hangPiece(r.id)
}
/** once a frame, before any of them's walked on */
export function pinsSweep() {
  if (RUN.now && ++RUN.now.missed > GONE) drop()
}
/** where along their way `at` is nearest, how far that is off it */
function nearestOn(way: readonly THREE.Vector3[], at: THREE.Vector3, o: { d: number; off: number }) {
  let run = 0
  o.off = Infinity
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], len = a.distanceTo(b), l2 = (b.x - a.x) ** 2 + (b.z - a.z) ** 2
    const k = l2 > 0 ? Math.min(1, Math.max(0, ((at.x - a.x) * (b.x - a.x) + (at.z - a.z) * (b.z - a.z)) / l2)) : 0
    const off = Math.hypot(a.x + (b.x - a.x) * k - at.x, a.z + (b.z - a.z) * k - at.z)
    if (off < o.off) { o.off = off; o.d = run + len * k }
    run += len
  }
  return o
}
const NEAR = { d: 0, off: 0 }

/** `o` on their way home (`tr`), before this frame's step along it: no further than by the board, with a note of the staff's to put up */
export function pinsAhead(o: THREE.Object3D, tr: Trip) {
  const now = performance.now(), r = RUN.now
  if (r) {
    if (r.trip !== tr) return
    r.missed = 0
    tr.most = Math.min(tr.most ?? Infinity, r.stop)
    return
  }
  if (tr.dir !== 'out' || tr.stair !== undefined || tr.done || tr.d <= 0 || !o.parent || !SHOP.leaving || now - RUN.tried < TRY_MS) return
  RUN.tried = now
  const id = inHand(wallNow()).find((x) => FAME_BY[x].whose === 'crew')
  if (!id) return
  // (drawn first, not to be seen: there by the next look)
  if (!WALL_HANDS.has(id)) { carryPieces([id]); return }
  let root: THREE.Object3D = o
  while (root.parent) root = root.parent
  const stand = standFor(id, o.parent, root), n = tr.way.length
  if (!stand || n < 3) return
  const { d, off } = nearestOn(tr.way, stand, NEAR)
  if (off > FAR || d < tr.d + 0.02 || d > tr.len - tr.way[n - 1].distanceTo(tr.way[n - 2]) - DOOR_LEFT) return
  RUN.now = { trip: tr, o, id, ids: [id], stand, stop: d, walk: Math.max(0.3, off / OVER_V), t: 0, foot: 0, hop: -1, yaw: Math.atan2(-REST.n.x, -REST.n.z), hung: false, missed: 0 }
  tr.most = Math.min(tr.most ?? Infinity, d)
}

/** and after it: over at the board from where their way has them (`p`, moved there), the note in their hands; which way they face, a frame's turn on from `was` (null: not at it, as their way has them) */
export function pinsNote(o: THREE.Object3D, tr: Trip, p: THREE.Vector3, was: number, dt: number): number | null {
  const r = RUN.now, ud = o.userData
  if (!r || r.trip !== tr || !o.parent || tr.d < r.stop - 1e-3) return null
  r.t += dt
  // (how high they stand there, and have to jump, once they're over at it)
  if (r.hop < 0 && r.t >= r.walk && restOf(r.id, o.parent) && WALL_HANDS.has(r.id)) { r.foot = o.position.y; r.hop = hopOf(r.id, r.foot) }
  const b = pinBeat(r.t, r.walk, Math.max(0, r.hop), BEAT, HANG), dx = r.stand.x - p.x, dz = r.stand.z - p.z
  p.x += dx * b.by; p.z += dz * b.by; p.y += HANG.air
  const at = r.t >= r.walk - 0.15 && !b.back, yaw = turnEase(was, at ? r.yaw : b.back ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz), dt, at ? 9 : undefined)
  if (r.hop >= 0 && !r.hung) {
    // (up from their belly as they come to it, as high as they stand now)
    o.position.set(p.x, r.foot + HANG.air, p.z); o.rotation.y = yaw
    hold(r, o, o.parent, HANG.up, HANG.on, Math.min(1, HANG.up * 5), r.hop - HANG.air)
    if (ud.holdL) { HANDS.left = ud.holdL; HANDS.right = ud.holdR; ud.handsAt = HANDS }
    ud.holdL = ud.holdR = undefined; ud.holding = false
    if (HANG.hung) {
      r.hung = true
      ud.handsAt = undefined
      laidSound(AT.setFromMatrixPosition(WALL_HANDS.get(r.id)?.rest(M) ?? o.matrixWorld))
      hangByHand(r.id)
    }
  }
  if (b.over) drop()
  return yaw
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __crewPins: RUN, __crewHang: HANG })
