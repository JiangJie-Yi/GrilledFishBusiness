// Flat faces shaded as if curved (item 901, eleventh batch): a lid's top, a turned piece's ends, a box's side over an unrounded foot, shaded
// smooth with the round or the side beside it, every point's normal leaning out toward its edge, so in the toon light the face bands like a
// dome. Every model's triangles grouped by the plane they lie on; a plane with MIN or more triangles whose corners' normals lean off its own
// normal by more than LEAN degrees on average is listed, by its area (by the nodes' scale) times its mean lean, the worst first, with which
// way it faces and where. The fix in a Blender script: blender/common.py's flat_ends (the faces square to an axis shaded flat). Not every one
// matters: a face never seen (a foot on the floor, a back to the wall), a soft thing meant to look round (a cushion, a futon), a bevel's own
// strips (their normals hardened to the faces beside them, as chunky_box makes them). Its sister, scripts/topo-audit.mjs, counts the caps.
//
//   node scripts/bentflat-audit.mjs [files…]   (LEAN=6 MIN=4 TOP=50)
import { readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'

const LEAN = +(process.env.LEAN ?? 6), MIN = +(process.env.MIN ?? 4), TOP = +(process.env.TOP ?? 50)
let files = process.argv.slice(2)
if (!files.length) files = (await readdir('public/models')).filter((f) => f.endsWith('.glb')).map((f) => join('public/models', f))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const deg = (c) => (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI
const rows = []
for (const file of files) {
  let doc
  try { doc = await io.read(file) } catch (e) { console.error('skip', file, e.message); continue }
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue
    // (the node's world scale, roughly: the product of its and its parents' largest scale)
    let s = 1
    for (let n = node; n; n = n.getParentNode?.() ?? null) { const sc = n.getScale(); s *= Math.max(Math.abs(sc[0]), Math.abs(sc[1]), Math.abs(sc[2])) }
    for (const prim of mesh.listPrimitives()) {
      const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), I = prim.getIndices()
      if (!P || !N) continue
      const n = I ? I.getCount() : P.getCount()
      const at = (k) => (I ? I.getScalar(k) : k)
      const planes = new Map()
      for (let t = 0; t < n; t += 3) {
        const ids = [at(t), at(t + 1), at(t + 2)]
        const v = ids.map((i) => P.getElement(i, [])), nn = ids.map((i) => N.getElement(i, []))
        const c = cross(sub(v[1], v[0]), sub(v[2], v[0])), cl = len(c)
        if (cl < 1e-12) continue
        const fn = c.map((x) => x / cl)
        const d = dot(fn, v[0])
        const key = `${fn.map((x) => Math.round(x * 200)).join(',')}|${Math.round(d * 2000)}`
        let g = planes.get(key)
        if (!g) planes.set(key, (g = { fn, tris: 0, area: 0, lean: 0, worst: 0, mid: [0, 0, 0] }))
        g.tris++
        g.area += cl / 2
        for (const q of nn) { const l = deg(dot(q, fn) / (len(q) || 1)); g.lean += l / 3; g.worst = Math.max(g.worst, l) }
        for (const p of v) for (let k = 0; k < 3; k++) g.mid[k] += p[k] / 3
      }
      for (const g of planes.values()) {
        if (g.tris < MIN) continue
        const mean = g.lean / g.tris
        if (mean <= LEAN) continue
        const area = g.area * s * s
        rows.push({ file: basename(file), mesh: node.getName() || mesh.getName(), tris: g.tris, area, mean, worst: g.worst, score: area * mean,
          faces: g.fn.map((x) => +x.toFixed(2)), mid: g.mid.map((x) => +(x / g.tris).toFixed(3)) })
      }
    }
  }
}
rows.sort((a, b) => b.score - a.score)
for (const r of rows.slice(0, TOP)) {
  console.log(`${r.file.padEnd(24)} ${r.mesh.padEnd(30)} ${String(r.tris).padStart(4)} tris  area ${r.area.toExponential(2)}  lean ${r.mean.toFixed(1)}° (worst ${r.worst.toFixed(1)})  faces ${r.faces.join(',')}  at ${r.mid.join(',')}`)
}
console.log(`${rows.length} bent flat faces (LEAN ${LEAN}°, MIN ${MIN})`)
