// One of the staff's hands from what it's at to the next thing (item 1829, the owner's 「目前的動作太過拘束、死板」): off gently and in gently, sooner over a
// short way than a long one, up first and then out to something higher, in first and then down to something lower (straight across, it cut through a
// counter's edge). At one thing it goes just where that goes. (Kept to a top speed and no more, a hand set off at it and stopped dead: from the board
// to his side, a metre, in a tenth of a second.) Pure numbers, changed in place, their own frame.

type Place = { x: number; y: number; z: number }
export type HandWay = {
  /** whether it's been anywhere yet; where it was last, and where what it's at was */
  set: boolean; x: number; y: number; z: number; px: number; py: number; pz: number
  /** how far off its place it set off from, how long ago (s), how long it takes (0: it's there) */
  ox: number; oy: number; oz: number; t: number; of: number
}
export const newHandWay = (): HandWay => ({ set: false, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, ox: 0, oy: 0, oz: 0, t: 0, of: 0 })

/** what it's at gone further than this in a second is another thing (their own units); how long the way there takes at the least, and more for each unit of it (s) */
export const HAND_JUMPS = 6
export const WAY_LEAST = 0.12, WAY_MORE = 0.4
/** over how much of the way it's done with the one, up or across, and after how much it starts with the other */
const FIRST = 0.75, THEN = 0.25
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }

/** a frame of it, `dt` s on, what it's at now `at`: changed to where the hand is */
export function handOn(h: HandWay, at: Place, dt: number): void {
  const jumped = h.set && Math.hypot(at.x - h.px, at.y - h.py, at.z - h.pz) > HAND_JUMPS * dt
  h.px = at.x; h.py = at.y; h.pz = at.z
  if (jumped) {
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
      at.x += h.ox * out
      at.y += h.oy * (down ? then : first)
      at.z += h.oz * out
    }
  }
  h.x = at.x; h.y = at.y; h.z = at.z; h.set = true
}

/** how far out from the middle of him, at a height, a hand's clear of him: his body (an egg) and his head on it (a ball), half a hand more (his own units: StaffFigure's) */
const outOf = (y: number) => Math.max(0.329 * Math.sqrt(Math.max(0, 1 - ((y - 0.29) / 0.367) ** 2)), Math.sqrt(Math.max(0, 0.337 ** 2 - (y - 0.8) ** 2)))
/** a hand on its way from one place to another, kept out of his own head and body and gone round them (straight across to something before his chin, it went in at his cheek
 * and out by his mouth): no nearer than either end of the way is itself. `at` changed in place */
export function roundHim(at: Place, from: Place, to: Place): void {
  const r = Math.hypot(at.x, at.z), least = outOf(at.y)
  if (r >= least || r < 1e-6) return
  const by = (p: Place) => { const o = outOf(p.y); return o > 0 ? Math.hypot(p.x, p.z) / o : 1 }
  const out = (least * Math.min(1, by(from), by(to))) / r
  if (out <= 1) return
  at.x *= out
  at.z *= out
}
