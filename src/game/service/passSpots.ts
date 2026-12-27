// Where what's made for a customer off the fire waits for a server, at the serving counter's left end (item 1965). It was two rows, a dish to each (item 207's, laid out for a customer's
// bowl of rice and their soup side by side): with both taken, whoever plates stood there with the third in his hands till a server came. In one night the only cook in stood so for 48
// minutes, nine orders in their stores. A round plate takes half a row, so four stand there two by two; the omurice's oval, or a pair of bowls, the whole of one. Pure (BDD `pass-spots`).
import { kitchenDish } from '@/data/kitchenDishes'

/** the rows' middles, back from the counter's front edge (its own frame, z) */
export const PASS_Z = [-0.07, 0.08] as const
const ROWS = PASS_Z.length
/** a spot: 0, 1 the left halves of the two rows, 2, 3 their right halves, WHOLE and WHOLE + 1 the rows whole */
export const WHOLE = 2 * ROWS
const HALVES = [0, 1, 2, 3], WHOLES = [WHOLE, WHOLE + 1]
/** a dish's middle along the counter at each (its own frame, x): the left halves' plates to the counter's end, the right ones' clear of the takeaways' boxes; a whole row's midway */
const X = [-0.4397, -0.2967, -0.37]
export const passRow = (spot: number) => (spot < 0 ? -1 : spot % ROWS)
export const passX = (spot: number) => X[Math.floor(Math.max(0, spot) / ROWS)]
/** whether what's at one leaves no room for the other */
export const passClash = (a: number, b: number) => a >= 0 && b >= 0 && passRow(a) === passRow(b) && (a === b || a >= WHOLE || b >= WHOLE)
/** whether a dish wants a whole row (none given: a customer's bowls) */
export const passWide = (dish?: string) => !dish || kitchenDish(dish)?.ware === 'fry'
/** whether round plates go two to a row (the checks' `off`: one, as it was) */
export const PASS = { halves: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __passSpots: PASS })

/** the spot for one more (`open`: whether there's room at a spot), -1 with none: a round plate beside another first, a row left whole for what wants one */
export function passFree(wide: boolean, open: (spot: number) => boolean): number {
  if (wide || !PASS.halves) return WHOLES.find(open) ?? -1
  return HALVES.find((s) => open(s) && !open(s < ROWS ? s + ROWS : s - ROWS)) ?? HALVES.find(open) ?? -1
}
/** how many round plates there's room for */
export const passRoom = (open: (spot: number) => boolean) => (PASS.halves ? HALVES : WHOLES).reduce((n, s) => n + (open(s) ? 1 : 0), 0)
