import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bedBy, hearthText, newHearth, oldHearth, readHearth } from '@/game/kitchen/hearthKept'
import { freshBed, usedBed, wearOf } from '@/game/kitchen/hearthPrep'
import { canCookByHand } from '@/game/kitchen/mode'

// (item 2025, the owner's 「照他的擺法調整，烤法也改沒關係。然後最重要的是前置作業」)
feature('鹽床記得住：關掉網頁再開，還是昨天那一床（第 2025 項）', () => {
  scenario('整理好的鹽床，燒了一晚再存檔', ({ given, when, then, and }) => {
    given('整理好之後，火著了五小時、烤了 40 份', (w) => { w.h = { ...newHearth(), left: freshBed(), lit: 300, cooked: 40, done: 3, poured: 2, pouredOn: 3 } })
    when('存起來再讀回來', (w) => { w.back = readHearth(hearthText(w.h)) })
    then('一樣髒、一樣是第 3 天整理過的、倒過 2 袋', (w) => { expect(bedBy(w.back)).toEqual(bedBy(w.h)); expect(w.back.done).toBe(3); expect(w.back.poured).toBe(2) })
    and('隔天要整理', (w) => { expect(usedBed(bedBy(w.back))).toBe(true); expect(bedBy(w.back).crust).toBeCloseTo(wearOf(300, 40), 2) })
  })
  scenario('讀不懂的存檔不會讓爐子壞掉', ({ then, and }) => {
    then('空的、亂的：當作沒有存過', () => { for (const t of [null, '', '{', 'null']) expect(readHearth(t as string | null), String(t)).toBeNull() })
    and('缺欄位的：缺的那幾樣當作剛整理好', () => { const h = readHearth('{"left":3}'); expect(h && bedBy(h)).toEqual(freshBed()) })
    and('數字超過範圍的，收回 0 到 1', () => { const h = readHearth(hearthText({ ...newHearth(), left: { ...freshBed(), crust: 9, fill: -3 } })); if (h) for (const x of Object.values(h.left)) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1) } })
  })
  scenario('新的店、以前就在玩的店：第一天都看得到全部九步', ({ then }) => {
    then('都是用過的鹽床', () => { expect(usedBed(bedBy(newHearth()))).toBe(true); expect(usedBed(bedBy(oldHearth()))).toBe(true) })
  })
})
feature('老闆整理爐子時，誰都不能在上面烤（第 2025 項）', () => {
  scenario('沒營業、看得到灶台的視角', ({ then, but, and }) => {
    then('平常可以自己動手烤', () => expect(canCookByHand('idle' as Parameters<typeof canCookByHand>[0], 'grill')).toBe(true))
    but('他正在鏟鹽床：不行，沒有火也沒有地方插', () => expect(canCookByHand('idle' as Parameters<typeof canCookByHand>[0], 'grill', true)).toBe(false))
    and('營業中一律不行', () => expect(canCookByHand('service', 'grill')).toBe(false))
  })
})
