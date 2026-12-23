import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { POOL, deal, dropPool, forgetPools, poolKind, poolMesh, poolPictures, poolReady, poolTemplates, poolTurned, strayed } from '@/scene/render/picturePool'
import { WHITE_MAP, normalizeMaterial } from '@/scene/render/materialNormalize'

const steps = new THREE.DataTexture(new Uint8Array(4), 1, 1)
/** a picture of its own, painted by the game */
const picture = (name = '') => { const t = new THREE.DataTexture(new Uint8Array(4 * 4), 2, 2); t.name = name; t.needsUpdate = true; return t }
/** a still piece's material as the game draws it (given what it lacks) */
const toon = (o: THREE.MeshToonMaterialParameters = {}) => { const m = new THREE.MeshToonMaterial({ map: picture(), gradientMap: steps, ...o }); normalizeMaterial(m); return m }
type Uniforms = Record<string, { value: unknown[] }>
/** a pool's program as three would hand it over, and what's sent to it */
const programOf = (mesh: THREE.Mesh, kind: 'toon' | 'physical' | 'basic' = 'toon') => {
  const s = { uniforms: {} as Uniforms, vertexShader: THREE.ShaderLib[kind].vertexShader, fragmentShader: THREE.ShaderLib[kind].fragmentShader }
  ;(mesh.material as THREE.Material).onBeforeCompile(s as never, null as never)
  return s
}
const drawn = (mesh: THREE.Mesh) => (mesh.onBeforeRender as unknown as (this: THREE.Object3D) => void).call(mesh)
const geo = () => new THREE.BufferGeometry()

feature('各有一張圖的靜物合在一起畫', () => {
  scenario('二十塊招牌各有一張圖，只要三次就畫完', ({ given, when, then, and }) => {
    given('二十塊招牌，各有自己的圖、顏色，擺成兩堆', (w) => {
      w.signs = Array.from({ length: 20 }, (_, i) => ({ mat: toon({ color: new THREE.Color(1, i / 20, 0.5) }), at: new THREE.Vector3(i < 8 ? i * 0.1 : 6 + i * 0.1, 1, 0) }))
    })
    then('它們的畫法一樣，可以同一池', (w) => { expect(new Set(w.signs.map((s: { mat: THREE.Material }) => poolKind(s.mat))).size).toBe(1); expect(poolKind(w.signs[0].mat)).not.toBeNull() })
    when('分成一次一次畫', (w) => { w.draws = deal(w.signs) })
    then('三次畫完，一塊都沒漏，每次不超過八張圖', (w) => {
      expect(w.draws.length).toBe(3)
      expect(new Set(w.draws.flat()).size).toBe(20)
      for (const d of w.draws) expect(d.length).toBeLessThanOrEqual(POOL)
    })
    and('離得近的在同一次（近看時另一頭的整批不用畫）', (w) => { for (const d of w.draws) { const xs = d.map((s: { at: THREE.Vector3 }) => s.at.x); expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(2) } })
  })

  scenario('畫法不一樣的不會混在一起', ({ given, then, and }) => {
    given('一塊普通的招牌', (w) => { w.kind = poolKind(toon()) })
    then('透明的、鏤空的、有自己凹凸圖的、自己改過著色程式的都不進池', () => {
      const cut = toon({ alphaTest: 0.5 }), clear = toon({ transparent: true, opacity: 0.5 }), bumpy = toon({ normalMap: picture() }), own = toon()
      own.onBeforeCompile = () => { /* (its own) */ }
      for (const m of [cut, clear, bumpy, own]) expect(poolKind(m)).toBeNull()
    })
    and('用別張圖發光的也不進池，用自己那張發光的可以', () => {
      const t = picture()
      expect(poolKind(toon({ map: t, emissive: '#fff', emissiveMap: picture() }))).toBeNull()
      expect(poolKind(toon({ map: t, emissive: '#fff', emissiveMap: t }))).not.toBeNull()
    })
    and('雙面的、壓在別的面上的，各自一池', (w) => {
      for (const o of [{ side: THREE.DoubleSide }, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, { gradientMap: picture() }]) {
        const k = poolKind(toon(o))
        expect(k).not.toBeNull()
        expect(k).not.toBe(w.kind)
      }
    })
  })

  scenario('用的就是原來那幾張圖，跟著改', ({ given, when, then, and }) => {
    given('一塊招牌、兩塊同樣畫法的木板，進同一池', (w) => {
      w.sign = toon({ emissive: '#ffffff', emissiveIntensity: 0.5 })
      const wood = picture()
      w.boards = [toon({ map: wood }), toon({ map: wood })]
      Object.assign(w, poolMesh(geo(), [[w.sign], w.boards]))
      w.sent = programOf(w.mesh).uniforms
    })
    then('送給顯示卡的是原來的圖，不是複製品', (w) => { drawn(w.mesh); expect(w.sent.jgsPics.value.slice(0, 3)).toEqual([w.sign.map, w.boards[0].map, WHITE_MAP]); expect(w.sent.jgsPics.value.length).toBe(POOL) })
    when('招牌熄燈、換一張圖、圖往右移', (w) => { w.sign.emissiveIntensity = 0; w.sign.map = picture('新的'); w.sign.map.offset.x = 0.25; drawn(w.mesh) })
    then('下一格就是新的圖，最多三格就全照新的畫', (w) => {
      expect(w.sent.jgsPics.value[0]).toBe(w.sign.map)
      drawn(w.mesh); drawn(w.mesh)
      expect((w.sent.jgsGlow.value[0] as THREE.Vector4).x).toBe(0)
      expect((w.sent.jgsUv.value[0] as THREE.Matrix3).elements[6]).toBe(0.25)
      expect(strayed(w.sign, w.mesh, 0)).toBe(false)
    })
    and('正在變的每一格都跟上：圖一格一格往右移、燈一格一格亮起來', (w) => {
      for (let i = 1; i <= 7; i++) {
        w.sign.map.offset.x = 0.25 + i / 100; w.sign.emissiveIntensity = i / 10; drawn(w.mesh)
        expect((w.sent.jgsUv.value[0] as THREE.Matrix3).elements[6]).toBeCloseTo(0.25 + i / 100)
        expect((w.sent.jgsGlow.value[0] as THREE.Vector4).x).toBeCloseTo(i / 10)
      }
    })
    when('招牌變半透明', (w) => { w.sign.transparent = true })
    then('池裡畫不了，要拿出來自己畫', (w) => { expect(strayed(w.sign, w.mesh, 0)).toBe(true) })
    when('兩塊木板裡只有一塊變色', (w) => { w.boards[1].color.set('#884422') })
    then('只拿出那一塊，另一塊不受影響', (w) => { expect(strayed(w.boards[1], w.mesh, 1)).toBe(true); expect(strayed(w.boards[0], w.mesh, 1)).toBe(false) })
    when('木板全拿出來了', (w) => { w.slots[1].drawn = 0; drawn(w.mesh) })
    then('它的圖不再抓著不放', (w) => { expect(w.sent.jgsPics.value[1]).toBe(WHITE_MAP) })
    and('整個房間的合併拆掉後，池也丟掉', (w) => { dropPool(w.mesh); expect(strayed(w.boards[0], w.mesh, 1)).toBe(true) })
  })

  scenario('燈暗下來，合在一起的金屬跟著暗', ({ given, when, then, and }) => {
    given('兩件銅器各有一張圖，照著同一間房間的光', (w) => {
      const room = picture('房間')
      w.brass = [0, 1].map(() => { const m = new THREE.MeshStandardMaterial({ map: picture(), metalness: 1, envMap: room, envMapIntensity: 0.8 }); normalizeMaterial(m); return m })
      Object.assign(w, poolMesh(geo(), w.brass.map((m: THREE.Material) => [m])))
      w.shine = () => { drawn(w.mesh); return (w.mesh.material as THREE.MeshStandardMaterial).envMapIntensity }
      expect(w.shine()).toBe(0.8)
    })
    when('關燈，兩件的反光都降下來', (w) => { for (const m of w.brass) m.envMapIntensity = 0.2 })
    then('當格就是暗的，兩件都還在一起畫', (w) => { expect(w.shine()).toBe(0.2); expect(w.brass.map((m: THREE.Material, i: number) => strayed(m, w.mesh, i))).toEqual([false, false]) })
    when('第一件拿走了，再開燈', (w) => { w.slots[0].drawn = 0; w.brass[1].envMapIntensity = 0.8 })
    then('照還在畫的那一件', (w) => { expect(w.shine()).toBe(0.8) })
    when('兩件都拿走了，這時又關燈', (w) => { w.slots[1].drawn = 0; for (const m of w.brass) m.envMapIntensity = 0.2 })
    then('放回來時認得出它們還是原來的樣子', (w) => { expect(w.brass.map((m: THREE.Material, i: number) => strayed(m, w.mesh, i))).toEqual([false, false]) })
    when('都放回來，只有一件自己變亮', (w) => { w.slots[0].drawn = w.slots[1].drawn = 1; w.brass[1].envMapIntensity = 2 })
    then('那一件拿出來自己畫', (w) => { expect(w.brass.map((m: THREE.Material, i: number) => strayed(m, w.mesh, i))).toEqual([false, true]) })
  })

  scenario('幾塊木板共用一張圖，圖在移動，也跟著移', ({ given, when, then }) => {
    given('兩塊木板各有自己的材質、用同一張圖', (w) => {
      w.wood = picture()
      Object.assign(w, poolMesh(geo(), [[toon({ map: w.wood }), toon({ map: w.wood })]]))
      w.sent = programOf(w.mesh).uniforms; drawn(w.mesh)
    })
    when('圖往右移', (w) => { w.wood.offset.x = 0.25; for (let i = 0; i < 3; i++) drawn(w.mesh) })
    then('最多三格就跟上', (w) => { expect((w.sent.jgsUv.value[0] as THREE.Matrix3).elements[6]).toBe(0.25) })
  })

  scenario('鏡頭停著、整池留著不重畫時，說得出哪一塊變了（第 1833 項第二輪）', ({ given, when, then, and }) => {
    /** the places told of over the next three frames (one that's not been changing is looked at every third) */
    const told = (w: Record<string, any>) => [0, 1, 2].flatMap(() => poolTurned(w.mesh)).map((s) => w.slots.indexOf(s))
    given('一塊招牌、一塊黑板、兩塊用同一張圖的木板，合在一池，都看過一次', (w) => {
      w.sign = toon({ emissive: '#ffffff', emissiveIntensity: 0.5 }); w.slate = toon(); w.wood = picture()
      Object.assign(w, poolMesh(geo(), [[w.sign], [w.slate], [toon({ map: w.wood }), toon({ map: w.wood })]]))
      expect(told(w).sort()).toEqual([0, 1, 2])
      expect(poolPictures(w.mesh)?.slice(0, 3)).toEqual([w.sign.map, w.slate.map, w.wood]); expect(poolPictures(new THREE.Mesh())).toBeNull()
    })
    then('沒人動，就什麼都不說', (w) => { expect(told(w)).toEqual([]); expect(told(w)).toEqual([]) })
    when('招牌熄燈', (w) => { w.sign.emissiveIntensity = 0 })
    then('只說招牌，說一次', (w) => { expect(told(w)).toEqual([0]); expect(told(w)).toEqual([]) })
    when('黑板擦掉重寫：同一張圖重畫', (w) => { w.slate.map.needsUpdate = true })
    then('只說黑板', (w) => { expect(told(w)).toEqual([1]); expect(told(w)).toEqual([]) })
    when('黑板換一張圖，木板的圖往右移', (w) => { w.slate.map = picture('菜單'); w.wood.offset.x = 0.25 })
    then('兩樣都說', (w) => { expect(told(w).sort()).toEqual([1, 2]); expect(told(w)).toEqual([]) })
    and('拿走了的不說：它留下的位置由合併那邊管', (w) => { w.slots[0].drawn = 0; w.sign.emissiveIntensity = 1; expect(told(w)).toEqual([]) })
  })

  scenario('著色程式在載入時就編好，營業中不編新的', ({ given, when, then, and }) => {
    given('店裡有漆面的、不受光的、金屬的三種靜物', (w) => {
      w.scene = new THREE.Scene()
      w.steel = new THREE.MeshStandardMaterial({ map: picture(), roughness: 0.3, metalness: 1 })
      w.lamp = new THREE.MeshBasicMaterial({ map: picture() })
      w.paint = toon()
      for (const m of [w.steel, w.lamp, w.paint, toon()]) { normalizeMaterial(m); w.scene.add(new THREE.Mesh(geo(), m)) }
    })
    then('還沒編好前先照舊畫', (w) => { expect(poolReady(poolKind(w.steel)!)).toBe(false) })
    when('載入時準備', (w) => { w.made = poolTemplates(w.scene) })
    then('三種各準備一支，之後都能進池', (w) => { expect(w.made.length).toBe(3); for (const m of [w.steel, w.lamp, w.paint]) expect(poolReady(poolKind(m)!)).toBe(true) })
    and('再準備一次不會多編', (w) => { expect(poolTemplates(w.scene).length).toBe(0) })
    and('立體畫面收掉又重來（視窗縮小又放大），程式跟著沒了，重新準備', (w) => { forgetPools(); expect(poolReady(poolKind(w.steel)!)).toBe(false); expect(poolTemplates(w.scene).length).toBe(3) })
    and('每個像素只讀一張圖，讀法和原來一樣（連縮小時用的層級都一樣）', (w) => {
      for (const [mesh, kind] of [[w.made[0], 'physical'], [w.made[1], 'basic'], [w.made[2], 'toon']] as const) {
        const s = programOf(mesh, kind)
        expect(s.fragmentShader.match(/textureGrad\(/g)?.length).toBe(POOL)
        expect(s.fragmentShader.match(/if \( i < /g)?.length).toBe(POOL - 1)
        for (const gone of ['<map_fragment>', '<map_pars_fragment>', ...(kind === 'basic' ? [] : ['<emissivemap_fragment>']), ...(kind === 'physical' ? ['<roughnessmap_fragment>', '<metalnessmap_fragment>'] : [])]) expect(s.fragmentShader).not.toContain(gone)
        expect(s.vertexShader).not.toContain('#include <uv_vertex>')
        expect(s.vertexShader).toContain('vMapUv = ( jgsUv[ jgsAt ]')
        for (const v of ['vJgsPic', 'vJgsTint']) for (const t of [s.vertexShader, s.fragmentShader]) expect(t.match(new RegExp(`varying \\w+ ${v};`, 'g'))?.length).toBe(1)
      }
    })
  })
})
