import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FETCH_HOLD, fetchTurn, platerFree, platerOf } from '@/game/kitchen/kitchenCrew'

const HOUSE = { id: 'house-chef', role: 'chef' }
/** (item 1844) an evening's moment for the second cook on his own: orders in their stores, nothing raw on the board, plates enough, food on the fire */
const LONE = { lone: true, due: 'bare' as null | 'some' | 'bare', fetched: false, held: 0, pots: false, plates: 5, racks: 20, onFire: 2 }
feature('內場分工：老闆掌爐、二廚取料穿串、三廚擺盤顧火', () => {
  scenario('有三廚時由三廚擺盤、顧火', ({ given, then }) => {
    given('雇了二廚與三廚', (w) => { w.crew = [{ id: 'a', role: 'chef' }, { id: 'b', role: 'sous' }] })
    then('擺盤的是三廚', (w) => { expect(platerOf(w.crew, HOUSE).id).toBe('b') })
  })
  scenario('沒有三廚時由二廚兼著做', ({ given, then, and }) => {
    given('只雇了二廚', (w) => { w.crew = [{ id: 'a', role: 'chef' }, { id: 'c', role: 'server' }] })
    then('擺盤的是二廚', (w) => { expect(platerOf(w.crew, HOUSE).id).toBe('a') })
    and('一個廚師都沒雇時是店裡自己的二廚', () => { expect(platerOf([{ id: 'c', role: 'server' }], HOUSE).id).toBe('house-chef') })
  })
  scenario('二廚正在取料或穿串時，不會被叫去拿盤子或炭', ({ then, and, but }) => {
    then('取料途中不走', () => { expect(platerFree(true, true)).toBe(false) })
    and('手上沒事時才去', () => { expect(platerFree(true, false)).toBe(true) })
    but('三廚不受二廚影響', () => { expect(platerFree(false, true)).toBe(true) })
  })
  // (item 1844: with no third cook the orders were never among what he picked from: eight waiting, the board and the fire bare)
  scenario('廚房只有二廚一個人：料理板上沒有生的、又有單子在等，就先去拿料', ({ then, and, but }) => {
    then('排在其他有人在等的事前面', () => { expect(fetchTurn(LONE)).toBe('first') })
    and('料理板上還有生的時，先做別人在等的事，拿料排在雜事前面', () => { expect(fetchTurn({ ...LONE, due: 'some' })).toBe('after') })
    but('沒有單子在等時，照原本的順序', () => { expect(fetchTurn({ ...LONE, due: null })).toBeNull() })
    and('有三廚時，照原本的順序', () => { expect(fetchTurn({ ...LONE, lone: false })).toBeNull() })
  })
  scenario('拿料與別人在等的事輪流，沒有一邊一直沒人做', ({ given, when, then }) => {
    given('單子一直來，別人在等的事也一直有', (w) => { w.did = []; w.fetched = false })
    when('他連做八件', (w) => {
      for (let i = 0; i < 8; i++) {
        const goes = fetchTurn({ ...LONE, fetched: w.fetched }) === 'first'
        w.did.push(goes ? '料' : '別'); w.fetched = goes
      }
    })
    then('一趟料、一件別的', (w) => { expect(w.did.join('')).toBe('料別料別料別料別') })
  })
  // (measured on a busy night with the orders before the pots too: the rice 20 of the game's minutes later than before, the soup 16)
  scenario('飯鍋、湯鍋空著有人在等，或酒等很久了，先做這些再去拿料', ({ then, but, and }) => {
    then('鍋子先開', () => { expect(fetchTurn({ ...LONE, pots: true })).toBe('after') })
    but('鍋子都好了就先去拿料', () => { expect(fetchTurn({ ...LONE, pots: false })).toBe('first') })
    and('盤子沒了也先開鍋子', () => { expect(fetchTurn({ ...LONE, pots: true, plates: 0 })).toBe('after') })
  })
  scenario('火上有東西、裝盤處一個盤子都沒有時，先拿盤子再去拿料', ({ then, but, and }) => {
    then('先拿盤子', () => { expect(fetchTurn({ ...LONE, plates: 0 })).toBe('plates') })
    but('還有盤子就先去拿料', () => { expect(fetchTurn({ ...LONE, plates: 1 })).toBe('first') })
    and('火上沒有東西時，先去拿料', () => { expect(fetchTurn({ ...LONE, plates: 0, onFire: 0 })).toBe('first') })
    and('架上也沒有盤子時，先去拿料', () => { expect(fetchTurn({ ...LONE, plates: 0, racks: 0 })).toBe('first') })
  })
  scenario('一直沒有輪到他去拿料時，不會站著不動', ({ then, but }) => {
    then('等到時間就去做別的事', () => { expect(fetchTurn({ ...LONE, held: FETCH_HOLD })).toBeNull() })
    but('還沒到時間先等著', () => { expect(fetchTurn({ ...LONE, held: FETCH_HOLD - 0.5 })).toBe('first') })
  })
})
