import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ASK_S, LET_BY_MIN, OVER_BEAT_MS, SEEN_OUT_MIN, SHUT_MOST, STUCK_MIN, UNSEEN_MS, UNSEEN_OUT_MIN, UNSEEN_OUT_MS, askBow, askNext, newStuck, nightOver, seenNow, stuckStep, type Stuck } from '@/game/service/closing'
import { SEEN_MOST } from '@/game/guests/lastOrders'
import { CLOSE_ASK } from '@/data/talkLines'
import { clockIn, clockOut, goneHome, ON_DUTY, SHOP } from '@/game/world/shopState'

// (item 1842, the Commander's: a busy night at x3, the day's sheet up with three customers still in the till's line, gone with it)
feature('結算表等店裡的人都走完才跳（第 1842 項）', () => {
  const now = { bare: 0, seen: true, since: 0, away: 0, awayMin: 0, late: 60 }
  scenario('畫面開著：最後一位客人出門、最後一位員工離開畫面，再停一拍', ({ given, then, but, and }) => {
    given('員工還有一位在往外走', (w) => { w.now = { ...now, since: 40, late: 100 } })
    then('走多久都等，結算表不跳', (w) => { expect(nightOver(w.now)).toBe(false) })
    but('都走完一拍以後就跳', (w) => { expect(nightOver({ ...w.now, bare: OVER_BEAT_MS + 1 })).toBe(true) })
    and('真的有人卡住，也有個最後的時間', () => { expect(nightOver({ ...now, since: SEEN_OUT_MIN })).toBe(true); expect(nightOver({ ...now, late: SHUT_MOST })).toBe(true) })
  })
  scenario('累壞的外場手腳慢一半，打烊四個小時以後還在水槽洗筷子', ({ given, then, and }) => {
    given('最後一位客人很晚才走，手上的事還沒收完', (w) => { w.now = { ...now, since: 0, late: SEEN_MOST + 40 } })
    then('結算表等他收完、走出門才跳，不會讓他憑空不見', (w) => { expect(nightOver(w.now)).toBe(false) })
    and('收完了走出門，一樣算出門的時間', (w) => { expect(nightOver({ ...w.now, since: 20 })).toBe(false); expect(nightOver({ ...w.now, bare: OVER_BEAT_MS + 1 })).toBe(true) })
  })
  scenario('視窗收起來、畫面沒有在畫的時候，照原本的時間上限', ({ given, then, and, but }) => {
    given('員工走到一半視窗收起來，店裡的人都不會動了', (w) => { w.now = { ...now, seen: false } })
    then('40 秒或 45 遊戲分以後照樣結算', (w) => { expect(nightOver({ ...w.now, away: UNSEEN_OUT_MS + 1 })).toBe(true); expect(nightOver({ ...w.now, awayMin: UNSEEN_OUT_MIN })).toBe(true) })
    but('只離開一下下，不會馬上結算', (w) => { expect(nightOver({ ...w.now, since: 44, away: 6000, awayMin: 6 })).toBe(false) })
    and('幾秒沒有畫一格，才算收起來', () => { expect(seenNow(10000, 10000 - UNSEEN_MS + 1)).toBe(true); expect(seenNow(10000, 10000 - UNSEEN_MS)).toBe(false) })
  })
})

// (item 1842: SHOP.leaving let go of at once, the crew taken off by the redraw a quarter of a second after: all of them stood back at their work meanwhile)
feature('結算表跳出來的那一刻，回家的人不會又在原位閃一下（第 1842 項）', () => {
  scenario('最後一位走出門，店關上，畫面還沒重畫', ({ given, when, then, and, but }) => {
    given('三廚走出門了，收銀也走出門了，外場剛走出去', () => { ON_DUTY.in.clear(); ON_DUTY.out.clear(); SHOP.leaving = true; for (const id of ['sous', 'cashier', 'server']) { clockIn(id, 900); clockOut(id) } })
    then('還在下班的時候，照他們走的路畫', () => { expect(goneHome('sous')).toBe(false) })
    when('都走完了，店關上', () => { SHOP.leaving = false })
    then('沒有一位又站回原位', () => { for (const id of ['sous', 'cashier', 'server']) expect(goneHome(id)).toBe(true) })
    but('隔天一早重新算，來上班的照樣看得到', () => { ON_DUTY.in.clear(); ON_DUTY.out.clear(); clockIn('sous', 2400); expect(goneHome('sous')).toBe(false) })
    and('還沒走的不受影響', () => { expect(goneHome('chef')).toBe(false); ON_DUTY.in.clear() })
  })
})

feature('打烊後，外場請吃完還坐著的客人結帳（第 1842 項）', () => {
  scenario('先請吃完最久的那位，每位只請一次', ({ given, then, and }) => {
    const sat = [{ id: 7, since: 900 }, { id: 3, since: 400 }, { id: 5, since: 650 }]
    given('三位都吃完了，坐著等隊伍有空', () => {})
    then('先請最早吃完的', () => { expect(askNext(sat, new Set())?.id).toBe(3) })
    and('再來是下一位，請過的不再請', () => { expect(askNext(sat, new Set([3]))?.id).toBe(5); expect(askNext(sat, new Set([3, 5]))?.id).toBe(7) })
    and('都請過了，就沒有了', () => { expect(askNext(sat, new Set([3, 5, 7]))).toBeNull(); expect(askNext([], new Set())).toBeNull() })
  })
  scenario('三種語言都有得說，客人也有得回', ({ then, and }) => {
    then('外場問要不要結帳', () => { for (const x of CLOSE_ASK.zh) expect(x.ask).toMatch(/結帳/); for (const x of CLOSE_ASK.ja) expect(x.ask).toMatch(/会計/); for (const x of CLOSE_ASK.en) expect(x.ask).toMatch(/bill/) })
    and('客人每一句都接得上，句數一樣多', () => {
      for (const l of ['ja', 'en'] as const) expect(CLOSE_ASK[l].map((x) => [!!x.line, x.back.length])).toEqual(CLOSE_ASK.zh.map((x) => [!!x.line, x.back.length]))
      for (const x of CLOSE_ASK.zh) expect(x.back.length).toBeGreaterThan(1)
    })
    and('櫃台有人在結、櫃台空著，都有得說', () => { expect(CLOSE_ASK.zh.filter((x) => x.line).length).toBeGreaterThan(1); expect(CLOSE_ASK.zh.filter((x) => !x.line).length).toBeGreaterThan(1) })
  })
})

feature('外場站在客人旁邊問，欠個身（第 1842 項）', () => {
  scenario('低下去、停一下、直起來，走之前已經站直', ({ then, and }) => {
    then('從站直開始，中間彎到底', () => { expect(askBow(0)).toBe(0); expect(askBow(0.8)).toBe(1) })
    and('離開之前已經站直', () => { expect(askBow(ASK_S)).toBe(0) })
    and('一格一格都是順的，沒有跳', () => { for (let t = 0; t < ASK_S; t += 1 / 60) expect(Math.abs(askBow(t + 1 / 60) - askBow(t))).toBeLessThan(0.08) })
  })
})

feature('打烊後走不動的人，重新給他一條路，不會被清掉（第 1842 項）', () => {
  /** `min` of the game's minutes, sixty frames to each: held where they are (or on their way), what they wait on moving or not; whether they were ever let by */
  const pass = (s: Stuck, min: number, held: boolean, moving = false) => { let by = 0; for (let i = 0; i < min * 60; i++) if (stuckStep(s, 1 / 60, held ? 5 : 5 + i / 60, moving)) by++; return by / 60 }
  scenario('看得見、又十分鐘沒有進展', ({ given, when, then, but, and }) => {
    given('一位客人停在門邊，前面沒有人在動', (w) => { w.s = newStuck(); expect(pass(w.s, STUCK_MIN - 0.5, true)).toBe(0) })
    when('過了十遊戲分', (w) => { w.by = pass(w.s, 1 + LET_BY_MIN, true) })
    then('擋住他的不再擋他一陣子，讓他走過去', (w) => { expect(w.by).toBeGreaterThan(LET_BY_MIN - 0.1); expect(w.by).toBeLessThan(LET_BY_MIN + 0.1) })
    but('走過去以後再碰到下一個要等的，照樣等', (w) => { expect(pass(w.s, STUCK_MIN - 1, true)).toBe(0) })
    and('一直沒路，每十分鐘再讓他過一次', (w) => { expect(pass(w.s, STUCK_MIN * 2, true)).toBeGreaterThan(0) })
  })
  scenario('在走的、排在有前進的隊伍裡的，都不算走不動', ({ then, and }) => {
    then('自己在走，走多久都不會被當成卡住', () => { expect(pass(newStuck(), 60, false)).toBe(0) })
    and('前面有人在結帳，等多久都不會插到前面去', () => { expect(pass(newStuck(), 60, true, true)).toBe(0) })
  })
})
