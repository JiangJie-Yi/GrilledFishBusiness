// The models' geometry squeezed with meshopt in the build (item 1651): EXT_meshopt_compression, lossless (no quantizing, no filters: the
// numbers that come out of the decoder are the very bytes that went in, 32-bit floats and all), so the game's own merging, bounds and
// vertex reads see what they saw before. drei's useGLTF hands every loader three-stdlib's MeshoptDecoder by default, so the page needs
// nothing new. It runs last in the build, after ktx2-models (which reads the plain files), over every model in dist/.
//
//   node scripts/meshopt-models.mjs --dist                  the build's step (package.json's build): every model in dist/models
//   node scripts/meshopt-models.mjs <model.glb…> [--out <dir>]   any model, copies to --out (shots/meshopt by default: not public/, which the build would copy into the site)
//   --each                                                    every model's line in the build too
//
// public/models (the Blender scripts' output) is never written. Each file is read back after it's written and checked against the
// one it came from: every accessor of every primitive, morph target, skin and animation byte for byte, the names and the counts of
// nodes, meshes, materials and textures, and every vertex buffer's stride the size of one vertex of its attributes (a padded one,
// say a 3-byte colour, three would read as an interleaved attribute, which the game's merging and ink outlines can't write into: the
// ktx2 step's note on item 367). A file that fails, or that comes out no smaller once gzipped (GitHub Pages serves .glb gzipped), is left
// as it was, and said so. The triangles' indices go in meshopt's index-sequence codec, not its triangle one: the triangle codec starts a
// triangle at another of its corners as it likes (the same triangle and winding), and that alone moved the last bit of a few pixels on
// the card (the lucky cat 9, the rice tub 1, of 110,592) and flipped which face won where two lie in one plane (the stools' two cushion
// colours, both drawn in the check though the game shows one). The sequence codec keeps every index where it was, so the file decodes to
// the very bytes it was made from and draws the very same pixels.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { pathToFileURL } from 'node:url'
import { MeshoptEncoder } from 'meshoptimizer'
// (the read-back check decodes with the game's own decoder, the one drei hands three-stdlib's GLTFLoader: not in its package's exports, so by path)
const { MeshoptDecoder: gameDecoder } = await import(pathToFileURL(resolve('node_modules/three-stdlib/libs/MeshoptDecoder.js')).href)
const MeshoptDecoder = gameDecoder()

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

await MeshoptDecoder.ready
await MeshoptEncoder.ready
/** EXT_meshopt_compression with a primitive's triangles written as an index sequence (the note at the top): glTF-Transform picks the
 * triangle codec for every triangle list, so its buffer views' mode is put back to INDICES just before they're encoded (its own
 * _encoderBufferViews, as glTF-Transform 4.5 keeps them; a later one that renames them stops at the check's index comparison, and the
 * model is left as it was) */
class MeshoptInOrder extends EXTMeshoptCompression {
  _prewriteBuffers(context) {
    for (const key in this._encoderBufferViews ?? {}) {
      const ext = this._encoderBufferViews[key].extensions?.EXT_meshopt_compression
      if (ext?.mode === 'TRIANGLES') ext.mode = 'INDICES'
    }
    return super._prewriteBuffers(context)
  }
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

/** every accessor the document reaches, in a fixed walk (so two copies of a file list theirs in the same order) */
function walk(doc) {
  const root = doc.getRoot()
  const out = []
  const add = (where, a) => { if (a) out.push([where, a]) }
  root.listMeshes().forEach((m, i) => m.listPrimitives().forEach((p, j) => {
    add(`mesh ${i} prim ${j} indices`, p.getIndices())
    for (const s of p.listSemantics()) add(`mesh ${i} prim ${j} ${s}`, p.getAttribute(s))
    p.listTargets().forEach((t, k) => { for (const s of t.listSemantics()) add(`mesh ${i} prim ${j} target ${k} ${s}`, t.getAttribute(s)) })
  }))
  root.listSkins().forEach((s, i) => add(`skin ${i}`, s.getInverseBindMatrices()))
  root.listAnimations().forEach((a, i) => a.listSamplers().forEach((s, j) => { add(`anim ${i} sampler ${j} in`, s.getInput()); add(`anim ${i} sampler ${j} out`, s.getOutput()) }))
  return out
}
const names = (doc) => {
  const r = doc.getRoot()
  return JSON.stringify([r.listNodes(), r.listMeshes(), r.listMaterials(), r.listTextures(), r.listSkins(), r.listAnimations()].map((l) => l.map((x) => x.getName())))
}
const sameBytes = (a, b) => {
  const x = Buffer.from(a.buffer, a.byteOffset, a.byteLength), y = Buffer.from(b.buffer, b.byteOffset, b.byteLength)
  return x.equals(y)
}
/** what's different between the file and its compressed copy, or null when nothing is */
function differs(before, after) {
  if (names(before) !== names(after)) return 'names or counts'
  const a = walk(before), b = walk(after)
  if (a.length !== b.length) return `accessor count ${a.length} vs ${b.length}`
  for (let i = 0; i < a.length; i++) {
    const [where, x] = a[i], y = b[i][1]
    if (x.getType() !== y.getType() || x.getComponentType() !== y.getComponentType() || x.getNormalized() !== y.getNormalized() || x.getCount() !== y.getCount()) return `${where}: type`
    if (!sameBytes(x.getArray(), y.getArray())) return `${where}: values`
  }
  return null
}
/** a vertex buffer whose stride isn't one vertex of its attributes (three would make those attributes interleaved) */
function paddedStride(glb) {
  const len = glb.readUInt32LE(12)
  const json = JSON.parse(glb.subarray(20, 20 + len).toString('utf8'))
  const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 }
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }
  for (const a of json.accessors ?? []) {
    const view = json.bufferViews?.[a.bufferView]
    if (!view?.byteStride) continue
    const one = size[a.type] * bytes[a.componentType]
    if (view.byteStride !== one) return `accessor ${a.name ?? ''} ${a.type} stride ${view.byteStride} for ${one}`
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
  const keep = async (why, quiet) => {
    if (OUT) await writeFile(out, src)
    total.kept++
    total.raw1 += src.length
    total.gz1 += gzipSync(src).length
    // (in the build only the ones that failed the check are named: most of the rest are pictures with a little geometry)
    if (!quiet || !DIST || EACH) console.log(`meshopt-models: ${basename(file)} left as it was (${why})`)
  }
  const gz0 = gzipSync(src).length
  total.raw0 += src.length
  total.gz0 += gz0
  const doc = await io.readBinary(new Uint8Array(src))
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) { await keep('already meshopt', true); continue }
  if (!walk(doc).length) { await keep('no geometry', true); continue }
  doc.createExtension(MeshoptInOrder).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  const bin = Buffer.from(await io.writeBinary(doc))
  const back = await io.readBinary(new Uint8Array(bin))
  const original = await io.readBinary(new Uint8Array(src))
  const wrong = differs(original, back) ?? paddedStride(bin)
  if (wrong) { await keep(`check failed: ${wrong}`); continue }
  const gz1 = gzipSync(bin).length
  if (gz1 >= gz0) { await keep(`no smaller gzipped: ${kb(gz0)} → ${kb(gz1)}`, true); continue }
  await writeFile(out, bin)
  total.done++
  total.raw1 += bin.length
  total.gz1 += gz1
  if (!DIST || EACH) console.log(`meshopt-models: ${basename(file)} ${kb(src.length)} → ${kb(bin.length)} (gzipped ${kb(gz0)} → ${kb(gz1)})`)
}
const mb = (n) => `${(n / 1048576).toFixed(2)} MB`
console.log(`meshopt-models: ${total.done} of ${files.length} models compressed${total.kept ? `, ${total.kept} left` : ''}: ${mb(total.raw0)} → ${mb(total.raw1)}, gzipped ${mb(total.gz0)} → ${mb(total.gz1)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
