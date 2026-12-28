/**
 * One of the staff on their way in or out going by the shop's people, not through them (item 1393: changing over with the shop open, those
 * coming in and going out kept to their way, and went through a server stood at the pass, customers at their shoes in the genkan, whoever came
 * at them). What they'd do next is seen ahead (PASS.ahead seconds), everyone else going on along theirs: their way at one of a few paces
 * (down to waiting) and so far to one side of it or the other, where there's floor. The cheapest of them is taken: near someone costs the most,
 * through them most of all; then waiting, dearer the longer they've waited; then a step aside. So with room beside someone they go round them
 * and never stop; with none they wait for them, only as long as they take to be by; and one who never moves on is squeezed by in the end,
 * nobody stuck.
 *
 * The world's measure (metres, seconds), on the floor (x, z).
 */
export const PASS = {
  /** how near two bodies' middles pass with nothing of them touching: one walking, one stood still */
  walking: 0.72,
  still: 0.66,
  /** going slower than this, one's stood still */
  moving: 0.35,
  /** how far ahead in time they see, in how many goes; looked at only within this of them */
  ahead: 1.4,
  goes: 7,
  look: 3.2,
  /** how far to the left of their way (to the right, less than nothing) they'd be, the paces they'd go on at (their own pace's share) */
  sides: [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6, 0.76, -0.76] as const,
  paces: [1, 0.55, 0.2, 0] as const,
  /** or stood where they are so many goes first, till whoever's coming is by, then on at their own pace and back onto their way (seen as stood there
   * for all of it, a second's wait already behind them, they'd sooner have stepped back out into one a step away from being past them) */
  holds: [2, 4] as const,
  /** how quick a step aside is at most */
  aside: 1.3,
  /** what each costs: touching someone, and through them on top of it; waiting, a second's waiting already done, and stopping for it (behind one
   * walking slower: on slowly, not stood and off again by turns); a metre to the side; changing their mind */
  touch: 0.8,
  through: 4.2,
  wait: 0.7,
  waited: 0.5,
  stop: 0.1,
  side: 0.35,
  other: 0.12,
  /** no step aside this near their way's end, all of it this much before */
  end: 0.25,
  endIn: 0.7,
}
/** where their way has them `s` metres on from now and which way it goes there (unit), into `out`: x, z, ux, uz */
export type WayAt = (s: number, out: number[]) => void
/** whether there's floor for them there */
export type FloorAt = (x: number, z: number) => boolean
/** how many numbers one of the others takes: whether they're walking (1) or stood (0), then where they'll be now and each go on (x, z) */
export const EACH = 1 + 2 * (PASS.goes + 1)
/** one of the others put on the end of `out` (EACH numbers), going straight on as they're going (vx, vz a second); stood still, where they are */
export function straightOn(x: number, z: number, vx: number, vz: number, out: number[]) {
  const on = Math.hypot(vx, vz) >= PASS.moving ? 1 : 0
  out.push(on)
  for (let i = 0; i <= PASS.goes; i++) { const t = (on * PASS.ahead * i) / PASS.goes; out.push(x + vx * t, z + vz * t) }
}
/** how fast they go on (their pace's share, eased) and what it's to be; how far to the left of their way they're to be; how far off it they are
 * (the world's); how long they've waited, and how long nobody's been in their way */
export type Passing = { k: number; wantK: number; side: number; x: number; z: number; waited: number; calm: number }
export const newPassing = (): Passing => ({ k: 1, wantK: 1, side: 0, x: 0, z: 0, waited: 0, calm: 0 })
/** how quick they slow to a stop and get going again (their pace's share a second); how far on they are after `t` seconds going over from `k0` of
 * their pace to `k1` (seconds of it) */
const STOP = 5, GO = 2.2
const ran = (t: number, k0: number, k1: number) => {
  const r = k1 > k0 ? GO : -STOP, over = (k1 - k0) / r
  return t < over ? k0 * t + (r * t * t) / 2 : ((k0 + k1) / 2) * over + k1 * (t - over)
}

const W: number[] = [0, 0, 1, 0]
/** what their own way and their place on it come to for one pace: x, z, the left's x, z, the share of a step aside they'd have there */
const ROW = new Float64Array((PASS.goes + 1 + Math.max(...PASS.holds)) * 5)
const NEAR = new Uint8Array(64)
/** what they might do next: the pace they'd go on at, after how many goes stood there first */
const PLANS: readonly { k: number; hold: number }[] = [...PASS.paces.map((k) => ({ k, hold: 0 })), ...PASS.holds.map((hold) => ({ k: 1, hold }))]

/** how much a step aside is left of it `left` metres from their way's end: on it as they get there */
const endShare = (left: number) => Math.min(1, Math.max(0, (left - PASS.end) / PASS.endIn))

/** what they'd best do for `others` (flat, EACH numbers each), left in `p` (wantK, side); whether anyone's in their way at all */
function choose(p: Passing, way: WayAt, left: number, speed: number, others: ArrayLike<number>, floor: FloorAt | null): boolean {
  const n = Math.min(NEAR.length, Math.floor(others.length / EACH)), L2 = PASS.look * PASS.look
  way(0, W)
  let any = false
  for (let j = 0; j < n; j++) {
    const rx = others[j * EACH + 1] - W[0], rz = others[j * EACH + 2] - W[1]
    NEAR[j] = rx * rx + rz * rz <= L2 ? 1 : 0
    if (NEAR[j]) any = true
  }
  if (!any) { p.wantK = 1; p.side = 0; return false }
  const N = PASS.goes, T = PASS.ahead / N
  let best = Infinity, bk = 1, bs = 0, met = false
  for (const { k, hold } of PLANS) {
    const now = hold ? 0 : k, lost = hold ? hold / N : 1 - k
    for (let i = 0; i <= N + hold; i++) {
      const t = T * i, h = T * hold, s = Math.min(left, speed * (t < h ? ran(t, p.k, 0) : hold ? ran(h, p.k, 0) + ran(t - h, 0, k) : ran(t, p.k, k)))
      way(s, W)
      ROW[i * 5] = W[0]; ROW[i * 5 + 1] = W[1]; ROW[i * 5 + 2] = -W[3]; ROW[i * 5 + 3] = W[2]; ROW[i * 5 + 4] = endShare(left - s)
    }
    for (const side of PASS.sides) {
      let cost = lost * (PASS.wait + PASS.waited * p.waited) + (hold ? PASS.stop : 0) + Math.abs(side) * PASS.side + Math.abs(side - p.side) * PASS.other + Math.abs(now - p.wantK) * 0.08
      if (cost >= best) continue
      // (floor for it where they'd be stepped aside to, as they'd go on)
      if (side && floor) {
        let ok = true
        for (let i = now ? 1 : 0; i <= (now ? 4 : 0) && ok; i++) {
          const q = i * 5, off = side * ROW[q + 4]
          ok = off === 0 || floor(ROW[q] + ROW[q + 2] * off, ROW[q + 1] + ROW[q + 3] * off)
        }
        if (!ok) continue
      }
      // (gone through a go at a time, from how far off their way they are now toward that side of it: how near each of the others comes)
      let near = 0
      for (let j = 0; j < n && cost + near < best; j++) {
        if (!NEAR[j]) continue
        // (one stood there's as much in their way after a wait: looked at as much further on)
        const o = j * EACH + 1, on = others[o - 1], lim = on ? PASS.walking : PASS.still, till = on ? N : N + hold, later = on ? 0 : hold
        let ox = p.x, oz = p.z, rx = others[o] - ROW[0] - ox, rz = others[o + 1] - ROW[1] - oz, worst = 0
        for (let i = 1; i <= till; i++) {
          const q = i * 5, e = o + 2 * Math.min(i, N), to = hold && i > hold ? 0 : side * ROW[q + 4]
          const tx = ROW[q + 2] * to - ox, tz = ROW[q + 3] * to - oz, d = Math.hypot(tx, tz), most = PASS.aside * T, f = d > most ? most / d : 1
          ox += tx * f; oz += tz * f
          const sx = others[e] - ROW[q] - ox, sz = others[e + 1] - ROW[q + 1] - oz
          // (the nearest of it between the two, each going straight)
          const wx = sx - rx, wz = sz - rz, ww = wx * wx + wz * wz, u = ww > 1e-9 ? Math.min(1, Math.max(0, -(rx * wx + rz * wz) / ww)) : 0
          const c = (1 - Math.hypot(rx + wx * u, rz + wz * u) / lim) * (1 - (0.5 * Math.max(0, i - 1 + u - later)) / N)
          if (c > worst) worst = c
          rx = sx; rz = sz
        }
        near += worst * (PASS.touch + PASS.through * worst)
      }
      if (now === 1 && side === 0 && near > 0) met = true
      cost += near
      if (cost < best) { best = cost; bk = now; bs = side }
    }
  }
  p.wantK = bk; p.side = bs
  return met || bk < 1 || bs !== 0
}

/**
 * A frame of it: `way` from where they are on it, `left` metres of it to go, `speed` their own pace, `others` the people about (flat, EACH
 * numbers each: straightOn's, or on along their own way), `floor` where there's room. How fast they go on (their pace's share) given back; how far off their way they are now left in
 * `p` (x, z: the world's)
 */
export function passStep(p: Passing, way: WayAt, left: number, speed: number, others: ArrayLike<number>, floor: FloorAt | null, dt: number): number {
  const met = choose(p, way, left, speed, others, floor)
  if (p.wantK < 0.5) { p.waited += dt; p.calm = 0 } else if (met) p.calm = 0
  else { p.calm += dt; if (p.calm > 0.5) p.waited = 0 }
  p.k = p.wantK < p.k ? Math.max(p.wantK, p.k - STOP * dt) : Math.min(p.wantK, p.k + GO * dt)
  way(0, W)
  const off = p.side * endShare(left)
  easeOff(p, -W[3] * off, W[2] * off, dt)
  return p.k
}
/** their step aside eased over to (x, z) off their way, no quicker than PASS.aside */
export function easeOff(p: Passing, x: number, z: number, dt: number) {
  const tx = x - p.x, tz = z - p.z, d = Math.hypot(tx, tz)
  if (d < 1e-4) { p.x = x; p.z = z; return }
  const by = Math.min(PASS.aside * dt, d * Math.min(1, dt * 9)) / d
  p.x += tx * by; p.z += tz * by
}

/**
 * The doorway, for one of the staff outside it, unseen yet, to come in: not till whoever's coming to it or through it is by (a customer walks
 * quicker than they do: just behind them at the door, they'd have walked into them in it, where neither can step aside), nor till the one of the
 * staff in before them is a step on from it; not waited for longer than `most`, with customers coming in one after another.
 * (`ahead`: how soon one's at it, s; `pace`: the least they're taken to walk, stood at it as it's slid open; `on`: the step on, m)
 * (item 1999: nor in on one with a van's boxes, or its driver, on their way through it or about just in from it (`first`: that far on along their own way (m), `by` to either side of it):
 * his arms full, there's no stepping aside for him there; waited for longer, `boxes`, and longer yet, `within`, with him in it, or as near it as `step` (m): he's the only one or two of
 * them, not customers without end)
 */
export const DOOR_IN = { ahead: 2.4, pace: 1.2, on: 1.3, most: 4, boxes: 14, first: 6, by: 0.72, step: 1.2, within: 40 }
/** `goers`: those on a way through it, two numbers each: how far each has to go to it yet (m: 0, in it), how fast they're going; `before`: how far on from
 * outside it the last of the staff to come in is (Infinity: none on their way); `waited`: how long (s) this one has; `boxes`: how far one with a van's boxes, there or about there, has to go to it (Infinity: none about) */
export function doorFree(goers: ArrayLike<number>, before: number, waited: number, boxes = Infinity): boolean {
  if (before < DOOR_IN.on || (boxes < Infinity && waited < (boxes < DOOR_IN.step ? DOOR_IN.within : DOOR_IN.boxes))) return false
  if (waited >= DOOR_IN.most) return true
  for (let i = 0; i + 1 < goers.length; i += 2) if (goers[i] < Math.max(goers[i + 1], DOOR_IN.pace) * DOOR_IN.ahead) return false
  return true
}
