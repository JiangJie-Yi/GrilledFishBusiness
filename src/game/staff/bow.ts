/**
 * An apology's bow (item 2023, the owner's 「這邊給個回饋感不夠」, of the button that says sorry to a customer kept waiting): one of the floor's come over beside them, or the owner
 * across the fire, bows to them as a Japanese shop does it: the words first, stood straight, the hands brought together before them as they're said; then down from the waist to thirty degrees
 * in a breath, held there, and up again slower than down; a moment stood before the hands part. A thing done at work, with others eating by: no deeper, no longer.
 *
 * Pure: how far over (0..1 of BOW_OVER) and how far the hands are together (0..1), `t` seconds into it.
 */

/** (s) the hands together by; the bow begun; the time down, held, up; stood after */
export const BOW = { clasp: 0.3, from: 0.5, down: 0.45, held: 0.9, up: 0.6, after: 0.25 }
/** how far over at the bottom of it (radians: thirty degrees) */
export const BOW_OVER = 0.52
/** (s) when the hold's over and they come up: the one it's for has taken it; and the whole of it */
export const BOW_TAKEN = BOW.from + BOW.down + BOW.held
export const BOW_LEN = BOW_TAKEN + BOW.up + BOW.after

const ease = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c) }
/** how far over `t` seconds in */
export const bowAt = (t: number) => (t <= BOW.from || t >= BOW_TAKEN + BOW.up ? 0 : t < BOW_TAKEN ? ease((t - BOW.from) / BOW.down) : 1 - ease((t - BOW_TAKEN) / BOW.up))
/** their face at it: abashed as they say so, their eyes down (faceSheet's 'shy', the mouth going with the words; its 'sad' has tears), shut while they're bent over */
export const bowFace = (t: number) => (bowAt(t) > 0.5 ? 'blink' as const : t < BOW_TAKEN + BOW.up ? 'shy' as const : 'idle' as const)
/** how far the hands are together before them */
export const claspAt = (t: number) => (t <= 0 || t >= BOW_LEN ? 0 : Math.min(ease(t / BOW.clasp), ease((BOW_LEN - t) / BOW.after)))
/** where each hand is, together low before them (their own frame: x by its side, y up, z before them; the staff's figure's units, as scold's HANG_HANDS): on the front of the thighs,
 * the one over the other */
export const BOW_HANDS = [0.05, 0.22, 0.32] as const
