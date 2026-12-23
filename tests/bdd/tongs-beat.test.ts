import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CLACKS, SWAP_OVER, TONGS_BEATS, TONGS_REST, TONGS_WIDE, tongsClack, tongsOpen, tongsOver, tongsTurning } from '@/game/staff/tongsBeat'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { trackAt, type Channel } from '@/game/staff/acting'
import { FLIP_S, flipAt } from '@/game/staff/fireActs'

// (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」)
feature('老闆的燒烤夾：翻串時先張開、夾緊、翻完放開（第 1732 項）', () => {
  scenario('翻之前先張開（預備）', ({ given, then, and }) => {
    given('手上拿著夾子，正要伸手去翻', (w) => { w.rest = tongsTurning(0) })
    then(`平常半開（${TONGS_REST}）`, (w) => { expect(w.rest).toBeCloseTo(TONGS_REST, 5) })
    and('要翻之前張得比平常大，到全開', (w) => {
      expect(tongsTurning((TONGS_BEATS.reach + TONGS_BEATS.wide) / 2)).toBeGreaterThan(TONGS_REST)
      expect(tongsTurning(TONGS_BEATS.wide)).toBeCloseTo(TONGS_WIDE, 2)
    })
  })

  scenario('翻的時候夾緊，翻完放開回到半開（餘勢）', ({ then, and }) => {
    then('從夾到那一串，到翻完為止，夾子都是合起來的', () => {
      for (let t = 0; t <= FLIP_S.twist; t += 0.02) expect(tongsTurning(flipAt('twist', t))).toBe(0)
    })
    and('合起來比張開快（夾緊是一下子）', () => {
      const open = TONGS_BEATS.wide - TONGS_BEATS.reach, shut = TONGS_BEATS.shut - TONGS_BEATS.wide
      expect(shut).toBeLessThan(open)
    })
    and('放開時會稍微彈過半開，再回到半開', () => {
      let most = 0
      for (let u = TONGS_BEATS.letGo; u <= TONGS_BEATS.settled; u += 0.005) most = Math.max(most, tongsTurning(u))
      expect(most).toBeGreaterThan(TONGS_REST)
      expect(tongsTurning(1)).toBeCloseTo(TONGS_REST, 5)
    })
    and('開合一直在 0（合）到 1（全開）之間', () => {
      for (let u = 0; u < 1; u += 0.003) { const k = tongsTurning(u); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1) }
    })
  })

  scenario('上火、取下：夾著串時合起來，伸手去拿時張開', ({ then, and }) => {
    then('夾著東西：合', () => { expect(tongsOpen(true, true)).toBe(0) })
    and('伸手去拿：張開', () => { expect(tongsOpen(true, false)).toBeGreaterThan(TONGS_REST) })
    and('在爐前等著：微開', () => { expect(tongsOpen(false, false)).toBeGreaterThan(0); expect(tongsOpen(false, false)).toBeLessThan(TONGS_REST + 1e-9) })
  })

  scenario('沒事的時候敲夾子：每敲一下都真的合起來，兩下之間張開（第 1829 項）', ({ then, and }) => {
    then('敲的那幾下夾子是合的', () => { for (const u of CLACKS) expect(tongsClack(u)).toBeLessThan(1e-6) })
    and('兩下之間又張開了', () => { for (let i = 1; i < CLACKS.length; i++) expect(tongsClack((CLACKS[i - 1] + CLACKS[i]) / 2)).toBeGreaterThan(TONGS_REST) })
    and('開始和結束都是平常那樣半開', () => { expect(tongsClack(0)).toBeCloseTo(TONGS_REST, 5); expect(tongsClack(1)).toBeCloseTo(TONGS_REST, 5) })
  })

  scenario('沒事的時候換一下手：夾子交給左手，右手甩一甩、擦一擦，再拿回來（第 1829 項）', ({ given, then, and }) => {
    const M = CREW_MOTIONS.swap, at = (c: Channel, u: number) => (M.tracks[c] ? trackAt(M.tracks[c]!, u) : 0)
    /** his two hands from his sides, as the motion has them (his own units) */
    const right = (u: number) => [0.31 + at('rx', u), 0.26 + at('ry', u), 0.05 + at('rz', u)], left = (u: number) => [-0.31 - at('lx', u), 0.26 + at('ly', u), 0.05 + at('lz', u)]
    const apart = (u: number) => Math.hypot(...right(u).map((v, i) => v - left(u)[i]))
    /** how long the tongs take from the one hand to the other (s; staff/bossTongs) */
    const GOES = 0.17
    given('站在爐前沒事的老闆', () => {})
    then('夾子過去、回來的那段時間，兩隻手都在胸前碰在一起', () => {
      for (const u of SWAP_OVER) for (let k = 0; k <= 1; k += 0.25) expect(apart(u + (k * GOES) / M.s)).toBeLessThan(0.19)
    })
    and('中間右手是空的，離開左手去甩、去擦', () => {
      const mid = (SWAP_OVER[0] + SWAP_OVER[1]) / 2
      expect(tongsOver(mid)).toBe(true); expect(apart(mid)).toBeGreaterThan(0.25)
      let went = 0
      for (let u = SWAP_OVER[0] + 0.1; u < SWAP_OVER[1] - 0.1; u += 0.01) went += Math.hypot(...right(u + 0.01).map((v, i) => v - right(u)[i]))
      expect(went).toBeGreaterThan(0.5)
    })
    and('開始之前、做完之後，夾子都在右手', () => { expect(tongsOver(0)).toBe(false); expect(tongsOver(0.9)).toBe(false); expect(tongsOver(1)).toBe(false) })
  })
})
