import type { Lang } from '@/data/i18n'
import { echoOf } from '@/data/lines'
import { ORDER, type Said } from '@/data/talkLines'
import { fill, freshIndex, sayFresh, talkDish } from '@/game/guests/talkPick'
import { OWN_ORDER, ownPool, soberly } from '@/game/guests/ownTalk'
import { TREATS } from '@/game/guests/purse'
import { TREAT_ORDER } from '@/data/treatLines'
import { getClock } from '@/ui/kit/clockStore'

/** (item 1723) one of a pool of lines said now: by the moment (the hour, the rain, how busy) and not one said lately (game/guests/talkPick);
 * `dishId` what it's about (a menu item's id) */
export function sayNow(pool: readonly Said[], dishId?: string): string {
  const c = getClock()
  return sayFresh(pool, c.day, c.minute, talkDish(dishId))
}
/** (item 1842) one of `list` for now, by what each of them says (`text`), not one said lately */
export function pickNow<T>(list: readonly T[], text: (x: T) => string): T {
  const c = getClock()
  return list[Math.max(0, freshIndex(list.length, (i) => text(list[i]), () => undefined, c.day, c.minute))]
}
/** a customer's order said: one of data/talkLines' ORDER, what they want put in; (item 1946) as often as not one only their kind says (game/guests/ownTalk); (item 2024) with one of the dearest dishes in it, what
 * they've come for (game/guests/purse) */
export function orderLine(lang: Lang, said: string[], id: number) {
  const own = ownPool(id, lang, 'order'), treat = TREATS.by.get(id)
  return fill(sayNow(treat ? TREAT_ORDER[treat][lang] : own && Math.random() < OWN_ORDER ? own : soberly(id, ORDER[lang])), { l: echoOf(lang, said).dish })
}
