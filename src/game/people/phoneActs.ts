// What anyone does with their phone, beat by beat, and what its screen does back (item 1951, the owner's 「每個人在使用手機的時候要有點回饋感，然後改大支一點，且客人、老闆、
// 員工，都會有傳訊息、打電話的時候。」; item 1954, his 「增加接電話的動作，可以統一的就盡量統一，以利資源運用。」): one table for the customers, the owner, the staff and whoever has
// the till's phone. There were three before (the customers' beats of item 625, the owner's own, the till's), and the picture on the glass never moved under a finger that did.
// Pure: scene/people/phoneHold puts their hands, their head and the phone where it says, scene/people/phoneScreen draws the screen from it.
//
// - A spell at the phone (`phoneAt`): out of the pocket, an app for the spell by their habit, beats of it one after another, and back in the pocket: the feed swiped up and
//   read, a heart given; short videos flicked up one after another and watched; a chat typed in, sent, the three dots of the other's answer and the answer; a game played; the
//   news; a map. A message come in while they're at something else (a buzz, the screen lit, its banner down over it): opened and answered, and back to what they were at.
// - A call (`callAt`), the whole round of it: it buzzes, it's out of the pocket, who's it from, the green button, up to the ear, hello, listening and talking by turns with a nod to
//   what's said, goodbye (with a little bow, as people do to a phone here), down from the ear, the red button, and away. Or rung oneself: the name looked up and pressed, and waited for.
// - What of it is seen (`phoneDoes`): where the phone and the finger are and what the screen shows, each 0 to 1 (or -1 to 1), the same for everyone: the page goes up as far as the
//   finger on it does and glides on after it's let go of, a ring where it's touched, the keyboard up as they type.
//
// The beats each one's own (by `seed`) and the same however often asked. Never a laugh or a buzz as it's only just out; never two looks up, or two buzzes, in a row; the last beat
// runs on to the putting away rather than leave a scrap of one.
import type { NatureId } from '@/data/natures'
import { unit2 } from '@/game/staff/commute'

/** what's on the screen: a feed of photos, a chat, short videos, a game, a map, the news, the camera, a call */
export type PhoneApp = 'feed' | 'chat' | 'short' | 'game' | 'map' | 'news' | 'cam' | 'call'
export type PhoneBeat =
  | 'out' | 'scroll' | 'read' | 'tap' | 'type' | 'short' | 'play' | 'snap' | 'buzz' | 'up' | 'laugh' | 'away'
  // (a call's: who it is, the green button, up to the ear; or the name looked up and waited for; and said and heard, down, the red one)
  | 'who' | 'answer' | 'dial' | 'lift' | 'wait' | 'hello' | 'talk' | 'listen' | 'nod' | 'bye' | 'lower' | 'hang'
/** how they are at it: stood, sat, sat behind the till's counter, laid on their back (upstairs) */
export type PhoneStance = 'stand' | 'sit' | 'counter' | 'lie'
/** what one's mostly at on it (`map`: a rider's, the way to the next door) */
export type PhoneHabit = 'any' | 'feed' | 'shorts' | 'chat' | 'game' | 'news' | 'map'

/** how long taking it out and putting it back take (s); put away at once (work come up, a customer calling, the owner by) */
export const PHONE_OUT_S = 0.55
export const PHONE_AWAY_S = 0.6
export const PHONE_STOW_S = 0.35

/** each app's beats: how likely, its shortest and its longest (s) */
type Kind = readonly [beat: PhoneBeat, share: number, least: number, most: number]
export const PHONE_KINDS: Readonly<Record<'feed' | 'chat' | 'short' | 'game' | 'map' | 'news', readonly Kind[]>> = {
  feed: [['scroll', 0.4, 2.2, 3.6], ['read', 0.18, 1.6, 2.8], ['tap', 0.14, 0.9, 1.4], ['buzz', 0.1, 1.5, 1.9], ['up', 0.08, 1.0, 1.6], ['laugh', 0.06, 1.0, 1.3], ['snap', 0.04, 2.4, 3.2]],
  short: [['short', 0.64, 3.0, 5.6], ['tap', 0.08, 0.9, 1.4], ['laugh', 0.13, 1.0, 1.3], ['buzz', 0.07, 1.5, 1.9], ['up', 0.08, 1.0, 1.6]],
  chat: [['type', 0.46, 2.6, 4.0], ['read', 0.26, 1.4, 2.4], ['tap', 0.02, 0.9, 1.4], ['up', 0.14, 1.0, 1.6], ['laugh', 0.12, 1.0, 1.3]],
  game: [['play', 0.72, 2.6, 4.8], ['tap', 0.06, 0.9, 1.4], ['buzz', 0.08, 1.5, 1.9], ['up', 0.08, 1.0, 1.6], ['laugh', 0.06, 1.0, 1.3]],
  map: [['scroll', 0.34, 2.2, 3.6], ['read', 0.3, 1.6, 2.8], ['tap', 0.18, 0.9, 1.4], ['up', 0.18, 1.0, 1.6]],
  news: [['scroll', 0.4, 2.2, 3.6], ['read', 0.38, 1.8, 3.2], ['tap', 0.06, 0.9, 1.4], ['buzz', 0.06, 1.5, 1.9], ['up', 0.1, 1.0, 1.6]],
}
/** the shortest beat there is (a tap): no less than this is left at a spell's end */
const LEAST = 0.9
/** how long answering a message takes, once its banner's touched */
const REPLY = [2.6, 3.8] as const
/** the app a spell's spent at, by their habit: how likely each */
export const HABIT_APPS: Readonly<Record<PhoneHabit, readonly (readonly [keyof typeof PHONE_KINDS, number])[]>> = {
  any: [['feed', 0.3], ['short', 0.24], ['chat', 0.18], ['game', 0.12], ['news', 0.09], ['map', 0.07]],
  feed: [['feed', 0.7], ['short', 0.12], ['chat', 0.12], ['map', 0.06]],
  shorts: [['short', 0.78], ['feed', 0.12], ['chat', 0.1]],
  chat: [['chat', 0.7], ['feed', 0.18], ['short', 0.12]],
  game: [['game', 0.74], ['short', 0.16], ['chat', 0.1]],
  news: [['news', 0.7], ['chat', 0.12], ['map', 0.08], ['feed', 0.1]],
  map: [['map', 0.76], ['chat', 0.24]],
}
/** the app of the spell `seed`'s, by `habit` */
export function spellApp(seed: number, habit: PhoneHabit = 'any'): keyof typeof PHONE_KINDS {
  let p = unit2(seed, 1951)
  for (const [app, share] of HABIT_APPS[habit]) { if (p < share) return app; p -= share }
  return HABIT_APPS[habit][0][0]
}

/** what one's like for what they're at on it (1 each, more or less): the women of the floor the short videos most (item 1958, the owner's 「女店員在偷閒時，多半是划手機或用手機看短影音。」), the old the
 * news; and by their nature */
export function phoneHabit(seed: number, who: { female?: boolean; old?: boolean; nature?: NatureId } = {}): PhoneHabit {
  const w = { feed: 3, shorts: 3, chat: 2.5, game: 2, news: 1 }
  if (who.female) { w.shorts += 5; w.chat += 1; w.feed += 1; w.game -= 1.4; w.news -= 0.5 }
  if (who.old) { w.news += 5; w.game = 0; w.shorts -= 1.5; w.feed -= 1.5 }
  if (who.nature) for (const [k, v] of Object.entries(NATURE_LIKES[who.nature]) as [keyof typeof w, number][]) w[k] += v
  let p = unit2(seed, 1958) * (w.feed + w.shorts + w.chat + w.game + w.news)
  for (const k of Object.keys(w) as (keyof typeof w)[]) { if (p < w[k]) return k; p -= w[k] }
  return 'feed'
}
const NATURE_LIKES: Readonly<Record<NatureId, Partial<Record<'feed' | 'shorts' | 'chat' | 'game' | 'news', number>>>> = {
  cool: { news: 3 }, bold: { game: 2, shorts: 1 }, sunny: { shorts: 2, chat: 1 }, gentle: { chat: 3 }, shy: { feed: 1, game: 2 }, hasty: { shorts: 2, news: 1 }, dreamy: { feed: 3 }, sharp: { feed: 1, news: 2 },
}

/**
 * Where one is through a spell or a call: the beat, how far through it (0..1), its number (0 the first once it's out; -1 taking it out, -2 putting it back), how long it is (s), the app
 * it's in; and how far each app's been gone through before it: the main one's page up (in its own screens; a short video each), the chat's messages; who they've on the line (`who`, CALLED's).
 */
export type PhoneSpan = { beat: PhoneBeat; k: number; n: number; len: number; app: PhoneApp; gone: number; rows: number; who: number }
export const newPhoneSpan = (): PhoneSpan => ({ beat: 'out', k: 0, n: -1, len: PHONE_OUT_S, app: 'feed', gone: 0, rows: 0, who: 0 })
/** who's on the line: family, a friend, the fish market (the names scene/people/phoneApps has) */
export const CALLED = { family: 0, friend: 1, market: 2 } as const
const put = (o: PhoneSpan, beat: PhoneBeat, k: number, n: number, len: number, app: PhoneApp) => { o.beat = beat; o.k = k; o.n = n; o.len = len; o.app = app; return o }

/** how many swipes a scroll of `len` s is, and how far a swipe takes the page (its own screens): on the finger, and gliding on after */
const SWIPE_S = 1.15
/** the other hand over to the glass from beside the phone, before a beat's first touch (s) */
export const OVER_S = 0.3
const swipes = (len: number) => Math.max(1, Math.round((len - OVER_S) / SWIPE_S))
/**
 * The game: a gem taken a place over to where three of them meet, those gone, what was over them down into their place. Its board on the glass as they see it (`x` either side of the middle, `top`,
 * `foot`: scene/people/phoneScreen's), how many gems each way; how long a move of theirs takes (s), the finger on the glass and off it again in it (parts of the move)
 */
export const BOARD = { x: 0.9256, top: 0.5714, foot: -0.3175, gems: 7 } as const
const MOVE_S = 1.2, MOVE = { on: 0.28, off: 0.48, met: 0.5, down: 0.9 } as const
const moves = (len: number) => Math.max(1, Math.round((len - OVER_S) / MOVE_S))
/** the column of move `n`'s gem, the middle one of the three that go (never the board's edge: one of the three was off it): over the board and back over it, one after another (phoneScreen
 * reckons by the same which columns have come down, and how often) */
export const moveColumn = (n: number) => 1 + ((n * 3) % (BOARD.gems - 2))
/** where a gem's middle is on the glass, `col` across and `row` down */
export const gemAt = (col: number, row: number) => ({ x: BOARD.x * ((2 * col + 1) / BOARD.gems - 1), y: BOARD.top + ((BOARD.foot - BOARD.top) * (row + 0.5)) / BOARD.gems })
export const SWIPE = { drag: 0.425, glide: 0.3 } as const
/** how far a beat takes its app's page on in all; how many of the chat's messages it adds */
const goesOn = (beat: PhoneBeat, len: number) =>
  beat === 'scroll' ? swipes(len) * (SWIPE.drag + SWIPE.glide) : beat === 'short' ? 1 : beat === 'read' ? 0.08 : beat === 'play' ? moves(len) : 0
const adds = (beat: PhoneBeat) => (beat === 'type' ? 2 : 0)

/** the beat `at` seconds into a spell of `len` seconds at the phone (written into `out`, if given: none made each frame) */
export function phoneAt(seed: number, at: number, len: number, habit: PhoneHabit = 'any', out: PhoneSpan = newPhoneSpan()): PhoneSpan {
  const main = spellApp(seed, habit), kinds = PHONE_KINDS[main]
  out.gone = Math.floor(unit2(seed, 1952) * 40); out.rows = 2 * Math.floor(unit2(seed, 1953) * 20)
  if (at < PHONE_OUT_S) return put(out, 'out', Math.max(0, at) / PHONE_OUT_S, -1, PHONE_OUT_S, main)
  const end = Math.max(PHONE_OUT_S, len - PHONE_AWAY_S)
  let from = PHONE_OUT_S, prev: PhoneBeat = 'out'
  for (let n = 0; n < 96 && from < end; n++) {
    let pick = unit2(seed, n * 2), kind = kinds[0]
    for (const k of kinds) {
      if (pick < k[1]) { kind = k; break }
      pick -= k[1]
    }
    let app: PhoneApp = main
    // (nothing read yet to laugh at, nor a message so soon; not up again straight after looking up; no time left to answer one: what the app's mostly for)
    const reply = prev === 'buzz'
    if (kind[0] === 'laugh' && prev === 'out' || kind[0] === 'up' && prev === 'up' || kind[0] === 'buzz' && (prev === 'out' || end - from < kind[3] + REPLY[1])) kind = kinds[0]
    // (a message come in: opened and answered)
    if (reply) { kind = ['type', 1, REPLY[0], REPLY[1]]; app = 'chat' }
    // (too little time left for its kind: a tap, the shortest (the one before it leaves at least that))
    else if (kind[2] > end - from) kind = ['tap', 1, LEAST, 1.4]
    let long = kind[2] + (kind[3] - kind[2]) * unit2(seed, n * 2 + 1)
    // (the last runs on to the putting away, rather than leave a scrap of a beat before it)
    if (end - (from + long) < LEAST) long = end - from
    if (at < from + long) return put(out, kind[0], (at - from) / long, n, long, app)
    if (app !== 'chat') out.gone += goesOn(kind[0], long)
    out.rows += adds(kind[0])
    from += long
    prev = kind[0]
  }
  return put(out, 'away', Math.min(1, Math.max(0, (at - end) / PHONE_AWAY_S)), -2, PHONE_AWAY_S, main)
}

/** how far into it the owner's done with the top of his own page (s): past the moment he reads out of it (3.2 s in) */
export const OWN_READ_S = 3.8
/**
 * The owner's spell (item 475, his 「老闆也會滑手機，有生活感」): a page of his own first, the app he reads something out of (`feed` here; shops/grill/staff/bossPhone has its picture), held still
 * at its top till he's read it out; then on down it, or half the time a message come in, answered; and so on, till it's put away
 */
export function ownAt(seed: number, at: number, len: number, out: PhoneSpan = newPhoneSpan()): PhoneSpan {
  // (a look at a page takes it on a little: none of that at its top)
  out.gone = -0.08; out.rows = 2 * Math.floor(unit2(seed, 1953) * 20)
  if (at < PHONE_OUT_S) return put(out, 'out', Math.max(0, at) / PHONE_OUT_S, -1, PHONE_OUT_S, 'feed')
  const end = Math.max(PHONE_OUT_S, len - PHONE_AWAY_S), first = Math.min(OWN_READ_S, end)
  if (at < first) return put(out, 'read', (at - PHONE_OUT_S) / (first - PHONE_OUT_S), 0, first - PHONE_OUT_S, 'feed')
  out.gone = 0
  let from = first, told = false
  for (let n = 1; n < 96 && from < end; n++) {
    const r = unit2(seed, n * 2 + 1), left = end - from
    let beat: PhoneBeat = n % 2 ? 'scroll' : 'read', app: PhoneApp = 'feed', long = n % 2 ? 1.9 + 1.2 * r : 1.4 + 1.2 * r
    if (told) { beat = 'type'; app = 'chat'; long = REPLY[0] + (REPLY[1] - REPLY[0]) * r; told = false }
    else if (unit2(seed, 90 + n) < 0.5 && left >= 1.7 + REPLY[1] && n % 4 === 1) { beat = 'buzz'; long = 1.7; told = true }
    if (left - long < LEAST) long = left
    if (at < from + long) return put(out, beat, (at - from) / long, n, long, app)
    if (app === 'feed') out.gone += goesOn(beat, long)
    out.rows += adds(beat)
    from += long
  }
  return put(out, 'away', Math.min(1, Math.max(0, (at - end) / PHONE_AWAY_S)), -2, PHONE_AWAY_S, 'feed')
}
/** which of the owner's times at his phone of a night is a call to the market instead (0 the first): his second, and every fourth after */
export const callsMarket = (nth: number) => nth % 4 === 1

/** a call's round but for what's said: rung (`in`) or ringing them (`out`), and its end; each beat and how long (s) */
export const CALL_IN: readonly (readonly [PhoneBeat, number])[] = [['buzz', 1], ['out', PHONE_OUT_S], ['who', 0.9], ['answer', 0.4], ['lift', 0.5], ['hello', 1.3]]
export const CALL_OUT: readonly (readonly [PhoneBeat, number])[] = [['out', PHONE_OUT_S], ['dial', 2], ['lift', 0.5], ['wait', 1.8], ['hello', 1.3]]
export const CALL_END: readonly (readonly [PhoneBeat, number])[] = [['bye', 1.4], ['lower', 0.45], ['hang', 0.4], ['away', PHONE_AWAY_S]]
const sum = (l: readonly (readonly [PhoneBeat, number])[]) => l.reduce((n, x) => n + x[1], 0)
export const CALL_IN_S = sum(CALL_IN), CALL_OUT_S = sum(CALL_OUT), CALL_END_S = sum(CALL_END)
/** no call's shorter: a word each way between the hello and the goodbye */
export const CALL_LEAST = Math.max(CALL_IN_S, CALL_OUT_S) + CALL_END_S + 5
/** what's said between: heard, nodded to, answered, by turns */
const SAID: readonly (readonly [PhoneBeat, number, number])[] = [['listen', 1.5, 2.8], ['nod', 0.9, 1.3], ['talk', 1.7, 3.0]]
/** the beat `at` seconds into a round of its own (each beat, and how long): the till's (game/guests/phoneOrders' CALL) */
export function roundAt(list: readonly (readonly [PhoneBeat, number])[], at: number, out: PhoneSpan = newPhoneSpan()): PhoneSpan {
  out.gone = 0; out.rows = 0
  let from = 0
  for (let n = 0; n < list.length; n++) {
    const [beat, s] = list[n]
    if (at < from + s || n === list.length - 1) return put(out, beat, Math.min(1, Math.max(0, (at - from) / s)), beat === 'out' ? -1 : beat === 'away' ? -2 : n, s, 'call')
    from += s
  }
  return out
}
/** the beat `at` seconds into a call of `len` seconds in all (no less than CALL_LEAST), rung or ringing them */
export function callAt(seed: number, at: number, len: number, way: 'in' | 'out' = 'in', out: PhoneSpan = newPhoneSpan()): PhoneSpan {
  // (`rows`: how many times they've spoken, to go a step one way and back)
  out.gone = 0; out.rows = 0; out.who = unit2(seed, 1954) < 0.6 ? CALLED.family : CALLED.friend
  let from = 0, n = 0
  const first = way === 'in' ? CALL_IN : CALL_OUT, long = Math.max(CALL_LEAST, len), end = long - CALL_END_S
  for (const [beat, s] of first) {
    if (at < from + s) return put(out, beat, Math.max(0, at - from) / s, n, s, 'call')
    from += s; n++
  }
  for (let i = 0; from < end && i < 200; i++, n++) {
    const [beat, least, most] = SAID[i % SAID.length]
    let s = least + (most - least) * unit2(seed, 70 + i)
    if (end - (from + s) < 0.9) s = end - from
    if (at < from + s) return put(out, beat, (at - from) / s, n, s, 'call')
    if (beat === 'talk') out.rows++
    from += s
  }
  for (const [beat, s] of CALL_END) {
    if (at < from + s) return put(out, beat, (at - from) / s, beat === 'away' ? -2 : n, s, 'call')
    from += s; n++
  }
  return put(out, 'away', 1, -2, PHONE_AWAY_S, 'call')
}
/** whether it's at the ear, being said or heard: their own word showing beside them then */
export const onEar = (b: PhoneBeat) => b === 'wait' || b === 'hello' || b === 'talk' || b === 'listen' || b === 'nod' || b === 'bye'

// ---------------------------------------------------------------------------------------------------- what's seen of it
/** what the short videos are of, in the order they come (scene/people/phoneApps draws them) */
export const VIDEOS = ['cat', 'dance', 'noodles', 'dog', 'fishing', 'cake'] as const
export type Video = (typeof VIDEOS)[number]
export const videoOf = (page: number): Video => VIDEOS[((Math.round(page) % VIDEOS.length) + VIDEOS.length) % VIDEOS.length]
/** what a call's screen shows: rung, ringing them, talking, over; the calls before it, to pick one from */
export const CALL_PAGE = { rung: 0, dials: 1, talks: 2, over: 3, list: 4 } as const

/**
 * All that's seen of a beat, the same for everyone.
 * - The phone: their hand on it (`hand` 0 at its rest to 1), up from the pocket (`up` 0 to 1 before them), up at the ear (`ear`), held up higher to take a picture (`high`); a tremble as it buzzes
 *   (`buzz`, -1 to 1).
 * - The finger: where its hand is (`at`: 0 where it is with nothing to do, 0.75 beside the phone, 1 at the screen), where on it as they see it (`x` -1 left to 1 right, `y` -1 its foot to 1 its
 *   top), and off the glass (`lift`: 0 on it).
 * - The screen: its app and how far it's gone (`gone` up, `gonex` across, for the map; in the game, how many moves of it, and the row of this one; `page`: a call's CALL_PAGE), a touch's ring (`ring` 0 to 1 spreading at `rx`, `ry`; -1 none),
 *   lit (`lit`), a message's banner down (`banner`), the picture's flash (`flash`); in the chat the keyboard up (`keys`), how much is typed (`typed`), the other's three dots (`dots`).
 * - The rest of them: leant in over it (`lean`), the head bowed to it (`bow`), a nod (`nod`), their shoulders shaking (`shake`, -1 to 1), a step to one side and back as they talk (`pace`, -1 to 1; `step` 0 to 1,
 *   up on it), smiling at it (`smile`), their mouth at a word (`says`).
 * - And `rings`: the one frame it begins to buzz (phoneFlows' to say), for its sound.
 */
export type PhoneDoes = {
  hand: number; up: number; ear: number; high: number; buzz: number
  at: number; x: number; y: number; lift: number
  app: PhoneApp; gone: number; gonex: number; page: number; who: number; ring: number; rx: number; ry: number; lit: number; banner: number; flash: number; keys: number; typed: number; dots: number
  lean: number; bow: number; nod: number; shake: number; pace: number; step: number; smile: number; says: boolean; rings: boolean
}
export const newPhoneDoes = (): PhoneDoes => ({
  hand: 0, up: 0, ear: 0, high: 0, buzz: 0, at: 0, x: 0, y: -1, lift: 1, app: 'feed', gone: 0, gonex: 0, page: 0, who: 0, ring: -1, rx: 0, ry: 0, lit: 0, banner: 0, flash: 0, keys: 0, typed: 0, dots: 0,
  lean: 0, bow: 0, nod: 0, shake: 0, pace: 0, step: 0, smile: 0, says: false, rings: false,
})
const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k) }
const span = (a: number, b: number, x: number) => cl((x - a) / (b - a))
/** where the finger is as it's brought over to the glass, and as it leaves it: at the phone's lower corner, off it */
const REST = { x: 0.7, y: -0.75, lift: 1 }
/** and where a swipe leaves it, ready for another; the last key pressed */
const SWIPED = { x: 0.3, y: -0.45 }, KEY = { x: 0, y: 0 }
/** the hand over to the glass, `t` s into a beat that has it there */
const comesOver = (t: number) => 0.75 + 0.25 * ease(t / OVER_S)
/** how far up the calls before it are swiped to the one to ring (its screens: four of their rows) */
const LIST_UP = 160 / 504
/** a touch's ring spreads over this long (s) */
export const RING_S = 0.42

const rests = (o: PhoneDoes, at = 0.75) => { o.at = at; o.x = REST.x; o.y = REST.y; o.lift = REST.lift }
/** the finger to (x, y) and on the glass at `on` s, off it `held` s later, `t` s into it (from `at`, if it's over the glass already); its ring from as it touches */
function touch(o: PhoneDoes, t: number, on: number, x: number, y: number, held = 0.08, at: { x: number; y: number } | null = null) {
  const go = ease(span(Math.max(0, on - 0.34), on - 0.04, t)), back = ease(span(on + held + 0.04, on + held + 0.4, t)), k = go * (1 - back)
  const from = at && t < on ? at : REST
  o.at = at && t < on ? 1 : 0.75 + 0.25 * k
  o.x = from.x + (x - from.x) * k; o.y = from.y + (y - from.y) * k
  // (down on it a touch quicker than it came, and straight off again)
  o.lift = 1 - ease(span(on - 0.1, on, t)) * (1 - ease(span(on + held, on + held + 0.14, t)))
  if (t >= on && t < on + RING_S) { o.ring = (t - on) / RING_S; o.rx = x; o.ry = y }
}
/** a swipe `u` (0..1) through it: the finger down at its foot, up it (quicker as it goes, let go of at full speed), off, and back round through the air; how far the page has gone for it */
function swipe(o: PhoneDoes, u: number, x: number) {
  const DOWN = 0.12, OFF = 0.36
  const e = span(DOWN, OFF, u) ** 1.6, back = ease(span(0.5, 0.96, u))
  o.x = x + 0.1 * e - 0.1 * back
  o.y = u < OFF ? -0.45 + 0.85 * e : 0.4 + 0.14 * ease(span(OFF, 0.5, u)) - 0.99 * back
  o.lift = Math.max(1 - ease(u / DOWN), ease(span(OFF, OFF + 0.1, u))) * (0.6 + 0.4 * Math.sin(Math.PI * back))
  return SWIPE.drag * e + (u > OFF ? SWIPE.glide * (1 - Math.exp((-6 * (u - OFF)) / (1 - OFF))) / (1 - Math.exp(-6)) : 0)
}

/** what's seen of the beat `s` of one (`seed`, as for phoneAt): into `o` */
export function phoneDoes(s: PhoneSpan, seed: number, o: PhoneDoes = newPhoneDoes()): PhoneDoes {
  const { k, len } = s, t = k * len, own = unit2(seed, 40 + s.n), side = unit2(seed, 41 + s.n)
  o.hand = 1; o.up = 1; o.ear = 0; o.high = 0; o.buzz = 0
  rests(o)
  o.app = s.app; o.gone = s.app === 'chat' ? s.rows : s.gone; o.gonex = 0; o.page = 0; o.who = s.who; o.ring = -1; o.lit = 1; o.banner = 0; o.flash = 0; o.keys = 0; o.typed = 0; o.dots = 0
  o.lean = 0.6; o.bow = 1; o.nod = 0; o.shake = 0; o.pace = 0; o.step = 0; o.smile = 0; o.says = false; o.rings = false
  switch (s.beat) {
    case 'out':
      // (down to the pocket for it, up with it, a touch past where it stops; it wakes as it comes up to them)
      o.hand = ease(k / 0.28); o.up = k < 0.28 ? 0 : 1.05 * ease(span(0.28, 0.84, k)) - 0.05 * ease(span(0.84, 1, k))
      o.at = 0.75 * ease(span(0.5, 1, k)); o.lit = ease(span(0.55, 0.75, k)); o.bow = ease(span(0.35, 0.95, k)); o.lean = 0.6 * o.bow
      if (s.app === 'call') o.page = s.n === 0 ? CALL_PAGE.dials : CALL_PAGE.rung
      break
    case 'away':
      // (its screen off first, a glance at where it goes)
      o.lit = 1 - ease(span(0, 0.16, k)); o.up = 1 - ease(span(0.1, 0.72, k)); o.hand = 1 - ease(span(0.72, 1, k)); o.at = 0.75 * (1 - ease(span(0, 0.5, k)))
      o.bow = 1 - 0.75 * ease(span(0.3, 1, k)); o.lean = 0.6 * (1 - ease(k))
      if (s.app === 'call') o.page = CALL_PAGE.over
      break
    case 'scroll': {
      const n = swipes(len), q = cl((t - OVER_S) / (len - OVER_S)) * n, i = Math.min(n - 1, Math.floor(q)), u = q - i
      const went = swipe(o, u, s.app === 'map' ? 0.1 : 0.3)
      o.at = comesOver(t)
      o.gone += i * (SWIPE.drag + SWIPE.glide) + went
      if (s.app === 'map') o.gonex = (i % 2 ? 1 : -1) * 0.5 * (went - 0.36)
      break
    }
    case 'read':
      o.gone += s.app === 'chat' ? 0 : 0.08 * ease(k); o.bow = 1.04; o.lean = 0.7
      break
    case 'tap':
      // (a heart given: a short video's twice, quick; a photo's its button)
      if (s.app === 'short') { const twice = t > 0.62 ? 0.7 : 0.45; touch(o, t, twice, 0, 0.05, 0.06); o.smile = 1 }
      else if (s.app === 'game') { const g = gemAt(Math.floor(own * BOARD.gems), Math.floor(side * BOARD.gems)); touch(o, t, 0.45, g.x, g.y) }
      else touch(o, t, 0.45, s.app === 'feed' ? -0.78 : (own - 0.5) * 1.1, s.app === 'feed' ? -0.18 : 0.1 - side * 0.5)
      break
    case 'short': {
      // (a flick, and the next one's up; watched, the hand by the phone; to the music, their head goes with it)
      const f = t - 0.2, e = span(0.12, 0.26, f) ** 1.4, next = ease(span(0.24, 0.5, f))
      if (f < 0.68) {
        const back = ease(span(0.36, 0.68, f))
        o.at = comesOver(t) - 0.25 * back; o.x = 0.25 + (REST.x - 0.25) * back; o.y = -0.3 + 0.75 * e + (REST.y - 0.45) * back
        o.lift = Math.max(1 - ease(f / 0.12), ease(span(0.26, 0.36, f)))
      }
      o.gone += 0.3 * e * (1 - next) + next
      const what = videoOf(s.gone + 1)
      if (what === 'dance' && t > 0.8) o.nod = 0.3 * (0.5 - 0.5 * Math.cos(2 * Math.PI * 1.9 * (t - 0.8))) * ease(span(0.8, 1.6, t))
      if ((what === 'cat' || what === 'dog') && t > 1) o.smile = 1
      break
    }
    case 'type': {
      // (a key at a time, about five a second, each its own place on the keyboard; sent; the other's typing, and what they say)
      const sent = 0.5, on = sent * len + 0.34, typing = cl((t - OVER_S) / (sent * len - OVER_S))
      o.keys = ease(k / 0.06) * (1 - ease(span(0.97, 1, k)))
      const c = Math.max(0, Math.min(t, sent * len) - OVER_S) * 4.8, i = Math.floor(c), u = c - i, x1 = unit2(seed + s.n * 7, 100 + i) * 1.5 - 0.75, y1 = -0.82 + 0.13 * Math.floor(unit2(seed + s.n * 7, 200 + i) * 3)
      const x0 = i ? unit2(seed + s.n * 7, 99 + i) * 1.5 - 0.75 : x1, y0 = i ? -0.82 + 0.13 * Math.floor(unit2(seed + s.n * 7, 199 + i) * 3) : y1, g = ease(u / 0.6)
      if (k < sent) {
        o.at = comesOver(t); o.x = x0 + (x1 - x0) * g; o.y = y0 + (y1 - y0) * g
        o.lift = Math.max(1 - ease(span(0.1, OVER_S + 0.1, t)), 0.45 * Math.sin(Math.PI * cl(u / 0.62)) + (u > 0.86 ? 0.2 * (u - 0.86) / 0.14 : 0))
        if (u >= 0.62) { o.ring = Math.min(0.55, ((u - 0.62) / 0.38) * 0.55); o.rx = x1; o.ry = y1 }
        o.typed = typing
      } else {
        touch(o, t, on, 0.84, -0.42, 0.08, (KEY.x = x0 + (x1 - x0) * g, KEY.y = y0 + (y1 - y0) * g, KEY))
        o.typed = t < on + 0.02 ? 1 : 0
      }
      const mine = ease(span(on, on + 0.2, t)), theirs = ease(span(0.9 * len, 0.9 * len + 0.2, t))
      o.gone += mine + theirs
      o.dots = ease(span(0.66, 0.7, k)) * (1 - ease(span(0.88, 0.91, k)))
      if (k > 0.9) { o.smile = own > 0.4 ? 1 : 0; o.nod = 0.25 * Math.sin(Math.PI * span(0.92, 1, k)) }
      o.lean = 0.45; o.bow = 1.08
      break
    }
    case 'play': {
      // (a gem looked for, the finger down on it and a place over with it, off; the three that meet there gone, and only then what's over them comes down: it slid about under the board, on nothing)
      const n = moves(len), long = (len - OVER_S) / n, q = Math.max(0, t - OVER_S) / long, i = Math.min(n - 1, Math.floor(q)), u = q - i
      const row = (m: number) => Math.floor(unit2(seed + m * 13, 1956) * BOARD.gems), its = (m: number) => gemAt(moveColumn(m), row(m)), goes = (m: number) => (moveColumn(m) > 2 ? -1 : 1) * ((2 * BOARD.x) / BOARD.gems)
      const m = Math.round(s.gone) + i, g = its(m), was = i ? its(m - 1) : REST, x0 = i ? was.x + goes(m - 1) : REST.x
      const go = ease(span(0, MOVE.on - 0.04, u)), over = ease(span(MOVE.on + 0.03, MOVE.off, u))
      o.at = comesOver(t); o.x = x0 + (g.x - x0) * go + goes(m) * over; o.y = was.y + (g.y - was.y) * go
      o.lift = 1 - ease(span(MOVE.on - 0.08, MOVE.on, u)) * (1 - ease(span(MOVE.off, MOVE.off + 0.1, u)))
      const since = (u - MOVE.on) * long
      if (since >= 0 && since < RING_S) { o.ring = since / RING_S; o.rx = g.x; o.ry = g.y }
      o.gone += i + span(MOVE.met, MOVE.down, u); o.gonex = row(m); o.lean = 0.85
      break
    }
    case 'snap':
      // (held up over it, still; the shutter; a look at it)
      o.app = 'cam'; o.high = ease(k / 0.2) * (1 - ease(span(0.72, 1, k))); o.bow = 0.72; o.lean = 0.2
      touch(o, t, 0.52 * len, 0, -0.78)
      o.flash = k > 0.53 ? 1 - ease(span(0.53, 0.64, k)) : 0; o.page = k > 0.6 ? 1 : 0; o.smile = k > 0.64 ? 1 : 0
      break
    case 'buzz':
      o.buzz = trembles(t)
      if (s.app === 'call') { o.hand = 0; o.up = 0; o.at = 0; o.bow = 0.5 * ease(span(0.2, 0.7, k)); o.lean = 0; o.lit = 1; o.page = CALL_PAGE.rung; break }
      // (its banner down over what they're at, and touched)
      o.banner = ease(span(0.1, 0.3, t)) * (1 - ease(span(len - 0.18, len, t)))
      touch(o, t, len - 0.24, 0, 0.8)
      break
    case 'laugh': {
      // (their shoulders going with it, less each time; the phone goes with them)
      const e = cl(k / 0.8)
      o.shake = Math.sin(t * 2 * Math.PI * 4.4) * (1 - e) * ease(k / 0.08); o.smile = k < 0.85 ? 1 : 0.5; o.bow = 0.72; o.lean = 0.35
      break
    }
    case 'up':
      o.up = 1 - 0.16 * ease(k / 0.2) * (1 - ease(span(0.8, 1, k))); o.bow = 1 - ease(k / 0.18) * (1 - ease(span(0.82, 1, k))); o.lean = 0.3; o.at = 0.6
      break
    // ---- a call's
    case 'who':
      o.page = CALL_PAGE.rung; o.buzz = trembles(t); o.lean = 0.4; o.nod = 0.2 * Math.sin(Math.PI * span(0.55, 1, k))
      break
    case 'answer':
      // (the green button, pressed and let go of)
      touch(o, t, 0.24, 0.55, -0.62, 0.06)
      o.page = t > 0.27 ? CALL_PAGE.talks : CALL_PAGE.rung; o.lean = 0.4
      break
    case 'dial': {
      // (up the calls before it to the one, and pressed)
      const on = len - 0.5
      o.page = t > on + 0.05 ? CALL_PAGE.dials : CALL_PAGE.list
      if (t < on - 0.36) { o.gone = (LIST_UP * swipe(o, cl((t - OVER_S) / (on - 0.36 - OVER_S)), 0.3)) / (SWIPE.drag + SWIPE.glide); o.at = comesOver(t) }
      else { o.gone = LIST_UP; touch(o, t, on, 0.1, 0.365 - 0.159 * s.who, 0.08, SWIPED) }
      o.lean = 0.4
      break
    }
    case 'lift': case 'lower': {
      const e = s.beat === 'lift' ? ease(k) : 1 - ease(k)
      o.ear = e; o.page = s.n >= 0 && s.beat === 'lower' ? CALL_PAGE.talks : o.page; if (s.beat === 'lift') o.page = CALL_PAGE.talks
      o.at = 0.75 * (1 - e); o.bow = 1 - e; o.lean = 0.4 * (1 - e); o.lit = 1 - 0.9 * ease(span(0.7, 1, e))
      break
    }
    case 'hang':
      touch(o, t, 0.2, 0, -0.62, 0.06)
      o.page = t > 0.24 ? CALL_PAGE.over : CALL_PAGE.talks; o.lean = 0.4
      break
    case 'wait': case 'hello': case 'talk': case 'listen': case 'nod': case 'bye': {
      o.ear = 1; o.at = 0; o.lit = 0.1; o.page = CALL_PAGE.talks; o.bow = 0; o.lean = 0
      // (a step to one side as they begin to talk, back the other way the next time, and to where they stood by the goodbye)
      const from = stoodAt(s.rows), to = s.beat === 'talk' ? stoodAt(s.rows + 1) : s.beat === 'bye' ? 0 : from, went = cl(t / STEP_S)
      o.pace = from + (to - from) * ease(went)
      o.step = to === from ? 0 : Math.sin(Math.PI * 2 * went) ** 2
      if (s.beat === 'hello') { o.says = k > 0.1 && k < 0.9; o.nod = 0.5 * Math.sin(Math.PI * span(0.15, 0.55, k)) }
      if (s.beat === 'talk') { o.says = k < 0.94; o.nod = 0.16 * Math.abs(Math.sin(t * 2.4)) }
      // (mm, mm: twice)
      if (s.beat === 'nod') { o.nod = 0.7 * Math.abs(Math.sin(Math.PI * 2 * k)); o.says = k > 0.1 && k < 0.45 }
      if (s.beat === 'listen') o.nod = 0.12 * ease(span(0.4, 0.6, k)) * (1 - ease(span(0.7, 0.9, k)))
      // (goodbye: a bow to it, and another)
      if (s.beat === 'bye') { o.says = k < 0.8; o.nod = 1.1 * Math.sin(Math.PI * span(0.12, 0.5, k)) + 0.8 * Math.sin(Math.PI * span(0.56, 0.92, k)) }
      break
    }
  }
  return o
}
/** how long what's left of the last beat takes to go into the next (s): the finger's quick (the soonest a beat has it on the glass is 0.12 s in), the rest of them slower */
export const FLOW_S = { finger: 0.11, hand: OVER_S, body: 0.4 } as const
const FLOWS = ['x', 'y', 'lift', 'at', 'bow', 'lean', 'nod', 'pace', 'gonex'] as const, OVER_AT = 3
/** what one was at the frame before (`was`), and what's left to go of it since the beat they're in began (`off`), `t` s ago */
export type PhoneFlow = { beat: PhoneBeat | ''; n: number; t: number; was: number[]; off: number[] }
export const newPhoneFlow = (): PhoneFlow => ({ beat: '', n: -9, t: 9, was: FLOWS.map(() => 0), off: FLOWS.map(() => 0) })
/** from one beat into the next nothing jumps: the finger off to where the next has it, the head, the lean, their step to and fro, each on from where the last left it (`o`, changed; `m` one's own,
 * kept). A spell's first beat, or a call's, starts afresh */
export function phoneFlows(m: PhoneFlow, s: PhoneSpan, o: PhoneDoes, dt: number): PhoneDoes {
  if (s.beat !== m.beat || s.n !== m.n) {
    const fresh = s.n === -1 || (s.app === 'call' && s.n === 0)
    m.beat = s.beat; m.n = s.n; m.t = 0
    o.rings = s.beat === 'buzz'
    for (let i = 0; i < FLOWS.length; i++) m.off[i] = fresh ? 0 : m.was[i] - o[FLOWS[i]]
  } else m.t += dt
  const f = 1 - ease(m.t / FLOW_S.finger), h = 1 - ease(m.t / FLOW_S.hand), b = 1 - ease(m.t / FLOW_S.body)
  for (let i = 0; i < FLOWS.length; i++) m.was[i] = o[FLOWS[i]] += m.off[i] * (i < OVER_AT ? f : i === OVER_AT ? h : b)
  return o
}
/** where they've stepped to, having spoken `n` times into it: where they stood, one side, the other..; how long the two steps of it take (s) */
const stoodAt = (n: number) => (n <= 0 ? 0 : n % 2 ? 1 : -1), STEP_S = 0.85
/** it buzzes, `t` s into it: two short bursts, as a phone's motor goes */
export const trembles = (t: number) => (t < 0.3 || (t >= 0.44 && t < 0.74) ? Math.sin(t * 2 * Math.PI * 27) : 0)
