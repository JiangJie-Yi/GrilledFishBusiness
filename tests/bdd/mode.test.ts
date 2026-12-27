import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HANDS_MS, canCookByHand, fireByHand, handsBusy, holdsCameraOne, modeOf, showsFireGauge, showsProgress, showsStockFridge } from '@/game/kitchen/mode'
import { VIEW_SPOTS } from '@/data/views'

feature('閉店、研製料理與營業', () => {
  scenario('店關著、鏡頭在總覽：視角自由，也能動手烤（第 2000 項，店主「變成任何合情況皆可」）', ({ given, when, then, and }) => {
    given('店沒有開，鏡頭在總覽', (w) => { w.mode = modeOf(false, false) })
    then('是自由模式，視角是自由的', (w) => { expect(w.mode).toBe('free'); expect(holdsCameraOne(w.mode, false)).toBe(false) })
    and('可以手動烤魚與調味，也拿得到庫存的食材', (w) => { expect(canCookByHand(w.mode, 'free')).toBe(true); expect(showsStockFridge(w.mode)).toBe(true) })
    and('還沒動手：畫面上沒有進度與火候表', (w) => { expect(showsProgress(w.mode, false)).toBe(false); expect(showsFireGauge(w.mode, false, false)).toBe(false) })
    when('動手烤了', (w) => { w.hands = handsBusy({ open: false, inHand: false, cooking: 1, since: 0 }) })
    then('進度與火候表出現，可以自己加炭', (w) => { expect(showsProgress(w.mode, w.hands)).toBe(true); expect(showsFireGauge(w.mode, false, w.hands)).toBe(true); expect(fireByHand(w.mode)).toBe(true) })
  })

  scenario('沒營業時，看得到灶台的視角都能動手；二樓與後院看不到灶台，不行（第 2000 項）', ({ given, then, and, but }) => {
    given('店沒有開', (w) => { w.of = (view: string) => canCookByHand(modeOf(false, view === 'grill'), view) })
    then('火烤灶台、總覽、櫃檯、老闆自己的視角都可以', (w) => { for (const v of ['grill', 'free', 'till', 'boss']) expect(w.of(v), v).toBe(true) })
    and('其他視角也一樣，只有二樓與後院不行', (w) => {
      expect(VIEW_SPOTS.map((v) => v.id).filter((id) => !w.of(id)).sort()).toEqual(['upstairs', 'yard'])
    })
    but('營業中哪個視角都不行，免得干擾老闆和廚師出餐', () => {
      for (const v of VIEW_SPOTS) expect(canCookByHand(modeOf(true, v.id === 'grill'), v.id), v.id).toBe(false)
    })
  })

  scenario('切到火烤灶台：可以手動烤魚、調味，看得到進度與食材冷藏櫃', ({ given, when, then, and }) => {
    given('店沒有開，並且切到研製料理', (w) => { w.mode = modeOf(false, true) })
    when('看這個模式能做什麼', () => {})
    then('可以手動烤魚與調味', (w) => { expect(canCookByHand(w.mode, 'grill')).toBe(true) })
    and('還沒動手也看得到烤魚進度', (w) => { expect(showsProgress(w.mode)).toBe(true) })
    and('看得到食材冷藏櫃', (w) => { expect(showsStockFridge(w.mode)).toBe(true) })
  })

  scenario('營業中：不能手動烤魚與調味，沒有進度介面，也沒有食材冷藏櫃', ({ given, then, and }) => {
    given('店開著（就算研製還開著）', (w) => { w.mode = modeOf(true, true) })
    then('不能手動烤魚與調味', (w) => { expect(canCookByHand(w.mode, 'grill')).toBe(false) })
    and('不顯示烤魚進度', (w) => { expect(showsProgress(w.mode, true)).toBe(false) })
    and('不顯示食材冷藏櫃', (w) => { expect(showsStockFridge(w.mode)).toBe(false) })
  })

  scenario('在火烤灶台時視角固定在攝影機 1，編輯房間、營業或別的視角才自由', ({ then }) => {
    then('研製且沒在編輯：固定', () => { expect(holdsCameraOne('research', false)).toBe(true) })
    then('研製但在編輯房間：自由', () => { expect(holdsCameraOne('research', true)).toBe(false) })
    then('營業中：自由', () => { expect(holdsCameraOne('service', false)).toBe(false) })
    then('從別的視角動手烤：不搶鏡頭（第 2000 項）', () => { expect(holdsCameraOne('free', false)).toBe(false) })
  })

  scenario('有沒有人在用灶台，看手上、火上、剛碰過，不看視角（第 2000 項）', ({ given, when, then, and, but }) => {
    const none = { open: false, inHand: false, cooking: 0, since: 1e9 }
    given('店關著，什麼都沒拿、火上沒有料', (w) => { w.now = none })
    then('沒有人在用', (w) => { expect(handsBusy(w.now)).toBe(false) })
    when('手上拿著調味罐或一串料', (w) => { w.now = { ...none, inHand: true } })
    then('有人在用', (w) => { expect(handsBusy(w.now)).toBe(true) })
    and('火上還有自己烤的料，也算', () => { expect(handsBusy({ ...none, cooking: 1 })).toBe(true) })
    and('剛取下、還不到二十秒，也算：老闆不會轉身就走', () => { expect(handsBusy({ ...none, since: HANDS_MS - 1 })).toBe(true); expect(handsBusy({ ...none, since: HANDS_MS })).toBe(false) })
    but('營業中不算：那是廚師的火', () => { expect(handsBusy({ open: true, inHand: true, cooking: 3, since: 0 })).toBe(false) })
  })

  scenario('火候表：灶台視角看得到、可以點炭；營業中也看得到，只能看（第 1563 項）', ({ then, and }) => {
    then('研製時在灶台視角看得到，也提示點炭加火', () => { expect(showsFireGauge(modeOf(false, true), true)).toBe(true); expect(fireByHand(modeOf(false, true))).toBe(true) })
    and('營業中在灶台視角也看得到，但不提示點炭（員工顧火）', () => { expect(showsFireGauge(modeOf(true, false), true)).toBe(true); expect(fireByHand(modeOf(true, false))).toBe(false) })
    and('不在灶台視角、也沒在動手，就不顯示', () => { expect(showsFireGauge(modeOf(true, false), false)).toBe(false); expect(showsFireGauge(modeOf(false, false), false)).toBe(false) })
    and('營業中在別的視角一律不顯示', () => { expect(showsFireGauge(modeOf(true, false), false, true)).toBe(false) })
  })
})
