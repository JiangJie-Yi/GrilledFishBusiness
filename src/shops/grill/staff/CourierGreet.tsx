// (item 2002, the owner's 「圖5，送貨員來要有互動感，包括客人或任何人也需要，不能無視(除非同事間感情不好)。」) A supplier's driver on foot at the shop (guestbar/delivery, COURIER), and those he comes by: as he
// calls hello the owner and the crew look round and nod, the nearest of them free to has a word for him; whoever he goes by gets a nod off him and gives him one, a customer now and then a word; as
// he's off, a goodbye (game/staff/courierMeet's, data/courierLines). Heads and voices only: nobody's way, work or hands are changed by it. And the owner, somebody stood before him, talks to them
// or keeps quiet: his muttering, his phone's and his book's lines wait (OWNER_CHAT, as over a word with one of his staff).
import { memo, useEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Lang } from '@/data/i18n'
import { COURIER_SAYS, LINE_ASIDE, toCourier } from '@/data/courierLines'
import { isChild, kindOf } from '@/data/guests'
import { circleOf } from '@/game/guests/acquaint'
import { HANDS_BUSY } from '@/game/guests/pastime'
import { COLD_BOND, facedBy, HEARS, hisNod, hisWord, meets, type GuestKind, type MeetAct, type Near, type When } from '@/game/staff/courierMeet'
import { FOLK_STANCE } from '@/game/world/doorGround'
import { CREW_NOD } from '@/game/world/dormNow'
import { CREW_BONDS, CREW_SPOTS, GAZE, ON_DUTY, OWNER_AT, OWNER_CHAT, OWNER_HEED, STAFF_GAZE, STAFF_IDLE, STAFF_TALK } from '@/game/world/shopState'
import { GUEST_SAYING } from '@/game/world/speechPace'
import { PHONES_HELD } from '@/scene/people/phoneHold'
import { FED, TILL_STATE } from '@/shops/grill/bar'
import { LANTERN_WALKER } from '@/shops/grill/guestbar/candleParts'
import type { Shown } from '@/shops/grill/guestbar/seats'
import { COURIER, isCourier, SIGNING } from '@/shops/grill/guestbar/vanNow'
import { VAN_WAY } from '@/shops/grill/guestbar/vanWay'
import { managerSat } from '@/shops/grill/till/paying'
import { sayOver } from './crewTalk'

/** how often they're looked at (s); going faster than this (m/s), on their way; how long a look's held (ms), his own at somebody he goes by */
const EVERY = 0.15, GOING = 0.3, LOOK_MS = 1700, HIS_LOOK = 900
/** no word of his own (「借過」) sooner than this after his last (ms); somebody still before the owner looked at again within this (ms) */
const HIS_GAP = 6000, BEFORE_MS = 700
const NONE: ReadonlySet<string> = new Set()
/** (in development, `__courierMeets`: the last few: when, who, what they did and said) */
const LOG: { when: When | 'he' | 'before'; id: string; act?: string; say?: string; d: number; at: number }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __courierMeets: LOG })
const note = (x: (typeof LOG)[number]) => { if (import.meta.env?.DEV) { LOG.push(x); if (LOG.length > 60) LOG.splice(0, 20) } }

const langNow = () => (document.documentElement.lang.startsWith('ja') ? 'ja' : document.documentElement.lang.startsWith('en') ? 'en' : 'zh') as Lang
const oneOf = (a: readonly string[]) => a[Math.floor(Math.random() * a.length)]
/** what a customer's like, for what they'd say to him */
const guestKind = (id: number): GuestKind => (isChild(id) ? 'child' : kindOf(id).kind === 'grandpa' || kindOf(id).kind === 'grandma' ? 'old' : circleOf(id) === 'neighbours' ? 'regular' : 'plain')

type Spot = { x: number; z: number; v: number; at: number }
type Found = Near & { x: number; z: number; still: boolean }

export const CourierGreet = memo(function CourierGreet({ shown, onSay }: { shown: RefObject<readonly Shown[]>; onSay?: (who: 'chef' | 'guest', text: string, guest?: number) => void }) {
  const s = useRef({ t: 0, order: -1, seen: new Set<string>(), nodded: new Set<string>(), said: new Set<string>(), hello: -1e9, bye: -1e9, wordAt: -1e9, was: new Map<string, Spot>(), aside: false })
  const say = useRef(onSay)
  useEffect(() => { say.current = onSay })
  const timers = useRef(new Set<number>())
  useEffect(() => { const T = timers.current; return () => { for (const h of T) window.clearTimeout(h); T.clear() } }, [])
  useFrame((_, dt) => {
    const st = s.current
    st.t += dt
    if (st.t < EVERY) return
    st.t = 0
    const now = performance.now(), here = now - OWNER_AT.hereAt < 600
    // (item 2022: his truck's horn at the line outside: the first of them to step in has a word for the rest, more often than not)
    if (!VAN_WAY.toots) st.aside = false
    else if (!st.aside && VAN_WAY.made.length) {
      st.aside = true
      const id = VAN_WAY.made.find((q) => !isChild(q) && !PHONES_HELD.has(q))
      if (id !== undefined && shown.current?.some((q) => q.id === id) && Math.random() < 0.75) say.current?.('guest', oneOf(LINE_ASIDE[langNow()]), id)
    }
    if (!COURIER.on) {
      if (st.order >= 0) { st.order = -1; st.was.clear() }
      if (here) before(now, null)
      return
    }
    if (st.order !== COURIER.id) { st.order = COURIER.id; st.seen.clear(); st.nodded.clear(); st.said.clear() }
    const list = near(now, here), ask = SIGNING.ask, signs = ask?.here && !ask.done ? ask : null
    // (whoever's signing for it has their own to say to him, over the board)
    const rest = signs ? list.filter((n) => (signs.who === 'owner' ? n.kind !== 'owner' : n.id !== signs.by)) : list
    const up = saying(now)
    if (COURIER.helloAt > st.hello) { st.hello = COURIER.helloAt; play('come', rest, up) }
    else if (COURIER.byeAt > st.bye) { st.bye = COURIER.byeAt; play('go', list, up) }
    else if (!signs) {
      const n = hisNod(rest, st.nodded)
      if (n) {
        const at = rest.find((x) => x.id === n.id)!
        st.nodded.add(n.id)
        CREW_NOD.set(COURIER.who, { at: now, wave: false })
        STAFF_GAZE.set(COURIER.who, { x: at.x, z: at.z, from: now, until: now + HIS_LOOK, crew: true, works: true })
        const w = hisWord({ carrying: COURIER.carrying, inside: COURIER.inside, toDoor: COURIER.waits && n.kind === 'guest', saying: up })
        if (w && !st.said.has(w) && now - st.wordAt > HIS_GAP) {
          st.said.add(w); st.wordAt = now
          sayOver(COURIER.who, oneOf(COURIER_SAYS[w][langNow()]), 0, 1800)
          note({ when: 'he', id: n.id, say: w, d: +n.d.toFixed(2), at: now })
        } else note({ when: 'he', id: n.id, act: 'nod', d: +n.d.toFixed(2), at: now })
      }
      play('by', rest, up)
    }
    if (here) before(now, list)
  })

  /** those about him who're to be seen, how far, and whether they're free to */
  function near(now: number, here: boolean): Found[] {
    const st = s.current, out: Found[] = []
    const add = (id: string, kind: Near['kind'], x: number, z: number, more: Partial<Near>) => {
      const d = Math.hypot(x - COURIER.x, z - COURIER.z), was = st.was.get(id)
      if (d > HEARS[kind]) { if (was) st.was.delete(id); return }
      let v = 0
      if (was) { const t = (now - was.at) / 1000; v = t > 0.02 && t < 1 ? Math.hypot(x - was.x, z - was.z) / t : was.v; was.x = x; was.z = z; was.v = v; was.at = now } else st.was.set(id, { x, z, v, at: now })
      out.push({ id, kind, d, x, z, still: v <= GOING, going: v > GOING, ...more })
    }
    const walker = CREW_SPOTS.get(LANTERN_WALKER)
    if (here) add('owner', 'owner', OWNER_AT.x, OWNER_AT.z, { busy: now - OWNER_AT.freeAt > 600 })
    else if (walker && now - walker.seen < 400) add('owner', 'owner', walker.x, walker.z, {})
    for (const [id, p] of CREW_SPOTS) if (now - p.seen < 400 && !isCourier(id) && ON_DUTY.in.has(id) && !ON_DUTY.out.has(id)) add(id, 'staff', p.x, p.z, { busy: id === managerSat() ? TILL_STATE.k >= 0 : !STAFF_IDLE.has(id), cold: (CREW_BONDS.get(id) ?? 50) <= COLD_BOND })
    for (const [id, p] of FOLK_STANCE) {
      if (Math.abs(p.y - COURIER.y) > 1.6) continue
      const g = shown.current?.find((x) => x.id === id)
      if (g?.phase === 'wcIn' || g?.phase === 'wcWash') continue
      add(String(id), 'guest', p.x, p.z, { is: guestKind(id), busy: (HANDS_BUSY.get(id) ?? 0) > 1, mouth: !g || FED.has(id) || PHONES_HELD.has(id) || (GUEST_SAYING.get(id)?.until ?? 0) > now })
    }
    return out
  }
  /** how many bubbles are up about him just now, his own among them */
  function saying(now: number) {
    let n = 0
    for (const w of STAFF_TALK) if (w.at <= now && w.until > now) { const p = w.id === COURIER.who ? COURIER : w.id === 'owner' ? OWNER_AT : CREW_SPOTS.get(w.id); if (p && Math.hypot(p.x - COURIER.x, p.z - COURIER.z) < 4) n++ }
    for (const [id, g] of GUEST_SAYING) if (g.until > now) { const p = FOLK_STANCE.get(id); if (p && Math.hypot(p.x - COURIER.x, p.z - COURIER.z) < 3) n++ }
    return n
  }
  function play(when: When, list: readonly Found[], up: number) {
    const st = s.current, acts = meets(when, list, when === 'go' ? NONE : st.seen, up, Math.random())
    for (const a of acts) {
      const n = list.find((x) => x.id === a.id)!
      st.seen.add(a.id)
      const h = window.setTimeout(() => { timers.current.delete(h); act(a, n, when) }, a.at)
      timers.current.add(h)
    }
  }
  function act(a: MeetAct, n: Found, when: When) {
    if (!COURIER.on) return
    const now = performance.now(), nods = a.act === 'nod', { x, z } = COURIER
    const text = a.say ? oneOf(toCourier(n.kind === 'guest' ? n.is ?? 'plain' : n.kind, when, COURIER.van, COURIER.inside || COURIER.allIn, langNow())) : ''
    note({ when, id: a.id, act: a.act, ...(text ? { say: text } : {}), d: +n.d.toFixed(2), at: now })
    if (n.kind === 'owner') {
      // (his head round to him from whatever he's at; free, the whole of him)
      Object.assign(OWNER_HEED, { x, z, at: now, until: now + LOOK_MS, nod: nods })
      if (now - OWNER_AT.freeAt < 600) heed(now, COURIER.who, LOOK_MS + 300)
      // (out by the door himself: the figure he walks about in)
      if (now - OWNER_AT.hereAt > 600) { STAFF_GAZE.set(LANTERN_WALKER, { x, z, from: now, until: now + LOOK_MS, crew: true, works: true }); if (nods) CREW_NOD.set(LANTERN_WALKER, { at: now + 120, wave: false }) }
      if (text) sayOver('owner', text, 0, 2000)
    } else if (n.kind === 'staff') {
      STAFF_GAZE.set(a.id, { x, z, from: now, until: now + LOOK_MS, crew: true, works: true })
      if (nods) CREW_NOD.set(a.id, { at: now + 120, wave: false })
      if (text) sayOver(a.id, text, 0, 2000)
    } else {
      const id = Number(a.id), g = GAZE.get(id)
      // (not over a look of theirs at somebody serving them, their thanks in it)
      if (!g || g.until < now || g.turn !== undefined) GAZE.set(id, { x, z, from: now, until: now + LOOK_MS, nod: nods, walk: true })
      if (text && shown.current?.some((q) => q.id === id)) say.current?.('guest', text, id)
    }
  }
  /** the owner to `who` for so long: turned to them, none of his own said meanwhile */
  function heed(now: number, who: string, ms: number) {
    if (now > OWNER_CHAT.until || !OWNER_CHAT.who) { OWNER_CHAT.who = who; OWNER_CHAT.from = now }
    OWNER_CHAT.until = Math.max(OWNER_CHAT.until, now + ms)
  }
  /** somebody stood before him: the driver, a customer up and about; he's nothing to say to himself (the bar's customers sat across his fire from him are none of these) */
  function before(now: number, list: readonly Found[] | null) {
    const who = COURIER.on ? facedBy(OWNER_AT, [{ x: COURIER.x, z: COURIER.z, id: COURIER.who }]) : null
    let guest: { x: number; z: number; id: string } | null = null
    if (!who) {
      const up: { x: number; z: number; id: string }[] = []
      for (const g of shown.current ?? []) if (g.phase !== 'sit') { const p = FOLK_STANCE.get(g.id); if (p && Math.abs(p.y - OWNER_AT.y) < 1.6 && Math.hypot(p.x - OWNER_AT.x, p.z - OWNER_AT.z) < 2) up.push({ x: p.x, z: p.z, id: String(g.id) }) }
      guest = up.length ? facedBy(OWNER_AT, up) : null
    }
    if (!who && !guest) return
    heed(now, who ? COURIER.who : '', BEFORE_MS)
    if (list && who) note({ when: 'before', id: 'owner', d: +Math.hypot(OWNER_AT.x - COURIER.x, OWNER_AT.z - COURIER.z).toFixed(2), at: now })
  }
  return null
})
