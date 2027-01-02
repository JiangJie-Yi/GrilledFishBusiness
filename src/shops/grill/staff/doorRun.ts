// The doors as they run in the shop (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」): each one's leaf, whoever's going through it, whose hand's on it (the rules
// are game/world/doorHands'). Whoever walks through one says each frame how far along their way it is (goThrough) and has back how far on they may go, where their hand is on it, how they're
// turned and what their body does; the leaf's put where the hand has it, after everyone's had their frame (scene/kit/sceneHook), so what's drawn has the hand on it to the hair.
import { useEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { Acting, Motion } from '@/game/staff/acting'
import type { CrewMotionId } from '@/game/staff/crewMotions'
import type { Said } from '@/game/staff/crewActs'
import { keep } from '@/game/system/hotKeep'
import { DOORS, doorFor, edgeAlong, gripsOf, handFor, handOn, leafHeld, leafLet, leafRolls, leafShown, letGo, newDoes, newLeaf, newPass, newSees, othersAt, passStep, roundTo, SHOULDERED, SIDE_V, sidle, standFor,
  type AtDoor, type DoorId, type Hands, type Leaf, type PassDoes, type PassSees } from '@/game/world/doorHands'
import { hookStep } from '@/scene/kit/sceneHook'
import { GAME_SPEED, tick } from '@/scene/kit/speed'
import { motionOf } from '@/scene/people/crewMotionStore'
import { pinAgain, type Pin } from '@/scene/people/pinnedHand'
import { heard } from '@/scene/interact/sfx'
import { slideDoorSound } from '@/shops/grill/sounds/restroomSound'

/** a door as it is now */
type Live = {
  id: DoorId
  leaf: Leaf
  /** stood open by the player's own hand, till they shut it */
  kept: boolean
  /** those going through it, in the order they came to it */
  at: DoorWalk[]
  /** its group in the room: along its own z the wall, out of the wall along its -x (as blender/wcdoor.py makes them), its foot at 0; `out` the other way for one made so */
  root: THREE.Object3D | null
  out: 1 | -1
  /** frames of it; whether it's been in someone's hand this one; how long (s) it's stood open with no one at it */
  frame: number
  held: boolean
  alone: number
  /** a hand on it that's none of those here (the owner's, at the front door with a cat's plate in his other: staff/frontDoorHand), and which way that's been heard sliding it */
  other: boolean; heardTo: -1 | 0 | 1
  /** who's coming back through it soon, and has left it open for that (a delivery's boxes brought in one lot after another), and how long since they were at it (s) */
  back: THREE.Object3D | null; since: number
  /** they aren't coming back after all: how much longer (s) it stands open for the next one through it to shut */
  owed: number
}
const fresh = (id: DoorId): Live => ({ id, leaf: newLeaf(), kept: false, at: [], root: null, out: -1, frame: 0, held: false, alone: 0, other: false, heardTo: 0, back: null, since: 0, owed: 0 })
export const LIVE = keep(import.meta.hot, 'DOORS_LIVE', Object.fromEntries((Object.keys(DOORS) as DoorId[]).map((id) => [id, fresh(id)])) as Record<DoorId, Live>)
/** (in development: the doors as they are, and each time one's taken hold of or let go of, or shut by nobody) */
export const DOOR_LOG = keep(import.meta.hot, 'DOOR_LOG', { on: false, rows: [] as { door: DoorId; what: string; k: number; at: number }[] })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __doorRun: LIVE, __doorLog: DOOR_LOG })
const note = (door: DoorId, what: string, k: number) => { if (DOOR_LOG.on) DOOR_LOG.rows.push({ door, what, k: +k.toFixed(3), at: performance.now() }) }

/** (s) left open for whoever's coming back through it as long as this; stood open by the player, or for them: it isn't shut after anyone */
const BACK_S = 60
const stays = (l: Live) => l.kept || (!!l.back && l.back.visible && l.since < BACK_S)
/** `who` left it open to come back through it and isn't coming (the owner called to the fire with a lot still out there): the next one through it shuts it after them, and only with nobody by for as long
 * as that does it run to by itself */
export function notBack(id: DoorId, who: THREE.Object3D | null | undefined) {
  const l = LIVE[id]
  if (who && l.back === who) { l.back = null; l.owed = BACK_S }
}
/** how far open a door is as it's drawn (0..1); someone at it or in the way through it; stood open by the player */
export const doorOpen = (id: DoorId) => leafShown(LIVE[id].leaf)
export const doorBusy = (id: DoorId) => LIVE[id].at.length > 0
export const doorKept = (id: DoorId) => LIVE[id].kept
/** whether someone here has a hand on it, or is opening it just now */
export const doorTaken = (id: DoorId) => { for (const w of LIVE[id].at) if (w.pass.has || w.pass.step === 'open') return true; return false }
/** whoever's nearest behind a door (come to it from its inside, or gone in through it), where they stand in the frame of `pane` (on its leaf, facing the room), into `out`; false: no one */
export function behindDoor(id: DoorId, pane: THREE.Object3D, out: THREE.Vector3): boolean {
  let near = Infinity
  for (const w of LIVE[id].at) {
    pane.worldToLocal(w.who.getWorldPosition(BEHIND))
    if (-BEHIND.z > 0.02 && -BEHIND.z < near) { near = -BEHIND.z; out.copy(BEHIND) }
  }
  return near < Infinity
}
const BEHIND = new THREE.Vector3()
/** whether it's this one's to open and shut: they're at it, or in the way through it */
export const atDoor = (id: DoorId, o: THREE.Object3D) => { for (const w of LIVE[id].at) if (w.who === o) return true; return false }

// ---- heard

const HEARD = new THREE.Vector3()
/** (s) from a hand on it to its end, let go of on the way: as long as its runners are heard */
const runs = (m: Motion, weight: number) => { const g = gripsOf(m); return (g.off - g.on) * m.s * weight + Math.max(0.12, (1 - g.far) / Math.max(0.6, g.v * 0.65)) }
const sounds = (l: Live, opening: boolean, s: number) => {
  if (l.root) slideDoorSound(opening, heard(l.root.getWorldPosition(HEARD)).near, Math.round((s / Math.max(1, GAME_SPEED.value)) * 10) / 10)
}

// ---- the player's own hand

/** how quick the player slides one (its way a second) */
const SLID = 2.6
/** slid open, or shut, by the player: open, it stays so till they shut it; not shut on whoever's in the way through it (the last of them shuts it); not out of someone's hand. Whether it's to be
 * open now */
export function slideDoor(id: DoorId): boolean {
  const l = LIVE[id]
  if (l.at.some((w) => w.pass.has)) return l.kept
  const open = !(l.kept || (l.leaf.to === null ? l.leaf.k > 0.5 : l.leaf.to === 1))
  l.kept = open
  if (!open && l.at.some((w) => w.pass.step === 'open' || w.pass.step === 'through')) return false
  leafLet(l.leaf, open ? 1 : 0, SLID)
  sounds(l, open, 0.55)
  return open
}

// ---- the leaf's own frame

/** (s) stood open with no one at it and not by the player: whoever was to shut it was called off or gone (a day skipped, a trip turned back); it's slid to */
const ALONE_S = 2.5
/** (its own component's hook's, useDoorRun; and tests/bdd/door-run's) */
export function runDoor(l: Live, dt: number) {
  // (the shop drawn once more in the same frame (a picture of it, a probe's): no frame of theirs. Three of those and everyone half way through was taken to have gone from it, and began again)
  if (dt <= 0) return
  l.frame++
  // (not heard from: gone, and what they had in their hand let go of)
  for (let i = l.at.length - 1; i >= 0; i--) if (l.at[i].seen < l.frame - 2) leaveDoor(l.at[i])
  if (!l.held) leafRolls(l.leaf, dt)
  l.held = false
  l.since += dt
  l.owed = l.leaf.k > 0.02 && !l.at.length && l.owed > 0 ? l.owed - dt : 0
  l.alone = l.leaf.k > 0.02 && !stays(l) && l.owed <= 0 && !l.at.length && l.leaf.to === null ? l.alone + dt : 0
  if (l.alone > ALONE_S) { l.alone = 0; leafLet(l.leaf, 0, 1); sounds(l, false, 0.8); note(l.id, 'shut by nobody', l.leaf.k) }
}
/** The shop's front door's own component's (guestbar/shopFront), each frame after everyone's had theirs: those going through it as at any door; the owner's own hand on it with a cat's plate in the other
 * (`drawn`: how far open that has it, -1: it's not on it; `shutting` it); and `want`, someone about it who doesn't say which way they're going (none of the shop's own: it's slid open for them,
 * and noted). `clear`: no one stood in its way. How far open it's drawn (0..1) */
export function runFront(root: THREE.Object3D | null, drawn: number, shutting: boolean, want: boolean, clear: boolean, dt: number): number {
  const l = LIVE.front
  l.root = root; l.out = -1; l.other = drawn >= 0
  if (l.other && !l.held) {
    const goes = shutting ? -1 : 1
    if (l.heardTo !== goes && (drawn - l.leaf.k) * goes > 1e-3) { l.heardTo = goes; sounds(l, goes > 0, 0.6) }
    leafHeld(l.leaf, drawn, dt); l.held = true
  } else if (want && !l.held && !l.at.length && l.leaf.to !== 1 && l.leaf.k < 0.98) { leafLet(l.leaf, 1, 2.4); sounds(l, true, 0.5); note('front', 'opened by nobody', l.leaf.k) }
  if (!l.other) l.heardTo = 0
  if (!clear || want || l.other) l.alone = 0
  runDoor(l, dt)
  return leafShown(l.leaf)
}
/** a door's own component's: its group in the room, and each frame, after everyone's had theirs, its leaf drawn as far open as it is (`draw`: 0..1). `out`: which way along its x it opens out
 * of the wall */
export function useDoorRun(id: DoorId, root: RefObject<THREE.Object3D | null>, draw: (k: number) => void, out: 1 | -1 = -1) {
  const scene = useThree((s) => s.scene), draws = useRef(draw), step = useRef(0)
  useEffect(() => { draws.current = draw })
  useFrame((_, dt) => { step.current = tick(dt) })
  useEffect(() => {
    const l = LIVE[id], o = root.current
    l.root = o; l.out = out
    const off = hookStep(scene, () => { runDoor(l, step.current); step.current = 0; draws.current(leafShown(l.leaf)) })
    return () => { off(); if (l.root === o) l.root = null }
  }, [scene, id, root, out])
}

// ---- whoever goes through it

/** how someone comes to it: what's in their hands, how far out before them that is (their load's front, the figures' measure; none: 0), and the way they'll go on (the world's, flat; none: on
 * straight); and how far on this way of theirs goes (its end just past the door: off another way from there). `open`, `shut`: a customer's
 * own way of it (data/motions; none: the staff's); `size`: how much of a grown-up they are (a child) */
export type How = { hands: Hands; load?: number; on?: THREE.Vector3 | null; left?: number; open?: Motion; shut?: Motion; size?: number
  /** something in the one hand: the other (1: their right) does it, whichever side it's on; and they're coming back through it soon, and leave it open for that */
  free?: 1 | -1; back?: boolean
  /** (item 2045) a broader head than theirs (the owner's): gone through with the leaf right open, as with one's arms full; his brow was in the end of it as it ran past him */
  broad?: boolean
  /** (item 2045) how much further off it they stop, either side: something sticks out before their face (folkLooks' PEAK) */
  more?: number
  /** (item 2045) so much to see to yet before they come to it (an umbrella closed, someone let by): as if they were that much further off. Where they stand for it is none the further off for that:
   * it was, and as that was done they were a step further on in a frame */
  yet?: number }
const PLAIN: How = { hands: 'free' }
export type DoorWalk = AtDoor & {
  door: DoorId
  who: THREE.Object3D
  /** its frame they were last heard from in */
  seen: number
  sees: PassSees
  does: PassDoes
  /** where they stand for it, in the door's own frame (along the wall from its middle, eased; out of it), or not (`there`: they're on their own way); how much of the way over to that they are from
   * how far off their way they were as it changed (`by`, 0..1, eased; `rest`): how far that has them off it now (`off`; the world's), and how much of that's this frame's */
  slide: number; stand: number; by: number; there: boolean; rest: THREE.Vector3
  off: THREE.Vector3; slid: number
  /** how fast they're coming up to it, of late (the figures' measure a second) */
  pace: number
  /** how fast they're stepping along the wall (the figures' measure a second); how long (s) the change of where they are takes them */
  sv: number; span: number
  /** how far open it was as they let go of it; how much nearer it than where they stop they are, a shoulder or an elbow to it (the figures' measure, eased) */
  last: number; near: number
  /** no further on along their way than this (the figures' measure; Infinity: as they like) */
  hold: number
  /** their hand on it: which (1: their right), how far it's out to it (0..1), where it is (the world's) */
  side: 1 | -1; grip: number; at: THREE.Vector3
  /** the way into its leaf from where they are (the world's, flat, 1 long) */
  into: THREE.Vector3
  /** which way they're to face (the world's, flat, 1 long), or their own way; how much of that's still to come of away again */
  turns: boolean; face: THREE.Vector3
  /** what their body does with it (the staff's motions) */
  act: Said | null
  said: Said
  /** what holds their hand to it (doorHands) */
  pin: Pin | null
  /** (doorOnWay's) how many of their way's lengths go to one of the figures' measure: `hold` in their way's is hold / per */
  per: number
}
const newWalk = (door: DoorId, inward: boolean, who: THREE.Object3D): DoorWalk => ({
  door, inward, who, pass: newPass(), toStop: 0, toPast: 0, seen: 0, sees: newSees(), does: newDoes(), slide: 0, stand: 0, by: 1, there: false, rest: new THREE.Vector3(), off: new THREE.Vector3(), slid: 0, pace: 0, sv: 0, span: 1, last: 0, near: 0, hold: Infinity, side: 1, grip: 0, at: new THREE.Vector3(),
  turns: false, face: new THREE.Vector3(), into: new THREE.Vector3(), act: null, said: { id: 'slideOpen', t: 0 }, pin: null, per: 1,
})
/** done with it, on their own way again (those who stood aside for them still wait till they're by) */
export const doneAtDoor = (w: DoorWalk) => w.pass.step === 'done' || (w.pass.step === 'away' && w.pass.turned <= 0 && w.pass.beat < 0)
/** at it: a hand on it or on its way there, or in the way through it (not waiting for someone else's) */
export const workingDoor = (w: DoorWalk | null | undefined) => !!w && (w.pass.step === 'open' || w.pass.step === 'through' || w.pass.step === 'turn' || w.pass.step === 'shut')
/** gone from it: what they had of it let go of; shut after them, if they've left it open with no one else there and it wasn't theirs to leave */
export function leaveDoor(w: DoorWalk | null | undefined) {
  if (!w) return
  const l = LIVE[w.door], i = l.at.indexOf(w)
  if (i >= 0) l.at.splice(i, 1)
  const lets = letGo(w.pass)
  if (lets !== null) leafLet(l.leaf, l.at.length || stays(l) ? lets : 0)
  // (and their body out of it, their hand off it: doorHands' own, on their figure)
  const ud = w.who.userData as { pin?: Pin; act?: Said }
  if (ud.act === w.said) ud.act = undefined
  if (ud.pin && ud.pin === w.pin) ud.pin = undefined
  w.pin = null
  w.grip = 0; w.act = null; w.turns = false; w.hold = Infinity
}
/** this far off (the figures' measure), they're not at it yet */
export const DOOR_FROM = 2.4
/** (stood before it, or on their own way again: from wherever they are now, no quicker than they'd step there) */
function stood(w: DoorWalk, there: boolean, dt: number) {
  if (there !== w.there) {
    w.there = there; w.rest.copy(w.off); w.by = 0; w.sv = 0
    const root = LIVE[w.door].root
    w.span = Math.max(0.2, (1.5 * w.rest.length()) / (SIDE_V * (root ? root.getWorldScale(HERE).x : 1)))
    if (there && root) w.slide = root.worldToLocal(w.who.getWorldPosition(HERE)).z
  }
  w.by = Math.min(1, w.by + dt / w.span)
}
const HERE = new THREE.Vector3()
/** whether they're in the way of whoever comes through it: no further than this outside its posts (the figures' measure) */
const IN_WAY = 0.11
const inWay = (l: Live, who: THREE.Object3D) => !!l.root && Math.abs(l.root.worldToLocal(who.getWorldPosition(HERE)).z) < DOORS[l.id].way / 2 + IN_WAY
const soft = (k: number) => k * k * (3 - 2 * k)
/** how round one going through is, and how far either side of its line the leaves and the posts come (the figures' measure) */
const ROUND = 0.29, THICK = 0.06
/** how short of it one `aside` of the middle of a way through (`way` wide) has to stay, not to be in its post: nothing, as good as in the middle */
export function shortOf(way: number, aside: number) {
  const in2 = Math.max(0, way / 2 - Math.abs(aside)), r = Math.min(ROUND, way / 2 - 0.02)
  return in2 >= r ? -Infinity : THICK + Math.sqrt(r * r - in2 * in2)
}
/** a load's front this far off it as it's stood before it; how near where they stop they're turned square to it; from how far off where they stop they make for its pull's side */
const LOAD_GAP = 0.012, SQUARE = 0.3, NEARS = 0.5
/** as quick as this (the figures' measure a second) they're walking up to it */
const WALKS = 0.35
/** how quick they step back off it from a shoulder or an elbow to it (the figures' measure a second) */
const NEAR_V = 0.6
const HAND = { along: 0, out: 0 }, OUT = new THREE.Vector3(), ALONG = new THREE.Vector3(), Q = new THREE.Quaternion()
/**
 * A frame of someone's way through a door: `toPane` how far on along their way its plane is (the figures' measure; under 0: past it), `dt` the game's. `was`: what this gave them the frame before
 * (none: they've just come to it). Turned back on their way, or done and at it again, it's begun afresh.
 */
export function goThrough(was: DoorWalk | null | undefined, door: DoorId, inward: boolean, who: THREE.Object3D, toPane: number, dt: number, how: How = PLAIN): DoorWalk {
  const l = LIVE[door], d = doorFor(door, how.size)
  let w = was
  if (w && (w.door !== door || w.inward !== inward || w.who !== who || (w.pass.step === 'done' && toPane > 0.2))) { leaveDoor(w); w = null }
  w ??= newWalk(door, inward, who)
  if (w.pass.step === 'done') { leaveDoor(w); stood(w, false, dt); return w }
  if (!l.at.includes(w)) l.at.push(w)
  if (how.back) { l.back = who; l.since = 0 } else if (l.back === who) l.back = null
  const p = w.pass, full = how.hands === 'full', load = full ? how.load ?? 0 : 0
  const open = how.open ?? motionOf(full ? 'shoveDoor' : 'slideOpen'), shut = how.shut ?? motionOf(full ? 'shoveDoor' : 'slideShut')
  // (item 2045: a cap's peak before their face: that much further off it, both sides)
  const more = load ? 0 : how.more ?? 0, yet = how.yet ?? 0
  const toStop = toPane + yet - (load ? load + d.pull.out + LOAD_GAP : (inward ? d.stop.out : d.stop.in) + more)
  if (dt > 1e-6) { if (w.seen) w.pace += (Math.max(0, w.toStop - toStop) / dt - w.pace) * Math.min(1, dt * 6); w.walks = w.pace > WALKS }
  w.seen = l.frame
  w.toStop = toStop
  w.toPast = Math.min(toPane + yet + (inward ? d.past.in : d.past.out) + more, how.left ?? Infinity)
  // (their way done here: not turned back to it, they'll be off some other)
  if (p.step === 'away' && how.left !== undefined && how.left < 0.02) p.turned = 0
  othersAt(w, l.at, w.sees)
  if (l.other) w.sees.taken = true
  const s = w.sees, leaf = l.leaf
  handOn(d, !inward, leaf.k, HAND)
  s.toSide = w.there && p.step === 'wait' ? Math.abs((load ? 0 : standFor(d, !inward, 'open', HAND.along, full ? undefined : how.free)) - w.slide) : 0
  s.toStop = w.toStop; s.toPast = w.toPast; s.open = leaf.k; s.shutting = leaf.to === 0; s.kept = stays(l); s.wide = load > 0 || !!how.broad; s.goesAt = d.goes
  const had = p.has, working = p.step === 'open' || p.step === 'shut'
  const r = passStep(p, s, open, shut, working ? dt / d.weight : dt, w.does)
  if (r.at !== null) {
    if (!had) { sounds(l, r.does === 'open', runs(r.does === 'open' ? open : shut, d.weight)); note(door, `${r.does} in hand`, leaf.k) }
    leafHeld(leaf, r.at, dt); l.held = true; w.last = r.at
  }
  if (r.lets !== null) { leafLet(leaf, r.lets, r.v); l.held = true; w.last = leaf.k; note(door, `${r.does} let go`, leaf.k) }
  w.hold = r.hold === 'stop' ? Math.max(0, w.toStop - r.short) : r.hold === 'past' ? Math.max(0, w.toPast) : Infinity

  // where they stand, and how they're turned
  const before = p.step === 'come' || p.step === 'wait' || p.step === 'open' || (p.step === 'through' && r.u >= 0), within = before ? !inward : inward
  const does = p.step === 'turn' || p.step === 'shut' ? 'shut' : r.u >= 0 ? r.does : 'open'
  const k = !p.has && r.u > gripsOf(does === 'open' ? open : shut).on ? w.last : leaf.k
  handOn(d, within, k, HAND, does)
  // (which hand: on the pull's side of them, or the one with nothing in it)
  const near = handFor(d, within, does)
  w.side = full ? near : how.free ?? near
  // (those coming up to it from the side, out of the way of whoever's coming through it as they are: where they are)
  const line = p.step === 'come' && r.aside && (w.there || inWay(l, who))
  // (coming up to it, theirs to open: to its pull's side as they come, not a step aside once they've stopped)
  const nears = p.step === 'come' && !line && w.toStop < NEARS && !s.ahead && !s.busy && !s.taken && leaf.k < 0.3
  // (out before it they've all the floor to stand aside on, in behind it as much as there is)
  const aside = -d.opens * (within ? d.room.in : d.aside)
  const stands = line ? aside : p.step === 'wait' || nears ? (r.aside ? aside : standFor(d, within, 'open', HAND.along, w.side)) : p.step === 'open' || p.step === 'shut' || p.step === 'turn'
    ? standFor(d, within, does, HAND.along, w.side) : 0
  // (what they carry's front, swung along with it, does it for them: they're stood where they are; shutting it, their elbow at its edge)
  const swung = full && p.step === 'shut' ? ELBOW.round * r.grip : 0
  const wants = load && (nears || p.step === 'open' || (p.step === 'wait' && !r.aside)) ? 0 : full && p.step === 'shut' && within ? elbowed(door, k, Math.cos(ELBOW.round)) : stands
  // (stood there from the moment they stop before it, wherever their way has bent off to: to the side for the pull, a shoulder's or an elbow's breadth nearer)
  stood(w, line || nears || p.step === 'wait' || p.step === 'open' || p.step === 'turn' || p.step === 'shut' || (p.step === 'away' && Number.isFinite(w.hold)), dt)
  if (w.there) {
    const back = before ? (load ? load + d.pull.out + LOAD_GAP : (inward ? d.stop.out : d.stop.in) + more) + (line || nears ? w.toStop - yet : 0) : (inward ? d.past.in : d.past.out) + more
    // (from the leaf's own face on that side)
    const face = within ? -d.back : d.pull.out, nearer = full && !load && p.step === 'open' ? (back - face - SHOULDERED.from) * r.grip : swung ? (back - face - ELBOW.from) * r.grip : 0
    w.near = nearer > w.near ? nearer : Math.max(nearer, w.near - dt * NEAR_V)
    w.stand = (within ? -1 : 1) * (back - w.near)
    sidle(w, wants, dt)
  }

  const root = l.root
  w.act = null; w.grip = 0; w.turns = false
  if (!root) return w
  root.updateWorldMatrix(true, false)
  root.getWorldQuaternion(Q)
  OUT.set(l.out, 0, 0).applyQuaternion(Q); ALONG.set(0, 0, 1).applyQuaternion(Q)
  w.into.copy(OUT).multiplyScalar(within ? 1 : -1)
  // (item 2045: over from the side they had its pull from to the middle of the way before they're in it: gone on still off to the side, their shoulder was in the leaf's end or the post,
  // and at the front door (shopFront's DOOR_R) they were held back before it and then put past it in a frame)
  if (p.step === 'through' && toPane > 0) w.hold = Math.min(w.hold, Math.max(0, toPane - shortOf(d.way, (w.rest.dot(ALONG) * (1 - soft(w.by))) / root.getWorldScale(HERE).x)))
  // (none of it with both full)
  if (!full && r.grip > 0) {
    // (and as far off that as the motion's own has their hand: along to the side the leaf's going, up, and out)
    const off = (does === 'open' ? open : shut).touch
    w.grip = r.grip; w.at.set(l.out * HAND.out, d.pull.up, HAND.along)
    if (off) { w.at.x += l.out * off[2]; w.at.y += off[1]; w.at.z += d.opens * (does === 'open' ? 1 : -1) * off[0] }
    root.localToWorld(w.at)
  }
  if (r.u >= 0) {
    const a = w.said
    // (across themselves, with the one that's free, less of it: turned half side on to it, their weight over to the side was their head into it)
    a.id = full ? 'shoveDoor' : r.does === 'open' ? 'slideOpen' : 'slideShut'; a.t = r.u; a.amp = d.weight * (full || w.side === near ? 1 : 0.55)
    // (their arms full: by the side of them that's to the leaf, turned along it: their weight off it, their head well clear of it)
    a.side = full ? ((d.opens * (inward ? -1 : 1) * (r.does === 'open' ? 1 : -1)) as 1 | -1) : w.side
    w.act = a
  }
  // (square to it before it and in the way through it; turned back round to it to shut it by the side it's slid off to, its pull coming into their sight; and on round to where they're going)
  const on = inward ? -1 : 1
  if (p.step === 'come' && !line ? w.toStop < SQUARE : w.there) {
    w.turns = true
    // (both hands full, it's their shoulder to it, side on; or what they carry's front swung along with it)
    let round = full ? swung : Math.PI * r.turned
    if (full && does === 'open' && load) round = Math.asin(Math.min(0.6, (d.run * Math.max(0, w.last - p.from) * (p.has ? 1 : Math.max(0, r.grip))) / load))
    if (full && !load && p.step === 'open') round = SHOULDERED.round * r.grip
    if (p.step === 'away' && how.on && how.on.lengthSq() > 1e-6) {
      // (away again: from facing it on round to their way, the short way)
      const from = Math.atan2(-on * OUT.x, -on * OUT.z), to = Math.atan2(how.on.x, how.on.z), by = Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - r.turned)
      w.face.set(Math.sin(from + by), 0, Math.cos(from + by))
    } else w.face.copy(OUT).multiplyScalar(on * Math.cos(round)).addScaledVector(ALONG, d.opens * Math.sin(round)).setY(0).normalize()
    // (that hand's shoulder round to it, and after it as it goes; across themselves, with the one that's free, further)
    if (!full && w.grip > 0) { const by = roundTo(within, w.side, w.side === near, HAND.along, w.slide) * w.grip; w.face.multiplyScalar(Math.cos(by)).addScaledVector(ALONG, Math.sin(by)).normalize() }
  }
  if (p.step === 'done') leaveDoor(w)
  return w
}
// ---- along a way

const A = new THREE.Vector3(), B = new THREE.Vector3(), WAY_ON = new THREE.Vector3()
const MET = { at: 0, inward: false }
/** where along `path` (points in `par`'s frame) it goes through a door's way through (in its lengths) and which way, the next of them from `from` on (a step before it, at the least: one's still at it
 * a little past it), into MET, the way on past it into WAY_ON (the world's); false: it doesn't */
function meets(l: Live, path: readonly THREE.Vector3[], par: THREE.Object3D, from: number): boolean {
  const root = l.root!, half = DOORS[l.id].way / 2 + 0.12
  let s = 0
  for (let i = 1; i < path.length; i++) {
    const len = path[i].distanceTo(path[i - 1])
    if (s + len >= from && len > 1e-6) {
      root.worldToLocal(par.localToWorld(A.copy(path[i - 1]))); root.worldToLocal(par.localToWorld(B.copy(path[i])))
      const a = A.x * l.out, b = B.x * l.out
      if (a > 0 !== b > 0) {
        const k = a / (a - b)
        if (s + len * k >= from && Math.abs(A.z + (B.z - A.z) * k) < half) {
          MET.at = s + len * k; MET.inward = a > 0
          // (on from there: round the next bend of it, if that's near; else straight on)
          const j = i < path.length - 1 && len * (1 - k) < 1.2 ? i + 1 : i
          par.localToWorld(WAY_ON.copy(path[j])).sub(par.localToWorld(A.copy(path[j - 1]))).setY(0)
          return true
        }
      }
    }
    s += len
  }
  return false
}
const ON_HOW: How = { hands: 'free' }
/**
 * Whoever goes along a way (`path`, points in the frame they walk in; `d` how far along it they are): whichever of `doors` it goes through, opened and shut by them as they come to it. They're to go no
 * further on along it this frame than `hold` / `per` (its lengths). Null: they're at none of them (`was` left). `ahead`: so much short of it yet, whatever they've to do first; `par`: the frame the
 * way's in, if it's not theirs
 */
export function doorOnWay(was: DoorWalk | null | undefined, doors: readonly DoorId[], who: THREE.Object3D, path: readonly THREE.Vector3[], d: number, dt: number, how: How = PLAIN, ahead = 0, par: THREE.Object3D | null = who.parent): DoorWalk | null {
  if (par) for (const id of doors) {
    const l = LIVE[id]
    if (!l.root) continue
    // (near it at all?)
    who.getWorldPosition(A); l.root.worldToLocal(A)
    if (Math.abs(A.x) > DOOR_FROM + 1 || Math.abs(A.z) > DOOR_FROM + 1) continue
    // (the figures' measure to the way's: the door's own frame's in the figures')
    const per = par.getWorldScale(B).x / l.root.getWorldScale(A).x
    if (!meets(l, path, par, d - DOOR_FROM / per)) continue
    const to = (MET.at - d) * per
    if (Math.abs(to + ahead) > DOOR_FROM) continue
    ON_HOW.yet = ahead
    ON_HOW.hands = how.hands; ON_HOW.load = how.load; ON_HOW.left = how.left; ON_HOW.open = how.open; ON_HOW.shut = how.shut; ON_HOW.free = how.free; ON_HOW.back = how.back; ON_HOW.size = how.size; ON_HOW.broad = how.broad
    ON_HOW.on = how.on ?? WAY_ON
    const w = goThrough(was, id, MET.inward, who, to, dt, ON_HOW)
    w.per = per
    return w
  }
  leaveDoor(was)
  return null
}
/** one with both hands full, in through it, their elbow back at its edge to shut it: how far round (radians), how far from its face the middle of them is (their weight on their feet), how far out
 * their elbow is from that, the furthest they go along with it (the figures' measure) */
const ELBOW = { round: 0.8, from: 0.2, out: 0.3, room: 0.19 }
/** where along the wall they are with their elbow at its edge, `k` of its way open */
const elbowed = (door: DoorId, k: number, c: number) => {
  const d = DOORS[door], at = edgeAlong(d) + d.opens * (d.run * k - ELBOW.out * c)
  return Math.max(-ELBOW.room, Math.min(ELBOW.room, at))
}

// ---- on the one who's going through it

const V = new THREE.Vector3(), O = new THREE.Vector3()
/** where they stand this frame: `p`, where their way has them (in the frame they walk in, `par`), moved to where they're to be at the door (as high as it was) */
export function doorPlace(w: DoorWalk | null | undefined, par: THREE.Object3D, p: THREE.Vector3) {
  const root = w && LIVE[w.door].root
  if (!w || !root) return p
  if (!w.there && w.by > 0.999) { w.slid = 0; w.off.set(0, 0, 0); return p }
  const l = LIVE[w.door], y = p.y
  par.localToWorld(O.copy(p))
  V.set(0, 0, 0)
  if (w.there) { root.worldToLocal(V.copy(O)); V.x = l.out * w.stand; V.z = w.slide; root.localToWorld(V).sub(O).setY(0).multiplyScalar(soft(w.by)) }
  V.addScaledVector(w.rest, 1 - soft(w.by))
  w.slid = V.distanceTo(w.off); w.off.copy(V)
  p.copy(par.worldToLocal(O.add(V))); p.y = y
  return p
}
/** which way they're to face for it (a yaw in the frame they walk in), or null: their own */
export function doorYaw(w: DoorWalk | null | undefined, par: THREE.Object3D): number | null {
  if (!w?.turns) return null
  par.worldToLocal(V.copy(w.face).add(O.setFromMatrixPosition(par.matrixWorld)))
  return Math.atan2(V.x, V.z)
}
/** (the middle of a hand whose bone isn't in it, found the once: every vertex of its figure's gone through for it) */
const PALMS = new WeakMap<THREE.Object3D, THREE.Vector3>()
function palmOf(o: THREE.Object3D, hand: THREE.Object3D, middleOf: (o: THREE.Object3D, hand: THREE.Object3D) => THREE.Vector3) {
  let v = PALMS.get(hand)
  if (!v) PALMS.set(hand, (v = middleOf(o, hand)))
  return v
}
/** one of the staff's figures: their hand put on it (now, and last of all in their own frame: scene/people/pinnedHand), their body in it. `middleOf`: the middle of a hand whose bone isn't in it (the owner's, staff/Boss's drawnCentre) */
export function doorHands(o: THREE.Object3D, w: DoorWalk | null | undefined, pin: Pin, middleOf?: (o: THREE.Object3D, hand: THREE.Object3D) => THREE.Vector3): boolean {
  const ud = o.userData as { pin?: Pin; act?: Said }
  if (!w || (!w.act && w.grip <= 0)) {
    if (ud.pin === pin) ud.pin = undefined
    if (w && ud.act === w.said) ud.act = undefined
    return false
  }
  if (w.act) ud.act = w.act
  if (w.grip > 0) {
    pin.side = w.side > 0 ? -1 : 1; pin.k = w.grip; pin.at.copy(w.at); pin.into = w.into
    ud.pin = w.pin = pin
    const right = w.side > 0, hand = o.getObjectByName(right ? 'handL' : 'handR') ?? o.getObjectByName(right ? 'BossHandL' : 'BossHandR')
    pin.palm = middleOf && hand ? palmOf(o, hand, middleOf) : null
    pinAgain(hand, pin)
  } else if (ud.pin === pin) ud.pin = undefined
  return true
}
/** both of them done with their hands on something: a pin of one's own */
export const newPin = (): Pin => ({ side: 1, at: new THREE.Vector3(), k: 0, palm: null, arm: true })
/** what the owner does at a door (`id`), its numbers changed in place: never bent to it. His head's bigger than theirs: his brow was in the leaf as he had hold of its pull; (item 2045) upright it still was,
 * a little: where the others bow to it he leans back from it as far, his chin up (`BACK`: so much of their bow; no further than `UP`) */
export function unbent(id: CrewMotionId | undefined, a: Acting): Acting {
  if (id === 'slideOpen' || id === 'slideShut') { if (a.nod > 0) a.nod *= -BACK.nod; if (a.hn > 0) a.hn = -Math.min(UP, a.hn * BACK.hn) }
  return a
}
const BACK = { nod: 1.3, hn: 2.2 } as const, UP = 0.14
export type DoorMotion = Extract<CrewMotionId, 'slideOpen' | 'slideShut' | 'shoveDoor'>
