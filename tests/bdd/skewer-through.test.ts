import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PUSH_S } from '@/game/kitchen/chefFlow'
import { surfaceY } from '@/game/kitchen/coalPile'
import { PIT_LIFT, ringFootR } from '@/shops/grill/roasting/hearth'
import { PULL_MS } from '@/shops/grill/roasting/pieceLook'
import { asModel, drawnOut, drawRod, fitRod, rodClear, rodIn, toPierce, turnOnRod, type Rodded } from '@/shops/grill/roasting/rod'
import { standAtFire } from '@/shops/grill/roasting/standing'

// (item 1825, the owner's 「鐵籤和食材的模型很容易分離，開二倍速時更明顯」, the fourth time (items 230, 258, 620)) every skewered kind the game has,
// read out of the model it loads: what's checked is where its rod is drawn against its food, not one kind made up for the test
type Glb = { nodes: { name: string; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[] }[]
  meshes: { primitives: { attributes: { POSITION: number }; material: number }[] }[]; materials: { name: string }[]
  accessors: { bufferView: number; byteOffset?: number; count: number }[]; bufferViews: { byteOffset?: number; byteStride?: number }[] }
const FILE = readFileSync(join(__dirname, '../../public/models/grilledFish.glb')), HEAD = FILE.readUInt32LE(12)
const GLB = JSON.parse(FILE.subarray(20, 20 + HEAD).toString('utf8')) as Glb
const isRod = (p: { material: number }) => GLB.materials[p.material]?.name.startsWith('BambooSkewer')
const KINDS = GLB.nodes.filter((n) => n.mesh !== undefined && GLB.meshes[n.mesh].primitives.some(isRod))
const positions = (i: number) => {
  const a = GLB.accessors[i], v = GLB.bufferViews[a.bufferView], at = 28 + HEAD + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? 12
  return new THREE.BufferAttribute(Float32Array.from({ length: a.count * 3 }, (_, k) => FILE.readFloatLE(at + Math.floor(k / 3) * step + (k % 3) * 4)), 3)
}
/** a kind's first portion as the model has it, standing at the fire */
const firstOf = (n: Glb['nodes'][number]) => {
  const g = new THREE.Group()
  g.name = n.name
  g.position.fromArray(n.translation ?? [0, 0, 0])
  g.quaternion.fromArray(n.rotation ?? [0, 0, 0, 1])
  g.scale.fromArray(n.scale ?? [1, 1, 1])
  for (const p of GLB.meshes[n.mesh!].primitives) {
    const geo = new THREE.BufferGeometry().setAttribute('position', positions(p.attributes.POSITION))
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ name: GLB.materials[p.material].name })))
  }
  g.userData.home = { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone() }
  return g
}

type OnRod = Rodded & { skewerAt?: number; pullAt?: number; stickOnly: boolean }
const rodOf = (g: THREE.Object3D) => g.children.find((c) => ((c as THREE.Mesh).material as THREE.Material).name.startsWith('BambooSkewer')) as THREE.Mesh
let made = 0
/** a portion as the kitchen first finds it (Roasting's scan and bindMaterials) */
const found = (node: THREE.Object3D): OnRod => {
  asModel(node)
  const p: OnRod = { key: `bdd-${++made}`, node, homeP: node.position.clone(), homeQ0: node.quaternion.clone(), sticks: [], stickOnly: false }
  fitRod(p, rodOf(node))
  return p
}
/** a further portion, as Dish makes it: the first's node copied, whatever it's at */
const another = (first: OnRod) => {
  const g = first.node.clone(true)
  g.userData = { copy: 1, home: { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone() } }
  return g
}
/** the iron rod as it's drawn, in its piece's frame: its point, and the middle of its bar's top end */
const rodLine = (p: OnRod) => {
  const m = p.sticks[0], a = m.geometry.attributes.position, v = new THREE.Vector3(), at = new THREE.Matrix4().compose(m.position, m.quaternion, m.scale)
  const top = new THREE.Vector3()
  for (let i = 13; i <= 18; i++) top.add(v.fromBufferAttribute(a, i))
  return { point: new THREE.Vector3().fromBufferAttribute(a, 0).applyMatrix4(at), top: top.multiplyScalar(1 / 6).applyMatrix4(at) }
}
const foodMiddle = (g: THREE.Object3D) => {
  const box = new THREE.Box3()
  for (const c of g.children) if (c !== rodOf(g)) box.union(new THREE.Box3().setFromBufferAttribute((c as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute))
  return box.getCenter(new THREE.Vector3())
}
/** where a portion's rod passes its food's middle, against where the first's does (cm at its size), how far askew (degrees), and where along
 * the rod the middle is (0 its point, 1 its loop) */
const against = (p: OnRod, first: { point: THREE.Vector3; top: THREE.Vector3 }) => {
  const c = foodMiddle(p.node), s = p.node.userData.home.s as THREE.Vector3
  const near = ({ point, top }: { point: THREE.Vector3; top: THREE.Vector3 }) => {
    const u = top.clone().sub(point), len = u.length(), t = c.clone().sub(point).dot(u.normalize())
    return { at: point.clone().addScaledVector(u, t).multiply(s), u, t: t / len }
  }
  const want = near(first), is = near(rodLine(p))
  return { cm: want.at.distanceTo(is.at) * 100, deg: THREE.MathUtils.radToDeg(want.u.angleTo(is.u)), along: is.t }
}
/** every kind, a second portion ordered while the first's `at`: which of them come out with their rod out of their food, and how far */
const secondsOff = (at: (first: OnRod) => void) => KINDS.flatMap((n) => {
  const first = found(firstOf(n)), line = rodLine(first)
  at(first)
  const r = against(found(another(first)), line)
  return r.cm > 0.5 || r.deg > 0.5 || r.along < 0.1 || r.along > 0.95 ? [`${n.name} ${r.cm.toFixed(1)} cm ${r.deg.toFixed(1)}° at ${r.along.toFixed(2)}`] : []
})

feature('烤串：鐵籤一直穿在食材正中', () => {
  scenario('菜單上每一種串都在檢查裡', ({ given, then }) => {
    given('烤魚店的模型', () => {})
    then('有三十種以上的串，每一種一根籤', () => {
      expect(KINDS.length).toBeGreaterThanOrEqual(30)
      for (const n of KINDS) expect(GLB.meshes[n.mesh!].primitives.filter(isRod)).toHaveLength(1)
    })
  })

  // （以前：第二份是照第一份「當下的樣子」複製的，連籤抽到哪裡一起複製，之後那一份的籤就一直在食材外面）
  scenario('第一份已經抽了籤、躺在盤子上時，再點一份同樣的', ({ given, then }) => {
    let off: string[]
    given('第一份的籤剛抽出來', () => { off = secondsOff((p) => { p.skewerAt = 0; p.pullAt = 10_000; drawRod(p, 10_000 + PULL_MS, 1) }) })
    then('新的一份，籤照樣穿過食材正中（差不到 0.5 公分、0.5 度）', () => { expect(off).toEqual([]) })
  })
  scenario('第一份的籤正抽到一半時，再點一份', ({ given, then }) => {
    let off: string[]
    given('第一份的籤抽到一半', () => { off = secondsOff((p) => { p.skewerAt = 0; p.pullAt = 10_000; drawRod(p, 10_000 + PULL_MS / 2, 1) }) })
    then('新的一份，籤照樣穿過食材正中', () => { expect(off).toEqual([]) })
  })
  scenario('第一份還是生的、還沒穿上籤時，再點一份', ({ given, then }) => {
    let off: string[]
    given('第一份還沒穿串', () => { off = secondsOff((p) => { drawRod(p, 10_000, 1) }) })
    then('新的一份，籤一樣長、一樣穿過食材正中', () => { expect(off).toEqual([]) })
  })
  scenario('第一份正在火上烤時，再點一份', ({ given, then }) => {
    let off: string[]
    given('第一份好好地穿在籤上', () => { off = secondsOff((p) => { p.skewerAt = 0; drawRod(p, 10_000, 1) }) })
    then('新的一份，籤不歪也不偏', () => { expect(off).toEqual([]) })
  })
  scenario('3D 畫面重新開過，同一份再認一次', ({ given, then }) => {
    let off: string[]
    given('每一種的第一份，籤抽了出來', () => {
      off = KINDS.flatMap((n) => {
        const p = found(firstOf(n)), line = rodLine(p)
        p.skewerAt = 0; p.pullAt = 10_000
        drawRod(p, 10_000 + PULL_MS, 1)
        const r = against(found(p.node), line)
        return r.cm > 0.5 || r.deg > 0.5 ? [`${n.name} ${r.cm.toFixed(1)} cm ${r.deg.toFixed(1)}°`] : []
      })
    })
    then('籤還是穿過食材正中', () => { expect(off).toEqual([]) })
  })

  // （以前：剛點的那一格就穿好籤，第一份都是帶著籤從冷凍櫃拿出來的，二廚在砧板上沒有穿串）
  scenario('剛點的一份：拿到砧板上，備料的最後一步才穿籤', ({ given, then, and, but }) => {
    const at = { skewerAt: undefined, wasPresent: true, fetching: false, staged: true, prepUntil: undefined as number | undefined }
    given('營業中，客人剛點', () => {})
    then('點下去的那一格不穿', () => { expect(toPierce({ ...at, wasPresent: false, staged: false }, 1000, false)).toBe(false) })
    and('還在冷凍櫃、在二廚手上，不穿', () => { expect(toPierce({ ...at, fetching: true }, 1000, false)).toBe(false) })
    and('放到砧板上，二廚還在備料，不穿', () => { expect(toPierce({ ...at, prepUntil: Infinity }, 1000, false)).toBe(false) })
    and('備料的最後一步，穿', () => { expect(toPierce({ ...at, prepUntil: 1000 + PUSH_S * 1000 }, 1000, false)).toBe(true) })
    and('穿過的不再穿一次', () => { expect(toPierce({ ...at, skewerAt: 900 } as never, 1000, false)).toBe(false) })
    but('閉店研製時，砧板上的由玩家自己穿', () => { expect(toPierce(at, 1000, true)).toBe(false) })
  })

  // （以前：沒有二廚的時候，籤才開始穿，老闆就把料拿起來了，籤還有一半在外面）
  scenario('老闆從板子上拿串：籤整支穿好了才拿', ({ given, then, and }) => {
    let p: OnRod
    given('一份料放在板子上，籤開始穿', () => { p = found(firstOf(KINDS[0])); p.skewerAt = 10_000 })
    then('還沒穿、穿到一半的都不拿', () => {
      expect(rodIn({ skewerAt: undefined }, 10_000)).toBe(false)
      for (const ms of [0, 100, 300, PUSH_S * 1000 - 1]) expect(rodIn(p, 10_000 + ms), `${ms} ms`).toBe(false)
    })
    and('拿的時候，籤是整支長的', () => {
      expect(rodIn(p, 10_000 + PUSH_S * 1000)).toBe(true)
      drawRod(p, 10_000 + PUSH_S * 1000, 1)
      expect(p.sticks[0].scale.x).toBeCloseTo(1, 6)
    })
  })

  // （以前：量的是「當下畫多大」的它。第一份認到時還沒畫出來（縮到萬分之一），籤尖量到料的正中，料就埋進鹽裡一半）
  scenario('串插在火邊：籤尖在鹽裡兩公分，不管認到它的那一刻畫多大', ({ given, then, and }) => {
    type Stood = { name: string; drawn: number; copy: number; deep: number; out: number; lean: number; food: number }
    const stood: Stood[] = []
    const measure = (name: string, node: THREE.Object3D, drawn: number, copy: number) => {
      const own = (node.userData.home as { s: THREE.Vector3 }).s
      node.scale.copy(own).multiplyScalar(drawn)
      standAtFire(node, 'skewer')
      expect(node.scale.x).toBeCloseTo(own.x * drawn, 8)
      node.scale.copy(own)
      node.updateWorldMatrix(true, true)
      const points = (rod: boolean) => node.children.flatMap((c) => {
        if ((c === rodOf(node)) !== rod) return []
        const a = (c as THREE.Mesh).geometry.attributes.position
        return Array.from({ length: a.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(c.matrixWorld))
      })
      const rod = points(true), point = rod.reduce((a, b) => (b.y < a.y ? b : a)), top = rod.reduce((a, b) => (b.y > a.y ? b : a))
      const over = (v: THREE.Vector3) => v.y - surfaceY(v.x, v.z, PIT_LIFT)
      stood.push({ name, drawn, copy, deep: -over(point), out: Math.hypot(point.x, point.z) - ringFootR(point.x, point.z),
        lean: THREE.MathUtils.radToDeg(top.sub(point).angleTo(new THREE.Vector3(0, 1, 0))), food: Math.min(...points(false).map(over)) })
    }
    given('每一種的第一份（還沒畫出來、正冒出來、照原本大小）與照著它複製的第二份', () => {
      for (const n of KINDS) for (const drawn of [1e-4, 0.3, 1]) {
        const root = new THREE.Group(), first = firstOf(n)
        root.add(first)
        measure(n.name, first, drawn, 0)
        // (as Dish makes it: the first's node copied, put where the model has the first)
        const second = another({ node: first } as OnRod), home = first.userData.home as { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }
        second.position.copy(home.p); second.quaternion.copy(home.q)
        second.userData.home = { p: home.p.clone(), q: home.q.clone(), s: home.s.clone() }
        root.add(second)
        measure(n.name, second, drawn, 1)
      }
    })
    then('籤尖都在鹽裡 2 公分', () => { expect(stood.filter((s) => Math.abs(s.deep - 0.02) > 0.001)).toEqual([]) })
    and('都站在爐框裡那一圈上', () => { expect(stood.filter((s) => Math.abs(s.out) > 0.001)).toEqual([]) })
    and('同一種站得一樣直：第二份不會多扶一次', () => {
      for (const n of KINDS) { const l = stood.filter((s) => s.name === n.name).map((s) => s.lean); expect(Math.max(...l) - Math.min(...l), n.name).toBeLessThan(0.01) }
    })
    and('料都在鹽的上面，沒有埋進去', () => { expect(stood.filter((s) => s.food < 0).map((s) => `${s.name} ${(s.food * 100).toFixed(1)} cm`)).toEqual([]) })
  })

  // （以前：繞著模型的 X 軸翻，玉米、香腸的籤是橫著的，整支翻過來，籤尖朝天、料插進炭裡）
  scenario('在火上烤到一半，翻面', ({ given, then, and }) => {
    let moved: string[], turned: string[]
    given('每一種串插在鹽床上，慢慢轉半圈', () => {
      moved = []; turned = []
      for (const n of KINDS) {
        const p = found(firstOf(n)), q0 = p.node.quaternion.clone(), p0 = p.node.position.clone()
        const world = () => { const l = rodLine(p); p.node.updateMatrixWorld(true); return { point: p.node.localToWorld(l.point), top: p.node.localToWorld(l.top) } }
        const was = world(), side = foodMiddle(p.node).add(new THREE.Vector3(0.03, 0.05, 0.07)), side0 = p.node.localToWorld(side.clone())
        let far = 0
        for (let k = 0; k <= 12; k++) {
          p.node.quaternion.copy(q0); p.node.position.copy(p0)
          turnOnRod(p, (k / 12) * Math.PI)
          const is = world()
          far = Math.max(far, is.point.distanceTo(was.point), is.top.distanceTo(was.top))
        }
        if (far > 0.001) moved.push(`${n.name} ${(far * 100).toFixed(1)} cm`)
        // (half way round its rod: a point beside it come out as far the other side of it)
        const u = was.top.clone().sub(was.point).normalize(), off = (v: THREE.Vector3) => v.clone().sub(was.point).addScaledVector(u, -v.clone().sub(was.point).dot(u))
        if (off(side0).add(off(p.node.localToWorld(side.clone()))).length() > 0.001) turned.push(n.name)
      }
    })
    then('籤尖留在鹽床的洞裡、籤環不動', () => { expect(moved).toEqual([]) })
    and('料翻到另一面', () => { expect(turned).toEqual([]) })
  })

  // （以前：籤才抽出四成，料就開始散開；二倍速時籤還沒抽完，料已經擺好了）
  scenario('裝盤抽籤：料等籤整支抽出來才散開', ({ given, then, and }) => {
    let p: OnRod
    given('一串剛放到盤子上，開始抽籤', () => { p = found(firstOf(KINDS[0])); p.skewerAt = 0; p.pullAt = 10_000 })
    then('一倍速、二倍速、突然掉幀，料開始散開的那一刻，籤都已經不在食材裡', () => {
      for (const frame of [1000 / 120, 1000 / 60, 1000 / 30, 100, 700, 1500]) for (let ms = 0; ms < 3000; ms += frame) {
        drawRod(p, 10_000 + ms, 1)
        if (rodClear(ms)) expect(p.sticks[0].visible, `${ms} ms`).toBe(false)
      }
    })
    and('籤抽出來的路，比它自己還長一點', () => { expect(drawnOut(PULL_MS)).toBeGreaterThan(1) })
    and('抽籤以前，籤好好地在食材裡', () => { expect(drawnOut(0)).toBe(0) })
  })
})
