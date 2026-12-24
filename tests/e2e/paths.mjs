// The customers' ways through the shop, checked in a browser: the shop is set up and opened as in flow.mjs, then every few tenths of a
// second each customer who's walking (in, out, to the toilet or the fridge, back) is tested where they are: nothing solid round them at
// knee and at chest height (rays out to their body's reach), and nothing under their feet but the floor. Each clash is reported once per
// customer and place, with what they walked into.
//
//   npm run dev          (in another terminal)
//   node tests/e2e/paths.mjs [url]        (WATCH=<ms> how long to watch, default 120000; SHOT=<dir> pictures of each clash; WC=<rate> more toilet trips)
import { chromium } from 'playwright-core'
import { cutHot } from './shop.mjs'
import { toOpeningHours } from './hours.mjs'

const URL = process.argv[2] ?? 'http://localhost:5173/GrilledFishBusiness/'
const WATCH = Number(process.env.WATCH ?? 120000)
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } })
// (the dev server's hot updates kept from the page: shop.mjs's cutHot, item 1312)
await cutHot(ctx)
const page = await ctx.newPage()
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

// (the game's logic at the low tier: software GL draws the high one at a frame a second, and the customers' clock runs by the frame)
await page.goto(URL + (URL.includes('?') ? '&' : '?') + (process.env.Q ? `q=${process.env.Q}` : 'q=low'), { timeout: 60000 })
await page.waitForTimeout(5000)
if (await page.locator('.welcome-go').count()) await page.locator('.welcome-go').click()
await page.waitForTimeout(2500)
// (the game opens on the overview: over to the grill's view, where the ingredients are)
await page.locator('.view-reset').click({ timeout: 45000 })
await page.locator('.view-menu button', { hasText: '火烤灶台' }).first().click()
await page.locator('.fridge-toggle').waitFor({ timeout: 45000 })
await page.locator('.fridge-toggle').click({ timeout: 60000 })
await page.waitForTimeout(500)
await page.locator('.tally-restock.is-full').click()
await page.locator('.fridge-toggle').click()
await page.locator('.money-chip').click()
await page.waitForTimeout(200)
await page.locator('.ofc-tabs [data-tab=staff]').click()
await page.waitForTimeout(200)
const hire = page.locator('.ofc-role.is-chef').locator('.ofc-person:not(.is-hired) button').first()
if (await hire.count()) await hire.click()
await page.locator('.ofc-tabs [data-tab=book]').click()
await page.waitForTimeout(200)
await page.locator('.nb-views [data-view=chef]').click()
// (the chef's buttons only while there's one to take on (shop.mjs's openShop does the same): gone, the check stopped here)
if (await page.locator('.nb-chef-acts button').count()) await page.locator('.nb-chef-acts button').nth(0).click()
await page.waitForTimeout(900)
await page.locator('.ofc-tabs [data-tab=book]').click(); await page.locator('.nb-views [data-view=off]').click()
const publish = page.locator('.rcp .rcp-put:not([disabled])')
for (let guard = 0; guard < 60 && (await publish.count()); guard++) { await publish.first().click(); await page.waitForTimeout(50) }
await page.locator('.office .panel-x').click()
// (only in the shop's hours, 16:30 to 04:30: the clock moved on to them)
await toOpeningHours(page)
await page.locator('.ai-toggle').click()
// (thirstier and readier for the toilet than usual, so the side trips are walked while we watch)
await page.evaluate((wc) => { window.__drinkRate = 0.08; if (wc) window.__wcRate = wc }, Number(process.env.WC ?? 0))

const clashes = new Map()
let samples = 0
/** where each customer sat: their own stool, which they're meant to touch getting on and off */
const sitAt = new Map()
for (let t = 0; t < WATCH; t += 300) {
  await page.waitForTimeout(300)
  const found = await page.evaluate(async () => {
    // (the page's own three (dev: __THREE): a dev server with a cache folder of its own (a second one's) has no .vite/deps; the import threw and nothing was counted)
    const THREE = window.__THREE ?? await import('/node_modules/.vite/deps/three.js')
    const groups = window.__guestGroups?.current, shown = window.__shown?.current
    if (!groups || !shown) return { list: [], walking: 0 }
    const scene = window.__scene
    // (batched meshes don't take rays in the game; for the test they do, and every face counts from either side)
    const restore = []
    scene.traverse((o) => {
      if (!o.isMesh) return
      if (o.raycast !== THREE.Mesh.prototype.raycast && !o.isInstancedMesh && !o.isSkinnedMesh) { restore.push([o, 'raycast', o.raycast]); o.raycast = THREE.Mesh.prototype.raycast }
      // (the room's merged meshes let go of their UVs, normals and colours once they're on the graphics card (scene/WorldBatch): a ray through
      // one read its UVs and threw (item 587, the Tester's); a ray tests the triangles by their points alone, so those are put aside for the look)
      for (const k of ['uv', 'normal', 'color']) { const a = o.geometry?.attributes?.[k]; if (a && !a.array) { restore.push([o.geometry.attributes, k, a]); delete o.geometry.attributes[k] } }
      const m = o.material
      if (m && !Array.isArray(m) && m.side !== THREE.DoubleSide) { restore.push([m, 'side', m.side]); m.side = THREE.DoubleSide }
    })
    const people = new Set([...groups.values()])
    // (the people: customers, the boss, the staff (their figures marked by their job), who pass one another as people do)
    const isPerson = (o) => { for (let p = o; p; p = p.parent) if (people.has(p) || p.userData?.staffRole || /^(Boss|guest|staff)/i.test(p.name)) return true; return false }
    const ignore = (o) => {
      const m = o.material
      if (!o.visible || !m || m.visible === false || (m.transparent && m.opacity < 0.3) || m.colorWrite === false) return true
      for (let p = o; p; p = p.parent) { if (!p.visible) return true; if (p.userData?.editHandle || p.userData?.fade || /noren|curtain|edit-gizmo|look-/i.test(p.name)) return true }
      // (the ink lines' hulls by their material too (a uWidth to push them out by): merged into the room's meshes (scene/WorldBatch) they're
      // named world-batch, no longer *_outline, and a hull's a line's width fatter than its piece: every customer brushing past a stool or a
      // bench ran into its line (item 588: 4 clashes before the merge, 53 to 165 after))
      return isPerson(o) || o.isSprite || o.isLine || o.isPoints || /outline|Shadow|shadow/.test(o.name) || m.type === 'ShadowMaterial' || !!m.uniforms?.uWidth
    }
    const ray = new THREE.Raycaster()
    ray.camera = window.__cam
    const out = []
    let walking = 0
    const seats = []
    for (const s of shown) {
      if (s.phase === 'sit') { const g = groups.get(s.id); if (g) seats.push([s.id, g.getWorldPosition(new THREE.Vector3()).toArray()]) }
      if (s.phase === 'sit' || s.phase === 'wcIn') continue
      walking++
      const g = groups.get(s.id)
      if (!g || !g.visible) continue
      const p = g.getWorldPosition(new THREE.Vector3())
      // (their own size: the body's height and its girth, measured; the rays reach out to the body's edge)
      // (as they stand now, every point of them posed (precise): a skinned figure's own box is worked out once and kept, and a customer's was
      // left 14 m off where they'd come from; their reach out of that was 1.5 to 3.6 m, and every one of them ran into all round them, item 588)
      const bb = new THREE.Box3().setFromObject(g, true), bs = bb.getSize(new THREE.Vector3())
      const reach = Math.min(bs.x, bs.z) * 0.32
      for (const h of [0.3, 0.6]) {
        const from = new THREE.Vector3(p.x, bb.min.y + bs.y * h, p.z)
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2
          ray.set(from, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)))
          ray.far = reach
          const hit = ray.intersectObjects(scene.children, true).find((x) => !ignore(x.object))
          if (hit) {
            let o = hit.object, names = []
            for (let i = 0; i < 4 && o; i++) { if (o.name) names.push(o.name); o = o.parent }
            const b = new THREE.Box3().setFromObject(hit.object), sz = b.getSize(new THREE.Vector3())
            const col = hit.object.material?.color ? '#' + hit.object.material.color.getHexString() : ''
            const mid = b.getCenter(new THREE.Vector3())
            out.push({ id: s.id, phase: s.phase, at: p.toArray().map((x) => +x.toFixed(2)), h, dist: +hit.distance.toFixed(3), mid: [mid.x, mid.z], body: bs.toArray().map((x) => +x.toFixed(2)), reach: +reach.toFixed(2),
              what: (names.join('<') || hit.object.type) + ` ${col} ${hit.object.material?.map ? 'tex' : ''} [${sz.toArray().map((x) => x.toFixed(2))}]` })
            break
          }
        }
      }
    }
    for (const [o, k, v] of restore) o[k] = v
    return { list: out, walking, seats }
  })
  samples += found.walking ?? 0
  for (const [id, at] of found.seats ?? []) sitAt.set(id, at)
  for (const c of found.list) {
    const key = `${c.id}|${c.what}|${Math.round(c.at[0] * 2)},${Math.round(c.at[2] * 2)}`
    if (!clashes.has(key)) clashes.set(key, c)
  }
}
await browser.close()
const list = [...clashes.values()].filter((c) => {
  const at = sitAt.get(c.id)
  return !(at && c.mid && Math.hypot(at[0] - c.mid[0], at[2] - c.mid[1]) < 0.35)
})
// (grouped by what was walked into)
const by = new Map()
for (const c of list) { const k = c.what; by.set(k, [...(by.get(k) ?? []), c]) }
for (const [what, cs] of by) console.log(`✗ ${cs.length}× into ${what}: e.g. guest ${cs[0].id} (${cs[0].phase}) at ${cs[0].at.join(', ')}, height ${cs[0].h}, body ${cs[0].body.join('x')}, reach ${cs[0].reach}, hit at ${cs[0].dist}, sat ${JSON.stringify(sitAt.get(cs[0].id)?.map((x) => +x.toFixed(2)))}`)
for (const e of errors) console.log('page error: ' + e)
// (and it says how much walking it saw: no clashes means nothing unless someone walked while it watched)
console.log(`\n${samples} walking samples; ` + (list.length ? `${list.length} clashes` : 'no clashes'))
if (samples < 20) console.log('✗ too little walking seen to judge: watch longer (WATCH)')
