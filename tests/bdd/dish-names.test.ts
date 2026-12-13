import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { partEn, partName } from '@/data/recipes'

feature('菜名', () => {
  scenario('英文菜名不會說兩次「烤」', ({ given, then, and }) => {
    given('一樣英文名稱本身就帶 Grilled 的食材（年糕：Grilled Mochi）', (w) => { w.item = { name: '年糕', ja: '餅', en: 'Grilled Mochi' } })
    then('菜單上的英文副標只有一個 Grilled', (w) => {
      const s = partEn((w.item as { en: string }).en, ['soy', 'milk'])!
      expect(s).toBe('Soy Grilled Mochi with Condensed Milk')
    })
    and('廚房說的英文菜名也只有一個 grilled', (w) => {
      const s = partName(w.item as { name: string; en: string }, '年糕', 'NetMochi', ['soy', 'milk'], 'en')
      expect(s.match(/grilled/gi)?.length).toBe(1)
    })
  })

  scenario('英文菜名不會把調味說兩次', ({ when, then, and }) => {
    when('醬油與味噌烤的醬油飯糰（Soy Onigiri）', (w) => {
      w.name = partName({ name: '飯糰', en: 'Soy Onigiri' }, '飯糰', 'Onigiri', ['soy', 'miso'], 'en')
    })
    then('只有一個 soy', (w) => { expect((w.name as string).match(/soy/gi)?.length).toBe(1) })
    and('沒加醬油時照原名', () => {
      expect(partName({ name: '飯糰', en: 'Soy Onigiri' }, '飯糰', 'Onigiri', ['salt'], 'en')).toBe('Salt grilled soy onigiri')
    })
  })

  scenario('日文菜名照調味排在前面', ({ when, then }) => {
    when('醬油與檸檬烤的秋刀魚', (w) => { w.name = partName({ name: '秋刀魚', ja: '秋刀魚' }, '秋刀魚', 'Saury', ['soy', 'lemon'], 'ja') })
    then('是「…焼き秋刀魚」', (w) => { expect(w.name).toMatch(/焼き秋刀魚$/) })
  })

  scenario('日文菜名不會說兩次「焼き」（第 1599 項）', ({ given, then, and }) => {
    given('日文名稱本身就是烤的食材（紅蘿蔔：人参焼き、茄子：焼きなす、大蔥：ねぎ焼き）', (w) => {
      w.carrot = { name: '烤紅蘿蔔', ja: '人参焼き' }; w.eggplant = { name: '烤茄子', ja: '焼きなす' }; w.negi = { name: '烤大蔥', ja: 'ねぎ焼き' }
    })
    then('什麼都沒加時就是它本來的名字', (w) => {
      expect(partName(w.carrot as { name: string; ja: string }, '紅蘿蔔', 'Carrot', [], 'ja')).toBe('人参焼き')
      expect(partName(w.eggplant as { name: string; ja: string }, '茄子', 'Eggplant', [], 'ja')).toBe('焼きなす')
    })
    and('加了調味，調味與一個「焼き」在前面，後面是食材', (w) => {
      expect(partName(w.carrot as { name: string; ja: string }, '紅蘿蔔', 'Carrot', ['salt'], 'ja')).toBe('塩焼き人参')
      expect(partName(w.eggplant as { name: string; ja: string }, '茄子', 'Eggplant', ['soy'], 'ja')).toBe('醤油焼きなす')
      expect(partName(w.negi as { name: string; ja: string }, '大蔥', 'Negi', ['salt', 'shichimi'], 'ja')).toBe('塩・七味焼きねぎ')
    })
    and('不論加了什麼，「焼き」只有一個', (w) => {
      for (const it of [w.carrot, w.eggplant, w.negi] as { name: string; ja: string }[])
        for (const dabs of [[], ['salt'], ['soy', 'lemon']] as ('salt' | 'soy' | 'lemon')[][])
          expect(partName(it, it.name, 'x', dabs, 'ja').match(/焼き/g)?.length).toBe(1)
    })
    and('本來的名字沒有「焼き」的照舊（餅：焼き餅）', () => {
      expect(partName({ name: '年糕', ja: '餅' }, '年糕', 'NetMochi', [], 'ja')).toBe('焼き餅')
    })
  })
})
