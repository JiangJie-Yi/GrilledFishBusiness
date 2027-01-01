import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOX_LOW, FRIDGE_SHORT, ROLL_LOW, drinksToOrder, keeperIn, stockerChore } from '@/game/stock/stocker'
import { CASE_SIZE } from '@/game/stock/drinkStock'

const calm = { rolls: { m: 1, f: 1 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [200, 200, 200], seatTaken: () => false, spares: 5 }

feature('倉儲員工：自己進貨、補貨，走去補飲料、吧台的衛生紙、廁所的捲筒衛生紙', () => {
  scenario('米桶剩不到一鍋、旁邊還有沒開的米袋：去開一袋倒進桶裡（第 1952 項）', ({ then, and, but }) => {
    then('去倒米', () => { expect(stockerChore({ ...calm, rice: true })).toEqual({ kind: 'rice' }) })
    and('倒完米再去倒垃圾、補飲料', () => { expect(stockerChore({ ...calm, rice: true, bin: 'rubbish', fridgeShort: [9, 9] })).toEqual({ kind: 'rice' }) })
    but('廁所沒紙、飲水機沒水、紙杯沒了，有客人在等：先去', () => {
      expect(stockerChore({ ...calm, rice: true, rolls: { m: 0, f: 1 } })).toEqual({ kind: 'roll', who: 'm' })
      expect(stockerChore({ ...calm, rice: true, jug: true })).toEqual({ kind: 'jug' })
      expect(stockerChore({ ...calm, rice: true, cups: true })).toEqual({ kind: 'cups' })
    })
  })
  scenario('送來的米還在儲藏室：倉儲抱到米桶旁疊好（第 2021 項）', ({ then, and, but }) => {
    then('米桶旁一袋都沒有：倒垃圾、補飲料之前先去搬', () => { expect(stockerChore({ ...calm, sack: 'now', bin: 'rubbish', fridgeShort: [9, 9] })).toEqual({ kind: 'sack' }) })
    and('米桶旁還有：別的都忙完了再搬', () => {
      expect(stockerChore({ ...calm, sack: 'later', fridgeShort: [9, 9] })).toEqual({ kind: 'drinks', unit: 0 })
      expect(stockerChore({ ...calm, sack: 'later', boxes: [200, BOX_LOW - 1, 200] })).toEqual({ kind: 'tissue', seat: 1 })
      expect(stockerChore({ ...calm, sack: 'later' })).toEqual({ kind: 'sack' })
    })
    but('米桶快見底、旁邊有一袋：先倒那一袋', () => { expect(stockerChore({ ...calm, sack: 'now', rice: true })).toEqual({ kind: 'rice' }) })
    and('沒有米要搬：不跑', () => { expect(stockerChore({ ...calm, sack: null })).toBeNull() })
  })
  scenario('廁所的衛生紙快用完了（不到四分之一捲），沒人在用就先去換', ({ then, but }) => {
    then('女廁快沒了：去換女廁的', () => { expect(stockerChore({ ...calm, rolls: { m: 1, f: ROLL_LOW - 0.05 } })).toEqual({ kind: 'roll', who: 'f' }) })
    but('有人在用：先不進去', () => { expect(stockerChore({ ...calm, rolls: { m: 1, f: 0.1 }, wcBusy: { m: false, f: true } })).toBeNull() })
  })
  scenario(`飲料櫃缺 ${FRIDGE_SHORT} 個以上、後場補得了：去補`, ({ then, but }) => {
    then('第二台缺 5 個', () => { expect(stockerChore({ ...calm, fridgeShort: [1, 5] })).toEqual({ kind: 'drinks', unit: 1 }) })
    but('只缺 2 個：先不跑', () => { expect(stockerChore({ ...calm, fridgeShort: [2, 2] })).toBeNull() })
  })
  scenario('兩台都缺：先補缺得多的那台，一樣多先補第一台（第 541 項）', ({ then, and }) => {
    then('第一台缺 6、第二台缺 9：先補第二台', () => { expect(stockerChore({ ...calm, fridgeShort: [6, 9] })).toEqual({ kind: 'drinks', unit: 1 }) })
    and('第一台缺 9、第二台缺 6：先補第一台', () => { expect(stockerChore({ ...calm, fridgeShort: [9, 6] })).toEqual({ kind: 'drinks', unit: 0 }) })
    and('一樣多：先補第一台', () => { expect(stockerChore({ ...calm, fridgeShort: [7, 7] })).toEqual({ kind: 'drinks', unit: 0 }) })
  })
  scenario('有賣光的格子（後場補得上）的那台最優先：客人整種拿不到，比沒放滿要緊（第 541 項）', ({ then, and }) => {
    then('第一台缺 20 瓶但只是沒放滿、第二台缺 6 瓶其中 2 格賣光：先補第二台', () => {
      expect(stockerChore({ ...calm, fridgeShort: [20, 6], fridgeGaps: [0, 2] })).toEqual({ kind: 'drinks', unit: 1 })
    })
    and('賣光的格子一樣多：缺得多的先', () => {
      expect(stockerChore({ ...calm, fridgeShort: [20, 6], fridgeGaps: [1, 1] })).toEqual({ kind: 'drinks', unit: 0 })
    })
    and(`賣光的那台後場補不到 ${FRIDGE_SHORT} 瓶：先不跑那台`, () => {
      expect(stockerChore({ ...calm, fridgeShort: [20, 2], fridgeGaps: [0, 2] })).toEqual({ kind: 'drinks', unit: 0 })
    })
  })
  scenario('新店兩台都空：兩台輪流補，第二台不會因為第一台一直缺就一直輪不到（第 541 項）', ({ given, when, then, and }) => {
    given('後場補得了：第一台 300 瓶、第二台 270 瓶', (w) => { w.short = [300, 270]; w.trips = [] })
    when('倉儲一趟補 8 瓶，跑 20 趟', (w) => {
      for (let i = 0; i < 20; i++) {
        const c = stockerChore({ ...calm, fridgeShort: w.short })
        if (c?.kind !== 'drinks') break
        w.trips.push(c.unit)
        w.short[c.unit] -= 8
      }
    })
    then('第 5 趟就輪到第二台', (w) => { expect(w.trips.indexOf(1)).toBe(4) })
    and('20 趟裡兩台各補了 8 趟以上', (w) => {
      expect(w.trips.filter((u: number) => u === 0).length).toBeGreaterThanOrEqual(8)
      expect(w.trips.filter((u: number) => u === 1).length).toBeGreaterThanOrEqual(8)
    })
  })
  scenario(`吧台座位的衛生紙不到 ${BOX_LOW} 張、沒人坐、有備品：換一盒新的（最空的先）`, ({ then, and, but }) => {
    then('座位 1 剩 10 張、座位 2 剩 20 張：先換座位 1', () => {
      expect(stockerChore({ ...calm, boxes: [200, 10, 20] })).toEqual({ kind: 'tissue', seat: 1 })
    })
    but('座位 1 有人坐：換座位 2', () => {
      expect(stockerChore({ ...calm, boxes: [200, 10, 20], seatTaken: (n) => n === 1 })).toEqual({ kind: 'tissue', seat: 2 })
    })
    and('沒有備品了：不換', () => { expect(stockerChore({ ...calm, boxes: [200, 10, 20], spares: 0 })).toBeNull() })
  })
  scenario('廁所沒紙比補飲料、換衛生紙盒優先', ({ then }) => {
    then('三件都要做：先換廁所的', () => {
      expect(stockerChore({ ...calm, rolls: { m: 0, f: 1 }, fridgeShort: [6, 0], boxes: [5, 200, 200] })).toEqual({ kind: 'roll', who: 'm' })
    })
  })
  scenario('飲料後場（連同送貨中的）不到一箱就叫一箱（只叫飲料櫃有賣的；要等酒屋送，第 243 項提早叫）', ({ then, and }) => {
    then('啤酒剩 5 瓶（一箱 20）：叫', () => { expect(drinksToOrder({ beer: 5, cola: 30 }, ['beer', 'cola'])).toEqual(['beer']) })
    and(`可樂半箱（${CASE_SIZE.cola / 2}）：也叫（送來要時間）`, () => { expect(drinksToOrder({ cola: CASE_SIZE.cola / 2 }, ['cola'])).toEqual(['cola']) })
    and(`可樂剛好一箱（${CASE_SIZE.cola}）：不叫`, () => { expect(drinksToOrder({ cola: CASE_SIZE.cola }, ['cola'])).toEqual([]) })
    and('啤酒剩 5 瓶但已經叫了一箱在路上：不再叫', () => { expect(drinksToOrder({ beer: 5 }, ['beer'], { beer: 20 })).toEqual([]) })
    and('同一種在櫃子裡好幾格，只叫一次', () => { expect(drinksToOrder({ beer: 0 }, ['beer', 'beer', 'beer'])).toEqual(['beer']) })
  })
})

// (item 1100) who of the staff is in the shop: clocked in at their place, gone home (game/world/shopState's ON_DUTY, as App passes it),
// and whether the shop's open (SHOP.open: its staff are drawn only then)
const keepers = [{ id: 'tanaka', role: 'stock' }, { id: 'sato', role: 'stock' }, { id: 'mori', role: 'server' }]
const dutyNow = () => ({ in: new Map<string, number>(), out: new Set<string>() })

feature('倉儲只在店裡的時候巡貨：丟壞掉的、叫貨，都是當下在店裡的那一位做（第 1100 項）', () => {
  scenario('開店了，倉儲還在走進來的路上：還沒有人巡貨；走到自己的位置打卡後才由他巡', ({ given, when, then }) => {
    const duty = dutyNow()
    given('雇了田中，今天還沒打卡', () => { expect(keeperIn(keepers, { tanaka: {} }, duty, true)).toBeUndefined() })
    when('他走到自己的位置打卡', () => { duty.in.set('tanaka', 990) })
    then('由田中巡貨', () => { expect(keeperIn(keepers, { tanaka: {} }, duty, true)?.id).toBe('tanaka') })
  })
  scenario('收店後倉儲回家了：下班後不會再看到他丟壞掉的或叫貨', ({ given, when, then }) => {
    const duty = dutyNow()
    given('田中在班', () => { duty.in.set('tanaka', 990); expect(keeperIn(keepers, { tanaka: {} }, duty, true)?.id).toBe('tanaka') })
    when('收店後他走出門回家', () => { duty.out.add('tanaka') })
    then('沒有人巡貨', () => { expect(keeperIn(keepers, { tanaka: {} }, duty, true)).toBeUndefined() })
  })
  scenario('店關了，還沒走到門口就被收掉的倉儲（沒打到下班卡）也不算在店裡', ({ given, when, then }) => {
    const duty = dutyNow()
    given('田中在班，收店時往門口走', () => { duty.in.set('tanaka', 990); expect(keeperIn(keepers, { tanaka: {} }, duty, true)?.id).toBe('tanaka') })
    when('他還沒走到門口，店就關了（最晚出發後 40 秒或遊戲裡 45 分鐘）', () => { /* (not clocked out: duty.out without him) */ })
    then('沒有人巡貨', () => { expect(keeperIn(keepers, { tanaka: {} }, duty, false)).toBeUndefined() })
  })
  scenario('兩位倉儲輪班：巡貨的是今天在店裡的那一位，不是名單上的第一位', ({ given, then }) => {
    const duty = dutyNow()
    given('田中、佐藤都雇了，今天是佐藤的班，他已經打卡', () => { duty.in.set('sato', 995) })
    then('巡貨的是佐藤', () => { expect(keeperIn(keepers, { tanaka: {}, sato: {} }, duty, true)?.id).toBe('sato') })
  })
  scenario('不是倉儲、或沒雇的人，在店裡也不算', ({ given, then, but }) => {
    const duty = dutyNow()
    given('外場森打卡在店裡', () => { duty.in.set('mori', 990) })
    then('沒有人巡貨', () => { expect(keeperIn(keepers, { tanaka: {}, mori: {} }, duty, true)).toBeUndefined() })
    but('田中已經被辭退：就算記錄裡打過卡也不巡', () => {
      duty.in.set('tanaka', 990)
      expect(keeperIn(keepers, { mori: {} }, duty, true)).toBeUndefined()
    })
  })
})
