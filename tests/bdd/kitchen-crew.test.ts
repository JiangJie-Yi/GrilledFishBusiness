import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { beforeDoors, fetchSays, fetchTurn, freeHand, ordersForCook, OWNER_RICE_BY, platerFree, platerMay, platerOf, readiesKitchen, seatsFirst, carriesFirst, HELP_AFTER, bowlsWithPlate, bowlsBeforeFood, COOKER_WAIT } from '@/game/kitchen/kitchenCrew'
import { OPEN_AT } from '@/game/world/hours'

const HOUSE = { id: 'house-chef', role: 'chef' }
/** (item 1844) an evening's moment for the second cook on his own: orders in their stores, nothing raw on the board, plates enough, food on the fire */
const LONE = { lone: true, due: 'bare' as null | 'some' | 'bare', trips: 0, waiting: 2, pots: false, plates: 5, racks: 20, onFire: 2 }
feature('內場分工：老闆掌爐、二廚取料穿串、三廚擺盤顧火', () => {
  scenario('有三廚時由三廚擺盤、顧火', ({ given, then }) => {
    given('雇了二廚與三廚', (w) => { w.crew = [{ id: 'a', role: 'chef' }, { id: 'b', role: 'sous' }] })
    then('擺盤的是三廚', (w) => { expect(platerOf(w.crew, HOUSE).id).toBe('b') })
  })
  scenario('沒有三廚時由二廚兼著做', ({ given, then, and }) => {
    given('只雇了二廚', (w) => { w.crew = [{ id: 'a', role: 'chef' }, { id: 'c', role: 'server' }] })
    then('擺盤的是二廚', (w) => { expect(platerOf(w.crew, HOUSE).id).toBe('a') })
    and('一個廚師都沒雇時是店裡自己的二廚', () => { expect(platerOf([{ id: 'c', role: 'server' }], HOUSE).id).toBe('house-chef') })
  })
  // (item 1965: with one cook in, the soup and the rice were only begun once the doors were open: the first orders waited an hour and more in their stores for them to be done)
  scenario('開店前先到的廚師把湯、飯、盤子準備好，門一開就能去拿第一張單的料', ({ given, then, and, but }) => {
    given('飯糰台擺好了，湯鍋是空的，老闆還沒去洗米', (w) => { w.s = { minute: OPEN_AT - 50, ready: true, soup: true, rice: true, plates: true } })
    then('先煮湯', (w) => { expect(beforeDoors(w.s)).toBe('soup') })
    and('湯好了：飯先留給老闆去洗，他去拿盤子', (w) => { expect(beforeDoors({ ...w.s, soup: false })).toBe('plates') })
    but('開店前半小時老闆還沒去洗米，就由他洗', (w) => { expect(beforeDoors({ ...w.s, soup: false, minute: OWNER_RICE_BY })).toBe('rice'); expect(OWNER_RICE_BY).toBe(OPEN_AT - 30) })
    and('都好了就在位置上等開門', (w) => { expect(beforeDoors({ ...w.s, soup: false, rice: false, plates: false })).toBeNull() })
    and('飯糰台還沒擺出來，先擺那個', (w) => { expect(beforeDoors({ ...w.s, ready: false })).toBeNull() })
  })
  scenario('開店前先到、把廚房準備好的是二廚；沒排二廚才是三廚', ({ then, and }) => {
    const crew = [{ id: 'c', role: 'server' }, { id: 'b', role: 'sous' }, { id: 'a', role: 'chef' }]
    then('排了二廚就是他', () => { expect([...readiesKitchen(crew)]).toEqual(['a']) })
    and('只有三廚就是三廚，都沒有就沒有人', () => { expect([...readiesKitchen(crew.slice(0, 2))]).toEqual(['b']); expect(readiesKitchen(crew.slice(0, 1)).size).toBe(0) })
  })
  scenario('二廚正在取料或穿串時，不會被叫去拿盤子或炭', ({ then, and, but }) => {
    then('取料途中不走', () => { expect(platerFree(true, true)).toBe(false) })
    and('手上沒事時才去', () => { expect(platerFree(true, false)).toBe(true) })
    but('三廚不受二廚影響', () => { expect(platerFree(false, true)).toBe(true) })
  })
  // (item 1844: with no third cook the orders were never among what he picked from: eight waiting, the board and the fire bare)
  // (item 1975: he stood by a full board through the busiest of the night, kept from the dirty places by orders he couldn't have fetched for)
  scenario('換人裝盤、或裝盤的人要去休息、下班時，他做完手上這件就不再接下一件（第 2045 項）', ({ given, when, then, and, but }) => {
    type At = Parameters<typeof platerMay>[0]
    given('二廚在裝盤，人在自己的位置上', (w) => { w.at = { now: 'b2', kept: 'b2', open: true, in: true, going: false, off: false } satisfies At; expect(platerMay(w.at)).toBe(true) })
    when('三廚休息回來了，裝盤輪到三廚', (w) => { w.at = { ...w.at, now: 'b3' } })
    then('二廚做完手上這件，不會再接下一件', (w) => { expect(platerMay(w.at)).toBe(false) })
    and('交給三廚之後，三廚可以開始做', (w) => { expect(platerMay({ ...w.at, kept: 'b3' })).toBe(true) })
    and('輪到休息、已經往門口走、或還沒到店裡的人也不接', (w) => {
      const own = { ...w.at, now: 'b2' } satisfies At
      expect(platerMay({ ...own, off: true })).toBe(false); expect(platerMay({ ...own, going: true })).toBe(false); expect(platerMay({ ...own, in: false })).toBe(false)
    })
    but('沒有廚師、老闆自己裝盤時照做', () => { expect(platerMay({ now: null, kept: null, open: true, in: false, going: false, off: false })).toBe(true) })
  })
  scenario('料理板滿了，等著拿料的單子先不算在二廚身上，他可以去幫外場', ({ then, but }) => {
    then('板上沒有空位：單子再多也不算', () => { expect(ordersForCook(5, 0)).toBe(0) })
    but('有空位就照單子算', () => { expect(ordersForCook(5, 1)).toBe(5); expect(ordersForCook(0, 3)).toBe(0) })
  })
  scenario('廚房只有二廚一個人：料理板上沒有生的、又有單子在等，就先去拿料', ({ then, and, but }) => {
    then('排在其他有人在等的事前面', () => { expect(fetchTurn(LONE)).toBe('first') })
    and('料理板上還有生的時，先做別人在等的事，拿料排在雜事前面', () => { expect(fetchTurn({ ...LONE, due: 'some' })).toBe('after') })
    but('沒有單子在等時，照原本的順序', () => { expect(fetchTurn({ ...LONE, due: null })).toBeNull() })
    and('有三廚時，照原本的順序', () => { expect(fetchTurn({ ...LONE, lone: false })).toBeNull() })
  })
  scenario('拿料與別人在等的事輪流，沒有一邊一直沒人做', ({ given, when, then }) => {
    given('單子一直來，別人在等的事也一直有', (w) => { w.did = []; w.trips = 0 })
    when('他連做八件', (w) => {
      for (let i = 0; i < 8; i++) {
        const goes = fetchTurn({ ...LONE, trips: w.trips }) === 'first'
        w.did.push(goes ? '料' : '別'); w.trips = goes ? w.trips + 1 : 0
      }
    })
    then('一趟料、一件別的', (w) => { expect(w.did.join('')).toBe('料別料別料別料別') })
  })
  // (measured over the recorded nights: a trip takes 7 of the game's minutes and brings two or three customers theirs, a dish at the stove 16 for one)
  scenario('一趟拿不完、還有三張以上的單子在等時，連跑兩趟再換別的事', ({ given, when, then, but }) => {
    given('單子積了很多，別人在等的事也一直有', (w) => { w.did = []; w.trips = 0 })
    when('他連做九件', (w) => {
      for (let i = 0; i < 9; i++) {
        const goes = fetchTurn({ ...LONE, waiting: 5, trips: w.trips }) === 'first'
        w.did.push(goes ? '料' : '別'); w.trips = goes ? w.trips + 1 : 0
      }
    })
    then('兩趟料、一件別的', (w) => { expect(w.did.join('')).toBe('料料別料料別料料別') })
    but('只剩兩張時，一趟就換別的事', () => { expect(fetchTurn({ ...LONE, waiting: 2, trips: 1 })).toBe('after') })
  })
  // (item 1965: the only cook in seven hours of the twelve; a dish at the stove taken up after every second trip, nine orders in their stores)
  scenario('積到六張以上時，一直拿到剩五張以下，別的事最多等四趟', ({ given, when, then, and }) => {
    given('九張單子在等，一趟拿兩張', (w) => { w.did = []; w.trips = 0; w.left = 9 })
    when('他連做六件', (w) => {
      for (let i = 0; i < 6; i++) {
        const goes = fetchTurn({ ...LONE, waiting: w.left, trips: w.trips }) === 'first'
        w.did.push(goes ? '料' : '別'); w.trips = goes ? w.trips + 1 : 0; if (goes) w.left = Math.max(1, w.left - 2)
      }
    })
    then('前兩趟就把單子拿到五張', (w) => { expect(w.did.slice(0, 2).join('')).toBe('料料') })
    and('單子一直積著也不會一直跑，第五件換別人在等的', () => { expect(fetchTurn({ ...LONE, waiting: 12, trips: 3 })).toBe('first'); expect(fetchTurn({ ...LONE, waiting: 12, trips: 4 })).toBe('after') })
  })
  // (measured on a busy night with the orders before the pots too: the rice 20 of the game's minutes later than before, the soup 16)
  scenario('飯鍋、湯鍋空著有人在等，或酒等很久了，先做這些再去拿料', ({ then, but, and }) => {
    then('鍋子先開', () => { expect(fetchTurn({ ...LONE, pots: true })).toBe('after') })
    but('鍋子都好了就先去拿料', () => { expect(fetchTurn({ ...LONE, pots: false })).toBe('first') })
    and('盤子沒了也先開鍋子', () => { expect(fetchTurn({ ...LONE, pots: true, plates: 0 })).toBe('after') })
  })
  scenario('火上有東西、裝盤處一個盤子都沒有時，先拿盤子再去拿料', ({ then, but, and }) => {
    then('先拿盤子', () => { expect(fetchTurn({ ...LONE, plates: 0 })).toBe('plates') })
    but('還有盤子就先去拿料', () => { expect(fetchTurn({ ...LONE, plates: 1 })).toBe('first') })
    and('火上沒有東西時，先去拿料', () => { expect(fetchTurn({ ...LONE, plates: 0, onFire: 0 })).toBe('first') })
    and('架上也沒有盤子時，先去拿料', () => { expect(fetchTurn({ ...LONE, plates: 0, racks: 0 })).toBe('first') })
  })
  // (measured on a busy night: between putting the rice on and the soup, the grill looked round and sent him off for three pieces, the soup 8 minutes later for it)
  scenario('廚房只有二廚一個人：輪到拿料才去，爐台不會在兩件事中間把他叫走', ({ then, and, but }) => {
    const FREE = { trip: true, out: false, on: false, lone: true, called: false, onBoard: 0 }
    then('他手上剛好沒事時，爐台只記下有單子在等', () => { expect(fetchSays(FREE)).toBe('bare'); expect(fetchSays({ ...FREE, onBoard: 2 })).toBe('some') })
    and('料理板上只剩一串時算快沒有了：等他拿回來，那一串已經上火', () => { expect(fetchSays({ ...FREE, onBoard: 1 })).toBe('bare') })
    and('輪到拿料就馬上去', () => { expect(fetchSays({ ...FREE, called: true })).toBe('go') })
    but('有三廚時，爐台看到有單子就叫他去', () => { expect(fetchSays({ ...FREE, lone: false })).toBe('go') })
    // (item 1965, 2 o'clock in the morning: she came back from every plate she carried out knowing of no order, seven in their stores and the fire bare for an hour)
    and('在忙別的（顧盤子、出去端菜都算）、或正在拿別的單時，也只記下來，忙完一回來就知道有單子', () => {
      expect(fetchSays({ ...FREE, out: true, called: true })).toBe('bare'); expect(fetchSays({ ...FREE, lone: false, on: true })).toBe('some')
    })
    and('沒有單子在等就沒有這回事', () => { expect(fetchSays({ ...FREE, trip: false, called: true })).toBeNull() })
  })
  // (item 1975, measured over two late evenings: one server at the till for an hour, the only cook at her chores, five and six on the bench and seven of the eight places dirty)
  scenario('廚房只剩一位、外場都走不開，長凳有人在等髒的位子：先去收，備用的事晚點做', ({ then, but, and }) => {
    const NIGHT = { bench: 5, dirty: 7, serversBusy: true, due: 0, skewers: true }
    then('先去收位子，再洗鐵串、補盤子、顧湯', () => { expect(seatsFirst(NIGHT)).toBe(true) })
    but('自己有單子要拿、乾淨的鐵串快沒了，那些先做', () => { expect([seatsFirst({ ...NIGHT, due: 1 }), seatsFirst({ ...NIGHT, skewers: false })]).toEqual([false, false]) })
    and('沒有人在等、沒有髒的位子、或外場有人有空，照平常的順序', () => {
      expect([seatsFirst({ ...NIGHT, bench: 0 }), seatsFirst({ ...NIGHT, dirty: 0 }), seatsFirst({ ...NIGHT, serversBusy: false })]).toEqual([false, false, false])
    })
  })
  // (item 1965, measured over four nights: ten plates side by side at three in the morning, the oldest there an hour and a half, the one server walking all the time and her washing skewers and filling the low rack)
  scenario('廚房只剩一位、外場都走不開，做好的菜擺了十分鐘沒人端：先端出去，再做下一件', ({ then, but, and }) => {
    const NIGHT = { wait: HELP_AFTER, plated: 1, serversBusy: true, owed: false, own: 0 }
    then('沒有別的事在等，一盤一盤端到沒有為止', () => { expect([0, 0, 0].map((own) => carriesFirst({ ...NIGHT, own }))).toEqual([true, true, true]) })
    and('自己也有單子要拿，端一盤、做兩件自己的事輪流（端一趟只有一道，拿一趟料是兩三位的）', () => { expect([0, 1, 2].map((own) => carriesFirst({ ...NIGHT, owed: true, own }))).toEqual([false, false, true]) })
    and('擺盤的三格都滿了（下一位的只能擱在火邊），端一盤、做一件輪流', () => { expect([0, 1].map((own) => carriesFirst({ ...NIGHT, owed: true, plated: 3, own }))).toEqual([false, true]) })
    but('才剛擺好、或外場有人有空，讓外場端', () => { expect([carriesFirst({ ...NIGHT, wait: HELP_AFTER - 1 }), carriesFirst({ ...NIGHT, wait: -1 }), carriesFirst({ ...NIGHT, serversBusy: false })]).toEqual([false, false, false]) })
  })
  // (item 1965, two nights of the auto-run's looked through: 25 of the 32 dishes nobody got were rice and soup, cooked and there; whoever took the fish out hadn't brought them)
  scenario('誰去端客人的第一盤，就把他的飯和湯打好、同一個托盤上', ({ then, and, but }) => {
    then('鍋裡有、電鍋前沒人：先打再去端（外場、洗碗的、出來幫忙的廚師都一樣）', () => { expect(bowlsWithPlate({ owed: true, taken: false, wait: 0 })).toBe('fill') })
    and('那一盤已經擺很久了也一樣，不空手先端走', () => { expect(bowlsWithPlate({ owed: true, taken: false, wait: 30 })).toBe('fill') })
    but('電鍋前有別人：先端別桌的，那一盤稍等', () => { expect(bowlsWithPlate({ owed: true, taken: true, wait: 0 })).toBe('wait'); expect(bowlsWithPlate({ owed: true, taken: true, wait: COOKER_WAIT - 1 })).toBe('wait') })
    and('等不到就先端魚，不讓它冷掉；飯湯排在下一盤前面', () => { expect(bowlsWithPlate({ owed: true, taken: true, wait: COOKER_WAIT })).toBe('go'); expect(bowlsBeforeFood(40, 10)).toBe(true) })
    and('沒點飯湯、或已經給了的，直接端', () => { expect(bowlsWithPlate({ owed: false, taken: false, wait: 0 })).toBe('go'); expect(bowlsWithPlate({ owed: false, taken: true, wait: 0 })).toBe('go') })
  })
  scenario('剛進門、還沒走到位置上的外場，不算有空的人手', ({ then, but }) => {
    then('走進來的路上、下班了或正在結帳的都不算', () => { expect([freeHand('idle', false, false), freeHand('idle', true, true), freeHand('tillAt', true, false)]).toEqual([false, false, false]) })
    but('在位置上沒事、在外帶架旁等著的算', () => { expect([freeHand('idle', true, false), freeHand('toWait', true, false)]).toEqual([true, true]) })
  })
})
