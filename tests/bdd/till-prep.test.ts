import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { floatOf, kindsIn, type DrawerCash } from '@/game/money/till'
import { CASH, isNote } from '@/data/cash'
import { CURRENCIES } from '@/data/currency'
import { PREP_BEAT, PRESS_AT, countLen, newPrepNow, prepAt, prepOrder, type PrepNow } from '@/game/staff/tillPrep'

// (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: the cashier sat at the till before the shop opened with nothing to do)
/** the owner's float (NT$, the money shown unless another's picked: item 1978) */
const TILL_FLOAT = floatOf('NTD')
/** what she's at every `step` s from `from` to `to` */
function watch(from: number, to: number, step = 0.05, float: Readonly<DrawerCash> = TILL_FLOAT) {
  const out: PrepNow[] = []
  for (let t = from; t <= to; t += step) out.push({ ...prepAt(t, newPrepNow(), float) })
  return out
}

feature('開店前收銀員先清點找零、再擦收銀台，坐著不會閒著', () => {
  scenario('先按收銀機的鍵把抽屜打開，再一格一格點：鈔票先、大的先，再來硬幣；空的格子不點', ({ given, when, then, and }) => {
    given('老闆留的找零（五百元 10 張、百元 20 張、每種硬幣 10 枚，千元沒有）', (w) => { w.float = TILL_FLOAT })
    when('收銀員坐下來開始準備', (w) => { w.seen = watch(0, countLen(w.float as DrawerCash)) })
    then('第一件事是按鍵', (w) => { expect((w.seen as PrepNow[])[0].act).toBe('key') })
    and('點的順序是五百、百元、50、10、5、1', (w) => {
      const order: number[] = []
      for (const s of w.seen as PrepNow[]) if (s.act === 'count' && order[order.length - 1] !== s.k) order.push(s.k)
      expect(order).toEqual([500, 100, 50, 10, 5, 1])
      expect(prepOrder()).toEqual(order)
    })
    and('換成日圓、美元顯示，點的是那種錢的格子；整個點完都在 25 秒以內（第 1978 項）', () => {
      for (const c of CURRENCIES) {
        expect(prepOrder(floatOf(c)), c).toEqual(CASH[c].all.filter((k) => floatOf(c)[k] > 0))
        expect(countLen(floatOf(c)), c).toBeLessThan(25)
      }
    })
    and('最後把抽屜推回去', (w) => {
      const s = w.seen as PrepNow[]
      expect(s.filter((x) => x.act === 'shut').length).toBeGreaterThan(0)
      expect(prepAt(countLen() + 0.01, newPrepNow()).act).toBe('wipe')
    })
  })

  scenario('抽屜從按下鍵那一刻到推回去之前都是開的，擦檯面時是關的', ({ then, and }) => {
    then('按下去之前關著、按下去之後開著', () => {
      expect(prepAt(PREP_BEAT.key * PRESS_AT - 0.05, newPrepNow()).drawer).toBe(false)
      expect(prepAt(PREP_BEAT.key * PRESS_AT + 0.05, newPrepNow()).drawer).toBe(true)
    })
    and('點錢的每一刻都開著', () => {
      for (const s of watch(PREP_BEAT.key, countLen() - PREP_BEAT.shut - 0.01)) expect(s.drawer).toBe(true)
    })
    and('推回去之後、擦檯面的每一刻都關著', () => {
      for (const s of watch(countLen(), countLen() + 30, 0.1)) expect(s.drawer).toBe(false)
    })
  })

  scenario('硬幣兩枚兩枚數：手指先放到硬幣上才往自己這邊撥，撥完才抬起來', ({ then, and }) => {
    then('撥動的時候手指一定是放在硬幣上的', () => {
      for (const s of watch(0, countLen())) if (s.act === 'count' && s.k && !isNote(s.k, 'NTD') && s.slide > 0 && s.slide < 1) expect(s.down).toBe(1)
    })
    and('每一格 10 枚撥 5 次', () => {
      let goes = 0, was = 0
      for (const s of watch(0, countLen(), 0.01)) {
        if (s.act === 'count' && s.k === 50) { if (s.slide > 0.5 && was <= 0.5) goes++; was = s.slide } else was = 0
      }
      expect(goes).toBe(5)
    })
  })

  scenario('點完以後一直擦到開門，換一塊一塊擦，不會停下來', ({ then, and }) => {
    then('點完後的三分鐘，每一刻不是在擦就是在把抹布移到下一塊', () => {
      const s = watch(countLen(), countLen() + 180, 0.1)
      for (const x of s) expect(['wipe', 'shift']).toContain(x.act)
    })
    and('左、中、右三塊都擦到', () => {
      const s = watch(countLen(), countLen() + 60, 0.1)
      expect(new Set(s.filter((x) => x.act === 'wipe').map((x) => x.patch))).toEqual(new Set([0, 1, 2]))
    })
    and('抹布在一條線上左右來回，不會一路往自己這側拉過來（兩頭只略彎，是手臂擺動的弧）', () => {
      const s = watch(countLen(), countLen() + PREP_BEAT.wipe - 0.05, 0.05).filter((x) => x.act === 'wipe')
      expect(Math.min(...s.map((x) => x.along))).toBeLessThan(-0.9)
      expect(Math.max(...s.map((x) => x.along))).toBeGreaterThan(0.9)
      for (const x of s) expect(Math.abs(x.across)).toBeLessThan(0.25)
      expect(Math.abs(s[s.length - 1].across - s[0].across)).toBeLessThan(0.1)
    })
  })

  scenario('找零換了（例如千元也留了），點的格子跟著換', ({ then }) => {
    then('有千元就從千元開始點，時間也跟著變長', () => {
      const float = { ...TILL_FLOAT, 1000: 2 }
      expect(prepOrder(float)[0]).toBe(1000)
      expect(countLen(float)).toBeGreaterThan(countLen())
    })
  })
})
