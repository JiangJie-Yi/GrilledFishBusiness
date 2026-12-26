import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { prepSeconds } from '@/game/kitchen/station'
import { trackAt } from '@/game/staff/acting'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { newPrep, PALM, partOf, planPrep, prepAt } from '@/game/staff/prepWork'
import { CASE_S, caseGrip, caseLid, LID_OPENS, restOf } from '@/game/staff/counterRound'
import { BALL_AT, ballAt, newBall, RICE_BALL } from '@/game/staff/riceBall'
import { cooksKnife } from '@/scene/people/cooksKnife'
import { PREP_TRAY } from '@/shops/grill/bar'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'

/** where he stands at it, in the counter's own frame (Decor's `prep-front`), his front to it: a place on the counter in his own, how much smaller */
const FRONT = { x: 0.47, z: 0.97 }, OWN = 1 / (2 * STAFF_SCALE)
const own = new THREE.Matrix4().set(-OWN, 0, 0, FRONT.x * OWN, 0, OWN, 0, 0, 0, 0, -OWN, FRONT.z * OWN, 0, 0, 0, 1)
/** (the counter's model as the shop has it: each thing standing on its top, its box as he stands there; the round ones judged round) */
type Thing = { name: string; box: THREE.Box3; round: boolean }
function onCounter(file: string, up = 0): Thing[] {
  const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const out: Thing[] = []
  const walk = (i: number, m: THREE.Matrix4) => {
    const n = j.nodes[i], at = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))))
    if (n.mesh !== undefined) {
      const box = new THREE.Box3()
      for (const p of j.meshes[n.mesh].primitives) { const a = j.accessors[p.attributes.POSITION]; box.union(new THREE.Box3(new THREE.Vector3(...(a.min as [number, number, number])), new THREE.Vector3(...(a.max as [number, number, number])))) }
      box.applyMatrix4(at)
      // (what's on its top: not the cupboards under it, nor the top itself, nor the board he cuts on and its knife)
      // (item 1972: nor what's there only while it's being put away)
      if (box.max.y > 0.995 && box.min.y > 0.98 && !/^(board|knife|CareSpread|CareBundle|CarePad)/.test(n.name)) out.push({ name: n.name, box: box.applyMatrix4(own), round: /^(bowl|water|salt|sesame|CareCrock)/.test(n.name) })
    }
    for (const k of n.children ?? []) walk(k, at)
  }
  for (const r of j.scenes[j.scene ?? 0].nodes) walk(r, new THREE.Matrix4().makeTranslation(0, up, 0))
  return out
}
/** a thing of the kitchen's food (stoveFood.glb), by its name: its corners, and the three of each triangle */
function food(name: string) {
  const b = readFileSync('public/models/stoveFood.glb'), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')), at = 28 + n
  const [p] = j.meshes[j.nodes.find((q: { name: string }) => q.name === name).mesh].primitives, a = j.accessors[p.attributes.POSITION], i = j.accessors[p.indices], v = j.bufferViews[a.bufferView], w = j.bufferViews[i.bufferView]
  expect([a.componentType, i.componentType]).toEqual([5126, 5123])
  const from = at + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? 12, first = at + (w.byteOffset ?? 0) + (i.byteOffset ?? 0)
  return { corners: Array.from({ length: a.count }, (_, k) => new THREE.Vector3(b.readFloatLE(from + k * step), b.readFloatLE(from + k * step + 4), b.readFloatLE(from + k * step + 8))), of: Array.from({ length: i.count }, (_, k) => b.readUInt16LE(first + 2 * k)) }
}
/** what's laid out on the counter to eat (its PrepFoods, in their box), each by itself: what hangs together by its corners' places is one */
function laidOut(): Thing[] {
  const { corners, of } = food('PrepFoods'), where = new Map<string, number>(), up = corners.map((c, k) => { const key = c.toArray().map((x) => x.toFixed(4)).join(); if (!where.has(key)) where.set(key, k); return where.get(key)! })
  const top = (k: number): number => { while (up[k] !== k) k = up[k] = up[up[k]]; return k }
  for (let k = 0; k < of.length; k += 3) { up[top(of[k])] = top(of[k + 1]); up[top(of[k + 1])] = top(of[k + 2]) }
  const boxes = new Map<number, THREE.Box3>()
  const [, bx, by, bz] = restOf('box', false, PREP_TRAY)
  corners.forEach((c, k) => { const t = top(k); if (!boxes.has(t)) boxes.set(t, new THREE.Box3()); boxes.get(t)!.expandByPoint(c.add(new THREE.Vector3(bx, by, bz))) })
  return [...boxes.values()].map((b) => { const c = b.getCenter(new THREE.Vector3()); return { name: `吃的(${c.x.toFixed(2)}, ${c.z.toFixed(2)})`, box: b.applyMatrix4(own), round: false } })
}
/** a finished rice ball as it stands in the case, in its nth place */
const finished = (k: number): Thing => ({ name: `木盒裡第 ${k + 1} 顆`, round: false,
  box: new THREE.Box3().setFromPoints(food('PrepBall').corners.map((c) => c.applyEuler(new THREE.Euler(Math.PI / 2, PREP_TRAY.turn[k], 0, 'YXZ')).add(new THREE.Vector3(PREP_TRAY.x, PREP_TRAY.up, PREP_TRAY.z[k])))).applyMatrix4(own) })
const NEAR = new THREE.Vector3()
/** (item 1972) the case the rice balls stand in, end on: narrower to its roof, its glass on the side to the board as thick again (the counter's own frame, from its middle and the counter's top) */
const ENDS: [number, number][] = [[-0.16, 0], [0.16, 0], [0.073, 0.274], [-0.081, 0.274]]
/** how far a place is from a thing (0 in it) */
function off(p: THREE.Vector3, t: Thing) {
  if (/^CareCase/.test(t.name)) {
    const x = FRONT.x - p.x / OWN - PREP_TRAY.x, y = p.y / OWN - restOf('box', false, PREP_TRAY)[2], z = Math.max(0, t.box.min.z - p.z, p.z - t.box.max.z) / OWN
    let d = Infinity, inside = true
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = ENDS[i], [bx, by] = ENDS[(i + 1) % 4], ex = bx - ax, ey = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)))
      d = Math.min(d, Math.hypot(x - ax - ex * k, y - ay - ey * k))
      if (ex * (y - ay) - ey * (x - ax) < 0) inside = false
    }
    return Math.hypot(inside ? 0 : d, z) * OWN
  }
  t.box.clampPoint(p, NEAR)
  if (t.round) {
    const x = (t.box.min.x + t.box.max.x) / 2, z = (t.box.min.z + t.box.max.z) / 2, r = (t.box.max.x - t.box.min.x) / 2, d = Math.hypot(p.x - x, p.z - z), k = d > r ? r / d : 1
    NEAR.set(x + (p.x - x) * k, NEAR.y, z + (p.z - z) * k)
  }
  return NEAR.distanceTo(p)
}

describe('備料檯上的東西不擋三廚切菜（第 1829 項）', () => {
  const bare = [...onCounter('public/models/prepCounter.glb'), ...onCounter('public/models/prepCare.glb', restOf('box', false, PREP_TRAY)[2])], laid = laidOut(), tray = [0, 1, 2].map(finished), things = [...bare, ...laid, ...tray]
  const named = (n: string) => bare.find((t) => t.name === n)!.box
  const knife = (() => { const a = cooksKnife().attributes.position, out: THREE.Vector3[] = []; for (let i = 0; i < a.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(a, i)); return out })()
  const run = (each: (tag: string, right: THREE.Vector3, left: THREE.Vector3, blade: THREE.Matrix4 | null) => void) => {
    const { ly, lz, lw } = CREW_MOTIONS.chop.tracks, R = new THREE.Vector3(), L = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3()
    for (const [kind, id] of [['chips', 'Fries'], ['tempura', 'Tempura']] as const) for (const n of [1, 2, 3]) {
      const of = prepSeconds(id, n), plan = planPrep(kind, n, of), o = newPrep()
      for (let t = 0; t < of; t += 1 / 30) {
        prepAt(kind, n, plan, t, o)
        // (the knife's lift is the motion's own)
        const cut = o.act === 'chop', at = (k?: typeof ly) => (cut && k ? trackAt(k, o.t % 1, true) * o.amp : 0)
        R.set(o.right.x, o.right.y + at(ly), o.right.z + at(lz)); L.set(o.left.x, o.left.y, o.left.z)
        const held = o.knife.k > 0.9 ? M.compose(new THREE.Vector3(R.x, R.y - o.knife.low, R.z), Q.setFromEuler(E.set(o.knife.tip - at(lw), o.knife.yaw, o.knife.roll)), ONE.setScalar(o.knife.k)) : null
        each(`${id} ×${n} ${plan[partOf(plan, t)].step} ${t.toFixed(2)}`, R, L, held)
      }
    }
  }

  it('讀得到檯上的東西：木盒、小菜盒、手水碗、磨泥盤都在', () => {
    for (const n of ['CareCase', 'CareCaseLid', 'CareLeaves', 'CareTop', 'CareTopLid', 'CareTray', 'CareNoriLid', 'bowl', 'grater']) expect(bare.some((t) => t.name === n), n).toBe(true)
    expect(laid.length).toBeGreaterThan(12)
  })
  it('小菜都在有蓋的盒子裡，沒有一樣裸露在檯上（第 1972 項）', () => {
    const box = named('CareTop'), lid = named('CareTopLid')
    for (const t of laid) {
      expect(t.box.min.x > box.min.x && t.box.max.x < box.max.x && t.box.min.z > box.min.z && t.box.max.z < box.max.z, t.name).toBe(true)
      expect(t.box.min.y, t.name).toBeGreaterThan(box.min.y)
      expect(t.box.max.y, t.name).toBeLessThan(lid.max.y)
    }
    expect(lid.min.x).toBeLessThan(box.min.x + 0.02); expect(lid.max.x).toBeGreaterThan(box.max.x - 0.02)
  })
  it('捏好的飯糰站在木盒裡的葉子上，就是他手裡那一顆的大小', () => {
    const leaves = named('CareLeaves'), kept = named('CareCase')
    for (let k = 0; k < 3; k++) {
      const { box } = tray[k], mid = box.getCenter(new THREE.Vector3()), under = leaves.getCenter(new THREE.Vector3())
      expect(Math.abs(mid.x - under.x), `第 ${k + 1} 顆`).toBeLessThan(0.003)
      expect(mid.z > leaves.min.z && mid.z < leaves.max.z, `第 ${k + 1} 顆`).toBe(true)
      expect(leaves.max.y - box.min.y, `第 ${k + 1} 顆`).toBeGreaterThan(-0.001)
      expect(leaves.max.y - box.min.y, `第 ${k + 1} 顆`).toBeLessThan(0.004)
      // (all of it in there)
      expect(kept.containsBox(box), `第 ${k + 1} 顆`).toBe(true)
      const at = new THREE.Vector3(-0.24, 0.6734, 0.5835 - 0.0912 * k)
      expect(new THREE.Vector3(PREP_TRAY.x, PREP_TRAY.up, PREP_TRAY.z[k]).applyMatrix4(own).distanceTo(at), `第 ${k + 1} 顆`).toBeLessThan(1e-3)
      expect(box.max.y - at.y).toBeCloseTo(RICE_BALL.high, 2)
      expect(at.y - box.min.y).toBeCloseTo(RICE_BALL.foot, 2)
      expect((box.max.x - box.min.x) / 2).toBeCloseTo(RICE_BALL.wide, 2)
    }
  })
  /** (item 1972: the case's own bars about its open side (its two posts there, its roof's edge), and how far a place is from the nearest of them) */
  const BARS = (() => {
    const [cx, cz, up] = [PREP_TRAY.x, PREP_TRAY.z[1], restOf('box', false, PREP_TRAY)[2]], X = (h: number) => 0.152 - (h - 0.01) / 3, at = (x: number, y: number, z: number) => new THREE.Vector3(cx + x, up + y, cz + z).applyMatrix4(own)
    return [-1, 1].map((s) => new THREE.Line3(at(-X(0.032), 0.032, s * 0.239), at(-X(0.268), 0.268, s * 0.239))).concat(new THREE.Line3(at(-X(0.268), 0.268, -0.239), at(-X(0.268), 0.268, 0.239)))
  })()
  const BAR = 0.0063 * OWN, offBars = (p: THREE.Vector3) => Math.min(...BARS.map((l) => l.closestPointToPoint(p, true, NEAR).distanceTo(p))) - BAR
  it('放進木盒：飯糰從開著的那一面進去，不碰柱子和盒頂；手也只到門口（第 1972 項）', () => {
    const o = newBall(), corners = food('PrepBall').corners, p = new THREE.Vector3(), roof = named('CareCase').max.y - 0.0126 * OWN
    for (let k = 0; k < 3; k++) {
      const shape = corners.map((c) => c.clone().applyEuler(new THREE.Euler(Math.PI / 2, PREP_TRAY.turn[k], 0, 'YXZ')).applyMatrix4(own).sub(new THREE.Vector3(FRONT.x * OWN, 0, FRONT.z * OWN)))
      for (let u = BALL_AT.off; u <= 1; u += 1 / 300) {
        ballAt(u, new THREE.Vector3(PREP_TRAY.x, PREP_TRAY.up, PREP_TRAY.z[k]).applyMatrix4(own), o)
        for (const c of shape) {
          p.copy(c).add(new THREE.Vector3(o.ball.x, o.ball.y, o.ball.z))
          expect(offBars(p), `第 ${k + 1} 顆 ${u.toFixed(3)}`).toBeGreaterThan(0)
          if (p.x < BARS[2].start.x) expect(p.y, `第 ${k + 1} 顆 ${u.toFixed(3)}`).toBeLessThan(roof)
        }
        expect((PALM - offBars(p.set(o.left.x, o.left.y, o.left.z))) / OWN, `第 ${k + 1} 顆 ${u.toFixed(3)} 手`).toBeLessThan(0.02)
      }
    }
  })
  it('掀開、蓋回木盒的玻璃蓋，另一隻手和飯糰都不在它底下（第 1972 項）', () => {
    const o = newBall(), hand = [0, 0, 0], p = new THREE.Vector3(), lid = new THREE.Line3()
    for (const opens of [true, false]) for (let t = 0; t <= (opens ? CASE_S.up : CASE_S.shut); t += 1 / 120) {
      ballAt(opens ? 0 : 1, new THREE.Vector3(PREP_TRAY.x, PREP_TRAY.up, PREP_TRAY.z[2]).applyMatrix4(own), o)
      const far = caseLid(t, opens, hand), a = LID_OPENS * far, up = restOf('box', false, PREP_TRAY)[2]
      // (its foot, from its hinge)
      const at = (x: number, y: number) => new THREE.Vector3(0.783 + x * Math.cos(a) - y * Math.sin(a), up + 0.268 + x * Math.sin(a) + y * Math.cos(a), 0)
      lid.set(at(0.012, -0.011), at(-0.061, -0.232))
      for (const h of [o.left]) { p.set(h.x, h.y, h.z).applyMatrix4(own.clone().invert()).setZ(0); expect(lid.closestPointToPoint(p, true, NEAR).distanceTo(p), `${opens} ${t.toFixed(2)}`).toBeGreaterThan(PALM / OWN) }
      // (his hand on it, not through it, once it's there)
      if (caseGrip(t, opens) === 1) { p.fromArray(hand).setZ(0); expect(lid.closestPointToPoint(p, true, NEAR).distanceTo(p), `${opens} ${t.toFixed(2)}`).toBeLessThan(0.1) }
      expect(hand[1] - PALM / OWN, `${opens} ${t.toFixed(2)}`).toBeGreaterThan(up - 0.03)
    }
  })
  it('捏飯糰、放進木盒，手不碰檯上的東西', () => {
    const o = newBall(), hits = new Map<string, number>()
    for (let k = 0; k < 3; k++) for (let u = 0; u <= 1; u += 1 / 300) {
      ballAt(u, new THREE.Vector3(PREP_TRAY.x, PREP_TRAY.up, PREP_TRAY.z[k]).applyMatrix4(own), o)
      // (the case by itself above; the rice balls in it, three-cornered, in the shop's own test of him: tests/bdd/rice-ball.test.ts)
      for (const h of ['right', 'left'] as const) for (const t of [...bare, ...laid]) {
        if (/^Care(Case|Leaves)/.test(t.name) && (h === 'left' || t.name !== 'CareCase')) continue
        // (its own water; the one he's put down is his)
        if (h === 'left' && u < BALL_AT.rice[0] && /^(bowl|water)/.test(t.name)) continue
        const p = o[h], deep = (PALM - off(new THREE.Vector3(p.x, p.y, p.z), t)) / OWN
        if (deep > 0.005) hits.set(`第 ${k + 1} 顆 ${h} ${t.name}`, Math.max(deep, hits.get(`第 ${k + 1} 顆 ${h} ${t.name}`) ?? 0))
      }
    }
    expect([...hits]).toEqual([])
  })
  it('刀從拿起來到放回去，都不碰檯上的東西', () => {
    const p = new THREE.Vector3(), hits = new Set<string>()
    run((tag, _, __, blade) => { if (blade) for (const v of knife) { p.copy(v).applyMatrix4(blade); for (const t of things) if (off(p, t) <= 0) hits.add(`${t.name} ${tag.split(' ').slice(0, 3).join(' ')}`) } })
    expect([...hits]).toEqual([])
  })
  it('兩隻手也不碰（貼著的不到兩公分）', () => {
    const most = new Map<string, number>()
    run((tag, right, left) => { for (const [who, h] of [['右手', right], ['左手', left]] as const) for (const t of things) { const deep = (PALM - off(h, t)) / OWN; if (deep > 0.02) most.set(`${who} ${t.name} ${tag.split(' ').slice(0, 3).join(' ')}`, Math.max(most.get(`${who} ${t.name} ${tag.split(' ').slice(0, 3).join(' ')}`) ?? 0, Math.round(deep * 1000) / 10)) } })
    expect([...most]).toEqual([])
  })
})
