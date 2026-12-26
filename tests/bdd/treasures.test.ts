// (items 1879, 1979) The treasure chest under the beckoning cats: what's in it, how each thing comes, and where it lies.
import { expect } from 'vitest'
import { KINDS, kindOf, type GuestKind } from '@/data/guests'
import { TREASURE_BY, TREASURES, type TreasureId } from '@/data/treasures'
import {
  bestRun, chestText, gather, GIFT, giftOf, laid, luckOf, put, readChest, readTreasures, settled, tidied, TREASURE_COLS, TREASURE_ROWS, treasureAt, turnsUp,
  type Got, type Kept, type TreasureBooks,
} from '@/game/play/treasures'
import { SAKE_NOTES } from '@/game/kitchen/sakeTasting'
import { SHEET_AT, TREASURE_SHEET } from '@/ui/art/treasureSheet'
import { feature, scenario } from './bdd'

const none: TreasureBooks = { days: [], guests: 0, stars: null, reviews: 0, tasted: 0, trip: false, house: false }
const days = (...made: boolean[]) => made.map((m, i) => ({ day: i + 1, revenue: 2000, made: m }))
const ids = (g: Got) => Object.keys(g).sort()
const all = (day = 1) => settled(Object.fromEntries(TREASURES.map((t) => [t.id, { day }])) as Got)
/** the squares each covers: none on another, none outside */
const lies = (g: Got) => {
  const on = new Set<string>()
  for (const [id, k] of Object.entries(g) as [TreasureId, Kept][]) {
    const [w, h] = TREASURE_BY[id].size
    if (!k.at) return `${id} nowhere`
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = k.at[0] + i, y = k.at[1] + j, s = `${x},${y}`
      if (x < 0 || y < 0 || x >= TREASURE_COLS || y >= TREASURE_ROWS) return `${id} outside`
      if (on.has(s)) return `${id} on another`
      on.add(s)
    }
  }
  return 'fine'
}
/** a customer of a kind: the first number of that kind from `from` on */
const one = (kind: GuestKind, from = 1) => { for (let id = from; ; id++) if (kindOf(id).kind === kind) return id }

feature('藏寶箱裡的東西（第 1879、1979 項）', () => {
  scenario('每一件都有名字、故事、怎麼得到（中日英）、自己的大小與自己的圖', ({ then, and }) => {
    then('28 件，不重複，三種語言都有字', () => {
      expect(TREASURES.length).toBe(28)
      expect(new Set(TREASURES.map((t) => t.id)).size).toBe(28)
      for (const t of TREASURES) for (const s of [...t.name, ...t.about, ...t.how, ...(t.say ?? ['x'])]) expect(s.trim().length).toBeGreaterThan(0)
    })
    and('佔一到六格，圖上的位置互不重疊', () => {
      const on = new Set<string>()
      for (const { id, size: [w, h] } of TREASURES) {
        expect(w * h).toBeLessThanOrEqual(6)
        const [x, y] = SHEET_AT[id]
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          expect(x + i).toBeLessThan(TREASURE_SHEET.side); expect(y + j).toBeLessThan(TREASURE_SHEET.side)
          expect(on.has(`${x + i},${y + j}`)).toBe(false)
          on.add(`${x + i},${y + j}`)
        }
      }
    })
    and('客人送的都寫著誰會送、送的時候說什麼', () => {
      for (const t of TREASURES.filter((x) => x.from === 'gift')) { expect(t.givers!.length).toBeGreaterThan(0); expect(t.say).toBeDefined(); for (const k of t.givers!) expect(KINDS.some((x) => x.kind === k)).toBe(true) }
    })
  })

  // ---- the shop's own books
  scenario('新開的店只有自己的小判與御守，都標著新的', ({ given, then }) => {
    given('什麼都還沒發生', (w) => { w.r = gather({}, none, 1) })
    then('兩件，不寫哪天得到，各有位置', (w) => {
      const { got } = w.r as ReturnType<typeof gather>
      expect(ids(got)).toEqual(['koban', 'omamori'])
      expect(got.koban).toMatchObject({ day: null, fresh: true })
      expect(lies(got)).toBe('fine')
    })
  })
  scenario('做完第一天就有開店紀念照，記著是哪一天', ({ given, when, then, and }) => {
    given('第 1 天打烊', (w) => { w.a = gather({ koban: { day: null, at: [0, 0] }, omamori: { day: null, at: [1, 0] } }, { ...none, days: days(false) }, 2) })
    then('新的一件是照片，第 1 天', (w) => { const r = w.a as ReturnType<typeof gather>; expect(r.fresh).toEqual(['photo']); expect(r.got.photo!.day).toBe(1) })
    when('隔天再看一次', (w) => { w.b = gather((w.a as ReturnType<typeof gather>).got, { ...none, days: days(false) }, 3) })
    then('不會再得到一次', (w) => { expect((w.b as ReturnType<typeof gather>).fresh).toEqual([]) })
    and('原來的東西原封不動', (w) => { expect((w.b as ReturnType<typeof gather>).got).toBe((w.a as ReturnType<typeof gather>).got) })
  })
  scenario('達磨要連續三天達標，中間斷掉重算', ({ then, and }) => {
    then('達標、達標、沒達、達標：最長兩天', () => { expect(bestRun(days(true, true, false, true))).toBe(2) })
    and('連三天才有，順序亂掉也一樣', () => {
      expect(bestRun([...days(false, true, true, true)].reverse())).toBe(3)
      expect(ids(gather({}, { ...none, days: days(true, true, true) }, 4).got)).toContain('daruma')
    })
  })
  scenario('照店裡的帳得到的：差一點都不算', ({ then, and }) => {
    const has = (b: Partial<TreasureBooks>) => ids(gather({}, { ...none, ...b }, 1).got)
    then('99 位沒有、100 位有百客木札，1000 位有千客萬來', () => {
      expect(has({ guests: 99 })).not.toContain('hundred'); expect(has({ guests: 100 })).toContain('hundred'); expect(has({ guests: 1000 })).toContain('thousand')
    })
    and('評價太少時五顆星也不算', () => { expect(has({ stars: 5, reviews: 3 })).not.toContain('stars'); expect(has({ stars: 4.5, reviews: 30 })).toContain('stars') })
    and('酒架上的酒都試過才有利酒杯', () => { expect(has({ tasted: SAKE_NOTES.length - 1 })).not.toContain('choko'); expect(has({ tasted: SAKE_NOTES.length })).toContain('choko') })
    and('客滿、員工旅行各一次就有', () => { expect(has({ house: true, trip: true })).toEqual(['koban', 'kokeshi', 'omamori', 'ooiri']) })
    and('還沒有的看得到進度；客人送的、寄來的、撿到的沒有進度可看', () => {
      expect(treasureAt('hundred', { ...none, guests: 43 })).toEqual({ n: 43, of: 100 })
      for (const t of TREASURES) expect(treasureAt(t.id, none) === null).toBe(['gift', 'post', 'found'].includes(t.from))
    })
  })
  scenario('得到的不會再不見', ({ given, then }) => {
    given('拿過金牌之後評價掉了、三萬的那天已經不在帳上', (w) => { w.r = gather({ stars: { day: 9 }, soroban: { day: 12 } }, { ...none, stars: 2, reviews: 80 }, 90) })
    then('金牌與算盤都還在', (w) => { const g = (w.r as ReturnType<typeof gather>).got; expect(g.stars!.day).toBe(9); expect(g.soroban!.day).toBe(12) })
  })

  // ---- customers' gifts
  scenario('第一天就會有吃得開心的客人送東西，但不是頭兩位', ({ given, then, and }) => {
    given('一位吃得開心的家庭主婦', (w) => { w.id = one('housewife') })
    then('她是店裡第 2 位客人：還不送', (w) => { expect(giftOf({ id: w.id, stars: 5, served: 2 }, 1, {})).toBeNull() })
    and('第 3 位起：送手鉤杯墊', (w) => { expect(giftOf({ id: w.id, stars: 5, served: GIFT.first }, 1, {})).toBe('coaster') })
    and('吃得不滿意就不送', (w) => { expect(giftOf({ id: w.id, stars: 3, served: 9 }, 1, {})).toBeNull() })
    and('暫時沒有東西送的客人（下棋的老爺爺第 6 天才帶左馬來）不送', () => { expect(giftOf({ id: one('grandpa'), stars: 5, served: 9 }, 1, {})).toBeNull(); expect(giftOf({ id: one('grandpa'), stars: 5, served: 200 }, 6, {})).toBe('hidariuma') })
  })
  scenario('一天最多一件，同一件不會送兩次', ({ given, then, and }) => {
    given('今天已經收過杯墊', (w) => { w.got = put({}, 'coaster', 4, 'housewife') })
    then('今天誰都不再送', (w) => { for (let id = 1; id < 400; id++) expect(giftOf({ id, stars: 5, served: 99 }, 4, w.got)).toBeNull() })
    and('過了三天都沒人送：下一位開心的一定送，而且不是杯墊', (w) => {
      const next = giftOf({ id: one('officeLady'), stars: 5, served: 99 }, 4 + GIFT.sure, w.got)
      expect(next).toBeNull()
      expect(giftOf({ id: one('kid'), stars: 5, served: 99 }, 4 + GIFT.sure, w.got)).toBe('capsule')
    })
    and('隔天只有少數客人會送', (w) => {
      let n = 0, of = 0
      for (let id = 1; id < 3000; id++) if (['kid', 'schoolboy', 'schoolgirl', 'nurse'].includes(kindOf(id).kind)) { of++; if (giftOf({ id, stars: 5, served: 99 }, 5, w.got)) n++ }
      expect(n / of).toBeGreaterThan(GIFT.chance * 0.6); expect(n / of).toBeLessThan(GIFT.chance * 1.5)
    })
  })
  scenario('平常玩幾天就會遇到：第一天一件，一週好幾件，三週內全部', ({ given, then, and }) => {
    given('一晚 60 位客人、評價有好有壞，玩 40 天', (w) => {
      let got: Got = {}, id = 77, tourist: number | null = null
      const by: number[] = []
      for (let day = 1; day <= 40; day++) {
        const post = turnsUp('post', day, got, id, tourist)
        if (post) got = put(got, post, day)
        for (let k = 0; k < 60; k++) {
          id++
          const { kind } = kindOf(id)
          if (kind === 'foreignTourist') tourist ??= day
          const g = giftOf({ id, stars: [4.6, 3.2, 4.1, 4.9, 2.4][id % 5], served: id }, day, got)
          if (g) got = put(got, g, day, kind)
        }
        const found = turnsUp('found', day, got, id)
        if (found) got = put(got, found, day)
        by[day] = Object.keys(got).length
      }
      w.by = by; w.got = got
    })
    then('第一天就有', (w) => { expect(w.by[1]).toBeGreaterThanOrEqual(1) })
    and('一週有五件以上，三週多半齊了，40 天全部到手', (w) => { expect(w.by[7]).toBeGreaterThanOrEqual(5); expect(w.by[21]).toBeGreaterThanOrEqual(13); expect(w.by[40]).toBe(TREASURES.filter((t) => ['gift', 'post', 'found'].includes(t.from)).length) })
    and('同一天不會有兩位客人送', (w) => { const d = TREASURES.filter((t) => t.from === 'gift').map((t) => (w.got as Got)[t.id]!.day); expect(new Set(d).size).toBe(d.length) })
    and('都有地方放', (w) => { expect(lies(w.got as Got)).toBe('fine') })
  })
  scenario('外國客人的明信片要等他回去才寄來', ({ then, and }) => {
    const comes = (tourist: number | null) => { for (let day = 1; day <= 40; day++) for (let n = 0; n < 6; n++) if (turnsUp('post', day, { knife: { day: 0 }, bear: { day: 0 } }, n, tourist) === 'postcard') return day; return null }
    then('沒招待過外國觀光客就不會收到', () => { expect(comes(null)).toBeNull() })
    and('第 10 天來過：至少三天後', () => { expect(comes(10)).toBeGreaterThanOrEqual(13) })
  })
  scenario('帶福氣的四件讓客人多一點點', ({ then, and }) => {
    then('一件多百分之一', () => { expect(luckOf({})).toBe(1); expect(luckOf({ koban: { day: null }, ticket: { day: 1 } })).toBeCloseTo(1.01) })
    and('四件都有是百分之四', () => { expect(luckOf(all())).toBeCloseTo(1.04) })
  })

  // ---- laid in its squares
  scenario('全部放得下，新來的自己找位置', ({ given, then, and }) => {
    given('28 件都有', (w) => { w.all = all() })
    then('各在各的格子裡，不重疊、不超出', (w) => { expect(lies(w.all)).toBe('fine') })
    and('一鍵整理後也一樣，大的排前面', (w) => { const t = tidied(w.all); expect(lies(t)).toBe('fine'); expect(t.ledger!.at).toEqual([0, 0]) })
    and('排得零零散散、沒有整塊空位給帳本時，全部重排一次', () => {
      // (a small thing in the middle of every place six squares would take)
      const small = TREASURES.filter((t) => t.size[0] * t.size[1] === 1).slice(0, 8), spots: [number, number][] = [[1, 2], [3, 2], [5, 2], [7, 2], [9, 2], [11, 2], [1, 4], [3, 4]]
      const got = Object.fromEntries(small.map((t, i) => [t.id, { day: 1, at: spots[i] }])) as Got
      const wide = put(put(got, 'daruma', 2), 'ledger', 2)
      expect(lies(wide)).toBe('fine')
    })
  })
  scenario('拖到別的地方：空的放得下，出了箱子或壓到兩件就不行', ({ given, then, and }) => {
    given('帳本在左上，達磨在它右邊，彈珠在下面', (w) => { w.got = { ledger: { day: 1, at: [0, 0] }, daruma: { day: 1, at: [2, 0] }, marble: { day: 1, at: [2, 3] } } as Got })
    then('帳本搬到右邊空位', (w) => { expect(laid(w.got, 'ledger', [6, 3])!.ledger!.at).toEqual([6, 3]) })
    and('超出箱子放不下', (w) => { expect(laid(w.got, 'ledger', [11, 0])).toBeNull(); expect(laid(w.got, 'ledger', [0, 5])).toBeNull(); expect(laid(w.got, 'marble', [-1, 0])).toBeNull() })
    and('一次壓到兩件放不下', (w) => { expect(laid(w.got, 'ledger', [2, 1])).toBeNull() })
    and('挪一格，壓著自己原來的位置也可以', (w) => { expect(laid(w.got, 'ledger', [0, 1])!.ledger!.at).toEqual([0, 1]) })
  })
  scenario('壓在一件上面：兩件換位置，換不過去就不動', ({ then, and }) => {
    then('兩顆一格的互換', () => { const g = laid({ marble: { day: 1, at: [0, 0] }, crane: { day: 1, at: [4, 4] } }, 'marble', [4, 4])!; expect(g.marble!.at).toEqual([4, 4]); expect(g.crane!.at).toEqual([0, 0]) })
    and('小的換不了大的：原來那一格放不下達磨', () => { expect(laid({ marble: { day: 1, at: [0, 0] }, coaster: { day: 1, at: [1, 0] }, daruma: { day: 1, at: [4, 4] } }, 'marble', [4, 4])).toBeNull() })
  })

  // ---- kept
  scenario('存檔讀回來：誰送的、放在哪都在；舊存檔的東西一件不少', ({ given, then, and }) => {
    given('兩件，一件是第 3 天國小生送的', (w) => { w.chest = { got: settled({ koban: { day: null }, capsule: { day: 3, by: 'kid', at: [5, 5] } }), tourist: 2 } })
    then('存什麼讀什麼', (w) => { expect(readChest(chestText(w.chest))).toEqual(w.chest) })
    and('第 1879 項的舊存檔（只記日子）：都還在，補上位置', () => {
      const g = readTreasures('{"koban":null,"omamori":null,"photo":1,"hundred":4}')!
      expect(ids(g)).toEqual(['hundred', 'koban', 'omamori', 'photo'])
      expect(g.photo!.day).toBe(1); expect(g.koban!.day).toBeNull(); expect(lies(g)).toBe('fine')
    })
    and('位置壞掉（重疊、超出）的自己找新位置', () => { expect(lies(readTreasures('{"photo":{"day":1,"at":[0,0]},"daruma":{"day":2,"at":[1,1]},"ledger":{"day":3,"at":[11,6]}}')!)).toBe('fine') })
    and('不認得的丟掉，壞字串與沒存過是空的', () => {
      expect(ids(readTreasures('{"sword":3,"photo":1}')!)).toEqual(['photo'])
      expect(readTreasures('{oops')).toBeNull(); expect(readTreasures(null)).toBeNull(); expect(readTreasures('[1]')).toBeNull()
      expect(readChest(null)).toEqual({ got: {}, tourist: null })
    })
  })
})
