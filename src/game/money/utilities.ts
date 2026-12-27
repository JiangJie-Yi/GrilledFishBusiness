// The shop's water, electricity and gas (the owner's: what keeping it open costs, worked out in as much detail as it can be; item 1970: the soup, the
// fryer and the pan stove are on town gas now, game/kitchen/gas: it said there was none, the fish being cooked over charcoal). What draws power, how much and when, piece by piece; what
// uses water, use by use; and the bills on Osaka's tariffs
// (item 210: the shop's in Tenma, data/story; they were Taiwan's), taken into the books' NT$ at data/osaka's rate, counted against the month so
// far (a month being thirty opening days), so the tiers bite as they do on a real bill.
//
// The tariffs: 関西電力 従量電灯A, the minimum charge for the first 15 kWh a month (¥522.58), then three tiers (¥20.21 a kWh to 120, ¥25.61
// to 300, ¥28.59 past it), each with the renewable energy surcharge on it (再エネ賦課金, ¥4.18 a kWh for 2026-27; the fuel cost adjustment,
// up and down month by month, left out). 大阪市 water and sewerage (上下水道) as one rate a m³: the big cities' comparison's 20 m³ month
// (water ¥2,112 and sewerage ¥1,276, tax in, 2025-10-01) over its 20 m³; the tiers of the city's own table not taken in.
// 大阪ガス 一般料金 (item 1970; tax in, the raw material adjustment, up and down month by month, left out): ¥759 a month, then by the m³ (GAS_TIERS). Its own table has a basic charge and a rate
// for each band of the month's use; at each band's edge the two come to the same bill, so it's the same as the first band's basic charge and each m³ at its own band's rate.

import { yen } from '@/data/osaka'
import { FAN_WATTS } from '@/game/world/wallFan'

/** when something draws power: all day and night (the fridges), while the shop's open, while the room's lights are on, while the fire's
 * lit, while the music's playing, while the door's lanterns or a toilet's lights are on (their own switches), while the hood over the
 * hearth's switched on (item 1655: its own switch, a click on it; it ran whenever the fire was lit), while the wall fan's on (item 1884: by its
 * speed, not `watts`) */
export type When = 'always' | 'open' | 'lights' | 'fire' | 'music' | 'door' | 'wcM' | 'wcF' | 'hood' | 'fan'
export type Load = { id: string; zh: string; ja: string; en: string; watts: number; when: When }
/** what draws power, its average draw (a compressor's cycling averaged in) */
export const LOADS: Load[] = [
  { id: 'freezer', zh: '食材冷凍櫃', ja: '食材冷凍庫', en: 'Ingredient freezer', watts: 160, when: 'always' },
  { id: 'fridges', zh: '灶台冷藏櫃 ×2', ja: '台下冷蔵庫 ×2', en: 'Cook-table fridges ×2', watts: 180, when: 'always' },
  { id: 'drinks', zh: '飲料櫃 ×2', ja: 'ドリンク冷蔵庫 ×2', en: 'Drinks fridges ×2', watts: 280, when: 'always' },
  { id: 'washlet', zh: '免治馬桶 ×2（座溫）', ja: '温水便座 ×2（保温）', en: 'Washlets ×2 (seat warmers)', watts: 50, when: 'always' },
  { id: 'exit', zh: '逃生出口燈', ja: '非常口灯', en: 'Exit sign', watts: 4, when: 'always' },
  { id: 'lights', zh: '吊燈・槽燈', ja: '照明', en: 'Room lights', watts: 210, when: 'lights' },
  { id: 'lanterns', zh: '門口燈籠・魚燈', ja: '入口の提灯・魚の提灯', en: 'Door lanterns, fish lantern', watts: 30, when: 'door' },
  { id: 'wcM', zh: '男廁電燈', ja: '男性トイレの照明', en: "Men's toilet lights", watts: 14, when: 'wcM' },
  { id: 'wcF', zh: '女廁電燈', ja: '女性トイレの照明', en: "Women's toilet lights", watts: 14, when: 'wcF' },
  // (item 1655: on its own switch (the hood's click); a yakiniku hood's blower, 0.42 kW)
  { id: 'hood', zh: '排煙機', ja: '排煙機', en: 'Smoke extractor', watts: 420, when: 'hood' },
  // (item 1884: the fan on the wall over the waiting benches; its middle speed's here, drawn by the one it's at)
  { id: 'wallfan', zh: '壁扇', ja: '壁掛け扇風機', en: 'Wall fan', watts: FAN_WATTS[2], when: 'fan' },
  // (a shop's packaged air conditioner, cooling against the fire and the room's people, its compressor's cycling averaged in (item 210))
  { id: 'aircon', zh: '冷暖氣（業務用）', ja: '業務用エアコン', en: 'Air conditioner', watts: 650, when: 'open' },
  // (item 1970: the rice cooker's alone: the soup's on gas)
  { id: 'warmer', zh: '電鍋保溫', ja: '炊飯器の保温', en: 'Rice cooker, keeping warm', watts: 90, when: 'open' },
  { id: 'pos', zh: '收銀機・平板・刷卡機・印表機', ja: 'レジ・タブレット・端末・プリンター', en: 'Till, tablet, card reader, printer', watts: 55, when: 'open' },
  { id: 'music', zh: '音箱', ja: 'スピーカー', en: 'Speaker', watts: 20, when: 'music' },
]
/** what's going on that changes the draw: the shop open, the lights, the fire, the music; the freezer's setting and its lid; the cook
 * table's fridges' doors; the door's lanterns, each toilet's lights and the hood over the hearth, on their own switches (off, if not said); the
 * wall fan's speed (0 off .. 3) */
export type Conditions = { open: boolean; lights: boolean; fire: boolean; music: boolean; freezerSet: number; freezerOpen: boolean; fridgeOpen: boolean
  door?: boolean; wcM?: boolean; wcF?: boolean; hood?: boolean; fan?: 0 | 1 | 2 | 3 }
/** a load's draw right now (W): nothing when it's not its time; the freezer harder the colder it's set (4% a degree under -20℃) and twice as
 * hard with its lid up; the fridges half as hard again with their doors open */
export function drawOf(l: Load, c: Conditions) {
  const on = l.when === 'always' || (l.when === 'open' && c.open) || (l.when === 'lights' && c.lights) || (l.when === 'fire' && c.fire) || (l.when === 'music' && c.music)
    || (l.when === 'door' && !!c.door) || (l.when === 'wcM' && !!c.wcM) || (l.when === 'wcF' && !!c.wcF) || (l.when === 'hood' && !!c.hood) || (l.when === 'fan' && !!c.fan)
  if (!on) return 0
  if (l.id === 'freezer') return l.watts * Math.max(0.5, 1 + 0.04 * (-20 - c.freezerSet)) * (c.freezerOpen ? 2 : 1)
  if (l.id === 'fridges') return l.watts * (c.fridgeOpen ? 1.5 : 1)
  if (l.id === 'wallfan') return FAN_WATTS[c.fan ?? 0]
  return l.watts
}
/** kWh drawn over `seconds` by each load, as they are */
export function energyOver(seconds: number, c: Conditions): Record<string, number> {
  const out: Record<string, number> = {}
  for (const l of LOADS) {
    const w = drawOf(l, c)
    if (w > 0) out[l.id] = (w * seconds) / 3600 / 1000
  }
  return out
}

/** what uses water (litres each time) and, heated, power (kWh each time) */
export type Use = 'dish' | 'flush' | 'washlet' | 'handwash' | 'cooking' | 'mop' | 'dipper' | 'tap' | 'wcTap' | 'cup'
export const USES: Record<Use, { zh: string; ja: string; en: string; litres: number; kwh: number }> = {
  // (a plate washed in hot water: a litre or so warmed 20℃ by the instant heater, two more cold to rinse)
  dish: { zh: '洗碗（熱水）', ja: '皿洗い（湯）', en: 'Washing up (hot)', litres: 3, kwh: 0.025 },
  flush: { zh: '沖馬桶', ja: 'トイレの水', en: 'Toilet flush', litres: 6, kwh: 0 },
  washlet: { zh: '免治溫水', ja: '温水洗浄', en: 'Washlet', litres: 0.5, kwh: 0.008 },
  handwash: { zh: '洗手', ja: '手洗い', en: 'Hand washing', litres: 1.5, kwh: 0 },
  // (rice washed and cooked, the soup, a vegetable rinsed: for each thing ordered)
  cooking: { zh: '備料與煮飯煮湯', ja: '仕込み・炊飯・汁', en: 'Prep, rice and soup', litres: 0.25, kwh: 0 },
  // (the floors and the toilets mopped before opening)
  mop: { zh: '開店前清潔', ja: '開店前の掃除', en: 'Cleaning before opening', litres: 15, kwh: 0 },
  dipper: { zh: '水瓢澆水', ja: '柄杓の水', en: 'The dipper', litres: 0.3, kwh: 0 },
  // (the sink's tap left running: a minute's worth)
  tap: { zh: '流理台水龍頭（每分鐘）', ja: '流しの蛇口（毎分）', en: "The sink's tap (a minute)", litres: 6, kwh: 0 },
  // (a toilet's washstand tap left running, turned on by hand: a basin tap's aerated flow, a minute's worth)
  wcTap: { zh: '廁所洗手台水龍頭（每分鐘）', ja: 'トイレの洗面台の蛇口（毎分）', en: "A toilet's washstand tap (a minute)", litres: 5, kwh: 0 },
  // (item 1717: a paper cup of water drawn at the dispenser by a customer, its cooler keeping it cold a little longer for it; item 1777: from
  // the bottle on its top (game/service/waterJug), bought in, not the mains': none of it through the water meter, only the power)
  cup: { zh: '飲水機（一杯）', ja: 'ウォーターサーバー（一杯）', en: 'Water dispenser (a cup)', litres: 0, kwh: 0.002 },
}

/** a tier of a tariff: the rate for what's used up to `upTo` this month */
export type Tier = { upTo: number; rate: number }
/** the renewable energy surcharge, every kWh (yen) */
const SURCHARGE_YEN = 4.18
/** 関西電力 従量電灯A (NT$ a kWh): the first 15 kWh in the month's minimum charge (POWER_BASE), the surcharge on them only; then the tiers */
export const POWER_TIERS: Tier[] = [{ upTo: 15, rate: yen(SURCHARGE_YEN) }, { upTo: 120, rate: yen(20.21 + SURCHARGE_YEN) },
  { upTo: 300, rate: yen(25.61 + SURCHARGE_YEN) }, { upTo: Infinity, rate: yen(28.59 + SURCHARGE_YEN) }]
/** the minimum charge a month (最低料金, the first 15 kWh) */
export const POWER_BASE = yen(522.58)
/** 大阪市 water and sewerage (NT$ a m³): the 20 m³ month's ¥3,388 over its 20 m³ */
export const WATER_TIERS: Tier[] = [{ upTo: Infinity, rate: yen((2112 + 1276) / 20) }]
/** the water meter's basic charge a month (in the one rate above) */
export const WATER_BASE = 0
/** (item 1970) 大阪ガス 一般料金 (NT$ a m³), and its basic charge a month (its two bands past 500 m³ left out: a kitchen this size is nowhere near) */
export const GAS_TIERS: Tier[] = [{ upTo: 20, rate: yen(174.81) }, { upTo: 50, rate: yen(144.52) }, { upTo: 100, rate: yen(139.1) }, { upTo: 200, rate: yen(134.71) },
  { upTo: 350, rate: yen(127.55) }, { upTo: Infinity, rate: yen(126.62) }]
export const GAS_BASE = yen(759)
/** what a month's first day costs before anything's used: the electricity's minimum charge, the water's basic one and the gas's */
export const MONTH_BASE = POWER_BASE + WATER_BASE + GAS_BASE
/** a month of the shop's bills: thirty opening days */
export const BILL_DAYS = 30

/** what the units from `from` to `to` (this month's running total) cost, each at the rate of the tier it falls in */
export function tierCost(tiers: Tier[], from: number, to: number) {
  let cost = 0, lo = 0
  for (const t of tiers) {
    const a = Math.max(from, lo), b = Math.min(to, t.upTo)
    if (b > a) cost += (b - a) * t.rate
    lo = t.upTo
    if (lo >= to) break
  }
  return cost
}

/** the month so far: its day (0 before the shop's first opening), the kWh and m³ used, by what, and what it's cost; and (items 1715, 1716)
 * what the meters themselves have counted since the shop's first day (`read`, never back to nothing as the month's totals are: a save from
 * before them starts it from the month's), and the opening day's own so far (`today`: its kWh, m³ and what each cost) */
export type Meter = { day: number; kwh: number; m3: number; power: Record<string, number>; water: Record<string, number>; cost: number
  /** (item 1970) the gas (`m3` is the water's): the month's m³ and by what burnt it; none in a save from before it was laid on */
  gasM3?: number; gas?: Record<string, number>
  read?: { kwh: number; m3: number; gas?: number }; today?: DayUse
  /** (item 1874) the opening day before's, whole (none on the first, or in a save from before it was kept) */
  last?: DayUse }
/** an opening day's power and water so far, and what each cost (the month's basic charges not in it); (item 1874) and by what: the kWh by
 * load, the litres by use (none in a day begun before it was kept) */
export type DayUse = { kwh: number; m3: number; power: number; water: number; by?: { power: Record<string, number>; water: Record<string, number>; gas?: Record<string, number> }
  /** (item 1970) the gas: its m³ and what it cost */
  gasM3?: number; gas?: number }
const noDay = (): DayUse => ({ kwh: 0, m3: 0, power: 0, water: 0 })
export const freshMeter = (): Meter => ({ day: 0, kwh: 0, m3: 0, power: {}, water: {}, cost: 0 })
/** a new opening day: the next day of the month, or the first of a new one (the totals back to nothing); and what that day's start costs
 * (the month's basic charges, on its first day) */
export function nextDay(m: Meter): { meter: Meter; charge: number } {
  // (the meters' own count carried on over the month's end, the day's begun afresh)
  const read = readOf(m), today = noDay()
  // (item 1874: the day just over kept, to hold the new one against)
  const last = m.day > 0 && m.today ? { last: m.today } : {}
  if (m.day >= BILL_DAYS) return { meter: { ...freshMeter(), day: 1, cost: MONTH_BASE, read, today, ...last }, charge: MONTH_BASE }
  if (m.day === 0) return { meter: { ...m, day: 1, cost: m.cost + MONTH_BASE, read, today }, charge: MONTH_BASE }
  return { meter: { ...m, day: m.day + 1, read, today, ...last }, charge: 0 }
}
/** what the meters have counted since the shop's first day (a save from before items 1715 and 1716: the month's so far) */
export const readOf = (m: Meter) => ({ kwh: m.read?.kwh ?? m.kwh, m3: m.read?.m3 ?? m.m3, gas: m.read?.gas ?? m.gasM3 ?? 0 })
/** (items 1715, 1716) what the meters on the wall and in the yard read: an old shop's, taken over with these on them, and what's been counted
 * since (kWh; m³) */
export const METER_START = { kwh: 4817.6, m3: 1263.408, gas: 2841.35 }
export const dialOf = (m: Meter) => { const r = readOf(m); return { kwh: METER_START.kwh + r.kwh, m3: METER_START.m3 + r.m3, gas: METER_START.gas + r.gas } }
/** the opening day's power and water so far (nothing yet before the first) */
export const todayOf = (m: Meter): DayUse => m.today ?? noDay()
/** the electricity meter's readout (its LCD: kWh to two places) and the water meter's (its black wheels, whole m³ to five places; its red
 * ones, the litres) */
export const kwhText = (kwh: number) => kwh.toFixed(2).padStart(8, '0')
export const m3Text = (m3: number) => { const l = Math.floor(m3 * 1000 + 1e-6); return { whole: String(Math.floor(l / 1000)).padStart(5, '0'), litres: String(l % 1000).padStart(3, '0') } }
/** (item 1970) the gas meter's readout (its liquid crystal: m³, to the litre) */
export const gasText = (m3: number) => (Math.floor(m3 * 1000 + 1e-6) / 1000).toFixed(3).padStart(9, '0')
/** power drawn (kWh by load), water used (litres by use, with the power heating it) and gas burnt (m³ by burner: game/kitchen/gas' gasOver) added to the month: the new meter, and what it
 * cost (at the tiers the month's totals have reached) */
export function meterAdd(m: Meter, kwhBy: Record<string, number>, uses: Partial<Record<Use, number>> = {}, gasBy: Record<string, number> = {}): { meter: Meter; cost: number } {
  const power = { ...m.power }, water = { ...m.water }, gas = { ...m.gas }
  const t = todayOf(m), by = { power: { ...t.by?.power }, water: { ...t.by?.water }, gas: { ...t.by?.gas } }
  const add = (all: Record<string, number>, day: Record<string, number>, id: string, n: number) => { all[id] = (all[id] ?? 0) + n; day[id] = (day[id] ?? 0) + n }
  let kwh = 0, litres = 0
  for (const [id, k] of Object.entries(kwhBy)) { add(power, by.power, id, k); kwh += k }
  for (const [u, n] of Object.entries(uses) as [Use, number][]) {
    const spec = USES[u]
    // (item 1777: what uses no mains water (the dispenser's cups, from its bottle) not listed under the water at all)
    if (spec.litres > 0) {
      add(water, by.water, u, n * spec.litres)
      litres += n * spec.litres
    }
    if (spec.kwh) { add(power, by.power, `heat:${u}`, n * spec.kwh); kwh += n * spec.kwh }
  }
  let burnt = 0
  for (const [id, n] of Object.entries(gasBy)) { add(gas, by.gas, id, n); burnt += n }
  const m3 = litres / 1000, had = m.gasM3 ?? 0
  const pc = tierCost(POWER_TIERS, m.kwh, m.kwh + kwh), wc = tierCost(WATER_TIERS, m.m3, m.m3 + m3), gc = tierCost(GAS_TIERS, had, had + burnt)
  const cost = pc + wc + gc
  const r = readOf(m)
  return { meter: { ...m, kwh: m.kwh + kwh, m3: m.m3 + m3, gasM3: had + burnt, power, water, gas, cost: m.cost + cost, read: { kwh: r.kwh + kwh, m3: r.m3 + m3, gas: r.gas + burnt },
    today: { kwh: t.kwh + kwh, m3: t.m3 + m3, gasM3: (t.gasM3 ?? 0) + burnt, power: t.power + pc, water: t.water + wc, gas: (t.gas ?? 0) + gc, by } }, cost }
}

// ---- (item 1874, the owner's 「水錶與電錶都可以按，並觸發介面，可看細節。」) what the two meters' own panels work out (decor/MeterPanel)
/** the month's bill apart: the electricity's (its minimum charge in it, once the month's begun), the water's and the gas's */
export function monthBill(m: Meter): { power: number; water: number; gas: number } {
  const begun = m.day > 0
  return { power: tierCost(POWER_TIERS, 0, m.kwh) + (begun ? POWER_BASE : 0), water: tierCost(WATER_TIERS, 0, m.m3) + (begun ? WATER_BASE : 0),
    gas: tierCost(GAS_TIERS, 0, m.gasM3 ?? 0) + (begun ? GAS_BASE : 0) }
}
/** the tier the next unit's billed in, the month's total at `used`: which, its rate, and how much is left in it */
export function tierNow(tiers: Tier[], used: number): { i: number; rate: number; left: number } {
  const i = Math.max(0, tiers.findIndex((t) => used < t.upTo))
  return { i, rate: tiers[i].rate, left: tiers[i].upTo - used }
}
/** a day's use against the day before's, as a share of it (0.2: a fifth more; null: none to hold it against) */
export const againstLast = (now: number, last: number | undefined) => (last && last > 0 ? now / last - 1 : null)
/** what's run through the water meter over the last hour of the game's clock: each tick's minutes and litres, the hour before let go */
export type HourLog = { min: number; litres: number }[]
export function hourLog(log: HourLog, min: number, litres: number): HourLog {
  if (!(min > 0)) return log
  const out = [...log, { min, litres }]
  let sum = out.reduce((n, x) => n + x.min, 0)
  while (out.length > 1 && sum - out[0].min >= 60) sum -= out.shift()!.min
  return out
}
export const litresIn = (log: HourLog) => log.reduce((n, x) => n + x.litres, 0)
/** a meter's wheel (its unit: 0.1, 1, 10 ...) for a reading: where it stands, 0 to 10; the last one turning all the time (`last`), the others
 * only over the last tenth of the one before them's turn, as they carry */
export function wheelAt(reading: number, unit: number, last = false): number {
  const v = reading / unit + 1e-9, whole = Math.floor(v), part = v - whole
  return (whole % 10) + (last ? part : Math.max(0, part * 10 - 9))
}
/** what's running for nothing, that a switch or a hand would stop: how many watts, or litres a minute, it would save. The hood over a fire
 * that's out; the room's lights with the shop shut and no fire to cook by; the wall fan, the door's lanterns, the toilets' lights, the music, with it shut;
 * the freezer's lid up, or it set colder than the -20℃ food keeps at; the cook table's fridges open; a tap left running */
export type WasteId = 'hood' | 'wallfan' | 'lights' | 'lanterns' | 'wcM' | 'wcF' | 'music' | 'lid' | 'cold' | 'doors' | 'tap' | 'wcTapM' | 'wcTapF'
export type Waste = { id: WasteId; watts: number; lpm: number }
export const FREEZER_OK = -20
export function wasteNow(c: Conditions, taps: { sink: boolean; m: boolean; f: boolean }): Waste[] {
  const out: Waste[] = [], load = (id: string) => LOADS.find((l) => l.id === id)!
  const w = (id: WasteId, watts: number) => { if (watts > 0.5) out.push({ id, watts, lpm: 0 }) }
  if (!c.fire) w('hood', drawOf(load('hood'), c))
  if (!c.open && !c.fire) w('lights', drawOf(load('lights'), c))
  if (!c.open) for (const id of ['wallfan', 'lanterns', 'wcM', 'wcF', 'music'] as const) w(id, drawOf(load(id), c))
  const freezer = load('freezer')
  if (c.freezerOpen) w('lid', drawOf(freezer, c) - drawOf(freezer, { ...c, freezerOpen: false }))
  if (c.freezerSet < FREEZER_OK) w('cold', drawOf(freezer, { ...c, freezerOpen: false }) - drawOf(freezer, { ...c, freezerOpen: false, freezerSet: FREEZER_OK }))
  if (c.fridgeOpen) w('doors', drawOf(load('fridges'), c) - drawOf(load('fridges'), { ...c, fridgeOpen: false }))
  if (taps.sink) out.push({ id: 'tap', watts: 0, lpm: USES.tap.litres })
  if (taps.m) out.push({ id: 'wcTapM', watts: 0, lpm: USES.wcTap.litres })
  if (taps.f) out.push({ id: 'wcTapF', watts: 0, lpm: USES.wcTap.litres })
  return out.sort((a, b) => b.lpm - a.lpm || b.watts - a.watts)
}
