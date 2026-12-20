import { feature, scenario } from './bdd'
import { expect } from 'vitest'
import { drinkPick } from '@/game/guests/drinkPick'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const have = (w: Record<string, any>) => (id: string) => w.stock[id] ?? 0

feature('客人去飲料櫃拿飲料（第 1725 項）', () => {
  scenario('想喝的那種還有，就拿那種', ({ given, when, then }) => {
    given('啤酒還有 3 瓶', (w) => { w.stock = { beer: 3, sake: 2 }; w.own = ['beer', 'sake']; w.all = ['beer', 'sake', 'cola'] })
    when('上班族想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('拿啤酒', (w) => expect(w.got).toBe('beer'))
  })
  scenario('想喝的沒了，改拿自己常喝的另一種', ({ given, when, then }) => {
    given('啤酒賣完、清酒還有', (w) => { w.stock = { beer: 0, sake: 2, cola: 5 }; w.own = ['beer', 'sake']; w.all = ['cola', 'beer', 'sake'] })
    when('想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('改拿清酒，不是隨便一種', (w) => expect(w.got).toBe('sake'))
  })
  scenario('自己常喝的都沒了，櫃裡有什麼拿什麼', ({ given, when, then }) => {
    given('只剩可樂', (w) => { w.stock = { cola: 1 }; w.own = ['beer', 'sake']; w.all = ['beer', 'sake', 'cola'] })
    when('想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('拿可樂', (w) => expect(w.got).toBe('cola'))
  })
  scenario('飲料櫃全空，客人不會起身去拿', ({ given, when, then }) => {
    given('每一種都是 0', (w) => { w.stock = {}; w.own = ['beer', 'sake']; w.all = ['beer', 'sake', 'cola'] })
    when('想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('沒有可拿的', (w) => expect(w.got).toBeNull())
  })
})
