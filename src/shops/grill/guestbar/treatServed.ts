// (item 2024, 「炎と煙が立ち上る…五感で楽しめる」, the owner's picture of a robata) The big one comes: as the lobster or the kinki (game/guests/purse's TREAT_IDS) is set down before whoever's having it, they've a word
// for it, those sat by them look round at it, and one of those has something to say. Who, and when, is the purse's; the words, data/treatLines'. Their heads are turned by GAZE (FolkFigure), as for the cat or the
// shrine: not in the middle of a mouthful. It's said once in two or three nights, so it's put up before the shop's other talk (speechStore's `rare`).
import type { Lang } from '@/data/i18n'
import { TREAT_SEEN, TREAT_SERVED } from '@/data/treatLines'
import { LOOK_FOR, SEEN_SAYS, SERVED_SAYS, whoLooks, whoSpeaks } from '@/game/guests/purse'
import { fill } from '@/game/guests/talkPick'
import { GAZE } from '@/game/world/shopState'
import { guestBreath, guestPace, holdFor } from '@/game/world/speechPace'
import { GRILL_SEATS } from '@/shops/grill/bar'
import { sayNow } from '@/shops/grill/staff/talkNow'
import { sayingNow, sayOver, unsayOver } from '@/ui/kit/speechStore'

/** (development) what's been looked round at tonight: the dish, by whom, and who said what of it */
export const TREAT_SEEN_BY: { dish: string; guest: number; by: number[]; at: number; said: [id: number, text: string][] }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __treats: TREAT_SEEN_BY })

// (their bubbles' own numbers: apart from the shop's talk (app/core/chat's, from 1 up) and the phone calls' (GuestCalls, from -1 down))
let key = -1_000_000
/** a customer's line seldom said, up over them till it's read, before anyone else's (their order of one, too: Roasting's SAY_SEATED.say) */
export function sayRare(id: number, text: string) {
  const k = key--, ms = holdFor(text, 4500, guestPace(id), guestBreath(id))
  sayOver(id, { key: k, text, ms, rare: true })
  window.setTimeout(() => unsayOver(id, k), ms)
}

/** `at`: where it's set down (the world's); `name`: what it's called; `near`: all the customers just now, by their seats (none, under 0); `here`: whether one's still sat at their meal */
export function treatServed(o: { dish: string; name: string; guest: number; seat: number; at: { x: number; y: number; z: number }; near: readonly { id: number; seat: number }[]; lang: Lang; here: (id: number) => boolean }) {
  const place = (id: number, seat: number) => { const s = GRILL_SEATS[seat]?.stool; return s ? [{ id, x: s.x, z: s.z }] : [] }, [mine] = place(o.guest, o.seat)
  const looks = mine ? whoLooks(mine, o.guest, o.near.flatMap((g) => place(g.id, g.seat))).filter((l) => o.here(l.id)) : [], { x, y, z } = o.at, said: [number, string][] = []
  if (import.meta.env?.DEV) { TREAT_SEEN_BY.push({ dish: o.dish, guest: o.guest, by: looks.map((l) => l.id), at: performance.now(), said }); if (TREAT_SEEN_BY.length > 20) TREAT_SEEN_BY.shift() }
  const tell = (id: number, text: string) => { said.push([id, text]); sayRare(id, text) }
  for (const l of looks) window.setTimeout(() => { if (o.here(l.id)) GAZE.set(l.id, { x, y, z, until: performance.now() + LOOK_FOR }) }, l.after)
  window.setTimeout(() => { if (o.here(o.guest)) tell(o.guest, sayNow(TREAT_SERVED[o.lang])) }, SERVED_SAYS)
  window.setTimeout(() => {
    const by = whoSpeaks(looks.map((l) => l.id).filter(o.here), (id) => !!sayingNow(id))
    if (by !== undefined) tell(by, fill(sayNow(TREAT_SEEN[o.lang]), { d: o.name }))
  }, SEEN_SAYS)
}
