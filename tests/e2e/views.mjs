// Every view from the eye button, pictured from a fresh browser (nothing placed by hand): for checking each frames its part of the shop.
//   node tests/e2e/views.mjs [url]      OUT=<dir>  Q=<tier, default medium>
import { chromium } from 'playwright-core'
import { cutHot } from './shop.mjs'
import fs from 'node:fs'
const URL = process.argv[2] ?? 'http://localhost:5173/GrilledFishBusiness/'
// (pictures into shots/ by default, a folder git leaves alone (item 605, the owner's 「然後資料夾很多截圖，都清一下」: they piled up in the project's root))
const OUT = process.env.OUT ?? 'shots'
fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await (await browser.newContext({ viewport: { width: 1440, height: 860 } })).newPage()
// (the dev server's hot updates kept from the page: shop.mjs's cutHot, item 1312)
await cutHot(page)
await page.goto(URL + `?q=${process.env.Q ?? 'medium'}`, { timeout: 60000 })
await page.waitForTimeout(6000)
if (await page.locator('.welcome-go').count()) await page.locator('.welcome-go').click()
await page.waitForFunction(() => window.__scene && window.__scene.getObjectByName('BossFollow'), null, { timeout: 120000 })
await page.waitForTimeout(6000)
for (let i = 0; i < 9; i++) {
  if (!(await page.locator('.view-menu').count())) await page.click('.view-reset', { timeout: 30000 })
  await page.locator('.view-menu li button').nth(i).click({ timeout: 30000 })
  await page.waitForTimeout(9000)
  await page.mouse.move(5, 850)
  await page.screenshot({ path: `${OUT}/fview${i}.png` })
}
await browser.close()
console.log('views done')
