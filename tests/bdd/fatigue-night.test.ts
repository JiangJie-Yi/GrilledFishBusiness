import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { IDLE_TIRE, TIRED_AT, restPerHour, tireNow } from '@/data/staff'
import { openDay, shutDay, type Rota } from '@/game/staff/shifts'
import { FUTON_AT, FUTON_REST, WAKE_AT, bossTire, sleepsDown } from '@/game/staff/bossStamina'
import { CLOSE_AT, OPEN_AT, isLate } from '@/game/world/hours'

// (item 1624, the owner's 「疲勞值太快用完，再開一個fork，專門做參數調整。」) A business night's fatigue, minute by minute by the shop's own
// numbers (data/fatigue): from opening at 16:30 till the work's done at 02:45 (closing up after 02:30, item 2008), busy `busy` of the time and
// standing by the rest (the auto-run keeps them busy 91-97% of it: item 1490's night); off from then till the next opening.
const DONE = 1440 + CLOSE_AT + 15
const AT = (h: number, m = 0) => (h < 12 ? 1440 : 0) + h * 60 + m
const OFF_HOURS = (1440 + OPEN_AT - DONE) / 60
/** the hands who come to be hired: stamina 48 to 96 (game/staff/hiring's STATS) */
const STAMINAS = [48, 55, 61, 64, 70, 75, 80, 88, 96]
const AUTO_BUSY = 0.95
function night(stamina: number, busy: number, start = 0) {
  const w = { stamina, skills: [] }
  let f = start, tired: number | null = null
  const at: Record<number, number> = {}
  for (let m = OPEN_AT; m < DONE; m++) {
    f = Math.min(100, f + tireNow(w, isLate(m % 1440)) * (busy + (1 - busy) * IDLE_TIRE) / 60)
    at[m + 1] = f
    if (tired === null && f >= TIRED_AT) tired = m + 1
  }
  return { tired, end: f, at }
}
/** on both shifts (every night) `days` nights running: the start of the last night, and that night */
function onBoth(stamina: number, busy: number, days: number) {
  let r: Rota = { fatigue: 0, shift: 'both' }
  for (let d = 1; ; d++) {
    r = openDay(r, d)
    const n = night(stamina, busy, r.fatigue)
    if (d === days) return { start: r.fatigue, ...n }
    r = shutDay({ ...r, fatigue: n.end }, d)
    r = { ...r, fatigue: Math.max(Math.min(r.fatigue, r.floor ?? 0), r.fatigue - restPerHour * OFF_HOURS) }
  }
}

feature('疲勞：一個營業晚上的曲線（第 1624 項）', () => {
  scenario('照平常排班（A、B 輪班）的員工，開店頭四小時不會疲勞', ({ then, and }) => {
    then('每一種體力的人，一刻不停地忙到 20:30，都還差得遠', () => {
      for (const s of STAMINAS) expect(night(s, 1).at[AT(20, 30)]).toBeLessThan(TIRED_AT / 2)
    })
    and('連上一週全勤的人，20:30 也還沒累', () => {
      for (const s of STAMINAS) expect(onBoth(s, 1, 7).at[AT(20, 30)]).toBeLessThan(TIRED_AT)
    })
  })

  scenario('自動經營的晚上（九成五的時間有事做），體力 70 以上的人撐得完，最弱的也撐得到打烊（第 2008 項：十小時）', ({ then, and, but }) => {
    then('體力 70 以上的人（年輕的全部、中年的大部分）做完整晚都沒有累', () => {
      for (const s of STAMINAS.filter((x) => x >= 70)) expect(night(s, AUTO_BUSY).tired).toBeNull()
    })
    and('體力最低的（48）打烊前不會累倒，可是也快到了', () => {
      const n = night(48, AUTO_BUSY)
      expect(n.tired ?? Infinity).toBeGreaterThanOrEqual(AT(2, 30))
      expect(n.end).toBeGreaterThan(TIRED_AT - 5)
    })
    but('一刻不停的晚上，最弱的 02:00 以後才累、中等的（70）撐得完', () => {
      expect(night(48, 1).tired!).toBeGreaterThanOrEqual(AT(2))
      expect(night(70, 1).tired).toBeNull()
    })
  })

  scenario('連上好幾天沒休息（全勤）的人，收店前會疲勞，比輪班的人早累', ({ given, then, and }) => {
    given('同一位體力 75 的人，一位隔天輪班、一位全勤連上第 7 天', (w) => { w.fresh = night(75, AUTO_BUSY); w.week = onBoth(75, AUTO_BUSY, 7) })
    then('輪班的撐完整晚', (w) => { expect(w.fresh.tired).toBeNull() })
    and('全勤的開店時身上還留著前幾天的疲勞，收店前就累了', (w) => {
      expect(w.week.start).toBeGreaterThan(20)
      expect(w.week.tired).not.toBeNull()
      expect(w.week.tired).toBeLessThan(AT(4, 30))
    })
    and('但不是開店沒多久：過了午夜才累', (w) => { expect(w.week.tired).toBeGreaterThanOrEqual(AT(0)) })
    and('最弱的（48）全勤一週也是 23:00 以後才累', () => { expect(onBoth(48, AUTO_BUSY, 7).tired!).toBeGreaterThanOrEqual(AT(23)) })
  })

  scenario('睡一晚可以回滿；全勤的人休一天也回滿', ({ then, and }) => {
    then('累到 100 下班，到隔天開店已經精神飽滿', () => { expect(Math.max(0, 100 - restPerHour * OFF_HOURS)).toBe(0) })
    and('輪班的人第一天累到 100，休息一晚就沒有留下來的疲勞', () => {
      const r = shutDay({ ...openDay({ fatigue: 0, shift: 'A' }, 1), fatigue: 100 }, 1)
      expect(r.floor).toBe(0)
      expect(Math.max(Math.min(r.fatigue, r.floor ?? 0), r.fatigue - restPerHour * OFF_HOURS)).toBe(0)
    })
    and('全勤的人排休一天，連續的疲勞歸零', () => {
      let r: Rota = { fatigue: 0, shift: 'both' }
      for (let d = 1; d <= 5; d++) r = shutDay({ ...openDay(r, d), fatigue: 100 }, d)
      expect(r.floor).toBeGreaterThan(0)
      const off = openDay({ ...r, shift: 'A' }, 6)
      expect(off.floor).toBe(0)
      expect(Math.max(Math.min(off.fatigue, off.floor ?? 0), off.fatigue - restPerHour * 24)).toBe(0)
    })
  })

  scenario('老闆一刻不停忙一整晚：營業中不會累壞，收店時累到打地舖，睡到開店前精神回來', ({ given, then, and }) => {
    given('老闆從 16:30 開店起，一直有客人在等菜', (w) => {
      let f = 0
      for (let m = OPEN_AT; m < DONE; m++) {
        f = bossTire(f, 1 / 60, true, isLate(m % 1440))
        if (m + 1 === 1440 + CLOSE_AT) w.atClose = f
      }
      w.end = f
    })
    then('02:30 收店時還沒累壞', (w) => { expect(w.atClose).toBeLessThan(TIRED_AT) })
    and('收完店累到打地舖', (w) => { expect(sleepsDown(w.end)).toBe(true) })
    and('在地舖上睡，開店前就自己醒了', (w) => { expect((w.end - WAKE_AT) / FUTON_REST).toBeLessThan(OFF_HOURS) })
    and('沒那麼忙（七成的時間有人在等）的晚上，就上樓睡', () => {
      let f = 0
      for (let m = OPEN_AT; m < DONE; m++) { const late = isLate(m % 1440); f = bossTire(bossTire(f, 0.7 / 60, true, late), 0.3 / 60, false, late) }
      expect(f).toBeLessThan(FUTON_AT)
    })
  })
})
