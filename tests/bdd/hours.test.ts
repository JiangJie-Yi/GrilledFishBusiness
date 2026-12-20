import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLOSE_AT, OPEN_AT, PAY, crewPay, dayPay, hoursBegin, hoursEnd, hoursEndBy, hoursText, inHours, isLate, isNightWork, lateBy, minutesOf, paidSheet, payFor, payRate, tallyPay, type Paid } from '@/game/world/hours'

const at = (h: number, m = 0) => h * 60 + m

feature('固定營業時間 16:30–04:30（12 小時）與深夜模式', () => {
  scenario('只有營業時間內能開店，跨過午夜', ({ then, and, but }) => {
    then('16:30 到午夜都在營業', () => { expect(inHours(at(16, 30))).toBe(true); expect(inHours(at(20))).toBe(true); expect(inHours(at(23, 59))).toBe(true) })
    and('午夜到 04:29 也在營業', () => { expect(inHours(at(0, 0))).toBe(true); expect(inHours(at(4, 29))).toBe(true) })
    but('04:30 起到 16:29 不營業', () => { expect(inHours(at(4, 30))).toBe(false); expect(inHours(at(10))).toBe(false); expect(inHours(at(16, 29))).toBe(false) })
  })
  scenario('時鐘走過 16:30 開門、走過 04:30 打烊', ({ then, and }) => {
    then('16:29 → 16:30 是開門的那一刻', () => { expect(hoursBegin(at(16, 29), at(16, 30))).toBe(true); expect(hoursEnd(at(16, 29), at(16, 30))).toBe(false) })
    and('04:29 → 04:30 是打烊的那一刻', () => { expect(hoursEnd(at(4, 29), at(4, 30))).toBe(true) })
    and('營業中一分鐘一分鐘走不會重複觸發', () => { expect(hoursBegin(at(20), at(20, 1))).toBe(false); expect(hoursEnd(at(20), at(20, 1))).toBe(false) })
  })
  scenario('時鐘被直接設過 04:30（夜裡按時鐘的天色鈕跳到天亮、後台跳時間）也照樣打烊（第 1791 項）', ({ given, then, and, but }) => {
    given('上一刻走完是 19:00，兩刻之間時鐘被設到隔天 05:00，這一刻從 05:00 走到 05:01', () => {})
    then('這一刻要打烊', () => { expect(hoursEndBy(at(19), at(5), at(5, 1))).toBe(true) })
    but('只看這一刻自己的開頭（05:00 → 05:01）看不出來', () => { expect(hoursEnd(at(5), at(5, 1))).toBe(false) })
    and('從 03:00 設到 05:00 也一樣', () => { expect(hoursEndBy(at(3), at(5), at(5, 1))).toBe(true) })
    and('第一刻（還沒有上一刻）照舊：04:29 → 04:30 打烊，05:00 → 05:01 不會', () => {
      expect(hoursEndBy(null, at(4, 29), at(4, 30))).toBe(true)
      expect(hoursEndBy(null, at(5), at(5, 1))).toBe(false)
    })
    and('營業中一分鐘一分鐘走、打烊後再跳時間都不會觸發', () => {
      expect(hoursEndBy(at(20), at(20), at(20, 1))).toBe(false)
      expect(hoursEndBy(at(5), at(6, 30), at(6, 31))).toBe(false)
    })
  })
  scenario('過了午夜 12 點進入深夜模式，到天亮（05:00）', ({ then, and, but }) => {
    then('00:00 起是深夜', () => { expect(isLate(at(0))).toBe(true); expect(isLate(at(3, 30))).toBe(true); expect(isLate(at(4, 59))).toBe(true) })
    but('23:59 還不是', () => { expect(isLate(at(23, 59))).toBe(false) })
    and('05:00 天亮就結束', () => { expect(isLate(at(5))).toBe(false) })
  })
  scenario('營業時間的寫法', ({ then }) => {
    then('寫成 16:30–04:30', () => { expect(hoursText()).toBe('16:30–04:30') })
  })
})

feature('打烊結算寫出晚了多久開、多久結束（店主要的，2026-11-10）', () => {
  scenario('照 16:30 開店、04:30 打烊算', ({ then, and }) => {
    then('16:34 開店是晚 4 分鐘', () => { expect(lateBy(OPEN_AT, at(16, 34))).toBe(4) })
    and('05:30 結束是晚 60 分鐘（過了午夜也算對）', () => { expect(lateBy(CLOSE_AT, at(5, 30))).toBe(60) })
    and('04:20 就關是提早 10 分鐘', () => { expect(lateBy(CLOSE_AT, at(4, 20))).toBe(-10) })
    and('晚到半夜才開也是晚，不是提早', () => { expect(lateBy(OPEN_AT, at(0, 10))).toBe(460) })
    and('時間字串讀得回來', () => { expect(minutesOf('05:30')).toBe(at(5, 30)); expect(minutesOf('x')).toBeNull() })
  })
})

feature('員工的薪水照日本的勞動基準法（店在大阪，店主 2026-11-16）', () => {
  // (opened at 16:30: worked minutes are those since then)
  const since = (h: number, m = 0) => ((at(h, m) - OPEN_AT + 1440) % 1440)
  scenario('開店後的前段照原本的時薪', ({ then }) => {
    then('16:30 到 21:59 都是 1 倍', () => { expect(payRate(at(16, 30), 0)).toBe(1); expect(payRate(at(21, 59), since(21, 59))).toBe(1) })
  })
  scenario('晚上 22:00 到早上 05:00 是深夜，多 25%', ({ then, and }) => {
    then('22:00 是 1.25 倍', () => { expect(payRate(at(22), since(22))).toBe(1.25) })
    and('深夜是 22:00 到 04:59', () => { expect(isNightWork(at(22))).toBe(true); expect(isNightWork(at(4, 59))).toBe(true); expect(isNightWork(at(5))).toBe(false); expect(isNightWork(at(21, 59))).toBe(false) })
  })
  scenario('做滿 8 小時以後再多 25%，跟深夜一起是 1.5 倍', ({ then, and }) => {
    then('16:30 開店，00:30 剛滿 8 小時還是 1.25 倍', () => { expect(payRate(at(0, 30), since(0, 30))).toBe(1.25) })
    and('00:31 起是 1.5 倍', () => { expect(payRate(at(0, 31), since(0, 31))).toBe(1 + PAY.over + PAY.night) })
    and('收店拖到 05:30：天亮了，只剩加班的 1.25 倍', () => { expect(payRate(at(5, 30), since(5, 30))).toBe(1.25) })
  })
  scenario('工資照店裡的時鐘算：做一小時就付一小時', ({ when, then, and }) => {
    when('時薪加起來 NT$1,000 的人在 18:00 做了 60 分鐘', (w) => { w.p = payFor(1000, 60, at(18), since(18)) })
    then('付 NT$1,000，沒有加給', (w) => { const p = w.p as ReturnType<typeof payFor>; expect(p.pay).toBeCloseTo(1000, 6); expect(p.over).toBe(0); expect(p.night).toBe(0) })
    and('01:00 做的 60 分鐘付 NT$1,500，加班與深夜各 NT$250', () => {
      const p = payFor(1000, 60, at(1), since(1))
      expect(p.pay).toBeCloseTo(1500, 6); expect(p.over).toBeCloseTo(250, 6); expect(p.night).toBeCloseTo(250, 6)
    })
  })
  scenario('一整天（16:30 到 04:30）的工資：12 小時，加給算進去約 14.6 小時', ({ then }) => {
    then('時薪 NT$1,000 一天付 NT$14,625', () => { expect(dayPay(1000)).toBeCloseTo(14625, 3) })
  })
})

// (item 336, the owner's, 2026-11-18: 「員工扣薪水是算時薪嗎?沒來上班也扣?」)
feature('薪水從每個人真正到店算起、離開就停（第 336 項）', () => {
  const day = (h: number, m = 0) => 1440 + at(h, m)
  scenario('還沒到店的人不算薪水', ({ given, when, then }) => {
    given('兩個人都排了今天的班，時薪 200，一個 16:30 到店，一個還在路上', (w) => {
      w.crew = [{ wage: 200, since: day(16, 30) }, { wage: 200 }]
    })
    when('17:30 算這一分鐘', (w) => { w.p = crewPay(w.crew, 1, day(17, 30)) })
    then('只付到店那個人的一分鐘', (w) => { expect(w.p.pay).toBeCloseTo(200 / 60, 6) })
  })
  scenario('到店那一刻才開始算', ({ given, when, then }) => {
    given('時薪 240 的人 16:40 到店', (w) => { w.crew = [{ wage: 240, since: day(16, 40) }] })
    when('算 16:39 到 16:41 這兩分鐘', (w) => { w.p = crewPay(w.crew, 2, day(16, 41)) })
    then('只付到店後的一分鐘', (w) => { expect(w.p.pay).toBeCloseTo(240 / 60, 6) })
  })
  scenario('下班離開就停', ({ given, when, then }) => {
    given('時薪 200 的人已經走出店門', (w) => { w.crew = [{ wage: 200, since: day(16, 30), gone: true }] })
    when('收店時再算一分鐘', (w) => { w.p = crewPay(w.crew, 1, day(28, 50)) })
    then('不再付錢', (w) => { expect(w.p.pay).toBe(0) })
  })
  scenario('加班從自己到店起滿 8 小時才算', ({ given, when, then, and }) => {
    given('一個 16:30 到店，一個 17:30 到店，時薪都 200', (w) => {
      w.crew = [{ wage: 200, since: day(16, 30) }, { wage: 200, since: day(17, 30) }]
    })
    when('00:45 算一分鐘（深夜加給兩人都有）', (w) => { w.p = crewPay(w.crew, 1, day(24, 45)) })
    then('16:30 到的已過 8 小時，有加班費', (w) => { expect(w.p.over).toBeCloseTo((200 / 60) * PAY.over, 6) })
    and('17:30 到的還沒滿 8 小時，沒有', (w) => {
      expect(w.p.pay).toBeCloseTo((200 / 60) * (1 + PAY.over + PAY.night) + (200 / 60) * (1 + PAY.night), 6)
    })
  })
})

// (item 1468, the owner's, 2026-12-11: 「記得要當天上班才會支薪」, item 336's again)
feature('當天有上班才支薪，結算單看得出付給誰（第 1468 項）', () => {
  const day = (h: number, m = 0) => 1440 + at(h, m)
  const payDay = (w: { crew: { wage: number; since?: number; gone?: boolean }[]; ids: string[]; book: { day: number; each: Map<string, Paid> } }, from: number, to: number, d = 7) => {
    for (let m = from + 1; m <= to; m++) tallyPay(w.book, d, w.ids, crewPay(w.crew, 1, m).each)
  }
  scenario('排休、排了班卻沒來的人整天都不支薪；上班的照實際的時數', ({ given, when, then, and }) => {
    given('請了四個人：甲 16:30 到店、乙 18:30 到店，丙排了今天的班卻沒來，丁今天排休（不在今天的班表上）', (w) => {
      w.ids = ['甲', '乙', '丙']
      w.crew = [{ wage: 300, since: day(16, 30) }, { wage: 300, since: day(18, 30) }, { wage: 300 }]
      w.book = { day: -1, each: new Map() }
    })
    when('從 16:30 開店，一分鐘一分鐘付到 21:30', (w) => {
      payDay(w as never, day(16, 30), day(21, 30))
      w.sheet = paidSheet(w.book.each, ['甲', '乙', '丙', '丁'])
    })
    then('結算單：當天上班 2 人，共 8 小時（甲 5、乙 3）', (w) => {
      expect(w.sheet.n).toBe(2)
      expect(w.sheet.hours).toBeCloseTo(8, 6)
    })
    and('沒上班的 2 人（丙、丁）一毛都沒有', (w) => {
      expect(w.sheet.off).toBe(2)
      expect(w.book.each.has('丙')).toBe(false)
      expect(w.book.each.has('丁')).toBe(false)
    })
    and('付出去的就是兩人的時數乘時薪（22 點前、不滿 8 小時，沒有加給）', (w) => {
      expect([...w.book.each.values()].reduce((n: number, e: Paid) => n + e.pay, 0)).toBeCloseTo(300 * 8, 6)
    })
  })
  scenario('下班走了就不再算', ({ given, when, then }) => {
    given('甲 16:30 到店，19:30 已經走出店門', (w) => {
      w.ids = ['甲']
      w.crew = [{ wage: 300, since: day(16, 30) }]
      w.book = { day: -1, each: new Map() }
      payDay(w as never, day(16, 30), day(19, 30))
      w.crew = [{ wage: 300, since: day(16, 30), gone: true }]
    })
    when('再付到 21:30', (w) => { payDay(w as never, day(19, 30), day(21, 30)) })
    then('甲只有 3 小時', (w) => { expect(paidSheet(w.book.each, ['甲']).hours).toBeCloseTo(3, 6) })
  })
  scenario('換了一天重新算，前一天的不會算到今天', ({ given, when, then }) => {
    given('第 7 天甲上了 3 小時', (w) => {
      w.ids = ['甲']
      w.crew = [{ wage: 300, since: day(16, 30) }]
      w.book = { day: -1, each: new Map() }
      payDay(w as never, day(16, 30), day(19, 30), 7)
    })
    when('第 8 天才上了 1 小時', (w) => {
      w.crew = [{ wage: 300, since: 2 * 1440 + at(16, 30) }]
      payDay(w as never, 2 * 1440 + at(16, 30), 2 * 1440 + at(17, 30), 8)
    })
    then('第 8 天的結算單只有那 1 小時', (w) => {
      expect(w.book.day).toBe(8)
      expect(paidSheet(w.book.each, ['甲']).hours).toBeCloseTo(1, 6)
    })
  })
})
