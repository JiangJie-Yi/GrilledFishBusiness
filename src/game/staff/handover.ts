// (Item 1393, the owner's 「我發現到了開店時間沒開店，我再突然開店，原本一樓的兩位員工會突然消失在從門口走進。」) Who's at work today, place by
// place, as the day's list changes with people in the shop already. With no one hired, the shop's own server and second cook were in for the
// getting ready; the moment others were hired for their jobs (by hand, or by the auto-run before it opens the shop) they were off the list and
// gone where they stood, and the new ones, with no time of their own to come in, walked in at the door once it opened. Now whoever's in and no
// longer wanted today finishes what they're at and walks out, and whoever's new walks in as there's a place for them. Pure rules: App keeps the
// list (app/domains/prep), the walks are the shop's (Roasting's crew, GuestBar3D's servers and stock keeper).
import { fair, type Role } from '@/data/staff'
import { ARRIVE_FROM } from '@/game/staff/commute'
import { atCounter, COUNTER_MAX, counterPlaceFor, counterPlaces } from '@/game/staff/counterCrew'
import { CLOSE_AT } from '@/game/world/hours'
import { businessDay } from '@/game/world/weather'

export type Hand = { id: string; role: Role }
/** where one of them is: not come in yet, on their way in, in at their place, on their way out, gone */
export type Where = 'home' | 'coming' | 'in' | 'going' | 'gone'
/** one at their place: which of their job's places, whether they're off (no longer wanted today: finishing up), and on their way out; `late`: put
 * on the list with the others in already, and not in at their place yet; `turns` (item 1975): the kitchen's other job is theirs to go to now, as soon as what they're at's done: no more of
 * any taken on (the orders, the plates, a hand for the floor) */
export type Placed<M extends Hand> = { m: M; place: number; off: boolean; going: boolean; late: boolean; turns?: boolean }

/** how many places each job has (data/staff's STAFFING, the bar's two gates): no more of them are drawn at once; (item 1549) the counter's two
 * its cashiers' and the manager's together (game/staff/counterCrew); (item 2029) the part-timers two of their own, both in at once */
export const PLACES: Readonly<Record<Role, number>> = { chef: 1, sous: 1, server: 2, cashier: COUNTER_MAX, stock: 1, manager: COUNTER_MAX, part: 2 }
/** the jobs whose next one may come in as the one before sets off: each is drawn by themselves, and they're out of the place long before the
 * other's across the room. The floor's servers and the stock keeper walk as the place they have (GuestBar3D's list, the stock room's one
 * keeper): theirs is free once they're out of the door */
const FREE_AS_THEY_GO: ReadonlySet<Role> = new Set<Role>(['chef', 'sous', 'cashier', 'manager'])
/** the order those coming in late come in: the floor first (the customers are theirs), then the kitchen, the till (its cashier, the manager
 * beside him), the stock */
const COME_ORDER: readonly Role[] = ['server', 'part', 'chef', 'sous', 'cashier', 'manager', 'stock']

/** who's wanted just now: those hired and on the shift, and the shop's own server and second cook where there's none of them. (Item 1975) The kitchen's two are each other's: no second
 * cook in (gone home at the end of his shift, out on his break, nobody down for it), the third cook takes his place over, the skewers, the board and the fire, and no temp's sent for */
export function dutyList<M extends Hand>(hired: readonly M[], server: M, chef: M): M[] {
  const up = hired.some((m) => m.role === 'chef') ? undefined : hired.find((m) => m.role === 'sous')
  return [...hired.map((m) => (m === up ? { ...m, role: 'chef' as const } : m)), ...(hired.some((m) => m.role === 'server') ? [] : [server]), ...(up || hired.some((m) => m.role === 'chef') ? [] : [chef])]
}
/** (item 1858) whether one's a stand-in, the shop's own server or second cook: in wherever nobody hired for the job is down for that part of the night (dutyList) */
export const standsIn = (id: string) => id.startsWith('house-')
/**
 * (item 1858) a stand-in's pay, NT$ an hour, on business day `day`: come to help out the shop's first three nights, for nothing; from the fourth a temp (臨時工), a fifth over
 * what one middling at the job is paid: sent for the night, he's dearer than one's own. For nothing every night, a rota with everybody off was the cheapest there was
 */
export const TEMP_FREE = 3, TEMP_OVER = 1.2
export const tempPay = (role: Role, day: number) => (day <= TEMP_FREE ? 0 : Math.round((fair(role, 50) * TEMP_OVER) / 5) * 5)

/** everyone at a place from the start (nobody in the shop yet), each job's in their order, (item 1549) the counter's as counterPlaces has them (the
 * manager on the stool beside a cashier, in the chair alone); those with no place left out */
export function seatCrew<M extends Hand>(want: readonly M[]): Placed<M>[] {
  const n: Partial<Record<Role, number>> = {}
  const counter = counterPlaces(want)
  return want.flatMap((m) => {
    if (atCounter(m.role)) {
      const place = counter.get(m.id)
      return place === undefined ? [] : [{ m, place, off: false, going: false, late: false }]
    }
    const place = n[m.role] ?? 0
    n[m.role] = place + 1
    return place < PLACES[m.role] ? [{ m, place, off: false, going: false, late: false }] : []
  })
}

/**
 * The day's crew after a look at who's wanted now (`want`) and where each of them is (`where`): `crew` as they're drawn from now (the same one
 * back if nothing's changed), `added` those come onto it (their time to come in still to be given them), `off` those told they're off now.
 * Wanted, they stay where they are; no longer wanted and in the shop, they're off: still at their place till they've finished up, then on
 * their way out, and off the list once they're gone; not come in yet, off it at once. Off and wanted again before they've set off, they stay;
 * after, they go first and come in anew. The new ones each take a place of their job's that's free. (Item 1409) the counter's second, alone there as
 * the first sets off, moves up to the first's place, the chair at the register (one at the counter does it all, and the money's there), and anyone
 * new waits for the stool; the chair's way out is behind it, no wider than one: they're down off it by then, letting the first by (roasting/crewWalk).
 * (Item 1549) the counter's places its cashiers' and the manager's together: whichever of them is second moves up, and one new there takes the place
 * counterPlaceFor gives them (the manager the stool beside a cashier on today's list)
 * (Item 1975) one wanted at another job now (the third cook in the second's place and back: dutyList): it's theirs once they're in, `free` of what they're at (told whether whoever has
 * the job they leave is in at it), and whoever had the place is out of it or on their way; till it's theirs to go to they go on as they were. Back to her own, not till he's come in at
 * the door: he's on the list from then on, the board hers till he's in. Given back as he was due, nobody went for an order while he waited outside and walked in; and wanting her at her own
 * while she plated, carried and fetched all at once, she was never free, and he never came
 */
export function crewChange<M extends Hand>(was: readonly Placed<M>[], want: readonly M[], where: (id: string) => Where, free: (id: string, relieved: boolean) => boolean = () => true): { crew: Placed<M>[]; added: M[]; off: M[] } {
  const wanted = new Map(want.map((m) => [m.id, m]))
  /** whether one's at the board for the second cook, he wanted at it again */
  const standsFor = (m: M) => m.role === 'chef' && (wanted.get(m.id)?.role ?? 'chef') !== 'chef'
  const crew: Placed<M>[] = [], added: M[] = [], off: M[] = []
  let changed = false
  for (const p of was) {
    const w = wanted.get(p.m.id), at = where(p.m.id)
    if (w && !p.off) {
      const other = w.role !== p.m.role, late = p.late && at !== 'in', his = standsFor(p.m) ? want.find((m) => m.role === 'chef') : undefined, him = his && where(his.id)
      const hers = other && at === 'in' && (!him || him === 'coming' || him === 'in') && !was.some((q) => q !== p && q.m.role === w.role && !q.going && !['going', 'gone', 'home'].includes(where(q.m.id)))
      const over = hers && free(p.m.id, him === 'in')
      const turns = (hers && !over) || undefined
      if (over || late !== p.late || turns !== p.turns) { crew.push({ ...p, m: over ? w : p.m, place: over ? 0 : p.place, late, turns }); changed = true } else crew.push(p)
      continue
    }
    // (gone, or never come: off the list)
    if (at === 'gone' || at === 'home') { changed = true; continue }
    const going = p.going || at === 'going'
    if (w && !going) { crew.push({ ...p, off: false }); changed = true; continue }
    if (!p.off) off.push(p.m)
    if (p.off && p.going === going) { crew.push(p); continue }
    crew.push({ ...p, off: true, going })
    changed = true
  }
  const second = crew.findIndex((p) => atCounter(p.m.role) && p.place > 0 && !p.off)
  if (second >= 0 && !crew.some((p) => atCounter(p.m.role) && p.place === 0 && !p.going)) { crew[second] = { ...crew[second], place: 0 }; changed = true }
  const had = new Set(was.map((p) => p.m.id)), cashierOn = want.some((m) => m.role === 'cashier')
  for (const m of want) {
    if (had.has(m.id)) continue
    const counter = atCounter(m.role)
    const taken = new Set(crew.filter((p) => (counter ? atCounter(p.m.role) : p.m.role === m.role) && !(p.going && FREE_AS_THEY_GO.has(m.role) && !(counter && second >= 0)) && !standsFor(p.m)).map((p) => p.place))
    let place = 0
    if (counter) place = counterPlaceFor(m.role, taken, cashierOn) ?? PLACES[m.role]
    else while (taken.has(place)) place++
    if (place >= PLACES[m.role]) continue
    crew.push({ m, place, off: false, going: false, late: true })
    added.push(m)
    changed = true
  }
  return { crew: changed ? crew : was as Placed<M>[], added, off }
}

/** the floor's two places (the one by the first counter's gate, the one by the side counter's), each with who's at it, null nobody: always
 * both, so one coming or going is no change to the other */
export const floorPlaces = <M extends { role: Role; place: number }>(crew: readonly M[]): (M | null)[] =>
  Array.from({ length: PLACES.server }, (_, k) => crew.find((m) => m.role === 'server' && m.place === k) ?? null)
/** (item 2029) and the part-timers' two, the same way */
export const partPlaces = <M extends { role: Role; place: number }>(crew: readonly M[]): (M | null)[] =>
  Array.from({ length: PLACES.part }, (_, k) => crew.find((m) => m.role === 'part' && m.place === k) ?? null)
/** who in the kitchen's counted on for its jobs just now (the plating, the fire, a hand for the floor: kitchenCrew's platerOf, helperOf): not one
 * on their way out, nor a third cook not in at his place yet, the second doing his jobs till then; (item 1975) nor a second cook not in yet with somebody at the board for him */
export const kitchenNow = <M extends { role: Role; going: boolean; late: boolean }>(crew: readonly M[]): M[] =>
  crew.filter((m) => !m.going && !(m.late && (m.role === 'sous' || (m.role === 'chef' && crew.some((o) => o !== m && o.role === 'chef' && !o.late && !o.going)))))

/**
 * (Item 1843) whether the floor's list waits to be changed over to the crew just come on (`had` places on it till now, `now` on the new one): the owner's
 * `out` on the floor at a job of his own, nobody else in to do it (glass swept up, a drink of his). It's his till he's home at his fire: changed there
 * and then, he was gone from where he stood and at his fire the next frame, five to eight metres off. No longer than FLOOR_HELD_MOST (`held`, s), in
 * case he can't get home: the crew aren't kept outside all evening
 */
export const FLOOR_HELD_MOST = 60
export const floorHeld = (had: number, now: number, out: boolean, held: number) => had === 0 && now > 0 && out && held < FLOOR_HELD_MOST
/**
 * (item 1843) who of the floor's list walks in at the door as he lets them have it: those not come yet (`came`) whose time (`at`, the game's minutes) was
 * while they waited for him (`from` till `now`), or, the doors open by then, all of them. With nothing said of them they'd be stood at their places
 * at once, as those are whose time was skipped over
 */
export const keptOutside = (ids: readonly string[], came: ReadonlySet<string>, at: ReadonlyMap<string, number>, from: number, now: number, open: boolean) =>
  ids.filter((id) => {
    const t = at.get(id)
    return !came.has(id) && (open || (t !== undefined && t >= from && t <= now))
  })

/**
 * (item 1393) whether one of them come in says it's their first day: put on the list since the getting ready began, or with the shop open (`joined`), and never
 * on a day before this one (their `rota`'s last: this one's already with the shop `open`, their first in a row; till it opens `today` is still the day before)
 */
export const firstDay = (joined: boolean, rota: { last?: number; streak?: number } | undefined, today: number, open: boolean) =>
  joined && (rota?.last === undefined || (open && rota.last === today && rota.streak === 1))

/** (the game's minutes) how long after one another those come in who were put on the list with the getting ready under way or the shop open */
export const COME_GAP = 1.5
/** when each of them comes in (the game's minutes from day 0), from `now`, after the last of those still to come (`after`, -Infinity none) */
export function comingLater(ms: readonly Hand[], now: number, after: number): Map<string, number> {
  const from = Math.max(now, after)
  return new Map([...ms].sort((a, b) => COME_ORDER.indexOf(a.role) - COME_ORDER.indexOf(b.role)).map((m, k) => [m.id, from + COME_GAP * (k + 1)]))
}
/** the same for all those still to come while others are on their way out (the gate by the till and the aisle past the cats' stand are no wider
 * than one: met there, they walked through each other): outside till the way's clear (shopState's wayTaken), then in one after another, the first
 * of them soon */
export const comingAfter = (ms: readonly Hand[], now: number) => comingLater(ms, now + COME_SOON - COME_GAP, -Infinity)
const COME_SOON = 0.5

/**
 * Whether the day's getting ready is on at this minute, the shop not open: from the first one's time to come in, on an evening it hasn't opened
 * on yet (`lastOpen`, the business day it last did), and, not opened all the while, on over midnight till closing time (`on`, whether it was on
 * a moment ago). It ended at midnight, as the day's number turned, and everyone in was gone at once
 */
export const gettingReady = (day: number, minute: number, lastOpen: number, on: boolean) =>
  businessDay(day, minute) > lastOpen && (minute >= ARRIVE_FROM || (on && minute < CLOSE_AT))
