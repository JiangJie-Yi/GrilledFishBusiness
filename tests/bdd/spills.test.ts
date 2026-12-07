import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GO_SPAN, landingOf, pieceLeft, SHATTER_H, shardsOf, stoolClear, sweepOrder, sweeps, sweepStand, SWEEP_STOOL_GAP, SWEEP_TURN_STEP, type StoolAt, type SweepPart } from '@/game/service/spills'

feature('飲料摔到地上', () => {
  scenario('玻璃瓶從 0.4 公尺以上摔下會破', ({ given, then, and }) => {
    given('門檻是 0.4 公尺', () => { expect(SHATTER_H).toBe(0.4) })
    then('彈珠汽水從架子中間（0.85 公尺）掉下去就破了', () => { expect(landingOf('glass', 0.85)).toBe('shatter') })
    and('從最下層（0.3 公尺）掉下去不會破', () => { expect(landingOf('glass', 0.3)).toBe('bounce') })
    and('剛好 0.4 公尺也不會破', () => { expect(landingOf('glass', 0.4)).toBe('bounce') })
  })

  scenario('罐裝的不會破，會倒下滾動；寶特瓶與小瓶照舊', ({ then, and }) => {
    then('罐子從高處掉下去是倒下滾動', () => { expect(landingOf('can', 1.2)).toBe('roll') })
    and('罐子從低處掉下去只是彈一下', () => { expect(landingOf('can', 0.2)).toBe('bounce') })
    and('寶特瓶不會破', () => { expect(landingOf('pet', 1.2)).toBe('bounce') })
    and('養樂多那種小瓶也不會破', () => { expect(landingOf('small', 1.2)).toBe('bounce') })
  })

  scenario('鋁箔包（紙盒）摔不破：從高處掉下是悶的一聲、側躺在地上', ({ then, and }) => {
    then('從 1.2 公尺掉下去是倒下側躺，不是破掉，也不滾', () => { expect(landingOf('pack', 1.2)).toBe('topple') })
    and('從低處掉下去只是彈一下', () => { expect(landingOf('pack', 0.3)).toBe('bounce') })
  })

  scenario('破掉的瓶子留下 6 到 10 片碎片', ({ then }) => {
    then('每一種落點都在 6 到 10 片之間，同一個落點片數一樣', () => {
      for (let s = 0; s < 40; s++) { const n = shardsOf(s * 7.3); expect(n).toBeGreaterThanOrEqual(6); expect(n).toBeLessThanOrEqual(10); expect(shardsOf(s * 7.3)).toBe(n) }
    })
  })

  scenario('外場一有空，第一件事就是去掃碎玻璃（第 1329 項：有菜要端也先掃）', ({ then, and }) => {
    then('管外場的有空就去，另一位閒著也一樣', () => { expect(sweeps('floor', false)).toBe(true); expect(sweeps('floor', true)).toBe(true) })
    and('只有一位外場（或老闆自己端）也會去', () => { expect(sweeps('all', false)).toBe(true) })
    and('有兩位、管外場的正閒著：由他去，管洗碗的不去', () => { expect(sweeps('dish', true)).toBe(false) })
    and('管外場的正忙（端菜、收盤）：管洗碗的有空就去，不等他', () => { expect(sweeps('dish', false)).toBe(true) })
  })
})

feature('掃碎玻璃時不碰到吧台椅（第 1329 項）', () => {
  // (a sweeper as the game's: the hand on the pan's grip (its mesh 0.13 across about it), the pan, their feet; their scale 0.82, the broom's
  // straw 0.66 of theirs out)
  const parts: SweepPart[] = [{ x: -0.14, y: 0.08, z: 0.585, r: 0.07 }, { x: -0.155, y: 0.02, z: 0.68, r: 0.05 }, { x: -0.085, y: 0.02, z: 0.68, r: 0.05 }, { x: 0, y: 0.05, z: 0.02, r: 0.1 }]
  const K = 0.8227, REACH = 0.66 * K
  // (a row of stools along x, tucked under the bar to their -z, the aisle on their +z side)
  const stools: StoolAt[] = [-0.6, 0, 0.6].map((x) => ({ x, z: 0, yaw: 0, k: 1.3 }))
  const none = () => {}
  scenario('碎玻璃在兩張椅子之間的走道邊：直直站過去，拿畚箕的手會碰到椅腳，換個角度站', ({ given, when, then, and }) => {
    given('碎玻璃在第二、三張椅子之間，靠走道', (w) => { w.g = { x: 0.3, z: 0.15 }; w.a = { x: 0.3, z: 1.1 } })
    and('從走道直直站過去，手或畚箕離椅子不到 2 公分', (w) => {
      const st = { x: w.g.x, z: w.g.z + REACH }
      expect(stoolClear(st.x, st.z, 0, -1, K, parts, stools)).toBeLessThan(SWEEP_STOOL_GAP)
    })
    when('找站的位置', (w) => { w.at = sweepStand(w.g.x, w.g.z, w.a.x, w.a.z, REACH, K, parts, stools, none) })
    then('換了角度，最多轉 45 度', (w) => { expect(w.at.turn).not.toBe(0); expect(Math.abs(w.at.turn) * SWEEP_TURN_STEP).toBeLessThanOrEqual(Math.PI / 4 + 1e-9) })
    and('手、畚箕與腳離每張椅子都有 2 公分以上', (w) => { expect(w.at.clear).toBeGreaterThanOrEqual(SWEEP_STOOL_GAP) })
    and('掃帚照樣搆得到：站的地方離碎玻璃正好是掃帚的長度', (w) => { expect(Math.hypot(w.at.x - w.g.x, w.at.z - w.g.z)).toBeCloseTo(REACH, 6) })
  })
  scenario('旁邊沒有椅子：照舊直直站過去', ({ when, then }) => {
    when('碎玻璃在走道中間，離椅子很遠', (w) => { w.at = sweepStand(0.3, 1.2, 0.3, 2, REACH, K, parts, stools, none) })
    then('不轉，站在碎玻璃正前方掃帚的長度', (w) => { expect(w.at.turn).toBe(0); expect(w.at.x).toBeCloseTo(0.3, 6); expect(w.at.z).toBeCloseTo(1.2 + REACH, 6) })
  })
})

feature('掃碎玻璃：一塊一塊掃掉，不是整堆一起縮小', () => {
  let n = 0
  const rnd = () => ((n = (n * 9301 + 49297) % 233280) / 233280)
  scenario('掃到一半：大約一半的碎片已經不見，其餘還是原本大小', ({ given, when, then, and }) => {
    given('一攤 10 片碎玻璃，各自分到掃走的時刻', (w) => { w.at = sweepOrder(10, rnd) })
    when('掃到剩一半', (w) => { w.now = w.at.map((a: number) => pieceLeft(0.5, a)) })
    then('不見的有 4 到 6 片', (w) => { const gone = w.now.filter((k: number) => k === 0).length; expect(gone).toBeGreaterThanOrEqual(4); expect(gone).toBeLessThanOrEqual(6) })
    and('其餘的大都還是原本大小，正在被掃走的最多一片', (w) => { expect(w.now.filter((k: number) => k > 0 && k < 1).length).toBeLessThanOrEqual(1) })
  })
  scenario('還沒開始掃：每一片都在；掃完：一片都不剩', ({ given, then, and }) => {
    given('一攤 8 片碎玻璃', (w) => { w.at = sweepOrder(8, rnd) })
    then('還沒掃時每一片都在', (w) => { expect(w.at.every((a: number) => pieceLeft(1, a) === 1)).toBe(true) })
    and('掃完時一片都不剩', (w) => { expect(w.at.every((a: number) => pieceLeft(0, a) === 0)).toBe(true) })
  })
  scenario(`一片被掃走只花掃的過程的 ${GO_SPAN * 100}%`, ({ then }) => {
    then('輪到它之前在原地、輪到之後很快不見', () => {
      expect(pieceLeft(0.6, 0.5)).toBe(1)
      expect(pieceLeft(0.5 - GO_SPAN, 0.5)).toBe(0)
    })
  })
})
