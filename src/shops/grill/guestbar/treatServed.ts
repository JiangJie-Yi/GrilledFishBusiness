// (item 2024, 「炎と煙が立ち上る…五感で楽しめる」, the owner's picture of a robata) The big one comes: as the lobster or the kinki (game/guests/purse's TREAT_IDS) is set down before whoever's having it, they've a word
// for it, those sat by them look round at it, and one of those has something to say. Who, and when, is the purse's; the words, data/treatLines'. Their heads are turned by GAZE (FolkFigure), as for the cat or the
// shrine: not in the middle of a mouthful. It's said once in two or three nights, so it's put up before the shop's other talk (speechStore's `rare`). Off their stool as it comes (nearly everyone's up for a
// drink soon after they've sat down; the toilet), they see it, and have their word, as they're back at it: it's waited for them with (item 1530); not once it's been well begun on.
import type { Lang } from '@/data/i18n'
import { TREAT_SEEN, TREAT_SERVED } from '@/data/treatLines'
import { LOOK_FOR, SEEN_SAYS, SERVED_SAYS, whoLooks, whoSpeaks } from '@/game/guests/purse'
import { fill } from '@/game/guests/talkPick'
import { GAZE } from '@/game/world/shopState'
import { guestBreath, guestPace, holdFor } from '@/game/world/speechPace'
import { GRILL_SEATS } from '@/shops/grill/bar'
import { sayNow } from '@/shops/grill/staff/talkNow'
import { sayingNow, sayOver, unsayOver } from '@/ui/kit/speechStore'

/** where one of them is: sat at their meal, off their stool a moment (or not on it yet), or done with it and going */
export type Whereabouts = 'here' | 'off' | 'gone'
/** how often it's looked at (ms), and how long one who's off is waited for */
const EVERY = 100, BACK_WITHIN = 60_000
/** how long one's been looking at it before they've something to say of it */
const LOOKED = 800
/** (development) what's been looked round at tonight: the dish, by whom, where they all were as it came, and who said what of it, how long after */
export const TREAT_SEEN_BY: { dish: string; guest: number; by: number[]; at: number; were: Record<number, Whereabouts>; said: [id: number, text: string, after: number][] }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __treats: TREAT_SEEN_BY })

// (their bubbles' own numbers: apart from the shop's talk (app/core/chat's, from 1 up) and the phone calls' (GuestCalls, from -1 down))
let key = -1_000_000
/** a customer's line seldom said, up over them till it's read, before anyone else's (their order of one, too: Roasting's SAY_SEATED.say) */
export function sayRare(id: number, text: string) {
  const k = key--, ms = holdFor(text, 4500, guestPace(id), guestBreath(id))
  sayOver(id, { key: k, text, ms, rare: true })
  window.setTimeout(() => unsayOver(id, k), ms)
}

/** `at`: where it's set down (the world's); `name`: what it's called; `near`: all the customers just now, by their seats (none, under 0); `where`: where one of them is; `whole`: whether it's there still, hardly begun */
export function treatServed(o: { dish: string; name: string; guest: number; seat: number; at: { x: number; y: number; z: number }; near: readonly { id: number; seat: number }[]; lang: Lang
  where: (id: number) => Whereabouts; whole: () => boolean }) {
  const place = (id: number, seat: number) => { const s = GRILL_SEATS[seat]?.stool; return s ? [{ id, x: s.x, z: s.z }] : [] }, [mine] = place(o.guest, o.seat)
  const looks = mine ? whoLooks(mine, o.guest, o.near.flatMap((g) => place(g.id, g.seat))) : [], { x, y, z } = o.at
  /** those who've looked round at it, nearest first, and when */
  const looked = new Map<number, number>()
  const by: number[] = [], said: [number, string, number][] = []
  if (import.meta.env?.DEV) {
    TREAT_SEEN_BY.push({ dish: o.dish, guest: o.guest, by, at: performance.now(), were: Object.fromEntries([o.guest, ...looks.map((l) => l.id)].map((id) => [id, o.where(id)])), said })
    if (TREAT_SEEN_BY.length > 20) TREAT_SEEN_BY.shift()
  }
  const tell = (id: number, text: string) => { said.push([id, text, t]); sayRare(id, text); last = t }
  let t = 0, last = 0, theirs = false, seen = false
  const step = () => {
    t += EVERY
    if (t > BACK_WITHIN || !o.whole()) return
    for (const l of looks) if (t >= l.after && !looked.has(l.id) && o.where(l.id) === 'here') {
      looked.set(l.id, t); by.push(l.id)
      GAZE.set(l.id, { x, y, z, until: performance.now() + LOOK_FOR })
    }
    if (!theirs && t >= SERVED_SAYS && o.where(o.guest) === 'here') { theirs = true; tell(o.guest, sayNow(TREAT_SERVED[o.lang])) }
    else if (!seen && t >= SEEN_SAYS && t - last >= SEEN_SAYS - SERVED_SAYS) {
      const who = whoSpeaks(looks.flatMap((l) => (t - (looked.get(l.id) ?? t) >= LOOKED && o.where(l.id) === 'here' ? [l.id] : [])), (id) => !!sayingNow(id))
      if (who !== undefined) { seen = true; tell(who, fill(sayNow(TREAT_SEEN[o.lang]), { d: o.name })) }
    }
    if (!theirs || !seen || looked.size < looks.length) window.setTimeout(step, EVERY)
  }
  window.setTimeout(step, EVERY)
}
