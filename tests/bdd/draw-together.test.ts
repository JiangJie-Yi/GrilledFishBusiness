import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { drawTogether, forgetTogether, space, togetherProgram, togetherTemplates } from '@/scene/render/drawTogether'
import { WHITE_MAP, normalizeMaterial } from '@/scene/render/materialNormalize'
import { inkModel } from '@/scene/render/inkHull'

let now = 0
/** one piece of a call as the program would draw it: its corners in the camera's space, and what its row says of its look */
type Drawn = { corners: THREE.Vector3[]; faces: THREE.Vector3; tint: number[]; glow: number[]; ink: number; pic: THREE.Texture | null; colour: number[] }
type Call = { pieces: Drawn[]; mat: THREE.Material; receive: boolean; flipped: boolean }

/** a renderer that draws nothing and notes what it's asked to, on a card whose lists and table can be read back: `order` has this frame's draws in
 * turn, a thing's name or 「一起」 for a call of several, which are in `calls` */
function fake() {
  const w = { r: null as never as THREE.WebGLRenderer, order: [] as string[], calls: [] as Call[], target: null as object | null, links: true, sized: [] as number[], info: { render: { calls: 0, triangles: 0, frame: 0 } } }
  const lists = new Map<object, ArrayBuffer>(), bound = new Map<number, object | null>()
  let table = new Float32Array(0), at: { mat: THREE.Material; object: THREE.Object3D } | null = null, points = new ArrayBuffer(0), corners = new ArrayBuffer(0), vao: object | null = null
  const V = new THREE.Vector4()
  const read = (row: number, i: number) => [0, 1, 2, 3].map((c) => table[(row * 12 + i) * 4 + c])
  /** the program done by hand for a run of corners */
  const piece = (first: number, n: number): Drawn => {
    const p = new Float32Array(points), order = new Uint32Array(corners), row = p[order[first] * 12 + 11]
    const [a, b, c] = [0, 1, 2].map((i) => new THREE.Vector4(...(read(row, i) as [number, number, number, number]))), normal = [6, 7, 8].map((i) => read(row, i))
    const pics = (at!.mat as THREE.Material & { pics?: THREE.Texture[] }).pics, L = [9, 10, 11].map((i) => read(row, i)), k = normal[0][3], o = order[first] * 12
    return {
      corners: Array.from({ length: n }, (_, i) => { const j = order[first + i] * 12; if (p[j + 11] !== row) throw new Error(`a corner of row ${row} says ${p[j + 11]}`); V.set(p[j], p[j + 1], p[j + 2], 1); return new THREE.Vector3(a.dot(V), b.dot(V), c.dot(V)) }),
      faces: new THREE.Vector3(...normal.map((r) => r[0] * p[o + 3] + r[1] * p[o + 4] + r[2] * p[o + 5]) as [number, number, number]),
      tint: L[0].slice(0, 3), glow: L[1].slice(0, 3), ink: L[0][3], pic: pics ? pics[k % 8] : null, colour: [...p.slice(o + 8, o + 11)],
    }
  }
  const gl: Record<string, unknown> = {
    VERTEX_ARRAY_BINDING: 1, ARRAY_BUFFER: 2, ELEMENT_ARRAY_BUFFER: 3, COPY_WRITE_BUFFER: 4, LINK_STATUS: 5, TEXTURE_2D: 6, UNSIGNED_INT: 7, FLOAT: 8, UNPACK_FLIP_Y_WEBGL: 9, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 10,
    getExtension: () => ({ multiDrawElementsWEBGL: (_m: number, counts: Int32Array, _c: number, _t: number, offsets: Int32Array, _o: number, n: number) => {
      w.order.push('一起')
      const o = at!.object as THREE.Mesh
      w.calls.push({ mat: at!.mat, receive: o.receiveShadow, flipped: o.matrixWorld.determinantAffine() < 0, pieces: Array.from({ length: n }, (_, i) => piece(offsets[i] / 4, counts[i])) })
    } }),
    getParameter: () => vao, bindVertexArray: (v: object | null) => { vao = v }, createVertexArray: () => ({}), enableVertexAttribArray() {}, vertexAttribPointer() {},
    createBuffer: () => ({}), createTexture: () => ({}), texStorage2D: () => { table = new Float32Array(12 * 1024 * 4) }, texParameteri() {},
    bindBuffer: (t: number, b: object | null) => { bound.set(t, b) },
    bufferData: (t: number, size: number) => { w.sized.push(w.order.length); const b = new ArrayBuffer(size); lists.set(bound.get(t)!, b); if (t === 2) points = b; else corners = b },
    bufferSubData: (t: number, to: number, from: Float32Array | Uint32Array, start = 0, n = from.length) => { new (from.constructor as Float32ArrayConstructor)(lists.get(bound.get(t)!)!, to, n).set(from.subarray(start, start + n) as Float32Array) },
    texSubImage2D: (_t: number, _l: number, _x: number, y: number, tw: number, h: number, _f: number, _ty: number, rows: Float32Array, off: number) => { table.set(rows.subarray(off, off + tw * h * 4), y * tw * 4) },
    getProgramParameter: () => w.links,
    drawArrays: () => { w.order.push('?') },
  }
  w.r = {
    info: w.info, state: { bindTexture() {}, pixelStorei() {} }, getContext: () => gl, getRenderTarget: () => w.target,
    properties: { get: (m: THREE.Material) => ({ currentProgram: { id: m.name === 'DrawTogetherInk' ? 2 : 1, program: {}, getAttributes: () => ({}) } }) },
    renderBufferDirect: (_c: THREE.Camera, _s: unknown, g: THREE.BufferGeometry, m: THREE.Material, o: THREE.Object3D) => {
      if (!m.name.startsWith('DrawTogether')) { w.order.push(o.name); return }
      const s = { uniforms: {} as Record<string, { value: THREE.Texture[] }>, vertexShader: '', fragmentShader: '' }
      if (!(m as THREE.ShaderMaterial).isShaderMaterial) { m.onBeforeCompile(s as never, null as never); (m as THREE.Material & { pics?: THREE.Texture[] }).pics = [...s.uniforms.jgsPics.value] }
      at = { mat: m, object: o }
      ;(gl.drawArrays as (m: number, f: number, n: number) => void)(4, 0, g.drawRange.count)
      at = null
    },
    render: (s: THREE.Scene, camera: THREE.Camera) => {
      s.updateMatrixWorld(); camera.updateMatrixWorld()
      const list: { o: THREE.Mesh; m: THREE.Material; group: number }[] = []
      const walk = (o: THREE.Object3D, group: number) => {
        if (!o.visible) return
        if ((o as THREE.Group).isGroup) group = o.renderOrder
        if ((o as THREE.Mesh).isMesh) list.push({ o: o as THREE.Mesh, m: (o as THREE.Mesh).material as THREE.Material, group })
        for (const c of o.children) walk(c, group)
      }
      walk(s, 0)
      list.sort((a, b) => Number(a.m.transparent) - Number(b.m.transparent) || a.group - b.group || a.o.renderOrder - b.o.renderOrder)
      for (const { o, m } of list) {
        o.onBeforeRender(w.r, s, camera, o.geometry, m, null as never)
        o.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld); o.normalMatrix.getNormalMatrix(o.modelViewMatrix)
        w.r.renderBufferDirect(camera, s, o.geometry, m, o, null as never)
      }
      s.onAfterRender(w.r, s, camera, null as never, null as never, null as never)
    },
  } as unknown as THREE.WebGLRenderer
  drawTogether(w.r)
  return w
}

const steps = new THREE.DataTexture(new Uint8Array(4), 1, 1)
const picture = () => { const t = new THREE.DataTexture(new Uint8Array(16), 2, 2); t.needsUpdate = true; return t }
const toon = (o: THREE.MeshToonMaterialParameters = {}) => { const m = new THREE.MeshToonMaterial({ gradientMap: steps, ...o }); normalizeMaterial(m); return m }

feature('各自會動的東西，畫的時候收在一起一次畫（第 1833 項）', () => {
  /** the room's merge, four stools each of its own shape and colour, a lid of a see-through glass before them */
  const shop = (w: Record<string, any>) => {
    now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    w.scene = new THREE.Scene(); w.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100); w.camera.position.set(1, 2, 10)
    w.put = (name: string, x: number, m: THREE.Material, g: THREE.BufferGeometry = new THREE.BoxGeometry(1, 0.5 + x / 10, 1)) => { const o = new THREE.Mesh(g, m); o.name = name; o.position.set(x, x / 2, 0); o.rotation.y = x; o.receiveShadow = true; (w[name] = o); w.scene.add(o); return o }
    w.put('room', 0, toon()).userData.worldBatch = true
    for (let i = 1; i <= 4; i++) w.put(`stool${i}`, i, toon({ color: new THREE.Color(i / 8, 0, 0) }))
    w.put('glass', 5, toon({ transparent: true, opacity: 0.5 }))
    togetherTemplates(w.scene)
    w.f = fake()
    w.frame = (n = 1) => { for (let i = 0; i < n; i++) { now += 16; w.f.order.length = 0; w.f.calls.length = 0; w.f.r.render(w.scene, w.camera) } return [...w.f.order] }
    /** whether a piece is in a call, its every corner where three would have put it */
    w.there = (o: THREE.Mesh) => {
      const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : p.count, V = new THREE.Vector3()
      return w.f.calls.some((c: Call) => c.pieces.some((q) => q.corners.length === n && q.corners.every((x, i) => V.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(o.modelViewMatrix).distanceTo(x) < 1e-4)))
    }
    w.stools = () => [w.stool1, w.stool2, w.stool3, w.stool4]
  }
  const ALONE = ['room', 'stool1', 'stool2', 'stool3', 'stool4', 'glass']
  const settled = (w: Record<string, any>) => { shop(w); w.frame(600) }

  scenario('四張凳子各自會動、各有顏色：過幾秒就一次畫完', ({ given, when, then, and }) => {
    given('店裡有四張凳子和一個玻璃罩', shop)
    when('剛開始', (w) => { w.got = w.frame() })
    then('一件一件畫', (w) => { expect(w.got).toEqual(ALONE) })
    and('要用的地方第一格畫完就在顯示卡上留好（那時載入幕還在），不等到營業中', (w) => { expect(w.f.sized).toEqual([ALONE.length, ALONE.length]); w.f.sized.length = 0 })
    when('過了幾秒', (w) => { w.got = w.frame(600) })
    then('四張凳子只要一次，而且在半透明的東西之前', (w) => { expect(w.got).toEqual(['room', '一起', 'glass']) })
    and('沒有再另外要地方', (w) => { expect(w.f.sized).toEqual([]) })
    and('每一張都在原來的位置，一個角都沒動', (w) => { for (const s of w.stools()) expect(w.there(s), s.name).toBe(true) })
    and('朝向、顏色、有沒有接影子都是自己的', (w) => {
      const c = w.f.calls[0] as Call
      expect(c.receive).toBe(true)
      expect(c.pieces.map((p) => Math.round(p.tint[0] * 8)).sort()).toEqual([1, 2, 3, 4])
      const n = new THREE.Vector3().fromBufferAttribute(w.stool1.geometry.attributes.normal, 0).applyMatrix3(w.stool1.normalMatrix)
      expect(c.pieces.find((p) => Math.round(p.tint[0] * 8) === 1)!.faces.distanceTo(n)).toBeLessThan(1e-5)
      expect(c.pieces[0].colour).toEqual([1, 1, 1])
    })
  })

  scenario('拉開、換顏色、收起來、鏡頭動，當格就跟著', ({ given, when, then, and }) => {
    given('凳子已經收在一起畫', settled)
    when('拉開一張', (w) => { w.stool2.position.z += 0.7; w.got = w.frame() })
    then('當格就在新的位置', (w) => { expect(w.got).toEqual(['room', '一起', 'glass']); expect(w.there(w.stool2)).toBe(true) })
    when('滑鼠指到，換了顏色和發光', (w) => { w.stool3.material.color.set(0, 1, 0); w.stool3.material.emissive.setRGB(1, 0.5, 0); w.stool3.material.emissiveIntensity = 2; w.frame() })
    then('當格就是新的顏色', (w) => { const p = (w.f.calls[0] as Call).pieces.find((x) => x.tint[1] === 1)!; expect(p).toBeTruthy(); expect(p.glow).toEqual([2, 1, 0]) })
    when('收起來一張', (w) => { w.stool4.visible = false; w.frame() })
    then('當格就只剩三張', (w) => { expect((w.f.calls[0] as Call).pieces).toHaveLength(3); expect(w.there(w.stool4)).toBe(false) })
    when('鏡頭移動', (w) => { w.camera.position.x = 3; w.camera.rotation.y = 0.2; w.frame() })
    then('每一張都跟著', (w) => { for (const s of w.stools().slice(0, 3)) expect(w.there(s), s.name).toBe(true) })
    when('縮到看不見', (w) => { w.stool1.scale.setScalar(1e-5); w.frame() })
    then('當格就不畫它', (w) => { expect((w.f.calls[0] as Call).pieces).toHaveLength(2) })
  })

  scenario('跟原本記的不一樣了，當格改回自己畫', ({ given, when, then, and }) => {
    given('凳子已經收在一起畫', settled)
    when('一張變成半透明', (w) => { w.stool1.material.transparent = true; w.got = w.frame() })
    then('它自己畫', (w) => { expect(w.got).toEqual(['room', '一起', 'stool1', 'glass']) })
    when('一張換了形狀', (w) => { w.stool2.geometry = new THREE.SphereGeometry(1); w.got = w.frame() })
    then('當格它也自己畫', (w) => { expect(w.got).toEqual(['room', 'stool2', '一起', 'stool1', 'glass']) })
    when('一張的點被改寫', (w) => { w.stool3.geometry.attributes.position.setX(0, 9); w.stool3.geometry.attributes.position.needsUpdate = true; w.got = w.frame() })
    then('當格它也自己畫', (w) => { expect(w.got).toEqual(['room', 'stool2', 'stool3', '一起', 'stool1', 'glass']) })
    when('再過幾秒，都不再變', (w) => { w.got = w.frame(900) })
    then('換過形狀的又收在一起，形狀是新的', (w) => { expect(w.got).toEqual(['room', '一起', 'stool1', 'glass']); for (const s of [w.stool2, w.stool3, w.stool4]) expect(w.there(s), s.name).toBe(true) })
    when('換成要靠別張圖才會亮的材質', (w) => { w.stool4.material = toon({ map: picture(), emissiveMap: picture(), emissive: new THREE.Color(1, 1, 1) }); w.got = w.frame() })
    then('當格它自己畫', (w) => { expect(w.got).toContain('stool4') })
    and('一直在變形的（倒出來的水），從頭到尾自己畫，不會一直收進去又拿出來', (w) => {
      const p = w.stool2.geometry.attributes.position
      let together = 0
      for (let i = 0; i < 2000; i++) { p.needsUpdate = true; if (!w.frame().includes('stool2')) together++ }
      expect(together).toBe(0)
    })
  })

  scenario('有圖的，用的就是原來那一張；超過八張就多一次', ({ given, when, then, and }) => {
    given('再加九塊各有一張圖的牌子', (w) => { shop(w); w.signs = Array.from({ length: 9 }, (_, i) => w.put(`sign${i}`, 6 + i, toon({ map: picture(), color: new THREE.Color(0, (i + 1) / 16, 0) }))); w.frame(700) })
    then('兩次畫完', (w) => { expect(w.frame()).toEqual(['room', '一起', '一起', 'glass']) })
    and('每塊牌子拿到的是自己那張', (w) => {
      const all = (w.f.calls as Call[]).flatMap((c) => c.pieces)
      w.signs.forEach((s: THREE.Mesh, i: number) => expect(all.find((p) => Math.round(p.tint[1] * 16) === i + 1)!.pic).toBe((s.material as THREE.MeshToonMaterial).map))
      expect(all.find((p) => p.tint[0] > 0)!.pic).toBe(WHITE_MAP)
    })
    when('只剩兩塊牌子看得到，過幾秒', (w) => { w.signs.forEach((s: THREE.Mesh, i: number) => { s.visible = i === 0 || i === 8 }); w.got = w.frame(400) })
    then('又只要一次', (w) => { expect(w.got).toEqual(['room', '一起', 'glass']); expect((w.f.calls[0] as Call).pieces).toHaveLength(6) })
    and('那兩塊還是自己那張圖', (w) => { const all = (w.f.calls as Call[]).flatMap((c) => c.pieces); for (const i of [0, 8]) expect(all.find((p) => Math.round(p.tint[1] * 16) === i + 1)!.pic).toBe(w.signs[i].material.map) })
  })

  scenario('有自己先後順序的東西，不會被搶先或插隊', ({ given, when, then }) => {
    given('一塊最後才畫的實心板，和一個在樓梯口裡、照群組順序畫的人', (w) => {
      shop(w); w.put('late', 7, toon()).renderOrder = 1
      const g = new THREE.Group(); g.renderOrder = 2000; w.scene.add(g); w.put('stairs', 8, toon()); g.add(w.stairs)
      const first = w.put('early', 9, toon()); first.renderOrder = -1
      w.frame(700)
    })
    then('凳子在前面那塊之後、它們之前就畫完，它們照舊自己畫', (w) => { expect(w.frame()).toEqual(['early', 'room', '一起', 'late', 'stairs', 'glass']) })
    when('沒有半透明的，也沒有要排順序的', (w) => { for (const n of ['late', 'stairs', 'early', 'glass']) w[n].visible = false; w.got = w.frame() })
    then('一格結束前還是有畫出來', (w) => { expect(w.got).toEqual(['room', '一起']) })
  })

  scenario('左右翻面的分開畫，正反面才不會畫反', ({ given, then, and }) => {
    given('一張凳子是鏡像的', (w) => { shop(w); w.stool2.scale.x = -1; w.frame(600) })
    then('它在翻面的那一次裡', (w) => { const c = w.f.calls as Call[]; expect(c.map((x) => [x.flipped, x.pieces.length]).sort()).toEqual([[false, 3], [true, 1]]) })
    and('位置也對', (w) => { expect(w.there(w.stool2)).toBe(true) })
  })

  scenario('描邊線也收在一起，粗細和顏色是自己的', ({ given, then, and }) => {
    given('兩張凳子有不一樣粗的描邊', (w) => { shop(w); inkModel(w.stool1, undefined, { width: 0.02 }); inkModel(w.stool2, undefined, { width: 0.03 }); togetherTemplates(w.scene); w.frame(600) })
    then('線一次畫完', (w) => { const inks = (w.f.calls as Call[]).filter((c) => (c.mat as THREE.ShaderMaterial).isShaderMaterial); expect(inks).toHaveLength(1); expect(inks[0].pieces.map((p) => +p.ink.toFixed(3)).sort()).toEqual([0.02, 0.03]); expect(inks[0].mat.side).toBe(THREE.BackSide) })
    and('顏色是店裡的墨色', (w) => { const c = new THREE.Color('#3b2a20'), p = (w.f.calls as Call[]).find((x) => (x.mat as THREE.ShaderMaterial).isShaderMaterial)!.pieces[0]; expect(Math.hypot(p.tint[0] - c.r, p.tint[1] - c.g, p.tint[2] - c.b)).toBeLessThan(1e-6) })
  })

  scenario('影子、鏡子、門口監視器照舊一件一件畫', ({ given, when, then }) => {
    given('凳子已經收在一起畫', settled)
    when('畫影子（沒有場景）', (w) => { w.f.order.length = 0; for (const s of w.stools()) w.f.r.renderBufferDirect(w.camera, null as never, s.geometry, new THREE.MeshDepthMaterial(), s, null as never) })
    then('四張都有', (w) => { expect(w.f.order).toEqual(['stool1', 'stool2', 'stool3', 'stool4']) })
    when('另一個鏡頭畫進一張圖', (w) => { w.f.target = {}; w.f.order.length = 0; w.f.r.render(w.scene, new THREE.PerspectiveCamera()); w.f.target = null })
    then('也是一件一件', (w) => { expect(w.f.order).toEqual(ALONE) })
    when('畫到一半，鏡子另外畫一次', (w) => {
      const eye = new THREE.PerspectiveCamera()
      let once = false
      w.room.onBeforeRender = () => { if (once) return; once = true; const kept = w.f.order.length; w.f.r.render(w.scene, eye); w.inside = w.f.order.splice(kept) }
      w.got = w.frame()
    })
    then('鏡子裡一件一件，外面照樣收在一起', (w) => { expect(w.inside).toEqual(ALONE); expect(w.got).toEqual(['room', '一起', 'glass']); for (const s of w.stools()) expect(w.there(s), s.name).toBe(true) })
  })

  scenario('這台電腦的顯示卡不能這樣畫，就回到一件一件畫', ({ given, when, then, and }) => {
    given('那支著色程式做不出來', (w) => { shop(w); w.f.links = false; w.said = vi.spyOn(console, 'error').mockImplementation(() => {}) })
    when('一格一格過了幾秒', (w) => { w.each = Array.from({ length: 700 }, () => [...w.frame()].sort()) })
    then('每一格都全部照畫，發現不能畫的那一格也是', (w) => { const all = [...ALONE].sort(); expect(w.each.findIndex((x: string[]) => x.join() !== all.join())).toBe(-1) })
    and('只試一次，留下紀錄', (w) => { expect(w.said).toHaveBeenCalledTimes(1); w.said.mockRestore() })
  })

  scenario('著色程式是載入時就做好的，認得 three 的寫法', ({ given, then, and }) => {
    given('店裡有卡通、金屬、不受光三種材質', (w) => {
      w.scene = new THREE.Scene()
      const metal = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), flat = new THREE.MeshBasicMaterial({ fog: false })
      for (const m of [toon(), metal, flat]) w.scene.add(new THREE.Mesh(new THREE.BoxGeometry(), m))
      w.made = togetherTemplates(w.scene)
    })
    then('還沒有的才做，每一種一支，點上都帶著自己的編號', (w) => { expect(w.made.length).toBeGreaterThanOrEqual(2); for (const m of w.made as THREE.Mesh[]) expect(Object.keys(m.geometry.attributes)).toEqual(['position', 'normal', 'uv', 'color', 'jgsPiece']); expect(togetherTemplates(w.scene)).toHaveLength(0) })
    and('立體畫面收掉又重來（視窗縮小又放大），程式跟著沒了，三種都重新做', (w) => { forgetTogether(); expect(togetherTemplates(w.scene)).toHaveLength(3) })
    and('three 換了寫法會先在這裡發現', () => {
      for (const [k, lit, finish] of [['toon', true, false], ['physical', true, true], ['basic', false, false]] as const) {
        const L = THREE.ShaderLib[k], s = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader }
        togetherProgram(s, [], lit, finish)
        expect(s.vertexShader.split('jgsModelView = jgsRows(')).toHaveLength(2)
        expect(s.vertexShader.split('#define modelViewMatrix jgsModelView')).toHaveLength(2)
        expect(s.vertexShader).toContain('vMapUv = vec2( dot( vec3( jgsL0.w')
        expect(s.vertexShader).not.toContain('#include <uv_vertex>')
        expect(s.fragmentShader).toContain('jgsPicture( vMapUv )')
      }
    })
  })

  scenario('長清單的空位借出去、還回來，不會重疊也不會漏', ({ given, then, and }) => {
    given('隨便借還三千次', (w) => {
      let seed = 7
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      w.run = space(1000); w.out = []; w.clash = 0
      const has = new Uint8Array(1000)
      for (let i = 0; i < 3000; i++) {
        if (rnd() < 0.55) { const n = 1 + Math.floor(rnd() * 60), at = w.run.take(n); if (at >= 0) { for (let k = at; k < at + n; k++) { if (has[k]) w.clash++; has[k] = 1 } w.out.push([at, n]) } } else if (w.out.length) { const [[at, n]] = w.out.splice(Math.floor(rnd() * w.out.length), 1); has.fill(0, at, at + n); w.run.give(at, n) }
      }
    })
    then('沒有一格借給兩個人', (w) => { expect(w.clash).toBe(0) })
    and('全部還完就是原來一整條', (w) => { for (const [at, n] of w.out) w.run.give(at, n); expect(w.run.gaps).toEqual([0, 1000]) })
  })
})
