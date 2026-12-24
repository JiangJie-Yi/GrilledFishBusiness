import { expect } from 'vitest'
import { ownerName } from '@/data/owner'
import { feature, scenario } from './bdd'

feature('老闆的名字', () => {
  scenario<{ saved: string | null }>('老闆叫聞野', ({ given, then, and }) => {
    given('一間新開的店，沒有另外取名字', (w) => { w.saved = null })
    then('名片上是「聞野」', (w) => { expect(ownerName(w.saved, 'zh')).toBe('聞野') })
    and('以前的存檔只寫「老闆」的，也是「聞野」', () => { expect(ownerName('老闆', 'zh')).toBe('聞野') })
    and('英文介面寫 Kikuno', () => { expect(ownerName('聞野', 'en')).toBe('Kikuno') })
    and('自己取過名字的，照自己的', () => { expect(ownerName('阿龍', 'ja')).toBe('阿龍') })
  })
})
