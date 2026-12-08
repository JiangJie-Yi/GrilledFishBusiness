/**
 * (item 1364, the owner's 「折好的被子改成抱著走」) The owner's way to the staff's door of a morning with his folded futon in his arms. The stack
 * is out before him (its near end a hand off his belly, its far end and his mittens on it some 1.4 m out, 1.2 across), so he can't walk up to
 * the doorway and turn in to it on the spot as he does with his hands empty: by the door there a potted bamboo stands in the corner, and
 * round the corner on the side wall, 1.3 m off the doorway's line, is the toilets' door. Come along the wall to the spot 1.95 m out before
 * the doorway (as he was), the stack's far end was into the toilets' door before he'd turned; turned square to the doorway there, it swept
 * through the bamboo's pot. So his way there is worked out on the shop's floor map (bossBed's: what stands on the floor up to his height, in
 * squares of 5 cm), the floor under the stack looked at all along it as it'll be (he faces the point on his way as far on as the stack's
 * middle is out before him, and turns toward it as fast as he turns): the spot he turns in from, out on the doorway's line, further out each
 * try, reached straight across the floor and turned square there, or come round to from his side in an arc, square to the doorway at its
 * end; and setting off from his futon's foot, straight on over where it lay a way first or not (turned straight off toward the door, the
 * stack's side swept into the stool by its foot); his way across the floor kept the stack's width off things first (wideWay: the floor's own
 * way keeps his body off them, and along it past the bar's rounded end the stack's top swept 9 cm into the counter's top), the floor's own
 * way only if there's none; the first that's clear, or else the least in the way. From there straight in, the stack through the doorway's
 * clear middle: the doorway's own (its way in isn't looked at). Pure: no 3D here, the floor asked through `Floor`; the world's units and its
 * flat x, z throughout, a facing (yaw) as the 3D's: atan2(x, z)
 */
export type Flat = { x: number; z: number }
/** the staff's doorway: its middle where the way through it crosses its wall's plane, and straight out from there into the room (unit) */
export type Doorway = { wall: Flat; out: Flat }
/** the stack in his arms: from him to its near end, to its far end (his mittens on it), and half its width */
export type Stack = { near: number; far: number; half: number }
/** how he walks with it: facing the point on his way `look` on, at `speed`; turning (from facing `yaw` toward `to`, over `dt` s) as he
 * turns; turned square on the spot to within `square` */
export type Gait = { look: number; speed: number; turn: (yaw: number, to: number, dt: number) => number; square: number }
/** the floor, asked: whether anything stands in the square `half` either way of a point, whether he can stand at one, and a way across it for
 * him (his body) from one to another, or null */
export type Floor = { taken: (p: Flat, half: number) => boolean; free: (p: Flat) => boolean; route: (a: Flat, b: Flat) => Flat[] | null }
/** his way from where he is to where he turns in, square to the doorway (on from there straight in); how far out from the wall's plane that
 * is, come round to in an arc or turned there on the spot, and how many of the stack's squares on its way were in something (0: clear) */
export type CarryWay = { pts: Flat[]; out: number; arc: boolean; hits: number }
export type Pose = { p: Flat; yaw: number }

/** the floor under the stack is looked at in squares this far either way of their middles, overlapping (the map's are 5 cm) */
export const STACK_SQ = 0.1
/** how much further out each next try at the spot he turns in from is than the first */
export const CARRY_OUTS = [0, 0.3, 0.6, 0.9, 1.2]
/** the arc's radius he comes round to it in */
export const CARRY_ARC = 1
/** how far straight on he may go first, the way he's facing as he sets off (over where his futon lay, before he turns off toward the door) */
export const CARRY_LEADS = [0, 0.6, 1.2, 1.8]
/** how far off anything his way across the floor is first kept (his middle from it, the floor's squares': the stack's half-width and a
 * hand, then less), before the floor's own way (round his body only) */
export const CARRY_CLEAR = [0.8, 0.7, 0.62]
/** the most ways across the floor worked out for it (each an A* across the shop's map) before he settles for the least in the way */
export const CARRY_ROUTES = 24
/** the squares a way kept clear is worked out on (m); how far round where it sets off, and round where it ends, a square that clear is
 * looked for (stepped straight over to); the most squares looked at for one */
const WIDE_CELL = 0.1, WIDE_FROM = 1.2, WIDE_TO = 0.6, WIDE_LOOK = 40000
/** a frame's step, walking it through */
const STEP = 1 / 60

const yawOf = (x: number, z: number) => Math.atan2(x, z)
const angle = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const lengthOf = (pts: Flat[]) => { let n = 0; for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); return n }
const alongAt = (pts: Flat[], d: number): Flat => {
  let left = d
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], seg = Math.hypot(b.x - a.x, b.z - a.z)
    if (left <= seg && seg > 1e-9) { const t = left / seg; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t } }
    left -= seg
  }
  return { x: pts[pts.length - 1].x, z: pts[pts.length - 1].z }
}
/** (Boss's reachAlong) the first point on `pts` past `from` along it (no further than `end`) as far from `p` as `r`, or the one at `end` */
const reachAlong = (pts: Flat[], from: number, end: number, p: Flat, r: number): Flat => {
  let d = 0
  for (let i = 1; i < pts.length && d < end; i++) {
    const a = pts[i - 1], b = pts[i], seg = Math.hypot(b.x - a.x, b.z - a.z)
    if (seg > 1e-9 && d + seg > from) {
      const t0 = Math.max(0, (from - d) / seg), t1 = Math.min(1, (end - d) / seg)
      const ax = a.x - p.x, az = a.z - p.z, ux = b.x - a.x, uz = b.z - a.z
      if (Math.hypot(ax + ux * t0, az + uz * t0) >= r) return { x: a.x + ux * t0, z: a.z + uz * t0 }
      const A = ux * ux + uz * uz, B = 2 * (ax * ux + az * uz), C = ax * ax + az * az - r * r, disc = B * B - 4 * A * C
      if (disc >= 0) { const t = (-B + Math.sqrt(disc)) / (2 * A); if (t >= t0 && t <= t1) return { x: a.x + ux * t, z: a.z + uz * t } }
    }
    d += seg
  }
  return alongAt(pts, end)
}

/** where he is and which way he faces, every few centimetres or degrees, walking `pts` from its start facing `yaw` to its end (facing the
 * point on it `look` on, turned toward that as he turns), then turned there on the spot to face `endYaw` */
export function carryPoses(pts: Flat[], yaw: number, endYaw: number, g: Gait): Pose[] {
  const out: Pose[] = [], len = lengthOf(pts)
  let d = 0, y = yaw, last: Pose | null = null
  const keep = (p: Flat, yw: number, always = false) => {
    if (always || !last || Math.hypot(p.x - last.p.x, p.z - last.p.z) >= 0.08 || Math.abs(angle(yw, last.yaw)) >= 0.06) { last = { p, yaw: yw }; out.push(last) }
  }
  for (let i = 0; i < 1e5; i++) {
    const p = alongAt(pts, d), a = reachAlong(pts, d, len, p, g.look)
    if (Math.hypot(a.x - p.x, a.z - p.z) > 1e-3) y = g.turn(y, yawOf(a.x - p.x, a.z - p.z), STEP)
    keep(p, y, i === 0)
    if (d >= len) break
    d = Math.min(len, d + g.speed * STEP)
  }
  const end = alongAt(pts, len)
  for (let i = 0; i < 1e5 && Math.abs(angle(endYaw, y)) >= g.square; i++) { y = g.turn(y, endYaw, STEP); keep(end, y) }
  keep(end, y, true)
  return out
}

/** the floor's squares round `centre` out to `reach`, each one free if he can stand there and nothing's within `clear` of it (worked out as
 * asked, once) */
export type WideGrid = { clear: number; ok: (i: number, j: number) => boolean; at: (i: number, j: number) => Flat; cell: (p: Flat) => [number, number] }
export function wideGrid(centre: Flat, reach: number, clear: number, floor: Floor): WideGrid {
  const C = WIDE_CELL, M = Math.ceil(reach / C), S = 2 * M + 1, memo = new Int8Array(S * S)
  const at = (i: number, j: number): Flat => ({ x: centre.x + i * C, z: centre.z + j * C })
  const ok = (i: number, j: number) => {
    if (i < -M || i > M || j < -M || j > M) return false
    const k = (j + M) * S + (i + M)
    if (!memo[k]) { const p = at(i, j); memo[k] = floor.free(p) && !floor.taken(p, clear) ? 1 : -1 }
    return memo[k] > 0
  }
  return { clear, ok, at, cell: (p) => [Math.round((p.x - centre.x) / C), Math.round((p.z - centre.z) / C)] }
}
/**
 * a way across the floor from `a` to `b` kept the grid's `clear` off anything: from `a` straight to the nearest square that clear (within
 * WIDE_FROM, a straight step he can take), across such squares (A*, eight ways, no corner cut), straight on from each corner to the furthest it
 * sees, to the nearest such square to `b` (within WIDE_TO) and straight to `b`. Null if there's none
 */
export function wideWay(a: Flat, b: Flat, g: WideGrid, floor: Floor): Flat[] | null {
  const steps = (p: Flat, q: Flat) => {
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.05)
    for (let k = 1; k < n; k++) if (!floor.free({ x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n })) return false
    return true
  }
  const nearest = (p: Flat, r: number): [number, number] | null => {
    const [i0, j0] = g.cell(p), R = Math.ceil(r / WIDE_CELL)
    let best: [number, number] | null = null, bd = Infinity
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const q = g.at(i0 + di, j0 + dj), d = Math.hypot(q.x - p.x, q.z - p.z)
      if (d > r || d >= bd || !g.ok(i0 + di, j0 + dj) || !steps(p, q)) continue
      bd = d; best = [i0 + di, j0 + dj]
    }
    return best
  }
  const s = nearest(a, WIDE_FROM), e = nearest(b, WIDE_TO)
  if (!s || !e) return null
  // (A*: the squares to look at, by how far they've come and how far there is to go)
  const key = (i: number, j: number) => `${i},${j}`
  const cost = new Map<string, number>(), from = new Map<string, [number, number]>()
  const heap: [number, number, number][] = []
  const push = (pr: number, i: number, j: number) => { heap.push([pr, i, j]); let c = heap.length - 1; while (c > 0) { const q = (c - 1) >> 1; if (heap[q][0] <= heap[c][0]) break; [heap[q], heap[c]] = [heap[c], heap[q]]; c = q } }
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m } } return top }
  cost.set(key(s[0], s[1]), 0)
  push(Math.hypot(e[0] - s[0], e[1] - s[1]), s[0], s[1])
  let found = false
  for (let looked = 0; heap.length && looked < WIDE_LOOK; looked++) {
    const [, i, j] = pop()
    if (i === e[0] && j === e[1]) { found = true; break }
    const c0 = cost.get(key(i, j))!
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if ((!di && !dj) || !g.ok(i + di, j + dj) || (di && dj && (!g.ok(i + di, j) || !g.ok(i, j + dj)))) continue
      const k2 = key(i + di, j + dj), c2 = c0 + (di && dj ? Math.SQRT2 : 1)
      if (c2 >= (cost.get(k2) ?? Infinity)) continue
      cost.set(k2, c2); from.set(k2, [i, j])
      push(c2 + Math.hypot(e[0] - i - di, e[1] - j - dj), i + di, j + dj)
    }
  }
  if (!found) return null
  const cells: [number, number][] = [e]
  for (let c = from.get(key(e[0], e[1])); c; c = from.get(key(c[0], c[1]))) cells.push(c)
  cells.reverse()
  // (straight on from each corner to the furthest square it sees, every half a square on its way clear)
  const sees = (p: [number, number], q: [number, number]) => {
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2)
    for (let k = 1; k < n; k++) if (!g.ok(Math.round(p[0] + ((q[0] - p[0]) * k) / n), Math.round(p[1] + ((q[1] - p[1]) * k) / n))) return false
    return true
  }
  const pts: Flat[] = [a, g.at(cells[0][0], cells[0][1])]
  for (let at = 0; at < cells.length - 1;) {
    let next = at + 1
    for (let k = cells.length - 1; k > at + 1; k--) if (sees(cells[at], cells[k])) { next = k; break }
    pts.push(g.at(cells[next][0], cells[next][1]))
    at = next
  }
  pts.push(b)
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 1e-6)
}

const spread = (a: number, b: number) => { const n = Math.max(1, Math.ceil((b - a) / (1.7 * STACK_SQ))); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n) }
/** how many of the stack's squares at `poses` are in something on the floor: its squares, overlapping, from its near end to its far, side to
 * side, a little in from its edges (the map's squares are 5 cm, rounded out: its own edge would have the doorway's frame and what stands
 * by it); not those in the doorway's way in, as straight in from where he's turned square `out` off its wall (the doorway's own) */
export function stackHits(poses: Pose[], stack: Stack, door: Doorway, out: number, floor: Floor) {
  const sx = door.out.z, sz = -door.out.x
  const fs = spread(stack.near + STACK_SQ, stack.far - STACK_SQ), ts = spread(-(stack.half - STACK_SQ), stack.half - STACK_SQ)
  let n = 0
  for (const { p, yaw } of poses) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw)
    for (const f of fs) for (const t of ts) {
      const c = { x: p.x + fx * f + fz * t, z: p.z + fz * f - fx * t }
      const dx = c.x - door.wall.x, dz = c.z - door.wall.z
      const a = dx * door.out.x + dz * door.out.z, b = dx * sx + dz * sz
      if (Math.abs(b) <= stack.half - STACK_SQ + 1e-6 && a <= out - stack.near - STACK_SQ + 1e-6) continue
      if (floor.taken(c, STACK_SQ)) n++
    }
  }
  return n
}

/**
 * his way to the doorway with the stack in his arms, from `here` facing `yaw`: tried turning in to it from `out0` off its wall's plane on
 * its line first, then each CARRY_OUTS further out; at each, reached straight across the floor and turned square there, or come round to
 * from the side he's on in a CARRY_ARC arc, square at its end (where he can stand all round it). Each looked at first only for what's near
 * the doorway (the turn there; the arc), then, the first clear of that, with his way there across the floor kept CARRY_CLEAR off things
 * (wideWay), widest first, then the floor's own (BOSS_BED.route's), from where he is, or from CARRY_LEADS straight on the way he's facing;
 * the first clear all the way, or after CARRY_ROUTES ways the least in the way of those. Null: nowhere to turn in from, or no way there
 */
export function carryWay(here: Flat, yaw: number, door: Doorway, stack: Stack, g: Gait, floor: Floor, out0: number): CarryWay | null {
  const sx = door.out.z, sz = -door.out.x
  const at = (a: number, b: number): Flat => ({ x: door.wall.x + door.out.x * a + sx * b, z: door.wall.z + door.out.z * a + sz * b })
  const side = (here.x - door.wall.x) * sx + (here.z - door.wall.z) * sz < 0 ? -1 : 1
  const inYaw = yawOf(-door.out.x, -door.out.z)
  type Try = { out: number; arc: boolean; to: Flat; tail: Flat[]; near: number }
  const tries: Try[] = []
  for (const extra of CARRY_OUTS) {
    const out = out0 + extra, T = at(out, 0)
    if (!floor.free(T)) continue
    // (straight to it, as across the open floor from where he is, the last of the way there and the turn)
    const from = Math.hypot(T.x - here.x, T.z - here.z)
    if (from > 1e-6) {
      const k = Math.min(1, 1.6 / from), lead = { x: T.x + (here.x - T.x) * k, z: T.z + (here.z - T.z) * k }
      const poses = carryPoses([lead, T], yawOf(T.x - here.x, T.z - here.z), inYaw, g)
      tries.push({ out, arc: false, to: T, tail: [], near: stackHits(poses, stack, door, out, floor) })
    }
    // (round an arc to it from his side, square to the doorway at its end: it all where he can stand)
    const r = CARRY_ARC, arc: Flat[] = []
    for (let i = 0; i <= 9; i++) {
      const ph = (i / 9) * (Math.PI / 2)
      arc.push(at(out + r * Math.cos(ph), side * r * (1 - Math.sin(ph))))
    }
    if (!arc.every(floor.free) || !arc.slice(1).every((p, i) => floor.free({ x: (p.x + arc[i].x) / 2, z: (p.z + arc[i].z) / 2 }))) continue
    const poses = carryPoses(arc, yawOf(-sx * side, -sz * side), inYaw, g)
    tries.push({ out, arc: true, to: arc[0], tail: arc.slice(1), near: stackHits(poses, stack, door, out, floor) })
  }
  if (!tries.length) return null
  // (with his way there across the floor)
  // (and straight on first: where he can walk to that way)
  const fx = Math.sin(yaw), fz = Math.cos(yaw)
  const leads = CARRY_LEADS.filter((L) => {
    for (let k = 1; k <= Math.ceil(L / 0.1); k++) { const u = Math.min(L, k * 0.1); if (!floor.free({ x: here.x + fx * u, z: here.z + fz * u })) return false }
    return true
  })
  let routes = 0, best: CarryWay | null = null
  // (the floor kept clear round his way, each clearance's squares worked out once: round where he is, out past the doorway)
  const reach = Math.hypot(door.wall.x - here.x, door.wall.z - here.z) + out0 + CARRY_OUTS[CARRY_OUTS.length - 1] + CARRY_ARC + WIDE_FROM + 1
  const grids = new Map<number, WideGrid>()
  const gridOf = (c: number) => { let gr = grids.get(c); if (!gr) { gr = wideGrid(here, reach, c, floor); grids.set(c, gr) } return gr }
  const whole = (t: Try, L: number, c: number): CarryWay | null => {
    routes++
    const from = L > 0 ? { x: here.x + fx * L, z: here.z + fz * L } : here
    const way = c > 0 ? wideWay(from, t.to, gridOf(c), floor) : floor.route(from, t.to)
    if (!way || way.length < 1) return null
    const pts = [here, ...(L > 0 ? [from] : []), ...way.slice(1, -1), t.to, ...t.tail].map((p) => ({ x: p.x, z: p.z }))
    return { pts, out: t.out, arc: t.arc, hits: stackHits(carryPoses(pts, yaw, inYaw, g), stack, door, t.out, floor) }
  }
  for (const t of tries) {
    if (t.near > 0) continue
    for (const c of [...CARRY_CLEAR, 0]) for (const L of leads) {
      if (routes >= CARRY_ROUTES) break
      const w = whole(t, L, c)
      if (!w) continue
      if (w.hits === 0) return w
      if (!best || w.hits < best.hits) best = w
    }
  }
  if (best) return best
  // (none clear near the doorway: the least in the way there)
  for (const t of [...tries].sort((a, b) => a.near - b.near)) {
    const w = whole(t, 0, 0)
    if (w) return w
  }
  return null
}
