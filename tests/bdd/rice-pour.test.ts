import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { newRicePour, POUR_WALKS, pourAt, pourBeats, pourLasts, pourSays, TIP, type PourBeat, type PourPlan, type RicePour } from '@/game/staff/ricePour'
import type { Said } from '@/game/staff/crewActs'

const DT = 1 / 60
type Frame = RicePour & { t: number }
const PLAIN: PourPlan = { drag: false, opens: false, amount: 60, left: false, again: 0, shove: false, none: false }
const whole = (plan: PourPlan) => {
  const out: Frame[] = [], beats = pourBeats(plan), n = Math.round(pourLasts(beats) / DT)
  for (let i = 0; i <= n; i++) { const t = Math.min(pourLasts(beats), i * DT); out.push({ ...pourAt(beats, t, newRicePour()), t }) }
  return out
}
/** each of the ways it can go, and how long that may take (s) */
const WAYS: [string, PourPlan, number, number][] = [
  ['最近的那一袋，倒完前面還有一袋', PLAIN, 10, 14],
  ['只開了一袋：拖過來倒，倒完再開一袋擺到前面', { ...PLAIN, drag: true, again: 2, shove: true }, 14, 20],
  ['都還沒開：先開一袋再倒', { ...PLAIN, opens: true, again: 2, shove: true }, 14, 21],
  ['10 公斤的：倒到米桶滿，剩下的放回去', { ...PLAIN, drag: true, amount: 41, left: true, shove: true }, 12, 17],
  ['2 公斤的：一下子就倒完', { ...PLAIN, amount: 24 }, 9, 13],
]

feature('把一袋米倒進米桶（第 1952、2021 項）', () => {
  for (const [name, plan, least, most] of WAYS) {
    scenario(name, ({ given, when, then, and }) => {
      let w: Frame[] = []
      const beats = pourBeats(plan), has = (b: PourBeat) => beats.some((x) => x[0] === b), inBeat = (...b: PourBeat[]) => w.filter((x) => b.includes(x.beat))
      given('米桶蓋著，手上什麼都沒有', () => { expect(pourAt(beats, 0, newRicePour())).toMatchObject({ lid: 0, lift: 0, out: 0, cup: 0, open: 0, fold: 0, lean: 0 }) })
      when('倒完這一袋', () => { w = whole(plan) })
      then('先掀開米桶的蓋子才去碰米袋，最後蓋回去', () => {
        for (const x of w) if ((x.lift > 0 && x.fold < 1) || x.onSack > 0 || x.onCup > 0 || x.open > 0) expect(x.lid).toBe(1)
        expect(w.at(-1)!.lid).toBe(0); expect(w.at(-1)!.onLid).toBeLessThan(0.05)
      })
      and('蓋子動的時候手都在蓋子上', () => { for (const x of w) if (x.lid > 0.02 && x.lid < 0.98) expect(x.onLid).toBeGreaterThan(0.8) })
      and('木升先從米裡拿出來掛在腰上，才抱米袋；手上的米袋裡沒有木升', () => { for (const x of w) if (x.lift > 0 && x.fold < 1) expect(x.cup).toBe(1) })
      and('米袋很重：先拉一下拉不起來，再用力抱起來；離地以前手已經抓好，人先彎腰、抱起來以後往後仰', () => {
        const heave = inBeat('heave'), tug = heave.find((x, i) => i > 3 && x.lift < 0.001 && heave[i - 1].lift > 0)
        expect(tug).toBeTruthy(); expect(Math.max(...heave.filter((x) => x.t < tug!.t).map((x) => x.lift))).toBeLessThan(0.05)
        for (const x of w) if (x.lift > 0.02 && x.fold < 0.8) expect(x.onSack).toBeGreaterThan(0.95)
        expect(heave[0].lean).toBeGreaterThan(0.4); expect(inBeat('back')[0].lean).toBeLessThan(0)
      })
      and('走到米桶旁邊、袋口架在桶緣上、斜過去了，米才流出來', () => {
        const first = w.find((x) => x.run > 0.01)!
        expect(first.way).toBe('back'); expect(first.gone).toBe(1); expect(first.up).toBeGreaterThan(0.98); expect(first.tip).toBeGreaterThan(1)
        for (const x of w) if (x.run > 0.01) { expect(x.up).toBe(1); expect(x.lid).toBe(1); expect(x.tip).toBeGreaterThan(1) }
      })
      and('流出來多少桶裡就多多少，一直變多；都流完了才收袋子、或扶正', () => {
        for (let i = 1; i < w.length; i++) expect(w[i].out).toBeGreaterThanOrEqual(w[i - 1].out)
        for (const x of w) if (x.out > 0.02 && x.out < 0.98) expect(x.run).toBeGreaterThan(0)
        for (const x of inBeat('shake', 'level', 'fold')) expect(x.out).toBe(1)
      })
      and('米越少舉得越陡；要留一些在裡面的不會整袋倒過來', () => {
        const run = inBeat('run'), steep = Math.max(...w.map((x) => x.tip))
        expect(run.at(-1)!.tip).toBeGreaterThan(run[0].tip + (plan.left ? 0.2 : 0.5))
        if (plan.left) expect(steep).toBeLessThanOrEqual(TIP.part + 1e-9); else expect(steep).toBeGreaterThanOrEqual(TIP.steep)
      })
      and(plan.left ? '剩下的放回原來的地方，木升插回去；不會摺袋子' : '空袋抖一抖、摺小、收到背後', () => {
        if (plan.left) {
          expect(has('fold')).toBe(false); expect(w.at(-1)!.fold).toBe(0)
          const down = inBeat('uncup')[0]
          expect(down.lift).toBe(0); expect(down.way).toBe('carry'); expect(down.gone).toBe(1); expect(w.at(-1)!.cup).toBe(0)
          for (const x of inBeat('carry')) expect(x.tip).toBe(0)
        } else { expect(has('level')).toBe(false); expect(inBeat('fold').at(-1)!.fold).toBeGreaterThan(0.99); expect(w.at(-1)!.fold).toBe(1); for (const x of w) if (x.fold > 0) expect(x.out).toBe(1) }
      })
      if (plan.again) and('前面空了：再開一袋，木升插進去，推到看得到的地方，才回去蓋蓋子', () => {
        const next = inBeat('next')
        expect(next[0].open).toBeLessThan(0.02); expect(next.at(-1)!.open).toBeGreaterThan(0.99); expect(next.at(-1)!.cup).toBeLessThan(0.02)
        expect(next[0].fold).toBe(1); expect(inBeat('shove')[0].t).toBeGreaterThan(next.at(-1)!.t); expect(inBeat('round')[0].t).toBeGreaterThan(inBeat('shove').at(-1)!.t)
        expect(w.at(-1)!.cup).toBe(0)
      })
      and(`前後 ${least} 到 ${most} 秒，不會久到耽誤別的事`, () => { expect(pourLasts(beats)).toBeGreaterThan(least); expect(pourLasts(beats)).toBeLessThan(most) })
      and('每一格都接得上，沒有一下子跳過去的', () => {
        for (const key of ['lid', 'onLid', 'onSack', 'onCup', 'cup', 'lift', 'up', 'tip', 'out', 'fold', 'lean', 'shake'] as const) {
          // (one just opened is in his hands already as he bends to it)
          for (let i = 1; i < w.length; i++) if (!(key === 'cup' && plan.opens && w[i].beat === 'bend')) expect(Math.abs(w[i][key] - w[i - 1][key]), `${key} 在 ${w[i].t.toFixed(2)} 秒`).toBeLessThan(key === 'shake' ? 0.5 : 0.2)
        }
      })
      and('身體的動作跟著做：彎腰到抱起來是一個動作，倒米從斜過去到抖乾淨是一個動作，中間不從頭再來；走路時不做', () => {
        const says = w.map((x) => ({ x, s: pourSays(beats, x.t, { id: 'pour', t: 0 } as Said) }))
        for (const [id, during] of [['heave', ['bend', 'heave']], ['pour', ['tip', 'run', 'shake', 'level']]] as const) {
          const l = says.filter(({ x }) => (during as readonly string[]).includes(x.beat))
          l.forEach(({ s }, i) => { expect(s!.id).toBe(id); if (i) expect(s!.t).toBeGreaterThanOrEqual(l[i - 1].s!.t) })
        }
        for (const { x, s } of says) if (POUR_WALKS.includes(x.beat)) expect(s).toBeNull()
      })
    })
  }

  scenario('倒到一半才知道米桶裝不裝得下、還要不要再開一袋：前面做過的不會重來', ({ given, when, then, and }) => {
    let was: ReturnType<typeof pourBeats>, now: ReturnType<typeof pourBeats>
    const until = (b: PourBeat) => was.slice(0, was.findIndex((x) => x[0] === b))
    given('以為一袋都倒得完', () => { was = pourBeats({ ...PLAIN, drag: true }) })
    when('米流出來時發現米桶只剩一半的位置', () => { now = pourBeats({ ...PLAIN, drag: true, amount: 30, left: true, shove: true }) })
    then('已經做完的每一步，時間都沒有變；接著改成扶正、放回去', () => { expect(now.slice(0, until('run').length)).toEqual(until('run')); expect(now.map((x) => x[0])).toEqual(expect.arrayContaining(['level', 'carry', 'set', 'uncup', 'shove'])) })
    and('摺袋子時發現前面空了：接著去開下一袋，前面的也沒有變', () => { now = pourBeats({ ...PLAIN, drag: true, again: 2, shove: true }); expect(now.slice(0, until('fold').length + 1)).toEqual(was.slice(0, until('fold').length + 1)); expect(now.map((x) => x[0]).slice(-5)).toEqual(['go', 'next', 'shove', 'round', 'shut']) })
    and('走過去時別人已經開好了：就回去蓋蓋子', () => { expect(pourBeats({ ...PLAIN, drag: true, again: 1 }).map((x) => x[0]).slice(-3)).toEqual(['go', 'round', 'shut']) })
  })

  scenario('走到米袋前面才發現沒得倒了（米剛好被用掉）', ({ then, and }) => {
    const w = whole({ ...PLAIN, none: true })
    then('不抱、不倒，回去把蓋子蓋好', () => { for (const x of w) { expect(x.lift).toBe(0); expect(x.run).toBe(0); expect(x.out).toBe(0); expect(x.onSack).toBe(0) } expect(w.at(-1)!.lid).toBe(0) })
    and('五秒內就走了', () => expect(w.at(-1)!.t).toBeLessThan(5))
  })
})
