import { expect } from 'vitest'
import {
  BIN_DUE, BIN_MOST, CUPS_KEY, SLEEVE, TUBE_LOW, TUBE_MOST, binDue, binEmptied, binLevel, binRoom, cupsText, feedSleeve,
  freshPaperCups, pullCup, readCups, tossCup, tubeWants, type PaperCups,
} from '@/game/service/paperCups'
import { CUPS, CUPS_LOW, CUPS_START, CUP_CASE, cupName, cupOrder, cupRestock } from '@/game/stock/cupStock'
import { startingSupplies, supplyName } from '@/game/stock/supplies'
import { stockerChore } from '@/game/stock/stocker'
import { binOf, emptyBins, TAKES, toss } from '@/game/service/bins'
import {
  GROPE_S, PULL_REACH, PULL_S, PULL_TUG, STEP_S, TOSS_S, beatStart, cupFull, errandLength, gapHand, gapInto, pullSlide, pullTurn, stackDrop, waterBeat, waterBeats, type WaterRun,
} from '@/game/guests/waterErrand'
import { WATER_DRINK, WATER_DRY_GO, WATER_FILL, WATER_TURN } from '@/game/guests/waterTimes'
import {
  BAG_BEATS, BAG_IN_AT, BAG_OUT_AT, BAG_S, DROP_AT, FEED_BEATS, FEED_S, LANDED_AT, bagBendAt, beatOf, capOffAt, feedUpAt, feedingAt,
} from '@/game/staff/cupChores'
import { tipIn } from '@/data/tipText'
import { feature, scenario } from './bdd'

// (item 1792, the owner's 「飲水機細節再多一些，然後杯子要像台灣小吃那樣，從牆壁上取。」; Origin's plan: a clear tube of paper cups on the
// wall, pulled from the bottom; a bin for the used ones beside it; they run out, the stock keeper feeds in a sleeve)
const chore = (o: { jug?: boolean; cups?: boolean; cupBin?: boolean; bin?: 'rubbish' | null; roll?: boolean }) => stockerChore({
  rolls: { m: o.roll ? 0 : 99, f: 99 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [], seatTaken: () => false, spares: 0, rollSpares: 2,
  bin: o.bin ?? null, jug: o.jug, cups: o.cups, cupBin: o.cupBin })
const pullAll = (c: PaperCups) => { let n = 0; for (;;) { const next = pullCup(c); if (!next) return { n, c }; n++; c = next } }

feature('紙杯：像台灣小吃店一樣，從牆上的杯架抽', () => {
  scenario('新開的店：杯管裡一條紙杯，回收桶是空的', ({ given, then, and }) => {
    given('新店', (w) => { w.c = freshPaperCups() })
    then(`杯管裡 ${SLEEVE} 個`, (w) => { expect((w.c as PaperCups).tube).toBe(SLEEVE) })
    and('回收桶空的', (w) => { expect((w.c as PaperCups).bin).toBe(0) })
    and(`杯管最多裝 ${TUBE_MOST} 個（一條 ${SLEEVE} 個，加上剩下的 ${TUBE_LOW} 個）`, () => { expect(TUBE_MOST).toBe(SLEEVE + TUBE_LOW) })
  })

  scenario('客人從杯管最下面抽一個，抽到空為止', ({ given, when, then, and }) => {
    given('杯管裡一條', (w) => { w.c = freshPaperCups() })
    when('一個接一個抽到沒有', (w) => { w.r = pullAll(w.c as PaperCups) })
    then(`抽得到 ${SLEEVE} 個`, (w) => { expect((w.r as { n: number }).n).toBe(SLEEVE) })
    and('空了就抽不到', (w) => { expect(pullCup((w.r as { c: PaperCups }).c)).toBeNull() })
  })

  scenario(`杯管剩 ${TUBE_LOW} 個以下，倉儲從倉庫拿一條來補；倉庫沒有就要補貨`, ({ then, and }) => {
    then(`還有 ${TUBE_LOW + 1} 個：不用補`, () => { expect(tubeWants({ tube: TUBE_LOW + 1, bin: 0 }, 3)).toBeNull() })
    and(`剩 ${TUBE_LOW} 個、倉庫有：去補`, () => { expect(tubeWants({ tube: TUBE_LOW, bin: 0 }, 1)).toBe('feed') })
    and('空了、倉庫沒有：要補貨', () => { expect(tubeWants({ tube: 0, bin: 0 }, 0)).toBe('restock') })
    and(`剩 ${TUBE_LOW} 個補一條，剛好裝滿`, () => { expect(feedSleeve({ tube: TUBE_LOW, bin: 0 }).tube).toBe(TUBE_MOST) })
    and('裝不下的不會硬塞進去', () => { expect(feedSleeve({ tube: TUBE_MOST - 2, bin: 0 }).tube).toBe(TUBE_MOST) })
  })

  scenario('站著喝完丟進旁邊的回收桶；滿了就不收，客人把杯子帶回座位', ({ given, when, then, and }) => {
    given(`回收桶裡 ${BIN_MOST - 1} 個`, (w) => { w.c = { tube: 10, bin: BIN_MOST - 1 } })
    when('再丟一個', (w) => { w.c = tossCup(w.c as PaperCups) })
    then('滿了', (w) => { expect((w.c as PaperCups).bin).toBe(BIN_MOST); expect(binRoom(w.c as PaperCups)).toBe(false); expect(binLevel(w.c as PaperCups)).toBe(1) })
    and('再丟就不收（數量不變）', (w) => { expect(tossCup(w.c as PaperCups)).toEqual(w.c) })
  })

  scenario(`回收桶到 ${BIN_DUE} 個，倉儲把袋子拿回倉庫的回收區（跟水槽旁的資源回收桶一樣，打烊不另外清）`, ({ then, and }) => {
    then(`${BIN_DUE - 1} 個還不用`, () => { expect(binDue({ tube: 0, bin: BIN_DUE - 1 })).toBe(false) })
    and(`${BIN_DUE} 個就要倒`, () => { expect(binDue({ tube: 0, bin: BIN_DUE })).toBe(true) })
    and('倒完是空的，杯管不動', () => { expect(binEmptied({ tube: 7, bin: BIN_DUE })).toEqual({ tube: 7, bin: 0 }) })
  })

  scenario('倉儲先做的事：衛生紙用完、換桶裝水，再來補紙杯、倒紙杯回收桶，然後才是水槽旁的垃圾桶', ({ then, and }) => {
    then('要補紙杯：補紙杯', () => { expect(chore({ cups: true })).toEqual({ kind: 'cups' }) })
    and('紙杯回收桶滿了：去倒', () => { expect(chore({ cupBin: true })).toEqual({ kind: 'cupBin' }) })
    and('桶裝水比紙杯先', () => { expect(chore({ jug: true, cups: true })).toEqual({ kind: 'jug' }) })
    and('補紙杯比倒回收桶先', () => { expect(chore({ cups: true, cupBin: true })).toEqual({ kind: 'cups' }) })
    and('紙杯比水槽旁的垃圾桶先', () => { expect(chore({ cupBin: true, bin: 'rubbish' })).toEqual({ kind: 'cupBin' }) })
    and('廁所的衛生紙最先', () => { expect(chore({ roll: true, cups: true })).toEqual({ kind: 'roll', who: 'm' }) })
  })

  scenario('紙杯存在倉庫，一箱 40 條，少於 3 條就訂一箱', ({ then, and }) => {
    then(`新店有 ${CUPS_START} 條備用`, () => { expect(startingSupplies()[CUPS]).toBe(CUPS_START) })
    and(`一箱 ${CUP_CASE.sleeves} 條（一千個）`, () => { expect(CUP_CASE.sleeves * SLEEVE).toBe(1000); expect(cupOrder(2)).toEqual({ n: 2 * CUP_CASE.sleeves, cost: 2 * CUP_CASE.cost }) })
    and(`剩 ${CUPS_LOW} 條不訂，少於就訂一箱`, () => {
      expect(cupRestock({ [CUPS]: CUPS_LOW })).toEqual([])
      expect(cupRestock({ [CUPS]: CUPS_LOW - 1 })).toEqual([{ id: CUPS, n: CUP_CASE.sleeves, cost: CUP_CASE.cost }])
    })
    and('名字三種語言', () => {
      expect(supplyName(CUPS, 'zh')).toBe('紙杯'); expect(cupName('ja')).toBe('紙コップ'); expect(cupName('en')).toBe('Paper cups')
    })
  })

  scenario('帶回座位的紙杯跟碗盤一起收，丟進廚房的資源回收', ({ when, then }) => {
    when('收盤時丟一個紙杯', (w) => { w.b = toss(emptyBins(), 'cup') })
    then('進資源回收桶', (w) => { expect(binOf('cup')).toBe('recycle'); expect(w.b.recycle).toBeCloseTo(TAKES.cup); expect(w.b.rubbish).toBe(0) })
  })

  scenario('存檔：杯管與回收桶的數量；壞掉或不合理的當新店', ({ then, and }) => {
    then('存了讀回來一樣', () => { expect(readCups(cupsText({ tube: 17, bin: 4 }))).toEqual({ tube: 17, bin: 4 }) })
    and('沒存過、壞掉、超出範圍、不是整數：當新店', () => {
      for (const t of [null, '', '{', '{"tube":99,"bin":0}', '{"tube":3,"bin":-1}', '{"tube":2.5,"bin":0}', '{"bin":1}']) expect(readCups(t)).toEqual(freshPaperCups())
    })
    and('用自己的鍵，不碰飲料庫存', () => { expect(CUPS_KEY).toBe('jgs-paper-cups-1') })
  })
})

feature('客人去裝水的動作順序（第 1792 項）', () => {
  const run = (o: Partial<WaterRun>): WaterRun => ({ cup: true, dry: false, keep: false, ...o })
  scenario('站著喝：抽杯子、走到水龍頭、裝水、喝、走到回收桶、丟進去', ({ then, and }) => {
    then('順序', () => { expect(waterBeats(run({})).map(([b]) => b)).toEqual(['pull', 'toTaps', 'pour', 'drink', 'toBin', 'toss']) })
    and('全程的時間', () => { expect(errandLength(run({}))).toBeCloseTo(PULL_S + STEP_S + WATER_FILL + WATER_DRINK + STEP_S + TOSS_S, 9) })
    and('丟完就結束', () => { expect(waterBeat(errandLength(run({})) + 0.01, run({})).beat).toBe('done') })
  })
  scenario('帶回座位：裝好水轉身就走，不去回收桶', ({ then }) => {
    then('順序', () => { expect(waterBeats(run({ keep: true })).map(([b]) => b)).toEqual(['pull', 'toTaps', 'pour', 'turn']) })
    then('轉身的時間', () => { expect(errandLength(run({ keep: true }))).toBeCloseTo(PULL_S + STEP_S + WATER_FILL + WATER_TURN, 9) })
  })
  scenario('沒水了：抽出來的杯子沒用到，丟進回收桶再回座位', ({ then }) => {
    then('順序', () => { expect(waterBeats(run({ dry: true })).map(([b]) => b)).toEqual(['pull', 'toTaps', 'dry', 'toBin', 'toss']) })
    then('按兩下、抬頭看桶子的時間', () => { expect(beatStart(run({ dry: true }), 'toBin') - beatStart(run({ dry: true }), 'dry')).toBeCloseTo(WATER_DRY_GO, 9) })
  })
  scenario('杯管空了：伸手摸不到杯子、抬頭看、說一句，回座位', ({ then, and }) => {
    then('只有摸', () => { expect(waterBeats(run({ cup: false })).map(([b]) => b)).toEqual(['grope']) })
    and('時間', () => { expect(errandLength(run({ cup: false }))).toBe(GROPE_S) })
  })
  scenario('杯子裡看得到水：接水時升上來，站著喝的喝完就空，帶回座位的滿著走', ({ then, and }) => {
    const at = (r: WaterRun, beat: 'pull' | 'toTaps' | 'pour' | 'dry' | 'drink' | 'turn' | 'toBin' | 'toss', k: number) => {
      const b = beatStart(r, beat); expect(b).toBeGreaterThanOrEqual(0)
      return cupFull(b + k * waterBeat(b + 1e-6, r).len, r)
    }
    then('剛抽出來、走去水龍頭：空的', () => { expect(at(run({}), 'pull', 0.9)).toBe(0); expect(at(run({}), 'toTaps', 0.5)).toBe(0) })
    and('水龍頭開著，一路往上升，到接完剛好滿', () => {
      let was = -1
      for (let k = 0; k < 1; k += 0.05) { const v = at(run({}), 'pour', k); expect(v).toBeGreaterThan(was); was = v }
      expect(at(run({}), 'pour', 0.999)).toBeGreaterThan(0.99)
    })
    and('站著喝：一開始是滿的，喝完空了才走去回收桶', () => {
      expect(at(run({}), 'drink', 0)).toBe(1); expect(at(run({}), 'drink', 0.5)).toBeLessThan(0.7); expect(at(run({}), 'drink', 0.9)).toBe(0)
      expect(at(run({}), 'toBin', 0.5)).toBe(0); expect(at(run({}), 'toss', 0.1)).toBe(0)
    })
    and('帶回座位：轉身時滿的，走的時候也是', () => {
      const r = run({ keep: true })
      expect(at(r, 'turn', 0.5)).toBe(1); expect(cupFull(errandLength(r) + 0.01, r)).toBe(1)
    })
    and('水龍頭沒水、杯管沒杯子：從頭到尾都沒有水', () => {
      for (const r of [run({ dry: true }), run({ dry: true, keep: true }), run({ cup: false })]) for (let t = 0; t < 9; t += 0.1) expect(cupFull(t, r)).toBe(0)
    })
    and('不會一下跳很多', () => { for (const r of [run({}), run({ keep: true })]) for (let t = 0; t < errandLength(r); t += 1 / 60) expect(Math.abs(cupFull(t + 1 / 60, r) - cupFull(t, r))).toBeLessThan(0.05) })
  })
  scenario('知道沒水是在按水龍頭那一刻：之前的順序不受影響', ({ then }) => {
    then('裝水開始前，有水沒水是同一拍', () => {
      for (const t of [0, PULL_S / 2, PULL_S + STEP_S / 2]) expect(waterBeat(t, run({})).beat).toBe(waterBeat(t, run({ dry: true })).beat)
    })
  })
  scenario('抽杯子：手到之前不動，先卡一下（杯緣擠過管口），再一口氣抽出來', ({ then, and }) => {
    then('手還沒到：不動', () => { expect(pullSlide(PULL_REACH)).toBe(0) })
    and('剛開始拉：只出來一點點', () => { expect(pullSlide(PULL_REACH + (PULL_TUG - PULL_REACH) * 0.3)).toBeLessThan(0.1) })
    and('越拉越出來', () => { let was = -1; for (let t = 0; t <= PULL_S; t += 0.01) { const k = pullSlide(t); expect(k).toBeGreaterThanOrEqual(was - 1e-9); was = k } })
    and('抽出來了', () => { expect(pullSlide(PULL_TUG)).toBe(1) })
    and('抽出來以後才翻正', () => { expect(pullTurn(PULL_TUG)).toBe(0); expect(pullTurn(PULL_S)).toBe(1) })
  })
  scenario('杯管在飲料櫃和飲水機中間的縫裡：手先伸到縫口，再伸進去，不從飲水機的角穿過去（第 1808 項）', ({ then, and }) => {
    const us = Array.from({ length: 101 }, (_, i) => i / 100)
    then('手離開身體側邊過半以後，才開始往縫裡伸', () => { for (const u of us) if (gapInto(u) > 0) expect(gapHand(u)).toBeGreaterThan(0.5) })
    and('伸到底時手剛好在杯口上', () => { expect(gapHand(1)).toBe(1); expect(gapInto(1)).toBe(1); expect(gapHand(0)).toBe(0); expect(gapInto(0)).toBe(0) })
    and('一路往前，不停頓、不跳', () => {
      for (const u of us.slice(1)) for (const f of [gapHand, gapInto]) { expect(f(u)).toBeGreaterThanOrEqual(f(u - 0.01) - 1e-9); expect(f(u) - f(u - 0.01)).toBeLessThan(0.04) }
    })
    and('伸手的時間比拉出來長，看得到手怎麼過去', () => { expect(PULL_REACH).toBeGreaterThan(PULL_TUG - PULL_REACH) })
  })
  scenario('抽走一個，上面的一疊掉一格，彈一下停住', ({ then, and }) => {
    then('一開始在原來的高度（高一格）', () => { expect(stackDrop(0)).toBe(1) })
    and('掉下來會稍微超過一點再彈回', () => { expect(Math.min(...Array.from({ length: 40 }, (_, i) => stackDrop(i * 0.005)))).toBeLessThan(0) })
    and('超過的不到一格的三分之一', () => { expect(Math.min(...Array.from({ length: 80 }, (_, i) => stackDrop(i * 0.005)))).toBeGreaterThan(-0.34) })
    and('很快就停住', () => { expect(stackDrop(0.4)).toBe(0) })
  })
})

feature('指著紙杯架、回收桶，看得到還有幾個（日文、英文也照樣翻）（第 1792 項）', () => {
  const tubeTip = '杯管裡 3 / 30 個・備用 0 條｜快用完了・沒有備用紙杯：到庫存補貨｜客人從下面抽一個，喝完丟下面的回收桶'
  const binTip = '紙杯 30 / 30 個｜滿了：客人會把杯子帶回座位｜點一下把袋子拿去倉庫回收｜只喝過水的紙杯，資源回收'
  scenario('紙杯架：杯管裡幾個、備用幾條', ({ then, and }) => {
    then('日文', () => { expect(tipIn('杯管裡 3 / 30 個・備用 2 條', 'ja')).toBe('ホルダーに 3 / 30 個・予備 2 本') })
    and('英文', () => { expect(tipIn('杯管裡 3 / 30 個・備用 2 條', 'en')).toBe('3 / 30 cups in the tube · 2 spare sleeves') })
    and('整張標籤翻成英文、日文時不留中文', () => {
      expect(tipIn(tubeTip, 'en')).not.toMatch(/[\u4e00-\u9fff]/)
      expect(tipIn('紙杯架', 'en')).toBe('Paper cup dispenser')
    })
  })
  scenario('回收桶：裡面幾個、滿了怎麼辦', ({ then, and }) => {
    then('英文', () => { expect(tipIn(binTip, 'en')).not.toMatch(/[\u4e00-\u9fff]/) })
    and('日文翻得出來', () => { expect(tipIn('紙杯 30 / 30 個', 'ja')).toBe('紙コップ 30 / 30 個') })
    and('名稱', () => { expect(tipIn('紙杯回收桶', 'ja')).toBe('紙コップ回収箱') })
  })
})

feature('倉儲補紙杯、收紙杯回收桶的動作順序（第 1792 項）', () => {
  const steps = (b: number, a: number) => Array.from({ length: Math.round((a - b) / 0.01) + 1 }, (_, i) => b + i * 0.01)
  scenario('補紙杯：蓋子先打開，整條放進去，放好才蓋回去', ({ then, and }) => {
    then('開始跟結束時，蓋子都蓋著', () => { expect(capOffAt(0)).toBe(0); expect(capOffAt(FEED_S)).toBe(0) })
    and('紙杯往下滑的整段時間，蓋子都是打開的', () => { for (const t of steps(DROP_AT, LANDED_AT - 0.01)) expect(capOffAt(t)).toBe(1) })
    and('放手以前還在手上，落到底以後就是杯管裡的一疊', () => {
      expect(feedingAt(DROP_AT - 0.01)).toBe(-1)
      expect(feedingAt(DROP_AT)).toBe(0)
      expect(feedingAt(LANDED_AT)).toBe(-1)
    })
    and('一路往下，不會倒退', () => { let was = -1; for (const t of steps(DROP_AT, LANDED_AT - 0.01)) { const f = feedingAt(t); expect(f).toBeGreaterThanOrEqual(was); was = f } })
    and('杯管在回收桶上方，蓋子打開的整段時間他都墊著腳，做完腳跟放下', () => {
      expect(feedUpAt(0)).toBe(0); expect(feedUpAt(FEED_S)).toBe(0)
      for (const t of steps(0, FEED_S - 0.01)) if (capOffAt(t) > 0) expect(feedUpAt(t)).toBe(1)
      for (const t of steps(0, FEED_S - 0.01)) expect(Math.abs(feedUpAt(t + 0.01) - feedUpAt(t))).toBeLessThan(0.1)
    })
    and('蓋子開、蓋都是連續的，不會一下跳開', () => { for (const t of steps(0, FEED_S - 0.01)) expect(Math.abs(capOffAt(t + 0.01) - capOffAt(t))).toBeLessThan(0.1) })
    and('整套動作的時間是每一拍加起來', () => { expect(FEED_S).toBeCloseTo(FEED_BEATS.reduce((n, [, l]) => n + l, 0), 9) })
  })
  scenario('收回收桶：先彎腰把袋口收起來，提出來，再套新袋子，最後站直', ({ then, and }) => {
    then('順序', () => { expect(BAG_BEATS.map(([b]) => b)).toEqual(['bend', 'gather', 'lift', 'fresh', 'up']) })
    and('袋子提出來以後才套新的', () => { expect(BAG_OUT_AT).toBeLessThan(BAG_IN_AT) })
    and('開始跟結束都站直', () => { expect(bagBendAt(0)).toBe(0); expect(bagBendAt(BAG_S)).toBe(0) })
    and('收袋口的時候彎到底', () => { expect(bagBendAt(BAG_OUT_AT - 0.01)).toBe(1) })
    and('彎腰起身是連續的', () => { for (const t of steps(0, BAG_S - 0.01)) expect(Math.abs(bagBendAt(t + 0.01) - bagBendAt(t))).toBeLessThan(0.1) })
    and('做完了就是 done', () => { expect(beatOf(BAG_BEATS, BAG_S).beat).toBe('done') })
  })
})
