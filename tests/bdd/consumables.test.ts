import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import type { Entry } from '@/data/recipes'
import { boxFor, packOf } from '@/game/guests/takeoutPack'
import { burnGas, canPose, CAN_BEATS, CAN_REACH_S, CAN_S, CAN_SWAP_S, CAN_WEAK, flameBy, gasSaid, WICK_HEAT, WICK_S, wickFlame, withoutGas } from '@/game/kitchen/torchGas'
import { canServe, restockOrder, SIDE_PAR, takeStock, type Stock } from '@/game/money/economy'
import { BENTO_BOX, BIN_BAG, boxMissing, CEDAR_BOX, FOIL, FRY_PAPER, GAS_CAN, inPlay, NAPKIN, PACKS, papersFor, PLACEMAT, PULP_BOX, SOUP_CUP, SPLIT_STICKS, SPONGE, SPONGE_PLATES, TAKE_BAG,
  consumablesStart, takeawayUses } from '@/game/stock/consumables'
import { printSlip, RECEIPT, ROLL_SLIPS } from '@/game/money/receipts'
import { BED_SALT } from '@/game/stock/bedSalt'
import { CHARCOAL, FRYOIL, startingSupplies, supplyName } from '@/game/stock/supplies'
import { about, newNights, nightCost, nightsLeft, nightsSaid, noteUse, NIGHTS_KEPT, packsOf, perNight, readNights, supplyRow, supplyRows, SUPPLY_GROUPS } from '@/game/stock/supplyTable'
import { supplyTip } from '@/game/stock/supplyTips'

const grill = DISHES.find((d) => d.id === 'grilledfish')!
const entry = (...ids: string[]): Entry => ({ key: ids.join('/'), shop: 'grilledfish', name: '', ja: '', price: 100, parts: ids.map((id) => ({ id, dabs: [], name: '', ja: '' })) })
const NEW = [GAS_CAN, FOIL, FRY_PAPER, CEDAR_BOX, BENTO_BOX, PULP_BOX, SOUP_CUP, TAKE_BAG, SPLIT_STICKS, NAPKIN, SPONGE, BIN_BAG]

// (item 1973, the owner's 「統一查看一下有哪些是耗材，但沒被編入列，像是噴燈瓦斯也算，然後再噴的時候也是會扣百分比。」)
feature('噴燈的瓦斯：噴多久扣多少（第 1973 項）', () => {
  scenario('噴的時候照秒數扣百分比，沒噴不扣', ({ given, when, then, and }) => {
    given('一罐新的', (w) => { w.can = 1 })
    when('噴 5 秒', (w) => { for (let i = 0; i < 50; i++) w.can = burnGas(w.can, 1, 0.1) })
    then('剩 80%', (w) => { expect(gasSaid(w.can)).toBe(80) })
    and('火調小一半，扣得也少一半', (w) => { expect(w.can - burnGas(w.can, 0.5, 5)).toBeCloseTo(0.1, 6) })
    and('拿在手上沒噴，放多久都不扣', (w) => { expect(burnGas(w.can, 0, 3600)).toBe(w.can) })
    and(`一罐噴 ${CAN_S} 秒`, () => { expect(burnGas(1, 1, CAN_S)).toBe(0) })
    and('老闆每晚開店前點一次火（約 3 秒），一罐用一個星期上下：換罐看得到，又不會天天換', () => { const nights = CAN_S / 3; expect(nights).toBeGreaterThan(5); expect(nights).toBeLessThan(12); expect(supplyRow(GAS_CAN)!.night).toBeCloseTo(3 / CAN_S, 2) })
  })
  scenario('罐子快空了火越來越小，空了就沒有火', ({ then, and }) => {
    then('還有兩成五以上，火都一樣大', () => { expect(flameBy(1)).toBe(1); expect(flameBy(CAN_WEAK)).toBe(1) })
    and('之後越來越小，但還點得著', () => { for (let c = 0.02; c < CAN_WEAK; c += 0.02) { expect(flameBy(c)).toBeLessThan(flameBy(c + 0.02)); expect(flameBy(c)).toBeGreaterThan(0.4) } })
    and('空了：沒有火', () => { expect(flameBy(0)).toBe(0) })
    and('還剩一點點時不會寫 0%', () => { expect(gasSaid(0.001)).toBe(1); expect(gasSaid(0)).toBe(0) })
  })
  scenario('空了就換一罐：拆下舊的、裝上新的，每一段都接得起來', ({ when, then, and }) => {
    when('從頭到尾看一次', (w) => { w.at = Array.from({ length: Math.ceil(CAN_SWAP_S * 60) + 1 }, (_, i) => canPose(i / 60, { phase: 'take', held: 0, turn: 0, out: 0, down: 0, fresh: false, hand: 0, lean: 0 })) })
    then('噴燈先拿到手上，最後放回去', (w) => { expect(w.at[0].held).toBe(0); expect(w.at.at(-1).held).toBeCloseTo(0, 2); expect(Math.max(...w.at.map((p: { held: number }) => p.held))).toBe(1) })
    and('手還沒伸到以前，噴燈留在桌上不動', (w) => { for (let i = 0; i / 60 <= CAN_REACH_S; i++) expect(w.at[i].held).toBe(0) })
    and('舊罐先轉鬆才拉得出來，新罐推到底才轉緊', (w) => { for (const p of w.at) if (p.out > 0.02) expect(p.turn).toBeGreaterThan(0.95) })
    and('換成新罐的那一刻，手和罐子都在桌子下面看不到', (w) => { const i = w.at.findIndex((p: { fresh: boolean }) => p.fresh); expect(w.at[i - 1].down).toBeGreaterThan(0.9); expect(w.at[i].down).toBeGreaterThan(0.9) })
    and('一格到下一格不會跳', (w) => { for (let i = 1; i < w.at.length; i++) for (const k of ['held', 'turn', 'out', 'down', 'hand', 'lean']) expect(Math.abs(w.at[i][k] - w.at[i - 1][k]), `${k} ${i / 60}`).toBeLessThan(0.2) })
    and('低頭看著手上做，罐子拔出來那一下身體往後一頓', (w) => { const on = (p: string) => w.at.filter((x: { phase: string }) => x.phase === p).map((x: { lean: number }) => x.lean); expect(Math.min(...on('turn'))).toBeGreaterThan(0.04); expect(Math.min(...on('pull'))).toBeLessThan(0); expect(Math.max(...on('push'))).toBeGreaterThan(0.09) })
    and('整段五秒上下', () => { expect(CAN_SWAP_S).toBeGreaterThan(3.5); expect(CAN_SWAP_S).toBeLessThan(6); expect(CAN_BEATS.map((b) => b.phase)).toEqual(['take', 'turn', 'pull', 'down', 'up', 'push', 'lock', 'put']) })
  })
  scenario('沒有備用罐：用火柴點報紙塞進炭裡，慢很多，但一定生得起火', ({ then, and, but }) => {
    then('有備用罐就換罐', () => { expect(withoutGas(2, true)).toBe('can') })
    and('一罐都沒有、炭又是冷的：點報紙', () => { expect(withoutGas(0, true)).toBe('wick') })
    but('炭已經在燒就不用', () => { expect(withoutGas(0, false)).toBeNull() })
    and('一團報紙的火夠把一根炭點紅，要十幾到三十秒（噴燈一兩秒）', () => {
      let heat = 0, t = 0
      for (; t < WICK_S && heat < 0.42; t += 0.1) heat += 0.42 * WICK_HEAT * wickFlame(t) * 0.1
      expect(heat).toBeGreaterThanOrEqual(0.42)
      expect(t).toBeGreaterThan(12)
    })
    and('燒完火就沒了', () => { expect(wickFlame(WICK_S)).toBe(0); expect(wickFlame(WICK_S - 0.5)).toBeLessThan(0.1) })
  })
})

feature('外帶、出餐、清潔用掉的東西都扣（第 1973 項）', () => {
  const uses = (ids: string[]) => { const p = packOf(ids); return takeawayUses(ids, { grilled: p.grilled, set: p.set, pulp: p.pulp }) }
  scenario('一份外帶用掉：裝它的盒子、一個袋子、一人一雙筷子兩張餐巾紙', ({ then, and }) => {
    then('單點一串烤物加味噌湯：杉木盒一個、湯杯一個、紙袋一個、筷子一雙', () => { expect(uses(['Chicken', 'MisoSoup'])).toEqual({ [TAKE_BAG]: 1, [SPLIT_STICKS]: 1, [NAPKIN]: 2, [CEDAR_BOX]: 1, [SOUP_CUP]: 1 }) })
    and('兩樣以上烤物裝定食盒，不用杉木盒', () => { const u = uses(['Saury', 'GrilledCorn', 'Onigiri']); expect(u[BENTO_BOX]).toBe(1); expect(u[CEDAR_BOX]).toBeUndefined() })
    and('薯條裝紙餐盒', () => { expect(uses(['Fries'])[PULP_BOX]).toBe(1) })
    and('點再多也只給四雙筷子', () => { expect(uses(['Saury', 'Chicken', 'GrilledCorn', 'Shishito', 'KingOyster', 'Fries', 'Onigiri'])[SPLIT_STICKS]).toBe(4) })
  })
  scenario('少了哪一種盒子，就不接要用那一種的外帶；袋子沒了全部不接', ({ given, then, and, but }) => {
    given('一種一種看', (w) => { w.has = (left: Stock) => (id: string) => left[id] ?? 50 })
    then('杉木盒沒了：單點的烤物不接', (w) => { expect(boxMissing(boxFor('Saury')!, w.has({ [CEDAR_BOX]: 0 }))).toBe(CEDAR_BOX) })
    and('湯杯沒了：湯不接，烤物照接', (w) => { const h = w.has({ [SOUP_CUP]: 0 }); expect(boxMissing('cup', h)).toBe(SOUP_CUP); expect(boxMissing('cedar', h)).toBeNull() })
    and('袋子沒了：什麼都不接', (w) => { const h = w.has({ [TAKE_BAG]: 0 }); for (const k of ['cedar', 'pulp', 'cup'] as const) expect(boxMissing(k, h)).toBe(TAKE_BAG) })
    but('筷子、餐巾紙沒了照接，只是提醒', (w) => { const h = w.has({ [SPLIT_STICKS]: 0, [NAPKIN]: 0 }); for (const k of ['cedar', 'pulp', 'cup'] as const) expect(boxMissing(k, h)).toBeNull() })
  })
  scenario('馬鈴薯包鋁箔埋在炭灰裡烤：一顆一張，沒有鋁箔就做不了；切成薯條的不用', ({ given, when, then, and, but }) => {
    given('5 顆馬鈴薯、3 張鋁箔、5 份炸油', (w) => { w.stock = { Potato: 5, [FOIL]: 3, [FRYOIL]: 5 } })
    when('烤一顆', (w) => { w.next = takeStock(entry('Potato'), w.stock) })
    then('馬鈴薯少一顆、鋁箔少一張', (w) => { expect(w.next).toEqual({ Potato: 4, [FOIL]: 2, [FRYOIL]: 5 }) })
    and('鋁箔用完就不能點', (w) => { expect(canServe(entry('Potato'), { ...w.stock, [FOIL]: 0 })).toBe(false) })
    but('薯條照做', (w) => { expect(takeStock(entry('Fries'), { ...w.stock, [FOIL]: 0 })).toEqual({ Potato: 4, [FOIL]: 0, [FRYOIL]: 4 }) })
  })
  scenario('炸物的盤子墊一張吸油紙，別的不用', ({ then }) => {
    then('薯條、天婦羅各一張', () => { expect(papersFor(['Fries', 'Tempura', 'Saury', 'Onigiri'])).toBe(2) })
  })
})

feature('耗材總表：剩多少、每晚用多少、還能撐幾晚、什麼時候自動補（第 1973 項）', () => {
  scenario('全店會用掉的都在表上，每一樣有名稱、用途、分類，一包多少、多少錢', ({ when, then, and }) => {
    when('看整張表', (w) => { w.rows = supplyRows() })
    then('以前沒算的都在，加上原本的炭、衛生紙、洗手乳、桶裝水…', (w) => { const ids = w.rows.map((r: { id: string }) => r.id); for (const id of [...NEW, CHARCOAL, FRYOIL]) expect(ids, id).toContain(id); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThanOrEqual(24) })
    and('三種語言都有名稱與說明', (w) => { for (const r of w.rows) for (const l of ['zh', 'ja', 'en'] as const) { expect(supplyName(r.id, l), `${r.id} ${l}`).toBeTruthy(); expect(supplyTip(r.id, l), `${r.id} ${l}`).toBeTruthy() } })
    and('每一樣都買得到，而且便宜得起', (w) => { for (const r of w.rows) { expect(r.n).toBeGreaterThan(0); expect(r.cost).toBeGreaterThan(0); expect(packsOf(r.id, 2)).toEqual({ n: 2 * r.n, cost: 2 * r.cost, fuel: r.id === CHARCOAL }) } })
    and('每一類都有東西', (w) => { for (const g of SUPPLY_GROUPS) expect(w.rows.some((r: { group: string }) => r.group === g.id), g.id).toBe(true) })
    and('吧台的餐墊紙也在表上（第 1957 項起，一位客人用一張）', (w) => { expect(inPlay(PLACEMAT)).toBe(true); expect(w.rows.some((r: { id: string }) => r.id === PLACEMAT)).toBe(true) })
  })
  scenario('每晚用多少：剛開始照一般的量，過幾晚就照自己店裡的', ({ given, when, then, and }) => {
    given('一間新的店', (w) => { w.b = newNights(); w.row = supplyRow(TAKE_BAG) })
    then('先當一晚用 8 個', (w) => { expect(perNight(w.b, w.row)).toBeCloseTo(w.row.night, 6) })
    when('連續幾晚每晚賣 20 份外帶', (w) => { for (let day = 1; day <= 9; day++) for (let i = 0; i < 20; i++) noteUse(w.b, day, TAKE_BAG, 1) })
    then(`只記最近 ${NIGHTS_KEPT} 晚，用量往 20 靠近`, (w) => { expect(w.b.nights.length).toBe(NIGHTS_KEPT); expect(perNight(w.b, w.row)).toBeGreaterThan(16); expect(perNight(w.b, w.row)).toBeLessThan(20) })
    and('今晚還沒過完的不算進去', (w) => { expect(w.b.tonight[TAKE_BAG]).toBe(20) })
    and('存起來再讀回來一樣；壞掉的存檔當新的', (w) => { expect(readNights(JSON.parse(JSON.stringify(w.b)))).toEqual(w.b); expect(readNights('x')).toEqual(newNights()); expect(readNights({ day: 3, tonight: { junk: 5, [TAKE_BAG]: -1 }, nights: 4 })).toEqual({ day: 3, tonight: {}, nights: [] }) })
  })
  scenario('還能撐幾晚', ({ then, and }) => {
    then('50 個袋子、一晚 8 個：6 晚', () => { expect(nightsSaid(nightsLeft(50, 8), 'zh')).toBe('6 晚'); expect(nightsSaid(nightsLeft(50, 8), 'ja')).toBe('6日'); expect(nightsSaid(nightsLeft(50, 8), 'en')).toBe('6 nights') })
    and('用得很少的不會寫成 0', () => { expect(about(0.03)).toBe('0.1'); expect(about(0)).toBe('0'); expect(about(0.35)).toBe('0.4'); expect(about(13.4)).toBe('13') })
    and('不夠今晚用、可以用一個月以上，都說得出來', () => { expect(nightsSaid(0.4, 'zh')).toBe('不到 1 晚'); expect(nightsSaid(nightsLeft(60, 1), 'zh')).toBe('30 晚以上') })
  })
  scenario('以前的存檔進來：新的耗材有一份起始量，原本的數字不動', ({ given, then, and }) => {
    given('一份沒有這些東西的舊存檔', (w) => { w.stock = { ...startingSupplies(), ...{ [CHARCOAL]: 12, Saury: 7 } } })
    then('每一樣都有，夠用好幾晚', (w) => { for (const id of NEW) { expect(w.stock[id], id).toBe(PACKS[id].start); expect(nightsLeft(w.stock[id], supplyRow(id)!.night), id).toBeGreaterThan(3) } })
    and('原本的照舊', (w) => { expect(w.stock[CHARCOAL]).toBe(12); expect(w.stock.Saury).toBe(7) })
    and('起始量不會一進來就觸發自動訂貨', () => { for (const id of NEW) expect(PACKS[id].start, id).toBeGreaterThanOrEqual(PACKS[id].low) })
  })
  scenario('低於自動補的數量，補貨時各訂一包；錢不夠就不訂', ({ given, when, then, and }) => {
    given('別的都夠，瓦斯罐剩 1 罐、袋子剩 3 個', (w) => { w.stock = { ...startingSupplies(), ...SIDE_PAR, [CHARCOAL]: 200, Saury: 30, [GAS_CAN]: 1, [TAKE_BAG]: 3 } })
    when('補貨', (w) => { w.o = restockOrder(grill, [entry('Saury')], w.stock, 1e9, 60) })
    then('只訂瓦斯罐與袋子，各一包', (w) => { expect(w.o.buy[GAS_CAN]).toBe(PACKS[GAS_CAN].n); expect(w.o.buy[TAKE_BAG]).toBe(PACKS[TAKE_BAG].n); for (const id of NEW) if (id !== GAS_CAN && id !== TAKE_BAG) expect(w.o.buy[id], id).toBeUndefined() })
    and('花的錢不超過手上的', (w) => { const poor = restockOrder(grill, [entry('Saury')], w.stock, 20, 60); expect(poor.cost).toBeLessThanOrEqual(20) })
  })
  // (item 2025: the hearth's bed salt beside them, a cost of its own on the day's sheet)
  scenario('一晚的耗材錢合理：不到一晚營收的百分之五，鋪鹽床的鹽另外算', ({ when, then, and }) => {
    when('照一般一晚的用量算', (w) => { const s = supplyRow(BED_SALT)!; w.salt = (s.night * s.cost) / s.n; w.all = nightCost(newNights()) - w.salt; w.added = NEW.reduce((n, id) => { const r = supplyRow(id)!; return n + (r.night * r.cost) / r.n }, 0) })
    then('以前沒算的加起來一晚約 NT$140 到 200', (w) => { expect(w.added).toBeGreaterThan(120); expect(w.added).toBeLessThan(210) })
    and('連同原本就有算的，不到 NT$1,000（一晚營收約兩萬）', (w) => { expect(w.all).toBeLessThan(1000) })
    and('鋪鹽床的鹽一晚約 NT$550（平均 1.2 袋），不到營收的百分之三', (w) => { expect(w.salt).toBeGreaterThan(450); expect(w.salt).toBeLessThan(600) })
  })
  scenario('廚房的點單也用掉紙，跟收據同一種紙捲：印完換一捲備用的', ({ given, when, then, and }) => {
    given('廚房的出單機剩 1 張，備用的有 5 捲', (w) => { w.roll = 1; w.spares = 5 })
    when('印三張點單', (w) => { for (let i = 0; i < 3; i++) { const r = printSlip(w.roll, w.spares); w.roll = r.roll; w.spares = r.spares } })
    then('換了一捲，備用的剩 4 捲', (w) => { expect(w.spares).toBe(4); expect(w.roll).toBe(ROLL_SLIPS - 2) })
    and('一晚的收據加點單，用不到一捲', () => { const n = supplyRow(RECEIPT)!.night; expect(n).toBeGreaterThan(0.6); expect(n).toBeLessThan(1) })
  })
  scenario('菜瓜布洗久了換一塊', ({ then }) => { then('洗三百個碗盤，一晚用掉不到半塊', () => { expect(SPONGE_PLATES).toBe(300); expect(supplyRow(SPONGE)!.night).toBeLessThan(0.5) }) })
})
