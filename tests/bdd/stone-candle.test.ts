import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  DARK_FROM, LIGHT_BEATS, LIGHT_FROM, LIGHT_S, OPEN_SETTLE_MS, OUT_AT, OVERDUE_MIN, boxHeld, burnLeft, burning, candleDue, caughtAt, doorOpenAt,
  glowWarmth, holdsFire, lightBeat, matchAt, matchHeld, mayGoOut, nightOf, overdue, readLitFor, type CandleMoment, type FireHold,
} from '@/game/world/stoneCandle'
import { SKIES } from '@/game/world/clock'

const at = (h: number, m = 0) => h * 60 + m
/** the moment a beat begins, and a share of the way through it */
const when = (beat: string, k = 0) => {
  let t = 0
  for (const [b, d] of LIGHT_BEATS) { if (b === beat) return t + d * k; t += d }
  throw new Error(beat)
}
const shut: CandleMoment = { open: false, closing: false, free: true, atFire: false, onFire: 0, onBoard: 0, sinceOpen: 0, overdue: false }
const busy: CandleMoment = { open: true, closing: false, free: false, atFire: false, onFire: 3, onBoard: 1, sinceOpen: 60000, overdue: false }
const held: FireHold = { open: true, closing: false, due: true, overdue: true, canGo: true, out: false }

feature('門口石燈籠裡是蠟燭，由老闆每天傍晚走出去親手點（第 1365 項）', () => {
  scenario('黃昏（17:00）起算當晚，過了午夜到天亮 06:30 還是前一晚的', ({ then, and, but }) => {
    then('第 3 天 17:00 到午夜是第 3 晚', () => { expect(nightOf(3, LIGHT_FROM)).toBe(3); expect(nightOf(3, at(23, 59))).toBe(3) })
    and('第 4 天的凌晨到 06:29 也還是第 3 晚', () => { expect(nightOf(4, 0)).toBe(3); expect(nightOf(4, at(6, 29))).toBe(3) })
    but('06:30 起到 16:59 是白天，不算哪一晚', () => { expect(nightOf(4, OUT_AT)).toBeNull(); expect(nightOf(4, at(16, 59))).toBeNull() })
  })
  scenario('還沒點的夜裡要去點，點過了就不用再去', ({ then, and }) => {
    then('第 3 晚還沒點：黃昏、晚上、半夜都要去', () => {
      expect(candleDue(3, LIGHT_FROM, null)).toBe(true); expect(candleDue(3, at(21), 2)).toBe(true); expect(candleDue(4, at(1), 2)).toBe(true)
    })
    and('點過第 3 晚，同一晚就不用再去', () => { expect(candleDue(3, at(20), 3)).toBe(false); expect(candleDue(4, at(3), 3)).toBe(false) })
    and('隔天傍晚是新的一晚，又要去點', () => { expect(candleDue(4, LIGHT_FROM, 3)).toBe(true) })
  })
  scenario('白天、與打烊（04:30）以後都不出去點', ({ then, and }) => {
    then('16:59 還不用去', () => { expect(candleDue(3, at(16, 59), null)).toBe(false) })
    and('04:30 店已經關了，沒點就算了', () => { expect(candleDue(4, at(4, 30), null)).toBe(false); expect(candleDue(4, at(5, 30), null)).toBe(false) })
    and('白天不去', () => { expect(candleDue(4, at(10), null)).toBe(false) })
  })
  scenario('點了的蠟燭整夜亮著，天亮燒完自己熄', ({ then, and, but }) => {
    then('第 3 晚點的，當晚與凌晨都亮著', () => { expect(burning(3, at(18), 3)).toBe(true); expect(burning(4, at(6, 29), 3)).toBe(true) })
    and('06:30 燒完熄了', () => { expect(burning(4, OUT_AT, 3)).toBe(false) })
    but('隔天傍晚不會自己亮，要再點', () => { expect(burning(4, at(17), 3)).toBe(false) })
    and('沒人點過就不會亮（天黑或門口燈籠點亮都一樣）', () => { expect(burning(3, at(20), null)).toBe(false) })
  })
  scenario('燒到底的最後 15 分鐘火慢慢變小', ({ then, and }) => {
    then('06:00 火還是滿的', () => { expect(burnLeft(at(6))).toBe(1) })
    and('06:15 起變小，06:22 剩不到一半', () => { expect(burnLeft(at(6, 15))).toBe(1); expect(burnLeft(at(6, 22))).toBeLessThan(0.55) })
    and('06:30 起沒了', () => { expect(burnLeft(OUT_AT)).toBe(0); expect(burnLeft(at(12))).toBe(0) })
    and('傍晚點上時是滿的', () => { expect(burnLeft(LIGHT_FROM)).toBe(1); expect(burnLeft(at(2))).toBe(1) })
  })
  scenario('重新載入時記得點過哪一晚', ({ then, and }) => {
    then('存的數字讀得回來', () => { expect(readLitFor('12')).toBe(12) })
    and('沒存或存壞了當作沒點', () => { expect(readLitFor(null)).toBeNull(); expect(readLitFor('')).toBeNull(); expect(readLitFor('x')).toBeNull(); expect(readLitFor('1.5')).toBeNull() })
  })
})

feature('老闆什麼時候走得開去點燈', () => {
  scenario('還沒開店：老闆有空、玩家不在灶台研製才去', ({ then, and, but }) => {
    then('有空就去', () => { expect(mayGoOut(shut)).toBe(true) })
    but('在忙別的（洗澡、收銀、餵貓…）不去', () => { expect(mayGoOut({ ...shut, free: false })).toBe(false) })
    and('玩家在灶台研製時他留在火邊', () => { expect(mayGoOut({ ...shut, atFire: true })).toBe(false) })
  })
  scenario('營業中：趁灶台空著才出去', ({ then, and, but }) => {
    then('火上與板子上都沒東西就去', () => { expect(mayGoOut({ ...busy, onFire: 0, onBoard: 0 })).toBe(true) })
    but('火上還在烤不去', () => { expect(mayGoOut({ ...busy, onBoard: 0 })).toBe(false) })
    but('板子上有串在等上火也不去', () => { expect(mayGoOut({ ...busy, onFire: 0 })).toBe(false) })
    and('剛開門的頭幾秒不去', () => { expect(mayGoOut({ ...busy, onFire: 0, onBoard: 0, sinceOpen: OPEN_SETTLE_MS - 1 })).toBe(false) })
    and('收店時不去', () => { expect(mayGoOut({ ...busy, onFire: 0, onBoard: 0, closing: true })).toBe(false) })
  })
})

feature('點燈的動作：彎腰、開小門、劃火柴、點上、甩熄、關門', () => {
  scenario('動作一個接一個，做完就結束', ({ then, and }) => {
    then('一站定是彎腰', () => { expect(lightBeat(0)?.beat).toBe('stoop') })
    and('順序是彎腰、伸手、開門、拿火柴盒、劃、伸進去、點著、甩熄、關門、站起來', () => {
      expect(LIGHT_BEATS.map(([b]) => b)).toEqual(['stoop', 'reach', 'open', 'box', 'strike', 'carry', 'catch', 'shake', 'close', 'rise'])
    })
    and('整套不到 10 秒，做完就沒有動作了', () => { expect(LIGHT_S).toBeLessThan(10); expect(lightBeat(LIGHT_S)).toBeNull() })
  })
  scenario('小門先打開才伸手進去，點著時開著，最後關上', ({ then, and }) => {
    then('開門以前是關的', () => { expect(doorOpenAt(when('reach', 0.9))).toBe(0) })
    and('開門的動作中慢慢打開', () => { const k = doorOpenAt(when('open', 0.5)); expect(k).toBeGreaterThan(0.3); expect(k).toBeLessThan(0.7) })
    and('伸進去與點著時全開', () => { expect(doorOpenAt(when('carry', 0.5))).toBe(1); expect(doorOpenAt(when('catch', 0.9))).toBe(1) })
    and('關門以後是關的', () => { expect(doorOpenAt(when('rise', 0.1))).toBe(0); expect(doorOpenAt(LIGHT_S + 1)).toBe(0) })
  })
  scenario('火柴劃了才有火，甩熄後沒火', ({ then, and }) => {
    then('拿出火柴盒時還沒有火', () => { expect(matchAt(when('box', 0.9))).toBe(0) })
    and('劃到一半還沒著', () => { expect(matchAt(when('strike', 0.4))).toBe(0) })
    and('劃過去一燃起來比平常大，再穩下來', () => { expect(matchAt(when('strike', 0.75))).toBeGreaterThan(1.2); expect(matchAt(when('catch', 0.5))).toBe(1) })
    and('甩熄以後沒火', () => { expect(matchAt(when('shake', 0.6))).toBe(0); expect(matchAt(when('close', 0.5))).toBe(0) })
  })
  scenario('蠟燭在火柴伸到燭芯以後才點著，之後一直亮', ({ then, and }) => {
    then('伸進去時還沒著', () => { expect(caughtAt(when('carry', 0.9))).toBe(0); expect(caughtAt(when('catch', 0.2))).toBe(0) })
    and('火柴靠著燭芯一會兒，火苗長起來', () => { const k = caughtAt(when('catch', 0.6)); expect(k).toBeGreaterThan(0.3); expect(k).toBeLessThan(1) })
    and('點著以後一直亮著', () => { expect(caughtAt(when('shake', 0.5))).toBe(1); expect(caughtAt(LIGHT_S + 5)).toBe(1) })
  })
  scenario('手上拿著的：火柴盒在劃火柴前後，火柴在劃之前拿起、甩熄後收起', ({ then, and }) => {
    then('一開始手上什麼都沒有', () => { expect(boxHeld(when('open', 0.5))).toBe(false); expect(matchHeld(when('open', 0.5))).toBe(false) })
    and('劃的時候兩樣都在手上', () => { expect(boxHeld(when('strike', 0.5))).toBe(true); expect(matchHeld(when('strike', 0.5))).toBe(true) })
    and('伸進去時火柴盒已經收起來', () => { expect(boxHeld(when('carry', 0.8))).toBe(false); expect(matchHeld(when('carry', 0.8))).toBe(true) })
    and('甩熄後火柴也收起來', () => { expect(matchHeld(when('close', 0.2))).toBe(false) })
  })
})

feature('石燈籠白天是熄的，點著的顏色跟著天色變（第 1383 項）', () => {
  scenario('天色轉黃昏（17:00）老闆才去點，白天不點', ({ then, and }) => {
    then('點燈的時候就是天色轉黃昏的時候', () => {
      expect(LIGHT_FROM).toBe(SKIES.find((s) => s.sky === 'dusk')!.from); expect(LIGHT_FROM).toBe(at(17))
    })
    and('16:00、16:30 開門時天還亮著，都還不用去', () => {
      expect(candleDue(3, at(16), null)).toBe(false); expect(candleDue(3, at(16, 30), null)).toBe(false); expect(candleDue(3, at(16, 59), null)).toBe(false)
    })
    and('17:00 一轉黃昏就要去', () => { expect(candleDue(3, at(17), null)).toBe(true) })
  })
  scenario('白天一定是熄的', ({ then, and }) => {
    then('天亮（06:30）以後到黃昏前都不亮，記著點過哪一晚也一樣', () => {
      for (const m of [OUT_AT, at(9), at(12), at(16), at(16, 30), at(16, 59)]) {
        expect(burning(4, m, 3)).toBe(false); expect(burning(4, m, 4)).toBe(false); expect(burnLeft(m)).toBe(0)
      }
    })
    and('白天沒有哪一晚要點', () => { expect(nightOf(4, at(16, 30))).toBeNull(); expect(nightOf(4, at(12))).toBeNull() })
  })
  scenario('點著的顏色：剛點時淡金，天黑變深的琥珀色，燒到底轉橘紅', ({ then, and }) => {
    then('17:00 剛點時最淡', () => { expect(glowWarmth(at(17))).toBe(0) })
    and('黃昏時一路變深，介於兩者', () => {
      const a = glowWarmth(at(17, 30)), b = glowWarmth(at(17, 45)), c = glowWarmth(at(18))
      expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b); expect(c).toBeLessThan(1)
    })
    and('天黑（18:30）起是琥珀色，整夜都是', () => {
      expect(DARK_FROM).toBe(SKIES.find((s) => s.sky === 'night')!.from)
      for (const m of [at(18, 30), at(21), at(0), at(3), at(6), at(6, 14)]) expect(glowWarmth(m)).toBe(1)
    })
    and('燒到底的最後 15 分鐘轉橘紅', () => {
      expect(glowWarmth(at(6, 15))).toBe(1); expect(glowWarmth(at(6, 25))).toBeGreaterThan(1.5); expect(glowWarmth(at(6, 29.9))).toBeGreaterThan(1.95)
    })
    and('從點上到燒完，顏色一路慢慢變，沒有一下子跳', () => {
      let last = glowWarmth(LIGHT_FROM), most = 0
      for (let m = LIGHT_FROM + 0.5; m < 24 * 60 + OUT_AT; m += 0.5) {
        const w = glowWarmth(m % (24 * 60))
        most = Math.max(most, Math.abs(w - last)); last = w
      }
      expect(most).toBeLessThan(0.05)
    })
  })
})

feature('開店忙的晚上，等太久就讓火空下來去點（第 1383 項）', () => {
  scenario('黃昏後 15 分鐘還沒點就算等太久', ({ then, and, but }) => {
    then('17:14 還不算，17:15 起算', () => { expect(OVERDUE_MIN).toBe(15); expect(overdue(at(17, 14))).toBe(false); expect(overdue(at(17, 15))).toBe(true) })
    and('晚上與過了午夜都算', () => { expect(overdue(at(21))).toBe(true); expect(overdue(at(2))).toBe(true) })
    but('白天不算', () => { expect(overdue(at(12))).toBe(false); expect(overdue(at(16, 59))).toBe(false) })
  })
  scenario('等太久時，火上空了就去，砧板上的串先等他回來', ({ then, but, and }) => {
    then('火上空了、砧板上還有串也去', () => { expect(mayGoOut({ ...busy, onFire: 0, onBoard: 3, overdue: true })).toBe(true) })
    but('火上還在烤不去', () => { expect(mayGoOut({ ...busy, onFire: 2, onBoard: 0, overdue: true })).toBe(false) })
    and('還沒等太久，照舊要火上與砧板都空', () => { expect(mayGoOut({ ...busy, onFire: 0, onBoard: 1, overdue: false })).toBe(false) })
    and('收店時照樣不去', () => { expect(mayGoOut({ ...busy, onFire: 0, onBoard: 0, overdue: true, closing: true })).toBe(false) })
  })
  scenario('等太久時廚房先不上新的串，他點完回來才繼續', ({ then, and, but }) => {
    then('開店、該點、等太久、他走得開：先不上新的串，讓火空下來', () => { expect(holdsFire(held)).toBe(true) })
    and('他出去點的時候也不上（火邊沒人）', () => { expect(holdsFire({ ...held, due: false, overdue: false, canGo: false, out: true })).toBe(true) })
    but('還沒等太久照常上', () => { expect(holdsFire({ ...held, overdue: false })).toBe(false) })
    but('他在忙別的（收銀、試吃…）照常上', () => { expect(holdsFire({ ...held, canGo: false })).toBe(false) })
    but('收店時照常上', () => { expect(holdsFire({ ...held, closing: true })).toBe(false) })
    and('點好了就不再擋', () => { expect(holdsFire({ ...held, due: false })).toBe(false) })
    and('沒開店（研製）不擋', () => { expect(holdsFire({ ...held, open: false })).toBe(false); expect(holdsFire({ ...held, open: false, out: true })).toBe(false) })
  })
})
