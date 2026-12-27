import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { MAIN_PULL, PULL, pullOf, STANDARDS } from '@/data/appeal'
import { FISH } from '@/data/foodKinds'
import { findItem, partName, recipeKey, signature, type Entry, type Seasoning } from '@/data/recipes'
import { menuPrice } from '@/game/money/economy'
import { entryPull, mainPull, pickOrders } from '@/game/kitchen/orderPick'
import { sideAllowed } from '@/game/kitchen/station'
import { dishCap, FLOW_KINDS, wantOf } from '@/game/guests/flow'
import { takeoutSize } from '@/game/guests/takeout'
import { menuKindOf, menuMix, mixFirst, standardsDue, standardsFirst } from '@/game/kitchen/menuMix'
import { trialIdeas } from '@/game/kitchen/research'

// (item 1594, the owner's 「我發現都沒人點烤地瓜跟馬鈴薯?」: the kitchen's menus left them off (on 15% of those it made), and on a menu every
// dish was picked alike, the fish no more than a cucumber)

/** a small seeded random (mulberry32): the same every run */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** a dish rolls `r` (0..1) in turn, the last one ever after */
const rolls = (...r: number[]) => { let i = 0; return () => r[Math.min(i++, r.length - 1)] }
const grill = DISHES.find((x) => x.id === 'grilledfish')!
/** a dish on the menu as the kitchen puts it up: `Potato|salt+miso` */
const dish = (key: string): Entry => {
  const [id, s] = key.split('|')
  const dabs = signature((s ? s.split('+') : []) as Seasoning[])
  const item = findItem(grill, id)!
  const part = { id, dabs, name: partName(item, grill.roast?.names[id] ?? item.name, id, dabs, 'zh', 'grill'), ja: '' }
  return { key: recipeKey(id, dabs), shop: grill.id, name: part.name, ja: '', price: menuPrice(grill, part), parts: [part] }
}
/** twenty, five of each kind, the sweet potato and the potato among the vegetables with the corn, the king oyster and the onion (dishes at
 * about their price) */
const MENU = [
  'Saury|salt+lemon', 'Salmon|salt+miso', 'Gindara|miso+soy', 'Nodoguro|salt+yuzu', 'Mackerel|salt+lemon',
  'Yakitori|shichimi+salt', 'PorkBelly|shichimi+yuzu', 'Squid|soy+shichimi', 'Scallop|miso+soy', 'ShrimpSkewer|lemon+salt',
  'SweetPotato|milk+peanut', 'Potato|salt+miso', 'GrilledCorn|milk+soy', 'KingOyster|miso+soy', 'Onion|salt+soy',
  'Fries', 'Tempura', 'Tamagoyaki', 'Omurice', 'HandRoll',
].map(dish)
type By = 'seat' | 'walk' | 'call' | 'app'
/** `guests` customers order off `menu` as the shop's do (shops/grill/Roasting's placeOrders: how many they want, dishCap at most; one dish off
 * the stove or the fryer a customer sat in, none to take away; stock enough), each dish's count, how many of them had a fish (`withFish`) and what it came to (`bill`) */
const evening = (menu: readonly Entry[], guests: number, by: By, rand: () => number) => {
  const n: Record<string, number> = {}
  for (let i = 0; i < guests; i++) {
    const flow = FLOW_KINDS[Math.floor(rand() * FLOW_KINDS.length)]
    const want = by === 'seat' ? Math.max(1, wantOf(flow, rand(), rand())) : takeoutSize(by === 'app', rand())
    const orders: string[] = []
    pickOrders(menu, Math.min(want, dishCap(false, by === 'seat')), (e) => {
      if (!sideAllowed(orders, e.parts.map((p) => p.id), by === 'seat')) return false
      orders.push(...e.parts.map((p) => p.id))
      n.bill = (n.bill ?? 0) + e.price
      return true
    }, rand, (e) => entryPull(e) * (by === 'seat' ? mainPull(orders, e.parts) : 1))
    if (orders.some((id) => FISH.includes(id))) n.withFish = (n.withFish ?? 0) + 1
    for (const id of orders) n[id] = (n[id] ?? 0) + 1
  }
  return n
}
const per100 = (n: Record<string, number>, guests: number, id: string) => (100 * (n[id] ?? 0)) / guests
const fishOn = MENU.map((e) => e.parts[0].id).filter((id) => menuKindOf(id) === 'fish')
const fishEach = (n: Record<string, number>, guests: number) => fishOn.reduce((s, id) => s + per100(n, guests, id), 0) / fishOn.length

feature('客人挑菜照人氣：烤地瓜、烤馬鈴薯常被點，但不比魚多（第 1594 項）', () => {
  scenario('每道菜被挑到的機會：魚最多，地瓜與馬鈴薯比一般的菜多', ({ then, and }) => {
    then('一般的菜是 1，魚比地瓜、馬鈴薯多', () => {
      expect(pullOf('GrilledCorn')).toBe(1)
      for (const id of FISH) for (const t of STANDARDS) expect(pullOf(id), `${id} vs ${t}`).toBeGreaterThan(pullOf(t))
    })
    and('地瓜與馬鈴薯比一般的菜多', () => { for (const t of STANDARDS) expect(pullOf(t)).toBeGreaterThan(1) })
    and('套餐照它的魚算', () => { expect(entryPull({ parts: [{ id: 'Saury' }, { id: 'Onigiri' }, { id: 'Potato' }] })).toBe(PULL.Saury) })
  })
  scenario('骰子照人氣落點：人氣高的佔的那段比較長', ({ given, when, then }) => {
    given('菜單上一道小黃瓜（1）、一道烤魚（2 倍）', (w) => { w.menu = ['Cucumber', 'Saury']; w.pull = (id: string) => (id === 'Saury' ? 2 : 1) })
    when('骰子落在 0.30、0.40', (w) => { w.got = pickOrders(w.menu, 2, () => true, rolls(0.3, 0.4), w.pull) })
    then('0.30 在小黃瓜那段（前三分之一），0.40 已經在魚那段', (w) => { expect(w.got).toEqual(['Cucumber', 'Saury']) })
  })
  scenario('沒給人氣時跟以前一樣每道一樣多', ({ when, then }) => {
    when('骰子落在 0.9、0.1，兩道菜', (w) => { w.got = pickOrders(['秋刀魚', '鯖魚'], 2, () => true, rolls(0.9, 0.1)) })
    then('落在後一道、前一道', (w) => { expect(w.got).toEqual(['鯖魚', '秋刀魚']) })
  })
  scenario('兩樣都在菜單上、有庫存時，一晚 100 位客人裡會有人點地瓜和馬鈴薯，而且不比魚多', ({ given, when, then, and }) => {
    given('菜單 20 道：魚、串燒、蔬菜（地瓜、馬鈴薯、玉米、杏鮑菇、洋蔥）、飯物小菜各 5 道，庫存都夠', (w) => { w.menu = MENU })
    when('坐下來的客人一晚 100 位，連開 300 晚', (w) => {
      const rand = rng(1594)
      w.nights = Array.from({ length: 300 }, () => evening(w.menu, 100, 'seat', rand))
      w.all = {} as Record<string, number>
      for (const n of w.nights) for (const [k, q] of Object.entries(n as Record<string, number>)) w.all[k] = (w.all[k] ?? 0) + q
    })
    then('幾乎每一晚都有人點地瓜、有人點馬鈴薯（300 晚裡沒人點的不到 3 晚）', (w) => {
      for (const t of STANDARDS) expect(w.nights.filter((n: Record<string, number>) => !n[t]).length, t).toBeLessThan(3)
    })
    and('每 100 位裡，地瓜、馬鈴薯各比玉米、杏鮑菇、洋蔥多', (w) => {
      for (const t of STANDARDS) for (const v of ['GrilledCorn', 'KingOyster', 'Onion']) expect(per100(w.all, 30000, t), `${t} vs ${v}`).toBeGreaterThan(per100(w.all, 30000, v))
    })
    and('但不比一道魚多，更比全部的魚少得多', (w) => {
      for (const t of STANDARDS) {
        expect(per100(w.all, 30000, t), t).toBeLessThan(fishEach(w.all, 30000))
        expect(per100(w.all, 30000, t) * 3, t).toBeLessThan(fishOn.reduce((s, id) => s + per100(w.all, 30000, id), 0))
      }
    })
  })
  scenario('坐進吧台的客人先點一條魚，再照口味點別的（第 1965 項）', ({ given, when, then, and }) => {
    given('同一份菜單', (w) => { w.menu = MENU })
    when('坐下來 20,000 位，外帶也 20,000 位', (w) => {
      const rand = rng(1965)
      w.seat = evening(w.menu, 20000, 'seat', rand); w.walk = evening(w.menu, 20000, 'walk', rand)
    })
    then('坐下來的四位裡有三位以上點了魚，外帶的照舊各點各的', (w) => {
      expect(per100(w.seat, 20000, 'withFish')).toBeGreaterThan(75)
      expect(per100(w.walk, 20000, 'withFish')).toBeLessThan(60)
    })
    and('點過魚以後別的菜照人氣輪，不會人人點兩條魚', (w) => {
      expect(fishOn.reduce((s, id) => s + per100(w.seat, 20000, id), 0)).toBeLessThan(1.6 * per100(w.seat, 20000, 'withFish'))
      expect(mainPull(['Saury'], [{ id: 'Salmon' }])).toBe(1); expect(mainPull([], [{ id: 'Salmon' }])).toBe(MAIN_PULL); expect(mainPull([], [{ id: 'Okra' }])).toBe(1)
    })
    and('地瓜、馬鈴薯還是有人點', (w) => { for (const t of STANDARDS) expect(per100(w.seat, 20000, t), t).toBeGreaterThan(5) })
  })
  scenario('外帶、打電話來、外送平台的單也一樣', ({ given, when, then }) => {
    given('同一份菜單（外帶的不點爐灶與油炸的菜）', (w) => { w.menu = MENU })
    when('三種各 20,000 位', (w) => {
      const rand = rng(15940)
      w.by = Object.fromEntries((['walk', 'call', 'app'] as By[]).map((by) => [by, evening(w.menu, 20000, by, rand)]))
    })
    then('每一種都點地瓜與馬鈴薯，比玉米多、比一道魚少', (w) => {
      for (const by of ['walk', 'call', 'app']) {
        const n = w.by[by] as Record<string, number>
        for (const t of STANDARDS) {
          expect(per100(n, 20000, t), `${by} ${t}`).toBeGreaterThan(per100(n, 20000, 'GrilledCorn'))
          expect(per100(n, 20000, t), `${by} ${t}`).toBeLessThan(fishEach(n, 20000))
        }
      }
    })
  })
})

/** the kitchen's ideas as the cooks would put them up, the best first, a food at most twice (app/domains/chef's makeMenu, without its dice) */
const ideas = (has: (id: string) => boolean = () => true) => {
  const per = new Map<string, number>()
  return trialIdeas(grill).filter((x) => has(x.id)).sort((a, b) => b.taste - a.taste).filter((x) => {
    const k = per.get(x.id) ?? 0
    if (k >= 2) return false
    per.set(x.id, k + 1)
    return true
  })
}
const onMenu = (ids: readonly { id: string; dabs: Seasoning[] }[]) => ids.map((x) => ({ key: recipeKey(x.id, x.dabs), parts: [{ id: x.id }] }))

feature('廚房的定番：烤地瓜、烤馬鈴薯排上菜單（第 1594 項）', () => {
  scenario('一鍵排菜單（或自動經營排的）時，有貨就各排一道地瓜、馬鈴薯', ({ when, then, and }) => {
    when('二廚從空的菜單排 20 道', (w) => { w.made = mixFirst(standardsFirst(ideas(), []), [], 20).slice(0, 20) })
    then('地瓜一道、馬鈴薯一道', (w) => {
      const ids = w.made.map((x: { id: string }) => x.id)
      for (const t of STANDARDS) expect(ids.filter((id: string) => id === t), t).toHaveLength(1)
    })
    and('照樣四類各 5 道，可以開業', (w) => { expect(menuMix(onMenu(w.made), 20).ok).toBe(true) })
  })
  scenario('菜單上已經有的不再多排，沒貨的不排', ({ given, when, then }) => {
    given('菜單上已有一道烤馬鈴薯，庫房沒有地瓜', (w) => { w.menu = [{ parts: [{ id: 'Potato' }] }]; w.has = (id: string) => id !== 'SweetPotato' })
    when('二廚再排', (w) => { w.order = standardsFirst(ideas(w.has), w.menu).map((x) => x.id) })
    then('地瓜沒有排進去、馬鈴薯也沒有排在前面', (w) => {
      expect(w.order).not.toContain('SweetPotato')
      expect(w.order[0]).not.toBe('Potato')
    })
  })
  scenario('以前排好的菜單沒有它們：開店前補上', ({ given, then, and }) => {
    given('一份 20 道、四類齊全、沒有地瓜與馬鈴薯的菜單', (w) => { w.menu = onMenu(mixFirst(ideas(), [], 20).slice(0, 20)) })
    then('可以開業', (w) => { expect(menuMix(w.menu, 20).ok).toBe(true) })
    and('要補的是地瓜、馬鈴薯', (w) => { expect(standardsDue(w.menu)).toEqual(['SweetPotato', 'Potato']) })
    and('二廚補的時候先排的就是它們，各一道', (w) => {
      expect(mixFirst(standardsFirst(ideas(), w.menu), w.menu, 20).slice(0, 2).map((x) => x.id)).toEqual(['SweetPotato', 'Potato'])
    })
  })
})
