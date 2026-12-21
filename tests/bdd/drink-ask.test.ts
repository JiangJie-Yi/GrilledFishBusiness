import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { askCovers, askedHome, askFor, askLeft, askNotFor, handPace, HAND_LEAST_S, HAND_MOST_S, HAND_S, type DrinkAsk } from '@/game/stock/drinkAsk'
import { depthOf, emptyFridge, restockRun, type Back, type Places } from '@/game/stock/drinkStock'
import { stockerChore } from '@/game/stock/stocker'

const C = depthOf('cola'), T = depthOf('greenTea')
const HOME = [['cola', 'cola'], ['greenTea', 'greenTea']]
const chore = (over: Partial<Parameters<typeof stockerChore>[0]>) => stockerChore({
  rolls: { m: 1, f: 1 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [], seatTaken: () => false, spares: 5, ...over,
})

feature('面板上按「補」是交代後場，不是瞬間補滿（第 1814 項）', () => {
  scenario('按「全部補滿」以後，倉儲一趟一趟搬，直到補滿', ({ given, when, then, and }) => {
    given('冷藏櫃是空的，後場各有很多瓶', (w) => { w.p = emptyFridge(HOME); w.back = { cola: 99, greenTea: 99 } as Back })
    when('請後場全部補滿', (w) => { w.ask = askFor(null) })
    then('還沒有任何一瓶進櫃子，要補的是全部的空位', (w) => {
      expect((w.p as Places).counts.flat().reduce((a, n) => a + n, 0)).toBe(0)
      expect(askLeft(w.p, HOME, w.back, w.ask)).toBe(2 * C + 2 * T)
    })
    when('倉儲搬了第一趟（八瓶）', (w) => { const r = restockRun(w.p as Places, askedHome(HOME, w.ask), w.back as Back, 8); w.p = { rows: r.rows, counts: r.counts }; w.back = r.back })
    then('少了八瓶要補，其餘等下一趟', (w) => { expect(askLeft(w.p, HOME, w.back, w.ask)).toBe(2 * C + 2 * T - 8) })
    when('一趟接一趟搬完', (w) => {
      w.trips = 1
      while (askLeft(w.p, HOME, w.back, w.ask) > 0) { const r = restockRun(w.p as Places, askedHome(HOME, w.ask), w.back as Back, 8); w.p = { rows: r.rows, counts: r.counts }; w.back = r.back; w.trips++ }
    })
    then('櫃子滿了，趟數就是瓶數除以八', (w) => { expect(w.trips).toBe(Math.ceil((2 * C + 2 * T) / 8)) })
    and('沒有要補的了', (w) => { expect(askLeft(w.p, HOME, w.back, w.ask)).toBe(0) })
  })

  scenario('只請他補可樂，就只搬可樂', ({ given, when, then, and }) => {
    given('冷藏櫃是空的', (w) => { w.p = emptyFridge(HOME); w.back = { cola: 99, greenTea: 99 } as Back })
    when('按可樂的「補」', (w) => { w.ask = askFor(null, 'cola'); w.r = restockRun(w.p as Places, askedHome(HOME, w.ask), w.back as Back, 8) })
    then('這一趟拿的全是可樂', (w) => { expect(new Set(w.r.puts.map((p: { id: string }) => p.id))).toEqual(new Set(['cola'])) })
    and('綠茶不算在還差的瓶數裡', (w) => { expect(askLeft(w.p, HOME, w.back, w.ask)).toBe(2 * C); expect(askCovers(w.ask, 'greenTea')).toBe(false) })
  })

  scenario('再按一次就取消', ({ given, when, then }) => {
    given('請後場補可樂和綠茶', (w) => { w.ask = askFor(askFor(null, 'cola'), 'greenTea') })
    when('再按一次可樂', (w) => { w.ask = askNotFor(w.ask as DrinkAsk, 'cola') })
    then('只剩綠茶；綠茶也取消就什麼都不補', (w) => { expect(w.ask).toEqual(['greenTea']); expect(askNotFor(w.ask, 'greenTea')).toBe(null) })
  })

  scenario('後場沒貨的不算，交代的事不會卡著', ({ given, when, then }) => {
    given('可樂架子是空的，後場一罐可樂也沒有', (w) => { w.p = emptyFridge(HOME); w.back = { cola: 0, greenTea: 9 } as Back })
    when('請後場補可樂', (w) => { w.ask = askFor(null, 'cola') })
    then('沒有要搬的', (w) => { expect(askLeft(w.p, HOME, w.back, w.ask)).toBe(0) })
  })

  scenario('交代的先做：倉儲放下別的雜事，先去補', ({ given, when, then, and }) => {
    given('廁所的衛生紙快沒了、飲水機也空了', (w) => { w.busy = { rolls: { m: 0.05, f: 1 }, jug: true } })
    when('老闆請他補第二台櫃子的一瓶酒', (w) => { w.next = chore({ ...w.busy, asked: [0, 1] }) })
    then('他先去第二台櫃子，一瓶也去', (w) => { expect(w.next).toEqual({ kind: 'drinks', unit: 1 }) })
    and('沒有交代時照舊先換衛生紙', (w) => { expect(chore({ ...w.busy, asked: [0, 0] })).toEqual({ kind: 'roll', who: 'm' }) })
  })

  scenario('店裡沒有倉儲時，一瓶一瓶補，不是瞬間滿', ({ when, then, and }) => {
    when('要補十瓶', (w) => { w.ten = handPace(10) })
    then(`隔 ${HAND_S} 秒一瓶`, (w) => { expect(w.ten).toEqual({ every: HAND_S, at: 1 }) })
    when('新開的店要補三百四十瓶', (w) => { w.lots = handPace(340) })
    then(`也看得到慢慢補，但 ${HAND_MOST_S} 秒左右補完`, (w) => {
      expect(w.lots.every).toBeGreaterThanOrEqual(HAND_LEAST_S)
      const secs = Math.ceil(340 / w.lots.at) * w.lots.every
      expect(secs).toBeGreaterThan(HAND_MOST_S * 0.7)
      expect(secs).toBeLessThan(HAND_MOST_S * 1.1)
    })
    and('不會有一次補超過三瓶的時候', (w) => { expect(w.lots.at).toBeLessThanOrEqual(3) })
  })
})
