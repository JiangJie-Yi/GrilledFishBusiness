// (item 1639, the owner's, 2026-12-13: 「左邊櫃子有鈔票20萬，右邊有零錢5萬左右，數量再設定一下，左右邊都有鎖，開店時掌櫃會拿鑰匙來開右邊的，
// 下班後會鎖回去，以便收銀櫃零錢不夠時用，如收銀時大鈔不夠用才會再打開左邊，但會馬上鎖回去」) The spare money in the walnut stand's two drawers
// under the till's tablet (item 1399), counted: notes in the left one, coins in the right one (200,000 and 50,000 yen then). The cashier opens the
// right one with the key as the shop opens and locks it again after her shift (game/money/spareDrawer's `ready`); a coin's cup in the till
// running low, a note's changed there for coins (the note goes in where the coins came out: the drawer holds the same money all told). The
// left one's opened only for a customer's change the till's short of notes for (a ten or five thousand changed there for smaller ones), and
// locked again at once. It's a fixed float (定額備用金): each night, once the owner's taken the day's money up to the safe upstairs, he puts
// each drawer back as it started out of it, so every day starts with the same money in them (spareStart), and nothing of it's saved.
// (item 1978, the owner's 「備用金(左-紙鈔)為5萬台幣、備用金(右-零錢)為1萬台幣」「每當切換幣值時它是會變動的…日幣看起來最多，台幣次之，美金最少」) As much as
// that in whichever currency's shown, in its own notes and coins: some 1,050 pieces of yen, 760 of NT$, 660 of US dollars.
import { CASH } from '@/data/cash'
import { currencyNow, type Currency } from '@/data/currency'
import { breakDown, changeFrom, coinsFor, coinsLow, coinsShort, deposit, drawerOf, drawerTotal, floatOf, noteToBreak, plusCash, smallOf, TOP_UP_MOST,
  type Denom, type DrawerCash } from './till'

/** the notes kept in the left drawer, the biggest first: all of them, but for the dollar's ones, small change (the right one's) */
export const spareNotesOf = (cur: Currency = currencyNow()): readonly Denom[] => CASH[cur].notes.filter((k) => !smallOf(cur).includes(k))

/** the left drawer as every day starts: NT$50,000 in notes (¥238,000; US$1,515), the most of them the small ones that change is given in: a strapped
 * hundred and eighty-eight more thousands of yen, a strapped hundred of NT$'s hundreds */
export const SPARE_NOTES: Readonly<Record<Currency, Readonly<DrawerCash>>> = {
  JPY: { cur: 'JPY', 10000: 2, 5000: 6, 1000: 188, 500: 0, 100: 0, 50: 0, 10: 0, 5: 0, 1: 0 },
  NTD: { cur: 'NTD', 1000: 30, 500: 20, 100: 100, 50: 0, 10: 0, 5: 0, 1: 0 },
  USD: { cur: 'USD', 2000: 65, 1000: 17, 500: 9, 100: 0, 25: 0, 10: 0, 5: 0, 1: 0 },
}
/** the right drawer as every day starts: NT$10,000 in small change (¥47,619; US$303.03). A dollar's biggest coin in use is the quarter (a thousand of them to
 * the sum): most of it there is ones, strapped, and fives, as an American shop's change is */
export const SPARE_COINS: Readonly<Record<Currency, Readonly<DrawerCash>>> = {
  JPY: { cur: 'JPY', 10000: 0, 5000: 0, 1000: 0, 500: 27, 100: 260, 50: 100, 10: 250, 5: 100, 1: 119 },
  NTD: { cur: 'NTD', 1000: 0, 500: 0, 100: 0, 50: 150, 10: 200, 5: 60, 1: 200 },
  USD: { cur: 'USD', 2000: 0, 1000: 0, 500: 28, 100: 100, 25: 200, 10: 100, 5: 40, 1: 103 },
}
/** both drawers: the notes' (left, drawer 0) and the coins' (right, drawer 1) */
export type Spare = { readonly notes: DrawerCash; readonly coins: DrawerCash }
/** the spare money as each day starts (put back so by the owner each night), in the currency shown (and so again as that's changed: it's a fixed float) */
export const spareStart = (cur: Currency = currencyNow()): Spare => ({ notes: { ...SPARE_NOTES[cur] }, coins: { ...SPARE_COINS[cur] } })
/** what's in the two drawers, all told (in their own money) */
export const spareTotal = (s: Spare) => drawerTotal(s.notes) + drawerTotal(s.coins)
/** what's in one of them (0 the notes', 1 the coins') */
export const drawerSum = (s: Spare, k: 0 | 1) => drawerTotal(k ? s.coins : s.notes)
/** one of a note */
const oneOf = (cur: Currency, note: Denom) => drawerOf(cur, (k) => (k === note ? 1 : 0))

/**
 * The coins the right drawer gives for a note out of the till (`d`): each of the till's cups brought back up to its float (`float`), the
 * smallest first, as far as the note and the drawer's coins go; what's left of the note in the fewest it has, the biggest first.
 * Null if the drawer hasn't the coins to make up the note's worth.
 */
export const coinsFromSpare = (spare: Spare, d: DrawerCash, note: Denom, float: Readonly<DrawerCash> = floatOf(d.cur)) => coinsFor(d, note, float, spare.coins)

/** a note changed at the right drawer: the till with the note out and the coins in, the drawer with the coins out and the note in (the same
 * money all told on either side); null with no note in the till to change or not the coins for it */
export function changeAtSpare(spare: Spare, d: DrawerCash, float: Readonly<DrawerCash> = floatOf(d.cur)): { drawer: DrawerCash; spare: Spare; note: Denom } | null {
  const note = noteToBreak(d)
  if (note === null) return null
  const coins = coinsFromSpare(spare, d, note, float)
  if (!coins) return null
  const one = oneOf(d.cur, note)
  return { drawer: plusCash(plusCash(d, coins), one, -1), spare: { notes: spare.notes, coins: plusCash(plusCash(spare.coins, coins, -1), one) }, note }
}

/** the smaller notes the left drawer gives for a big one: one of the next kind down, one of the next, and the rest in the smallest (a ten thousand for a five
 * thousand and five thousands; NT$1,000 for a five hundred and five hundreds); short of those, whatever smaller ones it has that come to it; null if it hasn't them */
export function notesFromSpare(spare: Spare, big: Denom): DrawerCash | null {
  const cur = spare.notes.cur, kinds = spareNotesOf(cur), less = kinds.filter((k) => k < big)
  if (!less.length) return null
  let left = big
  const nice = drawerOf(cur, (k) => {
    if (!less.includes(k)) return 0
    const n = k === less[less.length - 1] ? left / k : Math.max(1, Math.floor(left / k) - 1)
    left -= n * k
    return n
  })
  if (less.every((k) => spare.notes[k] >= nice[k])) return nice
  return changeFrom(only(spare.notes, less), big)
}

/** a big note in the till changed at the left drawer: the till's biggest note out and its worth in smaller ones in; null with no big note in
 * the till or not the notes for it in the drawer */
export function notesAtSpare(spare: Spare, d: DrawerCash): { drawer: DrawerCash; spare: Spare; note: Denom } | null {
  for (const big of spareNotesOf(d.cur)) {
    if (d[big] < 1) continue
    const small = notesFromSpare(spare, big)
    if (!small) continue
    const one = oneOf(d.cur, big)
    return { drawer: plusCash(plusCash(d, small), one, -1), spare: { notes: plusCash(plusCash(spare.notes, small, -1), one), coins: spare.coins }, note: big }
  }
  return null
}

const only = (d: DrawerCash, ks: readonly Denom[]) => drawerOf(d.cur, (k) => (ks.includes(k) ? d[k] : 0))

/**
 * A cash bill paid at the till, the spare drawers to hand (game/till's payCash, with the drawers counted; the bill and what's handed over in the
 * drawer's own money): what they hand over goes in, and their change comes out; the till short of what the change needs, the cashier goes to the
 * spare drawers first, as often as it takes (four times at most): short of notes for it, a big note's changed at the left drawer (`trips` 0);
 * else short of coins, a note's changed for coins at the right one (1). Neither drawer able to help, they find the money exactly, and nothing's
 * changed at either. After, a coin's cup left low (coinsLow) is brought up from the right drawer the same way (topUpFromSpare), each trip one
 * more 1 in `trips`; (item 1503) not with `andTopUp` false: the cashier sat at the till goes for that herself once it's quiet
 * (game/money/spareTrip, till/spareHands).
 */
export function payWithSpare(d: DrawerCash, spare: Spare, bill: number, tender: number, andTopUp = true):
  { drawer: DrawerCash; spare: Spare; trips: (0 | 1)[] } {
  const due = Math.round(bill), given = Math.max(due, Math.round(tender)), need = given - due, kinds = spareNotesOf(d.cur), least = kinds[kinds.length - 1]
  let withIt = plusCash(d, breakDown(given, d.cur)), sp = spare
  const trips: (0 | 1)[] = []
  let ch = changeFrom(withIt, need)
  for (let i = 0; !ch && i < 4; i++) {
    const notesShort = !changeFrom(only(withIt, CASH[d.cur].notes), need - (need % least))
    const b = notesShort ? notesAtSpare(sp, withIt) : changeAtSpare(sp, withIt)
    if (!b) break
    withIt = b.drawer
    sp = b.spare
    trips.push(notesShort ? 0 : 1)
    ch = changeFrom(withIt, need)
  }
  let drawer: DrawerCash
  if (!ch) { drawer = deposit(d, bill); sp = spare; trips.length = 0 } else drawer = plusCash(withIt, ch, -1)
  const up = andTopUp ? topUpFromSpare(drawer, sp) : null
  if (up) { drawer = up.drawer; sp = up.spare; for (let i = 0; i < up.notes; i++) trips.push(1) }
  return { drawer, spare: sp, trips }
}

/** (item 1414 with the right drawer counted) one trip to it, the till quiet: a coin's cup low (coinsLow), a note changed after another, at
 * most `most`; (item 1503) once she's going, till every cup's back up to its float (coinsShort), not only out of the low: fewer trips a
 * night. The till and the drawers after, and how many notes were changed; null with nothing low, no note to change, or no coins left for it */
export function topUpFromSpare(d: DrawerCash, spare: Spare, float: Readonly<DrawerCash> = floatOf(d.cur), most = TOP_UP_MOST):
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
