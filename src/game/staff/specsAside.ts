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
