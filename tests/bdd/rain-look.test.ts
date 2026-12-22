import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  PANE, RIM_DRIPS, STREAKS, canopyOver, catHurry, catStay, cloudOver, landSize, leafFar, leafPace, paneMany, panePace, rainBright, rainLoud, rainTick, raisesDust, rimDrips, skyUnder, sunGreyed, stepDrops, stepHop, stepRing,
  streakLit, streakLong, streakPace, streakShare, streakWide, sunThrough,
} from '@/game/world/rainLook'
import { RUNOFF, dripGap, roofFlow, runoff } from '@/game/world/roofRain'
import { DAMP_BY_PUDDLES, ringsFor } from '@/game/world/puddles'

// (item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」)
const KS = [0.1, 0.3, 0.5, 0.7, 1]
const rises = (f: (k: number) => number) => KS.every((k, i) => !i || f(k) > f(KS[i - 1]))

feature('下雨的每一樣細節都跟著雨量（0～100%）變（第 1821 項）', () => {
  scenario('門口落下的雨絲：雨越大越多、越長、越粗、越快、越清楚', ({ then, and }) => {
    then('五樣都一路往上', () => { for (const f of [streakShare, streakLong, streakWide, streakPace, streakLit]) expect(rises(f)).toBe(true) })
    and('沒下雨就一條都沒有，100% 是滿的', () => { expect(streakShare(0)).toBe(0); expect(streakShare(1)).toBe(1) })
    and('豪雨看得出是豪雨：比改以前多兩倍以上；10% 的毛毛雨也看得到：至少一百條，長度不到豪雨的一半、速度不到六成', () => {
      expect(STREAKS / 360).toBeGreaterThan(2)
      expect(STREAKS * streakShare(0.1)).toBeGreaterThan(100)
      expect(streakLong(0.1) / streakLong(1)).toBeLessThan(0.5)
      expect(streakPace(0.1) / streakPace(1)).toBeLessThan(0.6)
    })
    and('落到地上濺起的水花，雨越大越大', () => expect(rises(landSize)).toBe(true))
  })
  scenario('窗外的雨：雨越大越密、落得越快', ({ then, and }) => {
    then('密度和速度一路往上', () => { expect(rises(paneMany)).toBe(true); expect(rises(panePace)).toBe(true) })
    and('10% 的時候每一條仍看得到（亮度至少是豪雨的一半），只是稀疏', () => {
      expect(PANE.lit[0]).toBeGreaterThanOrEqual(0.5)
      expect(paneMany(0.1) / paneMany(1)).toBeLessThan(0.35)
    })
  })
  // (it poured at dusk with the evening sun's shaft slanting in at the round window, its patch on the floor, and the sun itself low in the sky out there)
  scenario('雨雲遮住太陽和月亮：雨越大，從圓窗斜進來的光越淡，天上的太陽、月亮、星星也越看不到', ({ then, and }) => {
    then('沒下雨時光全部進來、天空照舊；豪雨時一點都沒有、整片是雲', () => {
      expect([sunThrough(0), cloudOver(0), skyUnder(0)]).toEqual([1, 0, 1])
      expect([sunThrough(1), cloudOver(1)]).toEqual([0, 1])
    })
    and('中間跟著雨量一路變', () => { expect(rises((k) => -sunThrough(k))).toBe(true); expect(rises(cloudOver)).toBe(true); expect(rises((k) => -skyUnder(k))).toBe(true) })
    and('毛毛雨還有八成的光；中雨剩四分之一，這時天上已經看不到太陽、月亮', () => {
      expect(sunThrough(0.1)).toBeGreaterThan(0.75)
      expect(sunThrough(0.5)).toBeLessThanOrEqual(0.25)
      expect(cloudOver(0.5)).toBeGreaterThan(0.9)
    })
    and('紙窗只暗一點點：豪雨時還有八成亮，不會變黑', () => expect(skyUnder(1)).toBeGreaterThanOrEqual(0.8))
    and('店外的光也跟著變灰：雨越大，夕陽的金色越少，但豪雨時還看得出是什麼時段', () => {
      expect(sunGreyed(0)).toBe(0)
      expect(rises(sunGreyed)).toBe(true)
      expect(sunGreyed(1)).toBeLessThan(0.85)
    })
  })
  scenario('店裡聽到的雨聲：毛毛雨是一滴一滴，豪雨是一整片', ({ then, and }) => {
    then('雨越大越大聲、越亮', () => { expect(rises(rainLoud)).toBe(true); expect(rises(rainBright)).toBe(true) })
    and('單獨聽得出來的滴答聲，雨越小佔得越多', () => expect(rises((k) => -rainTick(k))).toBe(true))
    and('沒下雨就沒有聲音', () => expect(rainLoud(0)).toBe(0))
  })
  scenario('屋簷：雨越大滴得越密、瓦上的水越多；水坑的漣漪越多', ({ then }) => {
    then('三樣都跟著雨量', () => { expect(rises((k) => -dripGap(k, 1, 0.5))).toBe(true); expect(rises(roofFlow)).toBe(true); expect(rises(ringsFor)).toBe(true) })
  })
  scenario('雨停之後，屋簷還會滴一陣子，越滴越慢，不會一停就全乾', ({ given, then, and }) => {
    given('一場 80% 的雨，在某一刻停了', (w) => { w.after = (m: number) => runoff((ago) => (ago > m ? 0.8 : 0)) })
    then('剛停時跟下雨時差不多，十五分鐘後還在滴、慢多了', (w) => {
      expect(w.after(0)).toBeGreaterThan(0.6)
      expect(w.after(15)).toBeGreaterThan(0.2)
      expect(w.after(15)).toBeLessThan(w.after(0) * 0.6)
    })
    and(`${RUNOFF} 分鐘後乾了`, (w) => expect(w.after(RUNOFF)).toBe(0))
    and('一路只會變少', (w) => { for (let m = 1; m <= RUNOFF; m++) expect(w.after(m)).toBeLessThanOrEqual(w.after(m - 1)) })
    and('還在下的時候，至少跟現在的雨一樣多', () => expect(runoff(() => 0.5)).toBe(0.5))
  })
  // (an umbrella as a customer's is, the way in's units: its rim 0.5 out and 0.22 down from its tip at 1.2)
  scenario('撐開的傘擋得住雨：雨落到傘面就停，傘下的人淋不到；水從傘緣滴下來', ({ given, then, and }) => {
    given('一把撐開的傘', (w) => { w.c = { x: 0, y: 1.2, z: 1.5, r: 0.5, drop: 0.22 } })
    then('傘的正中間，雨停在傘尖；快到傘緣時停在比較低的地方', (w) => {
      expect(canopyOver(w.c, 0, 1.5)).toBeCloseTo(1.2, 6)
      expect(canopyOver(w.c, 0.49, 1.5)).toBeCloseTo(1.2 - 0.22 * 0.98, 6)
    })
    and('傘外面的雨照樣落到地上', (w) => expect(canopyOver(w.c, 0.51, 1.5)).toBeNull())
    and(`雨越大，傘緣滴得越多：沒雨 0 滴，豪雨一秒 ${RIM_DRIPS} 滴`, () => {
      expect(rises(rimDrips)).toBe(true)
      expect([rimDrips(0), rimDrips(1)]).toEqual([0, RIM_DRIPS])
    })
  })
  // (the owner's puffs of dust at a runner's heels, 2026-11-09: a child running in, a cook hurrying in to work, in a downpour too)
  scenario('在店外跑步：地是濕的就不揚塵，改成濺起水花，雨越大濺越多', ({ then, and }) => {
    then('下雨時不揚塵：10% 的毛毛雨、地才剛開始濕也一樣', () => { for (const k of KS) expect(raisesDust(k, 0)).toBe(false) })
    and('每一步濺起幾滴：10% 一滴、100% 四滴，跳得越來越高，水紋越來越大', () => {
      expect([stepDrops(0.1), stepDrops(1)]).toEqual([1, 4])
      for (let k = 0.03; k < 1; k += 0.01) expect(stepDrops(k + 0.01)).toBeGreaterThanOrEqual(stepDrops(k))
      expect(rises(stepHop)).toBe(true); expect(rises(stepRing)).toBe(true)
    })
    and('雨停了、地還濕：不揚塵，也不濺水；水坑還滿的時候地就還濕', () => {
      expect(raisesDust(0, 0.6)).toBe(false); expect(raisesDust(0, DAMP_BY_PUDDLES)).toBe(false)
      expect(stepDrops(0)).toBe(0)
    })
    and('地乾了，照舊揚塵', () => expect(raisesDust(0, 0)).toBe(true))
  })
  // (nobody out there runs but the children and a cook now and then: the grown-ups come and go unhurried, as the owner has them)
  scenario('在雨裡慢慢走的人，每一步也有水花，比跑的小', ({ then, and }) => {
    then('毛毛雨只有腳下一圈水紋；小雨起帶起一滴，豪雨兩滴', () => {
      expect([0.1, 0.3, 0.5, 0.7, 1].map((k) => stepDrops(k, false))).toEqual([0, 1, 1, 1, 2])
      expect(stepDrops(0, false)).toBe(0)
    })
    and('跳得比跑的低、水紋比跑的小，一樣是雨越大越大', () => {
      for (const k of KS) { expect(stepHop(k, false)).toBeLessThan(stepHop(k)); expect(stepRing(k, false)).toBeLessThan(stepRing(k)) }
      expect(rises((k) => stepHop(k, false))).toBe(true); expect(rises((k) => stepRing(k, false))).toBe(true)
    })
  })
  scenario('門口的竹葉：雨越大，被打得抖得越快、越大', ({ then, and }) => {
    then('兩樣都跟著雨量', () => { expect(rises(leafFar)).toBe(true); expect(rises(leafPace)).toBe(true) })
    and('沒下雨時跟平常一樣，只有街上的風', () => { expect(leafFar(0)).toBe(0); expect(leafPace(0)).toBe(1) })
  })
  scenario('貓在雨裡：雨越大跑得越快、躲得越久', ({ then }) => {
    then('兩樣都跟著雨量', () => { expect(rises(catHurry)).toBe(true); expect(rises(catStay)).toBe(true) })
  })
})
