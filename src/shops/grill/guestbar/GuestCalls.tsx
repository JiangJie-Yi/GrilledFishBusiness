/**
 * (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候。」) What a customer on a call says into it, a line at a time in a small bubble by them (data/phoneCalls), as the beats of it go by (their figure's to
 * keep: scene/people/FolkFigure); goodbye, or, their food put before them in the middle of it, that they'll ring back; anything else come up (their bag handed them, going home), goodbye there and then. Gone over every EVERY s; the clock and the line's (game/guests/guestCalls) are kept here
 */
import { memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { CALL_CUT, CALL_MORE, CALL_NODS } from '@/data/phoneCalls'
import type { Say3 } from '@/data/idleTalk'
import { callOver, GUEST_CALLS, type GuestCall } from '@/game/guests/guestCalls'
import { callAt, newPhoneSpan } from '@/game/people/phoneActs'
import { guestBreath, guestPace, holdFor } from '@/game/world/speechPace'
import { tick } from '@/scene/kit/speed'
import { pageLang } from '@/scene/people/phoneDraw'
import { FED } from '@/shops/grill/bar'
import { getClock } from '@/ui/kit/clockStore'
import { sayOver, unsayOver } from '@/ui/kit/speechStore'

const EVERY = 0.15, SPAN = newPhoneSpan()
/** the bubbles' own numbers (the page's lines count up from 1) */
let said = -1, next = 0
const LANG = { zh: 0, ja: 1, en: 2 } as const
function say(id: number, l: Say3) {
  const key = said--, text = l[LANG[pageLang()]], ms = holdFor(text, 1500, guestPace(id), guestBreath(id))
  sayOver(id, { key, text, ms, low: true })
  window.setTimeout(() => unsayOver(id, key), ms)
}
function goOn(id: number, c: GuestCall) {
  // (by the wall, their food put at their place behind them: seen, and off back to it)
  if (c.door && c.there && FED.has(id)) c.cut = true
  // (nor held on to by one who never got there: gone home, their phone never out)
  if (c.cut || performance.now() - c.seen > (c.there ? 1500 : 60000)) {
    if (c.cut && c.said > 0) say(id, FED.has(id) ? CALL_CUT[c.seed % CALL_CUT.length] : c.script.bye)
    callOver(id)
    return
  }
  if (!c.there) return
  if (c.at >= c.len) { callOver(id); return }
  const s = callAt(c.seed, c.at, c.len, c.way, SPAN)
  if (s.n === c.beat) return
  c.beat = s.n
  const l = s.beat === 'hello' ? c.script.hello : s.beat === 'bye' ? c.script.bye : s.beat === 'talk' ? c.script.says[c.said - 1] ?? CALL_MORE[(c.seed + s.n) % CALL_MORE.length]
    : s.beat === 'nod' && (c.seed + s.n) % 5 < 2 ? CALL_NODS[(c.seed + s.n) % CALL_NODS.length] : null
  if (!l) return
  if (s.beat !== 'nod') c.said++
  say(id, l)
}
export const GuestCalls = memo(function GuestCalls() {
  useFrame((_, delta) => {
    GUEST_CALLS.t += tick(delta)
    if (GUEST_CALLS.t < next && next - GUEST_CALLS.t < 1) return
    next = GUEST_CALLS.t + EVERY
    GUEST_CALLS.minute = getClock().minute
    for (const [id, c] of GUEST_CALLS.on) goOn(id, c)
  })
  return null
})
