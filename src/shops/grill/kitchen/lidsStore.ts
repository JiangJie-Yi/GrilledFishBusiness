// (item 1972) How the seasonings' lids are just now (game/service/ledgeLids has the rules and each one's way): on, hung, or somewhere between, in the owner's hands at his place (staff/Boss asks
// `lidsDue` with nothing else to do, then goes on with it by `lidsGo`, his hands by `lidsHands`), or by themselves with him away from it. Drawn by kitchen/LedgeLids.
import * as THREE from 'three'
import { LIDS_S, LIDS_WAIT, lidsAlone, lidsDown, lidsHand, lidsSettle, lidsUp, lidsUsed, lidsWanted } from '@/game/service/ledgeLids'
import { keep } from '@/game/system/hotKeep'
import { SHOP } from '@/game/world/shopState'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { OWNER_GRILL, SELF_GRILL } from '@/shops/grill/bar'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { counterSound } from '@/shops/grill/sounds/counterSound'

export const LIDS = keep(import.meta.hot, 'LIDS', {
  /** how far they're on (s into putting them on: 0 all hung .. LIDS_S all on); -1: not looked at yet */
  p: -1,
  /** to be on */
  want: false,
  /** by its own clock (s of the game): since when they've been to change, when his hands were last at it, when they were last let go of all hung; when the player last had one of the
   * seasonings in hand or pointed at it, and last used any of it; when the hours were last skipped over (the page opened) */
  clock: 0, since: 0, hisAt: -1e9, hungAt: -1e9, touchAt: -1e9, usedAt: -1e9, skippedAt: 0, minute: -1,
  /** the player using them just now: they come off the quicker */
  at: false,
  /** (item 2009) one of them pointed at to be taken up, or in hand: it's Roasting's own tag that's up over it */
  tagged: false,
  /** his hands on their way back to it, taken off it half way (0 as he comes back .. 1 at it) */
  near: 1,
  /** the ledge's frame, as they're drawn */
  group: null as THREE.Object3D | null,
  /** where his palms were as he began (their bones' parents' frame) */
  from: null as { r: THREE.Vector3; l: THREE.Vector3 } | null,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __lids: LIDS })

/** the hours skipped over (the game's minutes, from one frame to the next) */
const SKIPPED_MIN = 20
const target = () => (LIDS.want ? LIDS_S : 0)
const his = () => LIDS.clock - LIDS.hisAt < 0.25
/** there's something of it to do */
export const lidsDue = () => LIDS.p >= 0 && LIDS.p !== target()
/** he's in the middle of it */
export const lidsGoing = () => lidsDue() && his()
/** shut, his ways up for the night wait for it a while, as they do for the hood */
export const lidsHold = () => LIDS.want && lidsDue() && !SHOP.open && LIDS.clock - LIDS.since < LIDS_WAIT.shut

/** the player has one of the seasonings in hand, or points at it (`kind`; the dipper's not one of them): Roasting says so, each frame. Pointed at from across the room is only looked at */
export function lidsTouch(kind: string | undefined, inHand: boolean) {
  LIDS.tagged = !!kind
  if (kind && kind !== 'water' && (inHand || VIEW_NOW.id === 'grill')) LIDS.touchAt = LIDS.clock
}
const HURRY = 1.8
const AT = new THREE.Vector3()
/** on with it, `s` seconds; each heard as it's set down or let go of */
function on(s: number) {
  const was = LIDS.p, to = target()
  LIDS.p = to > was ? Math.min(to, was + s) : Math.max(to, was - s)
  if (LIDS.p === 0) LIDS.hungAt = LIDS.clock
  if (LIDS.group && (LIDS.want ? lidsDown(LIDS.p) > lidsDown(was) : lidsUp(LIDS.p) < lidsUp(was))) counterSound(LIDS.group.localToWorld(AT.set(0, 0.05, 0)), 'lid')
}
/** his hands on with it (his own pace's `dt`, 0 while he's turning round to it) */
export function lidsGo(dt: number) {
  if (!his()) { LIDS.from = null; LIDS.near = LIDS.p <= 0 || LIDS.p >= LIDS_S ? 1 : 0 }
  LIDS.hisAt = LIDS.clock
  if (LIDS.near < 1) LIDS.near = Math.min(1, LIDS.near + dt / 0.35)
  else on(dt * (LIDS.at ? HURRY : 1))
}
/** a frame of it: how they're to be, and by themselves with nobody to */
export function lidsTick(dt: number) {
  LIDS.clock += dt
  const now = minutesNow()
  if (LIDS.minute >= 0 && Math.abs(now - LIDS.minute) > SKIPPED_MIN) LIDS.skippedAt = LIDS.clock
  LIDS.minute = now
  const there = atHearth(), at = LIDS.at = OWNER_GRILL.over > 0 || SELF_GRILL.on || (!SHOP.open && there && OWNER_GRILL.lit) || LIDS.clock - LIDS.touchAt < 0.25
  if (at) LIDS.usedAt = LIDS.clock
  const skippedS = LIDS.clock - LIDS.skippedAt
  const want = lidsWanted({ open: SHOP.open, leaving: SHOP.leaving, lit: OWNER_GRILL.lit, used: lidsUsed({ at, there, leftS: LIDS.clock - LIDS.usedAt, skippedS }), minute: getClock().minute })
  if (want !== LIDS.want || !lidsDue()) LIDS.since = LIDS.clock
  LIDS.want = want
  if (lidsSettle({ seen: LIDS.p >= 0, at, his: his(), skippedS })) { LIDS.p = target(); LIDS.hungAt = -1e9; return }
  if (lidsDue() && !his() && lidsAlone({ p: LIDS.p, letGoS: LIDS.clock - LIDS.hisAt, waitedS: LIDS.clock - LIDS.since, at, open: SHOP.open })) on(dt * (at ? HURRY : 1))
}

const ease = (k: number) => k * k * (3 - 2 * k)
const V = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(), POS = [0, 0, 0, 0]
/** how each of his mittens lies at it (staff/Boss's gripTurn: scene/people/layHand): how much, its fingers' way (the world's, flat: into the fire), tipped down so far */
const lie = () => ({ k: 0, d: new THREE.Vector3(), tip: 0, up: false })
export const LIDS_LIE = { R: lie(), L: lie() }
/** how much either hand's at it (0..1): his sleeves out to it, how far he's bent over it */
export const lidsReach = (right: boolean) => lidsHand(LIDS.p, right, POS) * ease(LIDS.near)
/** how his hands lie this frame, before they're put there */
export function lidsLie() {
  if (!LIDS.group) return
  for (const right of [true, false]) {
    const l = right ? LIDS_LIE.R : LIDS_LIE.L
    l.k = lidsReach(right)
    l.tip = -POS[3]
    l.d.set(0, 0, -1).transformDirection(LIDS.group.matrixWorld)
  }
}
/** his two hands' bones just now, for their palms (drawn some way off them) to come from where they were as he began to the lids, and back to as they hang; the ledge's left is his left */
export function lidsHands(handR: THREE.Object3D, palmR: THREE.Vector3, handL: THREE.Object3D, palmL: THREE.Vector3, R: THREE.Vector3, L: THREE.Vector3) {
  const g = LIDS.group
  if (!g) return
  const palmNow = (h: THREE.Object3D, palm: THREE.Vector3) => palm.clone().multiply(h.scale).applyQuaternion(h.quaternion).add(h.position)
  LIDS.from ??= { r: palmNow(handR, palmR), l: palmNow(handL, palmL) }
  g.updateWorldMatrix(true, false)
  // (from its side as he began, or back to it, nearly done)
  const begun = LIDS.near < 1 || LIDS.want === LIDS.p < LIDS_S / 2
  for (const right of [true, false]) {
    const h = right ? handR : handL, palm = right ? palmR : palmL, k = lidsReach(right), par = h.parent!
    par.updateWorldMatrix(true, false)
    par.worldToLocal(g.localToWorld(W.set(POS[0], POS[1], POS[2])))
    O.copy(palm).multiply(h.scale)
    V.copy(begun ? (right ? LIDS.from.r : LIDS.from.l) : O).lerp(W, k)
    ;(right ? R : L).copy(V).sub(O.applyQuaternion(h.quaternion))
  }
}
