import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ARM, into, newReach, reach, roundAt, type Reach } from '@/game/staff/armReach'

/** the owner's body's round as boss.py turns it (PROFILE, its heights x 1.24), his right shoulder and wrist as made, the arm's radius */
const BODY = [0, 0, 0.0099, 0.08, 0.0372, 0.155, 0.0868, 0.21, 0.2108, 0.2546, 0.2976, 0.262, 0.4836, 0.225, 0.5456, 0.19, 0.5828, 0.14]
const S = [0.19, 0.46, 0] as const, W = [0.31, 0.322, 0.05] as const
const L = Math.hypot(W[0] - S[0], W[1] - S[1], W[2] - S[2])
const ROUND = 0.044

/** the arm reached to `w` from his right shoulder, settled (a second of frames from the pole's turn) */
function settle(w: readonly number[], frames = 60, side = 1): Reach & { turns: number[] } {
  const r = newReach(), turns: number[] = []
  const s = [S[0] * side, S[1], S[2]]
  const was: [number, number] = [0, 0]
  for (let i = 0; i < frames; i++) {
    reach(s[0], s[1], s[2], w[0], w[1], w[2], L, side, ROUND, BODY, was, 1 / 60, r)
    was[0] = r.turn
    was[1] = r.out
    turns.push(r.turn)
  }
  return Object.assign(r, { turns })
}
const len = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

feature('老闆的短手臂從肩膀接到手（第 1692 項）', () => {
  scenario('手垂著的時候，手臂就是做出來的樣子：直的、沒拉長', ({ given, when, then }) => {
    let r: Reach
    given('手在做出來的位置', () => {})
    when('手臂接過去', () => { r = settle(W) })
    then('手肘在正中間、不拉長', () => {
      expect(r.up).toBeCloseTo(1, 6)
      expect(r.fore).toBeCloseTo(1, 6)
      expect(len([r.ex, r.ey, r.ez], [(S[0] + W[0]) / 2, (S[1] + W[1]) / 2, (S[2] + W[2]) / 2])).toBeLessThan(1e-6)
    })
  })

  scenario('手往上抬近肩膀時，手肘彎出來，上臂與前臂一樣長，往外、往後彎', ({ given, when, then, and }) => {
    let r: Reach
    const w = [0.3, 0.42, 0.14]
    given('手抬到胸前（端盤子的高度）', () => {})
    when('手臂接過去', () => { r = settle(w) })
    then('上臂和前臂各是手臂的一半長，不拉長', () => {
      expect(r.up).toBe(1)
      expect(r.fore).toBeCloseTo(1, 6)
      expect(len(S, [r.ex, r.ey, r.ez])).toBeCloseTo(L / 2, 6)
      expect(len(w, [r.ex, r.ey, r.ez])).toBeCloseTo(L / 2, 6)
    })
    and('手肘在肩膀與手連線的外側（他的右邊），而且偏後', () => {
      const mx = (S[0] + w[0]) / 2, mz = (S[2] + w[2]) / 2
      expect(r.ex).toBeGreaterThan(mx)
      expect(r.ez).toBeLessThan(mz)
    })
  })

  scenario('手放在肚子前面（拿托盤），手臂從旁邊繞過肚子，不穿進去', ({ given, when, then, and }) => {
    let r: Reach
    const w = [0.12, 0.3, 0.3]
    given('手在肚子正前方，比手臂長還遠（直的手臂會穿過肚子）', () => {
      expect(len(S, w)).toBeGreaterThan(L)
      const mid = [(S[0] + w[0]) / 2, (S[1] + w[1]) / 2, (S[2] + w[2]) / 2]
      expect(into(BODY, mid[0], mid[1], mid[2], 0)).toBeGreaterThan(0)
    })
    when('手臂接過去', () => { r = settle(w) })
    then('手肘在肚子外面，前臂靠手肘那段離肚子表面至少半個手臂粗', () => {
      expect(r.deep).toBe(0)
      expect(into(BODY, r.ex, r.ey, r.ez, 0)).toBeLessThanOrEqual(0)
      for (const [k, pad] of [[1 / 3, ROUND * ARM.fore], [2 / 3, 0]]) expect(into(BODY, r.ex + (w[0] - r.ex) * k, r.ey + (w[1] - r.ey) * k, r.ez + (w[2] - r.ez) * k, pad)).toBeLessThanOrEqual(0)
    })
    and('上臂與前臂各自沿著自己的線拉長，剛好接到手', () => {
      expect(r.up * L / 2).toBeCloseTo(len(S, [r.ex, r.ey, r.ez]), 6)
      expect(r.fore * L / 2).toBeCloseTo(len(w, [r.ex, r.ey, r.ez]), 6)
    })
  })

  scenario('手伸得比手臂長還遠時，手臂沿著它拉長（手肘只往外彎一點），不會跟手分開', ({ given, when, then, and }) => {
    let r: Reach
    const w = [0.32, 1.12, -0.05]
    given('伸懶腰，手舉到頭上', () => {})
    when('手臂接過去', () => { r = settle(w) })
    then('上臂與前臂拉長到剛好碰到手', () => {
      expect(r.up * L / 2).toBeCloseTo(len(S, [r.ex, r.ey, r.ez]), 6)
      expect(r.fore * L / 2).toBeCloseTo(len(w, [r.ex, r.ey, r.ez]), 6)
      expect(r.up).toBeGreaterThan(1)
    })
    and('手肘離肩膀到手的直線不超過 ARM.most 再多一格', () => {
      const t = ((r.ex - S[0]) * (w[0] - S[0]) + (r.ey - S[1]) * (w[1] - S[1]) + (r.ez - S[2]) * (w[2] - S[2])) / len(S, w) ** 2
      const off = len([r.ex, r.ey, r.ez], [S[0] + (w[0] - S[0]) * t, S[1] + (w[1] - S[1]) * t, S[2] + (w[2] - S[2]) * t])
      expect(off).toBeGreaterThan(0)
      expect(off).toBeLessThanOrEqual(ARM.most + 0.03 + 1e-9)
    })
  })

  scenario('手肘換邊不會一格跳過去：一秒內慢慢轉到新的位置', ({ given, when, then }) => {
    let r: Reach & { turns: number[] }
    given('手在肚子前（要轉離預設的方向才不會穿進肚子）', () => {})
    when('手臂一格一格接過去', () => { r = settle([0.12, 0.3, 0.3], 60) })
    then('每一格轉的不超過 0.3 弧度', () => {
      let most = 0
      for (let i = 1; i < r.turns.length; i++) most = Math.max(most, Math.abs(r.turns[i] - r.turns[i - 1]))
      expect(most).toBeLessThan(0.3)
      expect(Math.abs(r.turns[0])).toBeLessThan(ARM.tries[1] + 1e-9)
    })
  })

  scenario('左手是右手的鏡像', ({ when, then }) => {
    let a: Reach, b: Reach
    when('左右手放在鏡像的位置', () => { a = settle([0.3, 0.42, 0.14]); b = settle([-0.3, 0.42, 0.14], 60, -1) })
    then('手肘也是鏡像', () => {
      expect(b.ex).toBeCloseTo(-a.ex, 6)
      expect(b.ey).toBeCloseTo(a.ey, 6)
      expect(b.ez).toBeCloseTo(a.ez, 6)
    })
  })

  scenario('身體的圓：頭頂上與腳底下不算', ({ then }) => {
    then('高度在身體外是 0，中間照輪廓', () => {
      expect(roundAt(BODY, 0.7)).toBe(0)
      expect(roundAt(BODY, -0.1)).toBe(0)
      expect(roundAt(BODY, 0.2976)).toBeCloseTo(0.262, 6)
    })
  })
})
