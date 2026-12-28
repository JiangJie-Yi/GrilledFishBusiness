// (item 1140: out of App.tsx) the chef: cooking, the menu he makes, his talk; buying in and restocking
import { type Dish as DishInfo, DISHES } from '@/data/menu'
import { type Entry, type Seasoning, findItem, signature, recipeKey, MENU_MIN, MENU_MAX, partName, SEASON_NAME, houseLeft, withWay } from '@/data/recipes'
import { usedBy, takesOf, bagsRoom, partCost, menuPrice, goodsOf, plus, roomFor, costOf, averageOrder, eachOrder, topUpOrder, hasFood, takeNeed, dearGood } from '@/game/money/economy'
import { RICE_STOCK, riceGood, riceGoodIn, riceSaid, sackCost } from '@/game/kitchen/riceKinds'
import { riceNow } from '@/shops/grill/kitchen/riceStore'
import { dishName, understand, bestDabs, expectedTaste, partOf, type Heard, type Intent } from '@/game/kitchen/chefChat'
import { deedOf, NEW_MEMO, onMenuAs, nextWay, priceSaid, worstSeller, type CardAct, type Deed, type DishSaid, type Memo, type ShopNow } from '@/game/kitchen/chefTurn'
import { menuChanged, priceAsk } from '@/game/kitchen/menuEdit'
import { routeOf, tryScore } from '@/game/kitchen/trialRun'
import { onTrial, TRIAL, trialAsk, type Trial } from '@/shops/grill/kitchen/trial'
import { money } from '@/data/currency'
import { panelSound, stampSound } from '@/ui/kit/uiSound'
import { nameIn, tl } from '@/data/i18n'
import { ingredientName } from '@/data/storage'
import { freshIdeas, idealSteps, trialIdeas } from '@/game/kitchen/research'
import { effective, type Worker } from '@/data/staff'
import { LATE, SHOP } from '@/game/world/shopState'
import { KITCHEN_IDS, entriesBySection } from '@/data/kitchenDishes'
import { mixFirst, standardsFirst } from '@/game/kitchen/menuMix'
import { CHEF_TALK, POOR } from '@/data/chefTalk'
import { personName } from '@/data/people'
import { useEffect, useState, useRef } from 'react'
import type { Talk, TalkCard } from '@/game/types'
import { ALL_ITEMS } from '@/app/dishes'
import { dayPrice, marketDay, pricesOn } from '@/game/money/market'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { hhmm } from '@/game/world/clock'
import { SEASON_GOODS, GARNISH_GOODS } from '@/game/stock/supplies'
import { tossSpoiled } from '@/game/stock/lots'
import type { Restock } from '@/ui/panels/Menu'
import { askFor, foodWhere, ON_ORDER, riceBuy, useBudget, withOrders } from '@/shops/grill/stock/onOrder'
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
  const { lang, say } = chatCore
  const { book, entriesOf, entryCountNow, savings, setMenuBy } = moneyCore
  /** (item 1645) what may be spent on the stock: the cash, and past nought the suppliers' credit, down to the line where it closes */
  const budget = useBudget(savings)
  const { ai, hired, hiredOf, staffOf } = shopCore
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
      const taste = tryScore(x.taste, skill, Math.random())
      made.push({ id: x.id, dabs: x.dabs, taste, name: dishName(d, x.id, x.dabs, lang) })
    }
    if (!made.length) return made
    setStock(left)
    book('food', spent, 'research')
    noteTries(d, made)
    return made
  }
  /** in the notebook, as the owner's own tries are */
  const noteTries = (d: DishInfo, made: readonly { id: string; dabs: Seasoning[]; taste: number }[]) => setNotes((all) => {
    const next = { ...all }
    for (const tr of made) {
      const item = findItem(d, tr.id)!
      next[tr.id] = { name: nameIn(lang, item), tries: [...(next[tr.id]?.tries ?? []), { taste: tr.taste, doneness: 1.1,
        dabs: Object.fromEntries(tr.dabs.map((k) => [k, 1])), ...(d.roast ? { steps: idealSteps(tr.dabs) } : {}), at: Date.now() }] }
    }
    return next
  })
  /** (item 2028) what a dish is called, whichever order its seasonings come in: one name, one dish; and what those on the menu are (a set's each of its own) */
  const calledAs = (d: DishInfo, id: string, dabs: Seasoning[]) => dishName(d, id, signature(dabs), 'zh')
  const onMenu = (d: DishInfo) => new Set(entriesOf(d.id).flatMap((e) => e.parts.map((p) => calledAs(d, p.id, p.dabs))))
  /** the dishes not yet tried nor on the menu (item 2028), the best first (a less able chef is less sure which those are); (item 2024) none of what's dear to buy (the lobster, the
   * kinki): made only when it's asked for by name */
  const untriedIdeas = (d: DishInfo, skill: number) => {
    const known = onMenu(d)
    for (const [id, n] of Object.entries(notes)) if (findItem(d, id)) for (const tr of n.tries) known.add(calledAs(d, id, signature(tr.dabs)))
    // (item 2028: nor those he's asked to make already)
    for (const x of makingNow()) known.add(calledAs(d, x.id, x.dabs))
    return freshIdeas(trialIdeas(d).filter((x) => !dearGood(x.id)), known, (x) => calledAs(d, x.id, x.dabs))
      .map((x) => ({ ...x, guess: x.taste + (Math.random() - 0.5) * (1 - skill) * 40 }))
      .sort((a, b) => b.guess - a.guess)
  }
  /** (item 2028) those asked for and not made yet, the one he's on first */
  const makingNow = (): Trial[] => [...(TRIAL.now ? [TRIAL.now] : []), ...TRIAL.line]
  /** the second cook, or the third with him off; (item 2028) both off today, whichever's on the payroll: what he's asked for he makes the day he's in */
  const chefNow = (d: DishInfo) => {
    const all = hiredOf(d.id), c = staffOf(d.id, 'chef')[0] ?? staffOf(d.id, 'sous')[0] ?? all.find((w) => w.role === 'chef') ?? all.find((w) => w.role === 'sous')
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
  // talking with the second chef, at each shop: what was said both ways, and (item 2028) what he has in mind: the dish they're on, what he's asked, what he's put off till the shop's shut
  const [talkBy, setTalkBy] = useState<Record<string, Talk[]>>({})
  const talkSeq = useRef(0)
  const talkNow = useRef(talkBy)
  const memoBy = useRef<Record<string, Memo>>({})
  const laterBy = useRef<Record<string, Deed[]>>({})
  const memoOf = (shop: string) => memoBy.current[shop] ?? NEW_MEMO
  const remember = (shop: string, m: Partial<Memo>) => { memoBy.current = { ...memoBy.current, [shop]: { ...memoOf(shop), ...m } } }
  const setTalk = (shop: string, change: (all: Talk[]) => Talk[]) => {
    talkNow.current = { ...talkNow.current, [shop]: change(talkNow.current[shop] ?? []) }
    setTalkBy(talkNow.current)
  }
  const addTalk = (shop: string, from: Talk['from'], text: string, more?: Pick<Talk, 'card' | 'chips' | 'trial'>) =>
    setTalk(shop, (all) => [...all.slice(-40), { id: ++talkSeq.current, from, text, ...more }])
  const setCard = (shop: string, id: number, card: TalkCard) => setTalk(shop, (all) => all.map((t) => (t.id === id ? { ...t, card } : t)))
  // (the menu, the notes and the stock as they are when he gets to it, not as they were when he was told: his dishes come one after another)
  const menuNow = useRef(entriesOf)
  menuNow.current = entriesOf
  /** (item 2028) the shop as he knows it */
  const shopNow = (d: DishInfo): ShopNow => {
    const tried = new Set<string>()
    for (const [id, n] of Object.entries(notes)) if (findItem(d, id)) for (const tr of n.tries) tried.add(calledAs(d, id, signature(tr.dabs)))
    return { dish: d, open: SHOP.open, menu: menuNow.current(d.id), max: MENU_MAX, nameOf: (x) => calledAs(d, x.id, x.dabs), tried, sold: entryCountNow.current }
  }
  /** a change to the menu, by hand's own rule: with the shop shut only (game/kitchen/menuEdit) */
  const menuPut = (shop: string, change: (menu: Entry[]) => Entry[]) => setMenuBy((m) => {
    const cur = m[shop] ?? [], next = menuChanged(cur, SHOP.open, change)
    return next === cur ? m : { ...m, [shop]: next }
  })
  /** a dish as the menu lists it, at the price said for it, or the menu's own */
  const entryFor = (d: DishInfo, x: DishSaid, price?: number): Entry => {
    const p = partOf(d, x.id, signature(x.dabs))
    return { key: recipeKey(p.id, p.dabs), shop: d.id, name: p.name, ja: p.ja, price: price ?? menuPrice(d, p, riceNow()), parts: [p], ...(price ? { own: true as const } : {}) }
  }
  /** (item 2028) a dish put on, with `out` making way for it: off with that and on with this at once, so the menu's never a dish over */
  const listDish = (d: DishInfo, e: Entry, out?: Entry) => {
    stampSound()
    menuPut(d.id, (cur) => {
      const left = out ? cur.filter((x) => x.key !== out.key) : cur
      return left.length < MENU_MAX && !left.some((x) => x.key === e.key) ? entriesBySection([...left, e]) : cur
    })
  }
  /** what a card did taken back: off with what was put on (and what made way for it back), back with what was taken off, the old price again */
  const undoCard = (shop: string, card: TalkCard): TalkCard => {
    if (!card.did || card.did.undone || SHOP.open) return card
    panelSound(false)
    menuPut(shop, (cur) => {
      if (card.kind === 'price') return cur.map((e) => (e.key === card.entry.key ? card.entry : e))
      const key = card.kind === 'dish' ? recipeKey(card.id, signature(card.dabs)) : '', back = card.kind === 'off' ? card.entry : card.did!.out
      const left = cur.filter((e) => e.key !== key)
      return back && left.length < MENU_MAX && !left.some((e) => e.key === back.key) ? entriesBySection([...left, back]) : left
    })
    return { ...card, did: { ...card.did, undone: true } }
  }
  const sayName = (d: DishInfo, x: DishSaid) => dishName(d, x.id, x.dabs, lang)
  const entryName = (d: DishInfo, e: Entry) => (e.parts.length === 1 ? sayName(d, e.parts[0]) : lang === 'ja' ? e.ja : lang === 'en' ? e.parts.map((p) => sayName(d, p)).join(' & ') : e.name)
  /** an idea of his own, the best he hasn't tried: of what there's food for first, none of those passed over (「換一個」) */
  const ideaNow = (d: DishInfo, skill: number, among?: readonly string[]) => {
    const passed = new Set(memoOf(d.id).passed)
    const all = untriedIdeas(d, skill).filter((x) => !passed.has(calledAs(d, x.id, x.dabs)) && (!among || among.includes(x.id)))
    return all.find((x) => hasFood(d, stock, x.id)) ?? all[0]
  }
  /** (item 2024) the house's new dishes not tried yet: how many, those there's food for, each made its own way, and what to buy in first for the rest, with what one costs */
  const freshNow = (d: DishInfo) => {
    const left = houseLeft(notes).filter((id) => !makingNow().some((x) => x.id === id)), can = left.filter((id) => hasFood(d, stock, id))
    const short = left.filter((id) => !can.includes(id)).flatMap((id) => Object.keys(takesOf(d, id)).filter((k) => !(stock[k] > 0)))
      .filter((k, i, all) => all.indexOf(k) === i).map((k) => { const g = findItem(d, k)!; return `${ingredientName(g, lang)} ${money(dayPrice(g, marketDay(getClock())))}` })
    return { left: left.length, can: can.map((id) => ({ id, dabs: withWay(id, []) })), needs: short.length ? CHEF_TALK[lang].newNeeds(short) : '' }
  }
  /** three things to say with a press, of what there's food for (item 2028: he didn't follow) */
  const chipsNow = (d: DishInfo, skill: number) => {
    const can = untriedIdeas(d, skill).filter((x) => hasFood(d, stock, x.id)), two = can.filter((x, i) => can.findIndex((o) => o.id === x.id) === i).slice(0, 2)
    return [...two.map((x) => CHEF_TALK[lang].chipMake(sayName(d, x))), CHEF_TALK[lang].chips[1], ...(two.length < 2 ? [CHEF_TALK[lang].chips[3]] : [])].slice(0, 3)
  }
  /** (item 2028, the owner's 「會真的有人料理有人端去送」) asked to make this: into the kitchen's line (shops/grill/kitchen/trial), a line of it in the talk that goes as he goes; how it came out, on its card, only
   * once it's been tasted. `chose`: left to him what goes on it */
  const asked = useRef(new Map<number, { shop: string; chose: boolean }>())
  const tryOut = (d: DishInfo, x: DishSaid, chose: boolean, skill: number) => {
    const dabs = signature(x.dabs), n = trialAsk({ id: x.id, dabs, how: routeOf(d, x.id), score: tryScore(expectedTaste(d, x.id, dabs), skill, Math.random()) })
    asked.current.set(n, { shop: d.id, chose })
    const on = makingNow().find((q) => q.n === n)
    addTalk(d.id, 'chef', '', { trial: { n, id: x.id, dabs, step: on?.step ?? 'wait', hold: on?.hold ?? null } })
    remember(d.id, { about: { id: x.id, dabs, as: 'offer' }, ask: null })
  }
  /** those of them there's food for, in turn, what's asked for already counted */
  const canMake = <X extends DishSaid>(d: DishInfo, plans: readonly X[], max: number): X[] => {
    let left = { ...stock }
    for (const x of makingNow()) if (x !== TRIAL.now || !TRIAL.taken) left = takeNeed(left, usedBy(d, x.id)) ?? left
    const can: X[] = []
    for (const x of plans) {
      if (can.length >= max) break
      const next = takeNeed(left, usedBy(d, x.id))
      if (next) { left = next; can.push(x) }
    }
    return can
  }
  /** the kitchen's word of them: each one's line in the talk as he goes on with it; tasted, his word on it over its card, and it's the one they're on */
  const trialNews = () => {
    const over = TRIAL.over.splice(0)
    for (const [n, a] of asked.current) {
      const d = DISHES.find((q) => q.id === a.shop), x = over.find((q) => q.n === n) ?? makingNow().find((q) => q.n === n)
      const line = talkNow.current[a.shop]?.find((q) => q.trial?.n === n)
      if (!d || !x) { asked.current.delete(n); continue }
      const said = (to: Partial<Talk>) => { if (line) setTalk(d.id, (all) => all.map((q) => (q.id === line.id ? { ...q, ...to } : q))); else if (to.text) addTalk(d.id, 'chef', to.text, { card: to.card }) }
      if (!x.end) { if (line?.trial && (line.trial.step !== x.step || line.trial.hold !== x.hold)) said({ trial: { ...line.trial, step: x.step, hold: x.hold } }); continue }
      asked.current.delete(n)
      const T = CHEF_TALK[lang], dish = { id: x.id, dabs: x.dabs }, name = sayName(d, dish)
      if (x.end === 'short') { said({ trial: undefined, text: T.noStock(name) }); continue }
      noteTries(d, [{ ...dish, taste: x.score }])
      const on = !!onMenuAs(shopNow(d), dish), e = entryFor(d, dish)
      said({ trial: undefined, text: (expectedTaste(d, x.id, x.dabs) < 50 ? T.warn(name) : '') + T.made(name, x.score, a.chose, on), card: { kind: 'dish', ...dish, taste: x.score, price: e.price } })
      remember(d.id, { about: { ...dish, as: on ? 'menu' : 'made', price: e.price }, ask: !on && x.score < POOR ? { kind: 'retune', dish } : null })
      say(T.triedNote(name, x.score))
    }
  }
  /** one made off the fire, or while the clock was put on: its food out of the stock as he takes it (what's grilled comes out as the player's own does, Roasting's onOrder) */
  const takeFood = (x: Trial) => {
    const d = DISHES.find((q) => q.id === asked.current.get(x.n)?.shop)
    if (!d || !takeNeed(stock, usedBy(d, x.id))) return false
    setStock((st) => takeNeed(st, usedBy(d, x.id)) ?? st)
    book('food', partCost(d, { id: x.id, dabs: x.dabs, name: '', ja: '' }, riceNow()), 'research')
    return true
  }
  const newsRef = useRef(trialNews), takeRef = useRef(takeFood)
  newsRef.current = trialNews
  takeRef.current = takeFood
  useEffect(() => {
    TRIAL.take = (x) => takeRef.current(x)
    // (told in the middle of a frame: taken up once that's over)
    let due = 0
    const off = onTrial(() => { window.clearTimeout(due); due = window.setTimeout(() => newsRef.current(), 0) })
    return () => { off(); window.clearTimeout(due) }
  }, [])
  /** (item 2028) what he does about it: cooks, changes the menu, or keeps it till the shop's shut (game/kitchen/chefTurn says which) */
  const carry = (d: DishInfo, deed: Deed) => {
    const now = chefNow(d)
    if (!now) return
    const T = CHEF_TALK[lang], { skill } = now, menu = menuNow.current(d.id)
    // (a moment to answer, as a person would)
    const beat = 350 + Math.random() * 300
    const say1 = (text: string, more?: Pick<Talk, 'card' | 'chips'>) => { window.setTimeout(() => addTalk(d.id, 'chef', text, more), beat) }
    const entry = (key: string) => menu.find((e) => e.key === key)
    const cook = (id: string, asked: Seasoning[] | null) => {
      const best = bestDabs(d, id)
      // (left to him, a less able chef sometimes reaches for the second best)
      // (item 2024: one named for how it's made, always so, whatever else is on it)
      const dabs = asked ?? withWay(id, best.length ? [Math.random() < skill || best.length < 2 ? best[0] : best[1]] : [])
      const x = { id, dabs: signature(dabs) }
      if (makingNow().some((q) => calledAs(d, q.id, q.dabs) === calledAs(d, x.id, x.dabs))) say1(T.trialOn(sayName(d, x)))
      else if (canMake(d, [x], 1).length) tryOut(d, x, asked === null, skill)
      else say1(T.noStock(sayName(d, x)))
    }
    switch (deed.do) {
      case 'make': cook(deed.id, deed.dabs); break
      case 'batch': {
        const passed = new Set(memoOf(d.id).passed)
        const can = canMake(d, untriedIdeas(d, skill).filter((x) => !passed.has(calledAs(d, x.id, x.dabs))), deed.n)
        if (!can.length) say1(T.batchNone())
        // (one after another, each on a card of its own)
        for (const x of can) tryOut(d, x, true, skill)
        break
      }
      case 'fresh': {
        // (item 2024) the house's new dishes not tried yet, each made its own way, those there's food for; the rest, what to buy in first and for how much; (item 2028) all of them tried, an idea of his own
        const { can, needs, left } = freshNow(d)
        if (!left) { carry(d, { do: 'batch', n: deed.n ?? 1 }); break }
        const all = canMake(d, can, deed.n ?? can.length)
        for (const x of all) tryOut(d, x, true, skill)
        if (needs && !(deed.n && all.length)) say1(needs)
        break
      }
      case 'retune': {
        const way = deed.dabs ?? nextWay(shopNow(d), deed.dish)
        if (way) cook(deed.dish.id, way)
        else say1(T.noWay(sayName(d, deed.dish)))
        break
      }
      case 'offer': {
        const idea = ideaNow(d, skill)
        remember(d.id, { about: idea ? { id: idea.id, dabs: idea.dabs, as: 'offer' } : null })
        say1(idea ? T.adviseAny(sayName(d, idea)) : T.adviseNone())
        break
      }
      case 'putOn': case 'swap': {
        const e = entryFor(d, deed.dish, deed.price), out = deed.do === 'swap' ? entry(deed.out) : undefined
        listDish(d, e, out)
        remember(d.id, { about: { ...deed.dish, as: 'menu' }, ask: null })
        // (its own card, still in the talk, folds away with it; none there, one of its own under his word)
        const did = { ...(out ? { out } : {}) }, key = calledAs(d, deed.dish.id, deed.dish.dabs)
        const up = [...(talkNow.current[d.id] ?? [])].reverse().find((t) => t.card?.kind === 'dish' && !t.card.did && calledAs(d, t.card.id, t.card.dabs) === key)
        if (up?.card?.kind === 'dish') setCard(d.id, up.id, { ...up.card, price: e.price, did })
        const text = out ? T.swapped(sayName(d, deed.dish), entryName(d, out), money(e.price)) : T.put(sayName(d, deed.dish), money(e.price))
        say1(text, up ? undefined : { card: { kind: 'dish', ...deed.dish, taste: null, price: e.price, did } })
        break
      }
      case 'askSwap': {
        const out = entry(deed.out), x = deed.dish, key = calledAs(d, x.id, x.dabs)
        if (!out) break
        remember(d.id, { about: { ...x, as: 'made', price: deed.price }, ask: { kind: 'swap', out: out.key, dish: x, ...(deed.price ? { price: deed.price } : {}) } })
        const there = (talkNow.current[d.id] ?? []).some((t) => t.card?.kind === 'dish' && !t.card.did && calledAs(d, t.card.id, t.card.dabs) === key)
        say1(T.full(MENU_MAX, entryName(d, out), entryCountNow.current[out.key] ?? 0), there ? undefined : { card: { kind: 'dish', ...x, taste: null, price: deed.price ?? entryFor(d, x).price } })
        break
      }
      case 'already': {
        const e = entry(deed.key)
        if (!e) break
        remember(d.id, { about: { ...e.parts[0], as: 'menu' } })
        say1(T.already(entryName(d, e), money(e.price)))
        break
      }
      case 'takeOff': {
        const e = entry(deed.key)
        if (!e) break
        panelSound(false)
        menuPut(d.id, (cur) => cur.filter((x) => x.key !== e.key))
        remember(d.id, { about: { ...e.parts[0], as: 'made', price: e.price } })
        say1(T.tookOff(entryName(d, e)), { card: { kind: 'off', entry: e, did: {} } })
        break
      }
      case 'price': {
        const e = entry(deed.key)
        if (!e) break
        const cost = e.parts.reduce((n, p) => n + partCost(d, p, riceNow()), 0), ask = priceAsk(menu, e.key, priceSaid(e.price, deed.to, deed.step), cost)
        remember(d.id, { about: { ...e.parts[0], as: 'menu' } })
        if (!ask || Math.abs(ask.price - e.price) < 0.005) { say1(ask?.say === 'cap' ? T.priceNote.cap(money(ask.price)) : T.samePrice(entryName(d, e), money(e.price))); break }
        stampSound()
        // (the player's own from then on, the auto-run leaves it be: item 1858)
        menuPut(d.id, (cur) => cur.map((x) => (x.key === e.key ? { ...x, price: ask.price, own: true, auto: undefined } : x)))
        const note = ask.say === 'cap' ? T.priceNote.cap(money(ask.price)) : ask.say === 'sides' ? T.priceNote.sides(ask.n) : ask.say === 'loss' ? T.priceNote.loss(money(cost)) : ''
        say1(T.repriced(entryName(d, e), money(e.price), money(ask.price)) + note, { card: { kind: 'price', entry: e, to: ask.price, did: {} } })
        break
      }
      case 'askPrice': {
        const x = deed.dish, was = memoOf(d.id).about?.price ?? entryFor(d, x).price, to = priceSaid(was, deed.to, deed.step), key = calledAs(d, x.id, x.dabs)
        remember(d.id, { about: { ...x, as: 'made', price: to } })
        const up = [...(talkNow.current[d.id] ?? [])].reverse().find((t) => t.card?.kind === 'dish' && !t.card.did && calledAs(d, t.card.id, t.card.dabs) === key)
        if (up?.card?.kind === 'dish') setCard(d.id, up.id, { ...up.card, price: to })
        say1(T.askPrice(sayName(d, x), money(to)), up ? undefined : { card: { kind: 'dish', ...x, taste: null, price: to } })
        break
      }
      case 'howMuch': {
        const e = deed.key ? entry(deed.key) : undefined
        remember(d.id, { about: { ...deed.dish, as: e ? 'menu' : memoOf(d.id).about?.as === 'made' ? 'made' : 'offer' } })
        say1(e ? T.costs(entryName(d, e), money(e.price)) : T.wouldCost(sayName(d, deed.dish), money(entryFor(d, deed.dish).price)))
        break
      }
      case 'notOn': say1(T.notOn(sayName(d, deed.dish))); break
      case 'which': {
        const words = { takeOff: tl(lang, '下架', 'を外して', 'Take off '), price: tl(lang, '貴一點', 'を高くして', ' dearer'), howMuch: tl(lang, '多少錢', 'はいくら', ' how much'), putOn: tl(lang, '上架', 'を載せて', ' on the menu'), dish: '' }
        const names = deed.keys.map((k) => entry(k)).filter((e): e is Entry => !!e).slice(0, 3).map((e) => entryName(d, e))
        say1(T.which[deed.of], names.length ? { chips: names.map((n) => (deed.of === 'takeOff' && lang === 'en' ? words.takeOff + n : n + words[deed.of])) } : undefined)
        break
      }
      case 'sales': {
        const e = deed.key ? entry(deed.key) : undefined, any = Object.values(entryCountNow.current).some((n) => n > 0)
        if (!e || !any) { say1(T.noSales); break }
        remember(d.id, { about: { ...e.parts[0], as: 'menu' } })
        say1(deed.end === 'best' ? T.best(entryName(d, e), deed.n) : T.worst(entryName(d, e), deed.n))
        break
      }
      case 'undo': {
        const last = [...(talkNow.current[d.id] ?? [])].reverse().find((t) => t.card?.did && !t.card.did.undone)
        if (!last?.card) { say1(T.noUndo); break }
        if (SHOP.open) { say1(T.menuBusy); break }
        const c = last.card
        setCard(d.id, last.id, undoCard(d.id, c))
        say1(T.undone(c.kind === 'dish' ? sayName(d, c) : entryName(d, c.entry)))
        break
      }
      case 'later': {
        const due = deed.deed, list = laterBy.current[d.id] ?? []
        if (!list.some((x) => JSON.stringify(x) === JSON.stringify(due))) laterBy.current = { ...laterBy.current, [d.id]: [...list, due] }
        const name = 'dish' in due ? sayName(d, due.dish) : 'key' in due && due.key ? entryName(d, entry(due.key)!) : due.do === 'make' ? sayName(d, { id: due.id, dabs: due.dabs ?? bestDabs(d, due.id).slice(0, 1) }) : null
        say1(due.do === 'make' || due.do === 'batch' || due.do === 'fresh' || due.do === 'retune' ? T.laterCook(name) : T.laterMenu(name ?? ''))
        break
      }
      case 'answer': answer(d, deed.intent, skill, now.c, say1); break
    }
  }
  /** the rest of what's asked him, as it's always been: a food or a kind of food, the stock, a whole menu, a chat */
  const answer = (d: DishInfo, intent: Intent, skill: number, c: Worker, say1: (text: string, more?: Pick<Talk, 'card' | 'chips'>) => void) => {
    const T = CHEF_TALK[lang]
    const nameOf = (id: string, dabs: Seasoning[]) => dishName(d, id, dabs, lang)
    const foodOf = (id: string) => (d.roast?.names[id] && lang === 'zh' ? d.roast.names[id] : nameIn(lang, findItem(d, id)!))
    // how he'd say what goes on (撒點鹽, 刷醬油…)
    const how = (k: Seasoning) => lang === 'ja' ? SEASON_NAME.ja[k]
      : ({ salt: '撒點鹽', soy: '刷醬油', milk: '淋煉乳', peanut: '撒花生粉', miso: '抹味噌', wasabi: '配山葵', shichimi: '撒七味粉',
        yuzu: '點柚子胡椒', lemon: '擠檸檬' } as Record<string, string>)[k] ?? SEASON_NAME.zh[k]
    /** (item 2028) offered: 「好」 next has him make it, 「換一個」 another */
    const offer = (id: string, dabs: Seasoning[]) => remember(d.id, { about: { id, dabs, as: 'offer' } })
    switch (intent.kind) {
      case 'fresh': {
        // (item 2024) the house's new dishes not tried yet: the first there's food for offered, the rest what to buy in first; (item 2028) all of them tried, an idea of his own
        const { can, needs } = freshNow(d)
        if (can[0]) { offer(can[0].id, can[0].dabs); say1([T.newOnes(can.map((x) => sayName(d, x))), needs].filter(Boolean).join(lang === 'en' ? ' ' : '')) } else if (needs) say1(needs)
        else carry(d, { do: 'offer' })
        break
      }
      case 'menu': {
        // a whole menu at once (see makeMenu), no more than the menu has room for (item 1155: 「我菜單要滿」 asks for as many as fit;
        // none cooked past them), and he says so when it's full already
        if (SHOP.open) { say1(T.menuShut()); break }
        const room = MENU_MAX - entriesOf(d.id).length
        if (room <= 0) { say1(T.menuFull(MENU_MAX)); break }
        const { up, who } = makeMenu(d, Math.min(intent.n, room))
        // (item 1999: what's short ordered already, on its way or by the front door: when it's in, not to order it)
        const min = minutesNow(), at = foodWhere(min), day = (due: number) => (Math.floor(due / 1440) > Math.floor(min / 1440) ? tl(lang, '明天 ', '明日', 'tomorrow at ') : tl(lang, '', '', 'at '))
        say1(up.length ? T.menuMade(up.map((m) => m.name), who) : at === null ? T.menuNone() : T.menuWaits(typeof at === 'string' ? at : { when: day(at.due) + hhmm(at.due % 1440) }))
        break
      }
      case 'advise': {
        if (intent.id) {
          const best = bestDabs(d, intent.id)
          const dabs = withWay(intent.id, best.length ? [best[0]] : [])
          offer(intent.id, dabs)
          say1(best.length ? T.advise(foodOf(intent.id), how(best[0]), nameOf(intent.id, dabs))
            : d.roast ? T.advisePlain(foodOf(intent.id)) : T.adviseAny(nameOf(intent.id, [])))
        } else carry(d, { do: 'offer' })
        break
      }
      case 'stock': {
        const goods = goodsOf(d)
        // (item 1665: the stock named as the stock's cards name it, the ingredient: 鮮蝦 not 蝦串)
        // (item 2021: the rice by its weight)
        const low = goods.filter((g) => (stock[g.id] ?? 0) < 3).map((g) => `${ingredientName(g, lang)}${tl(lang, '剩', '残り', ' left')} ${g.id === RICE_STOCK ? riceSaid(stock[g.id] ?? 0) : stock[g.id] ?? 0}`)
        say1(goods.every((g) => !(stock[g.id] ?? 0)) ? T.stockEmpty() : T.stock(low.slice(0, 6)))
        break
      }
      case 'byKind': {
        // a kind of food: the best of it there's food for (one not tried yet, if any); asked about, he offers it,
        // otherwise he just makes it
        const label = intent.food[lang]
        const have = intent.ids.filter((id) => hasFood(d, stock, id))
        // (item 2024: none of what's dear to buy)
        const idea = have.length ? ideaNow(d, skill, have)
          ?? have.filter((id) => !dearGood(id)).map((id) => ({ id, dabs: withWay(id, bestDabs(d, id).slice(0, 1)) }))
            .sort((a, b) => expectedTaste(d, b.id, b.dabs) - expectedTaste(d, a.id, a.dabs))[0] : undefined
        if (!idea) say1(T.byKindNone(label))
        else if (intent.ask) {
          offer(idea.id, idea.dabs)
          say1(T.byKind(label, nameOf(idea.id, idea.dabs)))
        } else carry(d, SHOP.open ? { do: 'later', deed: { do: 'make', id: idea.id, dabs: idea.dabs } } : { do: 'make', id: idea.id, dabs: idea.dabs })
        break
      }
      case 'chat': {
        const C = T.chat
        const fatigue = hired[d.id]?.[c.id]?.fatigue ?? 0
        const open = ai && DISHES[active].id === d.id
        const guests = (guestsBy[d.id] ?? []).filter((g) => g.state === 'waiting' || g.state === 'eating').length
        say1(intent.topic === 'confused' ? T.confused()
          : intent.topic === 'tired' ? C.tired(fatigue)
          : intent.topic === 'who' ? C.who(personName(c, lang), c.note ? `${c.note}。` : '')
          : intent.topic === 'business' ? C.business(open, guests)
          : C[intent.topic]())
        break
      }
      case 'makeWhat': say1(T.makeWhat()); break
      case 'no': say1(T.no()); break
      case 'thanks': say1(T.thanks()); break
      case 'hello': say1(T.hello()); break
      // he didn't follow: what he does, and three things to say with a press, of what there's food for
      default: say1(T.can(), { chips: chipsNow(d, skill) })
    }
  }
  const heardNow = (d: DishInfo): Heard => {
    const m = memoOf(d.id)
    return { asked: !!m.ask || m.about?.as === 'offer' || m.about?.as === 'made', menu: menuNow.current(d.id).map((e) => ({ key: e.key, id: e.parts[0]?.id ?? '', dabs: e.parts[0]?.dabs ?? [],
      names: e.parts.length === 1 ? (['zh', 'ja', 'en'] as const).map((l) => dishName(d, e.parts[0].id, e.parts[0].dabs, l)) : [e.name, e.ja] })) }
  }
  /**
   * The owner says something to the second chef: he works out what's wanted (game/kitchen/chefChat), about which dish and whether now or once the shop's shut (game/kitchen/chefTurn), and does it.
   */
  const chefChat = (d: DishInfo, text: string) => {
    if (!chefNow(d) || !text.trim()) return
    addTalk(d.id, 'me', text.trim())
    const { deed, memo } = deedOf(understand(text, d, heardNow(d)), memoOf(d.id), shopNow(d))
    remember(d.id, memo)
    carry(d, deed)
  }
  /** (item 2028) a card under his words pressed: put on the menu (the worst seller off it when it's full), its price, seasoned another way, another dish, taken back, or what was put off till now */
  const onChefCard = (d: DishInfo, id: number, act: CardAct) => {
    const card = talkNow.current[d.id]?.find((t) => t.id === id)?.card, T = CHEF_TALK[lang]
    if (!card) return
    if (act.a === 'undo') { setCard(d.id, id, undoCard(d.id, card)); return }
    if (act.a === 'price') { if (card.kind === 'dish') { setCard(d.id, id, { ...card, price: act.price }); const m = memoOf(d.id).about; if (m && calledAs(d, m.id, m.dabs) === calledAs(d, card.id, card.dabs)) remember(d.id, { about: { ...m, price: act.price } }) } return }
    if (act.a === 'do') {
      if (SHOP.open || card.did) return
      if (card.kind === 'dish') {
        const menu = menuNow.current(d.id), out = menu.length < MENU_MAX ? undefined : worstSeller(shopNow(d), card) ?? undefined
        listDish(d, entryFor(d, card, Math.abs(card.price - entryFor(d, card).price) < 0.005 ? undefined : card.price), out)
        remember(d.id, { about: { id: card.id, dabs: card.dabs, as: 'menu' }, ask: null })
        setCard(d.id, id, { ...card, did: { ...(out ? { out } : {}) } })
      } else if (card.kind === 'off') {
        panelSound(false)
        menuPut(d.id, (cur) => cur.filter((x) => x.key !== card.entry.key))
        setCard(d.id, id, { ...card, did: {} })
      } else {
        stampSound()
        menuPut(d.id, (cur) => cur.map((x) => (x.key === card.entry.key ? { ...x, price: card.to, own: true, auto: undefined } : x)))
        setCard(d.id, id, { ...card, did: {} })
      }
      return
    }
    // (another way, another dish: said to him as if typed, about this card's dish whichever's the latest)
    if (card.kind !== 'dish' || !chefNow(d)) return
    addTalk(d.id, 'me', act.a === 'retune' ? T.sayRetune : T.sayAnother)
    const about = { id: card.id, dabs: card.dabs, as: 'made' as const }
    const { deed, memo } = deedOf(act.a === 'retune' ? { kind: 'retune', dabs: null } : { kind: 'another', ask: false }, { ...memoOf(d.id), about, ask: null }, shopNow(d))
    remember(d.id, memo)
    carry(d, deed)
  }
  /** (item 2028) which would make way on a full menu for this one: named on its card's button */
  const outFor = (d: DishInfo, id: string) => { const e = menuNow.current(d.id).length < MENU_MAX ? null : worstSeller(shopNow(d), { id }); return e ? entryName(d, e) : null }
  // (item 2028: shut, what was asked with customers in is taken up again: a dish cooked, the menu's change brought out on its card, once; and a word of it on the screen, for the talk may be put away)
  const takeUp = (d: DishInfo) => {
    const due = laterBy.current[d.id] ?? []
    if (!due.length || !chefNow(d)) return
    laterBy.current = { ...laterBy.current, [d.id]: [] }
    const T = CHEF_TALK[lang], names: string[] = []
    due.forEach((deed, k) => window.setTimeout(() => againRef.current(d, deed), k * 1200))
    for (const x of due) if (x.do === 'putOn' || x.do === 'askSwap' || x.do === 'swap') names.push(sayName(d, x.dish)); else if (x.do === 'takeOff' || x.do === 'price') { const e = menuNow.current(d.id).find((o) => o.key === x.key); if (e) names.push(entryName(d, e)) }
    if (names.length) say(T.remindNote(names.join(tl(lang, '、', '、', ', '))))
  }
  const again = (d: DishInfo, deed: Deed) => {
    const T = CHEF_TALK[lang]
    if (deed.do === 'putOn' || deed.do === 'askSwap' || deed.do === 'swap') {
      const x = deed.dish, price = deed.price ?? entryFor(d, x).price, last = notes[x.id]?.tries.filter((t) => calledAs(d, x.id, signature(t.dabs)) === calledAs(d, x.id, x.dabs)).at(-1)
      remember(d.id, { about: { ...x, as: 'made', price: deed.price }, ask: null })
      addTalk(d.id, 'chef', T.remind.putOn(sayName(d, x)), { card: { kind: 'dish', ...x, taste: last?.taste ?? null, price } })
    } else if (deed.do === 'takeOff' || deed.do === 'price') {
      const e = menuNow.current(d.id).find((x) => x.key === deed.key)
      if (!e) return
      remember(d.id, { about: { ...e.parts[0], as: 'menu' }, ask: null })
      if (deed.do === 'takeOff') { addTalk(d.id, 'chef', T.remind.takeOff(entryName(d, e)), { card: { kind: 'off', entry: e } }); return }
      const ask = priceAsk(menuNow.current(d.id), e.key, priceSaid(e.price, deed.to, deed.step), 0)
      if (ask) addTalk(d.id, 'chef', T.remind.price(entryName(d, e)), { card: { kind: 'price', entry: e, to: ask.price } })
    } else carry(d, deed)
  }
  const againRef = useRef(again), takeUpRef = useRef(takeUp)
  againRef.current = again
  takeUpRef.current = takeUp
  useEffect(() => {
    if (ai) return
    const k = window.setTimeout(() => { for (const d of DISHES) takeUpRef.current(d) }, 2500)
    return () => window.clearTimeout(k)
  }, [ai])
  /** buy in n of something (paid from the cash in hand, at the day's market price (item 1737, game/money/market)); what was paid, nought
   * if nothing was bought (the stock panel's float of what it cost, or its button's shake). (Item 1977) Ordered: stock once its van's come and it's carried in; or handed over to the
   * manager to ring in (shops/grill/stock/onOrder's askFor), paid for as it is */
  const buyIn = (d: DishInfo, id: string, want: number): number | 'asked' => {
    // (item 2021: `want` bags of one of the rices (rice:<which>); the shop's raw rice asked for by itself is the one it buys as a rule, by the bag)
    const buys = riceBuy(), rice = riceGoodIn(id) ?? (id === RICE_STOCK ? buys.kind : null)
    if (rice) {
      const bags = Math.min(want, bagsRoom(rice, withOrders(stock)[RICE_STOCK] ?? 0, buys.sewn)), cost = sackCost(rice) * bags
      if (bags <= 0 || cost > budget) return 0
      return askFor({ [riceGood(rice)]: bags }, cost) === 'asked' ? 'asked' : cost
    }
    const it = ALL_ITEMS.get(id) ?? d.bases.find((b) => b.id === id) ?? SEASON_GOODS.find((g) => g.id === id) ?? GARNISH_GOODS.find((g) => g.id === id)
    // (no more than there's room for (economy's STOCK_CAP): the rest isn't bought)
    const n = Math.min(want, roomFor(id, withOrders(stock)[id] ?? 0))
    if (n <= 0) return 0
    const cost = dayPrice(it ?? { price: 0 }, marketDay(getClock())) * n
    if (cost > budget) return 0
    return askFor({ [id]: n }, cost) === 'asked' ? 'asked' : cost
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
  const restock = (d: DishInfo, how: Restock): number | 'asked' => {
    const { buy, cost } = restockOf(d, how)
    if (!cost || cost > budget) return 0
    return askFor(buy, cost) === 'asked' ? 'asked' : cost
  }
  /**
   * (item 1973) `packs` packs of any of the supplies bought in, by the one list of them (game/stock/supplyTable: what's in a pack and what it costs), paid as stock bought, the
   * charcoal as fuel; the water's bottles no more than the stock room's rack holds (item 1810). What it paid: nought, nothing bought. (Eight of these there were, one a kind)
   */
  const buySupply = (id: string, packs: number): number | 'asked' => {
    const o = packsOf(id, packs)
    if (!o || o.cost > budget || (id === JUG && !rackFits(withOrders(stock)[JUG] ?? 0, packs))) return 0
    return askFor({ [id]: o.n }, o.cost, o.fuel ? o.cost : 0) === 'asked' ? 'asked' : o.cost
  }
  /** whose name's on the talk (none: nobody on the payroll cooks) */
  const chefName = (d: DishInfo) => { const now = chefNow(d); return now ? personName(now.c, lang) : null }
  return { addTalk, buyIn, buySupply, chefChat, chefName, cooksNow, makeMenu, onChefCard, outFor, putAllBack, restock, talkBy, tossFood, tossRef }
}
export type ChefPart = ReturnType<typeof useChef>
