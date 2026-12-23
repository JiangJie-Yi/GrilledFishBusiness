// public/favicon.svg drawn at 16, 32 and 48 px into public/favicon.ico (item 1873): node scripts/favicon.mjs
// (an .ico is a list of pictures, each a PNG here: what every browser since IE 11 reads)
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const at = (p) => new URL(`../public/${p}`, import.meta.url)
const svg = readFileSync(at('favicon.svg'))
const sizes = [16, 32, 48]
const pngs = await Promise.all(sizes.map((n) => sharp(svg, { density: 72 * 8 }).resize(n, n).png().toBuffer()))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let from = head.length
sizes.forEach((n, i) => {
  const o = 6 + 16 * i
  head[o] = n
  head[o + 1] = n
  head.writeUInt16LE(1, o + 4)
  head.writeUInt16LE(32, o + 6)
  head.writeUInt32LE(pngs[i].length, o + 8)
  head.writeUInt32LE(from, o + 12)
  from += pngs[i].length
})
writeFileSync(at('favicon.ico'), Buffer.concat([head, ...pngs]))
console.log(`favicon.ico ${from} bytes`)
