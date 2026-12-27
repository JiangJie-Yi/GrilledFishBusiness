/**
 * A quiet night under the auto-run (item 1858, the owner's 「精打細算一些」): paid by the hour with hardly anyone to see to, one of the crew's sent home early, then another if it stays so.
 * A cook and a server always stay, and whoever keeps the till. (Item 1975) Of two who can do for each other the one whose shift's done the sooner goes: it was the third cook and the second
 * server, down to close it, and a temp at a fifth more for the last four hours
 * (Item 2029) a part-timer after the second server, who's the dearer of the two: the last on the floor has a hand with the dishes till it's as quiet as that
 */
import type { Role } from '@/data/staff'

/** from when it's seen to (the night's minutes, midnight 24:00): the dinner crowd's still to come before it */
export const EARLY_FROM = 21 * 60 + 30
/** quiet: no more customers than this in the room; and how long it's been so (the game's minutes) before one goes, and before the next does */
export const EARLY_FEW = 2, EARLY_AFTER = 45

/** the night's minute, past midnight as after 24:00 */
const late = (minute: number) => (minute < 12 * 60 ? minute + 1440 : minute)
type In = { id: string; role: Role; to?: number }
/** who's sent home now, of those in (each job's best first; `to`, when their shift's over, the night's minutes); null: no one */
export function earlyOff({ minute, quiet, crew }: { minute: number; quiet: number; crew: readonly In[] }): string | null {
  if (late(minute) < EARLY_FROM || quiet < EARLY_AFTER) return null
  const of = (...roles: Role[]) => roles.flatMap((r) => crew.filter((w) => w.role === r))
  // (the one done the soonest; the last of them, all alike)
  const soonest = (on: readonly In[]) => on.reduce((a, b) => ((b.to ?? Infinity) <= (a.to ?? Infinity) ? b : a)).id
  const stock = of('stock'), servers = of('server'), parts = of('part'), cooks = of('chef', 'sous')
  return stock.length ? soonest(stock) : servers.length > 1 ? soonest(servers) : parts.length ? soonest(parts) : cooks.length > 1 ? soonest(cooks) : null
}
