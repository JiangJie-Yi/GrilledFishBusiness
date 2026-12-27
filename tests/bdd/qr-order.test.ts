import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { byPhone, newQrBeat, ordersHere, paysByPhone, paysSat, QR_BEATS, QR_S, QR_USE, qrBeat, sitsAgain, type QrAct } from '@/game/guests/qrOrder'
import { comesAt, isChild, kindOf } from '@/data/guests'
import { paysAtTill, paysByCard, type Tab } from '@/game/money/till'

const share = (ids: number[]) => ids.filter((id) => byPhone(id)).length / ids.length
const IDS = Array.from({ length: 6000 }, (_, i) => i + 1)
const of = (...kinds: string[]) => IDS.filter((id) => kinds.includes(kindOf(id).kind))

// (item 1957, the owner's 「並在下方增加QRCode，做為點餐用」)
feature('座位的 QR 碼：拿手機掃一下就點餐，吃完也用手機付', () => {
  scenario('誰用手機點', ({ given, then, and, but }) => {
    given('一個晚上從早到晚會上門的客人', (w) => { w.all = [17, 19, 21, 24, 26].flatMap((h) => IDS.filter((id) => comesAt(id, h * 60) && !isChild(id))) })
    then('大約兩位裡有一位', (w) => { expect(share(w.all)).toBeGreaterThan(0.42); expect(share(w.all)).toBeLessThan(0.62) })
    and('年輕人幾乎都用', () => { expect(share(of('collegeStudent', 'gyaru', 'schoolgirl', 'schoolboy'))).toBeGreaterThan(0.8) })
    but('老人家還是用喊的', () => { expect(share(of('grandpa', 'grandma', 'ama'))).toBeLessThan(0.15) })
    and('同一位客人每次都一樣', () => { for (const id of IDS.slice(0, 200)) expect(byPhone(id)).toBe(byPhone(id)) })
  })
  scenario('小朋友沒有手機，跟著帶他來的大人', ({ given, then, but }) => {
    given('一位小學生', (w) => { w.kid = IDS.find((id) => isChild(id)); w.young = IDS.find((id) => !isChild(id) && byPhone(id)); w.old = IDS.find((id) => !isChild(id) && !byPhone(id)) })
    then('大人用手機點，小朋友的也一起', (w) => { expect(byPhone(w.kid, w.young)).toBe(true) })
    but('大人用喊的，小朋友也是', (w) => { expect(byPhone(w.kid, w.old)).toBe(false); expect(byPhone(w.kid)).toBe(false) })
  })
  // (item 1965: with no cashier in, a server stood in at the till four of every ten minutes of the busiest hours)
  scenario('用喊的點餐、本來要刷卡的客人，多半也在座位上掃碼付，外場少跑櫃台', ({ given, then, and, but }) => {
    given('一個晚上從早到晚會上門的客人', (w) => { w.all = [17, 19, 21, 24, 26].flatMap((h) => IDS.filter((id) => comesAt(id, h * 60) && !isChild(id))) })
    then('大約三位裡有兩位在座位上付', (w) => { const n = w.all.filter((id: number) => paysByPhone(id)).length / w.all.length; expect(n).toBeGreaterThan(0.58); expect(n).toBeLessThan(0.76) })
    and('用手機點的，一定用手機付', () => { for (const id of IDS.slice(0, 500)) if (byPhone(id)) expect(paysByPhone(id)).toBe(true) })
    but('付現金的照樣去櫃台', (w) => { for (const id of w.all) if (!byPhone(id) && !paysByCard(id)) expect(paysByPhone(id)).toBe(false) })
    and('小朋友的跟大人一起付', () => {
      const kid = IDS.find((id) => isChild(id))!, card = IDS.find((id) => !isChild(id) && !byPhone(id) && paysByPhone(id))!
      expect(paysByPhone(kid, card)).toBe(true); expect(paysByPhone(kid)).toBe(false)
    })
  })
  // (item 1965: the till had four hours of the floor's a night with nobody of its own at it)
  scenario('櫃台沒有人的時候，帶現金的人多半也改在座位上掃碼付；老人家照樣走到櫃台叫人', ({ given, when, then, and, but }) => {
    given('一個晚上從早到晚會上門的客人', (w) => { w.all = [17, 19, 21, 24, 26].flatMap((h) => IDS.filter((id) => comesAt(id, h * 60) && !isChild(id))) })
    when('掌櫃、收銀今天都沒排班', (w) => { w.at = w.all.filter((id: number) => paysByPhone(id, undefined, false)); w.till = w.all.filter((id: number) => !paysByPhone(id, undefined, false)) })
    then('十位裡只剩一兩位去櫃台', (w) => { const n = w.till.length / w.all.length; expect(n).toBeGreaterThan(0.06); expect(n).toBeLessThan(0.2) })
    and('有人在櫃台時會在座位上付的，沒人在時也一樣', (w) => { for (const id of w.all) if (paysByPhone(id)) expect(paysByPhone(id, undefined, false)).toBe(true) })
    but('阿公阿嬤多半還是走到櫃台', () => { const old = of('grandpa', 'grandma', 'ama', 'monk'); expect(old.filter((id) => paysByPhone(id, undefined, false)).length / old.length).toBeLessThan(0.45) })
  })
  // (the owner's word for the card is 「做為點餐用」: paying by it is ours, to be put off by itself)
  scenario('掃碼點餐與座位付款是兩個分開的開關', ({ given, when, then, and, but }) => {
    const orders = (use: typeof QR_USE, ids: number[]) => ids.filter((id) => ordersHere(use, id)).length, pays = (use: typeof QR_USE, ids: number[]) => ids.filter((id) => paysSat(use, id)).length
    given('平常兩個都開著', (w) => { w.all = IDS.filter((id) => !isChild(id)).slice(0, 2000); expect(QR_USE).toEqual({ order: true, pay: true }) })
    when('只關掉付款', (w) => { w.use = { ...QR_USE, pay: false } })
    then('照樣掃碼點餐', (w) => { expect(orders(w.use, w.all)).toBe(orders(QR_USE, w.all)); expect(orders(w.use, w.all)).toBeGreaterThan(0) })
    but('每一位都到櫃台付，沒有人坐著就付掉', (w) => { expect(pays(w.use, w.all)).toBe(0); expect(w.all.some((id: number) => paysSat(w.use, id, undefined, false))).toBe(false) })
    when('只關掉點餐', (w) => { w.use = { ...QR_USE, order: false } })
    then('每一位都用喊的點', (w) => { expect(orders(w.use, w.all)).toBe(0) })
    and('在座位上付款的還是一樣多', (w) => { expect(pays(w.use, w.all)).toBe(pays(QR_USE, w.all)) })
  })
  // (item 1965: 13 of a night's 36 at the till, where six pay at it: done at the toilet, the fridge or on a call, they'd gone straight up to it from there)
  scenario('最後一口吃完時人正好離開座位（洗手間、冰箱、講電話）', ({ then, and, but }) => {
    const BACK = { content: true, owes: true, pays: true, phone: false }
    then('回來先坐下用手機付款，再起身，不用到櫃台叫人', () => { expect(sitsAgain(BACK)).toBe(true) })
    and('手機還在座位的抽屜裡，也先坐下拿', () => { expect(sitsAgain({ ...BACK, owes: false, phone: true })).toBe(true) })
    but('要付現金的直接去櫃台；付過了、東西也帶著的直接走', () => { expect(sitsAgain({ ...BACK, pays: false })).toBe(false); expect(sitsAgain({ ...BACK, owes: false })).toBe(false) })
    and('等太久生氣要走的，不會再坐回來', () => { expect(sitsAgain({ ...BACK, content: false, phone: true })).toBe(false) })
  })
  scenario('掃碼點餐的一整段動作', ({ given, when, then, and }) => {
    const run = (what: QrAct) => Array.from({ length: 401 }, (_, i) => ({ k: i / 400, ...qrBeat(what, i / 400, newQrBeat()) }))
    given('客人坐好了', (w) => { w.at0 = qrBeat('order', 0, newQrBeat()); expect(w.at0.up).toBe(0) })
    when('拿出手機對著牌子', (w) => { w.all = run('order') })
    then('手機舉到牌子前面停一下，才嗶一聲', (w) => {
      const B = QR_BEATS.order
      expect(w.all.find((x: { k: number }) => x.k >= B.read - 0.05).over).toBeCloseTo(1, 2)
      expect((B.read - B.over[1]) * QR_S.order).toBeGreaterThan(0.4)
      expect(w.all.filter((x: { page: string }) => x.page === 'found').length).toBeGreaterThan(0)
    })
    and('收回眼前點兩三下，送出，再收起來', (w) => {
      const B = QR_BEATS.order
      for (const t of B.taps) expect(qrBeat('order', t, newQrBeat())).toMatchObject({ over: 0, tap: 1, page: 'menu' })
      expect(B.taps.length).toBeGreaterThanOrEqual(2)
      expect(B.sent).toBeGreaterThan(B.taps.at(-1)!)
      expect(B.away).toBeGreaterThan(B.sent)
      expect(w.all.at(-1).up).toBe(0)
    })
    and('一格一格都接得起來，沒有跳', (w) => {
      for (const what of ['order', 'pay', 'bill'] as const) {
        const a = run(what)
        for (let i = 1; i < a.length; i++) for (const key of ['up', 'over'] as const) expect(Math.abs(a[i][key] - a[i - 1][key])).toBeLessThan(0.06)
      }
      expect(w.all.length).toBe(401)
    })
    and('付款不用再掃一次，點一下就好，比點餐快', () => { expect(run('pay').every((x) => x.over === 0)).toBe(true); expect(QR_S.pay).toBeLessThan(QR_S.order) })
    and('用喊的點餐的人，付款前先掃一下牌子，才看得到自己吃了什麼', () => {
      const a = run('bill'), B = QR_BEATS.bill
      expect(a.find((x) => x.k >= B.read - 0.04)!.over).toBeCloseTo(1, 2)
      expect(a.filter((x) => x.page === 'found').length).toBeGreaterThan(0)
      expect(B.taps.every((t) => qrBeat('bill', t, newQrBeat()).page === 'menu')).toBe(true)
      expect(QR_S.bill).toBeLessThan(QR_S.order)
    })
  })
  scenario('用手機付過的不用再去櫃台', ({ given, when, then, but }) => {
    given('吃完要走的客人，帳單 540 元', (w) => { w.tab = { paid: 540, parts: 3, atTill: true } satisfies Tab })
    when('在座位上用手機付了', (w) => { w.tab = { ...w.tab, settled: true, byPhone: true } })
    then('出去的路上不在櫃台停', (w) => { expect(paysAtTill(w.tab)).toBe(false) })
    but('用現金或刷卡的照樣去櫃台', () => { expect(paysAtTill({ paid: 540, parts: 3, atTill: true })).toBe(true); expect(paysAtTill({ paid: 540, parts: 3, atTill: true, settled: true })).toBe(true) })
  })
})
