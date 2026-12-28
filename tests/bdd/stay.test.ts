import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HOLD_MAX, KEPT_MOST, NEXT_WAIT, STALL_MOST, STAY_MAX, atMeal, ateAll, gaveUpOnNext, holdsOn, madeFor, mealOver, overstayed, seenState, stalls, type Stall } from '@/game/guests/stay'
import { DUE_S, newMeal, waitsDue } from '@/game/guests/meal'

// (item 207, the owner's: 「是否有客人站位置太久，需制定用餐時間」: a customer sat on two hours and more, waiting on a dish that was long in
// coming, and their stool was nobody else's)
feature('用餐時間（第 207 項）', () => {
  scenario('坐滿用餐時間就結帳離開，沒上的退錢', ({ then, and }) => {
    then(`用餐時間是 ${STAY_MAX} 分鐘`, () => { expect(STAY_MAX).toBe(100) })
    and('坐了 99 分鐘還沒到', () => { expect(overstayed(0, 99)).toBe(false) })
    and('坐了 100 分鐘就到了', () => { expect(overstayed(10, 110)).toBe(true) })
  })
})

// (item 630, the owner's 「客人很容易等太久……很容易浪費食材」: one who'd had a dish got up after 25 minutes of the shop's with nothing before
// them, though the rest of what they'd ordered was on the fire: the most refunded of all, and what came off for them eaten by the staff)
feature('吃過一道之後，等下一道（第 630 項）', () => {
  scenario('已經吃到東西的客人，下一道 40 分鐘內來都等', ({ then, and, but }) => {
    then(`等下一道最多 ${NEXT_WAIT} 分鐘`, () => { expect(NEXT_WAIT).toBe(40) })
    and('上一道吃完（開始吃後 8 分鐘）再等 39 分鐘：還在等', () => { expect(gaveUpOnNext(0, 8 + 39)).toBe(false) })
    but('等滿 40 分鐘：結帳離開，沒上的退錢', () => { expect(gaveUpOnNext(0, 8 + 40.5)).toBe(true) })
  })
})

// (items 1005 and its own, the Tester window's 874 and 877: a tokkuri set down the minute its customer was sent off; then, held for what was
// on its way, they got up the minute it came, uneaten, and one sat 35 minutes for a soup that stood 44 at the counter)
feature('東西在路上、擺上了、正在吃時，客人先吃完再走（第 1005 項）', () => {
  scenario('菜、飯湯、清酒已經擺上還沒動，或正在吃配菜：一定先吃完', ({ then, and }) => {
    then('擺上了就留下來吃', () => { expect(holdsOn({ setDown: true, eatingSide: false, coming: false, heldFor: 999 })).toBe(true) })
    and('正在吃配菜也一樣', () => { expect(holdsOn({ setDown: false, eatingSide: true, coming: false, heldFor: 999 })).toBe(true) })
  })
  scenario(`還在路上的：最多多留 ${HOLD_MAX} 分鐘`, ({ then, but, and }) => {
    then(`本來該走了 ${HOLD_MAX - 1} 分鐘，菜還在路上：再等等`, () => { expect(holdsOn({ setDown: false, eatingSide: false, coming: true, heldFor: HOLD_MAX - 1 })).toBe(true) })
    but(`過了 ${HOLD_MAX} 分鐘還沒來：照樣結帳走，座位讓出來`, () => { expect(holdsOn({ setDown: false, eatingSide: false, coming: true, heldFor: HOLD_MAX })).toBe(false) })
    and('什麼都沒在路上：照原本的時間走', () => { expect(holdsOn({ setDown: false, eatingSide: false, coming: false, heldFor: 0 })).toBe(false) })
  })
})

// (item 1454: nine of eighteen on a busy evening were up 2 to 6 minutes after the last of what they'd ordered was set down, an omurice, a tempura or
// their rice, and it stood there untouched for 10 more, under the cloth of the server who'd come to clear the place; a last fish, 8 minutes' eating, went
// on being bitten with no one at it)
feature('最後一道吃完才擦嘴起身（第 1454 項）', () => {
  scenario('最後一道是爐台的菜、飯或湯', ({ given, then, and }) => {
    given('最後一道在第 100 分鐘放下，吃到第 112 分鐘', (w) => { w.seen = (now: number) => seenState('done', ateAll({ biting: false, sideUntil: 112 }, now)) })
    then('剛放下時他還在吃，不是吃完了', (w) => { expect(w.seen(100)).toBe('eating') })
    and('第 111 分鐘也還在吃', (w) => { expect(w.seen(111)).toBe('eating') })
    and('第 112 分鐘吃完了，這時才擦嘴、起身', (w) => { expect(w.seen(112)).toBe('done') })
  })
  scenario('最後一道是火上烤的', ({ then, but }) => {
    then('魚還剩幾口：還在吃，不會先走讓魚自己變少', () => { expect(seenState('done', ateAll({ biting: true }, 100))).toBe('eating') })
    but('最後一口吃完：吃完了', () => { expect(seenState('done', ateAll({ biting: false }, 100))).toBe('done') })
  })
  scenario('其他客人照舊', ({ then, and }) => {
    then('等太久生氣走的，不會因為桌上有一碗湯就坐回去', () => { expect(seenState('angry', ateAll({ biting: false, sideUntil: 112 }, 100))).toBe('angry') })
    and('還在等、還在吃的不變', () => { expect(seenState('waiting', true)).toBe('waiting'); expect(seenState('eating', true)).toBe('eating') })
  })
})

// (item 1842: closing up, a bowl of rice came nine minutes after its customer had given up on the rest of their order, still sat there till there was room to go
// and pay: set down before them, it stood on the bar all night, the place never cleared, its paper and its setting never taken up)
feature('不吃了的客人，後到的飯和湯不再端給他（第 1842 項）', () => {
  scenario('打烊前等太久，沒上的退錢了，還坐著等付錢', ({ given, then, but }) => {
    given('他的飯還在盛', (w) => { w.state = 'done' })
    then('盛好了也不端過去，不會留一碗沒人收的飯在吧台上', (w) => { expect(atMeal(w.state)).toBe(false) })
    but('還在等、還在吃的，照樣端給他', () => { expect(atMeal('waiting')).toBe(true); expect(atMeal('eating')).toBe(true) })
  })
  scenario('等到生氣走的', ({ then }) => {
    then('也不端', () => { expect(atMeal('angry')).toBe(false) })
  })
})

// (item 2037, found on two of five whole nights: a grandfather done eating at nine, a man at his third dish at half past two, sat on their stools till the shop broke up at 06:31, their
// place gone all night and the crew on overtime; and one or two a night who waited four hours for a hand roll that had been made, and thrown away, before they'd got their shoes off)
feature('吃完就起身、點的菜一定等得到（第 2037 項）', () => {
  scenario('吃完以後被別的事留在座位上，廚房名單已經沒有他了，還是要起身', ({ then, and, but }) => {
    then('名單上寫著吃完：該起身', () => { expect(mealOver({ state: 'done' }, true)).toBe(true) })
    and('名單上已經沒有他（後面又來了十幾位）：一樣該起身', () => { expect(mealOver(undefined, true)).toBe(true) })
    but('還在等、還在吃：不起身', () => { expect(mealOver({ state: 'waiting' }, true) || mealOver({ state: 'eating' }, true)).toBe(false) })
    and('剛走進來、名單還沒有他：不算吃完', () => { expect(mealOver(undefined, false)).toBe(false) })
    and(`手上的東西最多再留他 ${KEPT_MOST} 分鐘`, () => { expect(KEPT_MOST).toBeLessThanOrEqual(20) })
  })
  scenario('面前的菜一口都沒再少：不會坐到天亮', ({ given, when, then, and }) => {
    const seen = new Map<number, Stall>()
    given('他咬了一口，剩下的放在面前', () => { expect(stalls(seen, 7, 0.4, 100, false)).toBe(false) })
    when('過了二十九分鐘，一口都沒少', () => { expect(stalls(seen, 7, 0.4, 129, false)).toBe(false) })
    then(`滿 ${STALL_MOST} 分鐘：當他吃完，換下一道或起身`, () => { expect(stalls(seen, 7, 0.4, 130, false)).toBe(true) })
    and('慢慢吃的人不受影響：每少一口就重新算', () => {
      let gone = 0.1, cut = false
      for (let t = 200; t < 400; t += 20) cut ||= stalls(seen, 8, (gone += 0.05), t, false)
      expect(cut).toBe(false)
    })
    and('離開座位講電話、上廁所的時間不算', () => {
      stalls(seen, 9, 0.5, 500, false)
      for (let t = 501; t < 560; t++) stalls(seen, 9, 0.5, t, true)
      expect(stalls(seen, 9, 0.5, 580, false)).toBe(false)
    })
  })
  scenario('手要先去做別的事（喝一口、開瓶蓋）：下一口等一下，但不會一直等', ({ given, then, and }) => {
    const m = newMeal()
    given('杯子該拿了', () => { expect(waitsDue(m, true, 1)).toBe(true) })
    then(`等了 ${DUE_S} 秒還沒拿成：先吃`, () => { for (let i = 0; i < DUE_S; i++) waitsDue(m, true, 1); expect(waitsDue(m, true, 1)).toBe(false) })
    and('那件事過了，下次再從頭算', () => { waitsDue(m, false, 1); expect(waitsDue(m, true, 1)).toBe(true) })
  })
  scenario('菜比客人先好：留在出餐口等他坐下，不丟掉', ({ then, and, but }) => {
    then('客人還在脫鞋、走進來：留著', () => { expect(madeFor('enter')).toBe('keep') })
    and('坐好了，或去拿飲料、上廁所：端過去', () => { expect([madeFor('sit'), madeFor('wcGo'), madeFor('wcBack')]).toEqual(['bring', 'bring', 'bring']) })
    but('已經要走、或走了：收掉', () => { expect([madeFor('leave'), madeFor(undefined)]).toEqual(['putBy', 'putBy']) })
  })
})
