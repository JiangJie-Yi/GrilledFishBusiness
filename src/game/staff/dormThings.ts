// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) The things of the room upstairs, by rule (BDD `dorm-things`): what's out by the season, whose things are on whose shelf, and what each
// does as it's clicked or used. Pure: rooms/dorm/roomState keeps what they're like just now, rooms/dorm/things draws them.
import type { Role } from '@/data/staff'
import type { RoomWord } from '@/data/homeTalk'
import type { NatureId } from '@/data/natures'
import { isCold, isHot } from '@/game/guests/dress'
import { dateAt } from '@/game/world/clock'
import type { HomeAct } from './dormActs'
import { WET, sinceTen } from './dormWash'

// ---------------------------------------------------------------- by the season
/** the cold months the low table's a kotatsu and the stove's out, the hot ones the fan; between them neither (the coats' and the heat's months, game/guests/dress) */
export type RoomSeason = 'cold' | 'hot' | 'mild'
export const roomSeason = (day: number, minute = 720): RoomSeason => { const m = dateAt({ day, minute }).getMonth() + 1; return isCold(m) ? 'cold' : isHot(m) ? 'hot' : 'mild' }

// ---------------------------------------------------------------- each one's own shelf at the head of their bed
/** what may stand on one (blender/dorm.py's Nk*), by where: at the back of the middle shelf, by them, on the mat under it to the left and the right, on its top to the left and the right; the
 * pennant on the wall */
export const NOOKS = {
  row: ['Books', 'BooksB'], by: ['Player', 'Facepack', 'Bells'], footL: ['Knives'], footR: ['Bag', 'Ball', 'Shirts'], topL: ['Goal', 'Postcard', 'Cat', 'Cup'], topR: ['Sake', 'Handheld', 'Bear'], wall: ['Pennant'],
} as const
export type Nook = (typeof NOOKS)[keyof typeof NOOKS][number]
/** by what they're like; by what they do down in the shop; and a woman's own */
const BY_NATURE: Readonly<Record<NatureId, readonly Nook[]>> = {
  cool: ['Books', 'Player', 'Postcard'], bold: ['Bells', 'Ball', 'Cup', 'Pennant'], sunny: ['Ball', 'Postcard', 'Player'], gentle: ['BooksB', 'Cat', 'Shirts'],
  shy: ['Books', 'Handheld', 'Cat'], hasty: ['BooksB', 'Bag', 'Goal'], dreamy: ['BooksB', 'Player', 'Postcard', 'Bear'], sharp: ['Books', 'Goal', 'Bag'],
}
const BY_ROLE: Partial<Record<Role, readonly Nook[]>> = { chef: ['Knives', 'Sake'], sous: ['Knives', 'Goal'], stock: ['Bells'], server: ['Bag'], part: ['Handheld', 'Shirts'] }
const slotOf = (n: Nook) => (Object.keys(NOOKS) as (keyof typeof NOOKS)[]).find((s) => (NOOKS[s] as readonly string[]).includes(n))!
/** what one living in has on theirs: never two in the one place, always something to read and something on its top, the same however often it's asked */
export function shelfOf(who: { id: string; role: Role; female?: boolean; nature?: NatureId }): Nook[] {
  const out = new Map<keyof typeof NOOKS, Nook>(), put = (n: Nook) => { const s = slotOf(n); if (!out.has(s)) out.set(s, n) }
  let h = 7
  for (const c of who.id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  for (const n of who.nature ? BY_NATURE[who.nature] : []) put(n)
  for (const n of BY_ROLE[who.role] ?? []) put(n)
  if (who.female) { put('Facepack'); put('Bear') }
  put(h % 2 ? 'Books' : 'BooksB')
  put((['Goal', 'Postcard', 'Cat', 'Cup'] as const)[h % 4])
  put(h % 3 ? 'Shirts' : 'Bag')
  return [...out.values()]
}

// ---------------------------------------------------------------- what can be clicked, and what each is like just now
/** the things of the room that do something as they're clicked (the stair, the television, the console, the bath's door, the chest, the safe and the balcony have ways of their own): the lamp's cord, the
 * window, the curtain before where they sleep, the closet, the three beds, the kettle, the basket on the table, the cup noodles, the fridge and a pudding in it, the books, the calendar, the clock, the
 * fan or the stove by the season, the long brazier, the washing machine, the bath's panel, the plant, whose turn it is, the wastebasket, the vacuum, the radio, the owner's ledger, his lamp, the sink, each
 * one's own shelf */
export const THINGS = ['lamp', 'window', 'curtain', 'closet', 'bed0', 'bed1', 'bed2', 'kettle', 'snacks', 'noodles', 'fridge', 'pudding', 'books', 'calendar', 'clock', 'air', 'hibachi', 'washer', 'tub', 'plant',
  'duty', 'bin', 'vacuum', 'radio', 'ledger', 'desk', 'sink', 'own0', 'own1', 'own2'] as const
export type ThingId = (typeof THINGS)[number]
/** the ones that open something to look at, and change nothing themselves */
export const READS: ReadonlySet<ThingId> = new Set<ThingId>(['calendar', 'clock', 'ledger'])

/** how many there are in the basket and on their shelf as it's filled; the bath's salts, none among them; the radio's stations; the washing machine's while, the kettle's to the boil, the bath's to run (the
 * clock's minutes) */
export const SNACKS = 7, NOODLES = 6, SALTS = 4, STATIONS = 3, SPIN = 34, BOIL = 9, FILL = 13
export type Things = {
  /** when it was last gone over (the clock's minutes in all; -1 never), and the day it is up there, from ten to ten */
  at: number; day: number
  /** the lamp over the table: out, its small light only, lit; as the player's left it, for tonight; how often that's been said something about; how long it's not been as it ought to be */
  lamp: 0 | 1 | 2; held: boolean; fuss: number; late: number
  /** shut, its paper slid open, the glass too; for how long it's been that; how wet the mat before it is (0..1); aired this morning */
  window: 0 | 1 | 2; open: number; wet: number; aired: boolean
  /** drawn by the player (gathered at its two sides else, so that those asleep behind it are seen); tonight */
  curtain: boolean; curtainHeld: boolean
  closet: boolean
  /** the gas under the kettle; how hot it is (0..1), for how long it's been on the boil; how often tea's been made today */
  ring: boolean; heat: number; boiling: number; teas: number
  /** mugs to be washed; what's in the basket, on the noodles' shelf */
  cups: number; snacks: number; noodles: number
  /** the fridge's door, how long it's stood open; whose puddings are in it; one eaten by somebody it wasn't for, not found out yet */
  door: boolean; doorFor: number; puddings: string[]; gone: { who: string; whose: string; at: number } | null
  /** today's looked up on the calendar */
  seen: boolean
  /** the fan or the stove; as the player's left it */
  air: boolean; airHeld: boolean
  /** how the coals glow (0..1) */
  embers: number
  /** the washing machine: 0 not started, on its way to SPIN, done; its door; tonight's put in it, for the morning */
  spin: number; hatch: boolean; packed: boolean
  /** the bath: how full, the tap on, which salts */
  tub: number; pour: boolean; salts: number
  /** the plant: how dry (0..1), how far in bloom (days looked after: 0..4) */
  dry: number; bloom: number
  /** whose turn it is to clean; it's been done today; how full the wastebasket is */
  duty: string; cleaned: boolean; bin: number
  /** the radio's station (0 off), the last one on; the lamp on the owner's desk; the sink's tap, for how long it's run */
  radio: number; station: number; desk: boolean; deskHeld: boolean; tap: boolean; tapFor: number
  /** nothing else is seen to by itself till then */
  next: number
}
export const newThings = (): Things => ({
  at: -1, day: -1, lamp: 0, held: false, fuss: 0, late: 0, window: 0, open: 0, wet: 0, aired: false, curtain: false, curtainHeld: false, closet: false, ring: false, heat: 0.4, boiling: 0, teas: 0,
  cups: 0, snacks: SNACKS, noodles: NOODLES, door: false, doorFor: 0, puddings: [], gone: null, seen: false, air: false, airHeld: false, embers: COALS, spin: 0, hatch: false, packed: false, tub: 0, pour: false, salts: 0,
  dry: 0.3, bloom: 1, duty: '', cleaned: false, bin: 0.3, radio: 0, station: 1, desk: false, deskHeld: false, tap: false, tapFor: 0, next: 0,
})
/** the coals left alone */
const COALS = 0.35

/** what's about the room as its things are gone over */
export type Around = {
  /** the clock's minutes in all; how hard it's raining; dark out */
  now: number; rain: number; dark: boolean
  /** those living in, by their place; which of them are up and about up here (not told: all of `living`), how many; how many lie asleep; off to bed just now, the light to go out */
  living: readonly string[]; here?: readonly string[]; up: number; abed: number; bed?: boolean
  /** those having a lie-down in the day */
  naps?: readonly string[]
  season: RoomSeason
  /** there's washing in the machine; it's to go out on the balcony today; there's some to go into it, of a night */
  drum: boolean; out: boolean; load?: boolean
  /** how long till the next of them's turn in the bath (the clock's minutes; null: nobody's yet) */
  bathIn: number | null
}
export const AROUND: Around = { now: 0, rain: 0, dark: false, living: [], up: 0, abed: 0, season: 'mild', drum: false, out: false, bathIn: null }
const isHere = (a: Around, id: string) => (a.here ? a.here.includes(id) : a.up > 0 && a.living.includes(id))
/** somebody up there who could be asked to a thing (not only one in the bath, or on the stair) */
export const anyone = (a: Around) => (a.here ? a.here.length > 0 : a.up > 0)
/** the day it is up there, from ten to ten, and the minutes gone of it */
const dayOf = (now: number) => Math.floor((now - 600) / 1440), into = (now: number) => sinceTen(now)

// ---------------------------------------------------------------- by itself
/** what's to be heard as it happens */
export type Rang = 'boils' | 'washed' | 'filled' | 'splash' | 'beep' | 'spins'
const QUIET: readonly Rang[] = []
/** the room not looked at for longer than this (the clock's minutes): found as those living there have it by now */
const AWAY = 25
/** the gas turned off by itself this long on the boil; a kettle cold again; the fridge complaining, shut again; the tap; the mat dry again; the coals back down; the plant dried out (minutes) */
const BOILED = 16, COLD = 100, BEEPS = 3, DOOR = 7, TAP = 12, DRIES = 140, GLOWS = 5, PARCHED = 3200, BIN_DAY = 0.25
/** in the evening the lamp's lit all the same this long after it's dark, with somebody up; and by the last of them abed */
const LATE_LIT = 24
/** the machine started by its timer, the minutes since ten; the bath's by its own if nobody has, this long before the first of them */
const TIMER = 30, BATH_TIMER = 14
const clamp = (k: number, a = 0, b = 1) => Math.max(a, Math.min(b, k))
/** the lamp by who's in: its small light left on for those down at work of a night, as for those asleep */
const lampFor = (a: Around): 0 | 1 | 2 => (!a.dark ? 0 : a.up ? 2 : 1)

/** on to `a.now`; what there was to hear of it meanwhile. A long while since it was last looked at (or never): as those living there have left it by now */
export function passTime(t: Things, a: Around): readonly Rang[] {
  let rang = QUIET
  const ring = (r: Rang) => { rang = [...rang, r] }
  const first = t.at < 0, gap = a.now - t.at, day = dayOf(a.now)
  if (t.day !== day) newMorning(t, day, a)
  if (first || gap < 0 || gap > AWAY) { settle(t, a, first ? AWAY : Math.max(0, gap)); t.at = a.now; return rang }
  if (gap <= 0) return rang
  t.at = a.now
  const m = into(a.now)
  // (the light: as the player's left it, for tonight; else by who's up, somebody at its cord (roomDue) or, nobody having got round to it, all the same)
  const want = lampFor(a), all = t.lamp === 2 && a.abed > 0 && !a.up
  if (all || (!t.held && t.lamp !== want)) {
    t.late += gap
    if (all ? !t.held || t.late > LATE_LIT / 2 : !want || !a.up || t.late > LATE_LIT) { t.lamp = all ? 1 : want; t.late = 0 }
  } else t.late = 0
  // (drawn last night: back once they're all up)
  if (t.curtain && !t.curtainHeld && !a.abed) t.curtain = false
  // (rain in at the open window, onto the mat)
  t.open += gap
  if (t.window === 2 && a.rain >= WET) { const was = t.wet; t.wet = clamp(t.wet + (gap / 16) * (0.35 + a.rain)); if (was < 0.05 && t.wet >= 0.05) ring('splash') } else t.wet = clamp(t.wet - gap / DRIES)
  // (the kettle)
  if (t.ring) {
    if (t.heat < 1) { t.heat += gap / BOIL; if (t.heat >= 1) { t.heat = 1; t.boiling = 0; ring('boils') } } else if ((t.boiling += gap) > BOILED) { t.ring = false; t.boiling = 0 }
  } else { t.heat = Math.max(0, t.heat - gap / COLD); t.boiling = 0 }
  if (t.door) { const was = t.doorFor; t.doorFor += gap; if (was < BEEPS && t.doorFor >= BEEPS) ring('beep'); if (t.doorFor > DOOR) { t.door = false; t.doorFor = 0 } }
  if (t.tap && (t.tapFor += gap) > TAP) { t.tap = false; t.tapFor = 0 }
  t.embers = COALS + (t.embers - COALS) * Math.exp(-gap / GLOWS)
  // (the washing: by its timer of a morning, if nobody's started it)
  if (!a.drum) t.spin = 0
  else if (t.spin > 0 && t.spin < SPIN) { t.spin = Math.min(SPIN, t.spin + gap); if (t.spin >= SPIN) ring('washed') } else if (!t.spin && m >= TIMER && m < 330) { t.spin = 0.01; t.hatch = false; ring('spins') }
  // (the bath)
  if (!t.pour && t.tub < 1 && a.bathIn !== null && a.bathIn <= BATH_TIMER) t.pour = true
  if (a.bathIn !== null && a.bathIn <= 0) t.tub = 1
  if (t.pour) { t.tub = clamp(t.tub + gap / FILL); if (t.tub >= 1) { t.pour = false; ring('filled') } }
  t.dry = clamp(t.dry + gap / PARCHED); t.bin = clamp(t.bin + (gap / 1440) * BIN_DAY)
  if (!t.airHeld) t.air = a.season !== 'mild' && a.up > 0
  // (nobody up: the radio off; the lamp on the desk goes with the big one, but as the player's left it)
  if (!a.up) t.radio = 0
  if (!t.deskHeld || !a.up) t.desk = a.dark && a.up > 0 && t.lamp === 2
  return rang
}
/** ten in the morning: a new day of it (whatever the player had set by hand is theirs to change again) */
function newMorning(t: Things, day: number, a: Around) {
  t.bloom = t.day < 0 ? t.bloom : clamp(t.bloom + (t.dry < 0.62 ? 1 : -1), 0, 4)
  t.day = day
  const n = a.living.length
  t.duty = n ? a.living[(a.living.indexOf(t.duty) + 1 || day % n) % n] : ''
  Object.assign(t, { held: false, fuss: 0, aired: false, curtainHeld: false, closet: false, teas: 0, snacks: SNACKS, noodles: NOODLES, gone: null, seen: false, airHeld: false, spin: 0, hatch: false, packed: false, tub: 0, pour: false, salts: 0, cleaned: false, deskHeld: false })
  t.puddings = [...a.living]
}
/** found so after `gap` minutes away from it: the light by the hour, nothing left on, nothing wet, the plant seen to */
function settle(t: Things, a: Around, gap: number) {
  const m = into(a.now)
  if (!t.held) t.lamp = lampFor(a)
  if (a.rain >= WET || a.dark || gap > 180) t.window = 0
  t.wet = 0; t.ring = false; t.boiling = 0; t.heat = Math.max(m < 420 && a.up ? 0.45 : 0, t.heat - gap / COLD); t.door = false; t.tap = false; t.doorFor = t.tapFor = 0; t.embers = COALS; t.radio = 0
  t.curtain = t.curtain && (t.curtainHeld || a.abed > 0)
  t.spin = a.drum ? clamp(m - TIMER, 0, SPIN) : 0
  // (run before the first of them's in it, kept hot under its lid for the rest of the night)
  t.pour = false
  if (t.tub < 1) t.tub = a.bathIn !== null ? (a.bathIn <= BATH_TIMER ? 1 : 0) : m > 900 && a.up + a.abed ? 1 : t.tub
  t.dry = clamp(t.dry + gap / PARCHED); if (t.dry > 0.62 && gap > 300) t.dry = 0.15
  t.bin = clamp(t.bin + (gap / 1440) * BIN_DAY); if (t.bin > 0.8 && gap > 300) t.bin = 0.15
  if (gap > 120) t.cups = 0
  if (m > 330) t.cleaned = true
  if (m > 90) { t.seen = true; t.aired = true }
  if (t.duty && !a.living.includes(t.duty)) t.duty = a.living[0] ?? ''
  if (!t.duty) t.duty = a.living[0] ?? ''
  if (!t.airHeld) t.air = a.season !== 'mild' && a.up > 0
  if (!t.deskHeld) t.desk = a.dark && a.up > 0 && t.lamp === 2
  t.late = 0; t.next = a.now + 2
}
/** how much of the lamp's lit (0..1) */
export const lampK = (t: Things) => (t.lamp === 2 ? 1 : t.lamp ? 0.27 : 0)
/** too dark to read by */
const dim = (t: Things, a: Around) => a.dark && t.lamp < 2

// ---------------------------------------------------------------- what there is to be seen to
/** something to be done, by a certain one of them or whoever's free; `rush`: at once, whatever they're at; `soon`: not left long */
export type Due = { act: HomeAct; who?: string; rush?: boolean; soon?: boolean }
/** bath to be run: from this long before the first of them (the clock's minutes) */
const RUN_FROM = 42
/** the kettle whistling this long gets them up from anything */
const WHISTLED = 7
/** a pudding of theirs gone: they've a look for it after this long */
const LOOKED_FOR = 10
const NONE: ReadonlySet<string> = new Set()
/** what one of those up there sees to next, by itself; null: nothing just now (`busy`: what's being seen to already) */
export function roomDue(t: Things, a: Around, busy: ReadonlySet<string> = NONE): Due | null {
  if (!a.up) return null
  const m = into(a.now), open = t.window === 2 && !a.abed, now = (d: Due) => (busy.has(d.act) ? null : d)
  if (a.rain >= WET && open) return now({ act: 'shut', rush: true })
  // (off to bed: the small light only; whoever left it on, or whatever for)
  if (a.bed) return t.lamp === 2 ? now({ act: 'lampLow', rush: true }) : null
  if (a.dark && !t.held && t.lamp < 2 && !busy.has('lampOn')) return { act: 'lampOn', soon: true }
  // (whistling: somebody gets up to it, the longer it does the less it matters what they're at)
  if (t.ring && t.heat >= 1 && !busy.has('brew')) return t.boiling > WHISTLED ? { act: 'brew', rush: true } : { act: 'brew', soon: true }
  if (a.now < t.next) return null
  const free = (act: HomeAct) => !busy.has(act), at = (act: HomeAct, soon = false): Due => (soon ? { act, soon } : { act })
  if (a.bathIn !== null && a.bathIn <= RUN_FROM && a.bathIn > BATH_TIMER && t.tub < 1 && !t.pour && free('runBath')) return at('runBath')
  if (t.wet > 0.05 && !open && !a.abed && free('mop')) return at('mop', true)
  if (t.tap && t.tapFor > 4 && free('rinse') && free('tapOff')) return at('tapOff')
  // (aired of a morning, shut again as it gets dark or cold, or before they're off to work)
  if (open && (a.dark || m > 300 || (a.season === 'cold' && t.open > 20)) && free('shut')) return at('shut')
  // (tea of a morning, and once they're up from work)
  if (!t.ring && free('cup') && free('brew') && ((m > 62 && m < 300 && !t.teas) || (m > 960 && t.teas < 2)) && free(t.heat > 0.6 ? 'brew' : 'boil')) return at(t.heat > 0.6 ? 'brew' : 'boil')
  if (t.bin >= 0.8 && free('rubbish')) return at('rubbish')
  if (t.gone && a.now > t.gone.at + LOOKED_FOR && isHere(a, t.gone.whose) && free('missed')) return { act: 'missed', who: t.gone.whose }
  if (t.cups >= 3 && free('brew') && free('rinse')) return at('rinse')
  if (!t.seen && m > 62 && free('leaf')) return at('leaf')
  if (t.dry > 0.6 && free('water')) return at('water')
  if (!t.aired && m > 66 && m < 200 && a.rain < WET && !a.abed && !t.window && free('openUp')) return at('openUp')
  if (!t.cleaned && m > 100 && m < 300 && isHere(a, t.duty) && free('vacuum')) return { act: 'vacuum', who: t.duty }
  if (!t.snacks && free('refill')) return at('refill')
  if (a.load && !a.drum && m > 985 && free('load')) return at('load')
  // (of an evening somebody puts it on)
  if (!t.radio && a.dark && !a.abed && m > 400 && Math.floor(a.now / 53) % 3 === 0 && free('radio')) return at('radio')
  return null
}
/** how much more (or less) any of them takes to a thing as the room is just now (0: not at all) */
export function lean(t: Things, act: HomeAct, id: string, a: Around): number {
  switch (act) {
    // (nobody reads or writes in the dark)
    case 'book': case 'manga': case 'diary': return dim(t, a) ? 0 : 1
    case 'vacuum': return (dim(t, a) ? 0.2 : 1) * (t.duty === id ? 1.6 : 0.7)
    case 'tea': return t.heat > 0.5 ? 1.5 : 0.6
    case 'tv': return t.radio ? 0.4 : 1
    case 'snack': return t.snacks ? 1 : 0
    // (one's own; now and then somebody else's)
    case 'pudding': return t.puddings.includes(id) ? 1 : t.puddings.length ? 0.22 : 0
    case 'cup': return t.noodles ? 1 : 0
    case 'warm': return a.season === 'hot' ? 0 : a.season === 'cold' ? 1.5 : 0.6
    case 'hum': return t.radio ? 1 : 0
    default: return 1
  }
}

// ---------------------------------------------------------------- what's come of it
/** what somebody up there has just done to one of the things (game/staff/dormChores' stretches say when) */
export type Deed = 'on' | 'low' | 'shut' | 'opened' | 'mopped' | 'boil' | 'off' | 'poured' | 'snack' | 'refill' | 'door' | 'doorTo' | 'pudding' | 'missed' | 'cup' | 'watered' | 'tied' | 'radio' | 'rinsed' | 'tapOff'
  | 'unload' | 'gathered' | 'loaded' | 'run' | 'seen' | 'warmed' | 'own' | 'swept' | 'tossed'
/** what they say over it (data/homeTalk's ROOM_WORDS) */
export type { RoomWord }
/** the least between two things seen to by themselves (the clock's minutes) */
const APART = 3
const SEEN_TO: ReadonlySet<Deed> = new Set<Deed>(['on', 'low', 'shut', 'opened', 'mopped', 'boil', 'poured', 'refill', 'missed', 'watered', 'tied', 'radio', 'rinsed', 'tapOff', 'unload', 'loaded', 'run', 'seen'])
/** done, by `who` ('' the player's own hand); what they say over it, if anything */
export function deed(t: Things, d: Deed, who: string, a: Around): RoomWord | null {
  const heard = a.up > 1
  if (SEEN_TO.has(d)) t.next = a.now + APART
  switch (d) {
    case 'on': t.lamp = 2; return null
    case 'low': { const out = !t.lamp; t.lamp = 1; return out ? 'dark' : null }
    case 'shut': { const wet = t.wet > 0.02 && a.rain >= WET; t.window = 0; t.open = 0; return wet ? 'rain' : null }
    case 'opened': t.window = 2; t.open = 0; t.aired = true; return 'air'
    case 'mopped': t.wet = 0; return null
    case 'boil': t.ring = t.heat < 1; return null
    case 'off': t.ring = false; t.boiling = 0; return null
    // (a mug each, to be washed by and by)
    case 'poured': t.heat = 0.6; t.teas++; t.cups = Math.min(4, t.cups + Math.max(1, a.up)); return heard ? 'tea' : null
    case 'snack': t.snacks = Math.max(0, t.snacks - 1); t.bin = clamp(t.bin + 0.03); return null
    case 'refill': t.snacks = SNACKS; return null
    case 'door': t.door = true; t.doorFor = 0; return null
    case 'doorTo': t.door = false; t.doorFor = 0; return null
    case 'pudding': {
      // (their own first; else whoever's: found out about later)
      const k = t.puddings.indexOf(who), took = t.puddings.splice(k < 0 ? 0 : k, 1)[0]
      t.bin = clamp(t.bin + 0.06)
      if (took !== undefined && took !== who && !t.gone) t.gone = { who, whose: took, at: a.now }
      return null
    }
    case 'missed': { const had = !!t.gone; t.gone = null; return had ? 'pudding' : null }
    case 'cup': t.noodles = Math.max(0, t.noodles - 1); t.bin = clamp(t.bin + 0.08); return null
    case 'watered': t.dry = 0; return null
    case 'tied': t.bin = 0; return heard ? 'bag' : null
    case 'radio': t.radio = t.radio ? 0 : t.station; return null
    case 'rinsed': t.cups = 0; return null
    case 'tapOff': t.tap = false; t.tapFor = 0; return null
    case 'unload': t.spin = 0; t.hatch = true; return null
    case 'loaded': t.hatch = false; t.packed = true; return null
    case 'run': if (t.tub < 1) t.pour = true; return heard ? 'bath' : null
    case 'seen': t.seen = true; return null
    case 'warmed': t.embers = Math.max(t.embers, 0.75); return null
    case 'swept': t.cleaned = true; return null
    case 'tossed': t.bin = clamp(t.bin + 0.1); return null
    default: return null
  }
}

// ---------------------------------------------------------------- the player's click
/** what a click's come to: which of its ways (data/dormThingsText has a word for each); what somebody up there is asked to, and who, if it's a certain one of them; whoever's to lie down (or get up); what the player's own
 * hand's done of it (`hand`), nobody being there to ask */
export type Pressed = { did: string; act?: HomeAct; who?: string; nap?: string; hand?: Deed }
/** what the player does with their own hand, nobody being up there to ask */
const BY_HAND: Partial<Record<HomeAct, Deed>> = { water: 'watered', rubbish: 'tied', rinse: 'rinsed', refill: 'refill', mop: 'mopped', load: 'loaded', unload: 'unload', brew: 'off' }
/** the thing clicked: changed there and then */
export function press(t: Things, id: ThingId, a: Around, one = 0): Pressed {
  const p = pressed(t, id, a, one)
  if (p.act && !anyone(a)) { const hand = BY_HAND[p.act]; if (!hand) return p; deed(t, hand, '', a); return { did: p.did, hand } }
  return p
}
function pressed(t: Things, id: ThingId, a: Around, one: number): Pressed {
  const m = into(a.now), k = id.startsWith('bed') || id.startsWith('own') ? +id.slice(3) : 0
  switch (id) {
    case 'lamp': {
      t.lamp = ((t.lamp + 2) % 3) as 0 | 1 | 2; t.held = true
      // (left in the dark: somebody has a word to say of it, and goes to the cord; the once of an evening)
      if (!t.lamp) { const cross = a.dark && anyone(a) && !t.fuss; if (cross) t.fuss = 1; return cross ? { did: 'out', act: 'lampLow' } : { did: 'out' } }
      return { did: t.lamp === 2 ? 'lit' : 'small' }
    }
    case 'window': t.window = ((t.window + 1) % 3) as 0 | 1 | 2; t.open = 0; t.aired ||= t.window === 2; return { did: t.window === 2 ? 'open' : t.window ? 'paper' : 'shut' }
    case 'curtain': t.curtain = !t.curtain; t.curtainHeld = true; return { did: t.curtain ? 'drawn' : 'back' }
    case 'closet': t.closet = !t.closet; return { did: t.closet ? 'open' : 'shut' }
    case 'bed0': case 'bed1': case 'bed2': {
      const who = a.living[k]
      if (!who) return { did: 'owner' }
      return a.naps?.includes(who) ? { did: 'wake', nap: who } : { did: isHere(a, who) ? 'nap' : 'away', nap: who }
    }
    case 'kettle':
      if (t.heat > 0.6 && (t.ring ? t.heat >= 1 : true)) return { did: 'brew', act: 'brew' }
      t.ring = !t.ring
      return { did: t.ring ? 'lit' : 'doused' }
    case 'snacks': return t.snacks ? { did: 'snack', act: 'snack' } : { did: 'none', act: 'refill' }
    case 'noodles': return t.noodles ? { did: 'cup', act: 'cup' } : { did: 'none' }
    case 'fridge': t.door = !t.door; t.doorFor = 0; return { did: t.door ? 'open' : 'shut' }
    // (`one` of them: whoever's name's on it, if they're up here; else somebody whose it isn't)
    case 'pudding': { const whose = t.puddings[one] ?? t.puddings[0]; return whose === undefined ? { did: 'none' } : { did: 'eat', act: 'pudding', ...(isHere(a, whose) ? { who: whose } : {}) } }
    // (too dark to read by: the lamp on first)
    case 'books': if (dim(t, a) && anyone(a)) { t.lamp = 2; t.held = true } return { did: 'read', act: Math.floor(a.now) % 2 ? 'book' : 'manga' }
    case 'calendar': t.seen = true; return { did: 'card' }
    case 'clock': return { did: 'chime' }
    case 'air': t.air = !t.air; t.airHeld = true; return { did: t.air ? 'on' : 'off' }
    case 'hibachi': t.embers = 1; return a.season === 'hot' ? { did: 'glow' } : { did: 'glow', act: 'warm' }
    case 'washer':
      if (a.drum) {
        if (!t.spin) { t.spin = 0.01; t.hatch = false; return { did: 'start' } }
        if (t.spin < SPIN) return { did: 'running' }
        return a.out ? { did: 'air', act: 'air' } : { did: 'done', act: 'unload' }
      }
      if (a.load) return { did: 'load', act: 'load' }
      t.hatch = !t.hatch
      return { did: t.hatch ? 'open' : 'shut' }
    case 'tub':
      if (t.tub >= 1) { t.salts = (t.salts + 1) % SALTS; return { did: `salts${t.salts}` } }
      t.pour = !t.pour
      return { did: t.pour ? 'run' : 'stop' }
    case 'plant': return { did: t.dry > 0.6 ? 'dry' : 'water', act: 'water' }
    case 'duty': {
      const n = a.living.length
      if (!n) return { did: 'none' }
      t.duty = a.living[(a.living.indexOf(t.duty) + 1) % n]; t.cleaned = false
      return { did: loud(m) ? 'duty' : 'late', act: loud(m) ? 'vacuum' : 'wipe', who: t.duty }
    }
    case 'bin': return t.bin > 0.12 ? { did: 'bag', act: 'rubbish' } : { did: 'clean' }
    case 'vacuum': return { did: loud(m) ? 'sweep' : 'late', act: loud(m) ? 'vacuum' : 'wipe' }
    case 'radio': t.radio = t.radio ? 0 : t.station; return { did: t.radio ? `on${t.radio}` : 'off' }
    case 'ledger': return { did: 'read' }
    case 'desk': t.desk = !t.desk; t.deskHeld = true; return { did: t.desk ? 'on' : 'off' }
    case 'sink': t.tap = !t.tap; t.tapFor = 0; return t.tap && t.cups ? { did: 'rinse', act: 'rinse' } : { did: t.tap ? 'on' : 'off' }
    case 'own0': case 'own1': case 'own2': return a.living[k] ? { did: 'own', act: 'own', who: a.living[k] } : { did: 'free' }
  }
}
/** the hours the vacuum's all right to run: not once the evening's on (dormActs' byHour has none of it then) */
const loud = (m: number) => m < 480
/** (the right button) the radio's next station, on if it was off */
export function nextStation(t: Things): Pressed { t.station = (t.station % STATIONS) + 1; t.radio = t.station; return { did: `on${t.radio}` } }

// ---------------------------------------------------------------- kept between two visits to the page
export const thingsText = (t: Things) => JSON.stringify(t)
/** read back: anything that isn't what it should be, as a new room has it */
export function readThings(text: string | null | undefined): Things {
  const t = newThings()
  let o: unknown
  try { o = JSON.parse(text ?? '') } catch { return t }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return t
  const from = o as Record<string, unknown>, num = (k: keyof Things, a: number, b: number, whole = false) => { const v = from[k]; if (typeof v === 'number' && v >= a && v <= b && (!whole || Number.isInteger(v))) (t as Record<string, unknown>)[k] = v }
  for (const k in t) if (typeof t[k as keyof Things] === 'boolean' && typeof from[k] === 'boolean') (t as Record<string, unknown>)[k] = from[k]
  num('at', -1, 1e9); num('day', -1, 1e6, true); num('next', 0, 1e9); num('fuss', 0, 9)
  for (const [k, top] of [['lamp', 2], ['window', 2], ['salts', SALTS - 1], ['radio', STATIONS], ['bloom', 4], ['snacks', SNACKS], ['noodles', NOODLES], ['cups', 4], ['teas', 99]] as const) num(k, 0, top, true)
  num('station', 1, STATIONS, true)
  for (const k of ['wet', 'heat', 'embers', 'tub', 'dry', 'bin'] as const) num(k, 0, 1)
  num('spin', 0, SPIN); for (const k of ['late', 'open', 'boiling', 'doorFor', 'tapFor'] as const) num(k, 0, 1e6)
  if (typeof from.duty === 'string') t.duty = from.duty
  if (Array.isArray(from.puddings)) t.puddings = from.puddings.filter((x): x is string => typeof x === 'string').slice(0, 3)
  const g = from.gone as Things['gone']
  if (g && typeof g === 'object' && typeof g.who === 'string' && typeof g.whose === 'string' && typeof g.at === 'number') t.gone = { who: g.who, whose: g.whose, at: g.at }
  return t
}
