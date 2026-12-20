// (item 1741, the owner's 「老闆在員工面前開保險箱?」) Whether any of those living in could see the owner at the safe upstairs now (game/staff/
// safeTrip's lodgerWatch, each of them), for staff/Boss to go up with the night's money only with nobody to see him at it. Reckoned from the
// clock and the shop as the room upstairs plays them (rooms/DormRoom's Resident: up the stair after work, their bath, to bed at four), so it
// holds with the room not drawn (it's only there while the view's upstairs); while it's drawn, what it draws as well (bar's SAFE_EYES): one
// either says is awake up there is.
import { COMPANION, LODGERS, PREP_CREW, SHOP } from '@/game/world/shopState'
import { bathOf, offBath } from '@/game/staff/dormBath'
import { lodgerWatch, type LodgerNow, type Watch } from '@/game/staff/safeTrip'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { BATH_NIGHT, DORM_LIFE, SAFE_EYES, UP_WITH } from '@/shops/grill/bar'
import { HOUSE_CHEF } from '@/shops/grill/roasting/kitchen'

/** how long what the room drew of one holds (ms): past it, it isn't drawn any more */
const FRESH_MS = 600
const NOW: LodgerNow = { here: false, coming: false, minute: 0, now: 0, bath: null, upFor: null }
const OFF = { from: 0, to: 0 }
const SEEN: Watch[] = []

/** each of those living in (two at most, as the room has them; the shop's own second cook when none's hired), what they could see of him;
 * `open`, the shop open (those at work down by then) */
export function safeWatch(open: boolean): readonly Watch[] {
  SEEN.length = 0
  const ck = getClock(), nowM = minutesNow(), t = performance.now()
  let k = 0
  const one = (id: string) => {
    const up = DORM_LIFE.upAt.get(id), down = DORM_LIFE.downAt.get(id)
    NOW.minute = ck.minute; NOW.now = nowM
    NOW.upFor = up !== undefined ? (t - up) / 1000 : null
    NOW.coming = false
    // (down with him at the bar, or gone down to the shop's getting ready or to work)
    if ((COMPANION.down && COMPANION.id === id) || (UP_WITH.down && UP_WITH.id === id)) NOW.here = false
    else if (open || PREP_CREW.came.has(id)) NOW.here = down === undefined || up !== undefined
    // (walking out to the staff's door at the day's end: on their way up to it)
    else if (SHOP.walking.has(id) && up === undefined) { NOW.here = false; NOW.coming = true }
    else NOW.here = true
    // (their bath tonight: after work, or, off today, of an evening)
    NOW.bath = bathOf(BATH_NIGHT, id, nowM) ?? offBath(ck.day, ck.minute, k, OFF)
    let w = lodgerWatch(NOW)
    const drawn = SAFE_EYES.get(id)
    if (drawn && t - drawn.at < FRESH_MS && drawn.sees) w = 'awake'
    SEEN.push(w)
    k++
  }
  if (LODGERS.size) { for (const id of LODGERS) { if (k >= 2) break; one(id) } } else one(HOUSE_CHEF.id)
  // (any the room draws that aren't among them)
  for (const [id, e] of SAFE_EYES) if (t - e.at < FRESH_MS && e.sees && !LODGERS.has(id) && id !== HOUSE_CHEF.id) SEEN.push('awake')
  return SEEN
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __safeWatch: (open = false) => [...safeWatch(open)] })
