import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { findItem, partName, recipeKey, signature, type Entry, type Seasoning } from '@/data/recipes'
import { menuPrice } from '@/game/money/economy'
import { entryPull, pickOrders } from '@/game/kitchen/orderPick'
import { sideAllowed } from '@/game/kitchen/station'
import { FLOW_KINDS, wantOf } from '@/game/guests/flow'
import { hasDish, isDish, sideChance } from '@/game/kitchen/sides'
import { carriedBy } from '@/game/service/obon'

// (item 1595, the owner's 「我發現有人單點白飯，外場還用托盤端過去」: one in a hundred sat at the bar had a bowl of rice with only a hand
// roll, an egg-drop soup or an omurice, and a single bowl went out on the tray as two did)

/** a small seeded random (mulberry32): the same every run */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const grill = DISHES.find((x) => x.id === 'grilledfish')!
/** a dish on the menu as the kitchen puts it up: `Saury|salt+lemon` */
const dish = (key: string): Entry => {
  const [id, s] = key.split('|')
  const dabs = signature((s ? s.split('+') : []) as Seasoning[])
  const item = findItem(grill, id)!
  const part = { id, dabs, name: partName(item, grill.roast?.names[id] ?? item.name, id, dabs, 'zh', 'grill'), ja: '' }
  return { key: recipeKey(id, dabs), shop: grill.id, name: part.name, ja: '', price: menuPrice(grill, part), parts: [part] }
}
/** a menu with what isn't a dish to have rice with among it: the hand roll, the omurice, the egg-drop soup, the grilled rice ball, the mochi */
const MENU = [
  'Saury|salt+lemon', 'Mackerel|salt+lemon', 'Yakitori|shichimi+salt', 'Squid|soy+shichimi', 'GrilledCorn|milk+soy', 'Potato|salt+miso',
  'Tamagoyaki', 'Fries', 'HandRoll', 'Omurice', 'EggDropSoup', 'Onigiri', 'NetMochi',
].map(dish)
/** `guests` sat at the bar order off it as the shop's do (shops/grill/Roasting's placeOrders: their dishes, then a bowl of miso soup and one
 * of rice alongside, each as likely as sideChance says, only with a dish to have it with); what each ordered */
const night = (guests: number, rand: () => number) => {
  const all: string[][] = []
  for (let i = 0; i < guests; i++) {
    const flow = FLOW_KINDS[Math.floor(rand() * FLOW_KINDS.length)]
    const orders: string[] = []
    pickOrders(MENU, Math.min(Math.max(1, wantOf(flow, rand(), rand())), 2), (e) => {
      if (!sideAllowed(orders, e.parts.map((p) => p.id), true)) return false
      orders.push(...e.parts.map((p) => p.id))
      return true
    }, rand, entryPull)
    if (hasDish(orders) && rand() < sideChance('soup', orders)) orders.push('MisoSoup')
    if (hasDish(orders) && rand() < sideChance('rice', orders)) orders.push('Rice')
    all.push(orders)
  }
  return all
}

feature('白飯、味噌湯跟著菜一起點，不會單點（第 1595 項）', () => {
  scenario('配飯的菜：烤物、炸物、蛋料理；飯物、湯、年糕、酒不算', ({ then, and }) => {
    then('烤魚、串燒、烤蔬菜、玉子燒、薯條、天婦羅都是菜', () => {
      for (const id of ['Saury', 'Yakitori', 'Squid', 'GrilledCorn', 'Potato', 'Tamagoyaki', 'Fries', 'Tempura']) expect(isDish(id), id).toBe(true)
    })
    and('白飯、味噌湯、蛋花湯、烤飯糰、手卷、蛋包飯、年糕、清酒都不是', () => {
      for (const id of ['Rice', 'MisoSoup', 'EggDropSoup', 'Onigiri', 'HandRoll', 'Omurice', 'NetMochi', 'Sake']) expect(isDish(id), id).toBe(false)
    })
  })

  scenario('沒有菜的客人不會加點白飯或味噌湯', ({ then, and }) => {
    then('只點手卷、蛋包飯、蛋花湯、烤飯糰或年糕：不加白飯', () => {
      for (const o of [['HandRoll'], ['Omurice'], ['EggDropSoup'], ['Onigiri'], ['NetMochi'], ['Onigiri', 'NetMochi']]) expect(sideChance('rice', o), o.join('+')).toBe(0)
    })
    and('也不加味噌湯', () => {
      for (const o of [['HandRoll'], ['Omurice'], ['EggDropSoup'], ['Onigiri'], []]) expect(sideChance('soup', o), o.join('+')).toBe(0)
    })
  })

  scenario('有菜的照舊：點了烤魚七成加白飯、六成加味噌湯，只點串燒或蔬菜的三成五、三成', ({ then, and }) => {
    then('秋刀魚（就算還點了手卷）', () => {
      expect(sideChance('rice', ['Saury'])).toBe(0.7)
      expect(sideChance('rice', ['HandRoll', 'Saury'])).toBe(0.7)
      expect(sideChance('soup', ['Saury'])).toBe(0.6)
    })
    and('雞肉串與年糕、玉子燒', () => {
      expect(sideChance('rice', ['Yakitori', 'NetMochi'])).toBe(0.35)
      expect(sideChance('rice', ['Tamagoyaki'])).toBe(0.35)
      expect(sideChance('soup', ['Tamagoyaki'])).toBe(0.3)
    })
  })

  scenario('一晚坐吧台的客人裡，點白飯的都有一道菜配，而且一樣常點白飯', ({ given, when, then, and }) => {
    given('菜單上有手卷、蛋包飯、蛋花湯、烤飯糰、年糕，也有烤魚、串燒、蔬菜、玉子燒、薯條', (w) => { w.menu = MENU.length })
    when('坐吧台的客人點了 300 晚、每晚 100 位', (w) => {
      const r = rng(1595)
      w.all = Array.from({ length: 300 }, () => night(100, r)).flat()
    })
    then('點了白飯的客人，每一位都有一道配飯的菜', (w) => {
      const all = w.all as string[][]
      expect(all.filter((o) => o.includes('Rice') && !hasDish(o)).length).toBe(0)
      expect(all.filter((o) => o.includes('MisoSoup') && !hasDish(o)).length).toBe(0)
    })
    and('每 100 位裡還是有四成以上加點白飯', (w) => {
      const all = w.all as string[][]
      expect(all.filter((o) => o.includes('Rice')).length / all.length).toBeGreaterThan(0.4)
    })
  })
})

feature('只端一碗時外場用手端，兩樣以上才用托盤（第 1595 項）', () => {
  scenario('一位客人只有一碗白飯，或只有一碗味噌湯：用手端', ({ then }) => {
    then('一碗白飯、一碗味噌湯', () => {
      expect(carriedBy([{ rice: true, soup: false }])).toBe('hand')
      expect(carriedBy([{ rice: false, soup: true }])).toBe('hand')
    })
  })
  scenario('兩樣以上用托盤', ({ then, and }) => {
    then('同一位客人的白飯加味噌湯', () => { expect(carriedBy([{ rice: true, soup: true }])).toBe('tray') })
    and('兩位客人各一碗', () => { expect(carriedBy([{ rice: true, soup: false }, { rice: false, soup: true }])).toBe('tray') })
    and('一碗跟著他的魚一起端（盤子也在托盤上）', () => { expect(carriedBy([{ rice: true, soup: false, with: true }])).toBe('tray') })
    and('料理台做的菜（玉子燒、薯條……）', () => { expect(carriedBy([{ rice: false, soup: false, dish: 'Tamagoyaki' }])).toBe('tray') })
  })
})
