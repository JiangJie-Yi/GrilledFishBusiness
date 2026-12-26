import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { drawerTotal, floatOf, kindsIn, settleTill, type DrawerCash } from '@/game/money/till'
import { isNote } from '@/data/cash'
import { CURRENCIES } from '@/data/currency'
import { COUNT_FLICK, FLICKS_MAX, TILL_BEAT, inHand, moneyAt, moneyBeat, stepAt, stepBeats, stepLen, tillLen, tillSteps, type TillStep } from '@/game/staff/tillCount'

// (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」: 看得到動作，一格一格收)
// (yen here: the most compartments of the three (item 1978: the money's the currency's shown))
const TILL_FLOAT = floatOf('JPY')
/** a busy night's drawer: big notes taken, the thousands over, some coin cups over and two short */
const night = (): DrawerCash => ({ ...TILL_FLOAT, 10000: 3, 5000: 4, 1000: 27, 500: 13, 100: 31, 50: 10, 10: 4, 5: 10, 1: 0 })
/** a compartment's step, in yen */
const step = (k: number, n: number): TillStep => ({ k, n, cur: 'JPY', note: isNote(k, 'JPY') })
const beatsOf = (st: TillStep) => stepBeats(st).map(([b]) => b)

feature('老闆收店時一格一格把收銀機收到只剩找零，看得到手在做什麼', () => {
  scenario('只動不是找零數量的格子：鈔票先、大的先，再來硬幣', ({ given, when, then, and }) => {
    given('收了一晚的抽屜', (w) => { w.d = night() })
    when('老闆坐下來看抽屜', (w) => { w.s = tillSteps(w.d as DrawerCash) })
    then('依序是一萬、五千、千元、500、100、10、1（50、5 已經是 10 個，不動）', (w) => {
      expect((w.s as TillStep[]).map((s) => s.k)).toEqual([10000, 5000, 1000, 500, 100, 10, 1])
    })
    and('多的是要拿出來的張數或個數', (w) => {
      const s = w.s as TillStep[]
      expect(s.find((x) => x.k === 1000)?.n).toBe(17)
      expect(s.find((x) => x.k === 10000)?.n).toBe(3)
    })
    and('不夠的是負的：要從錢袋補進去', (w) => {
      const s = w.s as TillStep[]
      expect(s.find((x) => x.k === 10)?.n).toBe(-6)
      expect(s.find((x) => x.k === 1)?.n).toBe(-10)
    })
    and('一格一格做完，跟一次收完的結果一樣', (w) => {
      let d = { ...(w.d as DrawerCash) }, took = 0
      for (const st of w.s as TillStep[]) { took += st.k * st.n; d = { ...d, [st.k]: TILL_FLOAT[st.k] } }
      const r = settleTill(w.d as DrawerCash)
      expect(d).toEqual(r.drawer)
      expect(took).toBe(drawerTotal(w.d as DrawerCash) - drawerTotal(TILL_FLOAT))
    })
  })

  scenario('已經是找零的抽屜，老闆什麼都不用動', ({ then }) => {
    then('沒有任何一格（三種幣別都是）', () => { for (const c of CURRENCIES) expect(tillSteps({ ...floatOf(c) })).toEqual([]) })
  })

  scenario('鈔票：手伸進去、抓起來、拿到面前點過，再收進錢袋', ({ then, and }) => {
    const st = step(1000, 17)
    then('順序是伸手、抓、拿起、點、到錢袋上、放進去', () => { expect(beatsOf(st)).toEqual(['reach', 'grip', 'lift', 'count', 'bag', 'drop']) })
    and('點鈔一張一彈，一疊最多彈 5 下', () => {
      const count = stepBeats(st).find(([b]) => b === 'count')![1]
      expect(count).toBeCloseTo(FLICKS_MAX * COUNT_FLICK)
      expect(stepBeats(step(5000, 2)).find(([b]) => b === 'count')![1]).toBeCloseTo(2 * COUNT_FLICK)
    })
    and('錢在手抓住的那一拍中間才離開抽屜（不會先不見）', () => {
      expect(moneyBeat(st)).toBe('grip')
      expect(stepAt(st, moneyAt(st)).beat).toBe('grip')
      expect(stepAt(st, moneyAt(st)).k).toBeCloseTo(0.5)
    })
    and('從抓住到放進錢袋，錢一直在手上；之前、之後都不在', () => {
      expect(inHand(st, moneyAt(st) - 0.01)).toBe(false)
      expect(inHand(st, moneyAt(st) + 0.01)).toBe(true)
      expect(inHand(st, stepLen(st) - 0.01)).toBe(true)
      expect(inHand(st, stepLen(st))).toBe(false)
    })
  })

  scenario('硬幣：手伸進杯子撈起來，直接放進錢袋，不用點', ({ then, and }) => {
    const st = step(100, 21)
    then('順序是伸手、撈、到錢袋上、放進去', () => { expect(beatsOf(st)).toEqual(['reach', 'scoop', 'bag', 'drop']) })
    and('撈的那一拍中間才離開抽屜', () => { expect(stepAt(st, moneyAt(st)).beat).toBe('scoop') })
    and('同樣是 100：台幣是百元鈔，就照鈔票抓起來點（第 1978 項）', () => {
      const ntd = tillSteps({ ...floatOf('NTD'), 100: 41 })
      expect(ntd).toEqual([{ k: 100, n: 21, cur: 'NTD', note: true }])
      expect(beatsOf(ntd[0])).toContain('count')
    })
  })

  scenario('零錢不夠：從錢袋拿出來，放進那一格', ({ then, and }) => {
    const st = step(10, -6)
    then('順序是手到錢袋、拿出來、拿到那一格、放下', () => { expect(beatsOf(st)).toEqual(['bag', 'pick', 'carry', 'put']) })
    and('放下那一拍的中間才進抽屜', () => { expect(stepAt(st, moneyAt(st)).beat).toBe('put') })
    and('從錢袋拿出來以後到放下以前，錢在手上', () => {
      expect(inHand(st, TILL_BEAT.bag + TILL_BEAT.pick * 0.4)).toBe(false)
      expect(inHand(st, TILL_BEAT.bag + TILL_BEAT.pick * 0.6)).toBe(true)
      expect(inHand(st, moneyAt(st) + 0.01)).toBe(false)
    })
  })

  scenario('收一整晚的抽屜不會拖太久', ({ given, then, and }) => {
    given('收了一晚的抽屜', (w) => { w.d = night() })
    then('從拿出錢袋到收回懷裡，不到 15 秒', (w) => { expect(tillLen(tillSteps(w.d as DrawerCash))).toBeLessThan(15) })
    and('台幣、美元每一格都要動的時候也一樣', () => {
      for (const c of CURRENCIES) { const d = { ...floatOf(c) }; for (const k of kindsIn(d)) d[k] += 13; expect(tillLen(tillSteps(d)), c).toBeLessThan(17) }
    })
    and('收起來的錢與抽屜少掉的一樣多', (w) => {
      const s = tillSteps(w.d as DrawerCash)
      expect(s.reduce((a, st) => a + st.k * st.n, 0)).toBe(drawerTotal(w.d as DrawerCash) - drawerTotal(TILL_FLOAT))
    })
  })
})
