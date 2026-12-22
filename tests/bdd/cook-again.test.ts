import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { cookAgain, nothingLeft, without } from '@/game/kitchen/cookAgain'

// (item 1837: 「丟掉重烤」, the chef said of one burnt, and nothing was: whoever had ordered it waited for nothing)
feature('烤焦丟掉的，要重烤給客人（第 1837 項）', () => {
  scenario('客人點的那支烤焦丟掉了', ({ given, then, but, and }) => {
    given('有人在等一支蔥，火上、板子上都沒有別支', (w) => { w.owed = { Leek: 1 }; w.coming = {} })
    then('再烤一支', (w) => { expect(cookAgain('Leek', w.owed, w.coming)).toBe(true) })
    but('等兩支、火上還有一支，也只補一支', (w) => {
      w.owed = { Leek: 2 }; w.coming = { Leek: 1 }
      expect(cookAgain('Leek', w.owed, w.coming)).toBe(true)
      w.coming.Leek++
      expect(cookAgain('Leek', w.owed, w.coming)).toBe(false)
    })
    and('別的菜還在烤，不算數', () => { expect(cookAgain('Leek', { Leek: 1 }, { Mackerel: 3 })).toBe(true) })
  })
  scenario('不用重烤的時候', ({ then, and }) => {
    then('點它的客人已經走了，就不再烤', () => { expect(cookAgain('Leek', {}, {})).toBe(false) })
    and('托盤上有一支保溫著、還沒有主人，就給他那支', () => { expect(cookAgain('Leek', { Leek: 1 }, { Leek: 1 })).toBe(false) })
  })
  scenario('食材剛好用完，沒得重烤', ({ given, when, then, and }) => {
    given('客人點了一條鯖魚、兩支蔥，已經吃了一支', (w) => { w.orders = ['Leek', 'Mackerel', 'Leek'] })
    when('第二支蔥烤焦了，蔥也沒了', (w) => { w.left = without(w.orders, 'Leek') })
    then('從他點的裡拿掉一支蔥，其他的照樣等', (w) => { expect(w.left).toEqual(['Leek', 'Mackerel']) })
    and('原本那張單沒有被改到，沒點過的也拿不掉', (w) => { expect(w.orders).toHaveLength(3); expect(without(w.orders, 'Squid')).toEqual(w.orders) })
    and('外帶只剩一杯湯就整張退掉，還有飯糰就照樣交', () => {
      expect(nothingLeft(without(['Leek', 'MisoSoup'], 'Leek'))).toBe(true)
      expect(nothingLeft(['Onigiri', 'MisoSoup'])).toBe(false)
    })
  })
})
