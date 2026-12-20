import { feature, scenario } from './bdd'
import { expect } from 'vitest'
import { OWN_GO, OWN_LEAD_S, OWN_LET, OWN_OPEN_S, OWN_SHUT_S, doorKShutting, doorShown, ownerDoorBeat } from '@/game/world/slideDoor'

// (item 1733, the owner's 「老闆端魚出去餵食貓咪時開門，一手開門的細節要做到，畫面要合理。」)
const steps = (from: number, to: number, n = 200) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

feature('老闆端著盤子一手開門、關門', () => {
  scenario('開門：先站定、手伸到拉手上，門才跟著手滑開', ({ given, then, and }) => {
    const w = { rows: [] as ReturnType<typeof ownerDoorBeat>[] }
    given('老闆在關著的門前停下，一手端著盤子', () => { w.rows = steps(0, OWN_OPEN_S).map((t) => ownerDoorBeat('open', t)) })
    then('手還沒搭上拉手以前，門一點都沒動', () => { for (const r of w.rows) { if (r.hand >= 0.999) break; expect(r.drawn).toBe(0) } })
    and(`一開始站定 ${OWN_LEAD_S} 秒，手才伸出去`, () => expect(ownerDoorBeat('open', OWN_LEAD_S * 0.9).hand).toBe(0))
    and('手搭著的時候門越拉越開，不會倒回去', () => {
      let was = 0
      for (const r of w.rows) { expect(r.drawn ?? 0).toBeGreaterThanOrEqual(was - 1e-9); was = r.drawn ?? 0 }
    })
    and(`門開到 ${OWN_GO} 以上他才往前走`, () => { for (const r of w.rows) if (r.go) expect(r.drawn ?? 0).toBeGreaterThanOrEqual(OWN_GO) })
  })
  scenario('關門：走過門口停一步，回身伸手搭上拉手，把門拉上，放手時門自己滑到底', ({ given, then, and }) => {
    const w = { ts: [] as number[] }
    given('老闆剛走過門口、站在門外一步', () => { w.ts = steps(0, OWN_SHUT_S) })
    then('先回身，手才伸出去；手搭上以前門不動', () => {
      const first = w.ts.map((t) => ownerDoorBeat('shut', t)).find((r) => r.hand > 0.01)!
      expect(first.turn).toBeGreaterThan(0.99)
      for (const t of w.ts) { const r = ownerDoorBeat('shut', t); if (r.hand >= 0.999) break; expect(r.drawn).toBe(1) }
    })
    and(`手拉到剩 ${OWN_LET} 就放手，之後門交給自己的滑軌`, () => {
      const last = w.ts.map((t) => ownerDoorBeat('shut', t)).filter((r) => r.drawn !== null).at(-1)!
      expect(last.drawn!).toBeGreaterThan(OWN_LET - 0.01)
      expect(last.drawn!).toBeLessThan(OWN_LET + 0.05)
    })
    and('放手那一格，門的滑軌從手放開的地方接著關，看起來不跳', () => {
      for (const s of [0.9, 0.5, 0.3, OWN_LET, 0.05]) expect(doorShown(doorKShutting(s), false)).toBeCloseTo(s, 4)
    })
    and('轉回去、手放下才往前走', () => {
      for (const t of w.ts) { const r = ownerDoorBeat('shut', t); if (r.go) { expect(r.turn).toBeLessThan(0.05); expect(r.hand).toBe(0) } }
      expect(ownerDoorBeat('shut', OWN_SHUT_S).go).toBe(true)
    })
  })
})
