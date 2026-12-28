// (item 1701, the owner's 「員工進門，彼此的互動及打招呼要有，必較有活人感。」) One of the staff come in at a door for the day, or setting off home:
// those of their colleagues in and near see them and greet them as game/staff/doorGreet has it (a look, a nod, a wave, a hand raised, a pat on
// the shoulder; a hello for the time of day, 「辛苦了」), over their heads (crewTalk's sayOver, after whatever the one at the door is saying
// to the owner: closedTalk's hello and goodbye). Nothing of where anyone goes or what they're at changes: StaffFigure turns the head and a
// free hand only (CREW_NOD, STAFF_GAZE), so none of it's in anyone's way or eats into their work. Those two greeted at the door aren't
// greeted again as they pass (CrewGreet's, by DOOR_GREETED).
import { memo, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { dayPart, doorGreets, DOOR_GREETED, DOOR_NEAR, metOn, type DoorAct, type Mate } from '@/game/staff/doorGreet'
import { doorLines } from '@/data/doorGreetLines'
import { pairKey, pairNow } from '@/game/staff/affinity'
import { natureBy } from '@/game/staff/nature'
import { CREW_NOD, TIES_NOW } from '@/game/world/dormNow'
import { CREW_ROLES, moodFor, ON_DUTY, OWNER_AT, STAFF_GAZE, STAFF_TALK } from '@/game/world/shopState'
import { backFromBreak, onBreak } from '@/game/staff/mealBreak'
import { businessDay } from '@/game/world/weather'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { COMMUTERS } from './commuteWalk'
import { isCourier } from '@/shops/grill/guestbar/vanNow'
import { sayOver } from './crewTalk'
import { chainShown } from './staffFigures'

/** how often they're looked at (s), and the figures found again (s); going faster than this (m/s), at something; how long a look's held (ms) */
const EVERY = 0.2, FIND_EVERY = 2, MOVING = 0.3, LOOK_MS = 1800
/** what the one at the door says first (to the owner) waited for this long (ms) before the rest begins; the rest a beat after it's out */
const WAIT_SAY = 900, AFTER_SAY = 350
/** going home, a word of theirs as near ago as this (ms) was their goodbye */
const SAID_MS = 10000
/** (ms) one who's said a word of greeting at the door this lately only nods to the next in: several in together, the same 「辛苦了」 six times over */
const HUSH_MS = 8000
/** (in development, `__doorGreets`: the last few, who, which way, what, when) */
const LOG: { id: string; dir: 'in' | 'out'; acts: DoorAct[]; at: number; p?: number[]; shown?: boolean }[] = []
/** (in development, `__doorSeen`: every walk in or home seen, with how many were near enough to greet them, of how many shown) */
const SEEN: { id: string; dir: 'in' | 'out'; mates: number; all: number; at: number }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __doorGreets: LOG, __doorSeen: SEEN })

const langNow = () => (document.documentElement.lang.startsWith('ja') ? 'ja' : document.documentElement.lang.startsWith('en') ? 'en' : 'zh') as Lang

export const DoorGreet = memo(function DoorGreet() {
  const scene = useThree((s) => s.scene)
  const s = useRef({ t: 0, find: 1e9, figs: new Map<string, THREE.Object3D>(), all: new Map<string, THREE.Object3D[]>(), said: new Map<string, number>(), was: new Map<string, THREE.Vector3>(), v: new Map<string, number>(), seen: new Set<string>() })
  const timers = useRef<number[]>([])
  useEffect(() => () => { for (const h of timers.current) window.clearTimeout(h); timers.current.length = 0 }, [])
  useFrame((_, dt) => {
    const st = s.current
    st.t += dt
    st.find += dt
    if (st.t < EVERY) return
    const step = st.t
    st.t = 0
    if (st.find >= FIND_EVERY) {
      st.find = 0
      st.figs.clear()
      st.all.clear()
      scene.traverse((q) => {
        const id = q.userData.staffId as string | undefined
        if (!id || !CREW_ROLES.has(id) || !q.parent) return
        const all = st.all.get(id)
        if (all) all.push(q)
        else st.all.set(id, [q])
        if (chainShown(q)) st.figs.set(id, q)
      })
    }
    // (how fast each one shown is going: at something, or free)
    for (const [id, o] of st.figs) {
      const p = o.getWorldPosition(new THREE.Vector3())
      const w = st.was.get(id)
      st.v.set(id, w ? Math.hypot(p.x - w.x, p.z - w.z) / step : 0)
      if (w) w.copy(p)
      else st.was.set(id, p)
    }
    // (a walk home just begun: greeted by those near then, once. A walk in: greeted as soon as they're near one of those in on the same floor
    // (through the door a few steps; down the stair from their room, at its foot), once; not at all if nobody's near all the way in)
    for (const id of st.seen) if (!COMMUTERS.get(id)?.trip) st.seen.delete(id)
    for (const [id, c] of COMMUTERS) {
      // (item 1977: a supplier's driver's none of them come in to work; item 1999: nor is one of them carrying his boxes in)
      if (!c.trip || c.port || st.seen.has(id) || isCourier(id)) continue
      const dir: 'in' | 'out' = c.dir ?? (ON_DUTY.out.has(id) ? 'out' : 'in')
      // (not while they can't be seen: coming down the stair behind the staff's door, drawn in turn with its pane, they were greeted through the
      // wall; waited for till they're out in the room)
      if (!seen(id)) continue
      if (greet(id, dir, c.p) || dir === 'out') st.seen.add(id)
    }
  })
  /** whether they're drawn now (any figure of theirs shown, itself and all over it; one not among the figures at the last look, not yet) */
  function seen(id: string) {
    return !!s.current.all.get(id)?.some((o) => !!o.parent && chainShown(o))
  }
  /** greeted (or, going home, looked for anyone near to): whether it's done */
  function greet(me: string, dir: 'in' | 'out', at: THREE.Vector3) {
    const st = s.current, now = performance.now()
    const { ties, pairs } = TIES_NOW
    const mates: Mate[] = []
    for (const [id, o] of st.figs) {
      if (id === me || !ON_DUTY.in.has(id) || ON_DUTY.out.has(id) || COMMUTERS.get(id)?.trip) continue
      const p = st.was.get(id)
      if (!p || Math.abs(p.y - at.y) > 0.6 || !o.parent) continue
      const d = Math.hypot(p.x - at.x, p.z - at.z)
      if (d > DOOR_NEAR) continue
      const k = pairKey(me, id)
      // (busy: walking somewhere. One stood at their work (their board, the till) nods and says hello as they work: head and voice only)
      mates.push({ id, d, busy: (st.v.get(id) ?? 0) > MOVING, tie: ties[k], bond: pairNow(pairs, me, id, natureBy(me), natureBy(id)) })
    }
    if (dir === 'in' && !mates.length) return false
    // (going home, their 「先走了」 said to the owner just now (closedTalk's goodbye) or he's there to say it to: not said again to the rest)
    const said = now - OWNER_AT.hereAt < 600 || STAFF_TALK.some((w) => w.id === me && now - w.at < SAID_MS)
    // (item 1975: off for their break, or in again from it: no 「辛苦了」 for the night)
    const c = getClock(), acts = doorGreets(dir, me, mates, Math.random(), said, dir === 'out' ? onBreak(me) : backFromBreak(me, businessDay(c.day, c.minute)))
    if (import.meta.env?.DEV) { SEEN.push({ id: me, dir, mates: mates.length, all: st.figs.size, at: now }); if (SEEN.length > 40) SEEN.splice(0, 20) }
    if (!acts.length) return true
    LOG.push({ id: me, dir, acts, at: now, ...(import.meta.env?.DEV ? { p: [at.x, at.y, at.z].map((v) => Math.round(v * 100) / 100), shown: seen(me) } : {}) })
    if (LOG.length > 30) LOG.splice(0, 15)
    const met = metOn(businessDay(c.day, c.minute))
    for (const a of acts) if (a.who !== me) { DOOR_GREETED.set(pairKey(me, a.who), now); met.add(pairKey(me, a.who)) }
    // (what the one at the door's saying first (to the owner) out before the rest begins: nobody talks over them)
    const lead = () => {
      const w = STAFF_TALK.find((x) => x.id === me && x.out > performance.now() - 200)
      return w ? Math.max(0, w.out - performance.now() + AFTER_SAY) : 0
    }
    const later = (ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)) }
    later(WAIT_SAY, () => {
      const base = lead(), part = dayPart(minutesNow() % 1440), lang = langNow()
      for (const a of acts) later(base + a.at, () => act(a, part, lang))
    })
    return true
  }
  function act(a: DoorAct, part: ReturnType<typeof dayPart>, lang: Lang) {
    const st = s.current, now = performance.now()
    const me = st.was.get(a.who) ?? COMMUTERS.get(a.who)?.p, to = st.was.get(a.to) ?? COMMUTERS.get(a.to)?.p
    if (!me || !to) return
    const away = a.act === 'away'
    STAFF_GAZE.set(a.who, { x: away ? me.x * 2 - to.x : to.x, z: away ? me.z * 2 - to.z : to.z, from: now, until: now + LOOK_MS, crew: true })
    if (a.act === 'nod' || a.act === 'wave') CREW_NOD.set(a.who, { at: now, wave: a.act === 'wave' })
    else if (a.act === 'hand') CREW_NOD.set(a.who, { at: now, wave: true, hand: true })
    else if (a.act === 'pat') CREW_NOD.set(a.who, { at: now, wave: false, pat: { x: to.x, z: to.z } })
    // (item 1827: in passing, their face alone)
    if (a.mood) moodFor(a.who, a.mood, LOOK_MS + 400, { size: 0 })
    // (greeted at the door just now, a word said: only the nod to the next one in)
    if (a.say && now - (st.said.get(a.who) ?? -1e9) >= HUSH_MS) {
      st.said.set(a.who, now)
      const pool = doorLines(a.say, part, lang)
      sayOver(a.who, pool[Math.floor(Math.random() * pool.length)], 0, 2200)
    }
  }
  return null
})
