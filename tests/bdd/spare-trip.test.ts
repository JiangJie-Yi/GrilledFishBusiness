import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COIN_LOW, COINS, drawerTotal, openingFloat, TILL_FLOAT, TOP_UP_MOST, type DrawerCash } from '@/game/money/till'
import { COINS_IN, COINS_OUT, startTrip, TRIP_LEAST, TRIP_MOST, TRIP_PHASES, TRIP_QUIET_S, TRIP_S, TRIP_WAIT_MIN, tripLeft, tripPast, tripTick, tripWanted, type Trip, type TripNow } from '@/game/money/spareTrip'

/** a drawer some way into a busy night: the hundreds and the tens nearly gone, no five hundreds or fifties left */
const short = (): DrawerCash => ({ ...openingFloat(), 500: 0, 100: 1, 50: 0, 10: 2 })
const quiet = (o: Partial<TripNow> = {}): TripNow => ({ drawer: short(), seated: true, quiet: TRIP_QUIET_S + 1, keyBusy: false, counting: false, ...o })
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

// (item 1503, Origin's own: the next step of item 1414's change from the spare money)
feature('收銀員去備用金抽屜換零錢，畫面上看得到（第 1503 項）', () => {
  scenario('零錢快沒了、櫃台空下來，收銀員才去換', ({ given, then, and }) => {
    given(`百圓剩 1 個、十圓剩 2 個（少於 ${COIN_LOW} 個）的抽屜，收銀員坐在收銀台`, (w) => { w.s = quiet() })
    then(`櫃台安靜 ${TRIP_QUIET_S} 秒以上：去換`, (w) => { expect(tripWanted(w.s)).toBe(true) })
    and('有客人剛結完帳、下一位就要到（安靜不到那麼久）：先不去', (w) => { expect(tripWanted({ ...w.s, quiet: TRIP_QUIET_S - 0.5 })).toBe(false) })
    and('零錢都還夠：不去', (w) => { expect(tripWanted({ ...w.s, drawer: openingFloat() })).toBe(false) })
    and('收銀椅上沒人（員工還沒到，或老闆自己站著收）：不去', (w) => { expect(tripWanted({ ...w.s, seated: false })).toBe(false) })
    and('玩家正拿著老闆的鑰匙圈：不去搶', (w) => { expect(tripWanted({ ...w.s, keyBusy: true })).toBe(false) })
    and('開店前點零錢、打烊後老闆收錢時：不去', (w) => { expect(tripWanted({ ...w.s, counting: true })).toBe(false) })
    and('抽屜裡已經沒有千圓以上的鈔票：沒得換，不去', (w) => { expect(tripWanted({ ...w.s, drawer: { ...short(), 1000: 0, 5000: 0, 10000: 0 } })).toBe(false) })
  })

  scenario('一趟就把每種零錢都補回 10 個', ({ given, when, then, and }) => {
    given('百圓、十圓快沒了，沒有五百圓、五十圓的抽屜', (w) => { w.d = short() })
    when('收銀員出發', (w) => { w.tr = startTrip(w.d) })
    then(`帶去換的千圓鈔不超過 ${TOP_UP_MOST} 張`, (w) => {
      expect(w.tr.notes).toBeGreaterThan(0)
      expect(w.tr.notes).toBeLessThanOrEqual(TOP_UP_MOST)
    })
    and('換完抽屜的總額一樣', (w) => { expect(drawerTotal(w.tr.drawer)).toBe(drawerTotal(w.d)) })
    and(`每種零錢都回到 ${TILL_FLOAT[1]} 個以上（沒用到 ${TOP_UP_MOST} 張的話）`, (w) => {
      if (w.tr.notes < TOP_UP_MOST) for (const k of COINS) expect(w.tr.drawer[k]).toBeGreaterThanOrEqual(TILL_FLOAT[k])
    })
    and('只有一種零錢少一點：一張就夠', () => { expect(startTrip({ ...openingFloat(), 10: 2 })?.notes).toBe(1) })
  })

  scenario('動作依序做完：拿鈔、轉身、開左邊抽屜放鈔、換右邊拿硬幣、鎖好、轉回來倒進零錢盤', ({ given, when, then, and }) => {
    given('一趟換錢', (w) => { w.tr = startTrip(short()) })
    when('抽屜和鑰匙每一步都馬上好', (w) => { w.r = runThrough(w.tr, true) })
    then('每一拍都有、照順序', (w) => { expect(w.r.seen).toEqual([...TRIP_PHASES]) })
    and(`整趟約 ${TRIP_LEAST.toFixed(1)} 秒，不超過 11 秒（不是一閃而過，也不拖）`, (w) => {
      expect(w.r.t).toBeGreaterThan(TRIP_LEAST - 0.2)
      expect(w.r.t).toBeLessThan(11)
    })
  })

  scenario('鑰匙還在開鎖、抽屜還沒拉出來：她等著，但不會卡住', ({ given, when, then, and }) => {
    given('走到開左邊抽屜那一拍', (w) => {
      w.tr = startTrip(short())
      while (w.tr.phase !== 'open0') tripTick(w.tr, 0.05, false)
    })
    when(`抽屜還沒好，過了 ${TRIP_WAIT_MIN + 0.3} 秒`, (w) => { tripTick(w.tr, TRIP_WAIT_MIN + 0.3, false) })
    then('還在等', (w) => { expect(w.tr.phase).toBe('open0') })
    and('抽屜一好就往下做', (w) => { tripTick(w.tr, 0.05, true); expect(w.tr.phase).toBe('note') })
    and(`一直沒好也最多等 ${TRIP_S.open0} 秒；整趟最多 ${TRIP_MOST.toFixed(1)} 秒`, () => {
      const tr = startTrip(short())!
      while (tr.phase !== 'open0') tripTick(tr, 0.05, false)
      tripTick(tr, TRIP_S.open0 + 0.01, false)
      expect(tr.phase).toBe('note')
      expect(runThrough(startTrip(short())!, false).t).toBeLessThan(TRIP_MOST + 0.3)
    })
  })

  scenario('她去換零錢時，來結帳的客人在隊伍裡等她回來（像接電話時一樣）', ({ given, then, and }) => {
    given('剛出發的一趟', (w) => { w.tr = startTrip(short()) })
    then(`估計還要約 ${TRIP_LEAST.toFixed(1)} 秒`, (w) => { expect(tripLeft(w.tr)).toBeCloseTo(TRIP_LEAST, 5) })
    and('做到一半，剩的時間跟著變少', (w) => {
      const was = tripLeft(w.tr)
      while (w.tr.phase !== 'scoop') tripTick(w.tr, 0.1, true)
      expect(tripLeft(w.tr)).toBeLessThan(was / 2 + 1)
      expect(tripLeft(w.tr)).toBeGreaterThan(0)
    })
  })

  scenario('硬幣從備用金抽屜拿出來以後，才倒進收銀機', ({ given, then, and }) => {
    given('拿硬幣與倒進零錢盤的時刻', (w) => { w.tr = startTrip(short()) })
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
