import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BUNCH, bunchAt, newBunch, newRinse, rinseAt, type Bunch, type BunchPhase, type Rinse } from '@/game/staff/skewerBunch'
import { SKEWER_WASH_S } from '@/game/kitchen/skewers'

const DT = 1 / 60
type Seen = Bunch & { phase: BunchPhase; t: number; left: number }
/** a way of so long (s), or a job at a bucket, frame by frame */
const going = (phase: BunchPhase, s: number): Seen[] => {
  const out: Seen[] = []
  for (let t = 0; t <= s + 1e-9; t += DT) out.push({ ...bunchAt(phase, t, s - t, newBunch()), phase, t, left: s - t })
  return out
}

feature('拿鐵籤去洗、洗好放回去：整把握在手裡，從桶口直直進出（第 1829 項）', () => {
  scenario('從回收的木桶裡拿出來', ({ given, when, then, and }) => {
    const w = { way: [] as Seen[], take: [] as Seen[] }
    given('三廚或外場走到回收鐵籤的木桶前面', () => { w.way = going('toTray', 1) })
    when('伸手、握住、抽出來', () => { w.take = going('take', 0.6) })
    then('快走到的時候手先伸出去，桶子裡的鐵籤還沒有動', () => {
      expect(w.way[0].told).toBe(false); expect(w.way.at(-1)!.told).toBe(true)
      expect(w.way.some((x) => x.held)).toBe(false)
      expect(w.take.filter((x) => x.t < BUNCH.grip - DT).some((x) => x.held)).toBe(false)
    })
    and('握住以後在桶子上面直直往上抽，籤尖離開桶口以前不傾斜、也不往身上靠', () => {
      const held = w.take.filter((x) => x.held)
      expect(held[0].up).toBeLessThan(0.05)
      expect(held.every((x) => x.at === 1 && x.stood === 1)).toBe(true)
      for (let i = 1; i < held.length; i++) expect(held[i].up).toBeGreaterThanOrEqual(held[i - 1].up)
    })
    and('轉身離開的時候已經整把在桶口外面', () => { expect(w.take.at(-1)!.up).toBe(1) })
    and('走幾步才斜著拿在身前', () => {
      const off = going('toSink', 1.5)
      expect(off[0].stood).toBe(1); expect(off.at(-1)!.stood).toBe(0)
      expect(off.every((x) => x.held && x.at === 0)).toBe(true)
    })
  })
  scenario('洗好的放進乾淨的木桶', ({ given, when, then, and }) => {
    const w = { way: [] as Seen[], put: [] as Seen[] }
    given('洗好的鐵籤握在手上，走到乾淨鐵籤的木桶前面', () => { w.way = going('toHolder', 1.5) })
    when('放下去', () => { w.put = going('put', 0.5) })
    then('到的時候已經在身前立直', () => { expect(w.way[0].stood).toBe(0); expect(w.way.at(-1)!.stood).toBeCloseTo(1, 5) })
    and('先對準桶口才往下放，直直放到底才算進桶子', () => {
      for (const x of w.put) if (x.up < 1) expect(x.at).toBe(1)
      for (let i = 1; i < w.put.length; i++) expect(w.put[i].up).toBeLessThanOrEqual(w.put[i - 1].up)
      const last = w.put.filter((x) => x.held).at(-1)!
      expect(last.t).toBeGreaterThan(BUNCH.down - 2 * DT); expect(last.up).toBeLessThan(0.05)
    })
    and('手等鐵籤到底才放開', () => { expect(w.put.filter((x) => x.held).every((x) => x.told)).toBe(true); expect(w.put.at(-1)!.told).toBe(false) })
  })
  scenario('在水龍頭下搓洗', ({ given, when, then, and }) => {
    const w = { rinse: [] as (Rinse & { t: number })[] }
    given('整把拿到水槽前面', () => {})
    when('洗完一輪', () => { for (let t = 0; t <= SKEWER_WASH_S + 1e-9; t += DT) w.rinse.push({ ...rinseAt(t, newRinse()), t }) })
    then('先伸到水下，另一隻手才順著鐵籤來回搓，搓三次以上，最後一下從籤尖離開', () => {
      const under = w.rinse.filter((x) => x.at > 0.99), turns = under.filter((x, i) => i > 0 && i < under.length - 1 && x.along > under[i - 1].along && x.along >= under[i + 1].along)
      expect(w.rinse[0].at).toBe(0); expect(w.rinse.find((x) => x.along > 0.01)!.at).toBeGreaterThan(0.95)
      expect(turns.length).toBeGreaterThanOrEqual(3); expect(w.rinse.at(-1)!.along).toBeCloseTo(1, 5)
    })
    and('洗完收回身前、甩一下水，水槽上面都離開了才轉身；還在水龍頭下面的時候不往上甩', () => {
      expect(w.rinse.at(-1)!.at).toBeCloseTo(0, 2); expect(w.rinse.at(-1)!.shake).toBeCloseTo(0, 1)
      expect(Math.max(...w.rinse.map((x) => x.shake))).toBeGreaterThan(0.95)
      expect(w.rinse.filter((x) => x.at > 0.7).every((x) => x.shake < 0.01)).toBe(true)
    })
    and('手沒有一格跳過去', () => { for (let i = 1; i < w.rinse.length; i++) { expect(Math.abs(w.rinse[i].along - w.rinse[i - 1].along)).toBeLessThan(0.2); expect(Math.abs(w.rinse[i].at - w.rinse[i - 1].at)).toBeLessThan(0.1) } })
  })
  scenario('整趟下來，鐵籤一直在手裡', ({ given, then }) => {
    given('從握住到放進桶子', () => {})
    then('中間沒有一格是手空著、鐵籤自己在走', () => {
      for (const phase of ['toSink', 'wash', 'toHolder'] as const) expect(going(phase, 1.8).every((x) => x.held && x.told)).toBe(true)
    })
  })
})
