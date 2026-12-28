// (item 2032) A day with the market in it as the app runs it (app/domains/market: its look once a second, the time skipped over), the clock moving the ride and the meals on: no page, no 3D.
// What an independent read of it found on 12-28, each as it should be.
import { afterAll, beforeAll, expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { useMarket } from '@/app/domains/market'
import { linesFor, OPEN_HOME } from '@/data/commuteLines'
import { DISHES } from '@/data/menu'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { CANDIDATES } from '@/game/staff/hiring'
import { heardBy, ownerHears } from '@/game/staff/hearers'
import { HOME_BEFORE } from '@/game/stock/marketStalls'
import { noTrip, type Catch } from '@/game/stock/marketTrip'
import { asKept, emptyBox, readBox } from '@/game/stock/specialCatch'
import { OPEN_AT } from '@/game/world/hours'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { forceSky } from '@/game/world/weather'
import { BOSS_AWAY, HOME_VISIT } from '@/shops/grill/bar'
import { SCOOTER } from '@/shops/grill/guestbar/scooterNow'
import { atMarket, gone, MARKET, onTheRoad } from '@/shops/grill/stock/marketNow'
import { canUse, mealHurried, openScooterCard, SPECIAL } from '@/shops/grill/stock/specialNow'
import { getClock, setClock } from '@/ui/kit/clockStore'

// (the hook run with no component round it: its effects at once, their clean-ups kept till the next shop's)
const OFFS = vi.hoisted(() => [] as (() => void)[])
vi.mock('react', async (real) => ({
  ...(await real<object>()),
  useRef: (v: unknown) => ({ current: v }),
  useEffect: (f: () => unknown) => { const off = f(); if (typeof off === 'function') OFFS.push(off as () => void) },
}))
beforeAll(() => { vi.useFakeTimers(); Object.assign(globalThis, { window: globalThis }) })
afterAll(() => { for (const off of OFFS.splice(0)) off(); forceSky(null); vi.useRealTimers() })

const at = (day: number, h: number, m = 0) => setClock({ day, minute: h * 60 + m })
/** so many minutes of the clock, a second each */
function run(minutes: number, each?: () => void) {
  for (let i = 0; i < minutes; i++) {
    const c = getClock(), m = c.minute + 1
    setClock(m >= 1440 ? { day: c.day + 1, minute: 0 } : { day: c.day, minute: m })
    each?.()
    vi.advanceTimersByTime(1000)
  }
}
const CREW = Object.values(CANDIDATES).flat().slice(0, 3).map((w) => w.id)
/** a shop at that time of a fine day, nothing in its ice and nobody in but him: its log, its stock, when it opened of itself */
function shop(day: number, h: number, m = 0, stock: Record<string, number> = {}) {
  for (const off of OFFS.splice(0)) off()
  vi.clearAllTimers()
  Object.assign(MARKET, { trip: noTrip(), seenAt: -Infinity })
  Object.assign(SPECIAL, { kept: { box: emptyBox(), up: null, vigor: 0, had: [], book: {}, misses: 0, run: 0, fedOn: -1, flag: false }, ask: null, card: null, meal: null, opens: false, shows: 0, seenAt: -Infinity })
  Object.assign(SHOP, { open: false, closing: false })
  Object.assign(HOME_VISIT, { on: false })
  Object.assign(BOSS_AWAY, { on: false, rule: true })
  Object.assign(BOSS_BODY, { bed: 'off', fatigue: 0 })
  ON_DUTY.in.clear(); ON_DUTY.out.clear()
  forceSky('clear')
  at(day, h, m)
  const log: string[] = [], opened: number[] = [], stockRef = { current: { ...stock } }, st = { ai: false }
  const shift = { current: (d: Record<string, number>) => { stockRef.current = { ...stockRef.current }; for (const [k, n] of Object.entries(d)) stockRef.current[k] = Math.max(0, (stockRef.current[k] ?? 0) + n) } }
  let hired: Record<string, Record<string, { bond: number }>> = { grilledfish: Object.fromEntries(CREW.map((id) => [id, { bond: 50 }])) }
  const menu = DISHES[0].items.slice(0, 30).map((it) => ({ key: it.id, shop: 'grilledfish', name: it.name, ja: it.ja ?? it.name, price: it.price, parts: [{ id: it.id, dabs: [], name: it.name, ja: it.name }] }))
  useMarket({ lang: 'zh', say: () => {}, talk: (_: string, t: string) => log.push(t) } as never, { book: () => {}, menuBy: { grilledfish: menu } } as never,
    { get ai() { return st.ai }, auto: false, setAi: () => { opened.push(getClock().minute); st.ai = true; SHOP.open = true }, setHired: (f: (x: typeof hired) => typeof hired) => { hired = f(hired) } } as never,
    { active: 0, openFresh: () => {}, sellable: () => true, shiftStockRef: shift, stock: {}, stockRef } as never, { sayStaff: { current: () => {} } } as never,
    { hiredNow: { get current() { return hired } }, pairsNow: { current: {} }, setPairs: () => {} } as never, { cashNow: { current: 200000 } } as never)
  return { log, opened, has: (id: string) => stockRef.current[id] ?? 0 }
}
const KARASUMI: Catch = { id: 'Karasumi', kg: 0.4 }
/** he's put his crate down with it */
const brings = (fish: Catch) => MARKET.into({ goods: {}, special: fish, paid: 0 })
const use = (how: 'self' | 'treat' | 'special') => SPECIAL.app!.use(how)
const said = (log: readonly string[], word: string) => log.filter((x) => x.includes(word)).length

feature('有市集的一天：什麼時候說要去、同一尾魚只用一次、跳過一天也不會少（第 2032 項）', () => {
  scenario('老闆在二樓陪員工、被拎著走的時候，不說要去市集；空下來才去，太晚那天就不去', ({ given, when, then }) => {
    given('好天氣的早上十點，該去市集的日子，老闆在二樓陪他們喝茶', (w) => { w.s = shop(20, 10); HOME_VISIT.on = true })
    when('過了四十分鐘', () => run(40))
    then('他還在樓上，沒有說要騎車出門；點機車，說他正在忙', (w) => {
      expect(atMarket()).toBe(false)
      expect(said(w.s.log, '騎車去市集')).toBe(0)
      expect(SPECIAL.app!.why()).toBe('busy')
    })
    when('下樓了，但是正被拎在手上', () => { HOME_VISIT.on = false; BOSS_AWAY.on = true; run(3) })
    then('還是不說', (w) => { expect(atMarket()).toBe(false); expect(said(w.s.log, '騎車去市集')).toBe(0) })
    when('放下來，回到爐子前', () => { BOSS_AWAY.on = false; run(2) })
    then('這才說要去，騎車出門', (w) => { expect(atMarket()).toBe(true); expect(said(w.s.log, '騎車去市集')).toBe(1) })
    when('另一天，他到十一點半才下樓：再去，整理爐子前就回不來', (w) => { w.s = shop(20, 10); HOME_VISIT.on = true; run(90); HOME_VISIT.on = false; run(80) })
    then('那天就不去了，整個下午都在店裡', (w) => { expect(atMarket()).toBe(false); expect(MARKET.trip.day).toBe(-1); expect(said(w.s.log, '騎車去市集')).toBe(0) })
  })

  scenario('出門被耽擱，照片也等他真的到了市集才來，照樣有二十分鐘可以選，開店前一定到家', ({ given, when, then, and }) => {
    // (as it's drawn: him seen to at every step of it, `held` minutes till he's out of sight down the road)
    const leaves = (held: number) => run(held, () => { MARKET.seenAt = performance.now() })
    for (const [held, why] of [[25, '戴安全帽、牽車、騎出去，畫面上要二十五分'], [48, '手上的事忙完才走，拖了四十八分']] as const) {
      given(`下午兩點十五分出門，${why}`, (w) => { w.s = shop(20, 14, 15); SPECIAL.app!.send(); leaves(held); gone() })
      when('他騎出去一分鐘', (w) => { run(1); w.early = SPECIAL.ask!.shown; run(5) })
      then('照片還沒到，再過幾分鐘才傳來', (w) => { expect(w.early).toBe(0); expect(SPECIAL.ask!.shown).toBeGreaterThan(0); expect(MARKET.trip.phase).toBe('away') })
      and('不理它，十五分鐘後還可以選', () => { run(15); expect(MARKET.trip.phase).toBe('away'); expect(SPECIAL.ask?.shut).toBe(false) })
      and(`之後他自己決定，開店前 ${HOME_BEFORE} 分鐘以上到家`, (w) => { while (atMarket() && getClock().minute < OPEN_AT) run(1); expect(getClock().minute).toBeLessThanOrEqual(OPEN_AT - HOME_BEFORE); expect(said(w.s.log, '市集採買：')).toBe(1) })
    }
  })

  scenario('同一尾魚只用一次：說了自己吃，就不能再掛出去賣', ({ given, when, then, and }) => {
    given('早上十點，老闆帶回一副 400 公克的烏魚子', (w) => { w.s = shop(20, 10); brings(KARASUMI) })
    when('按「自己吃」，他還沒走到冰盒', (w) => { w.no = use('self') })
    then('答應了，另外兩個馬上不能按', (w) => {
      expect(w.no).toBeNull(); expect(SPECIAL.meal!.step).toBe('fetch')
      expect(SPECIAL.kept.box.eating).toBe('self')
      expect(canUse('treat')).toBe('gone'); expect(canUse('special')).toBe('gone')
    })
    and('硬按「當日限定」也掛不上去，庫存沒有多出五份', (w) => { expect(use('special')).toBe('gone'); expect(SPECIAL.kept.up).toBeNull(); expect(w.s.has('Karasumi')).toBe(0) })
    when('過了一小時', () => run(60))
    then('吃掉了，精神上限加三，什麼都沒剩', (w) => { expect(SPECIAL.kept.vigor).toBe(3); expect(SPECIAL.kept.box.fish).toBeNull(); expect(SPECIAL.kept.up).toBeNull(); expect(w.s.has('Karasumi')).toBe(0) })
  })

  scenario('他還沒拿出魚就開店了：魚留在冰盒，收店後照說好的吃，只吃一次', ({ given, when, then }) => {
    given('兩點按了「自己吃」，馬上就開店', (w) => { w.s = shop(20, 14); brings(KARASUMI); use('self'); SHOP.open = true; mealHurried() })
    then('魚還在冰盒，記得是要自己吃', () => { expect(SPECIAL.meal).toBeNull(); expect(SPECIAL.kept.box).toMatchObject({ fish: KARASUMI, use: 'self', eating: null }) })
    when('半夜兩點半收店，最後一位客人走了', () => { at(21, 2, 30); SHOP.open = false; SPECIAL.app!.lastOut(); run(60) })
    then('他吃掉了，精神上限加三', (w) => { expect(SPECIAL.kept.vigor).toBe(3); expect(SPECIAL.kept.box.fish).toBeNull(); expect(w.s.has('Karasumi')).toBe(0) })
  })

  scenario('三個按鈕選了一個，另外兩個馬上不能按；同一個再按一次才能改', ({ given, when, then, and }) => {
    given('四點二十分才帶回來，自己吃要等收店後', (w) => { w.s = shop(20, 16, 20); brings(KARASUMI); expect(use('self')).toBeNull(); expect(SPECIAL.meal).toBeNull() })
    then('另外兩個不能按，硬按也沒有用', (w) => {
      expect(canUse('treat')).toBe('chosen'); expect(canUse('special')).toBe('chosen')
      expect(use('special')).toBe('chosen'); expect(SPECIAL.kept.up).toBeNull(); expect(w.s.has('Karasumi')).toBe(0)
    })
    when('再按一次「自己吃」', () => { use('self') })
    then('取消了，三個都能按', () => { expect(SPECIAL.kept.box.use).toBeNull(); for (const u of ['self', 'treat', 'special'] as const) expect(canUse(u)).toBeNull() })
    when('改成「當日限定」', () => { use('special') })
    then('掛出五份，另外兩個不能按', (w) => { expect(SPECIAL.kept.up!.left).toBe(5); expect(w.s.has('Karasumi')).toBe(5); expect(canUse('self')).toBe('chosen'); expect(canUse('treat')).toBe('chosen') })
    and('開店前再按一次就撤下來，庫存也收回去，魚還在冰盒', (w) => { use('special'); expect(SPECIAL.kept.up).toBeNull(); expect(w.s.has('Karasumi')).toBe(0); expect(SPECIAL.kept.box.fish).toEqual(KARASUMI) })
    and('開店以後就撤不下來', () => { use('special'); SHOP.open = true; expect(use('special')).toBe('open'); expect(SPECIAL.kept.up!.left).toBe(5) })
  })

  scenario('點門口的機車就跳出市集卡，指著它說得出現在能不能去', ({ given, then }) => {
    given('好天氣的早上十一點', (w) => { w.s = shop(20, 11) })
    then('點下去是市集卡，提示是去市集採買', () => { expect(SCOOTER.click).toBe(openScooterCard); SCOOTER.click!(); expect(SPECIAL.card).toBe('scooter'); expect(SCOOTER.tip!('zh')).toBe('機車・去市集採買') })
  })

  scenario('他在外面時按過開店：等他進門才開，也不會早於四點半；跳到下一天就不算數', ({ given, when, then }) => {
    const out = (due: [number, number]) => { MARKET.trip = { phase: 'away', day: 20, since: 20 * 1440 + 15 * 60, due: 20 * 1440 + due[0] * 60 + due[1], crate: null } }
    given('四點三十一分，他還在回來的路上，按了開店', (w) => { w.s = shop(20, 16, 31); out([16, 32]); SPECIAL.opens = true })
    when('他進門，放好東西；帶回特殊的魚，店再等一下讓人決定', () => run(50))
    then('店就開了', (w) => { expect(w.s.opened).toHaveLength(1); expect(w.s.opened[0]).toBeGreaterThanOrEqual(OPEN_AT) })
    given('按了開店以後，直接跳到下一個營業日的十二點半', (w) => { w.s = shop(20, 16, 31); out([16, 50]); SPECIAL.opens = true; at(21, 12, 30) })
    when('他騎車回來，過了四點半', () => run(285))
    then('沒有自己開店：昨天說的不算數', (w) => { expect(SPECIAL.opens).toBe(false); expect(w.s.opened).toEqual([]) })
  })

  scenario('掛了當日限定，那晚沒開店：隔天他自己吃掉，日誌說一聲，不會憑空不見', ({ given, when, then }) => {
    for (const [how, on] of [['跳到下一個營業日', () => at(21, 12, 30)], ['時間慢慢過到隔天早上', () => run(16 * 60)]] as const) {
      given('下午三點半掛了五份烏魚子，那晚沒開店', (w) => { w.s = shop(20, 15, 30); brings(KARASUMI); use('special'); expect(w.s.has('Karasumi')).toBe(5) })
      when(how, on)
      then('撤下了，庫存沒有剩；他吃掉了，精神上限加三，日誌有一行', (w) => {
        expect(SPECIAL.kept.up).toBeNull(); expect(w.s.has('Karasumi')).toBe(0)
        expect(SPECIAL.kept.vigor).toBe(3); expect(SPECIAL.kept.book.Karasumi!.how).toBe('self'); expect(said(w.s.log, '老闆吃了烏魚子')).toBe(1)
      })
    }
  })

  scenario('他還在外面就跳到下一天：昨天那尾他自己吃掉，不會被今天的蓋掉', ({ given, when, then, and }) => {
    given('四點多他正帶著烏魚子騎回來', (w) => { w.s = shop(20, 16, 5); MARKET.trip = { phase: 'coming', day: 20, since: 20 * 1440 + 963, due: 20 * 1440 + 963, crate: { goods: { Aji: 3 }, special: KARASUMI, paid: 5000 } } })
    when('直接跳到下一個營業日的十二點半', () => at(21, 12, 30))
    then('竹筴魚進了庫存；烏魚子算昨天的，他吃掉了，魚拓也寫昨天', (w) => {
      expect(w.s.has('Aji')).toBe(3)
      expect(SPECIAL.kept.vigor).toBe(3); expect(SPECIAL.kept.book.Karasumi).toMatchObject({ day: 20, how: 'self' }); expect(said(w.s.log, '老闆吃了烏魚子')).toBe(1)
    })
    and('不會叫人去點一個已經空了的冰盒', (w) => { expect(SPECIAL.kept.box.fish).toBeNull(); expect(said(w.s.log, '點冰盒決定')).toBe(0) })
  })

  scenario('烤到一半頁面重開：魚放回冰盒，再說一次要怎麼用，不會少一尾也不會多一份', ({ given, when, then, and }) => {
    given('早上十點說了自己吃，他已經拿去烤了', (w) => { w.s = shop(20, 10); brings(KARASUMI); use('self'); run(6); expect(SPECIAL.meal!.step).toBe('grill'); expect(SPECIAL.kept.box.fish).toBeNull(); expect(w.s.has('Karasumi')).toBe(1) })
    when('照存檔重新開頁', (w) => {
      const box = readBox(JSON.parse(JSON.stringify(asKept(SPECIAL.kept.box, SPECIAL.meal!.fish, 20))), 20)
      w.s = shop(20, 10, 6, { Karasumi: 1, Aji: 4 })
      SPECIAL.kept = { ...SPECIAL.kept, box }
    })
    then('魚在冰盒裡，還沒決定，三個都能按', () => { expect(SPECIAL.kept.box).toEqual({ fish: KARASUMI, day: 20, use: null, eating: null }); expect(canUse('special')).toBeNull() })
    and('火上那一份不算在庫存裡，別的食材不動', (w) => { expect(w.s.has('Karasumi')).toBe(0); expect(w.s.has('Aji')).toBe(4) })
    and('走到冰盒前就重開的也一樣：放回去，重新說', () => { expect(readBox({ fish: KARASUMI, day: 20, use: 'self', eating: 'self' }, 20)).toEqual({ fish: KARASUMI, day: 20, use: null, eating: null }) })
  })

  scenario('老闆還在路上，先到的員工不對著空店喊「老闆，我來上班囉」', ({ given, then, and }) => {
    given('他在市集，店裡沒有別人', (w) => { w.s = shop(20, 15); MARKET.trip = { phase: 'away', day: 20, since: 20 * 1440 + 860, due: 20 * 1440 + 960, crate: null } })
    then('沒有人聽見，說的是自言自語的那幾句', () => {
      const heard = heardBy(ownerHears(true, 0, onTheRoad()), 0)
      expect(heard).toBe('nobody')
      for (const l of ['zh', 'ja'] as const) for (const line of linesFor(OPEN_HOME, heard)[l]) expect(line).not.toMatch(/老闆|店長|大家/)
    })
    and('他在店門口牽車、提著箱子進門時，人就在，照樣打招呼', () => {
      for (const [phase, there] of [['leaving', true], ['away', false], ['coming', false], ['unloading', true], ['home', true]] as const) { MARKET.trip = { ...MARKET.trip, phase }; expect(ownerHears(true, 0, onTheRoad()), phase).toBe(there) }
    })
  })
})
