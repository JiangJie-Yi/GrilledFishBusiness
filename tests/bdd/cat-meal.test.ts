import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_FISH, CAT_OFF_AT, MEAL_MOST, catFishOf, mealAsk, mealHis, mealOff, type MealKit } from '@/game/world/catMeal'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { ROAST_STAGES } from '@/data/menu'

const kit = (k: Partial<MealKit> = {}): MealKit => ({ fire: true, rod: true, clear: true, fish: 'Aji', ...k })
const stock = (s: Record<string, number>) => (id: string) => s[id] ?? 0

const stageOf = (r: number) => ROAST_STAGES.find((s) => r < s.until)!

feature('門口的貓：老闆從冷凍庫拿一條魚，現烤給牠（第 1995 項）', () => {
  scenario('真的從庫存拿一條', ({ given, then, and }) => {
    given('冷凍庫有竹筴魚 3、秋刀魚 6、沙丁魚 20', () => {})
    then('拿最多的那種整條小魚：秋刀魚', () => { expect(catFishOf(stock({ Aji: 3, Saury: 6, Iwashi: 20 }))).toBe('Saury') })
    and('一樣多就拿便宜的竹筴魚', () => { expect(catFishOf(stock({ Aji: 4, Saury: 4, ExtraFish: 4 }))).toBe('Aji') })
    and('能拿的都是菜單上的烤魚', () => { for (const id of CAT_FISH) expect(menuKindOf(id)).toBe('fish') })
  })
  scenario('冷凍庫沒有魚', ({ given, then, and }) => {
    given('一條都不剩', () => {})
    then('不會憑空變出一條', () => { expect(catFishOf(stock({ Iwashi: 0.5 }))).toBe(null) })
    and('跟貓說一聲，同一隻只說一次', () => { expect(mealAsk(kit({ fish: null }), false)).toBe('none'); expect(mealAsk(kit({ fish: null }), true)).toBe('wait') })
  })
  scenario('爐子不能用的時候先不拿', ({ given, then, and }) => {
    given('有魚', () => {})
    then('火、鐵串、爐面都好了：去拿', () => { expect(mealAsk(kit(), false)).toBe('go') })
    and('沒炭、沒乾淨的鐵串、爐上有別的東西：先等著', () => { for (const k of [{ fire: false }, { rod: false }, { clear: false }]) expect(mealAsk(kit(k), false)).toBe('wait') })
  })
  scenario('烤到剛熟就好', ({ given, then }) => {
    given('給貓的不要烤焦', () => {})
    then('起鍋時已經熟了，還沒有焦', () => { expect(CAT_OFF_AT).toBeGreaterThanOrEqual(1); expect(stageOf(CAT_OFF_AT).key).not.toBe('raw'); expect(stageOf(CAT_OFF_AT).key).not.toBe('half'); expect(stageOf(CAT_OFF_AT).key).not.toBe('burnt') })
  })
  scenario('貓走掉了', ({ given, then, and, but }) => {
    given('魚還沒烤好', () => {})
    then('還沒上火：放回去', () => { expect(mealOff('fetch', { calls: false, open: false, forS: 5 })).toBe(true); expect(mealOff('got', { calls: false, open: false, forS: 8 })).toBe(true) })
    and('已經在火上：不浪費，老闆自己吃', () => { expect(mealOff('grill', { calls: false, open: false, forS: 20 })).toBe(false); expect(mealHis('grill', false)).toBe(true) })
    but('貓還在：繼續烤給牠', () => { expect(mealOff('grill', { calls: true, open: false, forS: 20 })).toBe(false); expect(mealHis('grill', true)).toBe(false) })
  })
  scenario('店要開了，或拖太久', ({ given, then, and }) => {
    given('他還在弄', () => {})
    then('店開了就先不弄', () => { expect(mealOff('grill', { calls: true, open: true, forS: 20 })).toBe(true) })
    and('超過上限也放掉，貓不會一直等', () => { expect(mealOff('fetch', { calls: true, open: false, forS: MEAL_MOST + 1 })).toBe(true) })
  })
})
