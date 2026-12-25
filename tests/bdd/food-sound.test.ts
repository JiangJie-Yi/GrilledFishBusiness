import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { bitesIn, bitten, CHEWS, CHEW_SHUT, chewFace, downAt, emptyMouth, feelOf, jawAt, lipsAt, munch, tasteBites, tasteLift, TASTE_S, type Bite, type Jaw } from '@/game/guests/chew'
import { biteWave, chewWave, cracklingWave, dripWave } from '@/shops/grill/sounds/foodWave'

const RATE = 32000
const rnd = () => { let s = 11; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const jaw = (): Jaw => ({ shut: 1, dip: 0, chewing: false })
/** a mouthful told on a sixtieth of a second at a time: when each beat came */
function meal(feel: Bite, step = 1 / 60) {
  const m = emptyMouth(), at: { t: number; is: string; k: number; shut: number }[] = []
  bitten(m, feel)
  for (let t = 0; t < 4; t += step) { const b = munch(m, t ? step : 0); if (b) at.push({ t, is: b.is, k: b.k, shut: jawAt(m, jaw()).shut }) }
  return at
}
/** how spiky a sound is: 3 for smooth noise, far over it for separate cracks */
const spiky = (w: Float32Array) => { let a = 0, b = 0; for (const v of w) { a += v * v; b += v ** 4 } return (b / w.length) / (a / w.length) ** 2 }
/** the middle of its pitches (Hz), by how fast it turns over */
const middle = (w: Float32Array) => { let a = 0, b = 0; for (let i = 1; i < w.length; i++) { a += (w[i] - w[i - 1]) ** 2; b += w[i] ** 2 } return (Math.asin(Math.min(1, Math.sqrt(a / b) / 2)) * RATE) / Math.PI }
const loud = (w: Float32Array, from = 0, to = w.length) => { from = Math.floor(from); to = Math.floor(to); let a = 0; for (let i = from; i < to; i++) a += w[i] ** 2; return 10 * Math.log10(a / (to - from) + 1e-12) }

feature('一口東西吃下去', () => {
  scenario('咬一口、嚼幾下、吞下去，牙齒合起來的那一刻才有聲音', ({ given, when, then, and }) => {
    given('脆的、嫩的、有嚼勁的、軟的各一口', (w) => { w.kinds = ['crisp', 'tender', 'chewy', 'soft'] })
    when('一格一格吃', (w) => { w.at = w.kinds.map((k: Bite) => meal(k)) })
    then('先是咬，再嚼三、四下，最後吞下去', (w) => { w.at.forEach((a: ReturnType<typeof meal>, i: number) => {
      expect(a.map((x) => x.is)).toEqual(['bite', ...Array(CHEWS[w.kinds[i] as Bite].n).fill('chew'), 'swallow']) }) })
    and('每一聲都落在牙齒合起來的時候', (w) => { for (const a of w.at) for (const b of a) expect(b.shut).toBeGreaterThan(0.95) })
    and('吞完還不到兩秒，下一口來得及', (w) => { for (const k of w.kinds) expect(downAt(k as Bite)).toBeLessThan(1.9) })
  })
  scenario('兩下之間嘴巴會張開', ({ given, when, then }) => {
    given('嚼到一半的一口魚', (w) => { w.m = emptyMouth(); bitten(w.m, 'tender'); munch(w.m, 0); munch(w.m, CHEWS.tender.gap) })
    when('牙齒合起來之後', (w) => { w.gap = CHEWS.tender.gap; munch(w.m, CHEW_SHUT + (w.gap - CHEW_SHUT) / 2) })
    then('下巴是開的，還在嚼', (w) => { const j = jawAt(w.m, jaw()); expect(j.shut).toBeLessThan(0.1); expect(j.chewing).toBe(true) })
  })
  scenario('東西不同，口感不同', ({ given, then, and }) => {
    given('菜單上的東西', () => {})
    then('蔥、炸物是脆的，魷魚、年糕有嚼勁，飯糰、豆腐是軟的，魚跟肉是嫩的', () => {
      expect([feelOf('Negi'), feelOf('Tempura'), feelOf('Squid'), feelOf('NetMochi'), feelOf('Onigiri'), feelOf('Hiyayakko'), feelOf('Saury'), feelOf('Yakitori')])
        .toEqual(['crisp', 'crisp', 'chewy', 'chewy', 'soft', 'soft', 'tender', 'tender'])
    })
    and('烤焦的一律脆', () => { expect(feelOf('Saury', true)).toBe('crisp') })
  })
  scenario('客人一盤四口，每一口到嘴邊才算', ({ given, then }) => {
    given('一盤的進度', () => {})
    then('第一口在 0.9、最後一口在 3.9', () => { expect([0.5, 0.89, 0.9, 1.5, 1.9, 3.89, 3.9, 4].map(bitesIn)).toEqual([0, 0, 1, 1, 2, 3, 4, 4]) })
  })
  scenario('老闆試吃，最後一口吞下去才講評', ({ given, when, then, and }) => {
    given('四口', () => {})
    when('找出最後一口的時間', (w) => { let x = 0; while (tasteBites(x) < 4) x += 0.001; w.left = (1 - x) * TASTE_S })
    then('剩下的時間夠他嚼完吞下去', (w) => { expect(w.left).toBeGreaterThan(downAt('chewy')) })
    and('兩口之間嚼得到三下', () => { expect(0.2 * TASTE_S).toBeGreaterThan(3 * CHEWS.tender.gap) })
    and('每一口咬下去的時候，筷子都在嘴邊', () => { for (let x = 0, n = 0; x < 1; x += 0.0005) if (tasteBites(x) > n) { n++; expect(tasteLift(x)).toBeGreaterThan(0.98) } })
    and('兩口之間筷子回到碗邊', () => { expect(tasteLift(0.07 + 0.12)).toBeLessThan(0.05) })
  })
  scenario('吃東西的臉：張嘴、好吃、睜著眼睛嚼、吞完', ({ given, when, then, and }) => {
    given('一口嫩的，從送到嘴邊到吞下去', (w) => { w.m = emptyMouth() })
    when('一格一格吃', (w) => {
      const seen: string[] = [chewFace(w.m, true)]
      bitten(w.m, 'tender')
      for (let t = 0; t < 3; t += 1 / 60) { munch(w.m, t ? 1 / 60 : 0); seen.push(chewFace(w.m, false)) }
      w.at = seen; w.runs = seen.filter((f, i) => f !== seen[i - 1])
    })
    then('先張嘴，好吃得瞇起眼睛，再睜著眼睛嚼，吞完就沒事了', (w) => { expect(w.runs).toEqual(['open', 'good', 'chew', 'none']) })
    and('不是從頭到尾都皺著眼睛：嚼的時間比瞇眼的長', (w) => { const n = (f: string) => w.at.filter((x: string) => x === f).length; expect(n('chew')).toBeGreaterThan(n('good')) })
  })
  scenario('換一盤、放下筷子再拿起來，不會憑空多咬一口', ({ given, when, then }) => {
    given('一盤吃完四口的人', (w) => { w.m = emptyMouth(); w.n = 0; w.count = () => { if (w.m.s === 0 && w.m.heard === 0) w.n++; munch(w.m, 0) }
      for (const n of [0, 1, 2, 3, 4]) { lipsAt(w.m, 'dish', n, () => 'tender'); w.count(); munch(w.m, 3) } })
    when('放下筷子，接著吃自己的飯，再換下一盤', (w) => { for (const [by, n] of [['', 0], ['own', 812], ['own', 812], ['dish', 0], ['dish', 0]] as const) { lipsAt(w.m, by, n, () => 'soft'); w.count(); munch(w.m, 3) } })
    then('從頭到尾只有四口', (w) => { expect(w.n).toBe(4) })
  })
})

feature('吃東西跟烤東西的聲音', () => {
  scenario('脆的一口是一串碎裂聲，不是一陣沙沙聲', ({ given, then, and }) => {
    given('脆的跟軟的各咬一口', (w) => { w.crisp = biteWave(RATE, 'crisp', rnd()); w.soft = biteWave(RATE, 'soft', rnd()) })
    then('脆的有稜有角（平滑的雜音是 3）', (w) => { expect(spiky(w.crisp)).toBeGreaterThan(12) })
    and('脆的比軟的亮', (w) => { expect(middle(w.crisp)).toBeGreaterThan(1.5 * middle(w.soft)) })
  })
  scenario('越嚼越碎，聲音越來越悶', ({ given, then }) => {
    given('同一口的第一下跟第四下', (w) => { w.a = chewWave(RATE, 'crisp', 0, rnd()); w.b = chewWave(RATE, 'crisp', 3, rnd()) })
    then('第四下比第一下暗', (w) => { expect(middle(w.b)).toBeLessThan(middle(w.a)) })
  })
  scenario('烤東西滋滋作響，有一陣沒一陣，不是收音機的雜訊', ({ given, when, then, and }) => {
    given('五秒的烤肉聲', (w) => { const g = cracklingWave(RATE, 5, rnd()); let r = g.next(); while (!r.done) r = g.next(); [w.l, w.r] = r.value })
    when('每二十分之一秒量一次大小', (w) => { const n = RATE / 20; w.e = Array.from({ length: 100 }, (_, i) => loud(w.l, i * n, (i + 1) * n)).sort((a, b) => a - b) })
    then('是一顆一顆爆開的', (w) => { expect(spiky(w.l)).toBeGreaterThan(10) })
    and('大聲跟小聲差 8 分貝以上', (w) => { expect(w.e[89] - w.e[9]).toBeGreaterThan(8) })
    and('接回開頭時不會斷一下', (w) => { const n = w.l.length; expect(Math.abs(w.l[n - 1] - w.l[0])).toBeLessThan(0.2) })
  })
  scenario('油滴到炭上，滋——一聲越來越小', ({ given, then }) => {
    given('一大滴油', (w) => { w.d = dripWave(RATE, 1, rnd()) })
    then('開頭比結尾大聲 15 分貝以上', (w) => { const n = w.d.length; expect(loud(w.d, 0, n / 5) - loud(w.d, (n * 4) / 5, n)).toBeGreaterThan(15) })
  })
})
