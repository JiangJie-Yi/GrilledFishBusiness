import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { KITCHEN_DISHES, KITCHEN_IDS } from '@/data/kitchenDishes'
import { allPacked, BOX_CELL, boxFor, boxSize, CEDAR_SAYS, cedarPlan, packOf, plainRice, PULP_SAYS, PULP_TIERS, pulpTierFor, SET_CELLS, SET_CROWD_MIN, SET_GAP, SET_SAYS, setCellOf, setFits, type SetPlace, setPlan, settleTiers } from '@/game/guests/takeoutPack'
import { DISHES } from '@/data/menu'
import { SERVED_SHAPES } from '@/data/servedShapes'
import { tipIn } from '@/data/tipText'
import { takeoutSize } from '@/game/guests/takeout'
import { menuKindOf } from '@/game/kitchen/menuMix'
import { entryPull, pickOrders } from '@/game/kitchen/orderPick'
import { sideAllowed } from '@/game/kitchen/station'
import { takenAway } from '@/game/service/plateSize'

// (item 1780, the owner's 「做為不同種類便當的樣式，比方說玉子燒、小菜類..」)
feature('外帶的菜裝在哪個盒子', () => {
  scenario('烤的進杉木折箱、廚房做的進紙餐盒、味噌湯進湯杯', ({ then, and }) => {
    then('烤魚、烤串、飯糰放杉木折箱', () => {
      expect(boxFor('Saury')).toBe('cedar')
      expect(boxFor('Mackerel')).toBe('cedar')
      expect(boxFor('Onigiri')).toBe('cedar')
    })
    and('玉子燒、炸物、手卷、小菜放紙餐盒', () => {
      for (const id of ['Tamagoyaki', 'Omurice', 'Fries', 'Tempura', 'HandRoll', 'Edamame', 'Hiyayakko', 'Tsukemono']) expect(boxFor(id), id).toBe('pulp')
    })
    and('味噌湯照舊裝自己的湯杯，蛋花湯不外帶', () => {
      expect(boxFor('MisoSoup')).toBe('cup')
      expect(boxFor('EggDropSoup')).toBeNull()
    })
    and('爐子、油炸台、砧板的菜除了蛋花湯都有紙餐盒', () => {
      expect(KITCHEN_DISHES.filter((d) => boxFor(d.id) !== 'pulp').map((d) => d.id)).toEqual(['EggDropSoup'])
    })
  })

  scenario('一張單有烤魚也有玉子燒：杉木盒裝魚、紙餐盒裝玉子燒', ({ given, when, then, and }) => {
    given('外帶點了秋刀魚、玉子燒、味噌湯', (w) => { w.orders = ['Saury', 'Tamagoyaki', 'MisoSoup'] })
    when('分盒', (w) => { w.pack = packOf(w.orders) })
    then('杉木盒放一整條魚', (w) => { expect(w.pack.grilled).toBe(1); expect(w.pack.set).toBe(false) })
    and('紙餐盒放玉子燒', (w) => { expect(w.pack.pulp).toBe('Tamagoyaki') })
  })

  scenario('只點玉子燒的外帶：沒有杉木盒，等紙餐盒蓋好才算裝好', ({ given, then, and, but }) => {
    given('一張只有玉子燒的單', (w) => { w.o = { items: packOf(['Tamagoyaki']).grilled, packed: 0, pulp: 'Tamagoyaki', pulpIn: false } })
    then('杉木盒一塊都不用放', (w) => { expect(w.o.items).toBe(0) })
    and('紙餐盒還沒蓋上：還不能拿出去', (w) => { expect(allPacked(w.o)).toBe(false) })
    but('蓋上扣好就能拿', (w) => { expect(allPacked({ ...w.o, pulpIn: true })).toBe(true) })
  })

  scenario('兩個盒子都裝好才一起拿出去', ({ given, then, but }) => {
    given('魚放好了，紙餐盒還沒蓋', (w) => { w.o = { items: 2, packed: 2, pulp: 'Fries', pulpIn: false } })
    then('還不能拿', (w) => { expect(allPacked(w.o)).toBe(false) })
    but('沒有紙餐盒的單，魚放好就能拿（跟以前一樣）', () => { expect(allPacked({ items: 2, packed: 2 })).toBe(true) })
  })

  scenario('紙餐盒在備餐檯上疊，最多三層、不懸空', ({ then, and }) => {
    then('新的一盒放在最低的空層', () => {
      expect(pulpTierFor([])).toBe(0)
      expect(pulpTierFor([0])).toBe(1)
      expect(pulpTierFor([1])).toBe(0)
      expect(pulpTierFor([0, 1])).toBe(2)
    })
    and(`滿 ${PULP_TIERS} 層就不再往上疊`, () => { expect(pulpTierFor([0, 1, 2])).toBe(-1) })
    and('下面的被拿走，上面的照順序往下補，中間不留空', () => {
      expect(settleTiers([1, 2])).toEqual([0, 1])
      expect(settleTiers([2, 0])).toEqual([1, 0])
      expect(settleTiers([0, 2])).toEqual([0, 1])
    })
  })

  scenario('滑鼠指到紙餐盒，中日英都說得出它是什麼、誰裝的', ({ then, and }) => {
    then('中文', () => { expect(PULP_SAYS.title).toBe('外帶紙餐盒') })
    and('日文', () => {
      expect(tipIn(PULP_SAYS.title, 'ja')).toBe('持ち帰り用の紙容器')
      expect(tipIn(PULP_SAYS.hint, 'ja')).toBe('玉子焼き、揚げ物、手巻き、小鉢の持ち帰りはこれに詰める｜三番手が詰めて蓋を留め、弁当と一緒に袋に入れてお客さんへ')
    })
    and('英文', () => {
      expect(tipIn(PULP_SAYS.title, 'en')).toBe('Takeaway pulp box')
      expect(tipIn(PULP_SAYS.hint, 'en')).toBe('Tamagoyaki, fried food, hand rolls and small plates go out in these｜The third cook packs it and snaps it shut; it goes in the bag with the bento')
    })
  })
})

// (item 1783, the owner's 「free_japanese_bento_box___3d_food_model.glb 外帶便當盒，可以拿來用」)
/** every grilled kind on the menu, as big as its model is (takeoutPack's boxSize) */
// (item 2024: but what fills the great platter by itself, the lobster, the kinki and the two ayu on their skewers: only ever had at the bar)
const KINDS = Object.keys(SERVED_SHAPES).filter((id) => takenAway([id]))
/** every one of a box's things in its own cell, under the lid, none on another */
const laidWell = (plan: readonly SetPlace[]) => {
  for (const p of plan) {
    const r = BOX_CELL[p.cell], s = boxSize(p.id)
    expect(s.len * p.k, p.id).toBeLessThanOrEqual(p.along + 1e-9)
    expect(s.wid * p.k, p.id).toBeLessThanOrEqual(p.across + 1e-9)
    expect(s.hi * p.k, p.id).toBeLessThanOrEqual(r.room + 1e-9)
    expect(p.x - p.along / 2, p.id).toBeGreaterThanOrEqual(r.x0 - 1e-9)
    expect(p.x + p.along / 2, p.id).toBeLessThanOrEqual(r.x1 + 1e-9)
    expect(p.z - p.across / 2, p.id).toBeGreaterThanOrEqual(r.z0 - 1e-9)
    expect(p.z + p.across / 2, p.id).toBeLessThanOrEqual(r.z1 + 1e-9)
  }
  for (const a of plan) for (const b of plan) {
    if (a === b || a.cell !== b.cell) continue
    const apart = Math.max(Math.abs(a.x - b.x) - (a.along + b.along) / 2, Math.abs(a.z - b.z) - (a.across + b.across) / 2)
    expect(apart, `${a.id} ${b.id}`).toBeGreaterThanOrEqual(SET_GAP - 1e-9)
  }
}

feature('點兩樣以上烤物的外帶裝分格便當', () => {
  scenario('菜單上的定食外帶：整份烤物進分格便當，味噌湯照舊進湯杯', ({ given, when, then, and }) => {
    given('外帶點了鹽烤秋刀魚套餐', (w) => {
      const set = DISHES[0].bases.find((b) => b.id === 'saury')!
      w.orders = Object.entries(set.includes ?? {}).flatMap(([id, n]) => Array.from({ length: n }, () => id))
    })
    when('分盒', (w) => { w.pack = packOf(w.orders) })
    then('烤的五樣（魚、飯糰、獅子唐、杏鮑菇、馬鈴薯）都進分格便當，不用杉木盒', (w) => {
      expect(w.pack.set).toBe(true)
      expect(w.pack.grilled).toBe(5)
    })
    and('沒有紙餐盒', (w) => { expect(w.pack.pulp).toBeNull() })
    and('味噌湯不算在便當裡', (w) => { expect(w.orders).toContain('MisoSoup'); expect(boxFor('MisoSoup')).toBe('cup') })
  })

  scenario('每樣放在自己的格子：飯糰一格、魚或肉一格、蔬菜一格', ({ then, and }) => {
    then('飯糰放飯的那格', () => { expect(setCellOf('Onigiri')).toBe('rice') })
    and('魚、魷魚、蝦、雞肉串、五花、香腸放長的主菜格', () => {
      for (const id of ['Saury', 'Mackerel', 'Salmon', 'Squid', 'ShrimpSkewer', 'Yakitori', 'PorkBelly', 'Sausage']) expect(setCellOf(id), id).toBe('main')
    })
    and('烤蔬菜、菇、地瓜、年糕、米血放蔬菜那格', () => {
      for (const id of ['Shishito', 'KingOyster', 'Potato', 'SweetPotato', 'GrilledCorn', 'NetMochi', 'BloodCake']) expect(setCellOf(id), id).toBe('side')
    })
  })

  scenario('烤物兩樣以上裝分格便當，單點一樣放杉木折箱', ({ then, and, but }) => {
    then('一條魚配一樣蔬菜、兩種串、飯糰配蔬菜：分格便當', () => {
      for (const ids of [['Saury', 'Shishito'], ['Yakitori', 'PorkBelly'], ['Onigiri', 'Saury'], ['Onigiri', 'Potato'], ['Shishito', 'Potato']]) expect(setFits(ids), ids.join()).toBe(true)
    })
    and('單點一條魚、一串、一個飯糰：杉木折箱', () => { for (const id of KINDS) expect(setFits([id]), id).toBe(false) })
    and('一串烤的加一份薯條：烤的只有一樣，杉木折箱加紙餐盒', () => {
      const p = packOf(['Yakitori', 'Fries'])
      expect(p.set).toBe(false)
      expect(p.pulp).toBe('Fries')
    })
    but(`哪一格放不下（飯糰超過 ${SET_CELLS.rice} 個、其餘超過 ${SET_CELLS.main + SET_CELLS.side} 樣）就整份放杉木折箱，不分兩盒`, () => {
      expect(setFits(['Onigiri', 'Onigiri', 'Saury'])).toBe(false)
      expect(setFits(['Onigiri', 'Salmon', 'Potato', 'Eggplant', 'Shishito', 'KingOyster', 'Okra'])).toBe(false)
    })
    but('格子夠、但菜太大放不下（四條整魚）也放杉木折箱', () => { expect(setFits(['Saury', 'Mackerel', 'Hokke', 'Aji'])).toBe(false) })
  })

  scenario('看起來是一份便當：前面的長格一定有菜，沒點飯糰就鋪白飯', ({ given, then, and }) => {
    given('任兩樣烤物的每一種搭配', (w) => {
      w.plans = KINDS.flatMap((a, i) => KINDS.slice(i).map((b) => [a, b])).flatMap((ids) => { const p = setPlan(ids); return p ? [{ ids, p }] : [] })
    })
    then('長格都有東西', (w) => { for (const { ids, p } of w.plans) expect(p.some((x: SetPlace) => x.cell === 'main'), ids.join()).toBe(true) })
    and('排得進的都在自己那格、不出格、不互相壓到', (w) => { for (const { p } of w.plans) laidWell(p) })
    and('有飯糰就放飯糰，沒有就鋪白飯，不會空著', (w) => { for (const { ids, p } of w.plans) expect(plainRice(p), ids.join()).toBe(!ids.includes('Onigiri')) })
  })

  scenario('一晚的外帶三種盒子都看得到', ({ given, when, then, and }) => {
    given('四類各七樣的菜單，兩千張外帶與外送單', (w) => {
      let s = 7
      const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
      const by: Record<string, string[]> = {}
      for (const id of [...KINDS.filter((x) => !KITCHEN_IDS.has(x)), ...KITCHEN_DISHES.map((d) => d.id)]) (by[menuKindOf(id)] ??= []).push(id)
      const menu = Object.values(by).flatMap((l) => l.slice(0, 7)).map((id) => ({ parts: [{ id }] }))
      w.orders = Array.from({ length: 2000 }, () => {
        const got: string[] = []
        pickOrders(menu, Math.min(2, takeoutSize(r() < 0.5, r())), (e) => sideAllowed(got, [e.parts[0].id], false) && got.push(e.parts[0].id) > 0, r, entryPull)
        return got
      })
    })
    when('分盒', (w) => {
      const n = { cedar: 0, set: 0, pulp: 0 }
      for (const ids of w.orders) { const p = packOf(ids); if (p.set) n.set++; else if (p.grilled) n.cedar++; if (p.pulp) n.pulp++ }
      const all = n.cedar + n.set + n.pulp
      w.share = { cedar: n.cedar / all, set: n.set / all, pulp: n.pulp / all }
    })
    then('杉木折箱約四成', (w) => { expect(w.share.cedar).toBeGreaterThan(0.35); expect(w.share.cedar).toBeLessThan(0.5) })
    and('分格便當三到四成', (w) => { expect(w.share.set).toBeGreaterThan(0.28); expect(w.share.set).toBeLessThan(0.42) })
    and('紙餐盒約兩成到三成', (w) => { expect(w.share.pulp).toBeGreaterThan(0.17); expect(w.share.pulp).toBeLessThan(0.32) })
  })

  scenario('菜單上每一種烤物，只要有飯有主菜，都裝得進分格便當', ({ then, and }) => {
    const mains = KINDS.filter((id) => setCellOf(id) === 'main'), sides = KINDS.filter((id) => setCellOf(id) === 'side')
    then('飯糰配任何一種魚或肉都放得下', () => { for (const m of mains) expect(setFits(['Onigiri', m]), m).toBe(true) })
    and('再加任何一樣蔬菜也放得下', () => { for (const m of mains) for (const v of sides) expect(setFits(['Onigiri', m, v]), `${m} ${v}`).toBe(true) })
    and('配兩樣蔬菜的定食，百份裡有九十五份以上放得下（放不下的整份進杉木折箱）', () => {
      let all = 0, fits = 0
      for (const m of mains) sides.forEach((a, i) => { for (const b of sides.slice(i + 1)) { all++; if (setFits(['Onigiri', m, a, b])) fits++ } })
      expect(fits / all).toBeGreaterThan(0.95)
    })
  })

  scenario('照每樣菜的大小排進格子：不出格、不互相壓到、不頂到蓋子', ({ given, when, then, and }) => {
    given('外帶點了鹽烤秋刀魚套餐（飯糰、秋刀魚、獅子唐、杏鮑菇、馬鈴薯）', (w) => { w.orders = ['Onigiri', 'Saury', 'Shishito', 'KingOyster', 'Potato'] })
    when('照各樣的大小排', (w) => { w.plan = setPlan(w.orders) })
    then('排得下，每樣都有位置', (w) => {
      expect(w.plan).not.toBeNull()
      expect(w.plan.map((p: { id: string }) => p.id).sort()).toEqual([...w.orders].sort())
    })
    and(`縮最多 ${Math.round((1 - SET_CROWD_MIN) * 100)}%`, (w) => { for (const p of w.plan) expect(p.k, p.id).toBeGreaterThanOrEqual(SET_CROWD_MIN) })
    and(`每樣都在自己那格裡，高度在蓋子下面；同一格裡的兩樣至少隔 ${SET_GAP * 1000} 公釐，不疊在一起`, (w) => laidWell(w.plan))
    and('三樣蔬菜擠在一格會縮太小，杏鮑菇放到長格的秋刀魚旁邊，每樣都大一點', (w) => {
      expect(w.plan.find((p: { id: string }) => p.id === 'KingOyster').cell).toBe('main')
      expect(w.plan.filter((p: { cell: string }) => p.cell === 'side').map((p: { id: string }) => p.id).sort()).toEqual(['Potato', 'Shishito'])
    })
  })

  // (item 1824: they were laid 57 mm apart whatever their size: once the food was made its full size, a fish lay half in the next, and a
  // mackerel's back stood out through the lid)
  scenario('單點的烤物照大小排進杉木折箱：不互相壓到，蓋子蓋得上', ({ given, when, then, and }) => {
    given('菜單上每一種烤物，單點一樣、兩樣、三樣的每一種搭配', (w) => {
      const all = KINDS
      w.orders = all.flatMap((a, i) => [[a], ...all.slice(i).flatMap((b, j) => [[a, b], ...all.slice(i + j).map((c) => [a, b, c])])])
    })
    when('照各樣的大小排', (w) => { w.plans = w.orders.map((ids: string[]) => cedarPlan(ids)) })
    then('每一樣都有位置', (w) => { w.plans.forEach((p: SetPlace[], i: number) => expect(p.map((x) => x.id)).toEqual(w.orders[i])) })
    and('都在主菜格裡、不互相壓到、高度在蓋子下面', (w) => { for (const p of w.plans) laidWell(p) })
    and('單點一樣：最多縮兩成，看起來還是一整份', (w) => { for (const p of w.plans) if (p.length === 1) expect(p[0].k, p[0].id).toBeGreaterThanOrEqual(0.8) })
    and('矮的不會因為旁邊那樣太高跟著縮：馬鈴薯配秋刀魚，秋刀魚縮得比馬鈴薯少', () => {
      const [saury, potato] = cedarPlan(['Saury', 'Potato'])
      expect(saury.k).toBeGreaterThan(potato.k)
    })
  })

  scenario('定食加一份玉子燒：分格便當加紙餐盒，兩盒一起裝袋', ({ given, when, then, and }) => {
    given('外帶點了飯糰、鯖魚、獅子唐、玉子燒', (w) => { w.orders = ['Onigiri', 'Mackerel', 'Shishito', 'Tamagoyaki'] })
    when('分盒', (w) => { w.pack = packOf(w.orders) })
    then('烤的三樣進分格便當', (w) => { expect(w.pack.set).toBe(true); expect(w.pack.grilled).toBe(3) })
    and('玉子燒進紙餐盒', (w) => { expect(w.pack.pulp).toBe('Tamagoyaki') })
    and('烤的都放好、紙餐盒也蓋好了才一起拿', (w) => {
      expect(allPacked({ items: w.pack.grilled, packed: 3, pulp: 'Tamagoyaki', pulpIn: false })).toBe(false)
      expect(allPacked({ items: w.pack.grilled, packed: 3, pulp: 'Tamagoyaki', pulpIn: true })).toBe(true)
    })
  })

  scenario('三種盒子滑鼠指到各有各的名字，中日英都有', ({ then, and }) => {
    then('名字都不一樣', () => { expect(new Set([CEDAR_SAYS.title, PULP_SAYS.title, SET_SAYS.title]).size).toBe(3) })
    and('分格便當：日文、英文', () => {
      expect(tipIn(SET_SAYS.title, 'ja')).toBe('持ち帰り定食弁当')
      expect(tipIn(SET_SAYS.title, 'en')).toBe('Takeaway set bento')
      expect(tipIn(SET_SAYS.hint, 'ja')).not.toBe(SET_SAYS.hint)
      expect(tipIn(SET_SAYS.hint, 'en')).not.toBe(SET_SAYS.hint)
    })
    and('杉木折箱的說明改成只說烤物單點，也有日文、英文', () => {
      expect(tipIn(CEDAR_SAYS.hint, 'ja')).not.toBe(CEDAR_SAYS.hint)
      expect(tipIn(CEDAR_SAYS.hint, 'en')).not.toBe(CEDAR_SAYS.hint)
    })
  })
})
