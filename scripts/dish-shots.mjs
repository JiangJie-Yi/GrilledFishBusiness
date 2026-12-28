// The menu's pictures of its dishes (item 1861): every dish set on its plate by the game's own parts and photographed (scripts/dishshots/studio.tsx,
// in headless Chrome), put together as two sheets, and where each is on them written into src/ui/art/dishSheet.ts (drawn by ui/art/DishArt).
// Run it after a food's, a plate's or a garnish's model is made again, or a dish is added to the menu.
//
//   node scripts/dish-shots.mjs              (a dev server of its own; or BASE=http://localhost:5173/GrilledFishBusiness/)
//   ONLY=Saury,Omurice PREVIEW=shots/x.png   (only look: these, each seasoning on them, on paper; nothing else written)
//
// public/food/dishes.webp: each dish cut out, on its plate, with its plate's shadow. public/food/dabs.webp: what a seasoning puts on it (the shine of
// soy, miso's smears, a dusting), half as fine, laid over it; for the seasonings that suit it (game/kitchen/taste's PAIRING). A wedge of lemon, a thing
// on its plate, is as fine as the dish: on the first sheet, after the dishes.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = process.env.PORT ?? '5409'
const ONLY = process.env.ONLY?.split(','), PREVIEW = process.env.PREVIEW
/** how many across each sheet; a seasoning that suits a food more than this (PAIRING; the kitchen's own ideas: game/kitchen/research) has its layer;
 * how hard each sheet's pressed (item 2024, five more dishes: 68 and 50 before, 547 KB of the 500 the two may come to (tests/dish-art); blown up to four times, side by side,
 * no difference) */
const COLS = 8, DAB_COLS = 18, SUITS = 5, QUALITY = 64, DAB_QUALITY = 46

let server
if (!process.env.BASE) {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...(process.env.CONFIG ? ['--config', process.env.CONFIG] : ['--port', PORT, '--strictPort'])], { cwd: ROOT, stdio: 'ignore' })
  process.on('exit', () => server.kill())
}
const base = process.env.BASE ?? `http://127.0.0.1:${PORT}/GrilledFishBusiness/`
for (let i = 0; i < 80; i++) { if (await fetch(base).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 500)) }

const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 800, height: 620 } })
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)))
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)) })
await page.goto(new URL('/scripts/dishshots/index.html', base).href, { timeout: 60000 })
await page.waitForFunction(() => window.__studio, null, { timeout: 120000 })
const { ids, w, h, suits } = await page.evaluate(() => { const { ids, w, h, suits } = window.__studio; return { ids, w, h, suits } })
const take = async (id, of) => {
  const s = await page.evaluate(([id, of]) => window.__studio.shoot(id, of), [id, of])
  return { id, base: Buffer.from(s.base, 'base64'), dabs: Object.fromEntries(Object.entries(s.dabs).map(([k, v]) => [k, Buffer.from(v, 'base64')])) }
}
// (once over first: a picture its material waits for may not be up yet the first time it's drawn)
for (const id of ONLY ?? ids) await page.evaluate((id) => window.__studio.shoot(id, []), id)

const raw = (width, height) => ({ raw: { width, height, channels: 4 } })
if (PREVIEW) {
  const rows = [], keys = process.env.KEYS === undefined ? ['salt', 'soy', 'miso', 'lemon', 'yuzu', 'shichimi', 'peanut', 'milk'] : process.env.KEYS.split(',').filter(Boolean)
  for (const id of ONLY ?? ids) {
    const s = await take(id, keys)
    rows.push([s.base])
    for (const k of keys) if (s.dabs[k]) rows.at(-1).push(await sharp(s.base, raw(w, h)).composite([{ input: await sharp(s.dabs[k], k === 'lemon' ? raw(w, h) : raw(w / 2, h / 2)).resize(w, h).png().toBuffer() }]).raw().toBuffer())
  }
  const across = Number(process.env.ACROSS ?? 9), cells = rows.flat().length === rows.length ? rows.flat().map((c, i) => [c, i % across, (i / across) | 0]) : rows.flatMap((r, y) => r.map((c, x) => [c, x, y]))
  const X = Math.max(...cells.map((c) => c[1])) + 1, Y = Math.max(...cells.map((c) => c[2])) + 1
  await sharp({ create: { width: X * w, height: Y * h, channels: 4, background: '#f6eedd' } })
    .composite(await Promise.all(cells.map(async ([c, x, y]) => ({ input: await sharp(c, raw(w, h)).png().toBuffer(), left: x * w, top: y * h })))).flatten().toFile(PREVIEW)
  console.log(`looked at ${rows.length}, in ${PREVIEW}`)
} else {
  const shots = []
  for (const id of ids) shots.push(await take(id, (suits[id] ?? []).filter(([, v]) => v > SUITS).map(([k]) => k)))
  const sheet = async (cells, cols, cw, ch, file, quality) => {
    const rows = Math.ceil(cells.length / cols), all = Buffer.alloc(cols * cw * rows * ch * 4)
    cells.forEach((c, n) => { for (let y = 0; y < ch; y++) c.copy(all, ((Math.floor(n / cols) * ch + y) * cols * cw + (n % cols) * cw) * 4, y * cw * 4, (y + 1) * cw * 4) })
    // (KEEP=a folder: each sheet unpressed there too)
    if (process.env.KEEP) await sharp(all, raw(cols * cw, rows * ch)).png().toFile(path.join(process.env.KEEP, `${file}.png`))
    const out = await sharp(all, raw(cols * cw, rows * ch)).webp({ quality, alphaQuality: quality + 8, effort: 6, smartSubsample: true }).toBuffer()
    fs.writeFileSync(path.join(ROOT, 'public/food', file), out)
    console.log(`${file}: ${cells.length} in ${cols * cw} x ${rows * ch}, ${(out.length / 1024).toFixed(0)} KB`)
    return { rows, v: createHash('sha1').update(out).digest('hex').slice(0, 8) }
  }
  const every = shots.flatMap((s) => Object.entries(s.dabs).map(([k, b]) => ({ id: s.id, k, b }))), layers = every.filter((l) => l.k !== 'lemon'), wedges = every.filter((l) => l.k === 'lemon')
  const a = await sheet([...shots.map((s) => s.base), ...wedges.map((l) => l.b)], COLS, w, h, 'dishes.webp', QUALITY)
  const b = await sheet(layers.map((l) => l.b), DAB_COLS, w / 2, h / 2, 'dabs.webp', DAB_QUALITY)
  const at = {}
  layers.forEach((l, n) => { (at[l.id] ??= []).push(`${l.k}: ${n}`) })
  fs.writeFileSync(path.join(ROOT, 'src/ui/art/dishSheet.ts'), `// Where each dish is on the sheet of the menu's pictures, and each seasoning's layer for it on theirs (item 1861). Written by
// scripts/dish-shots.mjs: run it again rather than change this.
import type { Seasoning } from '@/data/recipes'

export const DISH_SHEET = { file: 'food/dishes.webp?v=${a.v}', cols: ${COLS}, rows: ${a.rows} }
export const DAB_SHEET = { file: 'food/dabs.webp?v=${b.v}', cols: ${DAB_COLS}, rows: ${b.rows} }
/** the dishes in the order they are on it, row by row */
export const DISH_ORDER: readonly string[] = [
  ${ids.map((id) => `'${id}'`).join(', ').replace(/(.{100,130}?, )/g, '$1\n  ').replace(/ \n/g, '\n')},
]
/** those that suit a wedge of lemon: it's on the dishes' own sheet, as big as they are */
export const LEMON_AT: Readonly<Record<string, number>> = { ${wedges.map((l, n) => `${l.id}: ${ids.length + n}`).join(', ')} }
export const DAB_AT: Readonly<Record<string, Partial<Record<Seasoning, number>>>> = {
${Object.entries(at).map(([id, l]) => `  ${id}: { ${l.join(', ')} },`).join('\n')}
}
`)
}
await browser.close()
server?.kill()
process.exit(0)
