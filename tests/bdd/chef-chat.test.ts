import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dishName, understand } from '@/game/kitchen/chefChat'
import { freshIdeas, trialIdeas, type Idea } from '@/game/kitchen/research'
import { CHEF_TALK } from '@/data/chefTalk'
import { DISHES } from '@/data/menu'
import { MENU_MAX, signature, type Seasoning } from '@/data/recipes'

const shop = DISHES.find((d) => d.id === 'grilledfish')!
/** what a dish is called, whichever order its seasonings come in */
const called = (x: { id: string; dabs: Seasoning[] }) => dishName(shop, x.id, signature(x.dabs), 'zh')

feature('跟二廚說話（中、日、英都聽得懂）', () => {
  scenario('快捷鈕的三種語言意思一樣', ({ then, and }) => {
    then('一鍵生成菜單：排 10 道', () => {
      expect(understand('一鍵生成菜單 10 道', shop)).toEqual({ kind: 'menu', n: 10 })
      expect(understand('Make a 10-dish menu', shop)).toEqual({ kind: 'menu', n: 10 })
    })
    and('隨便試 3 道', () => {
      expect(understand('隨便試 3 道', shop)).toEqual({ kind: 'batch', n: 3 })
      expect(understand('Try 3 at random', shop)).toEqual({ kind: 'batch', n: 3 })
    })
    and('庫存還夠嗎', () => {
      expect(understand('庫存還夠嗎？', shop)).toEqual({ kind: 'stock' })
      expect(understand('Enough stock?', shop)).toEqual({ kind: 'stock' })
    })
    and('有什麼推薦', () => {
      expect(understand('有什麼推薦？', shop).kind).toBe('advise')
      expect(understand('Any recommendations?', shop).kind).toBe('advise')
    })
  })
  scenario('英文點一道菜', ({ then }) => {
    then('make salt-grilled corn：玉米、加鹽', () => {
      const i = understand('make salt-grilled corn', shop)
      expect(i).toEqual({ kind: 'make', id: 'GrilledCorn', dabs: ['salt'] })
    })
  })
  // (item 1155, the owner's 「這有點BUG，而且他都聽不懂」: 「我菜單要滿」 and 「都可」 were neither taken)
  scenario('說要把菜單排滿：排到菜單放得下的為止', ({ then, and }) => {
    then('「我菜單要滿」「菜單補滿」「幫我排滿」都是排到上限', () => {
      for (const said of ['我菜單要滿', '菜單補滿', '幫我排滿', 'メニューを埋めて', 'fill the menu']) {
        expect(understand(said, shop), said).toEqual({ kind: 'menu', n: MENU_MAX })
      }
    })
    and('說了幾道就排幾道，最多到上限（以前最多 20）', () => {
      expect(understand('一鍵生成菜單 20 道', shop)).toEqual({ kind: 'menu', n: 20 })
      expect(understand('一鍵生成菜單 30 道', shop)).toEqual({ kind: 'menu', n: 30 })
    })
  })
  scenario('他問「魚、肉還是蔬菜？」，回「都可」：他自己挑一道', ({ then, but }) => {
    then('都可、都行、隨你、沒差都交給他挑一道', () => {
      for (const said of ['都可', '都行', '都可以', '隨你', '沒差', 'なんでもいい', 'anything is fine']) {
        expect(understand(said, shop), said).toEqual({ kind: 'batch', n: 1 })
      }
    })
    but('「都好吃」是在誇他，不是叫他做', () => {
      expect(understand('都好吃', shop)).toEqual({ kind: 'chat', topic: 'praise' })
    })
  })
  // (item 2028, the owner's 「這個有BUG，假設是我手動key字，他不會有反應。」: 味噌烤銀鱈 was on the menu, and he went on recommending it, made it, and nothing came of it)
  scenario('問他還有什麼推薦的：不推薦已經在菜單上或試過的菜', ({ given, when, then, and }) => {
    given('菜單上有味噌烤銀鱈（味噌加醬油兩種調味）', (w) => {
      w.known = new Set([called({ id: 'Gindara', dabs: ['miso', 'soy'] })])
      expect([...(w.known as Set<string>)]).toEqual(['味噌烤銀鱈'])
    })
    when('他想還能推薦什麼', (w) => { w.ideas = freshIdeas(trialIdeas(shop), w.known as Set<string>, called) })
    then('沒有味噌烤銀鱈，不管兩種調味先放哪一種、加的是鹽還是醬油', (w) => {
      expect((w.ideas as Idea[]).map((x) => dishName(shop, x.id, x.dabs, 'zh'))).not.toContain('味噌烤銀鱈')
    })
    and('同一個名字只出現一次，其他沒做過的都還在', (w) => {
      const names = (w.ideas as Idea[]).map(called)
      expect(new Set(names).size).toBe(names.length)
      expect(names.length).toBe(new Set(trialIdeas(shop).map(called)).size - 1)
    })
  })
  scenario('做好以後說的話是真的：已經在菜單上的，不說記在「未上架」', ({ then, and }) => {
    then('菜單上沒有的：記在「未上架」', () => { expect(CHEF_TALK.zh.made('味噌烤銀鱈', 90, false)).toContain('已經記在「未上架」了') })
    and('菜單上有的：說菜單上已經有了（三種語言）', () => {
      expect(CHEF_TALK.zh.made('味噌烤銀鱈', 90, false, true)).toContain('菜單上已經有了')
      expect(CHEF_TALK.zh.made('味噌烤銀鱈', 90, false, true)).not.toContain('未上架')
      expect(CHEF_TALK.ja.made('銀だら', 90, false, true)).not.toContain('未掲載')
      expect(CHEF_TALK.en.made('black cod', 90, false, true)).not.toContain('Off menu')
    })
  })
})
