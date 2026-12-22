import * as THREE from 'three'
import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { paceFirstDraws } from '@/scene/render/firstDraws'

/** the clock the pacer reads, moved on by what the fake card is asked to do */
let now = 0
const PICTURE_MS = 10, LOOK_MS = 3
type Card = { gl: THREE.WebGLRenderer; sent: THREE.Texture[]; drawn: number; link: () => Promise<void>; asked: number }

/** a graphics card that takes 10 ms for each picture and links programs only once it's told to (`link`) */
function card(scene: THREE.Scene): Card {
  const kept = new Map<object, object>()
  const c: Card = { gl: null as never, sent: [], drawn: 0, link: async () => {}, asked: 0 }
  const each = (f: (m: THREE.Material) => void) => scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material; if (m) f(m) })
  c.gl = {
    render: () => { c.drawn++ },
    getRenderTarget: () => null,
    properties: { get: (o: object) => { if (!kept.has(o)) kept.set(o, {}); return kept.get(o)! } },
    initTexture: (t: THREE.Texture) => { now += PICTURE_MS; c.sent.push(t); (c.gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture = {} },
    compileAsync: () => {
      c.asked++
      // (as three has it: a material's programs are there as they're asked for, linked later)
      each((m) => { (c.gl.properties.get(m) as { programs?: unknown }).programs = new Map() })
      return new Promise<void>((done) => { c.link = async () => { done(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve() } })
    },
  } as unknown as THREE.WebGLRenderer
  return c
}
const picture = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t }
const thing = (t = picture()) => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshToonMaterial({ map: t }))
/** a frame of the page's: the shop asked to be drawn, `ms` after the last; how long it held the page */
const frame = (w: Record<string, any>, ms = 16) => { now += ms; const t0 = now; w.card.gl.render(w.scene, w.camera); return now - t0 }

feature('載入時先把著色程式與圖備好，再畫第一格（第 594、1833 項）', () => {
  const shop = (w: Record<string, any>, n: number) => {
    now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    w.scene = new THREE.Scene(); w.camera = new THREE.PerspectiveCamera()
    for (let i = 0; i < n; i++) w.scene.add(thing())
    // (going through the scene takes a while too)
    const go = w.scene.traverseVisible.bind(w.scene)
    w.looks = 0
    w.scene.traverseVisible = (f: (o: THREE.Object3D) => void) => { w.looks++; now += LOOK_MS; go(f) }
    w.card = card(w.scene)
    w.busy = false
    w.first = paceFirstDraws(w.card.gl, w.scene, () => w.busy)
  }

  scenario('二十張圖、程式還在編：等程式的時候圖先送', ({ given, when, then, and }) => {
    given('店裡二十樣東西，每樣一張圖，一張要 10 毫秒', (w) => shop(w, 20))
    when('畫十格，程式一直還沒編好', (w) => { w.held = Array.from({ length: 10 }, () => frame(w)) })
    then('一格都沒畫出來，圖全送完了', (w) => { expect(w.card.drawn).toBe(0); expect(w.card.sent).toHaveLength(20) })
    and('每格最多占用一張圖多一點的時間，載入畫面照樣會動', (w) => { expect(Math.max(...w.held)).toBeLessThanOrEqual(24 + PICTURE_MS) })
    and('程式只請編一次，場景也不是每格都翻', (w) => { expect(w.card.asked).toBe(1); expect(w.looks).toBeLessThanOrEqual(3) })
    when('程式編好了', async (w) => { await w.card.link(); frame(w) })
    then('就畫出來', (w) => { expect(w.card.drawn).toBe(1) })
    and('每張圖只送過一次', (w) => { expect(new Set(w.card.sent).size).toBe(20) })
  })

  scenario('備好之後又多了一樣東西：也是先備好才畫', ({ given, when, then }) => {
    given('兩樣東西的店已經畫出來了', async (w) => { shop(w, 2); frame(w); await w.card.link(); frame(w); expect(w.card.drawn).toBe(1) })
    when('多了一樣，畫下一格', (w) => { w.late = thing(); w.scene.add(w.late); frame(w) })
    then('這格不畫，它的圖先送、程式先編', (w) => { expect(w.card.drawn).toBe(1); expect(w.card.sent).toContain(w.late.material.map); expect(w.card.asked).toBe(2) })
    when('編好', async (w) => { await w.card.link(); frame(w) })
    then('才畫', (w) => { expect(w.card.drawn).toBe(2) })
  })

  scenario('整間店的程式正在一起編：看得到的東西都備好了也先不畫，圖照送', ({ given, when, then, and }) => {
    given('兩樣東西的店已經畫出來了', async (w) => { shop(w, 2); frame(w); await w.card.link(); frame(w); expect(w.card.drawn).toBe(1) })
    when('其他的程式開始編，又進來十樣東西', (w) => { w.busy = true; w.more = Array.from({ length: 10 }, () => thing()); w.scene.add(...w.more); for (let i = 0; i < 2; i++) frame(w) })
    then('問它，它知道還有圖沒送完', (w) => { expect(w.first.waiting(w.camera)).toBe(true) })
    when('再過二十格', (w) => { w.looks = 0; for (let i = 0; i < 20; i++) frame(w) })
    then('圖都送了，沒有東西在等', (w) => { for (const o of w.more) expect(w.card.sent).toContain(o.material.map); expect(w.first.waiting(w.camera)).toBe(false) })
    and('一格都沒畫，程式也不另外請編（一起編的那邊會管），場景偶爾翻一次就好', (w) => { expect(w.card.drawn).toBe(1); expect(w.card.asked).toBe(1); expect(w.looks).toBeLessThan(6) })
    when('一起編的那邊編好了，畫下一格', (w) => { w.busy = false; frame(w) })
    then('還沒有程式的先請編，這格不畫', (w) => { expect(w.card.asked).toBe(2); expect(w.card.drawn).toBe(1); expect(w.first.waiting(w.camera)).toBe(true) })
    when('編好', async (w) => { await w.card.link(); frame(w) })
    then('就畫出來', (w) => { expect(w.card.drawn).toBe(2) })
  })

  scenario('送到一半被換掉的圖不會白送', ({ given, when, then }) => {
    given('六十樣東西，程式都編好了', async (w) => { shop(w, 60); w.scene.children.slice(1).forEach((o: THREE.Object3D) => w.scene.remove(o)); frame(w); await w.card.link(); w.rest = Array.from({ length: 60 }, () => thing(picture())); for (const o of w.rest) { o.material = w.scene.children[0].material.clone(); o.material.map = picture(); (w.card.gl.properties.get(o.material) as { programs?: unknown }).programs = new Map(); w.scene.add(o) } })
    when('送了幾張，後面三十樣拿掉了', (w) => { for (let i = 0; i < 3; i++) frame(w); w.gone = w.rest.slice(30); for (const o of w.gone) w.scene.remove(o); for (let i = 0; i < 40; i++) frame(w) })
    then('拿掉的那些，沒幾張送出去', (w) => { expect(w.gone.filter((o: THREE.Mesh) => w.card.sent.includes((o.material as THREE.MeshToonMaterial).map!)).length).toBeLessThan(10) })
  })
})
