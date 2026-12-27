import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BALL_SHEETS, BASKET_HOLD, BASKET_S, CLOSE_MIN, PAIR_GRAB, PAIR_S, ballsFor, basketAdd, basketOf, binAtClose, cabinetOvernight, chopsPlace, chopsWashS,
  pairToTake, CLOSE_BIN_HOLD_MIN, CLOSE_BIN_WAIT_MIN, CLOSE_UP_HOLD_MIN, closeUpHolds } from '@/game/service/closeUp'
import { WARE_ALL, layPlace } from '@/game/service/ware'
import { emptyBins, toss } from '@/game/service/bins'
import { sheetsFor } from '@/game/stock/tissues'
import { paperLen, paperStackDelta, paperStart, paperSteps, paperWhere } from '@/game/service/barPaper'

// (item 1349, the owner's, 2026-12-09: 「下班時，筷子得洗、得收，垃圾桶也得清」, circled over a pair of chopsticks left on their rest and over
// the little waste basket on the bar with a crumpled tissue in it)
feature('下班時筷子洗好收好、桌上的垃圾桶清掉（第 1349 項）', () => {
  scenario('客人吃完拿的紙巾：一張揉了留在盤子旁，其餘揉成一團丟進兩個座位共用的小垃圾桶', ({ then, and }) => {
    then('拿三張以上的丟一團；只拿兩張的不丟', () => {
      expect(ballsFor(2)).toBe(0)
      expect(ballsFor(3)).toBe(1)
      expect(ballsFor(7)).toBe(1)
    })
    and('每位客人拿 2 到 7 張，大多數會丟一團', () => {
      let n = 0
      for (let id = 1; id <= 600; id++) {
        const s = sheetsFor(id)
        expect(s).toBeGreaterThanOrEqual(2)
        expect(s).toBeLessThanOrEqual(7)
        n += ballsFor(s)
      }
      expect(n / 600).toBeGreaterThan(0.6)
    })
    and('小垃圾桶塞滿了就不會再多', () => {
      let n = 0
      for (let i = 0; i < 20; i++) n = basketAdd(n)
      expect(n).toBe(BASKET_HOLD)
    })
  })

  scenario('收店：紙收完以後，端托盤沿吧台再走一趟，筷架上的筷子收到托盤上', ({ given, then, but }) => {
    const off = new Set([3]), up = new Set([5])
    given('座位 3 本來就沒擺筷子，座位 5 的筷子在客人手上', () => {})
    then('其他座位筷架上的那雙都收', () => { for (const s of [0, 1, 2, 4, 6]) expect(pairToTake(s, off, up)).toBe(true) })
    but('空著的、在別人手上的不收', () => {
      expect(pairToTake(3, off, up)).toBe(false)
      expect(pairToTake(5, off, up)).toBe(false)
    })
  })

  scenario('收回來的筷子在水槽手洗，收得越多洗越久', ({ then, and }) => {
    then('沒有筷子就不用洗', () => { expect(chopsWashS(0)).toBe(0) })
    and('一雙也要洗兩秒多，八雙更久', () => {
      expect(chopsWashS(1)).toBeGreaterThan(2)
      expect(chopsWashS(8)).toBeGreaterThan(chopsWashS(1))
    })
  })

  scenario('小垃圾桶的紙巾倒進水槽旁的一般垃圾桶，不進回收桶', ({ then }) => {
    then('一般垃圾多了，回收桶不變', () => {
      const b = toss(emptyBins(), 'tissue', BALL_SHEETS * 3)
      expect(b.rubbish).toBeGreaterThan(0)
      expect(b.recycle).toBe(0)
    })
  })

  scenario('過夜：每個座位的紙都收掉了，筷子也都收在碗盤櫃裡，隔天鋪紙時再擺', ({ given, then, and, but }) => {
    const seats = 16
    given('16 個座位的紙都收掉了', () => {})
    then('16 雙都在碗盤櫃', () => { expect(cabinetOvernight(seats, seats).chops).toBe(WARE_ALL.chops) })
    and('隔天鋪紙時一個座位擺一雙，櫃子少 16 雙', () => {
      let cab = cabinetOvernight(seats, seats)
      for (let i = 0; i < seats; i++) {
        const l = layPlace(cab)
        expect(l.laid).toBe(true)
        cab = l.cab
      }
      expect(cab.chops).toBe(WARE_ALL.chops - seats)
    })
    but('還擺著的座位，櫃子裡就少那幾雙', () => { expect(cabinetOvernight(seats, 10).chops).toBe(WARE_ALL.chops - 6) })
  })

  scenario('在座位前：先收筷子，再倒小垃圾桶', ({ then, and, but }) => {
    then('筷子先，伸手拿到才離開筷架，放上托盤後才換垃圾桶', () => {
      const p = chopsPlace(true, true)
      expect(p.pair).toBe(0)
      expect(PAIR_GRAB).toBeGreaterThan(0)
      expect(PAIR_GRAB).toBeLessThan(p.pairEnd)
      expect(p.basket).toBe(PAIR_S)
      expect(p.end).toBeCloseTo(PAIR_S + BASKET_S)
    })
    and('筷子已經收走的座位，一到就倒垃圾桶', () => {
      expect(chopsPlace(false, true)).toEqual({ pair: 0, pairEnd: 0, rest: 0, restEnd: 0, dish: 0, dishEnd: 0, basket: 0, end: BASKET_S })
    })
    but('沒有東西要收的座位不停', () => { expect(chopsPlace(false, false).end).toBe(0) })
  })

  scenario('兩個座位共用一個小垃圾桶', ({ then, and }) => {
    // (item 1965: one in every gap between two places, five places to a counter)
    then('每兩個座位中間一個：座位 0 到 3 各用自己左手邊那一個，最後的座位 4 跟 3 用同一個', () => {
      expect([0, 1, 2, 3, 4].map((s) => basketOf([5, 5], s))).toEqual([0, 1, 2, 3, 3])
    })
    and('第二排從它自己的第一個座位算起', () => {
      expect([5, 6, 7, 8, 9].map((s) => basketOf([5, 5], s))).toEqual([5, 6, 7, 8, 8])
      expect(basketOf([5, 5], 10)).toBe(-1)
    })
  })

  // (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」: the pair's no longer drawn out from under the papers as each is laid; the rest,
  // the pair and the soy dish are brought out on a tray once the papers are all down: tests/bdd/bar-set)
  scenario('隔天備料：鋪紙那一趟只鋪紙，筷子跟筷架、醬油碟等紙全鋪好再一起端出來擺（第 1392 項）', ({ then, and }) => {
    then('鋪紙的順序是：上前、拿紙、移過去攤開、放下、抹平、退回', () => {
      expect(paperSteps(false, true, false)).toEqual(['in', 'take', 'carry', 'lay', 'smooth', 'out'])
    })
    and('退回的時候紙已經鋪在桌上，左手那疊少一張', () => {
      const mid = paperStart('out', false, true, false) + 0.1
      expect(paperWhere(mid, false, true, false)).toEqual({ at: 'down', fold: 0 })
      expect(paperStackDelta(mid, false, true, false)).toBe(-1)
    })
    and('一個座位鋪紙 1.77 秒（第 1406 項：站在原地鋪，不再湊進去又退出來；第 1957 項：用手掌往兩邊抹平，多 0.47 秒）', () => { expect(paperLen(false, true, false)).toBeCloseTo(1.77, 5) })
  })

  scenario('倉儲下班時把一般垃圾那一袋帶出去，丟進門外的大垃圾桶再回家', ({ then, and, but }) => {
    then('一般垃圾有一點以上就帶出去', () => { expect(binAtClose({ ...emptyBins(), rubbish: CLOSE_MIN })).toBe('rubbish') })
    and('資源回收再多也不在這時候倒：滿了白天就會倒，剩下的夜裡清掉', () => {
      expect(binAtClose({ ...emptyBins(), rubbish: 0.3, recycle: 0.9 })).toBe('rubbish')
      expect(binAtClose({ ...emptyBins(), recycle: 0.9 })).toBe(null)
    })
    but('一般垃圾幾乎是空的就不帶', () => { expect(binAtClose({ ...emptyBins(), rubbish: CLOSE_MIN / 2, recycle: 0.02 })).toBe(null) })
    // (item 1553: what's left of the night's plates doesn't stay in the kitchen overnight)
    and('廚餘桶裡有一點以上：先帶廚餘（放一夜會臭、招蟲）', () => {
      expect(binAtClose({ ...emptyBins(), food: CLOSE_MIN, rubbish: 0.5 })).toBe('food')
      expect(binAtClose({ ...emptyBins(), food: CLOSE_MIN / 2, rubbish: 0.5 })).toBe('rubbish')
    })
  })
})

// (item 1793, found by the regression check of 12-21: the day's sheet at 08:16 to 08:56, the owner's 08:08 of before again; the close-up's
// waits were the wall's seconds, at ×2 twice the shop's hours)
feature('打烊後的收店最多等 90 分鐘，結算不會拖到早上（第 1793 項）', () => {
  scenario('外場還在收尾：從開始收店算起，店最多等他們 90 個遊戲分鐘，×1、×2 都一樣', ({ given, then, and }) => {
    const from = 5 * 60 + 20
    given('05:20 最後的客人走了、開始收店，外場還有筷子、紙、凳子、走道要收', () => {})
    then('06:49 店還在等他們', () => { expect(closeUpHolds(true, from, from + 89)).toBe(true) })
    and('06:50 就不等了：店打烊、出結算，還在做的做完手上那件就下班', () => {
      expect(closeUpHolds(true, from, from + CLOSE_UP_HOLD_MIN)).toBe(false)
      expect(CLOSE_UP_HOLD_MIN).toBe(90)
    })
  })
  scenario('收尾做完了、或還沒開始收店，都不等', ({ then, and }) => {
    then('都做完了：馬上打烊', () => { expect(closeUpHolds(false, 300, 301)).toBe(false) })
    and('還沒開始收店（離店還沒開始）：不算', () => { expect(closeUpHolds(true, -1, 301)).toBe(false) })
  })
  scenario('倉儲倒垃圾：等桌上的紙巾倒進垃圾桶最多 60 分鐘，店等他倒最多 90 分鐘', ({ then }) => {
    then('等紙巾比等他短，店不會比收尾的上限等得久', () => {
      expect(CLOSE_BIN_WAIT_MIN).toBeLessThan(CLOSE_BIN_HOLD_MIN)
      expect(CLOSE_BIN_HOLD_MIN).toBeLessThanOrEqual(CLOSE_UP_HOLD_MIN)
    })
  })
})
