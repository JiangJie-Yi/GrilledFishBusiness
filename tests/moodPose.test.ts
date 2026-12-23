// What's acted out, as far as there's room for it (scene/people/moodPose's act, item 1827): a face kept off what's held up before it, a head off
// the one sat right beside, hands with something in them left where they are, and the same act whole again with all the room there is
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { ACT_CHANNELS, ACT_MOODS, MOOD_ACTS, STAGE, type ActMood } from '@/data/moodActs'
import { actS } from '@/game/staff/moodAct'
import type { Weight } from '@/game/staff/moodStage'
import { act, BESIDE, HELD_DIP, layBody, layHand, layHead, newActor, newRoom, newWash, plainHead, pressed, sight, upright, washHead, type Actor, type HeadSkin, type Room } from '@/scene/people/moodPose'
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
  it('the shop stood still: nothing new comes over anyone, what\'s begun is gone through; and as it goes on, no more held up than that', () => {
    const a = newActor(3)
    for (let t = 0; t < 4; t += 1 / 60) act(a, 'one', t < 1 ? null : 'anger', roomy(), 100 + t, 0, 1, 0)
    expect(a.on).toBe(false)
    act(a, 'one', 'anger', roomy(), 104, 1 / 60, 1, 0)
    act(a, 'one', 'anger', roomy(), 104.1, 1 / 60, 1, 0)
    expect(a.on).toBe(true)
    // (stood still half way through it: let go of, or something else, unheard; through to its end all the same)
    for (let t = 0.2; t < 1; t += 1 / 60) act(a, 'one', 'joy', roomy(), 104 + t, 0, 1, 0)
    expect(a.s.mood).toBe('anger')
    for (let t = 1; t < 8; t += 1 / 60) act(a, 'one', 'joy', roomy(), 104 + t, 0, 1, 0)
    expect(a.on).toBe(false)
  })
})

describe('a thing of its own (item 1827)', () => {
  it('walking out over the wait, each of them however lately they let it out, whatever their own start: acted from its beginning, once', () => {
    for (let id = 1; id < 40; id++) for (const calm of [0, 0.02, 0.1, 0.3, 1, 5]) {
      const a = newActor(id), room = roomy(), out = 1.5, go = out + calm
      for (let t = 0; t < go; t += 1 / 60) act(a, id, t < out ? 'anger' : null, room, 100 + t, 1 / 60)
      const before = a.s.at, begun = new Set<number>()
      for (let t = go; t < go + 1; t += 1 / 60) { act(a, id, 'anger', room, 100 + t, 1 / 60, 1, undefined, true); if (a.s.at !== before) begun.add(a.s.at) }
      expect(a.s.mood).toBe('anger')
      expect(begun.size).toBe(1)
      expect([...begun][0]).toBeGreaterThanOrEqual(100 + go - 1e-6)
    }
  })
})

describe('the character viewer\'s buttons (item 1827)', () => {
  it('pressed one after another, back and forth, sooner than anyone in the shop would be at it again: each acted from its beginning, at once', () => {
    const a = newActor(7), list: (ActMood | null)[] = ['anger', null, 'anger', 'joy', 'anger', 'joy', null, 'joy', 'panic', 'panic']
    list.forEach((m, n) => {
      const at = 100 + n * 1.5
      for (let t = at; t < at + 1.5; t += 1 / 60) act(a, 'viewer-one', m, roomy(), t, 1 / 60, 1, 0, true)
      // (pressed again while it's on: nothing's changed)
      if (m) { expect(a.s.mood).toBe(m); expect(a.s.at).toBeCloseTo(m === list[n - 1] ? at - 1.5 : at, 1) }
    })
  })
  /** a face pressed at `at` (s) and on for `s`: its act, if there's one to it, as the figures have it */
  const press = (a: ReturnType<typeof newActor>, face: string, m: ActMood | null, at: number, s: number, each?: (t: number) => void) => {
    for (let t = at; t < at + s - 1e-6; t += 1 / 60) { pressed(a, face, t); act(a, 'viewer-one', m, roomy(), t, 1 / 60, 1, 0, true); each?.(t - at) }
  }
  it('two faces with the one act to them, one after the other (glad, then proud): each of them acted from its beginning', () => {
    const a = newActor(7)
    press(a, 'happy', 'joy', 100, 1.2)
    press(a, 'proud', 'joy', 101.2, 1.2)
    expect(a.s.mood).toBe('joy')
    expect(a.s.at).toBeCloseTo(101.2, 5)
    expect(a.face).not.toBe(null)
  })
  it('a face with nothing to act out pressed half way through an act, or the calm one: on them at once, the body back at rest within the second', () => {
    for (const m of ACT_MOODS) {
      const a = newActor(7)
      press(a, 'one', m, 100, 1.2)
      expect(a.on).toBe(true)
      expect(a.face).not.toBe(null)
      let most = 0
      press(a, 'focused', null, 101.2, 1.1, (t) => { expect(a.face).toBe(null); if (t < 1 / 60) most = Math.abs(a.p.nod) + Math.abs(a.p.ry) + Math.abs(a.p.sq) })
      expect(most).toBeGreaterThan(0.01)
      expect(a.on).toBe(false)
      // (and pressed again after it, as ever)
      press(a, 'one', m, 103, 0.8)
      expect(a.s.mood).toBe(m)
      expect(a.face).not.toBe(null)
    }
  })
})

describe('laid over a figure, and off it again (item 1827)', () => {
  const stand = (at: [number, number, number], turn = 0) => { const o = new THREE.Object3D(); o.position.set(...at); o.rotation.set(0, turn, 0); return o }
  it('each frame set anew by whoever moves them, as they were once it\'s over: turned the way three turns everything', () => {
    for (const m of ACT_MOODS) {
      const a = newActor(3), body = stand([0, 0, 0]), head = stand([0, 0.52, 0]), r = stand([0.2, 0.3, 0.1]), l = stand([-0.2, 0.3, 0.1])
      let moved = 0
      for (let t = 0; t < MOOD_ACTS[m].hold[1] + 6; t += 1 / 30) {
        body.position.set(0, 0, 0); body.rotation.set(0.1, 0.4, 0); body.scale.setScalar(1)
        head.position.set(0, 0.52, 0); head.rotation.set(0.05, -0.1, 0)
        r.position.set(0.2, 0.3, 0.1); r.rotation.set(0, 0, 0); l.position.set(-0.2, 0.3, 0.1); l.rotation.set(0, 0, 0)
        if (act(a, 'one', t < 0.5 ? m : null, roomy(), 100 + t, 1 / 30, 1, 0)) {
          layBody(a.p, body, 1); layHead(a.p, head, 0.52); layHand(a.p, r, 1); layHand(a.p, l, -1)
          moved = Math.max(moved, r.position.distanceTo(new THREE.Vector3(0.2, 0.3, 0.1)) + Math.abs(head.rotation.x - 0.05) + Math.abs(body.rotation.x - 0.1))
          expect(body.rotation.order).toBe('YXZ')
          for (const o of [body, head, r, l]) for (const v of [...o.position.toArray(), ...o.scale.toArray(), o.rotation.x, o.rotation.y, o.rotation.z]) expect(Number.isFinite(v)).toBe(true)
        } else upright(body)
      }
      expect(moved).toBeGreaterThan(0.2)
      expect(a.on).toBe(false)
      expect(body.rotation.order).toBe('XYZ')
      expect([body.rotation.x, body.rotation.y, body.rotation.z]).toEqual([0.1, 0.4, 0])
      expect(body.scale.toArray()).toEqual([1, 1, 1])
      expect(r.position.toArray()).toEqual([0.2, 0.3, 0.1])
      expect(head.position.toArray()).toEqual([0, 0.52, 0])
    }
  })
  /** a head's skin of `n` points from its chin to its brow, one of a mesh's own among others */
  const skinOf = (n = 9) => {
    const base = new THREE.Color(0.8, 0.55, 0.4), col = new THREE.BufferAttribute(new Float32Array((n + 4) * 3).fill(0.25), 3)
    for (let i = 0; i < n; i++) col.setXYZ(2 + i, base.r, base.g, base.b)
    return { skin: [{ col, start: 2, count: n, base, h: Float32Array.from({ length: n }, (_, i) => i / (n - 1)) }] as unknown as HeadSkin[], col, base, n }
  }
  it('the head red with rage, and its own colour again to the last bit; nothing else of the figure touched', () => {
    const { skin, col, base, n } = skinOf(), was = Float32Array.from(col.array), w = newWash()
    washHead(skin, w, 'anger', 1)
    expect(col.getX(2 + n - 1)).toBeGreaterThan(col.getY(2 + n - 1) * 1.5)
    expect(Math.abs(col.getY(2 + n - 1) - base.g)).toBeGreaterThan(0.05)
    for (const i of [0, 1, 2 + n, 3 + n]) expect(col.getX(i)).toBe(0.25)
    washHead(skin, w, null, 0)
    for (let i = 0; i < was.length; i++) expect(col.array[i]).toBeCloseTo(was[i], 6)
  })
  it('one made again half way through it (its picture lost and drawn anew): plain, though nothing says it was red', () => {
    const { skin, col } = skinOf(), was = Float32Array.from(col.array)
    washHead(skin, newWash(), 'anger', 1)
    plainHead(skin)
    for (let i = 0; i < was.length; i++) expect(col.array[i]).toBeCloseTo(was[i], 6)
  })
})

describe('no more of the shop at theirs at once than may be (item 1827, game/staff/moodStage)', () => {
  const STEP = 1 / 60
  /** `n` of them each wanting `m` from `at` to `till` (s), a frame at a time: how many are at it, the most at once, who was ever, who was kept back */
  function crowd(n: number, m: ActMood, weight: Weight, at: number, till: number, end: number) {
    const all = Array.from({ length: n }, (_, i) => newActor(i * 3.7 + 1)), ever = new Set<number>(), began: number[] = []
    let most = 0
    for (let t = at; t < end; t += STEP) {
      let on = 0
      all.forEach((a, i) => { const was = a.on; if (act(a, `s${at}-${i}`, t < till ? m : null, roomy(), t, STEP, 1, undefined, false, weight)) { on++; ever.add(i); if (!was) began.push(t - at) } })
      most = Math.max(most, on)
    }
    return { most, ever: ever.size, kept: all.filter((a) => a.kept).length, last: Math.max(...began) }
  }
  it('twenty startled at once by the thunder: three jump, the others kept back, none of them late', () => {
    const c = crowd(20, 'surprise', 'event', 5000, 5000.9, 5006)
    expect(c.most).toBe(STAGE.most); expect(c.ever).toBe(STAGE.most); expect(c.last).toBeLessThan(0.2)
  })
  it('a treat for all the staff, glad of it six seconds: three cheer at once, and no second lot of them after it', () => {
    const c = crowd(6, 'joy', 'event', 5100, 5106, 5112)
    expect(c.most).toBe(STAGE.most); expect(c.ever).toBe(STAGE.most); expect(c.last).toBeLessThan(0.5)
  })
  type Say = { mood: ActMood; weight: Weight; news?: boolean } | null
  /** each of them's cue over `s` seconds, as `say` has it at so long from `at`, a frame at a time: the most at it at once, but those letting go of theirs,
   * and when each of them began (s from `at`) */
  function play(at: number, s: number, all: { a: Actor; say: (t: number) => Say }[]) {
    const begun: number[][] = all.map(() => [])
    let most = 0
    for (let t = 0; t < s; t += STEP) {
      all.forEach(({ a, say }, i) => {
        const c = say(t), was = a.s.mood ? a.s.at : null
        act(a, `p${at}-${i}`, c?.mood ?? null, roomy(), at + t, STEP, 1, undefined, c?.news, c?.weight ?? 'event')
        if (a.s.mood && a.s.at !== was) begun[i].push(t)
      })
      most = Math.max(most, all.filter(({ a }) => a.on && !a.s.left).length)
    }
    return { most, begun }
  }
  /** something on them from `from` for `len` s */
  const from = (from: number, len: number, mood: ActMood, weight: Weight, news = false) => (t: number): Say => (t >= from && t < from + len ? { mood, weight, news } : null)
  /** walking out over the wait: as long as it's news to them (FolkFigure's MOOD_NEWS) */
  const leaves = (at: number) => from(at, 3.5, 'anger', 'lost', true)
  it('one grumbling at the wait who then walks out, three walking out at theirs already: asked again for a place, not begun over the three', () => {
    const grumbled = from(0, 2, 'anger', 'small'), left = leaves(2)
    const c = play(5400, 12, [{ a: newActor(4), say: (t) => grumbled(t) ?? left(t) }, { a: newActor(5), say: leaves(0.4) }, { a: newActor(6), say: leaves(0.5) }, { a: newActor(7), say: leaves(0.6) }])
    expect(c.most).toBe(STAGE.most)
    // (the grumble, and the rage as the first of the three's done with theirs)
    expect(c.begun[0].length).toBe(2); expect(c.begun[0][1]).toBeGreaterThan(4)
  })
  it('four walking out all but at once: three rage, the fourth has it on their face alone; one walking out a while after them has theirs in turn', () => {
    const at = (last: number) => play(5450 + last * 20, 14, [0, 0.1, 0.2, last].map((s, i) => ({ a: newActor(i * 2.3 + 1), say: leaves(s) })))
    const all = at(0.5), after = at(1.6)
    expect(all.most).toBe(STAGE.most); expect(all.begun.map((b) => b.length)).toEqual([1, 1, 1, 0])
    expect(after.most).toBe(STAGE.most); expect(after.begun.map((b) => b.length)).toEqual([1, 1, 1, 1])
  })
  it('kept back from a start at someone\'s complaint, and told off by the owner that same moment: what the player\'s done is seen all the same', () => {
    const starts = from(0.5, 1.2, 'surprise', 'event'), told = from(1.2, 0.5, 'surprise', 'sure')
    const c = play(5510, 6, [...[0, 0.02, 0.04].map((s, i) => ({ a: newActor(i + 1), say: from(s, 3, 'panic', 'event') })), { a: newActor(8), say: (t: number) => told(t) ?? starts(t) }])
    expect(c.begun[3].length).toBe(1); expect(c.begun[3][0]).toBeGreaterThan(1.15); expect(c.most).toBe(STAGE.most)
  })
  it('a raise as three are in tears: glad of it as there\'s room, if they still are by then', () => {
    const c = play(5520, 12, [...[0, 0.2, 0.4].map((s, i) => ({ a: newActor(i + 1), say: from(s, 1, 'sorrow', 'event') })), { a: newActor(9), say: from(2, 3.6, 'joy', 'event') }])
    expect(c.most).toBe(STAGE.most); expect(c.begun[3].length).toBe(1); expect(c.begun[3][0]).toBeGreaterThan(3)
  })
  it('two served at once cheer together', () => {
    const served = play(5550, 8, [0, 0.1, 0.2].map((s, i) => ({ a: newActor(i + 1), say: from(s, 1.2, 'joy', 'small') })))
    expect(served.begun.filter((b) => b.length).length).toBe(2)
  })
  it('a fourth walking out only just after the third: his turn as the first of them\'s done, not his face alone', () => {
    const c = play(5620, 14, [0, 1, 2, 2.5].map((s, i) => ({ a: newActor(i * 2.3 + 1), say: leaves(s) })))
    expect(c.most).toBe(STAGE.most); expect(c.begun.map((b) => b.length)).toEqual([1, 1, 1, 1]); expect(c.begun[3][0]).toBeGreaterThan(4.4)
  })
  const his = (seed: number, hid: boolean) => { const a = newActor(seed, 'owner'); a.hid = hid; return a }
  it('whoever\'s drawn more than once has each of their figures told whose it is: the owner at his fire and out on the floor, a cook helping out there', () => {
    const made = (file: string) => [...readFileSync(file, 'utf8').matchAll(/newActor\(([^)]*)\)/g)].map((m) => m[1])
    const his = made('src/shops/grill/staff/Boss.tsx'), theirs = made('src/scene/people/StaffFigure.tsx')
    expect(his.length).toBeGreaterThan(1)
    for (const m of his) expect(m).toContain("'owner'")
    expect(theirs.length).toBe(1); expect(theirs[0]).toMatch(/viewer \? null : id$/)
  })
  it('the owner drawn twice is one of them: the one out of sight goes along with the one that\'s seen, and never begins on its own', () => {
    // (the hidden one's asked first: a frame behind)
    const c = play(5650, 8, [{ a: his(4.2, true), say: from(0, 2, 'joy', 'event') }, { a: his(4.2, false), say: from(0, 2, 'joy', 'event') }, ...[0.6, 0.7, 0.8].map((s, i) => ({ a: newActor(i + 1), say: from(s, 1, 'sorrow', 'event') }))])
    expect(c.begun.map((b) => b.length)).toEqual([1, 1, 1, 1, 0]); expect(Math.abs(c.begun[0][0] - c.begun[1][0])).toBeLessThan(STEP * 2.5)
    const alone = play(5700, 6, [{ a: his(4.2, true), say: from(0, 2, 'panic', 'event') }, { a: his(4.2, false), say: () => null }, ...[0.5, 0.6, 0.7].map((s, i) => ({ a: newActor(i + 1), say: from(s, 1, 'sorrow', 'event') }))])
    expect(alone.begun.map((b) => b.length)).toEqual([0, 0, 1, 1, 1])
  })
  it('back at his fire half way through a flurry he had out on the floor: the same one, on to its end there, nothing heard of it at his fire before', () => {
    const fire = his(4.2, true), floor = his(4.2, false), ends: number[] = []
    const back = 1.2, c = play(5710, 9, [
      { a: fire, say: (t) => { fire.hid = t < back; if (t > 0.6 && t < back) expect(fire.s.at).toBe(floor.s.at); if (fire.on) ends[0] = t; return null } },
      { a: floor, say: (t) => { floor.hid = t >= back; if (floor.on) ends[1] = t; return from(0, 1.2, 'panic', 'event')(t) } },
    ])
    expect(c.begun.map((b) => b.length)).toEqual([1, 1]); expect(c.most).toBe(2)
    expect(ends[0]).toBeGreaterThan(2.5); expect(Math.abs(ends[0] - ends[1])).toBeLessThan(STEP * 2.5)
    // (and as long to go before the next, whichever of him was seen at the last)
    expect(fire.s.last.panic).toBe(floor.s.last.panic)
  })
  it('giving way as he comes back to his fire: the figure that\'s seen is let go of, not only the one left out on the floor', () => {
    const fire = his(4.2, true), floor = his(4.2, false)
    play(5725, 10, [
      { a: fire, say: (t) => { fire.hid = t < 1; return from(0, 3, 'joy', 'event')(t) } }, { a: floor, say: (t) => { floor.hid = t >= 1; return from(0, 3, 'joy', 'event')(t) } },
      ...[0.4, 0.5].map((s, i) => ({ a: newActor(i + 1), say: from(s, 3, 'sorrow' as ActMood, 'lost' as Weight) })), { a: newActor(8), say: (t: number) => { if (t > 1.7) { expect(fire.s.left).toBe(true); expect(floor.s.left).toBe(true) } return from(1.1, 0.5, 'surprise', 'sure')(t) } },
    ])
    expect(fire.s.left).toBe(true)
  })
  it('coming to be the one that\'s seen half way through it: their arms and head where the other\'s were, not all at once where there\'s room for them there', () => {
    // (whoever's watching almost right behind them: one's head round to them over the one shoulder, the other's over the other as it's put there)
    const out = newActor(3, 'cook-2'), home = newActor(3, 'cook-2'), full = { ...roomy(), r: 0, l: 0, body: 0.35 }, back = 0.6
    home.hid = true; out.off = 2.95; home.off = -2
    let turned = 0, arms = 0
    for (let t = 0; t < 1.6; t += STEP) {
      if (t >= back && !out.hid) { out.hid = true; home.hid = false; home.off = out.off - 2 * Math.PI }
      act(out, 'cook-2', 'joy', roomy(), 5738 + t, STEP, 1, 0, false, 'event')
      act(home, 'cook-2', 'joy', full, 5738 + t, STEP, 1, 0, false, 'event')
      if (t < back || t >= back + STEP) continue
      // (as it comes to be seen: where the other one's would have been by then, but for a frame's worth of coming to its own)
      turned = Math.abs(out.p.shake); arms = Math.abs(out.p.rx)
      for (const c of ACT_CHANNELS) expect(Math.abs(home.p[c] - out.p[c]), c).toBeLessThan(0.02 + 0.2 * Math.abs(out.p[c]))
    }
    expect(turned).toBeGreaterThan(0.3); expect(arms).toBeGreaterThan(0.1)
    // (and by its own room a while after)
    expect(home.on).toBe(true); expect(Math.abs(home.p.rx)).toBeLessThan(0.02)
  })
  it('one in the toilet with the door shut takes nobody\'s place at the thunder', () => {
    const room = new THREE.Group(), figure = new THREE.Group(), camera = new THREE.Object3D(), unseen = newActor(1)
    room.add(figure); room.visible = false
    sight(unseen, figure, camera)
    const c = play(5750, 5, [{ a: unseen, say: from(0, 0.6, 'surprise', 'event') }, ...[2, 3, 4].map((s) => ({ a: newActor(s), say: from(0.2, 0.6, 'surprise', 'event') }))])
    expect(c.begun.map((b) => b.length)).toEqual([0, 1, 1, 1])
    room.visible = true
    sight(unseen, figure, camera); expect(unseen.hid).toBe(false)
  })
  it('the character viewer\'s are on none of it: any number of them, whatever the shop\'s at', () => {
    const all = Array.from({ length: 5 }, (_, i) => newActor(i + 1))
    for (let t = 5200; t < 5201; t += STEP) all.forEach((a, i) => act(a, `v${i}`, 'joy', roomy(), t, STEP, 1, 0, true))
    expect(all.filter((a) => a.on).length).toBe(5)
  })
  it('the shop stood still: nobody begins, though there\'s room; begun as it goes on again, if it\'s still on them', () => {
    const a = newActor(2)
    act(a, 'still', 'sorrow', roomy(), 5760, STEP, 1, 0, false, 'event'); expect(a.on).toBe(true)
    const b = newActor(3)
    act(b, 'still-b', 'sorrow', roomy(), 5760, STEP, 1, 0.3, false, 'event')
    for (let t = 5760; t < 5763; t += STEP) act(b, 'still-b', 'sorrow', roomy(), t, 0, 1, 0.3, false, 'event')
    expect(b.on).toBe(false); expect(b.kept).toBe(false)
    act(b, 'still-b', 'sorrow', roomy(), 5763.1, STEP, 1, 0.3, false, 'event'); expect(b.on).toBe(true)
  })
  it('back at his fire, where he\'s been asked for a start all the while he was out: not begun over again as he\'s back, whenever that is; what comes over him after it is', () => {
    const backs = [0.5, 1.5, 2.05, 2.1, 2.15, 2.3, 2.7]
    backs.forEach((back, i) => {
      const fire = his(4.2, true), floor = his(4.2, false)
      const c = play(5800 + i * 10, 7, [
        { a: fire, say: (t) => { fire.hid = t < back; return from(0, 3, 'surprise', 'sure')(t) ?? from(3.5, 1, 'joy', 'sure')(t) } },
        { a: floor, say: (t) => { floor.hid = t >= back; return from(0, 0.3, 'surprise', 'sure')(t) } },
      ])
      const [start, glad, ...more] = c.begun[0]
      expect(start, `back at ${back}`).toBeLessThan(0.2); expect(glad, `back at ${back}`).toBeGreaterThan(3.4); expect(more, `back at ${back}`).toEqual([])
    })
  })
  it('a figure of his put on the floor only as he goes out, seen from its first frame: half way through the cheer he had at his fire', () => {
    const fire = his(4.2, false), floor = his(4.2, false)
    let at = 0
    for (let t = 0; t < 2; t += STEP) {
      fire.hid = t >= 1
      act(fire, 'cheer-0', 'joy', roomy(), 5880 + t, STEP, 1, 0, false, 'event')
      if (t < 1) { at = fire.s.at; continue }
      act(floor, 'cheer-1', 'joy', roomy(), 5880 + t, STEP, 1, 0, false, 'event')
      expect(floor.on).toBe(true); expect(floor.s.at).toBe(at)
    }
  })
  it('two who\'ve each been waiting their turn to grumble don\'t together: one, and the other a while after', () => {
    const c = play(5920, 34, [{ a: newActor(1), say: from(0, 0.5, 'surprise', 'event') }, { a: newActor(2), say: from(1, 33, 'anger', 'small') }, { a: newActor(3), say: from(2.5, 31.5, 'anger', 'small') }])
    const [x, y] = [c.begun[1][0], c.begun[2][0]]
    expect(Math.min(x, y)).toBeGreaterThan(STAGE.gap[0] - 0.1); expect(Math.abs(x - y)).toBeGreaterThan(STAGE.gap[0] - 0.1)
  })
  it('waiting for room for his cheer as he goes over from one to the other: he has it all the same, once there\'s room', () => {
    const fire = his(4.2, false), floor = his(4.2, true), glad = from(1, 5, 'joy', 'event')
    const c = play(5960, 12, [
      { a: fire, say: (t) => { fire.hid = t >= 1.6; return glad(t) } }, { a: floor, say: (t) => { floor.hid = t < 1.6; return glad(t) } },
      ...[0, 0.1, 0.2].map((s, i) => ({ a: newActor(i + 1), say: from(s, 1, 'sorrow' as ActMood, 'event' as Weight) })),
    ])
    expect(c.most).toBeLessThanOrEqual(STAGE.most + 1); expect(c.begun[1].length).toBe(1); expect(c.begun[1][0]).toBeGreaterThan(3)
  })
  it('a cook asked nothing where they\'re out of sight, as the staff are: the same gladness isn\'t begun over again as they\'re back at their board, whichever of the two comes first', () => {
    [0, 1].forEach((first) => {
      const board = newActor(5, `cook-3${first}`), out = newActor(5, `cook-3${first}`), glad = from(0, 7, 'joy', 'event')
      const both = [{ a: board, say: (t: number) => { board.hid = t >= 1 && t < 5.5; return board.hid ? null : glad(t) } }, { a: out, say: (t: number) => { out.hid = t < 1 || t >= 5.5; return out.hid ? null : glad(t) } }]
      const c = play(6000 + first * 20, 9, first ? both : both.reverse())
      expect(c.begun.map((b) => b.length), first ? 'the board first' : 'the floor first').toEqual([1, 1])
    })
  })
  it('seen on the floor for a frame yet as he\'s back at his fire: the start asked for there still isn\'t begun over again', () => {
    const fire = his(4.2, true), floor = his(4.2, false), back = 2.3
    const c = play(6040, 5, [
      { a: fire, say: (t) => { fire.hid = t < back; return from(0, 3, 'surprise', 'sure')(t) } }, { a: floor, say: (t) => { floor.hid = t >= back + STEP * 1.5; return from(0, 0.3, 'surprise', 'sure')(t) } },
    ])
    expect(c.begun[0].length).toBe(1)
  })
  it('neither of the two seen for half a second as she goes over from one to the other: on with the same cheer all the same', () => {
    const board = newActor(5, 'cook-4'), out = newActor(5, 'cook-4'), glad = from(0, 3, 'joy', 'event')
    const c = play(6050, 5, [
      { a: board, say: (t) => { board.hid = t >= 1; return board.hid ? null : glad(t) } }, { a: out, say: (t) => { out.hid = t < 1.5; return out.hid ? null : glad(t) } },
    ])
    expect(c.begun.map((b) => b.length)).toEqual([1, 1]); expect(out.s.last.joy).toBe(board.s.last.joy)
  })
  it('home for the night and in again: what they were glad of then isn\'t gone on from, what they come in glad of is theirs', () => {
    const then = play(6056, 1, [{ a: newActor(5, 'cook-5'), say: from(0, 9, 'joy', 'event') }]), now = play(6076, 3, [{ a: newActor(5, 'cook-5'), say: from(0, 2, 'joy', 'event') }])
    expect(then.begun[0].length).toBe(1); expect(now.begun[0].length).toBe(1)
  })
  it('back at their place half way through it and turned to it, one behind them now by the other shoulder: their head stays over the one it was, never from one to the other in a frame or two; free to turn the whole of them, there or in a moment, their face is seen again; at their work, it goes round by the front', () => {
    const DEG = Math.PI / 180
    // (`free`: at once, as they've got to it six tenths of a second later, not at all)
    for (const side of [1, -1]) for (const m of ['joy', 'sorrow', 'panic'] as const) for (const free of [0, 0.6, 9]) for (const dt of [1 / 60, 1 / 28]) {
      const shop = new THREE.Group(), camera = new THREE.Object3D(), them = new THREE.Group(), a = newActor(3), square = newActor(3), room = { ...roomy(), spin: 0 }
      camera.position.set(-side * 3 * Math.sin(170 * DEG), 0, 3 * Math.cos(170 * DEG))
      shop.add(camera, them); shop.updateMatrixWorld(true)
      const seen: { t: number; to: number; own: number; off: number }[] = [], turned = 0.5
      for (let t = 0; t < 2.3; t += dt) {
        if (t >= turned) them.rotation.y = side * 50 * DEG
        room.spin = t >= turned + free ? 1.5 : 0
        const who = `turned-${side}-${m}-${free}-${dt}`
        // (and the same by one facing the camera, who needn't turn: the act's own shake of the head)
        sight(a, them, camera); act(a, who, m, room, 6200 + t, dt, 1, 0); act(square, who + '-square', m, room, 6200 + t, dt, 1, 0)
        shop.updateMatrixWorld(true)
        // (from the camera to the way their face is, as it's drawn)
        const to = a.p.turn + a.p.shake, cam = Math.atan2(camera.position.x, camera.position.z) - them.rotation.y
        seen.push({ t, to, own: square.p.turn + square.p.shake, off: Math.abs(Math.atan2(Math.sin(to - cam), Math.cos(to - cam))) / DEG })
      }
      const name = `${m}, ${free < 9 ? `free in ${free} s` : 'at work'}, ${side > 0 ? 'right' : 'left'}, ${Math.round(1 / dt)} a second`
      for (const x of seen) if (x.t > 0.3 && (x.t < turned + 0.5 || free < 9)) expect(Math.sign(x.to), `${name} at ${x.t.toFixed(2)}`).toBe(-side)
      for (let i = 1; i < seen.length; i++) if (seen[i].t > 0.3) expect(Math.abs(seen[i].to - seen[i].own - seen[i - 1].to + seen[i - 1].own), `${name} at ${seen[i].t.toFixed(2)}`).toBeLessThan(13 * dt + 0.06)
      const then = seen.filter((x) => x.t > 2.05)
      expect(Math.max(...then.map((x) => x.off)), name).toBeLessThan(75)
      expect(Math.sign(then[0].to), name).toBe(free < 9 ? -side : side)
    }
  })
  it('turned about to face them with little of it left, looking back over their shoulder till then: to the front again, not on over it, the back of their head to them', () => {
    const DEG = Math.PI / 180
    for (const side of [1, -1]) for (const spin of [0, 1.5]) {
      const shop = new THREE.Group(), camera = new THREE.Object3D(), them = new THREE.Group(), a = newActor(3), square = newActor(3), room = { ...roomy(), spin }
      camera.position.set(side * 3 * Math.sin(160 * DEG), 0, 3 * Math.cos(160 * DEG))
      shop.add(camera, them); shop.updateMatrixWorld(true)
      let len = 9, before = 0
      for (let t = 0; t < len - 0.37; t += STEP) {
        const at = t >= len - 1.05
        if (at) them.rotation.y = -side * 150 * DEG
        sight(a, them, camera); act(a, `about-${side}-${spin}`, t < 1 ? 'surprise' : null, room, 6300 + t, STEP, 1, 0); act(square, `about-${side}-${spin}-square`, t < 1 ? 'surprise' : null, room, 6300 + t, STEP, 1, 0)
        shop.updateMatrixWorld(true)
        len = actS(a.s)
        const to = side * (a.p.turn + a.p.shake - square.p.turn - square.p.shake)
        if (!at) before = to
        else if (t > len - 0.45) expect(Math.abs(to)).toBeLessThan(0.45)
      }
      expect(before).toBeGreaterThan(1.8)
    }
  })
  it('walking on, a second of it left, and turned a little further from them: the head stays over that shoulder, by the front it\'s the back of it to them', () => {
    const DEG = Math.PI / 180, shop = new THREE.Group(), camera = new THREE.Object3D(), them = new THREE.Group(), a = newActor(3), room = roomy()
    camera.position.set(3 * Math.sin(160 * DEG), 0, 3 * Math.cos(160 * DEG)); shop.add(camera, them); shop.updateMatrixWorld(true)
    let len = 9
    for (let t = 0; t < len - 0.37; t += STEP) {
      if (t >= len - 1.1) them.rotation.y = -60 * DEG
      sight(a, them, camera); act(a, 'on-1', t < 1 ? 'surprise' : null, room, 6320 + t, STEP, 1, 0)
      shop.updateMatrixWorld(true)
      len = actS(a.s)
      if (t >= len - 1.1) expect(a.p.turn + a.p.shake).toBeGreaterThan(1.7)
    }
  })
  it('off from their place half way through it at double speed, looking back over their shoulder, by the way that takes their face right round: no whip of it, their feet and their neck both turning it, and soon to be seen again', () => {
    const DEG = Math.PI / 180, wrap = (r: number) => Math.atan2(Math.sin(r), Math.cos(r))
    for (const side of [1, -1]) for (const dt of [1 / 60, 1 / 28]) {
      const shop = new THREE.Group(), camera = new THREE.Object3D(), them = new THREE.Group(), a = newActor(3), square = newActor(3), room = { ...roomy(), spin: 1.5 }
      const cam = side * 170 * DEG, seen: { t: number; face: number }[] = [], name = `${side > 0 ? 'left' : 'right'}, ${Math.round(1 / dt)} a second`
      camera.position.set(3 * Math.sin(cam), 0, 3 * Math.cos(cam)); shop.add(camera, them); shop.updateMatrixWorld(true)
      for (let t = 0; t < 2.1; t += dt) {
        // (round a little more as they stand, whoever's watching past their back; then off)
        const want = -side * (t < 0.5 ? 0 : t < 1.2 ? 35 : 169) * DEG
        them.rotation.y += Math.max(-12 * dt, Math.min(12 * dt, want - them.rotation.y))
        if (t >= 1.2) room.spin = 0
        sight(a, them, camera); act(a, `off-${side}-${dt}`, 'joy', room, 6340 + t, dt * 2, 1, 0); act(square, `off-${side}-${dt}-square`, 'joy', room, 6340 + t, dt * 2, 1, 0)
        shop.updateMatrixWorld(true)
        seen.push({ t, face: wrap(a.p.turn + a.p.shake - square.p.turn - square.p.shake + them.rotation.y - cam) })
      }
      // (as it's seen, how far it's swung in any tenth of a second: both at their fastest at once it was 140 degrees)
      const n = Math.round(0.1 / dt), swung = (i: number) => { let by = 0; for (let k = i - n + 1; k <= i; k++) by += wrap(seen[k].face - seen[k - 1].face); return Math.abs(by) / DEG }
      for (let i = n; i < seen.length; i++) if (seen[i].t > 0.4) expect(swung(i), `${name} at ${seen[i].t.toFixed(2)}`).toBeLessThan(95)
      for (const x of seen) if ((x.t > 1 && x.t < 1.2) || x.t > 1.2 + 0.4) expect(Math.abs(x.face) / DEG, `${name} at ${x.t.toFixed(2)}`).toBeLessThan(60)
    }
  })
  it('watched from right behind him: his head stays round over the one shoulder as he goes out to the floor, whichever way that figure of his stood till then', () => {
    const shop = new THREE.Group(), camera = new THREE.Object3D(), board = new THREE.Group(), floor = new THREE.Group()
    const him = his(4.2, false), out = his(4.2, true), off = 3.05, shakes: number[] = [], turns: number[] = []
    // (the camera behind him, a little to his left; the other figure away on the floor, the camera before it, to its left)
    camera.position.set(3 * Math.sin(off), 0, 3 * Math.cos(off)); floor.position.set(2, 0, 1)
    floor.rotation.y = Math.atan2(camera.position.x - 2, camera.position.z - 1) - 1; floor.visible = false
    shop.add(camera, board, floor); shop.updateMatrixWorld(true)
    for (let t = 0; t < 1.4; t += STEP) {
      const at = t >= 0.9
      if (at && !floor.visible) { board.visible = false; floor.visible = true; floor.position.copy(board.position); floor.rotation.y = board.rotation.y }
      sight(him, board, camera); act(him, 'behind-0', 'joy', roomy(), 6090 + t, STEP, 1, 0, false, 'event')
      sight(out, floor, camera); act(out, 'behind-1', 'joy', roomy(), 6090 + t, STEP, 1, 0, false, 'event')
      if (at) expect(out.off).toBeCloseTo(off, 1)
      if (t > 0.6 && t < 1.2) { const a = at ? out : him; expect(a.on).toBe(true); shakes.push(a.p.shake); turns.push(a.p.turn) }
      // (where they stand, as it's drawn: a frame behind)
      shop.updateMatrixWorld(true)
    }
    for (const l of [shakes, turns]) for (let i = 1; i < l.length; i++) expect(Math.abs(l[i] - l[i - 1])).toBeLessThan(0.12)
    expect(Math.min(...shakes.map(Math.abs))).toBeGreaterThan(0.5)
  })
  it('over from the one of his figures to the other and back while his head\'s on its way round: no further in a frame for it, whichever of the two is gone through first', () => {
    const DEG = Math.PI / 180
    for (const first of [0, 1]) for (const dt of [1 / 60, 1 / 28]) {
      const shop = new THREE.Group(), camera = new THREE.Object3D(), at = 6380 + first * 10 + (dt > 0.02 ? 5 : 0), turned: number[] = []
      const figures = [his(4.2, false), his(4.2, true)].map((a) => ({ a, g: new THREE.Group() }))
      camera.position.set(3 * Math.sin(170 * DEG), 0, 3 * Math.cos(170 * DEG)); shop.add(camera, figures[0].g, figures[1].g)
      for (let i = 0, t = 0; t < 1.5; t += dt, i++) {
        // (a start: laughing, the head goes no further than a neck does, item 1854) (turned about where he stands: his head round to the other shoulder; the one of them seen for two frames, the other for the next two)
        const seen = t >= 0.9 && i % 4 >= 2 ? 1 : 0
        figures.forEach(({ g }, k) => { g.rotation.y = t >= 0.9 ? -120 * DEG : 0; g.visible = k === seen })
        shop.updateMatrixWorld(true)
        for (const k of first ? [1, 0] : [0, 1]) { const { a, g } = figures[k]; sight(a, g, camera); act(a, `over-${k}`, 'surprise', roomy(), at + t, dt, 1, 0, false, 'event') }
        if (t > 0.8) turned.push(figures[seen].a.head + figures[seen].a.body)
      }
      expect(turned[0]).toBeGreaterThan(2); expect(turned[turned.length - 1]).toBeLessThan(-0.5)
      for (let i = 1; i < turned.length; i++) expect(Math.abs(turned[i] - turned[i - 1]), `${first ? 'the other' : 'the one'} first, ${Math.round(1 / dt)} a second, frame ${i}`).toBeLessThan(13 * dt + 0.01)
    }
  })
})
