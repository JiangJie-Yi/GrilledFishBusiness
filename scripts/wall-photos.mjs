// The photographs and the signed boards on the wall by the way in, made again from the game as it is now (item 1880): after the staff's clothes, their
// faces or the shop have changed. With the dev server up:
//   node scripts/wall-photos.mjs <work folder> [http://localhost:5173/GrilledFishBusiness/]
// 1. out of the page: every face's sheet (scene/people/faceSheet.ts paints them on canvases) and the whole shop as a .glb (developer mode's own export)
// 2. Blender: blender/wallphotos.py takes the photographs (about eight minutes; ONLY=toast,cat takes just those)
// 3. blender/wallpieces.py prints them and writes the signed boards; blender/wallvisitors.py what hangs round them; blender/wallnotes.py the cork board's
//    notes (scripts/wall-print.ps1 sets what's in type for both): public/textures/wall/*.webp
// DUMP=1 stops after the first; MAKE=1 leaves the first out (its files there already). BLENDER=<folder of blender.exe>.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { boot } from '../tests/e2e/shop.mjs'

const work = path.resolve(process.argv[2] ?? ''), base = process.argv[3] ?? 'http://localhost:5173/GrilledFishBusiness/'
if (!process.argv[2]) { console.log('node scripts/wall-photos.mjs <work folder> [address]'); process.exit(1) }
const project = path.resolve(import.meta.dirname, '..'), blender = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.2'
fs.mkdirSync(path.join(work, 'faces'), { recursive: true })

if (!process.env.MAKE) {
  const { browser, page } = await boot({ width: 1280, height: 800, url: `${base}?pace=0&q=high` })
  await page.waitForFunction(() => !!window.__scene?.getObjectByName('wall-signs'), null, { timeout: 120000 })
  await page.waitForTimeout(4000)
  const faces = await page.evaluate(async () => {
    const F = await import('/src/scene/people/faceSheet.ts'), out = {}
    for (const kind of ['boss', 'male', 'female']) for (let n = 0; n < F.LOOKS[kind].length; n++) out[`crew_${kind}_${n}`] = F.crewFaceSheet(kind, n).image.toDataURL()
    for (const kind of ['male', 'female', 'elder', 'kid']) for (let n = 0; n < F.LOOKS[kind].length; n++) out[`guest_${kind}_${n}`] = F.guestFaceStrip(kind, n).toDataURL()
    return out
  })
  for (const [k, u] of Object.entries(faces)) fs.writeFileSync(path.join(work, 'faces', `${k}.png`), Buffer.from(u.split(',')[1], 'base64'))
  const saved = page.waitForEvent('download', { timeout: 240000 })
  await page.evaluate(async () => {
    const M = await import('/src/shops/grill/editor/exportModel.ts')
    M.setExportShop({ scene: window.__scene, gl: window.__gl })
    await M.exportShop()
  })
  await (await saved).saveAs(path.join(work, 'shop.glb'))
  fs.rmSync(path.join(work, 'shop.blend'), { force: true })
  await browser.close()
  console.log(`${Object.keys(faces).length} face sheets, the shop ${(fs.statSync(path.join(work, 'shop.glb')).size / 1048576).toFixed(0)} MB`)
}
if (process.env.DUMP) process.exit(0)
const run = (exe, args) => { const r = spawnSync(exe, args, { stdio: 'inherit' }); if (r.status) process.exit(r.status) }
run(`${blender}/blender.exe`, ['-b', '--factory-startup', '--python', `${project}/blender/wallphotos.py`, '--', project, work, process.env.ONLY ?? 'all'])
const python = `${blender}/${path.basename(blender).split(' ').pop()}/python/bin/python.exe`
run(python, ['-X', 'utf8', `${project}/blender/wallpieces.py`, project, work, 'all'])
run('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', `${project}/scripts/wall-print.ps1`, work])
run(python, ['-X', 'utf8', `${project}/blender/wallvisitors.py`, project, work, work, 'all'])
run(python, ['-X', 'utf8', `${project}/blender/wallnotes.py`, project, work, work, 'all'])
