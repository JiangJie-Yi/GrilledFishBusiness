import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dutyOf, dutyWants, everTogether, hoursFor, nextDuty, openDay, signedFor, WALK_IN, weekSlot, withDuty, worksOn, type Rota } from '@/game/staff/shifts'
import { dutyList, TEMP_FREE, tempPay, type Hand } from '@/game/staff/handover'
import { fair } from '@/data/staff'

const at = (h: number, m = 0) => (h % 24) * 60 + m

// (item 1858, the owner's 「這樣要有個排班表，對吧?!」)
feature('七天班表：每個人每天排休、早班、中班、晚班或整晚', () => {
  scenario('舊存檔沒有班表，照原本的 A、B 班算', ({ given, then, and }) => {
    given('一位 A 班的人、一位全勤的人', (w) => { w.a = { fatigue: 0, shift: 'A' } as Rota; w.b = { fatigue: 0, shift: 'both' } as Rota })
    then('A 班單數天整晚、雙數天休', (w) => { expect([1, 2, 3].map((d) => dutyOf(w.a, d))).toEqual(['all', 'off', 'all']) })
    and('全勤的天天整晚', (w) => { expect([1, 2, 3].map((d) => dutyOf(w.b, d))).toEqual(['all', 'all', 'all']) })
  })
  scenario('改一天，其他六天不變，一週一輪', ({ given, when, then, and }) => {
    given('一位 A 班的人，班表從第 5 天看起', (w) => { w.r = { fatigue: 0, shift: 'A' } as Rota })
    when('把第 6 天排成晚班', (w) => { w.r = withDuty(w.r, 6, 'late', 5) })
    then('第 6 天是晚班，其他天照原本的班', (w) => { expect([5, 6, 7, 8, 9, 10, 11].map((d) => dutyOf(w.r, d))).toEqual(['all', 'late', 'all', 'off', 'all', 'off', 'all']) })
    and('下一週的同一天也是晚班', (w) => { expect(dutyOf(w.r, 13)).toBe('late'); expect(weekSlot(13)).toBe(weekSlot(6)) })
  })
  scenario('點一下格子，休、早班、中班、晚班、整晚輪流換', ({ then }) => {
    then('整晚之後回到休', () => { expect((['off', 'early', 'mid', 'late', 'all'] as const).map(nextDuty)).toEqual(['early', 'mid', 'late', 'all', 'off']) })
  })
  // (item 1975, the owner's 「基本工時為8H」「掌櫃的上班時間會比一般員工多4H」)
  scenario('早班、中班、晚班都是 8 小時，在最忙的時候重疊；整晚是 10 小時，連備料與收店 12 小時', ({ then, and }) => {
    then('早班：從備料到 00:30', () => { expect([at(15, 40), at(20), at(24, 29), at(24, 30)].map((m) => dutyWants('early', m))).toEqual([true, true, true, false]) })
    // (item 1975: called in the walk in before the hour, and so at their place on it: the walk itself took half an hour of the game's, and the late shift was there at nine)
    and('中班：17:30 到 01:30，提早叫他，走進來剛好 17:30 到位', () => { expect([at(15, 40), at(17, 30) - WALK_IN - 1, at(17, 30) - WALK_IN, at(25, 29), at(25, 30)].map((m) => dutyWants('mid', m))).toEqual([false, false, true, true, false]) })
    and('晚班：18:30 到位，做到打烊', () => { expect([at(15, 40), at(18, 30) - WALK_IN - 1, at(18, 30) - WALK_IN, at(2, 40)].map((m) => dutyWants('late', m))).toEqual([false, false, true, true]) })
    and('走進來的時間不超過半小時', () => { expect(WALK_IN).toBeLessThanOrEqual(30) })
    and('整晚都在；休的人不來', () => { expect([at(16), at(3)].every((m) => dutyWants('all', m) && !dutyWants('off', m))).toBe(true) })
    and('長度剛好是 8、8、8、10 小時', () => { expect((['early', 'mid', 'late', 'all'] as const).map((d) => { const [a, b] = hoursFor(d)!; return (b - a) / 60 })).toEqual([8, 8, 8, 10]) })
    and('掌櫃簽的是 12 小時，其他工作都是 8 小時', () => {
      expect(signedFor('manager')).toBe(12)
      expect((['chef', 'sous', 'server', 'cashier', 'stock'] as const).map(signedFor)).toEqual([8, 8, 8, 8, 8])
    })
  })
  scenario('排休的那天算休息，連續上班的天數重算', ({ given, when, then }) => {
    given('連上三天的人，第 4 天排休', (w) => { w.r = withDuty({ fatigue: 20, shift: 'both', streak: 3, last: 3 } as Rota, 4, 'off') })
    when('第 4 天開店', (w) => { w.r = openDay(w.r, 4) })
    then('連續上班的天數歸零', (w) => { expect(w.r.streak).toBe(0); expect(worksOn(w.r, 4)).toBe(false) })
  })
  scenario('關係圖只連會同一天上班的人', ({ then, and }) => {
    then('A 班與 B 班從不同天', () => { expect(everTogether({ shift: 'A' }, { shift: 'B' }, 1)).toBe(false) })
    and('B 班的人排了單數天的早班，就會遇到 A 班', () => { expect(everTogether({ shift: 'A' }, withDuty({ shift: 'B' } as Rota, 3, 'early'), 1)).toBe(true) })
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
