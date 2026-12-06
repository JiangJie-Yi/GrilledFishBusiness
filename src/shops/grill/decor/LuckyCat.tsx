import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { BAKE_COATS, coatPicture, thicken, type Coat } from './catCoat'

/**
 * A beckoning cat (招き猫), about 0.2 tall, facing +z, from the model "Lucky cat with animation cute maneki neko" by Noth+
 * Studio (CC BY 4.0, via Sketchfab; see the credits in README.md): its paw waves, the shop's way.
 *
 * The model's skin is baked into a few plain poses along the wave (a skinned mesh can't be merged into a StaticBatch, and
 * costs more to draw); `still` shows one pose, the default plays the wave by stepping through them there and back.
 */
/** the three models (the first waves, the others are still ones), how much taller each comes out than asked for, and the turn that brings its face to +z (measured) */
/** (items 429, 432) each its own coat (catCoat's); (item 1258) the third's bell is part of its one mesh, a dome painted gold: where its
 * gold is in its picture (the patch's middle and its radius, 27.9 px of the 1024, and 3 over; measured), as UVs (from the picture's top) */
const MODELS: { url: string; fudge: number; yaw?: number; coat: Coat; bellUv?: BellPatch }[] = [
  { url: import.meta.env.BASE_URL + 'models/luckyCat1.glb', fudge: 0.5, coat: 'ginger' },
  { url: import.meta.env.BASE_URL + 'models/luckyCat2.glb', fudge: 0.5, coat: 'saddle' },
  { url: import.meta.env.BASE_URL + 'models/luckyCat3.glb', fudge: 0.5, yaw: -Math.PI / 2, coat: 'tux', bellUv: { at: [304.8 / 1024, 607.7 / 1024], r: 31 / 1024 } },
]
/** (item 429) how much thicker the coins they hold are made */
const COIN_THICK = 1.6
/** how tall each stands in the shop, unless said otherwise */
const HEIGHT = 0.2
/** the poses: the wave's lift, from its start up to the paw's highest, at these moments of the clip (seconds) */
const POSES = [0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4, 6.3, 7.2, 8]
const STILL = 5.4

/**
 * The model's texture has three paw pads (pink, brown, brown) laid out for the soles of the paws, but on the raised arm they land on the arm's
 * outer side and show as a fan of brown streaks. Painted out here, in the white of the fur round them, once per texture. (The spots were measured on the first model's texture alone: on the others they would land on the face.)
 */
const cleaned = new WeakMap<THREE.Texture, THREE.Texture>()
function clean(tex: THREE.Texture): THREE.Texture {
  const hit = cleaned.get(tex)
  if (hit) return hit
  const img = tex.image as CanvasImageSource & { width: number; height: number }
  if (!img || typeof document === 'undefined' || img.width < 256) return tex
  const k = img.width / 1024
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  // (the pads, as ellipses round each cluster of toes and the pad: x, y, half-width, half-height, in the 1024 square)
  for (const [x, y, w, h] of [[500, 72, 72, 66], [757, 380, 74, 70], [943, 498, 72, 70], [655, 764, 66, 70]] as number[][]) {
    g.fillStyle = '#f8f6f2'
    g.beginPath(); g.ellipse(x * k, y * k, w * k, h * k, 0, 0, Math.PI * 2); g.fill()
  }
  const out = new THREE.CanvasTexture(c)
  out.flipY = tex.flipY
  out.colorSpace = tex.colorSpace
  out.wrapS = tex.wrapS
  out.wrapT = tex.wrapT
  out.anisotropy = tex.anisotropy
  out.userData.cleanOf = tex
  cleaned.set(tex, out)
  return out
}

// ---- (item 1258, the owner's 「加上的鈴鐺都拿掉」, the small ones' bells ringed on the stand, the big one's in the middle not) no bells on
// them: the made ones (items 429, 432) not put on, the first two's own (a plain gold ball each, meshes of their own) left out as before; the
// third's own is part of its one mesh, a dome painted gold over the bib above its coin: its points pressed back to the surface round it and
// its gold painted over with what's round it
type BellPatch = { at: [number, number]; r: number }
/** how near across and up (m) what's under the bell counts when it's pressed back (see pressBell) */
const UNDER_NEAR = 0.004
/** how near the bell's edge (m) a triangle's picture is cleared of the dark bled in at its islands' edges (see unbell) */
const FIX_NEAR = 0.006

/** the bell's triangles (each its first corner's place in the index), its points (welded by place: a point on a seam of the picture is two
 * or three in the mesh; 1 the bell's alone, 3 its edge, its neighbours' too) and the corners of what borders it */
function bellOf(g: THREE.BufferGeometry, b: BellPatch) {
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute
  const corner = (k: number) => (g.index ? g.index.getX(k) : k)
  const n = g.index ? g.index.count : p.count
  const weld = new Int32Array(p.count), keys = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`
    let w = keys.get(k)
    if (w === undefined) { w = keys.size; keys.set(k, w) }
    weld[i] = w
  }
  const near = (i: number) => Math.hypot(uv.getX(i) - b.at[0], uv.getY(i) - b.at[1]) <= b.r
  const tris: number[] = [], own = new Uint8Array(n / 3), mark = new Uint8Array(keys.size)
  for (let t = 0; t < n; t += 3) {
    if (!near(corner(t)) || !near(corner(t + 1)) || !near(corner(t + 2))) continue
    own[t / 3] = 1
    tris.push(t)
    for (let j = 0; j < 3; j++) mark[weld[corner(t + j)]] |= 1
  }
  const ring: number[] = []
  for (let t = 0; t < n; t += 3) {
    if (own[t / 3]) continue
    let on = false
    for (let j = 0; j < 3; j++) { const w = weld[corner(t + j)]; if (mark[w]) { mark[w] |= 2; on = true } }
    if (on) ring.push(t)
  }
  return { tris, ring, own, mark, weld, corner }
}

/** the bell pressed flat: its points (not its edge's) pressed straight back (the cat faces +z here), each to the depth of its edge where
 * it joins the rest, the nearer of those counting the more (across and up they stay: it covers what it covered, its overhang too, the bell
 * being wider than where it joins, a mushroom's cap; drawn in towards its edge instead, that overhang was left open, the cat's inside seen
 * through), but no further back than the frontmost of what was under it, near it too (UNDER_NEAR across and up), a hair in front of that (the
 * coin's top is open inside the bell, the two one shape: pressed in behind it, a gap showed over it, the cat's inside seen through from a little
 * above, and the coin's edge a white line); their normals likewise from its edge's; nothing else's touched. Back: the rest's triangles it hid
 * from the front (each corner of theirs behind it, straight back, or on its edge; or their middle behind it), to be painted over with it */
function pressBell(g: THREE.BufferGeometry, b: BellPatch): number[] {
  const { tris, mark, weld, own, corner } = bellOf(g, b)
  const p = g.attributes.position as THREE.BufferAttribute, nm = g.attributes.normal as THREE.BufferAttribute | undefined
  // (the bell's depth straight in front of a point, if it's there at all (its triangles as they are, before it's pressed))
  const over = (x: number, y: number) => {
    let best = -Infinity
    for (const t of tris) {
      const i0 = corner(t), i1 = corner(t + 1), i2 = corner(t + 2)
      const x0 = p.getX(i0), y0 = p.getY(i0), x1 = p.getX(i1), y1 = p.getY(i1), x2 = p.getX(i2), y2 = p.getY(i2)
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
      if (Math.abs(den) < 1e-14) continue
      const l0 = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / den, l1 = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / den, l2 = 1 - l0 - l1
      if (l0 < -1e-6 || l1 < -1e-6 || l2 < -1e-6) continue
      best = Math.max(best, l0 * p.getZ(i0) + l1 * p.getZ(i1) + l2 * p.getZ(i2))
    }
    return best
  }
  const hid: number[] = []
  const n3all = g.index ? g.index.count : p.count
  for (let t = 0; t < n3all; t += 3) {
    if (own[t / 3]) continue
    let all = true, mx = 0, my = 0, mz = 0
    for (let j = 0; j < 3; j++) {
      const i = corner(t + j)
      mx += p.getX(i) / 3
      my += p.getY(i) / 3
      mz += p.getZ(i) / 3
      if (all && mark[weld[i]] !== 3 && !(over(p.getX(i), p.getY(i)) > p.getZ(i) + 1e-5)) all = false
    }
    // (or its middle: the coin's top edge, under the overhang, sampled the dark round its patch in the picture)
    if (all || over(mx, my) > mz + 1e-5) hid.push(t)
  }
  // (what's under each of its points: the frontmost of the rest's triangles behind it, straight back from it or within UNDER_NEAR of that
  // across and up (x and y), each at its point nearest it that way)
  const n3 = g.index ? g.index.count : p.count
  const q = new THREE.Vector2(), a2 = new THREE.Vector2(), c2 = new THREE.Vector2(), on = new THREE.Vector2(), ab = new THREE.Vector2(), aq = new THREE.Vector2()
  // (how far along a to b its nearest point to q is, 0 to 1)
  const seg = (a: THREE.Vector2, b: THREE.Vector2) => {
    const l = ab.copy(b).sub(a).lengthSq()
    return l > 0 ? Math.min(1, Math.max(0, aq.copy(q).sub(a).dot(ab) / l)) : 0
  }
  const under = (x: number, y: number, z: number) => {
    let best = -Infinity
    q.set(x, y)
    for (let t = 0; t < n3; t += 3) {
      if (own[t / 3]) continue
      const i0 = corner(t), i1 = corner(t + 1), i2 = corner(t + 2)
      const x0 = p.getX(i0), y0 = p.getY(i0), x1 = p.getX(i1), y1 = p.getY(i1), x2 = p.getX(i2), y2 = p.getY(i2)
      if (x < Math.min(x0, x1, x2) - UNDER_NEAR || x > Math.max(x0, x1, x2) + UNDER_NEAR) continue
      if (y < Math.min(y0, y1, y2) - UNDER_NEAR || y > Math.max(y0, y1, y2) + UNDER_NEAR) continue
      const z0 = p.getZ(i0), z1 = p.getZ(i1), z2 = p.getZ(i2)
      let zz = -Infinity
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
      if (Math.abs(den) > 1e-14) {
        const l0 = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / den, l1 = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / den, l2 = 1 - l0 - l1
        if (l0 >= 0 && l1 >= 0 && l2 >= 0) zz = l0 * z0 + l1 * z1 + l2 * z2
      }
      if (zz === -Infinity) {
        // (outside it across and up: its edge's nearest point, if near enough)
        a2.set(x0, y0)
        c2.set(x2, y2)
        let d = Infinity
        for (const [a, b, za, zb] of [[a2, new THREE.Vector2(x1, y1), z0, z1], [new THREE.Vector2(x1, y1), c2, z1, z2], [c2, a2, z2, z0]] as [THREE.Vector2, THREE.Vector2, number, number][]) {
          const k = seg(a, b)
          on.copy(a).lerp(b, k)
          const e = on.distanceTo(q)
          if (e < d) { d = e; zz = za + (zb - za) * k }
        }
        if (d > UNDER_NEAR) continue
      }
      if (zz < z && zz > best) best = zz
    }
    return best
  }
  const edge = new Map<number, { x: number; y: number; z: number; n: THREE.Vector3 }>()
  for (let i = 0; i < p.count; i++) {
    const w = weld[i]
    if (mark[w] !== 3) continue
    let e = edge.get(w)
    if (!e) edge.set(w, (e = { x: p.getX(i), y: p.getY(i), z: p.getZ(i), n: new THREE.Vector3() }))
    if (nm) e.n.set(e.n.x + nm.getX(i), e.n.y + nm.getY(i), e.n.z + nm.getZ(i))
  }
  if (!edge.size) return hid
  const n = new THREE.Vector3()
  const pressed = new Map<number, { z: number; n: THREE.Vector3 }>()
  for (let i = 0; i < p.count; i++) {
    const w = weld[i]
    if (mark[w] !== 1) continue
    let to = pressed.get(w)
    if (!to) {
      const x = p.getX(i), y = p.getY(i)
      let z = 0, sum = 0
      n.set(0, 0, 0)
      for (const e of edge.values()) {
        const d2 = (x - e.x) ** 2 + (y - e.y) ** 2 + 1e-10
        const k = 1 / (d2 * d2)
        z += e.z * k
        sum += k
        n.addScaledVector(e.n, k / e.n.length() || 0)
      }
      pressed.set(w, (to = { z: Math.max(z / sum, under(x, y, p.getZ(i)) + 0.0003), n: n.lengthSq() > 0 ? n.clone().normalize() : n.clone() }))
    }
    p.setZ(i, to.z)
    if (nm && to.n.lengthSq() > 0) nm.setXYZ(i, to.n.x, to.n.y, to.n.z)
  }
  p.needsUpdate = true
  if (nm) nm.needsUpdate = true
  return hid
}

/** its picture with the bell's gold painted over, once a picture: each pixel of the bell's triangles and of those it hid (`hid`; and one
 * over their edges) the colour of the nearest of what borders it (the coin below it, the bib, the collar, the paw beside it), where that
 * pixel lies now (pressed), each that colour taken off its own pixels outside the bell's patch; then the bell's gold left at the patch's rim
 * (its neighbours' side) filled from round it */
const unbelled = new WeakMap<THREE.Texture, THREE.Texture>()
function unbell(tex: THREE.Texture, g: THREE.BufferGeometry, b: BellPatch, hid: number[]): THREE.Texture {
  const hit = unbelled.get(tex)
  if (hit) return hit
  const img = tex.image as CanvasImageSource & { width: number; height: number }
  if (!img || typeof document === 'undefined' || !img.width) return tex
  const W = img.width, H = img.height
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(img, 0, 0)
  const pic = x.getImageData(0, 0, W, H), px = pic.data
  const { tris, ring, own, mark, weld, corner } = bellOf(g, b)
  const hidden = new Set(hid)
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute
  const cx = b.at[0] * W, cy = b.at[1] * H, R = b.r * W
  // (the bell's gold, and its blends at its rim: with the collar's red an orange (down to a red a little orange), with the bib's green an
  // olive; not the collar's red itself (its green under 78), the bib's green (its red under 130), the coat's white or the paw's pink)
  const goldish = (i: number) => px[i] >= 130 && px[i + 1] >= 78 && px[i + 1] < 215 && px[i + 2] < 110 && px[i + 1] - px[i + 2] >= 20
  // (a triangle's pixels outside the patch, those under it (and `over` pixels over its edges))
  const pixels = (t: number, over: number, fn: (i: number) => void) => {
    const us = [0, 1, 2].map((j) => uv.getX(corner(t + j)) * W), vs = [0, 1, 2].map((j) => uv.getY(corner(t + j)) * H)
    const den = (vs[1] - vs[2]) * (us[0] - us[2]) + (us[2] - us[1]) * (vs[0] - vs[2])
    if (Math.abs(den) < 1e-6) return
    const k0 = over * Math.hypot(us[1] - us[2], vs[1] - vs[2]) / Math.abs(den), k1 = over * Math.hypot(us[2] - us[0], vs[2] - vs[0]) / Math.abs(den)
    const k2 = over * Math.hypot(us[0] - us[1], vs[0] - vs[1]) / Math.abs(den)
    for (let Y = Math.floor(Math.min(...vs) - 1 - over); Y <= Math.ceil(Math.max(...vs) + 1 + over); Y++) {
      for (let X = Math.floor(Math.min(...us) - 1 - over); X <= Math.ceil(Math.max(...us) + 1 + over); X++) {
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue
        const xx = X + 0.5, yy = Y + 0.5
        const l0 = ((vs[1] - vs[2]) * (xx - us[2]) + (us[2] - us[1]) * (yy - vs[2])) / den
        const l1 = ((vs[2] - vs[0]) * (xx - us[2]) + (us[0] - us[2]) * (yy - vs[2])) / den
        if (l0 < -k0 || l1 < -k1 || 1 - l0 - l1 < -k2 || Math.hypot(xx - cx, yy - cy) <= R + 2) continue
        fn((Y * W + X) * 4)
      }
    }
  }
  // (its commonest colour (by sixteenths of each channel), its pixels' average: a colour that's there)
  const commonest = (t: number): [number, number, number] | null => {
    const bins = new Map<number, number[]>()
    pixels(t, 0, (i) => {
      const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4)
      let bin = bins.get(key)
      if (!bin) bins.set(key, (bin = []))
      bin.push(i)
    })
    let top: number[] = []
    for (const bin of bins.values()) if (bin.length > top.length) top = bin
    if (!top.length) return null
    const mean = (k: number) => Math.round(top.reduce((sum, i) => sum + px[i + k], 0) / top.length)
    return [mean(0), mean(1), mean(2)]
  }
  const lum = (r: number, gg: number, bb: number) => 0.299 * r + 0.587 * gg + 0.114 * bb
  // (what borders it, each as it lies and its colour; none dark (a coin's writing, the coat's black))
  const sides: { tri: THREE.Triangle; rgb: [number, number, number] }[] = []
  for (const t of ring) {
    if (hidden.has(t)) continue
    const rgb = commonest(t)
    if (!rgb || rgb[0] + rgb[1] + rgb[2] < 150) continue
    const corners = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, corner(t + j)))
    sides.push({ tri: new THREE.Triangle(corners[0], corners[1], corners[2]), rgb })
  }
  // (the picture's dark round its islands, bled into the pixels under a triangle's edge: on those within FIX_NEAR of the bell's edge (some
  // hidden by it till now: a dark brown speck at the coin's top), each such pixel (and two over its edges: the picture's read between pixels)
  // that triangle's own colour, where it's a brown or a black (not green or olive: the coin's island has some of the bib on it, green, and the
  // two blend at its edge) a quarter darker than that or more, and not bright (a claw's red stays))
  const edgeAt: THREE.Vector3[] = []
  {
    const seen = new Set<number>()
    for (let i = 0; i < p.count; i++) if (mark[weld[i]] === 3 && !seen.has(weld[i])) { seen.add(weld[i]); edgeAt.push(new THREE.Vector3().fromBufferAttribute(p, i)) }
  }
  const dark: [number, [number, number, number]][] = []
  const v3 = new THREE.Vector3()
  const n3 = g.index ? g.index.count : p.count
  for (let t = 0; t < n3; t += 3) {
    if (own[t / 3] || hidden.has(t)) continue
    let near = false
    for (let j = 0; j < 3 && !near; j++) {
      v3.fromBufferAttribute(p, corner(t + j))
      for (const e of edgeAt) if (e.distanceToSquared(v3) < FIX_NEAR * FIX_NEAR) { near = true; break }
    }
    if (!near) continue
    const rgb = commonest(t)
    if (!rgb) continue
    const l0 = lum(...rgb)
    pixels(t, 2, (i) => {
      const r = px[i], gg = px[i + 1], bb = px[i + 2]
      if (Math.max(r, gg, bb) < 200 && (Math.max(r, gg, bb) < 60 || (r >= gg + 15 && r >= bb + 15)) && lum(r, gg, bb) < 0.75 * l0) dark.push([i, rgb])
    })
  }
  for (const [i, rgb] of dark) {
    px[i] = rgb[0]
    px[i + 1] = rgb[1]
    px[i + 2] = rgb[2]
  }
  if (!sides.length) return tex
  const done = new Uint8Array(W * H)
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3()
  for (const t of [...tris, ...hid]) {
    const i0 = corner(t), i1 = corner(t + 1), i2 = corner(t + 2)
    const u0 = uv.getX(i0) * W, v0 = uv.getY(i0) * H, u1 = uv.getX(i1) * W, v1 = uv.getY(i1) * H, u2 = uv.getX(i2) * W, v2 = uv.getY(i2) * H
    const den = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
    if (Math.abs(den) < 1e-6) continue
    // (a pixel over each edge: how far below zero each of its weights may go for that)
    const k0 = Math.hypot(u1 - u2, v1 - v2) / Math.abs(den), k1 = Math.hypot(u2 - u0, v2 - v0) / Math.abs(den), k2 = Math.hypot(u0 - u1, v0 - v1) / Math.abs(den)
    A.fromBufferAttribute(p, i0)
    B.fromBufferAttribute(p, i1)
    C.fromBufferAttribute(p, i2)
    for (let Y = Math.floor(Math.min(v0, v1, v2) - 1); Y <= Math.ceil(Math.max(v0, v1, v2) + 1); Y++) {
      for (let X = Math.floor(Math.min(u0, u1, u2) - 1); X <= Math.ceil(Math.max(u0, u1, u2) + 1); X++) {
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue
        const xx = X + 0.5, yy = Y + 0.5
        let l0 = ((v1 - v2) * (xx - u2) + (u2 - u1) * (yy - v2)) / den
        let l1 = ((v2 - v0) * (xx - u2) + (u0 - u2) * (yy - v2)) / den
        let l2 = 1 - l0 - l1
        if (l0 < -k0 || l1 < -k1 || l2 < -k2) continue
        l0 = Math.max(0, l0)
        l1 = Math.max(0, l1)
        l2 = Math.max(0, l2)
        const sum = l0 + l1 + l2
        P.set(0, 0, 0).addScaledVector(A, l0 / sum).addScaledVector(B, l1 / sum).addScaledVector(C, l2 / sum)
        let best = sides[0], d = Infinity
        for (const q of sides) {
          q.tri.closestPointToPoint(P, Q)
          const e = Q.distanceToSquared(P)
          if (e < d) { d = e; best = q }
        }
        const i = (Y * W + X) * 4
        px[i] = best.rgb[0]
        px[i + 1] = best.rgb[1]
        px[i + 2] = best.rgb[2]
        done[Y * W + X] = 1
      }
    }
  }
  // (the bell's gold left on its neighbours' pixels, round its patch: each such pixel the colour of the nearest round it that isn't gold or
  // the bell's)
  for (let Y = Math.floor(cy - R - 3); Y <= Math.ceil(cy + R + 3); Y++) {
    for (let X = Math.floor(cx - R - 3); X <= Math.ceil(cx + R + 3); X++) {
      if (X < 0 || Y < 0 || X >= W || Y >= H || done[Y * W + X] || Math.hypot(X - cx, Y - cy) > R + 3) continue
      const i = (Y * W + X) * 4
      if (!goldish(i)) continue
      let best = -1, d = Infinity
      for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) {
        const XX = X + dx, YY = Y + dy
        if (XX < 0 || YY < 0 || XX >= W || YY >= H || done[YY * W + XX]) continue
        const j = (YY * W + XX) * 4
        if (goldish(j) || px[j] + px[j + 1] + px[j + 2] < 60) continue
        const e = dx * dx + dy * dy
        if (e < d) { d = e; best = j }
      }
      if (best < 0) continue
      px[i] = px[best]
      px[i + 1] = px[best + 1]
      px[i + 2] = px[best + 2]
    }
  }
  x.putImageData(pic, 0, 0)
  const out = new THREE.CanvasTexture(c)
  out.flipY = tex.flipY
  out.colorSpace = tex.colorSpace
  out.wrapS = tex.wrapS
  out.wrapT = tex.wrapT
  out.anisotropy = tex.anisotropy
  out.userData.unbellOf = tex
  unbelled.set(tex, out)
  return out
}

function bake(gltf: Pick<GLTF, 'scene' | 'animations'>, at: number, tint: THREE.Color | null, tidy: boolean) {
  const root = cloneSkinned(gltf.scene) as THREE.Group
  const mixer = new THREE.AnimationMixer(root)
  if (gltf.animations.length) mixer.clipAction(gltf.animations[0]).play()
  mixer.setTime(at)
  root.updateMatrixWorld(true)
  const out: { g: THREE.BufferGeometry; mat: THREE.Material }[] = []
  const v = new THREE.Vector3()
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh
    if (!m.isMesh) return
    const g = m.geometry.clone()
    const pos = g.attributes.position
    if (m.isSkinnedMesh) m.skeleton.update()
    for (let i = 0; i < pos.count; i++) {
      if (m.isSkinnedMesh) m.getVertexPosition(i, v)
      else v.fromBufferAttribute(pos, i)
      v.applyMatrix4(m.matrixWorld)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    g.deleteAttribute('skinIndex')
    g.deleteAttribute('skinWeight')
    g.computeVertexNormals()
    // (its bounds measured afresh from the posed points: the source's own were for the model's bind pose and units, and culled the cat away
    // as the camera came near, so that it flickered out)
    g.boundingBox = null
    g.boundingSphere = null
    g.computeBoundingSphere()
    const src = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial
    const mat = new THREE.MeshToonMaterial({ color: src.color?.clone() ?? new THREE.Color('#ffffff'), map: src.map ? (tidy ? clean(src.map) : src.map) : null, side: THREE.DoubleSide })
    mat.name = src.name ?? ''
    // (a differently coloured cat: the body's own material takes the tint)
    if (tint && src.map && !/coin|ring|red/i.test(src.name)) mat.color.lerp(tint, 0.85)
    out.push({ g, mat })
  })
  return out
}

export function LuckyCat({ kind = 1, height = HEIGHT, still = false }: { kind?: 1 | 2 | 3; height?: number; still?: boolean }) {
  const model = MODELS[kind - 1]
  const gltf = useGLTF(model.url)
  const frames = useMemo(() => {
    const tint = null
    // (only the first has a wave to play; the others are one pose)
    const times = still || kind !== 1 ? [STILL] : POSES
    const baked = times.map((t) => bake(gltf, t, tint, kind === 1))
    // (its size and where it stands: scaled to HEIGHT tall, centred, its feet on the ground, by a middle pose's extent)
    const box = new THREE.Box3()
    for (const { g } of baked[Math.min(baked.length - 1, 4)]) {
      g.computeBoundingBox()
      box.union(g.boundingBox!)
    }
    const size = box.getSize(new THREE.Vector3())
    const k = (height * model.fudge) / size.y
    const centre = box.getCenter(new THREE.Vector3())
    const place = new THREE.Matrix4().makeRotationY((model as { yaw?: number }).yaw ?? 0).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-centre.x, -box.min.y, -centre.z))
    // (and its bounds measured again where it now stands: carried through the placing they came out a speck (1 cm across), and the cat was
    // culled away whenever that speck's place went off the edge of the picture, so it vanished now and then)
    const placed = baked.map((parts) => parts.map(({ g, mat }) => {
      g.applyMatrix4(place)
      g.boundingBox = null
      g.boundingSphere = null
      g.computeBoundingSphere()
      return { g, mat }
    }))
    // (items 429, 432: each one's bell (theirs a plain gold ball) put away (and since item 1258 nothing in its place, the third's own pressed
    // flat below); their coins made thicker; their coats worked on their pictures)
    const isBell = (m: THREE.Material) => /^(Bell|Ring)$/.test(m.name)
    const isCoin = (m: THREE.Material) => /coin/i.test(m.name)
    const first = placed[0]
    const box0 = new THREE.Box3()
    for (const { g, mat } of first) if (!isBell(mat) && !isCoin(mat) && mat.name !== 'RedMat') { g.computeBoundingBox(); box0.union(g.boundingBox!) }
    // (their coats are in their models' pictures (scripts/bake-cat-coats.mjs); worked out here only for that script)
    const coats = new Map<THREE.Texture, THREE.Texture>()
    if (BAKE_COATS) for (const { mat } of first) {
      const map = (mat as THREE.MeshToonMaterial).map
      if (!map || coats.has(map) || isBell(mat) || isCoin(mat) || mat.name === 'RedMat') continue
      coats.set(map, coatPicture(map, first.filter((q) => (q.mat as THREE.MeshToonMaterial).map === map).map((q) => q.g), box0, model.coat))
    }
    return placed.map((parts) => parts.filter(({ mat }) => !isBell(mat)).map(({ g, mat }) => {
      if (isCoin(mat)) thicken(g, COIN_THICK)
      const tm = mat as THREE.MeshToonMaterial
      if (tm.map && coats.has(tm.map)) tm.map = coats.get(tm.map)!
      if (model.bellUv && tm.map && g.attributes.uv) {
        const hid = pressBell(g, model.bellUv)
        tm.map = unbell(tm.map, g, model.bellUv, hid)
      }
      return { g, mat }
    }))
  }, [gltf, kind, height, model, still])
  const group = useRef<THREE.Group>(null)
  const t = useRef(Math.random() * 10)
  useFrame((_, dt) => {
    if (still || kind !== 1 || !group.current) return
    // (up and down the wave, a few poses a second)
    t.current += Math.min(dt, 0.1) * 5
    const n = frames.length
    const cycle = 2 * (n - 1)
    const i = Math.floor(t.current) % cycle
    const shown = i < n ? i : cycle - i
    group.current.children.forEach((c, k) => { c.visible = k === shown })
  })
  return (
    <group ref={group} name="lucky-cat">
      {frames.map((parts, i) => (
        <group key={i} visible={still || kind !== 1 || i === 0}>
          {parts.map(({ g, mat }, j) => <mesh key={j} geometry={g} material={mat} castShadow  />)}
        </group>
      ))}
    </group>
  )
}

for (const m of MODELS) useGLTF.preload(m.url)
