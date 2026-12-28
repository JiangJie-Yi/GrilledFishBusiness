import { HELD, WHOLE, type ActMood } from '@/data/moodActs'
import { FIT_WORD, MATCHES, NATURE_IDS, type Fit, type NatureId, type Said3 } from '@/data/natures'
import type { SkillId, Worker } from '@/data/staff'
import type { Said } from '@/data/talkLines'
import { keep } from '@/game/system/hotKeep'
import type { CrewFeel } from './crewMood'
import { draw } from './faceLife'
import { NERVE_PLAIN, nerveOf, STRAIN } from './nerve'

/**
 * What each of the staff is like (item 1969, the owner's 「增加性格系統，有的冷靜睿智、陽剛、活潑樂觀..，這會影響至面部表情，也多少跟EQ、人際關係，這部份需要綜合
 * 統籌一下。」): one of eight natures each, by who they are (as their EQ, game/staff/nerve: nothing more kept of them, so a game from before it has them too, and
 * they're the same each time they're looked at). Everything else about them goes by it, one table a thing, all of them here:
 *
 * - MANNERS: their face between their expressions (a smile that comes and goes, a knitted brow, a flush, half-lidded eyes, looking off), how far they go in what
 *   they feel (times the shop's own, data/moodActs) and how long it stays on them. Their EQ is how much of it they keep down (`feltBy`): no other feeling of its own;
 * - CARES: what they take to heart of what the owner does (a word of praise, a rise, a scolding, a trip for nothing);
 * - NATURE_TEMPER (game/world/speechPace's): how they talk; `suited`: which of the crew's lines they'd say;
 * - `fitOf`: how each two get on (data/natures' MATCHES), and so where what's between them settles (`pairLevel`, game/staff/affinity).
 *
 * For whoever builds on it (the life upstairs, who's drawn to whom): natureOf, fitOf, fitWhy, pairLevel, clashOdds, bondWith; EQ is nerveOf; charm, game/staff/charm
 */
export type Natured = Pick<Worker, 'zh' | 'years' | 'skill' | 'speed' | 'stamina' | 'look'> & Partial<Pick<Worker, 'skills' | 'note' | 'intro' | 'role'>>

/** 0..1, by some words (nerve's way, on words of its own; game/staff/charm's too) */
export const unit = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
/** what's written of them on their card that says something of their nature (data/people's TRAITS and INTRO), and a special skill: so many times as likely */
const TELLS: readonly (readonly [RegExp, Partial<Record<NatureId, number>>])[] = [
  [/笑容滿分|招呼客人有一套|見人就笑|嘴巴很甜/, { sunny: 4, gentle: 2, shy: 0.1, sharp: 0.3 }], [/帶人很有一套/, { bold: 2.5, gentle: 2, shy: 0.1 }],
  [/做事細|一絲不苟|帳目清清楚楚|講究/, { cool: 2, gentle: 2, hasty: 0.4 }], [/手腳快|動作麻利|做事很快|跑得快/, { hasty: 2.2, bold: 1.3 }], [/慢工出細活|動作慢/, { hasty: 0.1, dreamy: 1.8, gentle: 1.6 }],
  [/丟三落四|送錯桌|找錯錢|叫錯貨|有點迷糊/, { dreamy: 2, hasty: 1.6, cool: 0.4 }], [/熱鬧/, { sunny: 2.5, bold: 1.8, shy: 0.1, cool: 0.5 }], [/多見識|想試試看/, { sunny: 1.5 }],
  [/書法|養花|日劇|吉他|拍照/, { dreamy: 2.2, gentle: 1.4, bold: 0.6 }], [/爬山|晨跑|衝浪|棒球|相撲/, { bold: 1.9, sunny: 1.5, shy: 0.6 }], [/釣魚|泡湯|清酒瓶/, { cool: 1.6, sharp: 1.4 }], [/桌遊/, { sharp: 1.7, cool: 1.3 }],
]
const SKILL_TELLS: Partial<Record<SkillId, Partial<Record<NatureId, number>>>> = { craftsman: { cool: 2.5, sharp: 1.5 }, whirlwind: { hasty: 2.5, bold: 1.5 }, quick: { hasty: 1.8 },
  earlyBird: { sunny: 2.2 }, nightOwl: { dreamy: 2, sharp: 1.6 }, ironMan: { bold: 2.5 }, sturdy: { bold: 1.6 } }
/** by their age, how likely each is */
const BY_AGE: Record<Worker['look']['age'], Partial<Record<NatureId, number>>> = { young: { sunny: 1.4, shy: 1.4, dreamy: 1.2, cool: 0.8 }, middle: {}, old: { cool: 1.5, gentle: 1.4, sharp: 1.4, shy: 0.6, sunny: 0.8 } }
/** and by their EQ (0..1): the calm and the kind have it, the impatient mostly don't */
const BY_EQ: Record<NatureId, (e: number) => number> = { cool: (e) => 0.25 + 1.6 * e * e, gentle: (e) => 0.4 + e, sunny: (e) => 0.7 + 0.4 * e, bold: () => 1, shy: (e) => 1.75 - 0.7 * e, dreamy: () => 0.95,
  sharp: (e) => 1.3 - 0.5 * e, hasty: (e) => Math.max(0.1, 2.9 - 2.9 * e) }
/** the shop's own second cook and server, there when nobody's taken on (data/people's HOUSE_STAFF) */
const HOUSE: Readonly<Record<string, NatureId>> = { 'house-chef': 'cool', 'house-server': 'gentle' }

/** what they're like */
export function natureOf(w: Natured): NatureId {
  const e = nerveOf(w) / 100, said = `${w.note ?? ''}|${w.intro ?? ''}`, tells = TELLS.filter(([re]) => re.test(said)).map(([, by]) => by)
  const weigh = NATURE_IDS.map((n) => {
    let k = BY_EQ[n](e) * (BY_AGE[w.look.age][n] ?? 1) * (n === 'bold' ? (w.look.female ? 0.7 : 1.35) : 1)
    for (const by of tells) k *= by[n] ?? 1
    for (const s of w.skills ?? []) k *= SKILL_TELLS[s]?.[n] ?? 1
    return k
  })
  let r = unit(`nature|${w.zh}|${w.years}|${w.stamina}|${w.speed}|${w.skill}`) * weigh.reduce((a, b) => a + b, 0)
  for (let i = 0; i < NATURE_IDS.length; i++) if ((r -= weigh[i]) < 0) return NATURE_IDS[i]
  return NATURE_IDS[NATURE_IDS.length - 1]
}

/** each of those taken on, by id (the app keeps it with their voices: speechPace's setVoices), and their EQ (nerveBy: it was known of them only once they'd been in
 * the shop open); the shop's own hands' their own */
export const CREW_NATURES = keep(import.meta.hot, 'CREW_NATURES_1969', new Map<string, NatureId>())
/** (item 1958) the women among them, by id */
export const CREW_WOMEN = keep(import.meta.hot, 'CREW_WOMEN_1958', new Set<string>())
export function setNatures(crew: readonly (Natured & { id: string })[]) {
  CREW_NATURES.clear(); CREW_WOMEN.clear()
  for (const w of crew) { CREW_NATURES.set(w.id, natureOf(w)); STRAIN.nerve.set(w.id, nerveOf(w)); if (w.look.female) CREW_WOMEN.add(w.id) }
}
/** one's, by id; undefined: not one of them (the owner), as everyone was */
export const natureBy = (id: string): NatureId | undefined => CREW_NATURES.get(id) ?? HOUSE[id]

// ---- their face and what they feel ---------------------------------------------------------------------------------------------------------------------
/** what's on their face now and then with nothing on it: a smile (happy), pleased with themselves (proud), a knitted brow (focused), a flush (shy), the eyes half shut (half) */
export type RestFace = 'happy' | 'proud' | 'focused' | 'shy' | 'half'
export type Manner = {
  /** how far they go in what they feel: times the shop's own (game/staff/moodCues' size); the owner's 「偏美式」 is the same dial for everyone (data/moodActs' EXAGGERATE) */
  size: number
  /** how long it stays on them, times as long: glad, and sore */
  glad: number
  sore: number
  /** how much of the time each of these is on their face, at ease with nothing on it (0..1, the rest of it their plain face) */
  rest: Partial<Record<RestFace, number>>
  /** their eyes off to the side: times as often, times as long */
  glance: number
  gaze: number
  /** what they make of a rush (times the load), and how often they hum to themselves (times as often) */
  press: number
  hums: number
  /** how much of the way with a dish the smile's on them (faceLife's gladShows): times as much */
  serve: number
}
/** as everyone was: the owner's, and anyone's not known */
export const PLAIN_MANNER: Manner = { size: 1, glad: 1, sore: 1, rest: {}, glance: 1, gaze: 1, press: 1, hums: 1, serve: 1 }
export const MANNERS: Readonly<Record<NatureId, Manner>> = {
  // (small and steady: next to nothing on their face, and what there is soon off it)
  cool: { size: 0.55, glad: 0.7, sore: 0.6, rest: { happy: 0.04 }, glance: 0.7, gaze: 1.1, press: 0.8, hums: 0.4, serve: 0.5 },
  bold: { size: 1.15, glad: 1, sore: 0.7, rest: { proud: 0.12, happy: 0.12 }, glance: 0.8, gaze: 0.8, press: 0.95, hums: 1.2, serve: 1.2 },
  // (a smile a third of the time, and nothing sore for long)
  sunny: { size: 1.15, glad: 1.4, sore: 0.5, rest: { happy: 0.36 }, glance: 1.2, gaze: 0.9, press: 0.95, hums: 1.8, serve: 2 },
  gentle: { size: 0.8, glad: 1.2, sore: 0.9, rest: { happy: 0.22 }, glance: 1, gaze: 1.1, press: 0.95, hums: 1.1, serve: 1.6 },
  // (looks away, and colours up)
  shy: { size: 0.65, glad: 1.1, sore: 1.5, rest: { shy: 0.16, happy: 0.04 }, glance: 2, gaze: 0.8, press: 1.1, hums: 0.5, serve: 0.7 },
  // (the brows down a good part of the time; up fast, gone fast)
  hasty: { size: 1.1, glad: 0.7, sore: 0.75, rest: { focused: 0.34, happy: 0.03 }, glance: 1.6, gaze: 0.6, press: 1.2, hums: 0.4, serve: 0.6 },
  // (off somewhere: long looks to the side, everything they feel on them a good while)
  dreamy: { size: 1.05, glad: 1.5, sore: 1.4, rest: { happy: 0.12 }, glance: 1.6, gaze: 2.4, press: 1, hums: 1.5, serve: 1.1 },
  sharp: { size: 0.85, glad: 0.6, sore: 1.1, rest: { half: 0.2, proud: 0.06 }, glance: 1.1, gaze: 1.2, press: 1, hums: 0.6, serve: 0.7 },
}
export const mannerBy = (id: string): Manner => { const n = natureBy(id); return n ? MANNERS[n] : PLAIN_MANNER }
/** (s) what's on their face at ease is looked at again this often: a run of the same one is a longer smile */
export const REST_SLOT = 2.6
/** what's on their face at `t` (s) with nothing going on, one of `seed`; none, their plain one (each their own time, never two of them together) */
export function restFace(m: Manner, seed: number, t: number): RestFace | null {
  let r = draw(seed * 3.17 + 5, Math.floor(t / REST_SLOT + draw(seed, 71)))
  for (const f in m.rest) if ((r -= m.rest[f as RestFace] as number) < 0) return f as RestFace
  return null
}

/** their EQ's part in it (the owner's: it's how well they keep it down, not one more feeling): of a sore feeling, how much shows and how long, times */
export const keptDown = (eq: number) => ({ size: 1.2 - 0.004 * eq, stay: 1.5 - 0.01 * eq })
/** from this EQ up a small slight (a word in passing) never gets as far as their arms: their face alone */
export const SLIGHT_KEPT = 75
/** (a word in passing: moodCues' SMALL, not brought in here: it reads this) */
const PASSING = 0.5
type Feel = { face: CrewFeel; ms: number; act?: ActMood | null; size?: number }
/** a feeling as it's put on one of nature `n` and this EQ: how long it stays and how far they go with it */
export function feltBy(n: NatureId | undefined, eq: number, f: Feel): Feel {
  if (!n) return f
  const m = MANNERS[n], sore = f.face === 'mad'
  if (!sore) return { ...f, ms: f.ms * (f.face === 'surprised' ? 1 : m.glad) }
  const k = keptDown(eq), size = f.size ?? HELD
  return { ...f, ms: f.ms * m.sore * k.stay, ...(eq >= SLIGHT_KEPT && size <= PASSING ? { act: null } : {}) }
}
/** how big a cue (moodCues) is acted out by one of them. Held in is held in still, however loud they are: only the worst is shouted or wailed (item 1901); and a small one's whole
 * comes down to that */
export function actSize(m: Manner, eq: number, mood: ActMood | null, size: number): number {
  if (!mood || size <= 0) return size
  const s = size * m.size * (mood === 'anger' || mood === 'sorrow' ? keptDown(eq).size : 1)
  return size < WHOLE ? Math.min(s, WHOLE - 0.01) : Math.min(s, 1.2)
}
/** what they make of a word of praise: the face, and how big the joy of it is (0: their face alone) */
export const PRAISED: Readonly<Record<NatureId, { face: CrewFeel; size: number }>> = { cool: { face: 'happy', size: 0.5 }, bold: { face: 'proud', size: 1 }, sunny: { face: 'happy', size: 1 }, gentle: { face: 'shy', size: 0.6 },
  shy: { face: 'shy', size: 0 }, hasty: { face: 'proud', size: 0.7 }, dreamy: { face: 'shy', size: 0.9 }, sharp: { face: 'proud', size: 0 } }
/** short of this EQ, one who can't bear waiting shows it as the shop gets on top of them (crewMood's `short`) */
export const SHORT_EQ = 62
export const shortWith = (n: NatureId | undefined, eq: number) => n === 'hasty' && eq < SHORT_EQ

// ---- what they take to heart ---------------------------------------------------------------------------------------------------------------------------
/** what can move someone's bond with the owner (game/staff/affinity's BondNote kinds) */
export type Care = 'praise' | 'cheer' | 'meal' | 'trip' | 'gift' | 'raise' | 'cut' | 'chide' | 'scold' | 'nag' | 'lodgeNo' | 'overwork' | 'worn' | 'unpaid' | 'wasted' | 'rested'
const CARES: Readonly<Record<NatureId, Partial<Record<Care, number>>>> = {
  cool: { praise: 0.7, cheer: 0.6, raise: 1.4, scold: 0.75, nag: 0.8, gift: 0.8 },
  bold: { meal: 1.5, trip: 1.2, chide: 0.5, scold: 0.7, nag: 0.8, cut: 1.2 },
  sunny: { praise: 1.4, trip: 1.4, meal: 1.2, cheer: 1.5, overwork: 0.5 },
  gentle: { gift: 1.3, cheer: 1.5, scold: 1.25, unpaid: 0.75 },
  shy: { praise: 1.4, gift: 1.3, chide: 1.5, scold: 1.5, nag: 1.5, trip: 0.8 },
  hasty: { raise: 1.3, scold: 1.25, overwork: 1.5, wasted: 2, lodgeNo: 1.4 },
  dreamy: { gift: 1.6, praise: 1.3, trip: 1.2, scold: 1.3 },
  sharp: { praise: 0.6, raise: 1.2, cut: 1.4, meal: 1.2 },
}
/** what a thing worth `delta` to anyone is worth to one of nature `n`: whole points, at least the one */
export function bondWith(n: NatureId | undefined, kind: string, delta: number): number {
  const k = n && CARES[n][kind as Care]
  return !k || !delta ? delta : Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) * k))
}

// ---- who gets on with whom -----------------------------------------------------------------------------------------------------------------------------
const matchOf = (a: NatureId, b: NatureId) => MATCHES[NATURE_IDS.indexOf(a) <= NATURE_IDS.indexOf(b) ? `${a}|${b}` : `${b}|${a}`]
/** how two natures get on, the same either way round */
export const fitOf = (a: NatureId, b: NatureId): Fit => matchOf(a, b).fit
/** why (one line) and the word for it */
export const fitWhy = (a: NatureId, b: NatureId): Said3 => matchOf(a, b)
export const fitWord = (a: NatureId, b: NatureId): Said3 => FIT_WORD[fitOf(a, b)]
/** where what's between two of them settles (0..100), working side by side, by how they get on; and the EQ of the shorter-tempered of the two: with it, two who clash
 * rub along; without it, worse than they need */
export const PAIR_LEVEL: Readonly<Record<Fit, number>> = { [-2]: 18, [-1]: 34, 0: 52, 1: 72, 2: 90 }
export function pairLevel(a: NatureId, b: NatureId, eqA = NERVE_PLAIN, eqB = NERVE_PLAIN): number {
  const fit = fitOf(a, b), eq = Math.min(eqA, eqB) - NERVE_PLAIN
  return Math.max(5, Math.min(97, PAIR_LEVEL[fit] + eq * (fit < 0 ? 0.35 : 0.1)))
}
/** the first impression: so much over or under the 50 any two start from */
export const firstMeet = (a: NatureId, b: NatureId) => 6 * fitOf(a, b)
/** how likely two of them are to have words on a day together (0..1), for the life upstairs: only those who don't get on, the likelier the shorter of EQ, the cooler they are already */
export const clashOdds = (a: NatureId, b: NatureId, eqA = NERVE_PLAIN, eqB = NERVE_PLAIN, bond = 50) =>
  Math.max(0, -fitOf(a, b)) * 0.12 * keptDown(Math.min(eqA, eqB)).stay * (bond < 35 ? 1.5 : bond > 60 ? 0.5 : 1)

// ---- what they'd say -----------------------------------------------------------------------------------------------------------------------------------
/** the marks each goes for in a line and keeps off: ！, ～ and ♪, …… (−1 to 1); how long a line they'll say */
const TONE: Readonly<Record<NatureId, { loud: number; sing: number; trail: number }>> = { cool: { loud: -1, sing: -1, trail: 0 }, bold: { loud: 1, sing: -0.3, trail: -1 }, sunny: { loud: 0.8, sing: 1, trail: -0.8 },
  gentle: { loud: -0.7, sing: 0.7, trail: 0.3 }, shy: { loud: -1, sing: -0.6, trail: 1 }, hasty: { loud: 1, sing: -0.8, trail: -1 }, dreamy: { loud: -0.4, sing: 0.8, trail: 0.9 }, sharp: { loud: -0.2, sing: -1, trail: 0.4 } }
/** how well a line suits one of nature `n` (0: as well as any) */
export function suits(n: NatureId, text: string): number {
  const t = TONE[n]
  return (/[！!]/.test(text) ? t.loud : t.loud < 0 ? 0.3 : 0) + (/[～~♪]/.test(text) ? t.sing : 0) + (/…|\.\.\./.test(text) ? t.trail : 0)
}
/** those of a pool of the crew's own lines that suit one of nature `n`: the better half of it, two at least (all of it, not known) */
export function suited<T extends Said>(pool: readonly T[], n: NatureId | undefined): readonly T[] {
  if (!n || pool.length < 4) return pool
  const by = pool.map((s, i) => ({ s, i, k: suits(n, typeof s === 'string' ? s : s.t) })).sort((a, b) => b.k - a.k || a.i - b.i)
  const at = by[Math.ceil(pool.length / 2) - 1].k
  return by.filter((x) => x.k >= at).sort((a, b) => a.i - b.i).map((x) => x.s)
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __natures: CREW_NATURES })
