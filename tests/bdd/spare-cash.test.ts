// 備用金的數量與開關抽屜的流程（第 1639 項，店主 12-13：「左邊櫃子有鈔票20萬，右邊有零錢5萬左右，數量再設定一下，左右邊都有鎖，開店時掌櫃會拿鑰匙來開右邊的，
// 下班後會鎖回去，以便收銀櫃零錢不夠時用，如收銀時大鈔不夠用才會再打開左邊，但會馬上鎖回去」「然後下班後老闆會把錢都收走不會留…都會把錢拿到2樓保險箱」）
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { coinsDrawerOpen, drawerSum, payWithSpare, SPARE_COINS, SPARE_NOTES, spareStart, spareTotal, type Spare } from '@/game/money/spareCash'
import { doKeyStep, LOCKS_START, newKeyRun, nextKeyStep, runKeys, type DrawerWant, type KeyStep, type StandLocks } from '@/game/money/spareDrawer'
import { DENOMS, drawerTotal, openingFloat, type DrawerCash } from '@/game/money/till'

const none = (): DrawerCash => Object.fromEntries(DENOMS.map((k) => [k, 0])) as DrawerCash
const named = (b: KeyStep) => (b.do === 'carry' ? `carry ${b.drawer}→${b.to}` : b.drawer === null ? b.do : `${b.do} ${b.drawer}`)
/** the steps one after another toward `want`, the coins' drawer kept ready (`ready`), till there's none left */
const stepsTo = (s: StandLocks, want: DrawerWant, ready: DrawerWant) => {
  const done: string[] = []
  for (let guard = 0; guard < 20; guard++) {
    const step = nextKeyStep(s, want, false, ready)
    if (!step) break
    done.push(named(step))
    s = doKeyStep(s, step)
  }
  return { s, done }
}

feature('備用金的數量', () => {
  scenario('每天開店前，左邊抽屜是 20 萬的鈔票，右邊抽屜是 5 萬的零錢', ({ given, then, and }) => {
    let s: Spare = spareStart()
    given('新的一天', () => { s = spareStart() })
    then('左邊只有鈔票，共 200,000', () => {
      expect(drawerSum(s, 0)).toBe(200000)
      expect(DENOMS.filter((k) => k < 1000).every((k) => s.notes[k] === 0)).toBe(true)
    })
    and('右邊只有硬幣，共 50,000', () => {
      expect(drawerSum(s, 1)).toBe(50000)
      expect(DENOMS.filter((k) => k >= 1000).every((k) => s.coins[k] === 0)).toBe(true)
    })
    and('每天開始都一樣（定額備用金，不是接著前一天的）', () => {
      expect(spareStart()).toEqual({ notes: { ...SPARE_NOTES }, coins: { ...SPARE_COINS } })
    })
  })
})

feature('收銀時零錢或大鈔不夠，去備用金抽屜換', () => {
  scenario('收銀機的零錢快用完時，拿一張鈔票去右邊抽屜換硬幣，總數不變', ({ given, when, then, and }) => {
    let drawer = none(), spare = spareStart(), out: ReturnType<typeof payWithSpare> | null = null
    given('收銀機裡只剩一張千圓和一張五千圓，沒有硬幣', () => { drawer = { ...none(), 1000: 1, 5000: 1 } })
    when('客人付 1,000 圓買 NT$680 的單', () => { out = payWithSpare(drawer, spare, 680, 1000) })
    then('去了右邊抽屜（零錢），沒開左邊', () => {
      expect(out!.trips.length).toBeGreaterThan(0)
      expect(out!.trips.every((k) => k === 1)).toBe(true)
    })
    and('找得出 320 的零錢：收銀機多了 680', () => { expect(drawerTotal(out!.drawer)).toBe(drawerTotal(drawer) + 680) })
    and('兩個抽屜加起來的錢不變，右邊少了硬幣、多了鈔票', () => {
      expect(spareTotal(out!.spare)).toBe(spareTotal(spare))
      expect(out!.spare.coins[1000] + out!.spare.coins[5000]).toBeGreaterThan(0)
      expect(drawerSum(out!.spare, 0)).toBe(200000)
    })
  })
  scenario('找零要千圓鈔、收銀機沒有，才開左邊抽屜換大鈔', ({ given, when, then, and }) => {
    let drawer = none(), out: ReturnType<typeof payWithSpare> | null = null
    const spare = spareStart()
    given('收銀機裡有硬幣、沒有千圓鈔', () => { drawer = { ...openingFloat(), 1000: 0 } })
    when('客人拿一萬圓付 NT$2,000 的單（要找 8,000）', () => { out = payWithSpare(drawer, spare, 2000, 10000) })
    then('開了左邊抽屜（鈔票），把一萬換成五千和千圓', () => {
      expect(out!.trips[0]).toBe(0)
      expect(out!.spare.notes[10000]).toBe(SPARE_NOTES[10000] + 1)
    })
    and('找得出 8,000：收銀機多了 2,000', () => { expect(drawerTotal(out!.drawer)).toBe(drawerTotal(drawer) + 2000) })
    and('兩個抽屜加起來的錢不變', () => { expect(spareTotal(out!.spare)).toBe(spareTotal(spare)) })
  })
  scenario('收銀機零錢夠，就不去備用金抽屜', ({ when, then }) => {
    let out: ReturnType<typeof payWithSpare> | null = null
    when('客人付 1,000 圓買 NT$680，收銀機是早上的找零', () => { out = payWithSpare(openingFloat(), spareStart(), 680, 1000) })
    then('一趟都沒去', () => { expect(out!.trips).toEqual([]) })
  })
  scenario('右邊抽屜的硬幣也用光了，客人只好剛好付，兩個抽屜不動', ({ given, when, then, and }) => {
    let spare = spareStart(), out: ReturnType<typeof payWithSpare> | null = null
    given('右邊抽屜一枚硬幣都沒有', () => { spare = { notes: spare.notes, coins: none() } })
    when('收銀機沒有硬幣，客人付 1,000 圓買 NT$680', () => { out = payWithSpare({ ...none(), 1000: 2 }, spare, 680, 1000) })
    then('沒去換', () => { expect(out!.trips).toEqual([]) })
    and('收銀機只多了帳單的錢、抽屜一樣', () => {
      expect(drawerTotal(out!.drawer)).toBe(2000 + 680)
      expect(out!.spare).toBe(spare)
    })
  })
})

feature('抽屜的鎖：右邊營業中開著，左邊用完馬上鎖回去', () => {
  scenario('開店時收銀員拿鑰匙開右邊的鎖，抽屜關著、鑰匙留在鎖上', ({ when, then }) => {
    let r = stepsTo(LOCKS_START, null, null)
    when('收銀員坐下準備開店（右邊要開著）', () => { r = stepsTo(LOCKS_START, null, 1) })
    then('鑰匙從鑰匙圈拿去右邊、轉開，抽屜沒拉出來', () => {
      expect(r.done).toEqual(['fetch 1', 'unlock 1'])
      expect(r.s.key).toBe(1)
      expect(r.s.drawers[1]).toEqual({ out: false, locked: false })
      expect(r.s.drawers[0].locked).toBe(true)
    })
  })
  scenario('要大鈔時開左邊，換完馬上鎖回去，鑰匙回到右邊再打開', ({ given, when, then, and }) => {
    let s: StandLocks = LOCKS_START, open: string[] = [], back: string[] = []
    given('右邊開著、鑰匙在右邊', () => { s = stepsTo(LOCKS_START, null, 1).s })
    when('收銀員要開左邊', () => { const r = stepsTo(s, 0, 1); s = r.s; open = r.done })
    then('先把右邊鎖上，鑰匙拿去左邊、開鎖、拉出來', () => { expect(open).toEqual(['lock 1', 'carry 1→0', 'unlock 0', 'pull 0']) })
    and('換完：推回去、馬上鎖、鑰匙回右邊再打開', () => {
      const r = stepsTo(s, null, 1)
      back = r.done
      expect(back).toEqual(['push 0', 'lock 0', 'carry 0→1', 'unlock 1'])
      expect(r.s.drawers[0].locked).toBe(true)
      expect(r.s.drawers[1].locked).toBe(false)
    })
  })
  scenario('下班後右邊鎖回去，鑰匙掛回鑰匙圈', ({ given, when, then }) => {
    let s: StandLocks = LOCKS_START, done: string[] = []
    given('營業中右邊開著', () => { s = stepsTo(LOCKS_START, null, 1).s })
    when('收銀員下班（不用開著了）', () => { const r = stepsTo(s, null, null); s = r.s; done = r.done })
    then('鎖上、掛回去，兩邊都鎖著', () => {
      expect(done).toEqual(['lock 1', 'hang 1'])
      expect(s).toEqual(LOCKS_START)
    })
  })
  scenario('只有收銀員坐在位子上、從準備開店到收店才開著右邊', ({ then }) => {
    then('準備開店、營業中、收店中坐著：開著', () => {
      expect(coinsDrawerOpen(true, { prepping: true, open: false, closing: false })).toBe(true)
      expect(coinsDrawerOpen(true, { prepping: false, open: true, closing: false })).toBe(true)
      expect(coinsDrawerOpen(true, { prepping: false, open: false, closing: true })).toBe(true)
    })
    then('不在位子上，或店關了：鎖著', () => {
      expect(coinsDrawerOpen(false, { prepping: false, open: true, closing: false })).toBe(false)
      expect(coinsDrawerOpen(true, { prepping: false, open: false, closing: false })).toBe(false)
    })
  })
  scenario('一步一步跑起來也一樣：右邊開著時，玩家拿走鑰匙圈，右邊會先鎖上', ({ given, when, then }) => {
    const r = newKeyRun()
    given('右邊開著', () => {
      r.ready = 1
      for (let f = 0; f < 120; f++) runKeys(r, 1 / 60, () => true)
      expect(r.now.drawers[1].locked).toBe(false)
    })
    when('玩家按住鑰匙圈', () => {
      r.hand = true; r.want = null; r.ready = null
      for (let f = 0; f < 120; f++) runKeys(r, 1 / 60, () => true)
    })
    then('右邊鎖上了，鑰匙在玩家手上', () => {
      expect(r.now.drawers[1].locked).toBe(true)
      expect(r.now.key).toBe('hand')
    })
  })
})



