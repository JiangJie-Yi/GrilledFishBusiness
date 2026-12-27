import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bedStick, crateStick, settleBed, type Lay } from '@/game/kitchen/coalPile'
import { RED, heatNow, isRed, kindleStep, litOf, litShare, quench, touchesOf, type Along, type Flame, type Kin, type Touch } from '@/game/kitchen/kindle'

/** a bed laid as the game lays one (the same sticks every time): `n` more on what's there */
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const lay = (n: number, bed: Lay[] = []): Lay[] => {
  for (let i = 0; i < n; i++) {
    const s = crateStick(rnd, bed.length), at = bedStick(bed, rnd, 0, 0, s)
    if (!at) break
    bed.push({ x: at.x, z: at.z, yaw: at.yaw, y: at.rest.y, slope: at.rest.slope, half: s.half, r: s.r, slot: at.slot })
    if (at.lifts) bed = settleBed(bed, 0, 0)
  }
  return bed
}
const kin = (l: Lay, h = 0): Kin => ({ along: [h, h, h], x: l.x, z: l.z, yaw: l.yaw, half: l.half })
/** the sticks left to themselves (or under the flame) `s` seconds, in the frames a game draws */
const wait = (kins: Kin[], touches: Touch[], s: number, flame: Flame | null = null, out = false) => { for (let t = 0; t < s - 1e-6; t += 1 / 30) kindleStep(kins, touches, flame, 1 / 30, out) }
/** the one nearest the bed's middle */
const middleOf = (kins: Kin[]) => {
  const x = kins.reduce((a, k) => a + k.x, 0) / kins.length, z = kins.reduce((a, k) => a + k.z, 0) / kins.length
  return kins.reduce((a, k) => (Math.hypot(k.x - x, k.z - z) < Math.hypot(a.x - x, a.z - z) ? k : a))
}
/** one lying along x at (x, z), flat on the ash */
const flat = (x: number, z: number, yaw = 0): Lay => ({ x, z, yaw, y: 0.05, slope: 0 })

// (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」)
feature('木炭要有火才會燃：噴燈照到，或碰到已經燒紅的炭（第 1943 項）', () => {
  scenario('冷爐放炭，不點火就一直是黑的，火力是 0', ({ given, when, then, and }) => {
    given('冷的爐子，放下一把炭（7 支）', (w) => { seed = 7; const bed = lay(7); w.kins = bed.map((l) => kin(l)); w.touch = touchesOf(w.kins, bed) })
    when('放著 10 分鐘，沒有人拿噴燈', (w) => { wait(w.kins, w.touch, 600) })
    then('每一支都還是黑的、冷的', (w) => { for (const k of w.kins as Kin[]) expect(k.along).toEqual([0, 0, 0]) })
    and('爐子的火力是 0，不管上面放了多少炭', (w) => { expect(heatNow(0.54, litShare(w.kins))).toBe(0) })
  })

  scenario('噴燈照到哪裡，哪裡先紅', ({ given, when, then, and }) => {
    given('冷爐上並排兩支炭，隔著半個手掌，沒有碰到', (w) => {
      const bed = [flat(0, 0), flat(0, 0.16)]
      w.a = kin(bed[0]); w.b = kin(bed[1]); w.kins = [w.a, w.b]; w.touch = touchesOf(w.kins, bed)
    })
    when('噴燈照第一支的頭 1.5 秒', (w) => { wait(w.kins, w.touch, 1.5, { x: 0.12, z: -0.05 }) })
    then('火照到的那一頭紅了', (w) => { expect(w.a.along[2]).toBeGreaterThan(RED) })
    and('同一支的另一頭還是黑的', (w) => { expect(w.a.along[0]).toBeLessThan(0.05) })
    and('旁邊那支沒照到，也還是黑的', (w) => { expect(isRed(w.b.along)).toBe(false) })
  })

  scenario('紅了一頭，會自己慢慢燒到另一頭', ({ given, when, then, and }) => {
    given('一支炭，一頭已經紅了，噴燈拿開', (w) => { const bed = [flat(0, 0)]; w.a = { ...kin(bed[0]), along: [0, 0, 0.6] as Along }; w.touch = [] })
    when('等它燒，記下三個地方各在第幾秒紅', (w) => {
      w.at = [Infinity, Infinity, 0]
      for (let t = 0; t < 60; t += 1 / 30) { kindleStep([w.a], [], null, 1 / 30); for (const p of [0, 1]) if (w.at[p] === Infinity && w.a.along[p] >= RED) w.at[p] = t }
    })
    then('中間先紅，另一頭後紅（一節一節過去，不是整支一起）', (w) => { expect(w.at[1]).toBeLessThan(w.at[0]); expect(w.at[0]).toBeLessThan(25) })
    and('中間那節也要好幾秒，看得到它在走', (w) => { expect(w.at[1]).toBeGreaterThan(2) })
    and('最後整支都紅', (w) => { expect(litOf(w.a.along)).toBeGreaterThan(0.95) })
  })

  scenario('新炭碰到燒紅的炭，從接觸的那一頭開始紅', ({ given, when, then, and }) => {
    given('一支燒紅的炭，一支新炭的頭架在它上面', (w) => {
      const red = flat(0, 0), fresh: Lay = { x: -0.11, z: 0, yaw: 0, y: 0.05 + 0.064, slope: 0 }
      red.yaw = Math.PI / 2
      w.red = { ...kin(red), along: [1, 1, 1] as Along }; w.new = kin(fresh); w.kins = [w.red, w.new]; w.touch = touchesOf(w.kins, [red, fresh])
    })
    when('過了 8 秒', (w) => { wait(w.kins, w.touch, 8) })
    then('碰到的那一頭比遠的那一頭熱得多', (w) => { expect(w.touch.length).toBe(1); expect(w.new.along[2]).toBeGreaterThan(w.new.along[0] + 0.3) })
    and('再過 20 秒，整支都紅了', (w) => { wait(w.kins, w.touch, 20); expect(isRed(w.new.along)).toBe(true); expect(w.new.along[0]).toBeGreaterThan(RED) })
  })

  scenario('沒有碰到就不會燃：隔著一個手掌的炭，旁邊燒得再旺也是黑的', ({ given, when, then }) => {
    given('一支燒紅的炭，十公分外一支新的', (w) => {
      const bed = [flat(0, 0), flat(0, 0.1 + 0.064)]
      w.new = kin(bed[1]); w.kins = [{ ...kin(bed[0]), along: [1, 1, 1] as Along }, w.new]; w.touch = touchesOf(w.kins, bed)
    })
    when('過了 5 分鐘', (w) => { wait(w.kins, w.touch, 300) })
    then('新的那支還是黑的', (w) => { expect(w.new.along).toEqual([0, 0, 0]) })
  })

  scenario('噴燈一晃而過，還沒紅就拿開：又涼回去', ({ given, when, then, and }) => {
    given('一支黑的炭', (w) => { w.a = kin(flat(0, 0)) })
    when('噴燈照 0.6 秒就拿開', (w) => { wait([w.a], [], 0.6, { x: 0, z: 0 }); w.was = w.a.along[1] })
    then('熱了一點，但沒有紅', (w) => { expect(w.was).toBeGreaterThan(0.1); expect(isRed(w.a.along)).toBe(false) })
    and('10 秒後涼透，還是黑的', (w) => { wait([w.a], [], 10); expect(w.a.along).toEqual([0, 0, 0]) })
  })

  for (const n of [7, 12, 20]) {
    scenario(`冷爐 ${n} 支炭，噴燈照中間 4 秒，整床自己燒起來`, ({ given, when, then, and }) => {
      given(`照遊戲的排法放 ${n} 支`, (w) => { seed = 100 + n; const bed = lay(n); w.kins = bed.map((l) => kin(l)); w.touch = touchesOf(w.kins, bed) })
      when('噴燈照最中間那支 4 秒', (w) => { const m = middleOf(w.kins); wait(w.kins, w.touch, 4, { x: m.x, z: m.z }); w.four = litShare(w.kins) })
      then('當下只有中間紅，外圍還是黑的', (w) => { expect((w.kins as Kin[]).some((k) => isRed(k.along))).toBe(true); expect(w.four).toBeLessThan(0.75) })
      and('30 秒內九成都燒起來了', (w) => { wait(w.kins, w.touch, 26); expect(litShare(w.kins)).toBeGreaterThan(0.9) })
    })
  }

  scenario('營業中加炭：放在紅炭上自己引燃，不用再點', ({ given, when, then, and }) => {
    given('一床燒紅的炭（14 支），再放 6 支新的', (w) => {
      seed = 31
      let bed = lay(14)
      const old = new Map(bed.map((l) => [l.slot, kin(l, 1)]))
      bed = lay(6, bed)
      w.kins = bed.map((l) => old.get(l.slot) ?? kin(l)); w.new = (w.kins as Kin[]).filter((k) => k.along[0] === 0); w.touch = touchesOf(w.kins, bed)
    })
    when('剛放下去的時候', (w) => { w.first = litShare(w.kins) })
    then('新的是黑的，火力跟著低一點', (w) => { expect(w.new.length).toBe(6); expect(w.first).toBeLessThan(0.75) })
    and('一分鐘內新的都燒起來，沒有一支一直是黑的', (w) => { wait(w.kins, w.touch, 60); for (const k of w.new as Kin[]) expect(isRed(k.along)).toBe(true) })
  })

  scenario('打烊蓋熄：炭涼下來變黑，隔天要重新點', ({ given, when, then, and }) => {
    given('一床燒紅的炭', (w) => { seed = 11; const bed = lay(10); w.kins = bed.map((l) => kin(l, 1)); w.touch = touchesOf(w.kins, bed) })
    when('蓋熄 40 秒', (w) => { wait(w.kins, w.touch, 40, null, true) })
    then('每一支都涼了，火力 0', (w) => { expect(litShare(w.kins)).toBe(0) })
    and('隔天沒人點火，放再久也不會自己起來', (w) => { wait(w.kins, w.touch, 600); expect(litShare(w.kins)).toBe(0) })
  })

  scenario('潑水在炭上：潑到的那一片黑掉，邊上的還紅，會再把它們引回來', ({ given, when, then, and }) => {
    given('一床燒紅的炭（14 支）', (w) => { seed = 21; const bed = lay(14); w.kins = bed.map((l) => kin(l, 1)); w.touch = touchesOf(w.kins, bed) })
    when('一瓢水潑在中間', (w) => { quench(w.kins, 0, 0, 0.16, 1); w.after = litShare(w.kins) })
    then('火力掉下來，但沒有全熄', (w) => { expect(w.after).toBeLessThan(0.85); expect(w.after).toBeGreaterThan(0.2) })
    and('半分鐘後燒回來', (w) => { wait(w.kins, w.touch, 30); expect(litShare(w.kins)).toBeGreaterThan(0.95) })
  })

  scenario('火力由每一支炭算出來：快要變成灰的那幾支不算', ({ given, then, and }) => {
    given('四支算在火裡的炭，兩支紅、兩支黑，另外兩支已經燒完在變灰', (w) => {
      const one = (h: number, held: boolean) => ({ ...kin(flat(0, 0), h), held })
      w.sticks = [one(1, true), one(1, true), one(0, true), one(0, true), one(1, false), one(1, false)]
    })
    then('只有一半在燒：火力是炭床的一半', (w) => { expect(litShare(w.sticks)).toBeCloseTo(0.5); expect(heatNow(0.6, litShare(w.sticks))).toBeCloseTo(0.3) })
    and('爐子空的：0', () => { expect(litShare([])).toBe(0) })
  })
})
