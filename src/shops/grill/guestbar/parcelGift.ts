/**
 * (item 1979, the owner's 「有客人、好友贈與的一些小道具物件會放入」) A customer's present for the owner on its way over the bar: who has one, where it is as they hold
 * it out in both hands and set it down (worked out from the bar's clock alone, so their hands (scene/people/FolkFigure's `dash`) and the parcel
 * (guestbar/parcelHeld) are never apart), and it lying there till it's opened. One at a time: a day has one at the most (game/play/treasures). What's in it is
 * in the chest already (app/domains/treasures): nothing's lost if they never get to give it.
 */
import * as THREE from 'three'
import type { TreasureId } from '@/data/treasures'
import { GIVE, GIVE_S, giveBeat, newGive, parcelWay, PATIENCE } from '@/game/guests/parcel'
import { WAITS } from '@/game/guests/signing'
import { keep } from '@/game/system/hotKeep'
import type { DashHand } from '@/scene/people/FolkFigure'
import { atHisFire } from '@/shops/grill/bar'
import { RAIL, railBy } from '@/shops/grill/roasting/lipPlan'
import { coatSound } from '@/shops/grill/sounds/restroomSound'
import { laidSound } from '@/shops/grill/till/tillSounds'
import type { Shown } from './seats'

/** a customer's place as the bar has it (its frame): their place's middle, the way along the bar and the way over it, its top */
export type GiftSeat = { frame: THREE.Object3D; mid: THREE.Vector3; along: THREE.Vector3; lay: THREE.Vector3; top: number }
export type Parcel = {
  /** whose, what's in it, which of the four cloths */
  id: number; thing: TreasureId; cloth: 0 | 1 | 2 | 3
  /** to be given yet; being given; on the bar; opened */
  stage: 'due' | 'give' | 'set' | 'open'
  /** as it began to be given (the bar's clock); since it was set down, or opened (s) */
  t0: number; age: number
  /** since when they've sat on for him to be back at his fire (the bar's clock) */
  since?: number
  said: boolean; laid: boolean
  seat: GiftSeat | null
  /** where it's set down (over from their place's middle toward the kitchen, up from the bar's top); whether that's up on the rail */
  to: [number, number]; rail: boolean
}
export type ParcelNews = 'says' | 'laid' | 'opened' | 'lost' | 'gone'
/** the one there is; the bar's clock this frame (parcelSweep's); how long one's left on the bar before it opens by itself (s) */
export const PARCEL = keep(import.meta.hot, 'PARCEL', { now: null as Parcel | null, clock: 0, patience: PATIENCE.player as number, heard: new Set<(what: ParcelNews, p: Parcel) => void>() })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __parcel: PARCEL })
/** told as it goes: their word's to be said, it's on the bar, it's open (what's in it seen), it never got given, all of it's gone */
export const onParcel = (f: (what: ParcelNews, p: Parcel) => void) => { PARCEL.heard.add(f); return () => { PARCEL.heard.delete(f) } }
export const parcelTells = (what: ParcelNews, p: Parcel) => PARCEL.heard.forEach((f) => f(what, p))

/** one for `id` to give as they're done; false, another's still under way */
export function bringParcel(id: number, thing: TreasureId, cloth: Parcel['cloth']) {
  if (PARCEL.now) return false
  PARCEL.now = { id, thing, cloth, stage: 'due', t0: 0, age: 0, said: false, laid: false, seat: null, to: [SPOT[0], SPOT[1]], rail: false }
  return true
}
/** it's opened (a click, or left long enough) */
export function openParcel() {
  const p = PARCEL.now
  if (p?.stage !== 'set') return false
  p.stage = 'open'
  p.age = 0
  return true
}

// ---- where it is (the bar's frame, from their place's middle: over the bar toward the kitchen, up from its top)
/** set down on the bar, where there's no rail behind it: past their plate, between the soy and the soup, clear of the kitchen's edge. (Everywhere else up on the rail
 * along the owner's side, the step the food's handed over: behind the lattice under it, it was seen neither from the grill nor from over the whole shop) */
const SPOT = [0.215, 0] as const
/** how much of the rail it wants either side of its middle */
const SIDE = 0.12
/** a hand's middle on its side of it: how far out from its middle, how far up it (a mitten's face just on the cloth, its foot clear of the rail) */
const GRIP = [0.072, 0.042] as const
/** as big as it's drawn (its model's own metres to the bar's) */
export const PARCEL_K = 0.8
const BEAT = newGive(), WAY: [number, number] = [0, 0], P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), S = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
/** its frame (the bar's) as it is `now`, into `m`: false, it's not to be seen yet */
export function parcelAt(p: Parcel, now: number, m: THREE.Matrix4) {
  const s = p.seat
  if (!s || p.stage === 'due') return false
  const giving = p.stage === 'give'
  if (giving) giveBeat(Math.min(1, Math.max(0, (now - p.t0) / GIVE_S)), BEAT)
  else { BEAT.hand = 0; BEAT.held = false; BEAT.up = BEAT.over = BEAT.down = 1; BEAT.bow = 0 }
  parcelWay(BEAT, p.to, WAY)
  P.copy(s.mid).addScaledVector(s.lay, WAY[0]).setY(s.top + WAY[1])
  Q.setFromAxisAngle(Y, Math.atan2(s.lay.x, s.lay.z)).multiply(T.setFromAxisAngle(X, 0.16 * BEAT.bow + 0.1 * Math.sin(Math.PI * BEAT.over)))
  m.compose(P, Q, S.setScalar(PARCEL_K))
  return true
}

// ---- the giving
/** a customer sat, done and their mouth wiped, this frame (`now` the bar's clock): true while they've one to give, and are at it: not up to go yet */
export function parcelTurn(id: number, seat: () => GiftSeat | null, now: number): boolean {
  const p = PARCEL.now
  if (!p || p.id !== id || (p.stage !== 'due' && p.stage !== 'give')) return false
  if (p.stage === 'due') {
    p.seat = seat()
    if (!p.seat) return false
    // (it's held out to him: sat on a little for him to be back at his fire, as with a signed board (./signGift); he's longer than that, it's set on the rail for him)
    if (!atHisFire() && now - (p.since ??= now) < WAITS) return true
    const high = railBy(p.seat, SIDE)
    p.rail = high > 0
    p.to = p.rail ? [RAIL.lay, high] : [SPOT[0], SPOT[1]]
    p.stage = 'give'
    p.t0 = now
    coatSound(where(p))
  }
  const k = (now - p.t0) / GIVE_S
  if (!p.said && k >= GIVE.says) { p.said = true; parcelTells('says', p) }
  if (!p.laid && k >= GIVE.laid) { p.laid = true; laidSound(where(p)); parcelTells('laid', p) }
  if (k < 1) return true
  p.stage = 'set'
  p.age = 0
  return false
}
const HEARD = new THREE.Vector3()
/** where it's going to lie, in the world (for its sounds, the picture that comes up out of it) */
export function where(p: Parcel) {
  const s = p.seat!
  return s.frame.localToWorld(HEARD.copy(s.mid).addScaledVector(s.lay, p.to[0]).setY(s.top + p.to[1] + 0.04))
}
/** once a frame, before the customers are gone over: the one who has it up and gone without giving it, or taken from their stool half way */
export function parcelSweep(shown: readonly Shown[], now: number) {
  PARCEL.clock = now
  const p = PARCEL.now
  if (!p || (p.stage !== 'due' && p.stage !== 'give')) return
  const s = shown.find((x) => x.id === p.id)
  if (s?.phase === 'sit') return
  if (p.stage === 'due') { if (s && s.phase !== 'leave') return; PARCEL.now = null; parcelTells('lost', p) } else { p.stage = 'set'; p.age = 0 }
}

/** both hands on it for their figure this frame: null, they've nothing to do with it */
const M = new THREE.Matrix4(), BOTH = { at: new THREE.Vector3(), bow: 0, face: 0 }, HAND: DashHand = { out: 0, held: false, tip: 0, at: new THREE.Vector3(), look: new THREE.Vector3(), both: BOTH }
export function parcelHand(id: number, now: number): DashHand | null {
  const p = PARCEL.now
  if (!p || p.id !== id || p.stage !== 'give' || !p.seat || !parcelAt(p, now, M)) return null
  const { frame } = p.seat, up = GRIP[1] / PARCEL_K, side = GRIP[0] / PARCEL_K
  // (their right hand on its side that's to their right (their figure's -x), the left on the other)
  frame.localToWorld(HAND.at.set(-side, up, 0).applyMatrix4(M))
  frame.localToWorld(BOTH.at.set(side, up, 0).applyMatrix4(M))
  frame.localToWorld(HAND.look.setFromMatrixPosition(M))
  HAND.out = BEAT.hand
  HAND.held = BEAT.held
  BOTH.bow = BEAT.bow
  BOTH.face = BEAT.face
  return HAND
}
