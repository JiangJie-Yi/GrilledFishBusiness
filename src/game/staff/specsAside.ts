/**
 * (item 1675, the owner's 「眼鏡放旁邊」) the owner's glasses put down by his pillow as he lies back, and taken up and put on again of a
 * morning once he's sat up and stretched (game/staff/bossWake's WAKE_SPECS): off his face and down beside it on the futon's mattress
 * (staff/specsAside, staff/Boss), and back, eased in and out, lifted over on the way as a hand carries them. Item 1110 had them shrunk to
 * nothing as he lay back; item 1675 has them there to be seen, his eyes a 3 each while he's awake without them (scene/people/faceSheet)
 */
/** how long they take to go (s) */
export const SPECS_S = 0.45
/** how high they're lifted on the way at the most, of how far they go */
export const SPECS_LIFT = 0.35
/** farther than this (m in the room) they're put straight where they go: a jump in time or the page come back to, nobody carrying them */
export const SPECS_FAR = 1.2
const easeIO = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)
/** `t` seconds on their way: how far along (`k`, 0 where they were .. 1 there, eased), how much of SPECS_LIFT they're up (`lift`: none at
 * either end) and whether they're there (`done`) */
export function specsFlight(t: number): { k: number; lift: number; done: boolean } {
  const u = Math.min(1, Math.max(0, t / SPECS_S))
  return { k: easeIO(u), lift: 4 * u * (1 - u), done: u >= 1 }
}

/**
 * (item 1675 upstairs too, the owner's 「員工也是套用老闆的那套標準」) the glasses of one asleep up there, stood on the floor by their pillow: how far out from their mattress's `edge` (the room's x;
 * `sd` which way out from it), for a pair `deep` from its front to its folded arms: in the middle of what floor there is, out from under their head where there's plenty; null with too little
 * (put away for the night). `near`: where whatever else is there begins (a wall, the next futon, the little screens)
 */
export function specsOnFloor(edge: number, sd: 1 | -1, deep: number, near: readonly number[]): number | null {
  let room = Infinity
  for (const x of near) { const d = (x - edge) * sd; if (d >= 0 && d < room) room = d }
  return room < deep + 0.012 ? null : Math.min(0.2, (room - deep) / 2)
}

/** (item 1773) what one of his figures that does his glasses (the shop's, the room upstairs') says of them as it's drawn: off his head
 * (`off`: by the pillow, or on their way there), or on their way back onto it and not on yet (`coming`) */
export type SpecsSay = { off: boolean; coming: boolean }
/**
 * (item 1773, the owner's 「是沒戴眼鏡的時候，眼睛才變成3」: his glasses on at the bar, his eyes a 3 each) whether his face is drawn bare (his
 * open eyes a 3 each: staff/Boss's atlas), by what each of his figures drawn now says of his glasses (null: that one's not drawn, it says
 * nothing): bare while one of them has them off his head or not on yet. It was set bare as they came off and back as one of them had them
 * on again: the room upstairs let go of with them off (looked away from as he slept up there, or him gone from its futon) never had them on
 * again, and he came down to the shop with them on, a 3 each, all the next day
 */
export function bareOf(says: readonly (SpecsSay | null)[]): boolean {
  for (let i = 0; i < says.length; i++) { const s = says[i]; if (s && (s.off || s.coming)) return true }
  return false
}
