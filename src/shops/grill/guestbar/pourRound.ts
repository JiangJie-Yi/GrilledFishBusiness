// Whoever's off to pour a sack of rice into the bin (item 1952): the stock keeper on his round (guestbar/stocker), or, with none in, whoever's about to put the rice on and finds less
// in it than a pot takes (GuestBar3D's plater walker: the third cook, the second plating, the owner on his own rice). What each of the two walkers asks of it here: whether the bin's
// theirs to go up to, the pour begun and gone on with, how their figure's posed at it, on the way home with the empty folded at their back and as that's put by. The work itself is
// guestbar/ricePour's; each of them by a name of its own ('stock', 'plater').
import * as THREE from 'three'
import type { Said } from '@/game/staff/crewActs'
import { POUR_WALKS, pourSays } from '@/game/staff/ricePour'
import { aisleCornerOf, aisleOf, BAR_GATES, type Counter, gateOf, KITCHEN_ROUTE } from '@/shops/grill/bar'
import { comesWithSack, leavesBin, RICE_BIN, takesBin } from '@/shops/grill/kitchen/riceStore'
import { binPlace, pourBegins, pourEnds, pourGoes, pourHolds, sackAtHisBack, sackPutBy, type PourRun } from './ricePour'

type Hands = { left: THREE.Vector3; right: THREE.Vector3 }
/** `t`: their walker's own time at it, as it was last (the run's own waits for a sack that's still being opened) */
type Round = { run: PourRun; t: number; hands: Hands; said: Said; ud: Record<string, unknown> | null }
const ROUNDS = new Map<string, Round>()
/** one of them at it, or on their way home from it (null: neither) */
export const pourOf = (who: string) => ROUNDS.get(who)?.run ?? null

/** how far off whoever comes to the bin waits for whoever's at it (the bar's units): from there on it's theirs, nobody else coming up to it meanwhile */
const WAITS = 0.8
/** `left` to go to it: somebody else's (they stand where they are) */
export const binTaken = (who: string, left: number) => left < WAITS && !takesBin(who)
/** a walker on their way to it (`go`: how long they've been, how long the way is), at `speed`: held there while it isn't theirs */
export function binHolds(who: string, go: { t: number; len: number }, speed: number): boolean {
  if (!binTaken(who, go.len - go.t * speed)) return false
  go.t = Math.max(0, (go.len - WAITS) / speed)
  return true
}
/** how long the emptied sack's put by for, at home (s of his) */
export const PUT_BY_S = 0.8

/** they're stood at the bin: the next sack to be poured in; false if there's none to, or somebody else is at it */
export function pourStarts(who: string, frame: THREE.Object3D | null): boolean {
  const run = pourBegins(who, frame)
  if (run) ROUNDS.set(who, { run, t: 0, hands: { left: new THREE.Vector3(), right: new THREE.Vector3() }, said: { id: 'heave', t: 0 }, ud: null })
  return !!run
}
/** `t` s into it (their own pace's): where they are and which way they're turned (the run's `pos` and `yaw`), their walker's to follow; null once it's done, the bin let go of */
export function pourOn(who: string, t: number): PourRun | null {
  const r = ROUNDS.get(who), dt = r ? Math.max(0, t - r.t) : 0
  if (r) r.t = t
  if (r && !pourGoes(r.run, dt)) { comesWithSack(); return r.run }
  leavesBin(who)
  return null
}
/** whether they're going from one place to another at it just now (the sack back to the bin, round to it), or stood at one */
export const pourWalks = (who: string) => { const n = ROUNDS.get(who)?.run.now; return !!n && POUR_WALKS.includes(n.beat) }

/** a frame of their figure (`o`: its walker, placed), after whatever else poses it: `at` it, on the way `home`, or putting the empty by there (`t` s into that) */
export function pourPosed(who: string, o: THREE.Object3D, frame: THREE.Object3D, at: 'pour' | 'home' | 'put', t: number) {
  const r = ROUNDS.get(who)
  if (!r) return
  const ud = r.ud = o.userData, { run, hands } = r
  let on = false, reach = 0
  if (at === 'pour') {
    on = pourHolds(run, o, frame, hands)
    ud.lean = run.now.lean
    ud.act = pourSays(run.beats, run.t, r.said) ?? undefined
    reach = run.reach
    // (both his arms round it: nothing else held up before him)
    ud.carry = false
  } else if (ud.act === r.said) ud.act = undefined
  if (at === 'home') sackAtHisBack(run, o, (ud.lean as number | undefined) ?? 0)
  else if (at === 'put') { on = sackPutBy(run, o, t / PUT_BY_S, hands); reach = on ? 1 : 0 }
  ud.handsAt = on ? hands : undefined
  ud.handsKeep = on
  ud.armL = ud.armR = on ? reach : undefined
}
/** it's over (home, the empty put by), or they've been taken off it part way: whatever's left of it on them gone. True if they were at it at all */
export function pourOver(who: string): boolean {
  const r = ROUNDS.get(who)
  if (!r) return false
  ROUNDS.delete(who)
  pourEnds(r.run)
  leavesBin(who)
  if (r.ud && r.ud.handsAt === r.hands) { r.ud.handsAt = r.ud.armL = r.ud.armR = undefined; r.ud.handsKeep = false }
  return true
}

/** the stock keeper's way to the bin from `out` (his place, out through the stock room's doorway and onto the aisle): along to the first counter's gate, in through it as he goes to the
 * bins by the sink, and across the kitchen to the bin's side of it (the bar's frame, `par` his walker's parent); null while it can't be found */
export function wayToBin(out: THREE.Vector3[], par: THREE.Object3D | null | undefined, counters: Counter[], c1: Counter): THREE.Vector3[] | null {
  const place = RICE_BIN.bin && par ? binPlace(par) : null, route = KITCHEN_ROUTE.route
  if (!place || !route) return null
  const c0 = counters[0], gate = gateOf(c0, BAR_GATES[0]).mid.clone().setY(0)
  const gateIn = gate.clone().addScaledVector(c0.lay, 0.45), gateOut = gate.clone().addScaledVector(c0.lay, -aisleOf(c0))
  const gateLine = c0.at.clone().addScaledVector(c0.along, gateOut.clone().sub(c0.at).dot(c0.along)).addScaledVector(c0.lay, -aisleOf(c0)).setY(0)
  const inner = route(gateIn, place.at)
  if (!inner.length || inner[inner.length - 1].distanceTo(place.at) > 0.02) inner.push(place.at.clone())
  const narrow = KITCHEN_ROUTE.narrow ?? ((p: THREE.Vector3[]) => p)
  return narrow([...out, aisleCornerOf(counters, c1), gateLine, gateOut, gate, gateIn, ...inner.slice(1)])
}
