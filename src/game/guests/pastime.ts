// What a customer does with themselves while they wait (item 1332, the owner's 「每個客人都拿手機有點固定，比方說學生或拿書或單字本看」:
// every one of them was at their phone a third of the time, whoever they were): each kind its own way of passing a spell (looking about,
// their phone, chin in hand, reading), and what they carry to read, theirs for their stay: a high school student a ring of word cards
// (単語帳) or a paperback, a salaryman, an uncle, a grandfather, a cab driver the newspaper, an office worker or a nurse a paperback, a
// tourist their guidebook; the phone kept for those it's like (a gyaru, a delinquent, a band musician), the old with none. Pure:
// scene/FolkFigure poses them from it.
//
// (item 1961, the owner's 「目前這邊客人閒下來時，很多都在看書，這邊要均衡一下，多半會是在滑手機，大多是考生才會看書，但也不一定，然後有些會看menu，有的小學生還會帶功課來寫，會坐比較
// 久一些。」) Mostly their phones now (the old hardly), the shop's menu gone over now and then, a book or the word cards the high schoolers' (in the week before their exams most
// of them, the rest of the year a few) and a few others', the newspaper a few old regulars'; primary pupils have their homework along (game/guests/homework). And never
// a row of them at the bar all at the same thing (`varied`: guestbar/passing asks it for each, by who's either side of them).
//
// - `readingOf` the thing a customer carries, the same each time they're asked (or none).
// - `pastimeOf` a spell's pastime by their kind's weights, reading only if they carry something.
// - `readBeat` where they are with it through a spell: taken out (and opened), read a while, a page turned (a card flipped, the paper
//   turned), a look up from it now and then, the newspaper given a shake to straighten it; put away at the spell's end. A book's pages go
//   slowly, the word cards quickly; never turned before anything's been read, never two turns in a row.
import type { GuestKind } from '@/data/guests'
import type { PhoneBeat } from '@/game/guests/phoneBeats'
import { unit2 } from '@/game/staff/commute'
import { keep } from '@/game/system/hotKeep'

/** `menu`: the shop's menu, gone over; `homework`: a primary pupil's, on the bar before them (game/guests/homework) */
export type Pastime = 'look' | 'phone' | 'chin' | 'read' | 'menu' | 'homework'
/** a paperback (文庫本, in its bookstore's cover or its own), a ring of word cards (単語帳), a newspaper folded to a quarter; (item 1961) the shop's menu */
export type Reading = 'book' | 'cards' | 'paper' | 'menu'
export const READINGS: readonly Reading[] = ['book', 'cards', 'paper', 'menu']

/** what each kind carries to read: each thing and the share of them who carry it (the rest carry nothing) */
export const CARRIES: Record<GuestKind, readonly (readonly [Reading, number])[]> = {
  salaryman: [['paper', 0.12], ['book', 0.06]],
  officeLady: [['book', 0.1]],
  civilServant: [['paper', 0.2], ['book', 0.08]],
  schoolboy: [['cards', 0.28], ['book', 0.1]],
  schoolgirl: [['cards', 0.28], ['book', 0.14]],
  collegeStudent: [['book', 0.16], ['cards', 0.08]],
  kid: [['book', 0.3]],
  uncle: [['paper', 0.45]],
  grandpa: [['paper', 0.5], ['book', 0.08]],
  grandma: [['book', 0.14]],
  // (item 1567: the Taiwanese grandmother: nothing to read (her phone's what she has out: the papers are the working men's and the old
  // gentleman's, item 1332))
  ama: [],
  yukataLady: [['book', 0.1]],
  foreignTourist: [['book', 0.35]],
  gyaru: [],
  maidCoser: [['book', 0.12]],
  delinquent: [],
  bosozoku: [],
  housewife: [['book', 0.08]],
  constructionWorker: [['paper', 0.15]],
  taxiDriver: [['paper', 0.35]],
  nurse: [['book', 0.1]],
  bandman: [],
  offShiftChef: [['paper', 0.15]],
  marketWorker: [['paper', 0.3]],
  // (item 1946: a picture book in the satchel; the constable's and the fire corps' hands kept free)
  kidGirl: [['book', 0.35]],
  shrineMaiden: [['book', 0.14]],
  policeOfficer: [],
  postman: [['paper', 0.12]],
  fireCorps: [['paper', 0.1]],
  monk: [['book', 0.4]],
  cabinCrew: [['book', 0.1]],
  florist: [['book', 0.08]],
  ballPlayer: [['paper', 0.15]],
  wrestler: [['book', 0.08]],
}
/** (item 1961, the owner's 「大多是考生才會看書，但也不一定」) those with exams to sit, and what they've along in the week before them: most of them, their word cards or a book */
export const EXAM_CARRIES: Partial<Record<GuestKind, readonly (readonly [Reading, number])[]>> = {
  schoolboy: [['cards', 0.55], ['book', 0.3]],
  schoolgirl: [['cards', 0.55], ['book', 0.35]],
  collegeStudent: [['book', 0.4], ['cards', 0.3]],
}
/** their exams, by the shop's calendar (month 1..12, the day they begin; two days of each): the term's (段考), the mock (模擬考), the year's end */
export const EXAMS: readonly (readonly [number, number])[] = [[1, 15], [3, 25], [5, 14], [6, 28], [10, 14], [11, 27], [12, 15]]
/** how many days before one they're at their books */
export const EXAM_LEAD = 7
/** whether there's one that near on this date (month 1..12): in the week before it, and through it */
export function examsNear(month: number, date: number): boolean {
  for (const [m, d] of EXAMS) {
    // (as days into the year of 31-day months: near enough, over a month's end)
    const off = (m - month) * 31 + d - date, days = off < -200 ? off + 12 * 31 : off
    if (days <= EXAM_LEAD && days >= -1) return true
  }
  return false
}

/** how each kind passes a spell: the weight of each pastime (reading only for those who carry something) */
export type PastimeWeights = { readonly look: number; readonly phone: number; readonly chin: number; readonly read: number; readonly menu: number }
const W = (look: number, phone: number, chin: number, read: number, menu: number): PastimeWeights => ({ look, phone, chin, read, menu })
/** most grown-ups; the young, hardly without it */
const GROWN = W(1, 11, 0.9, 7, 1.7), YOUNG = W(0.8, 12, 0.8, 5, 1.4)
export const PASTIMES: Record<GuestKind, PastimeWeights> = {
  salaryman: GROWN,
  officeLady: GROWN,
  civilServant: GROWN,
  schoolboy: W(0.8, 10, 0.9, 8, 1.3),
  schoolgirl: W(0.8, 10, 0.9, 8, 1.3),
  collegeStudent: W(0.8, 11, 0.9, 7, 1.3),
  // (no phone yet)
  kid: W(3, 0, 1.4, 3, 2.6),
  uncle: W(1.5, 7, 1.4, 7, 1.7),
  grandpa: W(3, 0.7, 2, 6, 1.8),
  grandma: W(3.4, 1.8, 2, 4, 2.2),
  // (item 1567: the Taiwanese grandmother on her phone a good while (the family's LINE, its good-morning pictures), looking round, her chin
  // in her hand)
  ama: W(3, 3.6, 2, 0, 1.8),
  yukataLady: W(2, 8, 1, 5, 1.9),
  foreignTourist: W(1.4, 8, 0.5, 6, 2.8),
  gyaru: YOUNG,
  maidCoser: YOUNG,
  delinquent: YOUNG,
  bosozoku: YOUNG,
  housewife: GROWN,
  constructionWorker: GROWN,
  taxiDriver: GROWN,
  nurse: GROWN,
  bandman: YOUNG,
  offShiftChef: W(1.2, 8, 1, 6, 2.6),
  marketWorker: GROWN,
  // (item 1946)
  kidGirl: W(3, 0, 1.4, 3.5, 2.6),
  shrineMaiden: W(1.8, 8, 1, 5, 1.7),
  policeOfficer: W(3.5, 4, 0.5, 0, 1.6),
  postman: GROWN,
  fireCorps: GROWN,
  monk: W(4, 1.4, 1, 5, 1.4),
  cabinCrew: GROWN,
  florist: GROWN,
  ballPlayer: YOUNG,
  wrestler: W(1.4, 8, 1, 5, 3),
}

/** the thing a customer carries to read through their stay, or none (the same each time); `exams`: there are some near (examsNear) */
export function readingOf(kind: GuestKind, id: number, exams = false): Reading | null {
  let p = unit2(id, 1332)
  for (const [r, share] of (exams ? EXAM_CARRIES[kind] : undefined) ?? CARRIES[kind]) {
    if (p < share) return r
    p -= share
  }
  return null
}

/** (the pastimes chosen among, in this order) */
const CHOICES = ['look', 'phone', 'chin', 'read', 'menu'] as const
/** (with an exam near those who sit it are at their books three times as much; the shop's menu's gone over most as they sit down) */
const EXAM_READ = 3, FRESH_MENU = 3
/** when it is: sat at the bar (`bar`: there's a menu at their place), in their first spell there (`fresh`), with exams near; anything but what's `not` */
export type Moment = { bar?: boolean; fresh?: boolean; exams?: boolean; not?: (what: Pastime) => boolean }
const PLAIN: Moment = {}
const weightOf = (w: PastimeWeights, what: (typeof CHOICES)[number], kind: GuestKind, reading: Reading | null, m: Moment): number =>
  m.not?.(what) ? 0
    : what === 'read' ? (reading && reading !== 'menu' ? w.read * (m.exams && EXAM_CARRIES[kind] ? EXAM_READ : 1) : 0)
      : what === 'menu' ? (m.bar ? w.menu * (m.fresh ? FRESH_MENU : 1) : 0) : w[what]
/** how a customer passes spell `spell` of their stay (their kind's weights; reading only if they carry something to read), `m` as it is just then */
export function pastimeOf(kind: GuestKind, id: number, spell: number, reading: Reading | null, m: Moment = PLAIN): Pastime {
  const w = PASTIMES[kind]
  let all = 0
  for (const c of CHOICES) all += weightOf(w, c, kind, reading, m)
  let p = unit2(id * 7 + 3, spell) * all
  for (const c of CHOICES) if ((p -= weightOf(w, c, kind, reading, m)) < 0) return c
  return 'look'
}
/** how many side by side at the bar may be at the same thing; at their phones (more than half of them are) */
export const ALIKE_MOST = 2, PHONES_MOST = 3
/** each place's turn along the bar, from one end round its corner to the other: `seats` in the order they're numbered (each counter's in a row; either end of it at the corner) */
export function roundTheBar(seats: readonly { counter: number; mid: { x: number; z: number } }[]): number[] {
  const a = seats.map((_, i) => i).filter((i) => seats[i].counter === 0), b = seats.map((_, i) => i).filter((i) => seats[i].counter !== 0)
  if (a.length && b.length) {
    let best = Infinity, turnA = false, turnB = false
    for (const ta of [false, true]) for (const tb of [false, true]) {
      const p = seats[ta ? a[0] : a[a.length - 1]].mid, q = seats[tb ? b[b.length - 1] : b[0]].mid, d = Math.hypot(p.x - q.x, p.z - q.z)
      if (d < best) { best = d; turnA = ta; turnB = tb }
    }
    if (turnA) a.reverse()
    if (turnB) b.reverse()
  }
  const at: number[] = []
  a.concat(b).forEach((i, n) => { at[i] = n })
  return at
}
/** whether `what` at a place would make more of them alike than that: `row` what each place along the bar's at (null: nobody there, or their hands about something else), `at` theirs */
export function tooAlike(row: readonly (Pastime | null | undefined)[], at: number, what: Pastime): boolean {
  let n = 1
  for (let i = at - 1; i >= 0 && row[i] === what; i--) n++
  for (let i = at + 1; i < row.length && row[i] === what; i++) n++
  return n > (what === 'phone' ? PHONES_MOST : ALIKE_MOST)
}
/** what one's at for a spell, by who's either side of them: their own way, but if that made too many in a row at it, their next */
export function varied(kind: GuestKind, id: number, spell: number, reading: Reading | null, row: readonly (Pastime | null | undefined)[], at: number, m: Moment = PLAIN): Pastime {
  const own = pastimeOf(kind, id, spell, reading, m)
  return tooAlike(row, at, own) ? pastimeOf(kind, id, spell, reading, { ...m, not: (what) => !!m.not?.(what) || tooAlike(row, at, what) }) : own
}
/** what a customer sat at the bar passes this spell of theirs with, as the shop has it (guestbar/passing: by who's either side of them, the menus there are); what they did the one
 * before and do the next (null: not known yet), so what's in their hands isn't put away and taken out again; what they've along to read (with exams near, more of them have) */
export type AtIt = { first: number; spell: number; what: Pastime; was: Pastime | null; next: Pastime | null; reading: Reading | null }
/** each one's (not in it: their own way, pastimeOf) */
export const AT_IT = keep(import.meta.hot, 'AT_IT', new Map<number, AtIt>())
/** (item 1966) up from their stool, off to the toilet: the shop's menu stays in the drawer at their place, so that's not what they're at over there, this spell or the next; what's
 * their own (their phone, a book) they have along */
export function leavesMenu(a: Pick<AtIt, 'what' | 'next'>) {
  if (a.what === 'menu') a.what = 'look'
  if (a.next === 'menu') a.next = 'look'
}
/** (item 1966) those with the shop's menu in their hands, or at the drawer at their place for it (FolkFigure says: how far out they have that, 0 .. 1; whether it's in their hands, not the
 * drawer): the one drawer there, and one of the shop's twelve menus (guestbar/passing, guestbar/barMenus) */
export type MenuHeld = { out: number; has: boolean; back: number; taking: boolean }
export const MENU_HANDS = keep(import.meta.hot, 'MENU_HANDS', new Map<number, MenuHeld>())
/** (item 1966) their hands wanted for something else, what they do with it: put it back in the drawer; with it half way out, that done first (it was before them, open, in a frame); nothing, if it
 * isn't in them yet */
export const menuPutsBy = (h: MenuHeld | undefined): 'away' | 'first' | 'none' => (!h?.has ? 'none' : h.taking ? 'first' : 'away')

/** a paperback's covers (scene/people/readLook's): a bookstore's kraft paper cover, a novel's own (a picture and its band), an illustrated
 * one (a light novel, a picture book), a travel guide */
export const COVERS = ['kraft', 'novel', 'picture', 'guide'] as const
const COVER_OF: Partial<Record<GuestKind, readonly number[]>> = {
  kid: [2], foreignTourist: [3, 3, 3, 2], schoolboy: [2, 0, 1], schoolgirl: [2, 1, 0], collegeStudent: [1, 0, 2], maidCoser: [2],
  officeLady: [1, 0, 1, 2], grandma: [0, 1], grandpa: [0, 1], nurse: [1, 0, 2], housewife: [1, 2, 0], yukataLady: [1, 0],
  kidGirl: [2], shrineMaiden: [1, 0], monk: [0], cabinCrew: [3, 1, 0], florist: [2, 1], wrestler: [2],
}
/** which of the covers a customer's paperback is in (its place in COVERS) */
export function coverOf(kind: GuestKind, id: number): number {
  const list = COVER_OF[kind] ?? [0, 1, 0]
  return list[Math.floor(unit2(id, 1333) * list.length) % list.length]
}

// ---- what their hands are about
/** how busy a customer's hands are at their pastime: 0 free; 1 the left holding something (their phone, what they read: the right free for a
 * sip of their drink); 2 both (a page or a card being turned, the newspaper shaken, it taken out or put away, a message typed). `shown`:
 * something's still in their hand (going as the spell's cut short) */
export function handsBusy(read: ReadBeat | null, phone: PhoneBeat | null, shown: boolean): 0 | 1 | 2 {
  if (read) return read === 'read' || read === 'up' ? 1 : 2
  if (phone) return phone === 'out' || phone === 'away' || phone === 'type' ? 2 : 1
  return shown ? 1 : 0
}
/** each customer's hands this frame, as their figure has them (scene/people/FolkFigure writes it): a mouthful of their miso soup, in both
 * hands, waits till they're free (the hand with a newspaper in it went to the bowl, the paper with it into their body), a sip of their drink,
 * in the right, till they're not at both (GuestBar3D) */
export const HANDS_BUSY = keep(import.meta.hot, 'HANDS_BUSY', new Map<number, 0 | 1 | 2>())

// ---- a spell at it, beat by beat
export type ReadBeat = 'out' | 'read' | 'turn' | 'snap' | 'point' | 'up' | 'away'
/** how long taking it out (and opening it) and putting it away take, each thing (s) */
export const READ_OUT_S: Record<Reading, number> = { book: 0.95, cards: 0.6, paper: 1.05, menu: 2.7 }
export const READ_AWAY_S: Record<Reading, number> = { book: 0.85, cards: 0.55, paper: 0.95, menu: 2.5 }
/**
 * (item 1966) The menu, `t` s into having it out of the drawer at their place and opened, or into shutting it and putting it back: how far out the drawer is (`out`); how far the menu is on
 * its way into it (`way`: 0 before them, 1 lying in it), whether it's in their hands (`has`); the right hand, `k` of the way `from` one thing `to` the next (their side, the drawer's pull,
 * the menu, its cover); how far the left's on its corner of it (`left`), whose it goes with (`by`: 0 the right's, 1 the left's: from one to the other only with both on it); how far it's shut (`shut`, 1 .. 0), how far their eyes are down at the drawer (`down`)
 */
export type MenuHands = { out: number; way: number; has: boolean; from: MenuGrip; to: MenuGrip; k: number; left: number; by: number; shut: number; down: number; back: boolean }
export type MenuGrip = 'side' | 'pull' | 'menu' | 'cover'
export const newMenuHands = (): MenuHands => ({ out: 0, way: 1, has: false, from: 'side', to: 'side', k: 0, left: 0, by: 0, shut: 1, down: 0, back: false })
const st = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** what the right hand's at, from when: there by the next one's time less the way to it */
const TAKES: readonly (readonly [number, number, MenuGrip])[] = [[0, 0.35, 'pull'], [0.7, 0.92, 'menu'], [1.6, 1.85, 'pull'], [2.12, 2.36, 'cover']]
const PUTS: readonly (readonly [number, number, MenuGrip])[] = [[0, 0, 'cover'], [0.42, 0.67, 'pull'], [0.97, 1.17, 'menu'], [1.82, 1.98, 'pull'], [2.24, 2.5, 'side']]
function gripOf(all: typeof TAKES, first: MenuGrip, t: number, o: MenuHands) {
  o.from = first; o.to = all[0][2]; o.k = st(t, all[0][0], all[0][1] || 1e-6)
  for (let i = 1; i < all.length; i++) if (t >= all[i][0]) { o.from = all[i - 1][2]; o.to = all[i][2]; o.k = st(t, all[i][0], all[i][1]) }
  return o
}
export function menuHands(beat: 'out' | 'away', t: number, o: MenuHands): MenuHands {
  if (beat === 'out') {
    gripOf(TAKES, 'side', t, o)
    o.out = st(t, 0.35, 0.7) * (1 - st(t, 1.85, 2.12))
    o.has = t >= 0.92
    o.way = 1 - st(t, 0.95, 1.6)
    o.left = st(t, 1.08, 1.48)
    o.by = st(t, 1.48, 1.6)
    o.shut = 1 - st(t, 2.34, READ_OUT_S.menu)
    o.down = st(t, 0.1, 0.4) * (1 - st(t, 1.05, 1.5))
    o.back = t < 1.9
    return o
  }
  gripOf(PUTS, 'cover', t, o)
  o.out = st(t, 0.67, 0.97) * (1 - st(t, 1.98, 2.24))
  o.has = t < 1.82
  o.way = st(t, 1.17, 1.8)
  o.left = 1 - st(t, 1.27, 1.55)
  o.by = 1 - st(t, 1.17, 1.27)
  o.shut = st(t, 0.05, 0.42)
  o.down = st(t, 0.4, 0.7) * (1 - st(t, 2.1, 2.5))
  o.back = t > 0.3 && t < 2.05
  return o
}
/** each thing's beats: which, how likely, its shortest and its longest (s). The first is the one read on with (its filler). A page of a book
 * turned every eight seconds or so; a word card flipped every three; the newspaper turned now and then, and a shake to straighten it */
export const READ_KINDS: Record<Reading, readonly (readonly [ReadBeat, number, number, number])[]> = {
  book: [['read', 0.25, 3.5, 6.5], ['turn', 0.65, 0.95, 1.1], ['up', 0.1, 1.3, 2.1]],
  cards: [['read', 0.22, 1.2, 2.4], ['turn', 0.7, 0.55, 0.65], ['up', 0.08, 1.1, 1.8]],
  paper: [['read', 0.35, 4, 7], ['turn', 0.35, 1.35, 1.55], ['snap', 0.18, 0.5, 0.6], ['up', 0.12, 1.5, 2.4]],
  // (item 1961: down its pages with a finger, over to the next; up from it to see what the others are having)
  menu: [['read', 0.3, 2.4, 4.6], ['point', 0.3, 2.2, 3.4], ['turn', 0.28, 1, 1.2], ['up', 0.12, 1.4, 2.2]],
}
/** a beat: which, how far through it (0..1), its number (the first after taking it out is 0), its whole length (s) */
export type ReadAt = { beat: ReadBeat; k: number; n: number; len: number }
const put = (o: ReadAt, beat: ReadBeat, k: number, n: number, len: number) => { o.beat = beat; o.k = k; o.n = n; o.len = len; return o }
const acts = (b: ReadBeat) => b === 'turn' || b === 'snap'
/** the beat `at` seconds into a spell of `len` seconds reading `reading` (written into `out`, if given: none made each frame) */
export function readBeat(reading: Reading, seed: number, at: number, len: number, out: ReadAt = { beat: 'out', k: 0, n: -1, len: 1 }): ReadAt {
  const O = READ_OUT_S[reading], A = READ_AWAY_S[reading], kinds = READ_KINDS[reading], filler = kinds[0]
  if (at < O) return put(out, 'out', Math.max(0, at) / O, -1, O)
  const end = Math.max(O, len - A)
  if (at >= end) return put(out, 'away', Math.min(1, (at - end) / A), -2, A)
  let from = O, prev: ReadBeat = 'out'
  for (let n = 0; n < 128; n++) {
    let pick = unit2(seed, n * 2)
    let kind = kinds[kinds.length - 1]
    for (const k of kinds) {
      if (pick < k[1]) { kind = k; break }
      pick -= k[1]
    }
    // (read a while first, before anything's turned; never two turns (or a turn and a shake) together; never up twice in a row)
    if (prev === 'out' || (acts(kind[0]) && acts(prev)) || (kind[0] === 'up' && prev === 'up')) kind = filler
    let long = kind[2] + (kind[3] - kind[2]) * unit2(seed, n * 2 + 1)
    // (too little time left for it: read on to the putting away; a scrap left after a read or a look up: it runs on to it)
    if (long > end - from) { kind = filler; long = end - from }
    else if (!acts(kind[0]) && end - (from + long) < filler[2] * 0.5) long = end - from
    if (at < from + long) return put(out, kind[0], (at - from) / long, n, long)
    from += long
    prev = kind[0]
  }
  return put(out, 'read', 0, 128, 1)
}
