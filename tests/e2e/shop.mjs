// The checks' shared start (in git, for dayaudit.mjs and the rest): the game booted in headless Chrome on this machine's own graphics card
// (ANGLE on D3D11: software GL is a frame a second at the full quality), past the welcome; and the shop opened the usual way: the stock
// topped up, every job hired, the menu published, the clock put at `at` (minutes after midnight), auto on, and at x2 if asked. And a busy
// evening: the day's flow made a crowd (the shop's rating's pull up, every flow's gap short), kept so every 2 s.
// The page is kept from the dev server's hot updates (cutHot, item 1312): `boot({ hot: true })`, or HOT_UPDATES=1, for a probe of them.
//
//   import { boot, openShop, rush } from './shop.mjs'
//   const { browser, page } = await boot({ width: 1600, height: 900 })
//   await openShop(page, { x2: true, at: 16 * 60 + 35 })
import { chromium } from 'playwright-core'

/** (item 1312) The dev server's hot updates kept from a page (a context's: every page it opens; or a page's, before it's loaded): every
 * WebSocket it opens (vite's HMR socket; the game opens none of its own) answered here and never put through, so the page sees it open
 * and hears nothing. Other windows save in src/ all day, and each save hot-updated a check's page in the middle of its measuring: the
 * components changed made anew (what was hidden, all new), and 4 s on the dev-only sweep after a hot update (scene/render/gpuSweep.ts's
 * gpuSweep()) let go of every old copy (item 1310's first open run: 16,538 shapes let go of in 90 s, nearly all of them that); a module
 * with no hot boundary reloaded the page. `hot` true (or HOT_UPDATES=1) leaves them on: the probes of hot updates themselves
 * (_hmrblack, _hmrloops576, _hot337, _ctx249, _futonleft561 pass `hot: true`) */
export async function cutHot(at, hot = process.env.HOT_UPDATES === '1') {
  if (!hot) await at.routeWebSocket(() => true, () => {})
}

/** `before(page)`: done before the page is loaded (a model's request served by an older copy of it, for a shot of how it was); `hot`: the
 * dev server's hot updates left on (cutHot) */
export async function boot({ width = 1440, height = 860, url = process.env.URL ?? 'http://localhost:5173/GrilledFishBusiness/?pace=0', before, hot } = {}) {
  const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const context = await browser.newContext({ viewport: { width, height } })
  await cutHot(context, hot)
  const page = await context.newPage()
  // (the first day's guide (item 175) taken as done: its card at the foot of the screen would stand over what's clicked)
  await page.addInitScript(() => { try { localStorage.setItem('jgs-guide-1', 'done') } catch { /* (blocked) */ } })
  // (every file the page loads kept in its resource timings: rush() finds the game's modules there by name, and past the browser's own 250
  // (the customers' 92 pictures, item 377) the later ones, game/guests/flow.ts among them, were dropped)
  await page.addInitScript(() => performance.setResourceTimingBufferSize(20000))
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => console.log('ERR', e.message))
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 240)) })
  if (before) await before(page)
  await page.goto(url, { timeout: 60000 })
  await page.locator('.loading-screen').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {})
  await page.waitForTimeout(2500)
  if (await page.locator('.welcome-go').count()) await page.locator('.welcome-go').click().catch(() => {})
  await page.waitForTimeout(800)
  if (await page.locator('.unopened-hint').count()) {
    await page.locator('.unopened-hint').click().catch(() => {})
    await page.locator('.welcome-go').click().catch(() => {})
    await page.waitForTimeout(1500)
  }
  return { browser, page }
}

export async function openShop(page, { hire = true, x2 = false, at = 17 * 60 } = {}) {
  await page.keyboard.press('2')
  await page.waitForTimeout(2000)
  // (the panels are loaded as they're first opened (item 800): waited for, not a fixed pause, before their buttons are pressed)
  await page.locator('.fridge-toggle').click()
  await page.locator('.tally-restock').first().waitFor({ timeout: 20000 }).catch(() => {})
  await page.waitForTimeout(200)
  await page.locator('.tally-restock.is-full').click().catch(() => {})
  await page.waitForTimeout(200)
  await page.locator('.fridge-toggle').click()
  await page.waitForTimeout(300)
  // (item 1977: what's ordered comes by van at three, and with nothing in yet the cooks make no menu, so the shop never opened: all of it in at once)
  await page.evaluate(() => window.__supply?.allIn())
  await page.waitForTimeout(300)
  await page.locator('.money-chip').click()
  await page.locator('.ofc-tabs').waitFor({ timeout: 20000 })
  await page.waitForTimeout(200)
  await page.locator('.ofc-tabs [data-tab=staff]').click()
  await page.waitForTimeout(200)
  // (off with every job filled already: nobody more to take on)
  if (hire && await page.locator('.ofc-hireall:not([disabled])').count()) await page.locator('.ofc-hireall').click()
  await page.waitForTimeout(300)
  await page.locator('.ofc-tabs [data-tab=book]').click()
  await page.locator('.nb-views button').first().waitFor({ timeout: 20000 })
  await page.waitForTimeout(200)
  await page.locator('.nb-views [data-view=chef]').click()
  if (await page.locator('.nb-chef-acts button').count()) await page.locator('.nb-chef-acts button').nth(0).click()
  await page.waitForTimeout(900)
  // (the dishes go on the menu from the kitchen's 未上架 (item 1900))
  await page.locator('.ofc-tabs [data-tab=book]').click(); await page.locator('.nb-views [data-view=off]').click()
  const publish = page.locator('.rcp .rcp-put:not([disabled])')
  for (let guard = 0; guard < 60 && (await publish.count()); guard++) { await publish.first().click(); await page.waitForTimeout(50) }
  await page.locator('.office .panel-x').click()
  await page.evaluate((at) => window.__clock?.set(at), at)
  await page.locator('.ai-toggle').click()
  if (x2) await page.locator('.speed-toggle, .x2-toggle').first().click().catch(() => {})
  await page.mouse.move(5, 850)
}

/** a busy evening: the rating's pull on the crowd up (`more`), every flow's gap between customers `gap` of what it was; kept so every 2 s */
export async function rush(page, { more = 2.3, gap = 0.6, full = true } = {}) {
  await page.evaluate(async ([more, gap, full]) => {
    const names = performance.getEntriesByType('resource').map((e) => e.name)
    const sh = await import(names.find((n) => /\/game\/(?:\w+\/)?shopState\.ts/.test(n)))
    const fl = await import(names.find((n) => /\/game\/(?:\w+\/)?flow\.ts/.test(n)))
    // (item 1084: and every buff of the crowd's cap on (game/guests/crowdCap), the shop full as a busy evening was before it; `full: false`
    // leaves the cap as the shop's own buffs have it)
    const on = () => { sh.RATING_FLOW.more = more; if (sh.CROWD && full) sh.CROWD.all = true; for (const k of Object.keys(fl.FLOWS)) fl.FLOWS[k].gap = () => gap }
    on()
    setInterval(on, 2000)
  }, [more, gap, full])
}
