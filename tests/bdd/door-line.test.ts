// (item 2022, the owner's 「當排隊的人潮有擋到送貨車輛時，車子會按喇叭。」) the next ones to come in stood in line outside, where they'd been kept unseen
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { cameIn, comers, comes, drawnAlong, gapAfter, inNow, LINE, lineUp, openersOf, OPENS_WITH, opensWith, placeBehind, placeInLine, stillInLine, waitsForStaff, waitsInLine } from '@/game/guests/doorLine'
import { OPEN_AT } from '@/game/world/hours'

/** how far along their way in the door's stop is, how fast they walk, how long the first is at the door from when they're first seen (s); a frame */
const STOP = 2.27, V = 1.32, DT = 1 / 60
/** the one behind whoever's at the door for `busy` s: where they're drawn each frame, the one kept unseen's own walk begun as that one's in */
function behind(busy: number, k = 1, wet = false) {
  const out: { t: number; d: number; own: number }[] = []
  let line: number | undefined, own = 0
  for (let t = 0; t < busy + 4; t += DT) {
    if (t < busy) { own = 0; line = lineUp(line, placeInLine(k, STOP, wet), V * DT) } else own += V * DT
    if (line !== undefined && own >= line) line = undefined
    out.push({ t, d: drawnAlong(own, line), own })
  }
  return out
}

/** so many come one after another, `gap` s apart, each `busy` s at the door (their walk up to it counted) before the next one's own walk begins, as GuestBar3D has them, with one of the staff in the
 * doorway from when till when (`staff`): where each is drawn each frame */
function queue(n: number, gap: number, busy: number, staff: readonly [number, number] = [-1, -1]) {
  const each = Array.from({ length: n }, (_, i) => ({ id: i, at: i * gap, t: 0, line: undefined as number | undefined, d: 0, seen: false })), out: { t: number; d: (number | null)[] }[] = []
  for (let t = 0; t < n * busy + 6 + Math.max(0, staff[1] - staff[0]); t += DT) {
    for (const s of each) {
      if (t < s.at) continue
      s.t += DT
      if (s.t < 0.5 && each.some((o) => o !== s && t >= o.at && (o.t > s.t || (o.t === s.t && o.id < s.id)) && o.t < busy)) {
        s.t = 0
        s.line = lineUp(s.line, placeInLine(1 + each.filter((o) => o.id < s.id && t >= o.at && stillInLine(o.t, o.line)).length, STOP, false), V * DT)
      }
      if (waitsForStaff(s.d, s.line) && t >= staff[0] && t < staff[1]) s.t = 0
      const own = Math.min(STOP + 0.9, s.t * V > STOP ? STOP + Math.max(0, s.t * V - STOP - 1.2 * V) : s.t * V)
      if (s.line !== undefined && own >= s.line) s.line = undefined
      s.d = drawnAlong(own, s.line); s.seen = s.t > 0 || s.line !== undefined
    }
    out.push({ t, d: each.map((s) => (s.seen ? s.d : null)) })
  }
  return out
}

/** (item 2045) some of each kind, come at `at` s: a stool's, the bench's, one for their bag, all in the one line (doorLine's comers), and one let in from beside the door at `aside` s, who came first of all */
function together(at: readonly number[], aside = -1) {
  const c = comers(), each = at.map((a, i) => ({ id: i % 2 ? -i : i + 1, at: a, t: 0, line: undefined as number | undefined, d: 0, seen: false })), out: { t: number; d: (number | null)[]; by: number | null }[] = []
  const v = { own: STOP - 0.6, id: -99, off: false }
  for (let t = 0; t < at.length * 4 + 12; t += DT) {
    if (aside >= 0 && t >= aside && v.own < STOP + 0.9 && (v.off ||= !waitsInLine(c, v.id, t, true))) { v.own += V * DT * (Math.abs(v.own - STOP) < 0.02 ? 0.02 : 1); if (v.own < STOP + 0.53) comes(c, v.id, 1, undefined, v.own, t); else inNow(c, v.id) }
    for (const s of each) {
      if (t < s.at) continue
      s.t += DT
      if (s.t < 0.5 && waitsInLine(c, s.id, t)) { s.t = 0; s.line = lineUp(s.line, placeBehind(c, s.id, STOP, false), V * DT) }
      const own = s.t * V > STOP ? STOP + Math.max(0, s.t * V - STOP - 1.2 * V) : s.t * V
      if (s.line !== undefined && own >= s.line) s.line = undefined
      s.d = drawnAlong(own, s.line); s.seen = s.t > 0 || s.line !== undefined
      if (own < STOP + 0.53) comes(c, s.id, s.t, s.line, s.d, t); else inNow(c, s.id)
    }
    out.push({ t, d: each.map((s) => (s.seen ? s.d : null)), by: v.off ? v.own : null })
  }
  return out
}

feature('門口排隊看得到（第 2022 項）', () => {
  scenario('四位一起到：一位一位往前補，誰也不撞上前面那位的背', ({ given, then, and }) => {
    given('隔一秒半到一位，每一位在門口三秒多', (w) => { w.q = queue(4, 1.6, 3.2) })
    then('看得到的兩位之間一直有一個身位以上（兩個身體碰到是 0.38）', (w) => {
      let near = 9
      for (const f of w.q) for (let i = 1; i < 4; i++) if (f.d[i] !== null && f.d[i - 1] !== null && f.d[i - 1] < STOP + 0.6) near = Math.min(near, f.d[i - 1] - f.d[i])
      expect(near).toBeGreaterThan(0.5)
    })
    and('沒有人一格跳過去，也沒有人往回走', (w) => { for (let k = 1; k < w.q.length; k++) for (let i = 0; i < 4; i++) { const a = w.q[k - 1].d[i], b = w.q[k].d[i]; if (a !== null && b !== null) { expect(b - a).toBeGreaterThanOrEqual(-1e-9); expect(b - a).toBeLessThanOrEqual(V * DT + 1e-6) } } })
    and('最後每一位都進去了', (w) => { for (const d of w.q.at(-1).d) expect(d).toBeGreaterThan(STOP + 0.5) })
  })
  scenario('坐吧台的、坐長凳的、來拿外帶的差不多同時到（第 2045 項）：排同一條隊，誰也不從別人身上走過去', ({ given, then, and }) => {
    given('五位在三秒內到，其中兩位同一刻', (w) => { w.q = together([0, 0.4, 0.4, 1.5, 3]) })
    then('看得到的任兩位之間一直有一個身位以上', (w) => {
      let near = 9
      for (const f of w.q) for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) if (f.d[i] !== null && f.d[j] !== null && Math.max(f.d[i], f.d[j]) < STOP + 0.6) near = Math.min(near, Math.abs(f.d[i] - f.d[j]))
      expect(near).toBeGreaterThan(0.5)
    })
    and('照到的順序進去，最後全都進去了', (w) => {
      const when = [0, 1, 2, 3, 4].map((i) => w.q.find((f: { d: (number | null)[] }) => (f.d[i] ?? 0) > STOP + 0.5)?.t ?? Infinity)
      for (let i = 1; i < 5; i++) expect(when[i]).toBeGreaterThan(when[i - 1] + 1)
      expect(when[4]).toBeLessThan(30)
    })
    and('在門邊等外帶的那位先到：輪到他時他先進，排隊的等他', (w) => {
      const q = together([5, 5.2, 6], 9)
      let near = 9
      for (const f of q) if (f.by !== null && f.by < STOP + 0.5) for (const d of f.d) if (d !== null && d > STOP - 0.55 && d < STOP + 0.6) near = Math.min(near, Math.abs(d - f.by))
      expect(near).toBeGreaterThan(0.3)
      for (const d of q.at(-1)!.d) expect(d).toBeGreaterThan(STOP + 0.5)
    })
  })
  scenario('店裡的人抱著貨從門口進出：排隊的站在原地等他過去，不迎面走上去', ({ given, then, and }) => {
    given('四位排隊，第五秒到第九秒有人在門口進出', (w) => { w.q = queue(4, 1.6, 3.2, [5, 9]) })
    then('那幾秒裡沒有人從隊伍走到門口', (w) => {
      const at = w.q.filter((f: { t: number }) => f.t > 5.1 && f.t < 9)
      for (const f of at) for (let i = 1; i < 4; i++) if (f.d[i] !== null && w.q.find((g: { t: number }) => g.t > 5)!.d[i] < STOP - 0.3) expect(f.d[i]).toBeLessThan(STOP - 0.3)
    })
    and('他過去以後照順序一位一位進去', (w) => { for (const d of w.q.at(-1).d) expect(d).toBeGreaterThan(STOP + 0.5) })
  })
  scenario('前一位還在門口，下一位走上來排在他後面，不是等他進去才憑空出現', ({ given, when, then, and }) => {
    given('前一位在門口收傘、推門，要六秒', (w) => { w.busy = 6 })
    when('下一位到了', (w) => { w.run = behind(w.busy) })
    then('他走上來，停在前一位後面一個身位多一點', (w) => { const at = w.run.find((x: { t: number }) => x.t > 4)!; expect(at.d).toBeCloseTo(STOP - LINE.gap, 5); expect(LINE.gap).toBeGreaterThan(0.45) })
    and('一步一步走，沒有一格跳過去，也不往回走', (w) => { for (let i = 1; i < w.run.length; i++) { const by = w.run[i].d - w.run[i - 1].d; expect(by).toBeGreaterThanOrEqual(-1e-9); expect(by).toBeLessThanOrEqual(V * DT + 1e-9) } })
    and('進門的時間跟以前一樣，不會因為排隊變快或變慢', (w) => { const at = (key: 'd' | 'own') => w.run.find((x: Record<string, number>) => x[key] >= STOP)!.t; expect(at('d')).toBeCloseTo(at('own'), 5) })
  })
  scenario('第三位排在第二位後面，下雨撐傘就站開一點；再後面的先不出現，地上站不下', ({ then, and }) => {
    then('一位比一位遠', () => { expect(placeInLine(2, STOP, false)).toBeCloseTo(placeInLine(1, STOP, false)! - LINE.gap, 5) })
    and('撐傘的間隔比較大', () => { expect(placeInLine(1, STOP, true)!).toBeLessThan(placeInLine(1, STOP, false)!) })
    and('第四位還看不到', () => { expect(placeInLine(LINE.most + 1, STOP, false)).toBeNull(); expect(lineUp(undefined, null, 0.02)).toBeUndefined() })
  })
  scenario('16:30 一開店，門口已經有三四位在等，一位接一位進來；不是整晚都這樣', ({ given, then, and }) => {
    given('連著十天的開店', (w) => { w.days = Array.from({ length: 10 }, (_, d) => opensWith(d, OPEN_AT + 1, false)) })
    then('晴天三到四位，雨天一位', (w) => { for (const n of w.days) { expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(4) } expect(opensWith(4, OPEN_AT, true)).toBe(1) })
    and('不是每天同一個數', (w) => { expect(new Set(w.days).size).toBeGreaterThan(1) })
    and('晚上自己關了再開，沒有這一批', () => { expect(opensWith(4, 20 * 60, false)).toBe(0); expect(opensWith(4, 60, false)).toBe(0) })
    and('隔一秒多一位，後面兩位剛好站成一排', () => { expect(OPENS_WITH.gap * 3).toBeLessThan(OPENS_WITH.within) })
  })
  scenario('一起到的是早來，不是多來：接著幾位隔久一點，一個多小時後來過的人數跟以前一樣', ({ given, then, and }) => {
    /** how many have come, by each minute, one every `gap` s with the first of them there as it opens */
    const come = (n: number, gap: number) => {
      const o = openersOf(n), by: number[] = []
      let clock = 1e9, all = 0
      for (let t = 0; t < 180; t++) { if (++clock > (o.left > 0 ? OPENS_WITH.gap : gap * gapAfter(o))) { clock = 0; all++; cameIn(o, 1) } by.push(all) }
      return by
    }
    given('平常隔十二秒來一位，跟開店時一起到四位的同一晚', (w) => { w.was = come(0, 12); w.now = come(4, 12) })
    then('開店十秒內就有四位', (w) => { expect(w.now[10]).toBe(4); expect(w.was[10]).toBe(1) })
    and('九十秒（一個半小時）以後，來過的人數一樣', (w) => { for (let t = 90; t < 180; t++) expect(Math.abs(w.now[t] - w.was[t])).toBeLessThanOrEqual(1) })
  })
  scenario('前面進去一位，後面往前補一步', ({ when, then }) => {
    when('原本排第二，前一位進去了', (w) => { let at = lineUp(undefined, placeInLine(2, STOP, false), 9)!; w.from = at; for (let i = 0; i < 60; i++) at = lineUp(at, placeInLine(1, STOP, false), V * DT)!; w.at = at })
    then('走到第一位的位置停下', (w) => { expect(w.at - w.from).toBeCloseTo(LINE.gap, 5) })
  })
})
