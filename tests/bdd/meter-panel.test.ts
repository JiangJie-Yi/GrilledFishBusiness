// (item 1874) What the meters' panels work out: today by what, yesterday kept, the last hour, the wheels, what's running for nothing.
import { expect } from 'vitest'
import { WASTE_TEXT } from '@/data/meterText'
import { againstLast, BILL_DAYS, drawOf, freshMeter, GAS_BASE, hourLog, litresIn, LOADS, meterAdd, monthBill, MONTH_BASE, nextDay, POWER_BASE, POWER_TIERS, tierNow, todayOf, wasteNow, wheelAt, type Conditions, type HourLog, type Meter } from '@/game/money/utilities'
import { feature, scenario } from './bdd'

const dry = { sink: false, m: false, f: false }
const shut: Conditions = { open: false, lights: false, fire: false, music: false, freezerSet: -20, freezerOpen: false, fridgeOpen: false }
const busy: Conditions = { ...shut, open: true, lights: true, fire: true, music: true, door: true, wcM: true, wcF: true, hood: true }

feature('電表、水表的明細（第 1874 項）', () => {
  scenario('今天是誰用的分開記，隔天開店時今天變成昨天', ({ given, when, then, and }) => {
    given('第 2 天的表，用了燈與洗碗', (w) => { w.m = meterAdd({ ...freshMeter(), day: 2, power: { lights: 9 }, kwh: 9 }, { lights: 1.5 }, { dish: 4 }).meter })
    then('今天的明細只有今天的：燈 1.5 度、洗碗加熱 0.1 度、洗碗 12 公升', (w) => {
      const by = todayOf(w.m as Meter).by!
      expect(by.power).toEqual({ lights: 1.5, 'heat:dish': 0.1 })
      expect(by.water).toEqual({ dish: 12 })
    })
    when('隔天開店', (w) => { w.n = nextDay(w.m as Meter).meter })
    then('昨天是整天的用量，今天從 0 開始', (w) => { const n = w.n as Meter; expect(n.last?.kwh).toBeCloseTo(1.6, 6); expect(todayOf(n).kwh).toBe(0) })
    and('換月的那天也留著昨天', (w) => { expect(nextDay({ ...(w.m as Meter), day: BILL_DAYS }).meter.last?.kwh).toBeCloseTo(1.6, 6) })
  })
  scenario('跟昨天比：沒有昨天就不比', ({ then, and }) => {
    then('昨天 10 度、今天 5 度是少一半', () => { expect(againstLast(5, 10)).toBeCloseTo(-0.5, 6) })
    and('第一天沒得比', () => { expect(againstLast(5, undefined)).toBeNull(); expect(againstLast(5, 0)).toBeNull() })
  })
  scenario('這個月的電費、水費與瓦斯費分開，加起來就是帳上的', ({ given, then }) => {
    given('第 1 天，用到第三段電價', (w) => { w.m = meterAdd(nextDay(freshMeter()).meter, { lights: 200 }, { flush: 100 }, { fryer: 2 }).meter })
    then('三筆加起來等於累計的帳，電費含最低電費、瓦斯費含基本費', (w) => {
      const m = w.m as Meter, b = monthBill(m)
      expect(b.power + b.water + b.gas).toBeCloseTo(m.cost, 6)
      expect(b.power).toBeGreaterThan(POWER_BASE)
      expect(b.gas).toBeGreaterThan(GAS_BASE)
      const first = monthBill(nextDay(freshMeter()).meter)
      expect(first.power).toBeCloseTo(POWER_BASE, 6)
      expect(first.power + first.gas).toBeCloseTo(MONTH_BASE, 6)
    })
  })
  scenario('單價照現在用到哪一段', ({ then, and }) => {
    then('100 度在第二段，再 20 度換下一段', () => { expect(tierNow(POWER_TIERS, 100)).toEqual({ i: 1, rate: POWER_TIERS[1].rate, left: 20 }) })
    and('剛好 120 度，下一度算第三段', () => { expect(tierNow(POWER_TIERS, 120).i).toBe(2) })
    and('再多都在最後一段', () => { expect(tierNow(POWER_TIERS, 9999).i).toBe(3) })
  })
  scenario('最近一小時的用水：超過一小時的讓掉', ({ given, when, then }) => {
    given('每分鐘 2 公升流了兩小時', (w) => { let l: HourLog = []; for (let i = 0; i < 120; i++) l = hourLog(l, 1, 2); w.l = l })
    then('最近一小時是 120 公升', (w) => { expect(litresIn(w.l as HourLog)).toBe(120) })
    when('又過了一小時沒用水（×2，一次兩分鐘）', (w) => { let l = w.l as HourLog; for (let i = 0; i < 30; i++) l = hourLog(l, 2, 0); w.l = l })
    then('變成 0', (w) => { expect(litresIn(w.l as HourLog)).toBe(0) })
  })
  scenario('錶面的字輪：最後一輪一直轉，前面的等後一輪轉過 9 才帶上去', ({ then, and }) => {
    then('4817.65 度：十分位在 6 與 7 中間，個位停在 7', () => { expect(wheelAt(4817.65, 0.1, true)).toBeCloseTo(6.5, 4); expect(wheelAt(4817.65, 1)).toBe(7) })
    and('4817.95 度：個位走到 7 與 8 中間', () => { expect(wheelAt(4817.95, 1)).toBeCloseTo(7.5, 4) })
    and('千位是 4、萬位是 0', () => { expect(wheelAt(4817.95, 1000)).toBe(4); expect(wheelAt(4817.95, 1e4)).toBe(0) })
  })
  scenario('可以省的：只說真的白白開著的', ({ then, and }) => {
    then('營業中生著火，什麼都不算浪費', () => { expect(wasteNow(busy, dry)).toEqual([]) })
    and('打烊只剩冰箱時也沒有', () => { expect(wasteNow(shut, dry)).toEqual([]) })
    and('火熄了排煙機還開著：省一台排煙機的電', () => { expect(wasteNow({ ...busy, fire: false }, dry)).toEqual([{ id: 'hood', watts: LOADS.find((l) => l.id === 'hood')!.watts, lpm: 0 }]) })
    and('打烊後燈沒關：店內、門口、男女廁都列出來，最耗電的在前面', () => {
      expect(wasteNow({ ...shut, lights: true, door: true, wcM: true, wcF: true }, dry).map((w) => w.id)).toEqual(['lights', 'lanterns', 'wcM', 'wcF'])
    })
    and('打烊後在灶台研製（火生著）時，店內的燈不算', () => { expect(wasteNow({ ...shut, lights: true, fire: true }, dry)).toEqual([]) })
    and('冷凍櫃蓋子開著、設得太冷，兩筆加起來就是多用的', () => {
      const c = { ...shut, freezerOpen: true, freezerSet: -25 }, w = wasteNow(c, dry), f = LOADS.find((l) => l.id === 'freezer')!
      expect(w.map((x) => x.id)).toEqual(['lid', 'cold'])
      expect(w.reduce((n, x) => n + x.watts, 0)).toBeCloseTo(drawOf(f, c) - drawOf(f, shut), 6)
    })
    and('水龍頭忘了關：說每分鐘幾公升', () => { expect(wasteNow(busy, { sink: true, m: false, f: true })).toEqual([{ id: 'tap', watts: 0, lpm: 6 }, { id: 'wcTapF', watts: 0, lpm: 5 }]) })
    and('每一種都有三種語言的說法，14 px 的字在 316 px 的欄裡一行放得下', () => {
      const wide = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 14 : 7.7), 0)
      for (const t of Object.values(WASTE_TEXT)) for (const s of [...t.on, ...t.stop]) { expect(s.length).toBeGreaterThan(0); expect(wide(s), s).toBeLessThanOrEqual(316) }
    })
  })
})
