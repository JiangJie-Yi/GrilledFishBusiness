import { useEffect, useRef } from 'react'
import { BOSS_BED, STOOL_STEPPERS, STOOL_WAITS, GUESTS_AFOOT } from '@/shops/grill/bar'
import { useThree } from '@react-three/fiber'
import { keepOut, nearTable, type HearthRole } from '@/game/kitchen/hearthGuard'
import * as THREE from 'three'
import { FIGURES, CARRIED, ALONG, LAY } from '@/shops/grill/bar'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { crewGather, crewGatherDrawn } from '@/shops/grill/staff/crewGather'
import { dozeVisits, dozeVisitsDrawn } from '@/shops/grill/staff/dozeVisit'
import { GATE_LINES } from '@/game/staff/gateTurn'
import { SQUEEZE, nearFirstGate, nookFor, squeezeOf } from '@/game/staff/squeezeBy'
import { BUMP_OVER, roundBy, roundFit, sideOf } from '@/game/staff/passRound'
import { PASS_ASKS } from '@/shops/grill/guestbar/passSqueeze'
import { HEARTH_ZONES } from './kitchen'
import { hookStep } from '@/scene/kit/sceneHook'

const GUARD_AT = new THREE.Vector3(), GUARD_LOCAL = new THREE.Vector3(), GUARD_INV = new THREE.Matrix4(), GUARD_SHIFT = new THREE.Vector3(), GUARD_HELD = new THREE.Vector3()
/** (the shop's floor map's squares asked from a spare: item 659) */
export const WALK_IJ = new THREE.Vector3()
/**
 * (item 659, the Tester window's: on his way home from where he's been put down, the owner went right through the server stood at their post
 * inside the gate by the till, 7 runs in 9, and a cook at his station: the ways there too narrow to go round them) Those standing in his way
 * stand aside for him, as in a real kitchen: one standing still (a quarter of a second, not moving on their own) on clear floor (not sat at
 * a counter) nearer his way (BOSS_BED.wayW) than AWAY_CLEAR, up to AWAY_AHEAD along it ahead of him, steps off it to the nearest place a body
 * turned sideways stands clear (AWAY_HALF each way, on the shop's floor map) AWAY_OFF from it, their own side first, at a quick step (the
 * place found once), and back once he's AWAY_PAST them along it. Only as they're drawn, as the table's guard puts them out of it (their own
 * place as it was): just before it, each frame he's walking home, and while any of them is still to step back. The world's measure; all from
 * spares but the nook's search (once a step)
 * (item 1393: and one of the floor's staff stood at their post inside the gate with nothing in hand (userData.standby) for the others on their way
 * in to work or home: the gate by the till's one body wide, and everyone to and from the kitchen went through whoever stood there)
 */
const AWAY_CLEAR = 0.5, AWAY_OFF = 0.45, AWAY_HALF = 0.14, AWAY_AHEAD = 2.4, AWAY_PAST = 0.35, AWAY_SPEED = 2.2, AWAY_STILL = 0.25, AWAY_REACH = 1.2
type Away = { off: THREE.Vector3; offL: THREE.Vector3; drawn: THREE.Vector3; last: THREE.Vector3; still: number; to: THREE.Vector3 | null; at: number
  /** (in development: how far they went on their own this frame, and how far the step aside moved them) */
  own?: number; aside?: number
  /** (item 1687) by the first gate: how much they're squeezing past him (game/staff/squeezeBy's squeezeOf), and when (ms) a place to step to was
   * last looked for there and none found */
  sq?: number; looked?: number }
/** (item 1687) how much the owner's holding himself in this frame for those he's going by stood aside by the first gate (squeezeBy's squeezeOf:
 * as much as they squeeze past him; staff/Boss's, a frame after: his hands in, his waddle held); off: as before (dev: `__squeezeBy.on = false`) */
export const GATE_SQUEEZE = { k: 0, on: true }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __squeezeBy: GATE_SQUEEZE })
const SQ_FWD = new THREE.Vector3(), SQ_STEP = new THREE.Vector3()
/** whether a point (the world's) is by the first gate (squeezeBy's nearFirstGate, in the frame of its line, GATE_LINES[0]) */
function byFirstGate(w: THREE.Vector3) {
  const L = GATE_LINES[0]
  if (!L) return false
  const dx = w.x - L.x, dz = w.z - L.z
  return nearFirstGate(dx * L.lx + dz * L.lz, dx * L.ax + dz * L.az)
}
/** (item 1687) whether one could step from `from` to `to` (the world's) along the floor: nothing on the shop's floor map in the way of a body
 * turned sideways (AWAY_HALF) every 10 cm of it, the kitchen's dais' edge among it */
function openTo(from: THREE.Vector3, to: THREE.Vector3, round: (w: THREE.Vector3, r: number) => boolean) {
  const d = Math.hypot(to.x - from.x, to.z - from.z), n = Math.ceil(d / 0.1)
  for (let i = 1; i < n; i++) if (!round(SQ_STEP.set(from.x + (to.x - from.x) * (i / n), from.y, from.z + (to.z - from.z) * (i / n)), AWAY_HALF)) return false
  return true
}
/** (item 1687) one stood by the first gate squeezing past him `k` (0: as they were) as he goes by (at `bx`, `bz`, the world's, facing as `boss`
 * does): asked of the shop's squeezing past (guestbar/passSqueeze's PASS_ASKS: he's not one it finds going by, nor stood aside), turned side on
 * to him, their head to him, the breath in and the belly back, a tray up, as two going by each other anywhere (item 1691: never sized) */
function askPass(o: THREE.Object3D, k: number, boss: THREE.Object3D | null, bx = 0, bz = 0) {
  if (!(k > 1e-3) || !boss) { PASS_ASKS.delete(o); return }
  boss.getWorldDirection(SQ_FWD)
  const fl = Math.hypot(SQ_FWD.x, SQ_FWD.z) || 1
  let ask = PASS_ASKS.get(o)
  if (!ask) PASS_ASKS.set(o, (ask = { k: 0, x: 0, z: 0, ux: 0, uz: 1, at: 0 }))
  ask.k = k; ask.x = bx; ask.z = bz; ask.ux = SQ_FWD.x / fl; ask.uz = SQ_FWD.z / fl; ask.at = performance.now()
}
/** (item 1687) the nook's search by the first gate (squeezeBy's nookFor): his way and from how far along it, whose (the table's guard's role),
 * the floor map's round check; where it's found */
const NOOK_GO = { way: [] as THREE.Vector3[], from: 0, role: 'other' as HearthRole, round: null as ((w: THREE.Vector3, r: number) => boolean) | null }
const NOOK_AT = { x: 0, z: 0 }
const nookOff = (x: number, z: number) => alongWay(NOOK_GO.way, x, z, NOOK_GO.from)
/** room there for them drawn in (SQUEEZE.room), the way there from where they stand (AWAY_W) open, and not where the table's guard keeps them out */
function nookFits(x: number, z: number) {
  const round = NOOK_GO.round
  if (!round) return false
  AWAY_TRY.set(x, AWAY_W.y, z)
  return !guardedAt(AWAY_TRY, NOOK_GO.role) && round(AWAY_TRY, SQUEEZE.room) && openTo(AWAY_W, AWAY_TRY, round)
}
const AWAYS = new Map<THREE.Object3D, Away>()
/** (item 1393) one on a way that others stand aside off: how far along it they are, and how far past one they are before that one steps back: the owner;
 * one of the staff, as broad as whoever they're going by */
type Goer = { way: THREE.Vector3[]; at: number; past: number }
const BOSS_GOER: Goer = { way: [], at: 0, past: AWAY_PAST }, TRIP_PAST = 0.6
/** whose way one stands in (or has stepped off and isn't back on yet), where on it, how far off it their own place is */
const IN_WAY = { go: null as Goer | null, at: 0, off: Infinity }
/** the staff on their way in or out just now, with a way to be stood aside off (a list kept, filled anew each frame) */
const TRIP_GOERS: Goer[] = []
const TRIPPING = { n: 0 }
const tripGoer = (c: { trip?: boolean; way?: THREE.Vector3[]; at?: number }) => {
  if (!c.trip || !c.way || c.way.length < 2) return
  const g = TRIP_GOERS[TRIPPING.n] ?? (TRIP_GOERS[TRIPPING.n] = { way: c.way, at: 0, past: TRIP_PAST })
  g.way = c.way; g.at = c.at ?? 0
  TRIPPING.n++
}
/** whose way one at AWAY_W's in: the owner's if he's on his (`boss`), else (`free`) the nearest of the staff's still to come by them */
function inWhose(boss: boolean, free: boolean) {
  IN_WAY.go = null; IN_WAY.at = 0; IN_WAY.off = Infinity
  if (boss) {
    // (item 1687: from as far behind him as any stood aside for him by the first gate step back, a body (squeezeBy's SQUEEZE.behind); the
    // same for the rest, AWAY_PAST behind him: nearer him than that's ahead of it)
    const [at, off] = alongWay(BOSS_GOER.way, AWAY_W.x, AWAY_W.z, Math.max(0, BOSS_GOER.at - SQUEEZE.behind))
    IN_WAY.go = BOSS_GOER; IN_WAY.at = at; IN_WAY.off = off
    if (!free || (off < AWAY_CLEAR + 0.2 && at - BOSS_GOER.at > -AWAY_PAST)) return
  }
  let best = Infinity
  if (free) for (let i = 0; i < TRIPPING.n; i++) {
    const g = TRIP_GOERS[i], [at, off] = alongWay(g.way, AWAY_W.x, AWAY_W.z, Math.max(0, g.at - g.past)), ahead = at - g.at
    if (off < AWAY_CLEAR + 0.2 && ahead > -g.past && ahead < AWAY_AHEAD + 0.6 && ahead < best) { best = ahead; IN_WAY.go = g; IN_WAY.at = at; IN_WAY.off = off }
  }
}
/** (item 659 b, c; dev: `__awayFix.b` / `.c = false` as before) b: one who stops just before him steps aside sooner, the nearer he is
 * (AWAY_STILL far off, down to AWAY_QUICK at his heels: he walks home at a jog, and in a quarter second was on them); c: one who sets off on
 * their own while stood aside is let back onto their own way as they go (they carried the step aside off with them, 0.4 m off their way,
 * till he was by) */
const AWAY_FIX = { b: true, c: true }
const AWAY_QUICK = 0.05, AWAY_JOG = 4
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __aways: AWAYS, __awayFix: AWAY_FIX })
/** whether one's stepping aside for him just now, or back from it (item 659 d: their step's no walk of theirs to make way for) */
export function steppingAside(o: THREE.Object3D) {
  const a = AWAYS.get(o)
  return !!a && (!!a.to || a.off.lengthSq() > 1e-4)
}
const AWAY_BOSS = new THREE.Vector3(), AWAY_W = new THREE.Vector3(), AWAY_TO = new THREE.Vector3(), AWAY_TRY = new THREE.Vector3(), AWAY_WANT = new THREE.Vector3()
const AWAY_CLOCK = { at: 0 }
/** where a point is along a way (its length from the start to the nearest point of it) and how far off it, from `from` along it on */
function alongWay(way: THREE.Vector3[], x: number, z: number, from = 0): [number, number] {
  let run = 0, best = Infinity, at = 0
  for (let k = 1; k < way.length; k++) {
    const a = way[k - 1], b = way[k], ex = b.x - a.x, ez = b.z - a.z, L = Math.hypot(ex, ez)
    if (run + L >= from && L > 1e-6) {
      const t = Math.max((from - run) / L, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / (L * L)), 0)
      const d = Math.hypot(a.x + ex * t - x, a.z + ez * t - z)
      if (d < best) { best = d; at = run + t * L }
    }
    run += L
  }
  return [at, best]
}
/** whether a point (the world's) is where the table's guard would put one of `role` out of (GUARD_INV the table's frame's, this frame's) */
function guardedAt(w: THREE.Vector3, role: HearthRole) {
  GUARD_LOCAL.copy(w).applyMatrix4(GUARD_INV)
  const al = GUARD_LOCAL.dot(ALONG), la = GUARD_LOCAL.dot(LAY)
  if (!nearTable(al, la, HEARTH_ZONES)) return false
  const [a2, l2] = keepOut(al, la, role, HEARTH_ZONES)
  return a2 !== al || l2 !== la
}
/** the frame's stepping aside (HearthGuard's, just before its guard); `boss` his mover */
function standAside(boss: THREE.Object3D | null) {
  const now = performance.now(), dt = Math.min(0.1, Math.max(0, (now - AWAY_CLOCK.at) / 1000))
  AWAY_CLOCK.at = now
  // (item 1696: not while he's stood still out on the floor at the end of it (before the shrine, by the till): he's not coming, and one stepped
  // aside for him there was stood 0.65 from him, inside him; those going by him then go round him (passRound), one stood by him steps back)
  const his = BOSS_BED.passing && !!boss && !!boss.parent && BOSS_BED.wayW.length > 1 && !(ROUND_BOSS.here && ROUND_BOSS.still >= ROUND_STILL)
  TRIPPING.n = 0
  GATE_SQUEEZE.k = 0
  if (COMMUTERS.size) COMMUTERS.forEach(tripGoer)
  if (!his && !TRIPPING.n && !AWAYS.size) return
  // (one gone (a customer out of the door, a cook home: taken out of FIGURES as they went, so never looked at below) let go of, not kept,
  // and all of them with them, for the rest of the night (the Optimization window's))
  if (AWAYS.size) AWAYS.forEach((_a, o) => { if (!o.parent || !FIGURES.has(o)) letGo(o) })
  if (his && boss) { BOSS_GOER.way = BOSS_BED.wayW; boss.getWorldPosition(AWAY_BOSS); BOSS_GOER.at = alongWay(BOSS_GOER.way, AWAY_BOSS.x, AWAY_BOSS.z)[0] }
  const clear = BOSS_BED.clear
  FIGURES.forEach((role, o) => {
    // (item 1613: nor one over waking a colleague asleep at their post (staff/dozeVisit): they're put along their own way meanwhile)
    if (o === boss || o.name === 'BossFollow' || o.userData.dozeVisit) return
    let a = AWAYS.get(o)
    if (!o.parent || !o.visible) { if (a) letGo(o); return }
    // (where they'd be: as their own frame put them this frame, or, not put again since (stood, nothing moving them), as they were before
    // the step aside)
    if (a && o.position.distanceToSquared(a.drawn) < 1e-12) o.position.sub(a.offL)
    const free = TRIPPING.n > 0 && !!o.userData.standby
    if (!a && !his && !free) return
    o.getWorldPosition(AWAY_W)
    // (where they are along his way, and how far off it: from just behind him on)
    inWhose(his, free)
    const go = IN_WAY.go, on = !!go, at = IN_WAY.at, off = IN_WAY.off, goAt = go ? go.at : 0
    // (item 1687: one of the staff by the first gate, for him, in his way as far off it as he and they'd touch (squeezeBy's SQUEEZE.clear), and
    // stood aside till he's a body past them, not AWAY_PAST: he's as long front to back as they are, and they'd step back into his back. Not the
    // customers: one sat by it is drawn as they sit)
    const gate = GATE_SQUEEZE.on && go === BOSS_GOER && o.userData.staffId != null && byFirstGate(AWAY_W), wide = gate ? SQUEEZE.clear : AWAY_CLEAR
    const past = go ? (gate ? Math.max(go.past, SQUEEZE.behind) : go.past) : AWAY_PAST
    const ahead = at - goAt
    if (!a) {
      if (!on || off > wide + 0.2 || ahead < 0 || ahead > AWAY_AHEAD + 0.6) return
      a = { off: new THREE.Vector3(), offL: new THREE.Vector3(), drawn: new THREE.Vector3(), last: AWAY_W.clone(), still: 0, to: null, at }
      AWAYS.set(o, a)
      // (for those going by to see where they'll be stood: staff/goBy)
      o.userData.aside = a
    }
    // (standing still: not moved on their own since the frame before)
    const own = Math.hypot(AWAY_W.x - a.last.x, AWAY_W.z - a.last.z)
    a.still = own < 0.004 ? a.still + dt : 0
    a.last.copy(AWAY_W)
    if (import.meta.env.DEV) a.own = own
    AWAY_WANT.set(0, 0, 0)
    const inWay = on && off < wide + (a.to ? 0.15 : 0) && ahead > -past && ahead < AWAY_AHEAD
    // (set off on their own again: back onto their own way as they go, not drawn off it all the way)
    if (AWAY_FIX.c && a.to && a.still === 0 && own > 0.004) a.to = null
    // (how long they've to stand before they step aside: less the nearer he is, as long as he takes to come up to them)
    const still = AWAY_FIX.b ? Math.min(AWAY_STILL, Math.max(AWAY_QUICK, (ahead - AWAY_CLEAR) / AWAY_JOG)) : AWAY_STILL
    if (go && inWay && !a.to && a.still >= still && (!clear || clear(AWAY_W, AWAY_HALF))) {
      let best: THREE.Vector3 | null = null, bestCost = Infinity
      // (item 1687: by the first gate, a body clear of his way if there's anywhere for it, else as far off it as there's floor for them (squeezeBy's
      // nookCost), out to SQUEEZE.reach, room all round it for them drawn in (SQUEEZE.room) and nothing between: 12-13, a server waiting
      // outside it to come in stepped 0.58 off his way out (the nearest place 0.45 off it), his belly and hands 0.30 to 0.38 into them; rings
      // of 5 cm (of 10, the furthest off his way there was 0.74, not 0.785: tests/bdd/squeeze-by). Looked for again a fifth of a second after
      // none's found, not every frame)
      const round = BOSS_BED.round
      if (gate && round && !(a.looked && now - a.looked < 200)) {
        // (further off it than they stand, by a hand at least: one stood clear of the old AWAY_CLEAR not moved nearer it)
        NOOK_GO.way = go.way; NOOK_GO.from = Math.max(0, goAt - past); NOOK_GO.role = role; NOOK_GO.round = round
        if (nookFor(AWAY_W.x, AWAY_W.z, at, Math.max(AWAY_OFF, off + 0.05), nookOff, nookFits, NOOK_AT)) best = new THREE.Vector3(NOOK_AT.x, AWAY_W.y, NOOK_AT.z)
        else a.looked = now
      }
      // (the nook: the nearest place round them, rings of 10 cm out to AWAY_REACH, sixteen ways each (back toward him only if nearer by a
      // hand), AWAY_OFF off his way ahead and clear for a body turned sideways; item 1687: by the first gate, where there's no room as above,
      // and only for one nearer his way than AWAY_CLEAR, as before)
      if (!best && off < AWAY_CLEAR) for (let r = 0.1; r <= AWAY_REACH + 1e-6 && !best; r += 0.1) for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2
        AWAY_TRY.set(AWAY_W.x + Math.cos(ang) * r, AWAY_W.y, AWAY_W.z + Math.sin(ang) * r)
        const [tAt, tOff] = alongWay(go.way, AWAY_TRY.x, AWAY_TRY.z, Math.max(0, goAt - past))
        if (tOff < AWAY_OFF || guardedAt(AWAY_TRY, role)) continue
        if (clear && !clear(AWAY_TRY, AWAY_HALF)) continue
        const cost = r + (tAt < at ? 0.1 : 0)
        if (cost < bestCost) { bestCost = cost; best = AWAY_TRY.clone() }
      }
      if (best) { a.to = best.sub(AWAY_W); a.at = at }
    }
    if (a.to && on && ahead > -past) AWAY_WANT.copy(a.to)
    else if (!on || ahead <= -past) a.to = null
    // (a quick step to it, eased at its end)
    AWAY_TO.subVectors(AWAY_WANT, a.off)
    const d = AWAY_TO.length(), most = AWAY_SPEED * dt
    const moved = d > 1e-5 ? Math.min(most, d * Math.min(1, dt * 12)) : 0
    if (moved) a.off.addScaledVector(AWAY_TO, moved / d)
    if (import.meta.env.DEV) a.aside = moved
    if (!on && a.off.lengthSq() < 1e-6) { letGo(o); return }
    // (drawn there: into their own parent's frame; and what they've in hand, as far (bar's CARRIED))
    AWAY_TRY.copy(AWAY_W).add(a.off)
    o.parent.worldToLocal(AWAY_TRY)
    a.offL.subVectors(AWAY_TRY, o.position)
    o.position.copy(AWAY_TRY)
    o.updateMatrixWorld(true)
    const held = CARRIED.get(o)
    if (held && a.off.lengthSq() > 1e-10) for (const c of held) {
      if (!c.parent || !c.visible) continue
      c.getWorldPosition(GUARD_HELD).add(a.off)
      c.parent.worldToLocal(GUARD_HELD)
      c.position.copy(GUARD_HELD)
      c.updateMatrixWorld(true)
    }
    // (item 1687: by the first gate, they squeeze past him as he goes by them closer than a body between their middles and his way, and he holds
    // himself in as much (squeezeBy's squeezeOf): the owner's 「如果過窄人物就會縮腹彼此讓道」, as poses (item 1691), neither sized)
    if (go && gate && his && boss) {
      const px = AWAY_W.x + a.off.x, pz = AWAY_W.z + a.off.z
      const k = squeezeOf(alongWay(go.way, px, pz, Math.max(0, goAt - past))[1], Math.hypot(px - AWAY_BOSS.x, pz - AWAY_BOSS.z))
      if (k > GATE_SQUEEZE.k) GATE_SQUEEZE.k = k
      a.sq = k
      askPass(o, k, boss, AWAY_BOSS.x, AWAY_BOSS.z)
    } else if (a.sq) { a.sq = 0; askPass(o, 0, null) }
  })
}
/** one let go of: back at their own place (and no more squeezing past him by the first gate), or gone */
function letGo(o: THREE.Object3D) { PASS_ASKS.delete(o); AWAYS.delete(o); delete o.userData.aside }
/** (after the guard: where each of them is drawn, to know next frame whether their own frame's put them again) */
function standAsideDrawn() {
  AWAYS.forEach((a, o) => { a.drawn.copy(o.position) })
}
/**
 * (items 1696, 1697, 1698, measured by the item-1687 window: the owner stood still out on the floor, before the shrine, by the till, waiting his
 * turn just inside the first gate, and the staff and customers walking by went through him, up to 0.84 into him; walking out by the first gate,
 * he went 0.23 to 0.25 into the server stood aside for him as far off his way as the floor let them, side on) One going by one stood still is
 * drawn round them (game/staff/passRound: a bump SQUEEZE.clear wide beside them, eased in and out, on the side they came up on), as far as the
 * floor lets them (BOSS_BED.clear, a body turned sideways; out of the cook table), and squeezes by the rest (squeezeBy's squeezeOf, side on: item
 * 1691's pass, the owner holding himself in, GATE_SQUEEZE). Those walking by him stood still (≥ ROUND_STILL s), and he walking by one of the
 * staff stood still: he's drawn round them. Not in his kitchen (the cook table's own giving way), nor up in the dorm; only as they're drawn, each
 * frame after the stepping aside and before the table's guard. Dev: `__passRound.on = false` as before
 */
export const PASS_ROUND = { on: true }
/** (in development: this frame's going round: whether he's out on the floor, stood still how long, how many near him, the most any's drawn moved,
 * how many wanted moving and had no floor for it) */
const ROUND_DBG = { here: false, still: 0, near: 0, most: 0, want: 0, noFloor: 0 }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __passRound: PASS_ROUND, __passRoundDbg: ROUND_DBG })
/** slower than this (m/s) he's stood (his weight shifted from foot to foot), for those going by him */
const ROUND_SWAY = 0.35
const ROUND_STILL = 0.25, ROUND_GO = 0.3, ROUND_SPEED = 2.2, ROUND_UP = 0.5
const ROUND_CLOCK = { at: 0 }
/** what one going round him stood still had no floor for (the world's, the way they'd have gone), the last asked; the most of it this frame, the
 * other way: for him to give */
const SHORT = new THREE.Vector3(), BOSS_GIVE = new THREE.Vector3()
/** (item 1721's tail) what customers stood or sat still by him ask of him, all together: one either side of him and he's
 * between them, not off one onto the other */
const SAT_GIVE = new THREE.Vector3()
/** the nearest of the staff stood still by him walking (where, how far), this frame */
const NEAREST = { at: null as THREE.Vector3 | null, d: Infinity }
/** (item 1721's tail) how far off a customer stood or sat still by him he keeps, stood still himself (the world's, their middles): bowing by
 * one on a stool 0.9 off, their outlines went 16 cm into each other at the most (_pass1696); a little short of a body (SQUEEZE.clear 1.2),
 * so he isn't edging off from one across the till's counter or one he's greeting at the door */
const SAT_CLEAR = 1.15
/** (item 1721's tail, Origin 12-20) a customer on their feet stopped by him stood still: no nearer his middle than this (his outline and theirs,
 * and 3 cm, as _pass1696 measured them: a customer stopped 0.2 off him was 32 cm into him), drawn back along the way they came (TRAIL_N of
 * their places, TRAIL_STEP apart) to the first place of it clear of him, as he's drawn now; he gives way to where they'd stopped as before,
 * not to where they're drawn, so the two don't push each other back and forth */
const STOP_CLEAR = 1.15, TRAIL_N = 40, TRAIL_STEP = 0.05
/** (item 1721's tail) whether there's floor between him and one stood or sat still by him, the near two thirds of the way to them (a stool's
 * on the floor map, its customer on it; a wall isn't gone through: the waiting bench's customers outside the front wall, 0.84 off him by
 * the stools, had him edged over onto the stool's) */
const FLOOR_TO = new THREE.Vector3()
function floorTo(a: THREE.Vector3, b: THREE.Vector3, fits: (w: THREE.Vector3, r: number) => boolean) {
  for (const t of [0.2, 0.35, 0.5, 0.65]) if (!fits(FLOOR_TO.lerpVectors(a, b, t), 0.02)) return false
  return true
}
/** (item 1721) the nearest stood still by him this frame (anyone: a customer sat on a stool by the aisle too; not one the other side of a wall), and how near */
const STOOD_BY = { at: new THREE.Vector3(), d: Infinity }
/** (item 1721's tail, Origin 12-20) those getting on or off their stools by him (bar's STOOL_STEPPERS) this frame, and the nearest point of
 * their way to him: once he's given way all he can, those he's still nearer than SAT_CLEAR less STEP_LET wait (bar's STOOL_WAITS) */
const STEP_NEAR: { o: THREE.Object3D; q: THREE.Vector3 }[] = [], STEP_POOL: THREE.Vector3[] = []
const STEP_LET = 0.05
/** the nearest point to `p` of the way from `a` to `b` (the floor's plane) */
function nearestOn(a: THREE.Vector3, b: THREE.Vector3, p: THREE.Vector3, out: THREE.Vector3) {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz
  const k = l2 > 1e-9 ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0
  return out.set(a.x + dx * k, a.y + (b.y - a.y) * k, a.z + dz * k)
}
/** (`dir`: the way they're going, by how they've moved, eased: a customer's figure faces its group's way, not always its walk's) */
type Round = { side: number; off: THREE.Vector3; offL: THREE.Vector3; drawn: THREE.Vector3; last: THREE.Vector3; dir: THREE.Vector3; go: number; still: number; sq: number;
  /** (item 1721's tail) the way they came: TRAIL_N places (x, z), `ti` the next to write, `tn` how many */
  trail: Float32Array; tn: number; ti: number }
const ROUNDS = new Map<THREE.Object3D, Round>()
const ROUND_BOSS = { last: new THREE.Vector3(), still: 0, side: 0, off: new THREE.Vector3(), offL: new THREE.Vector3(), drawn: new THREE.Vector3(), seen: false, here: false }
const RB_AT = new THREE.Vector3(), RB_W = new THREE.Vector3(), RB_FWD = new THREE.Vector3(), RB_TRY = new THREE.Vector3(), RB_WANT = new THREE.Vector3()
/** whether `w` (the world's) is in his kitchen (by the cook table: its guard's zone) */
function inKitchen(w: THREE.Vector3) {
  GUARD_LOCAL.copy(w).applyMatrix4(GUARD_INV)
  return nearTable(GUARD_LOCAL.dot(ALONG), GUARD_LOCAL.dot(LAY), HEARTH_ZONES)
}
/** the offset (the world's, flat) `at` is to be drawn moved by to go round `mid` (both the world's), facing `fwd`: on the bump's side `r.side`
 * (chosen now if not yet), as far as there's floor for a body `half` wide; into `out` */
function roundOff(at: THREE.Vector3, mid: THREE.Vector3, fwd: THREE.Vector3, side: { side: number }, half: number, fits: (w: THREE.Vector3, r: number) => boolean, out: THREE.Vector3) {
  out.set(0, 0, 0)
  SHORT.set(0, 0, 0)
  const fl = Math.hypot(fwd.x, fwd.z)
  if (fl < 1e-6) return out
  const fx = fwd.x / fl, fz = fwd.z / fl, lx = fz, lz = -fx
  const dx = at.x - mid.x, dz = at.z - mid.z, x = dx * fx + dz * fz, y = dx * lx + dz * lz
  if (!(Math.abs(x) < 2 * SQUEEZE.clear)) { side.side = 0; return out }
  // (straight at them: round on the side with room beside them)
  const lean = fits(RB_TRY.set(mid.x + lx * SQUEEZE.clear, at.y, mid.z + lz * SQUEEZE.clear), half) ? 1 : -1
  // (item 1721: coming up near their middle (within half a body across), round the side there's the more floor beside them for: by the shrine
  // the owner stands 0.45 off the wall one way and 0.95 off the bench the other, and the server coming up on the wall's side had floor for a
  // quarter of it, 0.3 off him, through him by 0.64)
  if (!side.side && Math.abs(y) < 0.5 * SQUEEZE.clear) {
    const w = BUMP_OVER * SQUEEZE.clear
    const kp = roundFit((q) => fits(RB_TRY.set(mid.x + lx * w * q, at.y, mid.z + lz * w * q), half) && !inKitchen(RB_TRY))
    const km = roundFit((q) => fits(RB_TRY.set(mid.x - lx * w * q, at.y, mid.z - lz * w * q), half) && !inKitchen(RB_TRY))
    if (kp !== km) side.side = kp > km ? 1 : -1
  }
  // (and turned, well over on the other side of them now (their way bent about them): round them on the side they're on, not dragged back
  // across (2.4 off their way, seen))
  if (side.side && side.side * y < -0.5 * SQUEEZE.clear) side.side = y < 0 ? -1 : 1
  side.side = sideOf(y, side.side, lean)
  const s = roundBy(x, y, side.side, SQUEEZE.clear)
  if (!s) return out
  const k = roundFit((q) => fits(RB_TRY.set(at.x + lx * s * q, at.y, at.z + lz * s * q), half) && !inKitchen(RB_TRY))
  if (import.meta.env.DEV) { ROUND_DBG.want++; if (!k) ROUND_DBG.noFloor++ }
  // (what there was no floor for: he gives that much the other way, if he's stood still)
  SHORT.set(lx * s * (1 - k), 0, lz * s * (1 - k))
  return out.set(lx * s * k, 0, lz * s * k)
}
/** the frame's going round (HearthGuard's, after the stepping aside); `boss` his mover */
function passRound(boss: THREE.Object3D | null, dt: number) {
  const fits = BOSS_BED.clear, round = BOSS_BED.round
  if (!PASS_ROUND.on || !boss || !boss.parent || !boss.visible || !fits || !round) {
    if (import.meta.env.DEV) { ROUND_DBG.here = false; ROUND_DBG.near = !boss ? -1 : !fits || !round ? -2 : -3 }
    ROUND_BOSS.here = false; ROUND_BOSS.still = 0; BOSS_BED.stood = false
    if (ROUNDS.size) ROUNDS.forEach((r, o) => { if (r.sq) askPass(o, 0, null) })
    ROUNDS.clear()
    STOOL_WAITS.clear()
    return
  }
  // (item 1721: his own place, not where he was drawn round last time: this runs twice a frame, and the second time, or a frame Boss didn't put
  // him afresh, he was where the first had drawn him, 'moved' the few centimetres he'd given way, never stood still for long (0.3 s at most), and
  // with it nobody went round him: a server at a run through him at his stop. As those going round him are, below)
  if (ROUND_BOSS.seen && boss.position.distanceToSquared(ROUND_BOSS.drawn) < 1e-12) boss.position.sub(ROUND_BOSS.offL)
  boss.getWorldPosition(RB_AT)
  // (his own place this frame (Boss puts him afresh each frame), and whether he's stood still)
  const moved = ROUND_BOSS.seen ? Math.hypot(RB_AT.x - ROUND_BOSS.last.x, RB_AT.z - ROUND_BOSS.last.z) : 1
  ROUND_BOSS.seen = true
  ROUND_BOSS.last.copy(RB_AT)
  // (stood: slower than ROUND_SWAY (m/s); waiting his turn at the gate he shifts his weight a few centimetres, and at 4 mm a frame he was
  // never stood long, the stepping aside putting the server 0.4 to 0.5 off him over and over)
  ROUND_BOSS.still = moved < Math.max(0.004, ROUND_SWAY * dt) ? ROUND_BOSS.still + dt : 0
  // (item 1721: and stopped, not on his way anywhere (not BOSS_BED.passing), from the first frame he's stood: the quarter second's wait was for
  // the stepping aside (he walking his way home slowing at a corner isn't stood), and a server at a run came up through him in it as he
  // stopped at the shrine, 0.1 off his middle)
  const bossStill = ROUND_BOSS.still >= ROUND_STILL || (!BOSS_BED.passing && ROUND_BOSS.still > 0)
  // (out on the floor and the first gate: not his kitchen; only those on the same floor as he is (ROUND_UP: not the dorm's over him))
  // (item 1697: and stood waiting his turn just inside the first gate (gateTurn's GATE_TURN.wait short of it), by the table's end: those coming
  // through go round him, one stood aside for him there steps back. Not walking through it: that's the stepping aside's, as before)
  const here = !inKitchen(RB_AT) || (bossStill && byFirstGate(RB_AT))
  ROUND_BOSS.here = here
  BOSS_BED.stood = here && bossStill
  if (import.meta.env.DEV) { ROUND_DBG.here = here; ROUND_DBG.still = ROUND_BOSS.still; ROUND_DBG.near = 0; ROUND_DBG.most = 0 }
  boss.getWorldDirection(RB_FWD)
  NEAREST.at = null; NEAREST.d = Infinity
  STOOD_BY.d = Infinity
  BOSS_GIVE.set(0, 0, 0)
  SAT_GIVE.set(0, 0, 0)
  STEP_NEAR.length = 0
  FIGURES.forEach((role, o) => {
    if (o === boss || o.name === 'BossFollow' || role === 'owner' || o.userData.dozeVisit) return
    let r = ROUNDS.get(o)
    if (!o.parent || !o.visible || !here || Math.abs(o.getWorldPosition(RB_W).y - RB_AT.y) > ROUND_UP) {
      if (r) { if (r.sq) askPass(o, 0, null); ROUNDS.delete(o) }
      return
    }
    // (where they'd be: as their own frame put them this frame, or (nothing moving them) as they were before going round)
    if (r && o.position.distanceToSquared(r.drawn) < 1e-12) o.position.sub(r.offL)
    o.getWorldPosition(RB_W)
    const d = Math.hypot(RB_W.x - RB_AT.x, RB_W.z - RB_AT.z)
    if (!r) {
      if (d > 2 * SQUEEZE.clear + 0.3) return
      r = { side: 0, off: new THREE.Vector3(), offL: new THREE.Vector3(), drawn: new THREE.Vector3(), last: RB_W.clone(), dir: new THREE.Vector3(), go: 0, still: 0, sq: 0, trail: new Float32Array(TRAIL_N * 2), tn: 0, ti: 0 }
      ROUNDS.set(o, r)
    }
    const own = Math.hypot(RB_W.x - r.last.x, RB_W.z - r.last.z)
    if (own > 0.004) { r.dir.x = r.dir.x * 0.5 + ((RB_W.x - r.last.x) / own) * 0.5; r.dir.z = r.dir.z * 0.5 + ((RB_W.z - r.last.z) / own) * 0.5; r.dir.y = 0 }
    r.last.copy(RB_W)
    // (item 1721's tail: the way they came, a place every TRAIL_STEP; put somewhere else at once (called off the bench), begun afresh)
    if (own > 0.5) r.tn = 0
    const tl = r.tn ? (r.ti + TRAIL_N - 1) % TRAIL_N : -1
    if (tl < 0 || Math.hypot(RB_W.x - r.trail[tl * 2], RB_W.z - r.trail[tl * 2 + 1]) >= TRAIL_STEP) {
      r.trail[r.ti * 2] = RB_W.x; r.trail[r.ti * 2 + 1] = RB_W.z; r.ti = (r.ti + 1) % TRAIL_N; r.tn = Math.min(TRAIL_N, r.tn + 1)
    }
    r.go = own > 0.004 ? ROUND_GO : Math.max(0, r.go - dt)
    r.still = own < 0.004 ? r.still + dt : 0
    // (item 1721's tail: not one the other side of a wall from him)
    if (r.still >= ROUND_STILL && d < STOOD_BY.d && floorTo(RB_AT, RB_W, fits)) { STOOD_BY.d = d; STOOD_BY.at.copy(RB_W) }
    RB_WANT.set(0, 0, 0)
    // (walking by him stood still: round him, their way the way they face; one of the staff stood still by him walking: he goes round them,
    // the nearest)
    // (item 1697: not one stepping to a nook for him just now; one easing back from it onto their way (he's stopped) is gone round as any)
    const nook = !!AWAYS.get(o)?.to
    // (item 1721's tail: getting on or off their stool by him stood still: where their way's nearest him, kept SAT_CLEAR off him, all of it his
    // (they're not moved off it); walked round him, as any, till they're at it)
    const stepper = STOOL_STEPPERS.get(o)
    let stepQ: THREE.Vector3 | null = null
    if (stepper && bossStill) {
      const q = nearestOn(stepper.a, stepper.b, RB_AT, STEP_POOL[STEP_NEAR.length] ??= new THREE.Vector3())
      const dq = Math.hypot(q.x - RB_AT.x, q.z - RB_AT.z)
      if (dq < SAT_CLEAR + 0.3 && floorTo(RB_AT, q, fits)) { stepQ = q; STEP_NEAR.push({ o, q }) }
    }
    // (item 1721's tail: a customer on their feet stopped by him stood still, nearer than STOP_CLEAR: drawn back along the way they came to the
    // first place clear of him as he's drawn; he gives way to where they stopped, as to any stood still)
    const stopBack = !stepQ && bossStill && r.still > 0 && d < STOP_CLEAR && d > 1e-3 && GUESTS_AFOOT.has(o) && !nook && floorTo(RB_AT, RB_W, fits)
    if (stopBack) {
      r.side = 0
      const bx = RB_AT.x + ROUND_BOSS.off.x, bz = RB_AT.z + ROUND_BOSS.off.z
      if (Math.hypot(RB_W.x - bx, RB_W.z - bz) < STOP_CLEAR) {
        let fx = RB_W.x, fz = RB_W.z, fd = -1
        for (let i = 1; i <= r.tn; i++) {
          const j = (r.ti + TRAIL_N - i) % TRAIL_N, px = r.trail[j * 2], pz = r.trail[j * 2 + 1], pd = Math.hypot(px - bx, pz - bz)
          if (pd > fd) { fd = pd; fx = px; fz = pz }
          if (pd >= STOP_CLEAR) break
        }
        RB_WANT.set(fx - RB_W.x, 0, fz - RB_W.z)
      }
      const ux = (RB_W.x - RB_AT.x) / d, uz = (RB_W.z - RB_AT.z) / d
      SAT_GIVE.add(SHORT.set(-ux * (SAT_CLEAR - d), 0, -uz * (SAT_CLEAR - d)))
    } else if (stepQ) {
      r.side = 0
      const dq = Math.hypot(stepQ.x - RB_AT.x, stepQ.z - RB_AT.z)
      if (dq < SAT_CLEAR && dq > 1e-3) SAT_GIVE.add(SHORT.set(-(stepQ.x - RB_AT.x) / dq * (SAT_CLEAR - dq), 0, -(stepQ.z - RB_AT.z) / dq * (SAT_CLEAR - dq)))
    } else if (bossStill && r.go > 0 && !nook) {
      if (r.dir.lengthSq() > 0.25) RB_FWD.copy(r.dir)
      else o.getWorldDirection(RB_FWD)
      roundOff(RB_W, RB_AT, RB_FWD, r, AWAY_HALF, fits, RB_WANT)
      boss.getWorldDirection(RB_FWD)
      if (SHORT.lengthSq() > BOSS_GIVE.lengthSq()) BOSS_GIVE.copy(SHORT).negate()
    } else if (bossStill && r.still >= ROUND_STILL && d < (o.userData.staffId == null ? SAT_CLEAR : SQUEEZE.clear) && d > 1e-3 && !nook
      && (o.userData.staffId != null || floorTo(RB_AT, RB_W, fits))) {
      // (one of the staff stood by him stood still, nearer than a body (one stood aside for him as he came, his stop by their nook): a step
      // off from him, as far as there's floor; he the rest the other way. Item 1721's tail (Origin 12-20: he and a customer sat on the
      // nearest stool touched by 1 to 16 cm as he stood by it bowing, _pass1696's stand spot 0.9 from it): a customer stood or sat still, all
      // of it his (they're on their stool, or waiting their turn: not stepped off it for him), to SAT_CLEAR off them)
      r.side = 0
      const ux = (RB_W.x - RB_AT.x) / d, uz = (RB_W.z - RB_AT.z) / d, s = (o.userData.staffId == null ? SAT_CLEAR : SQUEEZE.clear) - d
      const k = o.userData.staffId == null ? 0 : roundFit((q) => fits(RB_TRY.set(RB_W.x + ux * s * q, RB_W.y, RB_W.z + uz * s * q), AWAY_HALF) && !inKitchen(RB_TRY))
      RB_WANT.set(ux * s * k, 0, uz * s * k)
      SHORT.set(-ux * s * (1 - k), 0, -uz * s * (1 - k))
      if (o.userData.staffId == null) SAT_GIVE.add(SHORT)
      else if (SHORT.lengthSq() > BOSS_GIVE.lengthSq()) BOSS_GIVE.copy(SHORT)
    } else {
      r.side = 0
      if (!bossStill && o.userData.staffId != null && r.still >= ROUND_STILL && d < NEAREST.d) { NEAREST.d = d; NEAREST.at = r.last }
    }
    // (eased onto it and off it, at a quick step)
    RB_TRY.subVectors(RB_WANT, r.off)
    // (as quick as they're going, those going by: the way round him is smooth along their way, so followed it's smooth; one hurrying by in a
    // rush (twice the clock, a server at a run: some 9 m/s) is only a few frames by him)
    const rate = Math.max(ROUND_SPEED, 2 * own / Math.max(dt, 1e-3))
    const left = RB_TRY.length(), step = left > 1e-5 ? Math.min(rate * dt, r.go > 0 ? left : left * Math.min(1, dt * 12)) : 0
    if (step) r.off.addScaledVector(RB_TRY, step / left)
    // (item 1721: going round him, never nearer his middle than SQUEEZE.clear, as far as there's floor (he gives the rest): the bump keeps a
    // straight way out of it; one whose way turns a corner at him (a server down past the shrine and along to the bench) had their bump turn
    // with them, eased across from one side of him to the other, and through him on the way)
    if (bossStill && r.go > 0 && !nook && !stepQ && !stopBack) {
      const px = RB_W.x + r.off.x - RB_AT.x, pz = RB_W.z + r.off.z - RB_AT.z, pd = Math.hypot(px, pz)
      if (pd < SQUEEZE.clear && pd > 1e-3) {
        const need = SQUEEZE.clear - pd, ux = px / pd, uz = pz / pd
        const k = roundFit((q) => fits(RB_TRY.set(RB_W.x + r.off.x + ux * need * q, RB_W.y, RB_W.z + r.off.z + uz * need * q), AWAY_HALF) && !inKitchen(RB_TRY))
        r.off.x += ux * need * k; r.off.z += uz * need * k
        SHORT.set(-ux * need * (1 - k), 0, -uz * need * (1 - k))
        if (SHORT.lengthSq() > BOSS_GIVE.lengthSq()) BOSS_GIVE.copy(SHORT)
      }
    }
    if (r.off.lengthSq() < 1e-10 && d > 2 * SQUEEZE.clear + 0.3) {
      if (r.sq) askPass(o, 0, null)
      ROUNDS.delete(o)
      return
    }
    if (import.meta.env.DEV) {
      ROUND_DBG.near++; ROUND_DBG.most = Math.max(ROUND_DBG.most, r.off.length())
    }
    RB_TRY.copy(RB_W).add(r.off)
    o.parent.worldToLocal(RB_TRY)
    r.offL.subVectors(RB_TRY, o.position)
    o.position.copy(RB_TRY)
    o.updateMatrixWorld(true)
    r.drawn.copy(o.position)
    const held = CARRIED.get(o)
    if (held && r.off.lengthSq() > 1e-10) for (const c of held) {
      if (!c.parent || !c.visible) continue
      c.getWorldPosition(GUARD_HELD).add(r.off)
      c.parent.worldToLocal(GUARD_HELD)
      c.position.copy(GUARD_HELD)
      c.updateMatrixWorld(true)
    }
    // (nearer him than a body after all (the floor short): side on by him, he holds himself in (not one stood aside: theirs is the stepping aside's))
    if (!AWAYS.get(o)?.to) {
      const px = RB_W.x + r.off.x, pz = RB_W.z + r.off.z, dd = Math.hypot(px - RB_AT.x, pz - RB_AT.z)
      const k = bossStill && r.go > 0 ? squeezeOf(dd, dd) : 0
      if (k > GATE_SQUEEZE.k) GATE_SQUEEZE.k = k
      if (k || r.sq) askPass(o, k, boss, RB_AT.x, RB_AT.z)
      r.sq = k
    }
  })
  // (he walking by one of the staff stood still: he's drawn round them, his round body's room on the floor (BOSS_BED.round), and squeezes
  // by the rest (theirs the stepping aside's, if they've stepped aside))
  const bo = ROUND_BOSS
  RB_WANT.set(0, 0, 0)
  if (here && !bossStill && NEAREST.at) roundOff(RB_AT, NEAREST.at, RB_FWD, bo, BOSS_BED_ROUND, round, RB_WANT)
  else {
    bo.side = 0
    // (stood still, what those going by him had no floor for: as much of it as there's floor for his round body)
    // (item 1721's tail: what customers stood or sat still, or getting on or off their stools, by him ask first, as far as there's floor;
    // then on top of it what those going by him ask (taken one for the other, the most of either, he went back and forth between the two,
    // his way given to one walking by put back into the one sat on the stool by him every time one did; added and fitted as one, a server's
    // ask toward the wall lost him the customer's too))
    if (here && bossStill && SAT_GIVE.lengthSq() > 1e-6) {
      const k = roundFit((q) => round(RB_TRY.set(RB_AT.x + SAT_GIVE.x * q, RB_AT.y, RB_AT.z + SAT_GIVE.z * q), BOSS_BED_ROUND) && !inKitchen(RB_TRY))
      RB_WANT.copy(SAT_GIVE).multiplyScalar(k)
    }
    const g = BOSS_GIVE.length()
    if (here && bossStill && g > 1e-3) {
      // (item 1721: not over onto one stood or sat by him: giving way to a server in the aisle outside the first gate he went 0.14 into the customer on the stool there)
      const keep = Math.min(STOOD_BY.d, SQUEEZE.clear), bx = RB_AT.x + RB_WANT.x, bz = RB_AT.z + RB_WANT.z
      const k = roundFit((q) => round(RB_TRY.set(bx + BOSS_GIVE.x * q, RB_AT.y, bz + BOSS_GIVE.z * q), BOSS_BED_ROUND) && !inKitchen(RB_TRY)
        && (STOOD_BY.d === Infinity || Math.hypot(RB_TRY.x - STOOD_BY.at.x, RB_TRY.z - STOOD_BY.at.z) >= keep))
      RB_WANT.addScaledVector(BOSS_GIVE, k)
    }
  }
  RB_TRY.subVectors(RB_WANT, bo.off)
  const left = RB_TRY.length(), step = left > 1e-5 ? Math.min(ROUND_SPEED * dt, left * Math.min(1, dt * 12)) : 0
  if (step) bo.off.addScaledVector(RB_TRY, step / left)
  if (bo.off.lengthSq() > 1e-10) {
    RB_TRY.copy(RB_AT).add(bo.off)
    boss.parent.worldToLocal(RB_TRY)
    bo.offL.subVectors(RB_TRY, boss.position)
    boss.position.copy(RB_TRY)
    boss.updateMatrixWorld(true)
  } else bo.offL.set(0, 0, 0)
  bo.drawn.copy(boss.position)
  // (item 1721's tail: those getting on or off their stools he's still too near, as he's drawn now, wait for him (GuestBar3D, at most
  // STOOL_WAIT_MOST s))
  STOOL_WAITS.clear()
  for (const { o, q } of STEP_NEAR) if (Math.hypot(q.x - RB_AT.x - bo.off.x, q.z - RB_AT.z - bo.off.z) < SAT_CLEAR - STEP_LET) STOOL_WAITS.add(o)
}
/** his round body's room each way on the floor (squeezeBy's SQUEEZE.room) */
const BOSS_BED_ROUND = SQUEEZE.room
/** a spare for the cook table's top's height in the world */
export const TOP_AT = new THREE.Vector3()
/** (in development: who was put out of the table or the hearth, from where to where, the last few hundred) */
const GUARD_LOG: { who: string; role: string; from: [number, number]; to: [number, number] }[] = []
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __hearthPushes: GUARD_LOG })
/**
 * No one stood in the cook table or its hearth (the owner's, 2026-11-10: a member of the staff in the 囲炉裏's salt bed, only his head
 * showing; fixing ways and spots one by one hadn't kept them all out). Every figure drawn (bar's FIGURES) is put out of them the last thing
 * before the frame's drawn (the scene's onBeforeRender: after every useFrame, its ways, its spots, its giving way to others, and before the
 * shadows and the picture are made), the nearest way, the owner into his notch and the third cook into his bay if those are nearer
 * (game/hearthGuard's keepOut). Hung in the table's own frame, beside its corners' markers.
 */
export function HearthGuard() {
  const mark = useRef<THREE.Group>(null)
  const scene = useThree((st) => st.scene)
  useEffect(() => {
    // (each figure in turn, by the map's own forEach: its for-of made a pair for each one, every frame (item 374))
    let frame: THREE.Object3D | null | undefined = null
    // (the owner's mover, found once (and again if it's gone))
    let boss: THREE.Object3D | null = null
    const guard = (role: HearthRole, o: THREE.Object3D) => {
      if (!o.parent) { FIGURES.delete(o); return }
      // (one not drawn this frame left where it is: the plater's walker waits hidden at the bar's middle, the hearth's, till his first
      // errand, and was pushed out of it, his whole figure posed afresh, every frame of the opening (item 411: 340 times a day))
      // (item 1915: held up over it by the pointer, not in it)
      if (!o.visible || !frame || o.userData.heldOver) return
      o.getWorldPosition(GUARD_AT)
      GUARD_LOCAL.copy(GUARD_AT).applyMatrix4(GUARD_INV)
      const al = GUARD_LOCAL.dot(ALONG), la = GUARD_LOCAL.dot(LAY)
      // (only those near the table asked about: the rest are as they are)
      if (!nearTable(al, la, HEARTH_ZONES)) return
      const [a2, l2] = keepOut(al, la, role, HEARTH_ZONES)
      if (a2 === al && l2 === la) return
      if (import.meta.env.DEV) {
        GUARD_LOG.push({ who: o.name || String(o.userData.staffId ?? o.userData.guest ?? '?'), role, from: [al, la], to: [a2, l2] })
        if (GUARD_LOG.length > 400) GUARD_LOG.splice(0, 100)
      }
      // (moved along the table's own axes only, in its frame; back into the world, and into its own parent's frame)
      GUARD_LOCAL.addScaledVector(ALONG, a2 - al).addScaledVector(LAY, l2 - la).applyMatrix4(frame.matrixWorld)
      GUARD_SHIFT.subVectors(GUARD_LOCAL, GUARD_AT)
      o.parent.worldToLocal(GUARD_LOCAL)
      o.position.copy(GUARD_LOCAL)
      o.updateMatrixWorld(true)
      // (and what they've in hand, as far (bar's CARRIED))
      const held = CARRIED.get(o)
      if (held) for (const c of held) {
        if (!c.parent || !c.visible) continue
        c.getWorldPosition(GUARD_HELD).add(GUARD_SHIFT)
        c.parent.worldToLocal(GUARD_HELD)
        c.position.copy(GUARD_HELD)
        c.updateMatrixWorld(true)
      }
    }
    // (item 1768: hooked in beside the others, kept in through a hot update of one hooked in before it; item 1872: run put away too)
    const off = hookStep(scene, () => {
      frame = mark.current?.parent
      if (!frame) return
      frame.updateWorldMatrix(true, false)
      GUARD_INV.copy(frame.matrixWorld).invert()
      // (item 1613: one going over to wake a colleague asleep at their post put along their way first, the stepping aside and the guard after)
      dozeVisits()
      // (item 2032: those called over to the bar for a rare fish)
      crewGather()
      // (item 659: those standing in his way as he walks home stood aside first, the guard after: nobody put into the table for it)
      standAside(boss ??= scene.getObjectByName('BossFollow') ?? null)
      if (boss && !boss.parent) boss = null
      // (items 1696 to 1698: those walking by him stood still drawn round him, and he round one of the staff stood still)
      const now = performance.now(), dt = Math.min(0.1, Math.max(0, (now - ROUND_CLOCK.at) / 1000))
      ROUND_CLOCK.at = now
      passRound(boss, dt)
      FIGURES.forEach(guard)
      standAsideDrawn()
      dozeVisitsDrawn()
      crewGatherDrawn()
    })
    return off
  }, [scene])
  return <group ref={mark} />
}
