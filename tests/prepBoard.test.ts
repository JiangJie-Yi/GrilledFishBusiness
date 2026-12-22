import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { prepSeconds } from '@/game/kitchen/station'
import { trackAt } from '@/game/staff/acting'
import { CREW_MOTIONS } from '@/game/staff/crewMotions'
import { newPrep, PALM, partOf, planPrep, prepAt } from '@/game/staff/prepWork'
import { cooksKnife } from '@/scene/people/cooksKnife'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'

/** where he stands at it, in the counter's own frame (Decor's `prep-front`), his front to it: a place on the counter in his own, how much smaller */
const FRONT = { x: 0.47, z: 0.97 }, OWN = 1 / (2 * STAFF_SCALE)
/** (the counter's model as the shop has it: each thing standing on its top, its box as he stands there; the round ones judged round) */
type Thing = { name: string; box: THREE.Box3; round: boolean }
function onCounter(file: string): Thing[] {
  const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const out: Thing[] = [], own = new THREE.Matrix4().set(-OWN, 0, 0, FRONT.x * OWN, 0, OWN, 0, 0, 0, 0, -OWN, FRONT.z * OWN, 0, 0, 0, 1)
  const walk = (i: number, m: THREE.Matrix4) => {
    const n = j.nodes[i], at = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))))
    if (n.mesh !== undefined) {
      const box = new THREE.Box3()
      for (const p of j.meshes[n.mesh].primitives) { const a = j.accessors[p.attributes.POSITION]; box.union(new THREE.Box3(new THREE.Vector3(...(a.min as [number, number, number])), new THREE.Vector3(...(a.max as [number, number, number])))) }
      box.applyMatrix4(at)
      // (what's on its top: not the cupboards under it, nor the top itself, nor the board he cuts on and its knife)
      if (box.max.y > 0.995 && box.min.y > 0.98 && !/^(board|knife)/.test(n.name)) out.push({ name: n.name, box: box.applyMatrix4(own), round: /^(bowl|water|salt|sesame|dish|pickledish|oroshi|citrus)/.test(n.name) })
    }
    for (const k of n.children ?? []) walk(k, at)
  }
  for (const r of j.scenes[j.scene ?? 0].nodes) walk(r, new THREE.Matrix4())
  return out
}
const NEAR = new THREE.Vector3()
/** how far a place is from a thing (0 in it) */
function off(p: THREE.Vector3, t: Thing) {
  t.box.clampPoint(p, NEAR)
  if (t.round) {
    const x = (t.box.min.x + t.box.max.x) / 2, z = (t.box.min.z + t.box.max.z) / 2, r = (t.box.max.x - t.box.min.x) / 2, d = Math.hypot(p.x - x, p.z - z), k = d > r ? r / d : 1
    NEAR.set(x + (p.x - x) * k, NEAR.y, z + (p.z - z) * k)
  }
  return NEAR.distanceTo(p)
}

describe('備料檯上的東西不擋三廚切菜（第 1829 項）', () => {
  const things = onCounter('public/models/prepCounter.glb')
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

  it('讀得到檯上的東西：飯糰、竹盤、手水碗都在', () => {
    for (const n of ['onigiri0', 'onigiri1', 'trayfloor', 'bowl', 'towel', 'sasa0']) expect(things.some((t) => t.name === n), n).toBe(true)
  })
  // (the third cook shapes the tray's own next one: guestbar/platerActing shows it without its nori till that's on)
  it('竹盤上的三顆飯糰在他放下去的地方，海苔是每顆最後的十個三角面', () => {
    const b = readFileSync('public/models/prepCounter.glb'), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')), at = 28 + n
    for (let k = 0; k < 3; k++) {
      const box = things.find((t) => t.name === `PrepDone${k}`)!.box, mid = box.getCenter(new THREE.Vector3())
      expect(mid.distanceTo(new THREE.Vector3(-0.2188, 0.6439, 0.5835 - 0.0912 * k)), `第 ${k + 1} 顆`).toBeLessThan(0.002)
      const [p] = j.meshes[j.nodes.find((q: { name: string }) => q.name === `PrepDone${k}`).mesh].primitives, a = j.accessors[p.indices], v = j.bufferViews[a.bufferView]
      expect(a.componentType).toBe(5123)
      const corner = Array.from({ length: a.count }, (_, i) => b.readUInt16LE(at + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + 2 * i)), rice = new Set(corner.slice(0, -30))
      expect(corner.length).toBeGreaterThan(200)
      expect(corner.slice(-30).filter((i) => rice.has(i)), `第 ${k + 1} 顆`).toEqual([])
      expect(new Set(corner.slice(-30)).size).toBe(20)
    }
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
