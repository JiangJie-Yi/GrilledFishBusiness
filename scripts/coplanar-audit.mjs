// Faces in one plane, facing the same way, overlapping, in every model (item 903, the owner's rule 3: no two faces in one plane): the potted
// bamboo's soil was drawn as its pot's glaze for weeks (the pot's top closing and the soil's top, the same 24 points), which clips.mjs can't
// see (it counts what's buried deeper than 1.5 cm). Each model's triangles in its own world (the nodes' transforms), grouped by their plane
// (the normal to NQ, the distance to DQ, and the next distance's too); in a plane, two triangles of different meshes (or one mesh's twice,
// SAME=1) whose flat shapes overlap are a pair. Listed by the overlapping area, the worst first: the model, the two meshes, how many pairs,
// the area, which way it faces, how far apart the two planes really are (0 is the same plane; a few hundredths of a millimetre is a decal
// lifted on purpose) and the two materials. Not every pair shows in the game: parts shown one at a time (the people's hair), parts placed
// apart by the game though modelled at one origin, faces buried in another part, transparent decals (no depth written, or polygonOffset).
//
//   node scripts/coplanar-audit.mjs [files…]   (DQ=0.0004 NQ=0.002 TOP=60 SAME=1)
import { readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'

const DQ = +(process.env.DQ ?? 0.0004), NQ = +(process.env.NQ ?? 0.002), TOP = +(process.env.TOP ?? 60), SAME = !!process.env.SAME
let files = process.argv.slice(2)
if (!files.length) files = (await readdir('public/models')).filter((f) => f.endsWith('.glb')).map((f) => join('public/models', f))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const mul = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]
// (a triangle's flat shape on the plane: two of its coordinates, the axis the normal leans most along dropped)
const flat = (p, ax) => (ax === 0 ? [p[1], p[2]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]])
const area2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
// (the overlap of two triangles in 2D, by clipping one against the other (Sutherland–Hodgman), its area)
function overlap(t, u) {
  const s = area2(u[0], u[1], u[2]) > 0 ? 1 : -1
  let poly = t
  for (let i = 0; i < 3 && poly.length; i++) {
    const a = u[i], b = u[(i + 1) % 3], out = []
    const side = (p) => s * area2(a, b, p)
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length], sp = side(p), sq = side(q)
      if (sp >= 0) out.push(p)
      if ((sp >= 0) !== (sq >= 0)) { const r = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]) }
    }
    poly = out
  }
  let A = 0
  for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length]; A += p[0] * q[1] - q[0] * p[1] }
  return Math.abs(A) / 2
}
const rows = []
for (const file of files) {
  let doc
  try { doc = await io.read(file) } catch (e) { console.error('skip', file, e.message); continue }
  const planes = new Map()
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue
    const m = node.getWorldMatrix(), name = node.getName() || mesh.getName()
    for (const prim of mesh.listPrimitives()) {
      const P = prim.getAttribute('POSITION'), I = prim.getIndices()
      if (!P) continue
      const mat = prim.getMaterial()
      // (an ink hull, drawn inside out, isn't a face of the model)
      if (mat && /ink|outline/i.test(mat.getName() ?? '')) continue
      const n = I ? I.getCount() : P.getCount()
      const at = (k) => (I ? I.getScalar(k) : k)
      for (let t = 0; t < n; t += 3) {
        const v = [at(t), at(t + 1), at(t + 2)].map((i) => mul(m, P.getElement(i, [])))
        const c = cross(sub(v[1], v[0]), sub(v[2], v[0])), cl = Math.hypot(...c)
        if (cl < 1e-10) continue
        const fn = c.map((x) => x / cl), d = dot(fn, v[0])
        const key = fn.map((x) => Math.round(x / NQ)).join(',')
        const dk = Math.round(d / DQ)
        const ax = [0, 1, 2].reduce((b, k) => (Math.abs(fn[k]) > Math.abs(fn[b]) ? k : b), 0)
        const tri = { name, mat: mat?.getName() ?? '', v2: v.map((p) => flat(p, ax)), area: cl / 2, fn, d }
        for (const k of [dk]) {
          const kk = key + '|' + k
          if (!planes.has(kk)) planes.set(kk, [])
          planes.get(kk).push(tri)
        }
      }
    }
  }
  const pairs = new Map()
  for (const [kk, list] of planes) {
    const [key, dk] = kk.split('|')
    // (the neighbouring distance's triangles too, a plane split across two buckets)
    const near = [...list, ...(planes.get(key + '|' + (+dk + 1)) ?? [])]
    if (near.length < 2) continue
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < near.length; j++) {
        const a = list[i], b = near[j]
        if (a === b || (a.name === b.name && !SAME)) continue
        if (Math.abs(a.d - b.d) > DQ) continue
        const o = overlap(a.v2, b.v2)
        if (o < 1e-7) continue
        const pk = [a.name, b.name].sort().join(' & ')
        const r = pairs.get(pk) ?? { file: basename(file), pair: pk, n: 0, area: 0, fn: a.fn, d: a.d, mats: new Set() }
        r.mats.add([a.mat, b.mat].sort().join(' / '))
        r.n++
        r.area += o
        r.sep = Math.max(r.sep ?? 0, Math.abs(a.d - b.d))
        pairs.set(pk, r)
      }
    }
  }
  rows.push(...pairs.values())
}
rows.sort((a, b) => b.area - a.area)
for (const r of rows.slice(0, TOP)) console.log(`${r.file.padEnd(24)} ${r.pair.padEnd(56)} ${String(r.n).padStart(5)} pairs  area ${r.area.toExponential(2)}  faces ${r.fn.map((x) => x.toFixed(2)).join(',')}  d ${r.d.toFixed(4)}  apart ${((r.sep ?? 0) * 1000).toFixed(3)} mm  [${[...r.mats].join('; ')}]`)
console.log(`${rows.length} pairs of meshes with faces in one plane, overlapping (DQ ${DQ}, NQ ${NQ})`)
