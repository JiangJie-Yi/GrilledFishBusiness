// The stone lantern on the gravel left of the way in's steps (item 1260, the owner's 「我在 public/models 有新增
// japanese_stone_lantern.glb，幫我放置在紅圈這，然後把文字「春日社」拿掉，記得重新拓鋪後改檔名。」): blender/stonelantern.py's, the owner's model
// (Sahir Virmani's "Japanese Stone Lantern", CC BY 4.0) made again low, 558 triangles, its colours baked from it and the writing cut down
// its post painted out. Its window's paper lit from within, as the door's lanterns' is: its own picture its glow, so the lattice over it
// stays dark; no light of its own. (Item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」, a shot of it lit at night: it came on by itself
// with the door's lanterns (the `door` circuit), or after dark whatever that switch (item 1318)) what lights it now is a candle in its fire
// box, lit by hand: each evening the owner walks out to it (lanternRound.tsx), swings open the little door its street window is, strikes a
// long match and lights the candle, and shuts the door again; it burns through the night and is out by daybreak (game/world/stoneCandle).
// Its window's door hung on its side away from the steps (he stands off its other corner, on the gravel before the lower step); inside,
// seen only with it open, the fire box's walls (lit by the flame), the candle and its flame. (Item 1383, the owner's 「白天會自己熄滅，然後
// 燈籠顏色要有變化」, a shot of it by day, its paper yellow as if lit) out, its paper's the white-grey of washi by day, a dim grey by night
// (its paper's own picture was the yellow of a lit paper); lit (from dusk now), its glow's a pale gold, deepening to an amber as the dark
// comes, an orange-red as it gutters at daybreak.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { skyAt, type Sky } from '@/game/world/clock'
import { burnLeft, burning, caughtAt, doorOpenAt, glowWarmth } from '@/game/world/stoneCandle'
import { nameOver } from '@/shops/grill/bar'
import { FLAME_CORE_MAT, FLAME_GEO, FLAME_MAT, STONE_CANDLE, flicker } from './candleParts'

const URL = import.meta.env.BASE_URL + 'models/stoneLantern.glb'
useGLTF.preload(URL)
const SAYS = nameOver('【門口】石燈籠', '花崗岩的石燈籠，木框格子紙窗｜裡面是蠟燭：傍晚老闆出來親手點上，天亮燒完自己熄')
/** (item 1316, the owner's 「並把它顏色調亮」) its stone and frame lighter than the baked picture: the picture's colour times this (its paper as
 * it was: its own glow) */
const BODY_LIFT = 2.8
/** (item 1365) how far its window's little door swings open (radians: square to the window, clear of the post beside its hinge) */
const DOOR_SWING = Math.PI / 2
/** (the model's own units) the fire box inside: how far in from the paper its walls are drawn, how far under the paper's foot its floor
 * (the platform's top, under the sill's bars) is; the candle (its radius, its height, the wick's), its flame's height */
const INSIDE = { inset: 0.005, floor: 0.025 }
const CANDLE = { r: 0.017, h: 0.094, wick: 0.01, flame: 0.05 }
/** the fire box's walls (soot-dark, warmed by the flame), the candle's wax, its wick: made once (one lantern), their programs with the rest's */
const WALL_MAT = new THREE.MeshToonMaterial({ color: '#2f241c' })
const WAX_MAT = new THREE.MeshToonMaterial({ color: '#efe3c6' })
const WICK_MAT = new THREE.MeshToonMaterial({ color: '#2a211b' })
const WALL_GLOW = new THREE.Color('#ff9f4a'), WAX_GLOW = new THREE.Color('#ffc978')
/** the candle: turned about its height, its top rounded in to a ring round the wick (no point at its middle), 10 round, 80 triangles */
const WAX_GEO = new THREE.LatheGeometry([[CANDLE.r, 0], [CANDLE.r, CANDLE.h - 0.008], [CANDLE.r * 0.93, CANDLE.h - 0.002], [CANDLE.r * 0.68, CANDLE.h],
  [CANDLE.r * 0.25, CANDLE.h - 0.002]].map(([x, y]) => new THREE.Vector2(x, y)), 10)
const WICK_GEO = new THREE.BoxGeometry(0.003, CANDLE.wick + 0.004, 0.003).translate(0, CANDLE.h - 0.002 + (CANDLE.wick + 0.004) / 2, 0)
const FL = { h: 1, w: 1, lean: 0 }

/**
 * (item 1383) its paper's own picture (baked off the original's) is a warm yellow, the yellow of a lit paper: out, by day, its paper was drawn
 * (195, 179, 93) at noon, and lit by night (216, 206, 133), the one as yellow as the other. Its colour's off a picture of its own: its
 * paper's texels (the light ones) turned from that yellow to washi (each channel's light times these, the more the lighter the texel: its
 * fibres and shading kept), its lattice (the dark ones) as it was. The day's sun is warm (on the paper its light's blue was under half its
 * red), so the washi's a cool white, drawn a white-grey by day (196, 191, 174). Its glow's still off the loaded picture: its warm yellow
 * under the glow's colour (GLOW_*)
 */
const WASHI: readonly [number, number, number] = [1.035, 1.22, 4.4]
/** the texels' lightness (0..255) under which they're the lattice (left as they are) and over which the paper (made washi): a blend between */
const LATTICE_LUM = 45, PAPER_LUM = 105
/** (item 1383) its paper's colour over its washi in each part of the day: as it is by day; its blue down a little at dusk and dawn, and more
 * by night (the moon's light is bluer than the sun's: the day's cool white went a cold blue by night, (84, 92, 120)), a dim grey */
const PAPER_SKY: Record<Sky, THREE.Color> = {
  day: new THREE.Color(1, 1, 1), dusk: new THREE.Color(1, 0.98, 0.9), night: new THREE.Color(0.97, 0.93, 0.61), dawn: new THREE.Color(1, 0.98, 0.85),
}
/** (item 1383) its glow's colour (in light, over the loaded picture's warm paper): a pale gold just lit at dusk, a deep amber in the dark, a
 * guttering orange-red (game/world/stoneCandle's glowWarmth 0, 1, 2) */
const GLOW_PALE = new THREE.Color('#fff1cc'), GLOW_AMBER = new THREE.Color().setRGB(1.4, 0.55, 0.035), GLOW_EMBER = new THREE.Color().setRGB(1.2, 0.2, 0)
const GLOW = new THREE.Color()
/** an sRGB byte's light (0..1), and the byte back from it */
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
const toByte = (l: number) => Math.max(0, Math.min(255, Math.round((l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055) * 255)))

/**
 * (item 1383) its paper's washi picture: of the loaded picture (the stone's and the paper's, one), only the part its paper's drawn from (its
 * UVs' box and a few texels round it), its paper made washi (WASHI); set so its paper's UVs fall where they did in the whole (its repeat and
 * offset). Null if the picture can't be read: its paper as it was
 */
function washiOf(src: THREE.Texture, uv: THREE.BufferAttribute): THREE.Texture | null {
  const img = src.image as (CanvasImageSource & { width: number; height: number }) | null
  if (!img?.width || !img.height || typeof document === 'undefined') return null
  let u0 = 1, u1 = 0, v0 = 1, v1 = 0
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v)
  }
  const W = img.width, H = img.height, PAD = 4
  // (its rows from the picture's top: a v down from it as the loader's pictures are (not flipped), up from its foot if flipped)
  const ya = (src.flipY ? 1 - v1 : v0) * H, yb = (src.flipY ? 1 - v0 : v1) * H
  const x0 = Math.max(0, Math.floor(u0 * W) - PAD), x1 = Math.min(W, Math.ceil(u1 * W) + PAD)
  const y0 = Math.max(0, Math.floor(ya) - PAD), y1 = Math.min(H, Math.ceil(yb) + PAD)
  const w = x1 - x0, h = y1 - y0
  if (w <= 0 || h <= 0) return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  try { g.drawImage(img, x0, y0, w, h, 0, 0, w, h) } catch { return null }
  const px = g.getImageData(0, 0, w, h), d = px.data
  for (let i = 0; i < d.length; i += 4) {
    const t = Math.min(1, ((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) - LATTICE_LUM) / (PAPER_LUM - LATTICE_LUM))
    if (t <= 0) continue
    const k = t * t * (3 - 2 * t)
    for (let j = 0; j < 3; j++) d[i + j] = toByte(LIN[d[i + j]] * (1 + (WASHI[j] - 1) * k))
  }
  g.putImageData(px, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.flipY = src.flipY
  tex.colorSpace = src.colorSpace
  tex.magFilter = src.magFilter
  tex.minFilter = src.minFilter
  tex.anisotropy = src.anisotropy
  tex.channel = src.channel
  tex.repeat.set(W / w, H / h)
  tex.offset.set(-x0 / w, src.flipY ? (h - H + y0) / h : -y0 / h)
  return tex
}

/**
 * (item 1365) its street window's paper (the triangles of its paper facing +z, its own frame) taken out of the paper's shape to be a door of
 * its own: what's left of the paper (a new shape, the loaded one shared), and the door's paper both ways (front and back, so it's seen swung
 * open and from inside), set about its hinge (its edge away from the steps, -x: the door's own frame's origin, at its foot), its front alone
 * for its ink line; where its hinge is, its free edge's middle (the door's frame), the window's middle and size (the lantern's frame), and
 * the middle of all its paper (the fire box's: its axis)
 */
function doorOf(mesh: THREE.Mesh, toL: THREE.Matrix4) {
  const src = mesh.geometry, pos = src.attributes.position, nor = src.attributes.normal, uv = src.attributes.uv, idx = src.index
  const n = (idx ? idx.count : pos.count) / 3
  const nm = new THREE.Matrix3().getNormalMatrix(toL)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const rest: number[] = [], tris: number[][] = [], all = new THREE.Box3()
  for (let t = 0; t < n; t++) {
    const i = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k))
    a.fromBufferAttribute(pos, i[0]).applyMatrix4(toL); b.fromBufferAttribute(pos, i[1]).applyMatrix4(toL); c.fromBufferAttribute(pos, i[2]).applyMatrix4(toL)
    all.expandByPoint(a).expandByPoint(b).expandByPoint(c)
    const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (f.z > 0.9) tris.push(i); else rest.push(...i)
  }
  if (!tris.length) return null
  const left = src.clone()
  left.setIndex(rest)
  const P: THREE.Vector3[] = [], N: THREE.Vector3[] = [], U: number[] = []
  for (const tri of tris) for (const i of tri) {
    P.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(toL))
    N.push(nor ? new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize() : new THREE.Vector3(0, 0, 1))
    U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
  }
  const box = new THREE.Box3().setFromPoints(P)
  const hinge = new THREE.Vector3(box.min.x, box.min.y, (box.min.z + box.max.z) / 2)
  const face = (back: boolean) => {
    const g = new THREE.BufferGeometry(), p: number[] = [], q: number[] = [], u: number[] = []
    const one = (k: number, flip: boolean) => {
      for (const j of flip ? [k, k + 2, k + 1] : [k, k + 1, k + 2]) {
        p.push(P[j].x - hinge.x, P[j].y - hinge.y, P[j].z - hinge.z)
        q.push(flip ? -N[j].x : N[j].x, flip ? -N[j].y : N[j].y, flip ? -N[j].z : N[j].z)
        u.push(U[j * 2], U[j * 2 + 1])
      }
    }
    for (let k = 0; k < P.length; k += 3) one(k, false)
    if (back) for (let k = 0; k < P.length; k += 3) one(k, true)
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.computeBoundingSphere()
    return g
  }
  const size = box.getSize(new THREE.Vector3())
  return { left, front: face(false), both: face(true), hinge, edge: new THREE.Vector3(size.x, size.y / 2, 0), mid: box.getCenter(new THREE.Vector3()), size,
    axis: all.getCenter(new THREE.Vector3()) }
}

/** (item 1365) the fire box's three walls and its roof inside (the street's side its door), facing in, `inset` in from the paper: a shape
 * in the lantern's frame, about its axis, from the window's middle and size (the box as wide as it's deep) */
function insideOf(mid: THREE.Vector3, size: THREE.Vector3, axis: THREE.Vector3) {
  const d = mid.z - axis.z - INSIDE.inset, y0 = mid.y - size.y / 2 - INSIDE.floor + 0.0005, y1 = mid.y + size.y / 2 - 0.001
  const x0 = axis.x - d, x1 = axis.x + d, z0 = axis.z - d, z1 = axis.z + d
  const p: number[] = [], q: number[] = []
  const quad = (v: number[][], nrm: number[]) => { for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...v[k]); q.push(...nrm) } }
  // (the far wall, across from the door (the building's side); the side away from the steps; the steps' side; the roof)
  quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, 1])
  quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], [1, 0, 0])
  quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [-1, 0, 0])
  quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, -1, 0])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3))
  g.computeBoundingSphere()
  return { geo: g, floor: y0 - 0.0005 }
}

export function StoneLantern() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const ref = useRef<THREE.Group>(null)
  // (its stone and frame toon-shaded on their baked picture, as the door's lanterns' caps are; its paper as their paper is, and it alone
  // takes no shadow (the door lanterns' items 120, 125): lit, its glow isn't cut by the eave's)
  const { model, body, paper, washi, door, inside, win } = useMemo(() => {
    const r = gltf.scene.getObjectByName('StoneLantern')!.clone(true)
    r.position.set(0, 0, 0)
    r.updateMatrixWorld(true)
    let body: THREE.MeshToonMaterial | null = null, paper: THREE.MeshToonMaterial | null = null, washi: THREE.Texture | null = null
    let cut: ReturnType<typeof doorOf> = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'StoneLanternPaper') {
        // (item 1383: its colour off its washi picture, its glow off the loaded one)
        if (!paper) {
          washi = src.map ? washiOf(src.map, m.geometry.attributes.uv as THREE.BufferAttribute) : null
          paper = new THREE.MeshToonMaterial({ map: washi ?? src.map, emissiveMap: src.map, emissive: 0x000000 })
        }
        m.material = paper
        m.receiveShadow = false
        // (item 1365: its street window cut out of it, a door of its own)
        if (!cut) { cut = doorOf(m, m.matrixWorld); if (cut) m.geometry = cut.left }
      } else {
        // (its normals baked from the original's, the granite's bumps and the wood's grain, as the stone steps' beside it are (floors.tsx):
        // the loader's own scale kept with them, which turns their green the way three wants it)
        if (!body) {
          body = new THREE.MeshToonMaterial({ map: src.map, normalMap: src.normalMap ?? null })
          body.color.setScalar(BODY_LIFT)
          if (src.normalMap) body.normalScale.copy(src.normalScale)
        }
        m.material = body
        m.receiveShadow = true
      }
      m.castShadow = false
    })
    inkModel(r, () => false, { width: 0.0015, weld: true })
    // (its two ink lines, the stone's and the paper's, one draw)
    mergeByMaterial(r)
    // (item 1365: the door on its hinge, its ink line round its front; turned open about it as he swings it)
    const door = new THREE.Group(), inside = new THREE.Group()
    let win: { hinge: THREE.Vector3; edge: THREE.Vector3; mid: THREE.Vector3; wick: THREE.Vector3; flame: THREE.Group; walls: THREE.Mesh } | null = null
    const c = cut as ReturnType<typeof doorOf>
    if (c && paper) {
      const leaf = new THREE.Mesh(c.front, paper)
      leaf.receiveShadow = false
      door.add(leaf)
      door.position.copy(c.hinge)
      inkModel(door, () => false, { width: 0.0015, weld: true })
      leaf.geometry = c.both
      c.front.dispose()
      // (inside: its walls and roof, the candle on its floor in the middle, its wick, its flame (hidden till it's lit))
      const box = insideOf(c.mid, c.size, c.axis)
      const walls = new THREE.Mesh(box.geo, WALL_MAT)
      const wax = new THREE.Mesh(WAX_GEO, WAX_MAT), wick = new THREE.Mesh(WICK_GEO, WICK_MAT)
      const candle = new THREE.Group()
      candle.position.set(c.axis.x, box.floor, c.axis.z)
      candle.add(wax, wick)
      const flame = new THREE.Group(), core = new THREE.Mesh(FLAME_GEO, FLAME_CORE_MAT)
      core.scale.setScalar(0.55)
      core.position.y = 0.04
      flame.add(new THREE.Mesh(FLAME_GEO, FLAME_MAT), core)
      flame.position.y = CANDLE.h + CANDLE.wick - 0.004
      flame.visible = false
      candle.add(flame)
      inside.add(walls, candle)
      inside.visible = false
      inside.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false } })
      win = { hinge: c.hinge, edge: c.edge, mid: c.mid, wick: new THREE.Vector3(c.axis.x, box.floor + CANDLE.h + CANDLE.wick, c.axis.z), flame, walls }
    }
    return { model: r, body: body as THREE.MeshToonMaterial | null, paper: paper as THREE.MeshToonMaterial | null,
      washi: washi as THREE.Texture | null, door, inside, win }
  }, [gltf])
  // (what's its own, made here, let go with it: the merged ink line and its two materials, its paper's washi picture, the door's shapes and
  // the inside's walls; the loaded model's shapes and picture are shared, and the ink's material is all the ink lines' of that width; the
  // candle and the flame are made once for good)
  useEffect(() => {
    warmLater(inside)
    return () => {
      const shared = new Set<THREE.BufferGeometry>([WAX_GEO, WICK_GEO, FLAME_GEO])
      gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
      for (const root of [model, door, inside]) root.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.Mesh).isMesh && !shared.has(g)) g.dispose() })
      body?.dispose()
      paper?.dispose()
      washi?.dispose()
    }
  }, [gltf, model, body, paper, washi, door, inside])
  /** how lit it is (0 out .. 1 lit), going to the candle's over some 0.4 s */
  const lit = useRef(0)
  useFrame(({ clock }, dt) => {
    const g = ref.current, c = getClock(), beat = STONE_CANDLE.beatT, t = clock.elapsedTime
    // (its flame: caught from his match while he's at it, then burning till the night's out, burnt down at daybreak)
    const k = (beat >= 0 ? caughtAt(beat) : burning(c.day, c.minute, STONE_CANDLE.litFor) ? 1 : 0) * burnLeft(c.minute)
    lit.current += (k - lit.current) * Math.min(1, tick(dt) * 7)
    // (its flame breathing on its own beat, not the hanging lanterns'; guttering as it burns down)
    const left = burnLeft(c.minute)
    let flame = 0.9 + 0.06 * Math.sin(t * 1.7 + 0.4) + 0.04 * Math.sin(t * 6.4 + 2.0)
    if (left < 1) flame *= 0.8 + 0.2 * Math.sin(t * 17 + 3 * Math.sin(t * 5))
    // (item 1383: its glow's colour going with the night, a pale gold to an amber to an orange-red; its paper's own colour with the sky's)
    if (paper) {
      const w = glowWarmth(c.minute)
      if (w <= 1) GLOW.copy(GLOW_PALE).lerp(GLOW_AMBER, w)
      else GLOW.copy(GLOW_AMBER).lerp(GLOW_EMBER, Math.min(1, w - 1))
      paper.emissive.copy(GLOW).multiplyScalar(flame * lit.current)
      paper.color.copy(PAPER_SKY[skyAt(c.minute)])
    }
    // (its door: swung open by him, shut otherwise; the inside drawn only while it's open)
    const open = beat >= 0 ? doorOpenAt(beat) : 0
    door.rotation.y = -DOOR_SWING * open
    inside.visible = open > 0.001
    if (win && inside.visible) {
      WALL_MAT.emissive.copy(WALL_GLOW).multiplyScalar(0.55 * lit.current * flame)
      WAX_MAT.emissive.copy(WAX_GLOW).multiplyScalar(0.3 * lit.current * flame)
      win.flame.visible = lit.current > 0.01
      if (win.flame.visible) {
        flicker(t, 2.1, FL)
        const s = CANDLE.flame * lit.current
        win.flame.scale.set(s * FL.w, s * FL.h, s * FL.w)
        win.flame.rotation.z = FL.lean
      }
    }
    // (its window in the world, for the owner's round: its middle, which way it looks out (+z, to the street) and along it to the door's
    // free edge (+x, the steps' side), the free edge as the door's swung, the wick)
    if (g && win) {
      const w = STONE_CANDLE.win, m = g.matrixWorld
      g.localToWorld(w.mid.copy(win.mid))
      w.out.set(0, 0, 1).transformDirection(m).setY(0).normalize()
      w.side.set(1, 0, 0).transformDirection(m).setY(0).normalize()
      door.updateWorldMatrix(true, false)
      door.localToWorld(w.edge.copy(win.edge))
      g.localToWorld(w.wick.copy(win.wick))
      w.ok = true
    }
  })
  return (
    <group ref={ref} name="look-stonelantern" {...SAYS}>
      <primitive object={model} />
      <primitive object={door} />
      <primitive object={inside} />
    </group>
  )
}
