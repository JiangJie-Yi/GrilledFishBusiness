import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  CUPS_TOTAL, STAND_LOW, TUB_FULL, TUB_STALE, cupFromSeat, cupToSeat, cupToTub, cupRunDue, cupsAdd, cupsOvernight, cupsWashed, drinkWhere, freshCups, takeCup,
  tapFor, tubDue, tubToSink, type Cups,
} from '@/game/service/waterCups'

// (item 1717, the owner's 「要給客人裝水及喝水的地方」, Origin's brief: clean cups beside it, the used ones stacked, the floor takes them to wash)

feature('飲水機的杯子（第 1717 項）', () => {
  scenario('客人拿一個乾淨的杯子，站著喝完放進回收處：杯子一個都不會少', ({ given, when, then, and }) => {
    given('開店時杯子都是乾淨的', (w) => { w.c = freshCups() })
    when('客人拿一個、喝完放進回收處', (w) => { w.c = cupToTub(takeCup(w.c as Cups)!) })
    then('乾淨的少一個、回收處多一個', (w) => { expect(w.c).toEqual({ clean: CUPS_TOTAL - 1, atSeats: 0, used: 1, washing: 0 }) })
    and('總數不變', (w) => { expect(cupsAdd(w.c as Cups)).toBe(CUPS_TOTAL) })
  })

  scenario('帶回座位的杯子跟著碗盤收去洗，洗好回到杯架', ({ given, when, then, and }) => {
    given('客人拿一個帶回座位', (w) => { w.c = cupToSeat(takeCup(freshCups())!) })
    when('外場收那個座位', (w) => { w.c = cupFromSeat(w.c as Cups) })
    then('杯子在水槽', (w) => { expect((w.c as Cups).washing).toBe(1); expect((w.c as Cups).atSeats).toBe(0) })
    and('洗好以後回到杯架', (w) => { expect(cupsWashed(w.c as Cups, 1)).toEqual(freshCups()) })
  })

  scenario('杯架上沒有乾淨的杯子，客人就不去裝水', ({ given, then }) => {
    given('杯子全在回收處', (w) => { w.c = { clean: 0, atSeats: 0, used: CUPS_TOTAL, washing: 0 } })
    then('拿不到杯子', (w) => { expect(takeCup(w.c as Cups)).toBeNull() })
  })

  scenario('回收處的杯子：疊到一定數量、杯架快沒了、或放太久，外場就收去洗', ({ then, and }) => {
    const c = (clean: number, used: number): Cups => ({ clean, atSeats: CUPS_TOTAL - clean - used, used, washing: 0 })
    then('空的不收', () => { expect(tubDue(c(CUPS_TOTAL, 0), 999)).toBe(false) })
    and(`疊到 ${TUB_FULL} 個就收`, () => { expect(tubDue(c(CUPS_TOTAL - TUB_FULL, TUB_FULL), 0)).toBe(true) })
    and('兩三個、剛放不久、杯架還多：先不收', () => { expect(tubDue(c(CUPS_TOTAL - 2, 2), 5)).toBe(false) })
    and(`杯架剩 ${STAND_LOW} 個以下就收`, () => { expect(tubDue(c(STAND_LOW, 1), 0)).toBe(true) })
    and(`放超過 ${TUB_STALE} 分鐘就收`, () => { expect(tubDue(c(CUPS_TOTAL - 1, 1), TUB_STALE)).toBe(true) })
    and('收去水槽：回收處空了、都在洗', () => { expect(tubToSink(c(CUPS_TOTAL - 3, 3))).toEqual({ clean: CUPS_TOTAL - 3, atSeats: 0, used: 0, washing: 3 }) })
  })

  scenario('冷水多、溫水少；座位擺不下或要走了就站著喝', ({ then, and }) => {
    then('冷水比溫水多', () => {
      const n = Array.from({ length: 100 }, (_, i) => tapFor(i / 100)).filter((t) => t === 'cold').length
      expect(n).toBeGreaterThan(50); expect(n).toBeLessThan(100)
    })
    and('座位有空、還沒要走：大約一半帶回座位', () => {
      const n = Array.from({ length: 100 }, (_, i) => drinkWhere(i / 100, true, false)).filter((t) => t === 'seat').length
      expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(80)
    })
    and('座位擺不下：一定站著喝', () => { expect(drinkWhere(0, false, false)).toBe('stand') })
    and('快要走了：一定站著喝', () => { expect(drinkWhere(0, true, true)).toBe('stand') })
  })

  scenario('打烊後杯子都收回來洗好，隔天又是一整架', ({ then }) => {
    then('全部乾淨', () => { expect(cupsOvernight()).toEqual(freshCups()) })
  })

  scenario('外場去收杯子：回收處的、或跟碗盤收到水槽等著洗的，夠多、杯架快沒了、或放太久', ({ then, and }) => {
    const c = (clean: number, used: number, washing: number): Cups => ({ clean, atSeats: CUPS_TOTAL - clean - used - washing, used, washing })
    then('什麼都沒有：不去', () => { expect(cupRunDue(c(CUPS_TOTAL, 0, 0), 999)).toBe(false) })
    and('回收處該收：去', () => { expect(cupRunDue(c(CUPS_TOTAL - TUB_FULL, TUB_FULL, 0), 0)).toBe(true) })
    and(`水槽等著洗的有 ${TUB_FULL} 個：去`, () => { expect(cupRunDue(c(CUPS_TOTAL - TUB_FULL, 0, TUB_FULL), 0)).toBe(true) })
    and('水槽只有一個、剛放、杯架還多：先不去', () => { expect(cupRunDue(c(CUPS_TOTAL - 1, 0, 1), 3)).toBe(false) })
    and('水槽只有一個但放很久：去', () => { expect(cupRunDue(c(CUPS_TOTAL - 1, 0, 1), TUB_STALE)).toBe(true) })
  })
})
