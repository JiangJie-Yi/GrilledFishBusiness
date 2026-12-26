import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COIN_LOW, drawerTotal, floatOf, openingFloat, smallOf, TOP_UP_MOST, type DrawerCash } from '@/game/money/till'
import { drawerSum, payWithSpare, spareStart, spareTotal, topUpFromSpare } from '@/game/money/spareCash'
import { CURRENCIES } from '@/data/currency'
import { COINS_IN, COINS_OUT, startTrip, TRIP_LEAST, TRIP_MOST, TRIP_NOTES_MOST, TRIP_PHASES, TRIP_QUIET_S, TRIP_S, TRIP_WAIT_MIN, tripFree, tripFromQueue, tripLeft, tripPast,
  tripTick, tripWanted, type Trip, type TripNow } from '@/game/money/spareTrip'

// (in yen but where it says so (item 1978: the money's the currency's shown): the notes and coins these scenarios speak of)
const COINS = smallOf('JPY'), TILL_FLOAT = floatOf('JPY')
/** a drawer some way into a busy night: the hundreds and the tens nearly gone, no five hundreds or fifties left */
const short = (): DrawerCash => ({ ...openingFloat('JPY'), 500: 0, 100: 1, 50: 0, 10: 2 })
const quiet = (o: Partial<TripNow> = {}): TripNow => ({ drawer: short(), seated: true, quiet: TRIP_QUIET_S + 1, keyBusy: false, counting: false, ...o })
const trip = () => startTrip(short(), spareStart('JPY'))!
/** a trip run through, `ready` at every wait (or never), a tenth of a second a step: the beats it went through, and how long it took */
function runThrough(tr: Trip, ready: boolean) {
  const seen: string[] = []
  let t = 0
  for (let cur: Trip | null = tr; cur && t < 60; t += 0.1) {
    if (seen[seen.length - 1] !== cur.phase) seen.push(cur.phase)
    cur = tripTick(cur, 0.1, ready)
  }
  return { seen, t }
}

// (item 1503, Origin's own: the next step of item 1414's change from the spare money; item 1639's drawers counted)
feature('收銀員去備用金抽屜換零錢，畫面上看得到（第 1503 項）', () => {
  scenario('零錢快沒了、櫃台空下來，收銀員才去換', ({ given, then, and }) => {
    given(`百圓剩 1 個、十圓剩 2 個（少於 ${COIN_LOW} 個）的抽屜，收銀員坐在收銀台`, (w) => { w.s = quiet() })
    then(`櫃台安靜 ${TRIP_QUIET_S} 秒以上：去換`, (w) => { expect(tripWanted(w.s)).toBe(true) })
    and('有客人剛結完帳、下一位就要到（安靜不到那麼久）：先不去', (w) => { expect(tripWanted({ ...w.s, quiet: TRIP_QUIET_S - 0.5 })).toBe(false) })
    and('零錢都還夠：不去', (w) => { expect(tripWanted({ ...w.s, drawer: openingFloat('JPY') })).toBe(false) })
    and('收銀椅上沒人（員工還沒到，或老闆自己站著收）：不去', (w) => { expect(tripWanted({ ...w.s, seated: false })).toBe(false) })
    and('玩家正拿著老闆的鑰匙圈：不去搶', (w) => { expect(tripWanted({ ...w.s, keyBusy: true })).toBe(false) })
    and('開店前點零錢、打烊後老闆收錢時：不去', (w) => { expect(tripWanted({ ...w.s, counting: true })).toBe(false) })
    and('抽屜裡已經沒有千圓以上的鈔票：沒得換，不去', (w) => { expect(tripWanted({ ...w.s, drawer: { ...short(), 1000: 0, 5000: 0, 10000: 0 } })).toBe(false) })
  })

  scenario('最後點餐以後，有客人正走過來付錢：收銀員先等他付完，再去換零錢（第 1842 項）', ({ given, then, and }) => {
    given('零錢快沒了、櫃台空著；一位客人剛從吧台起身要來結帳', (w) => { w.s = quiet({ coming: true }) })
    then('先不去', (w) => { expect(tripWanted(w.s)).toBe(false) })
    and('結帳當下排好的那幾趟也先等著', (w) => { expect(tripFree(w.s)).toBe(false) })
    and('他付完、沒有別人要來了：去換', (w) => { expect(tripWanted({ ...w.s, coming: false })).toBe(true) })
  })

  scenario('一趟就把每種零錢都補回 10 個（去右邊不上鎖的零錢抽屜）', ({ given, when, then, and }) => {
    given('百圓、十圓快沒了，沒有五百圓、五十圓的抽屜；備用金照開店時的數量', (w) => { w.d = short(); w.sp = spareStart('JPY') })
    when('收銀員出發', (w) => { w.tr = startTrip(w.d, w.sp); w.up = topUpFromSpare(w.d, w.sp) })
    then(`去右邊（零錢）抽屜，帶去換的千圓鈔不超過 ${TOP_UP_MOST} 張`, (w) => {
      expect(w.tr.drawer).toBe(1)
      expect(w.tr.notes).toBeGreaterThan(0)
      expect(w.tr.notes).toBeLessThanOrEqual(TOP_UP_MOST)
    })
    and('換完收銀機的總額一樣，兩個抽屜的總額也一樣', (w) => {
      expect(drawerTotal(w.up.drawer)).toBe(drawerTotal(w.d))
      expect(spareTotal(w.up.spare)).toBe(spareTotal(w.sp))
      expect(drawerSum(w.up.spare, 0)).toBe(drawerSum(w.sp, 0))
    })
    and(`每種零錢都回到 ${TILL_FLOAT[1]} 個以上（沒用到 ${TOP_UP_MOST} 張的話）`, (w) => {
      if (w.tr.notes < TOP_UP_MOST) for (const k of COINS) expect(w.up.drawer[k]).toBeGreaterThanOrEqual(TILL_FLOAT[k])
    })
    and('只有一種零錢少一點：一張就夠', () => { expect(startTrip({ ...openingFloat('JPY'), 10: 2 }, spareStart('JPY'))?.notes).toBe(1) })
    and('右邊抽屜的硬幣也用光了：不去', () => {
      const sp = spareStart('JPY')
      for (const k of COINS) sp.coins[k] = 0
      expect(startTrip(short(), sp)).toBe(null)
    })
  })

  scenario('坐在收銀台的收銀員自己去補，結帳當下不偷偷補好', ({ given, when, then, and }) => {
    given('零錢只剩一點的收銀機，客人剛好付了一張千圓', (w) => { w.d = { ...openingFloat('JPY'), 100: 2, 10: 2 } })
    when('收銀員坐在位子上（不在當下補）', (w) => { w.p = payWithSpare(w.d, spareStart('JPY'), 1000, 1000, false) })
    then('結帳後零錢還是少的、沒有排去抽屜的趟次（等她有空自己去）', (w) => {
      expect(w.p.drawer[100]).toBe(2)
      expect(w.p.trips).toEqual([])
      expect(tripWanted(quiet({ drawer: w.p.drawer }))).toBe(true)
    })
    and('沒有收銀員坐著（代收、自動經營）：跟以前一樣當下補好', (w) => {
      const p = payWithSpare(w.d, spareStart('JPY'), 1000, 1000)
      expect(p.drawer[100]).toBeGreaterThanOrEqual(TILL_FLOAT[100])
      expect(p.trips.length).toBeGreaterThan(0)
    })
  })

  scenario('結帳時去抽屜換的那幾趟（第 1639 項），她有空時照樣做給客人看，同一個抽屜連著的合成一趟', ({ given, when, then, and }) => {
    given('結帳時去了右邊兩次、左邊一次', (w) => { w.q = [1, 1, 0] })
    when('她有空', (w) => { w.a = tripFromQueue(w.q, 'JPY'); w.b = tripFromQueue(w.q, 'JPY') })
    then('先右邊一趟、帶兩張千圓；再左邊一趟、帶一張大鈔', (w) => {
      expect([w.a.drawer, w.a.notes, w.a.note]).toEqual([1, 2, 1000])
      expect([w.b.drawer, w.b.notes, w.b.note]).toEqual([0, 1, 10000])
    })
    and('這些帳已經記好了，不會再記一次；排隊的都做完了', (w) => {
      expect(w.a.paid && w.b.paid).toBe(true)
      expect(w.q).toEqual([])
      expect(tripFromQueue(w.q)).toBe(null)
    })
    and(`一趟最多帶 ${TRIP_NOTES_MOST} 張`, () => { expect(tripFromQueue([1, 1, 1, 1, 1, 1])?.notes).toBe(TRIP_NOTES_MOST) })
    and('手上拿的是那種幣別的鈔票：台幣帶百元、美元帶五元去換零錢；換大鈔帶千元、20 元（第 1978 項）', () => {
      expect(CURRENCIES.map((c) => tripFromQueue([1], c)!.note)).toEqual([100, 1000, 500])
      expect(CURRENCIES.map((c) => tripFromQueue([0], c)!.note)).toEqual([1000, 10000, 2000])
    })
  })

  scenario('動作依序做完：拿鈔、轉身、拉開抽屜、放鈔、拿硬幣、推回去、轉回來倒進零錢盤', ({ given, when, then, and }) => {
    given('一趟換錢', (w) => { w.tr = trip() })
    when('抽屜和鑰匙每一步都馬上好', (w) => { w.r = runThrough(w.tr, true) })
    then('每一拍都有、照順序', (w) => { expect(w.r.seen).toEqual([...TRIP_PHASES]) })
    and(`整趟約 ${TRIP_LEAST.toFixed(1)} 秒，不超過 11 秒（不是一閃而過，也不拖）`, (w) => {
      expect(w.r.t).toBeGreaterThan(TRIP_LEAST - 0.2)
      expect(w.r.t).toBeLessThan(11)
    })
  })

  scenario('抽屜還沒拉出來（左邊的還要先把鑰匙拿過去開鎖）：她等著，但不會卡住', ({ given, when, then, and }) => {
    given('走到拉開抽屜那一拍', (w) => {
      w.tr = trip()
      while (w.tr.phase !== 'open') tripTick(w.tr, 0.05, false)
    })
    when(`抽屜還沒好，過了 ${TRIP_WAIT_MIN + 0.3} 秒`, (w) => { tripTick(w.tr, TRIP_WAIT_MIN + 0.3, false) })
    then('還在等', (w) => { expect(w.tr.phase).toBe('open') })
    and('抽屜一好就往下做', (w) => { tripTick(w.tr, 0.05, true); expect(w.tr.phase).toBe('note') })
    and(`一直沒好也最多等 ${TRIP_S.open} 秒；整趟最多 ${TRIP_MOST.toFixed(1)} 秒`, () => {
      const tr = trip()
      while (tr.phase !== 'open') tripTick(tr, 0.05, false)
      tripTick(tr, TRIP_S.open + 0.01, false)
      expect(tr.phase).toBe('note')
      expect(runThrough(trip(), false).t).toBeLessThan(TRIP_MOST + 0.3)
    })
  })

  scenario('她去換零錢時，來結帳的客人在隊伍裡等她回來（像接電話時一樣）', ({ given, then, and }) => {
    given('剛出發的一趟', (w) => { w.tr = trip() })
    then(`估計還要約 ${TRIP_LEAST.toFixed(1)} 秒`, (w) => { expect(tripLeft(w.tr)).toBeCloseTo(TRIP_LEAST, 5) })
    and('做到一半，剩的時間跟著變少', (w) => {
      const was = tripLeft(w.tr)
      while (w.tr.phase !== 'scoop') tripTick(w.tr, 0.1, true)
      expect(tripLeft(w.tr)).toBeLessThan(was / 2 + 1)
      expect(tripLeft(w.tr)).toBeGreaterThan(0)
    })
  })

  scenario('硬幣從備用金抽屜拿出來以後，才倒進收銀機', ({ given, then, and }) => {
    given('拿硬幣與倒進零錢盤的時刻', (w) => { w.tr = trip() })
    then('先拿出來', (w) => {
      expect(tripPast(w.tr, COINS_OUT)).toBe(false)
      while (!tripPast(w.tr, COINS_OUT)) tripTick(w.tr, 0.05, true)
      expect(w.tr.phase).toBe(COINS_OUT.phase)
      expect(tripPast(w.tr, COINS_IN)).toBe(false)
    })
    and('轉回收銀機、抽屜拉出來以後才倒進去', (w) => {
      while (!tripPast(w.tr, COINS_IN)) tripTick(w.tr, 0.05, true)
      expect(w.tr.phase).toBe('pour')
    })
  })
})
