import { RUSH, STAFF_TIRED, type StaffWord } from './shopState'
import { BOSS_BODY, bossWorn } from '@/game/staff/bossStamina'

/**
 * How fast a line's said (item 1088, the owner's 「這邊要有對話冒泡的感覺，然後是一個字一個字出來，取決於說話速度。」): the bubble over someone's
 * head fills a character at a time as they say it (ui/kit/Typed), their mouth moving only till it's out, and the line stays up till it's
 * said and there's been a moment to read it. A Chinese or Japanese character is about a syllable (CJK_PER_S a second); letters, spaces and
 * digits go quicker (LATIN_PER_S); a mark isn't said, only a breath after it (PAUSE: a comma short, a full stop longer, each … a beat),
 * with more to come. All of it at the speaker's pace: the owner a little slower than the crew, the worn out slower still, a rush
 * quicker, each customer their own
 */

/** characters a second as they're said: a Chinese or Japanese one (about a syllable), and any other (a letter, a space, a digit) */
export const CJK_PER_S = 7
export const LATIN_PER_S = 16
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f]/
/** the breath after a mark, in ms at pace 1 (the mark itself not said; none after the last character) */
export const PAUSE: Readonly<Record<string, number>> = {
  '，': 170, '、': 150, ',': 140, '；': 200, ';': 180, '：': 160, ':': 150,
  '。': 320, '.': 220, '！': 300, '!': 240, '？': 300, '?': 240,
  '…': 170, '～': 110, '~': 110, '—': 120, '♪': 150,
}
/** the first character a moment after the bubble's popped up (its pop: the CSS's g3-say-in) */
export const START_MS = 140
/** a moment to read the whole line once it's out, before it goes */
export const READ_MS = 1400

/** when each character of `text` comes out (ms from the line's going up), and when it's all said, at `pace` (1: the usual; 0.8: slower) */
export function typeTimes(text: string, pace = 1): { at: number[]; end: number } {
  const chars = Array.from(text), at: number[] = []
  let t = START_MS
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i], mark = PAUSE[c]
    at.push(Math.round(t))
    // (a mark isn't said: only a breath after it, with more to come; anything else a syllable's time, or a letter's)
    if (mark !== undefined) { if (i < chars.length - 1) t += mark / pace }
    else t += 1000 / (CJK.test(c) ? CJK_PER_S : LATIN_PER_S) / pace
  }
  return { at, end: Math.round(t) }
}
/** how long `text` takes to say at `pace` (ms from its going up) */
export const typedMs = (text: string, pace = 1) => typeTimes(text, pace).end
/** how long a line's up: `hold`, as it was asked for, or longer, till it's said and read */
export const holdFor = (text: string, hold: number, pace = 1) => Math.max(hold, typedMs(text, pace) + READ_MS)

/** the owner's pace: a little slower than the crew, his own easy way */
export const OWNER_PACE = 0.85
/** worn out, against their own pace; in a rush (a customer complaining of the wait: RUSH, these 2.5 s) */
export const WORN_PACE = 0.75
export const RUSH_PACE = 1.2
/** how fast one of the crew (or the owner, 'owner') says things just now */
export function crewPace(id: string, now = performance.now()): number {
  const worn = id === 'owner' ? bossWorn(BOSS_BODY.fatigue) : STAFF_TIRED.has(id)
  return (id === 'owner' ? OWNER_PACE : 1) * (worn ? WORN_PACE : 1) * (now - RUSH.at < 2500 ? RUSH_PACE : 1)
}
/** each customer their own pace, 0.85 to 1.15, the same each time they speak (by their number) */
export const guestPace = (id: number) => 0.85 + ((Math.imul(id | 0, 2654435761) >>> 0) % 1000) / 1000 * 0.3

/** a word of the crew's (or the owner's) to put up over their head (STAFF_TALK's entry): said from `now` at their pace, all out at `out`,
 * up for `hold` ms or till it's said and read */
export function crewWord(key: number, id: string, text: string, hold: number, now = performance.now()): StaffWord {
  const pace = crewPace(id, now), out = now + typedMs(text, pace)
  return { key, id, text, at: now, pace, out, until: Math.max(now + hold, out + READ_MS) }
}
