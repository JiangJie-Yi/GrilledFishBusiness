// (item 1639, the owner's, 2026-12-13: 「左邊櫃子有鈔票20萬，右邊有零錢5萬左右，數量再設定一下，左右邊都有鎖，開店時掌櫃會拿鑰匙來開右邊的，
// 下班後會鎖回去，以便收銀櫃零錢不夠時用，如收銀時大鈔不夠用才會再打開左邊，但會馬上鎖回去」) The spare money in the walnut stand's two drawers
// under the till's tablet (item 1399), counted: notes in the left one, 200,000 all told; coins in the right one, 50,000. The cashier opens the
// right one with the key as the shop opens and locks it again after her shift (game/money/spareDrawer's `ready`); a coin's cup in the till
// running low, a note's changed there for coins (the note goes in where the coins came out: the drawer holds the same money all told). The
// left one's opened only for a customer's change the till's short of notes for (a ten or five thousand changed there for smaller ones), and
// locked again at once. It's a fixed float (定額備用金): each night, once the owner's taken the day's money up to the safe upstairs, he puts
// each drawer back as it started out of it, so every day starts with the same money in them (spareStart), and nothing of it's saved.
import { breakDown, changeFrom, COINS, coinsLow, coinsShort, deposit, DENOMS, noteToBreak, TILL_FLOAT, TOP_UP_MOST, type Denom, type DrawerCash } from './till'

/** the notes, the biggest first */
export const NOTES: readonly Denom[] = DENOMS.filter((k) => k >= 1000)
const none = (): DrawerCash => Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash

/** the left drawer as every day starts: ten ten-thousands, ten five-thousands and fifty thousands (200,000) */
export const SPARE_NOTES: Readonly<DrawerCash> = { ...none(), 10000: 10, 5000: 10, 1000: 50 }
/** the right drawer as every day starts: a cup of each coin, about as many as a hand fills a few times (50,000) */
export const SPARE_COINS: Readonly<DrawerCash> = { ...none(), 500: 60, 100: 150, 50: 60, 10: 150, 5: 60, 1: 200 }
/** both drawers: the notes' (left, drawer 0) and the coins' (right, drawer 1) */
export type Spare = { readonly notes: DrawerCash; readonly coins: DrawerCash }
/** the spare money as each day starts (put back so by the owner each night) */
export const spareStart = (): Spare => ({ notes: { ...SPARE_NOTES }, coins: { ...SPARE_COINS } })
const sum = (d: DrawerCash) => DENOMS.reduce((a, k) => a + k * d[k], 0)
/** what's in the two drawers, all told */
export const spareTotal = (s: Spare) => sum(s.notes) + sum(s.coins)
/** what's in one of them (0 the notes', 1 the coins') */
export const drawerSum = (s: Spare, k: 0 | 1) => sum(k ? s.coins : s.notes)

const plus = (a: DrawerCash, b: DrawerCash, sign = 1) => Object.fromEntries(DENOMS.map((k) => [k, a[k] + sign * b[k]])) as DrawerCash

/**
 * The coins the right drawer gives for a note out of the till (`d`): each of the till's cups brought back up to its float (`float`), the
 * smallest first, as far as the note and the drawer's coins go; what's left of the note in the fewest coins it has, the biggest first.
 * Null if the drawer hasn't the coins to make up the note's worth.
 */
export function coinsFromSpare(spare: Spare, d: DrawerCash, note: Denom, float: Readonly<DrawerCash> = TILL_FLOAT): DrawerCash | null {
  const out = none(), have = spare.coins
  let left: number = note
  for (let i = COINS.length - 1; i >= 0; i--) {
    const k = COINS[i], n = Math.min(Math.max(0, float[k] - d[k]), Math.floor(left / k), have[k])
    out[k] = n
    left -= n * k
  }
  for (const k of COINS) { const n = Math.min(Math.floor(left / k), have[k] - out[k]); out[k] += n; left -= n * k }
  return left === 0 ? out : null
}

/** a note changed at the right drawer: the till with the note out and the coins in, the drawer with the coins out and the note in (the same
 * money all told on either side); null with no note in the till to change or not the coins for it */
export function changeAtSpare(spare: Spare, d: DrawerCash, float: Readonly<DrawerCash> = TILL_FLOAT): { drawer: DrawerCash; spare: Spare; note: Denom } | null {
  const note = noteToBreak(d)
  if (note === null) return null
  const coins = coinsFromSpare(spare, d, note, float)
  if (!coins) return null
  const one = { ...none(), [note]: 1 }
  return { drawer: plus(plus(d, coins), one, -1), spare: { notes: spare.notes, coins: plus(plus(spare.coins, coins, -1), one) }, note }
}

/** the smaller notes the left drawer gives for a big one: a ten thousand for a five thousand and five thousands (or ten thousands, its five
 * thousands gone), a five thousand for five thousands; null if it hasn't them */
export function notesFromSpare(spare: Spare, big: Denom): DrawerCash | null {
  const have = spare.notes
  if (big === 10000 && have[5000] >= 1 && have[1000] >= 5) return { ...none(), 5000: 1, 1000: 5 }
  if (big === 10000 && have[1000] >= 10) return { ...none(), 1000: 10 }
  if (big === 5000 && have[1000] >= 5) return { ...none(), 1000: 5 }
  return null
}

/** a big note in the till changed at the left drawer: the till's biggest note out and its worth in smaller ones in; null with no big note in
 * the till or not the notes for it in the drawer */
export function notesAtSpare(spare: Spare, d: DrawerCash): { drawer: DrawerCash; spare: Spare; note: Denom } | null {
  for (const big of [10000, 5000] as const) {
    if (d[big] < 1) continue
    const small = notesFromSpare(spare, big)
    if (!small) continue
    const one = { ...none(), [big]: 1 }
    return { drawer: plus(plus(d, small), one, -1), spare: { notes: plus(plus(spare.notes, small, -1), one), coins: spare.coins }, note: big }
  }
  return null
}

const only = (d: DrawerCash, ks: readonly Denom[]) => Object.fromEntries(DENOMS.map((k) => [k, ks.includes(k) ? d[k] : 0])) as DrawerCash

/**
 * A cash bill paid at the till, the spare drawers to hand (game/till's payCash, with the drawers counted): what they hand over goes in, and
 * their change comes out; the till short of what the change needs, the cashier goes to the spare drawers first, as often as it takes (four
 * times at most): short of notes for its thousands, a big note's changed at the left drawer (`trips` 0); else short of coins, a note's changed
 * for coins at the right one (1). Neither drawer able to help, they find the money exactly, and nothing's changed at either. After, a coin's
 * cup left low (coinsLow) is brought up from the right drawer the same way (topUpFromSpare), each trip one more 1 in `trips`; (item 1503) not
 * with `andTopUp` false: the cashier sat at the till goes for that herself once it's quiet (game/money/spareTrip, till/spareHands).
 */
export function payWithSpare(d: DrawerCash, spare: Spare, bill: number, tender: number, andTopUp = true):
  { drawer: DrawerCash; spare: Spare; trips: (0 | 1)[] } {
  const due = Math.round(bill), given = Math.max(due, Math.round(tender)), need = given - due
  let withIt = plus(d, breakDown(given)), sp = spare
  const trips: (0 | 1)[] = []
  let ch = changeFrom(withIt, need)
  for (let i = 0; !ch && i < 4; i++) {
    const notesShort = !changeFrom(only(withIt, NOTES), need - (need % 1000))
    const b = notesShort ? notesAtSpare(sp, withIt) : changeAtSpare(sp, withIt)
    if (!b) break
    withIt = b.drawer
    sp = b.spare
    trips.push(notesShort ? 0 : 1)
    ch = changeFrom(withIt, need)
  }
  let drawer: DrawerCash
  if (!ch) { drawer = deposit(d, bill); sp = spare; trips.length = 0 } else drawer = plus(withIt, ch, -1)
  const up = andTopUp ? topUpFromSpare(drawer, sp) : null
  if (up) { drawer = up.drawer; sp = up.spare; for (let i = 0; i < up.notes; i++) trips.push(1) }
  return { drawer, spare: sp, trips }
}

/** (item 1414 with the right drawer counted) one trip to it, the till quiet: a coin's cup low (coinsLow), a note changed after another, at
 * most `most`; (item 1503) once she's going, till every cup's back up to its float (coinsShort), not only out of the low: fewer trips a
 * night. The till and the drawers after, and how many notes were changed; null with nothing low, no note to change, or no coins left for it */
export function topUpFromSpare(d: DrawerCash, spare: Spare, float: Readonly<DrawerCash> = TILL_FLOAT, most = TOP_UP_MOST):
  { drawer: DrawerCash; spare: Spare; notes: number } | null {
  if (!coinsLow(d)) return null
  let drawer = d, sp = spare, notes = 0
  while (notes < most && coinsShort(drawer, float)) {
    const b = changeAtSpare(sp, drawer, float)
    if (!b) break
    drawer = b.drawer
    sp = b.spare
    notes++
  }
  return notes ? { drawer, spare: sp, notes } : null
}

/** (item 1639) who's to keep the right drawer unlocked: the cashier in her chair from the day's getting ready (before the doors open) till
 * the shop's shut and she's off; otherwise it's locked, both are */
export const coinsDrawerOpen = (cashierSat: boolean, day: { prepping: boolean; open: boolean; closing: boolean }) =>
  cashierSat && (day.prepping || day.open || day.closing)
