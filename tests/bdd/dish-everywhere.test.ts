import { expect } from 'vitest'
import { readGlb } from '../../scripts/served-shapes.mjs'
import { feature, scenario } from './bdd'
import { MODEL } from './foods'
import { dishBlurb } from '@/data/dishBlurb'
import { FOOD_KINDS } from '@/data/foodKinds'
import { KITCHEN_IDS } from '@/data/kitchenDishes'
import { DISHES } from '@/data/menu'
import { findItem, HOUSE_DISHES, partEn, partName, type Seasoning } from '@/data/recipes'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { ingredientName, storageOf } from '@/data/storage'
import { bestDabs, understand } from '@/game/kitchen/chefChat'
import { MENU_KINDS, menuKindOf } from '@/game/kitchen/menuMix'
import { trialIdeas } from '@/game/kitchen/research'
import { PAIRING } from '@/game/kitchen/taste'
import { goodsOf, hasFood, menuPrice, needOf, partCost, takeStock, takesOf } from '@/game/money/economy'
import { SHISO } from '@/game/stock/supplies'
import { SMOKE_OF } from '@/game/world/air'
import { FLESH } from '@/shops/grill/roasting/foodLook'
import { LAMP_CLEAR, underLamp } from '@/shops/grill/roasting/tuning'
import { CUTE_IDS, HABITAT } from '@/ui/art/CuteFood'
import { DISH_ORDER } from '@/ui/art/dishSheet'

// (item 2024, the owner's 「這邊的品項加入一下，價格也參考下」: a dish is written of in some twenty places; one missing from any of them is a card with no picture, an order the second chef doesn't
// understand, a bite with no colour of its own. Everything off the fire, in every one of them: the next dish put in fails here till it's everywhere)
const grill = DISHES.find((d) => d.id === 'grilledfish')!, roast = grill.roast!
const LANGS = ['zh', 'ja', 'en'] as const
/** everything that goes on the fire (the rice balls with it) */
const FIRE = grill.items.filter((x) => roast.times[x.id] && !KITCHEN_IDS.has(x.id)).map((x) => x.id)
const nodes = new Set(readGlb(MODEL).doc.nodes.map((n: { name: string }) => n.name))
const ideas = new Set(trialIdeas(grill).map((x) => x.id)), shelf = new Set(goodsOf(grill).map((g) => g.id))
const part = (id: string, dabs: Seasoning[]) => ({ id, dabs, name: partName(findItem(grill, id)!, roast.names[id], id, dabs, 'zh', 'grill'), ja: '' })

const PLACES: readonly [where: string, has: (id: string) => boolean][] = [
  ['三種語言的名字（data/menu）', (id) => { const x = findItem(grill, id)!; return [x.name, x.ja, x.en].every((n) => !!n) }],
  ['單子上的短名（roast.names）', (id) => !!roast.names[id]],
  ['三種語言的說明（data/dishBlurb）', (id) => LANGS.every((l) => dishBlurb({ id, dabs: [] }, l) !== '')],
  ['二廚照種類推薦時算得到（data/foodKinds）', (id) => FOOD_KINDS.some((k) => k.ids.includes(id))],
  ['跟二廚打中文名、日文名、英文名都聽得懂（game/kitchen/chefChat）', (id) => {
    const x = findItem(grill, id)!, says: [string, string][] = [[x.name, `做${x.name}`], [x.ja!, `${x.ja}お願い`], [x.en!, `make ${x.en}`]]
    // (a name of one letter, 鮎 or 鯖, is in too much else to be listened for)
    return says.every(([name, t]) => name.length < 2 || (understand(t, grill) as { id?: string }).id === id)
  }],
  ['調味配不配（game/kitchen/taste）', (id) => Object.values(PAIRING).some((t) => id in t)],
  ['二廚想得到怎麼做（game/kitchen/research）', (id) => ideas.has(id) && bestDabs(grill, id).length > 0],
  ['菜單的四類（game/kitchen/menuMix）', (id) => MENU_KINDS.some((k) => k.id === menuKindOf(id))],
  ['用什麼做、架上有沒有（game/money/economy）', (id) => Object.keys(takesOf(grill, id)).every((k) => shelf.has(k))],
  ['賺錢，成本不到一半', (id) => { const p = part(id, bestDabs(grill, id)); return partCost(grill, p) > 0 && partCost(grill, p) < menuPrice(grill, p) / 2 }],
  ['烤的時候冒多少煙（game/world/air）', (id) => id in SMOKE_OF],
  ['咬開裡面的顏色（roasting/foodLook）', (id) => id in FLESH],
  ['3D 模型（public/models/grilledFish.glb）', (id) => nodes.has(id)],
  ['盤上佔多大（data/servedShapes）', (id) => id in SERVED_SHAPES],
  ['庫存與菜單的插圖、產地底色（ui/art/CuteFood）', (id) => CUTE_IDS.has(id) && id in HABITAT],
  ['菜單的料理圖（ui/art/dishSheet）', (id) => DISH_ORDER.includes(id)],
]

feature('菜單上每一道烤物，該有的地方都有（第 2024 項）', () => {
  scenario('名字、說明、口味、成本、模型、圖，每一處都查', ({ given, then }) => {
    given('烤得出來的每一道，新的五道也在裡面', () => {
      expect(FIRE.length).toBeGreaterThan(40)
      for (const id of HOUSE_DISHES) expect(FIRE).toContain(id)
      expect(HOUSE_DISHES).toHaveLength(5)
    })
    for (const [where, has] of PLACES) then(where, () => { expect(FIRE.filter((id) => !has(id))).toEqual([]) })
  })
})

feature('店主圖上的五道（第 2024 項）', () => {
  scenario('中、日、英的菜名就是圖上的名字，不會在前面再加一次「鹽烤」', ({ then, and }) => {
    const said = (id: string, dabs: Seasoning[]) => { const x = findItem(grill, id)!; return [partName(x, roast.names[id], id, dabs, 'zh', 'grill'), partName(x, roast.names[id], id, dabs, 'ja', 'grill'), partEn(x.en, dabs, 'grill', id)] }
    then('伊勢龍蝦、喜知次、鹽烤香魚踊串、大肥沙丁魚、蝦捲串', () => {
      expect(HOUSE_DISHES.map((id) => said(id, ['salt']))).toEqual([
        ['伊勢龍蝦', '伊勢海老', 'Spiny Lobster'], ['喜知次', 'きんき', 'Kinki Rockfish'], ['大肥沙丁魚', '大とろいわし', 'Fatty Sardine'], ['蝦捲串', 'えび巻串', 'Pork-Wrapped Prawn'],
        ['鹽烤香魚踊串', '鮎の塩焼き 踊り串', 'Dancing Salt-Grilled Ayu']])
    })
    and('配檸檬的寫在後面', () => { expect(said('ToroIwashi', ['salt', 'lemon'])).toEqual(['大肥沙丁魚佐檸檬', '大とろいわし レモン添え', 'Fatty Sardine with Lemon']) })
    and('原本的沙丁魚、香魚還是原本的名字', () => { expect(said('Iwashi', ['salt'])[0]).toBe('鹽烤沙丁魚'); expect(said('ExtraFish', ['salt'])[0]).toMatch(/香魚/); expect(said('ExtraFish', ['salt'])[0]).not.toMatch(/踊/) })
  })

  scenario('大肥沙丁魚、香魚踊串、蝦捲串用店裡現有的食材做，不另外進貨', ({ then, and }) => {
    const need = (id: string) => needOf({ key: id, shop: 'grilledfish', name: '', ja: '', price: 1, parts: [part(id, [])] })
    then('兩尾沙丁魚、兩尾香魚、一份鮮蝦加一份豬五花（包兩片紫蘇）', () => {
      expect(need('ToroIwashi')).toEqual({ Iwashi: 2 })
      expect(need('OdoriAyu')).toEqual({ ExtraFish: 2 })
      expect(need('EbiMaki')).toEqual({ ShrimpSkewer: 1, PorkBelly: 1, [SHISO]: 2 })
    })
    and('庫存沒有它們的卡片；伊勢龍蝦、喜知次有，放冷藏', () => {
      for (const id of ['ToroIwashi', 'OdoriAyu', 'EbiMaki']) expect(shelf.has(id), id).toBe(false)
      for (const id of ['IseEbi', 'Kinki']) { expect(shelf.has(id), id).toBe(true); expect(storageOf(id)).toBe('chilled') }
      expect(LANGS.map((l) => ingredientName(findItem(grill, 'IseEbi') as { id: string; name: string }, l))).toEqual(['伊勢龍蝦（活）', '伊勢海老（活）', 'Live spiny lobster'])
    })
    and('沙丁魚只剩一尾：做不了大肥沙丁魚，單尾的照做；剩兩尾做一份就沒了', () => {
      const e = { key: 'ToroIwashi', shop: 'grilledfish', name: '', ja: '', price: 1, parts: [part('ToroIwashi', [])] }
      expect(hasFood(grill, { Iwashi: 1 }, 'ToroIwashi')).toBe(false)
      expect(hasFood(grill, { Iwashi: 1 }, 'Iwashi')).toBe(true)
      expect(takeStock(e, { Iwashi: 2 })).toEqual({ Iwashi: 0 })
    })
  })

  // (what falls on its meat there: the hood's lamp a metre over it, 7, and the fire's light a hand's breadth under it, 61 with the fire full by night: three's own sums with the
  // toon ramp; by day each is half of it)
  scenario('剖半的龍蝦躺在烤網上：火大火小、白天晚上都看得出肉的焦色，不會變成一塊白', ({ given, then, and }) => {
    let good = 0
    const seen = (lamp: number, fire: number) => (7 * lamp + 61 * fire) * underLamp('IseEbi', 0, lamp, fire)
    given('晚上開著店、炭火剩四分之一（看過，好看）', () => { good = seen(1, 0.25) })
    then('晚上的火從快沒了到全滿，肉的亮度差不到三成半', () => { for (const f of [0.15, 0.4, 0.6, 0.8, 1]) { expect(seen(1, f) / good, `火 ${f}`).toBeGreaterThan(0.8); expect(seen(1, f) / good, `火 ${f}`).toBeLessThan(1.35) } })
    and('白天沒開店、自己把火升到全滿來烤，也一樣', () => { for (const f of [0.25, 0.5]) { expect(seen(0.5, f) / good).toBeGreaterThan(0.8); expect(seen(0.5, f) / good).toBeLessThan(1.35) } })
    and('還沒點火、或燈關著，不會黑成一團', () => { expect(underLamp('IseEbi', 0, 0.5, 0)).toBeGreaterThan(0.35); expect(underLamp('IseEbi', 0, 0, 0)).toBe(1) })
    // (the lamp's light falling off slowly, a metre up; the fire's, right under it, by the square of how far it's gone, going up as it goes)
    and('夾起來往盤子去的路上，不會忽然黑一下', () => {
      for (const [lamp, fire] of [[1, 0.25], [1, 1], [0.5, 0.5]]) for (let out = 0; out <= 1; out += 0.05) {
        const light = (7 * lamp) / (1 + out * out) ** 1.5 + (61 * fire * 0.02) / (0.02 + 1.25 * out * out)
        expect((light * underLamp('IseEbi', out, lamp, fire)) / good, `燈 ${lamp} 火 ${fire} 離爐心 ${out.toFixed(2)}`).toBeGreaterThan(0.45)
      }
    })
    and('離開爐子就是原本的顏色；別的食材不受影響', () => { expect(underLamp('IseEbi', LAMP_CLEAR.off, 1, 1)).toBe(1); expect(underLamp('Kinki', 0, 1, 1)).toBe(1) })
  })
})
