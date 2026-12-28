import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CHEF_TALK, chefChips } from '@/data/chefTalk'
import { STOCKED_KINDS, cardAside, dotOf, guideLight, guideStep, type GuideMark, type GuideState } from '@/game/play/firstDay'

const fresh = (): GuideState => ({ introSeen: false, outroSeen: false, kinds: 0, cooks: 0, menu: 0, menuMin: 10, open: false, inHours: false, sold: false })

feature('第一天的引導', () => {
  scenario('新玩家照順序：歡迎、進貨、徵人、菜單、開店、第一位客人、結語', ({ given, then, and }) => {
    given('一間剛開的店，什麼都還沒做', (w) => { w.s = fresh() })
    then('先看到歡迎', (w) => { expect(guideStep(w.s as GuideState)).toBe('intro') })
    and('看過歡迎，下一步是進貨', (w) => { const s = w.s as GuideState; s.introSeen = true; expect(guideStep(s)).toBe('stock') })
    and('冰箱有足夠種類的食材，下一步是徵人', (w) => { const s = w.s as GuideState; s.kinds = STOCKED_KINDS; expect(guideStep(s)).toBe('hire') })
    and('雇了廚師，下一步是菜單', (w) => { const s = w.s as GuideState; s.cooks = 1; expect(guideStep(s)).toBe('menu') })
    and('菜單有 10 道、還沒到營業時間，就等開店', (w) => { const s = w.s as GuideState; s.menu = 10; expect(guideStep(s)).toBe('wait') })
    and('到了營業時間，按開店', (w) => { const s = w.s as GuideState; s.inHours = true; expect(guideStep(s)).toBe('open') })
    and('開店了，等第一位客人付錢', (w) => { const s = w.s as GuideState; s.open = true; expect(guideStep(s)).toBe('firstSale') })
    and('有了第一筆收入，看結語', (w) => { const s = w.s as GuideState; s.sold = true; expect(guideStep(s)).toBe('outro') })
    and('看過結語就結束', (w) => { const s = w.s as GuideState; s.outroSeen = true; expect(guideStep(s)).toBe('done') })
  })
  scenario('玩家自己先做了的步驟會被跳過', ({ given, then }) => {
    given('看過歡迎，自己先雇了人、也進了貨', (w) => { w.s = { ...fresh(), introSeen: true, kinds: 12, cooks: 2 } })
    then('直接到菜單那一步', (w) => { expect(guideStep(w.s as GuideState)).toBe('menu') })
  })
  scenario('店已經開了，就不再要求進貨或菜單', ({ given, then }) => {
    given('看過歡迎，店開著、還沒有收入', (w) => { w.s = { ...fresh(), introSeen: true, open: true } })
    then('等第一位客人', (w) => { expect(guideStep(w.s as GuideState)).toBe('firstSale') })
  })
  scenario('要點的東西發亮，其他地方壓暗：亮的是點得到的最裡面那一層', ({ given, when, then, and }) => {
    const lit = (w: Record<string, unknown>, step: Parameters<typeof guideLight>[0]) => guideLight(step, (m) => (w.on as GuideMark[]).includes(m))
    given('面板都沒開，只有畫面上方那排按鈕', (w) => { w.on = ['fridge', 'money', 'shopSwitch'] })
    then('進貨亮冰箱，找人、菜單亮錢，開店亮開店鈕', (w) => { expect([lit(w, 'stock'), lit(w, 'hire'), lit(w, 'menu'), lit(w, 'open')]).toEqual(['fridge', 'money', 'money', 'shopSwitch']) })
    when('打開冰箱', (w) => { w.on = ['fridge', 'money', 'shopSwitch', 'fillUp', 'closePanel'] })
    then('改亮「補滿」', (w) => { expect(lit(w, 'stock')).toBe('fillUp') })
    when('打開辦公室，停在人事', (w) => { w.on = ['money', 'staffTab', 'kitchenTab', 'hireAll', 'closePanel'] })
    then('找人亮「一鍵徵人」，菜單先亮「廚房」分頁', (w) => { expect([lit(w, 'hire'), lit(w, 'menu')]).toEqual(['hireAll', 'kitchenTab']) })
    when('到廚房分頁', (w) => { w.on = ['money', 'staffTab', 'kitchenTab', 'chefPage', 'closePanel'] })
    then('亮「料理研製」', (w) => { expect(lit(w, 'menu')).toBe('chefPage') })
    when('到料理研製', (w) => { (w.on as GuideMark[]).push('makeMenu') })
    then('亮「一鍵生成菜單」', (w) => { expect(lit(w, 'menu')).toBe('makeMenu') })
    when('那顆按鈕捲到看不到', (w) => { w.on = (w.on as GuideMark[]).filter((m) => m !== 'makeMenu') })
    then('退回上一層', (w) => { expect(lit(w, 'menu')).toBe('chefPage') })
    when('開店鈕被面板蓋住', (w) => { w.on = ['staffTab', 'closePanel'] })
    then('亮面板的關閉鈕', (w) => { expect(lit(w, 'open')).toBe('closePanel') })
    when('什麼都點不到（對話框蓋著）', (w) => { w.on = [] })
    then('不亮也不壓暗', (w) => { expect(lit(w, 'open')).toBe('none') })
    and('歡迎、等開店只亮卡片；看客人上門、結語不壓暗', (w) => { expect((['intro', 'wait', 'firstSale', 'outro', 'done'] as const).map((s) => lit(w, s))).toEqual(['card', 'card', 'none', 'none', 'none']) })
  })
  scenario('引導亮的「一鍵生成菜單」永遠是料理研製的第一顆', ({ given, then, and }) => {
    given('新店，五道新菜都還沒試過', (w) => { w.fresh = true })
    then('三種語言的第一顆都是生成菜單，「試做新菜」排第二', (w) => { for (const l of ['zh', 'ja', 'en'] as const) { const T = CHEF_TALK[l]; expect(chefChips(T, w.fresh as boolean).slice(0, 2)).toEqual([T.chips[0], T.newChip]) } })
    and('都試過了，就是平常那四顆', () => { expect(chefChips(CHEF_TALK.zh, false)).toEqual(CHEF_TALK.zh.chips) })
  })
  scenario('卡片不擋住亮著的東西', ({ given, then, and }) => {
    given('卡片在畫面下方中間', (w) => { w.foot = { left: 725, right: 1195, top: 770, bottom: 893 } })
    then('亮的在右上角，卡片留在下方', (w) => { expect(cardAside({ left: 1804, right: 1848, top: 20, bottom: 64 }, w.foot as never)).toBe(false) })
    and('亮的在卡片後面，卡片讓到上方', (w) => { expect(cardAside({ left: 900, right: 1040, top: 800, bottom: 830 }, w.foot as never)).toBe(true) })
    and('沒有亮的東西，卡片留在下方', (w) => { expect(cardAside(null, w.foot as never)).toBe(false) })
  })
  scenario('等開店算在開店那一格', ({ then }) => {
    then('進度點的位置一樣', () => { expect(dotOf('wait')).toBe(dotOf('open')) })
  })
})
