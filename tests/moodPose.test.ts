// What's acted out, as far as there's room for it (scene/people/moodPose's act, item 1827): a face kept off what's held up before it, a head off
// the one sat right beside, hands with something in them left where they are, and the same act whole again with all the room there is
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { ACT_MOODS, MOOD_ACTS, type ActMood } from '@/data/moodActs'
import { act, BESIDE, HELD_DIP, newActor, newRoom, sight, type Room } from '@/scene/people/moodPose'
import { newPassPose, PASS_POSES, type PassPose } from '@/scene/people/passPose'
import type { Crowd } from '@/game/guests/squeezePast'

/** one gone through from its start to its end, a frame at a time: the furthest each way of whatever's asked */
function through(m: ActMood, room: Room, by: PassPose | null = null) {
  const a = newActor(3), far = { down: 0, back: 0, ahead: 0, behind: 0, side: 0, hand: 0, out: 0, up: 0 }
  for (let t = 0; t < 6; t += 1 / 60) {
    a.by = by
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
  it('someone right by them: not into that one, whichever way they are, and as far as ever every other way', () => {
    for (const m of ACT_MOODS) {
      const all = through(m, roomy()), of = (c: Partial<Crowd> & { k?: number }) => through(m, roomy(), Object.assign(newPassPose(), c))
      const behind = of({ behind: 1 }), before = of({ before: 1 }), beside = of({ beside: 1 }), half = of({ behind: 0.5 }), squeezed = of({ k: 1.1 }), first = of({ k: -0.16 })
      expect(behind.back).toBeCloseTo(all.back * BESIDE, 5); expect(behind.behind).toBeCloseTo(all.behind * BESIDE, 5)
      expect([behind.down, behind.ahead, behind.side, behind.out]).toEqual([all.down, all.ahead, all.side, all.out])
      expect(before.down).toBeCloseTo(all.down * BESIDE, 5); expect(before.ahead).toBeCloseTo(all.ahead * BESIDE, 5)
      expect([before.back, before.behind, before.side, before.hand]).toEqual([all.back, all.behind, all.side, all.hand])
      expect(beside.side).toBeCloseTo(all.side * BESIDE, 5); expect(beside.out).toBeCloseTo(all.out * BESIDE, 5)
      expect([beside.back, beside.down, beside.up, beside.hand]).toEqual([all.back, all.down, all.up, all.hand])
      expect(half.back).toBeCloseTo(all.back * (1 + BESIDE) / 2, 5)
      expect(squeezed.back).toBeCloseTo(all.back * BESIDE, 5); expect(squeezed.side).toBeCloseTo(all.side * BESIDE, 5)
      // (a small turn the other way as a squeeze begins, k under 0: no more than all of it)
      expect(first).toEqual(all)
    }
  })
  it('which way their head\'s turned is said to whoever looks who\'s by it, and straight again once it\'s over', () => {
    const walker = new THREE.Group(), figure = new THREE.Group(), pose = newPassPose(), camera = new THREE.Object3D(), a = newActor(3)
    walker.add(new THREE.Group().add(figure))
    PASS_POSES.set(walker, pose)
    // (watched from behind over their left)
    camera.position.set(2, 1, -3); camera.updateMatrixWorld()
    let most = 0
    for (let t = 0; t < 6; t += 1 / 60) {
      sight(a, figure, camera)
      act(a, 'one', t < 0.5 ? 'joy' : null, roomy(), 100 + t, 1 / 60, 1, 0)
      if (a.on && t > 0.1) expect(a.by).toBe(pose)
      most = Math.max(most, pose.yaw)
    }
    expect(most).toBeGreaterThan(1.2)
    expect(a.on).toBe(false)
    expect(pose.yaw).toBe(0)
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
