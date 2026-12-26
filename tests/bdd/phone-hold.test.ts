import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { phoneEnd, tillCall } from '@/game/guests/phoneOrders'
import { callAt, newPhoneDoes, newPhoneFlow, newPhoneSpan, phoneAt, phoneDoes, phoneFlows, type PhoneDoes, type PhoneSpan, type PhoneStance } from '@/game/people/phoneActs'
import { fingerTip, newPhonePose, phonePose, type PhoneNear, type PhonePose, type PhoneWho } from '@/scene/people/phoneHold'
import { GLASS } from '@/scene/people/phoneLook'

const V = THREE.Vector3
/** where their hands are with nothing to do (a figure's own frame) */
const near = (more: Partial<PhoneNear> = {}): PhoneNear => ({ rest: new V(0.31, 0.26, 0.05), other: new V(-0.31, 0.26, 0.05), ...more })
/** the till's phone as it lies on the marble before them: its glass up, its foot to them */
const LYING = { p: new V(0.05, 0.4, 0.46), q: new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2) }
type Frame = { t: number; s: PhoneSpan; d: PhoneDoes; p: PhonePose }
/** every frame (1/60 s) of it: `at` what they're at `t` s in */
function frames(who: PhoneWho, stance: PhoneStance, len: number, at: (t: number, s: PhoneSpan, o: PhoneDoes) => PhoneDoes, n = near()): Frame[] {
  const m = newPhoneFlow(), out: Frame[] = []
  for (let t = 0; t <= len; t += 1 / 60) {
    const s = newPhoneSpan(), d = phoneFlows(m, s, at(t, s, newPhoneDoes()), 1 / 60)
    out.push({ t, s, d, p: phonePose(who, stance, d, n, newPhonePose()) })
  }
  return out
}
const spell = (seed: number) => (t: number, s: PhoneSpan, o: PhoneDoes) => phoneDoes(phoneAt(seed, t, 24, 'any', s), seed, o)
const call = (seed: number, way: 'in' | 'out') => (t: number, s: PhoneSpan, o: PhoneDoes) => phoneDoes(callAt(seed, t, 24, way, s), seed, o)
const all = (): [string, Frame[]][] => [
  ...Array.from({ length: 30 }, (_, i): [string, Frame[]] => [`客人滑手機 ${i}`, frames('folk', i % 2 ? 'sit' : 'stand', 24, spell(i * 19 + 3))]),
  ...Array.from({ length: 12 }, (_, i): [string, Frame[]] => [`員工講電話 ${i}`, frames('staff', 'stand', 24, call(i * 7 + 1, i % 2 ? 'in' : 'out'))]),
  ['掌櫃接訂單', frames('staff', 'counter', phoneEnd('call'), tillCall, near({ rest: new V(0.18, 0.42, 0.4), other: new V(-0.2, 0.42, 0.38), lie: LYING }))],
  ['老闆接訂單', frames('boss', 'counter', phoneEnd('call'), tillCall, near({ rest: new V(0.18, 0.42, 0.4), other: new V(-0.2, 0.42, 0.38), lie: LYING }))],
]

feature('手機真的拿在手裡、手指真的碰到螢幕（第 1951、1954 項）', () => {
  scenario('手、手指、手機一格一格走過去，不會瞬移', ({ given, then }) => {
    given('客人滑三十段、員工講十二通、收銀台接兩通，每一格', (w) => { w.all = all() })
    then('每一格最多走 0.06（小人身高的十六分之一不到）', (w) => {
      for (const [what, f] of w.all as [string, Frame[]][]) for (let i = 1; i < f.length; i++) for (const k of ['hold', 'tap', 'phone'] as const) {
        // (out of the pocket and into it it's not to be seen yet)
        if (k === 'phone' && (f[i].p.shown < 0.5 || f[i - 1].p.shown < 0.5)) continue
        expect(f[i].p[k].distanceTo(f[i - 1].p[k]), `${what} ${f[i].s.beat} ${f[i].t.toFixed(2)} ${k}`).toBeLessThan(0.06)
      }
    })
  })
  scenario('按下去的那一刻，指尖就在玻璃上，不懸空也不穿過去', ({ given, then }) => {
    given('同樣的每一格', (w) => { w.all = all() })
    then('漣漪出現的時候，指尖離玻璃不到 2 公釐（小人的尺寸），沒有任何一格穿過去', (w) => {
      const tip = new V(), q = new THREE.Quaternion()
      let n = 0
      for (const [what, f] of w.all as [string, Frame[]][]) f.forEach((x, i) => {
        if (x.p.point < 0.99) return
        fingerTip(x.p, tip).sub(x.p.phone).applyQuaternion(q.copy(x.p.phoneQ).invert())
        const off = GLASS.z - 0.0152 - tip.z
        if (Math.abs(tip.x) < GLASS.x && Math.abs(tip.y) < GLASS.y) expect(off, `${what} ${x.s.beat} ${x.t.toFixed(2)}`).toBeGreaterThan(-0.002)
        const was = f[i - 1]?.d.ring ?? -1
        if (x.d.ring >= 0 && (was < 0 || x.d.ring < was) && x.s.beat !== 'play') { n++; expect(off, `${what} ${x.s.beat} ${x.t.toFixed(2)}`).toBeLessThan(0.012) }
      })
      expect(n).toBeGreaterThan(80)
    })
  })
  scenario('講電話時手機貼著耳邊，不會跑到臉前面', ({ given, then }) => {
    given('員工一通電話', (w) => { w.f = frames('staff', 'stand', 24, call(8, 'in')) })
    then('貼著耳朵的每一格，手機在頭的側面', (w) => { for (const x of w.f as Frame[]) if (x.d.ear === 1) { expect(x.p.phone.x).toBeGreaterThan(0.27); expect(Math.abs(x.p.phone.z)).toBeLessThan(0.12) } })
  })
  scenario('收銀台的手機從檯面拿起來，講完放回原位', ({ given, then }) => {
    given('掌櫃接一通訂單', (w) => { w.f = frames('staff', 'counter', phoneEnd('call'), tillCall, near({ rest: new V(0.18, 0.42, 0.4), other: new V(-0.2, 0.42, 0.38), lie: LYING })) })
    then('手碰到以前與放下以後，手機都躺在原位', (w) => {
      const f = w.f as Frame[]
      for (const x of f) if (x.d.up === 0) { expect(x.p.phone.distanceTo(LYING.p)).toBeLessThan(1e-6); expect(x.p.phoneQ.angleTo(LYING.q)).toBeLessThan(1e-3) }
      expect(f[f.length - 1].d.up).toBe(0)
    })
  })
})
