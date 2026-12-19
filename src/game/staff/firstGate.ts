/**
 * (item 1493) The owner through the bar's first gate (the till counter's end) and on along the till counter beside it: too narrow for him as
 * he is, he draws himself in to go by (the owner's 「如果過窄人物就會縮腹彼此讓道」, 12-13), as a cartoon's squeezed through, his head too, his
 * waddle held, his hands in before him (a plate in them held by its near half), kept to the line down the middle of what's clear and turned
 * along it; out past it, himself again. Pure: staff/Boss draws him so (and keeps him so on his way, and walked by the keys), guestbar/ownerWalker
 * his figure out in his stead (lighting the stone lantern, serving), roasting/barGate swings the gate's leaf the wider.
 *
 * What's by his way there (tests/e2e/_door1493.mjs outside git, 12-11; the world's metres from the doorway's middle, `out` toward the floor's
 * side of it, `off` along the bar toward its end, the till counter's side): at his head's height (0.94 to 1.54 over the floor on the floor's
 * side) the bar's bamboo lip ends 0.36 to the bar's side of the middle line and the till counter's marble top's edge (1.29 to 1.38 up) is
 * 0.394 to the other, that edge running on along the till counter from 1.1 in to 0.6 out; his head's 0.50 either side of his middle at its
 * widest (1.2 to 1.3 up from his feet) and round (1.15 front to back): 14 cm of it into each, the lip's end and the marble, whatever way he
 * took. At his belly's height, the bar's top's end (0.361), the leaf swung open along the bar's end (its tip 0.255 from the middle line at
 * 1.4 rad), the warmer inside (0.502) and the till counter's body (0.534); his belly's 0.45 either side of his middle.
 */
import { GATE_TURN, type TurnMeasures } from './gateTurn'

export const FIRST_GATE = {
  /** wholly drawn in from this far out on the floor's side of the doorway's middle (his feet, the world's metres) to this far in on the
   * kitchen's; eased in and out over `ease` past those: as long as his head's widest is alongside the till counter's top, which ever way he
   * faces (its middle's 0.08 before his feet, and it's round: 0.66 before them, 0.49 behind). Out 1.4, not 0.9: walked in from the floor,
   * his round head is over the marble's end (0.6 out) from his feet 1.26 out, and the spring's a step behind as he walks; from 0.9, at
   * the keys' pace (1.8 m/s) he was a tenth of the way in at 1.0 and his head, swaying 0.12 either way as he waddled, 4.8 cm into the
   * marble and the bell's base on it (tests/e2e/_trips1476.mjs, 12-13), the figure out in his stead at 10 frames a second 4.5 */
  out: 1.4, in: 1.35, ease: 0.3,
  /** wholly as far as this either side of the doorway's middle line, and none of it past `side + ease` (going by on the floor's side) */
  side: 0.3,
  /** how much narrower across he's drawn wholly in (his head 0.34 either side, his belly 0.31), how much taller, how much deeper front to back */
  // (item 1678, the owner's 「這樣不對吧! 門應該夠走」: the kitchen slid 0.4 off the till, the doorway's that much wider (0.96 to 1.36 at his feet,
  // 0.9 to 1.3 at the bar top's lip, the marble 0.594 off its middle): his head (0.5 either side) and belly (0.45) go by as he is, 6 and 11 cm
  // to spare, so he isn't drawn in at all; still kept to the line, turned along it, his waddle held, his hands in)
  wide: 0, tall: 0, deep: 0,
  /** the line he's kept to through it: this far toward the till counter's side of the doorway's middle, the middle of what's clear at his
   * head's height (his head drawn in, 3.7 cm off the lip's end and the marble either side) */
  aim: 0.017,
  /** the leaf swung open this far (rad), not barGate's 1.4 (its tip 0.255 off the middle line there: 3.4 cm into his belly drawn in): at 1.5,
   * 0.342, 5.3 cm clear of it. Item 1609: a quarter turn, square to the doorway, on its double-acting hinge (game/staff/gateSwing's
   * GATE_LEAF: turned about the barrel on the face it swings toward, it goes no further without going into the post), thinner: its inner
   * face 0.39 off the middle line, its hinges' leaves 0.38, 9 cm clear of his belly */
  open: Math.PI / 2,
  /** walked by the keys: how quickly he's kept to that line and turned along it, wholly drawn in and heading through (a share of it a metre
   * walked); and heading how near along it (the cosine of how far off it he's turned) it's wholly so, and none of it */
  keep: 8, heading: [0.9, 0.6],
  /** his turn at it, as the staff take theirs (game/staff/gateTurn, item 1459): asked for from `wait` short of its line (along his way, the
   * world's metres), and while it's someone else's (coming through it the other way, or just ahead the same way) stood `hold` short of it,
   * slowed to that over `slow`. Its leaf swung open toward him for them reaches 1.02 in on the line he's kept to and 1.15 at his belly's
   * side toward its hinge (0.62 and 0.76 out on the floor's side), his legs 0.45 before his feet: from 1.62 short of it he's clear. 12-13
   * he'd stopped 1.35 in to give way to one coming in from the floor, and the leaf they pushed swung 5 cm into his legs, twice */
  // (item 1678: the leaf as long again as the doorway's wider (0.47 to 0.67 of the bar's, 1.34 m), pushed open toward him it reaches 1.53 in
  // past his legs' 0.45: stood 2.0 short, 2.4 asked)
  wait: 2.4, hold: 2.0, slow: 0.4,
} as const

/** (item 1493) his turn at the first gate: gateTurn's measures, asked for from further off (FIRST_GATE.wait); his id among those taking it */
export const BOSS_TURN: TurnMeasures = { ...GATE_TURN, wait: FIRST_GATE.wait }
export const BOSS_TURN_ID = 'boss'

/** waiting his turn at the first gate, `to` short of its line (the world's metres): his pace's share, slowed to a stop FIRST_GATE.hold short */
export const turnPace = (to: number) => Math.min(1, Math.max(0, (to - FIRST_GATE.hold) / FIRST_GATE.slow))

const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
const unit = (k: number) => Math.min(1, Math.max(0, k))

/** (item 1646) how far he's drawn in (0 to 1) with his feet `out` and `off` of a doorway's middle as `m` has it: wholly from `in` back from its line to `out`
 * beyond it and `side` either side of the line through it, eased in and out over `ease` past those (the world's metres) */
export type ThroughMeasures = { out: number; in: number; ease: number; side: number }
export function throughIn(out: number, off: number, m: ThroughMeasures) {
  return smooth((m.out + m.ease - out) / m.ease) * smooth((out + m.in + m.ease) / m.ease) * smooth((m.side + m.ease - Math.abs(off)) / m.ease)
}
/** how far he's drawn in (0 to 1) with his feet `out` (toward the floor's side) and `off` (along the bar) of the doorway's middle, the world's metres */
export const firstGateIn = (out: number, off: number) => throughIn(out, off, FIRST_GATE)

/**
 * (item 1646) And through the way in's sliding door (bar's DOOR_LANE: its open way 1.12 across), out to a cat at it or to light the stone lantern and
 * in again, both of his figures: his head's 0.50 either side of his middle, swaying 0.12 as he waddles, his belly 0.48, and the open way's 0.56 either
 * side of its middle line: his head went 1.7 cm into the edge of the leaves slid open and his belly 1.8, the length of the doorway, and on his way to it
 * from the aisle, slanting over to its middle, his belly 2 into the shoe cupboard's end (tests/e2e/_trips1476.mjs outside git, 12-13). From the leaves'
 * line (the world's metres, his feet): `in` back into the shop, `out` toward the street, wholly drawn in from where the first of that was to the last
 * of it, a step before it as he walks (the spring a quarter of a second behind); `side` either side of the line through its middle, there and on his
 * way to it slanting over from the aisle. Out past it, where he stands to the cat and to the stone lantern (2.3 and 1.6 out, 1.8 and 1.7 off that
 * line), not at all
 */
export const DOOR_SQUEEZE: ThroughMeasures = { out: 1.2, in: 1.2, ease: 0.3, side: 0.35 }
export const doorIn = (out: number, off: number) => throughIn(out, off, DOOR_SQUEEZE)

/** the spring it's eased by: a stiffness and a damping, a little under half damped (guestbar/ownerWalker's SUCK's): out past it, a little wider
 * than he is for a moment and settling */
export const SUCK_SPRING = { k: 90, c: 9 } as const
/** `s` (how far he's drawn in, how fast that's changing) after `dt` (s, in `n` steps, a fiftieth of a second at the most), toward `to`:
 * the whole frame's step, a long one too (guestbar/ownerWalker's took no more than 0.05 of it, and at 10 frames a second it was drawn
 * in half as fast as he walked) */
export function suckStep(s: { at: number; vel: number }, to: number, dt: number, n = Math.max(4, Math.ceil(dt / 0.02))) {
  for (let i = 0; i < n; i++) {
    const h = dt / n
    s.vel += (SUCK_SPRING.k * (to - s.at) - SUCK_SPRING.c * s.vel) * h
    s.at += s.vel * h
  }
  return s
}

/** his size drawn in `k` (0 to 1; a little past either as the spring easing it swings): across, up, front to back, as shares of his own */
export const drawnIn = (k: number): [number, number, number] => [1 - FIRST_GATE.wide * k, 1 + FIRST_GATE.tall * k, 1 + FIRST_GATE.deep * k]

/** (item 1646) how far he's to be drawn in (0 to 1) for what of him's `half` out from his middle as he is to be no further out than `room`
 * (somewhere narrower than he is: as much as it asks, no more). Item 1678: drawn in he's no narrower (FIRST_GATE.wide 0), only held still,
 * his waddle, rock and sway (his head a few cm either way) and his hands in: wholly, wherever there's less room than that */
export const drawnFor = (room: number, half: number) => FIRST_GATE.wide > 0 ? unit((1 - room / half) / FIRST_GATE.wide) : room < half ? 1 : 0

/** on his way, drawn in `k`: where he's kept across it (`off` of the doorway's middle, the world's metres), eased onto the line through it */
export const keptOn = (off: number, k: number) => off + (FIRST_GATE.aim - off) * unit(k)

/** how far round (rad) from facing `yaw` to facing along the way through (`way`), either way along it, the nearer */
export function alongWay(yaw: number, way: number) {
  let d = Math.atan2(Math.sin(way - yaw), Math.cos(way - yaw))
  if (d > Math.PI / 2) d -= Math.PI
  else if (d < -Math.PI / 2) d += Math.PI
  return d
}

/** walked by the keys: how much he's heading through (0 to 1), facing `yaw`, the way through `way` (heading across it, none: not pulled about) */
export const headingThrough = (yaw: number, way: number) =>
  smooth((Math.abs(Math.cos(way - yaw)) - FIRST_GATE.heading[1]) / (FIRST_GATE.heading[0] - FIRST_GATE.heading[1]))

/** walked by the keys, drawn in and heading through `k`: where he's left across the way (`off`, as keptOn's) after walking `walked` metres */
export const keptTo = (off: number, k: number, walked: number) => off + (FIRST_GATE.aim - off) * Math.min(1, walked * FIRST_GATE.keep) * unit(k)

/** walked by the keys, drawn in and heading through `k`: his turn (rad) after walking `walked` metres, turned toward the way through (`way`) */
export const turnedAlong = (yaw: number, way: number, k: number, walked: number) => yaw + alongWay(yaw, way) * Math.min(1, walked * FIRST_GATE.keep) * unit(k)

/** how far a gate's leaf swings open (rad), `open` as it does at the others: the wider at the first */
export const openFor = (open: number, first: boolean) => (first ? Math.max(open, FIRST_GATE.open) : open)
