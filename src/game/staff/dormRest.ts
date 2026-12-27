// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」, and that what a thing promises really happens) What does somebody good up there besides sitting down: a mug of tea just made, a bath with salts
// in it, a lie-down in the day. For a while after it they get their strength back quicker (the shop's reckoning of it: app/domains/shopSim). Pure; world/dormNow's REST_UP has whose is on.
/** till when each of it does them good (the clock's minutes in all) */
export type RestUp = { tea?: number; bath?: number; nap?: number }
/** for how long after each (the clock's minutes), and how much quicker with it */
export const REST_FOR = { tea: 60, bath: 720, nap: 45 } as const
const REST_BY = { tea: 0.3, bath: 0.2, nap: 0.4 } as const
/** how much quicker they rest just now (1: as ever) */
export function restGain(r: RestUp | undefined, now: number): number {
  if (!r) return 1
  let k = 1
  for (const w of ['tea', 'bath', 'nap'] as const) if ((r[w] ?? -1) > now) k += REST_BY[w]
  return k
}
/** asleep behind the drawn curtain, the light and the talk at the table kept out: it does them good this many times as long */
export const BEHIND_CURTAIN = 2
/** one more thing that's done them good (`k` times as long as ever) */
export const rested = (r: RestUp | undefined, what: keyof RestUp, now: number, k = 1): RestUp => ({ ...r, [what]: now + REST_FOR[what] * k })
