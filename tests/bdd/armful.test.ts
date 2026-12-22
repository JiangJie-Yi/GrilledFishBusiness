import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { allDown, armful, EDGE_GAP, HELD_NEST, laidBy, OVER_BY, OVER_FROM, overTable, roundEdge, type Edge, type HeldSize } from '@/game/kitchen/armful'

/** the raw foods as they lie along his hands (the scene's units: a mackerel, an ayu, a salmon fillet, a skewer, a rice ball) */
const FOOD: Record<string, HeldSize> = {
  鯖魚: { out: 0.3, right: 0.75, up: 0.17 }, 香魚: { out: 0.17, right: 0.72, up: 0.24 / 2 }, 鮭魚: { out: 0.24, right: 0.38, up: 0.14 },
  雞肉串: { out: 0.16, right: 0.75, up: 0.13 }, 飯糰: { out: 0.14, right: 0.24, up: 0.22 },
}
type Box = { out: [number, number]; right: [number, number]; up: [number, number] }
const boxes = (ids: string[]) => {
  const a = armful(ids.map((id) => FOOD[id]))
  return { a, list: a.at.map((p, i): Box => { const s = FOOD[ids[i]]; return { out: [p.out - s.out / 2, p.out + s.out / 2], right: [p.right - s.right / 2, p.right + s.right / 2], up: [p.up, p.up + s.up] } }) }
}
const into = (a: [number, number], b: [number, number]) => Math.min(a[1], b[1]) - Math.max(a[0], b[0])

feature('二廚把食材拿到砧板（第 1831 項）', () => {
  scenario('一次拿兩三樣，抱在兩手上各有各的位置，不互相穿過', ({ given, when, then, and }) => {
    given('任何一樣、兩樣、三樣的組合', (w) => {
      const ids = Object.keys(FOOD)
      w.sets = [...ids.map((a) => [a]), ...ids.flatMap((a) => ids.map((b) => [a, b])), ...ids.flatMap((a) => ids.flatMap((b) => ids.map((c) => [a, b, c])))]
    })
    when('排在手上', (w) => { w.held = (w.sets as string[][]).map((s) => ({ s, ...boxes(s) })) })
    then('下面的並排不相碰；疊在上面的只陷進兩樣中間的凹處一點點', (w) => {
      for (const { s, list } of w.held as { s: string[]; list: Box[] }[]) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const deep = Math.min(into(list[i].out, list[j].out), into(list[i].up, list[j].up))
        expect(deep, s.join('、')).toBeLessThanOrEqual(HELD_NEST * 0.25 + 1e-9)
      }
    })
    and('整堆的大小包得住每一樣，中間就是手的中間', (w) => {
      for (const { a, list } of w.held as { a: ReturnType<typeof armful>; list: Box[] }[]) for (const b of list) {
        expect(b.up[1]).toBeLessThanOrEqual(a.up + 1e-9)
        expect(Math.max(-b.right[0], b.right[1])).toBeLessThanOrEqual(a.right / 2 + 1e-9)
      }
    })
  })

  scenario('飯糰是站著的，三個排成一列，不疊', ({ given, then }) => {
    given('三個飯糰', (w) => { w.h = boxes(['飯糰', '飯糰', '飯糰']) })
    then('底都在同一個高度', (w) => { expect((w.h as ReturnType<typeof boxes>).a.at.map((p) => p.up)).toEqual([0, 0, 0]) })
  })

  scenario('走到料理台前，手上的食材在碰到台緣以前就抬到檯面上', ({ given, then, and }) => {
    given('手上食材最前面的一邊離台緣多遠', () => {})
    then('還遠的時候照平常抱在腰前', () => { expect(overTable(OVER_FROM)).toBe(0) })
    and('到台緣前就已經高過檯面，伸進台面上方也一直在上面', () => { for (const lead of [OVER_BY, 0.02, 0, -0.3, -1]) expect(overTable(lead)).toBe(1) })
    and('一路是往上抬，不會先高後低', () => {
      let last = 0
      for (let lead = 0.7; lead > -0.1; lead -= 0.01) { const k = overTable(lead); expect(k).toBeGreaterThanOrEqual(last - 1e-9); last = k }
    })
  })

  scenario('從料理台下的冰箱拿出來，繞過台緣，不穿過檯面', ({ given, when, then }) => {
    given('檯面的前緣，和一條比它厚的魚', (w) => { w.edge = { at: 2.1, top: 0, under: -0.1 } satisfies Edge; w.deep = 0.3; w.up = 0.17 })
    when('從檯面下往上抬到檯面上，每個高度都盡量靠近桌子', (w) => {
      const e = w.edge as Edge
      w.way = Array.from({ length: 91 }, (_, i) => -0.6 + i * 0.01).map((low) => ({ low, at: roundEdge(e, w.deep as number, low, low + (w.up as number)) }))
    })
    then('沒有一個高度碰到檯面，至少留一條縫', (w) => {
      const e = w.edge as Edge
      for (const { low, at } of w.way as { low: number; at: number }[]) {
        const level = Math.max(low - e.top, e.under - (low + (w.up as number))), before = at - (w.deep as number) / 2 - e.at
        expect(Math.max(level, before), `高度 ${low.toFixed(2)}`).toBeGreaterThanOrEqual(EDGE_GAP - 1e-9)
      }
    })
  })

  scenario('一樣一樣放到砧板上，從手上慢慢放下去', ({ given, then, and }) => {
    given('手上三樣', () => {})
    then('先放第一樣，再放第二樣、第三樣，每樣都從手上開始、放到底', () => {
      for (const n of [0, 1, 2]) { expect(laidBy(0, n)).toBe(0); expect(laidBy(allDown(3), n)).toBe(1) }
      expect(laidBy(0.2, 0)).toBeGreaterThan(laidBy(0.2, 1))
    })
    and('半秒多一點就都放好，不耽誤他備料', () => { expect(allDown(3)).toBeLessThan(0.6) })
  })
})
