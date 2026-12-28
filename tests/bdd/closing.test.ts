import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ASK_S, BAG_STEP, CLOSE_PACE, LET_BY_MIN, MOP_BY_MIN, MOP_LEAST, MOP_SAT, OVER_BEAT_MIN, OVER_BEAT_MS, ROUNDS, ROUND_LEAST, ROUND_WAIT, SEEN_OUT_MIN, SHUT_MOST, SIP_BY_MIN, STUCK_MIN, SWEEP_OFF, UNSEEN_MS, UNSEEN_OUT_MIN, UNSEEN_OUT_MS, askBow, askNext, bagGoesOut, bagWaits, barLeft, clearsOnTheWay, comesUp, cookHelps, cookTakes, foodToCome, furtherOn, keepsSweepOff, loopTurns, mayWindUp, mopsAfter, newBarNows, newPlaceNow, newStuck, nextPlace, nextRound, nightOver, oneWay, readyFor, roundDue, seenNow, sipsBeforeHome, stretchesFirst, stuckStep, tally, toMop, toServe, windsUp, type BarNow, type PlaceNow, type Round, type RoundSince, type Stuck } from '@/game/service/closing'
import { SEEN_MOST } from '@/game/guests/lastOrders'
import { CLOSE_UP_HOLD_MIN, closeUpHolds } from '@/game/service/closeUp'
import { CLOSE_ASK } from '@/data/talkLines'
import { clockIn, clockOut, goneHome, ON_DUTY, SHOP } from '@/game/world/shopState'

// (item 1842, the Commander's: a busy night at x3, the day's sheet up with three customers still in the till's line, gone with it)
feature('結算表等店裡的人都走完才跳（第 1842 項）', () => {
  const now = { bare: 0, bareMin: 0, seen: true, since: 0, away: 0, awayMin: 0, late: 60 }
  scenario('畫面開著：最後一位客人出門、最後一位員工離開畫面，再停一拍', ({ given, then, but, and }) => {
    given('員工還有一位在往外走', (w) => { w.now = { ...now, since: 40, late: 100 } })
    then('走多久都等，結算表不跳', (w) => { expect(nightOver(w.now)).toBe(false) })
    but('都走完一拍以後就跳，這一拍照遊戲的時間算，三倍速不會對著空店多等幾分鐘', (w) => { expect(nightOver({ ...w.now, bareMin: OVER_BEAT_MIN })).toBe(true); expect(nightOver({ ...w.now, bare: OVER_BEAT_MS + 1, bareMin: OVER_BEAT_MIN - 1 })).toBe(false) })
    and('真的有人卡住，也有個最後的時間', () => { expect(nightOver({ ...now, since: SEEN_OUT_MIN })).toBe(true); expect(nightOver({ ...now, late: SHUT_MOST })).toBe(true) })
  })
  scenario('累壞的外場手腳慢一半，打烊四個小時以後還在水槽洗筷子', ({ given, then, and }) => {
    given('最後一位客人很晚才走，手上的事還沒收完', (w) => { w.now = { ...now, since: 0, late: SEEN_MOST + 40 } })
    then('結算表等他收完、走出門才跳，不會讓他憑空不見', (w) => { expect(nightOver(w.now)).toBe(false) })
    and('收完了走出門，一樣算出門的時間', (w) => { expect(nightOver({ ...w.now, since: 20 })).toBe(false); expect(nightOver({ ...w.now, bareMin: OVER_BEAT_MIN })).toBe(true) })
  })
  scenario('視窗收起來、畫面沒有在畫的時候，照原本的時間上限', ({ given, then, and, but }) => {
    given('員工走到一半視窗收起來，店裡的人都不會動了', (w) => { w.now = { ...now, seen: false } })
    then('40 秒或 45 遊戲分以後照樣結算', (w) => { expect(nightOver({ ...w.now, away: UNSEEN_OUT_MS + 1 })).toBe(true); expect(nightOver({ ...w.now, awayMin: UNSEEN_OUT_MIN })).toBe(true) })
    but('只離開一下下，不會馬上結算', (w) => { expect(nightOver({ ...w.now, since: 44, away: 6000, awayMin: 6 })).toBe(false) })
    and('店裡都沒有人了，照真的時間停一拍就好', (w) => { expect(nightOver({ ...w.now, bare: OVER_BEAT_MS + 1 })).toBe(true); expect(nightOver({ ...w.now, bareMin: OVER_BEAT_MIN })).toBe(false) })
    and('幾秒沒有畫一格，才算收起來', () => { expect(seenNow(10000, 10000 - UNSEEN_MS + 1)).toBe(true); expect(seenNow(10000, 10000 - UNSEEN_MS)).toBe(false) })
  })
})

// (item 1842: SHOP.leaving let go of at once, the crew taken off by the redraw a quarter of a second after: all of them stood back at their work meanwhile)
feature('結算表跳出來的那一刻，回家的人不會又在原位閃一下（第 1842 項）', () => {
  scenario('最後一位走出門，店關上，畫面還沒重畫', ({ given, when, then, and, but }) => {
    given('三廚走出門了，收銀也走出門了，外場剛走出去', () => { ON_DUTY.in.clear(); ON_DUTY.out.clear(); SHOP.leaving = true; for (const id of ['sous', 'cashier', 'server']) { clockIn(id, 900); clockOut(id) } })
    then('還在下班的時候，照他們走的路畫', () => { expect(goneHome('sous')).toBe(false) })
    when('都走完了，店關上', () => { SHOP.leaving = false })
    then('沒有一位又站回原位', () => { for (const id of ['sous', 'cashier', 'server']) expect(goneHome(id)).toBe(true) })
    but('隔天一早重新算，來上班的照樣看得到', () => { ON_DUTY.in.clear(); ON_DUTY.out.clear(); clockIn('sous', 2400); expect(goneHome('sous')).toBe(false) })
    and('還沒走的不受影響', () => { expect(goneHome('chef')).toBe(false); ON_DUTY.in.clear() })
  })
})

feature('打烊後，外場請吃完還坐著的客人結帳（第 1842 項）', () => {
  scenario('先請吃完最久的那位，每位只請一次', ({ given, then, and }) => {
    const sat = [{ id: 7, since: 900 }, { id: 3, since: 400 }, { id: 5, since: 650 }]
    given('三位都吃完了，坐著等隊伍有空', () => {})
    then('先請最早吃完的', () => { expect(askNext(sat, new Set())?.id).toBe(3) })
    and('再來是下一位，請過的不再請', () => { expect(askNext(sat, new Set([3]))?.id).toBe(5); expect(askNext(sat, new Set([3, 5]))?.id).toBe(7) })
    and('都請過了，就沒有了', () => { expect(askNext(sat, new Set([3, 5, 7]))).toBeNull(); expect(askNext([], new Set())).toBeNull() })
  })
  scenario('最後點餐以後，吃完的客人擦完嘴就起身去結帳，不先伸懶腰', ({ then, and }) => {
    then('平常會伸懶腰的那幾位，營業中照樣先伸', () => { expect(stretchesFirst(true, false)).toBe(true) })
    and('04:00 起不伸；本來就不伸的一樣不伸', () => { expect(stretchesFirst(true, true)).toBe(false); expect(stretchesFirst(false, false)).toBe(false) })
  })

  scenario('三種語言都有得說，客人也有得回', ({ then, and }) => {
    then('外場問要不要結帳', () => { for (const x of CLOSE_ASK.zh) expect(x.ask).toMatch(/結帳/); for (const x of CLOSE_ASK.ja) expect(x.ask).toMatch(/会計/); for (const x of CLOSE_ASK.en) expect(x.ask).toMatch(/bill/) })
    and('客人每一句都接得上，句數一樣多', () => {
      for (const l of ['ja', 'en'] as const) expect(CLOSE_ASK[l].map((x) => [!!x.line, x.back.length])).toEqual(CLOSE_ASK.zh.map((x) => [!!x.line, x.back.length]))
      for (const x of CLOSE_ASK.zh) expect(x.back.length).toBeGreaterThan(1)
    })
    and('櫃台有人在結、櫃台空著，都有得說', () => { expect(CLOSE_ASK.zh.filter((x) => x.line).length).toBeGreaterThan(1); expect(CLOSE_ASK.zh.filter((x) => !x.line).length).toBeGreaterThan(1) })
  })
})

feature('外場站在客人旁邊問，欠個身（第 1842 項）', () => {
  scenario('低下去、停一下、直起來，走之前已經站直', ({ then, and }) => {
    then('從站直開始，中間彎到底', () => { expect(askBow(0)).toBe(0); expect(askBow(0.8)).toBe(1) })
    and('離開之前已經站直', () => { expect(askBow(ASK_S)).toBe(0) })
    and('一格一格都是順的，沒有跳', () => { for (let t = 0; t < ASK_S; t += 1 / 60) expect(Math.abs(askBow(t + 1 / 60) - askBow(t))).toBeLessThan(0.08) })
  })
})

feature('打烊後走不動的人，重新給他一條路，不會被清掉（第 1842 項）', () => {
  /** `min` of the game's minutes, sixty frames to each: held where they are (or on their way), what they wait on moving or not; whether they were ever let by */
  const pass = (s: Stuck, min: number, held: boolean, moving = false) => { let by = 0; for (let i = 0; i < min * 60; i++) if (stuckStep(s, 1 / 60, held ? 5 : 5 + i / 60, moving)) by++; return by / 60 }
  scenario('看得見、又十分鐘沒有進展', ({ given, when, then, but, and }) => {
    given('一位客人停在門邊，前面沒有人在動', (w) => { w.s = newStuck(); expect(pass(w.s, STUCK_MIN - 0.5, true)).toBe(0) })
    when('過了十遊戲分', (w) => { w.by = pass(w.s, 1 + LET_BY_MIN, true) })
    then('擋住他的不再擋他一陣子，讓他走過去', (w) => { expect(w.by).toBeGreaterThan(LET_BY_MIN - 0.1); expect(w.by).toBeLessThan(LET_BY_MIN + 0.1) })
    but('走過去以後再碰到下一個要等的，照樣等', (w) => { expect(pass(w.s, STUCK_MIN - 1, true)).toBe(0) })
    and('一直沒路，每十分鐘再讓他過一次', (w) => { expect(pass(w.s, STUCK_MIN * 2, true)).toBeGreaterThan(0) })
  })
  scenario('在走的、排在有前進的隊伍裡的，都不算走不動', ({ then, and }) => {
    then('自己在走，走多久都不會被當成卡住', () => { expect(pass(newStuck(), 60, false)).toBe(0) })
    and('前面有人在結帳，等多久都不會插到前面去', () => { expect(pass(newStuck(), 60, true, true)).toBe(0) })
  })
})

feature('收店分給還在的人同時做，從最後點餐就開始收（第 1842 項）', () => {
  const at = { open: true, leaving: false, last: false, closing: false }
  scenario('最後點餐以後，空下來的位子先收，不等全部的人走光', ({ then, and, but }) => {
    then('平常營業不收', () => { expect(windsUp(at)).toBe(false) })
    and('02:00 最後點餐、02:30 打烊以後、提早打烊，客人還在就開始收', () => { expect(windsUp({ ...at, last: true })).toBe(true); expect(windsUp({ ...at, closing: true })).toBe(true) })
    but('最後點餐之前又按回營業，就不收了', () => { expect(windsUp({ ...at, closing: false })).toBe(false) })
    and('沒開店、大家已經在下班，都不算', () => { expect(windsUp({ ...at, open: false, last: true })).toBe(false); expect(windsUp({ ...at, leaving: true, closing: true })).toBe(false) })
  })
  scenario('一趟收幾個位子，不為了一個位子來回走，也不等太久', ({ given, then, but, and }) => {
    const now = (ready: number, toCome: number, soon = 0) => ({ ready, soon, toCome })
    given('走出去、走回來、到水槽，一個位子和半張吧台差不多久', () => {})
    then('盤子、椅子、墊紙，那張吧台有兩個位子可以收就去', () => { for (const r of ['plates', 'stools', 'papers'] as const) { expect(roundDue(r, now(2, 2), 0)).toBe(true); expect(roundDue(r, now(1, 3), 0)).toBe(false) } })
    and('筷子碟子要洗、掃地要去拿掃把，等到三個', () => { for (const r of ['sets', 'sweep'] as const) { expect(roundDue(r, now(2, 2), 0)).toBe(false); expect(roundDue(r, now(3, 1), 0)).toBe(true) } })
    but('等太久了，一個也去；最多等幾分鐘，最後一位客人走的時候，前面的都收好了', () => { for (const r of ROUNDS) { expect(roundDue(r, now(1, 3), ROUND_WAIT[r])).toBe(true); expect(ROUND_WAIT[r]).toBeLessThanOrEqual(8); expect(ROUND_LEAST[r]).toBeLessThan(4) } })
    and('後面沒有了，一個也馬上去', () => { expect(roundDue('sets', now(1, 0), 0)).toBe(true); expect(roundDue('sets', now(0, 0), 99)).toBe(false) })
    and('剩下的有人正在收，就跟在他後面去', () => { expect(roundDue('sets', now(1, 0, 3), 0)).toBe(true); expect(roundDue('sets', now(0, 0, 4), 0)).toBe(false) })
  })
  scenario('先收盤子，再收筷子碟子，再推椅子、掃地、收墊紙；一樣的事，先做手邊那張吧台的', ({ given, then, but, and }) => {
    const all = (n: number): BarNow[] => { const b = newBarNows(2); for (const c of b) for (const r of ROUNDS) c[r].ready = n; return b }
    const since = (): RoundSince[] => [{}, {}], any = () => true
    given('兩張吧台，每一樣都可以收了', (w) => { w.bar = all(4); w.since = since() })
    then('站在水槽邊、靠裡面那張的，先收那一張的盤子', (w) => { expect(nextRound(w.bar, w.since, 100, 1, any)).toEqual({ r: 'plates', c: 1 }) })
    and('那張有人在收盤子了，下一位收另一張的', (w) => { w.bar[1].plates.ready = 0; expect(nextRound(w.bar, w.since, 100, 1, any)).toEqual({ r: 'plates', c: 0 }) })
    and('盤子都有人收了，就收筷子、筷架、碟子', (w) => { w.bar[0].plates.ready = 0; expect(nextRound(w.bar, w.since, 100, 1, any)).toEqual({ r: 'sets', c: 1 }) })
    and('三廚不拿托盤，推椅子、掃地、收墊紙', (w) => {
      const can = (r: Round) => r !== 'plates' && r !== 'sets', none = (r: Round) => { for (const c of w.bar) c[r].ready = 0 }
      expect(nextRound(w.bar, w.since, 100, 1, can)).toEqual({ r: 'stools', c: 1 })
      none('stools'); expect(nextRound(w.bar, w.since, 100, 1, can)).toEqual({ r: 'sweep', c: 1 })
      none('sweep'); expect(nextRound(w.bar, w.since, 100, 0, can)).toEqual({ r: 'papers', c: 0 })
    })
    but('只有一個位子的盤子可以收、後面還有，先等一等', (w) => {
      w.bar = all(0); w.bar[0].plates = { ready: 1, soon: 0, toCome: 3 }; w.since = since()
      expect(nextRound(w.bar, w.since, 100, 1, any)).toBeNull()
      expect(nextRound(w.bar, w.since, 100 + ROUND_WAIT.plates, 1, any)).toEqual({ r: 'plates', c: 0 })
    })
    and('收掉以後重新算等多久', (w) => {
      w.bar[0].plates.ready = 0; nextRound(w.bar, w.since, 120, 1, any)
      w.bar[0].plates.ready = 1; expect(nextRound(w.bar, w.since, 121, 1, any)).toBeNull()
    })
    and('輪不到自己做的時候，等多久照樣在算', (w) => {
      w.since = since(); expect(nextRound(w.bar, w.since, 200, 1, () => false)).toBeNull()
      expect(nextRound(w.bar, w.since, 200 + ROUND_WAIT.plates, 1, any)).toEqual({ r: 'plates', c: 0 })
    })
  })
  // (the first counter's aisle is one body wide by the benches: two that came at one another there each had a place to get to past the other, and stood a quarter of an hour)
  scenario('收店只走一個方向：從裡面那道門出去，沿著靠裡面的吧台到轉角、再沿著窄的那條，從收銀台旁的門回來', ({ given, then, but, and }) => {
    given('零到三號是靠門的吧台，零號在轉角、三號在收銀台旁的門邊；四到七號是裡面那張，四號在裡面那道門邊', (w) => {
      w.counter = [0, 0, 0, 0, 1, 1, 1, 1]
      w.turns = loopTurns([3.4, 2.4, 1.4, 0.7, 0.8, 1.6, 2.4, 3.3].map((toGate, s) => ({ counter: w.counter[s], toGate })))
    })
    then('先走四五六七，再走零一二三', (w) => { expect([4, 5, 6, 7, 0, 1, 2, 3].map((s) => w.turns[s])).toEqual([0, 1, 2, 3, 4, 5, 6, 7]) })
    and('下一個位子是前面那一個；前面沒有了，才回頭收最近的', (w) => {
      expect(nextPlace(w.turns, w.counter, 1, 5, () => true)).toBe(6)
      expect(nextPlace(w.turns, w.counter, 1, 5, (s) => s === 4 || s === 7)).toBe(7)
      expect(nextPlace(w.turns, w.counter, 0, 2, (s) => s < 2)).toBe(1)
      expect(nextPlace(w.turns, w.counter, 0, 2, () => false)).toBe(-1)
    })
    and('剛走到一張吧台，從頭收起；從收銀台那頭進來的，從最後一個收起', (w) => { expect(nextPlace(w.turns, w.counter, 0, 7, () => true)).toBe(0); expect(nextPlace(w.turns, w.counter, 0, -1, () => true)).toBe(0); expect(nextPlace(w.turns, w.counter, 0, -1, () => true, true)).toBe(3) })
    but('窄的那條有別人在，只能跟在他後面，不能超過他，也不能迎著他走', (w) => {
      const at = (s: number) => w.turns[s]
      expect(oneWay(at(0), -1, [at(2)])).toBe(true); expect(oneWay(at(3), -1, [at(2)])).toBe(false)
      expect(oneWay(at(1), at(0), [at(2)])).toBe(true); expect(oneWay(at(2), at(0), [at(2)])).toBe(false)
      expect(oneWay(at(0), at(2), [at(1)])).toBe(false); expect(oneWay(at(3), at(2), [at(0)])).toBe(true)
    })
    and('靠門的最後兩個位子，從收銀台那道門進來收，不用等前面的人一路收過來；一樣不能越過人', (w) => {
      const at = (s: number) => w.turns[s]
      expect(oneWay(at(3), Infinity, [at(1)])).toBe(true); expect(oneWay(at(2), Infinity, [at(1)])).toBe(true)
      expect(oneWay(at(1), Infinity, [at(1)])).toBe(false); expect(oneWay(at(0), Infinity, [at(1)])).toBe(false)
      expect(oneWay(at(2), at(3), [at(1)])).toBe(true)
    })
    and('前面有人、他後面還有要收的，等他往前走，不繞回來再跑一趟', (w) => {
      const at = (s: number) => w.turns[s], ready = (s: number) => s === 2
      expect(furtherOn(w.turns, w.counter, 0, at(0), [at(1)], ready)).toBe(true); expect(furtherOn(w.turns, w.counter, 0, -1, [at(0)], ready)).toBe(true)
      expect(furtherOn(w.turns, w.counter, 0, at(0), [at(3)], ready)).toBe(false); expect(furtherOn(w.turns, w.counter, 0, at(0), [], ready)).toBe(false); expect(furtherOn(w.turns, w.counter, 0, at(0), [at(1)], () => false)).toBe(false)
    })
    and('沒有別人，愛怎麼走就怎麼走', (w) => { expect(oneWay(w.turns[0], w.turns[3], [])).toBe(true) })
  })
  scenario('後面那一件馬上就輪到了才站著等，不然先去做別的', ({ given, then, but, and }) => {
    given('三廚收完手邊的墊紙，隔壁位子的碟子有人正在收', (w) => {
      w.at = Array.from({ length: 4 }, () => ({ ...newPlaceNow(), swept: true })); Object.assign(w.at[2], { things: true, dish: true, paper: true, on: 'sets' })
    })
    then('等他一下，碟子一拿走就收墊紙', (w) => { expect(comesUp(w.at, 0, 4, 'papers')).toBe(true) })
    but('那個位子的碟子還沒有人去收，就不等了', (w) => { w.at[2].on = null; expect(comesUp(w.at, 0, 4, 'papers')).toBe(false) })
    and('正在收盤子的那個位子，筷架、碟子、墊紙他一起收走了，都不用等', (w) => { Object.assign(w.at[2], { left: true, clearing: true, on: 'plates' }); expect(comesUp(w.at, 0, 4, 'sets')).toBe(false); expect(comesUp(w.at, 0, 4, 'papers')).toBe(false) })
    and('掃地的也等旁邊那張正在推進去的椅子，不為了一格再去拿一次掃把', (w) => {
      Object.assign(w.at[2], { kept: false, left: false, clearing: false, swept: false, stool: true, on: 'stools' }); expect(comesUp(w.at, 0, 4, 'sweep')).toBe(true)
      w.at[2].on = null; expect(comesUp(w.at, 0, 4, 'sweep')).toBe(false)
      Object.assign(w.at[2], { stool: false, left: true, clearing: true }); expect(comesUp(w.at, 0, 4, 'sweep')).toBe(true)
      Object.assign(w.at[1], { kept: true, eating: true }); expect(comesUp(w.at, 0, 4, 'sweep')).toBe(false)
    })
  })
  scenario('三廚手邊沒事就出來幫忙，一直幫到收完', ({ then, but, and }) => {
    then('最後點餐以後，廚房的事都做完了，就出來', () => { expect(cookHelps({ winds: true, leaving: false, owed: false })).toBe(true) })
    but('還有他的菜要做、火要顧，先顧廚房', () => { expect(cookHelps({ winds: true, leaving: false, owed: true })).toBe(false) })
    and('平常營業的時候不算收店', () => { expect(cookHelps({ winds: false, leaving: false, owed: false })).toBe(false) })
    and('客人都走了，跟外場一起收完才下班', () => { expect(cookHelps({ winds: false, leaving: true, owed: false })).toBe(true) })
    and('廚房還有東西要做的時候，他只做放得下手的（椅子、掃地、墊紙）；都做完了、只剩端的，盤子、筷子碟子也收', () => {
      expect(ROUNDS.filter((r) => cookTakes(r, true))).toEqual(['stools', 'sweep', 'papers']); expect(ROUNDS.every((r) => cookTakes(r, false))).toBe(true)
    })
  })
  scenario('收店時，做好的菜先端，不在路上順手收盤子', ({ then, but, and }) => {
    then('後面還有菜在裝盤處等，送完馬上回去端', () => { expect(clearsOnTheWay(true, true)).toBe(false) })
    but('沒有菜在等，路過的空盤照樣收', () => { expect(clearsOnTheWay(true, false)).toBe(true) })
    and('平常營業照舊', () => { expect(clearsOnTheWay(false, true)).toBe(true) })
  })
  scenario('還有人沒吃到，永遠留一位外場招呼', ({ then, and, but }) => {
    then('兩位外場，一位去收，另一位留著', () => { expect(mayWindUp(true, 0, 2)).toBe(true); expect(mayWindUp(true, 1, 2)).toBe(false) })
    and('只有一位外場，有菜要端、櫃台有人等的時候先招呼', () => { expect(mayWindUp(true, 0, 1, true)).toBe(false) })
    // (item 1965: he did none of it till the last of them had eaten and paid, at five: two rounds of plates, the settings, the stools and the sweep all still to do, done at half past six)
    but('中間沒有東西可以端的空檔，就先收走了的位子，不等到最後才開始', () => { expect(mayWindUp(true, 0, 1, false)).toBe(true) })
    and('兩位外場就不用趕這個空檔，照樣留一位', () => { expect(mayWindUp(true, 1, 2, false)).toBe(false) })
    and('都上齊了，大家一起收', () => { expect(mayWindUp(false, 1, 2)).toBe(true); expect(mayWindUp(false, 0, 1)).toBe(true) })
  })
  scenario('離用餐的人兩個位子以外先掃', ({ then, and, but }) => {
    then('有人坐的位子不掃，隔壁在吃的也不掃', () => { expect(keepsSweepOff(0, false)).toBe(true); expect(keepsSweepOff(SWEEP_OFF - 1, true)).toBe(true) })
    and('隔兩個位子就可以掃', () => { expect(keepsSweepOff(SWEEP_OFF, true)).toBe(false) })
    but('隔壁吃完了在等結帳，旁邊先掃沒關係', () => { expect(keepsSweepOff(1, false)).toBe(false) })
  })
  scenario('還有餐點要出、有外帶要交，才要留人招呼', ({ given, then, but, and }) => {
    const sat = (state: 'waiting' | 'eating' | 'done', items: number, ate: number) => ({ seat: 2, state, items, ate: Array.from({ length: ate }, () => 'x') }) as never
    given('一位客人點了三樣，才上了兩樣', (w) => { w.g = [sat('eating', 3, 2)] })
    then('還有餐點要出', (w) => { expect(foodToCome(w.g, [])).toBe(true); expect(toServe(w.g, [])).toBe(true) })
    but('都上齊了在吃、吃完了在坐，就沒有要招呼的', () => { expect(toServe([sat('eating', 3, 3)], [])).toBe(false); expect(toServe([sat('done', 3, 3)], [])).toBe(false) })
    and('外帶還沒裝好，廚房還有事；裝好了，外場要交給他', () => { expect(foodToCome([], [{ ready: false }])).toBe(true); expect(foodToCome([], [{ ready: true }])).toBe(false); expect(toServe([], [{ ready: true }])).toBe(true) })
    and('交出去了、不要了，就不算', () => { for (const o of [{ ready: true, handed: true }, { gone: true }, { over: true }, { sorry: true }] as const) expect(toServe([], [o as never])).toBe(false) })
  })
  scenario('掃完接著拖地，拖得完才拖，不為了拖地留人', ({ given, then, and, but }) => {
    const bar = (kept: number[], swept: number[]) => Array.from({ length: 8 }, (_, s): PlaceNow => ({ ...newPlaceNow(), kept: kept.includes(s), eating: kept.includes(s), swept: swept.includes(s) }))
    given('打烊了，還有三位在吃，另一張吧台掃好了', (w) => { w.at = bar([0, 1, 2], [4, 5, 6, 7]) })
    then('掃的人把掃把放好，順手把拖把拿出來', (w) => { expect(toMop(w.at, [4, 4])).toBe(4); expect(mopsAfter(toMop(w.at, [4, 4]), 3, true, 40)).toBe(true) })
    and('還沒掃的、旁邊有人在吃的，不拖', () => { expect(toMop(bar([0], [1, 2, 3, 4]), [4, 4])).toBe(3) })
    but('只掃了兩格，等下一次一起', () => { expect(mopsAfter(MOP_LEAST - 1, 5, true, 5)).toBe(false) })
    and('最後幾位要走了才掃完的，今晚不拖', () => { expect(mopsAfter(8, MOP_SAT - 1, true, 45)).toBe(false) })
    and('還沒打烊就只剩一兩位，有的是時間，照拖', () => { expect(mopsAfter(6, 1, false, -1)).toBe(true) })
    and('客人早早走光、打烊沒多久就掃完的晚上，拖完再走', () => { expect(mopsAfter(8, 0, true, MOP_BY_MIN - 1)).toBe(true); expect(mopsAfter(8, 0, true, MOP_BY_MIN)).toBe(false) })
  })
  scenario('坐過的位子一次收完：盤子連筷架、碟子、墊紙，再推椅子、掃那一格；鋪好沒人坐的，先收筷子碟子再收墊紙', ({ given, when, then, and, but }) => {
    /** both counters' together */
    const bar = (w: { at: PlaceNow[] }) => {
      const [a, b] = tally(w.at, [4, 4], newBarNows(2)), sum = {} as BarNow
      for (const r of ROUNDS) sum[r] = { ready: a[r].ready + b[r].ready, soon: a[r].soon + b[r].soon, toCome: a[r].toCome + b[r].toCome }
      return sum
    }
    given('兩張吧台各四個位子，一號還在吃，零號剛走、盤子還在', (w) => {
      w.at = Array.from({ length: 8 }, () => ({ ...newPlaceNow(), things: true, dish: true, paper: true }))
      Object.assign(w.at[1], { kept: true, eating: true }); Object.assign(w.at[0], { left: true, free: true, stool: true })
    })
    then('兩張吧台各算各的', (w) => { const [a, b] = tally(w.at, [4, 4], newBarNows(2)); expect(a.sets).toEqual({ ready: 2, soon: 0, toCome: 0 }); expect(b.sets).toEqual({ ready: 4, soon: 0, toCome: 0 }) })
    and('零號先收盤子，椅子也可以推；他的筷子碟子、墊紙跟盤子一起收，不另外跑一趟', (w) => {
      expect(bar(w).plates).toEqual({ ready: 1, soon: 0, toCome: 1 }); expect(bar(w).stools).toEqual({ ready: 1, soon: 0, toCome: 1 })
      expect(bar(w).sets).toEqual({ ready: 6, soon: 0, toCome: 0 }); expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(false); expect(readyFor(w.at, 0, 0, 4, 'papers')).toBe(false)
    })
    and('隔壁還在吃，旁邊兩格先不掃，另一張吧台可以掃', (w) => { expect([0, 1, 2, 3].map((s) => readyFor(w.at, s, 0, 4, 'sweep'))).toEqual([false, false, false, true]); expect(bar(w).sweep.ready).toBe(5) })
    when('有人去收零號的盤子', (w) => { Object.assign(w.at[0], { free: false, clearing: true, on: 'plates' }) })
    then('別人不再去收盤子，也不用等著收他的筷子碟子', (w) => { expect(bar(w).plates).toEqual({ ready: 0, soon: 0, toCome: 1 }); expect(bar(w).sets).toEqual({ ready: 6, soon: 0, toCome: 0 }) })
    when('他收完了，位子上只剩光光的檯面', (w) => { Object.assign(w.at[0], { left: false, clearing: false, on: null, things: false, dish: false, paper: false }) })
    then('零號只剩椅子和掃地', (w) => { expect(ROUNDS.filter((r) => readyFor(w.at, 0, 0, 4, r))).toEqual(['stools']) })
    and('鋪好沒人坐的位子，墊紙壓在碟子下面，先收碟子；有人沿著吧台收碟子，墊紙就跟在他後面', (w) => {
      expect(readyFor(w.at, 2, 0, 4, 'papers')).toBe(false); expect(bar(w).papers).toEqual({ ready: 0, soon: 0, toCome: 6 })
      w.at[7].on = 'sets'; expect(bar(w).papers).toEqual({ ready: 0, soon: 6, toCome: 0 }); w.at[7].on = null
      Object.assign(w.at[2], { things: false, dish: false }); expect(readyFor(w.at, 2, 0, 4, 'papers')).toBe(true)
    })
    but('兩個位子共用的紙簍，隔壁還有人坐、還有盤子沒收，就留給收隔壁的那一位倒；隔壁也收完了還沒倒，才另外去', (w) => {
      Object.assign(w.at[0], { basket: true }); expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(false)
      Object.assign(w.at[1], { kept: false, eating: false, left: true, free: true }); expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(false)
      Object.assign(w.at[1], { left: false, free: false }); expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(true)
    })
  })
  scenario('一件都不少：還有沒收的不走；前一件還有人在做，後一件也要等著收', ({ given, then, and, but }) => {
    const anyone = () => true
    given('只剩一個位子的墊紙，碟子還在上面', (w) => { w.bar = newBarNows(2); w.bar[1].papers.soon = 1 })
    then('有人在收那個碟子，還沒收完，要有人留著', (w) => { expect(barLeft(w.bar, anyone)).toBe(true) })
    but('那張吧台的墊紙已經有人包下來了，其他人可以走', (w) => { expect(barLeft(w.bar, (r, c) => !(r === 'papers' && c === 1))).toBe(false); expect(barLeft(w.bar, (r, c) => !(r === 'papers' && c === 0))).toBe(true) })
    and('不會再輪到的，不讓大家一直等', (w) => { w.bar[1].papers = { ready: 0, soon: 0, toCome: 1 }; expect(barLeft(w.bar, anyone)).toBe(false) })
    and('可以收的還在，就沒收完', (w) => { w.bar[1].papers = { ready: 1, soon: 0, toCome: 0 }; expect(barLeft(w.bar, anyone)).toBe(true) })
  })
  // (the whole bar by the rules alone: two servers and the third cook, a quarter of a minute at a time, each round's places some minutes each; the customers off at theirs at `ups`: -1, nobody's been
  // there since it was laid)
  const closedUp = (ups: readonly number[], hands: number) => {
    const counterOf = [0, 0, 0, 0, 1, 1, 1, 1], per = [4, 4], turns = loopTurns(counterOf.map((counter, s) => ({ counter, toGate: counter === 0 ? 4 - s : s - 3 }))), span = (s: number) => counterOf[s] * 4
    const at = ups.map((up, s): PlaceNow => ({ ...newPlaceNow(), kept: up >= 0, eating: up >= 0, left: up >= 0, things: true, dish: true, basket: s % 2 === 0, paper: true, stool: up >= 0 }))
    const since: RoundSince[] = [{}, {}], bars = newBarNows(2), did: { r: Round; s: number; t: number }[] = [], wrong: string[] = []
    const who = Array.from({ length: hands }, () => ({ r: null as Round | null, s: -1, till: 0 })), TAKES: Record<Round, number> = { plates: 2.7, sets: 3, stools: 1.4, sweep: 1.2, papers: 1.9 }
    const ready = (r: Round, c: number, from: number) => nextPlace(turns, counterOf, c, from, (s) => at[s].on === null && readyFor(at, s, span(s), span(s) + 4, r))
    const begin = (w: (typeof who)[number], r: Round, s: number, t: number) => {
      const p = at[s]
      if (p.on !== null || p.kept || (r !== 'plates' && r !== 'stools' && p.left) || (r === 'papers' && p.dish) || (r === 'sweep' && p.stool)) wrong.push(`${r} at ${s}, ${t}`)
      w.r = r; w.s = s; w.till = t + TAKES[r]; p.on = r
      if (r === 'plates') { p.free = false; p.clearing = true }
    }
    let t = 0
    for (; t < 600; t += 0.25) {
      ups.forEach((up, s) => { if (at[s].kept && t >= up) Object.assign(at[s], { kept: false, eating: false, free: true }) })
      for (const w of who) {
        if (w.r && t < w.till) continue
        if (w.r) {
          const p = at[w.s], r = w.r
          Object.assign(p, r === 'plates' ? { left: false, clearing: false, things: false, dish: false, paper: false } : r === 'sets' ? { things: false, dish: false } : r === 'stools' ? { stool: false } : r === 'sweep' ? { swept: true } : { paper: false })
          // (the basket it shares with the next, once nobody's sat at either)
          const b = w.s - (w.s % 2)
          if ((r === 'plates' || r === 'sets') && !at[b].kept && !at[b + 1].kept) at[b].basket = false
          p.on = null; did.push({ r, s: w.s, t }); w.r = null
          const n = ready(r, counterOf[w.s], w.s)
          if (n >= 0) { begin(w, r, n, t); continue }
        }
        const free = (r: Round, c: number) => !who.some((x) => x !== w && x.r === r && (r === 'sets' || counterOf[x.s] === c)) && ready(r, c, -1) >= 0
        const next = nextRound(tally(at, per, bars), since, t, 1, free)
        if (next) begin(w, next.r, ready(next.r, next.c, -1), t)
      }
      if (at.every((p) => !p.kept) && who.every((w) => !w.r) && !barLeft(tally(at, per, bars), () => true)) break
    }
    return { at, did, wrong, t }
  }
  scenario('整條吧台收完：盤子、筷子碟子、椅子、掃地、墊紙一件都不少，先吃完的位子先收', ({ when, then, and, but }) => {
    when('六位客人一個一個走，兩個位子鋪好了沒人坐，兩位外場和三廚一起收', (w) => { w.c = closedUp([0, 5, -1, 3, 30, -1, 22, 40], 3) })
    then('每個位子都收乾淨、椅子推好、掃過，墊紙也收了', (w) => { for (const p of w.c.at as PlaceNow[]) expect(p).toMatchObject({ left: false, things: false, dish: false, basket: false, stool: false, swept: true, paper: false }) })
    and('每個位子每一件只做一次，沒有兩個人搶；坐過的三件（盤子連筷架碟子墊紙、椅子、掃地），沒人坐的也三件（筷子碟子、墊紙、掃地）', (w) => {
      const all = (w.c.did as { r: Round; s: number }[]).map((d) => `${d.r}${d.s}`); expect(new Set(all).size).toBe(all.length); expect(all.length).toBe(8 * 3)
      expect((w.c.did as { r: Round; s: number }[]).filter((d) => d.r === 'sets' || d.r === 'papers').map((d) => d.s).sort()).toEqual([2, 2, 5, 5])
    })
    and('沒有人坐著就收、沒有盤子還在就收筷子墊紙、沒有椅子還在外面就掃', (w) => { expect(w.c.wrong).toEqual([]) })
    and('最後一位起身以前，走了的位子大半都收好了', (w) => { expect((w.c.did as { t: number }[]).filter((d) => d.t <= 40).length).toBeGreaterThan(8 * 3 * 0.6) })
    but('大家一起吃到最後，也一樣收得完，人手少一點也是', () => {
      for (const hands of [1, 2, 3]) { const c = closedUp([0, 0, 0, 0, 0, 0, 0, 0], hands); expect(c.wrong).toEqual([]); expect(c.did.length).toBe(8 * 3); expect(c.t).toBeLessThan(80) }
    })
  })
  scenario('倉儲倒垃圾不等大家要走，下班前那杯飲料不拖到別人', ({ then, but, and }) => {
    then('打烊後最後一位離開吧台去付錢，就往垃圾桶走，走到那裡最後幾盤也差不多收好了', () => { expect(bagGoesOut({ closing: true, leaving: false, sat: 0 })).toBe(true) })
    but('吧台還坐著人、還沒打烊，先不去', () => { expect(bagGoesOut({ closing: true, leaving: false, sat: 1 })).toBe(false); expect(bagGoesOut({ closing: false, leaving: false, sat: 0 })).toBe(false) })
    and('走到桶子邊，等最後那幾盤剩的刮進去再拿，不留過夜', () => { expect(bagWaits({ leaving: false, scraps: 1, tissues: false })).toBe(true); expect(bagWaits({ leaving: false, scraps: 0, tissues: false })).toBe(false) })
    and('籃子裡的衛生紙也等，不在倉庫裡等到全部收好才出門', () => { expect(bagWaits({ leaving: false, scraps: 0, tissues: true })).toBe(true); expect(bagWaits({ leaving: true, scraps: 0, tissues: true })).toBe(true) })
    and('最晚跟大家下班一起，那時候不再等盤子', () => { expect(bagGoesOut({ closing: true, leaving: true, sat: 2 })).toBe(true); expect(bagWaits({ leaving: true, scraps: 2, tissues: false })).toBe(false) })
    and('提著垃圾走得跟下班的廚師一樣快，不是平常巡倉庫的慢步', () => { expect(BAG_STEP).toBeGreaterThan(CLOSE_PACE); expect(BAG_STEP).toBeLessThan(2.1) })
    and('早早收完的晚上，喝一杯再走', () => { expect(sipsBeforeHome(20, false)).toBe(true) })
    and('最後一位客人晚走的晚上，自己做完了、別人手上還有事，趁等的時候喝', () => { expect(sipsBeforeHome(SIP_BY_MIN + 60, true)).toBe(true) })
    but('大家都好了只等他一個，就不喝了', () => { expect(sipsBeforeHome(SIP_BY_MIN, false)).toBe(false); expect(sipsBeforeHome(-1, true)).toBe(false) })
  })
  scenario('收店時手腳快一點，不是用跑的', ({ then }) => {
    then('快四分之一', () => { expect(CLOSE_PACE).toBe(1.25) })
  })
})

// (item 1996, the owner's 「在營業時間尾段時，有廚師打掃時會一直忙上忙下來回瞎忙，可能是BUG」: the broom fetched, put back unused, fetched again)
feature('收店的時限過了，不再派人去拿掃把（第 1996 項）', () => {
  scenario('客人走完，走道還有幾段沒掃', ({ given, when, then, and }) => {
    given('吧台都收好了，只剩四段走道沒掃', (w) => { w.bar = newBarNows(2); w.bar[0].sweep.ready = 4; w.since = [{}, {}]; w.left = 200; w.next = (now: number) => nextRound(w.bar, w.since, now, 1, () => true, closeUpHolds(true, w.left, now)) })
    when('時限以內，廚師閒著', (w) => { w.first = w.next(w.left + 60) })
    then('派他去拿掃把', (w) => { expect(w.first).toEqual({ r: 'sweep', c: 0 }) })
    and('時限到了，他把掃把放回去以後，再怎麼問都不會又派他去拿，直接回家', (w) => { for (let t = CLOSE_UP_HOLD_MIN; t < CLOSE_UP_HOLD_MIN + 240; t++) expect(w.next(w.left + t)).toBeNull() })
  })
})
