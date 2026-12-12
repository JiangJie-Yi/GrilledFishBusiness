import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BLOW, LEG_SPRING, PART_SPRING, POUNCE, POUNCE_S, SHAKE_S, STRIKE_SPRING, SWAT_HIT, SWAT_KEYS, blowAt, blowReach, glance, hash01, headShake, keyed, lash,
  newPawOut, newSteps, PAW_STEP, pawLift, pounceAt, restPaws, riseAfter, ROUND_LEAD, springStep, stepPaws, sway, YAW_SPRING, type Spring }
  from '@/game/world/catFightMotion'

// (item 1532, the owner's, 2026-12-12: 「貓咪打架有點生硬」)
const STEP = 1 / 60
/** a part sprung from `from` (still) toward `to`, a frame at a time for `s` seconds: where it was each frame */
const run = (from: number, to: number, [w, z]: readonly [number, number], s: number, dt = STEP) => {
  const st: Spring = { x: from, v: 0 }, xs: number[] = []
  for (let t = 0; t < s; t += dt) { springStep(st, st.x, st.v, to, w, z, dt); xs.push(st.x) }
  return xs
}

feature('貓咪打架的動作不生硬（第 1532 項）', () => {
  scenario('換姿勢時是慢慢起動、慢慢停下，不是一下子就全速', ({ given, when, then, and }) => {
    let xs: number[] = []
    given('身體要從 0 轉到 1（弧度）', () => {})
    when('照身體的彈簧一格一格轉 1.5 秒', () => { xs = run(0, 1, PART_SPRING.bx, 1.5) })
    then('第一格只轉一點點（以前一開始就是最快：第一格就轉了 0.21）', () => expect(xs[0]).toBeLessThan(0.05))
    and('速度一格一格加上去，最快的一格在中間，不在第一格', () => {
      const v = xs.map((x, i) => x - (i ? xs[i - 1] : 0))
      const top = v.indexOf(Math.max(...v))
      expect(top).toBeGreaterThan(2)
    })
    and('身體不會轉過頭，最後停在 1', () => { expect(Math.max(...xs)).toBeLessThanOrEqual(1 + 1e-9); expect(xs[xs.length - 1]).toBeCloseTo(1, 3) })
  })
  scenario('尾巴比身體晚、而且甩過頭再回來（像鞭子）', ({ when, then, and }) => {
    let body: number[] = [], tip: number[] = []
    when('身體和尾巴尖一起從 0 換到 1', () => { body = run(0, 1, PART_SPRING.bx, 2); tip = run(0, 1, PART_SPRING.t3y, 2) })
    then('尾巴尖到一半的時間比身體晚', () => expect(tip.findIndex((x) => x >= 0.5)).toBeGreaterThan(body.findIndex((x) => x >= 0.5)))
    and('尾巴尖會甩過頭，然後停在 1', () => { expect(Math.max(...tip)).toBeGreaterThan(1.05); expect(tip[tip.length - 1]).toBeCloseTo(1, 2) })
  })
  scenario('一格很長（卡了一下）也不會亂彈', ({ then }) => {
    then('出爪的彈簧一格 0.1 秒也穩穩停在目標', () => {
      const xs = run(0, 1, STRIKE_SPRING, 1, 0.1)
      for (const x of xs) expect(Math.abs(x)).toBeLessThan(1.5)
      expect(xs[xs.length - 1]).toBeCloseTo(1, 2)
    })
    then('腳的彈簧也是', () => { const xs = run(0, -2, LEG_SPRING, 1, 0.1); expect(xs[xs.length - 1]).toBeCloseTo(-2, 2) })
  })
  scenario('對峙時兩隻貓各有自己的節奏，不會一起動', ({ given, then, and }) => {
    /** two tails' tips through a five-second stare, wound up as it goes: how alike they swing (correlation) */
    const alike = (a: number, b: number) => {
      const o: [number, number, number] = [0, 0, 0], ta: number[] = [], tb: number[] = []
      for (let t = 0; t < 5; t += STEP) { ta.push(lash(a, t, t / 5, o)[2]); tb.push(lash(b, t, t / 5, o)[2]) }
      const n = ta.length, ma = ta.reduce((s, x) => s + x, 0) / n, mb = tb.reduce((s, x) => s + x, 0) / n
      let ab = 0, aa = 0, bb = 0
      for (let i = 0; i < n; i++) { ab += (ta[i] - ma) * (tb[i] - mb); aa += (ta[i] - ma) ** 2; bb += (tb[i] - mb) ** 2 }
      return Math.abs(ab / Math.sqrt(aa * bb))
    }
    let rs: number[] = []
    given('四十場架，兩隻貓各自的種子（照遊戲：叫聲的高低加上第幾隻）', () => {
      rs = Array.from({ length: 40 }, (_, i) => alike(0.85 + 0.25 * ((i * 0.618) % 1), 1.85 + 0.25 * ((i * 0.382 + 0.5) % 1))).sort((x, y) => x - y)
    })
    then('兩條尾巴大多不同步（相關係數的中位數遠小於以前的 0.985）', () => expect(rs[20]).toBeLessThan(0.45))
    and('沒有一場像以前那樣一起甩', () => expect(rs[39]).toBeLessThan(0.97))
    and('越緊張甩得越大', () => {
      const o: [number, number, number] = [0, 0, 0], ta: number[] = []
      for (let t = 0; t < 5; t += STEP) ta.push(lash(0.137, t, t / 5, o)[2])
      const early = Math.max(...ta.slice(0, 60).map(Math.abs)), late = Math.max(...ta.slice(-60).map(Math.abs))
      expect(late).toBeGreaterThan(early)
    })
    and('重心左右換、頭一下一下地看，兩隻也不一樣', () => {
      expect(sway(0.137, 1.3)).not.toBeCloseTo(sway(0.861, 1.3), 2)
      const g1 = { ...glance(0.137, 2) }, g2 = glance(0.137, 2.05)
      expect(g1.y).toBe(g2.y)
      const seen = new Set<number>()
      for (let t = 0; t < 6; t += 0.1) seen.add(glance(0.137, t).y)
      expect(seen.size).toBeGreaterThan(3)
    })
  })
  scenario('對峙時不滑過去，偶爾慢慢抬起一隻前腳再放下', ({ then, and }) => {
    then('五秒的對峙裡抬了腳，而且是慢慢抬、停一下、慢慢放', () => {
      let up = 0, most = 0, prev = 0, jump = 0
      for (let t = 0; t < 5; t += STEP) { const k = pawLift(0.42, 5, t); if (k > 0.99) up += STEP; most = Math.max(most, k); jump = Math.max(jump, Math.abs(k - prev)); prev = k }
      expect(most).toBe(1)
      expect(up).toBeGreaterThan(0.35)
      expect(jump).toBeLessThan(0.08)
    })
    and('對峙的頭一秒、最後 0.6 秒不抬', () => {
      for (const seed of [0.1, 0.33, 0.5, 0.77, 0.9]) {
        for (let t = 0; t < 1; t += 0.05) expect(pawLift(seed, 4.5, t)).toBe(0)
        for (let t = 3.9; t < 4.5; t += 0.05) expect(pawLift(seed, 4.5, t)).toBe(0)
      }
    })
  })
  scenario('出爪有預備動作與餘勢', ({ then, and }) => {
    then('先把爪子舉高往後拉、重心往後坐，再出手', () => {
      expect(keyed(0.32, SWAT_KEYS.paw1)).toBeLessThan(-1.5)
      expect(keyed(0.32, SWAT_KEYS.lean)).toBeLessThan(0)
      expect(keyed(0.46, SWAT_KEYS.lean)).toBeGreaterThan(0)
    })
    and('出手很快：從舉高到打出去不到一成', () => {
      const from = 0.38, to = SWAT_KEYS.paw1.find(([k]) => k > from)![0]
      expect(to - from).toBeLessThanOrEqual(0.1)
    })
    and('打出去之後爪子再往下帶一點才收回', () => expect(keyed(0.58, SWAT_KEYS.paw1)).toBeGreaterThan(keyed(0.46, SWAT_KEYS.paw1)))
    and('舉爪時身體轉正對著對方，打完再轉回側身', () => { expect(keyed(0, SWAT_KEYS.square)).toBe(0); expect(keyed(0.32, SWAT_KEYS.square)).toBe(1); expect(keyed(1, SWAT_KEYS.square)).toBe(0) })
    and('被打的那隻在打中那一刻才縮', () => {
      expect(keyed(SWAT_HIT - 0.03, SWAT_KEYS.flinch)).toBe(0)
      expect(keyed(0.5, SWAT_KEYS.flinch)).toBe(1)
    })
  })
  scenario('撲上去時腳離地，不在地上滑', ({ then, and }) => {
    then('往前移的那段都在空中', () => {
      let prev = pounceAt(0, true).fwd
      for (let u = STEP; u < POUNCE_S + 0.2; u += STEP) {
        const p = pounceAt(u, true)
        if (p.fwd - prev > 1e-6 && u < POUNCE_S - 0.02) expect(p.up).toBeGreaterThan(0)
        prev = p.fwd
      }
    })
    and('先蹲低蓄力，再跳', () => { expect(pounceAt(POUNCE.gather, true).gather).toBeCloseTo(1, 5); expect(pounceAt(POUNCE.gather, true).fwd).toBe(0) })
    and('落地時已經立起來', () => expect(pounceAt(POUNCE_S, true).rear).toBeGreaterThan(0.85))
    and('被撲的那隻只小跳一下迎上去', () => expect(Math.max(...Array.from({ length: 30 }, (_, i) => pounceAt(i * STEP, false).up))).toBeLessThan(POUNCE.high / 2))
  })
  scenario('扭打時出拳快出慢收、間隔不規則，兩隻各打各的', ({ then, and }) => {
    const starts = (seed: number) => {
      const s: number[] = []
      let last = -1
      for (let t = 0; t < 3; t += 0.005) { const b = blowAt(seed, t); if (b.i >= 0 && b.i !== last) { s.push(t); last = b.i } }
      return s
    }
    then('一秒打個三到五下，間隔不一樣', () => {
      const s = starts(0.25), gaps = s.slice(1).map((x, i) => x - s[i])
      expect(s.length).toBeGreaterThanOrEqual(9)
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.04)
    })
    and('出拳比收拳快', () => {
      let out = 0
      for (let k = 0; k <= 1; k += 0.01) if (blowReach(k) > 0 && k < BLOW.out) out++
      expect(out / 100).toBeLessThan(0.5)
      expect(blowReach(BLOW.out)).toBe(1)
    })
    and('兩隻的出拳時間不一樣', () => expect(starts(0.25).slice(0, 4)).not.toEqual(starts(0.71).slice(0, 4)))
  })
  scenario('打完甩甩頭；後起身的那隻晚一點才站起來', ({ then, and }) => {
    then('甩頭左右來回、越甩越小，甩完就停', () => {
      const xs = Array.from({ length: 33 }, (_, i) => headShake(i * STEP))
      let flips = 0
      for (let i = 1; i < xs.length; i++) if (Math.sign(xs[i]) !== Math.sign(xs[i - 1]) && xs[i] !== 0) flips++
      expect(flips).toBeGreaterThanOrEqual(4)
      expect(headShake(SHAKE_S + 0.01)).toBe(0)
    })
    and('晚 0.15～0.45 秒', () => { for (const s of [0, 0.3, 0.6, 0.99]) { expect(riseAfter(s)).toBeGreaterThanOrEqual(0.15); expect(riseAfter(s)).toBeLessThanOrEqual(0.45) } })
    and('同一隻貓的節奏每次都一樣（重播、重新整理不會變）', () => expect(hash01(0.5, 7)).toBe(hash01(0.5, 7)))
  })
  scenario('原地轉身時，著地的前腳留在原地，轉過一點才抬起來踏回肩膀下', ({ given, when, then, and }) => {
    const run = (turn: number, secs: number, held = -1, [w, z]: readonly [number, number] = YAW_SPRING.fight, lead = 9) => {
      const s = newSteps(), o = newPawOut(), sp = { x: 0, v: 0 }
      let yaw = 0, v = 0, slid = 0, both = 0, maxUp = 0, drawnIn = 0
      const log: { yaw: number; dev: [number, number]; lift: [number, number] }[] = []
      for (let t = 0; t < secs; t += STEP) {
        springStep(sp, yaw, v, yaw + Math.max(-lead, Math.min(lead, turn - yaw)), w, z, STEP)
        const y0 = yaw
        yaw = sp.x; v = sp.v
        const before: [number, number] = [y0 - o.dev[0], y0 - o.dev[1]], up0: [number, number] = [o.lift[0], o.lift[1]]
        stepPaws(s, yaw, STEP, held, o)
        for (let j = 0; j < 2; j++) if (up0[j] === 0 && o.lift[j] === 0) slid += Math.abs((yaw - o.dev[j]) - before[j])
        if (o.lift[0] > 0 && o.lift[1] > 0) both++
        maxUp = Math.max(maxUp, o.lift[0], o.lift[1])
        // (how far in under it either's been drawn: its left by a turn to its left, its right by one to its right)
        drawnIn = Math.max(drawnIn, o.dev[0], -o.dev[1])
        log.push({ yaw, dev: [o.dev[0], o.dev[1]], lift: [o.lift[0], o.lift[1]] })
      }
      return { slid, both, maxUp, log, o, drawnIn, yaw }
    }
    given('一隻貓原地轉身 0.7 弧度（對峙時轉成側身的那一下）', () => {})
    when('一格一格轉過去', () => {})
    then('一次只抬一隻前腳，有抬起來', () => {
      const r = run(0.7, 2)
      expect(r.both).toBe(0)
      expect(r.maxUp).toBeGreaterThan(0.9)
    })
    and('著地的前腳幾乎不滑（滑過的角度不到轉身的一成；站著等、瞪的時候轉身也一樣）', () => {
      expect(run(0.7, 2).slid).toBeLessThan(0.07 * 2)
      expect(run(0.7, 2, -1, YAW_SPRING.stand).slid).toBeLessThan(0.07 * 2)
    })
    and('轉完、站定以後兩隻前腳都回到肩膀下', () => {
      const r = run(0.7, 2)
      expect(Math.abs(r.o.dev[0])).toBeLessThanOrEqual(PAW_STEP.settle + 1e-9)
      expect(Math.abs(r.o.dev[1])).toBeLessThanOrEqual(PAW_STEP.settle + 1e-9)
    })
    and('轉身時內側的前腳不會被拖到另一隻底下（往內最多 inMax；兩個方向、原地回頭都一樣）', () => {
      for (const r of [run(0.7, 2), run(-0.7, 2), run(Math.PI, 5, -1, YAW_SPRING.stand, ROUND_LEAD)]) {
        expect(r.drawnIn).toBeLessThanOrEqual(PAW_STEP.inMax + 1e-9)
        expect(r.both).toBe(0)
      }
    })
    and('原地回頭（轉半圈）幾秒內轉完，著地的前腳滑過的不到轉身的 5%', () => {
      const r = run(Math.PI, 5, -1, YAW_SPRING.stand, ROUND_LEAD)
      expect(Math.abs(Math.PI - r.yaw)).toBeLessThan(0.05)
      expect(r.slid).toBeLessThan(0.05 * 2 * Math.PI)
    })
    and('出爪的那隻不踏步、不往外撇', () => {
      const r = run(0.7, 2, 0)
      expect(r.log.every((x) => x.lift[0] === 0 && x.dev[0] === 0)).toBe(true)
    })
    and('離開原地時前腳慢慢回到肩膀下，不會一格跳回去', () => {
      const s = newSteps(), o = newPawOut()
      o.dev[0] = 0.2
      restPaws(s, STEP, o)
      expect(o.dev[0]).toBeGreaterThan(0.16)
      for (let i = 0; i < 30; i++) restPaws(s, STEP, o)
      expect(o.dev[0]).toBeLessThan(0.01)
    })
  })
})
