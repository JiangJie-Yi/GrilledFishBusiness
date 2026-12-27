import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CRUMBS, DRY, HAND_RUN, HUSH_S, LAST_K, PICK_K, RICE_BITES, SOUP_SIPS, SUP_DRY, TEETH_K, beginPiece, between, byHand, cutsOf, drank, drinkFits, endPiece, hushed, inTips, mealPhase, mouthfuls, mouthfulS, newMeal,
  nextOf, pieceDone, pieceEaten, riceSeen, secondBite, serve, sideBites, sideSeen, sidesLeft, stepMeal, stopsAt, supped, toEat, SMALL_S, type Act, type Meal, type Table } from '@/game/guests/meal'
import { AT_MOUTH, bitesIn } from '@/game/guests/chew'

// (item 1947, the owner's 「人物在吃東西的時候，明明是在喝飲品，但食物卻在減少; 被咬的感覺可以更真實、自然。」)
const eating: Table = { ready: true, wait: false, hurry: false }
/** hands at something else: a glass or a bowl up, the chopsticks back on their rest */
const busy: Table = { ready: false, wait: true, hurry: false }
const DT = 1 / 60
const run = (m: Meal, secs: number, t: Table = eating) => { for (let s = 0; s < secs; s += DT) stepMeal(m, DT, t) }
/** to the end of the mouthful they're at (or the next one, between two) */
const mouthful = (m: Meal, t: Table = eating) => { if (!m.of) stepMeal(m, DT, t); while (m.of) stepMeal(m, DT, t) }
const till = (m: Meal, k: number) => { while (m.k < k) stepMeal(m, DT, eating) }
const tips = (n: number, done: number, k: number, held = false) => inTips(n, done, k, held, { from: 0, to: 0, gone: 0 })
const tipsAt = (m: Meal) => inTips(m.chunks, m.done, m.k, m.held, { from: 0, to: 0, gone: 0 }, m.cuts)
/** the mouthfuls they have, one after another, till there's nothing left */
const order = (m: Meal) => {
  const out: Act[] = []
  for (let i = 0; i < 20000; i++) {
    const was = m.of
    stepMeal(m, DT, eating)
    if (m.of && !was) out.push(m.of)
    if (m.piece && pieceDone(m)) m.piece = ''
  }
  return out
}

feature('客人吃東西：手上在吃哪一樣，少的就是哪一樣（第 1947 項）', () => {
  scenario('喝飲料、端湯的時候，盤上的烤物、碗裡的飯一點都不少', ({ given, when, then, and }) => {
    const m = newMeal(), was = { eat: 0, rice: 0 }
    given('一位客人面前有一串雞肉、一碗飯，已經吃了幾口', () => {
      beginPiece(m, 'a', 4, 0)
      m.rice = 1
      for (let i = 0; i < 3; i++) mouthful(m)
      expect(pieceEaten(m)).toBeGreaterThan(0)
      expect(m.rice).toBeLessThan(1)
    })
    when('放下筷子喝一口飲料，再捧起湯碗，前後二十秒', () => { was.eat = pieceEaten(m); was.rice = m.rice; run(m, 20, busy) })
    then('烤物還是剛才那麼多，飯也是', () => {
      expect(pieceEaten(m)).toBe(was.eat)
      expect(m.rice).toBe(was.rice)
    })
    and('喝了一口湯，少的只有湯', () => {
      m.soup = 1
      supped(m)
      expect(m.soup).toBeCloseTo(1 - 1 / SOUP_SIPS, 3)
      expect(pieceEaten(m)).toBe(was.eat)
      expect(m.rice).toBe(was.rice)
    })
  })

  scenario('東西放著不動不會自己變少；兩大口湯見底', ({ given, when, then, and }) => {
    const m = newMeal()
    given('白飯和湯端上來，客人的手一直在忙別的', () => { m.rice = 1; m.soup = 1 })
    when('過了一分鐘', () => run(m, 60, busy))
    then('兩樣都還是滿的', () => { expect(m.rice).toBe(1); expect(m.soup).toBe(1) })
    and('湯喝兩口就見底，飯還在', () => { for (let i = 0; i < SOUP_SIPS; i++) supped(m); expect(m.soup).toBe(0); expect(m.rice).toBe(1); expect(sidesLeft(m)).toBe(true) })
  })

  scenario('一口：筷子合上的那一刻離開盤子，牙齒合上的那一刻才少掉', ({ given, when, then, and }) => {
    const m = newMeal()
    given('一碗飯，正要夾第一口', () => { m.rice = 1; stepMeal(m, DT, eating); expect(m.of).toBe('rice') })
    when('筷子伸到飯上、還沒夾', () => till(m, PICK_K - 0.03))
    then('碗裡看起來是滿的', () => expect(riceSeen(m)).toBe(1))
    when('夾起來了', () => till(m, PICK_K))
    then('碗裡少了夾走的那一口，但還沒吃下去', () => { expect(riceSeen(m)).toBeCloseTo(1 - 1 / RICE_BITES, 5); expect(m.rice).toBe(1) })
    when('牙齒合上', () => till(m, TEETH_K))
    then('這一口才算吃掉', () => expect(m.rice).toBeCloseTo(1 - 1 / RICE_BITES, 5))
    and('同一個時刻，嘴巴也算到一口（咀嚼的聲音和下巴跟著它）', () => { expect(TEETH_K + 0.38).toBeCloseTo(AT_MOUTH, 5); expect(bitesIn(mealPhase(m))).toBe(1) })
  })

  scenario('夾起來還沒到嘴邊就有事走開：放回盤子上，不算吃掉', ({ given, when, then }) => {
    const m = newMeal()
    given('夾起一塊，正往嘴邊送', () => { beginPiece(m, 'a', 4, 0); stepMeal(m, DT, eating); till(m, 0.4); expect(tips(4, m.done, m.k, m.held).to).toBe(1) })
    when('突然離開座位', () => stepMeal(m, DT, busy))
    then('那一塊還在盤子上', () => { expect(m.of).toBe(null); expect(m.done).toBe(0); expect(pieceEaten(m)).toBe(0); expect(tips(4, m.done, m.k, m.held)).toEqual({ from: 0, to: 0, gone: 0 }) })
  })

  scenario('每一份照它有幾塊分成四、五口，最後一口剛好吃完', ({ then, and }) => {
    then('口數四到五口，一口比一口多，最後等於全部', () => {
      for (let n = 1; n <= 12; n++) {
        const p = mouthfuls(n)
        for (let i = 1; i < p.length; i++) expect(p[i]).toBeGreaterThan(p[i - 1])
        expect(p[p.length - 1]).toBe(n)
        if (n <= 8) { expect(p.length).toBeGreaterThanOrEqual(4); expect(p.length).toBeLessThanOrEqual(5) }
      }
    })
    and('一口最多兩塊；一份光是吃大約七秒，中間夾飯、喝一口、說句話，跟以前差不多', () => {
      for (let n = 2; n <= 12; n++) mouthfuls(n).forEach((x, i, p) => expect(x - (p[i - 1] ?? 0)).toBeLessThanOrEqual(2))
      for (let n = 1; n <= 8; n++) { const c = mouthfuls(n).length; expect(c * mouthfulS(c)).toBeGreaterThan(6.5); expect(c * mouthfulS(c)).toBeLessThan(8) }
      expect(RICE_BITES * SMALL_S).toBeLessThan(12)
    })
    and('整塊的照大小：飯糰四口、魚排五口、整尾魚六口（用筷子一片一片剝），整尾魚也不超過九秒', () => {
      expect(mouthfuls(1, cutsOf('Onigiri')).length).toBe(4)
      expect(mouthfuls(1, cutsOf('Salmon')).length).toBe(5)
      const p = mouthfuls(1, cutsOf('Saury'))
      expect(p.length).toBe(6)
      expect(p[5]).toBe(1)
      expect(p.length * mouthfulS(p.length)).toBeLessThan(9)
      const m = newMeal()
      beginPiece(m, 'a', 1, 0.5, false, 6)
      expect(m.done).toBe(3)
      expect(tipsAt(m)).toEqual({ from: 0, to: 0, gone: 0.5 })
    })
  })

  scenario('牙齒合上幾次，就嚼幾口：一整塊咬兩次，飯一次；放回盤子的不算', ({ given, when, then, and }) => {
    const m = newMeal()
    given('一份四塊的雞肉，旁邊有飯', () => { beginPiece(m, 'a', 4, 0); m.rice = 1 })
    when('吃了兩塊雞肉、一口飯', () => { for (let i = 0; i < 3; i++) mouthful(m) })
    then('牙齒合上五次', () => expect(m.bit).toBe(5))
    and('夾起來又放回去，沒有多一次', () => { stepMeal(m, DT, eating); till(m, 0.4); stepMeal(m, DT, busy); expect(m.bit).toBe(5) })
  })

  scenario('上菜、收碗、續碗：桌上有什麼就吃什麼，續的那碗是滿的', ({ given, when, then, and }) => {
    const m = newMeal()
    given('白飯、湯和玉子燒放到位子上', () => { serve(m, 100, 120, ['Tamagoyaki']); expect([m.rice, m.soup, m.sides[0]]).toEqual([1, 1, 1]) })
    when('吃了幾口，桌上沒有變', () => { for (let i = 0; i < 3; i++) mouthful(m); serve(m, 100, 120, ['Tamagoyaki']) })
    then('吃掉的不會又滿起來', () => { expect(m.rice).toBeLessThan(1); expect(m.sides[0]).toBeLessThan(1); expect(m.soup).toBe(1) })
    when('服務生把飯碗收去續，又多上一盤醃漬物', () => serve(m, undefined, 120, ['Tamagoyaki', 'Tsukemono']))
    then('飯先沒了，新的那盤是滿的，原來的還是剩那麼多', () => { expect(m.rice).toBe(0); expect(m.sides[1]).toBe(1); expect(m.sides[0]).toBeLessThan(1) })
    and('續好端回來，是滿滿一碗', () => { serve(m, 900, 120, ['Tamagoyaki', 'Tsukemono']); expect(m.rice).toBe(1) })
  })

  scenario('大塊的分兩口：咬掉一半，剩下的半塊夾在筷子上，先吃完才做別的', ({ given, when, then, and }) => {
    const m = newMeal()
    given('一份三塊的扇貝，旁邊有飯', () => { beginPiece(m, 'a', 3, 0); m.rice = 1 })
    when('第一口咬下去', () => mouthful(m))
    then('筷子上還有半塊，看得到咬過的那一面', () => { expect(m.held).toBe(true); expect(tips(3, m.done, 0, m.held)).toEqual({ from: 0, to: 1, gone: 0.5 }) })
    and('這時候不喝飲料，也不去夾飯', () => { expect(between(m)).toBe(false); expect(drinkFits(m)).toBe(false); m.row = 9; expect(nextOf(m)).toBe('grill') })
    when('有別的事等著，還是先把半塊吃完', () => { mouthful(m, { ready: true, wait: true, hurry: false }) })
    then('手空下來了', () => { expect(m.held).toBe(false); expect(between(m)).toBe(true); expect(tips(3, m.done, 0, m.held)).toEqual({ from: 1, to: 1, gone: 1 }) })
  })

  scenario('半塊還夾著就離開座位：放回盤子上，回來再從盤子上夾起來', ({ given, when, then }) => {
    const m = newMeal()
    given('咬了一半的扇貝夾在筷子上', () => { beginPiece(m, 'a', 3, 0); mouthful(m); expect(m.held).toBe(true) })
    when('離開座位又回來', () => { stepMeal(m, DT, busy); stepMeal(m, DT, eating) })
    then('半塊在盤子上，還沒夾之前不在筷子上，也沒有多少掉', () => { expect(tips(3, m.done, m.k, m.held)).toEqual({ from: 0, to: 0, gone: 0.5 }); till(m, PICK_K); expect(tips(3, m.done, m.k, m.held)).toEqual({ from: 0, to: 1, gone: 0.5 }) })
  })

  scenario('一整塊送進嘴裡：牙齒先咬掉一半，嚼一下，再吃掉剩下的', ({ then, and }) => {
    then('合上牙齒前是整塊，合上時剩一半，再來沒有了', () => {
      expect(tips(4, 1, TEETH_K - 0.01)).toEqual({ from: 1, to: 2, gone: 1 })
      expect(tips(4, 1, TEETH_K)).toEqual({ from: 1, to: 2, gone: 1.5 })
      expect(tips(4, 1, LAST_K)).toEqual({ from: 1, to: 2, gone: 2 })
    })
    and('兩塊一起夾的（雞肉和蔥），一塊一塊吃掉', () => {
      expect(tips(7, 0, PICK_K)).toEqual({ from: 0, to: 2, gone: 0 })
      expect(tips(7, 0, TEETH_K)).toEqual({ from: 0, to: 2, gone: 1 })
      expect(tips(7, 0, LAST_K)).toEqual({ from: 0, to: 2, gone: 2 })
    })
    and('只剩半塊的，一口就沒了，不必再咬第二下', () => {
      const m = newMeal()
      beginPiece(m, 'a', 3, 0)
      stepMeal(m, DT, eating)
      expect(secondBite(m)).toBe(false)
      expect(tips(3, 1, TEETH_K, true)).toEqual({ from: 0, to: 1, gone: 1 })
      m.done = 2
      expect(secondBite(m)).toBe(true)
    })
  })

  scenario('飯糰用手拿著吃，咬了幾口都拿在手上，吃完才放開', ({ given, when, then, and }) => {
    const m = newMeal()
    given('一顆飯糰', () => { beginPiece(m, 'a', 1, 0, true); mouthful(m) })
    then('咬了一口，剩四分之三還在手上；筷子一直放著', () => { expect(m.held).toBe(true); expect(byHand(m)).toBe(true); expect(tips(1, m.done, 0, m.held)).toEqual({ from: 0, to: 1, gone: 0.25 }) })
    when('再吃三口', () => { for (let i = 0; i < 3; i++) mouthful(m) })
    then('吃完了，手空了', () => { expect(pieceDone(m)).toBe(true); expect(m.held).toBe(false) })
    and('不會再伸手去拿沒有的東西', () => { expect(nextOf(m)).toBe(null); expect(byHand(m)).toBe(false) })
  })

  scenario('烤物、飯、小菜輪著吃（三角食べ）', ({ given, when, then, and }) => {
    const m = newMeal()
    let seq: Act[] = []
    given('一份四塊的烤物、一碗飯、一份玉子燒', () => { beginPiece(m, 'a', 4, 0); m.rice = 1; m.ids = ['Tamagoyaki']; m.sides = [1] })
    when('一口一口吃完', () => { seq = order(m) })
    then('先吃烤物，每兩口換一口飯或小菜', () => {
      expect(seq.slice(0, 6)).toEqual(['grill', 'grill', 'rice', 'grill', 'grill', 'side'])
    })
    and('最後每一樣都吃完，口數剛好', () => {
      expect(seq.filter((x) => x === 'grill').length).toBe(4)
      expect(seq.filter((x) => x === 'rice').length).toBe(RICE_BITES)
      expect(seq.filter((x) => x === 'side').length).toBe(sideBites('Tamagoyaki'))
      expect(sidesLeft(m)).toBe(false)
    })
  })

  scenario('吃了幾口才喝一口；面前沒東西吃，或筷子已經放下，想喝就喝', ({ given, when, then, but, and }) => {
    const m = newMeal()
    given('正在吃一份八塊的烤物，旁邊有飯', () => { beginPiece(m, 'a', 8, 0); m.rice = 1 })
    when('剛吃第一口', () => mouthful(m))
    then('還不急著喝：菜在面前就先吃，不會一口接一口喝，放著菜涼掉', () => expect(drinkFits(m)).toBe(false))
    and('配湯不用等那麼久，吃兩口就能喝一口', () => { mouthful(m); expect(m.dry).toBe(SUP_DRY); expect(drinkFits(m, SUP_DRY)).toBe(true); expect(drinkFits(m)).toBe(false) })
    when('吃了六口', () => { while (m.dry < DRY) mouthful(m) })
    then('可以喝一口了；喝完又要再吃幾口', () => { expect(drinkFits(m)).toBe(true); drank(m); expect(drinkFits(m)).toBe(false) })
    and('在等下一道菜的時候，隨時能喝', () => expect(drinkFits(newMeal())).toBe(true))
  })

  scenario('有別的事要做（喝飲料、去拿飲料）：吃完手上這一口就停，不再夾下一口', ({ given, when, then }) => {
    const m = newMeal()
    given('一口吃到一半', () => { beginPiece(m, 'a', 4, 0); run(m, 0.6); expect(m.of).toBe('grill') })
    when('輪到喝飲料', () => run(m, 4, { ready: true, wait: true, hurry: false }))
    then('這一口吃完，手停在盤子上方', () => { expect(m.of).toBe(null); expect(m.done).toBe(1); expect(m.k).toBe(0) })
  })

  scenario('講話只停一下：說完一句接著吃，話長的不會讓菜一直放著', ({ given, when, then, and }) => {
    const m = newMeal(), talk = (s: number) => { for (let t = 0; t < s; t += DT) stepMeal(m, DT, { ready: true, wait: hushed(m, true, DT), hurry: false }) }
    given('吃完一口，正要說一句話', () => { beginPiece(m, 'a', 4, 0); mouthful(m); expect(m.of).toBe(null) })
    when('剛開口', () => talk(HUSH_S * 0.8))
    then('筷子先停在盤子上方', () => expect(m.of).toBe(null))
    when('話還沒說完，已經停了一會兒', () => talk(0.6))
    then('接著夾下一口', () => expect(m.of).toBe('grill'))
    and('一口吃到一半開口的，那一口照樣吃完；下一句話又會停一下', () => {
      hushed(m, false, DT)
      expect(m.hush).toBe(0)
      talk(1)
      expect(m.hush).toBe(0)
      expect(m.of).toBe('grill')
    })
  })

  scenario('面前有沒有東西吃：有才拿起筷子，只剩湯就不用', ({ given, when, then, and, but }) => {
    const m = newMeal()
    given('剛坐下，桌上什麼都沒有', () => expect(toEat(m)).toBe(false))
    when('湯先來了', () => serve(m, undefined, 1))
    then('湯是端起來喝的，不拿筷子', () => expect(toEat(m)).toBe(false))
    when('一份烤物放到面前', () => beginPiece(m, 'a', 4, 0))
    then('從第一口到最後一口，都是面前有東西吃', () => { while (!pieceDone(m)) { expect(toEat(m)).toBe(true); mouthful(m) } })
    and('吃完就沒有了', () => { endPiece(m); expect(toEat(m)).toBe(false) })
    but('不在店裡的人沒有這回事', () => expect(toEat(undefined)).toBe(false))
  })

  scenario('沒吃完的，放下的地方剛好是一口吃完的時候', ({ then }) => {
    then('照那一份的口數，最接近他想剩的那麼多，至少吃一口、至少剩一口', () => {
      const m = newMeal()
      beginPiece(m, 'a', 5, 0)
      expect(stopsAt(m, 0.5)).toBeCloseTo(0.4, 5)
      beginPiece(m, 'b', 4, 0)
      expect(stopsAt(m, 0.75)).toBeCloseTo(0.75, 5)
      expect(stopsAt(m, 0.01)).toBeCloseTo(0.25, 5)
      expect(stopsAt(m, 0.99)).toBeCloseTo(0.75, 5)
    })
  })

  scenario('重新打開頁面，吃到一半的接著吃，不會從頭來過', ({ given, then }) => {
    const m = newMeal()
    given('一份五塊的已經吃了三塊', () => beginPiece(m, 'a', 5, 0.6))
    then('下一口是第四塊', () => { expect(m.done).toBe(3); expect(pieceEaten(m)).toBeCloseTo(0.6, 5) })
  })

  scenario('小菜夾一口少一口，看得到；吃到剩渣就算吃完', ({ given, when, then }) => {
    const m = newMeal()
    given('一份醃漬物', () => { m.ids = ['Tsukemono']; m.sides = [1] })
    when('夾起第一口', () => { stepMeal(m, DT, eating); till(m, PICK_K) })
    then('盤子上少了那一口', () => expect(sideSeen(m, 0)).toBeCloseTo(0.75, 5))
    when('吃完四口', () => run(m, 4 * SMALL_S + 1))
    then('盤子空了，不再伸筷子', () => { expect(m.sides[0]).toBeLessThan(CRUMBS); expect(m.of).toBe(null); expect(nextOf(m)).toBe(null); expect(sidesLeft(m)).toBe(false) })
  })

  scenario('手捲、毛豆用手拿著吃：筷子先放下，連吃幾口再拿起來', ({ given, when, then, and }) => {
    const m = newMeal()
    given('一串烤物和一盤毛豆，剛吃了兩口烤物', () => { m.ids = ['Edamame']; m.sides = [1]; beginPiece(m, 'a', 4, 0); mouthful(m); mouthful(m) })
    then('下一口是毛豆，用手拿', () => { expect(nextOf(m)).toBe('side'); expect(byHand(m)).toBe(true) })
    when('吃了一口毛豆', () => mouthful(m))
    then('手已經在剝了，接著再吃', () => { expect(nextOf(m)).toBe('side'); expect(byHand(m)).toBe(true) })
    when('連吃三口', () => { for (let i = 1; i < HAND_RUN; i++) mouthful(m) })
    then('換回筷子吃烤物', () => { expect(nextOf(m)).toBe('grill'); expect(byHand(m)).toBe(false) })
    and('醃漬物是用筷子夾的', () => { const q = newMeal(); q.ids = ['Tsukemono']; q.sides = [1]; expect(byHand(q)).toBe(false) })
  })

  scenario('厚的一片（玉子燒、炸蝦）分兩口咬，豆腐一口', ({ then, and }) => {
    const at = (id: string) => { const m = newMeal(); m.ids = [id]; m.sides = [1]; stepMeal(m, DT, eating); return m }
    then('玉子燒、天婦羅、薯條、手捲咬兩次', () => { for (const id of ['Tamagoyaki', 'Tempura', 'Fries', 'HandRoll']) expect(secondBite(at(id)), id).toBe(true) })
    and('冷豆腐、蛋包飯、醃漬物一次', () => { for (const id of ['Hiyayakko', 'Omurice', 'Tsukemono']) expect(secondBite(at(id)), id).toBe(false) })
    and('咬兩次也只少一份', () => { const m = at('Tamagoyaki'); mouthful(m); expect(m.sides[0]).toBeCloseTo(1 - 1 / sideBites('Tamagoyaki'), 5); expect(m.bit).toBe(2) })
  })
})
