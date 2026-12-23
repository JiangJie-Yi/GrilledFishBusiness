// The menu's pictures of its dishes (item 1861): every dish that can be on the menu has one, and every seasoning that suits it has its layer; a dish
// added to the menu, or a seasoning found to suit one, and the pictures not taken again (node scripts/dish-shots.mjs), fails here.
import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DISHES } from '@/data/menu'
import { RICE_SIDE } from '@/data/sides'
import { trialIdeas } from '@/game/kitchen/research'
import { DAB_AT, DAB_SHEET, DISH_ORDER, DISH_SHEET, LEMON_AT } from '@/ui/art/dishSheet'

const [DISH] = DISHES, file = (s: { file: string }) => `public/${s.file.split('?')[0]}`

describe('料理圖', () => {
  it('菜單上能有的每一道都有圖：烤物、廚房做的、飯、湯、清酒、套餐', () => {
    expect([...DISH.items, ...DISH.bases, RICE_SIDE].map((x) => x.id).filter((id) => !DISH_ORDER.includes(id))).toEqual([])
  })
  it('廚房會想到的每一種調味都有自己那一層', () => {
    const bare = trialIdeas(DISH).flatMap((i) => i.dabs.filter((k) => (k === 'lemon' ? LEMON_AT[i.id] : DAB_AT[i.id]?.[k]) === undefined).map((k) => `${i.id}|${k}`))
    expect([...new Set(bare)]).toEqual([])
  })
  it('每一張都在圖上：格子夠、檔案在，兩張合計不超過 500 KB', () => {
    expect(Math.max(DISH_ORDER.length - 1, ...Object.values(LEMON_AT))).toBeLessThan(DISH_SHEET.cols * DISH_SHEET.rows)
    const layers = Object.values(DAB_AT).flatMap((l) => Object.values(l))
    expect(new Set(layers).size).toBe(layers.length)
    expect(Math.max(...layers)).toBeLessThan(DAB_SHEET.cols * DAB_SHEET.rows)
    expect([DISH_SHEET, DAB_SHEET].every((s) => existsSync(file(s)))).toBe(true)
    expect(statSync(file(DISH_SHEET)).size + statSync(file(DAB_SHEET)).size).toBeLessThan(500 * 1024)
  })
})
