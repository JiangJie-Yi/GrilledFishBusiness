// The two drawers of the stand under the till's tablet, the shop's spare money in them (item 1399, the owner's 「抽屜裡塞滿錢，作為備用金」「然後抽屜增加鎖孔」),
// and the one key that locks them both (item 1589, the owner's 「統一由這支開啟或鎖這兩個抽屜」): it hangs on the owner's key ring on the stand's
// side with the shop's other keys, a step at a time. Both drawers are locked as the shop's left; one's opened by the key put in its lock and
// turned, and only then pulled out; shut, it's pushed in, the key turned back and taken out (a lock gives its key up only locked). One key, so
// one drawer open at a time. Item 1637 (the owner's 「這個鑰匙的用法，應是用拖曳的方式。」「像是拖曳老闆或貓那樣」「接觸到物件在觸發」): the player
// takes the ring in hand and drags it; the key goes into whichever lock it's touched to (unlocked, the drawer pulled out, the ring left
// hanging from it), comes out of one it's dragged away from (the drawer shut and locked first), and let go anywhere else goes back onto its
// hook. A click on a locked drawer no longer sends for the key; whoever's at the till still has it fetched (wanted: item 1503).

/** a drawer: out (or on its way), and locked (the bolt across; only ever while it's in) */
export type StandDrawer = { readonly out: boolean; readonly locked: boolean }
/** where the key is: on its ring on its hook on the stand's side, in the player's hand (the ring dragged by the pointer, item 1637), or in
 * drawer 0's (the notes', the left) or drawer 1's (the coins') lock */
export type KeyAt = 'ring' | 'hand' | 0 | 1
/** both drawers and their key */
export type StandLocks = { readonly drawers: readonly [StandDrawer, StandDrawer]; readonly key: KeyAt }
/** the drawer wanted open (one at a time), or none */
export type DrawerWant = 0 | 1 | null
/**
 * One thing done, in its turn: the key fetched off its hook and put in a drawer's lock (whoever's at the till), turned to open it, the drawer
 * pulled out; the drawer pushed in, the key turned back to lock it, taken out and hung on its hook again, or carried straight to the other
 * drawer's lock. And by hand (item 1637): the ring taken off its hook into the hand (take) or put back on it from wherever it's let go (stow),
 * the key put into the lock it's touched to (insert) or drawn out of one into the hand (draw).
 */
export type KeyStep =
  | { readonly do: 'fetch' | 'unlock' | 'pull' | 'push' | 'lock' | 'hang' | 'insert' | 'draw'; readonly drawer: 0 | 1 }
  | { readonly do: 'carry'; readonly drawer: 0 | 1; readonly to: 0 | 1 }
  | { readonly do: 'take' | 'stow'; readonly drawer: null }

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export const LOCKED: StandDrawer = { out: false, locked: true }
/** as the shop's left each night, and as the game starts: both locked, the key on its ring */
export const LOCKS_START: StandLocks = { drawers: [LOCKED, LOCKED], key: 'ring' }

/** how long each step takes (s): the key off its hook to a lock and in (or out and back, or across), a quarter turn; a drawer's pull or push
 * is given at once (it slides on by itself, as it always has); by hand, the ring lifted off its hook, put back on it from where it's let go,
 * the key slid into the lock it's touched to (lined up, then in) and drawn out of one */
export const KEY_STEP_S: Readonly<Record<KeyStep['do'], number>> = { fetch: 0.7, carry: 0.6, hang: 0.75, unlock: 0.26, lock: 0.24, pull: 0, push: 0,
  take: 0.22, stow: 0.6, insert: 0.22, draw: 0.24 }

// (the steps made once: a step's asked for every frame, and the same one is the same object)
const STEPS = {
  fetch: [{ do: 'fetch', drawer: 0 }, { do: 'fetch', drawer: 1 }],
  unlock: [{ do: 'unlock', drawer: 0 }, { do: 'unlock', drawer: 1 }],
  pull: [{ do: 'pull', drawer: 0 }, { do: 'pull', drawer: 1 }],
  push: [{ do: 'push', drawer: 0 }, { do: 'push', drawer: 1 }],
  lock: [{ do: 'lock', drawer: 0 }, { do: 'lock', drawer: 1 }],
  hang: [{ do: 'hang', drawer: 0 }, { do: 'hang', drawer: 1 }],
  insert: [{ do: 'insert', drawer: 0 }, { do: 'insert', drawer: 1 }],
  draw: [{ do: 'draw', drawer: 0 }, { do: 'draw', drawer: 1 }],
} as const satisfies Record<Exclude<KeyStep['do'], 'carry' | 'take' | 'stow'>, readonly [KeyStep, KeyStep]>
const CARRY: readonly [KeyStep, KeyStep] = [{ do: 'carry', drawer: 0, to: 1 }, { do: 'carry', drawer: 1, to: 0 }]
const TAKE: KeyStep = { do: 'take', drawer: null }, STOW: KeyStep = { do: 'stow', drawer: null }

/**
 * The next step toward `want` (the drawer to have open, or none), or null once it's so. `hand`: the ring's held (item 1637): no drawer's to
 * stay open (the key's coming away from it), the key's to come to the hand, out of its lock (its drawer shut and locked first) or off its
 * hook. In the hand and let go of, it goes back onto its hook; it goes into a lock only as it's touched to one (touchLock), never by itself.
 * (item 1639) `ready`: the drawer kept unlocked through the shift with the key left in it (the coins', opened by the cashier as the shop
 * opens): with none wanted open, the key goes to it and turns, and the drawer stays shut and unlocked; another wanted, it's locked first
 * (a lock gives its key up only locked), and once that one's shut and locked again the key comes back to it
 */
export function nextKeyStep(s: StandLocks, want: DrawerWant, hand = false, ready: DrawerWant = null): KeyStep | null {
  const w = hand ? null : want
  const r = hand || w !== null ? null : ready
  // (one that's out and not wanted: pushed in first; the key's in it)
  for (const k of [0, 1] as const) if (s.drawers[k].out && w !== k) return STEPS.push[k]
  const key = s.key
  if (key === 'ring') return hand ? TAKE : w !== null ? STEPS.fetch[w] : r !== null ? STEPS.fetch[r] : null
  if (key === 'hand') return hand ? null : STOW
  const d = s.drawers[key]
  if (w === key) return d.locked ? STEPS.unlock[key] : d.out ? null : STEPS.pull[key]
  if (r === key) return d.locked ? STEPS.unlock[key] : null
  // (not wanted open: locked again before the key comes out)
  if (!d.locked) return STEPS.lock[key]
  return hand ? STEPS.draw[key] : w === null && r === null ? STEPS.hang[key] : CARRY[key]
}

/** what a step leaves (a step that can't be done as things are leaves them as they are) */
export function doKeyStep(s: StandLocks, step: KeyStep): StandLocks {
  if (step.drawer === null) {
    if (step.do === 'take') return s.key === 'ring' ? { drawers: s.drawers, key: 'hand' } : s
    return s.key === 'hand' ? { drawers: s.drawers, key: 'ring' } : s
  }
  const k = step.drawer, d = s.drawers[k]
  const set = (n: StandDrawer): StandLocks => ({ drawers: k ? [s.drawers[0], n] : [n, s.drawers[1]], key: s.key })
  switch (step.do) {
    case 'fetch': return s.key === 'ring' ? { drawers: s.drawers, key: k } : s
    case 'insert': return s.key === 'hand' && !d.out ? { drawers: s.drawers, key: k } : s
    case 'unlock': return s.key === k && d.locked ? set({ out: false, locked: false }) : s
    case 'pull': return s.key === k && !d.locked ? set({ out: true, locked: false }) : s
    case 'push': return d.out ? set({ out: false, locked: false }) : s
    case 'lock': return s.key === k && !d.out && !d.locked ? set({ out: false, locked: true }) : s
    case 'hang': return s.key === k && d.locked ? { drawers: s.drawers, key: 'ring' } : s
    case 'draw': return s.key === k && d.locked ? { drawers: s.drawers, key: 'hand' } : s
    case 'carry': return s.key === k && d.locked ? { drawers: s.drawers, key: step.to } : s
  }
}

/** the key and the drawers as they go: what they are (`now`), what's wanted, whether the ring's held (item 1637), the step being done and
 * how far into it (s); (item 1639) `ready`, the drawer kept unlocked with the key in it through the shift (nextKeyStep); (item 1813) `home`,
 * the player's had the ring back: it stays on its hook but for what the cashier fetches it for herself, till her shift's done (keepReady) */
export type KeyRun = { now: StandLocks; want: DrawerWant; hand: boolean; step: KeyStep | null; t: number; ready: DrawerWant; home?: boolean }
export const newKeyRun = (): KeyRun => ({ now: LOCKS_START, want: null, hand: false, step: null, t: 0, ready: null, home: false })
/**
 * (item 1639) The drawer to be kept unlocked through the shift as things are this frame (null: none), asked every frame. (Item 1813, the
 * owner's 「key我拿不會去」, the ring in the coins' lock: it was put to `ready` straight, every frame, so the ring dragged away and let go was
 * on its hook for one frame and off to the lock again by itself) not while the player's had the ring back; that's over with her shift.
 */
export function keepReady(r: KeyRun, k: DrawerWant) {
  if (k === null) r.home = false
  r.ready = r.home ? null : k
}

/**
 * The run moved on by `dt` s: the step being done carried on, and done once its time's up; then the next begun, if there's one to do. The
 * bolt goes across only with its drawer right in (`home`: drawer k's slid back all the way), so a lock waits for that. A pull or a push is
 * done the moment it's begun (the drawer slides of itself), and what comes after it begun in the same frame. What began this frame is given
 * back (the first, if more than one), for the sounds that go with it; nothing's made new each frame.
 */
export function runKeys(r: KeyRun, dt: number, home: (k: 0 | 1) => boolean): KeyStep | null {
  let began: KeyStep | null = null
  for (let guard = 0; guard < 4; guard++) {
    if (r.step) {
      r.t += dt
      dt = 0
      if (r.t < KEY_STEP_S[r.step.do]) break
      r.now = doKeyStep(r.now, r.step)
      r.step = null
      r.t = 0
    }
    const next = nextKeyStep(r.now, r.want, r.hand, r.ready ?? null)
    if (!next || (next.do === 'lock' && !home(next.drawer))) break
    r.step = next
    r.t = 0
    began ??= next
    if (KEY_STEP_S[next.do] > 0) break
  }
  return began
}

// ---- by hand (item 1637): the ring taken up, dragged, touched to a lock, let go

/** the ring taken in hand (pressed and dragged): the key's to come to the hand, out of a lock (its drawer shut and locked first) or off its
 * hook; no drawer's wanted open now (the key's being taken away from them) */
export function holdKey(r: KeyRun) {
  r.hand = true
  r.want = null
  // (item 1639: the player's taken the key; it isn't sent back to the coins' lock by itself (item 1813: `home`, kept so by keepReady))
  r.ready = null
  r.home = true
}
/** (item 1813) a click on the ring hanging from a lock: its drawer shut and locked, the ring back on its hook, and left there */
export function hangKey(r: KeyRun) {
  r.want = null
  r.ready = null
  r.home = true
}
/** let go of: back onto its hook from wherever it's got to in the hand (one left in a lock stays there, its drawer open) */
export function letGoKey(r: KeyRun) { r.hand = false }
/**
 * The key in the hand touched to drawer k's lock: in it goes (the hand lets go of it there), and that drawer's wanted open: turned, pulled
 * out. False if it can't go in just now (not in the hand yet, or still on its way there).
 */
export function touchLock(r: KeyRun, k: 0 | 1): boolean {
  if (!r.hand || r.now.key !== 'hand' || r.step) return false
  r.hand = false
  r.want = k
  r.step = STEPS.insert[k]
  r.t = 0
  return true
}
/**
 * A click on drawer k (or its lock, or the ring hanging from it): open, or opening, it's shut and locked again and the key put back on its
 * hook ('shut'); locked with its key elsewhere, nothing's sent for any more, it only rattles: the key has to be brought to it ('locked');
 * already on its way shut, nothing ('busy'). (Item 1813) unlocked with its key in it (the coins', through the shift), it's just pulled open
 * ('open'): a click on it did nothing.
 */
export function clickDrawer(r: KeyRun, k: 0 | 1): 'shut' | 'locked' | 'busy' | 'open' {
  if (r.want === k) { r.want = null; return 'shut' }
  if (r.ready === k && r.now.key === k && !r.step && !r.now.drawers[k].out && !r.now.drawers[k].locked) { r.want = k; return 'open' }
  if (r.now.key === k || r.now.drawers[k].out) return 'busy'
  return 'locked'
}

/** how near (m, the stand's frame) the key's tip has to come to a lock's mouth to go in (about the lock plate's half width: really touching
 * it, not the pointer over the drawer), and how near before the lock's lit and the key's drawn toward it (seen close to) */
export const KEY_TOUCH = 0.009, KEY_NEAR = 0.05
/**
 * (item 1637) Seen from further off, the locks a few pixels across on the page (the till's own view: a plate 8 px wide), the same near is a
 * pixel hunt: how near the lock lights is then at least KEY_NEAR_PX on the page (no more than KEY_NEAR_MAX, short of halfway to the other
 * lock), and within KEY_GRAB_PX of its keyhole (at least KEY_GRAB) the key's tip is drawn right onto it, so it touches and goes in. Given how
 * many pixels a metre of the stand is across on the page where the locks are.
 */
export const KEY_NEAR_PX = 48, KEY_NEAR_MAX = 0.1, KEY_GRAB_PX = 14, KEY_GRAB = 0.008
export const nearFor = (pxPerM: number) => Math.min(KEY_NEAR_MAX, Math.max(KEY_NEAR, KEY_NEAR_PX / Math.max(pxPerM, 1e-6)))
export const grabFor = (pxPerM: number) => Math.min(KEY_NEAR_MAX / 2, Math.max(KEY_GRAB, KEY_GRAB_PX / Math.max(pxPerM, 1e-6)))
/** how far out from the locks' faces the key's tip goes about in the hand, how much of the way to a lock's mouth it's drawn at the most
 * (right over it), and how far it keeps off the front of a drawer's pull */
export const KEY_GLIDE = 0.022, KEY_PULL = 0.5, PULL_CLEAR = 0.004
/** a thing on the stand's front the key's tip keeps in front of: its extent across and up, and its front (the stand's frame) */
export type FrontBox = { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number; readonly z: number }

/**
 * Where the key's tip is to be in the hand (written into `out`, the stand's frame) for the pointer's point `at` on the glide (KEY_GLIDE out
 * from the locks' faces): near a lock (within `near` across its face), drawn toward its mouth and in toward its face, the nearer the more
 * (in against its plate by the time the hand's a centimetre off its keyhole), and within `grab` of it (nearFor, grabFor: seen from further
 * off) right onto it, so a hand that's come close puts it in; kept in front of the drawers' pulls (`keep`). How near is told from `seen`,
 * where the pointer's ray meets the locks' own face (item 1637: seen from aside, the glide's point lies off the keyhole the eye lines the
 * pointer up with by as much as the glide's out from the face is slanted: 16 px on the page, the hand had to go past the lock), `at` itself
 * if not given. The lock it's near is given back (-1 none).
 */
export function keyAim(out: number[], at: readonly number[], mouths: readonly (readonly number[])[], keep: readonly FrontBox[] = [], near0 = KEY_NEAR, grab = 0,
  seen: readonly number[] = at): number {
  let near = -1, best = near0
  for (let i = 0; i < mouths.length; i++) {
    const d = Math.hypot(seen[0] - mouths[i][0], seen[1] - mouths[i][1])
    if (d < best) { best = d; near = i }
  }
  out[0] = at[0]; out[1] = at[1]; out[2] = at[2]
  if (near >= 0) {
    const m = mouths[near], w = 1 - best / near0, snap = grab > 0 ? smooth(2 * grab, grab, best) : 0
    const pull = Math.max(KEY_PULL * w * w, snap), reach = Math.max(smooth(0.4, 0.9, w), snap)
    out[0] += (m[0] - at[0]) * pull
    out[1] += (m[1] - at[1]) * pull
    out[2] += (m[2] - at[2]) * reach
  }
  for (const b of keep) {
    if (out[0] > b.x0 - PULL_CLEAR && out[0] < b.x1 + PULL_CLEAR && out[1] > b.y0 - PULL_CLEAR && out[1] < b.y1 + PULL_CLEAR) out[2] = Math.max(out[2], b.z + PULL_CLEAR)
  }
  return near
}

/** the key's tip against the locks, as `feelLocks` last left it: the lock it's nearest within KEY_NEAR (-1 none) and how far its tip is from
 * that one's mouth; and which locks it may go into (one it's just come out of may not, till it's been taken away from it) */
export type KeyFeel = { near: number; d: number; armed: boolean[] }
export const newKeyFeel = (): KeyFeel => ({ near: -1, d: Infinity, armed: [true, true] })
/**
 * The key's tip `tip` against each lock's mouth (the stand's frame), written into `f`: the nearest within `near` (KEY_NEAR, or nearFor
 * further off) and how far; and the one it's touched (within KEY_TOUCH), if it's armed for it, given back (-1 none). One it's just been drawn
 * out of (`armed` false) is armed again once the tip's been taken away from it past `near`, or it'd go straight back in.
 */
export function feelLocks(f: KeyFeel, tip: readonly number[], mouths: readonly (readonly number[])[], near = KEY_NEAR): number {
  f.near = -1
  f.d = Infinity
  let touched = -1
  for (let i = 0; i < mouths.length; i++) {
    const m = mouths[i], d = Math.hypot(tip[0] - m[0], tip[1] - m[1], tip[2] - m[2])
    if (d >= near) f.armed[i] = true
    else if (d < f.d) { f.d = d; f.near = i }
    if (d < KEY_TOUCH && f.armed[i] && touched < 0) touched = i
  }
  return touched
}

/** whether drawer `k` can be got into: it's out (or on its way) */
export const drawerOpen = (s: StandLocks, k: 0 | 1) => s.drawers[k].out

// ---- the key's way through the air, from its ring on the stand's side round the stand's corner to a lock on its front (or back)

/** the stand's box in its own frame (x across, y up from its foot, z out toward the front): what the key goes round */
export type StandBox = { readonly x0: number; readonly x1: number; readonly y1: number; readonly z0: number; readonly z1: number }


/**
 * The curve's two inner points for the key's way from `a` (going out of it along `na`, the way the side or the front it's by faces) to `b`
 * (coming into it against `nb`), written into `p1` and `p2`: `reach` out from each, a little up (`lift`), and from the side round to the front
 * drawn on toward the corner between them (how far it is, along the other's facing), so the way goes round the stand's corner and not
 * through it; between two places on the same face it simply bows out from it. Nothing made new.
 */
export function keyWayPoints(p1: number[], p2: number[], a: readonly number[], na: readonly number[], b: readonly number[], nb: readonly number[], reach: number, lift: number) {
  // (how far `b` lies beyond `a` the way `b`'s face looks, and `a` beyond `b` the way `a`'s does: nothing for two places on one face)
  let ab = 0, ba = 0
  for (let i = 0; i < 3; i++) { ab += (b[i] - a[i]) * nb[i]; ba += (a[i] - b[i]) * na[i] }
  const t1 = Math.max(0, ab) * 0.6, t2 = Math.max(0, ba) * 0.6
  for (let i = 0; i < 3; i++) {
    p1[i] = a[i] + na[i] * reach + nb[i] * t1
    p2[i] = b[i] + nb[i] * reach + na[i] * t2
  }
  p1[1] += lift
  p2[1] += lift
}

/**
 * Where the key is `u` (0 to 1) of the way along its path (written into `out`, the stand's frame): a curve from `p0` (off its ring) out
 * through `p1`, in through `p2` to `p3` (before the lock, pointing in), kept `margin` clear of the stand's box (its upright edges rounded),
 * clear all the way but for the ends, where it comes away from the ring and goes in to the lock (the margin let go of over the first and
 * last quarter). Nothing made new.
 */
export function keyPathAt(out: number[], u: number, p0: readonly number[], p1: readonly number[], p2: readonly number[], p3: readonly number[], box: StandBox, margin: number) {
  const a = 1 - u, b0 = a * a * a, b1 = 3 * a * a * u, b2 = 3 * a * u * u, b3 = u * u * u
  for (let i = 0; i < 3; i++) out[i] = b0 * p0[i] + b1 * p1[i] + b2 * p2[i] + b3 * p3[i]
  const m = margin * smooth(0, 0.25, u) * (1 - smooth(0.75, 1, u))
  if (m <= 0 || out[1] > box.y1 + m) return out
  // (the box grown by m, its upright edges rounded: the nearest way out of it, if the point's inside)
  const x = out[0], z = out[2]
  const cx = Math.min(box.x1, Math.max(box.x0, x)), cz = Math.min(box.z1, Math.max(box.z0, z))
  const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz)
  if (d >= m) return out
  if (d > 1e-9) {
    // (outside the box itself, within its margin: out along the way it already lies from it)
    out[0] = cx + (dx / d) * m
    out[2] = cz + (dz / d) * m
    return out
  }
  // (inside the box itself: out through its nearest side)
  const toX0 = x - box.x0, toX1 = box.x1 - x, toZ0 = z - box.z0, toZ1 = box.z1 - z
  const least = Math.min(toX0, toX1, toZ0, toZ1)
  if (least === toX0) out[0] = box.x0 - m
  else if (least === toX1) out[0] = box.x1 + m
  else if (least === toZ0) out[2] = box.z0 - m
  else out[2] = box.z1 + m
  return out
}
