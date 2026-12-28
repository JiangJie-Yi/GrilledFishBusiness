/**
 * (item 2034, the owner's 「門口名人簽名是漸進式獲得」; and the 「要符合邏輯」 of item 2036) A piece for the wall by the way in on its way from a customer to the owner: whose, which, where the
 * paper and the pen are as they write on it at their own place and hand it over (worked out from the bar's clock alone, so their hands (scene/people/FolkFigure's
 * `dash`) and what's drawn (guestbar/signHeld) are never apart). One at a time: a night has one at the most (game/play/wallFame). It's the shop's already
 * (app/domains/wallFame): nothing's lost if they never get to finish it. And which of those sat down is a name, for the staff to whisper about.
 */
import * as THREE from 'three'
import type { FameHow, FameId } from '@/data/wallFame'
import { newBeat, newPen, penAt, pressAt, signBeat, signGoesTo, signPlan, WAITS, type Plan, type Spot } from '@/game/guests/signing'
import { keep } from '@/game/system/hotKeep'
import { SHOP } from '@/game/world/shopState'
import type { DashHand } from '@/scene/people/FolkFigure'
import { atHisFire, ROOM_K } from '@/shops/grill/bar'
import { CORK_NOTES, noteSize, SIGNS_GROW, WALL_PIECES } from '@/shops/grill/decor/wallPhotos'
import { RAIL, railBy } from '@/shops/grill/roasting/lipPlan'
import { coatSound } from '@/shops/grill/sounds/restroomSound'
import { laidSound } from '@/shops/grill/till/tillSounds'
import type { GiftSeat } from './parcelGift'
import type { Shown } from './seats'

export type Signing = {
  id: number; piece: FameId; plan: Plan
  /** to be begun yet; at it; given (their part's over, it's on the rail for him) */
  stage: 'due' | 'on' | 'given'
  t0: number; seat: GiftSeat | null
  /** how far into it it was a frame ago; how long it's been held up, him away from his fire; since when they've sat on to be asked (the bar's clock) */
  was: number; waited: number; since: number | null
  /** how high the rail is over the bar's top there (0: none, it's laid on the bar) */
  rail: number
  /** as big as it is there (the bar's units: its width, its height) */
  w: number; h: number
  told: Set<SignNews>
}
/** the owner's asked for one; their word's to be said; it's set on the rail, their hands are off it; they've gone without finishing it; all of it's gone */
export type SignNews = 'asks' | 'says' | 'laid' | 'given' | 'lost' | 'gone'
export const SIGNING = keep(import.meta.hot, 'SIGNING', { now: null as Signing | null, clock: 0, looked: 0,
  /** who of the floor's staff speaks up when he's not there to */
  by: 'owner',
  /** those sat at the bar now; asked of each once, as they've sat down: whether they're a name, for one of the staff (`by`) to whisper about (app/domains/wallFame's) */
  sat: new Set<number>(), known: null as ((id: number, by: string) => void) | null, asked: new Set<number>(),
  heard: new Set<(what: SignNews, s: Signing) => void>() })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __signing: SIGNING })
export const onSigning = (f: (what: SignNews, s: Signing) => void) => { SIGNING.heard.add(f); return () => { SIGNING.heard.delete(f) } }
const tell = (what: SignNews, s: Signing) => { if (!s.told.has(what)) { s.told.add(what); SIGNING.heard.forEach((f) => f(what, s)) } }

/** its size on the wall (the bar's units) */
export function wallSize(piece: FameId): [number, number] {
  const n = CORK_NOTES.find((x) => x.id === piece), p = WALL_PIECES.find((x) => x.id === piece), k = (ROOM_K * SIGNS_GROW) / 1000
  const [w, h] = n ? noteSize(n) : p ? [p.rect[2], p.rect[3]] : [200, 200]
  return [w * k, h * k]
}
/** the most of the bar's edge it takes before them, between it and what they've eaten off */
const ROOM = [0.155, 0.17] as const
/** one for `id` to write and give as they're done; false, another's still under way */
export function bringSigning(id: number, piece: FameId, how: FameHow) {
  if (SIGNING.now) return false
  const [w, h] = wallSize(piece), k = Math.min(1, ROOM[0] / w, ROOM[1] / h)
  SIGNING.now = { id, piece, plan: signPlan(how), stage: 'due', t0: 0, was: 0, waited: 0, since: null, seat: null, rail: 0, w: w * k, h: h * k, told: new Set() }
  return true
}

// ---- where it is (the bar's frame, from their place's middle: over the bar toward the kitchen, up from its top, its far edge tipped down)
type At = readonly [lay: number, up: number, tip: number]
/** leant on the bar's edge to write on, over their chopsticks, short of their plate: its foot this far out on the bar, how steep it stands */
const FOOT = -0.303, SLOPE = 0.36
const OUT: At = [-0.07, 0.27, 0.42], LAP: At = [-0.41, -0.05, -0.2]
/** and as they bow over it, further out from them: their chest came up to it, and their hands were pushed off its sides */
const BOW_OUT = 0.05
/** set down on the bar where there's no rail behind it (as the present for him: ./parcelGift) */
const BARE = [0.215, 0.003] as const
function spotOf(s: Signing, at: Spot): At {
  if (at === 'desk') return [FOOT + (s.h / 2) * Math.cos(SLOPE), 0.006 + (s.h / 2) * Math.sin(SLOPE), -SLOPE]
  if (at === 'out') return OUT
  if (at === 'lap') return LAP
  const lay = s.rail ? RAIL.lay : BARE[0], up = s.rail ? s.rail + 0.003 : BARE[1]
  // (down behind it on the owner's side)
  return at === 'rail' ? [lay, up, 0] : [lay + 0.15, up - 0.24, 0.9]
}
const BEAT = newBeat(), PEN = newPen(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), S = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
/** how far in it is (s, the bar's clock) */
export const signedFor = (s: Signing, now: number) => (s.stage === 'due' ? 0 : now - s.t0)
/** its beat now (read before the next is asked for) */
export const signNow = (s: Signing, now: number) => signBeat(s.plan, signedFor(s, now), BEAT)
/** the paper's frame (the bar's) as it is `now`, into `m`: its picture up (+y), its top toward the owner (+z), its right toward the writer's right (-x); false, it's not to be seen */
export function signAt(s: Signing, now: number, m: THREE.Matrix4) {
  if (!s.seat || s.stage === 'due') return false
  const b = signNow(s, now), a = spotOf(s, b.a), c = spotOf(s, b.b), { mid, lay } = s.seat, k = b.k
  // (up out of a lap, or from behind the rail, first and over only then; off the rail over its edge and down; up over the rail's edge and onto it)
  const under = b.a === 'under' || b.a === 'lap', down = b.b === 'under', over = under ? k ** 2.4 : down ? 1 - (1 - k) ** 2.4 : k, high = under ? 1 - (1 - k) ** 2 : down ? k * k : b.a === 'rail' ? k * k : k
  const arc = b.a === 'rail' && b.b === 'desk' ? 0.075 : b.b === 'rail' && b.a === 'out' ? 0.07 : 0.015
  P.copy(mid).addScaledVector(lay, a[0] + (c[0] - a[0]) * over + BOW_OUT * b.bow).setY(s.seat.top + a[1] + (c[1] - a[1]) * high + arc * Math.sin(Math.PI * k) * (under || down ? 0 : 1) - 0.03 * b.bow)
  Q.setFromAxisAngle(Y, Math.atan2(lay.x, lay.z)).multiply(T.setFromAxisAngle(X, a[2] + (c[2] - a[2]) * k + 0.12 * b.bow))
  m.compose(P, Q, S.setScalar(Math.max(0.001, b.big)))
  return true
}
/** the pen on it (the paper's frame): its tip; the way up it from there */
export const PEN_LEANS = new THREE.Vector3(-0.42, 0.78, -0.46).normalize()
/** how far up it from its tip it's held, and the middle of the hand from there */
const GRIP = 0.036, PALM = new THREE.Vector3(-0.008, 0.012, -0.012)
export function penTip(s: Signing, write: number, out: THREE.Vector3) {
  penAt(s.plan.how, write, PEN)
  return out.set((0.5 - PEN.u) * s.w, 0.0015 + 0.014 * PEN.up, (0.5 - PEN.v) * s.h)
}

// ---- their hands
const M = new THREE.Matrix4(), TIP = new THREE.Vector3(), SIDE = new THREE.Vector3(), BOTH = { at: new THREE.Vector3(), bow: 0, face: 0, out: 0 }, HAND: DashHand = { out: 0, held: false, tip: 0, at: new THREE.Vector3(), look: new THREE.Vector3(), both: BOTH }
export function signHand(id: number, now: number): DashHand | null {
  const s = SIGNING.now
  if (!s || s.id !== id || s.stage !== 'on' || !s.seat || !signAt(s, now, M)) return null
  const { frame } = s.seat, b = BEAT, side = s.w / 2 + 0.006, press = s.plan.how === 'press'
  // (their right on its side that's to their right (their figure's -x), and off to the pen, or flat on the board; the left on the other, a little up it as it's written on)
  SIDE.set(-side, 0.014, -s.h * 0.1)
  if (b.pen > 0) {
    if (press) TIP.set(0, 0.016 + 0.06 * (1 - pressAt(b.write)), 0)
    else penTip(s, b.write, TIP).addScaledVector(PEN_LEANS, GRIP).add(PALM)
    SIDE.lerp(TIP, b.pen).setY(SIDE.y + 0.03 * Math.sin(Math.PI * b.pen))
  }
  frame.localToWorld(HAND.at.copy(SIDE).applyMatrix4(M))
  frame.localToWorld(BOTH.at.set(side, 0.014, s.h * (-0.1 + 0.2 * b.pen)).applyMatrix4(M))
  if (b.pen > 0.5 && !press) penTip(s, b.write, TIP).applyMatrix4(M)
  else TIP.setFromMatrixPosition(M)
  frame.localToWorld(HAND.look.copy(TIP))
  HAND.out = b.right; HAND.held = b.held
  BOTH.out = b.left; BOTH.bow = b.bow; BOTH.face = b.face
  return HAND
}

// ---- the turn
/** how much of the rail it wants either side of its middle */
const RAIL_SIDE = 0.1
const HEARD = new THREE.Vector3()
/** where it is, in the world (for its sounds) */
const heardAt = (s: Signing, spot: Spot) => { const [l, u] = spotOf(s, spot), { frame, mid, lay, top } = s.seat!; return frame.localToWorld(HEARD.copy(mid).addScaledVector(lay, l).setY(top + u)) }
/** a customer sat, done and their mouth wiped, this frame (`now` the bar's clock): true while they've one to write or give, and are at it: not up to go yet */
export function signTurn(id: number, seat: () => GiftSeat | null, now: number): boolean {
  const s = SIGNING.now
  if (!s || s.id !== id || s.stage === 'given') return false
  if (s.stage === 'due') {
    s.seat = seat()
    if (!s.seat) return false
    // (a board's asked for, and handed up to them, by him: sat on a little for him to be back at his fire; he's longer than that, they're off, and it's told of after)
    if (s.plan.asked && !atHisFire()) {
      if (now - (s.since ??= now) < WAITS) return true
      SIGNING.now = null
      tell('lost', s)
      return false
    }
    s.rail = railBy(s.seat, RAIL_SIDE)
    s.stage = 'on'
    s.t0 = now
    if (!s.plan.asked) coatSound(heardAt(s, 'lap'))
  }
  const t = now - s.t0, p = s.plan
  if (p.asked && t >= 0.15) tell('asks', s)
  if (t >= p.says) tell('says', s)
  if (t >= p.lays && !s.told.has('laid')) { laidSound(heardAt(s, 'rail')); tell('laid', s) }
  if (t < p.over) return true
  s.stage = 'given'
  tell('given', s)
  return false
}
/** once a frame, before the customers are gone over: the one at it gone, or taken from their stool, half way; his taking it off the rail; and any just sat down
 * looked at, whether they're a name (`by`, who of the staff would say so) */
export function signSweep(shown: readonly Shown[], now: number, by: string) {
  SIGNING.clock = now
  SIGNING.by = by
  const s = SIGNING.now, ms = performance.now(), { sat, asked } = SIGNING
  if (ms - SIGNING.looked > 700) {
    SIGNING.looked = ms
    sat.clear()
    for (const x of shown) if (x.phase === 'sit') sat.add(x.id)
    for (const id of asked) if (!sat.has(id)) asked.delete(id)
    for (const id of sat) if (!asked.has(id)) { asked.add(id); SIGNING.known?.(id, by) }
  }
  if (!s) return
  if (s.stage !== 'due') {
    // (not held out to nobody, nor off the rail but by him: held up till he's at his fire)
    const t = now - s.t0, to = signGoesTo(s.plan, t, s.was, atHisFire(), s.waited)
    s.t0 += t - to; s.waited += t - to; s.was = to
  }
  // (the shop shut with it on the rail still: he has it from there, to be hung (./wallRound))
  if (s.stage === 'given') { if (now - s.t0 >= s.plan.gone || (!SHOP.open && !SHOP.leaving)) { SIGNING.now = null; tell('gone', s) } return }
  const x = shown.find((y) => y.id === s.id)
  if (x?.phase === 'sit' || (s.stage === 'due' && x && x.phase !== 'leave')) return
  SIGNING.now = null
  tell('lost', s)
}
