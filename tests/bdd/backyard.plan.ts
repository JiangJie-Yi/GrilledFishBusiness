// 後院照店面現在的樣子排好（第 1976 項）：情境共用的房子的線、桶子的大小
import type { Rect } from '@/game/world/groundLayout'
import { yardPlan, type PieceSize } from '@/game/world/yard'

/** the building's lines as it stands (the room floor's frame), and the bins' sizes (their models') */
export const LINES = { stock: [-4.469, -1.845], stockBack: -5.48, wall: -5.4087, back: -5.243, plinthOut: 0.1, right: 1.962 } as const
const S = 0.558
export const DUMPSTER: PieceSize = { x: [-0.935, 0.935], z: [-0.535, 0.65], scale: S }
export const CART: PieceSize = { x: [-0.956, 0.956], z: [-0.37, 0.345], scale: S }
export const DRUM: PieceSize = { x: [-0.306, 0.306], z: [-0.358, 0.306], scale: S }
export const METER: Rect = [1.082, -5.963, 1.522, -5.593]
export const GUTTER = -5.593
export const backyard = () => yardPlan(LINES, { dumpster: DUMPSTER, cart: CART, drum: DRUM }, METER, GUTTER)
