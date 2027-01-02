import { OPEN_AT } from '@/game/world/hours'

/**
 * Who does what in the kitchen while the shop's open (the owner's three-way split): the owner, the head chef (大廚), is at the fire, taking
 * things on and off it; the second cook (二廚) fetches each order out of its store and skewers it at the board; the third cook (三廚) plates,
 * keeps the fire's charcoal and water, the rice and the skewers' washing. With no third cook, the second does that too, between his rounds.
 */
type Cook = { role: string }

/** who plates and keeps the fire: the third cook; with none, the second (hired, or `house`, the shop's own) */
export function platerOf<T extends Cook>(crew: T[], house: T): T {
  return crew.find((w) => w.role === 'sous') ?? crew.find((w) => w.role === 'chef') ?? house
}

/** whether the plater may go off now (for plates, charcoal, the rice): not the second cook while he's on a round with an order */
export const platerFree = (isFetcher: boolean, fetching: boolean) => !(isFetcher && fetching)

/**
 * (item 2045) whether whoever's at the plating (`kept`; null: the owner) may begin another job at it: not with somebody else come to it (`now`: the third cook back from his break, the second off for his), it's theirs
 * from here on; nor told he's off, nor on his way out (`going`), nor not in yet. Done with one job, he'd begun on the next before it was handed over, job after job, his own figure off out of the door meanwhile: and
 * home from them to where that was by then, out on the street, he walked straight through the front wall
 */
export const platerMay = (w: { now: string | null; kept: string | null; open: boolean; in: boolean; going: boolean; off: boolean }) =>
  w.now === w.kept && (w.kept === null || (!w.off && !w.going && (!w.open || w.in)))

/** (item 1844) as good as nothing raw on the board: this many are on the fire before he's back with more (one's a good five of the game's minutes in the
 * owner's hands, a trip six) */
const BOARD_LOW = 1
/**
 * (item 1844) what's made of the orders waiting in their stores with room for them on the board (`trip`): the second cook sent for them (`go`), or
 * told that they wait (`bare`: no more than BOARD_LOW raw on the board, nor any coming; `some`): he's at something else (`out`: at the plating's jobs, or out on the floor lending a hand; item 1965:
 * not told while out on the floor, the only cook in came back from every plate she carried knowing of none, and took a dish or the next plate: an hour and more at two in the morning with seven
 * orders in their stores, the board and the fire bare) or out for others of
 * them (`on`), or on his own with all else there is for him as well (`lone`: no third cook), when he goes as it's their turn (`called`, by
 * `fetchTurn`), not whenever the grill looks round: between two of his jobs it sent him off before the soup there wasn't a drop of
 */
export function fetchSays(s: { trip: boolean; out: boolean; on: boolean; lone: boolean; called: boolean; onBoard: number }): 'go' | 'some' | 'bare' | null {
  if (!s.trip) return null
  if (s.out || s.on || (s.lone && !s.called)) return s.on || s.onBoard > BOARD_LOW ? 'some' : 'bare'
  return 'go'
}
/** (item 1844) how many times running he goes for them while this many still wait, before one of the other things (else the once); (item 1965) and with two trips' worth and more waiting, on
 * till they're down to fewer: a trip brings two or three customers theirs in half the time a dish at the stove takes for one, and all but five hours of a night there's only the one cook in */
const TRIPS_RUN = 2, TRIPS_WAIT = 3, MANY_RUN = 4, MANY_WAIT = 6
const tripsRun = (waiting: number) => (waiting >= MANY_WAIT ? MANY_RUN : waiting >= TRIPS_WAIT ? TRIPS_RUN : 1)
/**
 * (item 1844) with no third cook, the second both plates and fetches: when he's to go for the orders waiting in their stores, among all else there
 * is for him. They weren't among what he picked from at all: he went only if the grill happened to look while he stood with nothing on, and
 * turning round at his place used that moment up. At x2 he went for them 3 of the 12 times he was free, eight orders in their stores and the
 * board and the fire bare for as long as 43 s, a stir of the soup and the daikon before them.
 * With the board run down (`bare`) they come `first`, before what else somebody's waiting on, and turn about with it: back from them (`trips`, how
 * many times running), one of those; or once more for them first, TRIPS_WAIT or more still `waiting` (tripsRun: a trip's soon made, and two or three
 * customers' at a time; a dish at the stove is one's, and takes more than twice as long). Otherwise `after` those, before the odd jobs of a quiet
 * moment. `plates`: the plating place bare with food on the fire, plates for it before he goes. A pot to be put on (`pots`: the day's first of rice
 * and of soup, one empty with somebody sat waiting on it, a tokkuri long asked for) goes before them all the same: soon done, seldom, and the whole
 * bar waits on the one pot (fetched first, a busy night's rice came 20 of the game's minutes later than before and the soup 16). `null`: nothing to
 * fetch, or a third cook there: as without them.
 */
export function fetchTurn(s: { lone: boolean; due: null | 'some' | 'bare'; trips: number; waiting: number; pots: boolean
  /** clean plates at the plating place or on their way to it, those in the racks, and what's on the fire */
  plates: number; racks: number; onFire: number }): 'plates' | 'first' | 'after' | null {
  if (!s.lone || !s.due) return null
  if (s.due === 'some' || s.pots || s.trips >= tripsRun(s.waiting)) return 'after'
  return s.plates <= 0 && s.racks > 0 && s.onFire > 0 ? 'plates' : 'first'
}

/** (item 1965) till when of an afternoon the evening's rice is left to the owner to say he'll wash and to go and wash (game/kitchen/rice's riceErrandDue): half an hour before the doors open */
export const OWNER_RICE_BY = OPEN_AT - 30
/**
 * (item 1965, and item 1117's 「再還未營業前員工就應該得陸續先進店裡來忙一些前置作業。」) what a cook who's in before the doors open does next, the rice-ball counter set out (`ready`): the evening's soup
 * (`soup`: none in the pot; a few minutes' work, and it heats by itself), its rice (`rice`: none put on for tonight, the owner not at it nor off to it) from OWNER_RICE_BY on, then plates out to
 * the plating place (`plates`: it's short of them). All three were begun on once the doors were open: with the one cook in, the first customers' fish lay an hour and a quarter in its store before
 * anybody came for it, and as many as five of them had given up on half of what they'd ordered
 */
export const beforeDoors = (s: { minute: number; ready: boolean; soup: boolean; rice: boolean; plates: boolean }): 'soup' | 'rice' | 'plates' | null =>
  !s.ready ? null : s.soup ? 'soup' : s.rice && s.minute >= OWNER_RICE_BY ? 'rice' : s.plates ? 'plates' : null
/** (item 1965) whose the kitchen's getting ready is, of those down for the early shift, in right behind the floor's (game/staff/commute's arrivalsOf): the second cook, who sets the rice-ball
 * counter out (game/service/counterCare's careWho), or the third with no second */
export function readiesKitchen(crew: readonly (Cook & { id: string })[]): ReadonlySet<string> {
  const who = crew.find((w) => w.role === 'chef') ?? crew.find((w) => w.role === 'sous')
  return new Set(who ? [who.id] : [])
}

/**
 * (item 845, the Tester window's 872) who lends the floor a hand: the second cook (hired, or the shop's own) it was, only while there's a
 * third cook at the plating (with none, the second plates himself); none else.
 * (item 1525, the Origin window's own, from item 1490's night: at the rush the servers were busy 97% of the time (clearing the seats 38 to
 * 48%, the food 28 to 38%, the rice and soup 16 to 19%), the third cook idle 53% of it, and from a customer getting up to their plates
 * cleared took 38 minutes on average, the bench never empty for 46% of the evening with half the seats sat at) the third cook now, as the
 * kitchen's youngest hand runs the food in a real shop when he's nothing of his own: only when he hasn't (the fire, the plates, the rice and
 * the soup, a tokkuri, the skewers all seen to).
 * (item 1902, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」) the second cook again, and to clear the places too: a whole night under
 * the auto-run had him idle 60% of it at the highest pay in the house, the third cook 5% (the rice, the soup, the fire, the plates and the
 * skewers all his), the two servers 8 and 12%, three to five of the eight places stood dirty and as many people on the bench. Only while an
 * order isn't waiting on him. With no third cook in (gone home at one) the plates are his too, and he goes out between his rounds of them, as the
 * third cook did; none with no second cook in at the board
 */
export function helperOf<T extends Cook>(crew: T[]): T | null {
  return crew.find((w) => w.role === 'chef') ?? null
}
/**
 * (item 1975) how many of the orders in their stores want the second cook now: none of them with no room on the board for what he'd bring (`room`, fireSlots' boardRoom). In the
 * busiest of a night he stood by a full board half his time and more, the places dirty out on the floor, kept from helping there by orders he couldn't have fetched
 */
export const ordersForCook = (inStores: number, room: number) => (room > 0 ? inStores : 0)
/**
 * (item 1975) whether one of the floor's has a hand free: at nothing (their `phase`), in at their place and not off home. One still on their way in from the door was at nothing either: coming
 * on at midnight, she kept the cook at his board for half an hour, seven of the eight places dirty
 */
export const freeHand = (phase: string, inNow: boolean, off: boolean) => inNow && !off && (phase === 'idle' || phase === 'toWait')
/**
 * (item 1975) whether the only cook in goes out to the dirty places before what he'd get ready for later (the used skewers, the low rack, the pots nobody's asked for): somebody on the
 * bench (`bench`, how many) with a place left dirty (`dirty`), the floor all at something, no order of his own to go for (`due`), skewers enough to go on with. With one server at the
 * till for an hour on end she washed skewers, filled the rack and raked the coals, seven of the eight places dirty and six people waiting
 */
export const seatsFirst = (s: { bench: number; dirty: number; serversBusy: boolean; due: number; skewers: boolean }) => s.bench > 0 && s.dirty > 0 && s.serversBusy && s.due <= 0 && s.skewers

/** (item 842) how long a customer's bowls or tokkuri wait on the busy third cook before a free hand fills or pours them (the game's minutes) */
export const HELP_AFTER = 10
/** (item 1965) all three places at the plating place taken: what comes off the fire for a fourth customer can only wait beside it (up to an hour and a quarter, and as often as not its customer
 * was gone by then); and how many jobs of her own come between two she carries out, one only with it full */
const PLACES_FULL = 3, OWN_BETWEEN = 2
/**
 * (item 1965) whether the only cook in carries what's plated out before her own next job, the oldest of it having stood `wait` minutes, the floor all at something. With orders or a dish of hers
 * somebody waits on (`owed`) turn about with those (`own`, how many of them she's done since she last carried one), OWN_BETWEEN to each, one with the plating place full: one out and back is nine minutes
 * for one dish, a trip to the stores six for two or three customers'. Over four nights with one server in and her the only cook, what came off the fire stood there 33 minutes on average and 96 at
 * the most, ten plates at three in the morning, while she washed skewers, filled the low rack and put the next pot of rice on
 */
export const carriesFirst = (s: { wait: number; plated: number; serversBusy: boolean; owed: boolean; own: number }) =>
  s.serversBusy && s.wait >= HELP_AFTER && (!s.owed || s.own >= (s.plated >= PLACES_FULL ? 1 : OWN_BETWEEN))
/** (item 1037, the Tester window's 890) how long a customer's bowls wait on the busy third cook before the second cook leaves his board to
 * fill them himself (the game's minutes; the servers lend a hand at HELP_AFTER): at HELP_AFTER he was out for them 34 to 47 times an
 * evening, the orders waiting on him to be fetched and skewered meanwhile, every grilled dish the later to the plating place (from the
 * order to it 28.0 minutes, 29.5 after; the whole 3 minutes later to the customer). The third cook's runs (BOWL_RUN) fill the most of them */
export const HELP_FILL = 20
/** (item 845) how long what's plated, or the bowls filled at the counter, wait with both servers busy before the second cook carries them out
 * (the game's minutes: late at night, the servers tired at half their pace, they waited as long as an hour) */
export const HELPER_AFTER = 4
/** (item 1525) the same, sooner (helperJobs' `after`), with nothing of his own waiting on whoever goes out (item 1902: the second cook, no
 * order in its store for him); still not at once, the servers' first */
export const RUNNER_AFTER = 2
/** (item 1005, the Tester window's 874) how long a tokkuri's been asked for (the game's minutes) before it's poured ahead of the rice and
 * soup, the bowls and the dishes: a pour's a few seconds at the station, and at the back of everyone's list 6 of 19 were never poured in three
 * days, 4 more too late, the customer gone */
export const SAKE_FIRST = 10
/** whether any tokkuri asked for (how long each has been waited on, the game's minutes; -1 for one whose customer isn't sat) is overdue */
export const sakeOverdue = (waits: number[]) => waits.some((m) => m >= SAKE_FIRST)

/** what the second cook may go out for just now, the first that can be had first: nothing unless he's free (at his board, no round of his own
 * on and none of the orders waiting for him, the shop open, him on duty); a takeaway packed with its customer waiting for it (item 1004: the
 * Tester window's 874 saw two wait from 04:37 to the close, the servers clearing and washing, him idle); what's plated, then the bowls at
 * the counter, once they've waited
 * HELPER_AFTER with the servers all busy; a tokkuri poured and waiting as long; then, with the third cook swamped (HELP_AFTER), a tokkuri
 * poured, and the bowls filled (item 1005: the sake before the bowls, a pour's a few seconds; last, it was poured 2 times in three days).
 * (item 1029, the Tester window's 883) the takeaway first still (its customer stood in the genkan for it); the rest by how far past its own
 * wait each has gone (the game's minutes), the furthest first, those as far in the order above: last of all, the bowls to fill were never
 * come to. Him out with the food and the boxes 43 to 51% of the evening, of the rice and soup's 35 to 59 minutes' wait for someone to fill
 * them, 80 to 90% of what was past HELP_AFTER was them ready to fill, the servers busy and him out: what's plated a server takes in the end,
 * the bowls no one but the third cook, at the stove for twenty minutes at a time */
export function helperJobs(s: { free: boolean; serversBusy: boolean; foodWait: number; bowlsWait: number; swampedBowls: boolean; swampedSake: boolean
  /** how long the oldest tokkuri poured and waiting at the station has been asked for (-1: none) */
  pouredWait: number
  /** (item 1004) how long the oldest takeaway packed, its customer waiting, has waited (-1: none he can take) */
  boxWait?: number
  /** (item 1029) with the third cook swamped, how long the oldest customer's bowls and the oldest tokkuri have been asked for (the game's
   * minutes; none given: just come to HELP_AFTER) */
  fillWait?: number; pourWait?: number
  /** (item 1525) how long what's plated, the bowls at the counter and a takeaway wait with the servers busy before he takes them (the game's
   * minutes; HELPER_AFTER, the second cook's, if not given) */
  after?: number
  /** (item 1902) how many places are left dirty with no one on their way to them, and whether someone's on the bench for a seat */
  dirty?: number; seatWait?: boolean }) {
  type Job = 'box' | 'food' | 'bowls' | 'fill' | 'pour' | 'tokkuri' | 'clear'
  const jobs: Job[] = []
  if (!s.free) return jobs
  const after = s.after ?? HELPER_AFTER
  if (s.serversBusy && (s.boxWait ?? -1) >= after) jobs.push('box')
  // (item 1033, the Tester window's 886: what's plated and has waited as long as the bowls do before he's sent for them (HELP_AFTER) next,
  // before the rest: by how far past alone, he went off to fill bowls with a dish waiting 6 to 8 minutes at the plating place, some over 10,
  // and carried dishes 4 or 5 times an evening where he had 7; the later grilled courses came the later. A grilled fish cools as it waits,
  // and a carry's quicker than a fill's walk to the cooker and the pot)
  const foodFirst = s.serversBusy && s.foodWait >= HELP_AFTER
  if (foodFirst) jobs.push('food')
  // (item 1902: a place left dirty with both servers busy: ahead of the rest while someone waits for a seat, else after them all)
  const clears = s.serversBusy && (s.dirty ?? 0) > 0
  if (clears && s.seatWait) jobs.push('clear')
  const rest: [Job, number][] = []
  if (!foodFirst && s.serversBusy && s.foodWait >= after) rest.push(['food', s.foodWait - after])
  if (s.serversBusy && s.bowlsWait >= after) rest.push(['bowls', s.bowlsWait - after])
  if (s.serversBusy && s.pouredWait >= HELP_AFTER) rest.push(['tokkuri', s.pouredWait - HELP_AFTER])
  if (s.swampedSake) rest.push(['pour', Math.max(0, (s.pourWait ?? HELP_AFTER) - HELP_AFTER)])
  // (item 1037: his own orders first; the bowls only once they've waited HELP_FILL, how far past it)
  if (s.swampedBowls && (s.fillWait ?? HELP_AFTER) >= HELP_FILL) rest.push(['fill', (s.fillWait ?? HELP_AFTER) - HELP_FILL])
  // (stable: as far past, as they were)
  rest.sort((a, b) => b[1] - a[1])
  for (const [j] of rest) jobs.push(j)
  if (clears && !s.seatWait) jobs.push('clear')
  return jobs
}

/** (item 1029, the Tester window's 883) how many customers' bowls the third cook fills in a go: one set down at the serving counter and
 * another's waiting that can be filled, straight back from the counter to the cooker or the pot for it (of a bowl's six minutes most was his
 * walk, home between them, and back at his place what he took next was as often a dish at the stove for twenty) */
// (item 1038 tried two, and taken back (the Tester window's 895: the two side by side, two sets each of an ordinary evening and a rush,
// at the same time): at two a go the grilled dishes came the later, 52.5 against 55.9 minutes on an ordinary evening, 53.6 against 55.1
// in a rush, fewer of them within the hour in all four sets (78% against 60%, 75% against 63%), the more of it waiting at the pass; the
// rice and soup only a little sooner. The grilled fish is what the shop's for: three)
export const BOWL_RUN = 3
/** whether he goes on from the counter to the next customer's bowls: fewer than BOWL_RUN filled this go; nothing more pressing (the fire's
 * call, a dish at its end, the plating place running low, a tokkuri overdue: `pressing`); another's that can be filled now (`fillable`: the
 * rice cooked or the soup hot, a clean bowl); a row free at the counter for them (`row`) */
export const bowlRunGoes = (done: number, s: { pressing: boolean; fillable: boolean; row: boolean }) =>
  done < BOWL_RUN && !s.pressing && s.fillable && s.row

/**
 * (item 1098, the owner's 「我覺得打飯 + 味僧湯，可以交給服務員就好，動線規劃好即可。」) whose a customer's rice and soup are to fill at the
 * warmer (the cooker and the pot) and carry out: the servers' while one's at work (in at their place, not gone home), the owner's serving the
 * floor with none hired, and anyone's with no crew at all; the third cook's only with no server in (before they've come, after they've gone),
 * as they all were before. Their cooking stays his: the rice washed and put on, the soup made and topped up.
 */
export const bowlsByServers = (s: { crew: boolean; ownerServes: boolean; serversIn: number }) => !s.crew || s.ownerServes || s.serversIn > 0
/** (item 1098) how much longer (the game's minutes) a customer's bowls have waited than what's plated before a free server fills them first:
 * the hot food a little ahead, then whichever's waited the longer (the bowls from their asking, the food from the first of it set out) */
export const FILL_LATE = 6
/** (item 1858) how long a customer's rice and soup wait for their own first dish off the fire, to go out on the one tray with it (the game's minutes), before a server
 * makes a trip of them alone. They're asked for as the customer sits down and always fillable at once, so they went ahead of every plate that stood ready: one
 * trip out for the bowls, 12 m and 12 back, another for the fish, both servers walking all evening. A set meal's brought all together anyway */
export const WITH_FOOD = 90
/** whether a customer's bowls are a trip of their own: asked for `waited` minutes ago (-1: not asked), their first dish off the fire yet to come (`foodToCome`) */
export const bowlsAlone = (waited: number, foodToCome: boolean) => waited >= 0 && (!foodToCome || waited >= WITH_FOOD)
/**
 * (item 1965, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」) what whoever's off for a customer's plate does about the rice and soup that customer's still owed (`owed`: some of it there to be
 * filled now): filled on the way ('fill'), all of it out on the one tray, whoever it is that goes: the floor's server, the one at the dishes, a cook lending a hand. Only the floor's server did. A plate
 * any other took went out alone, the bowls a trip of their own after it, behind the till and the places to clear: of 32 never served one evening 25 were rice and soup, cooked and there all the while,
 * those who'd asked for them sat 48 minutes by a finished fish and gave them up. There's room at the cooker and the pot for one: with somebody else there (`taken`), a plate that's stood less than
 * COOKER_WAIT is let stand a moment ('wait': another customer's first, if one's ready); after that it goes as it is ('go'), the bowls after it ahead of the next plate (bowlsBeforeFood)
 */
export const COOKER_WAIT = 8
export const bowlsWithPlate = (s: { owed: boolean; taken: boolean; wait: number }): 'fill' | 'wait' | 'go' =>
  !s.owed ? 'go' : !s.taken ? 'fill' : s.wait < COOKER_WAIT ? 'wait' : 'go'
export const bowlsBeforeFood = (bowlsWait: number, foodWait: number) => bowlsWait >= 0 && (foodWait < 0 || bowlsWait - FILL_LATE >= foodWait)
