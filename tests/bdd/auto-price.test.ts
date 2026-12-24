import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import type { Entry } from '@/data/recipes'
import { PRICE_MOST, PRICE_STEP, priceLevel, priceTurn, repriced } from '@/game/money/autoPrice'

const night = (day: number, guests: number, profit: number) => ({ day, guests, profit })
const dish = (key: string, price: number, more: Partial<Entry> = {}): Entry => ({ key, shop: 'grilledfish', name: key, ja: key, price, parts: [], ...more })

// (item 1858, the owner's 「精打細算一些，必要時調整價格」)
feature('自動經營的菜價：必要時才調，一次一點點', () => {
  scenario('座位坐滿還是虧錢，隔天調高一點；一天天調，最多高一成五', ({ given, when, then, and }) => {
    const w = { nights: [] as ReturnType<typeof night>[], at: 1, seen: [] as number[] }
    given('連三晚三十五位客人上下，每晚都虧', () => { w.nights = [night(1, 34, -9000), night(2, 36, -8000), night(3, 38, -7000)] })
    when('連看十天，每天都還是滿座又虧', () => { for (let d = 0; d < 10; d++) { const t = priceTurn(w.nights, w.at); w.seen.push(t.to - w.at); w.at = t.to } })
    then('每天最多調半成', () => { for (const x of w.seen) expect(x).toBeLessThanOrEqual(PRICE_STEP + 1e-9) })
    and('停在行情的一成五以上不再漲', () => { expect(w.at).toBe(PRICE_MOST) })
  })
  scenario('不需要的時候不漲：客人少的虧損不怪價錢，賺錢了就慢慢降回行情', ({ when, then, and }) => {
    const w = { quiet: priceTurn([], 1), dear: priceTurn([], 1), well: priceTurn([], 1), fair: priceTurn([], 1), none: priceTurn([], 1) }
    when('分別看冷清的晚上、漲價後變冷清、漲價後賺錢、照行情就賺錢、還沒有帳', () => {
      w.quiet = priceTurn([night(1, 9, -6000)], 1); w.dear = priceTurn([night(1, 9, -6000)], 1.1)
      w.well = priceTurn([night(1, 40, 5000)], 1.1); w.fair = priceTurn([night(1, 40, 5000)], 1); w.none = priceTurn([], 1.1)
    })
    then('冷清又照行情賣，不動', () => { expect(w.quiet).toEqual({ to: 1, why: null }) })
    and('漲過價變冷清，降回一點；賺錢了也降回一點', () => { expect(w.dear).toEqual({ to: 1.05, why: 'quiet' }); expect(w.well).toEqual({ to: 1.05, why: 'well' }) })
    and('照行情就賺錢、或還沒開過店，不動', () => { expect(w.fair.why).toBe(null); expect(w.none.why).toBe(null) })
  })
  scenario('老闆自己定的價錢不動，其他的照行情的比例走，降回來就是原價', ({ given, when, then, and }) => {
    const fairOf = (e: Entry) => ({ 鯖魚: 200, 雞腿: 120, 特價鰻魚: 500, 自己改的: 100 })[e.key] ?? 0
    const w = { menu: [] as Entry[], up: repriced([], fairOf, 1, 1), back: repriced([], fairOf, 1, 1) }
    given('兩道照行情，一道上架時就定得比行情低，一道後來自己改過', () => { w.menu = [dish('鯖魚', 200), dish('雞腿', 120), dish('特價鰻魚', 380), dish('自己改的', 100, { own: true })] })
    when('調高半成，過幾天再調回行情', () => { w.up = repriced(w.menu, fairOf, 1.05, 4); w.back = repriced(w.up.menu, fairOf, 1, 7) })
    then('只有照行情的兩道變貴，另外兩道一樣', () => {
      expect(w.up.moved).toBe(2); expect(w.up.kept).toBe(2)
      expect(w.up.menu[0].price).toBeGreaterThan(200); expect(w.up.menu[1].price).toBeGreaterThan(120)
      expect(w.up.menu[2].price).toBe(380); expect(w.up.menu[3].price).toBe(100)
    })
    and('記得調到哪、哪天調的，重新載入同一天不會再調一次', () => { expect(priceLevel(w.up.menu)).toEqual({ at: 1.05, day: 4 }) })
    and('調回來跟原本一模一樣', () => { expect(w.back.menu).toEqual(w.menu); expect(priceLevel(w.back.menu).at).toBe(1) })
  })
})
