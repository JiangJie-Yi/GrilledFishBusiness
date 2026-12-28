// (item 1960, the owner's 「看看書、看看漫畫或電視、幫忙打掃，若有兩個人時會聊聊天，有時會跟老闆或是其他員工一起打遊戲」) What those living upstairs do
// with their time in the room, and how likely each is: by what they're like (game/staff/nature), how worn out they are, the hour, what they did last and
// who else is in the room. Each thing done is a few stretches one after another (a book fetched off the shelf, read on their cushion, put back). Pure
// rules; game/staff/dormHome carries them out.
import type { NatureId } from '@/data/natures'
import { DROP, PUT, ROOM_ACTS, TAKE, TOSS, UNLOAD, roomBeats, type At3, type RoomAct } from './dormChores'
import { WASH_ALL, type LineId, type SpotId } from './dormPlaces'
import type { Deed } from './dormThings'
import { SCENE_WEIGHT, heldFor, satFor, sceneLong, type SceneAct } from './heartScenes'

export { DROP, PUT, TOSS } from './dormChores'

/** `practice`: at the console by themselves; (item 2015) `air`, `bringIn`: the washing hung out on the balcony, taken in; `breeze`: out there at its rail for some air; (item 2031) and what they do
 * with the room's own things (game/staff/dormChores) */
export type SoloAct = RoomAct | 'book' | 'manga' | 'phone' | 'diary' | 'tea' | 'stretch' | 'vacuum' | 'wipe' | 'fold' | 'towels' | 'handheld' | 'tv' | 'nap' | 'practice' | 'air' | 'bringIn' | 'breeze'
export type PairAct = 'chat' | 'supper' | 'game' | SceneAct
export type HomeAct = SoloAct | PairAct
export const SOLO_ACTS: readonly SoloAct[] = ['book', 'manga', 'phone', 'diary', 'tea', 'stretch', 'vacuum', 'wipe', 'fold', 'towels', 'handheld', 'tv', 'nap', 'practice', 'air', 'bringIn', 'breeze', ...ROOM_ACTS]
/** (item 2015) the washing out on the balcony and in again: when, by the clock and the rain (dormHome's washDue), never as it takes them */
export const AIRS: ReadonlySet<HomeAct> = new Set<HomeAct>(['air', 'bringIn'])
/** what any two of them might do of a day (what they're seen at besides by how it stands between them: game/staff/heartScenes) */
export const PAIR_ACTS: readonly PairAct[] = ['chat', 'supper', 'game']
export const isScene = (act: HomeAct): act is SceneAct => act in SCENE_WEIGHT
/** the housework among them */
export const CHORES: ReadonlySet<HomeAct> = new Set<HomeAct>(['vacuum', 'wipe', 'fold', 'towels'])
/** what they can be asked away from to do something with someone (the rest they finish first) */
export const LEAVES: ReadonlySet<HomeAct> = new Set<HomeAct>(['book', 'manga', 'phone', 'tea', 'handheld', 'tv', 'stretch', 'practice', 'breeze', 'warm', 'own', 'hum'])
/** (item 1684's words between two of them) what they're too far off or too loud for */
export const TOO_LOUD: ReadonlySet<HomeAct> = new Set<HomeAct>(['vacuum', 'nap'])

/** what's done sat at the table or on a cushion: not while the futons are down in its place */
export const SEATED: ReadonlySet<HomeAct> = new Set<HomeAct>(['book', 'phone', 'diary', 'tea', 'wipe', 'fold', 'handheld', 'tv', 'chat', 'supper', 'game', 'practice', 'snack', 'pudding', 'cup', 'hum'])
/** and what takes the table's top before them (the spare cushion's off from it) */
export const ON_TABLE: ReadonlySet<HomeAct> = new Set<HomeAct>(['diary', 'tea', 'wipe', 'cup'])
/** how often a day the room needs it, whoever does it */
const A_DAY: Partial<Record<HomeAct, number>> = { vacuum: 1, fold: 1, towels: 1, wipe: 2, cup: 3, own: 5 }

/** what's in their hands */
export type HoldId = 'book' | 'manga' | 'diary' | 'mug' | 'cloth' | 'vacuum' | 'chips' | 'noodle' | 'onigiri' | 'bundle' | 'wash' | 'fish' | 'pad' | 'dango' | 'dryer' | 'towel'
  // (item 2031: the kettle, the plant's can, a pudding in its cup, something off the basket, the rubbish in its bag)
  | 'kettle' | 'can' | 'pudding' | 'snack' | 'bag'
/** how they're down: stood, sat on their cushion, or lying on the mat on their front or their back */
export type Stance = 'stand' | 'sit' | 'belly' | 'back'
/** the look of what they're at (game/staff/dormPoses has each) */
export type PoseId = SoloAct | PairAct | 'mangaBack' | 'phoneBack' | 'take' | 'put' | 'grab' | 'dock' | 'scoop' | 'drop' | 'pour' | 'toss' | 'idle' | 'wait' | 'beaten' | 'won' | 'lay' | 'roll' | RoomPose
/** (item 2031) the look of what they do with the room's things (game/staff/roomPoses): a cord pulled, a thing pressed or turned, a pane slid along; a thing taken from where it stands and put back there;
 * poured out, sprinkled, scrubbed, rinsed; the rubbish's bag tied; the washing out of the machine, off its rack, into the machine; hands to the warmth; a thing gazed at; a gasp; at a biscuit, a pudding, a
 * cup of noodles (the water into it, its three minutes, slurped up); their own shelf gone through; nodding along to the radio; down the stair and up again */
export type RoomPose = 'pull' | 'press' | 'slide' | 'fetch' | 'set' | 'pourOut' | 'sprinkle' | 'scrub' | 'rinse' | 'tie' | 'unload' | 'gather' | 'stuff' | 'warm' | 'peek' | 'gasp' | 'munch' | 'spoon' | 'fill' | 'steep' | 'slurp' | 'browse' | 'hum' | 'descend'
/** which way they turn: as the place has it, to the television, to whoever they're with, three quarters to the room's front (item 2014: never straight at that wall) */
export type TurnTo = 'spot' | 'tv' | 'them' | 'front'

/** a stretch of what they're at: where, how they're down, what it looks like, how long (`gate`: till the two of them are done), with what in their hands,
 * round which way as they go (the vacuum's); `scene`: each to their own place of it (heartScenes' placesOf); `piece`: which of the washing it is (dormWash);
 * (item 2031) `to`: where in the room the hand goes; `does`: what's come of it for the room's things `doesAt` seconds into it (game/staff/dormThings); `takes`: what's in their hands from then on */
export type Beat = { at?: SpotId | 'seat' | 'scene'; stance: Stance; pose: PoseId; s: number; turn?: TurnTo; hold?: HoldId; round?: boolean; gate?: boolean; main?: boolean; piece?: number
  to?: At3; does?: Deed; doesAt?: number; takes?: HoldId | null }

/** (item 2015) hanging a piece out: when it's taken off the armful, shaken out, the hop up to the pole (its start and its end), over it at the top of that; the whole of it (s). Taking one in: the hop,
 * off the pole at the top of it, in with the armful. The armful let go of into the basket */
export const AIR = { taken: 0.3, out: 0.62, hop: [1.62, 2.12], at: 1.87, s: 2.9 } as const
export const BRING = { hop: [0.35, 0.85], at: 0.6, in: 0.92, s: 1.5 } as const
export const DROP_AT = 0.6
/** the washing from its basket (item 2031: or straight out of the machine, `drum`) out onto the balcony's pole, a piece at a time, `out` of it there already; and all that's out there in again, the last
 * first */
export const airBeats = (out: number, drum = false): Beat[] => [drum ? UNLOAD : { at: 'fold', stance: 'stand', pose: 'scoop', s: 1.8, hold: 'bundle' },
  ...Array.from({ length: WASH_ALL - out }, (_, i): Beat => ({ at: `line${out + i}` as LineId, stance: 'stand', pose: 'air', s: AIR.s, hold: 'bundle', piece: out + i, main: i === 0 }))]
export const inBeats = (out: number): Beat[] => [...Array.from({ length: out }, (_, i): Beat => ({ at: `line${out - 1 - i}` as LineId, stance: 'stand', pose: 'bringIn', s: BRING.s, hold: 'bundle', piece: out - 1 - i, main: i === 0 })), DROP]

/** what doing it comes to, a stretch at a time (`r`: 0..1 of its own for this once: how long, which of its ways; `mat`: the open mat's free to lie on; item 2031: `k` their place up here, `hot` water to be
 * had, the `stove` out) */
export function beatsOf(act: SoloAct, r: number, mat = true, k = 0, hot = true, stove = false): Beat[] {
  const long = 20 + 22 * r
  switch (act) {
    case 'book': return [TAKE('book'), { at: 'seat', stance: 'sit', pose: 'book', s: long + 6, hold: 'book', main: true }, PUT]
    case 'manga': return [TAKE('manga'), (r * 7) % 1 < 0.6 ? { at: 'lie', stance: 'belly', pose: 'manga', s: long + 6, hold: 'manga', main: true }
      : { at: 'lieBack', stance: 'back', pose: 'mangaBack', s: long + 6, hold: 'manga', main: true }, PUT]
    // (their own phone, out of a pocket and back in it (scene/people/crewPhone): sat at the table, or laid on their back with it over their face)
    case 'phone': return [mat && (r * 9) % 1 < 0.4 ? { at: 'lieBack', stance: 'back', pose: 'phoneBack', s: long + 4, main: true } : { at: 'seat', stance: 'sit', pose: 'phone', s: long, main: true }]
    case 'diary': return [TAKE('diary'), { at: 'seat', stance: 'sit', pose: 'diary', s: long, hold: 'diary', main: true }, PUT]
    case 'tea': return [{ at: 'seat', stance: 'sit', pose: 'pour', s: 3.4, hold: 'mug' }, { at: 'seat', stance: 'sit', pose: 'tea', s: 14 + 12 * r, hold: 'mug', main: true }]
    case 'stretch': return [{ at: 'mat', stance: 'stand', pose: 'stretch', s: 15, main: true }]
    case 'vacuum': return [{ at: 'dock', stance: 'stand', pose: 'grab', s: 1.3, hold: 'vacuum' }, { stance: 'stand', pose: 'vacuum', s: 60, hold: 'vacuum', round: true, main: true },
      { at: 'dock', stance: 'stand', pose: 'dock', s: 1.2, hold: 'vacuum' }]
    case 'wipe': return [TAKE('cloth'), { at: 'seat', stance: 'sit', pose: 'wipe', s: 9 + 5 * r, hold: 'cloth', main: true }, PUT]
    case 'fold': return [{ at: 'fold', stance: 'sit', pose: 'fold', s: FOLD_S * 5, hold: 'wash', main: true }]
    case 'towels': return [{ at: 'fold', stance: 'stand', pose: 'scoop', s: 1.8, hold: 'bundle' }, { at: 'rack', stance: 'stand', pose: 'towels', s: HANG_S * HANGS, hold: 'bundle', main: true }]
    case 'handheld': return [{ at: 'seat', stance: 'sit', pose: 'handheld', s: long, main: true }]
    case 'tv': return (r * 5) % 1 < 0.45 ? [TAKE('chips'), { at: 'seat', stance: 'sit', pose: 'tv', s: long + 8, turn: 'tv', hold: 'chips', main: true }, PUT]
      : [{ at: 'seat', stance: 'sit', pose: 'tv', s: long + 8, turn: 'tv', main: true }]
    case 'practice': return [TAKE('pad'), { at: 'seat1', stance: 'sit', pose: 'game', s: 40 + 26 * r, turn: 'tv', hold: 'pad', main: true }, PUT]
    case 'nap': return [TAKE('fish'), { at: 'lieBack', stance: 'back', pose: 'nap', s: long + 8, hold: 'fish', main: true }, PUT]
    case 'air': return airBeats(0)
    case 'bringIn': return inBeats(WASH_ALL)
    case 'breeze': return [{ at: 'rail', stance: 'stand', pose: 'breeze', s: 14 + 12 * r, main: true }]
    default: return roomBeats(act, { r, k, hot, stove })
  }
}
/** one piece of the washing folded and put on the pile (s); how many towels are hung at a time, and each one's while (s) */
export const FOLD_S = 5.6, HANGS = 4, HANG_S = 4.6

/** the two of them at something together: each one's stretches (`side` 0 the one who asked; `seat` the cushion for the game, before the television), the
 * one they're in till both are done (`gate`) */
export function pairBeats(act: PairAct, side: 0 | 1 | 2, seat = side === 0 ? 2 : 1, way: string | null = null): Beat[] {
  if (act === 'supper') return [TAKE(side === 0 ? 'noodle' : 'onigiri'), { at: 'seat', stance: 'sit', pose: 'supper', s: Infinity, hold: side === 0 ? 'noodle' : 'onigiri', gate: true, main: true }, TOSS]
  if (act === 'game') return [TAKE('pad'), { at: seat === 2 ? 'seat2' : 'seat1', stance: 'sit', pose: 'game', s: Infinity, turn: 'tv', hold: 'pad', gate: true, main: true }, PUT]
  if (act === 'chat') return [{ at: 'seat', stance: 'sit', pose: 'chat', s: Infinity, turn: 'them', gate: true, main: true }]
  // (what it takes off the shelf first, and back there after; what's left of a sweet into the bin)
  const held = heldFor(act, way, side), at: Beat = { at: 'scene', stance: satFor(act, way, side) ? 'sit' : 'stand', pose: act, s: Infinity, gate: true, main: true, ...(held ? { hold: held } : {}) }
  return held ? [TAKE(held), at, act === 'sweet' && held === 'dango' ? TOSS : PUT] : [at]
}
/** how long the two are at it together (s) */
export const pairLong = (act: PairAct, r: number, way: string | null = null) => (act === 'game' ? 46 + 30 * r : act === 'supper' ? 24 + 10 * r : act === 'chat' ? 20 + 16 * r : sceneLong(act, way))

/** what each comes to by itself */
const BASE: Readonly<Record<HomeAct, number>> = { book: 1, manga: 1.1, phone: 0.9, diary: 0.5, tea: 0.8, stretch: 0.6, vacuum: 0.8, wipe: 0.45, fold: 0.7, towels: 0.5, handheld: 0.9, tv: 1.5, nap: 0.35, practice: 0.8,
  air: 0, bringIn: 0, breeze: 0.6,
  // (item 2031: what the room asks for is seen to as it falls due, never as it takes them; the rest a treat)
  boil: 0, lampOn: 0, lampLow: 0, shut: 0, openUp: 0, mop: 0, brew: 0, refill: 0, missed: 0, water: 0, rubbish: 0, radio: 0, rinse: 0, tapOff: 0, unload: 0, load: 0, runBath: 0, leaf: 0,
  snack: 0.75, pudding: 0.45, cup: 0.5, warm: 0.65, own: 0.5, hum: 0.8,
  chat: 2.6, supper: 2.2, game: 2.4, ...SCENE_WEIGHT }
/** and by what they're like: how much more (or less) of it than anyone */
export const LEANS: Readonly<Record<NatureId, Partial<Record<HomeAct, number>>>> = {
  cool: { book: 2.4, diary: 1.6, handheld: 1.3, practice: 1.2, tea: 1.2, manga: 0.7, nap: 0.4, chat: 0.8, breeze: 1.7, warm: 1.2, hum: 1.5, own: 1.3 },
  bold: { stretch: 2.4, tv: 1.5, handheld: 1.2, game: 1.7, practice: 1.4, supper: 1.4, book: 0.4, diary: 0.2, fold: 0.6, cup: 1.7, snack: 1.5, pudding: 1.6, hum: 0.7 },
  sunny: { chat: 1.7, supper: 1.4, game: 1.3, tv: 1.3, vacuum: 1.3, fold: 1.2, phone: 1.2, book: 0.6, snack: 1.3, hum: 1.5 },
  gentle: { fold: 2, towels: 1.8, wipe: 1.6, tea: 1.8, chat: 1.4, diary: 1.2, game: 0.8, practice: 0.5, warm: 1.4, own: 1.2, snack: 0.8 },
  shy: { manga: 2, diary: 1.8, phone: 1.6, handheld: 1.4, practice: 1.3, chat: 0.6, game: 0.9, own: 1.5, hum: 1.3, pudding: 1.2 },
  hasty: { vacuum: 2.2, wipe: 1.8, stretch: 1.4, game: 1.4, towels: 1.2, book: 0.5, nap: 0.4, tea: 0.6, cup: 1.5, snack: 1.3, hum: 0.6, own: 0.7 },
  dreamy: { nap: 2, manga: 1.6, diary: 1.6, tea: 1.3, phone: 1.3, vacuum: 0.6, breeze: 2, pudding: 1.7, hum: 1.8, warm: 1.4, snack: 1.2 },
  sharp: { book: 1.5, wipe: 1.4, phone: 1.4, tv: 1.4, handheld: 1.1, chat: 0.9, own: 1.2, snack: 1.1 },
}
/** worn out: lying about, not at the housework */
const WORN: Partial<Record<HomeAct, number>> = { nap: 4.5, manga: 1.3, tv: 1.3, phone: 1.3, tea: 1.2, stretch: 0.6, vacuum: 0.08, wipe: 0.2, fold: 0.35, towels: 0.25, handheld: 0.8, practice: 0.5, game: 0.6, chat: 0.8, warm: 1.4, hum: 1.4, snack: 1.1, pudding: 1.2, cup: 0.8 }

/** by the hour (the clock's minute of the day): up and about first thing, the washing by day, no vacuum once it's late, a bite late at night */
export function byHour(act: HomeAct, minute: number): number {
  const m = ((minute % 1440) + 1440) % 1440, morning = m >= 10 * 60 && m < 12 * 60 + 30, late = m >= 21 * 60 + 30 || m < 6 * 60, night = late || m >= 18 * 60
  switch (act) {
    case 'stretch': return morning ? 3 : late ? 0.4 : 1
    case 'tea': return morning ? 1.8 : 1
    case 'towels': return morning ? 2 : night ? 0.25 : 1
    case 'vacuum': return morning ? 1.6 : night ? 0 : 1
    case 'fold': return night ? 0.7 : 1.3
    case 'diary': return night ? 1.7 : 0.7
    case 'nap': return morning ? 0.2 : late ? 0.3 : 1.3
    case 'supper': return late ? 2 : morning ? 0.9 : 0.35
    case 'game': return morning ? 0.6 : 1
    // (item 2015: the sun going down over the roofs; the lights out over the town)
    case 'breeze': return m >= 17 * 60 && m < 19 * 60 ? 2.2 : late ? 0.7 : 1
    // (item 2031: a cup of noodles late at night, hands to the coals first thing and last)
    case 'cup': return late ? 1.8 : morning ? 0.7 : 0.4
    case 'pudding': return night ? 1.3 : morning ? 0.5 : 1
    case 'warm': return late || morning ? 1.4 : 1
    case 'own': return morning ? 1.4 : 1
    default: return 1
  }
}

export type HomeWho = { nature?: NatureId; worn: boolean }
/** what's going on in the room as one of them looks for something to do: how many are at the television, at the housework; the set held off by the player; the
 * places taken; what they did last (the latest first) */
export type HomeNow = { minute: number; watching: number; chores: number; tvOff: boolean; taken: ReadonlySet<string>; last: readonly HomeAct[]
  /** the table's out (no futon down); how often each has been done today by any of them; someone's asleep in the room */
  table: boolean; done: Partial<Record<HomeAct, number>>; asleep: boolean
  /** (item 2015) what there's no doing just now: the washing out or still to go out (none of it to fold), the balcony in the rain */
  not?: ReadonlySet<HomeAct> }

/** which places an act wants to itself (two at one of these at once would be in one another) */
const NEEDS: Partial<Record<HomeAct, readonly string[]>> = { manga: ['mat'], nap: ['mat'], stretch: ['mat'], vacuum: ['mat', 'corner'], fold: ['corner'], towels: ['corner'], air: ['balcony', 'corner'], bringIn: ['balcony', 'corner'], breeze: ['balcony'],
  // (item 2031: one at the coals or the stove at a time; one at the kettle)
  warm: ['coals'], cup: ['kettle'], brew: ['kettle'], unload: ['corner'], mop: ['window'], shut: ['window'], openUp: ['window'],
  // (item 1960's console: one game on it at a time)
  game: ['console'], practice: ['console'] }
const ON_MAT: readonly string[] = ['mat']
export const needsOf = (act: HomeAct): readonly string[] => NEEDS[act] ?? (isScene(act) ? ON_MAT : [])

/** how likely `act` is next for them (0: not now) */
export function weightOf(act: HomeAct, w: HomeWho, now: HomeNow): number {
  if (now.not?.has(act) || needsOf(act).some((p) => now.taken.has(p))) return 0
  if ((act === 'tv' || act === 'game' || act === 'practice') && now.tvOff) return 0
  if (!now.table && (SEATED.has(act) || isScene(act))) return 0
  if ((now.done[act] ?? 0) >= (A_DAY[act] ?? Infinity)) return 0
  // (hush, with somebody asleep: no vacuum, no words had)
  if (now.asleep && (act === 'vacuum' || act === 'row' || act === 'showdown')) return 0
  let k = BASE[act] * (w.nature ? LEANS[w.nature][act] ?? 1 : 1) * (w.worn ? WORN[act] ?? 1 : 1) * byHour(act, now.minute)
  // (not the same again; nor for a while)
  const back = now.last.indexOf(act)
  if (back === 0) k *= 0
  else if (back === 1) k *= 0.25
  else if (back > 1 && back < 5) k *= 0.6
  // (someone at the housework, the rest lend a hand; someone at the television, the others come and watch; nobody vacuums over it)
  if (CHORES.has(act) && now.chores) k *= 1.8
  if (act === 'tv' && now.watching) k *= 1.7
  if (act === 'vacuum' && now.watching) k *= 0.35
  // (nor does anybody take the set off whoever's watching it, or not often)
  if ((act === 'game' || act === 'practice') && now.watching) k *= 0.3
  return k
}
/** how glad two of them are to do something together, by how they get on (0..100): hardly ever those at odds, often good friends */
export const together = (bond: number) => Math.max(0.05, Math.min(1.7, (bond - 22) / 36))

/** one of the list by its weights (`r` 0..1); null: none has any */
export function pick<T>(list: readonly (readonly [T, number])[], r: number): T | null {
  const all = list.reduce((s, [, w]) => s + w, 0)
  if (all <= 0) return null
  let at = r * all
  for (const [x, w] of list) { at -= w; if (at < 0 && w > 0) return x }
  return list.filter(([, w]) => w > 0).at(-1)?.[0] ?? null
}
