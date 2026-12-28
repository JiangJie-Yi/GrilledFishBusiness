// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食」) The owner's ride to the market, live (game/stock/marketTrip has its phases and their order). The scooter's 3D
// (guestbar/scooter) draws where he's got to and moves him on as it's seen to be done (`gone`, `parked`, `unpacked`); the market's rules (app/domains/market) send him off
// and say what he comes home with (`buy`), and take it into the stock (`into`). With the shop's front not drawn (the page behind another, the second floor on screen), or
// the time skipped over, the clock does it all.
import { useSyncExternalStore } from 'react'
import { byTheClock, calledBack, noTrip, onItsStand, outOfSight, putDown, readTrip, setOff, staysTill, tripText, turnsHome, isDueBack, type Crate, type Trip } from '@/game/stock/marketTrip'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { replaces } from '@/scene/kit/hot'
import { minutesNow, onClock } from '@/ui/kit/clockStore'
import { keptText } from '@/ui/kit/saveStore'

/** where it's kept (a key of its own: a game from before it has him at home, never been) */
export const MARKET_KEY = 'jgs-market-1'
export const MARKET = keep(import.meta.hot, 'MARKET', {
  trip: noTrip(), read: false, subs: new Set<() => void>(),
  /** what he comes home with, asked once as he turns for home; and the crate as it's put down in the shop (both app/domains/market's) */
  buy: (): Crate => ({ goods: {}, special: null, paid: 0 }), into: (crate: Crate) => { void crate },
  /** (item 2025) he's to go this morning, of his own accord, as soon as he's free: no fish of his own grilled before it (Roasting's runSelfGrill) */
  due: false,
  /** the last frame the scooter's place was drawn (ms): while it is, it's the scooter's 3D that moves him on */
  seenAt: -Infinity,
})
if (!MARKET.read && typeof localStorage !== 'undefined') {
  MARKET.read = true
  try { MARKET.trip = readTrip(keptText(MARKET_KEY)) } catch { /* (storage blocked: at home) */ }
}
keepsInSave(MARKET_KEY, () => tripText(MARKET.trip))

const tell = () => MARKET.subs.forEach((f) => f())
const subscribe = (f: () => void) => { MARKET.subs.add(f); return () => { MARKET.subs.delete(f) } }
function to(next: Trip) {
  if (next === MARKET.trip) return false
  MARKET.trip = next
  tell()
  return true
}
/** the trip as it is, drawn again as it gets to its next phase */
export const useTrip = () => useSyncExternalStore(subscribe, () => MARKET.trip)
/** whether he's out of the shop on it: from his leaving his place till his crate's put down */
export const atMarket = () => MARKET.trip.phase !== 'home'
/** whether he's out of sight and hearing: down the road, at the market or riding home (stood by the scooter before the door, or in at it with his crate, he's there) */
export const onTheRoad = () => MARKET.trip.phase === 'away' || MARKET.trip.phase === 'coming'

// ---- the market's rules: off he goes; wanted back
export const sendOff = (stay?: number) => to(setOff(MARKET.trip, minutesNow(), stay))
export const callBack = () => to(calledBack(MARKET.trip, minutesNow()))
export const stays = (till: number) => to(staysTill(MARKET.trip, till))
// ---- the scooter's 3D: as each is seen to be done
export const gone = () => to(outOfSight(MARKET.trip, minutesNow()))
export const parked = () => to(onItsStand(MARKET.trip, minutesNow()))
export function unpacked() {
  const r = putDown(MARKET.trip, minutesNow())
  if (to(r.trip) && r.crate) MARKET.into(r.crate)
}

/** the scooter's place not drawn for so long: nobody's seeing to him */
const SEEN_MS = 4000
/** once a tick of the clock: time he turned for home, he does; and whatever nobody's there to see, done by the clock (a skip of the time: all of it) */
const SKIP = 20
let was = minutesNow()
export function lookOver(skipped = false) {
  const now = minutesNow()
  if (MARKET.trip.phase === 'home') return
  if (!skipped && performance.now() - MARKET.seenAt < SEEN_MS) {
    if (isDueBack(MARKET.trip, now)) to(turnsHome(MARKET.trip, now, MARKET.buy()))
    return
  }
  const r = byTheClock(MARKET.trip, now, MARKET.buy)
  if (to(r.trip) && r.crate) MARKET.into(r.crate)
}
const off = onClock(() => {
  const now = minutesNow(), by = now - was
  was = now
  lookOver(by > SKIP)
})
replaces(import.meta.hot, off)

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __market: { MARKET, sendOff, callBack, gone, parked, unpacked, lookOver } })
