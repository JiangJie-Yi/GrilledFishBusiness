import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PRINT_LANGS, bandAt, bandOffset, printLangOf } from '@/game/world/printLang'

feature('店門前那排桶子上的字跟著頁面的語言（第 1703 項）', () => {
  scenario('頁面的語言對到桶子印的三種語言', ({ then, and }) => {
    then('中文頁面（zh-Hant）印中文', () => { expect(printLangOf('zh-Hant')).toBe('zh') })
    and('日文頁面印日文、英文頁面印英文', () => { expect(printLangOf('ja')).toBe('ja'); expect(printLangOf('en')).toBe('en'); expect(printLangOf('en-US')).toBe('en') })
    and('沒設或不認得的語言當中文', () => { expect(printLangOf('')).toBe('zh'); expect(printLangOf(undefined)).toBe('zh'); expect(printLangOf('fr')).toBe('zh') })
  })
  scenario('同一張圖、同一個材質，換語言只是把圖往下移一段', ({ given, then, and }) => {
    given('圖上由上而下是中、日、英三段', () => { expect(PRINT_LANGS).toEqual(['zh', 'ja', 'en']) })
    then('中文不移，日文移三分之一，英文移三分之二', () => {
      expect(bandOffset('zh')).toBe(0); expect(bandOffset('ja')).toBeCloseTo(1 / 3); expect(bandOffset('en')).toBeCloseTo(2 / 3)
    })
    and('字貼在中文那段的任何一處，移過去都落在那個語言的那一段裡，不會跨到別段', () => {
      for (const lang of PRINT_LANGS) for (const v of [0.02, 0.1, 0.2, 0.31]) expect(bandAt(v, lang)).toBe(lang)
    })
  })
})
