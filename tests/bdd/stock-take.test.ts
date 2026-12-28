// (item 1977, its second stage, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { coming, drinkGoods, noOrders, ordersText, place, readOrders, skippedTo, withComing, type Orders } from '@/game/stock/deliveries'
import { skippedToDay } from '@/game/stock/doorStack'
import { callS, goesThrough, handOver, hungUpAt, orderCall, partOf, ringing, rungIn, stopsOf, TAKE_MOST, takenBy, takenOver, throughAt, timeFor, timeUp, toldOf, vansOf, wasRung } from '@/game/stock/stockTake'
import { deliverySays, orderWords, VAN_NAME } from '@/data/deliveryText'
import { RICE_STOCK, riceGood, sackHolds } from '@/game/kitchen/riceKinds'
import { CHARCOAL } from '@/game/stock/supplies'
import { JUG } from '@/game/stock/jugStock'
import { TISSUE } from '@/game/stock/tissues'

const at = (day: number, h: number, m = 0) => day * 1440 + h * 60 + m
const later = (): Orders => ({ next: 4, list: [] })

/** 沒有人在演：畫面沒畫、門關著、人都還在 */
const unseen = { seen: false, open: false, nobody: false }

feature('白天補貨先交辦掌櫃：點貨、打電話，掛掉才付錢、才出車（第 1977 項 第二段）', () => {
  scenario('按下去交給誰', ({ then, and }) => {
    const day = { open: false, first: false, manager: false, owner: 'free' as const }
    then('掌櫃在店裡、手上沒事：交給掌櫃，先點貨，還沒打電話', () => { expect(takenBy({ ...day, manager: true })).toEqual({ by: 'manager', rings: false }) })
    and('掌櫃不在，老闆有空：他馬上打', () => { expect(takenBy(day)).toEqual({ by: 'owner', rings: true }) })
    and('老闆手上在忙：還是他的，忙完再打', () => { expect(takenBy({ ...day, owner: 'busy' })).toEqual({ by: 'owner', rings: false }) })
    and('老闆去市場了，店裡有掌櫃：掌櫃來；沒有掌櫃：他在市場用手機打', () => {
      expect(takenBy({ ...day, manager: true, owner: 'market' })?.by).toBe('manager')
      expect(takenBy({ ...day, owner: 'market' })).toEqual({ by: 'owner', rings: true })
    })
    and('老闆睡了、上樓了，也沒有掌櫃：沒有人可以交辦，跟以前一樣當場下單、當場付', () => { expect(takenBy({ ...day, owner: 'off' })).toBeNull() })
    and('營業中一律當場下單，不管誰有空；開店以來的第一張單也是', () => {
      expect(takenBy({ ...day, open: true, manager: true })).toBeNull()
      expect(takenBy({ ...day, open: true })).toBeNull()
      expect(takenBy({ ...day, first: true, manager: true })).toBeNull()
    })
  })

  scenario('老闆在忙，最多等十五分鐘，一定會下單', ({ given, when, then, and }) => {
    given('兩點半按了補貨，老闆正在搬東西', (w) => { w.o = handOver(later(), { Salmon: 3 }, 300, 0, 'owner', at(3, 14, 30)) })
    then('還沒打，也還沒下單', (w) => { expect(w.o.asked.call).toBeNull(); expect(w.o.list).toEqual([]) })
    and('才過五分鐘，不會自己跳過去', (w) => { expect(goesThrough(w.o.asked, at(3, 14, 35), unseen)).toBe(false) })
    when('他忙完了，拿起電話', (w) => { w.c = ringing(w.o, at(3, 14, 37)) })
    then('掛掉那一刻下單，不用等滿十五分鐘', (w) => { expect(throughAt(w.c.asked)).toBeCloseTo(at(3, 14, 37) + hungUpAt(1), 6) })
    when('他一直沒空', () => {})
    then(`從按下去算第 ${TAKE_MOST} 分鐘，不管他在做什麼都下單`, (w) => {
      expect(goesThrough(w.o.asked, at(3, 14, 30 + TAKE_MOST) - 0.1, unseen)).toBe(false)
      expect(goesThrough(w.o.asked, at(3, 14, 30 + TAKE_MOST), unseen)).toBe(true)
    })
    and('正在演的也一樣，不會超過', (w) => {
      expect(goesThrough(w.c.asked, at(3, 14, 44), { ...unseen, seen: true })).toBe(false)
      expect(goesThrough(w.c.asked, at(3, 14, 30 + TAKE_MOST), { ...unseen, seen: true })).toBe(true)
    })
    and('兩倍速時鐘一次走兩分鐘：下一格就超過的話，這一格就下單，畫面上也不會超過十五分', (w) => {
      expect(timeUp(w.o.asked, at(3, 14, 42), 2)).toBe(false)
      expect(timeUp(w.o.asked, at(3, 14, 44), 2)).toBe(true)
      expect(timeUp(w.o.asked, at(3, 14, 44))).toBe(false)
      expect(timeUp(w.o.asked, at(3, 14, 45))).toBe(true)
    })
    and('還沒打他就上樓睡了，或店開了：不等了，當場下單', (w) => {
      expect(goesThrough(w.o.asked, at(3, 14, 31), { ...unseen, nobody: true })).toBe(true)
      expect(goesThrough(w.o.asked, at(3, 14, 31), { ...unseen, open: true })).toBe(true)
    })
    and('日誌照實說：打了的寫他打電話訂好，一直沒空的寫單子直接傳過去，不說他打了', (w) => {
      expect(wasRung(w.c.asked)).toBe(true)
      expect(wasRung(w.o.asked)).toBe(false)
      for (const lang of ['zh', 'ja', 'en'] as const) {
        const say = deliverySays(lang), rung = say.rung('owner', 'A', 'B', 'C'), sent = say.sent('owner', 'A', 'B', 'C')
        expect(sent).not.toBe(rung)
        for (const said of [rung, sent]) for (const x of ['A', 'B', 'C']) expect(said).toContain(x)
      }
      expect(deliverySays('zh').sent('owner', '炭', 'NT$1', '17:00 到')).toContain('沒空打電話')
    })
    and('跳過那段時間的，算他打完了', (w) => { expect(wasRung(w.o.asked, true)).toBe(true) })
    and('掌櫃點到一半店開了：讓他點完打完', () => {
      const m = handOver(later(), { Salmon: 3 }, 300, 0, 'manager', at(3, 16, 28))
      expect(goesThrough(m.asked!, at(3, 16, 31), { seen: true, open: true, nobody: false })).toBe(false)
    })
  })

  scenario('老闆還沒打，掌櫃到了就接過去', ({ given, when, then, and }) => {
    given('三點半按的，老闆答應忙完再打', (w) => { w.o = handOver(later(), { Salmon: 3, Daikon: 2 }, 500, 0, 'owner', at(3, 15, 30)) })
    when('掌櫃進店坐下了', (w) => { w.m = takenOver(w.o) })
    then('變成掌櫃的，先點貨；東西、錢、最晚的時間都不變', (w) => { expect(w.m.asked).toEqual({ ...w.o.asked, by: 'manager' }); expect(throughAt(w.m.asked)).toBe(at(3, 15, 30 + TAKE_MOST)) })
    and('老闆已經在講電話了就不搶', (w) => { const c = ringing(w.o, at(3, 15, 31)); expect(takenOver(c)).toBe(c) })
    and('沒有交辦什麼，也就沒有東西接', () => { const o = later(); expect(takenOver(o)).toBe(o) })
  })

  scenario('打電話說的話，照時間、照對方', ({ then, and }) => {
    const langs = ['zh', 'ja', 'en'] as const, vans = ['food', 'drinks', 'goods'] as const
    then('每一家都叫得出對方的名字，說得出要什麼', () => {
      langs.forEach((lang, i) => { for (const van of vans) for (let h = 0; h < 24; h++) { const s = orderWords(lang).call(van, 'XX 8', h * 60); expect(s).toContain(VAN_NAME[van][i]); expect(s).toContain('XX 8') } })
    })
    and('白天是當面說，晚上九點到清晨五點那頭沒人：留言', () => {
      const w = orderWords('zh')
      for (let h = 0; h < 24; h++) expect(w.call('food', 'XX', h * 60).includes('留個話')).toBe(h >= 21 || h < 5)
    })
  })

  scenario('按下補貨只是交辦，電話掛掉那一刻才下單', ({ given, when, then, and }) => {
    given('冰箱裡有 2 份鮭魚；下午四點，掌櫃在，按了補貨：8 份鮭魚、5 份白蘿蔔，共 900', (w) => { w.o = handOver(later(), { Salmon: 8, Daikon: 5 }, 900, 0, 'manager', at(3, 16)) })
    then('還沒有任何一張單，也還沒有車', (w) => { expect(w.o.list).toEqual([]); expect(w.o.asked.cost).toBe(900) })
    and('交辦的已經算進「要來的」，不會重複叫，也不會超過放得下的', (w) => { expect(coming(w.o)).toEqual({ Salmon: 8, Daikon: 5 }); expect(withComing({ Salmon: 2 }, w.o).Salmon).toBe(10) })
    when('他打了電話，講完掛掉', (w) => { w.o = ringing(w.o, at(3, 16, 8)); w.r = rungIn(w.o, at(3, 16, 14)) })
    then('這一刻才付 900，單才成立', (w) => {
      expect(w.r.cost).toBe(900)
      expect(w.r.orders.asked).toBeUndefined()
      expect(w.r.orders.list).toHaveLength(1)
      expect(w.r.orders.list[0].at).toBe(at(3, 16, 14))
      expect(w.r.orders.list[0].paid).toBe(900)
    })
    and('點貨花掉的十四分鐘不會讓車晚到：跟一按就叫的同時到', (w) => { expect(w.r.orders.list[0].due).toBe(place(later(), { Salmon: 8 }, 900, at(3, 16)).orders.list[0].due) })
    and('掛第二次不會再下一張', (w) => { const again = rungIn(w.r.orders, at(3, 16, 15)); expect(again.cost).toBe(0); expect(again.orders).toBe(w.r.orders) })
  })

  scenario('只去單子上有東西的地方', ({ given, then, and }) => {
    given('叫鮭魚（冷凍）、馬鈴薯（常溫）、一箱啤酒', (w) => { w.goods = { Potato: 5, [drinkGoods('beer')]: 20, Salmon: 3 } })
    then('走冷凍、常溫、飲料三站，照順路的順序', (w) => { expect(stopsOf(w.goods)).toEqual(['frozen', 'ambient', 'drinks']) })
    and('耗材、木炭、桶裝水都在倉庫，只去一次', () => { expect(stopsOf({ [TISSUE]: 5, [CHARCOAL]: 60, [JUG]: 1 })).toEqual(['store']) })
    and('調味料看放的地方：鹽在常溫，開了要冰的在冷藏', () => { expect(stopsOf({ 'season:salt': 10 })).toEqual(['ambient']); expect(stopsOf({ 'season:tare': 10 })).toEqual(['chilled']) })
    and('數量是零的不算', () => { expect(stopsOf({ Salmon: 0 })).toEqual([]) })
  })

  scenario('要看的地方再多，也趕得上：來不及先看完的，邊講電話邊看', ({ given, then, and }) => {
    const PACE = 2.6, LOOK = 0.85, DOWN = 2
    /** 打電話以前看幾個地方，幾分鐘時開始打 */
    const before = (ways: number[], suppliers: number, late = 0) => {
      let t = late + DOWN, n = 0
      for (const way of ways) { if (!timeFor(TAKE_MOST - t, way, PACE, LOOK, suppliers)) break; t += way / PACE + LOOK; n++ }
      return { n, t }
    }
    given('掌櫃下座位要兩秒，五個地方，最遠的走五步', (w) => { w.ways = [4.5, 1.4, 2.5, 5, 4] })
    then('叫一家：看完三個地方才打；叫三家：看完兩個就打，剩下的邊講邊看', (w) => { expect(before(w.ways, 1).n).toBe(3); expect(before(w.ways, 3).n).toBe(2) })
    and(`不管叫幾家，都在第 ${TAKE_MOST} 分鐘以前掛掉`, (w) => { for (const n of [1, 2, 3]) { expect(before(w.ways, n).t + hungUpAt(n)).toBeLessThanOrEqual(TAKE_MOST); expect(before([5.5], n).t + hungUpAt(n)).toBeLessThanOrEqual(TAKE_MOST) } })
    and('先幫送貨員簽收，五分鐘後才起身：一站起來就打，照樣趕得上', (w) => { const b = before(w.ways, 2, 4.5); expect(b.n).toBe(0); expect(b.t + hungUpAt(2)).toBeLessThanOrEqual(TAKE_MOST) })
  })

  scenario('點貨途中再按，併進同一張單，不會因此更慢', ({ given, when, then, and }) => {
    given('四點交辦了鮭魚', (w) => { w.o = handOver(later(), { Salmon: 8 }, 800, 0, 'manager', at(3, 16)) })
    when('五分鐘後又加了 2 份鮭魚、一箱木炭（燃料 300）', (w) => { w.o = handOver(w.o, { Salmon: 2, [CHARCOAL]: 60 }, 500, 300, 'manager', at(3, 16, 5)) })
    then('同一張單：鮭魚 10 份、木炭，共 1,300，其中燃料 300', (w) => { expect(w.o.asked.goods).toEqual({ Salmon: 10, [CHARCOAL]: 60 }); expect(w.o.asked.cost).toBe(1300); expect(w.o.asked.fuel).toBe(300) })
    and('多走倉庫一站', (w) => { expect(w.o.asked.stops).toEqual(['frozen', 'store']) })
    and(`最晚還是第一次按下去的 ${TAKE_MOST} 分鐘後`, (w) => { expect(throughAt(w.o.asked)).toBe(at(3, 16, TAKE_MOST)) })
    when('電話已經在講了，再加一樣', (w) => { w.c = ringing(w.o, at(3, 16, 7)); w.d = handOver(w.c, { Aji: 3 }, 100, 0, 'owner', at(3, 16, 9)) })
    then('也算進這一通，還是掌櫃打的', (w) => { expect(w.d.asked.by).toBe('manager'); expect(w.d.asked.call).toBe(at(3, 16, 7)); expect(w.d.asked.goods.Aji).toBe(3) })
  })

  scenario('老闆自己打只有短短一通', ({ then, and }) => {
    then('一家不到 7 秒就掛了；三家也趕得上掌櫃的時限', () => { expect(hungUpAt(1)).toBeLessThan(7); expect(hungUpAt(3)).toBeLessThan(TAKE_MOST - 4) })
    and('沒有人在畫面裡演，時間到了也會下單', () => {
      const o = handOver(later(), { Salmon: 3 }, 300, 0, 'owner', at(2, 11), true)
      expect(throughAt(o.asked!)).toBeCloseTo(at(2, 11) + hungUpAt(1), 6)
      expect(goesThrough(o.asked!, at(2, 11, 3), unseen)).toBe(false)
      expect(goesThrough(o.asked!, at(2, 11, 8), unseen)).toBe(true)
    })
  })

  scenario('開店前交辦的，掛掉時店已經開了，還是照白天的車程到', ({ then }) => {
    then('四點二十八分交辦，四點四十一分掛掉', () => {
      const r = rungIn(handOver(later(), { Aji: 3 }, 300, 0, 'manager', at(3, 16, 28)), at(3, 16, 41))
      expect(r.orders.list[0].due).toBe(place(later(), { Aji: 3 }, 300, at(3, 16, 28)).orders.list[0].due)
    })
  })

  scenario('米照袋交辦，重量算進要來的米', ({ given, then }) => {
    given('交辦兩袋日之光', (w) => { w.o = handOver(later(), { [riceGood('hino')]: 2 }, 1000, 0, 'manager', at(3, 16)) })
    then('補貨時已經當作有這兩袋的米，不會再叫一次', (w) => { expect(coming(w.o)[RICE_STOCK]).toBeCloseTo(2 * sackHolds('hino'), 6) })
  })

  scenario('叫幾家就講幾家，一家一句，掛掉才結束', ({ then, and }) => {
    then('鮭魚、啤酒、衛生紙是三家', () => { expect(vansOf({ Salmon: 3, [drinkGoods('beer')]: 20, [TISSUE]: 5 })).toEqual(['food', 'drinks', 'goods']) })
    and('每一家只聽到自己的那一份', () => { expect(partOf({ Salmon: 3, [drinkGoods('beer')]: 20 }, 'drinks')).toEqual({ [drinkGoods('beer')]: 20 }) })
    and('一通電話裡依序講到每一家', () => {
      const said: number[] = []
      for (let t = 0; t < callS(3); t += 0.05) { const n = toldOf(3, t).n; if (n >= 0 && said[said.length - 1] !== n) said.push(n) }
      expect(said).toEqual([0, 1, 2])
      expect(orderCall(3).filter(([b]) => b === 'talk')).toHaveLength(3)
      expect(toldOf(3, hungUpAt(3)).n).toBe(-1)
    })
  })

  scenario('存檔、跳時間、重新整理，交辦的單子都還在', ({ given, when, then, and }) => {
    given('路上有一車，掌櫃正在點另一張', (w) => { w.o = handOver(place(noOrders(), { Aji: 5 }, 500, at(4, 13), { first: true }).orders, { Salmon: 8 }, 800, 0, 'manager', at(4, 16)) })
    when('存檔再讀回來', (w) => { w.k = readOrders(ordersText(w.o)) })
    then('一模一樣', (w) => { expect(w.k).toEqual(w.o) })
    and('以前的存檔沒有交辦，讀得回來，也沒有多出東西', () => {
      const old = JSON.stringify({ v: 1, next: 3, list: [{ id: 2, van: 'food', boxes: [{ kind: 'foam', goods: { Salmon: 4 } }], paid: 400, at: 10, due: 70 }], pace: {} })
      const k = readOrders(old)
      expect(k.list).toHaveLength(1)
      expect('asked' in k).toBe(false)
    })
    and('壞掉的交辦整筆不要，單子照樣讀', () => { expect(readOrders('{"v":1,"next":2,"list":[],"asked":{"at":"x","goods":{"Salmon":3}}}')).toEqual({ next: 2, list: [] }) })
    when('直接跳到隔天早上', (w) => { const t = throughAt(w.o.asked); w.s = skippedTo(rungIn(w.o, t).orders, at(5, 9)) })
    then('那張單早就下了，貨也到了', (w) => { expect(w.s.goods).toEqual({ Aji: 5, Salmon: 8 }); expect(w.s.orders.list).toEqual([]) })
  })

  scenario('交辦完就按「前往下一個營業日」，錢只付一次，貨一份不少', ({ given, when, then, and }) => {
    given('兩點半交辦了 8 份鮭魚、一箱啤酒，共 1,500，按下去就跳到四點', (w) => {
      const o = handOver(later(), { Salmon: 8, [drinkGoods('beer')]: 20 }, 1500, 0, 'owner', at(3, 14, 30))
      w.r = rungIn(o, Math.min(at(3, 16), throughAt(o.asked!)))
      w.s = skippedToDay(w.r.orders, at(3, 16), () => true)
    })
    then('付了一次 1,500', (w) => { expect(w.r.cost).toBe(1500); expect(w.r.orders.list.reduce((n: number, o: { paid: number }) => n + o.paid, 0)).toBe(1500) })
    and('進倉庫的加上還在路上、門口的，就是當初交辦的', (w) => {
      const all: Record<string, number> = { ...w.s.goods }
      for (const [id, n] of Object.entries(coming(w.s.orders))) all[id] = (all[id] ?? 0) + n
      expect(all).toEqual({ Salmon: 8, [drinkGoods('beer')]: 20 })
    })
    when('再跳一天', (w) => { w.t = skippedToDay(w.s.orders, at(4, 16), () => true); w.again = rungIn(w.t.orders, at(4, 16)) })
    then('沒有第二張單，也不會再付', (w) => { expect(w.again.cost).toBe(0); expect(w.t.orders.asked).toBeUndefined() })
  })
})
