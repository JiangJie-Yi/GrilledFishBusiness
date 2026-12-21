import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildExport, glbName, isSurface, shownMeshes, type ExportWith, type Pictures } from '@/scene/render/exportGlb'

// 第 1799 項：開發者模式匯出 3D 模型（.glb）。只測挑哪些網格、幾何怎麼烘進檔案；貼圖讀取與寫檔在瀏覽器實測。
const asked: string[] = []
const pictures: Pictures = {
  map: (t, use) => { asked.push(`${t.name}:${use}`); const c = t.clone(); c.name = `${t.name}/${use}`; return c },
  over: (t, at, colour) => { asked.push(`${t.name}:over:${at.map((x) => x.toFixed(2)).join()}:${colour.getHexString()}`); const c = t.clone(); c.name = `${t.name}/over`; return c },
  greys: (t) => { const c = t.clone(); c.name = `${t.name}/greys`; return c },
}
const W = (o: Partial<ExportWith> = {}): ExportWith => ({ pictures, frame: new THREE.Matrix4(), stand: true, ...o })
const toon = (o: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial(o)
const box = (m: THREE.Material = toon(), s: [number, number, number] = [1, 1, 1]) => new THREE.Mesh(new THREE.BoxGeometry(...s), m)
const piece = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...c); return g }
const make = (o: THREE.Object3D, w: Partial<ExportWith> = {}) => buildExport([{ name: '件', roots: [o] }], W(w))
const meshesOf = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) l.push(x as THREE.Mesh) }); return l }
/** which way a shape's faces look from its middle: all out (1), all in (-1), or some of each (0) */
function facing(g: THREE.BufferGeometry) {
  const p = g.attributes.position, i = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3()
  g.computeBoundingBox(); g.boundingBox!.getCenter(m)
  let out = 0
  for (let k = 0; k < i.count; k += 3) {
    a.fromBufferAttribute(p, i.getX(k)); b.fromBufferAttribute(p, i.getX(k + 1)); c.fromBufferAttribute(p, i.getX(k + 2))
    const n = b.clone().sub(a).cross(c.clone().sub(a))
    out += Math.sign(n.dot(a.clone().sub(m)))
  }
  return out / (i.count / 3)
}

describe('匯出哪些網格', () => {
  it('描線、光、影子、編輯器的把手、藏起來的都不匯出', () => {
    const ink = box(new THREE.MeshBasicMaterial({ side: THREE.BackSide }))
    const glow = box(new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true }))
    const steam = box(new THREE.ShaderMaterial({ transparent: true }))
    const gone = box(); gone.visible = false
    const off = box(toon({ transparent: true, opacity: 0 }))
    const handle = box(); handle.userData.editHandle = true
    const line = box(); line.name = 'Lid_outline'
    const shade = box(); shade.name = 'blob-shadows'
    const real = box()
    expect(shownMeshes(piece(ink, glow, steam, gone, off, handle, line, shade, real))).toEqual([real])
    expect(isSurface(new THREE.ShaderMaterial())).toBe(true)
  })
  it('合併繪製的批次匯出原件，不匯出合併後的；有零件會來去的批次照現在畫的那份', () => {
    const batch = (withParts: boolean) => {
      const a = box(), b = box(), holder = piece(a, b), merged = piece(box())
      if (withParts) { const part = piece(b); part.userData.batchPart = 'cup'; holder.add(part) }
      holder.visible = false; holder.userData.drawnElsewhere = true; merged.userData.batchMade = true
      return { root: piece(holder, merged), a, b, made: merged.children[0] }
    }
    const x = batch(false), y = batch(true)
    expect(shownMeshes(x.root)).toEqual([x.a, x.b])
    expect(shownMeshes(y.root)).toEqual([y.made])
  })
  it('整間店：各自是一件的擺設不會在別件裡重複', () => {
    const lamp = piece(box()); lamp.userData.editId = 'lamp'
    const wall = box()
    const apart = (o: THREE.Object3D) => typeof o.userData.editId === 'string'
    expect(shownMeshes(piece(wall, lamp), apart)).toEqual([wall])
    expect(shownMeshes(lamp, apart)).toHaveLength(1)
  })
})

describe('幾何烘進檔案', () => {
  it('擺在哪、轉多少、放多大都算進去，腳底正中間在原點，單位是公尺', async () => {
    const m = box(toon(), [1, 2, 1]); m.scale.setScalar(0.5); m.position.set(7, 3, -4)
    const { scene, tris, meshes } = await make(piece(m))
    const b = new THREE.Box3().setFromObject(scene)
    expect(b.min.toArray().map((v) => +v.toFixed(5))).toEqual([-0.25, 0, -0.25])
    expect(b.max.toArray().map((v) => +v.toFixed(5))).toEqual([0.25, 1, 0.25])
    expect([tris, meshes]).toEqual([12, 1])
  })
  it('鏡射的零件面朝外（不會變成裡外相反）', async () => {
    const m = box(); m.scale.x = -1
    const made = meshesOf((await make(piece(m))).scene)[0]
    expect(facing(made.geometry)).toBe(1)
    expect(made.scale.x).toBe(1)
  })
  it('同樣的東西一次畫很多個的，每一個都在檔案裡，各自的顏色也在', async () => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon({ color: '#ffffff' }), 3)
    for (let i = 0; i < 3; i++) { im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 3, 0, 0)); im.setColorAt(i, new THREE.Color(i === 1 ? '#ff0000' : '#ffffff')) }
    im.count = 2
    const { scene, tris } = await make(piece(im))
    expect(tris).toBe(24)
    const g = meshesOf(scene)[0].geometry, c = g.attributes.color
    const reds = Array.from({ length: c.count }, (_, i) => c.getY(i) < 0.5).filter(Boolean).length
    expect(reds).toBe(24)
  })
  it('只畫一部分的（drawRange）、收成一點的零件，都照畫面上的樣子', async () => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    g.setDrawRange(0, 18)
    const p = g.attributes.position, idx = g.index!
    for (const i of [idx.getX(0), idx.getX(1), idx.getX(2), idx.getX(3), idx.getX(4), idx.getX(5)]) p.setXYZ(i, 0, 0, 0)
    const { tris } = await make(piece(new THREE.Mesh(g, toon())))
    expect(tris).toBe(4)
  })
  it('有骨架的照現在的姿勢', async () => {
    const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4))
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4))
    const bone = new THREE.Bone(), m = new THREE.SkinnedMesh(g, toon()), root = piece(m, bone)
    root.updateMatrixWorld(true)
    m.bind(new THREE.Skeleton([bone]), m.matrixWorld)
    bone.scale.set(1, 3, 1)
    const b = new THREE.Box3().setFromObject((await make(root)).scene)
    expect(b.max.y).toBeCloseTo(3, 5)
  })
  it('現場的東西一點都沒動', async () => {
    const m = box(toon({ name: '木' })), root = piece(m), was = m.geometry.attributes.position.array.slice(), mat = m.material
    m.position.set(1, 2, 3)
    await make(root)
    expect([m.material === mat, m.position.toArray(), Array.from(m.geometry.attributes.position.array)]).toEqual([true, [1, 2, 3], Array.from(was)])
  })
})

describe('材質', () => {
  it('卡通材質變成標準材質，無光的還是無光；沒用到的頂點色不寫進去', async () => {
    const a = box(toon({ color: '#336699', name: '木' })), b = box(new THREE.MeshBasicMaterial({ color: '#ff0000' }))
    a.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(72), 3))
    const [x, y] = meshesOf((await make(piece(a, b))).scene)
    const s = x.material as THREE.MeshStandardMaterial
    expect([s.type, s.color.getHexString(), s.roughness, s.metalness, s.name]).toEqual(['MeshStandardMaterial', '336699', 1, 0, '木'])
    expect(x.geometry.attributes.color).toBeUndefined()
    expect((y.material as THREE.Material).type).toBe('MeshBasicMaterial')
  })
  it('貼圖自己的位移與重複算進 UV；同一個材質只寫一份', async () => {
    const map = new THREE.Texture(); map.name = 'wood'; map.repeat.set(2, 1); map.offset.set(0.5, 0)
    const mat = toon({ map }), root = piece(box(mat), box(mat))
    const [a, b] = meshesOf((await make(root)).scene)
    const u = Array.from({ length: a.geometry.attributes.uv.count }, (_, i) => a.geometry.attributes.uv.getX(i))
    expect([Math.min(...u), Math.max(...u)]).toEqual([0.5, 2.5])
    expect(a.material).toBe(b.material)
  })
  it('人物的臉照現在的表情貼在膚色上，跟衣服分開', async () => {
    asked.length = 0
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), n = g.attributes.position.count
    // (前兩個面是臉（paint x 2），其他是衣服)
    g.setAttribute('paint', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 && i < 36 ? 2 : i % 3 === 1 ? 1 : 0)), 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => (i < 36 ? [1, 0.5, 0.25][i % 3] : 1)), 3))
    const map = new THREE.Texture(); map.name = 'atlas'
    const made = meshesOf((await make(piece(new THREE.Mesh(g, toon({ map, vertexColors: true, name: 'Crew' }))))).scene)
    expect(made).toHaveLength(2)
    const face = made.find((m) => (m.material as THREE.Material).name === 'Crew face')!
    expect(face.geometry.index!.count / 3).toBe(4)
    expect(asked.some((x) => x.startsWith('atlas:over:'))).toBe(true)
    expect(face.geometry.attributes.color).toBeUndefined()
  })
})

describe('檔名', () => {
  it('拿掉檔名不能用的字，空的給預設', () => {
    expect(glbName('火鉢-飲水機')).toBe('火鉢-飲水機.glb')
    expect(glbName('a/b\\c:d*e?"<>|f\n g. ')).toBe('abcdef g.glb')
    expect(glbName('???')).toBe('model.glb')
  })
})
