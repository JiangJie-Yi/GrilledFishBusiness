/**
 * (item 2034, the owner's 「門口名人簽名是漸進式獲得」) Something for the wall by the way in, made at their own place at the bar: their meal over and their mouth
 * wiped, before they get up. A name's asked for by the owner on a blank board of his, up over the rail to them; they take it, lean it on the bar's edge, write on it,
 * hold it out to him in both hands with a word and a bow, and set it on the rail for him to take. A wrestler's hand is pressed on it, a photograph signed. A
 * customer's own note's written the same way on a paper of theirs; a keepsake (a snap, a wooden tag) comes straight up off their lap, as the present for him does
 * (./parcel). How far along each of it is, at each moment; where: guestbar/signGift, drawn: guestbar/signHeld. Pure
 */
const ease = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** a board of the owner's signed; a hand pressed on it; a photograph signed; a note of their own; a keepsake just given */
export type How = 'board' | 'press' | 'photo' | 'note' | 'give'
/** how long their hand's at it (s, the bar's clock) */
export const WRITES: Readonly<Record<How, number>> = { board: 4.6, press: 1.9, photo: 2.4, note: 3.4, give: 0 }
/** down behind the rail, on the owner's side; up on it; in their lap; before them, leant on the bar's edge; held out to him */
export type Spot = 'under' | 'rail' | 'lap' | 'desk' | 'out'
/** when each of it is (s from its start): it's on its way down before them; the pen's on it, and off it; held out; their word said; set on the rail; their hands
 * off it (their part's over); taken by the owner */
export type Plan = { how: How; asked: boolean; down: number; from: number; to: number; out: number; says: number; lays: number; over: number; gone: number }
const DOWN_S = 0.8, OUT_S = 0.6, LAY_S = 0.6
export function signPlan(how: How): Plan {
  const asked = how !== 'note' && how !== 'give', down = asked ? 2 : 0.5
  const from = how === 'give' ? 0 : down + DOWN_S + 0.4, to = how === 'give' ? -0.35 : from + WRITES[how], out = to + 0.85, lays = out + 2.05
  return { how, asked, down, from, to, out, says: out + OUT_S + 0.05, lays, over: lays + 0.5, gone: lays + 2 }
}
/** how long (s, the bar's clock) one sits on for him to be back at his fire, to be asked, or to hold it out to him: longer, it isn't asked for (told of after), or it's set on the rail for him */
export const WAITS = 10
/** how long it takes him to have it down off the rail */
const TAKE_S = 0.55
/** him away from his fire (`here`), it stays as it is: what's written before them (no longer than WAITS, `waited` so far), or on the rail till he's there to take it. How far into it it may be, `t` by the clock, `was` a moment ago */
export function signGoesTo(p: Plan, t: number, was: number, here: boolean, waited: number): number {
  if (here) return t
  if (was <= p.out && waited < WAITS) return Math.min(t, p.out)
  return was <= p.gone - TAKE_S ? Math.min(t, p.gone - TAKE_S) : t
}
/** where it is (on its way from `a` to `b`, `k` of it); how far out to it the right hand and the left are, how much of the right's at the pen, not at its side of the
 * paper; whether it's in their hands; how much is written (0 .. 1); how far they're bowed over it, their eyes up at the owner; how big it's drawn (coming up from
 * behind the rail, going down behind it) */
export type SignBeat = { a: Spot; b: Spot; k: number; right: number; left: number; pen: number; held: boolean; write: number; bow: number; face: number; big: number }
export const newBeat = (): SignBeat => ({ a: 'under', b: 'rail', k: 0, right: 0, left: 0, pen: 0, held: false, write: 0, bow: 0, face: 0, big: 1 })
export function signBeat(p: Plan, t: number, o: SignBeat): SignBeat {
  const go = (a: Spot, b: Spot, k: number) => { o.a = a; o.b = b; o.k = k }, writes = p.how !== 'give'
  if (t >= p.gone - TAKE_S) go('rail', 'under', ease(t, p.gone - TAKE_S, p.gone))
  else if (t >= p.lays - LAY_S) go('out', 'rail', ease(t, p.lays - LAY_S, p.lays))
  else if (t >= p.out) go(writes ? 'desk' : 'lap', 'out', ease(t, p.out, p.out + OUT_S))
  else if (writes && t >= p.down) go(p.asked ? 'rail' : 'lap', 'desk', ease(t, p.down, p.down + DOWN_S))
  else if (p.asked) go('under', 'rail', ease(t, 0.25, 0.95))
  else go('lap', 'lap', 1)
  const takes = p.asked ? p.down - 0.02 : 0.45, from = p.asked ? p.down - 0.55 : 0, off = ease(t, p.over - 0.45, p.over)
  o.left = ease(t, from, takes) * (1 - off)
  o.right = o.left
  o.pen = writes ? ease(t, p.down + DOWN_S, p.from - 0.05) * (1 - ease(t, p.to + 0.1, p.to + 0.7)) : 0
  o.held = t >= takes && t < p.over - 0.45
  o.write = writes ? Math.min(1, Math.max(0, (t - p.from) / (p.to - p.from))) : 1
  // (up at him as he asks, and as it's held out; then the bow, and over with it as they come up)
  o.face = Math.max(p.asked ? ease(t, 0.35, 0.7) * (1 - ease(t, 1.35, 1.7)) : 0, ease(t, p.out + 0.25, p.out + OUT_S) * (1 - ease(t, p.says + 0.55, p.says + 0.8)))
  o.bow = Math.sin(Math.PI * ease(t, p.says + 0.4, p.says + 1.15))
  o.big = (p.asked ? ease(t, 0.2, 0.45) : 1) * (1 - ease(t, p.gone - 0.2, p.gone))
  return o
}

/** how many lines it's written in, down a board from the right, as upright writing goes, or along a note from the top; and a photograph's one, low on it */
export const LINES: Readonly<Record<How, { n: number; upright: boolean }>> = { board: { n: 3, upright: true }, press: { n: 1, upright: false }, photo: { n: 1, upright: false }, note: { n: 4, upright: false }, give: { n: 1, upright: false } }
/** where the pen's tip is (`u` across the picture from its left, `v` down it from its top: 0 .. 1), how far it's up off it (0 .. 1: between one line and the next), which
 * line it's on and how far along that */
export type PenAt = { u: number; v: number; up: number; line: number; along: number }
export const newPen = (): PenAt => ({ u: 0.5, v: 0.5, up: 0, line: 0, along: 0 })
const MARGIN = 0.1, NEXT = 0.16
export function penAt(how: How, k: number, o: PenAt): PenAt {
  if (how === 'photo') { o.u = 0.56 + 0.34 * k; o.v = 0.87 + 0.035 * Math.sin(k * 34); o.up = 0; o.line = 0; o.along = k; return o }
  const { n, upright } = LINES[how], x = Math.min(n - 1e-6, Math.max(0, k) * n), i = Math.floor(x), f = x - i, last = i === n - 1
  const back = last ? 0 : Math.max(0, (f - (1 - NEXT)) / NEXT), done = last ? f : Math.min(1, f / (1 - NEXT))
  const along = MARGIN + (1 - 2 * MARGIN) * (done - ease(back, 0, 1)), over = (i + 0.5 + ease(back, 0, 1) + 0.3 * (1 - back) * (0.7 * Math.sin(x * 26) + 0.3 * Math.sin(x * 61 + 1))) / n
  o.u = upright ? 1 - over : along
  o.v = upright ? along : over
  o.up = Math.sin(Math.PI * back)
  o.line = i
  o.along = MARGIN + (1 - 2 * MARGIN) * done
  return o
}
/** a hand pressed on the board: how far down on it it is (0 up over it .. 1 flat on it), and whether its print's there to be seen (as it comes up off it) */
export const pressAt = (k: number) => ease(k, 0.02, 0.24) * (1 - ease(k, 0.72, 0.98))
export const printed = (k: number) => k > 0.74
