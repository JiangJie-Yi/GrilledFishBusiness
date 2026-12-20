/**
 * (item 1684) A word between two who live upstairs, in private: sat in the room upstairs at night, both awake, now and then one says
 * something and the other answers. What about: how it stands between them (going out, at odds, sweet on each other, good friends, so-so,
 * cool), else what the day held (one of them worn out, praised, a busy night, rain). Pure rules; the lines are data/dormTalk's, App's
 * app/domains/dormTalk says them (over their heads in the room and in the day's log, under 二樓).
 */
import { BOND_START } from './affinity'
import { CLOSE_AT, roll, type Tie } from './romance'

import type { DormTopic } from '@/data/dormTalk'
export type { DormTopic }
/** what of the day they might talk of (each of them: worn out, praised today; the shop busy tonight; raining) */
export type DayFacts = { worn?: boolean; praised?: boolean; busy?: boolean; rain?: boolean }

/** sweet on each other: a man and a woman this close, not going out (yet) */
export const CRUSH_AT = 68
/** under this, cool with each other */
export const COLD_UNDER = 35
/** going out since this many days, still new */
export const NEW_DAYS = 2
/** how long between one word and the next (s, real), a pair; how many words a pair have a night at most; how soon after the first's said
 * (out) the other answers (s) */
export const CHAT_GAP: readonly [number, number] = [35, 70]
export const CHAT_MOST = 4
export const REPLY_AFTER = 0.8
/** sat there awake this long (s), both, before the first word */
export const SETTLED_S = 6

/**
 * What two of them talk of (the `k`th word tonight, `day` the business day): how it stands between them first, a spat or new love above
 * all; else, now and then, what the day held; else by how close they are
 */
export function dormTopic(tie: Tie | undefined, bond: number | undefined, mixedPair: boolean, day: number, facts: DayFacts, k = 0, key = ''): DormTopic {
  const v = bond ?? BOND_START
  if (tie?.s === 'spat') return 'spat'
  // (new love: the first word of the night, and half the rest, the first NEW_DAYS days)
  if (tie?.s === 'dating' && tie.at !== undefined && day - tie.at < NEW_DAYS && (k === 0 || roll(key, day, 61 + k) < 0.5)) return 'newlove'
  const r = roll(key, day, 11 + k)
  const dayTalk: DormTopic[] = []
  if (facts.worn) dayTalk.push('tired')
  if (facts.praised) dayTalk.push('praised')
  if (facts.busy) dayTalk.push('busy')
  if (facts.rain) dayTalk.push('rain')
  if (dayTalk.length && r < 0.45) return dayTalk[Math.floor(roll(key, day, 21 + k) * dayTalk.length)]
  if (tie?.s === 'dating') return 'dating'
  if (mixedPair && v >= CRUSH_AT) return 'crush'
  if (v >= CLOSE_AT) return 'close'
  return v < COLD_UNDER ? 'cold' : 'ok'
}
/** seconds till the next word between a pair (`k` the words they've had tonight), the same each time for the same night */
export const chatGap = (key: string, day: number, k: number) => CHAT_GAP[0] + (CHAT_GAP[1] - CHAT_GAP[0]) * roll(key, day, 31 + k)
/** who of the two begins (0 the first in the pair's key, 1 the other) */
export const opener = (key: string, day: number, k: number) => (roll(key, day, 41 + k) < 0.5 ? 0 : 1)
