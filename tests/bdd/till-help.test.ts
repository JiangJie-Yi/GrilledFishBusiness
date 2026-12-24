// 沒有收銀員時的櫃台（店主第 1858 項：「把每位員工的效益最大化，盡可能不有閒置狀況」）：廚房唯一的廚師被叫去櫃台站了兩小時，十張單沒人備
import { expect } from 'vitest'
import { backFromTill, payerWaits, toTheTill, TILL_ALONE } from '@/game/staff/tillHelp'
import { feature, scenario } from './bdd'

feature('沒有收銀員時，結帳不耽誤廚房與外場', () => {
  const up = { up: true, waited: 1, phone: false, coming: false, due: false }
  scenario('有人到櫃台要結帳', ({ given, then, and, but }) => {
    given('店裡沒有收銀員與掌櫃', () => {})
    then('手上沒事的人過去幫忙結帳', () => { expect(toTheTill(up)).toBe(true) })
    and('已經有人過去了就不用再去一個', () => { expect(toTheTill({ ...up, coming: true })).toBe(false) })
    but('有單要備、有菜要端的人不去', () => { expect(toTheTill({ ...up, due: true })).toBe(false) })
    and('客人已經自己在按收銀機了，也不用再去', () => { expect(toTheTill({ ...up, waited: TILL_ALONE + 1 })).toBe(false) })
    and('電話響了還是要有人去接', () => { expect(toTheTill({ ...up, waited: 20, phone: true, due: true })).toBe(true) })
  })
  scenario('沒人能過去時', ({ given, then, and }) => {
    given('大家都在忙', () => {})
    then('客人等幾秒就自己結帳，不會一直站著', () => { expect(payerWaits(false)).toBeLessThanOrEqual(10) })
    and('有人正走過來就等他', () => { expect(payerWaits(true)).toBeGreaterThan(30) })
  })
  scenario('站在櫃台幫忙結帳的人', ({ given, then, and, but }) => {
    given('後面還排著人', () => {})
    then('自己的工作沒在等，就把後面的也結完', () => { expect(backFromTill({ serving: false, line: true, due: false })).toBe(false) })
    but('廚房有單、有菜要端，結完手上這位就回去', () => { expect(backFromTill({ serving: false, line: true, due: true })).toBe(true) })
    and('結到一半不會丟下客人走掉', () => { expect(backFromTill({ serving: true, line: true, due: true })).toBe(false) })
    and('沒有人要結帳了就回去', () => { expect(backFromTill({ serving: false, line: false, due: false })).toBe(true) })
  })
})
