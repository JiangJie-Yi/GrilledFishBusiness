import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { hearsTab, newTab, takesSave, wroteSave, type TabState, type TabWord } from '@/game/system/oneTab'

const word = (t: TabWord['t'], s: TabState): TabWord => ({ t, id: s.id, saved: s.saved })

feature('同一間店開在兩個分頁：只有一個分頁存檔', () => {
  scenario('後開的分頁接手存檔，先開的不再存；按一下換回來', ({ given, when, then, and }) => {
    given('先開的分頁在玩', (w) => { w.a = newTab('a') })
    when('又開了一個分頁', (w) => { w.b = takesSave(newTab('b')); w.a = hearsTab(w.a, word('mine', w.b)) })
    then('進度歸後開的那個存', (w) => { expect(w.a.elsewhere).toBe('b'); expect(w.b.elsewhere).toBe(null) })
    when('在先開的分頁按「改存在這裡」', (w) => { w.a = takesSave(w.a); w.b = hearsTab(w.b, word('mine', w.a)) })
    then('換成後開的不存', (w) => { expect(w.a.elsewhere).toBe(null); expect(w.b.elsewhere).toBe('a') })
    and('自己說的話不算別的分頁', (w) => { expect(hearsTab(w.a, word('mine', w.a))).toBe(w.a) })
  })
  scenario('後開的關掉了', ({ given, then, but }) => {
    given('先開的正讓給後開的', (w) => { w.b = takesSave(newTab('b')); w.a = hearsTab(newTab('a'), word('mine', w.b)) })
    then('後開的一天都沒存過就關掉：先開的照舊存', (w) => { expect(hearsTab(w.a, word('gone', w.b)).elsewhere).toBe(null) })
    but('後開的存過新的一天：先開的不會自己蓋過去，等人按', (w) => { expect(hearsTab(w.a, word('gone', wroteSave(w.b))).elsewhere).toBe('b') })
  })
  scenario('聽不懂的話，不理', ({ then }) => {
    then('什麼都沒變', () => { const a = newTab('a'); for (const x of [null, 'mine', 3, {}, { t: 'mine' }, { t: 'other', id: 'b' }]) expect(hearsTab(a, x)).toEqual(a) })
  })
})
