import { ROOM, SLEEP, STAIR } from './dormPlaces'

/**
 * (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」, asked before as items 426 and 1640) The room upstairs as it's looked at, in its own metres (rooms/DormRoom's: the tea room's middle at
 * the origin, its open front at +z): what's to be in the picture, the one point it's turned and zoomed round (app/Scene has it go by the shop's own rule, scene/interact/shopFrame), and which of its
 * walls are away while it's looked at from a side.
 */
export type P3 = readonly [number, number, number]

/** how high its walls are; how thick */
export const WALL_H = 2.4, WALL_T = 0.1
/** what's to be in the picture (item 2031, the owner's 「二樓需大改造，紅空這節不要」: one rectangle on its slab, nothing under that): the room to the tops of its walls, the slab it stands on, the balcony out
 * past the right one (item 2015) */
const OUT = { x0: ROOM.x0 - WALL_T, x1: ROOM.x1 + WALL_T, z0: ROOM.z0 - WALL_T, z1: ROOM.z1 + WALL_T }
export const UP_LINE: readonly P3[] = [
  ...[OUT.x0, OUT.x1].flatMap((x) => [STAIR.slab, WALL_H].map((y): P3 => [x, y, OUT.z0])),
  // (the front corners as high as the window sills of the front wall: that's away as the view comes in)
  ...[OUT.x0, OUT.x1].flatMap((x) => [STAIR.slab, 1.1].map((y): P3 => [x, y, OUT.z1])),
  ...[STAIR.slab, 1.4].flatMap((y) => [-1.36, 1.36].map((z): P3 => [3.06, y, z])),
]
/** what it's turned and zoomed round: the table, a little back toward where they sleep, as high as those sat at it */
export const UP_MIDDLE: P3 = [-0.4, 0.55, -0.3]
/** as far as the view may be slid by hand: over the room and what's about it, floor to ceiling */
export const UP_PAN: readonly [P3, P3] = [[OUT.x0, 0, OUT.z0], [3.1, WALL_H, OUT.z1]]

/** where the walls' inner faces are (x or z); the bathroom's right one with them */
export type Faces = { left: number; right: number; back: number; front: number; bath: number }
export const FACES: Faces = { left: ROOM.x0, right: ROOM.x1, back: ROOM.z0, front: ROOM.z1, bath: ROOM.x1 }
export type Cuts = { left: boolean; right: boolean; back: boolean; front: boolean; bath: boolean; closet: boolean }
/** out this far past a wall's inner face, it's taken away (item 2031: at it already: 5 cm past, the camera was in the wall's thickness, whoever's at the washing machine behind it) */
export const PAST = 0

/**
 * Which walls are away with the camera at `x`, `z`: each it's out past, as a doll's house's near side is, and none it isn't, so from any side it's a room with the walls beyond, not a stage open at its
 * back. The bathroom's (its right wall, and the one across it) while it's out past that or behind; the closet's doors and the end of it (item 2031) while it's out past the left one or behind, or over the
 * closet itself: what's in it, and where they sleep past it, seen through it.
 */
export function wallsAway(x: number, z: number, f: Faces = FACES, out: Cuts = { left: false, right: false, back: false, front: false, bath: false, closet: false }): Cuts {
  out.left = x < f.left - PAST
  out.right = x > f.right + PAST
  out.back = z < f.back - PAST
  out.front = z > f.front + PAST
  out.bath = x > f.bath + PAST || out.back
  out.closet = out.left || out.back || (x < SLEEP.x0 && z < SLEEP.curtain)
  return out
}
