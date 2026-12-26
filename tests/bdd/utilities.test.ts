import { expect } from 'vitest'
import { drawOf, energyOver, freshMeter, LOADS, meterAdd, MONTH_BASE, nextDay, POWER_BASE, POWER_TIERS, tierCost, WATER_TIERS, BILL_DAYS, dialOf, todayOf, kwhText, m3Text, METER_START, type Conditions, type Meter } from '@/game/money/utilities'
import { YEN } from '@/data/osaka'
import { feature, scenario } from './bdd'

const shut: Conditions = { open: false, lights: false, fire: false, music: false, freezerSet: -20, freezerOpen: false, fridgeOpen: false }
const busy: Conditions = { open: true, lights: true, fire: true, music: true, freezerSet: -20, freezerOpen: false, fridgeOpen: false, door: true, wcM: true, wcF: true, hood: true, fan: 2 }
const load = (id: string) => LOADS.find((l) => l.id === id)!

feature('水電：營業的消耗開支（瓦斯另外算，見 gas）', () => {
  scenario('閉店時只有冷凍、冷藏、飲料櫃、免治座溫與逃生燈在耗電', ({ given, when, then, and }) => {
    given('店關著、燈關著、沒有火、沒有音樂', (w) => { w.c = shut })
    when('看每樣東西的耗電', (w) => { w.on = LOADS.filter((l) => drawOf(l, w.c as Conditions) > 0).map((l) => l.id).sort() })
    then('只有全天候的那幾樣', (w) => { expect(w.on).toEqual(['drinks', 'exit', 'freezer', 'fridges', 'washlet']) })
    // (item 1970: the pot's own electric plate gone with it: the gas has a book of its own)
    and('瓦斯不算在用電裡，湯鍋也不再插電', () => { expect(LOADS.some((l) => /gas|soup/.test(l.id))).toBe(false) })
  })
  scenario('營業、開燈、生火、放音樂、開抽油煙機與壁扇時，排煙機、壁扇、冷氣、保溫、收銀、燈、音箱、門口燈籠、廁所燈都算進去', ({ given, when, then }) => {
    given('店開著、所有的燈都亮、火在燒、音樂在播、抽油煙機開著（第 1655 項：它有自己的開關）、壁扇開中風（第 1884 項）', (w) => { w.c = busy })
    when('算一小時的用電', (w) => { w.kwh = Object.values(energyOver(3600, w.c as Conditions)).reduce((a: number, b: number) => a + b, 0) })
    then('每一樣的瓦數加起來（約 2.26 度）', (w) => { expect(w.kwh).toBeCloseTo(LOADS.reduce((n, l) => n + l.watts, 0) / 1000, 3); expect(w.kwh).toBeCloseTo(2.257, 3) })
  })
  scenario('門口燈籠與廁所的燈只在它們自己的開關開著時耗電', ({ given, then, and }) => {
    given('閉店時', () => {})
    then('門口燈籠開著才算', () => {
      expect(drawOf(load('lanterns'), { ...shut, door: true })).toBe(load('lanterns').watts)
      expect(drawOf(load('lanterns'), { ...shut, door: false })).toBe(0)
    })
    and('男廁、女廁的燈各算各的', () => {
      expect(drawOf(load('wcM'), { ...shut, wcM: true })).toBe(load('wcM').watts)
      expect(drawOf(load('wcF'), { ...shut, wcM: true })).toBe(0)
    })
  })

  scenario('冷凍櫃設得越冷越耗電，蓋子開著加倍', ({ given, then, and }) => {
    given('冷凍櫃設 -20℃', (w) => { w.base = drawOf(load('freezer'), shut) })
    then('設 -25℃ 時多兩成', (w) => { expect(drawOf(load('freezer'), { ...shut, freezerSet: -25 })).toBeCloseTo((w.base as number) * 1.2, 5) })
    and('蓋子打開時是兩倍', (w) => { expect(drawOf(load('freezer'), { ...shut, freezerOpen: true })).toBeCloseTo((w.base as number) * 2, 5) })
  })
  scenario('電費照關西電力的從量電燈 A（店在大阪）：跨過 120 度的那幾度用下一段的單價', ({ given, when, then, and }) => {
    given('這個月已經用了 110 度', (w) => { w.from = 110 })
    when('再用 20 度', (w) => { w.cost = tierCost(POWER_TIERS, w.from as number, (w.from as number) + 20) })
    then('10 度算第二段、10 度算第三段', (w) => { expect(w.cost).toBeCloseTo(10 * POWER_TIERS[1].rate + 10 * POWER_TIERS[2].rate, 5) })
    and('第二段每度 ¥20.21 加再生能源附加費 ¥4.18，換成台幣', () => { expect(POWER_TIERS[1].rate).toBeCloseTo((20.21 + 4.18) * YEN, 2) })
    and('前 15 度在每月的最低電費裡（¥522.58），只收附加費', () => { expect(POWER_BASE).toBeCloseTo(522.58 * YEN, 2); expect(POWER_TIERS[0].rate).toBeCloseTo(4.18 * YEN, 2) })
  })
  scenario('水費照大阪市的上下水道：每立方公尺約 ¥169（20 立方公尺一個月 ¥3,388）', ({ when, then }) => {
    when('一個月用了 20 度水', (w) => { w.cost = tierCost(WATER_TIERS, 0, 20) })
    then('¥3,388 換成台幣（單價取到分）', (w) => { expect(w.cost).toBeCloseTo(3388 * YEN, 0) })
  })
  scenario('洗一個盤子用熱水：用水也用電；沖一次馬桶 6 公升', ({ given, when, then, and }) => {
    given('這個月剛開始', (w) => { w.m = freshMeter() })
    when('洗了 10 個盤子、沖了 4 次馬桶', (w) => { w.r = meterAdd(w.m as ReturnType<typeof freshMeter>, {}, { dish: 10, flush: 4 }) })
    then('用了 54 公升水', (w) => { expect((w.r as ReturnType<typeof meterAdd>).meter.m3).toBeCloseTo(0.054, 6) })
    and('熱水器用了 0.25 度電', (w) => { expect((w.r as ReturnType<typeof meterAdd>).meter.power['heat:dish']).toBeCloseTo(0.25, 6) })
  })
  scenario('廁所洗手台的水龍頭開著不關，每分鐘 5 公升；客人洗一次手 1.5 公升', ({ given, when, then, and }) => {
    given('這個月剛開始', (w) => { w.m = freshMeter() })
    when('男廁的水龍頭開了 3 分鐘，又有 4 位客人洗手', (w) => { w.r = meterAdd(w.m as ReturnType<typeof freshMeter>, {}, { wcTap: 3, handwash: 4 }) })
    then('用了 21 公升水', (w) => { expect((w.r as ReturnType<typeof meterAdd>).meter.m3).toBeCloseTo(0.021, 6) })
    and('分開記在兩項', (w) => { const r = w.r as ReturnType<typeof meterAdd>; expect(r.meter.water.wcTap).toBeCloseTo(15, 6); expect(r.meter.water.handwash).toBeCloseTo(6, 6) })
    and('要付水費', (w) => { expect((w.r as ReturnType<typeof meterAdd>).cost).toBeGreaterThan(0) })
  })
  scenario('一個月是 30 個營業日：第 31 天重新起算，再收一次每月的基本費', ({ given, when, then, and }) => {
    given(`第 ${BILL_DAYS} 天，已經用了 500 度電`, (w) => { w.m = { ...freshMeter(), day: BILL_DAYS, kwh: 500 } })
    when('隔天開店', (w) => { w.n = nextDay(w.m as ReturnType<typeof freshMeter>) })
    then('新的一個月從第 1 天、0 度開始', (w) => { const n = w.n as ReturnType<typeof nextDay>; expect(n.meter.day).toBe(1); expect(n.meter.kwh).toBe(0) })
    and('收每月的基本費（最低電費）', (w) => { expect((w.n as ReturnType<typeof nextDay>).charge).toBe(MONTH_BASE) })
  })
  scenario('新開的店第一次開店就是這個月的第 1 天，收每月的基本費', ({ given, when, then, and }) => {
    given('還沒開過店的電表', (w) => { w.m = freshMeter() })
    when('第一次開店', (w) => { w.n = nextDay(w.m as ReturnType<typeof freshMeter>) })
    then('第 1 天', (w) => { expect((w.n as ReturnType<typeof nextDay>).meter.day).toBe(1) })
    and('收每月的基本費（最低電費）', (w) => { expect((w.n as ReturnType<typeof nextDay>).charge).toBe(MONTH_BASE) })
  })
})

feature('電表與水表（第 1715、1716 項）：表上的數字跟著用電用水走，月底不歸零', () => {
  scenario('用了電和水，表上的度數照用的加上去，今天的用量與錢分開記', ({ given, when, then, and }) => {
    given('第 3 天剛開店的表', (w) => { w.m = nextDay({ ...freshMeter(), day: 2, kwh: 40, m3: 1 }).meter })
    when('用了 2 度電、洗了 10 個盤子', (w) => { w.r = meterAdd(w.m as Meter, { lights: 2 }, { dish: 10 }) })
    then('電表多 2.25 度（洗碗的熱水也算電）、水表多 30 公升', (w) => {
      const before = dialOf(w.m as Meter), after = dialOf((w.r as ReturnType<typeof meterAdd>).meter)
      expect(after.kwh - before.kwh).toBeCloseTo(2.25, 6)
      expect(after.m3 - before.m3).toBeCloseTo(0.03, 6)
    })
    and('今天的用量就是這些，電費、水費各自算，加起來是這次的錢', (w) => {
      const r = w.r as ReturnType<typeof meterAdd>, t = todayOf(r.meter)
      expect(t.kwh).toBeCloseTo(2.25, 6); expect(t.m3).toBeCloseTo(0.03, 6)
      expect(t.power + t.water).toBeCloseTo(r.cost, 6)
      expect(t.power).toBeGreaterThan(0); expect(t.water).toBeGreaterThan(0)
    })
  })
  scenario('換一個月，帳單從 0 度起算，表上的數字照樣往上', ({ given, when, then, and }) => {
    given(`第 ${BILL_DAYS} 天、表已經走了 500 度`, (w) => { w.m = meterAdd({ ...freshMeter(), day: BILL_DAYS }, { lights: 500 }).meter })
    when('隔天開店', (w) => { w.n = nextDay(w.m as Meter).meter })
    then('帳單的度數是 0', (w) => { expect((w.n as Meter).kwh).toBe(0) })
    and('表上的數字還是一樣，今天的用量從 0 開始', (w) => {
      expect(dialOf(w.n as Meter).kwh).toBeCloseTo(dialOf(w.m as Meter).kwh, 6)
      expect(todayOf(w.n as Meter).kwh).toBe(0)
    })
  })
  scenario('之前的存檔沒有表的總數：從這個月的度數接著走', ({ given, then }) => {
    given('只有這個月 120 度的舊存檔', (w) => { w.m = { ...freshMeter(), day: 5, kwh: 120, m3: 2 } })
    then('表上是起始讀數加 120 度', (w) => { expect(dialOf(w.m as Meter).kwh).toBeCloseTo(METER_START.kwh + 120, 6) })
  })
  scenario('表面上的字：電表到小數兩位，水表黑字是整的立方公尺、紅字是公升', ({ then, and }) => {
    then('電表 4817.6 度寫成 04817.60', () => { expect(kwhText(4817.6)).toBe('04817.60') })
    and('水表 1263.408 立方寫成 01263 與 408', () => { expect(m3Text(1263.408)).toEqual({ whole: '01263', litres: '408' }) })
  })
})
