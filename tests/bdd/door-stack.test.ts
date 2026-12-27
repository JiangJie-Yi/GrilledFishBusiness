// (item 1999, the owner's 「貨物運送改成送到門口即可，會由掌櫃簽收，如掌櫃不在由老闆，若老闆不在再由倉儲，然後最後是倉儲搬進儲藏室。」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { APART, boxesLeft, carryIn, coming, DOOR_COLUMNS as COLUMNS, DOOR_PLACES as PLACES, goodsOfOrder, ordersText, packed, readOrders, skippedTo, stageOf, type Order, type Orders, type Van } from '@/game/stock/deliveries'
import { allDown, allInBy, BETWEEN, calledFor, clearsFire, columnOf, freePlaces, hearthWaits, LEFT_LONG, levelOf, mayCarry, nextStack, placesFor, setDown, SIGN_WAIT, signFor, SKIP_SEES, skippedToDay, stacksOf, TOGETHER, toTheDoor, whoCarries, whoSigns, type AtHearth, type Hands } from '@/game/stock/doorStack'
import { WANTED_AT } from '@/game/stock/usePace'
import { lotsOf } from '@/game/stock/vanRun'
import { OPEN_AT } from '@/game/world/hours'

const order = (id: number, van: Van, due: number, goods: Record<string, number>): Order => ({ id, van, boxes: packed(goods), paid: 100, at: due - 60, due })
const FISH = { Salmon: 40, Aji: 40, Saury: 40, Rice: 40 }, BEER = { 'drink:beer': 48, 'drink:cola': 24 }, PAPER = { Charcoal: 60, 'supply:napkin': 100 }
const DUE = 15 * 60
/** all of an order put down by the door, an armful at a time, as its driver does */
const unload = (orders: Orders, id: number): Orders => {
  const o = orders.list.find((x) => x.id === id)!, at = placesFor(orders.list, o)!
  return lotsOf(o.boxes).reduce((all, ks, i) => setDown(all, id, ks, at[i]), orders)
}
const about = (manager: Partial<Hands['manager']> | null, owner: Partial<Hands['owner']> | null, stock: Partial<Hands['stock']> | null, part?: Partial<Hands['stock']> | null): Hands => {
  const h = (x: Partial<Hands['manager']> | null) => (x ? { in: true, rest: false, free: true, ...x } : { in: false, free: false })
  return { manager: h(manager), owner: h(owner), stock: h(stock), ...(part === undefined ? {} : { part: h(part) }) }
}

feature('貨送到門口（第 1999 項）', () => {
  scenario('送貨員只搬到門口：放下的箱子站在門邊，車開走了還在，搬進倉庫才算庫存', ({ given, when, then, and }) => {
    given('三點到的食材', (w) => { w.o = { next: 2, list: [order(1, 'food', DUE, FISH)] } as Orders; w.n = w.o.list[0].boxes.length })
    when('一趟一趟放到門口', (w) => { w.d = unload(w.o, 1) })
    then('每一箱都在門口，一箱也還沒進庫存', (w) => {
      expect(stacksOf(w.d.list).flatMap((s) => s.boxes)).toHaveLength(w.n)
      expect(boxesLeft(w.d.list[0])).toBe(w.n)
      expect(stageOf(w.d.list[0], DUE + 5)).toBe('sign')
    })
    and('每一疊各有自己的位置，同一個位置不會放兩疊', (w) => {
      const at = stacksOf(w.d.list).map((s) => s.place)
      expect(new Set(at).size).toBe(at.length)
      expect(setDown(w.o, 1, [0], PLACES)).toBe(w.o)
      expect(setDown(w.d, 1, [0], 5)).toBe(w.d)
    })
    and('一堆最多疊兩趟的量，上面那一疊底下一定有自己的貨，不會懸空', (w) => {
      const all = stacksOf(w.d.list)
      for (const s of all) if (levelOf(s.place)) expect(all.some((x) => x.id === s.id && x.place === s.place - COLUMNS)).toBe(true)
      expect(setDown(w.o, 1, [0], COLUMNS)).toBe(w.o)
    })
    when('簽了名，倉儲抱一疊進去放下', (w) => { w.s = signFor(w.d, 1, 'owner'); w.k = nextStack(w.s.list, new Set()); w.g = {}; w.i = w.s; for (const k of w.k.boxes) { const c = carryIn(w.i, 1, k); w.i = c.orders; Object.assign(w.g, c.goods) } })
    then('只有那一疊的貨進庫存，那個位置空出來', (w) => {
      expect(Object.keys(w.g).length).toBeGreaterThan(0)
      expect(stageOf(w.s.list[0], DUE + 5)).toBe('carry')
      expect(freePlaces(w.i.list, 1)).toContain(w.k.place)
      const left = goodsOfOrder(w.i.list[0], true)
      for (const id of Object.keys(w.g)) expect(left[id]).toBeUndefined()
    })
  })

  scenario('還沒全部放下不能簽；簽過就不會再簽一次', ({ given, then, and }) => {
    given('一張單只放下一疊', (w) => { const o = { next: 2, list: [order(1, 'food', DUE, FISH)] } as Orders; w.o = o; w.half = setDown(o, 1, lotsOf(o.list[0].boxes)[0], 0) })
    then('簽不了', (w) => { expect(allDown(w.half.list[0])).toBe(false); expect(signFor(w.half, 1, 'manager')).toBe(w.half) })
    and('全部放下才簽，簽的人不會換', (w) => { const s = signFor(unload(w.o, 1), 1, 'manager'); expect(s.list[0].signed).toBe('manager'); expect(signFor(s, 1, 'stock')).toBe(s) })
  })

  scenario('門口放不下就讓下一台車等', ({ given, when, then, and }) => {
    given('三家一起訂，門口已經有兩台車的貨', (w) => {
      const all = { next: 4, list: [order(1, 'food', DUE, { ...FISH, Beef: 60, Chicken: 60 }), order(2, 'drinks', DUE + 18, { ...BEER, 'drink:sprite': 48, 'drink:tea': 72 }), order(3, 'goods', DUE + 36, { 'supply:tissue': 40, 'supply:napkin': 60, 'supply:charcoal': 200 })] } as Orders
      w.o = signFor(unload(all, 1), 1, 'owner')
      w.room = freePlaces(w.o.list).length
    })
    then('放得下的那一台照來，簽過的不會再叫一次', (w) => { expect(calledFor(w.o.list, DUE + 20)?.id).toBe(w.room >= lotsOf(w.o.list[1].boxes).length ? 2 : undefined) })
    when('第二台也卸在門口、位置用完了', (w) => { w.f = signFor(unload(w.o, 2), 2, 'owner'); w.need = lotsOf(w.f.list[2].boxes).length })
    then('第三台要等到位置夠了才來', (w) => {
      expect(freePlaces(w.f.list).length < w.need ? calledFor(w.f.list, DUE + 60) : null).toBeNull()
      let o = w.f as Orders
      for (let s = nextStack(o.list, new Set()); s; s = nextStack(o.list, new Set())) for (const k of s.boxes) o = carryIn(o, s.id, k).orders
      expect(calledFor(o.list, DUE + 60)?.id).toBe(3)
    })
    and('一台車的貨，空的門口一定放得下', (w) => { expect(lotsOf(w.o.list[0].boxes).length).toBeLessThanOrEqual(PLACES) })
  })

  scenario('誰簽收：掌櫃，掌櫃不在換老闆，老闆不在再換倉儲', ({ then, and }) => {
    then('掌櫃在收銀台就是他簽', () => { expect(whoSigns(about({}, {}, {}))).toBe('manager') })
    and(`有人在結帳就等一下，等了 ${SIGN_WAIT.manager} 秒還在忙就找老闆`, () => { expect(whoSigns(about({ free: false }, {}, {}), 2)).toBe('wait'); expect(whoSigns(about({ free: false }, {}, {}), SIGN_WAIT.manager)).toBe('owner') })
    and('掌櫃沒上班、或去休息，老闆簽', () => { expect(whoSigns(about(null, {}, {}))).toBe('owner'); expect(whoSigns(about({ rest: true }, {}, {}))).toBe('owner') })
    and('老闆離不開爐子，倉儲簽', () => { expect(whoSigns(about(null, { free: false }, {}))).toBe('stock') })
    and('一個都沒有，等一下，最後送貨員自己處理', () => {
      expect(whoSigns(about(null, { free: false }, null), 3)).toBe('wait')
      expect(whoSigns(about(null, { free: false }, null), SIGN_WAIT.all)).toBeNull()
      expect(whoSigns(about(null, null, null))).toBeNull()
    })
  })

  scenario('誰搬進儲藏室：倉儲；他不在就老闆搬；掌櫃顧著收銀台，不搬', ({ then, and }) => {
    then('倉儲在班就是他', () => { expect(whoCarries(about({}, { free: false }, {}), 3, true)).toEqual(['stock']); expect(whoCarries(about({}, {}, {}), 3, true)).toEqual(['stock']) })
    and('還沒開店、還有好幾疊，老闆一起搬；剩一疊就倉儲自己來', () => { expect(whoCarries(about(null, {}, {}), TOGETHER, false)).toEqual(['stock', 'owner']); expect(whoCarries(about(null, {}, {}), TOGETHER - 1, false)).toEqual(['stock']) })
    and('還沒開店，倉儲正抱著前一疊進去：老闆在門口簽完最後一疊，順手抱進去，不空著手走過去', () => { expect(whoCarries(about(null, {}, {}), 1, false, 1)).toEqual(['stock', 'owner']); expect(whoCarries(about(null, {}, {}), 1, true, 1)).toEqual(['stock']) })
    and('還沒開店，倉儲手上有別的事：剩一疊老闆也去搬', () => { expect(whoCarries(about(null, {}, { free: false }), 1, false)).toEqual(['stock', 'owner']) })
    and('倉儲沒來、去休息，老闆搬；他來了就換他接著搬', () => {
      expect(whoCarries(about(null, {}, null), 4, false)).toEqual(['owner'])
      expect(whoCarries(about(null, {}, { rest: true }), 4, true)).toEqual(['owner'])
      expect(whoCarries(about(null, {}, {}), 4, true)).toEqual(['stock'])
    })
    and('老闆也走不開就先放著，等他有空', () => {
      expect(whoCarries(about({}, { free: false }, null), 2, true)).toEqual([])
      expect(whoCarries(about({ free: false }, { free: false }, null), 2, true)).toEqual([])
      expect(whoCarries(about({}, {}, {}), 0, true)).toEqual([])
    })
    and('還沒開店，老闆在店裡忙別的（煮自己的飯、點石燈籠）：照樣放門口，他忙完就來', () => { expect(toTheDoor(about(null, { free: false }, null), false)).toBe(true) })
    and('營業中爐上走不開、也沒有倉儲，或老闆還沒起床：送貨員照舊的路搬進倉庫', () => {
      expect(toTheDoor(about(null, { free: false }, null), true)).toBe(false)
      expect(toTheDoor(about({}, { free: false }, null), true)).toBe(false)
      expect(toTheDoor(about(null, null, null), false)).toBe(false)
    })
    and('營業中老闆有空、或倉儲在，就放門口', () => { expect(toTheDoor(about(null, {}, null), true)).toBe(true); expect(toTheDoor(about(null, { free: false }, {}), true)).toBe(true) })
  })

  // (item 2029, the owner's 「因為是工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些」)
  scenario('有工讀生在：跟倉儲一起搬；沒有倉儲就由他搬，老闆不用放下烤爐；他不簽收', ({ then, and, but }) => {
    then('倉儲也在：開店前、營業中都是兩個人一起搬', () => { for (const open of [false, true]) expect(whoCarries(about(null, {}, {}, {}), TOGETHER, open)).toEqual(['stock', 'part']) })
    but('只剩一疊，倉儲自己來；倉儲正抱著前一疊、或在忙別的，工讀生順手搬', () => {
      expect(whoCarries(about(null, {}, {}, {}), 1, true)).toEqual(['stock'])
      expect(whoCarries(about(null, {}, {}, {}), 1, true, 1)).toEqual(['stock', 'part'])
      expect(whoCarries(about(null, {}, { free: false }, {}), 1, true)).toEqual(['stock', 'part'])
    })
    and('工讀生正忙著外場的事，倉儲先搬；還沒開店就找老闆一起', () => {
      expect(whoCarries(about(null, {}, {}, { free: false }), 3, true)).toEqual(['stock'])
      expect(whoCarries(about(null, {}, {}, { free: false }), 3, false)).toEqual(['stock', 'owner'])
    })
    and('沒有倉儲（沒班、去休息）：是工讀生的，手上那件做完就來，排在老闆前面', () => {
      for (const stock of [null, { rest: true }]) for (const free of [true, false]) expect(whoCarries(about({}, {}, stock, { free }), 3, true)).toEqual(['part'])
    })
    and('還沒開店、貨很多，老闆跟他一起搬', () => { expect(whoCarries(about(null, {}, null, {}), TOGETHER, false)).toEqual(['part', 'owner']); expect(whoCarries(about(null, {}, null, {}), 1, false)).toEqual(['part']) })
    and('工讀生去吃飯，換回老闆', () => { expect(whoCarries(about(null, {}, null, { rest: true }), 3, true)).toEqual(['owner']) })
    and('只有他在、老闆離不開爐子：送貨員照樣放門口', () => { expect(toTheDoor(about(null, { free: false }, null, {}), true)).toBe(true); expect(toTheDoor(about(null, { free: false }, null, null), true)).toBe(false) })
    but('簽收還是掌櫃、老闆、倉儲，輪不到他', () => { expect(whoSigns(about(null, { free: false }, null, {}), 3)).toBe('wait'); expect(whoSigns(about(null, { free: false }, null, {}), SIGN_WAIT.all)).toBeNull(); expect(whoSigns(about(null, {}, {}, {}))).toBe('owner') })
  })

  scenario('還沒開店：看玩家的手，不看停在哪個視角；手上真的在忙，送貨員照舊搬進倉庫，不丟在門口', ({ given, then, and, but }) => {
    given('火點著，倉儲還沒來', (w) => { w.at = (o: Partial<AtHearth>): AtHearth => ({ open: false, onFire: 0, onBoard: 0, hands: false, left: 0, since: 1e9, ...o }) })
    then('玩家只是停在灶台前看，手上沒東西：老闆照樣去簽、去搬', (w) => { expect(mayCarry(w.at({}))).toBe(true) })
    and('手上拿著料、剛放下，或火上有東西在烤：他留在爐邊', (w) => { expect(mayCarry(w.at({ hands: true }))).toBe(false); expect(mayCarry(w.at({ onFire: 2 }))).toBe(false) })
    and('那時候到的貨，送貨員自己搬進倉庫；倉儲在的話還是放門口，由他簽、由他搬', () => {
      expect(toTheDoor(about(null, { free: false, kept: true }, null), false)).toBe(false)
      expect(toTheDoor(about(null, { free: false, kept: true }, {}), false)).toBe(true)
    })
    but('已經放在門口的，超過 45 分鐘他就先去搬一疊，火上沒東西就走', (w) => {
      expect(mayCarry(w.at({ hands: true, left: LEFT_LONG - 1 }))).toBe(false)
      expect(mayCarry(w.at({ hands: true, left: LEFT_LONG }))).toBe(true)
      expect(mayCarry(w.at({ hands: true, left: LEFT_LONG, onFire: 1 }))).toBe(false)
    })
  })

  scenario('營業中沒有倉儲：老闆一次搬一疊，砧板上有單就先回爐邊；放太久才先不上新的火，讓他走得開', ({ given, then, and }) => {
    given('門口還有三疊', (w) => { w.at = (o: Partial<AtHearth>): AtHearth => ({ open: true, onFire: 0, onBoard: 0, hands: false, left: 5, since: 1e9, ...o }) })
    then('爐上、砧板上都空著，他就去搬，搬完一疊接著下一疊', (w) => { expect(mayCarry(w.at({}))).toBe(true); expect(hearthWaits(w.at({}))).toBe(false) })
    and('砧板上有單：不去；已經在搬的，搬完手上這一疊就回來', (w) => { expect(mayCarry(w.at({ onBoard: 1 }))).toBe(false); expect(hearthWaits(w.at({ onBoard: 1 }))).toBe(true) })
    and(`放了 ${LEFT_LONG} 分鐘：先不上新的火，火上的烤完他就去搬一疊`, (w) => {
      expect(clearsFire(w.at({ onBoard: 5, onFire: 2, left: LEFT_LONG - 1 }))).toBe(false)
      expect(clearsFire(w.at({ onBoard: 5, onFire: 2, left: LEFT_LONG }))).toBe(true)
      expect(mayCarry(w.at({ onBoard: 5, onFire: 2, left: LEFT_LONG }))).toBe(false)
      expect(mayCarry(w.at({ onBoard: 5, left: LEFT_LONG }))).toBe(true)
    })
    and(`搬完一疊回來至少烤 ${BETWEEN} 分鐘，才再搬下一疊`, (w) => {
      expect(clearsFire(w.at({ onBoard: 5, left: LEFT_LONG + 10, since: BETWEEN - 1 }))).toBe(false)
      expect(clearsFire(w.at({ onBoard: 5, left: LEFT_LONG + 20, since: BETWEEN }))).toBe(true)
    })
    and('還沒開店沒有上不上火的問題', (w) => { expect(clearsFire({ ...w.at({ left: 999 }), open: false })).toBe(false) })
  })

  scenario('先搬食材，冰的最先；別人手上的不搶', ({ given, then, and }) => {
    given('門口有一台飲料、一台食材，都簽了', (w) => {
      const o = { next: 3, list: [order(1, 'drinks', DUE, BEER), order(2, 'food', DUE + 18, { Salmon: 30, 'season:salt': 30 })] } as Orders
      w.o = signFor(signFor(unload(unload(o, 1), 2), 1, 'owner'), 2, 'owner')
    })
    then('第一疊是冰的那一疊', (w) => { w.a = nextStack(w.o.list, new Set()); expect(w.a.van).toBe('food'); expect(w.a.cold).toBe(true) })
    and('疊在上面的先拿；有人正在拿的那一堆先不去', () => {
      const list = signFor(unload({ next: 2, list: [order(1, 'food', DUE, FISH)] }, 1), 1, 'owner').list, a = nextStack(list, new Set())!, all = stacksOf(list)
      expect(all.length).toBeGreaterThan(1)
      expect(all.some((s) => s !== a && columnOf(s.place) === columnOf(a.place) && s.place > a.place)).toBe(false)
      const b = nextStack(list, new Set([a.key]), new Set())
      expect(b && columnOf(b.place) === columnOf(a.place)).toBeFalsy()
      expect(nextStack(list, new Set([a.key]))).not.toBeNull()
    })
    and('被抱走的那一疊不算，接著下一疊，最後才沒有', (w) => {
      const held = new Set<string>([w.a.key]), seen = [w.a.key]
      for (let s = nextStack(w.o.list, held); s; s = nextStack(w.o.list, held)) { held.add(s.key); seen.push(s.key) }
      expect(new Set(seen).size).toBe(stacksOf(w.o.list).length)
    })
    and('沒簽收的不能搬', () => { const o = unload({ next: 2, list: [order(1, 'food', DUE, FISH)] }, 1); expect(nextStack(o.list, new Set())).toBeNull() })
  })

  scenario('重新載入、時鐘跳過去：門口的箱子不會不見，也不會算兩次', ({ given, then, and }) => {
    given('門口有一疊搬了、其他還在，已經簽收', (w) => {
      const o = signFor(unload({ next: 2, list: [order(1, 'food', DUE, FISH)] }, 1), 1, 'owner'), s = nextStack(o.list, new Set())!
      w.o = s.boxes.reduce((a, k) => carryIn(a, 1, k).orders, o)
    })
    then('存起來讀回來一模一樣', (w) => { expect(readOrders(ordersText(w.o))).toEqual(w.o) })
    and('以前的存檔（沒有門口這一欄）照樣讀得進來', (w) => {
      const old = JSON.stringify({ v: 1, next: 2, list: [{ id: 1, van: 'food', paid: 100, at: DUE - 60, due: DUE, boxes: [{ kind: 'foam', goods: { Salmon: 3 }, in: true }, { kind: 'foam', goods: { Aji: 4 } }] }] })
      const r = readOrders(old)
      expect(stacksOf(r.list)).toEqual([])
      expect(boxesLeft(r.list[0])).toBe(1)
      expect(w.o.list[0].signed).toBe('owner')
    })
    and('跳到開店的時間，還在門口的就是搬進去了，剛好那幾箱', (w) => {
      const r = skippedTo(w.o, 16 * 60 + 30)
      expect(r.goods).toEqual(goodsOfOrder(w.o.list[0], true))
      expect(r.orders.list).toEqual([])
    })
    and('壞掉的位置（重複、超出去的）當作還在車上，簽名也不算', () => {
      const bad = (door: unknown[]) => readOrders(JSON.stringify({ v: 1, next: 3, list: door.map((d, i) => ({ id: i + 1, van: 'food', paid: 1, at: DUE - 60, due: DUE + i, signed: 'owner', boxes: [{ kind: 'foam', goods: { Aji: 1 }, door: d }] })) }))
      const two = bad([2, 2])
      expect(stacksOf(two.list)).toHaveLength(1)
      expect(two.list[1].signed).toBeUndefined()
      expect(stacksOf(bad([99]).list)).toEqual([])
    })
  })

  scenario('按「前往下一個營業日」跳到 16:00：看得到最後一台車來、簽收、搬進去，東西不會算兩次', ({ given, when, then, and }) => {
    const NOW = 16 * 60, all = (o: Orders, van: Van) => goodsOfOrder(o.list.find((x) => x.van === van)!)
    const sum = (...gs: Record<string, number>[]) => gs.reduce<Record<string, number>>((t, g) => { for (const [k, n] of Object.entries(g)) t[k] = (t[k] ?? 0) + n; return t }, {})
    /** the rest of it carried in, and what that put in the stock */
    const rest = (o: Orders, id: number) => { let a = o; const g: Record<string, number>[] = []; o.list.find((x) => x.id === id)!.boxes.forEach((_, k) => { const r = carryIn(a, id, k); a = r.orders; g.push(r.goods) }); return { goods: sum(...g), left: a.list.length } }
    given('下午有食材、飲料、用品三台', (w) => { w.o = { next: 4, list: [order(1, 'food', DUE, FISH), order(2, 'drinks', DUE + APART, BEER), order(3, 'goods', DUE + 2 * APART, PAPER)] } })
    when('時鐘一跳就到 16:00', (w) => { w.r = skippedToDay(w.o, NOW) })
    then('食材與飲料已經在庫存裡；用品那台 16:03 才開到門口', (w) => {
      expect(w.r.goods).toEqual(sum(all(w.o, 'food'), all(w.o, 'drinks')))
      expect(w.r.vans).toEqual(['food', 'drinks'])
      expect(w.r.orders.list.map((o) => [o.van, o.due % 1440])).toEqual([['goods', NOW + 3]])
      expect(calledFor(w.r.orders.list, NOW)?.van).toBe('goods')
    })
    and('用品搬進倉庫才算庫存，加起來剛好是訂的那些；重新載入也一樣', (w) => {
      const kept = readOrders(ordersText(w.r.orders))
      expect(kept).toEqual(w.r.orders)
      expect(rest(kept, 3)).toEqual({ goods: all(w.o, 'goods'), left: 0 })
    })
    and('沒有用品就換飲料那台', (w) => {
      const r = skippedToDay({ ...w.o, list: w.o.list.slice(0, 2) }, NOW)
      expect(r.orders.list.map((o) => o.van)).toEqual(['drinks'])
      expect(r.goods).toEqual(all(w.o, 'food'))
    })
    and('開店少不了的（木炭只剩幾根）先算進庫存，箱子照樣搬，不會再加一次', (w) => {
      const r = skippedToDay(w.o, NOW, (id) => id in PAPER)
      expect(r.goods).toEqual(sum(all(w.o, 'food'), all(w.o, 'drinks'), all(w.o, 'goods')))
      expect(coming(r.orders)).toEqual({})
      expect(rest(readOrders(ordersText(r.orders)), 3)).toEqual({ goods: {}, left: 0 })
    })
    and('一台車裝得再多，也只留一趟（16:35 左右搬完），開店少不了的不留', () => {
      const big = order(1, 'goods', DUE, Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`supply:x${i}`, 60]))), n = lotsOf(big.boxes).length
      expect(n).toBeGreaterThan(SKIP_SEES.van)
      const r = skippedToDay({ next: 2, list: [big] }, NOW), left = goodsOfOrder(r.orders.list[0], true)
      expect(lotsOf(r.orders.list[0].boxes)).toHaveLength(SKIP_SEES.van)
      expect(sum(r.goods, left)).toEqual(goodsOfOrder(big))
      const q = skippedToDay({ next: 2, list: [big] }, NOW, (id) => id in left)
      expect(Object.keys(coming(q.orders)).length).toBeGreaterThan(0)
      expect(Object.keys(coming(q.orders)).some((id) => id in left)).toBe(false)
    })
    and('那天只有食材：門口留一兩疊簽收好的等人搬，裡面的東西已經算在庫存裡', (w) => {
      const o = { ...w.o, list: w.o.list.slice(0, 1) }, r = skippedToDay(o, NOW)
      expect(r.goods).toEqual(all(w.o, 'food'))
      const there = stacksOf(r.orders.list)
      expect(there.length).toBeGreaterThan(0)
      expect(there.length).toBeLessThanOrEqual(SKIP_SEES.food)
      expect(there.every((s) => s.signed && s.place < 3)).toBe(true)
      expect(coming(r.orders)).toEqual({})
      expect(rest(readOrders(ordersText(r.orders)), 1)).toEqual({ goods: {}, left: 0 })
    })
    and('後面還有車要來，或跳過了開店時間：到了的就是到了', (w) => {
      const more = { next: 5, list: [...w.o.list, order(4, 'drinks', NOW + 10, BEER)] }
      expect(skippedToDay(more, NOW).orders.list.map((o) => o.id)).toEqual([4])
      expect(skippedToDay(w.o, 18 * 60).orders.list).toEqual([])
      expect(skippedToDay(w.o, 18 * 60)).toEqual(skippedTo(w.o, 18 * 60))
    })
    and('那台車已經在門口搬到一半，就讓它接著搬', (w) => {
      const [ks] = lotsOf(w.o.list[2].boxes), half = setDown({ ...w.o, list: [w.o.list[2]] }, 3, ks, 0)
      const r = skippedToDay(half, NOW)
      expect(r.orders.list).toEqual(half.list)
      expect(r.goods).toEqual({})
    })
  })

  scenario('隔天的貨 14:45 起一台接一台到，食材與飲料趕得上 16:30 開店', ({ then, and }) => {
    const vans = (...lots: number[]) => lots.map((n, i) => ({ due: WANTED_AT + APART * i, lots: n })), crewIn = 15 * 60 + 50, by = (lots: number[], late = 0) => allInBy(vans(...lots).map((v) => ({ ...v, due: v.due + late })), [WANTED_AT, crewIn])
    then('平常的量（食材三趟、飲料兩趟）：食材 16:00 前進冰箱，飲料也在開店前進倉庫', () => { expect(by([3])).toBeLessThanOrEqual(OPEN_AT - 30); expect(by([3, 2])).toBeLessThanOrEqual(OPEN_AT) })
    and('食材那一台，倉儲還沒來，老闆一個人搬也在開店前半小時進冰箱', () => { expect(allInBy(vans(3), [WANTED_AT])).toBeLessThanOrEqual(OPEN_AT - 30) })
    and('最後到的紙巾、杯子一趟，開店前後五分鐘內進倉庫；兩趟，倉儲接著搬到 16:40', () => { expect(by([3, 2, 1])).toBeLessThanOrEqual(OPEN_AT + 5); expect(by([3, 2, 2])).toBeLessThanOrEqual(OPEN_AT + 10) })
    and('15:00 才到，飲料只剩幾分鐘、最後的要搬到開店後二十多分，所以提早一刻鐘', () => { expect(by([3, 2], 15)).toBeGreaterThan(OPEN_AT - 5); expect(by([3, 2, 2], 15)).toBeGreaterThan(OPEN_AT + 20) })
    and('三台都裝得滿滿的，17:05 前搬完', () => { expect(by([3, 3, 3])).toBeLessThanOrEqual(17 * 60 + 5) })
  })
})
