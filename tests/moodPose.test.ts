// What's acted out, as far as there's room for it (scene/people/moodPose's act, item 1827): a face kept off what's held up before it, a head off
// the one sat right beside, hands with something in them left where they are, and the same act whole again with all the room there is
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { ACT_MOODS, MOOD_ACTS, type ActMood } from '@/data/moodActs'
import { act, BESIDE, HELD_DIP, newActor, newRoom, roomBy, type Room } from '@/scene/people/moodPose'
import { newPassPose, PASS_POSES } from '@/scene/people/passPose'

/** one gone through from its start to its end, a frame at a time: the furthest each way of whatever's asked */
function through(m: ActMood, room: Room) {
  const a = newActor(3), far = { down: 0, back: 0, ahead: 0, behind: 0, side: 0, hand: 0, out: 0, up: 0 }
  for (let t = 0; t < 6; t += 1 / 60) {
    act(a, 'one', t < 0.5 ? m : null, room, 100 + t, 1 / 60, 1, 0)
    if (!a.on) continue
    const p = a.p
    far.down = Math.max(far.down, p.nod); far.back = Math.max(far.back, -p.nod); far.ahead = Math.max(far.ahead, p.lean); far.behind = Math.max(far.behind, -p.lean)
    far.side = Math.max(far.side, Math.abs(p.tip), Math.abs(p.sway)); far.hand = Math.max(far.hand, Math.abs(p.ry), Math.abs(p.ly)); far.up = Math.max(far.up, p.up); far.out = Math.max(far.out, Math.abs(p.rx), Math.abs(p.lx))
  }
  return far
}
const roomy = () => ({ ...newRoom(1) })

describe('acted out as far as there\'s room for it (item 1827)', () => {
  it('a tray held up before them: the face goes down to it a quarter as far, thrown back as far as ever', () => {
    for (const m of ACT_MOODS) {
      const all = through(m, roomy()), held = through(m, { ...roomy(), dip: HELD_DIP })
      expect(held.down).toBeLessThanOrEqual(all.down * HELD_DIP + 1e-6)
      expect(held.ahead).toBeLessThanOrEqual(all.ahead * HELD_DIP + 1e-6)
      expect(held.back).toBeCloseTo(all.back, 5)
    }
  })
  it('someone sat right beside them: the head hardly back or over to a side, down as far as ever', () => {
    for (const m of ACT_MOODS) {
      const all = through(m, roomy()), by = through(m, { ...roomy(), near: BESIDE })
      expect(all.back).toBeGreaterThan(0.25)
      expect(by.back).toBeLessThanOrEqual(all.back * BESIDE + 1e-6)
      expect(by.behind).toBeLessThanOrEqual(all.behind * BESIDE + 1e-6)
      expect(by.side).toBeLessThanOrEqual(all.side * BESIDE + 1e-6)
      expect(by.down).toBeCloseTo(all.down, 5)
    }
  })
  it('someone going by right behind their stool, or squeezing past them: as with one sat beside them, and all the room there is again once they\'re by', () => {
    const walker = new THREE.Group(), figure = new THREE.Group(), pose = newPassPose()
    walker.add(new THREE.Group().add(figure))
    expect(roomBy(figure)).toBe(1)
    PASS_POSES.set(walker, pose)
    expect(roomBy(figure)).toBe(1)
    pose.close = 1
    expect(roomBy(figure)).toBeCloseTo(BESIDE, 9)
    pose.close = 0.5
    expect(roomBy(figure)).toBeCloseTo((1 + BESIDE) / 2, 9)
    pose.close = 0; pose.k = 1.1
    expect(roomBy(figure)).toBeCloseTo(BESIDE, 9)
    // (a small turn the other way as a squeeze begins, k under 0: no more room than all of it)
    pose.k = -0.16
    expect(roomBy(figure)).toBe(1)
  })
  it('walking down the narrow aisle: the arms up as far as ever, not a bit out to the sides', () => {
    for (const m of ACT_MOODS) {
      const all = through(m, roomy()), by = through(m, { ...roomy(), wide: 0 })
      expect(all.out).toBeGreaterThan(0.02)
      expect(by.out).toBe(0)
      expect(by.hand).toBeCloseTo(all.hand, 5)
    }
  })
  it('no room for the hands or a hop: neither moved, the head acting all the same', () => {
    for (const m of ACT_MOODS) {
      const f = through(m, { ...newRoom(0), head: 1 })
      expect(f.hand).toBe(0)
      expect(f.up).toBe(0)
      expect(f.back).toBeGreaterThan(0.25)
    }
  })
  it('all of it through and done: nothing left over on them', () => {
    for (const m of ACT_MOODS) {
      const a = newActor(3)
      for (let t = 0; t < MOOD_ACTS[m].hold[1] + 6; t += 1 / 30) act(a, 'one', t < 0.5 ? m : null, roomy(), 100 + t, 1 / 30, 1, 0)
      expect(a.on).toBe(false)
      expect(a.face).toBe(null)
    }
  })
})
