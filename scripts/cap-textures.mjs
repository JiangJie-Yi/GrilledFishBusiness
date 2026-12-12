// The pictures in public/ no larger than the game draws them (item 1527): each one in CAPS brought within its cap (fitted inside a cap-pixel
// square, its sides in proportion; sharp's lanczos3) and saved as the same kind of picture. In a model only that picture's bytes change: the
// buffer views laid out again round it in their own order, their offsets in the JSON with them, every other byte as it was (its meshes,
// their layout, materials, names, animations untouched; as scripts/bake-cat-coats.mjs and blender/shrink_textures.py repack, this for the
// WebP and JPEG pictures that one leaves). A picture already within its cap is left as it is, so it's run again as it is after one of these
// models' Blender scripts is run again (their pictures made at the larger size there).
//
//   node scripts/cap-textures.mjs           every one in CAPS
//   node scripts/cap-textures.mjs --dry     only listed: which pictures, how large, how large they'd be
//
// Two kinds of cap:
// - 1024: the game never draws a picture larger (scene/render/textureCap: before it's first sent to the graphics card a larger one is drawn
//   into a 1024 canvas, 512 on a Mac, a laptop on its battery or a lower tier); only those it's told may be twice that (`capScale`: the stone
//   steps' two pages, floors.tsx's pavingOf; the sake bottles', Decor.tsx) are left out. The rest of a larger picture was only downloaded and
//   decoded: the same on the screen at every tier, smaller to download, and the build's KTX2 of it (scripts/ktx2-models.mjs) a quarter.
// - the owner's (item 1519's 「256、512」): a small piece's picture by how large it is, 512 under 30 cm, 256 under 10 (all the pieces drawn
//   with it together, as the game sizes them); each looked at before and after at the game's nearest zoom (tests/e2e/_tex1527close.mjs,
//   outside git). Left at their size: the bar's walnut swatches (tiny in their model, but the drawers' wood: barTableware's BarPiece), the
//   stools (33 cm as they're drawn, PEOPLE_SCALE), the shop's own cat (0.30 tall), the till's models (its red book among them: item 1413's
//   till), and the shrine vases' flower cards (shrine.tsx: no smaller levels and cut out at half their alpha, for their stems and leaves
//   two or three pixels wide; at half the size they'd fall under the cut and break up, as the willow's did, item 57).
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

/** `file` under public/; `only`: the pictures (a model's, by its image's name) taken, all of them without it; `cap` the most pixels a side */
export const CAPS = [
  // (1024: drawn at 1024 at the most)
  { file: 'models/komodaru.glb', cap: 1024 },
  { file: 'models/kamidana.glb', only: /^KamiAtlasColor$/, cap: 1024 },
  { file: 'models/luckyCat2.glb', cap: 1024 },
  { file: 'models/luckyCat3.glb', cap: 1024 },
  { file: 'textures/keyaki_top.jpg', cap: 1024 },
  { file: 'textures/wainscot_boards.jpg', cap: 1024 },
  // (the owner's, by size: under 10 cm: the shrine's offering stand, its oranges, its dark hinoki, the sake flask's label; a knife's horn bolster; the rice paddle)
  { file: 'models/sanbo.glb', only: /^sanbo_hinoki(_n)?$/, cap: 256 },
  { file: 'models/kamidana.glb', only: /^(KamiOrangeColor|KamiOrangeNormal|hinokiDark|KamiFlaskLabel)$/, cap: 256 },
  { file: 'models/knives.glb', only: /^knife_horn$/, cap: 256 },
  { file: 'models/sideBowls.glb', only: /^T_ShamojiWood$/, cap: 256 },
]

const ROOT = resolve(import.meta.dirname, '..', 'public')
const dry = process.argv.includes('--dry')
const fit = (w, h, cap) => { const k = Math.min(1, cap / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))] }

/** whether a WebP is lossless (its image chunk VP8L; a lossy one's VP8, its alpha in an ALPH chunk beside it) */
function lossless(b) {
  for (let at = 12; at + 8 <= b.length; at += 8 + ((b.readUInt32LE(at + 4) + 1) & ~1)) {
    const cc = b.toString('latin1', at, at + 4)
    if (cc === 'VP8L') return true
    if (cc === 'VP8 ') return false
  }
  return false
}
/** the picture at w x h, raw: colour and alpha each made smaller on their own (sharp's resize weighs the colour by the alpha, which turns
 * the colour under a transparent pixel black; the vases' cards had their own colour there round each card, two pixels out, and filtered
 * with it at their edges: kept, or each card took a dark rim) */
async function smaller(bytes, w, h) {
  const m = await sharp(bytes).metadata()
  const rs = async (s) => (await s.resize(w, h, { kernel: 'lanczos3', fit: 'fill' }).raw().toBuffer({ resolveWithObject: true }))
  const col = await rs(sharp(bytes).removeAlpha())
  if (!m.hasAlpha) return { raw: col.data, channels: col.info.channels }
  const al = await rs(sharp(bytes).extractChannel(m.channels - 1)), c = col.info.channels, n = c + 1
  const raw = Buffer.alloc(w * h * n)
  for (let p = 0; p < w * h; p++) { for (let k = 0; k < c; k++) raw[p * n + k] = col.data[p * c + k]; raw[p * n + c] = al.data[p] }
  return { raw, channels: n }
}
/** how near a picture's pixels are to the one it was made from (dB: 40 and over, the difference not to be seen): with an alpha, its alpha
 * everywhere and its colour where it isn't transparent */
function psnr(ref, rc, got, gc) {
  const px = ref.length / rc, n = Math.min(rc, gc), alpha = rc === 4 && gc === 4
  let e = 0, terms = 0
  for (let p = 0; p < px; p++) for (let c = 0; c < n; c++) {
    if (alpha && c < 3 && !ref[p * 4 + 3]) continue
    const d = ref[p * rc + c] - got[p * gc + c]
    e += d * d; terms++
  }
  return e ? 10 * Math.log10((255 * 255) / (e / terms)) : Infinity
}
/** the picture made smaller, as the same kind (a lossless one lossless): at the lowest quality that keeps it NEAR the smaller picture
 * itself, but never more bytes than it had at its full size (then the finest that has no more: the models' were saved at their own
 * qualities, some low; and a lossy WebP's colour is at half its size each way, so a normal map's fine bumps or a print's coloured edges
 * don't come nearer at any quality, only larger) */
const QUALITIES = [50, 60, 70, 75, 80, 85, 90, 95], NEAR = 40
async function shrink(bytes, mime, w, h) {
  const { raw, channels } = await smaller(bytes, w, h)
  const at = () => sharp(raw, { raw: { width: w, height: h, channels } })
  if (mime === 'image/png') return { out: await at().png({ compressionLevel: 9 }).toBuffer(), q: 'png', db: Infinity }
  if (mime === 'image/webp' && lossless(bytes)) return { out: await at().webp({ lossless: true, effort: 6 }).toBuffer(), q: 'lossless', db: Infinity }
  if (mime !== 'image/webp' && mime !== 'image/jpeg') throw new Error(`no encoder for ${mime}`)
  const tries = []
  for (const q of QUALITIES) {
    const out = await (mime === 'image/webp' ? at().webp({ quality: q, effort: 6, alphaQuality: 100, smartSubsample: true }) : at().jpeg({ quality: q, mozjpeg: true })).toBuffer()
    const back = await sharp(out).raw().toBuffer({ resolveWithObject: true })
    tries.push({ out, q, db: psnr(raw, channels, back.data, back.info.channels) })
    if (tries.at(-1).db >= NEAR) break
  }
  const near = tries.at(-1)
  return near.out.length <= bytes.length ? near : ([...tries].reverse().find((t) => t.out.length <= bytes.length) ?? tries[0])
}

const GLB = 0x46546c67, JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942
const pad4 = (n) => (n + 3) & ~3
/** a .glb's two chunks: its JSON and its binary */
function readGlb(b) {
  if (b.readUInt32LE(0) !== GLB || b.readUInt32LE(4) !== 2 || b.readUInt32LE(16) !== JSON_CHUNK) throw new Error('not a glTF 2 binary')
  const jl = b.readUInt32LE(12), at = 20 + jl
  if (b.readUInt32LE(at + 4) !== BIN_CHUNK) throw new Error('no binary chunk')
  return { json: JSON.parse(b.subarray(20, at).toString('utf8')), bin: b.subarray(at + 8, at + 8 + b.readUInt32LE(at)) }
}
/** the .glb again, some views' bytes in `swap` (view index -> bytes) in their places: the views laid out in the order they were, each at a
 * multiple of 4, every other byte as it was */
function writeGlb(json, bin, swap) {
  if (json.buffers?.length !== 1 || json.buffers[0].uri !== undefined) throw new Error('not one embedded buffer')
  const order = json.bufferViews.map((v, i) => i).sort((a, b) => (json.bufferViews[a].byteOffset ?? 0) - (json.bufferViews[b].byteOffset ?? 0))
  const parts = []
  let off = 0, was = 0
  for (const i of order) {
    const v = json.bufferViews[i], from = v.byteOffset ?? 0
    if (from < was) throw new Error('buffer views overlap')
    was = from + v.byteLength
    const bytes = swap.get(i) ?? bin.subarray(from, from + v.byteLength)
    const pad = pad4(off) - off
    if (pad) { parts.push(Buffer.alloc(pad)); off += pad }
    if (off || v.byteOffset !== undefined) v.byteOffset = off
    v.byteLength = bytes.length
    parts.push(Buffer.from(bytes))
    off += bytes.length
  }
  if (pad4(off) > off) parts.push(Buffer.alloc(pad4(off) - off))
  const binOut = Buffer.concat(parts)
  json.buffers[0].byteLength = binOut.length
  const j0 = Buffer.from(JSON.stringify(json), 'utf8')
  const j = Buffer.concat([j0, Buffer.alloc(pad4(j0.length) - j0.length, 0x20)])
  const head = Buffer.alloc(20)
  head.writeUInt32LE(GLB, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + j.length + 8 + binOut.length, 8)
  head.writeUInt32LE(j.length, 12); head.writeUInt32LE(JSON_CHUNK, 16)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(binOut.length, 0); bh.writeUInt32LE(BIN_CHUNK, 4)
  return Buffer.concat([head, j, bh, binOut])
}

const groups = new Map()
for (const c of CAPS) groups.set(c.file, [...(groups.get(c.file) ?? []), c])
let was = 0, now = 0
const line = (what, w0, h0, b0, w, h, r) =>
  console.log(`${what}: ${w0}x${h0} ${(b0 / 1024).toFixed(0)} KB -> ${w}x${h} ${(r.out.length / 1024).toFixed(0)} KB (q ${r.q}, ${r.db.toFixed(1)} dB)`)
for (const [file, caps] of groups) {
  const path = join(ROOT, file), bytes = await readFile(path)
  if (file.endsWith('.glb')) {
    const { json, bin } = readGlb(bytes)
    const swap = new Map()
    for (const [i, img] of (json.images ?? []).entries()) {
      const c = caps.find((x) => !x.only || x.only.test(img.name ?? ''))
      if (!c || img.bufferView === undefined) continue
      const v = json.bufferViews[img.bufferView], pic = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
      const m = await sharp(pic).metadata()
      if (Math.max(m.width, m.height) <= c.cap) continue
      const [w, h] = fit(m.width, m.height, c.cap), r = await shrink(pic, img.mimeType, w, h)
      line(`${file} ${img.name}`, m.width, m.height, pic.length, w, h, r)
      was += pic.length; now += r.out.length
      swap.set(img.bufferView, r.out)
    }
    if (swap.size && !dry) await writeFile(path, writeGlb(json, bin, swap))
  } else {
    const m = await sharp(bytes).metadata(), cap = caps[0].cap
    if (Math.max(m.width, m.height) <= cap) continue
    const [w, h] = fit(m.width, m.height, cap), r = await shrink(bytes, `image/${m.format === 'jpg' ? 'jpeg' : m.format}`, w, h)
    line(file, m.width, m.height, bytes.length, w, h, r)
    was += bytes.length; now += r.out.length
    if (!dry) await writeFile(path, r.out)
  }
}
console.log(`${dry ? 'would be' : 'made'}: ${(was / 1024).toFixed(0)} -> ${(now / 1024).toFixed(0)} KB of pictures`)
