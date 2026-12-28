// (item 2028) A dish the second cook's trying out, in the kitchen: what he's at with it moved on, looked at as the owner's own fish is (Roasting's runSelfGrill, a few times a second). His trip for it is
// the one he makes for an order through business (crew's CHEF_TRIP: the store's door or lid opened by his hand, the board, the knife, the rod), what he takes out of the stock the moment it's in it.
import type * as THREE from 'three'
import { bitten, feelOf, munch, TASTE_S, tasteBites, tasteLift } from '@/game/guests/chew'
import { LEFT, sideBites } from '@/game/guests/meal'
import { beginHold, madeMeanwhile, stationAt, stationStep, stationWaits, TRIAL_MOST, waitsReady } from '@/game/kitchen/trialRun'
import { storeOf } from '@/game/kitchen/chefFlow'
import { stationOf } from '@/game/kitchen/station'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { minutesNow } from '@/ui/kit/clockStore'
import { FETCHER, HELPER_OUT, HOME_VISIT, LAY, OWNER_OUT, PLATER_OUT, seenLately, SELF_GRILL } from '@/shops/grill/bar'
import { TRIAL, trialAt, trialBack, trialNext, trialOver, trialsMade, trialWaits } from '@/shops/grill/kitchen/trial'
import { TORCH } from '@/shops/grill/kitchen/torchJob'
import { tasteHeard } from '@/shops/grill/sounds/chewSound'
import { BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { CHEF_TRIP, inHandFrom } from './crew'
import { CHEF_AT, toBar } from './kitchen'

/** he's in, on his feet at his board */
export const cookHere = () => seenLately(CHEF_TRIP.seenAt) && !SHOP.leaving && ON_DUTY.in.has(FETCHER.id ?? '')
/** the owner's not to be had for it: off on a job of his (out to the market, carrying the boxes in), abed, or up with those upstairs */
export const ownerOff = () => OWNER_OUT.on || BOSS_BODY.bed !== 'off' || HOME_VISIT.on
/**
 * It's ready at the board: whether he goes on with it over the fire (`used`, somebody else is at it; `away`, he isn't to be had for it, or, called to it, isn't back at his fire yet). Begun on with
 * him out at the door it lay there two minutes with nobody by the fire, and was then called made and tasted
 */
export function trialToFire(used: boolean, away = ownerOff()) {
  const hold = used ? 'hearth' : away ? 'owner' : null
  trialAt('fire', hold)
  return hold === null
}
/** he's off for it, or at the board with it */
export const trialFetching = () => { const x = TRIAL.now; return x?.how === 'fire' && (x.step === 'fetch' || x.step === 'cut') }

/** the piece that's just come out of the stock: his (it's in his hands from here), or the player's own, out on the board */
export function trialsPiece(key: string, id: string) {
  if (!TRIAL.taken || TRIAL.key !== null || !trialFetching() || TRIAL.now!.id !== id) return false
  TRIAL.key = key
  CHEF_TRIP.keys = [key]
  return true
}

/** the piece he's trying out, or it only just come out of the stock */
export const ofTrial = (p: { key: string; id: string }) => TRIAL.now !== null && (TRIAL.key !== null ? p.key === TRIAL.key : TRIAL.taken && p.id === TRIAL.now.id)

/** each frame he's off for it: out of the stock as it's in his hand (`take`: false, there's none left) */
export function takeForTrial(take: (id: string) => boolean) {
  const x = TRIAL.now, T = CHEF_TRIP
  if (!x || TRIAL.taken || !trialFetching()) return
  if (!((T.phase === 'taking' && T.t > inHandFrom(T.store, T.lidUp)) || T.phase === 'toBoard' || T.phase === 'prepping')) return
  if (take(x.id)) TRIAL.taken = true
  else trialOver('short')
}

/**
 * A look at it, `dt` s of the shop's on: the next one begun, or why it isn't; the one he's on moved on as far as the board, or, made off the fire, all the way. `open`, the shop's open
 */
export function trialTick(dt: number, open: boolean) {
  const R = TRIAL, mins = minutesNow(), gone = R.mins < 0 ? 0 : mins - R.mins
  R.mins = mins
  const asked = R.line.length + (R.now ? 1 : 0)
  if (!asked) return
  const here = cookHere()
  // (the clock put on: made meanwhile, their cards waiting; nothing of it played)
  const n = open ? 0 : madeMeanwhile(gone, asked, here)
  if (n) { trialsMade(n); return }
  // (the doors open: the one he's on, in the kitchen's way now, finished off, or, nothing taken for it yet, back in the line with the rest, for once it's shut)
  if (open) { if (R.taken) trialOver('made'); else trialBack('shut'); trialWaits('shut'); return }
  if (!R.now) {
    const hold = beginHold({ open, here, taster: R.line[0]?.how === 'station' && ownerOff() })
    trialWaits(hold)
    // (not in the middle of something else of his (the counter being set out: said to be off for the cod all that while, he wasn't), nor with the last still over the fire)
    if (hold || SELF_GRILL.on || CHEF_TRIP.phase !== 'idle' || (R.line[0]?.how === 'fire' && FETCHER.busy) || TORCH.who === 'second' || PLATER_OUT.id === FETCHER.id || HELPER_OUT.id === FETCHER.id) return
    const x = trialNext()
    if (x?.how === 'fire') {
      const T = CHEF_TRIP
      T.store = storeOf(x.id); T.ids = [x.id]; T.keys = []; T.shape = -1; T.t = 0; T.phase = 'toStore'
      FETCHER.busy = true; FETCHER.trips++
    }
    return
  }
  const x = R.now
  // (got ready, the fire somebody else's, or the owner off at something: waited for, however long they're at it)
  if (!waitsReady(x.hold)) R.t += dt
  if (R.t > TRIAL_MOST) { trialOver(R.taken || (R.take?.(x) ?? true) ? 'made' : 'short'); return }
  if (x.how === 'station') {
    // (at its station with somebody at it: told from there (tryAtStation); they've gone off from it, done as it is)
    if (R.begun === x.n) { if (performance.now() - R.seenAt > 4000) trialOver('made'); return }
    if (R.left < 0) {
      if (stationOf(x.id) && stationWaits(R.t, performance.now() - R.soonAt < 1500)) { trialAt('wait'); return }
      R.left = R.t
    }
    const step = stationStep(R.t - R.left)
    if (step === null) { trialOver('made'); return }
    if (step !== 'fetch' && !R.taken) { if (!(R.take?.(x) ?? true)) { trialOver('short'); return } R.taken = true }
    trialAt(step)
    return
  }
  if (!trialFetching()) return
  // (gone home in the middle of it: the rest of it by the clock)
  if (!here && R.t > 4) { if (R.taken) trialOver('made'); else trialBack('in'); return }
  if (CHEF_TRIP.phase === 'prepping') trialAt('cut')
  else if (CHEF_TRIP.phase === 'idle' && R.t > 1) { if (R.key !== null) trialAt('fire'); else if (R.t > 8) trialOver(R.taken ? 'made' : 'short') }
}


// ---- made at its station (the stove, the fryer, the board) by whoever makes the customers' dishes there (GuestBar3D's third cook), and taken to the owner

/** the one to be begun on at its station; null, none */
export const forStation = () => { const x = TRIAL.now; return x?.how === 'station' && TRIAL.begun !== x.n && TRIAL.left < 0 && !!stationOf(x.id) ? x : null }
/** they're in, and will as soon as they can */
export const stationSoon = () => { TRIAL.soonAt = performance.now() }
export const isTrying = (n: number) => TRIAL.now?.n === n
/** begun on: its food out of the stock; false, there's none left of it */
export function stationTaken() {
  const x = TRIAL.now!
  if (!(TRIAL.take?.(x) ?? true)) { trialOver('short'); return false }
  TRIAL.taken = true; TRIAL.begun = x.n; TRIAL.seenAt = performance.now()
  return true
}
/** each frame they're at it: what they're at with it (not wanted any more, the doors opened or the clock put on: put by, GuestBar3D's dishWanted) */
export function tryAtStation(n: number, phase: string, t: number, of: number) {
  if (!isTrying(n)) return
  TRIAL.seenAt = performance.now()
  trialAt(stationAt(phase, t, of))
}

/** how far across the table's side of the aisle they stop before him with it (the fire's frame): his chopsticks reach it from his place */
const BRING_LAY = 2.68
/** where that is, and where he stands (the bar's frame) */
export const bringTo = () => toBar(CHEF_AT.clone().addScaledVector(LAY, BRING_LAY - CHEF_AT.dot(LAY))).setY(0)
export const broughtTo = () => toBar(CHEF_AT.clone()).setY(0)

/** the dish in their hands as it's drawn (guestbar/platerActing's) */
const DISH_KEY = 'plater:dish:0'
/** he's round to it by then (s), or not coming */
const TURNS_S = 6
let ate = 0, waited = 0
/** held out to him, by whoever's stood at `from` with it (the world's; said once, as they come up to him): he turns round to it, has a few mouthfuls of it and says what he thinks. Whether that's over
 * (or he can't come to it, off at something else: tasted as it is) */
export function ownerTastes(dt: number, from?: THREE.Vector3): boolean {
  const B = BOSS_TASTE, x = TRIAL.now
  if (from) {
    ate = waited = 0
    if (x && !B.at) { B.at = from; B.brought = true; B.arrived = false; B.chewing = false; B.lift = 0 }
    return false
  }
  if (!x || !B.brought) return true
  if (!B.arrived || !B.at || ownerOff()) { waited += dt; if (waited < TURNS_S && B.at) return false; tasted(); trialOver('made'); return true }
  const was = tasteBites(ate)
  ate = Math.min(1, ate + dt / TASTE_S)
  B.lift = tasteLift(ate)
  if (tasteBites(ate) > was) {
    bitten(B.mouth, feelOf(x.id)); B.chewing = true
    LEFT.set(DISH_KEY, 1 - tasteBites(ate) / Math.max(sideBites(x.id), 6))
  }
  const beat = munch(B.mouth, dt)
  if (beat) tasteHeard(beat, B.mouth.feel, B.at)
  if (ate < 1) return false
  B.verdict = x.score
  tasted()
  trialOver('made')
  return true
}
function tasted() { const B = BOSS_TASTE; B.at = null; B.brought = false; B.chewing = false; B.lift = 0; B.arrived = false }
/** put by: no more of it in anybody's hands */
export const dishGone = () => { LEFT.delete(DISH_KEY) }
