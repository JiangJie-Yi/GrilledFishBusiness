/**
 * (item 1960, the owner's 「如果有一男一女在感情值到一定程度有可能會打情罵俏->曖昧->發展出戀情，如果是兩個女生跟老闆，就有可能會有三角關係…這跟EQ也有關係，EQ會影響關係線譜，如果帶有魅力的員工特別容易會跟
 * 其他異性(含老闆)發展出關係」) The road from working side by side to going out, a step at a time, each of them something that can be seen upstairs, said in the day's log and read off the
 * relations chart; and three of them in it at once. Pure rules, on top of what's between any two (game/staff/affinity's bond), their ties (game/staff/romance's, where how far along this road
 * they are is kept too) and who's drawn to whom (game/staff/charm's drawnTo). The owner's pairs go by the same road under the id OWNER.
 *
 * - **Who**: a man and a woman, both of them ADULT (twenty) or over. Anyone younger is left out of all of it, whatever their bonds: `mayCourt` is asked first, everywhere.
 * - **How fast**: by how much each is drawn to the other (charm the most, how their natures get on, how near in age), whether they see something in each other at all (`taste`, theirs for good) and
 *   how fond they are already (`fonder`: the bond, so the owner's gifts and thanks count), quicker under one roof than only at work together, a little quicker for what they do together up there (`did`: the player can have the two of them at a game), steadier the better their EQ. Only
 *   one of them drawn: it stops at ONE_SIDED, never getting there.
 * - **Steps**: at ease with each other (1), teasing (2), something between them (3), going out (romance's `dating`; with the owner, his companion). Each asks for a bond to go with it; cooled off,
 *   they come back down.
 * - **Three of them**: someone with two others both teasing or closer. The two are cross about it, then vie for them, then don't speak, then it's had out: one's chosen, or neither; or one of the
 *   two, with the EQ for it, bows out before that. The owner in the middle of it: the player's to choose, a day and a half to do it in, else it goes as it would.
 */
import { pairKey } from './affinity'
import { CHARMER, charmOn, drawnTo, type Soul } from './charm'
import { fitOf } from './nature'
import { ADULT } from './nightTogether'
import { ROAD_END, roll, type Tie, type Ties } from './romance'

/** the owner, in the pairs' keys */
export const OWNER = 'owner'
/** how far along two of them are: 0 not on it, 1 at ease with each other, 2 teasing, 3 something between them (then going out: their tie's `s`) */
export type Step = 0 | 1 | 2 | 3
/** what each step asks: so far along it (0..100), and this much of a bond; let go of once either's fallen this far under it */
export const STEP_AT: readonly { h: number; bond: number }[] = [{ h: 0, bond: 0 }, { h: 10, bond: 54 }, { h: 30, bond: 58 }, { h: 68, bond: 66 }]
/** two after the same one: both this far along with them, there's trouble (threeOver) */
export const RIVAL_AT = 38
export const STEP_LET_GO = { h: 10, bond: 8 }
/** and two of the staff, this many days about each other first (their tie's `n`), however well they hit it off */
export const STEP_DAYS = [0, 1, 4, 8] as const
/** all the way along: they may start going out (romance's dayTies) */
export const READY = ROAD_END
/** as far as it gets with only one of them drawn; under this much, one isn't */
export const ONE_SIDED = 55, DRAWN_LEAST = 0.2
/** a day's way along it at the most (both wholly drawn to each other, under one roof), and only at work together; back a day apart, or cool with each other */
const DAY = 10, AT_WORK = 0.42, FADE = 1.5
/** for each thing they did together that day, and at the most of it a day: two of the staff, at something upstairs; the owner, what he did for them besides (a gift, a word of thanks, a cup of tea) */
export const DID_EACH = 1.2, DID_MOST = 3, DID_MOST_HIS = 6
/** turned down in it, nothing more between them for so many days */
export const NO_WAIT = 21

/** one of them, as these rules need them */
export type Heart = Soul & { id: string; lives: boolean; on: boolean }
/** whether there can be anything of the kind between two of them at all: a man and a woman, both of age */
export const mayCourt = (a: Pick<Soul, 'female' | 'years'>, b: Pick<Soul, 'female' | 'years'>) => a.female !== b.female && a.years >= ADULT && b.years >= ADULT
/** what `a` sees in `b`, theirs for good (0.5..1.5): not everyone falls for the prettiest */
export const taste = (a: string, b: string) => 0.5 + roll(`${a}>${b}`, 7, 5)
/** the fonder two of them are already (their bond, 0..100), the more there is in it: as much as there'd be anyway at 50, twice that as fond as can be */
export const fonder = (v: number) => 0.55 + 0.009 * v + 0.03 * Math.max(0, v - 75)
/** how much `a` is taken with `b` (0..1), their bond `v` */
export const takenWith = (a: Heart, b: Heart, v = 50) => (mayCourt(a, b) ? Math.min(1, drawnTo(a, b) * taste(a.id, b.id) * fonder(v)) : 0)
/** the two sides of it (the owner's no colder than theirs: his heart's the player's, who says so by what he does and by his answer) */
const sides = (a: Heart, b: Heart, v: number): [number, number] => { const x = takenWith(a, b, v), y = takenWith(b, a, v); return a.id === OWNER ? [Math.max(x, y), y] : b.id === OWNER ? [x, Math.max(x, y)] : [x, y] }
/** what it comes to between the two of them: the less of the two counts for most */
export const between = (a: Heart, b: Heart, v = 50) => { const [x, y] = sides(a, b, v); return 0.65 * Math.min(x, y) + 0.35 * Math.max(x, y) }
/** whether both feel it: by who they are and how fond they are, or it's been had out and said (their tie's `y`) */
export const mutual = (a: Heart, b: Heart, v = 50, t?: Tie) => !!t?.y || Math.min(...sides(a, b, v)) >= DRAWN_LEAST
/** how smoothly it goes, by the shorter EQ of the two (0..100) */
const eased = (a: Heart, b: Heart) => 0.35 + 0.95 * (Math.min(a.eq, b.eq) / 100)

/** the step they're on, `h` along with a bond `v`, from the one they were on */
export function stepOf(h: number, v: number, was: Step = 0): Step {
  let k: Step = 0
  for (let i = 1; i < STEP_AT.length; i++) {
    const s = STEP_AT[i], held = was >= i
    if (h >= s.h - (held ? STEP_LET_GO.h : 0) && v >= s.bond - (held ? STEP_LET_GO.bond : 0)) k = i as Step
    else break
  }
  return k
}
/** where two whom nothing's been kept of yet (a game from before this) are along it, by how fond they already are of each other */
export const foundAt = (v: number) => (v >= 82 ? 60 : v >= 74 ? 40 : v >= 64 ? 16 : 0)

/** a day along it for two of them: `v` their bond; `apart`: one of them's going out with somebody else; `did`: the things they did together upstairs today */
export function dayAlong(t: Tie, a: Heart, b: Heart, v: number, day: number, { apart = false, did = 0 }: { apart?: boolean; did?: number } = {}): Tie {
  if (!mayCourt(a, b)) return t
  const h = t.h ?? foundAt(v), shared = (a.lives && b.lives) || (a.on && b.on), back = t.no !== undefined && day - t.no < NO_WAIT
  let to = h
  if (apart || back || v < 45 || !shared) to = Math.max(0, h - FADE * (apart || back ? 4 : 1))
  else to = Math.min(mutual(a, b, v, t) ? READY : Math.max(ONE_SIDED, h - FADE), h + DAY * between(a, b, v) * (a.lives && b.lives ? 1 : AT_WORK) * eased(a, b) + Math.min(a.id === OWNER || b.id === OWNER ? DID_MOST_HIS : DID_MOST, DID_EACH * did))
  // (no further ahead of the days they've known each other than the next step)
  const known = a.id === OWNER || b.id === OWNER ? 3 : STEP_DAYS.findLastIndex((n) => t.n >= n)
  if (known < 3) to = Math.min(to, Math.max(h, STEP_AT[known + 1].h))
  const r = Math.min(known, stepOf(to, v, t.r ?? 0)) as Step, out: Tie = { ...t, h: Math.round(to * 10) / 10 }, w = did ? Math.min(6, (t.w ?? 0) + 1) : Math.max(0, (t.w ?? 0) - 0.5)
  if (r) out.r = r
  else delete out.r
  if (w) out.w = w
  else delete out.w
  if (out.by === undefined && r >= 1) out.by = a.id === OWNER ? b.id : b.id === OWNER || takenWith(a, b) >= takenWith(b, a) ? a.id : b.id
  return out
}

/** why it's gone as far as it has between two of them, for the chart's one line: only one of them feeling it; had out and said between them; how winning one is; what they do together up there; how they get on; the one roof; the work */
export type Why = 'alone' | 'said' | 'charm' | 'home' | 'fit' | 'roof' | 'work'
export function whyOf(a: Heart, b: Heart, v = 50, t?: Tie): Why {
  if (!mutual(a, b, v, t)) return 'alone'
  if (t?.y) return 'said'
  if ((t?.w ?? 0) >= 2) return 'home'
  if (Math.max(a.charm, b.charm) >= CHARMER || charmOn(Math.max(a.charm, b.charm)) > 0.5) return 'charm'
  if (a.nature && b.nature && fitOf(a.nature, b.nature) > 0) return 'fit'
  return a.lives && b.lives ? 'roof' : 'work'
}

// ------------------------------------------------------------------------------------------------ three of them
/** `x` in the middle; `a` and `b` both after them; how far it's come: cross about it, vying, not speaking, had out; since which day at this */
export type Three = { x: string; a: string; b: string; k: 0 | 1 | 2 | 3; day: number }
/** how it's ended: one chosen, neither, one bowed out */
export type ThreeEnd = { how: 'chosen' | 'neither' | 'bowed'; x: string; won: string | null; lost: string[] }
export type CourtNews =
  | { k: 'tease' | 'spark' | 'cooled'; a: string; b: string; by: string; why: Why }
  | { k: 'jealous' | 'vying' | 'coldwar' | 'showdown'; x: string; a: string; b: string }
  | { k: 'chosen' | 'neither' | 'bowed'; x: string; a: string; b: string }
const STAGE = ['jealous', 'vying', 'coldwar', 'showdown'] as const

/** the two who'd be at it over someone: both of them teasing with `x` or closer, the furthest along first (going out counts for most); none, null */
export function threeOver(ties: Ties, hearts: ReadonlyMap<string, Heart>): { x: string; a: string; b: string } | null {
  let best: { x: string; a: string; b: string } | null = null, most = 0
  for (const x of hearts.values()) {
    const l: { id: string; h: number }[] = []
    for (const y of hearts.values()) {
      if (y === x || !mayCourt(x, y)) continue
      const t = ties[pairKey(x.id, y.id)]
      if (t && (t.s || ((t.r ?? 0) >= 2 && (t.h ?? 0) >= RIVAL_AT))) l.push({ id: y.id, h: (t.h ?? 0) + (t.s ? 60 : 0) })
    }
    if (l.length < 2) continue
    l.sort((p, q) => q.h - p.h || (p.id < q.id ? -1 : 1))
    const s = l[0].h + l[1].h
    if (s > most) { most = s; best = { x: x.id, a: l[0].id, b: l[1].id } }
  }
  return best
}
/** how much `x` would sooner have `y` */
export const leansTo = (x: Heart, y: Heart, t: Tie | undefined) => (0.25 + takenWith(x, y)) * (0.4 + (t?.h ?? 0) / 100) * (t?.s ? 1.35 : 1)
/** who they'd choose, had out (null: neither): whoever they feel something for, the likelier the more */
export function choiceOf(x: Heart, a: Heart, b: Heart, ties: Ties, day: number): string | null {
  const lean = (y: Heart) => { const t = ties[pairKey(x.id, y.id)]; return t?.s || takenWith(x, y, 70) >= DRAWN_LEAST ? leansTo(x, y, t) : 0 }
  const pa = lean(a), pb = lean(b), r = roll(`${x.id}?${pairKey(a.id, b.id)}`, day, 83)
  // (made to choose by the two of them, one short of EQ may have neither; nor does one who's not much taken with either)
  const none = Math.max(pa, pb) < 0.35 ? 0.5 : 0.08 + 0.25 * Math.max(0, (62 - x.eq) / 40)
  if (r < none || pa + pb <= 0) return null
  return (r - none) / (1 - none) < (pa * pa) / (pa * pa + pb * pb) ? a.id : b.id
}
/** how likely one of the two is to bow out of it on a day: by their EQ, the one less far along the sooner */
export const bowsOut = (y: Heart, behind: boolean) => Math.max(0, (y.eq - 45) / 100) * (behind ? 0.5 : 0.15)
/** a day of it: on to the next step of it, or one of them bows out; had out and answered (`pick` the player's: someone's id, 'none'; undefined not yet), how it ended. The owner one of the
 * two after somebody: the player may have him step back (`pick` 'bow') any day of it */
export function dayThree(t: Three, hearts: ReadonlyMap<string, Heart>, ties: Ties, day: number, pick?: string): { three: Three | null; end: ThreeEnd | null; news: CourtNews[] } {
  const x = hearts.get(t.x), a = hearts.get(t.a), b = hearts.get(t.b)
  // (one of them gone from the shop: over by itself)
  if (!x || !a || !b) return { three: null, end: null, news: [] }
  const key = `${t.x}?${pairKey(t.a, t.b)}`, ids = { x: t.x, a: t.a, b: t.b }
  if (pick === 'bow') {
    const other = t.a === OWNER ? t.b : t.a
    return { three: null, end: { how: 'bowed', x: t.x, won: other, lost: [OWNER] }, news: [{ k: 'bowed', x: t.x, a: other, b: OWNER }] }
  }
  if (t.k === 3) {
    // (the owner's: his to say, till the day after it's asked)
    if (t.x === OWNER && pick === undefined && day - t.day < 2) return { three: t, end: null, news: [] }
    const won = pick === undefined ? choiceOf(x, a, b, ties, day) : pick === 'none' ? null : pick, lost = [t.a, t.b].filter((i) => i !== won)
    return { three: null, end: { how: won ? 'chosen' : 'neither', x: t.x, won, lost }, news: [won ? { k: 'chosen', x: t.x, a: won, b: lost[0] } : { k: 'neither', ...ids }] }
  }
  const ta = ties[pairKey(t.x, t.a)], tb = ties[pairKey(t.x, t.b)]
  for (const [y, behind, other] of [[a, (ta?.h ?? 0) < (tb?.h ?? 0), t.b], [b, (tb?.h ?? 0) <= (ta?.h ?? 0), t.a]] as const) {
    // (the owner one of the two: whether he steps back's the player's to say)
    if (y.id !== OWNER && !ties[pairKey(t.x, y.id)]?.s && roll(`${key}!${y.id}`, day, 87) < bowsOut(y, behind)) {
      return { three: null, end: { how: 'bowed', x: t.x, won: other, lost: [y.id] }, news: [{ k: 'bowed', x: t.x, a: other, b: y.id }] }
    }
  }
  // (a day or two at each)
  if (day - t.day < 1 || (day - t.day < 2 && roll(key, day, 85) < 0.4)) return { three: t, end: null, news: [] }
  const k = (t.k + 1) as 1 | 2 | 3
  return { three: { ...t, k, day }, end: null, news: [{ k: STAGE[k], ...ids }] }
}
/** what its ending does: how far along each pair is, and to the bonds (key: by how much). With the EQ for it, whoever's lost it takes it well */
export const TAKES_WELL = 72
export function afterThree(end: ThreeEnd, ties: Ties, hearts: ReadonlyMap<string, Heart>, day: number): { ties: Ties; bonds: Record<string, number> } {
  const out: Ties = { ...ties }, bonds: Record<string, number> = {}
  for (const id of end.lost) {
    const k = pairKey(end.x, id), well = (hearts.get(id)?.eq ?? 60) >= TAKES_WELL, t: Tie = { ...(out[k] ?? { n: 0 }) }
    // (bowed out of their own accord: no hard feelings; turned down, hurt)
    if (t.s) { delete t.s; delete t.at; delete t.till; t.ex = day }
    t.h = end.how === 'bowed' ? 20 : 8; t.no = day
    delete t.r; delete t.by; delete t.y
    out[k] = t
    bonds[k] = end.how === 'bowed' ? -3 : well ? -6 : -12
    if (end.won) bonds[pairKey(end.won, id)] = end.how === 'bowed' || well ? -2 : -10
  }
  if (end.won) { const k = pairKey(end.x, end.won), t: Tie = { ...(out[k] ?? { n: 0 }) }; t.h = Math.max(t.h ?? 0, end.how === 'chosen' ? READY : Math.min(READY, (t.h ?? 0) + 12)); if (end.how === 'chosen') t.y = 1; out[k] = t; bonds[k] = end.how === 'chosen' ? 8 : 3 }
  return { ties: out, bonds }
}
