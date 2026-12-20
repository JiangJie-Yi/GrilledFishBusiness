import type { Lang } from '@/data/i18n'
import { echoOf } from '@/data/lines'
import { ORDER, type Said } from '@/data/talkLines'
import { fill, sayFresh, talkDish } from '@/game/guests/talkPick'
import { getClock } from '@/ui/kit/clockStore'

/** (item 1723) one of a pool of lines said now: by the moment (the hour, the rain, how busy) and not one said lately (game/guests/talkPick);
 * `dishId` what it's about (a menu item's id) */
export function sayNow(pool: readonly Said[], dishId?: string): string {
  const c = getClock()
  return sayFresh(pool, c.day, c.minute, talkDish(dishId))
}
/** a customer's order said: one of data/talkLines' ORDER, what they want put in */
export const orderLine = (lang: Lang, said: string[]) => fill(sayNow(ORDER[lang]), { l: echoOf(lang, said).dish })
