import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dutyOf, dutyWants, everTogether, nextDuty, openDay, weekSlot, withDuty, worksOn, type Rota } from '@/game/staff/shifts'
import { dutyList, TEMP_FREE, tempPay, type Hand } from '@/game/staff/handover'
import { fair } from '@/data/staff'

const at = (h: number, m = 0) => (h % 24) * 60 + m

// (item 1858, the owner's 「這樣要有個排班表，對吧?!」)
feature('七天班表：每個人每天排休、早段、晚段或整晚', () => {
  scenario('舊存檔沒有班表，照原本的 A、B 班算', ({ given, then, and }) => {
    given('一位 A 班的人、一位全勤的人', (w) => { w.a = { fatigue: 0, shift: 'A' } as Rota; w.b = { fatigue: 0, shift: 'both' } as Rota })
    then('A 班單數天整晚、雙數天休', (w) => { expect([1, 2, 3].map((d) => dutyOf(w.a, d))).toEqual(['all', 'off', 'all']) })
    and('全勤的天天整晚', (w) => { expect([1, 2, 3].map((d) => dutyOf(w.b, d))).toEqual(['all', 'all', 'all']) })
  })
  scenario('改一天，其他六天不變，一週一輪', ({ given, when, then, and }) => {
    given('一位 A 班的人，班表從第 5 天看起', (w) => { w.r = { fatigue: 0, shift: 'A' } as Rota })
    when('把第 6 天排成晚段', (w) => { w.r = withDuty(w.r, 6, 'late', 5) })
    then('第 6 天是晚段，其他天照原本的班', (w) => { expect([5, 6, 7, 8, 9, 10, 11].map((d) => dutyOf(w.r, d))).toEqual(['all', 'late', 'all', 'off', 'all', 'off', 'all']) })
    and('下一週的同一天也是晚段', (w) => { expect(dutyOf(w.r, 13)).toBe('late'); expect(weekSlot(13)).toBe(weekSlot(6)) })
  })
  scenario('點一下格子，休、早段、晚段、整晚輪流換', ({ then }) => {
    then('整晚之後回到休', () => { expect((['off', 'early', 'late', 'all'] as const).map(nextDuty)).toEqual(['early', 'late', 'all', 'off']) })
  })
  scenario('早段做到 00:30，晚段 20:30 才來，兩段在最忙的時候重疊', ({ then, and }) => {
    then('早段：從備料到 00:30', () => { expect([at(15, 40), at(20), at(24, 29), at(24, 30)].map((m) => dutyWants('early', m))).toEqual([true, true, true, false]) })
    and('晚段：20:30 起，做到打烊', () => { expect([at(15, 40), at(20, 29), at(20, 30), at(4, 40)].map((m) => dutyWants('late', m))).toEqual([false, false, true, true]) })
    and('整晚都在；休的人不來', () => { expect([at(16), at(3)].every((m) => dutyWants('all', m) && !dutyWants('off', m))).toBe(true) })
  })
  scenario('排休的那天算休息，連續上班的天數重算', ({ given, when, then }) => {
    given('連上三天的人，第 4 天排休', (w) => { w.r = withDuty({ fatigue: 20, shift: 'both', streak: 3, last: 3 } as Rota, 4, 'off') })
    when('第 4 天開店', (w) => { w.r = openDay(w.r, 4) })
    then('連續上班的天數歸零', (w) => { expect(w.r.streak).toBe(0); expect(worksOn(w.r, 4)).toBe(false) })
  })
  scenario('關係圖只連會同一天上班的人', ({ then, and }) => {
    then('A 班與 B 班從不同天', () => { expect(everTogether({ shift: 'A' }, { shift: 'B' }, 1)).toBe(false) })
    and('B 班的人排了單數天的早段，就會遇到 A 班', () => { expect(everTogether({ shift: 'A' }, withDuty({ shift: 'B' } as Rota, 3, 'early'), 1)).toBe(true) })
  })
  scenario('某一段沒人排，臨時工補上：前三天免費幫忙，之後比自己的人貴', ({ given, then, and }) => {
    const chef: Hand = { id: 'house-chef', role: 'chef' }, server: Hand = { id: 'house-server', role: 'server' }
    given('這一段只排了一位外場', (w) => { w.on = [{ id: 's1', role: 'server' }] as Hand[] })
    then('補一位二廚，外場不補', (w) => { expect(dutyList<Hand>(w.on, server, chef).map((m) => m.id)).toEqual(['s1', 'house-chef']) })
    and('第 3 天以前不收錢，第 4 天起比普通手藝的自己人貴兩成', () => {
      expect(tempPay('server', TEMP_FREE)).toBe(0)
      for (const role of ['chef', 'server'] as const) expect(tempPay(role, TEMP_FREE + 1) / fair(role, 50)).toBeCloseTo(1.2, 1)
    })
  })
})
