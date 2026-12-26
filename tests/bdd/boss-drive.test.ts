import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRIVE, DRIVE_TOWARD, canJump, driveStep, driveToward, headingOf, noKeys, slide } from '@/game/staff/bossDrive'

const keys = (s: string) => ({ w: s.includes('w'), a: s.includes('a'), s: s.includes('s'), d: s.includes('d') })

/** walked by the keys from behind him for `s` seconds, the camera looking `look` round */
const walk = (held: string, look: number, from: { yaw: number; x?: number; z?: number }, s: number, go = { spin: 0, pace: 0 }) => {
  const w = { yaw: from.yaw, x: from.x ?? 0, z: from.z ?? 0, turnMost: 0, go }
  for (let k = 0; k < s * 60; k++) {
    const r = driveToward(headingOf(keys(held), look), w.yaw, go, 1 / 60)
    w.turnMost = Math.max(w.turnMost, Math.abs(r.yaw - w.yaw) * 60)
    w.yaw = r.yaw; w.x += r.dx; w.z += r.dz
  }
  return w
}

feature('老闆的第三人稱：WASD 往畫面裡的方向走（第 1950 項）', () => {
  scenario('W 是往畫面裡走，S 走向鏡頭，A、D 走向畫面的左右', ({ given, then, and }) => {
    given('鏡頭看向 +z', () => {})
    then('W 往 +z、S 往 -z', () => { expect(walk('w', 0, { yaw: 0 }, 1).z).toBeGreaterThan(0.8); expect(walk('s', 0, { yaw: 0 }, 2).z).toBeLessThan(-0.8) })
    and('A 往畫面左邊（看向 +z 時是 +x）、D 往右邊', () => { expect(walk('a', 0, { yaw: 0 }, 1).x).toBeGreaterThan(0.6); expect(walk('d', 0, { yaw: 0 }, 1).x).toBeLessThan(-0.6) })
    and('兩個一起按是斜著走', () => { const r = walk('wa', 0, { yaw: 0 }, 1); expect(r.x).toBeGreaterThan(0.4); expect(r.z).toBeGreaterThan(0.4) })
    and('鏡頭轉到看 +x，W 就往 +x', () => { expect(walk('w', Math.PI / 2, { yaw: 0 }, 1).x).toBeGreaterThan(0.6) })
    and('相反的兩個鍵一起按，站著', () => { expect(headingOf(keys('ws'), 0)).toBeNull(); expect(headingOf(keys('ad'), 1)).toBeNull() })
  })

  scenario('他轉身有過程：先轉、轉得差不多才走，每秒最多轉不到一圈半', ({ when, then, and }) => {
    when('他面向 +z，按 S 要他回頭', () => {})
    then('一格轉不到位，不會瞬間轉過去', () => { const r = driveToward(headingOf(keys('s'), 0), 0, { spin: 0, pace: 0 }, 1 / 60); expect(Math.abs(r.yaw)).toBeLessThan(0.1) })
    and('背對著要去的方向時先轉身，不倒著滑出去', () => { const r = walk('s', 0, { yaw: 0 }, 0.15); expect(Math.abs(r.z)).toBeLessThan(0.02) })
    and('一秒內轉到、不轉過頭', () => {
      const r = walk('s', 0, { yaw: 0 }, 1)
      expect(Math.cos(r.yaw)).toBeLessThan(-0.999)
      expect(r.turnMost).toBeLessThanOrEqual(DRIVE_TOWARD.turn + 1e-9)
    })
  })

  scenario('起步與停步都有過程：放開鍵再走小半步收住', ({ given, then, and }) => {
    given('他走到全速', (w) => { w.r = walk('w', 0, { yaw: 0 }, 1); expect(w.r.go.pace).toBeGreaterThan(DRIVE.walk * 0.98) })
    then('起步第一格還沒有全速', () => { const go = { spin: 0, pace: 0 }; driveToward(0, 0, go, 1 / 60); expect(go.pace).toBeLessThan(DRIVE.walk * 0.2) })
    and('放開後半秒內停住，多走的不到 15 公分', (w) => {
      const r = walk('', 0, { yaw: w.r.yaw }, 0.5, w.r.go)
      expect(r.go.pace).toBeLessThan(0.02)
      expect(r.z).toBeGreaterThan(0.03)
      expect(r.z).toBeLessThan(0.15)
      expect(r.yaw).toBe(w.r.yaw)
    })
  })
})

feature('老闆的第一人稱：WASD 走動、空白鍵跳（第 748 項；第 1950 項起滾輪拉到最近才是）', () => {
  scenario('W 朝面向往前走，S 往後退', ({ given, when, then, and }) => {
    let r: ReturnType<typeof driveStep>
    given('老闆面向 +z', () => {})
    when('按住 W 一秒', () => { r = driveStep(keys('w'), 0, 1) })
    then('往前走了一步的距離', () => { expect(r.dz).toBeCloseTo(DRIVE.walk); expect(r.dx).toBeCloseTo(0) })
    and('按住 S 一秒是往後退，比往前慢', () => { const b = driveStep(keys('s'), 0, 1); expect(b.dz).toBeCloseTo(-DRIVE.back); expect(DRIVE.back).toBeLessThan(DRIVE.walk) })
  })

  scenario('A 往左轉、D 往右轉，走的方向跟著轉', ({ then, and }) => {
    then('按 A 面向往 +x 轉', () => { expect(driveStep(keys('a'), 0, 0.1).yaw).toBeGreaterThan(0) })
    and('按 D 往反方向轉', () => { expect(driveStep(keys('d'), 0, 0.1).yaw).toBeLessThan(0) })
    and('轉了 90 度再按 W，往 +x 走', () => { const r = driveStep(keys('w'), Math.PI / 2, 1); expect(r.dx).toBeCloseTo(DRIVE.walk); expect(r.dz).toBeCloseTo(0) })
    and('沒按鍵就不動', () => { const r = driveStep(keys(''), 0.3, 1); expect(r.dx).toBe(0); expect(r.dz).toBe(0); expect(r.yaw).toBe(0.3); expect(noKeys(keys(''))).toBe(true) })
  })

  scenario('撞到不能站的地方：沿著牆滑過去，正面撞上就停', ({ given, then, and }) => {
    // (a wall along x = 1: he may stand only where x < 1)
    const ok = (x: number) => x < 1
    given('一面牆在 x = 1', () => {})
    then('斜著走向牆，沿牆滑（z 照走，x 不過去）', () => { expect(slide(0.95, 0, 0.1, 0.1, ok)).toEqual([0.95, 0.1]) })
    and('正面撞上，停在原地', () => { expect(slide(0.95, 0, 0.1, 0, ok)).toEqual([0.95, 0]) })
    and('沒碰到牆就整步走', () => { expect(slide(0, 0, 0.1, 0.1, ok)).toEqual([0.1, 0.1]) })
  })

  scenario('空白鍵跳：站在地上才跳得起來', ({ then, and }) => {
    then('站在地上可以跳', () => { expect(canJump(0, 0, 0)).toBe(true) })
    and('還在空中不能再跳', () => { expect(canJump(0.2, 0, 1.1)).toBe(false); expect(canJump(0.1, 0, -0.5)).toBe(false) })
  })
})
