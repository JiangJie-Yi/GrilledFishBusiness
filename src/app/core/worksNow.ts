// (item 1860) each of the staff's day as it stands, their hours and their pay (game/staff/attendance), from the pay as it's been paid (PAID):
// kept on their rota as the shop shuts (domains/autoPilot), and shown on their card while it's open
import { PAID, PREP_CREW, SHOP } from '@/game/world/shopState'
import { minutesOf, type Paid } from '@/game/world/hours'
import { dayWorks, type DayWork } from '@/game/staff/attendance'
import type { Rota } from '@/game/staff/shifts'

const NOBODY: ReadonlyMap<string, Paid> = new Map()

/** `open`: the day's opening (core/money's dayStart: its number on the closing sheet, when it opened); none: nothing */
export function worksNow(hired: Readonly<Record<string, Rota>>, open: { day: number; from: string } | null): Map<string, DayWork> {
  if (!open) return new Map()
  return dayWorks(hired, PAID.day === SHOP.day ? PAID.each : NOBODY, SHOP.day, open.day, open.day * 1440 + (minutesOf(open.from) ?? 0), PREP_CREW.at)
}
