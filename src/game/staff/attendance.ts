/**
 * Each one's attendance and pay, day by day (item 1860, the owner's 「點一下可以看到薪資明細以及出缺勤」): what their card in the office shows.
 * Taken as the shop shuts from the day's pay as it was paid (game/world/hours' crewPay, tallyPay: item 1468), nothing worked out a second
 * time: in whole NT$, shared out so that everybody's together come to the wages on the day's sheet, and one's own parts to their pay. Kept on
 * their rota (game/staff/shifts), so saved with it; a game from before it has none, and begins with its next closing.
 */
import { OPEN_AT, type Paid } from '@/game/world/hours'
import { worksOn, type Rota } from './shifts'

/** how many days their card shows */
export const ATT_DAYS = 7
/** in later than this after they were due (the game's minutes: their walk from the door to their place is in it): late */
export const LATE_AFTER = 20
/** a month: thirty days, as the rent's and the water's is (data/osaka, game/money/utilities) */
export const MONTH_DAYS = 30
export const monthOf = (d: number) => Math.floor((Math.max(1, d) - 1) / MONTH_DAYS) + 1

/** one day of theirs, `d` the day as the closing sheet numbers it: in and paid; off on the rota; or on it and never came in. In: when they came
 * and went (the game's minutes from day 0), the minutes paid, those over eight hours and at night, and the pay (NT$, whole): the hour's pay,
 * the overtime's extra, the night's; `late` how many minutes after they were due; (item 1975) `rest`, the minutes of their break, not paid */
export type DayWork = { d: number; s: 'in' | 'off' | 'none'; from?: number; to?: number; min?: number; overMin?: number; nightMin?: number
  base?: number; over?: number; night?: number; late?: number; rest?: number
  /** (item 1992) drinks of the shop's on their own account (how many, NT$), off the day's pay */
  tabs?: number; tab?: number }
/** a month's so far: the days they were in, the minutes, the pay in its three parts */
export type MonthWork = { m: number; days: number; min: number; base: number; over: number; night: number; tab?: number }
export const payOfDay = (w: Pick<DayWork, 'base' | 'over' | 'night' | 'tab'>) => (w.base ?? 0) + (w.over ?? 0) + (w.night ?? 0) - (w.tab ?? 0)
/** (item 1975) how many nights one of them's worked, as far as it's kept: the month's, or, a month just begun, the last days' */
export const nightsIn = (r: Pick<Rota, 'att' | 'mon'>) => Math.max(r.mon?.days ?? 0, (r.att ?? []).filter((x) => x.s === 'in').length)

/** `parts` as whole numbers coming to `total` (a whole number near their sum): each its own rounded down, what's left a one each to those with
 * the most over */
export function shareOut(parts: readonly number[], total: number): number[] {
  const out = parts.map((v) => Math.floor(v + 1e-9))
  const order = parts.map((_, i) => i).sort((a, b) => parts[b] - out[b] - (parts[a] - out[a]) || a - b)
  let left = total - out.reduce((s, v) => s + v, 0)
  for (let k = 0; left > 0 && order.length; k++, left--) out[order[k % order.length]]++
  for (let k = order.length - 1; left < 0 && k >= 0; k--) if (out[order[k]] > 0) { out[order[k]]--; left++ }
  return out
}

/**
 * The day `d` of each of those taken on (`hired`), business day `day`'s shift on: `paid` the day's pay as it stands, `opened` when the shop
 * opened and `due` when each was to come in (the game's minutes from day 0). Nobody's due before the hours begin, nor before it was open
 */
export function dayWorks(hired: Readonly<Record<string, Pick<Rota, 'shift' | 'week'>>>, paid: ReadonlyMap<string, Paid>, day: number, d: number, opened: number, due: ReadonlyMap<string, number>): Map<string, DayWork> {
  const ids = [...paid.keys()], pays = ids.map((id) => paid.get(id)!.pay)
  const whole = shareOut(pays, Math.round(pays.reduce((s, v) => s + v, 0)))
  const hours = (((opened % 1440) + 1440) % 1440) >= 12 * 60 ? opened - (opened % 1440) + OPEN_AT : opened
  const out = new Map<string, DayWork>()
  for (const [id, r] of Object.entries(hired)) {
    const p = paid.get(id)
    if (!p || p.pay <= 0) { out.set(id, { d, s: worksOn(r, day) ? 'none' : 'off' }); continue }
    const [base, over, night] = shareOut([p.pay - p.over - p.night, p.over, p.night], whole[ids.indexOf(id)])
    const late = Math.round(p.from - Math.max(opened, hours, due.get(id) ?? -Infinity))
    out.set(id, { d, s: 'in', from: Math.round(p.from), to: Math.round(p.to), min: Math.round(p.min), overMin: Math.round(p.overMin), nightMin: Math.round(p.nightMin),
      base, over, night, ...(late > LATE_AFTER ? { late } : {}), ...(p.rest && p.rest >= 1 ? { rest: Math.round(p.rest) } : {}), ...(p.tab ? { tab: p.tab, tabs: p.tabs } : {}) })
  }
  return out
}

/** two openings of one day as one: in if in at either, from the first coming to the last going */
function together(a: DayWork, b: DayWork): DayWork {
  if (a.s !== 'in') return b.s === 'off' && a.s === 'none' ? a : b
  if (b.s !== 'in') return a
  const sum = (k: 'min' | 'overMin' | 'nightMin' | 'base' | 'over' | 'night' | 'rest' | 'tab' | 'tabs') => (a[k] ?? 0) + (b[k] ?? 0), rest = sum('rest'), tab = sum('tab')
  return { ...a, to: b.to, min: sum('min'), overMin: sum('overMin'), nightMin: sum('nightMin'), base: sum('base'), over: sum('over'), night: sum('night'), ...(rest ? { rest } : {}), ...(tab ? { tab, tabs: sum('tabs') } : {}) }
}

/** the month with a day's work added to it (begun afresh with a new month) */
export function monthWith(mon: MonthWork | undefined, w: DayWork, again = false): MonthWork {
  const m = monthOf(w.d), was = mon?.m === m ? mon : { m, days: 0, min: 0, base: 0, over: 0, night: 0 }
  if (w.s !== 'in') return was
  const tab = (was.tab ?? 0) + (w.tab ?? 0)
  return { m, days: was.days + (again ? 0 : 1), min: was.min + (w.min ?? 0), base: was.base + (w.base ?? 0), over: was.over + (w.over ?? 0), night: was.night + (w.night ?? 0), ...(tab ? { tab } : {}) }
}

/** a rota with the day just closed put on it: the last ATT_DAYS kept, and the month's */
export function workDone(r: Rota, w: DayWork): Rota {
  const had = r.att?.find((x) => x.d === w.d)
  const att = [...(r.att ?? []).filter((x) => x.d !== w.d), had ? together(had, w) : w].slice(-ATT_DAYS)
  return { ...r, att, mon: monthWith(r.mon, w, had?.s === 'in') }
}
