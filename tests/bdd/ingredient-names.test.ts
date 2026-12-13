import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { nameIn, type Lang } from '@/data/i18n'
import { ingredientName } from '@/data/storage'
import { goodsOf } from '@/game/money/economy'

// (item 1665, the owner's 「不叫蝦串、也不叫干貝串，他是食材，記得改品名」: what's kept is the ingredient, what's ordered the dish)
const shop = DISHES.find((d) => d.id === 'grilledfish')!
const LANGS: Lang[] = ['zh', 'ja', 'en']
/** what reads as a dish rather than what it's made of: a skewer (串), something grilled (烤…, …焼き, 焼き…, Grilled …), a steak, negima,
 * a rice ball */
const DISH_WORD: Record<Lang, RegExp> = { zh: /串|^烤/, ja: /串|^焼き|焼き$|ステーキ|ねぎま/, en: /skewer|^grilled|steak|negima|onigiri/i }
/** the cards that were named as dishes, as each reads now: Chinese, Japanese, English */
const RENAMED: Record<string, [string, string, string]> = {
  ShrimpSkewer: ['鮮蝦', '海老', 'Shrimp'],
  Scallop: ['干貝', 'ホタテ', 'Scallop'],
  Yakitori: ['雞腿肉', '鶏もも肉', 'Chicken thigh'],
  PorkBelly: ['豬五花', '豚バラ', 'Pork belly'],
  NetMochi: ['年糕', '餅', 'Mochi'],
  MisoSoup: ['味噌湯料', '味噌汁の材料', 'Miso soup makings'],
}
const item = (id: string) => shop.items.find((x) => x.id === id)!

feature('庫存裡的是食材，不是菜（第 1665 項）', () => {
  scenario('庫存卡片用食材的名字：沒有一張叫某某串或烤某某', ({ given, when, then, and }) => {
    given('烤魚店庫存裡的每一樣食材（用店裡的食材做的薯條、天婦羅沒有自己的卡片）', (w) => { w.goods = goodsOf(shop) })
    when('照中、日、英列出每張庫存卡片上的名字', (w) => {
      w.names = LANGS.flatMap((lang) => w.goods.map((g: { id: string; name: string }) => ({ lang, id: g.id, name: ingredientName(g, lang) })))
    })
    then('沒有一個是菜名（某某串、烤某某、〜焼き、ステーキ、Grilled…）', (w) => {
      expect(w.names.filter((x: { lang: Lang; name: string }) => DISH_WORD[x.lang].test(x.name))).toEqual([])
    })
    and('同一種語言裡，兩張卡片不會同名', (w) => {
      for (const lang of LANGS) {
        const names = w.names.filter((x: { lang: Lang }) => x.lang === lang).map((x: { name: string }) => x.name)
        expect(new Set(names).size).toBe(names.length)
      }
    })
  })
  scenario('蝦串的卡片叫鮮蝦、干貝串叫干貝，其他原本叫菜名的也一樣，中日英都是', ({ then, and }) => {
    then('蝦串是鮮蝦（海老、Shrimp），干貝串是干貝（ホタテ、Scallop）', () => {
      LANGS.forEach((lang, i) => {
        expect(ingredientName(item('ShrimpSkewer'), lang)).toBe(RENAMED.ShrimpSkewer[i])
        expect(ingredientName(item('Scallop'), lang)).toBe(RENAMED.Scallop[i])
      })
    })
    and('雞肉蔥串是雞腿肉、豬五花串是豬五花、年糕在英文不叫 Grilled Mochi、味噌湯是味噌湯料', () => {
      for (const [id, want] of Object.entries(RENAMED)) LANGS.forEach((lang, i) => expect(ingredientName(item(id), lang)).toBe(want[i]))
    })
    and('沒有另外取名字的，就用它自己的名字（秋刀魚、香腸）', () => {
      for (const id of ['Saury', 'Sausage']) for (const lang of LANGS) expect(ingredientName(item(id), lang)).toBe(nameIn(lang, item(id)))
    })
  })
  scenario('菜單、點單與烤架上的名字照舊是菜名', ({ then, and }) => {
    then('菜單上還是蝦串、干貝串、雞肉蔥串、豬五花串', () => {
      expect(['ShrimpSkewer', 'Scallop', 'Yakitori', 'PorkBelly'].map((id) => item(id).name)).toEqual(['蝦串', '干貝串', '雞肉蔥串', '豬五花串'])
      expect(nameIn('ja', item('ShrimpSkewer'))).toBe('海老串')
    })
    and('烤架上的名牌還是蝦串', () => { expect(shop.roast!.names.ShrimpSkewer).toBe('蝦串') })
  })
})
