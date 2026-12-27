// (item 2025) The hearth as it stands just now: its salt, dot by dot (game/kitchen/saltField: what each tool taken to it has left), the pipe in the middle of it, the guard before the customers.
// Drawn by roasting/hearthBed; changed by whoever's at it. A module of its own that imports little.
import { keep } from '@/game/system/hotKeep'
import { layBed, newSalt, type SaltField } from '@/game/kitchen/saltField'

export const HEARTH = keep(import.meta.hot, 'HEARTH', {
  /** the salt (made as it's first asked for: bedField) */
  field: null as SaltField | null,
  /** how much ash and how many black crumbs lie on it (0..1) */
  litter: 0,
  /** the air pipe: how far up out of its place, over the table's top (m), and how black (0..1); leant and turned, as it's held (radians) */
  pipe: { u: 0, y: 0, v: 0, lean: 0, turn: 0, held: false, soot: 0 },
  /** the guard: how clean, and wiped so far along it (0..1, from the end by the third cook's bay) as it's being wiped */
  guard: 1, wiped: 0,
})
/** its salt, combed and white till it's told otherwise */
export function bedField(): SaltField {
  if (!HEARTH.field) { HEARTH.field = newSalt(); layBed(HEARTH.field, 0) }
  return HEARTH.field
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __hearth: HEARTH })
