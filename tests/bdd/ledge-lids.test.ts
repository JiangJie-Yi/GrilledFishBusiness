// 第 1972 項（店主：「料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」）：火烤灶台邊那排調味料的木蓋，打烊蓋上、開店前掛回架子下
import { expect } from 'vitest'
import { LID_FROM, LID_SPOTS, LIDS_LEFT, LIDS_S, LIDS_WAIT, lidAt, lidsAlone, lidsDown, lidsHand, lidsSettle, lidsUp, lidsUsed, lidsWanted } from '@/game/service/ledgeLids'
import { OPEN_AT } from '@/game/world/hours'
import { feature, scenario } from './bdd'

const NIGHT = { open: false, leaving: false, lit: false, used: false, minute: 9 * 60 + 24 }
const LEDGE_FRONT = 0.1

feature('調味料的木蓋', () => {
  scenario('打烊、熄了火，九樣調味料都蓋著', ({ when, then, and }) => {
    let at: number[][] = []
    when('隔天早上九點多，店裡沒人', () => { at = LID_SPOTS.map((_, i) => lidAt(i, LIDS_S, [])) })
    then('蓋子要蓋著', () => { expect(lidsWanted(NIGHT)).toBe(true); expect(lidsDown(LIDS_S)).toBe(LID_SPOTS.length) })
    and('每個蓋子平平地蓋在自己那一樣的正上方', () => { at.forEach((a, i) => { expect(a[0]).toBeCloseTo(LID_SPOTS[i].x, 6); expect(a[1]).toBeCloseTo(LID_SPOTS[i].on, 6); expect(a[2]).toBeCloseTo(0, 6); expect(a[3]).toBeCloseTo(0, 6) }) })
  })
  scenario('火還沒熄就不蓋', ({ given, then }) => {
    let s = { ...NIGHT }
    given('打烊了，炭還紅著', () => { s = { ...NIGHT, minute: 4 * 60 + 40, lit: true } })
    then('先不蓋', () => { expect(lidsWanted(s)).toBe(false) })
  })
  scenario('大家收工離開時，火一熄就蓋上，不用等到關門', ({ then }) => {
    then('要蓋', () => { expect(lidsWanted({ ...NIGHT, open: true, leaving: true })).toBe(true) })
  })
  scenario('開店前和營業中都掛著，拿調味料不用掀蓋', ({ when, then, and }) => {
    let at: number[][] = []
    when('開店前半小時', () => { at = LID_SPOTS.map((_, i) => lidAt(i, 0, [])) })
    then('不蓋', () => { expect(lidsWanted({ ...NIGHT, minute: OPEN_AT - 30 })).toBe(false); expect(lidsWanted({ ...NIGHT, open: true, lit: true, minute: OPEN_AT + 60 })).toBe(false) })
    and('每個蓋子掛在架子前緣下面、自己那一樣的正下方，正面朝著廚師', () => {
      at.forEach((a, i) => { expect(a[0]).toBeCloseTo(LID_SPOTS[i].x, 6); expect(a[1] + LID_SPOTS[i].r).toBeLessThan(0); expect(a[2]).toBeGreaterThan(LEDGE_FRONT); expect(a[3]).toBeCloseTo(Math.PI / 2, 6) })
    })
    and('隔壁的蓋子不互相疊到', () => { for (let i = 1; i < LID_SPOTS.length; i++) expect(LID_SPOTS[i].x - LID_SPOTS[i - 1].x).toBeGreaterThan(LID_SPOTS[i].r + LID_SPOTS[i - 1].r) })
  })
  scenario('白天到灶台試做時，蓋子拿開；只是站在那裡看就不動', ({ then, and }) => {
    const s = { at: false, there: true, leftS: 9999, skippedS: 9999 }
    then('整晚停在灶台的視角、什麼都沒碰，蓋子照樣蓋著', () => { expect(lidsWanted({ ...NIGHT, used: lidsUsed(s) })).toBe(true) })
    and('一碰到調味料、點火或放東西上火，就不蓋', () => { expect(lidsWanted({ ...NIGHT, used: lidsUsed({ ...s, at: true }) })).toBe(false) })
    and('放下以後人還在灶台前，等半分鐘才蓋回去', () => { expect(lidsUsed({ ...s, leftS: LIDS_LEFT.there - 1 })).toBe(true); expect(lidsUsed({ ...s, leftS: LIDS_LEFT.there + 1 })).toBe(false) })
    and('人走開了，幾秒就蓋回去', () => { expect(lidsUsed({ ...s, there: false, leftS: LIDS_LEFT.gone - 1 })).toBe(true); expect(lidsUsed({ ...s, there: false, leftS: LIDS_LEFT.gone + 1 })).toBe(false) })
  })
  scenario('剛離開灶台就跳時間到隔天早上，也是蓋好的樣子', ({ given, then, and, but }) => {
    const s = { seen: true, at: false, his: false, skippedS: 0 }
    given('一秒半以前還在灶台邊', () => { expect(lidsUsed({ at: false, there: false, leftS: 1.5, skippedS: 999 })).toBe(true) })
    then('跳過去的那一刻就不算還在用，蓋子要蓋著', () => { expect(lidsWanted({ ...NIGHT, used: lidsUsed({ at: false, there: false, leftS: 1.5, skippedS: 0 }) })).toBe(true); expect(lidsSettle(s)).toBe(true) })
    and('火過一會才知道熄了，也直接是蓋好的', () => { expect(lidsSettle({ ...s, skippedS: 1.2 })).toBe(true) })
    and('平常時間慢慢走，要有人去蓋', () => { expect(lidsSettle({ ...s, skippedS: 60 })).toBe(false) })
    but('人就在灶台邊、或老闆正拿著蓋子時不會憑空蓋上', () => { expect(lidsSettle({ ...s, at: true })).toBe(false); expect(lidsSettle({ ...s, his: true })).toBe(false) })
  })
  scenario('老闆不在或中途被叫走，蓋子也不會停在半空中', ({ then, and }) => {
    const s = { p: 0, letGoS: 999, waitedS: 0, at: false, open: false }
    then('打烊後先等老闆來蓋，等太久才自己蓋好', () => { expect(lidsAlone({ ...s, waitedS: LIDS_WAIT.shut - 1 })).toBe(false); expect(lidsAlone({ ...s, waitedS: LIDS_WAIT.shut + 1 })).toBe(true) })
    and('蓋到一半他還在蓋，不會自己動', () => { expect(lidsAlone({ ...s, p: LIDS_S / 2, letGoS: 0.1 })).toBe(false) })
    and('蓋到一半被叫走，一秒後剩下的自己蓋完', () => { expect(lidsAlone({ ...s, p: LIDS_S / 2, letGoS: 1.2 })).toBe(true) })
  })
  scenario('兩隻手從中間往兩邊一個一個蓋，不跳、不搶同一個', ({ given, then, and }) => {
    const dt = 1 / 120, hand = { right: [] as number[][], left: [] as number[][] }
    given('從頭蓋到完', () => { for (let t = 0; t <= LIDS_S; t += dt) for (const right of [true, false]) { const o = [0, 0, 0, 0], k = lidsHand(t, right, o); (right ? hand.right : hand.left).push([...o, k]) } })
    then('七秒左右蓋完九個（第 2012 項：手臂短，先右手那一邊、再左手那一邊）', () => { expect(LIDS_S).toBeGreaterThan(3); expect(LIDS_S).toBeLessThan(7.5); expect(lidsUp(0)).toBe(0); expect(lidsUp(LIDS_S)).toBe(9) })
    and('手的動作連續，沒有一格跳太遠', () => { for (const w of [hand.right, hand.left]) for (let i = 1; i < w.length; i++) expect(Math.hypot(...[0, 1, 2].map((c) => w[i][c] - w[i - 1][c])) / dt).toBeLessThan(4) })
    and('拿著的那個就在手邊', () => {
      LID_FROM.forEach((f, i) => {
        const o = [0, 0, 0, 0], a = lidAt(i, f + 0.2, [])
        lidsHand(f + 0.2, i > 3, o)
        expect(Math.hypot(o[0] - a[0], o[1] - a[1], o[2] - a[2])).toBeLessThan(LID_SPOTS[i].r + 0.1)
      })
    })
    and('開始和結束時手都放在身邊', () => { for (const w of [hand.right, hand.left]) { expect(w[0][4]).toBe(0); expect(w[w.length - 1][4]).toBeLessThan(0.02) } })
  })
})
