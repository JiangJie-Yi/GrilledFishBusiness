/**
 * (item 1800, the owner's 「當一樓電視打開時會有機率使客人看及店員閒下來時也會看，並增加客人耐心。」) The customers and the TV over the way in, each
 * round of their clock (Roasting's runGuests): who of those sat at the bar or waiting on the bench look up at it (game/world/tvWatch: what's on,
 * who they are, whether it's to be seen from where they sit), a few seconds at a time, their head and then their body round on the seat to it
 * (GAZE's `turn`: scene/people/FolkFigure); and how much of their wait goes by unnoticed meanwhile (tvEased), taken off it by Roasting: their
 * patience, and how long they'll sit on the bench, go half as fast while they watch. What their visit's scored on stays the wait as it was, as
 * with the music.
 *
 * Only those at nothing else: on their seat, nothing before them to eat, their order said, not talking (nor the one they came with), awake, looking
 * at nobody (a server setting their food down), not past caring with the wait; anything of that come up, they're let go of it at once. A run on
 * the screen (staff/tvIdle keeps the score): those watching cheer or groan, some of the others look up at it, one or two say so; between, a word of
 * what's on now and then. The TV switched off, they look away by the next round.
 * (item 1857, his 「一個人在看電視時，會根據電視內容做回覆」, one of them up at the weather with only 「…」 over him: that's the mark of waiting for their
 * food, up till they've something to say; and of the TV each said one thing a visit at the most, none in the room within 26 s of the last. The
 * mark's down while they watch (useTvWatching), what they say soon after they look up, of what's on that moment in their own way of talking
 * (tvWatch's tvTopic, data/tvLines), again once it's on to something else: the next headline, the next programme, the lead changed)
 */
import { useSyncExternalStore } from 'react'
import { drinksAlcohol, kindOf } from '@/data/guests'
import type { Lang } from '@/data/i18n'
import type { MotionId } from '@/data/motions'
import { TV_VOICE } from '@/data/tvLines'
import { nextWaitShare } from '@/game/guests/guestFace'
import { askMotion } from '@/game/guests/motion'
import { HANDS_BUSY } from '@/game/guests/pastime'
import { keep } from '@/game/system/hotKeep'
import { FOLK_STANCE } from '@/game/world/doorGround'
import { tvOn } from '@/shops/grill/dining/doorTvSet'
import { DOOR_TV, GAZE, type Gaze } from '@/game/world/shopState'
import { GUEST_SAYING } from '@/game/world/speechPace'
import {
  cameOf, easedBy, feltWait, lookNow, newView, newWatch, PAST_CARING, RUN_LOOK, tvChance, tvSay, tvTopic, tvView, TV_SCORE, TV_WATCH, watchStep, type TvTopic, type TvView, type Watch,
} from '@/game/world/tvWatch'
import { BENCH, BENCH_WAIT, FED, FUMING, SAY_SEATED, SEATS_SAT, SIDE_EATING } from '@/shops/grill/bar'
import { benchFree } from '@/shops/grill/guestbar/benchLife'
import { getClock } from '@/ui/kit/clockStore'
import type { Guest } from './guests'

/** how far their body goes round on the stool to it, past the neck (radians; on the bench, shoulder to shoulder, the head alone); how long a
 * look's kept up past the last round (ms, real: the game stood still, it goes by itself), and how much later than each other they begin (ms, up
 * to) */
const TURN = 0.75, HOLD_MS = 3000, STAGGER_MS = 420
/** a word about what's on: none in the room within this long of the last (the shop's s), how likely each round from one who's watching: the first of
 * theirs, and another once it's on to something else */
const WORD_GAP = 13, FIRST_ODDS = 0.4, WORD_ODDS = 0.12
/** a line of theirs about it: not taken for a talk with anyone (they go on watching) for so long after it (ms: said a character at a time) */
const SAYING_MS = 6000
/** a wait on the bench, for their first dish, or since their last (when it came) */
const ON_BENCH = -2, FIRST = -1

/** one of them: their looks, what they see of it, the look itself (kept, set again each round), which wait they're at and how much of it's gone by
 * unnoticed, the last of the game they've seen, till when they're saying something about it (ms), what they last had a word of (its topic; '' nothing yet) */
type Watcher = { w: Watch; view: TvView; gaze: Gaze; wait: number; eased: number; seq: number; saying: number; said: string; round: number }
const S = keep(import.meta.hot, 'TV_ROUND_1857', { who: new Map<number, Watcher>(), n: 0, word: 0, turned: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tvRound: S })

const letGo = (id: number, x: Watcher) => { if (x.w.on) S.turned = true; x.w.on = false; if (GAZE.get(id) === x.gaze) GAZE.delete(id) }
/** (item 1857) told as any of them looks up at it or away: whether `id` has their eyes on it, for their label (the dots of waiting down meanwhile) */
const HEARS = new Set<() => void>()
const hears = (f: () => void) => { HEARS.add(f); return () => { HEARS.delete(f) } }
export const useTvWatching = (id: number) => useSyncExternalStore(hears, () => S.who.get(id)?.w.on ?? false)
/** saying something, but of what's on the TV */
const talking = (id: number | undefined, ms: number) => id !== undefined && (GUEST_SAYING.get(id)?.until ?? 0) > ms && (S.who.get(id)?.saying ?? 0) < ms

/** what of the wait they're at `id`'s not felt, their eyes on the TV (the shop's s) */
export const tvEased = (id: number) => S.who.get(id)?.eased ?? 0
/** how many of them have their eyes on it just now (the set's own tag says so: dining/doorTv) */
export const tvWatching = () => { const ms = performance.now(); let n = 0; for (const x of S.who.values()) if (x.w.on && ms < x.gaze.until) n++; return n }

/** a round: `now` the shop's clock, `dt` since the last (s); `seated` those sat at the bar waiting or eating; `say` puts a line over one of them */
export function tvRound(now: number, dt: number, seated: readonly Guest[], lang: Lang, say: (id: number, text: string) => void) {
  S.n++
  const on = DOOR_TV.on && TV_WATCH.on
  // (nobody's ever looked at it since the page was opened, and it's off: nothing to do)
  if (!on && !S.who.size) return
  R.now = now; R.dt = dt; R.ms = performance.now(); R.on = on; R.minute = getClock().minute; R.cheers = 0; R.lang = lang; R.say = say; S.turned = false
  const ck = getClock()
  R.topic = tvTopic(ck.day, ck.minute, tvOn(ck.minute))
  for (let i = 0; i < seated.length; i++) {
    const g = seated[i]
    if (g.seat < 0) continue
    const eased = tvEased(g.id)
    const share = g.lastAte === undefined ? FUMING.get(g.id) ?? 0 : nextWaitShare(g.lastAte, now - eased)
    const free = SEATS_SAT.has(g.seat) && !SAY_SEATED.away(g.id) && !SAY_SEATED.lines.has(g.id) && !FED.has(g.id) && !SIDE_EATING.has(g.id)
    one(g.id, g.lastAte ?? FIRST, now - (g.lastAte ?? g.since), free && share < PAST_CARING, g.partner)
  }
  for (let i = 0; i < BENCH.ids.length; i++) {
    const id = BENCH.ids[i], waited = now - (BENCH.since.get(id) ?? now)
    one(id, ON_BENCH, waited, benchFree(id) && feltWait(waited, tvEased(id)) < BENCH_WAIT * PAST_CARING, undefined)
  }
  // (those gone, up from their seat, or off the bench)
  for (const [id, x] of S.who) if (x.round !== S.n) { letGo(id, x); S.who.delete(id) }
  if (S.turned) for (const f of HEARS) f()
}
/** this round, for each of them */
const R = { now: 0, dt: 0, ms: 0, minute: 0, on: false, cheers: 0, lang: 'zh' as Lang, topic: { keys: [], by: {} } as TvTopic, say: (() => {}) as (id: number, text: string) => void }

/** one of them this round: at the wait `wait` (`waited` long so far), `free` to look, `mate` the one they came with */
function one(id: number, wait: number, waited: number, free: boolean, mate: number | undefined) {
  let x = S.who.get(id)
  if (!x) {
    if (!R.on) return
    x = { w: newWatch(R.now, Math.random()), view: newView(), gaze: { x: 0, z: 0, y: 0, turn: TURN, from: 0, until: 0 }, wait, eased: 0, seq: TV_SCORE.seq, saying: 0, said: '', round: 0 }
    S.who.set(id, x)
  }
  x.round = S.n
  // (another wait begun, none of it gone by yet; the owner's word taken some of it back (game/guests/calm), no more eased than there is of it)
  if (x.wait !== wait) { x.wait = wait; x.eased = 0 }
  const was = x.w.on
  x.eased = Math.min(waited, x.eased + easedBy(R.dt, was))
  const at = FOLK_STANCE.get(id), g = GAZE.get(id), elsewhere = !!g && g !== x.gaze && R.ms < g.until
  let can = R.on && free && !!at && !elsewhere && !talking(id, R.ms) && !talking(mate, R.ms)
  if (can && !was) tvView(at!.x, at!.y, at!.z, at!.facing, DOOR_TV, x.view)
  can &&= x.view.can
  // (something come of the game: those who could see it look up, some of them, if they weren't at it)
  const news = R.on && x.seq !== TV_SCORE.seq
  if (news && can && !was && Math.random() < RUN_LOOK.share) lookNow(x.w, R.now, RUN_LOOK.s)
  const mateOn = mate !== undefined && !!S.who.get(mate)?.w.on
  const chance = tvChance(tvOn(R.minute), kindOf(id).kind, id, (HANDS_BUSY.get(id) ?? 0) > 0, mateOn)
  if (watchStep(x.w, R.now, can, chance, Math.random)) {
    if (!was) S.turned = true
    // (each a little after the round, not all of them at once)
    if (g !== x.gaze) { x.gaze.from = R.ms + STAGGER_MS * Math.random(); GAZE.set(id, x.gaze) }
    x.gaze.x = DOOR_TV.x; x.gaze.z = DOOR_TV.z; x.gaze.y = DOOR_TV.y; x.gaze.turn = wait === ON_BENCH ? 0 : TURN
    x.gaze.until = R.ms + HOLD_MS
    if (news) react(id, x, was)
    else if (was && x.said !== R.topic.keys[0] && R.now >= S.word && Math.random() < (x.said ? WORD_ODDS : FIRST_ODDS)) word(id, x)
  } else if (was || g === x.gaze) letGo(id, x)
  x.seq = TV_SCORE.seq
}
const lineOf = (of: TvTopic, id: number, lang: Lang) => { const c = getClock(); return tvSay(of, TV_VOICE[kindOf(id).kind], lang, c.day, c.minute, !drinksAlcohol(id)) }
/** a word of what's on the screen, once each while it's on it (nothing, if all there is to say of it's been said just now) */
function word(id: number, x: Watcher) {
  x.said = R.topic.keys[0]
  const line = lineOf(R.topic, id, R.lang)
  if (!line) return
  x.saying = R.ms + SAYING_MS
  S.word = R.now + WORD_GAP
  R.say(id, line)
}
/** something come of the game as they watched (or as they looked up at it, `was` false: a beat later): up with it or down with it, most of them, and
 * the first one or two say so */
function react(id: number, x: Watcher, was: boolean) {
  const good = TV_SCORE.what === 'run' || TV_SCORE.what === 'won'
  // (both hands up at the bar, most of them; on the bench, shoulder to shoulder, the one fist before them)
  const clip: MotionId = !good ? 'groan' : x.wait === ON_BENCH || Math.random() < 0.3 ? 'pump' : 'hooray'
  const late = (was ? 120 : 700) + 520 * Math.random()
  if (Math.random() < 0.8) askMotion(id, clip, R.ms + late, 1600)
  if (R.cheers >= 2 || Math.random() > 0.6) return
  const { say, lang } = R, of = cameOf(TV_SCORE.what), line = lineOf(of, id, lang)
  if (!line) return
  R.cheers++
  S.word = R.now + WORD_GAP / 2
  x.saying = R.ms + SAYING_MS
  // (the first as it comes in, the second a beat after, if they're still at it)
  if (R.cheers === 1) say(id, line)
  else window.setTimeout(() => { if (x.w.on) say(id, line) }, 1100)
}
