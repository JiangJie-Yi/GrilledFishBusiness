/**
 * (item 1870, the owner's 「醬料感的吊架欠缺設計感，以及我沒甚麼看到有客人在使用」; item 1967, his 「增加芥末選項，並優化美感…很少有用掛的」) The soy pitcher, the gourd of seven spice
 * and the wasabi's little spoon taken up off their tray on the rail by a customer as they eat: a little poured into their soy dish or shaken over their food, a dab of
 * wasabi let down in the soy and stirred round; and set back on the tray (game/guests/condiments: who, which, its beats). Kept here: whose hand each is in, where it is
 * as it goes (worked out from the clock alone, so the hand (scene/people/FolkFigure's `dash`) and the vessel (condimentsHeld) are never apart), what falls out of it.
 * One of a kind to two places: the other waits for it.
 */
import * as THREE from 'three'
import { dashBeat, dashesOf, dashSeconds, doneAt, HOT_AFTER, newBeat, SHAKES, STIRS, type Condiment, type Dash } from '@/game/guests/condiments'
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

/** (item 1967) the tray (blender/barsetting.py's TRAY): half as long and half as deep as it is, its floor's height; its own frame's origin its foot's middle, on the bar between
 * the two places (+x the customer's left, -z toward them) */
export const TRAY = { hx: 0.1075, hz: 0.0375, floor: 0.0045 } as const
/** (item 2012, the owner's picture of a customer's sleeve drawn out over the whole of their plate to the soy on the rail, 「手臂短短的是本遊戲的風格取向」) where the tray stands on the bar: between
 * the two it's shared by, this side of what they eat and drink, how far up off the top (as the drawers' runners: clear of the wood) and its lay; a short arm from either of them */
export const TRAY_AT = { up: 0.0008, lay: -0.29 } as const
/** where each stands on it: the soy to the customer's left, the low pot of wasabi in the middle, the gourd to their right */
export const COND_AT: Readonly<Record<Condiment, readonly [number, number, number]>> = { soy: [0.058, TRAY.floor, 0], wasabi: [0, TRAY.floor, 0], spice: [-0.058, TRAY.floor, 0] }
/** the pitcher stood with its spout to the tray's near corner on its own side, its handle to the far one, clear of the pot next to it (its label then to the places and to the kitchen) */
export const SOY_TURN = -Math.PI / 4
const RESTS: Readonly<Record<Condiment, number>> = { soy: SOY_TURN, spice: 0, wasabi: 0 }
/** the model of each, and the gourd's stopper's hinge (barsetting.py's SPICE_HINGE), how far it's flipped open */
export const COND_MODEL: Readonly<Record<Condiment, string>> = { soy: 'BarShoyu', spice: 'BarShichimi', wasabi: 'BarWasabiSpoon' }
export const CAP_OPEN = 1.95
/** how far up off the tray before it goes anywhere; how high its way over arcs */
const LIFT = 0.07, ARC = 0.045
/** where it pours from (its own frame), how far it's tipped for it, how high over what it's poured on, how much it's shaken */
const POURS: Readonly<Record<'soy' | 'spice', { from: THREE.Vector3; tip: number; over: number; shake: number }>> = {
  soy: { from: new THREE.Vector3(0, 0.0585, -0.0455), tip: 0.98, over: 0.06, shake: 0 },
  spice: { from: new THREE.Vector3(0, 0.0605, 0), tip: 2.35, over: 0.105, shake: 0.016 },
}
/** the hand on each: how far up it, how far out from its middle (a mitten's a good deal bigger than either: its face just on it, the vessel seen by it); on the spoon, how far up its
 * handle, its end in the hand */
const GRIP: Readonly<Record<Condiment, readonly [number, number]>> = { soy: [0.043, 0.068], spice: [0.041, 0.062], wasabi: [0.066, 0.012] }
export const gripOf = (kind: Condiment, out: THREE.Vector3) => out.set(0, kind === 'wasabi' ? GRIP.wasabi[0] : 0.03, 0)

/** (item 1967) the spoon: its scoop's place in the heap (from the pot's foot's middle), the way its handle leans there, held up over it, and let down in the soy (toward the right hand that has
 * it) */
export const SPOON_IN = new THREE.Vector3(0.004, 0.0325, -0.004)
const UP = new THREE.Vector3(0, 1, 0)
const lean = (x: number, y: number, z: number) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize())
export const SPOON_REST = lean(0.22, 0.78, -0.58)
const SPOON_UP = [lean(-0.14, 0.93, -0.34), lean(0.14, 0.93, -0.34)] as const, SPOON_DOWN = [lean(-0.3, 0.8, -0.52), lean(0.3, 0.8, -0.52)] as const
/** where the dab's let go of, from what it's let down on (the dish's middle: in by its rim; the food's: out by its side), and how big a round it's stirred in */
export const DAB_AT: Readonly<Record<'dish' | 'plate', readonly [number, number]>> = { dish: [0.011, -0.007], plate: [-0.034, -0.018] }

/** which shelf a place reaches: the one in the gap it shares (closeUp's shareOf), known by the gap's first place (every shelf's key; barTableware's `base + j`) */
const SHELF_OF: number[] = []
{ let first = 0; for (const c of GRILL_COUNTERS) { for (let n = 0; n < c.seats; n++) SHELF_OF.push(first + shareOf(c.seats, n)); first += c.seats } }
export const shelfOf = (seat: number) => SHELF_OF[seat] ?? 0

type Held = { id: number; seat: number; shelf: number; plan: Dash; t0: number; k: number; /** in their left hand: the tray's on that side of them */ left: boolean; /** where it's poured, in its tray's frame */ to: THREE.Vector3
  /** its frame as it is (the tray's), its turn about its own up as it pours; where it pours from (its own frame) */ m: THREE.Matrix4; yaw: number; from: number; lip: THREE.Vector3
  hand: THREE.Vector3; beat: ReturnType<typeof newBeat> }
export const CONDIMENTS = keep(import.meta.hot, 'CONDIMENTS', {
  /** each tray's frame in the world (barTableware keeps it, as the baskets') */
  shelf: new Map<number, THREE.Matrix4>(),
  /** those up in a hand, by tray and kind */
  held: new Map<string, Held>(),
  /** who's poured soy into their dish so far (it's in it from then), and who's going to */
  poured: new Set<number>(), will: new Set<number>(),
  /** (item 1967) the places with a dab of wasabi in their soy, or by their food, how much of one, and whose: till their dish is taken (GuestBar3D says which have soy in, a bit a place) */
  dabs: new Map<number, { id: number; big: number; to: 'dish' | 'plate'; at: THREE.Vector3 }>(), ver: 0,
  /** (in development: how many times each was used, so far, by how many different customers who ate, and how many took too much of the wasabi) */
  used: { soy: 0, spice: 0, wasabi: 0, hot: 0, ids: [] as number[], ate: [] as number[] },
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __condiments: CONDIMENTS })
export const heldKey = (shelf: number, kind: Condiment) => `${shelf}|${kind}`
/** as many of a kind up at once as there are drawn (CondimentsHeld) */
export const HELD_MOST = 3

const M = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), QT = new THREE.Quaternion(), QA = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1)
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
/** `a` brought to within half a turn of `by` */
const near = (a: number, by: number) => { while (a - by > Math.PI) a -= 2 * Math.PI; while (by - a > Math.PI) a += 2 * Math.PI; return a }
const ease = (k: number) => k * k * (3 - 2 * k)
/** the hand's side of it: as it's taken off the tray, in from its customer's side of it (before it, not between it and the next one); as it pours, behind it, away from what it's poured on */
const TAKE = Math.atan2(0.3, -0.95)
/** how far a hand tips over with what it holds (rad) */
const WRIST = 1.02

/** where one is at `k` of its way (its `m`), and the hand on it (`hand`), in its tray's frame */
export function place(h: Held, k: number) {
  const { kind } = h.plan, home = COND_AT[kind], b = dashBeat(k, h.beat, kind), [gy, gr] = GRIP[kind]
  h.k = k
  if (kind === 'wasabi') { placeSpoon(h); return }
  const P = POURS[kind], rest = RESTS[kind]
  const yaw = rest + (h.yaw - rest) * b.over, tip = P.tip * b.tip, shake = b.pour >= 0 ? P.shake * Math.max(0, Math.sin(b.pour * SHAKES * 2 * Math.PI)) : 0
  Q.setFromAxisAngle(Y, yaw).multiply(QT.setFromAxisAngle(X, -tip))
  // (over what it's poured on: its spout's lip `over` it, its foot from there as it's tipped at the end of its way)
  const full = QT.setFromAxisAngle(Y, h.yaw).multiply(QA.setFromAxisAngle(X, -P.tip * Math.max(b.tip, 0)))
  W.copy(P.from).applyQuaternion(full).negate().add(h.to)
  // (upright as it comes over it, held higher: let down to it as it's tipped)
  W.y += P.over + shake + 0.1 * (1 - b.tip)
  overTo(home[0], home[1] + LIFT * b.up, home[2], b.over, b.tip)
  h.m.compose(V, Q, ONE)
  // (the hand: its side of it turned from its customer's to behind it, tipped with it but no further than the wrist goes: the jar turned over, the hand
  // went round over it to its far side, its mouth hidden in it)
  const side = h.from * (1 - b.over)
  Q.setFromAxisAngle(Y, yaw).multiply(QT.setFromAxisAngle(X, -Math.min(tip, WRIST)))
  h.hand.set(0, gy, 0).applyMatrix4(h.m).add(V.set(Math.sin(side) * gr, 0, Math.cos(side) * gr).applyQuaternion(Q))
}
const late = (k: number) => k * k
/** `V`: on the way over from its place on the tray (`x`, `y`, `z`) to `W`, `over` of it: down to it late, past what stands on the bar by then (item 2012: along the bar before them first, and in over
 * their food after: their drink stands just past the tray) */
function overTo(x: number, y: number, z: number, over: number, tip: number) {
  V.set(x + (W.x - x) * (1 - late(1 - over)), y, z + (W.z - z) * late(over))
  V.y = y + (W.y - y) * over ** 3 + ARC * Math.sin(Math.PI * over ** 0.75) * (1 - tip)
}
/** (item 1967) the spoon: dug into the wasabi and turned, up out of it with a dab on it, over to their soy, let down in it by its rim and stirred round (or the dab wiped off by their food), and
 * back into the pot. A light thing: held at its handle's end, its scoop going where it's wanted, the hand over it */
function placeSpoon(h: Held) {
  const b = h.beat, home = COND_AT.wasabi, dig = Math.sin(Math.PI * b.dig), stir = h.plan.to === 'dish' ? 1 : 0
  const [dx, dz] = DAB_AT[h.plan.to]
  // (round from where the dab was let go of, and back to it)
  const on = b.pour < 0 ? (b.tip > 0.5 && h.k > 0.6 ? 1 : 0) : ease(Math.min(1, Math.max(0, (b.pour - 0.2) / 0.78))), a = stir * STIRS * 2 * Math.PI * on, c = Math.cos(a), s = Math.sin(a)
  const wipe = stir ? 0 : 0.012 * Math.sin(Math.PI * 2 * on)
  W.set(h.to.x + dx * c - dz * s + wipe, h.to.y + 0.007 + 0.085 * (1 - b.tip), h.to.z + dx * s + dz * c)
  const x = home[0] + SPOON_IN.x + 0.006 * Math.sin(Math.PI * 2 * b.dig) * (1 - b.up), y = home[1] + SPOON_IN.y - 0.005 * dig + LIFT * b.up, z = home[2] + SPOON_IN.z + 0.004 * dig
  overTo(x, y, z, b.over, b.tip)
  const own = h.left ? 1 : 0
  Q.copy(SPOON_REST).slerp(SPOON_UP[own], b.up).slerp(SPOON_DOWN[own], b.tip)
  // (twisted in the fingers as it digs)
  Q.multiply(QT.setFromAxisAngle(Y, 0.7 * dig))
  h.m.compose(V, Q, ONE)
  h.hand.set(0, GRIP.wasabi[0], 0).applyMatrix4(h.m).add(V.set(h.left ? 0.35 : -0.35, 0.45, -0.8).multiplyScalar(GRIP.wasabi[1]))
}
/** one taken up, to be poured at `to` (its tray's frame) */
export function newHeld(id: number, seat: number, shelf: number, plan: Dash, t0: number, to: THREE.Vector3): Held {
  // (their own side of it, and toward them: they're on the side of the tray it's poured at; +x the customer's left. Item 2012: had with the hand on the tray's side of them)
  const left = to.x < 0
  const take = TAKE * (to.x > COND_AT[plan.kind][0] ? 1 : -1), from = near(take - RESTS[plan.kind], 0), yaw = near(Math.atan2(left ? 0.62 : -0.62, -0.78), RESTS[plan.kind] + from)
  const h: Held = { id, seat, shelf, plan, t0, k: 0, left, to, m: new THREE.Matrix4(), yaw, from, lip: plan.kind === 'wasabi' ? new THREE.Vector3() : POURS[plan.kind].from, hand: new THREE.Vector3(), beat: newBeat() }
  place(h, 0)
  return h
}

/** let go of what `id` has (up off their stool, gone): back on its tray */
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
  // (item 1967: a dab by their food eaten with it by the time they're up)
  for (const [n, d] of CONDIMENTS.dabs) if (d.to === 'plate' && !shown.some((s) => s.id === d.id && s.phase === 'sit')) { CONDIMENTS.dabs.delete(n); CONDIMENTS.ver++ }
  if (CONDIMENTS.poured.size + CONDIMENTS.will.size > 60) for (const set of [CONDIMENTS.poured, CONDIMENTS.will]) for (const id of set) if (!shown.some((s) => s.id === id)) set.delete(id)
}
/** (item 1967) the places whose dish has soy in it now (GuestBar3D, as it changes; a bit a place): a dab of wasabi in it is gone with it */
export function soySet(mask: number) {
  for (const [n, d] of CONDIMENTS.dabs) if (d.to === 'dish' && !(mask & (1 << n))) { CONDIMENTS.dabs.delete(n); CONDIMENTS.ver++ }
}
/**
 * A customer sat at their place, this frame (`now` the bar's clock; `orders` what they've ordered; `plate` and `side` where their food is, in the world):
 * whether they take one up, and theirs on through it. Each once a meal, a bite or two into something it goes with, their hands free of all else, their
 * chopsticks laid down first (as for a sip), and it on its tray; true while it's under way
 */
export function dashTurn(s: Shown, now: number, orders: readonly string[] | undefined, plate: () => THREE.Vector3 | null, side: () => THREE.Vector3 | null): boolean {
  const C = CONDIMENTS
  if (DASHING.has(s.id)) {
    for (const h of C.held.values()) {
      if (h.id !== s.id) continue
      const { kind, to, hot } = h.plan, k = (now - h.t0) / dashSeconds(kind)
      if (k >= doneAt(kind)) {
        if (kind === 'soy' && to === 'dish') C.poured.add(s.id)
        if (kind === 'wasabi' && C.dabs.get(s.seat)?.id !== s.id) { C.dabs.set(s.seat, { id: s.id, big: hot ? HOT_BIG : 1, to, at: dabbedAt(h) }); C.ver++ }
      }
      if (k < 1) return true
      // (item 1967: more than they can stand: it goes up their nose with the next bite)
      if (hot) s.hotAt = now + HOT_AFTER
    }
    dashEnd(s.id)
    return false
  }
  if (!orders?.length) return false
  const fed = FED.has(s.id), sides = SIDE_EATING.has(s.id)
  if (s.dashes === undefined) {
    s.dashes = dashesOf(s.id, orders, isChild(s.id))
    if (s.dashes.some((d) => d.kind === 'soy' && d.to === 'dish')) C.will.add(s.id)
  }
  if (!fed && !sides) return false
  if (import.meta.env?.DEV && !C.used.ate.includes(s.id)) C.used.ate.push(s.id)
  const n = s.dashN ?? 0, p = s.dashes[n]
  if (!p || s.wipeAt || SHOP.hurry || s.sipAt !== undefined || s.soupSipAt !== undefined || s.toast || (HANDS_BUSY.get(s.id) ?? 0) > 0 || gasshoOn(s.gassho, now * 1000)) return false
  if (fed ? (EAT_PHASE.get(s.id) ?? 0) < p.at : (s.sideAt ??= now) + 1.2 + 2.6 * n > now) return false
  const shelf = shelfOf(s.seat), key = heldKey(shelf, p.kind), frame = C.shelf.get(shelf)
  if (!frame || C.held.has(key)) return false
  let out = 0
  for (const h of C.held.values()) if (h.plan.kind === p.kind) out++
  if (out >= HELD_MOST) return false
  const to = p.to === 'dish' ? SOY_DISH_AT.get(s.seat) ?? null : fed ? plate() : side() ?? plate()
  if (!to) return false
  if (chopsOut(CHOP_HOLDS.get(s.id))) { DRINK_DUE.add(s.id); return false }
  const at = to.clone().applyMatrix4(M.copy(frame).invert())
  // (the dish's well; the food's top on its plate, or for a dab by it the plate itself)
  at.y += p.to === 'dish' ? 0.012 : p.kind === 'wasabi' ? 0.012 : 0.022
  const h = newHeld(s.id, s.seat, shelf, p, now, at)
  C.held.set(key, h)
  DASHING.add(s.id)
  s.dashN = n + 1
  s.sideAt = undefined
  if (import.meta.env?.DEV) { C.used[p.kind]++; if (p.hot) C.used.hot++; if (!C.used.ids.includes(s.id)) C.used.ids.push(s.id) }
  return true
}
/** how much bigger a dab too much of it is */
export const HOT_BIG = 1.75
/** where `h`'s dab was let go of, in the world */
function dabbedAt(h: Held) {
  const f = CONDIMENTS.shelf.get(h.shelf)!, [dx, dz] = DAB_AT[h.plan.to]
  return new THREE.Vector3(h.to.x + dx, h.to.y + (h.plan.to === 'dish' ? 0.001 : 0), h.to.z + dz).applyMatrix4(f)
}
/** each one up in a hand put where it is now (before the customers' figures are drawn, and again before it's drawn itself: the same clock, the same place) */
const kOf = (h: Held, now: number) => Math.min(1, Math.max(0, (now - h.t0) / dashSeconds(h.plan.kind)))
export function dashPlace(now: number) { for (const h of CONDIMENTS.held.values()) place(h, kOf(h, now)) }

/** the hand's part of it for their figure this frame: null, at nothing */
export function dashHand(id: number, now: number, out: DashHand): DashHand | null {
  if (!DASHING.has(id)) return null
  for (const h of CONDIMENTS.held.values()) {
    if (h.id !== id) continue
    const f = CONDIMENTS.shelf.get(h.shelf)
    if (!f) return null
    place(h, kOf(h, now))
    out.at.copy(h.hand).applyMatrix4(f)
    out.look.copy(h.beat.over > 0.4 ? h.to : h.hand).applyMatrix4(f)
    out.out = h.beat.hand
    out.held = h.beat.held
    out.tip = h.plan.kind === 'wasabi' ? 0.5 * h.beat.tip : h.beat.tip * (h.plan.kind === 'soy' ? 0.55 : 1)
    out.back = 0
    out.left = h.left
    return out
  }
  return null
}
/** whether there's soy in the dish of the one sat at it: poured, or not one who pours their own (theirs is there from when they sat, as it was) */
export const soyIn = (id: number) => !CONDIMENTS.will.has(id) || CONDIMENTS.poured.has(id)
