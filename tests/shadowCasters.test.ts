// The shadows' maps drawn from the list of what casts (scene/render/shadowCasters, item 767): three's shadow walk (its renderObject: one
// hidden ends the walk below it; a mesh, line or points shown and casting is drawn; its children gone into) from the stand-in whose children are
// castersOf's list draws just what it draws from the whole scene, each once: in scenes made at random (groups and meshes, hidden and shown,
// casting and not, casters under casters, a part taken out of the scene, a part in another scene), and as they change (hidden, shown, set to
// cast and not, taken out and put back, as castersIn hears of it)
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { castersIn, castersOf, shadowsInFrame } from '@/scene/render/shadowCasters'

type O = THREE.Object3D & { isMesh?: boolean; isLine?: boolean; isPoints?: boolean }
/** three's walk for a shadow map, as WebGLShadowMap's renderObject has it: what it draws, in turn */
function walk(o: O, drawn: THREE.Object3D[]) {
  if (o.visible === false) return
  if ((o.isMesh || o.isLine || o.isPoints) && o.castShadow) drawn.push(o)
  for (const c of o.children) walk(c, drawn)
}
/** the same walk from the stand-in */
const fromList = (scene: THREE.Object3D) => { const drawn: THREE.Object3D[] = []; for (const c of castersOf(scene, [])) walk(c, drawn); return drawn }
const fromScene = (scene: THREE.Object3D) => { const drawn: THREE.Object3D[] = []; walk(scene, drawn); return drawn }
const same = (scene: THREE.Object3D) => {
  const a = fromScene(scene), b = fromList(scene)
  expect(new Set(b).size).toBe(b.length)
  expect(new Set(b)).toEqual(new Set(a))
  return a.length
}
/** a little random, the same every run */
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 } }

describe('the shadows\' maps from the list of what casts (item 767)', () => {
  it('draw what three\'s walk of the whole scene draws, in scenes made at random, as they change', () => {
    const rand = rng(767)
    let drawnAll = 0
    for (let k = 0; k < 40; k++) {
      const scene = new THREE.Scene(), other = new THREE.Scene()
      const all: THREE.Object3D[] = [scene]
      for (let i = 0; i < 120; i++) {
        const o = rand() < 0.45 ? new THREE.Mesh() : rand() < 0.1 ? new THREE.Line() : new THREE.Group()
        o.castShadow = rand() < 0.4
        o.visible = rand() > 0.15
        all[Math.floor(rand() * all.length)].add(o)
        all.push(o)
      }
      drawnAll += same(scene)
      // (as it changes: hidden and shown, set to cast and not, a part taken out and put back, a part put in another scene)
      for (let step = 0; step < 30; step++) {
        const o = all[1 + Math.floor(rand() * (all.length - 1))]
        const r = rand()
        if (r < 0.3) o.visible = !o.visible
        else if (r < 0.6) o.castShadow = !o.castShadow
        else if (r < 0.75 && o.parent) { o.removeFromParent(); same(scene); scene.add(o); o.traverse(castersIn) }
        else if (r < 0.85 && o.parent) { const p = o.parent; other.add(o); same(scene); p.add(o); o.traverse(castersIn) }
        else { const p = all[Math.floor(rand() * all.length)]; let up: THREE.Object3D | null = p; while (up && up !== o) up = up.parent; if (!up) { p.add(o); o.traverse(castersIn) } }
        same(scene)
      }
    }
    expect(drawnAll).toBeGreaterThan(100)
  })
  it('let go what\'s out of any scene, and have it again as it\'s put back', () => {
    const scene = new THREE.Scene(), group = new THREE.Group(), mesh = new THREE.Mesh()
    mesh.castShadow = true
    group.add(mesh)
    scene.add(group)
    expect(fromList(scene)).toEqual([mesh])
    group.removeFromParent()
    expect(fromList(scene)).toEqual([])
    scene.add(group)
    group.traverse(castersIn)
    expect(fromList(scene)).toEqual([mesh])
  })
  it('have one whose castShadow is its own (made before the list\'s accessor) as it casts and stops and casts again, once put in a scene', () => {
    const scene = new THREE.Scene(), mesh = new THREE.Mesh()
    Object.defineProperty(mesh, 'castShadow', { value: false, writable: true, enumerable: true, configurable: true })
    scene.add(mesh)
    mesh.traverse(castersIn)
    expect(fromList(scene)).toEqual([])
    mesh.castShadow = true
    expect(fromList(scene)).toEqual([mesh])
    mesh.castShadow = false
    expect(fromList(scene)).toEqual([])
    mesh.castShadow = true
    expect(fromList(scene)).toEqual([mesh])
    same(scene)
  })
  it('let go many that stop casting or leave, the list as small as what casts', () => {
    const scene = new THREE.Scene(), meshes = Array.from({ length: 50 }, () => new THREE.Mesh())
    for (const m of meshes) { m.castShadow = true; scene.add(m) }
    expect(fromList(scene).length).toBe(50)
    for (const m of meshes.slice(0, 20)) m.castShadow = false
    for (const m of meshes.slice(20, 30)) { m.visible = false; m.removeFromParent() }
    for (let i = 0; i < 40; i++) fromList(scene)
    expect(same(scene)).toBe(20)
    // (the 30 let go are had again as they're set to cast or put back)
    for (const m of meshes.slice(0, 20)) m.castShadow = true
    for (const m of meshes.slice(20, 30)) { m.visible = true; scene.add(m); m.traverse(castersIn) }
    expect(same(scene)).toBe(50)
  })
  it('go into a caster\'s children from it, not draw them twice', () => {
    const scene = new THREE.Scene(), outer = new THREE.Mesh(), inner = new THREE.Mesh(), plain = new THREE.Group(), deep = new THREE.Mesh()
    outer.castShadow = inner.castShadow = deep.castShadow = true
    outer.add(inner); inner.add(plain); plain.add(deep)
    scene.add(outer)
    expect(castersOf(scene, [])).toEqual([outer])
    expect(fromList(scene)).toEqual([outer, inner, deep])
    outer.castShadow = false
    expect(new Set(fromList(scene))).toEqual(new Set([inner, deep]))
    outer.visible = false
    expect(fromList(scene)).toEqual([])
  })
})

/**
 * (item 1838) What moves is sent to the card once for each number of three's own count of renders (WebGLObjects' update: a figure's bones, an
 * instanced mesh's places), and the count's moved on between the look over the view and the shadows' maps. Modelled as three has it: for so many
 * frames, the maps drawn on those `maps` says, how many times a figure in the view (and in the maps) is worked out in each, and whether it was
 * drawn as it stood that frame
 */
function frames(n: number, maps: (k: number) => boolean, fix: boolean) {
  let now = 0, drawn = -1, asked = 0
  const at = { frame: NaN }
  const r = { info: { render: { frame: 0 } }, shadowMap: { render: () => { if (maps(now)) update() } } }
  const update = () => { if (at.frame !== r.info.render.frame) { at.frame = r.info.render.frame; drawn = now; asked++ } }
  if (fix) shadowsInFrame(r as unknown as THREE.WebGLRenderer)
  const times: number[] = [], stale: number[] = []
  for (now = 0; now < n; now++) {
    asked = 0
    update()
    r.info.render.frame++
    ;(r.shadowMap.render as (l: unknown[], s: unknown, c: unknown) => void)([], null, null)
    times.push(asked)
    if (drawn !== now) stale.push(now)
  }
  return { times, stale, count: r.info.render.frame }
}

describe('everyone drawn as they stand this frame, every frame (item 1838)', () => {
  // (app/sceneParts' ShadowPacer: the sun's map on one frame of three, the lamp's on the next, none on the third)
  const lamps = (k: number) => k % 3 === 1
  it('as three has it, one in the lamp\'s map is drawn a frame late one frame in three, and worked out twice in another', () => {
    const f = frames(30, lamps, false)
    expect(f.stale.length).toBe(10)
    expect(f.times.slice(0, 6)).toEqual([1, 2, 0, 1, 2, 0])
  })
  it('the maps drawn under the view\'s own number: once a frame, every frame, none late, whichever frames the maps are drawn on', () => {
    for (const maps of [lamps, (k: number) => k % 3 !== 2, () => true, () => false, (k: number) => (k * 7919) % 5 < 2]) {
      const f = frames(60, maps, true)
      expect(f.stale).toEqual([])
      expect(new Set(f.times)).toEqual(new Set([1]))
      // (three's own count left as it was)
      expect(f.count).toBe(60)
    }
  })
  it('the count put right again when a map\'s drawing fails', () => {
    const r = { info: { render: { frame: 7 } }, shadowMap: { render: () => { throw new Error('lost') } } }
    shadowsInFrame(r as unknown as THREE.WebGLRenderer)
    expect(() => (r.shadowMap.render as () => void)()).toThrow('lost')
    expect(r.info.render.frame).toBe(7)
  })
  it('three\'s render still looks over the view, moves its count on, then draws the maps (another order would need this looked at again)', () => {
    const src = readFileSync('node_modules/three/build/three.module.js', 'utf8')
    const view = src.indexOf('projectObject( scene, camera, 0, _this.sortObjects );'), on = src.indexOf('this.info.render.frame ++;'), maps = src.indexOf('shadowMap.render( shadowsArray, scene, camera );')
    expect(view).toBeGreaterThan(0)
    expect(on).toBeGreaterThan(view)
    expect(maps).toBeGreaterThan(on)
    expect(src.split('info.render.frame ++').length).toBe(2)
  })
})
