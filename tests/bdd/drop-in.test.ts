import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DROP_LAST, DROP_ON_TO, dropHours, dropInsAt, dropInsOf, type Dropper } from '@/game/staff/dropIn'

const crew = (n: number, on = 0): Dropper[] => Array.from({ length: n }, (_, k) => ({ id: `w${k}`, bond: 50, on: k < on }))
const DAYS = Array.from({ length: 60 }, (_, k) => k + 1)

feature('沒住店裡的員工，白天和放假時也會上二樓待著（第 1993 項）', () => {
  scenario('沒有人住二樓，上面一樣有人在', ({ given, when, then, and }) => {
    const w = { most: [] as number[], names: new Set<string>() }
    given('請了八個人，四個今晚當班，沒有人住二樓', () => {})
    when('看六十天的下午兩點', () => { for (const d of DAYS) { const up = dropInsAt(d, 14 * 60, crew(8, 4), 0); w.most.push(up.length); up.forEach((id) => w.names.add(id)) } })
    then('每天都有兩、三個人，聊得起來、打得成電動', () => { expect(Math.min(...w.most)).toBeGreaterThanOrEqual(2); expect(Math.max(...w.most)).toBe(3) })
    and('不是天天同一批', () => { expect(w.names.size).toBeGreaterThanOrEqual(4) })
  })
  scenario('住滿了就不再擠', ({ given, then, and }) => {
    given('二樓最多三個人', () => {})
    then('住了三位：沒有別人上來', () => { for (const d of DAYS) expect(dropInsOf(d, crew(8, 4), 3)).toEqual([]) })
    and('住了一位：再來一、兩位', () => { for (const d of DAYS) { const n = dropInsOf(d, crew(8, 4), 1).length; expect(n === 1 || n === 2).toBe(true) } })
  })
  scenario('放假的先來；當班的要趕得上開店', ({ given, then, and, but }) => {
    given('八個人，兩個放假', () => {})
    then('放假的那兩位一定在裡面', () => { for (const d of DAYS) expect(dropInsOf(d, crew(8, 6), 0).filter((o) => !o.on).length).toBe(2) })
    and('當班的三點十分前離開，準備時間不會有人還在樓上', () => { for (const d of DAYS) { expect(dropHours('w0', d, true).to).toBe(DROP_ON_TO); expect(dropInsAt(d, 15 * 60 + 40, crew(3, 3), 0)).toEqual([]) } })
    but('放假的趕末班車回家，不過夜', () => { for (const d of DAYS) { const h = dropHours('w1', d, false); expect(h.to).toBeLessThanOrEqual(DROP_LAST); expect(h.to - h.from).toBeGreaterThanOrEqual(6 * 60) } })
  })
  scenario('跟老闆處得不好的人，不會用自己的時間上來', ({ given, then }) => {
    given('好感 20 的員工', () => {})
    then('不會來', () => { for (const d of DAYS) expect(dropInsOf(d, [{ id: 'a', bond: 20, on: false }], 0)).toEqual([]) })
  })
})
