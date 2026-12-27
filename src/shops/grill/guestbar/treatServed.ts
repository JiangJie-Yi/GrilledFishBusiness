// (item 2024, 「炎と煙が立ち上る…五感で楽しめる」, the owner's picture of a robata) The big one comes: as the lobster or the kinki (game/guests/purse's TREAT_IDS) is set down before whoever's having it, those sat by
// them look round at it, the nearest has a word to say, and the one it's for looks down at it. Who looks and when is the purse's; the words, data/treatLines'. Their heads are turned by GAZE (FolkFigure), as for
// the cat or the shrine: not in the middle of a mouthful.
import type { Lang } from '@/data/i18n'
import { TREAT_SEEN, TREAT_SERVED } from '@/data/treatLines'
import { LOOK_FOR, whoLooks } from '@/game/guests/purse'
import { fill } from '@/game/guests/talkPick'
import { GAZE } from '@/game/world/shopState'
import { sayNow } from '@/shops/grill/staff/talkNow'

/** (development) what's been looked round at tonight: the dish, by whom */
export const TREAT_SEEN_BY: { dish: string; guest: number; by: number[]; at: number }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __treats: TREAT_SEEN_BY })

/** `at`: where it's set down (the world's); `name`: what it's called; `near`: all sat at the bar just now; `say`: a customer's word, `free` whether they're at their place and have nothing else to say */
export function treatServed(o: { dish: string; name: string; guest: number; seat: number; at: { x: number; y: number; z: number }; near: readonly { id: number; seat: number }[]; lang: Lang
  free: (id: number) => boolean; say: (text: string, id: number) => void }) {
  const looks = whoLooks(o.seat, o.guest, o.near).filter((l) => o.free(l.id)), now = performance.now(), { x, y, z } = o.at
  if (import.meta.env?.DEV) { TREAT_SEEN_BY.push({ dish: o.dish, guest: o.guest, by: looks.map((l) => l.id), at: now }); if (TREAT_SEEN_BY.length > 20) TREAT_SEEN_BY.shift() }
  for (const l of looks) window.setTimeout(() => { if (o.free(l.id)) GAZE.set(l.id, { x, y, z, until: performance.now() + LOOK_FOR }) }, l.after)
  const first = looks[0]
  if (first) window.setTimeout(() => { if (o.free(first.id)) o.say(fill(sayNow(TREAT_SEEN[o.lang]), { d: o.name }), first.id) }, first.after + 500)
  // (and whoever it's for: said after, the two not over each other)
  window.setTimeout(() => { if (o.free(o.guest)) o.say(sayNow(TREAT_SERVED[o.lang]), o.guest) }, first ? 3400 : 700)
}
