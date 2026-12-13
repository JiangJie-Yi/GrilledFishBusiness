import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CALM, CALM_FROM, calmedSince, calmLeft, canCalm, treatOf, TREAT_GULP } from '@/game/guests/calm'

feature('安撫等太久的客人（第 348 項：互動，跟第 347 項的生氣一起）', () => {
  scenario('招呼、道歉、送小菜：各讓客人多等一段', ({ given, then, and }) => {
    given('客人的耐心是 100 秒，已經等了 80 秒', (w) => { w.now = 1000; w.limit = 100; w.since = 920 })
    then('招呼：等待的起點往後退 15 秒（他還能多等 15 秒）', (w) => { expect(calmedSince(w.since, w.now, w.limit, 'greet')).toBe(935) })
    and('道歉：退 25 秒', (w) => { expect(calmedSince(w.since, w.now, w.limit, 'sorry')).toBe(945) })
    // (item 1582: what the dish costs is the one off tonight's menu given, tests/bdd/calm-side; it was a flat NT$30 of edamame)
    and('送小菜：退 50 秒', (w) => { expect(calmedSince(w.since, w.now, w.limit, 'side')).toBe(970) })
  })

  scenario('不會退到比現在還晚（剛坐下的客人送小菜也不會變成「還沒來」）', ({ then }) => {
    then('等了 10 秒的客人送小菜，起點就是現在', () => { expect(calmedSince(990, 1000, 100, 'side')).toBe(1000) })
  })

  scenario('每一種只能用一次', ({ then, and }) => {
    then('用過招呼，剩道歉和送小菜', () => { expect(calmLeft(['greet'])).toEqual(['sorry', 'side']) })
    and('三種都用過，就沒有了', () => { expect(calmLeft(['greet', 'sorry', 'side'])).toEqual([]) })
  })

  scenario('客人開始不耐煩才出現安撫的按鈕', ({ then, and }) => {
    then(`耐心用掉不到 ${CALM_FROM * 100}%：不出現`, () => { expect(canCalm(0.2, [])).toBe(false) })
    and('用掉一半：出現', () => { expect(canCalm(0.5, [])).toBe(true) })
    and('三種都用過：不再出現', () => { expect(canCalm(0.9, ['greet', 'sorry', 'side'])).toBe(false) })
  })
})

feature('小孩的安撫改成給飲料（第 1293 項，店主 12-07：「小孩的安撫方式有給飲料這項，取代掉小菜」）', () => {
  scenario('小孩的選項是招呼、道歉、給飲料，沒有送小菜；大人照舊', ({ then, and }) => {
    then('小孩：招呼、道歉、給飲料', () => { expect(calmLeft([], true)).toEqual(['greet', 'sorry', 'drink']) })
    and('小孩沒有送小菜', () => { expect(calmLeft([], true)).not.toContain('side') })
    and('大人：招呼、道歉、送小菜，沒有給飲料', () => { expect(calmLeft([])).toEqual(['greet', 'sorry', 'side']) })
    and('小孩用過招呼，剩道歉和給飲料', () => { expect(calmLeft(['greet'], true)).toEqual(['sorry', 'drink']) })
  })

  scenario('給飲料跟送小菜一樣讓小孩多等一半；錢是那瓶飲料的成本，拿的時候才算', ({ given, then, and }) => {
    given('小孩的耐心是 100 秒，已經等了 80 秒', (w) => { w.now = 1000; w.limit = 100; w.since = 920 })
    then('給飲料：等待的起點往後退 50 秒', (w) => { expect(calmedSince(w.since, w.now, w.limit, 'drink')).toBe(970) })
    // (item 1582: no fixed price kept for any of the ways; the bottle's own, tests/bdd/calm-side)
    and('按下去的時候不先扣固定的錢（扣的是他從冰箱拿的那一瓶的成本）', () => { expect(CALM.drink).toEqual({ back: 0.5 }) })
  })

  scenario('給哪一瓶：他自己想喝的冰箱裡有就那瓶，沒有就冰箱裡有的第一種小孩飲料', ({ given, then, and }) => {
    given('冰箱裡彈珠汽水沒了，養樂多 3 瓶、可樂 2 罐', (w) => {
      w.list = ['ramune', 'yakult', 'cola'] as const
      w.have = (id: string) => ({ ramune: 0, yakult: 3, cola: 2 } as Record<string, number>)[id] ?? 0
    })
    then('想喝彈珠汽水的小孩：給養樂多', (w) => { expect(treatOf('ramune', w.list, w.have)).toBe('yakult') })
    and('想喝可樂的小孩：給可樂', (w) => { expect(treatOf('cola', w.list, w.have)).toBe('cola') })
  })

  scenario('冰箱裡一瓶小孩喝的都沒有：不能給（按鈕變灰）', ({ then }) => {
    then('挑不出來', () => { expect(treatOf('ramune', ['ramune', 'yakult'], () => 0)).toBeNull() })
  })

  scenario('小孩三種都用過才不再出現安撫的按鈕', ({ then, and }) => {
    then('用過招呼和道歉：還有給飲料', () => { expect(canCalm(0.9, ['greet', 'sorry'], true)).toBe(true) })
    and('三種都用過：不再出現', () => { expect(canCalm(0.9, ['greet', 'sorry', 'drink'], true)).toBe(false) })
  })

  scenario('答應給飲料時手上那瓶還沒喝完：先喝快一點喝完再去拿', ({ then }) => {
    then('每一口之間的間隔比平常短一半以上', () => { expect(TREAT_GULP).toBeGreaterThan(0); expect(TREAT_GULP).toBeLessThan(0.5) })
  })
})
