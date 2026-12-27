/**
 * Fatigue's numbers, all in one place (item 1624, the owner's 「疲勞值太快用完，再開一個fork，專門做參數調整。」): how fast the staff and the
 * owner tire at work, and how they get it back off it. What's done with them is where it always was: data/staff (tirePerHour, tireNow,
 * workFatigue, isTired), game/staff/shifts (what a run of days leaves on them), game/staff/bossStamina (the owner's, and his futon).
 * Fatigue runs from 0 (fresh) to 100; the office shows 精神, 100 less it.
 *
 * (item 1624) The hourly rate was set on 2026-11-08 for that morning's hours, 17:30 to 02:30: nine hours, no deep night, a hand of
 * stamina 75 worn out about as the shop shut. The same day the hours became 16:30 to 04:30 and the deep night came in (×1.5 from
 * midnight): some fourteen and a half of those hours' worth of a night, and the rate stayed. Those of stamina 61 to 88 were worn out
 * between 00:20 and 02:35 (item 1490's night under the auto-run, busy 91-97% of it), every one of them at 100 going home, and those on
 * both shifts a week running from 19:30 to 22:00, three to five hours after opening. Now about six tenths of it (9 / 14.6), as it was
 * meant against a night: the hands of middling stamina and up see a busy night out, the weakest (48) worn out from about 02:30, and a
 * week on both shifts tells (the average worn out from about 02:00, the weakest from midnight). Item 1624's BDD, fatigue-night, holds it.
 */
export const FATIGUE = {
  /** worn out from here (data/staff's isTired): they work and get about at half, 疲勞中 beside them, and left to themselves they may
   * nod off (game/staff/doze) (the owner's: 80 first, raised a little to 85) */
  tiredAt: 85,
  /** an hour (the game's clock) at work, busy: this, and this more for every point of stamina short of 100 (those who come to be hired
   * have 48 to 96: from 7.6 to 4.0 an hour; it was 6 and 0.12, 12.2 to 6.5) */
  busyBase: 3.7,
  perStaminaShort: 0.075,
  /** the deep night (game/world/hours' isLate, midnight to 05:00): this many times as fast (not the night owls) */
  lateTimes: 1.5,
  /** standing by with nothing to do: this share of it */
  idleShare: 0.2,
  /** off (the shop shut, their day off): shed an hour; the twelve hours from closing to opening rest anyone fully */
  restPerHour: 12,
  /** slacking at work (the stock keeper's handheld game): this share of an hour off's */
  slackRestShare: 0.35,
  /** a night's rest takes this share of the day's tiredness away, by how many days running they've worked: the first all of it, the
   * second 85%, then 80%, 75%, and from the fifth on 70% (it was 4/5, 3/4, 2/3, then 1/2); what's left is still on them at the next
   * opening; a day off and it's all gone */
  runRecover: [1, 0.85, 0.8, 0.75, 0.7] as readonly number[],
  /** the owner (game/staff/bossStamina): his stamina, on his staff's scale (a cook used to long nights); as tired as `futonAt` as the
   * shop shuts he lays his futon down in the shop, sheds `futonRest` an hour asleep on it, and gets up of himself rested to `wakeAt` */
  // (item 2008: 62, it was 80: the night's two hours shorter, and he's as worn out at the end of a busy one as before)
  boss: { stamina: 62, futonAt: 70, futonRest: 16, wakeAt: 20 },
}
