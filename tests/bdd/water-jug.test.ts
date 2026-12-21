import { expect } from 'vitest'
import {
  CUP_LITRES, JUG_CUPS, JUG_KEY, JUG_LITRES, TANK_LITRES, bottleEmpty, canPour, cupsLeft, drawCup, freshJug, jugLevel, jugText, jugWants, litresShown,
  readJug, seatBottle, surfaceAt, volumeBetween, type Jug, type Rings,
} from '@/game/service/waterJug'
import { JUG, JUG_LOW, JUG_PACK, JUG_START, jugName, jugOrder, jugRestock } from '@/game/stock/jugStock'
import { startingSupplies, supplyName } from '@/game/stock/supplies'
import { USES, freshMeter, meterAdd } from '@/game/money/utilities'
import { stockerChore } from '@/game/stock/stocker'
import { SWAP_BEATS, SWAP_OFF, SWAP_ON, SWAP_S, swapAt, swapPose } from '@/game/staff/jugSwap'
import { YEN } from '@/data/osaka'
import { freshPaperCups, pullCup, tossCup, type PaperCups } from '@/game/service/paperCups'
import { tipIn } from '@/data/tipText'
import { feature, scenario } from './bdd'

// (item 1777, the owner's 「…放入飲水機上面做結合，記得他有容升數，是會用完。」)
// (the bottle's water as turned in blender/waterbottle.py: WATER_PROFILE, its foot up to its neck's top)
const WATER: Rings = [[0.1055, 0.004], [0.1229, 0.0162], [0.1279, 0.3321], [0.1137, 0.3465], [0.097, 0.3563], [0.0467, 0.3707], [0.0203, 0.382],
  [0.0272, 0.3984], [0.0272, 0.4361]]
const pourAll = (j: Jug) => { let n = 0; for (;;) { const r = drawCup(j); if (!r.poured) return { n, j }; n++; j = r.jug } }
const chore = (jug: boolean) => stockerChore({ rolls: { m: 99, f: 99 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [], seatTaken: () => false, spares: 0, jug })

feature('桶裝水：飲水機上的水桶有容量，會用完', () => {
  scenario('一桶 20 公升，一杯 0.25 公升，可以裝 80 杯', ({ given, when, then, and }) => {
    given('新開的店：桶子滿的、飲水機裡的水槽也滿的', (w) => { w.j = freshJug() })
    when('一杯接一杯裝到出不了水', (w) => { w.r = pourAll(w.j as Jug) })
    then('桶子那 20 公升是 80 杯', () => { expect(JUG_LITRES / CUP_LITRES).toBe(80); expect(JUG_CUPS).toBe(80) })
    and('加上水槽裡原本的 4 杯，一共 84 杯', (w) => { expect((w.r as { n: number }).n).toBe(JUG_CUPS + TANK_LITRES / CUP_LITRES) })
    and('最後桶子空了、水槽也見底', (w) => { const j = (w.r as { j: Jug }).j; expect(bottleEmpty(j)).toBe(true); expect(canPour(j)).toBe(false); expect(cupsLeft(j)).toBe(0) })
  })
  scenario('裝一杯，水槽少的那杯馬上從桶子流下來補滿（咕嚕一聲）', ({ given, when, then, and }) => {
    given('桶子 13.5 公升、水槽滿的', (w) => { w.j = { bottle: 13.5, tank: TANK_LITRES } })
    when('裝一杯', (w) => { w.r = drawCup(w.j as Jug) })
    then('桶子少 0.25 公升', (w) => { expect((w.r as ReturnType<typeof drawCup>).jug.bottle).toBeCloseTo(13.25, 9) })
    and('水槽還是滿的，流下來的是 0.25 公升', (w) => { const r = w.r as ReturnType<typeof drawCup>; expect(r.jug.tank).toBeCloseTo(TANK_LITRES, 9); expect(r.fed).toBeCloseTo(CUP_LITRES, 9) })
  })
  scenario('桶子空了，水槽還能再出幾杯；水槽見底就按不出水', ({ given, when, then, and }) => {
    given('桶子空的、水槽剩半杯', (w) => { w.j = { bottle: 0, tank: CUP_LITRES / 2 } })
    when('按水龍頭', (w) => { w.r = drawCup(w.j as Jug) })
    then('沒有水出來', (w) => { expect((w.r as ReturnType<typeof drawCup>).poured).toBe(false) })
    and('什麼都沒變', (w) => { expect((w.r as ReturnType<typeof drawCup>).jug).toEqual(w.j) })
    and('桶子空的、水槽滿的時候，還能出 4 杯，桶子不再流水下來', () => {
      const r = pourAll({ bottle: 0, tank: TANK_LITRES })
      expect(r.n).toBe(4)
      expect(drawCup({ bottle: 0, tank: TANK_LITRES }).fed).toBe(0)
    })
  })
  scenario('換上新桶，水槽先從新桶補滿', ({ given, when, then, and }) => {
    given('桶子空了、水槽剩一杯', (w) => { w.j = { bottle: 0, tank: CUP_LITRES } })
    when('換上一桶滿的', (w) => { w.r = seatBottle(w.j as Jug) })
    then('水槽補滿', (w) => { expect((w.r as ReturnType<typeof seatBottle>).jug.tank).toBeCloseTo(TANK_LITRES, 9) })
    and('新桶剩 20 減掉補進水槽的 0.75 公升', (w) => { const r = w.r as ReturnType<typeof seatBottle>; expect(r.fed).toBeCloseTo(0.75, 9); expect(r.jug.bottle).toBeCloseTo(19.25, 9) })
  })
  scenario('桶子空了：有備品就換桶，沒有備品就要補貨', ({ given, then, and, but }) => {
    given('桶子還有水', () => {})
    then('不用做什麼', () => { expect(jugWants({ bottle: 0.25, tank: 1 }, 3)).toBe(null) })
    and('空了、倉庫有備品：換桶', () => { expect(jugWants({ bottle: 0, tank: 1 }, 1)).toBe('swap') })
    but('空了、沒有備品：要補貨', () => { expect(jugWants({ bottle: 0, tank: 1 }, 0)).toBe('restock') })
  })
  scenario('倉儲：桶子空了又有備品，先換桶（在換捲筒衛生紙之後、倒垃圾之前）', ({ then, and }) => {
    then('要換桶時，倉儲的下一件事是換桶', () => { expect(chore(true)).toEqual({ kind: 'jug' }) })
    and('不用換桶時，不會去換', () => { expect(chore(false)).toBe(null) })
    and('廁所沒有衛生紙更急：先換衛生紙', () => {
      expect(stockerChore({ rolls: { m: 0, f: 99 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [], seatTaken: () => false, spares: 0, rollSpares: 2, jug: true }))
        .toEqual({ kind: 'roll', who: 'm' })
    })
    and('垃圾桶滿了也等換好桶再倒', () => {
      expect(stockerChore({ rolls: { m: 99, f: 99 }, wcBusy: { m: false, f: false }, fridgeShort: [0, 0], boxes: [], seatTaken: () => false, spares: 0, bin: 'rubbish', jug: true }))
        .toEqual({ kind: 'jug' })
    })
  })
  scenario('桶裝水是庫存品：開新店有 2 桶備品，備品少於 2 桶倉儲就叫一組（2 桶），照大阪的價錢', ({ given, then, and }) => {
    given('新開的店的庫存', (w) => { w.s = startingSupplies() })
    then('有 2 桶備品', (w) => { expect((w.s as Record<string, number>)[JUG]).toBe(JUG_START); expect(JUG_START).toBe(2) })
    and('備品還有 2 桶不叫貨，剩 1 桶叫一組 2 桶', () => {
      expect(jugRestock({ [JUG]: JUG_LOW })).toEqual([])
      expect(jugRestock({ [JUG]: JUG_LOW - 1 })).toEqual([{ id: JUG, n: 2, cost: JUG_PACK.cost }])
    })
    and('一組兩桶約 3,800 日圓', () => { expect(JUG_PACK.cost).toBeCloseTo(3800 * YEN, 2); expect(jugOrder(2)).toEqual({ n: 4, cost: 2 * JUG_PACK.cost }) })
    and('名字三種語言都有', () => {
      expect(supplyName(JUG, 'zh')).toBe('桶裝水')
      expect(jugName('ja')).toBe('ウォーターボトル')
      expect(jugName('en')).toBe('Water jugs')
    })
  })
  scenario('杯水是桶裝的，不經過自來水表（只算飲水機冷熱的電）', ({ given, when, then, and }) => {
    given('這個月的水電表', (w) => { w.m = freshMeter() })
    when('客人裝了 10 杯水', (w) => { w.r = meterAdd(w.m as ReturnType<typeof freshMeter>, {}, { cup: 10 }) })
    then('自來水一公升都沒有多', (w) => { const r = w.r as ReturnType<typeof meterAdd>; expect(r.meter.m3).toBe(0); expect(r.meter.water.cup).toBeUndefined() })
    and('飲水機的電照算', (w) => { const r = w.r as ReturnType<typeof meterAdd>; expect(r.meter.power['heat:cup']).toBeCloseTo(10 * USES.cup.kwh, 9) })
    and('一杯不算自來水', () => { expect(USES.cup.litres).toBe(0) })
  })
  scenario('剩的公升數存起來，讀檔時壞掉的當成新的一桶', ({ given, when, then, and }) => {
    given('桶子 13.5 公升、水槽 0.75', (w) => { w.j = { bottle: 13.5, tank: 0.75 } })
    when('存檔再讀回來', (w) => { w.r = readJug(jugText(w.j as Jug)) })
    then('一樣', (w) => { expect(w.r).toEqual(w.j) })
    and('存的 key 是新的，不是飲料的 jgs-drinks-1', () => { expect(JUG_KEY).toBe('jgs-water-jug-1') })
    and('沒存過、壞掉、不合理的數字：當成新店的一桶', () => {
      expect(readJug(null)).toEqual(freshJug())
      expect(readJug('{bad')).toEqual(freshJug())
      expect(readJug('{"bottle":99,"tank":1}')).toEqual(freshJug())
      expect(readJug('{"bottle":"x","tank":1}')).toEqual(freshJug())
    })
    and('提示上的公升數到小數一位', () => { expect(litresShown({ bottle: 13.5, tank: 1 })).toBe('13.5'); expect(litresShown(freshJug())).toBe('20.0') })
  })
  scenario('桶子倒放，水面照體積算：越用越往瓶口那頭退', ({ given, then, and }) => {
    given('瓶裡的水的形狀（從瓶底到瓶口）', () => {})
    then('滿的到瓶底、空的只剩瓶口', () => {
      expect(surfaceAt(WATER, 1, true)).toBeCloseTo(WATER[0][1], 9)
      expect(surfaceAt(WATER, 0, true)).toBeCloseTo(WATER[WATER.length - 1][1], 9)
    })
    and('水面到瓶口那段的體積就是剩的那份', () => {
      const all = volumeBetween(WATER, WATER[0][1], WATER[WATER.length - 1][1])
      for (const k of [0.1, 0.25, 0.5, 0.675, 0.9]) {
        const at = surfaceAt(WATER, k, true)
        expect(volumeBetween(WATER, at, WATER[WATER.length - 1][1]) / all).toBeCloseTo(k, 5)
      }
    })
    and('用得越多，水面越往瓶口退（一路單調）', () => {
      let last = -Infinity
      for (let l = JUG_LITRES; l >= 0; l -= CUP_LITRES) {
        const at = surfaceAt(WATER, jugLevel({ bottle: l, tank: 1 }), true)
        expect(at).toBeGreaterThanOrEqual(last - 1e-9)
        last = at
      }
    })
    and('立起來拿的時候反過來，從瓶底算起', () => {
      const at = surfaceAt(WATER, 0.5, false)
      const all = volumeBetween(WATER, WATER[0][1], WATER[WATER.length - 1][1])
      expect(volumeBetween(WATER, WATER[0][1], at) / all).toBeCloseTo(0.5, 5)
    })
  })
  scenario('換桶的動作：先拿下空桶，新桶倒過來放上去才算換好', ({ given, then, and }) => {
    given('倉儲站在飲水機前（桶座在他前面）', (w) => { w.p = swapPose() })
    then('一開始空桶還在座上，新桶在他手上', (w) => {
      const p = swapAt(w.p as ReturnType<typeof swapPose>, 0.1, [0, 1.02, 0.45], 0.4, 0.12)
      expect(p.off).toBe(false); expect(p.on).toBe(false); expect(p.full.shown).toBe(true); expect(p.full.turn).toBe(0)
    })
    and('空桶拿起來的時候，飲水機上的那桶要藏起來（他手上那桶接手）', (w) => {
      const p = swapAt(w.p as ReturnType<typeof swapPose>, SWAP_OFF + 0.01, [0, 1.02, 0.45], 0.4, 0.12)
      expect(p.off).toBe(true); expect(p.empty.shown).toBe(true); expect(p.empty.turn).toBeCloseTo(Math.PI, 6)
    })
    and('新桶放到座上那一刻，跟座上的位置與倒放的角度一樣', (w) => {
      const p = swapAt(w.p as ReturnType<typeof swapPose>, SWAP_ON - 1e-6, [0, 1.02, 0.45], 0.4, 0.12)
      expect(p.full.at[1]).toBeCloseTo(1.02, 4); expect(p.full.at[2]).toBeCloseTo(0.45, 4); expect(p.full.turn).toBeCloseTo(Math.PI, 4)
    })
    and('之後由飲水機自己的那桶接手，他把空桶抱走', (w) => {
      const p = swapAt(w.p as ReturnType<typeof swapPose>, SWAP_S - 0.01, [0, 1.02, 0.45], 0.4, 0.12)
      expect(p.on).toBe(true); expect(p.full.shown).toBe(false); expect(p.empty.shown).toBe(true); expect(p.empty.turn).toBe(0)
    })
    and('拍子一個接一個，不重疊', () => {
      for (let i = 1; i < SWAP_BEATS.length; i++) expect(SWAP_BEATS[i][1]).toBeCloseTo(SWAP_BEATS[i - 1][2], 9)
    })
  })
  scenario('沒水了：客人抽出來的紙杯沒用到，丟進旁邊的回收桶再回座位（第 1792 項：紙杯塞不回杯管）', ({ given, when, then }) => {
    given('客人從杯管抽了一個紙杯', (w) => { w.c = pullCup(freshPaperCups()) })
    when('按了水龍頭沒有水，杯子丟進回收桶', (w) => { w.c = tossCup(w.c as PaperCups) })
    then('杯管少一個、回收桶多一個', (w) => {
      expect((w.c as PaperCups).tube).toBe(freshPaperCups().tube - 1)
      expect((w.c as PaperCups).bin).toBe(1)
    })
  })
  scenario('指著飲水機，看得到桶裝水還剩幾公升、備用幾桶（日文、英文也照樣翻）', ({ then, and }) => {
    then('剩多少與備用', () => {
      expect(tipIn('桶裝水 13.5 / 20 公升・備用 2 桶', 'ja')).toBe('ボトル 13.5 / 20 L・予備 2 本')
      expect(tipIn('桶裝水 13.5 / 20 公升・備用 2 桶', 'en')).toBe('Water bottle: 13.5 / 20 L · 2 spare')
    })
    and('桶子空了、水槽還有幾杯，點一下就能換上備用桶（倉儲有上班會自己來換）', () => {
      expect(tipIn('機內還剩 3 杯・點一下換上備用桶', 'en')).toBe('3 cups left in it · Click to put a spare bottle on')
      expect(tipIn('倉儲正在換桶', 'ja')).toBe('倉庫係がボトルを交換中')
    })
    and('沒水又沒有備用桶，提示去補貨', () => {
      expect(tipIn('沒水了・沒有備用桶：到庫存補貨', 'en')).toBe('Out of water · No spare bottles: restock them')
      expect(tipIn('沒水了・沒有備用桶：到庫存補貨', 'ja')).toBe('水切れ・予備のボトルなし：在庫から補充')
    })
    and('整張標籤翻成英文時不留中文', () => {
      // (item 1792: the cups' line the paper cups' now)
      const tip = '冷、溫、熱水，客人自己裝水喝｜桶裝水 0.0 / 20 公升・備用 0 桶｜沒水了・沒有備用桶：到庫存補貨｜紙杯在左邊牆上，喝完丟下面的回收桶'
      expect(tipIn(tip, 'en')).not.toMatch(/[\u4e00-\u9fff]/)
    })
  })
})
