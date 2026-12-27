import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PLATFORMS, platformOf } from '@/data/platforms'
import { PACK_MIN, RIDER_SHARE } from '@/game/guests/takeout'
import { PACK_BY, takesOrder } from '@/game/guests/lastOrders'
import {
  AHEAD_MIN, ANSWER_S, answers, BACK_AT, CALL_ABOUT, CALL_SHARE, dishCount, fetchedAt, hasCome, HELLO_AT, keyedAt, marked, newKeyedNow, newPhoneNow, orderBy, phoneAt, phoneEnd, PHONE_KEEPS, phoneTally, PREP_MIN, readyIn, RIDE, rungIn, RING_S, SELF_S, SENT_S, stateAs, takesItself, TAKEN_AT,
  type PhoneOrder,
} from '@/game/guests/phoneOrders'

const many = (n: number, f: (r: number) => unknown) => Array.from({ length: n }, (_, i) => f((i + 0.5) / n))

// (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」「收銀員還有任務就是接電話外帶及外送平台的訂單。」)
feature('收銀台的接單手機（第 1403 項）', () => {
  scenario('不在店裡吃的單有三種來法：外送平台、打電話、走進來', ({ when, then, and }) => {
    when('來了一百張單', (w) => { w.by = many(100, orderBy) })
    then(`外送平台的佔 ${RIDER_SHARE * 100}%`, (w) => { expect(w.by.filter((b: string) => b === 'app').length).toBe(RIDER_SHARE * 100) })
    and(`打電話來的佔 ${CALL_SHARE * 100}%`, (w) => { expect(w.by.filter((b: string) => b === 'call').length).toBe(CALL_SHARE * 100) })
    and('其餘照舊走進來點', (w) => { expect(w.by.filter((b: string) => b === 'walk').length).toBe(100 - (RIDER_SHARE + CALL_SHARE) * 100) })
  })
  scenario('手機上的外送平台就是來取餐那位保溫箱上的那一家', ({ then }) => {
    then('四家的順序跟保溫箱的圖一樣', () => {
      const marks = [...readFileSync('blender/deliverybag.py', 'utf8').matchAll(/\), "([^"]+)", (?:FONT|BRUSH)/g)].map((m) => m[1])
      expect(PLATFORMS.map((p) => p.name)).toEqual(marks)
      for (let id = 0; id < 8; id++) expect(platformOf(id)).toBe(PLATFORMS[id % 4])
    })
  })
  scenario('響一兩聲才接，手上有事先做完；沒人接就掛了', ({ then, but, and }) => {
    then('響了一會兒、櫃台的人有空就接', () => { expect(answers(ANSWER_S, true)).toBe(true) })
    but('一響就接不會', () => { expect(answers(ANSWER_S * 0.5, true)).toBe(false) })
    but('正在收錢、遞袋子就先不接', () => { expect(answers(10, false)).toBe(false) })
    and('收完一個客人再接還來得及', () => { expect(RING_S).toBeGreaterThan(ANSWER_S + 12) })
  })
  // (item 1965)
  scenario('櫃台沒人的時候，外送平台的單自己接，不用外場跑一趟；電話還是要有人去接', ({ then, but, and }) => {
    then('平台的單響了幾秒沒人在，就自動接了', () => { expect(takesItself('app', SELF_S, false)).toBe(true) })
    but('剛響還來得及自己點', () => { expect(SELF_S).toBeGreaterThan(ANSWER_S); expect(takesItself('app', SELF_S - 0.5, false)).toBe(false) })
    but('櫃台有人就等他接，手上有事也一樣', () => { expect(takesItself('app', RING_S - 1, true)).toBe(false) })
    and('電話沒有人聽不行', () => { expect(takesItself('call', RING_S - 1, false)).toBe(false) })
  })
  scenario('外送單：手機平放著，按一下就接了', ({ given, then, and }) => {
    given('從伸手到收手', (w) => { const end = phoneEnd('app'); w.end = end; w.all = many(200, (r) => ({ t: r * end, ...phoneAt('app', r * end, newPhoneNow()) })) })
    then('手按下去的那一刻單就接了', (w) => { const n = phoneAt('app', TAKEN_AT.app, newPhoneNow()); expect(n.reach).toBeGreaterThan(0.99); expect(n.press).toBeGreaterThan(0.99); expect(w.end).toBeLessThan(3) })
    and('手機沒有離開檯面', (w) => { expect(w.all.every((n: { held: boolean; up: number }) => !n.held && n.up === 0)).toBe(true) })
    and('最後手收回來', () => { const n = phoneAt('app', phoneEnd('app'), newPhoneNow()); expect(n.reach).toBe(0); expect(n.done).toBe(true) })
  })
  scenario('電話：拿起來貼著耳朵講，講完放回原處', ({ given, then, and }) => {
    given('從伸手到收手', (w) => { const end = phoneEnd('call'); w.all = many(400, (r) => ({ t: r * end, ...phoneAt('call', r * end, newPhoneNow()) })) })
    then('手機離開檯面的時候都在手裡', (w) => { expect(w.all.filter((n: { up: number }) => n.up > 0).every((n: { held: boolean; reach: number }) => n.held && n.reach === 1)).toBe(true) })
    and('先打招呼、聽完要什麼、再把菜與時間說一遍，都貼著耳朵', () => {
      expect(HELLO_AT).toBeLessThan(TAKEN_AT.call); expect(TAKEN_AT.call).toBeLessThan(BACK_AT)
      for (const t of [HELLO_AT, TAKEN_AT.call, BACK_AT]) expect(phoneAt('call', t, newPhoneNow()).up).toBeGreaterThan(0.98)
    })
    and('放下以後手才離開', (w) => { expect(w.all.filter((n: { t: number; reach: number }) => n.reach < 1).every((n: { up: number; held: boolean }) => n.up === 0 && !n.held)).toBe(true) })
  })
  scenario('邊聽邊把點的菜按進去：一道按一下，最後一下送進廚房（第 1954 項）', ({ given, then, and, but }) => {
    given('點一到四道的電話', (w) => {
      w.calls = [1, 2, 3, 4].map((n) => {
        const all = many(4000, (r) => ({ t: r * phoneEnd('call'), ...keyedAt(r * phoneEnd('call'), n, newKeyedNow()) })) as { t: number; reach: number; at: number; down: number }[]
        return { n, all, downs: all.filter((x, i) => i > 0 && x.reach > 0.5 && x.down > 0.95 && all[i - 1].down <= 0.95) }
      })
    })
    then('按的次數是幾道菜再加送出的那一下', (w) => { for (const c of w.calls) expect(c.downs.length).toBe(c.n + 1) })
    and('每一下都停在一個鍵上', (w) => { for (const c of w.calls) c.downs.forEach((d: { at: number }, i: number) => expect(Math.abs(d.at - i)).toBeLessThan(0.05)) })
    and('最後那一下就是單子送進廚房的時候', (w) => { for (const c of w.calls) expect(Math.abs(c.downs.at(-1).t - (TAKEN_AT.call + SENT_S))).toBeLessThan(0.08) })
    but('對方還沒開口不按，掛電話前手已經收回來', (w) => {
      for (const c of w.calls) for (const x of c.all) if (x.reach > 0) { expect(x.t).toBeGreaterThan(TAKEN_AT.call); expect(phoneAt('call', x.t, newPhoneNow()).up).toBe(1) }
    })
  })
  scenario('告訴對方幾分鐘後好：照最慢的那道菜，湊成五分鐘', ({ then, and }) => {
    then(`烤 22 分鐘的魚，加上備料 ${PREP_MIN} 分鐘、裝袋 ${PACK_MIN} 分鐘，說 40 分鐘`, () => { expect(readyIn([22], 0)).toBe(40) })
    and('多一道要烤的就久一點，湯不算', () => { expect(readyIn([22, 8], 0)).toBeGreaterThan(readyIn([22], 0)); expect(readyIn([22, 0], 0)).toBe(readyIn([22], 0)) })
    and('前面還有串在等火就說久一點', () => { expect(readyIn([22], 4)).toBeGreaterThanOrEqual(readyIn([22], 0) + 10) })
    and('再快也要 10 分鐘', () => { expect(readyIn([0], 0)).toBe(10) })
    and('一定是五的倍數', () => { for (let m = 0; m < 50; m++) expect(readyIn([m], m % 3) % 5).toBe(0) })
  })
  scenario('人照說好的時間才來，不用在玄關從頭等到尾', ({ given, then, and }) => {
    given('說好第 100 分鐘', (w) => { w.told = 100 })
    then('打電話的客人前後差幾分鐘到', (w) => { for (const r of [0, 0.5, 1]) { const m = fetchedAt('call', w.told, undefined, r); expect(m).toBeGreaterThanOrEqual(100 + CALL_ABOUT[0]); expect(m).toBeLessThanOrEqual(100 + CALL_ABOUT[1]) } })
    and('外送員等店家裝好才過來，騎幾分鐘', (w) => { const m = fetchedAt('app', w.told, 80, 0.5); expect(m).toBeGreaterThanOrEqual(80 + RIDE[0]); expect(m).toBeLessThanOrEqual(80 + RIDE[0] + RIDE[1]) })
    and('過了時間還沒好，外送員照樣先到店裡等', (w) => { const m = fetchedAt('app', w.told, undefined, 0.5); expect(m).toBeGreaterThan(100); expect(m).toBeLessThanOrEqual(100 + RIDE[0] + RIDE[1]); expect(fetchedAt('app', w.told, 130, 0.5)).toBe(m) })
  })
  scenario('走進來的當場就在，手機接的單到了時間人才出現', ({ given, then, but, and }) => {
    given('一張走進來的、一張電話的（說好第 100 分鐘）', (w) => { w.walk = {}; w.call = { by: 'call', told: 100, r: 0.5 }; w.app = { by: 'app', told: 100, r: 0 } })
    then('走進來的馬上就在', (w) => { expect(hasCome(w.walk, 60)).toBe(true) })
    but('電話的第 90 分鐘還沒到', (w) => { expect(hasCome(w.call, 90)).toBe(false) })
    and('到了說好的時間前後就來', (w) => { expect(hasCome(w.call, 100 + CALL_ABOUT[1])).toBe(true) })
    and('外送的早點裝好就早點來', (w) => { expect(hasCome(w.app, 85)).toBe(false); expect(hasCome({ ...w.app, readyMin: 80 }, 85)).toBe(true) })
    and('來了就是來了', (w) => { expect(hasCome({ ...w.call, came: true }, 0)).toBe(true) })
  })
  scenario('打烊後 20 分內裝得好的才在手機上接', ({ then, but, and }) => {
    then('離關店還很久都接', () => { expect(takesOrder([35], 120, 0, AHEAD_MIN)).toBe(true) })
    but('說好的時間超過打烊後 20 分的，不接', () => { const left = readyIn([20], 0) - PACK_BY; expect(takesOrder([20], left, 0, AHEAD_MIN)).toBe(true); expect(takesOrder([20], left - 1, 0, AHEAD_MIN)).toBe(false) })
    and('前面排得越多，越早停接', () => { const left = readyIn([20], 0) - PACK_BY; expect(takesOrder([20], left, 4, AHEAD_MIN)).toBe(false) })
  })
  scenario('附的味噌湯不算一道', ({ then }) => {
    then('兩道菜加一碗湯，說兩道', () => { const x = { zh: 'x', ja: 'x', en: 'x' }; expect(dishCount([x, x, { ...x, side: true }])).toBe(2) })
  })
  scenario('手機上今天的單：最新的在最上面，做到哪裡看得到', ({ given, when, then, and, but }) => {
    const dishes = [{ zh: '鹽烤紅喉', ja: 'のどぐろの塩焼き', en: 'Salt-grilled rosy seabass' }]
    given('一張外送、一通電話、一通沒接到', (w) => {
      let l: readonly PhoneOrder[] = rungIn([], 11, 'app', 1000)
      l = marked(l, 11, { state: 'cooking', dishes, total: 800, told: 1030 })
      l = marked(rungIn(l, 12, 'call', 1005), 12, { state: 'cooking', dishes, total: 500, told: 1035 })
      w.list = marked(rungIn(l, 13, 'call', 1050), 13, { state: 'missed' })
    })
    then('最新的在最上面', (w) => { expect(w.list.map((o: PhoneOrder) => o.id)).toEqual([13, 12, 11]) })
    when('外送那張裝好、交給外送員', (w) => {
      w.ready = stateAs('cooking', { ready: true, handed: false, gone: false })
      w.list = marked(w.list, 11, { state: stateAs(w.ready, { ready: true, handed: true, gone: false }) })
    })
    then('先是裝好了，再是取走了', (w) => { expect(w.ready).toBe('ready'); expect(w.list[2].state).toBe('fetched') })
    and('取走以後不會再變', () => { expect(stateAs('fetched', undefined)).toBe('fetched') })
    but('等太久沒拿就走的，記成沒取', () => { expect(stateAs('cooking', { ready: false, handed: false, gone: true })).toBe('left'); expect(stateAs('ready', undefined)).toBe('left') })
    and('今天的合計只算接了的', (w) => { expect(phoneTally(w.list)).toEqual({ app: 1, appTotal: 800, call: 1, callTotal: 500, missed: 1 }) })
    and('沒有變的時候清單還是同一份（不重畫）', (w) => { expect(marked(w.list, 11, { state: 'fetched' })).toBe(w.list); expect(marked(w.list, 999, { state: 'left' })).toBe(w.list) })
    and(`最多留 ${PHONE_KEEPS} 張`, () => { let l: readonly PhoneOrder[] = []; for (let i = 0; i < 60; i++) l = rungIn(l, i, 'app', i); expect(l.length).toBe(PHONE_KEEPS); expect(l[0].id).toBe(59) })
  })
})
