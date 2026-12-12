// The two drawers of the stand under the till's tablet, the shop's spare money in them (item 1399, the owner's 「抽屜裡塞滿錢，作為備用金」「然後抽屜增加鎖孔」),
// and the one key that locks them both (item 1589, the owner's 「統一由這支開啟或鎖這兩個抽屜」): it hangs on the ring on the stand's side
// with the shop's other keys; a click on a drawer sends it to that drawer's lock, a step at a time. Both drawers are locked as the shop's
// left; one's opened by the key fetched off its ring, put in its lock and turned, and only then pulled out; shut, it's pushed in, the key
// turned back and taken out (a lock gives its key up only locked) and hung on its ring again. One key, so one drawer open at a time: asked
// for the other, the open one's shut and locked first and the key taken straight across to the other's lock.

/** a drawer: out (or on its way), and locked (the bolt across; only ever while it's in) */
export type StandDrawer = { readonly out: boolean; readonly locked: boolean }
/** where the key is: on its ring on the stand's side, or in drawer 0's (the notes', the left) or drawer 1's (the coins') lock */
export type KeyAt = 'ring' | 0 | 1
/** both drawers and their key */
export type StandLocks = { readonly drawers: readonly [StandDrawer, StandDrawer]; readonly key: KeyAt }
/** the drawer wanted open (one at a time), or none */
export type DrawerWant = 0 | 1 | null
/**
 * One thing done, in its turn: the key fetched off its ring and put in a drawer's lock, turned to open it, the drawer pulled out; the drawer
 * pushed in, the key turned back to lock it, taken out and hung on its ring again, or carried straight to the other drawer's lock.
 */
export type KeyStep =
  | { readonly do: 'fetch' | 'unlock' | 'pull' | 'push' | 'lock' | 'hang'; readonly drawer: 0 | 1 }
  | { readonly do: 'carry'; readonly drawer: 0 | 1; readonly to: 0 | 1 }

export const LOCKED: StandDrawer = { out: false, locked: true }
/** as the shop's left each night, and as the game starts: both locked, the key on its ring */
export const LOCKS_START: StandLocks = { drawers: [LOCKED, LOCKED], key: 'ring' }

/** how long each step takes (s): the key off its ring to a lock and in (or out and back, or across), a quarter turn; a drawer's pull or push
 * is given at once (it slides on by itself, as it always has) */
export const KEY_STEP_S: Readonly<Record<KeyStep['do'], number>> = { fetch: 0.7, carry: 0.6, hang: 0.75, unlock: 0.26, lock: 0.24, pull: 0, push: 0 }

/** the drawer wanted open after a click on drawer `k`: it, or none if it was it */
export const clickWant = (want: DrawerWant, k: 0 | 1): DrawerWant => (want === k ? null : k)

// (the steps made once: a step's asked for every frame, and the same one is the same object)
const STEPS = {
  fetch: [{ do: 'fetch', drawer: 0 }, { do: 'fetch', drawer: 1 }],
  unlock: [{ do: 'unlock', drawer: 0 }, { do: 'unlock', drawer: 1 }],
  pull: [{ do: 'pull', drawer: 0 }, { do: 'pull', drawer: 1 }],
  push: [{ do: 'push', drawer: 0 }, { do: 'push', drawer: 1 }],
  lock: [{ do: 'lock', drawer: 0 }, { do: 'lock', drawer: 1 }],
  hang: [{ do: 'hang', drawer: 0 }, { do: 'hang', drawer: 1 }],
} as const satisfies Record<Exclude<KeyStep['do'], 'carry'>, readonly [KeyStep, KeyStep]>
const CARRY: readonly [KeyStep, KeyStep] = [{ do: 'carry', drawer: 0, to: 1 }, { do: 'carry', drawer: 1, to: 0 }]

/** the next step toward `want` (the drawer to have open, or none), or null once it's so */
export function nextKeyStep(s: StandLocks, want: DrawerWant): KeyStep | null {
  // (one that's out and not wanted: pushed in first; the key's in it)
  for (const k of [0, 1] as const) if (s.drawers[k].out && want !== k) return STEPS.push[k]
  const key = s.key
  if (key === 'ring') return want === null ? null : STEPS.fetch[want]
  const d = s.drawers[key]
  if (want === key) return d.locked ? STEPS.unlock[key] : d.out ? null : STEPS.pull[key]
  // (not wanted open: locked again before the key comes out)
  if (!d.locked) return STEPS.lock[key]
  return want === null ? STEPS.hang[key] : CARRY[key]
}

/** what a step leaves (a step that can't be done as things are leaves them as they are) */
export function doKeyStep(s: StandLocks, step: KeyStep): StandLocks {
  const k = step.drawer, d = s.drawers[k]
  const set = (n: StandDrawer): StandLocks => ({ drawers: k ? [s.drawers[0], n] : [n, s.drawers[1]], key: s.key })
  switch (step.do) {
    case 'fetch': return s.key === 'ring' ? { drawers: s.drawers, key: k } : s
    case 'unlock': return s.key === k && d.locked ? set({ out: false, locked: false }) : s
    case 'pull': return s.key === k && !d.locked ? set({ out: true, locked: false }) : s
    case 'push': return d.out ? set({ out: false, locked: false }) : s
    case 'lock': return s.key === k && !d.out && !d.locked ? set({ out: false, locked: true }) : s
    case 'hang': return s.key === k && d.locked ? { drawers: s.drawers, key: 'ring' } : s
    case 'carry': return s.key === k && d.locked ? { drawers: s.drawers, key: step.to } : s
  }
}

/** the key and the drawers as they go: what they are (`now`), what's wanted, the step being done and how far into it (s) */
export type KeyRun = { now: StandLocks; want: DrawerWant; step: KeyStep | null; t: number }
export const newKeyRun = (): KeyRun => ({ now: LOCKS_START, want: null, step: null, t: 0 })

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
    const next = nextKeyStep(r.now, r.want)
    if (!next || (next.do === 'lock' && !home(next.drawer))) break
    r.step = next
    r.t = 0
    began ??= next
    if (KEY_STEP_S[next.do] > 0) break
  }
  return began
}

/** whether drawer `k` can be got into: it's out (or on its way) */
export const drawerOpen = (s: StandLocks, k: 0 | 1) => s.drawers[k].out

// ---- the key's way through the air, from its ring on the stand's side round the stand's corner to a lock on its front (or back)

/** the stand's box in its own frame (x across, y up from its foot, z out toward the front): what the key goes round */
export type StandBox = { readonly x0: number; readonly x1: number; readonly y1: number; readonly z0: number; readonly z1: number }

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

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
