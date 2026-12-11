// (item 1462, the owner's 「先修讓路時左右抖」) Nobody walks through anybody: those about the shop step aside for each other, seen coming and at a walk (item 45).
// One step aside as the other comes up, stood or walked on so, and back onto their way once they're by. Pure: who's about, how much room there is where, and drawing
// them there are the shop's (GuestBar3D).
//
// They shook from side to side, aside one frame and back the next:
// - those for the bench, the takeaways and riders went into it where they'd been drawn the frame before, their own step aside in it: aside they needed none, back on
//   their way they needed it again (a third of a bench customer's frames in the genkan, half a rider's in the doorway), and whoever was beside them with them.
//   Everyone walking goes into it by their own way
// - how fast one was going was worked out by this frame's time for those moved in the one before: frames of 33 and 50 ms by turns, and they were half as fast again
//   and back, and how far to step aside with it. Each by the time their own step took, evened out over GOING_S
// - how far it comes to rises and falls as one of them turns a corner, stops, goes on: seen on along the way they're on now, round its corners, and kept at the most
//   it's come to till they're by
// - two whose ways crossed over between them were sent straight off each other the way round their ways had them, not as they're drawn: back through each other, and
//   the next frame onto the side they'd been passing on again. As they're drawn
// - someone met or got by, a step aside turned straight back from one frame to the next: it gets going, stops and turns back over a moment (TURN_A)
//
// The bar's measure (half the world's), seconds.

/** a body's width, the round bodies' shoulders and all, so no two ever overlap */
export const BODY = 0.38
/** how far ahead they see someone coming (s); how quick a step aside is at the most, and back onto their way (a second: about a walk; unhurried); how soon one's got going,
 * stopped or turned back (a second, a second: not from one frame to the next) */
export const AHEAD_S = 0.6, ASIDE_V = 1.5, BACK_V = 0.9, TURN_A = 12
/** the fastest anyone walks (a quicker move between two frames is a leap, a phase begun elsewhere, not a walk); how long how they're going is evened out over (s) */
export const WALK_MOST = 3.2, GOING_S = 0.08
/** how far it has to come to before either steps aside (one walking up to their place in a line behind another has them half a second ahead and goes no nearer); how
 * long it's been nothing, still coming toward each other or stood, before they're by (s: one stopped a moment goes on) */
export const SOON = 0.07, CALM_S = 0.3
/** stood waiting (their way not going on), how long one stays aside once the one they stepped aside for is by, before they come back (s): another may be just behind */
export const STAY_S = 1.2
/** how many goes ahead's looked in, each so long (s); how many the side to pass on is picked by; going slower than this they're stood */
const GOES = 4, GO_S = AHEAD_S / GOES, FAR_GOES = 8, STOOD = 0.12
/** the furthest two step aside for each other in all (their ways crossed over between them: held off any further, one would be led along by the other) */
const MOST = 0.45
/** the other side taken after all, not abreast yet, if it's this much less of a step (once) */
const SWAP = 0.15
/** two whose ways have them the other way round from how they met, this much of the way between them along it */
const CROSSED = 0.7
/** how much less of a step the other way round it has to be for two stopped by each other */
const LESS = 0.1
/** how far to one side of one of the staff on their way in or out one has to be to go by on that side (item 1393) */
const TRIP_ACROSS = 0.05
/** (item 1494) let up to what stands by them with only their body kept off it, their hands drawn in (the shop's room and keepOff, asked how far they are into it): two who
 * met with no room to go by each other otherwise. Into it over SQUEEZE_S as their hands are drawn in, kept so till TIGHT_S after it last came to that, and out of it
 * again as slowly, their hands let out once they're out of it. (Kept off the shoe cupboard by all of them always, those in line by it couldn't step its way at all: by
 * a takeaway waiting at the door or the genkan's edge by the till, the one going by went through them, twice as often as before.) How much nearer they're to be than they
 * are for it to have come to that */
const SQUEEZE_S = 0.25, TIGHT_S = 0.6, SHORT = 0.02
/** how many times round everyone's steps aside are settled among them each frame; how much each gives in to the rest (with someone either side and no room for both,
 * between them) */
const ROUNDS = 4, SOFT = 0.25

/** the way one's on: its points, how far along it they are, whether they're going from its end to its start; how far along it they'll stop next (its end) */
export type Way = { path: readonly { x: number; z: number }[]; d: number; back: boolean; stop?: number }
/** one about the shop, this frame */
export type Folk = {
  id: number
  /** where their own way has them; one who keeps their place (no `give`), where they are */
  x: number; z: number
  /** whether they step aside for the others; (item 1462) busy where they stand (at their cubby in the shoe cupboard, its door in their hand): they step aside only for
   * another as busy, and the rest go round them */
  give: boolean; busy: boolean
  /** (item 1494) how far they're let up to what stands by them with only their body kept off it, their hands drawn in (0 not at all, 1 all the way: SQUEEZE_S) */
  squeeze: number
  /** one of the staff on their way in or out, who steps aside by their own rule (staff/goBy) */
  trip: boolean
  /** at the bar clearing it or wiping it (item 1406): which way the bar is from them (both 0: they aren't); how far off they're gone by */
  barX: number; barZ: number
  apart: number
  /** how they're going (a second), how fast; where they'll be now and each go on (x, z) */
  vx: number; vz: number; v: number
  on: Float64Array
  /** how far aside they're to be; and were to be the frame before */
  ax: number; az: number
  tx: number; tz: number
}
/** two who've met */
type Pair = {
  lo: number; hi: number
  /** which way the first steps from the second; whether the other side's been taken after all; whether it's straight off each other (stood as they met); one behind the other,
   * no room for two abreast: which of them's ahead (1 the first, -1 the second; 0 neither) */
  x: number; z: number; swapped: boolean; stood: boolean; ahead: number
  /** the most it's come to (under 0: how much nearer they may come, stepping aside for others); how long it's been nothing, how long they've been stopped by each other (s) */
  far: number; calm: number; rest: number
  /** how far each has gone for it */
  l: number; h: number
  /** this frame's: which one; which way; who they are; how much room each has that way */
  f: number; sx: number; sz: number; a: Folk; b: Folk; rl: number; rh: number
  /** (item 1494) and as ever, not let up to what stands there */
  rl0: number; rh0: number
}
/** how far aside one is just now, off their way; how they're stepping (a second); how far they have this frame; stood, how long they'll still stay aside (s) */
export type Aside = { x: number; z: number; vx: number; vz: number; moved: number; f: number; stay: number }
/** everyone about, from frame to frame (nothing made each frame but for someone new) */
export type Crowd = {
  list: Folk[]
  n: number
  f: number
  was: Map<number, { x: number; z: number; vx: number; vz: number; tx: number; tz: number; f: number }>
  off: Map<number, Aside>
  pairs: Pair[]
  /** (item 1494) those let up to what stands by them (Folk's squeeze): how far, how long it's still to be (s), the frame it last came to it, the frame it first did */
  squeeze: Map<number, Squeezed>
}
export const newCrowd = (): Crowd => ({ list: [], n: 0, f: 0, was: new Map(), off: new Map(), pairs: [], squeeze: new Map() })
/** where one is on their way, or will be, and how they're going there (a second) */
export type Going = { x: number; z: number; vx: number; vz: number; v: number }
/** how far one can step that way (x, z: a length of one) from there before they'd touch something; no end to it: Infinity. (Item 1494: `squeeze`, how far they're let up to
 * what stands there with only their body kept off it, 0 to 1) */
export type RoomToward = (f: Going, x: number, z: number, squeeze?: number) => number
/** where one's to be (their way and `ax`, `az` aside of it) kept out of what stands there */
export type KeepOff = (f: Folk) => void

/** a new frame: nobody in it yet */
export function crowdFrame(c: Crowd) { c.n = 0; c.f++ }
/** one of them put in it: where they are, whether they step aside, how long it took them here from where they were the frame before (s: this frame's time, or the one
 * before's if they're moved after this), the way they're on */
export function addFolk(c: Crowd, id: number, x: number, z: number, give: boolean, took: number, way?: Way | null): Folk {
  const f = (c.list[c.n] ??= { id, x, z, give, busy: false, squeeze: 0, trip: false, barX: 0, barZ: 0, apart: BODY, vx: 0, vz: 0, v: 0, on: new Float64Array(2 * FAR_GOES + 2), ax: 0, az: 0, tx: 0, tz: 0 })
  c.n++
  f.id = id; f.x = x; f.z = z; f.give = give; f.busy = false; f.trip = false; f.barX = f.barZ = 0; f.apart = BODY; f.ax = f.az = 0
  f.squeeze = c.squeeze.get(id)?.k ?? 0
  let was = c.was.get(id)
  if (!was) c.was.set(id, (was = { x, z, vx: 0, vz: 0, tx: 0, tz: 0, f: c.f }))
  else if (took > 0) {
    const vx = (x - was.x) / took, vz = (z - was.z) / took
    if (was.f !== c.f - 1 || vx * vx + vz * vz > WALK_MOST * WALK_MOST) was.vx = was.vz = 0
    else { const k = Math.min(1, took / GOING_S); was.vx += (vx - was.vx) * k; was.vz += (vz - was.vz) * k }
  }
  was.x = x; was.z = z; was.f = c.f
  f.vx = was.vx; f.vz = was.vz; f.v = Math.hypot(was.vx, was.vz); f.tx = was.tx; f.tz = was.tz
  lookOn(f, way)
  return f
}
/** where one will be, each go on: along the way they're on, round its corners, at the pace they're going, to where they'll stop next; straight on, on none */
function lookOn(f: Folk, way?: Way | null) {
  const { on, x, z, vx, vz, v } = f, n = way ? way.path.length : 0
  on[0] = x; on[1] = z
  if (!way || n < 2 || v < STOOD) {
    for (let k = 1; k <= FAR_GOES; k++) { on[2 * k] = x + vx * GO_S * k; on[2 * k + 1] = z + vz * GO_S * k }
    return
  }
  const { path, back } = way
  // (the leg they're on, how far along it they are)
  let i = 1, a = way.d, len = legOf(path, 1), left = way.stop === undefined ? Infinity : Math.max(0, back ? way.d - way.stop : way.stop - way.d)
  while (i < n - 1 && a > len) { a -= len; len = legOf(path, ++i) }
  let x0 = 0, z0 = 0
  for (let k = 0; k <= FAR_GOES; k++) {
    if (k) {
      const by = Math.min(left, v * GO_S)
      left -= by
      a += back ? -by : by
      while (a > len && i < n - 1) { a -= len; len = legOf(path, ++i) }
      while (a < 0 && i > 1) { len = legOf(path, --i); a += len }
    }
    const u = len > 1e-6 ? Math.min(1, Math.max(0, a / len)) : 1, p = path[i - 1], q = path[i], px = p.x + (q.x - p.x) * u, pz = p.z + (q.z - p.z) * u
    // (as far off it as they are just now: drawn to their shoes' cubby, at the fridge)
    if (!k) { x0 = px; z0 = pz } else { on[2 * k] = x + px - x0; on[2 * k + 1] = z + pz - z0 }
  }
}
const legOf = (path: Way['path'], i: number) => Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)

/** whether one steps aside for the other: as they do for anyone, and busy only for another as busy */
const givesTo = (f: Folk, o: Folk) => f.give && (!f.busy || o.busy)

/** how soon and how near two pass each other, the first (ox, oz) further from the second than their ways have them: how far it comes to, where the first is from the second
 * then, how the first's going past the second there */
const MEET = { need: 0, x: 0, z: 0, ux: 0, uz: 0 }
function meeting(a: Folk, b: Folk, apart: number, ox: number, oz: number) {
  const p = a.on, q = b.on
  let rx = p[0] - q[0] + ox, rz = p[1] - q[1] + oz
  MEET.need = apart - Math.hypot(rx, rz); MEET.x = rx; MEET.z = rz; MEET.ux = p[2] - q[2] + ox - rx; MEET.uz = p[3] - q[3] + oz - rz
  for (let k = 0; k < GOES; k++) {
    const nx = p[2 * k + 2] - q[2 * k + 2] + ox, nz = p[2 * k + 3] - q[2 * k + 3] + oz, wx = nx - rx, wz = nz - rz, ww = wx * wx + wz * wz
    const u = ww > 1e-8 ? Math.min(1, Math.max(0, -(rx * wx + rz * wz) / ww)) : 0
    const cx = rx + wx * u, cz = rz + wz * u, need = (apart - Math.hypot(cx, cz)) * (1 - (k + u) / GOES)
    if (need > MEET.need) { MEET.need = need; MEET.x = cx; MEET.z = cz; MEET.ux = wx; MEET.uz = wz }
    rx = nx; rz = nz
  }
  return MEET.need
}

/** how far it comes to in all for the two to go by each other with `lo` on that side of `hi` (x, z), (ox, oz) of it stepped already: at any go up to `goes`; under 0, how much
 * nearer they could come that way; `now`: the sooner the more of it, as it's to be just now. (BY: at which go that is) */
function sideways(lo: Folk, hi: Folk, apart: number, x: number, z: number, ox: number, oz: number, goes: number, now: boolean) {
  const p = lo.on, q = hi.on, rr = apart * apart
  let most = -Infinity, rx = p[0] - q[0] + ox, rz = p[1] - q[1] + oz
  BY.go = 0
  for (let k = 0; k <= goes; k++) {
    const at = sideAt(rx, rz, x, z, rr, now ? k / GOES : 0)
    if (at > most) { most = at; BY.go = k }
    if (k === goes) break
    const nx = p[2 * k + 2] - q[2 * k + 2] + ox, nz = p[2 * k + 3] - q[2 * k + 3] + oz, wx = nx - rx, wz = nz - rz, ww = wx * wx + wz * wz
    // (and as they're nearest between the two)
    const u = ww > 1e-8 ? -(rx * wx + rz * wz) / ww : 0
    if (u > 0 && u < 1) { const by = sideAt(rx + wx * u, rz + wz * u, x, z, rr, now ? (k + u) / GOES : 0); if (by > most) { most = by; BY.go = k + u } }
    rx = nx; rz = nz
  }
  return most
}
const BY = { go: 0 }
/** where one will be at that go, and how they'll be going (the same one each time) */
function goingAt(f: Folk, go: number, to: Going) {
  const k = Math.min(FAR_GOES - 1, Math.floor(go)), u = go - k, on = f.on, dx = on[2 * k + 2] - on[2 * k], dz = on[2 * k + 3] - on[2 * k + 1]
  to.x = on[2 * k] + dx * u; to.z = on[2 * k + 1] + dz * u; to.vx = dx / GO_S; to.vz = dz / GO_S; to.v = Math.hypot(to.vx, to.vz)
  return to
}
const THERE: Going = { x: 0, z: 0, vx: 0, vz: 0, v: 0 }

/** that at one moment, the one (rx, rz) from the other, `late` of the time ahead away (0..1) */
function sideAt(rx: number, rz: number, x: number, z: number, rr: number, late: number) {
  const at = rx * x + rz * z, left = rr - rx * rx - rz * rz + at * at
  // (as they are across it, they're by each other wherever they are along it)
  if (left <= 0) return -Infinity
  const need = Math.sqrt(left) - at
  return need - (need > 0 ? need : BODY) * late
}

/** what passing with `lo` on that side of `hi` comes to: how far the two still have to go from how they're drawn, and as much again four times over as there's no room for
 * where they'll pass (one still in the doorway had no room either way, and whoever stood at the shoe cupboard was sent round them) */
function costOf(c: Crowd, lo: Folk, hi: Folk, apart: number, x: number, z: number, room: RoomToward) {
  const ol = lo.give ? c.off.get(lo.id) : undefined, oh = hi.give ? c.off.get(hi.id) : undefined
  const all = Math.max(0, sideways(lo, hi, apart, x, z, 0, 0, FAR_GOES, false)), go = BY.go
  const there = (givesTo(lo, hi) ? room(goingAt(lo, go, THERE), x, z) : 0) + (givesTo(hi, lo) ? room(goingAt(hi, go, THERE), -x, -z) : 0)
  COST.short = Math.max(0, all - there)
  return Math.max(0, sideways(lo, hi, apart, x, z, (ol?.x ?? 0) - (oh?.x ?? 0), (ol?.z ?? 0) - (oh?.z ?? 0), FAR_GOES, false)) + 4 * COST.short
}
const COST = { short: 0 }

/** which way `lo` steps from `hi`: across the way they're coming, to the side that's the less of a step for them as they're drawn now (one after another in the aisle, they
 * don't cross over between them) and where there's room, kept till they're by (it doesn't turn about as they pass); with no room abreast, two going the same way one
 * behind the other: whichever's ahead a step on, the other a step back (item 193) */
function sideOf(c: Crowd, lo: Folk, hi: Folk, apart: number, room: RoomToward, p: Pair) {
  const { ux, uz } = MEET, v = Math.hypot(ux, uz)
  let x = MEET.x, z = MEET.z
  p.stood = v <= 0.2 * GO_S
  p.ahead = 0
  if (!p.stood) { const q = x * -uz + z * ux < 0 ? -1 : 1; x = (-uz / v) * q; z = (ux / v) * q }
  else { const s = Math.hypot(x, z); if (s > 1e-4) { x /= s; z /= s } else { x = 1; z = 0 } }
  const there = costOf(c, lo, hi, apart, x, z, room), s1 = COST.short, other = costOf(c, lo, hi, apart, -x, -z, room), s2 = COST.short
  const turn = other < there - 1e-3
  if (turn) { x = -x; z = -z }
  if ((turn ? s2 : s1) > 1e-3) {
    const wx = lo.vx - hi.vx, wz = lo.vz - hi.vz, vx = lo.vx + hi.vx, vz = lo.vz + hi.vz, vv = Math.hypot(vx, vz)
    if (vv > 0.3 && wx * wx + wz * wz < 0.25 * vv * vv) { p.ahead = (lo.x - hi.x) * vx + (lo.z - hi.z) * vz >= 0 ? 1 : -1; x = (p.ahead * vx) / vv; z = (p.ahead * vz) / vv; p.swapped = true }
  }
  p.x = x; p.z = z
}

/**
 * A frame of it, everyone put in (addFolk): how far aside each is to be (`ax`, `az`, what's there already kept to) and, no quicker than a step, is (c.off).
 * `payer`: the one paying at the till, who keeps their place: from them straight off (item 1356: round them, one stopped out of their shoes was pushed on the till's
 * side, into them)
 */
export function stepAside(c: Crowd, step: number, room: RoomToward, keepOff: KeepOff | null = null, payer: number | null = null) {
  const { list, n, pairs } = c
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = list[i], b = list[j]
    if (!givesTo(a, b) && !givesTo(b, a)) continue
    const lo = a.id < b.id ? a : b, hi = lo === a ? b : a, rx = lo.x - hi.x, rz = lo.z - hi.z, dd = rx * rx + rz * rz, apart = Math.max(a.apart, b.apart)
    // (too far off to come near each other in that time, as far aside as they're to be: not met. Met already, they're by only as it's worked out below: forgotten here
    // as one's step aside for them had put them back on their way, they were met again the frame after, and so on, 0.27 aside and back from frame to frame, one just in
    // from the sliding door between one at the shoe cupboard and a rider waiting)
    const ox = lo.tx - hi.tx, oz = lo.tz - hi.tz, reach = apart + (a.v + b.v) * AHEAD_S + Math.hypot(ox, oz), far = dd > reach * reach
    if (far && !pairs.length) continue
    let p: Pair | undefined
    for (let k = 0; k < pairs.length; k++) if (pairs[k].lo === lo.id && pairs[k].hi === hi.id) { p = pairs[k]; break }
    if (!p) {
      if (far) continue
      // (met by their ways; or as far aside as they're to be for others: a step aside for one isn't a step into the next)
      if (meeting(lo, hi, apart, 0, 0) < SOON && ((ox === 0 && oz === 0) || meeting(lo, hi, apart, ox, oz) < SOON)) continue
      p = { lo: lo.id, hi: hi.id, x: 1, z: 0, far: -Infinity, calm: 0, f: 0, l: 0, h: 0, sx: 0, sz: 0, a: lo, b: hi, rl: 0, rh: 0, rl0: 0, rh0: 0, swapped: false, stood: false, ahead: 0, rest: 0 }
      sideOf(c, lo, hi, apart, room, p)
      pairs.push(p)
    }
    const d = Math.sqrt(dd)
    // (how the one's going past the other, the next go; how long they've been stopped by each other)
    const wx = lo.on[2] - hi.on[2] - rx, wz = lo.on[3] - hi.on[3] - rz
    p.rest = wx * wx + wz * wz < 0.04 * GO_S * GO_S ? p.rest + step : 0
    // (their ways crossed over between them, one come up from behind past the other where they stand in the aisle: the way round they are now; held the way they'd met, one was
    // kept back by the other for as long as they stood there)
    if (!p.stood && rx * p.x + rz * p.z < -CROSSED * d && wx * p.x + wz * p.z < -0.05 * GO_S) { p.stood = true; p.far = -Infinity; p.l = p.h = 0 }
    // (stood as they met, or one only just in sight, straight off each other; one of them going by after all, to a side, as any two: one stood at the sliding door was
    // pushed on in through it, 0.45, by one of the staff come into sight behind them)
    // (the way round they're drawn: by their ways they'd crossed over, drawn still each on the side they'd passed on, they were turned about and sent back through each other)
    if (p.stood) {
      if (rx * wx + rz * wz < 0 && Math.hypot(wx, wz) > 0.2 * GO_S && meeting(lo, hi, apart, 0, 0) >= SOON) { sideOf(c, lo, hi, apart, room, p); p.far = -Infinity; p.l = p.h = 0 }
      else {
        const ol = lo.give ? c.off.get(lo.id) : undefined, oh = hi.give ? c.off.get(hi.id) : undefined, qx = rx + (ol?.x ?? 0) - (oh?.x ?? 0), qz = rz + (ol?.z ?? 0) - (oh?.z ?? 0), q = Math.hypot(qx, qz)
        if (q > 1e-4) { p.x = qx / q; p.z = qz / q }
      }
    }
    // (one behind the other, and the one ahead coming back: as any two. Kept behind them, the other was sent back all the way they'd come, into the next)
    if (p.ahead) {
      const a = p.ahead > 0 ? lo : hi
      if (a.vx * p.x * p.ahead + a.vz * p.z * p.ahead < -0.2) { meeting(lo, hi, apart, 0, 0); p.swapped = false; sideOf(c, lo, hi, apart, room, p); p.far = -Infinity; p.l = p.h = 0 }
    }
    // (item 1393: past one of the staff on their way in or out, who steps aside too: on the side of them they're on as the two are now, if there's room that way: kept
    // to the side they'd first have passed on, the two stepped aside the same way, and into each other)
    if (lo.trip !== hi.trip) {
      const g = lo.trip ? hi : lo, t = g === lo ? hi : lo
      if (givesTo(g, t) && g.v > 0.2) {
        const nx = g.vz / g.v, nz = -g.vx / g.v, across = (g.x - t.x) * nx + (g.z - t.z) * nz, sg = Math.sign(across)
        if (Math.abs(across) > TRIP_ACROSS && room(g, nx * sg, nz * sg) > Math.min(Math.max(0, p.far), 0.1)) { const s = g === lo ? sg : -sg; p.x = nx * s; p.z = nz * s; p.swapped = true }
      }
    }
    // (one of them turned a corner, or stopped where it wasn't seen yet: the other side after all, if they aren't abreast)
    if (!p.swapped && d > apart) {
      const here = costOf(c, lo, hi, apart, p.x, p.z, room)
      if (here > SWAP && costOf(c, lo, hi, apart, -p.x, -p.z, room) < here - SWAP) { p.x = -p.x; p.z = -p.z; p.far = -Infinity; p.l = p.h = 0; p.swapped = true }
    }
    let sx = p.x, sz = p.z
    // (item 1406: by one at the bar only behind them, away from it: with no room that way, by the cats' stand, they were sent round on the bar's side, into them)
    if (hi.barX || hi.barZ) { sx = -hi.barX; sz = -hi.barZ } else if (lo.barX || lo.barZ) { sx = lo.barX; sz = lo.barZ }
    if (payer !== null && d > 1e-4 && (lo.id === payer || hi.id === payer)) { sx = rx / d; sz = rz / d }
    let need = sideways(lo, hi, apart, sx, sz, 0, 0, GOES, true)
    // (two stood, straight off each other the way round they're drawn: as far apart that way as they're to be, wherever else either's stepped for others. Turned a good
    // way round from how their ways have them, by one's step aside for a third, it came to nothing at all, and one stood at the shoe cupboard was sent on into a takeaway
    // waiting there, 0.10 apart)
    if (p.stood && sx === p.x && sz === p.z) need = Math.max(need, apart - rx * sx - rz * sz)
    // (stopped by each other where it's a good deal less straight off each other, the way round they're drawn: that. One coming up, thought to go by, stopped short)
    if (!p.stood && p.rest > CALM_S && sx === p.x && sz === p.z && need > apart - d + LESS && (rx + ox) * rx + (rz + oz) * rz > 0) {
      p.stood = true; p.far = -Infinity; p.l = p.h = 0
      sx = p.x = rx / d; sz = p.z = rz / d
      need = apart - d
    }
    // (still in it: by their ways; or nearer than that if it weren't for this, as the others have them)
    if (need > 0 || need > ox * sx + oz * sz - p.l - p.h) p.calm = 0
    else {
      p.calm += step
      // (by: further and further apart, or nothing in it for a while)
      if (rx * (lo.vx - hi.vx) + rz * (lo.vz - hi.vz) > 0.15 * d || p.calm > CALM_S) continue
    }
    p.f = c.f
    // (kept at the most it's come to as they pass; stopped by each other there, as far as it takes now)
    if (need > p.far || p.rest > CALM_S) p.far = Math.min(MOST, need)
    p.sx = sx; p.sz = sz; p.a = lo; p.b = hi
    p.rl0 = givesTo(lo, hi) ? room(lo, sx, sz) : 0; p.rh0 = givesTo(hi, lo) ? room(hi, -sx, -sz) : 0
    // (item 1494: one let up to what stands there, as far as they are)
    p.rl = lo.squeeze > 0 && givesTo(lo, hi) ? room(lo, sx, sz, lo.squeeze) : p.rl0; p.rh = hi.squeeze > 0 && givesTo(hi, lo) ? room(hi, -sx, -sz, hi.squeeze) : p.rh0
  }
  // (those by each other, or gone, forgotten)
  let m = 0
  for (let k = 0; k < pairs.length; k++) if (pairs[k].f === c.f) pairs[m++] = pairs[k]
  pairs.length = m
  settle(pairs)
  // (item 1494: two still nearer than they're to be, with no more room either way as ever: the one there's room for up against what stands by them is let up to it with
  // their body, their hands drawn in; and one let up to it already, still nearer it than they'd be let, kept so)
  for (let k = 0; k < pairs.length; k++) {
    const p = pairs[k], { a, b, sx, sz } = p, al = a.ax * sx + a.az * sz, bl = -b.ax * sx - b.az * sz, short = p.far - al - bl > SHORT
    if (givesTo(a, b) && ((a.squeeze > 0 && al > p.rl0 + SHORT / 4) || (short && room(a, sx, sz, 1) > p.rl0 + SHORT))) squeezeOn(c, a.id)
    if (givesTo(b, a) && ((b.squeeze > 0 && bl > p.rh0 + SHORT / 4) || (short && room(b, -sx, -sz, 1) > p.rh0 + SHORT))) squeezeOn(c, b.id)
  }
  for (let i = 0; i < n; i++) {
    const w = list[i]
    if (keepOff && w.give) keepOff(w)
    let off = c.off.get(w.id)
    if (!off) {
      if (w.ax === 0 && w.az === 0) continue
      c.off.set(w.id, (off = { x: 0, z: 0, vx: 0, vz: 0, moved: 0, f: 0, stay: 0 }))
    }
    off.f = c.f; off.moved = 0
    // (stood waiting, once aside they stay aside a while after the other's by, and only then come back (STAY_S): with one after another coming by, the staff in through
    // the door as the shop opened or those going by the queue for the till, they came back for each and went out again for the next, the first customer at the door's
    // outer stop four times in four seconds. Not the other way, nor further than they're to be: that they take as ever; going on again, they come back as they go)
    if (w.give && !w.busy && w.v < STOOD) {
      const o2 = off.x * off.x + off.z * off.z, t2 = w.ax * w.ax + w.az * w.az
      if (t2 > 1e-8 && t2 >= o2 * 0.98) off.stay = STAY_S
      else if (off.stay > 0 && o2 > 1e-8 && w.ax * off.x + w.az * off.z >= 0) {
        off.stay -= step
        w.ax = off.x; w.az = off.z
        if (keepOff) keepOff(w)
      }
    } else off.stay = 0
    const tx = w.ax - off.x, tz = w.az - off.z, t = Math.hypot(tx, tz)
    if (t < 1e-4 && Math.hypot(off.vx, off.vz) < 0.1) { off.x = w.ax; off.z = w.az; off.vx = off.vz = 0; if (w.ax === 0 && w.az === 0) c.off.delete(w.id); continue }
    if (step <= 0) continue
    // (no faster than they can still stop there from, a frame at a time)
    const out = w.ax * off.x + w.az * off.z >= off.x * off.x + off.z * off.z, a = TURN_A * step
    const v = Math.min(out ? ASIDE_V : BACK_V, Math.sqrt(a * a + 2 * TURN_A * t) - a, t / step)
    const gx = (t > 1e-6 ? (tx / t) * v : 0) - off.vx, gz = (t > 1e-6 ? (tz / t) * v : 0) - off.vz, g = Math.hypot(gx, gz), k = g > TURN_A * step ? (TURN_A * step) / g : 1
    off.vx += gx * k; off.vz += gz * k
    const nx = off.x + off.vx * step, nz = off.z + off.vz * step
    // (never past where they're to be: going on past it as they stopped, they went a few millimetres into the wall or the shoe cupboard there)
    if ((w.ax - nx) * tx + (w.az - nz) * tz < 0) { off.moved = t; off.x = w.ax; off.z = w.az; off.vx = off.vz = 0; continue }
    off.x = nx; off.z = nz
    off.moved = Math.hypot(off.vx, off.vz) * step
  }
  for (let i = 0; i < n; i++) { const w = list[i], was = c.was.get(w.id); if (was) { was.tx = w.ax; was.tz = w.az } }
  // (those gone, or into a toilet's stall, forgotten: out of it, they're stood where they come out and set off from there)
  FORGET.f = c.f
  c.off.forEach(forget)
  c.was.forEach(forget)
  // (item 1494: further into it or out of it, as their hands are drawn in or let out; gone, out of it)
  SQUEEZED.f = c.f; SQUEEZED.step = step
  c.squeeze.forEach(squeezeStep)
}
/** (one function for it, not one made each frame) */
const FORGET = { f: 0 }
const forget = (o: { f: number }, id: number, m: Map<number, { f: number }>) => { if (o.f !== FORGET.f) m.delete(id) }
/** (item 1494) one let up to what stands by them: how far, how long it's still to be (s), the frame it last came to it, the frame it first did */
type Squeezed = { k: number; left: number; f: number; n: number }
/** one let up to it from now (in from the next frame on, as their hands are drawn in) */
function squeezeOn(c: Crowd, id: number) {
  const e = c.squeeze.get(id)
  if (e) { e.left = TIGHT_S; e.f = c.f } else c.squeeze.set(id, { k: 0, left: TIGHT_S, f: c.f, n: c.f })
}
const SQUEEZED = { f: 0, step: 0 }
/** a frame of it: in further while it still comes to it; as far as they are for TIGHT_S after it last did; then out of it, and forgotten once out */
function squeezeStep(e: Squeezed, id: number, m: Map<number, Squeezed>) {
  if (e.f === SQUEEZED.f) { if (e.n !== SQUEEZED.f) e.k = Math.min(1, e.k + SQUEEZED.step / SQUEEZE_S); return }
  e.left -= SQUEEZED.step
  if (e.left > 0) return
  e.k -= SQUEEZED.step / SQUEEZE_S
  if (e.k <= 0) m.delete(id)
}

/**
 * Everyone's step aside settled among them, so each two who've met are as far apart as it's come to, and no one further aside than that takes: two coming by on one side
 * of them aren't stepped aside for twice, three come to one place stand in a row. Two walking, half of it each; one into someone who keeps their place, all of it, round
 * them; one with no more room that way goes only as far as there is, and the other takes the rest, if there's room for them (item 193)
 */
function settle(pairs: Pair[]) {
  for (const p of pairs) {
    const { a, b, sx, sz } = p
    a.ax += sx * p.l; a.az += sz * p.l; b.ax -= sx * p.h; b.az -= sz * p.h
  }
  for (let r = 0; r < ROUNDS; r++) for (const p of pairs) {
    const { a, b, sx, sz } = p, far = p.far + SOFT * Math.max(0, p.far)
    let al = a.ax * sx + a.az * sz, bl = -b.ax * sx - b.az * sz, dl = 0, dh = 0
    // (no further than there's room)
    if (al > p.rl) dl = -Math.min(p.l, al - p.rl)
    if (bl > p.rh) dh = -Math.min(p.h, bl - p.rh)
    al += dl; bl += dh
    const ga = givesTo(a, b), gb = givesTo(b, a), more = far - al - bl - SOFT * (p.l + dl + p.h + dh), half = ga && gb ? more / 2 : more
    let ml = ga ? half : 0, mh = gb ? half : 0
    if (more > 0) {
      const tl = Math.max(0, p.rl - al), th = Math.max(0, p.rh - bl), sl = Math.max(0, ml - tl), sh = Math.max(0, mh - th)
      ml = Math.min(tl, ml + (ga ? sh : 0)); mh = Math.min(th, mh + (gb ? sl : 0))
    } else {
      const sl = Math.min(0, ml + p.l + dl), sh = Math.min(0, mh + p.h + dh)
      ml = Math.max(-p.l - dl, ml + sh); mh = Math.max(-p.h - dh, mh + sl)
    }
    dl += ml; dh += mh
    p.l += dl; p.h += dh
    a.ax += sx * dl; a.az += sz * dl; b.ax -= sx * dh; b.az -= sz * dh
  }
}
