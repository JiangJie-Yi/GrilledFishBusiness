// (item 1947) A bottle's opened before it's drunk from (they drank through the caps). A customer back at their place with one takes it in their right hand and
// draws it up before them, the left takes hold of it, and the right turns the cap off (two turns of the wrist; the ramune's plug pressed down on its marble,
// the milk's paper cap and the little cultured milks' foil lid lifted by an edge), lays it on the bar where a cup would stand, and comes back for the bottle: up
// to the mouth with it, the first sip. The cap lies there till they've gone; a screw cap's put back on as the bottle's taken away. A crown cap's off already,
// opened by the fridge as it's taken out; what's drunk out of a cup (sake, umeshu) is shut again once the cup's poured. Told by the bar's clock, so the bottle, the
// cap and both hands go by the same moment (guestbar/uncapping).
import { keep } from '@/game/system/hotKeep'

/** what shuts each bottle; the cans and the paper packs have none */
export type CapKind = 'screw' | 'crown' | 'paper' | 'foil' | 'plug'
const CAPS: Readonly<Record<string, CapKind>> = {
  greenTea: 'screw', cola: 'screw', sports: 'screw', oolong: 'screw', sake: 'screw', umeshu: 'screw', shochu: 'screw', grapeSoju: 'screw',
  beer: 'crown', darkBeer: 'crown', milk: 'paper', yakult: 'foil', yogurt: 'foil', ramune: 'plug',
}
export const capKind = (id: string): CapKind | null => CAPS[id] ?? null
/** whether its customer opens it themselves at their place and lays its cap by it (`poured`: it's drunk out of a cup) */
export const opensAtPlace = (id: string, poured: boolean) => { const k = capKind(id); return !!k && k !== 'crown' && !poured }

/** where a bottle is: carried back from the fridge; stood at its customer's place; left there, they've gone; the empty taken back for the next one; away on a server's tray */
export type CapWhen = 'carried' | 'set' | 'left' | 'again' | 'cleared'
/** where its cap is: on it; lying by it on the bar; off it (`opened`: they've opened it) */
export function capIs(id: string, poured: boolean, when: CapWhen, opened: boolean): 'on' | 'beside' | 'off' {
  const k = capKind(id)
  if (!k || k === 'crown') return 'off'
  if (poured || !opened) return 'on'
  if (when === 'set' || when === 'left') return 'beside'
  return k === 'screw' ? 'on' : 'off'
}

/** those with a bottle still shut before them (the bar's, filled in each frame): their hands wanted for it, their phone or their book put by, their chopsticks left lying */
export const HANDS_DUE = keep(import.meta.hot, 'HANDS_DUE', new Set<number>())

/** by when each part of it's done (the bar's seconds): the right hand out to it; it's before them, the left hand on it; the right up to its cap; the cap off; lifted; laid on the
 * bar; the right hand back round the bottle, to drink from it (UNCAP_SIP). Or, the one they came with about to toast with them: it's stood back at its place, and their hands home */
export const UNCAP_AT = { out: 0.45, near: 0.95, top: 1.15, off: 1.95, up: 2.12, laid: 2.66, grasp: 3.14, back: 3.66, home: 4.05 } as const
export const UNCAP_SIP = UNCAP_AT.grasp, UNCAP_S = UNCAP_AT.home
/** sat this long before they begin (s): the bottle's down before them by then */
export const UNCAP_AFTER = 0.6

export type Uncap = {
  /** how far out each hand is to it (0 by their side, 1 at it) */
  right: number; left: number
  /** how far the bottle's come from its place to before them */
  near: number
  /** how far the right hand's gone from round its middle up to its cap; and, the cap laid, from there back to its middle */
  top: number; grasp: number
  /** how far round the cap's turned (radians, looked down on: against the clock), and the hand on it (it goes back for the second turn); how far the plug's pressed down; how far a
   * lid's lifted by its edge */
  turn: number; wrist: number; push: number; peel: number
  /** the cap's off; how far up off the bottle; how far on its way over to where it's laid */
  off: boolean; up: number; over: number
  /** the right hand has hold of something */
  held: boolean
}
export const newUncap = (): Uncap => ({ right: 0, left: 0, near: 0, top: 0, grasp: 0, turn: 0, wrist: 0, push: 0, peel: 0, off: false, up: 0, over: 0, held: false })

const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** a turn of the wrist: from here round to there (radians); and how far the cap goes round in each of the two */
const WRIST = [-0.5, 0.65] as const, TURN = 1.15
/** the two turns, and the hand going back between them (s) */
const TWIST = [1.17, 1.44, 1.58, 1.88] as const

/** `t` seconds into it (`back`: to be stood back at its place after), written into `out` */
export function uncapAt(t: number, kind: CapKind, back: boolean, out: Uncap): Uncap {
  const A = UNCAP_AT
  out.right = ss(t, 0, A.out) * (back ? 1 - ss(t, A.back, A.home) : 1)
  out.left = ss(t, A.out + 0.05, A.near) * (back ? 1 - ss(t, A.grasp, A.back - 0.1) : 1)
  out.near = ss(t, A.out, A.near) * (back ? 1 - ss(t, A.grasp, A.back) : 1)
  out.top = ss(t, A.near - 0.04, A.top)
  out.off = t >= A.off
  out.up = ss(t, A.off, A.up)
  out.over = ss(t, A.up - 0.05, A.laid)
  out.grasp = ss(t, A.laid + 0.03, A.grasp)
  out.held = t >= A.out && t < (back ? A.back : A.grasp)
  const screw = kind === 'screw', [a, b, c, d] = TWIST
  out.turn = screw ? TURN * (ss(t, a, b) + ss(t, c, d)) : 0
  out.wrist = screw ? (WRIST[0] * ss(t, A.near, A.top) + (WRIST[1] - WRIST[0]) * (ss(t, a, b) - ss(t, b, c) + ss(t, c, d))) * (1 - ss(t, A.up, A.laid)) : 0
  out.push = kind === 'plug' ? ss(t, 1.2, 1.36) * (1 - ss(t, 1.66, 1.86)) : 0
  out.peel = kind === 'paper' || kind === 'foil' ? ss(t, 1.2, 1.85) * (1 - ss(t, A.up, A.laid - 0.08)) : 0
  return out
}
/** when it's heard to open: the ramune's marble let go as its plug goes home; the others as the cap comes off */
export const uncapHeard = (kind: CapKind) => (kind === 'plug' ? 1.34 : UNCAP_AT.off)
