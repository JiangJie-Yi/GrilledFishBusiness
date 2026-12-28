// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)」) A rare fish had at the bar, a moment at a time: what each of them there is at by how long they've all been
// at it (s, the game's). Pure: how they look at it is game/staff/mealPose's (the crew) and guestbar/ownerMeal's (the owner).
// - His own: his hands together over it, six mouthfuls off the fish with a sip of sake after the second and the fourth, his hands together again.
// - The crew's: a helping each off the platter onto their little dish, one after another; all of them their hands together at once; four mouthfuls, each in their own time; and together
//   again at the end. The owner has his with them, off the platter.
export type MealBeat = { is: 'wait' | 'pray' | 'bite' | 'sip' | 'thanks' | 'done'; k: number; n: number }
type Part = { is: MealBeat['is']; n: number; from: number; s: number }
export type Course = readonly Part[]

const PRAY = 1.3, THANKS = 1.2, BITE = 2.35, SIP = 2
/** a helping's way over to its dish, and how long after the one before it goes */
export const HELP = { s: 0.55, gap: 0.22 } as const
const CREW_BITES = 4, LAG = 0.9

function lay(parts: readonly (readonly [Part['is'], number, number?])[]): Course {
  let at = 0
  return parts.filter(([, s]) => s > 0).map(([is, s, n = 0]) => { const p = { is, n, from: at, s }; at += s; return p })
}
export const lasts = (c: Course) => { const e = c[c.length - 1]; return e ? e.from + e.s : 0 }
/** his, by himself: `bites` of it, a sip after each of `sips` (`wait` till he may begin, `rest` before the last of it) */
function his(bites: number, sips: readonly number[], wait = 0, rest = 0): Course {
  return lay([['wait', wait], ['pray', PRAY], ...Array.from({ length: bites }, (_, i) => [['bite', BITE, i] as const, ...(sips.includes(i + 1) ? [['sip', SIP, i] as const] : [])]).flat(), ['wait', rest], ['thanks', THANKS]])
}
export const hisCourse = () => his(BITES.his, [2, 4])
/** when the last of `n` has their helping */
export const helped = (n: number) => (n > 0 ? HELP.gap * (n - 1) + HELP.s + 0.3 : 0)
/** one of the crew's (`seed` 0..1, their own time at it), `n` of them served: over for all of them at once */
export function crewCourse(n: number, seed: number): Course {
  const late = LAG * seed
  return lay([['wait', helped(n)], ['pray', PRAY], ['wait', late], ...Array.from({ length: CREW_BITES }, (_, i) => ['bite', BITE, i] as const), ['wait', LAG - late + 0.05], ['thanks', THANKS]])
}
/** his with `n` of the crew: begun with them, done with them */
export const hisWith = (n: number) => { const c = his(BITES.with, [2], helped(n)); return his(BITES.with, [2], helped(n), lasts(crewCourse(n, 0)) - lasts(c)) }
/** how many mouthfuls: his by himself, his with them, each of theirs */
export const BITES = { his: 6, with: 3, crew: CREW_BITES } as const
/** the platter's fish as it goes: `took` mouthfuls of his and `helps` helpings off it, of what's to be had of it by the end */
export const hadOf = (took: number, helps: number, crew: number) => Math.min(1, (took + helps * 1.5) / ((crew ? BITES.with : BITES.his) + crew * 1.5))

/** where `c` has them `t` seconds in */
export function beatAt(c: Course, t: number, out: MealBeat): MealBeat {
  for (const p of c) if (t < p.from + p.s) { out.is = p.is; out.n = p.n; out.k = Math.max(0, (t - p.from) / p.s); return out }
  out.is = 'done'; out.n = 0; out.k = 1
  return out
}

/** a mouthful, `k` through it: `near` how far up from the dish to the lips its chopsticks' tips are, `dip` how far down onto it from just over it, `has` whether there's a piece at their
 * tips, `took` it's off the fish, `chew` how much they're chewing it (0..1) */
export type Mouthful = { near: number; dip: number; has: boolean; took: boolean; chew: number }
const smooth = (t: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
const TAKES = 0.21, IN = 0.55
export function mouthful(k: number, out: Mouthful): Mouthful {
  out.near = smooth(k, 0.27, 0.5) - smooth(k, 0.6, 0.8)
  out.dip = smooth(k, 0.03, 0.17) - smooth(k, 0.24, 0.33)
  out.has = k >= TAKES && k < IN
  out.took = k >= TAKES
  out.chew = k < IN ? 0 : Math.min(1, (k - IN) / 0.05) * (1 - smooth(k, 0.93, 1))
  return out
}
/** a sip: his cup `up` off the bar to his lips (0..1), his head `back` with it, `gulp` the moment it goes down */
export type Sip = { reach: number; up: number; back: number }
export function sipOf(k: number, out: Sip): Sip {
  out.reach = smooth(k, 0, 0.18) - smooth(k, 0.86, 1)
  out.up = smooth(k, 0.18, 0.42) - smooth(k, 0.66, 0.86)
  out.back = smooth(k, 0.42, 0.52) - smooth(k, 0.6, 0.7)
  return out
}

/** those of the crew over at the bar for it, or on their way there or back: their work waits for them (game/world/shopState's paceOfStaff) */
export const AT_BAR = new Set<string>()
export const mealPace = (id: string) => (AT_BAR.size && AT_BAR.has(id) ? 0 : 1)
/** the fish this far done (0 raw .. 1 done), the crew are off to the bar */
export const CALLED_AT = 0.5
/** he waits this long for the last of them to be sat down (s, the game's) */
export const WAITS = 14
