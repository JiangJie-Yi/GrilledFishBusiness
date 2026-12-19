import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { aimSleeve, CAP, capShare, into, newAim, roundAt, SLEEVE, type Aim } from '@/game/staff/armReach'

/** the owner's body's round as boss.py turns it (PROFILE, its heights x 1.24); his right sleeve's shoulder, the wrist it hangs toward as
 * made, and its length (staff/bossArms' BOSS_ARM) */
const BODY = [0, 0, 0.0099, 0.08, 0.0372, 0.155, 0.0868, 0.21, 0.2108, 0.2546, 0.2976, 0.262, 0.4836, 0.225, 0.5456, 0.19, 0.5828, 0.14]
const T = [0.21, 0.475, 0] as const, W = [0.31, 0.322, 0.05] as const, LEN = 0.115

/** the sleeve's hang as made, on his right (side 1) or left (-1) */
function hangOf(side = 1) {
  const a = [W[0] * side - T[0] * side, W[1] - T[1], W[2] - T[2]], l = Math.hypot(a[0], a[1], a[2])
  return a.map((v) => v / l)
}
/** the sleeve aimed toward a wrist at `w` */
function aim(w: readonly number[], side = 1): Aim {
  const a = hangOf(side)
  return aimSleeve(T[0] * side, T[1], T[2], a[0], a[1], a[2], w[0], w[1], w[2], LEN, BODY, newAim())
}
/** where its cuff is */
const cuff = (s: Aim, side = 1) => [T[0] * side + s.x * LEN, T[1] + s.y * LEN, T[2] + s.z * LEN]

feature('老闆的短袖跟著手擺（第 1692、1699、1700 項）', () => {
  scenario('手垂著的時候，袖子就是做出來的樣子', ({ given, when, then }) => {
    let s: Aim
    given('手在做出來的位置', () => {})
    when('袖子朝手擺', () => { s = aim(W) })
    then('袖子沒轉、沒被推、不進身體', () => {
      const a = hangOf()
      expect(s.turn).toBeLessThan(1e-6)
      expect(s.pushed).toBe(0)
      expect(s.deep).toBe(0)
      expect(Math.hypot(s.x - a[0], s.y - a[1], s.z - a[2])).toBeLessThan(1e-6)
    })
  })

  scenario('手往前伸出去端盤時，袖子往手那邊抬一點，不是整個轉過去', ({ given, when, then, and }) => {
    let s: Aim
    const w = [0.22, 0.38, 0.3]
    given('手在胸前往前伸', () => {})
    when('袖子朝手擺', () => { s = aim(w) })
    then('袖口比垂著時往前、往上', () => {
      const rest = cuff(aim(W))
      expect(cuff(s)[2]).toBeGreaterThan(rest[2] + 0.03)
      expect(cuff(s)[1]).toBeGreaterThan(rest[1])
    })
    and('只轉了手那個方向的一部分', () => {
      const a = hangOf(), u = [w[0] - T[0], w[1] - T[1], w[2] - T[2]], ul = Math.hypot(u[0], u[1], u[2])
      const th = Math.acos((a[0] * u[0] + a[1] * u[1] + a[2] * u[2]) / ul)
      expect(s.turn).toBeCloseTo(th * SLEEVE.follow, 2)
    })
    and('不進身體', () => { expect(s.deep).toBe(0) })
  })

  scenario('伸懶腰手舉過頭時，袖子往上抬，最多轉到上限', ({ given, when, then, and }) => {
    let s: Aim
    given('手舉過頭', () => {})
    when('袖子朝手擺', () => { s = aim([0.12, 0.95, -0.02]) })
    then('袖子往上抬', () => { expect(cuff(s)[1]).toBeGreaterThan(T[1] - 0.02) })
    and('轉的角度不超過上限', () => { expect(s.turn).toBeLessThanOrEqual(SLEEVE.most + 1e-6) })
    and('不進身體', () => { expect(s.deep).toBe(0) })
  })

  scenario('手拿東西在肚子正前方時，袖子從身體旁邊過，不穿進肚子', ({ given, when, then }) => {
    let s: Aim
    given('手在肚子正前方、靠中間', () => {})
    when('袖子朝手擺', () => { s = aim([0.03, 0.3, 0.32]) })
    then('袖子中段與袖口都在身體外（像垂著時一樣貼著身體側面，最多 1 公分）', () => {
      for (const k of [0.5, 1]) expect(into(BODY, T[0] + s.x * LEN * k, T[1] + s.y * LEN * k, T[2] + s.z * LEN * k, SLEEVE.pad)).toBeLessThanOrEqual(0)
    })
  })

  scenario('左右兩邊對稱', ({ given, when, then }) => {
    let r: Aim, l: Aim
    given('兩隻手在對稱的位置往前伸', () => {})
    when('兩邊的袖子各自朝手擺', () => { r = aim([0.22, 0.38, 0.3], 1); l = aim([-0.22, 0.38, 0.3], -1) })
    then('左邊是右邊的鏡像', () => {
      expect(l.x).toBeCloseTo(-r.x, 9)
      expect(l.y).toBeCloseTo(r.y, 9)
      expect(l.z).toBeCloseTo(r.z, 9)
    })
  })

  scenario('身體以外的高度，半徑是 0', ({ then }) => {
    then('頭頂以上與腳底以下都不算進身體', () => {
      expect(roundAt(BODY, 0.9)).toBe(0)
      expect(roundAt(BODY, -0.1)).toBe(0)
      expect(roundAt(BODY, 0.3)).toBeGreaterThan(0.25)
    })
  })
  scenario('袖子頂上那一圈貼在身上，跟著身體不跟著袖子（第 1706 項）', ({ then, and }) => {
    then('貼在肩上的那一圈（袖子往上 3 公分以上）全跟身體', () => {
      expect(capShare(-0.03)).toBe(1)
      expect(capShare(-0.06)).toBe(1)
      expect(capShare(CAP.on)).toBe(1)
    })
    and('袖子自己的第一圈以下全跟袖子', () => {
      expect(capShare(0)).toBe(0)
      expect(capShare(0.05)).toBe(0)
      expect(capShare(CAP.off)).toBe(0)
    })
    and('中間平順地過去，越往上越跟身體', () => {
      let last = 0
      for (let d = CAP.off; d >= CAP.on; d -= 0.001) { const w = capShare(d); expect(w).toBeGreaterThanOrEqual(last - 1e-12); last = w }
    })
  })
})
