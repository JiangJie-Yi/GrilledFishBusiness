// (item 1684, the owner's 「在二樓私底下的聊天內容也得顯示」) two of those living upstairs, sat awake in the room together, now and then have a
// word in private: over their heads in the room (crewTalk's sayOver) and in the day's log under 二樓. What about, game/staff/dormChat's
// dormTopic (how it stands between them, what the day held); the lines, data/dormTalk's.
// (item 1960: said when the two of them are sat down to a chat, a word soon after the last, the first CHAT_MOST of the day in the log; and over what they're doing together (game/staff/homeWords:
// a late bite, the television, the game, the housework), over their heads only; and at what they're seen at by how it stands between them (game/staff/heartScenes), that scene's own words, each line
// as its moment in it comes)
import { useEffect, useRef } from 'react'
import { personName } from '@/data/people'
import { DORM_TALK } from '@/data/dormTalk'
import type { GameId } from '@/data/dormGames'
import { HEART_LANG, type HeartLine } from '@/data/heartTalk'
import { PHONE_MUTTER, type Say3 } from '@/data/idleTalk'
import { CALL_MORE } from '@/data/phoneCalls'
import { DORM_LATE, HOME_ALONE, HOME_BOSS, HOME_LAUGH, HOME_RAIN, HOME_TALK, ROOM_WORDS, type BossTopic, type HomeLine } from '@/data/homeTalk'
import type { Lang } from '@/data/i18n'
import { callAt, newPhoneSpan, phoneAt } from '@/game/people/phoneActs'
import { pairKey, pairNow, WORN_AT } from '@/game/staff/affinity'
import { CREW_PHONE, deal, newPack, type Pack } from '@/game/staff/idleActs'
import { natureOf } from '@/game/staff/nature'
import { callName } from '@/game/staff/closedTalk'
import { CHAT_MOST, chatGap, dormTopic, opener, type DormTopic } from '@/game/staff/dormChat'
import { isScene } from '@/game/staff/dormActs'
import { OWNER_AT_HOME, type HomePair } from '@/game/staff/dormHome'
import { FIRST_S, SAY_GAP, homeWords, partOf, type HomeSay } from '@/game/staff/homeWords'
import { roll, type Ties } from '@/game/staff/romance'
import { closingOf, heardBy, scriptsFor, sideOf } from '@/game/staff/sceneWords'
import { CANDIDATES } from '@/game/staff/hiring'
import type { Rota } from '@/game/staff/shifts'
import { DORM_SAT, TIES_NOW } from '@/game/world/dormNow'
import { SMALL } from '@/game/staff/moodCues'
import { CREW_ROLES, moodFor, SHOP, STAFF_TALK } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import type { Visit } from '@/game/guests/reputation'
import { GAME_SPEED } from '@/scene/kit/speed'
import { sayOver } from '@/shops/grill/staff/crewTalk'
import { HOME_VISIT } from '@/shops/grill/bar'
import { AT_HOME, mayBe, phonesDown } from '@/shops/grill/rooms/dorm/homeNow'
import { getClock } from '@/ui/kit/clockStore'
import type { Worker } from '@/data/staff'
import type { ChatCore } from '@/app/core/chat'

/** a busy night: this many customers or more today */
const BUSY_VISITS = 25
/** raining enough to speak of */
const RAINY = 0.3
/** one word between two of them at a time in the room: the next waits this long after the last is said (ms) */
const ROOM_GAP = 2600
/** a line at a scene's set going this long before its moment (ms: a tick of the clock below, and a little) */
const AHEAD = 560
/** the room not looked at for this long, nothing's said in it (ms) */
const LOOKED = 1500
/** a word under one's breath at one's phone: how likely as it makes them laugh; none of those that are only said at work */
const MUTTERS = 0.6, AT_WORK = /下班/
const SPAN = newPhoneSpan()
/** (in development, `__dormTalk()`: the words said upstairs, who to whom, of what, when; `__dormTalkNow()` has the next pair's word at once) */
const LOG: { a: string; b: string; topic: string; at: number; text: [string, string] }[] = []

export function useDormTalk(chatCore: ChatCore, hiredNow: { current: Record<string, Record<string, Rota>> }, pairsNow: { current: Record<string, number> },
  tiesNow: { current: Ties }, visitsNow: { current: Visit[] }) {
  const { langRef, talk } = chatCore
  const st = useRef({ packs: new Map<string, Pack>(), pairs: new Map<string, { day: number; k: number; next: number; last: number }>(), roomAt: -1e9, said: new Map<string, number>(), used: new Map<string, number[]>(),
    /** the owner's up there with them; and they've said their goodbyes */
    boss: false, bye: false,
    /** the scene going on, its lines, how many of them are said; and how the owner's talking to them has gone, said */
    scene: { pair: null as HomePair | null, lines: [] as HeartLine[], n: 0, closed: false } })
  useEffect(() => {
    const timers = new Set<number>()
    const later = (ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.delete(t); f() }, ms); timers.add(t) }
    const someone = (id: string): { w: Worker; r: Rota } | null => {
      for (const [shop, ws] of Object.entries(hiredNow.current)) if (ws[id]) { const w = CANDIDATES[shop]?.find((x) => x.id === id); return w ? { w, r: ws[id] } : null }
      return null
    }
    /** a word and its answer over the two of them, the next in the room after it */
    const exchange = (a: string, b: string, topic: string, said: string, answer: string, face: 'mad' | 'shy' | 'happy' | null) => {
      const one = sayOver(a, said, 0, 3200), replyAt = one.after + Math.max(1200, one.hold - 700), two = sayOver(b, answer, replyAt, 3200), now = performance.now()
      if (face) { moodFor(a, face, 4200, { size: SMALL }); later(replyAt, () => moodFor(b, face, 4200, { size: SMALL })) }
      st.current.roomAt = now + two.after + two.hold
      if (import.meta.env.DEV) { LOG.push({ a, b, topic, at: now, text: [said, answer] }); if (LOG.length > 60) LOG.splice(0, 30) }
      return replyAt
    }
    /** one of `n` lines, not one of those last said of this kind */
    const fresh = (kind: string, ok: readonly number[]) => {
      const was = st.current.used.get(kind) ?? [], free = ok.filter((i) => !was.includes(i)), from = free.length ? free : ok, i = from[Math.floor(Math.random() * from.length)]
      st.current.used.set(kind, [...was, i].slice(-Math.max(1, Math.floor(ok.length * 0.6))))
      return i
    }
    /** what stands between the two of them, or what the day held; whether there was anything */
    const inPrivate = (a: string, b: string, force: boolean): boolean => {
      const A = someone(a), B = someone(b), s = st.current, now = performance.now()
      if (!A || !B) return false
      const day = SHOP.day, c = getClock(), late = partOf(c.minute) === 'late', key = pairKey(a, b)
      let p = s.pairs.get(key)
      if (!p || p.day !== day) s.pairs.set(key, (p = { day, k: 0, next: 0, last: -1 }))
      if (!force && (p.k >= CHAT_MOST || now < p.next)) return false
      const busy = late && visitsNow.current.reduce((n, v) => n + (v.day === day ? 1 : 0), 0) >= BUSY_VISITS
      const rain = rainAt(weatherOf(businessDay(c.day, c.minute)), c.minute) >= RAINY
      // (item 1960: of the day at work only after it: the whole of it's still to come at noon)
      const worn = (r: Rota) => late && r.fatigue >= WORN_AT, praised = (r: Rota) => late && r.praised === day
      const topic = dormTopic(tiesNow.current[key], pairNow(pairsNow.current, a, b, natureOf(A.w), natureOf(B.w)), mayBe(a, b), day,
        { worn: worn(A.r) || worn(B.r), praised: praised(A.r) || praised(B.r), busy, rain }, p.k, key)
      // (who begins: the one worn out, or praised, of their own day; else either)
      const two = A.w.id < B.w.id ? [A, B] : [B, A]
      let first = two[opener(key, day, p.k)]
      if (topic === 'tired') first = worn(A.r) ? A : B
      else if (topic === 'praised') first = praised(A.r) ? A : B
      const second = first === A ? B : A, lang: Lang = langRef.current, pool = DORM_TALK[topic][lang]
      const only = DORM_LATE[topic as DormTopic] ?? [], ok = pool.map((_, i) => i).filter((i) => late || !only.includes(i))
      if (!ok.length) return false
      let n = ok[Math.floor(roll(key, day, 51 + p.k) * ok.length)]
      if (ok.length > 1 && n === p.last) n = ok[(ok.indexOf(n) + 1) % ok.length]
      const nameA = personName(first.w, lang), nameB = personName(second.w, lang)
      const [said, answer] = pool[n].map((x, q) => x.replaceAll('{n}', callName(q === 0 ? nameB : nameA, lang)))
      // (and their faces as they say it: shy between two sweet on each other or going out, cross at odds, glad as good friends)
      const replyAt = exchange(first.w.id, second.w.id, topic, said, answer,
        topic === 'spat' || topic === 'cold' ? 'mad' : topic === 'newlove' || topic === 'dating' || topic === 'crush' ? 'shy' : topic === 'close' || topic === 'praised' ? 'happy' : null)
      // (by name, as the rest of the staff's words in the log are: shopDay's sayStaff)
      const line = (who: string, text: string) => `${who}${lang === 'ja' ? '「' : lang === 'en' ? ': ' : '：'}${text}${lang === 'ja' ? '」' : ''}`
      talk('dorm', line(nameA, said))
      later(replyAt, () => talk('dorm', line(nameB, answer)))
      Object.assign(p, { k: p.k + 1, next: now + chatGap(key, day, p.k + 1) * 1000, last: n })
      return true
    }
    /** a line for the hour it is, and the game they're at */
    const fits = (l: HomeLine, game?: GameId) => (!l.at || l.at === partOf(getClock().minute)) && (!l.on || l.on === game)
    /** with the owner up there with them: `first` who's to speak first (null: either) */
    const withBoss = (topic: BossTopic, id: string, first: 'them' | 'owner' | null, game?: GameId): boolean => {
      const pool = HOME_BOSS[topic], ok = pool.map((_, i) => i).filter((i) => fits(pool[i], game) && (!first || pool[i].first === first))
      if (!ok.length) return false
      const l = pool[fresh(`boss-${topic}-${first}`, ok)], [a, b] = l.first === 'owner' ? [OWNER_AT_HOME, id] : [id, OWNER_AT_HOME]
      exchange(a, b, `boss-${topic}`, l[langRef.current][0], l[langRef.current][1], topic === 'won' || topic === 'both' ? 'happy' : null)
      return true
    }
    /** over what they're at; over their heads only */
    const over = (w: HomeSay): boolean => {
      if (w.topic === 'private') return false
      if (w.a === OWNER_AT_HOME || w.b === OWNER_AT_HOME) return withBoss(w.topic, w.a === OWNER_AT_HOME ? w.b : w.a, w.topic === 'won' ? (w.a === OWNER_AT_HOME ? 'owner' : 'them') : null, w.game)
      // (item 2029: a line that's a part-timer's, only with one of them in it, and said by them)
      const parts = [w.a, w.b].filter((id) => CREW_ROLES.get(id) === 'part')
      const pool = HOME_TALK[w.topic], ok = pool.map((_, i) => i).filter((i) => fits(pool[i], w.game) && (!pool[i].by || parts.length > 0))
      if (!ok.length) return false
      const lang = langRef.current, nameOf = AT_HOME.nameOf!
      // (at the housework it's the one not at it who speaks first; else either)
      const l = pool[fresh(w.topic, ok)], [said, answer] = l[lang], first = l.by ? parts[Math.floor(Math.random() * parts.length)] : null
      const [a, b] = first ? [first, first === w.a ? w.b : w.a] : w.topic === 'chore' || w.topic === 'won' || Math.random() < 0.5 ? [w.a, w.b] : [w.b, w.a]
      exchange(a, b, w.topic, said.replaceAll('{n}', nameOf(b)), answer.replaceAll('{n}', nameOf(a)), w.topic === 'won' || w.topic === 'both' ? 'happy' : null)
      return true
    }
    /** at one of heartScenes', its words: whether there's one going on (nothing else said in the room meanwhile) */
    const atScene = (now: number): boolean => {
      const s = st.current, speed = Math.max(0.1, GAME_SPEED.value), lang = langRef.current
      let on = false
      for (const p of AT_HOME.h.who.values()) {
        const pair = p.pair
        if (!pair?.on || p.side !== 0 || !isScene(pair.act)) continue
        on = true
        const act = pair.act, over = TIES_NOW.ties[pairKey(pair.ids[0], pair.ids[1])]?.over
        if (s.scene.pair !== pair) {
          const him = pair.ids.indexOf(OWNER_AT_HOME), all = scriptsFor({ act, way: pair.way, seed: pair.seed, over, part: partOf(getClock().minute), owner: him < 0 ? null : (him as 0 | 1 | 2) })
          const lines = all.length ? [...all[fresh(`scene-${act}-${pair.way ?? over ?? ''}`, all.map((_, i) => i))].lines] : []
          // (the room gone up to in the middle of it: what was said before that isn't said now)
          s.scene = { pair, lines, n: lines.filter((l) => l[0] < pair.t - 0.7).length, closed: false }
        }
        const c = s.scene
        if (act === 'mediate' && pair.end && !c.closed) { c.closed = true; c.lines.push(...closingOf(pair.end)) }
        for (; c.n < c.lines.length; c.n++) {
          const l = c.lines[c.n], after = ((l[0] - pair.t) * 1000) / speed
          if (after > AHEAD) break
          const side = sideOf(act, pair.way, pair.seed, l[1]), text = l[HEART_LANG[lang]].replaceAll('{n}', AT_HOME.nameOf!(pair.ids[heardBy(act, side)]))
          sayOver(pair.ids[side], text, Math.max(0, after), 2000)
          if (import.meta.env.DEV) { LOG.push({ a: pair.ids[side], b: pair.ids[heardBy(act, side)], topic: act, at: now, text: [text, ''] }); if (LOG.length > 60) LOG.splice(0, 30) }
        }
        s.roomAt = Math.max(s.roomAt, now + 900)
      }
      return on
    }
    /** (items 1951, 1960) those at their phones: what they say into it on a call, line by line as it goes; else a word to themselves, low, as something on it makes them laugh */
    const atPhones = (now: number) => {
      const n = HEART_LANG[langRef.current] - 2, packs = st.current.packs, dealt = (key: string, list: readonly Say3[]) => { let p = packs.get(key); if (!p) packs.set(key, (p = newPack())); return list[deal(p, list.length, Math.random)] }
      for (const [id, x] of AT_HOME.phones) {
        const e = CREW_PHONE.get(id)
        if (!e) continue
        const s = e.call ? callAt(e.seed, e.at, e.len, e.call, SPAN) : phoneAt(e.seed, e.at, e.len, e.habit, SPAN)
        if (s.n === x.beat) continue
        x.beat = s.n
        let l: Say3 | null = null
        if (x.call) l = s.beat === 'hello' ? x.call.hello : s.beat === 'bye' ? x.call.bye : s.beat === 'talk' ? x.call.says[x.line++] ?? dealt('more', CALL_MORE) : null
        else if (s.beat === 'laugh' && (s.app === 'short' || s.app === 'chat' || s.app === 'feed' || s.app === 'game' || s.app === 'news') && now > st.current.roomAt && Math.random() < MUTTERS) {
          l = dealt(`mutter-${s.app}`, PHONE_MUTTER[s.app])
          if (AT_WORK.test(l[0])) l = null
        }
        if (!l) continue
        const w = crewWord(now + Math.random(), id, l[n], 1700, now)
        STAFF_TALK.push({ ...w, soft: true })
        // (nobody else begins over it)
        st.current.roomAt = Math.max(st.current.roomAt, w.out - ROOM_GAP + 900)
      }
    }
    const tick = (force = false) => {
      const now = performance.now(), s = st.current
      if (now - AT_HOME.seen > LOOKED) phonesDown(); else atPhones(now)
      if (now - AT_HOME.seen > LOOKED && !force) return
      // (the owner come up to them, or off down again: a word as he does, before anything else's said)
      const boss = AT_HOME.h.who.has(OWNER_AT_HOME), near = [...DORM_SAT.keys()].find((id) => id !== OWNER_AT_HOME)
      if (!boss) s.boss = s.bye = false
      else if (near && now > s.roomAt + 300) {
        // (item 2015: up only for the washing: he's not there to see them)
        if (HOME_VISIT.errand) s.boss = s.bye = true
        if (!s.boss) { s.boss = true; if (HOME_VISIT.t < 30) { withBoss('comes', near, null); return } }
        if (HOME_VISIT.leave && !s.bye) { s.bye = true; withBoss('goes', near, null); return }
      }
      if (GAME_SPEED.value > 0 && atScene(now)) return
      if (!force && now < s.roomAt + ROOM_GAP) return
      for (const w of homeWords(AT_HOME.h)) {
        const key = `${w.topic}|${pairKey(w.a, w.b)}`
        if (!force && (w.t < FIRST_S || now - (s.said.get(key) ?? -1e9) < SAY_GAP[w.topic] * 1000)) continue
        if (w.topic === 'private' ? !inPrivate(w.a, w.b, force) : !over(w)) continue
        s.said.set(key, now)
        return
      }
      if (!force) return
      // (asked for at once, in development: any two of them awake)
      const up = [...DORM_SAT.keys()]
      if (up.length > 1) inPrivate(up[0], up[1], true)
    }
    AT_HOME.nameOf = (id) => { const lang = langRef.current, w = someone(id)?.w; return id === OWNER_AT_HOME ? (lang === 'ja' ? '店長' : lang === 'en' ? 'Boss' : '老闆') : w ? callName(personName(w, lang), lang) : '' }
    AT_HOME.ended = (id, won) => { const l = HOME_ALONE[won ? 'won' : 'lost'][langRef.current]; if (performance.now() > st.current.roomAt) sayOver(id, l[Math.floor(Math.random() * l.length)], 500, 1800) }
    AT_HOME.laughed = (id) => { const l = HOME_LAUGH[langRef.current]; if (Math.random() < 0.55 && performance.now() > st.current.roomAt) sayOver(id, l[Math.floor(Math.random() * l.length)], 0, 1200) }
    // (item 2015: said whoever's speaking: it won't wait)
    AT_HOME.rained = (id) => { const l = HOME_RAIN[langRef.current]; sayOver(id, l[Math.floor(Math.random() * l.length)], 150, 1700) }
    // (item 2031: over one of the room's things, as they've just seen to it)
    AT_HOME.said = (id, w) => { const l = ROOM_WORDS[w][langRef.current]; if (performance.now() > st.current.roomAt) sayOver(id, l[Math.floor(Math.random() * l.length)], 200, 1900) }
    const t = window.setInterval(() => tick(), 500)
    if (import.meta.env.DEV) Object.assign(window, { __dormTalk: () => LOG, __dormTalkNow: () => tick(true) })
    return () => { window.clearInterval(t); AT_HOME.laughed = AT_HOME.ended = AT_HOME.nameOf = AT_HOME.rained = AT_HOME.said = null; for (const x of timers) window.clearTimeout(x); timers.clear() }
  }, [hiredNow, pairsNow, tiesNow, visitsNow, langRef, talk])
}
