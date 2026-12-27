// (item 1999) pressed to open with nothing in to sell, and what's said of the food ordered for it: on the road, nearly there, or stood by the front door already
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CHEF_TALK } from '@/data/chefTalk'
import { deliverySays } from '@/data/deliveryText'
import { packed, type Order } from '@/game/stock/deliveries'
import { setDown, signFor } from '@/game/stock/doorStack'
import { lotsOf } from '@/game/stock/vanRun'
import { foodWait, foodWhere, ON_ORDER } from '@/shops/grill/stock/onOrder'
import { minutesNow } from '@/ui/kit/clockStore'

const LANGS = ['zh', 'ja', 'en'] as const
const road = (due: number) => ({ next: 2, list: [{ id: 1, van: 'food', boxes: packed({ Salmon: 40 }), paid: 1, at: due - 8, due } as Order] })

feature('食材還沒進倉庫就按開店：說它在哪裡（第 1999 項）', () => {
  scenario('在路上、快到了、已經在門口，各說各的', ({ given, when, then, and }) => {
    given('訂了食材，8 分鐘後到', (w) => { w.due = minutesNow() + 8; ON_ORDER.orders = road(w.due) })
    then('說幾點到', (w) => { expect(foodWhere()).toEqual({ due: w.due }); expect(foodWait('zh')).toContain('送到') })
    when('時間到了，車還沒把貨放下', (w) => { ON_ORDER.orders = road(minutesNow() - 1); w.o = ON_ORDER.orders })
    then('說快到了，不說已經在門口', () => { expect(foodWhere()).toBe('soon'); for (const l of LANGS) expect(foodWait(l)).toBe(deliverySays(l).waitSoon) })
    when('送貨員把貨放在門口、簽收了', (w) => { ON_ORDER.orders = signFor(setDown(w.o, 1, lotsOf(w.o.list[0].boxes)[0], 0), 1, 'owner') })
    then('說貨在門口，不再說還在路上、幾點到', () => {
      expect(foodWhere()).toBe('door')
      expect(foodWait('zh')).toBe('貨在門口，搬進倉庫就能開店')
      for (const l of LANGS) expect(foodWait(l)).not.toMatch(/\d:\d\d|路上|配送中|on its way/)
    })
    and('主廚也只在真的卸好以後才說在門口', () => {
      for (const l of LANGS) { const T = CHEF_TALK[l]; expect(new Set([T.menuWaits('door'), T.menuWaits('soon'), T.menuWaits({ when: '15:00' })]).size).toBe(3) }
      expect(CHEF_TALK.zh.menuWaits('door')).toContain('門口')
      expect(CHEF_TALK.zh.menuWaits('soon')).not.toContain('門口')
    })
    when('都搬進倉庫了', () => { ON_ORDER.orders = { next: 2, list: [] } })
    then('沒有訂的貨，就不說貨的事', () => { expect(foodWait('zh')).toBeNull() })
  })

  scenario('英文日誌說得出幾箱', ({ then }) => {
    then('一箱是 box，多箱是 boxes', () => {
      expect(deliverySays('en').signed('food', 3, 'owner')).toContain('3 boxes to the front door')
      expect(deliverySays('en').signed('goods', 1, 'driver')).toContain('1 box by the front door')
    })
  })
})
