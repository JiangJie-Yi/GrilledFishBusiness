import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  BURN_MIN, DARK_FROM, GO_BEFORE, GUTTER_MIN, goMinute, goesOut, HAND_LEAST, HAND_LIGHT, HAND_OPEN, HAND_SNUFF, HAND_WAIT, LIGHT_BEATS, LIGHT_CHANGE, LIGHT_FRESH, LIGHT_FROM,
  LIGHT_S, NEW_CANDLE, OPEN_SETTLE_MS, OUT_AT, OVERDUE_MIN, SWAP_NEW, absMin, beatFrom, beatsS, boxHeld, boxUpAt, burningAt, burntPct, candleDue,
  caughtAt, changePlan, doorOpenAt, drawerAt, flameLeft, glowWarmth, handPlan, holdsFire, leftAt, lightBeat, lightCandle, lightPlan, matchAt,
  matchHeld, mayGoOut, newCandle, nightOf, overdue, readCandle, snuffAt, snuffCandle, swapAt, swapParts, waitingAt, wantsNew, wispAt, writeCandle,
  type Beats, type Candle, type CandleMoment, type FireHold,
} from '@/game/world/stoneCandle'
import { DRIP_S, RUNS, dripAt, poolAt, runLen } from '@/game/world/candleDrip'
import { SKIES } from '@/game/world/clock'

const at = (h: number, m = 0) => h * 60 + m
/** (item 1388) lit by him at dusk on night `n` with a new one; seen to for night `n`, burnt down (not lit since) */
const litOn = (n: number): Candle => lightCandle(NEW_CANDLE, n, LIGHT_FROM, true)
const seen = (n: number): Candle => ({ left: 0, litAt: null, night: n })
/** whether it burns, and how much of its flame's left, at a day's minute */
const burns = (c: Candle, day: number, m: number) => burningAt(c, absMin(day, m))
const flameOf = (c: Candle, day: number, m: number) => flameLeft(c, absMin(day, m))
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
      expect(candleDue(3, LIGHT_FROM, NEW_CANDLE)).toBe(true); expect(candleDue(3, at(21), seen(2))).toBe(true); expect(candleDue(4, at(1), seen(2))).toBe(true)
    })
    and('點過第 3 晚，同一晚就不用再去', () => { expect(candleDue(3, at(20), litOn(3))).toBe(false); expect(candleDue(4, at(3), litOn(3))).toBe(false) })
    and('隔天傍晚是新的一晚，又要去點', () => { expect(candleDue(4, LIGHT_FROM, litOn(3))).toBe(true) })
  })
  scenario('白天、與打烊（02:30）以後都不出去點', ({ then, and }) => {
    then('16:59 還不用去', () => { expect(candleDue(3, at(16, 59), NEW_CANDLE)).toBe(false) })
    and('02:30 店已經關了，沒點就算了', () => { expect(candleDue(4, at(2, 30), NEW_CANDLE)).toBe(false); expect(candleDue(4, at(5, 30), NEW_CANDLE)).toBe(false) })
    and('白天不去', () => { expect(candleDue(4, at(10), NEW_CANDLE)).toBe(false) })
  })
  // (item 1965: at the dusk he was held at his fire till a quarter past five, then away for 24 minutes with the evening's first fish on his board)
  scenario('老闆在黃昏前二十五分、門剛開的時候出門，走到、劃好火柴剛好是黃昏', ({ then, and, but }) => {
    const go = LIGHT_FROM - GO_BEFORE
    then('16:35 起就出門，第一批魚還沒上砧板', () => { expect(go).toBe(at(16, 35)); expect(goesOut(3, go, NEW_CANDLE)).toBe(true); expect(goesOut(3, at(16, 59), NEW_CANDLE)).toBe(true) })
    and('16:34 還太早', () => { expect(goesOut(3, go - 1, NEW_CANDLE)).toBe(false) })
    and('開門後先等第一批坐定，走過去加點上又要一刻鐘左右：不會在大太陽底下亮著', () => { expect(GO_BEFORE).toBeLessThanOrEqual(25); expect(beatFrom(LIGHT_BEATS, 'catch')).toBeLessThan(GO_BEFORE) })
    and('要不要換新的，照整晚夠不夠燒算：全新的不換，剩一半的換', () => {
      expect(lightPlan(NEW_CANDLE, 3, goMinute(go), 5, 5)).toEqual({ ok: true, fresh: false }); expect(lightPlan({ left: 0.5, litAt: null, night: 2 }, 3, goMinute(go), 5, 5)).toEqual({ ok: true, fresh: true })
    })
    but('提早點上了，黃昏一到不會再出來一趟；玩家白天自己點著的也不去', () => {
      const c = lightCandle(NEW_CANDLE, 3, at(16, 58), false)
      expect(goesOut(3, at(16, 59), c)).toBe(false); expect(goesOut(3, LIGHT_FROM, c)).toBe(false); expect(goesOut(3, at(23), c)).toBe(false)
    })
    and('其他時候照舊：白天不去、黃昏以後沒點就去', () => { for (const m of [at(10), at(17), at(21), at(1)]) expect(goesOut(4, m, NEW_CANDLE)).toBe(candleDue(4, m, NEW_CANDLE)) })
  })
  scenario('點了的蠟燭整夜亮著，天亮燒完自己熄', ({ then, and, but }) => {
    then('第 3 晚點的，當晚與凌晨都亮著', () => { expect(burns(litOn(3), 3, at(18))).toBe(true); expect(burns(litOn(3), 4, at(6, 29))).toBe(true) })
    and('06:30 燒完熄了', () => { expect(burns(litOn(3), 4, OUT_AT)).toBe(false) })
    but('隔天傍晚不會自己亮，要再點', () => { expect(burns(litOn(3), 4, at(17))).toBe(false) })
    and('沒人點過就不會亮（天黑或門口燈籠點亮都一樣）', () => { expect(burns(NEW_CANDLE, 3, at(20))).toBe(false) })
  })
  scenario('燒到底的最後 15 分鐘火慢慢變小', ({ then, and }) => {
    const c = litOn(3)
    then('06:00 火還是滿的', () => { expect(flameOf(c, 4, at(6))).toBe(1) })
    and('06:15 起變小，06:22 剩不到一半', () => { expect(flameOf(c, 4, at(6, 15))).toBe(1); expect(flameOf(c, 4, at(6, 22))).toBeLessThan(0.55) })
    and('06:30 起沒了', () => { expect(flameOf(c, 4, OUT_AT)).toBe(0); expect(flameOf(c, 4, at(12))).toBe(0) })
    and('傍晚點上時是滿的', () => { expect(flameOf(c, 3, LIGHT_FROM)).toBe(1); expect(flameOf(c, 4, at(2))).toBe(1) })
  })
  scenario('重新載入時記得蠟燭的樣子（第 1388 項起存整根蠟燭；以前只存點過哪一晚）', ({ then, and }) => {
    then('存的讀得回來', () => {
      const c: Candle = { left: 0.42, litAt: absMin(5, at(20)), night: 5 }
      expect(readCandle(writeCandle(c))).toEqual(c); expect(readCandle(writeCandle(NEW_CANDLE))).toEqual(NEW_CANDLE)
    })
    and('以前存的「點過第 12 晚」：當作那晚黃昏點了一根新的', () => {
      expect(readCandle('12')).toEqual({ left: 1, litAt: absMin(12, LIGHT_FROM), night: 12 }); expect(burns(readCandle('12'), 12, at(22))).toBe(true)
    })
    and('沒存或存壞了，是一根沒點過的新蠟燭', () => {
      for (const raw of [null, '', 'x', '1.5', '{"left":2,"litAt":null,"night":null}', '{"left":0.5}', '[1]']) expect(readCandle(raw)).toEqual(NEW_CANDLE)
    })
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
      expect(candleDue(3, at(16), NEW_CANDLE)).toBe(false); expect(candleDue(3, at(16, 30), NEW_CANDLE)).toBe(false); expect(candleDue(3, at(16, 59), NEW_CANDLE)).toBe(false)
    })
    and('17:00 一轉黃昏就要去', () => { expect(candleDue(3, at(17), NEW_CANDLE)).toBe(true) })
  })
  scenario('白天一定是熄的', ({ then, and }) => {
    then('天亮（06:30）以後到黃昏前都不亮，記著點過哪一晚也一樣', () => {
      for (const m of [OUT_AT, at(9), at(12), at(16), at(16, 30), at(16, 59)]) {
        expect(burns(litOn(3), 4, m)).toBe(false); expect(flameOf(litOn(3), 4, m)).toBe(0); expect(burns(seen(4), 4, m)).toBe(false)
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
      const c = litOn(3), w = (m: number) => glowWarmth(m, flameOf(c, 4, m))
      expect(w(at(6, 15))).toBe(1); expect(w(at(6, 25))).toBeGreaterThan(1.5); expect(w(at(6, 29.9))).toBeGreaterThan(1.95)
    })
    and('從點上到燒完，顏色一路慢慢變，沒有一下子跳', () => {
      const c = litOn(3), from = absMin(3, LIGHT_FROM)
      let last = glowWarmth(LIGHT_FROM, 1), most = 0
      for (let m = 0.5; m < BURN_MIN; m += 0.5) {
        const w = glowWarmth((LIGHT_FROM + m) % (24 * 60), flameLeft(c, from + m))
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

feature('石燈籠的蠟燭會慢慢燒短，玩家也可以自己點、自己捏熄（第 1388 項）', () => {
  scenario('一根新蠟燭從黃昏點到天亮剛好燒完，中間一路慢慢變短', ({ then, and }) => {
    const c = litOn(3), left = (day: number, m: number) => leftAt(c, absMin(day, m))
    then('一根新的燒 13.5 小時（17:00 到 06:30）', () => { expect(BURN_MIN).toBe(810) })
    and('晚上 9 點剩七成，凌晨 1 點剩四成', () => { expect(left(3, at(21))).toBeCloseTo(570 / 810, 6); expect(left(4, at(1))).toBeCloseTo(330 / 810, 6) })
    and('天亮剛好燒完', () => { expect(left(4, OUT_AT)).toBe(0); expect(burns(c, 4, OUT_AT - 1)).toBe(true); expect(burns(c, 4, OUT_AT)).toBe(false) })
    and('每分鐘只短一點，沒有一下子變短', () => {
      let most = 0
      for (let m = 1; m <= BURN_MIN; m++) most = Math.max(most, leftAt(c, absMin(3, LIGHT_FROM) + m - 1) - leftAt(c, absMin(3, LIGHT_FROM) + m))
      expect(most).toBeLessThanOrEqual(1 / BURN_MIN + 1e-9)
    })
    and('最後 15 分鐘火變小，照剩下多少算，不照幾點', () => {
      const late = lightCandle(NEW_CANDLE, 3, at(21), true)
      expect(flameLeft(late, absMin(3, at(21)) + BURN_MIN - GUTTER_MIN)).toBe(1); expect(flameLeft(late, absMin(3, at(21)) + BURN_MIN - 5)).toBeCloseTo(1 / 3, 6)
    })
  })
  scenario('老闆去點：夜裡剩的燒不到天亮就換一根新的，燒得到就接著點', ({ given, then, and }) => {
    given('一根燒到剩兩成、被捏熄的蠟燭', () => {})
    const stub: Candle = { left: 0.2, litAt: null, night: 2 }
    then('晚上 8 點：剩的燒不到天亮，換新的', () => { expect(wantsNew(stub, 3, at(20))).toBe(true) })
    and('清晨 4 點：剩的（約 2.7 小時）燒得到天亮，接著點', () => { expect(wantsNew(stub, 4, at(4))).toBe(false) })
    and('白天：剩不到半小時才換', () => {
      expect(wantsNew(stub, 4, at(10))).toBe(false); expect(wantsNew({ left: (HAND_LEAST - 1) / BURN_MIN, litAt: null, night: 2 }, 4, at(10))).toBe(true)
    })
    and('換了新的就是整根從現在燒起', () => { const c = lightCandle(stub, 3, at(20), true); expect(c.left).toBe(1); expect(c.litAt).toBe(absMin(3, at(20))) })
    and('接著點就從剩下的燒起', () => { const c = lightCandle(stub, 4, at(4), false); expect(c.left).toBeCloseTo(0.2, 9); expect(burns(c, 4, at(5))).toBe(true) })
  })
  scenario('捏熄的蠟燭留著剩下的，下次接著燒', ({ when, then, and }) => {
    let c = litOn(3)
    when('第 3 晚 9 點捏熄', () => { c = snuffCandle(c, 3, at(21)) })
    then('熄了，剩的跟捏熄那一刻一樣', () => { expect(burns(c, 3, at(22))).toBe(false); expect(leftAt(c, absMin(5, 0))).toBeCloseTo(570 / 810, 6) })
    and('熄著的時候不會變短', () => { expect(leftAt(c, absMin(9, 0))).toBe(leftAt(c, absMin(3, at(22)))) })
    and('隔天傍晚老闆照舊出去點：剩的（9.5 小時）燒不到天亮就換新的，晚上 11 點以後才接著點剩的', () => {
      expect(candleDue(4, LIGHT_FROM, c)).toBe(true); expect(wantsNew(c, 4, LIGHT_FROM)).toBe(true)
      expect(wantsNew(c, 4, at(23))).toBe(false)
    })
  })
  scenario('這一晚玩家自己點過或捏熄過，老闆就不再出去', ({ then, and }) => {
    then('玩家黃昏自己點了：老闆不出去', () => { expect(candleDue(3, at(18), lightCandle(NEW_CANDLE, 3, at(17, 5), false))).toBe(false) })
    and('玩家 9 點捏熄：這一晚老闆不再出去點', () => { expect(candleDue(3, at(22), snuffCandle(litOn(3), 3, at(21)))).toBe(false); expect(candleDue(4, at(2), snuffCandle(litOn(3), 3, at(21)))).toBe(false) })
    and('白天自己點的照樣燒；燒完時已經入夜、這一晚還沒人點過，老闆就出去點', () => {
      const day = lightCandle({ left: 0.6, litAt: null, night: 3 }, 4, at(10), false)
      expect(burns(day, 4, at(14))).toBe(true); expect(candleDue(4, at(17, 30), day)).toBe(false)
      expect(burns(day, 4, at(18, 30))).toBe(false); expect(candleDue(4, at(18, 30), day)).toBe(true)
    })
  })
  // (item 1811, the owner's 「蠟燭僅需一根除非有換掉，要換記得要去儲藏室拿，然後蠟燭要大根點、有點黃白，燃燒時會滴，且會呈現燃燒度幾%，打開石燈籠時會渲染，關閉時就關掉，
  // 他要有小燭台。要熄滅必須用手去點一下，要點燃就必須拖曳火柴盒放上去。」: item 1652's hand lit it at a click at the matchbox, put it out at a click at the lantern,
  // and changed it for a spare lying in the lantern)
  scenario('燃燒度：蠟燭燒了幾 %，點著時一直增加，捏熄就停住（第 1811 項）', ({ then, and }) => {
    const c = litOn(3), pct = (day: number, m: number) => burntPct(c, absMin(day, m))
    then('新的是 0%，剛點著不久就是 1%，晚上 9 點是 30%，凌晨 1 點是 59%', () => {
      expect(burntPct(NEW_CANDLE, absMin(3, at(12)))).toBe(0); expect(pct(3, at(17, 2))).toBe(1); expect(pct(3, at(21))).toBe(30); expect(pct(4, at(1))).toBe(59)
    })
    and('還有剩就不會說 100%，燒完了才是 100%', () => { expect(pct(4, OUT_AT - 1)).toBe(99); expect(pct(4, OUT_AT)).toBe(100) })
    and('捏熄以後停在那裡', () => { const s = snuffCandle(c, 3, at(21)); expect(burntPct(s, absMin(6, at(12)))).toBe(30) })
  })
  const in2 = (beats: Beats, beat: string, k = 0) => { let t = 0; for (const [b, d] of beats) { if (b === beat) return t + d * k; t += d } throw new Error(beat) }
  scenario('點石燈籠只是把小門打開或關上；裡面沒人動，過一陣子自己關上（第 1811 項）', ({ then, and }) => {
    then('點一下：門打開，開著等，沒人動就自己關上', () => {
      expect(HAND_OPEN.map(([b]) => b)).toEqual(['open', 'wait', 'close']); expect(HAND_WAIT).toBe(20)
      expect(doorOpenAt(in2(HAND_OPEN, 'wait', 0.5), HAND_OPEN)).toBe(1); expect(doorOpenAt(beatsS(HAND_OPEN), HAND_OPEN)).toBe(0)
    })
    and('門開好了才能動裡面的東西；再點一下燈籠就從關門那一下接著關上', () => {
      expect(waitingAt(in2(HAND_OPEN, 'open', 0.5), HAND_OPEN)).toBe(false); expect(waitingAt(in2(HAND_OPEN, 'wait', 0.1), HAND_OPEN)).toBe(true)
      expect(waitingAt(in2(HAND_OPEN, 'close', 0.1), HAND_OPEN)).toBe(false); expect(beatFrom(HAND_OPEN, 'close')).toBe(0.55 + HAND_WAIT)
    })
  })
  scenario('要點燃：把火柴盒拖到蠟燭上放開（第 1811 項）', ({ then, and, but }) => {
    then('拿起盒子、推開抽屜、取一根、關上抽屜、劃、放下盒子、伸進去點著、甩熄、放下火柴；門一直開著，看得到它燒', () => {
      expect(HAND_LIGHT.map(([b]) => b)).toEqual(['lift', 'drawer', 'pick', 'strike', 'set', 'carry', 'catch', 'shake', 'stow'])
      expect(doorOpenAt(0, HAND_LIGHT)).toBe(1); expect(doorOpenAt(in2(HAND_LIGHT, 'stow', 0.9), HAND_LIGHT)).toBe(1)
    })
    and('不到 6 秒', () => { expect(beatsS(HAND_LIGHT)).toBeLessThan(6) })
    and('盒子先拿好才推開抽屜；劃以前抽屜已經關上（劃開的盒子會整盒燒起來）；放下盒子以後才把火伸進去', () => {
      expect(boxUpAt(in2(HAND_LIGHT, 'drawer', 0), HAND_LIGHT)).toBe(1); expect(drawerAt(in2(HAND_LIGHT, 'lift', 0.9), HAND_LIGHT)).toBe(0)
      expect(drawerAt(in2(HAND_LIGHT, 'pick', 0.3), HAND_LIGHT)).toBe(1); expect(drawerAt(in2(HAND_LIGHT, 'strike', 0), HAND_LIGHT)).toBe(0)
      expect(boxUpAt(in2(HAND_LIGHT, 'strike', 0.5), HAND_LIGHT)).toBe(1); expect(boxUpAt(in2(HAND_LIGHT, 'carry', 0), HAND_LIGHT)).toBe(0)
    })
    and('推抽屜慢慢起頭再滑開', () => {
      const d1 = drawerAt(in2(HAND_LIGHT, 'drawer', 0.25), HAND_LIGHT), d2 = drawerAt(in2(HAND_LIGHT, 'drawer', 0.75), HAND_LIGHT)
      expect(d1).toBeLessThan(0.15); expect(d2).toBeGreaterThan(0.6)
    })
    and('劃過去一燃起來比平常大，放下盒子時還亮著，伸到燭芯才點著，之後火柴甩熄', () => {
      expect(matchAt(in2(HAND_LIGHT, 'pick', 0.9), HAND_LIGHT)).toBe(0); expect(matchAt(in2(HAND_LIGHT, 'strike', 0.4), HAND_LIGHT)).toBe(0)
      expect(matchAt(in2(HAND_LIGHT, 'strike', 0.75), HAND_LIGHT)).toBeGreaterThan(1.2); expect(matchAt(in2(HAND_LIGHT, 'set', 0.5), HAND_LIGHT)).toBeGreaterThan(1)
      expect(caughtAt(in2(HAND_LIGHT, 'carry', 0.9), HAND_LIGHT)).toBe(0); expect(caughtAt(in2(HAND_LIGHT, 'catch', 0.6), HAND_LIGHT)).toBeGreaterThan(0.3)
      expect(caughtAt(beatsS(HAND_LIGHT) + 1, HAND_LIGHT)).toBe(1); expect(matchAt(in2(HAND_LIGHT, 'stow', 0.1), HAND_LIGHT)).toBe(0)
    })
    and('剩多少都點得起來：白天、夜裡都接著燒剩下的', () => {
      const bit: Candle = { left: 0.02, litAt: null, night: 2 }
      expect(handPlan(bit, absMin(3, at(12)), 10)).toBe('light'); expect(handPlan(NEW_CANDLE, absMin(3, at(20)), 1)).toBe('light')
    })
    but('沒有火柴、或蠟燭燒完了就點不起來', () => {
      expect(handPlan(NEW_CANDLE, absMin(3, at(20)), 0)).toBe('match'); expect(handPlan(seen(3), absMin(4, at(20)), 10)).toBe('burnt')
    })
  })
  scenario('要熄滅：用手點一下蠟燭，把火捏熄（第 1811 項）', ({ then, and }) => {
    const sn = (k: number) => 0.8 * k
    then('手指碰到以前火還在，捏下去很快沒了', () => { expect(snuffAt(sn(0.1))).toBe(1); expect(snuffAt(sn(0.3))).toBeLessThan(0.7); expect(snuffAt(sn(0.45))).toBe(0) })
    and('熄了以後冒一縷煙，往上散掉', () => {
      expect(wispAt(sn(0.2))).toBeNull(); const a = wispAt(sn(0.5)), b = wispAt(sn(1) + 0.6)
      expect(a).not.toBeNull(); expect(b!).toBeGreaterThan(a!); expect(wispAt(beatsS(HAND_SNUFF) + 0.5)).toBeNull()
    })
    and('整套不到 2 秒，門一直開著', () => { expect(beatsS(HAND_SNUFF)).toBeLessThan(2); expect(doorOpenAt(0.9, HAND_SNUFF)).toBe(1) })
  })
  scenario('燈籠裡只有一根蠟燭，燒完了要老闆去倉庫拿新的來換（第 1811 項）', ({ given, then, and, but }) => {
    given('一根燒完的蠟燭', () => { expect(burntPct(seen(3), absMin(4, at(12)))).toBe(100) })
    then('白天請他換：開門、換蠟燭、關門，只換不點', () => {
      expect(changePlan(seen(3), 4, at(12), 6, 30)).toBe(LIGHT_CHANGE)
      expect(LIGHT_CHANGE.map(([b]) => b)).toEqual(['stoop', 'reach', 'open', 'swap', 'close', 'rise'])
      for (let t = 0; t <= beatsS(LIGHT_CHANGE); t += 0.1) {
        expect(matchAt(t, LIGHT_CHANGE)).toBe(0); expect(caughtAt(t, LIGHT_CHANGE)).toBe(0); expect(matchHeld(t, LIGHT_CHANGE)).toBe(false); expect(boxHeld(t, LIGHT_CHANGE)).toBe(false)
      }
    })
    and('夜裡請他換：換好就點上；沒有火柴就只換', () => {
      expect(changePlan(seen(3), 4, at(20), 6, 30)).toBe(LIGHT_FRESH); expect(changePlan(seen(3), 4, at(20), 6, 0)).toBe(LIGHT_CHANGE)
    })
    but('還有剩的、或倉庫沒有蠟燭，就不用去', () => {
      expect(changePlan({ left: 0.1, litAt: null, night: 3 }, 4, at(12), 6, 30)).toBeNull(); expect(changePlan(seen(3), 4, at(12), 0, 30)).toBeNull()
    })
    and('換的時候：燒剩的先從窗口拿出來、收走，新的才放進去，窗口裡不會同時有兩根', () => {
      const a = swapParts(0.2), b = swapParts(0.4), c = swapParts(0.7)
      expect(a.stub).toBeGreaterThan(0); expect(a.spare).toBe(0); expect(b.stub).toBe(1); expect(b.spare).toBe(0)
      expect(c.spare).toBeGreaterThan(0); expect(c.spare).toBeLessThan(1); expect(swapParts(1)).toEqual({ stub: 1, spare: 1 })
      expect(swapParts(SWAP_NEW).stub).toBe(1); expect(swapParts(SWAP_NEW).spare).toBe(0)
    })
    and('換上的是一整根沒點過的，哪一晚點過照舊', () => {
      const c = newCandle(seen(3)); expect(c).toEqual({ left: 1, litAt: null, night: 3 }); expect(burntPct(c, absMin(4, at(12)))).toBe(0)
      expect(candleDue(4, LIGHT_FROM, c)).toBe(true)
    })
    and('黃昏去點時要換的，開門以後多一段換蠟燭，門一直開著，再照舊劃火柴點上', () => {
      expect(lightBeat(0)?.beat).toBe('stoop')
      expect(LIGHT_FRESH.map(([b]) => b)).toEqual(['stoop', 'reach', 'open', 'swap', 'box', 'strike', 'carry', 'catch', 'shake', 'close', 'rise'])
      expect(doorOpenAt(in2(LIGHT_FRESH, 'swap', 0.5), LIGHT_FRESH)).toBe(1); expect(matchAt(in2(LIGHT_FRESH, 'swap', 0.9), LIGHT_FRESH)).toBe(0)
      expect(boxHeld(in2(LIGHT_FRESH, 'swap', 0.9), LIGHT_FRESH)).toBe(false); expect(matchHeld(in2(LIGHT_FRESH, 'strike', 0.5), LIGHT_FRESH)).toBe(true)
      expect(caughtAt(in2(LIGHT_FRESH, 'catch', 0.6), LIGHT_FRESH)).toBeGreaterThan(0.3)
      expect(swapAt(in2(LIGHT_FRESH, 'swap', 0.5), LIGHT_FRESH)).toBeCloseTo(0.5, 6); expect(swapAt(1, HAND_LIGHT)).toBe(0)
    })
  })
  scenario('點得起來嗎（第 1652 項）：老闆每次點燈用一根火柴；燒完的（夜裡是燒不到天亮的）換一根新蠟燭', ({ then, and, but }) => {
    const dusk = (c: Candle, candles: number, matches: number) => lightPlan(c, 4, LIGHT_FROM, candles, matches)
    then('剩的夠、有火柴：接著點，不用新蠟燭', () => { expect(lightPlan(litOn(3), 3, at(22), 6, 30)).toEqual({ ok: true, fresh: false }) })
    and('燒完了、倉庫有蠟燭：換新的再點', () => { expect(dusk(seen(3), 6, 30)).toEqual({ ok: true, fresh: true }) })
    and('燒不到天亮、倉庫沒有蠟燭：剩的先點上', () => { expect(dusk({ left: 0.3, litAt: null, night: 3 }, 0, 30)).toEqual({ ok: true, fresh: false }) })
    but('沒有火柴：點不了', () => { expect(dusk(seen(3), 6, 0)).toEqual({ ok: false, lack: 'match' }) })
    but('燒完了、倉庫也沒有蠟燭：點不了', () => { expect(dusk(seen(3), 0, 30)).toEqual({ ok: false, lack: 'candle' }) })
  })
})

feature('石燈籠的蠟燭燃燒時會滴蠟（第 1811 項）', () => {
  scenario('燒得越久，蠟流得越長、燭台上積得越多', ({ then, and }) => {
    then('新蠟燭身上一條都沒有，燭台上也沒有', () => { RUNS.forEach((_, i) => expect(runLen(i, 0)).toBe(0)); expect(poolAt(0)).toBe(0) })
    and('每條只會越流越長，流不過蠟燭腳', () => {
      RUNS.forEach((_, i) => {
        let last = 0
        for (let b = 0; b <= 1.0001; b += 0.02) { const l = runLen(i, b); expect(l).toBeGreaterThanOrEqual(last - 1e-9); expect(l).toBeLessThanOrEqual(1); last = l }
        expect(last).toBeGreaterThan(0.4)
      })
    })
    and('幾條先後開始流，不是一起', () => { expect(RUNS.filter((_, i) => runLen(i, 0.05) > 0).length).toBeLessThan(RUNS.length); expect(new Set(RUNS.map((r) => r.from)).size).toBe(RUNS.length) })
    and('燭台上的蠟越積越多，滿了就停', () => { expect(poolAt(0.3)).toBeGreaterThan(poolAt(0.1)); expect(poolAt(1)).toBe(1) })
  })
  scenario('一滴一滴往下滴：在頂上聚起來、滑下去、在底下攤開', ({ then, and }) => {
    then('先聚成一滴，還沒往下', () => { const d = dripAt(1)!; expect(d.size).toBeGreaterThan(0.5); expect(d.down).toBe(0) })
    and('滑下去的時候只往下，不倒退', () => {
      let last = 0
      for (let t = 1.5; t < 3.2; t += 0.05) { const d = dripAt(t)!; expect(d.down).toBeGreaterThanOrEqual(last); last = d.down }
      expect(last).toBeGreaterThan(0.9)
    })
    and('到底了攤開，再隔一會兒才有下一滴，換一條流', () => {
      expect(dripAt(3.5)!.spread).toBeGreaterThan(0); expect(dripAt(4.5)).toBeNull(); expect(dripAt(DRIP_S + 1)!.run).not.toBe(dripAt(1)!.run)
    })
    and('還沒燒起來的頭一會兒不滴', () => { expect(dripAt(-0.1)).toBeNull() })
  })
})
