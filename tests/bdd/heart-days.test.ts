// (item 1960, the owner's 「…發展出戀情…三角關係…處不來，爭執的問題，就有可能中途搬離，這跟EQ也有關係」) a month of it for a whole shop, over many shops: some get together and most don't, some fall out and one of them
// moves out, more so where they're short of EQ; and the log's told no more than it needs to be.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { dayPairs, pairKey } from '@/game/staff/affinity'
import { soulOf } from '@/game/staff/charm'
import { asksToStay } from '@/game/staff/companion'
import { OWNER, READY, mayCourt, type Three } from '@/game/staff/courtship'
import { mulberry } from '@/game/staff/dormHome'
import { TURNS, dayOfHearts, type HeartMate, type HeartNews } from '@/game/staff/heartDay'
import { makeCandidates } from '@/game/staff/hiring'
import type { Ties } from '@/game/staff/romance'

/** a town's worth of applicants, the same every time (the game's own are drawn anew each time it's opened) */
const POOL = (() => { const rnd = mulberry(1960), taken = new Set<string>(); return Array.from({ length: 14 }, (_, k) => makeCandidates('grilledfish', rnd, taken, `p${k}-`)).flat().map((w) => ({ w, s: soulOf(w) })) })()
type Month = { who: Map<string, { female: boolean; years: number }>; news: (HeartNews & { day: number })[]; left: number; companion: string | null }
/** thirty days of a shop of eight, three of them living upstairs; the owner good to them all, more to some */
function month(seed: number, eq: readonly [number, number]): Month {
  const rnd = mulberry(seed * 7919 + 13), crew = POOL.filter((x) => x.s.eq >= eq[0] && x.s.eq <= eq[1]).map((x) => ({ x, r: rnd() })).sort((a, b) => a.r - b.r).slice(0, 8).map((q) => q.x)
  const lives = new Set(crew.slice(0, 3).map((c) => c.w.id)), gone = new Set<string>(), bond = new Map(crew.map((c) => [c.w.id, 50])), warm = new Map(crew.map((c) => [c.w.id, 0.2 + rnd() * 1.6]))
  const more = (id: string, v: number) => bond.set(id, Math.max(0, Math.min(100, bond.get(id)! + v))), news: Month['news'] = []
  let pairs: Record<string, number> = {}, ties: Ties = {}, three: Three | null = null, companion: string | null = null, left = 0
  for (let day = 1; day <= 30; day++) {
    const staff = crew.filter((c) => !gone.has(c.w.id))
    const mates: HeartMate[] = staff.map((c) => { more(c.w.id, warm.get(c.w.id)! + (rnd() - 0.5) * 2); return { id: c.w.id, female: c.s.female, years: c.s.years, lives: lives.has(c.w.id), companion: companion === c.w.id, on: rnd() < 0.8, worn: rnd() < 0.15, nature: c.s.nature, nerve: c.s.eq, charm: c.s.charm, bond: bond.get(c.w.id)! } })
    pairs = dayPairs(pairs, mates.filter((m) => m.on).map((m) => ({ id: m.id, dorm: !!m.lives, worn: !!m.worn, nature: m.nature, nerve: m.nerve })))
    const r = dayOfHearts({ day, crew: mates, pairs, ties, three })
    pairs = r.pairs; ties = r.ties; three = r.three
    for (const [id, v] of Object.entries(r.bonds)) more(id, v)
    if (r.goes) { left++; lives.delete(r.goes.id); if (r.goes.quits) gone.add(r.goes.id) }
    if (r.parts) companion = null
    for (const m of mates) { const t = ties[pairKey(OWNER, m.id)]; if (!companion && t?.r === 3 && (t.h ?? 0) >= READY && asksToStay({ ...m, bond: bond.get(m.id)! }, day, false, lives.size < 3)) { companion = m.id; lives.add(m.id) } }
    news.push(...r.news.map((x) => ({ ...x, day })))
  }
  return { who: new Map(crew.map((c) => [c.w.id, { female: c.s.female, years: c.s.years }])), news, left, companion }
}
const N = 120
const n = (m: Month, ...k: HeartNews['k'][]) => m.news.filter((x) => k.includes(x.k)).length
const mean = (l: Month[], f: (m: Month) => number) => l.reduce((s, m) => s + f(m), 0) / l.length, part = (l: Month[], f: (m: Month) => boolean) => l.filter(f).length / l.length

feature('一間店快轉三十天', () => {
  scenario('有人在一起，也有人處不來搬走，不是每對都會怎樣', ({ given, when, then, and }) => {
    given('一百二十間店，各八個員工、三個住二樓，EQ 高低都有', (w) => { w.l = [] })
    when('各過三十天', (w) => { w.l = Array.from({ length: N }, (_, k) => month(k + 1, [0, 100])) })
    then('大約一半的店有一對在一起（跟老闆的也算）', (w) => { const p = part(w.l, (m) => n(m, 'date') > 0 || !!m.companion); expect(p, String(p)).toBeGreaterThan(0.35); expect(p, String(p)).toBeLessThan(0.75) })
    and('打情罵俏的比曖昧的多，曖昧的比交往的多', (w) => { const t = mean(w.l, (m) => n(m, 'tease')), s = mean(w.l, (m) => n(m, 'spark')), d = mean(w.l, (m) => n(m, 'date')); expect(t).toBeGreaterThan(s * 1.5); expect(s).toBeGreaterThan(d * 1.5); expect(t).toBeLessThan(6) })
    and('兩三成的店有人搬走，三角關係平均一個月一次上下', (w) => { const p = part(w.l, (m) => m.left > 0), j = mean(w.l, (m) => n(m, 'jealous')); expect(p, String(p)).toBeGreaterThan(0.12); expect(p, String(p)).toBeLessThan(0.45); expect(j, String(j)).toBeGreaterThan(0.4); expect(j, String(j)).toBeLessThan(1.8) })
    and('日誌平均一天不到一句，不洗版', (w) => { const l = mean(w.l, (m) => m.news.filter((x) => TURNS.has(x.k)).length); expect(l, String(l)).toBeLessThan(20); expect(l).toBeGreaterThan(5) })
    and('走在這條線上的，每一對都是滿二十歲的一男一女', (w) => {
      const ROAD = ['tease', 'spark', 'date'], of = (m: Month, id: string) => (id === OWNER ? { female: false, years: 45 } : m.who.get(id)!)
      for (const m of w.l as Month[]) for (const x of m.news) if (ROAD.includes(x.k)) { const { a, b } = x as { a: string; b: string }; expect(mayCourt(of(m, a), of(m, b)), `${a} ${b}`).toBe(true) }
    })
  }, 60000)
  scenario('EQ 低的一群人吵得多、搬走的多、在一起的少；EQ 高的相反', ({ when, then, and }) => {
    when('EQ 54 以下的店跟 EQ 72 以上的店各過三十天', (w) => { w.low = Array.from({ length: N }, (_, k) => month(k + 1, [0, 54])); w.high = Array.from({ length: N }, (_, k) => month(k + 1, [72, 100])) })
    then('有人搬走的：低的四成以上，高的不到一成', (w) => { const lo = part(w.low, (m) => m.left > 0), hi = part(w.high, (m) => m.left > 0); expect(lo, String(lo)).toBeGreaterThan(0.4); expect(hi, String(hi)).toBeLessThan(0.1) })
    and('吵架的次數：低的比高的多三成以上', (w) => { const f = (m: Month) => n(m, 'row', 'eased', 'omen'); expect(mean(w.low, f)).toBeGreaterThan(mean(w.high, f) * 1.3) })
    and('有人在一起的：高的比低的多', (w) => { const f = (m: Month) => n(m, 'date') > 0 || !!m.companion; expect(part(w.high, f)).toBeGreaterThan(part(w.low, f) + 0.1) })
  }, 60000)
})
