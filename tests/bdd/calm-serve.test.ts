import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CALM, type CalmKind } from '@/game/guests/calm'
import { CALM_HOLD, CALM_LEAST, CALM_STEPS, EASED_STEPS, GIVEN, PLACE_WAIT, STANDS_BY, backInQueue, beforeFire, calmedBy, calmedIn, carryOut, easedFace, handOver, letGo, newTreat, queueTreat, setOut, sorryBy, standsBy, staysFor,
  takeUp, treatDue, treatOn, treatStep, waitsForPlace, walksOut, whoGreets, type Free, type Treat } from '@/game/guests/calmServe'
import { BOW, BOW_LEN, BOW_OVER, BOW_TAKEN, bowAt, claspAt } from '@/game/staff/bow'
import { HASTE_MOST, HASTE_PACE, hasteOf, hastePace } from '@/game/staff/rushPace'
import { ticketHead, ticketTitle } from '@/ui/kit/ticketWords'
import { patienceIn } from '@/game/world/roomLights'
import { calmSideLines } from '@/data/calmLines'
import { BOWLS, CALM_ASK, KITCHEN } from '@/shops/grill/bar'
import { CALM_FLOOR, calmKind, calmRound, calmShut, kidDrink, pressCalm, treatServed, treatTake } from '@/shops/grill/guestbar/calmRun'
import type { CalmSide } from '@/game/guests/calmSide'
import type { Ticket } from '@/game/kitchen/orderTickets'

/** a kitchen's order waiting to be made */
type Want = { guest: number; id: string; treat?: boolean }
/** what the shop's books and its stock say of one dish on the house */
type Books = { cost: number; stock: number }
/** the cook taking it up, as the game does (guestbar/calmRun): booked and out of stock only when takeUp says so */
const cook = (t: Treat, b: Books) => { if (takeUp(t, 'sous')) { b.cost += 8; b.stock -= 1 } }

feature('送小菜是一張真的招待單（第 2023 項，店主 12-27：「這邊給個回饋感不夠，如果送小菜會真的有人料理有人端去送。」）', () => {
  scenario('招待的單插在最前面，兩張招待照先後', ({ given, when, then }) => {
    given('廚房排著兩張點的單', (w) => { w.want = [{ guest: 1, id: 'Omurice' }, { guest: 2, id: 'Fries' }] as Want[] })
    when('先招待 7 號客人冷豆腐，再招待 9 號客人毛豆', (w) => {
      queueTreat(w.want as Want[], { guest: 7, id: 'Hiyayakko', treat: true })
      queueTreat(w.want as Want[], { guest: 9, id: 'Edamame', treat: true })
    })
    then('先做 7 號的，再 9 號的，然後才是點的', (w) => { expect((w.want as Want[]).map((x) => x.guest)).toEqual([7, 9, 1, 2]) })
  })

  scenario('製作、端過去、送到：三格跟著那盤真的走到哪', ({ given, when, then, and }) => {
    given('剛答應送', (w) => { w.t = newTreat(7, 2, 'Hiyayakko'); w.b = { cost: 0, stock: 5 }; w.at = [treatStep(w.t.stage)] })
    when('廚師拿料、放到出餐口、外場端起、放到客人面前', (w) => {
      cook(w.t, w.b); w.at.push(treatStep(w.t.stage)); w.cook = w.t.by
      setOut(w.t); w.at.push(treatStep(w.t.stage)); w.waits = w.t.by
      carryOut(w.t, 'ren'); w.at.push(treatStep(w.t.stage)); w.server = w.t.by
      handOver(w.t); w.at.push(treatStep(w.t.stage))
    })
    then('格子是 製作、製作、端過去、端過去、送到', (w) => { expect(w.at.map((k: number) => CALM_STEPS.side[k])).toEqual(['make', 'make', 'carry', 'carry', 'there']) })
    and('誰在做：先是廚師，放在出餐口時沒有人，再來是端的那位', (w) => { expect([w.cook, w.waits, w.server]).toEqual(['sous', null, 'ren']) })
    and('成本記一次、庫存少一份', (w) => { expect(w.b).toEqual({ cost: 8, stock: 4 }) })
  })

  scenario('耐心分兩段：答應時一半，端到再一半，加起來跟以前一樣 50%', ({ given, when, then, and }) => {
    given('客人的耐心是 150 秒，已經等了 120 秒', (w) => { w.limit = 150; w.now = 1000; w.since = 880 })
    when('答應送小菜', (w) => { w.since = calmedBy(w.since, w.now, w.limit, GIVEN.side.told) })
    then('先補 25%：等待的起點退 37.5 秒', (w) => { expect(w.since).toBeCloseTo(917.5) })
    when('20 秒後端到面前', (w) => { w.now = 1020; w.t = { ...newTreat(7, 2, 'Edamame'), stage: 'carried' as const }; w.since = calmedBy(w.since, w.now, w.limit, handOver(w.t)) })
    then('再補 25%', (w) => { expect(w.since).toBeCloseTo(955) })
    and('兩段合起來是 50%，招呼 15%、道歉 25%、給飲料 50% 也都沒變', () => {
      for (const k of ['greet', 'sorry', 'side', 'drink'] as CalmKind[]) expect(GIVEN[k].told + GIVEN[k].done, k).toBeCloseTo(CALM[k].back)
    })
    and('給飲料照舊，答應的當下就全給', () => { expect(GIVEN.drink).toEqual({ told: 0.5, done: 0 }) })
  })

  scenario('等招待的時候不會走掉，但也不會無限等', ({ then, and, but }) => {
    then('耐心剛用完，小菜還在路上：留下來', () => { expect(staysFor(5, 'side')).toBe(true) })
    and('正在被道歉、被招呼也留下來', () => { expect(staysFor(5, 'sorry')).toBe(true); expect(staysFor(5, 'greet')).toBe(true) })
    but(`廚房卡住超過 ${CALM_HOLD.side} 秒：還是會走`, () => { expect(staysFor(CALM_HOLD.side + 1, 'side')).toBe(false) })
    and('沒有人在安撫他：照平常，用完就走', () => { expect(staysFor(0.1, null)).toBe(false) })
  })

  /** a customer sat waiting, as the shop looks them over (four times a second): their patience, since when they've waited, what they've not felt of it */
  type Sat = { limit: number; now: number; since: number; eased: number; left: number | null }
  const felt = (w: Sat) => (since: number) => Math.max(0, w.now - since - Math.min(w.eased, (w.now - since) / 2))
  const gives = (w: Sat, share: number, least: number) => { w.since = calmedIn(w.since, w.now, w.limit, share, least, felt(w)) }
  const sits = (w: Sat, secs: number, kind: CalmKind | null, eating: boolean) => {
    for (let t = 0; t < secs; t += 0.25) { w.now += 0.25; if (w.left === null && walksOut({ felt: felt(w)(w.since), limit: w.limit, none: false, kind, eating })) w.left = w.now }
  }
  /** nearly out of it, the room's lights off */
  const dark = (w: Record<string, any>, eased = 0) => { w.limit = 150 * patienceIn('dark'); w.now = 1000; w.eased = eased; w.left = null; w.since = 1000 - 0.95 * w.limit - eased }

  scenario('耐心用到 95% 才按、燈全關、只有老闆一人：端到了，客人一定吃完才可能走', ({ given, when, then, and }) => {
    given('燈全關，耐心已經用掉 95%', (w) => dark(w))
    when('按送小菜，老闆自己做、自己端，70 秒後才端到', (w) => { gives(w as Sat, GIVEN.side.told, 0); sits(w as Sat, 70, 'side', false) })
    then('等的時候留著，可是耐心早就用完了', (w) => { expect(w.left).toBeNull(); expect(felt(w as Sat)(w.since)).toBeGreaterThan(w.limit) })
    when('那一盤放到他面前', (w) => { gives(w as Sat, GIVEN.side.done, CALM_LEAST.side) })
    then('超過的不算，至少還有 25%，也至少還能等 20 秒', (w) => {
      const over = felt(w as Sat)(w.since)
      expect(over).toBeLessThanOrEqual(w.limit * 0.75 + 1e-6)
      expect(w.limit - over).toBeGreaterThanOrEqual(CALM_LEAST.side - 1e-6)
    })
    and('慢慢吃，吃了一分鐘：吃完以前不會走', (w) => { sits(w as Sat, 60, null, true); expect(w.left).toBeNull() })
    and('吃完了，點的還是沒來：這時才會走', (w) => { sits(w as Sat, 1, null, false); expect(w.left).not.toBeNull() })
  })

  scenario('最後一刻才道歉：鞠躬完至少再等 20 秒', ({ given, when, then, and }) => {
    given('燈全關，耐心已經用掉 95%', (w) => dark(w))
    when('外場走過去鞠躬，花了 25 秒', (w) => { sits(w as Sat, 25, 'sorry', false) })
    then('鞠躬的時候沒有走掉', (w) => { expect(w.left).toBeNull() })
    when('鞠躬完', (w) => { gives(w as Sat, GIVEN.sorry.done, CALM_LEAST.sorry) })
    then('再等 20 秒都還在', (w) => { sits(w as Sat, 20, null, false); expect(w.left).toBeNull() })
    and('再久就不一定了', (w) => { sits(w as Sat, 5, null, false); expect(w.left).not.toBeNull() })
  })

  scenario('邊等邊看電視的人（那段時間只算一半）最後一刻才安撫，也一樣留得住', ({ given, when, then }) => {
    given('燈全關，耐心用掉 95%，其中 10 秒在看電視', (w) => dark(w, 10))
    when('按送小菜，60 秒後端到', (w) => { gives(w as Sat, GIVEN.side.told, 0); sits(w as Sat, 60, 'side', false); gives(w as Sat, GIVEN.side.done, CALM_LEAST.side) })
    then('至少還能等 20 秒', (w) => { expect(w.left).toBeNull(); expect(w.limit - felt(w as Sat)(w.since)).toBeGreaterThanOrEqual(CALM_LEAST.side - 1e-6) })
  })

  scenario('平常按（還有耐心的時候）：補的跟以前一樣，不會多補', ({ given, when, then }) => {
    given('燈開著，等了 100 秒', (w) => { w.limit = 150; w.now = 1000; w.eased = 0; w.left = null; w.since = 900 })
    when('鞠躬完', (w) => { gives(w as Sat, GIVEN.sorry.done, CALM_LEAST.sorry) })
    then('剛好補 25%', (w) => { expect(w.since).toBeCloseTo(900 + 0.25 * 150) })
  })

  scenario('端到以前客人走了：還沒動手的不扣，動手了的只扣一次', ({ given, when, then, and }) => {
    given('兩張招待單，一張還排著，一張廚師已經在裝盤', (w) => {
      w.b = { cost: 0, stock: 5 }
      w.queued = newTreat(7, 2, 'Hiyayakko'); w.making = newTreat(8, 3, 'Hiyayakko')
      cook(w.making, w.b)
    })
    when('兩位客人都走了', (w) => { letGo(w.queued); letGo(w.making) })
    then('只有動手的那一份算成本、扣庫存', (w) => { expect(w.b).toEqual({ cost: 8, stock: 4 }) })
    and('兩張單都結束，不會再端出去', (w) => { expect(treatOn(w.queued)).toBe(false); expect(treatOn(w.making)).toBe(false) })
    and('就算那盤還在別人手上，也不會再補耐心、再扣一次', (w) => {
      cook(w.making, w.b); setOut(w.making); carryOut(w.making, 'ren')
      expect(handOver(w.making)).toBe(0)
      expect(w.b).toEqual({ cost: 8, stock: 4 })
    })
  })

  scenario('做到一半單子不見了（廚師下班、畫面重新載入模組）：放回去重做，不再扣一次', ({ given, when, then, and }) => {
    given('廚師拿了料正在做', (w) => { w.b = { cost: 0, stock: 5 }; w.t = newTreat(7, 2, 'Tsukemono'); cook(w.t, w.b) })
    when('廚房裡找不到這一盤', (w) => { w.put = backInQueue(w.t, false) })
    then('回到排隊', (w) => { expect(w.put).toBe(true); expect(w.t.stage).toBe('asked') })
    when('另一位廚師重新做、端到', (w) => { cook(w.t, w.b); setOut(w.t); carryOut(w.t, 'ren'); w.back = handOver(w.t) })
    then('照樣送到', (w) => { expect(w.t.stage).toBe('served'); expect(w.back).toBeCloseTo(0.25) })
    and('成本與庫存還是只算一次', (w) => { expect(w.b).toEqual({ cost: 8, stock: 4 }) })
    and('好好地在廚房裡的單，不會被放回去', (w) => { const t = newTreat(9, 1, 'Edamame'); cook(t, w.b); expect(backInQueue(t, true)).toBe(false) })
  })

  scenario('一倍速、兩倍速、三倍速：都只做一次、只扣一次、只補一次', ({ given, when, then, and }) => {
    given('一格 0.05 秒的遊戲，招待單走到哪由時間決定：2 秒後拿料、9 秒放到出餐口、12 秒端起、19 秒放下', (w) => {
      // (each frame asks again for whatever its time has come, as the game's loops do)
      w.play = (speed: number) => {
        const t = newTreat(7, 2, 'Hiyayakko'), b: Books = { cost: 0, stock: 5 }
        let back = GIVEN.side.told, frames = 0
        for (let at = 0; at < 30; at += 0.05 * speed) {
          frames++
          if (at >= 2) cook(t, b)
          if (at >= 9) setOut(t)
          if (at >= 12) carryOut(t, 'ren')
          if (at >= 19) back += handOver(t)
        }
        return { back, ...b, stage: t.stage, frames }
      }
    })
    when('各跑一遍', (w) => { w.runs = [1, 2, 3].map((s) => w.play(s)) })
    then('都送到', (w) => { for (const r of w.runs) expect(r.stage).toBe('served') })
    and('耐心都剛好補 50%', (w) => { for (const r of w.runs) expect(r.back).toBeCloseTo(0.5) })
    and('成本都只記一次', (w) => { for (const r of w.runs) expect([r.cost, r.stock]).toEqual([8, 4]) })
  })

  scenario('打烊時還沒送到的單全部收掉，還沒動手的不扣錢', ({ given, when, then, and }) => {
    given('打烊前三張招待單：排著的、在出餐口的、已經送到的', (w) => {
      w.b = { cost: 0, stock: 5 }
      const queued = newTreat(7, 2, 'Hiyayakko'), ready = newTreat(8, 3, 'Edamame'), served = newTreat(9, 4, 'Tsukemono')
      cook(ready, w.b); setOut(ready)
      cook(served, w.b); setOut(served); carryOut(served, 'ren'); handOver(served)
      w.all = [queued, ready, served]
    })
    when('關店', (w) => { w.dropped = w.all.map((t: Treat) => letGo(t)) })
    then('收掉的是還沒送到的兩張', (w) => { expect(w.dropped).toEqual([true, true, false]) })
    and('成本只算動過手的兩份', (w) => { expect(w.b).toEqual({ cost: 16, stock: 3 }) })
    and('隔天一張也不剩', (w) => { expect(w.all.some((t: Treat) => treatOn(t))).toBe(false) })
  })
})

feature('小孩的「給飲料」（第 1293 項的流程照舊，第 2023 項：按下去就有反應）', () => {
  /** child 12 sat at the bar, told to take a drink: what's given back as it's pressed */
  const told = (w: Record<string, any>) => {
    w.back = 0
    CALM_ASK.used.clear(); CALM_ASK.treats.clear()
    w.took = []
    CALM_ASK.give = (_id, share) => { w.back += share; return share }
    CALM_ASK.onTreat = (_id, drink) => { w.took.push(drink) }
    Object.assign(CALM_FLOOR, { seat: (id: number) => (id === 12 ? 3 : -1), here: (id: number) => id === 12 && !w.left })
    w.pressed = pressCalm(12, 'drink')
  }
  /** it, `ms` after now */
  const later = (ms: number) => calmRound(performance.now() + ms)

  scenario('按下去，去冰箱拿到', ({ given, when, then, and }) => {
    given('小孩等得不耐煩，按「給飲料」', told)
    then('當下就在進行，耐心補 50%，他等著起身去拿', (w) => { expect(w.pressed).toBe(true); expect(calmKind(12)).toBe('drink'); expect(w.back).toBeCloseTo(0.5); expect(CALM_ASK.treats.has(12)).toBe(true) })
    and('再按一次沒有用，不會補兩次', (w) => { expect(pressCalm(12, 'drink')).toBe(false); expect(w.back).toBeCloseTo(0.5) })
    when('走到冰箱的路上', () => { later(20000) })
    then('還在進行', () => { expect(calmKind(12)).toBe('drink') })
    when('手伸進冰箱，拿到一瓶養樂多', () => { kidDrink(12, 'yakult'); later(100) })
    then('完成，等一下就收起來，耐心不再多補', (w) => { expect(calmKind(12)).toBeNull(); later(3000); expect(w.back).toBeCloseTo(0.5) })
    and('那一瓶記成店裡招待，一次', (w) => { expect(w.took).toEqual(['yakult']) })
  })
  scenario('走到冰箱前，最後一瓶剛被別人拿走', ({ given, when, then, and }) => {
    given('按了「給飲料」，他走到冰箱前', (w) => { told(w); later(8000) })
    when('手伸進去，什麼都沒有', () => { kidDrink(12, null) })
    then('「去冰箱拿」馬上收起來，不會掛在頭上', () => { expect(calmKind(12)).toBeNull() })
    and('沒有拿到，店裡不記成本', (w) => { expect(w.took).toEqual([]) })
  })
  scenario('還沒去拿就走了', ({ given, when, then, and }) => {
    given('按了「給飲料」', told)
    when('他跟家人先走了', (w) => { w.left = true; later(100) })
    then('收起來', () => { expect(calmKind(12)).toBeNull() })
    and('冰箱那一瓶不再留給他', () => { expect(CALM_ASK.treats.has(12)).toBe(false) })
  })
})

feature('送小菜按下去以後（第 2023 項，審查 12-28 補的）', () => {
  const names = (id: string) => ({ Hiyayakko: { zh: '冷豆腐', ja: '冷奴', en: 'Chilled Tofu' }, MisoSoup: { zh: '味噌湯', ja: '味噌汁', en: 'Miso Soup' } })[id]!
  const side = (id: string) => ({ entry: { parts: [{ id }] }, cost: 8, price: 180, names: names(id), take: {} }) as unknown as CalmSide
  /** customer 7 sat at the bar, `dish` theirs for the asking while there's any (`w.stock`): what's given back, what's taken out of stock */
  const sat = (w: Record<string, any>, dish: string) => {
    calmShut()
    Object.assign(w, { back: [], took: 0, stock: 1 })
    KITCHEN.want = []; BOWLS.want = []
    CALM_ASK.used.clear(); CALM_ASK.treats.clear()
    CALM_ASK.give = (_id, share) => { if (share > 0) w.back.push(share); return share }
    CALM_ASK.sideNow = () => side(dish)
    CALM_ASK.takeSide = () => (w.stock > 0 ? (w.stock--, w.took++, side(dish)) : null)
    CALM_ASK.onSide = () => {}
    Object.assign(CALM_FLOOR, { seat: (id: number) => (id === 7 ? 3 : -1), here: (id: number) => id === 7, fed: () => false, soup: () => false })
  }
  scenario('答應了以後賣光，又補了貨：可以再送，答應的那一半只補一次', ({ given, when, then, and }) => {
    given('按了送冷豆腐，補了 25%', (w) => { sat(w, 'Hiyayakko'); w.first = pressCalm(7, 'side'); expect(w.back).toEqual([0.25]) })
    when('廚師要拿料時已經賣光', (w) => { w.stock = 0; expect(treatTake(KITCHEN.want.shift()!, 'sous')).toBe(false) })
    then('收起來，還可以再送', () => { expect(calmKind(7)).toBeNull() })
    when('補了貨，再按一次', (w) => { w.stock = 1; w.again = pressCalm(7, 'side') })
    then('真的又做一份，但答應的 25% 不再補', (w) => { expect(w.again).toBe(true); expect(KITCHEN.want.map((x) => x.guest)).toEqual([7]); expect(w.back).toEqual([0.25]) })
    when('做好，端到面前', (w) => { expect(treatTake(KITCHEN.want.shift()!, 'sous')).toBe(true); treatServed(7, 'ren'); w.end = [...w.back] })
    then('端到的 25% 照補，前後加起來就是 50%', (w) => { expect(w.end).toEqual([0.25, 0.25]) })
    and('庫存只少一份', (w) => { expect(w.took).toBe(1) })
  })
  scenario('菜單上只有味噌湯可以送：排進盛湯的單子最前面，不是廚房的爐台', ({ given, when, then, and }) => {
    given('別的客人的白飯還沒盛，按了送味噌湯', (w) => { sat(w, 'MisoSoup'); BOWLS.want = [{ guest: 3, rice: true, soup: false }]; pressCalm(7, 'side') })
    then('先盛他的湯，再盛別人的飯', () => { expect(BOWLS.want.map((x) => [x.guest, x.soup, !!x.treat])).toEqual([[7, true, true], [3, false, false]]); expect(KITCHEN.want).toEqual([]) })
    when('他先走了', () => { Object.assign(CALM_FLOOR, { here: () => false }); calmRound(performance.now() + 100) })
    then('他那一碗收掉，別人的還在', () => { expect(BOWLS.want.map((x) => x.guest)).toEqual([3]) })
    and('沒有動到庫存', (w) => { expect(w.took).toBe(0) })
  })
  scenario('端上去時說的話，看他自己點的來了沒有', ({ then, and }) => {
    const d = names('Hiyayakko'), stopgap = /墊|先|お先|先に|while you wait/
    then('點的還沒來：先墊墊肚子', () => { expect(calmSideLines(d, 'first').zh.join()).toMatch(/墊墊肚子/) })
    and('點的已經在桌上、或同一趟一起端來：不說「先墊墊肚子」，三種語言都是', () => {
      for (const when of ['after', 'with'] as const) for (const l of ['zh', 'ja', 'en'] as const) for (const s of calmSideLines(d, when)[l]) expect(s, s).not.toMatch(stopgap)
    })
    and('每一句都說得出是哪一道、是店裡請的', () => {
      const free = { zh: /招待|請的/, ja: /サービス|お店から/, en: /on the house|on us/ }
      for (const when of ['first', 'after', 'with'] as const) for (const l of ['zh', 'ja', 'en'] as const) for (const s of calmSideLines(d, when)[l]) { expect(s).toMatch(free[l]); expect(s.toLowerCase()).toContain(d[l].toLowerCase()) }
    })
  })
})

feature('誰去招呼（第 2023 項：離他最近、手上有空的人）', () => {
  const who = (list: Free[]) => whoGreets(list)?.id
  scenario('最近、手上有空的那一位', ({ then, and, but }) => {
    then('外場就在旁邊、手上空著：外場', () => { expect(who([{ id: 'owner', far: 3, free: true }, { id: 'ren', far: 1, free: true }])).toBe('ren') })
    and('差不多遠時是老闆', () => { expect(who([{ id: 'owner', far: 2.4, free: true }, { id: 'ren', far: 1.8, free: true }])).toBe('owner') })
    but('老闆手上正忙：換最近有空的人', () => { expect(who([{ id: 'owner', far: 1, free: false }, { id: 'ren', far: 4, free: true }])).toBe('ren') })
    and('大家都在忙：最近的那位一邊做一邊應一聲', () => { expect(who([{ id: 'owner', far: 3, free: false }, { id: 'ren', far: 1.2, free: false }])).toBe('ren') })
    and('店裡一個人都沒有：沒有人', () => { expect(whoGreets([])).toBeNull() })
  })
})

feature('招待那一盤端得快（第 2023 項：快做好的時候，手上沒事的外場先等著它）', () => {
  const now = { due: 5 as number | null, waited: false, taken: false }
  scenario('一位外場忙完手上的事，廚房正在做招待的那一盤', ({ then, and, but }) => {
    then('再 5 秒就好、手邊只剩洗碗收桌：站著等它', () => { expect(standsBy(now)).toBe(true) })
    and('已經放在出餐檯上：馬上去端，不先做別的', () => { expect(standsBy({ ...now, due: 0 })).toBe(true) })
    but('還要很久，或還沒有人開始做：先去忙自己的', () => { expect(standsBy({ ...now, due: STANDS_BY.chores + 1 })).toBe(false); expect(standsBy({ ...now, due: null })).toBe(false) })
    and('別的客人的菜等著端：先端那一盤', () => { expect(standsBy({ ...now, waited: true })).toBe(false) })
    but('招待的只差兩秒：等一下再一起忙', () => { expect(standsBy({ ...now, due: 2, waited: true })).toBe(true) })
    and('另一位外場手上也空著：一個人等就好', () => { expect(standsBy({ ...now, taken: true })).toBe(false) })
  })
  scenario('廚師同時被爐火叫：先做招待的，除非火快滅了或太旺', ({ then, and, but }) => {
    then('火還夠烤，只是該加炭了：先做招待的那一盤', () => { expect(beforeFire('coal', false)).toBe(true) })
    and('灰等一下再撥', () => { expect(beforeFire('tidy', false)).toBe(true); expect(beforeFire('tidy', true)).toBe(true) })
    and('爐火沒有事：當然先做', () => { expect(beforeFire(null, false)).toBe(true) })
    but('炭快燒完、烤不動了：先加炭', () => { expect(beforeFire('coal', true)).toBe(false) })
    and('火太旺：先潑水，不然東西會焦', () => { expect(beforeFire('water', false)).toBe(false); expect(beforeFire('water', true)).toBe(false) })
  })
  scenario('砧板前暫時有人：站著等一下，不先去做別的菜', ({ then, but }) => {
    then('剛開始等、等了幾秒：繼續等', () => { expect(waitsForPlace(0.5)).toBe(true); expect(waitsForPlace(PLACE_WAIT)).toBe(true) })
    but('等太久，或根本不用等：做別的', () => { expect(waitsForPlace(PLACE_WAIT + 0.5)).toBe(false); expect(waitsForPlace(0)).toBe(false) })
  })
  scenario('做的人、端的人走得快一點，不是用跑的', ({ given, when, then, and }) => {
    given('手上有了招待的那一盤，過一秒；送到以後，再過一秒', (w) => {
      w.at = [0]
      for (let k = 0; k < 120; k++) w.at.push(hasteOf(w.at[k], k < 60, 1 / 60))
    })
    when('平常的步調、尖峰的步調', (w) => { w.easy = w.at.map((k: number) => hastePace(1, k)); w.rush = w.at.map((k: number) => hastePace(1.5, k)) })
    then('平常時快兩成五，尖峰時再快一點，但有個上限', (w) => { expect(Math.max(...w.easy)).toBeCloseTo(HASTE_PACE); expect(Math.max(...w.rush)).toBeCloseTo(HASTE_MOST) })
    and('慢慢加快、慢慢放慢，不會一步就變', (w) => { for (let k = 1; k < w.at.length; k++) expect(Math.abs(w.easy[k] - w.easy[k - 1])).toBeLessThan(0.01) })
    and('送到以後回到原來的步調', (w) => { expect(w.easy.at(-1)).toBe(1); expect(w.rush.at(-1)).toBe(1.5) })
    and('本來就更快的不會變慢，睡著的還是不動', () => { expect(hastePace(1.9, 1)).toBe(1.9); expect(hastePace(0, 1)).toBe(0) })
  })
  scenario('出餐檯上有好幾盤，同一個托盤先放下招待的', ({ given, when, then }) => {
    given('檯上有 3 號座的薯條，已經被端起的 1 號座的白飯', (w) => { w.set = [{ guest: 1, id: 'Rice' }, { guest: 3, id: 'Fries' }] as Want[] })
    when('招待 7 號客人的冷豆腐放上去', (w) => { queueTreat(w.set as Want[], { guest: 7, id: 'Hiyayakko', treat: true }) })
    then('招待的排在最前面', (w) => { expect((w.set as Want[]).map((x) => x.guest)).toEqual([7, 1, 3]) })
  })
  scenario('大約還要幾秒，看廚房走到哪一步', ({ then, and }) => {
    then('走過去、做、端到出餐檯、放下，一步比一步近', () => {
      const all = [treatDue('to', 2, 6), treatDue('made', 0, 6), treatDue('made', 0, 1), treatDue('over', 1, 0), treatDue('down', 0, 0)] as number[]
      for (let k = 1; k < all.length; k++) expect(all[k]).toBeLessThan(all[k - 1])
    })
    and('還沒有人動手：不知道', () => { expect(treatDue(null, 0, 0)).toBeNull() })
  })
})

feature('安撫看得到（第 2023 項：臉色跟著好起來、鞠躬有節奏、單子寫招待）', () => {
  scenario('道歉：外場過去；沒人有空由老闆在原位鞠躬；客人不在座位上就等他回來', ({ then, and, but }) => {
    const now = { away: false, waited: 0, ownerIdle: true, anyFree: true }
    then('有外場空著：外場過去', () => { expect(sorryBy(now)).toBe('floor') })
    and('外場都在忙：老闆馬上在原位鞠躬', () => { expect(sorryBy({ ...now, anyFree: false })).toBe('owner') })
    and('說有空卻三秒了還沒動身：也由老闆來', () => { expect(sorryBy({ ...now, waited: 3000 })).toBe('owner') })
    and('老闆手上也放不下，等了 15 秒：最近的人喊一句', () => { expect(sorryBy({ ...now, ownerIdle: false, anyFree: false, waited: 15000 })).toBe('call') })
    but('客人去拿飲料、上廁所：誰都不對空椅子鞠躬', () => { for (const waited of [0, 3000, 20000]) expect(sorryBy({ ...now, away: true, anyFree: false, waited })).toBe('nobody') })
  })

  scenario('安撫完臉色真的變好', ({ then, and, but }) => {
    then('氣炸了的人被道歉：變成面無表情，不會一下子就笑', () => { expect(easedFace('rage', EASED_STEPS.sorry)).toBe('flat') })
    and('不高興的人被道歉、被送小菜：笑了', () => { expect(easedFace('cross', EASED_STEPS.sorry)).toBe('smile'); expect(easedFace('cross', EASED_STEPS.side)).toBe('smile') })
    and('不高興的人被招呼一聲：緩和一格', () => { expect(easedFace('cross', EASED_STEPS.greet)).toBe('flat') })
    and('哭喪著臉的也一樣', () => { expect(easedFace('sad', EASED_STEPS.sorry)).toBe('smile') })
    but('本來就吃得很開心的不變', () => { expect(easedFace('love', EASED_STEPS.side)).toBe('love') })
    and('還沒擺臉色的：給一個笑容', () => { expect(easedFace(null, EASED_STEPS.greet)).toBe('smile') })
  })

  scenario('鞠躬：先開口、手收到身前，彎下去停一下，再慢慢直起來', ({ then, and }) => {
    then('開口的時候還站直', () => { expect(bowAt(0.2)).toBe(0); expect(claspAt(BOW.clasp)).toBe(1) })
    and('彎到底停住 0.9 秒，大約三十度', () => {
      for (const t of [0, 0.3, 0.6, BOW.held]) expect(bowAt(BOW.from + BOW.down + t * 0.999)).toBeCloseTo(1)
      expect((BOW_OVER * 180) / Math.PI).toBeCloseTo(30, 0)
    })
    and('直起來比彎下去慢', () => { expect(BOW.up).toBeGreaterThan(BOW.down) })
    and('中間不會跳（每一格 1/60 秒最多動 6%）', () => {
      for (let t = 0, was = 0; t <= BOW_LEN; t += 1 / 60) { const k = bowAt(t); expect(Math.abs(k - was)).toBeLessThan(0.06); was = k }
    })
    and('停完客人才消氣，整個鞠躬不到三秒', () => { expect(BOW_TAKEN).toBeLessThan(BOW_LEN); expect(BOW_LEN).toBeLessThan(3) })
    and('做完手放開、人站直', () => { expect(bowAt(BOW_LEN)).toBe(0); expect(claspAt(BOW_LEN)).toBe(0) })
  })

  scenario('廚房的單子寫「招待」和座位', ({ given, then, and }) => {
    given('3 號座的招待單', (w) => { w.t = { id: -9, kind: 'treat', seat: 3, lines: [], minute: 1140 } as unknown as Ticket })
    then('標題是 招待・3 號座', (w) => { expect(ticketTitle(w.t, 'zh')).toBe('招待・3 號座') })
    and('單頭短短的，三種語言都有座位號', (w) => { for (const l of ['zh', 'ja', 'en'] as const) { expect(ticketHead(w.t, l)).toContain('3'); expect(ticketHead(w.t, l).length).toBeLessThanOrEqual(8) } })
  })
})
