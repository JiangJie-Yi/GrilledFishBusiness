// (item 1879) The chest under the beckoning cats: twelve squares, what's in them told by the shop's own books.
import { expect } from 'vitest'
import { TREASURES } from '@/data/treasures'
import { bestRun, gather, readTreasures, TREASURE_COLS, TREASURE_ROWS, treasureAt, type Got, type TreasureBooks } from '@/game/play/treasures'
import { SAKE_NOTES } from '@/game/kitchen/sakeTasting'
import { feature, scenario } from './bdd'

const none: TreasureBooks = { days: [], guests: 0, stars: null, reviews: 0, tasted: 0, trip: false, house: false }
const days = (...made: boolean[]) => made.map((m, i) => ({ day: i + 1, revenue: 2000, made: m }))
const ids = (g: Got) => Object.keys(g).sort()

feature('千兩箱裡的寶物（第 1879 項）', () => {
  scenario('四欄三列，十二格，每一格都有名字、說明與怎麼得到（中日英）', ({ then }) => {
    then('十二件，不重複', () => {
      expect(TREASURES.length).toBe(TREASURE_COLS * TREASURE_ROWS)
      expect(new Set(TREASURES.map((t) => t.id)).size).toBe(12)
      for (const t of TREASURES) for (const s of [...t.name, ...t.about, ...t.how]) expect(s.trim().length).toBeGreaterThan(0)
    })
  })
  scenario('新開的店只有自己的小判與御守', ({ given, then }) => {
    given('什麼都還沒發生', (w) => { w.r = gather({}, none, 1) })
    then('兩件，不寫哪天得到', (w) => { expect((w.r as ReturnType<typeof gather>).got).toEqual({ koban: null, omamori: null }) })
  })
  scenario('做完第一天就有開店紀念照，記著是哪一天', ({ given, when, then, and }) => {
    given('第 1 天打烊', (w) => { w.a = gather({ koban: null, omamori: null }, { ...none, days: days(false) }, 2) })
    then('新的一件是照片，第 1 天', (w) => { const r = w.a as ReturnType<typeof gather>; expect(r.fresh).toEqual(['photo']); expect(r.got.photo).toBe(1) })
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
  scenario('每一件照店裡的帳：差一點都不算', ({ then, and }) => {
    const has = (b: Partial<TreasureBooks>) => ids(gather({}, { ...none, ...b }, 1).got)
    then('99 位沒有、100 位有百客木札，1000 位有千客萬來', () => {
      expect(has({ guests: 99 })).not.toContain('hundred'); expect(has({ guests: 100 })).toContain('hundred'); expect(has({ guests: 1000 })).toContain('thousand')
    })
    and('評價太少時五顆星也不算', () => { expect(has({ stars: 5, reviews: 3 })).not.toContain('stars'); expect(has({ stars: 4.5, reviews: 30 })).toContain('stars') })
    and('酒架上的酒都試過才有利酒杯', () => { expect(has({ tasted: SAKE_NOTES.length - 1 })).not.toContain('choko'); expect(has({ tasted: SAKE_NOTES.length })).toContain('choko') })
    and('客滿、員工旅行各一次就有', () => { expect(has({ house: true, trip: true })).toEqual(['koban', 'kokeshi', 'omamori', 'ooiri']) })
    and('還沒有的看得到進度', () => { expect(treasureAt('hundred', { ...none, guests: 43 })).toEqual({ n: 43, of: 100 }) })
  })
  scenario('得到的不會再不見', ({ given, then }) => {
    given('拿過金牌之後評價掉了、三萬的那天已經不在帳上', (w) => { w.r = gather({ stars: 9, soroban: 12 }, { ...none, stars: 2, reviews: 80 }, 90) })
    then('金牌與算盤都還在', (w) => { const g = (w.r as ReturnType<typeof gather>).got; expect(g.stars).toBe(9); expect(g.soroban).toBe(12) })
  })
  scenario('存檔讀回來：認得的留著，壞掉的當新的', ({ then, and }) => {
    then('存什麼讀什麼', () => { const g: Got = { koban: null, hundred: 4 }; expect(readTreasures(JSON.stringify(g))).toEqual(g) })
    and('不認得的丟掉，壞字串與沒存過是空的', () => {
      expect(readTreasures('{"sword":3,"photo":1}')).toEqual({ photo: 1 })
      expect(readTreasures('{oops')).toBeNull(); expect(readTreasures(null)).toBeNull(); expect(readTreasures('[1]')).toBeNull()
    })
  })
})
