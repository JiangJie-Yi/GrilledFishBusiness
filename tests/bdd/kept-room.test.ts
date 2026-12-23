import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { H, W, apart, softCard, type Cloth } from '../softCard'
import { CELLS, cellDrawing } from '@/scene/render/cellRuns'
import { inkModel } from '@/scene/render/inkHull'
import { WINDOW_SWINGS } from '@/scene/render/indoorSun'
import { KEPT, PACE, dotsOf, farOf, forgetKept, keepRoom, keepable, keptRoomTemplates, placesIn } from '@/scene/render/keptRoom'
import { MERGE_TURNS, mergeAway, positionsOnGpu, putBack, takeOut, giveBack } from '@/scene/render/worldMerge'

let now = 0
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type World = Record<string, any>
const FRAME = 16
const toon = (r: number, g: number, b: number, o: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ color: new THREE.Color().setRGB(r, g, b), ...o })

/** cut out by its picture, which has holes there */
const slats = (hole: (at: THREE.Vector3) => boolean) => { const map = new THREE.Texture(); map.userData.hole = hole; return toon(0.7, 0.6, 0.2, { map, alphaTest: 0.5, side: THREE.DoubleSide }) }
/** a floor, and on it: six pieces in the room's merge, in two stretches of it; two stools, a lattice cut out by its picture, a pot with an ink
 * line, a row of bowls (instances); a glass before them, seen through; somebody walking about. A fire that flickers, a lamp over the hearth
 * that casts the walker's shadow, a lamp at the back */
function shop(w: World, parts = 1, { past = 0, ...can }: { links?: boolean; copies?: boolean; samples?: boolean; past?: number } = {}) {
  now = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  MERGE_TURNS.spans.length = 0; MERGE_TURNS.many = false
  for (const m of w.pieces ?? []) giveBack(m)
  // (nothing's small here, but where it's said to be: on a picture of so few dots nothing is)
  Object.assign(PACE, { atOnce: 100, look: 3000, wait: 5000, glance: 700, soon: 600, small: 0, pages: 0.5, owed: 12000 }); WINDOW_SWINGS.clear()
  for (const k of ['jgsWin1', 'jgsIndoorDay']) (THREE.ShaderLib.standard.uniforms as Record<string, THREE.IUniform>)[k].value.fill(0)
  w.card = Object.assign(softCard(parts, past), can)
  w.scene = new THREE.Scene(); w.camera = new THREE.PerspectiveCamera(50, W / H, 0.5, 40); w.camera.position.set(0, 4, 9); w.camera.lookAt(0, 0.5, 0)
  const put = (name: string, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.name = name; o.position.set(x, y, z); w.scene.add(o); w[name] = o; return o }
  w.put = put
  put('floor', new THREE.BoxGeometry(12, 0.2, 9), toon(0.5, 0.4, 0.3), 0, -0.1, 0)
  put('stool1', new THREE.BoxGeometry(0.8, 0.8, 0.8), toon(0.6, 0.2, 0.1), -1.2, 0.41, 2.2)
  put('stool2', new THREE.CylinderGeometry(0.4, 0.5, 0.9, 12), toon(0.2, 0.6, 0.1), 1.3, 0.46, 2.4)
  put('lattice', new THREE.PlaneGeometry(3, 1.4), slats((at) => Math.sin(at.x * 9) > 0), 0, 0.9, -1.2)
  put('pot', new THREE.CylinderGeometry(0.5, 0.4, 0.8, 12), toon(0.3, 0.3, 0.6), 2.8, 0.42, 0.6)
  inkModel(w.pot, undefined, { width: 0.05 })
  const bowls = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), toon(0.7, 0.7, 0.5), 5)
  for (let i = 0; i < 5; i++) bowls.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-3 + i * 0.5, 0.11, 3.2))
  bowls.name = 'bowls'; w.scene.add(bowls); w.bowls = bowls
  put('walker', new THREE.BoxGeometry(0.5, 1.6, 0.4), toon(0.8, 0.5, 0.4), 0, 0.81, 0.8)
  put('glass', new THREE.PlaneGeometry(1.5, 1), toon(0.4, 0.7, 0.8, { transparent: true, opacity: 0.4, depthWrite: false }), 1.2, 1.2, 3.2)
  // (the merge: each piece's corners in the room's own frame, let go of in memory as they're sent up)
  w.pieces = [[-4.5, -2], [-3.2, -2.6], [-4, 0.4], [3.4, -2.4], [4.6, -1.6], [4.4, 1.6]].map(([x, z], i) => put(`piece${i}`, new THREE.BoxGeometry(0.7, 0.8 + i * 0.1, 0.7), toon(0.2 + i / 10, 0.5, 0.6 - i / 10), x, 0.42 + i * 0.05, z))
  w.scene.updateMatrixWorld()
  const at: number[] = [], tints: number[] = [], first = [0, 0], count = [0, 0], box: number[] = [], spans: { from: number; n: number; cell: number }[] = []
  for (const cell of [0, 1]) {
    const b = new THREE.Box3()
    first[cell] = at.length / 3
    for (const m of w.pieces.slice(3 * cell, 3 * cell + 3)) {
      const g = m.geometry.toNonIndexed().applyMatrix4(m.matrixWorld), n = g.attributes.position.count
      spans.push({ from: at.length / 3, n, cell }); at.push(...g.attributes.position.array); for (let i = 0; i < n; i++) tints.push(...m.material.color.toArray())
      g.computeBoundingBox(); b.union(g.boundingBox)
    }
    count[cell] = at.length / 3 - first[cell]
    box.push(...b.min.toArray(), ...b.max.toArray())
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.userData.tints = new Float32Array(tints); g.computeBoundingSphere(); g.computeBoundingBox()
  ;(g.attributes.position as THREE.BufferAttribute).onUpload(positionsOnGpu(w.card.gl))
  const room = put('room', g, toon(1, 1, 1), 0, 0, 0)
  room.userData.worldBatch = true
  CELLS.set(room, { first: Int32Array.from(first), count: Int32Array.from(count), box: Float32Array.from(box), sphere: new Float32Array(8), total: at.length / 3 })
  w.pieces.forEach((m: THREE.Mesh, i: number) => mergeAway(m, { mesh: room, ...spans[i], src: m, toRoot: null, push: 0 }))
  // (the lamps)
  w.scene.add(new THREE.AmbientLight(new THREE.Color().setRGB(0.3, 0.3, 0.35), 1))
  w.fire = new THREE.PointLight(new THREE.Color().setRGB(1, 0.5, 0.2), 0.3, 5); w.fire.position.set(-1, 0.6, 0.5)
  w.back = new THREE.PointLight(new THREE.Color().setRGB(0.8, 0.8, 1), 0.2, 6); w.back.position.set(3.5, 2, -2)
  w.hearth = new THREE.SpotLight(new THREE.Color().setRGB(1, 0.9, 0.7), 0.35, 7); w.hearth.position.set(0, 4, 0)
  w.scene.add(w.fire, w.back, w.hearth)
  // (the walker's shadow: a soft round about its feet)
  w.round = (p: THREE.Vector3) => Math.min(1, Math.max(0, Math.hypot(p.x - w.walker.position.x, p.z - w.walker.position.z) / 0.9 - 0.2))
  w.card.casts(w.hearth, w.round)
  cellDrawing(w.card.r)
  // (as the page loads: the programs it's to need)
  forgetKept(); w.templates = keptRoomTemplates(w.scene)
  keepRoom(w.card.r)
  w.n = 0
  /** what goes on by itself: the fire flickers, the walker walks */
  w.goesOn = () => { w.n++; w.fire.intensity = 0.3 + 0.08 * Math.sin(w.n * 1.7) + 0.03 * Math.sin(w.n * 0.31); w.walker.position.x = 2.4 * Math.sin(w.n / 40); w.walker.position.z = 0.9 + 0.8 * Math.cos(w.n / 55) }
  w.worst = 0; w.where = ''
  /** a frame: what goes on, `also` done, the picture drawn; and set beside the same instant drawn as ever */
  w.frame = (n = 1, also?: (i: number) => void) => {
    for (let i = 0; i < n; i++) {
      now += FRAME
      w.goesOn(); also?.(i)
      w.card.r.render(w.scene, w.camera)
      const d = apart(w.card.screen as Cloth, w.card.truth(w.scene, w.camera))
      if (d.most > w.worst) { w.worst = d.most; w.where = `frame ${w.n}, dot ${d.x},${d.y}: ${d.most.toFixed(4)} (kept ${KEPT.kept}, left ${KEPT.left}, holes ${KEPT.holes}, ${w.said ?? ''})` }
    }
    return [...w.card.order]
  }
  /** so many frames gone by, the last of them drawn */
  w.step = (n: number) => { for (let i = 1; i < n; i++) { now += FRAME; w.goesOn() } w.frame() }
  /** so many seconds gone by, a frame now and then */
  w.rest = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { now += 100 - FRAME; w.frame() } return w.frame() }
}
/** a way in the day comes in by (jgsWin1), `ajar` how far it's open */
const doorway = (w: World) => {
  const lib = THREE.ShaderLib.standard.uniforms as Record<string, THREE.IUniform>
  w.door = lib.jgsWin1.value as Float32Array
  w.door.set([-4.5, 1, 3, 3.5, -1, 0, 0, 0.7, -3.8, 0, 3, 0.8, 0.16]); lib.jgsIndoorDay.value.set([0.3, 0.3, 0.3, 1, 1, 1, 1, 0, 1, 1])
  w.sun = new THREE.DirectionalLight(new THREE.Color().setRGB(1, 0.9, 0.8), 0.25); w.scene.add(w.sun)
  w.ajar = (k: number) => { w.door[7] = 0.7 + 0.25 * k; w.door[12] = 1.6 * (0.1 + 0.9 * k) }
}
/** as near as what's kept of a shadow may be */
const SAME = 0.004
const same = (w: World) => expect(w.worst, w.where).toBeLessThan(SAME)

/** the canvas looking at a dot in four places: how many dots of the last picture are more than so far from the same drawn as ever */
const off = (w: World, by: number) => { const a = w.card.screen as Cloth, b = w.card.truth(w.scene, w.camera) as Cloth; let n = 0; for (let i = 0; i < W * H; i++) if (Math.max(...[0, 1, 2].map((j) => Math.abs(a.rgb[3 * i + j] - b.rgb[3 * i + j]))) > by) n++; return n }
/** a second or so on, nothing done: what keeps still is kept */
const settled = (w: World) => { shop(w); w.frame(70) }
/** what's drawn every frame whatever's kept: somebody walking, the glass */
const ALWAYS = ['walker', 'glass']
/** drawn by three this frame, but for those */
const others = (l: string[]) => l.filter((n) => !ALWAYS.includes(n))

feature('鏡頭不動時，不動的房間只畫一次（第 1833 項）', () => {
  scenario('形狀改寫過的東西（菜單的木牌，從橫桿上放下來），照它放好以後的大小留', ({ given, when, then, and }) => {
    const hang = (w: World, long: number) => { const p = w.tag.geometry.attributes.position as THREE.BufferAttribute; for (const i of [2, 3]) p.setY(i, 0.7 - 1.4 * long); p.needsUpdate = true }
    const measured = (w: World) => { w.tag.geometry.computeBoundingBox(); w.tag.geometry.computeBoundingSphere() }
    given('一塊還捲在橫桿上的木牌，那時候量過大小', (w) => { shop(w); w.put('tag', new THREE.PlaneGeometry(1.2, 1.4), toon(0.9, 0.8, 0.5), -1, 1.6, -2.4); hang(w, 0.1); measured(w) })
    when('放下來，再放著', (w) => { w.frame(10, (i: number) => hang(w, 0.1 * (i + 1))); w.got = w.frame(70) })
    then('跟房間留在一起，整塊都在', (w) => { expect(others(w.got)).toEqual([]); same(w) })
    when('捲起來又放下來，這次自己留一張', (w) => { Object.assign(PACE, SOON); w.frame(10, (i: number) => hang(w, 1 - 0.09 * (i + 1))); measured(w); w.frame(10, (i: number) => hang(w, 0.1 * (i + 1))); w.got = w.rest(1) })
    then('也是整塊都在', (w) => { expect(KEPT.small).toBe(1); expect(others(w.got)).toEqual([]); same(w) })
    and('一直這樣', (w) => { expect(others(w.frame(60))).toEqual([]); same(w) })
  })

  scenario('兩樣東西貼在同一個平面上（紙平放在檯面上），哪個蓋住哪個照舊', ({ given, when, then, and }) => {
    const flat = (w: World, name: string, m: THREE.Material, x: number, z: number, wide = 0.7) => { w.put(name, new THREE.PlaneGeometry(wide, 0.6), m, x, 0, z).rotation.x = -Math.PI / 2 }
    given('一間店，留好了', (w) => { w.early = toon(0.9, 0.9, 0.8); shop(w); Object.assign(PACE, { look: 2000, glance: 200, wait: 800 }); w.frame(70) })
    when('後來才在地板上平貼兩張紙，一張輪到比地板先畫，一張後畫，放著', (w) => {
      flat(w, 'paper1', w.early, -0.6, 3.7); flat(w, 'paper2', toon(0.8, 0.9, 0.9), 3, 3.7)
      // (as each is just put down it's drawn over the room, whichever it is: till it's kept)
      w.rest(3); w.worst = 0; w.got = w.frame(30)
    })
    then('先畫的被地板蓋住，後畫的蓋住地板，都跟照舊畫的一樣（還沒再看過一次大家的先後，就留起來了）', (w) => { expect(KEPT.kept).toBe(10); expect(others(w.got)).toEqual([]); same(w) })
  })

  scenario('影子掃過地板的邊（人不在畫面上），邊緣也跟著暗', ({ given, when, then }) => {
    given('畫面有反鋸齒（一點看四個地方），晚上只有前面一盞燈，停了一秒多', (w) => {
      shop(w, 4); w.hearth.position.set(0, 2.4, 3.6); w.hearth.intensity = 1.2; w.walker.visible = false
      w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight).intensity = 0.05
      w.goesOn = () => { w.n++; w.walker.position.x = 2.6 * Math.sin(w.n / 40); w.walker.position.z = 4.4 }
      w.frame(75)
    })
    when('影子沿著邊上來來去去', (w) => { w.sum = 0; for (let i = 0; i < 16; i++) { w.step(12); expect(others(w.card.order)).toEqual([]); w.sum += off(w, 0.15) } })
    // (at a dot half on the floor's front, half past it: what's kept of the light is of the two together, 0.11 off at the most, all else dark. The light left
    // on there would be 0.27)
    then('邊緣沒有一點還亮著', (w) => { expect(w.sum).toBe(0) })
  })

  scenario('鏡頭停下來一會兒，之後每一格只畫會動的和看得透的', ({ given, when, then, and }) => {
    given('一間店', shop)
    when('剛停下來', (w) => { w.got = w.frame() })
    then('全部照畫', (w) => { expect(w.got).toEqual(expect.arrayContaining(['floor', 'stool1', 'stool2', 'lattice', 'pot', 'bowls', 'walker', 'glass', 'room'])) })
    when('過了一秒', (w) => { w.got = w.frame(70) })
    then('只畫走路的人和玻璃', (w) => { expect(w.got).toEqual(ALWAYS) })
    and('一直這樣，爐火閃、影子跟著人走，每一格都跟照舊畫的一樣', (w) => { const n = KEPT.passes; expect(others(w.frame(200))).toEqual([]); same(w); expect(KEPT.passes).toBe(n) })
    and('three 自己的清單裡也沒有它們，只有每隔幾秒重看一次的那一格才有；燈的影子一直看得到全部', (w) => {
      let whole = 0; PACE.look = 1000; w.frame(130, () => { if (others(w.card.listed).length) whole++ })
      expect(whole).toBeGreaterThan(0); expect(whole).toBeLessThan(4); for (const o of [w.floor, w.stool1, w.room]) expect(o.layers.mask).toBe(1); same(w)
    })
    when('連走路的人和玻璃都不在了', (w) => { w.walker.visible = w.glass.visible = false; w.got = w.frame(3) })
    then('什麼都不用畫，畫面還是在', (w) => { expect(w.got).toEqual([]); expect(KEPT.left).toBeGreaterThan(5); same(w) })
  })

  scenario('店裡的東西動了，當格就看得到', ({ given, when, then, and }) => {
    given('停了一秒多', (w) => { settled(w); Object.assign(PACE, { look: 1000, wait: 1500 }) })
    when('拉開一張凳子', (w) => { w.stool1.position.x -= 0.9; w.got = w.frame() })
    then('當格就在新的位置，原來的地方也補好了', (w) => { expect(w.got).toContain('stool1'); same(w) })
    and('當格就只把那一塊重新留好，其他的都不用畫', (w) => { expect(KEPT.left).toBe(7); expect(KEPT.holes).toBe(0); expect(others(w.frame())).toEqual(['stool1']) })
    when('放著一會兒', (w) => { w.got = w.rest(4) })
    then('又都不用畫了', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
    when('換顏色、發亮、收起來、多一張、從合併裡拿走一件', (w) => {
      w.stool2.material.color.setRGB(0.1, 0.1, 0.9); w.frame(3); w.pot.material.emissive.setRGB(0.3, 0.2, 0); w.frame(3); w.bowls.visible = false; w.frame(3)
      w.put('stool3', new THREE.BoxGeometry(0.6, 0.6, 0.6), toon(0.5, 0.5, 0.1), -2, 0.31, 1.5); w.frame(3); takeOut(w.pieces[1], 'test'); w.pieces[1].position.y += 1.4; w.frame(3)
    })
    then('每一格都跟照舊畫的一樣', same)
    when('過幾秒，那一件放回合併裡，再放著一會兒', (w) => { w.rest(3); w.pieces[1].position.y -= 1.4; w.pieces[1].updateMatrixWorld(); putBack(w.pieces[1]); w.rest(12) })
    then('還是一樣，也又都不用畫了', (w) => { same(w); expect(w.frame()).toEqual(ALWAYS) })
    when('換上另一份貼圖座標、另一份每個碗的顏色（版本都一樣）', (w) => {
      const { stool1, bowls } = w, { uv } = stool1.geometry.attributes
      bowls.visible = true; w.rest(6)
      stool1.geometry.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(uv.array), 2)); w.a = others(w.frame()); w.rest(6)
      bowls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(15).fill(0.5), 3); w.b = others(w.frame())
    })
    then('當格都看得出換了，重新畫過', (w) => { expect(w.a).toContain('stool1'); expect(w.b).toContain('bowls'); same(w) })
  })

  scenario('有人從櫃台、柱子後面走過，邊緣也跟照舊畫的一樣', ({ given, when, then, and }) => {
    given('一間店，畫面有反鋸齒（一點看四個地方）', (w) => { shop(w, 4); w.put('wall', new THREE.BoxGeometry(12, 4, 0.2), toon(0.9, 0.85, 0.7), 0, 2, -3.4); w.put('post', new THREE.CylinderGeometry(0.12, 0.12, 3, 10), toon(0.05, 0.05, 0.08), 0.5, 1.5, 2.9) })
    when('過了一秒多，那個人一直走', (w) => { w.frame(75); w.most = w.sum = 0; for (let i = 0; i < 16; i++) { w.step(12); expect(others(w.card.order)).toEqual([]); w.sum += off(w, 0.02); w.most += off(w, 0.06) } })
    then('沒有一點看得出不一樣', (w) => { expect(w.most).toBe(0); expect(w.sum / 16).toBeLessThan(5) })
    when('東西動了、天色變了', (w) => { w.stool1.position.x += 0.3; w.frame(3); w.a = off(w, 0.06); w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight).intensity = 0.7; w.frame(2); w.b = off(w, 0.06); w.frame(20); w.c = off(w, 0.06) })
    then('還是一樣', (w) => { expect([w.a, w.b, w.c]).toEqual([0, 0, 0]) })
  })

  scenario('有人從竹籬後面走過，籬笆的縫隙看過去也一樣', ({ given, when, then, and }) => {
    given('一間店，前面有一道斜斜的竹籬，照圖片鏤空，畫面有反鋸齒', (w) => {
      shop(w, 4)
      w.fence = w.put('fence', new THREE.PlaneGeometry(6, 2.2), slats((at) => Math.sin(at.x * 7.3 + at.y * 1.7) > 0.2), 0, 1.1, 2.7); w.fence.rotation.y = 0.35
    })
    when('過了一秒多，那個人在後面一直走', (w) => { w.frame(75); w.most = 0; w.seen = 0; for (let i = 0; i < 16; i++) { w.step(12); expect(others(w.card.order)).toEqual([]); w.most += off(w, 0.06); w.seen += KEPT.left } })
    then('縫隙裡看得到人，籬笆擋得住人，沒有一點不一樣', (w) => { expect(w.most).toBe(0); expect(w.seen).toBeGreaterThan(120) })
    and('沒先備好那種著色程式的（後來才進來的一種鏤空），就照舊畫，不現編', (w) => {
      forgetKept()
      const late = w.put('late', new THREE.PlaneGeometry(1, 1), slats(() => false), -3, 1, 3); expect(keepable(late, late.geometry, late.material)).toBe(false)
    })
  })

  /** the small things kept by themselves, a stool or a pot being small here; soon after they've come to rest */
  const SOON = { small: 0.12, glance: 200, soon: 100 }
  scenario('小東西放下來，自己留一張：旁邊的不用跟著重畫，再拿走也不用', ({ given, when, then, and }) => {
    given('停了一秒多', (w) => { settled(w); Object.assign(PACE, SOON) })
    when('第一次搬動一張凳子，放著半秒', (w) => { w.stool1.position.x -= 0.9; w.got = w.frame(30) })
    then('又都不用畫了，每一格都對', (w) => { expect(w.got).toEqual(ALWAYS); expect(KEPT.small).toBe(1); same(w) })
    when('之後搬來搬去，換顏色，收起來又拿出來', (w) => {
      w.passes = KEPT.passes; w.live = 0; w.open = 0
      const steps = [() => { w.stool1.position.x += 0.5 }, () => { w.stool1.material.color.setRGB(0.1, 0.5, 0.6) }, () => { w.stool1.visible = false }, () => { w.stool1.visible = true }, () => { w.stool1.position.z -= 1.5 }]
      for (const f of steps) { f(); w.frame(40, () => { w.live += others(w.card.order).length; w.open += KEPT.open }) }
    })
    then('旁邊的一次也沒有重畫，每一格都對', (w) => { expect(KEPT.passes).toBe(w.passes); expect(w.open).toBe(0); expect(w.live).toBeLessThan(5 * 22); expect(w.frame()).toEqual(ALWAYS); same(w) })
    when('沒看到的地方放一個、眼前放一個', (w) => { w.put('far', new THREE.BoxGeometry(0.5, 0.5, 0.5), toon(0.3, 0.3, 0.3), 90, 0.3, 0); w.put('cup', new THREE.BoxGeometry(0.3, 0.3, 0.3), toon(0.8, 0.8, 0.7), 0.6, 0.16, 2.9); w.got = w.frame(40) })
    then('也都不用畫', (w) => { expect(w.got).toEqual(ALWAYS); expect(KEPT.passes).toBe(w.passes); same(w) })
    when('鏡頭轉一下再停', (w) => { w.camera.position.x += 0.2; w.got = w.frame(90) })
    then('全部重新留起來', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
  })

  scenario('小東西疊在一起，有人從中間走過，邊緣也跟照舊畫的一樣', ({ given, when, then, and }) => {
    given('畫面有反鋸齒，停了一秒多，前後放下一個碗、一雙筷子、一個杯子', (w) => {
      shop(w, 4); Object.assign(PACE, SOON); w.frame(75)
      w.put('bowl', new THREE.CylinderGeometry(0.35, 0.2, 0.3, 12), toon(0.9, 0.85, 0.7), 0.3, 0.16, 2.6); w.frame(25)
      w.put('sticks', new THREE.BoxGeometry(0.9, 0.05, 0.05), toon(0.05, 0.05, 0.08), 0.35, 0.34, 2.65).rotation.y = 0.4; w.frame(25)
      w.put('cup', new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10), toon(0.1, 0.3, 0.7), -0.3, 0.26, 0.2)
      w.frame(40)
    })
    when('那個人在杯子和碗之間走來走去', (w) => { w.goesOn = () => { w.n++; w.fire.intensity = 0.3 + 0.08 * Math.sin(w.n * 1.7); w.walker.position.x = 1.4 * Math.sin(w.n / 30); w.walker.position.z = 1.3 + 0.4 * Math.cos(w.n / 40) }; w.most = w.sum = 0; for (let i = 0; i < 16; i++) { w.step(12); expect(others(w.card.order)).toEqual([]); w.sum += off(w, 0.02); w.most += off(w, 0.06) } })
    then('沒有一點看得出不一樣', (w) => { expect(KEPT.small).toBe(3); expect(w.most).toBe(0); expect(w.sum / 16).toBeLessThan(5) })
    and('只有放下來的那幾樣自己畫過，沒有別的跟著重畫', (w) => { expect(KEPT.open).toBe(0) })
  })

  scenario('小東西留著的時候，門開了、火大了、影子走過', ({ given, when, then, and }) => {
    given('門邊和火邊各放下一個', (w) => {
      shop(w); doorway(w); WINDOW_SWINGS.set(1, { shut: [0.7, 0.16], open: [0.95, 1.6] }); Object.assign(PACE, SOON); w.frame(70)
      w.put('bag', new THREE.BoxGeometry(0.4, 0.5, 0.4), toon(0.5, 0.35, 0.2), -3.6, 0.26, 0.4); w.put('plate', new THREE.BoxGeometry(0.5, 0.1, 0.5), toon(0.8, 0.8, 0.8), -0.9, 0.06, 1.2)
      w.frame(40); w.passes = KEPT.passes
    })
    when('門開開關關，火一直閃', (w) => { w.live = 0; w.frame(200, (i) => { w.ajar((1 - Math.cos(i / 24)) / 2); w.live += others(w.card.order).length }) })
    then('每一格都對，一次也沒有重留', (w) => { same(w); expect(KEPT.small).toBe(2); expect(w.live).toBe(0); expect(KEPT.passes).toBe(w.passes) })
    when('照得到它的燈暗了', (w) => { w.fire.position.y += 0.2; w.back.intensity = 0.02; w.hearth.intensity = 0.1; w.frame(60) })
    then('跟著暗，不到一秒又都不用畫了', (w) => { same(w); expect(w.frame(20)).toEqual(ALWAYS) })
  })

  scenario('視窗的寬乘上縮放帶小數：畫的範圍比畫布多出一點', ({ given, when, then, and }) => {
    given('畫面有反鋸齒，停了一秒多，靠右、靠上各放下一個', (w) => {
      shop(w, 4, { past: 1 }); Object.assign(PACE, SOON); w.frame(75)
      w.put('jar', new THREE.CylinderGeometry(0.3, 0.3, 0.7, 12), toon(0.9, 0.85, 0.7), 4.4, 0.36, 2.2); w.put('box', new THREE.BoxGeometry(0.5, 0.5, 0.5), toon(0.1, 0.3, 0.7), 2.2, 2.9, -1.6)
      w.frame(40)
    })
    when('有人走來走去，影子跟著，火一直閃', (w) => { w.most = w.sum = 0; for (let i = 0; i < 16; i++) { w.step(12); expect(others(w.card.order)).toEqual([]); w.sum += off(w, 0.02); w.most += off(w, 0.06) } })
    then('沒有一點看得出不一樣', (w) => { expect(KEPT.small).toBe(2); expect(w.most).toBe(0); expect(w.sum / 16).toBeLessThan(5) })
    when('畫的範圍變得跟畫布一樣大（three 每畫過一次影子就會）', (w) => { w.card.view.splice(0, 2, W, H); w.got = w.frame(); w.a = off(w, 0.06) })
    then('當格就全部照舊畫，過一秒多又留起來，都沒有不一樣', (w) => { expect(others(w.got).length).toBeGreaterThan(6); expect(w.frame(90)).toEqual(ALWAYS); expect([w.a, off(w, 0.06)]).toEqual([0, 0]) })
  })

  scenario('從合併裡拿出來的一件，用完放回去，不用為它重畫旁邊的', ({ given, when, then, and }) => {
    given('停了一秒多，拿出來挪一下，再放著', (w) => { settled(w); Object.assign(PACE, SOON); w.p = w.pieces[2]; takeOut(w.p, 'test'); w.p.position.x += 0.6; w.frame(40) })
    then('它自己留一張', (w) => { expect(KEPT.small).toBe(1); expect(w.frame()).toEqual(ALWAYS); same(w) })
    when('合併把它收回去，過一會兒又拿出來，搬走，再收回去', (w) => {
      w.passes = KEPT.passes
      putBack(w.p, true); w.frame(30); w.a = [...w.card.order]; takeOut(w.p, 'test'); w.frame(4); w.p.position.z += 0.8; w.frame(40); putBack(w.p, true); w.frame(30)
    })
    then('每一格都對，一次也沒有重畫旁邊的', (w) => { same(w); expect(w.a).toEqual(ALWAYS); expect(w.frame()).toEqual(ALWAYS); expect(KEPT.passes).toBe(w.passes) })
    when('收回去以後，那裡因為別的事重畫過，它再被拿走', (w) => { w.put('box', new THREE.BoxGeometry(2, 1, 0.3), toon(0.4, 0.4, 0.2), w.p.position.x, 0.51, w.p.position.z - 1); PACE.small = 0; PACE.look = 300; PACE.wait = 400; w.frame(80); w.twice = KEPT.passes; takeOut(w.p, 'test'); w.p.position.y += 2; w.frame(5) })
    then('原來的地方也補好', (w) => { expect(w.twice).toBeGreaterThan(w.passes); expect(KEPT.passes).toBeGreaterThan(w.twice); same(w) })
  })

  scenario('小東西太多，放不下的就跟房間留在一起', ({ given, when, then }) => {
    given('停了一秒多，放下二十個', (w) => { settled(w); Object.assign(PACE, SOON, { look: 600, wait: 1000 }); for (let i = 0; i < 20; i++) { w.put(`cup${i}`, new THREE.BoxGeometry(0.4, 0.3 + i / 40, 0.3), toon(0.3 + i / 40, 0.6, 0.4), -3 + (i % 10) * 0.6, 0.16 + i / 80, 1.2 + Math.floor(i / 10) * 1.4); w.frame(20) } })
    when('過了三秒', (w) => { w.got = w.rest(3) })
    then('每一格都對，也都不用畫', (w) => { expect(w.got).toEqual(ALWAYS); expect(KEPT.small).toBeGreaterThan(3); expect(KEPT.small).toBeLessThan(20); same(w) })
    when('一個一個拿走', (w) => { for (let i = 0; i < 20; i++) { w.scene.remove(w[`cup${i}`]); w.frame(4) } })
    then('還是對', (w) => { same(w); expect(w.frame(60)).toEqual(ALWAYS) })
  })

  scenario('一盞燈整晚開開關關（冰箱的燈），它的光另外留著', ({ given, when, then, and }) => {
    given('停了十幾秒，燈是關的', (w) => { shop(w); w.back.intensity = 0; w.frame(70); w.rest(15) })
    when('第一次慢慢亮起來、又暗下去', (w) => { w.frame(60, (i) => { w.back.intensity = 0.2 * Math.min(1, Math.min(i, 59 - i) / 12) }); w.frame(60) })
    then('每一格都對，之後又只畫會動的', (w) => { same(w); expect(w.frame()).toEqual(ALWAYS) })
    when('再開再關', (w) => { w.passes = KEPT.passes; w.live = 0; w.frame(200, (i) => { w.back.intensity = 0.1 * (1 - Math.cos(i / 15)); w.live += others(w.card.order).length }) })
    then('每一格都對，一樣都不用重畫', (w) => { same(w); expect(w.live).toBe(0); expect(KEPT.passes).toBe(w.passes) })
    when('燈亮到一半，有人把那裡的東西搬開，再關燈', (w) => { w.back.intensity = 0.1; w.pot.position.x -= 0.7; w.frame(20); w.frame(40, (i) => { w.back.intensity = 0.1 * (1 - i / 39) }) })
    then('補的那一塊，光也對', same)
    when('它比看過的都亮', (w) => { w.back.intensity = 0.3; w.frame(3) })
    then('也對', (w) => { expect(w.rest(8)).toEqual(ALWAYS); same(w) })
  })

  scenario('鏡頭一動，當格就全部照舊畫', ({ given, when, then, and }) => {
    given('停了一秒多', settled)
    when('鏡頭轉開', (w) => { w.camera.position.x += 0.3; w.got = w.frame() })
    then('全部照畫，跟平常一樣', (w) => { expect(others(w.got).length).toBeGreaterThan(6); same(w) })
    and('一直轉的時候，一樣都不留', (w) => { w.frame(60, () => { w.camera.position.x -= 0.01; expect(KEPT.kept).toBe(0) }); same(w) })
    when('停下來一秒多', (w) => { w.got = w.frame(70) })
    then('又只畫會動的', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
  })

  scenario('燈開了、關了、天色變了', ({ given, when, then, and }) => {
    given('停了一秒多', settled)
    when('後面那盞燈關掉', (w) => { w.back.intensity = 0.02; w.frame() })
    then('只有它照得到的那一塊要重新留', (w) => { expect(KEPT.open).toBeGreaterThan(0.05); expect(KEPT.open).toBeLessThan(0.6); same(w) })
    and('不到半秒又都不用畫了', (w) => { expect(w.frame(30)).toEqual(ALWAYS); same(w) })
    when('整間的光變了', (w) => { w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight).intensity = 0.5; w.got = w.frame() })
    then('當格就全部照舊畫', (w) => { expect(others(w.got).length).toBeGreaterThan(6); same(w) })
    and('過一秒多又留起來', (w) => { expect(w.frame(90)).toEqual(ALWAYS); same(w) })
  })

  scenario('下雨了，天色慢慢暗下來', ({ given, when, then, and }) => {
    /** (a step of the screen's 255 colours, on the brightest) */
    const step = (w: World) => expect(w.worst, w.where).toBeLessThan(0.009)
    given('白天，影子是太陽照的，停了一秒多', (w) => {
      shop(w)
      w.day = w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight)
      w.sun = new THREE.DirectionalLight(new THREE.Color().setRGB(1, 0.9, 0.8), 0.6); w.sun.position.set(3, 6, 2); w.scene.add(w.sun)
      w.hearth.castShadow = false; w.card.casts(w.sun, w.round)
      w.frame(70)
    })
    when('天色在十秒裡暗下來，太陽剩一半', (w) => { const { stops } = KEPT; w.frame(200, () => { now += 2 * FRAME; w.day.intensity -= 0.0015; w.sun.intensity -= 0.0015 }); w.stops = KEPT.stops - stops })
    then('每一格都差不到一階顏色', step)
    and('定下來之後，又只畫會動的，沒有整個重來', (w) => { expect(w.frame(40)).toEqual(ALWAYS); expect(w.stops).toBe(0); step(w) })
    when('一直忽明忽暗（閃電），每一格都不同，這時還有人搬凳子', (w) => { w.worst = 0; w.frame(130, (i) => { w.day.intensity = 0.7 + 0.3 * Math.abs(Math.sin(i / 3)); w.sun.intensity = 0.3 + 0.4 * Math.abs(Math.sin(i / 7)); if (i % 40 === 9) w.stool1.position.x += 0.3 }) })
    then('每一格都對', step)
    when('雨停了，過一會兒', (w) => { w.day.intensity = 1; w.sun.intensity = 0.6; w.worst = 0; w.got = w.rest(12) })
    then('又只畫會動的', (w) => { expect(w.got).toEqual(ALWAYS); step(w) })
  })

  scenario('常常在動的東西，就不留它', ({ given, when, then, and }) => {
    given('停了一秒多', settled)
    when('一張凳子每秒多挪一下，挪了二十幾秒', (w) => {
      w.stool1.position.x += 0.2; w.frame(); w.passes = KEPT.passes; w.frame(); w.missed = 0
      for (let i = 0; i < 20; i++) { w.stool1.position.x += i % 2 ? 0.2 : -0.2; w.frame(11, () => { now += 90; if (others(w.card.order).some((n) => n !== 'stool1')) w.missed++ }) }
    })
    then('每一格都對', same)
    and('除了第一次，沒有再為它重畫別的東西', (w) => { expect(KEPT.passes).toBe(w.passes); expect(w.missed).toBe(0) })
    when('它不動了，過三秒', (w) => { w.got = w.rest(3) })
    then('還不急著留', (w) => { expect(others(w.got)).toEqual(['stool1']) })
    when('再放著十秒', (w) => { w.got = w.rest(10) })
    then('又留起來了', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
    when('有人把它放回一模一樣的地方，只差在計算的尾數', (w) => { w.passes = KEPT.passes; w.stool1.position.x += 1e-12; w.got = w.frame(3) })
    then('不算動', (w) => { expect(w.got).toEqual(ALWAYS); expect(KEPT.passes).toBe(w.passes) })
  })

  scenario('幾個地方同時在變，各補各的', ({ given, when, then, and }) => {
    given('停了一秒多，照得到前面角落的一盞小燈', (w) => {
      shop(w)
      w.small = new THREE.PointLight(new THREE.Color().setRGB(1, 1, 0.8), 0.1, 1.2); w.small.position.set(-4, 0.8, 3.4); w.scene.add(w.small)
      w.frame(70)
    })
    when('那盞燈慢慢亮起來，同時有人在另一頭搬凳子', (w) => { w.most = 0; w.left = 9; w.frame(60, (i) => { w.small.intensity += 0.004; if (i % 20 === 5) w.stool2.position.x += 0.2; w.most = Math.max(w.most, KEPT.open); if (i) w.left = Math.min(w.left, KEPT.left) }) })
    then('每一格都對', same)
    and('只有燈那一塊照舊畫，別的都不用畫', (w) => { expect(w.most).toBeLessThan(0.2); expect(w.left).toBeGreaterThan(2) })
    when('後面那盞大的一點一點暗到熄滅，再一點一點亮回來', (w) => { w.frame(200, (i) => { w.back.intensity = 0.2 * Math.abs(1 - i / 100) }) })
    then('照得到的最外圈也對', same)
  })

  scenario('一大塊正在重新留，裡面的小東西一直在變，也不會一直從頭來', ({ given, when, then, and }) => {
    given('一台一格多畫不了幾樣的電腦，後面那盞燈照得到的地方擺了八個小東西，停了一會兒', (w) => {
      shop(w); PACE.atOnce = 3
      w.small = Array.from({ length: 8 }, (_, i) => w.put(`small${i}`, new THREE.BoxGeometry(0.2, 0.2, 0.2), toon(0.6, 0.3, 0.2), 2.2 + 0.35 * i, 0.11, -0.6))
      w.frame(140)
    })
    then('都留著', (w) => { expect(w.frame()).toEqual(ALWAYS) })
    when('那盞燈暗下來，接著小東西一個一個換顏色', (w) => { w.back.intensity = 0.05; w.frame(12); w.open = KEPT.open; w.least = 1; w.frame(56, (i) => { if (i % 7 === 0) w.small[i / 7].material.color.setRGB(0.2, 0.3, 0.7); if (KEPT.left) w.least = Math.min(w.least, KEPT.open) }) })
    then('還在換的時候，那一大塊就已經留好了，每一格都對', (w) => { expect(w.open).toBeGreaterThan(0.1); expect(w.least).toBeLessThan(w.open / 3); same(w) })
  })

  scenario('剛載入，一大批東西先後才擺好', ({ given, when, then }) => {
    given('停了十幾秒，又來了六片大板子，每一片都佔畫面的一大塊', (w) => { settled(w); w.rest(16); for (let i = 0; i < 6; i++) w.put(`board${i}`, new THREE.BoxGeometry(8, 3, 0.1), toon(0.3 + i / 10, 0.4, 0.5), i / 5, 1.5, -3 - i / 4) })
    when('放著九秒', (w) => { w.got = w.rest(9) })
    then('一次全部留起來，不用一片等一片', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
  })

  scenario('顏色純得螢幕顯示不出來的東西（大紅的標籤），爐火閃的時候不會變色', ({ given, when, then }) => {
    given('爐火旁邊一塊大紅、一塊大綠、一塊全黑的牌子，停了一秒多', (w) => {
      shop(w)
      for (const [i, c] of [[0.9, 0.02, 0.02], [0, 0.4, 0], [0, 0, 0]].entries()) w.put(`sign${i}`, new THREE.BoxGeometry(0.4, 0.5, 0.1), toon(c[0], c[1], c[2]), -1.6 + 0.6 * i, 0.3, 1.1)
      w.goesOn = () => { w.n++; w.fire.intensity = 0.3 + 0.08 * Math.sin(w.n * 1.7); w.walker.position.x = 1.2 * Math.sin(w.n / 30) }
      w.frame(70)
    })
    when('火一直閃，人從旁邊走過', (w) => { w.got = w.frame(200) })
    then('每一格都跟照舊畫的一樣', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
  })

  scenario('看不出來的差別不算變', ({ given, when, then, and }) => {
    given('停了一秒多', settled)
    when('一張凳子的顏色差了千分之五', (w) => { w.passes = KEPT.passes; w.stool2.material.color.g *= 1.005; w.got = w.frame(20) })
    then('不用重畫', (w) => { expect(w.got).toEqual(ALWAYS); expect(KEPT.passes).toBe(w.passes); same(w) })
    when('一點一點一直變下去', (w) => { w.frame(300, () => { w.stool2.material.color.g *= 1.001 }) })
    then('差得多了就重畫：每一格都差不到兩階顏色', (w) => { expect(KEPT.passes).toBeGreaterThan(w.passes); expect(w.worst, w.where).toBeLessThan(0.008) })
  })

  scenario('大門整晚開開關關，外面的光照進來多少跟著變，留著的房間不用重畫', ({ given, when, then, and }) => {
    given('一道說好了怎麼開的門，停了一秒多', (w) => { shop(w); doorway(w); WINDOW_SWINGS.set(1, { shut: [0.7, 0.16], open: [0.95, 1.6] }); w.frame(70) })
    when('門開了又關、關了又開', (w) => { w.passes = KEPT.passes; w.live = 0; w.frame(300, (i) => { w.ajar((1 - Math.cos(i / 24)) / 2); if (others(w.card.order).length) w.live++ }) })
    then('每一格都對，只畫會動的，一次也沒有重留', (w) => { same(w); expect(w.live).toBe(0); expect(KEPT.passes).toBe(w.passes) })
    when('門開到一半，有人把門邊的凳子拉開，再關上門', (w) => { w.ajar(0.5); w.stool1.position.x -= 0.9; w.frame(20); w.frame(40, (i) => w.ajar(0.5 - i / 80)) })
    then('補的那一塊，光也對', same)
    when('門開著的時候鏡頭轉了一下，重新留好以後才關門', (w) => { w.ajar(1); w.camera.position.x += 0.2; w.rest(9); w.passes = KEPT.passes; w.frame(40, (i) => w.ajar(1 - i / 39)) })
    then('光收得回去', (w) => { same(w); expect(KEPT.passes).toBe(w.passes); expect(w.frame()).toEqual(ALWAYS) })
    when('天色變了，門又在動', (w) => { w.worst = 0; w.sun.intensity = 0.5; w.frame(120, (i) => w.ajar((1 - Math.cos(i / 9)) / 2)) })
    then('還是對', (w) => { same(w); expect(others(w.frame())).toEqual([]) })
  })

  scenario('窗開了又關，外面的光照進來', ({ given, when, then, and }) => {
    given('一扇沒說過怎麼開的窗，停了一秒多', (w) => { shop(w); doorway(w); w.frame(70) })
    when('慢慢開到底', (w) => { w.most = 0; w.frame(40, (i) => { w.ajar(Math.min(1, i / 30)); w.most = Math.max(w.most, KEPT.open) }) })
    then('每一格都對，只有窗邊那一塊照舊畫', (w) => { same(w); expect(w.most).toBeGreaterThan(0.05); expect(w.most).toBeLessThan(0.6) })
    and('開好了就又都不用畫', (w) => { expect(w.frame(20)).toEqual(ALWAYS); same(w) })
    when('被風吹得微微晃，差別看不出來', (w) => { w.passes = KEPT.passes; w.got = w.frame(60, (i) => w.ajar(1 - 0.001 * (i % 2))) })
    then('不用重畫', (w) => { expect(KEPT.passes).toBe(w.passes); expect(w.got).toEqual(ALWAYS); same(w) })
  })

  scenario('正在留的那幾格，天色剛好變了', ({ given, when, then, and }) => {
    given('一間店，有人在凳子旁邊走來走去', (w) => {
      settled(w)
      w.day = w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight)
      w.goesOn = () => { w.n++; w.fire.intensity = 0.3 + 0.1 * Math.sin(w.n * 1.7); w.walker.position.x = 1.6 * Math.sin(w.n / 9); w.walker.position.z = 1.4 + 0.4 * Math.cos(w.n / 5) }
    })
    /** `first` done; then, `k` frames after it's begun to be kept anew, the light all over otherwise */
    const during = (w: World, first: (k: number) => void) => { for (const k of [0, 1, 2, 3, 4, 5]) { first(k); const n = KEPT.passes; for (let i = 0; i < 90 && KEPT.passes === n; i++) w.frame(); w.frame(k); w.day.intensity = k % 2 ? 1.2 : 0.6; w.frame(28) } }
    when('凳子剛拉開，那一塊正在重留', (w) => during(w, () => { w.day.intensity = 0.9; w.frame(24); w.stool1.position.x += 0.3 }))
    then('每一格都對', same)
    when('鏡頭剛停下來，整間正在留', (w) => during(w, () => { w.day.intensity = 0.9; w.camera.position.x += 0.1 }))
    then('每一格都對', same)
    when('天色和東西一起動', (w) => during(w, (k) => { w.day.intensity = 0.8; w.frame(2); w.stool2.position.x -= 0.3; w.pot.visible = k % 2 === 0 }))
    then('每一格都對', same)
    and('最後地板和牆又不用畫了', (w) => { expect(w.frame(60)).not.toContain('floor'); same(w) })
  })

  scenario('哪些東西不留著，每一格都畫', ({ given, then, and }) => {
    given('各式各樣的東西', (w) => {
      shop(w)
      w.can = (m: THREE.Material, also: (o: THREE.Mesh) => void = () => {}) => { const o = new THREE.Mesh(new THREE.BoxGeometry(), m); also(o); w.scene.add(o); return keepable(o, o.geometry, m as never) }
    })
    then('一般實心的可以', (w) => { expect(w.can(toon(1, 0, 0))).toBe(true) })
    and('鏤空的、自己寫的著色程式也可以', (w) => {
      const m = toon(1, 0, 0); m.onBeforeCompile = () => {}
      expect(w.can(slats(() => false))).toBe(true); expect(w.can(m)).toBe(true); expect(w.can(new THREE.ShaderMaterial())).toBe(true)
    })
    and('照圖片鏤空、又用自己寫的著色程式的不行（不知道它怎麼鏤空）', (w) => { const m = slats(() => false); m.onBeforeCompile = () => {}; expect(w.can(m)).toBe(false) })
    and('發亮的金屬照的那張周圍的圖，是一開始畫好的，可以', (w) => { expect(w.can(new THREE.MeshStandardMaterial({ envMap: new THREE.WebGLRenderTarget(4, 4).texture }))).toBe(true) })
    and('看得透的、不理前後的、不寫前後的、排了先後的不行', (w) => {
      expect(w.can(toon(1, 0, 0, { transparent: true }))).toBe(false); expect(w.can(toon(1, 0, 0, { depthTest: false }))).toBe(false); expect(w.can(toon(1, 0, 0, { depthWrite: false }))).toBe(false)
      expect(w.can(toon(1, 0, 0), (o) => { o.renderOrder = 1 })).toBe(false)
    })
    and('畫的時候自己還要做事的（鏡子）不行；墨線可以，它只是照自己的大小算粗細', (w) => {
      const own = (o: THREE.Mesh) => { o.onBeforeRender = () => {} }
      expect(w.can(toon(1, 0, 0), own)).toBe(false); expect(w.can(new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uWidth: { value: 0.01 } } }), own)).toBe(true)
    })
    and('用鏡子的畫面或影片當圖的不行', (w) => { expect(w.can(toon(1, 0, 0, { map: new THREE.WebGLRenderTarget(4, 4).texture }))).toBe(false) })
  })

  scenario('自己寫的著色程式，數字在變的照畫，不變的留著', ({ given, when, then, and }) => {
    given('一塊布簾，飄不飄由著色程式裡的一個數字決定，停了一秒多', (w) => {
      shop(w)
      w.cloth = w.put('cloth', new THREE.BoxGeometry(1, 1.2, 0.1), toon(0.2, 0.2, 0.5), -0.4, 1.9, -2.6); w.cloth.material.userData.own = { uStrong: { value: 1 } }
      w.frame(70)
    })
    then('不飄的時候不用畫', (w) => { expect(w.frame()).toEqual(ALWAYS); same(w) })
    when('一直飄', (w) => { w.got = w.frame(150, (i) => { now += FRAME; w.cloth.material.userData.own.uStrong.value = 1 + 0.3 * Math.sin(i / 5) }) })
    then('每一格都畫它，別的不用畫', (w) => { expect(others(w.got)).toEqual(['cloth']); same(w) })
    when('不飄了，過一會兒', (w) => { w.got = w.rest(12) })
    then('又留起來', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
  })

  scenario('這台電腦做不到，就一直照舊畫，不影響遊戲', ({ given, when, then, and }) => {
    given('著色程式編不出來的電腦', (w) => { vi.spyOn(console, 'error').mockImplementation(() => {}); shop(w, 1, { links: false }) })
    when('停兩秒', (w) => { w.got = w.frame(130) })
    then('照舊畫', (w) => { expect(others(w.got).length).toBeGreaterThan(6); expect(KEPT.kept).toBe(0); same(w) })
    given('不讓人把畫面複製下來的電腦', (w) => shop(w, 1, { copies: false }))
    when('停兩秒', (w) => { w.got = w.frame(130) })
    then('照舊畫', (w) => { expect(others(w.got).length).toBeGreaterThan(6); expect(KEPT.kept).toBe(0); same(w); vi.mocked(console.error).mockRestore() })
    given('有反鋸齒、又不能一點裡的四個地方分開畫的電腦', (w) => shop(w, 4, { samples: false }))
    when('停兩秒', (w) => { w.got = w.frame(130) })
    then('照舊畫', (w) => { expect(others(w.got).length).toBeGreaterThan(6); expect(KEPT.kept).toBe(0); same(w) })
    and('顯示卡的記憶體被收走又還回來的，還回來之後再留', (w) => {
      settled(w)
      const on: Record<string, () => void> = w.card.on
      on.webglcontextlost(); expect(others(w.frame(80)).length).toBeGreaterThan(6)
      on.webglcontextrestored(); expect(w.frame(90)).toEqual(ALWAYS); same(w)
    })
  })

  scenario('留不下，或不能留了，用過的顯示記憶體就還回去', ({ given, when, then, and }) => {
    /** (what's left of it: the one little map with nothing lit in it) */
    const given_back = (w: World) => expect(w.card.alive.size).toBeLessThan(2)
    given('停了一秒多', (w) => { settled(w); expect(w.card.alive.size).toBeGreaterThan(20) })
    when('視窗放到很大（2,900 乘 2,200 點）', (w) => { Object.assign(w.card.gl, { drawingBufferWidth: 2900, drawingBufferHeight: 2200 }); w.card.r.domElement.width = 2900; w.got = w.frame(90) })
    then('照舊畫，記憶體還回去了', (w) => { expect(others(w.got).length).toBeGreaterThan(6); expect(KEPT.kept).toBe(0); given_back(w); same(w) })
    when('縮回來', (w) => { Object.assign(w.card.gl, { drawingBufferWidth: W, drawingBufferHeight: H }); w.card.r.domElement.width = W; w.got = w.frame(90) })
    then('又留起來', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
    when('換成認不得的色調曲線', (w) => { w.card.r.toneMapping = THREE.ReinhardToneMapping; w.got = w.frame(3) })
    then('照舊畫，也還回去了', (w) => { expect(others(w.got).length).toBeGreaterThan(6); given_back(w) })
    and('不讓人把畫面複製下來的電腦也是', (w) => { vi.spyOn(console, 'error').mockImplementation(() => {}); shop(w, 1, { copies: false }); w.frame(130); expect(KEPT.kept).toBe(0); given_back(w); same(w); vi.mocked(console.error).mockRestore() })
  })

  scenario('電腦忙不過來，留了又得整個重來，就先照舊畫一陣子', ({ given, when, then, but }) => {
    /** (all over the room, now and again: before what's kept has come to anything) */
    const restless = (w: World) => (i: number) => { if (i % 22 === 0) w.day.intensity = w.day.intensity > 1 ? 1 : 1.1 }
    given('一格多畫不了幾樣的電腦，停了一會兒', (w) => { shop(w); w.day = w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight); Object.assign(PACE, { atOnce: 2, owed: 120 }); w.frame(120); expect(KEPT.left).toBeGreaterThan(5) })
    when('天色每三分之一秒變一次，變了十幾秒', (w) => { w.frame(450, restless(w)); w.passes = KEPT.passes + KEPT.sets; w.kept = 0; w.frame(300, (i: number) => { restless(w)(i); w.kept += KEPT.kept }) })
    then('不再為它多畫，跟沒有這個做法一樣', (w) => { expect(KEPT.passes + KEPT.sets).toBe(w.passes); expect(w.kept).toBe(0); same(w) })
    when('天色不變了，再過半分鐘', (w) => { w.got = w.rest(35) })
    then('自己再試，又留起來', (w) => { expect(w.got).toEqual(ALWAYS); same(w) })
    when('天色又一直變', (w) => { w.frame(450, restless(w)); w.kept = KEPT.kept })
    but('這時鏡頭換個地方停下來，就馬上再試，不必等', (w) => { expect(w.kept).toBe(0); w.camera.position.x += 0.3; expect(w.frame(90)).toEqual(ALWAYS); same(w) })
  })

  scenario('畫得越慢的電腦，一格多重畫一點，才跟得上店裡的變化', ({ given, when, then }) => {
    /** (the room lit otherwise, and how much of it each frame then has drawn anew at the most, a frame taking so long) */
    const most = (w: World, ms: number) => { let n = 0; for (let i = 0; i < 80; i++) { if (i === 40) w.day.intensity += 0.2; const was = KEPT.passes; now += ms - FRAME; w.frame(); if (i >= 40) n = Math.max(n, KEPT.passes - was) } return n }
    given('停了一秒多', (w) => { shop(w); w.day = w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight); w.frame(70); PACE.atOnce = 16 })
    when('天色變了，全部要重新留：一格 16 毫秒的電腦，和一格 80 毫秒的電腦', (w) => { w.a = most(w, 16); w.b = most(w, 80) })
    then('慢的那台一格重畫兩倍', (w) => { expect(w.b).toBe(2 * w.a); same(w) })
  })

  for (const [who, pace] of [['', { look: 250, wait: 500 }], ['（一格多畫不了幾樣的電腦）', { atOnce: 3, look: 600, wait: 1500 }], ['（小東西各自留一張）', { look: 600, wait: 1500, ...SOON }]] as const) scenario(`亂試：開關、搬動、拿走、換色、點燈，每一格都跟照舊畫的一樣${who}`, ({ given, when, then }) => {
    given('一間店', (w) => { shop(w); Object.assign(PACE, pace) })
    when('做九百格的事', (w) => {
      let s = Number(process.env.SEED ?? 7)
      const chance = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }, some = <T>(l: T[]) => l[Math.floor(chance() * l.length)]
      // (a paint's colour: one purer than a screen shows is cut short by the tone curve, and what's told of the light on it with it)
      const paint = (): [number, number, number] => [0.15 + 0.7 * chance(), 0.15 + 0.7 * chance(), 0.15 + 0.7 * chance()]
      const acts: Record<string, () => void> = {
        move: () => { const o = some([w.stool1, w.stool2, w.pot, w.lattice]); o.position.x += chance() - 0.5; o.position.z += (chance() - 0.5) / 2 },
        hide: () => { const o = some([w.stool1, w.stool2, w.pot, w.lattice, w.bowls]); o.visible = !o.visible },
        paint: () => { some([w.stool1, w.stool2, w.pot, w.room]).material.color.setRGB(...paint()) },
        glow: () => { some([w.stool1, w.stool2, w.pot]).material.emissive.setRGB(chance() / 3, chance() / 3, 0) },
        take: () => { const m = some<THREE.Mesh>(w.pieces); takeOut(m, 'test'); m.position.y += chance() / 2; m.position.x += chance() * 3 - 1.5 },
        back: () => { const m = some<THREE.Mesh>(w.pieces); m.position.x += chance() - 0.5; m.updateMatrixWorld(); putBack(m, true) },
        bowls: () => { w.bowls.count = Math.floor(chance() * 6) },
        lamp: () => { w.back.intensity = chance() / 3 },
        look: () => { w.camera.position.x = chance() - 0.5; w.camera.lookAt(0, 0.5, 0) },
        dusk: () => { w.card.background[2] = 0.04; w.hearth.shadow.intensity = 0.5 + chance() / 2 },
        cloud: () => { w.scene.children.find((o: THREE.Object3D) => (o as THREE.AmbientLight).isAmbientLight).intensity = 0.6 + chance() / 2 },
        // (each a hair higher than the last: no two of their tops in one plane)
        come: () => { const o = w.put(`new${w.n}`, new THREE.BoxGeometry(0.4, 0.5, 0.4), toon(...paint()), chance() * 6 - 3, 0.26 + w.n / 2e4, chance() * 3 + 1); (w.came ??= []).push(o); if (w.came.length > 4) w.scene.remove(w.came.shift()) },
      }
      const often = ['move', 'hide', 'paint', 'glow', 'take', 'back', 'bowls', 'lamp', 'come', 'move', 'take', 'back']
      w.kept = 0; w.laid = 0
      w.frame(900, () => {
        if (KEPT.kept) w.kept++
        if (KEPT.left) w.laid++
        const x = chance()
        w.said = ''
        if (x < 0.03) { w.said = some(often); acts[w.said]() } else if (x < 0.036) { w.said = some(['look', 'dusk', 'cloud']); acts[w.said]() }
      })
    })
    then('每一格都一樣', (w) => { same(w); expect(w.laid).toBeGreaterThan(500) })
  }, 60000)

  scenario('留小東西的那幾頁，位置怎麼分', ({ given, when, then, and }) => {
    /** those given out just now, none over another, none past the edge */
    const apart = (w: World) => {
      const l = w.out as { s: { x: number; y: number }; w: number; h: number }[]
      for (const a of l) { expect(a.s.x >= 0 && a.s.y >= 0 && a.s.x + a.w <= 200 && a.s.y + a.h <= 100).toBe(true); for (const b of l) if (a !== b) expect(a.s.x < b.s.x + b.w && b.s.x < a.s.x + a.w && a.s.y < b.s.y + b.h && b.s.y < a.s.y + a.h).toBe(false) }
    }
    given('一頁寬 200、高 100', (w) => { w.places = placesIn(200, 100); w.out = []; w.take = (a: number, h: number) => { const s = w.places.take(a, h); if (s) w.out.push({ s, w: a, h }); return s } })
    when('一個一個要，要到沒有為止', (w) => { w.n = 0; while (w.take(30, 20)) w.n++ })
    then('排得滿滿的，一個也沒有疊到', (w) => { expect(w.n).toBe(24); apart(w) })
    and('太寬、太高的，沒有位置給它', (w) => { expect(w.places.take(201, 5)).toBeNull(); expect(w.places.take(5, 600)).toBeNull() })
    when('還掉中間那一個', (w) => { w.places.give(w.out.splice(8, 1)[0].s) })
    then('下一個剛好放得進去，再下一個就沒有了', (w) => { expect(w.take(30, 24)).not.toBeNull(); expect(w.take(30, 24)).toBeNull(); apart(w) })
    when('全部還掉，再亂要亂還五百次', (w) => {
      for (const { s } of w.out.splice(0)) w.places.give(s)
      let x = 7
      const some = (n: number) => { x = (x * 16807) % 2147483647; return x % n }
      for (let i = 0; i < 500; i++) { if (some(3) && w.out.length) w.places.give(w.out.splice(some(w.out.length), 1)[0].s); else w.take(4 + some(60), 4 + some(40)); apart(w) }
    })
    then('從來沒有疊到；全部還掉以後，整頁又是空的', (w) => { for (const { s } of w.out.splice(0)) w.places.give(s); expect(w.take(200, 64)).not.toBeNull(); expect(w.take(200, 32)).not.toBeNull(); expect(w.take(1, 1)).toBeNull() })
  })

  scenario('一個盒子在畫面上佔哪些點', ({ given, then, and }) => {
    given('鏡頭往前看', (w) => { w.camera = new THREE.PerspectiveCamera(90, 2, 0.1, 100); w.camera.position.z = 10; w.camera.updateMatrixWorld(); w.vp = new THREE.Matrix4().multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse).elements; w.far = (much: number) => farOf(much, 0.001, 5, 2) })
    then('正中間的，在正中間，四邊多留兩點', (w) => { expect(dotsOf([-0.9, -0.9, 0, 0.9, 0.9, 0], 0, null, w.vp, 200, 100)).toEqual({ x0: 93, y0: 43, x1: 107, y1: 57 }) })
    and('一盞燈的光，照到看不出來的地方為止', (w) => { expect(w.far(1)).toBeLessThan(5); expect(w.far(1)).toBeGreaterThan(4); expect(w.far(0.01)).toBeLessThan(3.2); expect(w.far(0.0005 / 100)).toBe(0) })
    and('有一角在鏡頭後面的，只算鏡頭前面的那一截', (w) => {
      expect(dotsOf([-1, -1, 0, 1, 1, 12], 0, null, w.vp, 200, 100)).toEqual({ x0: 0, y0: 0, x1: 200, y1: 100 })
      expect(dotsOf([5, 0, 0, 6, 1, 12], 0, null, w.vp, 200, 100)).toEqual({ x0: 123, y0: 48, x1: 200, y1: 100 })
      expect(dotsOf([-1, -1, 11, 1, 1, 12], 0, null, w.vp, 200, 100)).toEqual({ x0: 0, y0: 0, x1: 0, y1: 0 })
    })
  })
})
