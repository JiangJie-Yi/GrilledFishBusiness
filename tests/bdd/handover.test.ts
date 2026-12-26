import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { overFrom } from '@/shops/grill/roasting/crew'
import { COME_GAP, comingAfter, comingLater, crewChange, dutyList, firstDay, FLOOR_HELD_MOST, floorHeld, floorPlaces, gettingReady, keptOutside, kitchenNow, seatCrew, type Hand, type Placed, type Where } from '@/game/staff/handover'
import { helperOf, platerOf } from '@/game/kitchen/kitchenCrew'
import { ARRIVE_LATE, comeInNow, dutyDay, LATE_IN, ON_WAY, PREP_CREW, SHOP, wayTaken } from '@/game/world/shopState'
import { ARRIVE_FROM } from '@/game/staff/commute'
import { CLOSE_AT, OPEN_AT } from '@/game/world/hours'
import { BREAK_BACK, BREAK_GO, LET_GO, NEW_HERE, NOT_OPENED, ROTA_OFF, STAND_IN_OFF, TAKES_OVER } from '@/data/commuteLines'

// (item 1393, the owner's 「我發現到了開店時間沒開店，我再突然開店，原本一樓的兩位員工會突然消失在從門口走進。」: no one hired, the shop's own
// server and second cook in for the getting ready; the moment others were hired in their place (by hand or by the auto-run) they were gone
// where they stood, and the new ones walked in at the door once it opened)
const hand = (id: string, role: Hand['role']): Hand => ({ id, role })
const houseServer = hand('house-server', 'server'), houseChef = hand('house-chef', 'chef')
const A = hand('a', 'server'), B = hand('b', 'server'), D = hand('d', 'chef'), E = hand('e', 'sous'), F = hand('f', 'cashier'), G = hand('g', 'stock')
const all = [D, E, A, B, F, G]
/** where each of them is: at home unless said */
const at = (m: Record<string, Where>) => (id: string): Where => m[id] ?? 'home'
const ids = (crew: readonly Placed<Hand>[]) => crew.map((p) => p.m.id).sort()
const one = (crew: readonly Placed<Hand>[], id: string) => crew.find((p) => p.m.id === id)
/** as they're drawn: each with their place and how they are */
const drawn = (crew: readonly Placed<Hand>[]) => crew.map(({ m, ...p }) => ({ ...m, ...p }))

feature('交班：已經在店裡的員工不會憑空消失，新來的從門口走進來（第 1393 項）', () => {
  scenario('沒雇人的時候，店裡自己的二廚和外場來代班', ({ then, and }) => {
    then('一個人都沒雇：名單上是代班的兩位', () => { expect(dutyList([], houseServer, houseChef).map((m) => m.id).sort()).toEqual(['house-chef', 'house-server']) })
    and('雇了外場：只有二廚代班', () => { expect(dutyList([A], houseServer, houseChef).map((m) => m.id).sort()).toEqual(['a', 'house-chef']) })
    and('兩種都雇了：沒有人代班', () => { expect(dutyList([A, D], houseServer, houseChef).map((m) => m.id).sort()).toEqual(['a', 'd']) })
  })

  scenario('代班的兩位在店裡準備，老闆這時才雇齊人', ({ given, when, then, and }) => {
    given('代班的外場和二廚都已經在店裡', (w) => {
      w.crew = seatCrew([houseServer, houseChef])
      w.where = at({ 'house-server': 'in', 'house-chef': 'in' })
    })
    when('一次雇了六個人', (w) => { w.next = crewChange(w.crew, all, w.where) })
    then('代班的兩位還在店裡，收完手邊的事再走', (w) => {
      expect(one(w.next.crew, 'house-server')).toMatchObject({ off: true, going: false })
      expect(one(w.next.crew, 'house-chef')).toMatchObject({ off: true, going: false })
    })
    and('一位外場先補空著的第二個位置，三廚、收銀、倉儲的位置本來就空著，都可以進來', (w) => {
      expect(w.next.added.map((m: Hand) => m.id).sort()).toEqual(['a', 'e', 'f', 'g'])
      expect(one(w.next.crew, 'a')!.place).toBe(1)
    })
    and('兩位代班的位置還有人，另一位外場和二廚先不進來', (w) => { expect(one(w.next.crew, 'b')).toBeUndefined(); expect(one(w.next.crew, 'd')).toBeUndefined() })
  })

  scenario('廚房的位置，代班的一動身就換人；外場的位置，等他走出門才換人', ({ given, when, then, and }) => {
    given('代班的兩位要走了，其他人都到了', (w) => {
      w.crew = crewChange(seatCrew([houseServer, houseChef]), all, at({ 'house-server': 'in', 'house-chef': 'in' })).crew
      w.in = { a: 'in', e: 'in', f: 'in', g: 'in' } satisfies Record<string, Where>
    })
    when('兩位都往門口走', (w) => { w.mid = crewChange(w.crew, all, at({ ...w.in, 'house-server': 'going', 'house-chef': 'going' })) })
    then('新的二廚可以從門口進來，走出去的那位還看得到', (w) => {
      expect(w.mid.added.map((m: Hand) => m.id)).toEqual(['d'])
      expect(one(w.mid.crew, 'house-chef')).toMatchObject({ off: true, going: true })
    })
    and('外場還沒換人', (w) => { expect(one(w.mid.crew, 'b')).toBeUndefined(); expect(one(w.mid.crew, 'house-server')).toBeDefined() })
    when('兩位都走出門了', (w) => { w.end = crewChange(w.mid.crew, all, at({ ...w.in, d: 'in', 'house-server': 'gone', 'house-chef': 'gone' })) })
    then('另一位外場補上第一個位置，名單上是雇來的六個人', (w) => {
      expect(w.end.added.map((m: Hand) => m.id)).toEqual(['b'])
      expect(one(w.end.crew, 'b')!.place).toBe(0)
      expect(ids(w.end.crew)).toEqual(['a', 'b', 'd', 'e', 'f', 'g'])
    })
    and('之後名單沒變就是同一份，不用重畫', (w) => {
      const settled = crewChange(w.end.crew, all, at({ ...w.in, b: 'in', d: 'in' })).crew
      const still = crewChange(settled, all, at({ ...w.in, b: 'in', d: 'in' }))
      expect(still.crew).toBe(settled)
      expect(still.added).toEqual([])
    })
  })

  scenario('還沒到店的人換掉就換掉，沒有人要走出去', ({ given, when, then }) => {
    given('代班的兩位還沒到', (w) => { w.crew = seatCrew([houseServer, houseChef]) })
    when('雇齊了人', (w) => { w.next = crewChange(w.crew, all, at({})) })
    then('名單直接是雇來的六個人', (w) => { expect(ids(w.next.crew)).toEqual(['a', 'b', 'd', 'e', 'f', 'g']) })
  })

  scenario('只雇了一位外場：他站空著的位置，代班走了以後也不用搬到另一個位置', ({ given, when, then, and }) => {
    given('代班的外場在店裡，雇了一位外場', (w) => { w.crew = crewChange(seatCrew([houseServer, houseChef]), [A, houseChef], at({ 'house-server': 'in', 'house-chef': 'in' })).crew })
    when('代班的走出門', (w) => { w.next = crewChange(w.crew, [A, houseChef], at({ a: 'in', 'house-chef': 'in', 'house-server': 'gone' })).crew })
    then('他還在第二個位置', (w) => { expect(one(w.next, 'a')!.place).toBe(1) })
    and('第一個位置空著，畫面上照位置排，空位沒有人', (w) => {
      const floor = floorPlaces(drawn(w.next))
      expect(floor).toHaveLength(2)
      expect(floor[0]).toBeNull()
      expect(floor[1]!.id).toBe('a')
    })
    and('代班的二廚沒有人接，繼續上班', (w) => { expect(one(w.next, 'house-chef')).toMatchObject({ off: false }) })
  })

  scenario('營業中才雇三廚：他走到位置以前，擺盤還是二廚做', ({ given, when, then, and }) => {
    given('二廚一個人在廚房，剛雇了三廚', (w) => { w.crew = crewChange(seatCrew([D, A]), [D, E, A], at({ d: 'in', a: 'in' })).crew })
    then('三廚還沒到：擺盤是二廚，收店時去外場幫忙的也是他', (w) => {
      expect(platerOf(kitchenNow(drawn(w.crew)), { ...houseChef, place: 0, off: false, going: false, late: false }).id).toBe('d')
      expect(helperOf(kitchenNow(drawn(w.crew)))?.id).toBe('d')
    })
    when('三廚正從門口走過來', (w) => { w.mid = crewChange(w.crew, [D, E, A], at({ d: 'in', a: 'in', e: 'coming' })).crew })
    then('還是二廚', (w) => { expect(platerOf(kitchenNow(drawn(w.mid)), { ...houseChef, place: 0, off: false, going: false, late: false }).id).toBe('d') })
    when('三廚到了', (w) => { w.end = crewChange(w.mid, [D, E, A], at({ d: 'in', a: 'in', e: 'in' })).crew })
    then('換三廚擺盤，二廚沒有單要取時去外場幫忙（第 1902 項）', (w) => {
      expect(platerOf(kitchenNow(drawn(w.end)), { ...houseChef, place: 0, off: false, going: false, late: false }).id).toBe('e')
      expect(helperOf(kitchenNow(drawn(w.end)))!.id).toBe('d')
    })
    and('照時間上班的日子不受影響：還沒開店前名單上的三廚就是擺盤的人', () => {
      expect(platerOf(kitchenNow(drawn(seatCrew([D, E, A]))), { ...houseChef, place: 0, off: false, going: false, late: false }).id).toBe('e')
    })
  })

  scenario('收尾到一半又排回今天：留下來繼續做；已經往門口走的，走出去再進來', ({ given, when, then, and }) => {
    given('今天的外場換了人，原本那位還在收尾', (w) => { w.crew = crewChange(seatCrew([A, D]), [B, D], at({ a: 'in', d: 'in' })).crew })
    when('又把他排回來', (w) => { w.back = crewChange(w.crew, [A, B, D], at({ a: 'in', b: 'in', d: 'in' })).crew })
    then('他留下來', (w) => { expect(one(w.back, 'a')).toMatchObject({ off: false, place: 0 }) })
    when('他已經往門口走才排回來', (w) => { w.late = crewChange(w.crew, [A, B, D], at({ a: 'going', b: 'in', d: 'in' })).crew })
    then('先走出去', (w) => { expect(one(w.late, 'a')).toMatchObject({ off: true, going: true }) })
    when('走出門了', (w) => { w.out = crewChange(w.late, [A, B, D], at({ a: 'gone', b: 'in', d: 'in' })).crew })
    then('下一次再看名單時他重新上工', (w) => {
      expect(one(w.out, 'a')).toBeUndefined()
      expect(crewChange(w.out, [A, B, D], at({ a: 'gone', b: 'in', d: 'in' })).added.map((m) => m.id)).toEqual(['a'])
    })
    and('一個位置同時只有一位在上班', (w) => {
      for (const crew of [w.crew, w.back, w.late, w.out] as Placed<Hand>[][]) {
        const at = crew.filter((p) => !p.going).map((p) => `${p.m.role}${p.place}`)
        expect(new Set(at).size).toBe(at.length)
      }
    })
  })

  scenario('新來的一個接一個進門，外場先、不會一起擠在門口', ({ given, then, and }) => {
    given('17:00 同時要來的六個人', (w) => { w.at = comingLater(all, 17 * 60, -Infinity) })
    then('每兩人之間隔一分半', (w) => {
      const t = [...w.at.values()].sort((x: number, y: number) => x - y) as number[]
      expect(t[0]).toBeCloseTo(17 * 60 + COME_GAP)
      for (let k = 1; k < t.length; k++) expect(t[k] - t[k - 1]).toBeCloseTo(COME_GAP)
    })
    and('兩位外場最先到', (w) => { expect(([...w.at] as [string, number][]).sort((x, y) => x[1] - y[1]).slice(0, 2).map(([id]) => id)).toEqual(['a', 'b']) })
    and('前面還有人沒進門，就排在他後面', () => { expect(comingLater([G], 17 * 60, 17 * 60 + 4).get('g')).toBeCloseTo(17 * 60 + 4 + COME_GAP) })
  })

  scenario('開店以後才輪到的人也從門口走進來，不會一下子就站在位置上', ({ given, when, then, and }) => {
    given('店開了一陣子，有人 17:10 才要到', (w) => {
      w.was = { ...SHOP, came: new Set(PREP_CREW.came) }
      SHOP.open = true; SHOP.openedAt = performance.now() - 60000
      PREP_CREW.came.delete('late-1')
      LATE_IN.set('late-1', 17 * 60 + 10)
    })
    then('時間還沒到：還沒進門', () => { expect(comeInNow('late-1', 17 * 60 + 9)).toBe('wait') })
    when('時間到了', (w) => { w.how = comeInNow('late-1', 17 * 60 + 11) })
    then('從門口走進來', (w) => { expect(w.how).toBe('walk') })
    and('進來過以後重畫也還在位置上', () => { expect(comeInNow('late-1', 17 * 60 + 12)).toBe('there') })
    and('其他人照舊：開店一陣子後重新載入，直接在位置上', (w) => {
      expect(comeInNow('someone-else', 17 * 60 + 12)).toBe('there')
      LATE_IN.delete('late-1'); PREP_CREW.came.delete('late-1')
      SHOP.open = w.was.open; SHOP.openedAt = w.was.openedAt
    })
  })

  // (the gate by the till and the aisle past the cats' stand are no wider than one: those going out and those coming in met there walked through
  // each other, 0.01 m between them)
  scenario('走道一次只走一個方向：有人要走，新來的在門外等他走完', ({ given, when, then, and, but }) => {
    given('店開著，新來的時間到了，正好有人往門口走', (w) => {
      w.was = { open: SHOP.open, openedAt: SHOP.openedAt, at: PREP_CREW.at, day: PREP_CREW.day }
      SHOP.open = true; SHOP.openedAt = performance.now() - 60000
      for (const id of ['n-1', 'n-2', 'n-3']) PREP_CREW.came.delete(id)
      LATE_IN.set('n-1', 17 * 60); LATE_IN.set('n-2', 17 * 60)
      ON_WAY.late = -1e9
      ON_WAY.out = performance.now()
    })
    then('新來的還不進門', () => { expect(wayTaken()).toBe(true); expect(comeInNow('n-1', 17 * 60 + 5)).toBe('wait') })
    when('走的人出門一會兒了', () => { ON_WAY.out = performance.now() - 5000 })
    then('第一位走進來', () => { expect(wayTaken()).toBe(false); expect(comeInNow('n-1', 17 * 60 + 5)).toBe('walk') })
    but('第二位不會跟他疊在門口，隔一下才進來', () => {
      expect(comeInNow('n-2', 17 * 60 + 5)).toBe('wait')
      ON_WAY.late = performance.now() - 5000
      expect(comeInNow('n-2', 17 * 60 + 5)).toBe('walk')
    })
    when('還沒開店，照平常時間到店的人碰上有人要走', () => {
      SHOP.open = false
      PREP_CREW.day = dutyDay(false)
      PREP_CREW.at = new Map([['n-3', 16 * 60]])
      ON_WAY.out = performance.now()
    })
    then('一樣在門外等', () => { expect(comeInNow('n-3', 16 * 60 + 1)).toBe('wait') })
    and('等久了也是走進來，不會一下子就站在位置上', (w) => {
      ON_WAY.out = -1e9; ON_WAY.late = -1e9
      expect(comeInNow('n-3', 16 * 60 + 12)).toBe('walk')
      for (const id of ['n-1', 'n-2', 'n-3']) { LATE_IN.delete(id); PREP_CREW.came.delete(id) }
      ON_WAY.late = -1e9
      SHOP.open = w.was.open; SHOP.openedAt = w.was.openedAt; PREP_CREW.at = w.was.at; PREP_CREW.day = w.was.day
    })
    and('走道空出來時，等著的人照外場、廚房、收銀、倉儲的順序，一位一位馬上進來', () => {
      const t = [...comingAfter([G, F, E, D, A], 17 * 60)].sort((x, y) => x[1] - y[1])
      expect(t.map(([id]) => id)).toEqual(['a', 'd', 'e', 'f', 'g'])
      expect(t[0][1] - 17 * 60).toBeLessThan(1)
      for (let k = 1; k < t.length; k++) expect(t[k][1] - t[k - 1][1]).toBeCloseTo(COME_GAP)
    })
  })

  // (item 1843: at 15:40 the crew's list came on and the owner, out on the floor sweeping up a bottle with nobody in yet, was gone from there and at his
  // fire the next frame, 5.2 to 8.4 m off)
  scenario('員工要來上班的時候，老闆還在外場做自己的事：他先走回爐邊，外場才換人（第 1843 項）', ({ given, when, then, and, but }) => {
    given('下午 3 點 40 分，老闆一個人在外場掃玻璃，今天的外場 A、B 要來了', (w) => {
      w.t0 = 15 * 60 + 40
      w.at = new Map([['a', w.t0], ['b', w.t0 + 5]])
      w.was = { open: SHOP.open, at: PREP_CREW.at, day: PREP_CREW.day, late: ON_WAY.late }
      SHOP.open = false
      PREP_CREW.day = dutyDay(false)
      PREP_CREW.at = w.at
      ON_WAY.late = -1e9
    })
    then('他還在外面，名單先不換', () => { expect(floorHeld(0, 2, true, 0)).toBe(true); expect(floorHeld(0, 2, true, 20)).toBe(true) })
    and('他一回到爐邊就換', () => { expect(floorHeld(0, 2, false, 20)).toBe(false) })
    when('他 12 分鐘後回到爐邊', (w) => {
      w.now = w.t0 + 12
      w.kept = keptOutside(['a', 'b'], new Set(), w.at, w.t0 - ARRIVE_LATE, w.now, false)
      for (const id of w.kept) LATE_IN.set(id, w.now)
    })
    then('在外面等的兩位從門口一前一後走進來，不是直接站在位置上', (w) => {
      expect(w.kept).toEqual(['a', 'b'])
      expect(comeInNow('a', w.now)).toBe('walk')
      expect(comeInNow('b', w.now)).toBe('wait')
      ON_WAY.late = -1e9
      expect(comeInNow('b', w.now + 1)).toBe('walk')
      for (const id of ['a', 'b']) { LATE_IN.delete(id); PREP_CREW.came.delete(id) }
      SHOP.open = w.was.open; PREP_CREW.at = w.was.at; PREP_CREW.day = w.was.day; ON_WAY.late = w.was.late
    })
    and('時間還沒到的照自己的時間來，已經來過的不再走一次', (w) => {
      expect(keptOutside(['a', 'b'], new Set(), w.at, w.t0 - ARRIVE_LATE, w.t0 + 3, false)).toEqual(['a'])
      expect(keptOutside(['a', 'b'], new Set(['a']), w.at, w.t0 - ARRIVE_LATE, w.now, false)).toEqual(['b'])
    })
    and('這時候門已經開了，還沒到的也都走進來', (w) => { expect(keptOutside(['a', 'b'], new Set(), w.at, w.t0 - ARRIVE_LATE, w.t0 + 3, true)).toEqual(['a', 'b']) })
    and('時間是用跳的（直接跳到開店前），早就該到的照舊已經在位置上', (w) => { expect(keptOutside(['a', 'b'], new Set(), w.at, w.t0 + 40, w.t0 + 50, false)).toEqual([]) })
    and('昨天才第一天上班的，今天在門外等了一下，進門照常打招呼，不會說「我今天開始上班」', () => {
      expect(firstDay(false, { last: 7, streak: 1 }, 7, false)).toBe(false)
      expect(firstDay(false, { last: 8, streak: 1 }, 8, true)).toBe(false)
    })
    but('他要是回不來，也不會讓員工一直在外面等', () => { expect(floorHeld(0, 2, true, FLOOR_HELD_MOST)).toBe(false) })
    and('本來就有人在外場的，換人照舊', () => { expect(floorHeld(2, 2, true, 0)).toBe(false); expect(floorHeld(0, 0, true, 0)).toBe(false) })
  })

  scenario('準備中或營業中才雇的人，第一天進門說自己今天開始上班', ({ then, and }) => {
    then('沒上過班的會說', () => { expect(firstDay(true, undefined, 7, false)).toBe(true); expect(firstDay(true, {}, 8, true)).toBe(true) })
    and('開了店，今天算他的第一天，也會說', () => { expect(firstDay(true, { last: 8, streak: 1 }, 8, true)).toBe(true) })
    and('以前上過班、只是臨時排進來的不說', () => {
      expect(firstDay(true, { last: 5, streak: 3 }, 7, false)).toBe(false)
      expect(firstDay(true, { last: 7, streak: 1 }, 7, false)).toBe(false)
      expect(firstDay(true, { last: 8, streak: 2 }, 8, true)).toBe(false)
    })
  })

  scenario('一直沒開店：員工留到打烊時間才回家，不會午夜一到就不見', ({ then, and }) => {
    const opened = (day: number) => day
    then('下午的到店時間開始準備', () => { expect(gettingReady(5, ARRIVE_FROM - 1, opened(4), false)).toBe(false); expect(gettingReady(5, ARRIVE_FROM, opened(4), false)).toBe(true) })
    and('過了開店時間、過了午夜都還在', () => {
      expect(gettingReady(5, OPEN_AT + 60, opened(4), true)).toBe(true)
      expect(gettingReady(6, 0, opened(4), true)).toBe(true)
      expect(gettingReady(6, CLOSE_AT - 1, opened(4), true)).toBe(true)
    })
    and('到了打烊時間就下班', () => { expect(gettingReady(6, CLOSE_AT, opened(4), true)).toBe(false) })
    and('今天開過店，晚上不再準備', () => { expect(gettingReady(5, OPEN_AT + 60, opened(5), false)).toBe(false) })
    and('白天沒有人準備時，凌晨不會突然有人來', () => { expect(gettingReady(6, 60, opened(4), false)).toBe(false) })
  })

  // (item 1975, the owner's 「基本工時為8H」: the second cook's shift ends at 00:30, the third's goes on to the shutting)
  scenario('二廚下班或出去休息，三廚走過來接他的位置，不另外請人代班', ({ given, when, then, and }) => {
    given('廚房有二廚與三廚，外場有人', (w) => { w.crew = seatCrew([D, E, A]); w.places = { d: 'in', e: 'in', a: 'in' }; w.where = (id: string) => w.places[id] ?? 'home' })
    when('二廚的班結束了', (w) => {
      w.want = dutyList([E, A], houseServer, houseChef)
      w.crew = crewChange(w.crew, w.want, w.where, () => true).crew
    })
    then('名單上三廚做二廚的工作，沒有代班的人', (w) => { expect(w.want.map((m: Hand) => [m.id, m.role])).toEqual([['e', 'chef'], ['a', 'server']]) })
    and('二廚還在位置上收尾，三廚照做自己的事，先不過去', (w) => { expect(one(w.crew, 'e')).toMatchObject({ m: E }); expect(one(w.crew, 'e')!.turns).toBeUndefined(); expect(one(w.crew, 'd')).toMatchObject({ off: true }) })
    and('二廚往外走了，三廚不再接新的事，手上的做完才換過去', (w) => {
      w.places.d = 'going'
      w.crew = crewChange(w.crew, w.want, w.where, () => false).crew
      expect(one(w.crew, 'e')).toMatchObject({ m: E, turns: true })
      w.crew = crewChange(w.crew, w.want, w.where, () => true).crew
      expect(one(w.crew, 'e')!.m.role).toBe('chef'); expect(one(w.crew, 'e')!.place).toBe(0); expect(one(w.crew, 'e')!.turns).toBeUndefined()
    })
  })
  scenario('二廚休息回來，三廚還給他位置', ({ given, when, then, and }) => {
    given('二廚在外面吃飯，三廚頂著', (w) => {
      w.places = { d: 'gone', e: 'in', a: 'in' }; w.where = (id: string) => w.places[id] ?? 'home'
      w.crew = seatCrew(dutyList([E, A], houseServer, houseChef))
      expect(one(w.crew, 'e')!.m.role).toBe('chef')
    })
    when('他的休息時間到了，名單又有他，人還在門外等', (w) => {
      w.want = dutyList([D, E, A], houseServer, houseChef)
      w.look = (busy = false) => { w.crew = crewChange(w.crew, w.want, w.where, (_: string, relieved: boolean) => !busy || relieved).crew }
      w.look(); w.places.d = 'home'; w.look()
    })
    // (item 1975: given back as he was due, or wanted at her own while she plated, carried and fetched all at once, nobody went for an order; and he never came in)
    then('他已經在名單上；三廚還在備料台，照樣拿單、備料、裝盤', (w) => {
      expect(w.crew.map((p: { m: Hand; place: number; late: boolean }) => [p.m.id, p.m.role, p.place, p.late]).sort()).toEqual([['a', 'server', 0, false], ['d', 'chef', 0, true], ['e', 'chef', 0, false]])
      expect(one(w.crew, 'e')!.turns).toBeUndefined()
      expect(platerOf(kitchenNow(drawn(w.crew)), houseChef)!.id).toBe('e'); expect(helperOf(kitchenNow(drawn(w.crew)))!.id).toBe('e')
    })
    and('他進了門，三廚手上還有一份：做完這一份，不再接新的', (w) => { w.places.d = 'coming'; w.look(true); expect(one(w.crew, 'e')).toMatchObject({ turns: true }); expect(one(w.crew, 'e')!.m.role).toBe('chef') })
    and('他站到備料台，沒做完的他接著做，三廚退回自己的位置', (w) => {
      w.places.d = 'in'; w.look(true)
      expect(w.crew.map((p: { m: Hand; place: number; late: boolean }) => [p.m.id, p.m.role, p.late]).sort()).toEqual([['a', 'server', false], ['d', 'chef', false], ['e', 'sous', false]])
      expect(one(w.crew, 'e')!.turns).toBeUndefined()
    })
  })
  scenario('二廚回來時三廚正好閒著，他一進門就讓出備料台，不會兩個人站在同一個位置', ({ given, when, then }) => {
    given('二廚走在回來的路上，三廚頂著', (w) => {
      w.places = { d: 'gone', e: 'in' }; w.where = (id: string) => w.places[id] ?? 'home'
      w.crew = crewChange(seatCrew(dutyList([E], houseServer, houseChef)).filter((p) => p.m.id === 'e'), dutyList([D, E], houseServer, houseChef).filter((m) => m.id !== 'house-server'), w.where).crew
      expect(one(w.crew, 'd')).toMatchObject({ late: true })
    })
    when('他進了門', (w) => { w.places.d = 'coming'; w.crew = crewChange(w.crew, dutyList([D, E], houseServer, houseChef).filter((m) => m.id !== 'house-server'), w.where).crew })
    then('三廚往自己的位置走', (w) => { expect(one(w.crew, 'e')!.m.role).toBe('sous') })
  })
  // (item 1975: a whole night's: back from his break at 23:51 and off home at 00:30, the third cook on her way back to her own place all that while, out plating in between: at the board the next frame)
  scenario('走回自己位置的半路上又要去接他的位置：從走到的地方走回來，不會一下就站在備料台', ({ given, when, then, and }) => {
    const board = new THREE.Vector3(0, 0, 0), bay = new THREE.Vector3(4, 0, 0)
    given('三廚站在備料台，二廚回來了，她往自己的位置走到一半', (w) => {
      expect(overFrom(null, board, board, board)).toBe(null)
      w.over = overFrom(null, board, bay, board); w.over.gone = 2; w.at = new THREE.Vector3(2, 0, 0)
      expect(overFrom(w.over, board, bay, w.at)).toBe(w.over)
    })
    when('二廚下班，備料台又是她的', (w) => { w.over = overFrom(w.over, board, board.clone(), w.at) })
    then('她從走到的地方走回去', (w) => { expect(w.over.way[0].toArray()).toEqual([2, 0, 0]); expect(w.over.way.at(-1).toArray()).toEqual([0, 0, 0]); expect(w.over.len).toBeCloseTo(2, 5) })
    and('到了就站著，不用再走', () => { expect(overFrom(null, board, board.clone(), board)).toBe(null) })
  })
  scenario('二廚與三廚都沒有，才請臨時的二廚', ({ then }) => {
    then('名單上多一位代班的', () => { expect(dutyList([A], houseServer, houseChef).map((m) => m.id)).toEqual(['a', 'house-chef']) })
  })

  scenario('走的人與新來的人各有話說，中日英都有', ({ then }) => {
    then('每一種都不只一句', () => { for (const pool of [STAND_IN_OFF, ROTA_OFF, LET_GO, NOT_OPENED, NEW_HERE, BREAK_GO, BREAK_BACK, TAKES_OVER]) for (const l of ['zh', 'ja', 'en'] as const) expect(pool[l].length).toBeGreaterThan(1) })
  })
})
