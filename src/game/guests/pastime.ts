// What a customer does with themselves while they wait (item 1332, the owner's 「每個客人都拿手機有點固定，比方說學生或拿書或單字本看」:
// every one of them was at their phone a third of the time, whoever they were): each kind its own way of passing a spell (looking about,
// their phone, chin in hand, reading), and what they carry to read, theirs for their stay: a high school student a ring of word cards
// (単語帳) or a paperback, a salaryman, an uncle, a grandfather, a cab driver the newspaper, an office worker or a nurse a paperback, a
// tourist their guidebook; the phone kept for those it's like (a gyaru, a delinquent, a band musician), the old with none. Pure:
// scene/FolkFigure poses them from it.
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

export type Pastime = 'look' | 'phone' | 'chin' | 'read'
/** a paperback (文庫本, in its bookstore's cover or its own), a ring of word cards (単語帳), a newspaper folded to a quarter */
export type Reading = 'book' | 'cards' | 'paper'
export const READINGS: readonly Reading[] = ['book', 'cards', 'paper']

/** what each kind carries to read: each thing and the share of them who carry it (the rest carry nothing) */
export const CARRIES: Record<GuestKind, readonly (readonly [Reading, number])[]> = {
  salaryman: [['paper', 0.45], ['book', 0.3]],
  officeLady: [['book', 0.6]],
  civilServant: [['paper', 0.5], ['book', 0.4]],
  schoolboy: [['cards', 0.6], ['book', 0.25]],
  schoolgirl: [['cards', 0.6], ['book', 0.3]],
  collegeStudent: [['book', 0.5], ['cards', 0.3]],
  kid: [['book', 0.65]],
  uncle: [['paper', 0.75]],
  grandpa: [['paper', 0.75], ['book', 0.15]],
  grandma: [['book', 0.4]],
  // (item 1567: the Taiwanese grandmother: nothing to read (her phone's what she has out: the papers are the working men's and the old
  // gentleman's, item 1332))
  ama: [],
  yukataLady: [['book', 0.3]],
  foreignTourist: [['book', 0.65]],
  gyaru: [],
  maidCoser: [['book', 0.35]],
  delinquent: [],
  bosozoku: [],
  housewife: [['book', 0.35]],
  constructionWorker: [['paper', 0.6]],
  taxiDriver: [['paper', 0.75]],
  nurse: [['book', 0.55]],
  bandman: [],
  offShiftChef: [['paper', 0.55]],
  marketWorker: [['paper', 0.75]],
  // (item 1946: a picture book in the satchel; the constable's and the fire corps' hands kept free)
  kidGirl: [['book', 0.7]],
  shrineMaiden: [['book', 0.45]],
  policeOfficer: [],
  postman: [['paper', 0.4]],
  fireCorps: [['paper', 0.3]],
  monk: [['book', 0.6]],
  cabinCrew: [['book', 0.4]],
  florist: [['book', 0.35]],
  ballPlayer: [['paper', 0.35]],
  wrestler: [['book', 0.3]],
}

/** how each kind passes a spell: the weight of each pastime (reading only for those who carry something) */
export type PastimeWeights = { readonly look: number; readonly phone: number; readonly chin: number; readonly read: number }
const W = (look: number, phone: number, chin: number, read: number): PastimeWeights => ({ look, phone, chin, read })
export const PASTIMES: Record<GuestKind, PastimeWeights> = {
  salaryman: W(2, 1.5, 1, 3),
  officeLady: W(2, 1.5, 1, 3),
  civilServant: W(2, 1, 1, 3),
  schoolboy: W(1, 1.2, 1, 4.5),
  schoolgirl: W(1, 1.2, 1, 4.5),
  collegeStudent: W(1, 1.5, 1, 4),
  kid: W(3, 0, 1, 3),
  uncle: W(2, 1, 2, 3),
  grandpa: W(3, 0, 2, 3),
  grandma: W(4, 0, 2, 2),
  // (item 1567: the Taiwanese grandmother on her phone a good while (the family's LINE, its good-morning pictures), looking round, her chin
  // in her hand)
  ama: W(3, 2.5, 2, 0),
  yukataLady: W(3, 1.5, 1, 2),
  foreignTourist: W(3, 2.5, 0.5, 3),
  gyaru: W(1, 4, 1, 0),
  maidCoser: W(2, 3, 1, 2),
  delinquent: W(2, 3, 1.5, 0),
  bosozoku: W(2, 3, 2, 0),
  housewife: W(3, 1.5, 1, 2),
  constructionWorker: W(2, 1.5, 2, 3),
  taxiDriver: W(2, 1.5, 1, 3),
  nurse: W(2, 1.5, 1, 3),
  bandman: W(2, 3, 1, 0),
  offShiftChef: W(2, 1.5, 2, 3),
  marketWorker: W(2, 1, 2, 3),
  // (item 1946)
  kidGirl: W(3, 0, 1, 3.5),
  shrineMaiden: W(3, 0.8, 1, 2.5),
  policeOfficer: W(4, 0.4, 0.5, 0),
  postman: W(2, 1, 2, 2.5),
  fireCorps: W(3, 1.2, 1.5, 2),
  monk: W(4, 0.3, 1, 3),
  cabinCrew: W(1.5, 2.5, 1.5, 2),
  florist: W(3, 1.5, 1.5, 2),
  ballPlayer: W(2, 2.5, 1, 2),
  wrestler: W(2.5, 2, 1.5, 1.5),
}

/** the thing a customer carries to read through their stay, or none (the same each time) */
export function readingOf(kind: GuestKind, id: number): Reading | null {
  let p = unit2(id, 1332)
  for (const [r, share] of CARRIES[kind]) {
    if (p < share) return r
    p -= share
  }
  return null
}

/** how a customer passes spell `spell` of their stay (their kind's weights; reading only if they carry something to read) */
export function pastimeOf(kind: GuestKind, id: number, spell: number, reading: Reading | null): Pastime {
  const w = PASTIMES[kind]
  const read = reading ? w.read : 0
  let p = unit2(id * 7 + 3, spell) * (w.look + w.phone + w.chin + read)
  if ((p -= w.look) < 0) return 'look'
  if ((p -= w.phone) < 0) return 'phone'
  if ((p -= w.chin) < 0) return 'chin'
  return read > 0 ? 'read' : 'look'
}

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
export type ReadBeat = 'out' | 'read' | 'turn' | 'snap' | 'up' | 'away'
/** how long taking it out (and opening it) and putting it away take, each thing (s) */
export const READ_OUT_S: Record<Reading, number> = { book: 0.95, cards: 0.6, paper: 1.05 }
export const READ_AWAY_S: Record<Reading, number> = { book: 0.85, cards: 0.55, paper: 0.95 }
/** each thing's beats: which, how likely, its shortest and its longest (s). The first is the one read on with (its filler). A page of a book
 * turned every eight seconds or so; a word card flipped every three; the newspaper turned now and then, and a shake to straighten it */
export const READ_KINDS: Record<Reading, readonly (readonly [ReadBeat, number, number, number])[]> = {
  book: [['read', 0.25, 3.5, 6.5], ['turn', 0.65, 0.95, 1.1], ['up', 0.1, 1.3, 2.1]],
  cards: [['read', 0.22, 1.2, 2.4], ['turn', 0.7, 0.55, 0.65], ['up', 0.08, 1.1, 1.8]],
  paper: [['read', 0.35, 4, 7], ['turn', 0.35, 1.35, 1.55], ['snap', 0.18, 0.5, 0.6], ['up', 0.12, 1.5, 2.4]],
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
