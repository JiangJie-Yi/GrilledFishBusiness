// Shapes of game state shared between the shops, the screens and App.
import type { PlateKind } from '@/game/service/plateSize'
import type { Face } from '@/game/guests/guestFace'

/** an AI customer as App shows them: seated and waiting, eating, or gone (with their rating) */
export type GuestView = { id: number; state: 'waiting' | 'eating' | 'done' | 'angry'; rating: number | null; items: number;
  /** what they've eaten so far (for their stomach) */
  ate: string[]
  /** their stool at the bar, where their plate is set */
  seat?: number
  /** the one they came in with, if they're a couple */
  partner?: number
  /** that one a grown-up and their child, not a couple (item 377: the early evening's pairs) */
  family?: boolean
  /** (item 1946) that one a schoolmate, not a couple */
  mates?: boolean
  /** the plate their order's served on (game/plateSize, item 228): the wide platter, the long one, a round one or a little one */
  plate?: PlateKind
  /** (item 1831) what they ordered, in that order: what's on their plate, so its garnish (game/service/garnish) */
  dishes?: readonly string[]
  /** (item 1560) the face over their head, how their visit's going (game/guests/guestFace); null, none yet */
  face?: Face | null }

/** how one try at a food went: how good, how far cooked, what went on it */
/** one try at a dish: how good it was, how done, what went on it — and, at the grill, when each went on — and when */
export type Try = { taste: number; doneness?: number; dabs?: Record<string, number>; steps?: Step[]; dip?: string[]; at: number }
/** a seasoning put on, and at what point of the cooking */
export type Step = { k: string; at: Stage }
/** before it goes on the fire, while it's cooking, just before it's done, or once it's off */
export type Stage = 'before' | 'early' | 'late' | 'after'
export type Notes = Record<string, { name: string; tries: Try[] }>

/** one thing said in the talk with the second chef: by the owner or by him */
export type Talk = { id: number; from: 'me' | 'chef'; text: string }
