// (item 1860) each of the staff's day as it stands, their hours and their pay (game/staff/attendance), from the pay as it's been paid (PAID):
// kept on their rota as the shop shuts (domains/autoPilot), and shown on their card while it's open
import { LATE_IN, PAID, PREP_CREW, SHOP } from '@/game/world/shopState'
import { minutesOf, type Paid } from '@/game/world/hours'
import { dayWorks, type DayWork } from '@/game/staff/attendance'
import { WALK_IN, type Rota } from '@/game/staff/shifts'

const NOBODY: ReadonlyMap<string, Paid> = new Map()

/** `open`: the day's opening (core/money's dayStart: its number on the closing sheet, when it opened); none: nothing */
export function worksNow(hired: Readonly<Record<string, Rota>>, open: { day: number; from: string } | null): Map<string, DayWork> {
  if (!open) return new Map()
  // (item 1975: one whose shift begins with the doors open's due at their place the walk in after their time to set off)
  const due = new Map([...PREP_CREW.at].map(([id, at]) => [id, LATE_IN.has(id) ? at + WALK_IN : at]))
  return dayWorks(hired, PAID.day === SHOP.day ? PAID.each : NOBODY, SHOP.night, open.day, open.day * 1440 + (minutesOf(open.from) ?? 0), due)
}
