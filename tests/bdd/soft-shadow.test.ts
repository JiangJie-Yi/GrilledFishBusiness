import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GROUND_FADE, SHADE_FADE, groundShow, inFromEdge, shadeShow } from '@/game/world/groundEdge'
import { STAIR, stairDepth } from '@/game/staff/stairWay'
import type { Rect } from '@/game/world/groundLayout'

// (item 1627: the earth round the shop as it's laid, in the floor's frame (ground-edge.test's, item 1585), its corners rounded 0.4)
const SQ: Rect = [-4.889, -6.101, 2.597, 5.016]
const ROUND = 0.4
/** not at the stair, no ground laid: whole for those */
const NO_STAIR = -Infinity, NO_GROUND = Infinity
// (the widest shadow that goes through the staff door, the owner's (Boss's), in the door's units: 0.24 of his own, 0.4032 in the world, the
// door 2 to the world (tests/e2e/_blob1627.mjs outside git); the cooks' 0.14)
const BOSS_SHADE_R = 0.2016
/** halfway down the stair behind the staff door (the door's units, behind its pane): where the owner's shot caught one coming down */
const MID_STAIR = STAIR.entry + (STAIR.steps * STAIR.run) / 2
/** a step off the earth's back edge, in the floor's frame */
const OFF_EARTH: readonly [number, number] = [SQ[0] - 1, 0]

feature('人物腳下的圓形影子只畫在有人、有地面的地方（第 1627 項，店主：「場景有不明陰影」）', () => {
  scenario('平常照原本畫：整個畫出來，主人自己走到泥土地邊變小的（第 1585 項）照舊', ({ then, and }) => {
    then('沒淡出、不在樓梯、站在泥土地上：整個畫出來', () => {
      expect(shadeShow(1, 1, NO_STAIR, 3)).toBe(1)
      expect(shadeShow(1, 1, -2, 0.5)).toBe(1)
    })
    and('主人自己的大小多少就是多少', () => {
      for (const own of [0, 0.25, 0.6, 1]) expect(shadeShow(own, 1, NO_STAIR, 3)).toBeCloseTo(own, 9)
    })
    and('量不到的（沒在樓梯、地面還沒鋪好）不限制', () => {
      expect(shadeShow(1, 1, NO_STAIR, NO_GROUND)).toBe(1)
      expect(shadeShow(0.7, 1, NO_STAIR, NO_GROUND)).toBeCloseTo(0.7, 9)
    })
  })

  scenario('主人從門口淡入淡出：影子跟著一樣小，淡完就不畫', ({ then, and }) => {
    then('看得到多少，影子就多大', () => {
      for (const f of [1, 0.8, 0.5, 0.2]) expect(shadeShow(1, f, NO_STAIR, 3)).toBeCloseTo(f, 9)
    })
    and('整個淡掉（看不到人）就沒有影子', () => {
      expect(shadeShow(1, 0, NO_STAIR, 3)).toBe(0)
    })
    and('主人自己變小又在淡出：取比較小的那個', () => {
      expect(shadeShow(0.3, 0.6, NO_STAIR, 3)).toBeCloseTo(0.3, 9)
      expect(shadeShow(0.9, 0.4, NO_STAIR, 3)).toBeCloseTo(0.4, 9)
    })
  })

  scenario('走上員工門後的樓梯：人在牆後（只畫在門框裡）就沒有影子，走到門那一面以前就收完', ({ given, when, then, and }) => {
    // (as crewWalk and the owner have it: how far behind the door's pane their feet are, the door's units; the stair behind it as deep as the
    // entry, eleven treads and the landing)
    let seen: { back: number; k: number }[] = []
    given('一位住二樓的廚師從房間裡離門 1 走到門那一面，再上樓梯走到樓梯間最裡面', () => { seen = [] })
    when('每走 0.01 量一次影子有多大', () => {
      for (let back = -1; back <= stairDepth(); back += 0.01) seen.push({ back, k: shadeShow(1, 1, back, 3) })
    })
    then('門那一面以後（牆後的空地上，人只畫在門框裡）每一點都是 0', () => {
      for (const s of seen) if (s.back >= 0) expect(s.k).toBe(0)
      expect(stairDepth()).toBeCloseTo(STAIR.entry + STAIR.steps * STAIR.run + STAIR.landing, 9)
    })
    and('離門那一面一個影子的寬度以上，整個畫出來（房間裡照舊）', () => {
      for (const s of seen) if (s.back <= -SHADE_FADE.stair) expect(s.k).toBe(1)
    })
    and('中間照距離變小，越靠門越小，不會突然不見', () => {
      let was = 2
      for (const s of seen) {
        if (s.back <= -SHADE_FADE.stair || s.back >= 0) continue
        expect(s.k).toBeCloseTo(-s.back / SHADE_FADE.stair, 6)
        expect(s.k).toBeLessThanOrEqual(was)
        was = s.k
      }
    })
    and('變小的影子的邊一直在門前，不會越過門那一面落到牆後（影子半徑不比收的距離大）', () => {
      const R = BOSS_SHADE_R
      expect(R).toBeLessThanOrEqual(SHADE_FADE.stair)
      for (const s of seen) if (s.back < 0) expect(R * s.k).toBeLessThanOrEqual(-s.back + 1e-9)
    })
  })

  scenario('出了泥土地就沒有影子', ({ then, and }) => {
    then('泥土地的邊上與邊外都是 0', () => {
      for (const d of [0, -0.001, -0.5, -3]) expect(shadeShow(1, 1, NO_STAIR, d)).toBe(0)
    })
    and('離邊一個手掌寬（客人走路以外的人貼著邊走的距離）以上整個畫出來', () => {
      expect(SHADE_FADE.edge).toBe(GROUND_FADE.edge)
      for (const d of [SHADE_FADE.edge, 0.12, 1, 5]) expect(shadeShow(1, 1, NO_STAIR, d)).toBe(1)
    })
    and('中間照距離變小', () => {
      expect(shadeShow(1, 1, NO_STAIR, SHADE_FADE.edge / 2)).toBeCloseTo(0.5, 9)
      expect(shadeShow(1, 1, NO_STAIR, SHADE_FADE.edge / 2)).toBeCloseTo(groundShow(SHADE_FADE.edge / 2, SHADE_FADE.edge), 9)
    })
    and('泥土地外一步的地方不畫，不管在不在樓梯', () => {
      const [x, z] = OFF_EARTH
      expect(inFromEdge(SQ, ROUND, x, z)).toBeLessThan(0)
      expect(shadeShow(1, 1, NO_STAIR, inFromEdge(SQ, ROUND, x, z))).toBe(0)
    })
  })

  scenario('店主截圖那一團：住二樓的廚師下樓梯走到一半，人只畫在門框裡，影子不畫在牆後', ({ given, then, and }) => {
    given('他的腳在員工門那一面後面，樓梯的一半', () => {
      expect(MID_STAIR).toBeGreaterThan(0)
      expect(MID_STAIR).toBeLessThan(stairDepth())
    })
    then('影子不畫：就算他整個看得到、底下量不到地面（樓梯在泥土地外）', () => {
      expect(shadeShow(1, 1, MID_STAIR, NO_GROUND)).toBe(0)
      expect(shadeShow(1, 1, MID_STAIR, 3)).toBe(0)
    })
    and('走回門前一個影子寬以上，影子整個回來', () => {
      expect(shadeShow(1, 1, -SHADE_FADE.stair, 3)).toBe(1)
    })
  })

  scenario('量不到的數字（NaN）不畫', ({ then }) => {
    then('任何一項是 NaN 就是 0', () => {
      expect(shadeShow(Number.NaN, 1, NO_STAIR, 3)).toBe(0)
      expect(shadeShow(1, Number.NaN, NO_STAIR, 3)).toBe(0)
      expect(shadeShow(1, 1, Number.NaN, 3)).toBe(0)
      expect(shadeShow(1, 1, NO_STAIR, Number.NaN)).toBe(0)
    })
  })
})
