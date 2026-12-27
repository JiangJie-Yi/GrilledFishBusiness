// (item 1741, the owner's 「老闆在員工面前開保險箱?」) Whether any of those living in could see the owner at the safe upstairs now (game/staff/
// safeTrip's lodgerWatch, each of them), for staff/Boss to go up with the night's money only with nobody to see him at it. Reckoned from the
// clock and the shop as the room upstairs plays them (rooms/DormRoom's Resident: up the stair after work, their bath, to bed all at once as the light goes out: item 1960), so it
// holds with the room not drawn (it's only there while the view's upstairs); while it's drawn, what it draws as well (bar's SAFE_EYES): one
// either says is awake up there is.
import { COMPANION, LODGERS, PREP_CREW, SHOP } from '@/game/world/shopState'
import { bathOf, offBath } from '@/game/staff/dormBath'
import { lightOutAt, type SitsUp } from '@/game/staff/dormLife'
import { DORM_CAP } from '@/game/staff/lodging'
import { lodgerWatch, type LodgerNow, type Watch } from '@/game/staff/safeTrip'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { BATH_NIGHT, DORM_LIFE, SAFE_EYES, UP_WITH } from '@/shops/grill/bar'
import { HOUSE_CHEF } from '@/shops/grill/roasting/kitchen'

/** how long what the room drew of one holds (ms): past it, it isn't drawn any more */
const FRESH_MS = 600
const NOWS: (LodgerNow & SitsUp)[] = Array.from({ length: DORM_CAP }, () => ({ here: false, coming: false, minute: 0, now: 0, bath: null, upFor: null }))
const OFFS = NOWS.map(() => ({ from: 0, to: 0 }))
const UP: (LodgerNow & SitsUp)[] = []
const SEEN: Watch[] = [], WHO: string[] = []

/** each of those living in (as many as the lodging takes; the shop's own second cook when none's hired), what they could see of him;
 * `open`, the shop open (those at work down by then) */
export function safeWatch(open: boolean): readonly Watch[] {
  SEEN.length = UP.length = 0
  const ck = getClock(), nowM = minutesNow(), t = performance.now()
  let k = 0
  const one = (id: string) => {
    const up = DORM_LIFE.upAt.get(id), down = DORM_LIFE.downAt.get(id), NOW = NOWS[k]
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
    NOW.bath = bathOf(BATH_NIGHT, id, nowM) ?? offBath(ck.day, ck.minute, k, OFFS[k])
    UP.push(NOW)
    WHO[k++] = id
  }
  if (LODGERS.size) { for (const id of LODGERS) { if (k >= DORM_CAP) break; one(id) } } else one(HOUSE_CHEF.id)
  // (item 1960: awake till the light's out for all of them)
  const light = lightOutAt(ck.minute, nowM, UP)
  UP.forEach((l, i) => {
    l.light = light
    const drawn = SAFE_EYES.get(WHO[i])
    SEEN.push(drawn && t - drawn.at < FRESH_MS && drawn.sees ? 'awake' : lodgerWatch(l))
  })
  // (any the room draws that aren't among them)
  for (const [id, e] of SAFE_EYES) if (t - e.at < FRESH_MS && e.sees && !LODGERS.has(id) && id !== HOUSE_CHEF.id) SEEN.push('awake')
  return SEEN
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __safeWatch: (open = false) => [...safeWatch(open)] })
