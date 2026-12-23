import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { binOf, nextTrip, placeOf, storeOf, vegKindOf } from '@/game/kitchen/chefFlow'

// (item 1379, the owner's, 2026-12-09: 「檢查一下實際營業時，會不會翻冰箱、根莖蔬菜區拿食材，這點很重要，要有實際感。」)
feature('二廚到菜真正放的地方拿（第 1379 項）', () => {
  scenario('常溫區每樣菜都到裝著它的那個麻袋、木箱或竹籃拿', ({ then, and }) => {
    then('馬鈴薯、地瓜、洋蔥各到自己那一袋', () => {
      expect(binOf('Potato')).toBe('sack0')
      expect(binOf('SweetPotato')).toBe('sack1')
      expect(binOf('Onion')).toBe('sack2')
    })
    and('番茄、甜椒、茄子、青椒到蔬菜木箱', () => {
      for (const id of ['Tomato', 'Paprika', 'Eggplant', 'Piman']) expect(binOf(id), id).toBe('VegCrate')
    })
    and('玉米、牛蒡到放長條蔬菜的另一個木箱（第 1834 項）', () => { for (const id of ['GrilledCorn', 'Gobo']) expect(binOf(id), id).toBe('VegCrate2') })
    and('小黃瓜到竹籃', () => { expect(binOf('Cucumber')).toBe('VegBasket') })
    and('玉米在木箱裡是帶皮的那種', () => { expect(vegKindOf('GrilledCorn')).toBe('Corn') })
  })

  scenario('冷藏、冷凍、飯糰不在常溫區', ({ then }) => {
    then('沒有常溫區的位置，照原本的地方拿', () => {
      expect(binOf('GrilledShiitake')).toBeNull()
      expect(binOf('Mackerel')).toBeNull()
      expect(binOf('Onigiri')).toBeNull()
      expect(placeOf('GrilledShiitake')).toBe('cubby')
      expect(placeOf('Mackerel')).toBe('freezer')
      expect(storeOf('Tomato')).toBe('sacks')
    })
  })

  scenario('一趟只去一個容器：番茄和馬鈴薯同時在等，分兩趟', ({ given, when, then, and, but }) => {
    given('番茄最先點，接著馬鈴薯、茄子、青椒、玉米', (w) => {
      w.q = [{ key: 't', id: 'Tomato', at: 1 }, { key: 'p', id: 'Potato', at: 2 }, { key: 'e', id: 'Eggplant', at: 3 },
        { key: 'g', id: 'Piman', at: 4 }, { key: 'c', id: 'GrilledCorn', at: 5 }]
    })
    when('二廚決定下一趟', (w) => { w.trip = nextTrip(w.q) })
    then('去常溫區', (w) => { expect(w.trip.store).toBe('sacks') })
    and('只拿蔬菜木箱裡的：番茄、茄子、青椒（最多三份）', (w) => { expect(w.trip.keys).toEqual(['t', 'e', 'g']) })
    but('馬鈴薯在麻袋裡，另一趟', (w) => { expect(w.trip.keys).not.toContain('p') })
  })

  scenario('先點的在麻袋裡，就先去麻袋', ({ given, when, then }) => {
    given('洋蔥最先點，接著番茄、另一份洋蔥、馬鈴薯', (w) => {
      w.q = [{ key: 'o1', id: 'Onion', at: 1 }, { key: 't', id: 'Tomato', at: 2 }, { key: 'o2', id: 'Onion', at: 3 }, { key: 'p', id: 'Potato', at: 4 }]
    })
    when('二廚決定下一趟', (w) => { w.trip = nextTrip(w.q) })
    then('只拿洋蔥那一袋的兩份', (w) => { expect(w.trip.keys).toEqual(['o1', 'o2']) })
  })
})
