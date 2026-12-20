import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import type { Entry } from '@/data/recipes'
import { autoOpeningOrder, BANKRUPT_AT, restockOrder, stockBudget } from '@/game/money/economy'
import { BOND_DELTA, BOND_START, dayBond, givesNotice, owedDays } from '@/game/staff/affinity'
import { callsNightOff, creditGone, NIGHT_OFF_FROM, NIGHT_OFF_TRIES } from '@/game/staff/nightOff'
import { NIGHT_OFF_CALL, NOT_OPENED, OPEN_HOME, OWED_IN, OWED_LONG, owedLines } from '@/data/commuteLines'

const grill = DISHES.find((d) => d.id === 'grilledfish')!
const entry = (ids: string[]): Entry => ({ key: ids.join('/'), shop: 'grilledfish', name: '', ja: '', price: 100, parts: ids.map((id) => ({ id, dabs: [], name: '', ja: '' })) })
const menu = [entry(['Saury']), entry(['GrilledCorn'])]
/** a minute of the clock */
const at = (h: number, m = 0) => h * 60 + m

feature('錢見底時店不會卡死、員工不乾等，沒發薪會影響好感（第 1645 項，店主：「這邊有bug，事件就是當營運資金已經見底了，員工都會瞎等? 老闆還是再說一樣的話。這邊要怎安排?」「然後薪水發不出來員工還會來嗎?? 會不會影響好感度?」）', () => {
  scenario('店主截圖那一刻（現金 −9,974）：照現金下單什麼都買不了，店就開不了；照可進貨的額度（賒帳）下單，菜單要的料照樣補', ({ given, when, then }) => {
    const savings = -9974
    let byCash = 0, byBudget = 0
    given('冰箱空了，帳上是赤字', () => { expect(savings).toBeLessThan(0) })
    when('照現金下單，再照可進貨的額度下單', () => {
      byCash = restockOrder(grill, menu, {}, savings, 60).cost
      byBudget = restockOrder(grill, menu, {}, stockBudget(savings), 60).cost
    })
    then('照現金一樣也買不到；照額度買得到', () => {
      expect(byCash).toBe(0)
      expect(byBudget).toBeGreaterThan(0)
      expect(stockBudget(savings)).toBe(savings - BANKRUPT_AT - 1)
    })
  })

  scenario('賒帳最多賒到存款 −100,000 的收店線前，不會因為進貨就收店', ({ then, and }) => {
    then('存款 0 時可以賒 99,999；−99,500 時只剩 499；到了收店線或更低就一毛都不行', () => {
      expect(BANKRUPT_AT).toBe(-100_000)
      expect(stockBudget(0)).toBe(99_999)
      expect(stockBudget(-99_500)).toBe(499)
      expect(stockBudget(BANKRUPT_AT)).toBe(0)
      expect(stockBudget(-150_000)).toBe(0)
    })
    and('快到收店線時補的貨不會超過剩下的額度，補完存款還在線上', () => {
      const savings = -99_500, o = restockOrder(grill, menu, {}, stockBudget(savings), 60)
      expect(o.cost).toBeLessThanOrEqual(499)
      expect(savings - o.cost).toBeGreaterThan(BANKRUPT_AT)
    })
  })

  scenario('自動經營開不了店：開店半小時後、而且連續看了 8 次都開不了，才叫大家回家', ({ then, and }) => {
    then('從 17:00 起才會叫', () => {
      expect(NIGHT_OFF_FROM).toBe(at(17))
      expect(NIGHT_OFF_TRIES).toBe(8)
      expect(callsNightOff({ minute: at(16, 55), ready: false, tries: 20 })).toBe(false)
      expect(callsNightOff({ minute: at(17, 0), ready: false, tries: 8 })).toBe(true)
    })
    and('才看了 7 次（可能還在進貨、做菜單）先不叫；第 8 次才叫', () => {
      expect(callsNightOff({ minute: at(17, 30), ready: false, tries: 7 })).toBe(false)
      expect(callsNightOff({ minute: at(17, 30), ready: false, tries: 8 })).toBe(true)
    })
    and('開得了、或不在營業時間（早上 05:00）都不叫；過了半夜也照樣會叫', () => {
      expect(callsNightOff({ minute: at(19), ready: true, tries: 30 })).toBe(false)
      expect(callsNightOff({ minute: at(5), ready: false, tries: 30 })).toBe(false)
      expect(callsNightOff({ minute: at(1), ready: false, tries: 8 })).toBe(true)
    })
  })

  scenario('開不了店時分得出是不是錢的問題：連開店的貨都賒不到，就收店；只是沒有廚師，叫大家回家就好', ({ given, then, and }) => {
    let need = 0
    given('冰箱空了，開店要補的貨', () => {
      need = autoOpeningOrder(grill, menu, {}, Infinity).cost
      expect(need).toBeGreaterThan(499)
    })
    then('存款 −99,500（只剩 499 可賒）：錢不夠，收店', () => { expect(creditGone(need, stockBudget(-99_500))).toBe(true) })
    and('存款 −9,974（還能賒九萬）：不是錢的問題', () => { expect(creditGone(need, stockBudget(-9974))).toBe(false) })
    and('沒有東西要買（例如沒有廚師做菜單）：不是錢的問題', () => { expect(creditGone(0, 0)).toBe(false) })
  })

  scenario('沒開店的那晚，來了的人也算好感：帳上赤字算沒發薪 −8，白跑一趟 −2', ({ then, and }) => {
    then('帳上赤字、白跑一趟：50 → 40', () => {
      expect(BOND_DELTA.unpaid).toBe(-8)
      expect(BOND_DELTA.wasted).toBe(-2)
      expect(dayBond(BOND_START, { hours: 1.5, fatigue: 50, unpaid: true, wasted: true }).bond).toBe(40)
    })
    and('帳上不是赤字，只是白跑一趟：50 → 48；沒累（休息夠）還加 1：49', () => {
      expect(dayBond(BOND_START, { hours: 1.5, fatigue: 50, wasted: true }).bond).toBe(48)
      expect(dayBond(BOND_START, { hours: 1.5, fatigue: 10, wasted: true }).bond).toBe(49)
    })
  })

  scenario('薪水一直發不出來：員工還是會來，好感一天掉 8，大約一個禮拜就遞辭呈', ({ given, when, then }) => {
    let bond: number = BOND_START, low = 0, notice = 0
    const seen: number[] = []
    given('一個好感 50 的員工，每天上滿 8 小時、不特別累', () => { expect(bond).toBe(50) })
    when('每天收店時帳上都是赤字', () => {
      for (let d = 1; d <= 10 && !notice; d++) {
        const out = dayBond(bond, { hours: 8, fatigue: 50, unpaid: true }, low)
        bond = out.bond
        low = out.low
        seen.push(bond)
        if (givesNotice(low)) notice = d
      }
    })
    then('42、34、26、18、10、2、0，第 7 天遞辭呈', () => {
      expect(seen).toEqual([42, 34, 26, 18, 10, 2, 0])
      expect(notice).toBe(7)
    })
  })

  scenario('上班時會說薪水的事：沒發一兩天問一聲，三天以上說快撐不住；發得出來就不說', ({ then, and }) => {
    then('連續沒發的天數：沒發就加一，發得出來就歸零', () => {
      expect(owedDays(undefined, true)).toBe(1)
      expect(owedDays(1, true)).toBe(2)
      expect(owedDays(2, true)).toBe(3)
      expect(owedDays(3, false)).toBe(0)
    })
    and('照天數挑話', () => {
      expect(owedLines(0)).toBeNull()
      expect(owedLines(undefined)).toBeNull()
      expect(owedLines(1)).toBe(OWED_IN)
      expect(owedLines(2)).toBe(OWED_IN)
      expect(owedLines(3)).toBe(OWED_LONG)
      expect(owedLines(9)).toBe(OWED_LONG)
    })
    and('每種話中日英都有，而且跟平常打招呼的不一樣', () => {
      for (const pool of [OWED_IN, OWED_LONG, NIGHT_OFF_CALL, NOT_OPENED]) for (const l of ['zh', 'ja', 'en'] as const) {
        expect(pool[l].length).toBeGreaterThanOrEqual(2)
        for (const s of pool[l]) expect(OPEN_HOME[l]).not.toContain(s)
      }
      expect(OWED_IN.zh.some((s) => s.includes('薪水'))).toBe(true)
      expect(OWED_LONG.zh.some((s) => s.includes('薪水'))).toBe(true)
    })
  })
})
