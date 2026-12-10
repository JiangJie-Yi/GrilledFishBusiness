/**
 * (item 1422, the owner's 「一開始老闆去拜拜的走路動線，記得別迂迴。」, after item 1387's 「老闆去拜拜的路線會多繞一圈」) The owner's way across the
 * room between the bar's gate and the shrine, direct. It went from the gate's mouth on out to the middle of the aisle, turned square there,
 * and on to the shrine close by the stools (0.33 from his middle to one, and he's 0.65 either side with his hands: his hem and a hand went
 * into two of them). Now: straight on out of the gate only till there's room to turn, then the shortest way across the floor, a metre of it
 * dearer the less room there is round him (so he's clear of the stools where there's room to be, and by what he has to go close to in the
 * fewest steps), straight from corner to corner, the corners rounded. Pure: no 3D here, the floor asked through carryWay's `Floor`; the
 * world's units and its flat x, z throughout
 */
import type { Flat, Floor } from './carryWay'

/** the floor as it's asked here: whether anything stands in the square `half` either way of a point, whether he can stand at one */
export type Ground = Pick<Floor, 'taken' | 'free'>
/** a gate of the bar's, from the room: its mouth, just out of it; a place in through it (he goes through it on the line of the two); how far
 * out from its mouth on that line he'd go at the most before he turns (the middle of the aisle) */
export type GateWay = { mouth: Flat; inside: Flat; most: number }

/** the room either side of him looked for all along his way (from his middle): all he is wide first, his hands with him (0.64 to 0.74 as he
 * walks, tests/e2e/_walkclip1422.mjs), then less; with less than the last, only his body's (`free`) */
export const WALK_ROOM = [0.65, 0.55, 0.45, 0.35]
/** how much dearer a metre with no room round him would be than one over open floor (metres; with half his width's, half that) */
export const TIGHT = 1
/** out of the gate, he turns off its line once there's this much room either side of him */
export const LEAD_ROOM = 0.5
/** a corner's rounded from this far before it to as far after (no more than half of either leg), a point each this much of its turn */
const ROUND = 0.6, ROUND_STEP = Math.PI / 12
/** he'd go this much further for one corner less (m) */
const TURN = 0.1
/** the squares it's worked out on (m); how many round either end one he can stand on is looked for */
const CELL = 0.1, ENDS = 6

type Sq = [number, number]
const far = (a: Flat, b: Flat) => Math.hypot(b.x - a.x, b.z - a.z)

/**
 * the way from `a` to `b`, its corners, `a` and `b` with them; null with no way between them. Worked out over the floor's squares, eight ways
 * from each (A*), then the corners it needs picked out of those (the cheapest straight lines from one to another), and each of them moved to
 * where the lines either side of it are cheapest
 */
export function directWay(a: Flat, b: Flat, floor: Ground): Flat[] | null {
  // (the squares: `a` in the middle of the first, out round it as far as `b` and 3 m more)
  const M = Math.ceil(far(a, b) / CELL) + 30, S = 2 * M + 1
  const at = (i: number, j: number): Flat => ({ x: a.x + i * CELL, z: a.z + j * CELL })
  const key = (i: number, j: number) => (j + M) * S + (i + M)
  const memo = new Float64Array(S * S).fill(-1)
  /** how much dearer a metre is at a square than over open floor (Infinity: he can't stand there), worked out as asked, once */
  const dear = (i: number, j: number) => {
    if (i < -M || i > M || j < -M || j > M) return Infinity
    const k = key(i, j)
    if (memo[k] < 0) {
      const p = at(i, j)
      const room = WALK_ROOM.find((h) => !floor.taken(p, h)) ?? WALK_ROOM[WALK_ROOM.length - 1] - 0.1
      memo[k] = floor.free(p) ? TIGHT * (1 - room / WALK_ROOM[0]) : Infinity
    }
    return memo[k]
  }
  /** the nearest square to one that he can stand on */
  const stand = (i0: number, j0: number): Sq | null => {
    let best: Sq | null = null, d0 = Infinity
    for (let dj = -ENDS; dj <= ENDS; dj++) for (let di = -ENDS; di <= ENDS; di++) {
      const d = Math.hypot(di, dj)
      if (d < d0 && dear(i0 + di, j0 + dj) < Infinity) { d0 = d; best = [i0 + di, j0 + dj] }
    }
    return best
  }
  const s = stand(0, 0), e = stand(Math.round((b.x - a.x) / CELL), Math.round((b.z - a.z) / CELL))
  if (!s || !e) return null

  // (A*: the squares to look at, by what they've cost and how far there is to go; each looked at once, its cost the least by then)
  const cost = new Float64Array(S * S).fill(Infinity), from = new Int32Array(S * S).fill(-1), done = new Uint8Array(S * S)
  const heap: [number, number][] = []
  const push = (pr: number, k: number) => { heap.push([pr, k]); let c = heap.length - 1; while (c > 0) { const q = (c - 1) >> 1; if (heap[q][0] <= heap[c][0]) break; [heap[q], heap[c]] = [heap[c], heap[q]]; c = q } }
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m } } return top[1] }
  const ka = key(s[0], s[1]), kb = key(e[0], e[1])
  cost[ka] = 0
  push(Math.hypot(e[0] - s[0], e[1] - s[1]), ka)
  while (heap.length && !done[kb]) {
    const k = pop()
    if (done[k]) continue
    done[k] = 1
    const i = (k % S) - M, j = Math.floor(k / S) - M
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const c = di || dj ? dear(i + di, j + dj) : Infinity
      if (c === Infinity || (di && dj && (dear(i + di, j) === Infinity || dear(i, j + dj) === Infinity))) continue
      const k2 = key(i + di, j + dj), c2 = cost[k] + Math.hypot(di, dj) * (1 + c)
      if (c2 >= cost[k2]) continue
      cost[k2] = c2; from[k2] = k
      push(c2 + Math.hypot(e[0] - i - di, e[1] - j - dj), k2)
    }
  }
  if (!done[kb]) return null
  const cells: Sq[] = []
  for (let k = kb; k >= 0; k = from[k]) cells.push([(k % S) - M, Math.floor(k / S) - M])
  cells.reverse()

  /** what a straight line from one square to another costs (in squares; Infinity through anything) */
  const line = (p: Sq, q: Sq) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L * 2))
    let sum = 0
    for (let k = 1; k <= n; k++) sum += dear(Math.round(p[0] + ((q[0] - p[0]) * k) / n), Math.round(p[1] + ((q[1] - p[1]) * k) / n))
    return L * (1 + sum / n)
  }
  // (the corners it needs: the cheapest lines from square to square of it, each corner as dear as TURN)
  const turn = TURN / CELL, best = new Float64Array(cells.length).fill(Infinity), back = new Int32Array(cells.length).fill(-1)
  best[0] = 0
  for (let q = 1; q < cells.length; q++) for (let p = 0; p < q; p++) {
    const c0 = best[p] + (p ? turn : 0)
    if (c0 + Math.hypot(cells[q][0] - cells[p][0], cells[q][1] - cells[p][1]) >= best[q]) continue
    const c = c0 + line(cells[p], cells[q])
    if (c < best[q]) { best[q] = c; back[q] = p }
  }
  const pts: Sq[] = []
  for (let k = cells.length - 1; k >= 0; k = back[k]) pts.push(cells[k])
  pts.reverse()
  // (each moved a square at a time to where the lines either side of it are cheapest; one it's as well without, left out)
  for (let round = 0, moved = true; moved && round < 40; round++) {
    moved = false
    for (let k = pts.length - 2; k > 0; k--) {
      const was = pts[k]
      let to = was, c0 = line(pts[k - 1], was) + line(was, pts[k + 1])
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const q: Sq = [was[0] + di, was[1] + dj], c = line(pts[k - 1], q) + line(q, pts[k + 1])
        if (c < c0 - 1e-6) { c0 = c; to = q }
      }
      if (to !== was) { pts[k] = to; moved = true }
      if (line(pts[k - 1], pts[k + 1]) <= c0 + turn) { pts.splice(k, 1); moved = true }
    }
  }
  // (from where he is to where he's going themselves; the squares they're on only where he can't stand at them, the nearest he can)
  const way: Flat[] = [a]
  pts.forEach((p, k) => {
    const w = at(p[0], p[1]), end = k === 0 ? a : k === pts.length - 1 ? b : null
    if (!end || far(w, end) > CELL) way.push(w)
  })
  way.push(b)
  return way
}

/** a way with its corners rounded, where he can stand all the way round them */
export function rounded(pts: Flat[], free: Ground['free']): Flat[] {
  const out: Flat[] = [pts[0]]
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], c = pts[k + 1], arc: Flat[] = []
    const la = far(a, b), lc = c ? far(b, c) : 0
    if (la > 1e-6 && lc > 1e-6) {
      const ux = (b.x - a.x) / la, uz = (b.z - a.z) / la, vx = (c.x - b.x) / lc, vz = (c.z - b.z) / lc
      const t = Math.min(ROUND, la / 2, lc / 2), n = Math.ceil(Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)) / ROUND_STEP - 1e-6)
      // (between the two legs' ends, drawn toward the corner)
      for (let i = 0; i <= n && n > 1; i++) { const s = i / n, p = (1 - s) ** 2 * t, q = s ** 2 * t; arc.push({ x: b.x - ux * p + vx * q, z: b.z - uz * p + vz * q }) }
    }
    for (const p of arc.length && arc.every(free) ? arc : [b]) if (far(p, out[out.length - 1]) > 1e-6) out.push(p)
  }
  return out
}

/**
 * his way across the room from `here` to a gate's mouth, as he'd go in by it (the other way round, as he'd come out of it): onto the gate's line
 * where there's LEAD_ROOM round him on it, the nearest to its mouth (no further out than `most`), and in along it; null with no way. Called home
 * as he's just coming out by it, by its line still, no further out than he's come, and in its doorway only where he is (straight on in from there)
 */
export function crossRoom(here: Flat, gate: GateWay, floor: Ground): Flat[] | null {
  const { mouth, inside, most } = gate, L = far(inside, mouth) || 1, ux = (mouth.x - inside.x) / L, uz = (mouth.z - inside.z) / L
  const on = (d: number): Flat => ({ x: mouth.x + ux * d, z: mouth.z + uz * d })
  // (how far out of its mouth he is, and how far to one side of its line)
  const out = (here.x - mouth.x) * ux + (here.z - mouth.z) * uz, side = Math.abs((here.x - mouth.x) * uz - (here.z - mouth.z) * ux)
  const by = side < LEAD_ROOM && out > -L
  if (by && out <= 0) return [here]
  const upTo = by ? Math.min(most, out) : most
  let d = 0
  while (d < upTo && floor.taken(on(d), LEAD_ROOM)) d = Math.min(upTo, d + CELL / 2)
  if (far(here, on(d)) < CELL) return [here, mouth]
  const way = directWay(here, on(d), floor)
  return way && rounded(d > 0 ? [...way, mouth] : way, floor.free)
}
