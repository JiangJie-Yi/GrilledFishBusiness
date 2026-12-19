import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SQUEEZE, nearFirstGate, nookFor, squeezeOf, squeezedScale, waitBehind } from '@/game/staff/squeezeBy'
import { BOSS_TURN, BOSS_TURN_ID, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { GATE_TURN, gateGo, gateTurn } from '@/game/staff/gateTurn'

// (item 1687, after item 1493) Staff waiting at the bar's first gate (the till counter's end) and the owner going by them: the owner's 「如果過窄人物就會縮腹
// 彼此讓道」. The world's metres in the frame of the gate's line (`s` across it, more than nothing on the kitchen's side; `a` along it, more than
// nothing toward the genkan), as tests/e2e/_shape1493.mjs and _pass1493.mjs (outside git) measured them; a frame a sixtieth of a second.
const FRAME = 1 / 60
/** the owner as he's drawn (every vertex, his root's scale 1.68): his head either side of his middle and front to back of it, his round belly
 * with his hands hanging by it; drawn in (SQUEEZE.wide, as through the first gate till item 1678), his head and his belly, his hands in */
const BOSS = { head: 0.55, deep: 0.64, belly: 0.68, headIn: 0.37, bellyIn: 0.31 }
/** one of the floor's staff (their root's scale 1.645): their head either side of their middle and front to back of it, their body */
const STAFF = { head: 0.56, deep: 0.6, body: 0.48 }
/** room to spare not to touch */
const SPARE = 0.015
/** the floor outside the gate as the shop's floor map had it (12-19, after item 1678 slid the kitchen 0.4 along the bar; its 10 cm squares'
 * middles): where a round body 0.35 each way (`room`) or 0.14 (`turned`, one turned sideways) stands clear. From the gate's line out along the
 * doorway's middle (0.4 wide for the round body now, 0 before item 1678) to the first counter's aisle, between the bar's stools (the end one,
 * stool 3, by the gate) and the benches; the genkan's step 0.64 along from the middle */
function room(s: number, a: number) {
  const i = Math.round(s * 10) / 10, j = Math.round(a * 10) / 10
  if (i <= -1.6 && i >= -2.5) return j >= -2.5 && j <= 0.2
  if (i <= -1.4 && i >= -1.5) return (j >= -2.5 && j <= -2.2) || (j >= -1.0 && j <= 0.2)
  if (i <= -0.7 && i >= -1.3) return j >= -0.2 && j <= 0.2
  if (i <= -0.3 && i >= -0.6) return j >= -0.2 && j <= 0.1
  return false
}
function turned(s: number, a: number) {
  const i = Math.round(s * 10) / 10, j = Math.round(a * 10) / 10
  if (i <= -1.4 && i >= -2.7) return j >= -2.5 && j <= 0.4
  if (i <= -1.2 && i >= -1.3) return (j >= -2.5 && j <= -2.1) || (j >= -1.1 && j <= 0.4)
  if (i <= -0.1 && i >= -1.1) return j >= -0.4 && j <= 0.4
  return false
}
/** his ways out through the gate (12-13: straight out along the doorway's middle to the aisle's, then along it) as [s, a] points: turning along
 * the aisle away from the genkan, or into it, to the way in's door */
const OUT_ALONG: [number, number][] = [[1.5, 0], [0, 0], [-2.07, 0], [-2.25, -0.2], [-2.25, -3]]
const OUT_GENKAN: [number, number][] = [[1.5, 0], [0, 0], [-2.07, 0], [-2.25, 0.2], [-2.25, 2.5]]
/** where a point is along a way and how far off it (hearthGuard's alongWay's, from its start) */
function alongOf(way: [number, number][], s: number, a: number): [number, number] {
  let run = 0, best = Infinity, at = 0
  for (let k = 1; k < way.length; k++) {
    const [s0, a0] = way[k - 1], [s1, a1] = way[k], es = s1 - s0, ea = a1 - a0, L = Math.hypot(es, ea)
    const t = Math.max(0, Math.min(1, ((s - s0) * es + (a - a0) * ea) / (L * L))), d = Math.hypot(s0 + es * t - s, a0 + ea * t - a)
    if (d < best) { best = d; at = run + t * L }
    run += L
  }
  return [at, best]
}
/** whether the way from one place to another is open to one turned sideways, every 10 cm of it (hearthGuard's openTo) */
function openTo(s0: number, a0: number, s1: number, a1: number) {
  const n = Math.ceil(Math.hypot(s1 - s0, a1 - a0) / 0.1)
  for (let i = 1; i < n; i++) if (!turned(s0 + (s1 - s0) * (i / n), a0 + (a1 - a0) * (i / n))) return false
  return true
}
/** where the server waiting outside the gate to come in (12-13: in the doorway's middle, 1.68 out from its line) steps aside for him: as
 * since item 659 (the nearest place AWAY_OFF off his way with room for one turned sideways, rings of 10 cm out to 1.2), and now (squeezeBy's
 * nookFor: as far off it as the floor lets them, room for them drawn in, the way there open) */
const WAIT: [number, number] = [-1.68, 0], AWAY_OFF = 0.45
function nookBefore(way: [number, number][]) {
  for (let r = 0.1; r <= 1.2 + 1e-6; r += 0.1) for (let k = 0; k < 16; k++) {
    const g = (k / 16) * Math.PI * 2, s = WAIT[0] + Math.cos(g) * r, a = WAIT[1] + Math.sin(g) * r
    if (alongOf(way, s, a)[1] >= AWAY_OFF && turned(s, a)) return { s, a, off: alongOf(way, s, a)[1] }
  }
  return null
}
function nookNow(way: [number, number][]) {
  const out = { x: 0, z: 0 }, at = alongOf(way, WAIT[0], WAIT[1])[0]
  if (!nookFor(WAIT[0], WAIT[1], at, AWAY_OFF, (s, a) => alongOf(way, s, a), (s, a) => room(s, a) && openTo(WAIT[0], WAIT[1], s, a), out)) return null
  return { s: out.x, a: out.z, off: alongOf(way, out.x, out.z)[1], r: Math.hypot(out.x - WAIT[0], out.z - WAIT[1]) }
}

feature('第一道門窄處讓老闆過：退到最遠、兩人縮腹、門內排在後面', () => {
  scenario('門外等著進門的員工，老闆出門沿走道轉開時：退到地板允許的最遠處，兩人縮腹後頭也錯得開', ({ given, when, then, and }) => {
    given('老闆從廚房出門，到走道中間往凳子那頭轉；服務生在門外門口中線上等著進門', (w) => { w.way = OUT_ALONG })
    when('照以前的規則找讓開的地方（最近、離他的路 0.45 就好）', (w) => { w.before = nookBefore(w.way) })
    then('只離他的路半公尺：他的肚子連手和員工的身體疊在一起（12-13 量到的就是這樣）', (w) => {
      expect(w.before).not.toBeNull()
      expect(w.before.off).toBeLessThan(0.6)
      expect(BOSS.belly + STAFF.body).toBeGreaterThan(w.before.off + 0.5)
    })
    when('照新的規則找', (w) => { w.now = nookNow(w.way) })
    then('退到凳子那頭的空地，離他的路 0.78 以上，在伸手可及的範圍內，路上沒擋', (w) => {
      expect(w.now).not.toBeNull()
      expect(w.now.off).toBeGreaterThanOrEqual(SQUEEZE.drawn)
      expect(w.now.r).toBeLessThanOrEqual(SQUEEZE.reach + 1e-9)
      expect(room(w.now.s, w.now.a)).toBe(true)
      expect(openTo(WAIT[0], WAIT[1], w.now.s, w.now.a)).toBe(true)
    })
    and('還不到一個身寬，所以兩人都縮腹；縮了以後頭和肚子都還留得下一點空', (w) => {
      expect(w.now.off).toBeLessThan(SQUEEZE.clear)
      expect(squeezeOf(w.now.off, w.now.off)).toBe(1)
      expect(BOSS.headIn + STAFF.head * (1 - SQUEEZE.wide) + SPARE).toBeLessThanOrEqual(SQUEEZE.drawn)
      expect(BOSS.bellyIn + STAFF.body * (1 - SQUEEZE.wide) + SPARE).toBeLessThanOrEqual(SQUEEZE.drawn)
      expect(BOSS.head * (1 - SQUEEZE.wide)).toBeCloseTo(BOSS.headIn, 1)
    })
  })

  scenario('老闆出門轉進玄關時，員工退到一個身寬外，不必縮腹', ({ given, when, then }) => {
    given('老闆從廚房出門，到走道中間往玄關轉', (w) => { w.way = OUT_GENKAN })
    when('門外等著進門的服務生找讓開的地方', (w) => { w.now = nookNow(w.way) })
    then('退到離他的路一個身寬外，走過時兩人都不縮', (w) => {
      expect(w.now).not.toBeNull()
      expect(w.now.off).toBeGreaterThanOrEqual(SQUEEZE.clear - 1e-9)
      for (const d of [0.5, 1, 1.5, 2]) expect(squeezeOf(w.now.off, d)).toBe(0)
    })
  })

  scenario('一個身寬外不縮；不到一個身寬時，老闆走近才縮、走遠就放開', ({ given, then, and }) => {
    given('一個身寬：兩人都不縮時肩並肩剛好碰不到', () => {
      expect(BOSS.belly + STAFF.body + SPARE).toBeLessThanOrEqual(SQUEEZE.clear)
      expect(BOSS.head + STAFF.head + SPARE).toBeLessThanOrEqual(SQUEEZE.clear)
    })
    then('站在一個身寬外的人，他多近都不縮', () => {
      for (const d of [0.3, 1, 2]) expect(squeezeOf(SQUEEZE.clear, d)).toBe(0)
    })
    and('不到一個身寬的人：他還遠時不縮，越近縮越多，碰得到之前已經整個縮好', () => {
      expect(squeezeOf(0.8, 2.5)).toBe(0)
      expect(squeezeOf(0.8, SQUEEZE.from)).toBe(0)
      let was = 0
      for (let d = SQUEEZE.from; d >= SQUEEZE.wholly; d -= 0.05) { const k = squeezeOf(0.8, d); expect(k).toBeGreaterThanOrEqual(was); was = k }
      expect(squeezeOf(0.8, SQUEEZE.wholly)).toBe(1)
      expect(SQUEEZE.wholly).toBeGreaterThanOrEqual(BOSS.head + STAFF.head)
    })
  })

  scenario('縮腹的人朝老闆那側變窄、另一側略深、人略高（跟老闆以前過門時一樣）', ({ then, and }) => {
    then('側身對著他：左右變窄，前後略深', () => {
      const o = squeezedScale(1, 0, { x: 0, y: 0, z: 0 })
      expect(o.x).toBeCloseTo(1 - SQUEEZE.wide, 9)
      expect(o.z).toBeCloseTo(1 + SQUEEZE.deep, 9)
      expect(o.y).toBeCloseTo(1 + SQUEEZE.tall, 9)
    })
    and('正對或背對他：前後變窄，左右略深', () => {
      const o = squeezedScale(1, 1, { x: 0, y: 0, z: 0 })
      expect(o.z).toBeCloseTo(1 - SQUEEZE.wide, 9)
      expect(o.x).toBeCloseTo(1 + SQUEEZE.deep, 9)
    })
    and('不縮時原樣', () => {
      const o = squeezedScale(0, 0.4, { x: 0, y: 0, z: 0 })
      expect([o.x, o.y, o.z]).toEqual([1, 1, 1])
    })
  })

  scenario('老闆在門內等時，停在前面排隊的員工後面一個身長', ({ given, when, then, and }) => {
    given('有人從外場正要進門；廚房這邊一位服務生在離門口中線 1.5 等', (w) => {
      w.t = gateTurn()
      expect(gateGo(w.t, 'server-1', 1.0, -1, 0, FRAME)).toBe(true)
      expect(gateGo(w.t, 'server-0', GATE_TURN.wait, 1, 0, FRAME)).toBe(false)
    })
    when('老闆從廚房走過來，問門的時候扣掉排在他前面的那位', (w) => {
      w.lag = waitBehind(GATE_TURN.wait)
      w.stop = FIRST_GATE.hold + w.lag
    })
    then('他停在服務生後面一個身長，兩人的頭前後錯開', (w) => {
      expect(w.stop - GATE_TURN.wait).toBeCloseTo(SQUEEZE.behind, 9)
      expect(SQUEEZE.behind).toBeGreaterThanOrEqual(BOSS.deep + STAFF.deep + SPARE)
      expect(gateGo(w.t, BOSS_TURN_ID, w.stop - w.lag, 1, 0, FRAME, BOSS_TURN)).toBe(false)
      expect(turnPace(w.stop - w.lag)).toBe(0)
    })
    and('一路放慢地走到那裡', (w) => {
      expect(turnPace(w.stop + FIRST_GATE.slow - w.lag)).toBeCloseTo(1, 9)
      expect(turnPace(w.stop + FIRST_GATE.slow / 2 - w.lag)).toBeCloseTo(0.5, 9)
    })
    and('前面沒人排時照舊停在離中線 FIRST_GATE.hold', () => {
      expect(waitBehind(-1)).toBe(0)
      expect(waitBehind(0.2)).toBe(0)
    })
  })

  scenario('只有第一道門附近才這樣讓', ({ then }) => {
    then('門外的走道、門內老闆排隊等門的那段都算；更遠（廚房裡的爐台、走道另一頭）就照舊', () => {
      expect(nearFirstGate(WAIT[0], WAIT[1])).toBe(true)
      expect(nearFirstGate(-2.25, -2.5)).toBe(true)
      expect(nearFirstGate(1.5, 0)).toBe(true)
      expect(nearFirstGate(FIRST_GATE.hold + waitBehind(GATE_TURN.wait), 0)).toBe(true)
      expect(nearFirstGate(-4, 0)).toBe(false)
      expect(nearFirstGate(0, 3.5)).toBe(false)
      expect(nearFirstGate(4, 0)).toBe(false)
    })
  })
})
