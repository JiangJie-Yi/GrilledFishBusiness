// (item 2032, the owner's 「有機會在市集採買到較划算or特殊的魚種」)
import { expect } from 'vitest'
import { join } from 'node:path'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { feature, scenario } from './bdd'
import { FOOD_KINDS } from '@/data/foodKinds'
import { DISHES } from '@/data/menu'
import { yen } from '@/data/osaka'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { cutsOf } from '@/game/guests/meal'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { PAIRING } from '@/game/kitchen/taste'
import { GARNISH_OF, garnishFor, ON_LEAF } from '@/game/service/garnish'
import { SMOKE_OF } from '@/game/world/air'
import { FLESH } from '@/shops/grill/roasting/foodLook'
import { FATTY } from '@/shops/grill/roasting/tuning'
import { CUTE_IDS, HABITAT } from '@/ui/art/CuteFood'
import { inSeason, isSpecial, portionsOf, priceWhole, SPECIAL_FISH, SPECIAL_IDS, specialItem, weightSaid } from '@/data/specialFish'
import { eatenSo, isFull, pagesOf, readBook, rubbed, type RubbingBook } from '@/game/play/fishRubbings'
import { afterClosing, asKept, boxed, chosen, emptyBox, fishDay, fishMinute, NEEDS, portionsIn, putBack, readBox, takenOut, unsaid, whenOf, whyNot, type ShopThen } from '@/game/stock/specialCatch'
import { FULL_LAST } from '@/game/kitchen/hearthPrep'

const AFTERNOON: ShopThen = { open: false, minute: 14 * 60, opensAt: 16 * 60 + 30, crew: 3, treated: false }
/** every table one off the fire's written in (item 2024's dish-everywhere has the menu's own in them; these are never on it, and are in the same ones) */
const ROAST = DISHES.find((d) => d.id === 'grilledfish')!.roast!, NODES = new Set(readGlb(join(__dirname, '../../public/models/marketFish.glb')).doc.nodes.map((n: { name: string }) => n.name))
const PLACES: readonly [where: string, has: (id: string) => boolean][] = [
  ['烤多久、單子上的短名（data/menu 的 roast）', (id) => ROAST.times[id] > 0 && !!ROAST.names[id]],
  ['二廚照種類推薦時算得到（data/foodKinds）', (id) => FOOD_KINDS.some((k) => k.ids.includes(id))],
  ['菜單的四類：魚（game/kitchen/menuMix）', (id) => menuKindOf(id) === 'fish'],
  ['調味配不配（game/kitchen/taste）', (id) => Object.values(PAIRING).some((t) => id in t)],
  ['烤的時候冒多少煙（game/world/air）', (id) => id in SMOKE_OF],
  ['幾口吃完（game/guests/meal）', (id) => cutsOf(id) >= 4 && cutsOf(id) <= 7],
  ['盤飾，墊著葉子（game/service/garnish）', (id) => id in GARNISH_OF && garnishFor([id]) === GARNISH_OF[id] && ON_LEAF.has(id)],
  ['咬開裡面的顏色（roasting/foodLook）', (id) => id in FLESH],
  ['3D 模型（public/models/marketFish.glb）', (id) => NODES.has(id)],
  ['盤上佔多大（data/servedShapes）', (id) => id in SERVED_SHAPES],
  ['圖、產地底色（ui/art/CuteFood）', (id) => CUTE_IDS.has(id) && id in HABITAT],
]

feature('特殊的魚：八種、各有季節、帶回來之後怎麼用（第 2032 項）', () => {
  scenario('八種，跟店裡原本賣的都不重複，每一種該有的都有', ({ then, and }) => {
    then('八種都有中日英的名字、菜名、一句介紹、季節', () => {
      expect(SPECIAL_IDS).toHaveLength(8)
      for (const id of SPECIAL_IDS) {
        const f = SPECIAL_FISH[id]
        expect(f.id).toBe(id)
        for (const said of [f.name, f.dish, f.about, f.season]) for (const l of ['zh', 'ja', 'en'] as const) expect(said[l], `${id} ${l}`).toBeTruthy()
      }
    })
    and('不在平常的菜單與食材裡；編號不以數字結尾（模型裡同名的複本會加數字）', () => {
      const sold = new Set(DISHES.flatMap((d) => d.items.flatMap((x) => [x.id, x.name, x.ja])))
      for (const id of SPECIAL_IDS) { expect(sold.has(id)).toBe(false); expect(sold.has(SPECIAL_FISH[id].name.zh)).toBe(false); expect(id).not.toMatch(/\d$/) }
    })
    for (const [where, has] of PLACES) and(where, () => { expect(SPECIAL_IDS.filter((id) => !has(id))).toEqual([]) })
    and('油會滴到炭上的：烏魚子以外都是', () => { expect(SPECIAL_IDS.filter((id) => !FATTY.test(id))).toEqual(['Karasumi']) })
    and('一份 ¥3,800～9,800，成本是售價的四到五成', () => {
      for (const id of SPECIAL_IDS) {
        const it = specialItem(id)!
        expect(it.price).toBeGreaterThanOrEqual(yen(3800)); expect(it.price).toBeLessThanOrEqual(yen(9800))
        expect(it.cost / it.price).toBeGreaterThan(0.4); expect(it.cost / it.price).toBeLessThanOrEqual(0.5)
      }
    })
    and('越重份數越多，都在範圍裡', () => {
      for (const id of SPECIAL_IDS) {
        const { kg, portions } = SPECIAL_FISH[id]
        expect(portionsOf(id, kg[0])).toBe(portions[0]); expect(portionsOf(id, kg[1])).toBe(portions[1])
        expect(portionsOf(id, 99)).toBe(portions[1])
        expect(priceWhole(id, kg[1])).toBeGreaterThan(priceWhole(id, kg[0]))
      }
    })
    and('重量照份量說：不到一公斤說公克', () => { expect(weightSaid(0.26)).toBe('260 g'); expect(weightSaid(1.42)).toBe('1.4 kg') })
  })

  scenario('有季節：每個月都有兩種以上，冬天開店也遇得到好幾種', ({ then, and }) => {
    then('一月到十二月每個月至少兩種', () => { for (let m = 1; m <= 12; m++) expect(inSeason(m).length, `${m} 月`).toBeGreaterThanOrEqual(2) })
    and('遊戲從十二月開始，那個月有五種以上', () => { expect(inSeason(12).length).toBeGreaterThanOrEqual(5) })
    and('櫻鯛只在春天，烏魚子只在冬天，鰻在夏秋', () => {
      expect(SPECIAL_FISH.Sakuradai.months).toEqual([3, 4, 5])
      expect(inSeason(7)).not.toContain('Karasumi')
      expect(inSeason(7)).toContain('Unagi')
      expect(inSeason(1)).not.toContain('Unagi')
    })
  })

  scenario('放進冰盒，三種用法：做得到就做，做不到說得出原因', ({ given, when, then, and }) => {
    given('下午兩點，冰盒裡一尾一公斤的午仔魚', (w) => { w.box = boxed({ id: 'Threadfin', kg: 1 }, 9) })
    then('三份，三種用法都可以', (w) => {
      expect(portionsIn(w.box)).toBe(3)
      for (const u of ['self', 'treat', 'special'] as const) expect(whyNot(w.box, u, AFTERNOON)).toBeNull()
    })
    and('離開店還有兩個半小時，烤和吃都來得及：自己吃、犒賞員工現在就做', () => { expect(whenOf('self', AFTERNOON)).toBe('now'); expect(whenOf('treat', AFTERNOON)).toBe('now') })
    and('四點十分才回來，趕不及：收店後再吃；掛牌現在就掛', () => {
      const late = { ...AFTERNOON, minute: 16 * 60 + 10 }
      expect(late.opensAt - late.minute).toBeLessThan(NEEDS.self)
      expect(whenOf('self', late)).toBe('after'); expect(whenOf('treat', late)).toBe('after'); expect(whenOf('special', late)).toBe('now')
    })
    and('（第 2025 項）爐子還沒整理好，現在烤會耽誤的就等收店後；早上來得及的照樣現在烤，當日限定不受影響', () => {
      expect(whenOf('self', { ...AFTERNOON, minute: 13 * 60, hearthBy: FULL_LAST })).toBe('after'); expect(whenOf('treat', { ...AFTERNOON, minute: 13 * 60, hearthBy: FULL_LAST })).toBe('after')
      expect(whenOf('self', { ...AFTERNOON, minute: 10 * 60 + 30, hearthBy: FULL_LAST })).toBe('now')
      expect(whenOf('self', { ...AFTERNOON, hearthBy: 0 })).toBe('after'); expect(whenOf('special', { ...AFTERNOON, hearthBy: 0 })).toBe('now')
    })
    and('員工都還沒到，犒賞就等收店後', () => { expect(whenOf('treat', { ...AFTERNOON, crew: 0 })).toBe('after') })
    and('營業中不能掛牌；一天只犒賞一次', (w) => {
      expect(whyNot(w.box, 'special', { ...AFTERNOON, open: true })).toBe('open')
      expect(whyNot(w.box, 'self', { ...AFTERNOON, open: true })).toBeNull()
      expect(whyNot(w.box, 'treat', { ...AFTERNOON, treated: true })).toBe('treated')
    })
    when('先說犒賞員工', (w) => { w.box = chosen(w.box, 'treat', AFTERNOON) })
    then('另外兩個就不能選', (w) => { for (const u of ['self', 'special'] as const) { expect(whyNot(w.box, u, AFTERNOON)).toBe('chosen'); expect(chosen(w.box, u, AFTERNOON)).toBe(w.box) } })
    and('取消了，改成自己吃，就照自己吃', (w) => { w.box = chosen(unsaid(w.box), 'self', AFTERNOON); expect(w.box.use).toBe('self'); expect(afterClosing(w.box)).toBe('self') })
    and('他已經拿去烤了，就不能再改', (w) => {
      const out = takenOut(w.box, 'self')
      expect(chosen(out, 'special', AFTERNOON)).toBe(out)
      expect(whyNot(out, 'special', AFTERNOON)).toBe('gone')
      expect(unsaid(out)).toBe(out)
      // (called away before he'd come to it: it's in its ice, as was said of it)
      expect(putBack(out)).toEqual(w.box)
    })
  })

  scenario('什麼都沒選：收店後大家吃掉，不會放到明天', ({ given, then, and }) => {
    given('冰盒裡有魚，沒有交代', (w) => { w.box = boxed({ id: 'Amadai', kg: 1.2 }, 9) })
    then('收店後是員工的宵夜', (w) => { expect(afterClosing(w.box)).toBe('crew') })
    and('掛牌賣的，剩下的另外算，不再從冰盒拿', (w) => { expect(afterClosing(chosen(w.box, 'special', AFTERNOON))).toBeNull() })
    and('它的一天到天亮才換：早上買回來的、收店後半夜吃的，都算同一天', () => {
      expect([fishDay(9, 11 * 60), fishDay(9, 15 * 60), fishDay(10, 3 * 60), fishDay(10, 7 * 60)]).toEqual([9, 9, 9, 10])
      expect(whenOf('self', { ...AFTERNOON, minute: fishMinute(11 * 60) })).toBe('now')
      expect(whenOf('self', { ...AFTERNOON, minute: fishMinute(3 * 60) })).toBe('after')
    })
    and('空的冰盒什麼都沒有', () => { expect(afterClosing(emptyBox())).toBeNull(); expect(whyNot(emptyBox(), 'self', AFTERNOON)).toBe('gone') })
    and('存檔讀回來：同一天的還在，說過的還算數（正要烤的放回冰上，重新說）；昨天的、看不懂的就是空的', (w) => {
      const told = chosen(w.box, 'treat', AFTERNOON), kept = JSON.parse(JSON.stringify(told))
      expect(readBox(kept, 9)).toEqual({ fish: { id: 'Amadai', kg: 1.2 }, day: 9, use: 'treat', eating: null })
      expect(readBox(JSON.parse(JSON.stringify(takenOut(told, 'treat'))), 9)).toEqual(w.box)
      // (off the ice already, over the fire: kept as in it still)
      expect(asKept(emptyBox(), w.box.fish, 9)).toEqual(w.box); expect(asKept(told, w.box.fish, 9)).toBe(told); expect(asKept(emptyBox(), null, 9)).toEqual(emptyBox())
      for (const bad of [readBox(kept, 10), readBox(null, 9), readBox('x', 9), readBox({ fish: { id: 'Dragon', kg: 1 }, day: 9 }, 9)]) expect(bad).toEqual(emptyBox())
    })
  })

  scenario('魚拓帖：每一種第一次帶回來拓一張，更大的換上去；八種集滿', ({ given, when, then, and }) => {
    given('空白的帖子', (w) => { w.book = {} as RubbingBook })
    when('帶回一尾一公斤的馬頭魚', (w) => { const r = rubbed(w.book, { id: 'Amadai', kg: 1 }, 5); w.book = r.book; w.print = r.print })
    then('拓下第一張，記下幾公斤、哪一天', (w) => { expect(w.print).toBe('new'); expect(w.book.Amadai).toEqual({ kg: 1, day: 5, how: null, times: 1 }); expect(pagesOf(w.book)).toBe(1) })
    and('吃掉了，寫上是怎麼吃的', (w) => { w.book = eatenSo(w.book, 'Amadai', 5, 'treat'); expect(w.book.Amadai.how).toBe('treat') })
    when('又帶回兩尾：小的、更大的', (w) => {
      const small = rubbed(w.book, { id: 'Amadai', kg: 0.9 }, 12)
      expect(small.print).toBeNull(); expect(small.book.Amadai).toEqual({ kg: 1, day: 5, how: 'treat', times: 2 })
      expect(eatenSo(small.book, 'Amadai', 12, 'self')).toBe(small.book)
      const big = rubbed(small.book, { id: 'Amadai', kg: 1.6 }, 20)
      w.book = big.book; w.print = big.print
    })
    then('換成最大的那一尾，一共吃過三尾', (w) => { expect(w.print).toBe('bigger'); expect(w.book.Amadai).toEqual({ kg: 1.6, day: 20, how: null, times: 3 }) })
    and('不是特殊的魚不拓', (w) => { expect(rubbed(w.book, { id: 'Aji', kg: 1 }, 20)).toEqual({ book: w.book, print: null }) })
    when('八種都帶回來過', (w) => { for (const id of SPECIAL_IDS) w.book = rubbed(w.book, { id, kg: 0.5 }, 30).book })
    then('集滿了；存檔讀回來一樣，看不懂的頁丟掉', (w) => {
      expect(isFull(w.book)).toBe(true)
      expect(readBook(JSON.parse(JSON.stringify(w.book)))).toEqual(w.book)
      expect(readBook({ ...w.book, Amadai: { kg: 'x' }, Dragon: { kg: 3 } }).Amadai).toBeUndefined()
      expect(readBook(null)).toEqual({})
    })
  })

  scenario('只認得這八種', ({ then }) => {
    then('別的字不算', () => { expect(isSpecial('Kue')).toBe(true); for (const x of ['Aji', '', 'toString', 'constructor']) expect(isSpecial(x)).toBe(false) })
  })
})
