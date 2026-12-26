import * as THREE from 'three'
import { BENCH_BYE, BENCH_CHAT, BENCH_MEET, BENCH_NUDGE_CALL, BENCH_NUDGE_MEET, DOZE_CALLED, DOZE_WOKE } from '@/data/dozeLines'
import { kindOf } from '@/data/guests'
import type { Lang } from '@/data/i18n'
import { MOTIONS } from '@/data/motions'
import { circleOf, knows, REGULARS_DAY } from '@/game/guests/acquaint'
import { AWAKE_AGAIN, BENCH_DOZE, dozeClip, dozesAfter, guestRoll, napDue, napLength } from '@/game/guests/benchDoze'
import { benchMet, benchOpener, benchReply, benchSaid, chatDue, chatting, meetDue, newBenchPair, pickBenchLine, sideBySide, type BenchPair } from '@/game/guests/benchTalk'
import { askMotion } from '@/game/guests/motion'
import { keep } from '@/game/system/hotKeep'
import { echoAfter } from '@/game/world/speechPace'
import { GAZE, LATE } from '@/game/world/shopState'
import type { CrewEmote } from '@/game/staff/crewMood'
import { makeEmote, type Emote } from '@/scene/people/crewEmote'
import { BENCH_SEAT, FOLK_HEIGHT, folkSpec, folkTop } from '@/scene/people/FolkFigure'
import { OVERHEAD_MARKS } from '@/scene/people/overheadMarks'
import { BENCH_EACH } from '@/shops/grill/bar'
import { FOLK_FIT } from './decorTex'
import { PEOPLE_SCALE } from './fixedSizes'

/**
 * (items 1540, 1550) The waiting bench's own life, each frame after GuestBar3D has walked its sitters (their places, in, sat, out): those who
 * know each other sat side by side see each other, say hello and talk while they wait, and say goodbye when one's called (game/guests/
 * benchTalk, acquaint); those kept long nod off (game/guests/benchDoze), their heads sinking and jerking up (data/motions' nodOff, nodDeep),
 * till they come to of themselves (comeTo: the head up, an eye rubbed) or are woken: called to a stool (Roasting asks first: BENCH_DOZE.wake),
 * they start awake (startle) and look round, nudged first by a friend awake beside them; one sent off asleep starts awake and goes; a friend
 * come to sit by one asleep nudges them for their hellos. Over each head the staff's own marks (scene/people/crewEmote): the "!" seeing a
 * friend or starting awake, the Zz asleep.
 *
 * Their heads turned to each other as they talk (GAZE: their phones put down for it), their words over them (BenchSitter's BenchSay). Nothing
 * made each frame: the pairs and the marks kept, the marks' sprites the staff's shared materials (no new program).
 */
/** one sat on the bench as GuestBar3D has them */
export type BenchSitterView = { id: number; phase: 'in' | 'sit' | 'out'; spot: number; handed?: boolean
  /** (item 1884) up off it for a moment, at the wall fan's cord (guestbar/guestFan): their place kept, none of the bench's doings meanwhile */
  fan?: object }

type Life = {
  /** how long they've sat (s, the bench's clock), when they nod off (dozesAfter: Infinity never), how long since they last woke (s) */
  sat: number; after: number; awake: number
  /** asleep: till when they'd come to of themselves (s), how many nods so far, when the next is asked (ms); how many naps they've had */
  doze: { until: number; nods: number; next: number } | null; naps: number
  /** waking with a start: when (ms), and whether they were called (let up to their stool once it's over) */
  waking: { at: number; called: boolean } | null
  /** the "!" over them from when till when (ms): a friend seen, a start awake (a friend's nudge takes a moment to reach them: the Zz till then) */
  alarmAt: number; alarm: number
  /** (item 1807) glad of a cup of water brought them, till when (ms), and with what over them: a sparkle for the night's best, a note */
  glad?: number; gladBy?: 'sparkle' | 'note'
}
/** how long a start lasts before one called is let up to their stool (ms): the jolt and the look round */
export const STARTLE_UP_MS = 1500
/** a friend's nudge takes this long to reach the one asleep (ms) */
const NUDGE_REACH_MS = 650
/** the "!" of seeing a friend, of starting awake (ms) */
const SEE_MS = 1300
const START_MS = 1500
const GLAD_MS = 2600
/** how long their heads stay turned to each other after a word (ms) */
const LOOK_MS = 2600

const S = keep(import.meta.hot, 'BENCH_LIFE', {
  clock: 0,
  lives: new Map<number, Life>(),
  pairs: new Map<string, BenchPair>(),
  /** those sat there (their places), to know who's been called off (handed) or sent away since */
  was: new Map<number, number>(),
})
/** (dev) the bench's state, for the probes */
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __benchDoze: BENCH_DOZE, __benchLife: S })

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)
const other = (p: BenchPair, id: number) => (p.a === id ? p.b : p.a)

/** the sitters as this frame has them (benchLife's), for the little questions below */
let SIT: ReadonlyMap<number, BenchSitterView> = new Map()
const sat = (id: number) => { const v = SIT.get(id); return !!v && v.phase === 'sit' && !v.handed && !v.fan }
const asleep = (id: number) => !!S.lives.get(id)?.doze
const busy = (id: number) => { const l = S.lives.get(id); return !!l && (!!l.doze || !!l.waking) }
/** whether `id` is talking with a friend beside them (none of them nods off) */
function talking(id: number) {
  for (const p of S.pairs.values()) if ((p.a === id || p.b === id) && chatting(p)) return true
  return false
}
/** (item 1800) whether `id`'s sat there with nothing on: awake, not in the middle of a talk (so they may look up at the TV: roasting/tvRound) */
export const benchFree = (id: number) => sat(id) && !busy(id) && !talking(id)
/** a friend of `id`'s sat awake beside them, or -1 */
function friendAwake(id: number) {
  for (const p of S.pairs.values()) {
    const o = p.a === id ? p.b : p.b === id ? p.a : -1
    if (o >= 0 && sat(o) && !busy(o)) return o
  }
  return -1
}
/** which way `from` turns to nudge `to`: places go up the bench to the left of those sat on it (its row's way across, they face off it) */
const nudgeOf = (from: number, to: number) => ((S.was.get(to) ?? 0) > (S.was.get(from) ?? 0) ? 'nudgeL' : 'nudgeR')

/** the marks over each head: a few made as needed (the staff's, scaled to a customer), put on and taken off the sitters' groups; a little
 * smaller than the staff's (0.24 of their height): a bench of them, two or three asleep at once, was a row of big blue Zs */
const MARK_SIZE = 0.2
type Mark = { e: Emote; on: THREE.Group | null }
const marks = new Map<number, Mark>()
const spare: Mark[] = []
function markOf(id: number, g: THREE.Group): Mark {
  let m = marks.get(id)
  if (m && m.on === g) return m
  if (m) m.on?.remove(m.e.g)
  else { m = spare.pop() ?? { e: makeEmote(1, 0.3, MARK_SIZE), on: null }; marks.set(id, m) }
  // (sized to them as they'd stand (as the staff's to theirs), the head's top where they sit; item 1778: a pompadour's roll over the head's
  // top (folkTop), the marks lifted by as much, over it as the label is, not in it)
  const size = folkSpec(id).size
  const stand = FOLK_HEIGHT * FOLK_FIT * size * PEOPLE_SCALE
  m.e.g.scale.setScalar(stand)
  m.e.g.position.set(0, (BENCH_SEAT + (folkTop(id) - FOLK_HEIGHT * size) * FOLK_FIT) * PEOPLE_SCALE, 0)
  g.add(m.e.g)
  m.on = g
  m.e.main.userData.who = `g${id}`
  OVERHEAD_MARKS.add(m.e.main)
  return m
}
function dropMark(id: number) {
  const m = marks.get(id)
  if (!m) return
  m.on?.remove(m.e.g)
  m.on = null
  OVERHEAD_MARKS.delete(m.e.main)
  marks.delete(id)
  spare.push(m)
}

const AT_A = new THREE.Vector3(), AT_B = new THREE.Vector3(), FWD = new THREE.Vector3()
/** how far before the other they look (m): sat side by side, turned a third of the way to each other as people talking on a bench do (their
 * places 0.74 apart, the heads near as wide: looked straight at each other, nose to nose across the gap; at 0.6 still cheek to cheek from
 * before them, _doze1550c) */
const LOOK_AHEAD = 1.0
/** their heads turned to each other a while (their figures' places in the world) */
function lookAt(a: number, b: number, objs: Map<number, THREE.Group>, until: number) {
  const ga = objs.get(a), gb = objs.get(b)
  if (!ga || !gb) return
  ga.getWorldPosition(AT_A); gb.getWorldPosition(AT_B)
  gb.getWorldDirection(FWD)
  GAZE.set(a, { x: AT_B.x + FWD.x * LOOK_AHEAD, z: AT_B.z + FWD.z * LOOK_AHEAD, until })
  ga.getWorldDirection(FWD)
  GAZE.set(b, { x: AT_A.x + FWD.x * LOOK_AHEAD, z: AT_A.z + FWD.z * LOOK_AHEAD, until })
}
/** wake `id` with a start at `at` (ms): the "!", the jolt and the look round; `called`: let up to their stool once it's over */
function wake(id: number, at: number, called: boolean) {
  const life = S.lives.get(id)
  if (!life) return
  life.doze = null
  life.awake = 0
  life.waking = { at, called }
  life.alarmAt = at
  life.alarm = at + START_MS
  askMotion(id, 'startle', at, 1200)
  if (!called) BENCH_DOZE.asleep.delete(id)
}
const pickOf = <T,>(list: readonly T[], r: number) => list[Math.min(list.length - 1, Math.floor(r * list.length))]

/**
 * One frame of the bench (`step` s of the shop's time, `nowMs` performance.now()): `sitters` as GuestBar3D walks them, `objs` their groups;
 * `say` puts a line over one of them (the page's log too, as any customer's)
 */
export function benchLife(sitters: ReadonlyMap<number, BenchSitterView>, objs: Map<number, THREE.Group>, step: number, nowMs: number, lang: Lang,
  say: (id: number, text: string) => void) {
  SIT = sitters
  // (the game stood still (the developer's mode, the day's sheet: game/world/pause): the bench with it, its words and nods waiting (they go
  // by performance.now: they'd have gone on talking over the pause))
  if (step <= 0) return
  S.clock += step
  const t = S.clock

  // (those gone off it since: called (handed over to their way to a stool) or sent away: a goodbye to a friend still sat there; woken if
  // they're got up asleep; their marks off)
  for (const id of S.was.keys()) {
    const v = sitters.get(id)
    if (v && v.phase === 'sit' && !v.handed) continue
    const life = S.lives.get(id)
    if (v && !v.handed && life?.doze) askMotion(id, 'startle', nowMs, 800)
    for (const [k, p] of S.pairs) {
      if (p.a !== id && p.b !== id) continue
      const o = other(p, id)
      if (v?.handed && p.met && sat(o) && !busy(o)) {
        const line = pickOf(BENCH_BYE, guestRoll(id + o, Math.floor(t)))
        say(id, line.a[lang])
        const ans = line.b[lang], after = echoAfter(line.a[lang])
        window.setTimeout(() => { if (sat(o)) say(o, ans) }, after)
        askMotion(o, 'wave', nowMs + after - 300, 2500)
        lookAt(id, o, objs, nowMs + after + LOOK_MS)
      }
      S.pairs.delete(k)
    }
    S.was.delete(id)
    S.lives.delete(id)
    BENCH_DOZE.asleep.delete(id)
    BENCH_DOZE.wake.delete(id)
    dropMark(id)
  }

  for (const v of sitters.values()) {
    if (v.phase !== 'sit' || v.handed || v.fan) continue
    let life = S.lives.get(v.id)
    if (!life) {
      life = { sat: 0, after: dozesAfter(v.id, LATE.on), awake: AWAKE_AGAIN, doze: null, naps: 0, waking: null, alarmAt: 0, alarm: 0 }
      S.lives.set(v.id, life)
      // (a friend sat beside them already: they'll see each other a beat on)
      for (const [oid, ospot] of S.was) {
        if (!sideBySide(v.spot, ospot, BENCH_EACH) || !knows(oid, v.id, REGULARS_DAY.on)) continue
        const c = circleOf(v.id)
        if (c) S.pairs.set(pairKey(oid, v.id), newBenchPair(oid, v.id, c, t, guestRoll(v.id + oid, 9)))
      }
    }
    S.was.set(v.id, v.spot)
    life.sat += step
    if (!life.doze) life.awake += step
  }

  // (each pair: seeing each other, their words in turn)
  for (const p of S.pairs.values()) {
    if (!sat(p.a) || !sat(p.b)) continue
    if (meetDue(p, t)) {
      if (busy(p.b)) { p.meet = t + 1; continue }
      if (asleep(p.a)) {
        // (the one already there asleep: nudged awake for it, a sleepy hello once they're up)
        askMotion(p.b, nudgeOf(p.b, p.a), nowMs, 1500)
        say(p.b, BENCH_NUDGE_MEET.a[lang])
        wake(p.a, nowMs + NUDGE_REACH_MS, false)
        benchMet(p, BENCH_NUDGE_MEET.a[lang], p.a, BENCH_NUDGE_MEET.b[lang], t, nowMs + NUDGE_REACH_MS + STARTLE_UP_MS - echoAfter(BENCH_NUDGE_MEET.a[lang]), guestRoll(p.a, 21))
        lookAt(p.a, p.b, objs, nowMs + NUDGE_REACH_MS + STARTLE_UP_MS + LOOK_MS)
        continue
      }
      const i = pickBenchLine(BENCH_MEET, p.circle, -1, guestRoll(p.a + p.b, 4), true, kindOf(p.a).kind, kindOf(p.b).kind)
      if (i < 0) { p.met = true; p.count = Infinity; continue }
      // (the one sat there looks up: "!", a wave and their hello; the other's answer once it's heard)
      const line = BENCH_MEET[i]
      const la = S.lives.get(p.a)!
      la.alarmAt = nowMs
      la.alarm = nowMs + SEE_MS
      askMotion(p.a, 'wave', nowMs + 200, 2500)
      say(p.a, line.a[lang])
      benchMet(p, line.a[lang], p.b, line.b[lang], t, nowMs, guestRoll(p.a, 22))
      lookAt(p.a, p.b, objs, nowMs + echoAfter(line.a[lang]) + LOOK_MS)
      continue
    }
    const r = benchReply(p, nowMs, !!p.reply && sat(p.reply.id) && !busy(p.reply.id))
    if (r === 'say' && p.reply) {
      const by = p.reply.id, text = p.reply.text
      say(by, text)
      if (p.reply.laugh) { askMotion(other(p, by), 'laugh', nowMs + echoAfter(text) - 200, 1500); askMotion(by, 'laugh', nowMs + echoAfter(text), 1500) }
      lookAt(p.a, p.b, objs, nowMs + echoAfter(text) + LOOK_MS)
      p.reply = undefined
    } else if (r === 'drop') p.reply = undefined
    if (chatDue(p, t) && !busy(p.a) && !busy(p.b)) {
      const by = benchOpener(p, guestRoll(p.b, p.count + 50)), to = other(p, by)
      const i = pickBenchLine(BENCH_CHAT, p.circle, p.last, guestRoll(p.a * 7 + p.b, p.count + 30), false, kindOf(by).kind, kindOf(to).kind)
      if (i < 0) { p.count = Infinity; continue }
      const line = BENCH_CHAT[i]
      say(by, line.a[lang])
      benchSaid(p, i, line.a[lang], to, line.b[lang], !!line.laugh, t, nowMs, guestRoll(p.a, p.count + 70))
      // (the other nodding along as it's said; both turned to each other)
      if (!line.laugh) askMotion(to, 'nod', nowMs + echoAfter(line.a[lang]) - 500, 1200)
      lookAt(p.a, p.b, objs, nowMs + echoAfter(line.a[lang]) + LOOK_MS)
    }
  }

  // (each one: nodding off, asleep, woken)
  for (const [id, life] of S.lives) {
    if (!sat(id)) continue
    const want = BENCH_DOZE.wake.has(id)
    if (life.waking) {
      // (up: the start over, one called let go to their stool (Roasting calls them on its next round))
      if (nowMs >= life.waking.at + STARTLE_UP_MS) {
        if (life.waking.called) BENCH_DOZE.asleep.delete(id)
        life.waking = null
      }
    } else if (life.doze) {
      const d = life.doze
      if (want) {
        // (called asleep: a friend awake beside them nudges them first; else the call itself wakes them)
        const friend = friendAwake(id)
        if (friend >= 0) {
          askMotion(friend, nudgeOf(friend, id), nowMs, 1500)
          say(friend, BENCH_NUDGE_CALL.a[lang])
          wake(id, nowMs + NUDGE_REACH_MS, true)
          const ans = BENCH_NUDGE_CALL.b[lang]
          window.setTimeout(() => { if (SIT.get(id)) say(id, ans) }, NUDGE_REACH_MS + 250)
          lookAt(id, friend, objs, nowMs + NUDGE_REACH_MS + STARTLE_UP_MS)
        } else {
          wake(id, nowMs, true)
          say(id, pickOf(DOZE_CALLED[lang], guestRoll(id, life.naps + 80)))
        }
      } else if (t >= d.until) {
        // (come to of themselves: the head up, an eye rubbed; sometimes a word)
        life.doze = null
        life.awake = 0
        BENCH_DOZE.asleep.delete(id)
        askMotion(id, 'comeTo', nowMs, 1500)
        if (guestRoll(id, life.naps + 90) < 0.6) say(id, pickOf(DOZE_WOKE[lang], guestRoll(id, life.naps + 91)))
      } else if (nowMs >= d.next) {
        // (the next nod, asked as the last one ends: of the same order, it waits for it)
        const clip = dozeClip(d.nods, id)
        askMotion(id, clip, nowMs, 2500)
        d.nods++
        d.next = nowMs + MOTIONS[clip].ms - 120
      }
    } else if (!want && napDue(life.sat, life.after, life.awake, talking(id))) {
      life.doze = { until: t + napLength(id, life.naps), nods: 0, next: nowMs }
      life.naps++
      BENCH_DOZE.asleep.add(id)
      GAZE.delete(id)
    }
  }

  // (the marks over their heads)
  const ts = nowMs / 1000
  for (const [id, life] of S.lives) {
    const g = objs.get(id)
    if (!g || !sat(id)) continue
    const e: CrewEmote = nowMs >= life.alarmAt && nowMs < life.alarm ? 'alarm' : life.doze || (life.waking && nowMs < life.waking.at) ? 'doze' : nowMs < (life.glad ?? 0) ? life.gladBy! : 'none'
    if (e === 'none' && !marks.has(id)) continue
    markOf(id, g).e.update(ts, e, 1)
  }
}

/** (item 1807) one sat there glad of a cup of water the owner's brought them: a note over them a moment, a sparkle for the night's best one */
export function benchGlad(id: number, best: boolean) {
  const life = S.lives.get(id)
  if (life) { life.glad = performance.now() + GLAD_MS; life.gladBy = best ? 'sparkle' : 'note' }
}
/** (dev, probes) everyone on the bench sat there `by` s longer (asleep at once, those of them who'd nod off) */
export function benchHurry(by: number) {
  for (const life of S.lives.values()) life.sat += by
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __benchHurry: benchHurry })
