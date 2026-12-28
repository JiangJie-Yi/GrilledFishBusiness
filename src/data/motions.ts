/**
 * (item 1529, the owner's 「給角色套動作如何？這樣就可以因應不同狀況去發揮了」) The customers' actions, each a short clip of key poses over
 * its time (0 to 1): the body leant forward (+) or back, turned to their left (+), lifted (+); the head up (+) or down, turned to their left
 * (+); each hand where it's held (the figure's own frame: x to their left, y up from the foot of the body, z before them; their right hand at
 * -x) and how it's turned (over toward them about its across, `turn`; about its front, `roll`); a face. game/guests/motion plays them over
 * whatever they're doing (sat, walking, eating), in from it and out to it again: the body's and the head's added to theirs, the hands' and the
 * face's put over theirs, a higher `prio` over a lower and a hand to one action at a time. Their bodies are round and their hands mitts with
 * no arms (blender/folk.py): no skeleton's actions fit them, so they're keyed here by hand, each with a wind-up before it and a follow-through
 * after (anticipation, overshoot), eased into and out of each key.
 * The figure's measure (blender/folk.py, FolkFigure): the head's middle 0.80 up, 0.27 round (its top 1.07, its face 0.27 out, the mouth
 * about (0, 0.70, 0.26)), turned about the neck at 0.56; the shoulders (±0.2, 0.6, 0.08); the hands' mitts 0.075 round, at rest at
 * (±0.31, 0.26, 0.05), at most 0.66 from the shoulder (FolkFigure's ARM_MOST); the bar's top 0.29 up for a grown-up sat at it.
 */
export type Vec3 = readonly [number, number, number]
/** a hand to the place the action's asked toward (a toast: between the two of them, the figure's frame), this far off it */
export type Toward = { readonly to: Vec3 }
/** the faces an action puts on (scene/people/faceSheet's GUEST_FACES): eyes shut in arcs (happy), that and the mouth open (laugh), half
 * shut (half), drooping (tired), the mouth wide (talkWide), shut (blink: asleep, item 1550), in tears (cry: the wasabi, item 1967) */
export type MotionFace = 'happy' | 'laugh' | 'surprised' | 'tired' | 'talkWide' | 'half' | 'shy' | 'blink' | 'cry'

export type MotionKey = {
  /** where in the action (0 to 1) */
  readonly at: number
  readonly lean?: number
  readonly turn?: number
  readonly rise?: number
  readonly pitch?: number
  readonly yaw?: number
  readonly right?: Vec3 | Toward
  readonly left?: Vec3 | Toward
  readonly rightTurn?: number
  readonly leftTurn?: number
  readonly rightRoll?: number
  readonly leftRoll?: number
  /** (item 2026) at a door: how far their hand's out to it (1: on it), and how much of its way it's been drawn */
  readonly grip?: number
  readonly door?: number
}

export type Motion = {
  /** how long it takes (ms) */
  readonly ms: number
  /** over others: a higher over a lower, for the hands and the face */
  readonly prio: number
  /** the share of its time it takes to come in from what they're doing, and to go back to it */
  readonly in: number
  readonly out: number
  /** sat on a stool only, or anywhere (stood, walking) */
  readonly where: 'sat' | 'any'
  /** done while they eat too (none with a hand: the chopsticks are in one) */
  readonly eating?: boolean
  /** with the other hand, the other way about (mirrored), if the hand it's keyed for is busy */
  readonly either?: boolean
  /** the place its hands go toward (Toward) when none's asked */
  readonly toward?: Vec3
  /** the faces it puts on, from and to shares of its time */
  readonly faces?: readonly (readonly [number, number, MotionFace])[]
  readonly keys: readonly MotionKey[]
}

/** the hands at rest (FolkFigure's REST), where an action keyed from them comes out of and goes back to */
const R0: Vec3 = [-0.31, 0.26, 0.05]
const L0: Vec3 = [0.31, 0.26, 0.05]
/** (item 1550) the hands gone limp, dozing: down by their sides a little before them */
const LIMP_R: Vec3 = [-0.3, 0.2, 0.09]
const LIMP_L: Vec3 = [0.3, 0.2, 0.09]
/** (item 1526) palm to palm before the chest for their food */
const PRAY_R: Vec3 = [-0.02, 0.53, 0.3]
const PRAY_L: Vec3 = [0.02, 0.53, 0.3]

export const MOTIONS = {
  /** (item 1526, now one of these) their food come, hands together before the chest a moment (開動了, いただきます), the eyes shut, a small
   * bow over them; started by the shop (GuestBar3D's `gassho`), its time game/guests/pairTalk's GASSHO_MS */
  gassho: {
    ms: 1600, prio: 5, in: 0.2, out: 0.25, where: 'sat',
    faces: [[0.25, 0.85, 'happy']],
    keys: [
      { at: 0, right: PRAY_R, left: PRAY_L, rightTurn: -1.45, leftTurn: -1.45, pitch: 0, lean: 0 },
      { at: 0.45, pitch: -0.22, lean: 0.07 },
      { at: 0.9, pitch: 0, lean: 0 },
      { at: 1, right: PRAY_R, left: PRAY_L, rightTurn: -1.45, leftTurn: -1.45 },
    ],
  },
  /** a small bow back (会釈) to the welcome as they come in: a breath up first, down, held a beat, up a little past where they were */
  bow: {
    ms: 1300, prio: 2, in: 0.12, out: 0.15, where: 'any',
    faces: [[0.2, 0.85, 'happy']],
    keys: [
      { at: 0, lean: 0, pitch: 0 },
      { at: 0.14, lean: -0.03, pitch: 0.04 },
      { at: 0.4, lean: 0.24, pitch: -0.28 },
      { at: 0.6, lean: 0.24, pitch: -0.28 },
      { at: 0.86, lean: -0.02, pitch: 0.03 },
      { at: 1, lean: 0, pitch: 0 },
    ],
  },
  /** waving goodbye (bye-bye): the hand up by the head, palm out, rocked from side to side, slowing, and down */
  wave: {
    ms: 2000, prio: 3, in: 0.14, out: 0.2, where: 'any', either: true,
    faces: [[0.12, 0.9, 'happy']],
    keys: [
      { at: 0, right: R0, rightTurn: 0, rightRoll: 0, pitch: 0, lean: 0 },
      { at: 0.12, right: [-0.3, 0.6, 0.2], rightTurn: -0.8 },
      { at: 0.24, right: [-0.36, 0.98, 0.2], rightTurn: -1.4, rightRoll: 0.4, pitch: 0.06, lean: -0.03 },
      { at: 0.36, right: [-0.28, 1.0, 0.2], rightRoll: -0.4 },
      { at: 0.48, right: [-0.4, 0.98, 0.2], rightRoll: 0.4 },
      { at: 0.6, right: [-0.28, 1.0, 0.2], rightRoll: -0.4 },
      { at: 0.72, right: [-0.4, 0.98, 0.2], rightRoll: 0.4 },
      { at: 0.84, right: [-0.34, 0.9, 0.2], rightTurn: -1.2, rightRoll: 0, pitch: 0.04, lean: -0.02 },
      { at: 1, right: [-0.31, 0.32, 0.08], rightTurn: 0, rightRoll: 0, pitch: 0, lean: 0 },
    ],
  },
  /** a hand up for the staff (すみません！) as they give their order: up straight (out by the head's side, not through it), a little higher
   * again to be seen, held, and down */
  raise: {
    ms: 1900, prio: 3, in: 0.12, out: 0.2, where: 'sat', either: true,
    faces: [[0.18, 0.55, 'talkWide']],
    keys: [
      { at: 0, right: R0, rightTurn: 0, pitch: 0, lean: 0 },
      { at: 0.14, right: [-0.34, 0.66, 0.22], rightTurn: -0.9 },
      { at: 0.28, right: [-0.3, 1.14, 0.12], rightTurn: -1.55, pitch: 0.1, lean: -0.04 },
      { at: 0.42, right: [-0.31, 1.17, 0.13] },
      { at: 0.62, right: [-0.31, 1.13, 0.12], pitch: 0.08, lean: -0.03 },
      { at: 0.84, right: [-0.36, 0.6, 0.2], rightTurn: -0.5, pitch: 0, lean: 0 },
      { at: 1, right: [-0.31, 0.3, 0.07], rightTurn: 0 },
    ],
  },
  /** a toast (乾杯) with the one they came with, the first sip of their drinks together: the drink up off the bar, drawn back a little (the
   * wind-up), out to meet theirs between them and touched, off it again; then drunk (the sip goes on: GuestBar3D pauses it for this, its
   * time the pause's, game/guests/motionCues' TOAST_S) */
  cheers: {
    ms: 1600, prio: 4, in: 0.22, out: 0.3, where: 'sat', toward: [-0.1, 0.62, 0.45],
    faces: [[0.15, 1, 'happy']],
    keys: [
      { at: 0, right: { to: [0, 0.05, -0.1] }, rightTurn: -0.3, lean: 0 },
      { at: 0.3, right: { to: [0, 0.07, -0.06] }, rightTurn: -0.2, lean: 0.04 },
      { at: 0.46, right: { to: [0, 0, 0] }, rightTurn: -0.15, lean: 0.07 },
      { at: 0.56, right: { to: [0, 0.03, -0.05] }, lean: 0.05 },
      { at: 1, right: { to: [0, 0.05, -0.12] }, rightTurn: -0.3, lean: 0 },
    ],
  },
  /** a good laugh: thrown back, shaking with it, doubled over, and getting their breath (no hands: done eating too) */
  laugh: {
    ms: 2200, prio: 2, in: 0.06, out: 0.2, where: 'any', eating: true,
    faces: [[0.04, 0.9, 'laugh']],
    keys: [
      { at: 0, lean: 0, pitch: 0, rise: 0 },
      { at: 0.08, lean: -0.12, pitch: 0.2, rise: 0.015 },
      { at: 0.17, lean: 0.03, pitch: 0.08, rise: 0 },
      { at: 0.26, lean: -0.09, pitch: 0.17, rise: 0.012 },
      { at: 0.35, lean: 0.05, pitch: 0.05, rise: 0 },
      { at: 0.45, lean: -0.06, pitch: 0.13, rise: 0.01 },
      { at: 0.58, lean: 0.12, pitch: -0.08, rise: 0 },
      { at: 0.7, lean: 0.06, pitch: 0, rise: 0.006 },
      { at: 0.82, lean: 0.02, pitch: 0.03, rise: 0 },
      { at: 1, lean: 0, pitch: 0, rise: 0 },
    ],
  },
  /** nodding along (はい、はい): a little up first, down, up, down less (the head alone: done eating too) */
  nod: {
    ms: 1100, prio: 1, in: 0.08, out: 0.12, where: 'any', eating: true,
    keys: [
      { at: 0, pitch: 0 },
      { at: 0.14, pitch: 0.05 },
      { at: 0.34, pitch: -0.3 },
      { at: 0.52, pitch: 0.02 },
      { at: 0.7, pitch: -0.2 },
      { at: 0.88, pitch: 0.01 },
      { at: 1, pitch: 0 },
    ],
  },
  /** a stretch, full and sat back after their meal: hands together before them in a hunch (the wind-up), pushed out and up over the head
   * (out before the face, as arms would hold them, not up through it) as they lean back, swayed one way and the other, spread wide and down
   * at their sides */
  stretch: {
    ms: 3200, prio: 3, in: 0.1, out: 0.16, where: 'sat',
    faces: [[0.22, 0.74, 'happy']],
    keys: [
      { at: 0, right: R0, left: L0, rightTurn: 0, leftTurn: 0, lean: 0, pitch: 0, turn: 0, rise: 0 },
      { at: 0.12, right: [-0.06, 0.48, 0.3], left: [0.06, 0.48, 0.3], rightTurn: -0.6, leftTurn: -0.6, lean: 0.06, pitch: -0.06 },
      { at: 0.21, right: [-0.06, 0.82, 0.46], left: [0.06, 0.82, 0.46], rightTurn: -1.2, leftTurn: -1.2 },
      { at: 0.32, right: [-0.08, 1.2, 0.04], left: [0.08, 1.2, 0.04], rightTurn: -1.6, leftTurn: -1.6, lean: -0.18, pitch: 0.24, rise: 0.02 },
      { at: 0.48, right: [-0.13, 1.21, 0.02], left: [0.03, 1.21, 0.02], turn: 0.09, lean: -0.2 },
      { at: 0.62, right: [-0.03, 1.21, 0.02], left: [0.13, 1.21, 0.02], turn: -0.09, lean: -0.2 },
      { at: 0.72, right: [-0.08, 1.2, 0.04], left: [0.08, 1.2, 0.04], turn: 0, lean: -0.16, pitch: 0.2 },
      { at: 0.79, right: [-0.4, 1.05, 0.06], left: [0.4, 1.05, 0.06] },
      { at: 0.86, right: [-0.46, 0.68, 0.06], left: [0.46, 0.68, 0.06], rightTurn: -0.5, leftTurn: -0.5, lean: 0.02, pitch: -0.03, rise: 0 },
      { at: 1, right: R0, left: L0, rightTurn: 0, leftTurn: 0, lean: 0, pitch: 0 },
    ],
  },
  /** waiting long for their food, up off the seat a little and the neck out over the bar for the kitchen, looking along it one way and the
   * other, back down with a sigh (the body and the head: a drink in hand or not) */
  crane: {
    ms: 3000, prio: 2, in: 0.12, out: 0.18, where: 'sat',
    keys: [
      { at: 0, lean: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.14, lean: 0.14, rise: 0.035, pitch: 0.12, yaw: 0 },
      { at: 0.34, pitch: 0.1, yaw: 0.38 },
      { at: 0.42, yaw: 0.38 },
      { at: 0.6, pitch: 0.08, yaw: -0.34 },
      { at: 0.68, yaw: -0.34 },
      { at: 0.82, lean: 0.03, rise: 0, pitch: -0.04, yaw: 0 },
      { at: 1, lean: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** a yawn, late in the night: a breath in, the head back and the hand over the open mouth, held, down, slumped a moment */
  yawn: {
    ms: 2600, prio: 2, in: 0.1, out: 0.18, where: 'any', either: true,
    faces: [[0.1, 0.24, 'half'], [0.24, 0.62, 'talkWide'], [0.62, 0.95, 'tired']],
    keys: [
      { at: 0, right: R0, rightTurn: 0, pitch: 0, lean: 0, rise: 0 },
      { at: 0.16, right: [-0.18, 0.5, 0.28], rightTurn: -0.8, pitch: 0.1, lean: -0.03 },
      { at: 0.3, right: [-0.03, 0.77, 0.29], rightTurn: -1.25, pitch: 0.3, lean: -0.08, rise: 0.01 },
      { at: 0.56, right: [-0.03, 0.78, 0.29], pitch: 0.32, lean: -0.08 },
      { at: 0.72, right: [-0.2, 0.42, 0.24], rightTurn: -0.5, pitch: 0.04, lean: 0.03, rise: 0 },
      { at: 0.86, pitch: -0.07, lean: 0.04 },
      { at: 1, right: R0, rightTurn: 0, pitch: 0, lean: 0 },
    ],
  },
  /** (item 1550, the owner's 「候位長凳有些客人等太久會打瞌睡。」) nodding off (舟を漕ぐ) waiting on the bench: the eyes heavy, the head sinking
   * slowly and the body with it, the eyes shut, and the head jerking up as they catch themselves, half awake a moment; the hands gone limp
   * (their phone or book put away for it); asked again and again (guestbar/benchLife), a nod each */
  nodOff: {
    ms: 5200, prio: 2, in: 0.06, out: 0.1, where: 'any',
    faces: [[0.06, 0.42, 'half'], [0.42, 0.85, 'blink'], [0.85, 1, 'half']],
    keys: [
      { at: 0, pitch: 0, lean: 0, rise: 0, right: R0, left: L0 },
      { at: 0.14, pitch: -0.05, lean: 0.015, right: LIMP_R, left: LIMP_L },
      { at: 0.45, pitch: -0.2, lean: 0.05, rise: -0.004 },
      { at: 0.72, pitch: -0.38, lean: 0.09, rise: -0.009 },
      { at: 0.82, pitch: -0.43, lean: 0.1, rise: -0.01 },
      // (the jerk up: quick, a little past where they were)
      { at: 0.87, pitch: 0.08, lean: -0.025, rise: 0.012 },
      { at: 0.93, pitch: -0.03, lean: 0.01, rise: 0 },
      { at: 1, pitch: -0.06, lean: 0.015, rise: 0, right: LIMP_R, left: LIMP_L },
    ],
  },
  /** (item 1550) asleep deeper: the head right down and the body slumped, rising and falling a little with their breath, and at its end a
   * nod up as they half wake, and down again with the next */
  nodDeep: {
    ms: 8600, prio: 2, in: 0.05, out: 0.08, where: 'any',
    faces: [[0.04, 0.9, 'blink'], [0.9, 1, 'half']],
    keys: [
      { at: 0, pitch: 0, lean: 0, rise: 0, right: LIMP_R, left: LIMP_L },
      { at: 0.16, pitch: -0.38, lean: 0.1, rise: -0.01 },
      { at: 0.3, pitch: -0.45, lean: 0.12, rise: -0.013 },
      { at: 0.45, pitch: -0.41, lean: 0.11, rise: -0.008 },
      { at: 0.6, pitch: -0.46, lean: 0.12, rise: -0.013 },
      { at: 0.75, pitch: -0.42, lean: 0.11, rise: -0.009 },
      { at: 0.87, pitch: -0.47, lean: 0.125, rise: -0.013 },
      { at: 0.93, pitch: 0.04, lean: -0.01, rise: 0.008 },
      { at: 1, pitch: -0.05, lean: 0.01, rise: 0, right: LIMP_R, left: LIMP_L },
    ],
  },
  /** (item 1550) woken with a start (called to a stool, nudged, a noise): jolted upright, a look round to the one side and the other (where
   * am I, was that me?), and a sheepish settle; the body and head only (the nap's hands let go as it cuts in) */
  startle: {
    ms: 1700, prio: 6, in: 0.06, out: 0.2, where: 'any',
    faces: [[0.03, 0.42, 'surprised'], [0.42, 0.92, 'shy']],
    keys: [
      { at: 0, pitch: 0, lean: 0, rise: 0, yaw: 0 },
      { at: 0.1, pitch: 0.26, lean: -0.12, rise: 0.032 },
      { at: 0.2, pitch: 0.18, lean: -0.08, rise: 0.014, yaw: 0 },
      { at: 0.36, pitch: 0.1, yaw: -0.45 },
      { at: 0.58, pitch: 0.08, yaw: 0.35 },
      { at: 0.76, pitch: -0.04, lean: 0.02, rise: 0, yaw: 0 },
      { at: 1, pitch: 0, lean: 0, rise: 0, yaw: 0 },
    ],
  },
  /** (item 1707) a clap of thunder right over the shop: a jump (shoulders up, back, the head up and round to the window), held a beat, and
   * let go with a breath and a sheepish laugh; the body and head only, so done whatever they're doing (eating, a drink in hand) */
  jolt: {
    ms: 1500, prio: 6, in: 0.05, out: 0.22, where: 'any', eating: true,
    faces: [[0.02, 0.45, 'surprised'], [0.52, 0.9, 'laugh']],
    keys: [
      { at: 0, pitch: 0, lean: 0, rise: 0, yaw: 0 },
      { at: 0.09, pitch: 0.2, lean: -0.12, rise: 0.04 },
      { at: 0.14, pitch: 0.16, lean: -0.09, rise: 0.022, yaw: 0.22 },
      { at: 0.34, pitch: 0.12, lean: -0.06, rise: 0.016, yaw: 0.28 },
      { at: 0.5, pitch: -0.05, lean: 0.05, rise: -0.004, yaw: 0.06 },
      { at: 0.66, pitch: 0.04, lean: -0.02, rise: 0.004 },
      { at: 0.82, pitch: -0.02, lean: 0.01, rise: 0, yaw: 0 },
      { at: 1, pitch: 0, lean: 0, rise: 0, yaw: 0 },
    ],
  },
  /** (item 1967) too much wasabi, gone up the nose: stopped short, eyes wide; the left hand to the nose (the right has their chopsticks) and down over it, the head
   * shaken as it burns; a breath, eyes watering, and the hand let down for a drink. Eating or not: it comes with a bite */
  choke: {
    ms: 2900, prio: 6, in: 0.05, out: 0.14, where: 'sat', eating: true,
    faces: [[0.03, 0.2, 'surprised'], [0.2, 0.94, 'cry']],
    keys: [
      { at: 0, left: L0, leftTurn: 0, pitch: 0, lean: 0, rise: 0, yaw: 0 },
      { at: 0.08, left: [0.29, 0.34, 0.14], leftTurn: -0.3, pitch: 0.14, lean: -0.06, rise: 0.018 },
      { at: 0.16, left: [0.22, 0.52, 0.34], leftTurn: -0.8, pitch: 0.17, lean: -0.08, rise: 0.012, yaw: 0 },
      { at: 0.27, left: [0.05, 0.71, 0.4], leftTurn: -1.3, pitch: -0.2, lean: 0.12, rise: -0.008, yaw: 0 },
      { at: 0.36, left: [0.03, 0.7, 0.4], pitch: -0.24, lean: 0.14, yaw: 0.15 },
      { at: 0.45, yaw: -0.15 },
      { at: 0.54, pitch: -0.22, yaw: 0.12 },
      { at: 0.62, left: [0.04, 0.71, 0.4], leftTurn: -1.3, pitch: -0.18, lean: 0.12, yaw: -0.07 },
      { at: 0.74, left: [0.12, 0.62, 0.38], leftTurn: -0.9, pitch: 0.08, lean: -0.02, rise: 0.006, yaw: 0 },
      { at: 0.87, left: [0.26, 0.4, 0.2], leftTurn: -0.3, pitch: 0.03, lean: 0, rise: 0 },
      { at: 1, left: L0, leftTurn: 0, pitch: 0, lean: 0, rise: 0, yaw: 0 },
    ],
  },
  /** (item 1800) a run for the home town's club on the shop's TV: both fists drawn in and down (the wind-up), thrown up either side of the
   * head with a hop off the seat, pumped twice more, less each time, and down; the face laughing (sat at the bar: there's room for it) */
  hooray: {
    ms: 1900, prio: 3, in: 0.1, out: 0.18, where: 'sat',
    faces: [[0.1, 0.9, 'laugh']],
    keys: [
      { at: 0, right: R0, left: L0, rightTurn: 0, leftTurn: 0, lean: 0, pitch: 0, rise: 0 },
      { at: 0.14, right: [-0.27, 0.4, 0.2], left: [0.27, 0.4, 0.2], rightTurn: -0.5, leftTurn: -0.5, lean: 0.05, pitch: -0.05, rise: -0.006 },
      { at: 0.32, right: [-0.4, 0.99, 0.12], left: [0.4, 0.99, 0.12], rightTurn: -1.2, leftTurn: -1.2, lean: -0.06, pitch: 0.1, rise: 0.03 },
      { at: 0.45, right: [-0.38, 0.89, 0.16], left: [0.38, 0.89, 0.16], lean: 0.01, rise: 0 },
      { at: 0.58, right: [-0.4, 0.98, 0.12], left: [0.4, 0.98, 0.12], lean: -0.04, rise: 0.02 },
      { at: 0.7, right: [-0.38, 0.9, 0.15], left: [0.38, 0.9, 0.15], lean: 0, pitch: 0.06, rise: 0 },
      { at: 0.86, right: [-0.36, 0.58, 0.16], left: [0.36, 0.58, 0.16], rightTurn: -0.5, leftTurn: -0.5, pitch: 0 },
      { at: 1, right: R0, left: L0, rightTurn: 0, leftTurn: 0, lean: 0, pitch: 0, rise: 0 },
    ],
  },
  /** (item 1800) or the one fist up before the shoulder and pulled down hard, and again (よし！): kept in before them, so on the bench too, its
   * places not half as far apart as the bar's */
  pump: {
    ms: 1600, prio: 3, in: 0.12, out: 0.2, where: 'any', either: true,
    faces: [[0.12, 0.9, 'laugh']],
    keys: [
      { at: 0, right: R0, rightTurn: 0, lean: 0, pitch: 0, rise: 0 },
      { at: 0.13, right: [-0.21, 0.44, 0.23], rightTurn: -0.5, lean: 0.04, pitch: -0.04, rise: -0.004 },
      { at: 0.29, right: [-0.22, 0.72, 0.3], rightTurn: -1.0, lean: -0.05, pitch: 0.1, rise: 0.024 },
      { at: 0.4, right: [-0.19, 0.5, 0.26], lean: 0.03, pitch: 0.02, rise: 0 },
      { at: 0.52, right: [-0.21, 0.65, 0.29], lean: -0.02, pitch: 0.06, rise: 0.012 },
      { at: 0.63, right: [-0.19, 0.5, 0.26], lean: 0.02, pitch: 0.02, rise: 0 },
      { at: 0.82, right: [-0.27, 0.36, 0.15], rightTurn: -0.3, lean: 0, pitch: 0 },
      { at: 1, right: R0, rightTurn: 0, lean: 0, pitch: 0, rise: 0 },
    ],
  },
  /** (item 1800) and one for the others: the head thrown back (ahh...), dropped, and shaken, a breath let out; the body and head only, whatever's
   * in their hands */
  groan: {
    ms: 2100, prio: 2, in: 0.08, out: 0.2, where: 'any',
    faces: [[0.05, 0.36, 'surprised'], [0.36, 0.92, 'tired']],
    keys: [
      { at: 0, pitch: 0, lean: 0, rise: 0, yaw: 0 },
      { at: 0.13, pitch: 0.13, lean: -0.06, rise: 0.008 },
      { at: 0.3, pitch: 0.15, lean: -0.07 },
      { at: 0.5, pitch: -0.27, lean: 0.08, rise: -0.006, yaw: 0 },
      { at: 0.62, pitch: -0.25, yaw: 0.13 },
      { at: 0.74, yaw: -0.13 },
      { at: 0.86, pitch: -0.1, lean: 0.03, yaw: 0.04 },
      { at: 1, pitch: 0, lean: 0, rise: 0, yaw: 0 },
    ],
  },
  /** (item 1550) come to of themselves on the bench: the head up slowly out of the nap, an eye rubbed with the back of the hand, a blink
   * round (no start: no one woke them) */
  comeTo: {
    ms: 2400, prio: 3, in: 0.08, out: 0.2, where: 'any', either: true,
    faces: [[0.05, 0.3, 'blink'], [0.3, 0.75, 'half'], [0.75, 0.9, 'blink']],
    keys: [
      { at: 0, pitch: -0.3, lean: 0.08, rise: -0.008, right: R0, rightTurn: 0 },
      { at: 0.24, pitch: -0.05, lean: 0.02, rise: 0, right: [-0.16, 0.6, 0.3], rightTurn: -1.0 },
      { at: 0.34, right: [-0.09, 0.77, 0.3], rightTurn: -1.3, pitch: 0.15 },
      { at: 0.44, right: [-0.13, 0.75, 0.29] },
      { at: 0.54, right: [-0.09, 0.77, 0.3] },
      { at: 0.64, right: [-0.13, 0.75, 0.29], pitch: 0.15 },
      { at: 0.8, right: [-0.28, 0.4, 0.16], rightTurn: -0.3, pitch: 0.02, yaw: 0.12 },
      { at: 1, right: R0, rightTurn: 0, pitch: 0, lean: 0, yaw: 0 },
    ],
  },
  /** (item 1540) a nudge to the one sat on their right (asleep there): turned to them, the hand to their shoulder, two pokes, back */
  nudgeR: {
    ms: 1300, prio: 4, in: 0.12, out: 0.25, where: 'any',
    keys: [
      { at: 0, right: R0, rightTurn: 0, turn: 0, lean: 0, pitch: 0 },
      { at: 0.22, right: [-0.44, 0.47, 0.17], rightTurn: -0.6, turn: -0.22, lean: 0.04, pitch: -0.05 },
      { at: 0.38, right: [-0.55, 0.5, 0.12] },
      { at: 0.5, right: [-0.46, 0.5, 0.15] },
      { at: 0.64, right: [-0.56, 0.5, 0.12] },
      { at: 0.82, right: [-0.38, 0.4, 0.13], turn: -0.1, lean: 0.02, pitch: 0 },
      { at: 1, right: R0, rightTurn: 0, turn: 0, lean: 0 },
    ],
  },
  /** (item 1540) the same to the one sat on their left */
  nudgeL: {
    ms: 1300, prio: 4, in: 0.12, out: 0.25, where: 'any',
    keys: [
      { at: 0, left: L0, leftTurn: 0, turn: 0, lean: 0, pitch: 0 },
      { at: 0.22, left: [0.44, 0.47, 0.17], leftTurn: -0.6, turn: 0.22, lean: 0.04, pitch: -0.05 },
      { at: 0.38, left: [0.55, 0.5, 0.12] },
      { at: 0.5, left: [0.46, 0.5, 0.15] },
      { at: 0.64, left: [0.56, 0.5, 0.12] },
      { at: 0.82, left: [0.38, 0.4, 0.13], turn: 0.1, lean: 0.02, pitch: 0 },
      { at: 1, left: L0, leftTurn: 0, turn: 0, lean: 0 },
    ],
  },
  /** (item 2026, the owner's 「請製作開門的動作」) a sliding door drawn open, for their right hand and to their left (the other hand, the other way about): over to its pull as the hand goes
   * out to it, a give as the fingers hook in, the weight across with it, and up. `grip` and `door` are the door's own beat (game/world/doorHands): it moves by them, in the shop too */
  slideOpen: {
    ms: 1500, prio: 5, in: 0.02, out: 0.02, where: 'any', either: true,
    keys: [
      { at: 0, grip: 0, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.2, grip: 1, door: 0, lean: 0.015, turn: -0.1, rise: -0.006, pitch: -0.05, yaw: -0.5 },
      { at: 0.31, door: 0, lean: 0.03, turn: -0.13, rise: -0.032, pitch: -0.06, yaw: -0.52 },
      { at: 0.48, rise: 0.004, yaw: -0.45 },
      { at: 0.64, grip: 1, door: 0.5, lean: 0.01, turn: 0.17, rise: 0.012, pitch: -0.03, yaw: -0.3 },
      { at: 0.84, grip: 0, lean: -0.02, turn: -0.03, rise: -0.004, pitch: 0.02, yaw: 0 },
      { at: 1, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** (item 2026) and drawn shut behind them, turned back round to it: softer, the last of it let run home by itself */
  slideShut: {
    ms: 1450, prio: 5, in: 0.02, out: 0.02, where: 'any', either: true,
    keys: [
      { at: 0, grip: 0, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.22, grip: 1, door: 0, lean: 0.015, turn: -0.12, rise: -0.004, pitch: -0.05, yaw: -0.3 },
      { at: 0.31, door: 0, lean: 0.025, turn: -0.13, rise: -0.022, pitch: -0.06, yaw: -0.24 },
      { at: 0.66, grip: 1, door: 0.52, lean: 0.015, turn: 0.15, rise: 0.008, pitch: -0.05, yaw: 0.45 },
      { at: 0.86, grip: 0, lean: -0.01, turn: 0, rise: -0.005, pitch: -0.1, yaw: 0.25 },
      { at: 1, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  // ---- (item 2026, the owner's 「一些細節動作可以加入到編輯器內，不會只有表情也含動作」) the small things of a visit, their whole body in them: where their hands are in each is the shop's
  // (on a stool, a leaf, the chopsticks), and how far on they are in it too (GearAt's `act`; a sip and a mouthful, their own)
  /** their shoes into their cubby or out of it, stood before it: a breath, a look in at the low row and along it, and up */
  shoes: {
    ms: 1000, prio: 2, in: 0.1, out: 0.14, where: 'any',
    keys: [
      { at: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.14, rise: 0.007, pitch: 0.03 },
      { at: 0.42, turn: 0.06, rise: -0.014, pitch: -0.09, yaw: 0.12 },
      { at: 0.64, turn: 0.04, rise: -0.012, pitch: -0.09, yaw: -0.08 },
      { at: 0.86, turn: -0.02, rise: 0.006, pitch: 0.03, yaw: 0 },
      { at: 1, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** sitting down: the stool drawn out toward them (0.25 of it), up onto it (by 0.55), and down into the seat with all their weight, a wriggle, sat up */
  sitDown: {
    ms: 1000, prio: 2, in: 0.08, out: 0.12, where: 'any',
    keys: [
      { at: 0, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.12, lean: 0.07, turn: 0.05, pitch: -0.1, yaw: 0.08 },
      { at: 0.25, lean: -0.03, turn: 0.03, pitch: -0.06, yaw: 0.04 },
      { at: 0.42, lean: 0.06, turn: 0, rise: 0.025, pitch: 0.02, yaw: 0 },
      { at: 0.6, lean: 0.03, rise: -0.022, pitch: -0.05 },
      { at: 0.72, lean: -0.04, turn: -0.05, rise: 0.006, pitch: 0.05 },
      { at: 0.86, lean: 0.01, turn: 0.03, rise: 0, pitch: 0 },
      { at: 1, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** getting up to go: forward over their feet, up off it with the stool pushed back (by 0.3), a look round for it as it's pushed home, and round to go */
  standUp: {
    ms: 1000, prio: 2, in: 0.08, out: 0.14, where: 'any',
    keys: [
      { at: 0, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.13, lean: 0.11, rise: -0.016, pitch: -0.05 },
      { at: 0.32, lean: 0.02, rise: 0.022, pitch: 0.04, turn: 0 },
      { at: 0.46, lean: 0.03, rise: 0, pitch: -0.08, turn: 0.08, yaw: 0.18 },
      { at: 0.72, lean: 0.05, pitch: -0.1, turn: 0.09, yaw: 0.16 },
      { at: 0.88, lean: -0.01, pitch: 0.02, turn: 0, yaw: 0 },
      { at: 1, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** a drink out of the glass-doored fridge: a hand on its door (0.19) and back with it as it comes (0.47), in for it, had hold of at 0.67, out with it and a look at what they've got as it
   * swings to (game/guests/fridgeHands' beats) */
  fridge: {
    ms: 2240, prio: 2, in: 0.06, out: 0.08, where: 'any',
    keys: [
      { at: 0, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.19, lean: 0.03, rise: -0.006 },
      { at: 0.4, lean: -0.035, rise: 0.004, pitch: 0.03 },
      { at: 0.52, lean: 0, rise: 0, pitch: 0 },
      { at: 0.67, lean: 0.015, rise: -0.004, pitch: 0 },
      { at: 0.78, lean: -0.02, rise: 0.006, pitch: 0.02, yaw: 0 },
      { at: 0.9, lean: 0, rise: 0, pitch: -0.12, yaw: -0.1 },
      { at: 1, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** paying: their money looked out, over to the tray with it, and up at whoever's at the till */
  pay: {
    ms: 1500, prio: 2, in: 0.08, out: 0.14, where: 'any',
    keys: [
      { at: 0, lean: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.18, lean: -0.01, rise: 0.004, pitch: -0.12, yaw: 0.08 },
      { at: 0.46, lean: 0.045, rise: -0.004, pitch: -0.1, yaw: 0 },
      { at: 0.6, lean: 0.04, pitch: -0.08 },
      { at: 0.8, lean: -0.015, rise: 0.004, pitch: 0.07 },
      { at: 1, lean: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** a mouthful: over the plate for it (picked up at 0.26), up with it to their lips (0.52), bitten off, and chewed with a nod or two at how it is (game/guests/eatBeat's beats; the head's
   * still as the chopsticks are at their lips) */
  bite: {
    ms: 2200, prio: 1, in: 0.06, out: 0.1, where: 'sat',
    keys: [
      { at: 0, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
      { at: 0.16, lean: 0.03, pitch: -0.05, yaw: -0.03 },
      { at: 0.27, lean: 0.035, rise: -0.004, pitch: -0.04 },
      { at: 0.44, lean: 0.02, rise: 0.003, pitch: 0, yaw: 0 },
      { at: 0.55, lean: 0.025, rise: -0.004, pitch: 0 },
      { at: 0.68, lean: -0.01, turn: 0.03, rise: 0.004, pitch: -0.06, yaw: 0.05 },
      { at: 0.78, pitch: 0.015, turn: 0.03 },
      { at: 0.88, lean: 0, turn: 0, rise: 0, pitch: -0.05, yaw: 0.02 },
      { at: 1, lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0 },
    ],
  },
  /** a sip: down to meet it, back with it as it's tipped (their head with all of them, the cup at their lips from 0.2 to 0.74), set down, and a breath out after it, their shoulders going */
  sip: {
    ms: 1800, prio: 1, in: 0.06, out: 0.1, where: 'sat',
    keys: [
      { at: 0, lean: 0, rise: 0, pitch: 0 },
      { at: 0.16, lean: 0.025, rise: -0.003, pitch: 0 },
      { at: 0.4, lean: -0.03, rise: 0.003 },
      { at: 0.64, lean: -0.045, rise: 0.005 },
      { at: 0.76, lean: 0, rise: 0.002, pitch: 0 },
      { at: 0.86, lean: -0.015, rise: 0.012, pitch: 0.05 },
      { at: 0.95, lean: 0.01, rise: -0.005, pitch: -0.02 },
      { at: 1, lean: 0, rise: 0, pitch: 0 },
    ],
  },
} as const satisfies Record<string, Motion>

export type MotionId = keyof typeof MOTIONS
export const MOTION_IDS = Object.keys(MOTIONS) as MotionId[]
