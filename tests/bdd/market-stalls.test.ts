// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食，有機會在市集採買到較划算or特殊的魚種」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { findItem } from '@/data/recipes'
import { SPECIAL_FISH, SPECIAL_IDS } from '@/data/specialFish'
import { FULL_LAST, PREP_FROM } from '@/game/kitchen/hearthPrep'
import { costOf } from '@/game/money/economy'
import { dayPrice } from '@/game/money/market'
import {
  allOf, cheapDay, crateOf, FISH_STALLS, freshWants, goesAt, hisPicks, HOME_BEFORE, LATEST, LOW_KINDS, MARKET_OPEN, missesAfter, NO_PICKS, OFF, offerOf, OWN_LATEST, picksCost, picksRoom, picksSave, RARE_ROOM, rideable, ROOM, spendMost,
  TRIP, wantsToGo, whyNoTrip, withGood, withPicks, withRare, type Offer,
} from '@/game/stock/marketStalls'
import { ageFresh, AGE_PER_GAME_MIN, fresherBy } from '@/game/stock/freshness'
import { lotGrades, settleLots, stalest, takeLots } from '@/game/stock/lots'
import { dateAt } from '@/game/world/clock'
import { OPEN_AT } from '@/game/world/hours'
import { weatherOf, type Weather } from '@/game/world/weather'

const DAYS = Array.from({ length: 420 }, (_, i) => i + 1)
const monthOf = (day: number) => dateAt({ day, minute: 14 * 60 }).getMonth() + 1
const FINE: Weather = { sky: 'clear', showers: [], hard: 0 }, h = (a: number, b = 0) => a * 60 + b
const ASK = { minute: h(14, 10), weather: FINE, open: false, away: false, been: false, fatigue: 20, busy: false }
/** the days he goes over a stretch, left to himself (`short`: whether the shop's short that day) */
function trips(days: readonly number[], short: (d: number) => boolean = () => false) {
  let last = -1, run = 0, misses = 0
  const known: string[] = []
  const out: { day: number; offer: Offer }[] = []
  for (const day of days) {
    if (!wantsToGo({ day, last, short: short(day), cheap: cheapDay(day), run }) || whyNoTrip({ ...ASK, minute: goesAt(day), weather: weatherOf(day) })) continue
    const offer = offerOf(day, monthOf(day), misses, known)
    misses = missesAfter(misses, offer)
    if (offer.special && !known.includes(offer.special.id)) known.push(offer.special.id)
    run = day - last === 1 ? run + 1 : 1
    last = day
    out.push({ day, offer })
  }
  return out
}

feature('老闆去市集：什麼時候去、攤上有什麼、買什麼回來（第 2032 項）', () => {
  scenario('好天氣、店沒開、趕得及才去；去不了說得出原因', ({ given, then, and }) => {
    given('晴天下午兩點十分，老闆有精神', (w) => { w.p = ASK })
    then('可以去', (w) => { expect(whyNoTrip(w.p)).toBeNull(); expect(whyNoTrip({ ...w.p, weather: { ...FINE, sky: 'cloudy' } })).toBeNull() })
    and('下雨、雷雨、颱風不騎車', (w) => {
      for (const sky of ['rain', 'thunder', 'typhoon'] as const) expect(whyNoTrip({ ...w.p, weather: { ...FINE, sky } })).toBe('rain')
    })
    and('多雲但路上會碰到陣雨也不騎；陣雨在晚上就不影響', () => {
      expect(rideable({ sky: 'cloudy', showers: [{ from: h(14, 40), to: h(15, 40) }], hard: 0.6 }, h(14, 10))).toBe(false)
      expect(rideable({ sky: 'cloudy', showers: [{ from: h(19), to: h(20) }], hard: 0.6 }, h(14, 10))).toBe(true)
    })
    and('市集還沒開、太晚、店開著、太累、手上有事、今天去過了，都不去', (w) => {
      expect(whyNoTrip({ ...w.p, minute: h(9, 30) })).toBe('early')
      expect(whyNoTrip({ ...w.p, minute: LATEST + 1 })).toBe('shut')
      expect(whyNoTrip({ ...w.p, open: true })).toBe('open')
      expect(whyNoTrip({ ...w.p, fatigue: 85 })).toBe('tired')
      expect(whyNoTrip({ ...w.p, busy: true })).toBe('busy')
      expect(whyNoTrip({ ...w.p, been: true })).toBe('been')
      expect(whyNoTrip({ ...w.p, away: true })).toBe('away')
    })
    and(`最晚出門那一趟，也在開店前 ${HOME_BEFORE} 分鐘到家`, () => { expect(LATEST + TRIP).toBeLessThanOrEqual(OPEN_AT - HOME_BEFORE); expect(LATEST).toBeGreaterThan(goesAt(3)) })
    and('（第 2025 項）被貓或拜神耽擱，最晚出門那一趟，回來也趕得及把爐子整套整理好', () => { expect(OWN_LATEST + TRIP).toBeLessThanOrEqual(FULL_LAST); expect(OWN_LATEST).toBeGreaterThan(goesAt(3) + 60) })
    and('（第 2025 項）自己去的那一趟在早上，整理爐子以前就回到家', () => {
      for (const day of DAYS) { expect(goesAt(day)).toBeGreaterThanOrEqual(MARKET_OPEN); expect(goesAt(day) + TRIP).toBeLessThanOrEqual(PREP_FROM) }
    })
  })

  scenario('平常大約隔天去一次；行情便宜或生鮮不夠，隔天也去；一週至少看得到三次', ({ given, then, and }) => {
    given('開店第一天在教玩家生火，第二天起才去', () => {
      expect(wantsToGo({ day: 1, last: -1, short: true, cheap: true })).toBe(false)
      expect(wantsToGo({ day: 2, last: -1, short: false, cheap: false })).toBe(true)
    })
    then('昨天剛去過，沒有特別的理由就休息一天', () => {
      expect(wantsToGo({ day: 5, last: 4, short: false, cheap: false, run: 1 })).toBe(false)
      expect(wantsToGo({ day: 6, last: 4, short: false, cheap: false, run: 1 })).toBe(true)
    })
    and('生鮮不夠、行情便宜，隔天也去；只為了便宜不會連去三天', () => {
      expect(wantsToGo({ day: 5, last: 4, short: true, cheap: false, run: 1 })).toBe(true)
      expect(wantsToGo({ day: 5, last: 4, short: false, cheap: true, run: 1 })).toBe(true)
      expect(wantsToGo({ day: 6, last: 5, short: false, cheap: true, run: 2 })).toBe(false)
    })
    and('照遊戲裡真的天氣算一整年，平均每週三次以上，沒有天天去', () => {
      const n = trips(DAYS).length / (DAYS.length / 7)
      expect(n).toBeGreaterThanOrEqual(3)
      expect(n).toBeLessThanOrEqual(5)
    })
  })

  scenario('每趟三到四攤：比平常便宜 15～40%，至少一半是魚，也比當天貨車的價錢便宜', ({ given, then, and }) => {
    given('一年裡的每一趟', (w) => { w.t = trips(DAYS) })
    then('三到四攤（特殊的魚算一攤），至少一半是魚，沒有兩攤一樣', (w) => {
      for (const { offer } of w.t as { offer: Offer }[]) {
        const all = offer.stalls.length + (offer.special ? 1 : 0)
        expect(all).toBeGreaterThanOrEqual(3); expect(all).toBeLessThanOrEqual(4)
        expect(offer.stalls.filter((s) => FISH_STALLS.includes(s.id)).length * 2).toBeGreaterThanOrEqual(offer.stalls.length)
        expect(new Set(offer.stalls.map((s) => s.id)).size).toBe(offer.stalls.length)
      }
    })
    and('每一攤都便宜 15～40%，而且比當天漁港的價錢低', (w) => {
      for (const { day, offer } of w.t as { day: number; offer: Offer }[]) for (const s of offer.stalls) {
        const it = findItem(DISHES[0], s.id)!
        expect(s.usual).toBeCloseTo(costOf(it), 5)
        expect(s.off).toBeGreaterThanOrEqual(OFF[0] - 0.02); expect(s.off).toBeLessThanOrEqual(OFF[1] + 0.02)
        expect(s.price).toBeLessThan(dayPrice(it, day))
      }
    })
    and('魚、貝、蔬菜都遇得到；秋刀魚只在秋天', (w) => {
      const seen = new Set((w.t as { offer: Offer }[]).flatMap((t) => t.offer.stalls.map((s) => s.id)))
      expect(seen.size).toBeGreaterThan(18)
      for (const id of ['Scallop', 'Squid', 'Aji', 'Tomato']) expect(seen.has(id), id).toBe(true)
      for (const { day, offer } of w.t as { day: number; offer: Offer }[]) if (offer.stalls.some((s) => s.id === 'Saury')) expect([8, 9, 10]).toContain(monthOf(day))
    })
    and('同一天問幾次都一樣', () => { expect(offerOf(12, 12, 1)).toEqual(offerOf(12, 12, 1)) })
  })

  scenario('特殊的魚：約三成；連三趟沒遇到，第四趟一定有；沒帶回過的比較容易遇到', ({ given, then, and }) => {
    given('一年裡的每一趟', (w) => { w.t = trips(DAYS) })
    then('平均三趟左右一次，不會連四趟都沒有', (w) => {
      const has = (w.t as { offer: Offer }[]).map((t) => !!t.offer.special)
      const share = has.filter(Boolean).length / has.length
      expect(share).toBeGreaterThan(0.3); expect(share).toBeLessThan(0.5)
      for (let i = 0; i + 4 <= has.length; i++) expect(has.slice(i, i + 4).some(Boolean)).toBe(true)
    })
    and('一尾都還沒帶回來過的，第一趟就有：馬上看得到冰盒跟三種用法', (w) => {
      expect((w.t as { day: number; offer: Offer }[])[0].offer.special).not.toBeNull()
      expect((w.t as { day: number; offer: Offer }[])[0].day).toBeLessThanOrEqual(5)
      for (const day of DAYS) expect(offerOf(day, monthOf(day), 0).special).not.toBeNull()
    })
    and('一年下來八種都遇得到，都在牠的季節裡', (w) => {
      const got = new Set<string>()
      for (const { day, offer } of w.t as { day: number; offer: Offer }[]) if (offer.special) { got.add(offer.special.id); expect(SPECIAL_FISH[offer.special.id].months).toContain(monthOf(day)) }
      expect([...got].sort()).toEqual([...SPECIAL_IDS].sort())
    })
    and('八種都集滿以後，老闆娘會先留給他：連兩趟沒有，第三趟一定有', () => {
      const lean = Array.from({ length: 60 }, (_, i) => i + 1).filter((day) => !offerOf(day, 12, 0, SPECIAL_IDS).special)
      expect(lean.length).toBeGreaterThan(20)
      for (const day of lean) { expect(offerOf(day, 12, 1, SPECIAL_IDS).special).toBeNull(); expect(offerOf(day, 12, 2, SPECIAL_IDS).special).not.toBeNull() }
      expect(lean.some((day) => !offerOf(day, 12, 2, ['Kue']).special)).toBe(true)
    })
  })

  scenario('買什麼：箱子裝得下、花不超過現金的一成；缺的先買，買得起才帶特殊的魚', ({ given, then, and }) => {
    given('三攤加一尾特殊的魚，現金二十萬', (w) => {
      w.o = { day: 9, stalls: [{ id: 'Aji', n: 8, usual: 54, price: 38, off: 0.3 }, { id: 'Salmon', n: 8, usual: 68, price: 54, off: 0.2 }, { id: 'Tomato', n: 8, usual: 11, price: 9, off: 0.18 }],
        special: { id: 'Threadfin', kg: 1, n: 3, price: 1317 } } satisfies Offer
      w.cash = 200000
    })
    then('他先買缺的，再帶特殊的魚，剩下的位子多帶一點便宜的', (w) => {
      const p = hisPicks(w.o, w.cash, { Salmon: 5, Tomato: 2 }, { Aji: 4 })
      expect(p.goods).toEqual({ Salmon: 5, Tomato: 2, Aji: 4 })
      expect(p.special).toBe(true)
    })
    and(`全部都買，也不超過 ${ROOM} 份（特殊的魚占 ${RARE_ROOM} 份）`, (w) => {
      const p = allOf(w.o, w.cash)
      expect(p.special).toBe(true)
      expect(picksRoom(w.o, p)).toBe(ROOM)
      expect(withGood(w.o, p, 'Tomato', 8, w.cash)).toBe(p)
    })
    and('錢不多時不買特殊的魚，花費在現金的一成以內', (w) => {
      const p = hisPicks(w.o, 3000, { Aji: 8, Salmon: 8 }, {})
      expect(p.special).toBe(false)
      expect(picksCost(w.o, p)).toBeGreaterThan(0)
      expect(picksCost(w.o, p)).toBeLessThanOrEqual(spendMost(3000))
      expect(withRare(w.o, NO_PICKS, true, 3000)).toBe(NO_PICKS)
      expect(hisPicks(w.o, -500, { Aji: 8 }, {})).toEqual(NO_PICKS)
    })
    and('箱子滿了還要那尾魚，就放回幾份別的', (w) => {
      const full = w.o.stalls.reduce((p: typeof NO_PICKS, s: { id: string }) => withGood(w.o, p, s.id, 8, w.cash), NO_PICKS)
      expect(picksRoom(w.o, full)).toBe(ROOM)
      const p = withRare(w.o, full, true, w.cash)
      expect(p.special).toBe(true)
      expect(picksRoom(w.o, p)).toBe(ROOM)
    })
    and('帶回來的東西、付的錢、省下的錢都對得上', (w) => {
      const p = withRare(w.o, withGood(w.o, NO_PICKS, 'Aji', 6, w.cash), true, w.cash), c = crateOf(w.o, p)
      expect(c).toEqual({ goods: { Aji: 6 }, special: { id: 'Threadfin', kg: 1 }, paid: 38 * 6 + 1317 })
      expect(picksSave(w.o, p)).toBe(16 * 6)
    })
    and('他自己買回來的，比貨車送的新鮮一天：看起來一樣新鮮，放一天才跟貨車剛送到的一樣', () => {
      for (const id of ['Aji', 'Tomato', 'Shishito']) {
        const { lots } = settleLots([], 4, 3, fresherBy(id, 1))
        expect(stalest(lots)).toBe(100)
        expect(lotGrades(lots).fresh).toBe(4)
        expect(ageFresh(id, lots[0].fresh, 1440 * AGE_PER_GAME_MIN)).toBeCloseTo(100, 6)
        expect(takeLots(lots, 2).fresh).toBe(100)
      }
    })
    and('他正在買的算進庫存，貨車不會再送一次', () => { expect(withPicks({ Aji: 2, Buri: 1 }, { Aji: 6, Tomato: 3 })).toEqual({ Aji: 8, Buri: 1, Tomato: 3 }) })
  })
})

feature('缺什麼就先買什麼', () => {
  scenario('照菜單和賣的速度，算出今晚缺幾份、多買幾份也用得完', ({ given, then, and }) => {
    given('菜單有竹筴魚、鮭魚、番茄；竹筴魚一小時賣一份，只剩兩份', (w) => {
      w.wants = freshWants(['Aji', 'Aji', 'Salmon', 'Tomato', 'MisoSoup'], { Aji: 2, Salmon: 12, Tomato: 0 }, { Aji: 1, Salmon: 0.3, Tomato: 0.4 })
    })
    then('竹筴魚缺九份、番茄缺五份；鮭魚夠了不缺', (w) => { expect(w.wants.short).toEqual({ Aji: 9, Tomato: 5 }) })
    and('不會多到放壞：夠了的不再多買', (w) => {
      expect(w.wants.spare.Salmon).toBe(0)
      expect(w.wants.spare.Aji).toBeGreaterThan(0)
      expect(w.wants.spare.MisoSoup).toBeUndefined()
    })
    and('快用完的有兩種，還不到為了缺貨連著兩天去', (w) => {
      expect(w.wants.low).toBe(2)
      expect(w.wants.low).toBeLessThan(LOW_KINDS)
    })
  })
})
