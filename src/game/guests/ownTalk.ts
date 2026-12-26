import { drinksAlcohol, kindOf } from '@/data/guests'
import { OWN_TALK } from '@/data/guestTalk'
import type { Lang } from '@/data/i18n'
import type { Said } from '@/data/talkLines'
import { schoolOf } from '@/game/guests/dress'
import { fill, textOf } from '@/game/guests/talkPick'

/**
 * (item 1946) What a customer says that only one of theirs would (data/guestTalk), ordering or sat at ease: as often as not in place of what anyone says.
 * Their school's name in it, a pupil's.
 */
/** how often it's their own line they order with; how often one with something of their own to say says it, sat (once a visit) */
export const OWN_ORDER = 0.5, OWN_SAT = 0.75

const pools = new Map<string, readonly Said[] | null>()
/** their own lines for `at` (null: they've none), kept: the same list for all of a kind and a school */
export function ownPool(id: number, lang: Lang, at: 'order' | 'sat'): readonly Said[] | null {
  const kind = kindOf(id).kind, school = schoolOf(id), key = `${kind}|${school?.id ?? ''}|${lang}|${at}`
  const hit = pools.get(key)
  if (hit !== undefined) return hit
  const own = OWN_TALK[kind]?.[lang][at] ?? null
  const mine = own && school ? own.map((s): Said => (typeof s === 'string' ? fill(s, { s: school.short[lang] }) : { ...s, t: fill(s.t, { s: school.short[lang] }) })) : own
  pools.set(key, mine)
  return mine
}

const DRINK = /酒|ビール|一杯|喝舒服|ここで飲む|beer|sake|highball|a drink/i
/** whether a line's about a drink with alcohol in it */
export const ofDrink = (t: string) => DRINK.test(t)
/** whether what two who came in together say to each other is for both of them: nothing of a drink if either's sold none (「要不要點個清酒？」 to a shrine maiden) */
export const forBoth = (l: { a: string; b: string; c?: string }, a: number, b: number) => (drinksAlcohol(a) && drinksAlcohol(b)) || !ofDrink(l.a + l.b + (l.c ?? ''))
const dry = new WeakMap<readonly Said[], readonly Said[]>()
/** what `id` may say of a pool anyone's lines are in: nothing of a drink from one who's sold none (a pupil thought the fish would go well with a beer) */
export function soberly(id: number, pool: readonly Said[]): readonly Said[] {
  if (drinksAlcohol(id)) return pool
  let p = dry.get(pool)
  if (!p) dry.set(pool, p = pool.filter((s) => !ofDrink(textOf(s))))
  return p
}
