// (item 1701, the owner's 「員工進門，彼此的互動及打招呼要有，必較有活人感。」) One of the staff come in for the day, or setting off home: those
// of their colleagues already in and near enough to see them greet them, each as they stand with them. Free, a look and a nod (good
// friends a wave and a smile, a couple a shy wave); busy (walking, at their work), only a glance or a hand raised, nothing said; at odds, a
// stiff nod or a look away, nothing said. One of them, the nearest free and not at odds, says hello for the time of day (or, as one goes
// home, 「辛苦了」), good friends a word more, a couple something sweet; one going home with a close friend free beside them gets a pat on the
// shoulder. Nobody stops or goes out of their way: it's all looks, a hand and the head (StaffFigure), a line over their head.
// With the owner (shops/grill/staff/closedTalk's own hello and goodbye): one told off by him just now (game/staff/scold's stung) is
// reserved, as those cool with him are (coolWithOwner).
import { keep } from '@/game/system/hotKeep'
import { greetOf, type Tie } from './romance'
import type { DayPart, Say } from '@/data/doorGreetLines'

export type { DayPart, Say }

/** the time of day it is, by the clock's minutes (of the day; past midnight more than a day's): for the hello */
export function dayPart(min: number): DayPart {
  const h = (((min / 60) % 24) + 24) % 24
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'afternoon' : h >= 17 && h < 23 ? 'evening' : 'late'
}

/** one of those in, as the one at the door sees them: how far (m, the world's), whether they're at something, what's between them */
export type Mate = { id: string; d: number; busy: boolean; tie?: Tie; bond?: number }
/** what one does: a look and a nod; a nod and a little wave; a hand raised only (busy); a glance only; a look away (at odds); a pat on the
 * shoulder */
export type Act = 'nod' | 'wave' | 'hand' | 'look' | 'away' | 'pat'
/** one of it: who, to whom, what, ms after the moment (or after the one going home's 「先走了」's out), the face for it */
export type DoorAct = { who: string; to: string; act: Act; at: number; say?: Say; mood?: 'happy' | 'shy' | 'mad' }

/** as near as this (m) they're seen coming in or going; at most this many greet them (the nearest) */
export const DOOR_NEAR = 7
export const DOOR_MOST = 3
/** a pat on the shoulder: as near as this (m), as close a bond as this */
export const PAT_NEAR = 1.2
export const PAT_BOND = 85
/** each of them this long after the one before (ms), the first after FIRST_AT; the word more after the first line */
export const FIRST_AT = 350
export const NEXT_AT = 260
export const MORE_AT = 2200

/**
 * How those near see one of them in or off (`dir`): `me` the one at the door, `mates` those in (any order), `roll` (0..1) for the stiff
 * nod or the look away of those at odds; `ownerBy`, whether the owner's there (going home, the one going says 「先走了」 to him: then
 * not again). `rest` (item 1975): off for their break, or in again from it: told so, no goodbye for the night and no hello, one word of it. Nothing if there's nobody near.
 */
export function doorGreets(dir: 'in' | 'out', me: string, mates: readonly Mate[], roll: number, ownerBy = true, rest = false): DoorAct[] {
  const near = mates.filter((m) => m.id !== me && m.d <= DOOR_NEAR).sort((a, b) => a.d - b.d).slice(0, DOOR_MOST)
  if (!near.length) return []
  const out: DoorAct[] = []
  // (the one going home, the owner not by: 「先走了」 to those in, a nod; the rest after it's said)
  if (dir === 'out' && !ownerBy) out.push({ who: me, to: near[0].id, act: 'nod', at: 0, say: rest ? 'offEat' : 'leave' })
  let talker: { id: string; how: string } | null = null
  const cold = new Set<string>()
  near.forEach((m, k) => {
    const how = greetOf(m.tie, m.bond) ?? 'plain'
    const at = FIRST_AT + k * NEXT_AT
    if (how === 'snub') { cold.add(m.id); out.push(roll < 0.5 ? { who: m.id, to: me, act: 'nod', at } : { who: m.id, to: me, act: 'away', at, mood: 'mad' }); return }
    if (m.busy) { out.push({ who: m.id, to: me, act: how === 'plain' ? 'look' : 'hand', at }); return }
    const pat = dir === 'out' && !rest && how !== 'plain' && how !== 'shy' && m.d <= PAT_NEAR && (m.bond ?? 0) >= PAT_BOND
    const act: Act = pat ? 'pat' : how === 'plain' ? 'nod' : 'wave'
    const say: Say | undefined = talker ? undefined : dir === 'in' ? (rest ? 'backEat' : 'hi') : rest ? 'byeEat' : 'bye'
    if (!talker) talker = { id: m.id, how }
    out.push({ who: m.id, to: me, act, at, say, mood: how === 'sweet' || how === 'shy' ? 'shy' : how === 'warm' || how === 'tease' ? 'happy' : undefined })
  })
  // (the one who said it, good friends or a couple: a word more, a while after)
  const t = talker as { id: string; how: string } | null
  if (t && t.how !== 'plain' && !rest) {
    const first = out.find((a) => a.who === t.id)!
    out.push({ who: t.id, to: me, act: 'look', at: first.at + MORE_AT, say: dir === 'in' ? (t.how === 'sweet' ? 'hiSweet' : 'hiMore') : t.how === 'sweet' ? 'byeSweet' : 'byeMore', mood: first.mood })
  }
  // (coming in, those greeting them seen: a nod back to the first of them, a wave if they're friends; nothing back to those at odds)
  if (dir === 'in') {
    const back = out.find((a) => a.who !== me && !cold.has(a.who) && a.act !== 'look')
    if (back) out.push({ who: me, to: back.who, act: back.act === 'wave' || back.act === 'hand' ? 'wave' : 'nod', at: back.at + 300, mood: back.mood })
  }
  return out.sort((a, b) => a.at - b.at)
}

/** each two greeted at the door just now (game/staff/affinity's pairKey → performance.now()'s): not greeted again as they pass a moment
 * after (shops/grill/staff/CrewGreet's, as near as GREET_NEAR, once in GREET_GAP) */
/** (item 2002) which two of them have met today (`pairKey`), of the business day `day`: greeted at the door, or as they first came by each other at work (staff/CrewGreet) */
export const MET_TODAY = keep(import.meta.hot, 'MET_TODAY', { day: -1, pairs: new Set<string>() })
export const metOn = (day: number) => { if (MET_TODAY.day !== day) { MET_TODAY.day = day; MET_TODAY.pairs.clear() } return MET_TODAY.pairs }
export const DOOR_GREETED = keep(import.meta.hot, 'DOOR_GREETED', new Map<string, number>())

/** reserved with the owner, coming in and going: cool with him (as closedTalk has it, `bond` at most `cool`), or told off by him just now */
export const coolWithOwner = (bond: number, cool: number, sore: boolean) => sore || bond <= cool
