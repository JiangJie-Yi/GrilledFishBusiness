import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GLIDE, endGlide, haltGlide, newGlide, pushGlide, stepGlide, stopGlide, wheelPx, type Glide } from '@/scene/interact/zoomGlide'

// (item 1809, the owner's 「縮放帶點物理，像是mac滑鼠滾軸那樣的感覺，微微的力道要控制好，符合feedback」)
const NEAR = 2, FAR = 40
/** turned as `at` says ([seconds, px]), at `fps`: how far off it stands at each frame */
function run(at: [number, number][], fps = 60, from = 30, secs = 3, g: Glide = newGlide()) {
  const l: [number, number][] = [[0, from]]
  let d = from, k = 0
  for (let f = 1; f <= secs * fps; f++) {
    const t = f / fps
    while (k < at.length && at[k][0] < t) pushGlide(g, at[k++][1])
    if (g.on) d = stepGlide(g, d, NEAR, FAR, 1 / fps)
    l.push([t, d])
  }
  return l
}
const end = (l: [number, number][]) => l[l.length - 1][1]
const when = (l: [number, number][], share: number) => l.find(([, d]) => Math.abs(Math.log(d / l[0][1])) >= share * Math.abs(Math.log(end(l) / l[0][1])))![0]
const notches = (n: number, every: number, dy = -100): [number, number][] => Array.from({ length: n }, (_, i) => [i * every, dy])

feature('滾輪縮放帶一點慣性（第 1809 項）', () => {
  scenario('推一格：馬上動、滑一小段、輕輕停住', ({ when: act, then, and }) => {
    act('從 30 公尺往前推一格', (w) => { w.l = run([[0, -100]]) })
    then('近了 11% 左右', (w) => { expect(1 - end(w.l) / 30).toBeGreaterThan(0.1); expect(1 - end(w.l) / 30).toBeLessThan(0.12) })
    and('0.05 秒內就看得到動（走了一成以上）', (w) => { expect(when(w.l, 0.1)).toBeLessThanOrEqual(0.07) })
    and('半秒多一點走完九成，一秒半內停下', (w) => {
      expect(when(w.l, 0.9)).toBeGreaterThan(0.4)
      expect(when(w.l, 0.9)).toBeLessThan(0.62)
      expect(w.l.find(([t]: [number, number]) => t >= 1.5)[1]).toBeCloseTo(end(w.l), 3)
    })
    and('一路只往前，不回彈也不抖', (w) => { for (let i = 1; i < w.l.length; i++) expect(w.l[i][1]).toBeLessThanOrEqual(w.l[i - 1][1] + 1e-9) })
  })
  scenario('連著快推，比一格一格慢慢推走得遠；但不會衝過頭', ({ when: act, then }) => {
    act('推五格：快的隔 0.045 秒，慢的隔 1 秒', (w) => { w.fast = Math.log(30 / end(run(notches(5, 0.045)))); w.slow = Math.log(30 / end(run(notches(5, 1), 60, 30, 7))) })
    then('快推多走一到五成', (w) => { expect(w.fast / w.slow).toBeGreaterThan(1.1); expect(w.fast / w.slow).toBeLessThan(1.5) })
  })
  scenario('滑到一半往回推：先煞住，馬上往回走', ({ when: act, then }) => {
    act('快推四格，0.25 秒後往回推一格', (w) => { w.l = run([...notches(4, 0.045), [0.25, 100]]) })
    then('0.05 秒後就在往回走', (w) => { const at = (t: number) => w.l.find((p: [number, number]) => p[0] >= t)[1]; expect(at(0.42)).toBeGreaterThan(at(0.32)) })
  })
  scenario('推到底：微微超過一點點就回來，停在底', ({ when: act, then, and }) => {
    act('離最近處不遠時猛推十格；離最遠處不遠時猛拉十格', (w) => { w.in = run(notches(10, 0.04), 60, 2.6); w.out = run(notches(10, 0.04, 100), 60, 34) })
    then('最多超過 5%', (w) => {
      expect(Math.min(...w.in.map((p: [number, number]) => p[1]))).toBeGreaterThanOrEqual(NEAR * Math.exp(-GLIDE.give) - 1e-9)
      expect(Math.min(...w.in.map((p: [number, number]) => p[1]))).toBeLessThan(NEAR * 0.995)
      expect(Math.max(...w.out.map((p: [number, number]) => p[1]))).toBeLessThanOrEqual(FAR * Math.exp(GLIDE.give) + 1e-9)
    })
    and('最後剛好停在底', (w) => { expect(end(w.in)).toBeCloseTo(NEAR, 2); expect(end(w.out)).toBeCloseTo(FAR, 1) })
  })
  scenario('每秒 20 格跟 144 格，走的一樣遠', ({ then }) => {
    then('差不到 1%', () => { for (const at of [notches(1, 0), notches(5, 0.06)]) expect(end(run(at, 20)) / end(run(at, 144))).toBeCloseTo(1, 2) })
  })
  scenario('按下滑鼠就停；要求減少動態的人一次到位', ({ then, and }) => {
    then('停住就不再走', () => { const g = newGlide(); pushGlide(g, -300); stepGlide(g, 30, NEAR, FAR, 0.05); stopGlide(g); expect(g.on).toBe(false); expect(stepGlide(g, 25, NEAR, FAR, 0.1)).toBeCloseTo(25, 6) })
    and('在超過底的那一點點時按下去：不停在外面，照樣彈回底', () => {
      const g = newGlide()
      let d = NEAR * 0.97
      haltGlide(g, d, NEAR, FAR)
      for (let i = 0; i < 90 && g.on; i++) d = stepGlide(g, d, NEAR, FAR, 1 / 60)
      expect(d).toBeCloseTo(NEAR, 3)
    })
    and('一次到位也不超過底', () => { const g = newGlide(); pushGlide(g, -5000); expect(endGlide(g, 30, NEAR, FAR)).toBeCloseTo(NEAR, 6); expect(g.on).toBe(false) })
  })
  scenario('滑鼠的一格不管系統怎麼設都一樣；觸控板照手指動多少算多少', ({ then, and }) => {
    then('滑鼠一格（wheelDeltaY 120 的倍數）都是 100', () => {
      expect(wheelPx({ deltaY: -66.7, deltaMode: 0, wheelDeltaY: 120 })).toBe(-100)
      expect(wheelPx({ deltaY: 3, deltaMode: 1, wheelDeltaY: -120 })).toBe(100)
      expect(wheelPx({ deltaY: -200, deltaMode: 0, wheelDeltaY: 240 })).toBe(-200)
    })
    and('觸控板的小步照原來的', () => { expect(wheelPx({ deltaY: -7.5, deltaMode: 0, wheelDeltaY: 22 })).toBe(-7.5) })
  })
})
