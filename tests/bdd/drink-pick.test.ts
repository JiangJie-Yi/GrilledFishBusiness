import { feature, scenario } from './bdd'
import { expect } from 'vitest'
import { drinkPick, soldTo } from '@/game/guests/drinkPick'
import { STRONG_DRINKS } from '@/game/guests/leftovers'
import { kindOf } from '@/data/guests'
import { DRINKS, FRIDGE_STOCK, fridgePick, takeDrink } from '@/shops/grill/bar'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const have = (w: Record<string, any>) => (id: string) => w.stock[id] ?? 0

feature('客人去飲料櫃拿飲料（第 1725 項）', () => {
  scenario('想喝的那種還有，就拿那種', ({ given, when, then }) => {
    given('啤酒還有 3 瓶', (w) => { w.stock = { beer: 3, sake: 2 }; w.own = ['beer', 'sake']; w.all = ['beer', 'sake', 'cola'] })
    when('上班族想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('拿啤酒', (w) => expect(w.got).toBe('beer'))
  })
  scenario('想喝的沒了，改拿自己常喝的另一種', ({ given, when, then }) => {
    given('啤酒賣完、清酒還有', (w) => { w.stock = { beer: 0, sake: 2, cola: 5 }; w.own = ['beer', 'sake']; w.all = ['cola', 'beer', 'sake'] })
    when('想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('改拿清酒，不是隨便一種', (w) => expect(w.got).toBe('sake'))
  })
  scenario('自己常喝的都沒了，櫃裡有什麼拿什麼', ({ given, when, then }) => {
    given('只剩可樂', (w) => { w.stock = { cola: 1 }; w.own = ['beer', 'sake']; w.all = ['beer', 'sake', 'cola'] })
    when('想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('拿可樂', (w) => expect(w.got).toBe('cola'))
  })
  scenario('飲料櫃全空，客人不會起身去拿', ({ given, when, then }) => {
    given('每一種都是 0', (w) => { w.stock = {}; w.own = ['beer', 'sake']; w.all = ['beer', 'sake', 'cola'] })
    when('想喝啤酒', (w) => { w.got = drinkPick('beer', w.own, w.all, have(w)) })
    then('沒有可拿的', (w) => expect(w.got).toBeNull())
  })

  /** a customer of each kind: the first number that comes in as one */
  const one = (kind: string) => { let id = 1; while (kindOf(id).kind !== kind) id++; return id }
  const sober = ['kid', 'schoolboy', 'schoolgirl', 'taxiDriver'], strong = DRINKS.map((d) => d.id).filter((d) => STRONG_DRINKS.has(d))
  scenario('兒童飲料全部賣光，只剩酒：小孩、中學生、值班的司機都不拿酒（第 1849 項）', ({ given, when, then, but }) => {
    given('兩座櫃子裡每一格都是酒', () => { expect(strong.length).toBeGreaterThan(3); FRIDGE_STOCK.units.forEach((rows, u) => rows.forEach((row, r) => row.forEach((_, k) => { row[k] = strong[(r + k) % strong.length]; (FRIDGE_STOCK.counts[u] ??= [])[r] ??= []; FRIDGE_STOCK.counts[u][r][k] = 3 }))) })
    when('他們各自想拿飲料', (w) => { w.picks = Object.fromEntries([...sober, 'uncle'].map((k) => [k, fridgePick(k, one(k))])) })
    then('留在座位上，不起身', (w) => { for (const k of sober) expect(w.picks[k], k).toBeNull() })
    but('大叔照樣拿得到他的酒', (w) => { expect(STRONG_DRINKS.has(w.picks.uncle)).toBe(true) })
  })
  scenario('走到冰箱前，想要的剛好被拿走了：換別的，也不會是酒', ({ given, then, but }) => {
    given('櫃子裡只剩酒', () => { expect(FRIDGE_STOCK.units.flat(2).every((d) => STRONG_DRINKS.has(d))).toBe(true) })
    then('小孩空手回來', () => { expect(takeDrink('ramune', (d) => soldTo(one('kid'), d))).toBeNull() })
    but('大叔換一瓶別的酒', () => { expect(takeDrink('oolong', (d) => soldTo(one('uncle'), d))?.id).toSatisfy((d: string) => STRONG_DRINKS.has(d)) })
  })
})
