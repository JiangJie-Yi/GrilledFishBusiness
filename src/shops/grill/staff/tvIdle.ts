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
 */
import type { Lang } from '@/data/i18n'
import { TV_STAFF, type TvTalk } from '@/data/tvLines'
import { sayFresh } from '@/game/guests/talkPick'
import { DOZE_SEEN, NUDGES } from '@/game/staff/dozeNudge'
import { SMALL } from '@/game/staff/moodCues'
import { keep } from '@/game/system/hotKeep'
import { forecastFor, forecastOf, tvShowAt } from '@/game/world/doorTv'
import { CREW_ROLES, DOOR_TV, moodFor, STAFF_GAZE, STAFF_IDLE, STAFF_TALK, type StaffGaze } from '@/game/world/shopState'
import { newView, newWatch, OUT_OF_SIGHT, scoreStep, STAFF_PULL, STAFF_TV, talkOf, TV_SCORE, TV_WATCH, tvView, watchStep, type TvView, type Watch } from '@/game/world/tvWatch'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { sayOver } from './crewTalk'

/** how often it's gone over (s, the game's) */
const EVERY = 0.4
/** how long a look's kept up past the last time it was gone over (ms, real: the game stood still, it goes by itself); past how far they turn to it
 * (STAFF_TV.turn), what the eyes do (radians) */
const HOLD_MS = 2500, EYES = 0.25
/** a word about it: none of them within this long of the last (s, the game's), and how likely, each time it's gone over, from one who's watching */
const WORD_GAP = 38, WORD_ODDS = 0.03

type Idler = { w: Watch; view: TvView; gaze: StaffGaze; seq: number }
const S = keep(import.meta.hot, 'TV_IDLE', { who: new Map<string, Idler>(), next: 0, word: 0, watching: 0 })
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
    return
  }
  const ms = performance.now(), c = getClock(), show = tvShowAt(c.minute), day = businessDay(c.day, c.minute)
  scoreStep(TV_SCORE, day, c.minute)
  let watching = 0
  for (const [id, s] of DOZE_SEEN) {
    let x = S.who.get(id)
    const g = STAFF_GAZE.get(id), theirs = !!g && g !== x?.gaze && ms < g.until
    const free = ms - s.seen < 500 && s.free && s.awake && (STAFF_IDLE.get(id) ?? 0) >= STAFF_TV.after && !theirs && !NUDGES.has(id) && !speaking(id, ms)
    if (!x) {
      const role = CREW_ROLES.get(id)
      if (!free || (role && OUT_OF_SIGHT.has(role))) continue
      x = { w: newWatch(t, Math.random()), view: newView(), gaze: { x: 0, z: 0, from: 0, until: 0, y: 0, turn: STAFF_TV.turn }, seq: TV_SCORE.seq }
      S.who.set(id, x)
    }
    // (their eyes, eight tenths of the way up them)
    if (free && !x.w.on) tvView(s.x, s.y + s.tall * 0.8, s.z, s.facing, DOOR_TV, x.view, STAFF_TV.turn + EYES)
    const was = x.w.on, at = watchStep(x.w, t, free && x.view.can, STAFF_PULL[show], Math.random, STAFF_TV)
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
        if (t >= S.word && say(id, good ? 'run' : 'rival', lang)) S.word = t + WORD_GAP / 2
      } else if (was && t >= S.word && Math.random() < WORD_ODDS && say(id, talkOf(show, forecastOf(forecastFor(c.day, c.minute).day).sky), lang)) S.word = t + WORD_GAP
    } else if (was) letGo(id, x)
    x.seq = TV_SCORE.seq
  }
  // (those gone home, or up the stair)
  for (const [id, x] of S.who) if (!DOZE_SEEN.has(id)) { letGo(id, x); S.who.delete(id) }
  S.watching = watching
}
function say(id: string, of: TvTalk, lang: Lang): boolean {
  const pool = TV_STAFF[of]
  if (!pool) return false
  const c = getClock()
  sayOver(id, sayFresh(pool[lang], c.day, c.minute), 0, 1800)
  return true
}
