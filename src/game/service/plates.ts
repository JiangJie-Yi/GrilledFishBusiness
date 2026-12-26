import { MINUTES_PER_SECOND } from '@/game/world/clock'
import type { ClothNeed } from './barCloth'
import { PLATE_DIMS, type PlateKind } from './plateSize'
// The plates: all of them kept on the dish racks (碗盤櫃). The kitchen (the third cook; with none, the second; with neither, the owner) brings
// a few at a time across to the chef's plating place on the cook table, beside him, and he plates what's grilled there; a server comes into
// the kitchen to him for each plate ready and carries it to its customer (no pass on the bar between: the owner's), clears the plates
// they've done with to the sink (the sticks left on them into the bin beside it), and rinse them, put them in the dish washer under it (洗碗機;
// a dryer (烘碗機) until 2026-11-10, the owner's) and, washed, take them back to the racks (the owner's: the kitchen plates, the floor only
// carries; one server clears, the other washes). The player can work the washer by hand too (Sink: its door, its basket).

/** how many plates the racks hold when full (and how many the shop has: two hundred, the owner's, 2026-11-11; it was fifty) */
export const RACK_FULL = 200
/** the clean plates stacked at the chef's plating place for plating on, at most, and the fewest before the kitchen goes for more */
// (item 630, the owner's 「客人很容易等太久」: 4 and 2, and in a rush there was no clean plate there 45% of the time, what came off the fire
// held by it for one while the racks stood full (171 to 194): a taller stack, seen to sooner)
export const STACK_CAP = 8
export const STACK_LOW = 4
/** how many plates one person carries at a time (a stack in the hands or on the tray) */
export const CARRY = 5
/** the dirty plates at the sink are washed once there are this many (or straight away when the racks have run out) */
export const WASH_AT = 5
/** (item 1486) this many in the sink (the staff's: not the counter's stack), and the dishes' server puts a load in the washer before they help
 * clear a place for someone on the bench: two loads' worth waiting */
export const SINK_HIGH = 2 * WASH_AT
/** the dish washer-dryer under the sink: how many plates it takes (the owner's, 2026-11-10: six to eight), and how long a load takes to wash
 * and dry (seconds: about eight, the owner's; it was a dryer, thirty) */
export const DRYER_CAP = 8
export const DRY_S = 8

/** the dish dryer: how many plates are in it, and its time left drying (null: not running, empty or being loaded; 0: done, the plates dry) */
export type Dryer = { n: number; left: number | null }
/**
 * The draining basket on the sink's counter (the owner's, 2026-11-10: the washer first; while it's washing, or full, the sink's plates are
 * washed by hand and stood in the basket beside it to drain, then taken to the racks): how many it holds, how long they take to drain dry
 * (seconds, from the last put in), and how long a plate takes to wash by hand (the washer's are rinsed in half a second)
 */
// (thirty at least (the owner's, 2026-11-11): its plates stood close, its length on to the counter's end)
export const DRAIN_CAP = 30
// (ten game minutes (the owner's, 2026-11-12: washed, a plate stands in the basket beside the sink to drain about ten game minutes before it's
// taken in; it was twenty)
export const DRAIN_MIN = 10
export const DRAIN_S = DRAIN_MIN / MINUTES_PER_SECOND
/** (item 1955, the owner's 「濾水籃有點過於簡陋」: a restaurant's wire rack in the woven basket's place) its bays, a wire either side of each and two plates
 * to it: the bay the `k`-th put in stands in, and which of the two it is there (0 leaning back on the bay's wire, 1 before that one's face). One to a
 * bay first, from the basin's end on, so a few stand apart and drain; the seconds once every bay has one */
export const DRAIN_BAYS = DRAIN_CAP / 2
export const drainBay = (k: number) => k % DRAIN_BAYS
export const drainRow = (k: number) => Math.floor(k / DRAIN_BAYS)
export const HAND_EACH = 1.2

/**
 * How dirty each plate is (0 clean .. 1), the owner's (2026-11-13: "a plate soaking should come clean; one eaten off should be dirty"): a plate
 * done with is left dirty by what was eaten off it, the more the dirtier (DIRT_BASE for the first, DIRT_EACH for each after: a smear of glaze,
 * crumbs, a skewer's char); in the sink under water it comes clean a little at a time by itself (the dirtiest in SOAK_S of the shop's seconds),
 * TAP_FASTER times as fast under the running tap; scrubbed by hand it takes the longer the dirtier it is (a soaked one quicker); through the
 * washer it comes out clean, however dirty it went in.
 */
export const DIRT_BASE = 0.45
export const DIRT_EACH = 0.12
export const plateDirt = (eaten: number) => (eaten <= 0 ? 0 : Math.min(1, DIRT_BASE + DIRT_EACH * (eaten - 1)))
export const SOAK_S = 90
export const TAP_FASTER = 3
/** a plate's dirt `dt` seconds on: in the water (`wet`) coming clean, the more under the running tap (`tap`); out of it, as it was */
export const soakStep = (dirt: number, dt: number, wet: boolean, tap = false) => (wet ? Math.max(0, dirt - (dt / SOAK_S) * (tap ? TAP_FASTER : 1)) : dirt)
/** how long a plate takes to scrub by hand (seconds): the dirtier, the longer; one soaked clean, a rinse */
export const handTime = (dirt: number) => HAND_EACH * (0.35 + 0.65 * Math.min(1, Math.max(0, dirt)))
/** clean enough to see none on it */
export const CLEAN_AT = 0.03
/** the draining basket: how many plates stand in it, and how long till they're dry (null: empty; 0: dry, to be taken to the racks) */
export type Drain = { n: number; left: number | null }
const NO_DRAIN: Drain = { n: 0, left: null }

/** whether the kitchen goes for plates now: the plating place's stack (with what's on its way to it) running low, and the racks not bare */
export const platerGoes = (stock: number, coming: number, rack: number) => stock + coming < STACK_LOW && rack > 0
/**
 * whether plates come before a dish made at the stove, the fryer or the board, a good while away from the plating place (item 630): its stack short of
 * full; with the one cook on his own (`lone`, item 1844) short of what's on the fire. He'd go across the kitchen for the one plate to make eight, ten of a
 * night's seventeen runs for them, the customer's dish a turn later each time
 */
export const platesBeforeDish = (s: { stock: number; coming: number; rack: number; lone: boolean; onFire: number }) =>
  s.rack > 0 && s.stock + s.coming < (s.lone ? Math.min(STACK_CAP, s.onFire + 1) : STACK_CAP)
/** how many it brings: up to the plating place's stack full, no more than it carries or the racks have */
export const platesToBring = (stock: number, rack: number) => Math.max(0, Math.min(STACK_CAP - stock, CARRY, rack))

/**
 * The low rack by the cook table (矮碗盤架; the owner's, 2026-11-11): a store of clean plates a few steps from the plating place. The plating
 * place's stack is kept up from it while it has any (from the dish racks across the kitchen only when it's bare); it's filled from the racks a
 * carry at a time when it's run low and the kitchen has nothing else to do.
 */
export const LOW_FULL = 20
/** every plate the shop has: the dish racks full, and the low rack's besides (the owner's, 2026-11-11: the racks full) */
export const PLATES_ALL = RACK_FULL + LOW_FULL
/** how the day's washing up starts (the owner's, 2026-11-13, item 82, to try the washing up with: "six dirty plates there from the start, four
 * clean ones in the draining basket"): six dirty plates waiting on the counter by the sink, four washed and dry in the basket; all of them the
 * racks' own, so the shop's plates still number PLATES_ALL */
export const START_DIRTY = 6
export const START_DRAIN = 4
/** the racks as the day starts: full but for those */
export const rackAtStart = () => RACK_FULL - START_DIRTY - START_DRAIN
export const LOW_LOW = 15
/** whether the low rack's to be filled now: it (with what's on its way to it) run low, and the racks not bare */
export const lowGoes = (low: number, coming: number, rack: number) => low + coming < LOW_LOW && rack > 0
/** how many are brought to it: up to it full, no more than one carries or the racks have */
export const lowToBring = (low: number, rack: number) => Math.max(0, Math.min(LOW_FULL - low, CARRY, rack))
/** where the plating place's plates come from: the low rack while it has any, else the racks */
export const plateSource = (low: number): 'low' | 'rack' => (low > 0 ? 'low' : 'rack')

/** the racks' count once plates are put back: as many as there's room for */
export const putBack = (rack: number, n: number, full = RACK_FULL) => Math.min(full, rack + n)

/** whether the sink's dirty plates are washed now: a batch of them, or any at all once the racks are bare; never while the dryer's drying or
 * has dried plates in it still (they come out first), nor with it full */
export const washNow = (dirty: number, rack: number, dryer: Dryer) =>
  dirty > 0 && dryer.left === null && dryer.n < DRYER_CAP && (dirty >= WASH_AT || rack === 0)
/** the washer busy: washing, or full and not yet started (its clean plates waiting to be taken out aren't busy: they're taken out, and it's free) */
export const washerBusy = (d: Dryer) => (d.left !== null && d.left > 0) || (d.left === null && d.n >= DRYER_CAP)
/** (item 1486) the washer wants the dishes' server now, ahead of their helping on the floor (filling a customer's rice and soup, clearing a
 * place for the bench): done, its clean ones still in it (`washer`: the bowls, chopsticks and renge washed with the plates), or standing
 * empty with SINK_HIGH waiting in the sink. Two short trips to the racks or one to put a load in; left, nothing more could be washed (the
 * auto-run's rush kept them at the bowls: two loads all night, the sink at 24 of the staff's) */
export const washerCalls = (sink: number, rack: number, dryer: Dryer, washer = 0) =>
  (dryer.left === 0 && dryer.n + washer > 0) || (sink >= SINK_HIGH && washNow(sink, rack, dryer))
/** (item 1889) which plates go in the washer: the round ones. The long plate (39 cm) and the platter (41) are longer than its basket's deep (29), and too tall for it on
 * end: they're washed by hand (by the staff; what the player puts in it is theirs) */
export const WASHER_DEEP = 0.29
export const fitsWasher = (kind: PlateKind) => PLATE_DIMS[kind].l <= WASHER_DEEP
/** the sink's plates from `pile` up (the counter's stack left out), told over: how many go in the washer, how many are for washing by hand */
export function sinkSplit(kinds: readonly PlateKind[], dirty: number, pile: number) {
  let fits = 0, big = 0
  for (let i = pile; i < dirty; i++) if (fitsWasher(kinds[i] ?? 'round')) fits++; else big++
  return { fits, big }
}
/** as one stacks them in the sink: the big ones at the bottom, the round ones on them (`from` up; each with how dirty it is), the order of each kept */
export function stackSink(kinds: PlateKind[], dirt: number[], from: number) {
  const all = kinds.map((k, i) => ({ k, d: dirt[i] ?? DIRT_BASE })).slice(from)
  const sorted = [...all.filter((x) => !fitsWasher(x.k)), ...all.filter((x) => fitsWasher(x.k))]
  sorted.forEach((x, i) => { kinds[from + i] = x.k; dirt[from + i] = x.d })
}
/** (item 1889) a load for the washer: this many things of its own waiting (round plates and bowls); the sink wants seeing to however few of them there are with this many
 * things in it; and with this many plates waiting to be carried out to customers, those first, till the sink holds SINK_FULL */
export const LOAD_AT = 5
export const SINK_AT = 8
export const FOOD_FIRST = 2
export const SINK_FULL = 14
/** how many of the big ones waiting are washed for their own sake, with nothing else to do */
export const BIG_AT = 3
/**
 * (item 1889, the owner's 「洗碗機我看到都忽略」: a busy night it washed one load or two, the last at closing, the sink 12.5 plates deep on average and 24 at the most: there was
 * always a plate ready to carry out, the dishes' server carried it, and what washerCalls says was only asked after that) what the dishes' server goes to at the sink before
 * any food's carried out: another on the floor to carry it (`servers`), no one at the sink, and not with food piling up at the plating place. The washer done: emptied; a
 * load for it, or the sink filling up: loaded (what's too big for it washed by hand while it runs), or straight to washing by hand
 */
export function sinkFirst(o: { duty: Duty; servers: number; sinkFree: boolean; food: number; fits: number; big: number; bowls: number; dryer: Dryer; washer: number; drain: number }): 'unload' | 'wash' | 'handwash' | null {
  if (o.duty !== 'dish' || o.servers < 2 || !o.sinkFree) return null
  const all = o.fits + o.big + o.bowls, own = o.fits + o.bowls
  if (o.food >= FOOD_FIRST && all < SINK_FULL) return null
  if (o.dryer.left === 0 && o.dryer.n + o.washer > 0) return 'unload'
  const idle = o.dryer.left === null && o.dryer.n < DRYER_CAP
  if (idle && own > 0 && (own >= LOAD_AT || all >= SINK_AT)) return 'wash'
  return all >= SINK_AT && o.big > 0 && o.drain < DRAIN_CAP ? 'handwash' : null
}
/** (item 1889) the washer started, how much longer it may run for whoever's done at the sink to wait by it (s): less than the way to their place and back */
export const WASHER_WAIT = 4
export const waitsBy = (d: Dryer) => d.left !== null && d.left <= WASHER_WAIT
/** whether the sink's dirty plates are washed by hand now (the washer first: only while it's busy): a batch of them (or any, the racks bare),
 * with room in the basket */
export const handNow = (dirty: number, rack: number, dryer: Dryer, drain: Drain) =>
  dirty > 0 && washerBusy(dryer) && drain.n < DRAIN_CAP && (dirty >= WASH_AT || rack === 0)
/** a plate washed by hand: out of the sink, stood in the basket to drain (all of them draining from then) */
export const handOne = (dirty: number, drain: Drain): { dirty: number; drain: Drain } =>
  dirty > 0 && drain.n < DRAIN_CAP ? { dirty: dirty - 1, drain: { n: drain.n + 1, left: DRAIN_S } } : { dirty, drain }
/** the basket, a moment on: draining, dry at 0 */
export const drainTick = (d: Drain, dt: number): Drain => (d.left !== null && d.left > 0 ? { n: d.n, left: Math.max(0, d.left - dt) } : d)
/** a trip's worth of the drained plates out of the basket, to the racks (none while they're wet) */
export const unbasket = (d: Drain) => {
  const take = d.left === 0 ? Math.min(CARRY, d.n) : 0
  const n = d.n - take
  return { take, drain: { n, left: n > 0 ? d.left : null } as Drain }
}
/** a plate washed: out of the sink into the dryer (not while it's full) */
export const washOne = (dirty: number, dryer: Dryer): { dirty: number; dryer: Dryer } =>
  dirty > 0 && dryer.n < DRYER_CAP && dryer.left === null ? { dirty: dirty - 1, dryer: { n: dryer.n + 1, left: null } } : { dirty, dryer }
/** whether the dryer's shut and started now: what's in it, once the sink's washed empty or it's full */
export const dryerStarts = (dirty: number, dryer: Dryer) => dryer.left === null && dryer.n > 0 && (dirty === 0 || dryer.n >= DRYER_CAP)
/** the dryer, a moment on: counting down while it dries, done at 0 */
export const dryerTick = (dryer: Dryer, dt: number): Dryer => (dryer.left !== null && dryer.left > 0 ? { n: dryer.n, left: Math.max(0, dryer.left - dt) } : dryer)
/** (item 1889) how many of the washer's plates one takes back to the racks at a time: its whole basket, a stack on the tray (it was CARRY, two trips
 * across the kitchen for each load, what kept the dishes' server from ever putting the next one in) */
export const UNLOAD_CARRY = DRYER_CAP
/** a trip's worth of the dried plates out of the dryer; emptied, it's free for the next load */
export const unload = (dryer: Dryer) => {
  const take = dryer.left === 0 ? Math.min(UNLOAD_CARRY, dryer.n) : 0
  const n = dryer.n - take
  return { take, dryer: { n, left: n > 0 ? dryer.left : null } as Dryer }
}

/** what the washer's doing, as it's seen: empty, plates in it waiting, washing, done (the plates clean in it) */
export type DryerPhase = 'idle' | 'loaded' | 'washing' | 'clean'
export const dryerPhase = (d: Dryer): DryerPhase => (d.left === null ? (d.n > 0 ? 'loaded' : 'idle') : d.left > 0 ? 'washing' : 'clean')
/** its door: not to be opened while it washes */
export const canOpen = (d: Dryer) => dryerPhase(d) !== 'washing'
/** the player loading it, its door down (the owner's: click to put the sink's dirty plates in its basket): as many of the sink's as there's
 * room for; none while it washes, nor while it's still got clean ones in it (they come out first) */
export const playerLoad = (dirty: number, d: Dryer) => (d.left === null ? Math.max(0, Math.min(dirty, DRYER_CAP - d.n)) : 0)
/** shut by the player with plates in it, not yet started: it starts */
export const shutStarts = (d: Dryer) => d.left === null && d.n > 0

/** how long a plate's been left dirty at a seat (the frame clock's seconds, as the shop's minutes) before it can't wait: the seat isn't sat
 * at again till it's cleared (Roasting's `used`) */
export const CLEAR_LATE = 20
/** a server's part of the work (the owner's: one clears, the other washes; a lone server does it all) */
export type Duty = 'floor' | 'dish' | 'all'
/** what a free server does next */
export type Chore = 'serve' | 'clear' | 'cloth' | 'wash' | 'handwash' | 'unload' | 'unbasket' | 'skewers' | null
/**
 * What a free server does next, by their duty. Food plated at the chef's plating place for a seated customer goes to them first, whoever carries it; then the
 * floor's server clears the plates left dirty at the seats to the sink, and the dishes' server takes the washer's clean plates (or the basket's
 * drained ones) back to the racks (first of all, when the racks are bare), washes what's in the sink into the washer, or, while it's busy,
 * by hand into the draining basket (item 1486: the washer's clean plates out the moment it's done, and a load in with SINK_HIGH waiting,
 * before they help clear a place for someone on the bench). `dirty`: plates left at the seats; `sink`: in the sink, waiting to be washed. With nothing else to do,
 * either of them takes the used skewers' bucket to the sink, washes them and puts them back in the clean ones' (`skewers`: they're due, game/
 * skewers' washGoes; the owner's, 2026-11-11: an idle server's job, not the cooks'); with the clean ones down to their last few ('urgent',
 * washUrgent), before anything but a plate to carry or the bare racks (item 47: the floor's server alone took them, and a busy evening never
 * left them idle: none washed all evening, and late at night the cooks stood an hour and a half with none).
 */
export function nextChore({ duty, serve, dirty, sink: inSink, big = 0, rack, dryer, drain = NO_DRAIN, skewers = false, dirtyAge = 0, wares, seatWait = false, cloth }: { duty: Duty; serve: boolean
  dirty: number; sink: number; rack: number; dryer: Dryer; drain?: Drain; skewers?: boolean | 'urgent'
  /** (item 1889) how many of the sink's plates are too big for the washer (fitsWasher): washed by hand, BIG_AT of them */
  big?: number
  /** how long the longest left of the dirty plates at the seats has been there */
  dirtyAge?: number
  /** someone waiting on the bench for a seat: a place left uncleared is a seat they can't have (no one's seated at one till it's cleared:
   * item 600), so the dishes' server clears it too, after carrying food out, before their washing up */
  seatWait?: boolean
  /** (item 1407) what their cloth for the bar wants (game/service/barCloth's clothNeed), as far as it can be seen to now: none of their own yet, fetched
   * before they clear a place; washed before another ('must'), or with nothing else to do ('due'). 'wait': none, and someone else at the pegs: no place
   * cleared till they've been */
  cloth?: ClothNeed | 'wait'
  /** the bowls, chopsticks and renge (game/ware, item 600): how many wait in the sink to go in the washer (`sink`: they go with its plates;
   * `wash`: enough of them to go in by themselves, or a kind run short), how many washed ones are in it, and whether a kind's run short in
   * the cabinets with some of it washed or waiting (`urgent`: as the racks bare, taken out and washed first) */
  wares?: { sink: number; wash: boolean; washer: number; urgent: boolean; out?: boolean } }): Chore {
  const dish = duty !== 'floor', floor = duty !== 'dish', sink = Math.max(0, inSink - big)
  // (item 1407: a place is cleared with a cloth of their own, not worn out)
  const places = cloth !== 'wait' && dirty > 0, clear: Chore = cloth === 'none' || cloth === 'must' ? 'cloth' : 'clear'
  const late = places && dirtyAge >= CLEAR_LATE
  const dried = dryer.left === 0 && dryer.n + (wares?.washer ?? 0) > 0, drained = drain.left === 0 && drain.n > 0
  // (a kind of bowl or the chopsticks with none clean left, some of it in the sink or the washer (`out`): the dishes' server sees to it first,
  // before carrying food, the floor's server carrying it meanwhile (the Tester's, item 600: all the rice bowls in the sink, they came back
  // in 67 s, both servers carrying food all the while); one server alone still carries the food first)
  // (and with one running low (wares.urgent: a few clean left): six washed and put back, they were used again while the other eighteen waited,
  // the dishes' server off carrying food and skewers (the Tester's, item 600: all the rice bowls thrown in the sink, none back in 150 s))
  if (duty === 'dish' && (wares?.out || wares?.urgent)) {
    if (dried) return 'unload'
    if (washNow(Math.max(1, sink), 0, dryer)) return 'wash'
  }
  // (item 1486, the second go: the dishes' server, two on the floor, sees to the washer before carrying food out while it calls (washerCalls:
  // done with its clean plates in it, or empty with SINK_HIGH waiting): one trip to put a load in, two to take one out, a load each eight
  // plates or so. Under the auto-run the plating place had one to three plates waiting all night, the dishes' server carried them, and the
  // washer, unloaded once at 22:45, stood empty till the shop shut, the sink up to 19 of the staff's (tests/e2e/_sink1486.mjs, outside git).
  // The one server doing it all ('all') still carries food first)
  if (duty === 'dish' && washerCalls(sink, rack, dryer, wares?.washer)) return dried ? 'unload' : 'wash'
  // (not before a plate's carried out, though someone's waiting on the bench for the seat: tried (item 53), the plates ready at the plating
  // place waited 72 of the shop's minutes for a server, not 20, and those waiting for their food 128, not 96; the seat freed little sooner)
  if (serve) return 'serve'
  const bare = rack === 0 || !!wares?.urgent
  if (dish && dried && bare) return 'unload'
  if (dish && drained && rack === 0) return 'unbasket'
  if (skewers === 'urgent') return 'skewers'
  // (item 1486: the washer kept going ahead of clearing for the bench, the dishes' server's own work: done, its clean plates out of it (two
  // short trips to the racks; left in it, nothing more could go in: washNow wants it empty); and a load in while it stands empty with
  // SINK_HIGH in the sink. Under the auto-run, someone on the bench all evening, it washed one load all night (22:45): done at 23:15, it stood
  // full of clean plates till the shop shut, the sink 12 to 28 of the staff's (tests/e2e/_sink1486.mjs, outside git), the pests' grime from it
  // 0.65 of the 0.89)
  if (dish && dried) return 'unload'
  if (dish && sink >= SINK_HIGH && washNow(sink, rack, dryer)) return 'wash'
  // (someone waiting for a seat and a place uncleared: cleared first by whoever's free (item 600: a place is sat at only once it's cleared, and
  // with the dishes' server left to their washing a rush let 12% fewer through, the floor's server carrying food, the places standing empty))
  // (but not the dishes' server with a kind of bowl or the chopsticks running low to wash: the floor's server clears, they wash (the Tester's:
  // everything thrown in the sink, the soup bowls came back in 102 s, not 39, the dishes' server off clearing places for the bench))
  if (seatWait && places && !(dish && wares?.urgent)) return clear
  // (the washer takes the sink's bowls and cutlery with its plates, or for themselves once there's a batch of them (game/ware's wareWashNow))
  if (dish && (washNow(sink, bare ? 0 : rack, dryer) || (!!wares?.wash && washNow(1, 0, dryer)))) return 'wash'
  if (dish && (handNow(inSink, rack, dryer, drain) || (big >= BIG_AT && drain.n < DRAIN_CAP))) return 'handwash'
  if (floor && places) return clear
  if (dish && drained) return 'unbasket'
  // (the dishes' server with nothing of their own to do: helps clear one left a while, as they help carry plates out (item 53))
  if (dish && late) return clear
  if (skewers) return 'skewers'
  return cloth && cloth !== 'wait' ? 'cloth' : null
}
/**
 * The dirty plates a server takes up on the way back from setting a plate down, as a server going by does (item 53): those at seats along the
 * same counter (`dirty`: each one's seat's counter and how far along from here; nobody gone for yet), the nearest first, up to a tray's three.
 */
export const ON_THE_WAY = 3
export function onTheWay<T extends { counter: number; far: number }>(counter: number, dirty: T[]): T[] {
  return dirty.filter((d) => d.counter === counter).sort((a, b) => a.far - b.far).slice(0, ON_THE_WAY)
}
/** (item 1965) put off by hand to measure a night without it (tests/e2e/_night1965.mjs, outside git): only the same counter's, and only after a plate */
export const CLEARS_ON = { on: true }
/** (item 1965) how long a place left dirty at the other counter waits (the game's minutes) before whoever's just served somebody goes round the corner for it */
export const CLEAR_ROUND = 8
/**
 * (item 1965, the owner's 「座位看有沒有辦法騰出10個位置」: ten places are only worth having if they can be sat at) What one who's just set something down, their tray empty, clears before going in: those along
 * the same counter (onTheWay); with none there and the corner clear (`corner`), the other counter's, somebody on the bench waiting for a seat (`bench`) or one of them left CLEAR_ROUND. Out on the floor
 * already, it's a few steps; in to their place first it was the last thing on their list, behind whatever came off the fire meanwhile, and over a whole night with ten seats a place stood dirty 69 minutes,
 * three to five people on the bench from eight till three (tests/e2e/_night1965.mjs, outside git)
 */
export function clearedNext<T extends { counter: number; far: number; age: number }>(counter: number, dirty: T[], { bench, corner }: { bench: boolean; corner: boolean }): T[] {
  const here = onTheWay(counter, dirty)
  if (here.length || !corner) return here
  const there = dirty.filter((d) => d.counter !== counter)
  return bench || there.some((d) => d.age >= CLEAR_ROUND) ? there.sort((a, b) => a.far - b.far).slice(0, ON_THE_WAY) : []
}
/**
 * (item 1406) The next of those a server went for that's still at its place: `carry`, the plates of their round in the order they go to them. Where they
 * go on to and which one they take up there by the one list (the place went by the order the plates had been set down in: with three to take they stood
 * at one place taking another's, then stepped out and in again for its own)
 */
export function nextToTake<T extends { key: number; phase: string }>(carry: readonly number[] | undefined, runs: readonly T[]): T | undefined {
  for (const k of carry ?? []) {
    const r = runs.find((x) => x.key === k)
    if (r?.phase === 'dirty') return r
  }
  return undefined
}
/**
 * (item 1608) How many of the things customers left at place `seat` are still on it, but for the one keyed `but` (being taken up): their plates,
 * set before them or left dirty (or a moment before going to the sink by themselves, nobody on the floor: 'clear' not begun), and the bowls and
 * the pair left as a thing of their own. Its paper's taken up only once there are none (barWipe's clearWay, closing's readyFor)
 */
export function leftOnPlace<T extends { key: number; seat: number; phase: string; t: number }>(seat: number, runs: readonly T[], but = -1): number {
  let n = 0
  for (const r of runs) if (r.seat === seat && r.key !== but && (r.phase === 'set' || r.phase === 'dirty' || (r.phase === 'clear' && r.t < 0))) n++
  return n
}
/** each server's duty: two or more, the first on the floor and the second at the dishes (any more on the floor); one alone does both */
export const dutyOf = (k: number, servers: number): Duty => (servers < 2 ? 'all' : k === 1 ? 'dish' : 'floor')

/**
 * The big bowl on the cook's table (the tasting bowl): what's tried by hand goes in it (the shop shut), and with the shop open the food cooked
 * for customers who've gone, kept warm till the next to order it has it. Its pieces lie in one row across it, so many side by side at the most
 * (by how wide each is: game/service/tray's trayPlace), never a second layer on them: with no room left the oldest is eaten up to make some
 * for the next (the owner's, 2026-11-12 and again 2026-11-13: "the tasting bowl's fish heaped like a mountain", at twenty, then still at two
 * layers of five).
 */
export const BOWL_ROW = 4
/** at most this many kept warm in it with the shop open, and how many of the oldest the staff eat up to keep to it */
export const BOWL_WARM_MAX = BOWL_ROW
export const warmToEat = (kept: number, max = BOWL_WARM_MAX) => Math.max(0, kept - max)

/**
 * The player washing up by hand (the owner's, 2026-11-12: "the player can wash by hand too, make it a flow"): pointed at the sink, what it
 * says; clicked, one dirty plate washed into the draining basket (handOne); the basket's plates, dried (DRAIN_MIN game minutes), taken
 * back to the racks a carry at a time (unbasket). What the sink and the basket say
 */
export const handWashSays = (dirty: number, drain: Drain) =>
  dirty <= 0 ? '沒有髒盤子' : drain.n >= DRAIN_CAP ? `瀝水籃滿了，先把乾的收回碗盤架（髒盤 ${dirty}）` : `點一下手洗一個，放進瀝水籃（髒盤 ${dirty}）`
// (item 1059: how many on one line, how they are on the next, each short and in data/tipText)
export const drainSays = (drain: Drain) =>
  drain.n <= 0 ? `0/${DRAIN_CAP} 個盤子・空的`
    : `${drain.n}/${DRAIN_CAP} 個盤子｜` + (drain.left !== null && drain.left > 0 ? `還要 ${Math.ceil(drain.left * MINUTES_PER_SECOND)} 分鐘瀝乾（遊戲時間）` : '乾了，點一下搬回碗盤架')
