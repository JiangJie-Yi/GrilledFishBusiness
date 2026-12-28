// (item 1684, the owner's 「關係好後再一樓工作時的互動也會有變化」) Two of the staff at work downstairs coming near each other: a couple (game/
// staff/romance's dating) nod, smile shyly and, a hand free, give a little wave; good friends nod and smile; at odds, one looks away, cross.
// (Item 1960: teasing, one grins and the other goes shy; something between them, both of them do.)
// Short (a nod NOD_S, a look LOOK_S, a wave WAVE_S), at most once in GREET_GAP for a pair; nothing of where they go or what they're at
// changes (StaffFigure turns the head and body only, a free hand only), so none of it's in anyone's way or through anything.
import { memo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { pairKey, pairNow } from '@/game/staff/affinity'
import { natureBy } from '@/game/staff/nature'
import { GREET_GAP, GREET_NEAR, LOOK_S, greetOf } from '@/game/staff/romance'
import { CREW_NOD, TIES_NOW } from '@/game/world/dormNow'
import { COMFORT_AT, SCOLD_NOW, stung } from '@/game/staff/scold'
import { CREW_ROLES, moodFor, ON_DUTY, STAFF_GAZE } from '@/game/world/shopState'
import { chainShown } from './staffFigures'
import { dayPart, DOOR_GREETED, metOn } from '@/game/staff/doorGreet'
import { firstMeeting } from '@/game/staff/courierMeet'
import { doorLines } from '@/data/doorGreetLines'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { sayOver } from './crewTalk'

/** how often they're looked at (s), and the figures found again (s) */
const EVERY = 0.2, FIND_EVERY = 2
/** going faster than this (m/s), passing by; else stood near each other (a hand-over at the pass, side by side at the board) */
const PASSING = 0.3
/** (item 2002) a hello as two of them meet for the first time that day: none sooner than this after another, nor one of theirs than this after their own last (ms); else the nod alone */
const HELLO_GAP = 3500, HELLO_HUSH = 25000
/** (in development, `__crewGreets`: the last few greetings, who, how, when (performance.now()'s), for the checks) */
const LOG: { a: string; b: string; how: string; at: number; d: number }[] = []
const IDS: string[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __crewGreets: LOG })

const langNow = () => (document.documentElement.lang.startsWith('ja') ? 'ja' : document.documentElement.lang.startsWith('en') ? 'en' : 'zh') as Lang

export const CrewGreet = memo(function CrewGreet() {
  const scene = useThree((s) => s.scene)
  const s = useRef({ t: 0, find: 1e9, figs: new Map<string, THREE.Object3D[]>(), was: new Map<string, THREE.Vector3>(), last: new Map<string, number>(), hello: -1e9, said: new Map<string, number>() })
  const P = useRef(new Map<string, { p: THREE.Vector3; v: number }>())
  useFrame((_, dt) => {
    const st = s.current
    st.t += dt
    st.find += dt
    if (st.t < EVERY) return
    const step = st.t
    st.t = 0
    const { ties, pairs } = TIES_NOW
    // (nothing between any two of them worth a greeting: nothing to look at)
    let any = false
    for (const t of Object.values(ties)) if (t.s || t.q || (t.r ?? 0) >= 2) { any = true; break }
    if (!any) for (const v of Object.values(pairs)) if (v >= 80) { any = true; break }
    // (item 1694: or one of them sore from the owner's telling-off just now)
    if (!any && SCOLD_NOW.size) any = true
    // (item 2002: or two of those in who haven't met yet today)
    const clock = getClock(), met = metOn(businessDay(clock.day, clock.minute))
    let on = 0
    for (const id of ON_DUTY.in.keys()) if (!ON_DUTY.out.has(id)) on++
    if (!any && met.size >= (on * (on - 1)) / 2) return
    if (st.find >= FIND_EVERY) {
      st.find = 0
      st.figs.clear()
      scene.traverse((q) => {
        const id = q.userData.staffId as string | undefined
        if (id && CREW_ROLES.has(id)) { const l = st.figs.get(id); if (l) l.push(q); else st.figs.set(id, [q]) }
      })
    }
    // (where each of those at work downstairs is, shown, and how fast they're going)
    // (each one's vectors kept and written over: nothing new made as they're looked at)
    const at = P.current
    for (const e of at.values()) e.v = -1
    for (const [id, list] of st.figs) {
      if (!ON_DUTY.in.has(id) || ON_DUTY.out.has(id)) continue
      const o = list.find((q) => q.parent && chainShown(q))
      if (!o) continue
      let e = at.get(id)
      if (!e) at.set(id, (e = { p: new THREE.Vector3(), v: 0 }))
      o.getWorldPosition(e.p)
      const w = st.was.get(id)
      e.v = w ? Math.hypot(e.p.x - w.x, e.p.z - w.z) / step : 0
      if (w) w.copy(e.p)
      else st.was.set(id, e.p.clone())
    }
    const now = performance.now()
    const ids = IDS
    ids.length = 0
    for (const [id, e] of at) if (e.v >= 0) ids.push(id)
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j], A = at.get(a)!, B = at.get(b)!
      const d = Math.hypot(A.p.x - B.p.x, A.p.z - B.p.z)
      if (d > GREET_NEAR || Math.abs(A.p.y - B.p.y) > 0.5) continue
      const k = pairKey(a, b)
      if (now - (st.last.get(k) ?? -1e9) < GREET_GAP * 1000) continue
      // (item 1701: greeted each other at the door a moment ago (DoorGreet): not again as they pass)
      if (now - (DOOR_GREETED.get(k) ?? -1e9) < GREET_GAP * 1000) continue
      // (item 1694: one of them told off by the owner a little while ago, a colleague who gets on with them gives them a nod, a look of
      // sympathy; nothing back from them but a sheepish look)
      const sa = stung(SCOLD_NOW.get(a)?.at, now) && now - SCOLD_NOW.get(a)!.at > 5000, sb = stung(SCOLD_NOW.get(b)?.at, now) && now - SCOLD_NOW.get(b)!.at > 5000
      const v = pairNow(pairs, a, b, natureBy(a), natureBy(b)), tied = greetOf(ties[k], v), first = firstMeeting(met.has(k), v, tied === 'snub')
      // (item 2002: met for the first time today: a nod each and a hello; not on good terms, the one looks away and the other leaves it)
      const how = tied ?? ((sa || sb) && v >= COMFORT_AT ? 'comfort' : null) ?? (first === 'hello' ? 'first' : first === 'cold' ? 'snub' : null)
      if (first) met.add(k)
      if (!how) continue
      st.last.set(k, now)
      const passing = A.v > PASSING || B.v > PASSING
      LOG.push({ a, b, how, at: now, d: +d.toFixed(2) })
      if (LOG.length > 40) LOG.splice(0, 20)
      const look = (x: string, to: THREE.Vector3, away = false) => {
        const me = at.get(x)!.p
        const tx = away ? me.x * 2 - to.x : to.x, tz = away ? me.z * 2 - to.z : to.z
        STAFF_GAZE.set(x, { x: tx, z: tz, from: now, until: now + LOOK_S * 1000, crew: true })
      }
      if (how === 'comfort') {
        const sore = sa ? a : b, mate = sore === a ? b : a
        look(mate, at.get(sore)!.p)
        CREW_NOD.set(mate, { at: now, wave: false })
        look(sore, at.get(mate)!.p)
        moodFor(sore, 'shy', LOOK_S * 1000)
        continue
      }
      if (how === 'snub') {
        // (the one of them who's stood (or the first) looks away, cross; the other a little hurt, says nothing)
        const who = A.v <= B.v ? a : b, other = who === a ? b : a
        look(who, at.get(other)!.p, true)
        // (item 1827: in passing, their face alone)
        moodFor(who, 'mad', LOOK_S * 1000, { size: 0 })
        continue
      }
      // (item 1960: something between them: their eyes meet, the one goes red and looks down at their work, then the other; teasing, a grin and a nod, the other one shy)
      if (how === 'shy' || how === 'tease') {
        const first = ties[k]?.by === b ? b : a, other = first === a ? b : a
        look(first, at.get(other)!.p)
        look(other, at.get(first)!.p)
        moodFor(first, how === 'shy' ? 'shy' : 'happy', LOOK_S * 1000 + 300, { size: 0 })
        moodFor(other, 'shy', LOOK_S * 1000 + (how === 'shy' ? 700 : 300), { size: 0 })
        if (how === 'tease') CREW_NOD.set(first, { at: now, wave: false })
        continue
      }
      // (item 2002: the hello from the one of them who's stood)
      const says = A.v <= B.v ? a : b
      if (first === 'hello' && now - st.hello > HELLO_GAP && now - (st.said.get(says) ?? -1e9) > HELLO_HUSH) {
        st.hello = now
        st.said.set(says, now)
        const pool = doorLines('hi', dayPart(clock.minute % 1440), langNow())
        sayOver(says, pool[Math.floor(Math.random() * pool.length)], 250, 1800)
      }
      // (a couple: a nod, a shy smile, a little wave going by; friends: a nod and a smile. Stood near each other, a look and a smile)
      for (const [x, y] of [[a, b], [b, a]] as const) {
        look(x, at.get(y)!.p)
        moodFor(x, how === 'sweet' ? 'shy' : 'happy', LOOK_S * 1000 + 300, { size: 0 })
        CREW_NOD.set(x, { at: now + (x === b ? 180 : 0), wave: how === 'sweet' && passing && x === a })
      }
    }
  })
  return null
})
