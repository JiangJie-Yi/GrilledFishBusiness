// The floor swept and mopped with long tools (item 1710, the owner's 「增加等身高的掃把與拖把。」: the hand broom and the little dustpan read as
// palm-sized toys from over the room): a long broom and a long-handled dustpan stood up against the stock room's end wall, a mop standing
// in its bucket beside them. Broken glass swept up into the dustpan with the broom, stood (a little bent); what was spilt with it mopped up
// after, the set taken back and the mop brought out; after closing the aisle swept along every place's stretch and then mopped. Where the
// mop's been the boards stay wet and shiny a while, drying in from their edges. Pure: the sweep's and the mop's strokes, the mop wrung, the
// wet patches left and how far they've dried.

/** the floor's figures' cleaning strokes, in their own upright frame (the floor at y 0, forward +z, their right +x; a figure ~1 tall) */
export type Pt = { x: number; y: number; z: number }

/**
 * Sweeping with the long broom, stood a little bent (seconds `t` in): the broom's foot swept across the floor before them from their right
 * toward the dustpan stood at their left front, quick in toward it and slow back out (a flick, as one sweeps), a little lift off the floor as
 * it goes back; `beat` 0..1 how far through a stroke
 */
export const SWEEP_STROKE = { period: 0.9, from: 0.15, to: -0.1, at: 0.5, lift: 0.025 }
export function sweepStroke(t: number, out: Pt): Pt & { beat: number } {
  const S = SWEEP_STROKE
  const beat = (((t / S.period) % 1) + 1) % 1
  // (in toward the pan over the first 40% (eased), back out over the rest)
  const k = beat < 0.4 ? ease(beat / 0.4) : 1 - ease((beat - 0.4) / 0.6)
  out.x = S.from + (S.to - S.from) * k
  out.y = beat < 0.4 ? 0 : S.lift * Math.sin(((beat - 0.4) / 0.6) * Math.PI)
  out.z = S.at + 0.04 * Math.sin(beat * Math.PI * 2)
  return Object.assign(out, { beat })
}

/**
 * Mopping (seconds `t` in): the mop's head pushed and pulled over the floor before them in a figure eight (∞: across from side to side,
 * in and out twice for each time across), as mops are worked; it never leaves the floor
 */
export const MOP_STROKE = { period: 1.6, half: 0.2, at: 0.5, reach: 0.06 }
export function mopStroke(t: number, out: Pt): Pt {
  const M = MOP_STROKE, a = (t / M.period) * Math.PI * 2
  out.x = M.half * Math.sin(a)
  out.y = 0
  out.z = M.at + M.reach * Math.sin(2 * a)
  return out
}

/** how long a spill's drink takes to mop up, and a place's stretch of the aisle after closing */
export const MOP_S = 4.5, MOP_STRETCH_S = 3.2
/**
 * The mop wrung out in its bucket's wringer (seconds `t` in, WRING_S in all): its head pushed down into the wringer, the lever pressed down
 * and let up three times, the mop lifted out; `press` 0..1 how far the lever's down, `dip` how far the mop's head is down in it (0..1)
 */
export const WRING_S = 2.6
export function wringAt(t: number): { press: number; dip: number } {
  if (t <= 0 || t >= WRING_S) return { press: 0, dip: 0 }
  // (in over the first 0.35 s, out over the last 0.35)
  const dip = Math.min(1, t / 0.35, (WRING_S - t) / 0.35)
  const u = (t - 0.35) / (WRING_S - 0.7)
  const press = u <= 0 || u >= 1 ? 0 : Math.pow(Math.sin(u * Math.PI * 3), 2)
  return { press, dip }
}

/** a wet patch the mop's left on the floor (the world's: x, z, its radius r, when it was left in seconds) */
export type Wet = { x: number; z: number; r: number; at: number }
/** how long the boards take to dry (seconds), how far apart the patches are laid as the mop goes, and how many are kept at most */
export const DRY_S = 90, WET_GAP = 0.05, WET_MOST = 192
/** how wet a patch is `age` seconds after it was left (1 just mopped, 0 dry): it stays wet a while and dries faster toward the end */
export function wetness(age: number): number {
  if (age <= 0) return 1
  if (age >= DRY_S) return 0
  const u = age / DRY_S
  return 1 - u * u
}
/** a patch's radius as it dries: from its edges in (what's left of it the wettest middle), gone when dry */
export const wetRadius = (w: Wet, now: number) => w.r * Math.sqrt(wetness(now - w.at))
/**
 * A patch left where the mop's head is (the world's x, z, at `now`), unless one still wet lies under it (nearer than WET_GAP, or most of its
 * size): that one laid just now, nothing; laid a while ago (the mop back over it), wet again from now (its time reset, moved last) rather
 * than another laid on it: drawn see-through, patches laid over each other added up to near black where the mop went over a spot twice.
 * The dried ones dropped, the oldest let go past WET_MOST. Returns the list (the same one, changed)
 */
export function leaveWet(list: Wet[], x: number, z: number, r: number, now: number): Wet[] {
  for (let i = list.length - 1; i >= 0; i--) if (now - list[i].at >= DRY_S) list.splice(i, 1)
  const near = Math.max(WET_GAP, r * 0.85)
  for (let i = list.length - 1; i >= 0; i--) {
    const w = list[i]
    if (Math.hypot(w.x - x, w.z - z) >= near) continue
    if (now - w.at >= 1) { list.splice(i, 1); w.at = now; list.push(w) }
    return list
  }
  if (list.length >= WET_MOST) list.shift()
  list.push({ x, z, r, at: now })
  return list
}

/**
 * After closing: who mops the aisle, of the floor's staff finishing their sweep with it not mopped yet: the first to put their broom and
 * pan back while the mop's in its bucket (one mop: whoever comes back after only puts theirs back and goes)
 */
export const takesMop = (mopOut: boolean, mopped: boolean) => !mopOut && !mopped

function ease(u: number) {
  const k = Math.min(1, Math.max(0, u))
  return k * k * (3 - 2 * k)
}
