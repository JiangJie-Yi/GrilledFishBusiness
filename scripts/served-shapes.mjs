// How big each grilled food is as it lies on its plate, and the outline of what lies there in one piece (items 1824 and 1831): read off
// public/models/grilledFish.glb and written into src/data/servedShapes.ts, which the plates are planned by (game/service/plateSize). Run it
// after the food's models are made again (blender/grilledfish.py); tests/bdd/served-size.test.ts fails while the two don't agree.
//
//   node scripts/served-shapes.mjs [the model file]
import fs from 'node:fs'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chunkLabels } from '../src/game/service/offSkewer.ts'

const HERE = path.dirname(fileURLToPath(import.meta.url))
/** the bar's metres to one of the model's units (the food's drawn at the model's size, the bar twice its own: bar.ts's GRILL_SCALE) */
export const TO_BAR = 0.5
/** how many places along a food its outline is taken at */
export const STEPS = 17
/** what's of a food's model but isn't on its plate: its stick, and a tuber's foil as it's shut round it on the fire (opened, it's under it: the
 * widest of what's there) */
const OFF = /^(BambooSkewer|Foil)/

const TYPES = { 5120: [1, 'getInt8'], 5121: [1, 'getUint8'], 5122: [2, 'getInt16'], 5123: [2, 'getUint16'], 5125: [4, 'getUint32'], 5126: [4, 'getFloat32'] }
const PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
/** a glb's document and a reader of its accessors */
export function readGlb(file) {
  const b = fs.readFileSync(file)
  let doc, bin
  for (let o = 12; o < b.length;) {
    const len = b.readUInt32LE(o), type = b.readUInt32LE(o + 4), data = b.subarray(o + 8, o + 8 + len)
    if (type === 0x4e4f534a) doc = JSON.parse(data.toString()); else bin = data
    o += 8 + len
  }
  /** `count` rows of `n` numbers of a type (`kind`), out of the view of them `view`, `at` bytes into it */
  const rows = (view, at, kind, count, n) => {
    const v = doc.bufferViews[view], [size, get] = TYPES[kind]
    const step = v.byteStride || size * n, off = (v.byteOffset || 0) + (at || 0), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength)
    const out = new Float32Array(count * n)
    for (let k = 0; k < count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](off + k * step + c * size, true)
    return out
  }
  const read = (i) => {
    const a = doc.accessors[i], n = PARTS[a.type], few = a.sparse
    const out = a.bufferView === undefined ? new Float32Array(a.count * n) : rows(a.bufferView, a.byteOffset, a.componentType, a.count, n)
    // (item 2024: one that's nearly all nothing (the lobster's swelling: its meat's, none of its shell's) is kept as only what isn't, and which)
    if (few) {
      const what = rows(few.values.bufferView, few.values.byteOffset, a.componentType, few.count, n)
      rows(few.indices.bufferView, few.indices.byteOffset, few.indices.componentType, few.count, 1).forEach((k, j) => { for (let c = 0; c < n; c++) out[k * n + c] = what[j * n + c] })
    }
    return out
  }
  return { doc, read }
}

/**
 * Each food's size and outline (servedShapes.ts's), `ids` the menu's grilled ones and `loose` those on no stick (`asOne`: on one, and laid on its plate as it lay on
 * it): as it lies on its plate, seen from above, its length left to right before its customer
 */
export function shapesOf(file, ids, loose, asOne = []) {
  const { doc, read } = readGlb(file), out = {}
  for (const id of ids) {
    const node = doc.nodes.find((n) => n.name === id)
    if (!node || node.mesh === undefined) continue
    const flat = loose.includes(id)
    // (its own frame's x along the plate; a skewer's side away from the fire up, a loose thing as it stands; a rice cake puffed up, as it is
    // once it's done)
    const meshes = doc.meshes[node.mesh].primitives.filter((p) => !OFF.test(doc.materials[p.material].name)).map((p) => {
      const at = read(p.attributes.POSITION), pos = new Float32Array(at.length)
      if (p.targets) read(p.targets[0].POSITION).forEach((v, i) => { at[i] += v })
      for (let i = 0; i < at.length; i += 3) { pos[i] = at[i]; pos[i + 1] = flat ? at[i + 1] : -at[i + 2]; pos[i + 2] = flat ? at[i + 2] : at[i + 1] }
      return { pos, index: read(p.indices) }
    })
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    for (const { pos } of meshes) for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]) }
    const mm = (v) => Math.round(v * TO_BAR * 1000), size = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]].map(mm)
    const n = flat || asOne.includes(id) ? 1 : chunkLabels(meshes, [1, 0, 0]).n
    if (n > 1) { out[id] = { size, chunks: n }; continue }
    // (how far it reaches either way across, over each of STEPS equal lengths of it: its triangles cut there)
    const back = new Array(STEPS).fill(0), front = new Array(STEPS).fill(0), mid = (lo[2] + hi[2]) / 2, w = (hi[0] - lo[0]) / STEPS
    for (const { pos, index } of meshes) for (let t = 0; t < index.length; t += 3) {
      const p = [0, 1, 2].map((k) => [pos[3 * index[t + k]] - lo[0], pos[3 * index[t + k] + 2] - mid])
      for (let k = 0; k < STEPS; k++) {
        const see = ([x, z]) => { if (x < k * w - 1e-9 || x > (k + 1) * w + 1e-9) return; back[k] = Math.max(back[k], -z); front[k] = Math.max(front[k], z) }
        for (let e = 0; e < 3; e++) {
          const a = p[e], b = p[(e + 1) % 3]
          see(a)
          for (const x of [k * w, (k + 1) * w]) { const f = (x - a[0]) / (b[0] - a[0]); if (f > 0 && f < 1) see([x, a[1] + f * (b[1] - a[1])]) }
        }
      }
    }
    out[id] = { size, chunks: 1, back: back.map(mm), front: front.map(mm) }
  }
  return out
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // (the menu read as the game has it: its imports have no endings, some of them the project's own `@/`; and it asks where the page is served)
  registerHooks({
    resolve: (name, from, next) => next(/^(@\/|\.\.?\/)/.test(name) && !/\.\w+$/.test(name)
      ? (name.startsWith('@/') ? new URL(`../src/${name.slice(2)}.ts`, import.meta.url).href : `${name}.ts`) : name, from),
    load: (url, from, next) => {
      const it = next(url, from)
      return url.includes('/src/') ? { ...it, source: String(it.source).replaceAll('import.meta.env.BASE_URL', "'/'") } : it
    },
  })
  const { DISHES } = await import('../src/data/menu.ts')
  const file = process.argv[2] ?? path.join(HERE, '../public/models/grilledFish.glb'), roast = DISHES[0].roast
  // (item 2032: and the market's rare fish, in a model of their own)
  const shapes = { ...shapesOf(file, Object.keys(roast.times), roast.loose, roast.asOne), ...shapesOf(path.join(HERE, '../public/models/marketFish.glb'), Object.keys(roast.times), roast.loose, roast.asOne) }
  const row = ([id, s]) => `  ${id}: { size: [${s.size.join(', ')}], chunks: ${s.chunks}${s.back ? `,\n    back: [${s.back.join(', ')}],\n    front: [${s.front.join(', ')}]` : ''} },`
  fs.writeFileSync(path.join(HERE, '../src/data/servedShapes.ts'), `// Made by scripts/served-shapes.mjs from public/models/grilledFish.glb (and marketFish.glb): not edited by hand (run it again when the models are made again).

/**
 * How big a grilled food is as it lies on its plate (items 1824 and 1831), in the bar's millimetres: \`size\` its length, its width across the
 * plate and its height; \`chunks\` how many pieces it comes off its stick in (1: it's one, or never was on one). One in a single piece has its
 * outline seen from above, over ${STEPS} equal lengths of it from its customer's left to right: how far it reaches \`back\` (away from them) and
 * \`front\` of its middle line. What comes in pieces is laid out in what room it's given (game/service/offSkewer)
 */
export type ServedShape = { size: readonly [number, number, number]; chunks: number; back?: readonly number[]; front?: readonly number[] }

export const SERVED_SHAPES: Readonly<Record<string, ServedShape>> = {
${Object.entries(shapes).map(row).join('\n')}
}
`)
  console.log(`${Object.keys(shapes).length} foods written`)
}
