import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { TILL_EDGE, TILL_MIND, TILL_REACH, overTill, ringsUp, tillMindOver, tillSeatFor } from '@/game/money/ownerTill'

// (the till as it stands: its counter 1.2 x 0.82, the cashier's chair 0.70 behind its middle, the helper's stool 0.49 along from it)
const W = 1.2, D = 0.82
const SEATS = [[0.05, 0.7], [-0.44, 0.68]] as const

feature('老闆拖到收銀台：收銀台發亮，放開就坐下來顧收銀（第 1103 項）', () => {
  scenario('拖著老闆到收銀台：在櫃檯後半（靠椅子那側）上方、或兩張椅子旁邊，就是「放到收銀台」', ({ then, and, but }) => {
    then('在櫃檯後半上方', () => { expect(overTill(0.3, 0.2, W, D, SEATS)).toBe(true) })
    and('在櫃檯後面、兩張椅子之間（店主截圖裡放的地方）', () => { expect(overTill(-0.2, 0.75, W, D, SEATS)).toBe(true) })
    and(`離櫃檯邊 ${TILL_EDGE * 100} 公分內也算`, () => { expect(overTill(W / 2 + TILL_EDGE - 0.01, 0.1, W, D, SEATS)).toBe(true) })
    but(`離椅子超過 ${TILL_REACH * 100} 公分、又不在櫃檯上：不算（照舊站在放下的地方）`, () => { expect(overTill(0.05, 0.7 + TILL_REACH + 0.05, W, D, SEATS)).toBe(false) })
    and('在櫃檯前半、客人那一側：不算（放開會穿過櫃檯滑到椅子上）', () => { expect(overTill(0.3, -0.2, W, D, SEATS)).toBe(false) })
    and('在櫃檯前面一步之外：不算', () => { expect(overTill(0, -D / 2 - 0.3, W, D, SEATS)).toBe(false) })
  })
  scenario('今晚沒排收銀員：老闆坐收銀員的椅子，自己幫客人結帳', ({ given, then, and }) => {
    given('今晚的班表沒有收銀員', (w) => { w.seat = tillSeatFor(0) })
    then('他坐收銀員的椅子', (w) => { expect(w.seat).toBe('cashier') })
    and('要結帳的客人由他來結（不用等外場被叫過來）', (w) => { expect(ringsUp(w.seat)).toBe(true) })
  })
  scenario('今晚有收銀員：老闆坐旁邊的助手凳陪著，結帳照舊是收銀員', ({ given, then, and }) => {
    given('今晚的班表有收銀員', (w) => { w.seat = tillSeatFor(1) })
    then('他坐助手凳，不搶收銀員的椅子', (w) => { expect(w.seat).toBe('helper') })
    and('結帳不由他來', (w) => { expect(ringsUp(w.seat)).toBe(false) })
  })
  scenario('今晚有兩位收銀員：兩張椅子都有人，老闆放不上去（第 1409 項）', ({ then }) => {
    then('沒有他的位子', () => { expect(tillSeatFor(2)).toBe(null) })
  })
  scenario('營業中顧收銀：還有人要結帳就不走；沒人了、也坐夠了，才回爐前', ({ given, then, and }) => {
    const stay = TILL_MIND.open[0]
    given(`坐在收銀員的椅子上顧收銀，至少顧 ${stay} 秒`, (w) => { w.ringing = ringsUp('cashier') })
    then('還沒坐夠：不走', (w) => { expect(tillMindOver(stay - 1, stay, w.ringing, 0, false)).toBe(false) })
    and('坐夠了，但還有兩位在往收銀台走：不走', (w) => { expect(tillMindOver(stay + 5, stay, w.ringing, 2, false)).toBe(false) })
    and('坐夠了，有人正在付錢：不走', (w) => { expect(tillMindOver(stay + 5, stay, w.ringing, 0, true)).toBe(false) })
    and('坐夠了，也沒人要結帳：回爐前', (w) => { expect(tillMindOver(stay + 5, stay, w.ringing, 0, false)).toBe(true) })
  })
  scenario(`客人一直來結帳：最多顧 ${TILL_MIND.most} 秒就回爐前（廚房在等他烤）`, ({ then }) => {
    then('一直有人排隊也一樣', () => { expect(tillMindOver(TILL_MIND.most, TILL_MIND.open[0], true, 3, true)).toBe(true) })
  })
  scenario('坐在助手凳陪收銀員：坐夠了就走，不管還有沒有人要結帳', ({ then, but }) => {
    then('還沒坐夠：不走', () => { expect(tillMindOver(10, 20, ringsUp('helper'), 3, true)).toBe(false) })
    but('坐夠了：走（結帳是收銀員的事）', () => { expect(tillMindOver(21, 20, ringsUp('helper'), 3, true)).toBe(true) })
  })
})
