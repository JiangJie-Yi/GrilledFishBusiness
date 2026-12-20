import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KITCHEN_DISHES } from '@/data/kitchenDishes'
import { allPacked, boxFor, packOf, PULP_SAYS, PULP_TIERS, pulpTierFor, settleTiers } from '@/game/guests/takeoutPack'
import { tipIn } from '@/data/tipText'

// (item 1780, the owner's 「做為不同種類便當的樣式，比方說玉子燒、小菜類..」)
feature('外帶的菜裝在哪個盒子', () => {
  scenario('烤的進杉木折箱、廚房做的進紙餐盒、味噌湯進湯杯', ({ then, and }) => {
    then('烤魚、烤串、飯糰放杉木折箱', () => {
      expect(boxFor('Saury')).toBe('cedar')
      expect(boxFor('Mackerel')).toBe('cedar')
      expect(boxFor('Onigiri')).toBe('cedar')
    })
    and('玉子燒、炸物、手卷、小菜放紙餐盒', () => {
      for (const id of ['Tamagoyaki', 'Omurice', 'Fries', 'Tempura', 'HandRoll', 'Edamame', 'Hiyayakko', 'Tsukemono']) expect(boxFor(id), id).toBe('pulp')
    })
    and('味噌湯照舊裝自己的湯杯，蛋花湯不外帶', () => {
      expect(boxFor('MisoSoup')).toBe('cup')
      expect(boxFor('EggDropSoup')).toBeNull()
    })
    and('爐子、油炸台、砧板的菜除了蛋花湯都有紙餐盒', () => {
      expect(KITCHEN_DISHES.filter((d) => boxFor(d.id) !== 'pulp').map((d) => d.id)).toEqual(['EggDropSoup'])
    })
  })

  scenario('一張單有烤魚也有玉子燒：杉木盒裝魚、紙餐盒裝玉子燒', ({ given, when, then, and }) => {
    given('外帶點了秋刀魚、鯖魚、玉子燒、味噌湯', (w) => { w.orders = ['Saury', 'Mackerel', 'Tamagoyaki', 'MisoSoup'] })
    when('分盒', (w) => { w.pack = packOf(w.orders) })
    then('杉木盒放兩條魚', (w) => { expect(w.pack.cedar).toBe(2) })
    and('紙餐盒放玉子燒', (w) => { expect(w.pack.pulp).toBe('Tamagoyaki') })
  })

  scenario('只點玉子燒的外帶：沒有杉木盒，等紙餐盒蓋好才算裝好', ({ given, then, and, but }) => {
    given('一張只有玉子燒的單', (w) => { w.o = { items: packOf(['Tamagoyaki']).cedar, packed: 0, pulp: 'Tamagoyaki', pulpIn: false } })
    then('杉木盒一塊都不用放', (w) => { expect(w.o.items).toBe(0) })
    and('紙餐盒還沒蓋上：還不能拿出去', (w) => { expect(allPacked(w.o)).toBe(false) })
    but('蓋上扣好就能拿', (w) => { expect(allPacked({ ...w.o, pulpIn: true })).toBe(true) })
  })

  scenario('兩個盒子都裝好才一起拿出去', ({ given, then, but }) => {
    given('魚放好了，紙餐盒還沒蓋', (w) => { w.o = { items: 2, packed: 2, pulp: 'Fries', pulpIn: false } })
    then('還不能拿', (w) => { expect(allPacked(w.o)).toBe(false) })
    but('沒有紙餐盒的單，魚放好就能拿（跟以前一樣）', () => { expect(allPacked({ items: 2, packed: 2 })).toBe(true) })
  })

  scenario('紙餐盒在備餐檯上疊，最多三層、不懸空', ({ then, and }) => {
    then('新的一盒放在最低的空層', () => {
      expect(pulpTierFor([])).toBe(0)
      expect(pulpTierFor([0])).toBe(1)
      expect(pulpTierFor([1])).toBe(0)
      expect(pulpTierFor([0, 1])).toBe(2)
    })
    and(`滿 ${PULP_TIERS} 層就不再往上疊`, () => { expect(pulpTierFor([0, 1, 2])).toBe(-1) })
    and('下面的被拿走，上面的照順序往下補，中間不留空', () => {
      expect(settleTiers([1, 2])).toEqual([0, 1])
      expect(settleTiers([2, 0])).toEqual([1, 0])
      expect(settleTiers([0, 2])).toEqual([0, 1])
    })
  })

  scenario('滑鼠指到紙餐盒，中日英都說得出它是什麼、誰裝的', ({ then, and }) => {
    then('中文', () => { expect(PULP_SAYS.title).toBe('外帶紙餐盒') })
    and('日文', () => {
      expect(tipIn(PULP_SAYS.title, 'ja')).toBe('持ち帰り用の紙容器')
      expect(tipIn(PULP_SAYS.hint, 'ja')).toBe('玉子焼き、揚げ物、手巻き、小鉢の持ち帰りはこれに詰める｜三番手が詰めて蓋を留め、弁当と一緒に袋に入れてお客さんへ')
    })
    and('英文', () => {
      expect(tipIn(PULP_SAYS.title, 'en')).toBe('Takeaway pulp box')
      expect(tipIn(PULP_SAYS.hint, 'en')).toBe('Tamagoyaki, fried food, hand rolls and small plates go out in these｜The third cook packs it and snaps it shut; it goes in the bag with the bento')
    })
  })
})
