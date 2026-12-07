// The stand's third lucky cat (public/models/luckyCat3.glb) black and white like the shop's own cat, which was made after it (item 1275, the
// owner's 「斑紋要一致」 over the two of them, an arrow from the own cat to this one): the own cat's calico orange was turned black when it was
// baked (item 267, the owner's 「這隻招財貓換黑白色」, blender/ownluckycat.py); this one kept its orange. Here its picture's orange fur goes
// dark the same way (the black of the spots it had, 25, 25, 25: each patch one black), and the cream fur that faded into it fades into the
// dark instead; the gold of its coin, its bell and its collar's rim, the red of its collar and ears, the green of its bib, the pink of
// its pads and the black it had are kept. The rest of the file byte for byte, its binary chunk repacked (as scripts/bake-cat-coats.mjs does).
// Its picture decoded and encoded again (a JPEG, quality 0.92) by Chrome's canvas.
//
//   node scripts/black-calico-cat3.mjs [preview.png]
//
// Run once: its orange is gone after, a second run finds nothing to change but encodes the JPEG again. To run it afresh, take the model back
// to before item 1275 (git) first.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = 'public/models/luckyCat3.glb'
const PREVIEW = process.argv[2]

/** a .glb's two chunks: its JSON and its binary */
function readGlb(buf) {
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
  const binStart = 20 + jsonLen
  const binLen = buf.readUInt32LE(binStart)
  return { json, bin: buf.subarray(binStart + 8, binStart + 8 + binLen) }
}
/** the .glb again, its images' bytes in `replace` (image index -> bytes, a JPEG) in their places, every buffer view laid out afresh */
function writeGlb({ json, bin }, replace) {
  const views = json.bufferViews.map((v) => bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength))
  for (const [i, bytes] of replace) {
    const img = json.images[i]
    views[img.bufferView] = bytes
    img.mimeType = 'image/jpeg'
  }
  const parts = []
  let off = 0
  json.bufferViews.forEach((v, k) => {
    const pad = (4 - (off % 4)) % 4
    if (pad) { parts.push(Buffer.alloc(pad)); off += pad }
    v.byteOffset = off
    v.byteLength = views[k].length
    parts.push(Buffer.from(views[k]))
    off += views[k].length
  })
  const tail = (4 - (off % 4)) % 4
  if (tail) parts.push(Buffer.alloc(tail))
  const binOut = Buffer.concat(parts)
  json.buffers[0].byteLength = binOut.length
  let jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
  const jpad = (4 - (jsonBuf.length % 4)) % 4
  jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jpad, 0x20)])
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binOut.length, 8)
  const jh = Buffer.alloc(8); jh.writeUInt32LE(jsonBuf.length, 0); jh.writeUInt32LE(0x4e4f534a, 4)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(binOut.length, 0); bh.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, jh, jsonBuf, bh, binOut])
}

const glb = readGlb(readFileSync(FILE))
// (its colour's picture: the base colour of its one material)
const texIndex = glb.json.materials[0].pbrMetallicRoughness.baseColorTexture.index
const imgIndex = glb.json.textures[texIndex].source
const img = glb.json.images[imgIndex]
const view = glb.json.bufferViews[img.bufferView]
const bytes = glb.bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
const url = `data:${img.mimeType};base64,${Buffer.from(bytes).toString('base64')}`

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
const out = await page.evaluate(async (url) => {
  const im = new Image(); im.src = url; await im.decode()
  const W = im.width, H = im.height
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d'); g.drawImage(im, 0, 0)
  const data = g.getImageData(0, 0, W, H), d = data.data
  const N = W * H
  const hue = new Float32Array(N), sat = new Float32Array(N), val = new Float32Array(N)
  for (let p = 0; p < N; p++) {
    const r = d[p * 4] / 255, gg = d[p * 4 + 1] / 255, b = d[p * 4 + 2] / 255
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b)
    val[p] = mx; sat[p] = mx > 1e-4 ? (mx - mn) / mx : 0
    hue[p] = ((Math.atan2(Math.sqrt(3) * (gg - b), 2 * r - gg - b) * 180) / Math.PI + 360) % 360
  }
  // (what's kept whatever its hue: the gold (its coin, its bell, its collar's rim: hue 40 to 50, nearly full colour) and the red (its collar,
  // its ears: hue under 10, strong), each with the 3 texels round it, where they fade into the fur through the orange's hues)
  const keep = new Uint8Array(N)
  for (let p = 0; p < N; p++) {
    const gold = hue[p] >= 39 && hue[p] <= 52 && sat[p] > 0.75 && val[p] > 0.5
    const red = (hue[p] < 10 || hue[p] > 340) && sat[p] > 0.45 && val[p] > 0.5
    if (gold || red) keep[p] = 1
  }
  for (let pass = 0; pass < 3; pass++) {
    const was = keep.slice()
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = y * W + x
      if (was[p]) continue
      if ((x > 0 && was[p - 1]) || (x < W - 1 && was[p + 1]) || (y > 0 && was[p - W]) || (y < H - 1 && was[p + W])) keep[p] = 1
    }
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  // (the cream fur's own colour: what an orange texel fading into the fur is, but for its orange)
  const CREAM = [238 / 255, 238 / 255, 215 / 255]
  let turned = 0, partly = 0
  for (let p = 0; p < N; p++) {
    if (keep[p]) continue
    const h = hue[p], s = sat[p], v = val[p]
    // (the calico's orange: hue 15 to 38 (its own 28 to 30), full on from 17 to 37)
    const byHue = smooth(14, 17, h) * (1 - smooth(37, 39, h))
    if (byHue <= 0 || v < 0.06) continue
    // (how much of the texel is orange: none at the cream fur's colour (its saturation 0.1), all at the orange's own (0.78))
    const a = byHue * Math.min(1, Math.max(0, (s - 0.12) / 0.6))
    if (a <= 0) continue
    // (the dark it becomes: the black of the spot each orange patch had in it (25, 25, 25), so the two are one patch, no ring between them
    // where the orange darkened into the spot)
    const dark = 25 / 255
    // (where it fades into the fur: the fur's cream, as bright as the texel, under the dark)
    const k = Math.min(1, v / 0.93)
    for (let ch = 0; ch < 3; ch++) d[p * 4 + ch] = Math.round(255 * ((1 - a) * CREAM[ch] * k + a * dark))
    if (a >= 0.99) turned++; else partly++
  }
  g.putImageData(data, 0, 0)
  return { W, H, turned, partly, jpeg: c.toDataURL('image/jpeg', 0.92), png: c.toDataURL('image/png') }
}, url)
await browser.close()
console.log(`${FILE}: picture ${imgIndex} (${out.W} x ${out.H}): ${out.turned} texels turned dark, ${out.partly} partly (where they fade into the fur)`)
if (PREVIEW) writeFileSync(PREVIEW, Buffer.from(out.png.split(',')[1], 'base64'))
const jpeg = Buffer.from(out.jpeg.split(',')[1], 'base64')
// (DRY=1: the preview only, the model left as it is)
if (process.env.DRY === '1') console.log(`dry: ${FILE} not written (its picture would be ${bytes.length} -> ${jpeg.length} bytes)`)
else {
  writeFileSync(FILE, writeGlb(glb, [[imgIndex, jpeg]]))
  console.log(`written: ${FILE} (its picture ${bytes.length} -> ${jpeg.length} bytes)`)
}
