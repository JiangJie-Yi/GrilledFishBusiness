/**
 * (item 1963, the owner's 「圖2，走路要有走路的樣子，目前沒有。」) The floor going by under one who walks where they stand: the character viewer's stand. In the
 * shop all of a walk is made from how far they've gone: their steps, their waddle, their lean into it, the dust at their heels. On the stand they went
 * nowhere: the crew stood stock still with the walk on, a customer rocked at six tenths of theirs over a floor that never moved. Here it's the floor that
 * goes, back under them as fast as they walk in the shop, and how far it's gone is added to where they are, so it's the shop's own walk that's seen
 * (scene/people/tread). Pure: the world's units and its seconds.
 */

/** how far they've got over the floor by now (the world's x and z), and all of it, whichever way they faced (`gone`); how fast the floor's going */
export type Treadmill = { x: number; z: number; gone: number; v: number }
export const newTreadmill = (): Treadmill => ({ x: 0, z: 0, gone: 0, v: 0 })

/** how long they take to come up to their pace (s: as the floor's staff do, guestbar/walking's rampedAlong), and to come to a stand again: a last step or
 * two, each shorter, their feet brought together */
export const SET_OFF_S = 0.25, PULL_UP_S = 0.55

/** a frame of it, `dt` s: walking at `pace` (0: coming to a stand; `full` their walk, what it's come down from) and facing `yaw` (the world's, 0 its +z) */
export function treadStep(m: Treadmill, pace: number, full: number, yaw: number, dt: number) {
  if (dt <= 0) return
  const was = m.v
  m.v = pace > was ? Math.min(pace, was + (full / SET_OFF_S) * dt) : Math.max(pace, was - (full / PULL_UP_S) * dt)
  const d = ((was + m.v) / 2) * dt
  m.gone += d
  m.x += Math.sin(yaw) * d
  m.z += Math.cos(yaw) * d
}
