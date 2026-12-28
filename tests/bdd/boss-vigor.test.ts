// (item 2032, the owner's 「料理自己吃(提升最大精神值)」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SPECIAL_IDS } from '@/data/specialFish'
import { bossTire, bossWorn } from '@/game/staff/bossStamina'
import { readVigor, spiritMost, spiritOf, tiredBy, VIGOR_AGAIN, VIGOR_FIRST, VIGOR_MOST, vigorAfter } from '@/game/staff/bossVigor'

/** how many hours at a busy fire till he's worn out, having had so much good fish */
function lasts(v: number) {
  let f = 0, hours = 0
  while (!bossWorn(f) && hours < 48) { f = Math.min(100, f + tiredBy(bossTire(f, 0.25, true, false) - f, v)); hours += 0.25 }
  return hours
}

feature('老闆自己吃：最大精神值提高，真的比較晚累（第 2032 項）', () => {
  scenario('第一次吃到的魚種加得多，之後少一點，總共有上限', ({ given, when, then, and }) => {
    given('還沒吃過', (w) => { w.v = 0; expect(spiritMost(w.v)).toBe(100) })
    when('第一次吃櫻鯛', (w) => { w.v = vigorAfter(w.v, true) })
    then(`上限加 ${VIGOR_FIRST}：最多 103`, (w) => { expect(spiritMost(w.v)).toBe(100 + VIGOR_FIRST) })
    when('又吃一次櫻鯛', (w) => { w.v = vigorAfter(w.v, false) })
    then(`再加 ${VIGOR_AGAIN}`, (w) => { expect(spiritMost(w.v)).toBe(100 + VIGOR_FIRST + VIGOR_AGAIN) })
    and('八種各吃一次加 24；吃再多也只到 130', (w) => {
      expect(SPECIAL_IDS.reduce((v) => vigorAfter(v, true), 0)).toBe(24)
      for (let i = 0; i < 80; i++) w.v = vigorAfter(w.v, i % 3 === 0)
      expect(w.v).toBe(VIGOR_MOST); expect(spiritMost(w.v)).toBe(130)
    })
  })

  scenario('精神照上限顯示：滿的時候是 103／103', ({ then, and }) => {
    then('不累就是滿的', () => { expect(spiritOf(0, 3)).toBe(103); expect(spiritOf(0, 0)).toBe(100) })
    and('越累越少，累到底是 0', () => { expect(spiritOf(50, 20)).toBe(60); expect(spiritOf(100, 20)).toBe(0) })
  })

  scenario('真的比較晚累', ({ given, then, and }) => {
    given('一整晚站在火邊', (w) => { w.plain = lasts(0); w.fed = lasts(24) })
    then('吃過八種的，撐得比較久', (w) => { expect(w.fed).toBeGreaterThan(w.plain * 1.15) })
    and('休息照原本的，不會因此更慢恢復', () => { expect(tiredBy(-6, 30)).toBe(-6); expect(tiredBy(0, 30)).toBe(0) })
  })

  scenario('存檔記得', ({ then, and }) => {
    then('存什麼讀什麼', () => { expect(readVigor(JSON.parse(JSON.stringify(17)))).toBe(17) })
    and('舊存檔沒有這一筆就是 0；奇怪的值收進範圍', () => { for (const x of [undefined, null, 'x', NaN]) expect(readVigor(x)).toBe(0); expect(readVigor(999)).toBe(VIGOR_MOST); expect(readVigor(-4)).toBe(0) })
  })
})
