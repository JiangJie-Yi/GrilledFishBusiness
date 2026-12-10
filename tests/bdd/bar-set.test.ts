import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISH_GRAB, DISH_S, PAIR_S, REST_GRAB, REST_S, chopsPlace, chopsWashS, onPlace } from '@/game/service/closeUp'
import { SET_BEAT, SET_DOWN, SET_LOAD_AFTER, SET_LOAD_AT, SET_LOAD_BEAT, SET_UP, setAt, setAwayAt, setDown, setJob, setLen, setLoadIndex, setLoadS, setLoaded, setReach, setSteps,
  setUpAt, setsWanted, wantsSet } from '@/game/service/barSet'

// (item 1392, the owner's, 2026-12-09: 「碟子跟筷架都沒收，直接蓋下去?」, over a place's new paper being laid in the getting ready over its
// soy dish and its chopstick rest, both left on the bar overnight)
feature('收店時醬油碟與筷架跟筷子一起收去洗，隔天紙鋪好才端出來擺（第 1392 項）', () => {
  scenario('收店：在座位前先收筷子，再收筷架，再收醬油碟，最後倒小垃圾桶', ({ then, and, but }) => {
    then('四樣都在的座位照這個順序', () => {
      const p = chopsPlace(true, true, true, true)
      expect(p.pairEnd).toBe(PAIR_S)
      expect(p.rest).toBe(p.pairEnd)
      expect(p.restEnd).toBeCloseTo(PAIR_S + REST_S)
      expect(p.dish).toBe(p.restEnd)
      expect(p.dishEnd).toBeCloseTo(PAIR_S + REST_S + DISH_S)
      expect(p.basket).toBe(p.dishEnd)
    })
    and('手伸到筷架、碟子才拿起來，不是一開始就離開座位', () => {
      expect(REST_GRAB).toBeGreaterThan(0)
      expect(REST_GRAB).toBeLessThan(REST_S)
      expect(DISH_GRAB).toBeGreaterThan(0)
      expect(DISH_GRAB).toBeLessThan(DISH_S)
    })
    and('筷架或碟子已經不在座位上的，就不停那一拍', () => {
      expect(chopsPlace(true, false, false, true).dish).toBe(PAIR_S)
      expect(chopsPlace(false, false, true, false).end).toBeCloseTo(REST_S)
    })
    but('座位上已經收走的不收', () => {
      const off = new Set([2])
      expect(onPlace(2, off)).toBe(false)
      expect(onPlace(3, off)).toBe(true)
    })
  })

  scenario('收回來的筷架、醬油碟跟筷子一起在水槽手洗，越多洗越久', ({ then, and }) => {
    then('什麼都沒有就不用洗', () => { expect(chopsWashS(0, 0)).toBe(0) })
    and('沒有筷子、只有碟子筷架也要洗', () => { expect(chopsWashS(0, 2)).toBeGreaterThan(2) })
    and('八個座位的筷子、筷架、碟子比只洗八雙筷子久', () => { expect(chopsWashS(8, 16)).toBeGreaterThan(chopsWashS(8)) })
  })

  scenario('洗好的東西一種一種放進碗盤櫃：照裝托盤的動作倒著做，最後放上托盤的先放進去', ({ given, then, and }) => {
    const on = (t: number) => [0, 1, 2].map((i) => +setLoaded(setAwayAt(t, 3), i).toFixed(6))
    given('托盤上有碟子、筷架、筷子三種', () => {})
    then('剛到碗盤櫃前，三種都還在托盤上', () => { expect(on(0)).toEqual([1, 1, 1]) })
    and('第一拍放最後一種，另外兩種還在托盤上', () => { expect(on(SET_LOAD_AFTER + SET_LOAD_BEAT)).toEqual([1, 1, 0]) })
    and('第二拍放第二種', () => { expect(on(SET_LOAD_AFTER + SET_LOAD_BEAT * 2)).toEqual([1, 0, 0]) })
    and('做完全部都在櫃子裡', () => { expect(on(setLoadS(3))).toEqual([0, 0, 0]) })
  })

  scenario('隔天：每個座位先擺筷架，筷子放上筷架，再擺醬油碟', ({ then, and, but }) => {
    const all = setSteps(true, true, true)
    then('三樣都要擺的座位照這個順序', () => { expect(all).toEqual(['rest', 'pair', 'dish']) })
    and('一個座位擺完 2.5 秒', () => { expect(setLen(all)).toBeCloseTo(2.5) })
    and('每一拍先從托盤拿起來，才放到座位上', () => {
      expect(0 < SET_UP && SET_UP < SET_DOWN && SET_DOWN < 1).toBe(true)
      expect(setUpAt(all, 'pair')).toBeCloseTo(SET_BEAT.rest + SET_UP * SET_BEAT.pair)
      expect(setDown(SET_BEAT.rest * SET_DOWN - 0.01, all, 'rest')).toBe(false)
      expect(setDown(SET_BEAT.rest * SET_DOWN + 0.01, all, 'rest')).toBe(true)
    })
    and('筷子放下的時候筷架已經在座位上', () => {
      const t = setUpAt(all, 'pair')
      expect(setDown(t, all, 'rest')).toBe(true)
      expect(setAt(t, all)?.step).toBe('pair')
    })
    and('擺完就沒有下一拍', () => { expect(setAt(setLen(all) + 0.01, all)).toBe(null) })
    but('座位上還在的那樣不擺', () => {
      expect(setSteps(false, true, true)).toEqual(['pair', 'dish'])
      expect(setUpAt(setSteps(false, true, true), 'rest')).toBe(-1)
    })
  })

  scenario('紙還沒鋪好的座位不擺：要擺的是紙已經鋪好、餐具還少一樣以上的座位', ({ given, then, and }) => {
    const o = { away: new Set([0]), rest: new Set([0, 1, 2]), pair: new Set([0, 1]), dish: new Set([0, 1, 3]) }
    given('座位 0 紙還沒鋪；1 三樣都沒有；2 少筷架；3 少碟子；4 全都在', () => {})
    then('1、2、3 要擺，0、4 不擺', () => {
      expect([0, 1, 2, 3, 4].map((s) => wantsSet(o, s))).toEqual([false, true, true, true, false])
      expect(setsWanted(o, 5)).toBe(3)
    })
    and('托盤在餐具櫃前裝：碟子一疊、筷架一把、筷子一束，一樣一拍，手先伸進櫃子再拿到托盤上；樣數越多裝越久，沒有要擺的就不裝', () => {
      expect(setLoadS(0)).toBe(0)
      expect(setLoadS(3)).toBeGreaterThan(setLoadS(1))
      expect(setLoadS(3)).toBeGreaterThanOrEqual(SET_LOAD_AT + SET_LOAD_BEAT * 3)
      const reaching = SET_LOAD_AT + SET_LOAD_BEAT * 0.2
      expect(setLoadIndex(reaching)).toBe(0)
      expect(setReach(reaching, 0)).toBeGreaterThan(0)
      expect(setLoaded(reaching, 0)).toBe(0)
      expect(setLoaded(SET_LOAD_AT + SET_LOAD_BEAT, 0)).toBe(1)
      expect(setLoaded(SET_LOAD_AT + SET_LOAD_BEAT, 1)).toBe(0)
      expect(setLoadIndex(SET_LOAD_AT + SET_LOAD_BEAT * 2.5)).toBe(2)
      expect(setLoadIndex(0)).toBe(-1)
    })
  })

  scenario('端著托盤沿吧台擺：每次去最近、托盤上還有它那份的座位', ({ then, and }) => {
    const left = new Set([2, 5])
    const r = { seats: 8, onTray: (s: number) => left.has(s), far: (s: number) => Math.abs(s - 4) }
    then('離 4 號最近的是 5 號', () => { expect(setJob(r)).toBe(5) })
    and('都擺完了就沒有', () => { left.clear(); expect(setJob(r)).toBe(-1) })
  })
})
