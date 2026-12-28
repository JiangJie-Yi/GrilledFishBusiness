// The kitchen's rice (the owner's: the rice balls' rice is cooked in the shop, not just there): the electric cooker (電鍋) cooks a pot's worth
// and keeps it warm, and each rice ball's rice is taken straight from it (the owner's, 2026-11-11: the rice tub and the old rice pot on its
// stove are out of use); when it's empty, the plater washes a pot's worth of rice at the sink, sets it in the cooker, and it cooks (steaming,
// its lid lifting). Pure rules; GuestBar3D walks it, Decor draws it.

import { OPEN_AT } from '@/game/world/hours'

/** how many rice balls' rice the cooker holds (a pot's worth: it's the big one now; about twenty, the owner's, 2026-11-11) */
export const RICE_FULL = 20
/** seconds: washing the rice at the sink; the cooker cooking; a pot's rice measured out of the bin (item 1952: staff/riceBowl's SCOOPS); a rice ball shaped in the hands */
export const WASH_S = 3
export const COOK_S = 15
export const SCOOP_S = 4.35
export const SHAPE_S = 1.2

/** the cooker: empty, cooking (seconds left), or cooked and keeping its rice warm */
export type Kama = { state: 'empty' | 'cooking' | 'done'; left: number }
export const emptyKama = (): Kama => ({ state: 'empty', left: 0 })
/** cooked and keeping warm (the shop opens with a pot's worth in it) */
export const warmKama = (): Kama => ({ state: 'done', left: 0 })

/** whether the next pot's to be washed and put on: the cooker empty */
export const riceGoes = (kama: Kama) => kama.state === 'empty'

/**
 * (item 1580, the owner's 「那老闆真的要去洗」「就是說的話得對上行動」: his 「等一下來洗米。」 was said and nothing came of it) whether the
 * afternoon's rice is the owner's to wash and put on, and so his to say he will: the shop shut, the cooker not cooking and nobody washing
 * rice already, rice in the store, no pot put on by him yet today (`doneDay`, `today`: the business day, game/world/weather's businessDay)
 * and not said already. What's in the cooker from the night before is tipped out as his goes on: a kitchen's cooker is emptied after
 * closing and the day's rice cooked fresh before opening (riceKeptAtOpen)
 */
export function riceErrandDue(s: { open: boolean; kama: Kama; washing: boolean; inStock: boolean; doneDay: number; today: number; said: boolean }) {
  return !s.open && s.kama.state !== 'cooking' && !s.washing && s.inStock && s.doneDay !== s.today && !s.said
}

/** (item 1580) whether the cooker's kept on as the shop opens: the pot the owner put on himself today (else it's emptied for the third
 * cook's first pot of the day, as before) */
export const riceKeptAtOpen = (doneDay: number, today: number) => doneDay === today

/** (item 1580) how long after he's said it he sets off (ms: as the line's bubble is read out): 「等一下」, a moment */
export const RICE_GO_AFTER_MS = 5000

/** (item 1580) from when of an afternoon he says he'll wash the rice (minutes of the day): an hour and a half before the shop's hour, the
 * rice cooked fresh for the night (the cooker keeps it warm), not at noon to stand till then; till the shop's hour (the line's one of the
 * afternoon's getting ready, closedPrep) */
export const RICE_SAY_FROM = OPEN_AT - 90
export const riceSayNow = (minute: number) => minute >= RICE_SAY_FROM && minute < OPEN_AT

/** the cooker set on with washed rice */
export const setOn = (): Kama => ({ state: 'cooking', left: COOK_S })

/** time passing for the cooker: cooking down to cooked (and the moment it's cooked, said: it's full then, RICE_FULL) */
export function kamaTick(k: Kama, dt: number): { kama: Kama; cooked: boolean } {
  if (k.state !== 'cooking') return { kama: k, cooked: false }
  const left = k.left - dt
  return left > 0 ? { kama: { state: 'cooking', left }, cooked: false } : { kama: warmKama(), cooked: true }
}

/** a rice ball's rice taken from the cooker (none left: still made, from the last of the pot (the order's never held up)); the last of it
 * taken, the cooker's empty, to be washed and put on again. (Item 2021: `n` of it, by what the dish weighs (game/kitchen/riceKinds' riceIn); less left than `least`, there's nothing more
 * to be had out of it: scraped out) */
export function takeRice(rice: number, kama: Kama, n = 1, least = 0): { rice: number; kama: Kama } {
  const over = Math.round(Math.max(0, rice - n) * 100) / 100, left = over < least ? 0 : over
  return { rice: left, kama: left === 0 && kama.state === 'done' ? emptyKama() : kama }
}

// ---- the rice balls made ahead (item 129, the owner's, 2026-11-15: the third cook shaping rice balls at the rice-ball counter): when the
// third cook has nothing else to do and the cooker's rice is cooked, they shape rice balls one by one into the counter's glass-lidded case (item
// 1972; a bamboo tray before), up to its three; the second cook takes an order's rice balls out of it if they're all there, by hand, and else shapes
// them himself by the cooker

/** how many finished rice balls the case holds; seconds the third cook takes to shape one */
export const TRAY_MAX = 3
export const SHAPE_EACH = 2.4

/** whether the third cook goes to shape one: the case not full, rice left in a cooked pot */
export const trayWants = (n: number, rice: number, kama: Kama) => n < TRAY_MAX && rice > 0 && kama.state === 'done'

/** whether an order of `want` rice balls comes out of the case, `n` in it: all of them there, or none taken (item 1972: he's at the one place or the other; those left are the next
 * order's) */
export const caseServes = (n: number, want: number) => want > 0 && n >= want
