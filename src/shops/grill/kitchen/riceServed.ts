// (item 2021, the owner's 「各種米有不同的口感及風味」) What's dished up of the shop's rice, and which it was: every bowl, rice ball, omurice and hand roll takes its own weight out of the cooker
// (game/kitchen/riceKinds), and whoever has it has what was in the pot as it was filled, not what's in there by the time they come to eat it. What that does for its score, and what they've to
// say of it, is asked here once it's eaten (Roasting). Their names in it: a customer's by the dish, a rice ball's by its piece.
import { RICE_PRAISE, type RiceId } from '@/data/rice'
import type { Lang } from '@/data/i18n'
import { TRAY_MAX, takeRice } from '@/game/kitchen/rice'
import { blend, hasRice, mixSuits, praiseOf, RICE_LEAST, RICE_STOCK, riceIn, type RiceMix } from '@/game/kitchen/riceKinds'
import { keep } from '@/game/system/hotKeep'
import { ONIGIRI_TRAY, RICE } from '@/shops/grill/bar'
import { riceNow } from './riceStore'

/** `<dish>:<whose>` */
const HAD = keep(import.meta.hot, 'RICE_HAD', new Map<string, RiceMix | undefined>())
/** more of them than a night's customers have at once: the oldest let go (given up on, gone home without it) */
const HAD_MOST = 120
function has(dish: string, whose: number | string, mix: RiceMix | undefined) {
  const key = `${dish}:${whose}`
  HAD.delete(key)
  HAD.set(key, mix)
  if (HAD.size > HAD_MOST) HAD.delete(HAD.keys().next().value!)
}

/** one dish's rice out of the cooker, for each of `whose` */
export function dishUp(dish: string, whose: readonly (number | string)[]) {
  if (hasRice(dish)) for (const w of whose) { has(dish, w, RICE.mix); out(dish) }
}
function out(dish: string) {
  const r = takeRice(RICE.rice, RICE.kama, riceIn(dish), RICE_LEAST)
  RICE.rice = r.rice
  RICE.kama = r.kama
}
/** a rice ball shaped ahead and set in the case */
export function ballInCase() {
  ONIGIRI_TRAY.mix = blend(ONIGIRI_TRAY.mix, ONIGIRI_TRAY.n, RICE.mix, 1)
  out(RICE_STOCK)
  ONIGIRI_TRAY.n = Math.min(TRAY_MAX, ONIGIRI_TRAY.n + 1)
}
/** those `keys` taken out of it for an order */
export const ballsFromCase = (keys: readonly string[]) => { for (const k of keys) has(RICE_STOCK, k, ONIGIRI_TRAY.mix) }

/** which rice was in it (not known: what's in the pot now, the player's own trying out) */
const hadIn = (dish: string, whose: number | string) => { const key = `${dish}:${whose}`; return HAD.has(key) ? HAD.get(key) : riceNow() }
/** what its rice does for a dish's score */
export const riceDoes = (dish: string, whose: number | string) => (hasRice(dish) ? mixSuits(dish, hadIn(dish, whose)) : 0)
/** whoever's just had it on its rice, if they've a word to say of it (one a fair part of the night has: riceKinds' praiseOdds): what they say, and which it is if it's a question */
export function riceWord(dish: string, whose: number | string, lang: Lang, roll = Math.random()): { text: string; asked: RiceId | null } | null {
  const p = hasRice(dish) ? praiseOf(dish, hadIn(dish, whose), roll) : null
  return p && { text: RICE_PRAISE[p.id][p.asks ? 'asks' : 'says'][lang], asked: p.asks ? p.id : null }
}
/** eaten: nobody'll ask again */
export const riceGone = (dish: string, whose: number | string) => { HAD.delete(`${dish}:${whose}`) }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __riceHad: HAD })
