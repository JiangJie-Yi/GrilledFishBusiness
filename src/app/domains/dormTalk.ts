// (item 1684, the owner's 「在二樓私底下的聊天內容也得顯示」) two of those living upstairs, sat awake in the room together, now and then have a
// word in private: over their heads in the room (crewTalk's sayOver) and in the day's log under 二樓. What about, game/staff/dormChat's
// dormTopic (how it stands between them, what the day held); the lines, data/dormTalk's.
import { useEffect, useRef } from 'react'
import { personName } from '@/data/people'
import { DORM_TALK } from '@/data/dormTalk'
import type { Lang } from '@/data/i18n'
import { pairKey, pairNow, WORN_AT } from '@/game/staff/affinity'
import { natureOf } from '@/game/staff/nature'
import { callName } from '@/game/staff/closedTalk'
import { CHAT_MOST, SETTLED_S, chatGap, dormTopic, opener } from '@/game/staff/dormChat'
import { mixed, roll, type Ties } from '@/game/staff/romance'
import { CANDIDATES } from '@/game/staff/hiring'
import type { Rota } from '@/game/staff/shifts'
import { DORM_SAT } from '@/game/world/dormNow'
import { SMALL } from '@/game/staff/moodCues'
import { moodFor, SHOP } from '@/game/world/shopState'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import type { Visit } from '@/game/guests/reputation'
import { sayOver } from '@/shops/grill/staff/crewTalk'
import { getClock } from '@/ui/kit/clockStore'
import type { Worker } from '@/data/staff'
import type { ChatCore } from '@/app/core/chat'

/** a busy night: this many customers or more today */
const BUSY_VISITS = 25
/** raining enough to speak of */
const RAINY = 0.3
/** one word between two of them at a time in the room: the next pair waits this long after one begins (ms) */
const ROOM_GAP = 9000
/** (in development, `__dormTalk()`: the words said upstairs, who to whom, of what, when; `__dormTalkNow()` has the next pair's word at once) */
const LOG: { a: string; b: string; topic: string; at: number; text: [string, string] }[] = []

export function useDormTalk(chatCore: ChatCore, hiredNow: { current: Record<string, Record<string, Rota>> }, pairsNow: { current: Record<string, number> },
  tiesNow: { current: Ties }, visitsNow: { current: Visit[] }) {
  const { langRef, talk } = chatCore
  const st = useRef({ pairs: new Map<string, { day: number; k: number; next: number; last: number }>(), roomAt: -1e9 })
  useEffect(() => {
    const timers = new Set<number>()
    const later = (ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.delete(t); f() }, ms); timers.add(t) }
    const tick = (force = false) => {
      const now = performance.now(), s = st.current
      if (!force && now - s.roomAt < ROOM_GAP) return
      // (those living in, sat awake upstairs long enough to have settled)
      const up: { w: Worker; r: Rota }[] = []
      for (const [shop, ws] of Object.entries(hiredNow.current)) for (const [id, r] of Object.entries(ws)) {
        const since = DORM_SAT.get(id)
        if (!r.lives || since === undefined || (!force && now - since < SETTLED_S * 1000)) continue
        const w = CANDIDATES[shop]?.find((x) => x.id === id)
        if (w) up.push({ w, r })
      }
      if (up.length < 2) return
      const day = SHOP.day, c = getClock()
      const busy = visitsNow.current.reduce((n, v) => n + (v.day === day ? 1 : 0), 0) >= BUSY_VISITS
      const rain = rainAt(weatherOf(businessDay(c.day, c.minute)), c.minute) >= RAINY
      for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) {
        const A = up[i], B = up[j], key = pairKey(A.w.id, B.w.id)
        let p = s.pairs.get(key)
        // (a night's words begun afresh each business day, the first a little sooner than the rest)
        if (!p || p.day !== day) s.pairs.set(key, (p = { day, k: 0, next: now + chatGap(key, day, 0) * 400, last: -1 }))
        if (!force && (p.k >= CHAT_MOST || now < p.next)) continue
        const worn = (r: Rota) => r.fatigue >= WORN_AT, praised = (r: Rota) => r.praised === day
        const tie = tiesNow.current[key]
        const topic = dormTopic(tie, pairNow(pairsNow.current, A.w.id, B.w.id, natureOf(A.w), natureOf(B.w)), mixed(A.w.look, B.w.look), day,
          { worn: worn(A.r) || worn(B.r), praised: praised(A.r) || praised(B.r), busy, rain }, p.k, key)
        // (who begins: the one worn out, or praised, of their own day; else either)
        let first = opener(key, day, p.k) === 0 ? (A.w.id < B.w.id ? A : B) : (A.w.id < B.w.id ? B : A)
        if (topic === 'tired') first = worn(A.r) ? A : B
        else if (topic === 'praised') first = praised(A.r) ? A : B
        const second = first === A ? B : A
        const lang: Lang = langRef.current
        const pool = DORM_TALK[topic][lang]
        let n = Math.floor(roll(key, day, 51 + p.k) * pool.length)
        if (pool.length > 1 && n === p.last) n = (n + 1) % pool.length
        const nameA = personName(first.w, lang), nameB = personName(second.w, lang)
        const [said, answer] = pool[n].map((x, q) => x.replaceAll('{n}', callName(q === 0 ? nameB : nameA, lang)))
        const one = sayOver(first.w.id, said, 0, 3200)
        const replyAt = one.after + Math.max(1200, one.hold - 700)
        sayOver(second.w.id, answer, replyAt, 3200)
        // (and their faces as they say it: shy between two sweet on each other or going out, cross at odds, glad as good friends)
        const face = topic === 'spat' || topic === 'cold' ? 'mad' : topic === 'newlove' || topic === 'dating' || topic === 'crush' ? 'shy' : topic === 'close' || topic === 'praised' ? 'happy' : null
        if (face) { moodFor(first.w.id, face, 4200, { size: SMALL }); later(replyAt, () => moodFor(second.w.id, face, 4200, { size: SMALL })) }
        // (by name, as the rest of the staff's words in the log are: shopDay's sayStaff)
        const line = (who: string, text: string) => `${who}${lang === 'ja' ? '「' : lang === 'en' ? ': ' : '：'}${text}${lang === 'ja' ? '」' : ''}`
        talk('dorm', line(nameA, said))
        later(replyAt, () => talk('dorm', line(nameB, answer)))
        Object.assign(p, { k: p.k + 1, next: now + chatGap(key, day, p.k + 1) * 1000, last: n })
        s.roomAt = now
        if (import.meta.env.DEV) { LOG.push({ a: first.w.id, b: second.w.id, topic, at: now, text: [said, answer] }); if (LOG.length > 40) LOG.splice(0, 20) }
        return
      }
    }
    const t = window.setInterval(() => tick(), 1000)
    if (import.meta.env.DEV) Object.assign(window, { __dormTalk: () => LOG, __dormTalkNow: () => tick(true) })
    return () => { window.clearInterval(t); for (const x of timers) window.clearTimeout(x); timers.clear() }
  }, [hiredNow, pairsNow, tiesNow, visitsNow, langRef, talk])
}
