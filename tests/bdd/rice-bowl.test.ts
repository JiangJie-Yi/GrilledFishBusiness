import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DIP, dipAt, KEPT, keptAt, MEASURES, newPour, newScoop, POUR, pourAt, scoopAt, SCOOPS, sideAt, type Dip, type Pour, type Scoop } from '@/game/staff/riceBowl'
import { SCOOP_S, WASH_S } from '@/game/kitchen/rice'
import { endOf, startOf } from '@/game/staff/binRound'

const DT = 1 / 60
/** from `a` to `b` seconds, frame by frame */
const frames = <T,>(a: number, b: number, at: (t: number) => T): (T & { t: number })[] => {
  const out: (T & { t: number })[] = []
  for (let t = a; t <= b + 1e-9; t += DT) out.push({ ...at(t), t })
  return out
}

feature('煮飯：舀米、洗米、倒進電鍋，木盆一直在手上（第 1829 項）', () => {
  // (item 1952, the owner's 「烹飪時會挖米桶的米」: out of the rice bin with a measure, where it was cut out of an open sack with the bowl)
  scenario('在米桶前量一鍋米（第 1952 項）', ({ given, when, then, and, but }) => {
    const w = { scoop: [] as (Scoop & { t: number })[] }
    given('三廚拿著空的木盆站在米桶前面，桶蓋蓋著、量杯掛在桶邊', () => { expect(scoopAt(0, newScoop())).toMatchObject({ lid: 0, handle: 0, cup: false, full: 0, taken: 0 }) })
    when('量完一鍋', () => { expect(endOf(SCOOPS)).toBe(SCOOP_S); w.scoop = frames(0, SCOOP_S, (t) => scoopAt(t, newScoop())) })
    then('先握住蓋子的把手才掀開，掀開了才去拿量杯', () => {
      expect(w.scoop.find((x) => x.lid > 0.02)!.handle).toBeGreaterThan(0.95)
      expect(w.scoop.find((x) => x.cup)!.lid).toBe(1); expect(w.scoop.find((x) => x.cup)!.hook).toBeGreaterThan(0.95)
    })
    and('舀三杯：每一杯都在米裡才裝滿、拿到木盆上面才倒', () => {
      expect(Math.max(...w.scoop.map((x) => x.nth)) + 1).toBe(MEASURES)
      for (let n = 0; n < MEASURES; n++) {
        const cup = w.scoop.filter((x) => x.nth === n && x.t > startOf(SCOOPS, 'dips') && x.t < startOf(SCOOPS, 'hang'))
        expect(cup.find((x) => x.load > 0.05)!.down).toBeGreaterThan(0.9)
        expect(cup.find((x) => x.tip > 0.2)!.over).toBeGreaterThan(0.95)
        for (const x of cup) if (x.down > 0.02) expect(x.over).toBe(0)
      }
    })
    and('桶裡先少、木盆才多，三杯剛好是一鍋', () => {
      for (const x of w.scoop) expect(x.taken).toBeGreaterThanOrEqual(x.full - 1e-9)
      expect(w.scoop.at(-1)!.full).toBe(1); expect(w.scoop.at(-1)!.taken).toBe(1)
    })
    and('量杯掛回去、蓋子蓋好，兩隻手回到木盆上才轉身', () => {
      expect(w.scoop.find((x) => x.t > 1 && !x.cup)!.work).toBe(0)
      expect(w.scoop.at(-1)!).toMatchObject({ lid: 0, cup: false, by: 0 })
      expect(sideAt('scoopRaw', SCOOP_S, 0)).toBe(1); expect(sideAt('toSink', 0, 2)).toBe(1); expect(sideAt('toSink', 0.4, 2)).toBe(0)
    })
    and('走到米桶以前木盆就移到左邊，不擋蓋子', () => { expect(sideAt('toSack', 1, 1)).toBe(0); expect(sideAt('toSack', 2, 0)).toBe(1) })
    and('手和量杯每一格都接得上', () => { for (const key of ['lid', 'handle', 'hook', 'work', 'down', 'cut', 'over', 'tip', 'by'] as const) for (let i = 1; i < w.scoop.length; i++) expect(Math.abs(w.scoop[i][key] - w.scoop[i - 1][key]), `${key} 在 ${w.scoop[i].t.toFixed(2)} 秒`).toBeLessThan(0.32) })
    but('不會拖太久：四秒多一點', () => { expect(SCOOP_S).toBeLessThan(4.5); expect(SCOOP_S).toBeGreaterThan(3) })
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
