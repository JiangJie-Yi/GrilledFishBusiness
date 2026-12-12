// The till tablet's order screen answers each touch with the thing drawn under it (till/posArt's posHit, item 1543: the touches and the drawing
// read the same measures): a dish's card adds one of it in every category, a line of the order or its stepper's - takes one off and its + adds
// one, the categories, the payment's segments, the pay button, the home bar; nothing between the cards, past the last one or on the row
// saying how many lines are above the ones shown
import { describe, expect, it } from 'vitest'
import { CARD, H, ITEMS, LIST, METHOD, METHODS, PANEL, PAY, posHit, shown, STEP, TAB, TABS, W } from '@/shops/grill/till/posArt'

const order = (...lines: [string, number][]) => new Map(lines)
const cardMiddle = (i: number) => [CARD.x + (i % 4) * (CARD.w + CARD.gx) + CARD.w / 2, CARD.y + Math.floor(i / 4) * (CARD.h + CARD.gy) + CARD.h / 2] as const
/** a line's row: its name, its stepper's - and + */
const right = PANEL.x + PANEL.w - 16
const rowAt = (row: number) => {
  const y = LIST.y + row * LIST.h, sy = y + STEP.dy + STEP.h / 2
  return { body: [PANEL.x + 90, y + 20] as const, less: [right - STEP.w + 14, sy] as const, more: [right - 14, sy] as const }
}

describe("the till tablet's touches", () => {
  it('adds the dish whose card is touched, in every category', () => {
    for (let tab = 0; tab < TABS.length; tab++) {
      const dishes = shown(tab)
      expect(dishes.length).toBeGreaterThan(0)
      dishes.forEach((it, i) => expect(posHit(...cardMiddle(i), { tab, order: order() })).toEqual({ to: 'add', name: it.name }))
    }
    expect(shown(0)).toEqual(ITEMS)
  })
  it('touches nothing between the cards or where there is no card', () => {
    const v = { tab: 0, order: order() }
    expect(posHit(CARD.x + CARD.w + CARD.gx / 2, cardMiddle(0)[1], v)).toBeNull()
    expect(posHit(cardMiddle(0)[0], CARD.y + CARD.h + CARD.gy / 2, v)).toBeNull()
    // (焼き物 has six: the third row is empty)
    expect(posHit(...cardMiddle(9), { tab: 1, order: order() })).toBeNull()
  })
  it('chooses the category and the payment, and pays', () => {
    const v = { tab: 0, order: order(['鮎の塩焼き', 1]) }
    TABS.forEach((_, i) => expect(posHit(TAB.x + (TAB.w / TABS.length) * (i + 0.5), TAB.y + TAB.h / 2, v)).toEqual({ to: 'tab', tab: i }))
    METHODS.forEach((_, i) => expect(posHit(METHOD.x + (METHOD.w / METHODS.length) * (i + 0.5), METHOD.y + METHOD.h / 2, v)).toEqual({ to: 'method', method: i }))
    expect(posHit(PAY.x + PAY.w / 2, PAY.y + PAY.h / 2, v)).toEqual({ to: 'pay' })
    expect(posHit(W / 2, H - 8, v)).toEqual({ to: 'home' })
  })
  it("takes one off by a line or its stepper's -, and adds one by its +", () => {
    const names = ['鮎の塩焼き', '生ビール', '枝豆'], v = { tab: 0, order: order(['鮎の塩焼き', 2], ['生ビール', 3], ['枝豆', 1]) }
    names.forEach((name, row) => {
      const r = rowAt(row)
      expect(posHit(...r.body, v)).toEqual({ to: 'less', name })
      expect(posHit(...r.less, v)).toEqual({ to: 'less', name })
      expect(posHit(...r.more, v)).toEqual({ to: 'add', name })
    })
    expect(posHit(...rowAt(3).body, v)).toBeNull()
  })
  it('shows the last lines under a row saying how many are above, and touches them where they are drawn', () => {
    const names = ITEMS.slice(0, 7).map((it) => it.name)
    const v = { tab: 0, order: order(...names.map((n) => [n, 1] as [string, number])) }
    expect(posHit(...rowAt(0).body, v)).toBeNull()
    for (let row = 1; row < LIST.rows; row++) expect(posHit(...rowAt(row).more, v)).toEqual({ to: 'add', name: names[names.length - LIST.rows + row] })
  })
})
