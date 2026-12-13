import type { Object3D } from 'three'
import { keep } from '@/game/system/hotKeep'

/**
 * (item 1613) Each of the staff's figure as it's shown in the room (StaffFigure, each frame it is): what moves it about, its parent (Roasting's
 * crew walk, GuestBar3D's server, the stock keeper's): shops/grill/staff/dozeVisit walks it over to a colleague asleep at their post and back,
 * as it's drawn
 */
export const SHOWN_WALKERS = keep(import.meta.hot, 'SHOWN_WALKERS_1613', new Map<string, Object3D>())
