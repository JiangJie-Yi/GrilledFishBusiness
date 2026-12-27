// The screen along the bar between the customers and the kitchen (item 1957, the owner's 「(1)隔板薄薄的? 可以再更好看些。(2) 標號圖示也是，再優化調整一下，並在下方增加QRCode，
// 做為點餐用」): a stout post between every two places, before each place a window of paper with the place's number hung in it, and thick bamboo standing side by
// side in all that's left. It was a lattice painted on a sheet, all along, a small black fish somewhere on it. Where each piece stands along one counter's run
// is worked out here, whatever the places' pitch; the pieces are blender/barscreen.py's.

/** a post's half, the corner's post's, and a window's (blender/barscreen.py's ScreenPost, ScreenCorner, WIN_W) */
export const POST_HALF = 0.024, CORNER_HALF = 0.036, WINDOW_HALF = 0.1
/** from one culm to the next, and how much wider or narrower one may be drawn to fill what's between a window and a post */
export const CULM_PITCH = 0.0455, CULM_GIVES = 0.09
/** a window kept this much off a post at the least, no culm there (its frame against the post's side) */
const TIGHT = 0.002
/** how many kinds of culm there are (ScreenCulm0..3), and the one that's smoked dark */
export const CULM_KINDS = 4, CULM_DARK = 3
/** the kinds one after another along the bar: no two alike side by side, the dark one now and then */
const KINDS = [0, 1, 2, 0, 3, 1, 0, 2, 1, 2, 0, 1, 3, 2, 0, 1, 2, 1, 0, 3, 2, 1] as const

export type ScreenRun = {
  /** the posts' middles along it (the corner's own post not among them) */
  posts: number[]
  /** each place's window's middle, in the places' order */
  windows: number[]
  /** the culms: their middles, how wide each is drawn (of its own width), its kind */
  culms: { at: number; wide: number; kind: number }[]
}
/**
 * One counter's run of the screen, `from` to `to` along it, its places' middles at `places` (in order along it, `from` first). `corner`: which end of it is the corner's post's
 * middle (null: neither); a run's other ends have a post of their own just inside them. A window stands before its place, slid along only as far as a post by it asks.
 */
export function screenRun(from: number, to: number, places: readonly number[], corner: 'from' | 'to' | null): ScreenRun {
  const posts: number[] = [], windows: number[] = [], culms: ScreenRun['culms'] = []
  if (corner !== 'from') posts.push(from + POST_HALF)
  for (let i = 0; i + 1 < places.length; i++) posts.push((places[i] + places[i + 1]) / 2)
  if (corner !== 'to') posts.push(to - POST_HALF)
  // (the bays, one to a place: from the face of the post before it to the face of the one after)
  const faces: [number, number][] = [], inner = corner === 'from' ? posts : posts.slice(1)
  let left = corner === 'from' ? from + CORNER_HALF : posts[0] + POST_HALF
  places.forEach((_, i) => {
    const next = i < places.length - 1 ? inner[i] - POST_HALF : corner === 'to' ? to - CORNER_HALF : to - 2 * POST_HALF
    faces.push([left, next])
    left = next + 2 * POST_HALF
  })
  let k = 0
  places.forEach((x, i) => {
    const [a, b] = faces[i], lo = a + WINDOW_HALF + TIGHT, hi = b - WINDOW_HALF - TIGHT
    // (no room to stand a culm in between it and the post: up against the post, not a gap left there)
    let at = Math.min(Math.max(x, lo), hi)
    const least = CULM_PITCH * (1 - CULM_GIVES)
    if (at - WINDOW_HALF - a < least) at = lo
    if (b - (at + WINDOW_HALF) < least) at = hi
    windows.push(at)
    for (const [p, q] of [[a, at - WINDOW_HALF], [at + WINDOW_HALF, b]]) {
      const room = q - p
      if (room < least) continue
      const n = Math.max(1, Math.round(room / CULM_PITCH)), each = room / n
      for (let j = 0; j < n; j++) culms.push({ at: p + (j + 0.5) * each, wide: each / CULM_PITCH, kind: KINDS[k++ % KINDS.length] })
    }
  })
  return { posts, windows, culms }
}
