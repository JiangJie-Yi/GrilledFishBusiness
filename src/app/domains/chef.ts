// (item 1140: out of App.tsx) the chef: cooking, the menu he makes, his talk; buying in and restocking
import { type Dish as DishInfo, DISHES } from '@/data/menu'
import { type Seasoning, findItem, signature, recipeKey, MENU_MIN, MENU_MAX, partName, SEASON_NAME, houseLeft, withWay } from '@/data/recipes'
import { money as sumSaid } from '@/data/currency'
import { usedBy, takesOf, bagsRoom, partCost, menuPrice, goodsOf, plus, roomFor, costOf, averageOrder, eachOrder, topUpOrder, hasFood, takeNeed, stockBudget, dearGood } from '@/game/money/economy'
import { RICE_STOCK, riceGood, riceGoodIn, riceSaid, sackCost } from '@/game/kitchen/riceKinds'
import { riceNow } from '@/shops/grill/kitchen/riceStore'
import { dishName, understand, bestDabs, expectedTaste, cookable } from '@/game/kitchen/chefChat'
import { nameIn, tl } from '@/data/i18n'
import { ingredientName } from '@/data/storage'
import { freshIdeas, idealSteps, trialIdeas } from '@/game/kitchen/research'
import { effective } from '@/data/staff'
import { LATE, SHOP } from '@/game/world/shopState'
import { KITCHEN_IDS, entriesBySection } from '@/data/kitchenDishes'
import { mixFirst, standardsFirst } from '@/game/kitchen/menuMix'
import { CHEF_TALK } from '@/data/chefTalk'
import { personName } from '@/data/people'
import { useState, useRef } from 'react'
import type { Talk } from '@/game/types'
import { ALL_ITEMS } from '@/app/dishes'
import { dayPrice, marketDay, pricesOn } from '@/game/money/market'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { hhmm } from '@/game/world/clock'
import { SEASON_GOODS, GARNISH_GOODS } from '@/game/stock/supplies'
import { tossSpoiled } from '@/game/stock/lots'
import type { Restock } from '@/ui/panels/Menu'
import { foodWhere, ON_ORDER, orderIn, riceBuy, withOrders } from '@/shops/grill/stock/onOrder'
import { JUG } from '@/game/stock/jugStock'
import { packsOf } from '@/game/stock/supplyTable'
import { rackFits } from '@/game/stock/jugRack'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { TastingPart } from './tasting'
import type { ShopCore } from '@/app/core/shop'
import type { GuestsPart } from './guests'
import type { StockPart } from './stock'

export function useChef(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, tastingPart: TastingPart, guestsPart: GuestsPart, stockPart: StockPart) {
  const { lang } = chatCore
  const { book, entriesOf, savings, setMenuBy } = moneyCore
  /** (item 1645) what may be spent on the stock: the cash, and past nought the suppliers' credit, down to the line where it closes */
  const budget = stockBudget(savings)
  const { ai, hired, staffOf } = shopCore
  const { active, dish, orders, setLots, setOrders, setStock, shiftStockRef, stock } = kitchenCore
  const { notes, setNotes } = tastingPart
  const { guestsBy } = guestsPart
  const { lotsNow } = stockPart
  /**
   * The second chef cooks these, in turn, as many as there's food for (up to max): each uses up its food from stock,
   * costs its ingredients, and goes in the notebook as a try, like the owner's own. How it comes out is what it
   * ought to (plan.taste), better or worse by how good he is. Returns what he made.
   */
  const chefCook = (d: DishInfo, plans: { id: string; dabs: Seasoning[]; taste: number }[], max: number, skills: number | number[]) => {
    let left = { ...stock }
    let spent = 0
    const made: { id: string; dabs: Seasoning[]; taste: number; name: string }[] = []
    for (const x of plans) {
      if (made.length >= max) break
      // (item 1362: one made of the shop's own food out of what it's made of, a sweet potato sliced as its slices are wanted)
      const next = takeNeed(left, usedBy(d, x.id))
      if (!next) continue
      left = next
      spent += partCost(d, { id: x.id, dabs: x.dabs, name: '', ja: '' }, riceNow())
      // (several cooks take turns, dish by dish, each as able as they are)
      const skill = Array.isArray(skills) ? skills[made.length % skills.length] : skills
      const taste = Math.round(Math.max(5, Math.min(98, x.taste + (skill - 0.7) * 15 + (Math.random() - 0.5) * (1 - skill) * 30)))
      made.push({ id: x.id, dabs: x.dabs, taste, name: dishName(d, x.id, x.dabs, lang) })
    }
    if (!made.length) return made
    setStock(left)
    book('food', spent, 'research')
    setNotes((all) => {
      const next = { ...all }
      for (const tr of made) {
        const item = findItem(d, tr.id)!
        next[tr.id] = { name: nameIn(lang, item), tries: [...(next[tr.id]?.tries ?? []), { taste: tr.taste, doneness: 1.1,
          dabs: Object.fromEntries(tr.dabs.map((k) => [k, 1])), ...(d.roast ? { steps: idealSteps(tr.dabs) } : {}), at: Date.now() }] }
      }
      return next
    })
    return made
  }
  /** (item 2028) what a dish is called, whichever order its seasonings come in: one name, one dish; and what those on the menu are (a set's each of its own) */
  const calledAs = (d: DishInfo, id: string, dabs: Seasoning[]) => dishName(d, id, signature(dabs), 'zh')
  const onMenu = (d: DishInfo) => new Set(entriesOf(d.id).flatMap((e) => e.parts.map((p) => calledAs(d, p.id, p.dabs))))
  /** the dishes not yet tried nor on the menu (item 2028), the best first (a less able chef is less sure which those are); (item 2024) none of what's dear to buy (the lobster, the
   * kinki): made only when it's asked for by name */
  const untriedIdeas = (d: DishInfo, skill: number) => {
    const known = onMenu(d)
    for (const [id, n] of Object.entries(notes)) if (findItem(d, id)) for (const tr of n.tries) known.add(calledAs(d, id, signature(tr.dabs)))
    return freshIdeas(trialIdeas(d).filter((x) => !dearGood(x.id)), known, (x) => calledAs(d, x.id, x.dabs))
      .map((x) => ({ ...x, guess: x.taste + (Math.random() - 0.5) * (1 - skill) * 40 }))
      .sort((a, b) => b.guess - a.guess)
  }
  const chefNow = (d: DishInfo) => {
    const c = staffOf(d.id, 'chef')[0] ?? staffOf(d.id, 'sous')[0]
    return c ? { c, skill: effective(c, hired[d.id]?.[c.id]?.fatigue ?? 0, LATE.on) } : null
  }
  /** everyone in the kitchen who can try dishes out: the second chef and the third, each with how able they are now */
  const cooksNow = (d: DishInfo) => [...staffOf(d.id, 'chef'), ...staffOf(d.id, 'sous')]
    .map((c) => ({ c, skill: effective(c, hired[d.id]?.[c.id]?.fatigue ?? 0, LATE.on) }))
  /**
   * A whole menu at once: the kitchen (second and third chef taking turns) works out n dishes it hasn't put up yet —
   * not only the surest, a few of their own fancy among them, each food at most twice — and they go up at a sensible
   * price. Returns what went up, and who made it.
   */
  const makeMenu = (d: DishInfo, n: number) => {
    // (item 1917: the menu's changed with the shop shut only)
    if (SHOP.open) return { up: [], who: '' }
    const cooks = cooksNow(d)
    const listed = new Set(entriesOf(d.id).map((e) => e.key))
    // (item 1977: and what's ordered counted with it: a new shop's menu is made up while its first van's still unloading)
    // (item 2024: nor what's dear to buy, the lobster and the kinki: put on by the owner, or not at all)
    const pool = trialIdeas(d).filter((x) => !dearGood(x.id) && !listed.has(recipeKey(x.id, x.dabs)) && hasFood(d, withOrders(stock), x.id))
      .map((x) => ({ ...x, pick: x.taste + Math.random() * 18 })).sort((a, b) => b.pick - a.pick)
    // (the menu's every section with something in it (item 470, the owner's 「菜單在整合一下」): the dishes off the fire (the fried, the egg's,
    // the rice's, the soup's) put up first, one each that's in stock; the grill's after them, the best first)
    pool.sort((a, b) => Number(KITCHEN_IDS.has(b.id)) - Number(KITCHEN_IDS.has(a.id)))
    // (dev: a menu with none of them, to weigh an evening against (tests/e2e/flowhealth.mjs NOKITCHEN=1))
    if (import.meta.env.DEV && (window as unknown as { __noKitchen?: boolean }).__noKitchen) pool.splice(0, pool.length, ...pool.filter((x) => !KITCHEN_IDS.has(x.id)))
    const per = new Map<string, number>()
    const chosen = pool.filter((x) => {
      const n = per.get(x.id) ?? 0
      if (n >= 2) return false
      per.set(x.id, n + 1)
      return true
    })
    const made: { id: string; dabs: Seasoning[]; taste: number; name: string }[] = []
    // (they take turns, dish by dish)
    // (item 617, the owner's 「要平均分類」: the kinds short of their share of the menu taken first, the rest after, each kind's best first)
    // (item 1594, the owner's 「我發現都沒人點烤地瓜跟馬鈴薯?」: the standards first, a dish of each the menu hasn't (game/kitchen/menuMix's
    // standardsFirst): by taste alone the potatoes were on 15% of the menus made, outranked by the aubergine, the daikon, the leek)
    made.push(...chefCook(d, mixFirst(standardsFirst(chosen, entriesOf(d.id)), entriesOf(d.id), MENU_MIN[d.id] ?? 1), n, cooks.map((ck) => ck.skill)))
    const room = MENU_MAX - entriesOf(d.id).length
    const up = made.slice(0, Math.max(0, room))
    if (up.length) setMenuBy((m) => {
      const cur = m[d.id] ?? []
      const add = up.map((x) => {
        const item = findItem(d, x.id)!
        // (its seasonings in their own order (item 470): miso and soy and soy and miso are the one dish, not two 味噌烤銀鱈 on the menu)
        const dabs = signature(x.dabs)
        const part = { id: x.id, dabs, name: partName(item, d.roast?.names[x.id] ?? item.name, x.id, dabs, 'zh', d.roast ? 'grill' : 'plain'),
          ja: partName(item, d.roast?.names[x.id] ?? item.name, x.id, dabs, 'ja', d.roast ? 'grill' : 'plain') }
        // (item 2021: what's made with a dearer rice asked a little more for)
        return { key: recipeKey(x.id, dabs), shop: d.id, name: part.name, ja: part.ja, price: menuPrice(d, part, riceNow()), parts: [part] }
      }).filter((e, i, all) => !cur.some((c) => c.key === e.key) && all.findIndex((o) => o.key === e.key) === i)
      // (listed in the menu's sections' order: 烤物, 炸物, 玉子・蛋料理, 飯物, 湯, 飲料)
      return { ...m, [d.id]: entriesBySection([...cur, ...add]).slice(0, MENU_MAX) }
    })
    const who = cooks.length > 1 ? CHEF_TALK[lang].together(personName(cooks[0].c, lang), personName(cooks[1].c, lang)) : personName(cooks[0].c, lang)
    return { up, who }
  }
  // talking with the second chef, at each shop: what was said both ways, and the dish he last offered to make
  const [talkBy, setTalkBy] = useState<Record<string, Talk[]>>({})
  const talkSeq = useRef(0)
  const offered = useRef<Record<string, { id: string; dabs: Seasoning[] } | null>>({})
  const addTalk = (shop: string, from: Talk['from'], text: string) =>
    setTalkBy((b) => ({ ...b, [shop]: [...(b[shop] ?? []).slice(-40), { id: ++talkSeq.current, from, text }] }))
  /**
   * The owner says something to the second chef: he works out what's wanted (game/chefChat) and answers — cooks the
   * dish asked for (choosing the seasoning himself if none was said), tries a few of his own choosing, says what
   * suits a food (and offers to make it: a 「好」 next has him do it), or how the stock is.
   */
  const chefChat = (d: DishInfo, text: string) => {
    const now = chefNow(d)
    if (!now || !text.trim()) return
    addTalk(d.id, 'me', text.trim())
    const T = CHEF_TALK[lang]
    const { skill } = now
    let intent = understand(text, d)
    const offer = offered.current[d.id]
    offered.current[d.id] = null
    if (intent.kind === 'yes') intent = offer ? { kind: 'make', ...offer } : { kind: 'makeWhat' }
    const nameOf = (id: string, dabs: Seasoning[]) => dishName(d, id, dabs, lang)
    const foodOf = (id: string) => (d.roast?.names[id] && lang === 'zh' ? d.roast.names[id] : nameIn(lang, findItem(d, id)!))
    // how he'd say what goes on (撒點鹽, 刷醬油…)
    const how = (k: Seasoning) => lang === 'ja' ? SEASON_NAME.ja[k]
      : ({ salt: '撒點鹽', soy: '刷醬油', milk: '淋煉乳', peanut: '撒花生粉', miso: '抹味噌', wasabi: '配山葵', shichimi: '撒七味粉',
        yuzu: '點柚子胡椒', lemon: '擠檸檬' } as Record<string, string>)[k] ?? SEASON_NAME.zh[k]
    let reply: string
    switch (intent.kind) {
      case 'make': {
        const chose = intent.dabs === null
        const best = bestDabs(d, intent.id)
        // (left to him, a less able chef sometimes reaches for the second best)
        // (item 2024: one named for how it's made, always so, whatever else is on it)
        const dabs = intent.dabs ?? withWay(intent.id, best.length ? [Math.random() < skill || best.length < 2 ? best[0] : best[1]] : [])
        const exp = expectedTaste(d, intent.id, dabs)
        const made = chefCook(d, [{ id: intent.id, dabs, taste: exp }], 1, skill)
        const name = nameOf(intent.id, dabs)
        reply = made.length ? (exp < 50 ? T.warn(name) : '') + T.made(name, made[0].taste, chose, onMenu(d).has(calledAs(d, intent.id, dabs))) : T.noStock(name)
        break
      }
      case 'batch': {
        const made = chefCook(d, untriedIdeas(d, skill), intent.n, skill)
        reply = made.length ? T.batch(made.map((m) => m.name)) : T.batchNone()
        break
      }
      case 'fresh': {
        // (item 2024) the house's new dishes not tried yet, each made its own way, those there's food for; the rest, what to buy in first and for how much
        const left = houseLeft(notes), can = left.filter((id) => hasFood(d, stock, id))
        const made = chefCook(d, can.map((id) => { const dabs = withWay(id, []); return { id, dabs, taste: expectedTaste(d, id, dabs) } }), can.length, skill)
        const short = left.filter((id) => !can.includes(id)).flatMap((id) => Object.keys(takesOf(d, id)).filter((k) => !(stock[k] > 0)))
          .filter((k, i, all) => all.indexOf(k) === i).map((k) => { const g = findItem(d, k)!; return `${ingredientName(g, lang)} ${sumSaid(dayPrice(g, marketDay(getClock())))}` })
        reply = [made.length ? T.batch(made.map((m) => m.name)) : '', short.length ? T.newNeeds(short) : ''].filter(Boolean).join(lang === 'en' ? ' ' : '') || T.newNone()
        break
      }
      case 'menu': {
        // a whole menu at once (see makeMenu), no more than the menu has room for (item 1155: 「我菜單要滿」 asks for as many as fit;
        // none cooked past them), and he says so when it's full already
        if (SHOP.open) { reply = T.menuShut(); break }
        const room = MENU_MAX - entriesOf(d.id).length
        if (room <= 0) { reply = T.menuFull(MENU_MAX); break }
        const { up, who } = makeMenu(d, Math.min(intent.n, room))
        // (item 1999: what's short ordered already, on its way or by the front door: when it's in, not to order it)
        const min = minutesNow(), at = foodWhere(min), day = (due: number) => (Math.floor(due / 1440) > Math.floor(min / 1440) ? tl(lang, '明天 ', '明日', 'tomorrow at ') : tl(lang, '', '', 'at '))
        reply = up.length ? T.menuMade(up.map((m) => m.name), who) : at === null ? T.menuNone() : T.menuWaits(typeof at === 'string' ? at : { when: day(at.due) + hhmm(at.due % 1440) })
        break
      }
      case 'advise': {
        if (intent.id) {
          const best = bestDabs(d, intent.id)
          const dabs = best.length ? [best[0]] : []
          offered.current[d.id] = { id: intent.id, dabs }
          reply = best.length ? T.advise(foodOf(intent.id), how(best[0]), nameOf(intent.id, dabs))
            : d.roast ? T.advisePlain(foodOf(intent.id)) : T.adviseAny(nameOf(intent.id, []))
        } else {
          const idea = untriedIdeas(d, skill)[0]
          if (idea) offered.current[d.id] = { id: idea.id, dabs: idea.dabs }
          reply = idea ? T.adviseAny(nameOf(idea.id, idea.dabs)) : T.adviseNone()
        }
        break
      }
      case 'stock': {
        const goods = goodsOf(d)
        // (item 1665: the stock named as the stock's cards name it, the ingredient: 鮮蝦 not 蝦串)
        // (item 2021: the rice by its weight)
        const low = goods.filter((g) => (stock[g.id] ?? 0) < 3).map((g) => `${ingredientName(g, lang)}${tl(lang, '剩', '残り', ' left')} ${g.id === RICE_STOCK ? riceSaid(stock[g.id] ?? 0) : stock[g.id] ?? 0}`)
        reply = goods.every((g) => !(stock[g.id] ?? 0)) ? T.stockEmpty() : T.stock(low.slice(0, 6))
        break
      }
      case 'byKind': {
        // a kind of food: the best of it there's food for (one not tried yet, if any); asked about, he offers it,
        // otherwise he just makes it
        const label = intent.food[lang]
        const have = intent.ids.filter((id) => hasFood(d, stock, id))
        const idea = untriedIdeas(d, skill).find((x) => have.includes(x.id))
          ?? have.filter((id) => !dearGood(id)).map((id) => ({ id, dabs: bestDabs(d, id).slice(0, 1) }))
            .sort((a, b) => expectedTaste(d, b.id, b.dabs) - expectedTaste(d, a.id, a.dabs))[0]
        if (!idea) {
          reply = T.byKindNone(label)
        } else if (intent.ask) {
          offered.current[d.id] = { id: idea.id, dabs: idea.dabs }
          reply = T.byKind(label, nameOf(idea.id, idea.dabs))
        } else {
          const exp = expectedTaste(d, idea.id, idea.dabs)
          const made = chefCook(d, [{ id: idea.id, dabs: idea.dabs, taste: exp }], 1, skill)
          reply = made.length ? T.made(nameOf(idea.id, idea.dabs), made[0].taste, true, onMenu(d).has(calledAs(d, idea.id, idea.dabs))) : T.noStock(nameOf(idea.id, idea.dabs))
        }
        break
      }
      case 'chat': {
        const c = now.c
        const C = T.chat
        const fatigue = hired[d.id]?.[c.id]?.fatigue ?? 0
        const open = ai && DISHES[active].id === d.id
        const guests = (guestsBy[d.id] ?? []).filter((g) => g.state === 'waiting' || g.state === 'eating').length
        reply = intent.topic === 'confused' ? T.confused()
          : intent.topic === 'tired' ? C.tired(fatigue)
          : intent.topic === 'who' ? C.who(personName(c, lang), c.note ? `${c.note}。` : '')
          : intent.topic === 'business' ? C.business(open, guests)
          : C[intent.topic]()
        break
      }
      case 'makeWhat': reply = T.makeWhat(); break
      case 'no': reply = T.no(); break
      case 'thanks': reply = T.thanks(); break
      case 'hello': reply = T.hello(); break
      default: {
        // he didn't follow: he says so, and suggests something there's food for
        const idea = untriedIdeas(d, skill).find((x) => hasFood(d, stock, x.id)) ?? untriedIdeas(d, skill)[0]
        if (idea) offered.current[d.id] = { id: idea.id, dabs: idea.dabs }
        reply = T.unknown(idea ? nameOf(idea.id, idea.dabs) : foodOf(cookable(d)[0]?.id ?? ''))
      }
    }
    // (a moment to answer, as a person would)
    window.setTimeout(() => addTalk(d.id, 'chef', reply), 350 + Math.random() * 300)
  }
  /** buy in n of something (paid from the cash in hand, at the day's market price (item 1737, game/money/market)); what was paid, nought
   * if nothing was bought (the stock panel's float of what it cost, or its button's shake). (Item 1977) Ordered: stock once its van's come and it's carried in */
  const buyIn = (d: DishInfo, id: string, want: number): number => {
    // (item 2021: `want` bags of one of the rices (rice:<which>); the shop's raw rice asked for by itself is the one it buys as a rule, by the bag)
    const buys = riceBuy(), rice = riceGoodIn(id) ?? (id === RICE_STOCK ? buys.kind : null)
    if (rice) {
      const bags = Math.min(want, bagsRoom(rice, withOrders(stock)[RICE_STOCK] ?? 0, buys.sewn)), cost = sackCost(rice) * bags
      if (bags <= 0 || cost > budget) return 0
      book('bought', cost)
      orderIn({ [riceGood(rice)]: bags }, cost)
      return cost
    }
    const it = ALL_ITEMS.get(id) ?? d.bases.find((b) => b.id === id) ?? SEASON_GOODS.find((g) => g.id === id) ?? GARNISH_GOODS.find((g) => g.id === id)
    // (no more than there's room for (economy's STOCK_CAP): the rest isn't bought)
    const n = Math.min(want, roomFor(id, withOrders(stock)[id] ?? 0))
    if (n <= 0) return 0
    const cost = dayPrice(it ?? { price: 0 }, marketDay(getClock())) * n
    if (cost > budget) return 0
    book('bought', cost)
    orderIn({ [id]: n }, cost)
    return cost
  }
  /** a food's portions gone off past eating thrown out (item 203: spoiled stock couldn't be got rid of; it was counted as stock, never
   * reordered, and used first): out of the stock and its lots together (the dish next made not taken for made of them), what they cost
   * booked as food, a loss on the day. How many went */
  const tossFood = (id: string) => {
    const r = tossSpoiled(lotsNow.current[id])
    if (r.n <= 0) return 0
    const it = ALL_ITEMS.get(id) ?? DISHES.flatMap((d) => d.bases).find((b) => b.id === id)
    lotsNow.current = { ...lotsNow.current, [id]: r.lots }
    setLots((all) => ({ ...all, [id]: r.lots }))
    ON_ORDER.tossed[id] = (ON_ORDER.tossed[id] ?? 0) + r.n
    shiftStockRef.current({ [id]: -r.n })
    book('food', costOf(it ?? { price: 0 }) * r.n, 'tossed')
    // (and kept apart, for the day's sheet: what was thrown away (item 329))
    book('tossed', costOf(it ?? { price: 0 }) * r.n)
    return r.n
  }
  const tossRef = useRef(tossFood)
  tossRef.current = tossFood
  /** the three ways to restock all at once: 補到平均 (whatever's under the average, up to it), 各補 5, 補滿 (everything up to PAR) */
  // (item 1737: at the day's market prices, as the buttons show them (stage's restockCostNow))
  const restockOf = (d: DishInfo, how: Restock) => {
    const price = pricesOn(marketDay(getClock())), due = withOrders(stock), rice = riceBuy()
    return how === 'avg' ? averageOrder(d, due, price, rice) : how === 'each' ? eachOrder(d, 5, due, price, rice) : topUpOrder(d, due, undefined, price, rice)
  }
  /** everything out on the board to try put back: refunded (nothing was made) */
  const putAllBack = () => {
    for (const x of [...dish.bases, ...dish.items]) {
      const n = orders[dish.id][x.id] ?? 0
      if (!n) continue
      if (ai) book('revenue', -x.price * n)
      // (item 2021: what it was put out at, and what it took: its rice by the weight. Taken as it's put out (core/kitchen's changeQty): one made of the shop's own food gives that back)
      book('food', -partCost(dish, { id: x.id, dabs: [], name: '', ja: '' }, riceNow()) * n)
      const parts = usedBy(dish, x.id)
      setStock((st) => {
        const next = { ...st }
        for (const [k, q] of Object.entries(parts)) next[k] = plus(k, next[k] ?? 0, q * n)
        return next
      })
    }
    setOrders((all) => ({ ...all, [dish.id]: {} }))
  }
  const restock = (d: DishInfo, how: Restock): number => {
    const { buy, cost } = restockOf(d, how)
    if (!cost || cost > budget) return 0
    book('bought', cost)
    orderIn(buy, cost)
    return cost
  }
  /**
   * (item 1973) `packs` packs of any of the supplies bought in, by the one list of them (game/stock/supplyTable: what's in a pack and what it costs), paid as stock bought, the
   * charcoal as fuel; the water's bottles no more than the stock room's rack holds (item 1810). What it paid: nought, nothing bought. (Eight of these there were, one a kind)
   */
  const buySupply = (id: string, packs: number): number => {
    const o = packsOf(id, packs)
    if (!o || o.cost > budget || (id === JUG && !rackFits(withOrders(stock)[JUG] ?? 0, packs))) return 0
    book(o.fuel ? 'fuel' : 'bought', o.cost)
    orderIn({ [id]: o.n }, o.cost)
    return o.cost
  }
  return { addTalk, buyIn, buySupply, chefChat, cooksNow, makeMenu, putAllBack, restock, talkBy, tossFood, tossRef }
}
export type ChefPart = ReturnType<typeof useChef>
