// (item 1694, the owner's 「員工表現不好的時候，老闆會念他，而且這會影響老闆和員工之間的關係。」) What the owner sees from about his shop that
// he'd tell one of his staff off for, or thank them for (game/staff/scold): one of them caught asleep at their post by him (game/staff/doze's
// 'boss'); food stood going cold at the pass while a server stood about free at theirs; a rush got through with no one complaining of the
// wait. Handed to app/domains/bossTell (BOSS_TELL), which decides and says it. And one still sore from it keeps their eyes off him as he
// comes by them (a look away, their head down a moment: HANG_AGAIN). Says it from where he is: he mans his fire, the fish aren't left.
import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { STAFF_DOZE, type DozePhase } from '@/game/staff/doze'
import { DOZE_SEEN } from '@/game/staff/dozeNudge'
import { onBreak } from '@/game/staff/mealBreak'
import { BOSS_TELL, HANG_AGAIN, freshRush, onTheFloor, passBlame, rushStep, SCOLD_NOW, stung } from '@/game/staff/scold'
import { CREW_LOAD, CREW_ROLES, ON_DUTY, OWNER_AT, RUSH, SHOP, STAFF_GAZE } from '@/game/world/shopState'
import { tick } from '@/scene/kit/speed'
import { SERVICE } from '@/shops/grill/bar'

/** how often the shop's looked at (s, real) */
const EVERY = 0.2
/** (ms) seen this recently, about; the owner this recently at his place */
const STALE = 1500
/** (m) the owner this near one still sore: they look away from him; not again for AVOID_GAP (ms) */
const AVOID_NEAR = 1.6, AVOID_GAP = 30000
/** (in development, `__bossSaw`: what was seen and handed on, for the checks) */
const LOG: { what: string; id?: string; at: number; wait?: number }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossSaw: LOG })
const note = (what: string, at: number, id?: string, wait?: number) => { LOG.push({ what, id, at, wait }); if (LOG.length > 60) LOG.splice(0, 30) }

export const BossScold = memo(function BossScold() {
  const s = useRef({
    t: 0, game: 0, doze: new Map<string, DozePhase>(), plates: new Map<string, number>(), idle: new Map<string, number>(), rush: freshRush(),
    avoided: new Map<string, number>(), list: [] as { id: string; idleS: number }[],
  })
  useFrame((_, rdt) => {
    const st = s.current
    st.t += rdt
    if (st.t < EVERY) return
    const dt = tick(Math.min(1, st.t))
    st.t = 0
    st.game += dt
    const now = performance.now()
    const open = SHOP.open
    const ownerHere = now - OWNER_AT.hereAt < STALE
    // (caught asleep by him: as they come to, woken by him)
    for (const [id, d] of STAFF_DOZE) {
      const was = st.doze.get(id)
      if (was === 'doze' && d.phase !== 'doze' && d.by === 'boss' && open) { note('doze', now, id); BOSS_TELL.tell({ kind: 'scold', id, why: 'doze' }) }
      st.doze.set(id, d.phase)
    }
    for (const id of st.doze.keys()) if (!STAFF_DOZE.has(id)) st.doze.delete(id)
    if (!open) { st.plates.clear(); st.idle.clear(); st.rush = freshRush(); return }
    // (food at the pass: how long the longest's stood there, the game's seconds)
    for (const k of SERVICE.waiting.keys()) if (!st.plates.has(k)) st.plates.set(k, st.game)
    let oldest = st.game
    for (const [k, t0] of st.plates) {
      if (!SERVICE.waiting.has(k)) st.plates.delete(k)
      else if (t0 < oldest) oldest = t0
    }
    const wait = st.game - oldest
    // (the servers on and shown, stood free at their post meanwhile: how long each has)
    st.list.length = 0
    for (const [id, w] of DOZE_SEEN) {
      if (!onTheFloor({ server: CREW_ROLES.get(id) === 'server', in: ON_DUTY.in.has(id), leaving: ON_DUTY.out.has(id) || SHOP.walking.has(id), rests: onBreak(id) })) { st.idle.delete(id); continue }
      const free = now - w.seen < STALE && w.awake && w.free && !w.busy && w.standing && wait > 0
      const v = free ? (st.idle.get(id) ?? 0) + dt : 0
      st.idle.set(id, v)
      if (v > 0) st.list.push({ id, idleS: v })
    }
    if (SERVICE.servers > 0 && ownerHere) {
      const who = passBlame(wait, st.list)
      if (who) {
        note('pass', now, who, +wait.toFixed(1))
        BOSS_TELL.tell({ kind: 'scold', id: who, why: 'pass' })
        st.idle.set(who, 0)
      }
    }
    // (a rush: those on, thanked as it's through with no one complaining)
    const r = rushStep(st.rush, CREW_LOAD.value, dt, now, RUSH.at)
    if (r) note(r, now)
    if (r === 'through' && ownerHere) {
      const ids: string[] = []
      for (const id of ON_DUTY.in.keys()) if (!ON_DUTY.out.has(id) && CREW_ROLES.has(id)) ids.push(id)
      if (ids.length) BOSS_TELL.tell({ kind: 'cheer', ids })
    }
    // (one still sore from it, the owner come near them: they look away from him, their head down a moment)
    if (SCOLD_NOW.size && ownerHere) for (const [id, x] of SCOLD_NOW) {
      if (!stung(x.at, now)) { SCOLD_NOW.delete(id); continue }
      // (not while it's being said: a few seconds after)
      if (now - x.at < 8000 || now - (st.avoided.get(id) ?? -1e9) < AVOID_GAP) continue
      const w = DOZE_SEEN.get(id)
      if (!w || now - w.seen > STALE || !w.standing) continue
      if (Math.hypot(w.x - OWNER_AT.x, w.z - OWNER_AT.z) > AVOID_NEAR) continue
      st.avoided.set(id, now)
      STAFF_GAZE.set(id, { x: w.x * 2 - OWNER_AT.x, z: w.z * 2 - OWNER_AT.z, from: now, until: now + 1600 })
      HANG_AGAIN.set(id, now + 150)
      note('avoid', now, id)
    }
  })
  return null
})
