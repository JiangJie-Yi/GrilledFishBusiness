import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BUBBLES, SUDS_REST, SUDS_S, bubbleAt, dollopAt, sudsStep } from '@/game/service/suds'
import { SOAP_S, SPONGE_S, STAFF_PACE, TAP_OFF_S, staffStops, washPlateS } from '@/game/service/handWash'
import { BEAT_S, TAKE_OPEN, TAKE_SHUT, itemAt, loadS, takeS, takenAt, tookS } from '@/game/service/washerLoad'
import type { PlateKind } from '@/game/service/plateSize'
import { BIG_AT, DRAIN_CAP, DRYER_CAP, DRY_S, FOOD_FIRST, LOAD_AT, SINK_AT, SINK_FULL, UNLOAD_CARRY, WASHER_WAIT, fitsWasher, nextChore, sinkFirst, sinkSplit, stackSink, unload, waitsBy, type Dryer } from '@/game/service/plates'

const still = { rub: 0, tap: false, draining: false }

feature('洗碗有泡泡（第 1889 項，店主「在洗碗時應該會有泡泡，該有的流程動畫要做到」）', () => {
  scenario('沾了洗碗精搓，水面的泡泡越來越多；沒在搓就不會自己冒出來', ({ then, and, but }) => {
    then('搓一秒有一點，搓兩秒更多', () => { const a = sudsStep(0, 1, { ...still, rub: 1 }); expect(a).toBeGreaterThan(0); expect(sudsStep(a, 1, { ...still, rub: 1 })).toBeGreaterThan(a) })
    and(`搓 ${SUDS_S} 秒整面都是，不會超過`, () => { let k = 0; for (let t = 0; t < SUDS_S * 2; t += 0.1) k = sudsStep(k, 0.1, { ...still, rub: 1 }); expect(k).toBe(1) })
    but('只開水沖、沒有搓：沒有泡泡', () => { expect(sudsStep(0, 5, { ...still, tap: true })).toBe(0) })
  })
  scenario('洗完開水沖掉，放水時跟著流掉，放著也會慢慢消', ({ then, and }) => {
    then('開水沖比放著消得快', () => { expect(sudsStep(1, 1, { ...still, tap: true })).toBeLessThan(sudsStep(1, 1, still)) })
    and('拔掉塞子放水時消得最快', () => { expect(sudsStep(1, 1, { ...still, draining: true })).toBeLessThan(sudsStep(1, 1, { ...still, tap: true })) })
    and(`放著 ${SUDS_REST} 秒就沒了`, () => { expect(sudsStep(1, SUDS_REST, still)).toBe(0) })
  })
  scenario('泡沫一團一團冒出來，飄起來的小泡泡會破', ({ then, and }) => {
    then('泡泡少的時候只有前幾團', () => { expect(dollopAt(0.3, 0, 20)).toBe(1); expect(dollopAt(0.3, 19, 20)).toBe(0) })
    and('整面都是時每一團都在', () => { for (let i = 0; i < 20; i++) expect(dollopAt(1, i, 20)).toBeCloseTo(1) })
    and('小泡泡往上飄，時間到就破掉不見', () => { expect(bubbleAt(1.5).up).toBeGreaterThan(bubbleAt(0.5).up); expect(bubbleAt(1).size).toBe(1); expect(bubbleAt(BUBBLES.life).size).toBe(0) })
  })
})

feature('外場用手洗碗：一步一步，跟老闆洗的一樣，只是手腳快', () => {
  scenario('沾水、擠洗碗精、搓、沖、放上瀝水籃；洗碗機好了就先去拿', ({ then, and, but }) => {
    const has = { dirty: 3, drain: { n: 0, left: null }, washed: false }
    then('洗碗機在洗、水槽還有盤子：接著洗', () => { expect(staffStops(has)).toBe(null) })
    and('洗碗機洗好了：洗完手上這個，先去拿', () => { expect(staffStops({ ...has, washed: true })).toBe('washer') })
    and('洗完了、瀝水籃滿了：停', () => { expect(staffStops({ ...has, dirty: 0 })).toBe('done'); expect(staffStops({ ...has, drain: { n: DRAIN_CAP, left: 5 } })).toBe('basketFull') })
    but(`洗碗機洗一趟的 ${DRY_S} 秒裡，至少洗得完一個`, () => { expect((SPONGE_S * 2 + SOAP_S + washPlateS(0.6) + TAP_OFF_S) / STAFF_PACE).toBeLessThan(DRY_S) })
  })
})

feature('洗碗機真的會用（第 1889 項，店主「洗碗機我看到都忽略」）', () => {
  const idle: Dryer = { n: 0, left: null }, base = { duty: 'dish' as const, servers: 2, sinkFree: true, food: 0, fits: 0, big: 0, bowls: 0, dryer: idle, washer: 0, drain: 0 }
  scenario('圓盤和碗進洗碗機；長方盤、大方盤比籃子深，放不進去，用手洗', ({ then, and }) => {
    then('圓盤放得進去', () => { expect(fitsWasher('round')).toBe(true); expect(fitsWasher('mame')).toBe(true) })
    and('長方盤、大方盤放不進去', () => { expect(fitsWasher('long')).toBe(false); expect(fitsWasher('wide')).toBe(false) })
    and('水槽裡各有幾個，檯面上那疊（店主留給玩家洗的）不算', () => { expect(sinkSplit(['round', 'round', 'long', 'round', 'wide'], 5, 2)).toEqual({ fits: 1, big: 2 }) })
    and('疊進水槽時大的墊底，每個有多髒跟著它', () => {
      const kinds: PlateKind[] = ['round', 'round', 'long', 'round', 'wide'], dirt = [0.1, 0.2, 0.3, 0.4, 0.5]
      stackSink(kinds, dirt, 1)
      expect(kinds).toEqual(['round', 'long', 'wide', 'round', 'round'])
      expect(dirt).toEqual([0.1, 0.3, 0.5, 0.2, 0.4])
    })
  })
  scenario(`洗碗機洗得了的累積到 ${LOAD_AT} 個，管洗碗的先去開洗碗機，菜交給另一位端`, ({ then, and, but }) => {
    then(`圓盤和碗一共 ${LOAD_AT} 個：去放`, () => { expect(sinkFirst({ ...base, fits: 2, bowls: LOAD_AT - 2, food: 1 })).toBe('wash') })
    and('洗好了：去拿出來', () => { expect(sinkFirst({ ...base, dryer: { n: 6, left: 0 } })).toBe('unload') })
    and(`水槽一共堆到 ${SINK_AT} 個：有幾個放幾個，大盤留著手洗`, () => { expect(sinkFirst({ ...base, fits: 1, big: SINK_AT - 1 })).toBe('wash') })
    and('全是大盤：直接手洗', () => { expect(sinkFirst({ ...base, big: SINK_AT })).toBe('handwash') })
    but('還沒累積夠：先端菜', () => { expect(sinkFirst({ ...base, fits: LOAD_AT - 1 })).toBe(null) })
    but('還在洗、或水槽有別人在用：先端菜', () => { expect(sinkFirst({ ...base, fits: LOAD_AT, dryer: { n: 8, left: 3 } })).toBe(null); expect(sinkFirst({ ...base, fits: LOAD_AT, sinkFree: false })).toBe(null) })
    but('管外場的、一個人包辦的：照舊先端菜', () => { expect(sinkFirst({ ...base, fits: LOAD_AT, duty: 'floor' })).toBe(null); expect(sinkFirst({ ...base, fits: LOAD_AT, duty: 'all', servers: 1 })).toBe(null) })
  })
  scenario('菜在裝盤處堆起來了：先幫忙端，水槽快滿了才放下', ({ then, but }) => {
    then(`有 ${FOOD_FIRST} 盤等人端：先端菜`, () => { expect(sinkFirst({ ...base, fits: LOAD_AT, food: FOOD_FIRST })).toBe(null) })
    but(`水槽堆到 ${SINK_FULL} 個：還是去洗`, () => { expect(sinkFirst({ ...base, fits: SINK_FULL, food: FOOD_FIRST })).toBe('wash') })
  })
  scenario(`只剩大盤、閒下來了：${BIG_AT} 個就手洗，不去開洗碗機`, ({ then, but }) => {
    const chore = { duty: 'dish' as const, serve: false, dirty: 0, rack: 100, dryer: idle }
    then('手洗', () => { expect(nextChore({ ...chore, sink: BIG_AT, big: BIG_AT })).toBe('handwash') })
    but('五個都是大盤也不放進洗碗機', () => { expect(nextChore({ ...chore, sink: 5, big: 5 })).toBe('handwash') })
  })
  scenario('放一趟：拉開門、一個個沖過放進籃子、關門、按下', ({ then, and }) => {
    then('一趟的時間是開門、每一個、關門、按鈕加起來', () => { expect(loadS(8)).toBeCloseTo(BEAT_S.open + 8 * BEAT_S.item + BEAT_S.shut + BEAT_S.press) })
    and('每一個先到水龍頭下沖，才往洗碗機去', () => { const a = itemAt(0.4); expect(a.wet).toBe(true); expect(a.rinse).toBe(1); expect(a.over).toBe(0) })
    and('最後放在籃子裡，不再沖水', () => { const a = itemAt(1); expect(a.over).toBe(1); expect(a.wet).toBe(false); expect(a.arc).toBeCloseTo(0) })
  })
  scenario('洗好拿出來：開門，兩個兩個疊到托盤上，一趟拿完', ({ then, and }) => {
    then('門還沒開完，盤子都在原位', () => { for (let i = 0; i < DRYER_CAP; i++) expect(takenAt(TAKE_OPEN, i)).toBe(0) })
    and('時間到，全部都在托盤上', () => { for (let i = 0; i < DRYER_CAP; i++) expect(takenAt(takeS(DRYER_CAP), i)).toBe(1) })
    and('全部拿完，手才去扶著門推回去，推好才走開', () => { for (let i = 0; i < DRYER_CAP; i++) expect(takenAt(tookS(DRYER_CAP), i)).toBe(1); expect(takeS(DRYER_CAP) - tookS(DRYER_CAP)).toBeCloseTo(TAKE_SHUT) })
    and(`一趟拿 ${UNLOAD_CARRY} 個，洗碗機就空了`, () => { const r = unload({ n: DRYER_CAP, left: 0 }); expect(r.take).toBe(DRYER_CAP); expect(r.dryer).toEqual(idle) })
    and(`剩 ${WASHER_WAIT} 秒以內就在旁邊等，不走開`, () => { expect(waitsBy({ n: 8, left: WASHER_WAIT })).toBe(true); expect(waitsBy({ n: 8, left: WASHER_WAIT + 1 })).toBe(false); expect(waitsBy(idle)).toBe(false) })
  })
})
