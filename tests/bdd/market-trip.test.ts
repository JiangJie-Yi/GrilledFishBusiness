// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食，有機會在市集採買到較划算or特殊的魚種」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  MOST, STAY, byTheClock, calledBack, isDueBack, noTrip, onItsStand, outOfSight, putDown, readTrip, setOff, tripText, turnsHome, type Crate, type Trip,
} from '@/game/stock/marketTrip'

const at = (day: number, h: number, m = 0) => day * 1440 + h * 60 + m
const CRATE: Crate = { goods: { Aji: 6, Shiitake: 4 }, special: { id: 'amadai', kg: 1.2 }, paid: 1480 }

feature('老闆騎機車去市集，買的東西提進店裡才算庫存（第 2032 項）', () => {
  scenario('一步一步走完：出門、看不見、回來、停好、放下，東西只給一次', ({ given, when, then, and }) => {
    given('下午兩點十分，機車停在門口', (w) => { w.now = at(4, 14, 10); w.t = noTrip() as Trip })
    when('他出門，騎到看不見', (w) => { w.t = outOfSight(setOff(w.t, w.now), w.now + 2) })
    then(`${STAY} 分鐘後才該回來`, (w) => {
      expect(w.t.phase).toBe('away')
      expect(isDueBack(w.t, w.now + STAY - 1)).toBe(false)
      expect(isDueBack(w.t, w.now + STAY)).toBe(true)
    })
    when('他帶著東西騎回來、停好', (w) => { w.t = onItsStand(turnsHome(w.t, w.now + STAY, CRATE), w.now + STAY + 2) })
    then('放下箱子，東西才進庫存', (w) => {
      const r = putDown(w.t, w.now + STAY + 4)
      expect(r.crate).toEqual(CRATE)
      expect(r.trip.phase).toBe('home')
      expect(r.trip.day).toBe(4)
      w.t = r.trip
    })
    and('再放一次什麼都沒有', (w) => { expect(putDown(w.t, w.now + STAY + 5).crate).toBeNull() })
  })

  scenario('順序不能亂：在家不能回來、出門中不能再出門', ({ given, then }) => {
    given('機車停在門口', (w) => { w.t = noTrip() as Trip })
    then('沒出門就沒有「回來」；出門了再按一次還是同一趟', (w) => {
      expect(turnsHome(w.t, 100, CRATE)).toBe(w.t)
      const out = setOff(w.t, 100)
      expect(setOff(out, 130)).toBe(out)
    })
  })

  scenario('跳過時間、沒人在看：時鐘替他走完，買的東西一樣不多不少', ({ given, when, then }) => {
    given('下午兩點十分出門', (w) => { w.t = setOff(noTrip(), at(4, 14, 10)); w.asked = 0 })
    when('時間直接跳到下午四點', (w) => { w.r = byTheClock(w.t, at(4, 16), () => { w.asked++; return CRATE }) })
    then('他到家了，東西放好了，只問過一次買什麼', (w) => {
      expect(w.r.trip.phase).toBe('home')
      expect(w.r.crate).toEqual(CRATE)
      expect(w.asked).toBe(1)
    })
  })

  scenario('有人在看時，時鐘不會搶先；真的卡住了才替他收尾', ({ given, then, and }) => {
    given('他剛騎回來', (w) => { w.now = at(4, 15); w.t = turnsHome(outOfSight(setOff(noTrip(), w.now - STAY), w.now - STAY + 2), w.now, CRATE) })
    then('一兩分鐘內還在停車，沒有東西進庫存', (w) => { expect(byTheClock(w.t, w.now + 2, () => CRATE)).toEqual({ trip: w.t, crate: null }) })
    and('超過時間還沒停好，就當他進門了', (w) => { expect(byTheClock(w.t, w.now + MOST.coming + MOST.unloading, () => CRATE).crate).toEqual(CRATE) })
  })

  scenario('提早開店：叫得回來', ({ given, when, then }) => {
    given('他在市集', (w) => { w.now = at(4, 14, 10); w.t = outOfSight(setOff(noTrip(), w.now), w.now + 2) })
    when('十分鐘後店裡要他回來', (w) => { w.t = calledBack(w.t, w.now + 10) })
    then('馬上往回騎', (w) => { expect(isDueBack(w.t, w.now + 10)).toBe(true) })
  })

  scenario('存檔重開：走到一半的那一趟接著走，壞掉的存檔當作在家', ({ given, then, and }) => {
    given('他正帶著東西騎回來', (w) => { w.t = turnsHome(outOfSight(setOff(noTrip(), 5000), 5002), 5050, CRATE) })
    then('存了再讀，一模一樣', (w) => { expect(readTrip(tripText(w.t))).toEqual(w.t) })
    and('讀不懂的、以前沒有的，都是在家', () => {
      for (const x of [null, '', '{', '[]', '{"phase":"moon"}', '{"phase":"coming","day":1,"since":2,"due":3}']) expect(readTrip(x).phase).toBe('home')
    })
  })
})
