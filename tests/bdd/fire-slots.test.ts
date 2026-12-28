import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AVOID, AVOID_BY, BOARD_AIR, BOARD_LEAN, BOARD_SLOTS, FAN_AZ, RING_AZ, RING_SLOTS, boardColumn, boardRoom, freeRingSlot, gapDeg, type OnBoard } from '@/game/kitchen/fireSlots'
import { nextTrip } from '@/game/kitchen/chefFlow'
import { NET_AT } from '@/game/kitchen/coalPile'
import { ringFootR } from '@/shops/grill/roasting/hearth'

feature('灶台的固定位置：火邊、砧板（尖峰時段不再疊成一堆）', () => {
  scenario('火邊最多八串，每串一個固定的位置', ({ then, and }) => {
    then('八個位置', () => { expect(RING_AZ.length).toBe(RING_SLOTS); expect(RING_SLOTS).toBe(8) })
    and('不擋在火爐邊的團扇前面（店主要的，第 104 項）', () => {
      for (const a of RING_AZ) expect(gapDeg(a, FAN_AZ)).toBeGreaterThanOrEqual(AVOID_BY - 1e-6)
    })
    and('都避開鏡頭看火的方向與以前放盤子的地方', () => {
      for (const a of RING_AZ) for (const v of AVOID) expect(gapDeg(a, v)).toBeGreaterThanOrEqual(AVOID_BY - 1e-6)
    })
    // (item 2025: told in metres, not degrees: the net has a corner of its own now, and they stand closer round a wider ring)
    and('彼此至少隔 30 公分，串與串不會撞在一起', () => {
      const at = RING_AZ.map((a) => { const t = (a * Math.PI) / 180, x = Math.cos(t), z = Math.sin(t), r = ringFootR(x, z); return [x * r, z * r] })
      for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) expect(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])).toBeGreaterThanOrEqual(0.3)
    })
    and('都站在客人那一側和左邊，烤網那個角落空著（第 2025 項）', () => {
      const net = (Math.atan2(NET_AT.z, NET_AT.x) * 180) / Math.PI
      for (const a of RING_AZ) expect(gapDeg(a, net)).toBeGreaterThan(50)
    })
  })

  scenario('火邊滿了就不再上火', ({ given, then, and }) => {
    given('八個位置都有串', (w) => { w.taken = new Set(Array.from({ length: RING_SLOTS }, (_, k) => k)) })
    then('沒有空位', (w) => { expect(freeRingSlot(w.taken)).toBeNull() })
    and('拿掉一串就空出那一個', (w) => { w.taken.delete(5); expect(freeRingSlot(w.taken)).toBe(5) })
  })

  scenario('砧板上最多十份生料，滿了二廚就在砧板旁等，不再去拿料（第 115 項）', ({ given, when, then, and }) => {
    given('冷凍櫃裡等著拿的有三份', (w) => { w.q = [{ key: 'a', id: 'Mackerel', at: 1 }, { key: 'b', id: 'Aji', at: 2 }, { key: 'c', id: 'Iwashi', at: 3 }] })
    when('砧板上已經放滿', (w) => { w.trip = nextTrip(w.q, boardRoom(BOARD_SLOTS)) })
    then('他不走', (w) => { expect(w.trip).toBeNull() })
    and('砧板上有八份時，只拿得回兩份', (w) => { expect(nextTrip(w.q, boardRoom(BOARD_SLOTS - 2))!.keys).toEqual(['a', 'b']) })
    and('路上已經有一份要放上去時，再少一份', (w) => { expect(nextTrip(w.q, boardRoom(BOARD_SLOTS - 2, 1))!.keys).toEqual(['a']) })
  })

  scenario('砧板上的生料一列排開：放得下就平放，放不下就一片一片靠著後面那片，不穿過去（第 1831 項）', ({ given, then, and }) => {
    const DEEP = 0.893, FISH: OnBoard = { w: 0.29, t: 0.15 }, STICK: OnBoard = { w: 0.15, t: 0.13 }, GREENS: OnBoard = { w: 0.3, t: 0.08 }
    /** what of each lies over the board, from its back to its front, at `lean` */
    const spans = (col: OnBoard[]) => { const { lean, at } = boardColumn(col, DEEP), s = Math.sin(lean), c = Math.cos(lean); return col.map(({ w, t }, i) => [at[i] - (w * c + t * s) / 2, at[i] + (w * c + t * s) / 2]) }
    given('一條魚寬 29 公分、一串雞肉 15 公分、一排蘆筍 30 公分；砧板深 89 公分', () => {})
    then('兩條魚、五串雞肉平放', () => { expect(boardColumn([FISH, FISH], DEEP).lean).toBe(0); expect(boardColumn(Array(5).fill(STICK), DEEP).lean).toBe(0) })
    and('平放的彼此隔開', () => { const s = spans([FISH, STICK, FISH]); for (let i = 1; i < s.length; i++) expect(s[i][0] - s[i - 1][1]).toBeGreaterThanOrEqual(BOARD_AIR - 1e-9) })
    and('五條魚靠著放，斜得剛剛好放得下，都在砧板上', () => {
      const { lean } = boardColumn(Array(5).fill(FISH), DEEP), s = spans(Array(5).fill(FISH))
      expect(lean).toBeGreaterThan(0); expect(lean).toBeLessThanOrEqual(BOARD_LEAN)
      expect(s[0][0]).toBeGreaterThanOrEqual(-DEEP / 2 - 1e-6); expect(s[4][1]).toBeLessThanOrEqual(DEEP / 2 + 1e-6)
    })
    and('靠著的兩片，後面那片的正面跟前面那片的背面不穿過去', () => {
      // (two slabs leaning alike: how far apart they are square to their faces, against the thickness of the one behind)
      for (const col of [Array(5).fill(FISH), [FISH, GREENS, FISH, STICK, FISH], Array(5).fill(GREENS)] as OnBoard[][]) {
        const { lean, at } = boardColumn(col, DEEP)
        if (!lean) continue
        const s = Math.sin(lean), c = Math.cos(lean), foot = col.map(({ w, t }, i) => at[i] + (w * c + t * s) / 2 - t * s)
        for (let i = 1; i < col.length; i++) expect(Math.max((foot[i] - foot[i - 1]) * s - col[i - 1].t, foot[i] - col[i].w * c - foot[i - 1] - col[i - 1].t * s), `${i}`).toBeGreaterThan(-0.02)
      }
    })
    // (item 2024: it lay in the rice cakes' row along the board's back, 48 cm deep in a row of 18: out over the back of it, the fish before it half on it)
    and('剖半的龍蝦（寬 48 公分）排在魚的這一列：跟一條魚、一串雞肉一起還是平放，彼此隔開', () => {
      const LOBSTER: OnBoard = { w: 0.476, t: 0.13 }, s = spans([LOBSTER, FISH]), more = boardColumn([LOBSTER, FISH, STICK, FISH], DEEP)
      expect(boardColumn([LOBSTER, FISH], DEEP).lean).toBe(0)
      expect(s[1][0] - s[0][1]).toBeGreaterThanOrEqual(BOARD_AIR - 1e-9)
      expect(more.lean).toBeGreaterThan(0); expect(more.lean).toBeLessThan(BOARD_LEAN)
    })
    and('越少東西斜得越少', () => { expect(boardColumn(Array(4).fill(FISH), DEEP).lean).toBeLessThan(boardColumn(Array(5).fill(FISH), DEEP).lean) })
    and('空的一列沒事', () => { expect(boardColumn([], DEEP)).toEqual({ lean: 0, at: [] }) })
  })
})
