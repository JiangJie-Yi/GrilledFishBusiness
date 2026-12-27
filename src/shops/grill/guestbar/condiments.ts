/**
 * (item 1870, the owner's 「醬料感的吊架欠缺設計感，以及我沒甚麼看到有客人在使用」) The soy pot and the seven-spice jar taken up off their shelf by a customer as they
 * eat, a little poured into their soy dish or shaken over their food, and set back down in their holes (game/guests/condiments: who, which, its beats).
 * Kept here: whose hand each is in, where it is as it goes (worked out from the clock alone, so the hand (scene/people/FolkFigure's `dash`) and the vessel
 * (roasting/barTableware's CondimentsHeld) are never apart), what falls out of it. One of a kind to two places: the other waits for it.
 */
import * as THREE from 'three'
import { DASH_DONE, DASH_S, dashBeat, dashOf, newBeat, SHAKES, type Condiment, type Dash } from '@/game/guests/condiments'
import { isChild } from '@/data/guests'
import { chopsOut, CHOP_HOLDS, DRINK_DUE } from '@/game/guests/chopHold'
import { HANDS_BUSY } from '@/game/guests/pastime'
import { gasshoOn } from '@/game/guests/pairTalk'
import { keep } from '@/game/system/hotKeep'
import { shareOf } from '@/game/service/closeUp'
import { SHOP } from '@/game/world/shopState'
import { DASHING, EAT_PHASE, FED, GRILL_COUNTERS, SIDE_EATING, SOY_DISH_AT } from '@/shops/grill/bar'
import type { DashHand } from '@/scene/people/FolkFigure'
import type { Shown } from './seats'

/** where each stands in its shelf's frame (blender/barsetting.py's COND: the shelf's top 0.178 up, each sunk in its hole till its side's held) */
export const COND_AT: Readonly<Record<Condiment, readonly [number, number, number]>> = { soy: [0.04, 0.1655, -0.0515], spice: [-0.04, 0.1605, -0.0515] }
/** the model of each, and the jar's cap's hinge (barsetting.py's SPICE_HINGE), how far it's flipped open */
export const COND_MODEL: Readonly<Record<Condiment, string>> = { soy: 'BarShoyu', spice: 'BarShichimi' }
export const CAP_OPEN = 1.95
/** how far up out of its hole before it goes anywhere; how high its way over arcs */
// (over their drink stood on that side, the 2 l of tea 31 cm tall: soonest at its highest)
const LIFT = 0.105, ARC = 0.085
/** where it pours from (its own frame), how far it's tipped for it, how high over what it's poured on, how much it's shaken */
const POURS: Readonly<Record<Condiment, { from: THREE.Vector3; tip: number; over: number; shake: number }>> = {
  soy: { from: new THREE.Vector3(0, 0.055, -0.037), tip: 1.02, over: 0.06, shake: 0 },
  spice: { from: new THREE.Vector3(0, 0.049, 0), tip: 2.35, over: 0.105, shake: 0.016 },
}
/** the hand on each: how far up it, how far out from its middle (a mitten's a good deal bigger than either: its face just on it, the vessel seen by it) */
const GRIP: Readonly<Record<Condiment, readonly [number, number]>> = { soy: [0.05, 0.07], spice: [0.044, 0.063] }

/** which shelf a place reaches: the one in the gap it shares (closeUp's shareOf), known by the gap's first place (every shelf's key; barTableware's `base + j`) */
const SHELF_OF: number[] = []
{ let first = 0; for (const c of GRILL_COUNTERS) { for (let n = 0; n < c.seats; n++) SHELF_OF.push(first + shareOf(c.seats, n)); first += c.seats } }
export const shelfOf = (seat: number) => SHELF_OF[seat] ?? 0

type Held = { id: number; seat: number; shelf: number; plan: Dash; t0: number; k: number; /** where it's poured, in its shelf's frame */ to: THREE.Vector3
  /** its frame as it is (the shelf's), its turn about its own up as it pours */ m: THREE.Matrix4; yaw: number; from: number; hand: THREE.Vector3; beat: ReturnType<typeof newBeat> }
export const CONDIMENTS = keep(import.meta.hot, 'CONDIMENTS', {
  /** each shelf's frame in the world (barTableware keeps it, as the baskets') */
  shelf: new Map<number, THREE.Matrix4>(),
  /** those up in a hand, by shelf and kind */
  held: new Map<string, Held>(),
  /** who's poured soy into their dish so far (it's in it from then), and who's going to */
  poured: new Set<number>(), will: new Set<number>(),
  /** (in development: how many times each was used, so far, and by how many different customers who ate) */
  used: { soy: 0, spice: 0, ids: [] as number[], ate: [] as number[] },
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __condiments: CONDIMENTS })
export const heldKey = (shelf: number, kind: Condiment) => `${shelf}|${kind}`
/** as many of a kind up at once as there are drawn (CondimentsHeld) */
export const HELD_MOST = 3

const M = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), QT = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1)
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
/** `a` brought to within half a turn of `by` */
const near = (a: number, by: number) => { while (a - by > Math.PI) a -= 2 * Math.PI; while (by - a > Math.PI) a += 2 * Math.PI; return a }
/** the hand's side of it: as it's taken off the shelf, in from its customer's side of the shelf; as it pours, behind it, away from what it's poured on */
const TAKE = Math.atan2(0.5, -0.86)
/** how far a hand tips over with what it holds (rad) */
const WRIST = 1.02

/** where one is at `k` of its way (its `m`), and the hand on it (`hand`), in its shelf's frame */
export function place(h: Held, k: number) {
  const { kind } = h.plan, P = POURS[kind], home = COND_AT[kind], b = dashBeat(k, h.beat), [gy, gr] = GRIP[kind]
  h.k = k
  const yaw = h.yaw * b.over, tip = P.tip * b.tip, shake = b.pour >= 0 ? P.shake * Math.max(0, Math.sin(b.pour * SHAKES * 2 * Math.PI)) : 0
  Q.setFromAxisAngle(Y, yaw).multiply(QT.setFromAxisAngle(X, -tip))
  // (over what it's poured on: its spout's lip `over` it, its foot from there as it's tipped at the end of its way)
  const full = QT.setFromAxisAngle(Y, h.yaw).multiply(QA.setFromAxisAngle(X, -P.tip * Math.max(b.tip, 0)))
  W.copy(P.from).applyQuaternion(full).negate().add(h.to)
  // (upright as it comes over it, held higher: let down to it as it's tipped)
  W.y += P.over + shake + 0.1 * (1 - b.tip)
  // (down to it late: past their drink by then)
  const y = home[1] + LIFT * b.up
  V.set(home[0], y, home[2]).lerp(W, b.over)
  V.y = y + (W.y - y) * b.over ** 3 + ARC * Math.sin(Math.PI * b.over ** 0.75) * (1 - b.tip)
  h.m.compose(V, Q, ONE)
  // (the hand: its side of it turned from its customer's to behind it, tipped with it but no further than the wrist goes: the jar turned over, the hand
  // went round over it to its far side, its mouth hidden in it)
  const side = h.from + (0 - h.from) * b.over
  Q.setFromAxisAngle(Y, yaw).multiply(QT.setFromAxisAngle(X, -Math.min(tip, WRIST)))
  h.hand.set(0, gy, 0).applyMatrix4(h.m).add(V.set(Math.sin(side) * gr, 0, Math.cos(side) * gr).applyQuaternion(Q))
}
const QA = new THREE.Quaternion()
/** one taken up, to be poured at `to` (its shelf's frame) */
export function newHeld(id: number, seat: number, shelf: number, plan: Dash, t0: number, to: THREE.Vector3): Held {
  // (their right, and toward them: they're on the side of the shelf it's poured at; +x the customer's left)
  const from = near(TAKE * (to.x > COND_AT[plan.kind][0] ? 1 : -1), 0), yaw = near(Math.atan2(-0.62, -0.78), from)
  const h: Held = { id, seat, shelf, plan, t0, k: 0, to, m: new THREE.Matrix4(), yaw, from, hand: new THREE.Vector3(), beat: newBeat() }
  place(h, 0)
  return h
}

/** let go of what `id` has (up off their stool, gone): back in its hole */
export function dashEnd(id: number) {
  if (!DASHING.has(id)) return
  DASHING.delete(id)
  for (const [key, h] of CONDIMENTS.held) if (h.id === id) CONDIMENTS.held.delete(key)
}
/** once a frame, before the customers are gone over: those up on their feet or gone let go of theirs; each one's place now */
export function dashSweep(shown: readonly Shown[], now: number) {
  for (const h of CONDIMENTS.held.values()) {
    const s = shown.find((x) => x.id === h.id)
    if (!s || s.phase !== 'sit' || now < h.t0) dashEnd(h.id)
  }
  if (CONDIMENTS.poured.size + CONDIMENTS.will.size > 60) for (const set of [CONDIMENTS.poured, CONDIMENTS.will]) for (const id of set) if (!shown.some((s) => s.id === id)) set.delete(id)
}
/**
 * A customer sat at their place, this frame (`now` the bar's clock; `orders` what they've ordered; `plate` and `side` where their food is, in the world):
 * whether they take one up, and theirs on through it. Once a meal, a bite or two into something it goes with, their hands free of all else, their
 * chopsticks laid down first (as for a sip), and it on its shelf; true while it's under way
 */
export function dashTurn(s: Shown, now: number, orders: readonly string[] | undefined, plate: () => THREE.Vector3 | null, side: () => THREE.Vector3 | null): boolean {
  const C = CONDIMENTS
  if (DASHING.has(s.id)) {
    for (const h of C.held.values()) {
      if (h.id !== s.id) continue
      const k = (now - h.t0) / DASH_S
      if (k >= DASH_DONE && h.plan.to === 'dish') C.poured.add(s.id)
      if (k < 1) return true
    }
    dashEnd(s.id)
    return false
  }
  if (!orders?.length || s.dashed) return false
  const fed = FED.has(s.id), sides = SIDE_EATING.has(s.id)
  if (s.dash === undefined) {
    s.dash = dashOf(s.id, orders, isChild(s.id))
    if (s.dash?.to === 'dish') C.will.add(s.id)
  }
  if (!fed && !sides) return false
  if (import.meta.env?.DEV && !C.used.ate.includes(s.id)) C.used.ate.push(s.id)
  const p = s.dash
  if (!p || s.wipeAt || SHOP.hurry || s.sipAt !== undefined || s.soupSipAt !== undefined || s.toast || (HANDS_BUSY.get(s.id) ?? 0) > 0 || gasshoOn(s.gassho, performance.now())) return false
  if (fed ? (EAT_PHASE.get(s.id) ?? 0) < p.at : (s.sideAt ??= now) + 1.2 > now) return false
  const shelf = shelfOf(s.seat), key = heldKey(shelf, p.kind), frame = C.shelf.get(shelf)
  if (!frame || C.held.has(key)) return false
  let out = 0
  for (const h of C.held.values()) if (h.plan.kind === p.kind) out++
  if (out >= HELD_MOST) return false
  const to = p.to === 'dish' ? SOY_DISH_AT.get(s.seat) ?? null : fed ? plate() : side() ?? plate()
  if (!to) return false
  if (chopsOut(CHOP_HOLDS.get(s.id))) { DRINK_DUE.add(s.id); return false }
  const at = to.clone().applyMatrix4(M.copy(frame).invert())
  // (the dish's well; the food's top on its plate)
  at.y += p.to === 'dish' ? 0.012 : 0.022
  const h = newHeld(s.id, s.seat, shelf, p, now, at)
  C.held.set(key, h)
  DASHING.add(s.id)
  s.dashed = true
  if (import.meta.env?.DEV) { C.used[p.kind]++; C.used.ids.push(s.id) }
  return true
}
/** each one up in a hand put where it is now (before the customers' figures are drawn, and again before it's drawn itself: the same clock, the same place) */
export function dashPlace(now: number) { for (const h of CONDIMENTS.held.values()) place(h, Math.min(1, (now - h.t0) / DASH_S)) }

/** the hand's part of it for their figure this frame: null, at nothing */
export function dashHand(id: number, now: number, out: DashHand): DashHand | null {
  if (!DASHING.has(id)) return null
  for (const h of CONDIMENTS.held.values()) {
    if (h.id !== id) continue
    const f = CONDIMENTS.shelf.get(h.shelf)
    if (!f) return null
    place(h, Math.min(1, Math.max(0, (now - h.t0) / DASH_S)))
    out.at.copy(h.hand).applyMatrix4(f)
    out.look.copy(h.beat.over > 0.4 ? h.to : h.hand).applyMatrix4(f)
    out.out = h.beat.hand
    out.held = h.beat.held
    out.tip = h.beat.tip * (h.plan.kind === 'soy' ? 0.55 : 1)
    return out
  }
  return null
}
/** whether there's soy in the dish of the one sat at it: poured, or not one who pours their own (theirs is there from when they sat, as it was) */
export const soyIn = (id: number) => !CONDIMENTS.will.has(id) || CONDIMENTS.poured.has(id)
