/**
 * (item 1476) Whether the owner has room to turn round where he stands, his hands drawn in before his belly as they are in a narrow place:
 * from facing `from` to facing `to` (yaw, rad: the way he faces is (sin, cos)), each way round in turn, the shorter first. His mittens'
 * middles are `reach` before his middle, `spread` either side of straight before him (rad), each looked at as a square `half` each way on a map
 * (`taken`: whether anything stands in that square round (x, z)), every `step` (rad) of the turn and at its end. Let go of by the keys just in
 * through the first gate, facing out, he turned about there to go home: his mittens swept 6 cm into the till counter's end, the warmer on the
 * other side as near.
 *
 * Gives back the way round that's clear: +1 (yaw growing), -1 (yaw shrinking), 0 neither.
 */
export type TakenAt = (x: number, z: number, half: number) => boolean

export function turnRoom(taken: TakenAt, x: number, z: number, from: number, to: number, reach: number, spread: number, half: number, step = 0.2): -1 | 0 | 1 {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)), first = d >= 0 ? 1 : -1
  for (let k = 0; k < 2; k++) {
    const side = (k ? -first : first) as -1 | 1, span = k ? 2 * Math.PI - Math.abs(d) : Math.abs(d), n = Math.max(1, Math.ceil(span / step))
    let clear = true
    for (let i = 0; i <= n && clear; i++) {
      const yaw = from + side * (span * i) / n
      for (let h = -1; h <= 1 && clear; h += 2) {
        const a = yaw + h * spread
        if (taken(x + Math.sin(a) * reach, z + Math.cos(a) * reach, half)) clear = false
      }
    }
    if (clear) return side
  }
  return 0
}
