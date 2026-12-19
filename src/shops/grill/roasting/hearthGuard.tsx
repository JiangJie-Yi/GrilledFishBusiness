import { useEffect, useRef } from 'react'
import { BOSS_BED } from '@/shops/grill/bar'
import { useThree } from '@react-three/fiber'
import { keepOut, nearTable, type HearthRole } from '@/game/kitchen/hearthGuard'
import * as THREE from 'three'
import { FIGURES, CARRIED, ALONG, LAY } from '@/shops/grill/bar'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { dozeVisits, dozeVisitsDrawn } from '@/shops/grill/staff/dozeVisit'
import { GATE_LINES } from '@/game/staff/gateTurn'
import { SQUEEZE, nearFirstGate, nookFor, squeezeOf, squeezedScale } from '@/game/staff/squeezeBy'
import { HEARTH_ZONES } from './kitchen'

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
  /** (item 1687) by the first gate: how much they're drawn in for him (game/staff/squeezeBy), and when (ms) a place to step to was last looked
   * for there and none found */
  sq?: number; looked?: number }
/** (item 1687) how much the owner's drawn in this frame for those he's going by stood aside by the first gate (squeezeBy's squeezeOf: as much
 * his as theirs; staff/Boss's, a frame after); off: as before (dev: `__squeezeBy.on = false`) */
export const GATE_SQUEEZE = { k: 0, on: true }
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __squeezeBy: GATE_SQUEEZE })
const SQ_FWD = new THREE.Vector3(), SQ_SCALE = { x: 1, y: 1, z: 1 }, SQ_STEP = new THREE.Vector3()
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
/** (item 1687) one stood by the first gate (at `px`, `pz`, the world's) drawn in `k` (0: as they were) as he goes by, narrower toward him (at
 * `bx`, `bz`): their figure's own scale (set as it's made, not each frame; kept on it meanwhile, userData.sqBase) times squeezeBy's
 * squeezedScale, back to it as he's by */
function squeezeIn(o: THREE.Object3D, k: number, px = 0, pz = 0, bx = 0, bz = 0) {
  const base = o.userData.sqBase as THREE.Vector3 | undefined
  if (k <= 1e-3) {
    if (base) { o.scale.copy(base); delete o.userData.sqBase; o.updateMatrixWorld(true) }
    return
  }
  const b = base ?? (o.userData.sqBase = o.scale.clone())
  o.getWorldDirection(SQ_FWD)
  const tx = bx - px, tz = bz - pz, c = (SQ_FWD.x * tx + SQ_FWD.z * tz) / ((Math.hypot(tx, tz) || 1) * (Math.hypot(SQ_FWD.x, SQ_FWD.z) || 1))
  squeezedScale(k, c * c, SQ_SCALE)
  o.scale.set(b.x * SQ_SCALE.x, b.y * SQ_SCALE.y, b.z * SQ_SCALE.z)
  o.updateMatrixWorld(true)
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
/** whether nothing's in one's hands (bar's CARRIED: what's drawn there, shown) */
function handsFree(held: readonly THREE.Object3D[] | undefined) {
  if (held) for (const c of held) if (c.parent && c.visible) return false
  return true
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
  const his = BOSS_BED.passing && !!boss && !!boss.parent && BOSS_BED.wayW.length > 1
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
    if (!a && o.userData.sqBase) squeezeIn(o, 0)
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
    // (item 1687: by the first gate, he and they drawn in as he goes by them closer than a body between their middles and his way, as much
    // the one as the other (squeezeBy's squeezeOf); they not with something in hand (it's held where their hands were, not drawn in with them))
    if (go && gate && his && boss) {
      const px = AWAY_W.x + a.off.x, pz = AWAY_W.z + a.off.z
      const k = squeezeOf(alongWay(go.way, px, pz, Math.max(0, goAt - past))[1], Math.hypot(px - AWAY_BOSS.x, pz - AWAY_BOSS.z))
      if (k > GATE_SQUEEZE.k) GATE_SQUEEZE.k = k
      a.sq = handsFree(held) ? k : 0
      squeezeIn(o, a.sq, px, pz, AWAY_BOSS.x, AWAY_BOSS.z)
    } else if (a.sq) { a.sq = 0; squeezeIn(o, 0) }
  })
}
/** one let go of: back at their own place (their own scale, drawn in for him by the first gate), or gone */
function letGo(o: THREE.Object3D) { squeezeIn(o, 0); AWAYS.delete(o); delete o.userData.aside }
/** (after the guard: where each of them is drawn, to know next frame whether their own frame's put them again) */
function standAsideDrawn() {
  AWAYS.forEach((a, o) => { a.drawn.copy(o.position) })
}
/** how high over the cook table's top he carries a piece (his hands' middle, what he holds hanging from it), and a spare for the top's
 * height in the world */
export const CARRY_LIFT = 0.2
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
    const was = scene.onBeforeRender
    // (each figure in turn, by the map's own forEach: its for-of made a pair for each one, every frame (item 374))
    let frame: THREE.Object3D | null | undefined = null
    // (the owner's mover, found once (and again if it's gone))
    let boss: THREE.Object3D | null = null
    const guard = (role: HearthRole, o: THREE.Object3D) => {
      if (!o.parent) { FIGURES.delete(o); return }
      // (one not drawn this frame left where it is: the plater's walker waits hidden at the bar's middle, the hearth's, till his first
      // errand, and was pushed out of it, his whole figure posed afresh, every frame of the opening (item 411: 340 times a day))
      if (!o.visible || !frame) return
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
    scene.onBeforeRender = function (...args) {
      was.apply(this, args)
      frame = mark.current?.parent
      if (!frame) return
      frame.updateWorldMatrix(true, false)
      GUARD_INV.copy(frame.matrixWorld).invert()
      // (item 1613: one going over to wake a colleague asleep at their post put along their way first, the stepping aside and the guard after)
      dozeVisits()
      // (item 659: those standing in his way as he walks home stood aside first, the guard after: nobody put into the table for it)
      standAside(boss ??= scene.getObjectByName('BossFollow') ?? null)
      if (boss && !boss.parent) boss = null
      FIGURES.forEach(guard)
      standAsideDrawn()
      dozeVisitsDrawn()
    }
    return () => { scene.onBeforeRender = was }
  }, [scene])
  return <group ref={mark} />
}
