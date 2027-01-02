/**
 * (item 1510) Two of the staff stepping aside for each other as they pass: GuestBar3D's headOnStep (item 1133, its seventh batch; items 1393
 * and 1491) lifted out, to be shared with the stock keeper (guestbar/stocker) and tested (tests/bdd/head-on.test.ts).
 *
 * One walking at another on their line (within `r` across, the other `ahead` ahead at most, going the other way), or one stood on their way
 * (`stoodAhead` ahead at most, moving under `stoodV` a second), steps aside from them till they're `back` by: a body's width between the two
 * (`r`; `barApart` by one at the bar), half of it if the other steps aside too; to the side they'll pass on as they first met (away from
 * them; dead on, their own right; for one who won't step aside, whichever side has the room), as far as there's room (in the kitchen,
 * roomAt; out on the floor, aisleRoom and `most`); less near either end of their way; eased at `pastV`.
 *
 * (Item 1538) In the kitchen, as far as there's room found out from where they are (roomTo), not the step halved till there's room at it:
 * with `r` a drawn head across (0.5, GuestBar3D's HEAD_R since item 1531), halving it gave less room than the body's width had (0.36: 0.18)
 * by some of what stands there (0.18 to 0.25 of room, 0.125; 0.09 to 0.125, 0.0625), and could step them across what stood in the way to
 * the room past it; and dead on, by one who won't step aside, the side with the more room (the first side wanting the whole of it, they
 * took the other, with less).
 *
 * Pure: the caller keeps the state (HeadState: its maps kept from frame to frame) and says where there's room (HeadRoom). Nothing made as
 * they walk but a side's note as two first meet. The bar's frame (metres, seconds), on the floor (x, z).
 */

/** a point or a direction on the floor */
export interface Flat { x: number; z: number }
/** one of those a walker steps aside for this frame: where their way has them, how they're going, whether they step aside too, whether
 * they're on their way in or out (item 1393: passBy's, stepping aside as it sees fit), whether stood at the bar */
export interface HeadOther { key: number; x: number; z: number; vx: number; vz: number; steps: boolean; trip: boolean; bar: boolean }
/** the side one took for another (a direction on the floor) and the frame it was last kept */
export interface HeadSide { x: number; z: number; at: number }
export interface HeadState {
  /** this frame's count */
  tick: number
  /** each one's step aside as it is (eased), by their key */
  off: Map<number, Flat>
  /** the frame each last stepped aside (or was ready to) for those coming at them */
  stepped: Map<number, number>
  /** the frame each last stood waiting at one of the bar's gates (item 1491) */
  waits: Map<number, number>
  /** the side each took for whom (sideKey) */
  side: Map<number, HeadSide>
  /** those to step aside for this frame: the first `n` */
  others: readonly HeadOther[]
  n: number
}
/** where there's room to step to */
export interface HeadRoom {
  /** whether (x, z) is in the kitchen (stepping there as far as roomAt lets them) */
  inKitchen(x: number, z: number): boolean
  /** whether one can stand at (x, z) in the kitchen, clear of what stands on its floor */
  roomAt(x: number, z: number): boolean
  /** how far one can step that way (sx, sz) from (x, z) out on the floor (Infinity: nothing that way) */
  aisleRoom(x: number, z: number, sx: number, sz: number): number
}
/** the measures (GuestBar3D's HEAD_..., PAST_V, PAST_END, FOLLOW_SAME, TRIP_ACROSS; barWipe's BAR_APART) */
export interface HeadTune { r: number; barApart: number; ahead: number; back: number; stoodAhead: number; stoodV: number; most: number; followSame: number; tripAcross: number; pastV: number; pastEnd: number }

/** (item 1538) a step out from where they are, looking for room in the kitchen */
const ROOM_STEP = 0.05
/** (item 1829) how fast they're back on their way by its end at the most (metres a second) */
const BACK_V = 3.4
/**
 * (item 1538) How far one at (px, pz) in the kitchen can step that way (sx, sz, a unit direction), `need` at the most: out from where they
 * are a ROOM_STEP at a time to the first spot without room (not across what stands in the way), then twice halfway back toward the last
 * with room. Stood where there's no room already (their way that near something), as before: `need` halved till there's room at it. Under
 * 2 cm, none.
 */
export function roomTo(room: HeadRoom, px: number, pz: number, sx: number, sz: number, need: number) {
  if (!(need > 0)) return 0
  if (!room.roomAt(px, pz)) {
    let k = need
    while (k > 0.02 && !room.roomAt(px + sx * k, pz + sz * k)) k *= 0.5
    return k <= 0.02 ? 0 : k
  }
  let ok = 0
  for (let s = Math.min(ROOM_STEP, need); ; s = Math.min(s + ROOM_STEP, need)) {
    if (!room.roomAt(px + sx * s, pz + sz * s)) {
      let hi = s
      for (let i = 0; i < 2; i++) { const m = (ok + hi) / 2; if (room.roomAt(px + sx * m, pz + sz * m)) ok = m; else hi = m }
      break
    }
    ok = s
    if (s >= need) break
  }
  return ok <= 0.02 ? 0 : ok
}

/** the key a side's kept under: `me`'s for `them` */
export const sideKey = (me: number, them: number) => (me + 2) * 1e9 + them + 2
/** no step aside (read only) */
export const HEAD_NONE: Readonly<Flat> = Object.freeze({ x: 0, z: 0 })

/**
 * (item 2045) No faster than a brisk walk: of what's between where they were drawn the frame before and where their way and their step aside have them now (`far`), the share gone this frame;
 * `walk`, what they walk in it. Back onto their way over the last of it (BACK_V) while going on along it as well, the cook plating went 0.36 in a frame, at twice their walk, some seven times a
 * night by the hearth's corner. What's not gone is taken back of their time on the way (GuestBar3D's walk of theirs). LEAPS or more: no step of theirs, somebody else from this frame on
 * (item 2046: 0.7 at first: a step aside let go of in a slow frame, 0.71 on in it, wasn't taken for theirs)
 */
export const BRISK = 1.3
const LEAPS = 1.5
export const brisk = (far: number, walk: number) => (far > walk * BRISK && far < LEAPS ? (walk * BRISK) / far : 1)

/**
 * `me`'s step aside at `p` (where their way has them) going `dir` (a unit direction), `d` along a way `len` long, `step` seconds since the
 * frame before: eased, the offset to add to `p` (kept in st.off; HEAD_NONE at the end of their way). `on`: the dev switch (STAFF_PASS).
 * `waiting`: stood waiting at one of the bar's gates for those coming through it (gateHold): the whole of it, however near either end of
 * their way, and not half (item 1491); with `gateWait` (GATE_SWITCH.wait), one of the two waiting so: to the other side from the one the
 * other's taken already, if it has. `kitchenOnly` (item 1510, the stock keeper): stepping aside only in the kitchen, where roomAt knows what
 * stands on its floor (nothing says where there's room about the stock room and the shop's other rooms); elsewhere easing back onto their
 * way, and not marked as stepping aside, so the others there step aside for them in full
 */
export function headOnStep(st: HeadState, room: HeadRoom, t: HeadTune, on: boolean, p: Flat, dir: Flat, d: number, len: number, me: number, step: number,
  waiting = false, gateWait = false, kitchenOnly = false): Readonly<Flat> {
  let off = st.off.get(me)
  if (!off) { off = { x: 0, z: 0 }; st.off.set(me, off) }
  if (d >= len) { off.x = 0; off.z = 0; return HEAD_NONE }
  const ht = st.tick, inK = room.inKitchen(p.x, p.z), may = !kitchenOnly || inK
  if (may) st.stepped.set(me, ht)
  if (waiting) st.waits.set(me, ht)
  let wx = 0, wz = 0, want = 0
  // (item 1491: stood waiting at one of the bar's gates, the whole of their step aside however near where they set off (by the first gate
  // the server's place is 1.71 in from its line, a step behind where they wait, 1.5) and not halved for one coming who'd step aside too
  // (who may be near the end of their own way, stepping little): the second cook in from a round of the floor went through a server
  // waiting there to go out, 8 cm between their middles; waiting to go out himself, he stood 32 cm from the server stood at his place)
  const fade = waiting ? 1 : Math.min(1, Math.max(0, (len - d - 0.05) / t.pastEnd), Math.max(0, d / t.pastEnd))
  if (on && may && fade > 0) {
    const nx = dir.z, nz = -dir.x
    for (let i = 0; i < st.n; i++) {
      const o = st.others[i], k = o.key
      if (k === me) continue
      const rx = o.x - p.x, rz = o.z - p.z, along = rx * dir.x + rz * dir.z, across = rx * nx + rz * nz, apart = o.bar ? t.barApart : t.r
      if (Math.abs(across) >= apart || along <= -t.back) continue
      // (walking at them, or stood (a server at a seat, the plater at their station): not one going the same way (the one behind keeps
      // back: followHold), nor across and off)
      const stood = o.bar || o.vx * o.vx + o.vz * o.vz < t.stoodV * t.stoodV
      if (!stood && o.vx * dir.x + o.vz * dir.z > -t.followSame) continue
      if (along > (stood ? t.stoodAhead : t.ahead)) continue
      // (half of it each when they step aside too: walking at them, and stepping aside so this frame or the last)
      const both = !waiting && o.steps && !stood && (st.stepped.get(k) ?? -9) >= ht - 1
      const need = (apart - Math.abs(across)) * (both ? 0.5 : 1) * fade
      const key = sideKey(me, k)
      let side = st.side.get(key)
      if (!side || side.at < ht - 2) {
        // (away from them; dead on, their own right (-n: they face +dir), or by one who won't step aside, whichever side has the room)
        let sg = across > 0.02 ? -1 : across < -0.02 ? 1 : -1
        // (item 1538: the side with the more room, the first side as it is if no less)
        if (!both && Math.abs(across) <= 0.02 && inK && roomTo(room, p.x, p.z, -nx * sg, -nz * sg, need) > roomTo(room, p.x, p.z, nx * sg, nz * sg, need)) sg = -sg
        // (item 1491: one of the two stood waiting at a gate, and the other's taken its side for this one already: the other way round from
        // that. They took them at different moments: the one waiting saw the other coming while still a little to one side and stepped away
        // from that, the other, dead on by the time it was near enough to the one stood there, to its own right, the same way, and walked
        // into the one waiting there, 1.5 cm between their middles (tests/e2e/_gatewait1491.mjs outside git))
        // (item 1510: and the two of them stepping aside for each other, the same: each takes its side as it first sees the other, and one
        // coming round a corner at the other, still turned off their line, saw them first on the side away from which the other had stepped
        // already: away from each other was the same way for the two, and they met on it, the server and the second cook out on the floor
        // 2.3 cm between their middles, 2.5 m out from the first gate (tests/e2e/_gatewait1491.mjs); tests/bdd/head-on's corner, 5.4 cm)
        const theirs = both || (gateWait && (waiting || (st.waits.get(k) ?? -9) >= ht - 1)) ? st.side.get(sideKey(k, me)) : undefined
        if (theirs && theirs.at >= ht - 1) sg = nx * theirs.x + nz * theirs.z > 0 ? -1 : 1
        side = { x: nx * sg, z: nz * sg, at: ht }
        st.side.set(key, side)
      }
      side.at = ht
      // (item 1393: past one of them on their way in or out, who steps aside too: on the side they're on as the two are now)
      if (o.trip && Math.abs(across) > t.tripAcross) { const sg = across > 0 ? -1 : 1; side.x = nx * sg; side.z = nz * sg }
      let k2 = need
      if (inK) k2 = roomTo(room, p.x, p.z, side.x, side.z, need)
      else k2 = Math.min(k2, room.aisleRoom(p.x, p.z, side.x, side.z), t.most)
      if (k2 <= want) continue
      want = k2; wx = side.x * k2; wz = side.z * k2
    }
  }
  // (item 1829: over the last of their way no further out than there's way left to come back in, sooner than `pastV` if need be: what was left of it went
  // in their last frame, 15 cm across)
  const over = waiting ? 0 : Math.hypot(off.x, off.z) - (Math.max(0, len - d - 0.05) / t.pastEnd) * t.r
  const tx = wx - off.x, tz = wz - off.z, tt = Math.hypot(tx, tz), most = Math.max(t.pastV * step, Math.min(over, BACK_V * step)), f = tt > most ? most / tt : 1
  off.x += tx * f; off.z += tz * f
  return off
}
