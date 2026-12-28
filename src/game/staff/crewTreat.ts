// (item 2032, the owner's 「烤給員工犒賞(提升親密值)」) A rare fish grilled for the staff: whoever's in gathers round it at the bar by his fire and has it with him. Eating it together off
// their work is what brings people closer (not standing side by side at it), so it counts for the owner with each of them and between every two who had it. Once a day. What's never
// been given a use, or is left of a day's special, the crew have after closing the same way, for a little. Pure.
import type { NatureId, Said3 } from '@/data/natures'
import { BOND_DELTA, bondAfter, pairKey } from './affinity'

/** `feast` grilled for them; `supper` what was left, after closing */
export type CrewMeal = 'feast' | 'supper'
/** what it does between every two of them who had it */
export const MEAL_PAIR: Readonly<Record<CrewMeal, number>> = { feast: 2, supper: 1 }
/** what it does for the owner with one of them (`nature`: as much as one like them makes of it) */
export const mealBond = (b: number | undefined, meal: CrewMeal, nature?: NatureId) => bondAfter(b, meal, nature)
export const MEAL_BOND: Readonly<Record<CrewMeal, number>> = { feast: BOND_DELTA.feast, supper: BOND_DELTA.supper }
/** the pairs' bonds after it (`now` what's between two of them as it is) */
export function mealPairs(pairs: Record<string, number>, ids: readonly string[], meal: CrewMeal, now: (a: string, b: string) => number) {
  const out = { ...pairs }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++)
    out[pairKey(ids[i], ids[j])] = Math.max(0, Math.min(100, now(ids[i], ids[j]) + MEAL_PAIR[meal]))
  return out
}

/** what each says over the fish he's grilled them, by what they're like */
export const FEAST_LINES: Readonly<Record<NatureId, readonly Said3[]>> = {
  cool: [
    { zh: '火候剛好。謝謝老闆', ja: '焼き加減がちょうどいい。ごちそうさまです', en: 'Grilled just right. Thank you, boss' },
    { zh: '這個味道，會記很久', ja: 'この味は、ずっと覚えていそうです', en: 'I’ll remember this one' },
  ],
  bold: [
    { zh: '老闆，爽快！我不客氣了！', ja: '大将、太っ腹！遠慮なくいただきます！', en: 'That’s our boss! Don’t mind if I do!' },
    { zh: '吃了這個，再忙都不怕！', ja: 'これ食ったら、どんなに忙しくても平気だ！', en: 'With this in me, bring on the rush!' },
  ],
  sunny: [
    { zh: '哇！今天運氣也太好了！', ja: 'わあ！今日はついてる！', en: 'Wow! Lucky us today!' },
    { zh: '大家一起吃，最好吃了！', ja: 'みんなで食べるのが一番！', en: 'It’s best with everyone here!' },
  ],
  gentle: [
    { zh: '大家都有嗎？老闆也快吃', ja: 'みんなの分ある？大将もどうぞ', en: 'Has everyone got some? You too, boss' },
    { zh: '還特地替我們烤，謝謝老闆', ja: 'わざわざ焼いてくれて、ありがとうございます', en: 'You grilled it just for us. Thank you' },
  ],
  shy: [
    { zh: '……好好吃。謝、謝謝老闆', ja: '……おいしい。あ、ありがとうございます', en: '…So good. Th-thank you, boss' },
    { zh: '真、真的可以吃嗎？', ja: 'ほ、本当にいただいていいんですか？', en: 'I-is it really all right?' },
  ],
  hasty: [
    { zh: '燙、燙！可是停不下來！', ja: 'あつっ！でも止まらない！', en: 'Hot, hot! But I can’t stop!' },
    { zh: '趁熱趁熱，涼了就可惜了！', ja: '熱いうちに！冷めたらもったいない！', en: 'Quick, while it’s hot!' },
  ],
  dreamy: [
    { zh: '有海的味道，像出了趟遠門', ja: '海の味がする。旅に出たみたい', en: 'It tastes of the sea, like a trip away' },
    { zh: '好幸福……想慢慢吃', ja: '幸せ……ゆっくり食べたい', en: 'Bliss… I’ll take my time' },
  ],
  sharp: [
    { zh: '怎麼這麼大方？……好吃', ja: 'やけに気前がいいね。……うまい', en: 'Generous, aren’t we? …It’s good' },
    { zh: '這種的，多來幾次我不介意', ja: 'こういうのなら、毎日でもいいけど', en: 'I wouldn’t mind more of this' },
  ],
}
/** one of theirs, the same one for the same meal (`seed`) */
export function feastLine(n: NatureId | undefined, seed: number): Said3 {
  const lines = FEAST_LINES[n ?? 'gentle']
  return lines[Math.abs(Math.floor(seed)) % lines.length]
}
