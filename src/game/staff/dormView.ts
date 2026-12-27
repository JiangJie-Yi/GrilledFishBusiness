import { ROOM } from './dormPlaces'

/**
 * (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」, asked before as items 426 and 1640) The room upstairs as it's looked at, in its own metres (rooms/DormRoom's: its floor's middle at the
 * origin, its open front at +z): what's to be in the picture, the one point it's turned and zoomed round (app/Scene has it go by the shop's own rule, scene/interact/shopFrame), and which of its
 * walls are away while it's looked at from a side.
 */
export type P3 = readonly [number, number, number]

/** how high its walls are; how thick */
export const WALL_H = 2.4, WALL_T = 0.1
/** what's to be in the picture: the room to the tops of its walls, the closet's shell out past the left one, the bathroom behind it, the balcony out past the right one (item 2015), and the stair as far down as
 * it's worth seeing */
export const UP_LINE: readonly P3[] = [
  ...[-2.63, 1.9].flatMap((x) => [-0.06, WALL_H].flatMap((y) => [-1.45, 1.45].map((z): P3 => [x, y, z]))),
  ...[0.55, 1.85].flatMap((x) => [0, WALL_H].map((y): P3 => [x, y, -3.35])),
  ...[-0.06, 1.4].flatMap((y) => [-1.36, 1.36].map((z): P3 => [3.06, y, z])),
  [0.93, -0.5, 1.35], [1.78, -0.5, 1.35],
]
/** what it's turned and zoomed round: between the table and the stair's head, a little to the back for the bathroom behind, as high as those sat in it */
export const UP_MIDDLE: P3 = [0.25, 0.7, -0.5]
/** as far as the view may be slid by hand: over the room and what's about it, floor to ceiling */
export const UP_PAN: readonly [P3, P3] = [[-2.7, 0, -3.4], [3.1, WALL_H, 1.5]]

/** where the walls' inner faces are (x or z); the bathroom's right one with them */
export type Faces = { left: number; right: number; back: number; front: number; bath: number }
export const FACES: Faces = { left: ROOM.x0, right: ROOM.x1, back: ROOM.z0, front: ROOM.z1, bath: 1.8 }
export type Cuts = { left: boolean; right: boolean; back: boolean; front: boolean; bath: boolean }
/** out this far past a wall's inner face, it's taken away */
export const PAST = 0.05

/**
 * Which walls are away with the camera at `x`, `z`: each it's out past, as a doll's house's near side is, and none it isn't, so from any side it's a room with the walls beyond, not a stage open at its
 * back. The bathroom's (its right wall, and the one across it) while it's out past that or behind.
 */
export function wallsAway(x: number, z: number, f: Faces = FACES, out: Cuts = { left: false, right: false, back: false, front: false, bath: false }): Cuts {
  out.left = x < f.left - PAST
  out.right = x > f.right + PAST
  out.back = z < f.back - PAST
  out.front = z > f.front + PAST
  out.bath = x > f.bath + PAST || out.back
  return out
}
