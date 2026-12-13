/**
 * (item 1614, the owner's 「這有點怪」「老闆說營業額還不錯，但財務是赤字」, a shot of the owner over his order book saying 「昨天的營業額……嗯，
 * 還不錯。」 with the cash top right at NT$-10,948 in its deep red and the till beside it at 17,557) What the owner's word on the money goes
 * by. His book's line of the night before's takings was said after any night with customers in (data/bossLines' `soldLast`), whatever the
 * night came to and whatever the books said. Now by the last day's closing sheet, its takings less what it cost (game/money/daySummary's
 * profit: what the sheet showed the player as the shop shut), and by the cash in hand as it's shown top right (in the red by its figure's
 * colour: game/money/debt), with what the till's drawer holds over its float: the night's cash takings, not in hand till they're taken up
 * (the owner does it after closing, staff/Boss's round at the till; the float stays in the drawer for change)
 */
import { keep } from '@/game/system/hotKeep'
import type { BossNow } from '@/data/bossLines'
import { debtTone } from './debt'
import type { DayRecord } from './daySummary'

/** the books' days as App keeps them (app/domains/dayLog's, written as they change): what the owner goes over in his book */
export const BOOK_DAYS = keep(import.meta.hot, 'BOOK_DAYS', { days: [] as readonly DayRecord[] })

type Sheet = Pick<DayRecord, 'day' | 'profit'>
/** the cash in hand in the red as it's shown: its figure light or deep red (game/money/debt's debtTone) */
export const inRed = (cash: number) => debtTone(cash) !== null

/** the two latest days' sheets by their day, the latest first */
function lastTwo<T extends Sheet>(days: readonly T[]): [T | null, T | null] {
  let a: T | null = null, b: T | null = null
  for (const d of days) {
    if (!a || d.day > a.day) { b = a; a = d }
    else if (!b || d.day > b.day) b = d
  }
  return [a, b]
}

/**
 * The last day's sheet if it's the business day before `today`'s, or `today`'s own shut already (the morning after it: the night before);
 * one opened past midnight is kept by the calendar's day, one more. With it the sheet before it, if any. Null with none, or none so lately
 * (a day or more not opened since: no "yesterday's" to speak of)
 */
export function lastSheet<T extends Sheet>(days: readonly T[], today: number): { sheet: T; before: T | null } | null {
  const [a, b] = lastTwo(days)
  if (!a || today - a.day > 1 || a.day - today > 1) return null
  return { sheet: a, before: b }
}

export type MoneyCue = 'madeLast' | 'lostLast' | 'lostRun' | 'black' | 'tillBlack' | 'red'
/**
 * What's so of the money for what he says over his book (data/bossLines' cues): `madeLast` the last day's sheet (lastSheet) came out over
 * nought, `lostLast` under it, `lostRun` it and the sheet before it both under; `black` the cash in hand (`cash`) not in the red as it's
 * shown, `tillBlack` in the red but out of it with the till's takings over its float (`inTill`) taken up, `red` in the red even with them.
 * A sheet that came out at nought exactly is neither made nor lost
 */
export function moneyCues(days: readonly Sheet[], today: number, cash: number, inTill: number): Required<Pick<BossNow, MoneyCue>> {
  const s = lastSheet(days, today)
  const made = !!s && s.sheet.profit > 0, lost = !!s && s.sheet.profit < 0
  const black = !inRed(cash), covered = !inRed(cash + Math.max(0, inTill))
  return { madeLast: made, lostLast: lost, lostRun: lost && !!s?.before && s.before.profit < 0, black, tillBlack: !black && covered, red: !covered }
}

/** whether the night just shut came out at a loss, for his prayer on his way to bed (game/staff/bossPrayer's prayerKind): the sheet of
 * business day `today` (or kept by the calendar's day after it, opened past midnight) under nought; false with none of it (not opened, or
 * its sheet not made yet) */
export function nightLost(days: readonly Sheet[], today: number) {
  const [a] = lastTwo(days)
  return !!a && (a.day === today || a.day === today + 1) && a.profit < 0
}
