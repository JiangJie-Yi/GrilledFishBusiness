// (item 1380, the owner's 「老闆拿飲料可以走這一道比較快，動線規劃要自然」) Going along the aisle to something off to its side (a fridge, for a
// drink from it) and away from it again: off the aisle slantwise as it comes up beside them, and onto it slantwise ahead, not on along it past
// it to the place the way was laid to (the seat's on the aisle nearest it), round, and back (the owner went 0.6 m past the fridge and back to
// it, and 0.7 m back the way he'd come from where he'd drunk, before he set off). Pure: the walkers (GuestBar3D) lay their ways with them.

/** a place on the floor */
export type XZ = { x: number; z: number }

/** where along a leg of a way, `a` to `b`, `p` is beside it (how far from `a`, along it) and how far off it, and the leg's length */
function beside(a: XZ, b: XZ, p: XZ) {
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz)
  if (len < 1e-6) return null
  return { along: ((p.x - a.x) * dx + (p.z - a.z) * dz) / len, off: Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / len, len }
}

/**
 * Coming along the leg `a` to `b` for `to`, off to its side: where to leave it, as a share of the way from `a` to `b`: as far short of the place
 * beside `to` as `to` is off it, the last of the way at 45 degrees to the leg; 0, at `a` (`to` beside it before then, or right by it). Null: as
 * it was, on to `b` and over (`to` is beside the leg only past `b`)
 */
export function leaveAt(a: XZ, b: XZ, to: XZ): number | null {
  const s = beside(a, b, to)
  if (!s) return null
  const k = (s.along - s.off) / s.len
  return k >= 1 ? null : Math.max(0, k)
}

/**
 * Setting off from `from`, off to the side of the leg `a` to `b` of the way on: where to come onto it, as a share of the way from `a` to `b`: as
 * far on from the place beside `from` as `from` is off it, at 45 degrees to the leg; 1, at `b`. Null: as it was, over to `a` first (`from` is
 * beside the leg only before `a`)
 */
export function joinAt(a: XZ, b: XZ, from: XZ): number | null {
  const s = beside(a, b, from)
  if (!s) return null
  const k = (s.along + s.off) / s.len
  return k <= 0 ? null : Math.min(1, k)
}
