// (item 2032, the owner's 「料理自己吃(提升最大精神值)」) What eating well does for the owner: each rare fish he's grilled and sat down to himself raises the most spirit he can have, for
// good. The first of a kind the most, then a point each time, to thirty over in all. His tiredness is kept from 0 to 100 as everyone's is (data/fatigue), so nothing that
// goes by it changes: he only tires the slower for it, and the office shows it as what it is, 100 of 103. Pure.
export const VIGOR_FIRST = 3, VIGOR_AGAIN = 1, VIGOR_MOST = 30
/** the most he can have, over the usual hundred, after one more fish (`first`: of its kind) */
export const vigorAfter = (v: number, first: boolean) => Math.min(VIGOR_MOST, v + (first ? VIGOR_FIRST : VIGOR_AGAIN))
/** the most spirit he can have, and what he has of it now */
export const spiritMost = (v: number) => 100 + v
export const spiritOf = (fatigue: number, v: number) => Math.max(0, Math.round(((100 - fatigue) * spiritMost(v)) / 100))
/** what a stretch of work tires him, with it: the same work out of more */
export const tiredBy = (by: number, v: number) => (by <= 0 ? by : by / (1 + v / 100))
/** as it was kept: a number from 0 to the most, or none yet */
export const readVigor = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(VIGOR_MOST, Math.round(x))) : 0)
