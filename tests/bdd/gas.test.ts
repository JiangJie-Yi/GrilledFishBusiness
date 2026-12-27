import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { coldOil, FRYER_WARM, fryerOn, GAS_BURNERS, GAS_KW, gasOver, KWH_A_M3, OIL_BAND, OIL_READY, OIL_ROOM, OIL_SET, oilStep, soupRings, soupWarms, type Oil } from '@/game/kitchen/gas'
import { emptyPot, HEAT_S, potTick, setSoup } from '@/game/kitchen/soup'
import { dialOf, freshMeter, GAS_BASE, GAS_TIERS, gasText, meterAdd, METER_START, monthBill, nextDay, tierCost, todayOf, type Meter } from '@/game/money/utilities'
import { OPEN_AT } from '@/game/world/hours'
import { YEN } from '@/data/osaka'
import { newPan, panAt } from '@/game/staff/platerActs'
import { type Pan, panPlace, PLACES } from '@/shops/grill/kitchen/stoveMoves'
import * as THREE from 'three'

const run = (o: Oil, min: number, on: boolean, down = false) => { let oil = o, lit = 0, top = -Infinity, low = Infinity; for (let k = 0; k < min; k++) { const r = oilStep(oil, 1, on, down); oil = r.oil; lit += r.lit; top = Math.max(top, oil.at); low = Math.min(low, oil.at) } return { oil, lit, top, low } }

// (item 1970, the owner's 「將湯鍋改成瓦斯爐，油炸台也是用瓦斯，並增加天然氣錶。」)
feature('廚房的瓦斯：湯鍋、油炸機、平底鍋爐照開著的時間與火力算（第 1970 項）', () => {
  scenario('湯鍋爐：關著不用瓦斯，小火保溫只開外圈，大火兩圈全開', ({ when, then, and }) => {
    when('各開一小時', (w) => { w.off = gasOver(60, { soup: 0, fryer: 0, pan: 0 }); w.low = gasOver(60, { soup: 1, fryer: 0, pan: 0 }); w.high = gasOver(60, { soup: 2, fryer: 0, pan: 0 }) })
    then('關著一點都沒有', (w) => { expect(w.off).toEqual({}) })
    and('小火一小時約 0.07 度，大火是它的五倍', (w) => { expect(w.low.soup).toBeCloseTo(GAS_KW.soup[1] / KWH_A_M3, 6); expect(w.low.soup).toBeCloseTo(0.072, 3); expect(w.high.soup / w.low.soup).toBeGreaterThan(5) })
  })
  // (item 2003, the owner's 「瓦斯開關要牽線移到櫃子下面，且能手動開關。」)
  scenario('湯鍋下面櫃子裡的瓦斯栓：關著時爐火熄掉、點不著，打開就接著燒（第 2003 項）', ({ given, when, then, and, but }) => {
    const s = { main: true, tap: true, open: true, heat: 'auto' as const, pot: { state: 'hot' as const, left: 0 } }
    given('營業中，湯在小火上保溫', () => { expect(soupRings(s)).toBe(1) })
    when('把櫃子裡的瓦斯栓關上', () => {})
    then('火就熄了，爐子自己的旋鈕開到強火也點不著', () => { expect(soupRings({ ...s, tap: false })).toBe(0); expect(soupRings({ ...s, tap: false, heat: 2 })).toBe(0) })
    and('剛下鍋的湯不會變熱，也不會少一秒', (w) => { w.pot = potTick(setSoup(), 60 * soupWarms(false, 'auto', setSoup())).pot; expect(w.pot).toEqual(setSoup()) })
    but('打開之後照原本的時間煮好', (w) => { expect(soupRings({ ...s, pot: w.pot })).toBe(1); expect(potTick(w.pot, HEAT_S * soupWarms(true, 'auto', w.pot)).hot).toBe(true) })
    and('打烊後空鍋子不點火，錶旁邊的總開關關著也不點', () => { expect(soupRings({ ...s, open: false, pot: emptyPot() })).toBe(0); expect(soupRings({ ...s, main: false })).toBe(0) })
  })
  scenario('平底鍋爐：有鍋子在上面煎才算', ({ then }) => {
    then('煎 3 分鐘約 0.013 度', () => { expect(gasOver(60, { soup: 0, fryer: 0, pan: 3 }).pan).toBeCloseTo((GAS_KW.pan * 3) / 60 / KWH_A_M3, 6) })
  })
  scenario('甩鍋時鍋底靠在爐架上：往後拉、往前送、拋起來，都不會沉進爪子裡', ({ given, when, then, and }) => {
    const WARES: { ware: Pan; of: number; foot: number }[] = [{ ware: 'fry', of: 55, foot: 0.1 }, { ware: 'square', of: 40, foot: 0.09 }, { ware: 'pot', of: 30, foot: 0.07 }]
    given('平底鍋、玉子燒鍋、雪平鍋各在爐上煮一道', (w) => { w.low = []; w.moved = 0; w.jump = 0 })
    when('從放上爐到倒出來，每 0.01 秒看一次鍋底最低的地方與他握鍋的手', (w) => {
      const p = newPan(), at = new THREE.Vector3(), q = new THREE.Quaternion(), hand = new THREE.Vector3(), was = new THREE.Vector3(), v = new THREE.Vector3()
      for (const { ware, of, foot } of WARES) {
        let low = Infinity, first = true
        for (let t = 0; t <= of; t += 0.01) {
          panPlace(ware, panAt(ware, t, of, p), at, q, hand)
          if (p.on < 0.999) { first = true; continue }
          for (let a = 0; a < 24; a++) low = Math.min(low, v.set(Math.cos((a * Math.PI) / 12) * foot, 0, Math.sin((a * Math.PI) / 12) * foot).applyQuaternion(q).add(at).y)
          if (!first) w.jump = Math.max(w.jump, was.distanceTo(hand))
          was.copy(hand); first = false
          if (ware === 'fry') w.moved = Math.max(w.moved, at.y - PLACES.burner.y)
        }
        w.low.push([ware, low - PLACES.burner.y])
      }
    })
    then('沒有一個時候鍋底低過爐架的爪子', (w) => { for (const [ware, low] of w.low) expect(low, ware).toBeGreaterThan(-0.0005) })
    and('還是真的甩起來（鍋子離爐架五公分以上）', (w) => { expect(w.moved).toBeGreaterThan(0.05) })
    and('手跟著鍋子走，沒有一下跳開', (w) => { expect(w.jump).toBeLessThan(0.02) })
  })

  scenario('油炸機：冷油開火，十幾分鐘就熱到能炸', ({ given, when, then, and }) => {
    given('油是冷的', (w) => { w.o = coldOil() })
    when(`開店前 ${FRYER_WARM} 分鐘開火`, (w) => { w.r = run(w.o, FRYER_WARM, true) })
    then('開店時已經能炸', (w) => { expect(w.r.oil.at).toBeGreaterThan(OIL_READY) })
    and('這段時間火幾乎一直開著', (w) => { expect(w.r.lit).toBeGreaterThan(10) })
  })
  scenario('溫控：熱了就關火，涼一點再點，油溫留在能炸的範圍', ({ given, when, then, and }) => {
    given('油已經熱了', (w) => { w.o = run(coldOil(), 30, true).oil })
    when('放著一小時沒炸東西', (w) => { w.r = run(w.o, 60, true) })
    then('不會一路燒上去，也不會涼掉', (w) => { expect(w.r.top).toBeLessThan(OIL_SET + 4); expect(w.r.low).toBeGreaterThan(OIL_SET - OIL_BAND - 3) })
    and('火只開兩成左右的時間', (w) => { expect(w.r.lit / 60).toBeGreaterThan(0.08); expect(w.r.lit / 60).toBeLessThan(0.3) })
    and('炸籃放下去時火開得比較久', (w) => { expect(run(w.o, 60, true, true).lit).toBeGreaterThan(w.r.lit * 1.8) })
  })
  scenario('油炸機什麼時候開著：開店前先熱油、營業中一直開、最後點餐就關', ({ then, and, but }) => {
    const s = { open: false, closing: false, minute: OPEN_AT - FRYER_WARM, crew: true }
    then('有人在準備開店時先開火熱油', () => { expect(fryerOn(s)).toBe(true); expect(fryerOn({ ...s, minute: OPEN_AT - FRYER_WARM - 1 })).toBe(false) })
    and('營業中開著', () => { expect(fryerOn({ ...s, open: true, minute: 20 * 60 })).toBe(true) })
    but('收店後、或還沒請人的店閉店時：關著', () => { expect(fryerOn({ ...s, open: true, closing: true, minute: 28 * 60 })).toBe(false); expect(fryerOn({ ...s, crew: false })).toBe(false) })
    and('關火以後油慢慢涼回室溫，不再用瓦斯', () => { const r = run({ at: OIL_SET, lit: true }, 600, false); expect(r.lit).toBe(0); expect(r.oil.at).toBeLessThan(OIL_ROOM + 1) })
  })
})

feature('天然氣錶與瓦斯費（第 1970 項）', () => {
  scenario('瓦斯費照大阪瓦斯的一般料金：每月基本費 ¥759，用得多的部分單價低一點', ({ then, and }) => {
    then('基本費換成台幣', () => { expect(GAS_BASE).toBeCloseTo(759 * YEN, 2) })
    and('頭 20 度每度 ¥174.81', () => { expect(GAS_TIERS[0].rate).toBeCloseTo(174.81 * YEN, 2) })
    and('一個月 78 度約 ¥12,485，跟大阪瓦斯自己的表算出來一樣（1,635.74 + 139.10 × 78）', () => {
      expect((GAS_BASE + tierCost(GAS_TIERS, 0, 78)) / YEN).toBeCloseTo(1635.74 + 139.1 * 78, -2)
    })
  })
  scenario('用了瓦斯：錶上的度數、今天的用量、這個月的帳都加上去，哪個爐子用多少分得出來', ({ given, when, then, and }) => {
    given('第 1 天剛開店', (w) => { w.m = nextDay(freshMeter()).meter })
    when('湯鍋小火保溫 2 小時、油炸機的火開了 20 分鐘', (w) => { w.r = meterAdd(w.m, {}, {}, gasOver(120, { soup: 1, fryer: 20, pan: 0 })) })
    then('錶上多了那些度數', (w) => { const m = w.r.meter as Meter; expect(dialOf(m).gas - METER_START.gas).toBeCloseTo((GAS_KW.soup[1] * 2 + (GAS_KW.fryer * 20) / 60) / KWH_A_M3, 6) })
    and('今天的瓦斯費就是這次的錢', (w) => { const t = todayOf(w.r.meter); expect(t.gas).toBeGreaterThan(0); expect(t.gas).toBeCloseTo(w.r.cost, 6) })
    and('分得出湯鍋與油炸機各用多少', (w) => { const by = todayOf(w.r.meter).by!.gas!; expect(Object.keys(by).sort()).toEqual(['fryer', 'soup']); expect(by.fryer).toBeGreaterThan(by.soup) })
    and('這個月的帳是基本費加上用量', (w) => { expect(monthBill(w.r.meter).gas).toBeCloseTo(GAS_BASE + w.r.cost, 6) })
    and('水錶與電錶不動', (w) => { expect(w.r.meter.kwh).toBe(0); expect(w.r.meter.m3).toBe(0) })
  })
  scenario('以前的存檔沒有瓦斯：從錶上的起始讀數、0 度接著走', ({ given, when, then }) => {
    given('第 1970 項以前的存檔', (w) => { w.m = { day: 4, kwh: 100, m3: 2, power: {}, water: {}, cost: 900, read: { kwh: 700, m3: 9 }, today: { kwh: 3, m3: 0.1, power: 20, water: 4 } } as Meter })
    when('接著營業，用了 0.5 度瓦斯', (w) => { w.r = meterAdd(w.m, {}, {}, { soup: 0.5 }) })
    then('錶從起始讀數加 0.5，其他照舊', (w) => { expect(dialOf(w.m).gas).toBe(METER_START.gas); expect(dialOf(w.r.meter).gas).toBeCloseTo(METER_START.gas + 0.5, 6); expect(w.r.meter.kwh).toBe(100) })
  })
  scenario('換一個月：帳單從 0 度起算，錶照樣往上', ({ given, when, then }) => {
    given('月底，用了 80 度', (w) => { w.m = meterAdd({ ...freshMeter(), day: 30 }, {}, {}, { fryer: 80 }).meter })
    when('隔天開店', (w) => { w.n = nextDay(w.m).meter })
    then('這個月 0 度、錶不歸零', (w) => { expect(w.n.gasM3 ?? 0).toBe(0); expect(dialOf(w.n).gas).toBeCloseTo(METER_START.gas + 80, 6) })
  })
  scenario('錶面的液晶：整數五位、小數三位', ({ then }) => {
    then('2841.35 度寫成 02841.350', () => { expect(gasText(2841.35)).toBe('02841.350') })
  })
  scenario('三個爐子都有中日英名字', ({ then }) => { then('一個不缺', () => { for (const b of GAS_BURNERS) expect([b.zh, b.ja, b.en].every((s) => s.length > 1)).toBe(true) }) })
})
