import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SAVE_PARTS, SAVE_TAG_MS, commitSave, keepsInSave, langAtStart, partOf, partsNow, savedAs, writesProgress, type Moment, type Shelf } from '@/game/system/savePoint'
import { SAVE_VERSION, keptForSave, savedFrom } from '@/game/system/resume'
import { depthOf, readDrinks, writeDrinks } from '@/game/stock/drinkStock'
import { DRINKS_KEY, DRINK_BACK, FRIDGE_STOCK, FRIDGE_UNITS } from '@/shops/grill/bar'

// (the game's own key and the day sheets', as app/saved and app/keys have them: the names an older version's save is under, never changed)
const GAME = 'jgs-game-1'
const DAYS = 'jgs-days-1'
/** the browser's storage, as a test's: `full` a key that can't be written (the storage full as it comes to it) */
const shelfOf = (full?: string): Shelf & { m: Map<string, string> } => {
  const m = new Map<string, string>()
  return {
    m,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => { if (k === full) throw new Error('QuotaExceededError'); m.set(k, v) },
    removeItem: (k) => { m.delete(k) },
  }
}
/** each fridge's places, the drink each is meant for (bar's DRINK_HOMES) */
const HOMES = FRIDGE_UNITS.map((u) => u.shelves.map((sh) => [...sh.ids] as string[]))
/** the game as the test holds it, its part kept at the save points as device's is (keptForSave, with why) */
const holdGame = (w: Record<string, unknown>) => keepsInSave(GAME, (why) => keptForSave({ ...(w.game as object), why }, w.now as number))
const holdDays = (w: Record<string, unknown>) => keepsInSave(DAYS, () => JSON.stringify(w.days))
/** the moments a page goes through: a save point only when it is one */
const live = (shelf: Shelf, moments: Moment[]) => { for (const m of moments) if (writesProgress(m)) commitSave(shelf, partsNow(m)) }
const firstDrink = () => Object.keys(DRINK_BACK.back)[0]

feature('打烊結算後自動存檔，存檔點以外不寫進度（第 1671 項）', () => {
  scenario('打烊結算後存一次，重新整理從結算後的狀態接著玩', ({ given, when, then, and }) => {
    given('第 5 天營業結束、打烊結算剛記好帳：營收、庫存、時鐘、日帳與飲料櫃', (w) => {
      w.shelf = shelfOf()
      w.now = 1_000_000
      w.game = { ledger: { revenue: 25_547, food: 9_100 }, stock: { saury: 4 }, clock: { day: 6, minute: 4 * 60 + 52 }, open: false, shopDay: 5 }
      w.days = [{ day: 5, revenue: 25_547 }]
      w.drink = firstDrink()
      DRINK_BACK.back[w.drink] = 30
      w.offs = [holdGame(w), holdDays(w)]
    })
    when('打烊結算的存檔點', (w) => { live(w.shelf, ['close']) })
    then('進度的每一個 key 都一起寫進去了', (w) => {
      for (const k of [GAME, DAYS, DRINKS_KEY]) expect(w.shelf.getItem(k), k).not.toBeNull()
    })
    and('重新整理讀回來的就是結算後的那一刻', (w) => {
      const back = savedFrom<{ ledger: { revenue: number }; clock: { day: number; minute: number }; shopDay: number; why: string }>(w.shelf.getItem(GAME))!
      expect(back.ledger.revenue).toBe(25_547)
      expect(back.clock).toEqual({ day: 6, minute: 4 * 60 + 52 })
      expect(back.shopDay).toBe(5)
      expect(savedAs(back)).toBe('close')
      expect(JSON.parse(w.shelf.getItem(DAYS))).toEqual([{ day: 5, revenue: 25_547 }])
      expect(readDrinks(w.shelf.getItem(DRINKS_KEY), HOMES)!.back[w.drink]).toBe(30)
    })
    and('左上的「自動存儲中」至少看得到 1.2 秒', () => { expect(SAVE_TAG_MS).toBeGreaterThanOrEqual(1200) })
    and('（收拾）', (w) => { for (const off of w.offs) off() })
  })

  scenario('營業中重新整理回到前一天打烊的狀態', ({ given, when, then, and }) => {
    given('第 5 天打烊結算後存好了', (w) => {
      w.shelf = shelfOf()
      w.now = 1_000_000
      w.game = { ledger: { revenue: 25_547 }, clock: { day: 6, minute: 4 * 60 + 52 }, open: false }
      w.days = [{ day: 5, revenue: 25_547 }]
      w.drink = firstDrink()
      DRINK_BACK.back[w.drink] = 30
      w.offs = [holdGame(w), holdDays(w)]
      live(w.shelf, ['close'])
      w.kept = new Map([GAME, DAYS, DRINKS_KEY].map((k) => [k, w.shelf.getItem(k)]))
    })
    when('第 6 天開店，賣了酒、記了帳，時鐘一直走、畫面切到背景、離開頁面', (w) => {
      w.game = { ledger: { revenue: 31_000 }, clock: { day: 6, minute: 21 * 60 + 35 }, open: true }
      DRINK_BACK.back[w.drink] = 26
      FRIDGE_STOCK.ver++
      w.now += 600_000
      live(w.shelf, ['tick', 'change', 'tick', 'hidden', 'leave'])
    })
    then('營業中一個字也沒寫：每個 key 都還是前一天打烊的', (w) => {
      for (const k of [GAME, DAYS, DRINKS_KEY]) expect(w.shelf.getItem(k), k).toBe(w.kept.get(k))
    })
    and('重新整理：錢、時鐘、飲料都回到前一天打烊後，不會一半新一半舊', (w) => {
      const back = savedFrom<{ ledger: { revenue: number }; clock: { day: number; minute: number }; open: boolean }>(w.shelf.getItem(GAME))!
      expect(back.ledger.revenue).toBe(25_547)
      expect(back.clock).toEqual({ day: 6, minute: 4 * 60 + 52 })
      expect(back.open).toBe(false)
      expect(readDrinks(w.shelf.getItem(DRINKS_KEY), HOMES)!.back[w.drink]).toBe(30)
    })
    and('（收拾）', (w) => { for (const off of w.offs) off() })
  })

  scenario('新的一局先存一次開頭：第一天打烊前重新整理，還是同一局（同樣的應徵者）', ({ given, when, then, and }) => {
    given('剛開的新局：應徵者、第 1 天 10:00、手上 NT$200,000', (w) => {
      w.shelf = shelfOf()
      w.now = 5_000
      w.game = { candidates: { grilledfish: [{ id: 'w-a' }, { id: 'w-b' }, { id: 'w-c' }] }, clock: { day: 1, minute: 600 }, ledger: { revenue: 0, setup: 100_000 } }
      w.days = []
      w.offs = [holdGame(w), holdDays(w)]
    })
    when('開頭的存檔點，之後雇了人、進了貨，還沒打烊就重新整理', (w) => {
      live(w.shelf, ['start'])
      w.game = { ...w.game, hired: { grilledfish: { 'w-a': { fatigue: 0 } } }, ledger: { revenue: 0, setup: 100_000, bought: 8_000 }, clock: { day: 1, minute: 900 } }
      live(w.shelf, ['tick', 'change', 'hidden'])
      w.back = savedFrom<{ candidates: unknown; clock: unknown; hired?: unknown }>(w.shelf.getItem(GAME))
    })
    then('讀回同一局的開頭：同樣的應徵者、第 1 天 10:00', (w) => {
      expect(w.back.candidates).toEqual({ grilledfish: [{ id: 'w-a' }, { id: 'w-b' }, { id: 'w-c' }] })
      expect(w.back.clock).toEqual({ day: 1, minute: 600 })
      expect(w.back.hired).toBeUndefined()
      expect(savedAs(w.back)).toBe('start')
    })
    and('（收拾）', (w) => { for (const off of w.offs) off() })
  })

  scenario('設定隨時存：營業中換了語言，重新整理後語言照新的，進度照前一天打烊的', ({ given, when, then, and }) => {
    given('前一天打烊存的那一局是中文', (w) => {
      w.shelf = shelfOf()
      w.shelf.setItem(GAME, keptForSave({ lang: 'zh', ledger: { revenue: 25_547 }, why: 'close' }, 1))
    })
    when('營業中切成日文（語言當下就存在自己的 key）', (w) => { w.shelf.setItem('jgs-lang-1', 'ja') })
    then('重新整理：日文', (w) => { expect(langAtStart(w.shelf.getItem('jgs-lang-1'), savedFrom(w.shelf.getItem(GAME)))).toBe('ja') })
    and('進度還是前一天打烊的', (w) => { expect(savedFrom<{ ledger: { revenue: number } }>(w.shelf.getItem(GAME))!.ledger.revenue).toBe(25_547) })
    and('沒存過語言的舊存檔照它自己的語言，什麼都沒有就是中文，看不懂的值不算', () => {
      expect(langAtStart(null, { lang: 'en' })).toBe('en')
      expect(langAtStart(null, null)).toBe('zh')
      expect(langAtStart('xx', { lang: 'ja' })).toBe('ja')
    })
    and('存檔點不碰任何設定：語言、畫質、音量、燈、新手引導、小提示都不在進度裡', () => {
      const keys = Object.keys(partsNow('close'))
      for (const k of ['jgs-lang-1', 'canteen-quality', 'jgs-sfx-muted-1', 'jgs-lights-1', 'jgs-guide-1', 'jgs-tips-1', 'jgs-edit-offsets-14']) expect(keys, k).not.toContain(k)
    })
  })

  scenario('舊的存檔（邊玩邊存的那一版寫的）第一次讀得進來', ({ given, when, then }) => {
    given('舊版營業中寫的進度：第 3 天 21:35、店開著、日文，飲料櫃照舊格式', (w) => {
      w.shelf = shelfOf()
      w.shelf.setItem(GAME, JSON.stringify({ v: SAVE_VERSION, at: 1_000, ledger: { revenue: 12_000 }, clock: { day: 3, minute: 21 * 60 + 35 }, open: true, auto: false, lang: 'ja' }))
      w.id = HOMES[0][0][0]
      const units: (string | null)[][][] = HOMES.map((rows) => rows.map((row) => row.map(() => null)))
      const counts = HOMES.map((rows) => rows.map((row) => row.map(() => 0)))
      units[0][0][0] = w.id
      counts[0][0][0] = 2
      w.shelf.setItem(DRINKS_KEY, JSON.stringify({ units, counts, back: { [w.id]: 7 } }))
    })
    when('這一版第一次打開', (w) => {
      w.back = savedFrom<{ ledger: { revenue: number }; clock: unknown; open: boolean }>(w.shelf.getItem(GAME))
      w.drinks = readDrinks(w.shelf.getItem(DRINKS_KEY), HOMES)
    })
    then('照樣接著玩：錢、時鐘、店開著（說一聲再開門）、語言、飲料櫃都在', (w) => {
      expect(w.back.ledger.revenue).toBe(12_000)
      expect(w.back.clock).toEqual({ day: 3, minute: 21 * 60 + 35 })
      expect(savedAs(w.back)).toBe('older')
      expect(langAtStart(null, w.back)).toBe('ja')
      expect(w.drinks.units[0][0][0]).toBe(w.id)
      expect(w.drinks.counts[0][0][0]).toBe(Math.min(2, depthOf(w.id)))
      expect(w.drinks.back[w.id]).toBe(7)
    })
  })

  scenario('飲料庫存的 key 與格式不變（固定規則 1），只是改在存檔點跟著一起寫', ({ then, and }) => {
    then('key 還是 jgs-drinks-1', () => { expect(DRINKS_KEY).toBe('jgs-drinks-1') })
    and('存檔點的進度裡有它，寫的是原本 writeDrinks 的文字，讀得回來', () => {
      const text = partsNow('close')[DRINKS_KEY]
      expect(text).toBe(writeDrinks({ units: FRIDGE_STOCK.units, counts: FRIDGE_STOCK.counts, back: DRINK_BACK.back }))
      const back = readDrinks(text, HOMES)!
      expect(back.units).toEqual(FRIDGE_STOCK.units)
      expect(back.back).toEqual(DRINK_BACK.back)
    })
    and('進度的部分只有一份飲料（沒有改名、沒有第二個 key）', () => {
      expect([...SAVE_PARTS.keys()].filter((k) => k.includes('drink'))).toEqual(['jgs-drinks-1'])
    })
  })

  scenario('存到一半寫不進去（瀏覽器空間滿了），整份退回上一份，不會一半新一半舊', ({ given, when, then }) => {
    given('前一天打烊的存檔在，這次日帳那個 key 會寫不進去', (w) => {
      w.shelf = shelfOf()
      w.shelf.setItem(GAME, 'game-day5')
      w.shelf.setItem(DRINKS_KEY, 'drinks-day5')
      w.full = shelfOf(DAYS)
      for (const [k, v] of w.shelf.m) w.full.m.set(k, v)
    })
    when('第 6 天打烊的存檔點', (w) => { w.ok = commitSave(w.full, { [GAME]: 'game-day6', [DRINKS_KEY]: 'drinks-day6', [DAYS]: 'days-day6' }) })
    then('沒存成，每個 key 都還是第 5 天的', (w) => {
      expect(w.ok).toBe(false)
      expect(w.full.getItem(GAME)).toBe('game-day5')
      expect(w.full.getItem(DRINKS_KEY)).toBe('drinks-day5')
      expect(w.full.getItem(DAYS)).toBeNull()
    })
  })

  scenario('3D 畫面中斷、接回來時，飲料與評價也接中斷那一刻的，不跟前一天打烊的混', ({ given, when, then, and }) => {
    given('前一天打烊存的飲料，與這個分頁中斷那一刻記下的飲料', (w) => {
      w.kept = 'drinks-at-close'
      w.tab = { [DRINKS_KEY]: 'drinks-at-the-moment' }
    })
    when('接回來讀飲料', (w) => { w.text = partOf(DRINKS_KEY, w.tab, w.kept) })
    then('是中斷那一刻的', (w) => { expect(w.text).toBe('drinks-at-the-moment') })
    and('分頁沒記到的（那時還沒載入的）才用前一天打烊存的', (w) => { expect(partOf('jgs-stone-candle-1', w.tab, 'candle-at-close')).toBe('candle-at-close') })
    and('一般重新整理（沒有中斷）就是打烊存的', (w) => { expect(partOf(DRINKS_KEY, null, w.kept)).toBe('drinks-at-close') })
  })
})
