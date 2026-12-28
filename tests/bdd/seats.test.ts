import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ALONG, BAR_GATES, COOK_NOTCH, GRILL_COUNTERS, GRILL_SEATS, LAY, PLACE, SEAT_PITCH, SEATS_PER, gateOf, lampLightsAlong, lampsAlong, platingOf, sauceSide, seatAlong, seatLabel, sharedAlong, toGrillScene, type Counter } from '@/shops/grill/bar'
import { DISH_ROW, SETTING, SETTING_H, SETTING_R, basketR, drinkSpots, gapBetween, placeThings, sakeSpots, soupSpot } from '@/game/service/placeSetting'
import { shareOf } from '@/game/service/closeUp'
import { BOX_SHEETS, keptBoxes } from '@/game/stock/tissues'

/** the round things at a place, in its own frame (along + the customer's left, lay + toward the cook) */
const roundsAt = (soySide: number) => {
  const { drink, cup } = drinkSpots(soySide), [{ sake, cup: sakeCup }] = sakeSpots(soySide)
  return {
    醬油碟: { at: [soySide * SETTING.sauce[0], SETTING.sauce[1]] as const, r: SETTING_R.soy }, 湯碗: { at: soupSpot(soySide), r: SETTING_R.soup },
    飲料: { at: drink, r: SETTING_R.drink }, 杯子: { at: cup, r: SETTING_R.cup }, 酒壺: { at: sake, r: SETTING_R.sake }, 酒杯: { at: sakeCup, r: SETTING_R.sakeCup },
    爐子的菜: { at: [-soySide * DISH_ROW.along, DISH_ROW.lay] as const, r: DISH_ROW.halfRound },
  }
}
type Placed = { c: Counter; x: number; side: number }
const placed = (): Placed[] => GRILL_COUNTERS.flatMap((c, i) => Array.from({ length: c.seats }, (_, n) => { const x = seatAlong(c, n); return { c, x, side: Math.sign(sauceSide(c, BAR_GATES[i], x)) } }))
/** a point of one place's frame in another's */
const into = (from: Placed, at: readonly [number, number], to: Placed): [number, number] => {
  const u = (v: THREE.Vector3) => v.clone().normalize()
  const w = from.c.at.clone().addScaledVector(u(from.c.along), from.x + at[0]).addScaledVector(u(from.c.lay), at[1]).sub(to.c.at)
  return [w.dot(u(to.c.along)) - to.x, w.dot(u(to.c.lay))]
}

// (item 1965, the owner's 「座位看有沒有辦法騰出10個位置，座位要平均(有必要可稍微調整模型寬)。」)
feature('吧台的座位：全店 10 個，兩座吧台各 5 個，每個座位有號碼，每兩位客人之間一盞吊燈', () => {
  scenario('全店 10 個座位，兩座吧台各 5 個，每一個座位隔得一樣寬', ({ given, then, and }) => {
    given('烤魚店的兩座吧台', (w) => { w.cs = GRILL_COUNTERS })
    then('全店 10 個座位', () => { expect(GRILL_SEATS.length).toBe(10) })
    and('長吧台 5 個、側吧台 5 個', (w) => { expect(w.cs.map((c: { seats: number }) => c.seats)).toEqual([5, 5]); expect(SEATS_PER).toEqual([5, 5]) })
    and('相鄰兩個座位的間距全店都一樣（以前長吧台 0.98、側吧台 0.83）', (w) => {
      for (const c of w.cs as Counter[]) for (let n = 1; n < c.seats; n++) expect(seatAlong(c, n) - seatAlong(c, n - 1)).toBeCloseTo(SEAT_PITCH, 6)
    })
    and('繞過轉角的那兩個位子，擺餐具的地方也隔得差不多一樣遠', (w) => {
      const [c0, c1] = w.cs as Counter[], all = placed()
      const d = Math.hypot(...into(all[c0.seats + c1.seats - 1], [0, 0], all[0]))
      expect(Math.abs(d - SEAT_PITCH)).toBeLessThan(0.05)
    })
  })

  scenario('每座吧台的座位平均排滿整座吧台（店主要的：轉角那頭不留空、1 號不要太靠玄關）', ({ given, then, and }) => {
    given('兩座吧台與它們的閘門', (w) => { w.cs = GRILL_COUNTERS })
    then('每個座位的東西都在桌面上（側吧台靠轉角的那個，用到兩座吧台共用的轉角）', (w) => {
      for (const c of w.cs as Counter[]) for (let n = 0; n < c.seats; n++) {
        expect(seatAlong(c, n) - 0.3).toBeGreaterThan(-(c.length + 0.3) / 2)
        expect(seatAlong(c, n) + 0.3).toBeLessThan((c.length + 0.3) / 2 + (c.joins ?? 0))
      }
    })
    and('閘門旁的座位離閘門至少 0.4（長吧台的 1 號不擠在玄關旁）', (w) => {
      ;(w.cs as Counter[]).forEach((c, i) => {
        const g = gateOf(c, BAR_GATES[i])
        const near = BAR_GATES[i].end > 0 ? seatAlong(c, c.seats - 1) : seatAlong(c, 0)
        expect(Math.abs(g.hinge - near)).toBeGreaterThanOrEqual(0.4 - 1e-9)
      })
    })
  })

  scenario('坐滿十位也不擠：旁邊那位的碗盤杯子碰不到我的', ({ given, then, and }) => {
    given('十個座位，每位都點了湯、飲料、酒和一道爐子上的菜', (w) => { w.all = placed() })
    then('任何兩個座位的碗、碟、罐、杯、菜都不相碰', (w) => {
      const all = w.all as Placed[]
      all.forEach((a, i) => all.forEach((b, j) => {
        if (i === j) return
        for (const [name, t] of Object.entries(roundsAt(a.side))) {
          const shape = { at: into(a, t.at, b), r: t.r }
          for (const [other, o] of Object.entries(roundsAt(b.side))) expect(gapBetween(shape, o), `${i} 的${name}、${j} 的${other}`).toBeGreaterThan(0.005)
          for (const o of placeThings(b.side)) expect(gapBetween(shape, o.shape), `${i} 的${name}、${j} 的 ${o.name}`).toBeGreaterThan(0.005)
        }
      }))
    })
    and('兩位中間的小垃圾桶不碰到兩邊的碗碟、罐子、杯子，也不碰到後面的隔板', (w) => {
      const all = w.all as Placed[]
      let first = 0
      for (const c of GRILL_COUNTERS) {
        sharedAlong(c).forEach((x, j) => {
          expect(PLACE.basket[1] + basketR(0.1)).toBeLessThan(0.25)
          for (const p of [all[first + j], all[first + j + 1]]) for (const [name, t] of Object.entries(roundsAt(p.side))) {
            const h = name === '湯碗' ? SETTING_H.soup : name === '醬油碟' ? SETTING_H.soy : name === '爐子的菜' ? SETTING_H.dish : 0.1
            const d = Math.hypot(x + PLACE.basket[0] - p.x - t.at[0], PLACE.basket[1] - t.at[1]) - t.r - basketR(h)
            expect(d, `第 ${first + j} 個垃圾桶、${name}`).toBeGreaterThan(0.002)
          }
        })
        first += c.seats
      }
    })
    and('兩個人之間留得下外場的身體（人寬 0.44）', () => { expect(SEAT_PITCH - 0.44).toBeGreaterThan(0.25) })
  })

  scenario('醬料和小垃圾桶每兩位中間一組，每個位子伸手都一樣近', ({ then, and }) => {
    then('每座吧台五個位子、四個空檔，一個空檔一組', () => {
      for (const c of GRILL_COUNTERS) {
        expect(sharedAlong(c)).toHaveLength(c.seats - 1)
        sharedAlong(c).forEach((x, j) => expect(x).toBeCloseTo((seatAlong(c, j) + seatAlong(c, j + 1)) / 2, 6))
      }
    })
    and('每個位子用的那一組都在自己旁邊半個座位遠', () => {
      for (const c of GRILL_COUNTERS) for (let n = 0; n < c.seats; n++) expect(Math.abs(sharedAlong(c)[shareOf(c.seats, n)] - seatAlong(c, n))).toBeCloseTo(SEAT_PITCH / 2, 6)
    })
  })

  scenario('以前的存檔（八個座位）讀進來：每個座位抽屜裡的衛生紙還在', ({ given, then, and }) => {
    given('八個座位各剩幾張', (w) => { w.kept = [10, 20, 30, 40, 50, 60, 70, 80] })
    then('兩頭的座位照舊，每座吧台多出來的中間那個是滿的一盒', (w) => { expect(keptBoxes(w.kept, SEATS_PER)).toEqual([10, 20, BOX_SHEETS, 30, 40, 50, 60, BOX_SHEETS, 70, 80]) })
    and('存檔裡只有前面幾個座位的，其他都當滿的', () => { expect(keptBoxes([10, 20, 30], SEATS_PER)).toEqual([10, 20, BOX_SHEETS, 30, ...Array(6).fill(BOX_SHEETS)]) })
    and('十個座位的存檔原樣讀回來', () => { const k = Array.from({ length: 10 }, (_, i) => i * 7); expect(keptBoxes(k, SEATS_PER)).toEqual(k) })
  })

  scenario('鞋櫃一個座位一格：第九、第十位的鞋子不會放進別人那一格', ({ given, then }) => {
    given('鞋櫃的模型（一格一扇門）', (w) => {
      const b = readFileSync('public/models/shoeCab.glb'), nodes = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).nodes as { name?: string }[]
      w.doors = nodes.flatMap((n) => { const m = /^ShoeDoor[LR](\d+)$/.exec(n.name ?? ''); return m ? [+m[1]] : [] }).sort((a: number, b: number) => a - b)
    })
    then('每個座位各有一格，格號就是座位的順序', (w) => { expect(w.doors).toEqual(GRILL_SEATS.map((_, i) => i)) })
  })

  scenario('吊燈掛在每兩位客人中間（店主要的）', ({ given, then, and }) => {
    given('每座吧台的吊燈', (w) => { w.lamps = GRILL_COUNTERS.map((c) => lampsAlong(c)) })
    then('每座吧台的吊燈比座位少一盞', (w) => {
      GRILL_COUNTERS.forEach((c, i) => expect(w.lamps[i].length).toBe(c.seats - 1))
    })
    and('每一盞都在相鄰兩個座位的正中間', (w) => {
      GRILL_COUNTERS.forEach((c, i) => (w.lamps[i] as number[]).forEach((z, n) => expect(z).toBeCloseTo((seatAlong(c, n) + seatAlong(c, n + 1)) / 2, 6)))
    })
    and('真的發光的點還是每座吧台三個（燈多一顆，整間店每個畫素都要多算一次），左右對稱、照得一樣勻', (w) => {
      GRILL_COUNTERS.forEach((c, i) => {
        const at = lampLightsAlong(c).flatMap((d, k) => (d === null ? [] : [(w.lamps[i] as number[])[k] + d])).sort((a, b) => a - b)
        expect(at).toHaveLength(3)
        expect(at[1] - at[0]).toBeCloseTo(at[2] - at[1], 6)
        expect(at[1]).toBeCloseTo((seatAlong(c, 0) + seatAlong(c, c.seats - 1)) / 2, 6)
      })
    })
  })

  scenario('沒有吧台上的出餐口：主廚在灶台桌上、自己身旁裝盤，外場走進廚房到他旁邊端', ({ given, then, and }) => {
    given('主廚的裝盤處', (w) => { w.p = platingOf(); w.scene = (v: THREE.Vector3) => toGrillScene(v) })
    then('裝好的盤子放在灶台桌面上（桌面高度），在主廚的缺口旁邊、桌子的範圍內', (w) => {
      const at = w.scene(w.p.at)
      expect(at.y).toBeCloseTo(0, 6)
      const along = at.dot(ALONG), lay = at.dot(LAY)
      expect(along).toBeGreaterThan(COOK_NOTCH.along[1])
      expect(along - COOK_NOTCH.along[1]).toBeLessThan(2)
      expect(lay).toBeLessThan(2.1)
      expect(lay).toBeGreaterThan(COOK_NOTCH.lay[0])
    })
    and('外場取餐站的地方在廚房地上、桌子前緣外面，就在盤子前面', (w) => {
      const out = w.scene(w.p.out), at = w.scene(w.p.at)
      expect(out.dot(LAY)).toBeGreaterThan(2.1)
      // (a step: item 1831 put them 2.5 cm further out, clear of the longer plates)
      expect(Math.hypot(out.x - at.x, out.z - at.z)).toBeLessThan(1.05)
    })
    and('不在任何一座吧台上', (w) => {
      for (const c of GRILL_COUNTERS) {
        const d = w.p.at.clone().sub(c.at)
        const inside = Math.abs(d.dot(c.along.clone().normalize())) < c.length / 2 && Math.abs(d.dot(c.lay.clone().normalize())) < 0.4
        expect(inside).toBe(false)
      }
    })
  })

  scenario('號碼從門口往裡排，每個座位一個、不重複', ({ given, then, and }) => {
    given('全店的座位', (w) => { w.labels = GRILL_SEATS.map((_, k) => seatLabel(k)) })
    then('號碼是 1 到座位數，每個只出現一次', (w) => {
      expect([...w.labels].sort((a: number, b: number) => a - b)).toEqual(Array.from({ length: GRILL_SEATS.length }, (_, k) => k + 1))
    })
    and('1 號是長吧台最靠門口的那個（離轉角最遠）', () => {
      const c0 = GRILL_COUNTERS[0]
      expect(seatLabel(c0.seats - 1)).toBe(1)
    })
    and('長吧台排完，接著是側吧台最靠轉角的那個', () => {
      const [c0, c1] = GRILL_COUNTERS
      expect(seatLabel(c0.seats + c1.seats - 1)).toBe(c0.seats + 1)
    })
  })
})
