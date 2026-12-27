/**
 * (item 1800, the owner's 「當一樓電視打開時會有機率使客人看及店員閒下來時也會看」) The staff with nothing to do, up at the TV over the way in. Those
 * stood by a while with no work of theirs (STAFF_IDLE, from STAFF_TV.after on), free at their post and the screen to be seen from it, look up
 * at it now and then (game/world/tvWatch): round to it from where they stand, leant back a little (scene/people/StaffFigure, by STAFF_GAZE), a
 * few seconds, and back to the room. It's only a look: no work of theirs reads it, nothing waits on it; the moment they've something to do
 * (idle no longer, not stood still, a hand at anything) it's let go of, and StaffFigure drops it the frame they step off. Anyone else's look of
 * theirs (the customer come in, a word with a colleague) goes before it.
 *
 * A run for the home town's club on the screen as they watch and they're pleased, one for the others and they aren't (the score: TV_SCORE, stepped
 * here, the customers go by it too), one of them with a word about it now and then. The TV's frame calls this (dining/doorTv); the looks are gone
 * over every EVERY s of the game's, nothing made between.
 * (item 1857, the owner's 「當客人、店員又或者是老闆一個人在看電視時，會根據電視內容做回覆。」) What they say is of what's on that moment (tvWatch's tvTopic) in
 * their own way of talking; and the owner too, at nothing that wants his eyes a while with the shop open (OWNER_AT.freeAt), turns round to it from
 * his place, as he does to one of his staff (OWNER_CHAT, 'tv': closedTalk's ownerLook), a few seconds, has a word of it, and back to his fire.
 * (item 1959) One who's turned to it for something to do looks (idleActs' IDLE_NOW, 'tv'); at their phone, or a word with someone, they don't.
 */
import type { Lang } from '@/data/i18n'
import type { TvVoice } from '@/data/tvLines'
import { DOZE_SEEN, NUDGES } from '@/game/staff/dozeNudge'
import { IDLE_NOW } from '@/game/staff/idleActs'
import { SMALL } from '@/game/staff/moodCues'
import { keep } from '@/game/system/hotKeep'
import { tvOn } from '@/shops/grill/dining/doorTvSet'
import { CREW_ROLES, DOOR_TV, moodFor, OWNER_AT, OWNER_CHAT, SHOP, STAFF_GAZE, STAFF_IDLE, STAFF_TALK, type StaffGaze } from '@/game/world/shopState'
import { cameOf, newView, newWatch, OUT_OF_SIGHT, lookNow, scoreStep, STAFF_PULL, STAFF_TV, staffTurn, tvSay, tvTopic, TV_SCORE, TV_WATCH, tvView, watchStep, type TvTopic, type TvView, type Watch } from '@/game/world/tvWatch'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { sayOver } from './crewTalk'

/** how often it's gone over (s, the game's) */
const EVERY = 0.4
/** how long a look's kept up past the last time it was gone over (ms, real: the game stood still, it goes by itself); past how far they turn to it
 * (STAFF_TV.turn), what the eyes do (radians) */
const HOLD_MS = 2500, EYES = 0.25
/** a word about it: none of them within this long of the last (s, the game's), and how likely, each time it's gone over, from one who's watching and
 * hasn't had a word of what's on now */
const WORD_GAP = 20, WORD_ODDS = 0.12
/** the owner's: how high over where he stands his eyes are (the world's), how far round he'll turn to it (all the way: his back's to the room) */
const HIS_EYES = 1.9, HIS_TURN = Math.PI

type Idler = { w: Watch; view: TvView; gaze: StaffGaze; seq: number; said: string }
const S = keep(import.meta.hot, 'TV_IDLE_1857', { who: new Map<string, Idler>(), next: 0, word: 0, watching: 0,
  /** the owner's look at it: since when he's been free (s; -1, he isn't), whether it's on, the last of the game he's seen, what he last had a word of */
  him: { free: -1, w: { on: false, till: 0 } as Watch, view: newView(), seq: 0, said: '' } })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tvIdle: S })

const letGo = (id: string, x: Idler) => { x.w.on = false; if (STAFF_GAZE.get(id) === x.gaze) STAFF_GAZE.delete(id) }
/** whether one of them's saying something just now */
const speaking = (id: string, ms: number) => { for (let i = 0; i < STAFF_TALK.length; i++) { const w = STAFF_TALK[i]; if (w.id === id && ms >= w.at && ms < w.out) return true } return false }

/** the TV's frame, `t` the game's clock (s): the staff's looks up at it gone over when it's time (at once as it's switched off: back to the room) */
export function tvIdle(t: number, lang: Lang) {
  const on = DOOR_TV.on && TV_WATCH.on
  if (on && t < S.next && S.next - t <= EVERY) return
  S.next = t + EVERY
  if (!on) {
    for (const [id, x] of S.who) letGo(id, x)
    heLooks(false, 0)
    return
  }
  const ms = performance.now(), c = getClock(), show = tvOn(c.minute), day = businessDay(c.day, c.minute), topic = tvTopic(c.day, c.minute, show)
  scoreStep(TV_SCORE, day, c.minute, show)
  let watching = 0
  for (const [id, s] of DOZE_SEEN) {
    let x = S.who.get(id)
    const g = STAFF_GAZE.get(id), theirs = !!g && g !== x?.gaze && ms < g.until
    const now = IDLE_NOW.get(id), free = ms - s.seen < 500 && s.free && s.awake && (now === 'tv' || (STAFF_IDLE.get(id) ?? 0) >= STAFF_TV.after) && !theirs && !NUDGES.has(id) && !speaking(id, ms) && now !== 'phone' && now !== 'talk'
    if (!x) {
      const role = CREW_ROLES.get(id)
      if (!free || (role && OUT_OF_SIGHT.has(role))) continue
      x = { w: newWatch(t, Math.random()), view: newView(), gaze: { x: 0, z: 0, from: 0, until: 0, y: 0, turn: STAFF_TV.turn }, seq: TV_SCORE.seq, said: '' }
      S.who.set(id, x)
    }
    // (their eyes, eight tenths of the way up them)
    if (free && !x.w.on) {
      tvView(s.x, s.y + s.tall * 0.8, s.z, s.facing, DOOR_TV, x.view, (x.gaze.turn = staffTurn(s.standing, true)) + EYES)
      // (item 1959: turned to it for something to do, it's now they look)
      if (now === 'tv' && x.view.can) lookNow(x.w, t, STAFF_TV.look[0])
    }
    const was = x.w.on, at = watchStep(x.w, t, free && x.view.can, now === 'tv' ? 1 : STAFF_PULL[show], Math.random, STAFF_TV)
    if (at) {
      watching++
      if (!was) x.gaze.from = ms
      x.gaze.x = DOOR_TV.x; x.gaze.z = DOOR_TV.z; x.gaze.y = DOOR_TV.y
      x.gaze.until = ms + HOLD_MS
      if (g !== x.gaze) STAFF_GAZE.set(id, x.gaze)
      // (something come of the game while they watched)
      if (x.seq !== TV_SCORE.seq) {
        const good = TV_SCORE.what === 'run' || TV_SCORE.what === 'won'
        moodFor(id, good ? 'happy' : 'surprised', good ? 2400 : 1500, { size: SMALL })
        if (t >= S.word && say(id, cameOf(TV_SCORE.what), lang)) S.word = t + WORD_GAP / 2
      } else if (was && x.said !== topic.keys[0] && t >= S.word && Math.random() < WORD_ODDS) {
        x.said = topic.keys[0]
        if (say(id, topic, lang)) S.word = t + WORD_GAP
      }
    } else if (was) letGo(id, x)
    x.seq = TV_SCORE.seq
  }
  // (those gone home, or up the stair)
  for (const [id, x] of S.who) if (!DOZE_SEEN.has(id)) { letGo(id, x); S.who.delete(id) }
  // (the owner: free a while, the shop open, nobody's having a word with him)
  const H = S.him, talked = OWNER_CHAT.who !== 'tv' && ms < OWNER_CHAT.until
  const can = SHOP.open && !SHOP.leaving && ms - OWNER_AT.hereAt < 600 && ms - OWNER_AT.freeAt < 600 && !talked && !(speaking('owner', ms) && !H.w.on)
  H.free = can ? (H.free < 0 || H.free > t ? t : H.free) : -1
  if (can && !H.w.on) tvView(OWNER_AT.x, OWNER_AT.y + HIS_EYES, OWNER_AT.z, 0, DOOR_TV, H.view, HIS_TURN)
  const looked = H.w.on, looks = watchStep(H.w, t, can && t - H.free >= STAFF_TV.after && H.view.can, STAFF_PULL[show], Math.random, STAFF_TV)
  if (looks || looked) heLooks(looks, ms)
  if (looks) {
    watching++
    const came = H.seq !== TV_SCORE.seq
    if (t >= S.word && (came || (looked && H.said !== topic.keys[0] && Math.random() < WORD_ODDS))) {
      if (!came) H.said = topic.keys[0]
      if (say('owner', came ? cameOf(TV_SCORE.what) : topic, lang)) S.word = t + WORD_GAP
    }
  }
  H.seq = TV_SCORE.seq
  S.watching = watching
}
/** he's turned to it (kept up a moment past the last time it was gone over), or back */
function heLooks(on: boolean, ms: number) {
  if (on) {
    if (OWNER_CHAT.who !== 'tv' || ms > OWNER_CHAT.until) OWNER_CHAT.from = ms
    OWNER_CHAT.who = 'tv'
    OWNER_CHAT.until = ms + HOLD_MS
  } else if (OWNER_CHAT.who === 'tv') { OWNER_CHAT.who = ''; OWNER_CHAT.until = 0 }
}
function say(id: string, of: TvTopic, lang: Lang): boolean {
  const c = getClock(), voice: TvVoice = id === 'owner' ? 'boss' : 'staff', line = tvSay(of, voice, lang, c.day, c.minute)
  if (!line) return false
  sayOver(id, line, 0, 1800)
  return true
}
