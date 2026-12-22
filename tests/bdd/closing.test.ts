import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ASK_S, CLOSE_PACE, LET_BY_MIN, MOP_LEAST, MOP_SAT, OVER_BEAT_MS, ROUNDS, ROUND_WAIT, SEEN_OUT_MIN, SHUT_MOST, SIP_BY_MIN, STUCK_MIN, SWEEP_OFF, UNSEEN_MS, UNSEEN_OUT_MIN, UNSEEN_OUT_MS, askBow, askNext, bagGoesOut, barLeft, foodToCome, keepsSweepOff, mayWindUp, mopsAfter, newBarNow, newPlaceNow, newStuck, nextRound, nightOver, readyFor, roundDue, seenNow, sipsBeforeHome, stuckStep, tally, toMop, toServe, windsUp, type BarNow, type PlaceNow, type Round, type RoundSince, type Stuck } from '@/game/service/closing'
import { SEEN_MOST } from '@/game/guests/lastOrders'
import { CLOSE_ASK } from '@/data/talkLines'

// (item 1842, the Commander's: a busy night at x3, the day's sheet up with three customers still in the till's line, gone with it)
feature('結算表等店裡的人都走完才跳（第 1842 項）', () => {
  const now = { bare: 0, seen: true, since: 0, away: 0, awayMin: 0, late: 60 }
  scenario('畫面開著：最後一位客人出門、最後一位員工離開畫面，再停一拍', ({ given, then, but, and }) => {
    given('員工還有一位在往外走', (w) => { w.now = { ...now, since: 40, late: 100 } })
    then('走多久都等，結算表不跳', (w) => { expect(nightOver(w.now)).toBe(false) })
    but('都走完一拍以後就跳', (w) => { expect(nightOver({ ...w.now, bare: OVER_BEAT_MS + 1 })).toBe(true) })
    and('真的有人卡住，也有個最後的時間', () => { expect(nightOver({ ...now, since: SEEN_OUT_MIN })).toBe(true); expect(nightOver({ ...now, late: SHUT_MOST })).toBe(true) })
  })
  scenario('累壞的外場手腳慢一半，打烊四個小時以後還在水槽洗筷子', ({ given, then, and }) => {
    given('最後一位客人很晚才走，手上的事還沒收完', (w) => { w.now = { ...now, since: 0, late: SEEN_MOST + 40 } })
    then('結算表等他收完、走出門才跳，不會讓他憑空不見', (w) => { expect(nightOver(w.now)).toBe(false) })
    and('收完了走出門，一樣算出門的時間', (w) => { expect(nightOver({ ...w.now, since: 20 })).toBe(false); expect(nightOver({ ...w.now, bare: OVER_BEAT_MS + 1 })).toBe(true) })
  })
  scenario('視窗收起來、畫面沒有在畫的時候，照原本的時間上限', ({ given, then, and, but }) => {
    given('員工走到一半視窗收起來，店裡的人都不會動了', (w) => { w.now = { ...now, seen: false } })
    then('40 秒或 45 遊戲分以後照樣結算', (w) => { expect(nightOver({ ...w.now, away: UNSEEN_OUT_MS + 1 })).toBe(true); expect(nightOver({ ...w.now, awayMin: UNSEEN_OUT_MIN })).toBe(true) })
    but('只離開一下下，不會馬上結算', (w) => { expect(nightOver({ ...w.now, since: 44, away: 6000, awayMin: 6 })).toBe(false) })
    and('幾秒沒有畫一格，才算收起來', () => { expect(seenNow(10000, 10000 - UNSEEN_MS + 1)).toBe(true); expect(seenNow(10000, 10000 - UNSEEN_MS)).toBe(false) })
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
    and('04:00 最後點餐、04:30 打烊以後、提早打烊，客人還在就開始收', () => { expect(windsUp({ ...at, last: true })).toBe(true); expect(windsUp({ ...at, closing: true })).toBe(true) })
    but('最後點餐之前又按回營業，就不收了', () => { expect(windsUp({ ...at, closing: false })).toBe(false) })
    and('沒開店、大家已經在下班，都不算', () => { expect(windsUp({ ...at, open: false, last: true })).toBe(false); expect(windsUp({ ...at, leaving: true, closing: true })).toBe(false) })
  })
  scenario('一趟收幾個位子，不為了一個位子來回走', ({ given, then, but, and }) => {
    const now = (ready: number, toCome: number, soon = 0) => ({ ready, soon, toCome })
    given('走出去、走回來、到水槽，一個位子和八個位子差不多久', () => {})
    then('盤子有三個位子可以收就去', () => { expect(roundDue('plates', now(3, 5), 0)).toBe(true); expect(roundDue('plates', now(1, 5), 0)).toBe(false) })
    and('筷子碟子要洗、掃地要去拿掃把，等到半張吧台才去', () => {
      for (const r of ['sets', 'sweep'] as const) { expect(roundDue(r, now(3, 5), 60)).toBe(false); expect(roundDue(r, now(4, 4), 0)).toBe(true) }
    })
    but('盤子、椅子、墊紙等太久了，一個也去', () => { for (const r of ['plates', 'stools', 'papers'] as const) expect(roundDue(r, now(1, 5), ROUND_WAIT[r])).toBe(true) })
    and('後面沒有了，一個也馬上去', () => { expect(roundDue('sets', now(1, 0), 0)).toBe(true); expect(roundDue('sets', now(0, 0), 99)).toBe(false) })
    and('剩下的有人正在收，就跟在他後面去', () => { expect(roundDue('sets', now(1, 0, 3), 0)).toBe(true); expect(roundDue('sets', now(0, 0, 4), 0)).toBe(false) })
  })
  scenario('先收盤子，再收筷子碟子，再推椅子、掃地、收墊紙', ({ given, then, but, and }) => {
    const all = (n: number): BarNow => { const b = newBarNow(); for (const r of ROUNDS) b[r].ready = n; return b }
    given('每一樣都可以收了', (w) => { w.bar = all(4); w.since = {} as RoundSince })
    then('第一位先去收盤子', (w) => { expect(nextRound(w.bar, w.since, 100, () => true)).toBe('plates') })
    and('第二位去收筷子、筷架、碟子', (w) => { w.bar.plates.ready = 0; expect(nextRound(w.bar, w.since, 100, () => true)).toBe('sets') })
    and('三廚不拿托盤，推椅子、掃地、收墊紙', (w) => {
      const can = (r: Round) => r !== 'plates' && r !== 'sets'
      expect(nextRound(w.bar, w.since, 100, can)).toBe('stools')
      w.bar.stools.ready = 0; expect(nextRound(w.bar, w.since, 100, can)).toBe('sweep')
      w.bar.sweep.ready = 0; expect(nextRound(w.bar, w.since, 100, can)).toBe('papers')
    })
    but('只有一個位子的盤子可以收、後面還有，先等一等', (w) => {
      w.bar = all(0); w.bar.plates = { ready: 1, soon: 0, toCome: 3 }; w.since = {}
      expect(nextRound(w.bar, w.since, 100, () => true)).toBeNull()
      expect(nextRound(w.bar, w.since, 100 + ROUND_WAIT.plates, () => true)).toBe('plates')
    })
    and('收掉以後重新算等多久', (w) => {
      w.bar.plates.ready = 0; nextRound(w.bar, w.since, 120, () => true)
      w.bar.plates.ready = 1; expect(nextRound(w.bar, w.since, 121, () => true)).toBeNull()
    })
  })
  scenario('還有人沒吃到，永遠留一位外場招呼', ({ then, and, but }) => {
    then('兩位外場，一位去收，另一位留著', () => { expect(mayWindUp(true, 0, 2)).toBe(true); expect(mayWindUp(true, 1, 2)).toBe(false) })
    and('只有一位外場，先招呼完再收', () => { expect(mayWindUp(true, 0, 1)).toBe(false) })
    but('都上齊了，大家一起收', () => { expect(mayWindUp(false, 1, 2)).toBe(true); expect(mayWindUp(false, 0, 1)).toBe(true) })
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
    then('掃的人把掃把放好，順手把拖把拿出來', (w) => { expect(toMop(w.at, [4, 4])).toBe(4); expect(mopsAfter(toMop(w.at, [4, 4]), 3, true)).toBe(true) })
    and('還沒掃的、旁邊有人在吃的，不拖', () => { expect(toMop(bar([0], [1, 2, 3, 4]), [4, 4])).toBe(3) })
    but('只掃了兩格，等下一次一起', () => { expect(mopsAfter(MOP_LEAST - 1, 5, true)).toBe(false) })
    and('最後幾位要走了才掃完的，留到隔天開店前拖', () => { expect(mopsAfter(8, MOP_SAT - 1, true)).toBe(false) })
    and('還沒打烊就只剩一兩位，有的是時間，照拖', () => { expect(mopsAfter(6, 1, false)).toBe(true) })
  })
  scenario('一個位子照順序收：盤子、筷子碟子、椅子，才掃那一格、收墊紙', ({ given, when, then, and, but }) => {
    const bar = (w: { at: PlaceNow[] }) => tally(w.at, [4, 4], newBarNow())
    given('兩張吧台各四個位子，一號還在吃，零號剛走、盤子還在', (w) => {
      w.at = Array.from({ length: 8 }, () => ({ ...newPlaceNow(), things: true, dish: true, paper: true }))
      Object.assign(w.at[1], { kept: true, eating: true }); Object.assign(w.at[0], { left: true, free: true, stool: true })
    })
    then('零號先收盤子，椅子也可以推；筷子碟子、墊紙要等盤子收走', (w) => {
      expect(bar(w).plates).toEqual({ ready: 1, soon: 0, toCome: 1 }); expect(bar(w).stools).toEqual({ ready: 1, soon: 0, toCome: 1 })
      expect(bar(w).sets).toEqual({ ready: 6, soon: 0, toCome: 2 }); expect(readyFor(w.at, 0, 0, 4, 'papers')).toBe(false)
    })
    and('隔壁還在吃，旁邊兩格先不掃，另一張吧台可以掃', (w) => { expect([0, 1, 2, 3].map((s) => readyFor(w.at, s, 0, 4, 'sweep'))).toEqual([false, false, false, true]); expect(bar(w).sweep.ready).toBe(5) })
    when('有人去收零號的盤子', (w) => { Object.assign(w.at[0], { free: false, clearing: true, on: 'plates' }) })
    then('別人不再去收盤子；他一收完，零號的筷子碟子馬上就能收', (w) => { expect(bar(w).plates).toEqual({ ready: 0, soon: 0, toCome: 1 }); expect(bar(w).sets).toEqual({ ready: 6, soon: 1, toCome: 1 }) })
    when('盤子收走，碟子還在', (w) => { Object.assign(w.at[0], { left: false, clearing: false, on: null }) })
    then('可以收筷子碟子，墊紙還壓在碟子下面', (w) => { expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(true); expect(readyFor(w.at, 0, 0, 4, 'papers')).toBe(false) })
    and('有人沿著吧台收碟子，墊紙就跟在他後面', (w) => { expect(bar(w).papers).toEqual({ ready: 0, soon: 0, toCome: 8 }); w.at[7].on = 'sets'; expect(bar(w).papers).toEqual({ ready: 0, soon: 7, toCome: 1 }); w.at[7].on = null })
    when('碟子也收了', (w) => { Object.assign(w.at[0], { things: false, dish: false }) })
    then('可以收墊紙', (w) => { expect(readyFor(w.at, 0, 0, 4, 'papers')).toBe(true) })
    but('兩個位子共用的紙簍，隔壁還有人坐就先不倒', (w) => { Object.assign(w.at[0], { basket: true }); expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(false); w.at[1].kept = false; expect(readyFor(w.at, 0, 0, 4, 'sets')).toBe(true) })
  })
  scenario('一件都不少：還有沒收的不走；前一件還有人在做，後一件也要等著收', ({ given, then, and, but }) => {
    const anyone = () => true
    given('只剩一個位子的墊紙，碟子還在上面', (w) => { w.bar = newBarNow(); w.bar.papers.soon = 1 })
    then('有人在收那個碟子，還沒收完，要有人留著', (w) => { expect(barLeft(w.bar, anyone)).toBe(true) })
    but('墊紙已經有人包下來了，其他人可以走', (w) => { expect(barLeft(w.bar, (r) => r !== 'papers')).toBe(false) })
    and('不會再輪到的，不讓大家一直等', (w) => { w.bar.papers = { ready: 0, soon: 0, toCome: 1 }; expect(barLeft(w.bar, anyone)).toBe(false) })
    and('可以收的還在，就沒收完', (w) => { w.bar.papers = { ready: 1, soon: 0, toCome: 0 }; expect(barLeft(w.bar, anyone)).toBe(true) })
  })
  scenario('倉儲倒垃圾不等大家要走，下班前那杯飲料不拖到別人', ({ then, but, and }) => {
    then('打烊後沒有人坐著、盤子上的都刮進垃圾桶了，就拿去倒', () => { expect(bagGoesOut({ closing: true, leaving: false, sat: 0, scraps: 0 })).toBe(true) })
    but('還有人在吃、盤子還沒收完，先不倒', () => { expect(bagGoesOut({ closing: true, leaving: false, sat: 1, scraps: 0 })).toBe(false); expect(bagGoesOut({ closing: true, leaving: false, sat: 0, scraps: 1 })).toBe(false); expect(bagGoesOut({ closing: false, leaving: false, sat: 0, scraps: 0 })).toBe(false) })
    and('最晚跟大家下班一起', () => { expect(bagGoesOut({ closing: true, leaving: true, sat: 0, scraps: 2 })).toBe(true) })
    and('早早收完的晚上才喝一杯再走', () => { expect(sipsBeforeHome(20)).toBe(true); expect(sipsBeforeHome(SIP_BY_MIN)).toBe(false) })
  })
  scenario('收店時手腳快一點，不是用跑的', ({ then }) => {
    then('快四分之一', () => { expect(CLOSE_PACE).toBe(1.25) })
  })
})
