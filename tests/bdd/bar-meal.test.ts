import { expect } from 'vitest'
import { BITES, beatAt, crewCourse, hadOf, helped, hisCourse, hisWith, lasts, mouthful, sipOf, type MealBeat, type Mouthful, type Sip } from '@/game/staff/mealBeats'
import { BAR, mealPose, type Tips } from '@/game/staff/mealPose'
import { newPose } from '@/game/staff/poseKit'
import { feature, scenario } from './bdd'

const beat = (): MealBeat => ({ is: 'wait', k: 0, n: 0 }), bite = (): Mouthful => ({ near: 0, dip: 0, has: false, took: false, chew: 0 })
const tips = (): Tips => ({ x: 0, y: 0, z: 0, out: 0, has: false })
/** what it goes through, one after another */
const through = (c: ReturnType<typeof hisCourse>) => { const all: string[] = []; for (let t = 0; t < lasts(c) + 0.2; t += 0.05) { const b = beatAt(c, t, beat()); const w = b.is === 'bite' ? `bite${b.n}` : b.is; if (all[all.length - 1] !== w) all.push(w) } return all }

feature('特殊的魚在吧台上吃（第 2032 項）', () => {
  scenario('老闆自己吃：先合掌，一口一口吃，中間抿兩口酒，吃完再合掌', ({ given, when, then, and }) => {
    given('烤好的魚放到他面前', () => {})
    when('他開始吃', (w) => { w.all = through(hisCourse()) })
    then('合掌、六口、第二與第四口後各抿一口、再合掌', (w) => { expect(w.all).toEqual(['pray', 'bite0', 'bite1', 'sip', 'bite2', 'bite3', 'sip', 'bite4', 'bite5', 'thanks', 'done']) })
    and('整段看得完：十五到二十五秒', () => { const s = lasts(hisCourse()); expect(s).toBeGreaterThan(15); expect(s).toBeLessThan(25) })
  })
  scenario('犒賞員工：每人先分到一份，一起合掌，各吃各的，一起吃完', ({ given, when, then, and }) => {
    given('四個人圍過來坐好', (w) => { w.crew = [0, 0.3, 0.7, 1].map((seed) => crewCourse(4, seed)) })
    when('魚一份一份分到小碟子', (w) => { w.at = helped(4) })
    then('分完以前沒有人先動筷子', (w) => { for (const c of w.crew) for (let t = 0; t < w.at; t += 0.1) expect(beatAt(c, t, beat()).is).toBe('wait') })
    and('同一刻合掌開動', (w) => { for (const c of w.crew) { expect(beatAt(c, w.at + 0.02, beat()).is).toBe('pray') } })
    and('同一刻吃完、合掌道謝', (w) => { const ends = w.crew.map(lasts); for (const e of ends) expect(e).toBeCloseTo(ends[0], 6); for (const c of w.crew) expect(beatAt(c, ends[0] - 0.5, beat()).is).toBe('thanks') })
    and('老闆跟他們一起開動、一起吃完', (w) => { const c = hisWith(4); expect(beatAt(c, w.at + 0.02, beat()).is).toBe('pray'); expect(lasts(c)).toBeCloseTo(lasts(w.crew[0]), 6) })
  })
  scenario('一口的樣子：夾起來、送到嘴邊、放進去才嚼', ({ given, when, then, and }) => {
    given('一口從頭到尾', (w) => { w.ks = Array.from({ length: 101 }, (_, i) => mouthful(i / 100, bite())).map((m) => ({ ...m })) })
    when('筷子一動', () => {})
    then('夾到以前筷子尖沒有東西', (w) => { expect(w.ks.slice(0, 20).some((m: Mouthful) => m.has)).toBe(false) })
    and('有東西的時候才往嘴邊送，到嘴邊才不見', (w) => { const had = w.ks.filter((m: Mouthful) => m.has); expect(had.length).toBeGreaterThan(20); expect(had[had.length - 1].near).toBeGreaterThan(0.97) })
    and('嘴裡有東西才嚼', (w) => { for (const m of w.ks) if (m.has) expect(m.chew).toBe(0) })
    and('頭尾都回到碟子上方，一口接一口不會跳', (w) => { expect(w.ks[0].near).toBeCloseTo(0, 5); expect(w.ks[100].near).toBeCloseTo(0, 5); expect(w.ks[0].dip).toBeCloseTo(w.ks[100].dip, 5) })
    and('抿酒：杯子到嘴邊頭才往後', () => { const s: Sip = { reach: 0, up: 0, back: 0 }; for (let k = 0; k <= 1; k += 0.01) { sipOf(k, s); if (s.back > 0.05) expect(s.up).toBeGreaterThan(0.95) } })
  })
  scenario('魚越吃越少，最後吃完', ({ given, when, then, and }) => {
    given('老闆一個人，或帶著四個員工', () => {})
    when('一口一口、一份一份拿走', () => {})
    then('一個人：六口剛好吃完，每口少一點', () => { let was = 0; for (let n = 1; n <= BITES.his; n++) { const h = hadOf(n, 0, 0); expect(h).toBeGreaterThan(was); was = h } expect(was).toBe(1) })
    and('四個人：分完還留老闆的，最後也吃完', () => { expect(hadOf(0, 4, 4)).toBeLessThan(0.75); expect(hadOf(BITES.with, 4, 4)).toBe(1) })
  })
  scenario('員工坐在吧台前的姿勢：手與筷子不會跳、不會伸進桌面', ({ given, when, then, and }) => {
    given('一個人從坐好到吃完', (w) => {
      const c = crewCourse(3, 0.4), pose = newPose(), tip = tips()
      w.shots = []
      for (let t = 0; t < lasts(c); t += 1 / 60) { mealPose(pose, { beat: beatAt(c, t, beat()), t, laid: 1, seed: 0.4 }, tip); w.shots.push({ ...tip, lx: pose.l.x, ly: pose.l.y, lz: pose.l.z, is: beatAt(c, t, beat()).is }) }
    })
    when('每秒六十格看他的手', () => {})
    then('筷子尖不會戳進桌面', (w) => { for (const s of w.shots) if (s.out) expect(s.y).toBeGreaterThan(BAR.top + 0.01) })
    and('同一個動作裡，手一格不會跳超過 6 公分', (w) => {
      for (let i = 1; i < w.shots.length; i++) { const a = w.shots[i - 1], b = w.shots[i]; if (a.is === b.is) expect(Math.hypot(a.lx - b.lx, a.ly - b.ly, a.lz - b.lz)).toBeLessThan(0.06) }
    })
    and('夾著東西時才送到嘴邊', (w) => { const up = w.shots.filter((s: { has: boolean; y: number }) => s.has && s.y > 0.6); expect(up.length).toBeGreaterThan(5) })
  })
})
