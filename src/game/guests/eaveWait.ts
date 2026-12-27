/**
 * (Item 1974, the owner's 「下雨天的時候，人會在等待時候會在階梯避雨，而非外面」, the two stone steps before the door ringed on a shot of the shop's front at night) A takeaway's customer
 * whose turn it isn't yet waits out before the door (item 1134), out on the earth past the eave: in the rain, too, stood there in it. Raining, they wait up on the steps instead,
 * under the eave, to the side of the way in, their back to the shut leaves, facing out to it; it over a while, back out to where they'd wait on a dry evening. And what they do there.
 *
 * Pure rules, in the way in's own frame and units (shops/grill/bar's doorAt: `x` along the front, the till at its -x end, `z` out to the street). Who's where in it:
 * shops/grill/guestbar/eaveWait; how they stand and what their hands do: scene/people/eavePose.
 */
import { keep } from '@/game/system/hotKeep'
import { unit2 } from '@/game/staff/commute'
import { wetNow } from './eaveRain'

/** how many of those waiting out there are up on the steps, or on their way to them (the shop's to say, each frame): a stray cat out of the rain on them leaves them to it, and goes under
 * the menu board (guestbar/strayCat) */
export const EAVE_STEPS = keep(import.meta.hot, 'EAVE_STEPS', { n: 0 })

/** the steps clear of the way in: from their end by the stone lantern to the near side of whoever's walking up or down them; and a grown-up's breadth */
export const STEPS_CLEAR = { x0: -0.73, x1: -0.136, body: 0.431 } as const
/** how many there's room for on them out of everyone's way: the rest stay out where they were, under what they've got over them */
export const stepsHold = (x0: number, x1: number, body: number) => Math.max(0, Math.floor((x1 - x0) / body + 1e-6))
export const EAVE_PLACES = stepsHold(STEPS_CLEAR.x0, STEPS_CLEAR.x1, STEPS_CLEAR.body)
/** the place there: on the lower step, their round body up against the edge of the one above (on that one, their back would be in the shut leaf behind it, or their feet half out over
 * nothing); turned out to the street and a little to the way in; and where they come round onto the steps from the front (not through the lantern, nor along the way in) */
export const EAVE_STAND = { x: -0.45, z: 0.856, turn: 0.3 } as const
export const EAVE_ROUND = { x: -0.42, z: 1.15 } as const

/** (s) dry this long before they'd believe it's over: a lull isn't the end of it; and from when on they hold a hand out to see */
export const DRY_BACK_S = 6, DRY_FEEL_S = 1.6
/** whether one waiting out there wants to be up on them: as soon as a drop's drawn (eaveRain's wetNow); there already, till it's been dry a while */
export const wantsEave = (rain: number, there: boolean, dryFor: number) => wetNow(rain) || (there && dryFor < DRY_BACK_S)

/** what one does there: turned round to the street; the water brushed off them (in it with nothing over them, or a coat on); the rain watched; hands rubbed; a hand held out past the
 * eave's edge to feel it, and shaken dry; their arms round them; a look in at the door, whose turn it is */
export type EaveBeat = 'turn' | 'brush' | 'watch' | 'rub' | 'feel' | 'hug' | 'peek'
export const EAVE_S: Readonly<Record<EaveBeat, number>> = { turn: 0.5, brush: 1.35, watch: 3.4, rub: 3, feel: 3.4, hug: 4.2, peek: 1.9 }
/** round after round of them, each starting where they do */
const ROUND: readonly EaveBeat[] = ['watch', 'rub', 'feel', 'hug', 'peek']
const ROUND_S = ROUND.reduce((s, b) => s + EAVE_S[b], 0)
/** the hand held out: from when to when of its beat it's out in it, and shaken dry after */
export const FEEL = { out: 0.45, in: 2.3, flick: 2.5 } as const
export type EaveNow = { beat: EaveBeat; t: number; len: number }
export const newEaveNow = (): EaveNow => ({ beat: 'turn', t: 0, len: EAVE_S.turn })
/** what customer `id` is at, `s` s after they came to stand there (`wet`: something to brush off); written into `o` */
export function eaveNow(s: number, id: number, wet: boolean, o: EaveNow): EaveNow {
  const put = (beat: EaveBeat, t: number) => { o.beat = beat; o.t = t; o.len = EAVE_S[beat]; return o }
  if (s < EAVE_S.turn) return put('turn', s)
  let t = s - EAVE_S.turn
  if (wet) { if (t < EAVE_S.brush) return put('brush', t); t -= EAVE_S.brush }
  // (the rain watched a moment first, whatever's next)
  if (t < EAVE_S.watch) return put('watch', t)
  t = (t - EAVE_S.watch) % ROUND_S
  const from = Math.floor(unit2(id, 1974) * ROUND.length)
  for (let i = 0; i < ROUND.length; i++) { const b = ROUND[(from + i) % ROUND.length]; if (t < EAVE_S[b]) return put(b, t); t -= EAVE_S[b] }
  return put('watch', 0)
}
/** the rain stopped `dry` s ago and they're still there: a hand out to see whether it has; written into `o` as eaveNow's */
export function dryNow(dry: number, o: EaveNow): EaveNow {
  if (dry < DRY_FEEL_S) { o.beat = 'watch'; o.t = dry; o.len = EAVE_S.watch } else { o.beat = 'feel'; o.t = Math.min(dry - DRY_FEEL_S, FEEL.in + 0.1); o.len = EAVE_S.feel }
  return o
}
