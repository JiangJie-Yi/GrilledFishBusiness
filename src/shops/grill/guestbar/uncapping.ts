/**
 * (item 1947) A customer opening their bottle at their place (game/guests/uncap): when they do it, and where the bottle, its cap and their two hands are at each
 * moment of it (the bar's frame), worked out from the bar's clock alone, so what they hold and the hands on it are never apart: the bottle and the cap
 * drawn by labels' SeatDrink, the hands by their figure (FolkFigure's `dash`).
 */
import * as THREE from 'three'
import { chopsOut, CHOP_HOLDS, DRINK_DUE } from '@/game/guests/chopHold'
import { SIP_PARTS } from '@/game/guests/gulp'
import { gasshoOn } from '@/game/guests/pairTalk'
import { HANDS_BUSY } from '@/game/guests/pastime'
import { HANDS_DUE, UNCAP_AFTER, UNCAP_S, UNCAP_SIP, capKind, newUncap, opensAtPlace, uncapAt, uncapHeard } from '@/game/guests/uncap'
import type { DashHand } from '@/scene/people/FolkFigure'
import { WORKS } from '@/scene/people/homeworkPose'
import { DASHING, type DrinkId } from '@/shops/grill/bar'
import { cupped } from '@/shops/grill/dining/drinkKinds'
import { bottleSize } from '@/shops/grill/dining/drinkLine'
import { STAFF_SCALE } from './fixedSizes'
import { handEmpty } from './eating'
import type { Shown } from './seats'

/** a place's spots for it (the bar's frame): where the bottle stands, before its customer as it's opened (its foot), where its cap's laid; and the way to the customer's left */
export type CapSpots = { at: THREE.Vector3; near: THREE.Vector3; cap: THREE.Vector3; left: THREE.Vector3 }
/** the bar's frame, and each place's spots (GuestBar3D's) */
export const OPENING = { frame: null as THREE.Object3D | null, spots: [] as readonly CapSpots[] }

/** their drink's one they open themselves, and open: its cap lies by it; and shut still (one drunk from already, come back to after a reload, was opened) */
export const capOff = (s: Pick<Shown, 'drink' | 'drunk' | 'capAt'>) => !!s.drink && opensAtPlace(s.drink, cupped(s.drink)) && (s.capAt !== undefined || (s.drunk ?? 0) > 0)
export const capShut = (s: Pick<Shown, 'drink' | 'drunk' | 'capAt'>) => !!s.drink && opensAtPlace(s.drink, cupped(s.drink)) && s.capAt === undefined && !((s.drunk ?? 0) > 0)
/** a drink with something stood or laid beside it, where a cup would be (its cup, or its cap): a cup of water goes further out */
export const besideIt = (id: string) => cupped(id) || opensAtPlace(id, cupped(id))

/** how far into the first sip they are as the opening goes over into it: the hand on the bottle, not up off the bar with it yet (game/guests/gulp's first part) */
const SIP_FROM = SIP_PARTS[0] * 0.92
/** the toast gets this long to begin before they drink by themselves (s) */
const TOAST_WAIT = 2.5

/**
 * A customer sat at their place, this frame (`now` the bar's clock; `done`: done with their meal, getting up; `toast`: the one they came with has theirs, a
 * toast to come): whether they're at it, or about to be. Their hands free first, whatever's in them put by (HANDS_DUE, DRINK_DUE); then
 * straight on into the first sip, or, a toast to come, the bottle stood back at its place for it. `began` told the frame they begin, `heard` as it opens
 */
export function openTurn(s: Shown, now: number, done: boolean, toast: boolean, began: () => void, heard: (id: string, at: THREE.Vector3) => void): boolean {
  if (s.capAt !== undefined) {
    if (s.capDone) return false
    const t = now - s.capAt, kind = capKind(s.drink ?? '')
    HANDS_DUE.add(s.id)
    if (kind && !s.capHeard && t >= uncapHeard(kind)) { s.capHeard = true; const f = OPENING.frame, p = OPENING.spots[s.seat]; if (f && p) heard(s.drink!, f.localToWorld(AT.copy(p.near))) }
    if (t >= UNCAP_SIP && !s.capBack) {
      if (!toast) { openEnd(s); s.capFront = true; s.sipAt = now - SIP_FROM; return false }
      s.capBack = true
    }
    if (t < UNCAP_S) return true
    openEnd(s)
    s.sipNext = now + TOAST_WAIT
    return false
  }
  if (done || s.leaving || s.wipeAt || !capShut(s)) return false
  HANDS_DUE.add(s.id)
  if (chopsOut(CHOP_HOLDS.get(s.id)) || s.t < 4) DRINK_DUE.add(s.id)
  if (s.t < UNCAP_AFTER || s.sipAt !== undefined || s.soupSipAt !== undefined || s.toast || (HANDS_BUSY.get(s.id) ?? 0) > (WORKS.has(s.id) ? 1 : 0) || chopsOut(CHOP_HOLDS.get(s.id)) || !handEmpty(s.id) || gasshoOn(s.gassho, now * 1000)) return true
  s.capAt = now
  s.capDone = s.capBack = s.capHeard = false
  DASHING.add(s.id)
  began()
  return true
}
/** let go of, over or cut short (up off their stool): the cap lies where it's laid, the bottle at its place */
export function openEnd(s: Shown) {
  if (s.capAt === undefined || s.capDone) return
  s.capDone = true
  DASHING.delete(s.id)
}
/** the one they came with (`o`) has a drink of theirs too, and the two haven't toasted yet: a toast to come */
export const toastDue = (s: Pick<Shown, 'toasted'>, o: Pick<Shown, 'phase' | 'drink' | 'drunk' | 'wipeAt' | 'leaving'> | undefined) =>
  !!o && !s.toasted && o.phase === 'sit' && !!o.drink && (o.drunk ?? 0) < 1 && !o.wipeAt && !o.leaving

const B = newUncap(), AT = new THREE.Vector3(), OVER = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
/** how high the bottle's carried over what's on the bar on its way to before them; how high the cap's lifted off it */
const CARRY = 0.07, LIFT = 0.05
/** how far a lid tips up by the edge toward its customer (rad); how far the plug goes down */
const PEEL = 0.75, PRESS = 0.006

/** where the bottle's foot is and where its cap's (the cap's own: turned, tipped), `t` seconds into it */
function ways(t: number, id: DrinkId, p: CapSpots, back: boolean, bottle: THREE.Vector3, cap: THREE.Vector3) {
  const b = uncapAt(t, capKind(id) ?? 'screw', back, B), { lo } = bottleSize(id)
  bottle.lerpVectors(p.at, p.near, b.near)
  bottle.y += Math.sin(Math.PI * b.near) * CARRY
  cap.copy(bottle)
  cap.y += lo - PRESS * b.push + LIFT * b.up + 0.012 * b.peel
  if (b.over > 0) {
    // (off the bottle where it's held before them, whatever the bottle does since)
    cap.copy(p.near)
    cap.y += lo + LIFT * b.up + 0.012 * b.peel
    const y = cap.y
    cap.lerp(p.cap, b.over)
    cap.y = y + (p.cap.y - y) * b.over * b.over
  }
  return b
}
const BOTTLE = new THREE.Vector3(), CAP = new THREE.Vector3(), Q = new THREE.Quaternion()

/** the bottle and its cap put where they are this frame (`k` how far through a sip, -1 none): SeatDrink's */
export function placeOpening(s: Shown, now: number, k: number, id: DrinkId, bottle: THREE.Object3D, cap: THREE.Object3D | null) {
  const p = OPENING.spots[s.seat]
  if (!p) return
  if (s.capAt === undefined || s.capDone) {
    // (the first sip taken up from before them, the bottle down at its place after)
    bottle.position.copy(s.capFront && k >= 0 && k < 0.5 ? p.near : p.at)
    if (cap) { cap.position.copy(p.cap); cap.quaternion.identity() }
    return
  }
  const b = ways(now - s.capAt, id, p, !!s.capBack, BOTTLE, CAP)
  bottle.position.copy(BOTTLE)
  if (!cap) return
  cap.position.copy(CAP)
  cap.quaternion.setFromAxisAngle(p.left, PEEL * b.peel).multiply(Q.setFromAxisAngle(UP, b.turn))
}

const BOTH = { at: new THREE.Vector3(), bow: 0, face: 0, out: 0 }, HAND: DashHand = { out: 0, held: false, tip: 0, at: new THREE.Vector3(), look: new THREE.Vector3(), turn: 0, both: BOTH }
/** a mitten's half height, a grown-up's (the bar's metres): the hand on a cap this far over it, less what of the cap's in its palm */
const PALM = 0.0333, IN_PALM = 0.012
/** the right hand round a bottle in it: this far over its foot (labels' own way of holding it; not lower than FolkFigure's SIP_HAND_UP), for whoever's `size` */
const roundIt = (size: number) => Math.max(0.0636, 0.09 * STAFF_SCALE * size)
/** their two hands' part of it for their figure this frame (`size`: how big they are): null, none */
export function openHands(s: Shown, now: number, size: number): DashHand | null {
  const f = OPENING.frame, p = OPENING.spots[s.seat]
  if (s.capAt === undefined || s.capDone || !s.drink || !f || !p) return null
  const id = s.drink as DrinkId, { r, lo, hi } = bottleSize(id), b = ways(now - s.capAt, id, p, !!s.capBack, BOTTLE, CAP)
  const h = hi - lo, palm = PALM * size - Math.min(IN_PALM, h * 0.7)
  // (the right: round the bottle; up it to its cap; on the cap, off with it and down with it to the bar; and back round the bottle)
  OVER.copy(CAP).addScaledVector(UP, h + palm)
  HAND.at.copy(BOTTLE).addScaledVector(UP, roundIt(size))
  if (b.grasp > 0) { AT.copy(HAND.at); HAND.at.lerpVectors(OVER, AT, b.grasp); HAND.at.y += Math.sin(Math.PI * b.grasp) * 0.05 }
  else HAND.at.lerp(OVER, b.top)
  // (their eyes on the cap, then on the bottle)
  HAND.look.copy(CAP).lerp(BOTTLE, b.grasp)
  f.localToWorld(HAND.at)
  f.localToWorld(HAND.look)
  HAND.out = b.right
  HAND.held = b.held
  HAND.turn = b.wrist
  // (the left: on its side toward them and their left, low, under the right)
  BOTH.at.copy(BOTTLE).addScaledVector(p.left, r + 0.028 * size)
  BOTH.at.y += 0.012
  f.localToWorld(BOTH.at)
  BOTH.out = b.left
  return HAND
}
/** where the bottle is before them, for their hand to take it up from (the world's) */
export const nearOf = (seat: number, out: THREE.Vector3) => { const f = OPENING.frame, p = OPENING.spots[seat]; return f && p ? f.localToWorld(out.copy(p.near)) : null }
