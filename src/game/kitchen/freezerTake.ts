// (item 1212, the owner's 「二廚開完冰箱後，冰箱沒能馬上關，這流程須注意」「就是要順的意思」) Taking something out of the ingredient freezer, a
// chest freezer with its lid hinged along its back, in one go: the lid lifted by its front edge with one hand and held part way up, the
// other hand in under it over the front's rim and out again with what's wanted, the lid let down shut by the hand that held it, and only
// then away to the board. Before, the lid sprang up by itself as the second cook got there and stood open 1.8 s by the clock on the wall
// whatever the game's speed: he'd taken what he came for in 0.7 s, set off back, and was at his board as it came down on its own (1.7 s
// after he'd turned away, tests/e2e/_freezer1212.mjs). Pure timing; Roasting's CrewWalk puts the hands and Decor's freezer the lid.

/** the beats of a take with the lid shut as he comes to it, seconds of the game's from his getting there (his own pace scales them) */
export const FZ_TAKE = {
  /** the lid hand on its front edge (its reach out to it the figure's own, 0.3 s) */
  grip: 0.42,
  /** lifted to `hold` by here */
  lifted: 0.72,
  /** the other hand: before the freezer's front (its own reach out), then from here over the rim and down in, in by `inside` */
  reach: 0.55, inside: 0.92,
  /** what's wanted taken hold of: the hand back up out with it from here (seen in it from FZ_SHOW on its way) */
  grab: 1.02,
  /** back up out over the rim with it by here */
  out: 1.22,
  /** the lid let down from `hold` (as the hand comes out), shut by `shut` */
  lower: 1.16, shut: 1.5,
  /** the hand with it in from before the freezer's front to before him, by here (from `out`) */
  held: 1.48,
  /** done: the lid hand in off the lid beside it (from `shut`), and off to the board */
  done: 1.7,
  /** how far up the lid goes (radians, 18 degrees): his other hand in over the rim under it (item 2012: 29 degrees, as it was, was over his head: to hold it there and reach in he was up on the freezer, his
   * head through the lid; his hand goes up with it only as far as FZ_LETS_GO) */
  hold: 0.32,
  /** how far he bends to it reaching in (radians at the waist; the rest is his body's after his hands: shortArm's AT_THE_FREEZER) */
  lean: 0.08,
}
/** the beats with the lid up already as he comes to it (opened by hand, the stock panel up): no lid to lift or let down, both hands in */
export const FZ_TAKE_UP = { reach: 0.12, inside: 0.45, grab: 0.55, out: 0.75, held: 0.95, done: 0.95, lean: 0.08 }

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k) }

/**
 * How far along its way in (freezerReachAt: 1 just over the rim, 2 down in it) the hand is coming back up with it as what it took is first
 * seen in it: half way up out, over the housing's top beside it. A skewer's laid as it's carried (along the board's way), its stick longer than
 * the freezer's inside is deep (0.75 to 0.64): seen in the hand down in it, its stick was through the housing's wall a moment.
 */
export const FZ_SHOW = 1.3

/** how long the take is (s of the game's) */
export const freezerTakeS = (up: boolean) => (up ? FZ_TAKE_UP.done : FZ_TAKE.done)
/** the smoothstep's inverse (0 to 1), by halving */
function unsmooth(y: number) {
  let lo = 0, hi = 1
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (smooth(m) < y) lo = m; else hi = m }
  return (lo + hi) / 2
}
/** from when what's taken is seen in his hand: as the hand on its way back up out comes to FZ_SHOW */
export const freezerGrabS = (up: boolean) => {
  const B = up ? FZ_TAKE_UP : FZ_TAKE
  return B.grab + unsmooth(1 - FZ_SHOW / 2) * (B.out - B.grab)
}

/**
 * How far up the lid is (radians) `t` into the take, as his hand has it; null when it was up already as he came (not his to lift or let
 * down: it stays as it was). Shut till his hand's on it, lifted, held, let down as his other hand comes out (slow off the hold, quicker as
 * it nears shut, as a lid let down by hand), and shut from `shut` on: before he turns away.
 */
export function freezerLidAt(t: number, up: boolean): number | null {
  if (up) return null
  const B = FZ_TAKE
  if (t < B.grip || t >= B.shut) return 0
  if (t < B.lower) return B.hold * smooth((t - B.grip) / (B.lifted - B.grip))
  const k = clamp01((t - B.lower) / (B.shut - B.lower))
  return B.hold * (1 - k * k)
}

/** (item 2012) how far up his hand goes with the lid (radians, 6 degrees): its front edge no higher than his short arm has it from where he stands. It goes on up from there by itself on its stays, and stays up */
export const FZ_LETS_GO = 0.1
/** where his lid hand is with the lid `up` so far, as how far up its edge would be there: with it, then down on the rim it shuts on (0) while it's up by itself, and under its edge again for the last of
 * its way down */
export const freezerGripUp = (up: number) => (up <= FZ_LETS_GO ? up : Math.max(0, FZ_LETS_GO - 0.6 * (up - FZ_LETS_GO)))

/**
 * Where the reaching hand is along its way `t` into the take: 0 before the freezer's front at its rim's height, 1 just over the rim, 2
 * down in it at what's wanted; in (0 to 2) from `reach` to `inside`, a moment there, and back out (2 to 0) by `out`, holding it.
 */
export function freezerReachAt(t: number, up: boolean): number {
  const B = up ? FZ_TAKE_UP : FZ_TAKE
  if (t < B.reach) return 0
  if (t < B.inside) return 2 * smooth((t - B.reach) / (B.inside - B.reach))
  if (t < B.grab) return 2
  return 2 * (1 - smooth((t - B.grab) / (B.out - B.grab)))
}

/** how far he's bent over it (radians at the waist): over as the hand goes in, up again as it comes out */
export function freezerLeanAt(t: number, up: boolean): number {
  const B = up ? FZ_TAKE_UP : FZ_TAKE
  return B.lean * Math.min(smooth((t - B.reach) / (B.inside - B.reach)), 1 - smooth((t - B.grab) / (B.out - B.grab)))
}

/**
 * How far the hand with it has come in from before the freezer's front to before him (0 to 1), to carry it: from its coming out over the
 * rim (`out`) to `held`. Turned away from the freezer with his hands out where they'd been, at the lid's edge and before its front, they
 * swung round with him through its housing's front (tests/e2e/sinkin.mjs, 19 cm): in before him first, and turned with him there.
 */
export function freezerHoldAt(t: number, up: boolean): number {
  const B = up ? FZ_TAKE_UP : FZ_TAKE
  return smooth((t - B.out) / (B.held - B.out))
}

/** how far the lid hand has come in off the lid beside the other (0 to 1): only once the lid's down (`shut`), by `done`; with the lid up
 * already, the two in together */
export function freezerLidHandAt(t: number, up: boolean): number {
  if (up) return freezerHoldAt(t, up)
  return smooth((t - FZ_TAKE.shut) / (FZ_TAKE.done - FZ_TAKE.shut))
}
