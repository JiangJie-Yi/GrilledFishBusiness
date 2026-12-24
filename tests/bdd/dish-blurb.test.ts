import { expect } from 'vitest'
import { DISHES } from '@/data/menu'
import { dishBlurb, FOOD_BLURB, SEASON_BLURB } from '@/data/dishBlurb'
import { offMenu } from '@/game/kitchen/menuMix'
import { feature, scenario } from './bdd'

/** (item 1900, the owner's 「菜單與食譜顯然有重疊，看要不要整合一下，然後食物旁可以有些說明…字數不用太多，清晰即可」) the kitchen's one list of its dishes */
feature('廚房的菜單：每道菜一句說明，同一道菜不列兩次', () => {
  const foods = DISHES[0].items.filter((x) => !(x as { includes?: object }).includes).map((x) => x.id)
  scenario('每種食材都有說明，三種語言都有，不長', ({ given, then, and }) => {
    given('菜單上所有的食材', () => { expect(foods.length).toBeGreaterThan(40) })
    then('每一種都寫了中、日、英三句', () => { for (const id of foods) for (const lang of ['zh', 'ja', 'en'] as const) expect(dishBlurb({ id, dabs: [] }, lang), id).not.toBe('') })
    and('中文連同調味不超過三十個字', () => { for (const id of foods) for (const s of Object.keys(SEASON_BLURB) as (keyof typeof SEASON_BLURB)[]) expect(dishBlurb({ id, dabs: [s] }, 'zh').length, id).toBeLessThanOrEqual(30) })
    and('沒有寫了卻用不到的', () => { for (const id of Object.keys(FOOD_BLURB)) expect(foods, id).toContain(id) })
  })
  scenario('說明跟著調味走', ({ then, and }) => {
    then('一種調味，說它怎麼加上去', () => { expect(dishBlurb({ id: 'Salmon', dabs: ['miso'] }, 'zh')).toBe('厚切鮭魚烤出焦邊，肉嫩多汁，抹上味噌，烤得焦甜。') })
    and('兩種以上，一樣一個詞', () => { expect(dishBlurb({ id: 'Nodoguro', dabs: ['salt', 'yuzu'] }, 'zh')).toBe('白肉魚中的極品，油脂甘甜、皮香酥，撒海鹽、配柚子胡椒。') })
    and('沒加調味，只說食材', () => { expect(dishBlurb({ id: 'Edamame', dabs: [] }, 'zh')).toBe('鹽水煮毛豆，先來一盤下酒。') })
  })
  scenario('菜單與食譜合成一份：上了菜單的不再列在未上架', ({ given, when, then }) => {
    given('廚房會做三道菜，菜單上有兩道', (w) => { w.known = [{ key: 'a' }, { key: 'b' }, { key: 'c' }]; w.menu = [{ key: 'b' }, { key: 'a' }] })
    when('看未上架的', (w) => { w.off = offMenu(w.known, w.menu) })
    then('只有還沒上的那一道', (w) => { expect(w.off).toEqual([{ key: 'c' }]) })
  })
})
