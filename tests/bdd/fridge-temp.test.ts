import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRINK_DEFAULT, DRINK_MAX, DRINK_MIN, WARM_AT, chillDrinks, driftDrinkTemp, servedWarm, stepDrinkTemp } from '@/game/stock/fridgeTemp'

feature('飲料櫃的溫度（第 615 項）', () => {
  scenario('預設 4℃，一次調一度，調不出 1～8℃', ({ then, and }) => {
    then('一開始設定在 4℃', () => { expect(DRINK_DEFAULT).toBe(4) })
    and('調冷一度、調暖一度', () => { expect(stepDrinkTemp(4, -1)).toBe(3); expect(stepDrinkTemp(4, 1)).toBe(5) })
    and('最冷 1℃、最暖 8℃', () => { expect(stepDrinkTemp(DRINK_MIN, -1)).toBe(DRINK_MIN); expect(stepDrinkTemp(DRINK_MAX, 1)).toBe(DRINK_MAX) })
  })

  scenario('門開一下下溫度只升一點；開久了櫃裡的空氣升到 10℃ 以上', ({ given, when, then, and }) => {
    given('設定 4℃，櫃裡 4℃', (w) => { w.t = 4 })
    when('門開 5 秒', (w) => { for (let i = 0; i < 50; i++) w.t = driftDrinkTemp(w.t, 4, true, 0.1) })
    then('變暖一點，還不到 10℃', (w) => { expect(w.t).toBeGreaterThan(4); expect(w.t).toBeLessThan(WARM_AT) })
    and('再開 30 秒：櫃裡的空氣超過 10℃（溫度計看得到）', (w) => {
      for (let i = 0; i < 300; i++) w.t = driftDrinkTemp(w.t, 4, true, 0.1)
      expect(w.t).toBeGreaterThan(WARM_AT)
    })
  })

  // (item 1469: a third of a night's customers minded their drink, taken out as warm as the air a restock had let in)
  scenario('補貨、拿飲料開一下門，瓶子還是冰的；門開著好幾分鐘，拿出來的飲料才不冰（第 1469 項）', ({ given, when, then, and }) => {
    const open = (w: { t: number; d: number }, s: number, isOpen: boolean) => {
      for (let i = 0; i < s * 10; i++) { w.t = driftDrinkTemp(w.t, 4, isOpen, 0.1); w.d = chillDrinks(w.d, w.t, 0.1) }
    }
    given('設定 4℃，櫃裡與飲料都是 4℃', (w) => { w.t = 4; w.d = 4 })
    when('倉儲從背面補貨，門開 40 秒', (w) => open(w, 40, true))
    then('櫃裡的空氣超過 10℃', (w) => { expect(w.t).toBeGreaterThan(WARM_AT) })
    and('飲料本身還不到 5℃，拿出來是冰的', (w) => { expect(w.d).toBeLessThan(5); expect(servedWarm(w.d)).toBe(false) })
    when('門再開著 5 分鐘', (w) => open(w, 300, true))
    then('飲料超過 10℃，拿出來不冰', (w) => { expect(servedWarm(w.d)).toBe(true) })
    when('門關上 15 分鐘', (w) => open(w, 900, false))
    then('飲料又冰了', (w) => { expect(servedWarm(w.d)).toBe(false) })
  })

  scenario('門關上後慢慢降回設定溫度', ({ given, when, then }) => {
    given('櫃裡已經 14℃', (w) => { w.t = 14 })
    when('關著 90 秒', (w) => { for (let i = 0; i < 900; i++) w.t = driftDrinkTemp(w.t, 4, false, 0.1) })
    then('回到 4℃', (w) => { expect(Math.round(w.t)).toBe(4) })
  })
})
