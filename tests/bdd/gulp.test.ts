import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { atLips, gulpAt, GULPER, gulpsDown, gulpsOf, SIP_BEATS, SIP_PARTS, SIP_S, SIP_TIP, sipFace, sipShare, type Gulper, type SipWay } from '@/game/guests/gulp'

feature('喝飲料：含住瓶口、一口一口吞、放下喘一口氣（第 1868 項）', () => {
  const G = () => ({ tip: 0, puff: 0, down: 0 }), all = Object.keys(GULPER) as Gulper[], ways = Object.keys(SIP_TIP) as SipWay[]
  scenario('一次喝兩到四口（熱湯吸一口），每一口腮幫子鼓一下、吞一下', ({ given, then, and, but }) => {
    given('一口氣喝完的時間從 0 走到 1', () => {})
    then('不管是誰、用什麼喝，都是兩到四口', () => { for (const w of all) for (const v of ways) if (v !== 'bowl') { expect(gulpsOf(w, v)).toBeGreaterThanOrEqual(2); expect(gulpsOf(w, v)).toBeLessThanOrEqual(4) } })
    and('熱湯沿著碗邊吸進來（ズズッ），一口吞下去（第 1933 項）', () => { for (const w of all) expect(gulpsOf(w, 'bowl')).toBe(1) })
    and('小孩小口、大叔大口：口數少、鼓得小、聲音高', () => { expect(GULPER.kid.n).toBeLessThan(GULPER.man.n); expect(GULPER.kid.big).toBeLessThan(GULPER.man.big); expect(GULPER.kid.low).toBeGreaterThan(GULPER.man.low) })
    and('鼓起來的次數就是咕嚕的次數，聲音在鼓起來之後', () => {
      for (const n of [1, 2, 3, 4]) {
        let puffs = 0, was = 0, heard = 0
        for (let u = 0; u <= 1; u += 0.001) {
          const p = gulpAt(u, n, G()).puff
          if (was < 0.9 && p >= 0.9) puffs++
          was = p
          const d = gulpsDown(u, n)
          if (d > heard) { heard = d; expect(puffs).toBe(d) }
        }
        expect(puffs).toBe(n); expect(heard).toBe(n)
      }
    })
    and('瓶身一口比一口抬得高，不會倒回去', () => { let was = 0; for (let u = 0; u <= 1; u += 0.01) { const t = gulpAt(u, 3, G()).tip; expect(t).toBeGreaterThanOrEqual(was - 1e-9); was = t } expect(was).toBeCloseTo(1, 6) })
    but('嘴碰到以前、離開以後不鼓', () => { expect(gulpAt(0.02, 3, G()).puff).toBe(0); expect(gulpAt(0.99, 3, G()).puff).toBe(0) })
  })
  scenario('喝的每一拍時間夠看，前後接得起來', ({ given, then, and }) => {
    given('客人的一口從伸手到手收回', () => {})
    then('含著喝的那一段最長，夠四口（每口 0.35 秒以上）', () => { expect(Math.max(...SIP_PARTS)).toBe(SIP_PARTS[2]); expect(SIP_PARTS[2] / 4).toBeGreaterThan(0.35) })
    and('整段的分段點對得上，只往前走', () => {
      let t = 0; SIP_PARTS.forEach((p, i) => { t += p; expect(sipShare(Math.min(1, t / SIP_S - 1e-9))).toBeCloseTo(SIP_BEATS[i], 5) })
      for (let x = 0; x < 1; x += 0.01) expect(sipShare(x + 0.01)).toBeGreaterThan(sipShare(x))
      expect(sipShare(-1)).toBe(-1)
    })
  })
  scenario('臉跟著喝的動作', ({ given, then, and }) => {
    given('大叔與小姐各喝一口', () => {})
    then('瓶口到嘴前先嘟嘴，喝的時候嘟嘴與鼓腮幫子輪流', () => {
      expect(sipFace(0.36, 'man', G())).toBe('sip')
      const seen = new Set<string>(); for (let k = 0.42; k < 0.66; k += 0.002) seen.add(sipFace(k, 'man', gulpAt(atLips(k), 4, G())) ?? '')
      expect([...seen].sort()).toEqual(['gulp', 'sip'])
    })
    and('放下時大叔「哈」一口氣，小姐抿嘴', () => { expect(sipFace(0.75, 'man', G())).toBe('ahh'); expect(sipFace(0.75, 'woman', G())).toBe('press') })
    and('手伸出去拿的時候還是平常的臉', () => expect(sipFace(0.1, 'man', G())).toBeNull())
  })
})
