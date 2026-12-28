/**
 * (item 1684, the owner's, 2026-12-19: 「需要補強關係系統，只要男女同住一屋簷下，好感動就容易上升或是成為男女朋友，在二樓私底下的聊天內容也得
 * 顯示，關係好後再一樓工作時的互動也會有變化。」) What living under one roof does between two of the staff, and what comes of it. Pure rules:
 * App keeps the pairs' bonds (game/affinity's) and their ties here (each pair's, in the books), the office's relations chart shows them, the
 * room upstairs has them talk, the shop floor has them nod to each other (or not).
 *
 * - **Under one roof**: every two who live upstairs are closer for each night there (on today or not): a man and a woman by ROOF_DELTA.mixed
 *   (they notice each other), two men or two women by ROOF_DELTA.same (good friends, no more).
 * - **Going out**: a man and a woman, both of age, neither the owner's companion nor going out with anyone else, as close as DATE_AT and
 *   having shared DATE_AFTER days (worked the same one, or slept under the same roof), may start going out: each day they share, a chance,
 *   far likelier living upstairs together than only working side by side. Turned to each other, they're a little closer every day.
 * - **Falling out**: a couple has a spat now and then (likelier on a day one of them went home worn out): a day or two of it, cooler each
 *   day; then they make it up, or, fallen under BREAK_UNDER, it's over (a blow to how they feel, and EX_WAIT days before either looks that
 *   way again).
 * - **The road there** (item 1960): game/staff/courtship's, a step at a time; with how far they are along it known, they start going out only at the end of it (`h` ROAD_END),
 *   and soon then (DATE_ROAD). A game from before it, or a pair with nothing of it known: by chance, as above.
 * - **At work**: a couple on the same day work a little quicker (TIE_PACE.dating), a little slower while they're at odds (TIE_PACE.spat).
 */
import { actAt, stillActing, type Acting, type Motion } from './acting'
import { CREW_MOTIONS } from './crewMotions'
import { ADULT } from './nightTogether'
import { BOND_START, levelOf, pairKey, pairNow, type Like } from './affinity'

/** what's between two of them (beyond their bond): `n` the days they've shared (worked the same one, or slept under the same roof); `s`
 * going out, or at odds (a spat, going out still); `at` the business day they started going out; `till` the day a spat's over; `ex` the
 * day they broke up */
export type Tie = {
  n: number; s?: 'dating' | 'spat'; at?: number; till?: number; ex?: number
  /** (item 1960) how far along the road to it they are (game/staff/courtship): 0..100 of it, the step it's come to, who fell first, the day it was last turned down, how many
   * of the last days they'd something of their own together upstairs */
  h?: number; r?: 1 | 2 | 3; by?: string; no?: number; w?: number
  /** (item 1960) had out with a third and said: it's the two of them (whatever they'd have felt left to itself) */
  y?: 1
  /** (item 1960) how sore two under one roof are with each other (game/staff/friction): how much, the day and what of their last words, since when one of them's been looking for
   * a room elsewhere, the day the owner last sat them down */
  q?: number; row?: number; over?: RowOver; omen?: number; talked?: number
  /** the day they last made it up (sorry said, or the owner's talk with them gone well) */
  made?: number
}
/** (item 1960) what two under one roof have words over */
export type RowOver = 'dishes' | 'light' | 'snore' | 'bath' | 'tv' | 'snack'
export type Ties = Record<string, Tie>

/** a night under the same roof, every two of those living upstairs: a man and a woman, two of the same */
export const ROOF_DELTA = { mixed: 3, same: 1 } as const
/** (item 1969) and how far past where two like them settle (game/staff/nature's pairLevel) that brings them: a man and a woman further, close enough to fall for each
 * other though they're only good company at work. Two who don't get on have no more of each other than they must: under one roof they wear on each other instead */
export const ROOF_OVER = { mixed: 16, same: 6 } as const
export const ROOF_CLASH = -1
/** what a night upstairs does to two of them, what's between them `v` */
export function roofDelta(a: Pick<Mate, 'female'> & Like, b: Pick<Mate, 'female'> & Like, v: number): number {
  const how = mixed(a, b) ? 'mixed' : 'same', level = levelOf(a, b)
  if (level < BOND_START - 2) return v > level ? ROOF_CLASH : 0
  return Math.max(0, Math.min(ROOF_DELTA[how], level + ROOF_OVER[how] - v))
}
/** how close, and after how many days shared, a man and a woman may start going out; the chance of it a day shared, living upstairs
 * together or only working the same day */
export const DATE_AT = 80
export const DATE_AFTER = 7
export const DATE_CHANCE = { roof: 0.3, work: 0.08 } as const
/** (item 1960) all the way along the road to it (game/staff/courtship): then it's this likely a day */
export const ROAD_END = 100
export const DATE_ROAD = 0.5
/** a day going out, and a day at odds */
export const DATING_DAY = 1
export const SPAT_DAY = -3
/** the chance of a spat a day shared, and on a day one of them went home worn out; how long one lasts (days, one or the other) */
export const SPAT_CHANCE = 0.07
export const SPAT_WORN = 0.2
export const SPAT_DAYS = [1, 2] as const
/** (item 1960, the owner's 「這跟EQ也有關係，EQ會影響關係線譜」) by the shorter EQ of the two: how much oftener they've one, or the seldomer; and how likely one of them's the end of it, never with the EQ to
 * get over it (theirs not known: as it was before this) */
export const spatBy = (eq: number | undefined) => (eq === undefined ? 1 : Math.max(0.4, Math.min(1.8, 1 + (60 - eq) / 40)))
export const endsBy = (eq: number | undefined) => (eq === undefined ? 0 : Math.max(0, Math.min(0.35, (66 - eq) / 80)))
const shorterEq = (a: Like, b: Like) => (a.nerve === undefined || b.nerve === undefined ? undefined : Math.min(a.nerve, b.nerve))
/** under this, going out or at the end of a spat, it's over: this much of a blow, and so many days before either looks that way again */
export const BREAK_UNDER = 55
export const BREAK_DELTA = -15
export const EX_WAIT = 14
/** as close as this, two of them are good friends (a nod and a smile at work), going out or not */
export const CLOSE_AT = 80
/** what a couple on the same day does to each one's pace */
export const TIE_PACE = { dating: 1.03, spat: 0.97 } as const

/** one of the staff as these rules need them: on today, living upstairs, gone home worn out, the owner's companion; (item 1969) what they're like */
export type Mate = { id: string; female: boolean; years: number; lives?: boolean; companion?: boolean; on: boolean; worn?: boolean } & Like
/** what happened between two of them today, for the day's log: started going out, a spat, made it up, broke up */
export type TieNews = { k: 'date' | 'spat' | 'makeup' | 'break'; a: string; b: string; bond: number }

const clamp = (v: number) => Math.max(0, Math.min(100, v))
/** a number 0..1 for a pair on a day, the same every time (the day ending again on a reload decides as it did) */
export function roll(key: string, day: number, salt = 0) {
  let h = 2166136261 ^ (day * 374761393 + salt * 668265263)
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** a man and a woman */
export const mixed = (a: Pick<Mate, 'female'>, b: Pick<Mate, 'female'>) => a.female !== b.female
/** whether two may start going out at all (not today's chance): a man and a woman, both of age, neither his companion */
export const mayDate = (a: Mate, b: Mate) => mixed(a, b) && a.years >= ADULT && b.years >= ADULT && !a.companion && !b.companion
/** the one `id` is going out with (at odds or not), and how it stands; none, null */
export function partnerOf(id: string, ties: Ties | undefined): { other: string; s: 'dating' | 'spat' } | null {
  if (!ties) return null
  for (const [k, t] of Object.entries(ties)) {
    if (!t.s) continue
    const [a, b] = k.split('|')
    if (a === id) return { other: b, s: t.s }
    if (b === id) return { other: a, s: t.s }
  }
  return null
}

/**
 * The pairs' bonds and ties after a day (game/affinity's dayPairs has done the day's work together): `staff` all those hired, `day` the
 * business day just ended. Those living upstairs closer for the night under one roof; couples closer, or at odds; some start going out,
 * some make up, some break up (`news`). Ties of those no longer hired let go
 */
export function dayTies(pairs: Record<string, number>, ties: Ties | undefined, staff: readonly Mate[], day: number) {
  const bonds = { ...pairs }, out: Ties = {}, news: TieNews[] = []
  const ids = new Set(staff.map((m) => m.id))
  for (const [k, t] of Object.entries(ties ?? {})) {
    const [a, b] = k.split('|')
    if (ids.has(a) && ids.has(b)) out[k] = { ...t }
  }
  /** those going out with someone already (one at a time) */
  const taken = new Set<string>()
  for (const [k, t] of Object.entries(out)) if (t.s) for (const id of k.split('|')) taken.add(id)
  for (let i = 0; i < staff.length; i++) for (let j = i + 1; j < staff.length; j++) {
    const a = staff[i], b = staff[j], k = pairKey(a.id, b.id)
    const roof = !!a.lives && !!b.lives, shared = roof || (a.on && b.on)
    const t: Tie = out[k] ?? { n: 0 }
    let v = pairNow(bonds, a.id, b.id, a.nature, b.nature)
    if (roof) v += roofDelta(a, b, v)
    if (shared) t.n += 1
    if (t.s === 'dating') {
      v += DATING_DAY
      if (!mayDate(a, b) || v < BREAK_UNDER) {
        // (fallen out of it, or one of them his companion now: over)
        v += BREAK_DELTA
        Object.assign(t, { s: undefined, at: undefined, till: undefined, ex: day })
        news.push({ k: 'break', a: a.id, b: b.id, bond: clamp(v) })
      } else if (shared && roll(k, day, 1) < (a.worn || b.worn ? SPAT_WORN : SPAT_CHANCE) * spatBy(shorterEq(a, b))) {
        t.s = 'spat'
        t.till = day + SPAT_DAYS[roll(k, day, 2) < 0.5 ? 0 : 1]
        news.push({ k: 'spat', a: a.id, b: b.id, bond: clamp(v) })
      }
    } else if (t.s === 'spat') {
      v += SPAT_DAY
      if (day >= (t.till ?? day)) {
        if (v < BREAK_UNDER || !mayDate(a, b) || roll(k, day, 4) < endsBy(shorterEq(a, b))) {
          v += BREAK_DELTA
          Object.assign(t, { s: undefined, at: undefined, till: undefined, ex: day })
          news.push({ k: 'break', a: a.id, b: b.id, bond: clamp(v) })
        } else {
          t.s = 'dating'
          t.till = undefined
          news.push({ k: 'makeup', a: a.id, b: b.id, bond: clamp(v) })
        }
      }
    } else if (shared && mayDate(a, b) && !taken.has(a.id) && !taken.has(b.id) && v >= DATE_AT && t.n >= DATE_AFTER
      && (t.ex === undefined || day - t.ex >= EX_WAIT) && (t.h === undefined || (t.r === 3 && t.h >= ROAD_END))
      && roll(k, day, 3) < (t.h !== undefined ? DATE_ROAD : roof ? DATE_CHANCE.roof : DATE_CHANCE.work)) {
      t.s = 'dating'
      t.at = day
      taken.add(a.id).add(b.id)
      news.push({ k: 'date', a: a.id, b: b.id, bond: clamp(v) })
    }
    // (the tidy keys left off: none undefined in the books)
    for (const f of ['s', 'at', 'till', 'ex'] as const) if (t[f] === undefined) delete t[f]
    bonds[k] = clamp(v)
    out[k] = t
  }
  return { pairs: bonds, ties: out, news }
}

/** what going out does to someone's pace: with the one they're going out with on today too, a little quicker; at odds, a little slower */
export function tiePace(id: string, ties: Ties | undefined, onToday: (id: string) => boolean) {
  const p = partnerOf(id, ties)
  if (!p || !onToday(id) || !onToday(p.other)) return 1
  return p.s === 'dating' ? TIE_PACE.dating : TIE_PACE.spat
}

/** how two of them greet each other at work (shops/grill/staff/crewGreet): a couple, sweetly; good friends, warmly; at odds, one looks
 * away; anyone else, as they always have (nothing). (Item 1960: by how far along the road they are: something between them, a look and both of them shy; teasing, a grin; and those sore
 * with each other over the room upstairs look away too) */
export type Greet = 'sweet' | 'shy' | 'tease' | 'warm' | 'snub'
/** (item 1960) sore enough with each other that it shows: they've words when they're both about, or don't speak (game/staff/friction) */
export const SHOWS_AT = 0.5
export function greetOf(tie: Tie | undefined, bond: number | undefined): Greet | null {
  if (tie?.s === 'spat' || (tie?.q ?? 0) >= SHOWS_AT) return 'snub'
  if (tie?.s === 'dating') return 'sweet'
  if (tie?.r === 3) return 'shy'
  if (tie?.r === 2) return 'tease'
  const v = bond ?? BOND_START
  return v >= CLOSE_AT ? 'warm' : v < SNUB_UNDER ? 'snub' : null
}
/** (item 1969) as cool as this with each other (two whose natures clash, a week or two on: game/staff/nature), they look the other way too */
export const SNUB_UNDER = 25
/** as near as this (m, their middles) two of them greet each other; once in so long (s) a pair */
export const GREET_NEAR = 1.5
export const GREET_GAP = 40
/** a nod's length and depth (s, radians), the look (s), a little wave's (s) */
export const NOD_S = 0.6
export const NOD_DIP = 0.14
export const LOOK_S = 1.6
export const WAVE_S = 0.9
/** a nod's dip `t` seconds in (0 before and after): down and back up, eased */
export const nodDip = (t: number) => (t <= 0 || t >= NOD_S ? 0 : Math.sin((t / NOD_S) * Math.PI) ** 2 * NOD_DIP)
const WAVING = stillActing()
/** a little wave `t` seconds in: how far their hand is from where it hangs (up quick, a couple of flicks, down), out to its side, up and forward, and its wrist, as the motion `m` has it
 * (item 2026: the staff's table's own `wave`, or as it's been changed in the motion editor; its numbers were here). One of these, its numbers changed in place */
export const waveOf = (t: number, m: Motion = CREW_MOTIONS.wave): Acting => actAt(m, t <= 0 || t >= WAVE_S ? 0 : t / WAVE_S, WAVING)
