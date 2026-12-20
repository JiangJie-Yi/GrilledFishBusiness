// The models' geometry squeezed with meshopt in the build (item 1651): EXT_meshopt_compression, lossless (no quantizing, no filters, no
// reordering), so what the page decodes is the very bytes Blender wrote: the game's own merging, bounds and vertex reads see what they saw
// before. drei's useGLTF hands every loader three-stdlib's MeshoptDecoder by default, so the page needs nothing new. It runs last in the
// build, after ktx2-models (which reads the plain files), over every model in dist/.
//
//   node scripts/meshopt-models.mjs --dist                  the build's step (package.json's build): every model in dist/models
//   node scripts/meshopt-models.mjs <model.glb…> [--out <dir>]   any model, copies to --out (shots/meshopt by default: not public/, which the build would copy into the site)
//   --each                                                    every model's line in the build too
//
// Done on the file's bytes, not through glTF-Transform's reading and writing: that turns a node's matrix into a translation, rotation
// and scale (the lucky cats from Sketchfab: their world matrices then came out a last bit apart, 9 pixels of 110,592 on the card) and
// writes every part of the file anew. Here only the buffer views of geometry are swapped for compressed ones (and the fallback buffer
// that says how big each opens up): every accessor (its min and max are the game's bounding boxes), node, material, picture and
// extension stays word for word. Indices go in meshopt's index-sequence codec, not its triangle one: the triangle codec starts a
// triangle at another of its corners as it likes, which moved a few pixels' last bit and flipped which face won where two lie in one plane.
//
// A buffer view is squeezed when only geometry reads it (vertex attributes, morph targets, skins, animation keys: one element size, a
// multiple of 4 bytes; or a triangle list's 16- or 32-bit indices); pictures, sparse accessors and the rest stay as they are. Each file
// is checked after it's made: every squeezed view decoded with the game's own decoder must give back the original bytes, and the rest
// of the file's description must be the same. A file that fails, or that comes out no smaller once gzipped (GitHub Pages serves .glb
// gzipped), is left as it was, and said so.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { isDeepStrictEqual } from 'node:util'
import { MeshoptEncoder } from 'meshoptimizer'

const args = process.argv.slice(2)
const value = (name, d) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : d }
const DIST = args.includes('--dist')
const EACH = args.includes('--each')
const taken = new Set(['--out'].flatMap((n) => { const i = args.indexOf(n); return i >= 0 ? [i, i + 1] : [] }))
let files = args.filter((a, i) => !a.startsWith('--') && !taken.has(i))
const OUT = DIST ? null : resolve(value('--out', 'shots/meshopt'))
if (DIST) {
  const dir = ['dist/models', 'dist/GrilledFishBusiness/models'].find((d) => existsSync(d))
  if (!dir) { console.error('meshopt-models: no dist/models: run after vite build'); process.exit(1) }
  files = (await readdir(dir)).filter((f) => f.endsWith('.glb')).sort().map((f) => join(dir, f))
}
if (!files.length) { console.error('meshopt-models: no models given'); process.exit(1) }

// (the check decodes with the game's own decoder, the one drei hands three-stdlib's GLTFLoader: not in its package's exports, so by path)
const { MeshoptDecoder: gameDecoder } = await import(pathToFileURL(resolve('node_modules/three-stdlib/libs/MeshoptDecoder.js')).href)
const decoder = gameDecoder()
await decoder.ready
await MeshoptEncoder.ready

const EXT = 'EXT_meshopt_compression'
const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 }
const BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }
const pad4 = (n) => (n + 3) & ~3

function readGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB')
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
  const at = 20 + jsonLen
  const bin = at + 8 <= buf.length && buf.readUInt32LE(at + 4) === 0x004e4942 ? buf.subarray(at + 8, at + 8 + buf.readUInt32LE(at)) : null
  return { json, bin }
}
/** JSON.stringify, but a -0 written as -0 (it would be 0: the Sketchfab cats' node matrices have them) */
const toJson = (v) => typeof v === 'number' ? (Object.is(v, -0) ? '-0' : JSON.stringify(v))
  : Array.isArray(v) ? `[${v.map(toJson).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${JSON.stringify(k)}:${toJson(x)}`).join(',')}}`
  : JSON.stringify(v)
function writeGlb(json, bin) {
  let text = Buffer.from(toJson(json), 'utf8')
  text = Buffer.concat([text, Buffer.alloc(pad4(text.length) - text.length, 0x20)])
  const body = Buffer.concat([bin, Buffer.alloc(pad4(bin.length) - bin.length)])
  const head = Buffer.alloc(12)
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + text.length + 8 + body.length, 8)
  const chunk = (len, type) => { const c = Buffer.alloc(8); c.writeUInt32LE(len, 0); c.writeUInt32LE(type, 4); return c }
  return Buffer.concat([head, chunk(text.length, 0x4e4f534a), text, chunk(body.length, 0x004e4942), body])
}

/** each buffer view's meshopt mode and stride, for the ones only geometry reads (null: not to be touched) */
function geometryViews(json) {
  const indices = new Set()
  for (const m of json.meshes ?? []) for (const p of m.primitives ?? []) if (p.indices !== undefined && (p.mode ?? 4) === 4) indices.add(p.indices)
  const plan = new Map()
  const no = (v) => plan.set(v, null)
  for (const im of json.images ?? []) if (im.bufferView !== undefined) no(im.bufferView)
  ;(json.accessors ?? []).forEach((a) => { if (a.sparse) { no(a.sparse.indices.bufferView); no(a.sparse.values.bufferView) } })
  ;(json.accessors ?? []).forEach((a, i) => {
    if (a.bufferView === undefined || plan.get(a.bufferView) === null) return
    const size = COMPONENTS[a.type] * BYTES[a.componentType]
    const want = indices.has(i)
      ? (a.type === 'SCALAR' && (a.componentType === 5123 || a.componentType === 5125) ? { mode: 'INDICES', stride: size } : null)
      : (size % 4 === 0 && size <= 256 ? { mode: 'ATTRIBUTES', stride: size } : null)
    const had = plan.get(a.bufferView)
    if (!want || (had && (had.mode !== want.mode || had.stride !== want.stride))) return no(a.bufferView)
    plan.set(a.bufferView, want)
  })
  ;(json.bufferViews ?? []).forEach((v, i) => {
    const p = plan.get(i)
    if (!p) return
    // (an interleaved view's stride is its own; any other kind left out)
    if (v.byteStride !== undefined && (p.mode !== 'ATTRIBUTES' || v.byteStride % 4 || v.byteStride > 256)) return no(i)
    if (v.byteStride !== undefined) p.stride = v.byteStride
    if (v.byteLength % p.stride || v.extensions?.[EXT]) no(i)
  })
  return plan
}

/** the file with its geometry squeezed, or why it can't be */
function squeeze(src) {
  const { json, bin } = readGlb(src)
  if ((json.extensionsUsed ?? []).includes(EXT)) return { why: 'already meshopt', quiet: true }
  if (!bin || (json.buffers ?? []).length !== 1 || json.buffers[0].uri !== undefined) return { why: 'not one embedded buffer' }
  const plan = geometryViews(json)
  const parts = []
  let at = 0, fallback = 0, squeezed = 0
  const put = (bytes) => { const off = at; parts.push(bytes, Buffer.alloc(pad4(bytes.length) - bytes.length)); at += pad4(bytes.length); return off }
  const views = json.bufferViews.map((v, i) => {
    const data = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
    const p = plan.get(i)
    if (p) {
      const count = v.byteLength / p.stride
      const own = new Uint8Array(data) // (its own aligned copy: the index codec reads it as 16 or 32-bit numbers)
      const packed = Buffer.from(MeshoptEncoder.encodeGltfBuffer(own, count, p.stride, p.mode))
      if (packed.length < data.length) {
        const out = { ...v, buffer: 1, byteOffset: fallback, extensions: { ...v.extensions, [EXT]: { buffer: 0, byteOffset: put(packed), byteLength: packed.length, byteStride: p.stride, mode: p.mode, count } } }
        fallback += pad4(v.byteLength)
        squeezed++
        return out
      }
    }
    return { ...v, buffer: 0, byteOffset: put(data) }
  })
  if (!squeezed) return { why: 'no geometry', quiet: true }
  const out = {
    ...json,
    extensionsUsed: [...(json.extensionsUsed ?? []), EXT],
    extensionsRequired: [...(json.extensionsRequired ?? []), EXT],
    buffers: [{ ...json.buffers[0], byteLength: at }, { byteLength: fallback, extensions: { [EXT]: { fallback: true } } }],
    bufferViews: views,
  }
  return { glb: writeGlb(out, Buffer.concat(parts)) }
}

/** what's different between the file and its squeezed copy, read back the way the page reads it, or null when nothing is */
function differs(src, glb) {
  const a = readGlb(src), b = readGlb(glb)
  const rest = (j) => { const { buffers: _b, bufferViews: _v, extensionsUsed: _u, extensionsRequired: _r, ...r } = j; return r }
  if (!isDeepStrictEqual(rest(a.json), rest(b.json))) return 'the description'
  if (a.json.bufferViews.length !== b.json.bufferViews.length) return 'buffer view count'
  for (let i = 0; i < a.json.bufferViews.length; i++) {
    const x = a.json.bufferViews[i], y = b.json.bufferViews[i], e = y.extensions?.[EXT]
    const strip = (v) => {
      const { buffer: _b, byteOffset: _o, extensions, ...r } = v
      const others = Object.entries(extensions ?? {}).filter(([k]) => k !== EXT)
      return others.length ? { ...r, extensions: Object.fromEntries(others) } : r
    }
    if (!isDeepStrictEqual(strip(x), strip(y))) return `buffer view ${i}'s description`
    const want = a.bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength)
    let got
    if (e) {
      got = new Uint8Array(e.count * e.byteStride)
      decoder.decodeGltfBuffer(got, e.count, e.byteStride, new Uint8Array(b.bin.subarray(e.byteOffset, e.byteOffset + e.byteLength)), e.mode, e.filter)
    } else got = b.bin.subarray(y.byteOffset ?? 0, (y.byteOffset ?? 0) + y.byteLength)
    if (!Buffer.from(got.buffer, got.byteOffset, got.byteLength).equals(want)) return `buffer view ${i}'s bytes`
  }
  return null
}

if (OUT) await mkdir(OUT, { recursive: true })
const kb = (n) => `${(n / 1024).toFixed(0)} KB`
const total = { raw0: 0, raw1: 0, gz0: 0, gz1: 0, done: 0, kept: 0 }
const t0 = Date.now()
for (const file of files) {
  const src = await readFile(file)
  const out = OUT ? join(OUT, basename(file)) : file
  const gz0 = gzipSync(src).length
  total.raw0 += src.length
  total.gz0 += gz0
  const keep = async (why, quiet) => {
    if (OUT) await writeFile(out, src)
    total.kept++
    total.raw1 += src.length
    total.gz1 += gz0
    // (in the build only the ones that failed the check are named: most of the rest are pictures with a little geometry)
    if (!quiet || !DIST || EACH) console.log(`meshopt-models: ${basename(file)} left as it was (${why})`)
  }
  let made
  try { made = squeeze(src) } catch (e) { await keep(`can't: ${e.message}`); continue }
  if (!made.glb) { await keep(made.why, made.quiet); continue }
  const wrong = differs(src, made.glb)
  if (wrong) { await keep(`check failed: ${wrong}`); continue }
  const gz1 = gzipSync(made.glb).length
  if (gz1 >= gz0) { await keep(`no smaller gzipped: ${kb(gz0)} → ${kb(gz1)}`, true); continue }
  await writeFile(out, made.glb)
  total.done++
  total.raw1 += made.glb.length
  total.gz1 += gz1
  if (!DIST || EACH) console.log(`meshopt-models: ${basename(file)} ${kb(src.length)} → ${kb(made.glb.length)} (gzipped ${kb(gz0)} → ${kb(gz1)})`)
}
const mb = (n) => `${(n / 1048576).toFixed(2)} MB`
console.log(`meshopt-models: ${total.done} of ${files.length} models compressed${total.kept ? `, ${total.kept} left` : ''}: ${mb(total.raw0)} → ${mb(total.raw1)}, gzipped ${mb(total.gz0)} → ${mb(total.gz1)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
