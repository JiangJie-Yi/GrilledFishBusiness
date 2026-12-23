import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { escTop } from '@/game/system/escOrder'

feature('Esc 收起開著的介面（第 1852 項，店主：「當我再次按下Esc時，記得菜單也要收。」）', () => {
  scenario('一次只收最上面那一個，最後連營業中的菜單也收', ({ given, when, then, and }) => {
    given('營業中：菜單展開著，先開辦公室，再開收銀台，最後開紅皮書', (w) => {
      w.open = [{ id: 'menu', under: true }, { id: 'office' }, { id: 'till' }, { id: 'book' }]
      w.press = () => { const top: any = escTop(w.open as { under?: boolean }[]); w.open = w.open.filter((x: any) => x !== top); return top?.id }
    })
    when('按四次 Esc', (w) => { w.shut = [w.press(), w.press(), w.press(), w.press()] })
    then('後開的先收：紅皮書、收銀台、辦公室，第四次收菜單', (w) => { expect(w.shut).toEqual(['book', 'till', 'office', 'menu']) })
    and('都收了再按：什麼都不做', (w) => { expect(w.press()).toBeUndefined() })
  })
  scenario('開著辦公室時才開店（菜單後來才展開）：菜單仍在最底下，先收辦公室', ({ then }) => {
    then('最上面的是辦公室', () => { expect(escTop([{ id: 'office' }, { id: 'menu', under: true }] as { id: string; under?: boolean }[])?.id).toBe('office') })
  })
})
