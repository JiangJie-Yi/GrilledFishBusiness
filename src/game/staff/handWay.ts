// One of the staff's hands from what it's at to the next thing (item 1829, the owner's 「目前的動作太過拘束、死板」): off gently and in gently, sooner over a
// short way than a long one, up first and then out to something higher, in first and then down to something lower (straight across, it cut through a
// counter's edge). At one thing it goes just where that goes. (Kept to a top speed and no more, a hand set off at it and stopped dead: from the board
// to his side, a metre, in a tenth of a second.) Pure numbers, changed in place, their own frame.

type Place = { x: number; y: number; z: number }
export type HandWay = {
  /** whether it's been anywhere yet; where it was last, and where what it's at was */
  set: boolean; x: number; y: number; z: number; px: number; py: number; pz: number
  /** where it set off from, and how far off its place that was; how long ago (s), how long it takes (0: it's there) */
  fx: number; fy: number; fz: number; ox: number; oy: number; oz: number; t: number; of: number
}
export const newHandWay = (): HandWay => ({ set: false, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, fx: 0, fy: 0, fz: 0, ox: 0, oy: 0, oz: 0, t: 0, of: 0 })

/** what it's at gone further than this in a second is another thing (their own units); how long the way there takes at the least, and more for each unit of it (s) */
export const HAND_JUMPS = 6
export const WAY_LEAST = 0.12, WAY_MORE = 0.4
/** over how much of the way it's done with the one, up or across, and after how much it starts with the other */
const FIRST = 0.75, THEN = 0.25
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }

const FROM: Place = { x: 0, y: 0, z: 0 }, TO: Place = { x: 0, y: 0, z: 0 }
/** a frame of it, `dt` s on, what it's at now `at`: changed to where the hand is; round him on its way, with his head's middle at `head` (none: straight there) */
export function handOn(h: HandWay, at: Place, dt: number, head: Place | null = null): void {
  const jumped = h.set && Math.hypot(at.x - h.px, at.y - h.py, at.z - h.pz) > HAND_JUMPS * dt
  h.px = at.x; h.py = at.y; h.pz = at.z
  if (jumped) {
    h.fx = h.x; h.fy = h.y; h.fz = h.z
    h.ox = h.x - at.x; h.oy = h.y - at.y; h.oz = h.z - at.z
    h.t = 0
    h.of = WAY_LEAST + WAY_MORE * Math.hypot(h.ox, h.oy, h.oz)
  }
  if (h.of > 0) {
    h.t += dt
    const k = h.t / h.of
    if (k >= 1) h.of = 0
    else {
      const first = 1 - soft(k / FIRST), then = 1 - soft((k - THEN) / FIRST), down = h.oy > 0, out = down ? first : then
      TO.x = at.x; TO.y = at.y; TO.z = at.z
      at.x += h.ox * out
      at.y += h.oy * (down ? then : first)
      at.z += h.oz * out
      if (head) { FROM.x = h.fx; FROM.y = h.fy; FROM.z = h.fz; roundHim(at, FROM, TO, head) }
    }
  }
  h.x = at.x; h.y = at.y; h.z = at.z; h.set = true
}

/** how far out from the middle of him, at a height, a hand's clear of his body (an egg, half a hand more; his own units: StaffFigure's); how much of that a place is; how far
 * one is from his head's middle, and how far that has to be to clear it (a ball) */
const outOf = (y: number) => 0.329 * Math.sqrt(Math.max(0, 1 - ((y - 0.29) / 0.367) ** 2))
const share = (p: Place) => { const o = outOf(p.y); return o > 0 ? Math.hypot(p.x, p.z) / o : 1 }
const off = (p: Place, head: Place) => Math.hypot(p.x - head.x, p.y - head.y, p.z - head.z)
export const CLEAR_OF_HEAD = 0.337
/** his head's middle, over the neck it nods about and before it */
export const HEAD_MID = { up: 0.16, on: 0.015 } as const
/** how far his head's middle is from something thin held up level before him (a tray's near edge) at the closest: his face, and a little air */
export const CLEAR_OF_TRAY = 0.28
/** how far back (own units) his head has to go to clear that, its middle `up` high and `out` before him, the edge `edgeUp` and `edgeOut` */
export function backFrom(up: number, out: number, edgeUp: number, edgeOut: number): number {
  const h = Math.abs(edgeUp - up)
  return h >= CLEAR_OF_TRAY ? 0 : Math.max(0, out - (edgeOut - Math.sqrt(CLEAR_OF_TRAY * CLEAR_OF_TRAY - h * h)))
}
/** a hand with nothing to be at, wherever it's got to: out of their head, and no further in at their side or their belly than hands held loosely before them go (from their side
 * to the tray's hold it went by in their side, 16 cm). `at` changed in place */
export function clearOf(at: Place, head: Place): void {
  const d = off(at, head)
  if (d < CLEAR_OF_HEAD && d > 1e-6) {
    const k = CLEAR_OF_HEAD / d
    at.x = head.x + (at.x - head.x) * k
    at.y = head.y + (at.y - head.y) * k
    at.z = head.z + (at.z - head.z) * k
  }
  const r = Math.hypot(at.x, at.z), least = outOf(at.y) * LOOSE
  if (r >= least || r < 1e-6) return
  at.x *= least / r
  at.z *= least / r
}
const LOOSE = 0.9
/** a hand on its way from one place to another, kept out of his own head (its middle where it is now, nodded over what he's at) and body, and gone round them (straight across to
 * something before his chin, it went in at his cheek and out by his mouth): no nearer than either end of the way is itself. `at` changed in place */
export function roundHim(at: Place, from: Place, to: Place, head: Place): void {
  const d = off(at, head), least = Math.min(CLEAR_OF_HEAD, off(from, head), off(to, head))
  if (d < least && d > 1e-6) {
    const k = least / d
    at.x = head.x + (at.x - head.x) * k
    at.y = head.y + (at.y - head.y) * k
    at.z = head.z + (at.z - head.z) * k
  }
  const r = Math.hypot(at.x, at.z), out = outOf(at.y)
  if (r >= out || r < 1e-6) return
  const k = (out * Math.min(1, share(from), share(to))) / r
  if (k <= 1) return
  at.x *= k
  at.z *= k
}
