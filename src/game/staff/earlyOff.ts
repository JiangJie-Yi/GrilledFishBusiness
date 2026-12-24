/**
 * A quiet night under the auto-run (item 1858, the owner's 「精打細算一些」): paid by the hour with hardly anyone to see to, one of the crew's sent home early, then another if it stays so.
 * A cook and a server always stay, and whoever keeps the till.
 */
import type { Role } from '@/data/staff'

/** from when it's seen to (the night's minutes, midnight 24:00): the dinner crowd's still to come before it */
export const EARLY_FROM = 21 * 60 + 30
/** quiet: no more customers than this in the room; and how long it's been so (the game's minutes) before one goes, and before the next does */
export const EARLY_FEW = 2, EARLY_AFTER = 45

/** the night's minute, past midnight as after 24:00 */
const late = (minute: number) => (minute < 12 * 60 ? minute + 1440 : minute)
/** who's sent home now, of those in (each job's best first); null: no one */
export function earlyOff({ minute, quiet, crew }: { minute: number; quiet: number; crew: readonly { id: string; role: Role }[] }): string | null {
  if (late(minute) < EARLY_FROM || quiet < EARLY_AFTER) return null
  const of = (role: Role) => crew.filter((w) => w.role === role)
  const stock = of('stock'), servers = of('server'), third = of('sous')
  if (stock.length) return stock[stock.length - 1].id
  if (servers.length > 1) return servers[servers.length - 1].id
  if (third.length && of('chef').length) return third[third.length - 1].id
  return null
}
