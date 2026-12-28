/**
 * The shop's hours (the owner's: fixed, 16:30 to 02:30 the next morning, ten hours, over midnight; item 2008, his 「營業時間調整至 16:30 ~ 02:30，營業時間共計10小時」: it was twelve, to 04:30): opened by hand or by the
 * auto-run only within them; at their end the shop's shut up as by hand (last orders, those here finish and walk out, the staff go home, the day's sheet).
 * Minutes from midnight, as the game's clock (game/clock) keeps them.
 */
export const OPEN_AT = 16 * 60 + 30
export const CLOSE_AT = 2 * 60 + 30
/** whether the shop may be open at this minute of the day */
export const inHours = (minute: number) => {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return m >= OPEN_AT || m < CLOSE_AT
}
/**
 * (item 787, the owner's 「幫我測一下自動模式可以撐幾天」: run on its own it lasted about ten days, a tenth of a day's spending what went off)
 * How long before the hours begin goods are bought in (the stock keeper's rounds, the auto-run's order to open with): what goes off soon is
 * bought for the night it's for. Bought from six in the morning on, after a night's close, the chilled was half gone by the next opening and
 * thrown out the morning after, and ordered again at once, every day.
 */
export const BUY_AHEAD = 90
/** whether goods are bought in at this minute: in the hours, or in the hour and a half before they begin (from 15:00); not from the last
 * call on (item 840, the Tester window's: at 04:21 the chilled was ordered in, for nobody that night, twelve hours in the fridge before the
 * next opening) */
export const buyingNow = (minute: number) => {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return (inHours(m) && !lastCall(m)) || (m >= OPEN_AT - BUY_AHEAD && m < OPEN_AT)
}
/** the hours just begun between the minute before and now (the clock moved on from `was` to `now`) */
export const hoursBegin = (was: number, now: number) => !inHours(was) && inHours(now)
/** the hours just over between the minute before and now */
export const hoursEnd = (was: number, now: number) => inHours(was) && !inHours(now)
/** (item 1791) the hours over by a tick of the shop's clock: from the minute this tick began at to now, or from the minute the last tick
 * left the clock at (`seen`; null before the first). The clock set on between two ticks (the sky's button on the clock jumps to the next
 * dawn at night, the back office's jump, the dev __clock.set) is read already past 02:30 as the tick begins: only the last tick's minute
 * shows it was crossed, and the shop went on open all day */
export const hoursEndBy = (seen: number | null, was: number, now: number) => hoursEnd(was, now) || (seen !== null && hoursEnd(seen, now))
/**
 * Deep night (深夜, the owner's): from midnight till the sky lightens (05:00, game/clock's dawn): the staff tire faster (data/staff's
 * LATE_TIRE, but for the night owls), and they order more (data/guests' LATE_MORE); who comes in is by the part of the night (data/guests'
 * crowdPart and comesAt, item 377).
 */
export const LATE_FROM = 0
export const LATE_TO = 5 * 60
export const isLate = (minute: number) => {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return m >= LATE_FROM && m < LATE_TO
}
/** (item 2008, the owner's 「營業結束前1H會禁止內用」) how long before closing nobody more's sat down to eat in, only takeaways and deliveries from then: 01:30, the shop run by hand or on its own
 * alike (on its own it had stopped half an hour sooner since item 1965: from coming in to going out is two hours of the night) */
export const LAST_CALL_MIN = 60
/** (item 2008, his 「營業結束前0.5H會禁止外帶or外送餐點服務」) and how long before it nothing more's taken at all, to take away or to deliver: 02:00 */
export const TAKE_STOP_MIN = 30
export const lastCall = (minute: number, lead = LAST_CALL_MIN) => {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return inHours(m) && ((CLOSE_AT - m + 1440) % 1440) <= lead
}
/** whether an order to take away, or a delivery, is still taken at this minute */
export const takesAway = (minute: number) => inHours(minute) && !lastCall(minute, TAKE_STOP_MIN)
/** the half hour between the two, with nothing else to be had: those come for a takeaway or a delivery come the more often in it (the owner's; game/guests/takeout) */
export const onlyAway = (minute: number) => lastCall(minute) && takesAway(minute)
/** whether a customer's let in to sit down and eat at this minute: in the hours, before the last orders */
export const seatsOpen = (minute: number) => inHours(minute) && !lastCall(minute)
/** how many minutes after its hour something happened (the shop opened after OPEN_AT, shut after CLOSE_AT; before it, less than 0), the
 * day's clock going round: the nearer way, within twelve hours either side (the owner's, 2026-11-10: the day's sheet says how late) */
export const lateBy = (hour: number, at: number) => {
  const d = ((((Math.round(at) - hour) % 1440) + 1440) % 1440)
  return d > 720 ? d - 1440 : d
}
/** "HH:MM" read back as minutes from midnight (null if it isn't one) */
export const minutesOf = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
/** the hours as they read: 16:30–02:30 */
export const hoursText = () => `${hm(OPEN_AT)}–${hm(CLOSE_AT)}`
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
/**
 * The staff's pay through the day as Japan's labour law has it (the owner's, 2026-11-16: the shop's in Osaka, data/story; item 1975, his 「基本工時為8H，員工價格請參考日本厚生勞動省」:
 * 労働基準法第 32、37 条; 厚生労働省「確かめよう労働条件」Q&A「残業、早出や休日出勤による割増賃金のチェック方法を教えてください。」,
 * https://www.check-roudou.mhlw.go.jp/qa/roudousya/chingin/q3.html, looked up 2026-12-26): a quarter more for the hours past eight in the day's work (時間外労働), a quarter more
 * for the hours between 22:00 and 05:00 (深夜労働), half more for both at once. A day's work is what they've been in for so far, the getting ready before the doors open and the
 * closing up with it, the break taken out of the middle not (休憩, 第 34 条: game/staff/mealBreak): one on the early shift, in from about 15:45 and off home at 00:30 with 45 minutes out
 * for a meal, has done eight hours and no more.
 * (Not counted: the week's forty hours (five nights of eight, game/staff/rotaPlan's NIGHTS_MOST, are just them); the month's overtime past sixty hours at half more: a manager's two
 * nights a week of four hours over come to about thirty-five.)
 */
export const PAY = { day: 8 * 60, over: 0.25, nightFrom: 22 * 60, nightTo: 5 * 60, night: 0.25 } as const
/** whether this minute of the day is the night's (深夜: 22:00 to 05:00) */
export const isNightWork = (minute: number) => {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return m >= PAY.nightFrom || m < PAY.nightTo
}
/** (item 1975) the getting ready before the doors open is work and paid as it is: up to so many minutes of it, from each one's own clocking in. (Item 1965: an hour, the kitchen's cook in
 * before all the rest, up to 56 minutes ahead of the doors: with 45 the last of it was for nothing) */
export const PREP_PAID = 60
/** and what the roster's estimates count on for it (game/staff/rotaPlan): as much as most of them come to */
export const PREP_PLAN = 45
/** what an hour's pay is multiplied by at this minute of the day, `worked` minutes into the day's work: 1, 1.25 or 1.5 */
export const payRate = (minute: number, worked: number) => 1 + (worked > PAY.day ? PAY.over : 0) + (isNightWork(minute) ? PAY.night : 0)
/** what the staff on duty (`perHour`: their hourly wages together) are paid for `minutes` of the shop's clock at this minute of the day,
 * `worked` minutes into the day's work: the pay, and of it the two premiums apart (over eight hours, the night's), for the books */
export function payFor(perHour: number, minutes: number, minute: number, worked: number) {
  const base = (perHour * minutes) / 60
  const over = worked > PAY.day ? base * PAY.over : 0, night = isNightWork(minute) ? base * PAY.night : 0
  return { pay: base + over + night, over, night }
}
/**
 * What the staff on duty are paid for the `minutes` of the shop's clock up to `now` (the game's minutes from day 0), each by their own
 * clocking in (item 336, the owner's, 2026-11-18: 「員工扣薪水是算時薪嗎?沒來上班也扣?」: everyone on the day's shift was paid from the moment
 * the shop opened, those who live out and came in at the door a while later as well): `since` when they came in to their place (none: not
 * in yet, nothing), `gone` once they've gone home; their own eight hours counted from their own coming in; one in part way through the
 * minutes paid only for the part since. (Item 1975) `paid`: how many minutes they've been paid for today so far, their day's work by now (the break in it, out of the shop, no
 * part of it); none yet and in before these minutes, the getting ready's paid for with the first of them (PREP_PAID at the most)
 */
export function crewPay(crew: readonly { wage: number; since?: number; gone?: boolean; paid?: number }[], minutes: number, now: number) {
  const minute = ((now % 1440) + 1440) % 1440
  let pay = 0, over = 0, night = 0
  // (item 1468: and each one's, in the crew's order: what they were paid and for how many of the minutes, for the day's sheet)
  const each: Paid[] = []
  for (const w of crew) {
    if (w.since === undefined || w.gone || w.since >= now) { each.push(UNPAID); continue }
    const before = w.paid ? 0 : Math.min(PREP_PAID, Math.max(0, now - minutes - w.since)), min = Math.min(minutes, now - w.since) + before
    const p = payFor(w.wage, min, minute, (w.paid ?? 0) + min)
    pay += p.pay; over += p.over; night += p.night
    each.push({ pay: p.pay, min, over: p.over, night: p.night, overMin: p.over > 0 ? min : 0, nightMin: p.night > 0 ? min : 0, from: w.since, to: now })
  }
  return { pay, over, night, each }
}
/** what one of the staff was paid and for how many of the shop's minutes; (item 1860, for their own sheet) of the pay, the two premiums, the
 * minutes each was for, when they came in to their place and the last minute they were paid for (the game's, from day 0); (item 1975) `rest`, the minutes out of the shop between
 * two of those paid, their break: not paid */
export type Paid = { pay: number; min: number; over: number; night: number; overMin: number; nightMin: number; from: number; to: number; rest?: number
  /** (item 1992, game/staff/drinkTab) drinks of the shop's on their own account today, and what they come to, off this pay */
  tabs?: number; tab?: number }
const UNPAID: Paid = Object.freeze({ pay: 0, min: 0, over: 0, night: 0, overMin: 0, nightMin: 0, from: 0, to: 0 })
/**
 * (item 1468, the owner's 「記得要當天上班才會支薪」, 2026-12-11: item 336's again) The day's pay kept one by one, as it's paid (crewPay's
 * `each`, the crew's `ids` in its order): a new business `day` begun afresh, only those paid anything kept
 */
export function tallyPay(book: { day: number; each: Map<string, Paid> }, day: number, ids: readonly string[], each: readonly Paid[]) {
  if (book.day !== day) { book.day = day; book.each.clear() }
  for (let i = 0; i < ids.length; i++) {
    const e = each[i]
    if (!e || e.pay <= 0) continue
    const was = book.each.get(ids[i])
    if (was) {
      was.pay += e.pay; was.min += e.min; was.over += e.over; was.night += e.night
      was.overMin += e.overMin; was.nightMin += e.nightMin
      // (in again since the last of them: out for the while between)
      if (e.from > was.to) was.rest = (was.rest ?? 0) + e.from - was.to
      was.to = e.to
    } else book.each.set(ids[i], { ...e })
  }
}
/** the day's pay as the closing sheet tells it, of those taken on (`hired`): how many were paid (in that day), their hours together, and how
 * many weren't (off on the rota, or never came in): paid nothing */
export function paidSheet(each: ReadonlyMap<string, Paid>, hired: readonly string[]) {
  let n = 0, min = 0
  for (const id of hired) {
    const e = each.get(id)
    if (e && e.pay > 0) { n++; min += e.min }
  }
  return { n, hours: min / 60, off: hired.length - n }
}

