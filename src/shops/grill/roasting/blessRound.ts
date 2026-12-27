/**
 * (Item 2027, the owner's 「店內氣氛也會變得比較好(這也較有感)」) The customers and Ebisu's blessing, each round of their clock (Roasting's runGuests; its numbers game/play/blessing's). As the golden
 * light springs out at the shrine two or three of those sat look up at it one after another, those who've the least to turn first: one with a word of it, one with their hands together, one nodding;
 * and one or two of the staff are glad of it. Then, till it goes, someone sat laughs or nods every few seconds, with a word now and then of how good it is to be here (their talk with the one they
 * came with, twice as often: guestbar/pairChat; their drinks lifted to each other again: GuestBar3D). And how long it's been on by the shop's clock, for what of each one's wait isn't felt
 * (blessEased): the time their eyes are on the TV (tvRound's tvEased) counted with it.
 */
import type * as THREE from 'three'
import { Vector3 } from 'three'
import { BLESS_GLAD_SAID, BLESS_SEEN, type BlessPool } from '@/data/blessLines'
import type { Lang } from '@/data/i18n'
import { askMotion } from '@/game/guests/motion'
import { BLESSED_AT, BLESS_GLAD, BLESS_LOOKS, BLESS_LOOK_GAP, blessEased, blessTick, blessedFor } from '@/game/play/blessing'
import { keep } from '@/game/system/hotKeep'
import { FOLK_STANCE } from '@/game/world/doorGround'
import { BLESS, CREW_SPOTS, GAZE, moodFor } from '@/game/world/shopState'
import { GUEST_SAYING } from '@/game/world/speechPace'
import { FUMING, SAY_SEATED, SEATS_SAT } from '@/shops/grill/bar'
import { sayNow } from '@/shops/grill/staff/talkNow'
import type { Guest } from './guests'
import { tvEased } from './tvRound'

/** how high over the altar's table they look (the mirror before the shrine's doors, where the light springs from), how long, how far round on the seat past their neck (as at the TV), and past
 * what of their patience they've no eyes for it */
const LOOK_UP = 0.22, LOOK_MS = 4200, TURN = 0.75, PAST_CARING = 0.66
/** none of them says how good it is within this long of the last to (ms), and how likely one glad of it has a word for it */
const WORD_MS = 14000, WORD_ODDS = 0.5
const S = keep(import.meta.hot, 'BLESS_ROUND_2027', { at: -1e9, glad: 0, word: 0 })
const AT = new Vector3()
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** what of a wait since `since` (the shop's clock) `id` doesn't feel: the TV over the way in, the blessing on the shop */
export const easedOf = (id: number, since: number, now: number) => tvEased(id) + blessEased(BLESS.spans, since, now)
/** the blessing's own part of it alone (a takeaway's, waiting stood up by the till) */
export const blessEasedOf = (since: number, now: number) => blessEased(BLESS.spans, since, now)
/** whether one in since `since` has been in under it, so their visit's a blessed one */
export const wasBlessed = (since: number, now: number) => blessedFor(BLESS.spans, since, now) >= BLESSED_AT

const free = (g: Guest, ms: number) => g.seat >= 0 && SEATS_SAT.has(g.seat) && !SAY_SEATED.away(g.id) && (FUMING.get(g.id) ?? 0) < PAST_CARING && !((GUEST_SAYING.get(g.id)?.until ?? 0) > ms)
const wordOf = (pool: BlessPool, g: Guest, lang: Lang) => sayNow((g.partner !== undefined ? pool.mate : pool.own)[lang])

/** a round: `now` the shop's clock; `seated` those sat at the bar waiting or eating; `say` puts a line over one of them */
export function blessRound(now: number, seated: readonly Guest[], lang: Lang, room: THREE.Object3D, say: (id: number, text: string) => void) {
  blessTick(BLESS.spans, now, BLESS.on, BLESS.was)
  BLESS.was = BLESS.on
  if (!BLESS.on) return
  const ms = performance.now()
  if (S.at !== BLESS.at) {
    S.at = BLESS.at
    S.glad = ms + LOOK_MS + BLESS_GLAD[0]
    S.word = ms + WORD_MS
    look(seated, lang, room, say, ms)
    return
  }
  if (ms < S.glad) return
  S.glad = ms + BLESS_GLAD[0] + Math.random() * (BLESS_GLAD[1] - BLESS_GLAD[0])
  const who = seated.filter((g) => free(g, ms))
  if (!who.length) return
  const g = who[Math.floor(Math.random() * who.length)]
  // (a laugh's for two: by themselves, a nod to it)
  const mate = g.partner !== undefined && who.some((x) => x.id === g.partner) ? g.partner : undefined
  askMotion(g.id, mate !== undefined ? 'laugh' : 'nod', ms, 2500)
  if (mate !== undefined) askMotion(mate, Math.random() < 0.5 ? 'laugh' : 'nod', ms + 500, 2500)
  if (ms >= S.word && Math.random() < WORD_ODDS) { S.word = ms + WORD_MS; say(g.id, wordOf(BLESS_GLAD_SAID, g, lang)) }
}

/** the light just come: who looks up at it */
function look(seated: readonly Guest[], lang: Lang, room: THREE.Object3D, say: (id: number, text: string) => void, ms: number) {
  const altar = room.getObjectByName('look-altar')
  if (altar) {
    altar.getWorldPosition(AT)
    const turnOf = (g: Guest) => { const f = FOLK_STANCE.get(g.id); return f ? Math.abs(wrap(Math.atan2(AT.x - f.x, AT.z - f.z) - f.facing)) : Infinity }
    const who = seated.filter((g) => free(g, ms) && turnOf(g) < Infinity).sort((a, b) => turnOf(a) - turnOf(b)).slice(0, BLESS_LOOKS)
    who.forEach((g, k) => {
      const from = ms + k * BLESS_LOOK_GAP
      GAZE.set(g.id, { x: AT.x, y: AT.y + LOOK_UP, z: AT.z, from, until: from + LOOK_MS, ...(g.state === 'eating' ? {} : { turn: TURN }) })
      if (k === 0) say(g.id, wordOf(BLESS_SEEN, g, lang))
      else askMotion(g.id, k === 1 && g.state !== 'eating' ? 'gassho' : 'nod', from + 900, 2500)
    })
  }
  // (and those of the staff there as it does: two at the most, one a moment after the other)
  const crew = [...CREW_SPOTS].filter(([, c]) => ms - c.seen < 500).map(([id]) => id).sort(() => Math.random() - 0.5).slice(0, 2)
  crew.forEach((id, k) => window.setTimeout(() => moodFor(id, 'happy', 3600, { act: 'joy', size: 0.6 }), 500 + k * 700))
}
