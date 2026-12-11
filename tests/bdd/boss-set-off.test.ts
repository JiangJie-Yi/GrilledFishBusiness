import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FIRST, OWN_EYES, firstDt, ownPace, ownTurn, spinOf } from '@/game/staff/setOff'
import { TURN_RATE, turnEase } from '@/shops/grill/staff/commuteWalk'

// (item 1456: through his own eyes, walked off by the keys and left, he set off home with the view swung round: his turn at the most anyone
// turns from the first frame, his full pace along his way with his back to it, 7 cm of the view a frame; and in the frame after the one his way
// was worked out in, slow, 34 degrees and 30 cm at once)
/** a unit of his frame, in the world's centimetres (his figure's scale in the shop: tests/e2e/_gait1441.mjs outside git) */
const CM = 168
/** his eyes in his own view, so far before his middle (his frame: app/Scene's BOSS_EYE.out) */
const EYE = 0.28
/** his paces (his frame's units a second): home at a walk (Boss's WALK_SPEED), and at a run with the shop open (its RUN_SPEED x 0.8) */
const PACE = { walk: 0.9, run: 1.92 }
const DEG = Math.PI / 180
const AT60 = () => 1 / 60
type Frame = { dt: number; turn: number; eye: number; went: number; back: number }
type How = 'was' | 'now' | 'own'

/**
 * Him setting off along a straight way `off` (rad) round from where he faces, frame by frame, `dts(i)` s each, as Boss walks him: `was` as it
 * was (his step by firstDt, his turn by the frame's whole time); `now` (his turn by firstDt too); `own` through his own eyes (ownPace, ownTurn)
 */
function setOff(off: number, how: How, { speed = PACE.walk, dts = AT60, len = 3 }: { speed?: number; dts?: (i: number) => number; len?: number } = {}) {
  let yaw = 0, d = 0, spin = 0, t = 0, i = 0, facedAt = -1
  const dir = [Math.sin(off), Math.cos(off)]
  let ex = 0, ez = EYE
  const frames: Frame[] = []
  while (d < len && i < 5000) {
    const dt = dts(i++), wdt = firstDt(d, dt)
    t += dt
    const d0 = d
    d = Math.min(len, d + speed * (how === 'own' ? ownPace(off - yaw) : 1) * wdt)
    const want = turnEase(yaw, off, how === 'was' ? dt : wdt, 8) - yaw
    const turn = how === 'own' ? ownTurn(want, spin, wdt) : want
    spin = turn / wdt
    // (how far along the way he faced as the frame began: back, if it's against it)
    const along = (d - d0) * (dir[0] * Math.sin(yaw) + dir[1] * Math.cos(yaw))
    yaw += turn
    if (facedAt < 0 && Math.abs(Math.atan2(Math.sin(off - yaw), Math.cos(off - yaw))) < 2 * DEG) facedAt = t
    const nx = dir[0] * d + Math.sin(yaw) * EYE, nz = dir[1] * d + Math.cos(yaw) * EYE
    frames.push({ dt, turn, eye: Math.hypot(nx - ex, nz - ez) * CM, went: (d - d0) * CM, back: Math.max(0, -along) * CM })
    ex = nx; ez = nz
  }
  return { t, frames, facedAt, back: frames.reduce((s, f) => s + f.back, 0) }
}
const most = (fs: Frame[], k: keyof Frame) => Math.max(...fs.map((f) => Math.abs(f[k])))

/**
 * Him walking along a way that bends `angle` (rad) round 1 along it, a frame each 1/60 s, already under way and turned along its first leg:
 * `was` turned to where each frame's step took him, at the most anyone turns; `own` through his own eyes (turned to his way OWN_EYES.lead on
 * ahead, ownTurn, ownPace). How far round from the leg he's on he faces (rad), and how far he's along, frame by frame
 */
function bend(angle: number, how: 'was' | 'own') {
  const corner = 1, len = 2.5, dt = 1 / 60
  const at = (d: number) => (d <= corner ? [0, d] : [Math.sin(angle) * (d - corner), corner + Math.cos(angle) * (d - corner)])
  const towards = (a: number[], b: number[]) => Math.atan2(b[0] - a[0], b[1] - a[1])
  let d = 0.4, yaw = 0, spin = 0
  const out: { d: number; off: number; turn: number }[] = []
  while (d < len - 0.5) {
    const was = at(d)
    d += PACE.walk * (how === 'own' ? ownPace(towards(was, at(d + OWN_EYES.lead)) - yaw) : 1) * dt
    const p = at(d)
    const want = turnEase(yaw, how === 'own' ? towards(p, at(d + OWN_EYES.lead)) : towards(was, p), dt, 8) - yaw
    const turn = how === 'own' ? ownTurn(want, spin, dt) : want
    spin = turn / dt
    yaw += turn
    const leg = d < corner ? 0 : angle
    out.push({ d, off: Math.atan2(Math.sin(leg - yaw), Math.cos(leg - yaw)), turn })
  }
  return out
}
/** how far along he is the last time he's more than `by` (rad) round from the leg he's on, past the bend */
const squaredBy = (fs: { d: number; off: number }[], by: number) => Math.max(0, ...fs.filter((f) => f.d > 1 && Math.abs(f.off) > by).map((f) => f.d))
/** the ways round he sets off at (rad): a little short of right round, so it's the same way round each time */
const ROUND = [45, 90, 135, 179].map((a) => a * DEG)

feature('老闆出發時轉向要走的路：格子再慢也不一格甩過去，從他的眼睛看由慢而快地轉過去（第 1456 項）', () => {
  scenario('算出路線的那一格很慢，下一格他也只轉每秒 30 格時的一格', ({ given, when, then, and }) => {
    given('他背對要走的路，算路線那一格花了 0.1 秒（下一格就是 0.1 秒）', (w) => { w.dts = (i: number) => (i === 1 ? 0.1 : 1 / 60) })
    when('他出發（不是從他的眼睛看）', (w) => { w.was = setOff(179 * DEG, 'was', { dts: w.dts }); w.now = setOff(179 * DEG, 'now', { dts: w.dts }) })
    then('那一格以前轉 34 度', (w) => { expect(Math.abs(w.was.frames[1].turn) / DEG).toBeCloseTo((TURN_RATE * 0.1) / DEG, 1) })
    and('現在不超過每秒 30 格的一格（11.5 度），步子也一樣（第 1404 項）', (w) => {
      const f = w.now.frames[1] as Frame
      expect(Math.abs(f.turn)).toBeLessThanOrEqual(TURN_RATE * FIRST.dt + 1e-9)
      expect(f.went).toBeLessThanOrEqual(PACE.walk * FIRST.dt * CM + 1e-6)
    })
    and('他的眼睛（老闆視角的鏡頭）那一格動不到以前的一半', (w) => { expect(w.now.frames[1].eye).toBeLessThan(w.was.frames[1].eye / 2) })
  })

  scenario('每秒 60 格時，不從他的眼睛看就跟以前一模一樣（全店的人轉身最快每秒 6 弧度）', ({ then }) => {
    then('每一個方向、走或跑，每一格都跟以前相同', () => {
      for (const off of ROUND) for (const speed of [PACE.walk, PACE.run]) {
        const was = setOff(off, 'was', { speed }), now = setOff(off, 'now', { speed })
        expect(now.frames.length).toBe(was.frames.length)
        now.frames.forEach((f, i) => { expect(f.turn).toBeCloseTo(was.frames[i].turn, 12); expect(f.went).toBeCloseTo(was.frames[i].went, 12) })
        expect(most(was.frames, 'turn')).toBeLessThanOrEqual((TURN_RATE / 60) + 1e-9)
      }
    })
  })

  scenario('從他的眼睛看，出發時轉身由慢而快，最快每秒 3.5 弧度，鏡頭沒有一格跳', ({ when, then, and }) => {
    when('每秒 60 格，他從 45 到 179 度的方向出發，走路與跑步', (w) => {
      w.runs = ROUND.flatMap((off) => [PACE.walk, PACE.run].map((speed) => ({ off, speed, was: setOff(off, 'was', { speed }), own: setOff(off, 'own', { speed }) })))
    })
    then('沒有一格轉超過每秒 3.5 弧度的一格（3.3 度；以前 5.7）', (w) => {
      for (const r of w.runs) expect(most(r.own.frames, 'turn'), `${(r.off / DEG).toFixed(0)} 度`).toBeLessThanOrEqual(OWN_EYES.turn / 60 + 1e-9)
    })
    and('第一格幾乎不轉，之後每格最多比上一格多轉一點（0.25 秒才到最快）', (w) => {
      const step = (OWN_EYES.turn / OWN_EYES.rise) / 3600
      for (const r of w.runs) {
        const fs = r.own.frames as Frame[]
        expect(Math.abs(fs[0].turn)).toBeLessThanOrEqual(step + 1e-12)
        fs.forEach((f, i) => { if (i) expect(Math.abs(f.turn) - Math.abs(fs[i - 1].turn)).toBeLessThanOrEqual(step + 1e-12) })
      }
    })
    and('鏡頭每格最多是他那一步加上轉身帶的那一點（走路 5 公分內，以前 7.2）', (w) => {
      for (const r of w.runs) {
        const bound = (r.speed / 60 + (OWN_EYES.turn / 60) * EYE) * CM
        expect(most(r.own.frames, 'eye')).toBeLessThanOrEqual(bound + 1e-6)
        expect(most(r.own.frames, 'eye')).toBeLessThan(most(r.was.frames, 'eye'))
        if (r.speed === PACE.walk) expect(most(r.own.frames, 'eye')).toBeLessThan(5)
      }
    })
  })

  scenario('從他的眼睛看，轉過去以前不背對著路往前走', ({ when, then, and }) => {
    when('他背對要走的路出發', (w) => { w.walk = [setOff(179 * DEG, 'was'), setOff(179 * DEG, 'own')]; w.run = [setOff(179 * DEG, 'was', { speed: PACE.run }), setOff(179 * DEG, 'own', { speed: PACE.run })] })
    then('倒退著走的路不到以前的一半（走路以前 26 公分）', (w) => {
      for (const [was, own] of [w.walk, w.run]) expect(own.back).toBeLessThan(was.back / 2)
      expect(w.walk[1].back).toBeLessThan(12)
    })
    and('路還在他身後半圈以外時，他只用一成五的速度挪', () => { expect(ownPace(Math.PI)).toBeCloseTo(OWN_EYES.least, 9); expect(ownPace(-0.8 * Math.PI)).toBeCloseTo(OWN_EYES.least, 9) })
    and('路在他前面 45 度以內就照原來的速度', () => { for (const a of [0, 0.2, -0.5, OWN_EYES.near]) expect(ownPace(a)).toBe(1) })
  })

  scenario('從他的眼睛看，轉過去以後照原來的速度走，整趟只多轉身那一下', ({ when, then, and }) => {
    when('他在一條 3 單位（約 5 公尺）的路上，從各個方向出發', (w) => {
      w.runs = ROUND.flatMap((off) => [PACE.walk, PACE.run].map((speed) => ({ off, speed, now: setOff(off, 'now', { speed }), own: setOff(off, 'own', { speed }) })))
    })
    then('90 度以內幾乎不多花時間（0.1 秒內），背對著也只多半秒左右', (w) => {
      for (const r of w.runs) {
        const more = r.own.t - r.now.t
        expect(more, `${(r.off / DEG).toFixed(0)} 度`).toBeLessThanOrEqual(r.off <= 90 * DEG + 1e-9 ? 0.1 : 0.55)
      }
    })
    and('出發後 1.3 秒內就面向他的路', (w) => { for (const r of w.runs) { expect(r.own.facedAt).toBeGreaterThan(0); expect(r.own.facedAt).toBeLessThan(1.3) } })
  })

  scenario('每秒 30、20 格，或出發後那一格很慢，從他的眼睛看也一樣由慢而快', ({ then, and }) => {
    then('每秒 30、20 格：每格轉的不超過那一格的時間該轉的', () => {
      for (const fps of [30, 20]) {
        const r = setOff(179 * DEG, 'own', { dts: () => 1 / fps })
        let d = 0
        for (const f of r.frames) { expect(Math.abs(f.turn)).toBeLessThanOrEqual(OWN_EYES.turn * firstDt(d, f.dt) + 1e-9); d += f.went / CM }
        expect(Math.abs(r.frames[0].turn)).toBeLessThanOrEqual((OWN_EYES.turn / OWN_EYES.rise) * FIRST.dt * FIRST.dt + 1e-9)
      }
    })
    and('算路線那一格 0.1 秒：下一格只轉一點點（不到 2 度），鏡頭動不到 2 公分', () => {
      const r = setOff(179 * DEG, 'own', { dts: (i) => (i === 1 ? 0.1 : 1 / 60) })
      expect(Math.abs(r.frames[1].turn) / DEG).toBeLessThan(2)
      expect(r.frames[1].eye).toBeLessThan(2)
    })
  })

  scenario('出發時他已經在轉（在原位轉去看別的，每秒 6 弧度）：接著轉，再一格一格慢到每秒 3.5，不一格停住', ({ when, then, and }) => {
    when('上一格他正以每秒 6 弧度往要走的那一邊轉，要轉的還很多', (w) => {
      const dt = 1 / 60
      let spin = TURN_RATE
      w.up = (OWN_EYES.turn / OWN_EYES.rise) * dt
      w.rates = [] as number[]
      for (let i = 0; i < 40; i++) { spin = ownTurn(1, spin, dt) / dt; w.rates.push(spin) }
    })
    then('第一格只慢下一點（每秒少 0.23 弧度），不是一下子掉到每秒 3.5 或停住', (w) => { expect(w.rates[0]).toBeCloseTo(TURN_RATE - w.up, 9) })
    and('之後每格慢下的不超過那一點，慢到每秒 3.5 就照 3.5 轉', (w) => {
      for (let i = 1; i < w.rates.length; i++) expect(w.rates[i - 1] - w.rates[i]).toBeLessThanOrEqual(w.up + 1e-9)
      expect(w.rates.at(-1)).toBeCloseTo(OWN_EYES.turn, 9)
    })
  })

  scenario('轉身中途要改轉另一邊時，先停下再慢慢轉過去', ({ then }) => {
    then('上一格往左轉得正快，這一格要往右：只轉起步那一點', () => {
      const dt = 1 / 60, up = (OWN_EYES.turn / OWN_EYES.rise) * dt * dt
      expect(ownTurn(-0.2, OWN_EYES.turn, dt)).toBeCloseTo(-up, 12)
      expect(ownTurn(0.2, -OWN_EYES.turn, dt)).toBeCloseTo(up, 12)
      // (slowing, as it comes)
      expect(ownTurn(0.01, OWN_EYES.turn, dt)).toBe(0.01)
    })
  })

  scenario('從他的眼睛看，走到轉角前就看向轉過去的路，過了轉角轉正不比以前晚', ({ when, then, and }) => {
    when('他走過轉 35 度、90 度的轉角，以前與從他的眼睛看各走一次', (w) => {
      w.runs = [35, 90].map((a) => ({ a: a * DEG, was: bend(a * DEG, 'was'), own: bend(a * DEG, 'own') }))
    })
    then('過了轉角，跟新的路差不到 2 度的地方不比以前遠', (w) => {
      for (const r of w.runs) expect(squaredBy(r.own, 2 * DEG)).toBeLessThanOrEqual(squaredBy(r.was, 2 * DEG) + 1e-9)
    })
    and('到轉角以前，轉進去的不超過轉角的一半', (w) => {
      for (const r of w.runs) expect(Math.max(...r.own.filter((f: { d: number }) => f.d < 1).map((f: { off: number }) => Math.abs(f.off)))).toBeLessThanOrEqual(r.a / 2)
    })
    and('每一格照樣轉不到每秒 3.5 弧度的一格', (w) => {
      for (const r of w.runs) expect(Math.max(...r.own.map((f: { turn: number }) => Math.abs(f.turn)))).toBeLessThanOrEqual(OWN_EYES.turn / 60 + 1e-9)
    })
  })

  scenario('一下子被擺到別的方向（坐上收銀台的椅子、被抱起來放下）不算在轉身：接著出發時從停著開始轉', ({ when, then, and }) => {
    when('他一格裡被轉了 90 度，或照最快的速度往左、往右轉了一格，或跨過正後方轉了一點點', (w) => {
      const dt = 1 / 60
      w.snap = spinOf(0, Math.PI / 2, dt, TURN_RATE)
      w.left = spinOf(0, TURN_RATE * dt, dt, TURN_RATE)
      w.right = spinOf(0.1, 0.1 - TURN_RATE * dt, dt, TURN_RATE)
      w.over = spinOf(Math.PI - 0.01, -Math.PI + 0.02, dt, TURN_RATE)
    })
    then('被擺過去的那一格算停著', (w) => { expect(w.snap).toBe(0) })
    and('照最快的速度轉的算正在轉，哪一邊都一樣', (w) => {
      expect(w.left).toBeCloseTo(TURN_RATE, 9)
      expect(w.right).toBeCloseTo(-TURN_RATE, 9)
    })
    and('跨過正後方轉了 0.03 弧度，就是轉了 0.03，不是將近一整圈', (w) => { expect(w.over).toBeCloseTo(0.03 * 60, 6) })
    and('被擺過去以後出發，第一格只從停著加起步那一點', (w) => {
      const dt = 1 / 60, up = (OWN_EYES.turn / OWN_EYES.rise) * dt
      expect(ownTurn(1, w.snap, dt)).toBeCloseTo(up * dt, 12)
    })
  })
})
