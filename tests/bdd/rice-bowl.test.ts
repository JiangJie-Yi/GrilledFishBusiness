import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DIP, dipAt, KEPT, keptAt, newPour, newScoop, POUR, pourAt, scoopAt, type Dip, type Pour, type Scoop } from '@/game/staff/riceBowl'
import { SCOOP_S, WASH_S } from '@/game/kitchen/rice'

const DT = 1 / 60
/** from `a` to `b` seconds, frame by frame */
const frames = <T,>(a: number, b: number, at: (t: number) => T): (T & { t: number })[] => {
  const out: (T & { t: number })[] = []
  for (let t = a; t <= b + 1e-9; t += DT) out.push({ ...at(t), t })
  return out
}

feature('煮飯：舀米、洗米、倒進電鍋，木盆一直在手上（第 1829 項）', () => {
  scenario('在米袋前舀一盆米', ({ given, when, then, and }) => {
    const w = { scoop: [] as (Scoop & { t: number })[] }
    given('三廚拿著空的木盆站在打開的米袋前面', () => {})
    when('舀一次', () => { w.scoop = frames(0, SCOOP_S, (t) => scoopAt(t, newScoop())) })
    then('木盆先到米的上面、朝前斜著切下去，不是平平地沉進去', () => {
      const cut = w.scoop.find((x) => x.down > 0.3)!
      expect(cut.over).toBeGreaterThan(0.9); expect(cut.tip).toBeGreaterThan(0.9)
      expect(w.scoop[0].full).toBe(0)
    })
    and('在米裡才裝滿，離開米以後才轉平，拿起來的時候是滿的', () => {
      const first = w.scoop.find((x) => x.full > 0.05)!, level = w.scoop.find((x) => x.t > 0.7 && x.tip < 0.3)!
      expect(first.down).toBeGreaterThan(0.7)
      expect(level.down).toBeLessThan(0.05); expect(level.full).toBe(1)
    })
    and('另一隻手離開木盆去扶袋口，轉身以前兩隻手都回到木盆上', () => {
      expect(Math.max(...w.scoop.map((x) => x.open))).toBe(1)
      const last = w.scoop.at(-1)!
      expect(last.open).toBe(0); expect(last.over).toBe(0); expect(last.down).toBe(0)
    })
  })
  scenario('在水槽裡洗米', ({ given, when, then }) => {
    const w = { dip: [] as (Dip & { t: number })[] }
    given('木盆拿到水槽上面', () => {})
    when('洗完一盆', () => { w.dip = frames(0, WASH_S, (t) => dipAt(t, WASH_S, { out: 0, down: 0 })) })
    then('先移到水槽中間才放下去，先拿起來才移回身前，不從水槽的前緣穿過去', () => {
      for (const x of w.dip) if (x.down > 0.35) expect(x.out).toBeGreaterThan(0.75)
      expect(w.dip[0]).toMatchObject({ out: 0, down: 0 }); expect(w.dip.at(-1)!.out).toBeCloseTo(0, 5); expect(w.dip.at(-1)!.down).toBe(0)
      expect(w.dip.filter((x) => x.down === 1).length * DT).toBeGreaterThan(WASH_S - 2 * (DIP.late + DIP.down) - 0.1)
    })
  })
  scenario('倒進電鍋', ({ given, when, then, and }) => {
    const w = { pour: [] as (Pour & { t: number })[] }
    given('洗好的米拿到電鍋前面，鍋蓋蓋著', () => { expect(pourAt(-POUR.lead - 0.1, newPour())).toMatchObject({ knob: 0, lid: 0, over: 0, tip: 0, full: 1 }) })
    when('倒進去', () => { w.pour = frames(-POUR.lead, POUR.s, (t) => pourAt(t, newPour())) })
    then('手先握到鍋蓋的把手，鍋蓋才打開', () => {
      const opening = w.pour.find((x) => x.lid > 0.01)!
      expect(opening.knob).toBeGreaterThan(0.95)
    })
    and('鍋蓋打開了才倒，米倒完了才蓋回去', () => {
      const out = w.pour.find((x) => x.full < 0.95)!, shutting = w.pour.find((x) => x.t > 0.4 && x.lid < 0.99)!
      expect(out.lid).toBeGreaterThan(0.95); expect(out.tip).toBeGreaterThan(0.1)
      expect(shutting.full).toBe(0); expect(shutting.tip).toBeLessThan(0.3)
    })
    and('轉身離開的時候鍋蓋已經蓋好、兩隻手都在空的木盆上', () => { expect(w.pour.at(-1)!).toMatchObject({ lid: 0, over: 0, tip: 0, full: 0 }); expect(w.pour.at(-1)!.knob).toBeLessThan(0.05) })
  })
  scenario('木盆從哪裡來、收到哪裡', ({ given, when, then, and }) => {
    given('木盆平常收在自己位置的檯面下', () => { expect(keptAt('toSack', 0, 2)).toBe(1) })
    when('出發去舀米', () => {})
    then('走出去的時候從檯面下拿上來', () => { expect(keptAt('toSack', KEPT.up, 1)).toBe(0) })
    and('倒完米拿著空的木盆走回來，走到位置才收回檯面下，不是在電鍋前面消失', () => {
      expect(keptAt('home', 0, 1)).toBe(0); expect(keptAt('home', 0.9, 0.05)).toBeGreaterThan(0); expect(keptAt('settle', KEPT.after, 0)).toBe(1)
      for (const p of ['scoopRaw', 'toSink', 'wash', 'toKama', 'load'] as const) expect(keptAt(p, 0.3, 0.5)).toBe(0)
    })
  })
})
