// 沒有收銀員時的櫃台。店主第 1936 項：「有BUG，沒人在櫃檯，客人竟然會自動買單」；第 1858 項：「把每位員工的效益最大化，盡可能不有閒置狀況」（廚房唯一的廚師被叫去櫃台站了兩小時，十張單沒人備）
import { expect } from 'vitest'
import * as tillHelp from '@/game/staff/tillHelp'
import { backFromTill, toTheTill, TILL_CALLS, TILL_COOK, TILL_FLOOR } from '@/game/staff/tillHelp'
import { feature, scenario } from './bdd'

feature('沒有收銀員時，一定有人過來收錢', () => {
  const up = { up: true, waited: 1, phone: false, coming: false, due: false, cook: false }
  scenario('有人到櫃台要結帳', ({ given, then, and, but }) => {
    given('店裡沒有收銀員與掌櫃', () => {})
    then('手上沒事的人馬上過去', () => { expect(toTheTill(up)).toBe(true); expect(toTheTill({ ...up, cook: true })).toBe(true) })
    and('已經有人過去了就不用再去一個', () => { expect(toTheTill({ ...up, coming: true })).toBe(false) })
    but('有菜要端的外場先端，客人等了幾秒就先去結帳', () => {
      expect(toTheTill({ ...up, due: true })).toBe(false)
      expect(toTheTill({ ...up, due: true, waited: TILL_FLOOR })).toBe(true)
    })
    and('有單要備的廚師最後才去：外場都沒人過來才輪到他', () => {
      expect(toTheTill({ ...up, due: true, cook: true, waited: TILL_FLOOR })).toBe(false)
      expect(toTheTill({ ...up, due: true, cook: true, waited: TILL_COOK })).toBe(true)
      expect(TILL_COOK).toBeGreaterThan(TILL_FLOOR + 5)
    })
    and('電話響了也有人去接', () => { expect(toTheTill({ ...up, waited: 0, phone: true, due: true, cook: true })).toBe(true) })
  })
  scenario('大家都在忙', ({ given, when, then, and }) => {
    given('客人站在櫃台前，櫃台後面沒有人', () => {})
    when('等了再久', () => {})
    then('都還是有人會過來，不會變成客人自己結帳', () => {
      for (const waited of [TILL_COOK, 45, 90, 600]) for (const cook of [false, true]) expect(toTheTill({ ...up, due: true, cook, waited })).toBe(true)
      expect(Object.keys(tillHelp)).not.toContain('payerWaits')
    })
    and('等一下沒看到人，客人會出聲叫人', () => { expect(TILL_CALLS).toBeLessThan(TILL_COOK) })
  })
  scenario('站在櫃台幫忙結帳的人', ({ given, then, and, but }) => {
    const at = { serving: false, next: true, more: false, due: false, cook: false }
    given('後面還排著人', () => {})
    then('外場把排著的都結完再走，不來回跑', () => { expect(backFromTill(at)).toBe(false); expect(backFromTill({ ...at, due: true })).toBe(false) })
    but('廚師有單在等，結完手上這位就回廚房', () => { expect(backFromTill({ ...at, due: true, cook: true })).toBe(true) })
    and('結到一半不會丟下客人走掉', () => { expect(backFromTill({ ...at, serving: true, due: true, cook: true })).toBe(false) })
    and('沒有人要結帳了就回去', () => { expect(backFromTill({ ...at, next: false })).toBe(true) })
    and('打烊時還有人吃完坐著等結帳，手上沒事的就留在櫃台', () => {
      expect(backFromTill({ ...at, next: false, more: true })).toBe(false)
      expect(backFromTill({ ...at, next: false, more: true, due: true })).toBe(true)
    })
  })
})
