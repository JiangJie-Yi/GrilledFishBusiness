/**
 * (item 1639, the owner's 「下班後老闆會把錢都收走不會留，這邊要做改動，都會把錢拿到2樓保險箱」) Where the night's money is once the owner's taken
 * it out of the till: in his bank bag (`bag`) as he carries it up the stair, and in the safe upstairs (`safe`) once he's put it in.
 *
 * Only where it is, not what the shop has: the shop's books (game/money/economy's cashInHand, savingsOf) took it out of the drawer as he
 * took it (App's TILL_CASH.onSettle books 'till'), and putting it in the safe books nothing, so the savings, the credit for stock
 * (stockBudget), the closing line (BANKRUPT_AT) and its warnings are the same before he goes up and after. The safe holds what's been put in
 * of the shop's cash, and never more than that cash (what's spent on stock comes out of it): `safeHolds`.
 */
export type SafeBox = { bag: number; safe: number }

/** an empty bag, and the safe holding `safe` (a game kept from before item 1639 has nothing in it) */
export const newSafeBox = (safe = 0): SafeBox => ({ bag: 0, safe: Math.max(0, Number.isFinite(safe) ? Math.round(safe) : 0) })

/** money out of the till's drawer into his bag (what he took out of a compartment; change put back into it from the bag, out of it) */
export function intoBag(s: SafeBox, n: number): SafeBox {
  if (!Number.isFinite(n) || !n) return s
  return { bag: Math.max(0, s.bag + Math.round(n)), safe: s.safe }
}

/** the bag emptied into the safe (nothing in it: as it was); `cash`, the shop's cash in hand as it goes in: what was in it already is
 * what of it is still the shop's (safeHolds), so what's been spent since doesn't come back into it as the cash grows again */
export function intoSafe(s: SafeBox, cash = Infinity): SafeBox {
  return s.bag > 0 ? { bag: 0, safe: safeHolds(s, cash) + s.bag } : s
}

/** whether he's anything to take up to it */
export const bagToSafe = (s: SafeBox) => s.bag > 0

/** what's in the safe of the shop's cash now (`cash`: its cash in hand): what's been put in, less what of the cash has gone since (out of
 * it), less what's in his bag (part of the cash, not in the safe yet) */
export function safeHolds(s: SafeBox, cash: number): number {
  if (!Number.isFinite(cash)) return s.safe
  return Math.max(0, Math.min(s.safe, Math.round(cash) - s.bag))
}

/** the safe's figure read back from a kept game (none, or not a number: empty) */
export function safeFrom(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null
}
