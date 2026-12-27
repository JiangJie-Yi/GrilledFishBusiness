// (item 1960, the owner's 「但也可能有處不來，爭執的問題，就有可能中途搬離，這跟EQ也有關係」) two under one roof who don't get on: words over small things, a box half packed, and one of them out; or the
// owner sits the two of them down in time.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { NATURE_IDS, type NatureId } from '@/data/natures'
import { dayPairs } from '@/game/staff/affinity'
import { CALM_DAY, GO_AT, OMEN_AT, PEACEMAKER, QUITS_UNDER, ROW_UP, SHOWS_AT, daySore, leavesToo, mayTalk, mayTalkOver, talkOdds, talkedTo, whoGoes, type Sore, type Under } from '@/game/staff/friction'
import { dayOfHearts, withSore, type HeartMate, type HeartNews } from '@/game/staff/heartDay'
import type { Ties } from '@/game/staff/romance'
import { fitOf } from '@/game/staff/nature'
import { newHome, enterHome, newDay, onlyThose, setAct, stepHome, type HomeCtx } from '@/game/staff/dormHome'
import { weightOf, type HomeNow } from '@/game/staff/dormActs'
import { sceneFor } from '@/game/staff/heartScenes'

const mate = (id: string, nature: NatureId, nerve: number, over: Partial<HeartMate> = {}): HeartMate => ({ id, female: false, years: 27, lives: true, companion: false, on: true, worn: false, nature, nerve, charm: 40, bond: 55, ...over })
type Log = (HeartNews & { day: number })[]
/** so many days of those two (or three) living up there; `talk`: whether the owner sits two at odds down each day he may */
function days(n: number, crew: HeartMate[], talk = false): { news: Log; ties: Ties; left: string | null; shared: number } {
  let pairs: Record<string, number> = {}, ties: Ties = {}, left: string | null = null, shared = 0
  const news: Log = []
  for (let day = 1; day <= n && !left; day++) {
    shared = day
    pairs = dayPairs(pairs, crew.map((m) => ({ id: m.id, dorm: true, worn: false, nature: m.nature, nerve: m.nerve })))
    const r = dayOfHearts({ day, crew, pairs, ties, three: null })
    pairs = r.pairs; ties = r.ties; left = r.goes?.id ?? null
    news.push(...r.news.map((x) => ({ ...x, day })))
    if (talk) for (const [k, t] of Object.entries(ties)) if (mayTalk(t, day)) { const [a, b] = k.split('|').map((id) => crew.find((m) => m.id === id)); if (a && b) ties[k] = withSore(t, talkedTo(t, k, day, talkOdds(a.bond, b.bond, Math.min(a.nerve!, b.nerve!))).sore) }
  }
  return { news, ties, left, shared }
}
const many = <T,>(n: number, one: (k: number) => T) => Array.from({ length: n }, (_, k) => one(k))
const rows = (l: Log) => l.filter((x) => x.k === 'row' || x.k === 'eased' || x.k === 'omen').length

feature('住在一起處不來的兩個人', () => {
  scenario('個性相衝、EQ 又低的，會為小事吵架，吵到有人搬走；EQ 高的吵得少', ({ given, when, then, and }) => {
    given('八十間房，個性不太合的兩個人住一起：EQ 45 的、EQ 82 的', (w) => { const l = NATURE_IDS.flatMap((a) => NATURE_IDS.filter((b) => a < b && fitOf(a, b) === -1).map((b) => [a, b] as const)); w.of = (eq: number) => many(80, (k) => [mate(`a${k}`, l[k % l.length][0], eq), mate(`b${k}`, l[k % l.length][1], eq)]) })
    when('過了三十天', (w) => { w.low = w.of(45).map((c: HeartMate[]) => days(30, c)); w.high = w.of(82).map((c: HeartMate[]) => days(30, c)) })
    then('還住在一起的日子裡，EQ 低的吵得比 EQ 高的勤', (w) => { const n = (l: { news: Log; shared: number }[]) => l.reduce((s, r) => s + rows(r.news), 0) / l.reduce((s, r) => s + r.shared, 0); expect(n(w.low), `${n(w.low)} ${n(w.high)}`).toBeGreaterThan(n(w.high) * 1.6); expect(n(w.low) * 7).toBeGreaterThan(0.9) })
    and('EQ 低的有三成以上走到有人搬走，EQ 高的很少', (w) => { const n = (l: { left: string | null }[]) => l.filter((r) => r.left).length / l.length; expect(n(w.low), String(n(w.low))).toBeGreaterThan(0.3); expect(n(w.high), String(n(w.high))).toBeLessThan(0.1) })
    and('吵的都是同住的小事', (w) => { for (const r of w.low) for (const x of r.news) if (x.k === 'row') expect(['dishes', 'light', 'snore', 'bath', 'tv', 'snack']).toContain(x.over) })
  }, 30000)
  scenario('搬走以前一定先有預兆，至少隔兩天，老闆來得及勸', ({ given, when, then }) => {
    given('一百二十間處不來的房', (w) => { w.crews = many(120, (k) => [mate(`a${k}`, 'bold', 46), mate(`b${k}`, 'hasty', 50)]) })
    when('過了四十天', (w) => { w.r = w.crews.map((c: HeartMate[]) => days(40, c)) })
    then('每一個搬走的，前面都有一次「在找房子了」，而且隔了兩天以上', (w) => {
      let n = 0
      for (const r of w.r as { news: Log }[]) { const gone = r.news.find((x) => x.k === 'moves'); if (!gone) continue; const omen = r.news.filter((x) => x.k === 'omen' && x.day < gone.day).at(-1); expect(omen).toBeTruthy(); expect(gone.day - omen!.day).toBeGreaterThanOrEqual(2); n++ }
      expect(n).toBeGreaterThan(40)
    })
  }, 30000)
  scenario('老闆天天去勸，留得住人', ({ given, when, then, and }) => {
    given('六十間處不來的房，跟老闆的感情都不錯', (w) => { w.crews = many(60, (k) => [mate(`a${k}`, 'bold', 50, { bond: 78 }), mate(`b${k}`, 'hasty', 50, { bond: 74 })]) })
    when('三十天，一半老闆吵了就去談、一半都不管', (w) => { w.talk = w.crews.map((c: HeartMate[]) => days(30, c, true)); w.let = w.crews.map((c: HeartMate[]) => days(30, c)) })
    then('去談的，搬走的不到不管的三分之一', (w) => { const n = (l: { left: string | null }[]) => l.filter((r) => r.left).length; expect(n(w.talk), `${n(w.talk)} of ${n(w.let)}`).toBeLessThan(n(w.let) / 3) })
    and('一天只能談一次，沒有心結就不用談', () => {
      const s = talkedTo({ q: 2, row: 5, over: 'snore' }, 'a|b', 5, 0).sore
      expect(mayTalk({ q: 2 }, 5)).toBe(true); expect(mayTalk(s, 5)).toBe(false); expect(mayTalk(s, 6)).toBe(true); expect(mayTalk({}, 5)).toBe(false); expect(mayTalk({ q: SHOWS_AT - 0.1 }, 5)).toBe(false)
      expect(mayTalkOver({ 'a|b': { n: 3, q: 1 }, 'b|c': { n: 3 } }, 'c', 5)).toBe(false); expect(mayTalkOver({ 'a|b': { n: 3, q: 1 } }, 'b', 5)).toBe(true)
    })
    and('兩個人跟老闆越好、EQ 越高，越談得攏；談好了心結少兩格、放下找房子的念頭', () => {
      expect(talkOdds(85, 80, 80)).toBeGreaterThan(0.8); expect(talkOdds(30, 80, 45)).toBeLessThan(0.55)
      const r = talkedTo({ q: OMEN_AT + 0.1, row: 9, over: 'dishes', omen: 9 }, 'a|b', 10, 1); expect(r.well).toBe(true); expect(r.sore.omen).toBeUndefined(); expect(r.sore.q).toBeCloseTo(0.5, 1); expect(r.bond).toBeGreaterThan(0)
    })
  }, 30000)
  scenario('房裡有 EQ 高的第三個人，常常當場就勸住', ({ then }) => {
    then('被勸住的那次，心結不到一半', () => {
      const u = (k: number, peacemaker: string | null): Under => ({ key: `k${k}`, odds: 1, fit: -2, eq: 50, peacemaker }), l = many(200, (k) => daySore({}, u(k, 'c'), 3)), eased = l.filter((r) => r.news?.k === 'eased')
      expect(eased.length).toBeGreaterThan(70); for (const r of eased) { expect(r.sore.q).toBeLessThan(ROW_UP / 2); expect(r.news!.by).toBe('c') }
      expect(many(200, (k) => daySore({}, u(k, null), 3)).some((r) => r.news?.k === 'eased')).toBe(false); expect(PEACEMAKER).toBeGreaterThan(65)
    })
  })
  scenario('不吵的日子，心結自己慢慢淡掉；搬走的是跟老闆比較不親的那個', ({ then, and }) => {
    then('一天淡一點，淡到沒有就什麼都不留', () => {
      let s: Sore = { q: 0.4, row: 1, over: 'tv' }
      const u: Under = { key: 'q', odds: 0, fit: 1, eq: 50, peacemaker: null }
      for (let d = 5; d < 5 + Math.ceil(0.4 / CALM_DAY); d++) s = daySore(s, u, d).sore
      expect(s).toEqual({})
    })
    and('好感差很多才會連工作也不做了', () => { expect(whoGoes({ id: 'a', bond: 70, eq: 60 }, { id: 'b', bond: 40, eq: 60 }).id).toBe('b'); expect(leavesToo(QUITS_UNDER - 1)).toBe(true); expect(leavesToo(55)).toBe(false); expect(GO_AT).toBeGreaterThan(OMEN_AT) })
  })
})

feature('二樓吵架的樣子', () => {
  const now = (over: Partial<HomeNow> = {}): HomeNow => ({ minute: 14 * 60, watching: 0, chores: 0, tvOff: false, taken: new Set(), last: [], table: true, done: {}, asleep: false, ...over })
  scenario('有人睡著時不會在旁邊吵；半夜睡覺時間桌子收起來了也不吵', ({ then, and }) => {
    then('有人醒著、有人睡著：不吵、不攤牌', () => { for (const a of ['row', 'showdown', 'vacuum'] as const) { expect(weightOf(a, { worn: false }, now({ asleep: true })), a).toBe(0); expect(weightOf(a, { worn: false }, now()), a).toBeGreaterThan(0) } })
    and('鋪了床就沒有', () => { expect(weightOf('row', { worn: false }, now({ table: false }))).toBe(0) })
  })
  scenario('剛吵過的會當面吵，隔一陣子變成不說話；和好了會看到兩個人道歉，之後又是朋友', ({ then }) => {
    then('一種一種來', () => {
      const s = { step: 0, going: false, spat: false, may: false, rivals: false }
      expect(sceneFor({ ...s, sore: 1, rowed: true, amended: false }, SHOWS_AT)).toEqual({ act: 'row', apart: true }); expect(sceneFor({ ...s, sore: 0.7, rowed: false, amended: false }, SHOWS_AT)).toEqual({ act: 'huff', apart: true })
      expect(sceneFor({ ...s, sore: 0, rowed: false, amended: true }, SHOWS_AT)).toEqual({ act: 'amends', apart: false }); expect(sceneFor({ ...s, sore: 0.2, rowed: false, amended: false }, SHOWS_AT)).toEqual({ act: null, apart: false })
    })
  })
  scenario('搬走的人不在房裡了，跟他一起做事的人不會一直等他', ({ given, when, then }) => {
    given('兩個人正在聊天，還有一個人在看書', (w) => {
      w.ctx = { minute: 720, of: () => ({ nature: 'gentle', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false } as HomeCtx
      w.h = newHome(4); newDay(w.h, 1, 720); for (const [k, id] of ['a', 'b', 'c'].entries()) enterHome(w.h, id, k, null, w.ctx)
      setAct(w.h, 'a', 'chat', 'b', w.ctx); for (let t = 0; t < 2; t += 1 / 30) stepHome(w.h, 1 / 30, w.ctx)
      expect(w.h.who.get('b').act).toBe('chat')
    })
    when('其中一個搬走了', (w) => { w.gone = onlyThose(w.h, new Set(['b', 'c'])) })
    then('他不在了，另一個人馬上做別的事', (w) => { expect(w.gone).toEqual(['a']); for (let t = 0; t < 6; t += 1 / 30) stepHome(w.h, 1 / 30, w.ctx); expect(w.h.who.size).toBe(2); const b = w.h.who.get('b'); expect(b.pair && b.pair.ids.includes('a')).toBeFalsy() })
  })
})
