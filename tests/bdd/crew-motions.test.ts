import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { actAt, CHANNELS, ofHand, REACH, stillActing, type Channel, type Motion } from '@/game/staff/acting'
import { CREW_MOTION_NAMES, CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'

const IDS = Object.keys(CREW_MOTIONS) as CrewMotionId[]
/** the most a channel may go in a sixtieth of a second: past it it's a jump, not a move */
const MOST = (c: Channel) => (c === 'rw' || c === 'lw' ? 0.33 : ofHand(c) ? 0.05 : c === 'up' || c === 'squash' ? 0.035 : 0.1)
/** a motion gone through at its own pace, sixty times a second, twice round one that goes round */
function through(m: Motion, each: (a: ReturnType<typeof stillActing>, was: ReturnType<typeof stillActing> | null, t: number) => void) {
  const n = Math.ceil(m.s * 60) * (m.loop ? 2 : 1), a = stillActing(), b = stillActing()
  let was: ReturnType<typeof stillActing> | null = null
  for (let i = 0; i <= n; i++) {
    const now = i % 2 ? a : b
    actAt(m, i / 60 / m.s, now)
    each(now, was, i / 60 / m.s)
    was = now
  }
}

feature('動作表裡每一個動作的數值', () => {
  scenario('沒有一個動作會跳一下', ({ given, when, then, and }) => {
    const w = { bad: [] as string[], over: [] as string[] }
    given('動作表裡所有的動作，照它自己的長度一秒播六十格', () => {})
    when('量每一格跟前一格差多少', () => {
      for (const id of IDS) through(CREW_MOTIONS[id], (a, was, t) => { for (const c of CHANNELS) { if (was && Math.abs(a[c] - was[c]) > MOST(c)) w.bad.push(`${id} ${c} ${(t).toFixed(2)} ${(a[c] - was[c]).toFixed(3)}`); if (Math.abs(a[c]) >= REACH[c]) w.over.push(`${id} ${c}`) } })
    })
    then('手、手腕、身體、頭都在一格能動的範圍裡', () => { expect(w.bad).toEqual([]) })
    and('沒有一個關節頂到底', () => { expect([...new Set(w.over)]).toEqual([]) })
  })
  scenario('做完會回到原來的樣子', ({ given, when, then }) => {
    given('只做一次的動作', () => {})
    when('看頭和尾', () => {})
    then('兩隻手最後都放回去，身體幾乎站直（穿串最後還按著、夾炭一根接一根，不算）', () => {
      for (const id of IDS) {
        const m = CREW_MOTIONS[id]
        if (m.loop || id === 'skewer' || id === 'coal') continue
        const a = actAt(m, 1, stillActing())
        for (const c of CHANNELS) expect(Math.abs(a[c]), `${id} ${c}`).toBeLessThan(ofHand(c) ? 0.05 : 0.04)
      }
    })
  })
  scenario('每一個工作動作，身體和頭都有在動，不是只有手', ({ given, when, then, and }) => {
    /** how far each goes from one end to the other */
    const range = (m: Motion) => { const lo = stillActing(), hi = stillActing(); for (const c of CHANNELS) { lo[c] = Infinity; hi[c] = -Infinity } through(m, (a) => { for (const c of CHANNELS) { lo[c] = Math.min(lo[c], a[c]); hi[c] = Math.max(hi[c], a[c]) } }); return (c: Channel) => hi[c] - lo[c] }
    const WORK = CREW_MOTION_NAMES.filter((n) => n.at === 'fire' || n.at === 'kitchen').map((n) => n.id)
    given('燒烤和廚房的每一個動作', () => {})
    when('量身體前後左右、擠壓和頭各動多少', () => {})
    then('身體至少動三種以上（前後傾、左右搖、轉、擠壓、起伏）', () => {
      for (const id of WORK) { const r = range(CREW_MOTIONS[id]), n = (['nod', 'sway', 'turn', 'twist', 'bend', 'squash', 'up'] as const).filter((c) => r(c) > (c === 'up' ? 0.008 : 0.02)).length; expect(n, id).toBeGreaterThanOrEqual(3) }
    })
    and('頭也跟著動', () => { for (const id of WORK) { if (id === 'coal') continue; const r = range(CREW_MOTIONS[id]); expect(r('hn') + r('hs') + r('ht'), id).toBeGreaterThan(0.05) } })
  })
  scenario('每個動作在編輯器裡都有中文、日文、英文的名字', ({ given, when, then, and }) => {
    given('動作表和名稱表', () => {})
    when('對一遍', () => {})
    then('一個不多、一個不少', () => { expect([...CREW_MOTION_NAMES.map((n) => n.id)].sort()).toEqual([...IDS].sort()) })
    and('三種語言都有，不重複', () => { for (const k of ['zh', 'ja', 'en'] as const) { const l = CREW_MOTION_NAMES.map((n) => n[k]); expect(l.every((s) => s.length > 0)).toBe(true); expect(new Set(l).size, k).toBe(l.length) } })
  })
})
