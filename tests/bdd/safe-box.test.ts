// 老闆把收銀機的錢拿上二樓收進保險箱（第 1639 項，店主 12-13：「下班後老闆會把錢都收走不會留，這邊要做改動，都會把錢拿到2樓保險箱」）
// 錢在哪裡（錢袋、保險箱）只是位置；帳上的存款 savingsOf 與手上現金 cashInHand 在放進保險箱前後都不變（賒帳上限、收店線讀的是它們，第 1645 項）
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bagToSafe, intoBag, intoSafe, newSafeBox, safeFrom, safeHolds, type SafeBox } from '@/game/money/safeBox'
import { cashInHand, savingsOf, stockBudget, type CashBooks } from '@/game/money/economy'
import { SAFE_BEAT, SAFE_DROP, crouchOf, dialOf, doorOf, reachOf, safeBeat, safeDropS, safeTripS } from '@/game/staff/safeTrip'
import { CLIMB_S, WALK_MPS } from '@/game/staff/dormLife'

/** a night's books: 30,000 of cash bills paid into the till, nothing taken out of it yet */
const night = (): CashBooks => ({ revenue: 30000, bought: 5000, fuel: 800, wage: 6000, tillIn: 30000, till: 0 })

feature('打烊後老闆把錢拿上二樓保險箱', () => {
  scenario('老闆從收銀機拿出來的錢先進錢袋，放進保險箱那一刻才到保險箱', ({ given, when, then, and }) => {
    let s: SafeBox = newSafeBox()
    given('保險箱是空的', () => { s = newSafeBox() })
    when('他從收銀機的格子拿出 12,000 和 3,500', () => { s = intoBag(intoBag(s, 12000), 3500) })
    then('錢在錢袋裡，保險箱還是空的', () => {
      expect(s.bag).toBe(15500)
      expect(s.safe).toBe(0)
      expect(bagToSafe(s)).toBe(true)
    })
    when('他把錢袋放進保險箱', () => { s = intoSafe(s) })
    then('錢袋空了，保險箱裡有 15,500', () => {
      expect(s.bag).toBe(0)
      expect(s.safe).toBe(15500)
      expect(bagToSafe(s)).toBe(false)
    })
  })

  scenario('放進保險箱前後，存款 savingsOf 與手上現金 cashInHand 都不變', ({ given, when, then, and }) => {
    let b = night(), s = newSafeBox(), before = { cash: 0, savings: 0, budget: 0 }
    given('收銀機收了一晚的現金營收，老闆把多出找零的 30,000 拿出來（帳上記 till）', () => {
      b = night()
      b = { ...b, till: (b.till ?? 0) + 30000 }
      s = intoBag(s, 30000)
      const cash = cashInHand(b)
      before = { cash, savings: savingsOf(cash, b), budget: stockBudget(savingsOf(cash, b)) }
    })
    when('他把錢袋放進保險箱', () => { s = intoSafe(s, cashInHand(b)) })
    then('帳本沒有多一筆，手上現金與存款都跟放進去之前一樣', () => {
      const cash = cashInHand(b)
      expect(cash).toBe(before.cash)
      expect(savingsOf(cash, b)).toBe(before.savings)
    })
    and('賒帳進貨的上限也一樣', () => { expect(stockBudget(savingsOf(cashInHand(b), b))).toBe(before.budget) })
    and('錢在保險箱裡', () => { expect(safeHolds(s, cashInHand(b))).toBe(30000) })
  })

  scenario('從收銀機拿錢的前後，存款也不變（錢從抽屜換到手上）', ({ given, when, then }) => {
    let b = night(), savings = 0
    given('一晚的帳，錢還在收銀機裡', () => { b = night(); savings = savingsOf(cashInHand(b), b) })
    when('老闆拿出 30,000', () => { b = { ...b, till: (b.till ?? 0) + 30000 } })
    then('存款一樣', () => { expect(savingsOf(cashInHand(b), b)).toBe(savings) })
  })

  scenario('保險箱裡的錢不會比店裡的現金多：花掉的就是從保險箱拿的', ({ given, when, then, and }) => {
    let s = newSafeBox()
    given('保險箱裡有 40,000', () => { s = newSafeBox(40000) })
    when('店裡的現金只剩 25,000', () => { /* (spent on stock) */ })
    then('保險箱裡算 25,000', () => { expect(safeHolds(s, 25000)).toBe(25000) })
    when('之後又收進 10,000（現金變 35,000）', () => { s = intoSafe(intoBag(s, 10000), 35000) })
    then('保險箱裡是 35,000，花掉的不會再回來', () => { expect(s.safe).toBe(35000) })
    and('現金是負的時候，保險箱是空的', () => { expect(safeHolds(newSafeBox(5000), -1000)).toBe(0) })
  })

  scenario('存檔裡讀回保險箱的錢：舊存檔沒有這一項就是空的', ({ then }) => {
    then('數字照讀，沒有、不是數字、負的都不算', () => {
      expect(safeFrom(12345)).toBe(12345)
      expect(safeFrom(undefined)).toBe(null)
      expect(safeFrom('100')).toBe(null)
      expect(safeFrom(-5)).toBe(null)
      expect(safeFrom(Number.NaN)).toBe(null)
    })
  })
})

feature('老闆在保險箱前的動作', () => {
  const walk = 2.4
  scenario('上樓、走到保險箱前、蹲下、轉密碼、開門、放進去、關門、轉鎖、站起來、走回去、下樓', ({ then, and }) => {
    then('照這個順序', () => {
      const seen: string[] = []
      for (let t = 0; t <= safeTripS(walk) + 0.1; t += 0.05) {
        const p = safeBeat(t, walk).phase
        if (seen[seen.length - 1] !== p) seen.push(p)
      }
      expect(seen).toEqual(['climb', 'walk', 'turn', 'crouch', 'unlock', 'open', 'put', 'shut', 'lock', 'rise', 'back', 'down', 'done'])
    })
    and('整趟的時間是兩段樓梯、兩段走路加上在保險箱前的動作', () => {
      const at = Object.values(SAFE_BEAT).reduce((a, b) => a + b, 0)
      expect(safeTripS(walk)).toBeCloseTo(2 * CLIMB_S + 2 * walk / WALK_MPS + at, 6)
    })
  })

  scenario('錢在放進去的那一刻離手：門開著、手伸到最裡面', ({ then, and }) => {
    const t = safeDropS(walk), b = safeBeat(t + 1e-6, walk)
    then('那時是「放進去」的中段', () => { expect(b.phase).toBe('put'); expect(b.k).toBeCloseTo(SAFE_DROP, 3) })
    and('門全開、人蹲著', () => { expect(doorOf(b)).toBe(1); expect(crouchOf(b)).toBe(1) })
    and('手伸得比門口還深', () => {
      const deepest = Math.max(...Array.from({ length: 101 }, (_, i) => reachOf({ phase: 'put', k: i / 100 })))
      expect(reachOf(b)).toBeCloseTo(deepest, 2)
      expect(reachOf(b)).toBeGreaterThan(1)
    })
  })

  scenario('門在蹲下以前、站起來以後都是關的；密碼轉回原位才算鎖好', ({ then, and }) => {
    then('蹲下、站起來、走路時門是關的', () => {
      for (const phase of ['walk', 'turn', 'crouch', 'unlock', 'lock', 'rise', 'back'] as const) for (const k of [0, 0.5, 0.99]) expect(Math.abs(doorOf({ phase, k }))).toBeLessThan(1e-9)
    })
    and('關門時門會碰到框彈一下，但不會再打開超過 5%', () => {
      for (let k = 0; k <= 1; k += 0.01) expect(doorOf({ phase: 'shut', k })).toBeLessThan(k < 0.8 ? 1.0001 : 0.05)
    })
    and('開門時撞到底會稍微超過再回來，最後停在全開', () => {
      expect(Math.max(...Array.from({ length: 101 }, (_, i) => doorOf({ phase: 'open', k: i / 100 })))).toBeGreaterThan(1)
      expect(doorOf({ phase: 'open', k: 1 })).toBeCloseTo(1, 6)
    })
    and('密碼轉到號碼才開門，鎖上時轉離號碼', () => {
      expect(dialOf({ phase: 'unlock', k: 1 })).toBeCloseTo(0.7, 6)
      expect(dialOf({ phase: 'open', k: 0 })).toBeCloseTo(0.7, 6)
      expect(dialOf({ phase: 'lock', k: 1 })).toBeCloseTo(-1, 6)
    })
  })
})
