// (item 1963) The floor under a figure that walks where it stands (game/staff/treadmill): handed down to whoever's on the character viewer's stand, who add
// how far it's gone to where they are, so the shop's own walk is theirs there too. None in the shop: there they do go.
import { createContext } from 'react'
import type { Vector3 } from 'three'
import type { Treadmill } from '@/game/staff/treadmill'
import type { Dust } from '@/scene/effects/DustPuffs'

/** `t`, `dt`: the stand's own clock and its last frame's step (s: the game's stands still in developer mode); `size`: how big whoever's on it is drawn there (as
 * many of the world's to one of their own units); `dust`: the puffs at their heels, that floor's own */
export type Tread = Treadmill & { t: number; dt: number; size: number; dust: Dust }
export const OnTread = createContext<Tread | null>(null)
/** `at` (the world's) as it'd be by now had they gone over the floor, not it under them */
export function goneOver(at: Vector3, tread: Tread | null) {
  if (tread) { at.x += tread.x; at.z += tread.z }
  return at
}
