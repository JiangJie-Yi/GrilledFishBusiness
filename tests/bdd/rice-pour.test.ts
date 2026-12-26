import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { newRicePour, pourAt, pourBeats, pourLasts, pourSays, type RicePour } from '@/game/staff/ricePour'
import type { Said } from '@/game/staff/crewActs'

const DT = 1 / 60
const whole = (far: boolean) => {
  const out: (RicePour & { t: number })[] = [], beats = pourBeats(far)
  for (let t = 0; t <= pourLasts(far) + 1e-9; t += DT) out.push({ ...pourAt(beats, t, newRicePour()), t })
  return out
}

feature('把一袋米倒進米桶（第 1952 項）', () => {
  for (const far of [false, true]) {
    scenario(far ? '倒躺著的那一袋' : '倒站著的那一袋', ({ given, when, then, and }) => {
      let w: (RicePour & { t: number })[] = []
      given('米桶蓋著，米袋縫著口放在旁邊', () => { const a = pourAt(pourBeats(far), 0, newRicePour()); expect(a.lid).toBe(0); expect(a.lift).toBe(0); expect(a.open).toBe(0); expect(a.out).toBe(0) })
      when('倒完一袋', () => { w = whole(far) })
      then('先掀開米桶的蓋子才去抱米袋，最後蓋回去', () => {
        expect(w.find((x) => x.lift > 0.1)!.lid).toBe(1)
        for (const x of w) if (x.run > 0) expect(x.lid).toBe(1)
        expect(w.at(-1)!.lid).toBe(0); expect(w.at(-1)!.onLid).toBeLessThan(0.05)
      })
      and('蓋子動的時候手都在蓋子上', () => { for (const x of w) if (x.lid > 0.02 && x.lid < 0.98) expect(x.onLid).toBeGreaterThan(0.8) })
      and('米袋很重：先拉一下拉不起來，再用力抱起來；離地以前手已經抓好，人先彎腰、抱起來以後往後仰', () => {
        const heave = w.filter((x) => x.beat === 'heave'), tug = heave.find((x, i) => i > 3 && x.lift < 0.001 && heave[i - 1].lift > 0)
        expect(tug).toBeTruthy(); expect(Math.max(...heave.filter((x) => x.t < tug!.t).map((x) => x.lift))).toBeLessThan(0.05)
        for (const x of w) if (x.lift > 0 && x.fold < 1 && x.beat !== 'round') expect(x.onSack).toBe(1)
        expect(heave[0].lean).toBeGreaterThan(0.4); expect(w.find((x) => x.beat === 'back')!.lean).toBeLessThan(0)
      })
      and('走到米桶旁邊、拆開封口、袋口斜過桶緣，米才流出來', () => {
        const first = w.find((x) => x.run > 0.01)!
        expect(first.gone).toBe(1); expect(first.way).toBe('back'); expect(first.open).toBe(1); expect(first.pull).toBe(1); expect(first.tip).toBeGreaterThan(0.5)
      })
      and('流出來多少桶裡就多多少，一直變多，全部倒進去才收袋子', () => {
        for (let i = 1; i < w.length; i++) expect(w[i].out).toBeGreaterThanOrEqual(w[i - 1].out)
        expect(w.find((x) => x.beat === 'shake')!.out).toBe(1)
        for (const x of w) if (x.out > 0.02 && x.out < 0.98) expect(x.run).toBeGreaterThan(0)
        for (const x of w) if (x.fold > 0) expect(x.out).toBe(1)
      })
      and('米越少袋子越扁、舉得越陡', () => { const run = w.filter((x) => x.beat === 'run'); expect(run.at(-1)!.steep).toBeGreaterThan(run[0].steep + 0.8) })
      and('一袋 9 到 13 秒，不會久到耽誤別的事', () => { expect(pourLasts(far)).toBeGreaterThan(9); expect(pourLasts(far)).toBeLessThan(13) })
      and('每一格都接得上，沒有一下子跳過去的', () => {
        for (const key of ['lid', 'onLid', 'onSack', 'lift', 'tip', 'steep', 'pull', 'open', 'out', 'fold', 'lean'] as const) {
          for (let i = 1; i < w.length; i++) expect(Math.abs(w[i][key] - w[i - 1][key]), `${key} 在 ${w[i].t.toFixed(2)} 秒`).toBeLessThan(key === 'onSack' ? 1.01 : 0.16)
        }
      })
      and('身體的動作跟著做：彎腰到抱起來是一個動作，倒米從斜過去到抖乾淨是一個動作，中間不從頭再來；走路時不做', () => {
        const beats = pourBeats(far), says = w.map((x) => ({ x, s: pourSays(beats, x.t, { id: 'pour', t: 0 } as Said) }))
        for (const [id, during] of [['heave', ['bend', 'heave']], ['pour', ['tip', 'run', 'shake']]] as const) {
          const l = says.filter(({ x }) => (during as readonly string[]).includes(x.beat))
          for (let i = 0; i < l.length; i++) {
            expect(l[i].s!.id).toBe(id)
            if (i) expect(l[i].s!.t).toBeGreaterThanOrEqual(l[i - 1].s!.t)
          }
        }
        for (const { x, s } of says) if (x.beat === 'to' || x.beat === 'back' || x.beat === 'round') expect(s).toBeNull()
      })
    })
  }
})
