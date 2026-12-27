// 保溫袋的外殼（game/guests/warmBag 的尺寸；自己的座標：袋底中央、前面朝 +z），給測試量東西有沒有穿過去用
import { WARM } from '@/game/guests/warmBag'

type P = readonly [number, number, number]
const W = WARM.w / 2, D = WARM.d / 2, T = WARM.wall
const WALLS: readonly (readonly [P, P])[] = [
  [[-W, 0, -D], [W, WARM.h, -D + T]], [[-W, 0, -D], [-W + T, WARM.h, D]], [[W - T, 0, -D], [W, WARM.h, D]], [[-W, 0, D - T], [W, WARM.front, D]], [[-W, 0, -D], [W, WARM.floor, D]],
]
/** 一顆半徑 r 的球（0 就是一個點）陷進一個方塊多深（沒碰到是負的） */
const intoBox = (p: P, r: number, a: P, b: P) => {
  const d = [0, 1, 2].map((i) => Math.max(a[i] - p[i], p[i] - b[i])), out = Math.hypot(...d.map((x) => Math.max(0, x)))
  return r - (out > 0 ? out : Math.max(...d))
}
/** 陷進袋子四面和底多深 */
export const inWalls = (p: P, r = 0) => Math.max(...WALLS.map(([a, b]) => intoBox(p, r, a, b)))
/** 陷進蓋子（開了 lid 弧度）多深 */
export function inLid(p: P, lid: number, r = 0) {
  const y = p[1] - WARM.hinge, z = p[2] - WARM.back, c = Math.cos(lid), s = Math.sin(lid)
  return intoBox([p[0], y * c - z * s, y * s + z * c], r, [-0.206, -0.004, -0.004], [0.206, 0.018, WARM.lid])
}
/** 一個牛皮紙袋（寬 15、深 9、連提把高 21 公分）外面的點，站在 at、轉了 turn */
export function paperBag(at: P, turn: number): P[] {
  const out: P[] = [], c = Math.cos(turn), s = Math.sin(turn)
  for (const x of [-0.075, -0.04, 0, 0.04, 0.075]) for (const z of [-0.045, 0, 0.045]) for (const y of [0, 0.05, 0.1, 0.15]) out.push([at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c])
  for (const x of [-0.03, 0, 0.03]) out.push([at[0] + x * c, at[1] + 0.21, at[2] - x * s])
  return out
}
