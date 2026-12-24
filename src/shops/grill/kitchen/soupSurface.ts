/**
 * The miso soup's face in its pot (item 1882, the owner's 「味僧湯鍋還太粗糙」; blender/misopot.py): the broth and the miso's clouds over it, two pictures turned slowly
 * against one another, so the clouds roll and part as they do in hot dashi; and the tofu, the wakame and the green onion afloat on it, each going its own slow way
 * round two eddies, kept off one another and off the pot's side, and pushed aside by the ladle. What floats is one mesh, its points written afresh as it moves:
 * one draw for the lot of them, no program of its own.
 */
import * as THREE from 'three'

type Piece = { shape: 0 | 1 | 2; x: number; z: number; yaw: number; spin: number; r: number; bob: number; from: number; n: number }
/** how many of each: tofu, wakame, green onion; and how far round itself each keeps the others off */
const MANY = [10, 9, 17] as const, ROOM = [0.026, 0.026, 0.0125] as const

export function soupSurface(shapes: readonly [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry], mat: THREE.Material, R: number) {
  let seed = 41
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const flat = shapes.map((g) => (g.index ? g.toNonIndexed() : g))
  const total = flat.reduce((s, g, i) => s + g.attributes.position.count * MANY[i], 0)
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uv = new Float32Array(total * 2)
  const pieces: Piece[] = []
  let at = 0
  flat.forEach((g, shape) => {
    for (let k = 0; k < MANY[shape]; k++) {
      const n = g.attributes.position.count, a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (R - ROOM[shape] - 0.02)
      pieces.push({ shape: shape as 0 | 1 | 2, x: Math.cos(a) * d, z: Math.sin(a) * d, yaw: rnd() * 6.28, spin: (rnd() - 0.5) * 0.24, r: ROOM[shape], bob: rnd() * 6.28, from: at, n })
      uv.set(g.attributes.uv.array as Float32Array, at * 2)
      at += n
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R)
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-R, -0.012, -R), new THREE.Vector3(R, 0.0125, R))
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'MisoFloat'
  mesh.receiveShadow = true
  // (its points are written over as it moves: never folded into anything else's)
  mesh.userData.liveShape = true
  mesh.raycast = () => {}
  // (gone over some twenty times a second, and only while it's drawn: it goes a millimetre or two in that)
  let t = 0, due = 0, seen = true
  mesh.onBeforeRender = () => { seen = true }
  const lay = () => {
    for (const p of pieces) {
      const g = flat[p.shape], P = g.attributes.position.array, N = g.attributes.normal.array, c = Math.cos(p.yaw), s = Math.sin(p.yaw)
      const up = 0.0012 * Math.sin(t * 1.3 + p.bob)
      for (let i = 0; i < p.n; i++) {
        const o = (p.from + i) * 3, q = i * 3
        pos[o] = p.x + P[q] * c + P[q + 2] * s; pos[o + 1] = P[q + 1] + up; pos[o + 2] = p.z - P[q] * s + P[q + 2] * c
        nrm[o] = N[q] * c + N[q + 2] * s; nrm[o + 1] = N[q + 1]; nrm[o + 2] = -N[q] * s + N[q + 2] * c
      }
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.normal.needsUpdate = true
  }
  /** a moment on; `push`, what's down in the soup just now (the ladle's cup: where, on the soup's face, and how wide), or null */
  const step = (by: number, push: { x: number; z: number; r: number } | null) => {
    due += by
    if (due < 0.05 || !seen) { due = Math.min(due, 0.1); return }
    const dt = due
    due = 0; seen = false
    t += dt
    for (const p of pieces) {
      // (two eddies side by side, turning into one another, wandering a little)
      let vx = 0.0016 * Math.sin(t * 0.21 + p.bob), vz = 0.0016 * Math.cos(t * 0.17 + p.bob * 2)
      for (const [ex, ez, w] of [[0.42 * R + 0.05 * R * Math.sin(t * 0.05), 0.12 * R, 0.085], [-0.42 * R, -0.12 * R + 0.06 * R * Math.cos(t * 0.04), -0.075]] as const) {
        const dx = p.x - ex, dz = p.z - ez, k = w * Math.exp(-(dx * dx + dz * dz) / (0.36 * R * R))
        vx -= dz * k; vz += dx * k
      }
      if (push) {
        const dx = p.x - push.x, dz = p.z - push.z, d = Math.hypot(dx, dz) || 1e-4, near = push.r + p.r - d
        if (near > 0) { vx += (dx / d) * near * 7; vz += (dz / d) * near * 7 }
      }
      for (const o of pieces) {
        if (o === p) continue
        const dx = p.x - o.x, dz = p.z - o.z, m = p.r + o.r
        if (Math.abs(dx) > m || Math.abs(dz) > m) continue
        const d = Math.hypot(dx, dz) || 1e-4
        if (d < m) { vx += (dx / d) * (m - d) * 1.2; vz += (dz / d) * (m - d) * 1.2 }
      }
      p.x += vx * dt; p.z += vz * dt
      const d = Math.hypot(p.x, p.z), most = R - p.r - 0.004
      if (d > most) { p.x *= most / d; p.z *= most / d }
      p.yaw += (p.spin + (p.x > 0 ? 0.03 : -0.03)) * dt
    }
    lay()
  }
  // (let come apart before it's first seen)
  for (let i = 0; i < 90; i++) for (const p of pieces) for (const o of pieces) {
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1e-4, m = p.r + o.r
    if (o !== p && d < m) { p.x += (dx / d) * (m - d) * 0.3; p.z += (dz / d) * (m - d) * 0.3; const q = Math.hypot(p.x, p.z), most = R - p.r - 0.004; if (q > most) { p.x *= most / q; p.z *= most / q } }
  }
  lay()
  return { mesh, step }
}
