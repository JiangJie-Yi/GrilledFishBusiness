// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What those living upstairs do with the room's own things (game/staff/dormThings): the lamp's cord pulled, the window shut on the rain, the
// kettle taken round the table, a cup of noodles, one's own pudding, the rubbish taken down. Seen to as it falls due or as the player asks for it, or just because they like to; a few stretches
// one after another, as the rest of what they do (game/staff/dormActs, which has these among its own). Pure data: each stretch says where, what it looks like (game/staff/roomPoses), where in the
// room the hand goes, and what's come of it for the room as it gets there.
import type { Beat, HoldId } from './dormActs'
import type { Deed } from './dormThings'
import type { SpotId } from './dormPlaces'

/** the ones seen to as they fall due; and those done for the liking of it */
export type ErrandAct = 'boil' | 'lampOn' | 'lampLow' | 'shut' | 'openUp' | 'mop' | 'brew' | 'refill' | 'missed' | 'water' | 'rubbish' | 'radio' | 'rinse' | 'tapOff' | 'unload' | 'load' | 'runBath' | 'leaf'
export type TreatAct = 'snack' | 'pudding' | 'cup' | 'warm' | 'own' | 'hum'
export type RoomAct = ErrandAct | TreatAct
export const ERRAND_ACTS: readonly ErrandAct[] = ['boil', 'lampOn', 'lampLow', 'shut', 'openUp', 'mop', 'brew', 'refill', 'missed', 'water', 'rubbish', 'radio', 'rinse', 'tapOff', 'unload', 'load', 'runBath', 'leaf']
export const TREAT_ACTS: readonly TreatAct[] = ['snack', 'pudding', 'cup', 'warm', 'own', 'hum']
export const ROOM_ACTS: readonly RoomAct[] = [...ERRAND_ACTS, ...TREAT_ACTS]
export const ERRANDS: ReadonlySet<string> = new Set(ERRAND_ACTS)

// ---------------------------------------------------------------- fetched and put back
export const TAKE = (hold: HoldId): Beat => ({ at: 'shelf', stance: 'stand', pose: 'take', s: 1.5, hold })
export const PUT: Beat = { at: 'shelf', stance: 'stand', pose: 'put', s: 1.2 }
/** what's left of a late bite into the wastebasket */
export const TOSS: Beat = { at: 'bin', stance: 'stand', pose: 'toss', s: 1.3 }
/** (item 2015) the armful of washing let go of into the basket */
export const DROP: Beat = { at: 'fold', stance: 'stand', pose: 'drop', s: 1.25 }

// ---------------------------------------------------------------- where the hand goes (the room's metres; blender/dorm.py's things)
export type At3 = readonly [x: number, y: number, z: number]
/** the lamp's cord's end; the window's sash where its two meet; the mat before it, wet; the ring's tap under the kettle, the kettle's handle, the cup noodles over it; the basket on the table; the
 * mugs' side of it; the fridge's handle, the puddings in it */
export const HANDS = {
  cord: [-0.36, 0.87, 0.2], sash: [-0.91, 0.81, -3.2], mat: [-0.9, 0.075, -2.72], ring: [-2.31, 0.56, 0.93], kettle: [-2.42, 0.73, 0.93], cups: [-2.46, 0.92, 0.96], basket: [-0.395, 0.42, 0.17], mugs: [-0.3, 0.44, 0.2],
  door: [-2.25, 0.52, -0.16], pudding: [-2.36, 0.46, -0.3], bin: [0.7, 0.3, 1.15], dial: [-2.296, 0.69, 1.52], tap: [-2.47, 0.7, 0.32], bowl: [-2.44, 0.67, 0.32], drum: [1.572, 0.29, 1.8], rack: [1.68, 0.6, 2.19],
  bath: [0.93, 0.72, -1.33], can: [-0.02, 0.24, 2.36], leaves: [0.21, 0.5, 2.28], coals: [-0.74, 0.46, 1.7], coalsF: [-0.74, 0.46, 1.8], stove: [-1.62, 0.36, -0.62],
} as const satisfies Record<string, At3>
/** each one's own shelf at the head of their bed: its middle board */
export const OWN_X = [-1.717, -0.91, -0.103] as const
const ownHand = (k: number): At3 => [OWN_X[k], 0.62, -3.13]

/** (item 2031) down the stair with the rubbish and up again without: how long each way, out of sight at the foot of it; and how far up the stair they are `t` into it (1 at its head .. 0 gone) */
export const ERRAND_DOWN = { way: 3.1, s: 9.4, left: 4.6 } as const
export const stairAt = (t: number) => Math.max(0, Math.min(1, t < ERRAND_DOWN.s / 2 ? 1 - t / ERRAND_DOWN.way : 1 - (ERRAND_DOWN.s - t) / ERRAND_DOWN.way))

const stand = (at: SpotId, pose: Beat['pose'], s: number, to: At3 | undefined, does?: Deed, doesAt?: number, more: Partial<Beat> = {}): Beat => ({ at, stance: 'stand', pose, s, ...(to ? { to } : {}), ...(does ? { does } : {}), ...(doesAt ? { doesAt } : {}), ...more })
const MAIN = { main: true } as const
/** the fridge's door pulled open, and pushed to again */
const FRIDGE: Beat = stand('fridge', 'press', 0.9, HANDS.door, 'door', 0.45), FRIDGE_TO: Beat = stand('fridge', 'press', 0.8, HANDS.door, 'doorTo', 0.4)

export type RoomIn = {
  /** 0..1 of its own for this once; whose place they have up here (their bed, their shelf) */
  r: number; k: number
  /** there's hot water in the kettle; it's the cold months, the stove's out */
  hot?: boolean; stove?: boolean }
/** what doing it comes to, a stretch at a time (a stretch's `to`: where the hand goes; `does` at `doesAt`: what's come of it, dormThings' deed; `takes`: what's in the hand from then on) */
export function roomBeats(act: RoomAct, q: RoomIn): Beat[] {
  const { r } = q, k = Math.max(0, Math.min(2, q.k))
  switch (act) {
    case 'lampOn': return [stand('front', 'pull', 1.6, HANDS.cord, 'on', 0.78, MAIN)]
    case 'lampLow': return [stand('front', 'pull', 1.6, HANDS.cord, 'low', 0.78, MAIN)]
    case 'shut': return [stand('own1', 'slide', 1.9, HANDS.sash, 'shut', 0.95, MAIN)]
    case 'openUp': return [stand('own1', 'slide', 2.1, HANDS.sash, 'opened', 0.95, MAIN)]
    case 'mop': return [TAKE('cloth'), stand('mop', 'scrub', 6 + 2 * r, HANDS.mat, 'mopped', 5, { ...MAIN, hold: 'cloth' }), PUT]
    case 'boil': return [stand('kettle', 'press', 1.1, HANDS.ring, 'boil', 0.5, MAIN)]
    // (the ring off, the kettle round to the table, everybody's mug filled; and back)
    case 'brew': return [stand('kettle', 'press', 0.9, HANDS.ring, 'off', 0.45), stand('kettle', 'fetch', 1.3, HANDS.kettle, undefined, 0.65, { takes: 'kettle' }),
      stand('front', 'pourOut', 3.8, HANDS.mugs, 'poured', 2.6, { ...MAIN, hold: 'kettle' }), stand('kettle', 'set', 1.2, HANDS.kettle, undefined, 0.6, { takes: null })]
    case 'refill': return [stand('kettle', 'fetch', 1.5, HANDS.cups, undefined, 0.75, { takes: 'chips' }), stand('front', 'pourOut', 2.6, HANDS.basket, 'refill', 1.6, { ...MAIN, hold: 'chips' }), TOSS]
    case 'missed': return [FRIDGE, stand('fridge', 'gasp', 3.2, undefined, 'missed', 0.7, MAIN), FRIDGE_TO]
    case 'water': return [stand('plant', 'fetch', 1.2, HANDS.can, undefined, 0.6, { takes: 'can' }), stand('plant', 'sprinkle', 3.8, HANDS.leaves, 'watered', 2.4, { ...MAIN, hold: 'can' }), stand('plant', 'set', 1.1, HANDS.can, undefined, 0.55, { takes: null })]
    // (its bag tied and lifted out; down the stair with it, up again empty handed)
    case 'rubbish': return [stand('bin', 'tie', 2.5, HANDS.bin, 'tied', 1.75, { takes: 'bag' }), stand('head', 'descend', ERRAND_DOWN.s, undefined, undefined, ERRAND_DOWN.left, { ...MAIN, takes: null })]
    case 'radio': return [stand('radio', 'press', 1.4, HANDS.dial, 'radio', 0.7, MAIN)]
    case 'rinse': return [stand('front', 'fetch', 1.3, HANDS.mugs, undefined, 0.65, { takes: 'mug' }), stand('sink', 'rinse', 6.6, HANDS.bowl, 'rinsed', 6, { ...MAIN, takes: null })]
    case 'tapOff': return [stand('sink', 'press', 1, HANDS.tap, 'tapOff', 0.5, MAIN)]
    // (the washing out of the machine to its basket; and, of a night, what's to be washed into it for the morning)
    case 'unload': return [{ ...UNLOAD, ...MAIN }, DROP]
    case 'load': return [stand('rack', 'gather', 1.8, HANDS.rack, 'gathered', 1, { takes: 'bundle' }), stand('washer', 'stuff', 2.4, HANDS.drum, 'loaded', 1.5, { ...MAIN, takes: null })]
    case 'runBath': return [stand('remote', 'press', 1.3, HANDS.bath, 'run', 0.65, MAIN)]
    case 'leaf': return [stand('calendar', 'peek', 3.6, undefined, 'seen', 1, MAIN)]
    case 'snack': return [stand('front', 'fetch', 1.2, HANDS.basket, 'snack', 0.62, { takes: 'snack' }), { at: 'seat', stance: 'sit', pose: 'munch', s: 9 + 6 * r, hold: 'snack', main: true }]
    case 'pudding': return [FRIDGE, stand('fridge', 'fetch', 1.3, HANDS.pudding, 'pudding', 0.65, { takes: 'pudding' }), FRIDGE_TO, { at: 'seat', stance: 'sit', pose: 'spoon', s: 15 + 8 * r, hold: 'pudding', main: true }, TOSS]
    // (a cup off its shelf; the water boiled first if there's none; three minutes, by the look of it; and away with it)
    case 'cup': return [stand('kettle', 'fetch', 1.4, HANDS.cups, 'cup', 0.7, { takes: 'noodle' }),
      ...(q.hot ? [] : [stand('kettle', 'press', 0.9, HANDS.ring, 'boil', 0.45), stand('kettle', 'steep', 9.5, undefined, undefined, undefined, { hold: 'noodle' as const })]),
      stand('kettle', 'fill', 2.8, HANDS.kettle, 'off', 2.2, { hold: 'noodle' }), { at: 'seat', stance: 'sit', pose: 'steep', s: 6, hold: 'noodle' }, { at: 'seat', stance: 'sit', pose: 'slurp', s: 15 + 6 * r, hold: 'noodle', main: true }, TOSS]
    case 'warm': {
      const at: SpotId = q.stove && (r * 7) % 1 < 0.5 ? 'warm' : (r * 5) % 1 < 0.6 ? 'brazier' : 'brazierF'
      return [stand(at, 'warm', 14 + 8 * r, at === 'warm' ? HANDS.stove : at === 'brazier' ? HANDS.coals : HANDS.coalsF, 'warmed', 1.5, MAIN)]
    }
    case 'own': return [stand(`own${k}` as SpotId, 'browse', 6 + 4 * r, ownHand(k), 'own', 5, MAIN)]
    case 'hum': return [{ at: 'seat', stance: 'sit', pose: 'hum', s: 16 + 10 * r, main: true }]
  }
}
/** the washing taken out of the machine into their arms */
export const UNLOAD: Beat = stand('washer', 'unload', 2.8, HANDS.drum, 'unload', 1.6, { takes: 'bundle' })
