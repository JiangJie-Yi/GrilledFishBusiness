// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食，有機會在市集採買到較划算or特殊的魚種」) The owner's ride to the market and home again: where he's
// got to in it. Pure, and the one thing the two halves of it share: the scooter (guestbar/scooter) takes him out to the road and back, and says when he's gone from
// sight, when it's on its stand again and when his crate's been put down; the market (game/stock/market) says when he may go and what's in the crate. What he's bought
// is the shop's as it's put down, not before; with nobody there to see it, the clock does the same (`byTheClock`). Times are the game's minutes from day 0
// (ui/kit/clockStore's minutesNow), as game/stock/deliveries has them.

/** `home` the scooter on its stand; `leaving` his key off the ring, his helmet on, off down the road; `away` out of sight, at the market; `coming` in from the road to its
 * stand; `unloading` his helmet off and the crate carried in */
export type TripPhase = 'home' | 'leaving' | 'away' | 'coming' | 'unloading'
/** the day's rare catch, if there was one: data/specialFish's id, its weight in kg */
export type Catch = { id: string; kg: number }
/** what's in his crate: fresh goods by their stock's ids, the rare catch, and what he paid for it all (NT$) */
export type Crate = { goods: Readonly<Record<string, number>>; special: Catch | null; paid: number }
/** `since` when he got to this phase; `due` when he turns for home; `day` the day he last went */
export type Trip = { phase: TripPhase; day: number; since: number; due: number; crate: Crate | null }

export const PHASES: readonly TripPhase[] = ['home', 'leaving', 'away', 'coming', 'unloading']
export const noTrip = (day = -1, now = 0): Trip => ({ phase: 'home', day, since: now, due: 0, crate: null })
/** by the clock (minutes): how long he's at the market with the ride there and back, and the longest each part of it before the shop may take; past that it's as good as
 * done, whatever's in his way */
export const STAY = 50
export const MOST: Readonly<Record<Exclude<TripPhase, 'home' | 'away'>, number>> = { leaving: 6, coming: 6, unloading: 6 }

const on = (t: Trip, from: TripPhase, phase: TripPhase, now: number, more: Partial<Trip> = {}): Trip => (t.phase === from ? { ...t, ...more, phase, since: now } : t)
/** off he goes (only from home), to turn back `stay` minutes on */
export const setOff = (t: Trip, now: number, stay = STAY): Trip => on(t, 'home', 'leaving', now, { day: Math.floor(now / 1440), due: now + stay, crate: null })
/** gone from sight down the road */
export const outOfSight = (t: Trip, now: number): Trip => on(t, 'leaving', 'away', now)
/** the shop wants him sooner (opening early): he turns for home now */
export const calledBack = (t: Trip, now: number): Trip => (t.phase === 'leaving' || t.phase === 'away' ? { ...t, due: Math.min(t.due, now) } : t)
/** he stays out till then, if that's later than he'd have turned for home (kept from setting off, his hands full; or somebody still at the picture he's sent) */
export const staysTill = (t: Trip, due: number): Trip => ((t.phase === 'leaving' || t.phase === 'away') && due > t.due ? { ...t, due } : t)
/** time he turned for home */
export const isDueBack = (t: Trip, now: number) => t.phase === 'away' && now >= t.due
/** on his way in, with what he's bought */
export const turnsHome = (t: Trip, now: number, crate: Crate): Trip => on(t, 'away', 'coming', now, { crate })
/** the scooter on its stand again */
export const onItsStand = (t: Trip, now: number): Trip => on(t, 'coming', 'unloading', now)
/** the crate put down in the shop: what was in it (once), and he's home */
export function putDown(t: Trip, now: number): { trip: Trip; crate: Crate | null } {
  return t.phase === 'unloading' ? { trip: noTrip(t.day, now), crate: t.crate } : { trip: t, crate: null }
}
/** as the clock has it: every part of it that's had its time is done (the time skipped over, the page shut, nobody at the shop's front to see it, or something in his way
 * too long); `buy` what he comes home with, asked once as he turns for home. `crate`: put down just now */
export function byTheClock(t: Trip, now: number, buy: () => Crate): { trip: Trip; crate: Crate | null } {
  let trip = t
  if (trip.phase === 'leaving' && now >= trip.since + MOST.leaving) trip = outOfSight(trip, trip.since + MOST.leaving)
  if (isDueBack(trip, now)) trip = turnsHome(trip, Math.max(trip.due, trip.since), buy())
  if (trip.phase === 'coming' && now >= trip.since + MOST.coming) trip = onItsStand(trip, trip.since + MOST.coming)
  if (trip.phase === 'unloading' && now >= trip.since + MOST.unloading) return putDown(trip, now)
  return { trip, crate: null }
}

// ---- what's kept of it between visits (a key of its own: a game from before it has him at home)
export const tripText = (t: Trip) => JSON.stringify({ v: 1, ...t })
const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
/** as it was kept; an unreadable text, or one that isn't a trip: at home, never been */
export function readTrip(text: string | null): Trip {
  let d: Partial<Trip> | null
  try { d = JSON.parse(text ?? 'null') } catch { return noTrip() }
  if (!d || typeof d !== 'object' || !PHASES.includes(d.phase as TripPhase) || !num(d.day) || !num(d.since) || !num(d.due)) return noTrip()
  const c = d.crate as Partial<Crate> | null | undefined
  const goods = Object.fromEntries(Object.entries(c?.goods ?? {}).filter(([, n]) => num(n) && n > 0))
  const special = c?.special && typeof c.special.id === 'string' && num(c.special.kg) ? { id: c.special.id, kg: c.special.kg } : null
  const crate = c ? { goods, special, paid: num(c.paid) ? c.paid : 0 } : null
  // (bringing something home and nothing known of what: nothing lost to him but the ride)
  if ((d.phase === 'coming' || d.phase === 'unloading') && !crate) return noTrip(d.day, d.since)
  return { phase: d.phase!, day: d.day, since: d.since, due: d.due, crate }
}
