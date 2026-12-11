import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * A round lacquered tray (丸盆) as a low-poly shape (item 248, the owner's, 2026-11-17: the owner out serving came back from sweeping up
 * glass with "a black plate" in his hands: his tray was a flat disc with no edge to it, read as a plate): a flat floor with a low rim
 * standing round it, the foot's edge bevelled under; `n` round (16), its floor's top and its underside each closed with a ladder of quads
 * straight across, never a fan into its middle (the low-poly rule). Its underside at y = 0; `r` its outer radius, `h` the rim's height,
 * `t` how thick its floor and its rim are. Flat-shaded (no index: each face its own normal), so the rim's top edge reads.
 */
export function rimmedTray(r: number, h: number, t: number, n = 16): THREE.BufferGeometry {
  // (the outline across it, from the foot's edge round over the rim and down inside it to the floor's top, as (radius, height))
  return latheSolid([[r * 0.93, 0], [r, t * 0.8], [r, h], [r - t, h], [r - t, t]], n)
}

/**
 * An oblong lacquered tray (長手盆, item 1420: a server's, a meal's plate and its bowls on it) as a low-poly shape: as rimmedTray, its floor,
 * a low rim standing round it, the foot's edge bevelled under, round an oblong `w` across (x) and `d` out (z) with its corners rounded
 * (`corner`, `k` steps each); its floor's top and its underside each closed with a ladder of quads straight across it from one long side to
 * the other, never a fan into its middle. Its underside at y = 0, its middle over the origin. Flat-shaded.
 */
export function rimmedOblong(w: number, d: number, h: number, t: number, corner: number, k = 3): THREE.BufferGeometry {
  // (the outline across its edge as rimmedTray's, as (how far out from its outside, height): the foot in as far as the round one's)
  const prof: [number, number][] = [[-0.007, 0], [0, t * 0.8], [0, h], [-t, h], [-t, t]]
  const cx = w / 2 - corner, cz = d / 2 - corner
  /** one way round at `o` out from its outside: the far side's corners right to left, then the near side's left to right (`out`: which way
   * from it each point is, across) */
  const ring = (o: number) => {
    const rc = corner + o, pts: THREE.Vector3[] = [], out: THREE.Vector3[] = []
    const arc = (x: number, z: number, from: number, sz: number) => {
      for (let j = 0; j <= k; j++) {
        const a = from + (j / k) * (Math.PI / 2)
        pts.push(new THREE.Vector3(x + Math.cos(a) * rc, 0, sz * (z + Math.sin(a) * rc)))
        out.push(new THREE.Vector3(Math.cos(a), 0, sz * Math.sin(a)))
      }
    }
    arc(cx, cz, 0, 1); arc(-cx, cz, Math.PI / 2, 1)
    const far = pts.length
    // (the near side: the far side's points mirrored, the other way round)
    for (let i = far - 1; i >= 0; i--) { pts.push(pts[i].clone().setZ(-pts[i].z)); out.push(out[i].clone().setZ(-out[i].z)) }
    return { pts, out, far }
  }
  const rings = prof.map(([o, y]) => {
    const r = ring(o)
    for (const p of r.pts) p.y = y
    return r
  })
  const n = rings[0].pts.length, half = rings[0].far
  const tris: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3][] = []
  for (let b = 0; b < rings.length - 1; b++) {
    const dr = prof[b + 1][0] - prof[b][0], dy = prof[b + 1][1] - prof[b][1], R = rings[b], S = rings[b + 1]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const want = R.out[i].clone().add(R.out[j]).normalize().multiplyScalar(dy).add(new THREE.Vector3(0, -dr, 0))
      tris.push([R.pts[i], R.pts[j], S.pts[j], want], [R.pts[i], S.pts[j], S.pts[i], want])
    }
  }
  // (the floor's top and the underside: a rung from each point on the far side to its mirror on the near side, quads between)
  const ladder = (pts: THREE.Vector3[], face: THREE.Vector3) => {
    for (let i = 0; i < half - 1; i++) {
      const a = pts[i], b = pts[i + 1], c = pts[n - 2 - i], e = pts[n - 1 - i]
      tris.push([a, b, c, face], [a, c, e, face])
    }
  }
  ladder(rings[rings.length - 1].pts, new THREE.Vector3(0, 1, 0))
  ladder(rings[0].pts, new THREE.Vector3(0, -1, 0))
  const pos: number[] = []
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3()
  for (const [a, b, c, want] of tris) {
    const flip = e1.subVectors(b, a).cross(e2.subVectors(c, a)).dot(want) < 0
    for (const p of flip ? [a, c, b] : [a, b, c]) pos.push(p.x, p.y, p.z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

/**
 * A turned solid from its outline across (item 297: the vases on the shoe cupboard; and cups, bowls and bottles to come): `prof` from the
 * foot's outer edge up the outside, over the lip and down the inside to the inside's floor, as (radius, height), each turned `n` round; the
 * underside and the inside's floor each closed with a ladder of quads straight across, never a fan into its middle (the low-poly rule).
 * Flat-shaded unless `smooth` (a vase's round body, its normals shared round each ring).
 */
export function latheSolid(prof: [number, number][], n = 16, smooth = false): THREE.BufferGeometry {
  const ring = (rad: number, y: number) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad)
  })
  const rings = prof.map(([rad, y]) => ring(rad, y))
  const tris: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3][] = []
  // (each band of the outline round: its quads, facing out from the solid (to the right of the way the outline goes, in (radius, height)))
  for (let k = 0; k < rings.length - 1; k++) {
    const dr = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i]
      const mid = a.clone().add(c).multiplyScalar(0.5)
      const out = new THREE.Vector3(mid.x, 0, mid.z).normalize().multiplyScalar(dy).add(new THREE.Vector3(0, -dr, 0))
      tris.push([a, b, c, out], [a, c, d, out])
    }
  }
  // (the floor's top, facing up, and the underside, facing down: a ladder of rungs straight across, a triangle at each end)
  const ladder = (pts: THREE.Vector3[], face: THREE.Vector3) => {
    const m = n / 2
    tris.push([pts[0], pts[1], pts[n - 1], face], [pts[m - 1], pts[m], pts[m + 1], face])
    for (let i = 1; i < m - 1; i++) tris.push([pts[i], pts[i + 1], pts[n - i - 1], face], [pts[i], pts[n - i - 1], pts[n - i], face])
  }
  ladder(rings[rings.length - 1], new THREE.Vector3(0, 1, 0))
  ladder(rings[0], new THREE.Vector3(0, -1, 0))
  // (each wound to face the way it should)
  const pos: number[] = []
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3()
  for (const [a, b, c, want] of tris) {
    const flip = e1.subVectors(b, a).cross(e2.subVectors(c, a)).dot(want) < 0
    for (const p of flip ? [a, c, b] : [a, b, c]) pos.push(p.x, p.y, p.z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  if (smooth) {
    const m = mergeVertices(g, 1e-6)
    m.computeVertexNormals()
    return m
  }
  g.computeVertexNormals()
  return g
}
