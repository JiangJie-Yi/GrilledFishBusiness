import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PET_BEAT, PET_BUSY_SEATS, PET_DOOR_CLEAR, PET_LANE_MIN, PET_NEAR, PET_ORDER, PET_STAND, PET_STROKES, petBeat, petCrouch, petLen, petSide, petWanted, strokeHand,
  strokeOf } from '@/game/world/catPet'

// (item 1680, the owner's, 2026-12-19: 「如果老闆出門有看到貓，記得摸一下貓。」)
const OUT = { out: true, petted: false, catOk: true, dist: 1.5, open: false, seats: 0, held: false, feeding: false }

feature('老闆出門看到貓，順路摸一下', () => {
  scenario('出門點燈時，附近有貓就過去摸', ({ given, then }) => {
    given('他在門外，貓在 1.5 公尺外的土路上', () => {})
    then('他會過去', () => { expect(petWanted(OUT)).toBe(true) })
  })
  scenario('一趟只摸一次，太遠的不特地繞過去', ({ then, and }) => {
    then('這趟已經摸過了，就不再過去', () => { expect(petWanted({ ...OUT, petted: true })).toBe(false) })
    and(`離他超過 ${PET_NEAR} 公尺的不過去`, () => {
      expect(petWanted({ ...OUT, dist: PET_NEAR + 0.01 })).toBe(false)
      expect(petWanted({ ...OUT, dist: PET_NEAR })).toBe(true)
    })
    and('還在店裡（沒出門）不過去', () => { expect(petWanted({ ...OUT, out: false })).toBe(false) })
  })
  scenario('營業忙的時候不停下來', ({ then, and }) => {
    then(`營業中坐了 ${PET_BUSY_SEATS} 位以上的客人，不摸`, () => {
      expect(petWanted({ ...OUT, open: true, seats: PET_BUSY_SEATS })).toBe(false)
      expect(petWanted({ ...OUT, open: true, seats: PET_BUSY_SEATS - 1 })).toBe(true)
    })
    and('廚房在等他回去（爐火替他留著），不摸', () => { expect(petWanted({ ...OUT, open: true, held: true })).toBe(false) })
    and('打烊時客人怎樣都不影響', () => { expect(petWanted({ ...OUT, open: false, seats: 9 })).toBe(true) })
  })
  scenario('牠正在被餵、或不能摸（下雨、在垃圾桶上、跑開）時不過去', ({ then }) => {
    then('都不過去', () => {
      expect(petWanted({ ...OUT, feeding: true })).toBe(false)
      expect(petWanted({ ...OUT, catOk: false })).toBe(false)
    })
  })

  scenario('他從門口的通道走上土路，蹲在貓靠通道的那一側，不從牠旁邊走過去，營業中不蹲在門口的路上', ({ given, then, and }) => {
    given('門口的路在 -0.9 到 -0.3，通道在 -0.6，店面直的那段在 -3 到 3', (w) => { w.door = [-0.9, -0.3] as const; w.ends = [-3, 3] as const })
    then('貓在 1.0：蹲在牠的 -x 那一側（通道那邊），在 0.6', (w) => {
      expect(petSide(1.0, -0.6, w.door, w.ends)).toBe(-1)
      expect(1.0 - PET_STAND).toBeCloseTo(0.6, 9)
    })
    and('貓在通道另一邊的 -2.0：蹲在 +x 那一側', (w) => { expect(petSide(-2.0, -0.6, w.door, w.ends)).toBe(1) })
    and(`貓離通道不到 ${PET_LANE_MIN}（他一走上土路就會撞到牠），不摸`, (w) => { expect(petSide(-0.2, -0.6, w.door, w.ends, true)).toBeNull() })
    and(`貓在 0.2：蹲的地方離門口的路不到 ${PET_DOOR_CLEAR}，營業中不摸，打烊時沒人進出就摸`, (w) => {
      expect(petSide(0.2, -0.6, w.door, w.ends)).toBeNull()
      expect(petSide(0.2, -0.6, w.door, w.ends, true)).toBe(-1)
    })
    and('門口另一邊也一樣：貓在 -1.3，蹲的地方 -0.9 在門口的路上，營業中不摸', (w) => { expect(petSide(-1.3, -0.6, w.door, w.ends)).toBeNull() })
  })

  scenario('蹲下、伸手、摸三下、收手、看一下、起身，有預備和收尾', ({ then, and }) => {
    then(`依序 ${PET_ORDER.join('、')}，共 ${petLen().toFixed(2)} 秒`, () => {
      expect(PET_ORDER[0]).toBe('look')
      expect(PET_ORDER[PET_ORDER.length - 1]).toBe('rise')
      expect(petLen()).toBeGreaterThan(4)
      expect(petLen()).toBeLessThan(7)
    })
    and('先停一下看牠（還站著），再蹲；蹲著摸；摸完再起身', () => {
      expect(petCrouch(PET_BEAT.look * 0.5)).toBe(0)
      expect(petCrouch(PET_BEAT.look + PET_BEAT.kneel * 0.5)).toBeCloseTo(0.5, 9)
      expect(petCrouch(PET_BEAT.look + PET_BEAT.kneel + PET_BEAT.reach + 1)).toBe(1)
      expect(petCrouch(petLen() + 1)).toBe(0)
    })
    and(`摸 ${PET_STROKES} 下，每下從頭順著背摸到肩胛，再抬手回到頭`, () => {
      const at = PET_BEAT.look + PET_BEAT.kneel + PET_BEAT.reach, each = PET_BEAT.stroke / PET_STROKES
      const seen = new Set<number>()
      for (let t = at; t < at + PET_BEAT.stroke; t += 0.05) seen.add(strokeOf(t))
      expect([...seen].sort()).toEqual([0, 1, 2])
      expect(strokeOf(at - 0.01)).toBe(-1)
      expect(strokeHand(0)).toEqual({ along: 0, lift: 0 })
      expect(strokeHand(0.6).along).toBeCloseTo(1, 9)
      expect(strokeHand(0.8).lift).toBeCloseTo(1, 9)
      expect(strokeHand(1).along).toBeCloseTo(0, 9)
      expect(petBeat(at + each * 1.5).beat).toBe('stroke')
    })
  })
})
