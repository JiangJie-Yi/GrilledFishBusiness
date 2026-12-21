import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  LIGHT_FRESH, ROUND_FETCH, ROUND_MOST, ROUND_QUIET, ROUND_REST_MS, ROUND_WAY_MOST, beatsS, clickTurn, roundStuck, type RoundWatch,
} from '@/game/world/stoneCandle'
import { PET_WAIT_MOST, petLen } from '@/game/world/catPet'
import { GATE_TURN } from '@/game/staff/gateTurn'

/** (item 1782) his way out to the lantern from his place, as measured (game seconds, tests/e2e/_lantern1782.mjs outside git) */
const WAY_S = 8
/** what's known of his round: on his way out, a few seconds along, heard of this frame, held out for it, his beats not on */
const going = (w: Partial<RoundWatch> = {}): RoundWatch => ({ stage: 'way', age: 3, quiet: 0, out: true, beats: false, ...w })

feature('門口石燈籠：玩家的手優先，老闆點燈的來回卡住了會自己放掉（第 1782 項）', () => {
  scenario('老闆在路上時玩家自己拖火柴盒點了，老闆折返', ({ given, then }) => {
    given('老闆正走出去要點燈，還沒走到窗前', () => {})
    then('燈籠是玩家的，點著了老闆就折返', () => { expect(clickTurn('way')).toBe('recall') })
  })
  scenario('老闆站在窗前點的時候，點燈籠不理', ({ given, then }) => {
    given('老闆站在窗前，正開門、劃火柴', () => {})
    then('點一下沒有反應，等他點完', () => { expect(clickTurn('at')).toBe('his') })
  })
  scenario('沒人在點、或老闆點完在回來的路上，玩家照常點', ({ then, and }) => {
    then('沒有來回：照常打開、點燃或捏熄', () => { expect(clickTurn('none')).toBe('hand') })
    and('老闆點完（或折返）往回走：照常', () => { expect(clickTurn('back')).toBe('hand') })
  })
  scenario('老闆出門太久沒點到就放掉', ({ then, and, but }) => {
    then('走去的路上超過上限：放掉', () => { expect(roundStuck(going({ age: ROUND_WAY_MOST + 0.1 }))).toBe('long') })
    and('整趟（去、點、回）超過上限：放掉', () => { expect(roundStuck(going({ stage: 'back', age: ROUND_MOST + 0.1 }))).toBe('long') })
    but('站在窗前點的那幾秒不算走去的路上', () => { expect(roundStuck(going({ stage: 'at', age: ROUND_WAY_MOST + 5, beats: true }))).toBeNull() })
  })
  scenario('出門的標記還在卻沒有在走的來回，就放掉', ({ then, and }) => {
    then('沒有來回，老闆卻還算出門點燈：放掉', () => { expect(roundStuck(going({ stage: 'none' }))).toBe('gone') })
    and('沒有來回，點燈的拍子卻還在跑：放掉', () => { expect(roundStuck(going({ stage: 'none', out: false, beats: true }))).toBe('gone') })
    and('來回的格子好一陣子沒出現（程式換掉了）：當作沒有在走，放掉', () => {
      expect(roundStuck(going({ quiet: ROUND_QUIET + 1 }))).toBe('gone')
      expect(roundStuck(going({ quiet: ROUND_QUIET }))).toBeNull()
    })
  })
  scenario('點燈的拍子還在跑，人卻不在窗前，就放掉', ({ then, and }) => {
    then('回來的路上拍子還在：放掉拍子', () => { expect(roundStuck(going({ stage: 'back', beats: true }))).toBe('beats') })
    and('走去的路上拍子就在跑：放掉拍子', () => { expect(roundStuck(going({ beats: true }))).toBe('beats') })
  })
  scenario('正常的來回不會被放掉', ({ given, then, and }) => {
    // (his way out, a cat stroked on the way (it waits for him PET_WAIT_MOST at the most), his turn at the bar's gate at the most)
    const out = WAY_S + PET_WAIT_MOST + petLen() + GATE_TURN.most
    given('走出去、順路摸貓、在閘門等別人，都算進去', () => { expect(out).toBeGreaterThan(WAY_S) })
    then('走去的路上最久也在上限以內', () => { expect(out).toBeLessThan(ROUND_WAY_MOST); expect(roundStuck(going({ age: out }))).toBeNull() })
    and('去、換新蠟燭點燈、回來（回程也摸一次貓、等一次閘門）也在整趟的上限以內', () => {
      const whole = out + beatsS(LIGHT_FRESH) + WAY_S + GATE_TURN.most
      expect(whole).toBeLessThan(ROUND_MOST)
      expect(roundStuck(going({ stage: 'back', age: whole }))).toBeNull()
    })
    and('站在窗前點燈時拍子在跑是對的', () => { expect(roundStuck(going({ stage: 'at', age: 12, beats: true }))).toBeNull() })
    and('沒有來回、也沒有出門的標記：什麼都不用放', () => { expect(roundStuck(going({ stage: 'none', out: false }))).toBeNull() })
  })
  scenario('要先去倉庫拿新蠟燭的那一趟（第 1811 項），上限各多 45 秒', ({ then, and, but }) => {
    // (to the stock room and round by the aisles, 10 of the bar's units and some at a walk; the new one taken; held up before its doorway at the most)
    const fetch = 17 + 2, waits = 24
    then('多走的路、拿蠟燭、在倉庫門口等人，都在多給的時間裡', () => { expect(fetch + waits).toBeLessThan(ROUND_FETCH) })
    and('走去的路上：平常的上限再加 45 秒才算太久', () => {
      expect(roundStuck(going({ age: ROUND_WAY_MOST + ROUND_FETCH - 1, fetch: true }))).toBeNull()
      expect(roundStuck(going({ age: ROUND_WAY_MOST + ROUND_FETCH + 0.1, fetch: true }))).toBe('long')
    })
    and('整趟也是', () => {
      expect(roundStuck(going({ stage: 'back', age: ROUND_MOST + ROUND_FETCH - 1, fetch: true }))).toBeNull()
      expect(roundStuck(going({ stage: 'back', age: ROUND_MOST + ROUND_FETCH + 0.1, fetch: true }))).toBe('long')
    })
    but('不用去倉庫的照平常的上限', () => { expect(roundStuck(going({ age: ROUND_WAY_MOST + 0.1, fetch: false }))).toBe('long') })
  })
  scenario('被玩家搶先、或來回被放掉以後，老闆過一陣子才會再出門', ({ then }) => {
    then('至少一分鐘（玩家這段時間自己點）', () => { expect(ROUND_REST_MS).toBeGreaterThanOrEqual(60000) })
  })
})
