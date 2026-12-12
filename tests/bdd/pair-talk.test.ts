import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GASSHO_LEAD, GASSHO_MS, GASSHO_SAY, ITADAKI, gasshoOn, PAIR_FIRST, PAIR_GAP, PAIR_MOST, REPLY_LATE, newPairChat, opener, pairDue, pairOpened, pairReply, pickPair, saysItadaki, type PairChat } from '@/game/guests/pairTalk'
import { ECHO_BEAT, typedMs } from '@/game/world/speechPace'
import { LINES } from '@/data/lines'

feature('一起來的兩個人會一來一往地聊天（第 1526 項）', () => {
  scenario('情侶坐下後，過一會兒一個人開口，另一個人等他說完才回', ({ given, when, then, and }) => {
    let c: PairChat
    const lines = LINES.zh.pairTalk
    let i = -1, t0 = 0
    given('兩個人在第 100 秒都坐好了', () => { c = newPairChat(100, 0.5) })
    then('剛坐下（點菜的時候）不聊', () => { expect(pairDue(c, 100 + PAIR_FIRST[0] - 0.1)).toBe(false) })
    when('過了幾秒，一個人說了一句等菜時的話', () => {
      t0 = 100 + PAIR_FIRST[1]
      expect(pairDue(c, t0)).toBe(true)
      i = pickPair(lines, false, false, c.last, 0.3)
      expect(i).toBeGreaterThanOrEqual(0)
      expect(lines[i].kind).toBe('couple')
      expect(lines[i].eat).toBe(false)
      pairOpened(c, i, lines[i].a, 2, lines[i].b, t0, 50_000, 0.5)
    })
    then('他還在說的時候，另一個人不回', () => {
      expect(pairReply(c, 50_000 + typedMs(lines[i].a) - 1, true)).toBe('wait')
      expect(pairReply(c, 50_000 + typedMs(lines[i].a) + ECHO_BEAT - 1, true)).toBe('wait')
    })
    and('說完停一拍，另一個人回答', () => { expect(pairReply(c, 50_000 + typedMs(lines[i].a) + ECHO_BEAT, true)).toBe('say') })
    and('回答之前，不會再開新的話題', () => { expect(pairDue(c, t0 + 999)).toBe(false) })
    and('回答完，下一段要隔一陣子', () => {
      c.reply = undefined
      expect(pairDue(c, t0 + PAIR_GAP[0] - 0.1)).toBe(false)
      expect(pairDue(c, t0 + PAIR_GAP[1])).toBe(true)
    })
  })
  scenario('一次來店只聊幾段，不會說個不停', ({ given, then }) => {
    let c: PairChat
    given(`已經聊了 ${PAIR_MOST} 段`, () => { c = { ...newPairChat(0, 0), count: PAIR_MOST } })
    then('不再開口', () => { expect(pairDue(c, 1e6)).toBe(false) })
  })
  scenario('大人帶小孩：大多是小孩先開口，大人回答', ({ given, then, and }) => {
    const lines = LINES.zh.pairTalk
    given('一個大人（7 號）帶一個小孩（8 號）', () => {})
    then('小孩先說的那幾句，開口的是小孩', () => {
      for (const l of lines.filter((x) => x.kind === 'family' && x.by === 'kid')) expect(opener(l.by, 7, 8, false, true, 0.1)).toBe(8)
    })
    and('「好吃嗎？」是大人先問', () => {
      const l = lines.find((x) => x.kind === 'family' && x.by === 'grown')!
      expect(opener(l.by, 7, 8, false, true, 0.9)).toBe(7)
    })
    and('菜來了以後，聊的是吃的', () => {
      for (let r = 0; r < 1; r += 0.1) {
        const k = pickPair(lines, true, true, -1, r)
        expect(lines[k].kind).toBe('family')
        expect(lines[k].eat).toBe(true)
      }
    })
  })
  scenario('同一句話不會連著說兩次', ({ then }) => {
    then('上一段說過的，下一段換一句', () => {
      const lines = LINES.zh.pairTalk
      for (let last = 0; last < lines.length; last++) for (let r = 0; r < 1; r += 0.05) expect(pickPair(lines, lines[last].kind === 'family', lines[last].eat, last, r)).not.toBe(last)
    })
  })
  scenario('另一個人離座太久，那句回答就不說了', ({ given, then }) => {
    let c: PairChat
    given('一句話說完，該回答的人去拿飲料了', () => { c = newPairChat(0, 0); pairOpened(c, 0, '今天好累喔。', 2, '那就多吃一點吧。', 10, 1000, 0) })
    then(`過了該回答的時候 ${REPLY_LATE / 1000} 秒還沒回來，就不回了`, () => {
      expect(pairReply(c, c.reply!.at + 100, false)).toBe('wait')
      expect(pairReply(c, c.reply!.at + REPLY_LATE + 1, false)).toBe('drop')
    })
  })
  scenario('中、日、英三種語言都有，而且每一句都有回答', ({ then }) => {
    then('情侶、親子，等菜時與吃飯時，各至少兩段', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) {
        const lines = LINES[lang].pairTalk
        for (const kind of ['couple', 'family'] as const) for (const eat of [false, true]) {
          const some = lines.filter((l) => l.kind === kind && l.eat === eat)
          expect(some.length).toBeGreaterThanOrEqual(2)
          for (const l of some) { expect(l.a.length).toBeGreaterThan(1); expect(l.b.length).toBeGreaterThan(1) }
        }
      }
    })
  })
  scenario('菜來了，有些人會雙手合十說「開動了」', ({ then, and }) => {
    const share = (kid: boolean) => { let n = 0; for (let id = 1; id <= 4000; id++) if (saysItadaki(id, kid)) n++; return n / 4000 }
    then('小孩幾乎都會', () => { expect(share(true)).toBeCloseTo(ITADAKI.kid, 1) })
    and('大人大約一半', () => { expect(share(false)).toBeCloseTo(ITADAKI.grown, 1) })
    and('同一位客人每次都一樣', () => { for (let id = 1; id < 200; id++) expect(saysItadaki(id, false)).toBe(saysItadaki(id, false)) })
    and('三種語言都有這句話', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) for (let k = 0; k < 3; k++) expect(LINES[lang].itadaki(1, k).length).toBeGreaterThan(2)
    })
  })
  scenario('合掌的時候手是空的：不會同時拿起飲料或喝湯', ({ given, then, and }) => {
    const at = 10000
    given('菜來了，客人決定合掌（跳一下之後才開始）', () => {})
    then('合掌前那一下、合掌的整段都算', () => { expect(gasshoOn(at, at - GASSHO_LEAD)).toBe(true); expect(gasshoOn(at, at + GASSHO_MS - 1)).toBe(true) })
    and('合掌完就不算了；不合掌的人、還沒決定的人都不算', () => {
      expect(gasshoOn(at, at + GASSHO_MS)).toBe(false); expect(gasshoOn(-1, at)).toBe(false); expect(gasshoOn(undefined, at)).toBe(false)
    })
    and('「開動了」在雙手合起來的時候才說，不在手還沒動之前', () => { expect(GASSHO_SAY).toBeGreaterThan(0); expect(GASSHO_SAY).toBeLessThan(GASSHO_MS * 0.4) })
  })
})
