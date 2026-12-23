// The pass that draws whoever's just changed figure on from how they were drawn last (item 1843, scene/people/figureCarry), over two made-up figures of the
// same bones: a body, a head on it (squashed with it, and turned another way: sheared), a hand, a fan in the hand (folded away by the one that doesn't hold
// it), a ring hung from the hand and a shadow by their feet. No picture's drawn: only what one would be drawn from (matrixWorld).
import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CARRY } from '@/game/staff/carryOver'
import { carrier, joinFigures } from '@/scene/people/figureCarry'

const FRAME = 1 / 60
type Fig = ReturnType<typeof figure>

/** one of the figures: its bones as the game has them this frame, set by `pose`; `board`: a part more than the others have, by its feet (what the third cook cuts, item 1829) */
function figure(scene: THREE.Scene, board = false) {
  const bone = (name: string, on?: THREE.Object3D) => { const b = new THREE.Bone(); b.name = name; on?.add(b); return b }
  const body = bone('body'), head = bone('head', body), hand = bone('handR', body), fan = bone('fan', hand), left = bone('handL', body)
  const ring = new THREE.Object3D(), shadow = new THREE.Object3D(), root = new THREE.Group(), model = new THREE.Group()
  hand.add(ring); ring.position.set(0, -0.05, 0)
  const all = [body, head, hand, fan, left], more = new THREE.Bone()
  if (board) { more.name = 'board0'; more.userData.more = true; more.position.set(0.3, 0.4, 0.5); root.add(more); all.push(more) }
  const g = new THREE.BufferGeometry(), at: number[] = [], skin: number[] = [], weight: number[] = []
  all.forEach((_, i) => { at.push(0.01 * i, 0.05, 0); skin.push(i, 0, 0, 0); weight.push(1, 0, 0, 0) })
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4))
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4))
  const mesh = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial())
  model.add(body, mesh); model.scale.setScalar(1.7)
  root.add(model, shadow); scene.add(root)
  mesh.bind(new THREE.Skeleton(all))
  return { root, body, head, hand, fan, left, ring, shadow, more, mesh, all: [body, head, hand, fan, left] }
}
/** how it holds itself: `lean`, `squash` of the body, `tilt` of the head, where the hand is, the fan out or folded away */
function pose(f: Fig, lean: number, squash: number, tilt: number, hand: [number, number, number], fan: number) {
  f.body.position.set(0, 0.3, 0); f.body.rotation.set(lean, 0, 0); f.body.scale.set(1 / squash, squash, 1 / squash)
  f.head.position.set(0, 0.4, 0); f.head.rotation.set(tilt, tilt * 0.5, -tilt)
  f.hand.position.set(...hand); f.hand.rotation.set(0, hand[0], hand[1])
  f.left.position.set(-0.2, 0.1, 0.1)
  f.fan.position.set(0, 0, 0.1); f.fan.rotation.set(0.4, 0, 0); f.fan.scale.setScalar(fan)
}
const matrices = (f: Fig) => [...f.all, f.ring, f.shadow].map((o) => o.matrixWorld.toArray())
/** the furthest two of them are apart, any number of them */
const furthest = (a: number[][], b: number[][]) => Math.max(...a.map((m, i) => Math.max(...m.map((x, j) => Math.abs(x - b[i][j])))))
/** how far the one of them that went furthest went (m) */
const went = (a: number[][], b: number[][]) => Math.max(...a.map((m, i) => Math.hypot(m[12] - b[i][12], m[13] - b[i][13], m[14] - b[i][14])))

/** two of them in a scene, the first shown: he holds a hand out, bent over and squashed; the other stands straight, a fan in his hand (`board`: and a part more) */
function two(board = false) {
  const scene = new THREE.Scene(), a = figure(scene), b = figure(scene, board), who = `t${Math.random()}`
  pose(a, 0.5, 0.86, 0.5, [0.25, 0.2, 0.4], 0)
  pose(b, 0, 1.04, -0.1, [0.2, -0.1, 0.05], 1)
  b.root.visible = false
  const off = [joinFigures(who, a.root, () => a.root), joinFigures(who, b.root, () => b.root)], pass = carrier(scene)
  let t = 0
  return {
    a, b, pass, stop: () => off.forEach((f) => f()),
    /** a frame `dt` long: what it's drawn from, of the one shown; and whether all of it's put back after */
    frame(dt = FRAME) {
      t += dt
      pass.begin()
      scene.updateMatrixWorld(true)
      const f = b.root.visible ? b : a, own = matrices(f)
      pass.before(t)
      const drawn = matrices(f)
      pass.after()
      return { own, drawn, back: furthest(matrices(f), own) }
    },
    swap() { a.root.visible = !a.root.visible; b.root.visible = !b.root.visible },
    now: () => t, scene,
  }
}
/** the numbers of the bones both have out (body, head, right hand, left hand), the ring and the shadow */
const SAME = [0, 1, 2, 4, 5, 6], pick = (m: number[][]) => SAME.map((i) => m[i])

feature('換人形的那一格照上一格的樣子畫，畫完放回去（第 1843 項）', () => {
  scenario('彎著腰、頭歪著的那一個換成站直的那一個', ({ given, when, then, and }) => {
    given('兩個人形站在同一個地方，看得到第一個', (w) => { w.s = two(); w.s.frame(); w.last = w.s.frame().drawn })
    when('換成第二個', (w) => { w.s.swap(); w.f = w.s.frame() })
    then('身體、頭、兩隻手、手上掛的、腳邊的影子都跟上一格一模一樣', (w) => { expect(furthest(pick(w.f.drawn), pick(w.last))).toBeLessThan(1e-6) })
    and('畫完全部放回第二個自己的位置', (w) => { expect(w.f.back).toBe(0) })
    and('接下來一格一格變成第二個的樣子，每一格都比上一格近，沒有一格跳', (w) => {
      let before = w.f.drawn, far = furthest(pick(w.f.drawn), pick(w.f.own)), most = 0, n = 0
      while (far > 1e-9 && n < 200) {
        const f = w.s.frame(), now = furthest(pick(f.drawn), pick(f.own))
        expect(now).toBeLessThanOrEqual(far)
        most = Math.max(most, went(pick(f.drawn), pick(before)))
        before = f.drawn; far = now; n++
      }
      w.n = n
      expect(most).toBeLessThan(CARRY.hand * FRAME)
    })
    and('最多 0.7 秒就完全是第二個自己的樣子', (w) => { expect(w.n * FRAME).toBeLessThanOrEqual(CARRY.most + 2 * FRAME); w.s.stop() })
  })

  scenario('去切薯條的那一個比站在位置上的多了砧板上的東西（第 1829 項）', ({ given, when, then, and }) => {
    given('兩個人形，第二個多一樣放在砧板上的', (w) => { w.s = two(true); w.s.frame(); w.last = w.s.frame().drawn })
    when('換成第二個', (w) => { w.s.swap(); w.f = w.s.frame() })
    then('身體、頭、手還是照上一格的樣子接過去', (w) => { expect(furthest(pick(w.f.drawn), pick(w.last))).toBeLessThan(1e-6) })
    and('砧板上的那一樣留在原地，畫完也放回去', (w) => {
      const { b, pass, now, scene } = w.s
      scene.updateMatrixWorld(true)
      const at = b.more.matrixWorld.toArray()
      pass.begin(); pass.before(now() + FRAME)
      expect(furthest([b.more.matrixWorld.toArray()], [at])).toBeLessThan(1e-9)
      pass.after()
      expect(furthest([b.more.matrixWorld.toArray()], [at])).toBe(0)
    })
    and('換回第一個也一樣接過去', (w) => {
      for (let i = 0; i < 60; i++) w.s.frame()
      const last = w.s.frame().drawn
      w.s.swap()
      expect(furthest(pick(w.s.frame().drawn), pick(last))).toBeLessThan(1e-6)
      w.s.stop()
    })
  })

  scenario('新的那一個手上才有的扇子，跟在畫出來的那隻手上', ({ given, when, then, and }) => {
    given('第一個人形的扇子收著，第二個拿著扇子', (w) => { w.s = two(); w.s.frame(); w.s.frame() })
    when('換成第二個', (w) => { w.s.swap(); w.f = w.s.frame() })
    then('扇子就在畫出來的手裡，跟他自己拿著的時候一樣', (w) => {
      const m = (a: number[]) => new THREE.Matrix4().fromArray(a), inHand = (f: number[][]) => m(f[2]).invert().multiply(m(f[3])).toArray()
      expect(furthest([inHand(w.f.drawn)], [inHand(w.f.own)])).toBeLessThan(1e-6)
    })
    and('換回第一個，扇子馬上收掉，不會留在半空', (w) => {
      for (let i = 0; i < 60; i++) w.s.frame()
      w.s.swap()
      const f = w.s.frame()
      expect(Math.hypot(...f.drawn[3].slice(0, 3))).toBe(0)
      w.s.stop()
    })
  })

  scenario('邊走邊換：只留下超過那一格本來會走的那一點', ({ given, when, then, and }) => {
    given('他正往前走，每格走 7 公分', (w) => {
      w.s = two(); w.step = CARRY.walk * FRAME; w.go = (n: number) => { w.s.a.root.position.z += n * w.step; w.s.b.root.position.z += n * w.step }
      w.s.frame(); w.go(1); w.last = w.s.frame().drawn
    })
    when('換人形的那一格照樣往前走一格', (w) => { w.go(1); w.s.swap(); w.f = w.s.frame() })
    then('影子（腳）往前一格的路，不停也不多', (w) => { expect(w.f.drawn[6][14] - w.last[6][14]).toBeCloseTo(w.step, 9) })
    and('要是第二個站在 30 公分外，那一格也只走一格的路，剩下的慢慢補', (w) => {
      for (let i = 0; i < 60; i++) w.s.frame()
      w.s.a.root.position.z = w.s.b.root.position.z + 0.3
      const last = w.s.frame().drawn
      w.s.swap()
      const f = w.s.frame()
      expect(f.drawn[6][14] - last[6][14]).toBeCloseTo(w.step, 9)
      w.s.stop()
    })
  })

  scenario('一格裡場景畫了兩次（鏡子裡一次）', ({ given, when, then, and }) => {
    given('換人形之後正在變', (w) => { w.s = two(); w.s.frame(); w.s.frame(); w.s.swap(); w.s.frame(); w.s.frame() })
    when('同一格裡，畫面畫到一半又畫了一次鏡子裡的', (w) => {
      const { pass, b, scene, now } = w.s, t = now() + FRAME
      scene.updateMatrixWorld(true)
      w.own = matrices(b)
      pass.before(t); w.outer = matrices(b)
      pass.before(t); w.inner = matrices(b)
      pass.after(); w.rest = matrices(b)
      pass.after(); w.back = matrices(b)
    })
    then('兩次畫的一樣，不會多走一步；鏡子畫完，剩下的還是照原來的樣子畫', (w) => {
      expect(furthest(w.inner, w.outer)).toBeLessThan(1e-9)
      expect(furthest(w.rest, w.outer)).toBeLessThan(1e-9)
    })
    and('都畫完才放回去', (w) => { expect(furthest(w.back, w.own)).toBe(0); w.s.stop() })
  })

  scenario('暫停的時候，有一格畫到一半出錯', ({ given, when, then, and }) => {
    given('換人形之後正在變', (w) => { w.s = two(); w.s.frame(); w.s.frame(); w.s.swap(); w.s.frame(); w.s.frame() })
    when('時間停住，那一格沒有畫完', (w) => {
      const { pass, b, scene, now } = w.s
      scene.updateMatrixWorld(true)
      w.own = matrices(b); w.t = now() + FRAME
      pass.before(w.t)
      expect(furthest(matrices(b), w.own)).toBeGreaterThan(0.01)
    })
    then('下一格一開始就放回他自己的位置', (w) => { w.s.pass.begin(); expect(furthest(matrices(w.s.b), w.own)).toBe(0) })
    and('之後每一格照樣畫完就放回去', (w) => {
      const { pass, b } = w.s
      for (let i = 0; i < 3; i++) { pass.begin(); pass.before(w.t); pass.after(); expect(furthest(matrices(b), w.own)).toBe(0) }
      w.s.stop()
    })
  })
})
