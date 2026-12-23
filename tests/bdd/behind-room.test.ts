import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { BEHIND, behindRoomTemplates, leaveOutHidden } from '@/scene/render/behindRoom'
import { ROOM_TURNS } from '@/scene/render/worldMerge'

let now = 0
type Query = { any: boolean; at: number }
/**
 * a renderer that draws nothing and notes what it's asked to, on a card that answers what `shows` says of a thing two frames after it's asked:
 * the picture's draws are in `drawn`, afresh each frame; what's asked about, and with what material, in `asked`; `trips`: the names of things that
 * can't be drawn the first time they're asked about; `muddled`: how many questions were begun with another still open
 */
function fake(shows: (o: THREE.Object3D) => boolean) {
  const w = { r: null as never as THREE.WebGLRenderer, drawn: [] as THREE.Object3D[], asked: [] as { name: string; as: THREE.Material }[], laid: [] as { name: string; as: THREE.Material; map: unknown }[], frames: 0, target: null as object | null, skip: new Set<string>(), unlisted: new Set<string>(), trips: new Set<string>(), muddled: 0 }
  let query: Query | null = null, after = false
  const ctx = {
    ANY_SAMPLES_PASSED: 1, QUERY_RESULT: 2, QUERY_RESULT_AVAILABLE: 3,
    createQuery: () => ({ any: false, at: 0 }), beginQuery: (_: number, q: Query) => { if (query) w.muddled++; query = q; q.any = false; q.at = w.frames }, endQuery: () => { query = null },
    getQueryParameter: (q: Query, what: number) => (what === 3 ? w.frames >= q.at + 2 : q.any),
  }
  const mask = { setMask() {}, setLocked() {} }, info = { render: { calls: 0, triangles: 0, frame: 0 } }
  w.r = {
    domElement: { width: 1920, height: 1080 }, info, state: { buffers: { color: mask, depth: mask } },
    getContext: () => ctx, getRenderTarget: () => w.target, clear() {},
    renderBufferDirect: (_c: THREE.Camera, _s: unknown, _g: unknown, m: THREE.Material, o: THREE.Object3D) => {
      if (w.skip.has(o.name)) return
      if (query && w.trips.delete(o.name)) throw new Error(o.name)
      info.render.calls++
      if (query) { w.asked.push({ name: o.name, as: m }); if (shows(o)) query.any = true } else if (!after) w.drawn.push(o); else w.laid.push({ name: o.name, as: m, map: (m as THREE.MeshBasicMaterial).map })
    },
    render: (s: THREE.Scene, camera: THREE.Camera) => {
      s.updateMatrixWorld(); camera.updateMatrixWorld()
      s.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && !w.unlisted.has(m.name)) w.r.renderBufferDirect(camera, s, m.geometry, m.material as THREE.Material, m, null as never) })
      after = true
      try { s.onAfterRender(w.r, s, camera, null as never, null as never, null as never) } finally { after = false }
    },
  } as unknown as THREE.WebGLRenderer
  leaveOutHidden(w.r)
  return w
}
const box = (name: string, x: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshToonMaterial()); m.name = name; m.position.set(x, 0, z); return m }

feature('鏡頭不動時，擋在店面後面、不會動的東西不畫（第 1833 項）', () => {
  /** a wall of the room's merge, a cup behind it on the left, a cup before it, a cup behind it on the right */
  const shop = (w: Record<string, any>) => {
    now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    ROOM_TURNS.taken.length = 0; ROOM_TURNS.many = false; ROOM_TURNS.filled = false
    w.scene = new THREE.Scene(); w.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100); w.camera.position.z = 10
    w.wall = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.2), new THREE.MeshToonMaterial()); w.wall.name = 'wall'; w.wall.userData.worldBatch = true
    w.left = box('left', -3, -3); w.near = box('near', 0, 4); w.right = box('right', 3, -3)
    w.scene.add(w.wall, w.left, w.near, w.right)
    w.behind = new Set(['left', 'right'])
    w.f = fake((o) => !w.behind.has(o.name) || w.wall.parent === null)
    w.frame = (n = 1) => { for (let i = 0; i < n; i++) { now += 16; w.f.frames++; w.f.drawn.length = 0; w.f.r.render(w.scene, w.camera) } return w.f.drawn.map((o: THREE.Object3D) => o.name) }
    w.names = () => w.f.asked.map((a: { name: string }) => a.name).sort()
  }
  const EVERY = ['wall', 'left', 'near', 'right']

  scenario('鏡頭停下來一會兒，後面看不到的就不畫了', ({ given, when, then, and }) => {
    given('一面牆，後面左右各一個杯子，前面一個', shop)
    when('剛停下來', (w) => { w.first = w.frame() })
    then('全部照畫', (w) => { expect(w.first).toEqual(EVERY) })
    when('停了一秒多', (w) => { w.later = w.frame(80) })
    then('只畫牆和前面的杯子', (w) => { expect(w.later).toEqual(['wall', 'near']) })
    and('每樣東西只問過一次', (w) => { expect(w.names()).toEqual([...EVERY].sort()) })
    when('再停十幾秒', (w) => { w.frame(900) })
    then('沒動的不再問', (w) => { expect(w.names()).toEqual([...EVERY].sort()) })
    when('鏡頭動了一點點', (w) => { w.camera.position.x += 0.01; w.moved = w.frame() })
    then('當格就全部畫回來', (w) => { expect(w.moved).toEqual(EVERY) })
  })

  scenario('牆是留著的、這一格沒有畫到它（keptRoom），就先請它下一格一起畫，再看後面有什麼', ({ given, when, then, and }) => {
    given('牆已經留起來了', (w) => { shop(w); BEHIND.short = true; w.f.unlisted.add('wall') })
    when('停了一秒多', (w) => { w.later = w.frame(40) })
    then('不急著問，只說要它一起畫', (w) => { expect(w.names()).toEqual([]); expect(BEHIND.wants).toBe(true); expect(w.later).toEqual(['left', 'near', 'right']) })
    when('下一格它在', (w) => { BEHIND.short = false; w.f.unlisted.clear(); w.frame(); w.wants = BEHIND.wants; w.later = w.frame(80) })
    then('就看得到後面有什麼不用畫', (w) => { expect(w.wants).toBe(false); expect(w.later).toEqual(['wall', 'near']) })
  })

  scenario('用形狀問，不照它當下的樣子問（還沒亮的光暈、還沒寫字的紙，亮起來要馬上看得到）', ({ given, when, then, and }) => {
    given('前面的杯子現在是全透明的', (w) => { shop(w); w.near.material.transparent = true; w.near.material.opacity = 0 })
    when('停了一秒多', (w) => { w.later = w.frame(80) })
    then('問的是實心的形狀，不寫顏色', (w) => { for (const a of w.f.asked) { expect(a.as.colorWrite).toBe(false); expect(a.as.transparent).toBe(false) } })
    and('前面的照樣在畫', (w) => { expect(w.later).toContain('near') })
    when('本來就不會畫的東西（還沒有一份的杯子架）', (w) => { shop(w); w.f.skip.add('left'); w.frame(80); w.f.skip.clear(); w.later = w.frame() })
    then('不把它當成被擋住：輪到它有東西時當格就畫', (w) => { expect(w.later).toContain('left') })
  })

  scenario('後面的東西自己動了、換了材質、換了樣子，當格就畫出來', ({ given, when, then, and }) => {
    given('停了一秒多', (w) => { shop(w); w.frame(80) })
    when('左邊的杯子被拿起來', (w) => { w.left.position.y += 0.001; w.got = w.frame() })
    then('當格就有它', (w) => { expect(w.got).toContain('left'); expect(w.got).not.toContain('right') })
    when('右邊的換了材質', (w) => { w.right.material = new THREE.MeshToonMaterial(); w.got = w.frame() })
    then('當格也有它', (w) => { expect(w.got).toContain('right') })
    and('過幾秒，都沒再動，又都不畫了', (w) => { expect(w.frame(600)).toEqual(['wall', 'near']) })
  })

  scenario('一直在動的東西從頭到尾都照畫', ({ given, then }) => {
    given('左邊的杯子一直被端著走', (w) => { shop(w); w.missed = 0; for (let i = 0; i < 400; i++) { w.left.position.y = Math.sin(i / 9) / 10; if (!w.frame().includes('left')) w.missed++ } })
    then('沒有一格少了它', (w) => { expect(w.missed).toBe(0) })
  })

  scenario('店面是載入後一陣子才合併好的：鏡頭沒動也會跟上', ({ given, when, then }) => {
    given('還沒有牆，停了一秒多', (w) => { shop(w); w.scene.remove(w.wall); w.got = w.frame(80) })
    then('全部照畫', (w) => { expect(w.got).toEqual(['left', 'near', 'right']) })
    when('牆合併好了，再過幾秒', (w) => { w.scene.add(w.wall); w.got = w.frame(600) })
    then('後面的不畫了', (w) => { expect(w.got).toEqual(['near', 'wall']) })
  })

  scenario('牆的一塊被拿開（門開了、椅子拉出來），後面的當格就畫出來', ({ given, when, then, and }) => {
    given('停了一秒多，左右兩個都不畫了', (w) => { shop(w); w.wall.geometry.scale(4, 1, 1); expect(w.frame(80)).toEqual(['wall', 'near']) })
    when('牆的合併裡有一塊拿出去', (w) => { ROOM_TURNS.taken.push(w.wall, -1); w.behind.delete('left'); w.got = w.frame() })
    then('那一塊擋著的都回來了', (w) => { expect(w.got).toEqual(EVERY) })
    when('過幾秒再看', (w) => { w.got = w.frame(600) })
    then('露出來的一直畫，還擋著的又不畫', (w) => { expect(w.got).toEqual(['wall', 'left', 'near']) })
    when('那一塊放回去，過二十幾秒', (w) => { ROOM_TURNS.filled = true; w.behind.add('left'); w.got = w.frame(2000) })
    then('又都不畫了', (w) => { expect(w.got).toEqual(['wall', 'near']) })
    when('整面牆收起來（鏡頭繞到牆後面）', (w) => { w.wall.visible = false; w.got = w.frame() })
    then('當格全部都畫', (w) => { expect(w.got).toEqual(['left', 'near', 'right']) })
    and('問到一半牆就不見了的，不照舊答案', (w) => { w.wall.visible = true; w.frame(52); w.wall.visible = false; w.seen = []; for (let i = 0; i < 40; i++) w.seen.push(w.frame().length); expect(Math.min(...w.seen)).toBe(3) })
  })

  scenario('店面的圖有挖空的地方（櫃門的窗、貼紙的邊），看得過去就不算擋住', ({ given, when, then, and }) => {
    given('牆用一張有洞的圖，另外兩面牆各有自己的圖', (w) => {
      shop(w)
      const wall = (name: string, x: number) => { const m = box(name, x, 0); m.userData.worldBatch = true; (m.material as THREE.MeshToonMaterial).map = new THREE.Texture(); w.scene.add(m); return m }
      w.wall.material.map = w.hole = new THREE.Texture(); w.a = wall('wall-a', -6); w.b = wall('wall-b', 6)
    })
    when('停了一秒多', (w) => { w.frame(80) })
    then('問之前先照每面牆自己的圖鋪出深淺，不寫顏色', (w) => {
      const first = w.f.laid.slice(0, 3)
      expect(first.map((l: { map: unknown }) => l.map)).toEqual([w.hole, w.a.material.map, w.b.material.map])
      for (const l of first) { expect(l.as.alphaTest).toBeGreaterThan(0); expect(l.as.colorWrite).toBe(false) }
    })
    and('相鄰兩面用的不是同一個材質（同一個的話，顯示卡會沿用上一張圖）', (w) => { expect(w.f.laid[0].as).not.toBe(w.f.laid[1].as); expect(w.f.laid[1].as).not.toBe(w.f.laid[2].as) })
    and('被問的東西一律當實心', (w) => { for (const a of w.f.asked) expect((a.as as THREE.MeshBasicMaterial).map).not.toBe(w.hole) })
    when('後面的不畫了以後，招牌重畫，多了一個洞，過二十幾秒', (w) => { expect(w.frame()).not.toContain('left'); w.behind.delete('left'); w.got = w.frame(1700) })
    then('洞後面的自己回來了，還擋著的照舊不畫', (w) => { expect(w.got).toContain('left'); expect(w.got).not.toContain('right') })
  })

  scenario('用另一張圖或點的顏色挖空的牆，不拿來擋', ({ given, then }) => {
    given('一面牆靠另一張圖挖空，一面靠自己的點挖空，一面實心', (w) => {
      shop(w)
      const wall = (name: string, x: number) => { const m = box(name, x, 0); m.userData.worldBatch = true; w.scene.add(m); return m }
      w.wall.material.alphaMap = new THREE.Texture()
      const thin = wall('thin', -6); (thin.material as THREE.Material).vertexColors = true; thin.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(24 * 4), 4))
      const solid = wall('solid', 6); (solid.material as THREE.Material).vertexColors = true; solid.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(24 * 3), 3))
      w.frame(80)
    })
    then('只有實心的那一面鋪進深淺', (w) => { expect(w.f.laid.map((l: { name: string }) => l.name)).toEqual(['solid']) })
  })

  scenario('問到一半有一樣畫不出來，其他的照樣問得成', ({ given, when, then, and }) => {
    given('輪到左邊的杯子時出錯', (w) => { shop(w); w.f.trips.add('left') })
    when('停了一陣子', (w) => { w.broke = 0; for (let i = 0; i < 700; i++) { try { w.frame() } catch { w.broke++ } } })
    then('只壞那一格，沒有問到一半沒收尾的', (w) => { expect(w.broke).toBe(1); expect(w.f.muddled).toBe(0) })
    and('後面的還是都不畫了', (w) => { expect(w.frame()).toEqual(['wall', 'near']) })
  })

  scenario('幾種數字排在同一條清單裡的形狀（模型常這樣存），點一改寫就知道', ({ given, when, then }) => {
    given('左邊的杯子是這樣存的，停了一秒多不畫了', (w) => {
      shop(w)
      const g = w.left.geometry as THREE.BufferGeometry
      w.points = new THREE.InterleavedBuffer(new Float32Array(g.attributes.position.array), 3)
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(w.points, 3, 0))
      expect(w.frame(80)).toEqual(['wall', 'near'])
    })
    when('它的點改寫了', (w) => { w.points.needsUpdate = true; w.got = w.frame() })
    then('當格就畫出來', (w) => { expect(w.got).toContain('left') })
  })

  scenario('鏡子、門口監視器、影子照樣全部畫', ({ given, when, then, and }) => {
    given('停了一秒多', (w) => { shop(w); w.frame(80) })
    when('用另一個鏡頭畫進另一張圖', (w) => { w.f.target = {}; w.f.drawn.length = 0; const c = new THREE.PerspectiveCamera(); w.f.r.render(w.scene, c); w.other = w.f.drawn.map((o: THREE.Object3D) => o.name); w.f.target = null })
    then('那張圖裡一樣不少', (w) => { expect(w.other).toEqual(EVERY) })
    when('畫影子（沒有場景）', (w) => { w.f.drawn.length = 0; w.f.r.renderBufferDirect(w.camera, null as never, w.left.geometry, new THREE.MeshDepthMaterial(), w.left, null as never) })
    then('有它', (w) => { expect(w.f.drawn).toHaveLength(1) })
    and('載入時先編好的：普通的、有很多份的、店面自己的（兩個輪流）、店面一起畫的那種', () => { const t = behindRoomTemplates(); expect(t.map((m) => (m as THREE.InstancedMesh).isInstancedMesh === true)).toEqual([false, true, false, false, false]); expect((t[1] as THREE.InstancedMesh).instanceColor).toBeTruthy(); expect(t[4].geometry.attributes.jgsPic).toBeTruthy() })
  })
})
