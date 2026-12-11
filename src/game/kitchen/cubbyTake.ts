// (item 1379, the owner's 「檢查一下實際營業時，會不會翻冰箱、根莖蔬菜區拿食材，這點很重要，要有實際感。」) Taking something out of the
// cold cupboard under the cook table by hand: the glass door on what's wanted's side pulled by its free edge with one hand (the door hand)
// and let go of as it comes, swinging on by itself to stand open (a fridge door's hinge); the other hand bent in under the table's top to
// what's wanted on the cupboard's floor or its shelf and out with it to before him; the door hand back on the door's edge, pushing it back,
// let go of, and the door swings itself shut, slowing into its seal; and only then away to the board. Before, the doors swung
// part way open by themselves for a second and a half by the clock on the wall as he got there (whatever the game's speed), he stood upright
// before them 0.7 s with his hands at his sides and went off with it (tests/e2e/_fetch1379.mjs). Pure timing; Roasting's CrewWalk puts the
// hands, the cook table the door.

/** the beats, seconds of the game's from his getting there (his own pace scales them) */
export const CUBBY_TAKE = {
  /** the door hand out to the door's free edge and on it */
  grip: 0.3,
  /** pulled round its hinge to `pullTo` of its swing by here (from rest, coming quicker), the hand on its edge the while; let go of, it
   * swings on by itself, slowing, to `open` by `swung` */
  opened: 0.62, swung: 0.87,
  /** the door hand off it, back before him */
  let: 0.82,
  /** the other hand: from before him (from `reach`) to the cupboard's mouth over what's wanted, and in to it by `inside` */
  reach: 0.62, inside: 1.16,
  /** what's wanted taken hold of: the hand back out with it from here, before him by `out` */
  grab: 1.3, out: 1.7,
  /** the door hand back out to the door's edge from `back`, on it by `push`; pushed back (from rest, coming quicker) to `pushTo` by
   * `pushed` and let go of, the door swinging itself shut, slowing into its seal, by `shut` */
  back: 1.5, push: 1.74, pushed: 1.96, shut: 2.18,
  /** done: the door hand off it, before him; off to the board */
  done: 2.3,
  /** how far the door's pulled, how far it swings on to stand open, how far it's pushed back before it's let go (of its whole swing, the
   * cook table's LEAF_SWING: open 0.8 is 80 degrees, its hinge's side of the opening clear of it) */
  pullTo: 0.45, open: 0.8, pushTo: 0.4,
  /** how far he bends reaching in (radians at the waist; deeper for what's low, roasting/crew's CUBBY_REACH.bend), and how far he leans
   * back pulling the door */
  lean: 0.5, pull: -0.08,
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k) }
const B = CUBBY_TAKE

/** how long a take out of the cupboard is (s of the game's) */
export const cubbyTakeS = () => B.done

/**
 * How far open the door is (0 shut .. 1 its whole swing) `t` into the take: shut till his hand's on its edge; pulled from rest, coming
 * quicker, to `pullTo`; let go of, swinging on by itself as fast as it came, slowing to a stop at `open`; standing open while he reaches in
 * and out; pushed back from rest, coming quicker, to `pushTo`; let go of, swinging on shut as fast as it came, slowing into its seal. Each
 * part goes on at the speed the last left it.
 */
export function cubbyDoorAt(t: number): number {
  if (t <= B.grip || t >= B.shut) return 0
  if (t < B.opened) { const k = (t - B.grip) / (B.opened - B.grip); return B.pullTo * k * k }
  if (t < B.swung) { const k = (t - B.opened) / (B.swung - B.opened); return B.pullTo + (B.open - B.pullTo) * (1 - (1 - k) * (1 - k)) }
  if (t <= B.push) return B.open
  if (t < B.pushed) { const k = (t - B.push) / (B.pushed - B.push); return B.open - (B.open - B.pushTo) * k * k }
  const k = (t - B.pushed) / (B.shut - B.pushed)
  return B.pushTo * (1 - k) * (1 - k)
}

/** how much the door hand is on the door's edge (1) rather than before him (0) `t` into the take: out to it, on it pulling it, off it as it
 * swings on, back out to it, on it pushing it back, off it as it swings shut */
export function cubbyDoorHandAt(t: number): number {
  if (t < B.grip) return smooth(t / B.grip)
  if (t <= B.opened) return 1
  if (t < B.let) return 1 - smooth((t - B.opened) / (B.let - B.opened))
  if (t < B.back) return 0
  if (t < B.push) return smooth((t - B.back) / (B.push - B.back))
  if (t <= B.pushed) return 1
  return 1 - smooth((t - B.pushed) / (B.done - B.pushed))
}

/** whether the door's moving `t` into the take with no hand on it: swinging on open, let go of, or swinging itself shut */
export const cubbyDoorFreeAt = (t: number) => (t > B.opened && t < B.swung) || (t > B.pushed && t < B.shut)

/**
 * How far along its way in the reaching hand is `t` into the take: 0 before him, 1 at the cupboard's mouth over what's wanted (in past the
 * door's edge, under the table's top), 2 at it; there and back the same way, out with it to before him.
 */
export function cubbyReachAt(t: number): number {
  if (t <= B.reach) return 0
  if (t < B.inside) return 2 * smooth((t - B.reach) / (B.inside - B.reach))
  if (t <= B.grab) return 2
  if (t < B.out) return 2 * (1 - smooth((t - B.grab) / (B.out - B.grab)))
  return 0
}

/** whether what he takes is in his hand `t` into the take (from its being taken hold of) */
export const cubbyHeldAt = (t: number) => t >= B.grab

/** his bend `t` into the take (radians at the waist; less than 0 leaning back): back a little pulling the door, over reaching in (`deep`
 * at the deepest, CUBBY_TAKE.lean if not said), up with it, upright pushing the door back */
export function cubbyLeanAt(t: number, deep: number = B.lean): number {
  const pull = t < B.opened ? B.pull * Math.sin(Math.PI * clamp01((t - B.grip) / (B.opened - B.grip))) : 0
  let bend = 0
  if (t > B.reach && t < B.out) {
    bend = t < B.inside ? smooth((t - B.reach) / (B.inside - B.reach)) : t <= B.grab ? 1 : 1 - smooth((t - B.grab) / (B.out - B.grab))
  }
  return pull + deep * bend
}

/**
 * (item 1379) How far a door may swing open (radians, `max` at the most) clear of what stands on the floor before it: `pts` its points
 * (x along, z out from the doors, by twos, the first `n`), the door `w` wide hung at `hinge` along, its free edge toward -`sd` along when
 * shut (sd -1 for a door hung at the low end); tried open `step` at a time, its leaf (hinge to free edge) kept `clear` off every point. As
 * the owner's placed them, the three sacks stand 0.27 off the left fridge's doors before the hinge of the one at its low end, and it swung
 * into them from 1.15 (opened 1.4 for him, 1.75 clicked open: tests/e2e/_cubbyspot1379.mjs, outside git)
 */
export function doorRoom(pts: ArrayLike<number>, n: number, hinge: number, sd: number, w: number, max: number, clear = 0.06, step = 0.05) {
  let a = 0
  while (a < max) {
    const next = Math.min(max, a + step)
    if (leafGap(pts, n, hinge, sd, w, next) < clear) break
    a = next
  }
  return a
}

/** how near points (as doorRoom's) come to a door's leaf `w` long, hinged at `hinge` along (its free edge toward -`sd` shut), swung `a` open */
export function leafGap(pts: ArrayLike<number>, n: number, hinge: number, sd: number, w: number, a: number) {
  const ex = -sd * Math.cos(a), ez = Math.sin(a)
  let d = Infinity
  for (let i = 0; i < n; i += 2) {
    const px = pts[i] - hinge, pz = pts[i + 1], s = Math.min(w, Math.max(0, px * ex + pz * ez))
    const dx = px - s * ex, dz = pz - s * ez, q = dx * dx + dz * dz
    if (q < d) d = q
  }
  return Math.sqrt(d)
}
