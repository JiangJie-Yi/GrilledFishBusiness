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
 * shut (half), drooping (tired), the mouth wide (talkWide) */
export type MotionFace = 'happy' | 'laugh' | 'surprised' | 'tired' | 'talkWide' | 'half' | 'shy'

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
} as const satisfies Record<string, Motion>

export type MotionId = keyof typeof MOTIONS
export const MOTION_IDS = Object.keys(MOTIONS) as MotionId[]
