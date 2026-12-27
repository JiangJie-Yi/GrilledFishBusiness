/**
 * (item 1960) A day of all that goes on between them, as it ends: the road to going out a day further along or back (game/staff/courtship), those going out, at odds, made up, broken up
 * (game/staff/romance), three of them in it at once, and those under one roof who don't get on (game/staff/friction). One pure step, the owner's pairs in it with the rest: App takes it as each
 * business day ends (app/domains/hearts), and the tests run a month of it.
 */
import { WORN_AT, pairKey, pairNow } from './affinity'
import { OWNER_SOUL, charmOf } from './charm'
import { OWNER, READY, STEP_AT, afterThree, dayAlong, dayThree, mayCourt, threeOver, whyOf, type CourtNews, type Heart, type Three } from './courtship'
import { PEACEMAKER, daySore, leavesToo, whoGoes, type Sore, type SoreNews } from './friction'
import { clashOdds, fitOf, natureOf, type Natured } from './nature'
import { nerveOf } from './nerve'
import { dayTies, roll, type Mate, type RowOver, type Tie, type TieNews, type Ties } from './romance'

/** one of the staff, as a day of it needs them (`bond`: with the owner) */
export type HeartMate = Mate & { charm: number; bond: number }
export type HeartIn = {
  day: number
  /** those still taken on */
  crew: readonly HeartMate[]
  /** after the day's work together (game/staff/affinity's dayPairs) */
  pairs: Record<string, number>
  ties: Ties; three: Three | null
  /** what two of them did together upstairs today, and what the owner did for each (the pair's key: how many things); who he was up there with for the night (game/staff/nightTogether) */
  did?: Readonly<Record<string, number>>; night?: string | null
}
export type HeartNews =
  | TieNews | CourtNews
  | { k: Exclude<SoreNews['k'], 'goes'>; a: string; b: string; over: RowOver; by: string | null }
  | { k: 'moves'; a: string; b: string; over: RowOver; quits: boolean }
export type HeartOut = {
  pairs: Record<string, number>; ties: Ties; three: Three | null
  /** what each one's bond with the owner's moved by */
  bonds: Record<string, number>
  news: HeartNews[]
  /** out of the room upstairs over it (after words with `from`), and out of the shop too */
  goes: { id: string; from: string; over: RowOver; quits: boolean } | null
  /** his companion no longer: he's chosen another, or neither */
  parts: string | null
}
/** how often one going out with somebody keeps the others at a distance (a day) */
const FAITHFUL = 0.85
/** how likely three of them come to it, a day that two are after the same one */
const THREE_ODDS = 0.6
/** a little fonder for each thing done together upstairs, and at the most of it a day */
export const DID_BOND = 0.7, DID_BOND_MOST = 2

const clamp = (v: number) => Math.max(0, Math.min(100, v))
/** the owner's own */
export const OWNER_HEART: Readonly<Heart> = { ...OWNER_SOUL, id: OWNER, lives: true, on: true }
export const heartOf = (m: HeartMate): Heart => ({ id: m.id, female: m.female, years: m.years, charm: m.charm, eq: m.nerve ?? 60, nature: m.nature, lives: !!m.lives, on: m.on })
/** the ties with his companion as the one he's going out with (only while they're looked at together: theirs is kept on her rota) */
function withCompanion(ties: Ties, companion: string | null): Ties {
  if (!companion) return ties
  const k = pairKey(OWNER, companion), t: Tie = { ...(ties[k] ?? { n: 0 }), s: 'dating' }
  return { ...ties, [k]: t }
}

export function dayOfHearts(i: HeartIn): HeartOut {
  const { day, crew } = i, news: HeartNews[] = [], bonds: Record<string, number> = {}, by = new Map(crew.map((m) => [m.id, m])), companion = crew.find((m) => m.companion)?.id ?? null
  const hearts = new Map<string, Heart>(crew.map((m) => [m.id, heartOf(m)]))
  hearts.set(OWNER, { ...OWNER_HEART })
  let pairs = { ...i.pairs }, ties: Ties = {}
  for (const [k, t] of Object.entries(i.ties)) if (k.split('|').every((id) => hearts.has(id))) ties[k] = { ...t }
  const bondNow = (a: string, b: string) => (a === OWNER ? by.get(b)!.bond : b === OWNER ? by.get(a)!.bond : pairNow(pairs, a, b, by.get(a)!.nature, by.get(b)!.nature))
  const moved = (a: string, b: string, v: number) => {
    if (a === OWNER || b === OWNER) { const id = a === OWNER ? b : a; bonds[id] = (bonds[id] ?? 0) + v } else pairs[pairKey(a, b)] = clamp(bondNow(a, b) + v)
  }
  // ---- what they did together today
  // (the owner's bonds have had theirs as it was done)
  for (const [k, n] of Object.entries(i.did ?? {})) { const [a, b] = k.split('|'); if (by.has(a) && by.has(b) && n > 0) moved(a, b, Math.min(DID_BOND_MOST, DID_BOND * n)) }
  // ---- along the road, or back
  const taken = new Set<string>(companion ? [companion, OWNER] : [])
  for (const [k, t] of Object.entries(ties)) if (t.s) for (const id of k.split('|')) taken.add(id)
  const all = [...hearts.values()]
  for (let p = 0; p < all.length; p++) for (let q = p + 1; q < all.length; q++) {
    const a = all[p], b = all[q]
    if (!mayCourt(a, b)) continue
    const k = pairKey(a.id, b.id), t: Tie = ties[k] ?? { n: 0 }, was = t.r ?? 0
    // (going out: all the way along it, and stays so)
    if (t.s || (companion && k === pairKey(OWNER, companion))) { ties[k] = { ...t, h: READY, r: 3 }; continue }
    const v = bondNow(a.id, b.id), apart = (taken.has(a.id) || taken.has(b.id)) && roll(k, day, 91) < FAITHFUL
    // (a night together upstairs: something between them there is)
    const from: Tie = i.night && k === pairKey(OWNER, i.night) ? { ...t, h: Math.max(t.h ?? 0, STEP_AT[3].h) } : t
    const to = (ties[k] = dayAlong(from, a, b, v, day, { apart, did: i.did?.[k] ?? 0 })), r = to.r ?? 0
    if (r >= 2 && r > was) news.push({ k: r === 2 ? 'tease' : 'spark', a: a.id, b: b.id, by: to.by ?? a.id, why: whyOf(a, b, v, to) })
    else if (was >= 2 && r < 2) { news.push({ k: 'cooled', a: a.id, b: b.id, by: to.by ?? a.id, why: whyOf(a, b, v, to) }); delete to.by }
  }
  // ---- going out, at odds, made up, over (the owner's own aside: his companion's on her rota)
  const his = Object.fromEntries(Object.entries(ties).filter(([k]) => k.split('|').includes(OWNER)))
  const d = dayTies(pairs, ties, crew, day)
  pairs = d.pairs; ties = { ...d.ties, ...his }
  news.push(...d.news)
  for (const n of d.news) if (n.k === 'break') { const k = pairKey(n.a, n.b), t = { ...ties[k], h: 15, no: day }; delete t.r; delete t.by; delete t.y; ties[k] = t }
  // ---- three of them
  let three = i.three, parts: string | null = null
  const seen = withCompanion(ties, companion)
  if (three) {
    const s = dayThree(three, hearts, seen, day)
    three = s.three
    news.push(...s.news)
    if (s.end) {
      const e = afterThree(s.end, seen, hearts, day)
      ties = plain(e.ties, companion)
      for (const [k, v] of Object.entries(e.bonds)) { const [a, b] = k.split('|'); moved(a, b, v) }
      if (companion && s.end.x === OWNER && s.end.lost.includes(companion)) parts = companion
    }
  } else {
    const o = threeOver(seen, hearts)
    if (o && roll(`${o.x}?${pairKey(o.a, o.b)}`, day, 81) < THREE_ODDS) { three = { ...o, k: 0, day }; news.push({ k: 'jealous', ...o }) }
  }
  // ---- two under one roof who don't get on
  let goes: HeartOut['goes'] = null
  const up = crew.filter((m) => m.lives)
  for (let p = 0; p < up.length; p++) for (let q = p + 1; q < up.length; q++) {
    const a = up[p], b = up[q]
    if (goes || !a.nature || !b.nature) continue
    const k = pairKey(a.id, b.id), eqA = a.nerve ?? 60, eqB = b.nerve ?? 60, third = up.find((m) => m !== a && m !== b && (m.nerve ?? 0) >= PEACEMAKER)
    const s = daySore(ties[k] ?? {}, { key: k, odds: clashOdds(a.nature, b.nature, eqA, eqB, bondNow(a.id, b.id)), fit: fitOf(a.nature, b.nature), eq: Math.min(eqA, eqB), peacemaker: third?.id ?? null }, day)
    ties[k] = withSore(ties[k], s.sore)
    if (s.bond) moved(a.id, b.id, s.bond)
    if (!s.news) continue
    if (s.news.k !== 'goes') { news.push({ k: s.news.k, a: a.id, b: b.id, over: s.news.over, by: s.news.by }); continue }
    const who = whoGoes({ id: a.id, bond: a.bond, eq: eqA }, { id: b.id, bond: b.bond, eq: eqB }), other = who.id === a.id ? b : a, quits = leavesToo(who.bond)
    goes = { id: who.id, from: other.id, over: s.news.over, quits }
    news.push({ k: 'moves', a: who.id, b: other.id, over: s.news.over, quits })
    // (out of each other's way, it's soon behind them)
    ties[k] = withSore(ties[k], {})
  }
  return { pairs, ties, three, bonds, news, goes, parts }
}
/** a tie with what's kept of the soreness in it put for what was */
export function withSore(t: Tie | undefined, s: Sore): Tie {
  const out: Tie = { ...(t ?? { n: 0 }) }
  for (const f of ['q', 'row', 'over', 'omen', 'talked', 'made'] as const) { delete out[f]; if (s[f] !== undefined) Object.assign(out, { [f]: s[f] }) }
  return out
}
/** the same with his companion's tie as it's kept (not as going out) */
function plain(ties: Ties, companion: string | null): Ties {
  if (!companion) return ties
  const k = pairKey(OWNER, companion), t = { ...ties[k] }
  if (t.s) delete t.s
  return { ...ties, [k]: t }
}

/** the owner in the middle of it, asked to say (the player's: someone's id, or 'none'): how it ends, there and then */
export function ownerChooses(i: { day: number; crew: readonly HeartMate[]; pairs: Record<string, number>; ties: Ties; three: Three }, pick: string): Omit<HeartOut, 'goes'> {
  const hearts = new Map<string, Heart>(i.crew.map((m) => [m.id, heartOf(m)])), companion = i.crew.find((m) => m.companion)?.id ?? null
  hearts.set(OWNER, { ...OWNER_HEART })
  const seen = withCompanion(i.ties, companion), s = dayThree({ ...i.three, k: 3 }, hearts, seen, i.day, pick), pairs = { ...i.pairs }, bonds: Record<string, number> = {}
  if (!s.end) return { pairs, ties: i.ties, three: s.three, bonds, news: s.news, parts: null }
  const e = afterThree(s.end, seen, hearts, i.day), by = new Map(i.crew.map((m) => [m.id, m]))
  for (const [k, v] of Object.entries(e.bonds)) {
    const [a, b] = k.split('|')
    if (a === OWNER || b === OWNER) { const id = a === OWNER ? b : a; bonds[id] = (bonds[id] ?? 0) + v } else pairs[k] = clamp(pairNow(pairs, a, b, by.get(a)?.nature, by.get(b)?.nature) + v)
  }
  return { pairs, ties: plain(e.ties, companion), three: null, bonds, news: s.news, parts: companion && s.end.lost.includes(companion) ? companion : null }
}

/** what of it the day's log has: the turning points (the middle of three's quarrel is for the room and the chart to show) */
export const TURNS: ReadonlySet<HeartNews['k']> = new Set<HeartNews['k']>(['tease', 'spark', 'cooled', 'date', 'spat', 'makeup', 'break', 'jealous', 'showdown', 'chosen', 'neither', 'bowed', 'row', 'eased', 'omen', 'madeup', 'moves'])

/** one of the staff as a day of it needs them, by who they are and how their rota has them; `bond` with the owner, `on` whether they worked it */
export const mateOf = (w: Natured & { id: string }, r: { lives?: boolean; companion?: boolean; fatigue?: number }, bond: number, on: boolean): HeartMate => ({
  id: w.id, female: w.look.female, years: w.years, lives: !!r.lives, companion: !!r.companion, on, worn: (r.fatigue ?? 0) >= WORN_AT, nature: natureOf(w), nerve: nerveOf(w), charm: charmOf(w), bond })
/** what the owner did for one of them that day, as their bond's log has it: each a step along the road with him (the day's own ups and downs, and what's done for everyone at once, aside) */
const HIS: ReadonlySet<string> = new Set(['praise', 'gift', 'thanks', 'beer', 'shogi', 'radio', 'tea', 'latebite', 'hometown', 'home'])
export const didForHer = (log: readonly { d: number; k: string; v: number }[] | undefined, day: number) => (log ?? []).filter((n) => n.d === day && n.v > 0 && HIS.has(n.k)).length
/** whether it's come far enough with the owner for her to ask to stay by him (game/staff/companion's asksToStay, item 696, is the rest of it) */
export const readyWith = (ties: Ties, id: string) => { const t = ties[pairKey(OWNER, id)]; return t?.r === 3 && (t.h ?? 0) >= READY }
