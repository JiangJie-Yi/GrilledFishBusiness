import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dirtyPlaces, GRIME_OK, grimeOf, legLift, legSwing, pestsOf, pestStep, RAT_UP_FROM, ratStop, yardRat, type Mess } from '@/game/world/pests'
import { GRIPE_COST, satisfaction, type Visit } from '@/game/guests/reputation'

// (item 1181, the owner's, 2026-12-05: 「增加一些要素，如果環境太髒亂可以會有蟑螂+老鼠，會影響評價。」)
const clean: Mess = { sinkPlates: 0, uncleared: 0, rubbish: 0, recycle: 0, toiletDirt: 0, spills: 0 }
/** a game's minutes of a grime, a minute at a time */
const run = (p: number, grime: number, minutes: number) => { for (let k = 0; k < minutes; k++) p = pestStep(p, grime, 1); return p }

feature('店裡太髒亂會有蟑螂與老鼠，客人看到會扣評價（第 1181 項）', () => {
  scenario('乾淨的店不會有', ({ given, when, then }) => {
    given('店裡乾淨', (w) => { w.g = grimeOf(clean) })
    when('過了一整晚', (w) => { w.p = run(0, w.g, 720) })
    then('沒有蟑螂也沒有老鼠', (w) => { expect(pestsOf(w.p)).toEqual({ roaches: 0, rats: 0 }) })
  })
  // (item 1988: a new game's first afternoon had 「廚房出現蟑螂了！太髒了」 in a shop nobody had eaten in yet)
  scenario('收乾淨、餐具收起來的店，放到隔天下午也不會有', ({ given, when, then, and }) => {
    given('收店了，八個座位都是空的：沒有盤子，也沒有客人留下的東西', (w) => { w.n = dirtyPlaces([], []).size })
    when('就這樣放了十二個小時', (w) => { w.p = run(0, grimeOf({ ...clean, sinkPlates: 6, uncleared: w.n }), 720) })
    then('空的座位不算髒，沒有蟑螂', (w) => { expect(w.n).toBe(0); expect(pestsOf(w.p)).toEqual({ roaches: 0, rats: 0 }) })
    and('盤子還在、或留著用過的碗筷的座位才算，同一個座位只算一次', () => {
      const plate = (seat: number, phase: string, t = 0) => ({ seat, phase, t })
      expect([...dirtyPlaces([plate(3, 'dirty'), plate(3, 'dirty'), plate(1, 'out'), plate(2, 'clear', 0.4), plate(6, 'clear', -1)], [3, 5])].sort()).toEqual([3, 5, 6])
    })
  })
  scenario('平常忙碌的那一點亂不會招來', ({ given, then }) => {
    given('水槽裡 8 個髒盤、兩桌還沒收、垃圾桶八成滿、廁所用過幾次', (w) => {
      w.g = grimeOf({ sinkPlates: 8, uncleared: 2, rubbish: 0.8, recycle: 0.7, toiletDirt: 0.3, spills: 1 })
    })
    then('髒亂度在平常的範圍內，不會越積越多', (w) => {
      expect(w.g).toBeLessThan(GRIME_OK)
      expect(pestsOf(run(0, w.g, 720))).toEqual({ roaches: 0, rats: 0 })
    })
  })
  scenario('一直髒亂下去：先有蟑螂，再久會有老鼠', ({ given, when, then, and }) => {
    given('水槽堆了 30 個髒盤、5 桌沒收、垃圾桶滿出來、兩間廁所都很髒', (w) => {
      w.g = grimeOf({ sinkPlates: 30, uncleared: 5, rubbish: 1.1, recycle: 1.0, toiletDirt: 1.4, spills: 2 })
    })
    when('過了一個小時（遊戲時間）', (w) => { w.p1 = run(0, w.g, 60) })
    then('出現蟑螂', (w) => { expect(pestsOf(w.p1).roaches).toBeGreaterThan(0) })
    and('再過兩個小時，老鼠也來了', (w) => { expect(pestsOf(run(w.p1, w.g, 120)).rats).toBeGreaterThan(0) })
  })
  // (item 1976, the owner's 「將垃圾桶往後院移動」)
  scenario('夜裡，後院的垃圾桶邊先看得到老鼠，比跑進店裡早', ({ given, then, and }) => {
    given('店裡髒亂了一陣子，老鼠還沒進店', (w) => { w.p = 0.4; expect(pestsOf(w.p).rats).toBe(0) })
    then('後院已經有一隻', (w) => { expect(yardRat(w.p, true, false)).toBe(true) })
    and('白天沒有；有貓在，或有人去倒垃圾，就躲起來', (w) => {
      expect(yardRat(w.p, false, false)).toBe(false)
      expect(yardRat(w.p, true, true)).toBe(false)
    })
    and('乾淨的店，後院也沒有', () => { expect(yardRat(run(0, grimeOf(clean), 720), true, false)).toBe(false) })
  })
  scenario('打掃乾淨後，牠們會離開', ({ given, when, then }) => {
    given('蟑螂老鼠都有了', (w) => { w.p = 0.95; expect(pestsOf(w.p).rats).toBeGreaterThan(0) })
    when('碗洗了、垃圾倒了、廁所刷了，過了一個小時', (w) => { w.p = run(w.p, grimeOf(clean), 60) })
    then('都不見了', (w) => { expect(pestsOf(w.p)).toEqual({ roaches: 0, rats: 0 }) })
  })
  // (item 1408, the owner's 「蟑螂 1,500 面 也太多，100面即可，然後看能不能一隻模型 多用，有點像是特效的用法，省資源」)
  scenario('蟑螂跑的時候六隻腳三隻三隻輪流，隨時都有三隻踩在地上', ({ given, then, and }) => {
    given('跑一步的每一刻', (w) => { w.at = Array.from({ length: 200 }, (_, k) => (k / 200) * Math.PI * 2) })
    then('兩組腳不會同時離地', (w) => { for (const a of w.at) expect(Math.min(legLift(a, 0), legLift(a, 1))).toBe(0) })
    and('往前跨的那一組才抬起來，往後推的那一組踩著地', (w) => {
      const d = 1e-4
      for (const a of w.at) for (const three of [0, 1]) if (legLift(a, three) > 1e-3) expect(legSwing(a + d, three)).toBeGreaterThan(legSwing(a - d, three))
    })
    and('一組在最前面的時候，另一組在最後面', (w) => { for (const a of w.at) expect(legSwing(a, 0)).toBeCloseTo(-legSwing(a, 1), 6) })
  })
  // (item 1997, the owner's 「老鼠模型太過簡陋」)
  scenario('老鼠停下來會低頭聞地上，停得久的會用後腳站起來嗅，離開前四隻腳都回到地上', ({ given, then, and }) => {
    const all = (stop: number) => Array.from({ length: 301 }, (_, k) => ratStop((k / 300) * stop, stop))
    given('停一下子的，和停得久的', (w) => { w.short = all(0.7); w.long = all(2.4) })
    then('停一下子的只低頭聞，沒有站起來', (w) => {
      expect(Math.max(...w.short.map((q: { sniff: number }) => q.sniff))).toBeGreaterThan(0.9)
      expect(Math.max(...w.short.map((q: { up: number }) => q.up))).toBe(0)
    })
    and('停得久的先聞，再整個站起來', (w) => {
      expect(w.long[45].sniff).toBeGreaterThan(0.9)
      expect(Math.max(...w.long.map((q: { up: number }) => q.up))).toBe(1)
      expect(2.4).toBeGreaterThan(RAT_UP_FROM)
    })
    and('開始停、要再跑的那一刻都是四隻腳在地上', (w) => { for (const l of [w.short, w.long]) for (const q of [l[0], l[300]]) expect(q).toEqual({ sniff: 0, up: 0 }) })
    and('動作連著，沒有一格跳過去的', (w) => { for (let k = 1; k <= 300; k++) expect(Math.abs(w.long[k].up - w.long[k - 1].up)).toBeLessThan(0.05) })
  })
  scenario('客人看到會扣評價，比廁所髒還嚴重', ({ given, then, and }) => {
    const visit = (gripes: Visit['gripes']): Visit => ({ id: 1, taste: 80, waited: 30, walkedOut: false, gripes })
    given('一位吃得很滿意的客人', (w) => { w.base = satisfaction(visit([])) })
    then('看到蟑螂或老鼠，滿意度少一大截', (w) => { expect(satisfaction(visit(['pest']))).toBe(w.base - GRIPE_COST.pest) })
    and('比廁所髒、沒衛生紙還嚴重', () => {
      expect(GRIPE_COST.pest).toBeGreaterThan(GRIPE_COST.toilet)
      expect(GRIPE_COST.pest).toBeGreaterThan(GRIPE_COST.tissue)
    })
  })
})
