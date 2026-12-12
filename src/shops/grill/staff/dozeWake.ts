import { DOZE_SIGNALS, STAFF_DOZE } from '@/game/staff/doze'
import { keep } from '@/game/system/hotKeep'
import { SPILLS, TILL_STATE } from '@/shops/grill/bar'

/**
 * (item 1551) What the shop knows of that wakes the staff nodding off at their posts, put where their figures read it (game/staff/doze's
 * DOZE_SIGNALS; scene/people/StaffFigure can't look into the shop's own state): someone at the till to pay or waiting to (the cashier's
 * call), and each glass newly broken on the floor (game/spills: the crash, heard by those near). Each frame, from GuestBar3D's.
 */
const SEEN = keep(import.meta.hot, 'DOZE_SEEN', { spill: 0 })
/** (dev) the staff's naps and what wakes them, for the probes */
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffDoze: STAFF_DOZE, __dozeSignals: DOZE_SIGNALS })
export function dozeSignals(nowMs: number) {
  if (TILL_STATE.k >= 0 || TILL_STATE.queue > 0) DOZE_SIGNALS.till = nowMs
  const l = SPILLS.list
  for (let i = 0; i < l.length; i++) {
    const s = l[i]
    if (s.key <= SEEN.spill) continue
    SEEN.spill = s.key
    DOZE_SIGNALS.crash.at = s.t0
    DOZE_SIGNALS.crash.x = s.at[0]
    DOZE_SIGNALS.crash.z = s.at[2]
  }
}
