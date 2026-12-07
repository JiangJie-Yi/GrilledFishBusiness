import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { depthOf, type Places } from '@/game/stock/drinkStock'
import { strayHomeOf, strayMutters, strayPlace, strayReady } from '@/game/service/strayDrinks'

/** a fridge's places from what stands in each: [drink, how many] or null */
const placesFrom = (rows: ([string, number] | null)[][]): Places => ({
  rows: rows.map((r) => r.map((x) => (x ? x[0] : null))),
  counts: rows.map((r) => r.map((x) => (x ? x[1] : 0))),
})
const C = depthOf('cola'), O = depthOf('oolong')

feature('地上的飲料放回飲料櫃（第 1299、1303 項）', () => {
  scenario('從哪一格拿出來的，就放回那一格', ({ given, when, then }) => {
    given('可樂三格，第二格剩 2 瓶（玩家從那一格拿出一瓶丟在地上）', (w) => {
      w.home = [['cola', 'cola', 'cola']]
      w.p = placesFrom([[['cola', C], ['cola', 2], ['cola', C]]])
    })
    when('撿起來找位置', (w) => { w.to = strayPlace(w.p, w.home, 'cola', [0, 1]) })
    then('放回第二格', (w) => { expect(w.to).toEqual([0, 1]) })
  })

  scenario('原本那一格被補滿了，放進同一種飲料空著的那一格', ({ given, when, then }) => {
    given('烏龍茶三格：原本那格已經補滿，第三格空著', (w) => {
      w.home = [['oolong', 'oolong', 'oolong']]
      w.p = placesFrom([[['oolong', O], ['oolong', 3], null]])
    })
    when('撿起來找位置（它是從第一格拿出來的）', (w) => { w.to = strayPlace(w.p, w.home, 'oolong', [0, 0]) })
    then('放進空著的第三格，沒有烏龍茶的那一格先補上', (w) => { expect(w.to).toEqual([0, 2]) })
  })

  scenario('沒有空格，就放進同一種飲料還放得下的那一格', ({ given, when, then }) => {
    given('可樂三格：第一格滿、第二格剩 4 瓶、第三格滿；不知道它從哪一格來', (w) => {
      w.home = [['cola', 'cola', 'cola']]
      w.p = placesFrom([[['cola', C], ['cola', 4], ['cola', C]]])
    })
    when('撿起來找位置', (w) => { w.to = strayPlace(w.p, w.home, 'cola') })
    then('放進第二格', (w) => { expect(w.to).toEqual([0, 1]) })
  })

  scenario('不放進別種飲料的格子：同一種的全滿，這台冰箱就沒有位置', ({ given, when, then }) => {
    given('可樂三格全滿，旁邊彈珠汽水的一格空著', (w) => {
      w.home = [['cola', 'cola', 'cola', 'ramune']]
      w.p = placesFrom([[['cola', C], ['cola', C], ['cola', C], null]])
    })
    when('撿可樂', (w) => { w.to = strayPlace(w.p, w.home, 'cola') })
    then('沒有地方放（不塞進彈珠汽水那一格）', (w) => { expect(w.to).toBeNull() })
  })

  scenario('原本那一格換成別種飲料了，就不放回那一格', ({ given, when, then }) => {
    given('可樂從第一格拿出來後，玩家把綠茶拖進那一格；第二格的可樂還有空位', (w) => {
      w.home = [['cola', 'cola']]
      w.p = placesFrom([[['greenTea', 1], ['cola', 2]]])
    })
    when('撿可樂（它是從第一格拿出來的）', (w) => { w.to = strayPlace(w.p, w.home, 'cola', [0, 0]) })
    then('放進第二格', (w) => { expect(w.to).toEqual([0, 1]) })
  })

  scenario('自己那台冰箱的同一種都滿了，放進另一台也放這種飲料的冰箱', ({ given, when, then }) => {
    given('烏龍茶從第一台冰箱拿出來，之後倉儲把那台的烏龍茶補滿；第二台的烏龍茶那一格剩 2 瓶', (w) => {
      w.fridges = [
        { p: placesFrom([[['oolong', O], ['cola', 2]]]), home: [['oolong', 'cola']] },
        { p: placesFrom([[['greenTea', 1], ['oolong', 2]]]), home: [['greenTea', 'oolong']] },
      ]
    })
    when('撿起來找冰箱與位置', (w) => { w.to = strayHomeOf(w.fridges, 0, 'oolong', [0, 0]) })
    then('放進第二台冰箱的烏龍茶那一格，不塞進第一台的可樂格', (w) => { expect(w.to).toEqual([1, 0, 1]) })
  })

  scenario('兩台冰箱都沒有位置：拿去倉庫，不放進別種的格子', ({ given, when, then, and }) => {
    given('兩台冰箱的烏龍茶都滿了，第二台的綠茶那一格空著', (w) => {
      w.fridges = [
        { p: placesFrom([[['oolong', O], ['cola', 2]]]), home: [['oolong', 'cola']] },
        { p: placesFrom([[null, ['oolong', O]]]), home: [['greenTea', 'oolong']] },
      ]
    })
    when('撿起來找冰箱與位置', (w) => { w.to = strayHomeOf(w.fridges, 0, 'oolong', [0, 0]) })
    then('沒有位置（收進倉庫）', (w) => { expect(w.to).toBeNull() })
    and('另一台不放這種飲料的冰箱，不會被拿來塞', (w) => {
      const only = [w.fridges[0], { p: placesFrom([[null, null]]), home: [['greenTea', 'cola']] }]
      expect(strayHomeOf(only, 0, 'oolong')).toBeNull()
    })
  })

  scenario('還在動的、在桌上的、有人在撿的、玩家拿在手上的，都先不撿', ({ given, then, and }) => {
    given('地上幾瓶飲料', (w) => {
      w.lying = { tipped: true, lift: 0.01 }
      w.standing = {}
      w.falling = { fy: 0.4 }
      w.sliding = { vx: 1.2 }
      w.rolling = { tipped: true }
      w.onTable = { w: [0, 0.8, 0] }
      w.taken = { by: 1 }
      w.dragged = { drag: true }
    })
    then('倒在地上停好的、直立在地上的可以撿', (w) => { expect(strayReady(w.lying)).toBe(true); expect(strayReady(w.standing)).toBe(true) })
    and('掉落中、滑動中、還在滾的不撿', (w) => { expect(strayReady(w.falling)).toBe(false); expect(strayReady(w.sliding)).toBe(false); expect(strayReady(w.rolling)).toBe(false) })
    and('放在桌上的、有人在撿的、玩家拿著的不撿', (w) => { expect(strayReady(w.onTable)).toBe(false); expect(strayReady(w.taken)).toBe(false); expect(strayReady(w.dragged)).toBe(false) })
  })

  scenario('低聲唸：第一瓶唸一句，之後每撿三瓶才再唸', ({ then, and }) => {
    then('第 1、4、7 瓶會唸', () => { expect([0, 3, 6].every(strayMutters)).toBe(true) })
    and('其他的不唸', () => { expect([1, 2, 4, 5].some(strayMutters)).toBe(false) })
  })
})
