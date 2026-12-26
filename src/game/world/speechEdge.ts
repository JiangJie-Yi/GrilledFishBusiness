// (item 1797) A bubble kept wholly on the screen. A line of the owner's said while he's off it (out past an edge, behind the camera) is
// brought in to the edge his way, its tail out of its side toward him: a comic's balloon from off the panel, his name on it as on every
// bubble. Before, it stayed where his head was: the shot of item 1782, his 「喔，你要自己點？那就交給你了。」 up in the screen's top left corner,
// half of it off the screen and the rest under the shop's sign. And a bubble over a head near an edge is kept wholly on the screen, not cut
// off by it. Plain numbers: the page's pixels, y down. StaffWords' spreadBubbles puts them; scene/interact/edgeAnchor keeps the point his
// words hang from on the screen's edge while he's off it.

/** which side of a bubble its tail comes out of: 'b' its bottom (the bubble over the one saying it, as ever), 't' its top (the bubble under
 * them), 'l' its left (the bubble to their right), 'r' its right (the bubble to their left) */
export type Side = 'b' | 't' | 'l' | 'r'

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/**
 * A point (x, y), px off the middle of a screen w by h (y down), kept on it: itself while it's on it and in front of the camera, else where
 * the line out to it from the middle crosses the screen's edge (so as it goes further off the same way it stays at the same place on the
 * edge, and it slides along the edge as the way to it turns). Behind the camera, (x, y) only says which way (right behind: down)
 */
export function toEdge(x: number, y: number, w: number, h: number, behind: boolean, out: { x: number; y: number }) {
  const hw = w / 2, hh = h / 2
  if (!behind && Math.abs(x) <= hw && Math.abs(y) <= hh) {
    out.x = x
    out.y = y
    return out
  }
  if (Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9) y = 1
  const k = Math.min(Math.abs(x) > 1e-9 ? hw / Math.abs(x) : Infinity, Math.abs(y) > 1e-9 ? hh / Math.abs(y) : Infinity)
  out.x = x * k
  out.y = y * k
  return out
}

/** the edge of the frame [l, t, r, b] a point is on or past (within `eps`), its tail's side for a bubble from there ('l': the frame's left
 * edge, its tail out of its left); '' while it's inside. Left and right first: a point on a corner is on its side */
export function edgeOf(x: number, y: number, l: number, t: number, r: number, b: number, eps = 1): Side | '' {
  if (x <= l + eps) return 'l'
  if (x >= r - eps) return 'r'
  if (y <= t + eps) return 't'
  if (y >= b - eps) return 'b'
  return ''
}

/** how far [l, r] is to be moved to lie within [fl, fr]: 0 while it does; wider than it, its middle on the frame's */
export function fitShift(l: number, r: number, fl: number, fr: number) {
  if (r - l > fr - fl) return (fl + fr) / 2 - (l + r) / 2
  return l < fl ? fl - l : r > fr ? fr - r : 0
}

/** (item 1983: the owner's shot of a server just in, her name over 「大家好～！」 cut in two by the screen's top) how long before the frame's top
 * would cut it off a bubble goes beside its speaker's head (s): its place is looked for every 0.15 s and it's eased there, and someone
 * walking up the screen took it out over the edge between two looks; the quickest anyone goes (px a second: a view swung round carries
 * everyone quicker, their bubbles left where they are); and how much room to spare (px) it goes back over their head with, for how long (s)
 * (item 1950: 12 px, and at once: the owner walked about from close behind him, his head by the screen's top, his words went beside it and
 * back at each step and stop, eight times in 12 s) */
const SOON = 0.25, QUICKEST = 400, SPARE = 60, BACK_S = 1.2
/** whether a bubble over a head, its top at `t`, has no room there under the frame's top `ft`: 'cut' off by it now; 'soon', its speaker going
 * up the page `up` px a second, or, put beside them already (`beside`), with no room to spare yet to go back; 'held', beside them still, the
 * room to spare only there for `roomy` s; '' room enough */
export function noRoomOver(t: number, up: number, ft: number, beside: boolean, roomy = Infinity): '' | 'soon' | 'cut' | 'held' {
  if (t < ft) return 'cut'
  if (t - clamp(up, 0, QUICKEST) * SOON < ft + (beside ? SPARE : 0)) return 'soon'
  return beside && roomy < BACK_S ? 'held' : ''
}

/** (item 1950) how high over their feet someone's words hang: `usual` (their figure's own measure), well over them, as the room's views have them,
 * small; in the owner's view from behind him, him and whoever's by him there, that's far over their heads on the screen and off its top, the tail
 * pointing at nothing: with the camera `near` them right over their `crown` (the world's: how tall they are, cap and all), by `over` for each unit
 * it's off, some 20 px on the screen however near it is; as ever `far` off */
export const HANG = { usual: 1.62, crown: 1.9, over: 0.022, near: 5, far: 9 } as const
/** that for one `d` off the camera (world), their figure drawn `scale` its own size; in its own measure */
export function hangOver(d: number, scale: number, usual: number = HANG.usual) {
  const low = Math.min(usual, (HANG.crown + HANG.over * d) / scale)
  return low + (usual - low) * clamp((d - HANG.near) / (HANG.far - HANG.near), 0, 1)
}

/** a bubble put (placeBy): its box's left and top; the move off its first place that took it there; its tail's root along its side, px
 * from the box's left ('t', 'b') or top ('l', 'r': its middle), and its length; whether it's clear of the rest, and whether there was a
 * place at all on that side (ok: the point not under the bubble, clamped into the frame over it) */
export const PLACED = { l: 0, t: 0, mx: 0, my: 0, root: 0, tail: 0, clear: false, ok: false }
/** (kept from one call to the next: nothing new made each time) the moves tried; the boxes within reach, five numbers each */
const MXS: number[] = [], MYS: number[] = [], NEAR: number[] = []

/** how much of [l, t, r, b] lies over the boxes within reach (each kept `gap` from it) */
function overNear(l: number, t: number, r: number, b: number, gap: number) {
  let a = 0
  for (let i = 0; i < NEAR.length; i += 5) {
    const ox = Math.min(r, NEAR[i + 2] + gap - 1) - Math.max(l, NEAR[i] - gap + 1)
    if (ox <= 0) continue
    const oy = Math.min(b, NEAR[i + 3] + gap - 1) - Math.max(t, NEAR[i + 1] - gap + 1)
    if (oy > 0) a += ox * oy
  }
  return a
}

/**
 * A bubble w by h put with its tail, `tail` long out of its side `side`, ending at (x, y): 'b' the bubble over (x, y), 't' under it, 'l' to
 * its right, 'r' to its left; wholly in the frame [fl, ft, fr, fb]. Moved off that place as little as clears the boxes in `put` (five
 * numbers each: left, top, right, bottom, and a kind not looked at here), each kept `gap` from it, its tail too: along the side (x, y) is
 * on, or away from (x, y) (never toward it or past it: its tail would point the wrong way; nor a place clamped into the frame over it);
 * the move it had (mx0, my0) taken as `hold` nearer (it doesn't swap about as the rest move). Its tail's root along its side: 't', 'b' kept
 * over (x, y) while that's `edge` in from the side's ends (off its round corners); 'l', 'r' in the side's middle (a bubble's only a line or
 * two high). `reach` 0: its tail that long wherever it's moved (pointing the way to (x, y): at the screen's edge toward one off it); over 0:
 * drawn longer to (x, y) as it's moved away, as far as `reach` more, and beside it ('l', 'r') kept level with it (its tail, out of its
 * middle, pointing at them). None clear: the least over the rest. Into PLACED
 */
export function placeBy(side: Side, x: number, y: number, w: number, h: number, tail: number, edge: number,
  fl: number, ft: number, fr: number, fb: number, put: readonly number[], gap: number, mx0: number, my0: number, hold: number, reach = 0) {
  const across = side === 't' || side === 'b'
  // (its first place, wholly in the frame)
  const L0 = clamp(side === 'l' ? x + tail : side === 'r' ? x - tail - w : x - w / 2, fl, fr - w)
  const T0 = clamp(side === 'b' ? y - tail - h : side === 't' ? y + tail : y - h / 2, ft, fb - h)
  // (what's within its reach: along the whole of the frame's side it's by, out from that side two of its widths (or heights), and its tail's)
  const sl = across ? fl : L0 - w - reach, sr = across ? fr : L0 + 2 * w + reach, st = across ? T0 - h - reach : ft, sb = across ? T0 + 3 * h + reach : fb
  NEAR.length = 0
  MXS.length = 0
  MYS.length = 0
  MXS.push(0, mx0)
  MYS.push(0, my0)
  for (let i = 0; i < put.length; i += 5) {
    if (put[i + 2] <= sl - gap || put[i] >= sr + gap || put[i + 3] <= st - gap || put[i + 1] >= sb + gap) continue
    NEAR.push(put[i], put[i + 1], put[i + 2], put[i + 3], put[i + 4])
    MXS.push(Math.round(put[i] - gap - (L0 + w)), Math.round(put[i + 2] + gap - L0))
    MYS.push(Math.round(put[i + 1] - gap - (T0 + h)), Math.round(put[i + 3] + gap - T0))
  }
  let clear = Infinity, least = Infinity
  PLACED.l = L0
  PLACED.t = T0
  PLACED.mx = 0
  PLACED.my = 0
  PLACED.tail = tail
  PLACED.clear = false
  PLACED.ok = false
  for (const mx of MXS) {
    // (away from the point only, and in the frame)
    if ((side === 'l' && mx < 0) || (side === 'r' && mx > 0) || L0 + mx < fl - 0.5 || L0 + mx + w > fr + 0.5) continue
    for (const my of MYS) {
      if ((side === 't' && my < 0) || (side === 'b' && my > 0) || T0 + my < ft - 0.5 || T0 + my + h > fb + 0.5) continue
      const l = L0 + mx, t = T0 + my
      // (the point off its side by its tail's length at least: not a place clamped into the frame over it)
      if ((side === 'l' && l < x + tail - 0.5) || (side === 'r' && l + w > x - tail + 0.5) || (side === 't' && t < y + tail - 0.5) || (side === 'b' && t + h > y - tail + 0.5)) continue
      // (its tail drawn to the point, as far as `reach` longer; beside it, level with it)
      const len = reach > 0 ? (side === 'l' ? l - x : side === 'r' ? x - l - w : side === 't' ? t - y : y - t - h) : tail
      if (reach > 0 && (len > tail + reach + 0.5 || (!across && Math.abs(t + h / 2 - y) > h / 2 - 6))) continue
      PLACED.ok = true
      let cost = Math.abs(mx) + Math.abs(my)
      if (Math.abs(mx - mx0) < 1.5 && Math.abs(my - my0) < 1.5) cost -= hold
      if (cost >= clear) continue
      const root = across ? clamp(x - l, edge, w - edge) : h / 2
      let over = overNear(l, t, l + w, t + h, gap)
      // (and its tail: a thin strip out of its side)
      if (side === 'b') over += overNear(l + root - 3, t + h, l + root + 3, t + h + len, 0)
      else if (side === 't') over += overNear(l + root - 3, t - len, l + root + 3, t, 0)
      else if (side === 'l') over += overNear(l - len, t + root - 3, l, t + root + 3, 0)
      else over += overNear(l + w, t + root - 3, l + w + len, t + root + 3, 0)
      if (over === 0) { clear = cost; PLACED.mx = mx; PLACED.my = my; PLACED.tail = len; PLACED.clear = true }
      else if (clear === Infinity && over * 4 + cost < least) { least = over * 4 + cost; PLACED.mx = mx; PLACED.my = my; PLACED.tail = len }
    }
  }
  PLACED.l = L0 + PLACED.mx
  PLACED.t = T0 + PLACED.my
  PLACED.root = across ? clamp(x - PLACED.l, edge, w - edge) : h / 2
  return PLACED
}
