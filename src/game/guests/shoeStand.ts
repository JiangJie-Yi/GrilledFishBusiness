/**
 * (item 1463) Where a customer stands at the shoe cupboard to open a cubby's door, put their shoes in it (or take them out) bowed to it, and shut it.
 *
 * They bow from their feet the way they face (FolkFigure's body bone), stood up straight while its door swings open and shut. So they stand as near
 * its handle as they can with no point of them (head, body, hands at rest, as drawn) in the cupboard, in what stands on its top (the vases and their
 * flowers, upright rounds), or in its door's way: all the way it swings while they're stood up, its open leaf while they're bowed; their feet on
 * the genkan's floor. They stand on its free edge's side (it swings open toward its hinge's: one stood before it is in its way), turned to its
 * handle. A bow too deep for anywhere there's room near it (no further from its handle than they'd stand up straight, and a little), or for anywhere
 * no further out than they're let stand bowed, is made shallower (by thirds); stood up straight, they stand as near as that lets them, however far
 * out that is.
 *
 * All in the cupboard's own frame: `u` along its face, `v` straight out of it (its doors' faces at 0), `y` up from the floor it stands on (u, y, v
 * turning as three's x, y, z do: u = y × v); in one unit throughout (the figure's own turned into it by `scale`).
 */

/** a box square to the cupboard (its body: carcass and shut doors) */
export type CabBox = { u0: number; u1: number; v0: number; v1: number; y0: number; y1: number }
/** an upright round (a vase; a flower's crossed cards, as far as they reach round its stem) */
export type CabRound = { u: number; v: number; r: number; y0: number; y1: number }
/** a cubby's door: its hinge's pivot (on its back face), the way its free edge is along the face from it (+1 or -1), its width out to that edge,
 * its thickness (its back to its face), its foot and top, how far it swings open (rad) */
export type CabDoor = { hu: number; hv: number; side: 1 | -1; w: number; t: number; y0: number; y1: number; swing: number }
/** the cupboard and what's round it: `feet` whether one's feet can be at (u, v) (on the genkan's floor, clear of its edges) */
export type CabRoom = { body: CabBox; on: readonly CabRound[]; feet?: (u: number, v: number) => boolean }
/** where they stand, the way they face (unit: u, v), and how far they bow there */
export type ShoeStand = { u: number; v: number; fu: number; fv: number; bow: number }

/**
 * A figure's points as drawn trimmed to its outline: in each `bin` of height (its own units), the points furthest out each of `dirs` ways round its
 * middle line (what's inside those is in nothing they're not in, to within a hair: a head 0.38 round bulges 7 mm past its sixteen, a bin's top
 * comes 3 mm further forward bowed than its bottom; `clear` covers it). `xyz` its points' x, y, z (its own frame: feet's middle at 0, y up, facing
 * +z), upright; `keep(i)` which of them are of it (not what's put away in its hands).
 */
export function outlineOf(xyz: ArrayLike<number>, keep: (i: number) => boolean, bin = 0.02, dirs = 16): Float32Array {
  const cs: number[] = [], sn: number[] = []
  for (let d = 0; d < dirs; d++) { cs.push(Math.cos((2 * Math.PI * d) / dirs)); sn.push(Math.sin((2 * Math.PI * d) / dirs)) }
  const rows = new Map<number, Float64Array>()
  for (let i = 0; i < xyz.length / 3; i++) {
    if (!keep(i)) continue
    const x = xyz[3 * i], y = xyz[3 * i + 1], z = xyz[3 * i + 2], b = Math.floor(y / bin)
    let row = rows.get(b)
    if (!row) { row = new Float64Array(4 * dirs).fill(-Infinity); rows.set(b, row) }
    for (let d = 0; d < dirs; d++) {
      const s = x * sn[d] + z * cs[d]
      if (s > row[4 * d]) { row[4 * d] = s; row[4 * d + 1] = x; row[4 * d + 2] = y; row[4 * d + 3] = z }
    }
  }
  const out: number[] = []
  for (const row of rows.values()) {
    for (let d = 0; d < dirs; d++) {
      if (row[4 * d] === -Infinity) continue
      // (the same point furthest out more than one way: once)
      let seen = false
      for (let e = 0; e < d && !seen; e++) seen = row[4 * e + 1] === row[4 * d + 1] && row[4 * e + 2] === row[4 * d + 2] && row[4 * e + 3] === row[4 * d + 3]
      if (!seen) out.push(row[4 * d + 1], row[4 * d + 2], row[4 * d + 3])
    }
  }
  return new Float32Array(out)
}

/** whether (pu, pv) is in a door's way: anywhere it goes through swinging open (`sweep`), or where it stands open */
function inDoor(d: CabDoor, pu: number, pv: number, sweep: boolean, clear: number) {
  // (along it from its hinge toward its free edge, and out from its back)
  const a = (pu - d.hu) * d.side, b = pv - d.hv
  if (sweep) {
    const rr = a * a + b * b, R = Math.sqrt(d.w * d.w + d.t * d.t) + clear
    if (rr > R * R) return false
    const r = Math.max(Math.sqrt(rr), 1e-4), at = Math.atan2(b, a)
    // (from shut along its face round to open, and its thickness past that)
    return at > -clear / r && at < d.swing + Math.asin(Math.min(1, (d.t + clear) / r))
  }
  // (in its leaf stood open: turned back shut)
  const c = Math.cos(d.swing), s = Math.sin(d.swing), a1 = a * c + b * s, b1 = -a * s + b * c
  return a1 > -clear && a1 < d.w + clear && b1 > -clear && b1 < d.t + clear
}

/** whether a figure (its points scaled, `fig`) stood at (u, v) facing (fu, fv), bowed `bow` from its feet, is clear of everything: its door's
 * whole way (`sweep`) or its open leaf */
function clearAt(room: CabRoom, door: CabDoor, fig: Float64Array, u: number, v: number, fu: number, fv: number, bow: number, sweep: boolean, clear: number) {
  const c = Math.cos(bow), s = Math.sin(bow), b = room.body, on = room.on
  const bu0 = b.u0 - clear, bu1 = b.u1 + clear, bv0 = b.v0 - clear, bv1 = b.v1 + clear, by0 = b.y0 - clear, by1 = b.y1 + clear
  const dy0 = door.y0 - clear, dy1 = door.y1 + clear
  // (its own x as it faces: three's, x = y × z)
  const su = fv, sv = -fu
  for (let i = 0; i < fig.length; i += 3) {
    const x = fig[i], y0 = fig[i + 1], z0 = fig[i + 2]
    const y = y0 * c - z0 * s, z = z0 * c + y0 * s
    const pu = u + x * su + z * fu, pv = v + x * sv + z * fv
    if (pu > bu0 && pu < bu1 && pv > bv0 && pv < bv1 && y > by0 && y < by1) return false
    for (let k = 0; k < on.length; k++) {
      const r = on[k], du = pu - r.u, dv = pv - r.v, rr = r.r + clear
      if (y > r.y0 - clear && y < r.y1 + clear && du * du + dv * dv < rr * rr) return false
    }
    if (y > dy0 && y < dy1 && inDoor(door, pu, pv, sweep, clear)) return false
  }
  return true
}

/**
 * Where one stands at a cubby (`door`, its handle at `handleU` along the face) to bow `bow` to it: as near its handle as they're clear of it all
 * (`clear` apart; a figure `fig`, outlineOf's, `scale` its own units in the room's), turned to it; bowed, their feet no further out from its face
 * than `outMost`; the bow made shallower if it fits nowhere. Null: nowhere's clear even stood up straight.
 */
export function shoeStand(room: CabRoom, door: CabDoor, handleU: number, fig: Float32Array, scale: number, bow: number, clear: number, outMost = Infinity): ShoeStand | null {
  // (its points in the room's units, those furthest forward first: what meets something first, looked at first)
  const n = fig.length / 3, order = Array.from({ length: n }, (_, i) => i).sort((i, j) => fig[3 * j + 2] + 0.5 * fig[3 * j + 1] - fig[3 * i + 2] - 0.5 * fig[3 * i + 1])
  const pts = new Float64Array(fig.length)
  let rf = 0
  order.forEach((i, k) => {
    pts[3 * k] = fig[3 * i] * scale; pts[3 * k + 1] = fig[3 * i + 1] * scale; pts[3 * k + 2] = fig[3 * i + 2] * scale
    rf = Math.max(rf, Math.hypot(pts[3 * k], pts[3 * k + 2]))
  })
  // (the stands looked at: from a little on the handle's hinge side out past its free edge's three times as far as they come round them, out from
  // the face five times that; every eighth of it along, then each side of the best of those every thirty-second)
  const far = 5 * rf
  /** the nearest its handle they can stand bowed `b`: no further out than `out`, no further from its handle than `reachMost` */
  const search = (b: number, out: number, reachMost: number): ShoeStand | null => {
    let best: ShoeStand | null = null, most = reachMost
    const at = (a: number) => {
      const u = handleU + door.side * a, du = u - handleU
      // (no nearer than the best yet: not looked at)
      if (Math.abs(du) >= most) return
      const ok = (v: number) => {
        const l = Math.sqrt(du * du + v * v) || 1, fu = -du / l, fv = -v / l
        // (stood up straight, its open leaf looked at once, not three times)
        return clearAt(room, door, pts, u, v, fu, fv, 0, true, clear) && clearAt(room, door, pts, u, v, fu, fv, b / 2, false, clear)
          && (!(b > 0) || clearAt(room, door, pts, u, v, fu, fv, b, false, clear))
      }
      const top = Math.min(out, Math.sqrt(Math.max(0, most * most - du * du)))
      if (!(top > 0) || !ok(top)) return
      // (the least way out that's clear: halved down to a few millimetres)
      let lo = 0, hi = top
      while (hi - lo > rf / 64) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m }
      if (room.feet && !room.feet(u, hi)) return
      const reach = Math.sqrt(du * du + hi * hi)
      if (reach < most) { most = reach; best = { u, v: hi, fu: -du / (reach || 1), fv: -hi / (reach || 1), bow: b } }
    }
    const coarse = rf / 8
    for (let a = -0.25 * rf; a <= 3 * rf + 1e-9; a += coarse) at(a)
    if (!best) return null
    const a0 = ((best as ShoeStand).u - handleU) * door.side
    for (let a = a0 - coarse + coarse / 4; a < a0 + coarse - 1e-9; a += coarse / 4) at(a)
    return best
  }
  // (stood up straight: as near as they can, however far out. Bowed: no further out than outMost, and no further from its handle than that and an
  // eighth of their breadth (mitts and all: a quarter of the furthest they come out from their middle), a third shallower each time it fits
  // nowhere so: kept as deep, with no more than outMost they'd go along it till its flowers or its end were past their heads, at its end half a
  // metre from its handle, reaching back for it)
  const straight = search(0, far, Infinity)
  if (!straight || !(bow > 0)) return straight
  const reach = Math.hypot(straight.u - handleU, straight.v) + rf / 4
  for (const b of [bow, (2 * bow) / 3, bow / 3]) {
    const st = search(b, Math.min(far, outMost), reach)
    if (st) return st
  }
  return straight
}
